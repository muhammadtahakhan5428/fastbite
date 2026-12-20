from datetime import datetime

from pydantic import Field

from app.schemas.common import CamelModel


class CategoryRead(CamelModel):
    id: str
    name: str
    slug: str
    sort_order: int


class MenuItemRead(CamelModel):
    id: str
    category_id: str
    name: str
    description: str
    base_price: int
    image_url: str
    is_available: bool
    is_featured: bool
    is_deal: bool


class ItemOptionGroupRead(CamelModel):
    id: str
    menu_item_id: str
    name: str
    is_required: bool
    allow_multiple: bool


class ItemOptionRead(CamelModel):
    id: str
    group_id: str
    label: str
    price_modifier: int


class DeliveryAreaRead(CamelModel):
    id: str
    area_name: str
    delivery_fee: int
    is_active: bool


class ReviewRead(CamelModel):
    id: str
    author: str
    rating: int
    text: str
    date: datetime


class CurrencyRead(CamelModel):
    code: str
    locale: str
    symbol: str
    fraction_digits: int


class BranchRead(CamelModel):
    name: str
    address: str
    phone: str
    whatsapp: str
    hours: str
    map_embed_url: str


class StoreConfigRead(CamelModel):
    is_open: bool
    currency: CurrencyRead
    estimated_time_min: int
    estimated_time_max: int
    branch: BranchRead


class StoreConfigResponse(StoreConfigRead):
    id: int


class CatalogResponse(CamelModel):
    categories: list[CategoryRead]
    menu_items: list[MenuItemRead]
    option_groups: list[ItemOptionGroupRead]
    options: list[ItemOptionRead]
    store: StoreConfigRead
    delivery_areas: list[DeliveryAreaRead]
    reviews: list[ReviewRead]


class PromoValidateRequest(CamelModel):
    code: str = Field(min_length=1, max_length=40)
    subtotal: int = Field(ge=0)


class PromoValidationResponse(CamelModel):
    valid: bool
    code: str
    reason: str | None = None
    discount: int = 0
    message: str
