import { useState } from "react";
import { Download, CalendarDays, FolderOpen, X } from "lucide-react";
import { hojeKey } from "../logica/datas.js";
import { ESTADO_INICIAL } from "../logica/constantes.js";
import { abrirPastaDados, ehDesktop } from "../armazenamento.js";
import { Painel, Campo, NumeroCampo } from "./ui.jsx";

// Aba de ajustes: regras da ofensiva, dados da prova, matérias e import/export.
export function AbaAjustes({ estado, setEstado, onAviso, onPreverCelebracao }) {
  const { config } = estado;
  const [novaMateria, setNovaMateria] = useState("");

  const set = (chave, valor) =>
    setEstado((e) => ({ ...e, config: { ...e.config, [chave]: valor } }));

  // Exporta o histórico como CSV para abrir em planilha.
  const exportar = () => {
    const linhas = [
      ["data", "materia", "minutos", "questoes", "acertos", "obs"],
      ...estado.sessoes
        .slice()
        .sort((a, b) => (a.data < b.data ? -1 : 1))
        .map((s) => [s.data, s.materia, s.minutos, s.questoes || 0, s.acertos || 0, (s.obs || "").replace(/[;\n]/g, " ")]),
    ];
    const csv = linhas.map((l) => l.join(";")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `ofensiva-${hojeKey()}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Backup completo em JSON, para restaurar em outra máquina.
  const exportarBackup = () => {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(estado, null, 2)], { type: "application/json" })
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = `ofensiva-backup-${hojeKey()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const importar = (ev) => {
    const arquivo = ev.target.files?.[0];
    if (!arquivo) return;
    const leitor = new FileReader();
    leitor.onload = () => {
      try {
        const dados = JSON.parse(leitor.result);
        if (!dados.sessoes) throw new Error("formato");
        setEstado({
          ...ESTADO_INICIAL,
          ...dados,
          config: { ...ESTADO_INICIAL.config, ...(dados.config || {}) },
        });
        onAviso("Backup restaurado.");
      } catch {
        onAviso("Arquivo inválido. Use um backup .json gerado aqui.");
      }
    };
    leitor.readAsText(arquivo);
    ev.target.value = "";
  };

  return (
    <>
      <Painel titulo="Regras da ofensiva">
        <div className="space-y-4">
          <NumeroCampo
            rotulo="Mínimo diário para manter a chama (min)"
            valor={config.metaMinutos}
            onChange={(v) => set("metaMinutos", v)}
            dica="Deixe baixo o bastante para cumprir em dia ruim. O mínimo protege a constância; a meta ideal puxa o volume."
          />
          <NumeroCampo
            rotulo="Meta ideal do dia (min)"
            valor={config.metaIdealMinutos}
            onChange={(v) => set("metaIdealMinutos", v)}
          />
          <NumeroCampo
            rotulo="Meta diária de questões"
            valor={config.metaQuestoes}
            onChange={(v) => set("metaQuestoes", v)}
          />
          <label className="flex items-center justify-between gap-3 rounded-lg border border-slate-800 bg-slate-950 px-3 py-2.5">
            <span className="text-sm text-slate-300">Exigir questões para validar o dia</span>
            <input
              type="checkbox"
              checked={config.exigirQuestoes}
              onChange={(e) => set("exigirQuestoes", e.target.checked)}
              className="h-4 w-4 accent-amber-500"
            />
          </label>
          <NumeroCampo
            rotulo="Dias válidos por proteção"
            valor={config.diasPorProtecao}
            onChange={(v) => set("diasPorProtecao", Math.max(1, v))}
          />
          <NumeroCampo
            rotulo="Máximo de proteções guardadas"
            valor={config.protecaoMax}
            onChange={(v) => set("protecaoMax", Math.max(0, v))}
          />
          <label className="flex items-center justify-between gap-3 rounded-lg border border-slate-800 bg-slate-950 px-3 py-2.5">
            <span className="text-sm text-slate-300">Avisar à noite se o mínimo não foi batido</span>
            <input
              type="checkbox"
              checked={config.lembrete}
              onChange={(e) => set("lembrete", e.target.checked)}
              className="h-4 w-4 accent-amber-500"
            />
          </label>
          {config.lembrete && (
            <NumeroCampo
              rotulo="Hora do aviso"
              valor={config.horaLembrete}
              onChange={(v) => set("horaLembrete", Math.min(23, Math.max(0, v)))}
            />
          )}
        </div>
      </Painel>

      <Painel titulo="Prova">
        <div className="space-y-3">
          <Campo rotulo="Nome">
            <input
              value={config.nomeProva}
              onChange={(e) => set("nomeProva", e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-200"
            />
          </Campo>
          <Campo rotulo="Data">
            <input
              type="date"
              value={config.dataProva}
              onChange={(e) => set("dataProva", e.target.value)}
              className="w-full rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-200"
            />
          </Campo>
        </div>
      </Painel>

      <Painel titulo="Celebração ao bater a meta">
        <div className="grid grid-cols-2 gap-2">
          {[
            ["confete", "Confete + chama"],
            ["brasa", "Onda de brasa"],
            ["selo", "Selo de conquista"],
            ["off", "Sem efeito"],
          ].map(([id, rotulo]) => (
            <button
              key={id}
              onClick={() => set("celebracao", id)}
              className={`rounded-lg border px-3 py-2.5 text-sm font-medium transition ${
                config.celebracao === id
                  ? "border-amber-500/50 bg-amber-500/10 text-amber-300"
                  : "border-slate-700 bg-slate-950 text-slate-300 hover:border-slate-600"
              }`}
            >
              {rotulo}
            </button>
          ))}
        </div>
        <p className="mt-3 text-xs text-slate-500">
          Aparece uma vez, no momento em que o dia vira válido. Experimente cada um e fique com o que preferir.
        </p>
        {config.celebracao !== "off" && onPreverCelebracao && (
          <button
            onClick={() => onPreverCelebracao(config.celebracao)}
            className="mt-3 rounded-lg bg-amber-500 px-4 py-2 text-sm font-semibold text-slate-950 hover:bg-amber-400"
          >
            Ver agora
          </button>
        )}
        <label className="mt-4 flex items-center justify-between gap-3 rounded-lg border border-slate-800 bg-slate-950 px-3 py-2.5">
          <span className="text-sm text-slate-300">Som ao concluir etapas e tópicos do edital</span>
          <input
            type="checkbox"
            checked={config.somConquista}
            onChange={(e) => set("somConquista", e.target.checked)}
            className="h-4 w-4 accent-amber-500"
          />
        </label>
      </Painel>

      <Painel titulo="Matérias">
        <ul className="flex flex-wrap gap-2">
          {config.materias.map((m) => (
            <li
              key={m}
              className="flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-950 px-2.5 py-1.5 text-xs text-slate-300"
            >
              {m}
              <button
                onClick={() => set("materias", config.materias.filter((x) => x !== m))}
                className="text-slate-600 hover:text-rose-400"
              >
                <X className="w-3 h-3" />
              </button>
            </li>
          ))}
        </ul>
        <div className="mt-3 flex gap-2">
          <input
            value={novaMateria}
            onChange={(e) => setNovaMateria(e.target.value)}
            placeholder="Adicionar matéria"
            className="flex-1 rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-200"
          />
          <button
            onClick={() => {
              const v = novaMateria.trim();
              if (v && !config.materias.includes(v)) set("materias", [...config.materias, v]);
              setNovaMateria("");
            }}
            className="rounded-lg bg-slate-800 px-3 py-2 text-sm font-medium text-slate-200 hover:bg-slate-700"
          >
            Adicionar
          </button>
        </div>
      </Painel>

      <Painel titulo="Dados">
        <div className="flex flex-wrap gap-2">
          <button
            onClick={exportar}
            className="flex items-center gap-2 rounded-lg bg-slate-800 px-3 py-2 text-sm font-medium text-slate-200 hover:bg-slate-700"
          >
            <Download className="w-4 h-4" /> Exportar CSV
          </button>
          <button
            onClick={exportarBackup}
            className="flex items-center gap-2 rounded-lg bg-slate-800 px-3 py-2 text-sm font-medium text-slate-200 hover:bg-slate-700"
          >
            <Download className="w-4 h-4" /> Backup .json
          </button>
          <label className="flex cursor-pointer items-center gap-2 rounded-lg bg-slate-800 px-3 py-2 text-sm font-medium text-slate-200 hover:bg-slate-700">
            <CalendarDays className="w-4 h-4" /> Restaurar backup
            <input type="file" accept="application/json" onChange={importar} className="hidden" />
          </label>
          {ehDesktop() && (
            <button
              onClick={abrirPastaDados}
              className="flex items-center gap-2 rounded-lg bg-slate-800 px-3 py-2 text-sm font-medium text-slate-200 hover:bg-slate-700"
            >
              <FolderOpen className="w-4 h-4" /> Abrir pasta dos dados
            </button>
          )}
        </div>
        <p className="mt-3 text-xs text-slate-500">
          {ehDesktop()
            ? "Os dados ficam em ofensiva.json na pasta do app, com uma cópia automática por dia (as 14 últimas)."
            : "Tudo fica salvo no navegador. Exporte um backup antes de limpar o cache."}
        </p>
      </Painel>
    </>
  );
}
