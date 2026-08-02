from fastapi import APIRouter

from app.routers.chat import router as chat_router
from app.routers.couple import router as couple_router
from app.routers.budgets import router as budgets_router
from app.routers.categories import router as categories_router
from app.routers.expenses import router as expenses_router
from app.routers.income import router as income_router
from app.routers.analyzer import router as analyzer_router
from app.routers.market import router as market_router
from app.routers.payment_methods import router as payment_methods_router
from app.routers.picks import router as picks_router
from app.routers.portfolio import router as portfolio_router
from app.routers.summary import router as summary_router

api_router = APIRouter()
api_router.include_router(expenses_router)
api_router.include_router(income_router)
api_router.include_router(budgets_router)
api_router.include_router(summary_router)
api_router.include_router(categories_router)
api_router.include_router(payment_methods_router)
api_router.include_router(market_router)
api_router.include_router(portfolio_router)
api_router.include_router(analyzer_router)
api_router.include_router(picks_router)
api_router.include_router(chat_router)
api_router.include_router(couple_router)
