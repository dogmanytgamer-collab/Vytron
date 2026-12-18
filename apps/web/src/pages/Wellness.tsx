import { useState } from 'react';
import { Droplets, Moon, Plus, Save, Sofa, Sun, Trash2 } from 'lucide-react';
import { WEEKDAYS_SHORT, fmtMinutes, parseISO, todayISO } from '@vytrons/core';
import { addSleep, addWater, removeSleep, setHydrationGoal, toast, updateProfile, useStore } from '../store';
import { EmptyState, Field, Modal, PageHeader, ProgressBar, Ring, SectionTitle } from '../components/ui';

export default function Wellness() {
  const { data } = useStore();
  const [customMl, setCustomMl] = useState('300');
  const [goalOpen, setGoalOpen] = useState(false);
  const [waterGoal, setWaterGoal] = useState('');
  const [sleepGoal, setSleepGoal] = useState('');
  const [sleepOpen, setSleepOpen] = useState(false);
  const [sleepHours, setSleepHours] = useState('8');
  const [sleepDate, setSleepDate] = useState(todayISO());
  const [sleepError, setSleepError] = useState('');

  if (!data) return null;
  const { profile, hydration, sleep } = data;
  const today = todayISO();
  const todayHydration = hydration.find((h) => h.date === today)?.ml ?? 0;
  const waterPct = Math.min(100, (todayHydration / Math.max(1, profile.hydrationGoalMl)) * 100);
  const remaining = Math.max(0, profile.hydrationGoalMl - todayHydration);

  const lastNight = sleep.find((s) => s.date === today);
  const sleepPct = lastNight ? Math.min(100, (lastNight.hours / Math.max(1, profile.sleepGoalH)) * 100) : 0;
  const sleepAvg = sleep.length ? sleep.reduce((a, s) => a + s.hours, 0) / sleep.length : 0;

  const dow = parseISO(today).getDay();
  const isRest = profile.restDays.includes(dow);
  const recentHydration = [...hydration].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 7);
  const recentSleep = [...sleep].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 7);
  const totalActiveSec = data.sessions.reduce((a, s) => a + s.durationSec, 0);

  function add(ml: number) {
    if (!ml || ml <= 0) return;
    const before = todayHydration;
    addWater(ml);
    if (before < profile.hydrationGoalMl && before + ml >= profile.hydrationGoalMl) {
      toast('Meta diária de hidratação alcançada!');
    } else {
      toast(`+${ml} ml registrados.`);
    }
  }

  function submitSleep() {
    setSleepError('');
    const res = addSleep(Number(sleepHours.replace(',', '.')), sleepDate);
    if (res.error) return setSleepError(res.error);
    toast('Sono registrado.');
    setSleepOpen(false);
  }

  return (
    <div className="anim-in">
      <PageHeader
        title="Bem-estar e recuperação"
        subtitle="Hidratação, sono e descanso como parte do treino. Ferramentas de acompanhamento — não substituem orientação profissional."
        action={
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => {
              setWaterGoal(String(profile.hydrationGoalMl));
              setSleepGoal(String(profile.sleepGoalH));
              setGoalOpen(true);
            }}
          >
            Ajustar metas
          </button>
        }
      />

      <div className="grid gap-5 lg:grid-cols-2">
        {/* Hidratação */}
        <section className="card p-5">
          <SectionTitle action={<span className="chip chip-soft"><Droplets size={12} /> Meta {profile.hydrationGoalMl} ml</span>}>Hidratação de hoje</SectionTitle>
          <div className="flex flex-col items-center gap-5 sm:flex-row">
            <Ring value={waterPct} size={128} stroke={11} sublabel="da meta diária" />
            <div className="min-w-0 flex-1 text-center sm:text-left">
              <div className="text-[26px] font-extrabold leading-none tracking-tight">
                {todayHydration} <span className="text-sm font-medium text-muted">/ {profile.hydrationGoalMl} ml</span>
              </div>
              <p className="mt-2 text-[12.5px] text-muted">
                {remaining === 0 ? 'Você bateu sua meta de hidratação hoje. Continue assim!' : `Faltam ${remaining} ml para alcançar sua meta de hoje.`}
              </p>
              <div className="mt-4 flex flex-wrap justify-center gap-2 sm:justify-start">
                {[200, 300, 500].map((ml) => (
                  <button key={ml} type="button" className="btn btn-dark btn-sm" onClick={() => add(ml)}>
                    <Plus size={14} /> {ml} ml
                  </button>
                ))}
              </div>
              <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                <label className="relative flex-1">
                  <span className="sr-only">Quantidade personalizada em ml</span>
                  <input className="input pr-12" type="number" inputMode="numeric" min={1} max={5000} placeholder="Outro valor" value={customMl} onChange={(e) => setCustomMl(e.target.value)} />
                  <span className="pointer-events-none absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-muted">ml</span>
                </label>
                <button
                  type="button"
                  className="btn btn-primary btn-sm shrink-0"
                  onClick={() => {
                    const n = Math.round(Number(customMl));
                    if (!Number.isFinite(n) || n <= 0 || n > 5000) return toast('Informe entre 1 e 5000 ml.', 'err');
                    add(n);
                  }}
                >
                  <Plus size={14} /> Adicionar
                </button>
              </div>
            </div>
          </div>

          {recentHydration.length > 0 && (
            <div className="mt-5 border-t border-line pt-4">
              <div className="mb-2 text-[12px] font-semibold text-muted">Últimos 7 dias</div>
              <ul className="space-y-1.5">
                {recentHydration.map((h) => (
                  <li key={h.id} className="flex items-center justify-between gap-3 text-[12.5px]">
                    <span className="w-14 text-muted">{h.date === today ? 'Hoje' : h.date.split('-').reverse().join('/')}</span>
                    <div className="flex flex-1 items-center gap-2">
                      <ProgressBar value={(h.ml / Math.max(1, profile.hydrationGoalMl)) * 100} className="h-1.5" />
                      <span className="w-16 text-right font-medium">{h.ml} ml</span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>

        {/* Sono */}
        <section className="card p-5">
          <SectionTitle action={<span className="chip chip-soft"><Moon size={12} /> Meta {profile.sleepGoalH}h</span>}>Sono</SectionTitle>
          <div className="flex flex-col items-center gap-5 sm:flex-row">
            <Ring
              value={sleepPct}
              size={128}
              stroke={11}
              color="#5bc0f8"
              label={<span className="text-xl font-bold">{lastNight ? `${lastNight.hours.toFixed(1).replace('.', ',')}h` : '—'}</span>}
              sublabel={lastNight ? 'noite registrada' : 'sem registro'}
            />
            <div className="min-w-0 flex-1 text-center sm:text-left">
              <div className="text-[15px] font-semibold">
                {lastNight ? (lastNight.hours >= profile.sleepGoalH ? 'Meta de sono atingida' : 'Abaixo da meta de sono') : 'Como foi sua noite?'}
              </div>
              <p className="mt-1 text-[12.5px] leading-relaxed text-muted">
                {lastNight
                  ? `Você dormiu ${lastNight.hours.toFixed(1).replace('.', ',')}h na noite registrada em ${lastNight.date.split('-').reverse().join('/')} para uma meta de ${profile.sleepGoalH}h.`
                  : `Registre suas horas de sono para acompanhar a recuperação. Sua meta é de ${profile.sleepGoalH} horas por noite.`}
              </p>
              {sleep.length > 0 && (
                <p className="mt-2 text-[12px] text-muted">
                  Média dos registros: <strong className="text-ink">{sleepAvg.toFixed(1).replace('.', ',')}h</strong> em {sleep.length} {sleep.length === 1 ? 'noite' : 'noites'}.
                </p>
              )}
              <button
                type="button"
                className="btn btn-primary btn-sm mt-4"
                onClick={() => {
                  setSleepHours(lastNight ? String(lastNight.hours) : String(profile.sleepGoalH));
                  setSleepDate(today);
                  setSleepError('');
                  setSleepOpen(true);
                }}
              >
                <Plus size={14} /> {lastNight ? 'Atualizar sono de hoje' : 'Registrar sono'}
              </button>
            </div>
          </div>

          {recentSleep.length > 0 && (
            <div className="mt-5 border-t border-line pt-4">
              <div className="mb-2 text-[12px] font-semibold text-muted">Últimos registros</div>
              <ul className="space-y-2">
                {recentSleep.map((s) => (
                  <li key={s.id} className="flex items-center gap-3 rounded-xl border border-line bg-surface px-3.5 py-2.5 text-[12.5px]">
                    <Moon size={14} className="shrink-0 text-[#5bc0f8]" />
                    <span className="text-muted">{s.date.split('-').reverse().join('/')}</span>
                    <span className="ml-auto font-semibold">{s.hours.toFixed(1).replace('.', ',')}h</span>
                    <button
                      type="button"
                      className="btn btn-ghost btn-icon !border-0 !p-1.5 text-danger"
                      aria-label={`Remover registro de sono de ${s.date}`}
                      onClick={() => {
                        if (window.confirm(`Remover o registro de sono de ${s.date.split('-').reverse().join('/')}?`)) {
                          removeSleep(s.id);
                          toast('Registro de sono removido.');
                        }
                      }}
                    >
                      <Trash2 size={14} />
                    </button>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-[11px] text-muted">Para corrigir um dia, registre novamente a mesma data — o valor anterior é substituído.</p>
            </div>
          )}
        </section>
      </div>

      {/* Descanso */}
      <section className="card mt-5 p-5">
        <SectionTitle action={<span className="flex items-center gap-1.5 text-[12px] text-muted"><Sun size={14} className="text-lime" /> Hoje: {WEEKDAYS_SHORT[dow]}</span>}>Descanso e recuperação</SectionTitle>
        <div className="grid gap-4 md:grid-cols-[1.1fr_1fr] md:items-center">
          <div className={`flex items-start gap-4 rounded-2xl border p-4 ${isRest ? 'border-lime/30 bg-lime/[0.06]' : 'border-line bg-surface'}`}>
            <span className={`flex size-11 shrink-0 items-center justify-center rounded-2xl ${isRest ? 'bg-lime text-[#0b1006]' : 'bg-lime/10 text-lime'}`}>
              <Sofa size={20} />
            </span>
            <div>
              <h3 className="text-[14.5px] font-semibold">{isRest ? 'Hoje é dia de descanso programado' : 'Hoje é dia de treino na sua rotina'}</h3>
              <p className="mt-1 text-[12.5px] leading-relaxed text-muted">
                {isRest
                  ? 'Dias de descanso são neutros para a sua sequência de disciplina: você não perde a sequência ao descansar conforme o planejado.'
                  : 'Se hoje não puder treinar, não é preciso compensar com exageros. Ouça seu corpo e retome na próxima janela.'}
              </p>
            </div>
          </div>
          <div>
            <div className="mb-2 text-[12px] font-semibold text-muted">Sua semana planejada</div>
            <div className="grid grid-cols-7 gap-1.5">
              {[1, 2, 3, 4, 5, 6, 0].map((d) => {
                const training = !profile.restDays.includes(d);
                const active = d === dow;
                return (
                  <div
                    key={d}
                    className={`flex flex-col items-center gap-1 rounded-xl border px-1 py-2.5 text-center text-[10.5px] font-semibold ${
                      training ? 'border-lime/30 bg-lime/10 text-lime' : 'border-line bg-surface text-muted'
                    } ${active ? 'ring-2 ring-lime/40' : ''}`}
                    title={training ? 'Dia de treino' : 'Descanso programado'}
                  >
                    <span>{WEEKDAYS_SHORT[d]}</span>
                    <span className="font-bold">{training ? 'Treino' : 'Rest'}</span>
                  </div>
                );
              })}
            </div>
            <p className="mt-2 text-[11px] text-muted">
              {profile.daysPerWeek} {profile.daysPerWeek === 1 ? 'dia de treino' : 'dias de treino'} por semana · ajuste no seu perfil. Tempo ativo total registrado: {fmtMinutes(totalActiveSec)}.
            </p>
          </div>
        </div>
        {hydration.length === 0 && sleep.length === 0 && (
          <div className="mt-4">
            <EmptyState icon={Droplets} title="Comece registrando seus hábitos" text="Hidratação e sono complementam seus treinos e ajudam a manter a constância." />
          </div>
        )}
      </section>

      {/* Modal metas */}
      <Modal
        open={goalOpen}
        onClose={() => setGoalOpen(false)}
        title="Metas de bem-estar"
        footer={
          <div className="flex justify-end gap-2">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setGoalOpen(false)}>Cancelar</button>
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => {
                const w = Math.round(Number(waterGoal));
                const s = Number(String(sleepGoal).replace(',', '.'));
                if (!Number.isFinite(w) || w < 250 || w > 10000) return toast('Informe a meta de água entre 250 e 10000 ml.', 'err');
                if (!Number.isFinite(s) || s < 4 || s > 14) return toast('Informe a meta de sono entre 4 e 14 horas.', 'err');
                setHydrationGoal(w);
                updateProfile({ sleepGoalH: Math.round(s * 10) / 10 });
                toast('Metas atualizadas.');
                setGoalOpen(false);
              }}
            >
              <Save size={15} /> Salvar metas
            </button>
          </div>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Meta diária de água (ml)">
            <input className="input" type="number" inputMode="numeric" min={250} max={10000} step={50} value={waterGoal} onChange={(e) => setWaterGoal(e.target.value)} />
          </Field>
          <Field label="Meta de sono (horas por noite)">
            <input className="input" type="number" inputMode="decimal" min={4} max={14} step={0.5} value={sleepGoal} onChange={(e) => setSleepGoal(e.target.value)} />
          </Field>
        </div>
        <p className="mt-4 text-[12px] leading-relaxed text-muted">As metas são apenas referências pessoais de acompanhamento. Necessidades individuais variam — consulte um profissional de saúde para orientações específicas.</p>
      </Modal>

      {/* Modal sono */}
      <Modal
        open={sleepOpen}
        onClose={() => setSleepOpen(false)}
        title="Registrar sono"
        footer={
          <div className="flex justify-end gap-2">
            <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSleepOpen(false)}>Cancelar</button>
            <button type="button" className="btn btn-primary btn-sm" onClick={submitSleep}><Save size={15} /> Salvar registro</button>
          </div>
        }
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Data da noite" hint="Registrar novamente a mesma data substitui o valor.">
            <input className="input" type="date" max={todayISO()} value={sleepDate} onChange={(e) => setSleepDate(e.target.value || todayISO())} />
          </Field>
          <Field label="Horas de sono">
            <input className="input" type="number" inputMode="decimal" min={0.5} max={24} step={0.5} value={sleepHours} onChange={(e) => setSleepHours(e.target.value)} />
          </Field>
        </div>
        {sleepError && <p className="mt-3 rounded-xl border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-[13px] text-danger">{sleepError}</p>}
      </Modal>
    </div>
  );
}
