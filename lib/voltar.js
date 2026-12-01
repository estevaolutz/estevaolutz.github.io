/* =====================================================================
   Botão "Voltar" — volta para a página principal (https://estevaolutz.github.io/).
   Entra em todas as páginas do site por <script src="/lib/voltar.js" defer>,
   colocado por tools/voltar.py (rodar de novo depois de criar um projeto).

   - Discreto: pílula no canto de cima, à esquerda; some depois de 3 s sem
     mexer o mouse/tocar e volta ao mexer (não atrapalha as obras em tela cheia).
   - Não aparece: dentro de iframe (Modo exposição), na janela de projeção,
     nas fotos das miniaturas (Playwright), na impressão, nem quando a página
     já tem um link visível para a página principal no alto.
   - Para pôr em outro canto numa página: <body data-voltar="direita"> ou
     data-voltar="embaixo" / "embaixo-direita"; data-voltar="nao" desliga.
   ===================================================================== */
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
    if (pos.includes('direita')) a.classList.add('direita');
    if (pos.includes('embaixo')) a.classList.add('embaixo');
    // não deixa o clique/toque virar "toque para começar" ou nota na obra
    ['pointerdown', 'mousedown', 'touchstart', 'click'].forEach(function (ev) {
      a.addEventListener(ev, function (e) { e.stopPropagation(); }, { passive: true });
    });
    b.appendChild(a);

    // some sozinho depois de 3 s parado, volta ao mexer
    let t = 0;
    function acorda() {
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
