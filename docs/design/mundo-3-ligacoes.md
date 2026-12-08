# Design: Mundo 3, Ligações

Abre ao concluir as 16 fases do Mundo 2 (Íons). Mecânica nova, numa cena própria (`BondBuilderScene`): o jogador liga átomos em vez de montar um só.

## 1. Mecânica (especialista-gamificacao)

| Item                 | Definição                                                                                                                                                                                                         |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Verbo**            | Tocar em um átomo e depois em outro (ou arrastar de um ao outro). Iônica: passa um elétron do metal para o ametal. Covalente: cria um traço; repetir soma traços (dupla, tripla). Tocar na ligação tira um traço. |
| **Conceito**         | Elétrons de valência e notação de Lewis. Iônica: metal doa, ametal recebe, cargas somam zero (fórmula). Covalente: ametais compartilham pares; valências H 1, O 2, N 3, C 4; ligações dupla e tripla.             |
| **Vitória**          | Confirmar com todos os octetos (ou o dueto do H) completos. Iônica: todo metal doou tudo e todo ametal recebeu o que faltava. Covalente: nenhum elétron livre e uma molécula só.                                  |
| **Falha**            | Sem game over. Contam 1 erro: jogada que a química não permite (ametal doando, metal recebendo, octeto cheio, átomo sem ligação livre) e Confirmar antes da hora. No tutorial, não contam.                        |
| **Estrelas**         | Mesma regra dos outros mundos (0 erros: 3; até 2: 2; mais: 1).                                                                                                                                                    |
| **Feedback de erro** | O Bóris diz o porquê: "o Cl é ametal: quer ganhar, não doar", "o H já fez 1 ligação, o máximo dele", "o O ainda tem 1 elétron sem par". O átomo culpado treme.                                                    |
| **Recompensa**       | Estrelas, a fórmula com uma curiosidade no resultado e o aviso "Mundo novo liberado" ao fechar o Mundo 2.                                                                                                         |
| **Métricas**         | Erros por fase (espera-se pico no Al₂O₃ e no HCN); abandono por fase (< 20%); uso do "?" nas fases 4, 10 e 13.                                                                                                    |

Os pontinhos seguem Lewis: um elétron por lado e só depois os pares. Na iônica, as vagas do octeto aparecem como anéis vazios e o elétron recebido fica magenta. Na covalente, os elétrons livres viram para o átomo mais próximo que ainda pode ligar; os pares não ligantes ficam em cinza.

## 2. Lições novas (cartões do Bóris)

| Id                 | Conteúdo                                                                            | Abre antes da fase |
| ------------------ | ----------------------------------------------------------------------------------- | ------------------ |
| `valenceElectrons` | Elétrons da última camada fazem as ligações. Lewis: Na com 1 ponto, Cl com 7.       | 1                  |
| `ionicBond`        | Metal doa, ametal recebe; cátion e ânion se atraem (NaCl).                          | 1                  |
| `ionicFormula`     | Soma das cargas é zero: Mg²⁺ + 2 Cl⁻ → MgCl₂.                                       | 4                  |
| `covalentBond`     | Ametais compartilham pares; cada um entra com 1 elétron; o par vira um traço (H–H). | 8                  |
| `covalentValence`  | Ligações = elétrons que faltam para o octeto (dueto no H): H 1, O 2, N 3, C 4.      | 10                 |
| `multipleBond`     | Dupla (=, 2 pares) e tripla (≡, 3 pares): O=O, N≡N.                                 | 13                 |

## 3. Curva (dente de serra)

| #   | Fórmula | Tipo      | Papel                                       |
| --- | ------- | --------- | ------------------------------------------- |
| 1   | NaCl    | iônica    | Tutorial guiado                             |
| 2   | KF      | iônica    | Prática                                     |
| 3   | MgO     | iônica    | 2 elétrons                                  |
| 4   | MgCl₂   | iônica    | Fórmula: 1 metal, 2 ametais                 |
| 5   | Na₂O    | iônica    | O inverso: 2 metais, 1 ametal               |
| 6   | CaF₂    | iônica    | Prática                                     |
| 7   | Al₂O₃   | iônica    | Desafio: 6 elétrons, ninguém pode sobrar    |
| 8   | H₂      | covalente | Tutorial guiado (respiro depois do desafio) |
| 9   | HCl     | covalente | Prática                                     |
| 10  | H₂O     | covalente | Valência do O                               |
| 11  | NH₃     | covalente | Valência do N                               |
| 12  | CH₄     | covalente | Respiro: o carbono e suas 4 ligações        |
| 13  | O₂      | covalente | Ligação dupla                               |
| 14  | N₂      | covalente | Ligação tripla                              |
| 15  | CO₂     | covalente | Duas duplas                                 |
| 16  | HCN     | covalente | Desafio final: simples e tripla             |

## 4. Revisão de conteúdo (professor-quimica)

- [OK] Valências usuais do ensino médio: H 1, C 4, N 3, O 2, F e Cl 1. Metais dos grupos 1, 2 e o Al doam 1, 2 e 3 elétrons.
- [OK] Elétrons de valência pelo grupo (1, 2, 13–18), coerente com a distribuição em camadas do Mundo 1.
- [OK] Compostos iônicos chamados de "composto iônico", não de molécula. A tela mostra uma unidade da fórmula; a curiosidade do NaCl fala do retículo cristalino.
- [OK] Todas as estruturas de Lewis das fases são as dos livros: H–O–H com 2 pares no O, NH₃ com 1 par no N, O=O, N≡N, O=C=O, H–C≡N. O teste de conteúdo monta cada uma com as regras do domínio.
- [AJUSTE] O₂ desenhado com ligação dupla (Lewis). O comportamento magnético do O₂ (elétrons desemparelhados) fica fora do ensino médio e não é afirmado no texto.
- [AJUSTE] A geometria na tela é só ilustrativa (modelo simplificado). A forma em V da água aparece na curiosidade, não na posição dos átomos.
- [OK] Curiosidades verificáveis: MgO funde perto de 2.800 °C; fluorita dá nome à fluorescência; rubi é Al₂O₃ com cromo; ar com 78% de N₂; ângulo da água 104,5°.
- [OK] Erros comuns atacados: ametal "doando" na iônica; H com duas ligações; dupla ligação contada como uma só na valência.
