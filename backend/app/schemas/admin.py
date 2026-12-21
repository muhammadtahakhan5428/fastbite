from __future__ import annotations

from datetime import datetime
from typing import Literal

from pydantic import Field, field_validator

from app.schemas.common import CamelModel

OrderStatus = Literal["RECEIVED", "PREPARING", "OUT_FOR_DELIVERY", "DELIVERED", "CANCELLED"]


def _clean_text(value: str) -> str:
    return value.strip()


class AdminLoginRequest(CamelModel):
    email: str = Field(min_length=3, max_length=255)
    password: str = Field(min_length=1, max_length=200)

    @field_validator("email")
    @classmethod
    def clean_email(cls, value: str) -> str:
        cleaned = value.strip().lower()
        if "@" not in cleaned:
            raise ValueError("Enter a valid email address.")
        return cleaned

    @field_validator("password")
    @classmethod
    def reject_blank_password(cls, value: str) -> str:
        if not value:
            raise ValueError("Enter your password.")
        return value


class AdminUserRead(CamelModel):
    id: str
    email: str
    name: str
    is_active: bool
    created_at: datetime
    last_login_at: datetime | None


class AdminTokenResponse(CamelModel):
    access_token: str
    token_type: str = "bearer"
    expires_in: int
    user: AdminUserRead


class OrderStatusUpdate(CamelModel):
    status: OrderStatus


class AdminMenuItemCreate(CamelModel):
    category_id: str = Field(min_length=1, max_length=64)
    name: str = Field(min_length=1, max_length=160)
    description: str = Field(default="", max_length=2000)
    base_price: int = Field(ge=0)
    image_url: str = Field(
        default="/images/food/burger.svg", min_length=1, max_length=500
    )
    is_available: bool = True
    is_featured: bool = False
    is_deal: bool = False

    @field_validator("category_id", "name", "image_url")
    @classmethod
    def clean_required(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("This field is required.")
        return cleaned

    @field_validator("description")
    @classmethod
    def clean_description(cls, value: str) -> str:
        return value.strip()


class AdminMenuItemUpdate(CamelModel):
    category_id: str | None = Field(default=None, min_length=1, max_length=64)
    name: str | None = Field(default=None, min_length=1, max_length=160)
    description: str | None = Field(default=None, max_length=2000)
    base_price: int | None = Field(default=None, ge=0)
    image_url: str | None = Field(default=None, min_length=1, max_length=500)
    is_available: bool | None = None
    is_featured: bool | None = None
    is_deal: bool | None = None

    @field_validator("category_id", "name", "image_url")
    @classmethod
    def clean_required(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("This field cannot be blank.")
        return cleaned

    @field_validator("description")
    @classmethod
    def clean_description(cls, value: str | None) -> str | None:
        return value.strip() if value is not None else None


class AdminOptionGroupCreate(CamelModel):
    name: str = Field(min_length=1, max_length=120)
    is_required: bool = False
    allow_multiple: bool = False
    sort_order: int | None = Field(default=None, ge=0)

    @field_validator("name")
    @classmethod
    def clean_name(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Group name is required.")
        return cleaned


class AdminOptionGroupUpdate(CamelModel):
    name: str | None = Field(default=None, min_length=1, max_length=120)
    is_required: bool | None = None
    allow_multiple: bool | None = None
    sort_order: int | None = Field(default=None, ge=0)

    @field_validator("name")
    @classmethod
    def clean_name(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Group name cannot be blank.")
        return cleaned


class AdminOptionGroupRead(CamelModel):
    id: str
    menu_item_id: str
    name: str
    is_required: bool
    allow_multiple: bool
    sort_order: int


class AdminOptionCreate(CamelModel):
    label: str = Field(min_length=1, max_length=140)
    price_modifier: int = Field(default=0, ge=0)
    sort_order: int | None = Field(default=None, ge=0)

    @field_validator("label")
    @classmethod
    def clean_label(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Option label is required.")
        return cleaned


class AdminOptionUpdate(CamelModel):
    label: str | None = Field(default=None, min_length=1, max_length=140)
    price_modifier: int | None = Field(default=None, ge=0)
    sort_order: int | None = Field(default=None, ge=0)

    @field_validator("label")
    @classmethod
    def clean_label(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Option label cannot be blank.")
        return cleaned


class AdminOptionRead(CamelModel):
    id: str
    group_id: str
    label: str
    price_modifier: int
    sort_order: int


class AdminDeliveryAreaCreate(CamelModel):
    area_name: str = Field(min_length=1, max_length=140)
    delivery_fee: int = Field(ge=0)
    is_active: bool = True

    @field_validator("area_name")
    @classmethod
    def clean_area_name(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Area name is required.")
        return cleaned


class AdminDeliveryAreaUpdate(CamelModel):
    area_name: str | None = Field(default=None, min_length=1, max_length=140)
    delivery_fee: int | None = Field(default=None, ge=0)
    is_active: bool | None = None

    @field_validator("area_name")
    @classmethod
    def clean_area_name(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Area name cannot be blank.")
        return cleaned


class StoreStatusUpdate(CamelModel):
    is_open: bool
