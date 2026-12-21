from __future__ import annotations

import uuid
from typing import Any

from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.models import (
    Category,
    DeliveryArea,
    ItemOption,
    ItemOptionGroup,
    MenuItem,
    Order,
    StoreConfig,
)
from app.schemas.admin import (
    AdminDeliveryAreaCreate,
    AdminDeliveryAreaUpdate,
    AdminMenuItemCreate,
    AdminMenuItemUpdate,
    AdminOptionCreate,
    AdminOptionGroupCreate,
    AdminOptionGroupUpdate,
    AdminOptionUpdate,
    OrderStatus,
)
from app.services.orders import OrderError, get_order_by_number


class AdminError(Exception):
    def __init__(self, detail: str, status_code: int = 400) -> None:
        super().__init__(detail)
        self.detail = detail
        self.status_code = status_code


def _new_id(prefix: str) -> str:
    return f"{prefix}-{uuid.uuid4().hex[:10]}"


def list_orders(
    session: Session,
    *,
    status: OrderStatus | None = None,
    limit: int = 100,
) -> list[Order]:
    statement = (
        select(Order)
        .options(selectinload(Order.items))
        .order_by(Order.created_at.desc(), Order.id.desc())
        .limit(limit)
    )
    if status is not None:
        statement = statement.where(Order.status == status)
    return list(session.scalars(statement).all())


def get_order(session: Session, order_number: str) -> Order:
    try:
        return get_order_by_number(session, order_number)
    except OrderError as exc:
        raise AdminError(exc.detail, exc.status_code) from exc


def update_order_status(session: Session, order_number: str, new_status: OrderStatus) -> Order:
    order = get_order(session, order_number)
    if order.status == new_status:
        raise AdminError("This order is already in that status.", 409)

    if order.status == "RECEIVED":
        allowed = {"PREPARING", "CANCELLED"}
    elif order.status == "PREPARING":
        allowed = {"CANCELLED"}
        if order.order_type == "DELIVERY":
            allowed.add("OUT_FOR_DELIVERY")
        else:
            allowed.add("DELIVERED")
    elif order.status == "OUT_FOR_DELIVERY":
        allowed = {"DELIVERED"}
    else:
        allowed = set()

    if new_status not in allowed:
        label = new_status.replace("_", " ").lower()
        raise AdminError(
            f"This order cannot be moved to {label} from its current status.",
            400,
        )

    order.status = new_status
    session.commit()
    return get_order(session, order_number)


def _require_category(session: Session, category_id: str) -> Category:
    category = session.get(Category, category_id)
    if category is None:
        raise AdminError("Choose a valid menu category.", 400)
    return category


def _require_menu_item(session: Session, item_id: str) -> MenuItem:
    item = session.get(MenuItem, item_id)
    if item is None:
        raise AdminError("Menu item not found.", 404)
    return item


def create_menu_item(session: Session, payload: AdminMenuItemCreate) -> MenuItem:
    _require_category(session, payload.category_id)
    item = MenuItem(
        id=_new_id("item"),
        category_id=payload.category_id,
        name=payload.name,
        description=payload.description,
        base_price=payload.base_price,
        image_url=payload.image_url,
        is_available=payload.is_available,
        is_featured=payload.is_featured,
        is_deal=payload.is_deal,
    )
    session.add(item)
    session.commit()
    return item


def update_menu_item(session: Session, item_id: str, payload: AdminMenuItemUpdate) -> MenuItem:
    item = _require_menu_item(session, item_id)
    updates = {
        key: value
        for key, value in payload.model_dump(exclude_unset=True).items()
        if value is not None
    }
    if "category_id" in updates:
        _require_category(session, updates["category_id"])
    for key, value in updates.items():
        setattr(item, key, value)
    session.commit()
    return item


def delete_menu_item(session: Session, item_id: str) -> None:
    item = _require_menu_item(session, item_id)
    session.delete(item)
    session.commit()


def _require_option_group(session: Session, group_id: str) -> ItemOptionGroup:
    group = session.get(ItemOptionGroup, group_id)
    if group is None:
        raise AdminError("Option group not found.", 404)
    return group


