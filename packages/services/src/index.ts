import type {
  AppNotification, BodyMetric, CardioInfo, Experience, Goal, GoalType, HydrationLog, Modality, Objective, Place, PremiumCycle, Profile, SessionExercise, SleepLog, UserData, Workout, WorkoutSession,
} from '@vytrons/types';
import {
  ACHIEVEMENTS, CHALLENGES, FREE_CUSTOM_LIMIT, PREMIUM_MONTHLY, PREMIUM_YEARLY, activeDaySet, challengeDef, challengeMetricValue, computeDiscipline, estimateCardioCalories, estimateWorkoutCalories, evaluateAchievements, goalProgress, isPremiumActive, sessionPoints, suggestedTrainingDays, restDaysFromTraining,
} from '@vytrons/core';
import { addDays, nowISO, toISO, todayISO, weekISO } from '@vytrons/core';

/* ------------------------------------------------------------------ */
/* Armazenamento local persistente (funciona em Web, Electron e Android) */
/* ------------------------------------------------------------------ */

const ACCOUNTS_KEY = 'vytrons.accounts.v1';
const SESSION_KEY = 'vytrons.session.v1';
const DATA_PREFIX = 'vytrons.data.v1.';

interface Account {
  id: string;
  name: string;
  email: string;
  /** Vazio em contas criadas somente com o Google (sem senha local). */
  salt: string;
  hash: string;
  provider?: 'local' | 'google';
  googleSub?: string;
  avatarUrl?: string;
}

interface State {
  ready: boolean;
  profile: Profile | null;
  data: UserData | null;
}

function readJSON<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function writeJSON(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* armazenamento cheio ou indisponível */
  }
}

function genId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function randomSalt(): string {
  try {
    const arr = new Uint8Array(16);
    crypto.getRandomValues(arr);
    return [...arr].map((b) => b.toString(16).padStart(2, '0')).join('');
  } catch {
    return Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
  }
}

async function hashPassword(password: string, salt: string): Promise<string> {
  const enc = new TextEncoder();
  if (globalThis.crypto?.subtle) {
    try {
      const key = await crypto.subtle.importKey('raw', enc.encode(password), 'PBKDF2', false, ['deriveBits']);
      const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: enc.encode(salt), iterations: 120000, hash: 'SHA-256' }, key, 256);
      return [...new Uint8Array(bits)].map((b) => b.toString(16).padStart(2, '0')).join('');
    } catch {
      /* usa fallback */
    }
  }
  let h = 2166136261;
  const s = `${salt}:${password}`;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `fnv-${(h >>> 0).toString(16)}-${s.length}`;
}

function loadAccounts(): Record<string, Account> {
  return readJSON<Record<string, Account>>(ACCOUNTS_KEY, {});
}

function defaultProfile(account: Account): Profile {
  return {
    id: account.id,
    name: account.name,
    email: account.email,
    authProvider: account.provider ?? 'local',
    ...(account.avatarUrl ? { avatarUrl: account.avatarUrl } : {}),
    createdAt: nowISO(),
    onboarded: false,
    daysPerWeek: 3,
    trainingDays: suggestedTrainingDays(3),
    restDays: restDaysFromTraining(suggestedTrainingDays(3)),
    hydrationGoalMl: 2000,
    sleepGoalH: 8,
    plan: 'free',
    premiumCycle: null,
    premiumUntil: null,
    cancelAtPeriodEnd: false,
    notifications: { enabled: false, workout: true, weeklyReport: true, achievements: true, hour: 18 },
  };
}

function createInitialData(account: Account): UserData {
  const profile = defaultProfile(account);
  return {
    profile,
    workouts: [],
    sessions: [],
    goals: [],
    challenges: {},
    achievements: {},
    notifications: [
      {
        id: genId('ntf'),
        title: 'Bem-vindo ao VYTRON',
        body: 'Configure seu perfil, escolha um treino e comece a construir sua disciplina.',
        kind: 'sistema',
        createdAt: nowISO(),
        read: false,
      },
    ],
    hydration: [],
    sleep: [],
    bodyMetrics: [],
    transactions: [],
  };
}

/* ------------------------------------------------------------------ */
/* Snapshot reativo                                                    */
/* ------------------------------------------------------------------ */

const listeners = new Set<() => void>();
let snapshot: State = { ready: false, profile: null, data: null };
let currentUserId: string | null = null;

