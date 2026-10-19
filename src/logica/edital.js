// Edital gamificado: estrutura, leitura do texto colado e cálculo de progresso.
//
// Um edital é uma lista de matérias; cada matéria guarda uma lista PLANA de
// tópicos na ordem do edital, com `nivel` para o recuo (1 → 0, 1.2 → 1,
// 1.2.3 → 2). Só as folhas (tópicos sem subitens) recebem etapas; um item-pai é
// título de grupo e o progresso dele é derivado dos filhos.
//
// Cada folha tem três etapas — Teoria, Questões, Revisão — e cada etapa marcada
// é uma pequena vitória. As três juntas = tópico dominado.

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
    .replace(/[\s.;,:]+$/, "")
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
      };
    }),
  };
}

/* ---------------------------------------------------------------------------
 * Progresso
 * ------------------------------------------------------------------------- */

export const etapasFeitas = (t) => ETAPAS.filter((e) => t.etapas[e.id]).length;
export const dominado = (t) => etapasFeitas(t) === ETAPAS.length;

// Agregado de uma lista de tópicos (matéria inteira ou subgrupo).
export function resumirTopicos(topicos) {
  let total = 0;
  let dominados = 0;
  let feitas = 0;
  for (const t of topicos) {
    if (!t.folha) continue;
    total++;
    const n = etapasFeitas(t);
    feitas += n;
    if (n === ETAPAS.length) dominados++;
  }
  const etapasTotal = total * ETAPAS.length;
  return {
    total,
    dominados,
    feitas,
    etapasTotal,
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

export function resumirEdital(edital) {
  const materias = edital.materias.map((m) => ({ id: m.id, nome: m.nome, ...resumirTopicos(m.topicos) }));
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
    pct: etapasTotal ? (feitas / etapasTotal) * 100 : 0,
    completo: etapasTotal > 0 && feitas === etapasTotal,
    proximo,
  };
}

/* ---------------------------------------------------------------------------
 * Marcar etapas e detectar conquistas
 * ------------------------------------------------------------------------- */

// Marca (data AAAA-MM-DD) ou desmarca (null) uma etapa. Uma etapa já marcada
// mantém a data original. Questões/acertos da sessão somam no tópico.
export function aplicarEtapa(edital, { materiaId, topicoId, etapa, data, questoes = 0, acertos = 0 }) {
  return {
    ...edital,
    materias: edital.materias.map((m) =>
      m.id !== materiaId
        ? m
        : {
            ...m,
            topicos: m.topicos.map((t) =>
              t.id !== topicoId
                ? t
                : {
                    ...t,
                    etapas: { ...t.etapas, [etapa]: data ? t.etapas[etapa] || data : null },
                    questoes: (t.questoes || 0) + questoes,
                    acertos: (t.acertos || 0) + acertos,
                  }
            ),
          }
    ),
  };
}

// Compara o edital antes e depois de uma marcação e devolve o que comemorar,
// do menor para o maior: etapa → tópico dominado → marco da matéria → matéria
// completa → edital completo.
export function avaliarConquistas(antes, depois, { materiaId, topicoId, etapa }) {
  const mA = antes.materias.find((m) => m.id === materiaId);
  const mD = depois.materias.find((m) => m.id === materiaId);
  if (!mA || !mD) return [];
  const tA = mA.topicos.find((t) => t.id === topicoId);
  const tD = mD.topicos.find((t) => t.id === topicoId);
  if (!tA || !tD || etapasFeitas(tD) <= etapasFeitas(tA)) return [];

  const rA = resumirTopicos(mA.topicos);
  const rD = resumirTopicos(mD.topicos);
  const rotulo = `${tD.codigo ? tD.codigo + " " : ""}${tD.titulo}`;
  const eventos = [];

  if (dominado(tD)) eventos.push({ tipo: "topico", titulo: rotulo, materia: mD.nome });
  else
    eventos.push({
      tipo: "etapa",
      etapa: ETAPAS.find((e) => e.id === etapa)?.nome,
      titulo: rotulo,
      materia: mD.nome,
      pct: rD.pct,
    });

  const marco = marcoAtingido(rD);
  if (marco > marcoAtingido(rA) && marco < 100) eventos.push({ tipo: "marco", marco, materia: mD.nome });
  if (rD.completa && !rA.completa) eventos.push({ tipo: "materia", materiaId, materia: mD.nome });
  if (resumirEdital(depois).completo && !resumirEdital(antes).completo) eventos.push({ tipo: "edital" });
  return eventos;
}
