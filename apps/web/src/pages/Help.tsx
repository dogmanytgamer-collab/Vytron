import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ArrowRight, BookOpen, ChevronDown, CircleHelp, Mail, MessageCircle, Search, ShieldCheck } from 'lucide-react';
import { PageHeader } from '../components/ui';

interface Faq {
  cat: string;
  q: string;
  a: string;
}

const FAQS: Faq[] = [
  {
    cat: 'Conta e acesso',
    q: 'Como crio minha conta no VYTRON?',
    a: 'Acesse “Começar gratuitamente”, informe seu nome, e-mail e uma senha com pelo menos 6 caracteres. Depois responda às 5 perguntas da configuração inicial (objetivo, local de treino, experiência, frequência semanal e modalidade preferida). Não é necessário cartão de crédito.',
  },
  {
    cat: 'Conta e acesso',
    q: 'Esqueci minha senha. O que faço?',
    a: 'Na tela de login, toque em “Esqueceu a senha?” e informe seu e-mail. Nesta versão de armazenamento local não há envio de e-mail de redefinição. Quando o backend Supabase estiver conectado, o link de recuperação será enviado ao e-mail cadastrado.',
  },
  {
    cat: 'Conta e acesso',
    q: 'O login com Google está disponível?',
    a: 'O botão aparece nas telas de login e cadastro, mas só funciona quando o backend de autenticação (Supabase) estiver configurado com o provedor Google. Sem essa configuração, ele permanece desabilitado e indicado na tela.',
  },
  {
    cat: 'Treinos',
    q: 'Qual a diferença entre “Meus treinos” e “Modelos de treino”?',
    a: 'Em “Meus treinos” ficam suas rotinas personalizadas, que você pode editar, duplicar, excluir e iniciar. Em “Modelos de treino” estão as rotinas prontas do VYTRON: ao usar um modelo, ele é adicionado aos seus treinos como uma cópia personalizável.',
  },
  {
    cat: 'Treinos',
    q: 'Quantos treinos posso criar no plano Free?',
    a: 'O plano Free permite até 5 rotinas personalizadas e oferece 30 modelos de treino. No Premium, as rotinas personalizadas são ilimitadas e a biblioteca completa de modelos e exercícios é liberada.',
  },
  {
    cat: 'Treinos',
    q: 'Como funciona a execução de um treino?',
    a: 'Na sessão, você registra repetições e carga de cada série. Ao concluir uma série, o cronômetro de descanso programado é iniciado. Ao finalizar, a sessão é salva no histórico com duração, séries, cargas, calorias estimadas e pontos.',
  },
  {
    cat: 'Treinos',
    q: 'Como registro uma atividade de cardio?',
    a: 'Você pode registrar um cardio diretamente no Histórico ou no menu “Ações rápidas”, ou iniciar um modelo de cardio com cronômetro. Informe atividade, duração e, opcionalmente, distância e calorias. Ritmo médio, velocidade e calorias estimadas são calculados automaticamente.',
  },
  {
    cat: 'Disciplina',
    q: 'Os dias de descanso quebram minha sequência?',
    a: 'Não. Dias de descanso programados são neutros: você não perde a sequência ao descansar conforme o planejado. Um dia sem atividade que não seja de descanso encerra a sequência atual. As metas semanais são reavaliadas a cada nova semana.',
  },
  {
    cat: 'Disciplina',
    q: 'Como funcionam os pontos de disciplina?',
    a: 'Cada sessão concluída soma pontos: 10 pontos base, mais 2 pontos a cada 10 minutos completos de atividade e um bônus de 2 pontos para musculação. Cardio e treinos em casa seguem a mesma regra, sem o bônus.',
  },
  {
    cat: 'Desafios e conquistas',
    q: 'Como participo de um desafio?',
    a: 'Na página Desafios, escolha um desafio disponível e toque em “Participar do desafio”. O progresso é contado a partir da sua adesão, dentro do período do desafio (7, 15 ou 30 dias). Desafios marcados com Premium exigem o plano ativo.',
  },
  {
    cat: 'Desafios e conquistas',
    q: 'Como as conquistas são desbloqueadas?',
    a: 'As conquistas são avaliadas automaticamente a partir das suas atividades: primeira sessão, primeiro cardio, primeira semana completa, metas semanais, dez e cem treinos, primeiro desafio concluído, meta de hidratação e sequência de 30 dias. A data de desbloqueio fica registrada.',
  },
  {
    cat: 'Bem-estar',
    q: 'O VYTRON substitui orientação médica ou de um profissional de educação física?',
    a: 'Não. O VYTRON é uma ferramenta de organização e acompanhamento fitness. As informações, estimativas de calorias e referências de bem-estar não constituem diagnóstico, prescrição de exercícios ou orientação médica. Em caso de dor, tontura ou sintomas, interrompa a atividade e procure um profissional.',
  },
  {
    cat: 'Premium e pagamentos',
    q: 'Quanto custa o VYTRON Premium?',
    a: 'O Premium custa R$ 9,90 por mês no plano mensal ou R$ 79,90 por ano no plano anual, equivalente a aproximadamente R$ 6,66 por mês. O plano Free é gratuito.',
  },
  {
    cat: 'Premium e pagamentos',
    q: 'A ativação do Premium nesta versão cobra algum valor?',
    a: 'Não. Como o backend de pagamentos ainda não está conectado, a ativação do Premium nesta build é uma demonstração local, marcada no histórico de transações como “Ativação local de demonstração”, com valor exibido de referência e nenhuma cobrança real. O pagamento real será validado pelo backend antes de liberar o acesso.',
  },
  {
    cat: 'Premium e pagamentos',
    q: 'O que acontece ao cancelar o Premium?',
    a: 'Ao cancelar, você mantém o acesso Premium até o fim do período já pago. Depois, a conta retorna ao plano Free. Nenhum treino, histórico, meta ou conquista é apagado. Se ainda houver tempo de Premium, a renovação pode ser retomada na página do Premium.',
  },
  {
    cat: 'Dados e privacidade',
    q: 'Onde meus dados ficam armazenados?',
    a: 'Nesta versão, os dados ficam no armazenamento local do seu dispositivo/navegador, separados por conta, e sua senha é guardada apenas como hash com sal. Em produção com Supabase, os dados serão armazenados com Row Level Security e sincronizados entre dispositivos.',
  },
  {
    cat: 'Dados e privacidade',
    q: 'Como exporto ou excluo meus dados?',
    a: 'Em Configurações você pode exportar um arquivo JSON com todos os seus dados ou excluir sua conta permanentemente, informando sua senha. A exclusão remove os dados associados à conta neste armazenamento e não pode ser desfeita.',
  },
  {
    cat: 'Dados e privacidade',
    q: 'Meus dados são sincronizados entre celular, PC e web?',
    a: 'A sincronização entre dispositivos depende do backend Supabase configurado. No modo local atual, os dados ficam apenas no dispositivo/navegador em que foram registrados.',
  },
];

