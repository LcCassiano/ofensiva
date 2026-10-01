const { app, BrowserWindow, ipcMain, shell, Menu, powerMonitor } = require("electron");
const path = require("node:path");
const fs = require("node:fs");

const PASTA = () => app.getPath("userData");
const ARQUIVO = () => path.join(PASTA(), "ofensiva.json");
const PASTA_BACKUP = () => path.join(PASTA(), "backups");

/* ---------- leitura e escrita dos dados ---------- */
function lerTudo() {
  try {
    const bruto = fs.readFileSync(ARQUIVO(), "utf-8");
    return JSON.parse(bruto);
  } catch {
    return {};
  }
}

// Escreve em arquivo temporário e só então renomeia: se faltar energia no meio
// da gravação, o arquivo bom continua intacto.
function gravarTudo(dados) {
  const destino = ARQUIVO();
  const temp = `${destino}.tmp`;
  fs.mkdirSync(PASTA(), { recursive: true });
  fs.writeFileSync(temp, JSON.stringify(dados, null, 2), "utf-8");
  fs.renameSync(temp, destino);
}

// Uma cópia por dia, guardando as 14 mais recentes.
function backupDiario() {
  try {
    if (!fs.existsSync(ARQUIVO())) return;
    fs.mkdirSync(PASTA_BACKUP(), { recursive: true });
    const hoje = new Date();
    const marca = `${hoje.getFullYear()}-${String(hoje.getMonth() + 1).padStart(2, "0")}-${String(
      hoje.getDate()
    ).padStart(2, "0")}`;
    const alvo = path.join(PASTA_BACKUP(), `ofensiva-${marca}.json`);
    if (!fs.existsSync(alvo)) fs.copyFileSync(ARQUIVO(), alvo);

    const antigos = fs
      .readdirSync(PASTA_BACKUP())
      .filter((n) => n.startsWith("ofensiva-"))
      .sort();
    for (const n of antigos.slice(0, Math.max(0, antigos.length - 14))) {
      fs.unlinkSync(path.join(PASTA_BACKUP(), n));
    }
  } catch (e) {
    console.error("Falha ao gerar backup diário:", e);
  }
}

/* ---------- canais usados pela interface ---------- */
ipcMain.handle("dados:ler", (_e, chave) => {
  const tudo = lerTudo();
  return chave in tudo ? tudo[chave] : null;
});

ipcMain.handle("dados:gravar", (_e, chave, valor) => {
  const tudo = lerTudo();
  tudo[chave] = valor;
  gravarTudo(tudo);
  return true;
});

ipcMain.handle("dados:pasta", () => {
  shell.openPath(PASTA());
  return PASTA();
});

/* ---------- janela ---------- */
let janelaPrincipal = null;

function criarJanela() {
  const janela = new BrowserWindow({
    width: 1100,
    height: 860,
    minWidth: 380,
    minHeight: 600,
    backgroundColor: "#020617",
    title: "Ofensiva",
    icon: path.join(__dirname, "..", "build", "icon.png"),
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      nodeIntegration: false,
      // Mantém timers e renderização ativos com a janela minimizada ou coberta.
      // Sem isto o Chromium estrangula o cronômetro em segundo plano.
      backgroundThrottling: false,
    },
  });

  const urlDev = process.env.VITE_DEV_SERVER_URL;
  if (urlDev) {
    janela.loadURL(urlDev);
  } else {
    janela.loadFile(path.join(__dirname, "..", "dist", "index.html"));
  }

  janelaPrincipal = janela;

  // Links externos abrem no navegador, não dentro do app.
  janela.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: "deny" };
  });
}

const menu = Menu.buildFromTemplate([
  {
    label: "Arquivo",
    submenu: [
      {
        label: "Abrir pasta dos dados",
        click: () => shell.openPath(PASTA()),
      },
      { type: "separator" },
      { role: "quit", label: "Sair" },
    ],
  },
  {
    label: "Exibir",
    submenu: [
      { role: "reload", label: "Recarregar" },
      { role: "toggleDevTools", label: "Ferramentas de desenvolvedor" },
      { type: "separator" },
      { role: "resetZoom", label: "Zoom normal" },
      { role: "zoomIn", label: "Aumentar zoom" },
      { role: "zoomOut", label: "Diminuir zoom" },
      { role: "togglefullscreen", label: "Tela cheia" },
    ],
  },
]);

// Só uma instância: abrir de novo traz a janela existente para frente.
if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on("second-instance", () => {
    const [janela] = BrowserWindow.getAllWindows();
    if (janela) {
      if (janela.isMinimized()) janela.restore();
      janela.focus();
    }
  });

  app.whenReady().then(() => {
    Menu.setApplicationMenu(menu);
    backupDiario();
    criarJanela();

    // Máquina dormindo não é tempo de estudo: avisa a interface para pausar.
    powerMonitor.on("suspend", () => {
      if (janelaPrincipal && !janelaPrincipal.isDestroyed()) {
        janelaPrincipal.webContents.send("sistema:suspender");
      }
    });
    app.on("activate", () => {
      if (BrowserWindow.getAllWindows().length === 0) criarJanela();
    });
  });

  app.on("window-all-closed", () => {
    if (process.platform !== "darwin") app.quit();
  });
}
