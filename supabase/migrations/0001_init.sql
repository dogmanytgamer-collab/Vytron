-- ============================================================================
-- VYTRON · Migração inicial do Supabase (PostgreSQL)
-- Arquivo: supabase/migrations/0001_init.sql
--
-- IMPORTANTE: esta migração ainda NÃO foi aplicada. A build atual funciona com
-- persistência local no dispositivo (LocalBackend em packages/services). Este
-- schema prepara a sincronização futura entre dispositivos, autenticação
-- gerenciada e validação de assinaturas no servidor.
--
-- Como aplicar:
--   1. Crie um projeto no Supabase.
--   2. Rode este arquivo no SQL Editor (ou `supabase db push` com a CLI).
--   3. Configure VITE_SUPABASE_URL e VITE_SUPABASE_ANON_KEY no .env do frontend
--      e implemente o SupabaseBackend em packages/services (ver docs/database.md).
--
-- Regras de segurança:
--   • RLS habilitado em todas as tabelas; cada usuário só acessa os próprios dados.
--   • Campos de assinatura do perfil (plan, premium_cycle, premium_until,
--     cancel_at_period_end) só podem ser alterados por service_role (backend).
--   • A tabela transactions é somente leitura para o usuário autenticado;
--     inserções/atualizações acontecem exclusivamente via backend confiável
--     (ex.: Edge Function que valida o pagamento no provedor).
--   • A chave service_role NUNCA deve ser exposta no frontend.
-- ============================================================================

create extension if not exists pgcrypto;

-- ----------------------------------------------------------------------------
-- Utilidades
-- ----------------------------------------------------------------------------

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ----------------------------------------------------------------------------
-- profiles (1:1 com auth.users)
-- ----------------------------------------------------------------------------

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 2 and 60),
  email text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  onboarded boolean not null default false,
  objective text check (objective in ('condicionamento', 'resistencia', 'forca', 'consistencia', 'evolucao')),
  place text check (place in ('academia', 'casa', 'ambos')),
  experience text check (experience in ('iniciante', 'intermediario', 'avancado')),
  days_per_week smallint not null default 3 check (days_per_week between 1 and 7),
  training_days smallint[] not null default '{1,3,5}'::smallint[],
  rest_days smallint[] not null default '{0,2,4,6}'::smallint[],
  preferred_modality text check (preferred_modality in ('musculacao', 'cardio', 'casa')),
  weight_goal_kg numeric(5,1) check (weight_goal_kg is null or weight_goal_kg between 20 and 400),
  hydration_goal_ml integer not null default 2000 check (hydration_goal_ml between 250 and 10000),
  sleep_goal_h numeric(3,1) not null default 8 check (sleep_goal_h between 4 and 14),
  -- Campos privilegiados (protegidos pelo trigger abaixo).
  plan text not null default 'free' check (plan in ('free', 'premium')),
  premium_cycle text check (premium_cycle in ('monthly', 'yearly')),
  premium_until timestamptz,
  cancel_at_period_end boolean not null default false,
  notifications jsonb not null default
    '{"enabled":false,"workout":true,"weeklyReport":true,"achievements":true,"hour":18}'::jsonb,
  dismissed_suggestions text[] not null default '{}'::text[]
);

comment on table public.profiles is 'Perfil do usuário VYTRON (1:1 com auth.users). Campos de assinatura são somente leitura para o cliente.';

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Cria o perfil automaticamente quando uma conta nasce no Supabase Auth.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text;
begin
  v_name := btrim(coalesce(new.raw_user_meta_data ->> 'name', ''));
  if char_length(v_name) < 2 then
    v_name := left(coalesce(split_part(new.email, '@', 1), 'Atleta'), 60);
    if char_length(v_name) < 2 then
      v_name := 'Atleta';
    end if;
  end if;

  insert into public.profiles (id, name, email, created_at)
  values (new.id, v_name, coalesce(new.email, ''), coalesce(new.created_at, now()))
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Impede que o próprio usuário altere plano/período Premium via API.
create or replace function public.protect_profile_privileged_fields()
returns trigger
language plpgsql
as $$
begin
  -- service_role (backend) e postgres (SQL Editor/migrações) podem alterar;
  -- qualquer outro papel (authenticated/anon) tem os campos preservados.
  if coalesce(auth.role(), '') <> 'service_role' and current_user not in ('postgres', 'supabase_admin') then
    if tg_op = 'INSERT' then
      new.plan := 'free';
      new.premium_cycle := null;
      new.premium_until := null;
      new.cancel_at_period_end := false;
    else
      new.plan := old.plan;
      new.premium_cycle := old.premium_cycle;
      new.premium_until := old.premium_until;
      new.cancel_at_period_end := old.cancel_at_period_end;
    end if;
  end if;
  return new;
