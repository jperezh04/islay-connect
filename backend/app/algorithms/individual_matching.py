"""Motor de Matching Individual Explicable (Módulo E).

Ponderación oficial (0–100):
- Categoría y servicio: 25%
- Capacidad operativa: 25%
- Requisitos y certificaciones: 20% (con filtro duro excluyente para obligatorios)
- Ubicación: 15%
- Experiencia: 10%
- Disponibilidad: 5%
"""
from __future__ import annotations

from app.algorithms.gap_analysis import (
    diagnose_supplier_gaps,
    evaluate_requirement_status,
    normalize_text,
    units_compatible,
)
from app.config import ISLAY_DISTRICTS
from app.models import Demand, SupplierProfile
from app.schemas import IndividualMatchResult, ScoreFactor

WEIGHTS = {
    "category": 0.25,
    "capacity": 0.25,
    "requirements": 0.20,
    "location": 0.15,
    "experience": 0.10,
    "availability": 0.05,
}


def _score_category_service(supplier: SupplierProfile, demand: Demand) -> tuple[float, str]:
    if normalize_text(supplier.category) != normalize_text(demand.category):
        return 0.0, f"Categoría distinta ({supplier.category} vs. {demand.category})"

    demand_text = normalize_text(f"{demand.title} {demand.description}")
    services = [normalize_text(s) for s in (supplier.products_services or []) if s]
    if not services:
        return 85.0, "Categoría exacta; servicios específicos no detallados"

    # Verifica solapamiento de palabras relevantes (>= 4 letras)
    demand_tokens = {tok for tok in demand_text.split() if len(tok) >= 4}
    matches = 0
    for svc in services:
        svc_tokens = {tok for tok in svc.split() if len(tok) >= 4}
        if svc in demand_text or (svc_tokens & demand_tokens):
            matches += 1

    if matches >= 1:
        return 100.0, f"Coincidencia exacta de categoría ({supplier.category}) y servicios declarados"
    return 85.0, f"Categoría exacta ({supplier.category}); coincidencia parcial en descripción de servicio"


def _score_capacity(
    supplier: SupplierProfile, demand: Demand, target_quantity: float | None = None
) -> tuple[float, bool, str]:
    if not units_compatible(supplier.capacity_unit, demand.unit):
        return 0.0, False, f"Unidad incompatible ({supplier.capacity_unit} vs. {demand.unit})"

    target = target_quantity if target_quantity is not None else demand.required_quantity
    if target <= 0:
        return 0.0, False, "Cantidad objetivo inválida"

    ratio = min(supplier.max_capacity / target, 1.0)
    raw = round(ratio * 100.0, 2)
    covers = supplier.max_capacity >= demand.required_quantity
    detail = (
        f"Cubre 100% ({supplier.max_capacity:g} de {target:g} {demand.unit})"
        if supplier.max_capacity >= target
        else f"Cobertura parcial: {supplier.max_capacity:g} de {target:g} {demand.unit} ({raw:.1f}%)"
    )
    return raw, covers, detail


def _score_requirements(
    supplier: SupplierProfile, demand: Demand
) -> tuple[float, bool, list[str], str]:
    mandatory = demand.mandatory_requirements or []
    optional = demand.optional_requirements or []
    exclusion_reasons: list[str] = []

    mandatory_passed = 0
    for req in mandatory:
        st = evaluate_requirement_status(supplier, req)
        if st == "passed":
            mandatory_passed += 1
        elif st == "failed":
            exclusion_reasons.append(f"Incumple requisito obligatorio: {req}")
        else:
            exclusion_reasons.append(f"Requisito obligatorio sin información declarada: {req}")

    mandatory_ok = len(exclusion_reasons) == 0

    # Para requisitos opcionales: 'unknown' es neutral (no castiga por ausencia de dato)
    opt_passed = 0
    opt_known = 0
    for req in optional:
        st = evaluate_requirement_status(supplier, req)
        if st == "passed":
            opt_passed += 1
            opt_known += 1
        elif st == "failed":
            opt_known += 1

    total_known = len(mandatory) + opt_known
    if total_known == 0:
        raw = 100.0
        detail = "La demanda no exige certificaciones adicionales"
    else:
        raw = round(((mandatory_passed + opt_passed) / total_known) * 100.0, 2)
        detail = (
            f"Cumple {mandatory_passed}/{len(mandatory)} obligatorios"
            + (f" y {opt_passed}/{opt_known} opcionales declarados" if opt_known else "")
        )

    return raw, mandatory_ok, exclusion_reasons, detail


def _score_location(supplier: SupplierProfile, demand: Demand) -> tuple[float, str]:
    s_dist = normalize_text(supplier.district)
    d_dist = normalize_text(demand.district)
    if s_dist == d_dist:
        return 100.0, f"Mismo distrito ({supplier.district})"

    islay_norm = {normalize_text(d) for d in ISLAY_DISTRICTS}
    if (
        normalize_text(supplier.province) == normalize_text(demand.province)
        or (s_dist in islay_norm and d_dist in islay_norm)
    ):
        return 70.0, f"Misma provincia Islay ({supplier.district} → {demand.district})"

    if normalize_text(supplier.region) == normalize_text(demand.region):
        return 40.0, f"Misma región ({supplier.region})"

    return 10.0, f"Otra región ({supplier.region})"


