# EasyFisio RAG service

Python service behind the public EasyFisio AI Assistant widget and the admin/supervisor knowledge-base dashboard.

## What it does

- Extracts text from PDF, XLS/XLSX/CSV, and image files. Images and scanned PDF pages use Tesseract OCR (`ind+eng`).
- Splits extracted text into **500-token chunks with 80-token overlap**.
- Creates normalized 768-dimensional embeddings with `intfloat/multilingual-e5-base`, using `passage: ` for stored text and `query: ` for user questions.
- Stores documents, extracted chunks, vectors, and chatbot question logs in the existing PostgreSQL database. Similarity search uses pgvector cosine distance and an HNSW index.
- Uses Gemini or Groq to write a grounded answer from retrieved chunks. A second provider can be configured as a fallback. If no provider is configured or both fail, the service returns the retrieved excerpts instead of inventing an answer.
- Stores chatbot personalization, abbreviation mappings, document categories, and question logs in PostgreSQL. Admins can change reply tone, warmth, enthusiasm, emoji frequency, layout, and custom instructions.
- Accepts public widget traffic through Laravel's rate-limited proxy. The Python service requires a shared bearer token and should only be reachable over Railway private networking.

The embedding model is for retrieval; Gemini/Groq provide answer generation. Current uploads store their extracted text and vectors in PostgreSQL. The temporary original upload is deleted after indexing. Question, answer, user ID, role, source references, and response time are kept in `rag_questions` so supervisors can monitor usage.

## Run locally

Requirements: Python 3.11+, PostgreSQL with the pgvector extension available, and Tesseract with Indonesian and English language data.

```bash
cd python
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
```

Set `DATABASE_URL` to the private/local PostgreSQL connection and replace `RAG_API_TOKEN` with a long random secret. Choose one or both LLM providers:

```dotenv
RAG_LLM_PROVIDER=gemini
RAG_LLM_FALLBACK_PROVIDER=groq
RAG_GEMINI_API_KEY=...
RAG_GEMINI_MODEL=your-supported-gemini-model
RAG_GROQ_API_KEY=...
RAG_GROQ_MODEL=your-supported-groq-model
```

Start the service on port 8001 so it does not conflict with Laravel's local server:

```bash
uvicorn rag_service.main:app --host 127.0.0.1 --port 8001 --workers 1
```

The API enables `vector` and creates its `rag_*` tables and indexes during startup. Existing `rag_documents` tables are upgraded with an optional category reference. Set these Laravel values in the root `.env`:

```dotenv
RAG_SERVICE_URL=http://127.0.0.1:8001
RAG_SERVICE_TOKEN=<same-secret-as-RAG_API_TOKEN>
RAG_SERVICE_TIMEOUT=180
```

The chatbot widget appears at the lower-left corner of public and signed-in pages. The `/rag/chat` path redirects to the landing page because chat is now provided through the widget. Sign in with an admin or supervisor account to use the RAG dashboard, manage documents and categories, view public and signed-in questions, and edit personalization at `/supervisor/rag/personalization`.

## Deploy as a Railway service

1. Add a service from the same EasyFisio GitHub repository and set its **Root Directory** to `python`. Railway will build `python/Dockerfile`; leave the start command empty so the Dockerfile command runs.
2. Attach the existing Railway PostgreSQL service to the Python service. Set `DATABASE_URL` to the PostgreSQL service's private connection string, for example `${{Postgres.DATABASE_URL}}`. Do not use the public TCP proxy for service-to-service traffic.
3. Set `RAG_API_TOKEN` to a long random secret. Set `RAG_LLM_PROVIDER`, `RAG_GEMINI_API_KEY`, `RAG_GEMINI_MODEL`, `RAG_GROQ_API_KEY`, `RAG_GROQ_MODEL`, and optionally `RAG_LLM_FALLBACK_PROVIDER` on the Python service. Keep both provider keys server-side.
4. Give the Python service a private service name such as `rag`. In the Laravel `HealVelo` service set:

   ```dotenv
   RAG_SERVICE_URL=http://rag.railway.internal:8000
   RAG_SERVICE_TOKEN=<same-secret-as-RAG_API_TOKEN>
   RAG_SERVICE_TIMEOUT=180
   ```

5. Add a Railway volume mounted at `/data` to the Python service and keep `HF_HOME=/data/huggingface` so the E5 model cache survives redeploys. The first model download is large and CPU inference is enabled by default; allocate enough memory for the model and OCR workload.
6. Keep one Railway replica for this first version (the container runs one Uvicorn worker and uses FastAPI background tasks for indexing). Deploy the Python service and Laravel service. The Python startup enables `vector` with `CREATE EXTENSION IF NOT EXISTS vector`. The current EasyFisio Railway Postgres reports this extension as available. If startup reports insufficient permission, run `CREATE EXTENSION IF NOT EXISTS vector;` once in the Railway PostgreSQL query console using the database owner.

The LLM keys and shared RAG token are never sent to the browser. Laravel proxies public chat, upload, category, personalization, and dashboard requests. The Gemini-compatible endpoint is `https://generativelanguage.googleapis.com/v1beta/openai/chat/completions`; Groq uses `https://api.groq.com/openai/v1/chat/completions`. Only retrieved excerpts are sent to the selected answer-generation provider.

## Upload limits and dashboard

- Maximum upload size: 20 MB.
- PDF limit: 200 pages. Scanned pages are OCR'd when embedded text is absent.
- Excel/CSV limit: 100,000 cells. XLSX decompressed content is limited to 200 MB.
- Image limit: 35 megapixels. Supported formats: PNG, JPG/JPEG, WebP, TIFF, and BMP.
- Identical file contents are detected with SHA-256 and are not indexed twice.
- If the service restarts during indexing, the dashboard marks queued work as failed. Re-upload the same file to retry it.
- The admin/supervisor dashboard shows up to the latest 50 documents and 100 questions; document processing status refreshes every four seconds while indexing.
- Documents may be assigned to categories. Inactive categories remain stored but their documents are excluded from retrieval. Deleting a category keeps its documents and clears their category assignment.
- Chat personalization is stored in the PostgreSQL `rag_bot_config` table. Disabling it restores the default style and disables abbreviation expansion; the grounding and physiotherapy safety rules remain in effect.

If Tesseract cannot read a document, verify that its language data includes `ind` and `eng`. OCR may not preserve table layout perfectly; check the source file when a retrieved passage looks incomplete.
