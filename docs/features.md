# Funcionalidades — VYTRON

Checklist do que está implementado na build atual, com a regra de negócio associada. Itens pendentes de infraestrutura externa estão marcados com **Pendente**.

Legenda: ✅ implementado e coberto por verificação manual/automatizada · 🟡 implementado com limitação conhecida · ⛔ pendente de backend/serviço externo.

## 1. Sites públicos

| Rota | Tela | Conteúdo | Status |
| --- | --- | --- | --- |
| `/` | Landing | Hero com fotografia real e cena dirigida pelo scroll, faixa editorial de fotos, bento de recursos, modalidades com parallax (musculação, cardio, em casa), disciplina, estatísticas (exemplos rotulados), ferramentas, planos resumidos e plataformas | ✅ |
| `/funcionalidades` | Funcionalidades | Detalhe dos módulos em três frentes (treinar, evoluir, plataforma), incluindo ferramentas de treino, PWA offline e quatro plataformas | ✅ |
| `/baixar` | Download | Detecta o sistema do visitante, destaca o instalador certo e lista somente artefatos reais (tamanho + SHA-256); cartões Windows, Linux, Android e Web/PWA com botão “Instalar aplicativo” quando o navegador permite; dentro do app instalado explica que os instaladores ficam na versão web | ✅ |
| `/planos` | Planos público | Comparativo Free × Premium e preços de referência (R$ 9,90/mês · R$ 79,90/ano) | ✅ |
| `/sobre` | Sobre | Proposta do produto, princípios, quatro plataformas e créditos das fotografias (Unsplash) | ✅ |
| `/termos`, `/privacidade`, `/cookies` | Legal | Documentos legais em pt-BR | ✅ |
| `/ajuda` | Central de ajuda (modo público) | Mesmo FAQ interno com CTA para entrar | ✅ |

Navegação pública em `pages/PublicLayout.tsx` (com barra de progresso de leitura e item “Baixar”); o app autenticado fica em `/app/*`. A vitrine usa fotografias reais do Unsplash empacotadas em `public/images` (WebP) e animações de revelação/parallax em `components/motion.tsx`, desligadas quando `prefers-reduced-motion` está ativo.

## 2. Conta e acesso

| Funcionalidade | Detalhe | Status |
| --- | --- | --- |
| Cadastro | Nome (2–60), e-mail válido e único, senha ≥ 6 com confirmação; cria sessão e leva ao onboarding | ✅ |
| Login | E-mail e senha; bloqueia conta durante validação | ✅ |
| Recuperação de senha | `requestPasswordReset` informa honestamente que o modo local não envia e-mail e que o fluxo real depende do Supabase Auth | 🟡 |
| Login com Google | **Real** via Google Identity Services + OpenID Connect: popup do Google → token → userinfo OIDC → conta local. Client ID público configurável por `VITE_GOOGLE_CLIENT_ID` (build) ou pelo modal “Ativar login com Google” (localStorage, sem rebuild). Sem Client ID, explica o que falta e não simula login | 🟡 depende do Client ID do usuário |
| Troca de senha | Em Configurações: confirma senha atual e grava novo hash com novo sal | ✅ |
| Exclusão de conta | Em Configurações (zona de perigo, confirmação com senha): remove conta, dados e sessão | ✅ |
| Exportação de dados | Botão em Configurações baixa JSON com os dados do usuário | ✅ |

## 3. Onboarding (5 passos)

1. Objetivo (`condicionamento`, `resistencia`, `forca`, `consistencia`, `evolucao`)
2. Local de treino (`academia`, `casa`, `ambos`)
3. Experiência (`iniciante`, `intermediario`, `avancado`)
4. Dias por semana (1–7) → calcula `trainingDays` e `restDays` automaticamente
5. Modalidade preferida (`musculacao`, `cardio`, `casa`)

Ao concluir, grava `onboarded = true` e segue para o dashboard. O onboarding sugere automaticamente treinos adequados ao perfil.

## 4. Dashboard

- Saudação e resumo do dia; anel de progresso semanal (sessões concluídas × meta de dias).
- Cartão do treino sugerido do dia (`suggestedTemplate` considera objetivo, local, experiência, modalidade e histórico recente; respeita dias de descanso).
- Ações rápidas: registrar cardio, hidratação (+250 ml), iniciar treino sugerido/avulso.
- Resumo de disciplina (sequência atual), próxima meta, desafio ativo e conquista recente.
- Central de notificações integrada ao cabeçalho do app.

