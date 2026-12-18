# Banco de dados e persistência — VYTRON

Este documento descreve (1) o armazenamento local usado pela build atual e (2) o schema Supabase preparado para a etapa de backend gerenciado.

## 1. Persistência atual (modo local)

Implementação: `packages/services/src/index.ts` (`LocalBackend`), sobre `localStorage`, disponível em navegadores, Electron e WebView do Capacitor.

| Chave | Conteúdo |
| --- | --- |
| `vytrons.accounts.v1` | Mapa `email → { id, name, email, salt, hash }`. A senha nunca é gravada em texto puro. |
| `vytrons.session.v1` | `{ userId }` da sessão ativa. |
| `vytrons.data.v1.<userId>` | Objeto `UserData` completo do usuário (ver abaixo). |
| `vytrons.weeklyReport.<userId>.<segunda-feira>` | Controle interno para não repetir o relatório semanal local. |

### Estrutura de `UserData`

```
UserData
├─ profile            Profile (nome, e-mail, onboarding, objetivo, local, experiência,
│                     dias/semana, trainingDays, restDays, modalidade preferida,
│                     metas de hidratação/sono/peso, plano, ciclo Premium, premiumUntil,
│                     cancelAtPeriodEnd, preferências de notificação)
├─ workouts[]         Workout { id, name, modality, notes, templateId?, createdAt,
│                               exercises: [{ id, name, exerciseId?, sets, reps, loadKg, restSec }] }
├─ sessions[]         WorkoutSession { id, workoutId?, name, modality, startedAt, finishedAt,
│                                     durationSec, exercises?, cardio?, caloriesEst, points }
├─ goals[]            Goal { id, type: treinos_semana|cardio_semana|rotina|peso, label, target, createdAt }
├─ challenges{}       challengeId → { joinedAt, completedAt? }
├─ achievements{}     achievementId → data ISO de desbloqueio
├─ notifications[]    AppNotification { id, title, body, kind, createdAt, read }
├─ hydration[]        { id, date (YYYY-MM-DD), ml }         — um registro por dia (soma)
├─ sleep[]            { id, date (YYYY-MM-DD), hours }      — um registro por dia (substitui)
├─ bodyMetrics[]      { id, date, weightKg?, waistCm?, armCm?, chestCm?, thighCm? }
├─ transactions[]     { id, date, plan, cycle?, amount, status: local_demo|paid|canceled, note }
├─ dismissedSuggestions? string[]
└─ goalNotices?       (interno) goalId → semana ISO do último aviso de meta alcançada
```

### Operações expostas por `packages/services` e reexportadas em `apps/web/src/store.ts`

- **Conta:** `register`, `login`, `logout`, `requestPasswordReset`, `changePassword`, `deleteAccount`, `exportData`, `updateProfile`, `completeOnboarding`.
- **Treinos:** `saveWorkout`, `deleteWorkout`, `duplicateWorkout`, `logSession`, `deleteSession`.
- **Metas e desafios:** `addGoal`, `removeGoal`, `joinChallenge`, `leaveChallenge`.
- **Bem-estar:** `addWater`, `setHydrationGoal`, `addSleep`, `removeSleep`, `addBodyMetric`, `removeBodyMetric`.
- **Notificações:** `markNotificationRead`, `markAllNotificationsRead`, `clearReadNotifications`, `requestNotificationPermission`, `maybeRemindWorkout`, `maybeSendWeeklyReport`, `pushNotification` (interno), `browserNotify`.
- **Assinatura:** `activatePremium`, `cancelPremium`, `resumePremium`.
- **Store:** `initStore`, `subscribe`, `getSnapshot`, reexports de `ACHIEVEMENTS` e `CHALLENGES`.

### Regras de assinatura no modo local

- `activatePremium('monthly' | 'yearly')` define `plan = 'premium'`, `premiumCycle`, `premiumUntil` (+1 mês ou +12 meses), `cancelAtPeriodEnd = false` e registra em `transactions`:
  - `amount`: 9.9 ou 79.9 (valor de referência);
  - `status`: `'local_demo'`;
  - `note`: “Ativação local de demonstração — nenhuma cobrança real foi feita.”
- `cancelPremium()` define `cancelAtPeriodEnd = true`; **não** altera `plan` nem apaga dados. O acesso continua até `premiumUntil`.
- `resumePremium()` limpa `cancelAtPeriodEnd` enquanto o período está ativo.
- `checkSubscriptionExpiry()` (chamado ao carregar a sessão) rebaixa para `free` quando `premiumUntil` vence, preservando todos os dados e registrando notificação.
- `isPremiumActive(profile)` em `@vytrons/core` é a única fonte de verdade para liberar recursos Premium, tanto para o gating de UI quanto para validações do backend local.

