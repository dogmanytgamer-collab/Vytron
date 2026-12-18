# VYTRON — Discipline. Evolve. Dominate.

Plataforma fitness e de disciplina construída como **aplicativo** para Web/PWA, Windows (Electron), Linux (Electron) e Android (Capacitor), com backend local persistente nesta versão e schema Supabase pronto para a próxima etapa.

O VYTRON organiza treinos de musculação, cardio e exercícios em casa, registra sessões, acompanha disciplina (sequência, calendário, metas e pontos), histórico, estatísticas, desafios, conquistas e bem-estar (hidratação, sono e medidas), com planos **Free** e **Premium** (R$ 9,90/mês ou R$ 79,90/ano). Também inclui **ferramentas de treino** (cronômetro HIIT/Tabata, calculadora de 1RM com recordes pessoais e estimativa de energia e macros) e um **site de download** (`/baixar`) com os instaladores reais gerados a partir do projeto.

---

## Estado atual da entrega

| Componente | Local | Status |
| --- | --- | --- |
| Web app / PWA (React 19 + TypeScript + Vite 6 + Tailwind v4) | `apps/web` | Funcionando — `typecheck`, `build` e 45 testes automatizados passando; manifest + service worker offline |
| Site de download | `apps/web` rota `/baixar` | Funcionando — detecta o sistema, lista os artefatos reais com tamanho e SHA-256, instala como PWA |
| Vitrine com fotografia real | `apps/web/public/images` | Fotos Unsplash locais em WebP, parallax/reveals com respeito a `prefers-reduced-motion` (créditos em `images/CREDITS.md`) |
| Ferramentas de treino | rota `/app/ferramentas` | Cronômetro HIIT com aviso sonoro, calculadora de 1RM + tabela de cargas + recordes pessoais, energia e macros |
| Backend local persistente | `packages/services` | Funcionando (localStorage por usuário, senha com hash + sal) |
| App desktop Windows (Electron 33) | `apps/desktop` | `start` verificado por smoke test; instalador NSIS gerado |
| Instalador Windows | `apps/desktop/release/VYTRON-Setup-1.0.0.exe` | Gerado (~78 MB), **sem assinatura de código** |
| App desktop Linux (Electron 33) | `apps/desktop` (`dist:linux`) | Configurado (AppImage + .deb x64). **Binário não gerado neste ambiente** (requer Linux/CI) |
| Projeto Android (Capacitor 7) | `apps/android/android` | Projeto nativo gerado, assets web sincronizados e ícones/splash personalizados |
| APK Android | — | **Não compilado** neste ambiente (sem JDK/Android SDK). Use o workflow de CI ou o Android Studio com JDK 21 |
| Migração Supabase | `supabase/migrations/0001_init.sql` | Escrita, **não aplicada** (sem projeto Supabase) |
| Autenticação Google | `apps/web/src/lib/google.ts` | **Real** via Google Identity Services + OpenID Connect. Precisa de um Client ID público do Google Cloud (variável de build `VITE_GOOGLE_CLIENT_ID` ou ativação pelo próprio app, sem rebuild) |
| Pagamentos reais | — | Pendente — Premium usa ativação local de demonstração, sem cobrança |

> **Importante:** o instalador gerado usa o modo local de dados (cada dispositivo tem seus próprios dados) e a ativação Premium de demonstração. Não há cobrança real nem sincronização entre dispositivos nesta build.

---

## Como rodar

Requisitos: Node.js 20+ (testado com Node 26) e npm 10+. No Windows use `npm.cmd` se o PowerShell bloquear `npm`.

```powershell
# 1. Dependências do workspace web (raiz)
npm.cmd install

# 2. Desenvolvimento web em http://localhost:5173
npm.cmd run dev

# 3. Build de produção (gera apps/web/dist)
npm.cmd run build

# 4. Pré-visualizar a build
npm.cmd run preview

# 5. Testes unitários (vitest)
npm.cmd test

# 6. Checagem de tipos
npm.cmd run typecheck
```

### Desktop (Windows / Electron)

```powershell
# Instalar dependências do app desktop (uma vez)
npm.cmd --prefix apps/desktop install

# Rodar a partir de apps/web/dist (faça build antes)
npm.cmd run desktop:start

# Gerar novamente o instalador NSIS em apps/desktop/release
npm.cmd run build
npm.cmd run desktop:dist
```

Se o Electron não baixar o binário durante o `npm install` (npm com scripts bloqueados), execute `node apps/desktop/node_modules/electron/install.js` ou aprove o script de instalação do pacote `electron`.

