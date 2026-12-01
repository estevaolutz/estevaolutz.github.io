/* Seis famílias no lugar das 15 abas — usadas pelas páginas iniciais alternativas (opcoes/).
   Lê ../projetos.json (gerado por tools/projetos.py) e as miniaturas de miniaturas/<id>.webp. */
window.Familias = (function () {
  var FAMILIAS = [
    { id: 'obras', nome: 'Obras', frase: 'Imagem e som para projetar, olhar e ouvir', cor: '#5ec8e5', abas: ['Obras audiovisuais', 'Natureza', 'Mapping'] },
    { id: 'conjecturas', nome: 'Conjecturas', frase: 'Problemas sem prova da matemática, física e química, em som e luz', cor: '#8fa8ff', abas: ['Conjecturas'] },
    { id: 'instrumentos', nome: 'Instrumentos', frase: 'Para tocar: no navegador, com as mãos, com MIDI, ou como plugin', cor: '#ff7a90', abas: ['Instrumentos sonoros', 'Plugins de áudio'] },
    { id: 'mapas', nome: 'Mapas e livros', frase: 'Viagens, batalhas, mitos e as obras de quem escreveu', cor: '#e8b04a', abas: ['Mapas e atlas', 'Literatura'] },
    { id: 'casa', nome: 'Casa e jogos', frase: 'Jogos das meninas, coleções, estudos e ferramentas do dia a dia', cor: '#9ee08a', abas: ['Jogos', 'Coleções', 'Estudos', 'Ferramentas', 'Oráculos'] },
    { id: 'dados', nome: 'Brasil em dados', frase: 'Congresso, emendas, impostos e quem financia quem', cor: '#c3a6ff', abas: ['Política e dados'] }
  ];
  var LAB = { id: 'lab', nome: 'Laboratório', frase: 'Em teste', cor: '#8b93a3', abas: ['Testes'] };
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

  return { FAMILIAS: FAMILIAS, LAB: LAB, carregar: carregar, icones: icones };
})();
