import type { WorkoutSession } from '@vytrons/types';

/* ------------------------------------------------------------------ */
/* Cronômetro HIIT                                                     */
/* ------------------------------------------------------------------ */

export interface HiitConfig {
  prepareSec: number;
  workSec: number;
  restSec: number;
  rounds: number;
}

export interface HiitPhase {
  kind: 'prepare' | 'work' | 'rest';
  seconds: number;
  round: number; // 1..rounds (0 para preparação)
}

export const HIIT_PRESETS: { id: string; name: string; desc: string; config: HiitConfig }[] = [
  { id: 'tabata', name: 'Tabata', desc: '20 s trabalho · 10 s descanso · 8 rounds', config: { prepareSec: 10, workSec: 20, restSec: 10, rounds: 8 } },
  { id: 'hiit', name: 'HIIT 40/20', desc: '40 s trabalho · 20 s descanso · 10 rounds', config: { prepareSec: 10, workSec: 40, restSec: 20, rounds: 10 } },
  { id: 'forca', name: 'Força metabólica', desc: '45 s trabalho · 15 s descanso · 12 rounds', config: { prepareSec: 10, workSec: 45, restSec: 15, rounds: 12 } },
  { id: 'custom', name: 'Personalizado', desc: 'Defina preparação, trabalho, descanso e rounds', config: { prepareSec: 10, workSec: 30, restSec: 15, rounds: 8 } },
];

export function clampInt(value: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(value)) return fallback;
  return Math.min(max, Math.max(min, Math.round(value)));
}

/** Monta a sequência de fases: preparação, e para cada round trabalho + descanso (sem descanso após o último). */
export function buildHiitPlan(config: HiitConfig): HiitPhase[] {
  const prepareSec = clampInt(config.prepareSec, 0, 60, 10);
  const workSec = clampInt(config.workSec, 5, 300, 30);
  const restSec = clampInt(config.restSec, 0, 300, 15);
  const rounds = clampInt(config.rounds, 1, 60, 8);
  const phases: HiitPhase[] = [];
  if (prepareSec > 0) phases.push({ kind: 'prepare', seconds: prepareSec, round: 0 });
  for (let round = 1; round <= rounds; round++) {
    phases.push({ kind: 'work', seconds: workSec, round });
    if (round < rounds && restSec > 0) phases.push({ kind: 'rest', seconds: restSec, round });
  }
  return phases;
}

export function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.round(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  const mm = String(minutes).padStart(2, '0');
  const ss = String(seconds).padStart(2, '0');
  return hours > 0 ? `${hours}:${mm}:${ss}` : `${mm}:${ss}`;
}

/* ------------------------------------------------------------------ */
/* 1RM estimado (Epley)                                                */
/* ------------------------------------------------------------------ */

export interface OneRmRow {
  pct: number;
  kg: number;
  reps: string;
}

const REP_GUIDE: Record<number, string> = {
  100: '1',
  95: '1–2',
  90: '3–4',
  85: '5–6',
  80: '7–8',
  75: '10',
  70: '12',
  65: '15',
  60: '18–20',
};

/** 1RM estimado pela fórmula de Epley: carga × (1 + repetições ÷ 30). */
export function estimateOneRm(loadKg: number, reps: number): number {
  if (!Number.isFinite(loadKg) || loadKg <= 0) return 0;
  if (!Number.isFinite(reps) || reps <= 1) return Math.round(loadKg * 10) / 10;
  const safeReps = Math.min(20, Math.round(reps));
  return Math.round(loadKg * (1 + safeReps / 30) * 10) / 10;
}

export function oneRmTable(oneRm: number): OneRmRow[] {
  if (!Number.isFinite(oneRm) || oneRm <= 0) return [];
  return [100, 95, 90, 85, 80, 75, 70, 65, 60].map((pct) => ({
    pct,
    kg: Math.max(0.5, Math.round(((oneRm * pct) / 100) * 2) / 2),
    reps: REP_GUIDE[pct] ?? '',
  }));
}

export interface PersonalRecord {
  name: string;
  loadKg: number;
  reps: number;
  oneRm: number;
  date: string;
}

