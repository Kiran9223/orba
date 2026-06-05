"""Couple linking, shared net worth, and shared expenses."""

import secrets
import uuid
from datetime import date, datetime, timedelta, timezone

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.models.category import Category
from app.models.couple import Couple, CoupleMember
from app.models.expense import Expense
from app.models.user import User
from app.schemas.couple import (
    CoupleInviteResponse,
    CoupleJoinRequest,
    CoupleScoresResponse,
    CoupleStatusResponse,
    PartnerNetWorthSlice,
    PartnerSummary,
    SharedExpenseItem,
    SharedNetWorthResponse,
)
from app.services.couple_scores import compute_couple_scores
from app.services.portfolio_service import get_net_worth

VISIBILITY_SHARED = "shared"
STATUS_PENDING = "pending"
STATUS_ACTIVE = "active"
INVITE_TTL = timedelta(hours=48)


def _invite_expires_at() -> datetime:
    return datetime.now(timezone.utc) + INVITE_TTL


def _is_invite_expired(couple: Couple, now: datetime | None = None) -> bool:
    """True when a pending invite passed its expiry time."""
    if couple.status != STATUS_PENDING or couple.invite_expires_at is None:
        return False
    now = now or datetime.now(timezone.utc)
    return now >= couple.invite_expires_at


def _normalize_code(code: str) -> str:
    return code.strip().upper().replace(" ", "")


def _generate_invite_code() -> str:
    return secrets.token_hex(3).upper()


async def _get_membership(
    db: AsyncSession, user_uuid: uuid.UUID
) -> CoupleMember | None:
    result = await db.execute(
        select(CoupleMember)
        .where(CoupleMember.user_id == user_uuid)
        .options(selectinload(CoupleMember.couple).selectinload(Couple.members))
    )
    return result.scalar_one_or_none()


async def _get_user(db: AsyncSession, user_uuid: uuid.UUID) -> User | None:
    result = await db.execute(select(User).where(User.id == user_uuid))
    return result.scalar_one_or_none()


async def get_status(db: AsyncSession, user_id: str) -> CoupleStatusResponse:
    """Return couple link state for the current user."""
    user_uuid = uuid.UUID(user_id)
    membership = await _get_membership(db, user_uuid)
    if membership is None:
        return CoupleStatusResponse(status="none")

    couple = membership.couple
    partner_member = next((m for m in couple.members if m.user_id != user_uuid), None)
    partner: PartnerSummary | None = None
    if partner_member:
        partner_user = await _get_user(db, partner_member.user_id)
        if partner_user:
            partner = PartnerSummary(
                user_id=str(partner_user.id),
                full_name=partner_user.full_name,
                email=partner_user.email,
            )

    expired = _is_invite_expired(couple)
    waiting = couple.status == STATUS_PENDING and partner is None and not expired
    show_code = couple.status == STATUS_PENDING and not expired
    return CoupleStatusResponse(
        status=couple.status,
        couple_id=str(couple.id),
        invite_code=couple.invite_code if show_code else None,
        invite_expires_at=couple.invite_expires_at if couple.status == STATUS_PENDING else None,
        invite_expired=expired,
        partner=partner,
        linked_at=couple.linked_at,
        waiting_for_partner=waiting,
    )


async def create_invite(db: AsyncSession, user_id: str) -> CoupleInviteResponse:
    """Create a couple invite code or return existing pending invite."""
    user_uuid = uuid.UUID(user_id)
    existing = await _get_membership(db, user_uuid)
    if existing:
        couple = existing.couple
        if couple.status == STATUS_ACTIVE:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Already linked with a partner. Unlink first.",
            )
        if _is_invite_expired(couple):
            couple.invite_code = _generate_invite_code()
            couple.invite_expires_at = _invite_expires_at()
            await db.commit()
            await db.refresh(couple)
        return CoupleInviteResponse(
            couple_id=str(couple.id),
            invite_code=couple.invite_code,
            status=couple.status,
            invite_expires_at=couple.invite_expires_at,
        )

    for _ in range(5):
        code = _generate_invite_code()
        clash = await db.execute(select(Couple).where(Couple.invite_code == code))
        if clash.scalar_one_or_none() is None:
            couple = Couple(
                invite_code=code,
                status=STATUS_PENDING,
                invite_expires_at=_invite_expires_at(),
            )
            db.add(couple)
            await db.flush()
            db.add(CoupleMember(couple_id=couple.id, user_id=user_uuid))
            await db.commit()
            return CoupleInviteResponse(
                couple_id=str(couple.id),
                invite_code=code,
                status=STATUS_PENDING,
                invite_expires_at=couple.invite_expires_at,
            )

    raise HTTPException(status_code=500, detail="Could not generate invite code")


