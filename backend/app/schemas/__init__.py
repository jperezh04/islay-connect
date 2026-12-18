"""Esquemas Pydantic v2 para validación estricta y contratos OpenAPI."""
from __future__ import annotations

from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

from app.config import (
    VALID_CATEGORIES,
    VALID_CONTACT_STATUSES,
    VALID_DEMAND_STATUSES,
)


class RegisterRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=6, max_length=100)
    role: Literal["supplier", "company"]
    full_name: str = Field(min_length=2, max_length=150)
    # Datos iniciales opcionales según rol
    commercial_name: str | None = Field(default=None, max_length=180)
    organization_name: str | None = Field(default=None, max_length=180)
    ruc: str | None = Field(default=None, min_length=11, max_length=11)
    category: str | None = None
    sector: str | None = None
    district: str = "Mollendo"

    @field_validator("ruc")
    @classmethod
    def validate_ruc(cls, value: str | None) -> str | None:
        if value is not None and not value.isdigit():
            raise ValueError("El RUC debe contener exactamente 11 dígitos numéricos.")
        return value


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1)


class UserPublic(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: str
    role: str
    full_name: str
    is_demo: bool
    supplier_profile_id: int | None = None
    company_profile_id: int | None = None
    display_organization: str | None = None


class AuthResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserPublic


class SupplierProfileBase(BaseModel):
    commercial_name: str = Field(min_length=2, max_length=180)
    legal_name: str | None = Field(default=None, max_length=200)
    ruc: str = Field(min_length=11, max_length=11)
    category: str
    description: str = Field(default="", max_length=1500)
    district: str = Field(default="Mollendo", max_length=80)
    province: str = Field(default="Islay", max_length=80)
    region: str = Field(default="Arequipa", max_length=80)
    address: str = Field(default="Mollendo, Islay", max_length=200)
    products_services: list[str] = Field(default_factory=list)
    max_capacity: float = Field(gt=0)
    capacity_unit: str = Field(min_length=1, max_length=60)
    reference_price_pen: float = Field(ge=0)
    experience_years: float = Field(ge=0, le=80)
    certifications: list[str] = Field(default_factory=list)
    declared_documents: dict[str, bool | None] = Field(default_factory=dict)
    availability: Literal["available", "partial", "unavailable"] = "available"
    accepts_collaboration: bool = True

    @field_validator("ruc")
    @classmethod
    def check_ruc_digits(cls, value: str) -> str:
        if not value.isdigit():
            raise ValueError("El RUC debe contener 11 dígitos numéricos.")
        return value

    @field_validator("category")
    @classmethod
    def check_category(cls, value: str) -> str:
        if value not in VALID_CATEGORIES:
            raise ValueError(f"Categoría inválida. Permitidas: {', '.join(VALID_CATEGORIES)}")
        return value


class SupplierProfileUpdate(SupplierProfileBase):
    pass


class SupplierProfileOut(SupplierProfileBase):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    verification_status: str
    is_demo: bool
    updated_at: datetime
    readiness_score: int = 0
    readiness_label: str = "Perfil en progreso"


class CompanyProfileUpdate(BaseModel):
    organization_name: str = Field(min_length=2, max_length=180)
    ruc: str | None = Field(default=None, min_length=11, max_length=11)
    sector: str = Field(min_length=2, max_length=100)
    description: str = Field(default="", max_length=1500)
    district: str = Field(default="Mollendo", max_length=80)
    region: str = Field(default="Arequipa", max_length=80)
    default_payment_terms_days: int = Field(default=30, ge=1, le=120)
    offers_advance_payment: bool = False


class CompanyProfileOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int
    organization_name: str
    ruc: str | None
    sector: str
    description: str
    district: str
    region: str
    default_payment_terms_days: int
    offers_advance_payment: bool
    is_demo: bool
    created_at: datetime
    closed_operations_count: int = 0
    reputation_label: str = "Sin historial operativo aún"
    ley_31362_aligned: bool = True


class DemandCreate(BaseModel):
    title: str = Field(min_length=4, max_length=200)
    category: str
    description: str = Field(min_length=10, max_length=2000)
    required_quantity: float = Field(gt=0)
    unit: str = Field(min_length=1, max_length=60)
    district: str = Field(default="Mollendo", max_length=80)
    province: str = Field(default="Islay", max_length=80)
    region: str = Field(default="Arequipa", max_length=80)
    reference_budget_pen: float = Field(gt=0)
    service_date_or_period: str = Field(min_length=2, max_length=120)
    payment_terms_days: int = Field(default=30, ge=1, le=120)
    offers_advance_payment: bool = False
    mandatory_requirements: list[str] = Field(default_factory=list)
    optional_requirements: list[str] = Field(default_factory=list)
    status: str = "Publicada"

    @field_validator("category")
    @classmethod
    def check_category(cls, value: str) -> str:
        if value not in VALID_CATEGORIES:
            raise ValueError(f"Categoría inválida. Permitidas: {', '.join(VALID_CATEGORIES)}")
        return value

    @field_validator("status")
    @classmethod
    def check_status(cls, value: str) -> str:
        if value not in VALID_DEMAND_STATUSES:
            raise ValueError(f"Estado inválido. Permitidos: {', '.join(VALID_DEMAND_STATUSES)}")
        return value


class DemandUpdate(BaseModel):
    title: str | None = None
    description: str | None = None
    required_quantity: float | None = Field(default=None, gt=0)
    reference_budget_pen: float | None = Field(default=None, gt=0)
    service_date_or_period: str | None = None
    payment_terms_days: int | None = Field(default=None, ge=1, le=120)
    offers_advance_payment: bool | None = None
    mandatory_requirements: list[str] | None = None
    optional_requirements: list[str] | None = None
    status: str | None = None

    @field_validator("status")
    @classmethod
    def check_status(cls, value: str | None) -> str | None:
        if value is not None and value not in VALID_DEMAND_STATUSES:
            raise ValueError(f"Estado inválido. Permitidos: {', '.join(VALID_DEMAND_STATUSES)}")
        return value


class DemandOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    company_id: int
    company_name: str
    company_sector: str
    title: str
    category: str
    description: str
    required_quantity: float
    unit: str
    district: str
    province: str
    region: str
    reference_budget_pen: float
    service_date_or_period: str
    payment_terms_days: int
    offers_advance_payment: bool
    ley_31362_badge: str
    mandatory_requirements: list[str]
    optional_requirements: list[str]
    status: str
    is_demo: bool
    created_at: datetime
    updated_at: datetime


class ScoreFactor(BaseModel):
    factor: str
    label: str
    weight: float
    raw_score: float
    weighted_points: float
    detail: str


class GapItem(BaseModel):
    criterion: str
    is_mandatory: bool
    status: Literal["passed", "failed", "unknown"]
    detail: str
    action: str | None = None


class GapDiagnosisOut(BaseModel):
    demand_id: int
    demand_title: str
    supplier_id: int
    supplier_name: str
    passed_count: int
    failed_count: int
    unknown_count: int
    eligible_for_mandatory: bool
    covers_individually: bool
    can_collaborate: bool
    items: list[GapItem]
    recommended_actions: list[str]
    summary_message: str


class IndividualMatchResult(BaseModel):
    supplier_id: int
    commercial_name: str
    district: str
    province: str
    category: str
    max_capacity: float
    capacity_unit: str
    reference_price_pen: float
    experience_years: float
    availability: str
    accepts_collaboration: bool
    verification_status: str
    is_demo: bool
    eligible: bool
    covers_individually: bool
    individual_score: float
    breakdown: list[ScoreFactor]
    exclusion_reasons: list[str]
    gap_diagnosis: GapDiagnosisOut


class IndividualMatchingResponse(BaseModel):
    demand: DemandOut
    has_individual_solution: bool
    recommend_collaborative: bool
    eligible_suppliers: list[IndividualMatchResult]
    excluded_suppliers: list[IndividualMatchResult]
    formula_note: str


class CollaborativeMember(BaseModel):
    supplier_id: int
    commercial_name: str
    district: str
    max_capacity: float
    assigned_quantity: float
    contribution_pct: float
    reference_price_pen: float
    individual_score: float
    group_fit_score: float
    verification_status: str
    is_demo: bool
    breakdown: list[ScoreFactor]


class CollaborativeGroupOption(BaseModel):
    rank: int
    group_code: str
    group_size: int
    combined_capacity: float
    required_quantity: float
    unit: str
    surplus: float
    coverage_pct: float
    weighted_group_score: float
    estimated_daily_cost_pen: float
    members: list[CollaborativeMember]


class CollaborativeMatchingResponse(BaseModel):
    demand: DemandOut
    viable: bool
    alternatives: list[CollaborativeGroupOption]
    eligible_pool_count: int
    eligible_total_capacity: float
    capacity_gap: float
    blocking_reason: str | None = None
    excluded_count: int
    excluded_summary: list[str]
    is_binding_contract: bool = False
    disclaimer: str


class ContactItemInput(BaseModel):
    supplier_id: int
    assigned_quantity: float = Field(gt=0)
    proposed_price_pen: float | None = Field(default=None, ge=0)


class ContactCreateRequest(BaseModel):
    demand_id: int
    request_type: Literal["individual", "collaborative"] = "individual"
    collaboration_group_code: str | None = None
    message: str = Field(min_length=5, max_length=1500)
    items: list[ContactItemInput] = Field(min_length=1)


class ContactStatusUpdate(BaseModel):
    status: str
    reply_message: str | None = Field(default=None, max_length=1000)

    @field_validator("status")
    @classmethod
    def check_status(cls, value: str) -> str:
        if value not in VALID_CONTACT_STATUSES:
            raise ValueError(f"Estado inválido. Permitidos: {', '.join(VALID_CONTACT_STATUSES)}")
        return value


class ContactMessageCreate(BaseModel):
    text: str = Field(min_length=2, max_length=1000)


class ContactRequestOut(BaseModel):
    id: int
    demand_id: int
    demand_title: str
    demand_unit: str
    demand_payment_terms_days: int
    demand_offers_advance: bool
    company_id: int
    company_name: str
    supplier_id: int
    supplier_name: str
    supplier_district: str
    request_type: str
    collaboration_group_code: str | None
    assigned_quantity: float
    unit: str
    message: str
    proposed_price_pen: float | None
    status: str
    messages: list[dict[str, Any]]
    is_demo: bool
    created_at: datetime
    updated_at: datetime


class ObservatorySummary(BaseModel):
    filters: dict[str, str | None]
    total_suppliers: int
    total_companies: int
    total_demands: int
    demands_individual_covered: int
    demands_collaborative_covered: int
    demands_uncovered: int
    demands_with_active_contacts: int
    suppliers_accepting_collaboration_pct: float
    by_category: list[dict[str, Any]]
    by_district: list[dict[str, Any]]
    top_demand_categories: list[dict[str, Any]]
    low_supply_categories: list[dict[str, Any]]
    frequent_requirement_gaps: list[dict[str, Any]]
    registered_capacities: list[dict[str, Any]]
    contains_demo_data: bool
    disclaimer: str


class AIDecisionRequest(BaseModel):
    question: str | None = Field(default=None, max_length=600)
    selected_alternative_rank: int | None = Field(default=1, ge=1, le=5)


class AIDecisionStructuredLLM(BaseModel):
    recommended_strategy: Literal["individual", "collaborative", "close_gaps"]
    headline: str
    executive_summary: str
    key_reasons: list[str]
    risk_to_watch: str
    recommended_next_step: str
    direct_answer: str | None = None


class AIDecisionResponse(AIDecisionStructuredLLM):
    demand_id: int
    engine_mode: Literal["gemini_live", "local_analytical"]
    model_label: str
    suggested_questions: list[str]