O instalador fecha em `apps/desktop/release/VYTRON-Setup-1.0.0.exe`. O app instalado carrega a interface de `resources/web` (cópia de `apps/web/dist`), então **rode o build web antes de gerar o instalador**. A pasta `downloads/` do site é excluída de propósito do pacote (`extraResources.filter`), para o instalador não carregar outro instalador dentro.

### Desktop (Linux)

```bash
# Em Linux x64 (ou runner ubuntu-latest do workflow .github/workflows/build-artifacts.yml)
npm install
npm run build
npm run desktop:dist:linux      # gera AppImage + .deb em apps/desktop/release
```

O `electron-builder` no Windows não consegue gerar AppImage/.deb confiáveis sem Linux/Docker; por isso os binários Linux são gerados em Linux (máquina própria ou CI). Depois de gerar, rode `npm run sync:downloads` para publicar os arquivos no site.

### Site de download (artefatos reais)

```powershell
# 1. Gera os binários (Windows: desktop:dist; Linux: desktop:dist:linux; Android: gradlew assembleDebug/Release)
# 2. Reúne os artefatos encontrados em apps/web/public/downloads e regenera src/lib/downloads.generated.ts
npm.cmd run sync:downloads

# 3. Gera novamente o build web (para o site passar a servir os novos arquivos em dist/downloads)
npm.cmd run build
```

O script `scripts/sync-downloads.mjs` só inclui arquivos que existem de fato e calcula o SHA-256 de cada um. Ele roda automaticamente antes de `dev`, `build` e `typecheck` do pacote web (e pode ser chamado manualmente com `sync:downloads`); o manifesto `src/lib/downloads.generated.ts` e a pasta `public/downloads/` não são versionados. A página `/baixar` exibe somente o que está no manifesto gerado; quando um binário não foi compilado, ela explica como obtê-lo pelo código-fonte em vez de oferecer um botão falso. Também há um workflow pronto em `.github/workflows/build-artifacts.yml` que compila Windows, Linux e Android em runners oficiais e publica os artefatos.

### Android (Capacitor)

```powershell
npm.cmd --prefix apps/android install

# Faz build do web + copia para o projeto Android + atualiza plugins
npm.cmd run android:sync     # ou: npm --prefix apps/android run sync

# Abrir no Android Studio (requer JDK 21 + Android SDK)
npm.cmd run android:open
```

- `appId`: `com.vytrons.app` · `appName`: `VYTRON` · `webDir`: `../web/dist` (relativo a `apps/android`).
- O projeto nativo fica em `apps/android/android/`.
- **Importante:** o APK não deve carregar `apps/android/android/app/src/main/assets/public/downloads`. O `npm run android:sync` já remove essa pasta depois do `cap sync`; se você rodar `npm --prefix apps/android run sync` diretamente, remova-a antes de compilar (o `sync:downloads` também limpa ao rodar). Sem isso, o APK carregaria o instalador do Windows dentro do próprio APK.
- Ícones e splash screens da marca podem ser regerados com `node apps/android/scripts/make-assets.cjs`.
- Para gerar o APK/AAB é necessário JDK 21, Android SDK e Gradle (via Android Studio ou `cd apps/android/android && .\gradlew.bat assembleDebug`). Nenhum desses itens está instalado neste ambiente, portanto o APK não foi gerado nem testado em dispositivo.

### Smoke tests úteis

```powershell
# Electron: carrega a UI, grava um resumo do DOM e sai com código 0/1
cd apps\desktop
.\node_modules\electron\dist\electron.exe . --smoke-test
# (a build empacotada também aceita --smoke-test)
.\release\win-unpacked\VYTRON.exe --smoke-test
```

Defina `VYTRONS_SMOKE_OUT=caminho\arquivo.json` para escolher onde o resumo é gravado.

---

## Estrutura do repositório