function emit() {
  snapshot = { ready: snapshot.ready, profile: snapshot.data?.profile ?? null, data: snapshot.data };
  listeners.forEach((l) => l());
}

export function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export function getSnapshot(): State {
  return snapshot;
}

function saveData() {
  if (!currentUserId || !snapshot.data) return;
  writeJSON(DATA_PREFIX + currentUserId, snapshot.data);
  emit();
}

function loadSession() {
  const accounts = loadAccounts();
  const s = readJSON<{ userId?: string }>(SESSION_KEY, {});
  const account = s.userId ? Object.values(accounts).find((a) => a.id === s.userId) : undefined;
  if (!account) {
    currentUserId = null;
    snapshot = { ready: true, profile: null, data: null };
    emit();
    return;
  }
  currentUserId = account.id;
  const data = readJSON<UserData | null>(DATA_PREFIX + account.id, null) ?? createInitialData(account);
  snapshot = { ready: true, profile: data.profile, data };
  checkSubscriptionExpiry();
  emit();
}

let initialized = false;
export function initStore() {
  if (initialized) return;
  initialized = true;
  loadSession();
  snapshot = { ...snapshot, ready: true };
  emit();
  if (typeof window !== 'undefined') {
    window.addEventListener('storage', (ev) => {
      if (ev.key === null || ev.key === SESSION_KEY || ev.key === ACCOUNTS_KEY || ev.key.startsWith(DATA_PREFIX)) loadSession();
    });
  }
}

/* ------------------------------------------------------------------ */
/* Helpers internos                                                    */
/* ------------------------------------------------------------------ */

function requireData(): UserData {
  if (!snapshot.data) throw new Error('Nenhuma sessão ativa.');
  return snapshot.data;
}

function pushNotification(data: UserData, title: string, body: string, kind: AppNotification['kind']) {
  data.notifications.unshift({ id: genId('ntf'), title, body, kind, createdAt: nowISO(), read: false });
}

function unlockAchievements(data: UserData) {
  const newly = evaluateAchievements(data);
  for (const id of newly) {
    data.achievements[id] = todayISO();
    const def = ACHIEVEMENTS.find((a) => a.id === id);
    if (def) {
      pushNotification(data, 'Conquista desbloqueada', `${def.name}: ${def.description}`, 'conquista');
      if (data.profile.notifications.enabled && data.profile.notifications.achievements) {
        browserNotify('VYTRON — Nova conquista', def.name);
      }
    }
  }
}

function checkGoalNotices(data: UserData) {
  const weekKey = weekISO()[0];
  const notices = (data as UserData & { goalNotices?: Record<string, string> }).goalNotices ?? {};
  for (const goal of data.goals) {
    if (goal.type === 'rotina' || goal.type === 'peso') continue;
    const p = goalProgress(goal, data.sessions, data.workouts, data.bodyMetrics);
    if (p.done && notices[goal.id] !== weekKey) {
      notices[goal.id] = weekKey;
      pushNotification(data, 'Meta semanal alcançada', `Você concluiu: ${goal.label}.`, 'meta');
    }
  }
  (data as UserData & { goalNotices?: Record<string, string> }).goalNotices = notices;
}

function checkChallenges(data: UserData): string[] {
  const completed: string[] = [];
  for (const [id, prog] of Object.entries(data.challenges)) {
    if (prog.completedAt) continue;
    const def = challengeDef(id);
    if (!def) continue;
    const { value } = challengeMetricValue(def, data.sessions, prog.joinedAt);
    if (value >= def.target) {
      prog.completedAt = nowISO();
      completed.push(id);
      pushNotification(data, 'Desafio concluído', `Você concluiu o desafio "${def.title}".`, 'conquista');
    }
  }
  return completed;
}

function checkSubscriptionExpiry() {
  const data = snapshot.data;
  if (!data) return;
  const p = data.profile;
  if (p.plan === 'premium' && p.premiumUntil && new Date(p.premiumUntil).getTime() <= Date.now()) {
    p.plan = 'free';
    p.premiumCycle = null;
    p.premiumUntil = null;
    p.cancelAtPeriodEnd = false;
    pushNotification(data, 'Assinatura encerrada', 'Seu período Premium terminou. Seus dados e histórico foram preservados no plano Free.', 'assinatura');
    saveData();
  }
}

