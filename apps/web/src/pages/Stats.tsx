import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Activity, BarChart3, Clock, Crown, Dumbbell, Flame, Lock, Plus, Scale, Target, Trash2, TrendingUp } from 'lucide-react';
import { allLiftedExerciseNames, computeDiscipline, fmtDuration, fmtMinutes, loadEvolution, MODALITY_LABEL, weeklySeries } from '@vytrons/core';
import type { Modality } from '@vytrons/types';
import { addBodyMetric, removeBodyMetric, toast, useStore } from '../store';
import { AreaChart, BarChart, EmptyState, Field, PageHeader, ProgressBar, SectionTitle, StatCard } from '../components/ui';

export default function Stats() {
  const { data } = useStore();
  const [freqMode, setFreqMode] = useState<'count' | 'minutes'>('count');
  const [exercise, setExercise] = useState('');
  const [form, setForm] = useState({ weightKg: '', waistCm: '', armCm: '', chestCm: '', thighCm: '' });
  const [formError, setFormError] = useState('');

  const series = useMemo(() => weeklySeries(data?.sessions ?? [], 8), [data?.sessions]);
  if (!data) return null;
  const { profile, sessions, goals, workouts, bodyMetrics, achievements } = data;
  const premium = profile.plan === 'premium' && (!profile.premiumUntil || new Date(profile.premiumUntil).getTime() > Date.now());
  const totalSec = sessions.reduce((a, s) => a + s.durationSec, 0);
  const disc = computeDiscipline(sessions, profile.restDays, profile.createdAt);
  const last4 = series.slice(-4);
  const avgPerWeek = last4.length ? last4.reduce((a, w) => a + w.count, 0) / last4.length : 0;
  const goalsDone = goals.filter((g) => {
    if (g.type === 'rotina') return workouts.length >= g.target;
    return false;
  }).length + Object.keys(achievements).length;

  const modalityCounts: Record<Modality, number> = { musculacao: 0, cardio: 0, casa: 0 };
  for (const s of sessions) modalityCounts[s.modality] += 1;

  const liftedNames = allLiftedExerciseNames(sessions);
  const allNames = [...new Set(sessions.flatMap((s) => s.exercises?.map((e) => e.name) ?? []))];
  const evoOptions = liftedNames.length ? liftedNames : allNames;
  const selectedExercise = exercise || evoOptions[0] || '';
  const loadSeries = selectedExercise ? loadEvolution(sessions, selectedExercise) : [];

  const now = Date.now();
  const last30 = sessions.filter((s) => now - new Date(s.finishedAt).getTime() <= 30 * 86400000);
  const prev30 = sessions.filter((s) => {
    const t = new Date(s.finishedAt).getTime();
    return t <= now - 30 * 86400000 && t > now - 60 * 86400000;
  });
  const sumSec = (arr: typeof sessions) => arr.reduce((a, s) => a + s.durationSec, 0);

  const weights = [...bodyMetrics].filter((m) => m.weightKg != null).sort((a, b) => a.date.localeCompare(b.date));
  const latestWeight = weights[weights.length - 1];
  const prevWeight = weights[weights.length - 2];
  const weightDiff = latestWeight && prevWeight ? (latestWeight.weightKg ?? 0) - (prevWeight.weightKg ?? 0) : 0;

  function submitMetric() {
    setFormError('');
    const num = (v: string) => (v.trim() === '' ? undefined : Number(v.replace(',', '.')));
    const payload = { date: new Date().toISOString().slice(0, 10), weightKg: num(form.weightKg), waistCm: num(form.waistCm), armCm: num(form.armCm), chestCm: num(form.chestCm), thighCm: num(form.thighCm) };
    const nums = [payload.weightKg, payload.waistCm, payload.armCm, payload.chestCm, payload.thighCm];
    if (nums.some((v) => v !== undefined && (!Number.isFinite(v) || v <= 0 || v > 500))) return setFormError('Informe valores positivos válidos.');
    if (nums.every((v) => v === undefined)) return setFormError('Informe ao menos uma medida.');
    const res = addBodyMetric(payload);
    if (res.error) return setFormError(res.error);
    toast('Medidas registradas.');
    setForm({ weightKg: '', waistCm: '', armCm: '', chestCm: '', thighCm: '' });
  }

  return (
    <div className="anim-in">
      <PageHeader title="Estatísticas e evolução" subtitle="Desempenho básico para todos os planos e análises avançadas no Premium." />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <StatCard icon={Dumbbell} label="Treinos realizados" value={String(sessions.length)} hint="Total de sessões" accent />
        <StatCard icon={Clock} label="Tempo de atividade" value={fmtDuration(totalSec)} hint="Todas as sessões" />
        <StatCard icon={Activity} label="Frequência semanal" value={`${avgPerWeek.toFixed(1).replace('.', ',')}x`} hint="Média das últimas 4 semanas" />
        <StatCard icon={Flame} label="Sequência de disciplina" value={`${disc.current} dias`} hint={`Melhor: ${disc.best} dias`} />
        <StatCard icon={Target} label="Conquistas e metas" value={String(goalsDone)} hint="Desbloqueadas e concluídas" />
      </div>

      {/* Básico */}
      <div className="mt-5 grid gap-5 lg:grid-cols-[1.4fr_1fr]">
        <section className="card p-5">
          <SectionTitle
            action={
              <div className="flex gap-1 rounded-full border border-line bg-surface p-1">
                {(['count', 'minutes'] as const).map((m) => (
                  <button key={m} type="button" onClick={() => setFreqMode(m)} className={`rounded-full px-3 py-1 text-[11.5px] font-semibold ${freqMode === m ? 'bg-lime text-[#0b1006]' : 'text-muted'}`}>
                    {m === 'count' ? 'Treinos' : 'Minutos'}
                  </button>
                ))}
              </div>
            }
          >
            Frequência semanal (8 semanas)
          </SectionTitle>
          <BarChart data={series.map((w) => ({ label: w.label, value: freqMode === 'count' ? w.count : w.minutes }))} height={170} />
          <p className="mt-2 text-center text-[11px] text-muted">{freqMode === 'count' ? 'Sessões concluídas por semana' : 'Minutos de atividade por semana'}</p>
        </section>

        <section className="card p-5">
          <SectionTitle>Distribuição por modalidade</SectionTitle>
          <div className="space-y-4">
            {(['musculacao', 'cardio', 'casa'] as Modality[]).map((m) => {
              const total = sessions.length || 1;
              const pct = (modalityCounts[m] / total) * 100;
              return (
                <div key={m}>
                  <div className="mb-1.5 flex justify-between text-[12.5px]">
                    <span className="font-medium">{MODALITY_LABEL[m]}</span>
                    <span className="text-muted">{modalityCounts[m]} {modalityCounts[m] === 1 ? 'sessão' : 'sessões'} · {Math.round(pct)}%</span>
                  </div>
                  <ProgressBar value={pct} />
                </div>
              );
            })}
          </div>
          <div className="mt-5 rounded-2xl border border-line bg-surface p-4 text-[12.5px] text-muted">
            <div className="mb-2 font-semibold text-ink">Resumo da semana</div>
            {series.length > 0 && (
              <ul className="space-y-1">
                <li>Treinos: <strong className="text-ink">{series[series.length - 1].count}</strong></li>
                <li>Tempo ativo: <strong className="text-ink">{fmtMinutes(series[series.length - 1].minutes * 60)}</strong></li>
                <li>Dias ativos totais: <strong className="text-ink">{disc.totalActiveDays}</strong></li>
              </ul>
            )}
          </div>
        </section>
      </div>

      {/* Estatísticas avançadas */}
      <section className="card relative mt-5 overflow-hidden p-5">
        <SectionTitle action={premium ? <span className="chip chip-lime"><Crown size={11} /> Premium</span> : <span className="chip"><Lock size={11} /> Premium</span>}>Estatísticas avançadas</SectionTitle>
        {premium ? (
          <div className="grid gap-5 lg:grid-cols-2">
            <div>
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <span className="text-[12.5px] font-semibold">Evolução de carga</span>
                <select className="input !w-auto !py-1.5 text-[12.5px]" value={selectedExercise} onChange={(e) => setExercise(e.target.value)} aria-label="Escolher exercício">
                  {evoOptions.length === 0 && <option value="">Sem exercícios registrados</option>}
                  {evoOptions.map((n) => <option key={n} value={n}>{n}</option>)}
                </select>
              </div>
              {loadSeries.length >= 2 ? (
                <>
                  <AreaChart values={loadSeries.map((l) => l.maxLoad)} labels={[loadSeries[0].date.slice(5), loadSeries[loadSeries.length - 1].date.slice(5)]} height={130} showDots />
                  <div className="mt-2 flex justify-between text-[11.5px] text-muted">
                    <span>Maior carga: <strong className="text-ink">{Math.max(...loadSeries.map((l) => l.maxLoad))} kg</strong></span>
                    <span>Última: <strong className="text-ink">{loadSeries[loadSeries.length - 1].maxLoad} kg</strong></span>
                  </div>
                </>
              ) : (
                <p className="rounded-xl border border-line bg-surface p-4 text-[12.5px] text-muted">
                  {evoOptions.length === 0 ? 'Registre sessões com carga (kg) para acompanhar a evolução de cargas.' : 'É necessário registrar este exercício ao menos duas vezes com carga para visualizar o gráfico.'}
                </p>
              )}
            </div>
            <div>
              <div className="mb-2 text-[12.5px] font-semibold">Comparação entre períodos (30 dias)</div>
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-2xl border border-lime/30 bg-lime/[0.06] p-3.5">
                  <div className="text-[11px] text-muted">Últimos 30 dias</div>
                  <div className="mt-1 text-2xl font-bold">{last30.length}</div>
                  <div className="text-[11.5px] text-muted">sessões · {fmtMinutes(sumSec(last30))}</div>
                </div>
                <div className="rounded-2xl border border-line bg-surface p-3.5">
                  <div className="text-[11px] text-muted">30 dias anteriores</div>
                  <div className="mt-1 text-2xl font-bold">{prev30.length}</div>
                  <div className="text-[11.5px] text-muted">sessões · {fmtMinutes(sumSec(prev30))}</div>
                </div>
              </div>
              <div className="mt-3 rounded-2xl border border-line bg-surface p-4 text-[12.5px] leading-relaxed text-muted">
                <strong className="text-ink">Relatório de desempenho:</strong>{' '}
                {last30.length + prev30.length === 0
                  ? 'Ainda não há sessões suficientes para comparação.'
                  : last30.length >= prev30.length
                    ? `Você manteve ou aumentou o volume: ${last30.length} sessões nos últimos 30 dias contra ${prev30.length} no período anterior.`
                    : `O volume caiu de ${prev30.length} para ${last30.length} sessões nos últimos 30 dias. Que tal agendar um treino esta semana?`}{' '}
                Tempo total: {fmtDuration(sumSec(last30))} contra {fmtDuration(sumSec(prev30))}.
              </div>
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center rounded-2xl border border-dashed border-lime/30 bg-lime/[0.04] px-6 py-8 text-center">
            <span className="flex size-12 items-center justify-center rounded-2xl bg-lime text-[#0b1006]"><Lock size={22} /></span>
            <h3 className="mt-3 text-base font-bold">Desbloqueie estatísticas avançadas</h3>
            <p className="mt-1.5 max-w-md text-[13px] text-muted">Evolução de cargas, volume de treinamento, comparação entre períodos e relatórios de desempenho estão disponíveis no VYTRON Premium.</p>
            <Link to="/app/premium" className="btn btn-primary mt-4"><Crown size={16} /> Conhecer o Premium</Link>
          </div>
        )}
      </section>

      {/* Medidas corporais */}
      <div className="mt-5 grid gap-5 lg:grid-cols-[1fr_1.1fr]">
        <section className="card p-5">
          <SectionTitle action={<Scale size={16} className="text-lime" />}>Medidas corporais (opcional)</SectionTitle>
          <p className="mb-4 text-[12.5px] text-muted">Registre peso e medidas para acompanhar sua evolução. Esses dados são ferramentas de acompanhamento e não constituem diagnóstico ou avaliação médica.</p>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
            <Field label="Peso (kg)"><input className="input" type="number" inputMode="decimal" step={0.1} min={0} value={form.weightKg} onChange={(e) => setForm({ ...form, weightKg: e.target.value })} placeholder="72,5" /></Field>
            <Field label="Cintura (cm)"><input className="input" type="number" inputMode="decimal" step={0.1} min={0} value={form.waistCm} onChange={(e) => setForm({ ...form, waistCm: e.target.value })} /></Field>
            <Field label="Braço (cm)"><input className="input" type="number" inputMode="decimal" step={0.1} min={0} value={form.armCm} onChange={(e) => setForm({ ...form, armCm: e.target.value })} /></Field>
            <Field label="Peito (cm)"><input className="input" type="number" inputMode="decimal" step={0.1} min={0} value={form.chestCm} onChange={(e) => setForm({ ...form, chestCm: e.target.value })} /></Field>
            <Field label="Coxa (cm)"><input className="input" type="number" inputMode="decimal" step={0.1} min={0} value={form.thighCm} onChange={(e) => setForm({ ...form, thighCm: e.target.value })} /></Field>
          </div>
          {formError && <p className="mt-3 text-[12.5px] text-danger">{formError}</p>}
          <button type="button" className="btn btn-primary btn-sm mt-4" onClick={submitMetric}><Plus size={15} /> Registrar medidas de hoje</button>
        </section>

        <section className="card p-5">
          <SectionTitle action={latestWeight ? <span className="chip chip-soft">{latestWeight.weightKg} kg</span> : undefined}>Evolução de peso</SectionTitle>
          {weights.length === 0 ? (
            <EmptyState icon={Scale} title="Nenhuma medida registrada" text="Adicione seu peso ao lado para acompanhar a evolução ao longo do tempo." />
          ) : (
            <>
              {weights.length >= 2 && (
                <div className="mb-3">
                  <AreaChart values={weights.map((w) => w.weightKg ?? 0)} labels={[weights[0].date.slice(5), weights[weights.length - 1].date.slice(5)]} height={110} showDots />
                </div>
              )}
              <div className="mb-3 flex flex-wrap items-center gap-2 text-[12.5px]">
                <span className="text-muted">Último registro: <strong className="text-ink">{latestWeight?.weightKg} kg</strong> em {latestWeight?.date.split('-').reverse().join('/')}</span>
                {prevWeight && (
                  <span className={`chip ${weightDiff <= 0 ? 'chip-soft' : ''}`}><TrendingUp size={11} /> {weightDiff > 0 ? '+' : ''}{weightDiff.toFixed(1).replace('.', ',')} kg</span>
                )}
              </div>
              <ul className="max-h-48 space-y-2 overflow-y-auto pr-1">
                {[...bodyMetrics].sort((a, b) => b.date.localeCompare(a.date)).map((m) => (
                  <li key={m.id} className="flex items-center justify-between gap-2 rounded-xl border border-line bg-surface px-3.5 py-2.5 text-[12.5px]">
                    <span className="text-muted">{m.date.split('-').reverse().join('/')}</span>
                    <span className="flex flex-wrap gap-1.5">
                      {m.weightKg != null && <span className="chip">{m.weightKg} kg</span>}
                      {m.waistCm != null && <span className="chip">Cintura {m.waistCm}</span>}
                      {m.armCm != null && <span className="chip">Braço {m.armCm}</span>}
                      {m.chestCm != null && <span className="chip">Peito {m.chestCm}</span>}
                      {m.thighCm != null && <span className="chip">Coxa {m.thighCm}</span>}
                    </span>
                    <button type="button" className="text-danger" aria-label="Remover medida" onClick={() => { removeBodyMetric(m.id); toast('Medida removida.'); }}><Trash2 size={14} /></button>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>
      </div>
    </div>
  );
}
