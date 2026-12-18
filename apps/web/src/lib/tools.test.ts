import { describe, expect, it } from 'vitest';
import type { WorkoutSession } from '@vytrons/types';
import { bestPersonalRecords, buildHiitPlan, calcEnergy, estimateOneRm, formatClock, oneRmTable } from './tools';

describe('ferramentas de treino', () => {
  it('monta o plano Tabata com preparação e sem descanso após o último round', () => {
    const plan = buildHiitPlan({ prepareSec: 10, workSec: 20, restSec: 10, rounds: 8 });
    expect(plan).toHaveLength(1 + 8 * 2 - 1);
    expect(plan[0]).toEqual({ kind: 'prepare', seconds: 10, round: 0 });
    expect(plan[plan.length - 1]).toEqual({ kind: 'work', seconds: 20, round: 8 });
    expect(plan.filter((p) => p.kind === 'work')).toHaveLength(8);
  });

  it('normaliza valores fora do intervalo no plano HIIT', () => {
    const plan = buildHiitPlan({ prepareSec: -5, workSec: 1, restSec: -3, rounds: 999 });
    expect(plan[0].kind).toBe('work');
    expect(plan[0].seconds).toBe(5);
    expect(plan.filter((p) => p.kind === 'work')).toHaveLength(60);
  });

  it('formata o relógio em mm:ss e hh:mm:ss', () => {
    expect(formatClock(0)).toBe('00:00');
    expect(formatClock(75)).toBe('01:15');
    expect(formatClock(3725)).toBe('1:02:05');
  });

  it('estima 1RM pela fórmula de Epley', () => {
    expect(estimateOneRm(100, 1)).toBe(100);
    expect(estimateOneRm(80, 5)).toBe(93.3);
    expect(estimateOneRm(0, 5)).toBe(0);
    const table = oneRmTable(100);
    expect(table[0]).toMatchObject({ pct: 100, kg: 100, reps: '1' });
    expect(table.find((r) => r.pct === 80)?.kg).toBe(80);
  });

  it('encontra recordes pessoais no histórico', () => {
    const sessions: WorkoutSession[] = [
      {
        id: 's1',
        name: 'Força A',
        modality: 'musculacao',
        startedAt: '2026-01-01T10:00:00.000Z',
        finishedAt: '2026-01-01T11:00:00.000Z',
        durationSec: 3600,
        points: 20,
        caloriesEst: 300,
        exercises: [
          { name: 'Supino reto', sets: [{ setNumber: 1, reps: 5, loadKg: 60 }, { setNumber: 2, reps: 8, loadKg: 50 }] },
        ],
      },
      {
        id: 's2',
        name: 'Força B',
        modality: 'musculacao',
        startedAt: '2026-01-03T10:00:00.000Z',
        finishedAt: '2026-01-03T11:00:00.000Z',
        durationSec: 3600,
        points: 20,
        caloriesEst: 300,
        exercises: [
          { name: 'Supino reto', sets: [{ setNumber: 1, reps: 5, loadKg: 70 }] },
          { name: 'Agachamento', sets: [{ setNumber: 1, reps: 5, loadKg: 100 }] },
        ],
      },
    ];
    const prs = bestPersonalRecords(sessions);
    expect(prs).toHaveLength(2);
    expect(prs[0].name).toBe('Agachamento');
    expect(prs[1]).toMatchObject({ name: 'Supino reto', loadKg: 70, reps: 5 });
  });

  it('calcula TMB, gasto diário e macros com Mifflin-St Jeor', () => {
    const result = calcEnergy({ sex: 'm', age: 30, weightKg: 80, heightCm: 180, activity: 1.55, goal: 'maintain' });
    // 10*80 + 6.25*180 - 5*30 + 5 = 1780
    expect(result.bmr).toBe(1780);
    expect(result.tdee).toBe(Math.round(1780 * 1.55));
    expect(result.targetKcal).toBe(result.tdee);
    expect(result.proteinG).toBe(128);
    expect(result.waterMl).toBe(2800);

    const cut = calcEnergy({ sex: 'f', age: 30, weightKg: 60, heightCm: 165, activity: 1.2, goal: 'cut' });
    expect(cut.targetKcal).toBeGreaterThanOrEqual(1200);
    expect(cut.deltaKcal).toBe(cut.targetKcal - cut.tdee);
  });
});