end;
$$;

create trigger profiles_protect_privileged
  before insert or update on public.profiles
  for each row execute function public.protect_profile_privileged_fields();

-- ----------------------------------------------------------------------------
-- workouts (rotinas personalizadas)
-- ----------------------------------------------------------------------------

create table if not exists public.workouts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 80),
  modality text not null check (modality in ('musculacao', 'cardio', 'casa')),
  notes text not null default '',
  template_id text,
  -- Array JSON no formato WorkoutExercise[] (ver packages/types).
  exercises jsonb not null default '[]'::jsonb check (jsonb_typeof(exercises) = 'array'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists workouts_user_created_idx on public.workouts (user_id, created_at desc);

create trigger workouts_set_updated_at
  before update on public.workouts
  for each row execute function public.set_updated_at();

-- ----------------------------------------------------------------------------
-- sessions (sessões concluídas: musculação, casa e cardio)
-- ----------------------------------------------------------------------------

create table if not exists public.sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  workout_id uuid references public.workouts (id) on delete set null,
  name text not null,
  modality text not null check (modality in ('musculacao', 'cardio', 'casa')),
  started_at timestamptz not null,
  finished_at timestamptz not null,
  duration_sec integer not null check (duration_sec >= 0),
  exercises jsonb not null default '[]'::jsonb check (jsonb_typeof(exercises) = 'array'),
  cardio jsonb check (cardio is null or jsonb_typeof(cardio) = 'object'),
  calories_est integer not null default 0 check (calories_est >= 0),
  points integer not null default 0 check (points >= 0),
  created_at timestamptz not null default now(),
  check (finished_at >= started_at)
);

create index if not exists sessions_user_finished_idx on public.sessions (user_id, finished_at desc);

-- ----------------------------------------------------------------------------
-- goals (metas)
-- ----------------------------------------------------------------------------

create table if not exists public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  type text not null check (type in ('treinos_semana', 'cardio_semana', 'rotina', 'peso')),
  label text not null check (char_length(btrim(label)) between 1 and 120),
  target numeric(8,2) not null check (target > 0),
  created_at timestamptz not null default now()
);

create index if not exists goals_user_idx on public.goals (user_id, created_at);

-- ----------------------------------------------------------------------------
-- challenges (adesões aos desafios)
-- ----------------------------------------------------------------------------

create table if not exists public.challenges (
  user_id uuid not null references auth.users (id) on delete cascade,
  challenge_id text not null,
  joined_at timestamptz not null default now(),
  completed_at timestamptz,
  primary key (user_id, challenge_id)
);

-- ----------------------------------------------------------------------------
-- achievements (conquistas desbloqueadas)
-- ----------------------------------------------------------------------------

create table if not exists public.achievements (
  user_id uuid not null references auth.users (id) on delete cascade,
  achievement_id text not null,
  unlocked_at date not null default current_date,
  primary key (user_id, achievement_id)
);

-- ----------------------------------------------------------------------------
-- notifications (central de notificações do app)
-- ----------------------------------------------------------------------------

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null,
  body text not null default '',
  kind text not null default 'sistema'
    check (kind in ('treino', 'meta', 'conquista', 'relatorio', 'assinatura', 'sistema')),
  read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists notifications_user_created_idx on public.notifications (user_id, created_at desc);

-- ----------------------------------------------------------------------------
-- wellness: hidratação, sono e medidas corporais
-- ----------------------------------------------------------------------------

create table if not exists public.hydration_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  date date not null default current_date,
  ml integer not null check (ml between 0 and 20000),
  updated_at timestamptz not null default now(),
  unique (user_id, date)
);

create trigger hydration_logs_set_updated_at
  before update on public.hydration_logs
  for each row execute function public.set_updated_at();

create table if not exists public.sleep_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  date date not null default current_date,
  hours numeric(3,1) not null check (hours > 0 and hours <= 24),
  updated_at timestamptz not null default now(),
  unique (user_id, date)
);

create trigger sleep_logs_set_updated_at
  before update on public.sleep_logs
  for each row execute function public.set_updated_at();

