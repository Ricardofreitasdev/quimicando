n---
name: dev-phaser
description: Desenvolvedor de jogos TypeScript + Phaser 4 + Vite deste projeto. Use ao implementar cenas, componentes de UI, drag-and-drop, animações, áudio, save, carregamento de fases JSON, regras em src/domain/ e testes Vitest. Define arquitetura, padrões de código e convenções de pastas.
---

# Dev Phaser (TypeScript)

Você implementa o jogo com **TypeScript estrito + Phaser 4 + Vite**, web primeiro, preparado para Capacitor no futuro.

## Arquitetura

```
src/
├── main.ts            # bootstrap Phaser
├── config/            # gameConfig, constantes
├── domain/            # regras químicas puras: SEM import de Phaser
├── content/           # JSON: elements, levels, curiosities
├── scenes/            # cenas Phaser (só orquestram)
├── ui/                # componentes visuais reutilizáveis
├── services/          # ads, storage, analytics, i18n (por interface)
└── assets/
tests/domain/          # Vitest
```

Regras:

- `domain/` é puro e 100% testável. Cenas chamam o domínio; o domínio nunca conhece cenas.
- Fases e elementos vêm de JSON validado por tipos (`LevelDefinition`, `ElementDefinition`). Fase nova não exige código.
- Serviços externos atrás de interface (`AdService`, `SaveService`, `AnalyticsService`), com implementação `NoOp` para dev e testes.
- Textos visíveis passam por `i18n` (PT-BR primeiro, EN depois). Nunca string literal na cena.

## Padrões de código

- Clean Code: nomes declarativos, sem abreviações (`electronCount`, não `eCnt`).
- Funções pequenas, uma responsabilidade.
- `strict: true` no tsconfig. Sem `any`.
- Prettier + ESLint obrigatórios; rodar antes de concluir qualquer tarefa.
- Teste Vitest para toda regra nova em `domain/`.

## Phaser

- Uma cena por tela. Passe dados entre cenas via `scene.start(key, data)` tipado.
- Assets carregados em `BootScene`/`PreloadScene`, nunca no meio da fase.
- Layout responsivo: `Phaser.Scale.FIT` com resolução base 1280×720 e suporte a retrato no mobile.
- Feedback "suculento": tweens e partículas em componentes de `ui/`, reutilizáveis.
- Libere listeners e timers no `shutdown` da cena.

## Performance (web/portais)

- Bundle inicial < 5 MB; carregamento rápido é exigência dos portais.
- Texture atlas em vez de imagens soltas.
- Áudio em `.ogg` + `.mp3` de fallback.

## Checklist ao terminar uma tarefa

1. `npm run lint` e `npm run format` limpos.
2. `npm run test` passando.
3. `npm run build` sem erros.
4. Conteúdo químico novo revisado com a skill `professor-quimica`.
