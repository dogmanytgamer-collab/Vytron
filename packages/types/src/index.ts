export type Modality = 'musculacao' | 'cardio' | 'casa';
export type Experience = 'iniciante' | 'intermediario' | 'avancado';
export type Place = 'academia' | 'casa' | 'ambos';
export type Objective = 'condicionamento' | 'resistencia' | 'forca' | 'consistencia' | 'evolucao';
export type PlanId = 'free' | 'premium';
export type PremiumCycle = 'monthly' | 'yearly';

export interface Exercise {
  id: string;
  name: string;
  modality: Modality;
  group: string;
  equipment: string;
  level: Experience;
  instructions: string;
  tips: string;
  premium?: boolean;
}

export type TemplatePreset = [name: string, sets: number, reps: string, restSec: number];

export interface WorkoutTemplate {
  id: string;
  name: string;
  modality: Modality;
  level: Experience;
  durationMin: number;
  description: string;
  exercises: TemplatePreset[];
  premium: boolean;
}

export interface WorkoutExercise {
  id: string;
  name: string;
  exerciseId?: string;
  sets: number;
  reps: number;
  loadKg: number;
  restSec: number;
}

export interface Workout {
  id: string;
  name: string;
  modality: Modality;
  notes: string;
  exercises: WorkoutExercise[];
  createdAt: string;
  templateId?: string;
}

export interface SetLog {
  setNumber: number;
  reps: number;
  loadKg: number;
}

export interface SessionExercise {
  name: string;
  sets: SetLog[];
}

export interface CardioInfo {
  activity: string;
  distanceKm?: number;
  durationSec: number;
  calories?: number;
  speedKmh?: number;
  pace?: string;
}

export interface WorkoutSession {
  id: string;
  workoutId?: string;
  name: string;
  modality: Modality;
  startedAt: string;
  finishedAt: string;
  durationSec: number;
  exercises?: SessionExercise[];
  cardio?: CardioInfo;
  caloriesEst: number;
  points: number;
}

export type GoalType = 'treinos_semana' | 'cardio_semana' | 'rotina' | 'peso';

export interface Goal {
  id: string;
  type: GoalType;
  label: string;
  target: number;
  createdAt: string;
}

export interface ChallengeProgress {
  joinedAt: string;
  completedAt?: string;
}

export interface AppNotification {
  id: string;
  title: string;
  body: string;
  kind: 'treino' | 'meta' | 'conquista' | 'relatorio' | 'assinatura' | 'sistema';
  createdAt: string;
  read: boolean;
}

export interface HydrationLog {
  id: string;
  date: string; // YYYY-MM-DD
  ml: number;
}

export interface SleepLog {
  id: string;
  date: string;
  hours: number;
}

export interface BodyMetric {
  id: string;
  date: string;
  weightKg?: number;
  waistCm?: number;
  armCm?: number;
  chestCm?: number;
  thighCm?: number;
}

export interface Transaction {
  id: string;
  date: string;
  plan: PlanId;
  cycle?: PremiumCycle;
  amount: number;
  status: 'local_demo' | 'paid' | 'canceled';
  note: string;
}

export interface NotificationSettings {
  enabled: boolean;
  workout: boolean;
  weeklyReport: boolean;
  achievements: boolean;
  hour: number;
}

export interface Profile {
  id: string;
  name: string;
  email: string;
  /** Origem do acesso: conta local (e-mail + senha) ou criada/vinculada com o Google. */
  authProvider?: 'local' | 'google';
  avatarUrl?: string;
  createdAt: string;
  onboarded: boolean;
  objective?: Objective;
  place?: Place;
  experience?: Experience;
  daysPerWeek: number;
  trainingDays: number[]; // 0=Dom ... 6=Sab
  preferredModality?: Modality;
  restDays: number[];
  hydrationGoalMl: number;
  sleepGoalH: number;
  weightGoalKg?: number;
  plan: PlanId;
  premiumCycle?: PremiumCycle | null;
  premiumUntil?: string | null;
  cancelAtPeriodEnd?: boolean;
  notifications: NotificationSettings;
}

export interface UserData {
  profile: Profile;
  workouts: Workout[];
  sessions: WorkoutSession[];
  goals: Goal[];
  challenges: Record<string, ChallengeProgress>;
  achievements: Record<string, string>;
  notifications: AppNotification[];
  hydration: HydrationLog[];
  sleep: SleepLog[];
  bodyMetrics: BodyMetric[];
  transactions: Transaction[];
  dismissedSuggestions?: string[];
}

export interface Challenge {
  id: string;
  title: string;
  description: string;
  days: 7 | 15 | 30;
  metric: 'treinos' | 'cardio' | 'consistencia';
  target: number;
  premium: boolean;
}

export interface AchievementDef {
  id: string;
  name: string;
  description: string;
  icon: string;
}