export function browserNotify(title: string, body: string) {
  try {
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      new Notification(title, { body });
    }
  } catch {
    /* ambiente sem notificações */
  }
}

/* ------------------------------------------------------------------ */
/* Autenticação                                                        */
/* ------------------------------------------------------------------ */

export interface AuthResult {
  error?: string;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function register(name: string, email: string, password: string): Promise<AuthResult> {
  const cleanName = name.trim();
  const cleanEmail = email.trim().toLowerCase();
  if (cleanName.length < 2) return { error: 'Informe seu nome completo.' };
  if (!EMAIL_RE.test(cleanEmail)) return { error: 'Informe um e-mail válido.' };
  if (password.length < 6) return { error: 'A senha deve ter ao menos 6 caracteres.' };
  const accounts = loadAccounts();
  if (accounts[cleanEmail]) return { error: 'Já existe uma conta com este e-mail.' };
  const salt = randomSalt();
  const hash = await hashPassword(password, salt);
  const account: Account = { id: genId('usr'), name: cleanName, email: cleanEmail, salt, hash, provider: 'local' };
  accounts[cleanEmail] = account;
  writeJSON(ACCOUNTS_KEY, accounts);
  const data = createInitialData(account);
  writeJSON(DATA_PREFIX + account.id, data);
  writeJSON(SESSION_KEY, { userId: account.id });
  currentUserId = account.id;
  snapshot = { ready: true, profile: data.profile, data };
  emit();
  return {};
}

export async function login(email: string, password: string): Promise<AuthResult> {
  const cleanEmail = email.trim().toLowerCase();
  const accounts = loadAccounts();
  const account = accounts[cleanEmail];
  if (!account) return { error: 'E-mail ou senha incorretos.' };
  if (!account.hash) return { error: 'Esta conta foi criada com o Google. Use o botão “Continuar com Google” para entrar.' };
  const hash = await hashPassword(password, account.salt ?? '');
  if (hash !== account.hash) return { error: 'E-mail ou senha incorretos.' };
  currentUserId = account.id;
  const data = readJSON<UserData | null>(DATA_PREFIX + account.id, null) ?? createInitialData(account);
  writeJSON(SESSION_KEY, { userId: account.id });
  snapshot = { ready: true, profile: data.profile, data };
  checkSubscriptionExpiry();
  emit();
  return {};
}

export function logout() {
  currentUserId = null;
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    /* ignora */
  }
  snapshot = { ready: true, profile: null, data: null };
  emit();
}

export function requestPasswordReset(email: string): string {
  const cleanEmail = email.trim().toLowerCase();
  const accounts = loadAccounts();
  if (!EMAIL_RE.test(cleanEmail)) return 'Informe um e-mail válido.';
  const account = accounts[cleanEmail];
  if (!account) return 'Se existir uma conta com este e-mail, enviaremos as instruções de recuperação.';
  if (!account.hash) return 'Esta conta foi criada com o Google e não possui senha local. Use “Continuar com Google” na tela de login.';
  return 'Conta local encontrada. Neste modo (armazenamento local, sem servidor de e-mail) a redefinição não pode ser enviada por e-mail. Entre com sua senha ou crie uma nova conta.';
}

export interface GoogleIdentityInput {
  sub: string;
  email: string;
  name?: string;
  picture?: string;
  emailVerified?: boolean;
}

/**
 * Entra (ou cria conta) com uma identidade Google já validada pelo Google Identity Services.
 * - Se já existe conta local com o mesmo e-mail, vincula o `sub` do Google sem perder dados.
 * - Se o e-mail já está vinculado a outro `sub`, recusa para evitar sequestro de conta.
 * - Contas novas criadas pelo Google não recebem senha local (login apenas via Google).
 */
