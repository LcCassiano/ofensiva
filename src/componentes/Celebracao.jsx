import { useEffect, useState } from "react";
import { Flame, Shield, Trophy } from "lucide-react";
import { fmtH } from "../logica/datas.js";
import { Emblema } from "./Emblema.jsx";

// Camada de celebração exibida quando o dia vira válido. Um overlay que se
// sobrepõe a tudo, não interativo (pointer-events-none), e some sozinho.
// O estilo é escolhido nos Ajustes; os três compartilham o mesmo gatilho.
// O modo "rankUp" é disparado à parte, ao subir de rank, com o emblema novo.

const DURACOES = { confete: 2600, brasa: 2200, selo: 2800, rankUp: 3600 };

export function Celebracao({ estilo, ofensiva, minutos, rank, aoTerminar }) {
  const [saindo, setSaindo] = useState(false);

  useEffect(() => {
    const dur = DURACOES[estilo] ?? 2600;
    // dispara o fade-out um pouco antes de desmontar
    const t1 = setTimeout(() => setSaindo(true), dur - 400);
    const t2 = setTimeout(() => aoTerminar(), dur);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
    };
  }, [estilo, aoTerminar]);

  return (
    <div
      className={`fixed inset-0 z-50 flex items-center justify-center pointer-events-none transition-opacity duration-400 ${
        saindo ? "opacity-0" : "opacity-100"
      }`}
    >
      {estilo === "confete" && <Confete ofensiva={ofensiva} />}
      {estilo === "brasa" && <Brasa ofensiva={ofensiva} />}
      {estilo === "selo" && <Selo ofensiva={ofensiva} minutos={minutos} />}
      {estilo === "rankUp" && rank && <SubiuRank rank={rank} />}
    </div>
  );
}

/* ---------- Subida de rank: emblema novo + confete na cor do metal ---------- */
function SubiuRank({ rank }) {
  const pecas = Array.from({ length: 60 }, (_, i) => ({
    id: i,
    x: Math.random() * 100,
    cor: i % 3 === 0 ? "#ffffff" : rank.cor,
    atraso: Math.random() * 0.6,
    dur: 1.8 + Math.random() * 1.2,
    tam: 6 + Math.random() * 7,
  }));
  return (
    <>
      <style>{`
        @keyframes cair {
          0%   { transform: translateY(-10vh) rotate(0deg); opacity: 1; }
          100% { transform: translateY(110vh) rotate(720deg); opacity: 0.9; }
        }
        @keyframes emblemaSobe {
          0%   { transform: translateY(30px) scale(0.5); opacity: 0; }
          50%  { transform: translateY(0) scale(1.15); opacity: 1; }
          70%  { transform: scale(0.95); }
          100% { transform: scale(1); }
        }
      `}</style>
      {pecas.map((p) => (
        <span
          key={p.id}
          className="absolute top-0 rounded-sm"
          style={{
            left: `${p.x}%`,
            width: p.tam,
            height: p.tam * 1.4,
            background: p.cor,
            animation: `cair ${p.dur}s ${p.atraso}s ease-in forwards`,
          }}
        />
      ))}
      <div
        className="flex flex-col items-center gap-3 rounded-3xl border bg-slate-900/95 px-10 py-8 shadow-2xl"
        style={{ borderColor: `${rank.cor}55`, animation: "emblemaSobe 0.9s ease-out" }}
      >
        <p className="text-xs font-semibold uppercase tracking-widest text-slate-400">subiu de rank</p>
        <Emblema rank={rank} tamanho={110} />
        <p className="font-mono text-3xl font-bold" style={{ color: rank.cor }}>
          {rank.nome}
        </p>
      </div>
    </>
  );
}

/* ---------- 1. Explosão de confete + chama (estilo Duolingo) ---------- */
function Confete({ ofensiva }) {
  const CORES = ["#f59e0b", "#38bdf8", "#34d399", "#a78bfa", "#fb7185", "#facc15"];
  // 70 pedacinhos com posição, atraso e rotação aleatórios.
  const pecas = Array.from({ length: 70 }, (_, i) => ({
    id: i,
    x: Math.random() * 100,
    cor: CORES[i % CORES.length],
    atraso: Math.random() * 0.5,
    dur: 1.6 + Math.random() * 1.2,
    giro: Math.random() * 360,
    tam: 6 + Math.random() * 8,
  }));

  return (
    <>
      <style>{`
        @keyframes cair {
          0%   { transform: translateY(-10vh) rotate(0deg); opacity: 1; }
          100% { transform: translateY(110vh) rotate(720deg); opacity: 0.9; }
        }
        @keyframes chamaPula {
          0%   { transform: scale(0.3); opacity: 0; }
          35%  { transform: scale(1.25); opacity: 1; }
          55%  { transform: scale(0.95); }
          100% { transform: scale(1); opacity: 1; }
        }
        @keyframes numeroBaque {
          0%   { transform: scale(0); opacity: 0; }
          45%  { transform: scale(1.5); opacity: 1; }
          70%  { transform: scale(0.9); }
          100% { transform: scale(1); }
        }
      `}</style>
      {pecas.map((p) => (
        <span
          key={p.id}
          className="absolute top-0 rounded-sm"
          style={{
            left: `${p.x}%`,
            width: p.tam,
            height: p.tam * 1.4,
            background: p.cor,
            transform: `rotate(${p.giro}deg)`,
            animation: `cair ${p.dur}s ${p.atraso}s ease-in forwards`,
          }}
        />
      ))}
      <div className="flex flex-col items-center gap-2">
        <div className="relative" style={{ animation: "chamaPula 0.7s ease-out" }}>
          <Flame className="w-28 h-28 text-amber-500" fill="currentColor" strokeWidth={1} />
          <span
            className="absolute inset-0 flex items-center justify-center pt-3 font-mono text-3xl font-bold text-slate-950"
            style={{ animation: "numeroBaque 0.8s 0.15s ease-out backwards" }}
          >
            {ofensiva}
          </span>
        </div>
        <p
          className="font-mono text-xl font-bold text-amber-300"
          style={{ animation: "numeroBaque 0.8s 0.3s ease-out backwards" }}
        >
          {ofensiva} {ofensiva === 1 ? "dia" : "dias"} de ofensiva!
        </p>
      </div>
    </>
  );
}

