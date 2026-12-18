import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity, ArrowRight, Calculator, Droplets, Dumbbell, Flame, Pause, Play, RotateCcw, ShieldAlert, SkipForward, Timer, Trophy, Zap,
} from 'lucide-react';
import { EmptyState, PageHeader, ProgressBar, Tabs } from '../components/ui';
import { useStore } from '../store';
import {
  ACTIVITY_LEVELS, ENERGY_GOALS, HIIT_PRESETS, bestPersonalRecords, buildHiitPlan, calcEnergy, estimateOneRm, formatClock, oneRmTable,
  type EnergyGoal, type HiitConfig, type HiitPhase, type Sex,
} from '../lib/tools';

type ToolTab = 'hiit' | 'rm' | 'energia';

/* ------------------------------------------------------------------ */
/* Cronômetro HIIT                                                     */
/* ------------------------------------------------------------------ */

const PHASE_LABEL: Record<HiitPhase['kind'], string> = {
  prepare: 'Preparação',
  work: 'Trabalho',
  rest: 'Descanso',
};

const PHASE_TEXT: Record<HiitPhase['kind'], string> = {
  prepare: 'text-warn',
  work: 'text-lime',
  rest: 'text-info',
};

const PHASE_BAR: Record<HiitPhase['kind'], string> = {
  prepare: 'bg-warn',
  work: 'bg-lime',
  rest: 'bg-info',
};

