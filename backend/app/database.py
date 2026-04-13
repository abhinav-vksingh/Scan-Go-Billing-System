"""
database.py — SQLAlchemy engine, session factory, and declarative base.
All models import Base from here to ensure unified metadata.
"""

from sqlalchemy import create_engine
from sqlalchemy.ext.declarative import declarative_base
from sqlalchemy.orm import sessionmaker
from app.config import settings

# Create the SQLAlchemy engine
engine = create_engine(
    settings.DATABASE_URL,
    pool_pre_ping=True,       # Reconnects on stale connections
    pool_size=10,             # Connection pool size
    max_overflow=20,          # Extra connections beyond pool_size
)

# Session factory — used throughout the app via dependency injection
SessionLocal = sessionmaker(
    autocommit=False,
    autoflush=False,
    bind=engine,
)

# Declarative base — all ORM models inherit from this
Base = declarative_base()


def get_db():
    """
    FastAPI dependency that yields a DB session and ensures it's closed
    after each request, even if an exception occurs.
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
