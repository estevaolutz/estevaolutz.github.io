/* Máquina Maluca — motor (peças, física, objetivos). Sem DOM: roda no navegador e no Node. */
(function (root) {
  const M = (typeof module !== 'undefined' && module.exports) ? require('matter-js') : root.Matter;
  const { Engine, Bodies, Body, Composite, Constraint, Events, Vector } = M;
  const W = 960, H = 640, D2R = Math.PI / 180, STEP = 1000 / 60;

  // ---------- Catálogo de peças (tamanho fixo) ----------
  // rot: pode girar · flip: pode espelhar · pw: usa energia (pode esperar o botão) · metal: atraído pelo ímã
  const PARTS = {
    boliche:  { nome: 'Bola de boliche', grupo: 'Bolas e objetos', metal: false },
    basquete: { nome: 'Bola de basquete', grupo: 'Bolas e objetos' },
    tenis:    { nome: 'Bola de tênis', grupo: 'Bolas e objetos' },
    praia:    { nome: 'Bola de praia', grupo: 'Bolas e objetos' },
    futebol:  { nome: 'Bola de futebol', grupo: 'Bolas e objetos' },
    gude:     { nome: 'Bola de gude', grupo: 'Bolas e objetos', metal: true },
    ferro:    { nome: 'Bola de ferro', grupo: 'Bolas e objetos', metal: true },
    balao:    { nome: 'Balão', grupo: 'Bolas e objetos' },
    caixa:    { nome: 'Caixote', grupo: 'Bolas e objetos', rot: true },
    barril:   { nome: 'Barril', grupo: 'Bolas e objetos' },
    bigorna:  { nome: 'Bigorna', grupo: 'Bolas e objetos', metal: true },
    ovo:      { nome: 'Ovo', grupo: 'Bolas e objetos' },
    pena:     { nome: 'Pena', grupo: 'Bolas e objetos', rot: true },
    domino:   { nome: 'Dominó', grupo: 'Bolas e objetos', rot: true },
    tabua:    { nome: 'Tábua solta', grupo: 'Bolas e objetos', rot: true },
    balde:    { nome: 'Balde', grupo: 'Bolas e objetos' },
    dinamite: { nome: 'Dinamite', grupo: 'Bolas e objetos', rot: true },
    foguete:  { nome: 'Foguete', grupo: 'Bolas e objetos', rot: true, pw: true },

    rampa:    { nome: 'Rampa curta', grupo: 'Estruturas', rot: true, lenDef: 160 },
    rampa_longa: { nome: 'Rampa longa', grupo: 'Estruturas', rot: true, lenDef: 300 },
    curva:    { nome: 'Rampa curva', grupo: 'Estruturas', rot: true, flip: true },
    cano:     { nome: 'Cano', grupo: 'Estruturas', rot: true },
    funil:    { nome: 'Funil', grupo: 'Estruturas', rot: true },
    tijolos:  { nome: 'Parede de tijolos', grupo: 'Estruturas', rot: true, lenDef: 120 },
    gelo:     { nome: 'Placa de gelo', grupo: 'Estruturas', rot: true },
    vidro:    { nome: 'Vidraça', grupo: 'Estruturas', rot: true },
    almofada: { nome: 'Almofada', grupo: 'Estruturas', rot: true },
    cama:     { nome: 'Cama elástica', grupo: 'Estruturas', rot: true },
    mola:     { nome: 'Mola', grupo: 'Estruturas', rot: true },
    bumper:   { nome: 'Para-choque', grupo: 'Estruturas' },

    gangorra: { nome: 'Gangorra', grupo: 'Máquinas', rot: true },
    alavanca: { nome: 'Catapulta', grupo: 'Máquinas', rot: true, flip: true },
    pendulo:  { nome: 'Pêndulo', grupo: 'Máquinas', rot: true },
    balao_preso: { nome: 'Balão amarrado', grupo: 'Máquinas' },
    tesoura:  { nome: 'Tesoura', grupo: 'Máquinas', rot: true, flip: true },
    alfinete: { nome: 'Alfinete', grupo: 'Máquinas', rot: true },
    canhao:   { nome: 'Canhão', grupo: 'Máquinas', rot: true, flip: true },
    portal:   { nome: 'Portal', grupo: 'Máquinas', rot: true },
    botao:    { nome: 'Botão', grupo: 'Máquinas', rot: true },
    esteira:  { nome: 'Esteira', grupo: 'Máquinas', rot: true, flip: true, pw: true, lenDef: 220 },
    ventilador: { nome: 'Ventilador', grupo: 'Máquinas', rot: true, flip: true, pw: true },
    aspirador: { nome: 'Aspirador', grupo: 'Máquinas', rot: true, flip: true, pw: true },
    ima:      { nome: 'Ímã', grupo: 'Máquinas', rot: true, pw: true },
    roda:     { nome: 'Roda de pás', grupo: 'Máquinas', flip: true, pw: true },
    elevador: { nome: 'Elevador', grupo: 'Máquinas', pw: true },

    cesta:    { nome: 'Cesta', grupo: 'Objetivos' },
    pinos:    { nome: 'Pinos de boliche', grupo: 'Objetivos' },
    gol:      { nome: 'Gol', grupo: 'Objetivos', flip: true },
    sino:     { nome: 'Sino', grupo: 'Objetivos' },
    alvo:     { nome: 'Alvo', grupo: 'Objetivos' },
    estrela:  { nome: 'Estrela', grupo: 'Objetivos' },
    lampada:  { nome: 'Lâmpada', grupo: 'Objetivos' },
  };
  const METAL = new Set(['gude', 'ferro', 'bigorna', 'canhao_bala']);

  function build(p, cx) {
    const x = p.x, y = p.y, a = (p.angle || 0) * D2R, dir = p.flip ? -1 : 1;
    const air = cx.air, def = PARTS[p.type];
    const len = p.len || def.lenDef || 0;
    const meta = (extra) => Object.assign({ kind: p.type, pid: p.pid, id: p.id, fixed: !!p.fixed, dir, len, x, y, a, botao: !!p.botao, bola: p.bola }, extra || {});
    const rot = (b) => { if (a) Body.rotate(b, a, { x, y }); return b; };
    const fa = 0.004 * air;
    const S = (o) => Object.assign({ isStatic: true }, o || {});
    const comp = (parts, o) => Body.create(Object.assign({ parts }, o));
    const pivoted = (plank, px, py, baseKind, w) => {
      const g = Body.nextGroup(true);
      plank.collisionFilter.group = g; plank.parts.forEach(pp => pp.collisionFilter.group = g);
      const base = Bodies.fromVertices(px, py, [[{ x: 0, y: 0 }, { x: 26, y: 40 }, { x: -26, y: 40 }]], S({ collisionFilter: { group: g }, friction: 0.5 }));
      Body.setPosition(base, { x: px, y: py + 40 * 2 / 3 });
      const c = Constraint.create({ pointA: { x: px, y: py }, bodyB: plank, pointB: { x: px - plank.position.x, y: py - plank.position.y }, stiffness: 1, length: 0 });
      if (a) Body.rotate(plank, a, { x: px, y: py });
      cx.add(base, meta({ kind: baseKind }));
      cx.addC(c);
      return cx.add(plank, meta({ w, h: 10, px, py }));
    };
    switch (p.type) {
      case 'boliche': return cx.add(Bodies.circle(x, y, 18, { density: 0.008, restitution: 0.12, friction: 0.05, frictionAir: fa }), meta({ r: 18 }));
      case 'basquete': return cx.add(Bodies.circle(x, y, 16, { density: 0.0012, restitution: 0.8, friction: 0.05, frictionAir: 0.0008 * air }), meta({ r: 16, quica: 0.97 }));
      case 'tenis': return cx.add(Bodies.circle(x, y, 9, { density: 0.0016, restitution: 0.72, friction: 0.1, frictionAir: fa }), meta({ r: 9, quica: 0.9 }));
      case 'praia': return cx.add(Bodies.circle(x, y, 26, { density: 0.00025, restitution: 0.85, friction: 0.1, frictionAir: 0.012 * air }), meta({ r: 26, quica: 0.9 }));
      case 'futebol': return cx.add(Bodies.circle(x, y, 17, { density: 0.0011, restitution: 0.7, friction: 0.05, frictionAir: 0.001 * air }), meta({ r: 17, quica: 0.95 }));
      case 'gude': return cx.add(Bodies.circle(x, y, 7, { density: 0.012, restitution: 0.35, friction: 0.05, frictionAir: fa }), meta({ r: 7, metal: true }));
      case 'ferro': return cx.add(Bodies.circle(x, y, 15, { density: 0.012, restitution: 0.1, friction: 0.1, frictionAir: fa }), meta({ r: 15, metal: true }));
      case 'barril': return cx.add(Bodies.circle(x, y, 22, { density: 0.0018, restitution: 0.1, friction: 0.6, frictionAir: fa }), meta({ r: 22 }));
      case 'balao': return cx.add(Bodies.circle(x, y, 20, { density: 0.0004, restitution: 0.5, friction: 0.02, frictionAir: 0.03 + 0.01 * air }), meta({ r: 20 }));
      case 'caixa': return cx.add(rot(Bodies.rectangle(x, y, 40, 40, { density: 0.0015, friction: 0.6, restitution: 0.05, frictionAir: fa })), meta({ w: 40, h: 40 }));
      case 'domino': return cx.add(rot(Bodies.rectangle(x, y, 10, 48, { density: 0.006, friction: 0.3, restitution: 0.02, frictionAir: fa })), meta({ w: 10, h: 48 }));
      case 'tabua': return cx.add(rot(Bodies.rectangle(x, y, 170, 10, { density: 0.0015, friction: 0.6, frictionAir: fa })), meta({ w: 170, h: 10 }));
      case 'pena': return cx.add(rot(Bodies.rectangle(x, y, 36, 8, { density: 0.0006, friction: 0.5, frictionAir: 0.09 })), meta({ w: 36, h: 8 }));
      case 'dinamite': return cx.add(rot(Bodies.rectangle(x, y, 14, 36, { density: 0.002, friction: 0.5, frictionAir: fa })), meta({ w: 14, h: 36 }));
      case 'foguete': return cx.add(rot(Bodies.rectangle(x, y, 16, 46, { density: 0.0015, friction: 0.3, frictionAir: fa })), meta({ w: 16, h: 46 }));
      case 'bigorna': {
        const b = Bodies.fromVertices(x, y, [[{ x: -28, y: -14 }, { x: 28, y: -14 }, { x: 20, y: 16 }, { x: -20, y: 16 }]], { density: 0.02, friction: 0.5, restitution: 0.02, frictionAir: fa });
        Body.setPosition(b, { x, y }); return cx.add(b, meta({ metal: true }));
      }
      case 'ovo': {
        const b = Bodies.polygon(x, y, 14, 12, { density: 0.002, friction: 0.5, restitution: 0.15, frictionAir: fa });
        Body.scale(b, 1, 1.3); return cx.add(b, meta({ r: 12 }));
      }
      case 'balde': return cx.add(comp([Bodies.rectangle(x, y + 20, 64, 6), Bodies.rectangle(x - 29, y, 6, 46), Bodies.rectangle(x + 29, y, 6, 46)], { density: 0.002, friction: 0.6, frictionAir: fa }), meta({ w: 64, h: 46 }));
      case 'rampa': case 'rampa_longa': return cx.add(rot(Bodies.rectangle(x, y, len, 12, S({ friction: 0.03 }))), meta({ w: len, h: 12 }));
      case 'tijolos': return cx.add(rot(Bodies.rectangle(x, y, len, 24, S({ friction: 0.5 }))), meta({ w: len, h: 24 }));
      case 'gelo': return cx.add(rot(Bodies.rectangle(x, y, 160, 14, S({ friction: 0, frictionStatic: 0 }))), meta({ w: 160, h: 14 }));
      case 'vidro': return cx.add(rot(Bodies.rectangle(x, y, 10, 110, S({ friction: 0.1 }))), meta({ w: 10, h: 110 }));
      case 'almofada': return cx.add(rot(Bodies.rectangle(x, y, 90, 22, S({ friction: 0.9, restitution: 0 }))), meta({ w: 90, h: 22 }));
      case 'cama': return cx.add(rot(Bodies.rectangle(x, y, 84, 12, S({ restitution: 1.15, friction: 0 }))), meta({ w: 84, h: 12 }));
      case 'mola': return cx.add(rot(comp([Bodies.rectangle(x, y - 14, 56, 10), Bodies.rectangle(x, y + 14, 56, 8)], S({ friction: 0.3 }))), meta({ w: 56, h: 36 }));
      case 'bumper': return cx.add(Bodies.circle(x, y, 18, S({ restitution: 0.5 })), meta({ r: 18 }));
      case 'alfinete': return cx.add(rot(Bodies.rectangle(x, y, 7, 50, S({ friction: 0.1 }))), meta({ w: 7, h: 50 }));
      case 'sino': return cx.add(Bodies.rectangle(x, y, 34, 36, S({ restitution: 0.3 })), meta({ w: 34, h: 36 }));
      case 'alvo': return cx.add(Bodies.circle(x, y, 26, S({ restitution: 0.3 })), meta({ r: 26 }));
      case 'estrela': return cx.add(Bodies.circle(x, y, 16, S({ isSensor: true })), meta({ r: 16 }));
      case 'portal': return cx.add(rot(Bodies.circle(x, y, 22, S({ isSensor: true }))), meta({ r: 22 }));
      case 'lampada': return cx.add(comp([Bodies.circle(x, y - 6, 16), Bodies.rectangle(x, y + 16, 16, 14)], S()), meta({}));
      case 'botao': return cx.add(rot(comp([Bodies.rectangle(x, y + 4, 50, 10), Bodies.rectangle(x, y - 5, 30, 8)], S())), meta({ w: 50, h: 18 }));
      case 'ventilador': return cx.add(rot(Bodies.rectangle(x, y, 40, 50, S())), meta({ w: 40, h: 50 }));
      case 'aspirador': return cx.add(rot(Bodies.rectangle(x, y, 44, 40, S())), meta({ w: 44, h: 40 }));
      case 'ima': return cx.add(rot(Bodies.rectangle(x, y, 40, 36, S())), meta({ w: 40, h: 36 }));
      case 'esteira': return cx.add(rot(Bodies.rectangle(x, y, len, 18, S({ friction: 0.9 }))), meta({ w: len, h: 18 }));
      case 'pinos': {
        // 5 pinos soltos em fila; a peça fica na altura do centro dos pinos (base = y + 20)
        let first = null;
        for (let i = 0; i < 5; i++) {
          const b = cx.add(Bodies.rectangle(x - 40 + i * 20, y, 12, 40, { density: 0.0009, friction: 0.3, restitution: 0.1, frictionAir: fa }), meta({ kind: 'pino', part: 'pinos', w: 12, h: 40 }));
          first = first || b;
        }
        return first;
      }
      case 'cesta': {
        const o = { friction: 0.4, restitution: 0.1 };
        return cx.add(comp([Bodies.rectangle(x, y + 26, 80, 8, o), Bodies.rectangle(x - 36, y, 8, 60, o), Bodies.rectangle(x + 36, y, 8, 60, o)], S()), meta({ w: 80, h: 60 }));
      }
      case 'gol': return cx.add(comp([Bodies.rectangle(x, y - 42, 84, 6), Bodies.rectangle(x + 42 * dir, y, 6, 90)], S({ friction: 0.3, restitution: 0.1 })), meta({ w: 84, h: 90 }));
      case 'funil': {
        const o = { friction: 0.05 };
        return cx.add(rot(comp([Bodies.rectangle(x - 46, y, 72, 8, Object.assign({ angle: 45 * D2R }, o)), Bodies.rectangle(x + 46, y, 72, 8, Object.assign({ angle: -45 * D2R }, o))], S())), meta({ w: 140, h: 52 }));
      }
      case 'cano': return cx.add(rot(comp([Bodies.rectangle(x, y - 26, 180, 8), Bodies.rectangle(x, y + 26, 180, 8)], S({ friction: 0.02 }))), meta({ w: 180, h: 60 }));
      case 'curva': {
        const R = 100, n = 9, parts = [];
        for (let i = 0; i < n; i++) {
          const t0 = (90 + i * 90 / n) * D2R, t1 = (90 + (i + 1) * 90 / n) * D2R;
          const p0 = { x: R * Math.cos(t0) * dir, y: R * Math.sin(t0) }, p1 = { x: R * Math.cos(t1) * dir, y: R * Math.sin(t1) };
          const mx = (p0.x + p1.x) / 2 + R / 2 * dir, my = (p0.y + p1.y) / 2 - R / 2;
          parts.push(Bodies.rectangle(x + mx, y + my, Math.hypot(p1.x - p0.x, p1.y - p0.y) + 3, 9, { angle: Math.atan2(p1.y - p0.y, p1.x - p0.x) }));
        }
        return cx.add(rot(comp(parts, S({ friction: 0.03 }))), meta({ R }));
      }
      case 'canhao': {
        const barrel = rot(Bodies.rectangle(x + 4 * dir, y, 60, 24, S()));
        const trig = rot(Bodies.rectangle(x - 32 * dir, y, 12, 30, S({ isSensor: true })));
        const m = meta({ fired: false, muzzle: Vector.add({ x, y }, Vector.rotate({ x: 40 * dir, y: 0 }, a)), aim: Vector.rotate({ x: dir, y: 0 }, a) });
        cx.add(barrel, m); cx.add(trig, Object.assign({}, m, { kind: 'gatilho', cannon: barrel }));
        return barrel;
      }
      case 'tesoura': {
        const m = meta({ snapAt: -99, blade: [Vector.add({ x, y }, Vector.rotate({ x: -6 * dir, y: 0 }, a)), Vector.add({ x, y }, Vector.rotate({ x: 46 * dir, y: 0 }, a))] });
        return cx.add(rot(Bodies.rectangle(x - 24 * dir, y + 2, 26, 22, S())), m);
      }
      case 'gangorra': {
        const L = 200;
        const plank = comp([Bodies.rectangle(x, y, L, 10), Bodies.rectangle(x - L / 2 + 3, y - 10, 6, 12), Bodies.rectangle(x + L / 2 - 3, y - 10, 6, 12)], { density: 0.002, friction: 0.5, frictionAir: fa });
        return pivoted(plank, x, y, 'gangorra_base', L);
      }
      case 'alavanca': {
        const cxp = x + 50 * dir;
        const plank = comp([Bodies.rectangle(cxp, y, 200, 10), Bodies.rectangle(cxp - 97 * dir, y - 10, 6, 12), Bodies.rectangle(cxp + 97 * dir, y - 12, 6, 16)], { density: 0.002, friction: 0.6, frictionAir: fa });
        return pivoted(plank, x, y, 'alavanca_base', 200);
      }
      case 'pendulo': {
        const L = 130, bp = Vector.add({ x, y }, Vector.rotate({ x: 0, y: L }, a));
        cx.add(Bodies.circle(x, y, 7, S({ isSensor: true })), meta({ kind: 'gancho' }));
        const bob = cx.add(Bodies.circle(bp.x, bp.y, 15, { density: 0.012, restitution: 0.1, friction: 0.1, frictionAir: 0.001 }), meta({ kind: 'ferro', r: 15, metal: true, part: 'pendulo' }));
        const c = Constraint.create({ pointA: { x, y }, bodyB: bob, length: L, stiffness: 1 }); c.plugin = { corda: true };
        cx.addC(c); return bob;
      }
      case 'balao_preso': {
        cx.add(Bodies.rectangle(x, y, 22, 12, S()), meta({ kind: 'ancora' }));
        const bal = cx.add(Bodies.circle(x, y - 98, 20, { density: 0.0004, restitution: 0.5, friction: 0.02, frictionAir: 0.03 + 0.01 * air }), meta({ kind: 'balao', r: 20, part: 'balao_preso', preso: true }));
        const c = Constraint.create({ pointA: { x, y: y - 6 }, bodyB: bal, pointB: { x: 0, y: 22 }, length: 70, stiffness: 1 }); c.plugin = { corda: true };
        cx.addC(c); return bal;
      }
      case 'roda': {
        const rotor = comp([Bodies.rectangle(x, y, 120, 10), Bodies.rectangle(x, y, 10, 120), Bodies.circle(x, y, 10)], { density: 0.004, friction: 0.5, frictionAir: 0.02 });
        const c = Constraint.create({ pointA: { x, y }, bodyB: rotor, length: 0, stiffness: 1 });
        cx.addC(c); return cx.add(rotor, meta({ px: x, py: y }));
      }
      case 'elevador': {
        const b = Bodies.rectangle(x, y, 110, 14, { density: 0.02, friction: 0.8, frictionAir: 0 });
        Body.setInertia(b, Infinity);
        return cx.add(b, meta({ w: 110, h: 14, y0: y, y1: y - 200, up: true }));
      }
    }
  }

  // ---------- Simulação ----------
  function createSim(level, placed, opts) {
    opts = opts || {};
    const g = opts.g != null ? opts.g : (level.g != null ? level.g : 1);
    const air = opts.ar != null ? opts.ar : (level.ar != null ? level.ar : 1);
    const engine = Engine.create({ gravity: { x: 0, y: g, scale: 0.001 }, positionIterations: 8, velocityIterations: 6 });
    const world = engine.world;
    const all = (level.fixed || []).map(p => Object.assign({}, p, { fixed: true })).concat((placed || []).map(p => Object.assign({}, p, { fixed: false })));
    all.forEach((p, i) => p.pid = i);
    // cada alvo/cesta se veste de acordo com a bola que precisa recebê-lo
    (level.goals || []).forEach(gl => { if (gl.id && gl.kind) all.forEach(p => { if (p.id === gl.id) p.bola = gl.kind; }); });
    const by = {};
    const cx = {
      air,
      add(b, meta) {
        b.plugin = b.plugin || {}; b.plugin.tim = meta;
        if (b.parts.length > 1) b.parts.forEach(pp => { pp.plugin = pp.plugin || {}; pp.plugin.tim = meta; });
        Composite.add(world, b);
        (by[meta.kind] = by[meta.kind] || []).push(b);
        return b;
      },
      addC(c) { Composite.add(world, c); }
    };
    all.forEach(p => build(p, cx));
    const list = (k) => (by[k] || []).filter(b => !b.removed);
    // pares de portais na ordem em que aparecem
    const portals = by.portal || [];
    portals.forEach((b, i) => { const m = b.plugin.tim; m.pair = i % 2 === 0 ? portals[i + 1] : portals[i - 1]; m.cor = Math.floor(i / 2); m.lado = i % 2; });

    const st = { t: 0, won: false, wonAt: 0, power: false, powerAt: -1, popped: new Set(), rung: new Set(), stars: new Set(), glass: new Set(), eggs: new Set(), goals: (level.goals || []).map(() => false), fx: [], events: [] };
    const emit = (type, x, y, v, ex) => { st.events.push({ type, x, y, v: v || 1, ex }); };
    const metaOf = (b) => (b.parent && b.parent.plugin && b.parent.plugin.tim) || (b.plugin && b.plugin.tim) || {};
    const active = (m) => !m.botao || st.power;
    const remove = (b) => { if (b.removed) return; b.removed = true; Composite.remove(world, b); };
    const boosts = [], tps = [], booms = [], quiques = [];

    function pop(b) {
      const m = b.plugin.tim; if (b.removed) return;
      st.popped.add(m.pid); emit('pop', b.position.x, b.position.y); remove(b);
      for (const c of Composite.allConstraints(world)) if (c.bodyB === b) Composite.remove(world, c);
    }
    function breakGlass(b) { if (b.removed) return; st.glass.add(b.plugin.tim.pid); emit('vidro', b.position.x, b.position.y); remove(b); }
    function breakEgg(b) { if (b.removed) return; st.eggs.add(b.plugin.tim.pid); emit('ovo', b.position.x, b.position.y); remove(b); }
    function explode(b) {
      if (b.removed || b.plugin.tim.boom) return; b.plugin.tim.boom = true;
      const c = { x: b.position.x, y: b.position.y }; remove(b); emit('boom', c.x, c.y);
      for (const o of Composite.allBodies(world)) {
        if (o.removed) continue;
        const d = Vector.magnitude(Vector.sub(o.position, c)), k = metaOf(o).kind;
        if (k === 'vidro' && d < 150) { breakGlass(o); continue; }
        if (o.isStatic) continue;
        if (k === 'dinamite' && d < 140) { booms.push({ b: o, at: st.t + 6 }); continue; }
        if (k === 'balao' && d < 160) { pop(o); continue; }
        if (k === 'ovo' && d < 140) { breakEgg(o); continue; }
        if (d < 210) { const dirv = d > 1 ? Vector.normalise(Vector.sub(o.position, c)) : { x: 0, y: -1 }; Body.setVelocity(o, Vector.add(o.velocity, Vector.mult(dirv, 15 * (1 - d / 210)))); }
      }
    }

    Events.on(engine, 'beforeUpdate', () => {
      const gy = engine.gravity.y * engine.gravity.scale;
      for (const b of list('balao')) Body.applyForce(b, b.position, { x: 0, y: -b.mass * gy * 2.3 });
      const dyn = Composite.allBodies(world).filter(b => !b.isStatic && !b.removed);
      const sizeOf = (b) => (b.bounds.max.x - b.bounds.min.x + b.bounds.max.y - b.bounds.min.y) / 4;
      for (const f of list('ventilador').concat(list('aspirador'))) {
        const m = f.plugin.tim; if (!active(m)) continue;
        const pull = m.kind === 'aspirador', a = f.angle, fwd = Vector.rotate({ x: m.dir, y: 0 }, a);
        const range = pull ? 320 : 460;
        for (const b of dyn) {
          if (metaOf(b).kind === 'elevador' || metaOf(b).kind === 'roda') continue;
          const rel = Vector.rotate(Vector.sub(b.position, f.position), -a), lx = rel.x * m.dir;
          if (lx > 18 && lx < range && Math.abs(rel.y) < (pull ? 60 : 46)) {
            const s = 1 - (lx - 18) / (range - 18);
            Body.applyForce(b, b.position, Vector.mult(fwd, (pull ? -2.2 : 1) * (metaOf(b).kind === 'pena' ? 4 : 1) * 0.00003 * sizeOf(b) * s * air));
          }
        }
      }
      for (const mg of list('ima')) {
        if (!active(mg.plugin.tim)) continue;
        for (const b of dyn) {
          if (!METAL.has(metaOf(b).kind)) continue;
          const d = Vector.sub(mg.position, b.position), dist = Vector.magnitude(d);
          if (dist < 300 && dist > 1) Body.applyForce(b, b.position, Vector.mult(Vector.normalise(d), b.mass * 0.0026 * (1 - dist / 300)));
        }
      }
      for (const r of list('roda')) Body.setAngularVelocity(r, active(r.plugin.tim) ? 0.05 * r.plugin.tim.dir : 0);
      for (const e of list('elevador')) {
        const m = e.plugin.tim;
        Body.applyForce(e, e.position, { x: 0, y: -e.mass * gy });
        let vy = 0;
        if (active(m)) {
          if (m.up && e.position.y <= m.y1) m.up = false; else if (!m.up && e.position.y >= m.y0) m.up = true;
          vy = m.up ? -1.6 : 1.6;
        }
        Body.setVelocity(e, { x: 0, y: vy }); Body.setPosition(e, { x: m.x, y: e.position.y }); Body.setAngle(e, 0);
      }
      for (const r of list('foguete')) {
        const m = r.plugin.tim;
        if (m.ignAt == null && m.botao && st.power) { m.ignAt = st.t; emit('foguete', r.position.x, r.position.y); }
        if (m.ignAt != null && st.t - m.ignAt < 150) Body.applyForce(r, r.position, Vector.rotate({ x: 0, y: -r.mass * gy * 2.5 }, r.angle));
      }
    });

    const collide = (ev, activePhase) => {
      for (const pr of ev.pairs) {
        const A = pr.bodyA, B = pr.bodyB, ma = metaOf(A), mb = metaOf(B);
        const pa = A.parent || A, pb = B.parent || B;
        if (activePhase) {
          for (const [m, self, other] of [[ma, pa, pb], [mb, pb, pa]]) {
            if (m.kind === 'esteira' && !other.isStatic && active(m)) {
              const t = Vector.rotate({ x: m.dir, y: 0 }, self.angle), vt = Vector.dot(other.velocity, t);
              Body.setVelocity(other, Vector.add(other.velocity, Vector.mult(t, (3.6 - vt) * 0.25)));
            }
          }
          // só para o som: maior velocidade de algo redondo rolando encostado (não mexe na física)
          if (!(A.isSensor || B.isSensor)) for (const [m, self, other] of [[ma, pa, pb], [mb, pb, pa]]) {
            if (!m.r || self.isStatic || m.kind === 'balao') continue;
            const n = pr.collision.normal, vt = Math.abs((self.velocity.x - other.velocity.x) * -n.y + (self.velocity.y - other.velocity.y) * n.x);
            if (vt > st.roll) { st.roll = vt; st.rollK = m.kind; }
          }
          continue;
        }
        const rv = Vector.magnitude(Vector.sub(pa.velocity, pb.velocity));
        // bolas que quicam (basquete, tênis, praia) não perdem o embalo para a frente no quique
        for (const [m, self, S1] of [[ma, pa, A], [mb, pb, B]]) {
          if (!m.quica || self.isStatic || (A.isSensor || B.isSensor)) continue;
          const n = pr.collision.normal, t = { x: -n.y, y: n.x }, vt = Vector.dot(self.velocity, t);
          if (Math.abs(Vector.dot(self.velocity, n)) > 1.2) quiques.push({ b: self, n, t, vt: vt * m.quica });
        }
        for (const [m, o, self, other, S2] of [[ma, mb, pa, pb, B], [mb, ma, pb, pa, A]]) {
          const dynOther = !other.isStatic;
          if (m.kind === 'balao' && ((o.kind === 'alfinete' && rv > 0.25 && !m.preso) || o.kind === 'canhao_bala')) pop(self);
          if (m.kind === 'cama' && dynOther) {
            const n = Vector.rotate({ x: 0, y: -1 }, self.angle), vn = Vector.dot(other.velocity, n);
            if (vn < -0.5) boosts.push({ b: other, v: Vector.sub(other.velocity, Vector.mult(n, (1 + 1.08) * vn)) });
          }
          if (m.kind === 'mola' && dynOther) {
            const n = Vector.rotate({ x: 0, y: -1 }, self.angle);
            if (Vector.dot(Vector.sub(other.position, self.position), n) > 0) {
              const t = { x: -n.y, y: n.x }, vt = Vector.dot(other.velocity, t);
              boosts.push({ b: other, v: Vector.add(Vector.mult(n, 15), Vector.mult(t, vt * 0.5)) }); m.hitAt = st.t; emit('mola', self.position.x, self.position.y);
            }
          }
          if (m.kind === 'bumper' && dynOther) {
            const d = Vector.normalise(Vector.sub(other.position, self.position));
            boosts.push({ b: other, v: Vector.mult(d, 11) }); m.hitAt = st.t; emit('bumper', self.position.x, self.position.y);
          }
          if (m.kind === 'almofada' && dynOther) boosts.push({ b: other, v: Vector.mult(other.velocity, 0.12) });
          if (m.kind === 'esteira' && dynOther && active(m)) {
            const t = Vector.rotate({ x: m.dir, y: 0 }, self.angle), n = Vector.rotate({ x: 0, y: -1 }, self.angle);
            if (Vector.dot(other.velocity, n) < 0) { const vt = Vector.dot(other.velocity, t); boosts.push({ b: other, v: Vector.mult(t, vt + (3.6 - vt) * 0.5) }); }
          }
          if ((m.kind === 'sino' || m.kind === 'alvo') && dynOther) {
            st.rung.add(m.pid); if (o.kind !== 'foguete' || o.ignAt != null) st.rung.add(m.pid + ':' + o.kind);   // foguete só vale aceso (tem de voar até lá) m.ring = st.t; emit(m.kind, self.position.x, self.position.y, 1, m.bola);
          }
          // pino de boliche tomba para o lado da pancada (e derruba o vizinho)
          if (m.kind === 'pino' && dynOther && !m.caiu && rv > 1.2 && !S2.isSensor) {
            const sd = self.position.x >= other.position.x ? 1 : -1; m.caiu = true;
            Body.setAngularVelocity(self, sd * 0.14); Body.setVelocity(self, { x: self.velocity.x + sd * 1.2, y: self.velocity.y - 0.6 });
            emit('toc', self.position.x, self.position.y, 0.8);
          }
          if (m.kind === 'botao' && dynOther && !st.power) { st.power = true; st.powerAt = st.t; m.pressAt = st.t; emit('clique', self.position.x, self.position.y); }
          if (m.kind === 'estrela' && dynOther && !self.removed) { st.stars.add(m.pid); emit('estrela', self.position.x, self.position.y); remove(self); }
          if (m.kind === 'portal' && dynOther && m.pair && !m.pair.removed && !(other.plugin.tpUntil > st.t)) tps.push({ b: other, to: m.pair });
          if (m.kind === 'vidro' && dynOther && rv * other.mass > 12) { boosts.push({ b: other, v: Vector.mult(other.velocity, 0.85) }); breakGlass(self); }
          if (m.kind === 'ovo' && rv > 6.5 && o.kind !== 'almofada' && o.kind !== 'balde' && o.kind !== 'cesta' && o.kind !== 'alavanca' && !S2.isSensor) breakEgg(self);
          // a dinamite só explode com pancada de algo em movimento (cair sozinha no chão não conta)
          if (m.kind === 'dinamite' && !S2.isSensor && dynOther && (rv > 3.5 || o.kind === 'canhao_bala')) booms.push({ b: self, at: st.t + 1 });
          if (m.kind === 'foguete' && m.ignAt == null && dynOther && !S2.isSensor && !m.botao) { m.ignAt = st.t; emit('foguete', self.position.x, self.position.y); }
          if (m.kind === 'tesoura' && dynOther && st.t - m.snapAt > 30) { m.snapAt = st.t; emit('tesoura', self.position.x, self.position.y); }
          if (m.kind === 'gatilho' && !m.fired && dynOther && o.kind !== 'balao') {
            m.fired = true; const cm = m.cannon.plugin.tim; cm.fired = true; cm.firedAt = st.t;
            const ball = Bodies.circle(cm.muzzle.x, cm.muzzle.y, 10, { density: 0.005, restitution: 0.3, friction: 0.1, frictionAir: 0.002 * air });
            ball.plugin = { tim: { kind: 'canhao_bala', pid: -1, r: 10, metal: true } };
            Composite.add(world, ball); (by.canhao_bala = by.canhao_bala || []).push(ball);
            Body.setVelocity(ball, Vector.mult(cm.aim, 15));
            emit('canhao', cm.muzzle.x, cm.muzzle.y);
          }
        }
        if (rv > 2.2 && !(A.isSensor || B.isSensor)) {
          const k = ma.kind === 'cama' || mb.kind === 'cama' ? 'cama' : 'toc';
          const sp = pr.collision.supports && pr.collision.supports[0];
          emit(k, sp ? sp.x : pa.position.x, sp ? sp.y : pa.position.y, Math.min(1, rv / 12));
        }
        // só para o som: força do choque ao longo da normal e o material dos dois lados
        if (!(A.isSensor || B.isSensor)) {
          const n = pr.collision.normal, vn = Math.abs((pa.velocity.x - pb.velocity.x) * n.x + (pa.velocity.y - pb.velocity.y) * n.y);
          if (vn > 0.55) { const sp = pr.collision.supports && pr.collision.supports[0]; emit('bate', sp ? sp.x : pa.position.x, sp ? sp.y : pa.position.y, vn, { a: ma.kind, b: mb.kind, ma: pa.isStatic ? 0 : pa.mass, mb: pb.isStatic ? 0 : pb.mass, ba: ma.bola, bb: mb.bola }); }
        }
      }
    };
    Events.on(engine, 'collisionStart', (e) => collide(e, false));
    Events.on(engine, 'collisionActive', (e) => collide(e, true));
    const segX = (p1, p2, p3, p4) => {
      const d = (p2.x - p1.x) * (p4.y - p3.y) - (p2.y - p1.y) * (p4.x - p3.x); if (!d) return false;
      const u = ((p3.x - p1.x) * (p4.y - p3.y) - (p3.y - p1.y) * (p4.x - p3.x)) / d, v = ((p3.x - p1.x) * (p2.y - p1.y) - (p3.y - p1.y) * (p2.x - p1.x)) / d;
      return u >= 0 && u <= 1 && v >= 0 && v <= 1;
    };
    Events.on(engine, 'afterUpdate', () => {
      while (quiques.length) { const k = quiques.shift(); if (k.b.removed) continue; const vn = Vector.dot(k.b.velocity, k.n), vt = Vector.dot(k.b.velocity, k.t); if (Math.abs(vt) < Math.abs(k.vt)) Body.setVelocity(k.b, Vector.add(Vector.mult(k.n, vn), Vector.mult(k.t, k.vt))); }
      while (boosts.length) { const k = boosts.shift(); if (!k.b.removed) Body.setVelocity(k.b, k.v); }
      while (tps.length) {
        const k = tps.shift(); if (k.b.removed || k.b.plugin.tpUntil > st.t) continue;
        const out = Vector.rotate({ x: k.to.plugin.tim.dir, y: 0 }, k.to.angle), sp = Math.max(Vector.magnitude(k.b.velocity), 4);
        Body.setPosition(k.b, Vector.add(k.to.position, Vector.mult(out, 30))); Body.setVelocity(k.b, Vector.mult(out, sp));
        k.b.plugin.tpUntil = st.t + 25; emit('portal', k.to.position.x, k.to.position.y);
      }
      for (let i = booms.length - 1; i >= 0; i--) if (booms[i].at <= st.t) { const k = booms.splice(i, 1)[0]; explode(k.b); }
      for (const sc of list('tesoura')) {
        const m = sc.plugin.tim, snapping = st.t - m.snapAt <= 6;
        for (const c of Composite.allConstraints(world)) {
          if (!c.plugin || !c.plugin.corda) continue;
          if (!snapping && (c.bodyB.speed < 3 || st.t < 10)) continue;
          const pA = c.pointA, pB = Vector.add(c.bodyB.position, c.pointB);
          if (segX(pA, pB, m.blade[0], m.blade[1])) { Composite.remove(world, c); m.snapAt = st.t; if (c.bodyB.plugin.tim) c.bodyB.plugin.tim.preso = false; emit('corte', (pA.x + pB.x) / 2, (pA.y + pB.y) / 2); }
        }
      }
    });

    const partById = (id) => all.find(p => p.id === id);
    const fixedPids = (type) => all.filter(p => p.type === type && p.fixed).map(p => p.pid);
    function inZone(z, kind, bodies) { return bodies.some(b => !b.isStatic && !b.removed && (!kind || metaOf(b).kind === kind) && b.position.x > z.x && b.position.x < z.x + z.w && b.position.y > z.y && b.position.y < z.y + z.h); }
    function checkGoals() {
      const bodies = Composite.allBodies(world);
      (level.goals || []).forEach((gl, i) => {
        if (st.goals[i]) return;
        let ok = false;
        if (gl.type === 'cesta') { const c = partById(gl.id); ok = inZone({ x: c.x - 32, y: c.y - 24, w: 64, h: 48 }, gl.kind, bodies); }
        else if (gl.type === 'gol') { const c = partById(gl.id); const d = c.flip ? -1 : 1; ok = inZone({ x: c.x - 40 - (d < 0 ? -6 : 0), y: c.y - 38, w: 78, h: 80 }, gl.kind, bodies); }
        else if (gl.type === 'zona') ok = inZone(gl.zone, gl.kind, bodies);
        else if (gl.type === 'estourar') { const ids = gl.ids ? gl.ids.map(id => partById(id).pid) : fixedPids('balao'); ok = ids.every(pid => st.popped.has(pid)); }
        else if (gl.type === 'sino' || gl.type === 'alvo') ok = st.rung.has(gl.kind ? partById(gl.id).pid + ':' + gl.kind : partById(gl.id).pid);
        else if (gl.type === 'pinos') {
          const pid = partById(gl.id).pid, ps = (by.pino || []).filter(b => b.plugin.tim.pid === pid);
          ok = ps.length > 0 && ps.every(b => b.removed || Math.abs(Math.sin(b.angle)) > 0.5);
          if (ok) emit('strike', partById(gl.id).x, partById(gl.id).y - 20);
        }
        else if (gl.type === 'derrubar') { const ds = list('domino').filter(d => d.plugin.tim.fixed); ok = ds.length > 0 && ds.every(d => Math.abs(Math.sin(d.angle)) > 0.75); }
        else if (gl.type === 'estrelas') { const ids = fixedPids('estrela'); ok = ids.length > 0 && ids.every(pid => st.stars.has(pid)); }
        else if (gl.type === 'acender') ok = st.power;
        else if (gl.type === 'quebrar') { const ids = fixedPids('vidro'); ok = ids.length > 0 && ids.every(pid => st.glass.has(pid)); }
        st.goals[i] = ok;
      });
      // ovo quebrado = fase perdida
      if (level.ovoInteiro && st.eggs.size) st.lost = true;
      if (!st.won && !st.lost && st.goals.length && st.goals.every(Boolean)) { st.won = true; st.wonAt = st.t; }
    }

    function step() {
      st.events.length = 0; st.roll = 0; st.rollK = null;
      Engine.update(engine, STEP);
      st.t++;
      for (const b of Composite.allBodies(world)) {
        if (b.isStatic || b.removed) continue;
        const p = b.position;
        if (p.y > H + 300 || p.x < -400 || p.x > W + 400 || p.y < -500) remove(b);
      }
      checkGoals();
    }
    return { engine, world, st, step, all, metaOf, active, bodies: () => Composite.allBodies(world).filter(b => !b.removed), constraints: () => Composite.allConstraints(world) };
  }

  function partBodies(p, air) {
    const out = [];
    build(Object.assign({}, p), { air: air || 1, add(b, m) { b.plugin = { tim: m }; out.push(b); return b; }, addC() {} });
    return out;
  }
  function overlaps(p, others) {
    const mine = partBodies(p);
    const theirs = others.flatMap(o => partBodies(o));
    const parts = (bs) => bs.flatMap(b => b.parts.length > 1 ? b.parts.slice(1) : [b]).filter(b => !b.isSensor);
    const A = parts(mine), B = parts(theirs);
    for (const a of A) for (const b of B) if (M.Bounds.overlaps(a.bounds, b.bounds) && M.Collision.collides(a, b)) return true;
    return false;
  }
  const api = { W, H, STEP, PARTS, createSim, partBodies, overlaps, M };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.TIM = api;
})(typeof window !== 'undefined' ? window : globalThis);
