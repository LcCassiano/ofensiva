// Valores padrão e chaves de armazenamento. Mexer aqui muda o ponto de partida
// de uma instalação nova; instalações já existentes guardam a própria config.

export const MATERIAS_PADRAO = [
  "Português",
  "Dir. Constitucional",
  "Dir. Administrativo",
  "Arquivologia",
  "Assistência Social",
  "Legislação (14.133)",
  "Raciocínio Lógico",
  "Informática",
  "Redação / Simulado",
];

export const ESTADO_INICIAL = {
  versao: 2,
  config: {
    metaMinutos: 90,
    metaIdealMinutos: 300,
    metaQuestoes: 20,
    exigirQuestoes: false,
    dataProva: "2026-09-06",
    nomeProva: "SEDES DF — Cargo 202",
    materias: MATERIAS_PADRAO,
    diasPorProtecao: 7,
    protecaoMax: 3,
    lembrete: true,
    horaLembrete: 20,
    celebracao: "confete", // efeito ao virar o dia válido: confete | brasa | selo | off
    somConquista: true, // "plim" ao concluir etapas e tópicos do edital
  },
  sessoes: [],
  protecoes: { usadas: [] }, // array de datas (chave AAAA-MM-DD) protegidas
  // Edital gamificado (v2). conquistas: { [materiaId]: data } das matérias já
  // completadas uma vez — cada uma rende uma proteção bônus, só na primeira vez.
  edital: { materias: [], conquistas: {} },
  // Missão do dia: gerada uma vez por dia (data + itens) e o histórico dos
  // dias em que foi cumprida.
  missao: { data: null, itens: [], cumpridas: [] },
};

// Chaves usadas na camada de armazenamento.
export const CHAVE = "ofensiva:estado";
export const CHAVE_CRONO = "ofensiva:cronometro";

// Paleta do gráfico de pizza e da legenda por matéria.
export const CORES = [
  "#f59e0b", "#38bdf8", "#34d399", "#a78bfa", "#fb7185",
  "#facc15", "#4ade80", "#60a5fa", "#f97316",
];