export async function loginWithGoogle(identity: GoogleIdentityInput): Promise<AuthResult> {
  const cleanEmail = String(identity.email ?? '').trim().toLowerCase();
  const sub = String(identity.sub ?? '').trim();
  if (!sub) return { error: 'Não foi possível validar sua identidade Google.' };
  if (!EMAIL_RE.test(cleanEmail)) return { error: 'Sua conta Google não possui um e-mail válido.' };
  if (identity.emailVerified === false) return { error: 'O e-mail da sua conta Google ainda não foi verificado.' };

  const accounts = loadAccounts();
  let account = accounts[cleanEmail];
  if (account) {
    if (account.googleSub && account.googleSub !== sub) {
      return { error: 'Este e-mail já está vinculado a outra conta Google.' };
    }
    if (!account.googleSub) account.googleSub = sub;
    if (!account.provider) account.provider = 'local';
    if (identity.picture) account.avatarUrl = identity.picture;
    accounts[cleanEmail] = account;
    writeJSON(ACCOUNTS_KEY, accounts);
  } else {
    account = {
      id: genId('usr'),
      name: (identity.name ?? '').trim() || cleanEmail.split('@')[0] || 'Usuário',
      email: cleanEmail,
      salt: '',
      hash: '',
      provider: 'google',
      googleSub: sub,
      ...(identity.picture ? { avatarUrl: identity.picture } : {}),
    };
    accounts[cleanEmail] = account;
    writeJSON(ACCOUNTS_KEY, accounts);
    writeJSON(DATA_PREFIX + account.id, createInitialData(account));
  }

  currentUserId = account.id;
  const data = readJSON<UserData | null>(DATA_PREFIX + account.id, null) ?? createInitialData(account);
  data.profile = {
    ...data.profile,
    authProvider: account.provider ?? 'local',
    ...(account.avatarUrl ? { avatarUrl: account.avatarUrl } : {}),
  };
  writeJSON(DATA_PREFIX + account.id, data);
  writeJSON(SESSION_KEY, { userId: account.id });
  snapshot = { ready: true, profile: data.profile, data };
  checkSubscriptionExpiry();
  emit();
  return {};
}

export async function changePassword(current: string, next: string): Promise<AuthResult> {
  if (!snapshot.profile) return { error: 'Sessão inválida.' };
  const accounts = loadAccounts();
  const account = Object.values(accounts).find((a) => a.id === snapshot.profile!.id);
  if (!account) return { error: 'Conta não encontrada.' };
  if (next.length < 6) return { error: 'A nova senha deve ter ao menos 6 caracteres.' };
  if (account.hash && !account.googleSub) {
    const currentHash = await hashPassword(current, account.salt ?? '');
    if (currentHash !== account.hash) return { error: 'Senha atual incorreta.' };
  }
  const salt = randomSalt();
  account.salt = salt;
  account.hash = await hashPassword(next, salt);
  accounts[account.email] = account;
  writeJSON(ACCOUNTS_KEY, accounts);
  return {};
}

export async function deleteAccount(password: string): Promise<AuthResult> {
  if (!snapshot.profile) return { error: 'Sessão inválida.' };
  const data = requireData();
  const accounts = loadAccounts();
  const account = Object.values(accounts).find((a) => a.id === data.profile.id);
  if (!account) return { error: 'Conta não encontrada.' };
  if (account.hash && !account.googleSub) {
    const hash = await hashPassword(password, account.salt ?? '');
    if (hash !== account.hash) return { error: 'Senha incorreta.' };
  }
  delete accounts[account.email];
  writeJSON(ACCOUNTS_KEY, accounts);
  try {
    localStorage.removeItem(DATA_PREFIX + account.id);
    localStorage.removeItem(SESSION_KEY);
  } catch {
    /* ignora */
  }
  currentUserId = null;
  snapshot = { ready: true, profile: null, data: null };
  emit();
  return {};
}

export function exportData(): string {
  const data = requireData();
  return JSON.stringify({ app: 'VYTRON', exportedAt: nowISO(), profile: data.profile, data }, null, 2);
}

/* ------------------------------------------------------------------ */
/* Perfil e onboarding                                                 */
/* ------------------------------------------------------------------ */

export function updateProfile(patch: Partial<Profile>) {
  const data = requireData();
  data.profile = { ...data.profile, ...patch, notifications: { ...data.profile.notifications, ...(patch.notifications ?? {}) } };
  saveData();
}

export interface OnboardingAnswers {
  objective: Objective;
  place: Place;
  experience: Experience;
  daysPerWeek: number;
  preferredModality: Modality;
}

