import { useMemo } from "react";
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  ComposedChart, Line, ReferenceLine, PieChart, Pie, Cell,
} from "recharts";
import { addDays, ddmm, fmtH } from "../logica/datas.js";
import { CORES } from "../logica/constantes.js";
import { Painel, Cartao, Vazio } from "./ui.jsx";

// Aba de gráficos: horas líquidas por dia, questões acumuladas, distribuição e
// aproveitamento por matéria. Só apresenta os agregados que já vêm de porDia.
export function AbaGraficos({ porDia, sessoes, config, hoje }) {
  const dias14 = useMemo(() => {
    const arr = [];
    for (let i = 13; i >= 0; i--) {
      const k = addDays(hoje, -i);
      const d = porDia[k];
      arr.push({ dia: ddmm(k), horas: d ? +(d.minutos / 60).toFixed(2) : 0 });
    }
    return arr;
  }, [porDia, hoje]);

  const dias30 = useMemo(() => {
    const arr = [];
    let acc = 0;
    for (let i = 29; i >= 0; i--) {
      const k = addDays(hoje, -i);
      const d = porDia[k];
      acc += d ? d.questoes : 0;
      arr.push({ dia: ddmm(k), questoes: d ? d.questoes : 0, acumulado: acc });
    }
    return arr;
  }, [porDia, hoje]);

  const porMateria = useMemo(() => {
    const m = {};
    for (const s of sessoes) {
      if (!m[s.materia]) m[s.materia] = { materia: s.materia, minutos: 0, questoes: 0, acertos: 0 };
      m[s.materia].minutos += s.minutos;
      m[s.materia].questoes += s.questoes || 0;
      m[s.materia].acertos += s.acertos || 0;
    }
    return Object.values(m).sort((a, b) => b.minutos - a.minutos);
  }, [sessoes]);

  const totais = useMemo(() => {
    const min = sessoes.reduce((a, s) => a + s.minutos, 0);
    const q = sessoes.reduce((a, s) => a + (s.questoes || 0), 0);
    const ac = sessoes.reduce((a, s) => a + (s.acertos || 0), 0);
    return { min, q, ac, pct: q ? Math.round((ac / q) * 100) : 0 };
  }, [sessoes]);

  if (!sessoes.length) {
    return <Vazio texto="Registre a primeira sessão para os gráficos aparecerem." />;
  }

  const eixo = { stroke: "#64748b", fontSize: 11 };
  const tooltipEstilo = {
    contentStyle: {
      background: "#0f172a",
      border: "1px solid #1e293b",
      borderRadius: 10,
      fontSize: 12,
      color: "#e2e8f0",
    },
  };

  return (
    <>
      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Cartao rotulo="horas líquidas" valor={(totais.min / 60).toFixed(1)} />
        <Cartao rotulo="questões" valor={String(totais.q)} />
        <Cartao rotulo="aproveitamento" valor={`${totais.pct}%`} />
        <Cartao rotulo="média/dia útil" valor={fmtH(totais.min / Math.max(1, Object.keys(porDia).length))} />
      </section>

      <Painel titulo="Horas líquidas — últimos 14 dias">
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={dias14} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
              <XAxis dataKey="dia" tick={eixo} axisLine={false} tickLine={false} interval={1} />
              <YAxis tick={eixo} axisLine={false} tickLine={false} />
              <Tooltip {...tooltipEstilo} formatter={(v) => [`${v} h`, "líquidas"]} />
              <ReferenceLine
                y={config.metaMinutos / 60}
                stroke="#f59e0b"
                strokeDasharray="4 4"
                label={{ value: "mínimo", fill: "#f59e0b", fontSize: 10, position: "insideTopRight" }}
              />
              <ReferenceLine y={config.metaIdealMinutos / 60} stroke="#a78bfa" strokeDasharray="4 4" />
              <Bar dataKey="horas" radius={[4, 4, 0, 0]}>
                {dias14.map((d, i) => (
                  <Cell
                    key={i}
                    fill={
                      d.horas * 60 >= config.metaIdealMinutos
                        ? "#a78bfa"
                        : d.horas * 60 >= config.metaMinutos
                        ? "#f59e0b"
                        : d.horas > 0
                        ? "#78350f"
                        : "#1e293b"
                    }
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Painel>

      <Painel titulo="Questões resolvidas — 30 dias (barra = dia, linha = acumulado)">
        <div className="h-56">
          <ResponsiveContainer width="100%" height="100%">
            <ComposedChart data={dias30} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1e293b" vertical={false} />
              <XAxis dataKey="dia" tick={eixo} axisLine={false} tickLine={false} interval={4} />
              <YAxis yAxisId="l" tick={eixo} axisLine={false} tickLine={false} />
              <YAxis yAxisId="r" orientation="right" tick={eixo} axisLine={false} tickLine={false} />
              <Tooltip {...tooltipEstilo} />
              <ReferenceLine yAxisId="l" y={config.metaQuestoes} stroke="#38bdf8" strokeDasharray="4 4" />
              <Bar yAxisId="l" dataKey="questoes" fill="#0369a1" radius={[3, 3, 0, 0]} name="no dia" />
              <Line
                yAxisId="r"
                type="monotone"
                dataKey="acumulado"
                stroke="#38bdf8"
                strokeWidth={2}
                dot={false}
                name="acumulado"
              />
            </ComposedChart>
          </ResponsiveContainer>
        </div>
      </Painel>

      <Painel titulo="Distribuição de horas por matéria">
        <div className="flex flex-col items-center gap-4 sm:flex-row">
          <div className="h-48 w-full sm:w-1/2">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={porMateria}
                  dataKey="minutos"
                  nameKey="materia"
                  innerRadius={45}
                  outerRadius={72}
                  paddingAngle={2}
                  stroke="none"
                >
                  {porMateria.map((_, i) => (
                    <Cell key={i} fill={CORES[i % CORES.length]} />
                  ))}
                </Pie>
                <Tooltip {...tooltipEstilo} formatter={(v) => fmtH(v)} />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <ul className="w-full space-y-1.5 sm:w-1/2">
            {porMateria.map((m, i) => (
              <li key={m.materia} className="flex items-center gap-2 text-xs">
                <span
                  className="h-2.5 w-2.5 shrink-0 rounded-sm"
                  style={{ background: CORES[i % CORES.length] }}
                />
                <span className="flex-1 truncate text-slate-300">{m.materia}</span>
                <span className="font-mono text-slate-400">{fmtH(m.minutos)}</span>
              </li>
            ))}
          </ul>
        </div>
      </Painel>

      <Painel titulo="Aproveitamento por matéria">
        <ul className="space-y-3">
          {porMateria
            .filter((m) => m.questoes > 0)
            .sort((a, b) => a.acertos / a.questoes - b.acertos / b.questoes)
            .map((m) => {
              const pct = Math.round((m.acertos / m.questoes) * 100);
              const cor = pct >= 75 ? "bg-emerald-500" : pct >= 60 ? "bg-amber-500" : "bg-rose-500";
              return (
                <li key={m.materia}>
                  <div className="flex items-baseline justify-between text-xs">
                    <span className="text-slate-300">{m.materia}</span>
                    <span className="font-mono text-slate-400">
                      <strong className="text-slate-100">{pct}%</strong> · {m.acertos}/{m.questoes}
                    </span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-800">
                    <div className={`h-full ${cor}`} style={{ width: `${pct}%` }} />
                  </div>
                </li>
              );
            })}
        </ul>
        <p className="mt-4 text-xs text-slate-500">
          Ordenado do pior para o melhor — o topo da lista é o que deve entrar no próximo ciclo.
        </p>
      </Painel>
    </>
  );
}
