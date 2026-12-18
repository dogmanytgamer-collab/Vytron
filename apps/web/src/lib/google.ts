/**
 * Login com Google — Google Identity Services (OAuth 2.0 / OpenID Connect).
 *
 * Usa apenas o Client ID público de um "Web application client" do Google Cloud.
 * O Client ID pode vir de duas fontes (nesta ordem de prioridade):
 *   1. Configuração neste dispositivo (localStorage) — ativada pelo modal "Ativar login com Google", sem rebuild.
 *   2. Variável de build VITE_GOOGLE_CLIENT_ID (apps/web/.env).
 * Nenhum secret é necessário ou permitido no frontend.
 * O fluxo é: token implícito via popup do Google → userinfo OIDC → conta local/Supabase.
 */

export interface GoogleIdentity {
  sub: string;
  email: string;
  name: string;
  picture?: string;
  emailVerified: boolean;
}

export class GoogleAuthError extends Error {
  code: string;
  constructor(message: string, code = 'google_auth_error') {
    super(message);
    this.name = 'GoogleAuthError';
    this.code = code;
  }
}

interface GoogleTokenResponse {
  access_token?: string;
  error?: string;
  error_description?: string;
}

interface GoogleTokenClient {
  requestAccessToken(overrides?: { prompt?: string }): void;
}

interface GoogleOAuth2 {
  initTokenClient(config: {
    client_id: string;
    scope: string;
    callback: (response: GoogleTokenResponse) => void;
    error_callback?: (error: { type?: string; message?: string }) => void;
  }): GoogleTokenClient;
}

declare global {
  interface Window {
    google?: {
      accounts?: {
        oauth2?: GoogleOAuth2;
      };
    };
  }
}

const GIS_SRC = 'https://accounts.google.com/gsi/client';
const USERINFO_URL = 'https://openidconnect.googleapis.com/v1/userinfo';
export const GOOGLE_CLIENT_ID_STORAGE_KEY = 'vytrons.googleClientId';

function getStorage(): Storage | null {
  try {
    const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
    if (!descriptor) return null;
    // Node 26+ expõe localStorage como getter nativo (exige --localstorage-file); só usamos no navegador ou em armazenamento injetado.
    if (descriptor.get && typeof window === 'undefined') return null;
    return (globalThis as { localStorage?: Storage }).localStorage ?? null;
  } catch {
    return null;
  }
}

function readRuntimeClientId(): string {
  try {
    return (getStorage()?.getItem(GOOGLE_CLIENT_ID_STORAGE_KEY) ?? '').trim();
  } catch {
    return '';
  }
}

function readEnvClientId(): string {
  return ((import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined) ?? '').trim();
}

/** Valida o formato de um Client ID do Google Cloud. Retorna mensagem de erro ou null. */
export function validateGoogleClientId(raw: string): string | null {
  const id = raw.trim();
  if (!id) return 'Informe o Client ID gerado no Google Cloud.';
  if (!/^[0-9a-z-]+\.apps\.googleusercontent\.com$/i.test(id)) {
    return 'Esse valor não parece um Client ID do Google Cloud (formato: números-letras.apps.googleusercontent.com).';
  }
  return null;
}

/** Salva o Client ID neste dispositivo (localStorage) para ativar o login sem gerar novo build. */
export function setGoogleClientId(raw: string): { error?: string } {
  const id = raw.trim();
  const error = validateGoogleClientId(id);
  if (error) return { error };
  try {
    const storage = getStorage();
    if (!storage) throw new Error('storage_unavailable');
    storage.setItem(GOOGLE_CLIENT_ID_STORAGE_KEY, id);
    return {};
  } catch {
    return { error: 'Não foi possível salvar neste dispositivo (armazenamento indisponível).' };
  }
}

export function clearGoogleClientId(): void {
  try {
    getStorage()?.removeItem(GOOGLE_CLIENT_ID_STORAGE_KEY);
  } catch {
    /* ignora */
  }
}

export function getGoogleClientIdSource(): 'runtime' | 'env' | 'none' {
  if (readRuntimeClientId()) return 'runtime';
  if (readEnvClientId()) return 'env';
  return 'none';
}

export function getGoogleClientId(): string {
  return readRuntimeClientId() || readEnvClientId();
}

export function isGoogleConfigured(): boolean {
  return getGoogleClientId().length > 0;
}

/** Retorna um problema de configuração (para diagnóstico), ou null quando o Client ID parece válido. */
export function googleConfigIssue(): string | null {
  const id = getGoogleClientId();
  if (!id) return 'Nenhum Client ID do Google foi configurado neste dispositivo nem no build.';
  if (!/^[0-9a-z-]+\.apps\.googleusercontent\.com$/i.test(id)) {
    return 'O Client ID do Google configurado não parece válido (formato: números-letras.apps.googleusercontent.com).';
  }
  return null;
}

