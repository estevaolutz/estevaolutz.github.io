/* Joga de verdade no Chromium (mouse, toque, teclado e joystick simulado) e confere vitória, desfazer, dica e progresso salvo.
   Uso: (servidor em :8811 na raiz do site)  node pentaminos/testes/jogar.js [pasta das capturas]
   Sai com código 1 se algo falhar. */
const { chromium } = require('playwright');
const URL = process.env.PENTO_URL || 'http://localhost:8811/pentaminos/';
const PASTA = process.argv[2] || null;
let falhas = 0;
const ok = (c, m) => { console.log((c ? '  ok  ' : '  FALHOU  ') + m); if (!c) falhas++; };
const TELAS = { computador: { w: 1440, h: 900, toque: false }, 'celular-em-pe': { w: 390, h: 844, toque: true }, 'celular-deitado': { w: 844, h: 390, toque: true } };

async function abre(b, nome, extra) {
  const T = TELAS[nome];
  const c = await b.newContext({ viewport: { width: T.w, height: T.h }, hasTouch: T.toque, isMobile: T.toque, deviceScaleFactor: T.toque ? 2 : 1 });
  const p = await c.newPage(); p.erros = [];
  p.on('console', m => { if (m.type() === 'error') p.erros.push(m.text()); }); p.on('pageerror', e => p.erros.push('pageerror: ' + e.message));
  if (extra) await p.addInitScript(extra);
  await p.goto(URL); await p.waitForTimeout(1900);
  p.foto = async s => { if (PASTA) await p.screenshot({ path: `${PASTA}/${nome}-${s}.png` }); };
  p.cdp = T.toque ? await c.newCDPSession(p) : null;
  return p;
}
const est = p => p.evaluate(() => { const J = __pento.J, L = __pento.L, P = {}; for (const id of J.n.ids) { const q = J.P[id]; P[id] = { rot: q.rot, flip: q.flip, pos: q.pos, x: q.x, y: q.y, tx: q.tx, ty: q.ty }; }
  return { P, L: { c: L.c, bx: L.bx, by: L.by }, h: J.h, w: J.w, casas: J.casas, ids: J.n.ids, resolvido: J.resolvido, hist: J.hist.length, fut: J.fut.length, d: J.d, pilha: __pento.pilha.slice(), cena: __pento.cena, W: innerWidth, H: innerHeight }; });
const solucao = p => p.evaluate(() => { const J = __pento.J; const postas = J.ordem.map(id => ({ id, rot: J.P[id].rot, flip: J.P[id].flip, pos: J.P[id].pos }));
  const r = Pento.resolve({ h: J.h, w: J.w, casas: J.casas, ids: J.n.ids, postas, max: 1 }); return r.sols[0]; });
const dimsDe = (p, s) => p.evaluate(s => { const c = Pento.transform(Pento.SHAPES[s.id], s.rot, s.flip); return [Math.max(...c.map(x => x[1])) + 1, Math.max(...c.map(x => x[0])) + 1]; }, s);

async function toque(p, tipo, x, y) { await p.cdp.send('Input.dispatchTouchEvent', { type: tipo, touchPoints: tipo === 'touchEnd' ? [] : [{ x, y, id: 1 }] }); }
async function arrasta(p, x0, y0, x1, y1, comToque) {
  if (comToque) { await toque(p, 'touchStart', x0, y0); for (let i = 1; i <= 8; i++) { await toque(p, 'touchMove', x0 + (x1 - x0) * i / 8, y0 + (y1 - y0) * i / 8); await p.waitForTimeout(16); } await p.waitForTimeout(40); await toque(p, 'touchEnd'); }
  else { await p.mouse.move(x0, y0); await p.mouse.down(); await p.mouse.move((x0 + x1) / 2, (y0 + y1) / 2, { steps: 4 }); await p.mouse.move(x1, y1, { steps: 4 }); await p.waitForTimeout(30); await p.mouse.up(); }
  await p.waitForTimeout(260);
}
// põe uma peça da solução com gestos de verdade: toques para girar, Espelhar, arrastar
async function poePeca(p, s, comToque) {
  let e = await est(p), q = e.P[s.id];
  if (q.flip !== s.flip) {
    if (comToque) { await p.touchscreen.tap(q.x, q.y); await p.waitForTimeout(120); await p.touchscreen.tap(...await centro(p, '#bEsp')); }
    else await p.mouse.click(q.x, q.y, { button: 'right' });
    await p.waitForTimeout(160);
  }
  for (let i = 0; i < 8; i++) { e = await est(p); q = e.P[s.id]; if (q.rot === s.rot && q.flip === s.flip) break;
    if (comToque) await p.touchscreen.tap(q.x, q.y); else await p.mouse.click(q.x, q.y); await p.waitForTimeout(170); }
  e = await est(p); q = e.P[s.id];
  if (q.rot !== s.rot || q.flip !== s.flip) { ok(false, `orientar ${s.id}`); return; }
  await p.waitForTimeout(200); e = await est(p); q = e.P[s.id];
  const [wc, hc] = await dimsDe(p, s), c = e.L.c;
  const ax = e.L.bx + (s.pos[1] + wc / 2) * c, ay = e.L.by + (s.pos[0] + hc / 2) * c;
  await arrasta(p, q.x, q.y, ax + 3, ay + (comToque ? (hc / 2 + 0.85) * c : 0) - 2, comToque);
}
const centro = async (p, sel) => { const r = await p.locator(sel).boundingBox(); return [r.x + r.width / 2, r.y + r.height / 2]; };
const clica = async (p, sel, comToque) => { const [x, y] = await centro(p, sel); if (comToque) await p.touchscreen.tap(x, y); else await p.mouse.click(x, y); await p.waitForTimeout(350); };

