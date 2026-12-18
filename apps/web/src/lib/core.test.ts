import { describe, expect, it } from 'vitest';
import {
  CHALLENGES, EXERCISES, TEMPLATES, calcPace, challengeMetricValue, computeDiscipline, estimateCardioCalories, evaluateAchievements,
  goalProgress, isPremiumActive, monthMatrix, restDaysFromTraining, sessionPoints, suggestedTrainingDays, templateToWorkout, weekISO,
} from '@vytrons/core';
import type { BodyMetric, Profile, UserData, WorkoutSession } from '@vytrons/types';

const profile = (over: Partial<Profile> = {}): Profile => ({
  id: 'u1', name: 'Teste', email: 't@example.com', createdAt: '2026-01-01T10:00:00.000Z', onboarded: true,
  daysPerWeek: 3, trainingDays: suggestedTrainingDays(3), restDays: restDaysFromTraining(suggestedTrainingDays(3)),
  hydrationGoalMl: 2000, sleepGoalH: 8, plan: 'free', notifications: { enabled: false, workout: true, weeklyReport: true, achievements: true, hour: 18 },
  ...over,
});

function session(id: string, finishedAt: Date, over: Partial<WorkoutSession> = {}): WorkoutSession {
  return { id, name: 'Treino', modality: 'musculacao', startedAt: finishedAt.toISOString(), finishedAt: finishedAt.toISOString(), durationSec: 600, caloriesEst: 60, points: sessionPoints('musculacao', 600), ...over };
}

function emptyData(over: Partial<UserData> = {}): UserData {
  return {
    profile: profile(), workouts: [], sessions: [], goals: [], challenges: {}, achievements: {}, notifications: [], hydration: [], sleep: [], bodyMetrics: [], transactions: [], ...over,
  };
}

describe('cálculos de treino e cardio', () => {
  it('calcula pontos por sessão', () => {
    expect(sessionPoints('musculacao', 599)).toBe(12);
    expect(sessionPoints('musculacao', 600)).toBe(14);
    expect(sessionPoints('cardio', 1200)).toBe(14);
    expect(sessionPoints('casa', 0)).toBe(10);
  });

  it('calcula ritmo médio', () => {
    expect(calcPace(5, 1500)).toBe('5:00 /km');
    expect(calcPace(0, 1500)).toBe('');
  });

  it('estima calorias de cardio por atividade', () => {
    const corrida = estimateCardioCalories('Corrida ao ar livre', 1800);
    const caminhada = estimateCardioCalories('Caminhada ao ar livre', 1800);
    expect(corrida).toBeGreaterThan(caminhada);
    expect(corrida).toBeGreaterThan(0);
  });

  it('converte modelo em treino personalizado', () => {
    const tpl = TEMPLATES[0];
    const w = templateToWorkout(tpl);
    expect(w.name).toBe(tpl.name);
    expect(w.exercises.length).toBe(tpl.exercises.length);
    expect(w.exercises.every((e) => e.sets > 0 && e.reps > 0)).toBe(true);
  });

  it('interpreta faixas de repetições usando o primeiro número (ex.: 8–10 → 8)', () => {
    const peito = TEMPLATES.find((t) => t.name === 'Peito e Tríceps')!;
    expect(templateToWorkout(peito).exercises[0].reps).toBe(8);
    const fullA = TEMPLATES.find((t) => t.name === 'Full Body Iniciante A')!;
    expect(templateToWorkout(fullA).exercises[3].reps).toBe(30);
    for (const t of TEMPLATES) {
      for (const e of templateToWorkout(t).exercises) {
        expect(e.reps).toBeGreaterThan(0);
        expect(e.reps).toBeLessThanOrEqual(120);
      }
    }
  });

  it('tem 30 modelos Free e 10 Premium, e exercícios suficientes', () => {
    expect(TEMPLATES.filter((t) => !t.premium).length).toBe(30);
    expect(TEMPLATES.filter((t) => t.premium).length).toBe(10);
    expect(EXERCISES.length).toBeGreaterThanOrEqual(60);
  });
});

describe('disciplina e sequência', () => {
  const restDays = [0, 6]; // sábado e domingo

  it('não quebra a sequência em dias de descanso programado', () => {
    // Hoje é quinta 2026-06-04. Treinos: seg, ter, qua (01, 02, 03). Qui ainda sem atividade (treino), sex ativo.
    const now = new Date(2026, 5, 4, 12, 0, 0);
    const sessions = [
      session('a', new Date(2026, 5, 1, 10)),
      session('b', new Date(2026, 5, 2, 10)),
      session('c', new Date(2026, 5, 3, 10)),
    ];
    const d = computeDiscipline(sessions, restDays, '2026-01-01T00:00:00Z', '2026-06-04');
    expect(d.current).toBe(3);
    expect(d.best).toBe(3);
    expect(d.totalActiveDays).toBe(3);
    void now;
  });

  it('mantém sequência ao atravessar o fim de semana de descanso', () => {
    // Treinos sex 05/06, seg 08/06, ter 09/06 (hoje). Sáb/dom são descanso.
    const sessions = [
      session('a', new Date(2026, 5, 5, 10)),
      session('b', new Date(2026, 5, 8, 10)),
      session('c', new Date(2026, 5, 9, 10)),
    ];
    const d = computeDiscipline(sessions, restDays, '2026-01-01T00:00:00Z', '2026-06-09');
    expect(d.current).toBe(3);
  });

  it('quebra a sequência em dia sem atividade que não é descanso', () => {
    const sessions = [
      session('a', new Date(2026, 5, 1, 10)),
      session('b', new Date(2026, 5, 2, 10)),
      // 03/06 (qua) sem atividade e não é descanso
      session('c', new Date(2026, 5, 4, 10)),
    ];
    const d = computeDiscipline(sessions, restDays, '2026-01-01T00:00:00Z', '2026-06-04');
    expect(d.current).toBe(1);
    expect(d.best).toBe(2);
  });

  it('ignora dias futuros e soma pontos', () => {
    const sessions = [
      session('a', new Date(2026, 5, 1, 10), { points: 12 }),
      session('b', new Date(2026, 5, 4, 10), { points: 14 }),
      session('futuro', new Date(2026, 5, 10, 10), { points: 10 }),
    ];
    const d = computeDiscipline(sessions, restDays, '2026-01-01T00:00:00Z', '2026-06-04');
    expect(d.points).toBe(36);
    expect(d.best).toBe(1);
  });
});

