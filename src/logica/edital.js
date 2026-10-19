// Edital gamificado: estrutura, leitura do texto colado e cálculo de progresso.
//
// Um edital é uma lista de matérias; cada matéria guarda uma lista PLANA de
// tópicos na ordem do edital, com `nivel` para o recuo (1 → 0, 1.2 → 1,
// 1.2.3 → 2). Só as folhas (tópicos sem subitens) recebem etapas; um item-pai é
// título de grupo e o progresso dele é derivado dos filhos.
//
// Cada folha tem três etapas — Teoria, Questões, Revisão — e cada etapa marcada
// é uma pequena vitória. As três juntas = tópico dominado.

import { addDays, diffDays } from "./datas.js";

export const ETAPAS = [
  { id: "teoria", nome: "Teoria", curto: "T" },
  { id: "questoes", nome: "Questões", curto: "Q" },
  { id: "revisao", nome: "Revisão", curto: "R" },
];

// Marcos de progresso de uma matéria, em % de etapas concluídas.
export const MARCOS = [25, 50, 75, 100];

export const EDITAL_VAZIO = { materias: [], conquistas: {} };

const novoId = () =>
  Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-4);

/* ---------------------------------------------------------------------------
 * Leitura do texto colado
 * ------------------------------------------------------------------------- */

const MAIUSC = "A-ZÁÀÂÃÉÊÍÓÔÕÚÜÇ";
// Cabeçalho embutido no meio da linha, no estilo Cebraspe/FGV:
// "... textos. NOÇÕES DE DIREITO ADMINISTRATIVO: 1 Estado..."
const RE_CAB_INLINE = new RegExp(
  `(?<=^|[.;:]\\s*)([${MAIUSC}][${MAIUSC}0-9 ,.ºª°/()\\-–]{2,90}):\\s*`,
  "g"
);
// Número de item: "1", "1.", "1)", "4.1", "4.1.2 -". O número precisa vir
// seguido de texto (não de outro dígito), o que já descarta "Lei 8.112" e anos.
const RE_ITEM = /(^|\s)(\d{1,2}(?:\.\d{1,2}){0,3})(?:[.)]|\s*[-–—])?\s+(?=[^\s\d])/g;
const RE_INICIA_ITEM = /^\d{1,2}(?:\.\d{1,2}){0,3}(?:[.)]|\s*[-–—])?\s+\D/;
// Sequência de maiúsculas no fim de um título — sinal de que o nome da próxima
// matéria ficou grudado no último tópico da anterior.
const RE_CAB_FINAL = new RegExp(`^(.*?[.;])\\s+([${MAIUSC}][${MAIUSC} ,ºª()\\-–]{3,80})$`);

const temMinusculas = (s) => /[a-zà-ÿ]/.test(s);
const letras = (s) => (s.match(new RegExp(`[${MAIUSC}a-zà-ÿ]`, "g")) || []).length;

const PEQUENAS = new Set(["de", "da", "do", "das", "dos", "e", "a", "o", "em", "na", "no", "nas", "nos"]);
// "NOÇÕES DE DIREITO ADMINISTRATIVO" → "Noções de Direito Administrativo".
export function capitalizar(nome) {
  if (temMinusculas(nome)) return nome.trim();
  return nome
    .trim()
    .toLowerCase()
    .split(/\s+/)
    .map((p, i) => (i > 0 && PEQUENAS.has(p) ? p : p.charAt(0).toUpperCase() + p.slice(1)))
    .join(" ");
}

const limparTitulo = (t) =>
  t
    .replace(/\s+/g, " ")
    .replace(/^[\s\-–—•*·]+/, "")
    // Pontuação e traços soltos no fim ("…variados. -", comum em PDFs).
    .replace(/[\s.;,:\-–—]+$/, "")
    .trim();

// Quebra uma linha em pedaços de texto e cabeçalhos embutidos.
function separarCabecalhos(linha) {
  const pedacos = [];
  let ultimo = 0;
  for (const m of linha.matchAll(RE_CAB_INLINE)) {
    if (letras(m[1]) < 3) continue;
    const antes = linha.slice(ultimo, m.index);
    if (antes.trim()) pedacos.push({ tipo: "texto", texto: antes });
    pedacos.push({ tipo: "cab", nome: m[1].trim() });
    ultimo = m.index + m[0].length;
  }
  const resto = linha.slice(ultimo);
  if (resto.trim()) pedacos.push({ tipo: "texto", texto: resto });
  return pedacos;
}

