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
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database.connection_to_db import init_db

from app.routes.analyze import router as analyze_router
from app.routes.auth import router as auth_router  # noqa: E402
from app.routes.settings import router as settings_router
from app.routes.songs import router as songs_router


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
