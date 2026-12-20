from __future__ import annotations

import re
from datetime import datetime
from typing import Literal

from pydantic import Field, field_validator, model_validator

from app.schemas.common import CamelModel

OrderType = Literal["DELIVERY", "PICKUP"]


class OrderLineCreate(CamelModel):
    menu_item_id: str = Field(min_length=1, max_length=64)
    option_ids: list[str] = Field(default_factory=list, max_length=40)
    quantity: int = Field(ge=1, le=99)
    special_instructions: str = Field(default="", max_length=220)

    @field_validator("special_instructions")
    @classmethod
    def clean_instructions(cls, value: str) -> str:
        return value.strip()


class OrderCreate(CamelModel):
    customer_name: str = Field(min_length=1, max_length=80)
    customer_phone: str = Field(min_length=10, max_length=24)
    order_type: OrderType
    delivery_area_id: str | None = Field(default=None, max_length=64)
    address: str | None = Field(default=None, max_length=500)
    notes: str = Field(default="", max_length=500)
    promo_code: str | None = Field(default=None, max_length=40)
    items: list[OrderLineCreate] = Field(min_length=1, max_length=50)

    @field_validator("customer_name")
    @classmethod
    def clean_name(cls, value: str) -> str:
        cleaned = value.strip()
        if not cleaned:
            raise ValueError("Please enter your name.")
        return cleaned

    @field_validator("customer_phone")
    @classmethod
    def clean_phone(cls, value: str) -> str:
        cleaned = re.sub(r"[\s-]", "", value.strip())
        if not re.fullmatch(r"\d{10,15}", cleaned):
            raise ValueError("Enter a valid phone number with 10 to 15 digits.")
        return cleaned

    @field_validator("delivery_area_id", "promo_code")
    @classmethod
    def clean_optional_code(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned or None

    @field_validator("address")
    @classmethod
    def clean_address(cls, value: str | None) -> str | None:
        if value is None:
            return None
        cleaned = value.strip()
        return cleaned or None

    @field_validator("notes")
    @classmethod
    def clean_notes(cls, value: str) -> str:
        return value.strip()

    @model_validator(mode="after")
    def validate_delivery_fields(self) -> OrderCreate:
        if self.order_type == "DELIVERY":
            if not self.delivery_area_id:
                raise ValueError("Choose a delivery area.")
            if not self.address or len(self.address) < 5:
                raise ValueError("Please enter your delivery address.")
        return self


class SelectedOptionRead(CamelModel):
    group_id: str | None = None
    group_name: str
    option_id: str | None = None
    label: str
    price_modifier: int


class OrderItemRead(CamelModel):
    menu_item_id: str
    item_name: str
    quantity: int
    base_price: int
    unit_price: int
    line_total: int
    selected_options: list[SelectedOptionRead]
    special_instructions: str


class OrderRead(CamelModel):
    id: str
    order_number: str
    customer_name: str
    customer_phone: str
    order_type: OrderType
    delivery_area_id: str | None
    delivery_area_name: str | None
    address: str | None
    notes: str
    items: list[OrderItemRead]
    subtotal: int
    delivery_fee: int
    discount: int
    promo_code: str | None
    total: int
    status: str
    estimated_time_min: int
    estimated_time_max: int
    created_at: datetime
