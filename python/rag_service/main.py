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
from sqlalchemy import func, select, text
from sqlalchemy.exc import IntegrityError

from .config import get_settings
from .db import SessionLocal, engine, initialize_database
from .embeddings import model_is_loaded
from .models import RagCategory, RagChunk, RagDocument, RagQuestion
from .personalization import get_chatbot_settings, save_chatbot_settings
from .rag import answer_question, overview_data, process_document_job
from .schemas import CategoryCreate, CategoryUpdate, ChatRequest, DocumentCategoryAssignment, PersonalizationSettings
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


@app.get("/internal/admin/settings")
def admin_settings(_: None = Depends(require_service_token)) -> dict:
    with SessionLocal() as session:
        return {"settings": get_chatbot_settings(session)}


@app.put("/internal/admin/settings")
def update_admin_settings(
    payload: PersonalizationSettings,
    _: None = Depends(require_service_token),
) -> dict:
    with SessionLocal() as session:
        settings = save_chatbot_settings(session, payload.model_dump())
        return {"settings": settings}


def _category_payload(category: RagCategory, document_count: int | None = None) -> dict:
    return {
        "id": category.id,
        "name": category.name,
        "description": category.description,
        "is_active": category.is_active,
        "document_count": document_count,
        "created_at": category.created_at.isoformat() if category.created_at else None,
    }


@app.get("/internal/admin/categories")
def list_categories(_: None = Depends(require_service_token)) -> dict:
    with SessionLocal() as session:
        categories = session.scalars(select(RagCategory).order_by(RagCategory.name.asc())).all()
        counts = dict(session.execute(
            select(RagDocument.category_id, func.count(RagDocument.id))
            .where(RagDocument.category_id.is_not(None))
            .group_by(RagDocument.category_id)
        ).all())
        return {"categories": [_category_payload(item, counts.get(item.id, 0)) for item in categories]}


@app.post("/internal/admin/categories", status_code=201)
def create_category(
    payload: CategoryCreate,
    _: None = Depends(require_service_token),
) -> dict:
    with SessionLocal() as session:
        category = RagCategory(
            name=payload.name.strip(),
            description=payload.description.strip() if payload.description else None,
            is_active=payload.is_active,
        )
        session.add(category)
        try:
            session.commit()
        except IntegrityError as exception:
            session.rollback()
            raise HTTPException(status_code=409, detail="Nama kategori sudah digunakan.") from exception
        session.refresh(category)
        return {"category": _category_payload(category, 0)}


@app.patch("/internal/admin/categories/{category_id}")
def update_category(
    category_id: int,
    payload: CategoryUpdate,
    _: None = Depends(require_service_token),
) -> dict:
    with SessionLocal() as session:
        category = session.get(RagCategory, category_id)
        if category is None:
            raise HTTPException(status_code=404, detail="Kategori tidak ditemukan.")
        changes = payload.model_dump(exclude_unset=True)
        if "name" in changes and changes["name"] is not None:
            category.name = changes["name"].strip()
        if "description" in changes:
            category.description = changes["description"].strip() if changes["description"] else None
        if "is_active" in changes and changes["is_active"] is not None:
            category.is_active = changes["is_active"]
        try:
            session.commit()
        except IntegrityError as exception:
            session.rollback()
            raise HTTPException(status_code=409, detail="Nama kategori sudah digunakan.") from exception
        session.refresh(category)
        count = session.scalar(
            select(func.count()).select_from(RagDocument).where(RagDocument.category_id == category_id)
        ) or 0
        return {"category": _category_payload(category, count)}


@app.delete("/internal/admin/categories/{category_id}")
def delete_category(category_id: int, _: None = Depends(require_service_token)) -> dict:
    with SessionLocal() as session:
        category = session.get(RagCategory, category_id)
        if category is None:
            raise HTTPException(status_code=404, detail="Kategori tidak ditemukan.")
        session.delete(category)
        session.commit()
    return {"deleted": True, "id": category_id}


@app.post("/internal/admin/documents", status_code=202)
def upload_document(
    background_tasks: BackgroundTasks,
    uploaded_by: int = Form(..., ge=1),
    category_id: int | None = Form(default=None, ge=1),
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
        if category_id is not None and session.get(RagCategory, category_id) is None:
            raise HTTPException(status_code=422, detail="Kategori dokumen tidak ditemukan.")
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
            existing.category_id = category_id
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
                category_id=category_id,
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


@app.patch("/internal/admin/documents/{document_id}/category")
def update_document_category(
    document_id: int,
    payload: DocumentCategoryAssignment,
    _: None = Depends(require_service_token),
) -> dict:
    with SessionLocal() as session:
        document = session.get(RagDocument, document_id)
        if document is None:
            raise HTTPException(status_code=404, detail="Dokumen tidak ditemukan.")
        if payload.category_id is not None and session.get(RagCategory, payload.category_id) is None:
            raise HTTPException(status_code=422, detail="Kategori dokumen tidak ditemukan.")
        document.category_id = payload.category_id
        session.commit()
        return {"document": _document_payload(document)}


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