function HiitTimer() {
  const [presetId, setPresetId] = useState('tabata');
  const [config, setConfig] = useState<HiitConfig>(HIIT_PRESETS[0].config);
  const plan = useMemo(() => buildHiitPlan(config), [config]);

  const [phaseIndex, setPhaseIndex] = useState(0);
  const [remaining, setRemaining] = useState(plan[0]?.seconds ?? 0);
  const [running, setRunning] = useState(false);
  const [finished, setFinished] = useState(false);

  const phaseIndexRef = useRef(0);
  const endAtRef = useRef<number | null>(null);
  const audioRef = useRef<AudioContext | null>(null);

  useEffect(() => {
    phaseIndexRef.current = phaseIndex;
  }, [phaseIndex]);

  function tone(freq: number, durationMs: number, delayMs = 0) {
    try {
      let ctx = audioRef.current;
      if (!ctx) {
        const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
        if (!Ctor) return;
        ctx = new Ctor();
        audioRef.current = ctx;
      }
      if (ctx.state === 'suspended') void ctx.resume();
      const start = ctx.currentTime + delayMs / 1000;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(0.2, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + durationMs / 1000);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + durationMs / 1000 + 0.03);
    } catch {
      /* som é opcional — o cronômetro continua funcionando */
    }
  }

  function cue(kind: HiitPhase['kind'] | 'done') {
    if (kind === 'work') {
      tone(880, 140);
      tone(1175, 160, 170);
    } else if (kind === 'rest') {
      tone(520, 220);
    } else if (kind === 'prepare') {
      tone(660, 160);
    } else {
      tone(784, 180);
      tone(988, 180, 200);
      tone(1319, 340, 400);
    }
  }

  // Relógio baseado em timestamp (não acumula atraso quando a aba fica em segundo plano).
  useEffect(() => {
    if (!running) return;
    const tick = () => {
      const endAt = endAtRef.current;
      if (endAt == null) return;
      const leftMs = endAt - Date.now();
      if (leftMs > 0) {
        setRemaining(Math.ceil(leftMs / 1000));
        return;
      }
      const next = phaseIndexRef.current + 1;
      if (next >= plan.length) {
        phaseIndexRef.current = Math.max(0, plan.length - 1);
        endAtRef.current = null;
        setRunning(false);
        setFinished(true);
        setRemaining(0);
        cue('done');
        return;
      }
      const phase = plan[next];
      phaseIndexRef.current = next;
      setPhaseIndex(next);
      setRemaining(phase.seconds);
      endAtRef.current = Date.now() + phase.seconds * 1000;
      cue(phase.kind);
    };
    const id = window.setInterval(tick, 200);
    return () => window.clearInterval(id);
  }, [running, plan]);

  useEffect(() => {
    return () => {
      const ctx = audioRef.current;
      audioRef.current = null;
      if (ctx) void ctx.close().catch(() => undefined);
    };
  }, []);

  const current = plan[Math.min(phaseIndex, plan.length - 1)] ?? { kind: 'work' as const, seconds: 0, round: 1 };
  const totalSec = useMemo(() => plan.reduce((sum, p) => sum + p.seconds, 0), [plan]);
  const elapsedSec = finished
    ? totalSec
    : plan.slice(0, phaseIndex).reduce((sum, p) => sum + p.seconds, 0) + Math.max(0, current.seconds - remaining);
  const pct = totalSec > 0 ? Math.min(100, (elapsedSec / totalSec) * 100) : 0;
  const nextPhase = plan[phaseIndex + 1];
  const totalRounds = plan.filter((p) => p.kind === 'work').length;

  function selectPreset(id: string) {
    const preset = HIIT_PRESETS.find((p) => p.id === id);
    if (!preset) return;
    applyConfig(preset.config, id);
  }

  function applyConfig(nextConfig: HiitConfig, nextPresetId = presetId) {
    const nextPlan = buildHiitPlan(nextConfig);
    setPresetId(nextPresetId);
    setConfig(nextConfig);
    setRunning(false);
    setFinished(false);
    endAtRef.current = null;
    phaseIndexRef.current = 0;
    setPhaseIndex(0);
    setRemaining(nextPlan[0]?.seconds ?? 0);
  }

  function updateCustom(patch: Partial<HiitConfig>) {
    applyConfig({ ...config, ...patch }, 'custom');
  }

  function startOrPause() {
    if (running) {
      const endAt = endAtRef.current;
      if (endAt != null) setRemaining(Math.max(1, Math.ceil((endAt - Date.now()) / 1000)));
      endAtRef.current = null;
      setRunning(false);
      return;
    }
    if (!plan.length) return;
    // Desbloqueia o áudio dentro do gesto do usuário.
    tone(660, 40);
    let idx = phaseIndexRef.current;
    let rem = remaining;
    if (finished || rem <= 0) {
      idx = 0;
      rem = plan[0].seconds;
      phaseIndexRef.current = 0;
      setPhaseIndex(0);
      setFinished(false);
      cue(plan[0].kind);
    }
    setRemaining(rem);
    endAtRef.current = Date.now() + rem * 1000;
    setRunning(true);
  }

  function reset() {
    setRunning(false);
    setFinished(false);
    endAtRef.current = null;
    phaseIndexRef.current = 0;
    setPhaseIndex(0);
    setRemaining(plan[0]?.seconds ?? 0);
  }

  function skip() {
    if (finished || !plan.length) return;
    const next = phaseIndexRef.current + 1;
    if (next >= plan.length) {
      setRunning(false);
      setFinished(true);
      endAtRef.current = null;
      setRemaining(0);
      return;
    }
    const phase = plan[next];
    phaseIndexRef.current = next;
    setPhaseIndex(next);
    setRemaining(phase.seconds);
    if (running) endAtRef.current = Date.now() + phase.seconds * 1000;
    cue(phase.kind);
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[1.08fr_0.92fr]">
      <section className="corner-ticks card flex flex-col overflow-hidden p-5 sm:p-7" aria-label="Cronômetro de intervalos">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="mono-label text-[9.5px] text-muted">Cronômetro de intervalos</span>
          <span className="chip">{HIIT_PRESETS.find((p) => p.id === presetId)?.name ?? 'Personalizado'}</span>
        </div>

        <div className="mt-7 flex flex-1 flex-col items-center justify-center text-center">
          <div className="flex items-center gap-2.5">
            <span className={`size-2 rounded-[2px] ${PHASE_BAR[current.kind]} ${running ? 'anim-pulse-soft' : ''}`} aria-hidden="true" />
            <span className={`mono-label text-[11px] ${PHASE_TEXT[current.kind]}`} aria-live="polite">
              {finished ? 'Concluído' : running ? PHASE_LABEL[current.kind] : remaining === current.seconds && phaseIndex === 0 ? 'Pronto para começar' : `Pausado · ${PHASE_LABEL[current.kind]}`}
            </span>
            <span className="size-2 rounded-[2px] opacity-0" aria-hidden="true" />
          </div>

          <div className={`num mt-3 text-[clamp(4.5rem,15vw,8.5rem)] font-bold leading-none tracking-tight ${finished ? 'text-lime' : PHASE_TEXT[current.kind]}`}>
            {formatClock(finished ? 0 : remaining)}
          </div>

          <div className="mt-3 text-[13.5px] text-muted">
            {finished ? (
              <span className="font-semibold text-lime">Treino concluído — {totalRounds} rounds finalizados.</span>
            ) : current.kind === 'prepare' ? (
              'Prepare-se: o primeiro round começa em instantes.'
            ) : (
              <>
                Round <span className="num font-semibold text-ink">{current.round}</span> de <span className="num">{totalRounds}</span>
                {nextPhase && (
                  <span className="ml-2 text-muted/80">· a seguir: {PHASE_LABEL[nextPhase.kind]} de {nextPhase.seconds}s</span>
                )}
              </>
            )}
          </div>

          <div className="mt-7 w-full max-w-md">
            <ProgressBar value={pct} />
            <div className="mt-2 flex justify-between text-[11px] text-muted">
              <span className="num">{formatClock(elapsedSec)} decorridos</span>
              <span className="num">{formatClock(totalSec)} no total</span>
            </div>
          </div>
        </div>

        <div className="mt-7 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          <button type="button" onClick={startOrPause} className={`btn btn-lg col-span-2 sm:col-span-1 ${running ? 'btn-dark' : 'btn-primary'}`}>
            {running ? <Pause size={18} /> : <Play size={18} />} {running ? 'Pausar' : finished ? 'Começar de novo' : remaining < current.seconds && phaseIndex > 0 ? 'Continuar' : 'Iniciar'}
          </button>
          <button type="button" onClick={reset} className="btn btn-dark btn-lg">
            <RotateCcw size={17} /> Reiniciar
          </button>
          <button type="button" onClick={skip} disabled={finished} className="btn btn-ghost btn-lg">
            <SkipForward size={17} /> Pular fase
          </button>
        </div>
      </section>

      <div className="space-y-4">
        <section className="card p-5 sm:p-6" aria-label="Escolha o protocolo">
          <h2 className="font-display text-[22px] font-extrabold uppercase leading-none tracking-[0.04em]">Protocolo</h2>
          <p className="mt-1.5 text-[13px] text-muted">Escolha um preset ou monte o seu intervalo. Alterar o protocolo reinicia o cronômetro.</p>
          <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
            {HIIT_PRESETS.map((p) => {
              const active = presetId === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => selectPreset(p.id)}
                  disabled={running}
                  aria-pressed={active}
                  className={`rounded-xl border px-3.5 py-3 text-left transition ${
                    active ? 'border-lime/55 bg-lime/[0.08]' : 'border-line bg-bg hover:border-line-strong'
                  } disabled:cursor-not-allowed disabled:opacity-60`}
                >
                  <span className={`block text-[14px] font-semibold ${active ? 'text-lime' : 'text-ink'}`}>{p.name}</span>
                  <span className="mt-0.5 block text-[11.5px] leading-snug text-muted">{p.desc}</span>
                </button>
              );
            })}
          </div>

          {presetId === 'custom' && (
            <div className="mt-5 grid grid-cols-2 gap-3 border-t border-line pt-5 sm:grid-cols-4">
              {[
                { key: 'prepareSec' as const, label: 'Preparação (s)', min: 0, max: 60 },
                { key: 'workSec' as const, label: 'Trabalho (s)', min: 5, max: 300 },
                { key: 'restSec' as const, label: 'Descanso (s)', min: 0, max: 300 },
                { key: 'rounds' as const, label: 'Rounds', min: 1, max: 60 },
              ].map((f) => (
                <label key={f.key} className="block">
                  <span className="label text-[9.5px]">{f.label}</span>
                  <input
                    className="input"
                    type="number"
                    inputMode="numeric"
                    min={f.min}
                    max={f.max}
                    value={config[f.key]}
                    onChange={(e) => updateCustom({ [f.key]: Number(e.target.value) })}
                    onBlur={(e) => updateCustom({ [f.key]: Number(e.target.value) })}
                  />
                </label>
              ))}
            </div>
          )}
        </section>

        <section className="card-soft p-5 text-[13px] leading-relaxed text-muted">
          <div className="flex items-center gap-2 font-semibold text-ink"><Timer size={16} className="text-lime" /> Como usar</div>
          <ul className="mt-2.5 space-y-1.5">
            <li className="flex gap-2"><span className="mt-[7px] size-1.5 shrink-0 rounded-full bg-lime" /> O aviso sonoro toca a cada troca de fase (trabalho, descanso e fim).</li>
            <li className="flex gap-2"><span className="mt-[7px] size-1.5 shrink-0 rounded-full bg-lime" /> O relógio usa o horário real do sistema, então continua correto mesmo se a tela apagar.</li>
            <li className="flex gap-2"><span className="mt-[7px] size-1.5 shrink-0 rounded-full bg-lime" /> Combine com exercícios de peso corporal ou bike/esteira na biblioteca.</li>
          </ul>
        </section>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* 1RM e cargas                                                        */
