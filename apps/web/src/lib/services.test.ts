import { beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  activatePremium, addGoal, addSleep, addWater, cancelPremium, changePassword, completeOnboarding, deleteAccount, duplicateWorkout, exportData,
  getSnapshot, joinChallenge, logSession, login, loginWithGoogle, logout, register, removeGoal, removeSleep, requestPasswordReset, resumePremium, saveWorkout, setHydrationGoal,
} from '@vytrons/services';
import { CHALLENGES, TEMPLATES, templateToWorkout } from '@vytrons/core';
import type { UserData } from '@vytrons/types';

class MemoryStorage {
  private map = new Map<string, string>();
  get length() {
    return this.map.size;
  }
  clear() {
    this.map.clear();
  }
  getItem(k: string) {
    return this.map.has(k) ? this.map.get(k)! : null;
  }
  key(i: number) {
    return [...this.map.keys()][i] ?? null;
  }
  removeItem(k: string) {
    this.map.delete(k);
  }
  setItem(k: string, v: string) {
    this.map.set(k, String(v));
  }
}

const storage = new MemoryStorage();
beforeAll(() => {
  (globalThis as unknown as { localStorage: MemoryStorage }).localStorage = storage;
});
beforeEach(() => {
  storage.clear();
  logout();
});

const data = () => getSnapshot().data as UserData;

describe('autenticação e conta', () => {
  it('registra, faz logout e login com validação de senha', async () => {
    const r = await register('Maria Silva', 'Maria@Example.com', 'segredo1');
    expect(r.error).toBeUndefined();
    expect(getSnapshot().profile?.email).toBe('maria@example.com');
    logout();
    expect(getSnapshot().profile).toBeNull();
    expect((await login('maria@example.com', 'errada')).error).toBeTruthy();
    expect((await login('maria@example.com', 'segredo1')).error).toBeUndefined();
    expect(getSnapshot().profile?.name).toBe('Maria Silva');
  });

  it('impede e-mail duplicado e senha curta', async () => {
    await register('Ana', 'ana@example.com', '123456');
    logout();
    expect((await register('Ana 2', 'ana@example.com', '123456')).error).toMatch(/Já existe/);
    expect((await register('Bia', 'bia@example.com', '123')).error).toBeTruthy();
  });

  it('não armazena senha em texto puro', async () => {
    await register('Carlos', 'carlos@example.com', 'minhasenha');
    const raw = storage.getItem('vytrons.accounts.v1')!;
    expect(raw).not.toContain('minhasenha');
    expect(raw).toContain('hash');
  });

  it('altera a senha e exclui a conta somente com a senha correta', async () => {
    await register('Duda', 'duda@example.com', 'senha123');
    expect((await changePassword('errada', 'nova123')).error).toBeTruthy();
    expect((await changePassword('senha123', 'nova123')).error).toBeUndefined();
    expect((await deleteAccount('senha123')).error).toBeTruthy();
    expect((await deleteAccount('nova123')).error).toBeUndefined();
    expect(getSnapshot().profile).toBeNull();
    expect((await login('duda@example.com', 'nova123')).error).toBeTruthy();
  });

  it('recuperação de senha informa o modo local sem fingir envio de e-mail', async () => {
    await register('Eva', 'eva@example.com', 'senha123');
    const msg = requestPasswordReset('eva@example.com');
    expect(msg).toMatch(/não pode ser enviada/);
  });
});