## 5. Treinos

| Funcionalidade | Regra | Status |
| --- | --- | --- |
| "Meus treinos" | Lista rotinas próprias e modelos; busca e filtros por modalidade | ✅ |
| Criar/editar rotina | Nome, modalidade, notas, exercícios com séries, repetições, carga e descanso; permite adicionar exercício da biblioteca ou personalizado | ✅ |
| Excluir rotina | Confirmação; não remove sessões antigas do histórico | ✅ |
| Duplicar rotina | Cópia com novo ID | ✅ |
| Usar modelo | `templateToWorkout` converte presets em exercícios; modelos Premium bloqueados no Free com CTA para o Premium | ✅ |
| Limite Free | **5 rotinas personalizadas** (`FREE_CUSTOM_LIMIT`); o 6º salvamento é bloqueado com mensagem e CTA (`saveWorkout` valida) | ✅ |
| Limite Premium | Rotinas ilimitadas | ✅ |
| Modelos | **40 modelos**: 30 Free + 10 Premium (`canUseTemplate`) | ✅ |
| Duração estimada | Rotinas derivadas de modelo usam `durationMin` do modelo; rotinas próprias usam séries × (execução + descanso) | ✅ |
| Executar treino | Sessão tela cheia com timer total, série atual, marcação de séries, carga editável, descanso automático entre séries com botão "Pular", pausa e finalização com confirmação | ✅ |
| Conclusão | Calcula duração, calorias estimadas por MET e pontos de disciplina; registra sessão, notificações, conquistas e progresso de desafios/metas | ✅ |
| Cardio | Registrar sessão de cardio por atividade (MET da biblioteca), distância, duração, intensidade/notas; calcula ritmo (min/km) e calorias | ✅ |

## 6. Biblioteca de exercícios

- **67 exercícios** em `EXERCISES` (musculação, cardio e casa) com grupo muscular, equipamento, nível, instruções e dicas.
- Busca por nome/grupo/equipamento, filtros por modalidade, grupo e nível; selo Premium nos itens restritos.
- As atividades de cardio vêm dos exercícios de cardio da biblioteca (`CARDIO_MET_OPTIONS`), cada um com seu MET.
- No modo Free, exercícios marcados como Premium ficam bloqueados na biblioteca e no editor de treinos; no Premium, todos liberados.
- Detalhe em modal/sheet com instruções e dicas.

## 7. Disciplina

- **Sequência atual** e recorde de sequência (`computeDiscipline`): dias com atividade contam; dias de descanso programados (`restDays`) são neutros; dias sem atividade e sem descanso encerram a sequência; dias futuros são ignorados.
- **Calendário mensal** com marcação de dias ativos, dias de descanso e hoje.
- **Pontos de disciplina**: `10 + 2 × floor(minutos / 10) + (musculação ? 2 : 0)` por sessão.
- **Metas** (adicionar/remover): treinos por semana, cardio por semana, rotina (frequência de uma rotina específica) e peso; progresso calculado na semana corrente (`goalProgress`).
- Calendário e estatísticas de consistência da semana atual (`weekSummary`).

## 8. Histórico

- Lista de sessões concluídas (musculação, casa e cardio) com data, duração, pontos, calorias, séries/cargas e dados de cardio.
- Filtros por modalidade e busca; exclusão de sessão individual com confirmação.
- Estado vazio com CTA para iniciar o primeiro treino.

## 9. Estatísticas

| Métrica | Free | Premium |
| --- | --- | --- |
| Sessões totais, minutos, calorias estimadas, pontos | ✅ | ✅ |
| Treinos por semana (últimas 8 semanas) e distribuição por modalidade | ✅ | ✅ |
| Sequência atual e recorde | ✅ | ✅ |
| Comparação entre períodos: últimos 30 dias × 30 dias anteriores (sessões, minutos e relatório textual) | 🔒 | ✅ |
| Evolução de carga por exercício (maior carga por sessão, seleção de exercício, resumo de maior/última carga) | 🔒 | ✅ |

No Free, os blocos avançados aparecem como cartões bloqueados com CTA para `/app/premium`; o bloqueio é aplicado na composição da página e no cálculo dos dados avançados, não é ocultado apenas visualmente.

## 10. Desafios e conquistas

