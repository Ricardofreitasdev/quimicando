# Design: Mundo 2, Íons (nível intermediário)

Abre ao concluir as 24 fases do Mundo 1 (Monte o Átomo). Mesma mecânica de arrastar partículas, mas o alvo agora tem **carga**: o jogador precisa decidir quantos elétrons tirar ou colocar.

## 1. Mecânica (especialista-gamificacao)

| Item                 | Definição                                                                                                                                                               |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Verbo**            | Igual ao Mundo 1 (arrastar, tocar ou segurar). Novo: em algumas fases, responder antes "perde ou ganha elétrons?".                                                      |
| **Conceito**         | Íon = átomo com elétrons a mais ou a menos. Carga = prótons − elétrons. Cátion perde elétrons (+), ânion ganha (−). Regra do octeto. Isoeletrônicos. Notação com carga. |
| **Vitória**          | Prótons, nêutrons e elétrons iguais ao íon pedido (elétrons = Z − carga).                                                                                               |
| **Falha**            | Sem game over. Erro na pergunta ou no Confirmar conta 1 erro (no tutorial, não conta).                                                                                  |
| **Estrelas**         | Mesma regra do Mundo 1. Somam com as do Mundo 1 e liberam mais visuais do Bóris (rubi 85★, prata 105★, de 120).                                                         |
| **Feedback de erro** | Específico para íons: "esse é o átomo neutro, o íon perdeu/ganhou N elétrons"; "sinal trocado: cátion perde, ânion ganha"; ou "confira: elétrons = Z − carga".          |
| **Recompensa**       | Estrelas, visuais do Bóris e a mensagem "Mundo 2 liberado" ao fechar o Mundo 1.                                                                                         |
| **Métricas**         | Taxa de acerto da pergunta "perde ou ganha" (alvo: > 80% a partir da 3ª vez); erros de elétrons por fase; abandono por fase (< 20%).                                    |

## 2. Lições novas (cartões do Bóris)

| Id              | Conteúdo                                                                                           | Abre antes da fase |
| --------------- | -------------------------------------------------------------------------------------------------- | ------------------ |
| `ion`           | Íon: ganhou ou perdeu elétrons; prótons não mudam; carga = prótons − elétrons. Exemplo Li⁺.        | 1                  |
| `cation`        | Cátion perde elétrons, carga +. Metais (Na⁺, Mg²⁺, Al³⁺).                                          | 1                  |
| `anion`         | Ânion ganha elétrons, carga −. Ametais (F⁻, O²⁻, Cl⁻). "Cátion perde, ânion ganha."                | 2                  |
| `octet`         | Regra do octeto: 8 elétrons na última camada (ou 2, só com a camada K). Na (2, 8, 1) → Na⁺ (2, 8). | 3                  |
| `ionRecipe`     | Receita: prótons = Z, nêutrons = A − Z, elétrons = Z − carga. Exemplo O²⁻: 8 − (−2) = 10.          | 4                  |
| `isoelectronic` | Mesmo número de elétrons: N³⁻, O²⁻, F⁻, Ne, Na⁺, Mg²⁺, Al³⁺ (10 elétrons).                         | 12                 |

## 3. Curva (dente de serra)

| #   | Íon    | Apresentação | Ajuda        | Painel | Pergunta | Papel                                   |
| --- | ------ | ------------ | ------------ | ------ | -------- | --------------------------------------- |
| 1   | ⁷Li⁺   | tile         | step-by-step | sim    | não      | Tutorial: cátion                        |
| 2   | ¹⁹F⁻   | tile         | show-targets | sim    | não      | Tutorial: ânion                         |
| 3   | ²³Na⁺  | tile         | show-targets | sim    | não      | Octeto                                  |
| 4   | ¹⁶O²⁻  | tile         | formulas     | sim    | sim      | Receita do íon; carga 2                 |
| 5   | ²⁴Mg²⁺ | tile         | formulas     | sim    | sim      | Prática: metal vira cátion              |
| 6   | ¹H⁺    | tile         | formulas     | sim    | não      | Respiro: H⁺ é só um próton              |
| 7   | ³⁵Cl⁻  | tile         | formulas     | não    | sim      | Prática sem painel                      |
| 8   | ²⁷Al³⁺ | tile         | formulas     | não    | sim      | Carga 3                                 |
| 9   | ¹⁴N³⁻  | tile         | none         | não    | não      | Desafio                                 |
| 10  | ³⁹K⁺   | notation     | formulas     | não    | não      | Introduz a notação com carga            |
| 11  | ³²S²⁻  | notation     | formulas     | não    | sim      | Prática                                 |
| 12  | ⁴⁰Ca²⁺ | notation     | none         | não    | não      | Isoeletrônicos (18 elétrons, como Ar)   |
| 13  | ⁷Li⁺   | notation     | none         | não    | não      | Respiro: o íon das baterias             |
| 14  | ³¹P³⁻  | notation     | none         | não    | não      | Desafio                                 |
| 15  | ³⁷Cl⁻  | notation     | none         | não    | não      | Desafio: isótopo e íon                  |
| 16  | ³⁴S²⁻  | notation     | none         | não    | não      | Desafio final (isótopo raro do enxofre) |

## 4. Revisão de conteúdo (professor-quimica)

- [OK] Íons escolhidos são os usuais do ensino médio para Z ≤ 20. Be²⁺ ficou de fora: o berílio forma ligações com forte caráter covalente, e o exemplo confunde mais do que ajuda.
- [OK] Todos os íons da lista ficam com configuração de gás nobre: Li⁺ (2, como He); N³⁻, O²⁻, F⁻, Na⁺, Mg²⁺, Al³⁺ (2, 8, como Ne); P³⁻, S²⁻, Cl⁻, K⁺, Ca²⁺ (2, 8, 8, como Ar).
- [OK] H⁺ tem 0 elétrons. "Estrela dos ácidos" é uma simplificação aceitável (na água, forma H₃O⁺); o texto não afirma o contrário.
- [OK] Isótopos estáveis: Li-7, F-19, Na-23, O-16, Mg-24, H-1, Cl-35, Al-27, N-14, K-39, S-32, Ca-40, P-31, Cl-37, S-34 (cerca de 4% do enxofre natural).
- [AJUSTE] Regra do octeto ensinada como regra prática de estabilidade, com a exceção do dueto (camada K). Exceções (expansão do octeto, metais de transição) ficam fora: não aparecem até Z = 20 nos íons usados.
- [OK] Erro comum atacado: "cátion ganha elétrons". A pergunta "perde ou ganha" e o feedback de sinal trocado cobrem esse erro.
