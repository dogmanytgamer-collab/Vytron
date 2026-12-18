import { useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity, ArrowRight, ArrowUpRight, BarChart3, CalendarCheck, Check, Clock, Crown, Download, Dumbbell, Flame, Globe, HeartPulse, History, Home, Monitor, ShieldCheck, Smartphone, Target, Terminal, Timer, Trophy, WifiOff, Zap,
} from 'lucide-react';
import { AreaChart, BarChart, Ring } from '../components/ui';
import { ParallaxImage, Reveal, useSceneProgress } from '../components/motion';
import { detectClientOS, isBundledApp, type ClientOS } from '../lib/pwa';
import { DOWNLOAD_ARTIFACTS } from '../lib/downloads.generated';
import { FREE_CUSTOM_LIMIT, FREE_TEMPLATE_LIMIT, PREMIUM_MONTHLY, PREMIUM_YEARLY } from '@vytrons/core';

const TICKER = ['Musculação', 'Cardio', 'Treino em casa', 'Disciplina', 'Estatísticas', 'Metas semanais', 'Desafios', 'Histórico', 'Bem-estar', 'Windows', 'Linux', 'Android', 'Web'];

const METHOD = [
  {
    icon: Dumbbell,
    title: 'Organização dos exercícios',
    text: 'Rotinas de musculação, cardio e treino em casa estruturadas do aquecimento à última série, com séries, repetições, carga e descanso.',
    span: 'md:col-span-4',
    visual: 'ledger' as const,
  },
  {
    icon: BarChart3,
    title: 'Acompanhamento de desempenho',
    text: 'Cargas, repetições, distâncias e tempo de atividade registrados a cada sessão.',
    span: 'md:col-span-2',
    visual: 'spark' as const,
  },
  {
    icon: Flame,
    title: 'Disciplina que respeita o descanso',
    text: 'Sequências de dias ativos que não penalizam os dias de descanso programados.',
    span: 'md:col-span-2',
    visual: 'week' as const,
  },
  {
    icon: Target,
    title: 'Metas e objetivos',
    text: 'Metas semanais de treino e cardio, rotinas criadas e meta de peso corporal.',
    span: 'md:col-span-2',
    visual: 'goals' as const,
  },
  {
    icon: History,
    title: 'Histórico e evolução',
    text: 'Todas as sessões salvas com detalhes de séries, cargas e duração — e gráficos de evolução ao longo do tempo.',
    span: 'md:col-span-2',
    visual: 'ring' as const,
  },
];

const MODALITIES = [
  {
    key: 'musculacao',
    icon: Dumbbell,
    title: 'Musculação',
    tag: 'Força e hipertrofia',
    image: './images/strength.webp',
    alt: 'Atleta executando rosca direta com barra em uma academia',
    text: 'Peito, costas, ombros, bíceps, tríceps, antebraços, abdômen, pernas, glúteos e panturrilhas com instruções e dicas de execução.',
    bullets: ['Séries, repetições, carga e descanso por exercício', 'Evolução de cargas por exercício', 'Modelos para iniciantes, intermediários e avançados'],
    cta: 'Montar minha rotina de força',
  },
  {
    key: 'cardio',
    icon: HeartPulse,
    title: 'Cardio',
    tag: 'Fôlego e resistência',
    image: './images/cardio.webp',
    alt: 'Corredores em silhueta treinando ao ar livre',
    text: 'Corrida, caminhada, ciclismo, esteira, bicicleta ergométrica, elíptico e pular corda com duração, distância, ritmo e calorias.',
    bullets: ['Ritmo médio e velocidade calculados', 'Calorias estimadas por atividade', 'Desafios de consistência'],
    cta: 'Começar a registrar cardio',
  },
  {
    key: 'casa',
    icon: Home,
    title: 'Em casa',
    tag: 'Sem equipamentos',
    image: './images/home.webp',
    alt: 'Pessoa fazendo flexão de braço em casa com halteres ao lado',
    text: 'Flexões, agachamentos, abdominais, pranchas, polichinelos, afundos e mobilidade — rotinas completas sem depender de academia.',
    bullets: ['Rotinas de 10 a 40 minutos', 'Nível iniciante ao avançado', 'Feito para fazer onde você estiver'],
    cta: 'Treinar em casa hoje',
  },
];

const CAL_DAYS = Array.from({ length: 28 }, (_, i) => (i % 7 === 2 || i % 7 === 5 ? 'rest' : [1, 3, 4, 8, 10, 11, 15, 17, 18, 22, 24, 25].includes(i) ? 'done' : 'idle'));

const OS_LABEL: Record<ClientOS, string> = {
  windows: 'Windows',
  linux: 'Linux',
  android: 'Android',
  web: 'navegador',
};

const PLATFORMS: { id: 'windows' | 'linux' | 'android' | 'web'; icon: typeof Monitor; name: string; tag: string; text: string }[] = [
  { id: 'windows', icon: Monitor, name: 'Windows', tag: 'Instalador .exe', text: 'Aplicativo desktop com janela própria, ícone personalizado, atalhos e funcionamento offline.' },
  { id: 'linux', icon: Terminal, name: 'Linux', tag: 'AppImage · .deb', text: 'Pacote x64 para Ubuntu, Fedora, Mint e derivados — execução direta ou instalação pelo pacote Debian.' },
  { id: 'android', icon: Smartphone, name: 'Android', tag: 'APK · PWA', text: 'Aplicativo instalável com navegação inferior, cronômetros e acesso rápido às ferramentas de treino.' },
  { id: 'web', icon: Globe, name: 'Web / PWA', tag: 'Navegador', text: 'Abra em qualquer navegador moderno e instale como app na tela inicial, com cache offline.' },
];

function hasArtifact(id: string): boolean {
  return DOWNLOAD_ARTIFACTS.some((a) => a.id === id || (id === 'linux' && a.id.startsWith('linux')));
}

function brl(v: number) {
  return `R$ ${v.toFixed(2).replace('.', ',')}`;
}

/* ------------------------------------------------------------------ */
/* Painel de prévia (dados de exemplo)                                 */
/* ------------------------------------------------------------------ */

