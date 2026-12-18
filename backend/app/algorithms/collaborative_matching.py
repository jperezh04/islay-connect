"""Motor de Matching Colaborativo (Módulo F — Diferenciador principal de Islay Connect).

Usa búsqueda combinatoria con poda (branch-and-bound) sobre proveedores previamente filtrados
por categoría, unidad, requisitos obligatorios (filtro duro), disponibilidad y opt-in de colaboración.

Función de optimización estricta:
1. Menor número de proveedores (k).
2. Menor excedente de capacidad (capacidad_conjunta - demanda).
3. Mayor score grupal ponderado de compatibilidad de sus integrantes.
"""
from __future__ import annotations

from dataclasses import dataclass

from app.algorithms.individual_matching import (
    evaluate_supplier_for_demand,
    run_individual_matching,
)
from app.models import Demand, SupplierProfile
from app.schemas import CollaborativeGroupOption, CollaborativeMember


@dataclass
class _Candidate:
    supplier: SupplierProfile
    individual_score: float
    group_fit_score: float
    breakdown: list


def _assign_quantities(
    members: list[_Candidate], required_quantity: float
) -> list[tuple[_Candidate, float]]:
    """Asigna cuotas operativas reales que sumen exactamente `required_quantity`.

    Si la suma de capacidades coincide exactamente con la demanda (excedente = 0),
    cada proveedor aporta el 100% de su capacidad. Si hay excedente, se prorratea
    respetando siempre `0 < assigned <= max_capacity`.
    """
    total_cap = sum(m.supplier.max_capacity for m in members)
    if abs(total_cap - required_quantity) < 1e-6:
        return [(m, round(m.supplier.max_capacity, 2)) for m in members]

    # Asigna proporcionalmente y ajusta el redondeo en el integrante con mayor holgura
    assigned = [round((m.supplier.max_capacity / total_cap) * required_quantity, 2) for m in members]
    # Asegurar que nadie supere su capacidad máxima
    for idx, m in enumerate(members):
        if assigned[idx] > m.supplier.max_capacity:
            assigned[idx] = round(m.supplier.max_capacity, 2)
    diff = round(required_quantity - sum(assigned), 2)
    if abs(diff) > 0:
        # Ajustar en el primer miembro donde el ajuste sea válido
        for idx, m in enumerate(members):
            candidate_val = round(assigned[idx] + diff, 2)
            if 0 < candidate_val <= m.supplier.max_capacity:
                assigned[idx] = candidate_val
                break
    return list(zip(members, assigned))


