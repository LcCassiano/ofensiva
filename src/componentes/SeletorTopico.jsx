import { Check } from "lucide-react";
import { ETAPAS, normalizarEscolha } from "../logica/edital.js";
import { fmtH } from "../logica/datas.js";

const acharTopico = (edital, materiaId, topicoId) =>
  edital?.materias.find((m) => m.id === materiaId)?.topicos.find((x) => x.id === topicoId) || null;

// Total de páginas em vigor: o digitado nesta sessão ou o já salvo no tópico.
const totalPaginas = (valor, t) => valor.paginasTotal || t?.paginas?.total || null;

// A Teoria fecha sozinha quando a página informada chega ao total.
const chegouAoFim = (valor, t) =>
  !!valor.paginaAte && !!totalPaginas(valor, t) && valor.paginaAte >= totalPaginas(valor, t);

export const concluiEtapa = (valor, t, etapa) =>
  valor.concluir.includes(etapa) || (etapa === "teoria" && chegouAoFim(valor, t));

// Texto curto do que foi feito no tópico, guardado na sessão para exibição:
// "Teoria (p. 32/70) + Questões ✓ · 1 Interpretação de textos".
export function rotuloTopico(edital, escolha) {
  const valor = normalizarEscolha(escolha);
  const t = valor && acharTopico(edital, valor.materiaId, valor.topicoId);
  if (!t || !valor.etapas.length) return "";
  const total = totalPaginas(valor, t);
  const partes = ETAPAS.filter((e) => valor.etapas.includes(e.id)).map((e) => {
    if (concluiEtapa(valor, t, e.id)) return `${e.nome} ✓`;
    if (e.id === "teoria" && valor.paginaAte) return `${e.nome} (p. ${valor.paginaAte}${total ? `/${total}` : ""})`;
    return `${e.nome} (em andamento)`;
  });
  return `${partes.join(" + ")} · ${t.codigo ? t.codigo + " " : ""}${t.titulo}`;
}

// Revisão costuma ser feita de uma vez; teoria e questões, em várias sessões.
const concluirPadrao = (etapa) => etapa === "revisao";

