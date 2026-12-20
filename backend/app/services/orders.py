from __future__ import annotations

import secrets
import uuid
from datetime import datetime, timezone

from sqlalchemy import select
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session, selectinload

from app.models import (
    DeliveryArea,
    ItemOption,
    ItemOptionGroup,
    MenuItem,
    Order,
    OrderItem,
    StoreConfig,
)
from app.schemas.order import OrderCreate
from app.services.promo import validate_promo


class OrderError(Exception):
    def __init__(self, detail: str, status_code: int = 400) -> None:
        super().__init__(detail)
        self.detail = detail
        self.status_code = status_code


def _generate_order_number(session: Session) -> str:
    date_part = datetime.now(timezone.utc).strftime("%y%m%d")
    alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
    for _ in range(20):
        suffix = "".join(secrets.choice(alphabet) for _ in range(4))
        candidate = f"FB-{date_part}-{suffix}"
        exists = session.scalar(select(Order.id).where(Order.order_number == candidate))
        if exists is None:
            return candidate
    raise OrderError("Could not generate an order number. Please try again.", 503)


def create_order(session: Session, payload: OrderCreate) -> Order:
    store = session.get(StoreConfig, 1)
    if store is None:
        raise OrderError("Store configuration is missing. Run the catalog seed first.", 503)
    if not store.is_open:
        raise OrderError("The store is currently closed. Please try again later.", 409)

    delivery_area: DeliveryArea | None = None
    if payload.order_type == "DELIVERY":
        if not payload.delivery_area_id:
            raise OrderError("Choose a delivery area.")
        delivery_area = session.get(DeliveryArea, payload.delivery_area_id)
        if delivery_area is None or not delivery_area.is_active:
            raise OrderError("The selected delivery area is not available.")
        delivery_fee = delivery_area.delivery_fee
    else:
        delivery_fee = 0

    menu_item_ids = {line.menu_item_id for line in payload.items}
    menu_items = {
        item.id: item
        for item in session.scalars(select(MenuItem).where(MenuItem.id.in_(menu_item_ids)))
    }
    if len(menu_items) != len(menu_item_ids):
        raise OrderError("Some items are no longer on the menu. Please refresh your cart.")

    order_items: list[OrderItem] = []
    subtotal = 0

    for position, line in enumerate(payload.items):
        item = menu_items[line.menu_item_id]
        if not item.is_available:
            raise OrderError(f"{item.name} is currently unavailable.")

        if len(set(line.option_ids)) != len(line.option_ids):
            raise OrderError(f"Duplicate options were selected for {item.name}.")

        groups = list(
            session.scalars(
                select(ItemOptionGroup)
                .where(ItemOptionGroup.menu_item_id == item.id)
                .order_by(ItemOptionGroup.sort_order, ItemOptionGroup.id)
            )
        )
        group_ids = [group.id for group in groups]
        options = (
            list(
                session.scalars(
                    select(ItemOption).where(ItemOption.group_id.in_(group_ids))
                )
            )
            if group_ids
            else []
        )
        options_by_id = {option.id: option for option in options}

        for option_id in line.option_ids:
            if option_id not in options_by_id:
                raise OrderError(f"One or more selected options are invalid for {item.name}.")

        selected_options: list[dict[str, object]] = []
        for group in groups:
            chosen = [
                options_by_id[option_id]
                for option_id in line.option_ids
                if options_by_id[option_id].group_id == group.id
            ]
            if group.is_required and not chosen:
                raise OrderError(f"Choose a {group.name.lower()} option for {item.name}.")
            if len(chosen) > 1 and not group.allow_multiple:
                raise OrderError(f"Choose only one {group.name.lower()} option for {item.name}.")
            for option in chosen:
                selected_options.append(
                    {
                        "groupId": group.id,
                        "groupName": group.name,
                        "optionId": option.id,
                        "label": option.label,
                        "priceModifier": option.price_modifier,
                    }
                )

        unit_price = item.base_price + sum(
            int(option["priceModifier"]) for option in selected_options
        )
        line_total = unit_price * line.quantity
        subtotal += line_total

        order_items.append(
            OrderItem(
                id=str(uuid.uuid4()),
                position=position,
                menu_item_id=item.id,
                item_name=item.name,
                quantity=line.quantity,
                base_price=item.base_price,
                unit_price=unit_price,
                line_total=line_total,
                selected_options=selected_options,
                special_instructions=line.special_instructions,
            )
        )

    promo_code: str | None = None
    discount = 0
    if payload.promo_code:
        promo_result = validate_promo(session, payload.promo_code, subtotal)
        if not promo_result.valid:
            raise OrderError(promo_result.message)
        promo_code = promo_result.code
        discount = promo_result.discount

    total = subtotal + delivery_fee - discount
    order = Order(
        id=str(uuid.uuid4()),
        order_number=_generate_order_number(session),
        customer_name=payload.customer_name,
        customer_phone=payload.customer_phone,
        order_type=payload.order_type,
        delivery_area_id=delivery_area.id if delivery_area else None,
        delivery_area_name=delivery_area.area_name if delivery_area else None,
        address=payload.address if payload.order_type == "DELIVERY" else None,
        notes=payload.notes,
        subtotal=subtotal,
        delivery_fee=delivery_fee,
        discount=discount,
        promo_code=promo_code,
        total=total,
        status="RECEIVED",
        estimated_time_min=store.estimated_time_min,
        estimated_time_max=store.estimated_time_max,
        items=order_items,
    )

    try:
        session.add(order)
        session.commit()
    except SQLAlchemyError:
        session.rollback()
        raise

    created = session.scalars(
        select(Order).options(selectinload(Order.items)).where(Order.id == order.id)
    ).one()
    return created


def get_order_by_number(session: Session, order_number: str) -> Order:
    normalized = order_number.strip().upper()
    order = session.scalars(
        select(Order)
        .options(selectinload(Order.items))
        .where(Order.order_number == normalized)
    ).first()
    if order is None:
        raise OrderError("Order not found.", 404)
    return order