describe('metas', () => {
  it('conta treinos da semana atual', () => {
    const week = weekISO();
    const inWeek = session('a', new Date(`${week[0]}T12:00:00`));
    const outWeek = session('b', new Date(`${week[0]}T12:00:00`));
    outWeek.finishedAt = new Date(new Date(`${week[0]}T12:00:00`).getTime() - 8 * 86400000).toISOString();
    const g = { id: 'g1', type: 'treinos_semana' as const, label: 'Treinar 1x', target: 1, createdAt: new Date().toISOString() };
    const p = goalProgress(g, [inWeek, outWeek], [], []);
    expect(p.current).toBe(1);
    expect(p.done).toBe(true);
    expect(p.pct).toBe(100);
  });

  it('meta de rotinas e de peso', () => {
    const gRot = { id: 'g2', type: 'rotina' as const, label: 'Criar 2 rotinas', target: 2, createdAt: new Date().toISOString() };
    const workout = templateToWorkout(TEMPLATES[0]);
    expect(goalProgress(gRot, [], [workout], []).current).toBe(1);
    expect(goalProgress(gRot, [], [workout], []).done).toBe(false);
    const gPeso = { id: 'g3', type: 'peso' as const, label: 'Atingir 72 kg', target: 72, createdAt: new Date().toISOString() };
    const metrics: BodyMetric[] = [{ id: 'm1', date: '2026-06-01', weightKg: 74 }];
    expect(goalProgress(gPeso, [], [], metrics).current).toBe(74);
    expect(goalProgress(gPeso, [], [], []).current).toBe(0);
  });
});

describe('desafios e conquistas', () => {
  it('conta o progresso do desafio dentro da janela', () => {
    const ch = CHALLENGES.find((c) => c.id === 'ch-7-cardio')!;
    const joinedAt = new Date().toISOString();
    const today = new Date();
    const sessions = [
      session('a', today, { modality: 'cardio' }),
      session('b', new Date(today.getTime() - 30 * 86400000), { modality: 'cardio' }),
    ];
    const r = challengeMetricValue(ch, sessions, joinedAt);
    expect(r.value).toBe(1);
    expect(r.daysLeft).toBe(7);
  });

  it('desbloqueia conquistas conforme critérios', () => {
    const data = emptyData({ sessions: [session('a', new Date())] });
    expect(evaluateAchievements(data)).toContain('first-workout');
    expect(evaluateAchievements(data)).not.toContain('first-cardio');
    expect(evaluateAchievements(data)).not.toContain('ten-workouts');
    const data2 = emptyData({ hydration: [{ id: 'h', date: '2026-06-01', ml: 2000 }] });
    expect(evaluateAchievements(data2)).toContain('hydration');
    const data3 = emptyData({ workout: [], challenges: { [CHALLENGES[0].id]: { joinedAt: new Date().toISOString(), completedAt: new Date().toISOString() } } } as Partial<UserData>);
    expect(evaluateAchievements(data3)).toContain('first-challenge');
  });
});

describe('utilidades de data e plano', () => {
  it('matriz do mês começa no domingo e completa semanas', () => {
    const m = monthMatrix(2026, 5); // junho de 2026 começa numa segunda
    expect(m[0][0]).toBeNull();
    expect(m[0][1]).toBe('2026-06-01');
    expect(m.every((w) => w.length === 7)).toBe(true);
  });

  it('dias de treino sugeridos e descanso complementar', () => {
    expect(suggestedTrainingDays(3)).toEqual([1, 3, 5]);
    expect(restDaysFromTraining([1, 3, 5])).toEqual([0, 2, 4, 6]);
  });

  it('verifica Premium ativo pelo vencimento', () => {
    expect(isPremiumActive(profile())).toBe(false);
    expect(isPremiumActive(profile({ plan: 'premium', premiumUntil: new Date(Date.now() + 86400000).toISOString() }))).toBe(true);
    expect(isPremiumActive(profile({ plan: 'premium', premiumUntil: new Date(Date.now() - 86400000).toISOString() }))).toBe(false);
  });
});
