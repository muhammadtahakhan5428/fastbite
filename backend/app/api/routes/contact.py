from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.db.postgres import get_mysql_session
from app.models import ContactMessage
from app.schemas.contact import ContactCreate, ContactRead

router = APIRouter(tags=["contact"])


@router.post("/contact", response_model=ContactRead, status_code=201)
def submit_contact(
    payload: ContactCreate,
    session: Session = Depends(get_mysql_session),
) -> ContactRead:
    message = ContactMessage(
        name=payload.name,
        email=payload.email,
        phone=payload.phone,
        subject=payload.subject,
        message=payload.message,
        status="NEW",
    )
    try:
        session.add(message)
        session.commit()
        session.refresh(message)
    except SQLAlchemyError as exc:
        session.rollback()
        raise HTTPException(
            status_code=503,
            detail="Contact service is unavailable right now. Please try again later.",
        ) from exc
    return ContactRead.model_validate(message)