create table if not exists public.body_metrics (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  date date not null default current_date,
  weight_kg numeric(5,1) check (weight_kg is null or weight_kg between 20 and 400),
  waist_cm numeric(5,1) check (waist_cm is null or (waist_cm > 0 and waist_cm <= 500)),
  arm_cm numeric(5,1) check (arm_cm is null or (arm_cm > 0 and arm_cm <= 500)),
  chest_cm numeric(5,1) check (chest_cm is null or (chest_cm > 0 and chest_cm <= 500)),
  thigh_cm numeric(5,1) check (thigh_cm is null or (thigh_cm > 0 and thigh_cm <= 500)),
  created_at timestamptz not null default now(),
  check (
    coalesce(weight_kg, waist_cm, arm_cm, chest_cm, thigh_cm) is not null
  )
);

create index if not exists body_metrics_user_date_idx on public.body_metrics (user_id, date desc);

-- ----------------------------------------------------------------------------
-- transactions (histórico financeiro — escrita apenas pelo backend)
-- ----------------------------------------------------------------------------
-- Valores em centavos para evitar erro de ponto flutuante:
--   mensal = 990 (R$ 9,90) · anual = 7990 (R$ 79,90)
-- status 'local_demo' existe apenas no modo local do app e não deve ser criado
-- no servidor; em produção o backend registra apenas pagamentos confirmados
-- pelo provedor (ex.: Stripe, Mercado Pago, Google Play Billing).

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  cycle text not null check (cycle in ('monthly', 'yearly')),
  amount_cents integer not null check (amount_cents >= 0),
  status text not null default 'pending'
    check (status in ('pending', 'paid', 'failed', 'refunded', 'canceled')),
  provider text,
  provider_ref text,
  note text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists transactions_user_created_idx on public.transactions (user_id, created_at desc);

-- ----------------------------------------------------------------------------
-- Row Level Security
-- ----------------------------------------------------------------------------

alter table public.profiles enable row level security;
alter table public.workouts enable row level security;
alter table public.sessions enable row level security;
alter table public.goals enable row level security;
alter table public.challenges enable row level security;
alter table public.achievements enable row level security;
alter table public.notifications enable row level security;
alter table public.hydration_logs enable row level security;
alter table public.sleep_logs enable row level security;
alter table public.body_metrics enable row level security;
alter table public.transactions enable row level security;

-- profiles: o usuário lê e edita apenas o próprio perfil (sem tocar nos campos privilegiados).
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select to authenticated
  using (id = auth.uid());

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert to authenticated
  with check (id = auth.uid());

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

-- Política padrão "dono do dado" para as tabelas com user_id.
do $$
declare
  t text;
begin
  foreach t in array array[
    'workouts', 'sessions', 'goals', 'challenges', 'achievements',
    'notifications', 'hydration_logs', 'sleep_logs', 'body_metrics'
  ]
  loop
    execute format('drop policy if exists "%s_select_own" on public.%I', t, t);
    execute format('drop policy if exists "%s_insert_own" on public.%I', t, t);
    execute format('drop policy if exists "%s_update_own" on public.%I', t, t);
    execute format('drop policy if exists "%s_delete_own" on public.%I', t, t);

    execute format('create policy "%s_select_own" on public.%I for select to authenticated using (user_id = auth.uid())', t, t);
    execute format('create policy "%s_insert_own" on public.%I for insert to authenticated with check (user_id = auth.uid())', t, t);
    execute format('create policy "%s_update_own" on public.%I for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid())', t, t);
    execute format('create policy "%s_delete_own" on public.%I for delete to authenticated using (user_id = auth.uid())', t, t);
  end loop;
end;
$$;

-- transactions: usuário só visualiza o próprio histórico; escrita é do backend.
drop policy if exists "transactions_select_own" on public.transactions;
create policy "transactions_select_own" on public.transactions
  for select to authenticated
  using (user_id = auth.uid());

-- ----------------------------------------------------------------------------
-- Privilégios
-- ----------------------------------------------------------------------------
-- O Supabase já concede privilégios padrão ao schema public; reforçamos aqui
-- para deixar explícito o que cada papel pode fazer.

grant usage on schema public to anon, authenticated, service_role;

grant select, insert, update, delete on
  public.profiles,
  public.workouts,
  public.sessions,
  public.goals,
  public.challenges,
  public.achievements,
  public.notifications,
  public.hydration_logs,
  public.sleep_logs,
  public.body_metrics
to authenticated;

grant select on public.transactions to authenticated;
revoke insert, update, delete on public.transactions from authenticated, anon;

grant all privileges on all tables in schema public to service_role;

-- ============================================================================
-- Fim da migração 0001_init.sql
-- ============================================================================
