import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlertCircle, Handshake, MapPin, Search, ShieldAlert } from "lucide-react";
import { AppShell } from "@/layouts/AppShell";
import { api, ApiError } from "@/services/api";
import type { Catalogs, SupplierProfile } from "@/types";
import { availabilityLabel, formatSoles } from "@/utils/format";

export const SuppliersDirectoryPage: React.FC = () => {
  const [suppliers, setSuppliers] = useState<SupplierProfile[]>([]);
  const [catalogs, setCatalogs] = useState<Catalogs | null>(null);
  const [category, setCategory] = useState("");
  const [district, setDistrict] = useState("");
  const [onlyCollab, setOnlyCollab] = useState(false);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadSuppliers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [cat, list] = await Promise.all([
        api.getCatalogs(),
        api.listSuppliers({
          category: category || undefined,
          district: district || undefined,
          accepts_collaboration: onlyCollab ? true : undefined,
          search: search.trim() || undefined,
        }),
      ]);
      setCatalogs(cat);
      setSuppliers(list);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Error cargando proveedores.");
    } finally {
      setLoading(false);
    }
  }, [category, district, onlyCollab, search]);

  useEffect(() => {
    void loadSuppliers();
  }, [loadSuppliers]);

  return (
    <AppShell
      title="Directorio de Proveedores Locales — Mollendo e Islay"
      subtitle="Consulta capacidades declaradas, certificaciones y disposición para agrupaciones colaborativas."
    >
      <div className="bg-surface-card border border-outline rounded-xl p-4 mb-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-center">
        <div className="relative">
          <Search className="w-4 h-4 text-on-surface-muted absolute left-3 top-2.5" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar negocio o servicio..."
            className="w-full rounded-md border border-outline bg-surface pl-9 pr-3 py-2 text-xs"
          />
        </div>
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          className="rounded-md border border-outline bg-surface px-3 py-2 text-xs font-medium"
        >
          <option value="">Todas las categorías</option>
          {(catalogs?.categories || []).map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>
        <select
          value={district}
          onChange={(e) => setDistrict(e.target.value)}
          className="rounded-md border border-outline bg-surface px-3 py-2 text-xs font-medium"
        >
          <option value="">Todos los distritos</option>
          {(catalogs?.districts || []).map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
        <label className="inline-flex items-center gap-2 text-xs font-semibold text-primary cursor-pointer px-2">
          <input
            type="checkbox"
            checked={onlyCollab}
            onChange={(e) => setOnlyCollab(e.target.checked)}
            className="w-4 h-4 accent-secondary"
          />
          Solo quienes aceptan colaborar
        </label>
      </div>

      {loading && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 animate-pulse">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-52 bg-surface-card border border-outline rounded-xl" />
          ))}
        </div>
      )}

      {!loading && error && (
        <div className="bg-error-container border border-error/30 text-error p-4 rounded-xl flex items-center gap-2 text-sm">
          <AlertCircle className="w-4 h-4" />
          <span>{error}</span>
        </div>
      )}

      {!loading && !error && suppliers.length === 0 && (
        <div className="bg-surface-card border border-outline rounded-xl p-8 text-center text-sm text-on-surface-variant">
          No se encontraron proveedores para los filtros seleccionados.
        </div>
      )}

      {!loading && !error && suppliers.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {suppliers.map((s) => (
            <article
              key={s.id}
              className="bg-surface-card border border-outline rounded-xl p-4 flex flex-col gap-3"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <span className="font-mono text-[11px] text-terracotta font-semibold">
                    {s.category.toUpperCase()}
                  </span>
                  <h3 className="font-headline text-base font-bold text-primary mt-0.5">
                    {s.commercial_name}
                  </h3>
                </div>
                <span className="bg-primary-container text-primary px-2 py-0.5 rounded text-[10px] font-semibold shrink-0">
                  Declarado
                </span>
              </div>

              <p className="text-xs text-on-surface-variant line-clamp-2">{s.description}</p>

              <div className="flex flex-wrap items-center gap-2 text-xs font-mono text-primary tabular-nums">
                <span className="inline-flex items-center gap-1 text-on-surface-variant">
                  <MapPin className="w-3.5 h-3.5 text-terracotta" />
                  {s.district}
                </span>
                <span>·</span>
                <span className="font-bold">
                  {s.max_capacity} {s.capacity_unit}
                </span>
                <span>·</span>
                <span>{formatSoles(s.reference_price_pen)}</span>
              </div>

              <div className="flex flex-wrap gap-1">
                {s.certifications.slice(0, 3).map((cert) => (
                  <span
                    key={cert}
                    className="bg-surface border border-outline text-on-surface-variant px-2 py-0.5 rounded text-[10px]"
                  >
                    {cert}
                  </span>
                ))}
              </div>

              <div className="mt-auto pt-2.5 border-t border-outline flex items-center justify-between text-xs">
                <span className="inline-flex items-center gap-1 text-secondary font-medium">
                  {s.accepts_collaboration ? (
                    <>
                      <Handshake className="w-3.5 h-3.5" />
                      Colaborativo
                    </>
                  ) : (
                    <span className="text-on-surface-muted">Solo individual</span>
                  )}
                </span>
                <span className="text-on-surface-muted">{availabilityLabel(s.availability)}</span>
                <Link
                  to={`/gaps?supplierId=${s.id}&demandId=1`}
                  className="inline-flex items-center gap-1 font-semibold text-primary hover:text-terracotta"
                >
                  <ShieldAlert className="w-3.5 h-3.5" />
                  Brechas
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </AppShell>
  );
};
