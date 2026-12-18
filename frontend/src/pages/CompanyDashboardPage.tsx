import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  AlertCircle,
  ArrowRight,
  Banknote,
  Building2,
  CheckCircle2,
  ChevronLeft,
  ClipboardList,
  GitMerge,
  Handshake,
  Plus,
  Search,
  Send,
  ShieldCheck,
  Timer,
  Users,
  X,
} from "lucide-react";
import { AppShell } from "@/layouts/AppShell";
import { useAuth } from "@/hooks/useAuth";
import { api, ApiError } from "@/services/api";
import type { Catalogs, CompanyProfile, Demand } from "@/types";
import { demandStatusStyle, formatSoles } from "@/utils/format";
import { categoryMeta } from "@/utils/categories";

type Scope = "mine" | "all";

const HOW_IT_WORKS = [
  { icon: ClipboardList, title: "Publica", text: "Tu necesidad y requisitos" },
  { icon: ShieldCheck, title: "Filtra", text: "Solo quien cumple lo obligatorio" },
  { icon: GitMerge, title: "Agrupa", text: "Suma capacidades locales" },
  { icon: Send, title: "Cotiza", text: "Contacto directo, sin contrato automático" },
];

const WIZARD_STEPS = ["Necesidad", "Condiciones", "Requisitos"];

/* ---------- Asistente de nueva demanda (panel lateral en 3 pasos) ---------- */

interface WizardProps {
  catalogs: Catalogs | null;
  onClose: () => void;
  onCreated: (d: Demand, goMatching: boolean) => void;
}

