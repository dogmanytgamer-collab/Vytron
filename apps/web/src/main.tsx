import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { initPwaInstall } from './lib/pwa';
import './index.css';

// Captura o convite de instalação do PWA (Chrome/Edge/Android) antes da primeira pintura.
initPwaInstall();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);

// PWA: registra o service worker apenas na versão web (http/https).
// No Electron e no app Android (Capacitor) os arquivos já são locais.
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  const isNativeShell =
    typeof window !== 'undefined' &&
    (Boolean((window as unknown as { vytronsDesktop?: unknown }).vytronsDesktop) ||
      Boolean((window as unknown as { Capacitor?: { isNativePlatform?: () => boolean } }).Capacitor?.isNativePlatform?.()) ||
      window.location.protocol === 'file:');
  const isSecure = window.location.protocol === 'https:' || ['localhost', '127.0.0.1'].includes(window.location.hostname);
  if (!isNativeShell && isSecure) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {
        /* PWA é opcional: falha de registro não afeta o app */
      });
    });
  }
}
