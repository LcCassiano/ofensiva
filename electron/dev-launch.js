// Lançador de desenvolvimento do Electron.
//
// Neste ambiente a variável ELECTRON_RUN_AS_NODE=1 está definida globalmente,
// o que faz o binário do Electron rodar como Node puro. Nesse modo
// require("electron") devolve uma string (o caminho do executável) em vez da
// API, e o main.js quebra em ipcMain.handle. Aqui removemos essa variável antes
// de iniciar o Electron de verdade, em modo GUI.
const { spawn } = require("node:child_process");

// Em Node puro, require("electron") retorna o caminho do executável.
const electronBin = require("electron");

const env = { ...process.env };
delete env.ELECTRON_RUN_AS_NODE;
env.VITE_DEV_SERVER_URL = env.VITE_DEV_SERVER_URL || "http://localhost:5173";

const filho = spawn(electronBin, ["."], { stdio: "inherit", env });
filho.on("close", (codigo) => process.exit(codigo ?? 0));
