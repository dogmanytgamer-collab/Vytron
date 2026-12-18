import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Check, CheckCircle2, ChevronRight, Clock, Flame, HeartPulse, Play, SkipForward, Timer } from 'lucide-react';
import type { SessionExercise, SetLog, Workout, WorkoutSession as SessionType } from '@vytrons/types';
import { EXERCISE_BY_NAME, MODALITY_LABEL, TEMPLATES, calcPace, estimateCardioCalories, fmtClock, fmtDuration, templateToWorkout } from '@vytrons/core';
import { logSession, toast, useStore } from '../store';
import { Field, PageHeader, ProgressBar, Ring } from '../components/ui';

export default function WorkoutSession() {
  const { workoutId } = useParams();
  const navigate = useNavigate();
  const { data } = useStore();

  const resolved: Workout | null = useMemo(() => {
    if (!data || !workoutId) return null;
    if (workoutId.startsWith('tpl-')) {
      const tpl = TEMPLATES.find((t) => t.id === workoutId);
      return tpl ? templateToWorkout(tpl) : null;
    }
    return data.workouts.find((w) => w.id === workoutId) ?? null;
  }, [data, workoutId]);

  if (!data || !resolved) {
    return (
      <div className="anim-in">
        <PageHeader title="Treino não encontrado" subtitle="O treino pode ter sido excluído." />
        <Link to="/app/treinos" className="btn btn-primary btn-sm">Voltar para treinos</Link>
      </div>
    );
  }

  return resolved.modality === 'cardio' ? <CardioRunner workout={resolved} /> : <StrengthRunner workout={resolved} />;
}

/* ------------------------------------------------------------------ */
/* Execução de musculação / casa                                       */
/* ------------------------------------------------------------------ */

