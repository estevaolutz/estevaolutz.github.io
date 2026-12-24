(function (root) {
  'use strict';
  var MP = 'https://planalto.gov.br/ccivil_03/_ato2023-2026/2026/mpv/mpv1394.htm';
  var SIGMA = 'https://sigma.world/pt-br/news/poker-online-brasil-investimentos-proibicao-bets/';
  var GG = 'https://www.pokerlistings.com/news/ggpoker-has-tightened-its-policy-on-third-party-software';
  var ESTUDO = 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC4346402/';
  var C = 'confirmado', P = 'parcial', N = 'nao confirmado';
  function p(text, sourceUrl, confidence) { return { text: text, sourceUrl: sourceUrl || null, confidence: confidence }; }

  var POKER_REALITY = {
    updated: '2026-12-24',
    sections: [
      {
        id: 'legalidade',
        title: 'Pôquer online é legal no Brasil?',
        summary: 'Zona de incerteza. A MP 1.394/2026 proibiu as apostas de quota fixa e não cita o pôquer. Isso não equivale a uma autorização. Confirme a situação antes de depositar.',
        points: [
          p('A Medida Provisória 1.394, de 25 de setembro de 2026, proíbe a exploração, a oferta e a publicidade de apostas de quota fixa, tanto esportivas quanto em jogos on-line, e extingue as autorizações dadas pela Lei 14.790/2023.', MP, C),
          p('O texto da MP não menciona pôquer, jogos de habilidade nem jogos entre pessoas. A definição de jogo on-line fala em resultado de gerador randômico. Se isso alcança alguma forma de pôquer é questão de interpretação.', MP, C),
          p('A MP não prevê punição ao apostador. As sanções recaem sobre operadores, instituições financeiras, provedores e lojas de aplicativos.', MP, C),
          p('A MP prevê bloqueio de sites e recusa de pagamentos ligados a apostas de quota fixa, inclusive por Pix. Uma sala de pôquer pode ser afetada na prática se for tratada como parte desse grupo ou se dividir a plataforma com cassino e apostas (inferência nossa).', MP, P),
          p('Reportagem de 28/11/2026 informa que o pôquer entre jogadores não é classificado como os produtos de quota fixa. Ela cita a Portaria SPA/MF 1.207/2024 como reconhecimento do pôquer como jogo de habilidade. A fonte principal é o presidente de uma empresa do setor, que tem interesse no tema, e a portaria não foi lida nesta pesquisa.', SIGMA, P),
          p('A mesma reportagem diz que o enquadramento depende das características do jogo e da forma de operação, que há discussões no STF e que a distinção não garante ausência de restrições futuras.', SIGMA, P),
          p('O Congresso entrou em recesso sem votar a MP e sem instalar a comissão. Ela continua valendo e, segundo o noticiário, perde a validade se não for aprovada até 4 de março de 2027. Volte a conferir nessa data.', 'https://jornaldebrasilia.com.br/brasil-7/mp-que-proibiu-bets-no-brasil-fica-sem-votacao-e-pode-perder-validade-em-marco/', P),
          p('Não verificamos quais salas (PokerStars, GGPoker ou outras) aceitam hoje cadastro, depósito e saque de residentes no Brasil. Confirme nos termos oficiais de cada sala.', null, N)
        ]
      },
      {
        id: 'impostos',
        title: 'Imposto sobre os ganhos',
        summary: 'Não encontramos, nesta pesquisa, regra oficial específica para pôquer online. Guarde todos os registros e consulte um contador antes do primeiro saque.',
        points: [
          p('A MP 1.394/2026 não cria regra tributária nova para quem joga.', MP, C),
          p('Não confirmamos a alíquota, a forma de recolhimento (mensal ou anual) nem se perdas, buy-ins e rake podem ser descontados do ganho para pessoa física residente no Brasil.', null, N),
          p('Não presuma que a regra de prêmios de apostas de quota fixa vale para o pôquer: são produtos diferentes, e não vimos posição da Receita Federal sobre isso.', null, N),
          p('Ganhos em salas sediadas no exterior podem ter tratamento diferente dos obtidos no Brasil, inclusive quanto a câmbio e saldo mantido fora. Leve essa pergunta ao contador.', null, N),
          p('Registre desde o primeiro dia: data, sala, depósitos, saques, buy-ins, prêmios, rake, bônus, moeda e cotação. Guarde extratos e comprovantes. É uma recomendação de organização, não uma regra fiscal citada.', null, N)
        ]
      },
      {
        id: 'regras-salas',
        title: 'Robôs, IA, solvers e históricos de mãos',
        summary: 'Use este treinador só fora das sessões. Durante o jogo real, deixe fechados o treinador, a IA, os solvers e os rastreadores.',
        points: [
          p('O GGPoker anunciou em 15/10/2026 que programas de terceiros devem ser totalmente fechados antes de abrir a sala. A lista citada inclui PokerTracker 4, Holdem Manager 3, Hand2Note, DriveHUD 2, Equilab e AutoHotkey, e não é completa. Informação de imprensa especializada; não lemos os termos oficiais.', GG, P),
          p('Rastreadores, solvers e assistência em tempo real já eram proibidos durante o jogo no GGPoker, segundo a mesma reportagem. As punições mencionadas são advertência, suspensão e banimento.', GG, P),
          p('A reportagem não trata de IA pelo nome nem de estudo fora da mesa. Adotamos a leitura mais segura: nenhuma IA aberta durante a sessão e análise só depois de encerrar a sala.', GG, P),
          p('O Claude, este treinador ou qualquer robô não deve jogar por você nem sugerir jogadas em uma mesa real em andamento. Confirme a redação exata nos termos de cada sala.', null, N),
          p('Não lemos as regras atuais do PokerStars sobre ferramentas, gráficos de ranges e IA. Não suponha que o permitido em uma sala vale em outra.', null, N),
          p('Não confirmamos quais salas permitem hoje baixar o histórico de mãos, em que formato e por quanto tempo. Verifique isso antes de escolher a sala, pois a análise pós-sessão depende desse arquivo.', null, N)
        ]
      },
      {
        id: 'rake',
        title: 'Rake: o custo de jogar',
        summary: 'A sala cobra em cada pote ou inscrição. Você precisa vencer os adversários e também essa cobrança.',
        points: [
          p('Não confirmamos tabelas atuais. Como ordem de grandeza de conhecimento geral, cash games costumam cobrar cerca de 5% do pote com um teto, e torneios embutem uma taxa na inscrição. Leia a tabela oficial da sala.', null, N),
          p('Nos limites mais baixos, o rake costuma pesar mais em bb/100, porque o teto raramente é atingido.', null, N),
          p('Exemplo aritmético: em um torneio de US$ 10 + US$ 1, a taxa é 10% do valor que vai para a premiação. Quem tem exatamente o nível médio do campo perde essa taxa no longo prazo.', null, P),
          p('Registre o rake pago em bb/100 e compare o resultado antes e depois dele. Rakeback e bônus não corrigem um jogo perdedor.', null, N)
        ]
      },
      {
        id: 'quem-ganha',
        title: 'Quantos jogadores ganham?',
        summary: 'O pôquer tem habilidade, mas isso não significa que a maioria lucre. Não há número confiável confirmado aqui para prometer resultado.',
        points: [
          p('Existe estudo acadêmico sobre a persistência do desempenho no pôquer online (Potter van Loon e colegas). Localizamos a publicação, mas não lemos o texto nesta pesquisa e por isso não citamos seus números.', ESTUDO, P),
          p('Não confirmamos a porcentagem de jogadores lucrativos. Desconfie de números redondos sem período, amostra, limite e rake informados.', null, N),
          p('Como a sala retira rake, o conjunto dos jogadores perde dinheiro para ela, sem contar bônus. Para alguém lucrar, outros precisam perder mais que esse lucro.', null, P),
          p('Como referência geral não confirmada, taxas de poucos bb/100 depois do rake já são consideradas boas em cash online. Resultados de criadores de conteúdo têm viés de sobrevivência.', null, N)
        ]
      },
      {
        id: 'banca-variancia',
        title: 'Banca e variância',
        summary: 'Mesmo jogando bem, é possível perder por dezenas de milhares de mãos. Resultado curto não prova habilidade.',
        points: [
          p('Cálculo próprio, supondo desvio-padrão de 90 bb/100 em NL Hold\'em 6-max: a margem de 95% é de cerca de ±17,6 bb/100 em 10 mil mãos, ±7,9 em 50 mil e ±5,6 em 100 mil.', null, P),
          p('Exemplo: ganhar 4 bb/100 em 50 mil mãos dá um intervalo de cerca de -3,9 a +11,9 bb/100. Ainda é compatível com ser um jogador perdedor.', null, P),
          p('Pela fórmula aproximada exp(-2 × taxa × banca ÷ desvio²), com 3 bb/100 reais e desvio de 90, o risco de ruína é cerca de 11% com 30 buy-ins de 100 bb e 2,5% com 50. Se a taxa real for zero ou negativa, nenhuma banca resolve.', null, P),
          p('Regra prudente deste plano: 40 buy-ins para cash e 100 ou mais para torneios. É uma escolha conservadora, não um padrão oficial. Torneios com muitos inscritos podem exigir bem mais.', null, N),
          p('A banca deve ser dinheiro que pode ser perdido por inteiro sem afetar contas, reserva ou família. Nunca use crédito ou empréstimo.', null, N)
        ]
      },
      {
        id: 'jogo-responsavel',
        title: 'Jogo responsável e ajuda',
        summary: 'Defina limites antes de jogar. Se perder o controle, pare e procure ajuda: há atendimento público.',
        points: [
          p('O governo federal mantém uma página da Plataforma Centralizada de Autoexclusão de Apostas. Localizamos a página, mas não confirmamos como ela funciona depois da MP 1.394/2026 nem se alcança salas de pôquer.', 'https://www.gov.br/pt-br/servicos/plataforma-centralizada-de-autoexclusao-apostas', P),
          p('O Ministério da Fazenda noticiou em agosto de 2026 que o SUS oferece teleatendimento a quem tem problemas de saúde mental causados por apostas. Vimos o título, não os detalhes de acesso.', 'https://www.gov.br/fazenda/pt-br/assuntos/noticias/2026/agosto/sus-oferece-teleatendimento-a-quem-enfrenta-problemas-de-saude-mental-causados-por-apostas', P),
          p('Sinais para parar e buscar ajuda: tentar recuperar perdas, esconder o jogo, aumentar valores para sentir emoção, usar dinheiro de contas ou não conseguir cumprir os limites.', null, N)
        ]
      }
    ],
    plan2027: [
      {
        phase: '0. Verificação antes de qualquer depósito',
        goal: 'Saber se é possível jogar de forma regular e quais são os custos.',
        criteria: [
          'Conferir a tramitação da MP 1.394/2026 e os termos oficiais da sala para residentes no Brasil.',
          'Confirmar depósito, saque, tabela de rake e acesso ao histórico de mãos.',
          'Conversar com um contador sobre a tributação.',
          'Definir por escrito o máximo que aceita perder em 2027.',
          'Se algum item ficar sem resposta, permanecer no dinheiro fictício.'
        ],
        risk: 'Mudança de regra, bloqueio de pagamento ou saldo retido. Não use VPN nem dados falsos para contornar restrições.'
      },
      {
        phase: '1. Estudo e dinheiro fictício',
        goal: 'Dominar os fundamentos e criar rotina, sem dinheiro real.',
        criteria: [
          'Pelo menos 8 semanas de estudo e 10 mil mãos na mesa virtual.',
          'Acertar 90% dos exercícios de ranges pré-flop e 80% dos de pot odds.',
          'Revisar 200 mãos marcadas, com a decisão correta explicada.',
          'Cumprir os limites de tempo em 20 sessões seguidas.'
        ],
        risk: 'Ganhar de bots ou com fichas fictícias não prova que você ganhará de pessoas com dinheiro real.'
      },
      {
        phase: '2. Menor limite disponível',
        goal: 'Medir o jogo real pagando o menor preço possível.',
        criteria: [
          'Só começar com a fase 0 concluída e banca de 40 buy-ins do menor limite.',
          'Jogar no máximo 2 mesas e revisar cada sessão depois de fechar a sala.',
          'Reunir pelo menos 50 mil mãos no mesmo formato antes de avaliar a subida.',
          'Informar sempre bb/100 depois do rake, número de mãos e intervalo de 95%.',
          'Parar a sessão ao perder 3 buy-ins, ao completar 2 horas ou ao perceber descontrole.',
          'Voltar à fase 1 ao perder 15 buy-ins no limite.'
        ],
        risk: 'O rake pode tornar o limite perdedor mesmo com boa técnica. O resultado mais provável não é conhecido, e perda total da banca é possível.'
      },
      {
        phase: '3. Subida de um limite por vez',
        goal: 'Testar o limite seguinte apenas com evidência e banca.',
        criteria: [
          'Pelo menos 50 mil mãos no limite atual e resultado positivo depois do rake.',
          'Resultado acima de 0,84 × desvio ÷ raiz(mãos/100). Com desvio de 90 e 50 mil mãos, isso é cerca de 3,4 bb/100.',
          'Entender que esse critério é tolerante: um jogador que só empata passaria nele em cerca de 20% das vezes.',
          'Banca de 40 buy-ins do novo limite, formada sem novo depósito.',
          'Descer de limite se a banca cair para 30 buy-ins ou após perder 10 buy-ins no novo limite.'
        ],
        risk: 'Subir por sorte ou impaciência. Adversários melhores podem eliminar a vantagem do limite anterior.'
      },
      {
        phase: '4. Balanço do fim de 2027',
        goal: 'Decidir com dados se continua, reduz ou para.',
        criteria: [
          'Buscar 100 mil mãos ou mais, sem forçar volume para atingir a meta.',
          'Calcular o resultado depois de rake, impostos, programas e cursos, e também por hora.',
          'Tratar o resultado como inconclusivo se o intervalo de 95% incluir zero.',
          'Parar se atingir a perda máxima anual, sem novo depósito.',
          'Não contar com o pôquer como renda nem reduzir o trabalho por causa dele.'
        ],
        risk: 'Um ano pode não bastar para separar habilidade de sorte. Lucro em 2027 é um objetivo possível, não uma garantia.'
      }
    ]
  };

  root.POKER_REALITY = POKER_REALITY;
  if (typeof module !== 'undefined' && module.exports) module.exports = POKER_REALITY;
})(typeof globalThis !== 'undefined' ? globalThis : this);
