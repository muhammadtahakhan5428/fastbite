from dataclasses import dataclass
from datetime import datetime, timezone

from sqlalchemy.orm import Session

from app.models import PromoCode


@dataclass(frozen=True)
class PromoValidation:
    valid: bool
    code: str
    discount: int
    reason: str | None = None
    message: str = ""


def _as_utc(value: datetime) -> datetime:
    if value.tzinfo is None:
        return value.replace(tzinfo=timezone.utc)
    return value.astimezone(timezone.utc)


def validate_promo(session: Session, code: str, subtotal: int) -> PromoValidation:
    normalized = code.strip().upper()
    if not normalized:
        return PromoValidation(False, normalized, 0, "unknown", "Enter a promo code.")

    promo = session.get(PromoCode, normalized)
    if promo is None:
        return PromoValidation(False, normalized, 0, "unknown", "That promo code is not valid.")

    if not promo.is_active:
        return PromoValidation(
            False, normalized, 0, "inactive", "That promo code is no longer active."
        )

    if _as_utc(promo.expires_at) <= datetime.now(timezone.utc):
        return PromoValidation(False, normalized, 0, "expired", "That promo code has expired.")

    if promo.discount_type not in {"PERCENT", "FIXED"}:
        return PromoValidation(
            False, normalized, 0, "invalid_config", "That promo code is not configured correctly."
        )

    if promo.value <= 0 or (promo.discount_type == "PERCENT" and promo.value > 100):
        return PromoValidation(
            False, normalized, 0, "invalid_config", "That promo code is not configured correctly."
        )

    if subtotal < promo.min_subtotal:
        shortfall = promo.min_subtotal - subtotal
        return PromoValidation(
            False,
            normalized,
            0,
            "minimum_not_met",
            f"Add Rs {shortfall} more to use this promo code.",
        )

    if promo.discount_type == "PERCENT":
        discount = (subtotal * promo.value) // 100
    else:
        discount = promo.value
    discount = max(0, min(subtotal, discount))

    return PromoValidation(True, normalized, discount, message="Promo code applied.")
