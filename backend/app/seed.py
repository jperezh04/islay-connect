"""Semilla demostrativa idempotente de Islay Connect (Mollendo e Islay).

Todos los registros creados aquí llevan `is_demo=True` y `verification_status='declared'`.
"""
from __future__ import annotations

from datetime import datetime, timezone

from sqlalchemy.orm import Session

from app.models import CompanyProfile, ContactRequest, Demand, SupplierProfile, User
from app.services.auth_service import hash_password

DEMO_PASSWORD = "Demo2026!"
HERO_DEMAND_TITLE = "Alimentación diaria para personal de obra — Mollendo"


def seed_demo_data(db: Session) -> dict[str, int]:
    """Inserta el conjunto demostrativo completo si aún no existe."""
    existing_demo = db.query(User).filter(User.email == "empresa.demo@islayconnect.pe").first()
    if existing_demo:
        hero = db.query(Demand).filter(Demand.title == HERO_DEMAND_TITLE).first()
        return {
            "suppliers": db.query(SupplierProfile).count(),
            "companies": db.query(CompanyProfile).count(),
            "demands": db.query(Demand).count(),
            "hero_demand_id": hero.id if hero else 1,
        }

    pw_hash = hash_password(DEMO_PASSWORD)

    # 1. Tres empresas contratantes demostrativas
    companies_spec = [
        {
            "email": "empresa.demo@islayconnect.pe",
            "full_name": "Ing. Carlos Mendoza Quispe",
            "organization_name": "Constructora Costera del Sur S.A.C.",
            "ruc": "20604518901",
            "sector": "Construcción e Infraestructura",
            "description": "Ejecución de obras civiles, habilitación urbana y proyectos de infraestructura vial en Mollendo y la provincia de Islay.",
            "district": "Mollendo",
            "default_payment_terms_days": 15,
            "offers_advance_payment": True,
        },
        {
            "email": "logistica.demo@islayconnect.pe",
            "full_name": "Lic. Patricia Valdivia Paredes",
            "organization_name": "Operadora Logística Islay S.A.",
            "ruc": "20539874120",
            "sector": "Logística y Servicios Portuarios",
            "description": "Gestión de transporte, almacenamiento temporal y soporte operativo en el corredor Matarani–Mollendo.",
            "district": "Matarani",
            "default_payment_terms_days": 30,
            "offers_advance_payment": False,
        },
        {
            "email": "industrial.demo@islayconnect.pe",
            "full_name": "Ing. Roberto Chávez Alpaca",
            "organization_name": "Servicios Industriales del Sur S.A.C.",
            "ruc": "20608712345",
            "sector": "Mantenimiento y Energía Industrial",
            "description": "Operación y mantenimiento técnico para instalaciones agroindustriales y logísticas en el Valle de Tambo e Islay.",
            "district": "Mollendo",
            "default_payment_terms_days": 30,
            "offers_advance_payment": True,
        },
    ]

    companies: dict[str, CompanyProfile] = {}
    for spec in companies_spec:
        user = User(
            email=spec["email"],
            password_hash=pw_hash,
            role="company",
            full_name=spec["full_name"],
            is_demo=True,
        )
        db.add(user)
        db.flush()
        company = CompanyProfile(
            user_id=user.id,
            organization_name=spec["organization_name"],
            ruc=spec["ruc"],
            sector=spec["sector"],
            description=spec["description"],
            district=spec["district"],
            region="Arequipa",
            default_payment_terms_days=spec["default_payment_terms_days"],
            offers_advance_payment=spec["offers_advance_payment"],
            is_demo=True,
        )
        db.add(company)
        db.flush()
        companies[spec["email"]] = company

    # 2. Catorce proveedores locales demostrativos (todos con verification_status='declared')
    suppliers_spec = [
        # --- BLOQUE ESCENARIO PRINCIPAL: ALIMENTACIÓN (300 RACIONES EN MOLLENDO) ---
        {
            "email": "proveedor.demo@islayconnect.pe",
            "full_name": "Rosaura Delgado Mamani",
            "commercial_name": "Restaurante Puerto Bravo",
            "legal_name": "Inversiones Gastronómicas Puerto Bravo E.I.R.L.",
            "ruc": "20601234561",
            "category": "Alimentación",
            "description": "Cocina tradicional mollendina y menús corporativos diarios para cuadrillas de obra y empresas en Mollendo.",
            "district": "Mollendo",
            "address": "Calle Arequipa 418, Mollendo",
            "products_services": ["Alimentación diaria", "Raciones corporativas", "Menú de obra", "Desayunos y almuerzos"],
            "max_capacity": 120.0,
            "capacity_unit": "raciones/día",
            "reference_price_pen": 14.5,
            "experience_years": 4.0,
            "certifications": ["Carnet de sanidad vigente", "Certificación BPM vigente"],
            "declared_documents": {
                "Carnet de sanidad vigente": True,
                "Certificación BPM vigente": True,
                "Póliza SCTR": None,  # Demuestra estado 'unknown' (dato no registrado)
                "Licencia municipal": True,
            },
            "availability": "available",
            "accepts_collaboration": True,
        },
        {
            "email": "sabores.islay@islayconnect.pe",
            "full_name": "Jorge Luis Huamaní Cruz",
            "commercial_name": "Catering Sabores de Islay",
            "legal_name": "Sabores de Islay Catering S.A.C.",
            "ruc": "20602345672",
            "category": "Alimentación",
            "description": "Servicio de alimentación colectiva y distribución térmica de raciones diarias en Mollendo y alrededores.",
            "district": "Mollendo",
            "address": "Av. Mariscal Castilla 290, Mollendo",
            "products_services": ["Alimentación diaria", "Catering empresarial", "Raciones térmicas", "Almuerzos corporativos"],
            "max_capacity": 100.0,
            "capacity_unit": "raciones/día",
            "reference_price_pen": 14.8,
            "experience_years": 3.5,
            "certifications": ["Carnet de sanidad vigente", "Certificación BPM vigente", "Póliza SCTR"],
            "declared_documents": {
                "Carnet de sanidad vigente": True,
                "Certificación BPM vigente": True,
                "Póliza SCTR": True,
                "Licencia municipal": True,
            },
            "availability": "available",
            "accepts_collaboration": True,
        },
        {
            "email": "comedor.marino@islayconnect.pe",
            "full_name": "Elena Ccahuana Flores",
            "commercial_name": "Comedor Marino Mollendo",
            "legal_name": "Comedor Marino Islay S.R.L.",
            "ruc": "20603456783",
            "category": "Alimentación",
            "description": "Alimentación balanceada para personal operativo y logístico entre Matarani y Mollendo.",
            "district": "Matarani",
            "address": "Av. Panamericana 142, Matarani",
            "products_services": ["Alimentación diaria", "Raciones de obra", "Catering portuario", "Menús ejecutivos"],
            "max_capacity": 80.0,
            "capacity_unit": "raciones/día",
            "reference_price_pen": 15.0,
            "experience_years": 3.0,
            "certifications": ["Carnet de sanidad vigente", "Certificación BPM vigente"],
            "declared_documents": {
                "Carnet de sanidad vigente": True,
                "Certificación BPM vigente": True,
                "Póliza SCTR": None,
                "Licencia municipal": True,
            },
            "availability": "available",
            "accepts_collaboration": True,
        },
        {
            "email": "cocina.mejia@islayconnect.pe",
            "full_name": "Marisol Zegarra Torres",
            "commercial_name": "Cocina Tradicional Mejía",
            "legal_name": "Cocina Tradicional Mejía E.I.R.L.",
            "ruc": "20604567894",
            "category": "Alimentación",
            "description": "Servicio de almuerzos y raciones envasadas con insumos frescos del Valle de Tambo y Mejía.",
            "district": "Mejía",
            "address": "Calle Tambo 105, Mejía",
            "products_services": ["Alimentación diaria", "Almuerzos envasados", "Raciones de obra"],
            "max_capacity": 50.0,
            "capacity_unit": "raciones/día",
            "reference_price_pen": 13.8,
            "experience_years": 2.5,
            "certifications": ["Carnet de sanidad vigente", "Certificación BPM vigente"],
            "declared_documents": {
                "Carnet de sanidad vigente": True,
                "Certificación BPM vigente": True,
                "Póliza SCTR": False,
                "Licencia municipal": True,
            },
            "availability": "available",
            "accepts_collaboration": True,
        },
        {
            "email": "catering.express@islayconnect.pe",
            "full_name": "Humberto Salas Vilca",
            "commercial_name": "Catering Express del Sur",
            "legal_name": "Catering Express Mollendo S.A.C.",
            "ruc": "20605678905",
            "category": "Alimentación",
            "description": "Concesionario de alta capacidad para eventos masivos y comedores temporales en Mollendo (certificación BPM en trámite).",
            "district": "Mollendo",
            "address": "Av. Industrial 510, Mollendo",
            "products_services": ["Alimentación diaria", "Raciones masivas", "Comedor temporal"],
            "max_capacity": 350.0,
            "capacity_unit": "raciones/día",
            "reference_price_pen": 13.5,
            "experience_years": 4.5,
            "certifications": ["Carnet de sanidad vigente"],
            "declared_documents": {
                "Carnet de sanidad vigente": True,
                "Certificación BPM vigente": False,  # EXPLICITAMENTE NO CUMPLE -> FILTRO DURO
                "Póliza SCTR": True,
            },
            "availability": "available",
            "accepts_collaboration": True,
        },
        {
            "email": "caleta.restaurante@islayconnect.pe",
            "full_name": "Diego Núñez Polar",
            "commercial_name": "Restaurante La Caleta",
            "legal_name": None,
            "ruc": "10432198761",
            "category": "Alimentación",
            "description": "Restaurante familiar en Mollendo especializado en atención directa individual (no participa en consorcios).",
            "district": "Mollendo",
            "address": "Malecón Ratty 214, Mollendo",
            "products_services": ["Alimentación diaria", "Menús ejecutivos"],
            "max_capacity": 90.0,
            "capacity_unit": "raciones/día",
            "reference_price_pen": 16.0,
            "experience_years": 5.0,
            "certifications": ["Carnet de sanidad vigente", "Certificación BPM vigente"],
            "declared_documents": {
                "Carnet de sanidad vigente": True,
                "Certificación BPM vigente": True,
            },
            "availability": "available",
            "accepts_collaboration": False,  # Demuestra respeto a opt-in colaborativo
        },
        # --- OTROS RUBROS LOCALES DE MOLLENDO E ISLAY ---
        {
            "email": "islay.tour@islayconnect.pe",
            "full_name": "Fernando Condori Apaza",
            "commercial_name": "Transportes Islay Tour E.I.R.L.",
            "legal_name": "Transportes Islay Tour E.I.R.L.",
            "ruc": "20606789016",
            "category": "Transporte",
            "description": "Traslado corporativo de personal técnico y administrativo entre Matarani, Mollendo y Cocachacra.",
            "district": "Matarani",
            "address": "Jr. Comercio 88, Matarani",
            "products_services": ["Transporte de personal", "Minivan corporativa", "Rutas Mollendo-Matarani"],
            "max_capacity": 35.0,
            "capacity_unit": "pasajeros/día",
            "reference_price_pen": 18.0,
            "experience_years": 6.0,
            "certifications": ["SOAT vigente", "Revisión técnica MTC", "Póliza SCTR"],
            "declared_documents": {
                "SOAT vigente": True,
                "Revisión técnica MTC": True,
                "Póliza SCTR": True,
            },
            "availability": "available",
            "accepts_collaboration": True,
        },
        {
            "email": "hotel.costasur@islayconnect.pe",
            "full_name": "Lucía Arenas Málaga",
            "commercial_name": "Hotel Costa Sur Mollendo",
            "legal_name": "Hospedaje Costa Sur S.A.C.",
            "ruc": "20607890127",
            "category": "Hospedaje",
            "description": "Habitaciones corporativas cerca del malecón de Mollendo para ingenieros y supervisores de obra.",
            "district": "Mollendo",
            "address": "Calle Comercio 312, Mollendo",
            "products_services": ["Hospedaje corporativo", "Habitaciones individuales", "Alojamiento mensual"],
            "max_capacity": 28.0,
            "capacity_unit": "habitaciones/noche",
            "reference_price_pen": 95.0,
            "experience_years": 7.0,
            "certifications": ["Certificado ITSE Defensa Civil", "Licencia municipal"],
            "declared_documents": {
                "Certificado ITSE Defensa Civil": True,
                "Licencia municipal": True,
            },
            "availability": "available",
            "accepts_collaboration": True,
        },
        {
            "email": "hostal.miramar@islayconnect.pe",
            "full_name": "César Cornejo Béjar",
            "commercial_name": "Hostal Miramar Playa",
            "legal_name": None,
            "ruc": "10298765432",
            "category": "Hospedaje",
            "description": "Alojamiento ejecutivo tranquilo en zona residencial de Mollendo con estacionamiento para camionetas.",
            "district": "Mollendo",
            "address": "Av. Alfonso Ugarte 195, Mollendo",
            "products_services": ["Hospedaje corporativo", "Alojamiento técnico"],
            "max_capacity": 18.0,
            "capacity_unit": "habitaciones/noche",
            "reference_price_pen": 80.0,
            "experience_years": 4.0,
            "certifications": ["Certificado ITSE Defensa Civil", "Licencia municipal"],
            "declared_documents": {
                "Certificado ITSE Defensa Civil": True,
                "Licencia municipal": True,
            },
            "availability": "available",
            "accepts_collaboration": True,
        },
        {
            "email": "electro.mollendo@islayconnect.pe",
            "full_name": "Marco Antonio Quispe Nina",
            "commercial_name": "ElectroMecánica Puerto Mollendo",
            "legal_name": "ElectroMecánica Puerto Mollendo S.A.C.",
            "ruc": "20608901238",
            "category": "Mantenimiento",
            "description": "Mantenimiento eléctrico industrial, rebobinado de motores y tableros de fuerza en la provincia de Islay.",
            "district": "Mollendo",
            "address": "Parque Industrial Lote 14, Mollendo",
            "products_services": ["Mantenimiento eléctrico", "Tableros industriales", "Soldadura estructural"],
            "max_capacity": 3.0,
            "capacity_unit": "cuadrillas/día",
            "reference_price_pen": 680.0,
            "experience_years": 5.0,
            "certifications": ["Póliza SCTR"],
            "declared_documents": {
                "Póliza SCTR": True,
                "Certificación ISO 45001": False,  # Bloqueo regulatorio real
            },
            "availability": "available",
            "accepts_collaboration": True,
        },
        {
            "email": "taller.tambo@islayconnect.pe",
            "full_name": "Wilfredo Ramos Ticona",
            "commercial_name": "Servicios Técnicos Valle de Tambo",
            "legal_name": "Servicios Técnicos Tambo E.I.R.L.",
            "ruc": "20609012349",
            "category": "Mantenimiento",
            "description": "Mantenimiento preventivo de bombas, generadores y estructuras metálicas en Cocachacra y Mollendo.",
            "district": "Cocachacra",
            "address": "Av. Libertad 240, Cocachacra",
            "products_services": ["Mantenimiento eléctrico", "Mantenimiento mecánico", "Generadores"],
            "max_capacity": 2.0,
            "capacity_unit": "cuadrillas/día",
            "reference_price_pen": 620.0,
            "experience_years": 3.5,
            "certifications": ["Póliza SCTR"],
            "declared_documents": {
                "Póliza SCTR": True,
                "Certificación ISO 45001": False,
            },
            "availability": "available",
            "accepts_collaboration": True,
        },
        {
            "email": "limpieza.pacifico@islayconnect.pe",
            "full_name": "Sonia Paredes Lazo",
            "commercial_name": "EcoLimpio Pacífico Islay",
            "legal_name": "EcoLimpio Pacífico S.A.C.",
            "ruc": "20601122334",
            "category": "Limpieza",
            "description": "Limpieza industrial de oficinas, campamentos de obra y saneamiento básico en Mollendo y Matarani.",
            "district": "Mollendo",
            "address": "Calle Blondell 128, Mollendo",
            "products_services": ["Limpieza industrial", "Saneamiento de oficinas", "Mantenimiento de campamentos"],
            "max_capacity": 12.0,
            "capacity_unit": "operarios/día",
            "reference_price_pen": 130.0,
            "experience_years": 4.0,
            "certifications": ["Póliza SCTR", "Registro EPS saneamiento"],
            "declared_documents": {
                "Póliza SCTR": True,
                "Registro EPS saneamiento": True,
            },
            "availability": "available",
            "accepts_collaboration": True,
        },
        {
            "email": "logistica.matarani@islayconnect.pe",
            "full_name": "Arturo Velásquez Pinto",
            "commercial_name": "Carga & Almacén Matarani S.R.L.",
            "legal_name": "Carga y Almacén Matarani S.R.L.",
            "ruc": "20602233445",
            "category": "Logística",
            "description": "Transporte de carga local, consolidación de contenedores y patio de almacenamiento en Matarani.",
            "district": "Matarani",
            "address": "Zona Logística Km 4, Matarani",
            "products_services": ["Carga pesada", "Almacén temporal", "Estiba y desestiba"],
            "max_capacity": 220.0,
            "capacity_unit": "toneladas/mes",
            "reference_price_pen": 85.0,
            "experience_years": 5.5,
            "certifications": ["Habilitación MTC Carga", "Póliza SCTR"],
            "declared_documents": {
                "Habilitación MTC Carga": True,
                "Póliza SCTR": True,
            },
            "availability": "available",
            "accepts_collaboration": True,
        },
        {
            "email": "transportes.bombon@islayconnect.pe",
            "full_name": "Julio César Carpio Soto",
            "commercial_name": "Logística Punta de Bombón",
            "legal_name": "Logística Bombón E.I.R.L.",
            "ruc": "20603344556",
            "category": "Logística",
            "description": "Distribución de carga general y materiales de construcción entre Punta de Bombón, Mollendo y Matarani.",
            "district": "Punta de Bombón",
            "address": "Av. Principal 310, Punta de Bombón",
            "products_services": ["Carga pesada", "Flete local", "Almacén temporal"],
            "max_capacity": 120.0,
            "capacity_unit": "toneladas/mes",
            "reference_price_pen": 78.0,
            "experience_years": 3.0,
            "certifications": ["Habilitación MTC Carga", "Póliza SCTR"],
            "declared_documents": {
                "Habilitación MTC Carga": True,
                "Póliza SCTR": True,
            },
            "availability": "available",
            "accepts_collaboration": True,
        },
        {
            "email": "obras.islay@islayconnect.pe",
            "full_name": "Arq. Daniel Gutiérrez Loaiza",
            "commercial_name": "Contratistas Civiles Islay",
            "legal_name": "Contratistas Civiles Islay S.A.C.",
            "ruc": "20604455667",
            "category": "Construcción",
            "description": "Obras menores de albañilería, cercos perimétricos y acabados industriales en Mollendo e Islay.",
            "district": "Mollendo",
            "address": "Av. Panamericana Sur 620, Mollendo",
            "products_services": ["Obras menores", "Cercos perimétricos", "Albañilería industrial"],
            "max_capacity": 15.0,
            "capacity_unit": "operarios/día",
            "reference_price_pen": 185.0,
            "experience_years": 6.0,
            "certifications": ["Póliza SCTR", "Plan de Seguridad SST"],
            "declared_documents": {
                "Póliza SCTR": True,
                "Plan de Seguridad SST": True,
            },
            "availability": "available",
            "accepts_collaboration": True,
        },
    ]

    suppliers: dict[str, SupplierProfile] = {}
    for spec in suppliers_spec:
        user = User(
            email=spec["email"],
            password_hash=pw_hash,
            role="supplier",
            full_name=spec["full_name"],
            is_demo=True,
        )
        db.add(user)
        db.flush()
        supplier = SupplierProfile(
            user_id=user.id,
            commercial_name=spec["commercial_name"],
            legal_name=spec["legal_name"],
            ruc=spec["ruc"],
            category=spec["category"],
            description=spec["description"],
            district=spec["district"],
            province="Islay",
            region="Arequipa",
            address=spec["address"],
            products_services=spec["products_services"],
            max_capacity=spec["max_capacity"],
            capacity_unit=spec["capacity_unit"],
            reference_price_pen=spec["reference_price_pen"],
            experience_years=spec["experience_years"],
            certifications=spec["certifications"],
            declared_documents=spec["declared_documents"],
            availability=spec["availability"],
            accepts_collaboration=spec["accepts_collaboration"],
            verification_status="declared",
            is_demo=True,
        )
        db.add(supplier)
        db.flush()
        suppliers[spec["email"]] = supplier

    # 3. Ocho solicitudes comerciales demostrativas (cubriendo todos los escenarios exigidos)
    c_constructora = companies["empresa.demo@islayconnect.pe"]
    c_logistica = companies["logistica.demo@islayconnect.pe"]
    c_industrial = companies["industrial.demo@islayconnect.pe"]

    demands_spec = [
        # 1. ESCENARIO PRINCIPAL DEMO (300 raciones diarias -> 120 + 100 + 80)
        {
            "company_id": c_constructora.id,
            "title": HERO_DEMAND_TITLE,
            "category": "Alimentación",
            "description": "Suministro diario de 300 raciones balanceadas (almuerzo) para personal técnico y operativo en obra civil en Mollendo, con entrega puntual y estándar sanitario vigente.",
            "required_quantity": 300.0,
            "unit": "raciones/día",
            "district": "Mollendo",
            "reference_budget_pen": 4500.0,
            "service_date_or_period": "Enero – Junio 2027 (6 meses)",
            "payment_terms_days": 15,
            "offers_advance_payment": True,
            "mandatory_requirements": ["Carnet de sanidad vigente", "Certificación BPM vigente"],
            "optional_requirements": ["Póliza SCTR"],
            "status": "En evaluación",
        },
        # 2. CASO INDIVIDUAL COMPATIBLE (Transporte 25 pasajeros -> Islay Tour tiene 35)
        {
            "company_id": c_logistica.id,
            "title": "Transporte diario de personal técnico — Corredor Matarani",
            "category": "Transporte",
            "description": "Servicio de traslado diario ida y vuelta de 25 técnicos entre Mollendo y zona logística de Matarani.",
            "required_quantity": 25.0,
            "unit": "pasajeros/día",
            "district": "Matarani",
            "reference_budget_pen": 520.0,
            "service_date_or_period": "Febrero – Agosto 2027",
            "payment_terms_days": 30,
            "offers_advance_payment": False,
            "mandatory_requirements": ["SOAT vigente", "Revisión técnica MTC"],
            "optional_requirements": ["Póliza SCTR"],
            "status": "Publicada",
        },
        # 3. CASO BLOQUEADO POR CERTIFICACIÓN OBLIGATORIA (ISO 45001)
        {
            "company_id": c_industrial.id,
            "title": "Mantenimiento eléctrico industrial con estándar ISO 45001",
            "category": "Mantenimiento",
            "description": "Mantenimiento preventivo y correctivo de tableros de media tensión en planta de Mollendo. Exige certificación ISO 45001 vigente sin excepción.",
            "required_quantity": 3.0,
            "unit": "cuadrillas/día",
            "district": "Mollendo",
            "reference_budget_pen": 2400.0,
            "service_date_or_period": "Marzo – Mayo 2027",
            "payment_terms_days": 30,
            "offers_advance_payment": True,
            "mandatory_requirements": ["Certificación ISO 45001", "Póliza SCTR"],
            "optional_requirements": [],
            "status": "En evaluación",
        },
        # 4. CASO SIN COBERTURA SUFICIENTE (BRECHA DE CAPACIDAD: pide 600, oferta total = 340)
        {
            "company_id": c_logistica.id,
            "title": "Almacenamiento y movimiento de carga pesada — Matarani",
            "category": "Logística",
            "description": "Consolidación y movimiento mensual de 600 toneladas de insumos estructurales en corredor Matarani–Mollendo.",
            "required_quantity": 600.0,
            "unit": "toneladas/mes",
            "district": "Matarani",
            "reference_budget_pen": 54000.0,
            "service_date_or_period": "Trimestre II 2027",
            "payment_terms_days": 30,
            "offers_advance_payment": False,
            "mandatory_requirements": ["Habilitación MTC Carga", "Póliza SCTR"],
            "optional_requirements": [],
            "status": "Publicada",
        },
        # 5. CASO COLABORATIVO HOSPEDAJE (40 habitaciones -> 28 + 18 = 46)
        {
            "company_id": c_constructora.id,
            "title": "Hospedaje corporativo para equipo de supervisión — Mollendo",
            "category": "Hospedaje",
            "description": "Alojamiento mensual para 40 ingenieros y supervisores desplazados a Mollendo durante fase de estudios técnicos.",
            "required_quantity": 40.0,
            "unit": "habitaciones/noche",
            "district": "Mollendo",
            "reference_budget_pen": 3600.0,
            "service_date_or_period": "Abril – Julio 2027",
            "payment_terms_days": 15,
            "offers_advance_payment": True,
            "mandatory_requirements": ["Certificado ITSE Defensa Civil", "Licencia municipal"],
            "optional_requirements": [],
            "status": "En negociación",
        },
        # 6. CASO INDIVIDUAL LIMPIEZA INDUSTRIAL
        {
            "company_id": c_industrial.id,
            "title": "Limpieza industrial y saneamiento de campamento técnico",
            "category": "Limpieza",
            "description": "Servicio diario de limpieza de oficinas administrativas, vestuarios y comedor de obra en Mollendo.",
            "required_quantity": 8.0,
            "unit": "operarios/día",
            "district": "Mollendo",
            "reference_budget_pen": 1100.0,
            "service_date_or_period": "Enero – Diciembre 2027",
            "payment_terms_days": 15,
            "offers_advance_payment": False,
            "mandatory_requirements": ["Póliza SCTR"],
            "optional_requirements": ["Registro EPS saneamiento"],
            "status": "Cerrada",
        },
        # 7. CASO INDIVIDUAL CONSTRUCCIÓN MENOR
        {
            "company_id": c_constructora.id,
            "title": "Cerco perimétrico y acondicionamiento de patio de obra",
            "category": "Construcción",
            "description": "Ejecución de cerco perimétrico temporal y losa de maniobras con cuadrilla local en Mollendo.",
            "required_quantity": 10.0,
            "unit": "operarios/día",
            "district": "Mollendo",
            "reference_budget_pen": 2100.0,
            "service_date_or_period": "Febrero – Marzo 2027",
            "payment_terms_days": 15,
            "offers_advance_payment": True,
            "mandatory_requirements": ["Póliza SCTR", "Plan de Seguridad SST"],
            "optional_requirements": [],
            "status": "Publicada",
        },
        # 8. CASO INDIVIDUAL ALIMENTACIÓN MEDIANA (60 raciones en Matarani)
        {
            "company_id": c_logistica.id,
            "title": "Almuerzos técnicos para turno operativo — Matarani",
            "category": "Alimentación",
            "description": "Provisión de 60 almuerzos diarios en zona operativa de Matarani con entrega al mediodía.",
            "required_quantity": 60.0,
            "unit": "raciones/día",
            "district": "Matarani",
            "reference_budget_pen": 960.0,
            "service_date_or_period": "Enero – Abril 2027",
            "payment_terms_days": 30,
            "offers_advance_payment": False,
            "mandatory_requirements": ["Carnet de sanidad vigente", "Certificación BPM vigente"],
            "optional_requirements": [],
            "status": "Publicada",
        },
    ]

    created_demands: list[Demand] = []
    for dspec in demands_spec:
        demand = Demand(
            company_id=dspec["company_id"],
            title=dspec["title"],
            category=dspec["category"],
            description=dspec["description"],
            required_quantity=dspec["required_quantity"],
            unit=dspec["unit"],
            district=dspec["district"],
            province="Islay",
            region="Arequipa",
            reference_budget_pen=dspec["reference_budget_pen"],
            service_date_or_period=dspec["service_date_or_period"],
            payment_terms_days=dspec["payment_terms_days"],
            offers_advance_payment=dspec["offers_advance_payment"],
            mandatory_requirements=dspec["mandatory_requirements"],
            optional_requirements=dspec["optional_requirements"],
            status=dspec["status"],
            is_demo=True,
        )
        db.add(demand)
        db.flush()
        created_demands.append(demand)

    # 4. Solicitudes de contacto iniciales demostrativas (Módulo I vivo desde el primer segundo)
    hero_demand = created_demands[0]
    transport_demand = created_demands[1]
    hospedaje_demand = created_demands[4]
    now_iso = datetime.now(timezone.utc).isoformat()

    initial_contacts = [
        ContactRequest(
            demand_id=hospedaje_demand.id,
            company_id=c_constructora.id,
            supplier_id=suppliers["hotel.costasur@islayconnect.pe"].id,
            request_type="collaborative",
            collaboration_group_code="CONS-HOSP-01",
            assigned_quantity=28.0,
            unit="habitaciones/noche",
            message="Propuesta de articulación colaborativa para cubrir 40 habitaciones en Mollendo (cuota asignada: 28 habitaciones).",
            proposed_price_pen=92.0,
            status="Aceptada",
            messages=[
                {
                    "sender_role": "company",
                    "sender_name": c_constructora.organization_name,
                    "text": "Hola, buscamos cubrir 40 habitaciones en Mollendo en modalidad colaborativa con pago a 15 días. ¿Confirmas disponibilidad de 28 habitaciones?",
                    "timestamp": now_iso,
                },
                {
                    "sender_role": "supplier",
                    "sender_name": "Hotel Costa Sur Mollendo",
                    "text": "Confirmamos nuestra cuota de 28 habitaciones corporativas con facturación y pago a 15 días.",
                    "timestamp": now_iso,
                },
            ],
            is_demo=True,
        ),
        ContactRequest(
            demand_id=hospedaje_demand.id,
            company_id=c_constructora.id,
            supplier_id=suppliers["hostal.miramar@islayconnect.pe"].id,
            request_type="collaborative",
            collaboration_group_code="CONS-HOSP-01",
            assigned_quantity=12.0,
            unit="habitaciones/noche",
            message="Propuesta de articulación colaborativa para complementar 12 habitaciones en Mollendo junto a Hotel Costa Sur.",
            proposed_price_pen=80.0,
            status="Pendiente",
            messages=[
                {
                    "sender_role": "company",
                    "sender_name": c_constructora.organization_name,
                    "text": "Enviamos solicitud para cubrir las 12 habitaciones complementarias del consorcio de hospedaje en Mollendo.",
                    "timestamp": now_iso,
                }
            ],
            is_demo=True,
        ),
        ContactRequest(
            demand_id=transport_demand.id,
            company_id=c_logistica.id,
            supplier_id=suppliers["islay.tour@islayconnect.pe"].id,
            request_type="individual",
            collaboration_group_code=None,
            assigned_quantity=25.0,
            unit="pasajeros/día",
            message="Solicitamos cotización formal para traslado diario de 25 técnicos entre Mollendo y Matarani.",
            proposed_price_pen=18.0,
            status="En negociación",
            messages=[
                {
                    "sender_role": "company",
                    "sender_name": c_logistica.organization_name,
                    "text": "Nos interesa su perfil para el traslado de 25 técnicos diarios. ¿Pueden confirmar horarios de salida 6:00 a.m.?",
                    "timestamp": now_iso,
                }
            ],
            is_demo=True,
        ),
    ]
    for contact in initial_contacts:
        db.add(contact)

    db.commit()
    return {
        "suppliers": len(suppliers),
        "companies": len(companies),
        "demands": len(created_demands),
        "hero_demand_id": hero_demand.id,
    }
