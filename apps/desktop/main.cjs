// VYTRON Desktop — processo principal do Electron.
// Carrega a build web (apps/web/dist) dentro de uma janela segura e nativa.
const { app, BrowserWindow, Menu, Notification, session, shell } = require('electron');
const path = require('node:path');
const fs = require('node:fs');

const APP_ID = 'com.vytrons.desktop';
const BG = '#090B0A';

// Em desenvolvimento a build fica em apps/web/dist; empacotada, em resources/web.
function resolveIndexHtml() {
  const candidates = [
    path.join(process.resourcesPath || '', 'web', 'index.html'),
    path.join(__dirname, '..', 'web', 'dist', 'index.html'),
  ];
  return candidates.find((p) => fs.existsSync(p)) || candidates[candidates.length - 1];
}

if (process.platform === 'win32') app.setAppUserModelId(APP_ID);

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
}

/** @type {BrowserWindow | null} */
let mainWindow = null;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 860,
    minWidth: 380,
    minHeight: 620,
    backgroundColor: BG,
    title: 'VYTRON — Discipline. Evolve. Dominate.',
    icon: path.join(__dirname, 'build', 'icon.ico'),
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
      backgroundThrottling: false,
    },
  });

  mainWindow.once('ready-to-show', () => mainWindow?.show());

  const indexPath = resolveIndexHtml();
  const indexUrl = new URL(`file://${indexPath.replace(/\\/g, '/')}`).toString();

  // Links externos (http/https) abrem no navegador padrão; a janela nunca sai do app.
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith('file://')) {
      event.preventDefault();
      if (/^https?:\/\//i.test(url)) shell.openExternal(url);
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  mainWindow.loadFile(indexPath).catch((err) => {
    console.error('[VYTRON] Falha ao carregar a interface:', err);
  });

  // Verificação automatizada: `electron . --smoke-test` carrega a UI, grava um
  // resumo do DOM renderizado e encerra com código 0 (ok) ou 1 (falha).
  if (process.argv.includes('--smoke-test') || process.env.VYTRONS_SMOKE === '1') {
    const outFile = process.env.VYTRONS_SMOKE_OUT || path.join(app.getPath('temp'), 'vytrons-smoke.json');
    const finish = (code, payload) => {
      try {
        fs.writeFileSync(outFile, JSON.stringify(payload, null, 2));
      } catch {
        /* ignora */
      }
      if (code === 0) console.log('[SMOKE]', JSON.stringify(payload));
      else console.error('[SMOKE] falha:', JSON.stringify(payload));
      app.exit(code);
    };
    mainWindow.webContents.once('did-fail-load', (_e, code, desc) => finish(1, { ok: false, error: `did-fail-load ${code} ${desc}` }));
    mainWindow.webContents.once('did-finish-load', async () => {
      try {
        // Pequena espera para o React montar a primeira tela.
        await new Promise((r) => setTimeout(r, 600));
        const info = await mainWindow.webContents.executeJavaScript(
          `({ title: document.title, nodes: document.querySelectorAll('#root *').length, heading: (document.querySelector('h1') || {}).innerText || '', url: location.href })`,
        );
        const ok = info.nodes > 20 && String(info.title).includes('VYTRON') && String(info.heading).length > 3;
        finish(ok ? 0 : 1, { ok, ...info });
      } catch (err) {
        finish(1, { ok: false, error: String(err) });
      }
    });
  }
}

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);

  // Permite notificações locais do app (lembretes) apenas para a própria janela.
  session.defaultSession.setPermissionRequestHandler((webContents, permission, callback) => {
    if (permission === 'notifications' && webContents === mainWindow?.webContents) return callback(true);
    return callback(false);
  });

  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('second-instance', () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// Mantido para referência futura de notificações nativas via main process.
void Notification;
