/* Espacial — som 3D binaural para fone (HRTF do Web Audio), compartilhado pelas obras audiovisuais.
   Coordenadas (metros), ouvinte na origem olhando para a tela: x = direita, y = cima, z negativo = à frente.
   Uso:
     Espacial.no(ctx)                      → nó de posição (PannerNode HRTF; se o 3D estiver desligado, StereoPanner)
     Espacial.posicao(no, x, y, z, tc)     → move o nó (suave, tc em segundos; 0 = imediato)
     Espacial.tela(u, v, prof)             → [x,y,z] a partir de u,v (0…1 da tela, v de cima p/ baixo) e prof (0 perto … 1 longe)
     Espacial.chao(u, v)                   → [x,y,z] tratando a tela como um chão visto de cima (topo = longe, base = perto)
     Espacial.ativo / Espacial.alternar() / Espacial.aoMudar(fn)
   Botão "🎧 3D" flutuante (some quando o mouse para) e tecla B liga/desliga. A escolha fica salva no navegador. */
(function () {
  if (window.Espacial) return;
  const CHAVE = 'espacial3d';
  let ativo = true;
  try { ativo = localStorage.getItem(CHAVE) !== '0'; } catch (e) {}
  const ouvintes = [];
  const prontos = new WeakSet();
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

  function preparaOuvinte(ctx) {
    if (prontos.has(ctx)) return; prontos.add(ctx);
    const L = ctx.listener; if (!L) return;
    try {
      if (L.forwardX) { L.positionX.value = 0; L.positionY.value = 0; L.positionZ.value = 0; L.forwardX.value = 0; L.forwardY.value = 0; L.forwardZ.value = -1; L.upX.value = 0; L.upY.value = 1; L.upZ.value = 0; }
      else { L.setPosition(0, 0, 0); L.setOrientation(0, 0, -1, 0, 1, 0); }
    } catch (e) {}
  }

  function no(ctx, opc) {
    opc = opc || {};
    preparaOuvinte(ctx);
    if (ativo && ctx.createPanner) {
      const p = ctx.createPanner();
      p.panningModel = 'HRTF'; p.distanceModel = 'inverse';
      p.refDistance = opc.ref || 1.5; p.rolloffFactor = opc.rolloff != null ? opc.rolloff : 0.7; p.maxDistance = 40;
      p._esp3d = true;
      posicao(p, 0, 0, -1.5, 0);
      return p;
    }
    if (ctx.createStereoPanner) { const s = ctx.createStereoPanner(); s._esp3d = false; return s; }
    const g = ctx.createGain(); g._esp3d = false; return g;
  }

  function posicao(n, x, y, z, tc) {
    if (!n) return;
    const ctx = n.context, t = ctx.currentTime;
    if (n._esp3d) {
      if (n.positionX) {
        if (tc) { n.positionX.setTargetAtTime(x, t, tc); n.positionY.setTargetAtTime(y, t, tc); n.positionZ.setTargetAtTime(z, t, tc); }
        else { n.positionX.setValueAtTime(x, t); n.positionY.setValueAtTime(y, t); n.positionZ.setValueAtTime(z, t); }
      } else n.setPosition(x, y, z);
    } else if (n.pan) {
      const pan = clamp(x / Math.max(0.5, Math.hypot(x, z)), -1, 1);
      if (tc) n.pan.setTargetAtTime(pan, t, tc); else n.pan.setValueAtTime(pan, t);
    }
  }

  // tela vertical à frente: u esquerda→direita, v cima→baixo, prof 0 perto … 1 longe
  const tela = (u, v, prof) => [(u - 0.5) * 4, (0.5 - v) * 2.4, -(0.8 + (prof == null ? 0.4 : prof) * 3.2)];
  // tela como chão visto de cima: o topo fica lá na frente, a base chega perto (um pouco abaixo dos ouvidos)
  const chao = (u, v) => [(u - 0.5) * 4.5, -0.6 - 0.4 * v, -(0.35 + (1 - v) * 4.2)];

  function alternar(v) {
    ativo = v == null ? !ativo : !!v;
    try { localStorage.setItem(CHAVE, ativo ? '1' : '0'); } catch (e) {}
    atualizaBotao();
    ouvintes.forEach(fn => { try { fn(ativo); } catch (e) {} });
  }

  // ---------- botão ----------
  let bt = null, idle = 0;
  function atualizaBotao() {
    if (!bt) return;
    bt.textContent = ativo ? '🎧 3D' : '🎧 estéreo';
    bt.title = (ativo ? 'Som 3D binaural (para fone) — clique ou tecla B para voltar ao estéreo' : 'Estéreo — clique ou tecla B para som 3D binaural (fone)');
    bt.style.background = ativo ? 'rgba(56,189,248,.22)' : 'rgba(20,20,24,.55)';
    bt.style.borderColor = ativo ? 'rgba(56,189,248,.7)' : 'rgba(255,255,255,.25)';
  }
  function acorda() {
    if (!bt) return; bt.style.opacity = '1'; bt.style.pointerEvents = 'auto';
    clearTimeout(idle); idle = setTimeout(() => { bt.style.opacity = '0'; bt.style.pointerEvents = 'none'; }, 3000);
  }
  function criaBotao() {
    if (bt || !document.body || window.self !== window.top && /projecao/.test(location.pathname)) return;
    bt = document.createElement('button');
    bt.id = 'espacial3d';
    bt.style.cssText = 'position:fixed;left:14px;bottom:14px;z-index:2147483000;font:600 12px/1 system-ui,-apple-system,sans-serif;color:#fff;padding:8px 11px;border-radius:999px;border:1px solid;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);cursor:pointer;transition:opacity .4s;letter-spacing:.02em';
    bt.addEventListener('click', e => { e.stopPropagation(); alternar(); acorda(); });
    bt.addEventListener('pointerdown', e => e.stopPropagation());
    document.body.appendChild(bt);
    atualizaBotao(); acorda();
    ['pointermove', 'pointerdown', 'touchstart'].forEach(ev => addEventListener(ev, acorda, { passive: true }));
  }
  addEventListener('keydown', e => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
    if (e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) && e.target.type !== 'range') return;
    if (e.key === 'b' || e.key === 'B') { alternar(); acorda(); }
  });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', criaBotao); else criaBotao();

  window.Espacial = {
    get ativo() { return ativo; },
    no, posicao, tela, chao, alternar,
    aoMudar(fn) { ouvintes.push(fn); }
  };
})();
