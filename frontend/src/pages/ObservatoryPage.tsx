import React, { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  Anchor,
  BarChart3,
  Info,
  Sparkles,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { AppShell } from "@/layouts/AppShell";
import { CastilloCorioScene } from "@/components/illustrations/CastilloCorioScene";
import { api, ApiError } from "@/services/api";
import type { Catalogs, ObservatorySummary } from "@/types";

const DISTRICT_COLORS = ["#C85A32", "#0B2545", "#0F5C58", "#06B6D4", "#475569", "#8C3618"];

export const ObservatoryPage: React.FC = () => {
  const [summary, setSummary] = useState<ObservatorySummary | null>(null);
  const [catalogs, setCatalogs] = useState<Catalogs | null>(null);
  const [district, setDistrict] = useState<string>("");
  const [category, setCategory] = useState<string>("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [cat, sum] = await Promise.all([
        api.getCatalogs(),
        api.getObservatorySummary({
          district: district || undefined,
          category: category || undefined,
        }),
      ]);
      setCatalogs(cat);
      setSummary(sum);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "No se pudo cargar el Observatorio.");
    } finally {
      setLoading(false);
    }
  }, [district, category]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  return (
    <AppShell
      title="Observatorio Económico Territorial — Mollendo e Islay"
      subtitle="Indicadores calculados en vivo sobre los registros de la plataforma · 17°01'S 72°00'W"
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filtrar por distrito"
            value={district}
            onChange={(e) => setDistrict(e.target.value)}
            className="rounded-md border border-outline bg-surface-card px-3 py-2 text-xs font-semibold text-primary"
          >
            <option value="">Todos los distritos</option>
            {(catalogs?.districts || []).map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
          <select
            aria-label="Filtrar por categoría"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="rounded-md border border-outline bg-surface-card px-3 py-2 text-xs font-semibold text-primary"
          >
            <option value="">Todas las categorías</option>
            {(catalogs?.categories || []).map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      }
    >
      {/* Banner obligatorio de transparencia */}
      <div className="mb-5 bg-warning-container border border-warning/40 text-on-warning-container rounded-xl px-4 py-3 flex items-start gap-2.5 text-xs sm:text-sm">
        <Info className="w-4 h-4 shrink-0 mt-0.5" />
        <span>
          {summary?.disclaimer ||
            "Indicadores calculados exclusivamente a partir de registros cargados en esta plataforma (incluye datos demostrativos del MVP). No representan estadísticas oficiales de toda Mollendo."}
        </span>
      </div>

      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 animate-pulse">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-surface-card border border-outline rounded-xl" />
          ))}
        </div>
      )}

      {!loading && error && (
        <div className="bg-error-container border border-error/30 text-error p-4 rounded-xl flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button type="button" onClick={loadData} className="text-xs font-semibold underline">
            Reintentar
          </button>
        </div>
      )}

      {!loading && summary && (
        <div className="flex flex-col gap-6">
          {/* 4 KPIs Principales */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-surface-card border border-outline rounded-xl p-4">
              <p className="font-mono text-[11px] text-on-surface-muted">PROVEEDORES REGISTRADOS</p>
              <p className="font-mono text-3xl font-bold text-primary tabular-nums mt-1">
                {summary.total_suppliers}
              </p>
              <p className="text-xs text-secondary mt-1 font-medium">
                {summary.suppliers_accepting_collaboration_pct}% acepta colaborar
              </p>
            </div>
            <div className="bg-surface-card border border-outline rounded-xl p-4">
              <p className="font-mono text-[11px] text-on-surface-muted">SOLICITUDES COMERCIALES</p>
              <p className="font-mono text-3xl font-bold text-primary tabular-nums mt-1">
                {summary.total_demands}
              </p>
              <p className="text-xs text-on-surface-variant mt-1">
                {summary.demands_with_active_contacts} con cotizaciones activas
              </p>
            </div>
            <div className="bg-accent-container/60 border border-accent rounded-xl p-4">
              <p className="font-mono text-[11px] text-on-accent-container">CUBIERTAS VÍA COLABORACIÓN</p>
              <p className="font-mono text-3xl font-bold text-on-accent-container tabular-nums mt-1">
                {summary.demands_collaborative_covered}
              </p>
              <p className="text-xs text-on-accent-container mt-1">
                +{summary.demands_individual_covered} cubiertas individualmente
              </p>
            </div>
            <div className="bg-terracotta-container/60 border border-terracotta/50 rounded-xl p-4">
              <p className="font-mono text-[11px] text-on-terracotta-container">DEMANDA NO CUBIERTA / BRECHA</p>
              <p className="font-mono text-3xl font-bold text-on-terracotta-container tabular-nums mt-1">
                {summary.demands_uncovered}
              </p>
              <p className="text-xs text-on-terracotta-container mt-1">
                Oportunidad de cierre de brechas
              </p>
            </div>
          </div>

          {/* Gráficos Recharts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="bg-surface-card border border-outline rounded-xl p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h2 className="font-headline text-base font-bold text-primary flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-terracotta" />
                  Oferta vs. Demanda por Categoría
                </h2>
                <span className="font-mono text-[11px] text-on-surface-muted">n = {summary.total_suppliers} prov.</span>
              </div>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={summary.by_category}
                    layout="vertical"
                    margin={{ top: 5, right: 16, left: 24, bottom: 5 }}
                  >
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E0D8" />
                    <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: "#475569" }} />
                    <YAxis
                      type="category"
                      dataKey="category"
                      width={96}
                      tick={{ fontSize: 11, fill: "#0B2545" }}
                    />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#FFFFFF",
                        borderColor: "#E5E0D8",
                        borderRadius: "8px",
                        fontSize: "12px",
                      }}
                    />
                    <Legend wrapperStyle={{ fontSize: "12px" }} />
                    <Bar dataKey="suppliers" name="Proveedores" fill="#0B2545" radius={[0, 4, 4, 0]} />
                    <Bar dataKey="demands" name="Demandas" fill="#06B6D4" radius={[0, 4, 4, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>

            <section className="bg-surface-card border border-outline rounded-xl p-5 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h2 className="font-headline text-base font-bold text-primary">
                  Distribución Territorial por Distrito (Islay)
                </h2>
                <span className="font-mono text-[11px] text-on-surface-muted">Mollendo destacado</span>
              </div>
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={summary.by_district} margin={{ top: 10, right: 16, left: 0, bottom: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E5E0D8" />
                    <XAxis dataKey="district" tick={{ fontSize: 11, fill: "#0B2545" }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "#475569" }} />
                    <Tooltip
                      contentStyle={{
                        backgroundColor: "#FFFFFF",
                        borderColor: "#E5E0D8",
                        borderRadius: "8px",
                        fontSize: "12px",
                      }}
                    />
                    <Bar dataKey="suppliers" name="Proveedores locales" radius={[6, 6, 0, 0]}>
                      {summary.by_district.map((entry, idx) => (
                        <Cell
                          key={entry.district}
                          fill={entry.district === "Mollendo" ? "#C85A32" : DISTRICT_COLORS[(idx + 1) % DISTRICT_COLORS.length]}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </section>
          </div>

          {/* Brechas de Certificación + Capacidades Registradas */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <section className="bg-surface-card border border-outline rounded-xl p-5 flex flex-col gap-3">
              <h2 className="font-headline text-base font-bold text-primary">
                Brechas de Requisitos Obligatorios más Frecuentes
              </h2>
              {summary.frequent_requirement_gaps.length === 0 ? (
                <p className="text-sm text-on-surface-variant">Sin brechas detectadas para el filtro actual.</p>
              ) : (
                <div className="flex flex-col gap-2">
                  {summary.frequent_requirement_gaps.map((g) => (
                    <div
                      key={g.requirement}
                      className="bg-surface border border-outline rounded-lg px-3.5 py-2.5 flex items-center justify-between text-xs"
                    >
                      <span className="font-semibold text-primary">{g.requirement}</span>
                      <span className="font-mono bg-error-container text-error px-2 py-0.5 rounded font-semibold tabular-nums">
                        {g.affected_evaluations} eval. bloqueadas
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <section className="bg-surface-card border border-outline rounded-xl p-5 flex flex-col gap-3">
              <h2 className="font-headline text-base font-bold text-primary">
                Capacidades Locales Agregadas en Plataforma
              </h2>
              <div className="divide-y divide-outline">
                {summary.registered_capacities.map((cap) => (
                  <div
                    key={`${cap.category}-${cap.unit}`}
                    className="py-2.5 flex items-center justify-between text-xs"
                  >
                    <div>
                      <span className="font-semibold text-primary">{cap.category}</span>
                      <span className="text-on-surface-muted ml-2">({cap.suppliers_count} prov.)</span>
                    </div>
                    <span className="font-mono font-bold text-secondary tabular-nums">
                      {cap.total_capacity} {cap.unit}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          </div>

          {/* Proyección y Trabajo Futuro (con animación interactiva Castillo → Corío) */}
          <section className="flex flex-col gap-4">
            <div className="bg-surface-card border border-dashed border-terracotta rounded-xl p-5 flex flex-col gap-3">
              <div className="flex items-center gap-2 text-on-terracotta-container">
                <Sparkles className="w-4 h-4" />
                <span className="font-mono text-xs font-bold">
                  PROYECCIÓN Y TRABAJO FUTURO DEL OBSERVATORIO (HACIA EL MEGAPUERTO DE CORÍO)
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                <div className="bg-surface border border-outline rounded-lg p-3.5">
                  <p className="font-bold text-primary mb-1">1. Verificación SUNAT + REMYPE</p>
                  <p className="text-on-surface-variant">
                    Integración por niveles con estado Activo/Habido, CIIU, REMYPE y licencias municipales de Islay.
                  </p>
                </div>
                <div className="bg-surface border border-outline rounded-lg p-3.5">
                  <p className="font-bold text-primary mb-1">2. Factoring Ley N.° 29623</p>
                  <p className="text-on-surface-variant">
                    Alianza con plataformas reguladas para adelantar liquidez en 48 h a MYPES formales sin riesgo bancario propio.
                  </p>
                </div>
                <div className="bg-surface border border-outline rounded-lg p-3.5">
                  <p className="font-bold text-primary mb-1 flex items-center gap-1">
                    <Anchor className="w-3.5 h-3.5 text-secondary" />
                    3. Escalamiento Horizonte Corío
                  </p>
                  <p className="text-on-surface-variant">
                    Monitoreo anticipado de brechas locales frente al futuro desarrollo del Megapuerto de Corío (en proyección).
                  </p>
                </div>
              </div>
            </div>
            <CastilloCorioScene />
          </section>
        </div>
      )}
    </AppShell>
  );
};
