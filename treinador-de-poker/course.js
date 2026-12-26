/* Currículo do treinador de poker. Gerado; textos em pt-BR. body = texto puro, parágrafos separados por linha em branco. quiz.answer = índice começando em 0. */
(function(g){
var POKER_COURSE = {
 "modules": [
  {
   "id": "fundamentos",
   "title": "Fundamentos do jogo",
   "level": "iniciante",
   "lessons": [
    {
     "id": "regras",
     "title": "Regras, ruas e força das mãos",
     "body": "No-Limit Hold'em é jogado com duas cartas fechadas para cada jogador e até cinco cartas comunitárias. Você forma a melhor mão de cinco cartas usando quaisquer das sete disponíveis. Antes das cartas, o small blind (SB) e o big blind (BB) colocam apostas obrigatórias; são elas que dão motivo para alguém disputar o pote.\n\nA mão tem quatro rodadas de decisão: pré-flop (só as cartas fechadas), flop (três cartas comunitárias), turn (a quarta) e river (a quinta). Em cada rodada você pode dar check se ninguém apostou, ou pagar (call), aumentar (raise) ou desistir (fold) se houver aposta. \"No-Limit\" quer dizer que qualquer aposta pode chegar a todas as suas fichas.\n\nDa mais fraca para a mais forte: carta alta, par, dois pares, trinca, sequência, flush, full house, quadra e straight flush. Os naipes não desempatam. Quando dois jogadores têm a mesma categoria, comparam-se as cartas dela e depois os kickers, sempre dentro das cinco melhores cartas. Se as cinco forem iguais, o pote é dividido.\n\nExistem duas formas de ganhar: mostrar a melhor mão ou fazer todos desistirem. Quase toda a estratégia deste curso é a combinação dessas duas fontes de lucro.",
     "keyPoints": [
      "A mão final tem sempre cinco cartas, escolhidas entre sete",
      "Flush vence sequência; full house vence flush",
      "Naipe não desempata",
      "Você ganha no showdown ou quando todos desistem"
     ],
     "example": "Você tem A♠ K♦, o adversário tem A♥ Q♣ e a mesa termina A♦ 9♣ 7♠ 5♥ 2♣. Ambos têm par de ases, mas sua melhor mão é A-A-K-9-7 contra A-A-Q-9-7: o kicker K decide. Se a mesa fosse A♦ K♣ K♠ Q♥ Q♠, você teria K-K-K-A-A (full house) contra Q-Q-Q-A-A e também venceria.",
     "commonMistake": "Achar que está ganhando porque suas cartas fechadas são melhores, sem verificar se a mesa já joga sozinha ou se o kicker realmente entra nas cinco cartas.",
     "quiz": [
      {
       "q": "Mesa: K♠ K♥ 8♦ 8♣ A♦. Você tem 5♣ 5♠ e o rival tem 7♠ 6♠. Quem ganha?",
       "options": [
        "Você, porque tem um par na mão",
        "O rival, pelo naipe",
        "Você, com três pares",
        "Empate: os dois jogam K-K-8-8-A"
       ],
       "answer": 3,
       "why": "Só cinco cartas contam. K-K-8-8-A é a melhor mão para ambos: seu par de 5 é menor que os dois pares da mesa. Com QQ você ganharia, pois faria K-K-Q-Q-A."
      },
      {
       "q": "Qual destas mãos vence um flush?",
       "options": [
        "Sequência",
        "Trinca",
        "Full house",
        "Dois pares"
       ],
       "answer": 2,
       "why": "Acima do flush estão full house, quadra e straight flush."
      }
     ],
     "sources": [
      "Conhecimento geral das regras do jogo"
     ]
    },
    {
     "id": "posicao",
     "title": "Posição: por que agir por último vale dinheiro",
     "body": "Em uma mesa de seis jogadores as posições são UTG, HJ (ou MP), CO, BTN, SB e BB. Do flop em diante, quem age por último é o botão (BTN), ou o jogador mais próximo dele à direita que ainda esteja na mão. SB e BB falam por último antes do flop, mas falam primeiro em todas as rodadas seguintes.\n\nAgir por último traz três vantagens. Primeiro, informação: você decide depois de ver se o rival apostou ou deu check. Segundo, controle do tamanho do pote: você pode dar check e ver a próxima carta de graça, enquanto quem está fora de posição nunca tem essa garantia. Terceiro, realização de equity: mãos médias chegam mais vezes ao showdown quando estão em posição.\n\nIsso muda quais mãos são jogáveis. Com poucos jogadores para agir depois de você, há menos chance de alguém ter mão forte e mais chance de você jogar em posição. Por isso abrimos poucas mãos em UTG e muitas no botão.\n\nUma consequência para seus resultados: praticamente todo jogador perde dinheiro nos blinds, inclusive os vencedores, porque ali se paga aposta obrigatória e se joga fora de posição. O objetivo nos blinds é perder menos do que perderia desistindo sempre.",
     "keyPoints": [
      "O botão age por último em todas as rodadas pós-flop",
      "Posição dá informação, controle do pote e showdown mais barato",
      "Quanto mais perto do botão, mais mãos você pode abrir",
      "Nos blinds, a meta é reduzir a perda"
     ],
     "example": "Você tem K♣ J♣ e o flop é J♦ 7♠ 3♥. No botão, o rival dá check: você aposta por valor e, se ele pagar, pode dar check no turn para limitar o pote. No BB, contra o botão, você dá check sem saber se ele vai apostar ou ver o turn de graça. As cartas são iguais, mas a segunda situação rende menos.",
     "commonMistake": "Jogar as mesmas mãos em todas as posições (\"é K-J, sempre jogo\"), em vez de tratar a posição como parte da força da mão.",
     "quiz": [
      {
       "q": "Pós-flop, em um pote entre SB e BTN, quem age primeiro?",
       "options": [
        "BTN",
        "SB",
        "Quem aumentou pré-flop",
        "Quem tem mais fichas"
       ],
       "answer": 1,
       "why": "Depois do flop a ação começa pelo primeiro jogador ativo à esquerda do botão."
      },
      {
       "q": "Por que a faixa de abertura do botão é maior que a de UTG?",
       "options": [
        "O botão paga menos rake",
        "Há menos jogadores para agir e você terá posição pós-flop",
        "O botão recebe cartas melhores",
        "UTG não pode aumentar"
       ],
       "answer": 1,
       "why": "Só os dois blinds ainda falam, e ambos jogarão fora de posição contra você."
      }
     ],
     "sources": [
      "Conceito tratado em praticamente toda a literatura moderna, como Modern Poker Theory (Michael Acevedo)"
     ]
    },
    {
     "id": "tamanhos",
     "title": "Stacks, big blinds e tamanho das apostas",
     "body": "Raciocine em big blinds (bb), não em dinheiro. Um stack de R$ 50 em um jogo de blinds R$ 0,25/R$ 0,50 tem 100 bb e pede as mesmas decisões que um stack de R$ 200 em R$ 1/R$ 2. O que limita o quanto você pode ganhar ou perder é o stack efetivo: o menor entre o seu e o do adversário.\n\nApostas pós-flop são pensadas como fração do pote. Meia aposta de pote (50%) em um pote de 12 bb são 6 bb. Essa fração define o preço que o adversário recebe, e não o valor absoluto.\n\nPré-flop on-line, aberturas costumam ficar entre 2 bb e 3 bb. Se houver jogadores que entraram só de call (limp), some aproximadamente 1 bb por limper. Um 3-bet costuma ter cerca de três vezes a abertura quando você está em posição e cerca de quatro vezes quando está fora, porque lá você quer cobrar mais caro pela desvantagem.\n\nO pote cresce de forma geométrica. Apostar 50% do pote no flop, no turn e no river, sempre com um call, multiplica o pote por 8. Por isso o plano para o river começa no flop: pequenas diferenças de tamanho cedo viram diferenças grandes no fim.",
     "keyPoints": [
      "Conte em big blinds",
      "Stack efetivo é o menor dos stacks envolvidos",
      "Aposta é fração do pote",
      "Três apostas de meio pote pagas multiplicam o pote por 8"
     ],
     "example": "Pote de 6 bb no flop. Aposta de 3 bb e call: pote 12. Aposta de 6 bb e call: pote 24. Aposta de 12 bb e call: pote 48. Você investiu 21 bb após o flop. Com apostas de pote inteiro seriam 6, 18 e 54 bb, e o pote final chegaria a 162 bb.",
     "commonMistake": "Escolher o tamanho pela força da mão (grande com mão boa, pequeno com blefe). Adversários atentos leem isso rapidamente.",
     "quiz": [
      {
       "q": "Pote de 10 bb. Três apostas de 50% do pote, todas pagas. Qual o pote final?",
       "options": [
        "80 bb",
        "25 bb",
        "40 bb",
        "160 bb"
       ],
       "answer": 0,
       "why": "Cada aposta de meio pote paga dobra o pote: 10 → 20 → 40 → 80."
      },
      {
       "q": "Você tem 140 bb e o rival tem 60 bb. Qual o stack efetivo?",
       "options": [
        "140 bb",
        "100 bb",
        "200 bb",
        "60 bb"
       ],
       "answer": 3,
       "why": "Você não pode ganhar nem perder mais que 60 bb contra esse adversário."
      }
     ],
     "sources": [
      "Prática corrente em jogos on-line"
     ]
    }
   ]
  },
  {
   "id": "matematica",
   "title": "Matemática essencial",
   "level": "iniciante",
   "lessons": [
    {
     "id": "pot-odds",
     "title": "Pot odds: o preço do call",
     "body": "Pot odds comparam o que você precisa pagar com o que pode ganhar. A equity mínima para um call que encerra a ação é:\n\nequity necessária = valor do call ÷ (pote depois do seu call)\n\nO \"pote depois do seu call\" inclui o que já estava lá, a aposta do rival e o seu call. Se o pote é 100 e o rival aposta 50, você paga 50 para disputar 200: precisa de 25%.\n\nDecore poucos números: contra 1/3 de pote você precisa de 20%; meio pote, 25%; 2/3, cerca de 28,5%; 3/4, 30%; pote, 33,3%; duas vezes o pote, 40%. Eles cobrem quase todas as decisões.\n\nA conta é exata quando não há mais apostas: no river ou contra all-in. No flop e no turn ela é só o ponto de partida. Você pode ter de pagar novas apostas (o que piora sua situação) ou ganhar mais quando acertar (o que melhora). As lições de equity e de implied odds tratam desses ajustes.\n\nO raciocínio completo é sempre: preço que recebo, equity estimada contra a faixa do rival, e o que acontece nas próximas rodadas.",
     "keyPoints": [
      "Equity necessária = call ÷ pote final",
      "Meio pote pede 25%; pote inteiro pede 33,3%",
      "A conta é exata no river e em all-ins",
      "Antes do river, ajuste por apostas futuras"
     ],
     "example": "River, pote de 40 bb, o rival aposta 30 bb. Você paga 30 para disputar 100: precisa ganhar 30% das vezes. Se acha que ele blefa em 4 de cada 10 apostas e você só vence blefes, tem 40%. O call rende 0,40 × 70 − 0,60 × 30 = +10 bb em média.",
     "commonMistake": "Dividir o call pelo pote antes do call (30 ÷ 70 = 43%) e desistir de calls lucrativos.",
     "quiz": [
      {
       "q": "Pote de 80, o rival aposta 40. Qual equity mínima para pagar no river?",
       "options": [
        "33%",
        "50%",
        "25%",
        "20%"
       ],
       "answer": 2,
       "why": "40 ÷ (80 + 40 + 40) = 25%."
      },
      {
       "q": "Pote de 100, aposta de 100. Qual a equity mínima?",
       "options": [
        "50%",
        "25%",
        "33,3%",
        "40%"
       ],
       "answer": 2,
       "why": "100 ÷ 300 = 33,3%."
      },
      {
       "q": "Pote de 50, aposta de 100 (2x o pote). Equity mínima?",
       "options": [
        "50%",
        "40%",
        "33,3%",
        "66,7%"
       ],
       "answer": 1,
       "why": "100 ÷ 250 = 40%."
      }
     ],
     "sources": [
      "Leitura indicada: David Sklansky, The Theory of Poker"
     ]
    },
    {
     "id": "equity",
     "title": "Outs e equity",
     "body": "Equity é a fatia do pote que lhe pertence em média se todas as cartas fossem abertas sem mais apostas. Outs são as cartas que transformam sua mão na provável melhor.\n\nContagens usuais: flush draw, 9 outs; sequência aberta nas duas pontas, 8; sequência com um buraco (gutshot), 4; duas cartas altas acima da mesa, 6; par buscando trinca, 2; flush draw com sequência aberta, 15.\n\nA regra prática é multiplicar os outs por 2 para uma carta e por 4 para duas cartas. Ela funciona bem até uns 9 outs; acima disso, a versão \"por 4\" superestima. Com 9 outs, o valor exato é 19,1% do flop para o turn e 35,0% até o river. Com 15 outs, a regra diz 60%, mas o exato é 54,1%.\n\nSó use a conta de duas cartas quando realmente for ver as duas sem pagar mais nada, como em um all-in no flop. Se o rival apostar de novo no turn, sua conta no flop é a de uma carta mais as implied odds.\n\nNem todo out é limpo. Uma carta que completa seu flush pode dar full house ao rival; um par com kicker fraco pode continuar perdendo. Desconte outs duvidosos. E lembre-se de que a comparação correta é contra a faixa de mãos do rival, não contra uma única mão imaginada.",
     "keyPoints": [
      "Regra do 2 e do 4: rápida, aproximada",
      "Flush draw: 19,1% em uma carta, 35,0% em duas",
      "Sequência aberta: 17,0% e 31,5%",
      "Desconte outs que podem dar mão melhor ao rival"
     ],
     "example": "Você tem A♥ 5♥ em K♥ 8♥ 2♣ contra K♠ Q♦. São 9 copas mais 3 ases: 12 outs, embora algumas combinações se percam quando o rival melhora. A enumeração exata dá 45,9% para você. Se o turn for 3♦, as chances caem para 34,1%: agora são 15 outs entre 44 cartas desconhecidas, porque os três quatros que não são de copas completam a sequência A-2-3-4-5.",
     "commonMistake": "Usar a regra do 4 no flop e depois desistir no turn: você pagou pelo preço de duas cartas e viu só uma.",
     "quiz": [
      {
       "q": "Com 9 outs no flop, qual a chance aproximada de acertar na próxima carta?",
       "options": [
        "19%",
        "35%",
        "9%",
        "27%"
       ],
       "answer": 0,
       "why": "9 ÷ 47 = 19,1%."
      },
      {
       "q": "Quantos outs tem uma sequência aberta nas duas pontas, sem outras possibilidades?",
       "options": [
        "4",
        "9",
        "6",
        "8"
       ],
       "answer": 3,
       "why": "Quatro cartas de cada um dos dois valores."
      },
      {
       "q": "All-in no flop com 8 outs limpos. Qual a chance de acertar até o river?",
       "options": [
        "17,0%",
        "24,0%",
        "40,0%",
        "31,5%"
       ],
       "answer": 3,
       "why": "1 − (39/47 × 38/46) = 31,5%."
      }
     ],
     "sources": [
      "Percentuais calculados por enumeração para este curso"
     ]
    },
    {
     "id": "implied",
     "title": "Implied odds e implied odds reversas",
     "body": "Quando o preço imediato não basta, o call ainda pode ser correto se você espera ganhar mais nas rodadas seguintes ao acertar. Isso são implied odds. Para estimar, pergunte: quanto preciso ganhar a mais, em média, cada vez que acerto?\n\nConta: ganho extra necessário = call × (chance de errar ÷ chance de acertar) − pote já existente (com a aposta do rival).\n\nAs implied odds são boas quando o stack efetivo é profundo, sua mão fica disfarçada, a do rival é forte o bastante para pagar e você está em posição. São ruins quando os stacks são curtos ou quando a carta que ajuda você assusta todos.\n\nO exemplo clássico é pagar pré-flop com um par pequeno buscando trinca. Você flopa trinca ou melhor em 11,8% das vezes, cerca de 1 em 8,5. Como nem sempre receberá o stack inteiro, uma referência prudente é exigir stack efetivo de pelo menos 15 a 20 vezes o valor do call, e mais ainda se o rival abre muitas mãos fracas.\n\nAs reversas são o contrário: você acerta e ainda assim perde um pote grande. Flush baixo, sequência na ponta de baixo e top pair com kicker fraco sofrem disso. Com essas mãos, prefira potes pequenos.",
     "keyPoints": [
      "Implied odds dependem de stack profundo e de o rival pagar",
      "Par na mão flopa trinca ou melhor em 11,8%",
      "Referência para buscar trinca: stack de 15 a 20 vezes o call",
      "Mãos dominadas têm implied odds reversas"
     ],
     "example": "Turn, pote de 20 bb, o rival aposta 10 bb. Você tem flush draw com 9 outs (19,6%). Preço: 10 ÷ 40 = 25%, insuficiente. Você erra 37 vezes para cada 9 acertos: 10 × 37/9 = 41,1 bb. Já há 30 bb no pote, então precisa ganhar em média mais 11,1 bb no river quando acertar. Com 60 bb atrás e rival pagador, é razoável; com 5 bb atrás, não.",
     "commonMistake": "Justificar qualquer call com \"implied odds\" sem estimar quanto falta ganhar nem se o rival tem fichas e motivo para pagar.",
     "quiz": [
      {
       "q": "Pote de 30 já com a aposta de 10 do rival. Você paga 10 com 9 outs no turn. Quanto precisa ganhar a mais, em média, ao acertar?",
       "options": [
        "Nada",
        "Cerca de 41",
        "Cerca de 11",
        "Cerca de 25"
       ],
       "answer": 2,
       "why": "10 × 37/9 = 41,1, menos os 30 do pote = 11,1."
      },
      {
       "q": "Com um par na mão, qual a frequência de flopar trinca ou melhor?",
       "options": [
        "Cerca de 5%",
        "Cerca de 12%",
        "Cerca de 20%",
        "Cerca de 33%"
       ],
       "answer": 1,
       "why": "1 − C(48,3)/C(50,3) = 11,8%."
      },
      {
       "q": "Qual mão sofre mais com implied odds reversas em potes grandes?",
       "options": [
        "Flush baixo com quatro cartas do naipe na mesa",
        "Trinca escondida em mesa seca",
        "Nut flush",
        "Full house máximo"
       ],
       "answer": 0,
       "why": "Quando o pote cresce, quem continua costuma ter um flush maior."
      }
     ],
     "sources": [
      "Leitura indicada: Sklansky e Miller, No Limit Hold'em: Theory and Practice"
     ]
    },
    {
     "id": "ev",
     "title": "Valor esperado e fold equity",
     "body": "Valor esperado (EV) é a média de resultado de uma decisão se ela pudesse ser repetida muitas vezes: some cada resultado multiplicado por sua probabilidade. Fold tem EV zero a partir do momento da decisão; o que já está no pote não é mais seu.\n\nPara uma aposta que pode fazer o rival desistir:\n\nEV = P(fold) × pote + P(call) × [equity × (pote + call) − (1 − equity) × aposta]\n\nA primeira parcela é a fold equity. Ela explica por que um draw forte frequentemente prefere apostar a pagar: ganha de duas maneiras.\n\nO blefe puro (equity zero) empata quando o rival desiste em aposta ÷ (pote + aposta). Meio pote precisa funcionar 33,3% das vezes; pote inteiro, 50%. Qualquer equity que você tenha reduz essa exigência.\n\nAvalie decisões pelo EV, não pelo resultado. Um call com 40% de chance e preço de 30% está correto mesmo perdendo a maioria das vezes. Separar decisão de resultado é também a base do controle emocional.",
     "keyPoints": [
      "EV é a média ponderada dos resultados",
      "Fold vale zero a partir de agora",
      "Blefe puro empata em aposta ÷ (pote + aposta)",
      "Fold equity se soma à equity do draw"
     ],
     "example": "Pote de 20 bb. Você vai all-in de 20 bb com draw de 35% quando pago. O rival desiste 40% das vezes. EV = 0,40 × 20 + 0,60 × [0,35 × 40 − 0,65 × 20] = 8 + 0,60 × (14 − 13) = +8,6 bb. Sem fold equity, a mesma jogada renderia apenas +1 bb.",
     "commonMistake": "Julgar a jogada pelo river que saiu e mudar uma estratégia lucrativa por causa de uma perda.",
     "quiz": [
      {
       "q": "Você blefa 50 em um pote de 100, sem equity. Com que frequência o rival precisa desistir para empatar?",
       "options": [
        "33,3%",
        "50%",
        "25%",
        "66,7%"
       ],
       "answer": 0,
       "why": "50 ÷ 150 = 33,3%."
      },
      {
       "q": "Pote 20, all-in de 20, rival desiste 50% e você tem 30% quando pago. EV aproximado?",
       "options": [
        "−1 bb",
        "+10 bb",
        "+4 bb",
        "+9 bb"
       ],
       "answer": 3,
       "why": "0,5 × 20 + 0,5 × (0,3 × 40 − 0,7 × 20) = 10 + 0,5 × (−2) = +9."
      },
      {
       "q": "Você fez um call de EV positivo e perdeu. O que a revisão deve concluir?",
       "options": [
        "A decisão foi ruim",
        "Deve pagar menos no futuro",
        "A decisão foi boa; o resultado foi variância",
        "O site é injusto"
       ],
       "answer": 2,
       "why": "EV avalia a decisão com a informação disponível, não uma ocorrência isolada."
      }
     ],
     "sources": [
      "Leitura indicada: Chen e Ankenman, The Mathematics of Poker"
     ]
    },
    {
     "id": "combos",
     "title": "Combinações e blockers",
     "body": "Contar combinações transforma \"ele pode ter isso\" em probabilidade. Cada par tem 6 combinações; cada mão não pareada tem 16, sendo 4 do mesmo naipe e 12 de naipes diferentes. O total é 1.326.\n\nAs cartas que você vê reduzem as combinações possíveis. Se há um K na mesa, KK cai de 6 para 3. Se você tem um A, AA cai de 6 para 3 e AK cai de 16 para 12. Essas cartas são blockers.\n\nNo river, some as combinações de valor e de blefe na faixa do rival. Se ele aposta com 12 combinações que vencem você e 8 que perdem, você tem 40% de chance. Compare com as pot odds e a decisão está feita.\n\nBlockers também ajudam a escolher blefes. O melhor candidato bloqueia as mãos com que o rival pagaria e não bloqueia as que ele abandonaria. Ter o ás do naipe quando há três cartas desse naipe na mesa impede que o rival tenha o nut flush. Para pagar um blefe, vale o inverso: prefira não segurar as cartas dos blefes prováveis dele.\n\nO efeito é real, mas pequeno. Blocker desempata decisões próximas; não justifica blefar contra quem nunca desiste.",
     "keyPoints": [
      "Par: 6 combinações; não pareada: 16 (4 + 12)",
      "Uma carta visível reduz o par correspondente de 6 para 3",
      "Compare combinações de valor e de blefe com as pot odds",
      "Blocker é critério de desempate"
     ],
     "example": "Mesa K♠ 9♦ 4♣ 7♥ 2♠, você tem A♣ K♥. O rival aumenta seu bet no river. KK: restam 2 reis, 1 combinação. 99, 77, 44 e 22: 3 cada, 12. Total de 13 trincas. K9 do mesmo naipe: só ♣ e ♦ têm rei disponível, mas o 9♦ está na mesa, então sobra apenas K♣ 9♣. Contra um jogador que só aumenta por valor, o fold é claro mesmo com top pair e kicker máximo.",
     "commonMistake": "Usar blocker como desculpa para blefar contra jogador que paga demais.",
     "quiz": [
      {
       "q": "Você tem A♠ Q♠. Quantas combinações de AA o rival pode ter?",
       "options": [
        "6",
        "3",
        "1",
        "4"
       ],
       "answer": 1,
       "why": "Restam três ases: C(3,2) = 3."
      },
      {
       "q": "Você tem A♦ 5♦. Quantas combinações de AK restam?",
       "options": [
        "16",
        "12",
        "9",
        "8"
       ],
       "answer": 1,
       "why": "3 ases × 4 reis = 12."
      },
      {
       "q": "O rival tem 15 combinações de valor e 5 de blefe. Ele aposta meio pote e você só vence blefes. Pagar?",
       "options": [
        "É indiferente: 25% contra 25% necessários",
        "Sim, com folga",
        "Não, falta muito",
        "Só em posição"
       ],
       "answer": 0,
       "why": "5 ÷ 20 = 25%, igual ao preço de meio pote."
      }
     ],
     "sources": [
      "Blockers são um dos temas centrais do estudo moderno com solvers"
     ]
    }
   ]
  },
  {
   "id": "pre-flop",
   "title": "Pré-flop",
   "level": "iniciante",
   "lessons": [
    {
     "id": "ranges-abertura",
     "title": "Faixas de abertura por posição",
     "body": "Uma faixa (range) é o conjunto de mãos que você joga de determinada forma. Quando todos desistem até você, o padrão on-line é entrar aumentando ou não entrar. O aumento pode ganhar os blinds na hora, dá a você a iniciativa e evita potes baratos com muitos adversários.\n\nFaixas calculadas para seis jogadores com 100 bb e taxa de 5%, abrindo para 2,5 bb. São as mãos que a solução abre. Ficaram de fora algumas em que abrir ou desistir dá quase no mesmo. As porcentagens exatas e as respostas a cada aumento estão em Treinos.\n\nUTG (cerca de 17%): 55+, A6s+, K9s+, Q9s+, J9s+, T9s, 98s, 87s, 76s, ATo+, KQo.\nHJ (cerca de 22%): 44+, A6s+, K8s+, Q8s+, J8s+, T8s+, 98s, 87s, 76s, 65s, 53s, 43s, ATo+, KJo+.\nCO (cerca de 28%): 44+, A4s+, K6s+, K3s, Q8s+, J8s+, T7s+, 97s+, 87s, 76s, A9o+, A4o, KTo+, QJo, JTo.\nBTN (cerca de 43%): 22+, A2s+, K2s+, Q2s+, J4s+, T6s+, 96s+, 85s+, 75s+, 64s+, 53s+, 43s, A6o+, K8o+, Q9o+, J9o+, T9o.\n\nLeia \"+\" como \"e melhores do mesmo tipo\": ATo+ significa AT, AJ, AQ e AK de naipes diferentes; \"s\" é do mesmo naipe e \"o\" é de naipes diferentes.\n\nMãos do mesmo naipe rendem mais do que parecem porque formam flushes e draws que permitem continuar com lucro. Ases baixos do mesmo naipe também bloqueiam mãos fortes e fazem o nut flush. Já mãos como A7o ou K9o parecem boas, mas com frequência fazem um par dominado.\n\nRake alto, comum em limites baixos, e jogadores agressivos atrás de você pedem faixas mais apertadas. Blinds que desistem demais permitem abrir mais no CO e no BTN.",
     "keyPoints": [
      "Primeiro a entrar: aumente ou desista",
      "A faixa cresce conforme você se aproxima do botão",
      "Mesmo naipe vale bem mais que naipes diferentes",
      "Rake alto aperta as faixas"
     ],
     "example": "Você recebe K♦ J♠. Em UTG, está fora da faixa: desista. No HJ, a mão entra. No BTN, é abertura fácil. A mão é a mesma; mudou o número de jogadores que podem ter algo melhor e quem terá posição.",
     "commonMistake": "Entrar de limp com mãos medianas \"para ver o flop barato\": você abre mão da chance de ganhar os blinds e joga potes com muitos rivais e pouca informação.",
     "quiz": [
      {
       "q": "Todos desistem até você no CO com A9 de naipes diferentes. Pelas faixas da lição, o que fazer?",
       "options": [
        "Limp",
        "Desistir",
        "All-in com 100 bb",
        "Aumentar"
       ],
       "answer": 3,
       "why": "A9o+ faz parte da faixa de CO."
      },
      {
       "q": "Por que 98 do mesmo naipe costuma valer mais que A7 de naipes diferentes no HJ?",
       "options": [
        "Tem mais equity contra mão aleatória",
        "Tem mais combinações",
        "Forma mãos fortes e draws, e é menos dominado",
        "Sempre vence ases"
       ],
       "answer": 2,
       "why": "A7o vence mais mãos aleatórias, mas contra faixas fortes costuma fazer um par dominado."
      }
     ],
     "sources": [
      "Faixas criadas para este curso; percentuais calculados por contagem de combinações"
     ]
    },
    {
     "id": "3bet",
     "title": "3-bet: por valor, por pressão e como responder",
     "body": "3-bet é aumentar novamente após uma abertura (o blind conta como a primeira aposta). Ela serve para construir o pote com mãos fortes, ganhar na hora quando o rival desiste e evitar que os jogadores de trás entrem barato.\n\nHá duas construções. A polarizada reúne mãos muito fortes e algumas mãos boas demais para desistir, mas não para pagar, como A5 do mesmo naipe. A linear usa simplesmente as melhores mãos em sequência. Use a linear quando o rival paga muito, e quando está no SB, onde o call é pouco atraente. Use a polarizada quando o rival desiste bastante e o call é uma boa alternativa para as mãos médias, como no botão ou no BB.\n\nTamanho: cerca de 3 vezes a abertura em posição e de 4 vezes fora. Contra abertura de 2,5 bb, algo como 7,5 bb ou 10 bb.\n\nQuando você recebe a 3-bet, divida sua faixa em três: 4-bet com as mãos mais fortes e alguns blefes com blocker; call com mãos que jogam bem, principalmente em posição; fold com o resto. Desistir de mãos como AJo de UTG contra uma 3-bet é normal.\n\nEm limites baixos, a 3-bet e principalmente a 4-bet de jogadores passivos costumam representar mãos muito fortes. Desista mais do que a teoria sugere, até ter evidência do contrário.",
     "keyPoints": [
      "3-bet linear contra quem paga; polarizada contra quem desiste",
      "Cerca de 3x em posição e 4x fora de posição",
      "Ases baixos do mesmo naipe são bons blefes por bloquear AA e AK",
      "4-bet de jogador passivo merece respeito"
     ],
     "example": "O CO abre 2,5 bb e você, no botão, faz 3-bet para 7,5 bb com A♠ 5♠. O pote era de 4 bb (2,5 + 1,5 dos blinds). Se todos desistirem 65,2% das vezes ou mais, a jogada já lucra sem ver o flop: 7,5 ÷ (7,5 + 4) = 65,2%. Quando for pago, você ainda tem flush, sequência e par de ases, então precisa de bem menos.",
     "commonMistake": "Fazer 3-bet só com QQ+ e AK. Os rivais percebem, desistem, e suas melhores mãos deixam de ser pagas.",
     "quiz": [
      {
       "q": "Contra um jogador que paga quase toda 3-bet, qual faixa é melhor?",
       "options": [
        "Polarizada com muitos blefes",
        "Nenhuma 3-bet",
        "Linear, com as mãos fortes e mais valor",
        "Somente blefes"
       ],
       "answer": 2,
       "why": "Blefe precisa de fold. Contra quem paga, aumente com mãos que dominam a faixa dele."
      },
      {
       "q": "Abertura de 2,5 bb, blinds 0,5 e 1, sua 3-bet é de 10 bb no botão. Quanto de fold a jogada precisa para empatar sem equity?",
       "options": [
        "50%",
        "71,4%",
        "60%",
        "80%"
       ],
       "answer": 1,
       "why": "10 ÷ (10 + 4) = 71,4%."
      },
      {
       "q": "Por que A5 do mesmo naipe é um blefe comum de 3-bet?",
       "options": [
        "Bloqueia AA e AK e joga bem quando pago",
        "É favorito contra KK",
        "É a melhor mão possível",
        "Nunca é dominado"
       ],
       "answer": 0,
       "why": "O ás reduz mãos fortes do rival e a mão ainda faz nut flush e sequências."
      }
     ],
     "sources": [
      "Leitura indicada: Acevedo, Modern Poker Theory"
     ]
    },
    {
     "id": "call-squeeze",
     "title": "Call frio, squeeze e potes com limpers",
     "body": "Pagar uma abertura sem ter dinheiro no pote (call frio) tem dois problemas: você não pode ganhar pré-flop e os jogadores de trás podem aumentar. O botão é o lugar mais natural para pagar, porque garante posição e só faltam os blinds. No HJ e no CO, prefira 3-bet ou fold com quase tudo.\n\nSqueeze é a 3-bet depois de uma abertura e de um ou mais calls. Funciona porque quem abriu está entre dois adversários e quem pagou raramente tem as mãos mais fortes (teria feito 3-bet). O tamanho precisa ser maior: parta da sua 3-bet normal e some aproximadamente uma abertura para cada jogador que pagou.\n\nContra limpers, isole: aumente para cerca de 3 bb mais 1 bb por limper, com mãos que dominam a faixa dele, de preferência em posição. O objetivo é jogar um pote contra uma faixa fraca sem os demais. Se o limper desiste demais, amplie. Se ele paga sempre, aperte e aposte por valor depois.\n\nAtrás de vários limpers em posição, entrar barato com pares pequenos e conectores do mesmo naipe pode ser razoável, pois as implied odds melhoram com mais jogadores.",
     "keyPoints": [
      "Call frio: principalmente no botão",
      "Squeeze: some uma abertura por jogador que pagou",
      "Isolar limper: cerca de 3 bb + 1 bb por limper",
      "Contra limper que não desiste, isole por valor"
     ],
     "example": "UTG abre 2,5 bb e o CO paga. Você está no BB com A♥ K♣. Uma 3-bet fora de posição seria de 10 bb; com um call no meio, faça cerca de 12,5 bb. Pagar também seria possível, mas deixaria dois rivais com posição e boa chance de realizar equity.",
     "commonMistake": "Fazer squeeze do mesmo tamanho de uma 3-bet comum, oferecendo ótimo preço para dois adversários.",
     "quiz": [
      {
       "q": "Há um limper e você está no botão com A♦ J♦. Qual é a jogada padrão?",
       "options": [
        "Limp atrás",
        "Fold",
        "All-in de 100 bb",
        "Aumentar para isolar, cerca de 4 bb"
       ],
       "answer": 3,
       "why": "3 bb + 1 bb pelo limper: você joga em posição contra faixa fraca."
      },
      {
       "q": "Por que o squeeze costuma funcionar?",
       "options": [
        "Porque o pote é menor",
        "Porque blinds nunca pagam",
        "Porque dispensa boas mãos",
        "Quem pagou raramente tem mão muito forte e quem abriu fica espremido"
       ],
       "answer": 3,
       "why": "A faixa de call é limitada: em geral as melhores mãos teriam feito 3-bet."
      }
     ],
     "sources": [
      "Squeeze ganhou fama em textos de Dan Harrington"
     ]
    },
    {
     "id": "defesa-bb",
     "title": "Defesa do big blind",
     "body": "No BB você já tem 1 bb investido e fecha a ação, então recebe um preço que ninguém mais tem. Contra abertura de 2,5 bb do botão, com o SB desistindo, você paga 1,5 bb para disputar 5,5 bb: 27,3%. Contra 2 bb, paga 1 para disputar 4,5: 22,2%.\n\nIsso não quer dizer que qualquer mão com 27% de equity seja call. Fora de posição e sem iniciativa, você realiza menos equity do que tem. Mãos do mesmo naipe e conectadas realizam mais; mãos soltas de naipes diferentes, menos.\n\nAjuste por três fatores. Posição do rival: defenda muito contra o botão e bem menos contra UTG. Tamanho: quanto maior a abertura, menos mãos. Rake: em limites baixos ele come parte do pote quando há flop, então desista das piores defesas e prefira algumas 3-bets.\n\nMonte a defesa em duas partes: 3-bet com mãos fortes e com algumas do mesmo naipe que bloqueiam cartas altas; call com pares, mãos do mesmo naipe e combinações altas razoáveis.\n\nLembre-se do ponto de comparação: desistir custa 1 bb, ou 100 bb a cada 100 mãos nessa posição. Defender com perda média de 0,6 bb já é melhor do que desistir.",
     "keyPoints": [
      "Preço contra 2,5 bb: 27,3%; contra 2 bb: 22,2%",
      "Você realiza menos equity fora de posição",
      "Defenda mais contra botão, menos contra UTG",
      "O padrão de comparação é perder 1 bb"
     ],
     "example": "O botão abre 2,5 bb. J♠ 8♠ é defesa normal: faz draws e pares e tem preço bom. J♠ 4♦ parte de equity menor e ainda realiza pouco dela, porque raramente faz draw ou par confortável: fold. Contra UTG com o mesmo tamanho, J♠ 8♠ já vira uma defesa marginal.",
     "commonMistake": "Dois extremos: desistir de tudo \"porque estou fora de posição\" ou pagar tudo \"porque já tenho 1 bb no pote\".",
     "quiz": [
      {
       "q": "O CO abre 3 bb, o SB desiste. Qual equity bruta o BB precisa para pagar?",
       "options": [
        "25%",
        "33,3%",
        "30,8%",
        "40%"
       ],
       "answer": 2,
       "why": "Paga 2 em um pote final de 3 + 0,5 + 1 + 2 = 6,5: 30,8%."
      },
      {
       "q": "Qual mudança faz você defender menos no BB?",
       "options": [
        "Abertura menor e vinda do botão",
        "Abertura maior e vinda de UTG",
        "Rake menor",
        "Rival que abre mãos demais"
       ],
       "answer": 1,
       "why": "O preço piora e a faixa do rival é mais forte."
      }
     ],
     "sources": [
      "Números calculados para este curso"
     ]
    },
    {
     "id": "sb",
     "title": "Small blind e guerra de blinds",
     "body": "O SB é a posição mais difícil: paga meia aposta e joga fora de posição contra todos. Contra abertura de outro jogador, adote uma regra simples: 3-bet ou fold na maior parte das vezes. O call dá ao BB a chance de aumentar ou de entrar barato, e você ainda jogará sem posição.\n\nQuando todos desistem até o SB, a situação muda. Só resta um adversário e há 1,5 bb no pote. Uma estratégia simples é aumentar para cerca de 3 bb com uma faixa ampla, algo entre 35% e 45% das mãos, e desistir do resto. Estratégias mais avançadas incluem limps, mas exigem saber defender essa faixa contra aumentos.\n\nComo BB contra o SB, você tem posição. Defenda muito: contra 3 bb, paga 2 para disputar 6, ou 33,3%. Aumente com frequência contra limps e use 3-bets variadas contra quem abre demais.\n\nPós-flop, as faixas são largas e pares médios valem mais do que em outros confrontos. Não desista de um par intermediário na primeira aposta só porque há uma carta maior na mesa.",
     "keyPoints": [
      "SB contra abertura: 3-bet ou fold como padrão",
      "SB contra BB: aumento amplo e simples",
      "No BB contra SB você tem posição: defenda muito",
      "Faixas largas valorizam pares médios"
     ],
     "example": "Todos desistem, você tem Q♣ 9♣ no SB. Aumente para 3 bb. O BB paga e o flop vem 9♠ 6♦ 2♥: top pair é mão de valor em guerra de blinds, e pode apostar em duas rodadas contra a maioria dos adversários.",
     "commonMistake": "Completar o SB com qualquer coisa \"porque é metade do preço\" e perder muitas apostas pequenas fora de posição.",
     "quiz": [
      {
       "q": "O SB aumenta para 3 bb e só resta o BB. Qual o preço do call?",
       "options": [
        "33,3%",
        "25%",
        "40%",
        "50%"
       ],
       "answer": 0,
       "why": "2 ÷ 6 = 33,3%."
      },
      {
       "q": "Qual a estratégia simples recomendada para o SB contra uma abertura do CO?",
       "options": [
        "3-bet ou fold na maioria das mãos",
        "Call com 50% das mãos",
        "Sempre completar",
        "Nunca aumentar"
       ],
       "answer": 0,
       "why": "O call deixa o BB agir atrás e mantém você fora de posição."
      }
     ],
     "sources": [
      "Leitura indicada: Acevedo, Modern Poker Theory"
     ]
    }
   ]
  },
  {
   "id": "pos-flop",
   "title": "Pós-flop",
   "level": "intermediário",
   "lessons": [
    {
     "id": "textura",
     "title": "Textura da mesa",
     "body": "Textura é o modo como as cartas comunitárias se conectam com as faixas. Três perguntas organizam a leitura: há draws? as cartas são altas ou baixas? a mesa está pareada?\n\nMesa seca (K♠ 7♦ 2♣): poucos draws, e a melhor mão agora costuma ser a melhor no river. Mesa molhada (J♥ T♥ 8♣): muitos draws e muitas mãos fortes possíveis; o valor das mãos muda rápido. Mesa estática e mesa dinâmica descrevem a mesma ideia do ponto de vista das próximas cartas.\n\nOutros tipos: monotone (três do mesmo naipe), em que apostas grandes perdem atrativo porque muitas mãos estão com medo do flush; pareada (Q♦ 5♠ 5♥), em que quase ninguém acertou e apostas pequenas funcionam com frequência; baixa e conectada (7♠ 6♦ 5♠), que favorece quem pagou do BB.\n\nA regra prática: em mesas secas favoráveis, aposte pequeno e com frequência. Em mesas molhadas, aposte com menos mãos e mais dinheiro, para cobrar dos draws. Em mesas ruins para sua faixa, dê check com frequência, inclusive com mãos boas.",
     "keyPoints": [
      "Leia draws, altura das cartas e pareamento",
      "Seca: as posições mudam pouco nas próximas cartas",
      "Molhada: menos frequência e apostas maiores",
      "Baixa e conectada favorece a faixa do BB"
     ],
     "example": "Você abriu em UTG e o BB pagou. Em A♠ 8♦ 3♣, sua faixa tem muito mais AK, AQ, AA e 88: aposte pequeno com quase tudo. Em 7♠ 6♦ 5♠, o BB tem mais sequências e dois pares; mesmo com A♠ A♦, o check aparece com frequência, e você decide conforme a ação.",
     "commonMistake": "Apostar sempre a mesma fração do pote em qualquer flop, por hábito.",
     "quiz": [
      {
       "q": "Qual destes flops é o mais seco?",
       "options": [
        "J♥ T♥ 8♣",
        "9♠ 8♠ 7♦",
        "Q♥ J♥ 4♥",
        "K♠ 7♦ 2♣"
       ],
       "answer": 3,
       "why": "Sem flush draw e sem sequências próximas."
      },
      {
       "q": "Qual a chance de flopar um flush draw com duas cartas do mesmo naipe?",
       "options": [
        "Cerca de 25%",
        "Cerca de 3%",
        "Cerca de 11%",
        "Cerca de 35%"
       ],
       "answer": 2,
       "why": "C(11,2) × 39 ÷ C(50,3) = 10,9%."
      }
     ],
     "sources": [
      "Leitura indicada: Acevedo, Modern Poker Theory; Janda, Applications of No-Limit Hold'em"
     ]
    },
    {
     "id": "pensar-em-ranges",
     "title": "Pensar em faixas, não em mãos",
     "body": "Iniciantes tentam adivinhar a mão do rival. Jogadores vencedores atribuem uma faixa e a reduzem a cada ação. O processo tem quatro passos: comece pela faixa pré-flop da posição; retire o que ele teria jogado de outro modo; em cada rodada, separe em mãos fortes, médias, draws e nada; veja quais desses grupos tomariam a ação que você observou.\n\nDois conceitos descrevem o confronto entre faixas. Vantagem de faixa: quem tem mais equity no conjunto. Vantagem de nuts: quem tem mais das mãos máximas. A primeira permite apostar com frequência; a segunda permite apostar grande.\n\nUma faixa pode ser limitada (capped), quando a pessoa já teria aumentado com as mãos mais fortes. Quem pagou pré-flop raramente tem AA. Quem deu check no turn numa mesa perigosa raramente tem mão máxima. Contra faixa limitada, a pressão com apostas grandes funciona melhor.\n\nFaça o mesmo consigo: \"que mãos eu teria aqui, e o que faço com cada grupo?\". Esse exercício revela se você só aposta quando tem algo, ou se nunca protege seus checks.",
     "keyPoints": [
      "Comece na faixa pré-flop e vá reduzindo",
      "Vantagem de faixa: frequência; vantagem de nuts: tamanho",
      "Faixa limitada não contém as mãos máximas",
      "Olhe também para sua própria faixa"
     ],
     "example": "O CO abre, o BB paga, flop Q♠ 8♦ 3♣. O CO tem AA, KK, QQ, 88, 33 e AQ. O BB teria aumentado antes com AA, KK, QQ e parte de AQ, então fica com 88, 33, Q mais fracas, pares médios e nada. O CO tem as duas vantagens e pode pressionar por três rodadas.",
     "commonMistake": "Fixar-se em uma única mão (\"ele tem AK\") e ignorar todas as outras que tomariam a mesma linha.",
     "quiz": [
      {
       "q": "O que é uma faixa limitada (capped)?",
       "options": [
        "Aquela com menos de 10% das mãos",
        "Aquela que não inclui as mãos mais fortes, pela ação anterior",
        "A de quem tem menos fichas",
        "A que só tem blefes"
       ],
       "answer": 1,
       "why": "As mãos máximas teriam sido jogadas de forma mais agressiva antes."
      },
      {
       "q": "Vantagem de nuts sugere principalmente o quê?",
       "options": [
        "Sempre dar check",
        "Poder usar apostas maiores",
        "Apostar só com blefes",
        "Desistir mais"
       ],
       "answer": 1,
       "why": "O rival não consegue responder com muitas mãos máximas."
      }
     ],
     "sources": [
      "Leitura indicada: Ed Miller, The Course; Janda, Applications of No-Limit Hold'em"
     ]
    },
    {
     "id": "cbet",
     "title": "C-bet: a aposta de continuação",
     "body": "C-bet é a aposta no flop de quem foi o último a aumentar pré-flop. Ela aproveita que sua faixa costuma ser mais forte e que o rival não acerta par com a maioria das mãos: duas cartas de valores diferentes fazem par ou melhor em apenas 32,4% dos flops.\n\nDecida em ordem. A quem o flop favorece? Se à sua faixa, aposte com frequência e pequeno, entre um quarto e um terço do pote. Se a mesa é molhada e você tem vantagem de nuts, use dois terços ou mais com uma seleção de mãos fortes e draws. Se favorece o rival, dê check com frequência.\n\nDepois, olhe sua mão. Aposte com: mão que recebe call de piores; mão vulnerável que ganha com o fold de duas cartas maiores; draw com equity. Dê check com: mão média que só recebe call de melhores; mão sem equity, sem blocker e sem chance de melhorar.\n\nFora de posição, dê mais checks, pois o rival pode punir com calls amplos e aumentos. Contra dois ou mais adversários, reduza muito os blefes.\n\nA aposta de um terço do pote precisa funcionar só 25% das vezes para empatar com equity zero. Por isso tamanhos pequenos com frequência alta são tão comuns nas mesas favoráveis.",
     "keyPoints": [
      "Primeiro a mesa e as faixas, depois sua mão",
      "Mesa favorável e seca: pequeno e frequente",
      "Mesa molhada: maior e seletivo",
      "Fora de posição e em potes multiway: mais checks"
     ],
     "example": "Você abriu do BTN com K♦ T♦ e o BB pagou. Flop A♣ 7♠ 2♥, pote de 5,5 bb. Aposte cerca de 1,8 bb: você não tem par, mas a mesa favorece suas mãos com ás. Já em 8♥ 7♥ 6♣, K♦ T♦ vira check: a mesa ajuda o BB e seu melhor desenvolvimento é apenas uma sequência com o 9.",
     "commonMistake": "C-bet automática em 100% dos flops, ou desistir no turn toda vez que a primeira aposta é paga.",
     "quiz": [
      {
       "q": "Com que frequência duas cartas de valores diferentes fazem par ou melhor no flop (sem contar sequência e flush)?",
       "options": [
        "Cerca de 32%",
        "Cerca de 50%",
        "Cerca de 18%",
        "Cerca de 65%"
       ],
       "answer": 0,
       "why": "1 − C(44,3)/C(50,3) = 32,4%."
      },
      {
       "q": "Blefe de 1/3 do pote sem equity: qual frequência de fold empata?",
       "options": [
        "33%",
        "20%",
        "50%",
        "25%"
       ],
       "answer": 3,
       "why": "(1/3) ÷ (1 + 1/3) = 25%."
      },
      {
       "q": "Você abriu de UTG e só o BB pagou. Em qual flop a c-bet pequena com quase toda a faixa faz mais sentido?",
       "options": [
        "7♠ 6♠ 5♦",
        "9♥ 8♥ 6♣",
        "A♦ K♣ 4♠",
        "6♦ 5♦ 4♣"
       ],
       "answer": 2,
       "why": "Cartas altas favorecem fortemente a faixa de UTG."
      }
     ],
     "sources": [
      "Leitura indicada: Acevedo, Modern Poker Theory"
     ]
    },
    {
     "id": "spr",
     "title": "SPR: quando comprometer o stack",
     "body": "SPR (stack-to-pot ratio) é o stack efetivo dividido pelo pote no início do flop. Ele indica quantas apostas ainda cabem e, portanto, qual força é necessária para jogar por tudo.\n\nReferências: SPR até 3, top pair com bom kicker e overpairs normalmente são mãos para o stack inteiro. Entre 4 e 8, essas mãos querem valor, mas pedem cautela diante de muita agressão. Acima de 10, potes enormes costumam ser de trincas, sequências, flushes e dois pares fortes.\n\nO SPR nasce pré-flop. Em pote com um aumento de 2,5 bb pago pelo BB, sobram 97,5 bb para um pote de 5,5: SPR perto de 18. Em pote com 3-bet de 10 bb, sobram 90 para cerca de 20: SPR 4,5. Com 4-bet, frequentemente fica abaixo de 2.\n\nIsso orienta a escolha das mãos. Pares altos e AK preferem SPR baixo. Pares pequenos e conectores do mesmo naipe preferem SPR alto. Planeje antes de apostar: conte quantas apostas de dois terços do pote cabem no stack. Uma aposta de dois terços paga multiplica o pote por cerca de 2,33.",
     "keyPoints": [
      "SPR = stack efetivo ÷ pote no flop",
      "SPR baixo valoriza top pair e overpair",
      "SPR alto valoriza mãos que fazem nuts",
      "A 3-bet é uma ferramenta para reduzir o SPR"
     ],
     "example": "Você tem A♠ A♣ num pote com 3-bet: pote de 21 bb e 90 bb atrás, SPR 4,3. Flop T♠ 6♦ 2♣. Apostas pagas de cerca de 60% do pote no flop (12,5) e no turn (27,6) deixam 49,9 bb atrás para um pote de 101,2: no river, o all-in é só meio pote.",
     "commonMistake": "Investir 100 bb com um par em pote de aumento simples porque \"era AA\", ignorando que o SPR era alto e a mesa perigosa.",
     "quiz": [
      {
       "q": "Pote no flop de 12 bb e stack efetivo de 36 bb. Qual o SPR?",
       "options": [
        "0,33",
        "4",
        "3",
        "24"
       ],
       "answer": 2,
       "why": "36 ÷ 12 = 3."
      },
      {
       "q": "Qual mão melhora mais com SPR alto?",
       "options": [
        "A♠ K♦",
        "6♠ 6♥",
        "K♣ K♦",
        "A♥ Q♣"
       ],
       "answer": 1,
       "why": "O par pequeno quer stacks profundos para ser pago quando fizer trinca."
      },
      {
       "q": "Pote com 3-bet: stacks de 100 bb, cada um colocou 9 bb e os blinds (1,5 bb) desistiram. SPR aproximado?",
       "options": [
        "4,7",
        "9,1",
        "2,3",
        "11"
       ],
       "answer": 0,
       "why": "91 ÷ 19,5 = 4,7."
      }
     ],
     "sources": [
      "Conceito difundido por Flynn, Mehta e Miller em Professional No-Limit Hold'em"
     ]
    },
    {
     "id": "valor",
     "title": "Apostas de valor",
     "body": "Uma aposta é de valor quando, sendo paga, você ganha mais da metade das vezes. A pergunta não é \"tenho a melhor mão?\", mas \"quais mãos piores pagam, e são mais numerosas que as melhores que pagam?\".\n\nEm limites baixos, essa é provavelmente a maior fonte de lucro disponível: muitos adversários pagam demais. Contra eles, aposte maior e com mãos mais modestas, e reduza os blefes.\n\nEscolha o tamanho olhando para as mãos que você quer que paguem. Se a mesa tem draws, cobre deles agora, porque no river os que não completaram não pagam nada. Se a faixa do rival é de pares médios, um tamanho menor pode render mais.\n\nValor fino (thin value) é apostar uma mão apenas um pouco à frente das mãos que pagam. É lucrativo contra pagadores passivos. Contra jogadores capazes de aumentar como blefe, seja mais cuidadoso, porque a aposta reabre a ação.\n\nEvite o slow play como padrão. Ele só compensa quando a mesa é muito seca, você deixou o rival quase sem mãos para pagar e as próximas cartas não ameaçam. No resto, construa o pote.",
     "keyPoints": [
      "Valor: ganhar mais de 50% quando pago",
      "Pense nas mãos piores que pagam",
      "Contra quem paga demais: aposte maior e mais fino",
      "Slow play é exceção"
     ],
     "example": "River K♣ 8♦ 5♠ 3♥ 2♦, você tem K♠ J♠ em posição, pote de 20 bb e o rival dá check. Ele pagaria 13 bb com 24 combinações piores (K mais fracos, 8x) e 10 melhores. Quando pago, você ganha 24 de 34, ou 70,6%. Em relação ao check, a aposta rende 13 × (24 − 10) ÷ 34 = +5,4 bb em média nas vezes em que é paga.",
     "commonMistake": "Dar check no river com mãos boas por medo de estar perdendo e deixar de ganhar uma aposta inteira.",
     "quiz": [
      {
       "q": "No river, em posição e sem risco de raise, o rival paga com 12 combinações piores e 8 melhores. Apostar por valor?",
       "options": [
        "Não, existem mãos melhores",
        "Só all-in",
        "Apenas se tiver o nuts",
        "Sim, você ganha 60% quando pago"
       ],
       "answer": 3,
       "why": "12 ÷ 20 = 60%, acima de 50%."
      },
      {
       "q": "Contra um jogador que paga demais, o principal ajuste é:",
       "options": [
        "Blefar mais",
        "Dar check em mãos fortes",
        "Só jogar no botão",
        "Apostar mais por valor e blefar menos"
       ],
       "answer": 3,
       "why": "Quem não desiste entrega dinheiro às suas mãos boas e tira lucro dos blefes."
      }
     ],
     "sources": [
      "Leitura indicada: Sklansky, The Theory of Poker; Ed Miller, The Course"
     ]
    },
    {
     "id": "blefe",
     "title": "Blefe e semiblefe",
     "body": "Um blefe bom tem três elementos: o rival tem mãos melhores que podem desistir, sua história é coerente com as rodadas anteriores e sua mão tem pouco valor de showdown.\n\nSemiblefe é apostar com uma mão que ainda pode melhorar. Flush draws, sequências abertas e combinações de draw com cartas altas são os melhores candidatos no flop e no turn, porque ganham mesmo quando são pagos.\n\nNo river não há mais semiblefe. A proporção teórica entre blefes e valor depende do tamanho: a fração de blefes que deixa o rival indiferente é aposta ÷ (pote + 2 × aposta). Com aposta de pote, um terço da faixa de aposta é blefe: duas combinações de valor para cada blefe. Com meio pote, um quarto: três para uma.\n\nEscolha blefes que não ganhariam no showdown e que bloqueiem as mãos que pagam. E escolha adversários: contra quem não desiste, a frequência correta de blefe grande no river se aproxima de zero.\n\nConte a história ao contrário: se você tivesse uma mão forte, teria jogado as rodadas anteriores assim? Se a resposta é não, um rival atento vai pagar.",
     "keyPoints": [
      "Bom blefe: história coerente, folds possíveis, pouco showdown",
      "Prefira semiblefes antes do river",
      "Com aposta de pote, 2 combinações de valor por blefe",
      "Não blefe quem não desiste"
     ],
     "example": "Flop Q♠ 7♠ 2♦ e você tem A♠ 4♠ no botão. São 9 outs para o nut flush e 3 ases que podem servir. Aposta no flop e no turn ganha com folds e com o draw. Se o river for K♥, você tem uma carta que bloqueia o nut flush, mas não há flush na mesa: decida pelo quanto o rival desiste de pares médios.",
     "commonMistake": "Transformar mão média com valor de showdown em blefe: só as melhores pagam e as piores desistem.",
     "quiz": [
      {
       "q": "Em aposta de pote no river, qual fração teórica da sua faixa de aposta é blefe?",
       "options": [
        "1/2",
        "1/4",
        "1/3",
        "2/3"
       ],
       "answer": 2,
       "why": "1 ÷ (1 + 2) = 1/3."
      },
      {
       "q": "Com 12 combinações de valor e aposta de meio pote, quantos blefes equilibram?",
       "options": [
        "12",
        "4",
        "6",
        "3"
       ],
       "answer": 1,
       "why": "Blefes são 25% do total: 4 de 16."
      },
      {
       "q": "Qual mão é a melhor candidata a semiblefe no flop?",
       "options": [
        "Flush draw com ás",
        "Par médio com bom showdown",
        "Top pair",
        "Duas cartas sem par e sem draw"
       ],
       "answer": 0,
       "why": "Tem equity contra o call e pode ganhar na hora."
      }
     ],
     "sources": [
      "O termo semiblefe é associado a David Sklansky, The Theory of Poker"
     ]
    },
    {
     "id": "mdf",
     "title": "MDF: frequência mínima de defesa",
     "body": "MDF responde à pergunta: quanto da minha faixa preciso continuar jogando para que o rival não lucre automaticamente blefando com qualquer carta?\n\nMDF = pote ÷ (pote + aposta)\n\nContra um terço do pote, 75%. Meio pote, 66,7%. Dois terços, 60%. Pote, 50%. Duas vezes o pote, 33,3%. É o complemento da frequência de fold que faz o blefe puro empatar.\n\nNão confunda com pot odds. MDF fala da sua faixa inteira; pot odds, da mão que você tem. Contra aposta de pote, a MDF é 50% e a equity exigida de cada call é 33,3%.\n\nA MDF tem limites importantes. No flop e no turn os blefes têm equity, e quem está fora de posição ou com faixa pior pode defender menos. Além disso, ela protege você contra um adversário que blefa bastante. Se o rival quase não blefa, defender a MDF é queimar dinheiro: siga as pot odds contra a faixa real dele.\n\nUse MDF para checar tendências. Se você desiste de 70% das vezes contra meio pote no river, qualquer pessoa pode blefar com lucro. Em limites baixos, porém, a população raramente explora isso com grandes blefes no river.",
     "keyPoints": [
      "MDF = pote ÷ (pote + aposta)",
      "MDF é sobre a faixa; pot odds, sobre a mão",
      "É proteção contra blefadores, não obrigação",
      "Contra quem não blefa, desista mais"
     ],
     "example": "River, pote de 60 e aposta de 60. MDF: 50%. Você chega com 40 combinações; pela teoria, continuaria com as 20 melhores para pegar blefes. Contra um jogador passivo que aposta pote só com mão forte, seu top pair está entre as 20 melhores, e ainda assim o fold é correto.",
     "commonMistake": "Pagar com mão ruim \"por causa da MDF\" contra um adversário que praticamente não blefa.",
     "quiz": [
      {
       "q": "O rival aposta 50 em um pote de 100. Qual a MDF?",
       "options": [
        "66,7%",
        "50%",
        "33,3%",
        "25%"
       ],
       "answer": 0,
       "why": "100 ÷ 150 = 66,7%."
      },
      {
       "q": "Contra aposta de pote, qual par de números está correto?",
       "options": [
        "MDF 33,3% e equity 50%",
        "MDF 66,7% e equity 25%",
        "MDF 50% e equity 50%",
        "MDF 50% e equity necessária 33,3%"
       ],
       "answer": 3,
       "why": "100 ÷ 200 e 100 ÷ 300."
      },
      {
       "q": "Quando faz sentido defender menos que a MDF?",
       "options": [
        "Quando a aposta é pequena",
        "Quando você está ganhando na sessão",
        "Quando o rival blefa pouco",
        "Nunca"
       ],
       "answer": 2,
       "why": "Ajuste explorador: não há blefes suficientes para pagar."
      }
     ],
     "sources": [
      "Leitura indicada: Janda, Applications of No-Limit Hold'em; Chen e Ankenman, The Mathematics of Poker"
     ]
    },
    {
     "id": "turn",
     "title": "O turn: segunda aposta e planejamento",
     "body": "No turn o pote já cresceu, falta uma carta e os draws valem menos. Por isso é a rodada em que os planos se definem: apostar de novo, controlar o pote ou desistir.\n\nContinue apostando quando a carta favorece sua faixa (um ás ou rei depois de você ter aberto de posição inicial), quando sua mão quer três apostas de valor ou quando seu blefe ganhou equity. Reduza quando a carta completa draws prováveis do rival ou forma pares e sequências na faixa dele.\n\nAntes de apostar, faça uma lista mental das cartas do river: em quais você continuará por valor, em quais blefará e em quais desistirá. Se não souber responder, talvez o tamanho ou a mão estejam errados.\n\nQuando o rival paga no flop e dá check no turn, a faixa dele costuma ser de pares médios e draws. Uma segunda aposta maior pressiona essas mãos. Quando você dá check no flop e o rival também mostra fraqueza no turn, uma aposta atrasada (delayed c-bet) ganha muitos potes pequenos.\n\nAumentos no turn em limites baixos costumam ser fortes. Top pair sem draw frequentemente vira fold.",
     "keyPoints": [
      "Avalie quem a carta do turn favorece",
      "Tenha um plano para os rivers antes de apostar",
      "Draws valem cerca da metade do que valiam no flop",
      "Raise no turn de jogador passivo: muito respeito"
     ],
     "example": "Você abriu do CO, o BB pagou. Flop J♦ 6♠ 3♣, aposta pequena paga. Turn A♠: você tem muito mais ases fortes; uma aposta de dois terços ou mais pressiona Jx e pares médios. Com K♠ Q♠ você ganhou flush draw e tem o T para sequência: ótimo segundo tiro. Se o turn fosse 5♦, a carta ajudaria pouco você, e K♠ Q♠ daria check com frequência.",
     "commonMistake": "Dar um único tiro no flop e parar sempre, permitindo que o rival pague o flop com qualquer coisa.",
     "quiz": [
      {
       "q": "Flush draw de 9 outs no turn, uma carta por vir. Qual a chance de completar?",
       "options": [
        "35,0%",
        "19,6%",
        "9,0%",
        "25,0%"
       ],
       "answer": 1,
       "why": "9 ÷ 46 = 19,6%."
      },
      {
       "q": "Você abriu de UTG e apostou em T♠ 6♦ 2♣. Qual turn melhora mais sua faixa em relação ao BB?",
       "options": [
        "5♣",
        "A♥",
        "7♦",
        "3♠"
       ],
       "answer": 1,
       "why": "UTG tem muito mais ases fortes e o BB tem mais cartas baixas e conectadas."
      }
     ],
     "sources": [
      "Leitura indicada: Janda, No-Limit Hold'em for Advanced Players"
     ]
    },
    {
     "id": "river",
     "title": "O river: valor, blefe ou desistência",
     "body": "No river a equity é definitiva: você ganha ou perde. As mãos se dividem em três grupos. Fortes apostam por valor. Médias dão check e tentam ver showdown. As piores, que não ganhariam no check, são as candidatas a blefe.\n\nPara apostar por valor, conte as mãos piores que pagam. Para blefar, conte as melhores que desistem e verifique se passam da frequência de equilíbrio. Para pagar, compare pot odds com a proporção de blefes estimada.\n\nAo enfrentar aposta, responda em ordem: qual o preço? quais draws não completaram e essa pessoa os apostaria? quais mãos de valor ela tem? eu bloqueio valor ou blefes?\n\nApostas grandes e polarizadas pedem mãos que vencem blefes; ali, top pair e um par médio podem valer praticamente o mesmo, pois ambos perdem do valor. O que diferencia são os blockers.\n\nTendência útil em limites baixos: a população costuma blefar menos do que deveria no river, sobretudo com raises e apostas muito grandes. Desistir de um par contra raise no river é, na maior parte das vezes, uma economia. Teste essa hipótese no seu próprio banco de mãos.",
     "keyPoints": [
      "Fortes apostam, médias dão check, piores blefam",
      "Todo call parte de pot odds e estimativa de blefes",
      "Contra aposta polarizada, mãos médias viram apenas \"pega-blefes\"",
      "Raise no river em limite baixo costuma ser valor"
     ],
     "example": "Pote de 50 bb, o rival aposta 25 bb. Você precisa de 25%. A mesa tinha flush draw que não completou e você estima 6 combinações de draw apostadas como blefe contra 12 de valor: 33,3%. O call é lucrativo: 0,333 × 75 − 0,667 × 25 = +8,3 bb. Se o mesmo rival só blefa metade desses draws, são 3 contra 12, ou 20%: fold.",
     "commonMistake": "Pagar por curiosidade (\"preciso ver\") sem conseguir citar nenhuma combinação de blefe.",
     "quiz": [
      {
       "q": "Pote 60, aposta 45. Você estima 5 blefes e 15 mãos de valor. Pagar?",
       "options": [
        "Não: tem 25% e precisa de 30%",
        "Sim: 25% supera 20%",
        "Sim: 33% supera 30%",
        "É indiferente"
       ],
       "answer": 0,
       "why": "45 ÷ 150 = 30%; 5 ÷ 20 = 25%."
      },
      {
       "q": "Qual mão deve dar check no river na maioria das vezes, em posição?",
       "options": [
        "O nuts",
        "Full house",
        "Draw perdido sem par",
        "Um par médio que ganha de blefes, mas perde de quem paga"
       ],
       "answer": 3,
       "why": "Ela tem valor de showdown e a aposta só seria paga por melhores."
      }
     ],
     "sources": [
      "Leitura indicada: Ed Miller, The Course; Janda, Applications of No-Limit Hold'em"
     ]
    },
    {
     "id": "multiway",
     "title": "Potes com três ou mais jogadores",
     "body": "Cada adversário a mais reduz sua equity e aumenta a chance de alguém ter mão forte. AA contra uma mão aleatória ganha cerca de 85%; contra quatro, cerca de 56%. Ainda é a melhor mão para se ter, mas um par sozinho deixa de ser garantia.\n\nA fold equity despenca, porque todos precisam desistir. Se cada rival desiste 50% das vezes de modo independente, um blefe contra dois funciona 25% das vezes; contra três, 12,5%. Portanto, blefes puros praticamente desaparecem.\n\nAjustes principais: aposte por valor com mãos mais fortes que o normal; dê check com top pair fraco; prefira draws para o nuts, porque flush médio pode perder para flush maior; respeite apostas feitas em direção a vários jogadores, que geralmente são fortes.\n\nA responsabilidade de defender também é dividida. Você não precisa sozinho atingir a MDF; o conjunto de adversários faz isso. Isso permite desistir mais.\n\nPré-flop, isole limpers e use squeezes para evitar potes com muita gente quando sua mão prefere poucos rivais, como AK e pares altos. Mãos do mesmo naipe e pares pequenos se adaptam melhor a potes cheios.",
     "keyPoints": [
      "AA: cerca de 85% contra um rival e 56% contra quatro aleatórios",
      "Blefes puros quase somem",
      "Prefira draws para o nuts",
      "Aposta em direção a vários jogadores costuma ser forte"
     ],
     "example": "Quatro jogadores no flop K♥ 9♥ 5♣. Você tem K♠ T♦. Contra um rival, seria aposta comum. Contra três, o check é razoável: alguém pode ter K melhor, dois pares ou draw forte. Se houver aposta e raise antes de você, desista sem drama.",
     "commonMistake": "Fazer c-bet com nada contra três adversários porque \"foi você quem aumentou\".",
     "quiz": [
      {
       "q": "Cada um de dois rivais desiste 60% das vezes, de forma independente. Qual a chance de ambos desistirem?",
       "options": [
        "60%",
        "30%",
        "36%",
        "120%"
       ],
       "answer": 2,
       "why": "0,6 × 0,6 = 0,36."
      },
      {
       "q": "Qual ajuste é correto em potes multiway?",
       "options": [
        "Blefar mais",
        "Apostar top pair fraco três vezes",
        "Blefar menos e valorizar draws para o nuts",
        "Defender a MDF sozinho"
       ],
       "answer": 2,
       "why": "Há mais mãos fortes em jogo e menos chance de todos desistirem."
      }
     ],
     "sources": [
      "Equities obtidas por simulação para este curso"
     ]
    },
    {
     "id": "pote-3bet",
     "title": "Potes com 3-bet",
     "body": "Um pote com 3-bet começa grande e com SPR baixo, normalmente entre 3 e 5 com 100 bb. Erros aqui custam mais, então as decisões precisam ser planejadas.\n\nSe você deu a 3-bet, sua faixa tem AA, KK, QQ e AK com frequência que o rival não tem (ele teria dado 4-bet com várias delas). Em flops com ás ou rei e em flops altos e secos, aposte pequeno com quase toda a faixa. Em flops médios e conectados, como 9♠ 8♠ 7♦, o rival que pagou com pares médios e conectores tem boa parte das mãos fortes: dê mais checks.\n\nSe você pagou a 3-bet, evite desistir demais no flop contra apostas pequenas: contra um terço de pote, o preço é de 20%. Pares, draws e algumas cartas altas com draws parciais continuam. Mas prepare-se para desistir no turn contra pressão maior quando a mão não melhora.\n\nCom SPR de 3 a 4, top pair com bom kicker e overpairs normalmente vão até o fim. Contra um jogador extremamente passivo, reavalie quando ele aumenta: a faixa dele pode ser só trincas e overpairs maiores.",
     "keyPoints": [
      "SPR costuma ficar entre 3 e 5",
      "Quem deu a 3-bet tem vantagem em flops altos",
      "Em flops médios conectados, a vantagem diminui ou some",
      "Contra aposta de um terço, o preço é 20%"
     ],
     "example": "Você fez 3-bet de 10 bb do BB contra o botão com A♦ K♣ e foi pago. Pote de 20,5 bb, stacks de 90. Flop Q♠ 7♦ 3♣: aposte cerca de 7 bb. Você representa AA, KK, QQ e AQ, e ainda tem seis cartas para fazer top pair. No turn sem ajuda, continue conforme a carta e a tendência de fold do rival.",
     "commonMistake": "Pagar 3-bets fora de posição com mãos como KJo e ATo e depois ficar preso com top pair dominado.",
     "quiz": [
      {
       "q": "Pote de 20 bb, aposta de um terço (6,67 bb). Qual equity mínima do call?",
       "options": [
        "25%",
        "20%",
        "33%",
        "15%"
       ],
       "answer": 1,
       "why": "6,67 ÷ 33,3 = 20%."
      },
      {
       "q": "Você deu a 3-bet e o rival pagou. Qual flop é o menos favorável à sua faixa?",
       "options": [
        "8♠ 7♠ 6♦",
        "A♣ 7♦ 2♠",
        "K♦ K♠ 4♣",
        "Q♥ 5♠ 2♦"
       ],
       "answer": 0,
       "why": "Pares médios e conectores do mesmo naipe estão mais presentes na faixa de quem pagou."
      }
     ],
     "sources": [
      "Leitura indicada: Acevedo, Modern Poker Theory"
     ]
    }
   ]
  },
  {
   "id": "estrategia",
   "title": "Estratégia e adversários",
   "level": "intermediário",
   "lessons": [
    {
     "id": "gto",
     "title": "GTO e jogo explorador",
     "body": "Uma estratégia de equilíbrio (chamada de GTO) é aquela em que nenhum jogador melhora seu resultado mudando sozinho de estratégia. Em confronto de duas pessoas, ela garante que você não seja explorado. Não significa ganhar o máximo.\n\nJogo explorador é desviar de propósito para lucrar mais com um erro do rival. Se ele desiste demais, blefe mais. Se paga demais, aposte valor mais fino e não blefe. O custo é que seu desvio também pode ser explorado, se ele perceber.\n\nOs solvers calculam aproximações de equilíbrio para um cenário simplificado: faixas, tamanhos e stacks que alguém escolheu. O resultado depende dessas entradas. Decorar frequências sem entender a causa rende pouco; perguntar \"por que este tipo de mão aposta e aquele dá check?\" rende muito.\n\nComo usar os dois: a teoria é a linha de base contra desconhecidos e em limites fortes. A exploração é o que gera a maior parte do lucro em limites baixos, onde os erros são grandes e repetidos. Quanto mais evidência você tem, mais pode se afastar da base.\n\nRegra de tamanho: desvio pequeno com informação fraca, desvio grande com informação forte.",
     "keyPoints": [
      "Equilíbrio protege; exploração maximiza contra erros",
      "Solver responde apenas ao cenário que você inseriu",
      "Estude os motivos, não só as frequências",
      "Quanto mais evidência, maior o desvio"
     ],
     "example": "No river, a teoria sugere 1 blefe para cada 2 mãos de valor com aposta de pote. Contra quem desiste 70% das vezes, qualquer blefe lucra: por 100 apostados em pote de 100, EV = 0,7 × 100 − 0,3 × 100 = +40. Contra quem desiste 30%, o mesmo blefe perde 40. A mesa e as cartas são iguais; o adversário decide.",
     "commonMistake": "Copiar a saída de um solver contra jogadores que não se comportam nem perto dela.",
     "quiz": [
      {
       "q": "O que uma estratégia de equilíbrio garante em um confronto de dois jogadores?",
       "options": [
        "O maior lucro possível contra qualquer rival",
        "Vitória em toda sessão",
        "Que você nunca blefe",
        "Que o rival não lucre mudando sozinho de estratégia"
       ],
       "answer": 3,
       "why": "É uma proteção; contra adversários ruins a exploração rende mais."
      },
      {
       "q": "O rival desiste 60% contra aposta de meio pote (50 em 100). Qual o EV de um blefe sem equity?",
       "options": [
        "−20",
        "0",
        "+60",
        "+40"
       ],
       "answer": 3,
       "why": "0,6 × 100 − 0,4 × 50 = +40."
      }
     ],
     "sources": [
      "Leitura indicada: Acevedo, Modern Poker Theory; Ed Miller, Poker's 1%"
     ]
    },
    {
     "id": "tipos",
     "title": "Tipos de jogador e como ajustar",
     "body": "Dois eixos descrevem quase todos: quantas mãos a pessoa joga (tight ou loose) e se ela aposta ou apenas paga (agressiva ou passiva).\n\nPagador (loose-passivo, \"calling station\"): paga com quase tudo. Aposte valor grande e fino; não blefe no river; desista quando ele aumenta.\n\nNit (tight-passivo): joga só mãos fortes. Roube os blinds dele, desista diante da agressão e não espere ser pago.\n\nTAG (tight-agressivo): sólido. Procure evitar confrontos marginais fora de posição e busque adversários mais fáceis.\n\nLAG (loose-agressivo): pressiona bastante. Pague um pouco mais com mãos médias, faça mais 3-bets por valor e deixe que ele blefe.\n\nManíaco: aumenta tudo. Aperte pré-flop, aumente com mãos fortes e pague mais com top pair. A oscilação será grande.\n\nRecreativo novo: características mistas e pouca noção de tamanho. Observe os showdowns.\n\nRótulo é hipótese, não sentença. Atualize com o que é mostrado. Um único showdown surpreendente diz algo; três do mesmo tipo dizem muito.",
     "keyPoints": [
      "Eixos: quantidade de mãos e agressividade",
      "Contra pagador: valor, sem blefes",
      "Contra nit: roube blinds e respeite aumentos",
      "Rótulo é hipótese e muda com evidência"
     ],
     "example": "Você aposta três vezes com A♣ Q♦ em Q♥ 8♠ 4♦ 6♣ 2♠. Contra um pagador, as três apostas são por valor. Contra um nit que pagou duas vezes, o river merece check ou aposta pequena, pois quase só sobram mãos melhores ou iguais. Se qualquer um dos dois aumenta no river, desista.",
     "commonMistake": "Tentar ensinar o pagador a desistir, com blefes cada vez maiores.",
     "quiz": [
      {
       "q": "Um jogador joga 55% das mãos e quase nunca aumenta. Qual o melhor plano?",
       "options": [
        "Blefar três vezes",
        "Slow play com tudo",
        "Apostar valor grande e evitar blefes",
        "Dar 4-bet blefe"
       ],
       "answer": 2,
       "why": "É o perfil do pagador."
      },
      {
       "q": "Um nit que nunca aumenta dá raise no seu bet do turn. Você tem top pair. Em geral:",
       "options": [
        "All-in",
        "Desistir",
        "Pagar sempre até o river",
        "Aumentar por valor"
       ],
       "answer": 1,
       "why": "A faixa de raise dele é dominada por mãos que vencem top pair."
      }
     ],
     "sources": [
      "Classificação clássica, presente em diversos livros e cursos"
     ]
    },
    {
     "id": "estatisticas",
     "title": "Estatísticas e tamanho de amostra",
     "body": "Programas de acompanhamento, quando permitidos pela sala, mostram estatísticas. As principais:\n\nVPIP: percentual de mãos em que a pessoa coloca dinheiro voluntariamente. PFR: percentual em que aumenta pré-flop. 3-bet: frequência com que reaumenta quando pode. Fold para c-bet: quanto desiste no flop. WTSD: quanto vai ao showdown depois de ver o flop. W$SD: quanto ganha lá.\n\nVPIP muito acima de PFR indica jogador passivo. Em mesas de seis, vencedores sólidos costumam ficar com VPIP na casa dos 20% e PFR poucos pontos abaixo; trate isso como referência larga.\n\nAmostra decide se o número significa algo. VPIP e PFR ganham utilidade em algumas dezenas de mãos, porque a oportunidade ocorre quase sempre. 3-bet precisa de centenas; situações de river, de milhares.\n\nVocê pode medir a incerteza. Para uma proporção p observada em n oportunidades, o erro padrão é a raiz de p × (1 − p) ÷ n. Um fold para c-bet de 50% em 20 oportunidades tem erro padrão de 11 pontos: o valor real pode estar perto de 30% ou de 70%.\n\nConfira a regra de cada sala: algumas proíbem esses programas ou limitam seu uso.",
     "keyPoints": [
      "VPIP e PFR se estabilizam primeiro",
      "VPIP muito maior que PFR: passivo",
      "Mostre sempre o número de oportunidades junto da estatística",
      "Verifique se a sala permite o programa"
     ],
     "example": "Um rival mostra VPIP 48 e PFR 6 em 80 mãos. O erro padrão do VPIP é de cerca de 5,6 pontos: mesmo com a margem, ele joga mãos demais. Já \"3-bet 0%\" em 12 oportunidades não prova nada: alguém que faz 3-bet 8% das vezes passaria 12 oportunidades sem nenhuma em 37% dos casos.",
     "commonMistake": "Tomar decisões por um número calculado em cinco oportunidades.",
     "quiz": [
      {
       "q": "VPIP 50 e PFR 5 indicam que tipo?",
       "options": [
        "Loose-passivo",
        "Tight-agressivo",
        "Nit",
        "Maníaco"
       ],
       "answer": 0,
       "why": "Joga muitas mãos e quase nunca aumenta."
      },
      {
       "q": "Fold para c-bet de 50% em 100 oportunidades. Qual o erro padrão aproximado?",
       "options": [
        "5 pontos",
        "1 ponto",
        "11 pontos",
        "25 pontos"
       ],
       "answer": 0,
       "why": "√(0,5 × 0,5 ÷ 100) = 0,05."
      }
     ],
     "sources": [
      "Erros calculados para este curso"
     ]
    }
   ]
  },
  {
   "id": "torneios",
   "title": "Torneios e sit-and-go",
   "level": "intermediário",
   "lessons": [
    {
     "id": "formatos",
     "title": "Cash, torneio ou sit-and-go",
     "body": "Cash game: fichas são dinheiro, os blinds são fixos e você sai quando quiser. Vantagens: horário flexível, stacks profundos, resultado mais estável do que em torneios e decisões avaliadas diretamente em dinheiro. Exige boa técnica pós-flop.\n\nTorneio (MTT): paga-se uma entrada e joga-se até perder tudo ou vencer. Os blinds sobem, então boa parte das decisões acontece com 10 a 40 bb. Os prêmios se concentram nas primeiras colocações, o que produz oscilação enorme: jogadores lucrativos podem passar centenas de torneios no negativo. Pede muitas horas seguidas.\n\nSit-and-go (SNG): torneio pequeno que começa quando enche. É rápido e excelente para treinar push/fold e ICM. As versões com prêmio sorteado têm oscilação maior.\n\nEscolha conforme sua agenda, seu perfil emocional e onde há adversários fracos. Para aprender fundamentos, cash de 100 bb em limites mínimos tem a vantagem de repetir as mesmas situações. Se você só tem noites longas uma ou duas vezes por semana, torneios cabem melhor.\n\nEscolha um formato principal por pelo menos três meses. Estudar os três ao mesmo tempo dilui a prática e mistura estratégias que diferem de verdade.",
     "keyPoints": [
      "Cash: estável e flexível, exige pós-flop",
      "MTT: prêmios concentrados e grande oscilação",
      "SNG: bom para push/fold e ICM",
      "Um formato principal por vez"
     ],
     "example": "SNG heads-up com entrada de R$ 10 + R$ 0,50 de taxa e prêmio de R$ 20. Para empatar é preciso vencer 10,50 ÷ 20 = 52,5% das partidas. Com 55% de vitórias, o retorno é 0,55 × 20 − 10,50 = R$ 0,50 por partida, ou 4,8% do investido.",
     "commonMistake": "Escolher o formato pelo prêmio máximo e não pelo tempo, banca e nível dos adversários.",
     "quiz": [
      {
       "q": "SNG heads-up de R$ 10 + R$ 0,50. Qual a taxa de vitória de empate?",
       "options": [
        "50%",
        "55%",
        "47,5%",
        "52,5%"
       ],
       "answer": 3,
       "why": "10,50 ÷ 20 = 52,5%."
      },
      {
       "q": "Qual formato costuma ter a maior oscilação de resultados?",
       "options": [
        "Cash de 100 bb",
        "SNG heads-up",
        "Torneios com muitos jogadores",
        "Todos iguais"
       ],
       "answer": 2,
       "why": "O prêmio fica concentrado em poucas posições no topo."
      }
     ],
     "sources": [
      "Conhecimento geral do jogo"
     ]
    },
    {
     "id": "fases",
     "title": "Fases do torneio e profundidade do stack",
     "body": "Seu plano muda com a quantidade de big blinds, mais do que com a fase.\n\nAcima de 50 bb: jogo parecido com cash. Mãos que fazem nuts têm valor. Evite arriscar o torneio com um par em pote enorme no começo.\n\nDe 25 a 50 bb: aberturas menores, perto de 2 a 2,3 bb. A 3-bet deve considerar se você aceita o all-in depois. Pares pequenos perdem implied odds.\n\nDe 15 a 25 bb: aparece o reshove, um all-in sobre a abertura de outro jogador. Ele usa a fold equity contra quem abre muito. Mãos com ás, pares médios e figuras do mesmo naipe são boas.\n\nDe 10 bb para baixo: prefira all-in ou fold na maioria das posições. Um aumento comum compromete parte grande do stack e dá ao rival a chance de pressionar.\n\nAs antes aumentam o prêmio por roubar. Com ante de 1 bb, o pote inicial sobe de 1,5 para 2,5 bb: uma abertura de 2,2 bb passa a precisar de 46,8% de sucesso para empatar, contra 59,5% sem ante.\n\nSobreviver tem valor, mas esperar demais também custa. Uma volta de nove lugares com ante consome 2,5 bb de cada jogador.",
     "keyPoints": [
      "A profundidade do stack comanda o plano",
      "15 a 25 bb: use reshove contra quem abre muito",
      "10 bb ou menos: all-in ou fold como base",
      "Antes aumentam o incentivo para roubar"
     ],
     "example": "Você tem 18 bb no BB. O botão, agressivo, abre 2,2 bb. Com A♣ 8♣, o reshove coloca pressão em muitas mãos que ele abriu e ainda tem equity razoável quando pago. Com 45 bb, o all-in arriscaria demais para ganhar pouco: pague ou faça uma 3-bet normal.",
     "commonMistake": "Esperar mão forte até ficar com 4 bb, quando seu all-in já não faz ninguém desistir.",
     "quiz": [
      {
       "q": "Há ante e o pote inicial é 2,5 bb. Você abre 2,2 bb. Que frequência de fold empata sem contar equity?",
       "options": [
        "59,5%",
        "46,8%",
        "33,3%",
        "50%"
       ],
       "answer": 1,
       "why": "2,2 ÷ 4,7 = 46,8%."
      },
      {
       "q": "Qual faixa de stack combina melhor com o reshove?",
       "options": [
        "80 a 100 bb",
        "15 a 25 bb",
        "1 a 3 bb",
        "50 a 70 bb"
       ],
       "answer": 1,
       "why": "Há fichas para fazer o rival desistir sem arriscar demais."
      }
     ],
     "sources": [
      "Leitura indicada: Harrington on Hold'em (zonas de stack associadas a Harrington)"
     ]
    },
    {
     "id": "icm",
     "title": "ICM: fichas não são dinheiro",
     "body": "Em torneio com vários prêmios, dobrar suas fichas não dobra seu valor em dinheiro. O ICM (Independent Chip Model) estima esse valor: a chance de ficar em primeiro é proporcional às fichas; removido o vencedor, repete-se a conta para o segundo, e assim por diante.\n\nA consequência é que as fichas perdidas valem mais do que as ganhas. Então um all-in que empataria em fichas perde em dinheiro. A equity extra exigida se chama prêmio de risco (risk premium).\n\nA pressão varia. Ela é maior quando há jogadores com poucas fichas prestes a cair, quando seu rival pode eliminar você e quando o próximo salto de prêmio é grande. É menor contra quem tem poucas fichas, porque perder não elimina você.\n\nIsso cria uma assimetria: ir all-in é melhor do que pagar all-in. Quem empurra pode ganhar sem disputa; quem paga precisa vencer. Stacks grandes devem pressionar stacks médios; stacks médios devem evitar confrontos com os grandes.\n\nO ICM não leva em conta habilidade, posição nem o aumento próximo dos blinds. É um modelo, e continua sendo melhor referência do que contar fichas perto da premiação.",
     "keyPoints": [
      "Dobrar fichas não dobra o valor em dinheiro",
      "Pagar all-in exige mais equity que empurrar",
      "Stack médio sofre a maior pressão",
      "ICM ignora habilidade e blinds futuros"
     ],
     "example": "Restam quatro jogadores com 2.500 fichas cada; prêmios de 50, 30 e 20. Cada um vale 25. Se você paga um all-in e ganha, passa a 5.000 contra 2.500 e 2.500, valendo 38,33; se perde, vale 0. Precisa de 25 ÷ 38,33 = 65,2% de equity, enquanto pela conta de fichas bastariam 50%. AKo contra 22 (47%) ou mesmo AK contra AQ (74%) mudam totalmente de figura.",
     "commonMistake": "Pagar all-in na bolha com \"tenho 55%, é lucrativo\" quando a exigência real passa de 60%.",
     "quiz": [
      {
       "q": "No exemplo da lição (quatro stacks iguais, prêmios 50/30/20), qual equity é necessária para pagar o all-in, ignorando blinds?",
       "options": [
        "Cerca de 65%",
        "50%",
        "Cerca de 55%",
        "Cerca de 80%"
       ],
       "answer": 0,
       "why": "25 ÷ 38,33 = 65,2%."
      },
      {
       "q": "Stacks 5.000, 3.000 e 2.000; prêmios 50, 30, 20. O líder tem 50% das fichas. Quanto ele vale por ICM?",
       "options": [
        "50",
        "45",
        "33,3",
        "Cerca de 38,4"
       ],
       "answer": 3,
       "why": "0,5 × 50 + chance de segundo × 30 + chance de terceiro × 20 = 38,4."
      },
      {
       "q": "Por que empurrar all-in costuma ser melhor do que pagar?",
       "options": [
        "Porque a mão melhora",
        "Porque o ICM só vale para quem paga",
        "Quem empurra também ganha quando todos desistem",
        "Porque o prêmio dobra"
       ],
       "answer": 2,
       "why": "A fold equity só existe para quem aposta."
      }
     ],
     "sources": [
      "ICM calculado para este curso; leitura indicada: Dara O'Kearney e Barry Carter, Endgame Poker Strategy: The ICM Book"
     ]
    },
    {
     "id": "push-fold",
     "title": "Push/fold com stack curto",
     "body": "Com poucos blinds, o jogo se simplifica a ponto de poder ser resolvido. Para SB contra BB, sem ante, em fichas (sem ICM), calculamos o equilíbrio para este curso. Percentual de mãos que o SB empurra e que o BB paga:\n\n5 bb: empurra cerca de 71%, paga cerca de 62%.\n8 bb: 62% e 44%.\n10 bb: 58% e 37%.\n12 bb: 52% e 33%.\n15 bb: 45% e 28%.\n\nCom 10 bb, o SB empurra todos os pares, todos os ases, todos os reis e grande parte das mãos conectadas ou do mesmo naipe. O BB paga com todos os pares, todos os ases, K5o ou melhor, qualquer rei do mesmo naipe e as melhores damas e valetes.\n\nEssas faixas valem para um único adversário. De outras posições há mais jogadores para acordar com mão forte, e a faixa encolhe bastante. Perto dos prêmios, o BB deve pagar muito menos (ICM), o que permite ao SB empurrar ainda mais.\n\nAjuste ao rival: se ele paga pouco, empurre mais; se paga demais, corte as piores mãos e mantenha as que têm equity. A partir de uns 12 a 15 bb, aumentos pequenos e limps passam a competir com o all-in.",
     "keyPoints": [
      "SB com 10 bb: cerca de 58% de all-in",
      "BB com 10 bb: cerca de 37% de call",
      "Mais jogadores atrás: faixa bem menor",
      "ICM reduz calls mais do que reduz all-ins"
     ],
     "example": "O SB empurra 10 bb e você está no BB com K♦ 6♣. Você paga 9 bb para disputar 20: precisa de 45%. K6o está dentro da faixa de call do equilíbrio. Na bolha de um torneio, com jogadores mais curtos em outras mesas, a mesma mão normalmente vira fold.",
     "commonMistake": "Usar a tabela de SB contra BB para dar all-in de UTG com oito jogadores atrás.",
     "quiz": [
      {
       "q": "O SB vai all-in de 10 bb no total. Quanto de equity o BB precisa em fichas, sem ante?",
       "options": [
        "50%",
        "40%",
        "45%",
        "33%"
       ],
       "answer": 2,
       "why": "Paga 9 para disputar 20: 45%."
      },
      {
       "q": "SB contra BB, 10 bb, sem ante e sem ICM: A2 de naipes diferentes no SB é:",
       "options": [
        "Fold",
        "All-in",
        "Limp obrigatório",
        "Call"
       ],
       "answer": 1,
       "why": "No cálculo do equilíbrio, todos os ases são all-in com 10 bb."
      },
      {
       "q": "Perto da premiação, o que muda para quem paga all-in?",
       "options": [
        "Deve pagar com menos mãos",
        "Deve pagar com mais mãos",
        "Nada muda",
        "Deve pagar com qualquer par"
       ],
       "answer": 0,
       "why": "O prêmio de risco exige mais equity."
      }
     ],
     "sources": [
      "Equilíbrio calculado para este curso (duas pessoas, sem ante, fichas; equities por simulação)"
     ]
    },
    {
     "id": "bolha",
     "title": "A bolha",
     "body": "Bolha é o período pouco antes da premiação. Cair ali vale zero, e sobreviver alguns minutos garante dinheiro. O comportamento da mesa muda, e é daí que vem a oportunidade.\n\nSe você tem stack grande: abra mais, principalmente contra stacks médios, que têm muito a perder. Evite entrar em confrontos caros com outro stack grande. Diminua a pressão sobre quem está com 2 ou 3 bb e será obrigado a pagar.\n\nSe tem stack médio: é a posição mais incômoda. Evite pagar all-ins de quem pode eliminar você; roube de quem está em situação parecida e tem medo de cair. Desista de mãos que seriam call fácil em outra fase.\n\nSe tem stack curto: veja quantos estão mais curtos que você. Com vários à beira de cair, dá para esperar. Se você é o mais curto e os blinds chegam, empurre antes de perder toda a fold equity.\n\nNão jogue apenas para \"entrar no dinheiro\". A maior parte do valor está nas primeiras posições. O equilíbrio é usar a pressão a seu favor sem se tornar o jogador que todos roubam. Em satélites é diferente: se todos os prêmios são iguais, sobreviver é tudo, e desistir até de AA pode ser correto em casos extremos.",
     "keyPoints": [
      "Stack grande pressiona stack médio",
      "Stack médio evita quem pode eliminá-lo",
      "Stack curto observa quem cai antes",
      "Satélite: prêmios iguais mudam tudo"
     ],
     "example": "Faltam dois para a premiação. Você tem 40 bb, o BB tem 22 bb e há três jogadores com menos de 5 bb. Todos desistem até você no botão: abra com uma faixa ampla. O BB arrisca seu torneio a cada confronto, enquanto você sobrevive se perder.",
     "commonMistake": "Dar call de all-in com 25 bb e A♥ J♣ contra o líder, tendo três jogadores com 3 bb na mesa.",
     "quiz": [
      {
       "q": "Quem deve sofrer mais pressão do stack grande na bolha?",
       "options": [
        "O jogador com 1 bb",
        "O outro stack grande",
        "Ninguém",
        "O stack médio que ainda pode esperar os curtos caírem"
       ],
       "answer": 3,
       "why": "Ele tem mais a perder em dinheiro."
      },
      {
       "q": "Satélite com 10 vagas iguais e 11 jogadores. Você tem o maior stack, muito acima da média. Um all-in do segundo maior stack chega até você, que tem AA. O que considerar?",
       "options": [
        "Pagar é sempre correto",
        "O ICM não vale em satélite",
        "Pagar porque dobra o prêmio",
        "Desistir pode ser correto, pois a vaga já está quase garantida"
       ],
       "answer": 3,
       "why": "Ficar com mais fichas não aumenta o prêmio; perder pode custar a vaga."
      }
     ],
     "sources": [
      "Leitura indicada: O'Kearney e Carter, Poker Satellite Strategy"
     ]
    },
    {
     "id": "mesa-final",
     "title": "Mesa final",
     "body": "Na mesa final, cada eliminação aumenta o prêmio mínimo de quem fica. A diferença entre as posições costuma ser grande: é onde um erro custa mais dinheiro em todo o torneio.\n\nAntes de começar, anote três coisas: os prêmios de cada colocação, os stacks em big blinds e quem está sentado depois de você. O líder à sua esquerda reduz suas aberturas; stacks médios à esquerda permitem ampliar.\n\nCom o maior stack, pressione os médios enquanto existem curtos. Com stack médio, a prioridade é não duelar com o líder sem mão muito forte. Com stack curto, procure o all-in em que você é o primeiro a entrar; cair em seguida custa menos do que custaria ao médio.\n\nConforme a mesa encolhe, as mãos ganham valor, porque os blinds chegam mais rápido e há menos adversários. No heads-up, o ICM desaparece: só resta uma diferença de prêmio em disputa, e as fichas voltam a valer proporcionalmente. Seja agressivo, abra muitas mãos no botão (que também é o SB) e pague mais.\n\nAcordos (deals) por ICM são comuns. Confira os números. Aceitar para reduzir oscilação é uma escolha pessoal legítima, ainda mais se o valor for grande para sua banca.",
     "keyPoints": [
      "Anote prêmios, stacks e posições dos rivais",
      "Stack médio evita o líder",
      "No heads-up não há pressão de ICM",
      "Confira os números antes de aceitar acordo"
     ],
     "example": "Três jogadores com 6.000, 3.000 e 1.000 fichas, prêmios de 50, 30 e 20. Por ICM: 41,2; 33,8; 24,9. O líder tem 60% das fichas, mas 41,2% do prêmio total. O menor já vale mais que os 20 garantidos.",
     "commonMistake": "Jogar por orgulho contra o líder com stack médio, tendo um jogador de 3 bb prestes a cair.",
     "quiz": [
      {
       "q": "Em heads-up pelo título, como fica o ICM?",
       "options": [
        "Fica mais forte",
        "Obriga a desistir mais",
        "Deixa de afetar: fichas valem proporcionalmente",
        "Só afeta o líder"
       ],
       "answer": 2,
       "why": "O segundo prêmio já está garantido para ambos; disputa-se apenas a diferença."
      },
      {
       "q": "Três jogadores, stacks de 6.000, 3.000 e 1.000, prêmios 50/30/20. O líder tem 60% das fichas. Sua fatia do prêmio por ICM é:",
       "options": [
        "Exatamente 60%",
        "Menor que 60%",
        "Maior que 60%",
        "50%"
       ],
       "answer": 1,
       "why": "A maior colocação paga só 50% do total, e todos têm ao menos 20 garantidos."
      }
     ],
     "sources": [
      "ICM calculado para este curso; leitura indicada: Endgame Poker Strategy: The ICM Book"
     ]
    },
    {
     "id": "pko",
     "title": "Torneios com recompensa (PKO)",
     "body": "Nos torneios knockout progressivos, parte da entrada vira uma recompensa sobre cada jogador. Ao eliminar alguém, você recebe metade da recompensa em dinheiro e a outra metade se soma à sua cabeça. Confira a divisão exata da sala.\n\nA recompensa tem valor e pode ser convertida em fichas para as contas. No início, com metade da entrada indo para recompensas, a fatia de prêmios comum corresponde ao stack inicial. Como você recebe na hora metade da recompensa, eliminar alguém de recompensa inicial vale aproximadamente meio stack inicial em fichas.\n\nIsso barateia os calls quando você tem mais fichas que o rival. Você paga mais solto contra quem pode eliminar e empurra esperando mais calls. Se o rival tem mais fichas, a recompensa dele não está em jogo para você nesta mão; a sua está para ele.\n\nCom o tempo, as fichas em jogo por pessoa crescem e a conversão muda. Recompensa inicial vale cada vez menos fichas relativas; recompensas acumuladas podem valer muito. Perto da premiação e na mesa final, a recompensa e a pressão do ICM puxam em sentidos opostos.",
     "keyPoints": [
      "Você só ganha a recompensa se cobrir o rival",
      "Recompensa imediata funciona como dinheiro extra no pote",
      "No início, vale cerca de meio stack inicial",
      "ICM e recompensa puxam em sentidos opostos"
     ],
     "example": "Primeiro nível, stack inicial de 10.000. O rival vai all-in de 10.000, você cobre e há 1.500 de blinds e antes. Sem recompensa: 10.000 ÷ 21.500 = 46,5%. Contando 5.000 de recompensa: 10.000 ÷ 26.500 = 37,7%. A diferença transforma várias mãos em call.",
     "commonMistake": "Pagar solto por causa da recompensa contra um rival com mais fichas que você.",
     "quiz": [
      {
       "q": "No exemplo, a recompensa imediata vale 5.000 fichas. Qual a equity necessária para pagar 10.000 em um pote de 11.500?",
       "options": [
        "37,7%",
        "46,5%",
        "50%",
        "30%"
       ],
       "answer": 0,
       "why": "10.000 ÷ (11.500 + 10.000 + 5.000) = 37,7%."
      },
      {
       "q": "Quando você pode ganhar a recompensa de um rival em um all-in?",
       "options": [
        "Quando seu stack é igual ou maior que o dele",
        "Sempre",
        "Quando ele tem mais fichas",
        "Só na mesa final"
       ],
       "answer": 0,
       "why": "É preciso eliminá-lo."
      }
     ],
     "sources": [
      "Conversão aproximada, calculada para este curso; leitura indicada: O'Kearney e Carter, PKO Poker Strategy"
     ]
    }
   ]
  },
  {
   "id": "negocio",
   "title": "Poker como projeto: banca, sala e números",
   "level": "intermediário",
   "lessons": [
    {
     "id": "rake",
     "title": "Rake: o adversário invisível",
     "body": "Rake é a taxa da sala. No cash, é um percentual do pote com um teto; muitas salas não cobram quando não há flop. Em torneios, vem somada à entrada. Os valores variam por sala e limite: consulte a tabela oficial antes de jogar.\n\nMeça em bb/100. Se você paga em média 0,08 bb de rake por mão, são 8 bb/100. Um jogador que venceria por 10 bb/100 antes da taxa fica com 2. Nos limites mínimos a taxa costuma ser proporcionalmente mais pesada, porque o teto raramente é atingido.\n\nRakeback e recompensas devolvem parte dessa taxa. Se você paga 8 bb/100 e recebe 25% de volta, recupera 2 bb/100. Isso pode ser a diferença entre perder e ganhar. Mas não escolha a sala apenas pelo bônus: adversários fracos valem mais.\n\nAjustes: abra menos nas primeiras posições, desista das piores defesas de blind, prefira 3-bet a call quando estiver perto e evite potes pequenos sem propósito.\n\nEm torneio, a taxa é um percentual da entrada. Em R$ 10 + R$ 1, ela é 10% sobre o prêmio e 9,1% do que você gasta. Estruturas muito rápidas reduzem o tempo para sua vantagem aparecer e, assim, o retorno possível.",
     "keyPoints": [
      "Conte a taxa em bb/100",
      "O rake pesa mais em limites mínimos",
      "Rakeback é parte do resultado",
      "Prefira 3-bet a calls marginais"
     ],
     "example": "Em 50.000 mãos de blinds R$ 0,05/R$ 0,10, uma taxa média de 8 bb/100 soma 4.000 bb, ou R$ 400. Com ganho final de 3 bb/100, você lucra 1.500 bb, ou R$ 150. A sala ganhou mais do que você.",
     "commonMistake": "Comemorar um bônus sem calcular quanto de rake é preciso pagar para liberá-lo.",
     "quiz": [
      {
       "q": "Você paga 6 bb/100 de rake e recebe 30% de volta. Quanto recupera?",
       "options": [
        "0,6 bb/100",
        "3 bb/100",
        "30 bb/100",
        "1,8 bb/100"
       ],
       "answer": 3,
       "why": "6 × 0,30 = 1,8."
      },
      {
       "q": "Torneio de R$ 20 + R$ 2. Que percentual do seu gasto é taxa?",
       "options": [
        "10%",
        "2%",
        "9,1%",
        "20%"
       ],
       "answer": 2,
       "why": "2 ÷ 22 = 9,1%."
      }
     ],
     "sources": [
      "Exemplos numéricos ilustrativos; confira as taxas reais da sala"
     ]
    },
    {
     "id": "selecao",
     "title": "Seleção de mesas e adversários",
     "body": "Seu lucro vem da diferença entre você e os adversários. Um jogador mediano em mesa fácil ganha mais que um ótimo jogador cercado de especialistas. Escolher bem é uma habilidade, tão real quanto saber blefar.\n\nProcure mesas com jogadores que entram em muitos potes, pagam muito e têm stacks incompletos ou diferentes. Se o lobby mostra percentual de jogadores por flop e pote médio, valores altos costumam indicar jogo solto.\n\nO lugar importa. Prefira o jogador fraco à sua direita, para agir depois dele, e o jogador agressivo e competente também à direita, quando possível. Se tiver um forte à esquerda, abra menos ou troque.\n\nDefina regras de saída: a mesa ficou sem jogador fraco; você está cansado; está distraído; perdeu a capacidade de explicar suas decisões. Sair porque está ganhando não é estratégia, e continuar só para recuperar também não.\n\nHorário e formato contam. Noites e fins de semana em geral reúnem mais recreativos, mas confirme com seus dados. Muitas mesas ao mesmo tempo aumentam o volume e pioram as decisões; comece com uma ou duas.\n\nRespeite as regras da sala. Algumas limitam a escolha de lugares ou usam mesas anônimas e de troca rápida; nelas, a seleção se resume a horário, limite e formato.",
     "keyPoints": [
      "Lucro vem da diferença de nível",
      "Jogador fraco à sua direita",
      "Saia por qualidade da mesa e do seu jogo, não por resultado",
      "Comece com uma ou duas mesas"
     ],
     "example": "Mesa A: cinco regulares, VPIP médio 22. Mesa B: dois jogadores com VPIP acima de 45, e há um lugar livre logo à esquerda de um deles. Sente na B, mesmo que o pote médio seja parecido.",
     "commonMistake": "Ficar em uma mesa difícil por orgulho ou por preguiça de procurar outra.",
     "quiz": [
      {
       "q": "Onde é melhor ter o jogador recreativo que joga muitas mãos?",
       "options": [
        "À sua esquerda",
        "À sua direita",
        "Na sua frente, tanto faz",
        "Em outra mesa"
       ],
       "answer": 1,
       "why": "Você age depois dele e pode isolá-lo em posição."
      },
      {
       "q": "Qual é um bom motivo para sair da mesa?",
       "options": [
        "Você está ganhando",
        "O jogador fraco saiu e restaram regulares fortes",
        "Você perdeu um all-in justo",
        "Quer mudar a sorte"
       ],
       "answer": 1,
       "why": "A expectativa da mesa mudou."
      }
     ],
     "sources": [
      "Prática geral de jogadores profissionais"
     ]
    },
    {
     "id": "banca",
     "title": "Gestão de banca",
     "body": "Banca é o dinheiro separado só para o poker, que pode ser perdido sem afetar contas, família ou reservas. Ela existe para que a oscilação normal não tire você do jogo.\n\nReferências prudentes: cash, 40 a 50 entradas de 100 bb; SNG, 50 a 100 entradas; torneios com muitos jogadores, 100 a 200 entradas ou mais. Se seu resultado ainda não foi comprovado, fique no lado conservador.\n\nUm modelo aproximado estima o risco de quebrar: e elevado a (−2 × ganho × banca ÷ desvio²), com ganho e desvio medidos por 100 mãos. Com desvio de 90 bb/100:\n\nGanho de 5 bb/100: 25 entradas, risco de 4,6%; 50 entradas, 0,2%.\nGanho de 2 bb/100: 25 entradas, 29%; 50 entradas, 8,5%.\n\nPara quem não tem ganho positivo, nenhuma banca é suficiente: o risco no longo prazo é 100%.\n\nEscreva regras antes: suba de limite com, por exemplo, 50 entradas do novo limite e amostra positiva; desça sem discussão quando cair para 30 do limite atual. Descer é uma proteção, não um fracasso.\n\nNunca use crédito, reserva de emergência ou dinheiro de compromissos. Defina um limite mensal de depósito. Se você precisar esconder perdas ou jogar para recuperá-las, pare e procure ajuda.",
     "keyPoints": [
      "Separe o dinheiro do poker do dinheiro da vida",
      "Cash: 40 a 50 entradas; torneios: 100 a 200 ou mais",
      "Regras de subir e descer escritas antes",
      "Sem ganho comprovado, não há banca segura"
     ],
     "example": "Com R$ 500 de banca e 50 entradas, o limite adequado tem entrada de R$ 10: blinds R$ 0,05/R$ 0,10. Se a banca cair para R$ 300 (30 entradas), desça para blinds R$ 0,02/R$ 0,05, em que R$ 300 representam 60 entradas de R$ 5.",
     "commonMistake": "Subir de limite para recuperar mais rápido o que perdeu.",
     "quiz": [
      {
       "q": "Com banca de R$ 1.000 e regra de 50 entradas de 100 bb, qual o maior blind permitido?",
       "options": [
        "R$ 0,10/R$ 0,20",
        "R$ 0,50/R$ 1",
        "R$ 0,25/R$ 0,50",
        "R$ 1/R$ 2"
       ],
       "answer": 0,
       "why": "1.000 ÷ 50 = R$ 20 por entrada; 100 bb de R$ 0,20."
      },
      {
       "q": "Para um jogador com ganho esperado negativo, qual banca elimina o risco de quebrar?",
       "options": [
        "100 entradas",
        "500 entradas",
        "20 entradas",
        "Nenhuma"
       ],
       "answer": 3,
       "why": "Com expectativa negativa, jogar para sempre leva a banca a zero."
      },
      {
       "q": "Sua banca caiu abaixo da regra de descida. O que fazer?",
       "options": [
        "Depositar escondido",
        "Subir para recuperar",
        "Descer de limite",
        "Jogar mais mesas"
       ],
       "answer": 2,
       "why": "A regra existe para o momento em que é difícil cumpri-la."
      }
     ],
     "sources": [
      "Modelo de risco de ruína por aproximação normal; leitura indicada: Chen e Ankenman, The Mathematics of Poker"
     ]
    },
    {
     "id": "variancia",
     "title": "Variância e o que os resultados dizem",
     "body": "Variância é a dispersão dos resultados em torno da média. No poker ela é grande em relação ao ganho, então poucas sessões dizem quase nada sobre seu nível.\n\nSuponha um bom jogador que ganha 5 bb/100 com desvio de 90 bb/100. Em 10.000 mãos, ele espera ganhar 500 bb, com desvio de 900: tem cerca de 29% de chance de estar perdendo. Em 50.000, cerca de 11%. Em 100.000, cerca de 4%.\n\nO caminho inverso também vale. Um jogador perdedor pode ter semanas excelentes. Por isso não use o gráfico de um mês para decidir se deve subir, largar o emprego ou mudar de estratégia.\n\nO que fazer: anote mãos jogadas e não apenas dinheiro; calcule o intervalo provável do seu resultado; acompanhe indicadores de qualidade, como erros por sessão revisada. O resultado ajustado por all-in elimina uma parte do acaso, mas não toda.\n\nO intervalo de 95% é ganho observado ± 1,96 × desvio ÷ √(mãos ÷ 100). Com 20.000 mãos e desvio de 90, são ± 12,5 bb/100. Um resultado de +6 é compatível tanto com um ótimo jogador quanto com um perdedor.\n\nEm torneios, a dispersão é ainda maior. Pense em centenas ou milhares de torneios antes de concluir algo.",
     "keyPoints": [
      "10.000 mãos: um bom jogador perde em cerca de 29% dos casos",
      "O intervalo diminui com a raiz do número de mãos",
      "Avalie processo e amostra juntos",
      "Torneios exigem amostras muito maiores"
     ],
     "example": "Você jogou 20.000 mãos a +6 bb/100. O intervalo aproximado é de −6,5 a +18,5. É animador, mas não comprova que você ganha. A 100.000 mãos com o mesmo +6, o intervalo é ± 5,6: de +0,4 a +11,6. Só então o sinal fica razoável.",
     "commonMistake": "Concluir que o site é manipulado após uma sequência ruim, ou que já é profissional após uma sequência boa.",
     "quiz": [
      {
       "q": "Ganho de 5 bb/100 e desvio de 90. Qual o resultado esperado em 10.000 mãos e seu desvio?",
       "options": [
        "+500 bb, com desvio de 90 bb",
        "+5.000 bb, com desvio de 900 bb",
        "+500 bb, com desvio de 900 bb",
        "+50 bb, com desvio de 90 bb"
       ],
       "answer": 2,
       "why": "São 100 blocos: média 5 × 100; desvio 90 × √100."
      },
      {
       "q": "Para reduzir pela metade a margem de erro, quantas vezes mais mãos são necessárias?",
       "options": [
        "2 vezes",
        "4 vezes",
        "8 vezes",
        "1,5 vez"
       ],
       "answer": 1,
       "why": "A margem cai com a raiz quadrada da amostra."
      }
     ],
     "sources": [
      "Probabilidades calculadas para este curso, com distribuição normal e valores ilustrativos"
     ]
    }
   ]
  },
  {
   "id": "mental-estudo",
   "title": "Mente, estudo e evolução",
   "level": "todos os níveis",
   "lessons": [
    {
     "id": "tilt",
     "title": "Tilt: reconhecer, interromper, corrigir",
     "body": "Tilt é qualquer estado emocional que piora suas decisões. Nem sempre é raiva. Pode ser desespero para recuperar, excesso de confiança, tédio, cansaço ou medo de perder o que ganhou.\n\nDescubra seu padrão. Depois das sessões, registre: o que aconteceu, o que sentiu no corpo, o que pensou e que decisão mudou. Em poucas semanas aparecem gatilhos repetidos, e o primeiro sinal costuma surgir antes do erro grande.\n\nTenha um protocolo curto. Ao notar o sinal: pare de abrir mesas novas, respire por um minuto, diga em voz alta o motivo da sua próxima decisão. Se não conseguir, termine a mão e saia. Um limite de perda, como três entradas por sessão, protege nos dias em que você não perceber.\n\nA correção acontece fora da mesa. Muitos gatilhos vêm de crenças erradas: \"eu deveria ganhar com AA\", \"ele não pode pagar com isso\". AA perde cerca de 19% das vezes para KK em all-in pré-flop, e o rival que paga mal é a fonte do seu lucro.\n\nCuide da base: sono, alimentação, horário de término definido e nenhum álcool ao jogar a sério. E mantenha a distinção entre hobby e compulsão. Se o jogo prejudica sono, trabalho, família ou dinheiro, procure apoio profissional.",
     "keyPoints": [
      "Tilt inclui euforia, tédio e cansaço",
      "Registre gatilhos e o primeiro sinal",
      "Defina um limite de perda antes de começar",
      "Corrija crenças fora da mesa"
     ],
     "example": "Você perde AA para KK e, em seguida, abre Q♦ 8♣ de UTG. Esse é o sinal. O protocolo: não abra novas mesas, termine a órbita só com sua faixa padrão, faça pausa de dez minutos e decida por escrito se volta.",
     "commonMistake": "Achar que não entra em tilt porque não grita: jogar mais solto em silêncio também é tilt.",
     "quiz": [
      {
       "q": "Qual destas situações também é tilt?",
       "options": [
        "Jogar mãos ruins por euforia após ganhar muito",
        "Fazer uma pausa programada",
        "Desistir de top pair com um bom motivo",
        "Trocar de mesa por adversários fracos"
       ],
       "answer": 0,
       "why": "Qualquer emoção que piora a decisão conta."
      },
      {
       "q": "AA contra KK, all-in pré-flop. Com que frequência AA perde, aproximadamente?",
       "options": [
        "5%",
        "35%",
        "50%",
        "19%"
       ],
       "answer": 3,
       "why": "Na simulação do curso, AA tem cerca de 81%."
      }
     ],
     "sources": [
      "Leitura indicada: Jared Tendler, The Mental Game of Poker"
     ]
    },
    {
     "id": "rotina",
     "title": "Rotina de estudo que cabe na semana",
     "body": "Melhorar pede repetição com retorno, não apenas assistir a vídeos. Uma proporção inicial razoável é de uma hora de estudo para cada duas de jogo. Se você joga pouco, até metade do tempo pode ser estudo.\n\nTrabalhe um tema por semana, ligado às situações mais frequentes ou mais caras: primeiro pré-flop, depois c-bet em potes simples, defesa do BB, turn e river. Situações raras ficam para depois.\n\nModelo de cinco horas semanais: uma hora de lição e perguntas; uma hora de treino na mesa virtual com aquele tema; duas horas de jogo com uma ou duas mesas; uma hora de revisão das mãos marcadas.\n\nEstude ativamente. Antes de ver a resposta, escreva a sua e o motivo. Explique em voz alta. Refaça as perguntas que errou depois de um dia, de uma semana e de um mês. Ao assistir a um profissional, pause antes da ação dele e decida você.\n\nTransforme cada aprendizado em uma regra curta para usar na mesa: \"contra raise no river de jogador passivo, desisto de um par\". No máximo três regras por semana.\n\nFerramentas úteis: calculadora de equity, treinador de faixas e, mais tarde, solver. Use-as sempre fora do jogo; ajuda em tempo real costuma ser proibida.",
     "keyPoints": [
      "Um tema por semana",
      "Uma hora de estudo para cada duas de jogo",
      "Responda antes de ver a solução",
      "Até três regras práticas por semana"
     ],
     "example": "Semana da defesa do BB. Segunda: lição e faixas. Terça: 60 mãos de BB contra BTN na mesa virtual. Quinta e sábado: uma hora de jogo cada. Domingo: revisar dez mãos de BB, separar as que desistiu sem motivo e escrever a regra da próxima semana.",
     "commonMistake": "Consumir horas de vídeo sem testar nada nem medir se o erro diminuiu.",
     "quiz": [
      {
       "q": "Qual atividade tende a fixar melhor o aprendizado?",
       "options": [
        "Assistir em velocidade dupla",
        "Ler dez temas no mesmo dia",
        "Copiar tabelas sem perguntar por quê",
        "Decidir antes de ver a resposta e justificar"
       ],
       "answer": 3,
       "why": "Tentar lembrar e receber correção é mais eficaz do que consumo passivo."
      },
      {
       "q": "Por onde um iniciante deve começar?",
       "options": [
        "Overbets raras no river",
        "Heads-up de alto valor",
        "Decisões pré-flop, que ocorrem em toda mão",
        "Blefes com quatro apostas"
       ],
       "answer": 2,
       "why": "Frequência multiplica o valor de cada correção."
      }
     ],
     "sources": [
      "Método proposto para este curso"
     ]
    },
    {
     "id": "revisao",
     "title": "Revisão após a sessão",
     "body": "A revisão transforma mãos jogadas em melhoria. Faça-a com a cabeça fria, no dia seguinte se preciso. Durante o jogo, apenas marque as mãos de dúvida.\n\nEscolha cinco a dez mãos: as que geraram dúvida, os maiores potes ganhos e perdidos e alguns potes pequenos comuns. Olhar só as derrotas esconde erros em mãos que deram certo.\n\nAnalise na ordem da ação. Pré-flop: a mão estava na faixa da posição? Flop: qual a faixa de cada um, quem tem vantagem, o que o tamanho pretendia? Turn: o que a carta mudou? River: quais combinações pagam, desistem ou blefam? Faça a conta de pot odds.\n\nDecida o rótulo antes de olhar as cartas do rival: decisão boa, duvidosa ou ruim. Depois classifique a causa: falta de conhecimento, atenção, emoção ou estimativa errada sobre o adversário. Cada causa pede um remédio diferente.\n\nMantenha um registro com data, situação, erro, custo estimado e regra. Uma vez por mês, conte os erros por tema. Os dois mais frequentes viram o plano do mês seguinte.\n\nNão inclua resultados no julgamento. E não conclua que há um padrão a partir de duas mãos.",
     "keyPoints": [
      "Revise ganhos, perdas e dúvidas",
      "Rotule a decisão antes de ver a mão do rival",
      "Classifique a causa do erro",
      "Os dois erros mais frequentes viram o plano do mês"
     ],
     "example": "Mão: BB com K♣ T♣ contra BTN, flop K♥ 7♠ 4♦, check e call. Turn 2♣, check e call de dois terços. River 9♠, aposta de pote. Preço: 33,3%. Que blefes ele tem? QJ, JT e T8 que não formaram nada. Que valor? AK, KQ, KJ, trincas. O rival é passivo? Então o fold é bom. Rótulo: estimativa sobre o adversário. Regra: contra passivo, top pair com kicker médio paga duas apostas, não três.",
     "commonMistake": "Mandar a mão para alguém já contando o resultado: isso contamina qualquer resposta.",
     "quiz": [
      {
       "q": "Quando avaliar se sua decisão foi boa?",
       "options": [
        "Só depois de saber quem ganhou",
        "Antes de considerar a mão mostrada pelo rival",
        "Apenas se perdeu",
        "Durante a mão seguinte"
       ],
       "answer": 1,
       "why": "Evita que o resultado influencie o julgamento."
      },
      {
       "q": "Quais mãos escolher para revisão?",
       "options": [
        "Dúvidas, potes grandes ganhos e perdidos e alguns potes comuns",
        "Só as derrotas",
        "Só os blefes",
        "Só as que mostrou AA"
       ],
       "answer": 0,
       "why": "Uma seleção variada revela erros que o resultado esconde."
      }
     ],
     "sources": [
      "Método proposto para este curso"
     ]
    },
    {
     "id": "seguranca",
     "title": "Jogar on-line com segurança e dentro das regras",
     "body": "Antes de depositar, investigue a sala: quem é a empresa, qual licença possui, como são os saques, o que dizem jogadores sobre pagamento. Faça um depósito pequeno e teste um saque cedo.\n\nLeia os termos sobre programas. Muitas salas proíbem assistência em tempo real (solvers, tabelas interativas ou qualquer conselheiro durante a mão), bots, mais de uma conta, compartilhar conta e jogar em combinação com outra pessoa. A punição pode incluir bloqueio e confisco. Este treinador deve ser usado antes e depois do jogo, não durante mãos reais.\n\nDesconfie de quem pede suas cartas, sua senha ou acesso remoto. Use senha única e autenticação em dois fatores. Evite clubes privados sem empresa responsável: além do risco de não receber, há risco de conluio e bots.\n\nSe suspeitar de combinação entre jogadores, saia, guarde os números das mãos e comunique o suporte.\n\nRegistre depósitos, saques, bônus e resultados desde o primeiro dia. As regras brasileiras sobre jogos on-line e tributação mudam e têm particularidades. Este curso não as verificou: confirme a situação atual com um contador e em fontes oficiais antes de tratar o poker como renda.",
     "keyPoints": [
      "Teste depósito e saque com valor pequeno",
      "Ajuda em tempo real costuma ser proibida",
      "Uma conta, uma pessoa, senha própria",
      "Registre tudo e consulte um contador"
     ],
     "example": "Você encontra um clube privado que promete 60% de rakeback e recebe depósitos por transferência para uma pessoa física. Não há empresa, licença nem canal de reclamação. O retorno prometido não compensa o risco de perder o saldo: não deposite.",
     "commonMistake": "Deixar toda a banca em uma única sala sem nunca ter testado um saque.",
     "quiz": [
      {
       "q": "Quando usar este treinador ou um solver?",
       "options": [
        "Antes ou depois da sessão",
        "Durante a mão, em outra tela",
        "Só no river",
        "Nas mãos caras"
       ],
       "answer": 0,
       "why": "Assistência em tempo real costuma violar os termos da sala e pode levar a bloqueio."
      },
      {
       "q": "Qual sinal pede mais cautela com uma sala?",
       "options": [
        "Interface simples",
        "Mesas com blinds baixos",
        "Exigir verificação de identidade",
        "Não há empresa identificável nem processo claro de saque"
       ],
       "answer": 3,
       "why": "Sem responsável identificável, você não tem a quem reclamar."
      }
     ],
     "sources": [
      "Confira sempre os termos de uso da sala escolhida"
     ]
    },
    {
     "id": "plano",
     "title": "Plano por etapas e critérios de decisão",
     "body": "Ganhar com regularidade é uma meta possível para poucos e nunca garantida. O que você controla são estudo, volume, banca e escolha de jogos. Este plano usa critérios em vez de promessas.\n\nEtapa 1, fundamentos (meses 1 a 2): complete os módulos iniciais, acerte 85% das perguntas de pré-flop e pot odds e jogue 3.000 mãos virtuais ou em limite mínimo. Dinheiro real só se couber no lazer.\n\nEtapa 2, prática no menor limite (meses 3 a 5): 20.000 mãos com uma ou duas mesas, revisão semanal, registro completo. A meta é reduzir erros repetidos, não lucrar um valor.\n\nEtapa 3, avaliação (meses 6 a 8): 50.000 mãos no total. Calcule ganho e intervalo de 95%. Continue se o ganho é positivo ou levemente negativo com erros em queda. Se está claramente perdendo, volte à base ou mantenha apenas como lazer.\n\nEtapa 4, progressão (meses 9 a 12): suba somente com banca e amostra. Desça pela regra.\n\nFaça a conta do valor por hora. Com 5 bb/100 em blinds R$ 0,25/R$ 0,50 e 150 mãos por hora, são 7,5 bb, ou R$ 3,75 por hora. Limites baixos ensinam; raramente sustentam alguém. Não reduza trabalho ou renda contando com o poker.",
     "keyPoints": [
      "Metas de processo: estudo, volume, erros",
      "Critérios de continuar, voltar ou parar escritos antes",
      "Calcule o valor por hora com seus dados",
      "Não troque renda certa por resultado sem amostra"
     ],
     "example": "Depois de 50.000 mãos você está a +3 bb/100 com desvio de 90. A margem de 95% é ± 7,9: de −4,9 a +10,9. O sinal é bom e inconclusivo. Decisão coerente: manter o limite, trabalhar os dois maiores erros e reavaliar com 100.000 mãos.",
     "commonMistake": "Fixar uma meta de renda para o fim do ano e subir de limite quando estiver atrasado em relação a ela.",
     "quiz": [
      {
       "q": "Com 5 bb/100, 200 mãos por hora e big blind de R$ 0,50, qual o ganho médio por hora?",
       "options": [
        "R$ 50,00",
        "R$ 2,50",
        "R$ 5,00",
        "R$ 25,00"
       ],
       "answer": 2,
       "why": "5 × 2 = 10 bb por hora; 10 × 0,50 = R$ 5."
      },
      {
       "q": "Qual meta está mais sob seu controle?",
       "options": [
        "Ganhar R$ 1.000 no mês",
        "Revisar dez mãos por semana",
        "Não perder nenhuma sessão",
        "Ganhar um torneio até junho"
       ],
       "answer": 1,
       "why": "As outras dependem também de sorte e dos adversários."
      }
     ],
     "sources": [
      "Metas propostas para este curso"
     ]
    }
   ]
  }
 ],
 "books": [
  {
   "title": "The Theory of Poker",
   "author": "David Sklansky",
   "year": 1987,
   "level": "iniciante a intermediário",
   "whatItTeaches": "Os conceitos que sustentam o jogo: valor esperado, odds, semiblefe e o que ganha quando o rival erra. Vários exemplos são de outras modalidades, com limite.",
   "whenToRead": "Depois do módulo de matemática. Leia pelos conceitos, não pelas mãos específicas.",
   "url": "https://books.apple.com/us/book/id1095076011"
  },
  {
   "title": "No Limit Hold'em: Theory and Practice",
   "author": "David Sklansky e Ed Miller",
   "year": 2006,
   "level": "intermediário",
   "whatItTeaches": "Aplica os conceitos de Sklansky ao No-Limit: tamanho de aposta, implied odds e stacks profundos.",
   "whenToRead": "Depois de dominar pot odds. Os tamanhos pré-flop são de uma época anterior aos solvers.",
   "url": "https://books.apple.com/us/book/id1123470183"
  },
  {
   "title": "Harrington on Hold'em, Volume 1: Strategic Play",
   "author": "Dan Harrington e Bill Robertie",
   "year": 2004,
   "level": "iniciante",
   "whatItTeaches": "Base sólida de torneios: seleção de mãos, posição e leitura da situação da mesa.",
   "whenToRead": "Como introdução a torneios. Compare as faixas com material atual, que é mais agressivo."
  },
  {
   "title": "Harrington on Hold'em, Volume 2: The Endgame",
   "author": "Dan Harrington e Bill Robertie",
   "year": 2005,
   "level": "intermediário",
   "whatItTeaches": "Jogo com stacks curtos; popularizou a análise por zonas conforme o stack em relação ao custo da volta.",
   "whenToRead": "Junto com as lições de push/fold e bolha."
  },
  {
   "title": "The Mathematics of Poker",
   "author": "Bill Chen e Jerrod Ankenman",
   "year": 2006,
   "level": "avançado",
   "whatItTeaches": "Teoria dos jogos, frequências ótimas, risco de ruína e modelos simplificados de poker, com matemática formal.",
   "whenToRead": "Quando MDF e EV já forem naturais e você gostar de equações."
  },
  {
   "title": "Professional No-Limit Hold'em: Volume I",
   "author": "Matt Flynn, Sunny Mehta e Ed Miller",
   "year": 2007,
   "level": "intermediário",
   "whatItTeaches": "Planejamento da mão a partir do SPR e do compromisso com o pote.",
   "whenToRead": "Depois da lição de SPR."
  },
  {
   "title": "Applications of No-Limit Hold'em",
   "author": "Matthew Janda",
   "year": 2013,
   "level": "avançado",
   "whatItTeaches": "Raciocínio teórico por faixas: frequências, defesa e construção de apostas em cada rodada.",
   "whenToRead": "Depois do módulo pós-flop.",
   "url": "https://www.pokernews.com/books/applications-of-no-limit-hold-em.htm"
  },
  {
   "title": "No-Limit Hold'em for Advanced Players",
   "author": "Matthew Janda",
   "year": 2017,
   "level": "avançado",
   "whatItTeaches": "Atualiza a visão do autor com ideias vindas do estudo com solvers.",
   "whenToRead": "Depois de Applications ou já com experiência em solver."
  },
  {
   "title": "Modern Poker Theory",
   "author": "Michael Acevedo",
   "year": 2019,
   "level": "intermediário a avançado",
   "whatItTeaches": "Fundamentos de GTO, faixas pré-flop e estudo pós-flop apoiado em solvers.",
   "whenToRead": "Como livro técnico principal, depois dos três primeiros módulos do curso.",
   "url": "https://www.simonandschuster.com/books/Modern-Poker-Theory/Michael-Acevedo/9781909457898"
  },
  {
   "title": "Modern Poker Theory: The Tournament Workbook",
   "author": "Michael Acevedo",
   "year": null,
   "level": "avançado",
   "whatItTeaches": "Livro de exercícios voltado a torneios (descrição baseada apenas no título).",
   "whenToRead": "Se torneios forem seu formato principal, depois de Modern Poker Theory.",
   "url": "https://www.simonandschuster.com/books/Modern-Poker-Theory-The-Tournament-Workbook/Michael-Acevedo/9781912862290"
  },
  {
   "title": "The Mental Game of Poker",
   "author": "Jared Tendler, com Barry Carter",
   "year": 2011,
   "level": "todos",
   "whatItTeaches": "Tipos de tilt, suas causas e um método para corrigir problemas emocionais e de desempenho.",
   "whenToRead": "Desde o começo, em paralelo ao estudo técnico."
  },
  {
   "title": "The Mental Game of Poker 2",
   "author": "Jared Tendler, com Barry Carter",
   "year": 2013,
   "level": "intermediário",
   "whatItTeaches": "Aprendizagem, foco e desempenho no melhor nível com mais frequência.",
   "whenToRead": "Quando o tilt já estiver sob controle."
  },
  {
   "title": "The Course",
   "author": "Ed Miller",
   "year": 2015,
   "level": "iniciante a intermediário",
   "whatItTeaches": "Progressão de habilidades para vencer limites baixos, com foco em erros comuns dos adversários.",
   "whenToRead": "No início da prática em cash."
  },
  {
   "title": "Poker's 1%",
   "author": "Ed Miller",
   "year": 2014,
   "level": "intermediário",
   "whatItTeaches": "Pensar em frequências: quanto da faixa continua em cada rodada.",
   "whenToRead": "Antes de livros mais técnicos sobre teoria."
  },
  {
   "title": "Play Optimal Poker",
   "author": "Andrew Brokos",
   "year": 2019,
   "level": "intermediário",
   "whatItTeaches": "Explica teoria dos jogos aplicada ao poker com jogos simplificados e linguagem acessível.",
   "whenToRead": "Como ponte entre a lição de GTO e os livros avançados."
  },
  {
   "title": "Endgame Poker Strategy: The ICM Book",
   "author": "Dara O'Kearney e Barry Carter",
   "year": null,
   "level": "intermediário",
   "whatItTeaches": "ICM e ajustes de fim de torneio.",
   "whenToRead": "Junto com as lições de ICM, bolha e mesa final."
  },
  {
   "title": "PKO Poker Strategy",
   "author": "Dara O'Kearney e Barry Carter",
   "year": null,
   "level": "intermediário",
   "whatItTeaches": "Ajustes para torneios com recompensa progressiva.",
   "whenToRead": "Se você jogar PKO com frequência."
  },
  {
   "title": "Poker Satellite Strategy",
   "author": "Dara O'Kearney e Barry Carter",
   "year": null,
   "level": "intermediário",
   "whatItTeaches": "Estratégia de satélites, em que os prêmios têm o mesmo valor.",
   "whenToRead": "Antes de jogar satélites a sério."
  },
  {
   "title": "Elements of Poker",
   "author": "Tommy Angelo",
   "year": 2007,
   "level": "todos",
   "whatItTeaches": "Atitude, disciplina, tilt e a ideia de reduzir a frequência do seu pior jogo.",
   "whenToRead": "Leitura leve entre livros técnicos."
  },
  {
   "title": "Super/System",
   "author": "Doyle Brunson e colaboradores",
   "year": 1979,
   "level": "curiosidade histórica",
   "whatItTeaches": "Marco histórico que difundiu o estilo agressivo no No-Limit.",
   "whenToRead": "Pela história. Não use como guia para o jogo on-line de hoje."
  },
  {
   "title": "Thinking in Bets",
   "author": "Annie Duke",
   "year": 2018,
   "level": "todos",
   "whatItTeaches": "Tomada de decisão sob incerteza e separação entre qualidade da decisão e resultado.",
   "whenToRead": "Junto com as lições de EV e variância."
  }
 ],
 "players": [
  {
   "name": "Yuri Martins (\"theNERDguy\")",
   "knownFor": "Brasileiro com três braceletes da WSOP até 2024 (2019, 2020 e 2024), segundo artigo do SiGMA; forte em várias modalidades.",
   "whatToLearn": "Dedicação ao estudo e versatilidade entre modalidades.",
   "channelOrSite": "Canal oficial não verificado neste curso; procure pelo nome e confirme a conta.",
   "url": "https://sigma.world/pt-br/news/os-4-gigantes-do-poquer-brasileiro/",
   "urlType": "artigo de referência (não é o canal do jogador)"
  },
  {
   "name": "André Akkari",
   "knownFor": "Campeão de bracelete da WSOP em 2011 (evento de US$ 1.500 de No-Limit) e cofundador da FURIA, segundo artigo do SiGMA.",
   "whatToLearn": "Mentalidade de torneio, disciplina e construção de carreira.",
   "channelOrSite": "Canal oficial não verificado neste curso; procure pelo nome e confirme a conta.",
   "url": "https://sigma.world/pt-br/news/os-4-gigantes-do-poquer-brasileiro/",
   "urlType": "artigo de referência (não é o canal do jogador)"
  },
  {
   "name": "João Simão (\"joaosimaobh\")",
   "knownFor": "Especialista brasileiro em torneios on-line e ao vivo; bracelete da WSOP noticiado pelo PokerNews em 2021.",
   "whatToLearn": "Agressividade em torneios e adaptação a campos difíceis.",
   "channelOrSite": "Canal oficial não verificado neste curso; procure pelo nome e confirme a conta.",
   "url": "https://www.pokernews.com/news/2021/08/brazilian-storm-coming-joao-simao-wsop-bracelet-success-39601.htm",
   "urlType": "artigo de referência (não é o canal do jogador)"
  },
  {
   "name": "Pablo Brito (\"Pabritz\")",
   "knownFor": "Campeão do Main Event do partypoker MILLIONS South America em 2020 e de evento de €10.200 no EPT Praga em 2022, segundo artigo do SiGMA.",
   "whatToLearn": "Jogo de torneios caros e decisões sob pressão de prêmio.",
   "channelOrSite": "Canal oficial não verificado neste curso; procure pelo nome e confirme a conta.",
   "url": "https://sigma.world/pt-br/news/os-4-gigantes-do-poquer-brasileiro/",
   "urlType": "artigo de referência (não é o canal do jogador)"
  },
  {
   "name": "Alexandre Gomes",
   "knownFor": "Primeiro brasileiro a ganhar um bracelete da WSOP, em 2008.",
   "whatToLearn": "História do poker brasileiro e torneios ao vivo.",
   "channelOrSite": "Canal oficial não verificado neste curso; procure pelo nome e confirme a conta.",
   "url": "https://en.wikipedia.org/wiki/Alexandre_Gomes",
   "urlType": "artigo de referência (não é o canal do jogador)"
  },
  {
   "name": "Rafael Moraes",
   "knownFor": "Jogador brasileiro de torneios on-line e criador de conteúdo em português.",
   "whatToLearn": "Raciocínio de torneios on-line explicado em português.",
   "channelOrSite": "Canal oficial não verificado neste curso; procure pelo nome e confirme a conta.",
   "url": "https://somuchpoker.com/poker-player/rafael-moraes",
   "urlType": "artigo de referência (não é o canal do jogador)"
  },
  {
   "name": "Felipe Mojave Ramos",
   "knownFor": "Profissional brasileiro conhecido por torneios e modalidades mistas.",
   "whatToLearn": "Versatilidade e convivência com o circuito ao vivo.",
   "channelOrSite": "Canal oficial não verificado neste curso; procure pelo nome e confirme a conta."
  },
  {
   "name": "Jonathan Little",
   "knownFor": "Profissional de torneios, autor e professor; ligado ao site de ensino PokerCoaching.",
   "whatToLearn": "Explicações graduais de fundamentos e revisão de mãos.",
   "channelOrSite": "PokerCoaching.com (em inglês)",
   "url": "https://www.pokernews.com/poker-coaching/pokercoaching-com/",
   "urlType": "página sobre o site de ensino"
  },
  {
   "name": "Phil Galfond",
   "knownFor": "Referência em Pot-Limit Omaha e fundador do site de ensino Run It Once.",
   "whatToLearn": "Clareza ao raciocinar por faixas e explicar decisões.",
   "channelOrSite": "Run It Once (em inglês). Canal oficial não verificado neste curso; procure pelo nome e confirme a conta."
  },
  {
   "name": "Doug Polk",
   "knownFor": "Ex-especialista em heads-up No-Limit e cofundador do Upswing Poker.",
   "whatToLearn": "Análise de mãos e construção de faixas.",
   "channelOrSite": "Upswing Poker (em inglês). Canal oficial não verificado neste curso; procure pelo nome e confirme a conta."
  },
  {
   "name": "Daniel Negreanu",
   "knownFor": "Um dos jogadores mais conhecidos de torneios ao vivo, com vários braceletes da WSOP.",
   "whatToLearn": "Leitura de faixas e observação dos adversários.",
   "channelOrSite": "Canal oficial não verificado neste curso; procure pelo nome e confirme a conta."
  },
  {
   "name": "Phil Ivey",
   "knownFor": "Considerado um dos melhores de todos os tempos, em cash e em diversas modalidades.",
   "whatToLearn": "Adaptação, compostura e pressão nos momentos certos.",
   "channelOrSite": "Canal oficial não verificado neste curso; procure pelo nome e confirme a conta."
  },
  {
   "name": "Fedor Holz",
   "knownFor": "Alemão de grande sucesso em torneios de entrada alta; envolvido com ensino e desempenho mental.",
   "whatToLearn": "Rotina de estudo, foco e desempenho.",
   "channelOrSite": "Canal oficial não verificado neste curso; procure pelo nome e confirme a conta."
  },
  {
   "name": "Linus Loeliger (\"LLinusLLove\")",
   "knownFor": "Suíço reconhecido entre os mais fortes do cash on-line de limites altos.",
   "whatToLearn": "Como a teoria aparece em jogo de altíssimo nível. Assista só depois dos fundamentos.",
   "channelOrSite": "Canal oficial não verificado neste curso; procure pelo nome e confirme a conta."
  },
  {
   "name": "Bart Hanson",
   "knownFor": "Professor especializado em cash ao vivo, ligado ao Crush Live Poker.",
   "whatToLearn": "Apostas de valor e exploração de adversários passivos.",
   "channelOrSite": "Crush Live Poker (em inglês). Canal oficial não verificado neste curso; procure pelo nome e confirme a conta."
  },
  {
   "name": "Andrew Brokos",
   "knownFor": "Autor de Play Optimal Poker e apresentador do podcast Thinking Poker.",
   "whatToLearn": "Teoria dos jogos em linguagem acessível.",
   "channelOrSite": "Podcast Thinking Poker (em inglês). Canal oficial não verificado neste curso; procure pelo nome e confirme a conta."
  },
  {
   "name": "Dara O'Kearney",
   "knownFor": "Jogador e autor irlandês, conhecido pelo trabalho com ICM, satélites e PKO.",
   "whatToLearn": "Fim de torneio e pressão de prêmio.",
   "channelOrSite": "Canal oficial não verificado neste curso; procure pelo nome e confirme a conta."
  },
  {
   "name": "Jared Tendler",
   "knownFor": "Treinador de desempenho mental e autor de The Mental Game of Poker (não é conhecido como jogador).",
   "whatToLearn": "Diagnóstico e correção de tilt.",
   "channelOrSite": "Canal oficial não verificado neste curso; procure pelo nome e confirme a conta."
  }
 ],
 "glossary": [
  {
   "term": "3-bet",
   "definition": "Reaumento sobre a abertura pré-flop."
  },
  {
   "term": "4-bet",
   "definition": "Novo aumento feito sobre uma 3-bet."
  },
  {
   "term": "All-in",
   "definition": "Aposta de todas as fichas do jogador."
  },
  {
   "term": "Ante",
   "definition": "Contribuição obrigatória adicional, comum em torneios."
  },
  {
   "term": "Aposta de valor",
   "definition": "Aposta que espera ser paga principalmente por mãos piores."
  },
  {
   "term": "Banca (bankroll)",
   "definition": "Dinheiro reservado exclusivamente para jogar."
  },
  {
   "term": "bb/100",
   "definition": "Ganho ou perda em big blinds a cada 100 mãos."
  },
  {
   "term": "Big blind (BB)",
   "definition": "Aposta obrigatória maior e a posição de quem a paga."
  },
  {
   "term": "Blefe",
   "definition": "Aposta feita para que mãos melhores desistam."
  },
  {
   "term": "Blocker",
   "definition": "Carta sua que reduz combinações possíveis do rival."
  },
  {
   "term": "Bolha",
   "definition": "Momento do torneio logo antes da faixa de premiação."
  },
  {
   "term": "Botão (BTN)",
   "definition": "Posição que age por último após o flop."
  },
  {
   "term": "Bounty",
   "definition": "Recompensa por eliminar um jogador."
  },
  {
   "term": "C-bet",
   "definition": "Aposta no flop de quem foi o último a aumentar pré-flop."
  },
  {
   "term": "Call",
   "definition": "Pagar a aposta sem aumentar."
  },
  {
   "term": "Capped",
   "definition": "Faixa que, pela ação anterior, não contém as mãos mais fortes."
  },
  {
   "term": "Check",
   "definition": "Passar a vez sem apostar, quando não há aposta a pagar."
  },
  {
   "term": "Check-raise",
   "definition": "Dar check e aumentar depois que o rival aposta."
  },
  {
   "term": "Cold call",
   "definition": "Pagar um aumento sem ter dinheiro investido na rodada."
  },
  {
   "term": "Combinação (combo)",
   "definition": "Uma forma específica de ter determinada mão, contando naipes."
  },
  {
   "term": "Cutoff (CO)",
   "definition": "Posição imediatamente à direita do botão."
  },
  {
   "term": "Donk bet",
   "definition": "Aposta fora de posição contra quem teve a iniciativa na rodada anterior."
  },
  {
   "term": "Draw",
   "definition": "Mão incompleta que depende das próximas cartas."
  },
  {
   "term": "Equity",
   "definition": "Parcela média do pote que cabe à sua mão."
  },
  {
   "term": "EV",
   "definition": "Valor esperado: resultado médio de uma decisão repetida muitas vezes."
  },
  {
   "term": "Exploração",
   "definition": "Ajuste feito para aproveitar um erro do adversário."
  },
  {
   "term": "Faixa (range)",
   "definition": "Conjunto de mãos possíveis de um jogador em certa situação."
  },
  {
   "term": "Flop",
   "definition": "As três primeiras cartas comunitárias."
  },
  {
   "term": "Fold",
   "definition": "Desistir da mão."
  },
  {
   "term": "Fold equity",
   "definition": "Valor obtido pela chance de o rival desistir."
  },
  {
   "term": "Freeroll",
   "definition": "Torneio sem custo de entrada; também uma situação em que só um lado pode melhorar."
  },
  {
   "term": "GTO",
   "definition": "Nome usual para a estratégia de equilíbrio, que não pode ser explorada em confronto de dois."
  },
  {
   "term": "Gutshot",
   "definition": "Draw de sequência com um buraco, normalmente 4 outs."
  },
  {
   "term": "Heads-up",
   "definition": "Disputa entre dois jogadores."
  },
  {
   "term": "Hijack (HJ)",
   "definition": "Posição à direita do cutoff."
  },
  {
   "term": "HUD",
   "definition": "Painel de estatísticas na mesa; permitido apenas em algumas salas."
  },
  {
   "term": "ICM",
   "definition": "Modelo que converte fichas de torneio em valor em dinheiro."
  },
  {
   "term": "Implied odds",
   "definition": "Ganho adicional esperado nas próximas rodadas quando você acerta."
  },
  {
   "term": "In the money (ITM)",
   "definition": "Estar entre os premiados."
  },
  {
   "term": "Kicker",
   "definition": "Carta que desempata mãos da mesma categoria."
  },
  {
   "term": "Limp",
   "definition": "Entrar no pote pagando apenas o big blind."
  },
  {
   "term": "MDF",
   "definition": "Parte mínima da faixa que deve continuar para impedir blefe automático."
  },
  {
   "term": "Monotone",
   "definition": "Flop com três cartas do mesmo naipe."
  },
  {
   "term": "MTT",
   "definition": "Torneio com várias mesas."
  },
  {
   "term": "Multiway",
   "definition": "Pote com três ou mais jogadores."
  },
  {
   "term": "Nit",
   "definition": "Jogador muito conservador."
  },
  {
   "term": "Nuts",
   "definition": "A melhor mão possível na mesa."
  },
  {
   "term": "OESD",
   "definition": "Draw de sequência aberto nas duas pontas, com 8 outs."
  },
  {
   "term": "Offsuit",
   "definition": "Duas cartas de naipes diferentes."
  },
  {
   "term": "Outs",
   "definition": "Cartas que melhoram sua mão para a provável vencedora."
  },
  {
   "term": "Overbet",
   "definition": "Aposta maior que o pote."
  },
  {
   "term": "Overpair",
   "definition": "Par na mão maior que todas as cartas da mesa."
  },
  {
   "term": "PFR",
   "definition": "Percentual de mãos em que o jogador aumenta pré-flop."
  },
  {
   "term": "PKO",
   "definition": "Torneio com recompensa progressiva por eliminação."
  },
  {
   "term": "Polarizada",
   "definition": "Faixa formada por mãos muito fortes e blefes, com poucas médias."
  },
  {
   "term": "Pot odds",
   "definition": "Relação entre o preço do call e o pote."
  },
  {
   "term": "Push/fold",
   "definition": "Estratégia de stack curto: all-in ou desistência."
  },
  {
   "term": "Rake",
   "definition": "Taxa cobrada pela sala."
  },
  {
   "term": "Rakeback",
   "definition": "Devolução de parte da taxa paga."
  },
  {
   "term": "Reshove",
   "definition": "All-in sobre o aumento de outro jogador."
  },
  {
   "term": "Risk premium",
   "definition": "Equity extra exigida por causa da pressão de prêmio."
  },
  {
   "term": "River",
   "definition": "Quinta e última carta comunitária."
  },
  {
   "term": "ROI",
   "definition": "Lucro dividido pelo total investido em entradas."
  },
  {
   "term": "RTA",
   "definition": "Assistência em tempo real, geralmente proibida pelas salas."
  },
  {
   "term": "Semiblefe",
   "definition": "Aposta com mão que ainda pode melhorar."
  },
  {
   "term": "Showdown",
   "definition": "Momento de mostrar as cartas ao fim da mão."
  },
  {
   "term": "Slow play",
   "definition": "Jogar de forma passiva uma mão muito forte."
  },
  {
   "term": "Small blind (SB)",
   "definition": "Aposta obrigatória menor e a posição de quem a paga."
  },
  {
   "term": "Solver",
   "definition": "Programa que aproxima o equilíbrio em um cenário definido."
  },
  {
   "term": "SPR",
   "definition": "Stack efetivo dividido pelo pote no flop."
  },
  {
   "term": "Squeeze",
   "definition": "3-bet após uma abertura e pelo menos um call."
  },
  {
   "term": "Stack efetivo",
   "definition": "O menor stack entre os envolvidos."
  },
  {
   "term": "Suited",
   "definition": "Duas cartas do mesmo naipe."
  },
  {
   "term": "Tilt",
   "definition": "Estado emocional que piora as decisões."
  },
  {
   "term": "Turn",
   "definition": "Quarta carta comunitária."
  },
  {
   "term": "UTG",
   "definition": "Primeira posição a agir antes do flop."
  },
  {
   "term": "Variância",
   "definition": "Dispersão dos resultados em torno da média."
  },
  {
   "term": "VPIP",
   "definition": "Percentual de mãos em que o jogador coloca dinheiro voluntariamente."
  },
  {
   "term": "W$SD",
   "definition": "Percentual de showdowns vencidos."
  },
  {
   "term": "WTSD",
   "definition": "Frequência com que o jogador chega ao showdown depois de ver o flop."
  }
 ]
};
g.POKER_COURSE = POKER_COURSE;
if (typeof module !== "undefined" && module.exports) module.exports = POKER_COURSE;
})(typeof globalThis !== "undefined" ? globalThis : this);