export function completeOnboarding(answers: OnboardingAnswers) {
  const data = requireData();
  const trainingDays = suggestedTrainingDays(answers.daysPerWeek);
  data.profile = {
    ...data.profile,
    ...answers,
    trainingDays,
    restDays: restDaysFromTraining(trainingDays),
    onboarded: true,
  };
  data.goals = data.goals.filter((g) => g.createdAt.slice(0, 10) !== data.profile.createdAt.slice(0, 10));
  data.goals.push(
    { id: genId('goal'), type: 'treinos_semana', label: `Treinar ${answers.daysPerWeek}x por semana`, target: answers.daysPerWeek, createdAt: nowISO() },
    { id: genId('goal'), type: 'cardio_semana', label: 'Realizar 2 sessões de cardio', target: 2, createdAt: nowISO() },
  );
  pushNotification(data, 'Perfil configurado', `Sua rotina foi ajustada para ${answers.daysPerWeek} dias por semana. Bom treino!`, 'sistema');
  saveData();
}

/* ------------------------------------------------------------------ */
/* Treinos                                                             */
/* ------------------------------------------------------------------ */

export function saveWorkout(input: { id?: string; name: string; modality: Modality; notes: string; exercises: Workout['exercises']; templateId?: string }): { error?: 'limit'; workout?: Workout } {
  const data = requireData();
  const existing = input.id ? data.workouts.find((w) => w.id === input.id) : undefined;
  if (existing) {
    existing.name = input.name;
    existing.modality = input.modality;
    existing.notes = input.notes;
    existing.exercises = input.exercises;
    saveData();
    return { workout: existing };
  }
  if (!isPremiumActive(data.profile) && data.workouts.length >= FREE_CUSTOM_LIMIT) {
    return { error: 'limit' };
  }
  const workout: Workout = {
    id: genId('wk'),
    name: input.name,
    modality: input.modality,
    notes: input.notes,
    exercises: input.exercises,
    templateId: input.templateId,
    createdAt: nowISO(),
  };
  data.workouts.unshift(workout);
  saveData();
  return { workout };
}

export function deleteWorkout(id: string) {
  const data = requireData();
  data.workouts = data.workouts.filter((w) => w.id !== id);
  saveData();
}

export function duplicateWorkout(id: string): { error?: 'limit' } {
  const data = requireData();
  const src = data.workouts.find((w) => w.id === id);
  if (!src) return {};
  if (!isPremiumActive(data.profile) && data.workouts.length >= FREE_CUSTOM_LIMIT) return { error: 'limit' };
  data.workouts.unshift({ ...src, id: genId('wk'), name: `${src.name} (cópia)`, createdAt: nowISO(), exercises: src.exercises.map((ex) => ({ ...ex, id: genId('we') })) });
  saveData();
  return {};
}

/* ------------------------------------------------------------------ */
/* Sessões / Atividades                                                */
/* ------------------------------------------------------------------ */

export interface SessionInput {
  workoutId?: string;
  name: string;
  modality: Modality;
  startedAt: string;
  durationSec: number;
  exercises?: SessionExercise[];
  cardio?: CardioInfo;
}

export function logSession(input: SessionInput): WorkoutSession {
  const data = requireData();
  const finishedAt = nowISO();
  let caloriesEst: number;
  if (input.modality === 'cardio') {
    const base = input.cardio?.calories && input.cardio.calories > 0 ? input.cardio.calories : estimateCardioCalories(input.cardio?.activity ?? input.name, input.durationSec);
    caloriesEst = Math.round(base);
  } else {
    caloriesEst = estimateWorkoutCalories(input.modality, input.durationSec);
  }
  const session: WorkoutSession = {
    id: genId('ses'),
    workoutId: input.workoutId,
    name: input.name,
    modality: input.modality,
    startedAt: input.startedAt,
    finishedAt,
    durationSec: Math.max(1, Math.round(input.durationSec)),
    exercises: input.exercises,
    cardio: input.cardio ? { ...input.cardio, durationSec: Math.round(input.cardio.durationSec) } : undefined,
    caloriesEst,
    points: sessionPoints(input.modality, input.durationSec),
  };
  data.sessions.unshift(session);
  checkChallenges(data);
  checkGoalNotices(data);
  unlockAchievements(data);
  saveData();
  return session;
}

export function deleteSession(id: string) {
  const data = requireData();
  data.sessions = data.sessions.filter((s) => s.id !== id);
  saveData();
}

/* ------------------------------------------------------------------ */
/* Metas                                                               */
/* ------------------------------------------------------------------ */

