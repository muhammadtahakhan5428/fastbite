from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import (
    Category,
    DeliveryArea,
    ItemOption,
    ItemOptionGroup,
    MenuItem,
    Review,
    StoreConfig,
)
from app.schemas.catalog import CatalogResponse


class CatalogConfigurationError(RuntimeError):
    """Raised when required store configuration has not been seeded."""


def load_catalog(session: Session) -> CatalogResponse:
    categories = list(session.scalars(select(Category).order_by(Category.sort_order)))
    menu_items = list(session.scalars(select(MenuItem).order_by(MenuItem.name)))
    option_groups = list(
        session.scalars(select(ItemOptionGroup).order_by(ItemOptionGroup.sort_order))
    )
    group_order = {group.id: index for index, group in enumerate(option_groups)}
    options = list(session.scalars(select(ItemOption)))
    options.sort(key=lambda option: (group_order.get(option.group_id, 0), option.sort_order))
    delivery_areas = list(
        session.scalars(select(DeliveryArea).order_by(DeliveryArea.area_name))
    )
    reviews = list(session.scalars(select(Review).order_by(Review.date.desc())))

    store = session.get(StoreConfig, 1)
    if store is None:
        raise CatalogConfigurationError(
            "Store configuration is missing. Run the catalog seed first."
        )

    return CatalogResponse(
        categories=categories,
        menu_items=menu_items,
        option_groups=option_groups,
        options=options,
        store=store,
        delivery_areas=delivery_areas,
        reviews=reviews,
    )
