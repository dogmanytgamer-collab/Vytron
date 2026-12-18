import { useState, useSyncExternalStore } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, Check, ChevronRight, Copy, Download as DownloadIcon, Globe, Monitor, Package, ShieldCheck, Smartphone, Terminal, WifiOff,
} from 'lucide-react';
import { Reveal } from '../components/motion';
import {
  canInstallPwa, detectClientOS, isBundledApp, isStandaloneDisplay, onPwaInstallChange, promptPwaInstall, type ClientOS,
} from '../lib/pwa';
import { APP_VERSION, DOWNLOAD_ARTIFACTS, DOWNLOADS_GENERATED_AT, type ArtifactId, type DownloadArtifact } from '../lib/downloads.generated';

const OS_NAME: Record<ClientOS, string> = {
  windows: 'Windows',
  linux: 'Linux',
  android: 'Android',
  web: 'navegador',
};

function findArtifact(...ids: ArtifactId[]): DownloadArtifact | undefined {
  for (const id of ids) {
    const found = DOWNLOAD_ARTIFACTS.find((a) => a.id === id);
    if (found) return found;
  }
  return undefined;
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('pt-BR', { day: '2-digit', month: 'long', year: 'numeric' });
}

function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);
  async function copy() {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      /* área de transferência indisponível */
    }
  }
  return (
    <button type="button" onClick={copy} className="btn btn-ghost btn-sm" aria-label={label}>
      {copied ? <Check size={14} className="text-lime" /> : <Copy size={14} />}
      {copied ? 'Copiado' : 'Copiar'}
    </button>
  );
}

function CodeBlock({ code }: { code: string }) {
  return (
    <div className="mt-4 overflow-hidden rounded-xl border border-line bg-bg">
      <pre className="overflow-x-auto px-4 py-3.5 font-mono text-[12px] leading-relaxed text-ink/90"><code>{code}</code></pre>
    </div>
  );
}

