/* Porta Certa — telas em HTML: navegação, mapa, diário, loja, ajustes, modais, avisos. */
(function () {
  'use strict';
  const PC = (window.PC = window.PC || {});
  const U = PC.Util, $ = U.$, $$ = U.$$, t = (...a) => PC.t(...a), icon = U.icon;
  const E = PC.Engine;

  let current = 'splash';
  const history = [];
  const imgCache = {};

  /* ---------- navegação ---------- */
  function show(name, opts) {
    opts = opts || {};
    if (name === current) return;
    const prev = current;
    if (!opts.noHistory && prev !== 'splash' && prev !== 'game') history.push(prev);
    if (opts.clearHistory) history.length = 0;
    $('#scr-' + prev) && $('#scr-' + prev).classList.remove('on');
    current = name;
    const el = $('#scr-' + name);
    el.classList.add('on');
    if (PC.Render && PC.Render.app) {
      PC.Render.setDecor(name === 'menu' || name === 'daily');
      if (name !== 'game') PC.Render.hideBoard();
    }
    if (name !== 'game' && prev === 'game') PC.Audio.world(null);
    if (name === 'menu') refreshMenu();
    if (name === 'map') { buildMap(); setTimeout(scrollMapToCurrent, 30); }
    if (name === 'daily') buildDaily();
    if (name === 'shop') buildShop();
    if (name === 'settings') buildSettings();
    refreshCoins();
    // foco no primeiro controle útil (navegação por teclado)
    setTimeout(() => {
      const f = el.querySelector('[data-autofocus]') || el.querySelector('.node.current') || el.querySelector('.scroll button:not([disabled])') || el.querySelector('.btn, .icon-btn, .node:not(.locked)');
      if (f && document.activeElement === document.body && PC.UI.keyboardUser) f.focus({ preventScroll: true });
    }, 50);
  }
  function back() {
    const top = PC.UI.topModal();
    if (top) { if (!top.locked) top.close(); return true; } // a vitória só sai pelos botões
    if (current === 'game') { PC.Game.pause(); return true; }
    const prev = history.pop() || 'menu';
    if (current === 'menu') return false;
    PC.Audio.play('back');
    show(prev, { noHistory: true });
    return true;
  }

  /* ---------- textos ---------- */
  function applyI18n() {
    $$('[data-i18n]').forEach((e) => (e.textContent = t(e.dataset.i18n)));
    $$('[data-i18n-aria]').forEach((e) => e.setAttribute('aria-label', t(e.dataset.i18nAria)));
    $$('[data-back]').forEach((b) => { b.innerHTML = icon('back'); b.setAttribute('aria-label', t('close')); });
    $('[data-go="settings"]').innerHTML = icon('gear');
    $('#btn-pause').innerHTML = icon('pause');
    $('#btn-undo').innerHTML = icon('undo') + `<span>${t('undo')}</span><kbd>▢</kbd>`;
    $('#btn-restart').innerHTML = icon('restart') + `<span>${t('restart')}</span><kbd>Select</kbd>`;
    $('#btn-map').innerHTML = icon('map') + t('map');
    $('#btn-shop').innerHTML = icon('cart') + t('shop');
    refreshMenu();
  }
  function refreshMenu() {
    const d = PC.Storage.data;
    const next = Math.min(d.unlocked, E.TOTAL_LEVELS);
    $('#btn-play').innerHTML = icon('play') + `<span class="stack">${t('play')}<span class="sub">${t('level')} ${next}</span></span>`;
    const doneToday = d.daily.lastDone === E.dateKey();
    $('#btn-daily').innerHTML = icon('calendar') + `<span class="stack">${t('daily')}<span class="sub">${doneToday ? '✓ ' : ''}${icon('flame')} ${t('streakShort', d.daily.streak)}</span></span>` + (doneToday ? '' : '<span class="badge">!</span>');
    $('#btn-shop').innerHTML = icon('cart') + t('shop') + (d.adFree ? '' : `<span class="badge">${icon('noads')}</span>`);
  }
  function refreshCoins() {
    const d = PC.Storage.data;
    $$('.pill.coin').forEach((p) => (p.innerHTML = icon('coin') + `<span>${U.fmt(d.coins)}</span>`));
    $$('.pill.star').forEach((p) => (p.innerHTML = icon('star') + `<span>${PC.Storage.totalStars()}</span>`));
  }

  /* ---------- aviso rápido ---------- */
  let toastTimer = null;
  function toast(msg, ms) {
    $$('.toast').forEach((x) => x.remove());
    const el = U.el(`<div class="toast" role="status">${msg}</div>`);
    document.body.appendChild(el);
    $('#sr').textContent = el.textContent;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.remove(), ms || 2200);
  }

  /* ---------- modais ---------- */
  const modals = [];
  function modal(html, opts) {
    opts = opts || {};
    const root = $('#modal-root');
    const wrap = U.el(`<div class="modal" role="dialog" aria-modal="true"><div class="sheet">${html}</div></div>`);
    const prevFocus = document.activeElement;
    root.appendChild(wrap);
    const m = {
      el: wrap, locked: opts.dismissable === false,
      close(result) {
        if (m.closed) return; m.closed = true;
        const i = modals.indexOf(m); if (i >= 0) modals.splice(i, 1);
        wrap.classList.add('closing');
        setTimeout(() => wrap.remove(), 200);
        if (prevFocus && prevFocus.focus) try { prevFocus.focus({ preventScroll: true }); } catch (e) {}
        if (opts.onClose) opts.onClose(result);
      },
    };
    modals.push(m);
    if (opts.dismissable !== false) wrap.addEventListener('pointerdown', (e) => { if (e.target === wrap) m.close('dismiss'); });
    wrap.addEventListener('click', (e) => {
      const b = e.target.closest('[data-act]');
      if (b && opts.on && opts.on[b.dataset.act]) { PC.Audio.play('tap'); opts.on[b.dataset.act](m, b); }
    });
    // prende o Tab dentro do modal
    wrap.addEventListener('keydown', (e) => {
      if (e.key !== 'Tab') return;
      const f = $$('button:not([disabled]), [tabindex="0"], select, input', wrap);
      if (!f.length) return;
      const i = f.indexOf(document.activeElement);
      if (e.shiftKey && (i <= 0)) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
    });
    setTimeout(() => { const f = wrap.querySelector('[data-autofocus]') || wrap.querySelector('.btn'); if (f) f.focus({ preventScroll: true, focusVisible: PC.UI.keyboardUser }); }, 60);
    return m;
  }
  function confirmBox(text, onYes) {
    modal(`<h2>${t('confirm')}</h2><p>${text}</p><div class="row"><button class="btn ghost" data-act="no">${t('cancel')}</button><button class="btn coral" data-act="yes">${t('confirm')}</button></div>`, {
      on: { no: (m) => m.close(), yes: (m) => { m.close(); onYes(); } },
    });
  }

  /* ---------- imagens de mecânicas (geradas) ---------- */
  function mechImage(mech) {
    if (imgCache[mech]) return imgCache[mech];
    const T = PC.Tex, c = 96;
    let url;
    if (mech === 'pillar') url = T.pillarDataURL(c);
    else if (mech === 'ice') url = T.blockDataURL(1, 1, c, 3, 'toy', 'ice');
    else if (mech === 'lock') url = T.blockDataURL(1, 1, c, 4, 'toy', 'lock');
    else if (mech === 'key') url = T.blockDataURL(1, 1, c, 2, 'toy', 'key');
    else if (mech === 'arrow') url = T.blockDataURL(2, 1, c / 1.4, 1, 'toy', 'h');
    else if (mech === 'cycle') url = cycleImg(c);
    else if (mech === 'rainbow') url = T.blockDataURL(1, 1, c, 8, 'toy');
    else if (mech === 'gate') url = gateImg(c);
    else url = T.blockDataURL(1, 1, c, 0, 'toy');
    imgCache[mech] = url;
    return url;
  }
  function cycleImg(c) {
    const cv = document.createElement('canvas'); cv.width = cv.height = c; const ctx = cv.getContext('2d');
    PC.Tex.rr(ctx, c * 0.1, c * 0.38, c * 0.8, c * 0.24, c * 0.1);
    const g = ctx.createLinearGradient(0, 0, c, 0); g.addColorStop(0, '#ff4d6d'); g.addColorStop(0.49, '#ff4d6d'); g.addColorStop(0.51, '#3d8bff'); g.addColorStop(1, '#3d8bff');
    ctx.fillStyle = g; ctx.shadowColor = '#fff'; ctx.shadowBlur = c * 0.15; ctx.fill();
    ctx.shadowBlur = 0; ctx.strokeStyle = '#fff'; ctx.lineWidth = c * 0.04;
    ctx.beginPath(); ctx.arc(c / 2, c * 0.5, c * 0.34, -2.6, -0.5); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(c * 0.8, c * 0.26); ctx.lineTo(c * 0.8, c * 0.12); ctx.lineTo(c * 0.68, c * 0.2); ctx.fillStyle = '#fff'; ctx.fill();
    return cv.toDataURL();
  }
  function gateImg(c) {
    const cv = document.createElement('canvas'); cv.width = cv.height = c; const ctx = cv.getContext('2d');
    PC.Tex.rr(ctx, c * 0.1, c * 0.4, c * 0.8, c * 0.2, c * 0.1); ctx.fillStyle = 'rgba(46,212,122,.4)'; ctx.fill();
    ctx.beginPath(); ctx.arc(c / 2, c / 2, c * 0.24, 0, Math.PI * 2); ctx.fillStyle = '#111522'; ctx.fill(); ctx.lineWidth = c * 0.04; ctx.strokeStyle = '#fff'; ctx.stroke();
    ctx.fillStyle = '#fff'; ctx.font = `900 ${c * 0.3}px system-ui, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('3', c / 2, c / 2 + c * 0.01);
    return cv.toDataURL();
  }

  /* ---------- mapa ---------- */
  let mapBuilt = false;
  function buildMap() {
    const d = PC.Storage.data, box = $('#map-scroll');
    const stepY = 96;
    if (!mapBuilt) {
      let html = '';
      const chestNeed = 40;
      const total = PC.Storage.totalStars();
      html += `<div class="card map-chest" id="map-chest"></div>`;
      E.CHAPTERS.forEach((ch, k) => {
        const th = U.THEMES[k];
        const mech = ch.mech;
        html += `<div class="chapter" data-ch="${k}">
          <div class="ch-banner" style="--chc:${th.frame}">
            <div><div class="num">${t('chapter')} ${k + 1}</div><div class="name">${t('ch_' + ch.key)}</div></div>
            <div class="mech">${mech ? `<span>${t('newMech').replace('!', '')}<br><b>${t('mech_' + mech)}</b></span><img alt="" src="${mechImage(mech)}">` : ''}<span class="stars" id="chs-${k}"></span></div>
          </div>
          <div class="path" style="height:${E.CHAPTER_SIZE * stepY + 90}px">`;
        const pts = [];
        for (let i = 0; i < E.CHAPTER_SIZE; i++) {
          const L = k * E.CHAPTER_SIZE + i + 1;
          const x = 50 + Math.sin(i * 0.72 + k * 1.3) * 28, y = 96 + i * stepY;
          pts.push([x, y]);
          html += `<button class="node${L % 10 === 0 ? ' boss' : ''}" data-l="${L}" style="left:${x}%;top:${y}px"></button>`;
        }
        let dd = `M${pts[0][0]} ${pts[0][1]}`;
        for (let i = 1; i < pts.length; i++) dd += ` C${pts[i - 1][0]} ${pts[i - 1][1] + 48},${pts[i][0]} ${pts[i][1] - 48},${pts[i][0]} ${pts[i][1]}`;
        html += `<svg viewBox="0 0 100 ${E.CHAPTER_SIZE * stepY + 90}" preserveAspectRatio="none"><path d="${dd}" fill="none" stroke="rgba(0,0,0,.35)" stroke-width="16" stroke-linecap="round" vector-effect="non-scaling-stroke"/><path d="${dd}" fill="none" stroke="${th.glow}" stroke-opacity=".55" stroke-width="5" stroke-dasharray="2 12" stroke-linecap="round" vector-effect="non-scaling-stroke"/></svg>`;
        html += `</div></div>`;
      });
      box.innerHTML = html;
      // os nós ficam por cima do svg
      $$('.path', box).forEach((p) => { const s = p.querySelector('svg'); p.prepend(s); });
      box.addEventListener('click', (e) => {
        const n = e.target.closest('.node'); if (!n) return;
        const L = +n.dataset.l;
        if (L > PC.Storage.data.unlocked) { PC.Audio.play('invalid'); n.animate([{ transform: 'translateX(-5px)' }, { transform: 'translateX(5px)' }, { transform: 'none' }], { duration: 200 }); return; }
        PC.Audio.play('tap');
        PC.Game.playLevel(L);
      });
      box.addEventListener('click', (e) => { if (e.target.closest('[data-act="chest"]')) PC.Game.openChest(); });
      mapBuilt = true;
    }
    // estado dos nós
    $$('.node', box).forEach((n) => {
      const L = +n.dataset.l, st = d.stars[L] || 0;
      const locked = L > d.unlocked, cur = L === d.unlocked;
      n.className = 'node' + (L % 10 === 0 ? ' boss' : '') + (locked ? ' locked' : st ? ' done' : '') + (cur ? ' current' : '');
      n.innerHTML = `<span class="in">${locked ? icon('lock') : L}</span>` + (locked ? '' : `<span class="st">${[1, 2, 3].map((i) => icon('star', i <= st ? 'on' : '')).join('')}</span>`);
      n.setAttribute('aria-label', `${t('level')} ${L}${locked ? ', ' + t('locked') : st ? ', ' + st + ' ' + t('stars') : ''}`);
      n.tabIndex = locked ? -1 : 0;
    });
    E.CHAPTERS.forEach((ch, k) => {
      let s = 0; for (let i = 1; i <= E.CHAPTER_SIZE; i++) s += d.stars[k * E.CHAPTER_SIZE + i] || 0;
      const el = $('#chs-' + k); if (el) el.textContent = `★ ${s}/${E.CHAPTER_SIZE * 3}`;
    });
    renderChest();
  }
  function renderChest() {
    const el = $('#map-chest'); if (!el) return;
    const d = PC.Storage.data, need = 40, total = PC.Storage.totalStars();
    const have = total - d.chestClaimed * need, ready = have >= need;
    el.innerHTML = `<div class="offer"><div class="art" style="color:#ffb21e">${icon('chest')}</div><div class="txt"><h3>${t('chest')}</h3>
      <div class="progress"><i style="width:${Math.min(100, (have / need) * 100)}%"></i></div><p>${Math.min(have, need)}/${need} ★</p></div>
      ${ready ? `<button class="btn primary small pulse" data-act="chest">${t('chestOpen')}</button>` : ''}</div>`;
  }
  function scrollMapToCurrent() {
    const n = $(`.node[data-l="${PC.Storage.data.unlocked}"]`);
    if (n) { const box = $('#map-scroll'); box.style.scrollBehavior = 'auto'; box.scrollTop = n.offsetTop + n.closest('.chapter').offsetTop - box.clientHeight / 2; box.style.scrollBehavior = ''; }
  }

  /* ---------- desafio diário ---------- */
  let dailyTimer = null;
  function buildDaily() {
    const d = PC.Storage.data, today = E.dateKey(), done = d.daily.lastDone === today;
    const reward = 50 + Math.min(100, d.daily.streak * 10);
    const days = [];
    for (let i = 6; i >= 0; i--) { const dt = new Date(); dt.setDate(dt.getDate() - i); days.push(dt); }
    const wk = PC.I18n.lang === 'pt' ? ['D', 'S', 'T', 'Q', 'Q', 'S', 'S'] : ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
    $('#daily-body').innerHTML = `
      <div class="card" style="text-align:center">
        <div class="streak-big">${icon('flame')}<span>${d.daily.streak}</span></div>
        <p style="font-weight:800;color:#fff">${t('streak')}</p>
        <div class="week">${days.map((dt) => { const k = E.dateKey(dt); const ok = d.daily.history[k]; return `<div class="day${ok ? ' done' : ''}${k === today ? ' today' : ''}">${wk[dt.getDay()]}<div class="dot">${ok ? icon('check') : dt.getDate()}</div></div>`; }).join('')}</div>
      </div>
      <div class="card"><p>${t('dailyDesc')}</p><p style="margin-top:8px;color:#fff;font-weight:800">${icon('coin')} ${t('dailyReward', reward)}</p></div>
      ${done ? `<div class="card" style="text-align:center"><h3>${t('dailyDone')}</h3><p id="daily-count"></p></div>`
        : `<button class="btn coral big wide pulse" id="btn-daily-play" data-autofocus>${icon('play')} ${t('dailyPlay')}</button>`}`;
    const b = $('#btn-daily-play'); if (b) b.onclick = () => { PC.Audio.play('tap'); PC.Game.playDaily(); };
    clearInterval(dailyTimer);
    if (done) {
      const upd = () => {
        const el = $('#daily-count'); if (!el || current !== 'daily') { clearInterval(dailyTimer); return; }
        const now = new Date(), mid = new Date(now); mid.setHours(24, 0, 0, 0);
        const s = Math.floor((mid - now) / 1000), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = s % 60;
        el.textContent = t('dailyNext', `${h}h ${String(m).padStart(2, '0')}m ${String(ss).padStart(2, '0')}s`);
      };
      upd(); dailyTimer = setInterval(upd, 1000);
    }
  }

  /* ---------- loja ---------- */
  const SKINS = [{ id: 'toy', cost: 0 }, { id: 'wood', cost: 800 }, { id: 'crystal', cost: 1500 }, { id: 'neon', cost: 2500 }];
  function buildShop() {
    const d = PC.Storage.data, M = PC.Monetization, lang = PC.I18n.lang;
    const today = E.dateKey();
    const fc = d.freeCoins.date === today ? d.freeCoins.count : 0, fcLeft = Math.max(0, 5 - fc);
    const skinImgs = SKINS.map((s) => imgCache['skin_' + s.id] || (imgCache['skin_' + s.id] = PC.Tex.previewDataURL(s.id, 52)));
    $('#shop-body').innerHTML = `
      <div class="section-t">${t('shopOffers')}</div>
      ${d.purchases.starter_pack ? '' : `<div class="card offer hero"><span class="ribbon">${t('bestValue')}</span><div class="art">${icon('gift')}</div><div class="txt"><h3>${t('starter')}</h3><p>${t('starterDesc')}</p></div>
        <button class="btn primary small" data-buy="starter_pack">${M.price('starter_pack')}</button></div>`}
      <div class="card offer"><div class="art" style="color:#ff6f91">${icon('noads')}</div><div class="txt"><h3>${t('removeAds')}</h3><p>${t('removeAdsDesc')}</p></div>
        ${d.adFree ? `<button class="btn mint small" disabled>${icon('check')}</button>` : `<button class="btn primary small" data-buy="remove_ads">${M.price('remove_ads')}</button>`}</div>
      <div class="section-t">${t('shopCoins')}</div>
      <div class="grid2">
        <div class="tile"><div class="amt">${icon('coin')} 25</div><p style="margin:0;font-size:13px;color:var(--dim)">${t('freeCoinsLeft', fcLeft)}</p><button class="btn mint small" data-free ${fcLeft ? '' : 'disabled'}>${icon('ad')} ${t('free')}</button></div>
        ${['coins_500', 'coins_1500', 'coins_5000'].map((id) => { const p = M.PRODUCTS[id]; return `<div class="tile">${p.tag ? `<span class="ribbon">${p.tag}</span>` : ''}<div class="amt">${icon('coin')} ${U.fmt(p.grant.coins)}</div><button class="btn primary small" data-buy="${id}">${M.price(id)}</button></div>`; }).join('')}
      </div>
      <div class="section-t">${t('shopHints')}</div>
      <div class="grid2">
        <div class="tile"><div class="amt" style="color:var(--yellow)">${icon('bulb')} 5</div><button class="btn primary small" data-hints="5" data-cost="250">${icon('coin')} 250</button></div>
        <div class="tile"><div class="amt" style="color:var(--yellow)">${icon('bulb')} 15</div><button class="btn primary small" data-hints="15" data-cost="650">${icon('coin')} 650</button></div>
      </div>
      <div class="section-t">${t('shopSkins')}</div>
      <div class="grid2">${SKINS.map((s, i) => { const own = d.skins[s.id], eq = d.skin === s.id; return `<div class="tile${eq ? ' sel' : ''}"><img alt="" src="${skinImgs[i]}"><b>${t('skin_' + s.id)}</b>
        ${eq ? `<button class="btn ghost small" disabled>${t('equipped')}</button>` : own ? `<button class="btn blue small" data-equip="${s.id}">${t('equip')}</button>` : `<button class="btn primary small" data-skin="${s.id}" data-cost="${s.cost}">${icon('coin')} ${U.fmt(s.cost)}</button>`}</div>`; }).join('')}</div>
      <div style="margin-top:18px"><button class="btn ghost wide" data-restore>${t('restore')}</button></div>
      <p class="legal" style="margin-top:12px;text-align:center">${lang === 'pt' ? 'Preços de referência; o valor final é o da loja do seu país.' : 'Reference prices; the final price is set by your store.'}</p>`;
    const body = $('#shop-body');
    body.onclick = async (e) => {
      const b = e.target.closest('button'); if (!b || b.disabled) return;
      PC.Audio.play('tap');
      if (b.dataset.buy) {
        const r = await M.purchase(b.dataset.buy);
        toast(r.ok ? t('bought') : t('cancelled'));
        if (r.ok) { PC.Audio.play('chest'); PC.Game.applySkin(); }
        buildShop(); refreshCoins();
      } else if (b.hasAttribute('data-free')) {
        const r = await M.showRewarded('free_coins');
        if (r.rewarded) {
          const dd = PC.Storage.data; if (dd.freeCoins.date !== today) dd.freeCoins = { date: today, count: 0 };
          dd.freeCoins.count++; PC.Storage.addCoins(25); for (let i = 0; i < 4; i++) PC.Audio.play('coin', i);
        }
        buildShop(); refreshCoins();
      } else if (b.dataset.hints) {
        if (PC.Storage.spend(+b.dataset.cost)) { PC.Storage.data.hints += +b.dataset.hints; PC.Storage.save(); PC.Audio.play('coin'); toast(`+${b.dataset.hints} ${t('hints')}`); }
        else toast(t('notEnough'));
        buildShop(); refreshCoins();
      } else if (b.dataset.skin) {
        if (PC.Storage.spend(+b.dataset.cost)) { PC.Storage.data.skins[b.dataset.skin] = true; PC.Storage.data.skin = b.dataset.skin; PC.Storage.save(); PC.Audio.play('chest'); PC.Game.applySkin(); }
        else toast(t('notEnough'));
        buildShop(); refreshCoins();
      } else if (b.dataset.equip) {
        PC.Storage.data.skin = b.dataset.equip; PC.Storage.save(); PC.Game.applySkin(); buildShop();
      } else if (b.hasAttribute('data-restore')) {
        await M.restore(); toast(t('restored'));
      }
    };
  }

  /* ---------- ajustes ---------- */
  function buildSettings() {
    const s = PC.Storage.data.settings;
    const tog = (key, ico, label) => `<div class="set-row">${icon(ico)}<span class="lbl" id="lbl-${key}">${t(label)}</span><button class="tog" role="switch" aria-labelledby="lbl-${key}" aria-checked="${!!s[key]}" data-tog="${key}"></button></div>`;
    $('#settings-body').innerHTML = `
      <div class="card">
        ${tog('sfx', 'sound', 'sound')}
        <div class="set-row"><span style="width:26px"></span><label for="rng-sfx" class="lbl" style="font-weight:600;color:var(--dim)">${t('sound')} · vol.</label><input id="rng-sfx" type="range" min="0" max="1" step="0.05" value="${s.sfxVol}" data-rng="sfxVol"></div>
        ${tog('music', 'music', 'music')}
        <div class="set-row"><span style="width:26px"></span><label for="rng-mus" class="lbl" style="font-weight:600;color:var(--dim)">${t('music')} · vol.</label><input id="rng-mus" type="range" min="0" max="1" step="0.05" value="${s.musicVol}" data-rng="musicVol"></div>
        ${tog('haptics', 'vibrate', 'haptics')}
        <div class="set-row">${icon('motion')}<label class="lbl" for="sel-motion">${t('motion')}</label><select id="sel-motion" data-sel="motion"><option value="auto">${t('auto')}</option><option value="on">${t('on')}</option><option value="off">${t('off')}</option></select></div>
        <div class="set-row">${icon('globe')}<label class="lbl" for="sel-lang">${t('language')}</label><select id="sel-lang" data-sel="lang"><option value="auto">${t('auto')}</option><option value="pt">Português</option><option value="en">English</option></select></div>
        <div class="set-row">${icon('fullscreen')}<span class="lbl">${t('fullscreenKey')}</span><button class="btn ghost small" data-fs>${icon('fullscreen')}</button></div>
      </div>
      <div class="card ctl"><h3>${t('controls')}</h3>${t('controlsList').map(([h, L]) => `<h4>${h}</h4><dl>${L.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>`).join('')}</div>
      <div class="card"><button class="btn ghost wide" data-restore>${t('restore')}</button></div>
      <div class="card"><h3>${t('privacy')}</h3><p class="legal">${t('privacyText')}</p></div>
      <div class="card"><h3>${t('credits')}</h3><p class="legal">${t('creditsText')}</p><p class="legal" style="margin-top:8px">PixiJS 7.4.2 (MIT) · Baloo 2 (SIL OFL 1.1)</p><p class="legal" style="margin-top:4px">v1.0.0 · ${PC.Monetization.provider}</p></div>
      <button class="btn coral wide" data-reset>${icon('trash')} ${t('resetProgress')}</button>`;
    $('#sel-motion').value = s.motion; $('#sel-lang').value = s.lang;
    const body = $('#settings-body');
    body.onclick = (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.tog) { s[b.dataset.tog] = !s[b.dataset.tog]; b.setAttribute('aria-checked', s[b.dataset.tog]); PC.Storage.save(); PC.Game.applySettings(); PC.Audio.play('tap'); }
      if (b.hasAttribute('data-fs')) U.toggleFullscreen();
      if (b.hasAttribute('data-restore')) PC.Monetization.restore().then(() => toast(t('restored')));
      if (b.hasAttribute('data-reset')) confirmBox(t('resetConfirm'), () => { PC.Storage.reset(); mapBuilt = false; PC.Game.applySettings(); toast('OK'); show('menu', { clearHistory: true, noHistory: true }); });
    };
    body.onchange = (e) => {
      const el = e.target;
      if (el.dataset.sel) { s[el.dataset.sel] = el.value; PC.Storage.save(); PC.Game.applySettings(); if (el.dataset.sel === 'lang') { mapBuilt = false; buildSettings(); } }
    };
    body.oninput = (e) => {
      const el = e.target;
      if (el.dataset.rng) { s[el.dataset.rng] = +el.value; PC.Storage.save(); PC.Audio.configure(s); }
    };
  }

  PC.UI = {
    show, back, applyI18n, refreshCoins, refreshMenu, toast, modal, confirmBox, mechImage, buildMap, renderChest,
    get current() { return current; },
    blocked() { return modals.length > 0 || !!document.querySelector('.ad-sim'); },
    topModal() { return modals[modals.length - 1] || null; },
    invalidateMap() { mapBuilt = false; },
    SKINS,
    keyboardUser: false,
  };
  window.addEventListener('keydown', (e) => { if (e.key === 'Tab' || e.key.startsWith('Arrow')) { PC.UI.keyboardUser = true; document.body.classList.add('keys'); } }, true);
  window.addEventListener('pointerdown', () => { PC.UI.keyboardUser = false; }, true);
})();
