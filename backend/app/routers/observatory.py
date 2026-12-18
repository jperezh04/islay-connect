"""Rutas del Observatorio Económico Territorial (Módulo H) y catálogos base."""
from __future__ import annotations

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.config import (
    VALID_CATEGORIES,
    VALID_CONTACT_STATUSES,
    VALID_DEMAND_STATUSES,
    VALID_DISTRICTS,
)
from app.database import get_db
from app.schemas import ObservatorySummary
from app.services.observatory_service import build_observatory_summary

router = APIRouter(prefix="/api/v1", tags=["Observatorio Territorial y Catálogos"])


@router.get("/observatory/summary", response_model=ObservatorySummary)
def get_observatory_summary(
    district: str | None = Query(default=None),
    category: str | None = Query(default=None),
    db: Session = Depends(get_db),
) -> ObservatorySummary:
    return build_observatory_summary(db, district=district, category=category)


@router.get("/meta/catalogs")
def get_catalogs() -> dict:
    return {
        "categories": VALID_CATEGORIES,
        "districts": VALID_DISTRICTS,
        "demand_statuses": VALID_DEMAND_STATUSES,
        "contact_statuses": VALID_CONTACT_STATUSES,
        "common_requirements": [
            "Carnet de sanidad vigente",
            "Certificación BPM vigente",
            "Póliza SCTR",
            "Licencia municipal",
            "Certificado ITSE Defensa Civil",
            "SOAT vigente",
            "Revisión técnica MTC",
            "Habilitación MTC Carga",
            "Plan de Seguridad SST",
            "Certificación ISO 45001",
            "Registro EPS saneamiento",
        ],
    }
