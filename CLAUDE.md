# Quimicando

Jogo educativo web para aprender química do ensino médio (átomos, íons, ligações, química do carbono, reações) de forma divertida e viciante. Monetizado por anúncios.

## Decisões tomadas

- **Público**: adolescentes de 14 a 18 anos, ensino médio, foco ENEM/vestibular.
- **Plataforma**: web primeiro (portais Poki/CrazyGames e site próprio). Mobile (Android/iOS) depois, via Capacitor.
- **Stack**: TypeScript (strict) + Phaser 4 + Vite. Testes com Vitest. Prettier + ESLint obrigatórios.
- **Marca**: plataforma nacional **Quimicando** (só química, só Brasil por enquanto; expandir para outras matérias/países só se der certo). Domínio previsto `quimicando.com.br` (ainda não registrado), configurado em `.env` (`VITE_SITE_URL`).
- **Mascote**: Bóris, um átomo com rosto (trocadilho com Bohr), em pixel art retrô. É a voz do jogo: fala instruções e explicações e reage às jogadas (`src/ui/mascot/`). A arte em pixels (`borisPixelArt.ts`) também gera favicon, ícones e imagem de compartilhamento.
- **Idioma**: PT-BR. A estrutura de i18n continua (pt-BR.json e en.json com as mesmas chaves), mas EN não é prioridade.
- **Monetização**: rewarded ads (principal, sempre opcional), interstitial só entre fases com limite de frequência, banner só em menus. Todo o conteúdo deve ser completável sem ver anúncio.
- **Dados**: sem login e sem coleta de dados pessoais no MVP (LGPD, público menor de idade). Save local.
- **Visual**: tema escuro neon (o usuário testou um tema claro e preferiu o neon). Fonte Nunito auto-hospedada. Botões arredondados com borda 3D. Não infantil.

## Modos de jogo (ordem pedagógica)

1. Monte o Átomo: prótons, nêutrons, elétrons, Z e A, camadas.
2. Íons: ganhar/perder elétrons, regra do octeto.
3. Ligações: valência, ligações iônica e covalente (simples, dupla, tripla).
4. Química do Carbono: cadeias, hidrocarbonetos, nomenclatura básica.
5. Reações: balanceamento.
6. Modo ENEM: questões no formato da prova.

Sistemas de retenção: álbum da tabela periódica, estrelas (0–3), combo, desafio diário, streak, ranking semanal, revisão espaçada.

## Arquitetura

```
src/
├── main.ts
├── config/
├── domain/      # regras químicas puras, sem import de Phaser
├── content/     # JSON: elements, levels, curiosities
├── scenes/      # cenas Phaser
├── ui/          # componentes visuais reutilizáveis
├── services/    # ads, storage, analytics, i18n (atrás de interfaces)
└── assets/
tests/domain/
```

- `domain/` nunca importa Phaser.
- Fases e elementos ficam em JSON; fase nova não exige código.
- Som só via interface `SoundService` (`SynthesizedSoundService`, `SilentSoundService`).
- Anúncios só via interface `AdService` (`WebPortalAdService`, `AdMobAdService`, `NoAdService`).

## Roadmap

1. **MVP**: Monte o Átomo com os 20 primeiros elementos, álbum da tabela, estrelas, save local. Lançar na web.
2. **v0.2**: Ligações e Íons, rewarded ads.
3. **v0.3**: Química do Carbono, desafio diário, streak.
4. **v1.0**: Android com AdMob, analytics de retenção (D1/D7).

## Skills do projeto (`.claude/skills/`)

- `professor-quimica`: criar e validar todo conteúdo químico.
- `especialista-gamificacao`: mecânicas, progressão, retenção, economia.
- `dev-phaser`: implementação, arquitetura e padrões de código.
- `monetizacao-anuncios`: posicionamento de anúncios, SDKs, conformidade.
- `designer-marca-games`: nome, logo, ícones, identidade visual.

Agentes (`.claude/agents/`, só leitura): `revisor-gamificacao` audita se o jogo segue a skill de gamificação; `especialista-ux-mobile` planeja a experiência no celular; `especialista-interface-visual` avalia o visual pelas capturas de `npm run screens` (precisa de `npm run dev`).

Fluxo para uma fase ou mecânica nova: `especialista-gamificacao` desenha, `professor-quimica` valida o conteúdo, `dev-phaser` implementa.

## Padrões

- Clean Code, nomes declarativos, sem abreviações.
- Antes de concluir uma tarefa: `npm run lint`, `npm run format`, `npm run test`, `npm run build` sem erros.

## Status

- [x] Planejamento: stack, público, estrutura, skills.
- [x] Setup do projeto (Vite + Phaser + TS + ESLint + Prettier + Vitest).
- [x] MVP núcleo: Monte o Átomo jogável (23 fases, 20 elementos), álbum da tabela, estrelas, save local. Design em `docs/design/monte-o-atomo.md`.
- [x] Onboarding: apresentação do zero em 8 cartões (átomo, próton, nêutron, elétron, Z, A, átomo neutro, receita da fase) + tutorial passo a passo (fases 1–2) + níveis de ajuda por fase.
- [x] Marca: nome Quimicando, mascote Bóris, favicon, ícones, imagem de compartilhamento (`brand/*.svg`, gerar PNGs com `npm run brand:images`).
- [x] SEO base: meta tags, Open Graph, JSON-LD, texto rastreável abaixo do jogo, `robots.txt`, `sitemap.xml`, manifest.
- [x] Revisão de gamificação (agente `revisor-gamificacao`) aplicada: jogar primeiro com lições na hora certa, sons sintetizados com mudo, seleção de fases, visuais do Bóris por estrelas, desafio do dia com sequência e proteção semanal, segurar para repetir, painel ao vivo só nas fases 1–7, fase de respiro (hélio-3).
- [x] Mundo 2 (Íons): 16 fases (cátion, ânion, octeto, isoeletrônicos), 6 lições, pergunta "perde ou ganha elétrons?", feedback de erro por tipo, abas de mundo na seleção de fases. Design em `docs/design/mundo-2-ions.md`.
- [x] Mundo 3 (Ligações): 16 fases (iônica e covalente, dupla e tripla), notação de Lewis, 6 lições, cena `BondBuilderScene`. Design em `docs/design/mundo-3-ligacoes.md`.
- [x] Mundo 4 (Química do Carbono): 16 fases de montar cadeia e dar nome (alcanos, alcenos, alcinos, posição, metil), 7 lições, cena `CarbonChainScene`, visuais esmeralda e diamante do Bóris. Design em `docs/design/mundo-4-carbono.md`.
- [x] Layout retrato (celular em pé): área de design 720×1280, troca automática ao girar (`src/ui/layout.ts`).
- [x] Deploy: `vercel.json` (Vite, `dist`) e `.env.production` com a URL pública.
- [x] UX mobile (agente `especialista-ux-mobile`, plano em `docs/design/ux-mobile.md`): fases A–D (toque, área de design em pé, telas em pé, canvas nítido, vibração, aviso de girar, tela de carregamento).
- [x] Revisão visual (agente `especialista-interface-visual`, capturas com `npm run screens`): hierarquia de material (tokens `surfaceRaised`/`surfaceSunken`/`borderStrong`), botão principal magenta preenchido, papéis de cor (magenta ação, amarelo recompensa, lima acerto, violeta elétron recebido, prata metal), glow só no logo e nas estrelas.
- [ ] MVP polimento: registrar domínio.
- [ ] Pendentes da revisão: fase reversa, revisão espaçada (registrar erros), combo, analytics anônimo (LGPD).
