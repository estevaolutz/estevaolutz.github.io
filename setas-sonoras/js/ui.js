/* Setas Sonoras (EN: Arrowtone) — Lutz Lab
 * ui.js: telas (abertura, menu, mundos, jogo, loja, ajustes, melodias) e janelas
 * (pausa, vitória, recarga de vidas, dica, nova mecânica, anúncio e compra simulados).
 */
(function (SS) {
  'use strict';
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const t = (...a) => SS.t(...a);
  const HEART = '<svg viewBox="0 0 24 24"><path fill="#ff4d6d" d="M12 21s-7.5-4.6-9.6-9.2C.9 8.4 3 4.5 6.7 4.5c2.1 0 3.7 1.2 5.3 3 1.6-1.8 3.2-3 5.3-3 3.7 0 5.8 3.9 4.3 7.3C19.5 16.4 12 21 12 21z"/></svg>';
  const STAR = '<svg viewBox="0 0 24 24"><path fill="#ffd54a" d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3 6.1 20.6l1.3-6.6L2.5 9.4l6.6-.8z"/></svg>';
  const COIN = '<i class="coin"></i>';
  const LOCK = '<svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" style="vertical-align:-1px"><path d="M7 10V7a5 5 0 0 1 10 0v3h1a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2zm2 0h6V7a3 3 0 0 0-6 0z"/></svg>';

  const UI = { screen: 'splash', mapWorld: 0, modalOpen: false, winOpen: false, adSeconds: 3, lastWin: null };
  let modalClosable = true, modalOnClose = null;

  // vinheta de cada mundo no mapa (o mesmo tema do fundo da fase, em traço)
  const CENAS = {
    aurora: '<path d="M0 34C30 14 52 48 84 26s44-8 76 2M0 50C34 28 60 60 92 40s40-4 68 2"/>', mare: '<path d="M0 40q20-18 40 0t40 0 40 0 40 0M0 58q20-18 40 0t40 0 40 0 40 0M0 76q20-18 40 0t40 0 40 0 40 0"/>',
    zen: '<circle cx="118" cy="52" r="10"/><circle cx="118" cy="52" r="22"/><circle cx="118" cy="52" r="34"/><circle cx="118" cy="52" r="46"/>', blues: '<path d="M10 100V58h20v42M38 100V36h22v64M68 100V66h18v34M94 100V24h24v76M126 100V50h22v50M46 46h6M46 58h6M102 36h8M102 50h8M134 62h6"/>',
    sertao: '<path d="M76 74a40 40 0 1 1 70 0M66 62h90M72 74h78M0 92l34-18 30 14 40-10 56 14"/>', noturno: '<path d="M132 22a34 34 0 1 0 14 56 28 28 0 0 1-14-56z"/><path d="M20 78h52M36 90h60"/>',
    cristal: '<path d="M112 12l34 26-14 46h-40L78 38zM78 38h68M112 12l-20 26 20 46 20-46z"/>', sinfonia: '<path d="M0 30q40-22 80 0t80 0M0 40q40-22 80 0t80 0M0 50q40-22 80 0t80 0M0 60q40-22 80 0t80 0M0 70q40-22 80 0t80 0"/>'
  };

  // ---------- básico ----------
  UI.setAccent = function (world) {
    const r = document.documentElement.style;
    r.setProperty('--acc', world.accent);
    r.setProperty('--acc2', world.notes[1]);
    document.querySelector('meta[name=theme-color]').setAttribute('content', world.bg[0]);
  };
  UI.toast = function (txt) {
    const el = $('toast'); el.textContent = txt; el.classList.add('on');
    clearTimeout(UI._tt); UI._tt = setTimeout(() => el.classList.remove('on'), 1800);
  };
  UI.coins = function () {
    const c = SS.save.data.coins;
    document.querySelectorAll('.coinsN').forEach(e => { e.textContent = c; });
    $('mCoins').textContent = c;
  };
  UI.show = function (name) {
    document.querySelectorAll('.screen').forEach(s => s.classList.toggle('on', s.id === name));
    UI.screen = name;
    SS.Renderer.showBoard(name === 'play' || name === 'menu', name === 'play');
    UI.coins(); UI.tickLives();
    if (name === 'menu') { UI.renderMenu(); SS.Game.start(Math.floor(Math.random() * 50), 'demo'); UI.layoutBoard(); requestAnimationFrame(UI.layoutBoard); }
    if (name === 'map') UI.renderMap();
    if (name === 'shop') UI.renderShop();
    if (name === 'settings') UI.renderSettings();
    if (name === 'melodies') UI.renderMelodies();
    if (name !== 'play' && SS.Audio.ready()) { SS.Audio.startMusic(SS.WORLDS[UI.currentWorld()]); SS.Audio.setLayers(2); }
    const first = document.querySelector('#' + name + ' .btn.primary, #' + name + ' .btn');
    if (first && name !== 'play' && name !== 'splash' && UI.keyboardUser) first.focus({ preventScroll: true });
  };
  UI.currentWorld = () => Math.floor(Math.min(SS.save.data.unlocked, SS.TOTAL_LEVELS - 1) / SS.LEVELS_PER_WORLD);

  UI.refreshText = function () {
    document.documentElement.lang = SS.lang() === 'pt' ? 'pt-BR' : 'en';
    document.title = t('appName');                       // "Setas Sonoras" em português, "Arrowtone" em inglês
    $('gameTitle').innerHTML = SS.lang() === 'pt' ? 'Setas<br>Sonoras' : 'Arrowtone';
    $('hLives').setAttribute('aria-label', t('lives')); $('mLives').setAttribute('aria-label', t('lives'));
    $('tapcue').textContent = t('tapToStart');
    $('tagline').textContent = t('tagline');
    $('bPlay').firstChild.textContent = t('play');
    $('bDaily').firstChild.textContent = t('daily');
    $('bWorlds').lastElementChild.textContent = t('worlds'); $('bShop').lastElementChild.textContent = t('shop'); $('bMelodies').lastElementChild.textContent = t('melodies');
    $('bSettings').setAttribute('aria-label', t('settings'));
    $('mapTitle').textContent = t('worlds'); $('shopTitle').textContent = t('shop'); $('setTitle').textContent = t('settings'); $('melTitle').textContent = t('melodies');
    $('bHint').querySelector('span').textContent = t('hint');
    $('bRestart').lastElementChild.textContent = t('restart');
    $('bPause').setAttribute('aria-label', t('pause'));
    document.querySelectorAll('[data-back]').forEach(b => b.setAttribute('aria-label', t('back')));
    $('mFoot').textContent = t('fullscreenTip'); $('padHint').textContent = t('padHint');
  };

  // ---------- menu ----------
  UI.renderMenu = function () {
    const d = SS.save.data, n = Math.min(d.unlocked, SS.TOTAL_LEVELS - 1), w = SS.WORLDS[Math.floor(n / SS.LEVELS_PER_WORLD)];
    $('bPlaySub').textContent = t('level') + ' ' + (n + 1) + ' · ' + SS.tr(w.name);
    const done = d.daily.doneToday === SS.today();
    const streak = d.daily.last === SS.today() || d.daily.last === SS.yesterday() ? d.daily.streak : 0;
    $('bDailySub').textContent = done ? t('dailyDone') + ' · ' + t('streak') + ' ' + streak : t('streak') + ': ' + streak + ' ' + (streak === 1 ? t('day') : t('days'));
    $('bDaily').classList.toggle('gold', !done && d.tutorialDone);
    UI.setAccent(SS.WORLDS[UI.currentWorld()]);
    SS.Renderer.setWorld(SS.WORLDS[UI.currentWorld()]);
  };

  // ---------- mapa ----------
  UI.renderMap = function () {
    const d = SS.save.data, cw = UI.mapWorld;
    $('worlds').innerHTML = SS.WORLDS.map((w, i) => {
      const first = i * SS.LEVELS_PER_WORLD, locked = d.unlocked < first;
      let st = 0, done = 0;
      for (let k = 0; k < SS.LEVELS_PER_WORLD; k++) { const s = d.stars[first + k] || 0; st += s; if (s) done++; }
      return `<button class="wcard ${i === cw ? 'sel' : ''} ${locked ? 'lock' : ''}" data-w="${i}" style="background:linear-gradient(140deg,${w.bg[1]},${w.bg[2]} 78%,${w.accent}66)">
        <svg class="cena" viewBox="0 0 160 100" preserveAspectRatio="xMaxYMid slice" fill="none" stroke="${w.accent}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${CENAS[w.key]}</svg><h3>${esc(SS.tr(w.name))}</h3>
        <div class="meta">${esc(SS.tr(w.scaleName))} · ${esc(SS.tr(w.mechName))}</div>
        <div class="meta">${locked ? LOCK + ' ' + esc(t('locked')) : '★ ' + st + '/' + SS.LEVELS_PER_WORLD * 3 + ' · ' + done + '/' + SS.LEVELS_PER_WORLD}</div>
        <div class="prog"><i style="width:${(done / SS.LEVELS_PER_WORLD) * 100}%;background:${w.accent}"></i></div></button>`;
    }).join('');
    const first = cw * SS.LEVELS_PER_WORLD;
    UI.setAccent(SS.WORLDS[cw]); SS.Renderer.setWorld(SS.WORLDS[cw]);
    $('levels').innerHTML = Array.from({ length: SS.LEVELS_PER_WORLD }, (_, k) => {
      const n = first + k, s = d.stars[n] || 0, locked = n > d.unlocked, cur = n === d.unlocked && !s;
      return `<button class="lv ${s ? 'done' : ''} ${cur ? 'cur' : ''} ${locked ? 'locked' : ''}" data-n="${n}" ${locked ? 'aria-disabled="true"' : ''} aria-label="${esc(t('level'))} ${n + 1}${locked ? ' (' + esc(t('locked')) + ')' : ''}">${n + 1}${s ? `<span class="st">${'★'.repeat(s)}</span>` : ''}</button>`;
    }).join('');
    const sel = $('worlds').querySelector('.sel');
    if (sel) sel.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'instant' in document.documentElement.style ? 'instant' : 'auto' });
  };

  // ---------- jogo ----------
  /** Atualiza as pílulas de vidas (menu e fase): número, coração e tempo para a próxima vida. */
  UI.tickLives = function () {
    const Lv = SS.Lives, inf = Lv.infinite(), n = Lv.count(), st = Lv.status();
    document.querySelectorAll('.lives').forEach(el => {
      if (!el.querySelector('.hrt svg')) el.querySelector('.hrt').innerHTML = HEART;
      const nb = el.querySelector('.livesN'), txt = inf ? '∞' : String(n);
      if (nb.textContent !== txt) { if (+nb.textContent > n) { el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit'); } nb.textContent = txt; }
      el.classList.toggle('empty', !inf && n <= 0);
      // no jogo só o tempo (cabe no topo); no menu o texto completo
      const tm = el.id === 'hLives' ? (inf ? Lv.fmt(Lv.infiniteLeft()) : Lv.nextIn() ? Lv.fmt(Lv.nextIn()) : '') : st;
      const sm = el.querySelector('.livesT'); if (sm.textContent !== tm) sm.textContent = tm;
    });
    const box = document.getElementById('lmStatus'); if (box) box.textContent = st;
    const bn = document.getElementById('lmN'); if (bn) bn.textContent = inf ? '∞' : n + ' / ' + Lv.MAX;
  };
  UI.hud = function () {
    const G = SS.Game, L = G.level; if (!L) return;
    UI.tickLives();
    $('hLevel').textContent = G.mode === 'daily' ? t('daily') : t('level') + ' ' + (G.index + 1);
    $('hWorld').textContent = SS.tr(SS.WORLDS[L.world].name) + ' · ' + SS.tr(SS.WORLDS[L.world].scaleName);
    $('hintN').textContent = SS.save.data.hints > 0 ? SS.save.data.hints : '+';
    $('hMoves').textContent = t('movesOf', G.moves || 0, G.minMoves || 0);
    UI.clock();
  };
  UI.fmtTime = ms => { const s = Math.floor(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  let clockTxt = '';
  UI.clock = function () { const x = UI.fmtTime(SS.Game.timeMs || 0); if (x !== clockTxt) { clockTxt = x; $('hClock').textContent = '⏱ ' + x; } };
  UI.msg = function (txt, tut) { const m = $('msg'); m.textContent = txt; m.classList.toggle('tut', !!tut); };

  UI.layoutBoard = function () {
    const r = $(UI.screen === 'menu' ? 'menuBoard' : 'board').getBoundingClientRect();
    SS.Renderer.setBoard(SS.Game.level, { x: r.left + 6, y: r.top + 6, w: r.width - 12, h: r.height - 12 });
  };

  UI.startLevel = function (index, mode) {
    UI.closeModal(true);
    // sem vidas não se começa fase: tela de recarga
    if (!SS.Lives.canPlay()) { if (UI.screen === 'play') UI.show('menu'); UI.livesModal('start', () => UI.startLevel(index, mode)); return false; }
    const daily = mode === 'daily';
    const lv = daily ? null : SS.Levels.get(index);
    const wi = daily ? SS.dailyParams(SS.today()).world : lv.world;
    const world = SS.WORLDS[wi];
    SS.Renderer.setWorld(world); UI.setAccent(world);
    UI.show('play');
    SS.Game.start(index, mode);
    UI.layoutBoard();
    requestAnimationFrame(UI.layoutBoard);
    // nova mecânica: apresenta no primeiro nível do mundo
    const seen = SS.save.data.seenMech;
    if (!daily && wi > 0 && !seen[world.key] && index % SS.LEVELS_PER_WORLD === 0) {
      seen[world.key] = true; SS.save.write(); UI.intro(world);
    }
    return true;
  };

  // ---------- janelas ----------
  UI.modal = function (html, opts) {
    opts = opts || {};
    $('modalCard').innerHTML = html;
    $('modal').classList.add('on');
    UI.modalOpen = true; SS.Audio.abafar(true); modalClosable = opts.closable !== false; modalOnClose = opts.onClose || null;
    const f = $('modalCard').querySelector('.btn.primary, .btn');
    if (f && UI.keyboardUser) f.focus({ preventScroll: true });
    return $('modalCard');
  };
  UI.closeModal = function (silent) {
    if (!UI.modalOpen) return;
    $('modal').classList.remove('on'); UI.modalOpen = false; UI.winOpen = false; SS.Audio.abafar(false);
    const cb = modalOnClose; modalOnClose = null;
    if (cb && !silent) cb();
  };
  UI.escape = function () {
    if (UI.modalOpen) { if (modalClosable) UI.closeModal(); else { const m = $('wMenu') || $('lClose') || $('adSkip'); if (m && !m.disabled) m.click(); } return; }
    if (UI.screen === 'play') UI.pause();
    else if (UI.screen !== 'menu' && UI.screen !== 'splash') UI.show('menu');
  };

  UI.pause = function () {
    if (SS.Game.over) return;
    SS.Game.paused = true;
    const s = SS.save.data.settings;
    const c = UI.modal(`<h2>${esc(t('pause'))}</h2>
      <div class="set" style="padding:6px 0"><span>${esc(t('music'))}</span><input type="range" id="pMusic" min="0" max="1" step="0.05" value="${s.music}" aria-label="${esc(t('music'))}">
      <span>${esc(t('sfx'))}</span><input type="range" id="pSfx" min="0" max="1" step="0.05" value="${s.sfx}" aria-label="${esc(t('sfx'))}"></div>
      <div class="btns"><button class="btn primary" id="pRes">${esc(t('resume'))}</button>
      <button class="btn" id="pRestart">${esc(t('restart'))}</button><button class="btn" id="pMenu">${esc(t('menu'))}</button></div>`,
      { onClose: () => { SS.Game.paused = false; } });
    c.querySelector('#pMusic').oninput = e => { SS.Audio.abafar(false); s.music = +e.target.value; SS.Audio.applyVolumes(); SS.save.write(); };
    c.querySelector('#pSfx').oninput = e => { s.sfx = +e.target.value; SS.Audio.applyVolumes(); SS.save.write(); };
    c.querySelector('#pRes').onclick = () => UI.closeModal();
    c.querySelector('#pRestart').onclick = () => { UI.closeModal(true); SS.Game.restart(); UI.hud(); };
    c.querySelector('#pMenu').onclick = () => { UI.closeModal(true); SS.Game.paused = false; UI.show('menu'); };
  };

  UI.intro = function (world) {
    SS.Game.paused = true;
    const icons = {
      bent: '<path d="M14 50 H34 V24 H54" /><path d="M48 16 L58 24 L48 32"/>',
      rotor: '<circle cx="36" cy="36" r="22" stroke-dasharray="6 6"/><path d="M28 36 H46"/><path d="M40 28 L48 36 L40 44"/>',
      portal: '<circle cx="18" cy="36" r="10"/><circle cx="54" cy="36" r="10"/><path d="M4 36 H8 M64 36 H70" />',
      lock: '<rect x="22" y="32" width="28" height="22" rx="5"/><path d="M28 32 V24 a8 8 0 0 1 16 0 V32"/>',
      double: '<path d="M12 36 H48"/><path d="M38 26 L48 36 L38 46"/><path d="M50 26 L60 36 L50 46"/>',
      mix: '<path d="M14 50 H34 V24 H54"/><circle cx="54" cy="50" r="8"/>', all: '<path d="M36 10 L42 30 L62 30 L46 42 L52 62 L36 50 L20 62 L26 42 L10 30 L30 30 Z"/>'
    };
    const c = UI.modal(`<svg width="84" height="84" viewBox="0 0 72 72" fill="none" stroke="${world.accent}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" style="filter:drop-shadow(0 0 10px ${world.accent})">${icons[world.mech] || ''}</svg>
      <p style="margin:4px 0 0">${esc(t('newMech'))} · ${esc(SS.tr(world.name))}</p>
      <h2>${esc(SS.tr(world.mechName))}</h2><p>${esc(SS.tr(world.mechTxt))}</p>
      <p class="dim" style="font-size:14px">${esc(SS.tr(world.scaleName))}</p>
      <div class="btns"><button class="btn primary" id="iOk">${esc(t('play'))}</button></div>`, { onClose: () => { SS.Game.paused = false; } });
    c.querySelector('#iOk').onclick = () => UI.closeModal();
  };

  UI.hintPressed = function () {
    const d = SS.save.data;
    if (SS.Game.over) return;
    if (d.hints > 0) {
      const r = SS.Game.hint();
      if (r === 'ok') { d.hints--; SS.save.write(); UI.hud(); }
      return;
    }
    SS.Game.paused = true;
    const c = UI.modal(`<h2>${esc(t('hint'))}</h2><p>${esc(t('noHints'))}</p>
      <div class="btns"><button class="btn primary" id="hAd">${esc(t('ad'))}: +1 ${esc(t('hint').toLowerCase())}</button>
      <button class="btn" id="hBuy" ${d.coins < 60 ? 'disabled' : ''}>${esc(t('buyHints'))} · ${COIN} 60</button>
      <button class="btn" id="hNo">${esc(t('cancel'))}</button></div>`, { onClose: () => { SS.Game.paused = false; } });
    c.querySelector('#hAd').onclick = async () => {
      UI.closeModal(true);
      const ok = await SS.Monetization.showRewarded('hint');
      SS.Game.paused = false;
      if (ok) { d.hints++; SS.save.write(); UI.hud(); UI.hintPressed(); }
    };
    c.querySelector('#hBuy').onclick = () => { d.coins -= 60; d.hints += 3; SS.save.write(); SS.Audio.sfx('coin'); UI.closeModal(); UI.hud(); UI.coins(); };
    c.querySelector('#hNo').onclick = () => UI.closeModal();
  };

  /** Tela de recarga de vidas. ctx = 'start' (tentou começar fase sem vidas), 'continue' (acabaram no meio
   *  da fase: ao ganhar vida, continua de onde parou) ou 'info' (toque no contador). onGot roda quando
   *  o jogador fica com vida para jogar. */
  UI.livesModal = function (ctx, onGot) {
    const Lv = SS.Lives, d = SS.save.data, M = SS.Monetization, pt = SS.lang() === 'pt';
    if (ctx === 'continue') SS.Audio.sfx('fail');
    const price = id => esc(pt ? M.PRODUCTS[id].price : M.PRODUCTS[id].usd);
    const playing = ctx === 'continue';
    const title = ctx === 'info' ? t('lives') : t('outOfLives');
    const txt = ctx === 'continue' ? t('outOfLivesTxt') : ctx === 'start' ? t('noLivesStart') : (Lv.full() && !Lv.infinite() ? t('livesFullMsg') : '');
    const c = UI.modal(`<h2>${esc(title)}</h2>
      <div class="lives-box"><span class="hrt">${HEART}</span><span id="lmN"></span></div>
      <p class="dim" id="lmStatus" style="margin:0 0 6px"></p>${txt ? `<p>${esc(txt)}</p>` : ''}
      ${Lv.REGEN_ENABLED ? `<p class="dim" style="font-size:13px;margin-top:0">${esc(t('waitRegen', Lv.REGEN_MINUTES))}</p>` : ''}
      <div class="btns"><button class="btn primary" id="lAd">${esc(t('lifeAd'))}</button>
      <div class="row"><button class="btn grow small" id="lOne" ${d.coins < Lv.COST_ONE ? 'disabled' : ''}>${esc(t('lifeCoins'))} · ${COIN} ${Lv.COST_ONE}</button>
      <button class="btn grow small" id="lFill" ${d.coins < Lv.COST_REFILL ? 'disabled' : ''}>${esc(t('refillCoins'))} · ${COIN} ${Lv.COST_REFILL}</button></div>
      <div class="row"><button class="btn grow small" id="lPack">${esc(t('livesPack'))} · ${price('lives_refill')}</button>
      <button class="btn grow small" id="lInf">${esc(t('livesInfinite'))} · ${price('lives_infinite_2h')}</button></div>
      <button class="btn small" id="lClose">${esc(playing ? t('menu') : t('close'))}</button></div>`, { closable: !playing, onClose: () => { if (ctx === 'info') SS.Game.paused = false; else if (!playing && SS.Lives.canPlay() && onGot) onGot(); } });
    if (ctx === 'info' && UI.screen === 'play') SS.Game.paused = true;
    UI.tickLives();
    const got = () => {
      UI.tickLives(); UI.coins();
      if (ctx === 'info') { UI.closeModal(true); UI.livesModal('info'); return; }
      UI.closeModal(true);
      if (playing) { SS.Game.continueWithLife(); UI.msg(SS.t('tapFree')); }
      else if (onGot) onGot();
    };
    const reopen = () => UI.livesModal(ctx, onGot);
    c.querySelector('#lAd').onclick = async () => {
      if (Lv.full() && !playing && ctx === 'info') { UI.toast(t('livesFullMsg')); return; }
      UI.closeModal(true);
      const ok = await M.showRewarded('life');
      if (ok) { Lv.add(1); got(); } else reopen();
    };
    c.querySelector('#lOne').onclick = () => {
      if (d.coins < Lv.COST_ONE) { UI.toast(t('notEnoughCoins')); return; }
      d.coins -= Lv.COST_ONE; Lv.add(1); SS.Audio.sfx('coin'); got();
    };
    c.querySelector('#lFill').onclick = () => {
      if (d.coins < Lv.COST_REFILL) { UI.toast(t('notEnoughCoins')); return; }
      d.coins -= Lv.COST_REFILL; Lv.refill(); SS.Audio.sfx('coin'); got();
    };
    const buy = id => async () => { UI.closeModal(true); if (await M.purchase(id)) got(); else reopen(); };
    c.querySelector('#lPack').onclick = buy('lives_refill');
    c.querySelector('#lInf').onclick = buy('lives_infinite_2h');
    c.querySelector('#lClose').onclick = () => { UI.closeModal(); if (playing) UI.show('menu'); };
    return c;
  };
  UI.fail = function () { UI.livesModal('continue'); };

  UI.win = function (res) {
    const G = SS.Game, last = G.mode === 'campaign' && G.index >= SS.TOTAL_LEVELS - 1;
    UI.lastWin = res;
    // Vitória sem música: só um som curto e discreto (≤ 0,5 s). Nada de fecho, replay ou visualização da
    // melodia (pedido do dono). Ouvir/salvar a melodia ficam como botões pequenos, opcionais.
    const c = UI.modal(`<h2>${esc(t('win'))}</h2>
      <div class="stars">${STAR}${STAR}${STAR}</div>
      <div class="wstats"><span>⏱ ${esc(UI.fmtTime(res.timeMs))}</span><span>${esc(t('movesOf', res.moves, res.minMoves))}</span></div>
      ${res.rec && res.rec.moves ? `<div class="wrec">${esc(t('bestOf', UI.fmtTime(Math.min(res.rec.time, res.timeMs)), Math.min(res.rec.moves, res.moves)))}</div>` : ''}
      <div class="reward">${COIN} +${res.coins}${res.streakBonus ? ` · ${esc(t('dailyReward', res.streakBonus))}` : ''}</div>
      <div class="btns"><button class="btn primary" id="wNext">${esc(G.mode === 'daily' || last ? t('menu') : t('next'))}</button>
      ${G.mode === 'campaign' && !last ? `<button class="btn small" id="wMenu">${esc(t('menu'))}</button>` : ''}
      <div class="win-extra"><button class="btn tiny" id="wListen">▶ ${esc(t('listen'))}</button><button class="btn tiny" id="wSave">${esc(t('saveMelody'))}</button></div></div>`, { closable: false });
    UI.winOpen = true;
    SS.Audio.sfx('win'); SS.Audio.setLayers(2);  // trilha volta ao nível calmo dos menus
    const stars = c.querySelectorAll('.stars svg');
    // estrelas acendem em sequência, em silêncio
    for (let i = 0; i < res.stars; i++) setTimeout(() => { stars[i].classList.add('on'); }, 250 + i * 260);
    UI.coins(); UI.tickLives();
    // celebração: explosões de luz pelo tabuleiro (sem som)
    const L = G.level;
    for (let k = 0; k < 6; k++) setTimeout(() => SS.Renderer.burst(Math.random() * (L.w - 1), Math.random() * (L.h - 1), SS.Renderer.noteColor(k), 40, 340), k * 140);
    const notesMidi = res.melody.map(m => m.midi);
    c.querySelector('#wListen').onclick = () => { SS.Audio.abafar(false); SS.Audio.stopReplay(); SS.Audio.replay(notesMidi, () => {}); };
    c.querySelector('#wSave').onclick = e => {
      const d = SS.save.data;
      d.melodies.unshift({ date: SS.today(), world: G.level.world, inst: d.instrument, notes: res.melody.map(m => m.midi), cols: res.melody.map(m => m.c.map(v => Math.round(v * 255))) });
      d.melodies = d.melodies.slice(0, 60); SS.save.write();
      e.currentTarget.disabled = true; e.currentTarget.textContent = t('saved');
    };
    c.querySelector('#wNext').onclick = async () => {
      SS.Audio.stopReplay();
      UI.closeModal(true);
      if (G.mode === 'daily' || last) { UI.show('menu'); return; }
      await SS.Monetization.maybeInterstitial(G.index);
      UI.startLevel(G.index + 1);
    };
    const m = c.querySelector('#wMenu'); if (m) m.onclick = () => { SS.Audio.stopReplay(); UI.closeModal(true); UI.show('menu'); };
  };

  // ---------- anúncio e compra simulados ----------
  UI.fakeAd = function (rewarded, placement) {
    return new Promise(resolve => {
      const prev = { open: UI.modalOpen };
      const c = UI.modal(`<p style="margin:0">${esc(t('ad'))} · ${esc(placement || '')}</p>
        <div class="adbox"><div><b>Lutz Lab</b><br>${esc(t('adSim'))}</div></div>
        <div class="adbar"><i id="adBar"></i></div>
        <div class="btns"><button class="btn primary" id="adOk" disabled>${esc(rewarded ? t('reward') : t('close'))}</button>
        ${rewarded ? `<button class="btn small" id="adSkip">${esc(t('skip'))}</button>` : ''}</div>`, { closable: false });
      const bar = c.querySelector('#adBar'), ok = c.querySelector('#adOk'), t0 = performance.now(), dur = UI.adSeconds * 1000;
      const step = () => {
        const k = Math.min(1, (performance.now() - t0) / dur); bar.style.width = (k * 100) + '%';
        if (k < 1 && UI.modalOpen) requestAnimationFrame(step); else ok.disabled = false;
      };
      requestAnimationFrame(step);
      ok.onclick = () => { UI.closeModal(true); if (rewarded) { SS.Audio.sfx('coin'); UI.toast(t('reward')); } resolve(true); };
      const sk = c.querySelector('#adSkip'); if (sk) sk.onclick = () => { UI.closeModal(true); resolve(false); };
      void prev;
    });
  };
  UI.fakePurchase = function (id, product) {
    return new Promise(resolve => {
      const names = { remove_ads: t('removeAds'), coins_600: t('coinPack'), lives_refill: t('livesPack'), lives_infinite_2h: t('livesInfinite') };
      const pk = SS.Audio.PACKS[id];
      const name = names[id] || (pk ? SS.tr(pk.name) : id);
      const price = SS.lang() === 'pt' ? product.price : product.usd;
      const c = UI.modal(`<h2>${esc(name)}</h2><p style="font-size:22px;color:#fff;font-weight:800">${esc(price)}</p><p>${esc(t('purchaseSim'))}</p>
        <div class="btns"><button class="btn primary" id="buyOk">${esc(t('confirm'))}</button><button class="btn" id="buyNo">${esc(t('cancel'))}</button></div>`, { onClose: () => resolve(false) });
      c.querySelector('#buyOk').onclick = () => { UI.closeModal(true); SS.Audio.sfx('coin'); resolve(true); };
      c.querySelector('#buyNo').onclick = () => { UI.closeModal(true); resolve(false); };
    });
  };

  // ---------- loja ----------
  UI.renderShop = function () {
    const d = SS.save.data, M = SS.Monetization, pt = SS.lang() === 'pt';
    const price = id => esc(pt ? M.PRODUCTS[id].price : M.PRODUCTS[id].usd);
    let h = '';
    h += `<div class="item glass"><div class="row"><h3>${esc(t('removeAds'))}</h3>${d.owned.remove_ads ? `<span class="tag">${esc(t('owned'))}</span>` : `<button class="btn gold small" data-buy="remove_ads">${price('remove_ads')}</button>`}</div><span class="dim">${esc(t('removeAdsTxt'))}</span></div>`;
    h += `<div class="section-t">${esc(t('packs'))}</div>`;
    Object.keys(SS.Audio.PACKS).forEach(k => {
      const p = SS.Audio.PACKS[k], own = d.owned[k], tr = M.trialHours(k);
      h += `<div class="item glass"><div class="row"><h3>${esc(SS.tr(p.name))}</h3>${own ? `<span class="tag">${esc(t('owned'))}</span>` : tr ? `<span class="tag">${esc(t('trialLeft', tr))}</span>` : ''}</div>
        <span class="dim">${esc(SS.tr(p.txt))}</span>
        ${own ? '' : `<div class="row"><button class="btn primary small" data-buy="${k}">${price(k)}</button>${tr ? '' : `<button class="btn small" data-trial="${k}">${esc(t('try24'))}</button>`}</div>`}</div>`;
    });
    h += `<div class="section-t">${esc(t('instruments'))}</div>`;
    Object.keys(SS.Audio.INSTRUMENTS).forEach(k => {
      const ins = SS.Audio.INSTRUMENTS[k], has = M.hasPack(ins.pack), use = d.instrument === k;
      h += `<div class="inst"><button class="btn icon small" data-prev="${k}" aria-label="${esc(t('listen'))}">▶</button><span class="nm">${esc(SS.tr(ins.name))}</span>
        ${use ? `<span class="tag">${esc(t('inUse'))}</span>` : has ? `<button class="btn small" data-use="${k}">${esc(t('use'))}</button>` : `<span class="tag">${LOCK} ${esc(SS.tr(SS.Audio.PACKS[ins.pack].name))}</span>`}</div>`;
    });
    const Lv = SS.Lives;
    h += `<div class="section-t">${esc(t('lives'))}</div>
      <div class="item glass"><div class="row"><h3>${HEART.replace('<svg', '<svg width="18" height="18" style="vertical-align:-3px"')} ${Lv.infinite() ? '∞' : Lv.count() + ' / ' + Lv.MAX}</h3><span class="dim">${esc(Lv.status())}</span></div>
        <div class="row"><button class="btn small" id="sLifeAd" ${Lv.full() ? 'disabled' : ''}>${esc(t('ad'))}: +1</button><button class="btn small" id="sLifeOne" ${Lv.full() || d.coins < Lv.COST_ONE ? 'disabled' : ''}>+1 · ${COIN} ${Lv.COST_ONE}</button><button class="btn small" id="sLifeFill" ${Lv.full() || d.coins < Lv.COST_REFILL ? 'disabled' : ''}>${esc(t('refillCoins'))} · ${COIN} ${Lv.COST_REFILL}</button></div></div>
      <div class="item glass"><div class="row"><h3>${esc(t('livesPack'))}</h3><button class="btn primary small" data-buy="lives_refill">${price('lives_refill')}</button></div></div>
      <div class="item glass"><div class="row"><h3>${esc(t('livesInfinite'))}</h3><button class="btn primary small" data-buy="lives_infinite_2h">${price('lives_infinite_2h')}</button></div></div>`;
    const left = M.rewardedCoinsLeft();
    h += `<div class="section-t">${esc(t('coins'))}</div>
      <div class="item glass"><div class="row"><h3>${esc(t('freeCoins'))}</h3><button class="btn small" id="sFree" ${left <= 0 ? 'disabled' : ''}>+30 ${COIN}</button></div></div>
      <div class="item glass"><div class="row"><h3>${esc(t('coinPack'))}</h3><button class="btn primary small" data-buy="coins_600">${price('coins_600')}</button></div></div>
      <div class="item glass"><div class="row"><h3>${esc(t('buyHints'))}</h3><button class="btn small" id="sHints" ${d.coins < 60 ? 'disabled' : ''}>${COIN} 60</button></div><span class="dim">${esc(t('hintsLeft', d.hints))}</span></div>`;
    const L = $('shopList'); L.innerHTML = h;
    L.querySelectorAll('[data-buy]').forEach(b => b.onclick = async () => { if (await M.purchase(b.dataset.buy)) { UI.toast('✓'); UI.renderShop(); UI.coins(); UI.tickLives(); } });
    L.querySelectorAll('[data-trial]').forEach(b => b.onclick = async () => {
      if (await M.showRewarded('pack_trial')) { d.trials[b.dataset.trial] = Date.now() + 24 * 3600000; SS.save.write(); UI.renderShop(); }
    });
    L.querySelectorAll('[data-prev]').forEach(b => b.onclick = () => SS.Audio.preview(b.dataset.prev));
    L.querySelectorAll('[data-use]').forEach(b => b.onclick = () => { d.instrument = b.dataset.use; SS.save.write(); SS.Audio.usarInstrumento(); SS.Audio.preview(d.instrument); UI.renderShop(); });
    const fr = $('sFree'); if (fr) fr.onclick = async () => { if (await M.showRewarded('free_coins')) { d.coins += 30; d.stats.rewardedToday++; SS.save.write(); UI.renderShop(); UI.coins(); } };
    $('sHints').onclick = () => { d.coins -= 60; d.hints += 3; SS.save.write(); SS.Audio.sfx('coin'); UI.renderShop(); UI.coins(); };
    $('sLifeAd').onclick = async () => { if (await M.showRewarded('life')) { Lv.add(1); UI.tickLives(); } UI.renderShop(); };
    $('sLifeOne').onclick = () => { d.coins -= Lv.COST_ONE; Lv.add(1); SS.Audio.sfx('coin'); UI.renderShop(); UI.coins(); UI.tickLives(); };
    $('sLifeFill').onclick = () => { d.coins -= Lv.COST_REFILL; Lv.refill(); SS.Audio.sfx('coin'); UI.renderShop(); UI.coins(); UI.tickLives(); };
  };

  // ---------- ajustes ----------
  UI.renderSettings = function () {
    const s = SS.save.data.settings;
    const L = $('setList');
    L.innerHTML = `<div class="set glass">
      <span>${esc(t('music'))}</span><input type="range" id="sMusic" min="0" max="1" step="0.05" value="${s.music}" aria-label="${esc(t('music'))}">
      <span>${esc(t('sfx'))}</span><input type="range" id="sSfx" min="0" max="1" step="0.05" value="${s.sfx}" aria-label="${esc(t('sfx'))}">
      <span>${esc(t('haptics'))}</span><button class="switch ${s.haptics ? 'on' : ''}" id="sHap" role="switch" aria-checked="${s.haptics}" aria-label="${esc(t('haptics'))}"></button>
      <span>${esc(t('language'))}</span><select id="sLang" aria-label="${esc(t('language'))}"><option value="auto">${esc(t('auto'))}</option><option value="pt">Português</option><option value="en">English</option></select>
      <span>${esc(t('motion'))}</span><select id="sMot" aria-label="${esc(t('motion'))}"><option value="auto">${esc(t('auto'))}</option><option value="full">${esc(t('full'))}</option><option value="reduced">${esc(t('reduced'))}</option></select>
      </div>
      <div class="item glass"><div class="row"><button class="btn small" id="sRestore">${esc(t('restore'))}</button><button class="btn small" id="sReset">${esc(t('resetProgress'))}</button></div></div>
      <div class="item glass"><h3>${esc(t('about'))}</h3><span class="dim">${esc(t('appName'))} 1.0 · ${esc(t('madeBy'))}</span><span class="dim">${esc(t('privacy'))}</span></div>
      <div class="item glass"><h3>${esc(t('controls'))}</h3>${t('ctlList').map(([a, b]) => `<div class="ctl"><b>${esc(a)}</b><span class="dim">${esc(b)}</span></div>`).join('')}</div>`;
    $('sLang').value = s.lang; $('sMot').value = s.motion;
    $('sMusic').oninput = e => { s.music = +e.target.value; SS.Audio.applyVolumes(); SS.save.write(); };
    $('sSfx').oninput = e => { s.sfx = +e.target.value; SS.Audio.applyVolumes(); SS.save.write(); };
    $('sSfx').onchange = () => SS.Audio.preview(SS.save.data.instrument);
    $('sHap').onclick = () => { s.haptics = !s.haptics; SS.save.write(); UI.renderSettings(); SS.vibrate(20); };
    $('sLang').onchange = e => { s.lang = e.target.value; SS.save.write(); UI.refreshText(); UI.renderSettings(); };
    $('sMot').onchange = e => { s.motion = e.target.value; SS.save.write(); document.documentElement.classList.toggle('rm', SS.reducedMotion()); };
    $('sRestore').onclick = async () => { const ids = await SS.Monetization.restore(); UI.toast('✓ ' + ids.length); };
    let armed = false;
    $('sReset').onclick = e => {
      if (!armed) { armed = true; e.currentTarget.textContent = t('confirmReset'); return; }
      SS.save.reset(); UI.toast('✓'); UI.show('menu');
    };
  };

  // ---------- melodias ----------
  UI.renderMelodies = function () {
    const d = SS.save.data, L = $('melList');
    if (!d.melodies.length) { L.innerHTML = `<div class="item glass"><span class="dim">${esc(t('noMelodies'))}</span></div>`; return; }
    L.innerHTML = d.melodies.map((m, i) => `<div class="item glass"><div class="row"><h3>${esc(SS.tr(SS.WORLDS[m.world].name))} · ${m.notes.length}♪</h3><span class="dim">${esc(m.date)}</span></div>
      <div class="notes" style="justify-content:flex-start">${m.cols.map(c => `<i style="opacity:.9;background:rgb(${c.join(',')})"></i>`).join('')}</div>
      <div class="row"><button class="btn primary small" data-play="${i}">${esc(t('play2'))}</button><button class="btn small" data-copy="${i}">${esc(t('copy'))}</button><button class="btn small" data-del="${i}">${esc(t('del'))}</button></div></div>`).join('');
    L.querySelectorAll('[data-play]').forEach(b => b.onclick = () => {
      const m = d.melodies[+b.dataset.play], prev = d.instrument;
      SS.Audio.startMusic(SS.WORLDS[m.world]); SS.Renderer.setWorld(SS.WORLDS[m.world]); UI.setAccent(SS.WORLDS[m.world]);
      d.instrument = m.inst; SS.Audio.replay(m.notes, () => { d.instrument = prev; });
    });
    L.querySelectorAll('[data-copy]').forEach(b => b.onclick = async () => {
      const m = d.melodies[+b.dataset.copy];
      const code = 'SETAS1-' + SS.WORLDS[m.world].key + '-' + m.inst + '-' + m.notes.map(n => n.toString(36)).join('.');
      try { await navigator.clipboard.writeText(code); UI.toast(t('copied')); } catch (e) { UI.toast(code.slice(0, 40)); }
    });
    L.querySelectorAll('[data-del]').forEach(b => b.onclick = () => { d.melodies.splice(+b.dataset.del, 1); SS.save.write(); UI.renderMelodies(); });
  };

  SS.UI = UI;
})(window.SS);
