import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity, ArrowRight, BarChart3, BookOpen, CalendarCheck, ChevronLeft, ChevronRight, ClipboardPlus, Clock, Dumbbell, Flame, HeartPulse, History, Moon, Play, Target, Trophy,
} from 'lucide-react';
import { fmtFullDate, fmtDayMonth, fmtDuration, fmtMinutes, fmtMonthYear, goalProgress, isPremiumActive, monthMatrix, parseISO, suggestedTemplate, todayISO, weekISO, toISO, WEEKDAYS_SHORT, MODALITY_LABEL, computeDiscipline } from '@vytrons/core';
import { useStore } from '../store';
import { AreaChart, BarChart, EmptyState, PageHeader, ProgressBar, Ring, SectionTitle, StatCard } from '../components/ui';

export default function Dashboard() {
  const { data } = useStore();
  const navigate = useNavigate();
  const [calDate, setCalDate] = useState(() => {
    const n = new Date();
    return { y: n.getFullYear(), m: n.getMonth() };
  });
  if (!data) return null;
  const { profile, sessions, goals, workouts } = data;
  const today = todayISO();
  const premium = isPremiumActive(profile);

  const weekDays = weekISO();
  const weekStartISO = weekDays[0];
  const weekSessions = sessions.filter((s) => weekDays.includes(toISO(new Date(s.finishedAt))));
  const weekSec = weekSessions.reduce((a, s) => a + s.durationSec, 0);
  const disc = computeDiscipline(sessions, profile.restDays, profile.createdAt);
  const weeklyGoals = goals.filter((g) => g.type === 'treinos_semana' || g.type === 'cardio_semana');
  const goalsDone = weeklyGoals.filter((g) => goalProgress(g, sessions, workouts, data.bodyMetrics).done).length;
  const suggestion = suggestedTemplate(profile, sessions);
  const activeDays = disc.activeDays;

  const dayBars = weekDays.map((iso) => {
    const list = sessions.filter((s) => toISO(new Date(s.finishedAt)) === iso);
    const minutes = Math.round(list.reduce((a, s) => a + s.durationSec, 0) / 60);
    return { label: WEEKDAYS_SHORT[parseISO(iso).getDay()].slice(0, 1), value: minutes };
  });
  const weekPct = profile.daysPerWeek ? (weekSessions.length / profile.daysPerWeek) * 100 : 0;
  const todayLabel = fmtFullDate(today);

  const calWeeks = monthMatrix(calDate.y, calDate.m);
  const recent = sessions.slice(0, 4);

  return (
    <div className="anim-in">
      <PageHeader
        kicker="Visão geral"
        title={`Olá, ${profile.name.split(' ')[0]}`}
        subtitle={todayLabel.charAt(0).toUpperCase() + todayLabel.slice(1)}
        action={
          <div className="flex flex-wrap gap-2">
            <Link to="/app/cardio" className="btn btn-dark btn-sm">
              <HeartPulse size={15} className="text-lime" /> Registrar cardio
            </Link>
            <Link to="/app/treinos/novo" className="btn btn-primary btn-sm">
              <ClipboardPlus size={15} /> Novo treino
            </Link>
          </div>
        }
      />

      {!premium && (
        <Link to="/app/premium" className="card card-hover mb-5 flex items-center justify-between gap-3 border-lime/25 px-4 py-3.5 transition hover:border-lime/50">
          <div className="flex items-center gap-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-lime text-[#0a1002]"><Trophy size={17} /></span>
            <div className="text-[13px] leading-snug">
              <span className="font-semibold">Você está no plano Free.</span>{' '}
              <span className="text-muted">Desbloqueie estatísticas avançadas, desafios exclusivos e rotinas ilimitadas.</span>
            </div>
          </div>
          <ArrowRight size={17} className="shrink-0 text-lime" />
        </Link>
      )}

      {/* Resumo semanal */}
      <div className="stagger grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard icon={Dumbbell} label="Treinos na semana" value={String(weekSessions.length)} hint={`${weekSessions.length} de ${profile.daysPerWeek} planejados`} accent />
        <StatCard icon={Clock} label="Tempo de atividade" value={fmtDuration(weekSec)} hint="Nesta semana" />
        <StatCard icon={Flame} label="Sequência de disciplina" value={`${disc.current} ${disc.current === 1 ? 'dia' : 'dias'}`} hint={`Melhor: ${disc.best} dias`} />
        <StatCard icon={Target} label="Metas semanais" value={weeklyGoals.length ? `${goalsDone}/${weeklyGoals.length}` : '—'} hint={weeklyGoals.length ? 'Metas concluídas' : 'Defina metas em Disciplina'} />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.48fr_1fr]">
        <div className="space-y-5">
          {/* Treino do dia */}
          <section className="card card-lime relative overflow-hidden p-5 sm:p-6">
            <div className="pointer-events-none absolute -right-6 -top-10 select-none font-display text-[150px] font-black leading-none text-lime/[0.045]" aria-hidden="true">HOJE</div>
            <SectionTitle action={<span className="chip chip-soft"><CalendarCheck size={12} /> Hoje</span>}>Treino do dia</SectionTitle>
            {suggestion.rest ? (
              <div className="relative flex items-start gap-4 py-1">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-xl border border-lime/20 bg-lime/10 text-lime"><Moon size={22} /></span>
                <div>
                  <h3 className="font-display text-[26px] font-extrabold uppercase leading-none tracking-wide">Dia de descanso programado</h3>
                  <p className="mt-2.5 max-w-lg text-[13.5px] leading-relaxed text-muted">
                    Hoje é um dia de recuperação na sua rotina. Dias de descanso não quebram sua sequência de disciplina — aproveite para hidratar, dormir bem e se preparar para o próximo treino.
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Link to="/app/bem-estar" className="btn btn-ghost btn-sm">Registrar bem-estar</Link>
                    <Link to="/app/treinos" className="btn btn-dark btn-sm">Ver meus treinos</Link>
                  </div>
                </div>
              </div>
            ) : suggestion.tpl ? (
              <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
                <div className="min-w-0 flex-1">
                  <h3 className="font-display text-[30px] font-extrabold uppercase leading-[0.92] tracking-wide sm:text-[34px]">{suggestion.tpl.name}</h3>
                  <p className="mt-2 text-[13.5px] leading-relaxed text-muted">{suggestion.tpl.description}</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <span className="chip chip-soft">{MODALITY_LABEL[suggestion.tpl.modality]}</span>
                    <span className="chip">{suggestion.tpl.exercises.length} exercícios</span>
                    <span className="chip"><Clock size={12} /> {suggestion.tpl.durationMin} min</span>
                    <span className="chip">{suggestion.tpl.level === 'iniciante' ? 'Iniciante' : suggestion.tpl.level === 'intermediario' ? 'Intermediário' : 'Avançado'}</span>
                  </div>
                </div>
                <button type="button" onClick={() => navigate(`/app/sessao/${suggestion.tpl!.id}`)} className="btn btn-primary btn-lg shrink-0">
                  <Play size={18} fill="currentColor" /> Iniciar treino
                </button>
              </div>
            ) : (
              <EmptyState icon={Dumbbell} title="Nenhum treino disponível" text="Crie seu primeiro treino personalizado para começar." action={<Link to="/app/treinos/novo" className="btn btn-primary btn-sm">Criar treino</Link>} />
            )}
          </section>

          {/* Progresso semanal */}
          <section className="card p-5 sm:p-6">
            <SectionTitle action={<Link to="/app/estatisticas" className="link-arrow">Ver estatísticas <ArrowRight size={14} /></Link>}>Progresso semanal</SectionTitle>
            <div className="grid gap-6 sm:grid-cols-[1fr_auto] sm:items-center">
              <div>
                <BarChart data={dayBars} height={156} />
                <p className="mono-label mt-3 text-[9px] text-muted">Minutos de atividade por dia · semana de {fmtDayMonth(weekStartISO)}</p>
              </div>
              <div className="flex items-center justify-center gap-5 border-t border-line pt-5 sm:flex-col sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
                <Ring value={weekPct} size={118} stroke={10} sublabel="da meta" />
                <div className="text-center">
                  <div className="mono-label text-[9px] text-muted">Pontos de disciplina</div>
                  <div className="num mt-1 text-[24px] font-bold leading-none text-lime">{disc.points}</div>
                </div>
              </div>
            </div>
            {weeklyGoals.length > 0 && (
              <div className="mt-5 grid gap-4 border-t border-line pt-4 sm:grid-cols-2">
                {weeklyGoals.map((g) => {
                  const p = goalProgress(g, sessions, workouts, data.bodyMetrics);
                  return (
                    <div key={g.id}>
                      <div className="mb-2 flex items-center justify-between gap-2 text-[12.5px]">
                        <span className="truncate font-medium">{g.label}</span>
                        <span className={`num text-[11.5px] font-semibold ${p.done ? 'text-lime' : 'text-muted'}`}>{p.current}/{p.target}</span>
                      </div>
                      <ProgressBar value={p.pct} />
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          {/* Últimos treinos */}
          <section className="card p-5 sm:p-6">
            <SectionTitle action={<Link to="/app/historico" className="link-arrow">Ver histórico <ArrowRight size={14} /></Link>}>Últimas atividades</SectionTitle>
            {recent.length === 0 ? (
              <EmptyState icon={History} title="Seu histórico está vazio" text="Conclua um treino ou registre um cardio para começar sua jornada." action={<Link to="/app/treinos" className="btn btn-primary btn-sm">Escolher um treino</Link>} />
            ) : (
              <ul className="divide-y divide-line">
                {recent.map((s) => (
                  <li key={s.id} className="flex items-center gap-3 py-3.5 first:pt-0 last:pb-0">
                    <span className="flex size-10 shrink-0 items-center justify-center rounded-lg border border-lime/20 bg-lime/10 text-lime">
                      {s.modality === 'cardio' ? <HeartPulse size={18} /> : s.modality === 'casa' ? <Activity size={18} /> : <Dumbbell size={18} />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-[13.5px] font-semibold">{s.name}</div>
                      <div className="num mt-0.5 text-[11px] text-muted">{fmtDayMonth(toISO(new Date(s.finishedAt)))} · {fmtMinutes(s.durationSec)} · {s.caloriesEst} kcal</div>
                    </div>
                    <span className="chip hidden sm:inline-flex">{MODALITY_LABEL[s.modality]}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <div className="space-y-5">
          {/* Calendário */}
          <section className="card p-5">
            <div className="mb-4 flex items-center justify-between gap-2">
              <div>
                <div className="mono-label text-[9px] text-muted">Disciplina</div>
                <h2 className="mt-1 font-display text-[22px] font-extrabold uppercase leading-none tracking-wide">{fmtMonthYear(calDate.y, calDate.m)}</h2>
              </div>
              <div className="flex gap-1">
                <button type="button" className="btn btn-ghost btn-icon" aria-label="Mês anterior" onClick={() => setCalDate(({ y, m }) => ({ y: m === 0 ? y - 1 : y, m: m === 0 ? 11 : m - 1 }))}>
                  <ChevronLeft size={16} />
                </button>
                <button type="button" className="btn btn-ghost btn-icon" aria-label="Próximo mês" onClick={() => setCalDate(({ y, m }) => ({ y: m === 11 ? y + 1 : y, m: m === 11 ? 0 : m + 1 }))}>
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
            <div className="grid grid-cols-7 gap-1 text-center">
              {['D', 'S', 'T', 'Q', 'Q', 'S', 'S'].map((d, i) => <span key={i} className="mono-label py-1 text-[9px] text-muted">{d}</span>)}
            </div>
            <div className="mt-1 space-y-1">
              {calWeeks.map((week, wi) => (
                <div key={wi} className="grid grid-cols-7 gap-1">
                  {week.map((iso, di) => {
                    if (!iso) return <span key={di} />;
                    const isActive = activeDays.has(iso);
                    const rest = profile.restDays.includes(parseISO(iso).getDay());
                    const isToday = iso === today;
                    const future = iso > today;
                    return (
                      <Link
                        key={iso}
                        to="/app/disciplina"
                        className={`num flex aspect-square items-center justify-center rounded-lg border text-[11.5px] font-semibold transition ${
                          isActive
                            ? 'border-lime bg-lime text-[#0a1002]'
                            : rest
                              ? 'border-line-strong bg-surface text-muted'
                              : future
                                ? 'border-transparent text-muted/35'
                                : 'border-line/70 text-muted'
                        } ${isToday ? 'ring-2 ring-lime/60 ring-offset-2 ring-offset-card' : ''}`}
                        aria-label={`${iso}${isActive ? ' — treino concluído' : rest ? ' — descanso programado' : ''}${isToday ? ' — hoje' : ''}`}
                      >
                        {parseISO(iso).getDate()}
                      </Link>
                    );
                  })}
                </div>
              ))}
            </div>
            <div className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-[11px] text-muted">
              <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-[3px] bg-lime" /> Treino concluído</span>
              <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-[3px] border border-line-strong bg-surface" /> Descanso</span>
              <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-[3px] border border-line" /> Sem atividade</span>
            </div>
          </section>

          {/* Acesso rápido */}
          <section className="card p-5">
            <SectionTitle>Acesso rápido</SectionTitle>
            <div className="grid grid-cols-3 gap-2">
              {[
                { to: '/app/treinos/novo', label: 'Criar treino', icon: ClipboardPlus },
                { to: '/app/cardio', label: 'Registrar cardio', icon: HeartPulse },
                { to: '/app/historico', label: 'Histórico', icon: History },
                { to: '/app/estatisticas', label: 'Estatísticas', icon: BarChart3 },
                { to: '/app/desafios', label: 'Desafios', icon: Trophy },
                { to: '/app/biblioteca', label: 'Biblioteca', icon: BookOpen },
              ].map((a) => (
                <Link key={a.to} to={a.to} className="flex flex-col items-center gap-2 rounded-xl border border-line bg-surface px-2 py-3.5 text-center text-[11.5px] font-medium leading-tight transition hover:border-lime/45 hover:bg-card2">
                  <a.icon size={18} className="text-lime" />
                  {a.label}
                </Link>
              ))}
            </div>
          </section>

          {/* Mini evolução */}
          <section className="card p-5">
            <SectionTitle action={<Link to="/app/estatisticas" className="link-arrow">Detalhes <ArrowRight size={14} /></Link>}>Evolução de pontos</SectionTitle>
            <AreaChart values={buildPointSeries(sessions)} height={100} showDots={false} labels={['Início', 'Agora']} />
          </section>
        </div>
      </div>
    </div>
  );
}

function buildPointSeries(sessions: { finishedAt: string; points: number }[]): number[] {
  const sorted = [...sessions].sort((a, b) => a.finishedAt.localeCompare(b.finishedAt));
  if (sorted.length === 0) return [0, 0];
  let acc = 0;
  const points = sorted.map((s) => (acc += s.points));
  return [0, ...points];
}