describe('login com Google', () => {
  it('cria conta Google sem senha local e permite novo acesso via Google', async () => {
    const res = await loginWithGoogle({ sub: 'g-123', email: 'Gabi.Google@Example.com', name: 'Gabi Google', emailVerified: true, picture: 'https://example.com/a.png' });
    expect(res.error).toBeUndefined();
    expect(getSnapshot().profile?.email).toBe('gabi.google@example.com');
    expect(getSnapshot().profile?.authProvider).toBe('google');
    expect(getSnapshot().profile?.avatarUrl).toBe('https://example.com/a.png');
    logout();
    expect((await login('gabi.google@example.com', 'qualquer')).error).toMatch(/Google/);
    expect(requestPasswordReset('gabi.google@example.com')).toMatch(/Google/);
    expect((await loginWithGoogle({ sub: 'g-123', email: 'gabi.google@example.com', emailVerified: true })).error).toBeUndefined();
    expect(getSnapshot().profile?.name).toBe('Gabi Google');
  });

  it('vincula Google a uma conta local existente preservando os dados', async () => {
    await register('Local', 'local@example.com', 'senha123');
    const userId = getSnapshot().profile!.id;
    addWater(300, '2026-06-10');
    logout();
    const res = await loginWithGoogle({ sub: 'g-local', email: 'local@example.com', name: 'Nome Google', emailVerified: true });
    expect(res.error).toBeUndefined();
    expect(getSnapshot().profile?.id).toBe(userId);
    expect(getSnapshot().profile?.authProvider).toBe('local');
    expect(data().hydration.find((h) => h.date === '2026-06-10')?.ml).toBe(300);
    logout();
    expect((await login('local@example.com', 'senha123')).error).toBeUndefined();
  });

  it('recusa sub divergente para o mesmo e-mail e e-mail não verificado', async () => {
    await loginWithGoogle({ sub: 'g-1', email: 'x@example.com', emailVerified: true });
    logout();
    expect((await loginWithGoogle({ sub: 'g-2', email: 'x@example.com', emailVerified: true })).error).toMatch(/vinculado/);
    expect((await loginWithGoogle({ sub: 'g-3', email: 'y@example.com', emailVerified: false })).error).toMatch(/verificado/);
    expect(getSnapshot().profile).toBeNull();
  });

  it('conta Google pode definir senha local e excluir a conta', async () => {
    await loginWithGoogle({ sub: 'g-9', email: 'z@example.com', emailVerified: true });
    expect((await changePassword('', 'novasenha')).error).toBeUndefined();
    expect((await changePassword('', 'outrasenha')).error).toBeUndefined();
    expect((await deleteAccount('')).error).toBeUndefined();
    expect(getSnapshot().profile).toBeNull();
  });
});

describe('onboarding e perfil', () => {
  it('conclui onboarding com rotina e metas iniciais', async () => {
    await register('Felipe', 'felipe@example.com', 'senha123');
    completeOnboarding({ objective: 'forca', place: 'academia', experience: 'iniciante', daysPerWeek: 4, preferredModality: 'musculacao' });
    const d = data();
    expect(d.profile.onboarded).toBe(true);
    expect(d.profile.trainingDays).toEqual([1, 2, 4, 5]);
    expect(d.profile.restDays).toEqual([0, 3, 6]);
    expect(d.goals.length).toBe(2);
    expect(d.goals.some((g) => g.type === 'treinos_semana' && g.target === 4)).toBe(true);
  });
});

