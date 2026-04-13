"""
alembic/env.py — Alembic runtime environment.

Key responsibilities:
1. Load the DB URL from .env via our Pydantic settings (no hardcoding).
2. Import all SQLAlchemy models so Alembic's autogenerate can detect them.
3. Support both 'offline' (SQL script generation) and 'online' (live DB) modes.
"""

import os
import sys
from logging.config import fileConfig

from sqlalchemy import engine_from_config, pool
from alembic import context

# ---------------------------------------------------------------------------
# Make sure the `app` package is importable from this file's location.
# env.py lives at backend/alembic/env.py → we add backend/ to sys.path.
# ---------------------------------------------------------------------------
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

# ---------------------------------------------------------------------------
# Load app settings (reads DATABASE_URL from .env)
# ---------------------------------------------------------------------------
from app.config import settings  # noqa: E402

# ---------------------------------------------------------------------------
# Import ALL models so Alembic's autogenerate can detect schema changes.
# This is critical — without these imports, autogenerate produces empty diffs.
# ---------------------------------------------------------------------------
from app.database import Base  # noqa: E402
import app.models  # noqa: F401, E402  ← registers all ORM models on Base.metadata

# ---------------------------------------------------------------------------
# Alembic configuration object (provides access to alembic.ini values)
# ---------------------------------------------------------------------------
config = context.config

# Interpret the alembic.ini logging section
if config.config_file_name is not None:
    fileConfig(config.config_file_name)

# Override the sqlalchemy.url with our environment-sourced value
config.set_main_option("sqlalchemy.url", settings.DATABASE_URL)

# Metadata that autogenerate inspects to compute diffs
target_metadata = Base.metadata


# ---------------------------------------------------------------------------
# OFFLINE mode — generates SQL script without connecting to the DB
# ---------------------------------------------------------------------------
def run_migrations_offline() -> None:
    """
    Run migrations without a live DB connection.
    Useful for generating SQL scripts for review or DBA handoff.
    """
    url = config.get_main_option("sqlalchemy.url")
    context.configure(
        url=url,
        target_metadata=target_metadata,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
        compare_type=True,          # Detect column type changes
        compare_server_default=True,  # Detect server default changes
    )

    with context.begin_transaction():
        context.run_migrations()


# ---------------------------------------------------------------------------
# ONLINE mode — connects to PostgreSQL and runs migrations directly
# ---------------------------------------------------------------------------
def run_migrations_online() -> None:
    """
    Run migrations against a live database connection.
    This is the standard mode used by `alembic upgrade head`.
    """
    connectable = engine_from_config(
        config.get_section(config.config_ini_section, {}),
        prefix="sqlalchemy.",
        poolclass=pool.NullPool,  # No pooling for migration scripts
    )

    with connectable.connect() as connection:
        context.configure(
            connection=connection,
            target_metadata=target_metadata,
            compare_type=True,           # Detect column type changes
            compare_server_default=True,  # Detect server default changes
        )

        with context.begin_transaction():
            context.run_migrations()


# ---------------------------------------------------------------------------
# Entry point — Alembic calls this when env.py is executed
# ---------------------------------------------------------------------------
if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
