import type {
  BodyMetric, Challenge, Experience, Goal, Modality, Objective, Place, Profile, UserData, Workout, WorkoutSession, WorkoutTemplate,
} from '@vytrons/types';
import { ACHIEVEMENTS, CHALLENGES, EXERCISES, EXERCISE_BY_NAME, TEMPLATES } from './seed';
import { addDays, daysBetween, parseISO, startOfWeek, toISO, todayISO, weekISO } from './dates';

export const FREE_TEMPLATE_LIMIT = 30;
export const FREE_CUSTOM_LIMIT = 5;
export const PREMIUM_MONTHLY = 9.9;
export const PREMIUM_YEARLY = 79.9;

export const MODALITY_LABEL: Record<Modality, string> = { musculacao: 'Musculação', cardio: 'Cardio', casa: 'Em casa' };
export const CARDIO_MET_OPTIONS: string[] = EXERCISES.filter((ex) => ex.modality === 'cardio').map((ex) => ex.name);
export const LEVEL_LABEL: Record<Experience, string> = { iniciante: 'Iniciante', intermediario: 'Intermediário', avancado: 'Avançado' };
export const OBJECTIVE_LABEL: Record<Objective, string> = {
  condicionamento: 'Desenvolver condicionamento físico',
  resistencia: 'Melhorar resistência',
  forca: 'Desenvolver força',
  consistencia: 'Melhorar consistência',
  evolucao: 'Acompanhar evolução física',
};
export const PLACE_LABEL: Record<Place, string> = { academia: 'Academia', casa: 'Em casa', ambos: 'Academia e em casa' };
export const MUSCLE_GROUPS = ['Peito', 'Costas', 'Ombros', 'Bíceps', 'Tríceps', 'Antebraços', 'Abdômen', 'Quadríceps', 'Posteriores', 'Glúteos', 'Panturrilhas', 'Pernas', 'Corpo inteiro', 'Mobilidade', 'Cardio'];

export function isPremiumActive(profile: Profile | null | undefined, now: Date = new Date()): boolean {
  if (!profile || profile.plan !== 'premium') return false;
  if (!profile.premiumUntil) return true;
  return new Date(profile.premiumUntil).getTime() > now.getTime();
}

export function freeTemplates(): WorkoutTemplate[] {
  return TEMPLATES.slice(0, FREE_TEMPLATE_LIMIT);
}

export function canUseTemplate(profile: Profile, tpl: WorkoutTemplate): boolean {
  return !tpl.premium || isPremiumActive(profile);
}

export function estimateWorkoutCalories(modality: Modality, durationSec: number, weightKg = 70): number {
  const met = modality === 'cardio' ? 8 : modality === 'casa' ? 6 : 5.5;
  return Math.round((met * 3.5 * weightKg) / 200 * (durationSec / 60));
}

const CARDIO_MET: [RegExp, number][] = [
  [/corrida|hiit|esteira/i, 9.8],
  [/pular corda/i, 11],
  [/ciclismo|bicicleta/i, 7.5],
  [/el[ií]ptico/i, 6.5],
  [/caminhada/i, 4.3],
];

export function estimateCardioCalories(activity: string, durationSec: number, weightKg = 70): number {
  const met = CARDIO_MET.find(([re]) => re.test(activity))?.[1] ?? 7;
  return Math.round((met * 3.5 * weightKg) / 200 * (durationSec / 60));
}

export function calcPace(distanceKm: number, durationSec: number): string {
  if (!distanceKm || distanceKm <= 0 || !durationSec) return '';
  const secPerKm = durationSec / distanceKm;
  const m = Math.floor(secPerKm / 60);
  const s = Math.round(secPerKm % 60);
  return `${m}:${String(s).padStart(2, '0')} /km`;
}

export function sessionPoints(modality: Modality, durationSec: number): number {
  return 10 + Math.floor(durationSec / 600) * 2 + (modality === 'musculacao' ? 2 : 0);
}

