"""Rutas del Motor de Matching Individual (Módulo E), Colaborativo (Módulo F) y Brechas (Módulo G)."""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session, joinedload

from app.algorithms.collaborative_matching import run_collaborative_matching
from app.algorithms.gap_analysis import diagnose_supplier_gaps
from app.algorithms.individual_matching import run_individual_matching
from app.database import get_db
from app.models import Demand, SupplierProfile
from app.routers.helpers import serialize_demand
from app.schemas import (
    CollaborativeMatchingResponse,
    GapDiagnosisOut,
    IndividualMatchingResponse,
)

router = APIRouter(prefix="/api/v1/demands", tags=["Matching Inteligente y Brechas"])


def _get_demand_or_404(demand_id: int, db: Session) -> Demand:
    demand = (
        db.query(Demand)
        .options(joinedload(Demand.company))
        .filter(Demand.id == demand_id)
        .first()
    )
    if not demand:
        raise HTTPException(status_code=404, detail="Demanda comercial no encontrada.")
    return demand


@router.get("/{demand_id}/matching/individual", response_model=IndividualMatchingResponse)
def matching_individual(demand_id: int, db: Session = Depends(get_db)) -> IndividualMatchingResponse:
    demand = _get_demand_or_404(demand_id, db)
    suppliers = db.query(SupplierProfile).all()
    eligible, excluded = run_individual_matching(demand, suppliers)
    has_individual = any(item.covers_individually for item in eligible)

    return IndividualMatchingResponse(
        demand=serialize_demand(demand),
        has_individual_solution=has_individual,
        recommend_collaborative=not has_individual,
        eligible_suppliers=eligible,
        excluded_suppliers=excluded,
        formula_note=(
            "Ponderación oficial: Categoría y servicio 25% · Capacidad operativa 25% · "
            "Requisitos y certificaciones 20% · Ubicación 15% · Experiencia 10% · Disponibilidad 5%. "
            "Los requisitos obligatorios actúan como filtro duro excluyente."
        ),
    )


@router.get("/{demand_id}/matching/collaborative", response_model=CollaborativeMatchingResponse)
def matching_collaborative(
    demand_id: int, db: Session = Depends(get_db)
) -> CollaborativeMatchingResponse:
    demand = _get_demand_or_404(demand_id, db)
    suppliers = db.query(SupplierProfile).all()
    result = run_collaborative_matching(demand, suppliers)

    return CollaborativeMatchingResponse(
        demand=serialize_demand(demand),
        viable=result["viable"],
        alternatives=result["alternatives"],
        eligible_pool_count=result["eligible_pool_count"],
        eligible_total_capacity=result["eligible_total_capacity"],
        capacity_gap=result["capacity_gap"],
        blocking_reason=result["blocking_reason"],
        excluded_count=result["excluded_count"],
        excluded_summary=result["excluded_summary"],
        is_binding_contract=False,
        disclaimer=(
            "Recomendación algorítmica de articulación colaborativa. No genera contratos automáticos "
            "ni compromete legalmente a los proveedores sin su confirmación explícita."
        ),
    )


@router.get("/{demand_id}/gaps/{supplier_id}", response_model=GapDiagnosisOut)
def get_supplier_gap_diagnosis(
    demand_id: int, supplier_id: int, db: Session = Depends(get_db)
) -> GapDiagnosisOut:
    demand = _get_demand_or_404(demand_id, db)
    supplier = db.query(SupplierProfile).filter(SupplierProfile.id == supplier_id).first()
    if not supplier:
        raise HTTPException(status_code=404, detail="Proveedor no encontrado.")
    return diagnose_supplier_gaps(supplier, demand)
