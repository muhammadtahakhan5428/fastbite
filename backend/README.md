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

Open `http://localhost:8000/docs` for the OpenAPI UI and
`http://localhost:8000/api/health` for the health check.

The health endpoint works without database credentials. Catalog, order, contact, and ImageKit
endpoints require the relevant environment variables from the repository-root `.env`.

## Database roles

- `DATABASE_URL` points to Neon Postgres and stores catalog, store configuration, delivery areas,
  promos, and orders.
- `CONTACT_DATABASE_URL` points to MySQL and stores contact messages only.

Never commit `.env` or real credentials.
