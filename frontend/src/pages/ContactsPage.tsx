import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  GitMerge,
  MessageSquare,
  Send,
  XCircle,
} from "lucide-react";
import { AppShell } from "@/layouts/AppShell";
import { useAuth } from "@/hooks/useAuth";
import { api, ApiError } from "@/services/api";
import type { ContactRequestItem } from "@/types";
import { contactStatusStyle, formatDateTime, formatSoles } from "@/utils/format";

export const ContactsPage: React.FC = () => {
  const { user, demoLogin } = useAuth();
  const [contacts, setContacts] = useState<ContactRequestItem[]>([]);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [filterType, setFilterType] = useState<"all" | "collaborative" | "individual">("all");
  const [messageText, setMessageText] = useState("");
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const loadContacts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      if (!user) {
        await demoLogin("company");
      }
      const list = await api.listContacts();
      setContacts(list);
      if (list.length > 0) {
        setSelectedId((prev) => (prev && list.some((c) => c.id === prev) ? prev : list[0].id));
      } else {
        setSelectedId(null);
      }
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Error cargando solicitudes de contacto.");
    } finally {
      setLoading(false);
    }
  }, [user, demoLogin]);

  useEffect(() => {
    void loadContacts();
  }, [loadContacts]);

  const filtered = useMemo(() => {
    if (filterType === "all") return contacts;
    return contacts.filter((c) => c.request_type === filterType);
  }, [contacts, filterType]);

  const selected = filtered.find((c) => c.id === selectedId) || filtered[0] || null;

  // Hermanos del mismo consorcio colaborativo (si la empresa los envió en grupo)
  const consortiumSiblings = useMemo(() => {
    if (!selected?.collaboration_group_code) return [];
    return contacts.filter(
      (c) => c.collaboration_group_code === selected.collaboration_group_code
    );
  }, [contacts, selected]);

  const handleUpdateStatus = async (contactId: number, status: string) => {
    setBusy(true);
    setError(null);
    try {
      const reply =
        status === "Aceptada"
          ? "Cuota confirmada desde la plataforma Islay Connect."
          : status === "Rechazada"
          ? "Solicitud declinada en esta oportunidad."
          : undefined;
      const updated = await api.updateContactStatus(contactId, status, reply);
      setContacts((prev) => prev.map((c) => (c.id === contactId ? updated : c)));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "No se pudo actualizar el estado.");
    } finally {
      setBusy(false);
    }
  };

  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected || !messageText.trim()) return;
    setBusy(true);
    setError(null);
    try {
      const updated = await api.addContactMessage(selected.id, messageText.trim());
      setContacts((prev) => prev.map((c) => (c.id === selected.id ? updated : c)));
      setMessageText("");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "No se pudo enviar el mensaje.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppShell
      title="Centro de Solicitudes y Contacto Bilateral"
      subtitle="Flujo interno MVP para gestionar cotizaciones individuales y confirmaciones por integrante en agrupaciones colaborativas."
      actions={
        <div className="inline-flex rounded-lg border border-outline bg-surface-card p-0.5">
          {[
            { key: "all", label: `Todas (${contacts.length})` },
            {
              key: "collaborative",
              label: `Colaborativas (${contacts.filter((c) => c.request_type === "collaborative").length})`,
            },
            {
              key: "individual",
              label: `Individuales (${contacts.filter((c) => c.request_type === "individual").length})`,
            },
          ].map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={() => setFilterType(tab.key as "all" | "collaborative" | "individual")}
              className={`px-3 py-1.5 rounded-md text-xs font-semibold transition-colors ${
                filterType === tab.key
                  ? "bg-primary text-white"
                  : "text-on-surface-variant hover:text-primary"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      }
    >
      {loading && <div className="h-80 bg-surface-card border border-outline rounded-xl animate-pulse" />}

      {!loading && error && (
        <div className="mb-4 bg-error-container border border-error/30 text-error p-4 rounded-xl flex items-center justify-between">
          <div className="flex items-center gap-2 text-sm">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
          <button type="button" onClick={loadContacts} className="text-xs font-semibold underline">
            Reintentar
          </button>
        </div>
      )}

      {!loading && filtered.length === 0 && (
        <div className="bg-surface-card border border-outline rounded-xl p-10 text-center flex flex-col items-center gap-2">
          <MessageSquare className="w-8 h-8 text-on-surface-muted" />
          <h3 className="font-headline text-base font-bold text-primary">
            Aún no tienes solicitudes en esta vista
          </h3>
          <p className="text-sm text-on-surface-variant max-w-md">
            Ejecuta el Matching Individual o Colaborativo en cualquier demanda para enviar una solicitud de cotización.
          </p>
        </div>
      )}

      {!loading && filtered.length > 0 && selected && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Lista izquierda */}
          <div className="lg:col-span-5 flex flex-col gap-2.5">
            {filtered.map((item) => {
              const active = item.id === selected.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedId(item.id)}
                  className={`text-left bg-surface-card border rounded-xl p-4 flex flex-col gap-2 transition-colors ${
                    active
                      ? "border-terracotta border-l-4"
                      : "border-outline hover:border-outline-strong"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 font-mono text-[11px] font-semibold text-primary">
                      {item.request_type === "collaborative" && (
                        <GitMerge className="w-3.5 h-3.5 text-accent" />
                      )}
                      {item.collaboration_group_code || "INDIVIDUAL"}
                    </span>
                    <span className={`px-2 py-0.5 rounded text-[11px] font-semibold ${contactStatusStyle(item.status)}`}>
                      {item.status}
                    </span>
                  </div>
                  <p className="text-sm font-bold text-primary leading-snug">{item.demand_title}</p>
                  <p className="text-xs text-on-surface-variant">
                    {user?.role === "supplier" ? item.company_name : `${item.supplier_name} (${item.supplier_district})`}
                  </p>
                  <div className="flex items-center justify-between text-[11px] font-mono text-on-surface-muted tabular-nums">
                    <span>
                      Cuota: {item.assigned_quantity} {item.unit}
                    </span>
                    <span>{formatDateTime(item.updated_at)}</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Detalle derecha */}
          <div className="lg:col-span-7 bg-surface-card border border-outline rounded-xl p-5 flex flex-col gap-5">
            <header className="border-b border-outline pb-4 flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-mono text-xs text-terracotta font-semibold">
                    {selected.request_type === "collaborative"
                      ? `CONSORCIO · ${selected.collaboration_group_code}`
                      : "SOLICITUD INDIVIDUAL"}
                  </span>
                  <span className={`px-2 py-0.5 rounded text-xs font-semibold ${contactStatusStyle(selected.status)}`}>
                    {selected.status}
                  </span>
                </div>
                <h2 className="font-headline text-lg font-bold text-primary mt-1">
                  {selected.demand_title}
                </h2>
                <p className="text-xs text-on-surface-variant mt-0.5">
                  Empresa: <strong className="text-primary">{selected.company_name}</strong> · Proveedor:{" "}
                  <strong className="text-primary">{selected.supplier_name}</strong> ({selected.supplier_district})
                </p>
              </div>
              <div className="text-right font-mono">
                <p className="text-xs font-bold text-primary tabular-nums">
                  {selected.assigned_quantity} {selected.unit}
                </p>
                {selected.proposed_price_pen !== null && (
                  <p className="text-xs text-on-surface-variant tabular-nums">
                    Ref. {formatSoles(selected.proposed_price_pen)} / unidad
                  </p>
                )}
                <p className="text-[11px] text-secondary font-semibold mt-0.5">
                  Pago {selected.demand_payment_terms_days}d (Ley 31362)
                </p>
              </div>
            </header>

            {/* Estado por integrante del consorcio si aplica */}
            {consortiumSiblings.length > 1 && (
              <div className="bg-surface border border-outline rounded-lg p-3.5 flex flex-col gap-2">
                <p className="text-xs font-bold text-primary">
                  Confirmación individual por integrante ({consortiumSiblings.filter((c) => c.status === "Aceptada").length}/{consortiumSiblings.length} aceptadas):
                </p>
                {consortiumSiblings.map((sib) => (
                  <div
                    key={sib.id}
                    className="flex flex-wrap items-center justify-between gap-2 text-xs bg-surface-card border border-outline rounded px-3 py-2"
                  >
                    <div>
                      <span className="font-semibold text-primary">{sib.supplier_name}</span>
                      <span className="font-mono text-on-surface-variant ml-2 tabular-nums">
                        {sib.assigned_quantity} {sib.unit}
                      </span>
                    </div>
                    <span className={`px-2 py-0.5 rounded text-[11px] font-semibold ${contactStatusStyle(sib.status)}`}>
                      {sib.status}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {/* Botones de acción de estado */}
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => handleUpdateStatus(selected.id, "Aceptada")}
                className="inline-flex items-center gap-1.5 bg-secondary hover:bg-secondary-hover text-white px-3.5 py-2 rounded-md text-xs font-semibold disabled:opacity-60"
              >
                <CheckCircle2 className="w-3.5 h-3.5" />
                Aceptar solicitud / cuota
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleUpdateStatus(selected.id, "En negociación")}
                className="inline-flex items-center gap-1.5 bg-accent-container border border-accent text-on-accent-container px-3.5 py-2 rounded-md text-xs font-semibold disabled:opacity-60"
              >
                Pasar a negociación
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleUpdateStatus(selected.id, "Rechazada")}
                className="inline-flex items-center gap-1.5 bg-error-container border border-error/30 text-error px-3.5 py-2 rounded-md text-xs font-semibold disabled:opacity-60"
              >
                <XCircle className="w-3.5 h-3.5" />
                Rechazar
              </button>
            </div>

            {/* Hilo interno de mensajes */}
            <div className="bg-surface border border-outline rounded-lg p-4 flex flex-col gap-3 max-h-64 overflow-y-auto">
              {(selected.messages || []).map((msg, idx) => (
                <div
                  key={`${msg.timestamp}-${idx}`}
                  className={`rounded-lg p-3 text-xs border ${
                    msg.sender_role === "company"
                      ? "bg-primary-container/40 border-primary/20"
                      : "bg-surface-card border-outline"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <span className="font-bold text-primary">{msg.sender_name}</span>
                    <span className="font-mono text-[10px] text-on-surface-muted">
                      {formatDateTime(msg.timestamp)}
                    </span>
                  </div>
                  <p className="text-on-surface-variant leading-relaxed">{msg.text}</p>
                </div>
              ))}
            </div>

            <form onSubmit={handleSendMessage} className="flex gap-2">
              <input
                value={messageText}
                onChange={(e) => setMessageText(e.target.value)}
                placeholder="Escribe una nota interna de cotización o coordinación..."
                className="flex-1 rounded-md border border-outline bg-surface px-3 py-2 text-sm focus:border-primary focus:outline-none"
              />
              <button
                type="submit"
                disabled={busy || !messageText.trim()}
                className="inline-flex items-center gap-1.5 bg-primary hover:bg-primary-hover text-white px-4 py-2 rounded-md text-xs font-semibold disabled:opacity-60"
              >
                <Send className="w-3.5 h-3.5" />
                Enviar
              </button>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
};