/* ---------- 2. Onda de brasa elegante ---------- */
function Brasa({ ofensiva }) {
  // fagulhas subindo, discretas
  const fagulhas = Array.from({ length: 18 }, (_, i) => ({
    id: i,
    x: 40 + Math.random() * 20,
    atraso: Math.random() * 0.8,
    dur: 1.2 + Math.random() * 1,
    desvio: (Math.random() - 0.5) * 80,
  }));

  return (
    <>
      <style>{`
        @keyframes ondaLuz {
          0%   { transform: scale(0.2); opacity: 0.7; }
          100% { transform: scale(3.2); opacity: 0; }
        }
        @keyframes chamaPulsa {
          0%   { transform: scale(0.6); opacity: 0; }
          40%  { transform: scale(1.1); opacity: 1; }
          100% { transform: scale(1); opacity: 1; }
        }
        @keyframes sobe {
          0%   { transform: translate(0, 0) scale(1); opacity: 0; }
          20%  { opacity: 1; }
          100% { transform: translate(var(--dx), -140px) scale(0); opacity: 0; }
        }
      `}</style>
      <div className="relative flex items-center justify-center">
        {/* ondas concêntricas de luz âmbar */}
        {[0, 0.35, 0.7].map((d, i) => (
          <span
            key={i}
            className="absolute rounded-full"
            style={{
              width: 120,
              height: 120,
              background: "radial-gradient(circle, rgba(245,158,11,0.35), transparent 70%)",
              animation: `ondaLuz 1.8s ${d}s ease-out forwards`,
            }}
          />
        ))}
        {fagulhas.map((f) => (
          <span
            key={f.id}
            className="absolute rounded-full bg-amber-400"
            style={{
              left: `${f.x}%`,
              bottom: "40%",
              width: 4,
              height: 4,
              "--dx": `${f.desvio}px`,
              animation: `sobe ${f.dur}s ${f.atraso}s ease-out forwards`,
            }}
          />
        ))}
        <div className="relative flex flex-col items-center gap-2" style={{ animation: "chamaPulsa 0.9s ease-out" }}>
          <div className="relative">
            <Flame className="w-24 h-24 text-amber-500" fill="currentColor" strokeWidth={1} />
            <span className="absolute inset-0 flex items-center justify-center pt-3 font-mono text-2xl font-bold text-slate-950">
              {ofensiva}
            </span>
          </div>
          <p className="text-sm font-medium uppercase tracking-widest text-amber-300/90">chama acesa</p>
        </div>
      </div>
    </>
  );
}

/* ---------- 3. Selo de conquista ---------- */
function Selo({ ofensiva, minutos }) {
  return (
    <>
      <style>{`
        @keyframes seloEntra {
          0%   { transform: translateY(24px) scale(0.9); opacity: 0; }
          100% { transform: translateY(0) scale(1); opacity: 1; }
        }
        @keyframes brilhoGira {
          0%   { transform: rotate(0deg); opacity: 0.5; }
          100% { transform: rotate(360deg); opacity: 0.5; }
        }
      `}</style>
      <div
        className="relative flex flex-col items-center gap-3 rounded-3xl border border-amber-500/30 bg-slate-900/95 px-10 py-8 shadow-2xl"
        style={{ animation: "seloEntra 0.5s ease-out" }}
      >
        {/* halo girando atrás da medalha */}
        <div className="relative">
          <span
            className="absolute -inset-3 rounded-full"
            style={{
              background: "conic-gradient(from 0deg, transparent, rgba(245,158,11,0.5), transparent)",
              animation: "brilhoGira 3s linear infinite",
            }}
          />
          <div className="relative flex h-20 w-20 items-center justify-center rounded-full border-2 border-amber-500/50 bg-slate-950">
            <Trophy className="w-9 h-9 text-amber-400" />
          </div>
        </div>
        <p className="font-mono text-4xl font-bold text-amber-300">Dia {ofensiva}</p>
        <p className="text-sm text-slate-400">da sua ofensiva de estudos</p>
        {minutos > 0 && (
          <p className="rounded-full bg-slate-800 px-3 py-1 font-mono text-xs text-slate-300">
            {fmtH(minutos)} hoje
          </p>
        )}
      </div>
    </>
  );
}
