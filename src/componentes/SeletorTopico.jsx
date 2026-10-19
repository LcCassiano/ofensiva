import { ETAPAS } from "../logica/edital.js";
import { fmtH } from "../logica/datas.js";

const acharTopico = (edital, materiaId, topicoId) =>
  edital?.materias.find((m) => m.id === materiaId)?.topicos.find((x) => x.id === topicoId) || null;

// Total de páginas em vigor: o digitado nesta sessão ou o já salvo no tópico.
const totalPaginas = (valor, t) => valor.paginasTotal || t?.paginas?.total || null;

// A Teoria fecha sozinha quando a página informada chega ao total.
export const concluiEfetivo = (valor, t) =>
  !!valor.concluir ||
  (valor.etapa === "teoria" && !!valor.paginaAte && !!totalPaginas(valor, t) && valor.paginaAte >= totalPaginas(valor, t));

// Texto curto do tópico escolhido, guardado na sessão para exibição.
export function rotuloTopico(edital, valor) {
  const t = acharTopico(edital, valor.materiaId, valor.topicoId);
  if (!t) return "";
  const nomeEtapa = ETAPAS.find((e) => e.id === valor.etapa)?.nome;
  const total = totalPaginas(valor, t);
  const situacao = concluiEfetivo(valor, t)
    ? " ✓"
    : valor.paginaAte
      ? ` (p. ${valor.paginaAte}${total ? `/${total}` : ""})`
      : " (em andamento)";
  return `${nomeEtapa}${situacao} · ${t.codigo ? t.codigo + " " : ""}${t.titulo}`;
}

// Revisão costuma ser feita de uma vez; teoria e questões, em várias sessões.
const concluirPadrao = (etapa) => etapa === "revisao";

// Escolha opcional de tópico do edital + etapa para uma sessão. Mostra só os
// tópicos das matérias do edital vinculadas à matéria escolhida na sessão.
// valor: { materiaId, topicoId, etapa, concluir, paginaAte, paginasTotal } ou null.
// Sem "Concluí", a sessão só soma progresso no tópico — estudar não é terminar.
// `compacto` mostra só a escolha do tópico (usado no cronômetro).
export function SeletorTopico({ edital, materia, valor, onChange, compacto = false }) {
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
    onChange({ materiaId, topicoId, etapa, concluir: concluirPadrao(etapa) });
  };

  const trocarEtapa = (etapa) =>
    onChange({ materiaId: valor.materiaId, topicoId: valor.topicoId, etapa, concluir: concluirPadrao(etapa) });

  const numero = (v) => {
    const n = parseInt(v, 10);
    return n > 0 ? n : undefined;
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

  const etapaAtual = ETAPAS.find((e) => e.id === valor?.etapa);
  const jaFeita = topicoAtual && !!topicoAtual.etapas[valor.etapa];
  const total = topicoAtual ? totalPaginas(valor, topicoAtual) : null;
  const auto = topicoAtual && !valor.concluir && concluiEfetivo(valor, topicoAtual);
  const campo =
    "w-16 rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-center font-mono text-xs text-slate-200";

  const select = (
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
  );

  // No cronômetro só se escolhe O QUE vai estudar; o que foi feito (etapa,
  // páginas, conclusão) se diz ao finalizar, no formulário da sessão.
  if (compacto) return <div className="mt-3">{select}</div>;

  return (
    <div className="mt-3">
      {select}
      {topicoAtual && (
        <div className="mt-3">
          <p className="mb-1.5 text-[11px] uppercase tracking-wider text-slate-500">O que você fez nesta sessão?</p>
          <div className="grid grid-cols-3 gap-1 rounded-lg border border-slate-700 bg-slate-950 p-1">
            {ETAPAS.map((e) => {
              const ativa = valor.etapa === e.id;
              const feita = !!topicoAtual.etapas[e.id];
              return (
                <button
                  key={e.id}
                  type="button"
                  title={feita ? `${e.nome} já concluída neste tópico` : e.nome}
                  onClick={() => trocarEtapa(e.id)}
                  className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition ${
                    ativa
                      ? "bg-amber-500 text-slate-950"
                      : feita
                        ? "text-emerald-400 hover:bg-slate-800"
                        : "text-slate-400 hover:bg-slate-800 hover:text-slate-200"
                  }`}
                >
                  {e.nome}
                  {feita && !ativa && " ✓"}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {topicoAtual && (
        <div className="mt-2 rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2.5 text-xs text-slate-400">
          {valor.etapa === "teoria" && !jaFeita && (
            <div className="mb-2 flex flex-wrap items-center gap-1.5">
              Parei na página
              <input
                type="number"
                inputMode="numeric"
                value={valor.paginaAte ?? ""}
                onChange={(e) => onChange({ ...valor, paginaAte: numero(e.target.value) })}
                placeholder={String(topicoAtual.paginas?.lida || "")}
                className={campo}
              />
              de
              <input
                type="number"
                inputMode="numeric"
                value={valor.paginasTotal ?? topicoAtual.paginas?.total ?? ""}
                onChange={(e) => onChange({ ...valor, paginasTotal: numero(e.target.value) })}
                placeholder="total"
                className={campo}
              />
              <span className="text-slate-600">(opcional)</span>
            </div>
          )}

          <label className="flex cursor-pointer items-center gap-2 text-slate-300">
            <input
              type="checkbox"
              checked={concluiEfetivo(valor, topicoAtual)}
              disabled={auto}
              onChange={(e) => onChange({ ...valor, concluir: e.target.checked })}
              className="h-4 w-4 accent-emerald-500"
            />
            {valor.etapa === "revisao" && jaFeita
              ? "Concluí uma nova revisão deste tópico"
              : `Concluí a etapa ${etapaAtual?.nome} deste tópico`}
            {auto && <span className="text-emerald-400">— última página</span>}
          </label>

          <p className="mt-1.5 text-[11px] text-slate-500">
            {concluiEfetivo(valor, topicoAtual)
              ? "A etapa será marcada como concluída ao registrar."
              : "Sem marcar, a sessão conta como progresso e a etapa continua aberta."}
            {(topicoAtual.minutos > 0 || topicoAtual.paginas?.lida > 0) && (
              <span className="text-slate-400">
                {" "}
                Até agora:
                {topicoAtual.paginas?.lida > 0 &&
                  ` p. ${topicoAtual.paginas.lida}${total ? `/${total}` : ""}`}
                {topicoAtual.paginas?.lida > 0 && topicoAtual.minutos > 0 && " ·"}
                {topicoAtual.minutos > 0 && ` ${fmtH(topicoAtual.minutos)} investidas`}.
              </span>
            )}
          </p>
        </div>
      )}
    </div>
  );
}
