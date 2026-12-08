# Design: Mundo 4, Química do Carbono

Abre ao concluir as 16 fases do Mundo 3 (Ligações). Cena própria (`CarbonChainScene`) com duas tarefas que se alternam: montar a cadeia pelo nome (build) e dar nome à cadeia (name).

## 1. Mecânica (especialista-gamificacao)

| Item                 | Definição                                                                                                                                                                                            |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Verbo (build)**    | Tocar no "+" liga um carbono novo por ligação simples. Tocar na ligação gira simples → dupla → tripla → simples. Tocar num C da ponta tira o carbono. Os H aparecem sozinhos (CH₃, CH₂, CH, C).      |
| **Verbo (name)**     | Escolher peças: prefixo (met a hex), posição da insaturação (só a partir de 4 carbonos) e infixo (an, en, in). O nome aparece montado ao vivo: but-2-eno.                                            |
| **Conceito**         | Tetravalência, hidrocarboneto, fórmula condensada e molecular, alcano/alceno/alcino, nomenclatura IUPAC (prefixo + infixo + o), menor número para a insaturação, cadeia normal e ramificada (metil). |
| **Vitória**          | Build: a cadeia montada é a mesma substância do nome, em qualquer desenho (comparação pela forma da árvore, não pela posição na grade). Name: as três peças certas.                                  |
| **Falha**            | Sem game over. Conta 1 erro só o Confirmar errado. A tetravalência nunca é quebrada: a ligação volta a simples e o Bóris explica, sem erro. Nome incompleto também não conta.                        |
| **Estrelas**         | Mesma regra dos outros mundos (0 erros: 3; até 2: 2; mais: 1).                                                                                                                                       |
| **Feedback de erro** | Do mais visível ao mais sutil: número de carbonos (prefixo), tipo de ligação (infixo), galho, lugar. No nome: prefixo, infixo e posição, cada um com a regra.                                        |
| **Feedback ao vivo** | Painel "você montou" com a fórmula molecular (C₄H₈) e a classe (alcano, alceno, alcino).                                                                                                             |
| **Recompensa**       | Estrelas, fórmula e curiosidade no resultado. Dois visuais novos do Bóris (esmeralda 140 ★, diamante 185 ★), porque o total de estrelas foi a 216.                                                   |
| **Métricas**         | Erros por fase (espera-se pico nas 11 e 15, de posição); abandono < 20%; uso do "?" nas fases name.                                                                                                  |

## 2. Lições novas (cartões do Bóris)

| Id                     | Conteúdo                                                                             | Abre antes da fase |
| ---------------------- | ------------------------------------------------------------------------------------ | ------------------ |
| `carbonTetravalence`   | 4 elétrons de valência, 4 ligações; o H completa o que sobra (CH₄).                  | 1                  |
| `hydrocarbon`          | Só C e H; fórmula condensada (CH₃ na ponta, CH₂ no meio); alcano = só simples.       | 1                  |
| `nomenclature`         | Prefixo (met 1 … hex 6) + infixo (an, en, in) + o.                                   | 4                  |
| `alkene`               | Dupla → en; cada traço a mais tira um H de cada carbono (C₂H₄).                      | 6                  |
| `alkyne`               | Tripla → in (C₂H₂).                                                                  | 8                  |
| `unsaturationPosition` | Número do carbono onde começa a dupla; numerar pela ponta mais perto (menor número). | 10                 |
| `branchedChain`        | Cadeia normal x ramificada; galho de 1 carbono = metil.                              | 13                 |

## 3. Curva (dente de serra)

| #   | Nome         | Tarefa | Papel                                        |
| --- | ------------ | ------ | -------------------------------------------- |
| 1   | etano        | build  | Tutorial guiado                              |
| 2   | propano      | build  | Prática                                      |
| 3   | butano       | build  | Prática                                      |
| 4   | pentano      | name   | Tarefa nova: dar nome                        |
| 5   | hexano       | name   | Prática                                      |
| 6   | eteno        | build  | Ligação dupla (en)                           |
| 7   | propeno      | name   | Prática do infixo                            |
| 8   | etino        | build  | Ligação tripla (in)                          |
| 9   | metano       | name   | Respiro                                      |
| 10  | but-1-eno    | build  | Posição da dupla                             |
| 11  | but-2-eno    | name   | Escolher o número                            |
| 12  | pent-2-ino   | build  | Posição com tripla                           |
| 13  | metilpropano | build  | Cadeia ramificada                            |
| 14  | metilbutano  | build  | Prática de galho                             |
| 15  | hex-1-eno    | name   | Desafio: dupla desenhada na ponta da direita |
| 16  | metilpropeno | build  | Desafio final: galho e dupla juntos          |

## 4. Revisão de conteúdo (professor-quimica)

- [OK] Tetravalência sempre respeitada pelo domínio; H implícito = 4 − soma das ordens das ligações. A dupla conta 2 na valência (erro comum atacado).
- [OK] Nomes IUPAC gerados pela regra e conferidos pelo teste de conteúdo: prefixo + localizador + infixo + o, menor localizador para a insaturação (but-1-eno, nunca but-3-eno).
- [OK] Localizador omitido onde não há ambiguidade: eteno, propeno, etino; metilpropano, metilbutano e metilpropeno (o galho só cabe num lugar), como na maioria dos livros.
- [AJUSTE] But-2-eno e hex-2-eno têm isômeros cis/trans; o nome sem cis/trans descreve a constituição, nível adequado aqui. A curiosidade do but-2-eno apresenta a isomeria geométrica como gancho, sem cobrar.
- [AJUSTE] A grade é só para montar: os ângulos reais (tetraédrico 109,5°, trigonal 120°, linear 180°) não aparecem no desenho. A geometria linear da tripla está na curiosidade do pent-2-ino.
- [OK] Curiosidades verificáveis: GLP = propano + butano; eteno amadurece frutas; acetileno no maçarico acima de 3.000 °C; hexano na extração de óleo de soja; isobutano em geladeiras; isopentano na gasolina; isobutileno na borracha butílica.
- [FUTURO] Classificação de cadeias (aberta/fechada, homogênea/heterogênea), dienos, ciclos e funções orgânicas ficam para os próximos mundos.
