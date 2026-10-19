import { useEffect, useState } from "react";
import { BookOpen, CheckCircle2, Flame, Sparkles, Star, Target } from "lucide-react";
import { fmtH } from "../logica/datas.js";

// Recompensa pequena e rápida do edital: um cartão que sobe do rodapé e some
// sozinho. Não bloqueia nada (pointer-events-none) — a ideia é o "plim" que dá
// vontade de fechar o próximo, não uma interrupção. Conquistas grandes (matéria
// e edital completos) vão para a Celebracao em tela cheia.

const DURACAO = { etapa: 2400, topico: 3200, marco: 3400, revisao: 2800, estrelas: 3400, progresso: 2800 };

function Toast({ ev, onFechar }) {
  const [saindo, setSaindo] = useState(false);
  useEffect(() => {
    const dur = DURACAO[ev.tipo] || 2600;
    const t1 = setTimeout(() => setSaindo(true), dur - 350);
    const t2 = setTimeout(() => onFechar(ev.id), dur);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [ev, onFechar]);

  const base = `flex w-[min(92vw,420px)] items-center gap-3 rounded-2xl border px-4 py-3 shadow-2xl backdrop-blur transition-all duration-300 ${
    saindo ? "translate-y-2 opacity-0" : "opacity-100"
  }`;
  const entrada = { animation: "toastSobe 0.45s cubic-bezier(.2,1.4,.4,1)" };

  if (ev.tipo === "topico") {
    return (
      <div className={`${base} border-amber-400/50 bg-gradient-to-r from-amber-500/25 to-slate-900/95`} style={entrada}>
        <span className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-amber-400 text-slate-950">
          <span className="absolute inset-0 rounded-full bg-amber-400" style={{ animation: "pulsoAnel 1s ease-out" }} />
          <Sparkles className="relative w-5 h-5" />
        </span>
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-widest text-amber-300">Tópico dominado!</p>
          <p className="truncate text-sm font-medium text-slate-100">{ev.titulo}</p>
          <p className="truncate text-xs text-slate-400">{ev.materia}</p>
        </div>
      </div>
    );
  }

  if (ev.tipo === "estrelas") {
    return (
      <div className={`${base} border-yellow-300/50 bg-gradient-to-r from-yellow-400/20 to-slate-900/95`} style={entrada}>
        <span className="flex shrink-0 gap-0.5">
          {[0, 1, 2].map((i) => (
            <Star
              key={i}
              className="w-5 h-5 text-yellow-300"
              fill="currentColor"
              style={{ animation: `estrelaPula 0.5s ${0.12 * i}s ease-out backwards` }}
            />
          ))}
        </span>
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-widest text-yellow-300">3 estrelas!</p>
          <p className="truncate text-sm font-medium text-slate-100">{ev.titulo}</p>
          <p className="truncate text-xs text-slate-400">Domínio com prática de verdade</p>
        </div>
      </div>
    );
  }

  if (ev.tipo === "revisao") {
    return (
      <div className={`${base} border-orange-400/40 bg-gradient-to-r from-orange-500/20 to-slate-900/95`} style={entrada}>
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-orange-500/20 text-orange-300">
          <Flame className="w-5 h-5" style={{ animation: "estrelaPula 0.6s ease-out" }} />
        </span>
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-widest text-orange-300">
            Tópico reaquecido · {ev.numero}ª revisão
          </p>
          <p className="truncate text-sm font-medium text-slate-100">{ev.titulo}</p>
          <p className="truncate text-xs text-slate-400">{ev.materia}</p>
        </div>
      </div>
    );
  }

  // Estudou sem concluir: mostra o quanto avançou, não um "concluído" falso.
  if (ev.tipo === "progresso") {
    const pct = ev.paginas?.total ? Math.round((ev.paginas.lida / ev.paginas.total) * 100) : null;
    return (
      <div className={`${base} border-slate-700 bg-slate-900/95`} style={entrada}>
        <BookOpen className="w-6 h-6 shrink-0 text-amber-400" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm text-slate-100">
            <span className="font-semibold text-amber-300">{ev.etapa} em andamento</span> · {ev.titulo}
          </p>
          {pct !== null ? (
            <div className="mt-1.5 flex items-center gap-2">
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-800">
                <div
                  className="h-full rounded-full bg-amber-400"
                  style={{ width: `${pct}%`, animation: "barraEnche 0.8s ease-out" }}
                />
              </div>
              <span className="font-mono text-[11px] text-slate-400">
                p. {ev.paginas.lida}/{ev.paginas.total} · {pct}%
              </span>
            </div>
          ) : (
            <p className="mt-0.5 font-mono text-[11px] text-slate-400">
              {ev.paginas?.lida ? `p. ${ev.paginas.lida} · ` : ""}+{fmtH(ev.minutosSessao)} · {fmtH(ev.minutosTotal)} neste
              tópico
            </p>
          )}
        </div>
      </div>
    );
  }

  if (ev.tipo === "marco") {
    return (
      <div className={`${base} border-violet-400/50 bg-gradient-to-r from-violet-500/25 to-slate-900/95`} style={entrada}>
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-violet-500 font-mono text-xs font-bold text-white">
          {ev.marco}%
        </span>
        <div className="min-w-0">
          <p className="text-[11px] font-bold uppercase tracking-widest text-violet-300">Marco alcançado</p>
          <p className="truncate text-sm font-medium text-slate-100">
            {ev.marco}% de {ev.materia} conquistado
          </p>
        </div>
        <Target className="ml-auto w-5 h-5 shrink-0 text-violet-300" />
      </div>
    );
  }

  return (
    <div className={`${base} border-slate-700 bg-slate-900/95`} style={entrada}>
      <CheckCircle2 className="w-6 h-6 shrink-0 text-emerald-400" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm text-slate-100">
          <span className="font-semibold text-emerald-300">{ev.etapa}</span> · {ev.titulo}
        </p>
        <div className="mt-1.5 flex items-center gap-2">
          <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-emerald-400"
              style={{ width: `${ev.pct}%`, animation: "barraEnche 0.8s ease-out" }}
            />
          </div>
          <span className="font-mono text-[11px] text-slate-400">
            {Math.floor(ev.pct)}% {ev.materia}
          </span>
        </div>
      </div>
    </div>
  );
}

export function ToastsConquista({ toasts, onFechar }) {
  if (!toasts.length) return null;
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-5 z-40 flex flex-col items-center gap-2 px-4">
      <style>{`
        @keyframes toastSobe {
          0%   { transform: translateY(24px) scale(0.92); opacity: 0; }
          100% { transform: translateY(0) scale(1); opacity: 1; }
        }
        @keyframes pulsoAnel {
          0%   { transform: scale(1); opacity: 0.8; }
          100% { transform: scale(2.2); opacity: 0; }
        }
        @keyframes barraEnche { from { width: 0; } }
        @keyframes estrelaPula {
          0%   { transform: scale(0) rotate(-30deg); }
          60%  { transform: scale(1.4) rotate(10deg); }
          100% { transform: scale(1) rotate(0); }
        }
      `}</style>
      {toasts.slice(-3).map((ev) => (
        <Toast key={ev.id} ev={ev} onFechar={onFechar} />
      ))}
    </div>
  );
}