// Uma linha inteira é cabeçalho quando é curta, não começa com número de item e
// termina em ":", está toda em maiúsculas ou é seguida pelo item "1".
function linhaEhCabecalho(linha, proxima) {
  const t = linha.trim();
  if (!t || t.length > 90 || RE_INICIA_ITEM.test(t)) return false;
  if (/^[-–—•*·]/.test(t)) return false;
  if (t.endsWith(":")) return true;
  if (!temMinusculas(t) && letras(t) >= 3) return true;
  return !!proxima && /^1(?:[.)]|\s*[-–—])?\s+\D/.test(proxima.trim());
}

// Lista de códigos que podem vir depois de `ult`: o primeiro filho, ou o
// próximo irmão em qualquer nível. "4.1" → ["4.1.1", "4.2", "5"].
function proximosValidos(ult) {
  const v = [[...ult, 1].join(".")];
  for (let k = ult.length - 1; k >= 0; k--) v.push([...ult.slice(0, k), ult[k] + 1].join("."));
  return v;
}

// Extrai itens numerados de um bloco de texto. Só aceita números que continuam
// a numeração de forma plausível — isso filtra "art. 37" e afins no meio do
// texto. Um "1" fora de sequência abre um novo grupo (outra matéria sem
// cabeçalho reconhecido).
function extrairNumerados(texto) {
  const candidatos = [...texto.matchAll(RE_ITEM)].map((m) => ({
    codigo: m[2],
    inicio: m.index + m[1].length,
    fimMarcador: m.index + m[0].length,
  }));
  const temUm = candidatos.some((c) => c.codigo === "1");
  const aceitos = [];
  let ult = null;
  for (const c of candidatos) {
    const partes = c.codigo.split(".").map(Number);
    if (!ult) {
      if (temUm ? c.codigo !== "1" : partes.length !== 1) continue;
      aceitos.push({ ...c, novoGrupo: false });
      ult = partes;
      continue;
    }
    if (proximosValidos(ult).includes(c.codigo)) {
      aceitos.push({ ...c, novoGrupo: false });
      ult = partes;
    } else if (c.codigo === "1" && ult[0] >= 2) {
      aceitos.push({ ...c, novoGrupo: true });
      ult = partes;
    }
  }
  if (!aceitos.length) return null;

  const grupos = [{ nome: null, topicos: [] }];
  let nomePendente = null;
  aceitos.forEach((c, i) => {
    const fim = i + 1 < aceitos.length ? aceitos[i + 1].inicio : texto.length;
    let titulo = limparTitulo(texto.slice(c.fimMarcador, fim));
    // Se o próximo item abre outro grupo, o nome dele costuma estar colado no
    // fim deste título.
    const proximo = aceitos[i + 1];
    let nomeProximo = null;
    if (proximo?.novoGrupo) {
      const m = titulo.match(RE_CAB_FINAL);
      if (m) {
        titulo = limparTitulo(m[1]);
        nomeProximo = m[2].trim();
      }
    }
    if (c.novoGrupo) grupos.push({ nome: nomePendente, topicos: [] });
    nomePendente = nomeProximo;
    if (titulo) {
      grupos[grupos.length - 1].topicos.push({
        codigo: c.codigo,
        titulo,
        nivel: c.codigo.split(".").length - 1,
      });
    }
  });
  return grupos;
}

// Sem numeração: cada linha (ou cada trecho separado por ";") vira um tópico.
function extrairSoltos(texto) {
  const linhas = texto.split("\n").map(limparTitulo).filter(Boolean);
  const itens =
    linhas.length > 1 ? linhas : (linhas[0] || "").split(/;\s*/).map(limparTitulo).filter(Boolean);
  return [{ nome: null, topicos: itens.map((titulo) => ({ codigo: "", titulo, nivel: 0 })) }];
}

