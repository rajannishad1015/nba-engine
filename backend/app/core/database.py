from sqlalchemy import create_engine
from sqlalchemy.orm import declarative_base, sessionmaker
from app.core.config import settings

db_url = settings.DATABASE_URL

# Use SQLite for local dev when no real Postgres is configured
if (
    not db_url
    or db_url.startswith("postgresql://postgres:nba_password_2026@db.supabase.co")
    or db_url == "sqlite:///./nba_dev.db"
    or "placeholder" in db_url
):
    db_url = "sqlite:///./nba_dev.db"

engine_kwargs: dict = {"pool_pre_ping": True}

if db_url.startswith("sqlite"):
    engine_kwargs = {"connect_args": {"check_same_thread": False}}
else:
    try:
        import psycopg2  # noqa: F401
    except ImportError:
        db_url = "sqlite:///./nba_dev.db"
        engine_kwargs = {"connect_args": {"check_same_thread": False}}

engine = create_engine(db_url, **engine_kwargs)

SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

Base = declarative_base()


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