export function addGoal(type: GoalType, label: string, target: number): { error?: string } {
  const data = requireData();
  const clean = label.trim();
  if (clean.length < 3) return { error: 'Descreva a meta.' };
  if (!Number.isFinite(target) || target <= 0) return { error: 'Informe um valor alvo válido.' };
  data.goals.push({ id: genId('goal'), type, label: clean, target, createdAt: nowISO() });
  saveData();
  return {};
}

export function removeGoal(id: string) {
  const data = requireData();
  data.goals = data.goals.filter((g) => g.id !== id);
  saveData();
}

/* ------------------------------------------------------------------ */
/* Desafios e conquistas                                               */
/* ------------------------------------------------------------------ */

export function joinChallenge(id: string): { error?: 'premium' | 'notfound' } {
  const data = requireData();
  const def = CHALLENGES.find((c) => c.id === id);
  if (!def) return { error: 'notfound' };
  if (def.premium && !isPremiumActive(data.profile)) return { error: 'premium' };
  data.challenges[id] = { joinedAt: nowISO() };
  pushNotification(data, 'Desafio iniciado', `Você entrou no desafio "${def.title}". Mantenha a consistência!`, 'sistema');
  saveData();
  return {};
}

export function leaveChallenge(id: string) {
  const data = requireData();
  const def = challengeDef(id);
  delete data.challenges[id];
  if (def) pushNotification(data, 'Desafio encerrado', `Você saiu do desafio "${def.title}".`, 'sistema');
  saveData();
}

/* ------------------------------------------------------------------ */
/* Bem-estar                                                           */
/* ------------------------------------------------------------------ */

export function addWater(ml: number, date: string = todayISO()) {
  const data = requireData();
  if (!ml) return;
  const existing = data.hydration.find((h) => h.date === date);
  if (existing) existing.ml = Math.max(0, existing.ml + ml);
  else {
    const log: HydrationLog = { id: genId('h2o'), date, ml: Math.max(0, ml) };
    data.hydration.push(log);
  }
  unlockAchievements(data);
  saveData();
}

export function setHydrationGoal(ml: number) {
  const data = requireData();
  data.profile.hydrationGoalMl = Math.max(250, Math.round(ml));
  saveData();
}

export function addSleep(hours: number, date: string = todayISO()): { error?: string } {
  if (!Number.isFinite(hours) || hours <= 0 || hours > 24) return { error: 'Informe entre 0 e 24 horas.' };
  const data = requireData();
  data.sleep = data.sleep.filter((s) => s.date !== date);
  const log: SleepLog = { id: genId('slp'), date, hours: Math.round(hours * 10) / 10 };
  data.sleep.push(log);
  saveData();
  return {};
}

export function removeSleep(id: string) {
  const data = requireData();
  data.sleep = data.sleep.filter((s) => s.id !== id);
  saveData();
}

export function addBodyMetric(input: Omit<BodyMetric, 'id'>): { error?: string } {
  const data = requireData();
  const hasValue = [input.weightKg, input.waistCm, input.armCm, input.chestCm, input.thighCm].some((v) => typeof v === 'number' && v > 0);
  if (!hasValue) return { error: 'Informe ao menos uma medida.' };
  data.bodyMetrics.push({ ...input, id: genId('bm') });
  unlockAchievements(data);
  saveData();
  return {};
}

export function removeBodyMetric(id: string) {
  const data = requireData();
  data.bodyMetrics = data.bodyMetrics.filter((m) => m.id !== id);
  saveData();
}

/* ------------------------------------------------------------------ */
/* Notificações                                                        */
/* ------------------------------------------------------------------ */

export function markNotificationRead(id: string) {
  const data = requireData();
  const n = data.notifications.find((x) => x.id === id);
  if (n) {
    n.read = true;
    saveData();
  }
}

export function markAllNotificationsRead() {
  const data = requireData();
  data.notifications.forEach((n) => (n.read = true));
  saveData();
}

export function clearReadNotifications() {
  const data = requireData();
  data.notifications = data.notifications.filter((n) => !n.read);
  saveData();
}

export async function requestNotificationPermission(): Promise<boolean> {
  if (typeof Notification === 'undefined') return false;
  if (Notification.permission === 'granted') return true;
  try {
    const res = await Notification.requestPermission();
    return res === 'granted';
  } catch {
    return false;
  }
}

