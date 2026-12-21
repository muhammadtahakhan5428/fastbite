from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.postgres import get_postgres_session
from app.schemas.catalog import (
    CatalogResponse,
    PromoValidateRequest,
    PromoValidationResponse,
)
from app.services.catalog import CatalogConfigurationError, load_catalog
from app.services.promo import validate_promo

router = APIRouter(tags=["catalog"])


@router.get("/catalog", response_model=CatalogResponse)
def get_catalog(session: Session = Depends(get_postgres_session)) -> CatalogResponse:
    try:
        return load_catalog(session)
    except CatalogConfigurationError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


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
