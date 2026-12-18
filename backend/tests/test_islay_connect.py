"""Pruebas automatizadas de Islay Connect:
1. Registro de proveedores y empresas + contraseñas hasheadas + perfil declarado.
2. Creación y gestión de demandas comerciales.
3. Matching individual explicable (ponderación exacta 25/25/20/15/10/5).
4. Matching colaborativo algorítmico (escenario 300 raciones: 120 + 100 + 80 = 300, excedente 0).
5. Exclusión estricta por filtro duro de requisitos obligatorios (350 raciones sin BPM).
6. Casos sin agrupaciones viables (bloqueo regulatorio + brecha de capacidad) y diagnóstico de brechas (passed/failed/unknown).
7. Solicitudes de contacto colaborativas y Observatorio Económico Territorial.
"""
from __future__ import annotations

import os
import tempfile
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

# Aislar BD de pruebas antes de importar la app
_tmp_db = Path(tempfile.gettempdir()) / "test_islay_connect_suite.db"
if _tmp_db.exists():
    _tmp_db.unlink()
os.environ["DATABASE_URL"] = f"sqlite:///{_tmp_db.as_posix()}"

from app.database import Base, engine as app_engine, get_db  # noqa: E402
from app.main import app  # noqa: E402
from app.models import Demand, SupplierProfile  # noqa: E402
from app.seed import HERO_DEMAND_TITLE, seed_demo_data  # noqa: E402

test_engine = create_engine(
    f"sqlite:///{_tmp_db.as_posix()}", connect_args={"check_same_thread": False}
)
TestSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=test_engine)


def _override_get_db():
    db = TestSessionLocal()
    try:
        yield db
    finally:
        db.close()


app.dependency_overrides[get_db] = _override_get_db


@pytest.fixture(scope="module")
def client():
    Base.metadata.drop_all(bind=test_engine)
    Base.metadata.create_all(bind=test_engine)
    db = TestSessionLocal()
    seed_demo_data(db)
    db.close()
    with TestClient(app) as c:
        yield c
    Base.metadata.drop_all(bind=test_engine)
    test_engine.dispose()
    app_engine.dispose()
    if _tmp_db.exists():
        _tmp_db.unlink()


def test_register_supplier_and_company_persisted_as_declared(client: TestClient):
    res_sup = client.post(
        "/api/v1/auth/register",
        json={
            "email": "nuevo.proveedor@mollendo.pe",
            "password": "Password123!",
            "role": "supplier",
            "full_name": "Juan Pérez",
            "commercial_name": "Servicios Mollendo Test",
            "ruc": "20609998877",
            "category": "Alimentación",
            "district": "Mollendo",
        },
    )
    assert res_sup.status_code == 201
    token = res_sup.json()["access_token"]

    me_sup = client.get(
        "/api/v1/suppliers/me", headers={"Authorization": f"Bearer {token}"}
    )
    assert me_sup.status_code == 200
    data = me_sup.json()
    assert data["commercial_name"] == "Servicios Mollendo Test"
    assert data["verification_status"] == "declared"
    assert data["is_demo"] is False

    res_comp = client.post(
        "/api/v1/auth/register",
        json={
            "email": "nueva.empresa@islay.pe",
            "password": "Password123!",
            "role": "company",
            "full_name": "Ana Torres",
            "organization_name": "Ingeniería Islay S.A.C.",
            "sector": "Construcción",
            "district": "Mollendo",
        },
    )
    assert res_comp.status_code == 201
    assert res_comp.json()["user"]["role"] == "company"


def test_create_demand_and_role_protection(client: TestClient):
    comp_login = client.post("/api/v1/demo/login/company")
    assert comp_login.status_code == 200
    comp_token = comp_login.json()["access_token"]

    create_res = client.post(
        "/api/v1/demands",
        headers={"Authorization": f"Bearer {comp_token}"},
        json={
            "title": "Servicio de limpieza puntual para almacén Mollendo",
            "category": "Limpieza",
            "description": "Limpieza general de patio y oficinas temporales en Mollendo.",
            "required_quantity": 5,
            "unit": "operarios/día",
            "district": "Mollendo",
            "reference_budget_pen": 700,
            "service_date_or_period": "Mayo 2027",
            "payment_terms_days": 15,
            "offers_advance_payment": True,
            "mandatory_requirements": ["Póliza SCTR"],
            "optional_requirements": [],
            "status": "Publicada",
        },
    )
    assert create_res.status_code == 201
    created = create_res.json()
    assert created["payment_terms_days"] == 15
    assert "Ley 31362" in created["ley_31362_badge"]

    # Un proveedor NO puede crear una demanda
    sup_login = client.post("/api/v1/demo/login/supplier")
    sup_token = sup_login.json()["access_token"]
    forbidden = client.post(
        "/api/v1/demands",
        headers={"Authorization": f"Bearer {sup_token}"},
        json={
            "title": "Intento no autorizado",
            "category": "Limpieza",
            "description": "Debe ser bloqueado por rol.",
            "required_quantity": 2,
            "unit": "operarios/día",
            "district": "Mollendo",
            "reference_budget_pen": 200,
            "service_date_or_period": "Mayo 2027",
            "mandatory_requirements": [],
            "optional_requirements": [],
        },
    )
    assert forbidden.status_code == 403


