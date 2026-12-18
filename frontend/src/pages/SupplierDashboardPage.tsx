import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  CheckCircle2,
  Handshake,
  Save,
  ShieldAlert,
  Sparkles,
} from "lucide-react";
import { AppShell } from "@/layouts/AppShell";
import { api, ApiError } from "@/services/api";
import { useAuth } from "@/hooks/useAuth";
import type { Catalogs, SupplierOpportunity, SupplierProfile } from "@/types";
import { formatSoles } from "@/utils/format";

export const SupplierDashboardPage: React.FC = () => {
  const { user, demoLogin } = useAuth();
  const [profile, setProfile] = useState<SupplierProfile | null>(null);
  const [opportunities, setOpportunities] = useState<SupplierOpportunity[]>([]);
  const [catalogs, setCatalogs] = useState<Catalogs | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [productsInput, setProductsInput] = useState("");
  const [certsInput, setCertsInput] = useState("");

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const cat = await api.getCatalogs();
      setCatalogs(cat);
      if (!user || user.role !== "supplier") {
        await demoLogin("supplier");
      }
      const [me, opps] = await Promise.all([api.getMySupplier(), api.getMyOpportunities()]);
      setProfile(me);
      setOpportunities(opps);
      setProductsInput(me.products_services.join(", "));
      setCertsInput(me.certifications.join(", "));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Error cargando el panel del proveedor.");
    } finally {
      setLoading(false);
    }
  }, [user, demoLogin]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profile) return;
    setSaving(true);
    setSavedMsg(null);
    setError(null);
    try {
      const certs = certsInput
        .split(",")
        .map((c) => c.trim())
        .filter(Boolean);
      const products = productsInput
        .split(",")
        .map((p) => p.trim())
        .filter(Boolean);

      const updatedDocs: Record<string, boolean | null> = { ...profile.declared_documents };
      certs.forEach((c) => {
        updatedDocs[c] = true;
      });

      const updated = await api.updateMySupplier({
        commercial_name: profile.commercial_name,
        legal_name: profile.legal_name,
        ruc: profile.ruc,
        category: profile.category,
        description: profile.description,
        district: profile.district,
        province: profile.province,
        region: profile.region,
        address: profile.address,
        products_services: products,
        max_capacity: Number(profile.max_capacity),
        capacity_unit: profile.capacity_unit,
        reference_price_pen: Number(profile.reference_price_pen),
        experience_years: Number(profile.experience_years),
        certifications: certs,
        declared_documents: updatedDocs,
        availability: profile.availability,
        accepts_collaboration: profile.accepts_collaboration,
      });
      setProfile(updated);
      const opps = await api.getMyOpportunities();
      setOpportunities(opps);
      setSavedMsg("Perfil actualizado y persistido en base de datos.");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "No se pudieron guardar los cambios.");
    } finally {
      setSaving(false);
    }
  };

  const toggleDocState = (docName: string, nextVal: boolean | null) => {
    if (!profile) return;
    const nextDocs = { ...profile.declared_documents, [docName]: nextVal };
    let nextCerts = certsInput
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    if (nextVal === true && !nextCerts.includes(docName)) {
      nextCerts.push(docName);
    } else if (nextVal !== true) {
      nextCerts = nextCerts.filter((c) => c !== docName);
    }
    setProfile({ ...profile, declared_documents: nextDocs, certifications: nextCerts });
    setCertsInput(nextCerts.join(", "));
  };

  return (
    <AppShell
      title="Panel del Proveedor Local"
      subtitle="Gestiona tus capacidades declaradas, disponibilidad colaborativa y oportunidades en Mollendo e Islay."
      actions={
        profile && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="bg-primary-container text-primary px-2.5 py-1 rounded-full text-xs font-semibold">
              Nivel 0 · Información declarada
            </span>
            <span className="border border-dashed border-terracotta text-on-terracotta-container bg-terracotta-container/40 px-2.5 py-1 rounded-full text-xs font-medium">
              Verificación documental: Pendiente (Fase 2)
            </span>
          </div>
        )
      }
    >
      {loading && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 animate-pulse">
          <div className="lg:col-span-2 h-80 bg-surface-card border border-outline rounded-xl" />
          <div className="h-80 bg-surface-card border border-outline rounded-xl" />
        </div>
      )}

      {!loading && error && (
        <div className="bg-error-container border border-error/30 text-error p-4 rounded-xl flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-sm">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button
            type="button"
            onClick={loadData}
            className="px-3 py-1.5 rounded bg-error text-white text-xs font-semibold"
          >
            Reintentar
          </button>
        </div>
      )}

      {!loading && profile && (
        <div className="flex flex-col gap-6">
          {savedMsg && (
            <div className="bg-secondary-container border border-secondary/30 text-on-secondary-container px-4 py-3 rounded-lg text-sm flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{savedMsg}</span>
            </div>
          )}

          {/* Preparación Empresarial + Resumen */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
            <form
              onSubmit={handleSave}
              className="lg:col-span-2 bg-surface-card border border-outline rounded-xl p-5 sm:p-6 flex flex-col gap-5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-outline pb-4">
                <div>
                  <h2 className="font-headline text-lg font-bold text-primary">
                    {profile.commercial_name}
                  </h2>
                  <p className="text-xs text-on-surface-variant">
                    Todos los datos se muestran como <strong className="text-primary">información declarada</strong> hasta contar con verificación documental.
                  </p>
                </div>
                {profile.is_demo && (
                  <span className="bg-warning-container text-on-warning-container px-2.5 py-0.5 rounded text-xs font-medium">
                    Perfil demostrativo
                  </span>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-primary mb-1">Nombre comercial</label>
                  <input
                    required
                    value={profile.commercial_name}
                    onChange={(e) => setProfile({ ...profile, commercial_name: e.target.value })}
                    className="w-full rounded-md border border-outline bg-surface px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-primary mb-1">Razón social (opcional)</label>
                  <input
                    value={profile.legal_name || ""}
                    onChange={(e) => setProfile({ ...profile, legal_name: e.target.value || null })}
                    className="w-full rounded-md border border-outline bg-surface px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-primary mb-1">RUC declarado (11 dígitos)</label>
                  <input
                    required
                    maxLength={11}
                    value={profile.ruc}
                    onChange={(e) => setProfile({ ...profile, ruc: e.target.value.replace(/\D/g, "") })}
                    className="w-full rounded-md border border-outline bg-surface px-3 py-2 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-primary mb-1">Categoría económica</label>
                  <select
                    value={profile.category}
                    onChange={(e) => setProfile({ ...profile, category: e.target.value })}
                    className="w-full rounded-md border border-outline bg-surface px-3 py-2 text-sm"
                  >
                    {(catalogs?.categories || [profile.category]).map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-primary mb-1">Distrito (Islay / Arequipa)</label>
                  <select
                    value={profile.district}
                    onChange={(e) => setProfile({ ...profile, district: e.target.value })}
                    className="w-full rounded-md border border-outline bg-surface px-3 py-2 text-sm"
                  >
                    {(catalogs?.districts || [profile.district]).map((d) => (
                      <option key={d} value={d}>
                        {d}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-primary mb-1">Disponibilidad</label>
                  <select
                    value={profile.availability}
                    onChange={(e) =>
                      setProfile({
                        ...profile,
                        availability: e.target.value as SupplierProfile["availability"],
                      })
                    }
                    className="w-full rounded-md border border-outline bg-surface px-3 py-2 text-sm"
                  >
                    <option value="available">Inmediata</option>
                    <option value="partial">Parcial / Programable</option>
                    <option value="unavailable">No disponible temporalmente</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-primary mb-1">Capacidad máx.</label>
                  <input
                    type="number"
                    min={1}
                    step="any"
                    required
                    value={profile.max_capacity}
                    onChange={(e) => setProfile({ ...profile, max_capacity: Number(e.target.value) })}
                    className="w-full rounded-md border border-outline bg-surface px-3 py-2 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-primary mb-1">Unidad</label>
                  <input
                    required
                    value={profile.capacity_unit}
                    onChange={(e) => setProfile({ ...profile, capacity_unit: e.target.value })}
                    className="w-full rounded-md border border-outline bg-surface px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-primary mb-1">Precio ref. (S/)</label>
                  <input
                    type="number"
                    min={0}
                    step="0.5"
                    required
                    value={profile.reference_price_pen}
                    onChange={(e) =>
                      setProfile({ ...profile, reference_price_pen: Number(e.target.value) })
                    }
                    className="w-full rounded-md border border-outline bg-surface px-3 py-2 text-sm font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-primary mb-1">Experiencia (años)</label>
                  <input
                    type="number"
                    min={0}
                    step="0.5"
                    required
                    value={profile.experience_years}
                    onChange={(e) =>
                      setProfile({ ...profile, experience_years: Number(e.target.value) })
                    }
                    className="w-full rounded-md border border-outline bg-surface px-3 py-2 text-sm font-mono"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-primary mb-1">Descripción del negocio</label>
                <textarea
                  rows={2}
                  value={profile.description}
                  onChange={(e) => setProfile({ ...profile, description: e.target.value })}
                  className="w-full rounded-md border border-outline bg-surface px-3 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-primary mb-1">
                    Productos / servicios (separados por coma)
                  </label>
                  <input
                    value={productsInput}
                    onChange={(e) => setProductsInput(e.target.value)}
                    className="w-full rounded-md border border-outline bg-surface px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-primary mb-1">
                    Certificaciones declaradas (separadas por coma)
                  </label>
                  <input
                    value={certsInput}
                    onChange={(e) => setCertsInput(e.target.value)}
                    className="w-full rounded-md border border-outline bg-surface px-3 py-2 text-sm"
                  />
                </div>
              </div>

              {/* Estado explícito de documentos (Cumple / No cumple / Sin registrar) */}
              <div className="bg-surface border border-outline rounded-lg p-3.5">
                <p className="text-xs font-semibold text-primary mb-2">
                  Estado documental declarado (permite distinguir cumplido, no cumplido e información desconocida)
                </p>
                <div className="flex flex-wrap gap-2">
                  {["Carnet de sanidad vigente", "Certificación BPM vigente", "Póliza SCTR", "Licencia municipal"].map(
                    (doc) => {
                      const val = profile.declared_documents?.[doc];
                      return (
                        <div
                          key={doc}
                          className="inline-flex items-center gap-1.5 bg-surface-card border border-outline rounded-md px-2.5 py-1.5 text-xs"
                        >
                          <span className="font-medium text-primary">{doc}:</span>
                          <select
                            value={val === true ? "yes" : val === false ? "no" : "unknown"}
                            onChange={(e) =>
                              toggleDocState(
                                doc,
                                e.target.value === "yes" ? true : e.target.value === "no" ? false : null
                              )
                            }
                            className="bg-transparent font-mono text-[11px] font-semibold focus:outline-none"
                          >
                            <option value="yes">Vigente</option>
                            <option value="no">No tengo</option>
                            <option value="unknown">Sin registrar</option>
                          </select>
                        </div>
                      );
                    }
                  )}
                </div>
              </div>

              {/* Toggle colaboración */}
              <label className="flex items-center justify-between gap-3 bg-secondary-container/60 border border-secondary/30 rounded-lg px-4 py-3 cursor-pointer">
                <div className="flex items-center gap-2.5">
                  <Handshake className="w-5 h-5 text-secondary shrink-0" />
                  <div>
                    <p className="text-sm font-semibold text-primary">
                      Acepto colaborar en agrupaciones con otros proveedores locales
                    </p>
                    <p className="text-xs text-on-surface-variant">
                      Te permite participar en consorcios cuando una demanda supera tu capacidad individual (no crea contratos automáticos).
                    </p>
                  </div>
                </div>
                <input
                  type="checkbox"
                  checked={profile.accepts_collaboration}
                  onChange={(e) =>
                    setProfile({ ...profile, accepts_collaboration: e.target.checked })
                  }
                  className="w-5 h-5 accent-secondary shrink-0"
                />
              </label>

              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 bg-primary text-white hover:bg-primary-hover px-5 py-2.5 rounded-md text-sm font-semibold transition-colors disabled:opacity-60"
                >
                  <Save className="w-4 h-4" />
                  {saving ? "Guardando..." : "Guardar cambios"}
                </button>
              </div>
            </form>

            {/* Columna derecha: Preparación empresarial */}
            <div className="flex flex-col gap-5">
              <div className="bg-surface-card border border-outline rounded-xl p-5 flex flex-col gap-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-headline text-base font-bold text-primary">
                    Preparación Empresarial
                  </h3>
                  <span className="font-mono text-lg font-bold text-secondary tabular-nums">
                    {profile.readiness_score}%
                  </span>
                </div>
                <div className="w-full h-2.5 bg-surface-subtle rounded-full overflow-hidden">
                  <div
                    className="h-full bg-secondary rounded-full transition-all"
                    style={{ width: `${profile.readiness_score}%` }}
                  />
                </div>
                <p className="text-xs font-medium text-on-surface-variant">{profile.readiness_label}</p>
                <div className="border-t border-outline pt-3 flex flex-col gap-2 text-xs text-on-surface-variant">
                  <div className="flex justify-between">
                    <span>Capacidad declarada</span>
                    <span className="font-mono font-semibold text-primary tabular-nums">
                      {profile.max_capacity} {profile.capacity_unit}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Precio referencial</span>
                    <span className="font-mono font-semibold text-primary tabular-nums">
                      {formatSoles(profile.reference_price_pen)}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>Estado de verificación</span>
                    <span className="font-mono text-on-terracotta-container font-semibold">
                      Declarado (MVP)
                    </span>
                  </div>
                </div>
              </div>

              <div className="bg-surface border border-dashed border-terracotta rounded-xl p-5 flex flex-col gap-2">
                <div className="flex items-center gap-1.5 text-on-terracotta-container">
                  <Sparkles className="w-4 h-4" />
                  <span className="font-mono text-[11px] font-semibold">TRABAJO FUTURO · FASE 2</span>
                </div>
                <p className="text-sm font-bold text-primary">
                  Pasaporte Único de Homologación y Factoring
                </p>
                <p className="text-xs text-on-surface-variant leading-relaxed">
                  En Fase 2 podrás validar RUC/REMYPE y Licencia Municipal de Islay una sola vez y
                  acceder a liquidez mediante Factura Negociable (Ley N.° 29623).
                </p>
              </div>
            </div>
          </div>

          {/* Oportunidades Compatibles */}
          <section className="bg-surface-card border border-outline rounded-xl p-5 sm:p-6 flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="font-headline text-lg font-bold text-primary">
                  Oportunidades Compatibles en Mollendo e Islay ({opportunities.length})
                </h2>
                <p className="text-xs text-on-surface-variant">
                  Evaluadas en tiempo real con el motor de compatibilidad y condiciones de pago declaradas.
                </p>
              </div>
              <Link
                to="/contacts"
                className="text-xs font-semibold text-terracotta hover:underline"
              >
                Ver solicitudes comerciales recibidas →
              </Link>
            </div>

            {opportunities.length === 0 ? (
              <div className="bg-surface border border-outline rounded-lg p-6 text-center text-sm text-on-surface-variant">
                No hay demandas abiertas actualmente en tu categoría ({profile.category}).
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {opportunities.map(({ demand, evaluation }) => (
                  <article
                    key={demand.id}
                    className="bg-surface border border-outline rounded-lg p-4 flex flex-col gap-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="text-xs font-mono text-on-surface-variant">
                          {demand.company_name} · {demand.district}
                        </p>
                        <h3 className="font-title text-base font-bold text-primary mt-0.5">
                          {demand.title}
                        </h3>
                      </div>
                      <span className="font-mono text-sm font-bold bg-primary-container text-primary px-2.5 py-1 rounded tabular-nums shrink-0">
                        {evaluation.individual_score.toFixed(1)}/100
                      </span>
                    </div>

                    <div className="flex flex-wrap gap-1.5 text-[11px]">
                      <span className="bg-secondary-container text-on-secondary-container px-2 py-0.5 rounded font-medium">
                        {demand.ley_31362_badge}
                      </span>
                      <span className="font-mono bg-surface-card border border-outline px-2 py-0.5 rounded tabular-nums">
                        {demand.required_quantity} {demand.unit}
                      </span>
                      {evaluation.covers_individually ? (
                        <span className="bg-secondary text-white px-2 py-0.5 rounded font-semibold">
                          Cobertura individual 100%
                        </span>
                      ) : evaluation.gap_diagnosis.can_collaborate ? (
                        <span className="bg-accent-container text-on-accent-container border border-accent px-2 py-0.5 rounded font-semibold">
                          Elegible para agrupación colaborativa
                        </span>
                      ) : (
                        <span className="bg-error-container text-error px-2 py-0.5 rounded font-semibold">
                          Requiere cerrar brechas
                        </span>
                      )}
                    </div>

                    <p className="text-xs text-on-surface-variant">
                      {evaluation.gap_diagnosis.summary_message}
                    </p>

                    <div className="mt-auto pt-2 border-t border-outline flex flex-wrap items-center justify-between gap-2">
                      <Link
                        to={`/gaps?demandId=${demand.id}&supplierId=${profile.id}`}
                        className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary hover:text-terracotta"
                      >
                        <ShieldAlert className="w-3.5 h-3.5" />
                        Ver diagnóstico de brechas
                      </Link>
                      <Link
                        to={`/demands/${demand.id}/matching`}
                        className="text-xs font-semibold text-secondary hover:underline"
                      >
                        Explorar matching →
                      </Link>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </AppShell>
  );
};
