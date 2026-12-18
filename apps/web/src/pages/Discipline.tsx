import { useState } from 'react';
import { CalendarCheck, ChevronLeft, ChevronRight, Flame, Plus, Star, Target, Trash2, Trophy } from 'lucide-react';
import type { GoalType } from '@vytrons/types';
import { WEEKDAYS_SHORT, computeDiscipline, fmtDayMonth, fmtDuration, fmtMonthYear, goalProgress, monthMatrix, parseISO, toISO, todayISO } from '@vytrons/core';
import { addGoal, removeGoal, toast, useStore } from '../store';
import { EmptyState, Field, Modal, PageHeader, ProgressBar, SectionTitle, StatCard } from '../components/ui';

const GOAL_TYPES: { value: GoalType; label: string; placeholder: string; unit: string; hint: string }[] = [
  { value: 'treinos_semana', label: 'Treinos por semana', placeholder: 'Ex.: Treinar 4 vezes por semana', unit: 'treinos', hint: 'Conta todas as sessões concluídas na semana.' },
  { value: 'cardio_semana', label: 'Cardio por semana', placeholder: 'Ex.: Realizar 2 sessões de cardio', unit: 'sessões', hint: 'Conta sessões de cardio na semana.' },
  { value: 'rotina', label: 'Rotinas criadas', placeholder: 'Ex.: Montar 3 rotinas personalizadas', unit: 'rotinas', hint: 'Conta suas rotinas personalizadas salvas.' },
  { value: 'peso', label: 'Meta de peso', placeholder: 'Ex.: Atingir 72 kg', unit: 'kg', hint: 'Acompanhe pelo registro de medidas corporais nas estatísticas.' },
];

