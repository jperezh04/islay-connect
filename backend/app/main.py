"""Aplicación principal FastAPI de Islay Connect (Innovathon Mollendo 2026)."""
from __future__ import annotations

from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.config import CORS_ORIGINS
from app.database import Base, SessionLocal, engine
from app.routers import ai_advisor, auth, contacts, demands, matching, observatory, suppliers
from app.seed import seed_demo_data


@asynccontextmanager
async def lifespan(_app: FastAPI):
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        seed_demo_data(db)
    finally:
        db.close()
    yield


app = FastAPI(
    title="Islay Connect API",
    description=(
        "API REST de articulación comercial territorial para Mollendo y la provincia de Islay "
        "(Arequipa, Perú). Incluye Matching Individual Explicable, Matching Colaborativo "
        "algorítmico, Diagnóstico de Brechas y Observatorio Económico Territorial."
    ),
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=CORS_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(suppliers.router)
app.include_router(demands.router)
app.include_router(matching.router)
app.include_router(ai_advisor.router)
app.include_router(contacts.router)
app.include_router(observatory.router)


@app.get("/api/v1/health", tags=["Salud"])
def health_check() -> dict[str, str]:
    return {
        "status": "ok",
        "service": "Islay Connect API",
        "territory": "Mollendo, Islay, Arequipa, Perú",
    }