function mapGoogleError(code: string | undefined, description?: string): string {
  switch (code) {
    case 'popup_closed':
    case 'popup_closed_by_user':
      return 'A janela do Google foi fechada antes de concluir o login. Tente novamente.';
    case 'access_denied':
      return 'O acesso com Google foi cancelado.';
    case 'popup_blocked':
    case 'popup_failed_to_open':
      return 'O navegador bloqueou a janela do Google. Permita pop-ups para este site e tente novamente.';
    case 'interaction_required':
    case 'login_required':
    case 'consent_required':
      return 'O Google precisa de uma nova confirmação. Tente novamente e conclua a janela do Google.';
    case 'invalid_client':
    case 'deleted_client':
    case 'unauthorized_client':
      return 'A configuração do login com Google não foi aceita. Verifique o Client ID e as origens autorizadas no Google Cloud.';
    case 'redirect_uri_mismatch':
      return 'A origem atual não está autorizada no Client ID do Google. Adicione esta URL em “Origens JavaScript autorizadas”.';
    case 'unsupported_environment':
      return 'Este ambiente não permite abrir a janela de login do Google. Use o app no navegador ou no Windows.';
    default:
      return description?.trim()
        ? `Não foi possível concluir o login com Google: ${description.trim()}`
        : 'Não foi possível concluir o login com Google. Tente novamente.';
  }
}

export function loadGoogleIdentityScript(): Promise<void> {
  if (typeof window === 'undefined' || typeof document === 'undefined') {
    return Promise.reject(new GoogleAuthError('O login com Google só funciona no navegador ou no app desktop.', 'unsupported_environment'));
  }
  if (window.google?.accounts?.oauth2) return Promise.resolve();
  const existing = document.querySelector<HTMLScriptElement>(`script[src="${GIS_SRC}"]`);
  return new Promise<void>((resolve, reject) => {
    const script = existing ?? document.createElement('script');
    const onLoad = () => {
      if (window.google?.accounts?.oauth2) resolve();
      else reject(new GoogleAuthError('O Google Identity Services carregou, mas não ficou disponível. Recarregue a página.', 'script_unavailable'));
    };
    const onError = () => {
      script.remove();
      reject(new GoogleAuthError('Não foi possível carregar o Google Identity Services. Verifique sua conexão e tente novamente.', 'script_load_failed'));
    };
    script.addEventListener('load', onLoad, { once: true });
    script.addEventListener('error', onError, { once: true });
    if (!existing) {
      script.src = GIS_SRC;
      script.async = true;
      script.defer = true;
      document.head.appendChild(script);
    }
  });
}

/** Abre o popup do Google, obtém um access token e busca o perfil OIDC. */
export async function signInWithGoogle(): Promise<GoogleIdentity> {
  const clientId = getGoogleClientId();
  const issue = googleConfigIssue();
  if (issue) {
    throw new GoogleAuthError(
      clientId
        ? 'A configuração do login com Google é inválida. Revise o Client ID informado.'
        : 'O login com Google ainda não foi ativado. Informe um Client ID do Google Cloud para continuar.',
      'not_configured',
    );
  }

  await loadGoogleIdentityScript();
  const oauth2 = window.google?.accounts?.oauth2;
  if (!oauth2) {
    throw new GoogleAuthError('O Google Identity Services não está disponível neste ambiente.', 'script_unavailable');
  }

  const accessToken = await new Promise<string>((resolve, reject) => {
    let settled = false;
    const finish = (fn: () => void) => {
      if (settled) return;
      settled = true;
      fn();
    };
    try {
      const client = oauth2.initTokenClient({
        client_id: clientId,
        scope: 'openid email profile',
        callback: (response) => {
          if (response.error) {
            finish(() => reject(new GoogleAuthError(mapGoogleError(response.error, response.error_description), response.error)));
          } else if (!response.access_token) {
            finish(() => reject(new GoogleAuthError('O Google não retornou um token de acesso. Tente novamente.', 'missing_token')));
          } else {
            finish(() => resolve(response.access_token as string));
          }
        },
        error_callback: (error) => {
          finish(() => reject(new GoogleAuthError(mapGoogleError(error.type, error.message), error.type ?? 'popup_error')));
        },
      });
      client.requestAccessToken({ prompt: 'select_account' });
    } catch (err) {
      finish(() => reject(err instanceof GoogleAuthError ? err : new GoogleAuthError('Não foi possível abrir a janela de login do Google.', 'request_failed')));
    }
  });

  let response: Response;
  try {
    response = await fetch(USERINFO_URL, { headers: { Authorization: `Bearer ${accessToken}` } });
  } catch {
    throw new GoogleAuthError('Não foi possível falar com o Google. Verifique sua conexão e tente novamente.', 'network_error');
  }
  if (!response.ok) {
    throw new GoogleAuthError('Não foi possível obter seus dados do Google. Tente novamente.', 'userinfo_failed');
  }

  let raw: { sub?: string; email?: string; name?: string; picture?: string; email_verified?: boolean | string };
  try {
    raw = (await response.json()) as typeof raw;
  } catch {
    throw new GoogleAuthError('Resposta inválida do Google. Tente novamente.', 'userinfo_invalid');
  }
  if (!raw.sub || !raw.email) {
    throw new GoogleAuthError('Sua conta Google não retornou um e-mail disponível.', 'missing_profile');
  }
  const emailVerified = raw.email_verified === true || raw.email_verified === 'true';
  const fallbackName = raw.email.split('@')[0] ?? 'Usuário';
  return {
    sub: String(raw.sub),
    email: raw.email.trim().toLowerCase(),
    name: (raw.name ?? '').trim() || fallbackName,
    picture: raw.picture,
    emailVerified,
  };
}