/* ------------------------------------------------------------------ */

function OneRmTool() {
  const { data } = useStore();
  const [load, setLoad] = useState('80');
  const [reps, setReps] = useState('5');

  const loadKg = Number(load.replace(',', '.'));
  const repCount = Math.round(Number(reps));
  const valid = Number.isFinite(loadKg) && loadKg > 0 && Number.isFinite(repCount) && repCount >= 1 && repCount <= 15;
  const oneRm = valid ? estimateOneRm(loadKg, repCount) : 0;
  const table = oneRmTable(oneRm);
  const records = bestPersonalRecords(data?.sessions ?? [], 6);

  return (
    <div className="space-y-4">
      <div className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
        <section className="card flex flex-col p-5 sm:p-6">
          <div className="flex items-center gap-2.5">
            <span className="flex size-10 items-center justify-center rounded-xl border border-lime/20 bg-lime/10 text-lime"><Calculator size={19} /></span>
            <div>
              <h2 className="font-display text-[24px] font-extrabold uppercase leading-none tracking-[0.03em]">Calculadora de 1RM</h2>
              <p className="mt-1 text-[12.5px] text-muted">Fórmula de Epley · carga × (1 + repetições ÷ 30)</p>
            </div>
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3">
            <label className="block">
              <span className="label">Carga levantada (kg)</span>
              <input
                className="input num"
                type="number"
                inputMode="decimal"
                min={1}
                step={0.5}
                value={load}
                onChange={(e) => setLoad(e.target.value)}
                aria-label="Carga levantada em quilogramas"
              />
            </label>
            <label className="block">
              <span className="label">Repetições (1–15)</span>
              <input
                className="input num"
                type="number"
                inputMode="numeric"
                min={1}
                max={15}
                value={reps}
                onChange={(e) => setReps(e.target.value)}
                aria-label="Número de repetições"
              />
            </label>
          </div>

          <div className="mt-6 flex flex-1 flex-col justify-center rounded-2xl border border-lime/30 bg-lime/[0.06] p-5 text-center">
            {valid ? (
              <>
                <div className="mono-label text-[9.5px] text-muted">Repetição máxima estimada</div>
                <div className="num mt-2 text-[clamp(2.8rem,7vw,4rem)] font-bold leading-none tracking-tight text-lime">
                  {oneRm.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} <span className="text-[22px] font-semibold text-ink/80">kg</span>
                </div>
                <div className="mt-2 text-[12.5px] text-muted">para {loadKg.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} kg × {repCount} {repCount === 1 ? 'repetição' : 'repetições'}</div>
              </>
            ) : (
              <p className="text-[13.5px] text-muted">Informe uma carga maior que zero e de 1 a 15 repetições para estimar o 1RM.</p>
            )}
          </div>

          <p className="mt-4 flex gap-2 text-[12px] leading-relaxed text-muted">
            <ShieldAlert size={15} className="mt-0.5 shrink-0 text-warn" />
            É uma estimativa matemática (mais precisa entre 1 e 10 repetições). Não substitui avaliação de um profissional de educação física.
          </p>
        </section>

        <section className="card p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-[24px] font-extrabold uppercase leading-none tracking-[0.03em]">Tabela de cargas</h2>
              <p className="mt-1 text-[12.5px] text-muted">Percentuais do 1RM estimado, arredondados para 0,5 kg.</p>
            </div>
            <span className="chip chip-soft shrink-0">% do 1RM</span>
          </div>

          {valid ? (
            <div className="mt-5 overflow-hidden rounded-xl border border-line bg-bg">
              <div className="hidden grid-cols-[96px_minmax(0,1fr)_minmax(0,1fr)_92px] gap-2 border-b border-line bg-surface px-4 py-2.5 sm:grid">
                <span className="mono-label whitespace-nowrap text-[9px] text-muted">Intensidade</span>
                <span className="mono-label whitespace-nowrap text-[9px] text-muted">Carga</span>
                <span className="mono-label whitespace-nowrap text-[9px] text-muted">Repetições alvo</span>
                <span className="mono-label whitespace-nowrap text-[9px] text-muted">Série</span>
              </div>
              {table.map((row) => (
                <div key={row.pct} className="grid grid-cols-[64px_minmax(0,1fr)_minmax(0,1fr)_auto] items-center gap-2 border-b border-line px-4 py-2.5 last:border-b-0 sm:grid-cols-[96px_minmax(0,1fr)_minmax(0,1fr)_92px]">
                  <span className={`num text-[13px] font-bold ${row.pct === 100 ? 'text-lime' : row.pct >= 80 ? 'text-ink' : 'text-muted'}`}>{row.pct}%</span>
                  <span className="num text-[14px] font-semibold text-ink">{row.kg.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} kg</span>
                  <span className="text-[13px] text-muted">{row.reps} reps</span>
                  <span className="mono-label text-right text-[9px] text-muted">{row.pct >= 85 ? 'Força' : row.pct >= 70 ? 'Hipertrofia' : 'Resistência'}</span>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-5 rounded-xl border border-line bg-bg px-4 py-6 text-center text-[13.5px] text-muted">Preencha os dados ao lado para ver a tabela.</p>
          )}
          <p className="mt-3 text-[12px] leading-relaxed text-muted">Use as faixas como referência inicial e ajuste conforme sua execução e recuperação.</p>
        </section>
      </div>

      <section className="card p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex size-10 items-center justify-center rounded-xl border border-lime/20 bg-lime/10 text-lime"><Trophy size={19} /></span>
            <div>
              <h2 className="font-display text-[24px] font-extrabold uppercase leading-none tracking-[0.03em]">Seus recordes pessoais</h2>
              <p className="mt-1 text-[12.5px] text-muted">Melhores marcas por exercício calculadas a partir das sessões registradas.</p>
            </div>
          </div>
          <span className="chip">{records.length > 0 ? `${records.length} exercício${records.length > 1 ? 's' : ''}` : 'Sem dados'}</span>
        </div>

        {records.length === 0 ? (
          <div className="mt-5">
            <EmptyState
              icon={Dumbbell}
              title="Nenhum recorde ainda"
              text="Conclua uma sessão de musculação registrando carga e repetições. Suas melhores marcas aparecerão aqui automaticamente."
              action={<Link to="/app/treinos" className="btn btn-primary">Ir para meus treinos <ArrowRight size={16} /></Link>}
            />
          </div>
        ) : (
          <ul className="mt-5 divide-y divide-line overflow-hidden rounded-xl border border-line bg-bg">
            {records.map((r, i) => (
              <li key={r.name} className="flex flex-wrap items-center gap-3 px-4 py-3.5">
                <span className={`num flex size-7 shrink-0 items-center justify-center rounded-lg border text-[11px] font-bold ${i === 0 ? 'border-lime bg-lime text-[#0a1002]' : 'border-line-strong text-muted'}`}>{i + 1}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[14.5px] font-semibold">{r.name}</span>
                  <span className="block text-[12px] text-muted">{new Date(r.date).toLocaleDateString('pt-BR')}</span>
                </span>
                <span className="text-right">
                  <span className="num block text-[13.5px] font-semibold text-ink">{r.loadKg.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} kg × {r.reps}</span>
                  <span className="mono-label block text-[8.5px] text-muted">1RM estimado</span>
                </span>
                <span className="num w-24 text-right text-[18px] font-bold text-lime">{r.oneRm.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} kg</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Energia e macros                                                    */
/* ------------------------------------------------------------------ */

function EnergyTool() {
  const { data, profile } = useStore();
  const lastWeight = data?.bodyMetrics.find((m) => typeof m.weightKg === 'number' && m.weightKg! > 0)?.weightKg;
  const [sex, setSex] = useState<Sex>('m');
  const [age, setAge] = useState('30');
  const [weight, setWeight] = useState(() => String(Math.round((lastWeight ?? 75) * 10) / 10));
  const [height, setHeight] = useState('175');
  const [activity, setActivity] = useState(1.55);
  const [goal, setGoal] = useState<EnergyGoal>('maintain');

  const weightKg = Number(weight.replace(',', '.'));
  const valid = Number.isFinite(weightKg) && weightKg >= 30 && weightKg <= 300 && Number.isFinite(Number(height)) && Number(height) >= 120;
  const result = useMemo(
    () => calcEnergy({ sex, age: Number(age), weightKg: weightKg || 75, heightCm: Number(height), activity, goal }),
    [sex, age, weightKg, height, activity, goal],
  );

  const results = [
    { icon: Flame, label: 'Taxa metabólica basal', value: result.bmr.toLocaleString('pt-BR'), unit: 'kcal/dia', hint: 'Energia para funções vitais em repouso.' },
    { icon: Activity, label: 'Gasto diário estimado', value: result.tdee.toLocaleString('pt-BR'), unit: 'kcal/dia', hint: 'TMB × nível de atividade selecionado.' },
    { icon: Zap, label: 'Meta calórica', value: result.targetKcal.toLocaleString('pt-BR'), unit: 'kcal/dia', hint: result.deltaKcal === 0 ? 'Manutenção do peso atual.' : `${result.deltaKcal > 0 ? '+' : ''}${result.deltaKcal} kcal em relação ao gasto.` },
    { icon: Droplets, label: 'Água sugerida', value: result.waterMl.toLocaleString('pt-BR'), unit: 'ml/dia', hint: 'Referência de 35 ml por kg de peso.' },
  ];

  const macroKcal = { protein: result.proteinG * 4, fat: result.fatG * 9, carbs: result.carbsG * 4 };
  const macroTotal = Math.max(1, macroKcal.protein + macroKcal.fat + macroKcal.carbs);
  const macros = [
    { key: 'protein', label: 'Proteínas', grams: result.proteinG, kcal: macroKcal.protein, pct: (macroKcal.protein / macroTotal) * 100, color: 'bg-lime', note: `${(result.proteinG / Math.max(1, weightKg || 75)).toFixed(1)} g/kg` },
    { key: 'carbs', label: 'Carboidratos', grams: result.carbsG, kcal: macroKcal.carbs, pct: (macroKcal.carbs / macroTotal) * 100, color: 'bg-lime/55', note: 'Fonte principal de energia para treinar' },
    { key: 'fat', label: 'Gorduras', grams: result.fatG, kcal: macroKcal.fat, pct: (macroKcal.fat / macroTotal) * 100, color: 'bg-line-strong', note: '25% das calorias totais' },
  ];

  return (
    <div className="grid gap-4 lg:grid-cols-[0.88fr_1.12fr]">
      <section className="card p-5 sm:p-6">
        <div className="flex items-center gap-2.5">
          <span className="flex size-10 items-center justify-center rounded-xl border border-lime/20 bg-lime/10 text-lime"><Zap size={19} /></span>
          <div>
            <h2 className="font-display text-[24px] font-extrabold uppercase leading-none tracking-[0.03em]">Seus dados</h2>
            <p className="mt-1 text-[12.5px] text-muted">Usamos a equação de Mifflin-St Jeor. O peso inicial vem do seu último registro corporal, se houver.</p>
          </div>
        </div>

        <div className="mt-6 space-y-4">
          <div>
            <span className="label">Sexo biológico</span>
            <div className="grid grid-cols-2 gap-2" role="group" aria-label="Sexo biológico">
              {([{ v: 'm' as const, l: 'Masculino' }, { v: 'f' as const, l: 'Feminino' }]).map((o) => (
                <button
                  key={o.v}
                  type="button"
                  onClick={() => setSex(o.v)}
                  aria-pressed={sex === o.v}
                  className={`rounded-xl border px-4 py-2.5 text-[13.5px] font-semibold transition ${sex === o.v ? 'border-lime bg-lime text-[#0a1002]' : 'border-line bg-bg text-muted hover:border-line-strong hover:text-ink'}`}
                >
                  {o.l}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <label className="block">
              <span className="label">Idade</span>
              <input className="input num" type="number" inputMode="numeric" min={14} max={100} value={age} onChange={(e) => setAge(e.target.value)} />
            </label>
            <label className="block">
              <span className="label">Peso (kg)</span>
              <input className="input num" type="number" inputMode="decimal" min={30} max={300} step={0.1} value={weight} onChange={(e) => setWeight(e.target.value)} />
            </label>
            <label className="block">
              <span className="label">Altura (cm)</span>
              <input className="input num" type="number" inputMode="numeric" min={120} max={230} value={height} onChange={(e) => setHeight(e.target.value)} />
            </label>
          </div>

          <label className="block">
            <span className="label">Nível de atividade</span>
            <select className="input" value={activity} onChange={(e) => setActivity(Number(e.target.value))}>
              {ACTIVITY_LEVELS.map((a) => (
                <option key={a.value} value={a.value}>{a.label} — {a.hint}</option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="label">Objetivo</span>
            <select className="input" value={goal} onChange={(e) => setGoal(e.target.value as EnergyGoal)}>
              {ENERGY_GOALS.map((g) => (
                <option key={g.value} value={g.value}>{g.label}{g.delta !== 0 ? ` (${g.delta > 0 ? '+' : ''}${g.delta} kcal)` : ''}</option>
              ))}
            </select>
          </label>

          {profile?.name && (
            <p className="rounded-xl border border-line bg-bg px-3.5 py-2.5 text-[12px] leading-relaxed text-muted">
              Olá, {profile.name.split(' ')[0]}. Ajuste os valores livremente — nada é enviado para fora do dispositivo.
            </p>
          )}
        </div>
      </section>

      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          {results.map((r) => (
            <div key={r.label} className="card p-4 sm:p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="mono-label text-[9px] text-muted">{r.label}</span>
                <r.icon size={16} className="shrink-0 text-lime" />
              </div>
              <div className="num mt-3 text-[30px] font-bold leading-none tracking-tight sm:text-[36px]">
                {valid ? r.value : '—'} <span className="text-[12px] font-medium text-muted">{r.unit}</span>
              </div>
              <p className="mt-2 text-[12px] leading-relaxed text-muted">{r.hint}</p>
            </div>
          ))}
        </div>

        <section className="card p-5 sm:p-6">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-[24px] font-extrabold uppercase leading-none tracking-[0.03em]">Distribuição de macros</h2>
              <p className="mt-1 text-[12.5px] text-muted">Sugestão inicial para {valid ? `${result.targetKcal.toLocaleString('pt-BR')} kcal` : 'a meta calórica'}.</p>
            </div>
            <span className="chip chip-soft shrink-0">Estimativa</span>
          </div>

          {!valid ? (
            <p className="mt-5 rounded-xl border border-warn/30 bg-warn/10 px-4 py-3 text-[13px] text-warn">Informe peso (30–300 kg) e altura (120–230 cm) válidos para calcular.</p>
          ) : (
            <>
              <div className="mt-5 flex h-2.5 overflow-hidden rounded-full bg-line" aria-hidden="true">
                {macros.map((m) => (
                  <div key={m.key} className={m.color} style={{ width: `${m.pct}%` }} />
                ))}
              </div>
              <ul className="mt-5 space-y-4">
                {macros.map((m) => (
                  <li key={m.key} className="flex items-center gap-4">
                    <span className={`size-3 shrink-0 rounded-[3px] ${m.color}`} aria-hidden="true" />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                        <span className="text-[14px] font-semibold">{m.label} <span className="ml-1 font-normal text-muted">· {Math.round(m.pct)}%</span></span>
                        <span className="num text-[15px] font-bold text-ink">{m.grams} g <span className="text-[11.5px] font-medium text-muted">· {Math.round(m.kcal)} kcal</span></span>
                      </div>
                      <div className="mt-1 text-[12px] text-muted">{m.note}</div>
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}

          <p className="mt-5 flex gap-2 border-t border-line pt-4 text-[12px] leading-relaxed text-muted">
            <ShieldAlert size={15} className="mt-0.5 shrink-0 text-warn" />
            Valores estimados para fins educativos. Necessidades individuais variam com genética, saúde, medicamentos e rotina. Consulte um nutricionista antes de mudanças alimentares.
          </p>
        </section>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Página                                                              */
/* ------------------------------------------------------------------ */

export default function Tools() {
  const [tab, setTab] = useState<ToolTab>('hiit');

  return (
    <div className="anim-in">
      <PageHeader
        kicker="Mais sistemas"
        title="Ferramentas de treino"
        subtitle="Cronômetro de intervalos, calculadora de 1RM com recordes pessoais e estimativa de energia e macros. Tudo calculado no seu dispositivo."
        action={<span className="chip chip-soft"><Timer size={12} /> Funciona offline</span>}
      />

      <Tabs<ToolTab>
        tabs={[
          { value: 'hiit', label: 'Cronômetro HIIT' },
          { value: 'rm', label: '1RM e cargas' },
          { value: 'energia', label: 'Energia e macros' },
        ]}
        value={tab}
        onChange={setTab}
      />

      {tab === 'hiit' && <HiitTimer />}
      {tab === 'rm' && <OneRmTool />}
      {tab === 'energia' && <EnergyTool />}
    </div>
  );
}
