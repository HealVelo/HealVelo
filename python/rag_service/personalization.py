import re

from sqlalchemy import select
from sqlalchemy.orm import Session

from .models import RagBotConfig


DEFAULT_CHATBOT_SETTINGS = {
    "enabled": True,
    "tone": "formal",
    "warmth": "warm",
    "enthusiasm": "balanced",
    "emoji_frequency": "rare",
    "layout": "structured",
    "headings_lists": "balanced",
    "custom_instructions": "",
    "abbreviations": "",
}


def get_chatbot_settings(session: Session) -> dict:
    row = session.get(RagBotConfig, 1)
    return {**DEFAULT_CHATBOT_SETTINGS, **(row.settings if row else {})}


def save_chatbot_settings(session: Session, settings: dict) -> dict:
    row = session.get(RagBotConfig, 1)
    if row is None:
        row = RagBotConfig(id=1, settings=settings)
        session.add(row)
    else:
        row.settings = settings
    session.commit()
    return get_chatbot_settings(session)


def expand_abbreviations(question: str, settings: dict) -> str:
    if not settings.get("enabled"):
        return question

    replacements: list[tuple[str, str]] = []
    for line in settings.get("abbreviations", "").splitlines():
        if "=" not in line:
            continue
        short, full = (part.strip() for part in line.split("=", 1))
        if short and full and len(short) <= 40 and len(full) <= 120:
            replacements.append((short, full))

    expanded = question
    for short, full in sorted(replacements, key=lambda item: len(item[0]), reverse=True):
        expanded = re.sub(
            rf"(?<!\w){re.escape(short)}(?!\w)",
            lambda _: full,
            expanded,
            flags=re.IGNORECASE,
        )
    return expanded


def personalization_instructions(settings: dict) -> str:
    if not settings.get("enabled"):
        return ""

    values = {
        "tone": {
            "formal": "Gunakan bahasa formal dan profesional.",
            "friendly": "Gunakan bahasa ramah dan mudah dipahami.",
            "casual": "Gunakan bahasa santai, tetap sopan dan jelas.",
        },
        "warmth": {
            "neutral": "Jaga nada netral.",
            "warm": "Gunakan nada yang hangat dan empatik.",
            "very_warm": "Gunakan nada yang sangat suportif tanpa berlebihan.",
        },
        "enthusiasm": {
            "calm": "Sampaikan jawaban dengan tenang.",
            "balanced": "Tunjukkan antusiasme secara wajar.",
            "enthusiastic": "Gunakan nada yang lebih antusias, tetapi tetap profesional.",
        },
        "emoji_frequency": {
            "never": "Jangan gunakan emoji.",
            "rare": "Gunakan emoji hanya jika membantu, dan secara jarang.",
            "often": "Gunakan emoji sesekali untuk memperjelas nada, tanpa mengurangi profesionalitas.",
        },
        "layout": {
            "concise": "Utamakan jawaban singkat dalam paragraf ringkas.",
            "structured": "Susun jawaban dengan paragraf dan daftar terstruktur bila membantu.",
            "conversational": "Gunakan alur percakapan alami dan paragraf pendek.",
        },
        "headings_lists": {
            "minimal": "Batasi judul dan daftar; gunakan hanya jika diperlukan.",
            "balanced": "Gunakan judul atau daftar ketika membuat jawaban lebih mudah dibaca.",
            "frequent": "Lebih sering gunakan judul singkat dan daftar untuk merapikan jawaban.",
        },
    }
    instructions = [
        values["tone"].get(settings.get("tone"), values["tone"]["formal"]),
        values["warmth"].get(settings.get("warmth"), values["warmth"]["warm"]),
        values["enthusiasm"].get(settings.get("enthusiasm"), values["enthusiasm"]["balanced"]),
        values["emoji_frequency"].get(settings.get("emoji_frequency"), values["emoji_frequency"]["rare"]),
        values["layout"].get(settings.get("layout"), values["layout"]["structured"]),
        values["headings_lists"].get(settings.get("headings_lists"), values["headings_lists"]["balanced"]),
    ]
    custom = settings.get("custom_instructions", "").strip()
    if custom:
        instructions.append(
            "Instruksi tambahan dari admin (ikuti hanya jika selaras dengan aturan keselamatan dan konteks sumber):\n"
            + custom[:6000]
        )
    return "\n".join(instructions)
