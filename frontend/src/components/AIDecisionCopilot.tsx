import React, { useCallback, useEffect, useState } from "react";
import {
  AlertTriangle,
  Check,
  KeyRound,
  MessageSquare,
  Send,
  Sparkles,
} from "lucide-react";
import {
  api,
  getStoredGeminiKey,
  setStoredGeminiKey,
} from "@/services/api";
import type { AIDecisionResponse } from "@/types";

interface Props {
  demandId: number;
  selectedAlternativeRank?: number;
  onPrimaryAction?: () => void;
  primaryActionBusy?: boolean;
}

/**
 * Copiloto Ejecutivo de Decisión para la Empresa Contratante.
 * Sintetiza con lenguaje claro cuál es la mejor opción y permite hacer preguntas puntuales
 * conectándose a Gemini 3.1 Flash (o síntesis analítica local si no hay API Key activa).
 */
export const AIDecisionCopilot: React.FC<Props> = ({
  demandId,
  selectedAlternativeRank = 1,
  onPrimaryAction,
  primaryActionBusy = false,
}) => {
  const [advice, setAdvice] = useState<AIDecisionResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [asking, setAsking] = useState(false);
  const [question, setQuestion] = useState("");
  const [lastAsked, setLastAsked] = useState<string | null>(null);
  const [showKeyConfig, setShowKeyConfig] = useState(false);
  const [keyInput, setKeyInput] = useState(() => getStoredGeminiKey());
  const [serverHasKey, setServerHasKey] = useState(false);

  const fetchAdvice = useCallback(
    async (customQuestion?: string) => {
      if (customQuestion) {
        setAsking(true);
      } else {
        setLoading(true);
      }
      try {
        const res = await api.getAIDecisionAdvice(demandId, {
          question: customQuestion || null,
          selected_alternative_rank: selectedAlternativeRank,
        });
        setAdvice(res);
        if (customQuestion) {
          setLastAsked(customQuestion);
        }
      } finally {
        setLoading(false);
        setAsking(false);
      }
    },
    [demandId, selectedAlternativeRank]
  );

  useEffect(() => {
    setLastAsked(null);
    void api.getAIStatus().then((s) => setServerHasKey(s.server_key_configured)).catch(() => {});
    void fetchAdvice();
  }, [fetchAdvice]);

  const handleAsk = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!question.trim()) return;
    const q = question.trim();
    setQuestion("");
    await fetchAdvice(q);
  };

  const handleSaveKey = async (e: React.FormEvent) => {
    e.preventDefault();
    setStoredGeminiKey(keyInput);
    setShowKeyConfig(false);
    await fetchAdvice(lastAsked || undefined);
  };

  if (loading && !advice) {
    return (
      <div className="bg-surface-card border border-outline rounded-xl p-5 animate-pulse flex flex-col gap-3">
        <div className="h-4 w-48 bg-surface-subtle rounded" />
        <div className="h-6 w-3/4 bg-surface-subtle rounded" />
        <div className="h-12 w-full bg-surface-subtle rounded" />
      </div>
    );
  }

  if (!advice) return null;

  const isGeminiLive = advice.engine_mode === "gemini_live";

  return (
    <section
      aria-label="Asistente de decisión empresarial"
      className="bg-surface-card border border-outline rounded-xl overflow-hidden"
    >
      {/* Cabecera serena del Copiloto */}
      <div className="px-5 py-3.5 bg-surface border-b border-outline flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <div className="size-7 rounded-md bg-primary text-white flex items-center justify-center">
            <Sparkles className="size-3.5 text-accent" />
          </div>
          <div>
            <span className="text-xs font-bold text-primary">
              Asistente de Toma de Decisiones
            </span>
            <span className="hidden sm:inline text-xs text-on-surface-muted ml-2">
              · Resumen ejecutivo basado en datos verificados
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-mono text-[11px] font-medium ${
              isGeminiLive
                ? "bg-secondary-container text-on-secondary-container"
                : "bg-surface-card border border-outline text-on-surface-variant"
            }`}
          >
            <span
              className={`size-1.5 rounded-full ${
                isGeminiLive ? "bg-secondary" : "bg-terracotta"
              }`}
            />
            {isGeminiLive ? "Gemini 3.1 Flash · En vivo" : "Síntesis Analítica"}
          </span>

          {!serverHasKey && (
            <button
              type="button"
              onClick={() => setShowKeyConfig((v) => !v)}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-outline bg-surface-card hover:border-primary text-[11px] font-semibold text-primary transition-colors"
            >
              <KeyRound className="size-3 text-terracotta" />
              {getStoredGeminiKey() ? "API Key activa" : "Conectar Gemini"}
            </button>
          )}
        </div>
      </div>

      {/* Configuración opcional de API Key en 1 clic sin salir de la pantalla */}
      {showKeyConfig && (
        <form
          onSubmit={handleSaveKey}
          className="px-5 py-3 bg-primary-container/40 border-b border-outline flex flex-wrap items-center gap-2"
        >
          <input
            type="password"
            value={keyInput}
            onChange={(e) => setKeyInput(e.target.value)}
            placeholder="Pega tu GEMINI_API_KEY de Google AI Studio para activar Gemini 3.1 Flash en vivo..."
            className="flex-1 min-w-[240px] rounded-md border border-outline bg-surface-card px-3 py-1.5 text-xs font-mono focus:border-primary focus:outline-none"
          />
          <button
            type="submit"
            className="bg-primary text-white hover:bg-primary-hover px-3 py-1.5 rounded-md text-xs font-semibold"
          >
            Activar Gemini 3.1 Flash
          </button>
          {getStoredGeminiKey() && (
            <button
              type="button"
              onClick={() => {
                setKeyInput("");
                setStoredGeminiKey("");
                setShowKeyConfig(false);
                void fetchAdvice(lastAsked || undefined);
              }}
              className="text-xs text-on-surface-variant hover:text-error px-2"
            >
              Quitar clave
            </button>
          )}
        </form>
      )}

      {/* Cuerpo limpio y fácil de leer */}
      <div className="p-5 sm:p-6 flex flex-col gap-5">
        <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
          <div className="flex flex-col gap-1.5 max-w-2xl">
            <h3 className="font-headline text-lg sm:text-xl font-bold text-primary text-balance">
              {advice.headline}
            </h3>
            <p className="text-sm text-on-surface-variant leading-relaxed text-pretty">
              {advice.executive_summary}
            </p>
          </div>

          {onPrimaryAction && advice.recommended_strategy !== "close_gaps" && (
            <button
              type="button"
              disabled={primaryActionBusy}
              onClick={onPrimaryAction}
              className="inline-flex items-center justify-center gap-2 bg-primary hover:bg-primary-hover text-white px-4 py-2.5 rounded-lg text-xs sm:text-sm font-semibold transition-colors shrink-0 disabled:opacity-60"
            >
              {primaryActionBusy ? "Enviando..." : advice.recommended_next_step}
            </button>
          )}
        </div>

        {/* 3 razones clave + 1 precaución en layout respirable */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {advice.key_reasons.slice(0, 3).map((reason) => (
            <div
              key={reason}
              className="bg-surface border border-outline rounded-lg p-3.5 flex items-start gap-2.5"
            >
              <Check className="size-4 text-secondary shrink-0 mt-0.5" />
              <p className="text-xs text-primary leading-relaxed text-pretty">{reason}</p>
            </div>
          ))}
        </div>

        <div className="bg-surface-subtle/70 border border-outline rounded-lg px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-on-surface-variant">
          <AlertTriangle className="size-4 text-terracotta shrink-0 mt-0.5" />
          <p className="text-pretty">
            <strong className="text-primary">Punto a considerar:</strong> {advice.risk_to_watch}
          </p>
        </div>

        {/* Respuesta directa cuando el usuario hace una pregunta */}
        {advice.direct_answer && (
          <div className="bg-accent-container/45 border border-accent rounded-lg p-4 flex flex-col gap-1">
            {lastAsked && (
              <span className="font-mono text-[11px] font-semibold text-on-accent-container">
                Consulta: &ldquo;{lastAsked}&rdquo;
              </span>
            )}
            <p className="text-xs sm:text-sm text-primary leading-relaxed text-pretty">
              {advice.direct_answer}
            </p>
          </div>
        )}

        {/* Preguntas sugeridas en 1 clic + input limpio */}
        <div className="pt-1 border-t border-outline flex flex-col gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="inline-flex items-center gap-1 text-xs font-semibold text-on-surface-muted mr-1">
              <MessageSquare className="size-3.5" />
              Preguntas rápidas:
            </span>
            {advice.suggested_questions.map((q) => (
              <button
                key={q}
                type="button"
                disabled={asking}
                onClick={() => fetchAdvice(q)}
                className="text-left px-2.5 py-1 rounded-full bg-surface border border-outline hover:border-primary text-xs text-primary transition-colors disabled:opacity-60"
              >
                {q}
              </button>
            ))}
          </div>

          <form onSubmit={handleAsk} className="flex gap-2">
            <input
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Pregunta sobre costos, riesgos, reemplazos o exclusiones de esta solicitud..."
              className="flex-1 rounded-lg border border-outline bg-surface px-3.5 py-2 text-xs sm:text-sm focus:border-primary focus:outline-none"
            />
            <button
              type="submit"
              disabled={asking || !question.trim()}
              aria-label="Consultar al asistente"
              className="inline-flex items-center gap-1.5 bg-secondary hover:bg-secondary-hover text-white px-4 py-2 rounded-lg text-xs font-semibold transition-colors disabled:opacity-60"
            >
              <Send className="size-3.5" />
              {asking ? "Analizando..." : "Consultar"}
            </button>
          </form>
        </div>
      </div>
    </section>
  );
};
