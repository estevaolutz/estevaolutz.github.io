/* Porta Certa — textos em português (padrão) e inglês. */
(function () {
  'use strict';
  const PC = (window.PC = window.PC || {});

  const STR = {
    pt: {
      tagline: 'Cada bloco tem sua porta',
      tapToStart: 'Toque para começar',
      play: 'Jogar', level: 'Fase', levels: 'Fases', daily: 'Desafio diário', map: 'Mapa', shop: 'Loja', settings: 'Ajustes',
      moves: 'Jogadas', goal: 'Meta', undo: 'Desfazer', restart: 'Reiniciar', hint: 'Dica', pause: 'Pausa',
      resume: 'Continuar', toMap: 'Ir ao mapa', skipLevel: 'Pular fase', next: 'Próxima fase', close: 'Fechar', ok: 'Entendi',
      cleared: 'Fase limpa!', dailyCleared: 'Desafio do dia concluído!', perfect: 'Perfeito!', great: 'Muito bem!', good: 'Conseguiu!',
      movesOf: (m, p) => `${m} ${m === 1 ? 'jogada' : 'jogadas'} · mínimo ${p}`, minShort: 'mín.', bestOf: (tm, m) => `Seu recorde: ${tm} · ${m} jogadas`,
      doubleCoins: 'Dobrar moedas', watchAd: 'ver anúncio', free: 'Grátis',
      chest: 'Baú de estrelas', chestOpen: 'Abrir baú!', chestReward: (c, h) => `+${c} moedas e +${h} dica`,
      noMoves: 'Sem saída! Desfaça uma jogada ou reinicie.',
      hintNone: 'Sem dicas. Ganhe mais assistindo a um anúncio ou na loja.',
      getHint: 'Ganhar dica', buyHint: (c) => `Comprar por ${c}`,
      locked: 'Bloqueada', boss: 'Fase chefe', chapter: 'Capítulo',
      streak: 'dias seguidos', streakShort: (n) => `${n} ${n === 1 ? 'dia' : 'dias'}`,
      dailyDesc: 'Uma fase nova por dia, igual para todo mundo. Jogue todos os dias para manter a sequência.',
      dailyPlay: 'Jogar o desafio de hoje', dailyDone: 'Feito hoje! Volte amanhã.', dailyNext: (h) => `Próximo desafio em ${h}`,
      dailyReward: (c) => `Prêmio: ${c} moedas`,
      shopOffers: 'Ofertas', shopCoins: 'Moedas', shopHints: 'Dicas', shopSkins: 'Visual dos blocos',
      removeAds: 'Remover anúncios', removeAdsDesc: 'Nada de anúncios entre as fases, para sempre.', bestValue: 'Melhor oferta',
      starter: 'Pacote Inicial', starterDesc: 'Sem anúncios + 1.000 moedas + 5 dicas + visual Cristal',
      coinsPack: (n) => `${n} moedas`, freeCoins: (n) => `+${n} moedas grátis`, freeCoinsLeft: (n) => `${n} restantes hoje`,
      hintsPack: (n) => `${n} dicas`, owned: 'Seu', equipped: 'Em uso', equip: 'Usar', buy: 'Comprar', restore: 'Restaurar compras',
      bought: 'Compra concluída!', cancelled: 'Compra cancelada.', notEnough: 'Moedas insuficientes.', restored: 'Compras restauradas.',
      skin_toy: 'Brinquedo', skin_wood: 'Madeira', skin_crystal: 'Cristal', skin_neon: 'Neon',
      sound: 'Efeitos sonoros', music: 'Música', haptics: 'Vibração', motion: 'Movimento reduzido', language: 'Idioma',
      auto: 'Automático', on: 'Ligado', off: 'Desligado', fullscreenKey: 'Tecla F: tela cheia',
      privacy: 'Privacidade', privacyText: 'Este jogo guarda o progresso só no seu aparelho. Nas versões das lojas, os anúncios são fornecidos pelo Google AdMob, que pode usar identificadores do aparelho conforme o seu consentimento. Você pode mudar o consentimento a qualquer momento nos Ajustes.',
      credits: 'Créditos', creditsText: 'Porta Certa — um jogo da Lutz Lab, Rio de Janeiro. Gráficos e sons gerados em tempo real.',
      resetProgress: 'Apagar progresso', resetConfirm: 'Apagar todo o progresso, moedas e estrelas? Isso não pode ser desfeito.',
      confirm: 'Confirmar', cancel: 'Cancelar',
      adTest: 'Anúncio de teste', adTestDesc: 'Aqui vai aparecer um anúncio do AdMob na versão da loja.', adReward: 'Prêmio liberado em', adSkip: 'Fechar',
      adClose: 'Fechar sem prêmio', purchaseTest: 'Compra simulada', purchaseTestDesc: 'Teste: nenhum valor será cobrado.',
      newMech: 'Novo elemento!',
      mech_pillar: 'Pilares', mech_pillar_d: 'Pilares de pedra não se mexem. Use-os como batente para parar um bloco no lugar certo.',
      mech_ice: 'Blocos congelados', mech_ice_d: 'O gelo derrete quando outros blocos saem. O número mostra quantas saídas faltam.',
      mech_lock: 'Cadeado e chave', mech_lock_d: 'Blocos com cadeado só se mexem depois que o bloco com a chave sair pela porta.',
      mech_arrow: 'Mão única', mech_arrow_d: 'Blocos com seta só deslizam na direção indicada: na horizontal ou na vertical.',
      mech_cycle: 'Portas camaleão', mech_cycle_d: 'Estas portas trocam de cor a cada jogada. Conte as jogadas para chegar na hora certa.',
      mech_rainbow: 'Bloco arco-íris', mech_rainbow_d: 'O bloco arco-íris sai por qualquer porta aberta.',
      mech_gate: 'Portões', mech_gate_d: 'O portão só abre depois que o número indicado de blocos já tiver saído.',
      tut1: 'Arraste o bloco até a porta da mesma cor.',
      tut2: 'A ordem importa: tire primeiro o bloco azul do caminho.',
      tut3: 'Às vezes é preciso desviar antes de sair. Errou? Use Desfazer.',
      ch_workshop: 'Oficina', ch_pillars: 'Praça dos Pilares', ch_glacier: 'Geleira', ch_vault: 'Cofre', ch_oneway: 'Mão Única',
      ch_chameleon: 'Camaleão', ch_rainbow: 'Arco-Íris', ch_gates: 'Portões', ch_night: 'Noite', ch_coral: 'Recife', ch_volcano: 'Vulcão', ch_cosmos: 'Cosmos',
      frozen: 'Congelado', lockedBlock: 'Trancado', axisOnly: 'Esse bloco só anda na direção da seta',
      selected: (c, x, y) => `Bloco ${c} selecionado, coluna ${x}, linha ${y}. Use as setas para mover.`,
      colorNames: ['vermelho', 'verde', 'amarelo', 'azul', 'roxo', 'laranja', 'turquesa', 'rosa', 'arco-íris'],
      stars: 'estrelas', coins: 'moedas', hints: 'dicas',
      skipCost: 'Pular esta fase?', skipDesc: 'Assista a um anúncio para pular. Você pode voltar e jogar depois.',
      loading: 'Carregando…', chestBtn: 'Baú', controls: 'Controles',
      controlsList: [
        ['Toque', [['Arrastar', 'o bloco segue o dedo; solte para completar'], ['Virar no canto', 'segue para o outro lado sem soltar'], ['Voltar o dedo', 'cancela sem gastar jogada']]],
        ['Joystick', [['Direcional', 'escolhe o bloco'], ['X', 'segura; com ele, o direcional desliza'], ['Analógico direito', 'desliza direto'], ['LB / RB', 'bloco anterior / próximo'], ['Quadrado', 'desfaz'], ['Triângulo', 'dica'], ['Select', 'reinicia'], ['Start', 'pausa'], ['Círculo', 'solta / volta']]],
        ['Teclado', [['W A S D', 'escolhe o bloco'], ['Setas', 'desliza'], ['Q / E ou Tab', 'bloco anterior / próximo'], ['Z', 'desfaz'], ['H', 'dica'], ['R', 'reinicia'], ['Esc ou P', 'pausa'], ['F', 'tela cheia']]],
      ],
    },
    en: {
      tagline: 'Every block has its door',
      tapToStart: 'Tap to start',
      play: 'Play', level: 'Level', levels: 'Levels', daily: 'Daily challenge', map: 'Map', shop: 'Shop', settings: 'Settings',
      moves: 'Moves', goal: 'Goal', undo: 'Undo', restart: 'Restart', hint: 'Hint', pause: 'Paused',
      resume: 'Resume', toMap: 'Go to map', skipLevel: 'Skip level', next: 'Next level', close: 'Close', ok: 'Got it',
      cleared: 'Level clear!', dailyCleared: 'Daily challenge complete!', perfect: 'Perfect!', great: 'Great!', good: 'Done!',
      movesOf: (m, p) => `${m} ${m === 1 ? 'move' : 'moves'} · minimum ${p}`, minShort: 'min.', bestOf: (tm, m) => `Your best: ${tm} · ${m} moves`,
      doubleCoins: 'Double coins', watchAd: 'watch ad', free: 'Free',
      chest: 'Star chest', chestOpen: 'Open chest!', chestReward: (c, h) => `+${c} coins and +${h} hint`,
      noMoves: 'No way out! Undo a move or restart.',
      hintNone: 'No hints left. Get more by watching an ad or in the shop.',
      getHint: 'Get a hint', buyHint: (c) => `Buy for ${c}`,
      locked: 'Locked', boss: 'Boss level', chapter: 'Chapter',
      streak: 'day streak', streakShort: (n) => `${n} ${n === 1 ? 'day' : 'days'}`,
      dailyDesc: 'A new level every day, the same for everyone. Play daily to keep your streak.',
      dailyPlay: "Play today's challenge", dailyDone: 'Done today! Come back tomorrow.', dailyNext: (h) => `Next challenge in ${h}`,
      dailyReward: (c) => `Reward: ${c} coins`,
      shopOffers: 'Offers', shopCoins: 'Coins', shopHints: 'Hints', shopSkins: 'Block style',
      removeAds: 'Remove ads', removeAdsDesc: 'No more ads between levels, forever.', bestValue: 'Best value',
      starter: 'Starter Pack', starterDesc: 'No ads + 1,000 coins + 5 hints + Crystal style',
      coinsPack: (n) => `${n} coins`, freeCoins: (n) => `+${n} free coins`, freeCoinsLeft: (n) => `${n} left today`,
      hintsPack: (n) => `${n} hints`, owned: 'Owned', equipped: 'Equipped', equip: 'Use', buy: 'Buy', restore: 'Restore purchases',
      bought: 'Purchase complete!', cancelled: 'Purchase cancelled.', notEnough: 'Not enough coins.', restored: 'Purchases restored.',
      skin_toy: 'Toy', skin_wood: 'Wood', skin_crystal: 'Crystal', skin_neon: 'Neon',
      sound: 'Sound effects', music: 'Music', haptics: 'Vibration', motion: 'Reduced motion', language: 'Language',
      auto: 'Automatic', on: 'On', off: 'Off', fullscreenKey: 'F key: full screen',
      privacy: 'Privacy', privacyText: 'This game stores progress only on your device. In the store versions, ads are served by Google AdMob, which may use device identifiers according to your consent. You can change consent at any time in Settings.',
      credits: 'Credits', creditsText: 'Door Block — a Lutz Lab game, Rio de Janeiro. Graphics and sounds generated in real time.',
      resetProgress: 'Erase progress', resetConfirm: 'Erase all progress, coins and stars? This cannot be undone.',
      confirm: 'Confirm', cancel: 'Cancel',
      adTest: 'Test ad', adTestDesc: 'An AdMob ad will show here in the store version.', adReward: 'Reward unlocks in', adSkip: 'Close',
      adClose: 'Close without reward', purchaseTest: 'Simulated purchase', purchaseTestDesc: 'Test: you will not be charged.',
      newMech: 'New element!',
      mech_pillar: 'Pillars', mech_pillar_d: "Stone pillars don't move. Use them as stoppers to park a block in the right spot.",
      mech_ice: 'Frozen blocks', mech_ice_d: 'Ice melts as other blocks leave. The number shows how many exits are needed.',
      mech_lock: 'Lock and key', mech_lock_d: 'Locked blocks only move after the block carrying the key leaves through its door.',
      mech_arrow: 'One way', mech_arrow_d: 'Arrow blocks only slide along their arrow: horizontally or vertically.',
      mech_cycle: 'Chameleon doors', mech_cycle_d: 'These doors switch color on every move. Count your moves to arrive on time.',
      mech_rainbow: 'Rainbow block', mech_rainbow_d: 'The rainbow block can leave through any open door.',
      mech_gate: 'Gates', mech_gate_d: 'A gate only opens after the shown number of blocks have left.',
      tut1: 'Drag the block to the door of the same color.',
      tut2: 'Order matters: move the blue block out of the way first.',
      tut3: 'Sometimes you must sidestep before leaving. Made a mistake? Use Undo.',
      ch_workshop: 'Workshop', ch_pillars: 'Pillar Square', ch_glacier: 'Glacier', ch_vault: 'Vault', ch_oneway: 'One Way',
      ch_chameleon: 'Chameleon', ch_rainbow: 'Rainbow', ch_gates: 'Gates', ch_night: 'Night', ch_coral: 'Reef', ch_volcano: 'Volcano', ch_cosmos: 'Cosmos',
      frozen: 'Frozen', lockedBlock: 'Locked', axisOnly: 'This block only moves along its arrow',
      selected: (c, x, y) => `${c} block selected, column ${x}, row ${y}. Use the arrow keys to move.`,
      colorNames: ['red', 'green', 'yellow', 'blue', 'purple', 'orange', 'teal', 'pink', 'rainbow'],
      stars: 'stars', coins: 'coins', hints: 'hints',
      skipCost: 'Skip this level?', skipDesc: 'Watch an ad to skip. You can come back and play it later.',
      loading: 'Loading…', chestBtn: 'Chest', controls: 'Controls',
      controlsList: [
        ['Touch', [['Drag', 'the block follows your finger; release to finish'], ['Turn at a corner', 'keeps going the other way without lifting'], ['Move back', 'cancels without spending a move']]],
        ['Gamepad', [['D-pad', 'choose a block'], ['X', 'hold it; then the D-pad slides'], ['Right stick', 'slides directly'], ['LB / RB', 'previous / next block'], ['Square', 'undo'], ['Triangle', 'hint'], ['Select', 'restart'], ['Start', 'pause'], ['Circle', 'let go / back']]],
        ['Keyboard', [['W A S D', 'choose a block'], ['Arrows', 'slide'], ['Q / E or Tab', 'previous / next block'], ['Z', 'undo'], ['H', 'hint'], ['R', 'restart'], ['Esc or P', 'pause'], ['F', 'full screen']]],
      ],
    },
  };

  let lang = 'pt';
  const I18n = {
    setLang(pref) {
      if (pref === 'pt' || pref === 'en') lang = pref;
      else lang = /^pt/i.test(navigator.language || 'pt') ? 'pt' : 'en';
      document.documentElement.lang = lang === 'pt' ? 'pt-BR' : 'en';
      // Nome do jogo: "Porta Certa" em português, "Door Block" em inglês.
      const name = lang === 'pt' ? ['Porta', 'Certa'] : ['Door', 'Block'];
      document.title = name.join(' ') + ' — Lutz Lab';
      const h = document.querySelector('.title h1');
      if (h && h.children.length >= 2) {
        h.children[0].textContent = name[0];
        const mark = h.children[1].querySelector('.door-mark');
        h.children[1].textContent = name[1];
        if (mark) h.children[1].appendChild(mark);
      }
    },
    get lang() { return lang; },
    locale() { return lang === 'pt' ? 'pt-BR' : 'en-US'; },
    t(key, ...args) {
      const v = (STR[lang] && STR[lang][key]) ?? STR.pt[key];
      if (typeof v === 'function') return v(...args);
      return v === undefined ? key : v;
    },
    STR,
  };
  PC.I18n = I18n;
  PC.t = I18n.t;
})();