// Entrada: o texto do edital como veio do PDF (com ou sem quebras de linha).
// Saída: [{ nome, topicos: [{ codigo, titulo, nivel }] }]. Matérias sem nome
// reconhecido recebem `nomePadrao` (ou "Matéria N").
export function interpretarEdital(texto, nomePadrao = "") {
  const linhas = texto.replace(/\r/g, "").replace(/ /g, " ").split("\n");

  // 1) Sequência de cabeçalhos e blocos de texto.
  const blocos = [{ nome: null, texto: "" }];
  linhas.forEach((linha, i) => {
    if (!linha.trim()) return;
    const proxima = linhas.slice(i + 1).find((l) => l.trim());
    if (linhaEhCabecalho(linha, proxima)) {
      blocos.push({ nome: linha.trim().replace(/:$/, ""), texto: "" });
      return;
    }
    for (const p of separarCabecalhos(linha)) {
      if (p.tipo === "cab") blocos.push({ nome: p.nome, texto: "" });
      else blocos[blocos.length - 1].texto += p.texto + "\n";
    }
  });

  // 2) Itens de cada bloco. Cabeçalhos seguidos sem conteúdo (ex.:
  // "CONHECIMENTOS ESPECÍFICOS:" antes da matéria) somem por não ter tópicos.
  const materias = [];
  for (const b of blocos) {
    if (!b.texto.trim()) continue;
    const grupos = extrairNumerados(b.texto) || extrairSoltos(b.texto);
    grupos.forEach((g, i) => {
      if (!g.topicos.length) return;
      materias.push({ nome: i === 0 ? b.nome : g.nome, topicos: g.topicos });
    });
  }

  let semNome = 0;
  return materias.map((m) => ({
    nome: m.nome
      ? capitalizar(m.nome)
      : nomePadrao.trim() && semNome++ === 0
        ? nomePadrao.trim()
        : `Matéria ${materias.indexOf(m) + 1}`,
    topicos: m.topicos,
  }));
}

/* ---------------------------------------------------------------------------
 * Montagem e vínculo com as matérias do app
 * ------------------------------------------------------------------------- */

const normalizar = (s) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .replace(/\bdir\b\.?/g, "direito")
    .replace(/[^a-z0-9 ]/g, " ");

const IGNORAR = new Set(["nocoes", "conhecimentos", "basicos", "gerais", "lingua", "legislacao", "direito"]);
const radicais = (s) =>
  normalizar(s)
    .split(/\s+/)
    .filter((p) => p.length >= 4 && !IGNORAR.has(p))
    .map((p) => p.slice(0, 6));

// Sugere a matéria do app que corresponde à do edital ("LÍNGUA PORTUGUESA" →
// "Português"). Compara radicais de 6 letras; devolve null se nada bate.
export function sugerirVinculo(nome, materiasApp) {
  const alvo = radicais(nome);
  let melhor = null;
  let pontos = 0;
  for (const m of materiasApp) {
    const r = radicais(m);
    const p = r.filter((x) => alvo.includes(x)).length;
    if (p > pontos) {
      melhor = m;
      pontos = p;
    }
  }
  return melhor;
}

// Transforma o resultado do parser em matéria do edital, com ids e etapas.
export function montarMateria({ nome, vinculo, topicos }) {
  return {
    id: novoId(),
    nome,
    vinculo,
    topicos: topicos.map((t, i) => {
      const prox = topicos[i + 1];
      const folha = !(t.codigo && prox?.codigo?.startsWith(t.codigo + "."));
      return {
        id: novoId(),
        codigo: t.codigo,
        titulo: t.titulo,
        nivel: t.nivel,
        folha,
        etapas: { teoria: null, questoes: null, revisao: null },
        questoes: 0,
        acertos: 0,
        revisoes: [], // revisões além da 1ª (etapa R), em ordem
        ultimaPratica: null, // último dia com questões registradas
      };
    }),
  };
}

/* ---------------------------------------------------------------------------
 * Progresso
 * ------------------------------------------------------------------------- */

export const etapasFeitas = (t) => ETAPAS.filter((e) => t.etapas[e.id]).length;
export const dominado = (t) => etapasFeitas(t) === ETAPAS.length;

