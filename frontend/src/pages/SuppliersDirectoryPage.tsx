import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  ArrowUpDown,
  BadgeCheck,
  ChevronLeft,
  ChevronRight,
  FileText,
  Handshake,
  LayoutGrid,
  Layers,
  MapPin,
  Rows3,
  Search,
  ShieldAlert,
  Users,
  X,
} from "lucide-react";
import { AppShell } from "@/layouts/AppShell";
import { api, ApiError } from "@/services/api";
import type { Catalogs, SupplierProfile } from "@/types";
import { availabilityLabel, formatSoles } from "@/utils/format";
import { categoryMeta } from "@/utils/categories";

type ViewMode = "table" | "grid" | "category";
type SortKey = "commercial_name" | "category" | "district" | "max_capacity" | "reference_price_pen" | "experience_years" | "readiness_score";

const PAGE_SIZE = 10;

const VIEW_OPTIONS: { id: ViewMode; label: string; icon: typeof Rows3 }[] = [
  { id: "table", label: "Tabla", icon: Rows3 },
  { id: "grid", label: "Grilla", icon: LayoutGrid },
  { id: "category", label: "Por categoría", icon: Layers },
];

function availabilityDot(value: string): string {
  if (value === "available") return "bg-secondary";
  if (value === "partial") return "bg-warning";
  return "bg-error";
}

function readinessTone(score: number): string {
  if (score >= 80) return "bg-secondary";
  if (score >= 60) return "bg-warning";
  return "bg-terracotta";
}

/* ---------- Piezas pequeñas reutilizables ---------- */

const CategoryBadge: React.FC<{ category: string; compact?: boolean }> = ({ category, compact }) => {
  const { icon: Icon, tone } = categoryMeta(category);
  return (
    <span className={`inline-flex items-center gap-1 rounded-full font-semibold ${tone} ${compact ? "px-2 py-0.5 text-[10px]" : "px-2.5 py-1 text-[11px]"}`}>
      <Icon className="size-3 shrink-0" />
      {category}
    </span>
  );
};

const ReadinessMeter: React.FC<{ score: number }> = ({ score }) => (
  <div className="flex items-center gap-2 min-w-[92px]">
    <div className="h-1.5 flex-1 rounded-full bg-surface-subtle overflow-hidden">
      <div className={`h-full rounded-full ${readinessTone(score)}`} style={{ width: `${score}%` }} />
    </div>
    <span className="font-mono text-[11px] text-primary tabular-nums w-7 text-right">{score}</span>
  </div>
);

const SupplierCard: React.FC<{ s: SupplierProfile; onOpen: () => void; compact?: boolean }> = ({ s, onOpen, compact }) => (
  <button
    type="button"
    onClick={onOpen}
    className={`group text-left bg-surface-card border border-outline hover:border-primary/40 hover:shadow-[0_6px_20px_-12px_rgba(11,37,69,0.35)] rounded-xl p-4 flex flex-col gap-3 transition-all ${
      compact ? "w-[260px] shrink-0 snap-start" : ""
    }`}
  >
    <div className="flex items-start justify-between gap-2">
      <CategoryBadge category={s.category} compact />
      <span className="inline-flex items-center gap-1 text-[10px] text-on-surface-muted">
        <span className={`size-1.5 rounded-full ${availabilityDot(s.availability)}`} />
        {availabilityLabel(s.availability)}
      </span>
    </div>

    <div>
      <h3 className="font-headline text-[15px] font-bold text-primary leading-snug group-hover:text-terracotta transition-colors">
        {s.commercial_name}
      </h3>
      <p className="inline-flex items-center gap-1 text-xs text-on-surface-variant mt-0.5">
        <MapPin className="size-3 text-terracotta" />
        {s.district}
      </p>
    </div>

    {!compact && <p className="text-xs text-on-surface-variant line-clamp-2">{s.description}</p>}

    <div className="grid grid-cols-2 gap-2">
      <div className="bg-surface rounded-lg px-2.5 py-2 border border-outline">
        <span className="block text-[10px] font-mono text-on-surface-muted">CAPACIDAD</span>
        <span className="font-mono text-sm font-bold text-primary tabular-nums">{s.max_capacity}</span>
        <span className="block text-[10px] text-on-surface-muted truncate">{s.capacity_unit}</span>
      </div>
      <div className="bg-surface rounded-lg px-2.5 py-2 border border-outline">
        <span className="block text-[10px] font-mono text-on-surface-muted">PRECIO REF.</span>
        <span className="font-mono text-sm font-bold text-primary tabular-nums">{formatSoles(s.reference_price_pen)}</span>
        <span className="block text-[10px] text-on-surface-muted">{s.experience_years} años exp.</span>
      </div>
    </div>

    <div className="mt-auto pt-2.5 border-t border-outline flex items-center justify-between gap-2 text-xs">
      {s.accepts_collaboration ? (
        <span className="inline-flex items-center gap-1 text-secondary font-semibold">
          <Handshake className="size-3.5" /> Acepta agruparse
        </span>
      ) : (
        <span className="text-on-surface-muted">Solo individual</span>
      )}
      <ReadinessMeter score={s.readiness_score} />
    </div>
  </button>
);

