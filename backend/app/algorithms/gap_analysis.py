"""Motor de Diagnóstico de Brechas (Módulo G).

Distingue estrictamente tres estados por requisito:
- `passed`: cumplido / acreditado en información declarada.
- `failed`: explícitamente no cumplido o brecha cuantitativa comprobada.
- `unknown`: información no registrada por el proveedor (nunca asumir incumplimiento).
"""
from __future__ import annotations

import unicodedata
from typing import Literal

from app.models import Demand, SupplierProfile
from app.schemas import GapDiagnosisOut, GapItem


def normalize_text(value: str) -> str:
    text = unicodedata.normalize("NFKD", value or "")
    text = "".join(ch for ch in text if not unicodedata.combining(ch))
    return " ".join(text.lower().strip().split())


def units_compatible(unit_a: str, unit_b: str) -> bool:
    """Compara unidades operativas de forma tolerante a tildes y mayúsculas."""
    a = normalize_text(unit_a)
    b = normalize_text(unit_b)
    if a == b:
        return True
    # Compara la raíz principal antes de '/' (ej. 'raciones/dia' vs 'raciones')
    root_a = a.split("/")[0].strip()
    root_b = b.split("/")[0].strip()
    return bool(root_a and root_a == root_b)


def evaluate_requirement_status(
    supplier: SupplierProfile, requirement: str
) -> Literal["passed", "failed", "unknown"]:
    """Evalúa un requisito individual diferenciando cumplido, no cumplido y desconocido."""
    req_norm = normalize_text(requirement)

    # 1. Revisar mapa explícito declared_documents (True / False / None)
    for doc_name, doc_value in (supplier.declared_documents or {}).items():
        if normalize_text(doc_name) == req_norm:
            if doc_value is True:
                return "passed"
            if doc_value is False:
                return "failed"
            return "unknown"

    # 2. Revisar lista de certificaciones declaradas
    for cert in supplier.certifications or []:
        cert_norm = normalize_text(cert)
        if cert_norm == req_norm or req_norm in cert_norm or cert_norm in req_norm:
            return "passed"

    # 3. Si no figura ni en documentos ni en certificaciones, es desconocido (nunca asumir incumplimiento)
    return "unknown"