def _score_experience(supplier: SupplierProfile) -> tuple[float, str]:
    # 5+ años declarados = 100% (4 años = 80%, 3.5 = 70%, 3.0 = 60%)
    raw = round(min(max(supplier.experience_years, 0.0) / 5.0, 1.0) * 100.0, 2)
    return raw, f"{supplier.experience_years:g} años de experiencia declarada"


def _score_availability(supplier: SupplierProfile) -> tuple[float, str]:
    if supplier.availability == "available":
        return 100.0, "Disponibilidad inmediata"
    if supplier.availability == "partial":
        return 60.0, "Disponibilidad parcial / programable"
    return 0.0, "No disponible actualmente"


def evaluate_supplier_for_demand(
    supplier: SupplierProfile,
    demand: Demand,
    target_quantity: float | None = None,
) -> IndividualMatchResult:
    """Evalúa un proveedor contra una demanda con puntuación 0–100 y filtro duro."""
    cat_raw, cat_detail = _score_category_service(supplier, demand)
    cap_raw, covers_individually, cap_detail = _score_capacity(
        supplier, demand, target_quantity=target_quantity
    )
    req_raw, mandatory_ok, exclusion_reasons, req_detail = _score_requirements(supplier, demand)
    loc_raw, loc_detail = _score_location(supplier, demand)
    exp_raw, exp_detail = _score_experience(supplier)
    ava_raw, ava_detail = _score_availability(supplier)

    same_category = cat_raw > 0
    unit_ok = units_compatible(supplier.capacity_unit, demand.unit)
    if not same_category:
        exclusion_reasons.insert(0, f"Categoría incompatible ({supplier.category} ≠ {demand.category})")
    elif not unit_ok:
        exclusion_reasons.append(f"Unidad incompatible ({supplier.capacity_unit} ≠ {demand.unit})")
    if supplier.availability == "unavailable":
        exclusion_reasons.append("Proveedor marcado actualmente como no disponible")

    eligible = same_category and unit_ok and mandatory_ok and supplier.availability != "unavailable"

    breakdown = [
        ScoreFactor(
            factor="category",
            label="Categoría y servicio",
            weight=25.0,
            raw_score=cat_raw,
            weighted_points=round(cat_raw * WEIGHTS["category"], 2),
            detail=cat_detail,
        ),
        ScoreFactor(
            factor="capacity",
            label="Capacidad operativa",
            weight=25.0,
            raw_score=cap_raw,
            weighted_points=round(cap_raw * WEIGHTS["capacity"], 2),
            detail=cap_detail,
        ),
        ScoreFactor(
            factor="requirements",
            label="Requisitos y certificaciones",
            weight=20.0,
            raw_score=req_raw,
            weighted_points=round(req_raw * WEIGHTS["requirements"], 2),
            detail=req_detail,
        ),
        ScoreFactor(
            factor="location",
            label="Ubicación territorial",
            weight=15.0,
            raw_score=loc_raw,
            weighted_points=round(loc_raw * WEIGHTS["location"], 2),
            detail=loc_detail,
        ),
        ScoreFactor(
            factor="experience",
            label="Experiencia declarada",
            weight=10.0,
            raw_score=exp_raw,
            weighted_points=round(exp_raw * WEIGHTS["experience"], 2),
            detail=exp_detail,
        ),
        ScoreFactor(
            factor="availability",
            label="Disponibilidad",
            weight=5.0,
            raw_score=ava_raw,
            weighted_points=round(ava_raw * WEIGHTS["availability"], 2),
            detail=ava_detail,
        ),
    ]

    total_score = round(sum(item.weighted_points for item in breakdown), 2)
    gap_diagnosis = diagnose_supplier_gaps(supplier, demand)

    return IndividualMatchResult(
        supplier_id=supplier.id,
        commercial_name=supplier.commercial_name,
        district=supplier.district,
        province=supplier.province,
        category=supplier.category,
        max_capacity=supplier.max_capacity,
        capacity_unit=supplier.capacity_unit,
        reference_price_pen=supplier.reference_price_pen,
        experience_years=supplier.experience_years,
        availability=supplier.availability,
        accepts_collaboration=supplier.accepts_collaboration,
        verification_status=supplier.verification_status,
        is_demo=supplier.is_demo,
        eligible=eligible,
        covers_individually=eligible and covers_individually,
        individual_score=total_score,
        breakdown=breakdown,
        exclusion_reasons=exclusion_reasons,
        gap_diagnosis=gap_diagnosis,
    )


def run_individual_matching(
    demand: Demand, suppliers: list[SupplierProfile]
) -> tuple[list[IndividualMatchResult], list[IndividualMatchResult]]:
    """Ejecuta el matching individual sobre proveedores de la misma categoría."""
    same_cat_suppliers = [
        s for s in suppliers if normalize_text(s.category) == normalize_text(demand.category)
    ]
    eligible_list: list[IndividualMatchResult] = []
    excluded_list: list[IndividualMatchResult] = []

    for sup in same_cat_suppliers:
        res = evaluate_supplier_for_demand(sup, demand)
        if res.eligible:
            eligible_list.append(res)
        else:
            excluded_list.append(res)

    eligible_list.sort(
        key=lambda r: (
            not r.covers_individually,
            -r.individual_score,
            -r.max_capacity,
        )
    )
    excluded_list.sort(key=lambda r: (-r.max_capacity, -r.individual_score))
    return eligible_list, excluded_list
