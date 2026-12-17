from __future__ import annotations

from pathlib import Path

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel

from .config import Settings, load_settings, save_settings

app = FastAPI(title="Segundo Cérebro Clínico", version="0.1.0")

# CORS restrito a localhost
app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=r"^http://(localhost|127\.0\.0\.1)(:\d+)?$",
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health() -> dict:
    return {"status": "ok"}


class SettingsOut(Settings):
    gemini_api_key: str = ""  # mascarada
    has_gemini_key: bool = False


class SettingsIn(Settings):
    # None/"" na chave = manter a existente
    pass


def _mask(s: Settings) -> SettingsOut:
    d = s.model_dump()
    has = bool(d["gemini_api_key"])
    d["gemini_api_key"] = ("••••" + s.gemini_api_key[-4:]) if has else ""
    return SettingsOut(**d, has_gemini_key=has)


@app.get("/api/settings", response_model=SettingsOut)
def get_settings() -> SettingsOut:
    return _mask(load_settings())


@app.put("/api/settings", response_model=SettingsOut)
def put_settings(new: SettingsIn) -> SettingsOut:
    current = load_settings()
    data = new.model_dump()
    # Chave mascarada ou vazia => não sobrescrever
    if not data["gemini_api_key"] or data["gemini_api_key"].startswith("••••"):
        data["gemini_api_key"] = current.gemini_api_key
    s = Settings(**data)
    save_settings(s)
    return _mask(s)


@app.get("/api/settings/check-paths")
def check_paths() -> dict:
    s = load_settings()
    return {
        "library_exists": Path(s.library_path).is_dir(),
        "data_exists": Path(s.data_path).is_dir(),
    }


# Frontend compilado (produção local)
_dist = Path(__file__).resolve().parents[2] / "frontend" / "dist"
if _dist.is_dir():
    app.mount("/assets", StaticFiles(directory=_dist / "assets"), name="assets")

    @app.get("/{full_path:path}")
    def spa(full_path: str) -> FileResponse:
        f = _dist / full_path
        return FileResponse(f if f.is_file() else _dist / "index.html")
