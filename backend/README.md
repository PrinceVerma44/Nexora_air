# NEXORA Backend — Environmental Intelligence API

Modular FastAPI + SQLAlchemy + PostgreSQL + Pandas/NumPy backend for **NEXORA — Intelligence for a Living Planet**.

## Architecture

- `app/main.py`: FastAPI application, CORS, `/health`, Swagger (`/docs`), and ReDoc (`/redoc`).
- `app/config.py`: Environment settings via `pydantic-settings`.
- `app/database.py`: SQLAlchemy engine and session management (supports PostgreSQL via `psycopg` and SQLite for local dev).
- `app/models/`: SQLAlchemy models (`users`, `contact_submissions`, `monitoring_locations`, `air_quality_readings`, `reports`).
- `app/schemas/`: Pydantic request/response contracts with input validation.
- `app/services/`: Business logic, transparent Pandas/NumPy statistical analytics, and ReportLab PDF generation.
- `app/routes/`: REST endpoints under `/api/v1`.
- `app/utils/`: Argon2 password hashing (`pwdlib`), JWT authentication (`PyJWT`), sliding-window rate limiting, and sanitization.
- `alembic/`: Database schema migrations.
- `app/scripts/`: Secure admin bootstrap (`create_admin.py`) and demonstration data seeder (`seed_demo_data.py`).

## Local Setup

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
```

Edit `.env` and set a strong `JWT_SECRET_KEY`, `DATABASE_URL`, and `BOOTSTRAP_ADMIN_EMAIL` / `BOOTSTRAP_ADMIN_PASSWORD`.

## Database Migrations

```bash
cd backend
alembic upgrade head
```

## Bootstrap Initial Administrator

```bash
cd backend
python -m app.scripts.create_admin
```

## Seed or Clear Demonstration Data

All seeded records are explicitly tagged `is_demo = True` (`SIMULATED_DEMO_DATASET`).

```bash
cd backend
python -m app.scripts.seed_demo_data
# Later, when verified real readings are available:
python -m app.scripts.seed_demo_data --clear-demo
```

## Run Local API Server

```bash
cd backend
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

- Swagger UI: `http://127.0.0.1:8000/docs`
- ReDoc: `http://127.0.0.1:8000/redoc`

## Run Automated Tests

```bash
cd backend
pytest -v
```

## Production Deployment (Render or Railway + PostgreSQL)

1. Provision a managed PostgreSQL database on **Render** or **Railway**.
2. Set environment variables on the web service (never commit `.env`):
   - `APP_ENV=production`
   - `DEBUG=false`
   - `DATABASE_URL=<managed-postgres-connection-string>`
   - `JWT_SECRET_KEY=<64-char-random-secret>`
   - `CORS_ORIGINS=<your-frontend-origin>`
   - `BOOTSTRAP_ADMIN_EMAIL` & `BOOTSTRAP_ADMIN_PASSWORD` (for initial setup only)
3. Build command: `pip install -r requirements.txt`
4. Pre-deploy / Release command: `alembic upgrade head`
5. Start command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
6. After first deploy, run `python -m app.scripts.create_admin` once in the service shell to create the admin account.
