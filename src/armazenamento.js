// Camada única de persistência.
// No app desktop grava em arquivo JSON (via window.ofensivaStore, exposto pelo
// Electron); no navegador cai para o localStorage. A interface não precisa
// saber qual dos dois está ativo.
//
// ehDesktop() === true significa "rodando no app desktop" (a ponte existe).
const ehDesktop = () =>
  typeof window !== "undefined" && !!window.ofensivaStore;

export async function lerEstado(chave) {
  if (ehDesktop()) return await window.ofensivaStore.get(chave);
  try {
    const bruto = localStorage.getItem(chave);
    return bruto ? JSON.parse(bruto) : null;
  } catch {
    return null;
  }
}

export async function gravarEstado(chave, valor) {
  if (ehDesktop()) return await window.ofensivaStore.set(chave, valor);
  try {
    localStorage.setItem(chave, JSON.stringify(valor));
  } catch {
    /* modo privado ou armazenamento cheio: ignora */
  }
  return true;
}

export function abrirPastaDados() {
  if (ehDesktop()) return window.ofensivaStore.abrirPasta();
  return null;
}

// Avisa quando o computador entra em suspensão. Só faz sentido no desktop, e só
// se a ponte expõe esse recurso. Na web (ou se faltar), devolve um no-op seguro
// — nunca toca em window.ofensivaStore quando ele não existe.
export function aoSuspender(callback) {
  if (!ehDesktop() || typeof window.ofensivaStore.onSuspender !== "function") {
    return () => {};
  }
  window.ofensivaStore.onSuspender(callback);
  return () => window.ofensivaStore.onSuspender(null);
}

export { ehDesktop };