// Escolha opcional de tópico do edital para uma sessão. Mostra todas as
// matérias do edital — primeiro as ligadas à matéria da sessão — e, ao
// escolher um tópico de outra, avisa `onMateria` para a sessão acompanhar.
// valor: { materiaId, topicoId, etapas, concluir, paginaAte, paginasTotal }.
// A pessoa marca TUDO o que fez (ex.: teoria e questões); cada etapa marcada
// tem seu próprio "Concluí". Sem ele, a sessão só soma progresso no tópico.
// `compacto` mostra só a escolha do tópico (usado no cronômetro).
export function SeletorTopico({ edital, materia, valor: bruto, onChange, onMateria, compacto = false }) {
  const todas = edital?.materias || [];
  // Sem edital, avisar em vez de sumir: é o que faz a pessoa achar o recurso.
  if (!todas.length) {
    return compacto ? null : (
      <p className="mt-3 rounded-lg border border-dashed border-slate-700 px-3 py-2 text-xs text-slate-500">
        Importe o edital na aba <strong className="text-slate-300">Edital</strong> para registrar o progresso de cada
        tópico nesta sessão.
      </p>
    );
  }
  const materias = [...todas.filter((m) => m.vinculo === materia), ...todas.filter((m) => m.vinculo !== materia)];
  const valor = normalizarEscolha(bruto);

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
    const m = materias.find((x) => x.id === materiaId);
    const t = m.topicos.find((x) => x.id === topicoId);
    // Tópico de uma matéria do edital ligada a outra matéria do cronômetro:
    // a sessão passa a contar para ela.
    if (onMateria && m.vinculo && m.vinculo !== materia) onMateria(m.vinculo);
    // Sugere a primeira etapa ainda pendente — o próximo passo natural.
    const etapa = ETAPAS.find((e) => !t.etapas[e.id])?.id || "revisao";
    onChange({ materiaId, topicoId, etapas: [etapa], concluir: concluirPadrao(etapa) ? [etapa] : [] });
  };

  const alternarEtapa = (etapa) => {
    const marcada = valor.etapas.includes(etapa);
    onChange({
      ...valor,
      etapas: marcada ? valor.etapas.filter((x) => x !== etapa) : [...valor.etapas, etapa],
      concluir: marcada
        ? valor.concluir.filter((x) => x !== etapa)
        : concluirPadrao(etapa)
          ? [...valor.concluir, etapa]
          : valor.concluir,
    });
  };

  const alternarConcluir = (etapa, sim) =>
    onChange({
      ...valor,
      concluir: sim ? [...new Set([...valor.concluir, etapa])] : valor.concluir.filter((x) => x !== etapa),
    });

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
            <optgroup key={m.id} label={m.vinculo === materia ? m.nome : `${m.nome} (conta como ${m.vinculo})`}>
              {opcoes(m)}
            </optgroup>
          ))}
    </select>
  );

  // No cronômetro só se escolhe O QUE vai estudar; o que foi feito (etapas,
  // páginas, conclusão) se diz ao finalizar, no formulário da sessão.
  if (compacto) return <div className="mt-3">{select}</div>;

  const total = topicoAtual ? totalPaginas(valor, topicoAtual) : null;
  const campo =
    "w-16 rounded-md border border-slate-700 bg-slate-900 px-2 py-1 text-center font-mono text-xs text-slate-200";

  return (
    <div className="mt-3">
      {select}
      {topicoAtual && (
        <>
          <p className="mb-1.5 mt-3 text-[11px] uppercase tracking-wider text-slate-500">
            O que você fez nesta sessão? <span className="normal-case tracking-normal">(marque tudo o que fez)</span>
          </p>
          <div className="grid grid-cols-3 gap-1.5">
            {ETAPAS.map((e) => {
              const marcada = valor.etapas.includes(e.id);
              const feita = !!topicoAtual.etapas[e.id];
              return (
                <button
                  key={e.id}
                  type="button"
                  aria-pressed={marcada}
                  title={feita ? `${e.nome} já concluída neste tópico` : e.nome}
                  onClick={() => alternarEtapa(e.id)}
                  className={`flex items-center justify-center gap-1.5 rounded-lg border px-2 py-2 text-xs font-semibold transition ${
                    marcada
                      ? "border-amber-500 bg-amber-500/15 text-amber-200"
                      : "border-slate-700 bg-slate-950 text-slate-400 hover:border-slate-500 hover:text-slate-200"
                  }`}
                >
                  <span
                    className={`flex h-4 w-4 items-center justify-center rounded border ${
                      marcada ? "border-amber-400 bg-amber-500 text-slate-950" : "border-slate-600"
                    }`}
                  >
                    {marcada && <Check className="w-3 h-3" strokeWidth={3} />}
                  </span>
                  {e.nome}
                  {feita && <span className="font-normal text-emerald-400">✓</span>}
                </button>
              );
            })}
          </div>

          {valor.etapas.length === 0 ? (
            <p className="mt-2 text-[11px] text-slate-500">
              Marque o que você fez para o tópico receber o progresso desta sessão.
            </p>
          ) : (
            <div className="mt-2 divide-y divide-slate-800 rounded-lg border border-slate-800 bg-slate-950/60 text-xs text-slate-400">
              {ETAPAS.filter((e) => valor.etapas.includes(e.id)).map((e) => {
                const jaFeita = !!topicoAtual.etapas[e.id];
                const auto = e.id === "teoria" && !valor.concluir.includes("teoria") && chegouAoFim(valor, topicoAtual);
                return (
                  <div key={e.id} className="px-3 py-2.5">
                    <p className="mb-1.5 font-semibold text-slate-300">{e.nome}</p>
                    {e.id === "teoria" && !jaFeita && (
                      <div className="mb-2 flex flex-wrap items-center gap-1.5">
                        Parei na página
                        <input
                          type="number"
                          inputMode="numeric"
                          value={valor.paginaAte ?? ""}
                          onChange={(ev) => onChange({ ...valor, paginaAte: numero(ev.target.value) })}
                          placeholder={String(topicoAtual.paginas?.lida || "")}
                          className={campo}
                        />
                        de
                        <input
                          type="number"
                          inputMode="numeric"
                          value={valor.paginasTotal ?? topicoAtual.paginas?.total ?? ""}
                          onChange={(ev) => onChange({ ...valor, paginasTotal: numero(ev.target.value) })}
                          placeholder="total"
                          className={campo}
                        />
                        <span className="text-slate-600">(opcional)</span>
                      </div>
                    )}
                    {e.id === "questoes" && (
                      <p className="mb-2 text-[11px] text-slate-500">
                        Informe quantas fez e acertou nos campos de questões abaixo.
                      </p>
                    )}
                    <label className="flex cursor-pointer items-center gap-2 text-slate-300">
                      <input
                        type="checkbox"
                        checked={concluiEtapa(valor, topicoAtual, e.id)}
                        disabled={auto}
                        onChange={(ev) => alternarConcluir(e.id, ev.target.checked)}
                        className="h-4 w-4 accent-emerald-500"
                      />
                      {e.id === "revisao" && jaFeita
                        ? "Concluí uma nova revisão deste tópico"
                        : `Concluí ${e.id === "teoria" ? "a teoria" : e.id === "questoes" ? "as questões" : "a revisão"} deste tópico`}
                      {auto && <span className="text-emerald-400">— última página</span>}
                    </label>
                  </div>
                );
              })}
              <p className="px-3 py-2 text-[11px] text-slate-500">
                Etapas sem "Concluí" contam como progresso e continuam abertas.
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
        </>
      )}
    </div>
  );
}
