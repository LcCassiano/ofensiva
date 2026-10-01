import { useState, useMemo } from "react";
import { Shield, Award, Snowflake } from "lucide-react";
import { addDays, fromKey, fmtH, DIAS_SEMANA } from "../logica/datas.js";
import { Painel, Cartao, Legenda } from "./ui.jsx";

// Aba de constância: mapa de 13 semanas (estilo GitHub), gestão de proteções e
// conquistas. Recebe protegidos/diaCumprido já prontos do hook de ofensiva.
export function AbaConstancia({
  porDia, config, hoje, protegidos, diaCumprido, disponiveis, usadas, onUsar, onDevolver,
  ofensiva, recorde, totalDias,
}) {
  const [planejar, setPlanejar] = useState(addDays(hoje, 1));

  // 13 colunas de 7 dias, terminando no fim da semana atual.
  const semanas = useMemo(() => {
    const fim = fromKey(hoje);
    const finalSemana = addDays(hoje, 6 - fim.getDay());
    const inicio = addDays(finalSemana, -(13 * 7 - 1));
    const cols = [];
    let k = inicio;
    for (let s = 0; s < 13; s++) {
      const col = [];
      for (let d = 0; d < 7; d++) {
        col.push(k);
        k = addDays(k, 1);
      }
      cols.push(col);
    }
    return cols;
  }, [hoje]);

  const corDia = (k) => {
    if (k > hoje) return "bg-slate-900 border border-slate-800/60";
    if (protegidos.has(k)) return "bg-sky-500/80";
    const d = porDia[k];
    if (!d || d.minutos === 0) return "bg-slate-800/70";
    if (d.minutos >= config.metaIdealMinutos) return "bg-violet-400";
    if (diaCumprido(k)) return "bg-amber-500";
    return "bg-amber-900";
  };

  const conquistas = [
    { id: 1, nome: "Primeira chama", desc: "1 dia", ok: recorde >= 1 },
    { id: 2, nome: "Semana fechada", desc: "7 dias seguidos", ok: recorde >= 7 },
    { id: 3, nome: "Quinzena", desc: "14 dias seguidos", ok: recorde >= 14 },
    { id: 4, nome: "Mês inteiro", desc: "30 dias seguidos", ok: recorde >= 30 },
    { id: 5, nome: "Maratonista", desc: "50 dias seguidos", ok: recorde >= 50 },
    { id: 6, nome: "Centurião", desc: "100 dias válidos no total", ok: totalDias >= 100 },
  ];

  return (
    <>
      <Painel titulo="Mapa de constância — 13 semanas">
        <div className="flex gap-1 overflow-x-auto pb-1">
          <div className="mr-1 flex shrink-0 flex-col gap-1 pt-0">
            {DIAS_SEMANA.map((d, i) => (
              <div key={d} className="h-4 text-[9px] leading-4 text-slate-600">
                {i % 2 === 1 ? d : ""}
              </div>
            ))}
          </div>
          {semanas.map((col, i) => (
            <div key={i} className="flex shrink-0 flex-col gap-1">
              {col.map((k) => (
                <div
                  key={k}
                  title={`${k} — ${porDia[k] ? fmtH(porDia[k].minutos) : "sem estudo"}${
                    protegidos.has(k) ? " (protegido)" : ""
                  }`}
                  className={`h-4 w-4 rounded-sm ${corDia(k)} ${k === hoje ? "ring-1 ring-slate-300" : ""}`}
                />
              ))}
            </div>
          ))}
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-4 text-[11px] text-slate-500">
          <Legenda cor="bg-slate-800/70" texto="sem estudo" />
          <Legenda cor="bg-amber-900" texto="abaixo do mínimo" />
          <Legenda cor="bg-amber-500" texto="dia válido" />
          <Legenda cor="bg-violet-400" texto="meta ideal" />
          <Legenda cor="bg-sky-500/80" texto="protegido" />
        </div>
      </Painel>

      <section className="rounded-2xl border border-sky-500/20 bg-sky-500/5 p-5">
        <div className="flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-sky-300">
            <Shield className="w-4 h-4" /> Proteções de ofensiva
          </h2>
          <span className="font-mono text-lg font-bold text-sky-300">{disponiveis}</span>
        </div>
        <p className="mt-2 text-sm text-slate-400">
          Você ganha 1 proteção a cada {config.diasPorProtecao} dias válidos, guardando no máximo{" "}
          {config.protecaoMax}. Um dia protegido não quebra a ofensiva — mas também não soma. Use para viagem,
          plantão na distribuidora ou imprevisto real.
        </p>

        <div className="mt-4 flex flex-wrap items-end gap-2">
          <label className="flex-1">
            <span className="mb-1 block text-[11px] uppercase tracking-wider text-slate-500">
              Planejar ausência
            </span>
            <input
              type="date"
              value={planejar}
              onChange={(e) => setPlanejar(e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-200"
            />
          </label>
          <button
            onClick={() => onUsar(planejar)}
            disabled={disponiveis <= 0 || protegidos.has(planejar)}
            className="rounded-lg bg-sky-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-sky-400 disabled:opacity-40"
          >
            Proteger dia
          </button>
        </div>

        {usadas.length > 0 && (
          <ul className="mt-4 space-y-1.5 border-t border-sky-500/20 pt-3">
            {usadas
              .slice()
              .reverse()
              .map((d) => (
                <li key={d} className="flex items-center justify-between text-sm">
                  <span className="flex items-center gap-2 text-slate-300">
                    <Snowflake className="w-3.5 h-3.5 text-sky-400" />
                    <span className="font-mono">{d}</span>
                    {d > hoje && <span className="text-xs text-slate-500">agendado</span>}
                  </span>
                  <button onClick={() => onDevolver(d)} className="text-xs text-slate-500 hover:text-rose-400">
                    devolver
                  </button>
                </li>
              ))}
          </ul>
        )}
      </section>

      <Painel titulo="Conquistas">
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {conquistas.map((c) => (
            <li
              key={c.id}
              className={`rounded-xl border p-3 ${
                c.ok ? "border-amber-500/30 bg-amber-500/10" : "border-slate-800 bg-slate-900"
              }`}
            >
              <Award className={`w-5 h-5 ${c.ok ? "text-amber-400" : "text-slate-700"}`} />
              <p className={`mt-2 text-sm font-semibold ${c.ok ? "text-amber-200" : "text-slate-500"}`}>
                {c.nome}
              </p>
              <p className="text-[11px] text-slate-500">{c.desc}</p>
            </li>
          ))}
        </ul>
      </Painel>

      <section className="grid grid-cols-3 gap-3">
        <Cartao rotulo="ofensiva atual" valor={String(ofensiva)} />
        <Cartao rotulo="recorde" valor={String(recorde)} />
        <Cartao rotulo="dias válidos" valor={String(totalDias)} />
      </section>
    </>
  );
}
