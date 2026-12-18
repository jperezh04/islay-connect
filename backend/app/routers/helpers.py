"""Serializadores compartidos para respuestas REST consistentes."""
from __future__ import annotations

from sqlalchemy.orm import Session

from app.models import CompanyProfile, ContactRequest, Demand, SupplierProfile, User
from app.schemas import (
    CompanyProfileOut,
    ContactRequestOut,
    DemandOut,
    SupplierProfileOut,
    UserPublic,
)
from app.services.auth_service import compute_readiness


def payment_terms_badge(days: int, offers_advance: bool) -> str:
    if days <= 15:
        base = f"Pronto Pago ({days} días · Ley 31362)"
    elif days <= 30:
        base = f"Alineado Ley 31362 ({days} días)"
    else:
        base = f"Plazo extendido ({days} días — requiere acuerdo escrito)"
    return f"{base} · Con adelanto" if offers_advance else base


def serialize_user(user: User) -> UserPublic:
    org = None
    if user.supplier_profile:
        org = user.supplier_profile.commercial_name
    elif user.company_profile:
        org = user.company_profile.organization_name
    return UserPublic(
        id=user.id,
        email=user.email,
        role=user.role,
        full_name=user.full_name,
        is_demo=user.is_demo,
        supplier_profile_id=user.supplier_profile.id if user.supplier_profile else None,
        company_profile_id=user.company_profile.id if user.company_profile else None,
        display_organization=org,
    )


def serialize_supplier(supplier: SupplierProfile) -> SupplierProfileOut:
    score, label = compute_readiness(supplier)
    return SupplierProfileOut(
        id=supplier.id,
        user_id=supplier.user_id,
        commercial_name=supplier.commercial_name,
        legal_name=supplier.legal_name,
        ruc=supplier.ruc,
        category=supplier.category,
        description=supplier.description,
        district=supplier.district,
        province=supplier.province,
        region=supplier.region,
        address=supplier.address,
        products_services=supplier.products_services or [],
        max_capacity=supplier.max_capacity,
        capacity_unit=supplier.capacity_unit,
        reference_price_pen=supplier.reference_price_pen,
        experience_years=supplier.experience_years,
        certifications=supplier.certifications or [],
        declared_documents=supplier.declared_documents or {},
        availability=supplier.availability,
        accepts_collaboration=supplier.accepts_collaboration,
        verification_status=supplier.verification_status,
        is_demo=supplier.is_demo,
        updated_at=supplier.updated_at,
        readiness_score=score,
        readiness_label=label,
    )


def serialize_company(company: CompanyProfile, db: Session | None = None) -> CompanyProfileOut:
    closed_count = 0
    if db is not None:
        closed_count = (
            db.query(Demand)
            .filter(Demand.company_id == company.id, Demand.status == "Cerrada")
            .count()
        )
    rep_label = (
        f"{closed_count} operación(es) cerrada(s) en plataforma"
        if closed_count > 0
        else "Sin historial operativo aún"
    )
    return CompanyProfileOut(
        id=company.id,
        user_id=company.user_id,
        organization_name=company.organization_name,
        ruc=company.ruc,
        sector=company.sector,
        description=company.description,
        district=company.district,
        region=company.region,
        default_payment_terms_days=company.default_payment_terms_days,
        offers_advance_payment=company.offers_advance_payment,
        is_demo=company.is_demo,
        created_at=company.created_at,
        closed_operations_count=closed_count,
        reputation_label=rep_label,
        ley_31362_aligned=company.default_payment_terms_days <= 30,
    )


def serialize_demand(demand: Demand) -> DemandOut:
    return DemandOut(
        id=demand.id,
        company_id=demand.company_id,
        company_name=demand.company.organization_name if demand.company else "Empresa contratante",
        company_sector=demand.company.sector if demand.company else "Sector empresarial",
        title=demand.title,
        category=demand.category,
        description=demand.description,
        required_quantity=demand.required_quantity,
        unit=demand.unit,
        district=demand.district,
        province=demand.province,
        region=demand.region,
        reference_budget_pen=demand.reference_budget_pen,
        service_date_or_period=demand.service_date_or_period,
        payment_terms_days=demand.payment_terms_days,
        offers_advance_payment=demand.offers_advance_payment,
        ley_31362_badge=payment_terms_badge(
            demand.payment_terms_days, demand.offers_advance_payment
        ),
        mandatory_requirements=demand.mandatory_requirements or [],
        optional_requirements=demand.optional_requirements or [],
        status=demand.status,
        is_demo=demand.is_demo,
        created_at=demand.created_at,
        updated_at=demand.updated_at,
    )


def serialize_contact(contact: ContactRequest) -> ContactRequestOut:
    return ContactRequestOut(
        id=contact.id,
        demand_id=contact.demand_id,
        demand_title=contact.demand.title if contact.demand else f"Demanda #{contact.demand_id}",
        demand_unit=contact.demand.unit if contact.demand else contact.unit,
        demand_payment_terms_days=contact.demand.payment_terms_days if contact.demand else 30,
        demand_offers_advance=contact.demand.offers_advance_payment if contact.demand else False,
        company_id=contact.company_id,
        company_name=contact.company.organization_name if contact.company else "Empresa",
        supplier_id=contact.supplier_id,
        supplier_name=contact.supplier.commercial_name if contact.supplier else "Proveedor",
        supplier_district=contact.supplier.district if contact.supplier else "Mollendo",
        request_type=contact.request_type,
        collaboration_group_code=contact.collaboration_group_code,
        assigned_quantity=contact.assigned_quantity,
        unit=contact.unit,
        message=contact.message,
        proposed_price_pen=contact.proposed_price_pen,
        status=contact.status,
        messages=contact.messages or [],
        is_demo=contact.is_demo,
        created_at=contact.created_at,
        updated_at=contact.updated_at,
    )
