"""Servicio analítico del Observatorio Económico Territorial (Módulo H).

Calcula todos los indicadores exclusivamente sobre registros reales de la base de datos SQLite,
etiquetando explícitamente que no representan estadísticas oficiales de todo Mollendo.
"""
from __future__ import annotations

from collections import Counter, defaultdict

from sqlalchemy.orm import Session

from app.algorithms.collaborative_matching import run_collaborative_matching
from app.algorithms.gap_analysis import evaluate_requirement_status
from app.algorithms.individual_matching import run_individual_matching
from app.models import CompanyProfile, ContactRequest, Demand, SupplierProfile
from app.schemas import ObservatorySummary


def build_observatory_summary(
    db: Session,
    district: str | None = None,
    category: str | None = None,
) -> ObservatorySummary:
    all_suppliers = db.query(SupplierProfile).all()
    all_demands = db.query(Demand).all()
    total_companies = db.query(CompanyProfile).count()
    all_contacts = db.query(ContactRequest).all()

    suppliers = [
        s
        for s in all_suppliers
        if (not district or s.district.lower() == district.lower())
        and (not category or s.category.lower() == category.lower())
    ]
    demands = [
        d
        for d in all_demands
        if (not district or d.district.lower() == district.lower())
        and (not category or d.category.lower() == category.lower())
    ]

    # Clasificación algorítmica real de cobertura para cada demanda filtrada
    ind_covered = 0
    collab_covered = 0
    uncovered = 0
    gap_counter: Counter[str] = Counter()

    for demand in demands:
        elig, excl = run_individual_matching(demand, all_suppliers)
        has_ind = any(item.covers_individually for item in elig)
        if has_ind:
            ind_covered += 1
        else:
            collab = run_collaborative_matching(demand, all_suppliers)
            if collab["viable"]:
                collab_covered += 1
            else:
                uncovered += 1

        # Contabilizar requisitos obligatorios que más excluyen proveedores en la categoría
        cat_sups = [s for s in all_suppliers if s.category.lower() == demand.category.lower()]
        for req in demand.mandatory_requirements or []:
            missing_cnt = sum(
                1 for s in cat_sups if evaluate_requirement_status(s, req) != "passed"
            )
            if missing_cnt > 0:
                gap_counter[req] += missing_cnt

    # Distribución por categoría (oferta vs demanda)
    sup_by_cat = Counter(s.category for s in suppliers)
    dem_by_cat = Counter(d.category for d in demands)
    all_cats = sorted(set(sup_by_cat.keys()) | set(dem_by_cat.keys()))
    by_category = [
        {
            "category": cat,
            "suppliers": sup_by_cat.get(cat, 0),
            "demands": dem_by_cat.get(cat, 0),
        }
        for cat in all_cats
    ]

    # Distribución por distrito
    sup_by_dist = Counter(s.district for s in suppliers)
    dem_by_dist = Counter(d.district for d in demands)
    all_dists = sorted(set(sup_by_dist.keys()) | set(dem_by_dist.keys()))
    by_district = [
        {
            "district": dist,
            "suppliers": sup_by_dist.get(dist, 0),
            "demands": dem_by_dist.get(dist, 0),
        }
        for dist in all_dists
    ]

    # Categorías con mayor demanda y menor oferta
    top_demand_categories = sorted(by_category, key=lambda x: (-x["demands"], x["category"]))[:5]
    low_supply_categories = sorted(
        [c for c in by_category if c["demands"] > 0 or c["suppliers"] <= 2],
        key=lambda x: (x["suppliers"], -x["demands"], x["category"]),
    )[:5]

    # Capacidades agregadas por categoría y unidad
    cap_groups: dict[tuple[str, str], dict] = defaultdict(
        lambda: {"total_capacity": 0.0, "suppliers_count": 0}
    )
    for s in suppliers:
        key = (s.category, s.capacity_unit)
        cap_groups[key]["total_capacity"] += s.max_capacity
        cap_groups[key]["suppliers_count"] += 1

    registered_capacities = [
        {
            "category": cat,
            "unit": unit,
            "total_capacity": round(val["total_capacity"], 2),
            "suppliers_count": val["suppliers_count"],
        }
        for (cat, unit), val in sorted(cap_groups.items())
    ]

    demands_with_contacts = len({c.demand_id for c in all_contacts if c.demand_id in {d.id for d in demands}})
    collab_opt_in_pct = (
        round((sum(1 for s in suppliers if s.accepts_collaboration) / len(suppliers)) * 100.0, 1)
        if suppliers
        else 0.0
    )

    contains_demo = any(s.is_demo for s in suppliers) or any(d.is_demo for d in demands)

    return ObservatorySummary(
        filters={"district": district, "category": category},
        total_suppliers=len(suppliers),
        total_companies=total_companies,
        total_demands=len(demands),
        demands_individual_covered=ind_covered,
        demands_collaborative_covered=collab_covered,
        demands_uncovered=uncovered,
        demands_with_active_contacts=demands_with_contacts,
        suppliers_accepting_collaboration_pct=collab_opt_in_pct,
        by_category=by_category,
        by_district=by_district,
        top_demand_categories=top_demand_categories,
        low_supply_categories=low_supply_categories,
        frequent_requirement_gaps=[
            {"requirement": req, "affected_evaluations": count}
            for req, count in gap_counter.most_common(5)
        ],
        registered_capacities=registered_capacities,
        contains_demo_data=contains_demo,
        disclaimer=(
            "Indicadores calculados exclusivamente a partir de registros cargados en esta plataforma "
            "(incluye datos demostrativos del MVP). No representan estadísticas oficiales de toda Mollendo ni de la provincia de Islay."
        ),
    )
