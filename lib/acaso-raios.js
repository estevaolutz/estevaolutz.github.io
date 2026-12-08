/* =====================================================================
   Acaso nos raios (dez/2026) — o motor de acaso do Acaso Synth
   (acaso-synth/dsp.js, classe Source) regendo o Ceraunoscópio e o
   Raios nas Mãos.

   Como no synth: uma fonte Geral e, se quiser, uma fonte Própria para cada
   parte. A cada passo da grade (BPM + Divisão) a fonte sorteia se dispara
   (Chance) e catorze números entre −1 e 1; o Laço repete os últimos 2/4/8/16
   sorteios. Cada parte traduz os números dela:
     · Disparo — se cai um raio (Chance × Densidade), o tipo e a força
     · Lugar   — onde cai (horizontal) e a que distância
     · Forma   — ramificação, tortuosidade, η e número de descargas
     · Luz     — matiz, dispersão de cor, halo, saturação e troca de estilo
   "Alcance" = quanto o acaso se afasta do valor do painel (0 = fixo).

   Uso: <script src="/lib/acaso-raios.js" defer></script> depois do script
   principal (precisa de window.__cera com TYPES, PS, P, fire, setP).
   Tecla A liga/desliga. Ajustes em localStorage['acaso-raios-v1'].
   ===================================================================== */
