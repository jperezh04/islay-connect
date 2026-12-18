import React from "react";
import type { CollaborativeMember } from "@/types";

interface Props {
  members: CollaborativeMember[];
  unit: string;
  requiredQuantity: number;
  combinedCapacity: number;
}

const SEGMENT_COLORS = ["#0B2545", "#0F5C58", "#06B6D4", "#C85A32", "#143661"];

export const CollaborativeAssemblyBar: React.FC<Props> = ({
  members,
  unit,
  requiredQuantity,
  combinedCapacity,
}) => {
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between text-xs font-mono text-on-surface-variant">
        <span>ENSAMBLAJE COLABORATIVO DE CAPACIDADES</span>
        <span className="tabular-nums text-primary font-semibold">
          {combinedCapacity} / {requiredQuantity} {unit}
        </span>
      </div>
      <div
        className="w-full h-4 bg-surface-subtle rounded-full overflow-hidden flex gap-0.5 p-0.5 border border-outline"
        role="img"
        aria-label={`Capacidad conjunta ${combinedCapacity} de ${requiredQuantity} ${unit}`}
      >
        {members.map((member, index) => {
          const widthPct = Math.max(member.contribution_pct, 6);
          const color = SEGMENT_COLORS[index % SEGMENT_COLORS.length];
          return (
            <div
              key={member.supplier_id}
              className="h-full rounded-full animate-segment-grow transition-all"
              style={{
                width: `${widthPct}%`,
                backgroundColor: color,
                animationDelay: `${index * 120}ms`,
              }}
              title={`${member.commercial_name}: ${member.assigned_quantity} ${unit} (${member.contribution_pct}%)`}
            />
          );
        })}
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1">
        {members.map((member, index) => (
          <div key={member.supplier_id} className="inline-flex items-center gap-1.5 text-xs">
            <span
              className="w-2.5 h-2.5 rounded-sm shrink-0"
              style={{ backgroundColor: SEGMENT_COLORS[index % SEGMENT_COLORS.length] }}
            />
            <span className="font-medium text-primary">{member.commercial_name}</span>
            <span className="font-mono text-on-surface-variant tabular-nums">
              {member.assigned_quantity} ({member.contribution_pct}%)
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
