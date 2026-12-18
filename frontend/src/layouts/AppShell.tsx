import React, { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  BarChart3,
  Building2,
  ClipboardList,
  GitMerge,
  LogOut,
  Menu,
  MessageSquare,
  Play,
  ShieldAlert,
  Store,
  Users,
  X,
} from "lucide-react";
import { IslayLogo } from "@/components/IslayLogo";
import { useAuth } from "@/hooks/useAuth";

interface AppShellProps {
  title: string;
  subtitle?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}

export const AppShell: React.FC<AppShellProps> = ({
  title,
  subtitle,
  actions,
  children,
}) => {
  const { user, demoLogin, loadDemoScenario, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [demoBusy, setDemoBusy] = useState<string | null>(null);

  const handleDemoSupplier = async () => {
    setDemoBusy("supplier");
    try {
      await demoLogin("supplier");
      navigate("/supplier");
    } finally {
      setDemoBusy(null);
    }
  };

  const handleDemoCompany = async () => {
    setDemoBusy("company");
    try {
      await demoLogin("company");
      navigate("/company");
    } finally {
      setDemoBusy(null);
    }
  };

  const handleDemoScenario = async () => {
    setDemoBusy("scenario");
    try {
      const { heroDemandId } = await loadDemoScenario();
      navigate(`/demands/${heroDemandId}/matching`);
    } finally {
      setDemoBusy(null);
    }
  };

  const navItems =
    user?.role === "supplier"
      ? [
          { to: "/supplier", label: "Panel del Proveedor", icon: Store },
          { to: "/gaps", label: "Diagnóstico de Brechas", icon: ShieldAlert },
          { to: "/contacts", label: "Solicitudes Recibidas", icon: MessageSquare },
          { to: "/observatory", label: "Observatorio Territorial", icon: BarChart3 },
        ]
      : [
          { to: "/company", label: "Panel Empresarial", icon: Building2 },
          { to: "/demands/1/matching", label: "Matching Colaborativo", icon: GitMerge },
          { to: "/suppliers-directory", label: "Proveedores Locales", icon: Users },
          { to: "/gaps", label: "Diagnóstico de Brechas", icon: ShieldAlert },
          { to: "/contacts", label: "Solicitudes y Contacto", icon: MessageSquare },
          { to: "/observatory", label: "Observatorio Territorial", icon: BarChart3 },
        ];

  const isActive = (to: string) =>
    location.pathname === to ||
    (to.includes("/matching") && location.pathname.includes("/matching"));

  return (
    <div className="min-h-dvh bg-surface text-on-surface flex flex-col lg:flex-row">
      {/* Sidebar Desktop / Drawer Mobile */}
      <aside className="w-full lg:w-[252px] lg:shrink-0 lg:sticky lg:top-0 lg:h-dvh lg:self-start lg:overflow-y-auto bg-surface-card border-b lg:border-b-0 lg:border-r border-outline flex flex-col justify-between z-30">
        <div>
          <div className="px-4 h-16 border-b border-outline flex items-center justify-between">
            <Link to="/" className="focus:outline-none">
              <IslayLogo subtitle="17°01'S 72°00'W" />
            </Link>
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="lg:hidden inline-flex items-center justify-center w-9 h-9 rounded border border-outline text-primary"
              aria-label="Abrir menú de navegación"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>

          <nav
            aria-label="Navegación de plataforma"
            className={`${mobileOpen ? "flex" : "hidden"} lg:flex flex-col gap-1 p-3`}
          >
            {navItems.map((item) => {
              const Icon = item.icon;
              const active = isActive(item.to);
              return (
                <Link
                  key={item.to}
                  to={item.to}
                  onClick={() => setMobileOpen(false)}
                  className={`flex items-center gap-2.5 px-3 py-2.5 rounded-md text-sm font-medium transition-colors ${
                    active
                      ? "bg-primary-container text-primary border-l-2 border-terracotta font-semibold"
                      : "text-on-surface-variant hover:bg-surface-subtle hover:text-primary"
                  }`}
                >
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </Link>
              );
            })}

            <Link
              to="/"
              onClick={() => setMobileOpen(false)}
              className="flex items-center gap-2.5 px-3 py-2.5 rounded-md text-sm font-medium text-on-surface-muted hover:bg-surface-subtle hover:text-primary transition-colors mt-2 border-t border-outline pt-3"
            >
              <ClipboardList className="w-4 h-4 shrink-0" />
              <span>Ver Landing Page</span>
            </Link>
          </nav>
        </div>

        {/* Bloque Modo Demo Permanente */}
        <div
          className={`${
            mobileOpen ? "block" : "hidden"
          } lg:block p-3 border-t border-outline bg-surface`}
        >
          <div className="bg-surface-card border border-outline rounded-lg p-3 flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <span className="font-mono text-[11px] font-semibold text-primary">MODO DEMO</span>
              <span className="bg-warning-container text-on-warning-container px-1.5 py-0.5 rounded text-[10px] font-medium">
                Datos demostrativos
              </span>
            </div>
            <div className="flex flex-col gap-1.5">
              <button
                type="button"
                disabled={demoBusy !== null}
                onClick={handleDemoScenario}
                className="w-full inline-flex items-center justify-center gap-1.5 bg-primary text-white hover:bg-primary-hover px-2.5 py-1.5 rounded text-xs font-semibold transition-colors disabled:opacity-60"
              >
                <Play className="w-3.5 h-3.5 text-accent" />
                {demoBusy === "scenario" ? "Cargando..." : "Escenario 300 raciones"}
              </button>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  disabled={demoBusy !== null}
                  onClick={handleDemoSupplier}
                  className="inline-flex items-center justify-center gap-1 bg-surface border border-outline hover:border-outline-strong text-primary px-2 py-1.5 rounded text-[11px] font-medium transition-colors disabled:opacity-60"
                >
                  <Store className="w-3 h-3 text-terracotta" />
                  Proveedor
                </button>
                <button
                  type="button"
                  disabled={demoBusy !== null}
                  onClick={handleDemoCompany}
                  className="inline-flex items-center justify-center gap-1 bg-surface border border-outline hover:border-outline-strong text-primary px-2 py-1.5 rounded text-[11px] font-medium transition-colors disabled:opacity-60"
                >
                  <Building2 className="w-3 h-3 text-secondary" />
                  Empresa
                </button>
              </div>
            </div>

            {user ? (
              <div className="pt-2 border-t border-outline flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-primary truncate">
                    {user.display_organization || user.full_name}
                  </p>
                  <p className="text-[11px] text-on-surface-muted truncate">
                    {user.role === "supplier" ? "Rol: Proveedor" : "Rol: Empresa"}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    navigate("/auth");
                  }}
                  title="Cerrar sesión"
                  className="p-1.5 rounded border border-outline text-on-surface-variant hover:text-error hover:border-error/40 transition-colors"
                >
                  <LogOut className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <Link
                to="/auth"
                className="text-center text-xs font-semibold text-terracotta hover:underline pt-1"
              >
                Iniciar sesión o registrarme →
              </Link>
            )}
          </div>
        </div>
      </aside>

      {/* Área principal */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="bg-surface-card border-b border-outline px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="font-headline text-xl sm:text-2xl font-bold text-primary tracking-tight">
              {title}
            </h1>
            {subtitle && (
              <p className="text-sm text-on-surface-variant mt-0.5">{subtitle}</p>
            )}
          </div>
          {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
        </header>

        <main className="flex-1 p-4 sm:p-6 max-w-[1280px] w-full mx-auto animate-surface-enter">
          {children}
        </main>
      </div>
    </div>
  );
};
