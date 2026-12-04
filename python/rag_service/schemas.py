from typing import Literal

from pydantic import BaseModel, Field, field_validator


class ChatRequest(BaseModel):
    question: str = Field(min_length=3, max_length=2000)
    user_id: int | None = Field(default=None, ge=1)
    user_role: str | None = Field(default=None, max_length=40)


class PersonalizationSettings(BaseModel):
    enabled: bool = True
    tone: Literal["formal", "friendly", "casual"] = "formal"
    warmth: Literal["neutral", "warm", "very_warm"] = "warm"
    enthusiasm: Literal["calm", "balanced", "enthusiastic"] = "balanced"
    emoji_frequency: Literal["never", "rare", "often"] = "rare"
    layout: Literal["concise", "structured", "conversational"] = "structured"
    headings_lists: Literal["minimal", "balanced", "frequent"] = "balanced"
    custom_instructions: str = Field(default="", max_length=6000)
    abbreviations: str = Field(default="", max_length=12000)


class CategoryCreate(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    description: str | None = Field(default=None, max_length=500)
    is_active: bool = True

    @field_validator("name")
    @classmethod
    def normalize_name(cls, value: str) -> str:
        value = value.strip()
        if len(value) < 2:
            raise ValueError("Nama kategori minimal dua karakter.")
        return value


class CategoryUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=2, max_length=120)
    description: str | None = Field(default=None, max_length=500)
    is_active: bool | None = None

    @field_validator("name")
    @classmethod
    def normalize_name(cls, value: str | None) -> str | None:
        if value is None:
            return value
        value = value.strip()
        if len(value) < 2:
            raise ValueError("Nama kategori minimal dua karakter.")
        return value


class DocumentCategoryAssignment(BaseModel):
    category_id: int | None = Field(default=None, ge=1)
