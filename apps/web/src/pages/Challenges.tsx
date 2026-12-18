import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CalendarCheck, Check, Crown, Droplets, Dumbbell, Flame, HeartPulse, Lock, Medal, ShieldCheck, Target, Trash2, Trophy,
} from 'lucide-react';
import type { AchievementDef, Challenge } from '@vytrons/types';
import { ACHIEVEMENTS, CHALLENGES, challengeMetricValue, fmtDateTime, isPremiumActive } from '@vytrons/core';
import { joinChallenge, leaveChallenge, toast, useStore } from '../store';
import { EmptyState, PageHeader, ProgressBar, SectionTitle, Tabs } from '../components/ui';

const ACH_ICONS: Record<string, typeof Trophy> = {
  Dumbbell, HeartPulse, CalendarCheck, Target, Flame, Trophy, Droplets, ShieldCheck, Medal,
};

const METRIC_LABEL: Record<Challenge['metric'], string> = {
  treinos: 'treinos concluídos',
  cardio: 'sessões de cardio',
  consistencia: 'dias ativos',
};

export default function Challenges() {
  const { data } = useStore();
  const [tab, setTab] = useState<'desafios' | 'conquistas'>('desafios');
  const [filter, setFilter] = useState<'all' | 'free' | 'premium'>('all');

  const achievements = useMemo(() => ACHIEVEMENTS, []);
  if (!data) return null;
  const { profile, challenges, sessions, achievements: unlocked } = data;
  const premium = isPremiumActive(profile);

  const list = CHALLENGES.filter((c) => filter === 'all' || (filter === 'premium' ? c.premium : !c.premium));
  const joinedCount = Object.keys(challenges).length;
  const completedCount = Object.values(challenges).filter((c) => c.completedAt).length;
  const unlockedCount = Object.values(unlocked).length;

  return (
    <div className="anim-in">
      <PageHeader
        title="Desafios e conquistas"
        subtitle="Metas de curto e médio prazo para sustentar sua consistência."
      />

      <div className="mb-5 grid grid-cols-3 gap-3">
        <div className="card p-4 text-center">
          <div className="text-2xl font-bold text-lime">{joinedCount}</div>
          <div className="mt-0.5 text-[11.5px] text-muted">Desafios ativos</div>
        </div>
        <div className="card p-4 text-center">
          <div className="text-2xl font-bold text-lime">{completedCount}</div>
          <div className="mt-0.5 text-[11.5px] text-muted">Desafios concluídos</div>
        </div>
        <div className="card p-4 text-center">
          <div className="text-2xl font-bold text-lime">{unlockedCount}/{achievements.length}</div>
          <div className="mt-0.5 text-[11.5px] text-muted">Conquistas</div>
        </div>
      </div>

      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { value: 'desafios', label: 'Desafios', count: CHALLENGES.length },
          { value: 'conquistas', label: 'Conquistas', count: achievements.length },
        ]}
      />

      {tab === 'desafios' && (
        <>
          <div className="mb-4 flex flex-wrap gap-2">
            {([
              ['all', 'Todos'],
              ['free', 'Disponíveis no Free'],
              ['premium', 'Exclusivos Premium'],
            ] as const).map(([v, l]) => (
              <button
                key={v}
                type="button"
                onClick={() => setFilter(v)}
                className={`rounded-full border px-3.5 py-1.5 text-[12px] font-semibold transition ${filter === v ? 'border-lime bg-lime/15 text-lime' : 'border-line text-muted hover:text-ink'}`}
              >
                {l}
              </button>
            ))}
          </div>

          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {list.map((c) => {
              const prog = challenges[c.id];
              const locked = c.premium && !premium;
              const metric = prog ? challengeMetricValue(c, sessions, prog.joinedAt) : null;
              const pct = metric ? Math.min(100, (metric.value / c.target) * 100) : 0;
              return (
                <article key={c.id} className={`card flex flex-col p-5 ${locked ? 'opacity-90' : ''}`}>
                  <div className="flex items-start justify-between gap-2">
                    <span className={`flex size-10 shrink-0 items-center justify-center rounded-2xl ${locked ? 'bg-card2 text-muted' : 'bg-lime/10 text-lime'}`}>
                      {c.metric === 'cardio' ? <HeartPulse size={19} /> : c.metric === 'treinos' ? <Dumbbell size={19} /> : <Flame size={19} />}
                    </span>
                    <div className="flex flex-wrap justify-end gap-1.5">
                      <span className="chip">{c.days} dias</span>
                      {c.premium ? <span className={`chip ${locked ? '' : 'chip-lime'}`}><Crown size={11} /> Premium</span> : <span className="chip">Free</span>}
                    </div>
                  </div>
                  <h3 className="mt-3 text-[15.5px] font-bold leading-snug">{c.title}</h3>
                  <p className="mt-1 flex-1 text-[12.5px] leading-relaxed text-muted">{c.description}</p>

                  {prog && (
                    <div className="mt-4 rounded-2xl border border-line bg-surface p-3.5">
                      {prog.completedAt ? (
                        <div className="flex items-center gap-2 text-[13px] font-semibold text-lime">
                          <Check size={16} /> Concluído em {fmtDateTime(prog.completedAt)}
                        </div>
                      ) : (
                        <>
                          <div className="mb-1.5 flex justify-between text-[12px]">
                            <span className="text-muted">Progresso</span>
                            <span className="font-semibold">{Math.min(metric!.value, c.target)} de {c.target} {METRIC_LABEL[c.metric]}</span>
                          </div>
                          <ProgressBar value={pct} />
                          <div className="mt-1.5 text-[11px] text-muted">
                            {metric!.expired ? 'Período encerrado — reinicie o desafio se quiser tentar novamente.' : `Iniciado em ${fmtDateTime(prog.joinedAt)}`}
                          </div>
                        </>
                      )}
                    </div>
                  )}

                  <div className="mt-4 flex gap-2">
                    {prog ? (
                      <>
                        {!prog.completedAt && !locked && (
                          <span className="chip chip-soft flex-1 justify-center py-2">Em andamento</span>
                        )}
                        <button
                          type="button"
                          className="btn btn-ghost btn-sm"
                          aria-label={`Sair do desafio ${c.title}`}
                          onClick={() => {
                            if (window.confirm(`Sair do desafio "${c.title}"? O progresso deste desafio será perdido.`)) {
                              leaveChallenge(c.id);
                              toast('Você saiu do desafio.');
                            }
                          }}
                        >
                          <Trash2 size={14} /> Sair
                        </button>
                      </>
                    ) : locked ? (
                      <Link to="/app/premium" className="btn btn-dark btn-sm flex-1">
                        <Lock size={14} /> Desbloquear no Premium
                      </Link>
                    ) : (
                      <button
                        type="button"
                        className="btn btn-primary btn-sm flex-1"
                        onClick={() => {
                          const res = joinChallenge(c.id);
                          if (res.error === 'premium') toast('Desafio exclusivo do plano Premium.', 'err');
                          else toast('Você entrou no desafio. Consistência!');
                        }}
                      >
                        <Trophy size={14} /> Participar do desafio
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </>
      )}

      {tab === 'conquistas' && (
        <section className="card p-5">
          <SectionTitle action={<span className="text-[12px] text-muted">{unlockedCount} de {achievements.length} desbloqueadas</span>}>
            Suas conquistas
          </SectionTitle>
          {achievements.length === 0 ? (
            <EmptyState icon={Trophy} title="Nenhuma conquista disponível" text="As conquistas aparecerão aqui conforme você evolui." />
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
              {achievements.map((a) => (
                <AchievementCard key={a.id} def={a} unlockedAt={unlocked[a.id]} />
              ))}
            </ul>
          )}
          <p className="mt-4 text-[11.5px] leading-relaxed text-muted">
            As conquistas são avaliadas automaticamente a partir das suas atividades registradas: sessões concluídas, cardio, desafios, hidratação, metas semanais e sequência de disciplina.
          </p>
        </section>
      )}
    </div>
  );
}

function AchievementCard({ def, unlockedAt }: { def: AchievementDef; unlockedAt?: string }) {
  const Icon = ACH_ICONS[def.icon] ?? Trophy;
  const done = Boolean(unlockedAt);
  return (
    <li className={`rounded-2xl border p-4 ${done ? 'border-lime/35 bg-lime/[0.06]' : 'border-line bg-surface'}`}>
      <div className="flex items-start gap-3">
        <span className={`flex size-10 shrink-0 items-center justify-center rounded-2xl ${done ? 'bg-lime text-[#0b1006]' : 'bg-card2 text-muted'}`}>
          <Icon size={19} />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className={`text-[13.5px] font-semibold ${done ? '' : 'text-muted'}`}>{def.name}</h3>
          <p className="mt-0.5 text-[12px] leading-relaxed text-muted">{def.description}</p>
          <div className="mt-2">
            {done ? (
              <span className="chip chip-soft"><Check size={11} /> Desbloqueada em {unlockedAt!.split('-').reverse().join('/')}</span>
            ) : (
              <span className="chip"><Lock size={11} /> Bloqueada</span>
            )}
          </div>
        </div>
      </div>
    </li>
  );
}
