"""Rutas de autenticación, registro por rol y accesos rápidos de Modo Demo."""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session, joinedload

from app.config import VALID_CATEGORIES
from app.database import get_db
from app.models import CompanyProfile, Demand, SupplierProfile, User
from app.routers.helpers import serialize_user
from app.schemas import AuthResponse, LoginRequest, RegisterRequest, UserPublic
from app.seed import HERO_DEMAND_TITLE, seed_demo_data
from app.services.auth_service import (
    create_access_token,
    get_current_user,
    hash_password,
    verify_password,
)

router = APIRouter(prefix="/api/v1", tags=["Autenticación y Modo Demo"])


@router.post("/auth/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register(payload: RegisterRequest, db: Session = Depends(get_db)) -> AuthResponse:
    existing = db.query(User).filter(User.email == payload.email.lower()).first()
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Ya existe una cuenta registrada con ese correo electrónico.",
        )

    user = User(
        email=payload.email.lower(),
        password_hash=hash_password(payload.password),
        role=payload.role,
        full_name=payload.full_name.strip(),
        is_demo=False,
    )
    db.add(user)
    db.flush()

    if payload.role == "supplier":
        category = payload.category if payload.category in VALID_CATEGORIES else "Alimentación"
        ruc = payload.ruc or "10700000001"
        supplier = SupplierProfile(
            user_id=user.id,
            commercial_name=(payload.commercial_name or f"Negocio de {payload.full_name}").strip(),
            legal_name=None,
            ruc=ruc,
            category=category,
            description="Proveedor local registrado en Islay Connect. Completa tus capacidades y certificaciones declaradas.",
            district=payload.district or "Mollendo",
            province="Islay",
            region="Arequipa",
            address=f"{payload.district or 'Mollendo'}, Islay, Arequipa",
            products_services=[category],
            max_capacity=50.0,
            capacity_unit="raciones/día" if category == "Alimentación" else "unidades/día",
            reference_price_pen=15.0,
            experience_years=1.0,
            certifications=[],
            declared_documents={},
            availability="available",
            accepts_collaboration=True,
            verification_status="declared",
            is_demo=False,
        )
        db.add(supplier)
    else:
        company = CompanyProfile(
            user_id=user.id,
            organization_name=(payload.organization_name or f"Empresa {payload.full_name}").strip(),
            ruc=payload.ruc,
            sector=payload.sector or "Construcción e Infraestructura",
            description="Empresa contratante registrada en Islay Connect.",
            district=payload.district or "Mollendo",
            region="Arequipa",
            default_payment_terms_days=30,
            offers_advance_payment=False,
            is_demo=False,
        )
        db.add(company)

    db.commit()
    user = (
        db.query(User)
        .options(joinedload(User.supplier_profile), joinedload(User.company_profile))
        .filter(User.id == user.id)
        .first()
    )
    token = create_access_token(user.id, user.role)
    return AuthResponse(access_token=token, user=serialize_user(user))


@router.post("/auth/login", response_model=AuthResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)) -> AuthResponse:
    user = (
        db.query(User)
        .options(joinedload(User.supplier_profile), joinedload(User.company_profile))
        .filter(User.email == payload.email.lower())
        .first()
    )
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Correo o contraseña incorrectos.",
        )
    token = create_access_token(user.id, user.role)
    return AuthResponse(access_token=token, user=serialize_user(user))


@router.get("/auth/me", response_model=UserPublic)
def get_me(current_user: User = Depends(get_current_user)) -> UserPublic:
    return serialize_user(current_user)


@router.post("/demo/login/{role}", response_model=AuthResponse)
def demo_login(role: str, db: Session = Depends(get_db)) -> AuthResponse:
    """Acceso inmediato sin fricción a las cuentas demostrativas para la presentación."""
    if role not in ("supplier", "company"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Rol demo inválido. Usa 'supplier' o 'company'.",
        )
    seed_demo_data(db)
    target_email = (
        "proveedor.demo@islayconnect.pe"
        if role == "supplier"
        else "empresa.demo@islayconnect.pe"
    )
    user = (
        db.query(User)
        .options(joinedload(User.supplier_profile), joinedload(User.company_profile))
        .filter(User.email == target_email)
        .first()
    )
    if not user:
        raise HTTPException(status_code=500, detail="Cuenta demo no disponible.")
    token = create_access_token(user.id, user.role)
    return AuthResponse(access_token=token, user=serialize_user(user))


@router.post("/demo/load-scenario")
def load_demo_scenario(db: Session = Depends(get_db)) -> dict:
    """Asegura el escenario principal de 300 raciones en Mollendo y devuelve sesión empresa + ID."""
    summary = seed_demo_data(db)
    hero_demand = db.query(Demand).filter(Demand.title == HERO_DEMAND_TITLE).first()
    company_user = (
        db.query(User)
        .options(joinedload(User.supplier_profile), joinedload(User.company_profile))
        .filter(User.email == "empresa.demo@islayconnect.pe")
        .first()
    )
    token = create_access_token(company_user.id, company_user.role)
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": serialize_user(company_user).model_dump(),
        "hero_demand_id": hero_demand.id if hero_demand else summary["hero_demand_id"],
        "scenario_title": HERO_DEMAND_TITLE,
        "summary": summary,
    }