```
.
├─ apps/
│  ├─ web/                 # SPA React + TypeScript + Vite + Tailwind v4
│  │  ├─ src/
│  │  │  ├─ pages/         # Landing, Download (/baixar), públicas, Auth, Onboarding, Dashboard,
│  │  │  │                 # Treinos, Sessão, Cardio, Biblioteca, Ferramentas (/app/ferramentas),
│  │  │  │                 # Disciplina, Histórico, Estatísticas, Desafios, Bem-estar, Premium,
│  │  │  │                 # Perfil, Configurações, Ajuda, Legal
│  │  │  ├─ components/    # AppShell (sidebar/bottom nav), ui.tsx (Modal, Field, charts, toast…),
│  │  │  │                 # motion.tsx (Reveal, ParallaxImage, useSceneProgress, ScrollProgress)
│  │  │  ├─ lib/           # google.ts (login real + Client ID em runtime), pwa.ts (instalação/OS),
│  │  │  │                 # tools.ts (HIIT, 1RM, energia/macros), downloads.generated.ts e testes
│  │  │  ├─ store.ts       # initStore + useSyncExternalStore + reexports
│  │  │  └─ index.css      # tokens e classes do design system (fotos, parallax, reveals)
│  │  └─ public/           # ícones PWA, manifest, sw.js, images/ (fotos + CREDITS.md), downloads/ (artefatos reais)
│  ├─ desktop/             # Electron (main.cjs, preload.cjs, ícone, electron-builder Windows + Linux)
│  └─ android/             # Capacitor (capacitor.config.json, projeto nativo em android/)
├─ packages/
│  ├─ types/               # modelos de domínio (@vytrons/types)
│  ├─ core/                # seed de exercícios/modelos/desafios/conquistas + cálculos (@vytrons/core)
│  └─ services/            # LocalBackend + store reativo (@vytrons/services)
├─ scripts/
│  └─ sync-downloads.mjs   # copia binários reais para o site e gera o manifesto com SHA-256
├─ .github/workflows/      # build-artifacts.yml (Windows, Linux, Android em CI)
├─ supabase/
│  └─ migrations/0001_init.sql
├─ docs/
│  ├─ architecture.md
│  ├─ database.md
│  └─ features.md
├─ .env.example
└─ package.json            # workspaces: ["apps/web"]
```

Os pacotes internos são consumidos como TypeScript puro via aliases do Vite/tsconfig (`@vytrons/types`, `@vytrons/core`, `@vytrons/services`).

---

## Conteúdo do produto

- **67 exercícios** na biblioteca (musculação, cardio e casa), com grupo muscular, equipamento, nível, instruções e cuidados.
- **40 modelos de treino**: 30 Free + 10 Premium (musculação, cardio e casa).
- **9 desafios**: 6 Free + 3 Premium (7, 15 e 30 dias).
- **9 conquistas** avaliadas automaticamente.
- **Free**: até 5 rotinas personalizadas, 30 modelos, biblioteca básica, estatísticas básicas, desafios essenciais.
- **Premium**: rotinas ilimitadas, biblioteca completa, estatísticas avançadas (evolução de cargas, volume, comparação de 30 dias), desafios exclusivos.

Detalhamento completo em [`docs/features.md`](docs/features.md).

---

## Modo local, Premium de demonstração e limitações conhecidas

