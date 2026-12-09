/* =====================================================================
   Botão "Voltar" — volta para a página principal (https://estevaolutz.github.io/).
   Entra em todas as páginas do site por <script src="/lib/voltar.js" defer>,
   colocado por tools/voltar.py (rodar de novo depois de criar um projeto).

   - Discreto: pílula no canto de cima, à esquerda; some depois de 3 s sem
     mexer o mouse/tocar e volta ao mexer (não atrapalha as obras em tela cheia).
   - Não aparece: dentro de iframe (Modo exposição), na janela de projeção,
     nas fotos das miniaturas (Playwright), na impressão, nem quando a página
     já tem um link visível para a página principal no alto.
   - Não fica em cima dos controles nem dos títulos da obra: mede onde há
     botões, campos, imagens e letras (dos textos, só onde há letras) e vai
     para o primeiro lugar livre — os 4 cantos com a palavra "Voltar"; depois
     os 4 cantos só com a seta; depois qualquer ponto das bordas, só com a
     seta. Confere de novo quando a janela muda de tamanho, pouco depois de
     abrir (as obras montam a interface depois) e quando ele reaparece (se um
     painel abriu por cima dele, ele muda de lugar).
   - Para fixar um canto numa página: <body data-voltar="direita"> ou
     data-voltar="embaixo" / "embaixo-direita"; data-voltar="nao" desliga.
   ===================================================================== */
/* Tecla F = tela cheia, em todos os projetos (pedido de 09/12/2026).
   Se a própria página já trata o F (chamando requestFullscreen/exitFullscreen, às vezes
   num elemento específico), ela manda; senão, este código põe a página inteira em tela
   cheia. Não age com foco num campo de texto nem com Shift/Ctrl/Cmd/Alt. */
(function () {
  if (window.__teclaF) return; window.__teclaF = 1;
  let chamou = false;
  const embrulha = (o, n) => { const f = o && o[n]; if (typeof f !== 'function') return; o[n] = function () { chamou = true; return f.apply(this, arguments); }; };
  embrulha(Element.prototype, 'requestFullscreen'); embrulha(Element.prototype, 'webkitRequestFullscreen');
  embrulha(Document.prototype, 'exitFullscreen'); embrulha(Document.prototype, 'webkitExitFullscreen');
  const eF = (e) => (e.code === 'KeyF' || e.key === 'f' || e.key === 'F') && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey;
  const campo = (t) => t && (t.isContentEditable || (t.closest && t.closest('textarea,select,input:not([type=range]):not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]):not([type=color])')));
  let pfs0 = false;
  window.addEventListener('keydown', (e) => { if (eF(e)) { chamou = false; pfs0 = !!document.querySelector('.pfs'); } }, true);
  window.addEventListener('keydown', (e) => {
    if (!eF(e) || e.repeat || chamou || campo(e.target)) return;
    if (pfs0 || document.querySelector('.pfs')) return;   // a página já usa tela cheia própria (CSS)
    const d = document, el = d.documentElement;
    try {
      if (d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d);
      else { const r = el.requestFullscreen || el.webkitRequestFullscreen; if (r) { const pr = r.call(el); if (pr && pr.catch) pr.catch(() => {}); } }
    } catch (x) {}
  });
})();

