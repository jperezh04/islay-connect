"""Rutas de Solicitudes de Contacto, Cotización y Negociación Interna (Módulo I)."""
from __future__ import annotations

from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.database import get_db
from app.models import CompanyProfile, ContactRequest, Demand, SupplierProfile, User
from app.routers.helpers import serialize_contact
from app.schemas import (
    ContactCreateRequest,
    ContactMessageCreate,
    ContactRequestOut,
    ContactStatusUpdate,
)
from app.services.auth_service import get_current_user, require_role

router = APIRouter(prefix="/api/v1/contacts", tags=["Solicitudes de Contacto y Cotización"])


@router.post("", response_model=list[ContactRequestOut], status_code=status.HTTP_201_CREATED)
def create_contact_requests(
    payload: ContactCreateRequest,
    current_user: User = Depends(require_role("company")),
    db: Session = Depends(get_db),
) -> list[ContactRequestOut]:
    company = (
        db.query(CompanyProfile)
        .filter(CompanyProfile.user_id == current_user.id)
        .first()
    )
    if not company:
        raise HTTPException(status_code=404, detail="Perfil empresarial no encontrado.")

    demand = db.query(Demand).filter(Demand.id == payload.demand_id).first()
    if not demand:
        raise HTTPException(status_code=404, detail="Demanda comercial no encontrada.")

    group_code = payload.collaboration_group_code
    if payload.request_type == "collaborative" and not group_code:
        ts = int(datetime.now(timezone.utc).timestamp()) % 10000
        group_code = f"CONS-D{demand.id}-{ts}"

    now_iso = datetime.now(timezone.utc).isoformat()
    created: list[ContactRequest] = []

    for item in payload.items:
        supplier = (
            db.query(SupplierProfile)
            .filter(SupplierProfile.id == item.supplier_id)
            .first()
        )
        if not supplier:
            raise HTTPException(
                status_code=404, detail=f"Proveedor #{item.supplier_id} no encontrado."
            )

        contact = ContactRequest(
            demand_id=demand.id,
            company_id=company.id,
            supplier_id=supplier.id,
            request_type=payload.request_type,
            collaboration_group_code=group_code,
            assigned_quantity=item.assigned_quantity,
            unit=demand.unit,
            message=payload.message.strip(),
            proposed_price_pen=item.proposed_price_pen or supplier.reference_price_pen,
            status="Pendiente",
            messages=[
                {
                    "sender_role": "company",
                    "sender_name": company.organization_name,
                    "text": payload.message.strip(),
                    "timestamp": now_iso,
                }
            ],
            is_demo=False,
        )
        db.add(contact)
        db.flush()
        created.append(contact)

    # Si la demanda estaba Publicada o En evaluación, avanza a En negociación
    if demand.status in ("Publicada", "En evaluación"):
        demand.status = "En negociación"

    db.commit()

    ids = [c.id for c in created]
    loaded = (
        db.query(ContactRequest)
        .options(
            joinedload(ContactRequest.demand),
            joinedload(ContactRequest.company),
            joinedload(ContactRequest.supplier),
        )
        .filter(ContactRequest.id.in_(ids))
        .all()
    )
    return [serialize_contact(c) for c in loaded]


@router.get("", response_model=list[ContactRequestOut])
def list_my_contacts(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[ContactRequestOut]:
    query = db.query(ContactRequest).options(
        joinedload(ContactRequest.demand),
        joinedload(ContactRequest.company),
        joinedload(ContactRequest.supplier),
    )
    if current_user.role == "supplier" and current_user.supplier_profile:
        query = query.filter(ContactRequest.supplier_id == current_user.supplier_profile.id)
    elif current_user.role == "company" and current_user.company_profile:
        query = query.filter(ContactRequest.company_id == current_user.company_profile.id)
    else:
        return []

    contacts = query.order_by(ContactRequest.updated_at.desc(), ContactRequest.id.desc()).all()
    return [serialize_contact(c) for c in contacts]


def _check_contact_access(contact: ContactRequest, current_user: User) -> str:
    if (
        current_user.role == "supplier"
        and current_user.supplier_profile
        and contact.supplier_id == current_user.supplier_profile.id
    ):
        return current_user.supplier_profile.commercial_name
    if (
        current_user.role == "company"
        and current_user.company_profile
        and contact.company_id == current_user.company_profile.id
    ):
        return current_user.company_profile.organization_name
    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="No tienes permisos para modificar esta solicitud de contacto.",
    )


@router.patch("/{contact_id}/status", response_model=ContactRequestOut)
def update_contact_status(
    contact_id: int,
    payload: ContactStatusUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ContactRequestOut:
    contact = (
        db.query(ContactRequest)
        .options(
            joinedload(ContactRequest.demand),
            joinedload(ContactRequest.company),
            joinedload(ContactRequest.supplier),
        )
        .filter(ContactRequest.id == contact_id)
        .first()
    )
    if not contact:
        raise HTTPException(status_code=404, detail="Solicitud de contacto no encontrada.")

    sender_name = _check_contact_access(contact, current_user)
    contact.status = payload.status
    if payload.reply_message and payload.reply_message.strip():
        msgs = list(contact.messages or [])
        msgs.append(
            {
                "sender_role": current_user.role,
                "sender_name": sender_name,
                "text": payload.reply_message.strip(),
                "timestamp": datetime.now(timezone.utc).isoformat(),
            }
        )
        contact.messages = msgs

    db.commit()
    db.refresh(contact)
    return serialize_contact(contact)


@router.post("/{contact_id}/messages", response_model=ContactRequestOut)
def add_contact_message(
    contact_id: int,
    payload: ContactMessageCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> ContactRequestOut:
    contact = (
        db.query(ContactRequest)
        .options(
            joinedload(ContactRequest.demand),
            joinedload(ContactRequest.company),
            joinedload(ContactRequest.supplier),
        )
        .filter(ContactRequest.id == contact_id)
        .first()
    )
    if not contact:
        raise HTTPException(status_code=404, detail="Solicitud de contacto no encontrada.")

    sender_name = _check_contact_access(contact, current_user)
    msgs = list(contact.messages or [])
    msgs.append(
        {
            "sender_role": current_user.role,
            "sender_name": sender_name,
            "text": payload.text.strip(),
            "timestamp": datetime.now(timezone.utc).isoformat(),
        }
    )
    contact.messages = msgs
    if contact.status == "Pendiente":
        contact.status = "En negociación"
    db.commit()
    db.refresh(contact)
    return serialize_contact(contact)
