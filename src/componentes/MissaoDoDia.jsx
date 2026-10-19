import { BookOpen, Check, Flame, Play, Target } from "lucide-react";
import { itemFeito, sequenciaMissoes } from "../logica/edital.js";

// Três tarefas escolhidas pelo app para hoje. Tira a decisão do caminho
// ("o que eu estudo agora?") e dá um fechamento claro ao dia: 3/3.
const TIPOS = {
  revisao: { rotulo: "Revisar", Icone: Flame, cor: "text-sky-300", fundo: "bg-sky-500/15" },
  novo: { rotulo: "Tópico novo", Icone: BookOpen, cor: "text-amber-300", fundo: "bg-amber-500/15" },
  reforco: { rotulo: "Reforço em questões", Icone: Target, cor: "text-violet-300", fundo: "bg-violet-500/15" },
};

export function MissaoDoDia({ missao, edital, hoje, onEstudar }) {
  if (!missao || missao.data !== hoje) return null;
  const itens = missao.itens
    .map((item) => {
      const m = edital.materias.find((x) => x.id === item.materiaId);
      const t = m?.topicos.find((x) => x.id === item.topicoId);
      return t ? { item, m, t, feito: itemFeito(edital, item, hoje) } : null;
    })
    .filter(Boolean);
  if (!itens.length) return null;

  const feitos = itens.filter((i) => i.feito).length;
  const cumprida = feitos === itens.length;
  const sequencia = sequenciaMissoes(missao.cumpridas || [], hoje);

  return (
    <section
      className={`rounded-2xl border p-5 transition ${
        cumprida ? "border-emerald-500/40 bg-emerald-500/5" : "border-slate-800 bg-slate-900"
      }`}
    >
      <div className="flex items-center gap-2">
        <Target className={`w-4 h-4 ${cumprida ? "text-emerald-400" : "text-violet-400"}`} />
        <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400">Missão do dia</h2>
        {sequencia > 1 && (
          <span className="rounded-full bg-orange-500/15 px-2 py-0.5 text-[11px] font-semibold text-orange-300">
            {sequencia} dias seguidos
          </span>
        )}
        <span className={`ml-auto font-mono text-sm font-bold ${cumprida ? "text-emerald-300" : "text-slate-200"}`}>
          {feitos}/{itens.length}
        </span>
      </div>
      <div className="mt-2 flex gap-1">
        {itens.map(({ item, feito }) => (
          <span
            key={item.topicoId}
            className={`h-1.5 flex-1 rounded-full transition-colors duration-500 ${feito ? "bg-emerald-400" : "bg-slate-800"}`}
          />
        ))}
      </div>

      <ul className="mt-3 space-y-2">
        {itens.map(({ item, m, t, feito }) => {
          const tipo = TIPOS[item.tipo] || TIPOS.novo;
          const { Icone } = tipo;
          return (
            <li
              key={item.topicoId}
              className={`flex items-center gap-3 rounded-xl border px-3 py-2.5 ${
                feito ? "border-emerald-500/20 bg-emerald-500/5" : "border-slate-800 bg-slate-950"
              }`}
            >
              <span
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                  feito ? "bg-emerald-500 text-slate-950" : `${tipo.fundo} ${tipo.cor}`
                }`}
              >
                {feito ? <Check className="w-4 h-4" /> : <Icone className="w-4 h-4" />}
              </span>
              <div className="min-w-0 flex-1">
                <p className={`text-[11px] font-semibold uppercase tracking-wider ${feito ? "text-emerald-400/70" : tipo.cor}`}>
                  {tipo.rotulo}
                </p>
                <p className={`truncate text-sm ${feito ? "text-slate-500 line-through" : "text-slate-200"}`}>
                  {t.codigo && <span className="mr-1 font-mono text-xs text-slate-500">{t.codigo}</span>}
                  {t.titulo}
                </p>
                <p className="truncate text-xs text-slate-500">{m.nome}</p>
              </div>
              {!feito && (
                <button
                  onClick={() => onEstudar(item, m.vinculo)}
                  className="flex shrink-0 items-center gap-1 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold text-slate-200 hover:bg-slate-700"
                >
                  <Play className="w-3.5 h-3.5" /> Estudar
                </button>
              )}
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-xs text-slate-500">
        {cumprida
          ? "Missão cumprida. Amanhã tem outra."
          : "Escolha um item e registre a sessão com esse tópico — ele se marca sozinho."}
      </p>
    </section>
  );
}