/** Melhores marcas por exercício a partir do histórico de sessões (carga × repetições registradas). */
export function bestPersonalRecords(sessions: WorkoutSession[], limit = 5): PersonalRecord[] {
  const best = new Map<string, PersonalRecord>();
  for (const session of sessions) {
    if (!session.exercises?.length) continue;
    for (const exercise of session.exercises) {
      const name = exercise.name.trim();
      if (!name) continue;
      for (const set of exercise.sets) {
        if (!Number.isFinite(set.loadKg) || set.loadKg <= 0) continue;
        if (!Number.isFinite(set.reps) || set.reps <= 0) continue;
        const oneRm = estimateOneRm(set.loadKg, set.reps);
        const current = best.get(name.toLowerCase());
        if (!current || oneRm > current.oneRm) {
          best.set(name.toLowerCase(), { name, loadKg: set.loadKg, reps: set.reps, oneRm, date: session.finishedAt });
        }
      }
    }
  }
  return [...best.values()].sort((a, b) => b.oneRm - a.oneRm).slice(0, limit);
}

/* ------------------------------------------------------------------ */
/* Gasto energético e macros (Mifflin-St Jeor)                         */
/* ------------------------------------------------------------------ */

export type Sex = 'm' | 'f';
export type EnergyGoal = 'cut' | 'maintain' | 'gain';

export interface EnergyInput {
  sex: Sex;
  age: number;
  weightKg: number;
  heightCm: number;
  activity: number;
  goal: EnergyGoal;
}

export interface EnergyResult {
  bmr: number;
  tdee: number;
  targetKcal: number;
  deltaKcal: number;
  proteinG: number;
  fatG: number;
  carbsG: number;
  waterMl: number;
}

export const ACTIVITY_LEVELS: { value: number; label: string; hint: string }[] = [
  { value: 1.2, label: 'Sedentário', hint: 'Pouco ou nenhum exercício' },
  { value: 1.375, label: 'Leve', hint: '1–3 treinos por semana' },
  { value: 1.55, label: 'Moderado', hint: '3–5 treinos por semana' },
  { value: 1.725, label: 'Intenso', hint: '6–7 treinos por semana' },
  { value: 1.9, label: 'Muito intenso', hint: 'Treinos diários ou trabalho físico' },
];

export const ENERGY_GOALS: { value: EnergyGoal; label: string; delta: number }[] = [
  { value: 'cut', label: 'Perder gordura', delta: -400 },
  { value: 'maintain', label: 'Manter peso', delta: 0 },
  { value: 'gain', label: 'Ganhar massa', delta: 300 },
];

export function calcEnergy(input: EnergyInput): EnergyResult {
  const age = clampInt(input.age, 14, 100, 30);
  const weightKg = Math.min(300, Math.max(30, Number.isFinite(input.weightKg) ? input.weightKg : 70));
  const heightCm = clampInt(input.heightCm, 120, 230, 170);
  const activity = ACTIVITY_LEVELS.some((a) => a.value === input.activity) ? input.activity : 1.55;
  const bmrRaw = 10 * weightKg + 6.25 * heightCm - 5 * age + (input.sex === 'm' ? 5 : -161);
  const bmr = Math.max(800, Math.round(bmrRaw));
  const tdee = Math.round(bmr * activity);

  const goal = ENERGY_GOALS.find((g) => g.value === input.goal) ?? ENERGY_GOALS[1];
  const floor = input.sex === 'm' ? 1500 : 1200;
  const targetKcal = Math.max(floor, tdee + goal.delta);

  const proteinPerKg = input.goal === 'cut' ? 2.0 : input.goal === 'gain' ? 1.8 : 1.6;
  const proteinG = Math.round(weightKg * proteinPerKg);
  const fatG = Math.round((targetKcal * 0.25) / 9);
  const carbsKcal = Math.max(0, targetKcal - proteinG * 4 - fatG * 9);
  const carbsG = Math.round(carbsKcal / 4);
  const waterMl = Math.round((weightKg * 35) / 50) * 50;

  return {
    bmr,
    tdee,
    targetKcal,
    deltaKcal: targetKcal - tdee,
    proteinG,
    fatG,
    carbsG,
    waterMl,
  };
}
