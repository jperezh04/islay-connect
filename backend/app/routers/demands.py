"""Rutas de perfil empresarial y gestión de demandas comerciales (Módulo D)."""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models import CompanyProfile, Demand, User
from app.routers.helpers import serialize_company, serialize_demand
from app.schemas import (
    CompanyProfileOut,
    CompanyProfileUpdate,
    DemandCreate,
    DemandOut,
    DemandUpdate,
)
from app.services.auth_service import require_role

router = APIRouter(prefix="/api/v1", tags=["Empresas y Demandas Comerciales"])


@router.get("/companies/me", response_model=CompanyProfileOut)
def get_my_company(
    current_user: User = Depends(require_role("company")),
    db: Session = Depends(get_db),
) -> CompanyProfileOut:
    company = (
        db.query(CompanyProfile)
        .filter(CompanyProfile.user_id == current_user.id)
        .first()
    )
    if not company:
        raise HTTPException(status_code=404, detail="Perfil empresarial no encontrado.")
    return serialize_company(company, db)


@router.put("/companies/me", response_model=CompanyProfileOut)
def update_my_company(
    payload: CompanyProfileUpdate,
    current_user: User = Depends(require_role("company")),
    db: Session = Depends(get_db),
) -> CompanyProfileOut:
    company = (
        db.query(CompanyProfile)
        .filter(CompanyProfile.user_id == current_user.id)
        .first()
    )
    if not company:
        raise HTTPException(status_code=404, detail="Perfil empresarial no encontrado.")

    for field, value in payload.model_dump().items():
        setattr(company, field, value)
    db.commit()
    db.refresh(company)
    return serialize_company(company, db)


@router.get("/demands", response_model=list[DemandOut])
def list_demands(
    category: str | None = Query(default=None),
    district: str | None = Query(default=None),
    status_filter: str | None = Query(default=None, alias="status"),
    company_id: int | None = Query(default=None),
    db: Session = Depends(get_db),
) -> list[DemandOut]:
    query = db.query(Demand).options(joinedload(Demand.company))
    if category:
        query = query.filter(Demand.category == category)
    if district:
        query = query.filter(Demand.district == district)
    if status_filter:
        query = query.filter(Demand.status == status_filter)
    if company_id is not None:
        query = query.filter(Demand.company_id == company_id)

    demands = query.order_by(Demand.id.asc()).all()
    return [serialize_demand(d) for d in demands]


@router.post("/demands", response_model=DemandOut, status_code=status.HTTP_201_CREATED)
def create_demand(
    payload: DemandCreate,
    current_user: User = Depends(require_role("company")),
    db: Session = Depends(get_db),
) -> DemandOut:
    company = (
        db.query(CompanyProfile)
        .filter(CompanyProfile.user_id == current_user.id)
        .first()
    )
    if not company:
        raise HTTPException(status_code=404, detail="Perfil empresarial no encontrado.")

    demand = Demand(
        company_id=company.id,
        title=payload.title.strip(),
        category=payload.category,
        description=payload.description.strip(),
        required_quantity=payload.required_quantity,
        unit=payload.unit.strip(),
        district=payload.district.strip(),
        province=payload.province.strip(),
        region=payload.region.strip(),
        reference_budget_pen=payload.reference_budget_pen,
        service_date_or_period=payload.service_date_or_period.strip(),
        payment_terms_days=payload.payment_terms_days,
        offers_advance_payment=payload.offers_advance_payment,
        mandatory_requirements=payload.mandatory_requirements,
        optional_requirements=payload.optional_requirements,
        status=payload.status,
        is_demo=False,
    )
    db.add(demand)
    db.commit()
    db.refresh(demand)
    demand = (
        db.query(Demand)
        .options(joinedload(Demand.company))
        .filter(Demand.id == demand.id)
        .first()
    )
    return serialize_demand(demand)


@router.get("/demands/{demand_id}", response_model=DemandOut)
def get_demand(demand_id: int, db: Session = Depends(get_db)) -> DemandOut:
    demand = (
        db.query(Demand)
        .options(joinedload(Demand.company))
        .filter(Demand.id == demand_id)
        .first()
    )
    if not demand:
        raise HTTPException(status_code=404, detail="Solicitud comercial no encontrada.")
    return serialize_demand(demand)


@router.patch("/demands/{demand_id}", response_model=DemandOut)
def update_demand(
    demand_id: int,
    payload: DemandUpdate,
    current_user: User = Depends(require_role("company")),
    db: Session = Depends(get_db),
) -> DemandOut:
    company = (
        db.query(CompanyProfile)
        .filter(CompanyProfile.user_id == current_user.id)
        .first()
    )
    demand = (
        db.query(Demand)
        .options(joinedload(Demand.company))
        .filter(Demand.id == demand_id)
        .first()
    )
    if not demand:
        raise HTTPException(status_code=404, detail="Solicitud comercial no encontrada.")
    if not company or demand.company_id != company.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Solo la empresa creadora puede editar esta solicitud comercial.",
        )

    for field, value in payload.model_dump(exclude_unset=True).items():
        setattr(demand, field, value)
    db.commit()
    db.refresh(demand)
    return serialize_demand(demand)