def test_hero_scenario_individual_matching_and_hard_filter(client: TestClient):
    scenario = client.post("/api/v1/demo/load-scenario")
    assert scenario.status_code == 200
    hero_id = scenario.json()["hero_demand_id"]

    res = client.get(f"/api/v1/demands/{hero_id}/matching/individual")
    assert res.status_code == 200
    body = res.json()

    assert body["demand"]["title"] == HERO_DEMAND_TITLE
    # Ningún proveedor elegible cubre los 300 solo
    assert body["has_individual_solution"] is False
    assert body["recommend_collaborative"] is True

    # Catering Express del Sur (350 raciones, sin BPM) DEBE estar en excluidos por filtro duro
    excluded_names = [s["commercial_name"] for s in body["excluded_suppliers"]]
    assert "Catering Express del Sur" in excluded_names
    catering_express = next(
        s for s in body["excluded_suppliers"] if s["commercial_name"] == "Catering Express del Sur"
    )
    assert catering_express["eligible"] is False
    assert any("BPM" in reason for reason in catering_express["exclusion_reasons"])

    # Verificar puntuación exacta de Puerto Bravo (120/300 -> 25 + 10 + 20 + 15 + 8 + 5 = 83.0)
    puerto_bravo = next(
        s for s in body["eligible_suppliers"] if s["commercial_name"] == "Restaurante Puerto Bravo"
    )
    assert puerto_bravo["individual_score"] == pytest.approx(83.0, abs=0.05)
    assert len(puerto_bravo["breakdown"]) == 6
    assert sum(f["weight"] for f in puerto_bravo["breakdown"]) == 100.0


def test_hero_scenario_collaborative_matching_optimal_120_100_80(client: TestClient):
    scenario = client.post("/api/v1/demo/load-scenario").json()
    hero_id = scenario["hero_demand_id"]

    res = client.get(f"/api/v1/demands/{hero_id}/matching/collaborative")
    assert res.status_code == 200
    body = res.json()

    assert body["viable"] is True
    assert body["is_binding_contract"] is False
    assert len(body["alternatives"]) >= 2

    best = body["alternatives"][0]
    member_names = {m["commercial_name"] for m in best["members"]}
    assert member_names == {
        "Restaurante Puerto Bravo",
        "Catering Sabores de Islay",
        "Comedor Marino Mollendo",
    }
    assert best["group_size"] == 3
    assert best["combined_capacity"] == pytest.approx(300.0)
    assert best["surplus"] == pytest.approx(0.0)
    assert best["coverage_pct"] == pytest.approx(100.0)
    assert best["weighted_group_score"] == pytest.approx(95.93, abs=0.1)

    # Confirmar que Restaurante La Caleta (accepts_collaboration=False) NO entra a ninguna alternativa
    for alt in body["alternatives"]:
        names = {m["commercial_name"] for m in alt["members"]}
        assert "Restaurante La Caleta" not in names
        assert "Catering Express del Sur" not in names


def test_blocked_by_mandatory_certification_and_capacity_gap(client: TestClient):
    demands = client.get("/api/v1/demands").json()

    # Caso 1: ISO 45001 obligatorio — hay proveedores de mantenimiento pero ninguno tiene ISO 45001
    iso_demand = next(d for d in demands if "ISO 45001" in d["title"])
    iso_res = client.get(f"/api/v1/demands/{iso_demand['id']}/matching/collaborative").json()
    assert iso_res["viable"] is False
    assert iso_res["eligible_pool_count"] == 0
    assert "requisitos obligatorios" in iso_res["blocking_reason"].lower()

    # Caso 2: Logística 600 ton/mes — suma local es 340 -> brecha exacta = 260
    log_demand = next(d for d in demands if d["category"] == "Logística")
    log_res = client.get(f"/api/v1/demands/{log_demand['id']}/matching/collaborative").json()
    assert log_res["viable"] is False
    assert log_res["eligible_total_capacity"] == pytest.approx(340.0)
    assert log_res["capacity_gap"] == pytest.approx(260.0)


