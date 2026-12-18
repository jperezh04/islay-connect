"""Configuración central de Islay Connect."""
from __future__ import annotations

import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")

DATABASE_URL: str = os.getenv(
    "DATABASE_URL", f"sqlite:///{(BASE_DIR / 'islay_connect.db').as_posix()}"
)
SECRET_KEY: str = os.getenv(
    "SECRET_KEY", "islay-connect-mvp-secret-key-mollendo-2026"
)
TOKEN_EXPIRE_HOURS: int = int(os.getenv("TOKEN_EXPIRE_HOURS", "24"))
GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "").strip()
GEMINI_MODEL: str = os.getenv("GEMINI_MODEL", "gemini-3.1-flash-lite").strip()
CORS_ORIGINS: list[str] = [
    origin.strip()
    for origin in os.getenv(
        "CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173,http://localhost:4173",
    ).split(",")
    if origin.strip()
]

VALID_CATEGORIES: list[str] = [
    "Alimentación",
    "Transporte",
    "Hospedaje",
    "Construcción",
    "Mantenimiento",
    "Limpieza",
    "Seguridad",
    "Tecnología",
    "Agricultura",
    "Logística",
    "Otros",
]

VALID_DISTRICTS: list[str] = [
    "Mollendo",
    "Matarani",
    "Mejía",
    "Punta de Bombón",
    "Cocachacra",
    "Deán Valdivia",
    "Arequipa",
]

ISLAY_DISTRICTS: set[str] = {
    "Mollendo",
    "Matarani",
    "Mejía",
    "Punta de Bombón",
    "Cocachacra",
    "Deán Valdivia",
}

VALID_DEMAND_STATUSES: list[str] = [
    "Borrador",
    "Publicada",
    "En evaluación",
    "En negociación",
    "Cerrada",
]

VALID_CONTACT_STATUSES: list[str] = [
    "Pendiente",
    "En negociación",
    "Aceptada",
    "Rechazada",
]
