from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query, Response, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.api.deps import get_current_admin
from app.db.postgres import get_postgres_session
from app.models import AdminUser, DeliveryArea
from app.schemas.admin import (
    AdminDeliveryAreaCreate,
    AdminDeliveryAreaUpdate,
    AdminLoginRequest,
    AdminMenuItemCreate,
    AdminMenuItemUpdate,
    AdminOptionCreate,
    AdminOptionGroupCreate,
    AdminOptionGroupRead,
    AdminOptionGroupUpdate,
    AdminOptionRead,
    AdminOptionUpdate,
    AdminTokenResponse,
    AdminUserRead,
    OrderStatus,
    OrderStatusUpdate,
    StoreStatusUpdate,
)
from app.schemas.catalog import (
    CatalogResponse,
    DeliveryAreaRead,
    MenuItemRead,
    StoreConfigResponse,
)
from app.schemas.order import OrderRead
from app.services import admin as admin_service
from app.services.auth import (
    AuthConfigurationError,
    AuthError,
    authenticate_admin,
    create_access_token,
)
from app.services.catalog import CatalogConfigurationError, load_catalog

public_router = APIRouter(prefix="/admin", tags=["admin"])
protected_router = APIRouter(
    prefix="/admin",
    tags=["admin"],
    dependencies=[Depends(get_current_admin)],
)


@public_router.post("/login", response_model=AdminTokenResponse)
def admin_login(
    payload: AdminLoginRequest,
    session: Session = Depends(get_postgres_session),
) -> AdminTokenResponse:
    try:
        user = authenticate_admin(session, payload.email, payload.password)
        token, expires_in = create_access_token(user)
    except AuthConfigurationError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    except AuthError as exc:
        raise HTTPException(status_code=401, detail=exc.detail) from exc
    return AdminTokenResponse(
        access_token=token,
        expires_in=expires_in,
        user=AdminUserRead.model_validate(user),
    )


@protected_router.get("/me", response_model=AdminUserRead)
def admin_me(current_admin: AdminUser = Depends(get_current_admin)) -> AdminUserRead:
    return AdminUserRead.model_validate(current_admin)


@protected_router.get("/catalog", response_model=CatalogResponse)
def admin_catalog(session: Session = Depends(get_postgres_session)) -> CatalogResponse:
    try:
        return load_catalog(session)
    except CatalogConfigurationError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@protected_router.get("/orders", response_model=list[OrderRead])
def admin_orders(
    order_status: OrderStatus | None = Query(default=None, alias="status"),
    limit: int = Query(default=100, ge=1, le=200),
    session: Session = Depends(get_postgres_session),
) -> list[OrderRead]:
    orders = admin_service.list_orders(session, status=order_status, limit=limit)
    return [OrderRead.model_validate(order) for order in orders]


@protected_router.get("/orders/{order_number}", response_model=OrderRead)
def admin_order(
    order_number: str,
    session: Session = Depends(get_postgres_session),
) -> OrderRead:
    order = admin_service.get_order(session, order_number)
    return OrderRead.model_validate(order)


@protected_router.patch("/orders/{order_number}/status", response_model=OrderRead)
def admin_update_order_status(
    order_number: str,
    payload: OrderStatusUpdate,
    session: Session = Depends(get_postgres_session),
) -> OrderRead:
    order = admin_service.update_order_status(session, order_number, payload.status)
    return OrderRead.model_validate(order)


@protected_router.post(
    "/menu-items", response_model=MenuItemRead, status_code=status.HTTP_201_CREATED
)
def admin_create_menu_item(
    payload: AdminMenuItemCreate,
    session: Session = Depends(get_postgres_session),
) -> MenuItemRead:
    item = admin_service.create_menu_item(session, payload)
    return MenuItemRead.model_validate(item)


@protected_router.patch("/menu-items/{item_id}", response_model=MenuItemRead)
def admin_update_menu_item(
    item_id: str,
    payload: AdminMenuItemUpdate,
    session: Session = Depends(get_postgres_session),
) -> MenuItemRead:
    item = admin_service.update_menu_item(session, item_id, payload)
    return MenuItemRead.model_validate(item)


