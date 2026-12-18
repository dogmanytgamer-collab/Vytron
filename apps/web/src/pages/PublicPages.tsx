import { Link } from 'react-router-dom';
import {
  ArrowRight, ArrowUpRight, BarChart3, Bell, BookOpen, CalendarCheck, Check, Clock, Crown, Download, Droplets, Dumbbell, Globe, HeartPulse, History, Layers, Monitor, ShieldCheck, Smartphone, Target, Terminal, Timer, Trophy, WifiOff, Zap,
} from 'lucide-react';
import { PREMIUM_MONTHLY, PREMIUM_YEARLY, FREE_TEMPLATE_LIMIT, FREE_CUSTOM_LIMIT } from '@vytrons/core';
import { ParallaxImage, Reveal } from '../components/motion';

const brl = (v: number) => `R$ ${v.toFixed(2).replace('.', ',')}`;

/* ------------------------------------------------------------------ */
/* Funcionalidades                                                     */
/* ------------------------------------------------------------------ */

const FEATURE_GROUPS: {
  key: string;
  kicker: string;
  title: string;
  text: string;
  image: string;
  alt: string;
  items: { icon: typeof Dumbbell; t: string; d: string; tag?: string }[];
}[] = [
  {
    key: 'treino',
    kicker: 'Treinar',
    title: 'Do aquecimento à última série.',
    text: 'Rotinas estruturadas para musculação, cardio e treino em casa — com cronômetro, descanso automático e ferramentas para decidir a próxima carga.',
    image: './images/strength.webp',
    alt: 'Atleta executando rosca direta com barra na academia',
    items: [
      { icon: Dumbbell, t: 'Sistema de treinos', d: 'Crie treinos personalizados com modalidade, exercícios, séries, repetições, cargas e descanso. Use modelos prontos ou monte sua própria rotina. Durante a execução, cronômetro de descanso, conclusão de séries e progresso da sessão.' },
      { icon: HeartPulse, t: 'Cardio', d: 'Registre corrida, caminhada, ciclismo, esteira, bicicleta ergométrica, elíptico e pular corda com duração, distância, ritmo médio, velocidade e calorias estimadas.' },
      { icon: BookOpen, t: 'Biblioteca de exercícios', d: 'Busque por nome e filtre por modalidade e grupo muscular. Instruções de execução, equipamentos e cuidados importantes.' },
      { icon: Timer, t: 'Ferramentas de treino', d: 'Cronômetro HIIT/Tabata com aviso sonoro, calculadora de 1RM com tabela de cargas, recordes pessoais automáticos e estimativa de energia e macros.', tag: 'Novo' },
    ],
  },
  {
    key: 'progresso',
    kicker: 'Evoluir',
    title: 'Constância que vira dado.',
    text: 'Tudo o que você faz fica registrado e vira leitura simples do seu progresso — sem planilhas manuais e sem punir o descanso.',
    image: './images/stairs.webp',
    alt: 'Pessoa subindo escadas de tênis, em close das pernas e pés',
    items: [
      { icon: CalendarCheck, t: 'Disciplina', d: 'Calendário mensal com treinos concluídos, cardio, dias de descanso programados e dias sem atividade. Sequência atual e melhor sequência, pontuação e metas semanais.' },
      { icon: History, t: 'Histórico de treinos', d: 'Consulte data, modalidade, duração, exercícios, cargas e repetições de cada sessão, com filtros por período, modalidade e tipo de atividade.' },
      { icon: BarChart3, t: 'Estatísticas e evolução', d: 'Frequência semanal, tempo total, evolução de cargas por exercício, volume de treinamento, distribuição por modalidade e comparação de períodos. Estatísticas avançadas no Premium.' },
      { icon: Trophy, t: 'Desafios e conquistas', d: 'Desafios de 7, 15 e 30 dias de frequência, cardio e consistência. Conquistas com critério de desbloqueio e data registrada.' },
      { icon: Droplets, t: 'Bem-estar e recuperação', d: 'Acompanhe hidratação, sono e dias de descanso. Ferramentas de apoio, sem substituir orientação profissional.' },
      { icon: Target, t: 'Metas pessoais', d: 'Metas semanais de treino e cardio, rotinas concluídas e meta de peso corporal, com progresso calculado automaticamente.' },
    ],
  },
  {
    key: 'plataforma',
    kicker: 'Plataforma',
    title: 'Seus dados com você.',
    text: 'O VYTRON funciona offline, respeita sua privacidade e acompanha você no navegador, no Windows, no Linux e no Android.',
    image: './images/gym.webp',
    alt: 'Academia com equipamentos de musculação e cardio em iluminação baixa',
    items: [
      { icon: Bell, t: 'Notificações e lembretes', d: 'Lembretes de treino, metas, conquistas e assinatura. Configure horário, categorias e ativação.' },
      { icon: ShieldCheck, t: 'Segurança e privacidade', d: 'Proteção de rotas, senhas com hash, dados isolados por conta e exportação/exclusão de dados conforme a LGPD.' },
      { icon: WifiOff, t: 'Offline e instalável (PWA)', d: 'Service worker com cache do app, instalável na tela inicial ou no computador, com as ferramentas de cálculo funcionando sem internet.', tag: 'Novo' },
      { icon: Layers, t: 'Quatro plataformas', d: 'Aplicativo para Windows (.exe), Linux (AppImage/.deb), Android (APK ou PWA) e Web — com instaladores reunidos na página de download.', tag: 'Novo' },
    ],
  },
];

