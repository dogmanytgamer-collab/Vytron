# Arquitetura — VYTRON

## Visão geral

O VYTRON é um único produto com três invólucros:

```
┌───────────────────────────── apps/web (React 19 + Vite + Tailwind v4) ─────────────────────────────┐
│  pages/  ──►  store.ts (useSyncExternalStore)  ──►  @vytrons/services  ──►  @vytrons/core           │
│                 initStore() no carregamento            LocalBackend            seed + cálculos       │
│                                                                                    │               │
│                                                                              @vytrons/types         │
└────────────────────────────────────────────────────────────────────────────────────────────────────┘
        ▲                              ▲                                   ▲
        │ carrega apps/web/dist        │ cópia de apps/web/dist             │ WebView (Capacitor)
┌───────┴───────────────┐      ┌───────┴───────────────┐          ┌────────┴─────────────┐
│ apps/desktop (Electron)│      │ Web / PWA (navegador) │          │ apps/android (Capacitor) │
│ main.cjs + preload.cjs │      │ HashRouter            │          │ com.vytrons.app          │
│ instalador NSIS        │      │                       │          │ projeto em android/      │
└────────────────────────┘      └───────────────────────┘          └──────────────────────────┘
```

- **Não há servidor de aplicação nesta versão.** Toda a lógica de domínio roda no cliente e a persistência é feita pelo `LocalBackend` no armazenamento do dispositivo.
- O pacote `@vytrons/services` expõe funções imperativas (ex.: `saveWorkout`, `logSession`, `activatePremium`) e um snapshot reativo (`{ ready, profile, data }`). A UI nunca escreve direto no armazenamento.
- O pacote `@vytrons/core` concentra regras puras e testáveis: cálculos de pontos/calorias/ritmo, disciplina, metas, desafios, conquistas, sugestão de treino do dia e o catálogo estático (exercícios, modelos, desafios, conquistas).
- O pacote `@vytrons/types` contém os tipos de domínio compartilhados.

## Estrutura de pastas

| Caminho | Responsabilidade |
| --- | --- |
| `packages/types/src/index.ts` | Tipos de domínio (`Profile`, `UserData`, `Workout`, `WorkoutSession`, `Exercise`, `WorkoutTemplate`, `Challenge`, `Transaction`…) |
| `packages/core/src/seed.ts` | 67 exercícios, 40 modelos (30 Free + 10 Premium), 9 desafios (6 Free + 3 Premium), 9 conquistas |
| `packages/core/src/fitness.ts` | Regras: pontos, calorias, ritmo, disciplina, metas, desafios, conquistas, plano, sugestão de treino, séries semanais, evolução de cargas |
| `packages/core/src/dates.ts` | Datas em pt-BR, semana ISO (segunda a domingo), matriz do mês, formatação |
| `packages/services/src/index.ts` | `LocalBackend`: contas, sessão, dados por usuário, notificações, assinatura local |
| `apps/web/src/store.ts` | `initStore()` + `useStore()` + reexporta serviços e `toast` |
| `apps/web/src/App.tsx` | Rotas (HashRouter), guards de autenticação/onboarding, lembretes periódicos |
| `apps/web/src/components/AppShell.tsx` | Layout do app: sidebar no desktop, topo + bottom nav no mobile, central de notificações, folha “Mais”, ações rápidas |
| `apps/web/src/components/ui.tsx` | Primitivos: `Modal`, `Field`, `Tabs`, `Ring`, `AreaChart`, `BarChart`, `ProgressBar`, `StatCard`, `EmptyState`, `toast`/`Toaster` |
| `apps/web/src/pages/*` | Páginas públicas, autenticação, onboarding e todas as telas do app |
| `apps/desktop/` | Electron: processo principal, preload, ícone, configuração electron-builder/NSIS |
| `apps/android/` | Capacitor: configuração, projeto Android gerado, script de assets |
| `supabase/migrations/0001_init.sql` | Schema PostgreSQL + RLS para a etapa de backend gerenciado |

## Fluxo de dados

