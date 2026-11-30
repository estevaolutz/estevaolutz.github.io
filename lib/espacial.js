/* Espacial — som 3D binaural para fone (HRTF do Web Audio), compartilhado pelas obras audiovisuais, Conjecturas e instrumentos.
   Carregar no <head>, logo depois de lib/gravacao.js e ANTES dos motores de som (motor-knick, motor-natureza…).

   Automático (todas as páginas que carregam este arquivo):
   - Cada StereoPanner que a obra cria vira uma fonte HRTF: o pan (-1…1) passa a ser a posição em volta de você
     (até ~60° para cada lado, à frente), com todas as automações e LFOs de pan funcionando como antes.
   - O que vai direto para as caixas sem panner (obras que tocam um arquivo, somas estéreo) passa por "caixas virtuais":
     duas fontes HRTF a ±30° à sua frente, para o som sair de dentro da cabeça. Assim que a obra cria fontes 3D
     próprias, as caixas virtuais saem do caminho (nada é processado duas vezes).
   API para obras que posicionam o som de propósito (Gotas, Poeira Sonora, Osciloscópio):
     Espacial.no(ctx) · Espacial.posicao(no, x, y, z, tc) · Espacial.tela(u, v, prof) · Espacial.chao(u, v)
     Coordenadas em metros, ouvinte na origem olhando para a tela: x direita, y cima, z negativo = à frente.
   Botão "🎧 3D" (canto inferior esquerdo, aparece quando a obra faz som) e tecla B: 3D ↔ estéreo, salvo no navegador.
   Trocar o modo recarrega a página quando a obra já tinha fontes criadas no modo anterior. */
