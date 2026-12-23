/* Setas Sonoras (EN: Arrowtone) — Lutz Lab
 * main.js: inicialização, laço de animação, toque/teclado, tela cheia (tecla F) e ciclo de vida.
 */
(function (SS) {
  'use strict';
  const $ = id => document.getElementById(id);
  const UI = SS.UI, G = SS.Game;

  function toggleFullscreen() {
    const d = document, el = d.documentElement;
    try {
      if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d);
      else (el.requestFullscreen || el.webkitRequestFullscreen).call(el);
    } catch (e) { /* tela cheia indisponível (ex.: dentro de um app nativo já é tela cheia) */ }
  }
  SS.toggleFullscreen = toggleFullscreen;

  function boot(hot) {
    SS.save.load(hot && hot.save);
    const d = SS.save.data;
    d.stats.sessions++;
    // instrumento de teste expirado volta para o gratuito
    const ins = SS.Audio.INSTRUMENTS[d.instrument];
    if (!ins || !SS.Monetization.hasPack(ins.pack)) d.instrument = 'cristal';
    SS.save.write();
    document.documentElement.classList.toggle('rm', SS.reducedMotion());

    if (!SS.Renderer.init($('gl'))) {
      const n = document.createElement('div'); n.className = 'nogl';
      n.innerHTML = '<p>Este aparelho não oferece WebGL2.<br>This device does not support WebGL2.</p>';
      document.body.appendChild(n);
    }
    UI.refreshText();
    UI.mapWorld = UI.currentWorld();
    SS.Renderer.setWorld(SS.WORLDS[UI.currentWorld()]);
    UI.setAccent(SS.WORLDS[UI.currentWorld()]);

    G.onHud = UI.hud;
    G.onClock = UI.clock;
    G.onMsg = UI.msg;
    G.onWin = res => UI.win(res);
    G.onFail = () => UI.fail();
    // vidas: contador e tempo para a próxima vida, no menu e na fase
    UI.tickLives();
    setInterval(() => { try { UI.tickLives(); } catch (e) { /* */ } }, 1000);
    bindInput();
    SS.Audio.preparar(SS.WORLDS[UI.currentWorld()]);           // sons calculados durante a abertura, num Worker
    setTimeout(() => G.prepararDiario(), 9000);
    requestAnimationFrame(loop);
  }

  // ---------- entrada ----------
  function bindInput() {
    const start = () => {
      if (UI.screen !== 'splash') return;
      SS.Audio.unlock(); SS.Audio.sfx('logo');
      SS.Audio.startMusic(SS.WORLDS[UI.currentWorld()]); SS.Audio.setLayers(2);
      const d = SS.save.data;
      if (!d.tutorialDone && d.unlocked < 3) UI.startLevel(d.unlocked); else UI.show('menu');
    };
    $('splash').addEventListener('click', start);
    // qualquer gesto destrava o áudio (iOS exige gesto)
    ['pointerdown', 'keydown'].forEach(ev => window.addEventListener(ev, () => SS.Audio.unlock(), { capture: true, passive: true }));
    window.addEventListener('pointerdown', () => SS.Input.toque(), true);

    $('board').addEventListener('pointerdown', e => {
      if (UI.modalOpen) return;
      e.preventDefault();
      G.cursor.on = false;
      G.tapAt(e.clientX, e.clientY);
    });
    $('bPlay').onclick = () => UI.startLevel(Math.min(SS.save.data.unlocked, SS.TOTAL_LEVELS - 1));
    $('bDaily').onclick = () => UI.startLevel(0, 'daily');
    $('bWorlds').onclick = () => { UI.mapWorld = UI.currentWorld(); UI.show('map'); };
    $('bShop').onclick = () => UI.show('shop');
    $('bSettings').onclick = () => UI.show('settings');
    $('bMelodies').onclick = () => UI.show('melodies');
    document.querySelectorAll('[data-back]').forEach(b => b.addEventListener('click', () => UI.show('menu')));
    $('worlds').addEventListener('click', e => {
      const c = e.target.closest('[data-w]'); if (!c) return;
      UI.mapWorld = +c.dataset.w; UI.renderMap(); SS.Audio.startMusic(SS.WORLDS[UI.mapWorld]); SS.Audio.setLayers(2);
    });
    $('levels').addEventListener('click', e => {
      const b = e.target.closest('[data-n]'); if (!b) return;
      const n = +b.dataset.n; if (n > SS.save.data.unlocked) { SS.Audio.sfx('blocked'); return; }
      UI.startLevel(n);
    });
    $('bPause').onclick = () => UI.pause();
    $('hLives').onclick = () => { if (!UI.modalOpen && !G.over) UI.livesModal('info'); };
    $('mLives').onclick = () => { if (!UI.modalOpen) UI.livesModal('info'); };
    $('bHint').onclick = () => UI.hintPressed();
    UI.recomecar = () => { if (!G.over || !G.won) { G.restart(); UI.hud(); } };
    $('bRestart').onclick = () => UI.recomecar();
    $('app').addEventListener('click', e => { const b = e.target.closest('.btn, .wcard, .lv, .lives, .switch'); if (b) SS.Audio.sfx(b.matches('[data-back], #pRes, #lClose, #hNo, #buyNo') ? 'volta' : 'click'); });

    window.addEventListener('keydown', e => {
      const k = e.key;
      if (k === 'f' || k === 'F') { e.preventDefault(); toggleFullscreen(); return; } // F: tela cheia em qualquer tela
      if (e.target && /TEXTAREA/.test(e.target.tagName) && k !== 'Escape') return;
      if (k === 'Tab') SS.Input.usar('teclado');
      if (UI.screen === 'splash' && (k === 'Enter' || k === ' ')) { e.preventDefault(); start(); return; }
      if (k === 'Escape' || k === 'p' || k === 'P') { e.preventDefault(); UI.escape(); return; }
      if (UI.screen === 'splash') return;
      const mv = { ArrowUp: [0, -1], ArrowDown: [0, 1], ArrowLeft: [-1, 0], ArrowRight: [1, 0], w: [0, -1], s: [0, 1], a: [-1, 0], d: [1, 0] }[k];
      const jogo = UI.screen === 'play' && !UI.modalOpen;
      if (mv) { e.preventDefault(); SS.Input.usar('teclado'); SS.Input.mover(mv[0], mv[1]); return; }
      if ((k === 'Enter' || k === ' ') && !jogo) { e.preventDefault(); if (!e.repeat) { SS.Input.usar('teclado'); SS.Input.ativar(); } return; }
      if (!jogo) { if (k === 'q' || k === 'e') SS.Input.mundo(k === 'q' ? -1 : 1); return; }
      if (e.repeat) return;
      if (k === 'Enter' || k === ' ') { e.preventDefault(); G.tapCursor(); return; }
      if (k === 'h' || k === 'H') UI.hintPressed();
      if (k === 'r' || k === 'R') UI.recomecar();
    });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) SS.Audio.suspend(); else SS.Audio.resume();
    });
    window.addEventListener('resize', () => { if (UI.screen === 'play' || UI.screen === 'menu') UI.layoutBoard(); });
    if (window.ResizeObserver) { const ro = new ResizeObserver(() => { if (UI.screen === 'play' || UI.screen === 'menu') UI.layoutBoard(); }); ro.observe($('board')); ro.observe($('menuBoard')); }
  }

  // ---------- laço ----------
  let last = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000)); last = now;
    let view = null; SS.Input.ler(dt);
    if (UI.screen === 'play' && !G.paused) view = G.update(dt);
    else if (UI.screen === 'play') view = G.update(0);
    else if (UI.screen === 'menu' && G.mode === 'demo') { G.demoStep(dt); view = G.update(dt); }
    SS.Renderer.frame(dt, view);
    // ambiente dos menus: ondas suaves
    if (UI.screen !== 'play' && UI.screen !== 'menu' && !SS.reducedMotion() && Math.random() < dt * 0.8) {
      const w = SS.WORLDS[UI.currentWorld()];
      SS.Renderer.burstPx(Math.random() * innerWidth, Math.random() * innerHeight, SS.hexToRgb(w.notes[Math.floor(Math.random() * 6)]), 6, 40);
    }
    requestAnimationFrame(loop);
  }

  const hot = window.claude && window.claude.hot;
  if (hot && hot.ready) hot.ready(boot); else boot((hot && hot.data) || {});
})(window.SS);
