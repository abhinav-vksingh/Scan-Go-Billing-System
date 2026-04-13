"""
main.py — FastAPI application entry point.

This file:
  - Creates the FastAPI app instance
  - Configures CORS
  - Registers all routers
  - Creates database tables on startup (for development)
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import settings
from app.database import engine, Base

# Import all models so SQLAlchemy registers them before create_all
import app.models  # noqa: F401

# ---------------------------------------------------------------------------
# Application factory
# ---------------------------------------------------------------------------
app = FastAPI(
    title=settings.APP_NAME,
    description="Queue-free retail pickup system with QR verification.",
    version="1.0.0",
    docs_url="/docs",
    redoc_url="/redoc",
)

# ---------------------------------------------------------------------------
# CORS — allow Next.js frontend (port 3000) during development
# ---------------------------------------------------------------------------
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000", "http://127.0.0.1:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ---------------------------------------------------------------------------
# Database table creation (development convenience)
# In production use Alembic migrations instead.
# ---------------------------------------------------------------------------
@app.on_event("startup")
async def create_tables():
    Base.metadata.create_all(bind=engine)


# ---------------------------------------------------------------------------
# Routers
# ---------------------------------------------------------------------------
from app.routers import auth, stores, products, inventory, cart, orders, worker, manager
app.include_router(auth.router,      prefix="/auth",      tags=["Auth"])
app.include_router(stores.router,    prefix="/stores",    tags=["Stores"])
app.include_router(products.router,  prefix="/products",  tags=["Products"])
app.include_router(inventory.router, prefix="/inventory", tags=["Inventory"])
app.include_router(cart.router,      prefix="/cart",      tags=["Cart"])
app.include_router(orders.router,    prefix="/orders",    tags=["Orders"])
app.include_router(worker.router,    prefix="/worker",    tags=["Worker"])
app.include_router(manager.router,   prefix="/manager",   tags=["Manager"])

# from app.routers import admin
# app.include_router(admin.router,    prefix="/admin",    tags=["Admin"])


# ---------------------------------------------------------------------------
# Health check
# ---------------------------------------------------------------------------
@app.get("/", tags=["Health"])
async def root():
    return {"status": "ok", "app": settings.APP_NAME}


@app.get("/health", tags=["Health"])
async def health():
    return {"status": "healthy"}
