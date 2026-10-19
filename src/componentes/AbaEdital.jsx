import { useState } from "react";
import { BookOpen, ChevronDown, Crown, FileText, Plus, Sparkles, Trash2, X } from "lucide-react";
import {
  ETAPAS,
  MARCOS,
  interpretarEdital,
  sugerirVinculo,
  resumirTopicos,
  filhosDe,
  dominado,
} from "../logica/edital.js";
import { Campo, Painel } from "./ui.jsx";

// Aba do edital: o conteúdo da prova como um mapa de conquistas. Cada tópico
// tem três etapas (Teoria, Questões, Revisão) clicáveis; a matéria enche até o
// 100% e o edital inteiro até a coroa.
export function AbaEdital({ edital, resumo, materiasApp, diasProva, onImportar, onMarcar, onRemoverMateria, onVincular }) {
  const vazio = edital.materias.length === 0;
  const [importando, setImportando] = useState(false);

  return (
    <>
      {vazio ? (
        <section className="rounded-2xl border border-amber-500/30 bg-gradient-to-br from-amber-500/10 to-slate-900 p-6 text-center">
          <BookOpen className="mx-auto w-10 h-10 text-amber-400" />
          <h2 className="mt-3 text-lg font-semibold text-slate-100">Transforme o edital num mapa de conquistas</h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-slate-400">
            Cole o conteúdo programático. Cada tópico vira uma casa com três etapas — teoria, questões e
            revisão — e cada etapa fechada enche a sua barra rumo aos 100%.
          </p>
        </section>
      ) : (
        <Panorama resumo={resumo} diasProva={diasProva} />
      )}

      {vazio || importando ? (
        <Importador
          materiasApp={materiasApp}
          podeFechar={!vazio}
          onFechar={() => setImportando(false)}
          onImportar={(lista) => {
            onImportar(lista);
            setImportando(false);
          }}
        />
      ) : (
        <button
          onClick={() => setImportando(true)}
          className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-700 bg-slate-900/50 px-4 py-3 text-sm font-medium text-slate-400 hover:border-slate-600 hover:text-slate-200"
        >
          <Plus className="w-4 h-4" /> Adicionar matérias ao edital
        </button>
      )}

      {edital.materias.map((m) => (
        <CartaoMateria
          key={m.id}
          materia={m}
          conquistada={!!edital.conquistas[m.id]}
          materiasApp={materiasApp}
          onMarcar={onMarcar}
          onRemover={() => onRemoverMateria(m.id)}
          onVincular={(v) => onVincular(m.id, v)}
        />
      ))}
    </>
  );
}

/* ---------- Panorama: anel de progresso + próximo marco ---------- */
function Panorama({ resumo, diasProva }) {
  const pct = resumo.pct;
  const raio = 52;
  const circ = 2 * Math.PI * raio;
  const restantes = resumo.etapasTotal - resumo.feitas;
  const ritmo = diasProva > 0 ? restantes / diasProva : null;

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
      <div className="flex flex-col items-center gap-5 sm:flex-row">
        <div className="relative h-32 w-32 shrink-0">
          <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
            <circle cx="60" cy="60" r={raio} fill="none" stroke="#1e293b" strokeWidth="10" />
            <circle
              cx="60"
              cy="60"
              r={raio}
              fill="none"
              stroke={resumo.completo ? "#facc15" : "#f59e0b"}
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={circ}
              strokeDashoffset={circ * (1 - pct / 100)}
              className="transition-all duration-700"
            />
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            {resumo.completo && <Crown className="w-5 h-5 text-yellow-300" />}
            <span className="font-mono text-2xl font-bold text-slate-100">{Math.floor(pct)}%</span>
            <span className="text-[10px] uppercase tracking-widest text-slate-500">do edital</span>
          </div>
        </div>

        <div className="w-full flex-1 space-y-3">
          <div className="grid grid-cols-3 gap-3">
            <Numero valor={`${resumo.dominados}/${resumo.total}`} rotulo="tópicos dominados" />
            <Numero valor={resumo.feitas} rotulo="etapas feitas" />
            <Numero valor={restantes} rotulo="etapas restantes" />
          </div>
          {resumo.proximo && (
            <p className="rounded-xl border border-violet-500/30 bg-violet-500/10 px-3 py-2 text-sm text-violet-100">
              Faltam <strong>{resumo.proximo.faltam}</strong>{" "}
              {resumo.proximo.faltam === 1 ? "etapa" : "etapas"} para{" "}
              <strong>{resumo.proximo.marco}%</strong> de {resumo.proximo.materia}
            </p>
          )}
          {ritmo !== null && restantes > 0 && (
            <p className="text-xs text-slate-500">
              {diasProva} dias até a prova · ritmo para fechar a tempo:{" "}
              <span className="font-mono text-slate-300">{ritmo < 10 ? ritmo.toFixed(1) : Math.ceil(ritmo)}</span>{" "}
              etapas/dia
            </p>
          )}
          {resumo.completo && (
            <p className="text-sm font-medium text-yellow-300">Edital completo. Agora é revisar e manter tudo vivo.</p>
          )}
        </div>
      </div>
    </section>
  );
}