### Limitações inerentes ao modo local

- Dados não saem do dispositivo; cada navegador/instalação tem seu próprio armazenamento.
- Limpar dados do navegador/app ou trocar de dispositivo perde o acesso local (por isso existe exportação JSON).
- O bloqueio de limites (5 rotinas no Free, desafios Premium etc.) é aplicado no cliente; em produção essas regras devem ser reforçadas no servidor (RLS/Edge Functions).
- O armazenamento tem cota (alguns MB); o volume de treinos/sessões em JSON é pequeno, mas exportações frequentes são recomendadas.

## 2. Schema Supabase (pronto para integração)

Arquivo: `supabase/migrations/0001_init.sql`. **Ainda não aplicado** — não havia projeto/credenciais Supabase no ambiente.

### Tabelas

| Tabela | Chave | Campos principais |
| --- | --- | --- |
| `profiles` | `id` = `auth.users.id` | `name`, `email`, `created_at`, `updated_at`, `onboarded`, `objective`, `place`, `experience`, `days_per_week`, `training_days[]`, `rest_days[]`, `preferred_modality`, `weight_goal_kg`, `hydration_goal_ml`, `sleep_goal_h`, `plan`, `premium_cycle`, `premium_until`, `cancel_at_period_end`, `notifications jsonb`, `dismissed_suggestions[]` |
| `workouts` | `id` uuid | `user_id`, `name`, `modality`, `notes`, `template_id`, `exercises jsonb` (`WorkoutExercise[]`), `created_at`, `updated_at` |
| `sessions` | `id` uuid | `user_id`, `workout_id` (FK opcional), `name`, `modality`, `started_at`, `finished_at`, `duration_sec`, `exercises jsonb` (`SessionExercise[]`), `cardio jsonb`, `calories_est`, `points`, `created_at` |
| `goals` | `id` uuid | `user_id`, `type`, `label`, `target`, `created_at` |
| `challenges` | `(user_id, challenge_id)` | `joined_at`, `completed_at` |
| `achievements` | `(user_id, achievement_id)` | `unlocked_at` (date) |
| `notifications` | `id` uuid | `user_id`, `title`, `body`, `kind`, `read`, `created_at` |
| `hydration_logs` | `id` uuid, único `(user_id, date)` | `ml` (0–20000), `updated_at` |
| `sleep_logs` | `id` uuid, único `(user_id, date)` | `hours` (0–24, 1 casa decimal), `updated_at` |
| `body_metrics` | `id` uuid | `user_id`, `date`, `weight_kg`, `waist_cm`, `arm_cm`, `chest_cm`, `thigh_cm`, `created_at` |
| `transactions` | `id` uuid | `user_id`, `cycle` (`monthly`/`yearly`), `amount_cents`, `status` (`pending`/`paid`/`failed`/`refunded`/`canceled`), `provider`, `provider_ref`, `note`, `created_at` |

Catálogos estáticos (exercícios, modelos, desafios e conquistas) continuam no bundle (`packages/core/src/seed.ts`) nesta fase; podem migrar para tabelas somente leitura no futuro.

### Row Level Security

- RLS habilitado em todas as tabelas.
- `profiles`: `select`/`insert`/`update` somente para `id = auth.uid()`; não há política de `delete` (a exclusão da conta remove o perfil em cascata via `auth.users`).
- Tabelas com `user_id`: políticas `select`, `insert`, `update`, `delete` restritas a `user_id = auth.uid()`.
- `transactions`: apenas `select` do próprio usuário; `insert/update/delete` revogados de `authenticated`/`anon`. Escrita via `service_role` (backend).
- `service_role` tem acesso total (ignora RLS por design do Supabase) — **nunca usar no frontend**.

### Proteções no servidor

- **Trigger `profiles_protect_privileged`**: em `INSERT`/`UPDATE` feitos por papéis diferentes de `service_role` e fora de `postgres`/`supabase_admin`, os campos `plan`, `premium_cycle`, `premium_until` e `cancel_at_period_end` são forçados aos valores padrão/anteriores. Assim, mesmo que o cliente tente alterar o plano via API REST, a alteração é ignorada.
- **Trigger `on_auth_user_created`** em `auth.users`: cria automaticamente o `profiles` correspondente (com nome vindo de `raw_user_meta_data->>'name'` ou prefixo do e-mail).
- **`updated_at`** mantido por triggers `set_updated_at` em `profiles`, `workouts`, `hydration_logs` e `sleep_logs`.

