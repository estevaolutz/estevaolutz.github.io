/* Porta Certa — salvamento local (localStorage com try/catch e memória de reserva). */
(function () {
  'use strict';
  const PC = (window.PC = window.PC || {});
  const KEY = 'porta-certa-save-v1';

  const DEFAULT = () => ({
    v: 1,
    unlocked: 1,               // maior fase liberada
    stars: {},                 // { [fase]: 1..3 }
    bestMoves: {},
    bestTime: {},
    coins: 100,
    hints: 3,
    adFree: false,
    purchases: {},             // produtos não consumíveis comprados
    skins: { toy: true },
    skin: 'toy',
    settings: { sfx: true, music: true, sfxVol: 0.9, musicVol: 0.5, haptics: true, motion: 'auto', lang: 'auto' },
    daily: { lastDone: null, streak: 0, best: 0, history: {} },
    chestClaimed: 0,           // quantos baús já abertos
    seenIntro: {},             // mecânicas já apresentadas
    freeCoins: { date: null, count: 0 },
    stats: { cleared: 0, moves: 0, hintsUsed: 0, adsRewarded: 0, adsInterstitial: 0, sessions: 0, firstOpen: Date.now() },
  });

  let data = DEFAULT();
  let memoryOnly = false;

  function deepMerge(base, add) {
    for (const k in add) {
      if (add[k] && typeof add[k] === 'object' && !Array.isArray(add[k]) && base[k] && typeof base[k] === 'object') deepMerge(base[k], add[k]);
      else base[k] = add[k];
    }
    return base;
  }

  const Storage = {
    load() {
      try {
        const raw = window.localStorage.getItem(KEY);
        if (raw) data = deepMerge(DEFAULT(), JSON.parse(raw));
      } catch (e) { memoryOnly = true; data = DEFAULT(); }
      data.stats.sessions++;
      Storage.save();
      return data;
    },
    save() {
      if (memoryOnly) return;
      try { window.localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { memoryOnly = true; }
    },
    reset() { data = DEFAULT(); Storage.save(); return data; },
    get data() { return data; },
    get memoryOnly() { return memoryOnly; },
    totalStars() { let s = 0; for (const k in data.stars) s += data.stars[k]; return s; },
    addCoins(n) { data.coins = Math.max(0, data.coins + n); Storage.save(); },
    spend(n) { if (data.coins < n) return false; data.coins -= n; Storage.save(); return true; },
  };
  PC.Storage = Storage;
})();