1. `main.tsx` chama `initStore()` antes de renderizar; `loadSession()` lê a sessão e os dados do usuário no `localStorage`.
2. As páginas chamam `useStore()`, que usa `useSyncExternalStore(subscribe, getSnapshot)`. Cada mutação chama `saveData()`, que grava no armazenamento, recalcula `snapshot = { ready, profile, data }` e notifica os ouvintes.
3. `RequireAuth` / `OnboardingGuard` redirecionam conforme `ready`, `profile` e `profile.onboarded`.
4. Eventos de `storage` recarregam a sessão quando outra aba altera chaves do VYTRON.
5. `App.tsx` executa a cada 60 s `maybeRemindWorkout()` (lembrete de treino em dias programados, respeitando notificações) e `maybeSendWeeklyReport()` (relatório local da semana anterior, uma vez por semana quando ativado).

### Decisões de modelagem relevantes

- **Capacidade de armazenamento de dados exercícios/sessões como JSON** dentro do usuário: simples, portátil e suficiente para o volume local; o schema Supabase normaliza em tabelas com colunas `jsonb` para listas.
- **`templateToWorkout`** converte modelos em rotinas personalizadas copiando os exercícios; faixas como `"8–10"` viram o primeiro número (8) e `"30–45s"` vira 30 (o app trata como repetições/segundos conforme o exercício). Há teste cobrindo todos os modelos.
- **Duração estimada**: rotinas originadas de modelo usam `durationMin` do modelo; rotinas próprias usam estimativa por séries e descanso. Assim a duração exibida é consistente entre “Modelos” e “Meus treinos”.
- **Calorias** são estimativas por MET (musculação 6,0; casa 5,0; cardio conforme atividade, ex.: corrida 9,8), assumindo 70 kg; exibidas como estimativa.
- **Pontos de disciplina**: `10 + 2 × floor(minutos/10) + (musculação ? 2 : 0)`.
- **Sequência de disciplina**: dias com atividade contam; dias de descanso programados (`restDays`) são neutros e não quebram a sequência; dias sem atividade e sem descanso encerram a sequência. Dias futuros são ignorados.
- **Metas semanais** são avaliadas na semana corrente (segunda a domingo); avisos de meta alcançada são emitidos uma vez por semana por meta (controle interno por `goalNotices`).
- **Desafios**: o progresso conta apenas atividades dentro da janela `[joinedAt, joinedAt + dias]`; conclusão gera notificação e conquista relacionada.

## Design system

- Tailwind CSS v4 via `@tailwindcss/vite`, tokens definidos com `@theme` em `apps/web/src/index.css`: `bg`, `surface`, `card`, `card2`, `lime`, `lime2`, `ink`, `muted`, `line`, `danger`, `warn`, `info`.
- Classes utilitárias de componente: `.card`, `.card-soft`, `.btn` (+ `.btn-primary`, `.btn-dark`, `.btn-ghost`, `.btn-danger`, tamanhos `.btn-sm`/`.btn-lg`/`.btn-icon`), `.input`, `.label`, `.chip`/`.chip-lime`/`.chip-soft`, `.glow-lime`, `.bg-grid`, `.bg-radial-lime`, `.safe-top`/`.safe-bottom`, `.no-scrollbar`, `.anim-in`, `.anim-sheet`.
- Ícones: `lucide-react`. Gráficos: SVG próprios (`Ring`, `AreaChart`, `BarChart`) em `components/ui.tsx`, sem biblioteca de gráficos.
- Navegação: `HashRouter` (funciona em `file://` no Electron e em WebViews sem fallback de servidor). No desktop, sidebar fixa com 10 destinos; no mobile (`< lg`), barra inferior com 5 destinos principais + botão central de ações rápidas + topo com notificações/avatar.
- Acessibilidade: rótulos em formulários, `aria-label` em botões de ícone, `role="switch"`/`aria-checked` nos interruptores, `aria-pressed` em seletores, `aria-expanded` nas FAQs, foco visível, `role="alert"` em erros, áreas de toque confortáveis no mobile.

## Segurança e privacidade

- **Senhas locais**: PBKDF2-SHA256, 120.000 iterações, sal aleatório de 16 bytes (`crypto.getRandomValues`), fallback FNV documentado. A senha em texto puro nunca é gravada; os testes verificam isso.
- **Sessão local**: apenas `{ userId }` em `vytrons.session.v1`; dados ficam em chave separada por usuário.
- **Exclusão de conta** exige senha atual e remove conta, dados e sessão; **exportação** gera JSON com os dados do usuário.
- **Electron**: `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`, preload expõe somente metadados (`vytronsDesktop`); navegação externa é bloqueada e links `http(s)` abrem no navegador padrão; permissão de notificação restrita à janela do app; instância única.
- **Android**: `allowMixedContent: false`, `androidScheme: https`, `webContentsDebuggingEnabled: false`.
- **Variáveis de ambiente**: somente `VITE_*` públicas. `SERVICE_ROLE_KEY` e secrets de pagamento nunca entram no frontend. O `.env.example` reforça isso.
- **Supabase (futuro)**: RLS em todas as tabelas, escrita em `transactions` restrita ao backend e trigger que impede o cliente de alterar `plan`/`premium_until`/`cancel_at_period_end`.

