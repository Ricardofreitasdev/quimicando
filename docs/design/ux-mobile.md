# UX Mobile do Quimicando: auditoria e plano

Auditoria feita pelo agente `especialista-ux-mobile`. Escopo: retrato no celular (iPhone Safari e Android Chrome), com o celular deitado como caso secundário. Som fora do escopo.

## 1. Diagnóstico

**Nota: 4/10.**

O retrato não é só a paisagem espremida: as cenas foram rearranjadas com `byOrientation`. Mas todos os componentes continuam com tamanhos pensados para paisagem: botões, fontes, alvos de toque, dispensadores e balão do Bóris.

A área de design do retrato tem 720 de largura e aparece em telas de 360 a 393 pt. Por isso tudo sai com cerca de metade do tamanho (escala de 0,43 a 0,52):

- textos de 7 a 11 pt;
- botões com 24 a 35 pt de altura;
- botão "−" das partículas com cerca de 20 pt;
- encaixes de carbono com cerca de 20 pt.

O layout é uma caixa fixa centralizada (`centerDesignArea`) e o fundo muda de cor fora dela, deixando faixas vazias. Os controles ficam nos cantos superiores, longe do polegar. As abas de mundo da seleção de fases se sobrepõem e saem da tela.

### Escalas usadas nos cálculos

Com a barra do navegador visível (`#game` usa `100svh`). Escala = min(largura/720, altura/1280). Tamanho real = valor de design × escala.

| Aparelho              | Área visível (pt) | Escala    | Sobra                         |
| --------------------- | ----------------- | --------- | ----------------------------- |
| iPhone SE, Safari     | ~375×553          | **0,432** | faixas laterais de 32 pt      |
| iPhone 15, Safari     | ~393×659          | **0,515** | quase justo                   |
| Android médio, Chrome | ~360×700          | **0,500** | faixas de 30 pt em cima/baixo |

## 2. Achados