export function suggestedTrainingDays(daysPerWeek: number): number[] {
  const map: Record<number, number[]> = { 1: [2], 2: [1, 4], 3: [1, 3, 5], 4: [1, 2, 4, 5], 5: [1, 2, 3, 5, 6], 6: [1, 2, 3, 4, 5, 6], 7: [0, 1, 2, 3, 4, 5, 6] };
  return map[Math.max(1, Math.min(7, daysPerWeek))] ?? [1, 3, 5];
}

export function restDaysFromTraining(trainingDays: number[]): number[] {
  return [0, 1, 2, 3, 4, 5, 6].filter((d) => !trainingDays.includes(d));
}

export function activeDaySet(sessions: WorkoutSession[]): Map<string, WorkoutSession[]> {
  const map = new Map<string, WorkoutSession[]>();
  for (const s of sessions) {
    const iso = toISO(new Date(s.finishedAt));
    const arr = map.get(iso) ?? [];
    arr.push(s);
    map.set(iso, arr);
  }
  return map;
}

export interface DisciplineStats {
  current: number;
  best: number;
  totalActiveDays: number;
  points: number;
  activeDays: Map<string, WorkoutSession[]>;
}

export function computeDiscipline(sessions: WorkoutSession[], restDays: number[], sinceISO: string, today: string = todayISO()): DisciplineStats {
  const activeDays = activeDaySet(sessions);
  const rest = new Set(restDays);

  // Sequência atual: descansos são neutros; o dia de hoje sem atividade ainda não quebra.
  let current = 0;
  let cursor = today;
  if (!activeDays.has(cursor)) {
    if (rest.has(parseISO(cursor).getDay())) {
      cursor = addDays(cursor, -1);
    } else {
      cursor = addDays(cursor, -1);
    }
  }
  for (let i = 0; i < 730; i++) {
    if (activeDays.has(cursor)) current++;
    else if (!rest.has(parseISO(cursor).getDay())) break;
    cursor = addDays(cursor, -1);
  }

  // Melhor sequência
  let best = 0;
  let run = 0;
  const sorted = [...activeDays.keys()].sort();
  if (sorted.length) {
    let d = sorted[0];
    while (d <= today) {
      if (activeDays.has(d)) {
        run++;
        if (run > best) best = run;
      } else if (!rest.has(parseISO(d).getDay())) {
        run = 0;
      }
      d = addDays(d, 1);
    }
  }

  const points = sessions.reduce((acc, s) => acc + s.points, 0);
  void sinceISO;
  return { current, best: Math.max(best, current), totalActiveDays: activeDays.size, points, activeDays };
}

export interface WeekSummary {
  sessionsCount: number;
  activeDays: number;
  totalSec: number;
  cardioCount: number;
  completedGoals: number;
}

export function weekSummary(sessions: WorkoutSession[], anchor: Date = new Date()): WeekSummary {
  const days = new Set(weekISO(anchor));
  const list = sessions.filter((s) => days.has(toISO(new Date(s.finishedAt))));
  return {
    sessionsCount: list.length,
    activeDays: new Set(list.map((s) => toISO(new Date(s.finishedAt)))).size,
    totalSec: list.reduce((a, s) => a + s.durationSec, 0),
    cardioCount: list.filter((s) => s.modality === 'cardio').length,
    completedGoals: 0,
  };
}

export function todaySessions(sessions: WorkoutSession[]): WorkoutSession[] {
  const today = todayISO();
  return sessions.filter((s) => toISO(new Date(s.finishedAt)) === today);
}

export function goalProgress(goal: Goal, sessions: WorkoutSession[], workouts: Workout[], bodyMetrics: BodyMetric[]): { current: number; target: number; pct: number; done: boolean } {
  if (goal.type === 'peso') {
    const latest = [...bodyMetrics].sort((a, b) => b.date.localeCompare(a.date)).find((m) => m.weightKg != null);
    const current = latest?.weightKg ?? 0;
    return { current, target: goal.target, pct: current > 0 ? 100 : 0, done: false };
  }
  const anchor = new Date();
  if (goal.type === 'rotina') {
    const current = workouts.length;
    return { current, target: goal.target, pct: Math.min(100, current ? (current / goal.target) * 100 : 0), done: current >= goal.target };
  }
  const days = new Set(weekISO(anchor));
  const list = sessions.filter((s) => days.has(toISO(new Date(s.finishedAt))));
  const current = goal.type === 'cardio_semana' ? list.filter((s) => s.modality === 'cardio').length : list.length;
  return { current, target: goal.target, pct: Math.min(100, current ? (current / goal.target) * 100 : 0), done: current >= goal.target };
}