(function () {
  if (window.Espacial) return;
  const CHAVE = 'espacial3d';
  let ativo = true;
  try { ativo = localStorage.getItem(CHAVE) !== '0'; } catch (e) {}
  const ouvintes = [];
  const prontos = new WeakSet();
  const salas = new Map();          // AudioContext -> { ent, virt, dir, ... }
  const comObjetos = new WeakSet(); // contextos que já têm fontes 3D próprias
  let autoCriados = 0;              // panners convertidos automaticamente (exigem recarregar para trocar de modo)
  const semTecla = !!(document.currentScript && document.currentScript.hasAttribute('data-sem-tecla'));   // obra que já usa a tecla B
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const BAC = window.BaseAudioContext || window.AudioContext || window.webkitAudioContext;
  const BP = BAC && BAC.prototype;
  const AN = window.AudioNode && AudioNode.prototype;
  const origStereo = BP && BP.createStereoPanner;
  const origConn = AN && AN.connect, origDesc = AN && AN.disconnect;
  const offline = ctx => window.OfflineAudioContext && ctx instanceof OfflineAudioContext;

  function preparaOuvinte(ctx) {
    if (prontos.has(ctx)) return; prontos.add(ctx);
    const L = ctx.listener; if (!L) return;
    try {
      if (L.forwardX) { L.positionX.value = 0; L.positionY.value = 0; L.positionZ.value = 0; L.forwardX.value = 0; L.forwardY.value = 0; L.forwardZ.value = -1; L.upX.value = 0; L.upY.value = 1; L.upZ.value = 0; }
      else { L.setPosition(0, 0, 0); L.setOrientation(0, 0, -1, 0, 1, 0); }
    } catch (e) {}
  }
  function hrtf(ctx, ref, rolloff) {
    const p = ctx.createPanner();
    p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = ref; p.rolloffFactor = rolloff; p.maxDistance = 40;
    return p;
  }
  function setPos(p, x, y, z) {
    if (p.positionX) { p.positionX.value = x; p.positionY.value = y; p.positionZ.value = z; } else p.setPosition(x, y, z);
  }

  // ---------- caixas virtuais ----------
  function sala(ctx) {
    let s = salas.get(ctx); if (s) return s;
    preparaOuvinte(ctx);
    const ent = ctx.createGain(); ent.channelCount = 2; ent.channelCountMode = 'explicit'; ent.channelInterpretation = 'speakers';
    const sp = ctx.createChannelSplitter(2), virt = ctx.createGain(), dir = ctx.createGain(), cola = ctx.createGain();
    const pL = hrtf(ctx, 1, 0), pR = hrtf(ctx, 1, 0);
    setPos(pL, -0.5, 0, -0.866); setPos(pR, 0.5, 0, -0.866);
    origConn.call(ent, sp); origConn.call(sp, pL, 0); origConn.call(sp, pR, 1);
    origConn.call(pL, virt); origConn.call(pR, virt);
    origConn.call(ent, cola); cola.gain.value = 0.22;       // um pouco do estéreo seco junto: mantém nitidez e graves
    origConn.call(cola, virt);
    origConn.call(ent, dir);
    origConn.call(virt, ctx.destination); origConn.call(dir, ctx.destination);   // passa pela escuta da gravação
    s = { ent, virt, dir };
    salas.set(ctx, s);
    modoSala(ctx, s, true);
    mostraBotao();
    return s;
  }
  function modoSala(ctx, s, ja) {
    const v = ativo && !comObjetos.has(ctx);
    const t = ctx.currentTime;
    if (ja) { s.virt.gain.value = v ? 0.82 : 0; s.dir.gain.value = v ? 0 : 1; }
    else { s.virt.gain.setTargetAtTime(v ? 0.82 : 0, t, 0.05); s.dir.gain.setTargetAtTime(v ? 0 : 1, t, 0.05); }
    s.virtual = v;
  }
  function marcaObjetos(ctx) {
    if (comObjetos.has(ctx)) return;
    comObjetos.add(ctx);
    const s = salas.get(ctx); if (s) modoSala(ctx, s);
    mostraBotao();
  }

  // ---------- conversão automática ----------
  if (BP && origStereo && window.PannerNode) {
    BP.createStereoPanner = function () {
      if (!ativo || offline(this) || !this.createPanner) return origStereo.apply(this, arguments);
      preparaOuvinte(this);
      const p = hrtf(this, 1, 0);
      setPos(p, 0, 0, -0.55);
      if (p.positionX) { try { Object.defineProperty(p, 'pan', { value: p.positionX, configurable: true }); } catch (e) {} }
      else {
        const fake = { _v: 0, get value() { return this._v; }, set value(x) { this._v = x; p.setPosition(x, 0, -0.55); },
          setValueAtTime(x) { this.value = x; return this; }, setTargetAtTime(x) { this.value = x; return this; }, linearRampToValueAtTime(x) { this.value = x; return this; },
          exponentialRampToValueAtTime(x) { this.value = x; return this; }, cancelScheduledValues() { return this; }, cancelAndHoldAtTime() { return this; } };
        try { Object.defineProperty(p, 'pan', { value: fake, configurable: true }); } catch (e) {}
      }
      p._esp3d = true; p._auto = true; autoCriados++;
      marcaObjetos(this);
      return p;
    };
  }
  if (AN && origConn && window.AudioDestinationNode) {
    AN.connect = function (dest) {
      if (dest instanceof AudioDestinationNode && !offline(dest.context) && !this._espSala) {
        const s = sala(dest.context);
        const args = Array.prototype.slice.call(arguments); args[0] = s.ent;
        origConn.apply(this, args);
        return dest;
      }
      return origConn.apply(this, arguments);
    };
    AN.disconnect = function (dest) {
      if (dest instanceof AudioDestinationNode) {
        const s = salas.get(dest.context);
        if (s) { const args = Array.prototype.slice.call(arguments); args[0] = s.ent; try { return origDesc.apply(this, args); } catch (e) { return; } }
      }
      return origDesc.apply(this, arguments);
    };
  }

  // ---------- API para posicionamento explícito ----------
  function no(ctx, opc) {
    opc = opc || {};
    preparaOuvinte(ctx);
    if (ativo && ctx.createPanner) {
      const p = hrtf(ctx, opc.ref || 1.5, opc.rolloff != null ? opc.rolloff : 0.7);
      p._esp3d = true;
      setPos(p, 0, 0, -1.5);
      marcaObjetos(ctx);
      return p;
    }
    mostraBotao();
    if (origStereo) { const s = origStereo.call(ctx); s._esp3d = false; return s; }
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
  const tela = (u, v, prof) => [(u - 0.5) * 4, (0.5 - v) * 2.4, -(0.8 + (prof == null ? 0.4 : prof) * 3.2)];
  const chao = (u, v) => [(u - 0.5) * 4.5, -0.6 - 0.4 * v, -(0.35 + (1 - v) * 4.2)];

  function alternar(v) {
    const novo = v == null ? !ativo : !!v;
    if (novo === ativo) return;
    try { localStorage.setItem(CHAVE, novo ? '1' : '0'); } catch (e) {}
    if (autoCriados > 0) { ativo = novo; atualizaBotao(); setTimeout(() => location.reload(), 150); return; }
    ativo = novo;
    salas.forEach((s, ctx) => modoSala(ctx, s));
    atualizaBotao();
    ouvintes.forEach(fn => { try { fn(ativo); } catch (e) {} });
  }

  // ---------- botão (só aparece quando a obra faz som) ----------
  let bt = null, idle = 0, querBotao = false;
  function atualizaBotao() {
    if (!bt) return;
    bt.textContent = ativo ? '🎧 3D' : '🎧 estéreo';
    bt.title = (ativo ? 'Som 3D binaural (para fone) — clique para voltar ao estéreo' : 'Estéreo — clique para som 3D binaural (fone)') + (semTecla ? '' : ' (tecla B)');
    bt.style.background = ativo ? 'rgba(56,189,248,.22)' : 'rgba(20,20,24,.55)';
    bt.style.borderColor = ativo ? 'rgba(56,189,248,.7)' : 'rgba(255,255,255,.25)';
  }
  function acorda() {
    if (!bt) return; bt.style.opacity = '1'; bt.style.pointerEvents = 'auto';
    clearTimeout(idle); idle = setTimeout(() => { bt.style.opacity = '0'; bt.style.pointerEvents = 'none'; }, 3000);
  }
  function mostraBotao() {
    querBotao = true;
    if (bt) return;
    if (!document.body) { document.addEventListener('DOMContentLoaded', mostraBotao, { once: true }); return; }
    bt = document.createElement('button');
    bt.id = 'espacial3d'; bt.type = 'button';
    bt.style.cssText = 'position:fixed;left:50%;transform:translateX(-50%);bottom:14px;z-index:2147483000;font:600 12px/1 system-ui,-apple-system,sans-serif;color:#fff;padding:8px 11px;border-radius:999px;border:1px solid;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);cursor:pointer;transition:opacity .4s;letter-spacing:.02em';
    bt.addEventListener('click', e => { e.stopPropagation(); alternar(); acorda(); });
    bt.addEventListener('pointerdown', e => e.stopPropagation());
    document.body.appendChild(bt);
    atualizaBotao(); acorda();
    ['pointermove', 'pointerdown', 'touchstart'].forEach(ev => addEventListener(ev, acorda, { passive: true }));
  }
  addEventListener('keydown', e => {
    if (!querBotao || semTecla) return;
    if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
    if (e.target && /INPUT|SELECT|TEXTAREA/.test(e.target.tagName) && e.target.type !== 'range') return;
    if (e.key === 'b' || e.key === 'B') { alternar(); acorda(); }
  });

  window.Espacial = {
    get ativo() { return ativo; },
    no, posicao, tela, chao, alternar,
    estereo(ctx) { return origStereo ? origStereo.call(ctx) : ctx.createGain(); },   // StereoPanner de verdade (para sinais estéreo, ex. retorno de reverb)
    aoMudar(fn) { ouvintes.push(fn); },
    diag() { return { salas: salas.size, virtuais: [...salas.values()].filter(s => s.virtual).length, auto: autoCriados }; }
  };
})();
