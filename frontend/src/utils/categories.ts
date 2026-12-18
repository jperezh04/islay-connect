import {
  Boxes,
  Building,
  Cpu,
  HardHat,
  Leaf,
  Shield,
  Sparkles,
  Truck,
  UtensilsCrossed,
  Wrench,
  BedDouble,
  type LucideIcon,
} from "lucide-react";

/** Icono y tono visual por categoría (mantiene la paleta Muy Mollendo). */
export const CATEGORY_META: Record<string, { icon: LucideIcon; tone: string }> = {
  Alimentación: { icon: UtensilsCrossed, tone: "bg-terracotta-container text-on-terracotta-container" },
  Transporte: { icon: Truck, tone: "bg-primary-container text-primary" },
  Hospedaje: { icon: BedDouble, tone: "bg-accent-container text-on-accent-container" },
  Construcción: { icon: HardHat, tone: "bg-warning-container text-on-warning-container" },
  Mantenimiento: { icon: Wrench, tone: "bg-surface-subtle text-primary" },
  Limpieza: { icon: Sparkles, tone: "bg-accent-container text-on-accent-container" },
  Seguridad: { icon: Shield, tone: "bg-primary-container text-primary" },
  Tecnología: { icon: Cpu, tone: "bg-primary-container text-primary" },
  Agricultura: { icon: Leaf, tone: "bg-secondary-container text-on-secondary-container" },
  Logística: { icon: Boxes, tone: "bg-secondary-container text-on-secondary-container" },
  Otros: { icon: Building, tone: "bg-surface-subtle text-on-surface-variant" },
};

export function categoryMeta(category: string) {
  return CATEGORY_META[category] ?? CATEGORY_META.Otros;
}