def _require_option(session: Session, option_id: str) -> ItemOption:
    option = session.get(ItemOption, option_id)
    if option is None:
        raise AdminError("Option not found.", 404)
    return option


def _next_group_sort_order(session: Session, item_id: str) -> int:
    current_max = session.scalar(
        select(func.max(ItemOptionGroup.sort_order)).where(
            ItemOptionGroup.menu_item_id == item_id
        )
    )
    return (int(current_max) + 1) if current_max is not None else 0


def _next_option_sort_order(session: Session, group_id: str) -> int:
    current_max = session.scalar(
        select(func.max(ItemOption.sort_order)).where(ItemOption.group_id == group_id)
    )
    return (int(current_max) + 1) if current_max is not None else 0


def create_option_group(
    session: Session, item_id: str, payload: AdminOptionGroupCreate
) -> ItemOptionGroup:
    _require_menu_item(session, item_id)
    group = ItemOptionGroup(
        id=_new_id("grp"),
        menu_item_id=item_id,
        name=payload.name,
        is_required=payload.is_required,
        allow_multiple=payload.allow_multiple,
        sort_order=(
            payload.sort_order
            if payload.sort_order is not None
            else _next_group_sort_order(session, item_id)
        ),
    )
    session.add(group)
    session.commit()
    return group


def update_option_group(
    session: Session, group_id: str, payload: AdminOptionGroupUpdate
) -> ItemOptionGroup:
    group = _require_option_group(session, group_id)
    updates = {
        key: value
        for key, value in payload.model_dump(exclude_unset=True).items()
        if value is not None
    }
    for key, value in updates.items():
        setattr(group, key, value)
    session.commit()
    return group


def delete_option_group(session: Session, group_id: str) -> None:
    group = _require_option_group(session, group_id)
    session.delete(group)
    session.commit()


def create_option(session: Session, group_id: str, payload: AdminOptionCreate) -> ItemOption:
    _require_option_group(session, group_id)
    option = ItemOption(
        id=_new_id("opt"),
        group_id=group_id,
        label=payload.label,
        price_modifier=payload.price_modifier,
        sort_order=(
            payload.sort_order
            if payload.sort_order is not None
            else _next_option_sort_order(session, group_id)
        ),
    )
    session.add(option)
    session.commit()
    return option


def update_option(session: Session, option_id: str, payload: AdminOptionUpdate) -> ItemOption:
    option = _require_option(session, option_id)
    updates = {
        key: value
        for key, value in payload.model_dump(exclude_unset=True).items()
        if value is not None
    }
    for key, value in updates.items():
        setattr(option, key, value)
    session.commit()
    return option


def delete_option(session: Session, option_id: str) -> None:
    option = _require_option(session, option_id)
    session.delete(option)
    session.commit()


def _require_delivery_area(session: Session, area_id: str) -> DeliveryArea:
    area = session.get(DeliveryArea, area_id)
    if area is None:
        raise AdminError("Delivery area not found.", 404)
    return area


def create_delivery_area(session: Session, payload: AdminDeliveryAreaCreate) -> DeliveryArea:
    area = DeliveryArea(
        id=_new_id("area"),
        area_name=payload.area_name,
        delivery_fee=payload.delivery_fee,
        is_active=payload.is_active,
    )
    session.add(area)
    session.commit()
    return area


def update_delivery_area(
    session: Session, area_id: str, payload: AdminDeliveryAreaUpdate
) -> DeliveryArea:
    area = _require_delivery_area(session, area_id)
    updates: dict[str, Any] = {
        key: value
        for key, value in payload.model_dump(exclude_unset=True).items()
        if value is not None
    }
    for key, value in updates.items():
        setattr(area, key, value)
    session.commit()
    return area


def delete_delivery_area(session: Session, area_id: str) -> None:
    area = _require_delivery_area(session, area_id)
    session.delete(area)
    session.commit()


def get_store_config(session: Session) -> StoreConfig:
    store = session.get(StoreConfig, 1)
    if store is None:
        raise AdminError("Store configuration is missing. Run the catalog seed first.", 503)
    return store


def update_store_status(session: Session, is_open: bool) -> StoreConfig:
    store = get_store_config(session)
    store.is_open = is_open
    session.commit()
    session.refresh(store)
    return store
