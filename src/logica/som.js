// Sons curtos de conquista, sintetizados na hora (Web Audio) — nada de arquivo
// de áudio para carregar. Quanto maior a conquista, mais notas no arpejo.
//   1 etapa · 2 tópico dominado · 3 marco da matéria · 4 matéria/edital completo

const ARPEJOS = {
  1: [880],
  2: [660, 990],
  3: [523, 659, 784],
  4: [523, 659, 784, 1047],
};

let contexto = null;

export function tocarConquista(nivel) {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    contexto ??= new Ctx();
    const notas = ARPEJOS[nivel] || ARPEJOS[1];
    notas.forEach((freq, i) => {
      const osc = contexto.createOscillator();
      const ganho = contexto.createGain();
      const t = contexto.currentTime + i * 0.09;
      osc.type = "triangle";
      osc.frequency.value = freq;
      ganho.gain.setValueAtTime(0, t);
      ganho.gain.linearRampToValueAtTime(0.12, t + 0.01);
      ganho.gain.exponentialRampToValueAtTime(0.0001, t + (i === notas.length - 1 ? 0.7 : 0.3));
      osc.connect(ganho).connect(contexto.destination);
      osc.start(t);
      osc.stop(t + 0.75);
    });
  } catch {
    /* sem áudio disponível: a conquista segue só visual */
  }
}
