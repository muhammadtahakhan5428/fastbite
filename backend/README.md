# FastBite API

FastAPI backend for the FastBite storefront.

## Local setup

```bash
python -m venv .venv
.venv\Scripts\activate
pip install -r backend/requirements.txt
copy .env.example .env
uvicorn app.main:app --reload --app-dir backend --port 8000
```

Run commands from the repository root. The root `.env` supplies `DATABASE_URL`,
`CONTACT_DATABASE_URL`, `CORS_ORIGINS`, and the ImageKit variables.

- OpenAPI UI: `http://localhost:8000/docs`
- Health check: `http://localhost:8000/api/health`

The health endpoint works without database credentials. Catalog, order, contact, and ImageKit
endpoints require the relevant environment variables from the repository-root `.env`.

## Database setup

### Neon Postgres (catalog, store, delivery areas, promos, orders)

```bash
alembic -c backend/alembic.ini upgrade head
python backend/scripts/seed_postgres.py
```

The seed script is idempotent and loads the existing `src/data/*.json` catalog files.

### MySQL (contact messages only)

```bash
python backend/scripts/init_contact_mysql.py
```

This creates the `contact_messages` table if it does not exist. `CONTACT_DATABASE_URL` must point
at MySQL, for example:

```dotenv
CONTACT_DATABASE_URL=mysql+pymysql://USER:PASSWORD@HOST:3306/DB
```

## ImageKit

```bash
python backend/scripts/upload_images_to_imagekit.py
```

Uploads each unique local food SVG to ImageKit and updates `menu_items.image_url` in Postgres.
The script is idempotent: menu items already pointing at the configured ImageKit endpoint are
skipped. Set `IMAGEKIT_PUBLIC_KEY`, `IMAGEKIT_PRIVATE_KEY`, `IMAGEKIT_URL_ENDPOINT`, and
`IMAGEKIT_FOLDER` in `.env` before running.

## Layout

```text
backend/
├── app/
│   ├── main.py                  # FastAPI app, CORS, exception handlers
│   ├── core/config.py           # env-backed settings
│   ├── db/                      # Postgres + MySQL engines/sessions and declarative bases
│   ├── models/catalog.py        # catalog, store, delivery, promos, orders
│   ├── models/contact.py        # MySQL contact_messages
│   ├── schemas/                 # Pydantic request/response schemas
│   ├── services/                # promo rules, order pricing/creation, ImageKit signing
│   └── api/routes/              # health, catalog, orders, contact, imagekit
├── alembic/                     # Postgres migrations
└── scripts/                     # seed, MySQL contact init, ImageKit upload
```

Never commit `.env` or real credentials.