const NewDemandWizard: React.FC<WizardProps> = ({ catalogs, onClose, onCreated }) => {
  const [step, setStep] = useState(0);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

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
  const [mandatoryReqs, setMandatoryReqs] = useState<string[]>(["Carnet de sanidad vigente", "Certificación BPM vigente"]);
  const [optionalReqs, setOptionalReqs] = useState<string[]>(["Póliza SCTR"]);
  const [status, setStatus] = useState("Publicada");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  // Ciclo de un requisito: ninguno → obligatorio → deseable → ninguno
  const cycleReq = (req: string) => {
    if (mandatoryReqs.includes(req)) {
      setMandatoryReqs((p) => p.filter((r) => r !== req));
      setOptionalReqs((p) => [...p, req]);
    } else if (optionalReqs.includes(req)) {
      setOptionalReqs((p) => p.filter((r) => r !== req));
    } else {
      setMandatoryReqs((p) => [...p, req]);
    }
  };

  const stepValid =
    step === 0
      ? title.trim().length >= 4 && description.trim().length >= 10 && requiredQuantity > 0 && unit.trim().length > 0
      : step === 1
      ? budget > 0 && period.trim().length > 0 && paymentDays > 0
      : true;

  const submit = async (goMatching: boolean) => {
    setCreating(true);
    setError(null);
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
      onCreated(created, goMatching);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "No se pudo crear la demanda.");
    } finally {
      setCreating(false);
    }
  };

  const field = "w-full rounded-lg border border-outline bg-surface px-3 py-2 text-sm focus:outline-none focus:border-primary";
  const label = "block text-xs font-semibold text-primary mb-1";

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Publicar nueva necesidad">
      <button type="button" aria-label="Cerrar" onClick={onClose} className="absolute inset-0 bg-primary/30 backdrop-blur-[2px]" />
      <aside className="relative w-full max-w-lg h-full bg-surface-card border-l border-outline flex flex-col animate-drawer-in">
        {/* Cabecera + progreso */}
        <div className="px-5 pt-4 pb-3 border-b border-outline">
          <div className="flex items-center justify-between">
            <h2 className="font-headline text-lg font-bold text-primary">Nueva necesidad comercial</h2>
            <button type="button" onClick={onClose} className="p-1.5 rounded-md border border-outline text-on-surface-variant hover:text-primary">
              <X className="size-4" />
            </button>
          </div>
          <ol className="mt-3 grid grid-cols-3 gap-2">
            {WIZARD_STEPS.map((s, i) => (
              <li key={s} className="flex flex-col gap-1.5">
                <div className={`h-1 rounded-full ${i <= step ? "bg-terracotta" : "bg-surface-subtle"}`} />
                <span className={`text-[11px] font-semibold ${i === step ? "text-primary" : "text-on-surface-muted"}`}>
                  {i + 1}. {s}
                </span>
              </li>
            ))}
          </ol>
        </div>

        <div className="flex-1 overflow-y-auto p-5 flex flex-col gap-4">
          {step === 0 && (
            <>
              <div>
                <label className={label}>¿Qué necesitas?</label>
                <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Ej. Alimentación diaria para cuadrilla en Mollendo" className={field} />
              </div>
              <div>
                <label className={label}>Categoría</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {(catalogs?.categories || ["Alimentación"]).map((c) => {
                    const { icon: Icon } = categoryMeta(c);
                    const active = category === c;
                    return (
                      <button
                        key={c}
                        type="button"
                        onClick={() => setCategory(c)}
                        className={`inline-flex items-center gap-1.5 px-2 py-2 rounded-lg text-[11px] font-semibold border transition-colors ${
                          active ? "bg-primary text-white border-primary" : "bg-surface border-outline text-on-surface-variant hover:border-primary/40"
                        }`}
                      >
                        <Icon className={`size-3.5 ${active ? "text-accent" : "text-terracotta"}`} />
                        <span className="truncate">{c}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={label}>Cantidad</label>
                  <input type="number" min={1} value={requiredQuantity} onChange={(e) => setRequiredQuantity(Number(e.target.value))} className={`${field} font-mono`} />
                </div>
                <div>
                  <label className={label}>Unidad</label>
                  <input value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="raciones/día" className={field} />
                </div>
              </div>
              <div>
                <label className={label}>Distrito de entrega</label>
                <select value={district} onChange={(e) => setDistrict(e.target.value)} className={field}>
                  {(catalogs?.districts || ["Mollendo"]).map((d) => (
                    <option key={d} value={d}>{d}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={label}>Descripción</label>
                <textarea rows={3} value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Alcance, horarios de entrega, estándares y lugar en Islay…" className={field} />
              </div>
            </>
          )}

          {step === 1 && (
            <>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className={label}>Presupuesto ref. (S/)</label>
                  <input type="number" min={1} value={budget} onChange={(e) => setBudget(Number(e.target.value))} className={`${field} font-mono`} />
                </div>
                <div>
                  <label className={label}>Periodo</label>
                  <input value={period} onChange={(e) => setPeriod(e.target.value)} className={field} />
                </div>
              </div>

              <div className="bg-surface border border-outline rounded-xl p-4 flex flex-col gap-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-bold text-primary">Plazo de pago al proveedor</span>
                  <span
                    className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                      paymentDays <= 30 ? "bg-secondary-container text-on-secondary-container" : "bg-warning-container text-on-warning-container"
                    }`}
                  >
                    {paymentDays <= 15 ? "Pronto pago" : paymentDays <= 30 ? "Alineado Ley 31362" : "Plazo extendido"}
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <input
                    type="range"
                    min={7}
                    max={90}
                    step={1}
                    value={paymentDays}
                    onChange={(e) => setPaymentDays(Number(e.target.value))}
                    className="flex-1 accent-secondary"
                    aria-label="Plazo de pago en días"
                  />
                  <span className="font-mono text-lg font-bold text-primary tabular-nums w-14 text-right">{paymentDays}d</span>
                </div>
                <p className="text-[11px] text-on-surface-muted">
                  La Ley N.° 31362 fija un máximo de 30 días para pagar a MYPES. El plazo se muestra al proveedor antes de aceptar.
                </p>
                <label className="flex items-center gap-2 text-xs font-medium text-primary cursor-pointer">
                  <input type="checkbox" checked={offersAdvance} onChange={(e) => setOffersAdvance(e.target.checked)} className="size-4 accent-secondary" />
                  Ofrezco adelanto para insumos
                </label>
              </div>

              <div>
                <label className={label}>Estado al publicar</label>
                <select value={status} onChange={(e) => setStatus(e.target.value)} className={field}>
                  {(catalogs?.demand_statuses || ["Publicada"]).map((st) => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </select>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <div className="bg-surface border border-outline rounded-xl p-3.5 text-xs text-on-surface-variant flex flex-col gap-1.5">
                <p>Toca un requisito para cambiar su nivel:</p>
                <div className="flex flex-wrap gap-3">
                  <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-primary" /> Obligatorio (excluye)</span>
                  <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-accent" /> Deseable (suma puntos)</span>
                  <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-full border border-outline-strong" /> No aplica</span>
                </div>
              </div>
              <div className="flex flex-col gap-1.5">
                {(catalogs?.common_requirements || []).map((req) => {
                  const isMand = mandatoryReqs.includes(req);
                  const isOpt = optionalReqs.includes(req);
                  return (
                    <button
                      key={req}
                      type="button"
                      onClick={() => cycleReq(req)}
                      className={`flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-lg text-sm border text-left transition-colors ${
                        isMand
                          ? "bg-primary text-white border-primary"
                          : isOpt
                          ? "bg-accent-container text-on-accent-container border-accent/40"
                          : "bg-surface-card text-on-surface-variant border-outline hover:border-primary/40"
                      }`}
                    >
                      <span className="font-medium">{req}</span>
                      <span className="text-[10px] font-bold uppercase tracking-wide">
                        {isMand ? "Obligatorio" : isOpt ? "Deseable" : "—"}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="bg-terracotta-container/60 border border-terracotta/20 rounded-xl p-3.5 text-xs text-on-terracotta-container">
                <strong>Resumen:</strong> {requiredQuantity} {unit} de {category.toLowerCase()} en {district} · {formatSoles(budget)} · pago a {paymentDays} días ·{" "}
                {mandatoryReqs.length} obligatorio(s), {optionalReqs.length} deseable(s).
              </div>
            </>
          )}

          {error && (
            <div className="bg-error-container border border-error/30 text-error px-3 py-2.5 rounded-lg text-xs flex items-center gap-2">
              <AlertCircle className="size-4 shrink-0" /> {error}
            </div>
          )}
        </div>

        {/* Pie de navegación */}
        <div className="border-t border-outline p-4 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => (step === 0 ? onClose() : setStep((s) => s - 1))}
            className="inline-flex items-center gap-1 px-3 py-2.5 rounded-lg text-xs font-semibold text-on-surface-variant hover:text-primary"
          >
            <ChevronLeft className="size-4" /> {step === 0 ? "Cancelar" : "Atrás"}
          </button>
          {step < 2 ? (
            <button
              type="button"
              disabled={!stepValid}
              onClick={() => setStep((s) => s + 1)}
              className="inline-flex items-center gap-1.5 bg-primary hover:bg-primary-hover text-white px-5 py-2.5 rounded-lg text-xs font-semibold disabled:opacity-40"
            >
              Continuar <ArrowRight className="size-4" />
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button type="button" disabled={creating} onClick={() => submit(false)} className="px-3.5 py-2.5 rounded-lg border border-outline text-xs font-semibold text-primary hover:bg-surface">
                Solo publicar
              </button>
              <button
                type="button"
                disabled={creating}
                onClick={() => submit(true)}
                className="inline-flex items-center gap-1.5 bg-terracotta hover:bg-terracotta-hover text-white px-4 py-2.5 rounded-lg text-xs font-semibold disabled:opacity-60"
              >
                <GitMerge className="size-4" />
                {creating ? "Publicando…" : "Publicar y buscar proveedores"}
              </button>
            </div>
          )}
        </div>
      </aside>
    </div>
  );
};

/* ---------- Página ---------- */

export const CompanyDashboardPage: React.FC = () => {
  const { user, demoLogin } = useAuth();
  const navigate = useNavigate();
  const [company, setCompany] = useState<CompanyProfile | null>(null);
  const [demands, setDemands] = useState<Demand[]>([]);
  const [catalogs, setCatalogs] = useState<Catalogs | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showWizard, setShowWizard] = useState(false);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [scope, setScope] = useState<Scope>("mine");
  const [statusFilter, setStatusFilter] = useState("");
  const [search, setSearch] = useState("");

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

  const myDemands = useMemo(() => (company ? demands.filter((d) => d.company_id === company.id) : []), [demands, company]);

  // Si la empresa aún no publica nada, mostrar el territorio por defecto
  useEffect(() => {
    if (!loading && company && myDemands.length === 0) setScope("all");
  }, [loading, company, myDemands.length]);

  const scoped = scope === "mine" ? myDemands : demands;

  const statusCounts = useMemo(() => {
    const m = new Map<string, number>();
    scoped.forEach((d) => m.set(d.status, (m.get(d.status) || 0) + 1));
    return m;
  }, [scoped]);

  const visible = useMemo(() => {
    const term = search.trim().toLowerCase();
    return scoped.filter(
      (d) =>
        (!statusFilter || d.status === statusFilter) &&
        (!term || `${d.title} ${d.category} ${d.district} ${d.company_name}`.toLowerCase().includes(term))
    );
  }, [scoped, statusFilter, search]);

  const kpis = useMemo(() => {
    const active = myDemands.filter((d) => d.status !== "Cerrada" && d.status !== "Borrador");
    const negotiating = myDemands.filter((d) => d.status === "En negociación").length;
    const budget = active.reduce((acc, d) => acc + d.reference_budget_pen, 0);
    const avgPay = myDemands.length ? Math.round(myDemands.reduce((acc, d) => acc + d.payment_terms_days, 0) / myDemands.length) : 0;
    return { active: active.length, negotiating, budget, avgPay };
  }, [myDemands]);

  const handleStatusChange = async (demandId: number, nextStatus: string) => {
    try {
      const updated = await api.updateDemand(demandId, { status: nextStatus });
      setDemands((prev) => prev.map((d) => (d.id === demandId ? updated : d)));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "No se pudo actualizar el estado.");
    }
  };

  const handleCreated = (created: Demand, goMatching: boolean) => {
    setDemands((prev) => [created, ...prev]);
    setShowWizard(false);
    setScope("mine");
    setStatusFilter("");
    if (goMatching) {
      navigate(`/demands/${created.id}/matching`);
    } else {
      setSuccessMsg(`"${created.title}" publicada. Ejecuta el matching cuando quieras.`);
    }
  };

  return (
    <AppShell
      title="Panel Empresarial"
      subtitle="Publica lo que necesitas y encuentra proveedores locales —solos o agrupados— en minutos."
      actions={
        <button
          type="button"
          onClick={() => setShowWizard(true)}
          className="inline-flex items-center gap-1.5 bg-terracotta hover:bg-terracotta-hover text-white px-4 py-2.5 rounded-lg text-xs font-semibold transition-colors shadow-sm"
        >
          <Plus className="size-4" />
          Nueva necesidad
        </button>
      }
    >
      {loading && (
        <div className="flex flex-col gap-4 animate-pulse">
          <div className="h-24 bg-surface-card border border-outline rounded-xl" />
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[1, 2, 3, 4].map((i) => <div key={i} className="h-20 bg-surface-card border border-outline rounded-xl" />)}
          </div>
          <div className="h-80 bg-surface-card border border-outline rounded-xl" />
        </div>
      )}

      {!loading && error && (
        <div className="mb-4 bg-error-container border border-error/30 text-error p-4 rounded-xl flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm">
            <AlertCircle className="size-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button type="button" onClick={loadData} className="text-xs font-semibold underline">Reintentar</button>
        </div>
      )}

      {!loading && successMsg && (
        <div className="mb-4 bg-secondary-container border border-secondary/30 text-on-secondary-container p-3.5 rounded-xl flex items-center gap-2 text-sm">
          <CheckCircle2 className="size-4 shrink-0" />
          <span>{successMsg}</span>
          <button type="button" onClick={() => setSuccessMsg(null)} className="ml-auto"><X className="size-4" /></button>
        </div>
      )}

      {!loading && (
        <div className="flex flex-col gap-5">
          {/* Identidad de la empresa + cómo funciona */}
          <section className="bg-primary text-white rounded-xl p-5 flex flex-col lg:flex-row lg:items-center gap-5 overflow-hidden relative">
            <div className="absolute -right-10 -top-10 size-48 rounded-full bg-accent/10" aria-hidden />
            <div className="flex items-center gap-3 lg:w-[34%] relative">
              <div className="size-11 rounded-xl bg-white/10 flex items-center justify-center shrink-0">
                <Building2 className="size-5 text-accent" />
              </div>
              <div className="min-w-0">
                <p className="font-headline text-base font-bold leading-tight truncate">{company?.organization_name ?? "Empresa"}</p>
                <p className="text-xs text-white/70 truncate">{company?.sector} · {company?.district}</p>
                {company?.ley_31362_aligned && (
                  <span className="inline-flex items-center gap-1 mt-1.5 text-[10px] font-semibold bg-secondary/80 px-2 py-0.5 rounded-full">
                    <ShieldCheck className="size-3" /> Pago alineado Ley 31362
                  </span>
                )}
              </div>
            </div>
            <ol className="grid grid-cols-2 sm:grid-cols-4 gap-2 flex-1 relative">
              {HOW_IT_WORKS.map((s, i) => (
                <li key={s.title} className="bg-white/5 border border-white/10 rounded-lg px-3 py-2.5 flex items-start gap-2">
                  <span className="font-mono text-[10px] text-accent mt-0.5">0{i + 1}</span>
                  <div>
                    <p className="text-xs font-bold flex items-center gap-1"><s.icon className="size-3.5 text-accent" />{s.title}</p>
                    <p className="text-[11px] text-white/65 leading-snug">{s.text}</p>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          {/* KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            {[
              { label: "Demandas activas", value: kpis.active, icon: ClipboardList, tone: "text-primary" },
              { label: "En negociación", value: kpis.negotiating, icon: Handshake, tone: "text-secondary" },
              { label: "Presupuesto activo", value: formatSoles(kpis.budget), icon: Banknote, tone: "text-terracotta" },
              { label: "Plazo de pago prom.", value: `${kpis.avgPay} días`, icon: Timer, tone: kpis.avgPay <= 30 ? "text-secondary" : "text-warning" },
            ].map((k) => (
              <div key={k.label} className="bg-surface-card border border-outline rounded-xl px-4 py-3.5 flex items-center gap-3">
                <div className="size-9 rounded-lg bg-surface border border-outline flex items-center justify-center shrink-0">
                  <k.icon className={`size-4 ${k.tone}`} />
                </div>
                <div className="min-w-0">
                  <p className="font-mono text-lg font-bold text-primary tabular-nums leading-none truncate">{k.value}</p>
                  <p className="text-[11px] text-on-surface-muted mt-1">{k.label}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Lista de demandas */}
          <section className="bg-surface-card border border-outline rounded-xl overflow-hidden">
            <div className="px-4 pt-4 pb-3 flex flex-col gap-3 border-b border-outline">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="inline-flex rounded-lg border border-outline bg-surface p-0.5">
                  {([
                    { id: "mine", label: `Mis demandas (${myDemands.length})` },
                    { id: "all", label: `Todo el territorio (${demands.length})` },
                  ] as const).map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => { setScope(t.id); setStatusFilter(""); }}
                      className={`px-3.5 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                        scope === t.id ? "bg-surface-card text-primary shadow-sm border border-outline" : "text-on-surface-variant hover:text-primary border border-transparent"
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
                <div className="relative w-full sm:w-64">
                  <Search className="size-4 text-on-surface-muted absolute left-3 top-2.5" />
                  <input
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Buscar demanda…"
                    className="w-full rounded-lg border border-outline bg-surface pl-9 pr-3 py-2 text-xs focus:outline-none focus:border-primary"
                  />
                </div>
              </div>
              <div className="flex gap-1.5 overflow-x-auto">
                <button
                  type="button"
                  onClick={() => setStatusFilter("")}
                  className={`shrink-0 px-3 py-1 rounded-full text-[11px] font-semibold border ${!statusFilter ? "bg-primary text-white border-primary" : "border-outline text-on-surface-variant"}`}
                >
                  Todos · {scoped.length}
                </button>
                {(catalogs?.demand_statuses || []).filter((st) => statusCounts.get(st)).map((st) => (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setStatusFilter(statusFilter === st ? "" : st)}
                    className={`shrink-0 px-3 py-1 rounded-full text-[11px] font-semibold border ${statusFilter === st ? "bg-primary text-white border-primary" : "border-outline text-on-surface-variant"}`}
                  >
                    {st} · {statusCounts.get(st)}
                  </button>
                ))}
              </div>
            </div>

            {visible.length === 0 ? (
              <div className="p-10 text-center flex flex-col items-center gap-3">
                <ClipboardList className="size-7 text-on-surface-muted" />
                <p className="text-sm font-semibold text-primary">
                  {scope === "mine" && myDemands.length === 0 ? "Aún no publicas ninguna necesidad" : "Sin demandas para este filtro"}
                </p>
                {scope === "mine" && myDemands.length === 0 && (
                  <button type="button" onClick={() => setShowWizard(true)} className="inline-flex items-center gap-1.5 bg-terracotta text-white px-4 py-2 rounded-lg text-xs font-semibold">
                    <Plus className="size-4" /> Publicar la primera
                  </button>
                )}
              </div>
            ) : (
              <ul className="divide-y divide-outline">
                {visible.map((d) => {
                  const isOwn = company && d.company_id === company.id;
                  const { icon: Icon, tone } = categoryMeta(d.category);
                  return (
                    <li key={d.id} className="group px-4 py-3.5 flex flex-col md:flex-row md:items-center gap-3 hover:bg-surface transition-colors">
                      <div className="flex items-start gap-3 flex-1 min-w-0">
                        <span className={`size-9 rounded-lg flex items-center justify-center shrink-0 ${tone}`}>
                          <Icon className="size-4" />
                        </span>
                        <div className="min-w-0">
                          <h3 className="text-sm font-bold text-primary leading-snug truncate">{d.title}</h3>
                          <p className="text-[11px] text-on-surface-muted truncate">
                            {d.category} · {d.district}
                            {scope === "all" && <> · {d.company_name}</>}
                            {d.mandatory_requirements.length > 0 && (
                              <span title={d.mandatory_requirements.join(" · ")} className="ml-1 inline-flex items-center gap-0.5 text-primary">
                                · <ShieldCheck className="size-3" /> {d.mandatory_requirements.length} obligatorio(s)
                              </span>
                            )}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-4 md:gap-6 pl-12 md:pl-0">
                        <div className="text-right">
                          <p className="font-mono text-sm font-bold text-primary tabular-nums">{d.required_quantity}</p>
                          <p className="text-[10px] text-on-surface-muted">{d.unit}</p>
                        </div>
                        <div className="text-right hidden sm:block">
                          <p className="font-mono text-sm font-semibold text-primary tabular-nums">{formatSoles(d.reference_budget_pen)}</p>
                          <p className={`text-[10px] ${d.payment_terms_days <= 30 ? "text-secondary" : "text-warning"}`}>pago {d.payment_terms_days}d</p>
                        </div>
                        {isOwn ? (
                          <select
                            aria-label={`Estado de ${d.title}`}
                            value={d.status}
                            onChange={(e) => handleStatusChange(d.id, e.target.value)}
                            className={`px-2 py-1 rounded-full text-[11px] font-semibold cursor-pointer w-[124px] ${demandStatusStyle(d.status)}`}
                          >
                            {(catalogs?.demand_statuses || [d.status]).map((st) => (
                              <option key={st} value={st}>{st}</option>
                            ))}
                          </select>
                        ) : (
                          <span className={`px-2.5 py-1 rounded-full text-[11px] font-semibold w-[124px] text-center ${demandStatusStyle(d.status)}`}>{d.status}</span>
                        )}
                        <Link
                          to={`/demands/${d.id}/matching`}
                          className="inline-flex items-center gap-1 bg-primary text-white hover:bg-primary-hover px-3 py-2 rounded-lg text-xs font-semibold shrink-0 transition-colors"
                        >
                          <Users className="size-3.5 text-accent" />
                          <span className="hidden lg:inline">Ver proveedores</span>
                          <ArrowRight className="size-3.5 lg:hidden" />
                        </Link>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>
        </div>
      )}

      {showWizard && <NewDemandWizard catalogs={catalogs} onClose={() => setShowWizard(false)} onCreated={handleCreated} />}
    </AppShell>
  );
};
