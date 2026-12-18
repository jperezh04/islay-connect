"""Asistente Ejecutivo de Decisión con Gemini 3.1 Flash (google-genai Interactions API).

Ancla el 100% de sus recomendaciones en los resultados matemáticos reales del motor de
Matching Individual y Colaborativo para evitar alucinaciones. Si no existe GEMINI_API_KEY
o falla la red, entrega una síntesis analítica determinística etiquetando el modo con transparencia.
"""
from __future__ import annotations

import json
from typing import Any

from google import genai

from app.algorithms.collaborative_matching import run_collaborative_matching
from app.algorithms.individual_matching import run_individual_matching
from app.config import GEMINI_API_KEY, GEMINI_MODEL
from app.models import Demand, SupplierProfile
from app.schemas import AIDecisionResponse, AIDecisionStructuredLLM


def _build_verified_facts(
    demand: Demand,
    suppliers: list[SupplierProfile],
    selected_alt_rank: int,
) -> dict[str, Any]:
    eligible, excluded = run_individual_matching(demand, suppliers)
    collab = run_collaborative_matching(demand, suppliers)

    top_ind = [
        {
            "name": s.commercial_name,
            "district": s.district,
            "capacity": s.max_capacity,
            "unit": s.capacity_unit,
            "price_pen": s.reference_price_pen,
            "covers_100_pct": s.covers_individually,
            "score": s.individual_score,
            "accepts_collaboration": s.accepts_collaboration,
        }
        for s in eligible[:4]
    ]
    top_excl = [
        {
            "name": s.commercial_name,
            "capacity": s.max_capacity,
            "reasons": s.exclusion_reasons,
        }
        for s in excluded[:3]
    ]
    alts = [
        {
            "rank": a.rank,
            "group_code": a.group_code,
            "group_size": a.group_size,
            "combined_capacity": a.combined_capacity,
            "surplus": a.surplus,
            "weighted_group_score": a.weighted_group_score,
            "estimated_cost_pen": a.estimated_daily_cost_pen,
            "members": [
                {
                    "name": m.commercial_name,
                    "district": m.district,
                    "assigned_quantity": m.assigned_quantity,
                    "contribution_pct": m.contribution_pct,
                    "unit_price_pen": m.reference_price_pen,
                    "group_fit_score": m.group_fit_score,
                }
                for m in a.members
            ],
        }
        for a in collab["alternatives"]
    ]

    return {
        "demand": {
            "id": demand.id,
            "title": demand.title,
            "category": demand.category,
            "district": demand.district,
            "required_quantity": demand.required_quantity,
            "unit": demand.unit,
            "reference_budget_pen": demand.reference_budget_pen,
            "payment_terms_days": demand.payment_terms_days,
            "offers_advance_payment": demand.offers_advance_payment,
            "mandatory_requirements": demand.mandatory_requirements or [],
        },
        "has_individual_100_pct": any(s.covers_individually for s in eligible),
        "eligible_individual": top_ind,
        "excluded_by_hard_filter": top_excl,
        "collaborative_viable": collab["viable"],
        "collaborative_blocking_reason": collab["blocking_reason"],
        "collaborative_capacity_gap": collab["capacity_gap"],
        "collaborative_alternatives": alts,
        "selected_alternative_rank": selected_alt_rank,
    }


def _suggested_questions_for(facts: dict[str, Any]) -> list[str]:
    if facts["has_individual_100_pct"]:
        return [
            "¿Por qué me conviene el primer proveedor frente a los demás?",
            "¿Cómo impacta mi plazo de pago en la negociación?",
            "¿Qué debo verificar antes de adjudicar?",
        ]
    if facts["collaborative_viable"]:
        qs = [
            "¿Por qué la Alternativa #1 es mejor que las demás?",
            "¿Qué pasa si uno de los proveedores de la agrupación falla?",
        ]
        if facts["excluded_by_hard_filter"]:
            ex_name = facts["excluded_by_hard_filter"][0]["name"]
            qs.append(f"¿Por qué quedó excluido {ex_name}?")
        else:
            qs.append("¿Cómo queda el costo estimado frente a mi presupuesto?")
        return qs
    return [
        "¿Qué requisito o capacidad está bloqueando esta demanda?",
        "¿Cómo puedo ajustar la solicitud sin bajar seguridad?",
        "¿Qué brecha territorial revela este caso en Islay?",
    ]


