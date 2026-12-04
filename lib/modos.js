/* =====================================================================
   Modos de uma obra (04/12/2026) — obras que eram projetos separados e
   viraram uma obra só com várias entradas (ex.: Feedback Digital = acaso,
   mãos, joystick, voz). Cada modo continua na sua pasta (endereço, app
   instalável e ajustes de cada um ficam como estavam); esta barra liga os
   modos entre si.

   Uso: <script src="/lib/modos.js" data-grupo="feedback" defer></script>
   Grupos em GRUPOS abaixo. Pílula no alto, no meio; some depois de 3 s sem
   mexer e volta ao mexer (como o botão Voltar). Não aparece em iframe (Modo
   exposição), na janela de projeção, nas miniaturas nem na impressão.
   (Sem atalho de teclado: várias obras já usam as letras.)
   ===================================================================== */
(function () {
  'use strict';
  var GRUPOS = {
    feedback: { nome: 'Feedback Digital', modos: [
      ['Acaso', '/feedback-digital/', 'Movimento, voz e toque, com o acaso'],
      ['Mãos', '/feedback-maos/', 'As duas mãos regem o feedback'],
      ['Joystick', '/feedback-joystick/', 'Controle de PlayStation'],
      ['Voz', '/silhueta-de-voz/', 'A voz preenche a silhueta']
    ] },
    raios: { nome: 'Ceraunoscópio', modos: [
      ['MIDI', '/ceraunoscopio/', 'Máquina de relâmpagos tocada por MIDI'],
      ['Mãos', '/raios-nas-maos/', 'Os raios regidos pelas mãos diante da câmera']
    ] }
  };
  var eu = document.currentScript;
  var g = GRUPOS[(eu && eu.dataset.grupo) || ''];
  if (!g) return;
  try { if (window.self !== window.top) return; } catch (e) { return; }
  if (navigator.webdriver) return;

  function aqui(h) { return location.pathname === h || location.pathname === h + 'index.html'; }

  function montar() {
    if (document.getElementById('modos-obra')) return;
    var css = document.createElement('style');
    css.textContent =
      '#modos-obra{position:fixed;z-index:2147482990;top:calc(10px + env(safe-area-inset-top,0px));left:50%;transform:translateX(-50%);' +
      'display:flex;align-items:center;gap:2px;padding:3px;border-radius:999px;background:rgba(12,14,18,.62);border:1px solid rgba(255,255,255,.22);' +
      '-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);box-shadow:0 2px 10px rgba(0,0,0,.25);' +
      'font:500 13px/1.1 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif;opacity:.85;transition:opacity .45s;user-select:none}' +
      '#modos-obra b{font-weight:600;color:#cfd3dc;padding:0 8px 0 10px;font-size:12px;letter-spacing:.04em;white-space:nowrap}' +
      '#modos-obra a{color:#eef1f5;text-decoration:none;padding:5px 11px;border-radius:999px;white-space:nowrap}' +
      '#modos-obra a:hover{background:rgba(255,255,255,.12)}' +
      '#modos-obra a.on{background:#eef1f5;color:#0c0e12}' +
      '#modos-obra.quieto{opacity:0;pointer-events:none}' +
      '@media (max-width:520px){#modos-obra b{display:none}#modos-obra a{padding:5px 9px}}' +
      '@media print{#modos-obra{display:none!important}}';
    document.head.appendChild(css);
    var d = document.createElement('nav');
    d.id = 'modos-obra'; d.setAttribute('aria-label', 'Modos de ' + g.nome);
    var h = '<b>' + g.nome + '</b>';
    g.modos.forEach(function (m) {
      h += '<a href="' + m[1] + location.search + '" title="' + m[2] + '"' + (aqui(m[1]) ? ' class="on" aria-current="page"' : '') + '>' + m[0] + '</a>';
    });
    d.innerHTML = h;
    document.body.appendChild(d);
    var t;
    function acorda() { d.classList.remove('quieto'); clearTimeout(t); t = setTimeout(function () { d.classList.add('quieto'); }, 3000); }
    ['pointermove', 'pointerdown', 'keydown', 'touchstart'].forEach(function (ev) { addEventListener(ev, acorda, { passive: true }); });
    acorda();
  }
  if (document.body) montar(); else addEventListener('DOMContentLoaded', montar);
})();
