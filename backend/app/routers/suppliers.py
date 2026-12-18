"""Rutas del Panel del Proveedor (Módulo C) y Directorio Local."""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session, joinedload

from app.algorithms.individual_matching import evaluate_supplier_for_demand
from app.database import get_db
from app.models import Demand, SupplierProfile, User
from app.routers.helpers import serialize_demand, serialize_supplier
from app.schemas import SupplierProfileOut, SupplierProfileUpdate
from app.services.auth_service import require_role

router = APIRouter(prefix="/api/v1/suppliers", tags=["Proveedores Locales"])


@router.get("", response_model=list[SupplierProfileOut])
def list_suppliers(
    category: str | None = Query(default=None),
    district: str | None = Query(default=None),
    accepts_collaboration: bool | None = Query(default=None),
    search: str | None = Query(default=None),
    db: Session = Depends(get_db),
) -> list[SupplierProfileOut]:
    query = db.query(SupplierProfile)
    if category:
        query = query.filter(SupplierProfile.category == category)
    if district:
        query = query.filter(SupplierProfile.district == district)
    if accepts_collaboration is not None:
        query = query.filter(SupplierProfile.accepts_collaboration == accepts_collaboration)

    items = query.order_by(SupplierProfile.commercial_name.asc()).all()
    if search:
        term = search.lower().strip()
        items = [
            s
            for s in items
            if term in s.commercial_name.lower()
            or term in (s.description or "").lower()
            or any(term in p.lower() for p in (s.products_services or []))
        ]
    return [serialize_supplier(s) for s in items]


@router.get("/me", response_model=SupplierProfileOut)
def get_my_supplier_profile(
    current_user: User = Depends(require_role("supplier")),
    db: Session = Depends(get_db),
) -> SupplierProfileOut:
    supplier = (
        db.query(SupplierProfile)
        .filter(SupplierProfile.user_id == current_user.id)
        .first()
    )
    if not supplier:
        raise HTTPException(status_code=404, detail="Perfil de proveedor no encontrado.")
    return serialize_supplier(supplier)


@router.put("/me", response_model=SupplierProfileOut)
def update_my_supplier_profile(
    payload: SupplierProfileUpdate,
    current_user: User = Depends(require_role("supplier")),
    db: Session = Depends(get_db),
) -> SupplierProfileOut:
    supplier = (
        db.query(SupplierProfile)
        .filter(SupplierProfile.user_id == current_user.id)
        .first()
    )
    if not supplier:
        raise HTTPException(status_code=404, detail="Perfil de proveedor no encontrado.")

    for field, value in payload.model_dump().items():
        setattr(supplier, field, value)
    # Nunca auto-verificar documentalmente al editar
    supplier.verification_status = "declared"

    db.commit()
    db.refresh(supplier)
    return serialize_supplier(supplier)


@router.get("/me/opportunities")
def get_my_opportunities(
    current_user: User = Depends(require_role("supplier")),
    db: Session = Depends(get_db),
) -> list[dict]:
    """Evalúa todas las demandas abiertas compatibles con el proveedor actual."""
    supplier = (
        db.query(SupplierProfile)
        .filter(SupplierProfile.user_id == current_user.id)
        .first()
    )
    if not supplier:
        raise HTTPException(status_code=404, detail="Perfil de proveedor no encontrado.")

    demands = (
        db.query(Demand)
        .options(joinedload(Demand.company))
        .filter(Demand.status != "Borrador")
        .order_by(Demand.created_at.desc())
        .all()
    )

    opportunities: list[dict] = []
    for demand in demands:
        if demand.category.lower() != supplier.category.lower():
            continue
        evaluation = evaluate_supplier_for_demand(supplier, demand)
        opportunities.append(
            {
                "demand": serialize_demand(demand).model_dump(),
                "evaluation": evaluation.model_dump(),
            }
        )

    opportunities.sort(
        key=lambda item: (
            not item["evaluation"]["eligible"],
            -item["evaluation"]["individual_score"],
        )
    )
    return opportunities


@router.get("/{supplier_id}", response_model=SupplierProfileOut)
def get_supplier_by_id(
    supplier_id: int, db: Session = Depends(get_db)
) -> SupplierProfileOut:
    supplier = db.query(SupplierProfile).filter(SupplierProfile.id == supplier_id).first()
    if not supplier:
        raise HTTPException(status_code=404, detail="Proveedor no encontrado.")
    return serialize_supplier(supplier)