function HeroPanel() {
  return (
    <div className="hero-panel relative hidden justify-self-end lg:block" aria-label="Exemplo ilustrativo do painel do VYTRON">
      <div className="corner-ticks card w-[292px] bg-bg p-2.5 shadow-[0_40px_90px_-30px_rgba(0,0,0,0.9)]">
        <div className="flex items-center justify-between px-2 py-1.5">
          <span className="mono-label text-[9px] text-muted">Painel VYTRON · exemplo</span>
          <span className="flex gap-1.5" aria-hidden="true">
            <span className="size-1.5 rounded-[2px] bg-line-strong" />
            <span className="size-1.5 rounded-[2px] bg-line-strong" />
            <span className="size-1.5 rounded-[2px] bg-lime" />
          </span>
        </div>
        <div className="rounded-2xl border border-line bg-surface p-3.5">
          <div className="flex items-center gap-3.5">
            <Ring value={72} size={66} stroke={7} sublabel="da meta" />
            <div className="min-w-0 flex-1">
              <div className="mono-label text-[8.5px] text-muted">Sessão de hoje</div>
              <div className="mt-1 font-display text-[21px] font-extrabold uppercase leading-none tracking-wide">Força total · A</div>
              <div className="mt-1.5 text-[11.5px] text-muted">6 exercícios · 48 min</div>
            </div>
          </div>
          <div className="mt-3.5 flex items-center justify-between gap-2 rounded-xl border border-lime/30 bg-lime/[0.07] px-3 py-2.5">
            <span className="flex items-center gap-2 text-[12.5px] font-semibold text-ink"><Clock size={13} className="text-lime" /> 48 min · intermediário</span>
            <span className="chip chip-lime">Iniciar</span>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2">
            {[
              { l: 'Treinos', v: '3/4' },
              { l: 'Tempo', v: '2h40' },
              { l: 'Sequência', v: '12' },
            ].map((s) => (
              <div key={s.l} className="rounded-xl border border-line bg-card px-2.5 py-2">
                <div className="mono-label text-[8px] text-muted">{s.l}</div>
                <div className="num mt-1 text-[16px] font-bold leading-none">{s.v}</div>
              </div>
            ))}
          </div>
          <div className="mt-3 rounded-xl border border-line bg-card p-3">
            <div className="mb-1.5 flex items-center justify-between">
              <span className="mono-label text-[8.5px] text-muted">Minutos · semana</span>
              <span className="mono-label text-[8.5px] text-lime">Meta 4×</span>
            </div>
            <BarChart
              data={[
                { label: 'S', value: 0 },
                { label: 'T', value: 48 },
                { label: 'Q', value: 0 },
                { label: 'Q', value: 35 },
                { label: 'S', value: 52 },
                { label: 'S', value: 0 },
                { label: 'D', value: 0 },
              ]}
              height={64}
            />
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Seção: Método                                                       */
/* ------------------------------------------------------------------ */

function MethodVisual({ visual }: { visual: (typeof METHOD)[number]['visual'] }) {
  if (visual === 'ledger') {
    return (
      <div className="mt-5 overflow-hidden rounded-xl border border-line bg-bg">
        {[
          { n: 'Supino reto', s: '4 × 10', kg: '40 kg' },
          { n: 'Remada curvada', s: '4 × 10', kg: '35 kg' },
          { n: 'Agachamento livre', s: '4 × 8', kg: '50 kg' },
          { n: 'Desenvolvimento', s: '3 × 12', kg: '14 kg' },
        ].map((row, i) => (
          <div key={row.n} className={`flex items-center gap-3 px-3.5 py-3 ${i > 0 ? 'border-t border-line' : ''}`}>
            <span className="flex size-5 shrink-0 items-center justify-center rounded-[5px] border border-line-strong text-[10px] font-semibold text-muted">{i + 1}</span>
            <span className="flex-1 truncate text-[13px] font-medium">{row.n}</span>
            <span className="num text-[11.5px] text-muted">{row.s}</span>
            <span className="num w-14 text-right text-[11.5px] font-semibold text-lime">{row.kg}</span>
          </div>
        ))}
        <div className="flex items-center justify-between border-t border-line bg-surface px-3.5 py-2.5">
          <span className="mono-label text-[9px] text-muted">Exemplo de rotina montada no editor</span>
          <ArrowRight size={14} className="text-lime" />
        </div>
      </div>
    );
  }
  if (visual === 'spark') {
    return (
      <div className="mt-4 rounded-xl border border-line bg-bg p-3">
        <AreaChart values={[28, 32, 30, 36, 34, 40, 43, 47]} height={72} showDots />
        <div className="mono-label mt-1 text-[8.5px] text-muted">Exemplo · carga semanal</div>
      </div>
    );
  }
  if (visual === 'week') {
    return (
      <div className="mt-4">
        <div className="flex gap-1.5" aria-hidden="true">
          {['S', 'T', 'Q', 'Q', 'S', 'S', 'D'].map((d, i) => (
            <div key={i} className="flex-1 text-center">
              <div className={`flex h-10 items-center justify-center rounded-lg border font-mono text-[10px] font-bold ${i === 5 ? 'border-lime bg-lime text-[#0a1002]' : i === 0 || i === 3 ? 'border-lime/30 bg-lime/10 text-lime' : i === 6 ? 'border-line bg-surface text-muted' : 'border-line text-muted/50'}`}>
                {i === 0 || i === 3 || i === 5 ? <Check size={13} /> : i === 6 ? <span className="text-[9px]">OFF</span> : '·'}
              </div>
              <div className="mono-label mt-1 text-[8px] text-muted">{d}</div>
            </div>
          ))}
        </div>
        <div className="mono-label mt-3 text-[8.5px] text-muted">Exemplo · semana com descanso programado</div>
      </div>
    );
  }
  if (visual === 'goals') {
    return (
      <div className="mt-4 space-y-3 rounded-xl border border-line bg-bg p-3.5">
        {[
          { l: 'Treinar 4× por semana', v: '3/4', p: 75 },
          { l: 'Cardio 2× por semana', v: '2/2', p: 100 },
        ].map((g) => (
          <div key={g.l}>
            <div className="mb-1.5 flex justify-between text-[11.5px]">
              <span className="text-ink">{g.l}</span>
              <span className="num font-semibold text-lime">{g.v}</span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-line">
              <div className="h-full rounded-full bg-lime" style={{ width: `${g.p}%` }} />
            </div>
          </div>
        ))}
        <div className="mono-label text-[8.5px] text-muted">Exemplo · metas da semana</div>
      </div>
    );
  }
  return (
    <div className="mt-4 flex items-center gap-4 rounded-xl border border-line bg-bg p-3.5">
      <Ring value={80} size={64} stroke={7} sublabel="mês" />
      <div className="space-y-1 text-[12px] text-muted">
        <div className="flex items-center gap-2"><span className="size-1.5 bg-lime" /> Frequência semanal</div>
        <div className="flex items-center gap-2"><span className="size-1.5 bg-lime/50" /> Volume por exercício</div>
        <div className="flex items-center gap-2"><span className="size-1.5 bg-line-strong" /> Medidas corporais</div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Landing                                                             */
/* ------------------------------------------------------------------ */

export default function Landing() {
  const heroRef = useRef<HTMLElement>(null);
  useSceneProgress(heroRef);
  const detected = detectClientOS();
  const bundled = isBundledApp();
  const primaryPlatform = detected === 'web' ? 'web' : detected;
  const hasWindows = hasArtifact('windows');
  const hasLinux = hasArtifact('linux');
  const hasAndroid = hasArtifact('android');

  return (
    <div>
      {/* ---------------------------------------------------------- */}
      {/* HERO — fotografia real + cena dirigida pelo scroll          */}
      {/* ---------------------------------------------------------- */}
      <section ref={heroRef} className="hero-scene relative isolate overflow-hidden border-b border-line bg-bg" aria-labelledby="hero-title">
        <div className="absolute inset-0 -z-10" aria-hidden="true">
          <img
            src="./images/hero-deadlift.webp"
            alt=""
            className="hero-bg h-full w-full object-cover object-[64%_42%] md:object-[60%_38%]"
            loading="eager"
            decoding="async"
            fetchPriority="high"
            draggable={false}
          />
          <div className="absolute inset-0 bg-[linear-gradient(90deg,#070908_0%,rgba(7,9,8,0.95)_24%,rgba(7,9,8,0.6)_50%,rgba(7,9,8,0.12)_82%,rgba(7,9,8,0.45)_100%)] max-lg:bg-[linear-gradient(180deg,rgba(7,9,8,0.82)_0%,rgba(7,9,8,0.6)_45%,rgba(7,9,8,0.92)_100%)]" />
          <div className="absolute inset-0 bg-[linear-gradient(180deg,rgba(7,9,8,0.5)_0%,rgba(7,9,8,0)_20%,rgba(7,9,8,0)_70%,#070908_100%)]" />
          <div className="grain absolute inset-0" />
        </div>

        <div className="mx-auto flex min-h-[calc(100svh-4rem)] w-full max-w-6xl flex-col px-4 pb-6 pt-12 md:px-6 md:pb-8 md:pt-20">
          <div className="grid flex-1 items-center gap-10 lg:grid-cols-[minmax(0,1fr)_auto]">
            <div className="hero-copy max-w-2xl">
              <div className="anim-in eyebrow mb-5">Treino · Disciplina · Dados</div>
              <h1 id="hero-title" className="display-hero anim-in text-ink [animation-delay:60ms] [text-shadow:0_2px_30px_rgba(0,0,0,0.45)]">
                Sua disciplina
                <br />
                define sua
                <br />
                <span className="text-lime">evolução.</span>
              </h1>
              <p className="anim-in mt-6 max-w-lg text-[16px] leading-relaxed text-ink/75 [animation-delay:120ms] md:text-[17px]">
                Organize seus treinos, acompanhe seu desempenho e construa uma rotina consistente. O VYTRON reúne treino, histórico, disciplina e ferramentas de cálculo em um só painel — no navegador, no Windows, no Linux e no Android.
              </p>
              <div className="anim-in mt-8 flex flex-col gap-3 [animation-delay:180ms] sm:flex-row">
                <Link to="/cadastro" className="btn btn-primary btn-lg px-7">
                  Começar gratuitamente <ArrowRight size={18} />
                </Link>
                {bundled ? (
                  <span className="btn btn-dark btn-lg cursor-default px-7">
                    <Download size={17} className="text-lime" /> Aplicativo instalado
                  </span>
                ) : (
                  <Link to="/baixar" className="btn btn-dark btn-lg px-7">
                    <Download size={17} className="text-lime" /> Baixar para {OS_LABEL[detected]}
                  </Link>
                )}
              </div>
              <p className="mono-label anim-in mt-4 text-[10px] text-muted [animation-delay:240ms]">
                Grátis para começar · Sem cartão de crédito · Funciona offline
              </p>

              <dl className="anim-in mt-9 grid max-w-xl grid-cols-2 gap-px overflow-hidden rounded-xl border border-ink/10 bg-ink/10 [animation-delay:300ms] sm:grid-cols-4">
                {[
                  { k: 'Modelos de treino', v: '40' },
                  { k: 'Exercícios', v: '67' },
                  { k: 'Modalidades', v: '3' },
                  { k: 'Plataformas', v: '4' },
                ].map((s) => (
                  <div key={s.k} className="bg-bg/90 px-3.5 py-3.5">
                    <dt className="mono-label text-[9px] text-muted">{s.k}</dt>
                    <dd className="num mt-1.5 text-[24px] font-bold leading-none text-ink">{s.v}</dd>
                  </div>
                ))}
              </dl>
            </div>

            <HeroPanel />
          </div>

          <div className="mt-10 flex flex-wrap items-end justify-between gap-4 border-t border-ink/10 pt-5 md:mt-12">
            <span className="scroll-cue mono-label text-[9.5px] text-muted">
              <span className="scroll-cue-line" aria-hidden="true" />
              Role para ver o sistema por dentro
            </span>
            <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] text-muted">
              <span className="flex items-center gap-2"><ShieldCheck size={14} className="text-lime" /> Dados no seu dispositivo</span>
              <span className="flex items-center gap-2"><WifiOff size={14} className="text-lime" /> Funciona offline</span>
              <span className="hidden items-center gap-2 sm:flex"><Crown size={14} className="text-lime" /> Premium opcional</span>
            </div>
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------- */}
      {/* TICKER                                                     */}
      {/* ---------------------------------------------------------- */}
      <div className="marquee border-b border-line bg-surface py-3.5" aria-hidden="true">
        <div className="marquee-track">
          {[0, 1].map((dup) => (
            <div key={dup} className="flex shrink-0 items-center">
              {TICKER.map((t) => (
                <span key={`${dup}-${t}`} className="flex items-center gap-5 px-5 font-display text-[19px] font-bold uppercase tracking-[0.08em] text-muted">
                  {t}
                  <span className="size-1.5 rotate-45 bg-lime" />
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>

      {/* ---------------------------------------------------------- */}
      {/* MÉTODO — faixa fotográfica + bento                         */}
      {/* ---------------------------------------------------------- */}
      <section className="section-pad mx-auto w-full max-w-6xl px-4 md:px-6">
        <div className="grid gap-6 lg:grid-cols-[1.1fr_0.9fr] lg:items-end">
          <Reveal>
            <div className="eyebrow mb-4">O que o VYTRON faz</div>
            <h2 className="display-xl">
              Menos planilha.
              <br />
              <span className="text-lime">Mais sistema.</span>
            </h2>
          </Reveal>
          <Reveal delay={120} className="max-w-md lg:justify-self-end">
            <p className="text-pretty text-[15px] leading-relaxed text-muted">
              Cada parte do app existe para responder a uma pergunta prática: o que treinar hoje, o que já evoluiu e o que falta para manter a constância. Os visuais abaixo usam dados de exemplo.
            </p>
            <Link to="/funcionalidades" className="link-arrow mt-4">
              Ver todas as funcionalidades <ArrowRight size={15} />
            </Link>
          </Reveal>
        </div>

        {/* Faixa editorial de fotos */}
        <div className="mt-10 grid grid-cols-2 gap-3 md:mt-14 md:grid-cols-12 md:gap-4">
          <Reveal variant="clip" className="photo photo-tone photo-zoom group relative col-span-2 h-[300px] overflow-hidden rounded-2xl border border-line sm:h-[400px] md:col-span-5 md:h-[480px]">
            <img src="./images/training.webp" alt="Mulher executando remada unilateral com halter na academia" className="reveal-media absolute inset-0 h-full w-full object-cover" loading="lazy" decoding="async" />
            <div className="absolute inset-x-0 bottom-0 z-[2] bg-[linear-gradient(180deg,transparent,rgba(7,9,8,0.92))] p-5 pt-16">
              <div className="mono-label text-[9px] text-lime">Técnica</div>
              <div className="mt-1 font-display text-[28px] font-extrabold uppercase leading-none tracking-wide">Cada série conta</div>
            </div>
          </Reveal>
          <Reveal variant="clip" delay={120} className="photo photo-tone photo-zoom group relative col-span-1 h-[220px] overflow-hidden rounded-2xl border border-line sm:h-[300px] md:col-span-4 md:mt-12 md:h-[430px]">
            <img src="./images/focus.webp" alt="Atleta fazendo supino com barra em fotografia preto e branco" className="reveal-media absolute inset-0 h-full w-full object-cover" loading="lazy" decoding="async" />
            <div className="absolute inset-x-0 bottom-0 z-[2] bg-[linear-gradient(180deg,transparent,rgba(7,9,8,0.92))] p-4 pt-14 sm:p-5 sm:pt-16">
              <div className="mono-label text-[9px] text-lime">Carga</div>
              <div className="mt-1 font-display text-[22px] font-extrabold uppercase leading-none tracking-wide sm:text-[26px]">Progresso visível</div>
            </div>
          </Reveal>
          <Reveal variant="clip" delay={220} className="photo photo-tone photo-zoom group relative col-span-1 h-[220px] overflow-hidden rounded-2xl border border-line sm:h-[300px] md:col-span-3 md:mt-24 md:h-[380px]">
            <img src="./images/class.webp" alt="Turma de treino funcional com os braços levantados" className="reveal-media absolute inset-0 h-full w-full object-cover" loading="lazy" decoding="async" />
            <div className="absolute inset-x-0 bottom-0 z-[2] bg-[linear-gradient(180deg,transparent,rgba(7,9,8,0.92))] p-4 pt-14 sm:p-5 sm:pt-16">
              <div className="mono-label text-[9px] text-lime">Constância</div>
              <div className="mt-1 font-display text-[22px] font-extrabold uppercase leading-none tracking-wide sm:text-[26px]">Rotina que fica</div>
            </div>
          </Reveal>
        </div>

        {/* Bento de recursos */}
        <div className="mt-10 grid gap-4 md:grid-cols-6 md:mt-12">
          {METHOD.map((b, i) => (
            <Reveal key={b.title} as="article" delay={i * 70} className={`card card-hover overflow-hidden p-5 sm:p-6 ${b.span} ${b.visual === 'ledger' ? 'md:row-span-2' : ''}`}>
              <div className="flex items-start justify-between gap-3">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-lime/20 bg-lime/10 text-lime">
                  <b.icon size={19} />
                </span>
                <span className="mono-label pt-1 text-[9px] text-muted/70">{b.visual === 'ledger' ? 'Rotina' : b.visual === 'spark' ? 'Carga' : b.visual === 'week' ? 'Constância' : b.visual === 'goals' ? 'Metas' : 'Progresso'}</span>
              </div>
              <h3 className="mt-4 font-display text-[23px] font-extrabold uppercase leading-none tracking-[0.03em]">{b.title}</h3>
              <p className="mt-2 text-[13.5px] leading-relaxed text-muted">{b.text}</p>
              <MethodVisual visual={b.visual} />
            </Reveal>
          ))}
        </div>
      </section>

      {/* ---------------------------------------------------------- */}
      {/* MODALIDADES — três blocos com fotografia real               */}
      {/* ---------------------------------------------------------- */}
      <section className="section-pad border-y border-line bg-surface">
        <div className="mx-auto w-full max-w-6xl px-4 md:px-6">
          <div className="mb-12 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <Reveal>
              <div className="eyebrow mb-4">Modalidades</div>
              <h2 className="display-xl">
                Três formas de treinar.
                <br />
                <span className="text-lime">Um só lugar.</span>
              </h2>
            </Reveal>
            <Reveal delay={100} className="shrink-0">
              <Link to="/cadastro" className="link-arrow">
                Criar conta e treinar <ArrowRight size={15} />
              </Link>
            </Reveal>
          </div>

          <div className="space-y-14 md:space-y-24">
            {MODALITIES.map((m, i) => {
              const flipped = i % 2 === 1;
              return (
                <article key={m.key} className="grid items-center gap-7 lg:grid-cols-12 lg:gap-12">
                  <Reveal variant={flipped ? 'right' : 'left'} className={`lg:col-span-7 ${flipped ? 'lg:order-2' : ''}`}>
                    <div className="photo photo-tone photo-shade group relative aspect-[4/3] overflow-hidden rounded-3xl border border-line sm:aspect-[16/10]">
                      <ParallaxImage src={m.image} alt={m.alt} strength={26} />
                      <div className="absolute left-4 top-4 z-[2] sm:left-5 sm:top-5">
                        <span className="chip chip-lime">{m.tag}</span>
                      </div>
                      <div className="absolute inset-x-0 bottom-0 z-[2] flex items-end justify-between gap-3 p-5 sm:p-6">
                        <div>
                          <div className="mono-label text-[9px] text-ink/70">Modalidade</div>
                          <div className="mt-1 font-display text-[38px] font-black uppercase leading-[0.85] tracking-wide text-ink sm:text-[52px]">{m.title}</div>
                        </div>
                        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl border border-ink/15 bg-bg/80 text-lime sm:size-12">
                          <m.icon size={22} strokeWidth={1.7} />
                        </span>
                      </div>
                    </div>
                  </Reveal>

                  <Reveal variant={flipped ? 'left' : 'right'} delay={120} className={`lg:col-span-5 ${flipped ? 'lg:order-1' : ''}`}>
                    <div className="mono-label text-[9.5px] text-lime">{m.tag}</div>
                    <h3 className="mt-2 font-display text-[44px] font-extrabold uppercase leading-[0.86] tracking-[0.01em] sm:text-[56px]">{m.title}</h3>
                    <p className="mt-4 max-w-lg text-pretty text-[15px] leading-relaxed text-muted">{m.text}</p>
                    <ul className="mt-6 space-y-3">
                      {m.bullets.map((b) => (
                        <li key={b} className="flex items-start gap-3 text-[14.5px]">
                          <span className="mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-md bg-lime/10 text-lime"><Check size={13} strokeWidth={2.6} /></span>
                          {b}
                        </li>
                      ))}
                    </ul>
                    <Link to="/cadastro" className="btn btn-dark mt-7">
                      {m.cta} <ArrowRight size={16} className="text-lime" />
                    </Link>
                  </Reveal>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------- */}
      {/* MANIFESTO — faixa cinematográfica                           */}
      {/* ---------------------------------------------------------- */}
      <section className="relative isolate overflow-hidden border-b border-line">
        <div className="photo photo-shade absolute inset-0 -z-10">
          <ParallaxImage src="./images/ropes.webp" alt="" strength={34} className="!h-[120%] !w-full object-cover opacity-55" loading="lazy" />
          <div className="absolute inset-0 z-[1] bg-[linear-gradient(90deg,#070908_0%,rgba(7,9,8,0.82)_38%,rgba(7,9,8,0.25)_100%)]" />
        </div>
        <div className="mx-auto flex min-h-[380px] w-full max-w-6xl flex-col justify-center px-4 py-16 md:min-h-[440px] md:px-6 md:py-20">
          <Reveal className="max-w-3xl">
            <div className="eyebrow mb-5">Discipline. Evolve. Dominate.</div>
            <p className="display-xl text-pretty">
              A evolução não acontece
              <br />
              em um único treino.
              <br />
              <span className="text-lime">Ela é construída.</span>
            </p>
            <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-muted">
              Consistência, disciplina e compromisso com seus objetivos — o VYTRON organiza cada parte da sua rotina para que você enxergue o progresso acontecendo.
            </p>
          </Reveal>
        </div>
      </section>

      {/* ---------------------------------------------------------- */}
      {/* DISCIPLINA                                                 */}
      {/* ---------------------------------------------------------- */}
      <section className="section-pad mx-auto grid w-full max-w-6xl gap-12 px-4 md:px-6 lg:grid-cols-[0.95fr_1.05fr] lg:items-center">
        <div>
          <Reveal>
            <div className="eyebrow mb-4">Sistema de disciplina</div>
            <h2 className="display-xl">
              Consistência que respeita
              <br />
              <span className="text-lime">o seu descanso.</span>
            </h2>
            <p className="mt-5 max-w-lg text-pretty text-[15px] leading-relaxed text-muted">
              Dias de descanso programados não são fracasso. O VYTRON calcula sua sequência de disciplina, pontua suas atividades e celebra cada meta alcançada — sem cobrar o que não faz parte da sua rotina.
            </p>
          </Reveal>
          <ul className="mt-8 space-y-5">
            {[
              { icon: CalendarCheck, t: 'Calendário de atividades', d: 'Treinos concluídos, cardio, descanso programado e dias sem atividade.' },
              { icon: Flame, t: 'Sequência de dias ativos', d: 'Sequência atual e melhor sequência, sem penalizar o descanso.' },
              { icon: Target, t: 'Metas semanais', d: 'Treinos, sessões de cardio e rotinas concluídas.' },
              { icon: Trophy, t: 'Conquistas e desafios', d: 'Desafios de 7, 15 e 30 dias com progresso real.' },
            ].map((item, i) => (
              <Reveal as="li" key={item.t} delay={i * 70} className="flex gap-3.5">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-lime/20 bg-lime/10 text-lime"><item.icon size={17} /></span>
                <div>
                  <div className="text-[15px] font-semibold">{item.t}</div>
                  <div className="mt-0.5 text-[13.5px] leading-relaxed text-muted">{item.d}</div>
                </div>
              </Reveal>
            ))}
          </ul>
        </div>

        <Reveal variant="scale" delay={100} className="relative pb-4">
          <div className="photo photo-tone photo-shade group relative aspect-[16/11] overflow-hidden rounded-3xl border border-line">
            <ParallaxImage src="./images/rest.webp" alt="Silhueta de uma pessoa em postura de alongamento ao pôr do sol" strength={24} />
            <div className="absolute left-5 top-5 z-[2]">
              <span className="chip chip-soft">Descanso programado</span>
            </div>
            <div className="absolute inset-x-0 bottom-0 z-[2] p-6 pb-20">
              <div className="mono-label text-[9px] text-ink/70">Recuperação</div>
              <div className="mt-1 font-display text-[26px] font-extrabold uppercase leading-none tracking-wide sm:text-[30px]">Descanso também é treino</div>
            </div>
          </div>

          <div className="corner-ticks card relative z-10 -mt-16 ml-auto mr-0 w-[min(100%,430px)] bg-bg p-5 sm:p-6">
            <div className="mb-5 flex items-center justify-between gap-3">
              <div>
                <div className="mono-label text-[9.5px] text-muted">Calendário de disciplina</div>
                <div className="mt-1 font-display text-[25px] font-extrabold uppercase leading-none tracking-wide">Mês em andamento</div>
              </div>
              <span className="chip">Exemplo</span>
            </div>
            <div className="grid grid-cols-7 gap-1.5 text-center">
              {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((d, i) => (
                <span key={i} className="mono-label pb-1 text-[9px] text-muted">{d}</span>
              ))}
              {CAL_DAYS.map((state, i) => (
                <span
                  key={i}
                  className={`num flex aspect-square items-center justify-center rounded-lg border text-[11.5px] font-semibold ${
                    state === 'done'
                      ? 'border-lime bg-lime text-[#0a1002]'
                      : state === 'rest'
                        ? 'border-line-strong bg-surface text-muted'
                        : 'border-line/70 bg-bg text-muted/60'
                  }`}
                >
                  {i + 1}
                </span>
              ))}
            </div>
            <div className="mt-4 grid grid-cols-3 gap-px overflow-hidden rounded-xl border border-line bg-line">
              {[
                { l: 'Sequência atual', v: '12 dias' },
                { l: 'Melhor sequência', v: '21 dias' },
                { l: 'Pontos', v: '340' },
              ].map((s) => (
                <div key={s.l} className="bg-bg px-3 py-2.5">
                  <div className="mono-label text-[8.5px] text-muted">{s.l}</div>
                  <div className="num mt-1.5 text-[16px] font-bold text-lime">{s.v}</div>
                </div>
              ))}
            </div>
            <div className="mt-3.5 flex flex-wrap gap-x-4 gap-y-2 text-[11.5px] text-muted">
              <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-[3px] bg-lime" /> Treino concluído</span>
              <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-[3px] border border-line-strong bg-surface" /> Descanso programado</span>
              <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-[3px] border border-line" /> Sem atividade</span>
            </div>
          </div>
        </Reveal>
      </section>

      {/* ---------------------------------------------------------- */}
      {/* ESTATÍSTICAS                                               */}
      {/* ---------------------------------------------------------- */}
      <section className="relative isolate overflow-hidden border-y border-line bg-surface">
        <div className="absolute inset-0 -z-10" aria-hidden="true">
          <img src="./images/gym.webp" alt="" className="h-full w-full object-cover opacity-20" loading="lazy" decoding="async" />
          <div className="absolute inset-0 bg-[linear-gradient(180deg,#0c100d_0%,rgba(12,16,13,0.78)_45%,#0c100d_100%)]" />
        </div>
        <div className="section-pad mx-auto w-full max-w-6xl px-4 md:px-6">
          <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <Reveal>
              <div className="eyebrow mb-4">Estatísticas</div>
              <h2 className="display-xl">
                Seus números,
                <br />
                <span className="text-lime">com clareza.</span>
              </h2>
            </Reveal>
            <Reveal delay={100} className="max-w-sm">
              <p className="text-pretty text-[14.5px] leading-relaxed text-muted">
                Frequência semanal, tempo de atividade, evolução de cargas e relatórios de desempenho — no plano Free e no Premium. Os gráficos abaixo são uma prévia com valores de exemplo.
              </p>
            </Reveal>
          </div>

          <div className="grid gap-4 md:grid-cols-3">
            <Reveal className="card p-5 sm:p-6">
              <div className="mono-label text-[9.5px] text-muted">Frequência semanal</div>
              <div className="mt-1.5 flex items-end justify-between gap-2">
                <div className="font-display text-[28px] font-extrabold uppercase leading-none tracking-wide">Evolução</div>
                <Activity size={18} className="text-lime" />
              </div>
              <div className="mt-6"><AreaChart values={[1, 2, 1, 3, 2, 4, 3, 4, 5]} height={120} showDots /></div>
              <div className="mono-label mt-3 text-[9px] text-muted">Semanas 1–9 · treinos concluídos</div>
            </Reveal>
            <Reveal delay={90} className="card p-5 sm:p-6">
              <div className="mono-label text-[9.5px] text-muted">Volume de treino</div>
              <div className="mt-1.5 flex items-end justify-between gap-2">
                <div className="font-display text-[28px] font-extrabold uppercase leading-none tracking-wide">Cargas</div>
                <BarChart3 size={18} className="text-lime" />
              </div>
              <div className="mt-6"><BarChart data={[2, 3, 2, 4, 3, 5, 4, 6].map((v, i) => ({ label: `S${i + 1}`, value: v }))} height={120} /></div>
              <div className="mono-label mt-3 text-[9px] text-muted">Semanas 1–8 · volume relativo</div>
            </Reveal>
            <Reveal delay={180} className="card card-lime flex flex-col p-5 sm:p-6">
              <div className="mono-label text-[9.5px] text-muted">Metas concluídas</div>
              <div className="mt-1.5 flex items-end justify-between gap-2">
                <div className="font-display text-[28px] font-extrabold uppercase leading-none tracking-wide">Disciplina</div>
                <Target size={18} className="text-lime" />
              </div>
              <div className="mt-6 flex flex-1 items-center justify-center gap-6">
                <Ring value={80} size={118} stroke={10} sublabel="da semana" />
                <div className="space-y-2.5 text-[12.5px]">
                  <div className="flex items-center gap-2"><span className="size-2.5 rounded-[3px] bg-lime" /> Treinos</div>
                  <div className="flex items-center gap-2"><span className="size-2.5 rounded-[3px] bg-lime/45" /> Cardio</div>
                  <div className="flex items-center gap-2"><span className="size-2.5 rounded-[3px] bg-line-strong" /> Descanso</div>
                </div>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------- */}
      {/* SISTEMAS — ferramentas novas                                */}
      {/* ---------------------------------------------------------- */}
      <section className="section-pad mx-auto w-full max-w-6xl px-4 md:px-6">
        <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr] lg:items-end">
          <Reveal>
            <div className="eyebrow mb-4">Mais sistemas, no mesmo app</div>
            <h2 className="display-xl">
              Ferramentas de treino
              <br />
              <span className="text-lime">para decidir rápido.</span>
            </h2>
          </Reveal>
          <Reveal delay={120} className="max-w-md lg:justify-self-end">
            <p className="text-pretty text-[15px] leading-relaxed text-muted">
              Além do treino e do histórico, o VYTRON inclui calculadoras e cronômetros que funcionam offline. Tudo é calculado no seu dispositivo, sem enviar dados para terceiros.
            </p>
            <Link to="/app/ferramentas" className="link-arrow mt-4">
              Abrir ferramentas no app <ArrowUpRight size={15} />
            </Link>
          </Reveal>
        </div>

        <div className="mt-10 grid gap-4 lg:grid-cols-3">
          <Reveal as="article" className="card card-hover flex flex-col overflow-hidden p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <span className="flex size-10 items-center justify-center rounded-xl border border-lime/20 bg-lime/10 text-lime"><Timer size={19} /></span>
              <span className="chip chip-soft">Novo</span>
            </div>
            <h3 className="mt-4 font-display text-[26px] font-extrabold uppercase leading-none tracking-[0.03em]">Cronômetro HIIT</h3>
            <p className="mt-2 flex-1 text-[13.5px] leading-relaxed text-muted">Intervalos de alta intensidade com presets Tabata e HIIT, rounds configuráveis, aviso sonoro e contagem regressiva grande para seguir sem olhar o relógio.</p>
            <div className="mt-5 rounded-xl border border-line bg-bg p-4">
              <div className="flex items-center justify-between">
                <span className="mono-label text-[9px] text-lime">Trabalho · round 3 de 8</span>
                <span className="mono-label text-[9px] text-muted">Tabata 20/10</span>
              </div>
              <div className="num mt-2 text-[44px] font-bold leading-none tracking-tight text-ink">00:20</div>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-line">
                <div className="h-full w-[62%] rounded-full bg-lime" />
              </div>
              <div className="mono-label mt-2.5 text-[8.5px] text-muted">Exemplo de execução</div>
            </div>
          </Reveal>

          <Reveal as="article" delay={90} className="card card-hover flex flex-col overflow-hidden p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <span className="flex size-10 items-center justify-center rounded-xl border border-lime/20 bg-lime/10 text-lime"><Dumbbell size={19} /></span>
              <span className="chip chip-soft">Novo</span>
            </div>
            <h3 className="mt-4 font-display text-[26px] font-extrabold uppercase leading-none tracking-[0.03em]">1RM e tabela de cargas</h3>
            <p className="mt-2 flex-1 text-[13.5px] leading-relaxed text-muted">Estime sua repetição máxima a partir da carga e das repetições registradas e veja as porcentagens de trabalho para planejar a próxima série. Seus recordes pessoais aparecem automaticamente.</p>
            <div className="mt-5 rounded-xl border border-line bg-bg p-4">
              <div className="mono-label text-[9px] text-muted">Exemplo · 80 kg × 5 repetições</div>
              <div className="num mt-2 flex items-end gap-2 text-ink">
                <span className="text-[44px] font-bold leading-none tracking-tight">93,3</span>
                <span className="pb-1 text-[13px] text-muted">kg · 1RM estimado</span>
              </div>
              <div className="mt-3 flex flex-wrap gap-1.5">
                {['100% · 1', '85% · 5', '75% · 8', '65% · 12'].map((p) => (
                  <span key={p} className="chip">{p}</span>
                ))}
              </div>
            </div>
          </Reveal>

          <Reveal as="article" delay={180} className="card card-hover flex flex-col overflow-hidden p-5 sm:p-6">
            <div className="flex items-center justify-between">
              <span className="flex size-10 items-center justify-center rounded-xl border border-lime/20 bg-lime/10 text-lime"><Zap size={19} /></span>
              <span className="chip chip-soft">Novo</span>
            </div>
            <h3 className="mt-4 font-display text-[26px] font-extrabold uppercase leading-none tracking-[0.03em]">Energia e macros</h3>
            <p className="mt-2 flex-1 text-[13.5px] leading-relaxed text-muted">Taxa metabólica basal, gasto diário estimado, sugestão de calorias conforme o objetivo e distribuição de proteínas, gorduras e carboidratos — com aviso de que são estimativas.</p>
            <div className="mt-5 grid grid-cols-3 gap-2 rounded-xl border border-line bg-bg p-4">
              {[
                { l: 'TMB', v: '1.780', u: 'kcal' },
                { l: 'Gasto', v: '2.760', u: 'kcal' },
                { l: 'Proteína', v: '144', u: 'g' },
              ].map((s) => (
                <div key={s.l} className="rounded-lg border border-line bg-card px-2.5 py-2.5">
                  <div className="mono-label text-[8.5px] text-muted">{s.l}</div>
                  <div className="num mt-1 text-[20px] font-bold leading-none text-lime">{s.v}</div>
                  <div className="mt-0.5 text-[10px] text-muted">{s.u}</div>
                </div>
              ))}
              <div className="mono-label col-span-3 text-[8.5px] text-muted">Exemplo ilustrativo</div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ---------------------------------------------------------- */}
      {/* PLANOS                                                     */}
      {/* ---------------------------------------------------------- */}
      <section className="section-pad border-y border-line bg-surface">
        <div className="mx-auto w-full max-w-6xl px-4 md:px-6">
          <div className="mb-10 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <Reveal>
              <div className="eyebrow mb-4">Planos</div>
              <h2 className="display-xl">
                Comece grátis.
                <br />
                <span className="text-lime">Evolua no Premium.</span>
              </h2>
            </Reveal>
            <Reveal delay={100} className="shrink-0">
              <Link to="/planos" className="link-arrow">
                Comparar planos em detalhe <ArrowUpRight size={15} />
              </Link>
            </Reveal>
          </div>

          <div className="grid gap-4 lg:grid-cols-[0.92fr_1.08fr]">
            <Reveal className="card flex flex-col p-6 sm:p-8">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="mono-label text-[9.5px] text-muted">Para começar</div>
                  <h3 className="mt-1.5 font-display text-[32px] font-extrabold uppercase leading-none tracking-wide">VYTRON Free</h3>
                </div>
                <span className="chip">Gratuito</span>
              </div>
              <div className="num mt-6 text-[46px] font-bold leading-none tracking-tight">R$ 0,00</div>
              <p className="mt-3 text-[14px] leading-relaxed text-muted">O essencial para organizar treinos, registrar sessões e construir constância — sem prazo e sem cartão.</p>
              <ul className="mt-6 flex-1 space-y-3 text-[14px]">
                {[
                  `${FREE_TEMPLATE_LIMIT} modelos de treino disponíveis`,
                  `Até ${FREE_CUSTOM_LIMIT} rotinas personalizadas`,
                  'Musculação, cardio e exercícios em casa',
                  'Registro de atividades e histórico completo',
                  'Calendário e sequência de disciplina',
                  'Estatísticas básicas e metas pessoais',
                  'Ferramentas de treino (HIIT, 1RM, energia)',
                ].map((b) => (
                  <li key={b} className="flex items-start gap-2.5"><Check size={16} className="mt-0.5 shrink-0 text-lime" /> {b}</li>
                ))}
              </ul>
              <Link to="/cadastro" className="btn btn-dark btn-lg mt-8 w-full">Criar conta grátis</Link>
            </Reveal>

            <Reveal delay={120} className="corner-ticks card card-lime relative flex flex-col p-6 sm:p-8">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="mono-label text-[9.5px] text-lime">Para ir mais longe</div>
                  <h3 className="mt-1.5 font-display text-[32px] font-extrabold uppercase leading-none tracking-wide">VYTRON Premium</h3>
                </div>
                <span className="chip chip-lime">Mais completo</span>
              </div>
              <div className="mt-6 flex flex-wrap items-end gap-x-2 gap-y-1">
                <span className="num text-[46px] font-bold leading-none tracking-tight">{brl(PREMIUM_MONTHLY)}</span>
                <span className="pb-1 text-sm text-muted">/mês</span>
              </div>
              <p className="mt-2 text-[13.5px] text-muted">
                ou {brl(PREMIUM_YEARLY)}/ano — cerca de {brl(PREMIUM_YEARLY / 12)} por mês.
              </p>
              <ul className="mt-6 grid flex-1 gap-3 text-[14px] sm:grid-cols-2">
                {['Biblioteca completa de treinos', 'Rotinas personalizadas ilimitadas', 'Estatísticas avançadas', 'Relatórios de evolução', 'Desafios exclusivos', 'Personalização avançada'].map((b) => (
                  <li key={b} className="flex items-start gap-2.5"><Check size={16} className="mt-0.5 shrink-0 text-lime" /> {b}</li>
                ))}
              </ul>
              <Link to="/planos" className="btn btn-primary btn-lg mt-8 w-full">Conhecer o Premium <ArrowRight size={17} /></Link>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------- */}
      {/* PLATAFORMAS + DOWNLOAD                                     */}
      {/* ---------------------------------------------------------- */}
      <section className="section-pad relative isolate overflow-hidden">
        <div className="mx-auto w-full max-w-6xl px-4 md:px-6">
          <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr] lg:items-end">
            <Reveal>
              <div className="eyebrow mb-4">Disponível em todos os seus dispositivos</div>
              <h2 className="display-xl">
                Um app.
                <br />
                <span className="text-lime">Onde você estiver.</span>
              </h2>
            </Reveal>
            <Reveal delay={100} className="lg:justify-self-end">
              <p className="max-w-md text-pretty text-[15px] leading-relaxed text-muted">
                O mesmo progresso acompanha você: instale no computador ou no celular, ou use direto no navegador. Os instaladores são gerados a partir do código deste projeto e ficam disponíveis na página de download.
              </p>
              <Link to="/baixar" className="btn btn-primary mt-5">
                <Download size={17} /> Ir para a página de download
              </Link>
            </Reveal>
          </div>

          <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {PLATFORMS.map((p, i) => {
              const available = p.id === 'web' ? true : hasArtifact(p.id);
              const isDetected = primaryPlatform === p.id;
              const artifact = DOWNLOAD_ARTIFACTS.find((a) => a.id === p.id || (p.id === 'linux' && a.id.startsWith('linux')));
              const status = bundled
                ? p.id === 'web'
                  ? 'Use pelo navegador'
                  : 'Incluído neste app'
                : p.id === 'web'
                  ? 'Instale como app (PWA)'
                  : available
                    ? `Disponível${artifact ? ` · ${artifact.sizeLabel}` : ''}`
                    : 'Compilar pelo código-fonte';
              return (
                <Reveal key={p.id} delay={i * 80} as="article" className={`card card-hover flex flex-col p-5 ${isDetected ? 'border-lime/45' : ''}`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="flex size-11 items-center justify-center rounded-xl border border-lime/20 bg-lime/10 text-lime"><p.icon size={20} /></span>
                    {isDetected ? <span className="chip chip-lime">Seu dispositivo</span> : <span className="chip">{p.tag}</span>}
                  </div>
                  <h3 className="mt-5 font-display text-[26px] font-extrabold uppercase leading-none tracking-wide">{p.name}</h3>
                  <p className="mt-2.5 flex-1 text-[13.5px] leading-relaxed text-muted">{p.text}</p>
                  <div className="mt-5 flex items-center justify-between gap-2 border-t border-line pt-4">
                    <span className={`mono-label text-[9px] ${available && !bundled ? 'text-lime' : 'text-muted'}`}>
                      {status}
                    </span>
                    <Link to="/baixar" className="link-arrow" aria-label={`Baixar VYTRON para ${p.name}`}>
                      {bundled ? 'Detalhes' : 'Baixar'} <ArrowRight size={14} />
                    </Link>
                  </div>
                </Reveal>
              );
            })}
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------- */}
      {/* CTA FINAL                                                  */}
      {/* ---------------------------------------------------------- */}
      <section className="relative isolate overflow-hidden border-t border-line bg-surface">
        <div className="absolute inset-0 -z-10" aria-hidden="true">
          <img src="./images/pullups.webp" alt="" className="h-full w-full object-cover object-[50%_28%] opacity-30" loading="lazy" decoding="async" />
          <div className="absolute inset-0 bg-[linear-gradient(90deg,#070908_0%,rgba(7,9,8,0.9)_42%,rgba(7,9,8,0.55)_100%)]" />
          <div className="grain absolute inset-0" />
        </div>
        <div className="mx-auto w-full max-w-6xl px-4 py-16 md:px-6 md:py-24">
          <Reveal className="corner-ticks card relative overflow-hidden bg-bg/85 p-7 sm:p-10">
            <div className="bg-grid pointer-events-none absolute inset-0 opacity-40 [mask-image:linear-gradient(90deg,transparent,black)]" />
            <div className="relative flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
              <div>
                <div className="eyebrow mb-4">Discipline. Evolve. Dominate.</div>
                <h2 className="display-lg max-w-xl">
                  Pronto para construir
                  <br />
                  <span className="text-lime">sua disciplina?</span>
                </h2>
                <p className="mt-3 max-w-md text-sm text-muted">Crie sua conta e monte seu primeiro treino em menos de um minuto — ou baixe o app para o seu sistema.</p>
              </div>
              <div className="flex w-full shrink-0 flex-col gap-3 sm:flex-row md:w-auto md:flex-col">
                <Link to="/cadastro" className="btn btn-primary btn-lg px-7">
                  Começar gratuitamente <ArrowRight size={18} />
                </Link>
                <Link to="/baixar" className="btn btn-dark btn-lg px-7">
                  <Download size={17} className="text-lime" /> Baixar o VYTRON
                </Link>
              </div>
            </div>
          </Reveal>
          <p className="mt-4 text-center text-[11.5px] text-muted">
            Fotografias por Unsplash — veja créditos em <Link to="/sobre" className="text-lime underline-offset-2 hover:underline">Sobre</Link>.
          </p>
        </div>
      </section>
    </div>
  );
}
