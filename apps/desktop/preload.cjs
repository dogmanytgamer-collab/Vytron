// Preload seguro: expõe apenas metadados da plataforma ao frontend.
// Nenhum acesso a Node.js, sistema de arquivos ou IPC é exposto.
const { contextBridge } = require('electron');

const appVersion = (() => {
  try {
    return require('./package.json').version;
  } catch {
    return '1.0.0';
  }
})();

contextBridge.exposeInMainWorld('vytronsDesktop', {
  isDesktop: true,
  platform: process.platform,
  version: appVersion,
  electron: process.versions.electron,
});
