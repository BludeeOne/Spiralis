"""
main.py 

Creates the FastAPI app, allows the Vite dev server (localhost:5173) through
CORS, and mounts the routers in app/routes/. 

from the web -> Cross-Origin Resource Sharing (CORS) is a browser security mechanism that lets 
a web API explicitly allow requests from domains other than the one that served the web page, 
using HTTP headers like Access-Control-Allow-Origin.

Run:  uvicorn app.main:app --reload
run this command from one of two terminals, this one is the backend
"""
import os
import tempfile
from contextlib import asynccontextmanager
from pathlib import Path

from fastapi import FastAPI, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from app import theory_bridge
from app.database.connection_to_db import init_db
from app.audio.detection import extract_features
from app.schemas import AnalysisResponse, AudioFeatures

from app.routes.analyze import router as analyze_router
from app.routes.auth import router as auth_router  # noqa: E402
from app.routes.settings import router as settings_router
from app.routes.songs import router as songs_router


ALLOWED_EXTENSIONS = {".wav", ".mp3", ".m4a", ".flac", ".ogg", ".webm"}
MAX_UPLOAD_BYTES = 50 * 1024 * 1024

@asynccontextmanager
async def lifespan(_app: FastAPI):
    init_db()  # creates backend/spiralis.db and any missing tables on first run
    yield


# The interactive API docs (/docs, /redoc) and the schema (/openapi.json) are
# handy in development but hand anyone a full map of the API. They stay on by
# default so local dev is unchanged; set SPIRALIS_DOCS=off in production to hide
# them. The app's own routes are unaffected either way.
DOCS_ENABLED = os.getenv("SPIRALIS_DOCS", "on").strip().lower() in {"1", "true", "yes", "on"}

app = FastAPI(
    title="Spiralis API",
    version="0.2.0",
    lifespan=lifespan,
    docs_url="/docs" if DOCS_ENABLED else None,
    redoc_url="/redoc" if DOCS_ENABLED else None,
    openapi_url="/openapi.json" if DOCS_ENABLED else None,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://localhost:3000"],  # Vite / CRA dev servers
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(analyze_router)
app.include_router(auth_router)
app.include_router(settings_router)
app.include_router(songs_router)


@app.get("/health")
def health():
    return {"status": "ok"}


#plain `def`, not `async def`: Essentia is CPU-bound and blocking, so FastAPI
@app.post("/analyze", response_model=AnalysisResponse)
def analyze_audio(file: UploadFile):
    suffix = Path(file.filename or "").suffix.lower()
    if suffix not in ALLOWED_EXTENSIONS:
        raise HTTPException(415, f"Unsupported file type '{suffix}'. Allowed: {sorted(ALLOWED_EXTENSIONS)}")

    data = file.file.read(MAX_UPLOAD_BYTES + 1)
    if len(data) > MAX_UPLOAD_BYTES:
        raise HTTPException(413, "File too large (50 MB max)")
    if not data:
        raise HTTPException(400, "Empty file")

    with tempfile.NamedTemporaryFile(suffix=suffix) as tmp:  # MonoLoader needs a real path
        tmp.write(data)
        tmp.flush()
        try:
            features = AudioFeatures(**extract_features(tmp.name))
        except RuntimeError as e:  # Essentia raises RuntimeError on undecodable audio
            raise HTTPException(422, f"Could not decode audio: {e}") from e

    try:
        theory = theory_bridge.analyze(
            [{"pcs": f.pitch_classes, "bass": f.bass} for f in features.frames]
        )
        status = "ok"
    except NotImplementedError as e:
        theory, status = None, f"pending: {e}"

    return AnalysisResponse(features=features, theory=theory, theory_status=status)


from app.routes.analyze import router as analyze_router  # noqa: E402

