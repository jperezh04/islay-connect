import React, { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  CheckCircle2,
  GitMerge,
  HelpCircle,
  Sparkles,
  XCircle,
} from "lucide-react";
import { AppShell } from "@/layouts/AppShell";
import { api, ApiError } from "@/services/api";
import type { Demand, GapDiagnosis, SupplierProfile } from "@/types";

export const GapDiagnosisPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const [demands, setDemands] = useState<Demand[]>([]);
  const [suppliers, setSuppliers] = useState<SupplierProfile[]>([]);
  const [demandId, setDemandId] = useState<number>(Number(searchParams.get("demandId")) || 1);
  const [supplierId, setSupplierId] = useState<number>(Number(searchParams.get("supplierId")) || 1);
  const [diagnosis, setDiagnosis] = useState<GapDiagnosis | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadMeta = useCallback(async () => {
    try {
      const [dList, sList] = await Promise.all([api.listDemands(), api.listSuppliers()]);
      setDemands(dList);
      setSuppliers(sList);
      if (!searchParams.get("demandId") && dList[0]) setDemandId(dList[0].id);
      if (!searchParams.get("supplierId") && sList[0]) {
        const pb = sList.find((s) => s.commercial_name.includes("Puerto Bravo")) || sList[0];
        setSupplierId(pb.id);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Error cargando catálogos.");
    }
  }, [searchParams]);

  const loadDiagnosis = useCallback(async () => {
    if (!demandId || !supplierId) return;
    setLoading(true);
    setError(null);
    try {
      const res = await api.getGapDiagnosis(demandId, supplierId);
      setDiagnosis(res);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Error calculando el diagnóstico de brechas.");
    } finally {
      setLoading(false);
    }
  }, [demandId, supplierId]);

  useEffect(() => {
    void loadMeta();
  }, [loadMeta]);

  useEffect(() => {
    void loadDiagnosis();
  }, [loadDiagnosis]);

  const handleSelectDemand = (nextId: number) => {
    setDemandId(nextId);
    setSearchParams({ demandId: String(nextId), supplierId: String(supplierId) });
  };

  const handleSelectSupplier = (nextId: number) => {
    setSupplierId(nextId);
    setSearchParams({ demandId: String(demandId), supplierId: String(nextId) });
  };

  return (
    <AppShell
      title="Diagnóstico de Brechas y Plan de Preparación"
      subtitle="Distingue estrictamente entre requisitos cumplidos, no cumplidos e información desconocida (nunca asume incumplimiento por dato faltante)."
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Seleccionar proveedor"
            value={supplierId}
            onChange={(e) => handleSelectSupplier(Number(e.target.value))}
            className="rounded-md border border-outline bg-surface-card px-3 py-2 text-xs font-semibold text-primary max-w-[230px]"
          >
            {suppliers.map((s) => (
              <option key={s.id} value={s.id}>
                {s.commercial_name} ({s.category})
              </option>
            ))}
          </select>
          <select
            aria-label="Seleccionar demanda"
            value={demandId}
            onChange={(e) => handleSelectDemand(Number(e.target.value))}
            className="rounded-md border border-outline bg-surface-card px-3 py-2 text-xs font-semibold text-primary max-w-[250px]"
          >
            {demands.map((d) => (
              <option key={d.id} value={d.id}>
                #{d.id} · {d.title}
              </option>
            ))}
          </select>
        </div>
      }
    >
      {loading && <div className="h-72 bg-surface-card border border-outline rounded-xl animate-pulse" />}

      {!loading && error && (
        <div className="bg-error-container border border-error/30 text-error p-4 rounded-xl flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button type="button" onClick={loadDiagnosis} className="text-xs font-semibold underline">
            Reintentar
          </button>
        </div>
      )}

      {!loading && diagnosis && (
        <div className="flex flex-col gap-6">
          {/* Contadores semánticos de 3 estados */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-secondary-container/70 border border-secondary/30 rounded-xl p-4 flex items-center justify-between">
              <div>
                <p className="font-mono text-xs text-on-secondary-container">CUMPLIDOS</p>
                <p className="font-mono text-3xl font-bold text-on-secondary-container tabular-nums">
                  {diagnosis.passed_count}
                </p>
              </div>
              <CheckCircle2 className="w-8 h-8 text-secondary" />
            </div>
            <div className="bg-error-container border border-error/25 rounded-xl p-4 flex items-center justify-between">
              <div>
                <p className="font-mono text-xs text-error">NO CUMPLIDOS / BRECHAS</p>
                <p className="font-mono text-3xl font-bold text-error tabular-nums">
                  {diagnosis.failed_count}
                </p>
              </div>
              <XCircle className="w-8 h-8 text-error" />
            </div>
            <div className="bg-surface-subtle border border-outline-strong rounded-xl p-4 flex items-center justify-between">
              <div>
                <p className="font-mono text-xs text-on-surface-variant">INFORMACIÓN DESCONOCIDA</p>
                <p className="font-mono text-3xl font-bold text-primary tabular-nums">
                  {diagnosis.unknown_count}
                </p>
                <p className="text-[11px] text-on-surface-muted">No se asume incumplimiento</p>
              </div>
              <HelpCircle className="w-8 h-8 text-on-surface-variant" />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Matriz requisito por requisito */}
            <div className="lg:col-span-8 bg-surface-card border border-outline rounded-xl overflow-hidden">
              <div className="px-5 py-4 border-b border-outline flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="font-headline text-base font-bold text-primary">
                    {diagnosis.supplier_name} frente a &ldquo;{diagnosis.demand_title}&rdquo;
                  </h2>
                  <p className="text-xs text-on-surface-variant mt-0.5">{diagnosis.summary_message}</p>
                </div>
              </div>

              <div className="divide-y divide-outline">
                {diagnosis.items.map((item) => (
                  <div
                    key={item.criterion}
                    className="px-5 py-3.5 flex flex-wrap items-start justify-between gap-3"
                  >
                    <div className="flex items-start gap-2.5 max-w-xl">
                      {item.status === "passed" && (
                        <CheckCircle2 className="w-4 h-4 text-secondary shrink-0 mt-0.5" />
                      )}
                      {item.status === "failed" && (
                        <XCircle className="w-4 h-4 text-error shrink-0 mt-0.5" />
                      )}
                      {item.status === "unknown" && (
                        <HelpCircle className="w-4 h-4 text-on-surface-variant shrink-0 mt-0.5" />
                      )}
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-sm font-semibold text-primary">{item.criterion}</span>
                          {item.is_mandatory && (
                            <span className="bg-primary text-white px-1.5 py-0.5 rounded text-[10px] font-semibold">
                              Obligatorio
                            </span>
                          )}
                        </div>
                        <p className="text-xs text-on-surface-variant mt-0.5">{item.detail}</p>
                      </div>
                    </div>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-xs font-semibold shrink-0 ${
                        item.status === "passed"
                          ? "bg-secondary-container text-on-secondary-container"
                          : item.status === "failed"
                          ? "bg-error-container text-error"
                          : "bg-surface-subtle text-on-surface-variant border border-outline"
                      }`}
                    >
                      {item.status === "passed"
                        ? "Cumplido"
                        : item.status === "failed"
                        ? "No cumplido"
                        : "Info. desconocida"}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Plan de Acción Recomendado */}
            <div className="lg:col-span-4 flex flex-col gap-4">
              <div className="bg-surface-card border border-outline rounded-xl p-5 flex flex-col gap-3">
                <h3 className="font-headline text-base font-bold text-primary">
                  Acciones Recomendadas
                </h3>
                {diagnosis.recommended_actions.length === 0 ? (
                  <p className="text-sm text-secondary font-medium">
                    ¡Perfil totalmente alineado con esta oportunidad! Puedes participar directamente.
                  </p>
                ) : (
                  <ul className="flex flex-col gap-2.5 text-xs text-on-surface-variant">
                    {diagnosis.recommended_actions.map((act) => (
                      <li
                        key={act}
                        className="bg-surface border border-outline rounded-lg p-3 leading-relaxed"
                      >
                        {act}
                      </li>
                    ))}
                  </ul>
                )}

                <div className="pt-2 flex flex-col gap-2">
                  {diagnosis.can_collaborate && (
                    <Link
                      to={`/demands/${diagnosis.demand_id}/matching`}
                      className="w-full inline-flex items-center justify-center gap-1.5 bg-primary text-white hover:bg-primary-hover px-4 py-2 rounded-md text-xs font-semibold"
                    >
                      <GitMerge className="w-3.5 h-3.5 text-accent" />
                      Explorar agrupación colaborativa
                    </Link>
                  )}
                  <Link
                    to="/supplier"
                    className="w-full text-center bg-surface border border-outline hover:border-primary px-4 py-2 rounded-md text-xs font-semibold text-primary"
                  >
                    Actualizar datos en Panel del Proveedor
                  </Link>
                </div>
              </div>

              <div className="bg-surface border border-dashed border-terracotta rounded-xl p-4 flex flex-col gap-1.5">
                <div className="flex items-center gap-1.5 text-on-terracotta-container">
                  <Sparkles className="w-4 h-4" />
                  <span className="font-mono text-[11px] font-semibold">TRABAJO FUTURO · FASE 2</span>
                </div>
                <p className="text-xs font-bold text-primary">
                  Homologación cofinanciada con aliados locales
                </p>
                <p className="text-xs text-on-surface-variant">
                  Articulación con Cámara de Comercio de Mollendo, Municipalidad de Islay y ProInnóvate
                  para cerrar brechas de BPM, SCTR e ISO sin que la MYPE pague a ciegas.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
};