export default function Discipline() {
  const { data } = useStore();
  const [calDate, setCalDate] = useState(() => {
    const n = new Date();
    return { y: n.getFullYear(), m: n.getMonth() };
  });
  const [selectedDay, setSelectedDay] = useState(todayISO());
  const [addOpen, setAddOpen] = useState(false);
  const [type, setType] = useState<GoalType>('treinos_semana');
  const [label, setLabel] = useState('');
  const [target, setTarget] = useState('3');
  const [formError, setFormError] = useState('');
  if (!data) return null;
  const { profile, sessions, goals, workouts, bodyMetrics } = data;
  const today = todayISO();
  const disc = computeDiscipline(sessions, profile.restDays, profile.createdAt);
  const weeks = monthMatrix(calDate.y, calDate.m);
  const daySessions = sessions.filter((s) => toISO(new Date(s.finishedAt)) === selectedDay);
  const selectedRest = profile.restDays.includes(parseISO(selectedDay).getDay());
  const typeMeta = GOAL_TYPES.find((g) => g.value === type)!;

  function submitGoal() {
    setFormError('');
    const t = Number(target);
    if (type === 'peso' && (!Number.isFinite(t) || t < 20 || t > 400)) return setFormError('Informe um peso entre 20 e 400 kg.');
    const finalLabel = label.trim() || (type === 'peso' ? `Atingir ${t} kg` : type === 'treinos_semana' ? `Treinar ${t}x por semana` : type === 'cardio_semana' ? `Realizar ${t} sessões de cardio` : `Criar ${t} rotinas personalizadas`);
    const res = addGoal(type, finalLabel, t);
    if (res.error) return setFormError(res.error);
    toast('Meta adicionada.');
    setAddOpen(false);
    setLabel('');
    setTarget('3');
  }

  return (
    <div className="anim-in">
      <PageHeader
        title="Disciplina"
        subtitle="Consistência construída dia após dia — sem penalizar seus dias de descanso."
        action={<button type="button" className="btn btn-primary btn-sm" onClick={() => setAddOpen(true)}><Plus size={15} /> Nova meta</button>}
      />

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard icon={Flame} label="Sequência atual" value={`${disc.current} ${disc.current === 1 ? 'dia' : 'dias'}`} hint="Dias ativos consecutivos" accent />
        <StatCard icon={Trophy} label="Melhor sequência" value={`${disc.best} dias`} hint="Seu recorde de consistência" />
        <StatCard icon={CalendarCheck} label="Dias ativos" value={String(disc.totalActiveDays)} hint="Total de dias com atividade" />
        <StatCard icon={Star} label="Pontuação" value={String(disc.points)} hint="10 pts por sessão + bônus" />
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.2fr_1fr]">
        {/* Calendário */}
        <section className="card p-5">
          <div className="mb-3 flex items-center justify-between">
            <h2 className="text-[15px] font-semibold">{fmtMonthYear(calDate.y, calDate.m)}</h2>
            <div className="flex gap-1">
              <button type="button" className="btn btn-ghost btn-icon" aria-label="Mês anterior" onClick={() => setCalDate(({ y, m }) => ({ y: m === 0 ? y - 1 : y, m: m === 0 ? 11 : m - 1 }))}><ChevronLeft size={16} /></button>
              <button type="button" className="btn btn-ghost btn-icon" aria-label="Próximo mês" onClick={() => setCalDate(({ y, m }) => ({ y: m === 11 ? y + 1 : y, m: m === 11 ? 0 : m + 1 }))}><ChevronRight size={16} /></button>
            </div>
          </div>
          <div className="grid grid-cols-7 gap-1.5 text-center text-[10.5px] font-medium text-muted">
            {WEEKDAYS_SHORT.map((d) => <span key={d} className="py-1">{d.slice(0, 3)}</span>)}
          </div>
          <div className="mt-1 space-y-1.5">
            {weeks.map((week, wi) => (
              <div key={wi} className="grid grid-cols-7 gap-1.5">
                {week.map((iso, di) => {
                  if (!iso) return <span key={di} />;
                  const list = disc.activeDays.get(iso);
                  const rest = profile.restDays.includes(parseISO(iso).getDay());
                  const future = iso > today;
                  const isSel = iso === selectedDay;
                  return (
                    <button
                      key={iso}
                      type="button"
                      onClick={() => setSelectedDay(iso)}
                      className={`relative flex aspect-square items-center justify-center rounded-xl border text-[12px] font-semibold transition ${
                        list?.length
                          ? list.some((s) => s.modality === 'cardio') && !list.some((s) => s.modality !== 'cardio')
                            ? 'border-lime/50 bg-lime/25 text-lime'
                            : 'border-lime bg-lime text-[#0b1006]'
                          : rest
                            ? 'border-line bg-surface text-muted'
                            : future
                              ? 'border-transparent text-muted/40'
                              : 'border-line/60 text-muted'
                      } ${iso === today ? 'ring-2 ring-lime/50 ring-offset-2 ring-offset-card' : ''} ${isSel ? 'outline outline-2 outline-offset-2 outline-[#F2F5F2]/50' : ''}`}
                      aria-label={iso}
                      aria-pressed={isSel}
                    >
                      {parseISO(iso).getDate()}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
          <div className="mt-4 flex flex-wrap gap-3 text-[10.5px] text-muted">
            <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-lime" /> Treino concluído</span>
            <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-lime/25 ring-1 ring-lime/50" /> Só cardio</span>
            <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm border border-line bg-surface" /> Descanso programado</span>
            <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-sm border border-line" /> Sem atividade</span>
          </div>

          <div className="mt-4 rounded-2xl border border-line bg-surface p-4">
            <div className="text-[12px] font-semibold text-muted">{fmtDayMonth(selectedDay)} · {WEEKDAYS_SHORT[parseISO(selectedDay).getDay()]}</div>
            {daySessions.length > 0 ? (
              <ul className="mt-2 space-y-2">
                {daySessions.map((s) => (
                  <li key={s.id} className="flex items-center justify-between gap-2 text-[13px]">
                    <span className="min-w-0 truncate font-medium">{s.name}</span>
                    <span className="shrink-0 text-muted">{fmtDuration(s.durationSec)} · +{s.points} pts</span>
                  </li>
                ))}
              </ul>
            ) : selectedRest ? (
              <p className="mt-1 text-[12.5px] text-muted">Descanso programado. Aproveite para recuperar as energias.</p>
            ) : (
              <p className="mt-1 text-[12.5px] text-muted">Sem atividade registrada neste dia.</p>
            )}
          </div>
        </section>

        {/* Metas */}
        <section className="card p-5">
          <SectionTitle action={<span className="text-[12px] text-muted">{goals.length} {goals.length === 1 ? 'meta' : 'metas'}</span>}>Minhas metas</SectionTitle>
          {goals.length === 0 ? (
            <EmptyState icon={Target} title="Nenhuma meta definida" text="Crie metas semanais de treino, cardio ou de peso para acompanhar seu progresso." action={<button type="button" className="btn btn-primary btn-sm" onClick={() => setAddOpen(true)}><Plus size={14} /> Nova meta</button>} />
          ) : (
            <ul className="space-y-3">
              {goals.map((g) => {
                const p = goalProgress(g, sessions, workouts, bodyMetrics);
                return (
                  <li key={g.id} className="rounded-2xl border border-line bg-surface p-3.5">
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="text-[13.5px] font-semibold">{g.label}</div>
                        <div className="mt-0.5 text-[11.5px] text-muted">
                          {g.type === 'peso'
                            ? p.current > 0 ? `Peso atual: ${p.current} kg · Meta: ${g.target} kg` : `Meta: ${g.target} kg — registre seu peso nas estatísticas`
                            : `${p.current} de ${p.target} ${g.type === 'cardio_semana' ? 'nesta semana' : g.type === 'rotina' ? 'rotinas' : 'nesta semana'}`}
                        </div>
                      </div>
                      <button type="button" className="btn btn-ghost btn-icon !p-1.5 text-danger" aria-label={`Remover meta ${g.label}`} onClick={() => { removeGoal(g.id); toast('Meta removida.'); }}><Trash2 size={15} /></button>
                    </div>
                    {g.type !== 'peso' ? (
                      <div className="mt-2.5 flex items-center gap-2">
                        <ProgressBar value={p.pct} className="flex-1" />
                        {p.done && <span className="chip chip-soft">Concluída</span>}
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
          <p className="mt-4 text-[11.5px] leading-relaxed text-muted">Metas semanais são reavaliadas a cada nova semana. As notificações de meta alcançada são emitidas uma vez por semana para cada meta.</p>
        </section>
      </div>

      <Modal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        title="Nova meta"
        footer={
          <div className="flex justify-end gap-2">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setAddOpen(false)}>Cancelar</button>
            <button type="button" className="btn btn-primary btn-sm" onClick={submitGoal}>Salvar meta</button>
          </div>
        }
      >
        <div className="space-y-4">
          <Field label="Tipo de meta">
            <select className="input" value={type} onChange={(e) => { setType(e.target.value as GoalType); setLabel(''); }}>
              {GOAL_TYPES.map((g) => <option key={g.value} value={g.value}>{g.label}</option>)}
            </select>
          </Field>
          <Field label="Descrição" hint={typeMeta.hint}>
            <input className="input" placeholder={typeMeta.placeholder} value={label} onChange={(e) => setLabel(e.target.value)} maxLength={70} />
          </Field>
          <Field label={`Valor alvo (${typeMeta.unit})`}>
            <input className="input" type="number" min={0} step={type === 'peso' ? 0.1 : 1} value={target} onChange={(e) => setTarget(e.target.value)} />
          </Field>
          {formError && <p className="rounded-xl border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-[13px] text-danger">{formError}</p>}
        </div>
      </Modal>
    </div>
  );
}