(function () {
  'use strict';
  var C = window.__cera;
  if (!C || !C.PS || !C.fire) return;
  var P = C.P, PS = C.PS;

  // ---------------------------------------------- fonte de acaso (igual ao Acaso Synth)
  var NR = 14, LACO = [0, 2, 4, 8, 16];
  var R_NOTA = 0, R_VEL = 1, R_DUR = 2, R_FILT = 3, R_PAN = 4, R_TOM = 5, R_DEC = 6, R_SALTO = 7,
      R_GRAU = 8, R_INV = 9, R_TIPO = 10, R_ACENTO = 11, R_SLIDE = 12, R_MUT = 13;
  function Source(seed) {
    this.rng = seed | 0; this.w = 0; this.filled = 0; this.ls = 0; this.next = 0; this.last = null;
    this.hist = [];
    for (var i = 0; i < 16; i++) this.hist.push({ fired: false, r: new Float32Array(NR), dens: 0 });
  }
  Source.prototype.uni = function () { // mulberry32
    var t = (this.rng = (this.rng + 0x6d2b79f5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  Source.prototype.step = function (chance, laco) {
    var L = LACO[laco] || 0, e;
    if (L > 0 && this.filled >= L) { e = this.hist[(this.w - L + this.ls + 16) % 16]; this.ls = (this.ls + 1) % L; return (this.last = e); }
    this.ls = 0; e = this.hist[this.w];
    e.fired = this.uni() < chance;
    for (var i = 0; i < NR; i++) e.r[i] = this.uni() * 2 - 1;
    e.dens = this.uni();
    this.w = (this.w + 1) % 16; this.filled = Math.min(16, this.filled + 1);
    return (this.last = e);
  };
  var u01 = function (r) { return r * 0.5 + 0.5; };
  var seed0 = (Date.now() ^ (Math.random() * 4294967296)) | 0;

  // ---------------------------------------------- ajustes
  var DIVS = ['1/1', '1/2', '1/4', '1/8', '1/16', '1/32', '1/4T', '1/8T', '1/16T', '1/4.', '1/8.'];
  var DIVQ = [4, 2, 1, 0.5, 0.25, 0.125, 2 / 3, 1 / 3, 1 / 6, 1.5, 0.75];
  var LACOS = ['Livre', '2', '4', '8', '16'];
  var GRUPOS = [
    { id: 'disparo', nome: 'Disparo', cor: '#e8ff6a', sub: 'se cai um raio, qual tipo e com que força',
      alc: [['tipo', 'Troca de tipo', 40], ['forca', 'Força (corrente)', 50]], def: { fonte: 0, div: 2, chance: 60, dens: 100 } },
    { id: 'lugar', nome: 'Lugar', cor: '#7dffb0', sub: 'onde cai e a que distância',
      alc: [['x', 'Posição horizontal', 60], ['dist', 'Distância', 35]], def: { fonte: 0, div: 2, chance: 100, dens: 100 } },
    { id: 'forma', nome: 'Forma', cor: '#7ad7ff', sub: 'o desenho de cada raio',
      alc: [['ram', 'Ramificação', 50], ['tort', 'Tortuosidade', 40], ['eta', 'η (galho × canal)', 40], ['desc', 'Descargas', 50]], def: { fonte: 0, div: 2, chance: 100, dens: 100 } },
    { id: 'luz', nome: 'Luz e cor', cor: '#ff8ad8', sub: 'anda no próprio ritmo, entre um raio e outro',
      alc: [['matiz', 'Matiz', 25], ['disp', 'Dispersão de cor', 50], ['halo', 'Halo', 40], ['sat', 'Saturação', 30], ['estilo', 'Troca de estilo', 0]], def: { fonte: 1, div: 0, chance: 50, dens: 100 } }
  ];
  var KEY = 'acaso-raios-v1';
  var S = { on: false, bpm: 96, div: 2, chance: 60, laco: 0, g: {} };
  GRUPOS.forEach(function (g) {
    var o = { fonte: g.def.fonte, div: g.def.div, chance: g.def.chance, laco: 0, dens: g.def.dens };
    g.alc.forEach(function (a) { o[a[0]] = a[2]; });
    S.g[g.id] = o;
  });
  try {
    var sv = JSON.parse(localStorage.getItem(KEY) || '{}');
    ['bpm', 'div', 'chance', 'laco'].forEach(function (k) { if (k in sv) S[k] = sv[k]; });
    if (sv.g) for (var gid in S.g) if (sv.g[gid]) for (var k in S.g[gid]) if (k in sv.g[gid]) S.g[gid][k] = sv.g[gid][k];
  } catch (e) {}
  S.on = false; // como o synth: sempre abre em silêncio
  var saveT = 0;
  function save() { clearTimeout(saveT); saveT = setTimeout(function () { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }, 300); }

  var SRC = { geral: new Source(seed0) };
  GRUPOS.forEach(function (g, i) { SRC[g.id] = new Source(seed0 + 7919 * (i + 1)); });

  // ---------------------------------------------- valores: base do painel ± acaso
  function spread(id, base, r, alc) { // alc 0–100; anda até metade da faixa do controle
    var s = PS[id]; if (!s) return base;
    var k = r * alc / 100 * 0.5, v;
    if (s.log) v = base * Math.pow(s.max / s.min, k);
    else v = base + k * (s.max - s.min);
    return Math.min(s.max, Math.max(s.min, v));
  }
  // parâmetros de luz ficam aplicados; se o painel mudar o valor, essa vira a nova base
  var LUZ = ['matiz', 'disp', 'halo', 'sat'], base = {}, applied = {}, baseEstilo = null, appliedEstilo = null;
  function baseOf(id) {
    if (!(id in base) || P[id] !== applied[id]) base[id] = P[id];
    return base[id];
  }
  function applyLuz(e) {
    var o = S.g.luz;
    var map = { matiz: R_FILT, disp: R_DUR, halo: R_TOM, sat: R_NOTA };
    LUZ.forEach(function (id) {
      if (!(id in P)) return;
      var b = baseOf(id), v = spread(id, b, e.r[map[id]], o[id]);
      P[id] = v; applied[id] = v;
    });
    if ('estilo' in P) {
      if (baseEstilo === null || P.estilo !== appliedEstilo) baseEstilo = P.estilo;
      var es = u01(e.r[R_MUT]) < o.estilo / 100 ? (baseEstilo === 'pols' ? 'real' : 'pols') : baseEstilo;
      P.estilo = es; appliedEstilo = es;
    }
  }
  function restore() {
    LUZ.forEach(function (id) { if (id in base && P[id] === applied[id]) C.setP(id, base[id]); });
    if (baseEstilo !== null && P.estilo === appliedEstilo) C.setP('estilo', baseEstilo);
    base = {}; applied = {}; baseEstilo = appliedEstilo = null;
  }

  var lastFire = 0;
  function disparar(eD, now) {
    if (now - lastFire < 160) return; // respiro para a máquina gerar cada raio
    var oD = S.g.disparo, oL = S.g.lugar, oF = S.g.forma;
    var eL = oL.fonte ? (SRC.lugar.last || eD) : eD, eF = oF.fonte ? (SRC.forma.last || eD) : eD;
    // tipo
    var T = C.TYPES || [[P.tipo]], tipo = P.tipo;
    if (u01(eD.r[R_SLIDE]) < oD.tipo / 100) tipo = T[Math.min(T.length - 1, Math.floor(u01(eD.r[R_TIPO]) * T.length))][0];
    var opt = {};
    if ('corrente' in P) opt.I = spread('corrente', P.corrente, eD.r[R_VEL], oD.forca);
    if ('alvoX' in P) opt.xs = Math.min(.96, Math.max(.04, P.alvoX + eL.r[R_PAN] * oL.x / 100 * .5));
    if ('dist' in P) opt.D = spread('dist', P.dist * (tipo === 'perto' ? .12 : 1), eL.r[R_SALTO], oL.dist);
    // forma: vale só para o raio que nasce agora
    var keep = {}, FM = { ram: [R_GRAU, oF.ram], tort: [R_INV, oF.tort], eta: [R_DEC, oF.eta], descargas: [R_ACENTO, oF.desc] };
    for (var id in FM) if (id in P) { keep[id] = P[id]; P[id] = spread(id, P[id], eF.r[FM[id][0]], FM[id][1]); }
    try { C.fire(tipo, opt); } finally { for (var k2 in keep) P[k2] = keep[k2]; }
    lastFire = now;
  }

  // ---------------------------------------------- relógio
  function cfg(gid) { // de onde vêm divisão/chance/laço desta fonte
    return gid === 'geral' ? S : S.g[gid];
  }
  function period(gid) { return 60000 / S.bpm * DIVQ[cfg(gid).div]; }
  function tick(now) {
    if (S.on) {
      var ids = ['geral'].concat(GRUPOS.filter(function (g) { return S.g[g.id].fonte; }).map(function (g) { return g.id; }));
      ids.forEach(function (gid) {
        var src = SRC[gid], c = cfg(gid), n = 0;
        if (!src.next) src.next = now;
        while (now >= src.next && n++ < 4) {
          src.next += period(gid);
          var e = src.step(c.chance / 100, c.laco);
          blink(gid);
          GRUPOS.forEach(function (g) {
            var o = S.g[g.id];
            if ((o.fonte ? g.id : 'geral') !== gid) return;
            if (!e.fired || e.dens >= o.dens / 100) return;
            blink(g.id, true);
            if (g.id === 'disparo') disparar(e, now);
            else if (g.id === 'luz') applyLuz(e);
          });
        }
        if (now - src.next > 2000) src.next = now; // aba voltou do segundo plano
      });
    }
    requestAnimationFrame(tick);
  }

  function setOn(v) {
    S.on = !!v;
    for (var k in SRC) SRC[k].next = 0;
    if (!S.on) restore();
    var c = document.getElementById('ac_on'); if (c) c.checked = S.on;
    if (ind) ind.style.display = S.on ? 'flex' : 'none';
    toast(S.on ? 'Acaso ligado' : 'Acaso desligado');
  }

  // ---------------------------------------------- tela
  var css = document.createElement('style');
  css.textContent =
    '#acasoInd{position:fixed;left:50%;transform:translateX(-50%);bottom:12px;z-index:4;display:none;gap:6px;align-items:center;font:600 10px/1 system-ui,sans-serif;letter-spacing:.14em;color:#ffffff70;pointer-events:none}' +
    '#acasoInd i{width:7px;height:7px;border-radius:50%;background:currentColor;opacity:.25;transition:opacity .25s}' +
    '#acasoInd i.on{opacity:1;transition:none}' +
    '.acg{border-left:2px solid var(--c);padding:2px 0 2px 8px;margin:8px 0}' +
    '.acg h4{margin:2px 0 0;font-size:12px;color:var(--c);display:flex;justify-content:space-between;align-items:center}' +
    '.acg h4 i{width:7px;height:7px;border-radius:50%;background:var(--c);opacity:.2;transition:opacity .3s}.acg h4 i.on{opacity:1;transition:none}' +
    '.acg .own{display:none}.acg.prop .own{display:block}' +
    '#acasoToast{position:fixed;left:50%;top:16px;transform:translateX(-50%);background:#000b;color:#e8ecff;padding:6px 12px;border-radius:6px;font:12px system-ui,sans-serif;z-index:9;opacity:0;transition:opacity .3s;pointer-events:none}';
  document.head.appendChild(css);
  var ind = document.createElement('div'); ind.id = 'acasoInd';
  ind.innerHTML = 'ACASO <i data-g="geral" style="color:#fff"></i>' + GRUPOS.map(function (g) { return '<i data-g="' + g.id + '" style="color:' + g.cor + '"></i>'; }).join('');
  document.body.appendChild(ind);
  var tst = document.createElement('div'); tst.id = 'acasoToast'; document.body.appendChild(tst);
  var tT = 0;
  function toast(s) { tst.textContent = s; tst.style.opacity = 1; clearTimeout(tT); tT = setTimeout(function () { tst.style.opacity = 0; }, 1300); }
  function blink(gid, hit) {
    var sel = '[data-g="' + gid + '"]';
    document.querySelectorAll('#acasoInd i' + sel + ',.acg h4 i' + sel).forEach(function (el) {
      if (gid !== 'geral' && !hit) return;
      el.classList.add('on'); setTimeout(function () { el.classList.remove('on'); }, 90);
    });
  }

  function rng(key, obj, k, min, max, fmt, step) {
    return '<div class="row"><label>' + key + '</label><span class="v" data-v="' + obj + '.' + k + '"></span><span></span>' +
      '<input type="range" min="' + min + '" max="' + max + '" step="' + (step || 1) + '" data-k="' + obj + '.' + k + '" data-f="' + fmt + '"></div>';
  }
  function chooser(label, obj, k, opts) {
    return '<div class="row"><label>' + label + '</label><span></span><span></span><select data-k="' + obj + '.' + k + '">' +
      opts.map(function (o, i) { return '<option value="' + i + '">' + o + '</option>'; }).join('') + '</select></div>';
  }
  function srcCtl(obj) {
    return chooser('Divisão', obj, 'div', DIVS) + rng('Chance', obj, 'chance', 0, 100, '%') + chooser('Laço', obj, 'laco', LACOS);
  }
  function html() {
    var h = '<summary>Acaso</summary>' +
      '<label class="chk"><input type="checkbox" id="ac_on"> Acaso rege os raios (A)</label>' +
      '<p class="note">O motor do Acaso Synth: a cada passo da grade a fonte sorteia se cai um raio e catorze números que viram tipo, lugar, forma e cor. <b>Laço</b> repete os últimos sorteios; <b>Alcance</b> é quanto cada coisa se afasta do valor do painel.</p>' +
      rng('BPM', 'S', 'bpm', 30, 240, 'bpm') + '<h4 style="margin:8px 0 0;font-size:12px;color:#fff">Fonte geral</h4>' + srcCtl('S') +
      '<div class="btns"><button id="ac_rand">Alcances ao acaso</button><button id="ac_zero">Tudo fixo</button></div>';
    GRUPOS.forEach(function (g) {
      var o = 'g.' + g.id;
      h += '<div class="acg" data-gr="' + g.id + '" style="--c:' + g.cor + '"><h4>' + g.nome + ' <i data-g="' + g.id + '"></i></h4><p class="note" style="margin:1px 0 3px">' + g.sub + '</p>' +
        chooser('Fonte', o, 'fonte', ['Geral', 'Própria']) + '<div class="own">' + srcCtl(o) + '</div>' +
        (g.id === 'disparo' || g.id === 'luz' ? rng('Densidade', o, 'dens', 0, 100, '%') : '');
      g.alc.forEach(function (a) { h += rng(a[1] + ' — alcance', o, a[0], 0, 100, '%'); });
      h += '</div>';
    });
    return h;
  }
  function get(path) { var p = path.split('.'), o = p[0] === 'S' ? S : S.g[p[1]]; return [o, p[p.length - 1]]; }
  function fmtv(f, v) { return f === 'bpm' ? Math.round(v) + ' bpm' : Math.round(v) + '%'; }
  function sync(box) {
    box.querySelectorAll('[data-k]').forEach(function (el) { var g = get(el.dataset.k); el.value = g[0][g[1]]; });
    box.querySelectorAll('[data-v]').forEach(function (el) {
      var g = get(el.dataset.v), inp = box.querySelector('[data-k="' + el.dataset.v + '"]');
      el.textContent = fmtv(inp && inp.dataset.f, g[0][g[1]]);
    });
    box.querySelectorAll('.acg').forEach(function (d) { d.classList.toggle('prop', !!S.g[d.dataset.gr].fonte); });
    var c = box.querySelector('#ac_on'); if (c) c.checked = S.on;
  }
  function mount() {
    var panel = document.getElementById('panel');
    if (!panel || document.getElementById('acasoBox')) return;
    var d = document.createElement('details'); d.id = 'acasoBox'; d.innerHTML = html();
    var first = panel.querySelector('details');
    if (first) panel.insertBefore(d, first); else panel.appendChild(d);
    d.addEventListener('input', function (ev) {
      var el = ev.target; if (!el.dataset.k) return;
      var g = get(el.dataset.k); g[0][g[1]] = +el.value;
      if (g[1] === 'fonte' || g[1] === 'div') for (var k in SRC) SRC[k].next = 0;
      sync(d); save();
    });
    d.querySelector('#ac_on').onchange = function (ev) { setOn(ev.target.checked); };
    d.querySelector('#ac_rand').onclick = function () {
      GRUPOS.forEach(function (g) { g.alc.forEach(function (a) { S.g[g.id][a[0]] = a[0] === 'estilo' ? Math.round(Math.random() * 30) : Math.round(15 + Math.random() * 80); }); });
      sync(d); save();
    };
    d.querySelector('#ac_zero').onclick = function () {
      GRUPOS.forEach(function (g) { g.alc.forEach(function (a) { S.g[g.id][a[0]] = 0; }); }); sync(d); save();
    };
    sync(d);
  }
  mount();
  new MutationObserver(mount).observe(document.getElementById('panel') || document.body, { childList: true });

  addEventListener('keydown', function (e) {
    var t = e.target;
    if (t && (t.tagName === 'SELECT' || (t.tagName === 'INPUT' && t.type !== 'range' && t.type !== 'checkbox'))) return;
    if (e.metaKey || e.ctrlKey || e.altKey) return;
    if (e.key === 'a' || e.key === 'A') setOn(!S.on);
  });
  window.__acaso = { S: S, setOn: setOn };
  requestAnimationFrame(tick);
})();
