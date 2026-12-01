/* =====================================================================
   Setas laterais ‹ › — imagem anterior / próxima nas obras que formam
   figuras sozinhas (Formações, Formações em Cor, Moiré, Insetos Imaginários,
   Máquina de Flores, Máquina de Zentangles). Pedido do Estevão, 01/12/2026:
   botões semitransparentes à esquerda e à direita da figura, para trocar
   sem tocar na imagem (o toque na imagem continua com a função dela).

   Uso, na página (este script entra no <head>, sem defer):
     <script src="/lib/setas.js"></script>
     ...
     Setas({ anterior: fn, proxima: fn, alvo: '#canvas' });   // alvo opcional

   - alvo: elemento (ou seletor) da figura. As setas ficam do lado de fora
     dela quando há espaço; senão, dentro, junto às bordas. Sem alvo, nas
     bordas da janela. Somem se a figura sair da tela (página rolada).
   - O toque nas setas não chega à obra (não conta como toque/arrasto/duplo
     toque na imagem).
   - Ficam abaixo dos painéis e galerias das obras (z-index 4), fora da
     janela de projeção e da gravação (são HTML, não entram no canvas),
     e não aparecem dentro de iframe (Modo exposição), nas miniaturas
     (Playwright) nem na impressão.
   ===================================================================== */
(function () {
  'use strict';
  var fora = false;
  try { fora = window.self !== window.top; } catch (e) { fora = true; }
  if (navigator.webdriver) fora = true;
  if (/\/lib\/projecao\.html$/.test(location.pathname)) fora = true;

  window.Setas = function (o) {
    if (fora || !o) return;
    if (document.body) montar(o);
    else document.addEventListener('DOMContentLoaded', function () { montar(o); });
  };

  var B = 52, H = 88, M = 10;

  function montar(o) {
    if (document.getElementById('setas-obra-esq')) return;
    var css = document.createElement('style');
    css.textContent =
      '.setas-obra{position:fixed;z-index:4;width:' + B + 'px;height:' + H + 'px;margin:0;padding:0;display:grid;place-items:center;' +
      'border-radius:26px;border:1px solid rgba(255,255,255,.4);background:rgba(10,10,12,.4);color:#fff;' +
      '-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px);box-shadow:0 2px 12px rgba(0,0,0,.18);' +
      'opacity:.72;transition:opacity .25s,background .2s,transform .12s;cursor:pointer;touch-action:manipulation;' +
      '-webkit-tap-highlight-color:transparent;user-select:none;-webkit-user-select:none}' +
      '.setas-obra:hover,.setas-obra:focus-visible{opacity:.95;background:rgba(10,10,12,.6);outline:none}' +
      '.setas-obra:active{transform:scale(.93);opacity:1}' +
      '.setas-obra svg{width:22px;height:22px;filter:drop-shadow(0 0 2px rgba(0,0,0,.6))}' +
      '.setas-obra[hidden]{display:none}' +
      '@media print{.setas-obra{display:none!important}}';
    document.head.appendChild(css);

    function botao(id, rot, d, fn) {
      var b = document.createElement('button');
      b.type = 'button'; b.id = id; b.className = 'setas-obra semproj ui';
      b.title = rot; b.setAttribute('aria-label', rot);
      b.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="' + d + '"/></svg>';
      // o toque na seta não chega à obra
      ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'dblclick', 'contextmenu'].forEach(function (t) {
        b.addEventListener(t, function (e) { e.stopPropagation(); if (t === 'pointerdown' || t === 'mousedown') e.preventDefault(); }, { passive: false });
      });
      b.addEventListener('click', function (e) { e.stopPropagation(); e.preventDefault(); try { fn(); } catch (err) { console.error(err); } b.blur(); });
      document.body.appendChild(b);
      return b;
    }
    var esq = botao('setas-obra-esq', 'Anterior (←)', 'M15 5l-7 7 7 7', o.anterior);
    var dir = botao('setas-obra-dir', 'Próxima (→)', 'M9 5l7 7-7 7', o.proxima);

    function alvo() { return typeof o.alvo === 'string' ? document.querySelector(o.alvo) : o.alvo; }
    function pos() {
      var vw = innerWidth, vh = innerHeight, el = alvo(), r = { left: 0, top: 0, right: vw, bottom: vh };
      if (el) { var q = el.getBoundingClientRect(); if (q.width > 0 && q.height > 0) r = q; }
      var top = Math.max(r.top, 0), bot = Math.min(r.bottom, vh);
      var some = bot - top < H + 20;
      esq.hidden = dir.hidden = some;
      if (some) return;
      var y = Math.round((top + bot) / 2 - H / 2);
      var l = r.left - B - M >= 4 ? r.left - B - M : Math.max(r.left, 0) + M;
      var d = vw - r.right - B - M >= 4 ? r.right + M : Math.min(r.right, vw) - B - M;
      esq.style.top = dir.style.top = y + 'px';
      esq.style.left = Math.round(l) + 'px';
      dir.style.left = Math.round(d) + 'px';
    }
    pos();
    addEventListener('resize', pos);
    addEventListener('scroll', pos, { passive: true, capture: true });
    // tela cheia de um elemento (não da página): as setas vão para dentro dele, senão somem
    function fs() {
      var f = document.fullscreenElement || document.webkitFullscreenElement;
      var casa = f && f !== document.documentElement && f !== document.body && !/^(CANVAS|VIDEO|IMG)$/.test(f.tagName) ? f : document.body;
      if (esq.parentNode !== casa) { casa.appendChild(esq); casa.appendChild(dir); }
      setTimeout(pos, 60);
    }
    document.addEventListener('fullscreenchange', fs);
    document.addEventListener('webkitfullscreenchange', fs);
    if (window.ResizeObserver) { var el = alvo(); if (el) new ResizeObserver(pos).observe(el); }
    setInterval(pos, 700);
  }
})();