(function () {
  'use strict';
  try { if (window.self !== window.top) return; } catch (e) { return; }
  if (navigator.webdriver) return;
  if (/\/lib\/projecao\.html$/.test(location.pathname)) return;
  if (location.pathname === '/' || location.pathname === '/index.html') return;

  function montar() {
    if (document.getElementById('voltar-inicio')) return;
    const b = document.body;
    if (!b) return;
    const pos = (b.dataset.voltar || '').toLowerCase();
    if (pos === 'nao' || pos === 'não') return;
    // já existe um link visível para a página principal lá em cima? então não duplica
    const raiz = location.origin + '/';
    for (const a of document.querySelectorAll('a[href]')) {
      if (a.href !== raiz && a.href !== raiz + 'index.html' && a.href !== raiz + '#') continue;
      const r = a.getBoundingClientRect();
      if (r.width > 0 && r.height > 0 && r.top < 140 && getComputedStyle(a).visibility !== 'hidden') return;
    }

    const css = document.createElement('style');
    css.textContent =
      '#voltar-inicio{position:fixed;z-index:2147483000;top:calc(10px + env(safe-area-inset-top,0px));left:calc(10px + env(safe-area-inset-left,0px));' +
      'display:inline-flex;align-items:center;gap:6px;padding:6px 12px 6px 9px;border-radius:999px;' +
      'background:rgba(12,14,18,.62);color:#eef1f5;border:1px solid rgba(255,255,255,.22);' +
      'font:500 13px/1.1 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;letter-spacing:.02em;text-decoration:none;' +
      '-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);box-shadow:0 2px 10px rgba(0,0,0,.25);' +
      'opacity:.78;transition:opacity .45s,background .2s;cursor:pointer;-webkit-tap-highlight-color:transparent;user-select:none}' +
      '#voltar-inicio:hover,#voltar-inicio:focus-visible{opacity:1;background:rgba(12,14,18,.85);outline:none}' +
      '#voltar-inicio svg{width:14px;height:14px;flex:none}' +
      '#voltar-inicio.quieto{opacity:0;pointer-events:none}' +
      '#voltar-inicio.icone{padding:6px}#voltar-inicio.icone span{display:none}' +
      '#voltar-inicio.direita{left:auto;right:calc(10px + env(safe-area-inset-right,0px))}' +
      '#voltar-inicio.embaixo{top:auto;bottom:calc(10px + env(safe-area-inset-bottom,0px))}' +
      '@media print{#voltar-inicio{display:none!important}}';
    document.head.appendChild(css);

    const a = document.createElement('a');
    a.id = 'voltar-inicio';
    a.href = '/';
    a.title = 'Voltar para a página principal';
    a.setAttribute('aria-label', 'Voltar para a página principal');
    a.innerHTML = '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 3 5 8l5 5"/></svg><span>Voltar</span>';
    b.appendChild(a);
    const fixo = !!pos;
    if (pos.includes('direita')) a.classList.add('direita');
    if (pos.includes('embaixo')) a.classList.add('embaixo');

    // ---- escolha automática do lugar: nunca em cima dos controles nem dos títulos da obra ----
    const CAIXA = /^(BUTTON|INPUT|SELECT|TEXTAREA|IMG|SVG|CANVAS|VIDEO|OUTPUT|SUMMARY|IFRAME|PROGRESS|METER)$/;
    const BARRAS = '.camsel,.audsel,.projsel,.gravsel';
    const rg = document.createRange();
    function visivel(el) {
      if (el.checkVisibility) return el.checkVisibility({ opacityProperty: true, visibilityProperty: true });
      for (let p = el; p && p !== document.body; p = p.parentElement) { const c = getComputedStyle(p); if (c.display === 'none' || c.visibility === 'hidden' || +c.opacity < 0.05) return false; }
      return true;
    }
    function preso(el) { for (let p = el; p && p !== document.body; p = p.parentElement) { const c = getComputedStyle(p).position; if (c === 'fixed' || c === 'sticky') return true; } return false; }
    // retângulos de tudo que não pode ser coberto: botões e campos inteiros; textos só onde há letras
    function obstaculos() {
      const W = window.innerWidth, H = window.innerHeight, grande = W * H * 0.4, rolou = window.scrollY > 4, out = [];
      const todos = document.body.getElementsByTagName('*');
      for (let i = 0; i < todos.length; i++) {
        const el = todos[i];
        if (el === a || a.contains(el)) continue;
        const q = el.getBoundingClientRect();
        if (q.width < 2 || q.height < 2 || q.bottom < 0 || q.top > H || q.right < 0 || q.left > W) continue;
        if (q.width * q.height > grande) continue; // fundo, tela da obra
        const tg = el.tagName.toUpperCase();
        if (el.closest('svg') && tg !== 'SVG') continue; // partes de um svg contam como o svg
        const caixa = CAIXA.test(tg);
        let txt = null;
        if (!caixa) for (const nd of el.childNodes) if (nd.nodeType === 3 && nd.textContent.trim()) (txt = txt || []).push(nd);
        if (!caixa && !txt && !(tg === 'A' && !el.textContent.trim())) continue;
        if (!visivel(el)) continue;
        if (rolou && !preso(el)) continue; // conteúdo que rola embaixo dele não conta
        if (!txt) { out.push(q); continue; }
        for (const nd of txt) { rg.selectNodeContents(nd); for (const r of rg.getClientRects()) if (r.width > 1) out.push(r); }
      }
      // barras de baixo (câmera, áudio, projeção, gravação/tela cheia): ficam invisíveis até
      // mexer o mouse, mas o lugar delas é reservado — senão o Voltar vai para baixo delas
      for (const el of document.querySelectorAll(BARRAS)) {
        if (getComputedStyle(el).display === 'none') continue;
        for (const bt of el.querySelectorAll(':scope > button, :scope > span, :scope > label')) {
          const q = bt.getBoundingClientRect();
          if (q.width > 1 && q.height > 1) out.push({ left: q.left - 4, top: q.top - 4, right: q.right + 4, bottom: q.bottom + 4 });
        }
      }
      return out;
    }
    function bate(obs, l, t, w, h) {
      const f = 6, L = l - f, T = t - f, R = l + w + f, B = t + h + f;
      let n = 0;
      for (const q of obs) if (q.right > L && q.left < R && q.bottom > T && q.top < B) n++;
      return n;
    }
    function aplica(l, t, icone) {
      a.classList.remove('direita', 'embaixo');
      a.classList.toggle('icone', icone);
      a.style.left = l + 'px'; a.style.top = t + 'px'; a.style.right = 'auto'; a.style.bottom = 'auto';
    }
    function posicionar(forcar) {
      if (fixo) return;
      const obs = obstaculos();
      const W = window.innerWidth, H = window.innerHeight, m = 10;
      if (!forcar && a.style.left) {
        const r = a.getBoundingClientRect();
        if (!bate(obs, r.left, r.top, r.width, r.height)) return;
      }
      a.classList.remove('icone');
      const w = a.offsetWidth || 80, h = a.offsetHeight || 28, wi = h; // com texto / só a seta
      const cands = [];
      const cantos = (ww) => [[m, m], [W - m - ww, m], [m, H - m - h], [W - m - ww, H - m - h]];
      for (const c of cantos(w)) cands.push([c[0], c[1], false, w]);
      for (const c of cantos(wi)) cands.push([c[0], c[1], true, wi]);
      // ainda não achou: anda pelas bordas da tela, só com a seta
      for (let x = m; x <= W - m - wi; x += 16) { cands.push([x, m, true, wi]); cands.push([x, H - m - h, true, wi]); }
      for (let y = m; y <= H - m - h; y += 16) { cands.push([m, y, true, wi]); cands.push([W - m - wi, y, true, wi]); }
      let melhor = cands[0], mn = 1 / 0;
      for (const c of cands) { const n = bate(obs, c[0], c[1], c[3], h); if (n < mn) { mn = n; melhor = c; } if (!n) break; }
      aplica(melhor[0], melhor[1], melhor[2]);
    }
    posicionar(true);
    // as obras montam a interface depois: confere de novo daqui a pouco
    setTimeout(function () { posicionar(false); }, 700);
    setTimeout(function () { posicionar(false); }, 2500);
    // barras de baixo que aparecem depois (ao ligar a câmera, ao começar a obra): muda de lugar se precisar
    let mo = 0;
    new MutationObserver(function (ms) {
      for (const m of ms) for (const n of m.addedNodes) if (n.nodeType === 1 && n.matches && n.matches(BARRAS)) {
        clearTimeout(mo); mo = setTimeout(function () { posicionar(false); }, 60); return;
      }
    }).observe(document.body, { childList: true });
    let rz = 0;
    window.addEventListener('resize', function () { clearTimeout(rz); rz = setTimeout(function () { posicionar(true); }, 250); });
    let ult = 0;
    // não deixa o clique/toque virar "toque para começar" ou nota na obra
    ['pointerdown', 'mousedown', 'touchstart', 'click'].forEach(function (ev) {
      a.addEventListener(ev, function (e) { e.stopPropagation(); }, { passive: true });
    });

    // some sozinho depois de 3 s parado, volta ao mexer
    let t = 0;
    function acorda() {
      // ao reaparecer, se algo abriu por cima dele (um painel), muda de canto
      if (a.classList.contains('quieto')) { const ag = Date.now(); if (ag - ult > 1200) { ult = ag; posicionar(false); } }
      a.classList.remove('quieto');
      clearTimeout(t);
      t = setTimeout(function () { if (!a.matches(':hover')) a.classList.add('quieto'); }, 3000);
    }
    ['pointermove', 'pointerdown', 'touchstart', 'keydown', 'wheel'].forEach(function (ev) {
      window.addEventListener(ev, acorda, { passive: true, capture: true });
    });
    acorda();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', montar);
  else montar();
})();
