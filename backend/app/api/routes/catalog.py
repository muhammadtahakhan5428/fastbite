from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.db.postgres import get_postgres_session
from app.models import (
    Category,
    DeliveryArea,
    ItemOption,
    ItemOptionGroup,
    MenuItem,
    Review,
    StoreConfig,
)
from app.schemas.catalog import (
    CatalogResponse,
    PromoValidateRequest,
    PromoValidationResponse,
)
from app.services.promo import validate_promo

router = APIRouter(tags=["catalog"])


@router.get("/catalog", response_model=CatalogResponse)
def get_catalog(session: Session = Depends(get_postgres_session)) -> CatalogResponse:
    categories = list(session.scalars(select(Category).order_by(Category.sort_order)))
    menu_items = list(session.scalars(select(MenuItem).order_by(MenuItem.name)))
    option_groups = list(
        session.scalars(select(ItemOptionGroup).order_by(ItemOptionGroup.sort_order))
    )
    group_order = {group.id: index for index, group in enumerate(option_groups)}
    options = list(session.scalars(select(ItemOption)))
    options.sort(key=lambda option: (group_order.get(option.group_id, 0), option.sort_order))
    delivery_areas = list(session.scalars(select(DeliveryArea).order_by(DeliveryArea.area_name)))
    reviews = list(session.scalars(select(Review).order_by(Review.date.desc())))

    store = session.get(StoreConfig, 1)
    if store is None:
        raise HTTPException(
            status_code=503,
            detail="Store configuration is missing. Run the catalog seed first.",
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


@router.post("/promos/validate", response_model=PromoValidationResponse)
def validate_promo_code(
    payload: PromoValidateRequest,
    session: Session = Depends(get_postgres_session),
) -> PromoValidationResponse:
    result = validate_promo(session, payload.code, payload.subtotal)
    return PromoValidationResponse(
        valid=result.valid,
        code=result.code,
        reason=result.reason,
        discount=result.discount,
        message=result.message,
    )