1. **Persistência local por dispositivo.** Os dados ficam no `localStorage` do navegador/Electron/WebView, separados por conta (`vytrons.accounts.v1`, `vytrons.session.v1`, `vytrons.data.v1.<userId>`). Limpar os dados do navegador/app apaga tudo. Não há sincronização entre dispositivos.
2. **Senhas.** Armazenadas apenas como hash PBKDF2-SHA256 (120 mil iterações) com sal aleatório por conta, com fallback FNV caso `crypto.subtle` não exista. O modo local serve para desenvolvimento e uso individual; autenticação de produção deve usar Supabase Auth.
3. **Premium = demonstração local.** Os botões de assinatura registram uma transação com `status: 'local_demo'` e a observação “Ativação local de demonstração — nenhuma cobrança real foi feita”. **Nenhum valor é cobrado e nenhum dado de cartão é pedido.** O modal de confirmação deixa isso explícito.
4. **Cancelamento preserva dados.** Ao cancelar, o acesso Premium continua até `premiumUntil`; depois a conta volta ao plano Free com todos os treinos, histórico, metas e conquistas. É possível retomar o Premium enquanto o período estiver ativo.
5. **Google OAuth real, mas depende do seu Client ID.** O fluxo é real (Google Identity Services + OpenID Connect): o app abre a janela do Google, valida o token e cria/entra na conta local. Como nenhum Client ID existia no projeto, ele precisa ser criado por você no Google Cloud (tipo *Aplicativo da Web*, com as origens autorizadas). Há dois jeitos de ativar: (a) colar o Client ID na janela “Ativar login com Google” dentro do próprio app (fica no `localStorage` deste dispositivo, sem rebuild) ou (b) definir `VITE_GOOGLE_CLIENT_ID` em `apps/web/.env` e gerar novo build. Sem Client ID, o botão explica o que falta e não simula login.
6. **Recuperação de senha.** A tela informa honestamente que o modo local não envia e-mails de redefinição; o fluxo real fica para o Supabase Auth.
7. **Notificações.** Funcionam como avisos locais: central de notificações do app + `Notification` do navegador/Electron quando a permissão é concedida e o app está aberto (verificação a cada 60 s). Push em segundo plano depende de backend.
8. **Pagamento real pendente.** Não há provedor de pagamentos conectado. A regra para a próxima etapa é validar o pagamento no servidor (webhook/consulta ao provedor) antes de ativar o plano; nunca liberar Premium por decisão do cliente.
9. **Sem Supabase configurado.** Não havia credenciais/projeto Supabase no ambiente; a migração SQL está pronta, mas o `SupabaseBackend` ainda não foi implementado.
10. **Sem assinatura de código.** O instalador Windows não é assinado; o SmartScreen pode exibir aviso. Assinatura exige certificado de code signing próprio.
11. **Android não compilado.** Projeto e assets prontos; a compilação depende de JDK 21 + Android SDK (use o workflow de CI ou o Android Studio). Enquanto isso, o Android pode usar o VYTRON como PWA instalável.
12. **Linux não compilado neste ambiente.** A configuração `electron-builder` para AppImage e .deb está pronta (`npm run desktop:dist:linux`); a geração precisa rodar em Linux (máquina própria ou runner do workflow de CI).
13. **Instaladores não são embutidos no app instalado.** Para o instalador não carregar cópias de si mesmo, `downloads/` fica fora do pacote Electron e do APK. Dentro do app instalado, a página `/baixar` explica que os instaladores para outros dispositivos ficam disponíveis pela versão web.
14. **Conteúdo de saúde.** O app é ferramenta de organização e acompanhamento; não substitui orientação médica ou de profissional de educação física. As calculadoras de 1RM e de energia/macros produzem estimativas matemáticas e exibem esse aviso na tela.

---

## Configuração futura do Supabase

1. Crie um projeto no Supabase.
2. Aplique `supabase/migrations/0001_init.sql` (SQL Editor ou CLI).
3. Em Authentication → Providers, habilite Google (se desejado) e configure as URLs de redirecionamento.
4. Crie `apps/web/.env` a partir de `.env.example` com `VITE_SUPABASE_URL` e `VITE_SUPABASE_ANON_KEY` (somente chave pública).
5. Implemente o `SupabaseBackend` em `packages/services` mantendo a mesma interface pública usada pelas páginas (`register`, `login`, `saveWorkout`, `logSession`, `activatePremium`…), trocando a implementação em `store.ts`.
6. Pagamentos: crie uma Edge Function que crie a cobrança no provedor, outra para receber o webhook e, **somente após confirmação do provedor**, atualize `profiles.plan`, `premium_cycle`, `premium_until` e insira em `transactions` com `service_role`. Trate cancelamento com `cancel_at_period_end = true` sem apagar dados.

Detalhes em [`docs/database.md`](docs/database.md).

---

## Design e referências

Paleta: fundo `#090B0A`, superfície `#101410`, cards `#151A17`, verde-lima `#A3FF3F` / `#79D92B`, texto `#F2F5F2`, texto suave `#929B93`, linhas `#252D27`. Tipografia: Big Shoulders Display (títulos), Barlow (texto) e JetBrains Mono (rótulos). Layout mobile-first com barra inferior no celular e sidebar no desktop.

A vitrine pública (landing, funcionalidades, sobre, login e página de download) usa **fotografias reais do Unsplash** baixadas para `apps/web/public/images` em WebP, com créditos em [`apps/web/public/images/CREDITS.md`](apps/web/public/images/CREDITS.md). As fotos são apenas ambientação e não retratam usuários ou resultados. As capturas de concorrentes enviadas em `Imagens para site.zip` foram usadas só como referência de composição e não são exibidas. Animações de revelação e parallax ligadas ao scroll respeitam `prefers-reduced-motion`.

## Documentação

- [`docs/architecture.md`](docs/architecture.md) — arquitetura, fluxo de dados, decisões técnicas e segurança.
- [`docs/database.md`](docs/database.md) — armazenamento local, schema Supabase, RLS e plano de integração.
- [`docs/features.md`](docs/features.md) — funcionalidades implementadas, matriz Free × Premium e pendências.
#   V y t r o n  
 #   V y t r o n  
 