// Estrelas medem QUALIDADE, não só clique: a 3ª exige o tópico dominado e
// prática registrada com bom aproveitamento. É ela que faz voltar ao tópico.
//   ★ teoria · ★★ teoria + questões · ★★★ dominado + 10 questões com 80%+
export const ESTRELA3 = { questoes: 10, acerto: 0.8 };
export const aproveitamento = (t) => (t.questoes ? t.acertos / t.questoes : null);
export function estrelas(t) {
  if (!t.etapas.teoria) return 0;
  if (!t.etapas.questoes) return 1;
  if (dominado(t) && t.questoes >= ESTRELA3.questoes && aproveitamento(t) >= ESTRELA3.acerto) return 3;
  return 2;
}

// Revisão espaçada: depois da 1ª revisão (a etapa R), o tópico pede uma nova
// em 7, 30 e 90 dias — e daí a cada 90. Sem revisar no prazo ele "esfria":
// nada se perde, mas o brilho some até ser reaquecido.
export const INTERVALOS = [7, 30, 90];
export const datasRevisao = (t) => (t.etapas.revisao ? [t.etapas.revisao, ...(t.revisoes || [])] : []);

export function proximaRevisao(t) {
  const revs = datasRevisao(t);
  if (!revs.length) return null;
  return addDays(revs[revs.length - 1], INTERVALOS[Math.min(revs.length - 1, INTERVALOS.length - 1)]);
}

// quente (em dia) · esfriando (até 14 dias de atraso) · frio (mais que isso).
export function temperatura(t, hoje) {
  const vence = proximaRevisao(t);
  if (!vence) return null;
  const atraso = diffDays(vence, hoje);
  if (atraso < 0) return { estado: "quente", vence, emDias: -atraso };
  return { estado: atraso <= 14 ? "esfriando" : "frio", vence, atraso };
}
export const vencida = (t, hoje) => {
  const temp = temperatura(t, hoje);
  return !!temp && temp.estado !== "quente";
};

// Agregado de uma lista de tópicos (matéria inteira ou subgrupo).
export function resumirTopicos(topicos, hoje) {
  let total = 0;
  let dominados = 0;
  let feitas = 0;
  let somaEstrelas = 0;
  let vencidas = 0;
  for (const t of topicos) {
    if (!t.folha) continue;
    total++;
    const n = etapasFeitas(t);
    feitas += n;
    if (n === ETAPAS.length) dominados++;
    somaEstrelas += estrelas(t);
    if (hoje && vencida(t, hoje)) vencidas++;
  }
  const etapasTotal = total * ETAPAS.length;
  return {
    total,
    dominados,
    feitas,
    etapasTotal,
    estrelas: somaEstrelas,
    estrelasTotal: total * 3,
    vencidas,
    pct: etapasTotal ? (feitas / etapasTotal) * 100 : 0,
    completa: total > 0 && dominados === total,
  };
}

// Subitens de um item-pai (tudo depois dele que começa com "codigo.").
export function filhosDe(topicos, indice) {
  const pai = topicos[indice];
  const lista = [];
  for (let i = indice + 1; i < topicos.length; i++) {
    if (!pai.codigo || !topicos[i].codigo.startsWith(pai.codigo + ".")) break;
    lista.push(topicos[i]);
  }
  return lista;
}

// Etapas necessárias para alcançar `marco`% da matéria.
const etapasParaMarco = (r, marco) => Math.ceil((marco / 100) * r.etapasTotal);

// Maior marco já alcançado (0 se nenhum).
export function marcoAtingido(r) {
  let m = 0;
  for (const marco of MARCOS) if (r.etapasTotal && r.feitas >= etapasParaMarco(r, marco)) m = marco;
  return m;
}

export function resumirEdital(edital, hoje) {
  const materias = edital.materias.map((m) => ({ id: m.id, nome: m.nome, ...resumirTopicos(m.topicos, hoje) }));
  const soma = (k) => materias.reduce((a, m) => a + m[k], 0);
  const etapasTotal = soma("etapasTotal");
  const feitas = soma("feitas");

  // O marco mais perto de qualquer matéria — o "falta pouco" que puxa a
  // próxima sessão.
  let proximo = null;
  for (const m of materias) {
    if (!m.etapasTotal || m.completa) continue;
    const marco = MARCOS.find((x) => m.feitas < etapasParaMarco(m, x));
    const faltam = etapasParaMarco(m, marco) - m.feitas;
    if (!proximo || faltam < proximo.faltam) proximo = { materia: m.nome, marco, faltam };
  }

  return {
    materias,
    total: soma("total"),
    dominados: soma("dominados"),
    feitas,
    etapasTotal,
    estrelas: soma("estrelas"),
    estrelasTotal: soma("estrelasTotal"),
    vencidas: soma("vencidas"),
    pct: etapasTotal ? (feitas / etapasTotal) * 100 : 0,
    completo: etapasTotal > 0 && feitas === etapasTotal,
    proximo,
  };
}

