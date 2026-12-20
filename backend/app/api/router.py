from fastapi import APIRouter

from app.api.routes import catalog, contact, health, imagekit, orders

api_router = APIRouter()
api_router.include_router(health.router)
api_router.include_router(catalog.router)
api_router.include_router(orders.router)
api_router.include_router(contact.router)
api_router.include_router(imagekit.router)
