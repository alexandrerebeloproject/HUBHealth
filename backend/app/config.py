"""Configuração local da app. Nenhum caminho é fixo no código: valores por
defeito aqui, sobrepostos por um ficheiro config.json fora do repositório."""
from __future__ import annotations

import json
import os
import sys
from pathlib import Path

from pydantic import BaseModel


def _default_root() -> Path:
    env = os.environ.get("SCC_ROOT")
    if env:
        return Path(env)
    if sys.platform.startswith("win"):
        return Path("D:/SegundoCerebroClinico")
    return Path.home() / "SegundoCerebroClinico"


def _default_library() -> str:
    if sys.platform.startswith("win"):
        return "D:/Alex/Biblioteca Clínica"
    return str(Path.home() / "Biblioteca Clínica")


ROOT = _default_root()
CONFIG_FILE = Path(os.environ.get("SCC_CONFIG", ROOT / "config.json"))


class Settings(BaseModel):
    provider: str = "gemini"  # "gemini" | "ollama" | "auto"
    gemini_api_key: str = ""
    gemini_model: str = ""
    ollama_url: str = "http://localhost:11434"
    ollama_model: str = "qwen2.5:7b"
    ollama_vision_model: str = "gemma3:4b"
    ollama_embed_model: str = "bge-m3"
    library_path: str = _default_library()
    data_path: str = str(ROOT / "data")
    export_path: str = str(ROOT / "exportacoes")


def load_settings() -> Settings:
    if CONFIG_FILE.exists():
        try:
            data = json.loads(CONFIG_FILE.read_text(encoding="utf-8"))
            return Settings(**data)
        except (ValueError, OSError):
            pass
    return Settings()


def save_settings(s: Settings) -> None:
    CONFIG_FILE.parent.mkdir(parents=True, exist_ok=True)
    CONFIG_FILE.write_text(
        json.dumps(s.model_dump(), ensure_ascii=False, indent=2), encoding="utf-8"
    )
    try:
        os.chmod(CONFIG_FILE, 0o600)
    except OSError:
        pass
