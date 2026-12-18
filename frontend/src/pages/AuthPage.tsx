import React, { useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { Building2, Check, Play, Store } from "lucide-react";
import { IslayLogo } from "@/components/IslayLogo";
import { useAuth } from "@/hooks/useAuth";
import { ApiError } from "@/services/api";

const CATEGORIES = [
  "Alimentación",
  "Transporte",
  "Hospedaje",
  "Construcción",
  "Mantenimiento",
  "Limpieza",
  "Seguridad",
  "Tecnología",
  "Agricultura",
  "Logística",
  "Otros",
];

const DISTRICTS = ["Mollendo", "Matarani", "Mejía", "Punta de Bombón", "Cocachacra", "Deán Valdivia"];

export const AuthPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const initialMode = searchParams.get("mode") === "register" ? "register" : "login";
  const initialRole = searchParams.get("role") === "company" ? "company" : "supplier";

  const { login, register, demoLogin, loadDemoScenario } = useAuth();
  const navigate = useNavigate();

  const [mode, setMode] = useState<"login" | "register">(initialMode);
  const [role, setRole] = useState<"supplier" | "company">(initialRole);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [orgName, setOrgName] = useState("");
  const [ruc, setRuc] = useState("");
  const [category, setCategory] = useState("Alimentación");
  const [sector, setSector] = useState("Construcción e Infraestructura");
  const [district, setDistrict] = useState("Mollendo");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      if (mode === "login") {
        const u = await login(email, password);
        navigate(u.role === "supplier" ? "/supplier" : "/company");
      } else {
        const payload: Record<string, unknown> = {
          email,
          password,
          role,
          full_name: fullName,
          district,
        };
        if (ruc.trim()) payload.ruc = ruc.trim();
        if (role === "supplier") {
          payload.commercial_name = orgName;
          payload.category = category;
        } else {
          payload.organization_name = orgName;
          payload.sector = sector;
        }
        const u = await register(payload);
        navigate(u.role === "supplier" ? "/supplier" : "/company");
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "No se pudo completar la operación.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemo = async (target: "supplier" | "company" | "scenario") => {
    setError(null);
    setSubmitting(true);
    try {
      if (target === "scenario") {
        const { heroDemandId } = await loadDemoScenario();
        navigate(`/demands/${heroDemandId}/matching`);
      } else {
        await demoLogin(target);
        navigate(target === "supplier" ? "/supplier" : "/company");
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Error al cargar el modo demo.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen grid grid-cols-1 lg:grid-cols-2 bg-surface">
      {/* Mitad izquierda — Identidad Mollendo */}
      <div className="bg-primary text-white p-8 lg:p-12 flex flex-col justify-between relative overflow-hidden border-b-4 lg:border-b-0 lg:border-r-4 border-terracotta">
        <svg
          className="pointer-events-none absolute inset-0 w-full h-full opacity-[0.07]"
          viewBox="0 0 600 800"
          fill="none"
          aria-hidden="true"
        >
          <path d="M-20 180 C 180 140, 320 260, 620 200" stroke="#FFFFFF" strokeWidth="1.5" />
          <path d="M-20 320 C 200 280, 340 400, 620 340" stroke="#06B6D4" strokeWidth="1.5" />
          <path d="M-20 480 C 220 430, 360 540, 620 480" stroke="#C85A32" strokeWidth="1.5" />
          <circle cx="480" cy="640" r="140" stroke="#06B6D4" strokeDasharray="5 6" />
        </svg>

        <div className="relative flex flex-col gap-10">
          <Link to="/">
            <IslayLogo inverted subtitle="MOLLENDO · MATARANI · MEJÍA · PUNTA DE BOMBÓN" />
          </Link>

          <div className="flex flex-col gap-4 max-w-md">
            <span className="font-mono text-xs text-accent">17°01&apos;S 72°00&apos;W · PROVINCIA DE ISLAY</span>
            <h1 className="font-display text-3xl lg:text-4xl font-bold leading-tight">
              Conectamos capacidades locales con grandes oportunidades.
            </h1>
            <ul className="flex flex-col gap-3 text-sm text-primary-container pt-2">
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-accent shrink-0 mt-0.5" />
                <span>Registro siempre gratuito para proveedores locales de Mollendo e Islay.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-accent shrink-0 mt-0.5" />
                <span>Matching individual y colaborativo con filtro duro de requisitos obligatorios.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <Check className="w-4 h-4 text-accent shrink-0 mt-0.5" />
                <span>Construido hoy para Islay, proyectado hacia el futuro desarrollo del Megapuerto de Corío.</span>
              </li>
            </ul>
          </div>
        </div>

        <p className="relative text-xs font-mono text-primary-container/80 pt-8">
          MVP Innovathon Mollendo 2026 · Contraseñas hasheadas · Sin validación SUNAT ficticia.
        </p>
      </div>

      {/* Mitad derecha — Formulario y Modo Demo */}
      <div className="p-6 sm:p-10 flex items-center justify-center">
        <div className="w-full max-w-md bg-surface-card border border-outline rounded-xl p-6 sm:p-8 flex flex-col gap-6">
          <div className="grid grid-cols-2 bg-surface p-1 rounded-lg border border-outline">
            <button
              type="button"
              onClick={() => {
                setMode("login");
                setError(null);
              }}
              className={`py-2 rounded-md text-sm font-semibold transition-colors ${
                mode === "login" ? "bg-primary text-white" : "text-on-surface-variant hover:text-primary"
              }`}
            >
              Iniciar sesión
            </button>
            <button
              type="button"
              onClick={() => {
                setMode("register");
                setError(null);
              }}
              className={`py-2 rounded-md text-sm font-semibold transition-colors ${
                mode === "register" ? "bg-primary text-white" : "text-on-surface-variant hover:text-primary"
              }`}
            >
              Crear cuenta
            </button>
          </div>

          {error && (
            <div className="bg-error-container border border-error/30 text-error text-sm rounded-lg px-3.5 py-2.5">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {mode === "register" && (
              <>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setRole("supplier")}
                    className={`p-3 rounded-lg border text-left transition-colors ${
                      role === "supplier"
                        ? "border-terracotta bg-terracotta-container/60"
                        : "border-outline bg-surface hover:border-outline-strong"
                    }`}
                  >
                    <Store className="w-4 h-4 text-terracotta mb-1" />
                    <p className="text-xs font-bold text-primary">Proveedor Local</p>
                    <p className="text-[11px] text-on-surface-variant">Siempre gratis</p>
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole("company")}
                    className={`p-3 rounded-lg border text-left transition-colors ${
                      role === "company"
                        ? "border-secondary bg-secondary-container/60"
                        : "border-outline bg-surface hover:border-outline-strong"
                    }`}
                  >
                    <Building2 className="w-4 h-4 text-secondary mb-1" />
                    <p className="text-xs font-bold text-primary">Empresa Contratante</p>
                    <p className="text-[11px] text-on-surface-variant">Publica demandas</p>
                  </button>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-primary mb-1">Nombre completo</label>
                  <input
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Ej. María Quispe Delgado"
                    className="w-full rounded-md border border-outline bg-surface px-3 py-2 text-sm focus:border-primary focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-primary mb-1">
                    {role === "supplier" ? "Nombre comercial del negocio" : "Nombre de la empresa"}
                  </label>
                  <input
                    required
                    value={orgName}
                    onChange={(e) => setOrgName(e.target.value)}
                    placeholder={role === "supplier" ? "Ej. Restaurante Brisa Marina" : "Ej. Constructora Islay S.A.C."}
                    className="w-full rounded-md border border-outline bg-surface px-3 py-2 text-sm focus:border-primary focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-primary mb-1">RUC (11 dígitos)</label>
                    <input
                      required={role === "supplier"}
                      maxLength={11}
                      value={ruc}
                      onChange={(e) => setRuc(e.target.value.replace(/\D/g, ""))}
                      placeholder="20601234567"
                      className="w-full rounded-md border border-outline bg-surface px-3 py-2 text-sm font-mono focus:border-primary focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-primary mb-1">Distrito</label>
                    <select
                      value={district}
                      onChange={(e) => setDistrict(e.target.value)}
                      className="w-full rounded-md border border-outline bg-surface px-3 py-2 text-sm focus:border-primary focus:outline-none"
                    >
                      {DISTRICTS.map((d) => (
                        <option key={d} value={d}>
                          {d}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {role === "supplier" ? (
                  <div>
                    <label className="block text-xs font-semibold text-primary mb-1">Categoría económica</label>
                    <select
                      value={category}
                      onChange={(e) => setCategory(e.target.value)}
                      className="w-full rounded-md border border-outline bg-surface px-3 py-2 text-sm focus:border-primary focus:outline-none"
                    >
                      {CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                ) : (
                  <div>
                    <label className="block text-xs font-semibold text-primary mb-1">Sector económico</label>
                    <input
                      value={sector}
                      onChange={(e) => setSector(e.target.value)}
                      className="w-full rounded-md border border-outline bg-surface px-3 py-2 text-sm focus:border-primary focus:outline-none"
                    />
                  </div>
                )}
              </>
            )}

            <div>
              <label className="block text-xs font-semibold text-primary mb-1">Correo electrónico</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="correo@ejemplo.pe"
                className="w-full rounded-md border border-outline bg-surface px-3 py-2 text-sm focus:border-primary focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-primary mb-1">Contraseña</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Mínimo 6 caracteres"
                className="w-full rounded-md border border-outline bg-surface px-3 py-2 text-sm focus:border-primary focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full bg-primary text-white hover:bg-primary-hover py-2.5 rounded-md text-sm font-semibold transition-colors disabled:opacity-60"
            >
              {submitting
                ? "Procesando..."
                : mode === "login"
                ? "Ingresar a Islay Connect"
                : "Crear cuenta y entrar"}
            </button>
          </form>

          {/* Modo Demo Rápido */}
          <div className="border-t border-outline pt-5 flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <span className="font-mono text-xs font-semibold text-primary">
                MODO DEMO (&lt; 3 MINUTOS)
              </span>
              <span className="bg-warning-container text-on-warning-container px-2 py-0.5 rounded text-[11px] font-medium">
                Datos demostrativos
              </span>
            </div>

            <button
              type="button"
              disabled={submitting}
              onClick={() => handleDemo("scenario")}
              className="w-full inline-flex items-center justify-center gap-2 bg-accent-container border border-accent text-on-accent-container hover:bg-accent/25 py-2.5 px-3 rounded-md text-xs font-bold transition-colors"
            >
              <Play className="w-3.5 h-3.5" />
              Cargar escenario de demostración: 300 raciones diarias
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleDemo("supplier")}
                className="inline-flex items-center justify-center gap-1.5 bg-surface border border-outline hover:border-terracotta text-primary py-2 px-2.5 rounded-md text-xs font-semibold transition-colors"
              >
                <Store className="w-3.5 h-3.5 text-terracotta" />
                Explorar como proveedor
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleDemo("company")}
                className="inline-flex items-center justify-center gap-1.5 bg-surface border border-outline hover:border-secondary text-primary py-2 px-2.5 rounded-md text-xs font-semibold transition-colors"
              >
                <Building2 className="w-3.5 h-3.5 text-secondary" />
                Explorar como empresa
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
