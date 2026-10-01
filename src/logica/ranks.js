// Sistema de ranks por horas líquidas acumuladas.
//
// Âncora: ~2000 horas líquidas é a referência citada para ficar competitivo em
// concurso da área fiscal (auditor/fisco) — patamar associado ao método de
// Nazli Filippini e repetido por cursos da área. É uma baliza de VOLUME, não
// garantia de aprovação: a qualidade do estudo pesa tanto quanto a quantidade.
//
// Curva "início rápido, topo lento": as primeiras subidas vêm em poucos dias
// (recompensa cedo, quando a motivação é frágil) e o Diamante custa caro
// (peso à conquista). horas = piso em horas líquidas para alcançar o rank.

export const RANKS = [
  { id: "papel",     nome: "Papel",     horas: 0,    cor: "#cbd5e1", corEscura: "#64748b" },
  { id: "madeira",   nome: "Madeira",   horas: 25,   cor: "#b45309", corEscura: "#78350f" },
  { id: "ferro",     nome: "Ferro",     horas: 75,   cor: "#94a3b8", corEscura: "#475569" },
  { id: "bronze",    nome: "Bronze",    horas: 150,  cor: "#d97706", corEscura: "#92400e" },
  { id: "prata",     nome: "Prata",     horas: 300,  cor: "#e2e8f0", corEscura: "#94a3b8" },
  { id: "ouro",      nome: "Ouro",      horas: 550,  cor: "#facc15", corEscura: "#a16207" },
  { id: "platina",   nome: "Platina",   horas: 900,  cor: "#5eead4", corEscura: "#0f766e" },
  { id: "esmeralda", nome: "Esmeralda", horas: 1350, cor: "#34d399", corEscura: "#047857" },
  { id: "diamante",  nome: "Diamante",  horas: 2000, cor: "#38bdf8", corEscura: "#0369a1" },
];

// Dado o total de minutos líquidos, devolve o rank atual, o próximo (ou null no
// topo) e o progresso 0..1 dentro da faixa atual.
export function calcularRank(minutosTotais) {
  const horas = minutosTotais / 60;
  let indice = 0;
  for (let i = 0; i < RANKS.length; i++) {
    if (horas >= RANKS[i].horas) indice = i;
  }
  const atual = RANKS[indice];
  const proximo = RANKS[indice + 1] || null;
  const progresso = proximo
    ? (horas - atual.horas) / (proximo.horas - atual.horas)
    : 1;
  const horasParaProximo = proximo ? proximo.horas - horas : 0;
  return { atual, proximo, indice, progresso, horas, horasParaProximo };
}
