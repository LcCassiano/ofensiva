import { ETAPAS } from "../logica/edital.js";

// Texto curto do tópico escolhido, guardado na sessão para exibição.
export function rotuloTopico(edital, { materiaId, topicoId, etapa }) {
  const t = edital?.materias.find((m) => m.id === materiaId)?.topicos.find((x) => x.id === topicoId);
  if (!t) return "";
  const nomeEtapa = ETAPAS.find((e) => e.id === etapa)?.nome;
  return `${nomeEtapa} · ${t.codigo ? t.codigo + " " : ""}${t.titulo}`;
}

// Escolha opcional de tópico do edital + etapa para uma sessão. Mostra só os
// tópicos das matérias do edital vinculadas à matéria escolhida na sessão.
// valor: { materiaId, topicoId, etapa } ou null.
export function SeletorTopico({ edital, materia, valor, onChange }) {
  const materias = (edital?.materias || []).filter((m) => m.vinculo === materia);
  if (!materias.length) return null;

  const achar = (v) => {
    const m = materias.find((x) => x.id === v?.materiaId);
    return m && m.topicos.find((t) => t.id === v.topicoId && t.folha) ? m : null;
  };
  const atualValido = achar(valor) ? valor : null;
  const topicoAtual = atualValido
    ? achar(valor).topicos.find((t) => t.id === valor.topicoId)
    : null;

  const escolherTopico = (chave) => {
    if (!chave) return onChange(null);
    const [materiaId, topicoId] = chave.split("|");
    const t = materias.find((m) => m.id === materiaId).topicos.find((x) => x.id === topicoId);
    // Sugere a primeira etapa ainda pendente — o próximo passo natural.
    const etapa = ETAPAS.find((e) => !t.etapas[e.id])?.id || "revisao";
    onChange({ materiaId, topicoId, etapa });
  };

  const opcoes = (m) =>
    m.topicos.map((t) => {
      const recuo = "  ".repeat(t.nivel);
      const marcas = ETAPAS.map((e) => (t.etapas[e.id] ? "●" : "○")).join("");
      const rotulo = `${recuo}${t.codigo ? t.codigo + " " : ""}${t.titulo}`;
      return (
        <option key={t.id} value={`${m.id}|${t.id}`} disabled={!t.folha}>
          {t.folha ? `${marcas}  ${rotulo}` : rotulo}
        </option>
      );
    });

  return (
    <div className="mt-3 grid grid-cols-[1fr_auto] gap-2">
      <select
        value={atualValido ? `${valor.materiaId}|${valor.topicoId}` : ""}
        onChange={(e) => escolherTopico(e.target.value)}
        className="w-full min-w-0 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-200"
      >
        <option value="">Tópico do edital (opcional)</option>
        {materias.length === 1
          ? opcoes(materias[0])
          : materias.map((m) => (
              <optgroup key={m.id} label={m.nome}>
                {opcoes(m)}
              </optgroup>
            ))}
      </select>
      {topicoAtual && (
        <div className="flex rounded-lg border border-slate-700 bg-slate-950 p-0.5">
          {ETAPAS.map((e) => {
            const ativa = valor.etapa === e.id;
            const feita = !!topicoAtual.etapas[e.id];
            return (
              <button
                key={e.id}
                type="button"
                title={`${e.nome}${feita ? " (já concluída)" : ""}`}
                onClick={() => onChange({ ...valor, etapa: e.id })}
                className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                  ativa
                    ? "bg-amber-500 text-slate-950"
                    : feita
                      ? "text-emerald-400 hover:text-emerald-300"
                      : "text-slate-400 hover:text-slate-200"
                }`}
              >
                {e.nome}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}