export default function Download() {
  const [detected] = useState<ClientOS>(() => detectClientOS());
  const [bundled] = useState<boolean>(() => isBundledApp());
  const installAvailable = useSyncExternalStore(onPwaInstallChange, canInstallPwa, () => false);
  const [standalone] = useState<boolean>(() => isStandaloneDisplay());
  const [installMessage, setInstallMessage] = useState('');

  // Dentro do app instalado a pasta downloads/ não é empacotada: os links para arquivos não existem ali.
  const win = bundled ? undefined : findArtifact('windows');
  const linuxAppImage = bundled ? undefined : findArtifact('linux-appimage');
  const linuxDeb = bundled ? undefined : findArtifact('linux-deb');
  const linux = linuxAppImage ?? linuxDeb;
  const android = bundled ? undefined : findArtifact('android');
  const source = bundled ? undefined : findArtifact('source');

  async function handleInstall() {
    setInstallMessage('');
    const result = await promptPwaInstall();
    if (result === 'accepted') setInstallMessage('Aplicativo instalado. Procure o VYTRON na tela inicial ou no menu de aplicativos.');
    else if (result === 'dismissed') setInstallMessage('Instalação cancelada. Você pode instalar depois pelo menu do navegador.');
    else setInstallMessage('A instalação automática não está disponível neste navegador. Use o menu do navegador → “Instalar aplicativo” ou “Adicionar à tela inicial”.');
  }

  const primary = bundled
    ? null
    : detected === 'windows' && win
      ? { kind: 'artifact' as const, artifact: win, label: `Baixar para Windows · ${win.sizeLabel}` }
      : detected === 'linux' && linux
        ? { kind: 'artifact' as const, artifact: linux, label: `Baixar para Linux · ${linux.sizeLabel}` }
        : detected === 'android' && android
          ? { kind: 'artifact' as const, artifact: android, label: `Baixar APK · ${android.sizeLabel}` }
          : null;

  return (
    <div>
      {/* Hero */}
      <section className="relative isolate overflow-hidden border-b border-line">
        <div className="absolute inset-0 -z-10" aria-hidden="true">
          <img src="./images/gym.webp" alt="" className="h-full w-full object-cover opacity-30" loading="eager" decoding="async" />
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(7,9,8,0.82)_0%,rgba(7,9,8,0.6)_40%,#070908_100%)]" />
          <div className="grain absolute inset-0" />
        </div>
        <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 pb-14 pt-14 md:px-6 md:pb-20 md:pt-20 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
          <div>
            <div className="eyebrow mb-5">Download · versão {APP_VERSION}</div>
            <h1 className="display-hero text-ink">
              Baixe o VYTRON.
              <br />
              <span className="text-lime">Treine em qualquer tela.</span>
            </h1>
            <p className="mt-6 max-w-xl text-pretty text-[16px] leading-relaxed text-muted">
              Escolha a plataforma que combina com você. Os instaladores abaixo são gerados a partir do código deste projeto e você pode verificar a integridade de cada arquivo pelo SHA-256.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              {primary ? (
                <a href={primary.artifact.href} download className="btn btn-primary btn-lg px-7">
                  <DownloadIcon size={18} /> {primary.label}
                </a>
              ) : bundled ? (
                <Link to="/cadastro" className="btn btn-primary btn-lg px-7">
                  Criar conta gratuita <ArrowRight size={18} />
                </Link>
              ) : detected === 'android' ? (
                <a href="#android" className="btn btn-primary btn-lg px-7">
                  <Smartphone size={18} /> Instalar no Android
                </a>
              ) : (
                <a href={detected === 'linux' ? '#linux' : '#web'} className="btn btn-primary btn-lg px-7">
                  {detected === 'linux' ? <Terminal size={18} /> : <Globe size={18} />} Ver opções para {OS_NAME[detected]}
                </a>
              )}
              <Link to="/" className="btn btn-dark btn-lg px-7">
                Conhecer o VYTRON <ArrowRight size={17} className="text-lime" />
              </Link>
            </div>
            <p className="mono-label mt-4 text-[10px] text-muted">
              {bundled
                ? 'Você já está usando o aplicativo instalado do VYTRON · nada para baixar neste dispositivo'
                : `Detectamos ${OS_NAME[detected]} · Atualizado em ${formatDate(DOWNLOADS_GENERATED_AT)} · Gratuito para baixar`}
            </p>
          </div>

          <div className="corner-ticks card bg-bg/90 p-5 sm:p-6">
            <div className="flex items-center justify-between gap-3">
              <span className="mono-label text-[9.5px] text-muted">Resumo dos instaladores</span>
              <span className="chip chip-soft">v{APP_VERSION}</span>
            </div>
            <ul className="mt-4 divide-y divide-line">
              {(bundled
                ? [
                    { icon: Monitor, name: 'Windows 10/11 (x64)', artifact: win, fallback: 'Disponível pela versão web' },
                    { icon: Terminal, name: 'Linux (x64)', artifact: linux, fallback: 'Disponível pela versão web' },
                    { icon: Smartphone, name: 'Android', artifact: android, fallback: 'Disponível pela versão web' },
                    { icon: Globe, name: 'Web / PWA', artifact: undefined, fallback: 'Você já usa o app instalado' },
                  ]
                : [
                    { icon: Monitor, name: 'Windows 10/11 (x64)', artifact: win, fallback: 'Indisponível neste build' },
                    { icon: Terminal, name: 'Linux (x64)', artifact: linux, fallback: 'Compile pelo código-fonte' },
                    { icon: Smartphone, name: 'Android', artifact: android, fallback: 'Use como PWA ou compile o APK' },
                    { icon: Globe, name: 'Web / PWA', artifact: undefined, fallback: 'Disponível neste site' },
                  ]
              ).map((row) => (
                <li key={row.name} className="flex items-center gap-3 py-3.5 first:pt-1 last:pb-0">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-lime/20 bg-lime/10 text-lime"><row.icon size={17} /></span>
                  <div className="min-w-0 flex-1">
                    <div className="text-[14px] font-semibold">{row.name}</div>
                    <div className="truncate text-[12px] text-muted">
                      {row.artifact ? `${row.artifact.file} · ${row.artifact.sizeLabel}` : row.fallback}
                    </div>
                  </div>
                  {row.artifact ? (
                    <a href={row.artifact.href} download className="btn btn-ghost btn-sm" aria-label={`Baixar ${row.name}`}>
                      <DownloadIcon size={14} /> Baixar
                    </a>
                  ) : (
                    <span className="mono-label text-[9px] text-muted">—</span>
                  )}
                </li>
              ))}
            </ul>
            <p className="mt-4 flex gap-2 border-t border-line pt-4 text-[12px] leading-relaxed text-muted">
              <ShieldCheck size={15} className="mt-0.5 shrink-0 text-lime" />
              Todos os downloads são servidos por este mesmo site, sem redirecionamentos para terceiros.
            </p>
          </div>
        </div>
      </section>

      {/* Plataformas */}
      <section className="section-pad mx-auto w-full max-w-6xl px-4 md:px-6">
        <Reveal>
          <div className="eyebrow mb-4">Plataformas</div>
          <h2 className="display-xl">
            Escolha a sua.
            <br />
            <span className="text-lime">O progresso acompanha.</span>
          </h2>
        </Reveal>

        {bundled && (
          <Reveal delay={80} className="mt-8 flex gap-3 rounded-2xl border border-lime/30 bg-lime/[0.06] p-4 sm:p-5">
            <ShieldCheck size={19} className="mt-0.5 shrink-0 text-lime" />
            <p className="text-[13.5px] leading-relaxed text-muted">
              <strong className="font-semibold text-ink">Você já está usando o app instalado.</strong> Os instaladores para baixar em outros dispositivos (Windows, Linux e Android) ficam disponíveis na versão web do VYTRON — eles não são incluídos dentro do aplicativo instalado para não duplicar o próprio instalador. A versão Web/PWA continua acessível pelo navegador.
            </p>
          </Reveal>
        )}

        <div className="mt-10 grid gap-4 lg:grid-cols-2">
          {/* Windows */}
          <Reveal as="article" id="windows" className={`card flex flex-col p-6 sm:p-7 ${detected === 'windows' ? 'border-lime/40' : ''}`}>
            <div className="flex items-start justify-between gap-3">
              <span className="flex size-12 items-center justify-center rounded-xl border border-lime/20 bg-lime/10 text-lime"><Monitor size={22} /></span>
              {detected === 'windows' ? <span className="chip chip-lime">Seu dispositivo</span> : <span className="chip">Desktop</span>}
            </div>
            <h3 className="mt-5 font-display text-[34px] font-extrabold uppercase leading-none tracking-wide">Windows</h3>
            <p className="mt-3 flex-1 text-[14px] leading-relaxed text-muted">
              Instalador NSIS com janela própria, ícone personalizado, atalhos na área de trabalho e no menu Iniciar. Funciona offline depois de instalado.
            </p>
            <ul className="mt-5 space-y-2 text-[13px] text-muted">
              <li className="flex gap-2"><Check size={15} className="mt-0.5 shrink-0 text-lime" /> Windows 10 ou 11, 64 bits</li>
              <li className="flex gap-2"><Check size={15} className="mt-0.5 shrink-0 text-lime" /> Cerca de 300 MB livres em disco</li>
              <li className="flex gap-2"><Check size={15} className="mt-0.5 shrink-0 text-lime" /> Não requer Node.js nem navegador</li>
            </ul>
            {win ? (
              <>
                <a href={win.href} download className="btn btn-primary btn-lg mt-6 w-full">
                  <DownloadIcon size={18} /> Baixar instalador · {win.sizeLabel}
                </a>
                <p className="mono-label mt-3 break-all text-[9px] text-muted">Arquivo: {win.file}</p>
              </>
            ) : bundled ? (
              <p className="mt-6 rounded-xl border border-line bg-bg px-4 py-3 text-[13px] leading-relaxed text-muted">
                Disponível pela versão web do VYTRON. Você já está com o aplicativo instalado.
              </p>
            ) : (
              <p className="mt-6 rounded-xl border border-warn/30 bg-warn/10 px-4 py-3 text-[13px] text-warn">
                O instalador Windows ainda não foi gerado neste build. Rode <code className="font-mono">npm run desktop:dist</code> e depois <code className="font-mono">node scripts/sync-downloads.mjs</code>.
              </p>
            )}
          </Reveal>

          {/* Linux */}
          <Reveal as="article" id="linux" delay={90} className={`card flex flex-col p-6 sm:p-7 ${detected === 'linux' ? 'border-lime/40' : ''}`}>
            <div className="flex items-start justify-between gap-3">
              <span className="flex size-12 items-center justify-center rounded-xl border border-lime/20 bg-lime/10 text-lime"><Terminal size={22} /></span>
              {detected === 'linux' ? <span className="chip chip-lime">Seu dispositivo</span> : <span className="chip">Desktop</span>}
            </div>
            <h3 className="mt-5 font-display text-[34px] font-extrabold uppercase leading-none tracking-wide">Linux</h3>
            <p className="mt-3 flex-1 text-[14px] leading-relaxed text-muted">
              O mesmo aplicativo Electron empacotado para Linux x64. Use o AppImage com permissão de execução ou instale o pacote .deb em distribuições baseadas em Debian/Ubuntu.
            </p>
            {linux ? (
              <>
                <ul className="mt-5 space-y-2 text-[13px] text-muted">
                  <li className="flex gap-2"><Check size={15} className="mt-0.5 shrink-0 text-lime" /> AppImage: <code className="font-mono text-[12px] text-ink/85">chmod +x arquivo.AppImage</code> e execute</li>
                  <li className="flex gap-2"><Check size={15} className="mt-0.5 shrink-0 text-lime" /> .deb: <code className="font-mono text-[12px] text-ink/85">sudo apt install ./arquivo.deb</code></li>
                </ul>
                <div className="mt-6 flex flex-col gap-2.5 sm:flex-row">
                  {linuxAppImage && (
                    <a href={linuxAppImage.href} download className="btn btn-primary btn-lg flex-1">
                      <DownloadIcon size={18} /> AppImage · {linuxAppImage.sizeLabel}
                    </a>
                  )}
                  {linuxDeb && (
                    <a href={linuxDeb.href} download className={`btn btn-lg flex-1 ${linuxAppImage ? 'btn-dark' : 'btn-primary'}`}>
                      <DownloadIcon size={18} /> .deb · {linuxDeb.sizeLabel}
                    </a>
                  )}
                </div>
              </>
            ) : bundled ? (
              <p className="mt-6 rounded-xl border border-line bg-bg px-4 py-3 text-[13px] leading-relaxed text-muted">
                Disponível pela versão web do VYTRON (AppImage e .deb gerados em Linux/CI).
              </p>
            ) : (
              <>
                <p className="mt-5 rounded-xl border border-line bg-bg px-4 py-3 text-[13px] leading-relaxed text-muted">
                  O pacote Linux não está incluído neste build (ele é gerado em Linux/CI). Você pode gerá-lo em segundos a partir do código-fonte:
                </p>
                <CodeBlock code={'npm install\nnpm run build\nnpm --prefix apps/desktop run dist:linux'} />
                {source && (
                  <a href={source.href} download className="btn btn-dark mt-4 w-full">
                    <Package size={16} className="text-lime" /> Baixar código-fonte · {source.sizeLabel}
                  </a>
                )}
              </>
            )}
          </Reveal>

          {/* Android */}
          <Reveal as="article" id="android" delay={120} className={`card flex flex-col p-6 sm:p-7 ${detected === 'android' ? 'border-lime/40' : ''}`}>
            <div className="flex items-start justify-between gap-3">
              <span className="flex size-12 items-center justify-center rounded-xl border border-lime/20 bg-lime/10 text-lime"><Smartphone size={22} /></span>
              {detected === 'android' ? <span className="chip chip-lime">Seu dispositivo</span> : <span className="chip">Celular</span>}
            </div>
            <h3 className="mt-5 font-display text-[34px] font-extrabold uppercase leading-none tracking-wide">Android</h3>
            <p className="mt-3 flex-1 text-[14px] leading-relaxed text-muted">
              Instale o APK (projeto Capacitor) ou use o VYTRON como aplicativo direto do navegador, com ícone na tela inicial, tela cheia e funcionamento offline.
            </p>
            {android ? (
              <a href={android.href} download className="btn btn-primary btn-lg mt-6 w-full">
                <DownloadIcon size={18} /> Baixar APK · {android.sizeLabel}
              </a>
            ) : bundled ? (
              <p className="mt-6 rounded-xl border border-line bg-bg px-4 py-3 text-[13px] leading-relaxed text-muted">
                O APK (projeto Capacitor) fica disponível pela versão web do VYTRON, ou use o app como PWA em qualquer navegador Android.
              </p>
            ) : (
              <>
                <p className="mt-5 rounded-xl border border-line bg-bg px-4 py-3 text-[13px] leading-relaxed text-muted">
                  O APK não foi compilado neste ambiente (requer JDK 21 + Android SDK). Instale como PWA agora mesmo ou gere o APK pelo código-fonte:
                </p>
                <CodeBlock code={'npm install\nnpm run android:sync\n# abra apps/android/android no Android Studio e gere o APK'} />
              </>
            )}
            <div className="mt-5 flex items-center justify-between gap-3 border-t border-line pt-4">
              <span className="mono-label text-[9px] text-muted">Alternativa sem loja de aplicativos</span>
              {bundled ? (
                <span className="mono-label text-[9px] text-muted">Use pelo navegador</span>
              ) : (
                <a href="#web" className="link-arrow">Instalar como app <ChevronRight size={14} /></a>
              )}
            </div>
          </Reveal>

          {/* Web / PWA */}
          <Reveal as="article" id="web" delay={180} className="card card-lime flex flex-col p-6 sm:p-7">
            <div className="flex items-start justify-between gap-3">
              <span className="flex size-12 items-center justify-center rounded-xl border border-lime/20 bg-lime/10 text-lime"><Globe size={22} /></span>
              <span className="chip chip-soft">Sem instalação obrigatória</span>
            </div>
            <h3 className="mt-5 font-display text-[34px] font-extrabold uppercase leading-none tracking-wide">Web · PWA</h3>
            <p className="mt-3 flex-1 text-[14px] leading-relaxed text-muted">
              O VYTRON é um app instalável (PWA): abre em qualquer navegador moderno, guarda os arquivos em cache para funcionar offline e pode ganhar um ícone próprio no computador ou na tela inicial do celular.
            </p>
            <ul className="mt-5 space-y-2 text-[13px] text-muted">
              <li className="flex gap-2"><Check size={15} className="mt-0.5 shrink-0 text-lime" /> Chrome, Edge, Firefox, Safari e Opera recentes</li>
              <li className="flex gap-2"><Check size={15} className="mt-0.5 shrink-0 text-lime" /> Funciona em Windows, Linux, macOS, Android e iOS</li>
              <li className="flex gap-2"><Check size={15} className="mt-0.5 shrink-0 text-lime" /> Service worker com cache offline (exceto downloads)</li>
            </ul>
            <div className="mt-6">
              {bundled || standalone ? (
                <p className="flex items-center gap-2 rounded-xl border border-lime/30 bg-lime/10 px-4 py-3 text-[13.5px] font-medium text-lime">
                  <Check size={16} /> Você já está usando o VYTRON como aplicativo instalado.
                </p>
              ) : (
                <button type="button" onClick={handleInstall} className="btn btn-primary btn-lg w-full">
                  <DownloadIcon size={18} /> {installAvailable ? 'Instalar aplicativo' : 'Como instalar como aplicativo'}
                </button>
              )}
              {installMessage && (
                <p className="mt-3 rounded-xl border border-line bg-bg px-4 py-3 text-[13px] leading-relaxed text-muted" role="status">{installMessage}</p>
              )}
              {!bundled && !installAvailable && !standalone && !installMessage && (
                <p className="mt-3 text-[12.5px] leading-relaxed text-muted">
                  No computador, clique no ícone de instalação na barra de endereços do navegador (Chrome/Edge). No Android, abra o menu <span className="text-ink">⋮</span> e escolha <span className="text-ink">“Instalar aplicativo”</span> ou <span className="text-ink">“Adicionar à tela inicial”</span>. No iPhone/iPad (Safari), toque em <span className="text-ink">Compartilhar → Adicionar à Tela de Início</span>.
                </p>
              )}
            </div>
          </Reveal>
        </div>
      </section>

      {/* Verificação + código-fonte (oculto no app instalado, onde downloads/ não é empacotado) */}
      {!bundled && (
      <section className="border-y border-line bg-surface">
        <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-14 md:px-6 md:py-20 lg:grid-cols-[1.05fr_0.95fr]">
          <Reveal>
            <div className="eyebrow mb-4">Integridade</div>
            <h2 className="display-lg">
              Confira antes
              <br />
              de instalar.
            </h2>
            <p className="mt-4 max-w-lg text-[14px] leading-relaxed text-muted">
              Cada arquivo publicado aqui tem o hash SHA-256 calculado no momento em que foi copiado para o site. No Windows, compare com <code className="font-mono text-[12px] text-ink/85">Get-FileHash .\VYTRON-Setup-{APP_VERSION}.exe -Algorithm SHA256</code>; no Linux, use <code className="font-mono text-[12px] text-ink/85">sha256sum</code>.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              {DOWNLOAD_ARTIFACTS.map((a) => (
                <span key={a.id} className="chip"><Check size={12} className="text-lime" /> {a.file} · {a.sizeLabel}</span>
              ))}
            </div>
          </Reveal>

          <Reveal delay={100} className="space-y-3">
            {DOWNLOAD_ARTIFACTS.map((a) => (
              <details key={a.id} className="card group p-4 open:pb-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3">
                  <span className="min-w-0">
                    <span className="block truncate text-[14px] font-semibold">{a.file}</span>
                    <span className="mono-label text-[9px] text-muted">{a.sizeLabel} · SHA-256</span>
                  </span>
                  <ChevronRight size={16} className="shrink-0 text-muted transition group-open:rotate-90" />
                </summary>
                <div className="mt-3 flex items-start gap-2 rounded-lg border border-line bg-bg px-3 py-2.5">
                  <code className="min-w-0 flex-1 break-all font-mono text-[11px] leading-relaxed text-lime">{a.sha256}</code>
                  <CopyButton value={a.sha256} label={`Copiar SHA-256 de ${a.file}`} />
                </div>
              </details>
            ))}
            <p className="text-[12px] leading-relaxed text-muted">
              O hash muda a cada nova compilação. Se o arquivo baixado não corresponder ao hash exibido aqui, não execute o instalador e baixe novamente.
            </p>
          </Reveal>
        </div>
      </section>
      )}

      {/* Perguntas rápidas + CTA */}
      <section className="section-pad mx-auto w-full max-w-6xl px-4 md:px-6">
        <div className="grid gap-10 lg:grid-cols-[0.95fr_1.05fr] lg:items-start">
          <Reveal>
            <div className="eyebrow mb-4">Antes de baixar</div>
            <h2 className="display-lg">
              Dúvidas rápidas
              <br />
              sobre o download.
            </h2>
            <p className="mt-4 max-w-md text-[14px] leading-relaxed text-muted">
              O VYTRON funciona sem cadastro pago e sem assinatura obrigatória. O plano Free é gratuito para sempre; o Premium é opcional e contratado dentro do app.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/cadastro" className="btn btn-primary">Criar conta gratuita <ArrowRight size={16} /></Link>
              <Link to="/planos" className="btn btn-ghost">Ver planos</Link>
            </div>
          </Reveal>

          <Reveal delay={100} className="space-y-3">
            {[
              { q: 'Onde ficam meus dados?', a: 'Neste modo de distribuição, os dados ficam no armazenamento local do seu dispositivo (navegador, Electron ou WebView do Android). Você pode exportar tudo em JSON nas configurações do app.' },
              { q: 'Preciso de internet para treinar?', a: 'Não. Depois de aberto uma vez no navegador (ou instalado), o app funciona offline. O login com Google e a sincronização com a nuvem, quando configurados, usam a internet.' },
              { q: 'O aplicativo é gratuito?', a: 'Sim. O download e o plano Free são gratuitos. O Premium é uma assinatura opcional para desbloquear biblioteca completa, estatísticas avançadas e recursos extras.' },
              { q: 'Como atualizo o app?', a: 'No Windows e no Linux, baixe o instalador mais recente desta página e instale por cima — seus dados locais são preservados. Na web/PWA, o service worker baixa a nova versão automaticamente.' },
            ].map((item) => (
              <details key={item.q} className="card group p-5">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-[15px] font-semibold">
                  {item.q}
                  <ChevronRight size={16} className="shrink-0 text-lime transition group-open:rotate-90" />
                </summary>
                <p className="mt-3 text-[13.5px] leading-relaxed text-muted">{item.a}</p>
              </details>
            ))}
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 pt-2 text-[12.5px] text-muted">
              <span className="flex items-center gap-2"><WifiOff size={14} className="text-lime" /> Funciona offline</span>
              <span className="flex items-center gap-2"><ShieldCheck size={14} className="text-lime" /> Exportação LGPD</span>
              <Link to="/ajuda" className="link-arrow">Central de ajuda <ArrowRight size={14} /></Link>
            </div>
          </Reveal>
        </div>
      </section>
    </div>
  );
}