def _answer_question_deterministically(question: str, facts: dict[str, Any]) -> str:
    q = question.lower()
    d = facts["demand"]
    alts = facts["collaborative_alternatives"]
    best_alt = alts[0] if alts else None

    if ("falla" in q or "reemplaz" in q or "riesgo" in q or "contingencia" in q) and best_alt:
        if len(alts) >= 2:
            alt2 = alts[1]
            return (
                f"Si uno de los {best_alt['group_size']} integrantes no confirma su cuota o tiene una contingencia, "
                f"cuentas con la Alternativa #{alt2['rank']} ({alt2['group_size']} proveedores, capacidad conjunta "
                f"{alt2['combined_capacity']:g} {d['unit']}, excedente +{alt2['surplus']:g}) como respaldo inmediato "
                "ya validado con los mismos filtros obligatorios."
            )
        return (
            "Ningún proveedor queda obligado automáticamente: cada socio confirma su cuota antes de iniciar. "
            "Te recomendamos solicitar confirmación expresa de disponibilidad y mantener un proveedor elegible adicional en reserva."
        )

    if "exclu" in q or "filtro" in q or "bpm" in q or "iso" in q:
        if facts["excluded_by_hard_filter"]:
            items = [
                f"{e['name']} ({e['capacity']:g} {d['unit']}): {', '.join(e['reasons'])}"
                for e in facts["excluded_by_hard_filter"]
            ]
            return (
                "El motor aplica un filtro duro no compensable para proteger tu operación: "
                + "; ".join(items)
                + ". Aunque tengan alta capacidad, no pueden participar hasta acreditar el requisito obligatorio."
            )
        return "En esta solicitud ningún proveedor de la categoría fue excluido por requisitos obligatorios."

    if "presupuesto" in q or "costo" in q or "precio" in q or "pago" in q:
        if best_alt:
            diff = round(d["reference_budget_pen"] - best_alt["estimated_cost_pen"], 2)
            comp = (
                f"queda S/ {diff:,.2f} por debajo de tu presupuesto referencial (S/ {d['reference_budget_pen']:,.2f})"
                if diff >= 0
                else f"supera en S/ {abs(diff):,.2f} tu presupuesto referencial (S/ {d['reference_budget_pen']:,.2f})"
            )
            return (
                f"El costo estimado de la agrupación recomendada es S/ {best_alt['estimated_cost_pen']:,.2f}, por lo que {comp}. "
                f"Además, tu plazo declarado de {d['payment_terms_days']} días "
                + ("está alineado a la Ley N.° 31362 (≤ 30 días), lo que facilita aceptación rápida de las MYPES." if d["payment_terms_days"] <= 30 else "supera los 30 días estándar de la Ley N.° 31362.")
            )

    if ("alternativa" in q or "mejor" in q or "por que" in q or "por qué" in q) and best_alt:
        members_txt = ", ".join(
            f"{m['name']} ({m['assigned_quantity']:g})" for m in best_alt["members"]
        )
        return (
            f"La Alternativa #1 ({members_txt}) es óptima porque logra 100% de cobertura con el menor número posible "
            f"de socios ({best_alt['group_size']}), excedente {best_alt['surplus']:g} {d['unit']} y compatibilidad grupal "
            f"de {best_alt['weighted_group_score']}/100, cumpliendo todos tus requisitos obligatorios."
        )

    if not facts["collaborative_viable"] and not facts["has_individual_100_pct"]:
        return (
            facts["collaborative_blocking_reason"]
            or "Actualmente no hay capacidad elegible suficiente registrada en la plataforma para cubrir esta solicitud."
        )

    return (
        f"Para '{d['title']}', la decisión más sólida se basa en priorizar cumplimiento de requisitos obligatorios "
        f"({', '.join(d['mandatory_requirements']) or 'estándares operativos'}) y confirmar disponibilidad real antes de adjudicar."
    )