describe('treinos e sessões', () => {
  it('aplica limite de 5 rotinas no Free e libera com Premium', async () => {
    await register('Gabi', 'gabi@example.com', 'senha123');
    for (let i = 0; i < 5; i++) {
      const res = saveWorkout({ name: `Treino ${i}`, modality: 'musculacao', notes: '', exercises: [{ id: `e${i}`, name: 'Supino reto com barra', sets: 3, reps: 10, loadKg: 10, restSec: 60 }] });
      expect(res.error).toBeUndefined();
    }
    const sixth = saveWorkout({ name: 'Sexto', modality: 'musculacao', notes: '', exercises: [{ id: 'e', name: 'Supino reto com barra', sets: 3, reps: 10, loadKg: 10, restSec: 60 }] });
    expect(sixth.error).toBe('limit');
    expect(duplicateWorkout(data().workouts[0].id).error).toBe('limit');
    activatePremium('monthly');
    const after = saveWorkout({ name: 'Sexto', modality: 'musculacao', notes: '', exercises: [{ id: 'e', name: 'Supino reto com barra', sets: 3, reps: 10, loadKg: 10, restSec: 60 }] });
    expect(after.error).toBeUndefined();
    expect(data().workouts.length).toBe(6);
  });

  it('registra sessão com pontos, calorias e desbloqueia conquistas', async () => {
    await register('Hugo', 'hugo@example.com', 'senha123');
    const s = logSession({
      name: 'Peito', modality: 'musculacao', startedAt: new Date(Date.now() - 900000).toISOString(), durationSec: 900,
      exercises: [{ name: 'Supino reto com barra', sets: [{ setNumber: 1, reps: 10, loadKg: 30 }] }],
    });
    expect(s.points).toBeGreaterThan(10);
    expect(s.caloriesEst).toBeGreaterThan(0);
    expect(data().achievements['first-workout']).toBeTruthy();
    expect(data().notifications.some((n) => n.kind === 'conquista')).toBe(true);
  });

  it('exporta dados em JSON', async () => {
    await register('Ivo', 'ivo@example.com', 'senha123');
    const parsed = JSON.parse(exportData());
    expect(parsed.app).toBe('VYTRON');
    expect(parsed.profile.email).toBe('ivo@example.com');
  });
});

describe('metas, desafios e bem-estar', () => {
  it('adiciona e remove metas com validação', async () => {
    await register('Joana', 'joana@example.com', 'senha123');
    expect(addGoal('treinos_semana', 'Treinar 3x', 3).error).toBeUndefined();
    expect(addGoal('treinos_semana', 'x', 0).error).toBeTruthy();
    const g = data().goals[0];
    removeGoal(g.id);
    expect(data().goals.length).toBe(0);
  });

  it('bloqueia desafio Premium no Free e permite no Premium', async () => {
    await register('Kaio', 'kaio@example.com', 'senha123');
    const premiumCh = CHALLENGES.find((c) => c.premium)!;
    expect(joinChallenge(premiumCh.id).error).toBe('premium');
    activatePremium('yearly');
    expect(joinChallenge(premiumCh.id).error).toBeUndefined();
    expect(data().challenges[premiumCh.id]).toBeTruthy();
  });

  it('registra hidratação, sono e substitui o mesmo dia', async () => {
    await register('Lia', 'lia@example.com', 'senha123');
    addWater(300, '2026-06-10');
    addWater(200, '2026-06-10');
    expect(data().hydration.find((h) => h.date === '2026-06-10')?.ml).toBe(500);
    setHydrationGoal(2500);
    expect(data().profile.hydrationGoalMl).toBe(2500);
    addSleep(7.5, '2026-06-10');
    addSleep(8.2, '2026-06-10');
    const logs = data().sleep.filter((s) => s.date === '2026-06-10');
    expect(logs.length).toBe(1);
    expect(logs[0].hours).toBe(8.2);
    expect(addSleep(30, '2026-06-10').error).toBeTruthy();
    removeSleep(logs[0].id);
    expect(data().sleep.length).toBe(0);
  });
});

describe('assinatura local de demonstração', () => {
  it('ativa, cancela mantendo acesso e preserva dados, e retoma', async () => {
    await register('Marcos', 'marcos@example.com', 'senha123');
    saveWorkout({ name: 'Treino', modality: 'musculacao', notes: '', exercises: templateToWorkout(TEMPLATES[0]).exercises });
    activatePremium('monthly');
    let d = data();
    expect(d.profile.plan).toBe('premium');
    expect(d.profile.premiumUntil).toBeTruthy();
    expect(d.transactions[0].status).toBe('local_demo');
    expect(d.transactions[0].amount).toBe(9.9);
    cancelPremium();
    d = data();
    expect(d.profile.plan).toBe('premium');
    expect(d.profile.cancelAtPeriodEnd).toBe(true);
    expect(d.workouts.length).toBe(1); // dados preservados
    resumePremium();
    expect(data().profile.cancelAtPeriodEnd).toBe(false);
  });
});