/* ---------- Panel lateral de detalle ---------- */

const SupplierDrawer: React.FC<{ s: SupplierProfile; onClose: () => void }> = ({ s, onClose }) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const docs = Object.entries(s.declared_documents || {});

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label={`Perfil de ${s.commercial_name}`}>
      <button type="button" aria-label="Cerrar" onClick={onClose} className="absolute inset-0 bg-primary/30 backdrop-blur-[2px]" />
      <aside className="relative w-full max-w-md h-full bg-surface-card border-l border-outline overflow-y-auto animate-drawer-in flex flex-col">
        <div className="sticky top-0 bg-surface-card/95 backdrop-blur border-b border-outline px-5 py-4 flex items-start justify-between gap-3">
          <div className="flex flex-col gap-1.5">
            <CategoryBadge category={s.category} />
            <h2 className="font-headline text-xl font-bold text-primary leading-tight">{s.commercial_name}</h2>
            <p className="text-xs text-on-surface-muted font-mono">RUC {s.ruc} · {s.district}, {s.province}</p>
          </div>
          <button type="button" onClick={onClose} className="p-1.5 rounded-md border border-outline text-on-surface-variant hover:text-primary">
            <X className="size-4" />
          </button>
        </div>

        <div className="p-5 flex flex-col gap-5">
          <p className="text-sm text-on-surface-variant text-pretty">{s.description}</p>

          <div className="grid grid-cols-3 gap-2">
            {[
              { k: "Capacidad", v: `${s.max_capacity}`, sub: s.capacity_unit },
              { k: "Precio ref.", v: formatSoles(s.reference_price_pen), sub: "por unidad" },
              { k: "Experiencia", v: `${s.experience_years}`, sub: "años" },
            ].map((m) => (
              <div key={m.k} className="bg-surface border border-outline rounded-lg p-2.5">
                <span className="block text-[10px] font-mono text-on-surface-muted uppercase">{m.k}</span>
                <span className="font-mono text-base font-bold text-primary tabular-nums">{m.v}</span>
                <span className="block text-[10px] text-on-surface-muted truncate">{m.sub}</span>
              </div>
            ))}
          </div>

          <div className="bg-surface border border-outline rounded-lg p-3.5 flex flex-col gap-2">
            <div className="flex items-center justify-between text-xs">
              <span className="font-bold text-primary">Preparación empresarial</span>
              <span className="text-on-surface-muted">{s.readiness_label}</span>
            </div>
            <ReadinessMeter score={s.readiness_score} />
          </div>

          {s.products_services.length > 0 && (
            <div>
              <h3 className="text-xs font-bold text-primary mb-2">Productos y servicios</h3>
              <div className="flex flex-wrap gap-1.5">
                {s.products_services.map((p) => (
                  <span key={p} className="bg-surface border border-outline text-on-surface-variant px-2 py-0.5 rounded-full text-[11px]">{p}</span>
                ))}
              </div>
            </div>
          )}

          <div>
            <h3 className="text-xs font-bold text-primary mb-2">Certificaciones declaradas</h3>
            {s.certifications.length ? (
              <div className="flex flex-wrap gap-1.5">
                {s.certifications.map((c) => (
                  <span key={c} className="inline-flex items-center gap-1 bg-secondary-container text-on-secondary-container px-2 py-0.5 rounded-full text-[11px] font-medium">
                    <BadgeCheck className="size-3" /> {c}
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-on-surface-muted">Sin certificaciones declaradas.</p>
            )}
          </div>

          {docs.length > 0 && (
            <div>
              <h3 className="text-xs font-bold text-primary mb-2">Documentos declarados</h3>
              <ul className="flex flex-col divide-y divide-outline border border-outline rounded-lg overflow-hidden">
                {docs.map(([name, val]) => (
                  <li key={name} className="flex items-center justify-between px-3 py-2 text-xs bg-surface-card">
                    <span className="inline-flex items-center gap-1.5 text-on-surface-variant"><FileText className="size-3.5" />{name}</span>
                    <span className={`font-semibold ${val === true ? "text-secondary" : val === false ? "text-error" : "text-warning"}`}>
                      {val === true ? "Sí" : val === false ? "No" : "Desconocido"}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <p className="text-[11px] text-on-surface-muted bg-warning-container/50 border border-warning/20 rounded-lg px-3 py-2">
            {s.verification_status || "Información declarada"} · Verificación documental (SUNAT, REMYPE, licencia) prevista en Fase 2.
          </p>
        </div>

        <div className="mt-auto sticky bottom-0 bg-surface-card border-t border-outline p-4 grid grid-cols-2 gap-2">
          <Link
            to={`/gaps?supplierId=${s.id}&demandId=1`}
            className="inline-flex items-center justify-center gap-1.5 border border-outline hover:border-primary text-primary px-3 py-2.5 rounded-lg text-xs font-semibold"
          >
            <ShieldAlert className="size-4" /> Ver brechas
          </Link>
          <Link
            to="/demands/1/matching"
            className="inline-flex items-center justify-center gap-1.5 bg-primary hover:bg-primary-hover text-white px-3 py-2.5 rounded-lg text-xs font-semibold"
          >
            <Handshake className="size-4 text-accent" /> Ver en matching
          </Link>
        </div>
      </aside>
    </div>
  );
};

/* ---------- Página ---------- */

export const SuppliersDirectoryPage: React.FC = () => {
  const [allSuppliers, setAllSuppliers] = useState<SupplierProfile[]>([]);
  const [catalogs, setCatalogs] = useState<Catalogs | null>(null);
  const [category, setCategory] = useState("");
  const [district, setDistrict] = useState("");
  const [onlyCollab, setOnlyCollab] = useState(false);
  const [search, setSearch] = useState("");
  const [searchParams, setSearchParams] = useSearchParams();
  const initialView = searchParams.get("view");
  const [view, setViewState] = useState<ViewMode>(
    initialView === "grid" || initialView === "category" ? initialView : "table"
  );
  const setView = (v: ViewMode) => {
    setViewState(v);
    setSearchParams(v === "table" ? {} : { view: v }, { replace: true });
  };
  const [sortKey, setSortKey] = useState<SortKey>("readiness_score");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<SupplierProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadSuppliers = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [cat, list] = await Promise.all([api.getCatalogs(), api.listSuppliers()]);
      setCatalogs(cat);
      setAllSuppliers(list);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Error cargando proveedores.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadSuppliers();
  }, [loadSuppliers]);

  // Filtros sin categoría (para que los contadores de cada chip sean reales)
  const baseFiltered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return allSuppliers.filter((s) => {
      if (district && s.district !== district) return false;
      if (onlyCollab && !s.accepts_collaboration) return false;
      if (term) {
        const hay = [s.commercial_name, s.description, s.category, ...(s.products_services || [])].join(" ").toLowerCase();
        if (!hay.includes(term)) return false;
      }
      return true;
    });
  }, [allSuppliers, district, onlyCollab, search]);

  const categoryCounts = useMemo(() => {
    const map = new Map<string, number>();
    baseFiltered.forEach((s) => map.set(s.category, (map.get(s.category) || 0) + 1));
    return map;
  }, [baseFiltered]);

  const filtered = useMemo(() => {
    const list = category ? baseFiltered.filter((s) => s.category === category) : baseFiltered;
    const dir = sortDir === "asc" ? 1 : -1;
    return [...list].sort((a, b) => {
      const va = a[sortKey];
      const vb = b[sortKey];
      if (typeof va === "number" && typeof vb === "number") return (va - vb) * dir;
      return String(va).localeCompare(String(vb), "es") * dir;
    });
  }, [baseFiltered, category, sortKey, sortDir]);

  useEffect(() => setPage(1), [category, district, onlyCollab, search, view]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const pageItems = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const grouped = useMemo(() => {
    const map = new Map<string, SupplierProfile[]>();
    filtered.forEach((s) => {
      if (!map.has(s.category)) map.set(s.category, []);
      map.get(s.category)!.push(s);
    });
    return [...map.entries()].sort((a, b) => b[1].length - a[1].length);
  }, [filtered]);

  const kpis = useMemo(() => {
    const collab = filtered.filter((s) => s.accepts_collaboration).length;
    const ready = filtered.filter((s) => s.readiness_score >= 80).length;
    return {
      total: filtered.length,
      collabPct: filtered.length ? Math.round((collab / filtered.length) * 100) : 0,
      ready,
      districts: new Set(filtered.map((s) => s.district)).size,
    };
  }, [filtered]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else {
      setSortKey(key);
      setSortDir(key === "commercial_name" || key === "category" || key === "district" ? "asc" : "desc");
    }
  };

  const hasFilters = Boolean(category || district || onlyCollab || search);
  const clearFilters = () => {
    setCategory("");
    setDistrict("");
    setOnlyCollab(false);
    setSearch("");
  };

  const SortHeader: React.FC<{ k: SortKey; label: string; align?: "left" | "right" }> = ({ k, label, align = "left" }) => {
    const active = sortKey === k;
    const Icon = !active ? ArrowUpDown : sortDir === "asc" ? ArrowUp : ArrowDown;
    return (
      <th scope="col" className={`px-3 py-2.5 font-semibold ${align === "right" ? "text-right" : "text-left"}`}>
        <button
          type="button"
          onClick={() => toggleSort(k)}
          className={`inline-flex items-center gap-1 hover:text-primary ${active ? "text-primary" : ""}`}
        >
          {label}
          <Icon className={`size-3 ${active ? "text-terracotta" : "opacity-50"}`} />
        </button>
      </th>
    );
  };

  return (
    <AppShell
      title="Proveedores Locales"
      subtitle="Capacidades declaradas de Mollendo e Islay, listas para matching individual o agrupaciones."
    >
      {/* KPIs compactos */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-5">
        {[
          { label: "Proveedores visibles", value: kpis.total, icon: Users, tone: "text-primary" },
          { label: "Aceptan agruparse", value: `${kpis.collabPct}%`, icon: Handshake, tone: "text-secondary" },
          { label: "Listos (≥80 pts)", value: kpis.ready, icon: BadgeCheck, tone: "text-terracotta" },
          { label: "Distritos cubiertos", value: kpis.districts, icon: MapPin, tone: "text-on-accent-container" },
        ].map((k) => (
          <div key={k.label} className="bg-surface-card border border-outline rounded-xl px-4 py-3 flex items-center gap-3">
            <div className="size-9 rounded-lg bg-surface border border-outline flex items-center justify-center">
              <k.icon className={`size-4 ${k.tone}`} />
            </div>
            <div>
              <p className="font-mono text-xl font-bold text-primary tabular-nums leading-none">{k.value}</p>
              <p className="text-[11px] text-on-surface-muted mt-1">{k.label}</p>
            </div>
          </div>
        ))}
      </div>

      {/* Chips de categoría (opciones elegibles) */}
      <div className="mb-3 -mx-1 px-1 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:thin]" role="tablist" aria-label="Filtrar por categoría">
        <button
          type="button"
          role="tab"
          aria-selected={category === ""}
          onClick={() => setCategory("")}
          className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold border transition-colors ${
            category === "" ? "bg-primary text-white border-primary" : "bg-surface-card text-on-surface-variant border-outline hover:border-primary/40"
          }`}
        >
          Todas
          <span className={`font-mono text-[10px] px-1.5 rounded-full ${category === "" ? "bg-white/15" : "bg-surface-subtle"}`}>{baseFiltered.length}</span>
        </button>
        {(catalogs?.categories || []).filter((c) => categoryCounts.get(c) || category === c).map((c) => {
          const count = categoryCounts.get(c) || 0;
          const { icon: Icon } = categoryMeta(c);
          const active = category === c;
          return (
            <button
              key={c}
              type="button"
              role="tab"
              aria-selected={active}
              disabled={count === 0}
              onClick={() => setCategory(active ? "" : c)}
              className={`shrink-0 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold border transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                active ? "bg-primary text-white border-primary" : "bg-surface-card text-on-surface-variant border-outline hover:border-primary/40"
              }`}
            >
              <Icon className={`size-3.5 ${active ? "text-accent" : "text-terracotta"}`} />
              {c}
              <span className={`font-mono text-[10px] px-1.5 rounded-full ${active ? "bg-white/15" : "bg-surface-subtle"}`}>{count}</span>
            </button>
          );
        })}
      </div>

      {/* Barra de herramientas */}
      <div className="bg-surface-card border border-outline rounded-xl p-3 mb-5 flex flex-wrap items-center gap-2.5">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="size-4 text-on-surface-muted absolute left-3 top-2.5" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar por nombre, servicio o producto…"
            className="w-full rounded-lg border border-outline bg-surface pl-9 pr-3 py-2 text-xs focus:outline-none focus:border-primary"
          />
        </div>
        <select
          value={district}
          onChange={(e) => setDistrict(e.target.value)}
          aria-label="Distrito"
          className="rounded-lg border border-outline bg-surface px-3 py-2 text-xs font-medium"
        >
          <option value="">Todos los distritos</option>
          {(catalogs?.districts || []).map((d) => (
            <option key={d} value={d}>{d}</option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => setOnlyCollab((v) => !v)}
          aria-pressed={onlyCollab}
          className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold border transition-colors ${
            onlyCollab ? "bg-secondary-container text-on-secondary-container border-secondary/40" : "bg-surface text-on-surface-variant border-outline"
          }`}
        >
          <Handshake className="size-3.5" /> Aceptan agruparse
        </button>
        {hasFilters && (
          <button type="button" onClick={clearFilters} className="text-xs font-semibold text-terracotta hover:underline px-1">
            Limpiar filtros
          </button>
        )}

        <div className="ml-auto inline-flex rounded-lg border border-outline bg-surface p-0.5" role="group" aria-label="Modo de vista">
          {VIEW_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setView(opt.id)}
              aria-pressed={view === opt.id}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                view === opt.id ? "bg-surface-card text-primary shadow-sm border border-outline" : "text-on-surface-variant hover:text-primary border border-transparent"
              }`}
            >
              <opt.icon className="size-3.5" />
              <span className="hidden sm:inline">{opt.label}</span>
            </button>
          ))}
        </div>
      </div>

      {loading && (
        <div className="flex flex-col gap-2 animate-pulse">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div key={i} className="h-12 bg-surface-card border border-outline rounded-lg" />
          ))}
        </div>
      )}

      {!loading && error && (
        <div className="bg-error-container border border-error/30 text-error p-4 rounded-xl flex items-center gap-2 text-sm">
          <AlertCircle className="size-4" />
          <span>{error}</span>
          <button type="button" onClick={loadSuppliers} className="ml-auto text-xs font-semibold underline">Reintentar</button>
        </div>
      )}

      {!loading && !error && filtered.length === 0 && (
        <div className="bg-surface-card border border-dashed border-outline-strong rounded-xl p-10 text-center flex flex-col items-center gap-2">
          <Search className="size-6 text-on-surface-muted" />
          <p className="text-sm font-semibold text-primary">Sin resultados para estos filtros</p>
          <button type="button" onClick={clearFilters} className="text-xs font-semibold text-terracotta hover:underline">Limpiar filtros</button>
        </div>
      )}

      {/* ===== VISTA TABLA (10 por página) ===== */}
      {!loading && !error && filtered.length > 0 && view === "table" && (
        <div className="bg-surface-card border border-outline rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="bg-surface text-on-surface-muted border-b border-outline">
                <tr>
                  <th scope="col" className="px-3 py-2.5 text-left font-semibold w-10">#</th>
                  <SortHeader k="commercial_name" label="Proveedor" />
                  <SortHeader k="category" label="Categoría" />
                  <SortHeader k="district" label="Distrito" />
                  <SortHeader k="max_capacity" label="Capacidad" align="right" />
                  <SortHeader k="reference_price_pen" label="Precio ref." align="right" />
                  <SortHeader k="experience_years" label="Exp." align="right" />
                  <SortHeader k="readiness_score" label="Preparación" />
                  <th scope="col" className="px-3 py-2.5 text-left font-semibold">Agrupación</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-outline">
                {pageItems.map((s, i) => (
                  <tr
                    key={s.id}
                    onClick={() => setSelected(s)}
                    className="hover:bg-surface cursor-pointer transition-colors"
                  >
                    <td className="px-3 py-3 font-mono text-on-surface-muted tabular-nums">{(page - 1) * PAGE_SIZE + i + 1}</td>
                    <td className="px-3 py-3">
                      <div className="font-semibold text-primary text-[13px]">{s.commercial_name}</div>
                      <div className="inline-flex items-center gap-1 text-[11px] text-on-surface-muted">
                        <span className={`size-1.5 rounded-full ${availabilityDot(s.availability)}`} />
                        {availabilityLabel(s.availability)}
                      </div>
                    </td>
                    <td className="px-3 py-3"><CategoryBadge category={s.category} compact /></td>
                    <td className="px-3 py-3 text-on-surface-variant whitespace-nowrap">{s.district}</td>
                    <td className="px-3 py-3 text-right whitespace-nowrap">
                      <span className="font-mono font-bold text-primary tabular-nums">{s.max_capacity}</span>
                      <span className="text-on-surface-muted ml-1">{s.capacity_unit}</span>
                    </td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums text-primary whitespace-nowrap">{formatSoles(s.reference_price_pen)}</td>
                    <td className="px-3 py-3 text-right font-mono tabular-nums text-on-surface-variant">{s.experience_years}a</td>
                    <td className="px-3 py-3"><ReadinessMeter score={s.readiness_score} /></td>
                    <td className="px-3 py-3">
                      {s.accepts_collaboration ? (
                        <span className="inline-flex items-center gap-1 text-secondary font-semibold"><Handshake className="size-3.5" />Sí</span>
                      ) : (
                        <span className="text-on-surface-muted">No</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-t border-outline bg-surface text-xs">
            <span className="text-on-surface-muted">
              Mostrando <strong className="text-primary">{(page - 1) * PAGE_SIZE + 1}–{Math.min(page * PAGE_SIZE, filtered.length)}</strong> de {filtered.length} · clic en una fila para ver el perfil
            </span>
            <div className="inline-flex items-center gap-1">
              <button type="button" disabled={page === 1} onClick={() => setPage((p) => p - 1)} className="p-1.5 rounded-md border border-outline disabled:opacity-40" aria-label="Página anterior">
                <ChevronLeft className="size-3.5" />
              </button>
              {Array.from({ length: totalPages }, (_, i) => i + 1).map((n) => (
                <button
                  key={n}
                  type="button"
                  onClick={() => setPage(n)}
                  className={`min-w-7 h-7 rounded-md font-mono font-semibold ${n === page ? "bg-primary text-white" : "border border-outline text-on-surface-variant"}`}
                >
                  {n}
                </button>
              ))}
              <button type="button" disabled={page === totalPages} onClick={() => setPage((p) => p + 1)} className="p-1.5 rounded-md border border-outline disabled:opacity-40" aria-label="Página siguiente">
                <ChevronRight className="size-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ===== VISTA GRILLA ===== */}
      {!loading && !error && filtered.length > 0 && view === "grid" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((s) => (
            <SupplierCard key={s.id} s={s} onOpen={() => setSelected(s)} />
          ))}
        </div>
      )}

      {/* ===== VISTA POR CATEGORÍA (filas horizontales 10×1) ===== */}
      {!loading && !error && filtered.length > 0 && view === "category" && (
        <div className="flex flex-col gap-6">
          {grouped.map(([cat, items]) => {
            const { icon: Icon, tone } = categoryMeta(cat);
            const capacity = items.reduce((acc, s) => acc + s.max_capacity, 0);
            const units = [...new Set(items.map((s) => s.capacity_unit))];
            return (
              <section key={cat} className="flex flex-col gap-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className={`size-8 rounded-lg flex items-center justify-center ${tone}`}>
                      <Icon className="size-4" />
                    </span>
                    <div>
                      <h2 className="font-headline text-base font-bold text-primary leading-none">{cat}</h2>
                      <p className="text-[11px] text-on-surface-muted mt-1">
                        {items.length} proveedor{items.length !== 1 && "es"}
                        {units.length === 1 && <> · capacidad sumada <strong className="font-mono text-primary">{capacity} {units[0]}</strong></>}
                      </p>
                    </div>
                  </div>
                  <button type="button" onClick={() => { setCategory(cat); setView("table"); }} className="text-xs font-semibold text-terracotta hover:underline">
                    Ver en tabla →
                  </button>
                </div>
                <div className="flex gap-3 overflow-x-auto snap-x snap-mandatory pb-2 [scrollbar-width:thin]">
                  {items.slice(0, 10).map((s) => (
                    <SupplierCard key={s.id} s={s} compact onOpen={() => setSelected(s)} />
                  ))}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {selected && <SupplierDrawer s={selected} onClose={() => setSelected(null)} />}
    </AppShell>
  );
};