def _build_local_analytical_advice(
    facts: dict[str, Any], question: str | None
) -> AIDecisionStructuredLLM:
    d = facts["demand"]
    ind_list = facts["eligible_individual"]
    alts = facts["collaborative_alternatives"]

    # Caso 1: Existe proveedor individual que cubre el 100%
    if facts["has_individual_100_pct"]:
        winner = next(s for s in ind_list if s["covers_100_pct"])
        est_cost = round(d["required_quantity"] * winner["price_pen"], 2)
        return AIDecisionStructuredLLM(
            recommended_strategy="individual",
            headline=f"Adjudicación individual recomendada con {winner['name']} ({winner['score']}/100).",
            executive_summary=(
                f"{winner['name']} ({winner['district']}) cubre por sí solo el 100% de los "
                f"{d['required_quantity']:g} {d['unit']} cumpliendo todos los requisitos obligatorios, "
                f"con un costo referencial estimado de S/ {est_cost:,.2f}."
            ),
            key_reasons=[
                f"Capacidad suficiente ({winner['capacity']:g} {winner['unit']}) sin necesidad de coordinar múltiples contratos.",
                "Cumple el 100% de los filtros obligatorios exigidos en la solicitud.",
                f"Plazo de pago de {d['payment_terms_days']} días favorece respuesta rápida en {d['district']}.",
            ],
            risk_to_watch="Los datos del perfil son declarados (Nivel 0); solicita copia de certificaciones vigentes al cotizar.",
            recommended_next_step=f"Solicitar cotización directa a {winner['name']}",
            direct_answer=_answer_question_deterministically(question, facts) if question else None,
        )

    # Caso 2: Ninguno cubre solo, pero existe agrupación colaborativa óptima
    if facts["collaborative_viable"] and alts:
        rank_target = facts["selected_alternative_rank"]
        chosen = next((a for a in alts if a["rank"] == rank_target), alts[0])
        members_short = " + ".join(
            f"{m['name']} ({m['assigned_quantity']:g})" for m in chosen["members"]
        )
        diff = round(d["reference_budget_pen"] - chosen["estimated_cost_pen"], 2)
        budget_note = (
            f"S/ {chosen['estimated_cost_pen']:,.2f} estimados (dentro de tu presupuesto de S/ {d['reference_budget_pen']:,.2f}, ahorro ref. S/ {diff:,.2f})"
            if diff >= 0
            else f"S/ {chosen['estimated_cost_pen']:,.2f} estimados frente a S/ {d['reference_budget_pen']:,.2f} presupuestados"
        )
        excl_note = (
            f"Se excluyó automáticamente a {facts['excluded_by_hard_filter'][0]['name']} por incumplir filtro obligatorio."
            if facts["excluded_by_hard_filter"]
            else "Todos los integrantes aprobaron los requisitos obligatorios."
        )
        return AIDecisionStructuredLLM(
            recommended_strategy="collaborative",
            headline=(
                f"Mejor opción: Consorcio de {chosen['group_size']} proveedores locales "
                f"(100% cobertura · {chosen['weighted_group_score']}/100)."
            ),
            executive_summary=(
                f"Ningún proveedor elegible alcanza solo los {d['required_quantity']:g} {d['unit']}. "
                f"La agrupación {members_short} cubre exactamente la demanda con {chosen['surplus']:g} excedente y {budget_note}."
            ),
            key_reasons=[
                f"Mínima complejidad de coordinación: solo {chosen['group_size']} socios locales con {chosen['surplus']:g} {d['unit']} de excedente.",
                excl_note,
                (
                    f"Condición de pago a {d['payment_terms_days']} días alineada a Ley N.° 31362 reduce riesgo de deserción MYPE."
                    if d["payment_terms_days"] <= 30
                    else "Cuentas con proveedores locales en Islay que reducen tiempos logísticos."
                ),
            ],
            risk_to_watch=(
                "La agrupación no es un contrato automático: cada proveedor debe confirmar su cuota individual "
                + (f"(tienes la Alternativa #2 de {alts[1]['group_size']} proveedores como respaldo inmediato)." if len(alts) > 1 else "y sus documentos declarados.")
            ),
            recommended_next_step=f"Solicitar cotización conjunta a los {chosen['group_size']} proveedores",
            direct_answer=_answer_question_deterministically(question, facts) if question else None,
        )

    # Caso 3: Sin cobertura viable (brecha regulatoria o de capacidad)
    return AIDecisionStructuredLLM(
        recommended_strategy="close_gaps",
        headline="Demanda bloqueada actualmente: requiere desarrollo de proveedores o ajuste de alcance.",
        executive_summary=(
            facts["collaborative_blocking_reason"]
            or f"La oferta elegible actual no alcanza los {d['required_quantity']:g} {d['unit']} solicitados."
        ),
        key_reasons=[
            f"Brecha cuantitativa detectada: faltan {facts['collaborative_capacity_gap']:g} {d['unit']} de capacidad elegible.",
            (
                f"Filtro obligatorio activo: {', '.join(d['mandatory_requirements'])}."
                if d["mandatory_requirements"]
                else "Pocos proveedores disponibles en esta categoría hoy."
            ),
            "El Observatorio Territorial registra esta brecha para priorizar homologación local en Islay.",
        ],
        risk_to_watch="No relajes requisitos críticos de seguridad o sanidad; prioriza fraccionar entregas o cofinanciar homologación.",
        recommended_next_step="Revisar diagnóstico de brechas de los proveedores candidatos",
        direct_answer=_answer_question_deterministically(question, facts) if question else None,
    )


