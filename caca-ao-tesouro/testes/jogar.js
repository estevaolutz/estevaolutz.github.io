/* Joga o jogo inteiro no Chromium: node caca-ao-tesouro/testes/jogar.js [pasta das capturas]
   Precisa do servidor na raiz do site: python3 -m http.server 8866
   Três telas (computador 1440×900, celular em pé 390×844, celular deitado 844×390) e quatro jeitos de jogar
   (teclado, mouse, toque, joystick simulado). A resposta de cada conta é calculada aqui, só a partir do texto
   que aparece na tela, e digitada de verdade; se o jogo recusar uma resposta certa (ou aceitar uma errada), o teste falha. */
'use strict';
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
const PASTA = process.argv[2] || path.join(require('os').tmpdir(), 'tesouro-capturas');
const URL = process.env.URL_JOGO || 'http://localhost:8866/caca-ao-tesouro/';
fs.mkdirSync(PASTA, { recursive: true });
let falhas = 0; const falha = m => { falhas++; console.log('  FALHOU:', m); };
const conta = { perguntas: 0, historias: 0, comResto: 0, erradasDeProposito: 0 };

// resolve a conta ou o problema lendo só o texto
function resolve(txt) {
  txt = txt.replace(/\s+/g, ' ').trim();
  const n = s => parseInt(s.replace(/\./g, ''), 10);
  let m = txt.match(/^([\d.]+) ([+−×÷]) ([\d.]+)(?: \+ ([\d.]+))? = \?$/);
  if (m) { const a = n(m[1]), b = n(m[3]); return { r: [m[2] === '+' ? a + b + (m[4] ? n(m[4]) : 0) : m[2] === '−' ? a - b : m[2] === '×' ? a * b : a / b], hist: false }; }
  const nums = (txt.match(/\d[\d.]*\d|\d/g) || []).map(n);
  if (/sobram\?$/.test(txt)) { const a = Math.max(...nums), b = Math.min(...nums); return { r: [Math.floor(a / b), a % b], hist: true }; }
  if (/sobraram|faltam|restaram|ficou/.test(txt)) return { r: [nums[0] - nums[1]], hist: true };
  if (/divid|cestos|botes|em cada baú/.test(txt)) return { r: [Math.max(...nums) / Math.min(...nums)], hist: true };
  if (/em cada uma|Cada baú guarda/.test(txt)) return { r: [nums[0] * nums[1]], hist: true };
  if (/ao todo|tem agora|no total|juntas/.test(txt)) return { r: [nums.reduce((s, v) => s + v, 0)], hist: true };
  throw new Error('não entendi o enunciado: ' + txt);
}