def diagnose_supplier_gaps(supplier: SupplierProfile, demand: Demand) -> GapDiagnosisOut:
    """Construye el diagnóstico completo de brechas entre un proveedor y una demanda."""
    items: list[GapItem] = []
    recommended_actions: list[str] = []

    # 1. Categoría económica
    same_category = normalize_text(supplier.category) == normalize_text(demand.category)
    items.append(
        GapItem(
            criterion=f"Categoría económica ({demand.category})",
            is_mandatory=True,
            status="passed" if same_category else "failed",
            detail=(
                f"Coincide con la categoría requerida ({supplier.category})."
                if same_category
                else f"Tu categoría declarada es {supplier.category}, pero la demanda exige {demand.category}."
            ),
            action=None if same_category else "Explora oportunidades acordes a tu categoría registrada.",
        )
    )

    # 2. Requisitos obligatorios
    mandatory_ok = True
    for req in demand.mandatory_requirements or []:
        st = evaluate_requirement_status(supplier, req)
        if st == "passed":
            items.append(
                GapItem(
                    criterion=req,
                    is_mandatory=True,
                    status="passed",
                    detail="Requisito obligatorio declarado como vigente por el proveedor.",
                )
            )
        elif st == "failed":
            mandatory_ok = False
            action = f"Gestiona y registra '{req}' para habilitar tu participación en esta demanda."
            items.append(
                GapItem(
                    criterion=req,
                    is_mandatory=True,
                    status="failed",
                    detail="Requisito obligatorio no cumplido (filtro duro excluyente).",
                    action=action,
                )
            )
            recommended_actions.append(action)
        else:
            mandatory_ok = False
            action = f"Registra en tu perfil si cuentas con '{req}' (dato pendiente para validar filtro obligatorio)."
            items.append(
                GapItem(
                    criterion=req,
                    is_mandatory=True,
                    status="unknown",
                    detail="Información desconocida / no registrada. Para requisitos obligatorios debe declararse antes de calificar.",
                    action=action,
                )
            )
            recommended_actions.append(action)

    # 3. Requisitos opcionales / deseables
    for req in demand.optional_requirements or []:
        st = evaluate_requirement_status(supplier, req)
        if st == "passed":
            items.append(
                GapItem(
                    criterion=f"{req} (opcional)",
                    is_mandatory=False,
                    status="passed",
                    detail="Requisito deseable declarado como vigente.",
                )
            )
        elif st == "failed":
            action = f"Incorporar '{req}' mejorará tu competitividad en futuras licitaciones."
            items.append(
                GapItem(
                    criterion=f"{req} (opcional)",
                    is_mandatory=False,
                    status="failed",
                    detail="Requisito deseable declarado como no disponible actualmente.",
                    action=action,
                )
            )
            recommended_actions.append(action)
        else:
            action = f"Completa en tu perfil si dispones de '{req}' para eliminar incertidumbre."
            items.append(
                GapItem(
                    criterion=f"{req} (opcional)",
                    is_mandatory=False,
                    status="unknown",
                    detail="Información no registrada aún — no se asume incumplimiento.",
                    action=action,
                )
            )
            recommended_actions.append(action)

    # 4. Capacidad operativa y unidad
    unit_ok = units_compatible(supplier.capacity_unit, demand.unit)
    covers_individually = unit_ok and supplier.max_capacity >= demand.required_quantity
    if not unit_ok:
        cap_action = f"Verifica la unidad de capacidad: declaras '{supplier.capacity_unit}' y la demanda pide '{demand.unit}'."
        items.append(
            GapItem(
                criterion=f"Unidad y capacidad ({demand.required_quantity:g} {demand.unit})",
                is_mandatory=False,
                status="failed",
                detail=cap_action,
                action=cap_action,
            )
        )
        recommended_actions.append(cap_action)
    elif covers_individually:
        items.append(
            GapItem(
                criterion=f"Capacidad individual ({demand.required_quantity:g} {demand.unit})",
                is_mandatory=False,
                status="passed",
                detail=f"Tu capacidad declarada ({supplier.max_capacity:g} {supplier.capacity_unit}) cubre el 100% individualmente.",
            )
        )
    else:
        deficit = round(demand.required_quantity - supplier.max_capacity, 2)
        if supplier.accepts_collaboration and mandatory_ok and same_category:
            cap_action = (
                f"Tu negocio atiende {supplier.max_capacity:g} {supplier.capacity_unit} frente a "
                f"{demand.required_quantity:g} requeridas (brecha individual: {deficit:g}). "
                "Puedes participar en una agrupación colaborativa con otros proveedores locales."
            )
        else:
            cap_action = (
                f"Tu capacidad individual es {supplier.max_capacity:g} {supplier.capacity_unit} "
                f"(faltan {deficit:g} {demand.unit}). Activa la opción 'Acepta colaborar' para sumarte a agrupaciones."
            )
        items.append(
            GapItem(
                criterion=f"Capacidad individual ({demand.required_quantity:g} {demand.unit})",
                is_mandatory=False,
                status="failed",
                detail=f"Capacidad declarada {supplier.max_capacity:g} vs. {demand.required_quantity:g} {demand.unit} requeridas.",
                action=cap_action,
            )
        )
        recommended_actions.append(cap_action)

    # 5. Ubicación
    same_district = normalize_text(supplier.district) == normalize_text(demand.district)
    items.append(
        GapItem(
            criterion=f"Ubicación territorial ({demand.district})",
            is_mandatory=False,
            status="passed" if same_district else "passed",
            detail=(
                f"Operas en el mismo distrito solicitado ({supplier.district})."
                if same_district
                else f"Operas en {supplier.district} ({supplier.province}); cubre la provincia con puntaje territorial ajustado."
            ),
        )
    )

    # 6. Disponibilidad
    avail_ok = supplier.availability != "unavailable"
    items.append(
        GapItem(
            criterion="Disponibilidad operativa",
            is_mandatory=False,
            status="passed" if avail_ok else "failed",
            detail=(
                "Disponibilidad inmediata declarada."
                if supplier.availability == "available"
                else "Disponibilidad parcial declarada."
                if supplier.availability == "partial"
                else "Actualmente marcado como no disponible."
            ),
            action=None if avail_ok else "Actualiza tu estado de disponibilidad para aparecer en agrupaciones.",
        )
    )

    passed_count = sum(1 for i in items if i.status == "passed")
    failed_count = sum(1 for i in items if i.status == "failed")
    unknown_count = sum(1 for i in items if i.status == "unknown")
    eligible_for_mandatory = same_category and mandatory_ok and unit_ok
    can_collaborate = eligible_for_mandatory and supplier.accepts_collaboration and avail_ok

    if not eligible_for_mandatory:
        summary_message = (
            "Actualmente no calificas para esta demanda porque existen requisitos obligatorios pendientes o incumplidos."
        )
    elif covers_individually:
        summary_message = (
            f"Cumples los requisitos obligatorios y tu capacidad ({supplier.max_capacity:g} {supplier.capacity_unit}) "
            "permite atender esta solicitud de forma individual."
        )
    elif can_collaborate:
        summary_message = (
            f"Tu negocio cuenta con capacidad para atender {supplier.max_capacity:g} {supplier.capacity_unit}, "
            f"pero la solicitud requiere {demand.required_quantity:g} {demand.unit}. "
            "Cumples los requisitos obligatorios y puedes explorar agrupaciones colaborativas con otros proveedores."
        )
    else:
        summary_message = (
            "Cumples los requisitos obligatorios, pero tu capacidad individual es menor a la solicitada y "
            "no tienes habilitada la colaboración o disponibilidad."
        )

    return GapDiagnosisOut(
        demand_id=demand.id,
        demand_title=demand.title,
        supplier_id=supplier.id,
        supplier_name=supplier.commercial_name,
        passed_count=passed_count,
        failed_count=failed_count,
        unknown_count=unknown_count,
        eligible_for_mandatory=eligible_for_mandatory,
        covers_individually=covers_individually,
        can_collaborate=can_collaborate,
        items=items,
        recommended_actions=recommended_actions,
        summary_message=summary_message,
    )
