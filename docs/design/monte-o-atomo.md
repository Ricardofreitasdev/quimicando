# Design: Monte o Átomo (MVP)

## 1. Mecânica (especialista-gamificacao)

| Item                   | Definição                                                                                                                                                                                        |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Verbo**              | Arrastar (ou tocar) prótons, nêutrons e elétrons dos dispensers para o átomo. **Segurar** repete, acelerando (fases grandes sem clique cansativo). Botão `−` remove (também repete se segurado). |
| **Conceito**           | Z = prótons (define o elemento); A = prótons + nêutrons; átomo neutro: elétrons = prótons; elétrons em camadas K, L, M, N; isótopos.                                                             |
| **Vitória**            | Jogador aperta **Confirmar** com prótons, nêutrons e elétrons iguais ao alvo.                                                                                                                    |
| **Falha**              | Não existe game over. Confirmar errado conta 1 erro e mostra feedback específico. No tutorial (`step-by-step`) o erro não custa estrela.                                                         |
| **Estrelas**           | 0 erros = 3 estrelas; 1–2 erros = 2; 3 ou mais = 1. Tempo não conta no MVP para não gerar ansiedade.                                                                                             |
| **Feedback de acerto** | Som por partícula (tom sobe com a contagem), "+1" flutuando, explosão de partículas, acorde de vitória, estrelas aparecem uma a uma com som.                                                     |
| **Feedback de erro**   | Som grave curto, tela treme de leve e o Bóris (triste) explica o porquê. Um conceito por vez, na ordem prótons → nêutrons → elétrons.                                                            |
| **Recompensa**         | Estrelas; na primeira vez que monta um elemento, **descoberta no álbum** com carta de curiosidade; estrelas liberam **visuais do Bóris**.                                                        |
| **Desbloqueio**        | Fase N+1 libera ao completar a fase N. Tela **Fases** mostra as estrelas de cada fase e permite rejogar.                                                                                         |
| **Métricas**           | Taxa de conclusão por fase, erros médios por fase, abandono por fase (alvo: < 20%).                                                                                                              |

### Painel ao vivo

Enquanto monta, o jogador vê: elemento formado, Z, A e carga. Assim ele **descobre a relação** sozinho: adicionar próton muda o elemento; adicionar nêutron muda só o A. O painel fica ligado só nas fases 1–7 (aprendizado). A partir da fase 8 ele desliga, para o jogador precisar calcular (revisão de gamificação: com o painel, bastava igualar Z e A ao alvo).

### Apresentação do alvo

- `presentation: tile`: cartão da tabela periódica (Z, símbolo, nome) + "Número de massa: A = …".
- `presentation: notation`: só a notação ᴬ_Z X (padrão do ENEM). O nome do elemento fica oculto.
- A ajuda é controlada à parte pelo campo `guidance` (abaixo). Nas fases com ajuda, um lembrete aparece embaixo do alvo.

### Curva (dente de serra)

| #   | Alvo  | Apresentação | Painel | Papel                                         |
| --- | ----- | ------------ | ------ | --------------------------------------------- |
| 1   | H-1   | tile         | sim    | Tutorial: próton e elétron. Vitória em < 20 s |
| 2   | He-4  | tile         | sim    | Tutorial: introduz nêutron e A                |
| 3   | Li-7  | tile         | sim    | Introduz a camada L                           |
| 4   | Be-9  | tile         | sim    | Prática com fórmulas                          |
| 5   | B-11  | tile         | sim    | Prática                                       |
| 6   | C-12  | tile         | sim    | Elemento famoso                               |
| 7   | H-2   | tile         | sim    | Respiro: isótopo pequeno (deutério)           |
| 8   | N-14  | tile         | não    | Prática sem painel                            |
| 9   | O-16  | tile         | não    | Prática                                       |
| 10  | C-14  | tile         | não    | Desafio: isótopo sem fórmulas                 |
| 11  | F-19  | notation     | não    | Introduz a notação ᴬ_Z X                      |
| 12  | Ne-20 | notation     | não    | Camada L completa                             |
| 13  | Na-23 | tile         | não    | Introduz a camada M                           |
| 14  | Mg-24 | tile         | não    | Prática                                       |
| 15  | Al-27 | notation     | não    | Prática                                       |
| 16  | Si-28 | tile         | não    | Desafio                                       |
| 17  | He-3  | tile         | não    | Respiro: fase bônus curta (hélio-3 da Lua)    |
| 18  | P-31  | tile         | não    | Prática                                       |
| 19  | S-32  | notation     | não    | Prática                                       |
| 20  | Cl-35 | tile         | não    | Prática                                       |
| 21  | Cl-37 | notation     | não    | Desafio: isótopo                              |
| 22  | Ar-40 | tile         | não    | Prática                                       |
| 23  | K-39  | tile         | não    | Introduz a camada N (ordem de energia)        |
| 24  | Ca-40 | notation     | não    | Desafio final                                 |

### Onboarding e níveis de ajuda

