import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, Dumbbell, Eye, EyeOff, HeartPulse, Home, Info, KeyRound, Lock, Mail, ShieldCheck, User } from 'lucide-react';
import { Logo, Modal, Spinner } from '../components/ui';
import { login, loginWithGoogle, register, requestPasswordReset } from '../store';
import {
  GoogleAuthError, clearGoogleClientId, getGoogleClientId, getGoogleClientIdSource, googleConfigIssue, isGoogleConfigured, setGoogleClientId, signInWithGoogle,
} from '../lib/google';

/* ------------------------------------------------------------------ */
/* Layout editorial                                                   */
/* ------------------------------------------------------------------ */

const PREVIEW_ROWS = [
  { day: 'Seg', name: 'Força total · A', meta: '6 exercícios · 48 min', state: 'done' },
  { day: 'Ter', name: 'Cardio · corrida', meta: '5 km · 28 min', state: 'done' },
  { day: 'Qua', name: 'Descanso programado', meta: 'Recuperação', state: 'rest' },
  { day: 'Qui', name: 'Força total · B', meta: '5 exercícios · 42 min', state: 'next' },
];

function AuthLayout({ title, subtitle, children, footer }: { title: string; subtitle: string; children: ReactNode; footer?: ReactNode }) {
  return (
    <div className="grid min-h-dvh bg-bg lg:grid-cols-[1.04fr_0.96fr]">
      {/* Painel de marca (desktop) — fotografia real + tipografia display */}
      <aside className="relative hidden overflow-hidden border-r border-line bg-bg lg:flex lg:flex-col lg:justify-between lg:p-12">
        <div className="absolute inset-0" aria-hidden="true">
          <img src="./images/auth.webp" alt="" className="h-full w-full object-cover object-[52%_28%] opacity-55" loading="eager" decoding="async" />
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(7,9,8,0.86)_0%,rgba(7,9,8,0.5)_30%,rgba(7,9,8,0.72)_62%,rgba(7,9,8,0.97)_100%)]" />
          <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(7,9,8,0.55)_0%,rgba(7,9,8,0.05)_55%,rgba(7,9,8,0.45)_100%)]" />
          <div className="grain absolute inset-0" />
        </div>
        <div className="relative flex items-center justify-between">
          <Link to="/" aria-label="VYTRON — página inicial" className="rounded-lg">
            <Logo size={34} />
          </Link>
          <span className="mono-label text-[9.5px] text-muted">Acesso à plataforma</span>
        </div>

        <div className="relative max-w-lg py-10">
          <div className="eyebrow mb-5">Discipline. Evolve. Dominate.</div>
          <h2 className="font-display text-[clamp(3.2rem,5.4vw,5rem)] font-black uppercase leading-[0.86] tracking-[-0.01em] [text-shadow:0_4px_40px_rgba(0,0,0,0.6)]">
            Sua disciplina
            <br />
            define sua
            <br />
            <span className="text-lime">evolução.</span>
          </h2>
          <p className="mt-6 max-w-md text-[15px] leading-relaxed text-ink/75">
            Entre para continuar de onde parou: seus treinos, metas, histórico e sequência de disciplina esperam por você.
          </p>

          <div className="card mt-9 overflow-hidden bg-bg/95">
            <div className="flex items-center justify-between border-b border-line px-4 py-3">
              <span className="mono-label text-[9.5px] text-muted">Sua semana</span>
              <span className="chip chip-soft">Prévia ilustrativa</span>
            </div>
            <ul>
              {PREVIEW_ROWS.map((row) => (
                <li key={row.day} className="flex items-center gap-3 border-b border-line px-4 py-3 last:border-b-0">
                  <span className="mono-label w-8 text-[9.5px] text-muted">{row.day}</span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[13.5px] font-semibold">{row.name}</span>
                    <span className="block text-[11.5px] text-muted">{row.meta}</span>
                  </span>
                  {row.state === 'done' && (
                    <span className="flex size-6 items-center justify-center rounded-md bg-lime text-[#0a1002]"><Check size={13} strokeWidth={3} /></span>
                  )}
                  {row.state === 'rest' && <span className="mono-label text-[9px] text-muted">OFF</span>}
                  {row.state === 'next' && <span className="mono-label text-[9px] text-lime">A seguir</span>}
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="relative">
          <div className="grid grid-cols-3 gap-2.5">
            {[
              { icon: Dumbbell, label: 'Musculação' },
              { icon: HeartPulse, label: 'Cardio' },
              { icon: Home, label: 'Em casa' },
            ].map((m) => (
              <div key={m.label} className="flex items-center gap-2.5 rounded-xl border border-line bg-bg/90 px-3 py-3">
                <m.icon size={16} className="shrink-0 text-lime" />
                <span className="text-[12.5px] font-semibold">{m.label}</span>
              </div>
            ))}
          </div>
          <p className="mt-3 text-[10.5px] text-muted/80">Fotografia: Unsplash · disponível também para Windows, Linux e Android.</p>
        </div>
      </aside>

      {/* Formulário */}
      <div className="safe-top flex flex-col px-5 py-7 sm:px-10">
        <div className="mb-6 flex items-center justify-between lg:hidden">
          <Link to="/" aria-label="VYTRON — página inicial"><Logo size={30} /></Link>
          <Link to="/" className="inline-flex items-center gap-1.5 text-xs text-muted transition hover:text-ink">
            <ArrowLeft size={13} /> Voltar ao site
          </Link>
        </div>
        <div className="mx-auto flex w-full max-w-[400px] flex-1 flex-col justify-center pb-4">
          <div className="eyebrow mb-4 lg:hidden">Discipline. Evolve. Dominate.</div>
          <h1 className="display-lg text-ink">{title}</h1>
          <p className="mt-2.5 text-[14.5px] text-muted">{subtitle}</p>
          <div className="mt-8">{children}</div>
          {footer && <div className="mt-7 text-center text-[13.5px] text-muted">{footer}</div>}
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Google                                                             */
/* ------------------------------------------------------------------ */

function GoogleGlyph({ size = 17 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.9 1.2 8 3.1l5.7-5.7C34.1 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

function GoogleSetupModal({ open, onClose, onSaved }: { open: boolean; onClose: () => void; onSaved?: () => void }) {
  const origin = typeof window !== 'undefined' ? window.location.origin : 'http://localhost:5173';
  const [value, setValue] = useState('');
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);
  const [source, setSource] = useState<'runtime' | 'env' | 'none'>('none');

  useEffect(() => {
    if (!open) return;
    setSource(getGoogleClientIdSource());
    setValue(getGoogleClientIdSource() === 'runtime' ? getGoogleClientId() : '');
    setFeedback(null);
  }, [open]);

  const issue = googleConfigIssue();

  function save() {
    const res = setGoogleClientId(value);
    if (res.error) {
      setFeedback({ kind: 'err', text: res.error });
      return;
    }
    setSource(getGoogleClientIdSource());
    setValue(value.trim());
    setFeedback({ kind: 'ok', text: 'Client ID salvo neste dispositivo. O botão “Continuar com Google” já está ativo — feche esta janela e teste.' });
    onSaved?.();
  }

  function remove() {
    clearGoogleClientId();
    setValue('');
    setSource(getGoogleClientIdSource());
    setFeedback({
      kind: 'ok',
      text: getGoogleClientIdSource() === 'env' ? 'Removido deste dispositivo. O Client ID definido no build volta a valer.' : 'Client ID removido deste dispositivo.',
    });
    onSaved?.();
  }

  return (
    <Modal open={open} onClose={onClose} title="Ativar login com Google" variant="center" maxWidth="max-w-xl">
      <div className="space-y-4 text-[13.5px] leading-relaxed text-muted">
        <div className="flex gap-3 rounded-xl border border-lime/25 bg-lime/[0.06] p-3.5">
          <Info size={17} className="mt-0.5 shrink-0 text-lime" />
          <p className="text-ink">
            O login com Google é real: abre a janela do Google (Google Identity Services + OpenID Connect), lê seu perfil e entra na sua conta. Só é preciso informar um <strong>Client ID público</strong> criado por você no Google Cloud — nenhuma senha ou chave secreta passa pelo VYTRON.
          </p>
        </div>

        <div className="rounded-xl border border-line bg-bg p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="mono-label text-[9px] text-lime">Ativar agora · sem gerar novo build</span>
            {source === 'runtime' && <span className="chip chip-soft"><Check size={11} /> Salvo neste dispositivo</span>}
            {source === 'env' && <span className="chip">Definido no build</span>}
          </div>
          <p className="mt-2 text-[12.5px] leading-relaxed text-muted">
            Cole o Client ID (tipo <em>Aplicativo da Web</em>) abaixo. Ele fica guardado apenas neste navegador/app e ativa o botão “Continuar com Google” imediatamente.
          </p>
          <label className="mt-3 block">
            <span className="label">Client ID do Google</span>
            <div className="flex flex-col gap-2 sm:flex-row">
              <input
                className="input font-mono text-[12.5px]"
                placeholder="1234567890-abc123.apps.googleusercontent.com"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                aria-label="Client ID do Google Cloud"
                autoComplete="off"
                spellCheck={false}
              />
              <button type="button" onClick={save} className="btn btn-primary shrink-0">
                <Check size={15} /> Ativar neste dispositivo
              </button>
            </div>
          </label>
          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
            <span className="text-[11.5px] text-muted">O Client ID é público; não é um segredo.</span>
            {source === 'runtime' && (
              <button type="button" onClick={remove} className="text-[12px] font-medium text-muted underline-offset-2 hover:text-ink hover:underline">
                Remover deste dispositivo
              </button>
            )}
          </div>
          {feedback && (
            <p
              role={feedback.kind === 'err' ? 'alert' : 'status'}
              className={`mt-3 rounded-lg border px-3.5 py-2.5 text-[12.5px] leading-relaxed ${feedback.kind === 'ok' ? 'border-lime/30 bg-lime/10 text-lime' : 'border-danger/30 bg-danger/10 text-danger'}`}
            >
              {feedback.text}
            </p>
          )}
        </div>

        <div className="divider-label">ou configure no build</div>

        {issue && (
          <p className="rounded-xl border border-warn/30 bg-warn/10 px-3.5 py-2.5 text-[12.5px] text-warn">
            Diagnóstico atual: {issue}
          </p>
        )}

        <ol className="space-y-3">
          {[
            <>
              No <strong className="text-ink">Google Cloud Console</strong>, crie ou selecione um projeto e configure a tela de consentimento OAuth (tipo <em>Externo</em>). Em “Usuários de teste”, adicione os e-mails que poderão entrar enquanto o app estiver em testes.
            </>,
            <>
              Em <strong className="text-ink">APIs e serviços → Credenciais</strong>, crie uma <strong className="text-ink">ID do cliente OAuth</strong> do tipo <em>Aplicativo da Web</em>.
            </>,
            <>
              Em <strong className="text-ink">Origens JavaScript autorizadas</strong>, adicione as URLs onde o app roda. Origem atual:{' '}
              <code className="rounded bg-bg px-1.5 py-0.5 font-mono text-[11.5px] text-lime">{origin}</code>. Para desenvolvimento e preview, adicione também{' '}
              <code className="rounded bg-bg px-1.5 py-0.5 font-mono text-[11.5px] text-lime">http://localhost:5173</code> e{' '}
              <code className="rounded bg-bg px-1.5 py-0.5 font-mono text-[11.5px] text-lime">http://127.0.0.1:4173</code>.
            </>,
            <>
              Copie o Client ID (termina em <code className="font-mono text-[11.5px] text-lime">.apps.googleusercontent.com</code>) para o campo acima ou, se preferir embutir no build, para <code className="rounded bg-bg px-1.5 py-0.5 font-mono text-[11.5px] text-lime">apps/web/.env</code>:
              <code className="mt-2 block overflow-x-auto rounded-lg border border-line bg-bg px-3 py-2.5 font-mono text-[11.5px] text-ink">VITE_GOOGLE_CLIENT_ID=seu-client-id.apps.googleusercontent.com</code>
            </>,
            <>
              Gere o build novamente (<code className="rounded bg-bg px-1.5 py-0.5 font-mono text-[11.5px] text-lime">npm run build</code> para web ou <code className="rounded bg-bg px-1.5 py-0.5 font-mono text-[11.5px] text-lime">npm run desktop:dist</code> para o Windows) para distribuir o Client ID a todos os usuários.
            </>,
          ].map((step, i) => (
            <li key={i} className="flex gap-3">
              <span className="step-index mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-md border border-lime/25 bg-lime/10">{i + 1}</span>
              <span>{step}</span>
            </li>
          ))}
        </ol>

        <a href="https://console.cloud.google.com/apis/credentials" target="_blank" rel="noreferrer" className="link-arrow">
          Abrir o Google Cloud Console <ArrowUpRight size={14} />
        </a>

        <p className="flex gap-2 border-t border-line pt-3.5 text-[12px]">
          <ShieldCheck size={15} className="mt-0.5 shrink-0 text-lime" />
          O Client ID é público e não dá acesso à sua conta Google. No app Windows empacotado, o Google exige uma origem http(s) autorizada; se a janela não abrir, entre com e-mail e senha ou use o app no navegador.
        </p>
      </div>
      <button type="button" onClick={onClose} className="btn btn-primary mt-5 w-full">Concluir</button>
    </Modal>
  );
}

function GoogleAuthBlock({ mode }: { mode: 'login' | 'register' }) {
  const [, setConfigVersion] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [setupOpen, setSetupOpen] = useState(false);
  const configured = isGoogleConfigured();
  const source = getGoogleClientIdSource();

  async function handleGoogle() {
    setError('');
    if (!isGoogleConfigured()) {
      setSetupOpen(true);
      return;
    }
    setLoading(true);
    try {
      const identity = await signInWithGoogle();
      const res = await loginWithGoogle(identity);
      if (res.error) setError(res.error);
    } catch (err) {
      setError(err instanceof GoogleAuthError ? err.message : 'Não foi possível continuar com o Google. Tente novamente.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <button type="button" onClick={handleGoogle} disabled={loading} className="btn btn-dark w-full">
        {loading ? <Spinner /> : <GoogleGlyph />}
        {loading ? 'Conectando ao Google…' : mode === 'login' ? 'Continuar com Google' : 'Cadastrar com Google'}
      </button>
      {error && (
        <p className="mt-3 rounded-xl border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-[13px] leading-relaxed text-danger" role="alert">
          {error}
        </p>
      )}
      {configured ? (
        <p className="mt-2.5 flex flex-wrap items-center justify-center gap-x-1.5 gap-y-1 text-center text-[11.5px] text-muted">
          <ShieldCheck size={12} className="text-lime" />
          {source === 'runtime' ? 'Ativo neste dispositivo via Google Identity Services' : 'Ativo via Google Identity Services'} · nenhuma senha passa pelo VYTRON
          <button type="button" onClick={() => setSetupOpen(true)} className="font-semibold text-lime underline-offset-2 hover:underline">
            Gerenciar
          </button>
        </p>
      ) : (
        <p className="mt-2.5 text-center text-[11.5px] leading-relaxed text-muted">
          Ainda não ativado neste dispositivo.{' '}
          <button type="button" onClick={() => setSetupOpen(true)} className="font-semibold text-lime underline-offset-2 hover:underline">
            Ativar com Google
          </button>
        </p>
      )}
      <GoogleSetupModal
        open={setupOpen}
        onClose={() => setSetupOpen(false)}
        onSaved={() => {
          setConfigVersion((v) => v + 1);
          setError('');
        }}
      />
    </div>
  );
}

function ErrorBanner({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-xl border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-[13px] leading-relaxed text-danger" role="alert">
      {children}
    </p>
  );
}

/* ------------------------------------------------------------------ */
/* Login                                                              */
/* ------------------------------------------------------------------ */

export function Login() {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    if (!email.trim() || !password) {
      setError('Preencha e-mail e senha.');
      return;
    }
    setLoading(true);
    const res = await login(email, password);
    setLoading(false);
    if (res.error) setError(res.error);
  }

  return (
    <AuthLayout
      title="Entrar no VYTRON"
      subtitle="Acesse sua conta para continuar sua evolução."
      footer={
        <>
          Ainda não tem conta?{' '}
          <Link to="/cadastro" className="font-semibold text-lime underline-offset-2 hover:underline">
            Criar conta gratuita
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <label className="block">
          <span className="label">E-mail</span>
          <div className="relative">
            <Mail size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
            <input className="input pl-10" type="email" autoComplete="email" placeholder="voce@email.com" value={email} onChange={(e) => setEmail(e.target.value)} aria-label="E-mail" />
          </div>
        </label>
        <label className="block">
          <span className="label">Senha</span>
          <div className="relative">
            <Lock size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
            <input
              className="input pl-10 pr-11"
              type={show ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Sua senha"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-label="Senha"
            />
            <button type="button" onClick={() => setShow((v) => !v)} className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-2 text-muted transition hover:text-ink" aria-label={show ? 'Ocultar senha' : 'Mostrar senha'}>
              {show ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
        </label>
        <div className="flex justify-end">
          <Link to="/recuperar" className="text-[12.5px] font-medium text-lime underline-offset-2 hover:underline">
            Esqueceu a senha?
          </Link>
        </div>
        {error && <ErrorBanner>{error}</ErrorBanner>}
        <button type="submit" className="btn btn-primary btn-lg w-full" disabled={loading}>
          {loading ? <Spinner /> : null} Entrar
        </button>
      </form>
      <div className="divider-label my-6">ou</div>
      <GoogleAuthBlock mode="login" />
    </AuthLayout>
  );
}

/* ------------------------------------------------------------------ */
/* Cadastro                                                           */
/* ------------------------------------------------------------------ */

export function Register() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError('');
    if (name.trim().length < 2) return setError('Informe seu nome.');
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError('Informe um e-mail válido.');
    if (password.length < 6) return setError('A senha deve ter ao menos 6 caracteres.');
    if (password !== confirm) return setError('As senhas não coincidem.');
    setLoading(true);
    const res = await register(name, email, password);
    setLoading(false);
    if (res.error) setError(res.error);
  }

  return (
    <AuthLayout
      title="Criar sua conta"
      subtitle="Comece gratuitamente e monte sua rotina em minutos."
      footer={
        <>
          Já tem conta?{' '}
          <Link to="/entrar" className="font-semibold text-lime underline-offset-2 hover:underline">
            Entrar
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <label className="block">
          <span className="label">Nome</span>
          <div className="relative">
            <User size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
            <input className="input pl-10" autoComplete="name" placeholder="Seu nome" value={name} onChange={(e) => setName(e.target.value)} aria-label="Nome" />
          </div>
        </label>
        <label className="block">
          <span className="label">E-mail</span>
          <div className="relative">
            <Mail size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
            <input className="input pl-10" type="email" autoComplete="email" placeholder="voce@email.com" value={email} onChange={(e) => setEmail(e.target.value)} aria-label="E-mail" />
          </div>
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="label">Senha</span>
            <div className="relative">
              <Lock size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
              <input
                className="input pl-10 pr-10"
                type={show ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Mín. 6 caracteres"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                aria-label="Senha"
              />
              <button type="button" onClick={() => setShow((v) => !v)} className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-lg p-2 text-muted transition hover:text-ink" aria-label={show ? 'Ocultar senha' : 'Mostrar senha'}>
                {show ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </label>
          <label className="block">
            <span className="label">Confirmar senha</span>
            <div className="relative">
              <Lock size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
              <input
                className="input pl-10"
                type={show ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Repita a senha"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                aria-label="Confirmar senha"
              />
            </div>
          </label>
        </div>
        {error && <ErrorBanner>{error}</ErrorBanner>}
        <button type="submit" className="btn btn-primary btn-lg w-full" disabled={loading}>
          {loading ? <Spinner /> : null} Criar conta gratuita
        </button>
        <p className="text-center text-[11.5px] leading-relaxed text-muted">
          Ao criar sua conta você concorda com os <Link to="/termos" className="text-lime underline-offset-2 hover:underline">Termos de uso</Link> e a{' '}
          <Link to="/privacidade" className="text-lime underline-offset-2 hover:underline">Política de privacidade</Link>.
        </p>
      </form>
      <div className="divider-label my-6">ou</div>
      <GoogleAuthBlock mode="register" />
    </AuthLayout>
  );
}

/* ------------------------------------------------------------------ */
/* Recuperar senha                                                    */
/* ------------------------------------------------------------------ */

export function Forgot() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const result = requestPasswordReset(email);
    setMessage(result);
    setSent(result.startsWith('Se existir') || result.startsWith('Esta conta'));
  }

  return (
    <AuthLayout title="Recuperar senha" subtitle="Informe o e-mail cadastrado para receber as instruções de recuperação.">
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        <label className="block">
          <span className="label">E-mail</span>
          <div className="relative">
            <Mail size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
            <input className="input pl-10" type="email" autoComplete="email" placeholder="voce@email.com" value={email} onChange={(e) => setEmail(e.target.value)} aria-label="E-mail" />
          </div>
        </label>
        {message && (
          <p
            className={`flex gap-2.5 rounded-xl border px-3.5 py-3 text-[13px] leading-relaxed ${sent ? 'border-lime/30 bg-lime/10 text-lime' : 'border-warn/30 bg-warn/10 text-warn'}`}
            role="status"
          >
            <KeyRound size={15} className="mt-0.5 shrink-0" />
            <span>{message}</span>
          </p>
        )}
        <button type="submit" className="btn btn-primary btn-lg w-full">
          Enviar instruções <ArrowRight size={16} />
        </button>
      </form>
      <div className="mt-6 text-center">
        <Link to="/entrar" className="inline-flex items-center gap-1.5 text-[13px] font-medium text-muted transition hover:text-ink">
          <ArrowLeft size={14} /> Voltar para o login
        </Link>
      </div>
    </AuthLayout>
  );
}
