"""FastAPI application entrypoint for NEXORA."""

from fastapi import FastAPI, Depends
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database import get_db
from app.routes import (
    admin,
    air_quality,
    analytics,
    auth,
    contact,
    locations,
    reports,
)

settings = get_settings()

app = FastAPI(
    title=settings.APP_NAME,
    version="1.0.0",
    description=(
        "Backend API for NEXORA — Intelligence for a Living Planet. "
        "Provides contact management, role-based administration, environmental data storage, "
        "transparent statistical PM2.5/PM10 analytics, and report generation."
    ),
    docs_url="/docs",
    redoc_url="/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=False,
    allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type"],
)

prefix = settings.API_V1_PREFIX
app.include_router(auth.router, prefix=prefix)
app.include_router(contact.router, prefix=prefix)
app.include_router(locations.router, prefix=prefix)
app.include_router(air_quality.router, prefix=prefix)
app.include_router(analytics.router, prefix=prefix)
app.include_router(reports.router, prefix=prefix)
app.include_router(admin.router, prefix=prefix)


@app.get("/", tags=["Health"])
def root():
    return {
        "service": settings.APP_NAME,
        "status": "running",
        "docs": "/docs",
        "redoc": "/redoc",
        "api_prefix": settings.API_V1_PREFIX,
    }


@app.get("/health", tags=["Health"])
def health_check(db: Session = Depends(get_db)):
    db.execute(text("SELECT 1"))
    return {"status": "healthy", "database": "connected"}