const CATEGORIES = ['Todas', ...Array.from(new Set(FAQS.map((f) => f.cat)))];

export default function Help({ publicMode = false }: { publicMode?: boolean }) {
  const [cat, setCat] = useState('Todas');
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState<number | null>(0);
  const supportEmail = (import.meta.env.VITE_SUPPORT_EMAIL as string | undefined)?.trim();

  const list = useMemo(() => {
    const q = query.trim().toLowerCase();
    return FAQS.filter((f) => {
      if (cat !== 'Todas' && f.cat !== cat) return false;
      if (q && !`${f.q} ${f.a} ${f.cat}`.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [cat, query]);

  const body = (
    <div className={publicMode ? 'mx-auto w-full max-w-4xl px-4 py-14 md:px-6 md:py-20' : 'anim-in mx-auto max-w-4xl'}>
      {publicMode ? (
        <>
          <span className="text-[11px] font-bold tracking-[0.2em] text-lime">CENTRAL DE AJUDA</span>
          <h1 className="mt-3 text-3xl font-extrabold tracking-tight md:text-5xl">Como podemos ajudar?</h1>
          <p className="mt-4 max-w-2xl text-[15px] text-muted">Respostas para as dúvidas mais comuns sobre conta, treinos, disciplina, Premium e seus dados.</p>
        </>
      ) : (
        <PageHeader title="Central de ajuda" subtitle="Respostas para as dúvidas mais comuns sobre o VYTRON." />
      )}

      <div className="relative mt-8">
        <Search size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-muted" />
        <input
          className="input pl-10"
          placeholder="Buscar nas perguntas frequentes"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(null);
          }}
          aria-label="Buscar nas perguntas frequentes"
        />
      </div>

      <div className="no-scrollbar -mx-1 mt-4 flex gap-2 overflow-x-auto px-1 pb-1">
        {CATEGORIES.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => {
              setCat(c);
              setOpen(null);
            }}
            className={`shrink-0 rounded-full border px-4 py-2 text-[12.5px] font-semibold transition ${
              cat === c ? 'border-lime bg-lime text-[#0b1006]' : 'border-line bg-surface text-muted hover:text-ink'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="mt-5 space-y-2">
        {list.length === 0 && (
          <div className="rounded-2xl border border-dashed border-line px-5 py-10 text-center">
            <CircleHelp size={24} className="mx-auto text-muted" />
            <p className="mt-2 text-[14px] font-semibold">Nenhuma pergunta encontrada</p>
            <p className="mt-1 text-[12.5px] text-muted">Tente outro termo ou selecione outra categoria.</p>
            <button type="button" className="btn btn-ghost btn-sm mt-4" onClick={() => { setQuery(''); setCat('Todas'); }}>
              Limpar busca
            </button>
          </div>
        )}
        {list.map((f) => {
          const idx = FAQS.indexOf(f);
          const isOpen = open === idx;
          return (
            <div key={f.q} className={`card overflow-hidden ${isOpen ? 'border-lime/35' : ''}`}>
              <button
                type="button"
                className="flex w-full items-center gap-3 px-4 py-4 text-left sm:px-5"
                onClick={() => setOpen(isOpen ? null : idx)}
                aria-expanded={isOpen}
              >
                <span className="min-w-0 flex-1">
                  <span className="block text-[10.5px] font-semibold uppercase tracking-wider text-lime">{f.cat}</span>
                  <span className="mt-0.5 block text-[14px] font-semibold leading-snug">{f.q}</span>
                </span>
                <ChevronDown size={18} className={`shrink-0 text-muted transition-transform ${isOpen ? 'rotate-180 text-lime' : ''}`} />
              </button>
              {isOpen && (
                <div className="anim-in border-t border-line bg-surface/60 px-4 py-4 text-[13.5px] leading-relaxed text-muted sm:px-5">
                  {f.a}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Contato */}
      <section className="card mt-8 p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-2xl bg-lime/10 text-lime"><MessageCircle size={19} /></span>
          <div>
            <h2 className="text-base font-bold">Ainda precisa de ajuda?</h2>
            <p className="mt-1 text-[13px] leading-relaxed text-muted">
              {supportEmail ? (
                <>Fale com o suporte do VYTRON pelo e-mail <a href={`mailto:${supportEmail}`} className="font-semibold text-lime hover:underline">{supportEmail}</a>. Descreva sua dúvida e, se possível, informe o dispositivo utilizado.</>
              ) : (
                <>O canal de atendimento por e-mail ainda não foi configurado nesta instalação. Quando o suporte for ativado (variável <code className="rounded bg-surface px-1.5 py-0.5 text-[11.5px] text-ink">VITE_SUPPORT_EMAIL</code>), o endereço oficial aparecerá aqui.</>
              )}
            </p>
            <div className="mt-3 flex flex-wrap gap-3 text-[12.5px]">
              <Link to="/termos" className="font-semibold text-lime hover:underline">Termos de uso</Link>
              <Link to="/privacidade" className="font-semibold text-lime hover:underline">Privacidade</Link>
              <Link to="/cookies" className="font-semibold text-lime hover:underline">Cookies</Link>
            </div>
          </div>
        </div>
      </section>

      {publicMode ? (
        <div className="mt-8 flex flex-wrap gap-3">
          <Link to="/cadastro" className="btn btn-primary">Começar gratuitamente <ArrowRight size={16} /></Link>
          <Link to="/" className="btn btn-ghost"><ArrowLeft size={16} /> Voltar ao início</Link>
        </div>
      ) : (
        <div className="mt-8 grid gap-3 sm:grid-cols-3">
          {[
            { to: '/app/treinos', icon: BookOpen, t: 'Treinos', d: 'Crie e execute suas rotinas.' },
            { to: '/app/premium', icon: ShieldCheck, t: 'Premium', d: 'Veja planos e gerencie a assinatura.' },
            { to: '/app/configuracoes', icon: Mail, t: 'Configurações', d: 'Notificações, senha e seus dados.' },
          ].map((l) => (
            <Link key={l.to} to={l.to} className="card flex items-center gap-3 p-4 transition hover:border-lime/40">
              <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-lime/10 text-lime"><l.icon size={17} /></span>
              <span>
                <span className="block text-[13.5px] font-semibold">{l.t}</span>
                <span className="block text-[11.5px] text-muted">{l.d}</span>
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );

  return body;
}