// Projeção pelo ritmo real: etapas concluídas nos últimos `janela` dias.
// Devolve null enquanto não há ritmo para projetar.
export function projetar(edital, hoje, dataProva, janela = 14) {
  const inicio = addDays(hoje, -(janela - 1));
  let recentes = 0;
  let restantes = 0;
  for (const m of edital.materias)
    for (const t of m.topicos) {
      if (!t.folha) continue;
      for (const e of ETAPAS) {
        const d = t.etapas[e.id];
        if (!d) restantes++;
        else if (d >= inicio && d <= hoje) recentes++;
      }
    }
  if (!restantes) return null;
  const ritmo = recentes / janela;
  if (!ritmo) return { ritmo: 0, restantes };
  const dias = Math.ceil(restantes / ritmo);
  const termino = addDays(hoje, dias);
  return {
    ritmo,
    restantes,
    termino,
    folga: dataProva ? diffDays(termino, dataProva) : null, // >0: sobra antes da prova
  };
}

/* ---------------------------------------------------------------------------
 * Missão do dia
 * ------------------------------------------------------------------------- */

// Três tarefas que tiram o "o que eu estudo hoje?": uma revisão (a mais
// atrasada, ou a 1ª revisão pendente mais antiga), um tópico novo (na matéria
// menos avançada) e um reforço (pior aproveitamento, ou questões pendentes).
// É gerada uma vez por dia e guardada, para não mudar enquanto se cumpre.
export function gerarMissao(edital, hoje) {
  const folhas = [];
  for (const m of edital.materias) {
    const r = resumirTopicos(m.topicos);
    m.topicos.forEach((t, ordem) => t.folha && folhas.push({ m, t, ordem, pctMateria: r.pct }));
  }
  const usados = new Set();
  const itens = [];
  const pegar = (tipo, etapa, lista) => {
    const achado = lista.find(({ t }) => !usados.has(t.id));
    if (!achado) return false;
    usados.add(achado.t.id);
    itens.push({ tipo, etapa, materiaId: achado.m.id, topicoId: achado.t.id });
    return true;
  };

  // 1) Revisão.
  const vencidas = folhas
    .filter(({ t }) => vencida(t, hoje))
    .sort((a, b) => temperatura(b.t, hoje).atraso - temperatura(a.t, hoje).atraso);
  const primeiraRevisao = folhas
    .filter(({ t }) => t.etapas.teoria && !t.etapas.revisao && t.etapas.teoria < hoje)
    .sort((a, b) => (a.t.etapas.teoria < b.t.etapas.teoria ? -1 : 1));
  pegar("revisao", "revisao", [...vencidas, ...primeiraRevisao]);

  // 2) Tópico novo, na matéria menos avançada, seguindo a ordem do edital.
  const novos = folhas
    .filter(({ t }) => !t.etapas.teoria)
    .sort((a, b) => a.pctMateria - b.pctMateria || a.ordem - b.ordem);
  pegar("novo", "teoria", novos);

  // 3) Reforço: pior aproveitamento abaixo de 70%; senão questões pendentes.
  const fracos = folhas
    .filter(({ t }) => t.questoes >= 5 && aproveitamento(t) < 0.7)
    .sort((a, b) => aproveitamento(a.t) - aproveitamento(b.t));
  const semQuestoes = folhas.filter(({ t }) => t.etapas.teoria && !t.etapas.questoes);
  const materiaNovo = itens.find((i) => i.tipo === "novo")?.materiaId;
  const outrosNovos = [...novos.filter(({ m }) => m.id !== materiaNovo), ...novos];
  pegar("reforco", "questoes", [...fracos, ...semQuestoes]);
  // Sem revisão ou reforço disponíveis, completa com tópicos novos.
  while (itens.length < 3 && pegar("novo", "teoria", outrosNovos));

  return { data: hoje, itens };
}

