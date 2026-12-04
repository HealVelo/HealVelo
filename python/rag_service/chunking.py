from dataclasses import dataclass

from .config import get_settings
from .embeddings import get_embedding_model


@dataclass(frozen=True)
class TextSegment:
    text: str
    locator: dict[str, str | int]


@dataclass(frozen=True)
class TextChunk:
    index: int
    text: str
    locator: dict[str, str | int]


def chunk_segments(segments: list[TextSegment]) -> list[TextChunk]:
    settings = get_settings()
    tokenizer = get_embedding_model().tokenizer
    size = settings.chunk_size_tokens
    overlap = min(settings.chunk_overlap_tokens, size - 1)
    stride = size - overlap
    chunks: list[TextChunk] = []

    for segment in segments:
        clean_text = segment.text.strip()
        if not clean_text:
            continue

        token_ids = tokenizer.encode(clean_text, add_special_tokens=False)
        for start in range(0, len(token_ids), stride):
            token_window = token_ids[start : start + size]
            if not token_window:
                break

            text = tokenizer.decode(token_window, skip_special_tokens=True).strip()
            if text:
                chunks.append(TextChunk(index=len(chunks), text=text, locator=segment.locator))
            if start + size >= len(token_ids):
                break

            if len(chunks) > settings.max_chunks_per_document:
                raise ValueError("Dokumen menghasilkan terlalu banyak chunk untuk diproses.")

    if len(chunks) > settings.max_chunks_per_document:
        raise ValueError("Dokumen menghasilkan terlalu banyak chunk untuk diproses.")
    return chunks
