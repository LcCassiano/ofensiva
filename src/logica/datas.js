// Utilidades de data — sempre em horário local, nunca UTC, para o "dia" do
// estudo bater com o dia do calendário do usuário.

export const toKey = (d) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

export const fromKey = (k) => {
  const [y, m, d] = k.split("-").map(Number);
  return new Date(y, m - 1, d);
};

export const addDays = (k, n) => {
  const d = fromKey(k);
  d.setDate(d.getDate() + n);
  return toKey(d);
};

export const diffDays = (a, b) => Math.round((fromKey(b) - fromKey(a)) / 86400000);
export const hojeKey = () => toKey(new Date());
export const ddmm = (k) => `${k.slice(8, 10)}/${k.slice(5, 7)}`;

export const DIAS_SEMANA = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"];

// Minutos -> "1h30" ou "45min".
export const fmtH = (min) => {
  const h = Math.floor(min / 60);
  const m = Math.round(min % 60);
  return h > 0 ? `${h}h${String(m).padStart(2, "0")}` : `${m}min`;
};
