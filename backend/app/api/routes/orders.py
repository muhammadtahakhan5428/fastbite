from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.db.postgres import get_postgres_session
from app.schemas.order import OrderCreate, OrderRead
from app.services.orders import OrderError, create_order, get_order_by_number

router = APIRouter(tags=["orders"])


@router.post("/orders", response_model=OrderRead, status_code=201)
def place_order(
    payload: OrderCreate,
    session: Session = Depends(get_postgres_session),
) -> OrderRead:
    try:
        order = create_order(session, payload)
    except OrderError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.detail) from exc
    return OrderRead.model_validate(order)


@router.get("/orders/{order_number}", response_model=OrderRead)
def read_order(
    order_number: str,
    session: Session = Depends(get_postgres_session),
) -> OrderRead:
    try:
        order = get_order_by_number(session, order_number)
    except OrderError as exc:
        raise HTTPException(status_code=exc.status_code, detail=exc.detail) from exc
    return OrderRead.model_validate(order)
