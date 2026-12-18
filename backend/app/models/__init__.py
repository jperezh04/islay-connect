"""Modelos ORM de Islay Connect (SQLite MVP portable a PostgreSQL)."""
from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from sqlalchemy import (
    Boolean,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    JSON,
    String,
    Text,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


def utc_now() -> datetime:
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    email: Mapped[str] = mapped_column(String(255), unique=True, nullable=False, index=True)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[str] = mapped_column(String(32), nullable=False, index=True)  # supplier | company
    full_name: Mapped[str] = mapped_column(String(150), nullable=False)
    is_demo: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)

    supplier_profile: Mapped["SupplierProfile | None"] = relationship(
        back_populates="user", uselist=False, cascade="all, delete-orphan"
    )
    company_profile: Mapped["CompanyProfile | None"] = relationship(
        back_populates="user", uselist=False, cascade="all, delete-orphan"
    )


class SupplierProfile(Base):
    __tablename__ = "supplier_profiles"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False
    )
    commercial_name: Mapped[str] = mapped_column(String(180), nullable=False, index=True)
    legal_name: Mapped[str | None] = mapped_column(String(200), nullable=True)
    ruc: Mapped[str] = mapped_column(String(11), nullable=False, index=True)
    category: Mapped[str] = mapped_column(String(80), nullable=False, index=True)
    description: Mapped[str] = mapped_column(Text, nullable=False, default="")
    district: Mapped[str] = mapped_column(String(80), nullable=False, index=True, default="Mollendo")
    province: Mapped[str] = mapped_column(String(80), nullable=False, default="Islay")
    region: Mapped[str] = mapped_column(String(80), nullable=False, default="Arequipa")
    address: Mapped[str] = mapped_column(String(200), nullable=False, default="Mollendo, Islay")
    products_services: Mapped[list[str]] = mapped_column(JSON, nullable=False, default=list)
    max_capacity: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    capacity_unit: Mapped[str] = mapped_column(String(60), nullable=False, default="unidades/día")
    reference_price_pen: Mapped[float] = mapped_column(Float, nullable=False, default=0.0)
    experience_years: Mapped[float] = mapped_column(Float, nullable=False, default=1.0)
    certifications: Mapped[list[str]] = mapped_column(JSON, nullable=False, default=list)
    # Permite distinguir True (cumple), False (no cumple) y None (información desconocida)
    declared_documents: Mapped[dict[str, bool | None]] = mapped_column(
        JSON, nullable=False, default=dict
    )
    availability: Mapped[str] = mapped_column(
        String(32), nullable=False, default="available"
    )  # available | partial | unavailable
    accepts_collaboration: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    # Nunca marcar 'verified' automáticamente sin proceso documental real
    verification_status: Mapped[str] = mapped_column(
        String(32), nullable=False, default="declared"
    )
    is_demo: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False
    )

    user: Mapped["User"] = relationship(back_populates="supplier_profile")
    contact_requests: Mapped[list["ContactRequest"]] = relationship(
        back_populates="supplier", cascade="all, delete-orphan"
    )


class CompanyProfile(Base):
    __tablename__ = "company_profiles"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    user_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("users.id", ondelete="CASCADE"), unique=True, nullable=False
    )
    organization_name: Mapped[str] = mapped_column(String(180), nullable=False, index=True)
    ruc: Mapped[str | None] = mapped_column(String(11), nullable=True)
    sector: Mapped[str] = mapped_column(String(100), nullable=False, default="Construcción e Infraestructura")
    description: Mapped[str] = mapped_column(Text, nullable=False, default="")
    district: Mapped[str] = mapped_column(String(80), nullable=False, default="Mollendo")
    region: Mapped[str] = mapped_column(String(80), nullable=False, default="Arequipa")
    default_payment_terms_days: Mapped[int] = mapped_column(Integer, nullable=False, default=30)
    offers_advance_payment: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    is_demo: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)

    user: Mapped["User"] = relationship(back_populates="company_profile")
    demands: Mapped[list["Demand"]] = relationship(
        back_populates="company", cascade="all, delete-orphan"
    )
    contact_requests: Mapped[list["ContactRequest"]] = relationship(
        back_populates="company", cascade="all, delete-orphan"
    )


class Demand(Base):
    __tablename__ = "demands"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    company_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("company_profiles.id", ondelete="CASCADE"), nullable=False, index=True
    )
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    category: Mapped[str] = mapped_column(String(80), nullable=False, index=True)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    required_quantity: Mapped[float] = mapped_column(Float, nullable=False)
    unit: Mapped[str] = mapped_column(String(60), nullable=False)
    district: Mapped[str] = mapped_column(String(80), nullable=False, index=True, default="Mollendo")
    province: Mapped[str] = mapped_column(String(80), nullable=False, default="Islay")
    region: Mapped[str] = mapped_column(String(80), nullable=False, default="Arequipa")
    reference_budget_pen: Mapped[float] = mapped_column(Float, nullable=False)
    service_date_or_period: Mapped[str] = mapped_column(String(120), nullable=False)
    payment_terms_days: Mapped[int] = mapped_column(Integer, nullable=False, default=30)
    offers_advance_payment: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    mandatory_requirements: Mapped[list[str]] = mapped_column(JSON, nullable=False, default=list)
    optional_requirements: Mapped[list[str]] = mapped_column(JSON, nullable=False, default=list)
    status: Mapped[str] = mapped_column(String(40), nullable=False, default="Publicada", index=True)
    is_demo: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False
    )

    company: Mapped["CompanyProfile"] = relationship(back_populates="demands")
    contact_requests: Mapped[list["ContactRequest"]] = relationship(
        back_populates="demand", cascade="all, delete-orphan"
    )


class ContactRequest(Base):
    __tablename__ = "contact_requests"

    id: Mapped[int] = mapped_column(Integer, primary_key=True, index=True)
    demand_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("demands.id", ondelete="CASCADE"), nullable=False, index=True
    )
    company_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("company_profiles.id", ondelete="CASCADE"), nullable=False, index=True
    )
    supplier_id: Mapped[int] = mapped_column(
        Integer, ForeignKey("supplier_profiles.id", ondelete="CASCADE"), nullable=False, index=True
    )
    request_type: Mapped[str] = mapped_column(String(32), nullable=False, default="individual")
    collaboration_group_code: Mapped[str | None] = mapped_column(String(64), nullable=True, index=True)
    assigned_quantity: Mapped[float] = mapped_column(Float, nullable=False)
    unit: Mapped[str] = mapped_column(String(60), nullable=False)
    message: Mapped[str] = mapped_column(Text, nullable=False, default="")
    proposed_price_pen: Mapped[float | None] = mapped_column(Float, nullable=True)
    status: Mapped[str] = mapped_column(String(40), nullable=False, default="Pendiente", index=True)
    messages: Mapped[list[dict[str, Any]]] = mapped_column(JSON, nullable=False, default=list)
    is_demo: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utc_now, nullable=False)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utc_now, onupdate=utc_now, nullable=False
    )

    demand: Mapped["Demand"] = relationship(back_populates="contact_requests")
    company: Mapped["CompanyProfile"] = relationship(back_populates="contact_requests")
    supplier: Mapped["SupplierProfile"] = relationship(back_populates="contact_requests")