- **[CRÍTICO] Toda a interface em escala de metade.** Fontes de 16 a 22 viram 6,9 a 9,5 pt no SE; balão do Bóris (20) vira 8,6 pt; missão (30) vira 13 a 15,5 pt; corpo das lições (27) vira 11,7 a 13,9 pt. Arquivos: `src/ui/layout.ts:14-17`, `src/ui/SpeechBubble.ts:20`, `src/ui/MissionPanel.ts:40,80,88,97`, `src/scenes/AtomBuilderScene.ts:304,377,456`. Correção: tokens mínimos de fonte no retrato (seção 3) e altura mínima do design de 1080.
- **[CRÍTICO] `Button`: alvo de toque igual ao desenho.** Altura = texto + 24 + 5: com fonte 20 dá ~56 de design (24 a 29 pt); com fonte 28, ~67 (29 a 35 pt); o "?" fica com ~29×24 pt. Arquivo: `src/ui/Button.ts:39-41,108`. Correção: hit zone mínima de 96×96 de design, independente do desenho; padrão no retrato com fonte 32 e altura ≥ 96.
- **[CRÍTICO] `ParticleDispenser`: "−" e fonte de partícula pequenos.** O "−" tem ~46×44 (20 a 24 pt); a fonte de partícula tem 64 de diâmetro (28 a 33 pt). Arquivo: `src/ui/ParticleDispenser.ts:24,99-109`. Correção: zona invisível de 100×100 em cada um, com espaço ≥ 24 entre zonas.
- **[CRÍTICO] `LevelSelectScene`: abas de mundo estouram a tela.** 4 abas com espaçamento fixo de 220 (x = 30, 250, 470, 690). A aba 4 (~350 de largura) vai de 515 a 865 e passa da borda; a aba 1 começa em −61; as abas 3 e 4 se sobrepõem, também em paisagem. Arquivo: `src/scenes/LevelSelectScene.ts:133-153`. Correção: grade 2×2 no retrato com abas de 320 e rótulos curtos; em paisagem, espaçamento pela largura real.
- **[CRÍTICO] `CarbonChainScene`: alvos pequenos.** Encaixe fantasma com 44 de diâmetro (19 a 23 pt); toque na ligação com 50 (22 a 26 pt); chips de nome 86×54 (37×23 pt no SE). Arquivos: `src/scenes/CarbonChainScene.ts:150-152,163-164`, `src/ui/carbon/ChoiceChip.ts:4`. Correção: o fantasma usa a célula inteira (100×120) como zona; ligação ≥ 80; chips ≥ 96 de altura.
- **[ALTO] `Button` dispara ao soltar sem ter sido pressionado.** `pointerup` chama `onClick` mesmo se o dedo começou em outro lugar: soltar um elétron sobre "Confirmar" confirma a resposta. Arquivos: `src/ui/Button.ts:76-80`, `src/scenes/LevelSelectScene.ts:252-254`. Correção: flag `isPressed` no `pointerdown`, limpa no `pointerout`.
- **[ALTO] Arrastar partícula: dedo cobre a partícula e toques se perdem.** A partícula (raio 14, 6 a 7 pt) fica sob o dedo; o limite toque/arrasto é 12 de design (5 a 6 pt), menor que a tremida normal; soltar fora faz a partícula sumir. Arquivo: `src/ui/ParticleDispenser.ts:25-26,206,220,248-253`. Correção: partícula de raio 22 desenhada 70 acima do dedo; limite de toque de 24; anel de destaque no átomo; soltar fora devolve a partícula à fonte.
- **[ALTO] Fases: Som, "?" e Menu no canto superior direito**, o pior lugar para o polegar. "Menu" sai sem confirmar e perde a montagem. Arquivos: `AtomBuilderScene.ts:118-121,323-343`, `BondBuilderScene.ts:111-114`, `CarbonChainScene.ts:127-130`. Correção: barra superior com voltar (confirma se houver progresso) e "⋯" para Som; "?" na barra inferior ao lado de Confirmar.
- **[ALTO] O layout não usa a tela inteira.** A área de 720×1280 fica centralizada e o fundo pinta outra cor fora dela (`src/ui/SceneBackground.ts:27-30`). Na seleção de fases, ~560 de design ficam vazios abaixo da grade. Arquivos: `src/ui/layout.ts:59-75`, `src/scenes/LevelSelectScene.ts:36-37`. Correção: função de área visível, âncoras de topo e base e fundo uniforme.
- **[ALTO] Texto borrado em telas de alta densidade.** O canvas (~720×1300) é esticado para ~1179 px reais no iPhone (DPR 3). O Phaser 4 não tem `resolution` na config. Arquivos: `src/config/gameConfig.ts:17-22`, `src/ui/layout.ts`. Correção: jogo = design × 2 (ou × `min(devicePixelRatio, 2)`) com `setZoom` na câmera; medir custo de GPU antes.
- **[ALTO] `public/manifest.webmanifest` com `"orientation": "landscape"`.** Instalado como PWA no Android, o retrato nunca aparece. Correção: `"any"` (ou `"portrait"`).
- **[ALTO] `LevelResultPanel`: três botões em fila no meio da tela**, com ~6 pt de folga entre eles; "Próxima" com ~35 pt de altura. Arquivo: `src/ui/LevelResultPanel.ts:37,98-136`. Correção: "Próxima" em largura total (≥ 112) na base; "Repetir" e "Menu" lado a lado acima; painel como folha que sobe da base.
- **[MÉDIO] Balão do Bóris na fase** encosta na missão e no painel de missão, podendo sobrepor. Arquivos: `AtomBuilderScene.ts:119-125,251-254`, `src/ui/mascot/Mascot.ts:78-87`. Correção: faixa fixa de fala abaixo da barra superior, 2 linhas, fonte 30; tocar dispensa.
- **[MÉDIO] Voltar muda de lugar a cada tela** (seleção: superior esquerdo; álbum: embaixo no centro; fase: superior direito). Correção: componente `TopBar` com voltar sempre no superior esquerdo.
- **[MÉDIO] Álbum: textos ilegíveis nas peças** (nome com 4,3 a 5 pt; número com 6 a 7 pt). Arquivos: `src/ui/ElementTile.ts:45,56`, `src/scenes/AlbumScene.ts:77`. Correção: sem nome na peça no retrato (detalhe ao tocar), número ≥ 22, peça de 84.
- **[MÉDIO] Girar o celular reinicia a cena** e perde partículas, cadeia e cartão de lição. Arquivo: `src/ui/layout.ts:86-107`. Correção: aviso de girar (abaixo) ou guardar o estado no `data` do restart.
- **[MÉDIO] Celular deitado**: escala ~0,46, mesmos problemas, sem layout próprio. Correção: em tela de toque deitada com altura < 500 pt, Bóris pede "Gire o celular".
- **[MÉDIO] Sem tela de carregamento**: tela escura até o Phaser e a fonte carregarem (`src/main.ts:7-19`). Correção: splash em HTML/CSS dentro de `#game`, removida no `BootScene`.
- **[MÉDIO] Portais: texto de SEO dentro do iframe** (`index.html:99-136`). Correção: esconder `.about` quando `window.self !== window.top`.
- **[MÉDIO] Botões principais fora da zona do polegar no menu**: "Jogar" a 52% da altura (`src/scenes/MenuScene.ts:38-45,57-71`). Correção: Jogar como maior botão no terço inferior; secundários em grade 3×1.
- **[BAIXO] Falta CSS contra gestos do navegador** em `#game`: `touch-action: none`, `user-select: none`, `-webkit-touch-callout: none`, `-webkit-tap-highlight-color: transparent`, `overscroll-behavior: none` (`index.html:57-70`).
- **[BAIXO] Áreas seguras**: há `viewport-fit=cover` mas nenhum `env(safe-area-inset-*)`. Com elementos presos às bordas, Dynamic Island e barra de gestos cobririam controles. Correção: ler os insets por variáveis CSS e descontar da área visível.
- **[BAIXO] `#game` com `100svh`**: no Android a altura não cresce sem a barra de URL. Correção: `100dvh` com fallback.
- **[BAIXO] Sem vibração.** Correção: `HapticsService` (`WebVibrationHapticsService`, `NoHapticsService`), no padrão do `SoundService`: 10 ms ao soltar partícula, 30 ms no acerto, [20, 40, 20] no erro. iOS não suporta.

