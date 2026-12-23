/* Porta Certa — monetização.
 *
 * Interface abstrata (o jogo só fala com ela):
 *   Monetization.init({ storage, onChange })
 *   Monetization.showRewarded(placement)        -> Promise<{ rewarded: boolean }>
 *   Monetization.showInterstitial(placement)    -> Promise<{ shown: boolean }>
 *   Monetization.maybeInterstitial(context)     -> aplica a política de frequência e chama showInterstitial
 *   Monetization.purchase(productId)            -> Promise<{ ok: boolean, productId }>
 *   Monetization.restore()                      -> Promise<{ ok: boolean }>
 *   Monetization.products(), isAdFree(), provider
 *
 * Provedores:
 *   - SimulatedProvider: janelas de teste dentro do jogo (padrão no navegador).
 *   - CapacitorProvider: AdMob (@capacitor-community/admob) + compras
 *     (cordova-plugin-purchase / CdvPurchase). Só é usado quando os plugins
 *     existem no app nativo. NÃO TESTADO AINDA — precisa do app empacotado,
 *     das contas de loja e dos IDs reais. Ver MONETIZACAO.md e README.md.
 */
(function () {
  'use strict';
  const PC = (window.PC = window.PC || {});

  /* ---------- catálogo (preços são sugestões; o preço real vem da loja) ---------- */
  const PRODUCTS = {
    remove_ads:    { type: 'nonconsumable', grant: { adFree: true },                                     price: { pt: 'R$ 14,90', en: 'US$ 2.99' } },
    starter_pack:  { type: 'nonconsumable', grant: { adFree: true, coins: 1000, hints: 5, skin: 'crystal' }, price: { pt: 'R$ 24,90', en: 'US$ 4.99' } },
    coins_500:     { type: 'consumable',    grant: { coins: 500 },                                       price: { pt: 'R$ 4,90',  en: 'US$ 0.99' } },
    coins_1500:    { type: 'consumable',    grant: { coins: 1500 },                                      price: { pt: 'R$ 12,90', en: 'US$ 2.99' }, tag: '+25%' },
    coins_5000:    { type: 'consumable',    grant: { coins: 5000 },                                      price: { pt: 'R$ 34,90', en: 'US$ 7.99' }, tag: '+60%' },
  };

  /* ---------- política de anúncios intersticiais ---------- */
  const POLICY = {
    minLevelCompleted: 10,    // nunca antes de o jogador ter completado a fase 10
    minLevelsBetween: 3,      // no máximo 1 a cada 3–4 fases completadas
    maxLevelsBetween: 4,
    minSecondsBetween: 120,   // e no mínimo 2 minutos entre intersticiais
    graceAfterRewarded: 120,  // se acabou de ver um anúncio com prêmio, não mostrar intersticial logo depois
    sessionGrace: 90,         // nem nos primeiros 90 s de cada sessão
    maxPerSession: 8,
  };

  // IDs de TESTE publicados pelo Google (trocar pelos reais no lançamento)
  const ADMOB_TEST_IDS = {
    android: { rewarded: 'ca-app-pub-3940256099942544/5224354917', interstitial: 'ca-app-pub-3940256099942544/1033173712' },
    ios:     { rewarded: 'ca-app-pub-3940256099942544/1712485313', interstitial: 'ca-app-pub-3940256099942544/4411468910' },
  };

  let storage = null, onChange = () => {};
  const sessionStart = Date.now();
  let lastInterstitial = 0, lastRewarded = 0, sessionInterstitials = 0, levelsSinceAd = 0;
  let nextGap = POLICY.minLevelsBetween;
  const events = []; // registro local para depuração e futura análise (sem enviar nada)

  function log(name, data) {
    events.push({ t: Date.now(), name, ...(data || {}) });
    if (events.length > 200) events.shift();
  }

  /* ---------- provedor simulado (janelas HTML) ---------- */
  const SimulatedProvider = {
    name: 'simulated',
    async init() {},
    showAd(kind) {
      return new Promise((resolve) => {
        const t = PC.t;
        const secs = kind === 'rewarded' ? 5 : 3;
        const ov = document.createElement('div');
        ov.className = 'ad-sim';
        ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
        ov.innerHTML = `<div class="ad-card">
          <div class="ad-badge">${t('adTest')} · ${kind === 'rewarded' ? 'rewarded' : 'interstitial'}</div>
          <div class="ad-art"><div class="ad-spin"></div></div>
          <p>${t('adTestDesc')}</p>
          <p class="ad-count" aria-live="polite"></p>
          <div class="ad-actions">
            ${kind === 'rewarded' ? `<button class="btn ghost small" data-a="abort">${t('adClose')}</button>` : ''}
            <button class="btn primary small" data-a="done" disabled>${t('adSkip')}</button>
          </div></div>`;
        document.body.appendChild(ov);
        const count = ov.querySelector('.ad-count'), done = ov.querySelector('[data-a="done"]');
        let left = secs;
        const tick = () => {
          count.textContent = left > 0 ? (kind === 'rewarded' ? `${t('adReward')} ${left}s` : `${left}s`) : '';
          if (left <= 0) { done.disabled = false; done.focus(); clearInterval(iv); }
          left--;
        };
        const iv = setInterval(tick, 1000); tick();
        ov.addEventListener('click', (e) => {
          const a = e.target.closest('[data-a]'); if (!a || a.disabled) return;
          clearInterval(iv); ov.remove();
          resolve({ completed: a.dataset.a === 'done' });
        });
      });
    },
    showRewarded() { return SimulatedProvider.showAd('rewarded').then((r) => ({ rewarded: r.completed })); },
    showInterstitial() { return SimulatedProvider.showAd('interstitial').then(() => ({ shown: true })); },
    purchase(productId) {
      return new Promise((resolve) => {
        const t = PC.t, p = PRODUCTS[productId];
        const ov = document.createElement('div');
        ov.className = 'ad-sim';
        ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
        ov.innerHTML = `<div class="ad-card"><div class="ad-badge">${t('purchaseTest')}</div>
          <h3>${productId}</h3><p class="price">${p ? p.price[PC.I18n.lang] : ''}</p><p>${t('purchaseTestDesc')}</p>
          <div class="ad-actions"><button class="btn ghost small" data-a="no">${t('cancel')}</button><button class="btn primary small" data-a="yes">${t('confirm')}</button></div></div>`;
        document.body.appendChild(ov);
        ov.querySelector('[data-a="yes"]').focus();
        ov.addEventListener('click', (e) => {
          const a = e.target.closest('[data-a]'); if (!a) return;
          ov.remove(); resolve({ ok: a.dataset.a === 'yes' });
        });
      });
    },
    async restore() { return { ok: true, owned: Object.keys(storage.data.purchases || {}) }; },
  };

  /* ---------- provedor nativo (Capacitor) — esboço pronto para ligar ---------- */
  const CapacitorProvider = {
    name: 'capacitor',
    available() {
      const C = window.Capacitor;
      return !!(C && C.isNativePlatform && C.isNativePlatform() && C.Plugins && C.Plugins.AdMob);
    },
    platform() { return window.Capacitor.getPlatform(); },
    ids() { return ADMOB_TEST_IDS[CapacitorProvider.platform()] || ADMOB_TEST_IDS.android; },
    async init() {
      const { AdMob } = window.Capacitor.Plugins;
      // 1) consentimento (UMP / GDPR) e, no iOS, App Tracking Transparency
      try {
        const info = await AdMob.requestConsentInfo();
        if (info && info.isConsentFormAvailable && info.status === 'REQUIRED') await AdMob.showConsentForm();
      } catch (e) { log('consent_error', { e: String(e) }); }
      try { if (CapacitorProvider.platform() === 'ios') await AdMob.requestTrackingAuthorization(); } catch (e) { /* opcional */ }
      // 2) SDK
      await AdMob.initialize({ initializeForTesting: true }); // trocar para false na publicação
      // 3) loja (cordova-plugin-purchase v13)
      const CP = window.CdvPurchase;
      if (CP) {
        const { store, ProductType, Platform } = CP;
        const plat = CapacitorProvider.platform() === 'ios' ? Platform.APPLE_APPSTORE : Platform.GOOGLE_PLAY;
        store.register(Object.entries(PRODUCTS).map(([id, p]) => ({ id, type: p.type === 'consumable' ? ProductType.CONSUMABLE : ProductType.NON_CONSUMABLE, platform: plat })));
        store.when().approved((tr) => tr.verify()).verified((rc) => rc.finish()).finished((tr) => {
          (tr.products || []).forEach((p) => grant(p.id));
        });
        await store.initialize([plat]);
      }
    },
    async showRewarded() {
      const { AdMob } = window.Capacitor.Plugins;
      await AdMob.prepareRewardVideoAd({ adId: CapacitorProvider.ids().rewarded });
      const item = await AdMob.showRewardVideoAd(); // resolve com o item de recompensa quando o usuário ganha
      return { rewarded: !!item };
    },
    async showInterstitial() {
      const { AdMob } = window.Capacitor.Plugins;
      await AdMob.prepareInterstitial({ adId: CapacitorProvider.ids().interstitial });
      await AdMob.showInterstitial();
      return { shown: true };
    },
    purchase(productId) {
      const CP = window.CdvPurchase; if (!CP) return Promise.resolve({ ok: false });
      const p = CP.store.get(productId); const offer = p && p.getOffer();
      if (!offer) return Promise.resolve({ ok: false });
      // a entrega real acontece no callback .finished() registrado no init
      return CP.store.order(offer).then((err) => ({ ok: !err, pendingGrant: true }));
    },
    async restore() { const CP = window.CdvPurchase; if (CP) await CP.store.restorePurchases(); return { ok: true }; },
  };

  let provider = SimulatedProvider;

  function grant(productId) {
    const p = PRODUCTS[productId]; if (!p) return;
    const d = storage.data;
    if (p.type === 'nonconsumable') { if (d.purchases[productId]) return; d.purchases[productId] = Date.now(); }
    if (p.grant.adFree) d.adFree = true;
    if (p.grant.coins) d.coins += p.grant.coins;
    if (p.grant.hints) d.hints += p.grant.hints;
    if (p.grant.skin) d.skins[p.grant.skin] = true;
    storage.save();
    log('grant', { productId });
    onChange();
  }

  const Monetization = {
    PRODUCTS, POLICY,
    async init(opts) {
      storage = opts.storage; onChange = opts.onChange || onChange;
      if (CapacitorProvider.available()) {
        try { await CapacitorProvider.init(); provider = CapacitorProvider; } catch (e) { log('native_init_failed', { e: String(e) }); provider = SimulatedProvider; }
      }
      await provider.init();
      log('init', { provider: provider.name });
    },
    get provider() { return provider.name; },
    isAdFree() { return !!(storage && storage.data.adFree); },
    products() { return PRODUCTS; },
    price(id) { const p = PRODUCTS[id]; return p ? p.price[PC.I18n.lang] || p.price.en : ''; },
    events,

    async showRewarded(placement) {
      log('rewarded_request', { placement });
      PC.Audio.configure({}); // garante áudio coerente
      let r = { rewarded: false };
      try { r = await provider.showRewarded(placement); } catch (e) { log('rewarded_error', { e: String(e) }); }
      lastRewarded = Date.now();
      if (r.rewarded) { storage.data.stats.adsRewarded++; storage.save(); }
      log('rewarded_result', { placement, rewarded: r.rewarded });
      return r;
    },

    canShowInterstitial(ctx) {
      const d = storage.data, now = Date.now();
      if (d.adFree) return { ok: false, why: 'adFree' };
      if (ctx.inLevel) return { ok: false, why: 'inLevel' };
      if ((ctx.levelCompleted || 0) < POLICY.minLevelCompleted && !ctx.daily) return { ok: false, why: 'early' };
      if (levelsSinceAd < nextGap) return { ok: false, why: 'gap' };
      const relax = !!(PC.debug && PC.debug.testMode); // só nos testes automáticos: ignora os tempos mínimos
      if (relax) return { ok: true };
      if (now - lastInterstitial < POLICY.minSecondsBetween * 1000) return { ok: false, why: 'time' };
      if (now - lastRewarded < POLICY.graceAfterRewarded * 1000) return { ok: false, why: 'rewardedGrace' };
      if (now - sessionStart < POLICY.sessionGrace * 1000) return { ok: false, why: 'sessionGrace' };
      if (sessionInterstitials >= POLICY.maxPerSession) return { ok: false, why: 'cap' };
      return { ok: true };
    },
    /** Chamar a cada fase completada (antes de decidir o intersticial). */
    noteLevelComplete() { levelsSinceAd++; },
    /** Chamar só na transição entre fases (nunca durante uma fase). */
    async maybeInterstitial(ctx) {
      const c = Monetization.canShowInterstitial(ctx);
      log('interstitial_check', { ...ctx, ...c });
      if (!c.ok) return { shown: false, why: c.why };
      return Monetization.showInterstitial('level_transition');
    },
    async showInterstitial(placement) {
      let r = { shown: false };
      try { r = await provider.showInterstitial(placement); } catch (e) { log('interstitial_error', { e: String(e) }); }
      if (r.shown) {
        lastInterstitial = Date.now(); sessionInterstitials++; levelsSinceAd = 0;
        nextGap = POLICY.minLevelsBetween + Math.floor(Math.random() * (POLICY.maxLevelsBetween - POLICY.minLevelsBetween + 1));
        storage.data.stats.adsInterstitial++; storage.save();
      }
      return r;
    },

    async purchase(productId) {
      log('purchase_request', { productId });
      let r = { ok: false };
      try { r = await provider.purchase(productId); } catch (e) { log('purchase_error', { e: String(e) }); }
      if (r.ok && !r.pendingGrant) grant(productId);
      log('purchase_result', { productId, ok: r.ok });
      return { ok: r.ok, productId };
    },
    async restore() { const r = await provider.restore(); onChange(); return r; },

    // para testes automatizados
    _debug: { reset() { lastInterstitial = 0; lastRewarded = 0; levelsSinceAd = 0; sessionInterstitials = 0; nextGap = POLICY.minLevelsBetween; }, set sessionStartOffset(s) { /* noop */ }, state: () => ({ levelsSinceAd, nextGap, sessionInterstitials, lastInterstitial, lastRewarded }) },
  };
  PC.Monetization = Monetization;
})();
