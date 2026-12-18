import React from "react";
import type { CollaborativeMember } from "@/types";

interface Props {
  members: CollaborativeMember[];
  unit: string;
  requiredQuantity: number;
  combinedCapacity: number;
}

export const SEGMENT_COLORS = ["#0891B2", "#0F5C58", "#C85A32", "#6D4C9F", "#AD5E05", "#143661"];

export function segmentColor(index: number): string {
  return SEGMENT_COLORS[index % SEGMENT_COLORS.length];
}

/**
 * Barra de "rompecabezas" de capacidades: cada socio aporta una pieza
 * hasta completar la meta (línea punteada). El excedente se muestra rayado.
 */
export const CollaborativeAssemblyBar: React.FC<Props> = ({
  members,
  unit,
  requiredQuantity,
  combinedCapacity,
}) => {
  const assignedTotal = members.reduce((acc, m) => acc + m.assigned_quantity, 0);
  const scaleMax = Math.max(requiredQuantity, combinedCapacity, assignedTotal, 1);
  const surplus = Math.max(0, combinedCapacity - assignedTotal);
  const targetPct = (requiredQuantity / scaleMax) * 100;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between text-[11px] font-mono text-on-surface-muted">
        <span>0</span>
        <span className="tabular-nums text-primary font-semibold">
          Meta: {requiredQuantity} {unit}
        </span>
      </div>
      <div className="relative">
        <div
          className="w-full h-11 bg-surface-subtle rounded-lg overflow-hidden flex border border-outline"
          role="img"
          aria-label={`Capacidad conjunta ${combinedCapacity} de ${requiredQuantity} ${unit}`}
        >
          {members.map((member, index) => {
            const widthPct = (member.assigned_quantity / scaleMax) * 100;
            return (
              <div
                key={member.supplier_id}
                className="h-full animate-segment-grow flex items-center justify-center text-white text-xs font-mono font-bold tabular-nums border-r-2 border-white/80 last:border-r-0 overflow-hidden"
                style={{
                  width: `${widthPct}%`,
                  backgroundColor: segmentColor(index),
                  animationDelay: `${index * 160}ms`,
                }}
                title={`${member.commercial_name}: ${member.assigned_quantity} ${unit} (${member.contribution_pct}%)`}
              >
                {widthPct > 8 && member.assigned_quantity}
              </div>
            );
          })}
          {surplus > 0 && (
            <div
              className="h-full flex items-center justify-center text-[10px] font-mono text-on-surface-variant"
              style={{
                width: `${(surplus / scaleMax) * 100}%`,
                backgroundImage: "repeating-linear-gradient(45deg, #E5E0D8 0 6px, transparent 6px 12px)",
              }}
              title={`Excedente: ${surplus} ${unit}`}
            >
              +{surplus}
            </div>
          )}
        </div>
        {/* Línea de meta */}
        <div
          className="absolute -top-1 -bottom-1 w-0 border-l-2 border-dashed border-terracotta"
          style={{ left: `calc(${targetPct}% - 1px)` }}
          aria-hidden
        />
      </div>
    </div>
  );
};