## Build e empacotamento

- `npm run build` na raiz → `tsc --noEmit && vite build` em `apps/web`, gerando `apps/web/dist` (bundle único; aviso do Vite de chunk > 500 kB: ~549 kB minificado / ~154 kB gzip). Melhoria futura: `React.lazy` por rota para reduzir o carregamento inicial.
- **Electron**: `electron-builder` empacota `main.cjs`, `preload.cjs` e `package.json` no ASAR e copia `apps/web/dist` para `resources/web` via `extraResources`. `main.cjs` resolve o `index.html` em `resources/web` (empacotado) ou `apps/web/dist` (dev). Alvo NSIS x64, instalação assistida com escolha de pasta, atalhos e desinstalador. O ícone (`build/icon.ico`) é gerado por `scripts/make-icon.cjs` (PNG/ICO próprios, sem dependências).
- **Android**: `cap sync android` roda o build web e copia `apps/web/dist` para `android/app/src/main/assets/public`. Ícones adaptativos/legado e splash screens são gerados por `scripts/make-assets.cjs`; `ic_launcher_background` e cores primárias usam a paleta VYTRON. Compilação do APK exige JDK 21 + Android SDK (ausentes neste ambiente).

### Observação sobre o ambiente de build do instalador

No Windows sem privilégio de administrador/Developer Mode, o `electron-builder` falha ao extrair `winCodeSign-2.6.0.7z` (links simbólicos da pasta `darwin`). Neste ambiente o cache foi pré-extraído manualmente sem os links problemáticos em `%LOCALAPPDATA%\electron-builder\Cache\winCodeSign\winCodeSign-2.6.0`. Em outra máquina, o caminho normal funciona com Developer Mode ativo, ou o mesmo contorno pode ser aplicado.

## Próxima etapa: backend Supabase

Plano recomendado, preservando a UI:

1. Aplicar `supabase/migrations/0001_init.sql`.
2. Criar `packages/services/src/supabase.ts` implementando as mesmas funções exportadas hoje (`register`, `login`, `logout`, `updateProfile`, `saveWorkout`, `logSession`, `activatePremium`…), usando `@supabase/supabase-js`.
3. Selecionar o backend em `apps/web/src/store.ts` conforme `VITE_SUPABASE_URL` esteja definido (com fallback local).
4. Mapear os dados locais para o schema (ver `docs/database.md`).
5. Implementar pagamento real com Edge Functions + webhook do provedor; o cliente apenas inicia o checkout e aguarda a confirmação do servidor.
6. Opcional: push notifications (FCM) e sincronização offline-first a partir do `LocalBackend`.

## Testes e verificação

- **Vitest** (ambiente `node`): `apps/web/src/lib/core.test.ts` (17 testes) cobre pontos, ritmo, calorias, conversão de modelos (incluindo faixas de repetições), disciplina com dias de descanso, metas, desafios, conquistas, matriz do mês, dias de treino/descanso e verificação de Premium; `apps/web/src/lib/services.test.ts` (13 testes) cobre registro/login/logout, e-mail duplicado, hash de senha, troca de senha, exclusão de conta, recuperação de senha, onboarding, limite de 5 rotinas no Free e liberação no Premium, registro de sessão + conquistas, exportação, metas, desafios Premium, hidratação/sono e ativação/cancelamento/retomada do Premium com preservação de dados.
- **Smoke test do Electron** (dev e empacotado): carrega a build, valida título/DOM e sai com código 0.
- **Smoke test manual no navegador** (build de produção): cadastro, onboarding 5 passos, dashboard, uso de modelo, execução de treino com séries e descanso, finalização, ativação Premium demo, cancelamento, retomada e navegação por todas as rotas sem erros de runtime.
- **Não verificado**: renderização em dispositivo móvel real/emulador, compilação Android, aplicação da migração SQL em um Postgres real, fluxo Google OAuth e pagamentos reais (dependem de recursos externos).
