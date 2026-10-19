import { useState } from "react";
import { Check, Plus, X } from "lucide-react";
import { Campo } from "./ui.jsx";
import { SeletorTopico, rotuloTopico } from "./SeletorTopico.jsx";
import { normalizarEscolha } from "../logica/edital.js";

const ENTRADA = "w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-200";

// Formulário único de fechamento de sessão. Serve aos dois caminhos:
//   • ao finalizar o cronômetro — minutos, matéria e tópico já vêm preenchidos;
//   • no registro manual — para estudo feito fora do cronômetro.
// É aqui, no fim, que se diz o que foi feito no tópico (etapa, página em que
// parou, se concluiu) — é quando a pessoa sabe.
// `embutido` desenha sem o cartão próprio, para viver dentro do cronômetro.
export function FormularioSessao({
  materias,
  edital,
  hoje,
  inicial = {},
  comData = true,
  embutido = false,
  titulo,
  onSalvar,
  onCancelar,
}) {
  const [data, setData] = useState(inicial.data || hoje);
  const [materia, setMateria] = useState(inicial.materia || materias[0]);
  const [minutos, setMinutos] = useState(inicial.minutos ? String(inicial.minutos) : "");
  const [questoes, setQuestoes] = useState("");
  const [acertos, setAcertos] = useState("");
  const [obs, setObs] = useState(inicial.obs || "");
  const [topico, setTopico] = useState(normalizarEscolha(inicial.topico));

  const min = parseInt(minutos, 10) || 0;
  const q = parseInt(questoes, 10) || 0;
  const valido = min > 0 || q > 0;

  const salvar = () => {
    if (!valido) return;
    const a = parseInt(acertos, 10) || 0;
    const rotulo = topico && rotuloTopico(edital, topico);
    onSalvar({
      data,
      materia,
      minutos: min,
      questoes: q,
      acertos: Math.min(a, q),
      obs: obs.trim(),
      ...(rotulo && { topico: { ...normalizarEscolha(topico), rotulo } }),
    });
  };

  return (
    <section
      className={embutido ? "mt-4 border-t border-slate-800 pt-4" : "rounded-2xl border border-slate-800 bg-slate-900 p-5"}
    >
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400">{titulo || "Nova sessão"}</h2>
        <button onClick={onCancelar} className="text-slate-500 hover:text-slate-300" aria-label="Fechar">
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className={`mt-4 grid gap-3 ${comData ? "grid-cols-2" : "grid-cols-1"}`}>
        {comData && (
          <Campo rotulo="Data">
            <input type="date" value={data} onChange={(e) => setData(e.target.value)} className={ENTRADA} />
          </Campo>
        )}
        <Campo rotulo="Matéria">
          <select
            value={materia}
            onChange={(e) => {
              setMateria(e.target.value);
              setTopico(null);
            }}
            className={ENTRADA}
          >
            {materias.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </Campo>
      </div>

      <SeletorTopico
        edital={edital}
        materia={materia}
        valor={topico}
        onChange={setTopico}
        onMateria={(m) => materias.includes(m) && setMateria(m)}
      />

      <div className="mt-3 grid grid-cols-2 gap-3">
        <Campo rotulo="Minutos líquidos">
          <input
            type="number"
            inputMode="numeric"
            value={minutos}
            onChange={(e) => setMinutos(e.target.value)}
            placeholder="60"
            className={ENTRADA}
          />
        </Campo>
        <Campo rotulo="Questões / acertos">
          <div className="flex gap-2">
            <input
              type="number"
              inputMode="numeric"
              value={questoes}
              onChange={(e) => setQuestoes(e.target.value)}
              placeholder="0"
              className={ENTRADA}
            />
            <input
              type="number"
              inputMode="numeric"
              value={acertos}
              onChange={(e) => setAcertos(e.target.value)}
              placeholder="0"
              className={ENTRADA}
            />
          </div>
        </Campo>
      </div>

      <input
        value={obs}
        onChange={(e) => setObs(e.target.value)}
        placeholder="Observação (caderno de erros, onde parou…)"
        className={`mt-3 ${ENTRADA}`}
      />

      <div className="mt-4 flex gap-2">
        <button
          onClick={onCancelar}
          className="rounded-xl bg-slate-800 px-4 py-2.5 text-sm font-semibold text-slate-200 hover:bg-slate-700"
        >
          Cancelar
        </button>
        <button
          onClick={salvar}
          disabled={!valido}
          className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-amber-400 disabled:opacity-40"
        >
          <Check className="w-4 h-4" /> Salvar sessão
        </button>
      </div>
    </section>
  );
}

// Registro manual: um botão que abre o mesmo formulário de sessão.
export function RegistroManual({ materias, edital, hoje, onAdd }) {
  const [aberto, setAberto] = useState(false);
  if (!aberto) {
    return (
      <button
        onClick={() => setAberto(true)}
        className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-700 bg-slate-900/50 px-4 py-4 text-sm font-medium text-slate-400 hover:border-slate-600 hover:text-slate-200"
      >
        <Plus className="w-4 h-4" /> Registrar sessão sem cronômetro
      </button>
    );
  }
  return (
    <FormularioSessao
      materias={materias}
      edital={edital}
      hoje={hoje}
      titulo="Sessão sem cronômetro"
      onSalvar={(s) => {
        onAdd(s);
        setAberto(false);
      }}
      onCancelar={() => setAberto(false)}
    />
  );
}
