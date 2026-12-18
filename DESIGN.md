# VYTRON — Direção de Design

## Conceito: "Sinal de Performance"

O VYTRON não é um app de bem-estar suave nem um painel corporativo. É um **instrumento de treino e constância**: preciso, direto, físico. A interface deve parecer um painel de controle esportivo — não um template de startup.

A metáfora condutora é **sinal versus ruído**: o fundo é carbono quase preto, os dados e ações importantes emitem um verde-limão elétrico (`signal`), e o restante existe em ossos, cinzas e linhas finas. O lima não é decoração: marca progresso, ação primária, presença e conquista. Se tudo brilha, nada sinaliza.

## Princípios

1. **Hierarquia primeiro, efeito depois.** Cada tela tem uma coisa principal para fazer ou entender. Títulos display grandes, dados em mono, ações claras.
2. **Dados são o herói.** Números usam `JetBrains Mono`, tabulares, com rótulos em caixa alta pequena. Gráficos e anéis usam o lima como série principal.
3. **Assimetria com propósito.** Landing e autenticação usam composições editoriais em duas colunas, não blocos centralizados genéricos. Grades de recursos variam em ritmo e tamanho.
4. **Textura industrial discreta.** Grão fino, linhas de medida, cantos chanfrados por detalhes de borda. Sem glassmorphism, sem gradiente em texto, sem brilho neon excessivo.
5. **Movimento com função.** Entrada em cascata, anéis que preenchem, linhas de gráfico que desenham, feedback tátil em botões. Respeita `prefers-reduced-motion`.
6. **Estados reais.** Vazio, carregando, erro, bloqueado e sucesso são desenhados com a mesma intenção do caminho felizes. Nunca simular autenticação, pagamento ou dados.

## Paleta

| Token | Valor | Uso |
| --- | --- | --- |
| `bg` | `#070908` | Fundo base |
| `surface` | `#0C100D` | Painéis, seções alternadas |
| `card` | `#111612` | Cartões elevados |
| `card2` | `#182019` | Campos, hovers, superfícies internas |
| `line` | `#232C24` | Bordas e divisores |
| `line-strong` | `#344033` | Bordas em hover/foco |
| `lime` | `#C8FF3D` | Sinal: CTA, progresso, dados ativos |
| `lime2` | `#9FE22E` | Sinal secundário / estados |
| `ink` | `#F3F1E8` | Texto principal (osso) |
| `muted` | `#8F9B90` | Texto secundário |
| `danger` | `#FF6B5E` | Erro, exclusão |
| `warn` | `#FFC24B` | Avisos e confirmações |
| `info` | `#6BC8FF` | Dados de sono/recuperação |

Contraste: texto principal e lima sobre fundo escuro atendem WCAG AA/AAA; texto escuro sobre lima é usado em botões e chips ativos.

## Tipografia (empacotada localmente)

- **Display:** `Big Shoulders Display Variable` — títulos, números-herói, wordmarks. Condensada, atlética, com peso 700–900.
- **Texto/UI:** `Barlow` — corpo, botões, formulários, navegação. Pesos 400–700.
- **Dados:** `JetBrains Mono Variable` — métricas, cronômetros, rótulos técnicos, tags. Tabular.

Escala: display hero `clamp(3rem, 8vw, 6.5rem)`; título de página `clamp(2rem, 4vw, 2.75rem)`; título de seção `clamp(1.75rem, 3vw, 2.5rem)`; corpo 14–16px; micro-rótulos 10.5–12px em mono com tracking `0.08em`.

## Forma e espaço

- Cartões: raio `20px`, borda 1px `line`, fundo `card` com brilho superior sutil.
- Controles: raio `11px`; chips e tags: raio `6px`, sem formato de pílula.
- Modais: folha inferior no mobile, centro no desktop, raio `24px`.
- Espaçamento base 4px; ritmo de seção pública 80–112px no desktop, 56–72px no mobile.
- Container público: `max-w-6xl`; app: sidebar 256px + conteúdo até 1240px.

## Componentes

- **Botões:** primário lima com texto carbono; escuro com borda; fantasma transparente; perigo contornado. Altura mínima 44px para toque. Foco visível lima.
- **StatCard:** rótulo mono, ícone discreto, valor display grande, dica em muted.
- **Chips:** tags técnicas em mono caixa alta; `chip-lime` preenchido; `chip-soft` contornado em lima.
- **Tabs:** segmentadas em trilho escuro com indicador lima.
- **AppShell:** sidebar agrupada por contexto (Treinar, Evoluir, Conta), topbar com data e ação rápida, navegação inferior mobile com ação central.
- **Auth:** painel editorial de marca com tipografia display e "linhas de treino" abstratas; formulário limpo à direita; Google OAuth real (Google Identity Services) com estado de configuração honesto.

## Movimento

- Entrada de página: `translateY(10px)` + opacidade, 420ms, easing `(0.16, 1, 0.3, 1)`.
- Listas: atraso em cascata de 40ms por item (até 8 itens).
- Botões: `translateY(-1px)` no hover, escala 0.98 no active, 160ms.
- Anel de progresso: transição de `stroke-dashoffset` 700ms.
- Sem parallax pesado, sem animações em loop chamativas. Tudo desligado/reduzido com `prefers-reduced-motion`.

## Acessibilidade

- Foco visível em todos os controles interativos.
- Áreas de toque ≥ 44px na navegação e ações principais.
- `aria-label`, `aria-pressed`, `role=switch`, `role=alert` e `aria-live` preservados.
- Contraste verificado; nenhuma informação transmitida apenas por cor (estados têm ícone/rótulo).
- Tipografia mínima 11px apenas para micro-rótulos; corpo ≥ 13px.

## Anti-padrões proibidos

- Gradiente em texto, glassmorphism, cards idênticos em fileira de três como único ritmo, pílulas de "eyebrow" decorativas, números 01/02/03 sem sequência real, estatísticas inventadas, Inter/Roboto/system sans como fonte principal, emojis como ícones.
- Botões mortos, dados falsos apresentados como reais, login ou pagamento simulados.