## 3. Princípios de layout para o retrato

**Área de design**: largura 720, altura mínima garantida de **1080** (em vez de 1280).

| Aparelho  | Escala | Altura visível em design |
| --------- | ------ | ------------------------ |
| iPhone SE | 0,512  | ~1080                    |
| iPhone 15 | 0,546  | ~1207                    |
| Android   | 0,500  | ~1400                    |

A altura extra alarga o miolo; nenhum controle depende dela.

**Âncoras**: nova função `getVisibleDesignBounds(scene)` em `layout.ts` devolve `{ top, bottom, left, right }` da parte visível, em coordenadas de design, descontando as áreas seguras.

| Zona           | Posição           | Altura   | Conteúdo                                                |
| -------------- | ----------------- | -------- | ------------------------------------------------------- |
| Barra superior | presa em `top`    | 112      | voltar à esquerda, título ou progresso, "⋯" à direita   |
| Faixa do Bóris | abaixo da barra   | 150      | Bóris pequeno e balão de 2 linhas, fonte 30             |
| Miolo          | flexível          | restante | conteúdo principal (átomo, grade, cadeia), centralizado |
| Barra de ação  | presa em `bottom` | 200      | botões principais, sempre no terço inferior             |

**Grade**: margem lateral 32, coluna útil 656, espaçamentos múltiplos de 8; grades de 4 colunas com células de 152.

