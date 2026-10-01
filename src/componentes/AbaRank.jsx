import { RANKS, calcularRank } from "../logica/ranks.js";
import { Emblema } from "./Emblema.jsx";
import { Painel } from "./ui.jsx";

// Aba de progressão: rank atual em destaque, barra até o próximo, e a escala
// completa dos 9 ranks com os já conquistados acesos.
export function AbaRank({ minutosTotais }) {
  const r = calcularRank(minutosTotais);
  const horas = r.horas;

  return (
    <>
      <section className="rounded-2xl border border-slate-800 bg-slate-900 p-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <Emblema rank={r.atual} tamanho={120} />
          <div>
            <p className="text-[11px] uppercase tracking-widest text-slate-500">rank atual</p>
            <h2 className="font-mono text-3xl font-bold" style={{ color: r.atual.cor }}>
              {r.atual.nome}
            </h2>
            <p className="mt-1 font-mono text-sm text-slate-400">
              {horas.toFixed(1)} h líquidas acumuladas
            </p>
          </div>
        </div>

        {r.proximo ? (
          <div className="mt-6">
            <div className="flex items-baseline justify-between text-xs">
              <span className="text-slate-400">
                próximo: <span style={{ color: r.proximo.cor }}>{r.proximo.nome}</span>
              </span>
              <span className="font-mono text-slate-400">
                faltam <strong className="text-slate-100">{r.horasParaProximo.toFixed(1)} h</strong>
              </span>
            </div>
            <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{ width: `${Math.round(r.progresso * 100)}%`, background: r.proximo.cor }}
              />
            </div>
            <p className="mt-1.5 text-right font-mono text-[11px] text-slate-500">
              {Math.round(r.progresso * 100)}% até {r.proximo.nome}
            </p>
          </div>
        ) : (
          <p className="mt-6 rounded-xl border border-sky-500/30 bg-sky-500/10 px-4 py-3 text-center text-sm text-sky-200">
            Rank máximo alcançado. 2000 horas líquidas — o patamar de preparação para concursos fiscais.
          </p>
        )}
      </section>

      <Painel titulo="Escala completa">
        <ul className="space-y-1">
          {RANKS.map((rk, i) => {
            const alcancado = r.indice >= i;
            const atual = r.indice === i;
            return (
              <li
                key={rk.id}
                className={`flex items-center gap-3 rounded-xl px-3 py-2 ${
                  atual ? "bg-slate-800" : ""
                }`}
              >
                <Emblema rank={rk} tamanho={40} ativo={alcancado} />
                <div className="flex-1">
                  <p
                    className={`text-sm font-semibold ${alcancado ? "" : "text-slate-600"}`}
                    style={alcancado ? { color: rk.cor } : undefined}
                  >
                    {rk.nome}
                  </p>
                  <p className="font-mono text-[11px] text-slate-500">
                    {rk.horas === 0 ? "início" : `${rk.horas} h`}
                  </p>
                </div>
                {atual && (
                  <span className="rounded-full bg-slate-700 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-slate-200">
                    você
                  </span>
                )}
                {alcancado && !atual && (
                  <span className="text-emerald-400 text-xs">✓</span>
                )}
              </li>
            );
          })}
        </ul>
        <p className="mt-4 text-xs text-slate-500">
          A escala vai até 2000 horas líquidas, referência de preparação para concursos fiscais (método
          Nazli Filippini). É uma baliza de volume — a qualidade do estudo pesa tanto quanto a quantidade,
          e nenhum rank garante aprovação.
        </p>
      </Painel>
    </>
  );
}
