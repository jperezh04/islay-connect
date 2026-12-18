import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import {
  Anchor,
  Building2,
  Compass,
  Layers,
  MapPin,
  Move,
  RotateCcw,
  Ship,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { buildCastilloForga } from "@/components/three/buildCastilloForga";
import { buildCorioMegaport } from "@/components/three/buildCorioMegaport";
import { buildMataraniAndCoast } from "@/components/three/buildMataraniAndCoast";

type SceneMode = "corridor" | "matarani" | "mollendo" | "corio";

interface CameraPreset {
  target: [number, number, number];
  zoom: number;
  azimuth: number;
  coord: string;
  distanceTag: string;
  headline: string;
  narrative: string;
}

const CAMERA_PRESETS: Record<SceneMode, CameraPreset> = {
  corridor: {
    target: [0.2, 1.8, -0.5],
    zoom: 0.66,
    azimuth: Math.PI * 0.24,
    coord: "NO 16°59'S (Matarani)  ←  MOLLENDO (Centro)  →  SE 17°10'S (Corío)",
    distanceTag: "Corredor Islay (~56 km)",
    headline: "Mollendo no mira el desarrollo desde afuera: está en el centro exacto del corredor.",
    narrative:
      "A 14 km del Puerto de Matarani (operativo hoy) y conectado al Valle de Tambo y la proyección futura de Corío, Mollendo articula sus MYPES locales para abastecer toda la provincia.",
  },
  matarani: {
    target: [-16.2, 1.6, -1.5],
    zoom: 1.35,
    azimuth: Math.PI * 0.22,
    coord: "16°59'42\"S 72°06'13\"O · Matarani (TISUR) & Catarindo",
    distanceTag: "14 km al Noroeste · OPERATIVO HOY",
    headline: "Demanda real hoy: abastecimiento desde Mollendo hacia el Puerto de Matarani.",
    narrative:
      "Alimentación, transporte de personal, hospedaje y mantenimiento ya son requeridos hoy en el corredor Matarani–Mollendo. Islay Connect permite que MYPES locales compitan juntas desde el día 1.",
  },
  mollendo: {
    target: [-2.6, 3.6, -0.8],
    zoom: 1.88,
    azimuth: Math.PI * 0.22,
    coord: "17°01'00\"S 72°01'00\"O · Mollendo ('Puerto Bravo')",
    distanceTag: "0 km · EJE URBANO Y DE SERVICIOS",
    headline: "Legado portuario y ferroviario convertido en red inteligente de proveedores.",
    narrative:
      "Castillo Forga (entre Playa 2da y 3ra), Malecón Ratti, Estación Cultural del Ferrocarril y casonas republicanas: la capital provincial concentra el talento y los servicios que articulan 120 + 100 + 80 = 300 raciones.",
  },
  corio: {
    target: [18.5, 1.4, 0.8],
    zoom: 1.25,
    azimuth: Math.PI * 0.26,
    coord: "17°08'S–17°10'S · Lagunas de Mejía, Valle de Tambo y Punta de Bombón",
    distanceTag: "15–42 km al Sureste · HORIZONTE FUTURO",
    headline: "Preparación territorial anticipada junto al Valle de Tambo hacia el futuro Corío.",
    narrative:
      "Conectando la producción del Valle de Tambo y servicios de Mollendo con diagnóstico de brechas hoy, Islay estará preparada antes de que escale cualquier infraestructura futura en Corío (no construido).",
  },
};

/**
 * Diorama 3D en proyección ortográfica isométrica (estilo Project Zomboid / Godot)
 * con coherencia geográfica real Noroeste → Sureste del litoral de Islay (Arequipa, Perú):
 * Matarani (NO, activo hoy) → Catarindo → Mollendo (CENTRO: Malecón Ratti, Estación Cultural,
 * Castillo Forga entre Playa 2da y 3ra) → Lagunas de Mejía & Valle de Tambo → Horizonte Corío (SE).
 */
export const CastilloCorioScene: React.FC = () => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [mode, setMode] = useState<SceneMode>("corridor");
  const [blueprintStrong, setBlueprintStrong] = useState(true);
  const [webglError, setWebglError] = useState(false);

  const desiredTargetRef = useRef(new THREE.Vector3(...CAMERA_PRESETS.corridor.target));
  const desiredZoomRef = useRef(CAMERA_PRESETS.corridor.zoom);
  const desiredAzimuthRef = useRef(CAMERA_PRESETS.corridor.azimuth);
  const wireframeRef = useRef<THREE.LineSegments | null>(null);

  const applyPreset = (nextMode: SceneMode) => {
    setMode(nextMode);
    const p = CAMERA_PRESETS[nextMode];
    desiredTargetRef.current.set(...p.target);
    desiredZoomRef.current = p.zoom;
    desiredAzimuthRef.current = p.azimuth;
  };

  useEffect(() => {
    if (wireframeRef.current) {
      const mat = wireframeRef.current.material as THREE.LineBasicMaterial;
      mat.opacity = blueprintStrong ? 0.9 : 0.22;
    }
  }, [blueprintStrong]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: "high-performance",
        alpha: false,
      });
    } catch {
      setWebglError(true);
      return;
    }

    const width = container.clientWidth || 960;
    const height = container.clientHeight || 440;
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0xdbeaf6);
    scene.fog = new THREE.Fog(0xdbeaf6, 86, 168);

    // Cámara ortográfica isométrica verdadera (sin distorsión de perspectiva)
    const frustumHeight = 26;
    const aspect = width / height;
    const camera = new THREE.OrthographicCamera(
      (-frustumHeight * aspect) / 2,
      (frustumHeight * aspect) / 2,
      frustumHeight / 2,
      -frustumHeight / 2,
      0.1,
      240
    );

    const currentTarget = new THREE.Vector3(...CAMERA_PRESETS.corridor.target);
    let currentZoom = CAMERA_PRESETS.corridor.zoom;
    let currentAzimuth = CAMERA_PRESETS.corridor.azimuth;
    const camDistance = 48;
    const camElevation = 34;

    const updateCameraPose = () => {
      camera.position.set(
        currentTarget.x + Math.sin(currentAzimuth) * camDistance,
        currentTarget.y + camElevation,
        currentTarget.z + Math.cos(currentAzimuth) * camDistance
      );
      camera.zoom = currentZoom;
      camera.lookAt(currentTarget);
      camera.updateProjectionMatrix();
    };
    updateCameraPose();

    const hemiLight = new THREE.HemisphereLight(0xf6fbff, 0xc8b89d, 0.94);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff4de, 1.55);
    sunLight.position.set(-26, 44, 28);
    sunLight.castShadow = true;
    sunLight.shadow.mapSize.width = 1024;
    sunLight.shadow.mapSize.height = 1024;
    sunLight.shadow.camera.near = 5;
    sunLight.shadow.camera.far = 140;
    const d = 44;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0008;
    scene.add(sunLight);

    // Océano Pacífico Sur (rápido: ~650 vértices con oleaje suave)
    const oceanGeo = new THREE.PlaneGeometry(156, 86, 30, 18);
    oceanGeo.rotateX(-Math.PI / 2);
    const oceanBaseY = new Float32Array(oceanGeo.attributes.position.count);
    for (let i = 0; i < oceanBaseY.length; i++) {
      oceanBaseY[i] = oceanGeo.attributes.position.getY(i);
    }
    const oceanMat = new THREE.MeshStandardMaterial({
      color: 0x155b84,
      roughness: 0.34,
      metalness: 0.14,
      flatShading: true,
    });
    const oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
    oceanMesh.position.set(2, -0.04, 8);
    oceanMesh.receiveShadow = true;
    scene.add(oceanMesh);

    // Montar corredor territorial completo NO → SE
    const coastAndMatarani = buildMataraniAndCoast();
    const mollendo = buildCastilloForga();
    const corio = buildCorioMegaport();
    scene.add(coastAndMatarani.group);
    scene.add(mollendo.group);
    scene.add(corio.group);
    wireframeRef.current = corio.wireframeOverlay;

    // Interacción drag para rotar/explorar el corredor
    let isDragging = false;
    let lastX = 0;
    let lastY = 0;

    const onPointerDown = (e: PointerEvent) => {
      isDragging = true;
      lastX = e.clientX;
      lastY = e.clientY;
      renderer.domElement.setPointerCapture(e.pointerId);
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!isDragging) return;
      const dx = e.clientX - lastX;
      const dy = e.clientY - lastY;
      lastX = e.clientX;
      lastY = e.clientY;
      desiredAzimuthRef.current = THREE.MathUtils.clamp(
        desiredAzimuthRef.current - dx * 0.004,
        -0.3,
        1.35
      );
      desiredTargetRef.current.x = THREE.MathUtils.clamp(
        desiredTargetRef.current.x - dx * 0.02,
        -26,
        28
      );
      desiredTargetRef.current.z = THREE.MathUtils.clamp(
        desiredTargetRef.current.z - dy * 0.015,
        -10,
        12
      );
    };
    const onPointerUp = (e: PointerEvent) => {
      isDragging = false;
      if (renderer.domElement.hasPointerCapture(e.pointerId)) {
        renderer.domElement.releasePointerCapture(e.pointerId);
      }
    };

    renderer.domElement.style.cursor = "grab";
    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("pointerup", onPointerUp);

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      const w = Math.max(entry.contentRect.width, 280);
      const h = Math.max(entry.contentRect.height, 260);
      const nextAspect = w / h;
      camera.left = (-frustumHeight * nextAspect) / 2;
      camera.right = (frustumHeight * nextAspect) / 2;
      camera.top = frustumHeight / 2;
      camera.bottom = -frustumHeight / 2;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      renderer.render(scene, camera);
    });
    resizeObserver.observe(container);

    let isVisible = true;
    const io = new IntersectionObserver(
      (entries) => {
        isVisible = entries[0]?.isIntersecting ?? true;
      },
      { threshold: 0.05 }
    );
    io.observe(container);

    const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const clock = new THREE.Clock();
    let rafId = 0;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      if (!isVisible) return;

      const t = clock.getElapsedTime();

      currentTarget.lerp(desiredTargetRef.current, 0.08);
      currentZoom = THREE.MathUtils.lerp(currentZoom, desiredZoomRef.current, 0.08);
      currentAzimuth = THREE.MathUtils.lerp(currentAzimuth, desiredAzimuthRef.current, 0.08);
      updateCameraPose();

      if (!prefersReducedMotion) {
        const pos = oceanGeo.attributes.position;
        for (let i = 0; i < pos.count; i++) {
          const x = pos.getX(i);
          const z = pos.getZ(i);
          const wave = Math.sin(x * 0.2 + t * 1.4) * 0.085 + Math.cos(z * 0.28 + t * 1.1) * 0.065;
          pos.setY(i, oceanBaseY[i] + wave);
        }
        pos.needsUpdate = true;

        for (const foam of mollendo.foamStrips) {
          const { baseZ, phase } = foam.userData as { baseZ: number; phase: number };
          foam.position.z = baseZ - Math.sin(t * 1.35 + phase) * 0.38;
        }

        mollendo.beaconLight.scale.setScalar(0.92 + Math.sin(t * 3.2) * 0.18);
        for (const node of mollendo.supplierNodes) {
          const { baseY, phase } = node.userData as { baseY: number; phase: number };
          node.position.y = baseY + Math.sin(t * 2.2 + phase) * 0.22;
          node.rotation.y = t * 1.2;
        }

        // Buque atracado en Matarani
        coastAndMatarani.mataraniShip.rotation.z = Math.sin(t * 1.2) * 0.02;

        // Pulsos comerciales activos hoy: Mollendo ↔ Matarani
        for (const hp of coastAndMatarani.highwayPulses) {
          const u = (t * hp.speed + hp.offset) % 1;
          hp.curve.getPointAt(u, hp.mesh.position);
        }

        for (const trolley of corio.trolleys) {
          const { baseX, phase } = trolley.userData as { baseX: number; phase: number };
          trolley.position.x = baseX + Math.sin(t * 0.85 + phase) * 0.65;
        }

        for (const ship of corio.ships) {
          const { baseZ, amp, speed, phase } = ship.userData as {
            baseZ: number;
            amp: number;
            speed: number;
            phase: number;
          };
          ship.position.z = baseZ + Math.sin(t * speed + phase) * amp;
          ship.rotation.z = Math.sin(t * 1.4 + phase) * 0.018;
        }

        for (const fp of corio.flowPackets) {
          const u = (t * fp.speed + fp.offset) % 1;
          fp.curve.getPointAt(u, fp.mesh.position);
        }
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      io.disconnect();
      resizeObserver.disconnect();
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      scene.traverse((obj) => {
        if (obj instanceof THREE.Mesh || obj instanceof THREE.LineSegments) {
          obj.geometry.dispose();
          if (Array.isArray(obj.material)) {
            obj.material.forEach((m) => m.dispose());
          } else {
            obj.material.dispose();
          }
        }
      });
      renderer.dispose();
    };
  }, []);

  const currentInfo = CAMERA_PRESETS[mode];

  return (
    <div className="bg-surface-card border border-outline rounded-xl overflow-hidden">
      {/* Barra superior con los 4 presets geográficos reales NO → SE */}
      <div className="px-4 sm:px-5 py-3 border-b border-outline bg-surface flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Compass className="w-4 h-4 text-terracotta shrink-0" />
          <span className="font-mono text-xs text-primary font-semibold">
            CORREDOR REAL DE ISLAY (NO → SE) · MATARANI — MOLLENDO — MEJÍA — CORÍO
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex flex-wrap rounded-lg border border-outline bg-surface-card p-0.5 gap-0.5">
            <button
              type="button"
              onClick={() => applyPreset("corridor")}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                mode === "corridor"
                  ? "bg-primary text-white"
                  : "text-on-surface-variant hover:text-primary"
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              Corredor Islay
            </button>
            <button
              type="button"
              onClick={() => applyPreset("matarani")}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                mode === "matarani"
                  ? "bg-secondary text-white"
                  : "text-on-surface-variant hover:text-primary"
              }`}
            >
              <Ship className="w-3.5 h-3.5" />
              Matarani (Hoy)
            </button>
            <button
              type="button"
              onClick={() => applyPreset("mollendo")}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                mode === "mollendo"
                  ? "bg-terracotta text-white"
                  : "text-on-surface-variant hover:text-primary"
              }`}
            >
              <Building2 className="w-3.5 h-3.5" />
              Mollendo · Puerto Bravo
            </button>
            <button
              type="button"
              onClick={() => applyPreset("corio")}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold transition-colors ${
                mode === "corio"
                  ? "bg-primary text-white"
                  : "text-on-surface-variant hover:text-primary"
              }`}
            >
              <Anchor className="w-3.5 h-3.5 text-accent" />
              Mejía → Corío (Futuro)
            </button>
          </div>

          <button
            type="button"
            onClick={() => setBlueprintStrong((v) => !v)}
            className={`px-2.5 py-1.5 rounded-md border text-[11px] font-mono font-semibold transition-colors ${
              blueprintStrong
                ? "bg-accent-container border-accent text-on-accent-container"
                : "bg-surface-card border-outline text-on-surface-variant"
            }`}
          >
            Wireframe Corío
          </button>
        </div>
      </div>

      {/* Canvas 3D Three.js + HUD cardinal */}
      <div className="relative w-full h-[370px] sm:h-[440px] bg-[#DBEAF6]">
        {webglError ? (
          <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center gap-2">
            <p className="font-headline text-base font-bold text-primary">
              Vista 3D no disponible en este navegador (sin soporte WebGL)
            </p>
            <p className="text-xs text-on-surface-variant max-w-md">
              Corredor territorial real: Matarani (14 km NO, operativo hoy) ← Mollendo (centro
              urbano y de servicios) → Lagunas de Mejía, Valle de Tambo y futuro Corío (SE).
            </p>
          </div>
        ) : (
          <div ref={containerRef} className="w-full h-full" />
        )}

        {/* Etiquetas cardinales discretas en el borde superior */}
        <div className="pointer-events-none absolute top-3 left-3 right-3 flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 bg-surface-card/95 border border-secondary/40 px-2.5 py-1 rounded-md font-mono text-[10px] sm:text-[11px] font-semibold text-secondary">
            <span className="w-2 h-2 rounded-full bg-secondary" />
            NO · MATARANI (TISUR · ACTIVO HOY)
          </span>
          <span className="hidden md:inline-flex items-center gap-1.5 bg-primary/95 text-white px-2.5 py-1 rounded-md font-mono text-[10.5px] font-semibold">
            <MapPin className="w-3.5 h-3.5 text-terracotta" />
            CENTRO · MOLLENDO (PUERTO BRAVO)
          </span>
          <span className="inline-flex items-center gap-1.5 bg-terracotta-container/95 border border-dashed border-terracotta px-2.5 py-1 rounded-md font-mono text-[10px] sm:text-[11px] font-semibold text-on-terracotta-container">
            SE · CORÍO · PROYECCIÓN FUTURA (NO CONSTRUIDO)
          </span>
        </div>

        {/* Controles de cámara isométrica */}
        <div className="absolute bottom-3 right-3 flex items-center gap-1 bg-surface-card/95 border border-outline rounded-lg p-1">
          <button
            type="button"
            title="Acercar vista ortogonal"
            onClick={() => {
              desiredZoomRef.current = Math.min(desiredZoomRef.current + 0.3, 3.0);
            }}
            className="p-1.5 rounded hover:bg-surface-subtle text-primary"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
          <button
            type="button"
            title="Alejar vista ortogonal"
            onClick={() => {
              desiredZoomRef.current = Math.max(desiredZoomRef.current - 0.3, 0.55);
            }}
            className="p-1.5 rounded hover:bg-surface-subtle text-primary"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <button
            type="button"
            title="Restablecer vista isométrica"
            onClick={() => applyPreset(mode)}
            className="p-1.5 rounded hover:bg-surface-subtle text-primary"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>

        {/* Leyenda de flujos abajo a la izquierda */}
        <div className="pointer-events-none absolute bottom-3 left-3 right-32 flex flex-wrap items-center gap-1.5">
          <span className="inline-flex items-center gap-1.5 bg-primary/90 text-white px-2.5 py-1 rounded-md font-mono text-[11px]">
            <Move className="w-3.5 h-3.5 text-accent" />
            Arrastra para rotar · Ortogonal isométrica
          </span>
          <span className="bg-secondary-container/95 border border-secondary/40 text-on-secondary-container px-2 py-1 rounded-md font-mono text-[10px] font-semibold">
            Verde: Flujo hoy → Matarani
          </span>
          <span className="bg-accent-container/95 border border-accent text-on-accent-container px-2 py-1 rounded-md font-mono text-[10px] font-semibold">
            Cian: Consorcio 120+100+80 → Corío
          </span>
        </div>
      </div>

      {/* Cinta narrativa territorial interactiva (con datos reales de Islay) */}
      <div className="px-4 sm:px-6 py-4 border-t border-outline bg-surface flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="bg-terracotta-container text-on-terracotta-container px-2.5 py-0.5 rounded-full font-mono text-[11px] font-semibold">
              {currentInfo.distanceTag}
            </span>
            <span className="font-mono text-[11px] text-on-surface-muted">{currentInfo.coord}</span>
          </div>
        </div>
        <div className="flex flex-col gap-1">
          <p className="font-headline text-base font-bold text-primary">{currentInfo.headline}</p>
          <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed">
            {currentInfo.narrative}
          </p>
        </div>

        {/* 4 nodos interactivos del litoral real NO → SE */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 pt-1">
          {[
            {
              key: "matarani" as SceneMode,
              badge: "14 km NO · HOY",
              title: "Puerto de Matarani",
              detail: "TISUR + Caleta Catarindo",
            },
            {
              key: "mollendo" as SceneMode,
              badge: "0 km · CORAZÓN",
              title: "Mollendo · Puerto Bravo",
              detail: "Castillo Forga · Malecón Ratti · Estación Cultural",
            },
            {
              key: "corridor" as SceneMode,
              badge: "15 km SE · VALLE",
              title: "Mejía y Valle de Tambo",
              detail: "Lagunas de Mejía · Agro y servicios",
            },
            {
              key: "corio" as SceneMode,
              badge: "42 km SE · FUTURO",
              title: "Horizonte Corío",
              detail: "Punta de Bombón (en proyección)",
            },
          ].map((stop) => (
            <button
              key={stop.title}
              type="button"
              onClick={() => applyPreset(stop.key)}
              className={`text-left rounded-lg border px-3 py-2 transition-colors ${
                mode === stop.key
                  ? "border-primary bg-primary-container/50"
                  : "border-outline bg-surface-card hover:border-outline-strong"
              }`}
            >
              <span className="font-mono text-[10px] font-semibold text-terracotta">
                {stop.badge}
              </span>
              <p className="text-xs font-bold text-primary leading-snug">{stop.title}</p>
              <p className="text-[11px] text-on-surface-variant truncate">{stop.detail}</p>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