const acharTopico = (edital, { materiaId, topicoId }) =>
  edital.materias.find((m) => m.id === materiaId)?.topicos.find((t) => t.id === topicoId) || null;

// Um item conta como feito quando o trabalho dele aconteceu HOJE: o tópico
// novo foi estudado (mesmo sem terminar — a missão mede o esforço do dia, não
// o fim do PDF), questões feitas hoje, ou uma revisão concluída hoje.
export function itemFeito(edital, item, hoje) {
  const t = acharTopico(edital, item);
  if (!t) return false;
  if (item.etapa === "revisao") return datasRevisao(t).includes(hoje);
  if (item.etapa === "questoes") return t.etapas.questoes === hoje || t.ultimaPratica === hoje;
  return t.etapas[item.etapa] === hoje || t.ultimoEstudo === hoje;
}

export function missaoCumprida(edital, missao, hoje) {
  if (!missao || missao.data !== hoje || !missao.itens.length) return false;
  return missao.itens.every((i) => itemFeito(edital, i, hoje));
}

// Dias seguidos com missão cumprida, terminando hoje ou ontem.
export function sequenciaMissoes(cumpridas, hoje) {
  const dias = new Set(cumpridas);
  let d = dias.has(hoje) ? hoje : addDays(hoje, -1);
  let n = 0;
  while (dias.has(d)) {
    n++;
    d = addDays(d, -1);
  }
  return n;
}

/* ---------------------------------------------------------------------------
 * Marcar etapas e detectar conquistas
 * ------------------------------------------------------------------------- */

// Progresso da leitura da teoria (0..1), quando o total de páginas é conhecido.
export const fracaoPaginas = (t) =>
  t.paginas?.total ? Math.min(1, (t.paginas.lida || 0) / t.paginas.total) : null;

// Registra estudo num tópico e, se for o caso, conclui a etapa.
//
// Estudar não é concluir: tópicos grandes (um PDF de 115 páginas) levam várias
// sessões. Por isso `concluir` decide se a etapa fecha; sem ele, a sessão só
// soma progresso — minutos, páginas, questões. A Teoria também fecha sozinha
// ao chegar na última página.
//
// data null desmarca a etapa. Uma etapa já marcada mantém a data original —
// exceto a Revisão: revisar de novo um tópico já revisado registra mais uma
// revisão (é o que o reaquece).
export function aplicarEtapa(
  edital,
  { materiaId, topicoId, etapa, data, concluir = true, minutos = 0, questoes = 0, acertos = 0, paginaAte, paginasTotal }
) {
  const atualizar = (t) => {
    const novo = { ...t, questoes: (t.questoes || 0) + questoes, acertos: (t.acertos || 0) + acertos };
    if (questoes > 0 && data) novo.ultimaPratica = data;
    if (data) {
      novo.minutos = (t.minutos || 0) + minutos;
      novo.ultimoEstudo = data;
    }
    if (data && (paginaAte || paginasTotal)) {
      const total = paginasTotal || t.paginas?.total || null;
      const ate = total ? Math.min(paginaAte || 0, total) : paginaAte || 0;
      novo.paginas = { lida: Math.max(t.paginas?.lida || 0, ate), total };
    }
    const chegouAoFim = etapa === "teoria" && fracaoPaginas(novo) === 1;
    if (!data) {
      novo.etapas = { ...t.etapas, [etapa]: null };
      if (etapa === "revisao") novo.revisoes = [];
    } else if (!concluir && !chegouAoFim) {
      // Só progresso: a etapa continua aberta.
    } else if (!t.etapas[etapa]) {
      novo.etapas = { ...t.etapas, [etapa]: data };
    } else if (etapa === "revisao") {
      const revs = datasRevisao(t);
      if (data > revs[revs.length - 1]) novo.revisoes = [...(t.revisoes || []), data];
    }
    return novo;
  };
  return {
    ...edital,
    materias: edital.materias.map((m) =>
      m.id !== materiaId ? m : { ...m, topicos: m.topicos.map((t) => (t.id !== topicoId ? t : atualizar(t))) }
    ),
  };
}

