import { useMemo, useCallback } from "react";
import { addDays, fromKey } from "./datas.js";

// Concentra todos os números derivados do estado: agregados por dia, tamanho da
// ofensiva, recorde, proteções ganhas e disponíveis, dias perdidos. A interface
// só consome o resultado — nenhuma regra de ofensiva vive dentro dos componentes.
export function useOfensiva(estado, hoje) {
  const { config, sessoes } = estado;

  const protegidos = useMemo(
    () => new Set(estado.protecoes.usadas),
    [estado.protecoes.usadas]
  );

  // Um registro por dia com minutos, questões, acertos e minutos por matéria.
  const porDia = useMemo(() => {
    const m = {};
    for (const s of sessoes) {
      if (!m[s.data]) m[s.data] = { minutos: 0, questoes: 0, acertos: 0, materias: {} };
      m[s.data].minutos += s.minutos;
      m[s.data].questoes += s.questoes || 0;
      m[s.data].acertos += s.acertos || 0;
      m[s.data].materias[s.materia] = (m[s.data].materias[s.materia] || 0) + s.minutos;
    }
    return m;
  }, [sessoes]);

  // Um dia "vale" quando bate o mínimo de minutos (e as questões, se exigidas).
  const diaCumprido = useCallback(
    (k) => {
      const d = porDia[k];
      if (!d) return false;
      if (d.minutos < config.metaMinutos) return false;
      if (config.exigirQuestoes && d.questoes < config.metaQuestoes) return false;
      return true;
    },
    [porDia, config.metaMinutos, config.metaQuestoes, config.exigirQuestoes]
  );

  // Conta a partir de hoje para trás. Hoje ainda não terminou, então um hoje
  // não cumprido não zera a sequência; um dia protegido é pulado sem somar.
  const ofensiva = useMemo(() => {
    let n = 0;
    let d = hoje;
    if (diaCumprido(hoje)) {
      n = 1;
      d = addDays(hoje, -1);
    } else {
      d = addDays(hoje, -1);
    }
    let guarda = 0;
    while (guarda++ < 2000) {
      if (diaCumprido(d)) {
        n++;
        d = addDays(d, -1);
      } else if (protegidos.has(d)) {
        d = addDays(d, -1);
      } else break;
    }
    return n;
  }, [hoje, diaCumprido, protegidos]);

  const primeiroDia = useMemo(() => {
    if (!sessoes.length) return hoje;
    return sessoes.reduce((a, s) => (s.data < a ? s.data : a), sessoes[0].data);
  }, [sessoes, hoje]);

  // Maior sequência já alcançada, varrendo do primeiro dia até hoje.
  const recorde = useMemo(() => {
    let melhor = 0;
    let atual = 0;
    for (let k = primeiroDia; k <= hoje; k = addDays(k, 1)) {
      if (diaCumprido(k)) {
        atual++;
        melhor = Math.max(melhor, atual);
      } else if (protegidos.has(k)) {
        // mantém a sequência sem somar
      } else {
        atual = 0;
      }
    }
    return Math.max(melhor, ofensiva);
  }, [primeiroDia, hoje, diaCumprido, protegidos, ofensiva]);

  const totalDiasCumpridos = useMemo(
    () => Object.keys(porDia).filter(diaCumprido).length,
    [porDia, diaCumprido]
  );

  // Matérias do edital completadas rendem proteções bônus. Elas também ampliam
  // o teto, para que o prêmio nunca se perca por o estoque já estar cheio.
  const bonusEdital = Object.keys(estado.edital?.conquistas || {}).length;
  const protecoesGanhas = Math.floor(totalDiasCumpridos / config.diasPorProtecao) + bonusEdital;
  const protecoesDisponiveis = Math.max(
    0,
    Math.min(config.protecaoMax + bonusEdital, protecoesGanhas - estado.protecoes.usadas.length)
  );
  const faltamParaProxima =
    config.diasPorProtecao - (totalDiasCumpridos % config.diasPorProtecao);

  // Dias recentes (até 14 atrás) que ficaram sem cumprir e sem proteção.
  const diasPerdidos = useMemo(() => {
    const lista = [];
    for (let i = 1; i <= 14; i++) {
      const k = addDays(hoje, -i);
      if (k < primeiroDia) break;
      if (!diaCumprido(k) && !protegidos.has(k)) lista.push(k);
    }
    return lista;
  }, [hoje, primeiroDia, diaCumprido, protegidos]);

  // Minutos líquidos acumulados de toda a história — base do sistema de ranks.
  const minutosTotais = useMemo(
    () => sessoes.reduce((a, s) => a + s.minutos, 0),
    [sessoes]
  );

  return {
    protegidos,
    porDia,
    diaCumprido,
    ofensiva,
    recorde,
    totalDiasCumpridos,
    protecoesDisponiveis,
    faltamParaProxima,
    diasPerdidos,
    perdidoRecente: diasPerdidos.length ? diasPerdidos[0] : null,
    minutosTotais,
  };
}
