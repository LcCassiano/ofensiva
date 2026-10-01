const { contextBridge, ipcRenderer } = require("electron");

// Um único ouvinte para suspensão do sistema; a interface registra e cancela
// o próprio callback sem precisar mexer em ipcRenderer.
let aoSuspenderCb = null;
ipcRenderer.on("sistema:suspender", () => {
  if (typeof aoSuspenderCb === "function") aoSuspenderCb();
});

// Única ponte entre a interface e o disco. A interface não tem acesso a
// nada além destas funções.
contextBridge.exposeInMainWorld("ofensivaStore", {
  get: (chave) => ipcRenderer.invoke("dados:ler", chave),
  set: (chave, valor) => ipcRenderer.invoke("dados:gravar", chave, valor),
  abrirPasta: () => ipcRenderer.invoke("dados:pasta"),
  onSuspender: (cb) => {
    aoSuspenderCb = cb;
  },
});
