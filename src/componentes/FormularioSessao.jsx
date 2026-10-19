import { useState } from "react";
import { Plus, X } from "lucide-react";
import { Campo } from "./ui.jsx";
import { SeletorTopico, rotuloTopico } from "./SeletorTopico.jsx";

// Registro manual de sessão — para lançar estudo feito fora do cronômetro,
// corrigir minutos ou anotar questões e acertos.
export function FormularioSessao({ materias, edital, onAdd, hoje }) {
  const [aberto, setAberto] = useState(false);
  const [data, setData] = useState(hoje);
  const [materia, setMateria] = useState(materias[0]);
  const [minutos, setMinutos] = useState("");
  const [questoes, setQuestoes] = useState("");
  const [acertos, setAcertos] = useState("");
  const [obs, setObs] = useState("");
  const [topico, setTopico] = useState(null);

  const salvar = () => {
    const min = parseInt(minutos, 10) || 0;
    const q = parseInt(questoes, 10) || 0;
    const a = parseInt(acertos, 10) || 0;
    if (min <= 0 && q <= 0) return;
    onAdd({
      data,
      materia,
      minutos: min,
      questoes: q,
      acertos: Math.min(a, q),
      obs: obs.trim(),
      ...(topico && rotuloTopico(edital, topico) && { topico: { ...topico, rotulo: rotuloTopico(edital, topico) } }),
    });
    setMinutos("");
    setQuestoes("");
    setAcertos("");
    setObs("");
    setTopico(null);
    setAberto(false);
  };

  if (!aberto) {
    return (
      <button
        onClick={() => setAberto(true)}
        className="flex w-full items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-700 bg-slate-900/50 px-4 py-4 text-sm font-medium text-slate-400 hover:border-slate-600 hover:text-slate-200"
      >
        <Plus className="w-4 h-4" /> Registrar sessão manualmente
      </button>
    );
  }

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400">Nova sessão</h2>
        <button onClick={() => setAberto(false)} className="text-slate-500 hover:text-slate-300">
          <X className="w-4 h-4" />
        </button>
      </div>
      <div className="mt-4 grid grid-cols-2 gap-3">
        <Campo rotulo="Data">
          <input
            type="date"
            value={data}
            onChange={(e) => setData(e.target.value)}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-200"
          />
        </Campo>
        <Campo rotulo="Matéria">
          <select
            value={materia}
            onChange={(e) => {
              setMateria(e.target.value);
              setTopico(null);
            }}
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-200"
          >
            {materias.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </Campo>
        <Campo rotulo="Minutos líquidos">
          <input
            type="number"
            inputMode="numeric"
            value={minutos}
            onChange={(e) => setMinutos(e.target.value)}
            placeholder="60"
            className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-200"
          />
        </Campo>
        <Campo rotulo="Questões / acertos">
          <div className="flex gap-2">
            <input
              type="number"
              inputMode="numeric"
              value={questoes}
              onChange={(e) => setQuestoes(e.target.value)}
              placeholder="20"
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-200"
            />
            <input
              type="number"
              inputMode="numeric"
              value={acertos}
              onChange={(e) => setAcertos(e.target.value)}
              placeholder="16"
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-200"
            />
          </div>
        </Campo>
      </div>
      <SeletorTopico edital={edital} materia={materia} valor={topico} onChange={setTopico} />
      <input
        value={obs}
        onChange={(e) => setObs(e.target.value)}
        placeholder="Observação (tópico, caderno de erros…)"
        className="mt-3 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-200"
      />
      <button
        onClick={salvar}
        className="mt-4 w-full rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-amber-400"
      >
        Salvar sessão
      </button>
    </section>
  );
}