function Numero({ valor, rotulo }) {
  return (
    <div>
      <p className="font-mono text-lg font-semibold text-slate-100">{valor}</p>
      <p className="text-[10px] uppercase leading-tight tracking-wider text-slate-500">{rotulo}</p>
    </div>
  );
}

/* ---------- Importador: cola o texto, confere a prévia, confirma ---------- */
const NOVA = "__nova__";

function Importador({ materiasApp, podeFechar, onFechar, onImportar }) {
  const [texto, setTexto] = useState("");
  const [nomePadrao, setNomePadrao] = useState("");
  const [previa, setPrevia] = useState(null);

  const analisar = () => {
    const lista = interpretarEdital(texto, nomePadrao).map((m) => ({
      ...m,
      vinculo: sugerirVinculo(m.nome, materiasApp) || NOVA,
    }));
    setPrevia(lista);
  };

  const alterar = (i, campo, valor) =>
    setPrevia((p) => p.map((m, j) => (j === i ? { ...m, [campo]: valor } : m)));

  const confirmar = () =>
    onImportar(
      previa.map((m) => ({
        nome: m.nome.trim() || "Matéria",
        vinculo: m.vinculo === NOVA ? m.nome.trim() : m.vinculo,
        novaMateria: m.vinculo === NOVA,
        topicos: m.topicos,
      }))
    );

  return (
    <Painel titulo="Importar conteúdo do edital">
      {podeFechar && (
        <button onClick={onFechar} className="float-right -mt-9 text-slate-500 hover:text-slate-300">
          <X className="w-4 h-4" />
        </button>
      )}

      {!previa ? (
        <>
          <p className="mb-3 text-xs text-slate-500">
            Copie do PDF o conteúdo programático (uma matéria ou todas) e cole abaixo. Títulos em maiúsculas
            ("LÍNGUA PORTUGUESA:") viram matérias; itens numerados (1, 1.1, 1.1.2…) viram tópicos. Sem
            numeração, cada linha vira um tópico.
          </p>
          <textarea
            value={texto}
            onChange={(e) => setTexto(e.target.value)}
            rows={8}
            placeholder={"LÍNGUA PORTUGUESA: 1 Compreensão e interpretação de textos. 2 Ortografia oficial. 3 Coesão textual. 3.1 Emprego de elementos de referenciação…"}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 font-mono text-xs text-slate-200"
          />
          <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
            <Campo rotulo="Nome da matéria, se o texto não tiver título">
              <input
                value={nomePadrao}
                onChange={(e) => setNomePadrao(e.target.value)}
                placeholder="Ex.: Português"
                className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-200"
              />
            </Campo>
            <button
              onClick={analisar}
              disabled={!texto.trim()}
              className="flex items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-40"
            >
              <FileText className="w-4 h-4" /> Analisar texto
            </button>
          </div>
        </>
      ) : previa.length === 0 ? (
        <div className="text-sm text-slate-400">
          Não encontrei tópicos nesse texto.{" "}
          <button onClick={() => setPrevia(null)} className="text-amber-400 hover:underline">
            Voltar e ajustar
          </button>
        </div>
      ) : (
        <>
          <p className="mb-3 text-xs text-slate-500">
            Confira antes de salvar: ajuste nomes e diga a qual matéria do cronômetro cada uma pertence — é
            assim que as sessões de estudo enchem o edital.
          </p>
          <ul className="space-y-3">
            {previa.map((m, i) => (
              <li key={i} className="rounded-xl border border-slate-800 bg-slate-950 p-3">
                <div className="flex items-center gap-2">
                  <input
                    value={m.nome}
                    onChange={(e) => alterar(i, "nome", e.target.value)}
                    className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 py-1.5 text-sm font-medium text-slate-100"
                  />
                  <span className="shrink-0 font-mono text-xs text-slate-400">{m.topicos.length} tópicos</span>
                  <button
                    onClick={() => setPrevia((p) => p.filter((_, j) => j !== i))}
                    className="shrink-0 text-slate-600 hover:text-rose-400"
                    aria-label="Descartar matéria"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
                <label className="mt-2 flex items-center gap-2 text-xs text-slate-500">
                  conta como
                  <select
                    value={m.vinculo}
                    onChange={(e) => alterar(i, "vinculo", e.target.value)}
                    className="min-w-0 flex-1 rounded-lg border border-slate-700 bg-slate-900 px-2 py-1 text-xs text-slate-200"
                  >
                    {materiasApp.map((x) => (
                      <option key={x} value={x}>
                        {x}
                      </option>
                    ))}
                    <option value={NOVA}>+ nova matéria: {m.nome}</option>
                  </select>
                </label>
                <ol className="mt-2 max-h-36 overflow-y-auto text-xs text-slate-400">
                  {m.topicos.map((t, j) => (
                    <li key={j} className="truncate py-0.5" style={{ paddingLeft: t.nivel * 14 }}>
                      {t.codigo && <span className="mr-1.5 font-mono text-slate-600">{t.codigo}</span>}
                      {t.titulo}
                    </li>
                  ))}
                </ol>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex gap-2">
            <button
              onClick={() => setPrevia(null)}
              className="rounded-xl bg-slate-800 px-4 py-2.5 text-sm font-semibold text-slate-200 hover:bg-slate-700"
            >
              Voltar
            </button>
            <button
              onClick={confirmar}
              className="flex-1 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-amber-400"
            >
              Adicionar {previa.length} {previa.length === 1 ? "matéria" : "matérias"} ao edital
            </button>
          </div>
        </>
      )}
    </Painel>
  );
}

/* ---------- Cartão de uma matéria ---------- */
function CartaoMateria({ materia, conquistada, materiasApp, onMarcar, onRemover, onVincular }) {
  const [aberto, setAberto] = useState(false);
  const [confirmando, setConfirmando] = useState(false);
  const [ultimo, setUltimo] = useState(null); // etapa recém-marcada, para animar só ela
  const r = resumirTopicos(materia.topicos);

  const alternar = (t, etapa) => {
    const marcar = !t.etapas[etapa];
    if (marcar) setUltimo(`${t.id}|${etapa}`);
    onMarcar(materia.id, t.id, etapa, marcar);
  };

  return (
    <section
      className={`rounded-2xl border bg-slate-900 transition ${
        r.completa ? "border-yellow-400/50 shadow-[0_0_24px_-8px_rgba(250,204,21,0.5)]" : "border-slate-800"
      }`}
    >
      <button onClick={() => setAberto((a) => !a)} className="w-full p-5 text-left">
        <div className="flex items-center gap-3">
          {r.completa && <Crown className="w-5 h-5 shrink-0 text-yellow-300" />}
          <h3 className="min-w-0 flex-1 truncate font-semibold text-slate-100">{materia.nome}</h3>
          <span className="shrink-0 font-mono text-sm text-slate-400">
            <strong className={r.completa ? "text-yellow-300" : "text-slate-100"}>{Math.floor(r.pct)}%</strong>
          </span>
          <ChevronDown className={`w-4 h-4 shrink-0 text-slate-500 transition ${aberto ? "rotate-180" : ""}`} />
        </div>
        {/* Barra com os marcos de 25/50/75% como entalhes. */}
        <div className="relative mt-3 h-2.5 overflow-hidden rounded-full bg-slate-800">
          <div
            className={`h-full rounded-full transition-all duration-700 ${
              r.completa ? "bg-gradient-to-r from-amber-400 to-yellow-300" : "bg-gradient-to-r from-amber-600 to-amber-400"
            }`}
            style={{ width: `${r.pct}%` }}
          />
          {MARCOS.slice(0, -1).map((mk) => (
            <span key={mk} className="absolute top-0 h-full w-0.5 bg-slate-950/70" style={{ left: `${mk}%` }} />
          ))}
        </div>
        <p className="mt-2 text-xs text-slate-500">
          {r.dominados}/{r.total} tópicos dominados · {r.feitas}/{r.etapasTotal} etapas
          {materia.vinculo && <span className="text-slate-600"> · conta como {materia.vinculo}</span>}
        </p>
      </button>

      {aberto && (
        <div className="border-t border-slate-800 px-3 pb-4 pt-2 sm:px-5">
          <style>{`
            @keyframes chipPop {
              0%   { transform: scale(0.6); }
              50%  { transform: scale(1.3); box-shadow: 0 0 0 6px rgba(52,211,153,0.25); }
              100% { transform: scale(1); }
            }
          `}</style>
          <ul>
            {materia.topicos.map((t, i) =>
              t.folha ? (
                <LinhaTopico key={t.id} t={t} ultimo={ultimo} onAlternar={alternar} />
              ) : (
                <LinhaGrupo key={t.id} t={t} filhos={filhosDe(materia.topicos, i)} />
              )
            )}
          </ul>

          <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-800 pt-3 text-xs text-slate-500">
            conta como
            <select
              value={materia.vinculo || ""}
              onChange={(e) => onVincular(e.target.value)}
              className="rounded-lg border border-slate-700 bg-slate-950 px-2 py-1 text-xs text-slate-200"
            >
              {!materiasApp.includes(materia.vinculo) && <option value={materia.vinculo || ""}>{materia.vinculo || "—"}</option>}
              {materiasApp.map((x) => (
                <option key={x} value={x}>
                  {x}
                </option>
              ))}
            </select>
            <span className="flex-1" />
            {confirmando ? (
              <>
                <span className="text-rose-300">Apagar a matéria e o progresso dela?</span>
                <button onClick={onRemover} className="rounded-lg bg-rose-500/20 px-2.5 py-1 font-semibold text-rose-300 hover:bg-rose-500/30">
                  Apagar
                </button>
                <button onClick={() => setConfirmando(false)} className="px-1.5 py-1 text-slate-400 hover:text-slate-200">
                  Cancelar
                </button>
              </>
            ) : (
              <button onClick={() => setConfirmando(true)} className="flex items-center gap-1 hover:text-rose-400">
                <Trash2 className="w-3.5 h-3.5" /> Remover matéria
              </button>
            )}
          </div>
          {conquistada && (
            <p className="mt-2 text-[11px] text-yellow-300/70">
              Conquistada — rendeu uma proteção bônus de ofensiva.
            </p>
          )}
        </div>
      )}
    </section>
  );
}

function LinhaTopico({ t, ultimo, onAlternar }) {
  const dom = dominado(t);
  return (
    <li
      className={`flex items-center gap-3 rounded-lg py-1.5 pr-1 ${dom ? "bg-amber-500/10" : ""}`}
      style={{ paddingLeft: 8 + t.nivel * 16 }}
    >
      <div className="min-w-0 flex-1">
        <p className={`text-sm leading-snug ${dom ? "text-amber-100" : "text-slate-300"}`}>
          {t.codigo && <span className="mr-1.5 font-mono text-xs text-slate-500">{t.codigo}</span>}
          {t.titulo}
          {dom && <Sparkles className="ml-1.5 inline w-3.5 h-3.5 text-amber-300" />}
        </p>
        {t.questoes > 0 && (
          <p className="font-mono text-[10px] text-slate-500">
            {t.acertos}/{t.questoes} questões · {Math.round((t.acertos / t.questoes) * 100)}%
          </p>
        )}
      </div>
      <div className="flex shrink-0 gap-1">
        {ETAPAS.map((e) => {
          const feita = !!t.etapas[e.id];
          const animar = feita && ultimo === `${t.id}|${e.id}`;
          return (
            <button
              key={e.id}
              onClick={() => onAlternar(t, e.id)}
              title={`${e.nome}${feita ? ` — concluída em ${t.etapas[e.id].split("-").reverse().join("/")}` : ""}`}
              className={`h-7 w-7 rounded-full border text-[11px] font-bold transition ${
                feita
                  ? dom
                    ? "border-amber-300 bg-amber-400 text-slate-950"
                    : "border-emerald-400 bg-emerald-500 text-slate-950"
                  : "border-slate-700 text-slate-500 hover:border-slate-500 hover:text-slate-300"
              }`}
              style={animar ? { animation: "chipPop 0.45s ease-out" } : undefined}
            >
              {e.curto}
            </button>
          );
        })}
      </div>
    </li>
  );
}

function LinhaGrupo({ t, filhos }) {
  const r = resumirTopicos(filhos);
  return (
    <li className="mt-2 flex items-center gap-3 py-1 pr-1" style={{ paddingLeft: 8 + t.nivel * 16 }}>
      <p className={`min-w-0 flex-1 text-sm font-semibold ${r.completa ? "text-amber-200" : "text-slate-200"}`}>
        {t.codigo && <span className="mr-1.5 font-mono text-xs text-slate-500">{t.codigo}</span>}
        {t.titulo}
      </p>
      <span className="shrink-0 font-mono text-[11px] text-slate-500">
        {r.dominados}/{r.total}
      </span>
    </li>
  );
}