export function challengeMetricValue(ch: Challenge, sessions: WorkoutSession[], joinedAt: string): { value: number; daysLeft: number; expired: boolean } {
  const start = toISO(new Date(joinedAt));
  const end = addDays(start, ch.days - 1);
  const today = todayISO();
  const inWindow = sessions.filter((s) => {
    const d = toISO(new Date(s.finishedAt));
    return d >= start && d <= end;
  });
  let value = 0;
  if (ch.metric === 'cardio') value = inWindow.filter((s) => s.modality === 'cardio').length;
  else if (ch.metric === 'consistencia') value = new Set(inWindow.map((s) => toISO(new Date(s.finishedAt)))).size;
  else value = inWindow.filter((s) => s.modality !== 'cardio').length;
  const daysLeft = Math.max(0, ch.days - daysBetween(start, today));
  return { value, daysLeft, expired: today > end };
}

export function evaluateAchievements(data: UserData): string[] {
  const { profile, sessions, hydration, challenges, achievements } = data;
  const unlocked: string[] = [];
  const has = (id: string) => Boolean(achievements[id]);
  const give = (id: string) => {
    if (!has(id)) unlocked.push(id);
  };
  if (sessions.length >= 1) give('first-workout');
  if (sessions.some((s) => s.modality === 'cardio')) give('first-cardio');
  if (sessions.length >= 10) give('ten-workouts');
  if (sessions.length >= 100) give('hundred-workouts');
  if (Object.values(challenges).some((c) => c.completedAt)) give('first-challenge');
  if (hydration.some((h) => h.ml >= profile.hydrationGoalMl)) give('hydration');

  const disc = computeDiscipline(sessions, profile.restDays, profile.createdAt);
  if (disc.best >= 30) give('thirty-days');

  const byDay = activeDaySet(sessions);
  const trainingDays = profile.trainingDays ?? [];
  const earliest = sessions.length ? toISO(new Date(sessions.reduce((a, b) => (a.finishedAt < b.finishedAt ? a : b)).finishedAt)) : todayISO();
  let cursor = toISO(startOfWeek(parseISO(earliest)));
  const today = todayISO();
  const weeksChecked = new Set<string>();
  while (cursor <= today) {
    if (weeksChecked.has(cursor)) break;
    weeksChecked.add(cursor);
    const week = Array.from({ length: 7 }, (_, i) => addDays(cursor, i));
    const active = week.filter((d) => byDay.has(d));
    if (profile.daysPerWeek > 0 && active.length >= profile.daysPerWeek) give('weekly-goal');
    if (trainingDays.length && trainingDays.every((d) => active.some((iso) => parseISO(iso).getDay() === d))) give('first-week');
    cursor = addDays(cursor, 7);
  }
  return unlocked;
}

export function challengeDef(id: string): Challenge | undefined {
  return CHALLENGES.find((c) => c.id === id);
}

export function achievementDef(id: string) {
  return ACHIEVEMENTS.find((a) => a.id === id);
}

export function templateToWorkout(tpl: WorkoutTemplate): Workout {
  return {
    id: `wk-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`,
    name: tpl.name,
    modality: tpl.modality,
    notes: tpl.description,
    templateId: tpl.id,
    createdAt: new Date().toISOString(),
    exercises: tpl.exercises.map((ex, i) => {
      const lib = EXERCISE_BY_NAME.get(ex[0]);
      const firstNumber = String(ex[2]).match(/\d+/);
      const repsNum = (firstNumber ? Number(firstNumber[0]) : NaN) || 10;
      return {
        id: `we-${Date.now().toString(36)}-${i}`,
        name: ex[0],
        exerciseId: lib?.id,
        sets: ex[1],
        reps: repsNum,
        loadKg: 0,
        restSec: ex[3],
      };
    }),
  };
}

