from sqlalchemy import create_engine, text, update
from sqlalchemy.engine import make_url
from sqlalchemy.orm import sessionmaker

from .config import get_settings
from .models import Base, RagDocument


def _sqlalchemy_url(raw_url: str) -> str:
    url = make_url(raw_url)
    if url.drivername in {"postgres", "postgresql"}:
        url = url.set(drivername="postgresql+psycopg")
    return url.render_as_string(hide_password=False)


settings = get_settings()
engine = create_engine(
    _sqlalchemy_url(settings.database_url),
    pool_pre_ping=True,
    pool_size=5,
    max_overflow=5,
    pool_recycle=1800,
)
SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


def initialize_database() -> None:
    with engine.begin() as connection:
        connection.execute(text("CREATE EXTENSION IF NOT EXISTS vector"))
    Base.metadata.create_all(bind=engine)
    # create_all does not add columns to existing installations. Keep RAG upgrades
    # idempotent so a redeploy can safely extend the document table in place.
    with engine.begin() as connection:
        connection.execute(text(
            "ALTER TABLE rag_documents ADD COLUMN IF NOT EXISTS category_id BIGINT "
            "REFERENCES rag_categories(id) ON DELETE SET NULL"
        ))
        connection.execute(text(
            "CREATE INDEX IF NOT EXISTS ix_rag_documents_category_id ON rag_documents(category_id)"
        ))
    with SessionLocal.begin() as session:
        session.execute(
            update(RagDocument)
            .where(RagDocument.status.in_(["queued", "processing"]))
            .values(status="failed", error_message="Pemrosesan terhenti saat service dimulai ulang. Unggah ulang berkas untuk mencoba kembali.")
        )


if __name__ == "__main__":
    initialize_database()
    print("EasyFisio RAG schema is ready.")
