import { useState, useEffect, useRef } from "react";
import { Flame, X } from "lucide-react";
import { toKey, hojeKey, diffDays, fmtH } from "./logica/datas.js";
import { ESTADO_INICIAL, CHAVE } from "./logica/constantes.js";
import { useOfensiva } from "./logica/useOfensiva.js";
import { calcularRank } from "./logica/ranks.js";
import { lerEstado, gravarEstado } from "./armazenamento.js";
import { Cabecalho, AlertaPerdido } from "./componentes/Cabecalho.jsx";
import { Celebracao } from "./componentes/Celebracao.jsx";
import { AbaHoje } from "./componentes/AbaHoje.jsx";
import { AbaGraficos } from "./componentes/AbaGraficos.jsx";
import { AbaConstancia } from "./componentes/AbaConstancia.jsx";
import { AbaRank } from "./componentes/AbaRank.jsx";
import { AbaAjustes } from "./componentes/AbaAjustes.jsx";

const ABAS = [
  ["hoje", "Hoje"],
  ["graficos", "Gráficos"],
  ["constancia", "Constância"],
  ["rank", "Rank"],
  ["ajustes", "Ajustes"],
];

export default function App() {
  const [estado, setEstado] = useState(ESTADO_INICIAL);
  const [carregando, setCarregando] = useState(true);
  const [aba, setAba] = useState("hoje");
  const [aviso, setAviso] = useState(null);

  // Carrega o estado salvo uma vez, mesclando com o padrão para o caso de a
  // instalação antiga não ter campos novos de config.
  useEffect(() => {
    (async () => {
      try {
        const carregado = await lerEstado(CHAVE);
        if (carregado) {
          setEstado({
            ...ESTADO_INICIAL,
            ...carregado,
            config: { ...ESTADO_INICIAL.config, ...(carregado.config || {}) },
            protecoes: { ...ESTADO_INICIAL.protecoes, ...(carregado.protecoes || {}) },
          });
        }
      } catch (e) {
        // primeira execução: chave ainda não existe
      }
      setCarregando(false);
    })();
  }, []);

  // Grava com um pequeno atraso para não escrever a cada tecla digitada.
  const salvarRef = useRef(null);
  useEffect(() => {
    if (carregando) return;
    clearTimeout(salvarRef.current);
    salvarRef.current = setTimeout(async () => {
      try {
        await gravarEstado(CHAVE, estado);
      } catch (e) {
        setAviso("Não consegui salvar agora. Exporte um backup pelos Ajustes.");
      }
    }, 400);
    return () => clearTimeout(salvarRef.current);
  }, [estado, carregando]);

  const hoje = hojeKey();
  const { config, sessoes } = estado;

  // Todos os números derivados (ofensiva, recorde, proteções, agregados).
  const of = useOfensiva(estado, hoje);
  const hojeDados = of.porDia[hoje] || { minutos: 0, questoes: 0, acertos: 0 };
  const diasProva = diffDays(hoje, config.dataProva);
  const rank = calcularRank(of.minutosTotais);

  // Celebração: dispara UMA vez, no instante em que o dia de hoje vira válido
  // (diaCumprido passa de false para true). Guarda a última data já celebrada
  // para não repetir ao continuar estudando nem ao reabrir o app no mesmo dia.
  const [celebrando, setCelebrando] = useState(false);
  const [previa, setPrevia] = useState(null); // estilo em pré-visualização pelos Ajustes
  const cumpridoAntesRef = useRef(null); // null = ainda não sabemos o estado inicial
  const jaCelebrouRef = useRef(null); // data cuja virada já foi celebrada
  useEffect(() => {
    if (carregando) return;
    const cumpridoAgora = of.diaCumprido(hoje);
    const antes = cumpridoAntesRef.current;
    cumpridoAntesRef.current = cumpridoAgora;
    // Na primeira passagem após carregar, só registramos o estado — se o dia já
    // estava válido (app reaberto), não celebramos retroativamente.
    if (antes === null) return;
    if (!antes && cumpridoAgora && jaCelebrouRef.current !== hoje && config.celebracao !== "off") {
      jaCelebrouRef.current = hoje;
      setCelebrando(true);
    }
  }, [carregando, of, hoje, config.celebracao]);

  // Subida de rank: dispara quando o índice do rank aumenta. Independe do
  // ajuste de celebração diária — subir de rank é raro e sempre vale marcar.
  const [rankSubiu, setRankSubiu] = useState(null);
  const rankAntesRef = useRef(null);
  useEffect(() => {
    if (carregando) return;
    const antes = rankAntesRef.current;
    rankAntesRef.current = rank.indice;
    if (antes === null) return; // primeira passagem: só registra
    if (rank.indice > antes) setRankSubiu(rank.atual);
  }, [carregando, rank.indice, rank.atual]);

  // Lembrete: uma notificação por dia, se passou da hora escolhida e o mínimo
  // ainda não foi batido. Nunca repete no mesmo dia.
  const lembreteRef = useRef(null);
  useEffect(() => {
    if (carregando || !config.lembrete || typeof Notification === "undefined") return;
    const checar = () => {
      const agora = new Date();
      const chaveDia = toKey(agora);
      if (lembreteRef.current === chaveDia) return;
      if (agora.getHours() < config.horaLembrete) return;
      if (of.diaCumprido(chaveDia)) return;
      const falta = config.metaMinutos - (of.porDia[chaveDia]?.minutos || 0);
      lembreteRef.current = chaveDia;
      const disparar = () =>
        new Notification("A chama apaga à meia-noite", {
          body: `Faltam ${fmtH(falta)} para o dia valer. Ofensiva atual: ${of.ofensiva} dias.`,
        });
      if (Notification.permission === "granted") disparar();
      else if (Notification.permission !== "denied")
        Notification.requestPermission().then((p) => p === "granted" && disparar());
    };
    checar();
    const id = setInterval(checar, 60000);
    return () => clearInterval(id);
  }, [carregando, config.lembrete, config.horaLembrete, config.metaMinutos, of.porDia, of.diaCumprido, of.ofensiva]);

  // Ações que alteram o estado.
  const addSessao = (s) =>
    setEstado((e) => ({
      ...e,
      sessoes: [...e.sessoes, { id: Date.now() + Math.random(), ...s }],
    }));
  const removerSessao = (id) =>
    setEstado((e) => ({ ...e, sessoes: e.sessoes.filter((s) => s.id !== id) }));

  const usarProtecao = (dia) => {
    if (of.protecoesDisponiveis <= 0) return;
    setEstado((e) => ({ ...e, protecoes: { usadas: [...e.protecoes.usadas, dia].sort() } }));
  };
  const devolverProtecao = (dia) =>
    setEstado((e) => ({ ...e, protecoes: { usadas: e.protecoes.usadas.filter((d) => d !== dia) } }));

  if (carregando) {
    return (
      <div className="min-h-screen bg-slate-950 text-slate-400 flex items-center justify-center font-sans">
        <div className="flex items-center gap-3">
          <Flame className="w-5 h-5 text-amber-500 animate-pulse" />
          <span className="text-sm">Carregando sua ofensiva…</span>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 font-sans">
      {celebrando && (
        <Celebracao
          estilo={config.celebracao}
          ofensiva={of.ofensiva}
          minutos={hojeDados.minutos}
          aoTerminar={() => setCelebrando(false)}
        />
      )}
      {previa && (
        <Celebracao
          estilo={previa}
          ofensiva={of.ofensiva || 1}
          minutos={hojeDados.minutos}
          rank={rank.atual}
          aoTerminar={() => setPrevia(null)}
        />
      )}
      {rankSubiu && (
        <Celebracao
          estilo="rankUp"
          rank={rankSubiu}
          aoTerminar={() => setRankSubiu(null)}
        />
      )}
      <div className="max-w-5xl mx-auto px-4 py-5 pb-24">
        <Cabecalho
          ofensiva={of.ofensiva}
          recorde={of.recorde}
          protecoes={of.protecoesDisponiveis}
          diasProva={diasProva}
          nomeProva={config.nomeProva}
          cumpridoHoje={of.diaCumprido(hoje)}
          rank={rank.atual}
          onVerRank={() => setAba("rank")}
        />

        {aviso && (
          <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 text-sm text-amber-200">
            <span>{aviso}</span>
            <button onClick={() => setAviso(null)} className="text-amber-300 hover:text-amber-100">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {of.perdidoRecente && (
          <AlertaPerdido
            dia={of.perdidoRecente}
            disponiveis={of.protecoesDisponiveis}
            onUsar={() => usarProtecao(of.perdidoRecente)}
          />
        )}

        <nav className="mt-5 flex gap-1 rounded-xl bg-slate-900 p-1 border border-slate-800">
          {ABAS.map(([id, rotulo]) => (
            <button
              key={id}
              onClick={() => setAba(id)}
              className={`flex-1 rounded-lg px-3 py-2 text-sm font-medium transition ${
                aba === id ? "bg-slate-800 text-amber-400" : "text-slate-400 hover:text-slate-200"
              }`}
            >
              {rotulo}
            </button>
          ))}
        </nav>

        <main className="mt-5 space-y-5">
          {aba === "hoje" && (
            <AbaHoje
              config={config}
              hojeDados={hojeDados}
              sessoes={sessoes}
              hoje={hoje}
              onAdd={addSessao}
              onRemover={removerSessao}
              cumprido={of.diaCumprido(hoje)}
              faltamParaProxima={of.faltamParaProxima}
            />
          )}
          {aba === "graficos" && (
            <AbaGraficos porDia={of.porDia} sessoes={sessoes} config={config} hoje={hoje} />
          )}
          {aba === "constancia" && (
            <AbaConstancia
              porDia={of.porDia}
              config={config}
              hoje={hoje}
              protegidos={of.protegidos}
              diaCumprido={of.diaCumprido}
              disponiveis={of.protecoesDisponiveis}
              usadas={estado.protecoes.usadas}
              onUsar={usarProtecao}
              onDevolver={devolverProtecao}
              ofensiva={of.ofensiva}
              recorde={of.recorde}
              totalDias={of.totalDiasCumpridos}
            />
          )}
          {aba === "rank" && <AbaRank minutosTotais={of.minutosTotais} />}
          {aba === "ajustes" && (
            <AbaAjustes
              estado={estado}
              setEstado={setEstado}
              onAviso={setAviso}
              onPreverCelebracao={(estilo) => setPrevia(estilo)}
            />
          )}
        </main>
      </div>
    </div>
  );
}
