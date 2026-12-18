import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Filter,
  GitMerge,
  Send,
  ShieldCheck,
  Sparkles,
  Trophy,
  User,
  Users,
  XCircle,
} from "lucide-react";
import { AppShell } from "@/layouts/AppShell";
import { AIDecisionCopilot } from "@/components/AIDecisionCopilot";
import { CollaborativeAssemblyBar, segmentColor } from "@/components/CollaborativeAssemblyBar";
import { api, ApiError } from "@/services/api";
import { useAuth } from "@/hooks/useAuth";
import type {
  CollaborativeGroupOption,
  CollaborativeMatchingResponse,
  Demand,
  IndividualMatchingResponse,
  IndividualMatchResult,
} from "@/types";
import { demandStatusStyle, formatSoles } from "@/utils/format";

type Tab = "collaborative" | "individual" | "excluded";

export const DemandMatchingPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, demoLogin } = useAuth();

  const [allDemands, setAllDemands] = useState<Demand[]>([]);
  const [activeTab, setActiveTab] = useState<Tab>("collaborative");
  const [individualData, setIndividualData] = useState<IndividualMatchingResponse | null>(null);
  const [collabData, setCollabData] = useState<CollaborativeMatchingResponse | null>(null);
  const [selectedAltIndex, setSelectedAltIndex] = useState(0);
  const [expandedSupplierId, setExpandedSupplierId] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sendingQuote, setSendingQuote] = useState(false);
  const [quoteFeedback, setQuoteFeedback] = useState<string | null>(null);
  const [showCopilot, setShowCopilot] = useState(false);

  const demandId = Number(id) || 1;

  const loadMatching = useCallback(async () => {
    setLoading(true);
    setError(null);
    setQuoteFeedback(null);
    try {
      const [demandsList, ind, collab] = await Promise.all([
        api.listDemands(),
        api.getIndividualMatching(demandId),
        api.getCollaborativeMatching(demandId),
      ]);
      setAllDemands(demandsList);
      setIndividualData(ind);
      setCollabData(collab);
      setSelectedAltIndex(0);
      setExpandedSupplierId(null);
      // Foco inteligente: abrir directamente la opción que mejor resuelve la necesidad
      setActiveTab(!ind.has_individual_solution && collab.viable ? "collaborative" : "individual");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "No se pudo evaluar esta solicitud.");
    } finally {
      setLoading(false);
    }
  }, [demandId]);

  useEffect(() => {
    void loadMatching();
  }, [loadMatching]);

  const ensureCompanyAuth = async () => {
    if (!user || user.role !== "company") {
      await demoLogin("company");
    }
  };

  const handleSendIndividualContact = async (sup: IndividualMatchResult) => {
    if (!individualData) return;
    setSendingQuote(true);
    setError(null);
    try {
      await ensureCompanyAuth();
      await api.createContacts({
        demand_id: individualData.demand.id,
        request_type: "individual",
        message: `Solicitamos cotización formal para "${individualData.demand.title}" (${individualData.demand.required_quantity} ${individualData.demand.unit}) en ${individualData.demand.district}.`,
        items: [
          {
            supplier_id: sup.supplier_id,
            assigned_quantity: Math.min(sup.max_capacity, individualData.demand.required_quantity),
            proposed_price_pen: sup.reference_price_pen,
          },
        ],
      });
      setQuoteFeedback(`Cotización enviada a ${sup.commercial_name}. Ya figura en Solicitudes y Contacto.`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "No se pudo enviar la solicitud.");
    } finally {
      setSendingQuote(false);
    }
  };

  const handleSendCollaborativeContact = async (alt: CollaborativeGroupOption) => {
    if (!collabData) return;
    setSendingQuote(true);
    setError(null);
    try {
      await ensureCompanyAuth();
      await api.createContacts({
        demand_id: collabData.demand.id,
        request_type: "collaborative",
        collaboration_group_code: alt.group_code,
        message: `Invitación a cotizar en agrupación colaborativa (${alt.group_code}) para cubrir conjuntamente ${alt.required_quantity} ${alt.unit} en ${collabData.demand.district}. Propuesta no vinculante sujeta a confirmación individual.`,
        items: alt.members.map((m) => ({
          supplier_id: m.supplier_id,
          assigned_quantity: m.assigned_quantity,
          proposed_price_pen: m.reference_price_pen,
        })),
      });
      setQuoteFeedback(`Cotización conjunta enviada a los ${alt.members.length} proveedores (${alt.group_code}).`);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "No se pudo enviar la cotización conjunta.");
    } finally {
      setSendingQuote(false);
    }
  };

  const demand = individualData?.demand;
  const activeAlt = collabData?.alternatives[selectedAltIndex] ?? null;
  const topIndividualWinner = individualData?.eligible_suppliers.find((s) => s.covers_individually);

  const handleCopilotPrimaryAction = () => {
    if (topIndividualWinner) {
      void handleSendIndividualContact(topIndividualWinner);
    } else if (activeAlt) {
      setActiveTab("collaborative");
      void handleSendCollaborativeContact(activeAlt);
    }
  };

  const eligibleCount = individualData?.eligible_suppliers.length ?? 0;
  const excludedCount = individualData?.excluded_suppliers.length ?? 0;
  const evaluatedCount = eligibleCount + excludedCount;
  const coversAloneCount = individualData?.eligible_suppliers.filter((s) => s.covers_individually).length ?? 0;
  const bestSingle = individualData?.eligible_suppliers.reduce<IndividualMatchResult | null>(
    (best, s) => (!best || s.max_capacity > best.max_capacity ? s : best),
    null
  );

  /* Embudo de decisión: la historia del algoritmo en 4 pasos */
  const funnel: { n: string | number; label: string; sub: string; icon: typeof Users; tab: Tab; tone: string }[] = [
    { n: evaluatedCount, label: "Evaluados", sub: "proveedores de la categoría", icon: Users, tab: "individual", tone: "text-primary" },
    { n: eligibleCount, label: "Cumplen lo obligatorio", sub: `${excludedCount} descartado(s)`, icon: Filter, tab: excludedCount ? "excluded" : "individual", tone: "text-secondary" },
    { n: coversAloneCount, label: "Cubren solos", sub: coversAloneCount ? "solución individual" : "nadie llega a la meta", icon: User, tab: "individual", tone: coversAloneCount ? "text-secondary" : "text-terracotta" },
    {
      n: topIndividualWinner ? 1 : collabData?.viable && activeAlt ? activeAlt.group_size : "—",
      label: topIndividualWinner ? "Proveedor ideal" : collabData?.viable ? "Socios en consorcio" : "Sin solución aún",
      sub: topIndividualWinner ? topIndividualWinner.commercial_name : collabData?.viable ? "agrupación óptima" : "brecha de capacidad",
      icon: topIndividualWinner ? Trophy : GitMerge,
      tab: !topIndividualWinner && collabData?.viable ? "collaborative" : "individual",
      tone: "text-on-accent-container",
    },
  ];

  return (
    <AppShell
      title="Matching de Proveedores"
      subtitle="El sistema filtra, puntúa y —si nadie alcanza solo— arma el mejor consorcio local."
      actions={
        <select
          aria-label="Cambiar demanda evaluada"
          value={demandId}
          onChange={(e) => navigate(`/demands/${e.target.value}/matching`)}
          className="rounded-lg border border-outline bg-surface-card px-3 py-2 text-xs font-semibold text-primary max-w-[290px]"
        >
          {allDemands.map((d) => (
            <option key={d.id} value={d.id}>
              #{d.id} · {d.title}
            </option>
          ))}
        </select>
      }
    >
      {loading && (
        <div className="flex flex-col gap-4 animate-pulse">
          <div className="h-24 bg-surface-card border border-outline rounded-xl" />
          <div className="h-28 bg-surface-card border border-outline rounded-xl" />
          <div className="h-64 bg-surface-card border border-outline rounded-xl" />
        </div>
      )}

      {!loading && error && (
        <div className="mb-4 bg-error-container border border-error/30 text-error p-4 rounded-xl flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm">
            <AlertCircle className="size-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button type="button" onClick={loadMatching} className="text-xs font-semibold underline">
            Reintentar
          </button>
        </div>
      )}

      {!loading && demand && individualData && (
        <div className="flex flex-col gap-5">
          {quoteFeedback && (
            <div className="bg-secondary-container border border-secondary/40 text-on-secondary-container px-4 py-3 rounded-xl flex flex-wrap items-center justify-between gap-2 text-sm animate-pop-in">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="size-4 shrink-0" />
                <span>{quoteFeedback}</span>
              </div>
              <Link to="/contacts" className="text-xs font-bold underline">
                Ver estado en Solicitudes y Contacto →
              </Link>
            </div>
          )}

          {/* 1. La necesidad */}
          <section className="bg-surface-card border border-outline rounded-xl p-4 sm:p-5 flex flex-col gap-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="flex flex-col gap-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-[11px] text-terracotta font-semibold uppercase">
                    {demand.category} · {demand.district}
                  </span>
                  <span className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${demandStatusStyle(demand.status)}`}>{demand.status}</span>
                  {demand.is_demo && (
                    <span className="bg-warning-container text-on-warning-container px-2 py-0.5 rounded-full text-[11px] font-medium">Escenario demostrativo</span>
                  )}
                </div>
                <h2 className="font-headline text-lg sm:text-xl font-bold text-primary text-balance">{demand.title}</h2>
                <p className="text-xs text-on-surface-muted">{demand.company_name}</p>
              </div>
              <div className="flex items-stretch gap-2 text-xs">
                <div className="bg-primary text-white rounded-lg px-3.5 py-2">
                  <span className="block text-[10px] font-mono text-white/60">META</span>
                  <strong className="font-mono text-base tabular-nums">{demand.required_quantity}</strong>
                  <span className="ml-1 text-white/70">{demand.unit}</span>
                </div>
                <div className="bg-surface border border-outline rounded-lg px-3 py-2">
                  <span className="block text-[10px] font-mono text-on-surface-muted">PRESUPUESTO</span>
                  <strong className="font-mono text-sm text-primary tabular-nums">{formatSoles(demand.reference_budget_pen)}</strong>
                </div>
                <div className="bg-secondary-container/60 border border-secondary/25 rounded-lg px-3 py-2">
                  <span className="block text-[10px] font-mono text-on-secondary-container">PAGO</span>
                  <strong className="text-sm text-on-secondary-container">{demand.payment_terms_days} días</strong>
                </div>
              </div>
            </div>
            {demand.mandatory_requirements.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-3 border-t border-outline text-xs">
                <ShieldCheck className="size-3.5 text-secondary shrink-0" />
                <span className="text-on-surface-variant font-medium mr-1">Obligatorio:</span>
                {demand.mandatory_requirements.map((req) => (
                  <span key={req} className="bg-surface border border-outline text-primary px-2.5 py-0.5 rounded-full font-medium">{req}</span>
                ))}
              </div>
            )}
          </section>

          {/* 2. Embudo de decisión */}
          <section aria-label="Cómo decidió el sistema" className="grid grid-cols-2 lg:grid-cols-4 gap-2">
            {funnel.map((f, i) => (
              <button
                key={f.label}
                type="button"
                onClick={() => setActiveTab(f.tab)}
                className="relative text-left bg-surface-card border border-outline hover:border-primary/40 rounded-xl px-4 py-3.5 transition-colors group"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] text-on-surface-muted">PASO {i + 1}</span>
                  <f.icon className={`size-4 ${f.tone}`} />
                </div>
                <p className={`font-mono text-2xl font-bold tabular-nums mt-1 ${f.tone}`}>{f.n}</p>
                <p className="text-xs font-bold text-primary">{f.label}</p>
                <p className="text-[11px] text-on-surface-muted truncate">{f.sub}</p>
                {i < funnel.length - 1 && (
                  <ArrowRight className="hidden lg:block absolute -right-[13px] top-1/2 -translate-y-1/2 size-4 text-outline-strong bg-surface rounded-full z-10" />
                )}
              </button>
            ))}
          </section>

          {/* 3. Veredicto + acción principal */}
          {topIndividualWinner ? (
            <section className="bg-secondary-container/50 border border-secondary/30 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <Trophy className="size-6 text-secondary shrink-0" />
                <div>
                  <p className="text-xs font-semibold text-on-secondary-container">Recomendación</p>
                  <h3 className="font-headline text-lg font-bold text-primary">
                    {topIndividualWinner.commercial_name} cubre el 100% por sí solo
                  </h3>
                  <p className="text-xs text-on-surface-variant">
                    Puntaje {topIndividualWinner.individual_score.toFixed(1)}/100 · {topIndividualWinner.max_capacity} {topIndividualWinner.capacity_unit} · {formatSoles(topIndividualWinner.reference_price_pen)} ref.
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={sendingQuote}
                onClick={() => handleSendIndividualContact(topIndividualWinner)}
                className="inline-flex items-center gap-2 bg-primary hover:bg-primary-hover text-white px-5 py-3 rounded-lg text-sm font-semibold disabled:opacity-60"
              >
                <Send className="size-4 text-accent" /> {sendingQuote ? "Enviando…" : "Solicitar cotización"}
              </button>
            </section>
          ) : collabData?.viable && activeAlt ? (
            <section className="bg-primary text-white rounded-xl p-5 sm:p-6 flex flex-col gap-4 relative overflow-hidden">
              <div className="absolute -right-16 -bottom-16 size-56 rounded-full bg-accent/10" aria-hidden />
              <div className="flex flex-wrap items-start justify-between gap-4 relative">
                <div className="max-w-xl">
                  <p className="text-xs font-semibold text-accent flex items-center gap-1.5">
                    <GitMerge className="size-3.5" /> Matching colaborativo
                  </p>
                  <h3 className="font-headline text-xl font-bold mt-1 text-balance">
                    Nadie llega solo a {demand.required_quantity}
                    {bestSingle && <span className="text-white/60 font-medium"> (máx. {bestSingle.max_capacity})</span>}. Juntos, sí.
                  </h3>
                </div>
                <button
                  type="button"
                  disabled={sendingQuote}
                  onClick={() => handleSendCollaborativeContact(activeAlt)}
                  className="inline-flex items-center gap-2 bg-terracotta hover:bg-terracotta-hover text-white px-5 py-3 rounded-lg text-sm font-semibold disabled:opacity-60 shadow-lg shadow-black/20"
                >
                  <Send className="size-4" />
                  {sendingQuote ? "Enviando…" : `Cotizar con los ${activeAlt.group_size}`}
                </button>
              </div>
              {/* Ecuación visible: 120 + 100 + 80 = 300 */}
              <div className="flex flex-wrap items-center gap-2 relative" aria-label="Suma de capacidades">
                {activeAlt.members.map((m, i) => (
                  <React.Fragment key={m.supplier_id}>
                    {i > 0 && <span className="font-mono text-xl text-white/50">+</span>}
                    <span className="inline-flex flex-col items-center rounded-lg px-3 py-1.5 animate-pop-in" style={{ backgroundColor: segmentColor(i), animationDelay: `${i * 120}ms` }}>
                      <span className="font-mono text-xl font-bold tabular-nums leading-none">{m.assigned_quantity}</span>
                      <span className="text-[10px] text-white/80 max-w-[120px] truncate">{m.commercial_name}</span>
                    </span>
                  </React.Fragment>
                ))}
                <span className="font-mono text-xl text-white/50">=</span>
                <span className="inline-flex flex-col items-center rounded-lg px-3 py-1.5 bg-white text-primary">
                  <span className="font-mono text-xl font-bold tabular-nums leading-none">{activeAlt.required_quantity}</span>
                  <span className="text-[10px] font-semibold text-secondary inline-flex items-center gap-0.5"><CheckCircle2 className="size-3" /> {activeAlt.coverage_pct}% cubierto</span>
                </span>
              </div>
            </section>
          ) : (
            collabData && (
              <section className="bg-surface-card border border-error/30 rounded-xl p-5 flex flex-col gap-4">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="size-5 text-error shrink-0 mt-0.5" />
                  <div>
                    <h3 className="font-headline text-base font-bold text-primary">Aún no hay solución con la oferta local elegible</h3>
                    <p className="text-sm text-on-surface-variant mt-0.5 text-pretty">{collabData.blocking_reason}</p>
                  </div>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <div className="bg-surface border border-outline rounded-lg p-3">
                    <span className="font-mono text-[10px] text-on-surface-muted">REQUERIDO</span>
                    <p className="font-mono text-base font-bold text-primary tabular-nums">{demand.required_quantity}</p>
                  </div>
                  <div className="bg-surface border border-outline rounded-lg p-3">
                    <span className="font-mono text-[10px] text-on-surface-muted">ELEGIBLE</span>
                    <p className="font-mono text-base font-bold text-secondary tabular-nums">{collabData.eligible_total_capacity}</p>
                  </div>
                  <div className="bg-error-container border border-error/25 rounded-lg p-3">
                    <span className="font-mono text-[10px] text-error">BRECHA</span>
                    <p className="font-mono text-base font-bold text-error tabular-nums">-{collabData.capacity_gap}</p>
                  </div>
                </div>
                <Link to="/observatory" className="self-start text-xs font-semibold text-terracotta hover:underline">
                  Ver oferta territorial en el Observatorio →
                </Link>
              </section>
            )
          )}

          {/* 4. Pestañas de detalle */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-lg border border-outline bg-surface-card p-1 overflow-x-auto max-w-full">
              {([
                { id: "collaborative", label: "Agrupaciones", icon: GitMerge, count: collabData?.alternatives.length ?? 0, hide: !collabData?.viable },
                { id: "individual", label: "Individuales", icon: Users, count: eligibleCount, hide: false },
                { id: "excluded", label: "Descartados", icon: XCircle, count: excludedCount, hide: excludedCount === 0 },
              ] as const)
                .filter((t) => !t.hide)
                .map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setActiveTab(t.id)}
                    className={`shrink-0 inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-bold transition-colors ${
                      activeTab === t.id ? "bg-primary text-white" : "text-on-surface-variant hover:text-primary"
                    }`}
                  >
                    <t.icon className={`size-3.5 ${activeTab === t.id ? "text-accent" : ""}`} />
                    {t.label}
                    <span className={`font-mono text-[10px] px-1.5 rounded-full ${activeTab === t.id ? "bg-white/15" : "bg-surface-subtle"}`}>{t.count}</span>
                  </button>
                ))}
            </div>
            <span className="text-[11px] text-on-surface-muted">Información declarada · Propuestas no vinculantes</span>
          </div>

          {/* ===== AGRUPACIONES ===== */}
          {activeTab === "collaborative" && collabData?.viable && activeAlt && (
            <div className="flex flex-col gap-4">
              {/* Comparador de alternativas */}
              {collabData.alternatives.length > 1 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                  {collabData.alternatives.map((alt, idx) => {
                    const active = idx === selectedAltIndex;
                    return (
                      <button
                        key={alt.group_code}
                        type="button"
                        onClick={() => setSelectedAltIndex(idx)}
                        aria-pressed={active}
                        className={`text-left rounded-xl p-4 border-2 transition-all ${
                          active ? "border-primary bg-surface-card shadow-[0_8px_24px_-14px_rgba(11,37,69,0.5)]" : "border-outline bg-surface-card hover:border-primary/30"
                        }`}
                      >
                        <div className="flex items-center justify-between">
                          <span className="text-xs font-bold text-primary">Opción #{alt.rank}</span>
                          {idx === 0 ? (
                            <span className="bg-accent text-on-accent px-2 py-0.5 rounded-full text-[10px] font-bold">Óptima</span>
                          ) : (
                            <span className="text-[10px] text-on-surface-muted font-mono">{alt.group_code}</span>
                          )}
                        </div>
                        <div className="flex gap-0.5 mt-2.5 h-1.5 rounded-full overflow-hidden">
                          {alt.members.map((m, i) => (
                            <span key={m.supplier_id} style={{ width: `${m.contribution_pct}%`, backgroundColor: segmentColor(i) }} />
                          ))}
                        </div>
                        <dl className="grid grid-cols-4 gap-1 mt-3 text-center">
                          {[
                            { k: "Socios", v: alt.group_size },
                            { k: "Cubre", v: `${alt.coverage_pct}%` },
                            { k: "Exced.", v: alt.surplus },
                            { k: "Score", v: alt.weighted_group_score.toFixed(0) },
                          ].map((x) => (
                            <div key={x.k}>
                              <dt className="text-[10px] text-on-surface-muted">{x.k}</dt>
                              <dd className="font-mono text-sm font-bold text-primary tabular-nums">{x.v}</dd>
                            </div>
                          ))}
                        </dl>
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Detalle de la alternativa seleccionada */}
              <section className="bg-surface-card border border-outline rounded-xl p-5 sm:p-6 flex flex-col gap-5">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-headline text-base font-bold text-primary">
                    Opción #{activeAlt.rank} · {activeAlt.group_size} proveedores locales
                  </h3>
                  <p className="text-xs text-on-surface-variant">
                    Costo estimado <strong className="font-mono text-primary tabular-nums">{formatSoles(activeAlt.estimated_daily_cost_pen)}</strong> · Score grupal{" "}
                    <strong className="font-mono text-primary tabular-nums">{activeAlt.weighted_group_score.toFixed(1)}</strong>/100
                  </p>
                </div>

                <CollaborativeAssemblyBar
                  members={activeAlt.members}
                  unit={activeAlt.unit}
                  requiredQuantity={activeAlt.required_quantity}
                  combinedCapacity={activeAlt.combined_capacity}
                />

                <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                  {activeAlt.members.map((m, i) => (
                    <div key={m.supplier_id} className="bg-surface border border-outline rounded-xl p-4 flex flex-col gap-3 relative overflow-hidden">
                      <span className="absolute left-0 top-0 bottom-0 w-1" style={{ backgroundColor: segmentColor(i) }} />
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span className="size-7 rounded-full text-white text-xs font-bold flex items-center justify-center shrink-0" style={{ backgroundColor: segmentColor(i) }}>
                            {i + 1}
                          </span>
                          <div className="min-w-0">
                            <h4 className="font-bold text-sm text-primary truncate">{m.commercial_name}</h4>
                            <p className="text-[11px] text-on-surface-muted">{m.district} · capacidad {m.max_capacity}</p>
                          </div>
                        </div>
                        <span className="font-mono text-xs font-bold text-secondary tabular-nums shrink-0">{m.group_fit_score.toFixed(1)}</span>
                      </div>
                      <div>
                        <div className="flex items-baseline justify-between text-xs mb-1">
                          <span className="text-on-surface-muted">Aporta</span>
                          <span className="font-mono font-bold text-primary tabular-nums">
                            {m.assigned_quantity} {activeAlt.unit} · {m.contribution_pct}%
                          </span>
                        </div>
                        <div className="h-1.5 rounded-full bg-surface-subtle overflow-hidden">
                          <div className="h-full rounded-full animate-segment-grow" style={{ width: `${m.contribution_pct}%`, backgroundColor: segmentColor(i) }} />
                        </div>
                      </div>
                      <div className="flex items-center justify-between text-xs pt-2 border-t border-outline">
                        <span className="font-mono text-on-surface-variant tabular-nums">{formatSoles(m.reference_price_pen)} ref.</span>
                        <Link to={`/gaps?demandId=${demand.id}&supplierId=${m.supplier_id}`} className="font-semibold text-terracotta hover:underline">
                          Ver brechas →
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="pt-3 border-t border-outline flex flex-wrap items-center justify-between gap-3">
                  <p className="text-[11px] text-on-surface-muted max-w-md">{collabData.disclaimer}</p>
                  <button
                    type="button"
                    disabled={sendingQuote}
                    onClick={() => handleSendCollaborativeContact(activeAlt)}
                    className="inline-flex items-center gap-2 bg-primary hover:bg-primary-hover text-white px-5 py-2.5 rounded-lg text-sm font-semibold transition-colors disabled:opacity-60"
                  >
                    <Send className="size-4 text-accent" />
                    {sendingQuote ? "Enviando…" : `Solicitar cotización conjunta (${activeAlt.group_size})`}
                  </button>
                </div>
              </section>
            </div>
          )}

          {/* ===== INDIVIDUALES ===== */}
          {activeTab === "individual" && (
            <div className="flex flex-col gap-2.5">
              {individualData.eligible_suppliers.length === 0 ? (
                <div className="bg-surface-card border border-outline rounded-xl p-6 text-center text-sm text-on-surface-variant">
                  Ningún proveedor registrado aprueba los requisitos obligatorios de esta solicitud.
                </div>
              ) : (
                individualData.eligible_suppliers.map((sup, idx) => {
                  const isExpanded = expandedSupplierId === sup.supplier_id;
                  const pctCap = Math.min(100, Math.round((sup.max_capacity / demand.required_quantity) * 100));
                  return (
                    <article key={sup.supplier_id} className="bg-surface-card border border-outline rounded-xl p-4 flex flex-col gap-3">
                      <div className="flex flex-wrap items-center gap-4">
                        <span className="font-mono text-xs font-bold text-on-surface-muted w-5">#{idx + 1}</span>
                        <div className="flex-1 min-w-[180px]">
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="font-headline text-[15px] font-bold text-primary">{sup.commercial_name}</h3>
                            <span className="text-xs text-on-surface-muted">{sup.district}</span>
                          </div>
                          <p className="text-[11px] text-on-surface-muted font-mono tabular-nums">
                            {formatSoles(sup.reference_price_pen)} ref. · {sup.experience_years} años exp.
                          </p>
                        </div>
                        {/* Cobertura de la meta */}
                        <div className="w-full sm:w-48">
                          <div className="flex justify-between text-[11px] mb-1">
                            <span className="text-on-surface-muted">Cubre</span>
                            <span className={`font-mono font-bold tabular-nums ${sup.covers_individually ? "text-secondary" : "text-primary"}`}>
                              {sup.max_capacity}/{demand.required_quantity} · {pctCap}%
                            </span>
                          </div>
                          <div className="h-2 rounded-full bg-surface-subtle overflow-hidden">
                            <div className={`h-full rounded-full ${sup.covers_individually ? "bg-secondary" : "bg-accent"}`} style={{ width: `${pctCap}%` }} />
                          </div>
                        </div>
                        <div className="text-right w-16">
                          <span className="font-mono text-lg font-bold text-primary tabular-nums">{sup.individual_score.toFixed(1)}</span>
                          <span className="block text-[10px] text-on-surface-muted">/100 pts</span>
                        </div>
                        <button
                          type="button"
                          disabled={sendingQuote}
                          onClick={() => handleSendIndividualContact(sup)}
                          className="inline-flex items-center gap-1.5 bg-surface border border-outline hover:border-primary text-primary px-3 py-2 rounded-lg text-xs font-semibold transition-colors"
                        >
                          <Send className="size-3.5" /> Cotizar
                        </button>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-outline text-xs">
                        <button
                          type="button"
                          onClick={() => setExpandedSupplierId(isExpanded ? null : sup.supplier_id)}
                          className="inline-flex items-center gap-1 font-semibold text-on-surface-variant hover:text-primary"
                        >
                          {isExpanded ? <ChevronUp className="size-3.5" /> : <ChevronDown className="size-3.5" />}
                          {isExpanded ? "Ocultar por qué" : "¿Por qué este puntaje?"}
                        </button>
                        <Link to={`/gaps?demandId=${demand.id}&supplierId=${sup.supplier_id}`} className="font-semibold text-terracotta hover:underline">
                          Ver brechas →
                        </Link>
                      </div>

                      {isExpanded && (
                        <div className="flex flex-col gap-2 pt-1">
                          {sup.breakdown.map((f) => (
                            <div key={f.factor} className="grid grid-cols-[140px_1fr_64px] items-center gap-3 text-xs" title={f.detail}>
                              <span className="text-on-surface-variant truncate">{f.label} <span className="text-on-surface-muted">({f.weight}%)</span></span>
                              <div className="h-2 rounded-full bg-surface-subtle overflow-hidden">
                                <div className="h-full rounded-full bg-primary" style={{ width: `${f.raw_score}%` }} />
                              </div>
                              <span className="font-mono text-right text-secondary tabular-nums">+{f.weighted_points.toFixed(1)}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </article>
                  );
                })
              )}
            </div>
          )}

          {/* ===== DESCARTADOS ===== */}
          {activeTab === "excluded" && (
            <div className="flex flex-col gap-3">
              <p className="text-xs text-on-surface-variant">
                Transparencia: estos proveedores tienen capacidad, pero no acreditan un requisito obligatorio. Por eso no entran al cálculo.
              </p>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {individualData.excluded_suppliers.map((ex) => (
                  <div key={ex.supplier_id} className="bg-surface-card border border-error/20 rounded-xl p-4 flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-sm font-bold text-primary">{ex.commercial_name}</span>
                      <span className="font-mono text-xs text-on-surface-variant tabular-nums">{ex.max_capacity} {ex.capacity_unit}</span>
                    </div>
                    <ul className="flex flex-col gap-1">
                      {ex.exclusion_reasons.map((r) => (
                        <li key={r} className="flex items-start gap-1.5 text-xs text-error">
                          <XCircle className="size-3.5 shrink-0 mt-0.5" /> {r}
                        </li>
                      ))}
                    </ul>
                    <Link to={`/gaps?demandId=${demand.id}&supplierId=${ex.supplier_id}`} className="self-start text-xs font-semibold text-terracotta hover:underline">
                      Ver cómo cerrar la brecha →
                    </Link>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* 5. Asistente IA (opcional, bajo demanda) */}
          {showCopilot ? (
            <AIDecisionCopilot
              demandId={demand.id}
              selectedAlternativeRank={activeAlt?.rank ?? 1}
              onPrimaryAction={topIndividualWinner || activeAlt ? handleCopilotPrimaryAction : undefined}
              primaryActionBusy={sendingQuote}
            />
          ) : (
            <button
              type="button"
              onClick={() => setShowCopilot(true)}
              className="flex items-center justify-between gap-3 bg-surface-card border border-dashed border-outline-strong hover:border-primary/50 rounded-xl px-5 py-4 text-left transition-colors"
            >
              <span className="flex items-center gap-3">
                <span className="size-9 rounded-lg bg-primary flex items-center justify-center">
                  <Sparkles className="size-4 text-accent" />
                </span>
                <span>
                  <span className="block text-sm font-bold text-primary">¿Dudas? Pregunta al asistente de decisión</span>
                  <span className="block text-xs text-on-surface-muted">Resumen ejecutivo, riesgos y próximos pasos (Gemini o síntesis local)</span>
                </span>
              </span>
              <ArrowRight className="size-4 text-primary" />
            </button>
          )}
        </div>
      )}
    </AppShell>
  );
};