// Escolha de tópico de uma sessão: { materiaId, topicoId, etapas: [ids feitos],
// concluir: [ids concluídos], paginaAte, paginasTotal }. Aceita o formato
// antigo, de uma etapa só ({ etapa, concluir: bool }).
export function normalizarEscolha(v) {
  if (!v) return null;
  if (Array.isArray(v.etapas)) return { ...v, concluir: Array.isArray(v.concluir) ? v.concluir : [] };
  const etapas = v.etapa ? [v.etapa] : [];
  const concluir = v.concluir === true || (v.concluir === undefined && v.etapa === "revisao") ? etapas : [];
  const { etapa, ...resto } = v;
  return { ...resto, etapas, concluir };
}

// Passos de aplicarEtapa para uma sessão vinculada a tópico, na ordem das
// etapas. Minutos e questões entram uma vez só (no 1º passo); páginas, só na
// Teoria.
export function passosDaSessao(sessao) {
  const v = normalizarEscolha(sessao.topico);
  if (!v) return [];
  return ETAPAS.filter((e) => v.etapas.includes(e.id)).map((e, i) => ({
    materiaId: v.materiaId,
    topicoId: v.topicoId,
    etapa: e.id,
    concluir: v.concluir.includes(e.id),
    data: sessao.data,
    ...(i === 0 && { minutos: sessao.minutos || 0, questoes: sessao.questoes || 0, acertos: sessao.acertos || 0 }),
    ...(e.id === "teoria" && { paginaAte: v.paginaAte, paginasTotal: v.paginasTotal }),
  }));
}

// Compara o edital antes e depois de uma marcação e devolve o que comemorar,
// do menor para o maior: etapa / revisão / 3 estrelas → tópico dominado →
// marco da matéria → matéria completa → edital completo.
export function avaliarConquistas(antes, depois, { materiaId, topicoId, etapa }) {
  const mA = antes.materias.find((m) => m.id === materiaId);
  const mD = depois.materias.find((m) => m.id === materiaId);
  if (!mA || !mD) return [];
  const tA = mA.topicos.find((t) => t.id === topicoId);
  const tD = mD.topicos.find((t) => t.id === topicoId);
  if (!tA || !tD) return [];

  const rA = resumirTopicos(mA.topicos);
  const rD = resumirTopicos(mD.topicos);
  const rotulo = `${tD.codigo ? tD.codigo + " " : ""}${tD.titulo}`;
  const eventos = [];

  if (etapasFeitas(tD) > etapasFeitas(tA)) {
    if (dominado(tD)) eventos.push({ tipo: "topico", titulo: rotulo, materia: mD.nome });
    else
      eventos.push({
        tipo: "etapa",
        etapa: ETAPAS.find((e) => e.id === etapa)?.nome,
        titulo: rotulo,
        materia: mD.nome,
        pct: rD.pct,
      });
  } else if (datasRevisao(tD).length > datasRevisao(tA).length) {
    eventos.push({ tipo: "revisao", titulo: rotulo, materia: mD.nome, numero: datasRevisao(tD).length });
  } else if ((tD.minutos || 0) > (tA.minutos || 0) || (tD.paginas?.lida || 0) > (tA.paginas?.lida || 0)) {
    // Estudou sem concluir: o avanço também merece um retorno.
    eventos.push({
      tipo: "progresso",
      etapa: ETAPAS.find((e) => e.id === etapa)?.nome,
      titulo: rotulo,
      materia: mD.nome,
      paginas: etapa === "teoria" && tD.paginas?.lida ? tD.paginas : null,
      minutosSessao: (tD.minutos || 0) - (tA.minutos || 0),
      minutosTotal: tD.minutos || 0,
    });
  }
  if (estrelas(tD) === 3 && estrelas(tA) < 3) eventos.push({ tipo: "estrelas", titulo: rotulo, materia: mD.nome });

  const marco = marcoAtingido(rD);
  if (marco > marcoAtingido(rA) && marco < 100) eventos.push({ tipo: "marco", marco, materia: mD.nome });
  if (rD.completa && !rA.completa) eventos.push({ tipo: "materia", materiaId, materia: mD.nome });
  if (resumirEdital(depois).completo && !resumirEdital(antes).completo) eventos.push({ tipo: "edital" });
  return eventos;
}