def run_collaborative_matching(
    demand: Demand,
    suppliers: list[SupplierProfile],
    max_group_size: int = 5,
    max_alternatives: int = 3,
) -> dict:
    """Encuentra las mejores combinaciones viables de proveedores locales."""
    eligible_individual, excluded_individual = run_individual_matching(demand, suppliers)
    supplier_map = {s.id: s for s in suppliers}

    excluded_summary: list[str] = []
    for ex in excluded_individual:
        reason = ex.exclusion_reasons[0] if ex.exclusion_reasons else "Incumple requisitos obligatorios"
        excluded_summary.append(
            f"{ex.commercial_name} ({ex.max_capacity:g} {ex.capacity_unit}): {reason}"
        )

    # Pre-filtro colaborativo: solo elegibles que acepten colaborar y tengan capacidad > 0
    pool: list[_Candidate] = []
    for res in eligible_individual:
        sup = supplier_map[res.supplier_id]
        if not sup.accepts_collaboration:
            excluded_summary.append(
                f"{sup.commercial_name} ({sup.max_capacity:g} {sup.capacity_unit}): No acepta participar en agrupaciones colaborativas"
            )
            continue
        if sup.max_capacity <= 0:
            continue
        # Score operativo sobre su propia cuota asignada (capacidad = 100% respecto a su cuota)
        fit_eval = evaluate_supplier_for_demand(sup, demand, target_quantity=sup.max_capacity)
        pool.append(
            _Candidate(
                supplier=sup,
                individual_score=res.individual_score,
                group_fit_score=fit_eval.individual_score,
                breakdown=res.breakdown,
            )
        )

    # Ordenar por capacidad descendente y score descendente para podar ramas rápido
    pool.sort(key=lambda c: (-c.supplier.max_capacity, -c.group_fit_score, c.supplier.id))
    eligible_total_capacity = round(sum(c.supplier.max_capacity for c in pool), 2)
    required = demand.required_quantity

    # Caso sin solución viable: explicar brecha exacta
    if not pool:
        if excluded_individual:
            blocking = (
                f"Existen {len(excluded_individual)} proveedor(es) en la categoría {demand.category}, "
                "pero ninguno cumple los requisitos obligatorios exigidos por la demanda."
            )
        else:
            blocking = (
                f"No hay proveedores registrados disponibles que acepten colaborar en la categoría {demand.category}."
            )
        return {
            "viable": False,
            "alternatives": [],
            "eligible_pool_count": 0,
            "eligible_total_capacity": 0.0,
            "capacity_gap": round(required, 2),
            "blocking_reason": blocking,
            "excluded_count": len(excluded_summary),
            "excluded_summary": excluded_summary,
        }

    if eligible_total_capacity < required:
        gap = round(required - eligible_total_capacity, 2)
        blocking = (
            f"La capacidad conjunta máxima de los {len(pool)} proveedor(es) elegibles que aceptan colaborar es "
            f"{eligible_total_capacity:g} {demand.unit}, insuficiente frente a los {required:g} {demand.unit} requeridos "
            f"(brecha exacta: {gap:g} {demand.unit})."
        )
        return {
            "viable": False,
            "alternatives": [],
            "eligible_pool_count": len(pool),
            "eligible_total_capacity": eligible_total_capacity,
            "capacity_gap": gap,
            "blocking_reason": blocking,
            "excluded_count": len(excluded_summary),
            "excluded_summary": excluded_summary,
        }

    # Pre-cálculo de sumas sufijo para poda branch-and-bound
    n = len(pool)
    suffix_sums = [0.0] * (n + 1)
    for i in range(n - 1, -1, -1):
        suffix_sums[i] = suffix_sums[i + 1] + pool[i].supplier.max_capacity

    # Limitar pool explorado a los 18 mejores si creciera mucho para mantener latencia < 50ms
    bounded_pool = pool[:18]
    bn = len(bounded_pool)
    suffix_bounded = [0.0] * (bn + 1)
    for i in range(bn - 1, -1, -1):
        suffix_bounded[i] = suffix_bounded[i + 1] + bounded_pool[i].supplier.max_capacity

    viable_combos: list[tuple[int, float, float, list[_Candidate]]] = []
    effective_max_k = min(max_group_size, bn)

    def backtrack(start_idx: int, current: list[_Candidate], current_sum: float) -> None:
        # Solo consideramos agrupaciones colaborativas de al menos 2 proveedores
        if len(current) >= 2 and current_sum >= required:
            surplus = round(current_sum - required, 2)
            weighted_score = round(
                sum(m.group_fit_score * m.supplier.max_capacity for m in current) / current_sum,
                2,
            )
            viable_combos.append((len(current), surplus, -weighted_score, list(current)))
            # No añadir más proveedores a una combinación que ya cubre la demanda salvo que queramos explorar alternativas;
            # permitimos hasta 1 nivel adicional solo si todavía hay pocas alternativas, pero nunca más allá de effective_max_k
            if len(current) >= effective_max_k or len(viable_combos) >= 250:
                return

        if len(current) >= effective_max_k or start_idx >= bn:
            return

        # Poda de factibilidad: si ni sumando todos los restantes alcanzamos `required`, cortar rama
        remaining_slots = effective_max_k - len(current)
        max_possible_add = sum(
            bounded_pool[j].supplier.max_capacity
            for j in range(start_idx, min(bn, start_idx + remaining_slots))
        )
        if current_sum + max_possible_add < required:
            return

        for idx in range(start_idx, bn):
            cand = bounded_pool[idx]
            current.append(cand)
            backtrack(idx + 1, current, current_sum + cand.supplier.max_capacity)
            current.pop()

    backtrack(0, [], 0.0)

    # Si existe un solo proveedor que cubre individualmente y pool tiene 1 solo elemento
    if not viable_combos:
        return {
            "viable": False,
            "alternatives": [],
            "eligible_pool_count": len(pool),
            "eligible_total_capacity": eligible_total_capacity,
            "capacity_gap": 0.0,
            "blocking_reason": "Solo existe 1 proveedor elegible disponible; se requieren al menos 2 para una agrupación colaborativa.",
            "excluded_count": len(excluded_summary),
            "excluded_summary": excluded_summary,
        }

    # Ordenar por (k ASC, excedente ASC, -score_grupal ASC)
    viable_combos.sort(key=lambda item: (item[0], item[1], item[2]))

    # Seleccionar hasta `max_alternatives` combinaciones distintas evitando redundancias triviales
    alternatives: list[CollaborativeGroupOption] = []
    seen_sets: set[frozenset[int]] = set()

    for k, surplus, neg_score, members in viable_combos:
        member_ids = frozenset(m.supplier.id for m in members)
        if member_ids in seen_sets:
            continue
        seen_sets.add(member_ids)

        combined_capacity = round(sum(m.supplier.max_capacity for m in members), 2)
        assigned_pairs = _assign_quantities(members, required)
        weighted_group_score = round(-neg_score, 2)

        member_schemas: list[CollaborativeMember] = []
        est_cost = 0.0
        for cand, assigned_qty in assigned_pairs:
            pct = round((assigned_qty / required) * 100.0, 1)
            est_cost += assigned_qty * cand.supplier.reference_price_pen
            member_schemas.append(
                CollaborativeMember(
                    supplier_id=cand.supplier.id,
                    commercial_name=cand.supplier.commercial_name,
                    district=cand.supplier.district,
                    max_capacity=cand.supplier.max_capacity,
                    assigned_quantity=assigned_qty,
                    contribution_pct=pct,
                    reference_price_pen=cand.supplier.reference_price_pen,
                    individual_score=cand.individual_score,
                    group_fit_score=cand.group_fit_score,
                    verification_status=cand.supplier.verification_status,
                    is_demo=cand.supplier.is_demo,
                    breakdown=cand.breakdown,
                )
            )

        rank = len(alternatives) + 1
        alternatives.append(
            CollaborativeGroupOption(
                rank=rank,
                group_code=f"CONS-D{demand.id}-ALT{rank}",
                group_size=k,
                combined_capacity=combined_capacity,
                required_quantity=required,
                unit=demand.unit,
                surplus=surplus,
                coverage_pct=100.0,
                weighted_group_score=weighted_group_score,
                estimated_daily_cost_pen=round(est_cost, 2),
                members=member_schemas,
            )
        )
        if len(alternatives) >= max_alternatives:
            break

    return {
        "viable": True,
        "alternatives": alternatives,
        "eligible_pool_count": len(pool),
        "eligible_total_capacity": eligible_total_capacity,
        "capacity_gap": 0.0,
        "blocking_reason": None,
        "excluded_count": len(excluded_summary),
        "excluded_summary": excluded_summary,
    }