async function roda(nome, w, h, toque, modo, browser) {
  console.log(`\n== ${nome} (${w}×${h}, ${modo}) ==`);
  const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: toque, isMobile: toque, deviceScaleFactor: toque ? 2 : 1 });
  const p = await ctx.newPage(); const errosConsole = [];
  p.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errosConsole.push(m.text()); }); p.on('pageerror', e => errosConsole.push('pageerror: ' + e.message));
  const foto = async n => { await p.screenshot({ path: path.join(PASTA, `${nome}-${n}.png`) }); };
  const toca = async sel => { if (toque) await p.tap(sel); else await p.click(sel); };
  const est = () => p.evaluate(() => ({ enun: document.querySelector('#enun').innerText, modal: modalOn(), tela: document.querySelector('.tela.on').id, cont: !!(J && J.cont), trav: !!(J && J.travado), tipo: J && J.tipo, fase: J && J.fase, tent: J && J.tent, tempo: J && J.tempo, pontos: J && J.pontos, op: J && J.q && J.q.op, res: J && J.q && J.q.res, res2: J && J.q && J.q.res2, resp: respostas.slice() }));
  const livre = () => p.waitForFunction(() => modalOn() || (J && !J.travado) || !document.querySelector('#tJogo').classList.contains('on'), null, { timeout: 8000 });

  // joystick simulado: o jogo lê navigator.getGamepads(); aqui apertamos os botões por 2 quadros
  await p.addInitScript(() => { const gp = { connected: true, id: 'simulado', index: 0, mapping: 'standard', axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) }; window.__gp = gp; window.__padOn = false; navigator.getGamepads = () => window.__padOn ? [gp] : []; });
  const BOT = { x: 0, o: 1, q: 2, t: 3, lb: 4, rb: 5, lt: 6, rt: 7, sel: 8, st: 9, up: 12, down: 13, left: 14, right: 15 };
  const pad = async b => { await p.evaluate(i => new Promise(r => { window.__gp.buttons[i].pressed = true; requestAnimationFrame(() => requestAnimationFrame(() => { window.__gp.buttons[i].pressed = false; requestAnimationFrame(() => requestAnimationFrame(r)); })); }), BOT[b]); };
  const padVaiPara = async sel => { // leva o foco até o elemento com o direcional, como a criança faria
    for (let k = 0; k < 14; k++) {
      const d = await p.evaluate(s => { const a = document.activeElement, t = document.querySelector(s); if (a === t) return null; const ra = a.getBoundingClientRect(), rt = t.getBoundingClientRect(); const dx = rt.left + rt.width / 2 - ra.left - ra.width / 2, dy = rt.top + rt.height / 2 - ra.top - ra.height / 2; return Math.abs(dx) > Math.abs(dy) * .8 && Math.abs(dx) > 8 ? (dx > 0 ? 'right' : 'left') : (dy > 0 ? 'down' : 'up'); }, sel);
      if (!d) return true; await pad(d);
    }
    falha(`${nome}: o joystick não chegou em ${sel}`); return false;
  };

  const digita = async (r, como) => {
    for (let i = 0; i < r.length; i++) {
      const s = String(r[i]);
      if (i === 1) { if (como === 'tecla') await p.keyboard.press('Tab'); else if (como === 'pad') await pad('rb'); else await toca('#kTab'); }
      for (const d of s) { if (como === 'tecla') await p.keyboard.press(d); else if (como === 'pad') { await padVaiPara(`#teclado [data-k="${d}"]`); await pad('x'); } else await toca(`#teclado [data-k="${d}"]`); }
    }
    const e = await est(); if (e.resp[0] !== String(r[0]) || (r.length > 1 && e.resp[1] !== String(r[1]))) falha(`${nome}: digitei ${r} e o visor ficou ${e.resp}`);
    if (como === 'tecla') await p.keyboard.press('Enter'); else if (como === 'pad') await pad('t'); else await toca('#teclado [data-k="ok"]');
  };
  const continua = async como => { if (como === 'tecla') await p.keyboard.press('Enter'); else if (como === 'pad') await pad('t'); else await toca('#teclado [data-k="ok"]'); await p.waitForTimeout(60); };

  // responde uma pergunta; errar = quantas respostas erradas dar antes (0, 1 ou 2)
  async function responde(como, errar) {
    await livre(); let e = await est(); if (e.modal || e.tela !== 'tJogo') return false;
    if (e.cont) { await continua(como); await livre(); e = await est(); if (e.modal) return false; }
    const sol = resolve(e.enun);
    if (sol.r[0] !== e.res || (sol.r.length > 1 ? sol.r[1] !== e.res2 : e.res2 !== null)) falha(`${nome}: resposta do jogo (${e.res}${e.res2 !== null ? ' r ' + e.res2 : ''}) ≠ calculada do texto (${sol.r}) em "${e.enun}"`);
    if (!Number.isInteger(sol.r[0]) || sol.r[0] <= 0) falha(`${nome}: resposta não inteira em "${e.enun}"`);
    conta.perguntas++; if (sol.hist) conta.historias++; if (sol.r.length > 1) conta.comResto++;
    for (let k = 0; k < errar; k++) {
      conta.erradasDeProposito++;
      const ruim = sol.r.slice(); ruim[0] += k === 0 ? 10 : 1;
      await digita(ruim, como); await p.waitForTimeout(120); await livre(); const d = await est();
      if (d.tipo === 'raio') { if (d.pontos !== e.pontos) falha(`${nome}: relâmpago aceitou resposta errada`); return true; }
      if (d.modal) return false;
      const dica = await p.evaluate(() => document.querySelector('#dica').classList.contains('on') ? document.querySelector('#dica').innerText : '');
      if (!dica) falha(`${nome}: errou e não apareceu dica/explicação`);
      if (d.cont) { if (!/resposta (é|era)/.test(dica) || !dica.includes(String(sol.r[0]).replace(/\B(?=(\d{3})+$)/g, '.'))) falha(`${nome}: a explicação não mostra a resposta certa: ${dica}`); return true; }
      if (d.enun !== e.enun) { falha(`${nome}: a pergunta mudou depois de um erro só`); return true; }
    }
    await digita(sol.r, como); await p.waitForTimeout(80);
    return true;
  }

  await p.goto(URL); await p.waitForTimeout(1200);
  if (!await p.evaluate(() => document.fonts.ready.then(() => true))) falha('fontes');
  await p.waitForTimeout(3600); await foto('01-capa');
  // nome e partida
  if (modo === 'tecla') { await p.click('#inNome'); await p.keyboard.type('Lia F'); /* o F no nome é letra, não tela cheia */ if (await p.inputValue('#inNome') !== 'Lia F') falha('F não entrou no nome'); await p.keyboard.press('Enter'); }
  else { await p.fill('#inNome', 'Lia'); await toca('#btComecar'); }
  await p.waitForFunction(() => document.querySelector('#tMapa').classList.contains('on')); await p.waitForTimeout(700); await foto('02-mapa-inicio');
  const audio = await p.evaluate(() => ({ estado: Som.ctx && Som.ctx.state, clima: Som.motor && Som.motor.climaAtual }));
  if (audio.estado !== 'running' || audio.clima !== 'mapa') falha(`${nome}: áudio não ligou depois do gesto (${JSON.stringify(audio)})`);
  // medidor ao vivo: pico do que chega ao fim da cadeia durante a partida toda
  await p.evaluate(() => { const an = Som.ctx.createAnalyser(); an.fftSize = 2048; Som.motor.nos.pos.connect(an); const b = new Float32Array(2048); window.__pico = 0; window.__somou = 0; setInterval(() => { an.getFloatTimeDomainData(b); let m = 0; for (const v of b) m = Math.max(m, Math.abs(v)); window.__pico = Math.max(window.__pico, m); if (m > .001) window.__somou++; }, 50); });

  const abreIlha = async (i, como) => {
    await p.waitForFunction(() => document.querySelector('#tMapa').classList.contains('on') && !modalOn());
    if (como === 'tecla') { if (!await p.evaluate(() => document.body.classList.contains('nav'))) await p.keyboard.press('ArrowUp'); /* a primeira seta liga o foco: cai na ilha atual */ const f = await p.evaluate(() => document.activeElement.dataset.i); if (+f !== i) falha(`${nome}: foco inicial do mapa na ilha ${f}, esperava ${i}`); await p.keyboard.press('Enter'); }
    else if (como === 'pad') { if (!await p.evaluate(() => document.body.classList.contains('pad'))) await pad('up'); await padVaiPara(`.ilha[data-i="${i}"]`); await pad('x'); }
    else { const b = await p.locator(`.ilha[data-i="${i}"] rect`).first().boundingBox(); if (toque) await p.touchscreen.tap(b.x + b.width / 2, b.y + b.height / 2); else await p.mouse.click(b.x + b.width / 2, b.y + b.height / 2); }
    await p.waitForFunction(() => modalOn()); await p.waitForTimeout(250);
  };
  const vai = async como => { if (como === 'tecla') await p.keyboard.press('Enter'); else if (como === 'pad') await pad('x'); else await toca('#btIr'); await p.waitForFunction(() => document.querySelector('#tJogo').classList.contains('on')); await p.waitForTimeout(200); };
  const fechaFim = async (como, esperaVitoria) => {
    await p.waitForFunction(() => modalOn(), null, { timeout: 10000 }); await p.waitForTimeout(1500);
    const t = await p.evaluate(() => document.querySelector('#mCaixa').innerText); if (esperaVitoria && /Quase lá/.test(t)) falha(`${nome}: perdeu a ilha: ${t}`);
    return t;
  };
  const segue = async como => { if (como === 'tecla') await p.keyboard.press('Enter'); else if (como === 'pad') await pad('x'); else await toca('#bMapa'); await p.waitForFunction(() => document.querySelector('#tMapa').classList.contains('on')); };

  const ordem = modo === 'tudo' ? ['tecla', 'mouse', 'pad', 'tecla', 'mouse', 'pad', 'tecla', 'mouse', 'tecla'] : Array(9).fill(modo);
  for (let i = 0; i < 9; i++) {
    const como = ordem[i]; await p.evaluate(on => { window.__padOn = on; if (on) window.dispatchEvent(new Event('gamepadconnected')); }, como === 'pad');
    if (como !== 'pad') await p.mouse.move(5, 300);
    const tipo = await p.evaluate(i => ILHAS[i].tipo, i);
    if (tipo === 'raio') await p.evaluate(() => { E.tempoRaio = 30; });
    if (i === 3) await p.evaluate(() => { E.niveis.div = 4; });   // força a divisão com resto a aparecer na torre e no monstro
    await abreIlha(i, como);
    if (i === 4) await foto('05-intro-relampago');
    if (i === 0) await foto('03-intro-ilha');
    await vai(como);
    if (tipo === 'bau') {
      await foto('20-bau'); if (como === 'tecla') await p.keyboard.press('Enter'); else if (como === 'pad') await pad('x'); else if (toque) await p.locator('#bau').tap({ force: true }); else await p.locator('#bau').click({ force: true });   /* o baú balança: força o toque */
      await p.waitForFunction(() => modalOn(), null, { timeout: 6000 }); await p.waitForTimeout(900); await foto('21-tesouro');
      if (como === 'tecla') await p.keyboard.press('Enter'); else if (como === 'pad') await pad('x'); else await toca('#bNovo');
      await p.waitForFunction(() => document.querySelector('#tMapa').classList.contains('on')); break;
    }
    let n = 0;
    while (true) {
      // erros de propósito: na 2ª pergunta um erro (dica), na 4ª dois erros (explicação e ▶); no monstro, um erro na 1ª defesa
      const e0 = await est(); if (e0.modal) break;
      let errar = 0; if (tipo === 'missao' || tipo === 'torre') errar = n === 1 ? 1 : n === 3 && i < 3 ? 2 : 0; if (tipo === 'monstro' && e0.fase === 'def' && n === 1) errar = 1; if (tipo === 'raio' && n === 2) errar = 1;
      if (tipo === 'raio' && (e0.tempo < 4 || n >= 22)) { await p.waitForFunction(() => modalOn(), null, { timeout: 40000 }); break; }
      if (!await responde(como, errar)) break;
      n++;
      if (i === 0 && n === 2) { await p.waitForTimeout(150); await foto('04-missao-dica'); }
      if (tipo === 'torre' && i === 2 && n === 4) { await p.waitForTimeout(250); await foto('06-torre-explicacao'); }
      if (tipo === 'raio' && n === 5) await foto('08-relampago');
      if (tipo === 'monstro' && n === 2) { await p.waitForTimeout(200); await foto('10-monstro'); }
      if (tipo === 'monstro' && n === 4) { await p.waitForTimeout(900); await foto('11-monstro-defesa'); }
      if (i === 5 && n === 3) { await p.waitForTimeout(700); await foto('09-divisao'); }
      if (n > 80) { falha(`${nome}: ilha ${i} não termina`); break; }
    }
    const t = await fechaFim(como, true); if (i === 0) await foto('07-vitoria'); if (tipo === 'raio') await foto('08-relampago-fim');
    await segue(como);
    if (i === 0) { await p.waitForTimeout(600); await foto('07-navio-navegando'); }
    await p.waitForTimeout(2600);
    const lib = await p.evaluate(() => E.liberada); if (lib !== i + 1) falha(`${nome}: ilha ${i} não liberou a seguinte (liberada=${lib})`);
  }
  await p.waitForTimeout(900); await foto('22-mapa2');
  const fimE = await p.evaluate(() => ({ mundo: E.mundo, moedas: E.moedas, medalhas: E.medalhas, salvo: JSON.parse(localStorage.getItem('cacaTesouroMat_v1')) }));
  if (fimE.mundo !== 2 || !fimE.medalhas.includes('tesouro1') || !fimE.medalhas.includes('monstro') || fimE.salvo.mundo !== 2 || fimE.salvo.moedas !== fimE.moedas) falha(`${nome}: estado final estranho ${JSON.stringify(fimE).slice(0, 200)}`);

  // outras telas
  await p.evaluate(() => { E.liberada = 8; ['soma', 'sub', 'torre1', 'mul', 'raio', 'div', 'torre2', 'monstro'].forEach((k, i) => E.estrelas['2:' + k] = 1 + i % 3); mapaVisto = null; abrirMapa(); }); await p.waitForTimeout(700); await foto('23-mapa-por-do-sol');
  await p.evaluate(() => { E.mundo = 3; mapaVisto = null; abrirMapa(); }); await p.waitForTimeout(500); await foto('24-mapa-noite');
  await toca('#btMedalhas'); await p.waitForTimeout(300); await foto('25-medalhas'); await toca('#tMedalhas .voltar');
  await toca('#btLoja'); await p.waitForTimeout(300); await foto('26-loja'); await toca('#tLoja .voltar');
  await toca('#btAjustes'); await p.waitForTimeout(300); await foto('27-som');
  // volumes: mexer no controle muda o ganho de verdade; M desliga e liga
  await p.evaluate(() => { const v = document.querySelector('#vMus'); v.value = 20; v.dispatchEvent(new Event('input', { bubbles: true })); });
  const cfg = await p.evaluate(() => ({ c: Som.cfg, e: [E.volMus, E.volSfx, E.som], salvo: JSON.parse(localStorage.getItem('cacaTesouroMat_v1')).volMus }));
  if (cfg.c.mus !== .2 || cfg.salvo !== .2) falha(`${nome}: volume da música não aplicou/salvou ${JSON.stringify(cfg)}`);
  await p.evaluate(() => fechaModal());
  if (!toque) {
    await p.keyboard.press('m'); const m1 = await p.evaluate(() => [E.som, Som.cfg.mudo]); await p.keyboard.press('m'); const m2 = await p.evaluate(() => [E.som, Som.cfg.mudo]);
    if (m1[0] !== false || m1[1] !== true || m2[0] !== true || m2[1] !== false) falha(`${nome}: tecla M ${m1} ${m2}`);
    // F não pode fazer nada no jogo além da tela cheia
    await p.evaluate(() => introIlha(0)); await p.click('#btIr'); await p.waitForTimeout(300); await p.keyboard.press('1'); await p.keyboard.press('f'); await p.keyboard.press('F');
    const ef = await est(); if (ef.resp[0] !== '1' || ef.tela !== 'tJogo' || ef.modal) falha(`${nome}: a tecla F mexeu no jogo`);
    await p.keyboard.press('Escape'); await p.waitForTimeout(200); if (!(await est()).modal) falha('Esc não abriu "Sair da ilha?"'); await foto('28-sair'); await p.keyboard.press('Escape'); if ((await est()).modal) falha('Esc não fechou o aviso');
    await p.evaluate(() => abrirMapa());
  }
  // painel dos pais: segurar 3 s
  await p.evaluate(() => document.querySelector('#btPais').click()); const bb = await p.locator('#bSeg').boundingBox();
  await p.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2); await p.mouse.down(); await p.waitForTimeout(3300); await p.mouse.up();
  if (!await p.evaluate(() => document.querySelector('#tPais').classList.contains('on'))) falha(`${nome}: painel dos pais não abriu`); await p.waitForTimeout(200); await foto('29-pais');
  const som = await p.evaluate(() => ({ pico: window.__pico, somou: window.__somou }));
  // recarregar: continua de onde parou
  await p.reload(); await p.waitForTimeout(1500); await foto('30-capa-volta');
  const volta = await p.evaluate(() => ({ nome: E.nome, mundo: E.mundo, moedas: E.moedas }));
  if (!volta.nome || volta.mundo !== 3 || volta.moedas !== fimE.moedas) falha(`${nome}: recarregar perdeu o progresso ${JSON.stringify(volta)}`);
  const lv = await p.evaluate(() => document.body.classList.contains('leve'));
  console.log(`  perguntas até aqui: ${conta.perguntas}; gráficos leves automáticos: ${lv}`);
  if (errosConsole.length) { falha(`${nome}: ${errosConsole.length} mensagens de erro no console`); errosConsole.slice(0, 6).forEach(x => console.log('    ', x)); } else console.log('  console limpo');
  await ctx.close();
  return som;
}

