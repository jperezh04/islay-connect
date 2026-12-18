import React, { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  ArrowRight,
  Building2,
  Check,
  MapPin,
  Play,
  ShieldCheck,
  Store,
} from "lucide-react";
import { IslayLogo } from "@/components/IslayLogo";
import { CastilloCorioScene } from "@/components/illustrations/CastilloCorioScene";
import { useAuth } from "@/hooks/useAuth";

export const LandingPage: React.FC = () => {
  const { loadDemoScenario, demoLogin } = useAuth();
  const navigate = useNavigate();
  const [busy, setBusy] = useState<string | null>(null);
  const [highlightedNode, setHighlightedNode] = useState<number>(0);

  const previewMembers = [
    {
      name: "Restaurante Puerto Bravo",
      district: "Mollendo",
      capacity: "120 · 40%",
      score: "83.0 → 98.0",
      color: "bg-primary",
      width: "40%",
    },
    {
      name: "Catering Sabores de Islay",
      district: "Mollendo",
      capacity: "100 · 33.3%",
      score: "80.3 → 97.0",
      color: "bg-secondary",
      width: "33.33%",
    },
    {
      name: "Comedor Marino Mollendo",
      district: "Matarani",
      capacity: "80 · 26.7%",
      score: "73.2 → 91.5",
      color: "bg-accent",
      width: "26.67%",
    },
  ];

  const handleLaunchScenario = async () => {
    setBusy("scenario");
    try {
      const { heroDemandId } = await loadDemoScenario();
      navigate(`/demands/${heroDemandId}/matching`);
    } finally {
      setBusy(null);
    }
  };

  const handleQuickRole = async (role: "supplier" | "company") => {
    setBusy(role);
    try {
      await demoLogin(role);
      navigate(role === "supplier" ? "/supplier" : "/company");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-surface text-on-surface">
      {/* 1. Navbar */}
      <header className="sticky top-0 z-30 bg-surface-card border-b border-outline">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="shrink-0">
            <IslayLogo subtitle="MOLLENDO · ISLAY" />
          </Link>

          <nav aria-label="Navegación principal" className="hidden lg:flex items-center gap-6">
            <a href="#panorama" className="text-sm font-semibold text-on-surface-variant hover:text-primary transition-colors">
              Mollendo → Corío
            </a>
            <a href="#como-funciona" className="text-sm font-semibold text-on-surface-variant hover:text-primary transition-colors">
              Matching Colaborativo
            </a>
            <Link to="/observatory" className="text-sm font-semibold text-on-surface-variant hover:text-primary transition-colors">
              Observatorio
            </Link>
            <a href="#trabajo-futuro" className="text-sm font-semibold text-on-surface-variant hover:text-primary transition-colors">
              Trabajo Futuro
            </a>
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              disabled={busy !== null}
              onClick={handleLaunchScenario}
              className="inline-flex items-center gap-1.5 bg-surface-card text-primary border border-outline hover:border-outline-strong hover:bg-surface-subtle px-3 py-2 rounded text-sm font-semibold transition-colors disabled:opacity-60"
            >
              <Play className="w-3.5 h-3.5 text-terracotta" />
              {busy === "scenario" ? "Cargando..." : "Modo Demo"}
            </button>
            <Link
              to="/auth"
              className="inline-flex items-center bg-primary text-white hover:bg-primary-hover px-4 py-2 rounded text-sm font-semibold transition-colors"
            >
              Ingresar
            </Link>
          </div>
        </div>
      </header>

      <main className="flex-1">
        {/* 2. Hero Asimétrico */}
        <section className="relative overflow-hidden border-b border-outline bg-surface">
          <svg
            className="pointer-events-none absolute inset-0 w-full h-full opacity-[0.045]"
            viewBox="0 0 1280 680"
            fill="none"
            aria-hidden="true"
            preserveAspectRatio="xMidYMid slice"
          >
            <path d="M-40 140C180 120 320 210 540 190C760 170 920 80 1320 130" stroke="#0B2545" strokeWidth="1.5" />
            <path d="M-40 215C210 190 380 285 610 255C840 225 1000 135 1320 195" stroke="#0F5C58" strokeWidth="1.5" />
            <path d="M-40 315C260 285 460 375 710 340C960 305 1100 225 1320 290" stroke="#C85A32" strokeWidth="1.5" />
            <circle cx="980" cy="230" r="150" stroke="#0B2545" strokeWidth="1" strokeDasharray="4 6" />
            <circle cx="980" cy="230" r="230" stroke="#0F5C58" strokeWidth="1" strokeDasharray="4 6" />
          </svg>

          <div className="relative max-w-[1200px] mx-auto px-4 sm:px-6 py-12 lg:py-16">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
              <div className="lg:col-span-6 flex flex-col items-start gap-6">
                <span className="inline-flex items-center gap-2 bg-terracotta-container border border-terracotta/60 text-on-terracotta-container px-3 py-1 rounded-full font-mono text-xs font-medium">
                  <span className="w-2 h-2 rounded-full bg-terracotta" />
                  MOLLENDO, ISLAY · 17°01&apos;S 72°00&apos;W
                </span>

                <div className="flex flex-col gap-3">
                  <h1 className="font-display text-3xl sm:text-4xl lg:text-[46px] lg:leading-[52px] font-bold tracking-tight text-primary">
                    El desarrollo de Mollendo e Islay comienza conectando lo que tenemos con lo que necesitamos.
                  </h1>
                  <p className="text-base sm:text-[17px] leading-relaxed text-on-surface-variant max-w-prose">
                    Conectamos capacidades locales con grandes oportunidades empresariales mediante{" "}
                    <strong className="text-primary font-semibold">Matching Colaborativo algorítmico</strong>,
                    fortaleciendo hoy la economía de Islay y preparando capacidades hacia el futuro desarrollo del Megapuerto de Corío.
                  </p>
                </div>

                <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-3 w-full sm:w-auto">
                  <Link
                    to="/auth?mode=register&role=supplier"
                    className="inline-flex items-center justify-center gap-2 bg-primary text-white hover:bg-primary-hover px-5 py-3 rounded text-sm font-semibold transition-colors"
                  >
                    <Store className="w-4 h-4" />
                    Registrarme como Proveedor (Gratis)
                  </Link>
                  <Link
                    to="/auth?mode=register&role=company"
                    className="inline-flex items-center justify-center gap-2 bg-secondary text-white hover:bg-secondary-hover px-5 py-3 rounded text-sm font-semibold transition-colors"
                  >
                    <Building2 className="w-4 h-4" />
                    Ingresar como Empresa
                  </Link>
                </div>

                <div className="flex flex-wrap items-center gap-4 pt-1">
                  <button
                    type="button"
                    onClick={handleLaunchScenario}
                    disabled={busy !== null}
                    className="inline-flex items-center gap-1.5 text-sm font-semibold text-on-terracotta-container hover:text-primary transition-colors"
                  >
                    Probar escenario demo de 300 raciones
                    <ArrowRight className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickRole("supplier")}
                    disabled={busy !== null}
                    className="text-xs font-mono text-on-surface-variant hover:text-primary underline underline-offset-4"
                  >
                    Explorar como Proveedor
                  </button>
                  <button
                    type="button"
                    onClick={() => handleQuickRole("company")}
                    disabled={busy !== null}
                    className="text-xs font-mono text-on-surface-variant hover:text-primary underline underline-offset-4"
                  >
                    Explorar como Empresa
                  </button>
                </div>
              </div>

              {/* Derecha: Tarjeta viva de Matching Colaborativo */}
              <div className="lg:col-span-6">
                <article className="bg-surface-card border border-outline rounded-xl p-5 sm:p-6 flex flex-col gap-4">
                  <div className="bg-surface border border-outline rounded-lg px-3.5 py-2.5 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <MapPin className="w-4 h-4 text-terracotta shrink-0" />
                      <span className="font-mono text-xs text-primary">Matarani — Mollendo — Mejía</span>
                    </div>
                    <span className="bg-warning-container text-on-warning-container px-2 py-0.5 rounded text-xs font-medium">
                      Datos demostrativos
                    </span>
                  </div>

                  <header className="border-b border-outline pb-3.5">
                    <h2 className="font-headline text-xl font-bold text-primary">
                      300 raciones/día · Mollendo
                    </h2>
                    <div className="flex flex-wrap items-center gap-2 mt-2">
                      <span className="inline-flex items-center gap-1 bg-secondary-container text-on-secondary-container px-2.5 py-0.5 rounded-full text-xs font-medium">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        Filtro duro: Sanidad + BPM
                      </span>
                      <span className="font-mono text-xs text-on-surface-variant tabular-nums">
                        Ref. S/ 4,500/día · Pago 15d (Ley 31362)
                      </span>
                    </div>
                  </header>

                  <div className="flex flex-col gap-2">
                    {previewMembers.map((m, idx) => (
                      <button
                        key={m.name}
                        type="button"
                        onMouseEnter={() => setHighlightedNode(idx)}
                        onClick={() => setHighlightedNode(idx)}
                        className={`text-left border rounded-md p-3 flex items-center justify-between gap-3 transition-colors ${
                          highlightedNode === idx
                            ? "border-primary bg-primary-container/40"
                            : "border-outline bg-surface hover:border-outline-strong"
                        }`}
                      >
                        <div className="flex items-center gap-2.5">
                          <span className={`w-2.5 h-2.5 rounded-sm ${m.color} shrink-0`} />
                          <div>
                            <p className="text-sm font-semibold text-primary">{m.name}</p>
                            <p className="text-xs text-on-surface-variant">
                              {m.district} · Información declarada · Score {m.score}
                            </p>
                          </div>
                        </div>
                        <span className="font-mono text-xs font-semibold text-primary tabular-nums shrink-0">
                          {m.capacity}
                        </span>
                      </button>
                    ))}
                  </div>

                  <div className="w-full h-3 bg-surface-subtle rounded-full overflow-hidden flex gap-0.5">
                    {previewMembers.map((m, idx) => (
                      <div
                        key={m.name}
                        className={`h-full ${m.color} animate-segment-grow transition-opacity`}
                        style={{
                          width: m.width,
                          animationDelay: `${idx * 120}ms`,
                          opacity: highlightedNode === idx ? 1 : 0.82,
                        }}
                      />
                    ))}
                  </div>

                  <div className="bg-accent-container border border-accent rounded-lg px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-on-accent-container">
                      <span className="w-2 h-2 rounded-full bg-accent" />
                      <span className="font-mono text-xs font-semibold tabular-nums">
                        100% Cobertura · 0 Excedente
                      </span>
                    </div>
                    <span className="font-mono text-xs font-semibold text-on-accent-container tabular-nums">
                      Score grupal 95.9/100
                    </span>
                  </div>
                </article>
              </div>
            </div>
          </div>
        </section>

        {/* 3. Escena 3D Ortogonal: Corredor Matarani (NO) ← Mollendo Centro → Valle de Tambo & Corío (SE) */}
        <section id="panorama" className="border-b border-outline bg-surface-card">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12 lg:py-16 flex flex-col gap-6">
            <div className="flex flex-col gap-2 max-w-3xl">
              <span className="font-mono text-xs text-terracotta font-semibold">
                MOLLENDO (&ldquo;PUERTO BRAVO&rdquo;) · EJE ARTICULADOR DE LA PROVINCIA DE ISLAY
              </span>
              <h2 className="font-headline text-2xl sm:text-3xl font-bold text-primary tracking-tight">
                En el centro del corredor Matarani–Mollendo–Corío: capacidades locales listas para liderar
              </h2>
              <p className="text-sm sm:text-base text-on-surface-variant">
                Desde el legado ferroviario de la Estación Cultural, el Malecón Ratti y el Castillo Forga
                hasta las empresas locales de hoy, Mollendo está a solo 14 km del Puerto de Matarani y
                conectada con el Valle de Tambo y la zona proyectada de Corío. Partimos de la hipótesis
                de desconexión comercial (por validar en campo) para demostrar que, articuladas en consorcios,
                las MYPES mollendinas sí tienen escala para competir por grandes contratos.
              </p>
            </div>

            <CastilloCorioScene />
          </div>
        </section>

        {/* 4. Comparativa: Portales 1 a 1 vs Matching Colaborativo */}
        <section id="como-funciona" className="border-b border-outline bg-surface">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12 lg:py-16 flex flex-col gap-8">
            <div className="flex flex-col gap-2 max-w-2xl">
              <h2 className="font-headline text-2xl sm:text-3xl font-bold text-primary tracking-tight">
                Por qué el matching colaborativo supera la licitación 1 a 1
              </h2>
              <p className="text-sm sm:text-base text-on-surface-variant">
                Un proveedor local competitivo en calidad no debería quedar fuera solo por volumen individual.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <article className="bg-surface-card border border-outline rounded-lg p-6 flex flex-col gap-4">
                <header className="flex items-center justify-between gap-2 border-b border-outline pb-4">
                  <h3 className="font-headline text-lg font-bold text-on-surface-variant">
                    Portales tradicionales 1 a 1
                  </h3>
                  <span className="bg-surface-subtle border border-outline text-on-surface-variant px-2.5 py-0.5 rounded font-mono text-xs">
                    Exclusión por volumen
                  </span>
                </header>
                <p className="text-sm text-on-surface-variant">
                  Ante una demanda de 300 raciones diarias, un restaurante local con capacidad de 120 raciones
                  queda descartado automáticamente, aunque cumpla sanidad, BPM y ubicación en Mollendo.
                </p>
                <div className="mt-auto bg-surface border border-outline rounded-md p-3.5 flex items-center justify-between">
                  <span className="font-mono text-xs text-on-surface-variant tabular-nums">120 &lt; 300 raciones</span>
                  <span className="bg-error text-white px-2.5 py-0.5 rounded text-xs font-semibold">Descartado</span>
                </div>
              </article>

              <article className="bg-surface-card border border-accent rounded-lg p-6 flex flex-col gap-4">
                <header className="flex items-center justify-between gap-2 border-b border-outline pb-4">
                  <h3 className="font-headline text-lg font-bold text-primary">
                    Islay Connect · Matching Colaborativo
                  </h3>
                  <span className="bg-accent-container text-on-accent-container px-2.5 py-0.5 rounded font-mono text-xs font-semibold">
                    Articulación 100%
                  </span>
                </header>
                <p className="text-sm text-on-surface-variant">
                  Aplica primero el filtro duro de requisitos obligatorios, diagnostica brechas individuales y
                  optimiza combinaciones locales (mínimo de socios y menor excedente) sin crear contratos automáticos.
                </p>
                <div className="mt-auto bg-accent-container border border-accent rounded-md p-3.5 flex items-center justify-between">
                  <span className="font-mono text-xs text-on-accent-container font-semibold tabular-nums">
                    120 + 100 + 80 = 300
                  </span>
                  <span className="bg-secondary text-white px-2.5 py-0.5 rounded text-xs font-semibold">
                    Agrupación viable
                  </span>
                </div>
              </article>
            </div>
          </div>
        </section>

        {/* 5. Beneficios bilaterales */}
        <section className="border-b border-outline bg-surface-card">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12 lg:py-16 flex flex-col gap-8">
            <h2 className="font-headline text-2xl sm:text-3xl font-bold text-primary tracking-tight">
              Beneficios bilaterales en la provincia de Islay
            </h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <article className="bg-surface border border-outline rounded-lg p-6 flex flex-col gap-4">
                <header className="flex items-center justify-between gap-2 border-b border-outline pb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-md bg-terracotta-container text-on-terracotta-container flex items-center justify-center">
                      <Store className="w-4 h-4" />
                    </div>
                    <h3 className="font-headline text-lg font-bold text-primary">Proveedores locales de Islay</h3>
                  </div>
                  <span className="bg-secondary-container text-on-secondary-container px-2.5 py-0.5 rounded-full text-xs font-semibold">
                    Siempre gratis
                  </span>
                </header>
                <ul className="flex flex-col gap-3 text-sm text-on-surface-variant">
                  <li className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-terracotta shrink-0 mt-0.5" />
                    <span>Participación gratuita en agrupaciones colaborativas para MYPES de Mollendo, Matarani, Mejía y Valle de Tambo.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-terracotta shrink-0 mt-0.5" />
                    <span>Diagnóstico de brechas frente a demanda real (diferenciando cumplido, no cumplido e información pendiente).</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-terracotta shrink-0 mt-0.5" />
                    <span>Visibilidad previa de plazos de pago alineados a la Ley N.° 31362 (≤ 30 días) antes de cotizar.</span>
                  </li>
                </ul>
              </article>

              <article className="bg-surface border border-outline rounded-lg p-6 flex flex-col gap-4">
                <header className="flex items-center justify-between gap-2 border-b border-outline pb-4">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-md bg-secondary-container text-on-secondary-container flex items-center justify-center">
                      <Building2 className="w-4 h-4" />
                    </div>
                    <h3 className="font-headline text-lg font-bold text-primary">Empresas contratantes</h3>
                  </div>
                  <span className="bg-primary-container text-primary px-2.5 py-0.5 rounded-full text-xs font-semibold">
                    SaaS B2B
                  </span>
                </header>
                <ul className="flex flex-col gap-3 text-sm text-on-surface-variant">
                  <li className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-secondary shrink-0 mt-0.5" />
                    <span>Consorcios locales calculados algorítmicamente con filtro duro de requisitos obligatorios (BPM, SCTR, MTC).</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-secondary shrink-0 mt-0.5" />
                    <span>Puntuación explicable 0–100 por variable y envío de cotizaciones conjuntas en un clic.</span>
                  </li>
                  <li className="flex items-start gap-2.5">
                    <Check className="w-4 h-4 text-secondary shrink-0 mt-0.5" />
                    <span>Observatorio Económico Territorial para visibilidad de oferta local y brechas de certificación.</span>
                  </li>
                </ul>
              </article>
            </div>
          </div>
        </section>

        {/* 6. Hoja de Ruta: Hoy vs Trabajo Futuro */}
        <section id="trabajo-futuro" className="border-b border-outline bg-surface">
          <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-12 lg:py-16 flex flex-col gap-8">
            <div className="flex flex-col gap-2 max-w-3xl">
              <h2 className="font-headline text-2xl sm:text-3xl font-bold text-primary tracking-tight">
                Hoy en Mollendo → Trabajo Futuro (Horizonte Megapuerto de Corío)
              </h2>
              <p className="text-sm sm:text-base text-on-surface-variant">
                Transparencia total entre lo que opera hoy en este MVP y la hoja de ruta de evolución futura.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <article className="bg-surface-card border border-secondary rounded-lg p-5 flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs text-on-surface-variant">Fase 1</span>
                  <span className="bg-secondary text-white px-2.5 py-0.5 rounded-full font-mono text-[11px] font-semibold">
                    ACTIVA HOY (MVP)
                  </span>
                </div>
                <h3 className="font-title text-base font-bold text-primary">Articulación provincial inmediata</h3>
                <p className="text-sm text-on-surface-variant">
                  Demandas de Mollendo, Matarani, Mejía y Valle de Tambo, Matching Individual/Colaborativo,
                  Diagnóstico de Brechas, Solicitudes de Contacto y Observatorio Territorial.
                </p>
              </article>

              <article className="bg-surface-card border border-dashed border-terracotta rounded-lg p-5 flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs text-on-surface-variant">Fase 2</span>
                  <span className="bg-terracotta-container text-on-terracotta-container px-2.5 py-0.5 rounded-full font-mono text-[11px] font-semibold">
                    TRABAJO FUTURO
                  </span>
                </div>
                <h3 className="font-title text-base font-bold text-primary">Verificación y liquidez MYPE</h3>
                <p className="text-sm text-on-surface-variant">
                  Verificación real SUNAT/REMYPE y Licencia Municipal de Islay, Consorcio-as-a-Service y
                  alianza con Factoring de Factura Negociable (Ley N.° 29623).
                </p>
              </article>

              <article className="bg-surface-card border border-dashed border-outline-strong rounded-lg p-5 flex flex-col gap-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs text-on-surface-variant">Fase 3</span>
                  <span className="bg-surface-subtle border border-outline text-on-surface-variant px-2.5 py-0.5 rounded-full font-mono text-[11px] font-semibold">
                    HORIZONTE ESTRATÉGICO
                  </span>
                </div>
                <h3 className="font-title text-base font-bold text-primary">Corredores del sur peruano</h3>
                <p className="text-sm text-on-surface-variant">
                  Escalamiento territorial ante el futuro desarrollo del Megapuerto de Corío (en proyección,
                  no construido) y réplica en proyectos portuarios y mineros del sur.
                </p>
              </article>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-primary text-white border-t-4 border-terracotta">
        <div className="max-w-[1200px] mx-auto px-4 sm:px-6 py-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex flex-col gap-1.5">
            <IslayLogo inverted subtitle="17°01'S 72°00'W · MOLLENDO, ISLAY" />
            <p className="text-xs text-primary-container">
              Conectamos capacidades locales con grandes oportunidades · MVP Innovathon Mollendo 2026 (datos demostrativos).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-5 text-xs text-primary-container">
            <Link to="/observatory" className="hover:text-white transition-colors">
              Observatorio Territorial
            </Link>
            <Link to="/auth" className="hover:text-white transition-colors">
              Ingresar / Registro
            </Link>
            <button
              type="button"
              onClick={handleLaunchScenario}
              className="text-accent hover:text-white font-semibold transition-colors"
            >
              Ejecutar Escenario Demo →
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
};
