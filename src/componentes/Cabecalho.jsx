import { Flame, Shield, AlertTriangle, Snowflake } from "lucide-react";
import { ddmm } from "../logica/datas.js";
import { Emblema } from "./Emblema.jsx";

// Faixa superior: chama com o número da ofensiva, proteções e contagem para a prova.
export function Cabecalho({ ofensiva, recorde, protecoes, diasProva, nomeProva, cumpridoHoje, rank, onVerRank }) {
  return (
    <header className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="relative">
            <Flame
              className={`w-14 h-14 ${cumpridoHoje ? "text-amber-500" : "text-slate-700"}`}
              strokeWidth={1.5}
              fill={cumpridoHoje ? "currentColor" : "none"}
            />
            <span
              className={`absolute inset-0 flex items-center justify-center pt-2 font-mono text-lg font-bold ${
                cumpridoHoje ? "text-slate-950" : "text-slate-400"
              }`}
            >
              {ofensiva}
            </span>
          </div>
          <div>
            <p className="font-mono text-3xl font-bold leading-none tracking-tight">
              {ofensiva} <span className="text-base font-normal text-slate-400">dias</span>
            </p>
            <p className="mt-1 text-sm text-slate-400">
              {cumpridoHoje ? "Meta de hoje batida. Chama acesa." : "A chama apaga à meia-noite."}
            </p>
            <p className="mt-1 font-mono text-xs text-slate-500">recorde {recorde} dias</p>
          </div>
        </div>

        <div className="flex flex-col items-end gap-2">
          <div className="flex items-center gap-1.5 rounded-lg border border-sky-500/30 bg-sky-500/10 px-2.5 py-1.5">
            <Shield className="w-4 h-4 text-sky-400" />
            <span className="font-mono text-sm font-semibold text-sky-300">{protecoes}</span>
          </div>
          <div className="text-right">
            <p className="font-mono text-2xl font-bold leading-none text-slate-100">{diasProva}</p>
            <p className="text-[11px] uppercase tracking-wider text-slate-500">dias p/ prova</p>
          </div>
        </div>
      </div>
      <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-800 pt-3">
        <p className="text-xs text-slate-500">{nomeProva}</p>
        {rank && (
          <button
            onClick={onVerRank}
            className="flex items-center gap-2 rounded-lg px-2 py-1 transition hover:bg-slate-800"
            title="Ver progressão de rank"
          >
            <Emblema rank={rank} tamanho={28} />
            <span className="font-mono text-xs font-semibold" style={{ color: rank.cor }}>
              {rank.nome}
            </span>
          </button>
        )}
      </div>
    </header>
  );
}

// Aviso quando um dia recente ficou sem cumprir; oferece gastar uma proteção.
export function AlertaPerdido({ dia, disponiveis, onUsar }) {
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-3">
      <div className="flex items-center gap-2 text-sm text-rose-200">
        <AlertTriangle className="w-4 h-4 shrink-0" />
        <span>
          Você não bateu a meta em <strong className="font-mono">{ddmm(dia)}</strong>.
        </span>
      </div>
      {disponiveis > 0 ? (
        <button
          onClick={onUsar}
          className="flex items-center gap-1.5 rounded-lg bg-sky-500 px-3 py-1.5 text-sm font-semibold text-slate-950 hover:bg-sky-400"
        >
          <Snowflake className="w-4 h-4" />
          Usar 1 proteção ({disponiveis})
        </button>
      ) : (
        <span className="text-xs text-rose-300/80">Sem proteções disponíveis.</span>
      )}
    </div>
  );
}
