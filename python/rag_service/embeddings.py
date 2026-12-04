import threading

import numpy as np
from .config import get_settings
from sentence_transformers import SentenceTransformer


_model_lock = threading.Lock()
_encode_lock = threading.Lock()
_model: SentenceTransformer | None = None


def get_embedding_model() -> SentenceTransformer:
    global _model
    if _model is None:
        with _model_lock:
            if _model is None:
                settings = get_settings()
                _model = SentenceTransformer(settings.embedding_model, device=settings.embedding_device)
    return _model


def embed_passages(texts: list[str]) -> list[list[float]]:
    model = get_embedding_model()
    with _encode_lock:
        vectors = model.encode(
            [f"passage: {text}" for text in texts],
            batch_size=16,
            normalize_embeddings=True,
            convert_to_numpy=True,
            show_progress_bar=False,
        )
    return np.asarray(vectors, dtype=np.float32).tolist()


def embed_query(text: str) -> list[float]:
    model = get_embedding_model()
    with _encode_lock:
        vector = model.encode(
            f"query: {text.strip()}",
            normalize_embeddings=True,
            convert_to_numpy=True,
            show_progress_bar=False,
        )
    return np.asarray(vector, dtype=np.float32).tolist()


def model_is_loaded() -> bool:
    return _model is not None
