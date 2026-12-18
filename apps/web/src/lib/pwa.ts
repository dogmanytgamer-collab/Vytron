/**
 * Instalação do PWA (Web/Android/iOS/desktop).
 * O navegador dispara `beforeinstallprompt` quando o app atende aos critérios de instalação;
 * guardamos o evento para oferecer o botão "Instalar aplicativo" na página de download.
 */

export interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

let deferredPrompt: BeforeInstallPromptEvent | null = null;
const listeners = new Set<() => void>();

function notify() {
  for (const listener of listeners) listener();
}

export function initPwaInstall(): void {
  if (typeof window === 'undefined') return;
  window.addEventListener('beforeinstallprompt', (event) => {
    event.preventDefault();
    deferredPrompt = event as BeforeInstallPromptEvent;
    notify();
  });
  window.addEventListener('appinstalled', () => {
    deferredPrompt = null;
    notify();
  });
}

export function canInstallPwa(): boolean {
  return deferredPrompt !== null;
}

export function onPwaInstallChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export async function promptPwaInstall(): Promise<'accepted' | 'dismissed' | 'unavailable'> {
  if (!deferredPrompt) return 'unavailable';
  const event = deferredPrompt;
  deferredPrompt = null;
  notify();
  await event.prompt();
  const choice = await event.userChoice;
  return choice.outcome;
}

export function isStandaloneDisplay(): boolean {
  if (typeof window === 'undefined') return false;
  const media = typeof window.matchMedia === 'function' && window.matchMedia('(display-mode: standalone)').matches;
  const iOSStandalone = Boolean((window.navigator as Navigator & { standalone?: boolean }).standalone);
  return media || iOSStandalone;
}

/**
 * Verdadeiro quando o app roda dentro do invólucro nativo (Electron desktop ou Capacitor Android).
 * Nesses builds a pasta `downloads/` é removida de propósito (evita que o instalador carregue outro instalador),
 * então a página /baixar precisa explicar que os instaladores ficam disponíveis pela versão web.
 */
export function isBundledApp(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as unknown as { vytronsDesktop?: unknown; Capacitor?: { isNativePlatform?: () => boolean } };
  if (w.vytronsDesktop) return true;
  try {
    if (w.Capacitor?.isNativePlatform?.()) return true;
  } catch {
    /* ignora */
  }
  return window.location.protocol === 'file:';
}

export type ClientOS = 'windows' | 'linux' | 'android' | 'web';

/** Detecta o sistema do visitante para destacar o download certo. */
export function detectClientOS(): ClientOS {
  if (typeof navigator === 'undefined') return 'web';
  const ua = navigator.userAgent || '';
  const platform = (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform || navigator.platform || '';
  const haystack = `${ua} ${platform}`.toLowerCase();
  if (/android/.test(haystack)) return 'android';
  if (/win/.test(haystack)) return 'windows';
  if (/linux|x11|cros/.test(haystack) && !/android/.test(haystack)) return 'linux';
  return 'web';
}
