/* Setas Sonoras (EN: Arrowtone) — Lutz Lab
 * core.js: namespace, utilitários, RNG com semente, salvamento local e idiomas.
 */
window.SS = window.SS || {};
(function (SS) {
  'use strict';

  // ---------- utilitários ----------
  SS.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  SS.lerp = (a, b, t) => a + (b - a) * t;
  SS.ease = {
    outCubic: t => 1 - Math.pow(1 - t, 3),
    inCubic: t => t * t * t,
    inOutSine: t => -(Math.cos(Math.PI * t) - 1) / 2,
    outBack: t => { const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); }
  };
  SS.hexToRgb = h => [parseInt(h.slice(1, 3), 16) / 255, parseInt(h.slice(3, 5), 16) / 255, parseInt(h.slice(5, 7), 16) / 255];

  // RNG determinístico (mulberry32) — mesmas fases em todo aparelho
  SS.rng = function (seed) {
    let a = seed >>> 0;
    const r = function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    r.int = n => Math.floor(r() * n);
    r.pick = arr => arr[Math.floor(r() * arr.length)];
    r.shuffle = arr => { for (let i = arr.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [arr[i], arr[j]] = [arr[j], arr[i]]; } return arr; };
    return r;
  };
  SS.hash = function (str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  };

  // data local (nunca toISOString, que é UTC)
  SS.today = function (d) {
    d = d || new Date();
    const p = n => String(n).padStart(2, '0');
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  };
  SS.yesterday = function () { const d = new Date(); d.setDate(d.getDate() - 1); return SS.today(d); };

  SS.reducedMotion = function () {
    const pref = SS.save && SS.save.data.settings.motion;
    if (pref === 'reduced') return true;
    if (pref === 'full') return false;
    try { return window.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { return false; }
  };

  SS.vibrate = function (ms) {
    if (!SS.save || !SS.save.data.settings.haptics) return;
    try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* sem vibração */ }
  };

  // ---------- salvamento ----------
  const KEY = 'lutzlab.setasSonoras.v1';
  const DEFAULTS = () => ({
    version: 1,
    unlocked: 0,            // maior índice de fase liberado (0-based)
    stars: {},              // índice -> 1..3
    best: {},               // índice -> { m: menos lances, t: menor tempo em ms }
    coins: 100,
    hints: 3,
    instrument: 'cristal',
    owned: { remove_ads: false, pack_brasil: false, pack_cosmos: false, pack_noite: false },
    trials: {},             // pack -> timestamp de expiração (anúncio recompensado, 24 h)
    daily: { last: null, streak: 0, best: 0, doneToday: null },
    melodies: [],           // melodias salvas pelo jogador
    lives: { n: 5, ts: 0, infiniteUntil: 0 }, // vidas globais (não voltam ao passar de fase) — ver lives.js
    tutorialDone: false,
    seenMech: {},           // mecânicas já apresentadas
    stats: { levelsSinceAd: 0, lastInterstitial: 0, sessions: 0, firstPlay: null, rewardedToday: 0, rewardedDay: null },
    settings: { music: 0.7, sfx: 0.9, haptics: true, lang: 'auto', motion: 'auto' }
  });

  function merge(base, over) {
    if (!over || typeof over !== 'object') return base;
    for (const k of Object.keys(base)) {
      if (!(k in over)) continue;
      if (base[k] && typeof base[k] === 'object' && !Array.isArray(base[k])) base[k] = merge(base[k], over[k]);
      else base[k] = over[k];
    }
    for (const k of Object.keys(over)) if (!(k in base)) base[k] = over[k];
    return base;
  }

  SS.save = {
    data: DEFAULTS(),
    load(fallback) {
      let raw = null;
      try { raw = localStorage.getItem(KEY); } catch (e) { /* armazenamento indisponível */ }
      try { this.data = merge(DEFAULTS(), raw ? JSON.parse(raw) : (fallback || null)); }
      catch (e) { this.data = DEFAULTS(); }
      if (!this.data.stats.firstPlay) this.data.stats.firstPlay = SS.today();
      return this.data;
    },
    write() {
      try { localStorage.setItem(KEY, JSON.stringify(this.data)); } catch (e) { /* segue sem salvar */ }
      try { window.claude && window.claude.hot && window.claude.hot.snapshot && window.claude.hot.snapshot(() => ({ save: this.data })); } catch (e) { /* */ }
    },
    reset() { this.data = DEFAULTS(); this.write(); }
  };

  // ---------- idiomas ----------
  SS.lang = function () {
    const s = SS.save.data.settings.lang;
    if (s === 'pt' || s === 'en') return s;
    const n = (navigator.language || 'pt').toLowerCase();
    return n.startsWith('pt') ? 'pt' : 'en';
  };
  SS.T = {
    pt: {
      play: 'Jogar', level: 'Fase', worlds: 'Mundos', shop: 'Loja', settings: 'Ajustes', melodies: 'Minhas melodias',
      daily: 'Desafio diário', dailyDone: 'Desafio de hoje concluído', streak: 'Sequência', days: 'dias', day: 'dia',
      continueLvl: 'Continuar', hint: 'Dica', restart: 'Recomeçar', pause: 'Pausa', resume: 'Voltar ao jogo', menu: 'Menu',
      next: 'Próxima fase', listen: 'Ouvir', listenMelody: 'Ouvir melodia', saveMelody: 'Salvar melodia', saved: 'Melodia salva!', copy: 'Copiar código',
      copied: 'Código copiado', arrowsLeft: n => n + (n === 1 ? ' seta restante' : ' setas restantes'),
      tapFree: 'Toque numa seta com caminho livre.', blocked: 'Bloqueada! Pense na ordem.', lockedMsg: 'Trancada — solte antes a seta-chave da mesma cor.',
      outOfLives: 'Sem vidas', outOfLivesTxt: 'Suas vidas acabaram. Ganhe uma vida para continuar de onde parou ou espere a recarga.',
      noLivesStart: 'Você está sem vidas. Ganhe uma vida para jogar ou espere a recarga.', lives: 'Vidas',
      nextLife: tm => '+1 vida em ' + tm, livesFull: 'Vidas cheias', infiniteFor: tm => 'Infinitas: ' + tm,
      lifeAd: 'Assistir anúncio: +1 vida', lifeCoins: '+1 vida', refillCoins: 'Encher vidas', livesPack: 'Pacote de 5 vidas', livesInfinite: 'Vidas infinitas por 2 h',
      livesFullMsg: 'Suas vidas já estão cheias.', waitRegen: m => 'Uma vida volta a cada ' + m + ' minutos.', notEnoughCoins: 'Moedas insuficientes',
      watchLife: 'Assistir anúncio: +1 vida', noHints: 'Sem dicas — assista a um anúncio ou use moedas.',
      win: 'Fase completa!', movesOf: (m, n) => 'Lances ' + m + ' · mínimo ' + n, bestOf: (tm, m) => 'Seu recorde: ' + tm + ' · ' + m + ' lances', coins: 'moedas', stars: 'estrelas',
      music: 'Música', sfx: 'Efeitos e notas', haptics: 'Vibração', language: 'Idioma', motion: 'Movimento',
      auto: 'Automático', reduced: 'Reduzido', full: 'Completo', resetProgress: 'Apagar progresso', confirmReset: 'Tocar de novo para confirmar',
      restore: 'Restaurar compras', about: 'Sobre', back: 'Voltar', close: 'Fechar',
      removeAds: 'Remover anúncios', removeAdsTxt: 'Compra única. Sem intersticiais para sempre; anúncios recompensados continuam opcionais.',
      instruments: 'Instrumentos', packs: 'Pacotes sonoros', owned: 'Seu', use: 'Usar', inUse: 'Em uso', buy: 'Comprar',
      try24: 'Testar 24 h (anúncio)', trialLeft: h => 'teste: ' + h + ' h', freeCoins: 'Moedas grátis (anúncio)', buyHints: '3 dicas',
      coinPack: 'Bolsa de 600 moedas', ad: 'Anúncio', adSim: 'Anúncio simulado — nenhuma rede de anúncios está ligada nesta versão.',
      purchaseSim: 'Compra simulada — nenhum valor é cobrado nesta versão.', confirm: 'Confirmar', cancel: 'Cancelar',
      reward: 'Recompensa recebida', skip: 'Pular', world: 'Mundo', locked: 'Bloqueado', newMech: 'Nova mecânica',
      tut1: 'Toque na seta para soltá-la. Cada seta que sai toca uma nota.',
      tut2: 'Esta seta está bloqueada pela outra. Solte primeiro a da frente.',
      tut3: 'Errar custa uma vida — e as vidas não voltam ao passar de fase. Pense na ordem antes de tocar.',
      dailyTitle: 'Desafio diário', dailyReward: n => '+' + n + ' moedas pela sequência', noMelodies: 'Nenhuma melodia salva ainda. Complete uma fase e toque em “Salvar melodia”.',
      play2: 'Tocar', del: 'Apagar', tagline: 'Puzzle musical de setas', noExit: 'Sem saída nesta configuração — recomece a fase.',
      hintsLeft: n => n + (n === 1 ? ' dica' : ' dicas'), getHint: 'Ganhar dica', fullscreenTip: 'Tecla F: tela cheia',
      privacy: 'Seu progresso fica só neste aparelho. Esta versão não coleta dados nem usa rede.',
      madeBy: 'Feito pela Lutz Lab, Rio de Janeiro.', appName: 'Setas Sonoras', progress: 'Progresso', tapToStart: 'Toque para começar',
      dailyBonus: 'Bônus diário', of: 'de',
      padHint: 'X solta · Triângulo dica · Select recomeça · Start pausa', controls: 'Controles',
      ctlList: [['Toque', 'solta a seta'], ['Joystick: direcional ou analógico', 'escolhe a seta (LB e RB passam por todas)'], ['X', 'solta a seta · confirma nos menus'], ['Círculo', 'volta · pausa na fase'], ['Triângulo', 'dica'], ['Select', 'recomeça a fase'], ['Start', 'pausa'], ['LB e RB no mapa', 'troca de mundo'], ['Teclado', 'setas ou WASD, Enter solta, H dica, R recomeça, Esc pausa'], ['F', 'tela cheia']]
    },
    en: {
      play: 'Play', level: 'Level', worlds: 'Worlds', shop: 'Shop', settings: 'Settings', melodies: 'My melodies',
      daily: 'Daily challenge', dailyDone: "Today's challenge complete", streak: 'Streak', days: 'days', day: 'day',
      continueLvl: 'Continue', hint: 'Hint', restart: 'Restart', pause: 'Paused', resume: 'Resume', menu: 'Menu',
      next: 'Next level', listen: 'Listen', listenMelody: 'Play melody', saveMelody: 'Save melody', saved: 'Melody saved!', copy: 'Copy code',
      copied: 'Code copied', arrowsLeft: n => n + (n === 1 ? ' arrow left' : ' arrows left'),
      tapFree: 'Tap an arrow with a clear path.', blocked: 'Blocked! Mind the order.', lockedMsg: 'Locked — release the matching key arrow first.',
      outOfLives: 'Out of lives', outOfLivesTxt: 'You ran out of lives. Get a life to keep going from here, or wait for a refill.',
      noLivesStart: 'You are out of lives. Get a life to play, or wait for a refill.', lives: 'Lives',
      nextLife: tm => '+1 life in ' + tm, livesFull: 'Lives full', infiniteFor: tm => 'Unlimited: ' + tm,
      lifeAd: 'Watch an ad: +1 life', lifeCoins: '+1 life', refillCoins: 'Refill lives', livesPack: 'Pack of 5 lives', livesInfinite: 'Unlimited lives for 2 h',
      livesFullMsg: 'Your lives are already full.', waitRegen: m => 'One life comes back every ' + m + ' minutes.', notEnoughCoins: 'Not enough coins',
      watchLife: 'Watch an ad: +1 life', noHints: 'No hints left — watch an ad or use coins.',
      win: 'Level complete!', movesOf: (m, n) => 'Moves ' + m + ' · minimum ' + n, bestOf: (tm, m) => 'Your best: ' + tm + ' · ' + m + ' moves', coins: 'coins', stars: 'stars',
      music: 'Music', sfx: 'Effects & notes', haptics: 'Vibration', language: 'Language', motion: 'Motion',
      auto: 'Automatic', reduced: 'Reduced', full: 'Full', resetProgress: 'Erase progress', confirmReset: 'Tap again to confirm',
      restore: 'Restore purchases', about: 'About', back: 'Back', close: 'Close',
      removeAds: 'Remove ads', removeAdsTxt: 'One-time purchase. No interstitials ever; rewarded ads stay optional.',
      instruments: 'Instruments', packs: 'Sound packs', owned: 'Owned', use: 'Use', inUse: 'In use', buy: 'Buy',
      try24: 'Try 24 h (ad)', trialLeft: h => 'trial: ' + h + ' h', freeCoins: 'Free coins (ad)', buyHints: '3 hints',
      coinPack: 'Bag of 600 coins', ad: 'Ad', adSim: 'Simulated ad — no ad network is connected in this build.',
      purchaseSim: 'Simulated purchase — nothing is charged in this build.', confirm: 'Confirm', cancel: 'Cancel',
      reward: 'Reward received', skip: 'Skip', world: 'World', locked: 'Locked', newMech: 'New mechanic',
      tut1: 'Tap the arrow to release it. Every arrow that leaves plays a note.',
      tut2: 'This arrow is blocked by the other one. Release the one in front first.',
      tut3: 'Mistakes cost a life — and lives do not come back when you clear a level. Plan the order before you tap.',
      dailyTitle: 'Daily challenge', dailyReward: n => '+' + n + ' streak coins', noMelodies: 'No saved melodies yet. Finish a level and tap “Save melody”.',
      play2: 'Play', del: 'Delete', tagline: 'A musical arrow puzzle', noExit: 'No way out from here — restart the level.',
      hintsLeft: n => n + (n === 1 ? ' hint' : ' hints'), getHint: 'Get a hint', fullscreenTip: 'F key: fullscreen',
      privacy: 'Your progress stays on this device. This build collects no data and uses no network.',
      madeBy: 'Made by Lutz Lab, Rio de Janeiro.', appName: 'Arrowtone', progress: 'Progress', tapToStart: 'Tap to start',
      dailyBonus: 'Daily bonus', of: 'of',
      padHint: 'X release · Triangle hint · Select restart · Start pause', controls: 'Controls',
      ctlList: [['Touch', 'releases the arrow'], ['Gamepad: D-pad or stick', 'picks an arrow (LB and RB go through all of them)'], ['X', 'releases the arrow · confirms in menus'], ['Circle', 'back · pauses the level'], ['Triangle', 'hint'], ['Select', 'restarts the level'], ['Start', 'pause'], ['LB and RB on the map', 'change world'], ['Keyboard', 'arrows or WASD, Enter releases, H hint, R restarts, Esc pauses'], ['F', 'fullscreen']]
    }
  };
  SS.t = function (key, ...args) {
    const L = SS.T[SS.lang()] || SS.T.pt;
    const v = key in L ? L[key] : SS.T.pt[key];
    return typeof v === 'function' ? v(...args) : (v == null ? key : v);
  };
  SS.tr = obj => (obj && (obj[SS.lang()] || obj.pt)) || '';
})(window.SS);
