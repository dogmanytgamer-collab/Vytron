import { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, BarChart3, BookOpen, Check, Crown, Infinity as InfinityIcon, Lock, Receipt, ShieldCheck, Sparkles, Trophy, X } from 'lucide-react';
import type { PremiumCycle } from '@vytrons/types';
import { FREE_CUSTOM_LIMIT, FREE_TEMPLATE_LIMIT, PREMIUM_MONTHLY, PREMIUM_YEARLY, fmtDateTime, isPremiumActive } from '@vytrons/core';
import { activatePremium, cancelPremium, resumePremium, toast, useStore } from '../store';
import { Modal, PageHeader, SectionTitle } from '../components/ui';

const brl = (v: number) => `R$ ${v.toFixed(2).replace('.', ',')}`;

const FREE_FEATURES = [
  `${FREE_TEMPLATE_LIMIT} modelos de treino`,
  `Até ${FREE_CUSTOM_LIMIT} rotinas personalizadas`,
  'Musculação, cardio e exercícios em casa',
  'Registro de sessões e histórico completo',
  'Calendário e sequência de disciplina',
  'Metas semanais e desafios essenciais',
  'Estatísticas básicas e biblioteca de exercícios',
  'Hidratação, sono e medidas corporais',
];

const PREMIUM_FEATURES = [
  'Biblioteca completa de modelos e exercícios',
  'Rotinas personalizadas ilimitadas',
  'Estatísticas avançadas e evolução de cargas',
  'Comparação de períodos e relatórios de desempenho',
  'Desafios exclusivos do Premium',
  'Personalização avançada',
  'Todos os recursos do plano Free incluídos',
];

type Cycle = PremiumCycle;

