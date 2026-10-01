// Peças visuais reutilizadas por várias abas. Sem lógica de ofensiva aqui —
// só apresentação.

export function Barra({ rotulo, valor, alvo, pct, cor }) {
  return (
    <div>
      <div className="flex items-baseline justify-between">
        <span className="text-sm text-slate-300">{rotulo}</span>
        <span className="font-mono text-sm text-slate-400">
          <strong className="text-slate-100">{valor}</strong> / {alvo}
        </span>
      </div>
      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-slate-800">
        <div className={`h-full rounded-full transition-all duration-500 ${cor}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function Mini({ rotulo, valor }) {
  return (
    <div>
      <p className="font-mono text-lg font-semibold text-slate-100">{valor}</p>
      <p className="text-[11px] uppercase tracking-wider text-slate-500">{rotulo}</p>
    </div>
  );
}

export function Painel({ titulo, children }) {
  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900 p-5">
      <h2 className="mb-4 text-sm font-semibold uppercase tracking-wider text-slate-400">{titulo}</h2>
      {children}
    </section>
  );
}

export function Cartao({ rotulo, valor }) {
  return (
    <div className="rounded-xl border border-slate-800 bg-slate-900 p-4">
      <p className="font-mono text-2xl font-bold text-slate-100">{valor}</p>
      <p className="mt-0.5 text-[11px] uppercase tracking-wider text-slate-500">{rotulo}</p>
    </div>
  );
}

export function Campo({ rotulo, children }) {
  return (
    <label className="block">
      <span className="mb-1 block text-[11px] uppercase tracking-wider text-slate-500">{rotulo}</span>
      {children}
    </label>
  );
}

export function Vazio({ texto }) {
  return (
    <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/40 p-10 text-center text-sm text-slate-500">
      {texto}
    </div>
  );
}

export function Legenda({ cor, texto }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className={`h-3 w-3 rounded-sm ${cor}`} /> {texto}
    </span>
  );
}

export function NumeroCampo({ rotulo, valor, onChange, dica }) {
  return (
    <label className="block">
      <div className="flex items-center justify-between gap-3">
        <span className="text-sm text-slate-300">{rotulo}</span>
        <input
          type="number"
          inputMode="numeric"
          value={valor}
          onChange={(e) => onChange(parseInt(e.target.value, 10) || 0)}
          className="w-24 rounded-lg border border-slate-700 bg-slate-950 px-3 py-1.5 text-right font-mono text-sm text-slate-200"
        />
      </div>
      {dica && <p className="mt-1 text-xs text-slate-500">{dica}</p>}
    </label>
  );
}
