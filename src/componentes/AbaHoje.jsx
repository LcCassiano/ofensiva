import { BookOpen, Check, ChevronRight, Trash2 } from "lucide-react";
import { fmtH } from "../logica/datas.js";
import { Barra, Mini } from "./ui.jsx";
import { Cronometro } from "./Cronometro.jsx";
import { RegistroManual } from "./FormularioSessao.jsx";
import { MissaoDoDia } from "./MissaoDoDia.jsx";

// Aba principal do dia: cronômetro, progresso frente às metas, registro manual
// e a lista das sessões de hoje.
export function AbaHoje({
  config,
  hojeDados,
  sessoes,
  hoje,
  onAdd,
  onRemover,
  cumprido,
  faltamParaProxima,
  edital,
  resumoEdital,
  onVerEdital,
  missao,
  sugestaoCrono,
  onEstudar,
}) {
  const sessoesHoje = sessoes.filter((s) => s.data === hoje).slice().reverse();
  const pctTempo = Math.min(100, (hojeDados.minutos / config.metaMinutos) * 100);
  const pctIdeal = Math.min(100, (hojeDados.minutos / config.metaIdealMinutos) * 100);
  const pctQ = Math.min(100, (hojeDados.questoes / config.metaQuestoes) * 100);
  const aproveitamento = hojeDados.questoes
    ? Math.round((hojeDados.acertos / hojeDados.questoes) * 100)
    : null;

  return (
    <>
      <Cronometro materias={config.materias} edital={edital} onAdd={onAdd} hoje={hoje} sugestao={sugestaoCrono} />

      {/* Logo abaixo do cronômetro: quem estudou sem ele registra sem rolar a aba. */}
      <RegistroManual materias={config.materias} edital={edital} onAdd={onAdd} hoje={hoje} />

      <MissaoDoDia missao={missao} edital={edital} hoje={hoje} onEstudar={onEstudar} />

      <ResumoEdital resumo={resumoEdital} onVer={onVerEdital} />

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
                  {s.topico?.rotulo && <p className="truncate text-xs text-emerald-400/80">{s.topico.rotulo}</p>}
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

// Atalho para o edital: a % geral e o próximo marco — o "falta pouco" à vista
// toda vez que se abre o app.
function ResumoEdital({ resumo, onVer }) {
  if (!resumo.etapasTotal) {
    return (
      <button
        onClick={onVer}
        className="flex w-full items-center gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/5 px-5 py-4 text-left hover:bg-amber-500/10"
      >
        <BookOpen className="w-5 h-5 shrink-0 text-amber-400" />
        <span className="flex-1 text-sm text-slate-300">
          Importe o edital e transforme cada tópico numa conquista.
        </span>
        <ChevronRight className="w-4 h-4 text-slate-500" />
      </button>
    );
  }
  return (
    <button
      onClick={onVer}
      className="w-full rounded-2xl border border-slate-800 bg-slate-900 px-5 py-4 text-left hover:border-slate-700"
    >
      <div className="flex items-center gap-3">
        <BookOpen className="w-4 h-4 shrink-0 text-amber-400" />
        <span className="text-sm font-semibold uppercase tracking-wider text-slate-400">Edital</span>
        <span className="ml-auto font-mono text-sm font-bold text-slate-100">{Math.floor(resumo.pct)}%</span>
        <ChevronRight className="w-4 h-4 text-slate-500" />
      </div>
      <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-slate-800">
        <div
          className="h-full rounded-full bg-gradient-to-r from-amber-600 to-amber-400 transition-all duration-700"
          style={{ width: `${resumo.pct}%` }}
        />
      </div>
      {resumo.vencidas > 0 && (
        <p className="mt-2 text-xs text-sky-300">
          {resumo.vencidas} {resumo.vencidas === 1 ? "tópico esfriando" : "tópicos esfriando"} — hora de revisar
        </p>
      )}
      {resumo.proximo && (
        <p className="mt-2 text-xs text-slate-400">
          Faltam <strong className="text-violet-300">{resumo.proximo.faltam}</strong>{" "}
          {resumo.proximo.faltam === 1 ? "etapa" : "etapas"} para {resumo.proximo.marco}% de{" "}
          {resumo.proximo.materia}
        </p>
      )}
    </button>
  );
}