- **9 desafios**: 6 Free + 3 Premium (`ch-premium: true`), com janelas de 7, 15 e 30 dias e métricas de consistência, cardio e treinos.
- Participar (`joinChallenge`) cria janela `[joinedAt, joinedAt + dias]`; progresso e dias restantes calculados em `challengeMetricValue`; ao atingir a meta, registra `completedAt`, envia notificação de conclusão e avalia conquistas relacionadas.
- Desafios Premium bloqueados no Free com CTA para o Premium; no Premium liberados.
- Sair do desafio remove a adesão sem afetar o histórico.
- **9 conquistas** avaliadas automaticamente (`evaluateAchievements`) após eventos relevantes (sessões, hidratação, sono, medidas, desafios); exibidas com progresso e data de desbloqueio.

## 11. Bem-estar

- **Hidratação**: registros diários somam ml (`addWater`); meta configurável entre 250 e 10.000 ml (`setHydrationGoal`); gráfico dos últimos dias; botões rápidos +250/+500 ml.
- **Sono**: um registro por dia (novo registro no mesmo dia substitui, `addSleep`); remoção por item (`removeSleep`); meta de horas configurável entre 4 e 14 h (`updateProfile`).
- **Medidas corporais**: adicionar registros com peso, cintura, braço, peito e coxa (validados e limites no schema); listar e remover; destaque para peso atual e comparação com a meta de peso.
- **Plano semanal de descanso**: exibe dias de treino e dias de descanso derivados do perfil.

## 12. Premium e planos

| Item | Free | Premium |
| --- | --- | --- |
| Modelos de treino | 30 | 40 (todos) |
| Rotinas personalizadas | até 5 | ilimitadas |
| Biblioteca | exercícios básicos (Premium bloqueados) | completa |
| Estatísticas | básicas | básicas + avançadas |
| Desafios | 6 essenciais | 9 (inclui exclusivos) |
| Preço de referência | R$ 0 | R$ 9,90/mês ou R$ 79,90/ano |

- Tela `/app/premium`: status do plano (ativo, ciclo, data de término), benefícios, cartões de ciclo, modal de confirmação deixando explícito que **é uma ativação local de demonstração, sem cobrança real**, cancelamento com confirmação (mantém acesso até `premiumUntil` e **não apaga dados**), retomada enquanto o período está ativo, histórico de transações (com `local_demo` rotulado como "Demonstração local"), links legais.
- Expiração verificada no carregamento da sessão: ao passar `premiumUntil`, o plano volta a `free` com notificação, sem perder dados.
- **Pagamento real**: ⛔ pendente de provedor + Edge Functions/webhooks (ver `docs/database.md`). Nenhum dado de cartão é coletado.

## 13. Perfil e configurações

- **Perfil**: avatar com iniciais, resumo (membro desde, plano, sequência, sessões), edição de dados pessoais (nome, e-mail), preferências de treino (objetivo, local, experiência, modalidade, dias/semana com recálculo de `trainingDays`/`restDays`, meta de peso); atalhos para Configurações, Premium, Bem-estar e Ajuda; sair.
- **Configurações**: notificações (habilitar, tipos: lembrete de treino, relatório semanal, conquistas, horário preferido), permissão de notificação do navegador/Electron (`requestNotificationPermission`) com status real, alteração de senha, exportação de dados, links legais, exclusão de conta.
- **Notificações**: central no app (marcar como lida, marcar todas, limpar lidas), `Notification` nativa quando permitida e app aberto, verificação a cada 60 s de lembrete de treino e relatório semanal. Push em segundo plano: ⛔ pendente.
- **Ajuda**: FAQ com 20 perguntas pesquisáveis, filtro por categoria e acordeão acessível; canal de suporte exibido apenas se `VITE_SUPPORT_EMAIL` estiver definido; caso contrário informa que o canal ainda não foi configurado.

## 13-A. Ferramentas de treino (`/app/ferramentas`)