async def join_couple(
    db: AsyncSession, user_id: str, data: CoupleJoinRequest
) -> CoupleStatusResponse:
    """Join a partner's couple using their invite code."""
    user_uuid = uuid.UUID(user_id)
    membership = await _get_membership(db, user_uuid)
    if membership:
        if membership.couple.status == STATUS_ACTIVE:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Already linked with a partner. Unlink first to join a new invite.",
            )
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="You already have a pending invite. Share your code or unlink first.",
        )

    code = _normalize_code(data.invite_code)
    result = await db.execute(
        select(Couple)
        .where(Couple.invite_code == code, Couple.status == STATUS_PENDING)
        .options(selectinload(Couple.members))
    )
    couple = result.scalar_one_or_none()
    if couple is None:
        raise HTTPException(status_code=404, detail="Invalid invite code")
    if _is_invite_expired(couple):
        raise HTTPException(
            status_code=410,
            detail="This invite code has expired. Ask your partner to create a new one.",
        )

    if any(m.user_id == user_uuid for m in couple.members):
        raise HTTPException(status_code=400, detail="You cannot join your own invite")

    if len(couple.members) >= 2:
        raise HTTPException(status_code=409, detail="This invite already has a partner")

    db.add(CoupleMember(couple_id=couple.id, user_id=user_uuid))
    couple.status = STATUS_ACTIVE
    couple.linked_at = datetime.now(timezone.utc)
    await db.commit()
    from app.core.couple_broadcast import broadcast_couple_event

    await broadcast_couple_event(couple.id, "couple.linked", {})
    return await get_status(db, user_id)


async def unlink_couple(db: AsyncSession, user_id: str) -> None:
    """Remove both members and delete the couple record."""
    user_uuid = uuid.UUID(user_id)
    membership = await _get_membership(db, user_uuid)
    if membership is None:
        raise HTTPException(status_code=404, detail="Not in a couple")

    couple_id = membership.couple_id
    members = await db.execute(select(CoupleMember).where(CoupleMember.couple_id == couple_id))
    for m in members.scalars().all():
        await db.delete(m)

    couple = await db.get(Couple, couple_id)
    if couple:
        await db.delete(couple)
    await db.commit()


async def get_partner_user_id(db: AsyncSession, user_id: str) -> uuid.UUID | None:
    """Return the linked partner's user id when couple is active."""
    user_uuid = uuid.UUID(user_id)
    membership = await _get_membership(db, user_uuid)
    if membership is None or membership.couple.status != STATUS_ACTIVE:
        return None
    for m in membership.couple.members:
        if m.user_id != user_uuid:
            return m.user_id
    return None


async def get_active_couple_id(db: AsyncSession, user_id: str) -> uuid.UUID | None:
    """Return couple id when user has an active link."""
    user_uuid = uuid.UUID(user_id)
    membership = await _get_membership(db, user_uuid)
    if membership and membership.couple.status == STATUS_ACTIVE:
        return membership.couple_id
    return None


async def get_shared_net_worth(db: AsyncSession, user_id: str) -> SharedNetWorthResponse:
    """Combined net worth for both partners."""
    user_uuid = uuid.UUID(user_id)
    membership = await _get_membership(db, user_uuid)
    if membership is None or membership.couple.status != STATUS_ACTIVE:
        raise HTTPException(status_code=400, detail="Link with a partner first")

    slices: list[PartnerNetWorthSlice] = []
    for m in membership.couple.members:
        uid = str(m.user_id)
        user = await _get_user(db, m.user_id)
        nw = await get_net_worth(db, uid)
        slices.append(
            PartnerNetWorthSlice(
                user_id=uid,
                full_name=user.full_name if user else "Partner",
                net_worth=nw.net_worth,
                portfolio_value=nw.portfolio_value,
                cash_estimate=nw.cash_estimate,
            )
        )

    return SharedNetWorthResponse(
        combined_net_worth=round(sum(s.net_worth for s in slices), 2),
        combined_portfolio=round(sum(s.portfolio_value for s in slices), 2),
        combined_cash=round(sum(s.cash_estimate for s in slices), 2),
        partners=slices,
    )


async def get_shared_expenses(
    db: AsyncSession, user_id: str, month: int, year: int
) -> list[SharedExpenseItem]:
    """List shared expenses from both partners for a month."""
    couple_id = await get_active_couple_id(db, user_id)
    if couple_id is None:
        raise HTTPException(status_code=400, detail="Link with a partner first")

    from calendar import monthrange

    last = monthrange(year, month)[1]
    start = date(year, month, 1)
    end = date(year, month, last)

    result = await db.execute(
        select(Expense, User, Category)
        .join(User, User.id == Expense.user_id)
        .outerjoin(Category, Category.id == Expense.category_id)
        .where(
            Expense.couple_id == couple_id,
            Expense.visibility == VISIBILITY_SHARED,
            Expense.date >= start,
            Expense.date <= end,
        )
        .order_by(Expense.date.desc(), Expense.created_at.desc())
    )

    out: list[SharedExpenseItem] = []
    for expense, user, category in result.all():
        out.append(
            SharedExpenseItem(
                id=expense.id,
                user_id=expense.user_id,
                owner_name=user.full_name,
                amount=expense.amount,
                description=expense.description,
                date=expense.date,
                category_name=category.name if category else None,
            )
        )
    return out


async def get_scores(db: AsyncSession, user_id: str) -> CoupleScoresResponse:
    """Compatibility and health scores for the pair."""
    partner_id = await get_partner_user_id(db, user_id)
    if partner_id is None:
        raise HTTPException(status_code=400, detail="Link with a partner first")
    return await compute_couple_scores(db, user_id, str(partner_id))