/** Dispara lembrete local do treino uma vez por dia (quando permitido). */
export function maybeRemindWorkout() {
  const data = snapshot.data;
  if (!data) return;
  const p = data.profile;
  if (!p.notifications.enabled || !p.notifications.workout) return;
  if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
  const today = todayISO();
  const key = `vytrons.reminder.${p.id}.${today}`;
  if (localStorage.getItem(key)) return;
  const now = new Date();
  if (now.getHours() < p.notifications.hour) return;
  const dow = now.getDay();
  if (p.restDays.includes(dow) || !p.trainingDays.includes(dow)) return;
  if (activeDaySet(data.sessions).has(today)) return;
  localStorage.setItem(key, '1');
  browserNotify('VYTRON — Hora de treinar', 'Seu treino está programado para hoje. Mantenha a disciplina!');
}

/** Gera um relatório local da semana anterior uma vez por semana, quando ativado. */
export function maybeSendWeeklyReport() {
  const data = snapshot.data;
  if (!data) return;
  const p = data.profile;
  if (!p.notifications.enabled || !p.notifications.weeklyReport) return;
  const thisWeekStart = weekISO()[0];
  const key = `vytrons.weeklyReport.${p.id}.${thisWeekStart}`;
  try {
    if (localStorage.getItem(key)) return;
  } catch {
    return;
  }
  const lastWeek = Array.from({ length: 7 }, (_, i) => addDays(thisWeekStart, -7 + i));
  const list = data.sessions.filter((s) => lastWeek.includes(toISO(new Date(s.finishedAt))));
  if (list.length > 0) {
    const totalMin = Math.round(list.reduce((a, s) => a + s.durationSec, 0) / 60);
    const cardio = list.filter((s) => s.modality === 'cardio').length;
    const body = `Na semana anterior você registrou ${list.length} ${list.length === 1 ? 'sessão' : 'sessões'}, ${totalMin} min de atividade e ${cardio} de cardio.`;
    pushNotification(data, 'Relatório semanal', body, 'relatorio');
    if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      browserNotify('VYTRON — Relatório semanal', body);
    }
    try {
      localStorage.setItem(key, '1');
    } catch {
      /* ignora */
    }
    saveData();
  } else {
    try {
      localStorage.setItem(key, '1');
    } catch {
      /* ignora */
    }
  }
}

/* ------------------------------------------------------------------ */
/* Assinatura (ativação local de demonstração, sem cobrança real)      */
/* ------------------------------------------------------------------ */

export function activatePremium(cycle: PremiumCycle) {
  const data = requireData();
  const now = new Date();
  const until = new Date(now);
  if (cycle === 'monthly') until.setMonth(until.getMonth() + 1);
  else until.setFullYear(until.getFullYear() + 1);
  data.profile.plan = 'premium';
  data.profile.premiumCycle = cycle;
  data.profile.premiumUntil = until.toISOString();
  data.profile.cancelAtPeriodEnd = false;
  const amount = cycle === 'monthly' ? PREMIUM_MONTHLY : PREMIUM_YEARLY;
  data.transactions.unshift({
    id: genId('tx'),
    date: nowISO(),
    plan: 'premium',
    cycle,
    amount,
    status: 'local_demo',
    note: 'Ativação local de demonstração — nenhuma cobrança real foi feita.',
  });
  pushNotification(data, 'Assinatura atualizada', `Plano Premium (${cycle === 'monthly' ? 'mensal' : 'anual'}) ativo até ${toISO(until)}.`, 'assinatura');
  saveData();
}

export function cancelPremium() {
  const data = requireData();
  if (data.profile.plan !== 'premium') return;
  data.profile.cancelAtPeriodEnd = true;
  const until = data.profile.premiumUntil ? toISO(new Date(data.profile.premiumUntil)) : '';
  pushNotification(data, 'Assinatura cancelada', `Você mantém o Premium até ${until}. Depois disso, seus dados continuam no plano Free.`, 'assinatura');
  saveData();
}

export function resumePremium() {
  const data = requireData();
  data.profile.cancelAtPeriodEnd = false;
  pushNotification(data, 'Assinatura reativada', 'A renovação automática do Premium foi retomada.', 'assinatura');
  saveData();
}

/* Reexporta utilidades para conveniência das telas */
export { ACHIEVEMENTS, CHALLENGES };
export const servicesMeta = { backend: 'local' as const, dataVersion: 1 };