export default function Premium() {
  const { data } = useStore();
  const [confirm, setConfirm] = useState<Cycle | null>(null);
  const [cancelOpen, setCancelOpen] = useState(false);

  if (!data) return null;
  const { profile, transactions, workouts } = data;
  const active = isPremiumActive(profile);
  const ending = active && Boolean(profile.cancelAtPeriodEnd);
  const until = profile.premiumUntil ? fmtDateTime(profile.premiumUntil) : '—';

  function confirmActivation() {
    if (!confirm) return;
    activatePremium(confirm);
    setConfirm(null);
    toast('Ativação local de demonstração concluída. Nenhuma cobrança real foi feita.');
  }

  return (
    <div className="anim-in">
      <PageHeader title="VYTRON Premium" subtitle="Compare os planos, entenda o que está incluído e gerencie sua assinatura." />

      {/* Status atual */}
      <section className={`card relative overflow-hidden p-5 ${active ? 'border-lime/40' : ''}`}>
        <div className="pointer-events-none absolute -right-14 -top-14 size-52 rounded-full bg-lime/10 blur-3xl" />
        <div className="relative flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-4">
            <span className={`flex size-12 shrink-0 items-center justify-center rounded-2xl ${active ? 'bg-lime text-[#0b1006]' : 'bg-lime/10 text-lime'}`}>
              <Crown size={23} />
            </span>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg font-bold">{active ? 'VYTRON Premium ativo' : 'Você está no plano Free'}</h2>
                <span className={`chip ${active ? (ending ? '' : 'chip-lime') : ''}`}>{active ? (ending ? 'Cancelado' : 'Premium') : 'Free'}</span>
              </div>
              {active ? (
                <p className="mt-1 text-[13px] leading-relaxed text-muted">
                  {ending
                    ? `Assinatura cancelada. Você mantém o acesso Premium até ${until}. Depois retorna ao Free com todos os dados preservados.`
                    : `Ciclo ${profile.premiumCycle === 'yearly' ? 'anual' : 'mensal'} · acesso Premium válido até ${until}.`}
                </p>
              ) : profile.premiumUntil ? (
                <p className="mt-1 text-[13px] leading-relaxed text-muted">
                  Seu período Premium terminou em {until}. Seus treinos, histórico e conquistas continuam salvos no plano Free.
                </p>
              ) : (
                <p className="mt-1 text-[13px] leading-relaxed text-muted">
                  Você tem {workouts.length} de {FREE_CUSTOM_LIMIT} rotinas personalizadas. Assine o Premium para liberar rotinas ilimitadas, estatísticas avançadas e desafios exclusivos.
                </p>
              )}
            </div>
          </div>
          {active && !ending && (
            <button type="button" className="btn btn-ghost btn-sm shrink-0" onClick={() => setCancelOpen(true)}>
              Cancelar assinatura
            </button>
          )}
          {ending && (
            <button
              type="button"
              className="btn btn-primary btn-sm shrink-0"
              onClick={() => {
                resumePremium();
                toast('Renovação automática retomada.');
              }}
            >
              Retomar Premium
            </button>
          )}
        </div>
      </section>

      {/* Planos */}
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <section className="card p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold">VYTRON Free</h2>
            <span className="chip">R$ 0,00</span>
          </div>
          <p className="mt-2 text-[13px] text-muted">Tudo o que você precisa para começar e manter a consistência.</p>
          <ul className="mt-5 space-y-2.5 text-[13.5px]">
            {FREE_FEATURES.map((f) => (
              <li key={f} className="flex items-start gap-2">
                <Check size={16} className="mt-0.5 shrink-0 text-lime" /> {f}
              </li>
            ))}
          </ul>
          {!active && (
            <p className="mt-5 rounded-xl border border-line bg-surface px-3.5 py-2.5 text-[12.5px] text-muted">
              Este é o seu plano atual.
            </p>
          )}
        </section>

        <section className={`card glow-lime relative border-lime/50 p-5`}>
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold">VYTRON Premium</h2>
            <span className="chip chip-lime"><Sparkles size={12} /> Completo</span>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <div className="rounded-2xl border border-lime/40 bg-lime/[0.06] p-4">
              <div className="text-[11.5px] font-semibold uppercase tracking-wide text-muted">Mensal</div>
              <div className="mt-1 text-[28px] font-extrabold leading-none">{brl(PREMIUM_MONTHLY)}<span className="text-[13px] font-medium text-muted">/mês</span></div>
              <p className="mt-1.5 text-[11.5px] text-muted">Renovação mensal.</p>
            </div>
            <div className="rounded-2xl border border-line bg-surface p-4">
              <div className="text-[11.5px] font-semibold uppercase tracking-wide text-muted">Anual</div>
              <div className="mt-1 text-[28px] font-extrabold leading-none">{brl(PREMIUM_YEARLY)}<span className="text-[13px] font-medium text-muted">/ano</span></div>
              <p className="mt-1.5 text-[11.5px] text-muted">Equivale a {brl(PREMIUM_YEARLY / 12)}/mês.</p>
            </div>
          </div>
          <ul className="mt-5 space-y-2.5 text-[13.5px]">
            {PREMIUM_FEATURES.map((f) => (
              <li key={f} className="flex items-start gap-2">
                <Check size={16} className="mt-0.5 shrink-0 text-lime" /> {f}
              </li>
            ))}
          </ul>

          {active ? (
            <div className="mt-6 rounded-2xl border border-lime/30 bg-lime/[0.06] p-4 text-center text-[13px] font-medium text-lime">
              {ending ? 'Seu Premium está ativo até o fim do período pago.' : 'Você já tem acesso a todos os recursos Premium.'}
            </div>
          ) : (
            <div className="mt-6 grid gap-2 sm:grid-cols-2">
              <button type="button" className="btn btn-dark btn-lg" onClick={() => setConfirm('monthly')}>
                Assinar mensal — {brl(PREMIUM_MONTHLY)}
              </button>
              <button type="button" className="btn btn-primary btn-lg" onClick={() => setConfirm('yearly')}>
                Assinar anual — {brl(PREMIUM_YEARLY)}
              </button>
            </div>
          )}
          <p className="mt-3 text-center text-[11px] leading-relaxed text-muted">
            Nesta build, a ativação é feita em modo de demonstração local, sem cobrança real. O pagamento real será habilitado quando o backend de pagamentos estiver conectado.
          </p>
        </section>
      </div>

      {/* Benefícios explicados */}
      <section className="card mt-5 p-5">
        <SectionTitle>O que muda no seu dia a dia</SectionTitle>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: InfinityIcon, t: 'Rotinas ilimitadas', d: `${FREE_CUSTOM_LIMIT} rotinas no Free; sem limite no Premium.` },
            { icon: BookOpen, t: 'Biblioteca completa', d: 'Modelos e exercícios exclusivos liberados.' },
            { icon: BarChart3, t: 'Estatísticas avançadas', d: 'Evolução de cargas, volume e comparação de 30 dias.' },
            { icon: Trophy, t: 'Desafios exclusivos', d: 'Desafios Premium de 7, 15 e 30 dias.' },
          ].map((b) => (
            <div key={b.t} className="rounded-2xl border border-line bg-surface p-4">
              <span className="flex size-9 items-center justify-center rounded-xl bg-lime/10 text-lime"><b.icon size={17} /></span>
              <h3 className="mt-3 text-[13.5px] font-semibold">{b.t}</h3>
              <p className="mt-1 text-[12px] leading-relaxed text-muted">{b.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Regras e transações */}
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <section className="card p-5">
          <SectionTitle>Informações importantes</SectionTitle>
          <ul className="space-y-3 text-[12.5px] leading-relaxed text-muted">
            <li className="flex items-start gap-2.5">
              <ShieldCheck size={16} className="mt-0.5 shrink-0 text-lime" />
              <span><strong className="text-ink">Cancelamento:</strong> ao cancelar, o acesso Premium continua até o fim do período já pago. Depois, a conta volta ao Free e nenhum treino, histórico ou conquista é apagado.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <Receipt size={16} className="mt-0.5 shrink-0 text-lime" />
              <span><strong className="text-ink">Pagamento real:</strong> será processado por um provedor de pagamentos e validado pelo backend antes de liberar o Premium. No Android, pode ser usado o faturamento da Google Play.</span>
            </li>
            <li className="flex items-start gap-2.5">
              <Lock size={16} className="mt-0.5 shrink-0 text-lime" />
              <span><strong className="text-ink">Sem cobrança nesta build:</strong> os botões de assinatura registram uma transação marcada como “Ativação local de demonstração”. Nenhum valor é cobrado e nenhum dado de cartão é solicitado.</span>
            </li>
          </ul>
          <div className="mt-4 flex flex-wrap gap-2">
            <Link to="/termos" className="text-[12.5px] font-semibold text-lime hover:underline">Termos de uso</Link>
            <span className="text-muted">·</span>
            <Link to="/privacidade" className="text-[12.5px] font-semibold text-lime hover:underline">Política de privacidade</Link>
            <span className="text-muted">·</span>
            <Link to="/planos" className="text-[12.5px] font-semibold text-lime hover:underline">Página pública de planos</Link>
          </div>
        </section>

        <section className="card p-5">
          <SectionTitle action={<span className="text-[12px] text-muted">{transactions.length} {transactions.length === 1 ? 'registro' : 'registros'}</span>}>Histórico de transações</SectionTitle>
          {transactions.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-line px-4 py-6 text-center text-[13px] text-muted">Nenhuma transação registrada. Quando você ativar o Premium, o registro aparecerá aqui.</p>
          ) : (
            <ul className="max-h-72 space-y-2 overflow-y-auto pr-1">
              {transactions.map((t) => (
                <li key={t.id} className="rounded-2xl border border-line bg-surface p-3.5">
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-[13.5px] font-semibold">Premium {t.cycle === 'yearly' ? 'anual' : 'mensal'}</span>
                    <span className="text-[13.5px] font-bold text-lime">{brl(t.amount)}</span>
                  </div>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-[11.5px] text-muted">
                    <span>{fmtDateTime(t.date)}</span>
                    <span className="chip">{t.status === 'local_demo' ? 'Demonstração local' : t.status}</span>
                  </div>
                  <p className="mt-1.5 text-[11.5px] leading-relaxed text-muted">{t.note}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* Confirmação de ativação */}
      <Modal
        open={Boolean(confirm)}
        onClose={() => setConfirm(null)}
        title="Confirmar ativação do Premium"
        footer={
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button type="button" className="btn btn-ghost" onClick={() => setConfirm(null)}>
              <X size={16} /> Agora não
            </button>
            <button type="button" className="btn btn-primary" onClick={confirmActivation}>
              <Crown size={16} /> Ativar Premium (demonstração)
            </button>
          </div>
        }
      >
        <div className="rounded-2xl border border-warn/35 bg-warn/[0.08] p-4">
          <div className="flex items-start gap-3">
            <AlertTriangle size={19} className="mt-0.5 shrink-0 text-warn" />
            <div>
              <h3 className="text-[14px] font-bold text-warn">Ativação local de demonstração — nenhuma cobrança real</h3>
              <p className="mt-1.5 text-[12.5px] leading-relaxed text-muted">
                O backend de pagamentos ainda não está conectado. Ao continuar, o plano Premium será liberado apenas neste dispositivo, registrando uma transação de demonstração. Nenhum valor será cobrado e nenhum dado de pagamento será solicitado.
              </p>
            </div>
          </div>
        </div>
        {confirm && (
          <div className="mt-4 space-y-2 rounded-2xl border border-line bg-surface p-4 text-[13px]">
            <div className="flex justify-between gap-3">
              <span className="text-muted">Plano</span>
              <span className="font-semibold">VYTRON Premium {confirm === 'yearly' ? 'anual' : 'mensal'}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-muted">Valor de referência</span>
              <span className="font-semibold">{brl(confirm === 'yearly' ? PREMIUM_YEARLY : PREMIUM_MONTHLY)}</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-muted">Valor cobrado agora</span>
              <span className="font-bold text-lime">R$ 0,00 (demonstração)</span>
            </div>
            <div className="flex justify-between gap-3">
              <span className="text-muted">Período de acesso</span>
              <span className="font-semibold">{confirm === 'yearly' ? '12 meses' : '1 mês'} a partir de agora</span>
            </div>
          </div>
        )}
        <p className="mt-3 text-[11.5px] leading-relaxed text-muted">
          Você poderá cancelar a qualquer momento na própria página do Premium. Ao cancelar, mantém o acesso até o fim do período e seus dados permanecem salvos.
        </p>
      </Modal>

      {/* Confirmação de cancelamento */}
      <Modal
        open={cancelOpen}
        onClose={() => setCancelOpen(false)}
        title="Cancelar assinatura Premium"
        footer={
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <button type="button" className="btn btn-primary" onClick={() => setCancelOpen(false)}>
              Manter Premium
            </button>
            <button
              type="button"
              className="btn btn-danger"
              onClick={() => {
                cancelPremium();
                setCancelOpen(false);
                toast('Assinatura cancelada. O acesso Premium continua até o fim do período.');
              }}
            >
              Confirmar cancelamento
            </button>
          </div>
        }
      >
        <p className="text-[13.5px] leading-relaxed text-muted">
          Ao cancelar, você <strong className="text-ink">mantém o acesso Premium até {until}</strong>. Depois desse período, a conta volta ao plano Free com limite de {FREE_CUSTOM_LIMIT} rotinas personalizadas e {FREE_TEMPLATE_LIMIT} modelos.
        </p>
        <ul className="mt-4 space-y-2 text-[13px]">
          {['Seus treinos personalizados já criados continuam salvos', 'Todo o histórico, metas e conquistas são preservados', 'Você pode reativar o Premium quando quiser'].map((t) => (
            <li key={t} className="flex items-start gap-2">
              <Check size={15} className="mt-0.5 shrink-0 text-lime" /> {t}
            </li>
          ))}
        </ul>
      </Modal>
    </div>
  );
}