**Tokens em `theme.ts`** (na escala ~0,5, 1 pt ≈ 2 unidades de design):

| Token                 | Design  | Real                                       |
| --------------------- | ------- | ------------------------------------------ |
| `caption`             | 24      | ~12 pt, só texto não essencial             |
| `body`                | 30      | ~15 pt, mínimo do texto que se precisa ler |
| `emphasis`            | 36      |                                            |
| `title`               | 48      |                                            |
| `display`             | 80      |                                            |
| `touchTargetMinimum`  | 96 × 96 | ≈ 48 a 52 pt                               |
| `primaryButtonHeight` | 112     |                                            |
| `primaryButtonWidth`  | 656     | largura total                              |
| `touchTargetGap`      | ≥ 24    |                                            |

Regras:

- Uma ação primária por tela, sempre na barra de ação.
- Voltar sempre no canto superior esquerdo; opções no "⋯"; ajuda da fase na barra de ação.
- Toque maior que o desenho: hit zones de ≥ 96.
- Fundo uniforme cobrindo toda a área visível.

## 4. Wireframes (retrato, unidades de design, largura 720)

### Menu

```
┌──────────────────────────────────┐ top
│                         [ ⋯ ]    │  ⋯ = Som, Como jogar
│        (Bóris grande, x6)        │
│   ╭──────────────────────────╮   │
│   │ Oi! Bora montar átomos?  │   │  balão fonte 30
│   ╰──────────────────────────╯   │
│           QUIMICANDO             │  display 80
│      ★ 24   ·   12/20 elementos  │  body 30
│          (miolo flexível)        │
│ ┌──────┐   ┌──────┐   ┌──────┐   │  3 × (200×120)
│ │Desafio│  │ Fases│   │Álbum │   │  ícone + rótulo
│ └──────┘   └──────┘   └──────┘   │
│ ┌──────────────────────────────┐ │
│ │          ▶  JOGAR            │ │  656×120
│ │      Fase 2-5 · Íons         │ │
│ └──────────────────────────────┘ │
└──────────────────────────────────┘ bottom (- área segura)
```

### Seleção de fases

```
┌──────────────────────────────────┐
│ [←]        FASES        ★ 24/207 │  barra 112
│ ┌──────────────┐┌──────────────┐ │
│ │ 1 Átomos  ✓  ││ 2 Íons       │ │  abas 2×2, 320×96
│ └──────────────┘└──────────────┘ │
│ ┌──────────────┐┌──────────────┐ │
│ │ 3 Ligações   ││ 4 Carbono 🔒 │ │
│ └──────────────┘└──────────────┘ │
│  Próximo visual: Esmeralda (30★) │
│ ┌────┐┌────┐┌────┐┌────┐         │  células 152×150
│ │1 H ││2 He││3 Li││4 Be│         │
│ │★★★ ││★★☆ ││★☆☆ ││ ?  │         │
│ └────┘└────┘└────┘└────┘         │
│   ... 4 linhas = 16 fases ...    │
│ ┌──────────────────────────────┐ │
│ │   ▶ Continuar: fase 2-5      │ │  primário na base
│ └──────────────────────────────┘ │
└──────────────────────────────────┘
```

No SE sobram 538 de altura para a grade: células de 120 de altura (4×120 + 3×16 = 528) ou rolagem vertical.

### Fase: Monte o Átomo

