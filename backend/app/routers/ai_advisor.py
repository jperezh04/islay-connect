"""Rutas del Copiloto IA de Decisión Empresarial (Gemini 3.1 Flash + respaldo local)."""
from __future__ import annotations

from fastapi import APIRouter, Depends, Header, HTTPException
from sqlalchemy.orm import Session, joinedload

from app.config import GEMINI_API_KEY, GEMINI_MODEL
from app.database import get_db
from app.models import Demand, SupplierProfile
from app.schemas import AIDecisionRequest, AIDecisionResponse
from app.services.ai_decision_service import generate_decision_advice

router = APIRouter(prefix="/api/v1", tags=["Copiloto IA de Decisión"])


@router.get("/ai/status")
def get_ai_status() -> dict:
    return {
        "server_key_configured": bool(GEMINI_API_KEY),
        "model": GEMINI_MODEL,
    }


@router.post("/demands/{demand_id}/ai-advisor", response_model=AIDecisionResponse)
def get_demand_ai_decision_advice(
    demand_id: int,
    payload: AIDecisionRequest,
    x_gemini_api_key: str | None = Header(default=None),
    db: Session = Depends(get_db),
) -> AIDecisionResponse:
    demand = (
        db.query(Demand)
        .options(joinedload(Demand.company))
        .filter(Demand.id == demand_id)
        .first()
    )
    if not demand:
        raise HTTPException(status_code=404, detail="Demanda comercial no encontrada.")

    suppliers = db.query(SupplierProfile).all()
    return generate_decision_advice(
        demand=demand,
        suppliers=suppliers,
        question=payload.question,
        selected_alt_rank=payload.selected_alternative_rank or 1,
        override_api_key=x_gemini_api_key,
    )
