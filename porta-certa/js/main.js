/* Porta Certa — controlador do jogo: entrada (toque/teclado), fluxo das fases,
 * vitória, economia, dicas, tutorial, desafio diário e ligação com anúncios. */
(function () {
  'use strict';
  const PC = (window.PC = window.PC || {});
  const U = PC.Util, E = PC.Engine, R = PC.Render, A = PC.Audio, S = PC.Storage, UI = PC.UI, M = PC.Monetization;
  const $ = U.$, t = (...a) => PC.t(...a), icon = U.icon;
  const params = new URLSearchParams(location.search);

  const HINT_COST = 60, CHEST_NEED = 40;
  const G = {
    level: null, state: null, hist: [], mode: 'level', number: 1, won: false,
    refKeys: [], tutorialStep: 0, hintsThisLevel: 0, restarts: 0, startedAt: 0, run: 0,
  };

  /* ---------- utilidades ---------- */
  const keyOf = (s) => s.blocks.map((b) => (b.alive ? b.x + ',' + b.y : 'x')).join(';') + '|' + (s.moves & 1);
  // meta = solução ótima (calculada pelo A*). 3 estrelas = ótima ou quase
  // (1 jogada de folga a cada 12); 2 estrelas até ~35% acima; senão 1.
  function starsFor(moves, par) {
    if (moves <= par + Math.floor(par / 12)) return 3;
    if (moves <= par + Math.max(2, Math.ceil(par * 0.35))) return 2;
    return 1;
  }
  function reducedMotion() {
    const m = S.data.settings.motion;
    if (m === 'on') return true; if (m === 'off') return false;
    return !!(window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches);
  }
  function buzz(ms) {
    if (!S.data.settings.haptics) return;
    try {
      const H = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Haptics;
      if (H) H.impact({ style: ms > 20 ? 'MEDIUM' : 'LIGHT' });
      else if (navigator.vibrate) navigator.vibrate(ms);
    } catch (e) {}
  }
  function say(msg) { $('#sr').textContent = msg; }

  /* ---------- ajustes ---------- */
  function applySettings() {
    const s = S.data.settings;
    PC.I18n.setLang(s.lang);
    UI.applyI18n();
    A.configure(s);
    const red = reducedMotion();
    R.setReduced(red);
    document.body.classList.toggle('reduced', red);
    UI.refreshCoins();
  }
  function applySkin() {
    R.setMaterial(S.data.skin || 'toy'); A.material(S.data.skin || 'toy');
    if (UI.current === 'game' && G.level) R.buildBoard(G.level, G.state, { material: S.data.skin });
    R.setDecor(false); if (UI.current === 'menu') R.setDecor(true);
  }

  /* ---------- iniciar fases ---------- */
  function playLevel(L) {
    L = Math.max(1, Math.min(L, E.TOTAL_LEVELS));
    G.mode = 'level'; G.number = L;
    start(E.getLevel(L));
  }
  function playDaily() {
    G.mode = 'daily'; G.number = 0;
    start(E.getDaily());
  }
  function start(lvl) {
    cancelDrag(); selId = null; G.run++;
    G.level = lvl; G.state = E.newState(lvl); G.hist = []; G.won = false; G.hintsThisLevel = 0; G.restarts = 0; G.startedAt = Date.now(); clockReset();
    // estados da solução de referência (para dica instantânea e tutorial)
    G.refKeys = []; { const s = E.newState(lvl); G.refKeys.push(keyOf(s)); for (const m of lvl.solution) { E.apply(s, E.simulate(lvl, s, m.id, m.dir)); G.refKeys.push(keyOf(s)); } }
    UI.show('game');
    R.setTheme(lvl.chapter || 0); A.world(lvl.chapter || 0);
    R.showBoardRoot();
    updateArea();
    R.buildBoard(lvl, G.state, { animateIn: true, material: S.data.skin });
    setHud();
    positionFocus();
    A.play('whoosh');
    // tutorial e mecânicas novas
    $('#tut-slot').innerHTML = '';
    if (lvl.tutorial) { $('#tut-slot').innerHTML = `<div class="tut">${t(lvl.tutorial)}</div>`; setTimeout(tutorialTick, 700); }
    const intro = lvl.intro;
    if (intro && !S.data.seenIntro[intro]) setTimeout(() => mechIntro(intro), 650);
  }
  function updateArea() {
    const hud = $('#scr-game .hud').getBoundingClientRect(), ctr = $('#scr-game .controls').getBoundingClientRect();
    const tut = G.level && G.level.tutorial ? 64 : 0;
    R.setArea({ top: hud.bottom + 12 + tut, bottom: window.innerHeight - ctr.top + 14 });
  }
  function positionFocus() {
    const r = R.boardScreenRect, f = $('#board-focus');
    if (!r) return;
    Object.assign(f.style, { left: r.x + 'px', top: r.y + 'px', width: r.w + 'px', height: r.h + 'px' });
    f.setAttribute('aria-label', `${t('level')} ${G.number || t('daily')}`);
  }
  function setHud() {
    const lvl = G.level, d = S.data;
    $('#hud-lvl').textContent = G.mode === 'daily' ? t('daily') : `${t('level')} ${G.number}`;
    $('#hud-ch').innerHTML = G.mode === 'daily' ? lvl.daily : (lvl.boss ? `<span class="boss" title="${t('boss')}">${icon('crown')}</span> ` : '') + t('ch_' + E.CHAPTERS[lvl.chapter || 0].key);
    const st = starsFor(G.state.moves, lvl.par);
    $('#hud-moves').innerHTML = `<b>${G.state.moves}</b> <small>${t('minShort')} ${lvl.par}</small>`;
    clockDraw();
    $('#hud-moves').setAttribute('aria-label', t('movesOf', G.state.moves, lvl.par));
    $('#hud-stars').innerHTML = [1, 2, 3].map((i) => icon('star', i <= st ? '' : 'off')).join('');
    const hb = $('#btn-hint');
    hb.innerHTML = icon('bulb') + `<span>${t('hint')}</span><kbd>△</kbd>` + `<span class="badge" style="background:${d.hints ? 'var(--coral)' : 'var(--mint)'}">${d.hints ? d.hints : '+'}</span>`;
    $('#btn-undo').disabled = !G.hist.length;
  }

  /* ---------- cronômetro: corre a partir da primeira jogada; para em pausa, janelas e vitória ---------- */
  const fmtTime = (ms) => { const s = Math.floor(ms / 1000); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
  let clockLast = 0, clockTxt = null;
  function clockReset() { G.timeMs = 0; G.timerOn = false; clockTxt = null; clockDraw(); }
  function clockDraw() { const el = $('#hud-clock'); if (!el) return; const x = '⏱ ' + fmtTime(G.timeMs || 0); if (x !== clockTxt) { clockTxt = x; el.textContent = x; } }
  setInterval(() => {
    const now = performance.now(), dt = Math.min(1000, now - clockLast); clockLast = now;
    if (G.timerOn && !G.won && UI.current === 'game' && !UI.topModal() && !document.hidden) { G.timeMs += dt; clockDraw(); }
  }, 200);

  /* ---------- jogadas ---------- */
  function refuse(id, dir, why, dragging) {
    const st = G.state, pan = R.viewPan(id);
    if (why === 'frozen') { A.play('frozen', pan); R.nudge(id, dir, 'frozen'); UI.toast(`${t('frozen')}: ${E.iceLeft(st.blocks[id], st)}`, 1200); }
    else if (why === 'locked') { A.play('rattle', pan); R.nudge(id, dir, 'locked'); UI.toast(t('lockedBlock'), 1200); }
    else if (why === 'axis') { A.play('invalid', pan); if (!dragging) R.nudge(id, dir, 'axis'); UI.toast(t('axisOnly'), 1400); }
    else { A.play('invalid', pan); if (!dragging) R.nudge(id, dir, 'stuck'); }
    buzz(8);
  }
  /** Uma jogada. opts.speed: px/ms do dedo; opts.touched: já encostou (sem 2ª batida);
   *  opts.corner: quina, a imagem continua presa ao dedo. */
  function tryMove(id, dir, opts) {
    opts = opts || {};
    if (UI.current !== 'game' || G.won || UI.blocked()) return false;
    if (drag && drag.id !== id) return false;
    const st = G.state, lvl = G.level, run = G.run;
    const res = E.simulate(lvl, st, id, dir);
    const pan = R.viewPan(id);
    if (!res.moved) { refuse(id, dir, res.reason); return false; }
    G.hist.push(E.cloneState(st));
    E.apply(st, res);
    G.timerOn = true;   // o cronômetro parte na primeira jogada
    R.clearHint(); R.clearGhost();
    const b = st.blocks[id];
    const arrive = () => {
      if (G.run !== run) return;
      if (res.exit) { A.play('exit', b.c, st.exited - 1, pan); buzz(18); }
      else if (res.dist > 0 && !opts.touched && !opts.corner) { A.play('impact', b.w * b.h, res.hit, pan, res.dist); buzz(6); }
      R.updateStatus(G.state);
      if (G.won) setTimeout(() => { if (G.run === run) win(); }, 250);
    };
    let dur = 0;
    if (opts.corner) { R.rebase(id, res.x, res.y); arrive(); }
    else dur = R.moveBlock(res, { onDone: arrive, speed: opts.speed, touched: opts.touched }) || 0;
    if (dur > 30) A.play('slide', res.dist + (res.exit ? 1 : 0), dur, pan);
    A.progress(st.exited / lvl.blocks.length, lvl.blocks.length - st.exited);
    setHud();
    say(res.exit ? `${t('colorNames')[b.c]} ✓` : '');
    const later = (fn, ms) => setTimeout(() => { if (G.run === run && UI.current === 'game') fn(); }, ms);
    if (G.level.tutorial) later(tutorialTick, dur + 60);
    if (E.isWon(st)) { G.won = true; G.timerOn = false; } // a vitória abre quando o último bloco terminar de sair
    else if (!E.legalMoves(lvl, st).length) later(() => UI.toast(t('noMoves'), 2600), dur + 100);
    return true;
  }
  function undo() {
    if (!G.hist.length || G.won) return;
    cancelDrag();
    const was = G.state, keep = selId; G.run++;
    G.state = G.hist.pop();
    A.play('undo'); R.clearHint();
    R.buildBoard(G.level, G.state, {});
    for (const b of G.state.blocks) { const o = was.blocks[b.id]; if (b.alive && (!o.alive || o.x !== b.x || o.y !== b.y)) R.slideFrom(b.id, o.x, o.y); }
    if (keep != null && G.state.blocks[keep] && G.state.blocks[keep].alive) R.setSelected(keep);
    A.progress(G.state.exited / G.level.blocks.length, G.level.blocks.length - G.state.exited);
    setHud(); if (G.level.tutorial) tutorialTick();
  }
  function restart() {
    if (G.won || UI.current !== 'game') return;
    cancelDrag(); selId = null; G.run++; A.progress(0);
    G.restarts++;
    G.state = E.newState(G.level); G.hist = []; clockReset();
    A.play('whoosh');
    R.buildBoard(G.level, G.state, { animateIn: true });
    setHud(); if (G.level.tutorial) setTimeout(tutorialTick, 600);
  }

  /* ---------- dicas ---------- */
  let hintPath = null, hintJob = 0; // caminho da última busca: {estado → jogada}
  function knownMove() {
    const key = keyOf(G.state), k = G.refKeys.indexOf(key);
    if (k >= 0 && k < G.level.solution.length) return G.level.solution[k]; // no caminho da solução ótima
    return (hintPath && hintPath.run === G.level && hintPath.map.get(key)) || null;
  }
  /** Próxima jogada boa, sem travar a tela: busca em fatias de 7 ms. */
  function findMove() {
    const k = knownMove(); if (k) return Promise.resolve(k);
    const lvl = G.level, st = E.cloneState(G.state), key0 = keyOf(st), job = ++hintJob, sv = E.createSolver(lvl, st);
    return new Promise((ok) => {
      const run = () => {
        if (job !== hintJob || G.level !== lvl || keyOf(G.state) !== key0) return ok(undefined); // o jogador já mexeu
        const sol = sv.step(7);
        if (sol === undefined) return setTimeout(run, 4);
        if (!sol || !sol.length) return ok(null);
        const map = new Map(), s = E.cloneState(st);
        for (const m of sol) { map.set(keyOf(s), m); E.apply(s, E.simulate(lvl, s, m.id, m.dir)); }
        hintPath = { run: lvl, map };
        ok(sol[0]);
      };
      run();
    });
  }
  let hinting = false;
  async function useHint() {
    if (G.won || hinting || UI.current !== 'game' || UI.blocked()) return;
    const d = S.data;
    if (d.hints <= 0) return hintOffer();
    hinting = true; const btn = $('#btn-hint'); btn.classList.add('busy');
    const mv = await findMove();
    hinting = false; btn.classList.remove('busy');
    if (mv === undefined || UI.current !== 'game' || G.won) return;
    if (!mv) { UI.toast(t('noMoves')); return; }
    d.hints--; d.stats.hintsUsed++; S.save(); G.hintsThisLevel++;
    R.showHint(mv.id, mv.dir); R.setSelected(mv.id); announceSel(mv.id); A.play('hint');
    setHud();
  }
  function hintOffer() {
    UI.modal(`<div class="kicker">${t('hint')}</div><h2>${icon('bulb')} ${t('getHint')}</h2><p>${t('hintNone')}</p>
      <div class="btns"><button class="btn mint" data-act="ad" data-autofocus>${icon('ad')} ${t('getHint')} · ${t('watchAd')}</button>
      <button class="btn primary" data-act="buy">${icon('coin')} ${t('buyHint', HINT_COST)}</button>
      <button class="btn ghost small" data-act="close">${t('close')}</button></div>`, {
      on: {
        ad: async (m) => { m.close(); const r = await M.showRewarded('hint'); if (r.rewarded) { S.data.hints += 1; S.save(); useHint(); } },
        buy: (m) => { if (S.spend(HINT_COST)) { S.data.hints += 1; S.save(); m.close(); UI.refreshCoins(); A.play('coin'); useHint(); } else UI.toast(t('notEnough')); },
        close: (m) => m.close(),
      },
    });
  }

  /* ---------- tutorial ---------- */
  function tutorialTick() {
    if (!G.level || !G.level.tutorial || G.won) { R.clearTutorial(); return; }
    const k = G.refKeys.indexOf(keyOf(G.state));
    if (k >= 0 && k === G.state.moves && k < G.level.solution.length) { const m = G.level.solution[k]; R.tutorialHand(m.id, m.dir); }
    else R.clearTutorial();
  }

  function mechIntro(mech) {
    S.data.seenIntro[mech] = true; S.save();
    A.play('hint');
    UI.modal(`<div class="kicker">${t('newMech')}</div><img class="mech-img" alt="" src="${UI.mechImage(mech)}"><h2>${t('mech_' + mech)}</h2><p>${t('mech_' + mech + '_d')}</p>
      ${mech === 'lock' ? `<img class="mech-img" style="width:70px;height:70px" alt="" src="${UI.mechImage('key')}">` : ''}
      <div class="btns"><button class="btn primary" data-act="ok" data-autofocus>${t('ok')}</button></div>`, { on: { ok: (m) => m.close() } });
  }

  /* ---------- vitória ---------- */
  function win() {
    const d = S.data, lvl = G.level, moves = G.state.moves;
    const stars = starsFor(moves, lvl.par);
    let coins = 0, title;
    if (G.mode === 'level') {
      const L = G.number, prev = d.stars[L] || 0;
      if (!prev) coins = 10 + 5 * (stars - 1) + (lvl.boss ? 10 : 0);
      else coins = stars > prev ? 5 * (stars - prev) : 2;
      d.stars[L] = Math.max(prev, stars);
      d.bestMoves[L] = Math.min(d.bestMoves[L] || 1e9, moves);
      d.bestTime = d.bestTime || {};
      G.prevBestTime = d.bestTime[L] || 0;
      d.bestTime[L] = Math.min(d.bestTime[L] || 1e12, Math.round(G.timeMs));
      if (L >= d.unlocked) d.unlocked = Math.min(E.TOTAL_LEVELS, L + 1);
      title = stars === 3 ? t('perfect') : stars === 2 ? t('great') : t('good');
    } else {
      const today = lvl.daily, y = new Date(); y.setDate(y.getDate() - 1);
      if (d.daily.lastDone !== today) {
        d.daily.streak = d.daily.lastDone === E.dateKey(y) ? d.daily.streak + 1 : 1;
        d.daily.best = Math.max(d.daily.best, d.daily.streak);
        d.daily.lastDone = today; d.daily.history[today] = stars;
        coins = 50 + Math.min(100, (d.daily.streak - 1) * 10);
      }
      title = t('dailyCleared');
    }
    d.coins += coins; d.stats.cleared++; d.stats.moves += moves;
    S.save();
    M.noteLevelComplete();
    R.clearTutorial(); R.clearHint(); R.setSelected(null);
    R.winAnim(); A.play('win'); buzz(30);
    setTimeout(() => victoryModal(stars, coins, title), 800);
  }
  function victoryModal(stars, coins, title) {
    const lvl = G.level, d = S.data;
    const chestReady = S.totalStars() - d.chestClaimed * CHEST_NEED >= CHEST_NEED;
    const canNext = G.mode === 'level' && G.number < E.TOTAL_LEVELS;
    let doubled = false;
    const m = UI.modal(`<div class="kicker">${G.mode === 'daily' ? t('daily') : t('level') + ' ' + G.number}</div><h2>${title}</h2>
      <div class="big-stars">${[1, 2, 3].map(() => icon('star')).join('')}</div>
      <p class="v-stats">⏱ ${fmtTime(G.timeMs)} · ${t('movesOf', G.state.moves, lvl.par)}</p>
      ${G.mode === 'level' && G.prevBestTime ? `<p class="v-rec">${t('bestOf', fmtTime(Math.min(G.prevBestTime, G.timeMs)), d.bestMoves[G.number])}</p>` : ''}
      ${coins ? `<div class="reward" id="v-coins">${icon('coin')}<span>+0</span></div>` : ''}
      <div class="btns">
        ${coins ? `<button class="btn mint" data-act="double">${icon('ad')} ${t('doubleCoins')} <span class="sub">· ${t('watchAd')}</span></button>` : ''}
        ${canNext ? `<button class="btn primary big" data-act="next" data-autofocus>${t('next')} ${icon('play')}</button>` : ''}
        <div class="row">${chestReady ? `<button class="btn violet small" data-act="chest">${icon('chest')} ${t('chestBtn')}</button>` : ''}<button class="btn ghost small" data-act="map" ${canNext ? '' : 'data-autofocus'}>${icon('map')} ${G.mode === 'daily' ? t('close') : t('toMap')}</button></div>
      </div>`, {
      dismissable: false,
      on: {
        double: async (mm, b) => {
          if (doubled) return;
          const r = await M.showRewarded('double_coins');
          if (r.rewarded) { doubled = true; S.addCoins(coins); b.disabled = true; countUp(coins * 2, coins); for (let i = 0; i < 5; i++) A.play('coin', i); UI.refreshCoins(); }
        },
        next: async (mm) => { mm.close(); await M.maybeInterstitial({ levelCompleted: G.number, inLevel: false, daily: false }); playLevel(G.number + 1); },
        map: async (mm) => {
          mm.close();
          if (G.mode === 'level') await M.maybeInterstitial({ levelCompleted: G.number, inLevel: false });
          UI.show(G.mode === 'daily' ? 'daily' : 'map', { clearHistory: true });
        },
        chest: (mm, b) => { b.disabled = true; openChest(); },
      },
    });
    // estrelas acendem uma a uma, em silêncio (sem som de contagem)
    const els = m.el.querySelectorAll('.big-stars .ico');
    for (let i = 0; i < stars; i++) setTimeout(() => { els[i].classList.add('on'); }, 250 + i * 280);
    if (coins) setTimeout(() => countUp(coins, 0), 250 + stars * 280);
    UI.refreshCoins();
  }
  function countUp(to, from) {
    const el = document.querySelector('#v-coins span'); if (!el) return;
    const o = { v: from };
    U.Tween.to(o, { v: to }, 700, U.Ease.outCubic, () => { el.textContent = '+' + Math.round(o.v); });
  }
  function openChest() {
    const d = S.data;
    if (S.totalStars() - d.chestClaimed * CHEST_NEED < CHEST_NEED) return;
    d.chestClaimed++; d.coins += 100; d.hints += 1; S.save();
    A.play('chest'); R.confetti(60);
    UI.modal(`<div class="kicker">${t('chest')}</div><div style="font-size:90px;color:#ffb21e;line-height:1">${icon('chest')}</div><h2>${t('chestReward', 100, 1)}</h2><div class="btns"><button class="btn primary" data-act="ok" data-autofocus>${t('ok')}</button></div>`, { on: { ok: (m) => m.close() } });
    UI.refreshCoins(); UI.renderChest();
  }

  /* ---------- pausa / pular ---------- */
  function pause() {
    if (UI.current !== 'game' || UI.topModal()) return;
    if (G.won) return; // a vitória já está abrindo
    cancelDrag();
    A.play('tap');
    const s = S.data.settings;
    UI.modal(`<h2>${t('pause')}</h2>
      <div class="btns">
        <button class="btn primary big" data-act="resume" data-autofocus>${icon('play')} ${t('resume')}</button>
        <button class="btn blue" data-act="restart">${icon('restart')} ${t('restart')}</button>
        <button class="btn ghost" data-act="map">${icon('map')} ${G.mode === 'daily' ? t('close') : t('toMap')}</button>
        ${G.mode === 'level' ? `<button class="btn mint small" data-act="skip">${icon('skip')} ${t('skipLevel')} · ${t('watchAd')}</button>` : ''}
        <div class="row">
          <button class="btn ghost small" data-act="sfx" aria-pressed="${s.sfx}">${icon('sound')} ${s.sfx ? t('on') : t('off')}</button>
          <button class="btn ghost small" data-act="music" aria-pressed="${s.music}">${icon('music')} ${s.music ? t('on') : t('off')}</button>
        </div>
      </div>`, {
      on: {
        resume: (m) => m.close(),
        restart: (m) => { m.close(); restart(); },
        map: (m) => { m.close(); UI.show(G.mode === 'daily' ? 'daily' : 'map', { clearHistory: true }); },
        skip: async (m) => {
          m.close();
          const r = await M.showRewarded('skip_level');
          if (r.rewarded) { if (G.number >= S.data.unlocked) { S.data.unlocked = Math.min(E.TOTAL_LEVELS, G.number + 1); S.save(); } playLevel(G.number + 1); }
        },
        sfx: (m, b) => { s.sfx = !s.sfx; S.save(); applySettings(); b.innerHTML = `${icon('sound')} ${s.sfx ? t('on') : t('off')}`; b.setAttribute('aria-pressed', s.sfx); },
        music: (m, b) => { s.music = !s.music; S.save(); applySettings(); b.innerHTML = `${icon('music')} ${s.music ? t('on') : t('off')}`; b.setAttribute('aria-pressed', s.music); },
      },
    });
  }

  /* ---------- entrada: toque / mouse (regra do arrasto em drag.js) ---------- */
  let drag = null;
  const now = () => performance.now();
  function startDrag(id, x, y, pid, t) {
    const cell = R.cell;
    drag = { id, pid, last: { x: 0, y: 0 }, jump: false };
    const d = drag;
    R.grab(id);
    d.ctl = PC.Drag.create({
      x, y, t, cell,
      query: (dir) => E.simulate(G.level, G.state, id, dir),
      hooks: {
        dir: (dir) => { const r = E.simulate(G.level, G.state, id, dir); if (r.moved) R.showGhost(r); else R.clearGhost(); },
        touch: (dir, v) => { const s = Math.min(1, v / 1.4), b = G.state.blocks[id]; R.touch(id, dir, s); A.play('impact', b.w * b.h, E.simulate(G.level, G.state, id, dir).hit, R.viewPan(id), 0.6 + s * 4); buzz(6); },
        blocked: (dir, why) => refuse(id, dir, why, true),
        // depois desta jogada, dá para seguir para o lado pedido?
        canTurn: (dir, side) => { const s = E.cloneState(G.state), r = E.simulate(G.level, s, id, dir); if (!E.apply(s, r) || r.exit) return false; const n = E.simulate(G.level, s, id, side); return n.dist > 0 || !!n.exit; },
        commit: (dir, v, info) => {
          if (info.corner) {
            // a jogada vale já; a imagem segue o dedo sem parar
            const from = Object.assign({}, G.state.blocks[id]);
            if (!tryMove(id, dir, { corner: true })) return false;
            const to = G.state.blocks[id];
            d.base = { x: (from.x - to.x) * cell, y: (from.y - to.y) * cell };
            return true;
          }
          d.sent = tryMove(id, dir, { speed: v, touched: info.touched });
          return d.sent;
        },
        jump: () => { d.jump = true; },
      },
    });
    R.setSelected(id); announceSel(id);
  }
  function dragMove(x, y, t) {
    const d = drag, before = { x: d.last.x, y: d.last.y };
    d.jump = false; d.base = null;
    const o = d.ctl.move(x, y, t);
    if (d.sent) { finishDrag(); return; }
    if (d.base) { before.x += d.base.x; before.y += d.base.y; }
    R.dragTo(d.id, o.x, o.y, d.jump ? before : null);
    d.last = { x: o.x, y: o.y };
    A.rub(d.ctl.speed * Math.min(1, Math.hypot(o.x - before.x, o.y - before.y)), G.state.blocks[d.id].w * G.state.blocks[d.id].h, R.viewPan(d.id));
  }
  function finishDrag() { if (!drag) return; const id = drag.id; drag = null; A.rub(0); R.release(id); }
  function cancelDrag() { if (!drag) return; drag.ctl.end(0, 0, now(), true); finishDrag(); }
  function bindPointer() {
    const cv = R.app.view;
    cv.addEventListener('pointerdown', (e) => {
      A.unlock();
      if (UI.current !== 'game' || UI.blocked() || G.won || drag || (e.pointerType === 'mouse' && e.button)) return;
      const id = R.pick(e.clientX, e.clientY, G.state);
      if (id < 0) { R.setSelected(null); selId = null; return; }
      try { cv.setPointerCapture(e.pointerId); } catch (err) {}
      PC.Pad && PC.Pad.drop();
      startDrag(id, e.clientX, e.clientY, e.pointerId, e.timeStamp || now());
      A.play('grab', R.viewPan(id));
      e.preventDefault();
    });
    cv.addEventListener('pointermove', (e) => {
      if (!drag || e.pointerId !== drag.pid) return;
      // todos os pontos do quadro contam para a velocidade; o último dá a posição
      const list = e.getCoalescedEvents ? e.getCoalescedEvents() : null;
      if (list && list.length > 1) for (const q of list) { if (!drag) return; dragMove(q.clientX, q.clientY, q.timeStamp); }
      else dragMove(e.clientX, e.clientY, e.timeStamp || now());
    });
    const end = (cancel) => (e) => {
      if (!drag || e.pointerId !== drag.pid) return;
      const d = drag, r = d.ctl.end(e.clientX, e.clientY, e.timeStamp || now(), cancel);
      if (r === 'tap') { A.play('select', R.viewPan(d.id)); UI.current === 'game' && E.blockedReason(G.state.blocks[d.id], G.state, 'up') === 'frozen' && refuse(d.id, 'up', 'frozen', true); }
      if (drag) finishDrag();
    };
    cv.addEventListener('pointerup', end(false));
    cv.addEventListener('pointercancel', end(true));
    cv.addEventListener('lostpointercapture', end(true));
    window.addEventListener('blur', cancelDrag);
  }

  /* ---------- entrada: teclado ---------- */
  let selId = null;
  function aliveIds() {
    return G.state.blocks.filter((b) => b.alive).sort((a, b) => a.y - b.y || a.x - b.x).map((b) => b.id);
  }
  function announceSel(id) {
    selId = id;
    const b = G.state.blocks[id]; if (!b) return;
    say(t('selected', t('colorNames')[b.c], b.x + 1, b.y + 1));
  }
  /* escolher bloco e deslizar sem dedo (teclado e joystick) */
  const canPlay = () => UI.current === 'game' && !UI.blocked() && !G.won && G.state;
  const selAlive = () => selId != null && G.state.blocks[selId] && G.state.blocks[selId].alive;
  function choose(id, quiet) { R.setSelected(id); announceSel(id); if (!quiet) A.play('select', R.viewPan(id)); }
  // o bloco vivo mais perto de (x, y)
  function nearest(x, y) { let b = null, d = 1e9; for (const q of G.state.blocks) if (q.alive) { const e = Math.hypot(q.x + q.w / 2 - x, q.y + q.h / 2 - y); if (e < d) { d = e; b = q.id; } } return b; }
  function ensureSel() { if (selAlive()) return true; const id = nearest(0, 0); if (id != null) choose(id); return false; }
  function chooseDir(dir) {
    if (!canPlay() || !ensureSel()) return;
    const a = G.state.blocks[selId], [dx, dy] = E.DV[dir], ax = a.x + a.w / 2, ay = a.y + a.h / 2;
    let best = null, bd = 1e9;
    for (const b of G.state.blocks) {
      if (!b.alive || b.id === a.id) continue;
      const along = dx ? (dx > 0 ? b.x + b.w - a.x - a.w : a.x - b.x) : dy > 0 ? b.y + b.h - a.y - a.h : a.y - b.y;
      const center = (b.x + b.w / 2 - ax) * dx + (b.y + b.h / 2 - ay) * dy; if (center <= 0.01 || along < 0) continue;
      const gap = dx ? Math.max(0, b.y - a.y - a.h, a.y - b.y - b.h) + (b.y >= a.y + a.h || b.y + b.h <= a.y ? 1 : 0) : Math.max(0, b.x - a.x - a.w, a.x - b.x - b.w) + (b.x >= a.x + a.w || b.x + b.w <= a.x ? 1 : 0);
      const d = center + gap * 2.2 + Math.abs(dx ? b.y + b.h / 2 - ay : b.x + b.w / 2 - ax) * 0.15; if (d < bd) { bd = d; best = b.id; }
    }
    if (best != null) choose(best); else A.play('doorTick');
  }
  function chooseNext(k) {
    if (!canPlay()) return; const ids = aliveIds(); if (!ids.length) return;
    const i = selAlive() ? ids.indexOf(selId) : k > 0 ? -1 : 0; choose(ids[(i + k + ids.length) % ids.length]);
  }
  /** Segura (levanta) o bloco escolhido no joystick; null solta. */
  function hold(v) {
    if (v === null) { if (selAlive()) R.release(selId); return false; }
    if (!canPlay()) return false;
    if (!ensureSel() && selId == null) return false;
    R.grab(selId); A.play('grab', R.viewPan(selId)); return true;
  }
  function slideSelected(dir) {
    if (!canPlay()) return ''; if (!selAlive()) { ensureSel(); return ''; }
    const id = selId, b = G.state.blocks[id], x = b.x + b.w / 2, y = b.y + b.h / 2;
    if (!tryMove(id, dir)) return '';
    if (G.state.blocks[id].alive) { R.setSelected(id); return 'ok'; }
    selId = null; const nx = nearest(x, y); if (nx != null) choose(nx, true); // saiu: escolhe o vizinho
    return 'out';
  }
  function bindKeys() {
    const ARROW = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }, WASD = { w: 'up', a: 'left', s: 'down', d: 'right' };
    window.addEventListener('keydown', (e) => {
      A.unlock();
      const k = e.key.length === 1 ? e.key.toLowerCase() : e.key, mod = e.ctrlKey || e.metaKey || e.altKey;
      // F: tela cheia em qualquer tela (reservada para isso)
      if (k === 'f' && !mod) { e.preventDefault(); if (!e.repeat) U.toggleFullscreen(); return; }
      if (k === 'Escape') { e.preventDefault(); if (!e.repeat) PC.Pad.back(); return; }
      const dir = ARROW[k];
      if (!canPlay()) {
        const a = document.activeElement;
        if (dir && !(a && a.matches('select, input') && (dir === 'left' || dir === 'right')) && !PC.Pad.recent()) { e.preventDefault(); PC.Pad.navigate(dir); }
        return;
      }
      if ((e.ctrlKey || e.metaKey) && k === 'z') { e.preventDefault(); undo(); return; }
      if (mod) return;
      if (dir) { e.preventDefault(); if (!e.repeat && !PC.Pad.recent()) slideSelected(dir); return; }
      if (WASD[k]) { e.preventDefault(); chooseDir(WASD[k]); return; }
      if (k === 'q' || k === 'e') { chooseNext(k === 'q' ? -1 : 1); return; }
      if (e.repeat) return;
      if (k === 'z' || k === 'Backspace') { e.preventDefault(); undo(); return; }
      if (k === 'r') { restart(); return; }
      if (k === 'h') { useHint(); return; }
      if (k === 'p') { pause(); return; }
      const focusBoard = document.activeElement === $('#board-focus');
      if (k === 'Tab' && (focusBoard || document.activeElement === document.body)) {
        const ids = aliveIds(); if (!ids.length) return;
        let i = ids.indexOf(selId);
        if (!focusBoard) { $('#board-focus').focus(); i = selAlive() ? i : e.shiftKey ? ids.length - 1 : 0; }
        else i += e.shiftKey ? -1 : 1;
        if (i < 0 || i >= ids.length) { R.setSelected(null); selId = null; return; } // deixa o Tab sair do tabuleiro
        e.preventDefault(); choose(ids[i]);
      }
    });
  }

  /* ---------- botões ---------- */
  function bindButtons() {
    document.addEventListener('pointerdown', () => A.unlock(), { capture: true });
    document.addEventListener('click', (e) => {
      const go = e.target.closest('[data-go]'); if (go) { A.play('tap'); UI.show(go.dataset.go); return; }
      const bk = e.target.closest('[data-back]'); if (bk) { UI.back(); }
    });
    $('#btn-play').onclick = () => { A.play('tap'); playLevel(S.data.unlocked); };
    $('#btn-daily').onclick = () => { A.play('tap'); UI.show('daily'); };
    $('#btn-pause').onclick = pause;
    $('#btn-undo').onclick = () => { A.play('tap'); undo(); };
    $('#btn-restart').onclick = () => restart();
    $('#btn-hint').onclick = () => { A.play('tap'); useHint(); };
    window.addEventListener('resize', () => setTimeout(() => { cancelDrag(); if (UI.current === 'game') { updateArea(); positionFocus(); } }, 80));
    // botão "voltar" do Android (Capacitor)
    try {
      const App = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App;
      if (App) App.addListener('backButton', () => { if (!UI.back()) App.exitApp(); });
    } catch (e) {}
  }

  /* ---------- partida ---------- */
  async function boot() {
    S.load();
    PC.I18n.setLang(S.data.settings.lang);
    try { R.init($('#stage-wrap')); }
    catch (e) {
      document.body.innerHTML = '<p style="padding:30px;font:18px system-ui;color:#fff">WebGL indisponível neste aparelho. / WebGL is not available on this device.</p>';
      return;
    }
    R.setMaterial(S.data.skin || 'toy'); A.material(S.data.skin || 'toy');
    applySettings();
    A.preload().catch(() => {}); // sons prontos antes do primeiro toque
    bindPointer(); bindKeys(); bindButtons();
    await M.init({ storage: S, onChange: () => { UI.refreshCoins(); UI.refreshMenu(); } });
    if (params.get('test') === '1') { window.PC.debug.testMode = true; if (params.get('quality') !== 'auto') R.lockQuality(); }
    const skip = params.get('skipSplash') === '1';
    setTimeout(() => {
      UI.show('menu', { noHistory: true, clearHistory: true });
      const L = +params.get('level');
      if (L && (L <= S.data.unlocked || window.PC.debug.testMode)) playLevel(L);
      if (params.get('screen')) UI.show(params.get('screen'));
    }, skip ? 0 : 2600);
    if (!skip) setTimeout(() => A.play('logo'), 600);
  }

  PC.Game = { chooseDir, chooseNext, hold, slideSelected, playLevel, playDaily, pause, openChest, applySettings, applySkin, tryMove, undo, restart, useHint };
  PC.debug = {
    get G() { return G; },
    // do início: a solução ótima gravada; no meio: a busca da dica
    solveFromHere() { return G.state.moves === 0 && !G.hist.length ? G.level.solution.slice() : E.solve(G.level, G.state, 200000); },
    findMove, get drag() { return drag; },
    blockRect: (id) => R.blockScreenRect(id),
    starsFor,
    get selId() { return selId; },
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
