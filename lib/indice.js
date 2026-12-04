/* Página inicial: abas, busca, filtros por etiqueta, selos e vista "Recentes".
   As etiquetas vêm de projetos.json, gerado por tools/projetos.py a partir dos cartões. */
(function () {
  var $ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var phone = matchMedia('(pointer:coarse) and (max-width:900px)').matches;
  $('.c.dual:not(.multi)').forEach(function (c) {
    var v = c.querySelectorAll('.v a');
    (phone ? v[1] : v[0]).classList.add('on');
    if (phone) c.querySelector('a.m').href = c.getAttribute('data-cel');
  });

  var secs = $('details.sec'), K = 'abas-abertas', q = document.getElementById('q');
  function save() { try { localStorage.setItem(K, JSON.stringify(secs.filter(function (d) { return d.open; }).map(function (d) { return d.querySelector('.t').textContent; }))); } catch (e) {} }
  function restore() { try { var o = JSON.parse(localStorage.getItem(K) || '[]'); secs.forEach(function (d) { d.open = o.indexOf(d.querySelector('.t').textContent) > -1; }); } catch (e) { secs.forEach(function (d) { d.open = false; }); } }
  restore();
  // abas/#mapping, abas/#feedback… abre só aquela aba e rola até ela (links da Vitrine)
  function slug(x) { return x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
  secs.forEach(function (d) { d.id = slug(d.querySelector('.t').textContent); });
  function irParaAba() {
    var h = decodeURIComponent(location.hash.slice(1)), alvo = h && document.getElementById(h);
    if (!alvo || !alvo.matches('details.sec')) return;
    alvo.open = true; save();
    setTimeout(function () { alvo.scrollIntoView({ behavior: 'smooth', block: 'start' }); }, 60);
  }
  irParaAba(); addEventListener('hashchange', irParaAba);
  secs.forEach(function (d) { d.addEventListener('toggle', function () { if (!ativo()) save(); }); });
  document.getElementById('ab').onclick = function () { secs.forEach(function (d) { d.open = true; }); save(); };
  document.getElementById('fb').onclick = function () { secs.forEach(function (d) { d.open = false; }); save(); };
  function norm(x) { return x.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }

  // --- filtros ---------------------------------------------------------------
  var FILTROS = [
    ['Entrada', [['camera', '📷 Câmera'], ['microfone', '🎤 Microfone'], ['maos', '✋ Mãos'], ['midi', '🎹 MIDI'], ['joystick', '🎮 Joystick'], ['nada', '◯ Sem entrada']]],
    ['Onde', [['celular', '📱 Celular'], ['projetor', '📽️ Projetor']]],
    ['Tem', [['som', '🔊 Som'], ['3d', '🧊 3D'], ['mapa', '🗺️ Mapa'], ['online', '🌐 Online'], ['instalavel', '⬇ Instalável']]],
    ['Quando', [['novo', '✨ Últimos 7 dias'], ['desenvolvimento', '🛠 Em desenvolvimento'], ['estudo', '📐 Estudos'], ['teste', '🧪 Em teste']]]
  ];
  var ICONE = { camera: '📷', microfone: '🎤', maos: '✋', midi: '🎹', joystick: '🎮', projetor: '📽️', som: '🔊', '3d': '🧊', mapa: '🗺️', online: '🌐' };
  var NOME = { camera: 'câmera', microfone: 'microfone', maos: 'mãos (câmera)', midi: 'controlador MIDI', joystick: 'joystick', projetor: 'pronto para projetor', som: 'tem som', '3d': '3D', mapa: 'mapa', online: 'online / entre aparelhos' };
  var ligados = {};
  try { ligados = JSON.parse(localStorage.getItem('filtros-inicio') || '{}'); } catch (e) {}

  var chips = document.getElementById('chips');
  if (!chips) ligados = {};
  if (chips) FILTROS.forEach(function (g, gi) {
    if (gi) { var sp = document.createElement('span'); sp.className = 'sep'; chips.appendChild(sp); }
    var lb = document.createElement('span'); lb.className = 'lb'; lb.textContent = g[0]; chips.appendChild(lb);
    g[1].forEach(function (f) {
      var b = document.createElement('button'); b.type = 'button'; b.textContent = f[1]; b.dataset.f = f[0];
      if (ligados[f[0]]) b.classList.add('on');
      b.onclick = function () { ligados[f[0]] = !ligados[f[0]]; if (!ligados[f[0]]) delete ligados[f[0]]; b.classList.toggle('on', !!ligados[f[0]]); try { localStorage.setItem('filtros-inicio', JSON.stringify(ligados)); } catch (e) {} aplicar(); };
      chips.appendChild(b);
    });
  });

  var porHref = {}, dados = null, hoje = new Date();
  function hrefDe(c) { var a = c.matches('a') ? c : c.querySelector('a.m'); return a ? a.getAttribute('href') : ''; }
  function etiq(p) {
    var t = {};
    p.tecnica.concat(p.entradas, p.aparelhos).forEach(function (x) { t[x] = 1; });
    if (!p.entradas.length) t.nada = 1;
    if (p.estado === 'teste') t.teste = 1;
    if (p.estado === 'desenvolvimento') t.desenvolvimento = 1;
    if (p.estado === 'estudo') t.estudo = 1;
    if (p.criado && (hoje - new Date(p.criado + 'T12:00')) / 864e5 <= 7) t.novo = 1;
    return t;
  }
  function selos(c, p) {
    if (c.querySelector('.selos')) return;
    var d = document.createElement('div'); d.className = 'selos';
    var t = etiq(p), h = '';
    if (t.novo) h += '<span class="novo">NOVO</span>';
    if (t.teste) h += '<span class="teste">teste</span>';
    if (t.desenvolvimento) h += '<span class="teste">em desenvolvimento</span>';
    if (t.estudo) h += '<span class="teste">estudo</span>';
    p.entradas.concat(p.aparelhos.indexOf('projetor') > -1 ? ['projetor'] : [], p.tecnica.filter(function (x) { return x === '3d' || x === 'mapa' || x === 'online'; })).forEach(function (x) {
      if (ICONE[x]) h += '<i title="' + NOME[x] + '">' + ICONE[x] + '</i>';
    });
    if (!h) return;
    d.innerHTML = h;
    (c.querySelector('a.m') || c).appendChild(d);
  }

  function ativo() { return q.value.trim() || Object.keys(ligados).length; }
  function passa(c) {
    var v = norm(q.value.trim());
    if (v && norm(c.textContent).indexOf(v) < 0) return false;
    var p = porHref[hrefDe(c)];
    if (!p) return !Object.keys(ligados).length;
    var t = etiq(p);
    for (var k in ligados) if (!t[k]) return false;
    return true;
  }
  function aplicar() {
    var tot = 0;
    secs.forEach(function (d) {
      var cards = $('.c', d), hit = 0;
      cards.forEach(function (a) { var m = passa(a); a.classList.toggle('hide', !m); if (m) hit++; });
      tot += hit;
      d.classList.toggle('hide', !!ativo() && !hit);
      d.querySelector('.n').textContent = ativo() ? hit + ' de ' + cards.length : cards.length;
    });
    $('#recentes .c').forEach(function (a) { var m = passa(a); a.classList.toggle('hide', !m); });
    document.getElementById('vazio').style.display = ativo() && !tot ? 'block' : 'none';
    if (ativo()) secs.forEach(function (d) { d.open = true; }); else restore();
  }
  q.addEventListener('input', aplicar);

  // --- vista Recentes ------------------------------------------------------------
  var rec = document.getElementById('recentes'), montada = false;
  function montarRecentes() {
    if (montada || !dados || !rec) return; montada = true;
    var vistos = {};
    var lista = dados.projetos.filter(function (p) { if (vistos[p.href]) return false; vistos[p.href] = 1; return true; });
    lista.sort(function (a, b) { return (b.atualizado || '').localeCompare(a.atualizado || '') || (b.criado || '').localeCompare(a.criado || ''); });
    lista.forEach(function (p) {
      var orig = $('.c').filter(function (c) { return hrefDe(c) === p.href && !c.closest('#recentes'); })[0];
      if (!orig) return;
      var c = orig.cloneNode(true);
      var ab = document.createElement('span'); ab.className = 'ab';
      ab.textContent = p.abas.join(' · ') + (p.atualizado ? ' · ' + p.atualizado.split('-').reverse().slice(0, 2).join('/') : '');
      (c.querySelector('a.m') || c).insertBefore(ab, (c.querySelector('a.m') || c).firstChild);
      rec.appendChild(c);
    });
    aplicar();
  }
  var vbt = $('#vista button');
  function vista(v) {
    document.body.classList.toggle('v-rec', v === 'rec');
    vbt.forEach(function (b) { b.classList.toggle('on', b.dataset.v === v); });
    try { localStorage.setItem('vista-inicio', v); } catch (e) {}
    if (v === 'rec') montarRecentes();
  }
  vbt.forEach(function (b) { b.onclick = function () { vista(b.dataset.v); }; });

  fetch('projetos.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (j) {
    dados = j;
    j.projetos.forEach(function (p) { if (!porHref[p.href]) porHref[p.href] = p; });
    $('.c').forEach(function (c) { var p = porHref[hrefDe(c)]; if (p) selos(c, p); });
    var v = 'abas'; try { v = localStorage.getItem('vista-inicio') || 'abas'; } catch (e) {}
    if (vbt.length) vista(v);
    aplicar();
  }).catch(function () { if (chips) chips.style.display = 'none'; var vv = document.getElementById('vista'); if (vv) vv.style.display = 'none'; });
})();
