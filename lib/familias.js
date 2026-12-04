/* Uma família por aba — usadas pelas páginas iniciais alternativas (opcoes/).
   Lê ../projetos.json (gerado por tools/projetos.py) e as miniaturas de miniaturas/<id>.webp. */
window.Familias = (function () {
  // Uma família por aba — sem aba dentro de aba (01/12/2026). Ordem pedida em 02/12/2026: Obras audiovisuais, Instrumentos sonoros, Natureza, Feedback, Conjecturas, Jogos, Mapas e atlas, Literatura, Coleções, Política e dados, Mapping, Estudos; depois Ferramentas, Oráculos e as de bastidor.
  var FAMILIAS = [
    ['Obras audiovisuais', 'Imagem e som para projetar, olhar e ouvir', '#5ec8e5'],
    ['Instrumentos sonoros', 'Para tocar: no navegador, com as mãos ou com MIDI', '#ff7a90'],
    ['Natureza', 'Raios, sementes, fungos, planetas e girassóis', '#6fd38a'],
    ['Feedback', 'Câmera apontada para a tela: laços e estudos de realimentação', '#ff9d5c'],
    ['Conjecturas', 'Problemas sem prova da matemática, física e química, em som e luz', '#8fa8ff'],
    ['Jogos', 'Jogos das meninas e da família', '#ffd166'],
    ['Mapas e atlas', 'Viagens, batalhas e mitos', '#e8b04a'],
    ['Literatura', 'As obras de quem escreveu, em mapas e linhas do tempo', '#e0a3ff'],
    ['Coleções', 'Discos de vinil e livros: fotografe, o app reconhece e guarda', '#9ee08a'],
    ['Política e dados', 'Congresso, emendas, impostos e quem financia quem', '#c3a6ff'],
    ['Mapping', 'Ferramentas e peças de projeção mapeada', '#8b93a3'],
    ['Estudos', 'Para estudar: matérias, línguas e katas', '#7fd6c2'],
    ['Ferramentas', 'Ferramentas do dia a dia', '#b8c2d6'],
    ['Oráculos', 'Mapa astral, tarot e I Ching', '#d4a5ff'],
    ['Motores de som', 'Os motores de som das Conjecturas e da Natureza', '#8b93a3'],
    ['Plugins de áudio', 'Plugins AU/VST3 para o Logic e o Pro Tools', '#8b93a3'],
    ['Testes', 'Em teste', '#8b93a3']
  ].map(function (x) { return { id: slug(x[0]), nome: x[0], frase: x[1], cor: x[2], abas: [x[0]] }; });
  var LAB = FAMILIAS[FAMILIAS.length - 1];
  // Abas de bastidor: sem destaque na Vitrine (nem no destaque grande), só a fileira da própria aba
  var DISCRETAS = [
    { aba: 'Mapping', frase: 'Ferramentas e peças de projeção mapeada' },
    { aba: 'Motores de som', frase: 'Os motores de som das Conjecturas e da Natureza' },
    { aba: 'Plugins de áudio', frase: 'Plugins AU/VST3 para o Logic e o Pro Tools' },
    { aba: 'Testes', frase: 'Em teste' }
  ];
  // Portfólio artístico (dez/2026): estas abas formam a parte de cima da Vitrine; as outras ficam abaixo de "Outros projetos".
  // Em ?portfolio a Vitrine mostra só estas (mais a fileira de Mapping), para mandar a curadores e festivais.
  var PORTFOLIO = ['Obras audiovisuais', 'Instrumentos sonoros', 'Natureza', 'Feedback', 'Conjecturas'];
  var discretaSet = {}; DISCRETAS.forEach(function (d) { discretaSet[d.aba] = 1; });
  function slug(x) { return x.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''); }
  var porAba = {};
  FAMILIAS.concat([LAB]).forEach(function (f) { f.abas.forEach(function (a) { porAba[a] = f; }); });

  function hash(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }

  // capa de texto para quando não há miniatura
  function capa(p) {
    var f = p.familia, h = hash(p.id), a = h % 360;
    return 'radial-gradient(120% 90% at ' + (20 + h % 60) + '% ' + (10 + (h >> 8) % 70) + '%, ' + f.cor + '55, transparent 60%),' +
      'linear-gradient(' + a + 'deg, #10131a, #1a1f2b)';
  }

  function carregar(raiz) {
    raiz = raiz || '../../';
    return fetch(raiz + 'projetos.json', { cache: 'no-cache' }).then(function (r) { return r.json(); }).then(function (d) {
      var vistos = {}, lista = [];
      d.projetos.forEach(function (p) {
        if (vistos[p.href]) return; vistos[p.href] = 1;
        p.familia = porAba[p.abas[0]] || LAB;
        p.url = raiz + p.href;
        var cel = (p.versoes || []).filter(function (v) { return /celular/i.test(v.nome); })[0];
        if (cel && matchMedia('(pointer:coarse) and (max-width:900px)').matches) p.url = raiz + cel.href;
        p.mini = d.miniaturas && d.miniaturas.indexOf(p.id) > -1 ? raiz + 'miniaturas/' + p.id + '.webp' : null;
        p.capa = capa(p);
        // plugins nunca ganham destaque, mesmo quando também estão em outra aba (o Acaso Synth abre o app acaso-synth/ e por isso aparece em Instrumentos)
        p.discreto = p.abas.every(function (a) { return discretaSet[a]; }) || /^plugins\//.test(p.href);
        var dias = p.criado ? (Date.now() - new Date(p.criado + 'T12:00')) / 864e5 : 99;
        p.novo = dias >= -1 && dias <= 7;
        lista.push(p);
      });
      lista.sort(function (a, b) { return a.titulo.localeCompare(b.titulo, 'pt'); });
      return { projetos: lista, familias: FAMILIAS, lab: LAB, dados: d };
    });
  }

  var ICONE = { camera: '📷', microfone: '🎤', maos: '✋', midi: '🎹', joystick: '🎮' };
  function icones(p) { return p.entradas.map(function (x) { return ICONE[x] || ''; }).join(''); }

  return { FAMILIAS: FAMILIAS, LAB: LAB, DISCRETAS: DISCRETAS, PORTFOLIO: PORTFOLIO, slug: slug, carregar: carregar, icones: icones };
})();
