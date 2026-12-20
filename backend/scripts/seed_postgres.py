"""Seed the FastBite Postgres catalog from the existing JSON files.

Usage (from the repository root, with backend dependencies installed):
    python backend/scripts/seed_postgres.py
    python backend/scripts/seed_postgres.py --database-url sqlite:///./tmp.db

The seed is idempotent: records are inserted when missing and updated in place otherwise.
"""

from __future__ import annotations

import argparse
import json
import os
import sys
from collections.abc import Mapping
from datetime import datetime
from pathlib import Path
from typing import Any

BACKEND_ROOT = Path(__file__).resolve().parents[1]
REPO_ROOT = Path(__file__).resolve().parents[2]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))


def load_json(filename: str) -> Any:
    path = REPO_ROOT / "src" / "data" / filename
    with path.open("r", encoding="utf-8") as handle:
        return json.load(handle)


def parse_datetime(value: str) -> datetime:
    return datetime.fromisoformat(value.replace("Z", "+00:00"))


def upsert(session: Any, model: Any, values: Mapping[str, Any]) -> Any:
    from sqlalchemy import inspect

    mapper = inspect(model)
    primary_keys = [column.key for column in mapper.primary_key]
    if len(primary_keys) == 1:
        identity: Any = values[primary_keys[0]]
    else:
        identity = tuple(values[key] for key in primary_keys)

    instance = session.get(model, identity)
    if instance is None:
        instance = model(**dict(values))
        session.add(instance)
    else:
        for key, value in values.items():
            setattr(instance, key, value)
    return instance


def seed(database_url: str | None) -> dict[str, int]:
    if database_url:
        os.environ["DATABASE_URL"] = database_url

    from sqlalchemy import func, select

    from app.db.postgres import get_postgres_session_factory
    from app.models import (
        Category,
        DeliveryArea,
        ItemOption,
        ItemOptionGroup,
        MenuItem,
        PromoCode,
        Review,
        StoreConfig,
    )

    categories = load_json("categories.json")
    menu_items = load_json("menu-items.json")
    option_groups = load_json("option-groups.json")
    options = load_json("options.json")
    delivery_areas = load_json("delivery-areas.json")
    promo_codes = load_json("promo-codes.json")
    reviews = load_json("reviews.json")
    store = load_json("store.json")

    session = get_postgres_session_factory()()
    try:
        with session.begin():
            for category in categories:
                upsert(
                    session,
                    Category,
                    {
                        "id": category["id"],
                        "name": category["name"],
                        "slug": category["slug"],
                        "sort_order": category["sortOrder"],
                    },
                )

            for item in menu_items:
                upsert(
                    session,
                    MenuItem,
                    {
                        "id": item["id"],
                        "category_id": item["categoryId"],
                        "name": item["name"],
                        "description": item["description"],
                        "base_price": item["basePrice"],
                        "image_url": item["imageUrl"],
                        "is_available": item["isAvailable"],
                        "is_featured": item["isFeatured"],
                        "is_deal": item["isDeal"],
                    },
                )

            for group_index, group in enumerate(option_groups):
                upsert(
                    session,
                    ItemOptionGroup,
                    {
                        "id": group["id"],
                        "menu_item_id": group["menuItemId"],
                        "name": group["name"],
                        "is_required": group["isRequired"],
                        "allow_multiple": group["allowMultiple"],
                        "sort_order": group_index,
                    },
                )

            option_positions: dict[str, int] = {}
            for option in options:
                group_id = option["groupId"]
                position = option_positions.get(group_id, 0)
                option_positions[group_id] = position + 1
                upsert(
                    session,
                    ItemOption,
                    {
                        "id": option["id"],
                        "group_id": group_id,
                        "label": option["label"],
                        "price_modifier": option["priceModifier"],
                        "sort_order": position,
                    },
                )

            for area in delivery_areas:
                upsert(
                    session,
                    DeliveryArea,
                    {
                        "id": area["id"],
                        "area_name": area["areaName"],
                        "delivery_fee": area["deliveryFee"],
                        "is_active": area["isActive"],
                    },
                )

            for promo in promo_codes:
                upsert(
                    session,
                    PromoCode,
                    {
                        "code": promo["code"],
                        "discount_type": promo["discountType"],
                        "value": promo["value"],
                        "min_subtotal": promo["minSubtotal"],
                        "expires_at": parse_datetime(promo["expiresAt"]),
                        "is_active": promo["isActive"],
                    },
                )

            for review in reviews:
                upsert(
                    session,
                    Review,
                    {
                        "id": review["id"],
                        "author": review["author"],
                        "rating": review["rating"],
                        "text": review["text"],
                        "date": parse_datetime(review["date"]),
                    },
                )

            upsert(
                session,
                StoreConfig,
                {
                    "id": 1,
                    "is_open": store["isOpen"],
                    "currency": store["currency"],
                    "estimated_time_min": store["estimatedTimeMin"],
                    "estimated_time_max": store["estimatedTimeMax"],
                    "branch": store["branch"],
                },
            )

        models = [
            Category,
            MenuItem,
            ItemOptionGroup,
            ItemOption,
            DeliveryArea,
            PromoCode,
            Review,
            StoreConfig,
        ]
        return {
            model.__tablename__: int(
                session.scalar(select(func.count()).select_from(model)) or 0
            )
            for model in models
        }
    finally:
        session.close()


def main() -> None:
    parser = argparse.ArgumentParser(description="Seed FastBite Postgres catalog data.")
    parser.add_argument(
        "--database-url",
        default=None,
        help="Override DATABASE_URL for this run (e.g. a local SQLite smoke-test URL).",
    )
    args = parser.parse_args()
    counts = seed(args.database_url)
    print("Seed complete:")
    for table, count in counts.items():
        print(f"  {table}: {count}")


if __name__ == "__main__":
    main()