def test_gap_diagnosis_distinguishes_passed_failed_and_unknown(client: TestClient):
    scenario = client.post("/api/v1/demo/load-scenario").json()
    hero_id = scenario["hero_demand_id"]
    suppliers = client.get("/api/v1/suppliers").json()
    puerto_bravo = next(s for s in suppliers if s["commercial_name"] == "Restaurante Puerto Bravo")

    gap = client.get(f"/api/v1/demands/{hero_id}/gaps/{puerto_bravo['id']}").json()
    statuses = {item["criterion"]: item["status"] for item in gap["items"]}

    assert gap["passed_count"] >= 3
    assert gap["failed_count"] >= 1  # Capacidad 120 < 300
    assert gap["unknown_count"] >= 1  # Póliza SCTR no registrada -> unknown
    assert any("SCTR" in k and v == "unknown" for k, v in statuses.items())
    assert gap["can_collaborate"] is True


def test_collaborative_contact_flow_and_observatory(client: TestClient):
    scenario = client.post("/api/v1/demo/load-scenario").json()
    comp_token = scenario["access_token"]
    hero_id = scenario["hero_demand_id"]

    collab = client.get(f"/api/v1/demands/{hero_id}/matching/collaborative").json()
    best = collab["alternatives"][0]

    # Empresa envía cotización conjunta a los 3 integrantes
    contact_res = client.post(
        "/api/v1/contacts",
        headers={"Authorization": f"Bearer {comp_token}"},
        json={
            "demand_id": hero_id,
            "request_type": "collaborative",
            "collaboration_group_code": best["group_code"],
            "message": "Invitación a cotizar en agrupación colaborativa para 300 raciones diarias en Mollendo.",
            "items": [
                {
                    "supplier_id": m["supplier_id"],
                    "assigned_quantity": m["assigned_quantity"],
                    "proposed_price_pen": m["reference_price_pen"],
                }
                for m in best["members"]
            ],
        },
    )
    assert contact_res.status_code == 201
    created_contacts = contact_res.json()
    assert len(created_contacts) == 3

    # Proveedor Puerto Bravo recibe y acepta su cuota
    sup_token = client.post("/api/v1/demo/login/supplier").json()["access_token"]
    sup_contacts = client.get(
        "/api/v1/contacts", headers={"Authorization": f"Bearer {sup_token}"}
    ).json()
    pb_contact = next(c for c in sup_contacts if c["demand_id"] == hero_id)

    accept_res = client.patch(
        f"/api/v1/contacts/{pb_contact['id']}/status",
        headers={"Authorization": f"Bearer {sup_token}"},
        json={"status": "Aceptada", "reply_message": "Confirmamos nuestra cuota de 120 raciones/día."},
    )
    assert accept_res.status_code == 200
    assert accept_res.json()["status"] == "Aceptada"

    # Observatorio Económico Territorial
    obs = client.get("/api/v1/observatory/summary").json()
    assert obs["total_suppliers"] >= 14
    assert obs["total_demands"] >= 8
    assert obs["demands_collaborative_covered"] >= 2
    assert obs["demands_uncovered"] >= 2
    assert obs["contains_demo_data"] is True
    assert "no representan estadísticas oficiales" in obs["disclaimer"].lower()


def test_ai_decision_advisor_grounded_and_coherent(client: TestClient):
    status_res = client.get("/api/v1/ai/status")
    assert status_res.status_code == 200
    assert "gemini-3.1-flash" in status_res.json()["model"]

    scenario = client.post("/api/v1/demo/load-scenario").json()
    hero_id = scenario["hero_demand_id"]

    # Recomendación ejecutiva principal para el escenario de 300 raciones
    adv = client.post(
        f"/api/v1/demands/{hero_id}/ai-advisor",
        json={"selected_alternative_rank": 1},
    )
    assert adv.status_code == 200
    data = adv.json()
    assert data["recommended_strategy"] == "collaborative"
    assert len(data["key_reasons"]) == 3
    assert len(data["suggested_questions"]) >= 2

    # Pregunta interactiva al asistente sobre el proveedor excluido por filtro duro
    qa = client.post(
        f"/api/v1/demands/{hero_id}/ai-advisor",
        json={
            "question": "¿Por qué quedó excluido Catering Express del Sur?",
            "selected_alternative_rank": 1,
        },
    )
    assert qa.status_code == 200
    qa_body = qa.json()
    assert qa_body["direct_answer"] is not None
    assert "Catering Express" in qa_body["direct_answer"]
    assert "BPM" in qa_body["direct_answer"]

