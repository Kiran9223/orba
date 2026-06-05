import uuid

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.auth import get_current_user
from app.core.database import get_db
from app.schemas.couple import (
    CoupleInviteResponse,
    CoupleJoinRequest,
    CoupleScoresResponse,
    CoupleStatusResponse,
    SharedExpenseItem,
    SharedNetWorthResponse,
)
from app.schemas.couple_extras import (
    GuardrailCreate,
    GuardrailStatusResponse,
    GuardrailUpdate,
    MilestoneResponse,
)
from app.schemas.couple_money_date import MoneyDatePlanResponse, MoneyDateStatusResponse
from app.schemas.couple_savings_goal import (
    SavingsGoalContribute,
    SavingsGoalCreate,
    SavingsGoalResponse,
    SavingsGoalUpdate,
)
from app.services import (
    couple_guardrail_service,
    couple_milestone_service,
    couple_service,
    couple_savings_goal_service,
    money_date_service,
)

router = APIRouter(prefix="/couple", tags=["Couple mode"])


@router.get("/status", response_model=CoupleStatusResponse)
async def couple_status(
    db: AsyncSession = Depends(get_db),
    user_id: str = Depends(get_current_user),
) -> CoupleStatusResponse:
    return await couple_service.get_status(db, user_id)


@router.post("/invite", response_model=CoupleInviteResponse)
async def couple_invite(
    db: AsyncSession = Depends(get_db),
    user_id: str = Depends(get_current_user),
) -> CoupleInviteResponse:
    return await couple_service.create_invite(db, user_id)


@router.post("/join", response_model=CoupleStatusResponse)
async def couple_join(
    data: CoupleJoinRequest,
    db: AsyncSession = Depends(get_db),
    user_id: str = Depends(get_current_user),
) -> CoupleStatusResponse:
    return await couple_service.join_couple(db, user_id, data)


@router.delete("/unlink", status_code=204)
async def couple_unlink(
    db: AsyncSession = Depends(get_db),
    user_id: str = Depends(get_current_user),
) -> None:
    await couple_service.unlink_couple(db, user_id)


@router.get("/shared-net-worth", response_model=SharedNetWorthResponse)
async def shared_net_worth(
    db: AsyncSession = Depends(get_db),
    user_id: str = Depends(get_current_user),
) -> SharedNetWorthResponse:
    return await couple_service.get_shared_net_worth(db, user_id)


@router.get("/scores", response_model=CoupleScoresResponse)
async def couple_scores(
    db: AsyncSession = Depends(get_db),
    user_id: str = Depends(get_current_user),
) -> CoupleScoresResponse:
    return await couple_service.get_scores(db, user_id)


@router.get("/shared-expenses", response_model=list[SharedExpenseItem])
async def shared_expenses(
    month: int = Query(..., ge=1, le=12),
    year: int = Query(..., ge=2000),
    db: AsyncSession = Depends(get_db),
    user_id: str = Depends(get_current_user),
) -> list[SharedExpenseItem]:
    return await couple_service.get_shared_expenses(db, user_id, month, year)


@router.get("/savings-goals", response_model=list[SavingsGoalResponse])
async def list_savings_goals(
    db: AsyncSession = Depends(get_db),
    user_id: str = Depends(get_current_user),
) -> list[SavingsGoalResponse]:
    return await couple_savings_goal_service.list_goals(db, user_id)


@router.post(
    "/savings-goals",
    response_model=SavingsGoalResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_savings_goal(
    data: SavingsGoalCreate,
    db: AsyncSession = Depends(get_db),
    user_id: str = Depends(get_current_user),
) -> SavingsGoalResponse:
    return await couple_savings_goal_service.create_goal(db, user_id, data)


@router.patch("/savings-goals/{goal_id}", response_model=SavingsGoalResponse)
async def update_savings_goal(
    goal_id: uuid.UUID,
    data: SavingsGoalUpdate,
    db: AsyncSession = Depends(get_db),
    user_id: str = Depends(get_current_user),
) -> SavingsGoalResponse:
    return await couple_savings_goal_service.update_goal(db, user_id, goal_id, data)


@router.post("/savings-goals/{goal_id}/contribute", response_model=SavingsGoalResponse)
async def contribute_savings_goal(
    goal_id: uuid.UUID,
    data: SavingsGoalContribute,
    db: AsyncSession = Depends(get_db),
    user_id: str = Depends(get_current_user),
) -> SavingsGoalResponse:
    return await couple_savings_goal_service.contribute_to_goal(
        db, user_id, goal_id, data
    )


@router.delete("/savings-goals/{goal_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_savings_goal(
    goal_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    user_id: str = Depends(get_current_user),
) -> None:
    await couple_savings_goal_service.delete_goal(db, user_id, goal_id)


@router.get("/money-date", response_model=MoneyDateStatusResponse)
async def get_money_date(
    month: int | None = Query(default=None, ge=1, le=12),
    year: int | None = Query(default=None, ge=2000),
    db: AsyncSession = Depends(get_db),
    user_id: str = Depends(get_current_user),
) -> MoneyDateStatusResponse:
    return await money_date_service.get_money_date_status(db, user_id, month, year)


@router.post(
    "/money-date/generate",
    response_model=MoneyDatePlanResponse,
    status_code=status.HTTP_201_CREATED,
)
async def generate_money_date(
    db: AsyncSession = Depends(get_db),
    user_id: str = Depends(get_current_user),
) -> MoneyDatePlanResponse:
    return await money_date_service.generate_money_date(db, user_id)


@router.get("/milestones", response_model=list[MilestoneResponse])
async def list_milestones(
    db: AsyncSession = Depends(get_db),
    user_id: str = Depends(get_current_user),
) -> list[MilestoneResponse]:
    return await couple_milestone_service.sync_milestones(db, user_id)


@router.get("/guardrails", response_model=list[GuardrailStatusResponse])
async def list_guardrails(
    db: AsyncSession = Depends(get_db),
    user_id: str = Depends(get_current_user),
) -> list[GuardrailStatusResponse]:
    return await couple_guardrail_service.list_guardrails(db, user_id)


@router.post(
    "/guardrails",
    response_model=GuardrailStatusResponse,
    status_code=status.HTTP_201_CREATED,
)
async def create_guardrail(
    data: GuardrailCreate,
    db: AsyncSession = Depends(get_db),
    user_id: str = Depends(get_current_user),
) -> GuardrailStatusResponse:
    return await couple_guardrail_service.create_guardrail(db, user_id, data)


@router.patch("/guardrails/{guardrail_id}", response_model=GuardrailStatusResponse)
async def update_guardrail(
    guardrail_id: uuid.UUID,
    data: GuardrailUpdate,
    db: AsyncSession = Depends(get_db),
    user_id: str = Depends(get_current_user),
) -> GuardrailStatusResponse:
    return await couple_guardrail_service.update_guardrail(
        db, user_id, guardrail_id, data
    )


@router.delete("/guardrails/{guardrail_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_guardrail(
    guardrail_id: uuid.UUID,
    db: AsyncSession = Depends(get_db),
    user_id: str = Depends(get_current_user),
) -> None:
    await couple_guardrail_service.delete_guardrail(db, user_id, guardrail_id)