| Ferramenta | Regra | Status |
| --- | --- | --- |
| Cronômetro HIIT | Presets Tabata (20/10 × 8), HIIT 40/20 (× 10), Força metabólica (45/15 × 12) e personalizado (preparação, trabalho, descanso e rounds). Relógio por timestamp do sistema (não atrasa em segundo plano), início/pausa/continuar, reiniciar, pular fase, aviso sonoro por WebAudio (trabalho, descanso e fim) e barra de progresso | ✅ |
| 1RM e cargas | Fórmula de Epley: carga × (1 + repetições ÷ 30), de 1 a 15 repetições. Tabela de 60% a 100% do 1RM arredondada para 0,5 kg com faixas de repetições e objetivo (força/hipertrofia/resistência). Aviso de que é estimativa | ✅ |
| Recordes pessoais | Melhor 1RM estimado por exercício a partir das séries registradas em `sessions` (carga e repetições), ordenado do maior para o menor; estado vazio orienta a registrar uma sessão | ✅ |
| Energia e macros | Mifflin-St Jeor para TMB, gasto diário (fator de atividade 1,2–1,9), meta calórica por objetivo (perder/manter/ganhar) com piso de segurança (1500 kcal masculino / 1200 kcal feminino), proteínas por kg, gorduras 25% e carboidratos por diferença, água (35 ml/kg). Peso inicial vem do último registro corporal. Avisos de estimativa e de consulta a nutricionista | ✅ |

Toda a lógica fica em `src/lib/tools.ts` (testada em `tools.test.ts`) e roda no dispositivo, sem enviar dados para fora.

## 13-B. PWA, offline e plataformas

- `public/manifest.webmanifest` em pt-BR (nome, ícones 192/512/maskable, tema `#070908`, atalhos para Painel, Baixar, Ferramentas e Bem-estar).
- `public/sw.js`: navegação network-first com fallback em cache; assets em stale-while-revalidate; **ignora `/downloads/`** (instaladores não entram no cache); ignora requisições de outra origem. Registrado em `main.tsx` apenas em produção web (http/https), nunca no Electron nem no Capacitor.
- `beforeinstallprompt` é capturado em `main.tsx` (`lib/pwa.ts`) e usado pelo botão “Instalar aplicativo” da página `/baixar`.
- **Electron** (`apps/desktop`): instalador NSIS para Windows x64 e configuração `dist:linux` (AppImage + .deb x64). `downloads/` é excluído de `extraResources` para o instalador não carregar outro instalador. Dentro do app instalado, `/baixar` detecta o invólucro nativo e explica que os instaladores ficam na versão web.
- **Android** (`apps/android`): projeto Capacitor 7; `scripts/sync-downloads.mjs` remove `assets/public/downloads` após o sync para o APK não embutir instaladores de outras plataformas. Sem JDK/SDK no ambiente, o APK pode ser gerado pelo workflow `.github/workflows/build-artifacts.yml` (Windows, Linux e Android).

## 14. Regras fundamentais do produto

- Sem botões falsos: itens sem backend (e-mail de recuperação, pagamento real) aparecem desabilitados ou explicitamente explicados, e o login com Google só é oferecido quando há um Client ID real configurado. Não há dados fictícios de usuários, feed ou métricas; os gráficos da landing são rotulados como exemplo.
- Nenhum pagamento sem validação de backend: a build atual **não cobra**; o Premium local é rotulado como demonstração. A regra para produção está no schema/RLS e no plano de webhooks.
- Cancelar não apaga dados: cancelamento só marca `cancelAtPeriodEnd`; expiração só altera `plan`.
- Sem exposição de segredos: apenas variáveis `VITE_*` públicas; `.env` fora do versionamento; `service_role` somente no servidor.
- Qualidade visual: tema escuro premium com verde-lima, componentes consistentes, responsivo (sidebar no desktop, bottom nav no mobile), estados vazios, loading, erros e confirmações.

## 15. Matriz de verificação

| Verificação | Resultado |
| --- | --- |
| `tsc --noEmit` (web + pacotes) | ✅ sem erros |
| `vitest run` | ✅ 30 testes em 2 arquivos |
| `vite build` | ✅ 1669 módulos; aviso apenas de chunk > 500 kB (~549 kB / ~154 kB gzip) |
| Smoke test Electron (dev) | ✅ carrega `index.html`, título e DOM esperados |
| Smoke test Electron (empacotado `win-unpacked`) | ✅ executado após o build final |
| Instalador NSIS | ✅ `release/VYTRON-Setup-1.0.0.exe` (~82 MB), sem assinatura de código |
| Navegação manual no navegador (build de produção) | ✅ rotas públicas e do app percorridas sem erros de runtime |
| Projeto Android gerado + `cap sync` | ✅ assets copiados; ícones/splash da marca aplicados |
| Compilação do APK/AAB | ⛔ sem JDK/Android SDK neste ambiente |
| Migração Supabase aplicada | ⛔ sem projeto/credenciais Supabase |
| Google OAuth, e-mail de recuperação, pagamento real, push | ⛔ dependem de serviços externos |