export function suggestedTemplate(profile: Profile, sessions: WorkoutSession[]): { tpl: WorkoutTemplate | null; rest: boolean } {
  const today = todayISO();
  const dow = parseISO(today).getDay();
  if (profile.restDays.includes(dow) || (profile.trainingDays?.length && !profile.trainingDays.includes(dow))) {
    return { tpl: null, rest: true };
  }
  const premium = isPremiumActive(profile);
  const modality = profile.preferredModality ?? 'musculacao';
  const place = profile.place ?? 'ambos';
  let pool = TEMPLATES.filter((t) => t.modality === modality && (premium || !t.premium));
  if (place === 'casa' && modality === 'musculacao') pool = TEMPLATES.filter((t) => t.modality === 'casa' && (premium || !t.premium));
  if (place === 'academia' && modality === 'casa') pool = TEMPLATES.filter((t) => t.modality === 'musculacao' && (premium || !t.premium));
  const levelPool = pool.filter((t) => t.level === (profile.experience ?? 'iniciante'));
  if (levelPool.length) pool = levelPool;
  if (!pool.length) pool = TEMPLATES.filter((t) => !t.premium);
  const week = new Set(weekISO());
  const doneThisWeek = sessions.filter((s) => week.has(toISO(new Date(s.finishedAt)))).length;
  return { tpl: pool[doneThisWeek % pool.length], rest: false };
}

export function exerciseCountByModality(): Record<Modality, number> {
  return EXERCISES.reduce((acc, ex) => {
    acc[ex.modality] = (acc[ex.modality] ?? 0) + 1;
    return acc;
  }, { musculacao: 0, cardio: 0, casa: 0 } as Record<Modality, number>);
}

export function weeklySeries(sessions: WorkoutSession[], weeks = 8): { label: string; count: number; minutes: number }[] {
  const out: { label: string; count: number; minutes: number }[] = [];
  const base = startOfWeek(new Date());
  for (let i = weeks - 1; i >= 0; i--) {
    const ws = new Date(base);
    ws.setDate(base.getDate() - i * 7);
    const days = new Set(weekISO(ws));
    const list = sessions.filter((s) => days.has(toISO(new Date(s.finishedAt))));
    const d = parseISO(toISO(ws));
    out.push({ label: `${String(d.getDate()).padStart(2, '0')}/${String(d.getMonth() + 1).padStart(2, '0')}`, count: list.length, minutes: Math.round(list.reduce((a, s) => a + s.durationSec, 0) / 60) });
  }
  return out;
}

export function loadEvolution(sessions: WorkoutSession[], exerciseName: string): { date: string; maxLoad: number; volume: number }[] {
  const out: { date: string; maxLoad: number; volume: number }[] = [];
  const sorted = [...sessions].filter((s) => s.exercises?.some((ex) => ex.name === exerciseName)).sort((a, b) => a.finishedAt.localeCompare(b.finishedAt));
  for (const s of sorted) {
    const ex = s.exercises!.find((e) => e.name === exerciseName)!;
    const maxLoad = Math.max(...ex.sets.map((x) => x.loadKg), 0);
    const volume = ex.sets.reduce((a, x) => a + x.loadKg * x.reps, 0);
    out.push({ date: toISO(new Date(s.finishedAt)), maxLoad, volume });
  }
  return out;
}

export function allLiftedExerciseNames(sessions: WorkoutSession[]): string[] {
  const names = new Set<string>();
  for (const s of sessions) for (const ex of s.exercises ?? []) if (ex.sets.some((x) => x.loadKg > 0)) names.add(ex.name);
  return [...names];
}

export function isSameOrAfter(isoDateTime: string, isoDate: string): boolean {
  return toISO(new Date(isoDateTime)) >= isoDate;
}

export { ACHIEVEMENTS, CHALLENGES, EXERCISES, EXERCISE_BY_NAME, TEMPLATES };