- **Jogar primeiro, explicar na hora.** "Jogar" leva direto à fase 1, sem wizard na frente (regra da skill: jogando nos primeiros 60 s). Cada fase pode listar `lessonIds` no JSON: na primeira vez que é jogada, o Bóris mostra esses cartões por cima da fase, um ou dois de cada vez:
  - fase 1: próton, elétron;
  - fase 2: nêutron, número de massa (A);
  - fase 3: número atômico (Z), átomo neutro;
  - fase 4: a receita (prótons = Z, nêutrons = A − Z, elétrons = Z).
- **"Como jogar"** (menu, `ParticleIntroScene`): o wizard completo, para quem não sabe nada de química, com os 8 cartões comentados pelo Bóris: átomo, próton, nêutron, elétron, Z, A (isótopos; não confundir com a massa atômica da tabela), átomo neutro e a receita com o exemplo do carbono-14. O nêutron é desenhado liso, sem sinal, porque não tem carga.
- **Botão `?`** na fase: abre o cartão da receita por cima, sem reiniciar a fase nem zerar os erros.
- Nas fases `step-by-step`, o Bóris lê a introdução da fase e, em seguida, começa o passo a passo.
- No painel do alvo, o A aparece como "Número de massa: A = 14". Nas fases com ajuda (`guidance` diferente de `none`) há um lembrete embaixo: "A = prótons + nêutrons" ou, na notação, "em cima: A (massa) · embaixo: Z (prótons)".
- **Campo `guidance` da fase**, do mais guiado ao mais livre:
  - `step-by-step` (fases 1–2): faixa "PASSO X DE Y", dispenser certo destacado, partícula-fantasma demonstrando o arrasto, Confirmar pulsa no fim. Partículas em excesso geram o passo "toque no −".
  - `show-targets` (fase 3): painel mostra `atual / alvo` com ✓.
  - `formulas` (4–9, 11–13): painel mostra `= Z`, `= A − Z`; o jogador calcula.
  - `none` (demais): só a contagem atual.
- **Missão sempre visível** no topo: "Monte o átomo de Flúor-19" (ou "desta notação").

### Retenção

- **Desafio do dia** (menu): átomo sorteado pela data entre os átomos das fases (todos os jogadores recebem o mesmo), em notação, sem painel e sem ajuda. Conta para o álbum, não para as estrelas de fase.
- **Sequência de dias**: +1 por dia com o desafio feito. **Proteção semanal grátis** (1 por semana, não acumula) cobre um dia perdido. Tudo local, sem ranking nem dados pessoais (LGPD). No futuro, rewarded ad opcional pode dar proteção extra.
- **Visuais do Bóris**: liberados por total de estrelas (limão 12★, violeta 27★, rosa 42★, dourado 60★, de 72). Cosméticos: tocar no Bóris no menu troca o visual. A tela Fases mostra quanto falta para o próximo.
- **Som**: efeitos sintetizados na hora (Web Audio, sem arquivos), atrás da interface `SoundService`; botão de mudo no menu e na fase, salvo no navegador.
- Pendentes da revisão de gamificação: fase "reversa" (o átomo vem montado e o jogador identifica), registro dos tipos de erro para revisão espaçada, combo, analytics anônimo para medir D1/D7.

### Mascote (Bóris)

- Estilo pixel art retrô (8/16 bits, personagem próprio), sobre o tema neon. Cada humor é um quadro gerado em código.

- Fala no balão: a introdução da fase, cada passo do tutorial e a explicação de cada erro.
- Reações: olha para o átomo e inclina a cabeça a cada partícula; pula de alegria quando um passo do tutorial é concluído; fica triste (sobrancelhas e balão vermelho) no erro; comemora com pulos e olhos fechados de felicidade na vitória.
- Ideia futura: coleção de mascotes desbloqueáveis (por estrelas), sem compra obrigatória.

## 2. Revisão de conteúdo (professor-quimica)

- `[OK]` Z = prótons, A = p + n, neutro: e = p. Conceitos do 1º ano do ensino médio.
- `[OK]` Camadas para Z ≤ 20: a distribuição pelo diagrama de Linus Pauling (1s 2s 2p 3s 3p 4s) dá K=2, L=8, M=8, N=2 no máximo. Potássio fica 2-8-8-1 e cálcio 2-8-8-2. O código distribui pela ordem de Pauling, não por "camada cheia".
- `[AJUSTE]` O desenho em órbitas circulares é o modelo de Bohr. A tela deve exibir "Modelo simplificado (Bohr)".
- `[AJUSTE]` Carbono-14: não dizer "data fósseis". O correto é "data restos de seres vivos de até ~50 mil anos".
- `[OK]` Feedback de prótons errados mostra **qual elemento foi formado**. Isso reforça que prótons definem o elemento e ataca o erro comum "nêutrons mudam o elemento".
- `[OK]` Feedback de elétrons errados mostra a carga resultante e prepara o conceito de íon (v0.2).
- **Conexão ENEM**: questões de isótopos, cálculo de nêutrons (A − Z) e leitura da notação ᴬ_Z X aparecem com frequência.

## 3. Fora do MVP

Moedas, dicas, rewarded ads, íons, seleção de fases, desafio diário. Ver roadmap no `CLAUDE.md`.