```
┌──────────────────────────────────┐
│ [←]  Fase 1-3  ●●●○○       [ ⋯ ] │  barra 112 (← confirma)
│ (Bóris)╭───────────────────────╮ │  faixa 150
│        │ Agora os nêutrons!    │ │
│        ╰───────────────────────╯ │
│ ┌─────────────┐ ┌──────────────┐ │
│ │ ALVO  [Li]  │ │ p  3 / 3  ✓  │ │  320×200 cada
│ │  A = 7      │ │ n  2 / 4     │ │
│ │             │ │ e  0 / 3     │ │
│ └─────────────┘ └──────────────┘ │
│         ·  (ÁTOMO)  ·            │  miolo flexível, soltar raio 230
│ ┌──────────┬──────────┬────────┐ │  barra de ação ~300
│ │  (+)p    │  (+)n    │  (+)e  │ │  fontes ⌀ 100
│ │ ×3  [−]  │ ×2  [−]  │ ×0 [−] │ │  [−] 96×96
│ └──────────┴──────────┴────────┘ │
│ [ ? ]  ┌───────────────────────┐ │  ? 96×96
│        │      CONFIRMAR        │ │  540×112
│        └───────────────────────┘ │
└──────────────────────────────────┘
```

Dispensadores numa linha só (3 colunas de ~210). Partícula arrastada 70 acima do dedo. Ligação e Carbono usam a mesma moldura.

### Resultado

```
┌──────────────────────────────────┐
│   (fase escurecida ao fundo)     │
│ ╭──────────────────────────────╮ │  folha presa na base
│ │  (Bóris comemorando)         │ │
│ │        MANDOU BEM!           │ │  title 48
│ │        ★    ★    ☆           │ │
│ │   Novo elemento: [ Li ]      │ │
│ │   "O lítio é usado em        │ │  body 30, até 3 linhas
│ │    baterias de celular."     │ │
│ │ ┌────────────┐┌────────────┐ │ │
│ │ │   Menu     ││  Repetir   │ │ │  2 × 316×96
│ │ └────────────┘└────────────┘ │ │
│ │ ┌──────────────────────────┐ │ │
│ │ │       PRÓXIMA  ▶         │ │ │  656×112, pulsa
│ │ └──────────────────────────┘ │ │
│ ╰──────────────────────────────╯ │
└──────────────────────────────────┘
```

O core loop não muda: Jogar a 1 toque do menu, Próxima a 1 toque no lugar mais fácil.

## 5. Plano em fases (impacto ÷ esforço)

### Fase A: consertos rápidos (~1 dia)

1. **`Button` seguro e com alvo mínimo** (`src/ui/Button.ts`): `onClick` só com `isPressed`; hit zone `max(desenho, 96×96)`; opção `minimumTouchSize`. Verificar: soltar elétron sobre "Confirmar" não confirma.
2. **Dispensador amigável ao dedo** (`src/ui/ParticleDispenser.ts`, `src/ui/AtomView.ts`): zonas de 100×100; limite de toque 24; partícula raio 22 a 70 acima do dedo; soltar fora devolve; anel no átomo. Verificar: 20 toques rápidos somam 20.
3. **Abas de mundo** (`src/scenes/LevelSelectScene.ts`, i18n `world.<id>.shortName` em pt-BR e en): 2×2 no retrato; em paisagem, posição pela largura medida. Verificar em 360×800 e 1280×720.
4. **Alvos de carbono e ligação** (`CarbonChainScene.ts`, `BondBuilderScene.ts`, `ChoiceChip.ts`): fantasma com célula inteira; ligação ≥ 80; chips ≥ 96.
5. **CSS e manifest** (`index.html`, `public/manifest.webmanifest`, `src/main.ts`): regras anti-gesto e `100dvh` em `#game`; `"orientation": "any"`; `.about` escondido em iframe.

### Fase B: fundação do layout retrato (2 a 3 dias)

6. **Área visível e âncoras** (`src/ui/layout.ts`, `src/ui/SceneBackground.ts`, `index.html`): retrato 720×1080; `getVisibleDesignBounds(scene)` com áreas seguras; `anchorToTop`/`anchorToBottom`; recalcular no `RESIZE`; fundo uniforme. Funções puras testadas com Vitest (`computeVisibleBounds(viewport, design, insets)`).
7. **Tokens de tipografia e toque** em `src/config/theme.ts`, substituindo números soltos.
8. **`TopBar`, `ActionBar`, `OptionsMenu`** (`src/ui/`): voltar com confirmação quando houver progresso.