@protected_router.delete("/menu-items/{item_id}", status_code=status.HTTP_204_NO_CONTENT)
def admin_delete_menu_item(
    item_id: str,
    session: Session = Depends(get_postgres_session),
) -> Response:
    admin_service.delete_menu_item(session, item_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@protected_router.post(
    "/menu-items/{item_id}/option-groups",
    response_model=AdminOptionGroupRead,
    status_code=status.HTTP_201_CREATED,
)
def admin_create_option_group(
    item_id: str,
    payload: AdminOptionGroupCreate,
    session: Session = Depends(get_postgres_session),
) -> AdminOptionGroupRead:
    group = admin_service.create_option_group(session, item_id, payload)
    return AdminOptionGroupRead.model_validate(group)


@protected_router.patch(
    "/option-groups/{group_id}", response_model=AdminOptionGroupRead
)
def admin_update_option_group(
    group_id: str,
    payload: AdminOptionGroupUpdate,
    session: Session = Depends(get_postgres_session),
) -> AdminOptionGroupRead:
    group = admin_service.update_option_group(session, group_id, payload)
    return AdminOptionGroupRead.model_validate(group)


@protected_router.delete(
    "/option-groups/{group_id}", status_code=status.HTTP_204_NO_CONTENT
)
def admin_delete_option_group(
    group_id: str,
    session: Session = Depends(get_postgres_session),
) -> Response:
    admin_service.delete_option_group(session, group_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@protected_router.post(
    "/option-groups/{group_id}/options",
    response_model=AdminOptionRead,
    status_code=status.HTTP_201_CREATED,
)
def admin_create_option(
    group_id: str,
    payload: AdminOptionCreate,
    session: Session = Depends(get_postgres_session),
) -> AdminOptionRead:
    option = admin_service.create_option(session, group_id, payload)
    return AdminOptionRead.model_validate(option)


@protected_router.patch("/options/{option_id}", response_model=AdminOptionRead)
def admin_update_option(
    option_id: str,
    payload: AdminOptionUpdate,
    session: Session = Depends(get_postgres_session),
) -> AdminOptionRead:
    option = admin_service.update_option(session, option_id, payload)
    return AdminOptionRead.model_validate(option)


@protected_router.delete("/options/{option_id}", status_code=status.HTTP_204_NO_CONTENT)
def admin_delete_option(
    option_id: str,
    session: Session = Depends(get_postgres_session),
) -> Response:
    admin_service.delete_option(session, option_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@protected_router.get("/delivery-areas", response_model=list[DeliveryAreaRead])
def admin_delivery_areas(
    session: Session = Depends(get_postgres_session),
) -> list[DeliveryAreaRead]:
    areas = list(session.scalars(select(DeliveryArea).order_by(DeliveryArea.area_name)))
    return [DeliveryAreaRead.model_validate(area) for area in areas]


@protected_router.post(
    "/delivery-areas",
    response_model=DeliveryAreaRead,
    status_code=status.HTTP_201_CREATED,
)
def admin_create_delivery_area(
    payload: AdminDeliveryAreaCreate,
    session: Session = Depends(get_postgres_session),
) -> DeliveryAreaRead:
    area = admin_service.create_delivery_area(session, payload)
    return DeliveryAreaRead.model_validate(area)


@protected_router.patch("/delivery-areas/{area_id}", response_model=DeliveryAreaRead)
def admin_update_delivery_area(
    area_id: str,
    payload: AdminDeliveryAreaUpdate,
    session: Session = Depends(get_postgres_session),
) -> DeliveryAreaRead:
    area = admin_service.update_delivery_area(session, area_id, payload)
    return DeliveryAreaRead.model_validate(area)


@protected_router.delete(
    "/delivery-areas/{area_id}", status_code=status.HTTP_204_NO_CONTENT
)
def admin_delete_delivery_area(
    area_id: str,
    session: Session = Depends(get_postgres_session),
) -> Response:
    admin_service.delete_delivery_area(session, area_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@protected_router.get("/store", response_model=StoreConfigResponse)
def admin_store(session: Session = Depends(get_postgres_session)) -> StoreConfigResponse:
    store = admin_service.get_store_config(session)
    return StoreConfigResponse.model_validate(store)


@protected_router.patch("/store", response_model=StoreConfigResponse)
def admin_update_store(
    payload: StoreStatusUpdate,
    session: Session = Depends(get_postgres_session),
) -> StoreConfigResponse:
    store = admin_service.update_store_status(session, payload.is_open)
    return StoreConfigResponse.model_validate(store)
