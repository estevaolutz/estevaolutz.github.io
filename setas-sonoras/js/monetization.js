/* Setas Sonoras (EN: Arrowtone) — Lutz Lab
 * monetization.js: interface abstrata de anúncios e compras no app.
 *
 *   SS.Monetization.showRewarded(placement)  → Promise<boolean>  (true = recompensa concedida)
 *   SS.Monetization.showInterstitial(placement) → Promise<void>
 *   SS.Monetization.purchase(productId)      → Promise<boolean>
 *   SS.Monetization.restore()                → Promise<string[]>
 *   SS.Monetization.canShowInterstitial(levelIndex) → boolean (regras de frequência)
 *
 * Hoje usa o adaptador "simulado" (janela dentro do jogo, nada é cobrado, nenhuma rede).
 * Para produção, troque o adaptador por um que use:
 *   - anúncios: @capacitor-community/admob (AdMob.prepareRewardVideoAd / showRewardVideoAd,
 *     AdMob.prepareInterstitial / showInterstitial) — ver README.md;
 *   - compras: RevenueCat (@revenuecat/purchases-capacitor) ou cordova-plugin-purchase.
 * O resto do jogo só conhece esta interface.
 */
(function (SS) {
  'use strict';

  // IDs dos produtos (os mesmos devem ser cadastrados no Google Play Console e no App Store Connect)
  const PRODUCTS = {
    remove_ads: { type: 'non_consumable', price: 'R$ 14,90', usd: 'US$ 2.99' },
    pack_brasil: { type: 'non_consumable', price: 'R$ 9,90', usd: 'US$ 1.99' },
    pack_cosmos: { type: 'non_consumable', price: 'R$ 9,90', usd: 'US$ 1.99' },
    pack_noite: { type: 'non_consumable', price: 'R$ 9,90', usd: 'US$ 1.99' },
    coins_600: { type: 'consumable', price: 'R$ 4,90', usd: 'US$ 0.99' },
    lives_refill: { type: 'consumable', price: 'R$ 2,90', usd: 'US$ 0.99' },        // enche as 5 vidas
    lives_infinite_2h: { type: 'consumable', price: 'R$ 6,90', usd: 'US$ 1.99' }    // vidas infinitas por 2 h
  };

  // Regras do intersticial (decisões de produto — ver MONETIZACAO.md)
  const RULES = {
    firstLevel: 10,         // nunca antes da fase 10 (índice 9 concluído)
    everyLevels: 3,         // no máximo a cada 3 fases concluídas
    minSeconds: 150,        // e com pelo menos 150 s de intervalo
    rewardedPerDay: 12      // teto diário de anúncios recompensados de moedas
  };

  /** Adaptador simulado: mostra uma janela dentro do jogo. */
  const simulated = {
    name: 'simulated',
    rewarded(placement) { return SS.UI.fakeAd(true, placement); },
    interstitial(placement) { return SS.UI.fakeAd(false, placement); },
    purchase(id) { return SS.UI.fakePurchase(id, PRODUCTS[id]); },
    restore() { const o = SS.save.data.owned; return Promise.resolve(Object.keys(o).filter(k => o[k])); }
  };

  let adapter = simulated;
  let busy = false;

  const M = {
    PRODUCTS, RULES,
    setAdapter(a) { adapter = a; },
    adapterName() { return adapter.name; },
    adsRemoved() { return !!SS.save.data.owned.remove_ads; },

    canShowInterstitial(levelIndex) {
      const st = SS.save.data.stats;
      if (M.adsRemoved()) return false;
      if (levelIndex < RULES.firstLevel - 1) return false;
      if (st.levelsSinceAd < RULES.everyLevels) return false;
      if (Date.now() - (st.lastInterstitial || 0) < RULES.minSeconds * 1000) return false;
      return true;
    },
    /** Chamado só ENTRE fases (no botão "Próxima"), nunca durante uma fase. */
    async maybeInterstitial(levelIndex) {
      const st = SS.save.data.stats;
      st.levelsSinceAd++;
      SS.save.write();
      if (!M.canShowInterstitial(levelIndex) || busy) return false;
      busy = true;
      SS.Audio.suspend();
      try { await adapter.interstitial('between_levels'); } catch (e) { /* falha de anúncio nunca trava o jogo */ }
      SS.Audio.resume();
      busy = false;
      st.levelsSinceAd = 0; st.lastInterstitial = Date.now(); SS.save.write();
      return true;
    },
    async showRewarded(placement) {
      if (busy) return false;
      busy = true; SS.Audio.suspend();
      let ok = false;
      try { ok = await adapter.rewarded(placement); } catch (e) { ok = false; }
      SS.Audio.resume(); busy = false;
      if (ok) M.log('rewarded_complete', { placement });
      return ok;
    },
    async showInterstitial(placement) {
      if (M.adsRemoved()) return;
      SS.Audio.suspend();
      try { await adapter.interstitial(placement); } catch (e) { /* */ }
      SS.Audio.resume();
    },
    async purchase(id) {
      let ok = false;
      try { ok = await adapter.purchase(id); } catch (e) { ok = false; }
      if (!ok) return false;
      const d = SS.save.data;
      if (id === 'coins_600') d.coins += 600;
      else if (id === 'lives_refill') SS.Lives.refill();
      else if (id === 'lives_infinite_2h') SS.Lives.addInfinite(2 * 3600000);
      else d.owned[id] = true;
      SS.save.write();
      M.log('purchase', { id });
      return true;
    },
    async restore() {
      const ids = await adapter.restore();
      ids.forEach(id => { if (id in SS.save.data.owned) SS.save.data.owned[id] = true; });
      SS.save.write();
      return ids;
    },
    rewardedCoinsLeft() {
      const st = SS.save.data.stats, today = SS.today();
      if (st.rewardedDay !== today) { st.rewardedDay = today; st.rewardedToday = 0; }
      return RULES.rewardedPerDay - st.rewardedToday;
    },
    /** Pacote liberado (comprado ou em teste de 24 h por anúncio). */
    hasPack(pack) {
      if (!pack) return true;
      const d = SS.save.data;
      return !!d.owned[pack] || (d.trials[pack] || 0) > Date.now();
    },
    trialHours(pack) {
      const left = (SS.save.data.trials[pack] || 0) - Date.now();
      return left > 0 && !SS.save.data.owned[pack] ? Math.ceil(left / 3600000) : 0;
    },
    /** Ganchos de métricas (ligar a um SDK de analytics depois, se desejado). */
    log(evt, data) { if (window.__ssEvents) window.__ssEvents.push([evt, data || {}]); }
  };
  window.__ssEvents = [];
  SS.Monetization = M;
})(window.SS);
