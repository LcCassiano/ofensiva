import { Check, Trash2 } from "lucide-react";
import { fmtH } from "../logica/datas.js";
import { Barra, Mini } from "./ui.jsx";
import { Cronometro } from "./Cronometro.jsx";
import { FormularioSessao } from "./FormularioSessao.jsx";

// Aba principal do dia: cronômetro, progresso frente às metas, registro manual
// e a lista das sessões de hoje.
export function AbaHoje({ config, hojeDados, sessoes, hoje, onAdd, onRemover, cumprido, faltamParaProxima }) {
  const sessoesHoje = sessoes.filter((s) => s.data === hoje).slice().reverse();
  const pctTempo = Math.min(100, (hojeDados.minutos / config.metaMinutos) * 100);
  const pctIdeal = Math.min(100, (hojeDados.minutos / config.metaIdealMinutos) * 100);
  const pctQ = Math.min(100, (hojeDados.questoes / config.metaQuestoes) * 100);
  const aproveitamento = hojeDados.questoes
    ? Math.round((hojeDados.acertos / hojeDados.questoes) * 100)
    : null;

  return (
    <>
      <Cronometro materias={config.materias} onAdd={onAdd} hoje={hoje} />

      <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400">Hoje</h2>
          {cumprido && (
            <span className="flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-1 text-xs font-semibold text-emerald-400">
              <Check className="w-3.5 h-3.5" /> dia válido
            </span>
          )}
        </div>

        <div className="mt-4 space-y-4">
          <Barra
            rotulo="Tempo líquido (mínimo da ofensiva)"
            valor={fmtH(hojeDados.minutos)}
            alvo={fmtH(config.metaMinutos)}
            pct={pctTempo}
            cor="bg-amber-500"
          />
          <Barra
            rotulo="Rumo à meta ideal"
            valor={fmtH(hojeDados.minutos)}
            alvo={fmtH(config.metaIdealMinutos)}
            pct={pctIdeal}
            cor="bg-violet-500"
          />
          <Barra
            rotulo={`Questões${config.exigirQuestoes ? " (obrigatório)" : ""}`}
            valor={String(hojeDados.questoes)}
            alvo={String(config.metaQuestoes)}
            pct={pctQ}
            cor="bg-sky-500"
          />
        </div>

        <div className="mt-5 grid grid-cols-3 gap-3 border-t border-slate-800 pt-4">
          <Mini rotulo="acertos" valor={`${hojeDados.acertos}/${hojeDados.questoes || 0}`} />
          <Mini rotulo="aproveitamento" valor={aproveitamento === null ? "—" : `${aproveitamento}%`} />
          <Mini rotulo="p/ próx. proteção" valor={`${faltamParaProxima}d`} />
        </div>
      </section>

      <FormularioSessao materias={config.materias} onAdd={onAdd} hoje={hoje} />

      {sessoesHoje.length > 0 && (
        <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
          <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400">
            Sessões de hoje
          </h2>
          <ul className="mt-3 divide-y divide-slate-800">
            {sessoesHoje.map((s) => (
              <li key={s.id} className="flex items-center justify-between gap-3 py-2.5">
                <div className="min-w-0">
                  <p className="truncate text-sm text-slate-200">{s.materia}</p>
                  {s.obs && <p className="truncate text-xs text-slate-500">{s.obs}</p>}
                </div>
                <div className="flex shrink-0 items-center gap-3">
                  <span className="font-mono text-sm text-amber-400">{fmtH(s.minutos)}</span>
                  {s.questoes > 0 && (
                    <span className="font-mono text-xs text-sky-400">
                      {s.acertos}/{s.questoes}
                    </span>
                  )}
                  <button
                    onClick={() => onRemover(s.id)}
                    className="text-slate-600 hover:text-rose-400"
                    aria-label="Apagar sessão"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}
    </>
  );
}
