import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  CheckCircle2,
  GitMerge,
  Plus,
  ShieldCheck,
} from "lucide-react";
import { AppShell } from "@/layouts/AppShell";
import { useAuth } from "@/hooks/useAuth";
import { api, ApiError } from "@/services/api";
import type { Catalogs, CompanyProfile, Demand } from "@/types";
import { demandStatusStyle, formatSoles } from "@/utils/format";

export const CompanyDashboardPage: React.FC = () => {
  const { user, demoLogin } = useAuth();
  const navigate = useNavigate();
  const [company, setCompany] = useState<CompanyProfile | null>(null);
  const [demands, setDemands] = useState<Demand[]>([]);
  const [catalogs, setCatalogs] = useState<Catalogs | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Estado del formulario de nueva demanda
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState("Alimentación");
  const [description, setDescription] = useState("");
  const [requiredQuantity, setRequiredQuantity] = useState(300);
  const [unit, setUnit] = useState("raciones/día");
  const [district, setDistrict] = useState("Mollendo");
  const [budget, setBudget] = useState(4500);
  const [period, setPeriod] = useState("Enero – Junio 2027");
  const [paymentDays, setPaymentDays] = useState(15);
  const [offersAdvance, setOffersAdvance] = useState(true);
  const [mandatoryReqs, setMandatoryReqs] = useState<string[]>([
    "Carnet de sanidad vigente",
    "Certificación BPM vigente",
  ]);
  const [optionalReqs, setOptionalReqs] = useState<string[]>(["Póliza SCTR"]);
  const [status, setStatus] = useState("Publicada");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const cat = await api.getCatalogs();
      setCatalogs(cat);
      if (!user || user.role !== "company") {
        await demoLogin("company");
      }
      const [myComp, allDemands] = await Promise.all([api.getMyCompany(), api.listDemands()]);
      setCompany(myComp);
      setDemands(allDemands);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Error cargando el panel empresarial.");
    } finally {
      setLoading(false);
    }
  }, [user, demoLogin]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const toggleReq = (req: string, target: "mandatory" | "optional") => {
    if (target === "mandatory") {
      setMandatoryReqs((prev) =>
        prev.includes(req) ? prev.filter((r) => r !== req) : [...prev, req]
      );
      setOptionalReqs((prev) => prev.filter((r) => r !== req));
    } else {
      setOptionalReqs((prev) =>
        prev.includes(req) ? prev.filter((r) => r !== req) : [...prev, req]
      );
      setMandatoryReqs((prev) => prev.filter((r) => r !== req));
    }
  };

  const handleCreateDemand = async (e: React.FormEvent, goMatching: boolean) => {
    e.preventDefault();
    setCreating(true);
    setError(null);
    setSuccessMsg(null);
    try {
      const created = await api.createDemand({
        title,
        category,
        description,
        required_quantity: Number(requiredQuantity),
        unit,
        district,
        province: "Islay",
        region: "Arequipa",
        reference_budget_pen: Number(budget),
        service_date_or_period: period,
        payment_terms_days: Number(paymentDays),
        offers_advance_payment: offersAdvance,
        mandatory_requirements: mandatoryReqs,
        optional_requirements: optionalReqs,
        status,
      });
      setDemands((prev) => [created, ...prev]);
      setTitle("");
      setDescription("");
      setSuccessMsg(`Demanda "${created.title}" publicada correctamente.`);
      if (goMatching) {
        navigate(`/demands/${created.id}/matching`);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "No se pudo crear la demanda.");
    } finally {
      setCreating(false);
    }
  };

  const handleStatusChange = async (demandId: number, nextStatus: string) => {
    try {
      const updated = await api.updateDemand(demandId, { status: nextStatus });
      setDemands((prev) => prev.map((d) => (d.id === demandId ? updated : d)));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "No se pudo actualizar el estado.");
    }
  };

  return (
    <AppShell
      title="Panel Empresarial — Gestión de Demandas"
      subtitle={
        company
          ? `${company.organization_name} · ${company.sector} · ${company.reputation_label}`
          : "Publica necesidades comerciales con filtros obligatorios y ejecuta Matching Individual o Colaborativo."
      }
      actions={
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowCreateForm((v) => !v)}
            className="inline-flex items-center gap-1.5 bg-primary hover:bg-primary-hover text-white px-4 py-2 rounded-lg text-xs font-semibold transition-colors"
          >
            <Plus className="w-4 h-4 text-accent" />
            {showCreateForm ? "Ocultar formulario" : "Nueva necesidad comercial"}
          </button>
          <Link
            to="/suppliers-directory"
            className="inline-flex items-center gap-1.5 bg-surface-card border border-outline hover:border-outline-strong text-primary px-3.5 py-2 rounded-lg text-xs font-semibold"
          >
            Directorio de proveedores
          </Link>
        </div>
      }
    >
      {loading && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 animate-pulse">
          <div className="lg:col-span-7 h-96 bg-surface-card border border-outline rounded-xl" />
          <div className="lg:col-span-5 h-96 bg-surface-card border border-outline rounded-xl" />
        </div>
      )}

      {!loading && error && (
        <div className="mb-4 bg-error-container border border-error/30 text-error p-4 rounded-xl flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button type="button" onClick={loadData} className="text-xs font-semibold underline">
            Reintentar
          </button>
        </div>
      )}

      {!loading && successMsg && (
        <div className="mb-4 bg-secondary-container border border-secondary/30 text-on-secondary-container p-3.5 rounded-xl flex items-center gap-2 text-sm">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{successMsg}</span>
        </div>
      )}

      {!loading && (
        <div className="flex flex-col gap-6">
          {/* Formulario colapsable por revelación progresiva (sin saturar la vista inicial) */}
          {showCreateForm && (
          <form
            onSubmit={(e) => handleCreateDemand(e, true)}
            className="bg-surface-card border border-outline rounded-xl p-5 sm:p-6 flex flex-col gap-5"
          >
            <div className="flex items-center justify-between gap-2 border-b border-outline pb-4">
              <div className="flex items-center gap-2">
                <Plus className="w-5 h-5 text-terracotta" />
                <h2 className="font-headline text-lg font-bold text-primary">
                  Publicar Nueva Necesidad Comercial
                </h2>
              </div>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="rounded-md border border-outline bg-surface px-2.5 py-1 text-xs font-semibold text-primary"
              >
                {(catalogs?.demand_statuses || ["Publicada"]).map((st) => (
                  <option key={st} value={st}>
                    Estado: {st}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold text-primary mb-1">
                  Título de la solicitud
                </label>
                <input
                  required
                  minLength={4}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Ej. Alimentación diaria para cuadrilla en Mollendo"
                  className="w-full rounded-md border border-outline bg-surface px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-primary mb-1">Categoría</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                  className="w-full rounded-md border border-outline bg-surface px-3 py-2 text-sm"
                >
                  {(catalogs?.categories || ["Alimentación"]).map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-primary mb-1">Distrito</label>
                <select
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="w-full rounded-md border border-outline bg-surface px-3 py-2 text-sm"
                >
                  {(catalogs?.districts || ["Mollendo"]).map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-primary mb-1">Cantidad requerida</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={requiredQuantity}
                  onChange={(e) => setRequiredQuantity(Number(e.target.value))}
                  className="w-full rounded-md border border-outline bg-surface px-3 py-2 text-sm font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-primary mb-1">Unidad de medida</label>
                <input
                  required
                  value={unit}
                  onChange={(e) => setUnit(e.target.value)}
                  placeholder="raciones/día, pasajeros/día, cuadrillas/día"
                  className="w-full rounded-md border border-outline bg-surface px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-primary mb-1">
                  Presupuesto referencial (S/)
                </label>
                <input
                  type="number"
                  min={1}
                  required
                  value={budget}
                  onChange={(e) => setBudget(Number(e.target.value))}
                  className="w-full rounded-md border border-outline bg-surface px-3 py-2 text-sm font-mono"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-primary mb-1">Periodo / fecha</label>
                <input
                  required
                  value={period}
                  onChange={(e) => setPeriod(e.target.value)}
                  className="w-full rounded-md border border-outline bg-surface px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-primary mb-1">
                Descripción detallada de la necesidad
              </label>
              <textarea
                required
                minLength={10}
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe alcance, horarios de entrega, estándares operativos y lugar en Islay..."
                className="w-full rounded-md border border-outline bg-surface px-3 py-2 text-sm"
              />
            </div>

            {/* Transparencia de condiciones de pago (Ley 31362) */}
            <div className="bg-surface border border-outline rounded-lg p-4 flex flex-col gap-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-xs font-bold text-primary">
                  Condiciones de Pago (Transparencia Bilateral · Ley N.° 31362)
                </span>
                <span
                  className={`px-2 py-0.5 rounded text-[11px] font-semibold ${
                    paymentDays <= 30
                      ? "bg-secondary-container text-on-secondary-container"
                      : "bg-warning-container text-on-warning-container"
                  }`}
                >
                  {paymentDays <= 15
                    ? `Pronto Pago (${paymentDays}d · Ley 31362)`
                    : paymentDays <= 30
                    ? `Alineado Ley 31362 (${paymentDays}d)`
                    : `Plazo extendido (${paymentDays}d)`}
                </span>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
                <div>
                  <label className="block text-xs text-on-surface-variant mb-1">Plazo de pago (días)</label>
                  <input
                    type="number"
                    min={1}
                    max={120}
                    value={paymentDays}
                    onChange={(e) => setPaymentDays(Number(e.target.value))}
                    className="w-full rounded-md border border-outline bg-surface-card px-3 py-1.5 text-sm font-mono"
                  />
                </div>
                <label className="flex items-center gap-2 text-xs font-medium text-primary pt-4 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={offersAdvance}
                    onChange={(e) => setOffersAdvance(e.target.checked)}
                    className="w-4 h-4 accent-secondary"
                  />
                  Ofrece adelanto operativo inicial para insumos
                </label>
              </div>
            </div>

            {/* Requisitos obligatorios (Filtro duro) */}
            <div className="bg-surface border border-outline rounded-lg p-4 flex flex-col gap-2.5">
              <div className="flex items-center gap-1.5 text-xs font-bold text-primary">
                <ShieldCheck className="w-4 h-4 text-primary" />
                Requisitos Obligatorios (Filtro duro excluyente)
              </div>
              <p className="text-[11px] text-on-surface-variant">
                Quienes no acrediten estos requisitos serán excluidos automáticamente aunque tengan alta capacidad.
              </p>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {(catalogs?.common_requirements || []).map((req) => {
                  const isMand = mandatoryReqs.includes(req);
                  return (
                    <button
                      key={req}
                      type="button"
                      onClick={() => toggleReq(req, "mandatory")}
                      className={`px-2.5 py-1 rounded-full text-xs font-medium border transition-colors ${
                        isMand
                          ? "bg-primary text-white border-primary"
                          : "bg-surface-card text-on-surface-variant border-outline hover:border-primary"
                      }`}
                    >
                      {req}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
              <button
                type="button"
                disabled={creating}
                onClick={(e) => handleCreateDemand(e as unknown as React.FormEvent, false)}
                className="px-4 py-2.5 rounded-md border border-outline bg-surface hover:bg-surface-subtle text-sm font-semibold text-primary"
              >
                Solo publicar
              </button>
              <button
                type="submit"
                disabled={creating}
                className="inline-flex items-center gap-2 bg-primary text-white hover:bg-primary-hover px-5 py-2.5 rounded-md text-sm font-semibold transition-colors disabled:opacity-60"
              >
                <GitMerge className="w-4 h-4 text-accent" />
                {creating ? "Publicando..." : "Publicar y Ejecutar Matching"}
              </button>
            </div>
          </form>
          )}

          {/* Lista clara y respirable de Solicitudes Comerciales */}
          <div className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="font-headline text-base font-bold text-primary">
                Solicitudes Comerciales Registradas ({demands.length})
              </h2>
              <span className="bg-warning-container text-on-warning-container px-2 py-0.5 rounded text-[11px] font-medium">
                Escenarios listos para evaluar
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {demands.map((d) => {
                const isOwn = company && d.company_id === company.id;
                return (
                  <article
                    key={d.id}
                    className="bg-surface-card border border-outline hover:border-outline-strong rounded-xl p-4 flex flex-col gap-2.5 transition-colors"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="font-mono text-[11px] text-on-surface-variant">
                          {d.category} · {d.district}
                        </span>
                        <h3 className="font-title text-sm font-bold text-primary leading-snug mt-0.5">
                          {d.title}
                        </h3>
                      </div>
                      {isOwn ? (
                        <select
                          aria-label={`Estado de ${d.title}`}
                          value={d.status}
                          onChange={(e) => handleStatusChange(d.id, e.target.value)}
                          className={`px-2 py-0.5 rounded text-[11px] font-semibold cursor-pointer ${demandStatusStyle(
                            d.status
                          )}`}
                        >
                          {(catalogs?.demand_statuses || [d.status]).map((st) => (
                            <option key={st} value={st}>
                              {st}
                            </option>
                          ))}
                        </select>
                      ) : (
                        <span className={`px-2 py-0.5 rounded text-[11px] font-semibold shrink-0 ${demandStatusStyle(d.status)}`}>
                          {d.status}
                        </span>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-on-surface-variant tabular-nums">
                      <span className="text-primary font-semibold">
                        {d.required_quantity} {d.unit}
                      </span>
                      <span>·</span>
                      <span>{formatSoles(d.reference_budget_pen)}</span>
                      <span>·</span>
                      <span className="text-secondary">{d.payment_terms_days}d</span>
                    </div>

                    {d.mandatory_requirements.length > 0 && (
                      <div className="flex flex-wrap gap-1">
                        {d.mandatory_requirements.map((req) => (
                          <span
                            key={req}
                            className="bg-surface border border-outline text-on-surface-variant px-2 py-0.5 rounded text-[11px]"
                          >
                            Obligatorio: {req}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="pt-2 border-t border-outline flex items-center justify-between gap-2">
                      <span className="text-[11px] text-on-surface-muted truncate">
                        {d.company_name}
                      </span>
                      <Link
                        to={`/demands/${d.id}/matching`}
                        className="inline-flex items-center gap-1 bg-primary text-white hover:bg-primary-hover px-3 py-1.5 rounded text-xs font-semibold shrink-0 transition-colors"
                      >
                        <GitMerge className="w-3.5 h-3.5 text-accent" />
                        Ejecutar matching
                      </Link>
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </AppShell>
  );
};
