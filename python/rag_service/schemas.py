from pydantic import BaseModel, Field


class ChatRequest(BaseModel):
    question: str = Field(min_length=3, max_length=2000)
    user_id: int | None = Field(default=None, ge=1)
    user_role: str | None = Field(default=None, max_length=40)
