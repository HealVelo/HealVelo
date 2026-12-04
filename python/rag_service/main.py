import hashlib
import io
import logging
import tempfile
import zipfile
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import BackgroundTasks, Depends, FastAPI, File, Form, HTTPException, UploadFile
from fastapi.responses import JSONResponse
from PIL import Image
from sqlalchemy import select, text

from .config import get_settings
from .db import SessionLocal, engine, initialize_database
from .embeddings import model_is_loaded
from .models import RagChunk, RagDocument, RagQuestion
from .rag import answer_question, overview_data, process_document_job
from .schemas import ChatRequest
from .security import require_service_token


logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)
ALLOWED_EXTENSIONS = {".pdf", ".xlsx", ".xls", ".xlsm", ".csv", ".png", ".jpg", ".jpeg", ".webp", ".tif", ".tiff", ".bmp"}


@asynccontextmanager
async def lifespan(_: FastAPI):
    initialize_database()
    yield
    engine.dispose()


app = FastAPI(
    title="EasyFisio RAG Service",
    version="1.0.0",
    lifespan=lifespan,
    docs_url=None,
    redoc_url=None,
)


def _document_payload(document: RagDocument, duplicate: bool = False) -> dict:
    return {
        "id": document.id,
        "filename": document.filename,
        "status": document.status,
        "chunk_count": document.chunk_count,
        "duplicate": duplicate,
    }


@app.get("/health")
def health() -> dict:
    with SessionLocal() as session:
        session.execute(text("SELECT 1"))
        vector_enabled = bool(session.scalar(
            text("SELECT EXISTS (SELECT 1 FROM pg_extension WHERE extname = 'vector')")
        ))
    return {
        "status": "ok" if vector_enabled else "degraded",
        "vector_enabled": vector_enabled,
        "embedding_model": get_settings().embedding_model,
        "embedding_model_loaded": model_is_loaded(),
    }


@app.post("/v1/chat")
def chat(payload: ChatRequest, _: None = Depends(require_service_token)) -> dict:
    try:
        return answer_question(payload.question, payload.user_id, payload.user_role)
    except Exception as exception:
        logger.exception("RAG chat request failed")
        raise HTTPException(status_code=503, detail="Asisten RAG belum dapat menjawab saat ini.") from exception


@app.get("/internal/admin/overview")
def admin_overview(_: None = Depends(require_service_token)) -> dict:
    with SessionLocal() as session:
        return overview_data(session)


@app.post("/internal/admin/documents", status_code=202)
def upload_document(
    background_tasks: BackgroundTasks,
    uploaded_by: int = Form(..., ge=1),
    file: UploadFile = File(...),
    _: None = Depends(require_service_token),
) -> JSONResponse:
    settings = get_settings()
    original_name = Path(file.filename or "unggahan").name[:255]
    extension = Path(original_name).suffix.lower()
    if extension not in ALLOWED_EXTENSIONS:
        raise HTTPException(status_code=415, detail="Format yang didukung: PDF, Excel, CSV, dan gambar.")

    content = file.file.read(settings.max_upload_bytes + 1)
    if not content:
        raise HTTPException(status_code=422, detail="Berkas kosong.")
    if len(content) > settings.max_upload_bytes:
        raise HTTPException(status_code=413, detail="Ukuran berkas melewati batas 20 MB.")

    if extension == ".pdf" and b"%PDF-" not in content[:1024]:
        raise HTTPException(status_code=415, detail="Isi berkas tidak terdeteksi sebagai PDF.")
    if extension in {".png", ".jpg", ".jpeg", ".webp", ".tif", ".tiff", ".bmp"}:
        try:
            with Image.open(io.BytesIO(content)) as image:
                width, height = image.size
                image.verify()
                if width * height > 35_000_000:
                    raise HTTPException(status_code=413, detail="Resolusi gambar melebihi 35 megapiksel.")
        except HTTPException:
            raise
        except Exception as exception:
            raise HTTPException(status_code=415, detail="Isi berkas tidak terdeteksi sebagai gambar.") from exception
    if extension in {".xlsx", ".xlsm"}:
        stream = io.BytesIO(content)
        if not zipfile.is_zipfile(stream):
            raise HTTPException(status_code=415, detail="Isi berkas tidak terdeteksi sebagai Excel.")
        try:
            with zipfile.ZipFile(stream) as archive:
                expanded_size = sum(item.file_size for item in archive.infolist())
                if expanded_size > 200_000_000:
                    raise HTTPException(status_code=413, detail="Konten Excel yang diekstrak melebihi batas 200 MB.")
        except HTTPException:
            raise
        except zipfile.BadZipFile as exception:
            raise HTTPException(status_code=415, detail="Isi berkas tidak terdeteksi sebagai Excel.") from exception

    sha256 = hashlib.sha256(content).hexdigest()
    with SessionLocal() as session:
        existing = session.scalar(select(RagDocument).where(RagDocument.sha256 == sha256))
        if existing and existing.status != "failed":
            return JSONResponse(
                status_code=409,
                content={"detail": "Berkas dengan isi yang sama sudah pernah diunggah.", "document": _document_payload(existing, True)},
            )

        if existing:
            existing.filename = original_name
            existing.mime_type = file.content_type or "application/octet-stream"
            existing.file_size = len(content)
            existing.status = "queued"
            existing.uploaded_by = uploaded_by
            existing.chunk_count = 0
            existing.error_message = None
            session.query(RagChunk).filter(RagChunk.document_id == existing.id).delete()
            document_id = existing.id
        else:
            document = RagDocument(
                filename=original_name,
                mime_type=file.content_type or "application/octet-stream",
                sha256=sha256,
                file_size=len(content),
                status="queued",
                uploaded_by=uploaded_by,
            )
            session.add(document)
            session.flush()
            document_id = document.id
        session.commit()

    with tempfile.NamedTemporaryFile(prefix="easyfisio-rag-", suffix=extension, delete=False) as temporary:
        temporary.write(content)
        temporary_path = temporary.name

    background_tasks.add_task(process_document_job, document_id, temporary_path)
    return JSONResponse(status_code=202, content={"message": "Berkas masuk antrean pemrosesan.", "document": {"id": document_id, "filename": original_name, "status": "queued"}})


@app.delete("/internal/admin/documents/{document_id}")
def delete_document(document_id: int, _: None = Depends(require_service_token)) -> dict:
    with SessionLocal() as session:
        document = session.get(RagDocument, document_id)
        if document is None:
            raise HTTPException(status_code=404, detail="Dokumen tidak ditemukan.")
        session.delete(document)
        session.commit()
    return {"deleted": True, "id": document_id}


@app.get("/internal/admin/questions/{question_id}")
def get_question(question_id: int, _: None = Depends(require_service_token)) -> dict:
    with SessionLocal() as session:
        question = session.get(RagQuestion, question_id)
        if question is None:
            raise HTTPException(status_code=404, detail="Pertanyaan tidak ditemukan.")
        return {
            "id": question.id,
            "user_id": question.user_id,
            "user_role": question.user_role,
            "question": question.question,
            "answer": question.answer,
            "sources": question.sources or [],
            "created_at": question.created_at.isoformat() if question.created_at else None,
        }