export function Funcionalidades() {
  return (
    <div>
      {/* Hero editorial */}
      <section className="relative overflow-hidden border-b border-line">
        <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-12 md:px-6 md:py-16 lg:grid-cols-[1.05fr_0.95fr] lg:items-center">
          <Reveal>
            <div className="eyebrow mb-5">Funcionalidades</div>
            <h1 className="display-xl">
              Tudo para treinar,
              <br />
              registrar e
              <br />
              <span className="text-lime">evoluir.</span>
            </h1>
            <p className="mt-5 max-w-xl text-pretty text-[15.5px] leading-relaxed text-muted">
              Do planejamento ao histórico, cada recurso do VYTRON foi pensado para sustentar uma rotina consistente. Conheça os módulos organizados em três frentes: treinar, evoluir e plataforma.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/cadastro" className="btn btn-primary btn-lg px-7">Começar gratuitamente <ArrowRight size={18} /></Link>
              <Link to="/baixar" className="btn btn-dark btn-lg px-7"><Download size={17} className="text-lime" /> Baixar o app</Link>
            </div>
          </Reveal>
          <Reveal variant="clip" delay={120} className="photo photo-tone photo-shade group relative aspect-[4/3] overflow-hidden rounded-3xl border border-line">
            <ParallaxImage src="./images/focus.webp" alt="Atleta executando supino com barra em fotografia preto e branco" strength={22} />
            <div className="absolute left-5 top-5 z-[2] flex flex-wrap gap-2">
              <span className="chip chip-lime">Musculação</span>
              <span className="chip chip-lime">Cardio</span>
              <span className="chip chip-lime">Em casa</span>
            </div>
            <div className="absolute inset-x-0 bottom-0 z-[2] p-5 sm:p-6">
              <div className="mono-label text-[9px] text-ink/70">Módulos integrados</div>
              <div className="mt-1 font-display text-[30px] font-extrabold uppercase leading-none tracking-wide sm:text-[36px]">Um painel, três frentes</div>
            </div>
          </Reveal>
        </div>
      </section>

      {/* Grupos */}
      {FEATURE_GROUPS.map((group, gi) => (
        <section key={group.key} className={`section-pad border-b border-line ${gi % 2 === 1 ? 'bg-surface' : ''}`}>
          <div className="mx-auto w-full max-w-6xl px-4 md:px-6">
            <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr] lg:items-end">
              <Reveal>
                <div className="eyebrow mb-4">{group.kicker}</div>
                <h2 className="display-xl">{group.title}</h2>
              </Reveal>
              <Reveal delay={100} className="max-w-md lg:justify-self-end">
                <p className="text-pretty text-[15px] leading-relaxed text-muted">{group.text}</p>
              </Reveal>
            </div>

            <div className="mt-10 grid gap-4 lg:grid-cols-[0.85fr_1.15fr] lg:items-start">
              <Reveal variant="clip" className="photo photo-tone photo-zoom group relative hidden aspect-[4/5] overflow-hidden rounded-3xl border border-line lg:sticky lg:top-24 lg:block">
                <ParallaxImage src={group.image} alt={group.alt} strength={20} />
                <div className="absolute inset-x-0 bottom-0 z-[2] bg-[linear-gradient(180deg,transparent,rgba(7,9,8,0.92))] p-5 pt-20">
                  <div className="mono-label text-[9px] text-lime">{group.kicker}</div>
                  <div className="mt-1 font-display text-[26px] font-extrabold uppercase leading-none tracking-wide">{group.title}</div>
                </div>
              </Reveal>

              <div className="grid gap-4 sm:grid-cols-2">
                {group.items.map((b, i) => (
                  <Reveal key={b.t} as="article" delay={i * 70} className={`card card-hover p-5 sm:p-6 ${group.items.length % 2 === 1 && i === group.items.length - 1 ? 'sm:col-span-2' : ''}`}>
                    <div className="flex items-start justify-between gap-3">
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-lime/20 bg-lime/10 text-lime"><b.icon size={19} /></span>
                      {b.tag && <span className="chip chip-soft">{b.tag}</span>}
                    </div>
                    <h3 className="mt-4 font-display text-[24px] font-extrabold uppercase leading-none tracking-[0.03em]">{b.t}</h3>
                    <p className="mt-2.5 text-[13.5px] leading-relaxed text-muted">{b.d}</p>
                  </Reveal>
                ))}
              </div>
            </div>
          </div>
        </section>
      ))}

      {/* CTA */}
      <section className="section-pad mx-auto w-full max-w-6xl px-4 md:px-6">
        <Reveal className="corner-ticks card flex flex-col items-start justify-between gap-6 p-7 sm:p-10 md:flex-row md:items-center">
          <div>
            <div className="eyebrow mb-4">Discipline. Evolve. Dominate.</div>
            <h2 className="display-lg max-w-xl">
              Comece grátis e sinta
              <br />
              <span className="text-lime">o sistema trabalhando por você.</span>
            </h2>
            <p className="mt-3 max-w-md text-sm text-muted">Sem cartão de crédito. O Premium é opcional e pode ser assinado depois dentro do app.</p>
          </div>
          <div className="flex w-full shrink-0 flex-col gap-3 sm:flex-row md:w-auto md:flex-col">
            <Link to="/cadastro" className="btn btn-primary btn-lg px-7">Criar conta grátis <ArrowRight size={18} /></Link>
            <Link to="/planos" className="btn btn-dark btn-lg px-7">Comparar planos <ArrowUpRight size={16} className="text-lime" /></Link>
          </div>
        </Reveal>
      </section>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Planos                                                              */
/* ------------------------------------------------------------------ */

export function PlanosPublico() {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-12 md:px-6 md:py-16">
      <Reveal className="max-w-3xl">
        <div className="eyebrow mb-5">Planos</div>
        <h1 className="display-xl">
          Escolha como
          <br />
          <span className="text-lime">quer evoluir.</span>
        </h1>
        <p className="mt-5 max-w-xl text-pretty text-[15px] leading-relaxed text-muted">
          O VYTRON Free é completo para começar. O Premium desbloqueia todo o potencial de treinos e análise — e você pode assinar dentro do app quando fizer sentido.
        </p>
      </Reveal>

      <div className="mt-10 grid gap-4 lg:grid-cols-2">
        <Reveal className="card flex flex-col p-6 sm:p-8">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="mono-label text-[9.5px] text-muted">Para começar</div>
              <h2 className="mt-1.5 font-display text-[34px] font-extrabold uppercase leading-none tracking-wide">VYTRON Free</h2>
            </div>
            <span className="chip">Para sempre</span>
          </div>
          <div className="num mt-6 text-[50px] font-bold leading-none tracking-tight">R$ 0,00</div>
          <p className="mt-2 text-sm text-muted">Sem cobrança, sem cartão, sem prazo.</p>
          <ul className="mt-6 grid flex-1 gap-3 text-[14px] sm:grid-cols-2">
            {[
              `${FREE_TEMPLATE_LIMIT} modelos de treino disponíveis`,
              `Até ${FREE_CUSTOM_LIMIT} rotinas personalizadas`,
              'Musculação, cardio e exercícios em casa',
              'Registro de atividades e histórico',
              'Calendário e sequência de disciplina',
              'Estatísticas básicas e metas pessoais',
              'Ferramentas: HIIT, 1RM e energia',
              'Uso offline e instalação como app',
            ].map((b) => (
              <li key={b} className="flex items-start gap-2.5"><Check size={16} className="mt-0.5 shrink-0 text-lime" /> {b}</li>
            ))}
          </ul>
          <Link to="/cadastro" className="btn btn-dark btn-lg mt-8 w-full">Criar conta gratuita</Link>
        </Reveal>

        <Reveal delay={110} className="corner-ticks card card-lime flex flex-col p-6 sm:p-8">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="mono-label text-[9.5px] text-lime">Para ir mais longe</div>
              <h2 className="mt-1.5 font-display text-[34px] font-extrabold uppercase leading-none tracking-wide">VYTRON Premium</h2>
            </div>
            <span className="chip chip-lime"><Crown size={12} /> Completo</span>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-lime/40 bg-lime/[0.06] p-4">
              <div className="mono-label text-[9px] text-muted">Assinatura mensal</div>
              <div className="num mt-1.5 text-[32px] font-bold leading-none">{brl(PREMIUM_MONTHLY)}<span className="text-[13px] font-medium text-muted">/mês</span></div>
              <div className="mt-1.5 text-[11.5px] text-muted">Cobrança recorrente mensal.</div>
            </div>
            <div className="rounded-2xl border border-line bg-bg p-4">
              <div className="mono-label text-[9px] text-muted">Assinatura anual</div>
              <div className="num mt-1.5 text-[32px] font-bold leading-none">{brl(PREMIUM_YEARLY)}<span className="text-[13px] font-medium text-muted">/ano</span></div>
              <div className="mt-1.5 text-[11.5px] text-muted">Equivale a {brl(PREMIUM_YEARLY / 12)} por mês.</div>
            </div>
          </div>

          <ul className="mt-6 grid flex-1 gap-3 text-[14px] sm:grid-cols-2">
            {[
              'Biblioteca completa de treinos',
              'Rotinas personalizadas ilimitadas',
              'Estatísticas avançadas',
              'Relatórios de evolução',
              'Desafios exclusivos',
              'Personalização avançada',
              'Tudo do plano Free incluído',
              'Suporte prioritário na central de ajuda',
            ].map((b) => (
              <li key={b} className="flex items-start gap-2.5"><Check size={16} className="mt-0.5 shrink-0 text-lime" /> {b}</li>
            ))}
          </ul>
          <Link to="/cadastro" className="btn btn-primary btn-lg mt-8 w-full">Começar gratuitamente <ArrowRight size={17} /></Link>
          <p className="mt-2.5 text-center text-[11.5px] text-muted">Assine o Premium dentro do app após criar sua conta.</p>
        </Reveal>
      </div>

      <Reveal className="card mt-6 p-6 sm:p-7">
        <h2 className="font-display text-[26px] font-extrabold uppercase leading-none tracking-wide">Informações sobre assinaturas</h2>
        <div className="mt-5 grid gap-5 text-[13px] leading-relaxed text-muted md:grid-cols-3">
          <div>
            <h3 className="mb-1 font-semibold text-ink">Cobrança</h3>
            A assinatura anual cobra o valor total de {brl(PREMIUM_YEARLY)} uma vez ao ano. A mensal cobra {brl(PREMIUM_MONTHLY)} a cada mês. O período de acesso começa após a confirmação do pagamento.
          </div>
          <div>
            <h3 className="mb-1 font-semibold text-ink">Cancelamento</h3>
            Ao cancelar, você mantém o acesso Premium até o fim do período já pago. Depois, a conta retorna ao plano Free. Seus treinos, histórico e conquistas são preservados.
          </div>
          <div>
            <h3 className="mb-1 font-semibold text-ink">Android e site</h3>
            No Android, assinaturas digitais podem ser processadas pelo faturamento da Google Play. No site, no Windows e no Linux, o processamento usa um provedor de pagamentos compatível com assinaturas recorrentes.
          </div>
        </div>
        <p className="mt-5 flex gap-2 border-t border-line pt-4 text-[12px] text-muted">
          <Clock size={15} className="mt-0.5 shrink-0 text-lime" />
          O plano Free não expira e não exige meio de pagamento. Recursos Premium só são liberados após confirmação real do pagamento dentro do app.
        </p>
      </Reveal>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Sobre                                                               */
/* ------------------------------------------------------------------ */

export function Sobre() {
  return (
    <div>
      <section className="relative overflow-hidden border-b border-line">
        <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 py-12 md:px-6 md:py-16 lg:grid-cols-[1.02fr_0.98fr] lg:items-center">
          <Reveal>
            <div className="eyebrow mb-5">Sobre o VYTRON</div>
            <h1 className="display-xl">
              Disciplina é o que transforma
              <br />
              treino em <span className="text-lime">evolução.</span>
            </h1>
            <p className="mt-5 max-w-xl text-pretty text-[15.5px] leading-relaxed text-muted">
              O VYTRON nasceu para ajudar pessoas a construírem hábitos sustentáveis. Seja na academia, em casa, correndo, caminhando ou pedalando, a plataforma reúne ferramentas para organizar rotinas, acompanhar o desempenho e manter a consistência ao longo do tempo.
            </p>
            <div className="mt-7 flex flex-wrap gap-3">
              <Link to="/cadastro" className="btn btn-primary btn-lg px-7">Começar gratuitamente <ArrowRight size={18} /></Link>
              <Link to="/baixar" className="btn btn-dark btn-lg px-7"><Download size={17} className="text-lime" /> Baixar o app</Link>
            </div>
          </Reveal>
          <Reveal variant="clip" delay={120} className="photo photo-tone photo-zoom group relative aspect-[4/3] overflow-hidden rounded-3xl border border-line">
            <ParallaxImage src="./images/class.webp" alt="Grupo de pessoas em aula de treino funcional com os braços levantados" strength={20} />
            <div className="absolute inset-x-0 bottom-0 z-[2] bg-[linear-gradient(180deg,transparent,rgba(7,9,8,0.92))] p-5 pt-16 sm:p-6 sm:pt-20">
              <div className="mono-label text-[9px] text-lime">Discipline. Evolve. Dominate.</div>
              <div className="mt-1 font-display text-[28px] font-extrabold uppercase leading-none tracking-wide sm:text-[34px]">Feito para quem aparece todo dia</div>
            </div>
          </Reveal>
        </div>
      </section>

      <section className="section-pad mx-auto w-full max-w-6xl px-4 md:px-6">
        <Reveal>
          <div className="eyebrow mb-4">No que acreditamos</div>
          <h2 className="display-xl">Três princípios,<br /><span className="text-lime">zero atalhos.</span></h2>
        </Reveal>
        <div className="mt-10 grid gap-4 md:grid-cols-3">
          {[
            { icon: CalendarCheck, t: 'Disciplina', d: 'Ferramentas que valorizam a constância, não o excesso. Descanso programado faz parte do plano e não quebra sua sequência.' },
            { icon: BarChart3, t: 'Clareza', d: 'Dados reais das suas atividades, apresentados de forma simples para você decidir os próximos passos — sem métricas decorativas.' },
            { icon: ShieldCheck, t: 'Respeito', d: 'Seus dados são seus. Você pode exportar ou excluir sua conta quando quiser, e nada é simulado: autenticação e pagamentos só existem quando são reais.' },
          ].map((v, i) => (
            <Reveal key={v.t} as="article" delay={i * 90} className="card p-6">
              <span className="flex size-11 items-center justify-center rounded-xl border border-lime/20 bg-lime/10 text-lime"><v.icon size={20} /></span>
              <h3 className="mt-5 font-display text-[28px] font-extrabold uppercase leading-none tracking-wide text-lime">{v.t}</h3>
              <p className="mt-3 text-[14px] leading-relaxed text-muted">{v.d}</p>
            </Reveal>
          ))}
        </div>

        <Reveal variant="clip" className="photo photo-shade relative mt-10 overflow-hidden rounded-3xl border border-line">
          <div className="relative h-[320px] sm:h-[380px]">
            <ParallaxImage src="./images/rest.webp" alt="Silhueta em alongamento ao pôr do sol" strength={26} />
          </div>
          <div className="absolute inset-0 z-[2] flex flex-col justify-end p-6 sm:p-10">
            <div className="max-w-2xl">
              <div className="eyebrow mb-4">Discipline. Evolve. Dominate.</div>
              <p className="display-lg text-pretty">
                A evolução não acontece em um único treino. Ela é construída com consistência, disciplina e compromisso com seus objetivos.
              </p>
            </div>
          </div>
        </Reveal>
      </section>

      <section className="border-y border-line bg-surface">
        <div className="mx-auto grid w-full max-w-6xl gap-8 px-4 py-14 md:px-6 md:py-20 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
          <Reveal>
            <div className="eyebrow mb-4">Disponível em quatro plataformas</div>
            <h2 className="display-lg">
              O mesmo app,
              <br />
              <span className="text-lime">em qualquer tela.</span>
            </h2>
            <p className="mt-4 max-w-md text-[14px] leading-relaxed text-muted">
              Aplicativo desktop para Windows e Linux, APK/PWA para Android e versão web instalável. Os instaladores ficam reunidos na página de download, com tamanho e SHA-256 de cada arquivo.
            </p>
            <Link to="/baixar" className="btn btn-primary mt-6"><Download size={17} /> Ver downloads</Link>
          </Reveal>
          <div className="grid gap-3 sm:grid-cols-2">
            {[
              { icon: Monitor, t: 'Windows 10/11', d: 'Instalador .exe (x64) com atalhos e janela própria.' },
              { icon: Terminal, t: 'Linux x64', d: 'AppImage para execução direta e pacote .deb.' },
              { icon: Smartphone, t: 'Android', d: 'APK (Capacitor) ou instalação como PWA pelo navegador.' },
              { icon: Globe, t: 'Web / PWA', d: 'Qualquer navegador moderno, com cache offline.' },
            ].map((d, i) => (
              <Reveal key={d.t} delay={i * 70} className="card-soft flex items-start gap-3.5 p-4">
                <span className="flex size-10 shrink-0 items-center justify-center rounded-xl border border-lime/20 bg-lime/10 text-lime"><d.icon size={18} /></span>
                <div>
                  <div className="text-[14.5px] font-semibold">{d.t}</div>
                  <div className="mt-0.5 text-[12.5px] leading-relaxed text-muted">{d.d}</div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto w-full max-w-4xl px-4 py-12 md:px-6 md:py-16">
        <Reveal>
          <h2 className="display-lg">Fotografias e créditos</h2>
          <p className="mt-3 text-[14px] leading-relaxed text-muted">
            As fotografias da vitrine são imagens reais de bancos públicos sob a <a href="https://unsplash.com/license" target="_blank" rel="noreferrer" className="text-lime underline-offset-2 hover:underline">Licença Unsplash</a>, baixadas e otimizadas em WebP para funcionar offline em todas as plataformas. Elas são usadas apenas como ambientação visual e não retratam usuários ou resultados do app.
          </p>
          <ul className="mt-5 grid gap-x-6 gap-y-1.5 text-[12.5px] text-muted sm:grid-cols-2">
            {[
              'Deadlift no escuro — foto 1605296867304-46d5465a13f1 (Unsplash)',
              'Barra de pull-up (P&B) — foto 1526506118085-60ce8714f8c5 (Unsplash)',
              'Rosca direta com barra — foto 1581009146145-b5ef050c2e1e (Unsplash)',
              'Corredores ao ar livre — foto 1552674605-db6ffd4facb5 (Unsplash)',
              'Flexão em casa — foto 1594737625785-a6cbdabd333c (Unsplash)',
              'Alongamento ao pôr do sol — foto 1544367567-0f2fcb009e0b (Unsplash)',
              'Supino (P&B) — foto 1554284126-aa88f22d8b74 (Unsplash)',
              'Aula funcional em grupo — foto 1518310383802-640c2de311b2 (Unsplash)',
              'Remada com halter — foto 1532384748853-8f54a8f476e2 (Unsplash)',
              'Cordas navais — foto 1599058917212-d750089bc07e (Unsplash)',
              'Escada — foto 1476480862126-209bfaa8edc8 (Unsplash)',
              'Academia — foto 1593079831268-3381b0db4a77 (Unsplash)',
            ].map((c) => (
              <li key={c} className="flex gap-2"><span className="mt-[7px] size-1 shrink-0 bg-lime" /> {c}</li>
            ))}
          </ul>
          <p className="mt-8 text-xs leading-relaxed text-muted">
            O VYTRON é uma ferramenta de organização e acompanhamento fitness. As informações exibidas não constituem diagnóstico, prescrição de exercícios ou orientação médica. Procure um profissional de saúde ou educação física antes de iniciar um novo programa de atividades. As calculadoras de 1RM e de energia produzem estimativas matemáticas e não substituem avaliação profissional.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link to="/cadastro" className="btn btn-primary">Começar gratuitamente <ArrowRight size={16} /></Link>
            <Link to="/ajuda" className="btn btn-ghost">Central de ajuda</Link>
          </div>
        </Reveal>
      </section>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Legal                                                               */
/* ------------------------------------------------------------------ */

type LegalKind = 'termos' | 'privacidade' | 'cookies';

const LEGAL: Record<LegalKind, { title: string; updated: string; sections: { h: string; p: string[] }[] }> = {
  termos: {
    title: 'Termos de uso',
    updated: 'Última atualização: dezembro de 2026',
    sections: [
      { h: '1. Aceitação', p: ['Ao criar uma conta ou utilizar o VYTRON, você concorda com estes Termos de Uso. Se não concordar, não utilize a plataforma.'] },
      { h: '2. Descrição do serviço', p: ['O VYTRON é uma plataforma de acompanhamento fitness disponível em versão web, aplicativo para Windows, aplicativo para Linux e aplicativo para Android. Oferece recursos para organizar treinos, registrar atividades, acompanhar estatísticas, metas, desafios, hábitos de bem-estar e ferramentas de cálculo (cronômetro de intervalos, estimativa de 1RM e estimativa de energia e macronutrientes).', 'O VYTRON não presta serviços médicos, nutricionais ou de educação física. As informações e estimativas são ferramentas de organização e não substituem orientação profissional.'] },
      { h: '3. Conta do usuário', p: ['Você é responsável pela veracidade das informações cadastradas e pela guarda de suas credenciais. Não compartilhe sua senha. Atividades realizadas na sua conta são de sua responsabilidade.'] },
      { h: '4. Planos Free e Premium', p: ['O plano Free é oferecido gratuitamente com os recursos descritos na página de planos. O plano Premium é oferecido por assinatura mensal ou anual, cobrada de forma recorrente conforme o canal de contratação (Google Play no Android ou provedor de pagamentos no site/Windows/Linux).', 'Ao cancelar, o acesso Premium permanece até o fim do período já pago, conforme as regras do canal de contratação. Depois, a conta retorna ao plano Free e os dados são preservados.'] },
      { h: '5. Uso adequado', p: ['É proibido tentar acessar dados de outros usuários, burlar limitações de plano, interferir no funcionamento da plataforma ou utilizar o serviço para fins ilícitos.'] },
      { h: '6. Saúde e segurança', p: ['Pratique atividades físicas respeitando seus limites. Em caso de dor, tontura ou qualquer sintoma, interrompa a atividade e procure orientação profissional. As estimativas de 1RM, gasto energético e macronutrientes são aproximações matemáticas e não constituem prescrição.'] },
      { h: '7. Encerramento', p: ['Você pode excluir sua conta a qualquer momento nas configurações do aplicativo. Podemos suspender contas que violem estes termos.'] },
      { h: '8. Alterações', p: ['Estes termos podem ser atualizados para refletir melhorias do serviço ou exigências legais. A versão vigente estará sempre disponível nesta página.'] },
    ],
  },
  privacidade: {
    title: 'Política de privacidade',
    updated: 'Última atualização: dezembro de 2026',
    sections: [
      { h: '1. Dados coletados', p: ['Coletamos os dados necessários para operar sua conta: nome, e-mail, senha (armazenada apenas como hash), respostas da configuração inicial (objetivo, local de treino, experiência, frequência semanal e modalidade preferida).', 'Também armazenamos os dados que você registra: treinos, sessões, cardio, metas, desafios, conquistas, hidratação, sono e medidas corporais opcionais.'] },
      { h: '2. Finalidade', p: ['Os dados são usados para autenticar sua conta, personalizar recomendações, calcular estatísticas e sequências de disciplina, sincronizar seus dispositivos e emitir notificações que você ativar.'] },
      { h: '3. Medidas corporais e bem-estar', p: ['Peso e medidas corporais são opcionais e ficam vinculados apenas à sua conta. O VYTRON não realiza diagnósticos nem estimativas médicas. As ferramentas de 1RM e energia são calculadas localmente no seu dispositivo e não enviam os valores digitados para servidores.'] },
      { h: '4. Armazenamento e segurança', p: ['No modo local, os dados ficam no armazenamento do seu dispositivo (navegador, Electron ou WebView do Android). Em produção com backend Supabase, os dados são armazenados com Row Level Security, garantindo que cada usuário acesse apenas os próprios registros. Senhas são protegidas por hash e nunca são exibidas.'] },
      { h: '5. Login com Google', p: ['Quando você escolhe entrar com o Google, o VYTRON usa o Google Identity Services para obter seu identificador, nome, e-mail e foto de perfil. Nenhuma senha do Google passa pelo VYTRON e o Client ID público configurado não dá acesso à sua conta Google.'] },
      { h: '6. Compartilhamento', p: ['Não vendemos seus dados. Compartilhamos apenas com provedores estritamente necessários à operação (autenticação, banco de dados e pagamento), conforme o canal utilizado.'] },
      { h: '7. Seus direitos (LGPD)', p: ['Você pode acessar, corrigir, exportar ou excluir seus dados. A exportação gera um arquivo JSON com suas informações. A exclusão da conta remove os dados associados ao seu usuário.'] },
      { h: '8. Contato', p: ['Para solicitações relacionadas à privacidade, utilize a Central de Ajuda.'] },
    ],
  },
  cookies: {
    title: 'Política de cookies',
    updated: 'Última atualização: dezembro de 2026',
    sections: [
      { h: '1. O que são', p: ['Cookies e tecnologias semelhantes (como armazenamento local) guardam informações no seu dispositivo para que o aplicativo funcione corretamente.'] },
      { h: '2. O que utilizamos', p: ['Utilizamos armazenamento local estritamente essencial para manter sua sessão autenticada, suas preferências de interface, o Client ID opcional do login com Google e seus dados de treino no modo local. O service worker (PWA) guarda arquivos do aplicativo em cache para funcionamento offline. Não utilizamos cookies de publicidade nem rastreamento comportamental.'] },
      { h: '3. Gerenciamento', p: ['Você pode limpar o armazenamento do aplicativo nas configurações do navegador ou do dispositivo. Ao fazer isso, será necessário entrar novamente e, no modo local, os dados armazenados apenas no dispositivo serão removidos.'] },
      { h: '4. Terceiros', p: ['Quando o backend Supabase e um provedor de pagamentos estiverem configurados, esses serviços podem definir armazenamento essencial para autenticação e segurança da transação. O Google Identity Services é carregado apenas quando você opta por entrar com o Google.'] },
    ],
  },
};

export function Legal({ kind }: { kind: LegalKind }) {
  const doc = LEGAL[kind];
  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-12 md:px-6 md:py-16">
      <div className="eyebrow mb-5">Documento legal</div>
      <h1 className="display-xl">{doc.title}</h1>
      <p className="mono-label mt-3 text-[9.5px] text-muted">{doc.updated}</p>
      <div className="hairline mt-8" />
      <div className="mt-8 space-y-8">
        {doc.sections.map((s) => (
          <section key={s.h}>
            <h2 className="font-display text-[24px] font-extrabold uppercase leading-none tracking-[0.03em]">{s.h}</h2>
            {s.p.map((p, i) => (
              <p key={i} className="mt-2.5 text-[14px] leading-relaxed text-muted">{p}</p>
            ))}
          </section>
        ))}
      </div>
    </div>
  );
}
