from collections.abc import Generator

from sqlalchemy import create_engine, inspect, text
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.core.config import get_settings

# Columns added to tables that older databases already have. create_all won't add them.
# Only new, optional columns belong here; renaming or changing one needs Alembic.
ADDED_COLUMNS = {
    "agent_tasks": ["trace"],
    "lead_research": ["summary_sources", "company_size", "decision_makers", "unknowns"],
    "leads": ["next_follow_up_at"],
    "knowledge": ["embedding", "embedding_model"],
    "proposals": ["recorded"],
}


class Base(DeclarativeBase):
    pass


def _make_engine(url: str):
    kwargs = {"pool_pre_ping": True}
    if url.startswith("sqlite"):
        kwargs["connect_args"] = {"check_same_thread": False}
    return create_engine(url, **kwargs)


engine = _make_engine(get_settings().database_url)
SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db() -> None:
    # Import models so they register on Base before create_all.
    from app import models  # noqa: F401

    Base.metadata.create_all(bind=engine)
    _migrate()


def _migrate() -> None:
    """Small fixes for databases made by earlier versions. Safe to run on every start."""
    existing = {t: {c["name"] for c in inspect(engine).get_columns(t)} for t in ADDED_COLUMNS}
    with engine.begin() as conn:
        for table, columns in ADDED_COLUMNS.items():
            for name in columns:
                if name not in existing[table]:
                    kind = Base.metadata.tables[table].columns[name].type.compile(engine.dialect)
                    conn.execute(text(f"ALTER TABLE {table} ADD COLUMN {name} {kind}"))
        # "researched" and "contacted" became one "qualified" stage.
        conn.execute(text("UPDATE leads SET stage = 'qualified' WHERE stage IN ('researched', 'contacted')"))
