export function formatSoles(amount: number): string {
  return `S/ ${amount.toLocaleString("es-PE", {
    minimumFractionDigits: amount % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatDateTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString("es-PE", {
      day: "2-digit",
      month: "short",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export function demandStatusStyle(status: string): string {
  switch (status) {
    case "Publicada":
      return "bg-primary-container text-on-primary-container border border-primary/20";
    case "En evaluación":
      return "bg-warning-container text-on-warning-container border border-warning/30";
    case "En negociación":
      return "bg-accent-container text-on-accent-container border border-accent/40";
    case "Cerrada":
      return "bg-secondary-container text-on-secondary-container border border-secondary/30";
    default:
      return "bg-surface-subtle text-on-surface-variant border border-outline";
  }
}

export function contactStatusStyle(status: string): string {
  switch (status) {
    case "Aceptada":
      return "bg-secondary-container text-on-secondary-container border border-secondary/30";
    case "Rechazada":
      return "bg-error-container text-error border border-error/25";
    case "En negociación":
      return "bg-accent-container text-on-accent-container border border-accent/40";
    default:
      return "bg-warning-container text-on-warning-container border border-warning/30";
  }
}

export function availabilityLabel(value: string): string {
  if (value === "available") return "Inmediata";
  if (value === "partial") return "Parcial";
  return "No disponible";
}