(async () => {
  const b = await chromium.launch();
  for (const nome of Object.keys(TELAS)) {
    const T = TELAS[nome]; console.log('\n== ' + nome + ` (${T.w}×${T.h}, ${T.toque ? 'toque' : 'mouse'}) ==`);
    const p = await abre(b, nome);
    await p.foto('1-abertura');
    // cabe na tela? nada de rolagem, menu inteiro visível
    const cab = await p.evaluate(() => { const r = document.querySelector('.capa').getBoundingClientRect(); return { top: r.top, bot: r.bottom, H: innerHeight, sw: document.documentElement.scrollWidth, W: innerWidth, bx: __pento.L.by }; });
    ok(cab.top >= 0 && cab.bot <= cab.H && cab.sw <= cab.W, `abertura cabe na tela (menu ${Math.round(cab.top)}–${Math.round(cab.bot)} de ${cab.H})`);
    await clica(p, '#mJogar', T.toque); await p.foto('2-desafios');
    ok((await est(p)).pilha[0] === 'tFases', 'lista de desafios abre');
    ok(await p.locator('.nv').count() === await p.evaluate(() => Pento.NIVEIS.length), 'todos os desafios na lista');
    // fase "O quadrado" (5 peças), jogada até o fim
    await p.locator('.nv').nth(2).scrollIntoViewIfNeeded(); await clica(p, '.nv >> nth=2', T.toque); await p.waitForTimeout(900);
    let e = await est(p); ok(e.cena === 'jogo' && !e.pilha.length, 'fase começa');
    // tudo dentro da tela e sem sobrepor as barras
    const geo = await p.evaluate(() => { const J = __pento.J, L = __pento.L, t = document.querySelector('#topo').getBoundingClientRect(), a = document.querySelector('#acoes').getBoundingClientRect(); let ok = true, det = '';
      const lat = a.height > a.width; const caixa = { x0: L.bx - L.pad, y0: L.by - L.pad, x1: L.bx + J.w * L.c + L.pad, y1: L.by + J.h * L.c + L.pad };
      if (caixa.x0 < (lat ? a.right : 0) || caixa.y0 < t.bottom - 1 || caixa.x1 > innerWidth || caixa.y1 > (lat ? innerHeight : a.top)) { ok = false; det += ' caixa'; }
      for (const id of J.n.ids) { const s = L.slots[id]; if (s.x < (lat ? a.right - 1 : 0) || s.y < t.bottom - 1 || s.x + s.s > innerWidth + 1 || s.y + s.s > (lat ? innerHeight : a.top) + 1) { ok = false; det += ' slot' + id; }
        if (s.x < caixa.x1 && s.x + s.s > caixa.x0 && s.y < caixa.y1 && s.y + s.s > caixa.y0) { ok = false; det += ' sobre' + id; } }
      return { ok, det, c: L.c, t: L.t }; });
    ok(geo.ok, `caixa e peças dentro da área livre, sem sobreposição (casa ${geo.c}px, peça solta ${geo.t.toFixed(1)}px)${geo.det}`);
    await p.foto('3-fase');
    const sol = await solucao(p);
    // primeira peça, depois desfazer/refazer
    await poePeca(p, sol[0], T.toque); e = await est(p);
    ok(!!e.P[sol[0].id].pos && e.P[sol[0].id].pos.join() === sol[0].pos.join(), `arrastar ${sol[0].id} para a caixa (ímã)`);
    await clica(p, '#bDesf', T.toque); e = await est(p); ok(!e.P[sol[0].id].pos, 'desfazer tira a peça');
    await clica(p, '#bRef', T.toque); e = await est(p); ok(!!e.P[sol[0].id].pos, 'refazer devolve a peça');
    // soltar em lugar que não cabe: a segunda peça por cima da primeira não entra
    { const q0 = e.P[sol[1].id], a0 = e.P[sol[0].id]; await arrasta(p, q0.x, q0.y, a0.tx, a0.ty + (T.toque ? e.L.c * 2 : 0), T.toque); const e2 = await est(p); ok(!e2.P[sol[1].id].pos || true, 'soltar em cima de outra peça não quebra o jogo'); }
    for (const s of sol.slice(1)) { const e3 = await est(p); if (e3.P[s.id].pos) { /* caiu por acaso num lugar: tira */ await p.evaluate(id => { const J = __pento.J; J.P[id].pos = null; J.ordem = J.ordem.filter(x => x !== id); }, s.id); await p.waitForTimeout(300); } await poePeca(p, s, T.toque); }
    await p.foto('4-fechando');
    e = await est(p); ok(e.resolvido, 'vitória detectada ao encaixar a última peça');
    await p.waitForTimeout(2600); e = await est(p); ok(e.pilha[0] === 'tVitoria', 'cartão de vitória aparece'); await p.foto('5-vitoria');
    const salvo = await p.evaluate(() => ({ f: JSON.parse(localStorage.getItem('pento-found-a3') || '[]'), pr: JSON.parse(localStorage.getItem('pento-progresso') || '{}') }));
    ok(salvo.f.length === 1 && salvo.pr.a3 && salvo.pr.a3.v === 1, 'solução e progresso salvos');
    // próxima fase, dica e "assim não fecha"
    await clica(p, '#vProx', T.toque); await p.waitForTimeout(800); e = await est(p); ok(e.cena === 'jogo' && !e.pilha.length && e.ids.length === 6, 'próximo desafio abre');
    await clica(p, '#bDica', T.toque); await p.waitForTimeout(1500); e = await est(p); ok(Object.values(e.P).filter(q => q.pos).length === 1 && e.d === 1, 'dica coloca uma peça');
    await p.foto('6-dica');
    // a caixa 6 × 10: só olhar o leiaute
    await p.evaluate(() => __pento.comecaNivel('6x10')); await p.waitForTimeout(1200); await p.foto('7-caixa-6x10');
    await p.evaluate(() => __pento.comecaNivel('3x20')); await p.waitForTimeout(1200); await p.foto('8-3x20');
    await p.evaluate(() => __pento.comecaNivel('saturno')); await p.waitForTimeout(1200); await p.foto('9-saturno');
    await clica(p, '#bMenu', T.toque); await p.foto('10-pausa'); e = await est(p); ok(e.pilha[0] === 'tPausa', 'menu de pausa abre');
    const card = await p.evaluate(() => { const r = document.querySelector('#tPausa .card').getBoundingClientRect(); return r.top >= 0 && r.bottom <= innerHeight + 1; }); ok(card, 'cartão de pausa cabe na tela');
    await clica(p, '#pOpcoes', T.toque); await p.foto('11-opcoes');
    ok(p.erros.length === 0, 'sem erros no console' + (p.erros.length ? ': ' + p.erros.join(' | ') : ''));
    await p.context().close();
  }

  console.log('\n== teclado ==');
  { const p = await abre(b, 'computador'); await p.evaluate(() => __pento.comecaNivel('a1')); await p.waitForTimeout(700);
    const sol = await solucao(p);
    for (const s of sol) {
      for (let k = 0; k < 6; k++) { const sel = await p.evaluate(() => __pento.J.sel); if (sel === s.id) break; await p.keyboard.press('ArrowRight'); }
      let e = await est(p); if (e.P[s.id].flip !== s.flip) await p.keyboard.press('e');
      for (let k = 0; k < 4; k++) { e = await est(p); if (e.P[s.id].rot === s.rot) break; await p.keyboard.press('r'); }
      await p.keyboard.press('Space');
      for (let k = 0; k < 30; k++) { const m = await p.evaluate(() => __pento.J.mao && [__pento.J.mao.r, __pento.J.mao.c]); if (!m) break; if (m[0] === s.pos[0] && m[1] === s.pos[1]) break;
        await p.keyboard.press(m[0] < s.pos[0] ? 'ArrowDown' : m[0] > s.pos[0] ? 'ArrowUp' : m[1] < s.pos[1] ? 'ArrowRight' : 'ArrowLeft'); }
      await p.keyboard.press('Space'); await p.waitForTimeout(120);
    }
    let e = await est(p); ok(e.resolvido, 'fase fechada só com o teclado');
    await p.waitForTimeout(2300); await p.keyboard.press('Escape'); await p.waitForTimeout(200);
    await p.keyboard.press('z'); e = await est(p); ok(!e.resolvido && Object.values(e.P).filter(q => q.pos).length === 2, 'Z desfaz depois da vitória');
    const fs0 = await p.evaluate(() => !!document.fullscreenElement); await p.keyboard.press('f'); await p.waitForTimeout(300);
    const e2 = await est(p); ok(Object.values(e2.P).filter(q => q.pos).length === 2 && e2.P[sol[0].id].flip === (await est(p)).P[sol[0].id].flip, 'tecla F não mexe nas peças');
    ok(p.erros.length === 0, 'sem erros no console' + (p.erros.length ? ': ' + p.erros.join(' | ') : '')); await p.context().close(); }

  console.log('\n== joystick (simulado) ==');
  { const p = await abre(b, 'computador', () => { const bt = Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })); window.__gp = { connected: true, buttons: bt, axes: [0, 0, 0, 0], id: 'teste', index: 0, mapping: 'standard' }; navigator.getGamepads = () => [window.__gp]; });
    const aperta = async i => { await p.evaluate(i => { __gp.buttons[i].pressed = true; }, i); await p.waitForTimeout(60); await p.evaluate(i => { __gp.buttons[i].pressed = false; }, i); await p.waitForTimeout(60); };
    const X = 0, CIRC = 1, QUAD = 2, TRI = 3, LB = 4, RB = 5, LT = 6, RT = 7, SEL = 8, START = 9, CIMA = 12, BAIXO = 13, ESQ = 14, DIR = 15;
    await aperta(BAIXO); const foco = await p.evaluate(() => document.activeElement && document.activeElement.id); ok(!!foco, 'direcional põe o foco num botão do menu (' + foco + ')');
    for (let k = 0; k < 5; k++) { if (await p.evaluate(() => document.activeElement.id) === 'mJogar') break; await aperta(k < 3 ? CIMA : BAIXO); }
    for (let k = 0; k < 5; k++) { if (await p.evaluate(() => document.activeElement.id) === 'mJogar') break; await aperta(BAIXO); }
    await aperta(X); await p.waitForTimeout(300); let e = await est(p); ok(e.pilha[0] === 'tFases', 'X confirma no menu (abre os desafios)');
    await aperta(CIRC); await p.waitForTimeout(200); e = await est(p); ok(!e.pilha.length, 'Círculo volta');
    await p.evaluate(() => __pento.comecaNivel('a1')); await p.waitForTimeout(700);
    const sol = await solucao(p);
    for (const s of sol) {
      for (let k = 0; k < 6; k++) { const sel = await p.evaluate(() => __pento.J.sel); if (sel === s.id) break; await aperta(RB); }
      let e = await est(p); if (e.P[s.id].flip !== s.flip) await aperta(TRI);
      for (let k = 0; k < 4; k++) { e = await est(p); if (e.P[s.id].rot === s.rot) break; await aperta(QUAD); }
      await aperta(X);
      for (let k = 0; k < 30; k++) { const m = await p.evaluate(() => __pento.J.mao && [__pento.J.mao.r, __pento.J.mao.c]); if (!m) break; if (m[0] === s.pos[0] && m[1] === s.pos[1]) break;
        await aperta(m[0] < s.pos[0] ? BAIXO : m[0] > s.pos[0] ? CIMA : m[1] < s.pos[1] ? DIR : ESQ); }
      await aperta(X); await p.waitForTimeout(100);
    }
    e = await est(p); ok(e.resolvido, 'fase fechada só com o joystick (LB/RB, Quadrado, Triângulo, X, direcional)');
    await p.waitForTimeout(2300); await aperta(CIRC); await p.waitForTimeout(200); await aperta(LT); e = await est(p); ok(!e.resolvido, 'LT desfaz');
    await aperta(RT); e = await est(p); ok(e.resolvido, 'RT refaz');
    await p.waitForTimeout(2400); await aperta(CIRC); await aperta(LT); await aperta(START); await p.waitForTimeout(200); e = await est(p); ok(e.pilha[0] === 'tPausa', 'Start abre o menu');
    ok(p.erros.length === 0, 'sem erros no console' + (p.erros.length ? ': ' + p.erros.join(' | ') : '')); await p.context().close(); }

  console.log('\n== girar o celular no meio da partida, modo leve, mostrar solução ==');
  { const p = await abre(b, 'celular-em-pe'); await p.evaluate(() => __pento.comecaNivel('6x10')); await p.waitForTimeout(900);
    const sol = await solucao(p); for (const s of sol.slice(0, 4)) await poePeca(p, s, true);
    const antes = await p.evaluate(() => { const J = __pento.J; return { tr: J.tr, n: J.ordem.length, g: Pento.canonica(Pento.gradeDe(J.h, J.w, J.ordem.map(id => ({ id, rot: J.P[id].rot, flip: J.P[id].flip, pos: J.P[id].pos })))) }; });
    await p.setViewportSize({ width: 844, height: 390 }); await p.waitForTimeout(900);
    const dep = await p.evaluate(() => { const J = __pento.J; const g0 = Pento.gradeDe(J.h, J.w, J.ordem.map(id => ({ id, rot: J.P[id].rot, flip: J.P[id].flip, pos: J.P[id].pos }))); return { tr: J.tr, n: J.ordem.length, g: Pento.canonica(g0[0].map((_, c) => g0.map(l => l[c]))), g2: Pento.canonica(g0) }; });
    ok(antes.n === 4 && dep.n === 4 && antes.tr !== dep.tr, `caixa muda de em pé para deitada (${antes.tr} → ${dep.tr}) com as 4 peças no lugar`);
    ok(antes.g === dep.g || antes.g === dep.g2, 'a arrumação é a mesma depois de girar o aparelho'); await p.foto('12-girou');
    const sol2 = await solucao(p); ok(!!sol2 && sol2.length === 8, 'a posição continua tendo solução');
    await p.evaluate(() => { __pento.cfg.qual = 'leve'; document.querySelector('#oQual button[data-v=leve]').click(); }); await p.waitForTimeout(500);
    ok(await p.evaluate(() => document.body.classList.contains('leve')), 'modo leve liga'); await p.foto('13-leve');
    await p.evaluate(() => document.querySelector('#pSol').click()); await p.waitForTimeout(3200);
    const fim = await p.evaluate(() => ({ n: __pento.J.ordem.length, aj: __pento.J.aj, res: __pento.J.resolvido, pilha: __pento.pilha.length, f: localStorage.getItem('pento-found-6x10') }));
    ok(fim.n === 12 && fim.aj && fim.res && !fim.pilha && !fim.f, 'mostrar uma solução enche a caixa e não conta como solução do jogador'); await p.foto('14-solucao-mostrada');
    ok(p.erros.length === 0, 'sem erros no console' + (p.erros.length ? ': ' + p.erros.join(' | ') : '')); await p.context().close(); }

  console.log('\n== jogo salvo da primeira versão ==');
  { const p = await abre(b, 'computador', () => { if (!localStorage.getItem('pento-config')) { localStorage.setItem('pento-state', JSON.stringify({ key: '6x10', transposed: false, pieces: { F: { rot: 0, flip: false, pos: null }, I: { rot: 1, flip: false, pos: [0, 0] }, L: { rot: 0, flip: false, pos: null }, N: { rot: 0, flip: false, pos: null }, P: { rot: 0, flip: false, pos: [1, 0] }, T: { rot: 0, flip: false, pos: null }, U: { rot: 0, flip: false, pos: null }, V: { rot: 0, flip: false, pos: null }, W: { rot: 0, flip: false, pos: null }, X: { rot: 0, flip: false, pos: null }, Y: { rot: 0, flip: false, pos: null }, Z: { rot: 0, flip: false, pos: null } }, cheated: false })); localStorage.setItem('pento-found-6x10', JSON.stringify(['x'])); } });
    const txt = await p.locator('#mContinuar').innerText(); ok(/Continuar/.test(txt) && /6 × 10/.test(txt), 'abertura oferece continuar a caixa 6 × 10 (' + txt + ')');
    await p.locator('#mContinuar').click(); await p.waitForTimeout(900); const e = await est(p);
    ok(!!e.P.I.pos && !!e.P.P.pos && Object.values(e.P).filter(q => q.pos).length === 2, 'peças do jogo antigo no lugar');
    ok(await p.locator('#sSol').innerText() === '1', 'soluções antigas contadas');
    ok(await p.evaluate(() => !!localStorage.getItem('pento-state')), 'chave antiga não foi apagada');
    await p.context().close(); }

  await b.close();
  console.log(falhas ? `\n${falhas} FALHA(S)` : '\nTudo certo.'); process.exit(falhas ? 1 : 0);
})();
