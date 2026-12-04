from functools import lru_cache
from pathlib import Path

from dotenv import load_dotenv
from pydantic import Field, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


PYTHON_ENV_FILE = Path(__file__).resolve().parents[1] / ".env"
load_dotenv(PYTHON_ENV_FILE, override=False)


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=PYTHON_ENV_FILE, env_prefix="RAG_", extra="ignore")

    database_url: str = Field(validation_alias="DATABASE_URL")
    api_token: SecretStr = Field(validation_alias="RAG_API_TOKEN")

    embedding_model: str = "intfloat/multilingual-e5-base"
    embedding_device: str = "cpu"
    chunk_size_tokens: int = Field(default=500, ge=100, le=500)
    chunk_overlap_tokens: int = Field(default=80, ge=0, le=200)
    top_k: int = Field(default=5, ge=1, le=12)
    min_similarity: float = Field(default=0.40, ge=-1.0, le=1.0)

    max_upload_bytes: int = Field(default=20 * 1024 * 1024, ge=1024)
    max_pdf_pages: int = Field(default=200, ge=1, le=1000)
    max_excel_cells: int = Field(default=100_000, ge=100)
    max_chunks_per_document: int = Field(default=10_000, ge=1)
    ocr_languages: str = "ind+eng"

    llm_provider: str = Field(default="none", pattern="^(none|gemini|groq)$")
    llm_fallback_provider: str = Field(default="none", pattern="^(none|gemini|groq)$")
    gemini_api_key: SecretStr | None = None
    gemini_model: str | None = None
    groq_api_key: SecretStr | None = None
    groq_model: str | None = None
    llm_timeout_seconds: float = Field(default=45, ge=5, le=180)


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()