(async () => {
  const b = await chromium.launch();
  // 1. jogo salvo na versão antiga continua valendo
  { const ctx = await b.newContext({ viewport: { width: 390, height: 844 } }), p = await ctx.newPage(); const er = []; p.on('pageerror', e => er.push(e.message));
    const antigo = { nome: 'Bia', av: '🦊', comprados: ['👧', '🧒', '🦜', '🐱', '🦊'], mundo: 2, liberada: 4, estrelas: { '1:soma': 3, '2:soma': 2 }, moedas: 345, medalhas: ['tesouro1'], niveis: { add: 3, sub: 2, mul: 2, div: 1 }, stats: { add: { c: 10, e: 2 }, sub: { c: 5, e: 1 }, mul: { c: 3, e: 3 }, div: { c: 1, e: 0 } }, erros: [{ c: '7 × 8', r: '56', d: '54', op: 'mul', t: 1 }], recordeRaio: 12, tempo: 900, seqMax: 7, som: false, tesouros: 1, tempoRaio: 90, ok_add: 2 };
    await p.addInitScript(a => { if (!localStorage.getItem('cacaTesouroMat_v1')) localStorage.setItem('cacaTesouroMat_v1', JSON.stringify(a)); }, antigo);
    await p.goto(URL); await p.waitForTimeout(800); await p.click('#btContinuar'); await p.waitForTimeout(500);
    const e = await p.evaluate(() => { salvar(); return { E: JSON.parse(localStorage.getItem('cacaTesouroMat_v1')), chaves: Object.keys(localStorage), ctx: !!Som.ctx }; });
    const iguais = ['nome', 'av', 'mundo', 'liberada', 'moedas', 'recordeRaio', 'seqMax', 'tesouros', 'tempoRaio', 'som'].every(k => JSON.stringify(e.E[k]) === JSON.stringify(antigo[k])) && JSON.stringify(e.E.estrelas) === JSON.stringify(antigo.estrelas) && JSON.stringify(e.E.niveis) === JSON.stringify(antigo.niveis) && JSON.stringify(e.E.stats) === JSON.stringify(antigo.stats);
    console.log('Jogo salvo antigo:', iguais ? 'preservado' : 'ALTERADO', '· chaves:', e.chaves.join(', '), '· som desligado continua sem contexto de áudio:', !e.ctx);
    if (!iguais || e.E.volMus !== .6 || e.ctx || er.length) falha('jogo salvo antigo ' + JSON.stringify(er));
    await p.screenshot({ path: path.join(PASTA, 'antigo-mapa2.png') }); await ctx.close(); }
  const SO = (process.env.SO || 'pc,cel,deitado').split(','), nada = { pico: .01, somou: 0, pulou: true };   // SO=cel roda só uma tela
  const s1 = SO.includes('pc') ? await roda('pc', 1440, 900, false, 'tudo', b) : nada;
  const s2 = SO.includes('cel') ? await roda('cel', 390, 844, true, 'toque', b) : nada;
  const s3 = SO.includes('deitado') ? await roda('deitado', 844, 390, true, 'toque', b) : nada;
  await b.close();
  console.log(`\nContas jogadas de verdade: ${conta.perguntas} (${conta.historias} em forma de problema, ${conta.comResto} com resto), ${conta.erradasDeProposito} respostas erradas de propósito`);
  for (const [n, s] of [['pc', s1], ['cel', s2], ['deitado', s3]]) { console.log(`Áudio ao vivo ${n}: pico antes do teto ${(20 * Math.log10(s.pico || 1e-9)).toFixed(1)} dBFS, ${s.somou} leituras com sinal`); if (!(s.pico > .001) || s.pico >= 1) falha('áudio ao vivo ' + n); }
  console.log(`Capturas em ${PASTA}`);
  console.log(falhas ? `\n${falhas} FALHA(S)` : '\nTudo certo.');
  process.exit(falhas ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