function StrengthRunner({ workout }: { workout: Workout }) {
  const navigate = useNavigate();
  const startedAtRef = useRef(new Date().toISOString());
  const startMsRef = useRef(Date.now());
  const [elapsed, setElapsed] = useState(0);
  const [index, setIndex] = useState(0);
  const [logs, setLogs] = useState<Record<number, SetLog[]>>({});
  const [rest, setRest] = useState(0);
  const [restTotal, setRestTotal] = useState(60);
  const [reps, setReps] = useState(workout.exercises[0]?.reps ?? 10);
  const [load, setLoad] = useState(workout.exercises[0]?.loadKg ?? 0);
  const [saved, setSaved] = useState<SessionType | null>(null);
  const [finishing, setFinishing] = useState(false);

  const ex = workout.exercises[index];
  const lib = ex ? EXERCISE_BY_NAME.get(ex.name) : undefined;
  const doneSets = logs[index] ?? [];
  const currentSet = doneSets.length;
  const isLastExercise = index === workout.exercises.length - 1;
  const totalSets = workout.exercises.reduce((a, e) => a + e.sets, 0);
  const completedSets = Object.values(logs).reduce((a, l) => a + l.length, 0);

  useEffect(() => {
    if (saved) return;
    const t = window.setInterval(() => setElapsed(Math.floor((Date.now() - startMsRef.current) / 1000)), 500);
    return () => window.clearInterval(t);
  }, [saved]);

  useEffect(() => {
    if (rest <= 0) return;
    const t = window.setTimeout(() => {
      if (rest <= 1) {
        setRest(0);
        toast('Descanso concluído. Próxima série!');
      } else {
        setRest(rest - 1);
      }
    }, 1000);
    return () => window.clearTimeout(t);
  }, [rest]);

  useEffect(() => {
    if (!ex) return;
    setReps(ex.reps);
    setLoad(ex.loadKg);
  }, [index, ex]);

  if (!ex) {
    return (
      <div className="anim-in">
        <PageHeader title="Treino sem exercícios" subtitle="Edite o treino para adicionar exercícios antes de iniciar." />
        <Link to="/app/treinos" className="btn btn-primary btn-sm">Voltar</Link>
      </div>
    );
  }

  function concludeSet() {
    if (currentSet >= ex.sets) return;
    const setLog: SetLog = { setNumber: currentSet + 1, reps: Math.max(1, Math.round(reps || 0)), loadKg: Math.max(0, load || 0) };
    setLogs((prev) => ({ ...prev, [index]: [...(prev[index] ?? []), setLog] }));
    if (currentSet + 1 < ex.sets && ex.restSec > 0) {
      setRestTotal(ex.restSec);
      setRest(ex.restSec);
    }
  }

  function nextExercise() {
    if (isLastExercise) {
      toast('Você está no último exercício. Finalize o treino quando terminar.', 'ok');
      return;
    }
    setRest(0);
    setIndex((i) => i + 1);
  }

  function finish() {
    if (completedSets === 0) {
      toast('Conclua ao menos uma série antes de finalizar.', 'err');
      return;
    }
    if (!window.confirm('Finalizar e salvar a sessão de treino?')) return;
    setFinishing(true);
    const exercises: SessionExercise[] = [];
    workout.exercises.forEach((e, i) => {
      const sets = logs[i] ?? [];
      if (sets.length) exercises.push({ name: e.name, sets });
    });
    const session = logSession({
      workoutId: workout.id.startsWith('tpl-') ? undefined : workout.id,
      name: workout.name,
      modality: workout.modality,
      startedAt: startedAtRef.current,
      durationSec: Math.max(1, elapsed),
      exercises,
    });
    setSaved(session);
    setFinishing(false);
  }

  if (saved) {
    return <Completion session={saved} onDone={() => navigate('/app/historico')} />;
  }

  return (
    <div className="anim-in mx-auto max-w-3xl">
      <div className="mb-4 flex items-center justify-between gap-3">
        <button
          type="button"
          className="btn btn-ghost btn-icon"
          aria-label="Voltar"
          onClick={() => {
            if (window.confirm('Sair do treino sem salvar?')) navigate('/app/treinos');
          }}
        >
          <ArrowLeft size={18} />
        </button>
        <div className="min-w-0 flex-1 text-center">
          <div className="truncate text-[14px] font-semibold">{workout.name}</div>
          <div className="text-[11.5px] text-muted">{MODALITY_LABEL[workout.modality]} · {fmtClock(elapsed)}</div>
        </div>
        <span className="chip chip-soft"><Clock size={12} /> {fmtClock(elapsed)}</span>
      </div>

      <div className="mb-4">
        <div className="mb-1.5 flex justify-between text-[11.5px] text-muted">
          <span>Exercício {index + 1} de {workout.exercises.length}</span>
          <span>{completedSets} de {totalSets} séries concluídas</span>
        </div>
        <ProgressBar value={completedSets ? (completedSets / totalSets) * 100 : 0} />
      </div>

      {rest > 0 && (
        <div className="card glow-lime mb-4 flex items-center gap-4 border-lime/40 p-4">
          <Ring value={(rest / Math.max(1, restTotal)) * 100} size={62} stroke={6} label={<span className="text-[15px] font-bold text-lime">{fmtClock(rest)}</span>} />
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5 text-[13.5px] font-semibold"><Timer size={15} className="text-lime" /> Descanso entre séries</div>
            <div className="text-[12px] text-muted">Respire fundo e prepare-se para a próxima série.</div>
          </div>
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setRest(0)}>Pular</button>
        </div>
      )}

      <section className="card p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-bold leading-tight tracking-tight">{ex.name}</h1>
            {lib && <p className="mt-1 text-[12px] text-muted">{lib.group} · {lib.equipment}</p>}
          </div>
          <span className="chip chip-lime shrink-0">{ex.sets} × {ex.reps}</span>
        </div>
        {lib && (
          <div className="mt-4 space-y-2 text-[13.5px] leading-relaxed">
            <p>{lib.instructions}</p>
            <p className="rounded-xl border border-line bg-surface px-3.5 py-2.5 text-[12.5px] text-muted"><strong className="text-ink">Cuidado:</strong> {lib.tips}</p>
          </div>
        )}

        {/* Séries registradas */}
        {doneSets.length > 0 && (
          <div className="mt-4 space-y-1.5">
            {doneSets.map((s) => (
              <div key={s.setNumber} className="flex items-center gap-2 rounded-xl border border-lime/25 bg-lime/[0.06] px-3.5 py-2 text-[13px]">
                <CheckCircle2 size={15} className="text-lime" />
                <span className="font-semibold">Série {s.setNumber}</span>
                <span className="text-muted">— {s.reps} repetições{s.loadKg > 0 ? ` · ${s.loadKg} kg` : ''}</span>
              </div>
            ))}
          </div>
        )}

        {currentSet < ex.sets ? (
          <div className="mt-5 rounded-2xl border border-line bg-surface p-4">
            <div className="mb-3 text-[13px] font-semibold">Série {currentSet + 1} de {ex.sets}</div>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Repetições">
                <input className="input" type="number" inputMode="numeric" min={1} value={reps} onChange={(e) => setReps(Number(e.target.value) || 0)} />
              </Field>
              <Field label="Carga (kg)">
                <input className="input" type="number" inputMode="decimal" min={0} step={0.5} value={load} onChange={(e) => setLoad(Number(e.target.value) || 0)} />
              </Field>
            </div>
            <button type="button" className="btn btn-primary btn-lg mt-4 w-full" onClick={concludeSet}>
              <Check size={18} /> Concluir série
            </button>
            {ex.restSec > 0 && <p className="mt-2 text-center text-[11.5px] text-muted">Descanso programado: {ex.restSec}s</p>}
          </div>
        ) : (
          <div className="mt-5 rounded-2xl border border-lime/30 bg-lime/[0.07] p-4 text-center">
            <CheckCircle2 size={26} className="mx-auto text-lime" />
            <div className="mt-2 text-[14px] font-semibold">Exercício concluído!</div>
            <p className="text-[12px] text-muted">{ex.sets} séries registradas.</p>
          </div>
        )}
      </section>

      {/* Lista de exercícios da sessão */}
      <section className="card mt-4 p-4">
        <h2 className="mb-2 text-[13px] font-semibold text-muted">Sequência do treino</h2>
        <div className="flex flex-wrap gap-1.5">
          {workout.exercises.map((e, i) => (
            <button
              key={e.id}
              type="button"
              onClick={() => { setRest(0); setIndex(i); }}
              className={`rounded-lg border px-2.5 py-1.5 text-[11.5px] font-medium transition ${
                i === index ? 'border-lime bg-lime/15 text-lime' : (logs[i]?.length ?? 0) >= e.sets ? 'border-lime/25 text-lime/80' : 'border-line text-muted'
              }`}
            >
              {i + 1}. {e.name}
            </button>
          ))}
        </div>
      </section>

      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        {!isLastExercise && (
          <button type="button" className="btn btn-dark flex-1" onClick={nextExercise}>
            <SkipForward size={16} /> Próximo exercício
          </button>
        )}
        <button type="button" className="btn btn-primary flex-1" onClick={finish} disabled={finishing || completedSets === 0}>
          <Check size={17} /> Finalizar treino
        </button>
      </div>
      {completedSets === 0 && <p className="mt-2 text-center text-[11.5px] text-muted">Conclua ao menos uma série para habilitar a finalização.</p>}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Execução de cardio                                                  */
/* ------------------------------------------------------------------ */

function CardioRunner({ workout }: { workout: Workout }) {
  const navigate = useNavigate();
  const startedAtRef = useRef(new Date().toISOString());
  const accumRef = useRef(0);
  const runStartRef = useRef(Date.now());
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(true);
  const [distance, setDistance] = useState('');
  const [calories, setCalories] = useState('');
  const [saved, setSaved] = useState<SessionType | null>(null);
  const exerciseName = workout.exercises[0]?.name ?? workout.name;

  useEffect(() => {
    if (!running || saved) return;
    runStartRef.current = Date.now();
    const t = window.setInterval(() => setElapsed(Math.floor((accumRef.current + (Date.now() - runStartRef.current)) / 1000)), 250);
    return () => {
      accumRef.current += Date.now() - runStartRef.current;
      window.clearInterval(t);
    };
  }, [running, saved]);

  function togglePause() {
    setRunning((r) => !r);
  }

  const distKm = Number(distance.replace(',', '.')) || 0;
  const estimated = estimateCardioCalories(exerciseName, elapsed);

  function finish() {
    if (elapsed < 1) {
      toast('Aguarde alguns segundos antes de finalizar.', 'err');
      return;
    }
    const session = logSession({
      workoutId: workout.id.startsWith('tpl-') ? undefined : workout.id,
      name: workout.name,
      modality: 'cardio',
      startedAt: startedAtRef.current,
      durationSec: elapsed,
      cardio: {
        activity: exerciseName,
        durationSec: elapsed,
        distanceKm: distKm > 0 ? distKm : undefined,
        calories: Number(calories) > 0 ? Number(calories) : undefined,
        speedKmh: distKm > 0 && elapsed > 0 ? Math.round((distKm / (elapsed / 3600)) * 10) / 10 : undefined,
        pace: distKm > 0 ? calcPace(distKm, elapsed) : undefined,
      },
    });
    setSaved(session);
  }

  if (saved) return <Completion session={saved} onDone={() => navigate('/app/historico')} />;

  return (
    <div className="anim-in mx-auto max-w-xl">
      <div className="mb-4 flex items-center justify-between">
        <button type="button" className="btn btn-ghost btn-icon" aria-label="Voltar" onClick={() => { if (window.confirm('Sair do cardio sem salvar?')) navigate('/app/treinos'); }}>
          <ArrowLeft size={18} />
        </button>
        <span className="chip chip-soft"><HeartPulse size={12} /> {MODALITY_LABEL.cardio}</span>
        <span className="w-10" />
      </div>

      <section className="card p-6 text-center">
        <div className="text-[12px] uppercase tracking-wider text-muted">{exerciseName}</div>
        <div className="mt-1 text-xl font-bold">{workout.name}</div>
        <div className="my-6 font-mono text-5xl font-bold tabular-nums tracking-tight">{fmtClock(elapsed)}</div>
        <div className="flex justify-center gap-2">
          <button type="button" className={`btn ${running ? 'btn-dark' : 'btn-primary'}`} onClick={togglePause}>
            {running ? 'Pausar' : <><Play size={15} fill="currentColor" /> Continuar</>}
          </button>
        </div>
        <p className="mt-2 text-[11.5px] text-muted">{running ? 'Atividade em andamento' : 'Atividade pausada'}</p>

        <div className="mt-6 grid grid-cols-2 gap-3 text-left">
          <Field label="Distância (km)">
            <input className="input" type="number" inputMode="decimal" min={0} step={0.01} placeholder="0,00" value={distance} onChange={(e) => setDistance(e.target.value)} />
          </Field>
          <Field label="Calorias (opcional)">
            <input className="input" type="number" inputMode="numeric" min={0} placeholder={`~${estimated}`} value={calories} onChange={(e) => setCalories(e.target.value)} />
          </Field>
        </div>
        <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-[11.5px] text-muted">
          <span className="chip"><Flame size={11} /> Estimativa: {estimated} kcal</span>
          {distKm > 0 && elapsed > 0 && <span className="chip">{calcPace(distKm, elapsed)}</span>}
          {distKm > 0 && elapsed > 0 && <span className="chip">{((distKm / elapsed) * 3600).toFixed(1).replace('.', ',')} km/h</span>}
        </div>
      </section>

      <button type="button" className="btn btn-primary btn-lg mt-4 w-full" onClick={finish}>
        <Check size={18} /> Finalizar e salvar cardio
      </button>
      <p className="mt-2 text-center text-[11.5px] text-muted">A distância é opcional. As calorias são estimadas automaticamente se você não informar.</p>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Conclusão                                                           */
/* ------------------------------------------------------------------ */

function Completion({ session, onDone }: { session: SessionType; onDone: () => void }) {
  return (
    <div className="anim-in mx-auto max-w-md">
      <section className="card glow-lime border-lime/40 p-6 text-center">
        <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-lime text-[#0b1006]">
          <Check size={32} strokeWidth={3} />
        </div>
        <h1 className="mt-4 text-2xl font-bold tracking-tight">Treino concluído!</h1>
        <p className="mt-1 text-sm text-muted">{session.name}</p>
        <div className="mt-6 grid grid-cols-3 gap-2">
          <div className="rounded-2xl border border-line bg-surface p-3">
            <Clock size={16} className="mx-auto text-lime" />
            <div className="mt-1.5 text-[15px] font-bold">{fmtDuration(session.durationSec)}</div>
            <div className="text-[10.5px] text-muted">Duração</div>
          </div>
          <div className="rounded-2xl border border-line bg-surface p-3">
            <Flame size={16} className="mx-auto text-lime" />
            <div className="mt-1.5 text-[15px] font-bold">{session.caloriesEst}</div>
            <div className="text-[10.5px] text-muted">kcal estimadas</div>
          </div>
          <div className="rounded-2xl border border-line bg-surface p-3">
            <ChevronRight size={16} className="mx-auto text-lime" />
            <div className="mt-1.5 text-[15px] font-bold">+{session.points}</div>
            <div className="text-[10.5px] text-muted">pontos</div>
          </div>
        </div>
        <div className="mt-6 flex flex-col gap-2">
          <button type="button" className="btn btn-primary btn-lg w-full" onClick={onDone}>Ver no histórico</button>
          <Link to="/app" className="btn btn-ghost w-full">Voltar ao início</Link>
        </div>
      </section>
    </div>
  );
}
