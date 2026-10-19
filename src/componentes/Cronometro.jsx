import { useState, useEffect, useRef, useCallback } from "react";
import { Play, Pause, Square, Timer } from "lucide-react";
import { fmtH } from "../logica/datas.js";
import { CHAVE_CRONO } from "../logica/constantes.js";
import { lerEstado, gravarEstado } from "../armazenamento.js";
import { SeletorTopico, rotuloTopico } from "./SeletorTopico.jsx";

const LIMITE_AVISO_MS = 4 * 60 * 60 * 1000;

// Cronômetro à prova de minimizar / perder foco / suspender.
//
// Princípio: o tempo é SEMPRE derivado de dois carimbos de relógio absolutos —
// `inicioEm` (quando o trecho atual começou) e `acumuladoMs` (trechos já
// fechados). Nunca somamos "1 por tique": mesmo que todo timer congele, o valor
// é reconstruído por Date.now() - inicioEm. Por isso minimizar não pode perder
// tempo: ao voltar, a conta é a mesma.
//
// Esses dois carimbos vivem em refs (não em closures capturados), e são
// persistidos em disco a cada 10s. Assim nenhum callback velho consegue zerar o
// início por engano — a falha da versão anterior, em que a suspensão disparava
// um `pausar` com inicioEm defasado e o tempo evaporava.
export function Cronometro({ materias, edital, onAdd, hoje, sugestao }) {
  const [rodando, setRodando] = useState(false);
  const [materia, setMateria] = useState(materias[0]);
  const [topico, setTopico] = useState(null); // { materiaId, topicoId, etapa } do edital
  const [recuperado, setRecuperado] = useState(false);
  const [, redesenhar] = useState(0);

  // Fonte da verdade — refs, imunes a stale closure.
  const inicioRef = useRef(null); // timestamp absoluto do trecho em andamento (ms) ou null
  const acumuladoRef = useRef(0); // ms de trechos já encerrados
  const rodandoRef = useRef(false); // espelho de `rodando` para uso em callbacks/timers
  const materiaRef = useRef(materia);
  const topicoRef = useRef(topico);
  const pronto = useRef(false);

  useEffect(() => {
    rodandoRef.current = rodando;
  }, [rodando]);
  useEffect(() => {
    materiaRef.current = materia;
  }, [materia]);
  useEffect(() => {
    topicoRef.current = topico;
  }, [topico]);

  // Total decorrido agora, sempre a partir dos carimbos absolutos.
  const totalMs = useCallback(() => {
    const emAndamento = rodandoRef.current && inicioRef.current ? Date.now() - inicioRef.current : 0;
    return acumuladoRef.current + emAndamento;
  }, []);

  const persistir = useCallback(() => {
    gravarEstado(CHAVE_CRONO, {
      // Guardamos o total já consolidado até agora. Ao recuperar, ele vira
      // acumulado e o cronômetro volta pausado — tempo de app fechado não conta.
      acumuladoMs: totalMs(),
      materia: materiaRef.current,
      topico: topicoRef.current,
    }).catch(() => {});
  }, [totalMs]);

  // Recupera uma sessão deixada aberta por fechamento ou queda. Volta pausada.
  useEffect(() => {
    (async () => {
      try {
        const salvo = await lerEstado(CHAVE_CRONO);
        if (salvo && salvo.acumuladoMs > 30000) {
          acumuladoRef.current = salvo.acumuladoMs;
          if (salvo.materia && materias.includes(salvo.materia)) setMateria(salvo.materia);
          if (salvo.topico) setTopico(salvo.topico);
          setRecuperado(true);
          redesenhar((n) => n + 1);
        }
      } catch {
        /* primeira execução */
      }
      pronto.current = true;
    })();
  }, []);

  // Persistência periódica enquanto roda (a cada 10s) — piso de perda em caso de
  // queda de energia. Não depende do redesenho.
  useEffect(() => {
    if (!rodando) return;
    const id = setInterval(persistir, 10000);
    return () => clearInterval(id);
  }, [rodando, persistir]);

  // Redesenho por segundo. Se o SO estrangular o timer, o valor continua certo —
  // só reaparece ao voltar. Vários gatilhos garantem o "acordar" imediato:
  // foco, visibilidade e o resize (minimizar/restaurar dispara resize).
  useEffect(() => {
    const acordar = () => redesenhar((n) => n + 1);
    const id = setInterval(acordar, 1000);
    document.addEventListener("visibilitychange", acordar);
    window.addEventListener("focus", acordar);
    window.addEventListener("resize", acordar);
    // Persiste também quando a aba fica oculta (minimizar), para o disco ter o
    // valor certo mesmo que algo interrompa o app enquanto minimizado.
    const aoOcultar = () => {
      if (document.visibilityState === "hidden") persistir();
    };
    document.addEventListener("visibilitychange", aoOcultar);
    window.addEventListener("beforeunload", persistir);
    return () => {
      clearInterval(id);
      document.removeEventListener("visibilitychange", acordar);
      window.removeEventListener("focus", acordar);
      window.removeEventListener("resize", acordar);
      document.removeEventListener("visibilitychange", aoOcultar);
      window.removeEventListener("beforeunload", persistir);
    };
  }, [persistir]);

  // A missão do dia pode pedir para o cronômetro já ficar na matéria e no
  // tópico certos. Com o cronômetro rodando, não mexe no que está em curso.
  useEffect(() => {
    if (!sugestao || rodandoRef.current) return;
    if (sugestao.materia && materias.includes(sugestao.materia)) setMateria(sugestao.materia);
    const { materiaId, topicoId, etapa } = sugestao.topico;
    setTopico({ materiaId, topicoId, etapa });
  }, [sugestao?.n]);

  const iniciar = () => {
    setRecuperado(false);
    inicioRef.current = Date.now();
    rodandoRef.current = true;
    setRodando(true);
  };

  const pausar = () => {
    // Consolida o trecho atual no acumulado, usando o carimbo real (ref).
    if (inicioRef.current) {
      acumuladoRef.current += Date.now() - inicioRef.current;
      inicioRef.current = null;
    }
    rodandoRef.current = false;
    setRodando(false);
    persistir();
  };

  const encerrar = () => {
    const ms = totalMs();
    const min = Math.round(ms / 60000);
    inicioRef.current = null;
    acumuladoRef.current = 0;
    rodandoRef.current = false;
    setRodando(false);
    setRecuperado(false);
    gravarEstado(CHAVE_CRONO, { acumuladoMs: 0, materia: materiaRef.current }).catch(() => {});
    if (min >= 1) {
      onAdd({
        data: hoje,
        materia,
        minutos: min,
        questoes: 0,
        acertos: 0,
        obs: "cronômetro",
        ...(topico && rotuloTopico(edital, topico) && { topico: { ...topico, rotulo: rotuloTopico(edital, topico) } }),
      });
    }
    setTopico(null);
    redesenhar((n) => n + 1);
  };

  const decorrido = totalMs();
  const seg = Math.floor(decorrido / 1000);
  const hh = String(Math.floor(seg / 3600)).padStart(2, "0");
  const mm = String(Math.floor((seg % 3600) / 60)).padStart(2, "0");
  const ss = String(seg % 60).padStart(2, "0");

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
      <div className="flex items-center gap-2 text-sm font-semibold uppercase tracking-wider text-slate-400">
        <Timer className="w-4 h-4" /> Cronômetro (só conta tempo líquido)
      </div>

      {recuperado && (
        <p className="mt-3 rounded-lg border border-sky-500/30 bg-sky-500/10 px-3 py-2 text-xs text-sky-200">
          Recuperei {fmtH(decorrido / 60000)} de uma sessão que ficou aberta. Continue ou registre agora.
        </p>
      )}
      {decorrido > LIMITE_AVISO_MS && (
        <p className="mt-3 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
          Mais de 4 horas em uma sessão só. Se esqueceu de registrar, ajuste os minutos no formulário manual.
        </p>
      )}

      <div className="mt-4 flex flex-wrap items-center justify-between gap-4">
        <p
          className={`font-mono text-5xl font-bold tabular-nums ${
            rodando ? "text-amber-400" : "text-slate-200"
          }`}
        >
          {hh}:{mm}:{ss}
        </p>
        <div className="flex items-center gap-2">
          <button
            onClick={() => (rodando ? pausar() : iniciar())}
            className={`flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold ${
              rodando
                ? "bg-slate-800 text-slate-200 hover:bg-slate-700"
                : "bg-amber-500 text-slate-950 hover:bg-amber-400"
            }`}
          >
            {rodando ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
            {rodando ? "Pausar" : decorrido > 0 ? "Retomar" : "Iniciar"}
          </button>
          <button
            onClick={encerrar}
            disabled={decorrido < 60000}
            className="flex items-center gap-2 rounded-xl bg-slate-800 px-4 py-2.5 text-sm font-semibold text-slate-200 hover:bg-slate-700 disabled:opacity-40"
          >
            <Square className="w-4 h-4" /> Registrar
          </button>
        </div>
      </div>

      <select
        value={materia}
        onChange={(e) => {
          setMateria(e.target.value);
          setTopico(null);
        }}
        className="mt-4 w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-200"
      >
        {materias.map((m) => (
          <option key={m} value={m}>
            {m}
          </option>
        ))}
      </select>
      <SeletorTopico edital={edital} materia={materia} valor={topico} onChange={setTopico} />
    </section>
  );
}
