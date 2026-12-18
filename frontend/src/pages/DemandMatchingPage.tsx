import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  GitMerge,
  Send,
  ShieldCheck,
  Users,
  XCircle,
} from "lucide-react";
import { AppShell } from "@/layouts/AppShell";
import { AIDecisionCopilot } from "@/components/AIDecisionCopilot";
import { CollaborativeAssemblyBar } from "@/components/CollaborativeAssemblyBar";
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

export const DemandMatchingPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user, demoLogin } = useAuth();

  const [allDemands, setAllDemands] = useState<Demand[]>([]);
  const [activeTab, setActiveTab] = useState<"collaborative" | "individual">("collaborative");
  const [individualData, setIndividualData] = useState<IndividualMatchingResponse | null>(null);
  const [collabData, setCollabData] = useState<CollaborativeMatchingResponse | null>(null);
  const [selectedAltIndex, setSelectedAltIndex] = useState(0);
  const [expandedSupplierId, setExpandedSupplierId] = useState<number | null>(null);
  const [showExcludedCollab, setShowExcludedCollab] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sendingQuote, setSendingQuote] = useState(false);
  const [quoteFeedback, setQuoteFeedback] = useState<string | null>(null);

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
      if (ind.has_individual_solution) {
        setActiveTab("individual");
      } else {
        setActiveTab("collaborative");
      }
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
      setQuoteFeedback(
        `Cotización enviada a ${sup.commercial_name}. Ya figura en Solicitudes y Contacto.`
      );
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
      setQuoteFeedback(
        `Cotización conjunta enviada a los ${alt.members.length} proveedores (${alt.group_code}).`
      );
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

  return (
    <AppShell
      title="Evaluación y Decisión de Abastecimiento"
      subtitle="Compara de un vistazo la mejor opción recomendada y consulta al asistente antes de cotizar."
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
          <div className="h-48 bg-surface-card border border-outline rounded-xl" />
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
        <div className="flex flex-col gap-6">
          {/* Confirmación de envío */}
          {quoteFeedback && (
            <div className="bg-secondary-container border border-secondary/40 text-on-secondary-container px-4 py-3 rounded-xl flex flex-wrap items-center justify-between gap-2 text-sm">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="size-4 shrink-0" />
                <span>{quoteFeedback}</span>
              </div>
              <Link to="/contacts" className="text-xs font-bold underline">
                Ver estado en Solicitudes y Contacto →
              </Link>
            </div>
          )}

          {/* 1. Resumen limpio y compacto de la solicitud */}
          <section className="bg-surface-card border border-outline rounded-xl p-4 sm:p-5 flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs text-terracotta font-semibold">
                    {demand.category} · {demand.district}
                  </span>
                  <span className={`px-2 py-0.5 rounded text-[11px] font-semibold ${demandStatusStyle(demand.status)}`}>
                    {demand.status}
                  </span>
                  {demand.is_demo && (
                    <span className="bg-warning-container text-on-warning-container px-2 py-0.5 rounded text-[11px] font-medium">
                      Escenario demostrativo
                    </span>
                  )}
                </div>
                <h2 className="font-headline text-lg sm:text-xl font-bold text-primary text-balance">
                  {demand.title}
                </h2>
              </div>

              <div className="flex flex-wrap items-center gap-3 text-xs">
                <div className="bg-surface border border-outline rounded-lg px-3 py-2">
                  <span className="text-on-surface-muted block text-[10px] font-mono">META</span>
                  <strong className="font-mono text-sm text-primary tabular-nums">
                    {demand.required_quantity} {demand.unit}
                  </strong>
                </div>
                <div className="bg-surface border border-outline rounded-lg px-3 py-2">
                  <span className="text-on-surface-muted block text-[10px] font-mono">PRESUPUESTO REF.</span>
                  <strong className="font-mono text-sm text-primary tabular-nums">
                    {formatSoles(demand.reference_budget_pen)}
                  </strong>
                </div>
                <div className="bg-secondary-container/60 border border-secondary/25 rounded-lg px-3 py-2">
                  <span className="text-on-secondary-container block text-[10px] font-mono">PAGO</span>
                  <strong className="text-xs text-on-secondary-container">
                    {demand.payment_terms_days} días (Ley 31362)
                  </strong>
                </div>
              </div>
            </div>

            {demand.mandatory_requirements.length > 0 && (
              <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-outline text-xs">
                <ShieldCheck className="size-3.5 text-secondary shrink-0" />
                <span className="text-on-surface-variant font-medium mr-1">
                  Filtro obligatorio:
                </span>
                {demand.mandatory_requirements.map((req) => (
                  <span
                    key={req}
                    className="bg-surface border border-outline text-primary px-2.5 py-0.5 rounded-full font-medium"
                  >
                    {req}
                  </span>
                ))}
              </div>
            )}
          </section>

          {/* 2. Copiloto Ejecutivo de Decisión (Gemini 3.1 Flash + respaldo analítico local) */}
          <AIDecisionCopilot
            demandId={demand.id}
            selectedAlternativeRank={activeAlt?.rank ?? 1}
            onPrimaryAction={
              topIndividualWinner || activeAlt ? handleCopilotPrimaryAction : undefined
            }
            primaryActionBusy={sendingQuote}
          />

          {/* 3. Selector claro de vista: Agrupación Colaborativa vs. Evaluación Individual */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex rounded-lg border border-outline bg-surface-card p-1">
              <button
                type="button"
                onClick={() => setActiveTab("collaborative")}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-bold transition-colors ${
                  activeTab === "collaborative"
                    ? "bg-primary text-white"
                    : "text-on-surface-variant hover:text-primary"
                }`}
              >
                <GitMerge className="size-3.5 text-accent" />
                Agrupación Colaborativa
                {!individualData.has_individual_solution && collabData?.viable && (
                  <span className="ml-1 px-1.5 py-0.5 rounded bg-accent text-on-accent text-[10px]">
                    Recomendada
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab("individual")}
                className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-xs font-bold transition-colors ${
                  activeTab === "individual"
                    ? "bg-primary text-white"
                    : "text-on-surface-variant hover:text-primary"
                }`}
              >
                <Users className="size-3.5" />
                Proveedores Individuales ({individualData.eligible_suppliers.length})
              </button>
            </div>

            <span className="text-xs text-on-surface-muted">
              Perfiles basados en información declarada · Propuestas no vinculantes
            </span>
          </div>

          {/* ===================== VISTA A: AGRUPACIÓN COLABORATIVA ===================== */}
          {activeTab === "collaborative" && collabData && (
            <div className="flex flex-col gap-4">
              {!collabData.viable ? (
                <section className="bg-surface-card border border-outline rounded-xl p-6 flex flex-col gap-4">
                  <div className="flex items-start gap-3">
                    <AlertTriangle className="size-5 text-error shrink-0 mt-0.5" />
                    <div>
                      <h3 className="font-headline text-base font-bold text-primary">
                        No hay una agrupación viable con la oferta elegible actual
                      </h3>
                      <p className="text-sm text-on-surface-variant mt-0.5 text-pretty">
                        {collabData.blocking_reason}
                      </p>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="bg-surface border border-outline rounded-lg p-3.5">
                      <span className="font-mono text-[10px] text-on-surface-muted">REQUERIDO</span>
                      <p className="font-mono text-base font-bold text-primary tabular-nums">
                        {demand.required_quantity} {demand.unit}
                      </p>
                    </div>
                    <div className="bg-surface border border-outline rounded-lg p-3.5">
                      <span className="font-mono text-[10px] text-on-surface-muted">DISPONIBLE ELEGIBLE</span>
                      <p className="font-mono text-base font-bold text-secondary tabular-nums">
                        {collabData.eligible_total_capacity} {demand.unit}
                      </p>
                    </div>
                    <div className="bg-error-container border border-error/25 rounded-lg p-3.5">
                      <span className="font-mono text-[10px] text-error">BRECHA POR CERRAR</span>
                      <p className="font-mono text-base font-bold text-error tabular-nums">
                        -{collabData.capacity_gap} {demand.unit}
                      </p>
                    </div>
                  </div>
                </section>
              ) : (
                activeAlt && (
                  <section className="bg-surface-card border border-outline rounded-xl p-5 sm:p-6 flex flex-col gap-5">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      <div>
                        <h3 className="font-headline text-lg font-bold text-primary">
                          Opción #{activeAlt.rank}: Consorcio de {activeAlt.group_size} proveedores locales
                        </h3>
                        <p className="text-xs text-on-surface-variant mt-0.5">
                          Cubre el {activeAlt.coverage_pct}% con {activeAlt.surplus} {activeAlt.unit} de excedente · Costo estimado{" "}
                          <strong className="text-primary font-mono tabular-nums">
                            {formatSoles(activeAlt.estimated_daily_cost_pen)}
                          </strong>
                        </p>
                      </div>

                      {collabData.alternatives.length > 1 && (
                        <div className="inline-flex rounded-lg border border-outline bg-surface p-0.5 gap-0.5">
                          {collabData.alternatives.map((alt, idx) => (
                            <button
                              key={alt.group_code}
                              type="button"
                              onClick={() => setSelectedAltIndex(idx)}
                              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                                selectedAltIndex === idx
                                  ? "bg-surface-card text-primary shadow-sm border border-outline"
                                  : "text-on-surface-variant hover:text-primary"
                              }`}
                            >
                              Opción #{alt.rank} ({alt.group_size} socios)
                            </button>
                          ))}
                        </div>
                      )}
                    </div>

                    {/* Barra visual clara del reparto */}
                    <CollaborativeAssemblyBar
                      members={activeAlt.members}
                      unit={activeAlt.unit}
                      requiredQuantity={activeAlt.required_quantity}
                      combinedCapacity={activeAlt.combined_capacity}
                    />

                    {/* Tarjetas limpias de cada socio (solo las señales clave) */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      {activeAlt.members.map((m) => (
                        <div
                          key={m.supplier_id}
                          className="bg-surface border border-outline rounded-lg p-4 flex flex-col justify-between gap-3"
                        >
                          <div>
                            <div className="flex items-start justify-between gap-2">
                              <h4 className="font-bold text-sm text-primary">{m.commercial_name}</h4>
                              <span className="font-mono text-xs font-bold text-secondary tabular-nums shrink-0">
                                {m.group_fit_score.toFixed(1)} pts
                              </span>
                            </div>
                            <p className="text-xs text-on-surface-variant mt-0.5">{m.district}</p>
                          </div>

                          <div className="pt-2 border-t border-outline flex items-baseline justify-between">
                            <div>
                              <span className="text-[10px] font-mono text-on-surface-muted block">
                                CUOTA ASIGNADA
                              </span>
                              <span className="font-mono text-sm font-bold text-primary tabular-nums">
                                {m.assigned_quantity} {activeAlt.unit} ({m.contribution_pct}%)
                              </span>
                            </div>
                            <Link
                              to={`/gaps?demandId=${demand.id}&supplierId=${m.supplier_id}`}
                              className="text-xs font-semibold text-terracotta hover:underline"
                            >
                              Ver perfil
                            </Link>
                          </div>
                        </div>
                      ))}
                    </div>

                    {/* Pie limpio con CTA único + revelación progresiva de excluidos */}
                    <div className="pt-3 border-t border-outline flex flex-wrap items-center justify-between gap-3">
                      <button
                        type="button"
                        onClick={() => setShowExcludedCollab((v) => !v)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-on-surface-variant hover:text-primary"
                      >
                        {showExcludedCollab ? (
                          <ChevronUp className="size-3.5" />
                        ) : (
                          <ChevronDown className="size-3.5" />
                        )}
                        {collabData.excluded_count > 0
                          ? `Transparencia: ver ${collabData.excluded_count} proveedor(es) descartados por filtro obligatorio`
                          : "Todos los candidatos cumplieron los filtros"}
                      </button>

                      <button
                        type="button"
                        disabled={sendingQuote}
                        onClick={() => handleSendCollaborativeContact(activeAlt)}
                        className="inline-flex items-center gap-2 bg-primary hover:bg-primary-hover text-white px-5 py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors disabled:opacity-60"
                      >
                        <Send className="size-4 text-accent" />
                        {sendingQuote
                          ? "Enviando..."
                          : `Solicitar cotización conjunta (${activeAlt.group_size} proveedores)`}
                      </button>
                    </div>

                    {showExcludedCollab && collabData.excluded_summary.length > 0 && (
                      <div className="bg-surface border border-outline rounded-lg p-3.5 text-xs text-on-surface-variant space-y-1">
                        {collabData.excluded_summary.map((line) => (
                          <p key={line}>• {line}</p>
                        ))}
                      </div>
                    )}
                  </section>
                )
              )}
            </div>
          )}

          {/* ===================== VISTA B: EVALUACIÓN INDIVIDUAL (CON REVELACIÓN PROGRESIVA) ===================== */}
          {activeTab === "individual" && (
            <div className="flex flex-col gap-4">
              {individualData.eligible_suppliers.length === 0 ? (
                <div className="bg-surface-card border border-outline rounded-xl p-6 text-center text-sm text-on-surface-variant">
                  Ningún proveedor registrado aprueba los requisitos obligatorios de esta solicitud.
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  {individualData.eligible_suppliers.map((sup) => {
                    const isExpanded = expandedSupplierId === sup.supplier_id;
                    const pctCap = Math.min(
                      100,
                      Math.round((sup.max_capacity / demand.required_quantity) * 100)
                    );
                    return (
                      <article
                        key={sup.supplier_id}
                        className="bg-surface-card border border-outline rounded-xl p-4 sm:p-5 flex flex-col gap-3"
                      >
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <div className="flex flex-col gap-0.5">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="font-headline text-base font-bold text-primary">
                                {sup.commercial_name}
                              </h3>
                              <span className="text-xs text-on-surface-variant">· {sup.district}</span>
                              {sup.covers_individually ? (
                                <span className="bg-secondary-container text-on-secondary-container px-2 py-0.5 rounded text-[11px] font-semibold">
                                  Cubre 100% solo
                                </span>
                              ) : (
                                <span className="bg-surface-subtle text-on-surface-variant px-2 py-0.5 rounded text-[11px] font-medium">
                                  Cubre {pctCap}% ({sup.max_capacity} {sup.capacity_unit})
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-on-surface-muted font-mono tabular-nums">
                              Precio ref. {formatSoles(sup.reference_price_pen)} · {sup.experience_years} años exp. · Información declarada
                            </p>
                          </div>

                          <div className="flex items-center gap-3">
                            <div className="text-right">
                              <span className="font-mono text-lg font-bold text-primary tabular-nums">
                                {sup.individual_score.toFixed(1)}
                              </span>
                              <span className="font-mono text-xs text-on-surface-muted">/100</span>
                            </div>
                            <button
                              type="button"
                              disabled={sendingQuote}
                              onClick={() => handleSendIndividualContact(sup)}
                              className="inline-flex items-center gap-1.5 bg-surface border border-outline hover:border-primary text-primary px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors"
                            >
                              <Send className="size-3.5" />
                              Cotizar
                            </button>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-outline text-xs">
                          <button
                            type="button"
                            onClick={() =>
                              setExpandedSupplierId(isExpanded ? null : sup.supplier_id)
                            }
                            className="inline-flex items-center gap-1 font-semibold text-on-surface-variant hover:text-primary"
                          >
                            {isExpanded ? (
                              <ChevronUp className="size-3.5" />
                            ) : (
                              <ChevronDown className="size-3.5" />
                            )}
                            {isExpanded ? "Ocultar desglose matemático" : "Ver desglose de los 6 criterios"}
                          </button>
                          <Link
                            to={`/gaps?demandId=${demand.id}&supplierId=${sup.supplier_id}`}
                            className="font-semibold text-terracotta hover:underline"
                          >
                            Ver brechas →
                          </Link>
                        </div>

                        {/* Desglose revelado solo bajo demanda */}
                        {isExpanded && (
                          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 pt-1">
                            {sup.breakdown.map((f) => (
                              <div
                                key={f.factor}
                                className="bg-surface border border-outline rounded-lg p-2.5 flex flex-col gap-1"
                              >
                                <span className="text-[11px] text-on-surface-variant truncate">
                                  {f.label}
                                </span>
                                <div className="flex items-baseline justify-between font-mono tabular-nums">
                                  <strong className="text-xs text-primary">{f.raw_score.toFixed(0)}%</strong>
                                  <span className="text-[11px] text-secondary">
                                    +{f.weighted_points.toFixed(1)}/{f.weight}
                                  </span>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </article>
                    );
                  })}
                </div>
              )}

              {/* Proveedores excluidos por filtro duro (presentación limpia y no estridente) */}
              {individualData.excluded_suppliers.length > 0 && (
                <section className="bg-surface-card border border-outline rounded-xl p-4 sm:p-5 flex flex-col gap-3">
                  <div className="flex items-center gap-2 text-error">
                    <XCircle className="size-4 shrink-0" />
                    <h3 className="font-headline text-sm font-bold">
                      Descartados por filtro obligatorio ({individualData.excluded_suppliers.length})
                    </h3>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {individualData.excluded_suppliers.map((ex) => (
                      <div
                        key={ex.supplier_id}
                        className="bg-error-container/50 border border-error/20 rounded-lg p-3.5 flex flex-col gap-1.5"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-bold text-primary">{ex.commercial_name}</span>
                          <span className="font-mono text-xs text-on-surface-variant tabular-nums">
                            {ex.max_capacity} {ex.capacity_unit}
                          </span>
                        </div>
                        <p className="text-xs text-error">{ex.exclusion_reasons.join(" · ")}</p>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}
        </div>
      )}
    </AppShell>
  );
};