### Mapeamento app → Supabase (sugestão de implementação)

| App (`UserData`) | Supabase |
| --- | --- |
| `profile` (campos gerais) | `profiles` (mesmos nomes em snake_case) |
| `profile.notifications` | `profiles.notifications` (jsonb) |
| `profile.dismissedSuggestions` | `profiles.dismissed_suggestions` |
| `profile.plan/premiumCycle/premiumUntil/cancelAtPeriodEnd` | colunas privilegiadas em `profiles` (escrita só pelo backend) |
| `workouts[]` | `workouts` (1 linha por rotina; `exercises` como jsonb) |
| `sessions[]` | `sessions` (`workoutId` → `workout_id`; `cardio` como jsonb) |
| `goals[]` | `goals` |
| `challenges{}` | `challenges` |
| `achievements{}` | `achievements` |
| `notifications[]` | `notifications` |
| `hydration[]` | `hydration_logs` (upsert por `user_id, date` somando `ml`) |
| `sleep[]` | `sleep_logs` (upsert por `user_id, date`) |
| `bodyMetrics[]` | `body_metrics` |
| `transactions[]` | `transactions` (apenas leitura no cliente) |

**IDs:** no modo local os IDs são strings com prefixos (`wk-…`, `ses-…`, `usr-…`). No Supabase, os IDs são UUID gerados pelo banco. Na migração de dados locais, mantenha um mapa `idLocal → uuid` para reescrever referências (`sessions.workout_id`, `objectives` etc.) antes de inserir.

**Valores monetários:** no app o valor é `number` em reais (9.9 / 79.9); no banco use `amount_cents` (990 / 7990). O status `local_demo` **não existe** no schema do servidor e não deve ser usado em produção.

### Pagamento real (pendente)

Fluxo recomendado:

1. App chama uma Edge Function autenticada para iniciar o checkout (`cycle`, dados mínimos). A função cria a cobrança no provedor (ex.: Stripe Checkout, Mercado Pago, Google Play Billing na versão Android) e devolve a URL/ token de pagamento.
2. O provedor envia um **webhook** para outra Edge Function, que valida a assinatura/segredo do webhook e o status real da cobrança.
3. Somente após a confirmação, o backend (com `service_role`):
   - grava `transactions` com `status = 'paid'`, `amount_cents`, `provider`, `provider_ref`;
   - atualiza `profiles.plan = 'premium'`, `premium_cycle`, `premium_until` e `cancel_at_period_end = false`.
4. Cancelamento: o backend marca `cancel_at_period_end = true` e agenda o rebaixamento para o fim do período (cron/Edge Function). **Nenhum dado de treino é apagado.**
5. Reativação dentro do período: limpa `cancel_at_period_end`.
6. O frontend apenas lê `profiles`/`transactions` via RLS; nunca calcula nem decide que o pagamento foi aprovado.

### Passos para ativar o Supabase

1. `supabase db push` (ou rodar `0001_init.sql` no SQL Editor).
2. Em Authentication → Providers, habilitar e-mail/senha e, se desejado, Google (configurar Client ID/Secret e URLs de redirecionamento do app web e do Electron).
3. Configurar em `apps/web/.env`: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`.
4. Implementar `packages/services/src/supabase.ts` com a mesma superfície de funções do `LocalBackend` e alternar em `apps/web/src/store.ts`.
5. Ativar as Edge Functions de pagamento e configurar os secrets **somente no painel do Supabase** (nunca em variáveis `VITE_*`).
6. Testar políticas RLS com dois usuários distintos (cada um só enxerga os próprios registros) e testar que um cliente autenticado não consegue alterar `profiles.plan` nem inserir em `transactions`.

### Verificação do SQL

A migração não foi executada em um Postgres real neste ambiente. Antes de usar em produção, recomendamos aplicar em um projeto Supabase de teste e conferir:

- criação dos triggers em `auth.users` e em `profiles`;
- `auth.role()` dentro do trigger de proteção (com JWT `authenticated` os campos privilegiados devem ser preservados; com `service_role` devem mudar);
- políticas RLS nas tabelas com `user_id`;
- `revoke` de escrita em `transactions` para `authenticated`.