def generate_decision_advice(
    demand: Demand,
    suppliers: list[SupplierProfile],
    question: str | None = None,
    selected_alt_rank: int = 1,
    override_api_key: str | None = None,
) -> AIDecisionResponse:
    """Genera recomendación ejecutiva con Gemini 3.1 Flash (o respaldo analítico local)."""
    facts = _build_verified_facts(demand, suppliers, selected_alt_rank)
    suggested_qs = _suggested_questions_for(facts)
    effective_key = (override_api_key or GEMINI_API_KEY or "").strip()

    if effective_key:
        system_instruction = (
            "Eres el Copiloto Ejecutivo de Decisiones B2B de Islay Connect (Mollendo e Islay, Arequipa, Perú). "
            "Ayudas a una empresa contratante a elegir la mejor opción de abastecimiento local de forma clara, "
            "breve, humana y sin saturarla de números innecesarios.\n"
            "REGLAS ESTRICTAS DE VERACIDAD:\n"
            "1. Usa ÚNICAMENTE los datos verificados del JSON proporcionado (proveedores, capacidades, costos en S/, scores y motivos de exclusión). NUNCA inventes proveedores, precios ni certificaciones.\n"
            "2. Recuerda que los perfiles son 'Información declarada' (sin validación SUNAT en vivo) y las agrupaciones no crean contratos automáticos.\n"
            "3. Escribe 100% en español ejecutivo claro: `headline` máximo 16 palabras; `executive_summary` máximo 2 oraciones; `key_reasons` exactamente 3 viñetas breves; `risk_to_watch` 1 precaución concreta; `recommended_next_step` frase corta de acción.\n"
            "4. Si `user_question` no es nulo, respóndela con precisión en `direct_answer` (2 a 3 oraciones); si es nulo, devuelve `direct_answer` como null."
        )
        prompt_payload = {
            "verified_matching_facts": facts,
            "user_question": question,
        }
        try:
            client = genai.Client(api_key=effective_key)
            interaction = client.interactions.create(
                model=GEMINI_MODEL,
                system_instruction=system_instruction,
                input=json.dumps(prompt_payload, ensure_ascii=False),
                response_format=AIDecisionStructuredLLM.model_json_schema(),
                store=False,
            )
            if interaction.output_text:
                parsed = AIDecisionStructuredLLM.model_validate_json(interaction.output_text)
                return AIDecisionResponse(
                    demand_id=demand.id,
                    engine_mode="gemini_live",
                    model_label=f"Gemini ({GEMINI_MODEL}) · En vivo",
                    suggested_questions=suggested_qs,
                    **parsed.model_dump(),
                )
        except Exception:
            # Respaldo silencioso y seguro al motor analítico local para no romper la demo
            pass

    local_advice = _build_local_analytical_advice(facts, question)
    return AIDecisionResponse(
        demand_id=demand.id,
        engine_mode="local_analytical",
        model_label="Asistente Analítico Local · Conecta API Key para Gemini 3.1 Flash en vivo",
        suggested_questions=suggested_qs,
        **local_advice.model_dump(),
    )
