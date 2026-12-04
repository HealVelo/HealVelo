FROM python:3.11-slim

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PIP_NO_CACHE_DIR=1 \
    HF_HOME=/data/huggingface

RUN apt-get update && apt-get install -y --no-install-recommends \
      libgomp1 \
      tesseract-ocr \
      tesseract-ocr-eng \
      tesseract-ocr-ind \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
COPY requirements.txt ./requirements.txt
RUN python -m pip install --upgrade pip \
    && pip install --index-url https://download.pytorch.org/whl/cpu "torch>=2.4,<3.0" \
    && pip install -r requirements.txt

COPY rag_service ./rag_service

EXPOSE 8000
CMD ["sh", "-c", "uvicorn rag_service.main:app --host 0.0.0.0 --port ${PORT:-8000} --workers 1"]
