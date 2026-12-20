from fastapi import APIRouter

from app.api.routes import catalog, health, orders

api_router = APIRouter()
api_router.include_router(health.router)
api_router.include_router(catalog.router)
api_router.include_router(orders.router)