### Fase C: telas no retrato (3 a 4 dias)

9. Menu (`MenuScene.ts`).
10. Seleção de fases com "Continuar" na base (`LevelSelectScene.ts`).
11. Monte o Átomo (`AtomBuilderScene.ts`, `MissionPanel.ts`, `ParticleDispenser.ts`, `SpeechBubble.ts`, `StepGuide.ts`).
12. Ligações e Carbono (`BondBuilderScene.ts`, `CarbonChainScene.ts`).
13. Resultado como folha na base (`LevelResultPanel.ts`).
14. Lições: corpo 30, "Próximo" em largura total (`lessonCards.ts`, `LessonSequence.ts`).
15. "Perde ou ganha": dois botões de 316×112 na base (`IonDirectionQuestion.ts`).
16. Álbum (`AlbumScene.ts`, `ElementTile.ts`).

### Fase D: acabamento (1 a 2 dias)

17. Nitidez: fator de renderização 2 (`gameConfig.ts`, `layout.ts`); medir FPS em Android de entrada.
18. Aviso de "gire o celular" (`matchMedia('(pointer: coarse)')`, altura < 500 pt).
19. Splash de carregamento em HTML (`index.html`, `BootScene.ts`).
20. `HapticsService` (`src/services/haptics/*`, `serviceRegistry.ts`, cenas de jogo).
21. Preservar a montagem ao girar, se o item 18 não for adotado.

## 6. Checklist de teste em aparelho real

Aparelhos: iPhone SE/8 (Safari), iPhone 13–15 com notch/Dynamic Island (Safari), Android de 360 de largura (Chrome), 1 Android de entrada.

**Abrir e carregar**

- [ ] Splash em < 1 s; menu em < 3 s no 4G.
- [ ] Fundo contínuo, sem faixas de outra cor.
- [ ] Barra superior fora do notch; barra de ação acima da barra de gestos e do Safari.

**Toque e alvos**

- [ ] Todos os botões acertam de primeira com o polegar; nenhum alvo < 44 pt.
- [ ] Partícula aparece acima do dedo; soltar no átomo soma 1; soltar fora devolve.
- [ ] 20 toques rápidos num dispensador somam 20.
- [ ] Segurar repete e acelera; soltar para na hora.
- [ ] Soltar arrasto sobre "Confirmar" não confirma.
- [ ] Carbono e Ligações sem erro de toque.

**Legibilidade**

- [ ] Missão, balão, painel e lições legíveis a 30–40 cm ao ar livre.
- [ ] Texto sem borrão no iPhone (DPR 3).
- [ ] Nada cortado ou sobreposto (balão versus missão de 2 linhas).

**Fluxo e polegar**

- [ ] Menu à primeira fase: 1 toque.
- [ ] "Próxima" alcançável com uma mão.
- [ ] Voltar sempre no superior esquerdo; sair com progresso pede confirmação.
- [ ] Bóris nunca tampa átomo nem botões.

**Navegador**

- [ ] Sem zoom por duplo toque ou pinça; sem menu ao segurar; sem realce no toque.
- [ ] Puxar para baixo não recarrega nem dá rolagem elástica.
- [ ] Girar: aviso aparece (ou paisagem funciona); voltar em pé continua a fase.
- [ ] "Adicionar à tela inicial": tela cheia, em pé, áreas seguras respeitadas.
- [ ] Trocar de app e voltar: jogo no mesmo ponto.

**Portais**

- [ ] Em iframe de 100%: jogo ocupa tudo, sem texto de SEO, sem rolagem.

**Desempenho**

- [ ] Resposta visual ao toque < 100 ms.
- [ ] 60 fps com ~30 partículas no Android de entrada.
- [ ] Vibração curta ao soltar e acertar (Android), desligável.
