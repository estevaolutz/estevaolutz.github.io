/* Assuntos de cada projeto (22/12/2026) — um projeto pode ter vários. É outro eixo além das abas:
   a aba diz o que o projeto é, o assunto diz do que ele trata. Usado pela página inicial (Filtros e busca).
   Projeto novo: pôr o id (o mesmo do projetos.json) nos assuntos que couberem. */
window.ASSUNTOS = (function () {
  var A = {
    'Corpo e rosto': 'corpo-de-particulas espelho-meu tudo-o-que-voce-disser reducao voxel dedalus feedback-digital podio libras katas-shotokan reproducao-humana gaussian-splat',
    'Luz e partículas': 'corpo-de-particulas desenhos-de-luz eclipse-sonoro espectroscopio pendulo-de-luz pendulo-de-luz-3d poeira-sonora torre-de-tv trava-de-frequencia cordas-de-luz escultura-liquida enxame harpa-de-ar osciloscopio osciloscopio-harmonicos dente-de-leao camara-de-nuvens conjecturas--sonoluminescencia patrulha-neon circuito-fantasma circuito-fantasma-corrida holograma-pepper-ghost origem fliperama-neon',
    'Pintura e desenho': 'formacoes maquina-de-zentangles neurografico go-sonoro xadrez-sonoro reducao gaussian-splat tinta-viva gotas rios-de-tinta insetos-imaginarios maquina-de-flores teoria-das-cores desenhos-de-luz',
    'Padrões e geometria': 'formacoes maquina-de-fractais maquina-de-zentangles moire interferencia girassol reacao-difusao tunel-de-espelhos feedback-analogico pentaminos domo-geodesico osciloscopio osciloscopio-harmonicos grade conjecturas--noperthedron conjecturas--distancias-de-erdos labirintos pixel-maze setas-sonoras porta-certa mapping--quadro-de-pixels',
    'Plantas e bichos': 'origem dente-de-leao girassol insetos-imaginarios maquina-de-flores micelio veterinaria-da-sofia guaxi-001',
    'Espaço e planetas': 'eclipse-sonoro harmonia-das-esferas patrulha-neon mapping--planetas rastro-solar oraculos--mapa-astral asimov-universe conjecturas--tres-corpos fliperama-neon',
    'Física e química': 'camara-de-nuvens ceraunoscopio ferro-fluido reacao-difusao pendulo-de-luz interferencia tabela-periodica maquina-maluca conjecturas conjecturas--liesegang conjecturas--belousov-zhabotinsky conjecturas--de-newton-a-boltzmann conjecturas--fermi-pasta-ulam conjecturas--kuramoto conjecturas--sonoluminescencia conjecturas--tres-corpos',
    'Matemática': 'maquina-de-fractais girassol caca-ao-tesouro homem-que-calculava pentaminos conjecturas conjecturas--cento-e-noventa-e-seis conjecturas--antihydra conjecturas--cometa-de-goldbach conjecturas--corredor-solitario conjecturas--distancias-de-erdos conjecturas--dupla-cobertura conjecturas--formiga-de-langton conjecturas--gilbreath conjecturas--granizo conjecturas--kolakoski conjecturas--linha-critica conjecturas--musica-dos-primos conjecturas--noperthedron conjecturas--recaman',
    'Sintetizadores e baterias': 'acaso-synth dedalus escultura-liquida fiacao grade manete mesa-reativa mpc no-input-mixer picote picote-video quebrada motor-knick motor-natureza',
    'Estúdio e áudio': 'medidor-spl harmonia-funcional espectroscopio podio plugins--cola-fase plugins--ancora-de-fase plugins--mordaca plugins--acaso plugins--faxina plugins--cartum plugins--piloto-de-voz colecoes',
    'Para as crianças': 'baile-da-familia batalha-naval caca-ao-tesouro cataploft circuito-fantasma circuito-fantasma-corrida confeitaria-da-sofia guaxi-001 labirintos maquina-maluca pixel-maze pizzaria-da-sofia rio-kart super-trunfo veterinaria-da-sofia setas-sonoras porta-certa origem fliperama-neon',
    'Xadrez, go e tabuleiro': 'go-sonoro xadrez-sonoro batalha-naval pentaminos super-trunfo treinador-de-poker',
    'História e guerras': 'cabeza-de-vaca generais-romanos dia-d linha-do-tempo alexandre roma stalingrado antartida',
    'Mitologia e oráculos': 'mitologia-grega odisseia super-trunfo oraculos oraculos--i-ching oraculos--mapa-astral oraculos--tarot',
    'Viagens e exploração': 'antartida cabeza-de-vaca odisseia alexandre amyr-klink',
    'Livros': 'asimov-universe le-guin homem-que-calculava livros odisseia',
    'Brasil': 'torre-de-tv onibus-rio rio-kart amyr-klink disse-e-votou emendas-no-mapa para-onde-vai-o-meu-imposto quanto-custa-o-poder quem-bancou-quem',
    'Escola e aprendizado': 'caca-ao-tesouro katas-shotokan harmonia-funcional libras reproducao-humana tabela-periodica teoria-das-cores homem-que-calculava',
    'Casa e dia a dia': 'bar-de-casa domo-geodesico onibus-rio rastro-solar livros colecoes',
    'Projeção mapeada': 'mapping--planetas mapping--hemisferios holograma-pepper-ghost mapping mapping--corredor mapping--quadro-de-pixels mapping--tule-camadas'
  };
  var por = {};
  Object.keys(A).forEach(function (a) { A[a].split(' ').forEach(function (id) { (por[id] = por[id] || []).push(a); }); });
  return { nomes: Object.keys(A), de: function (id) { return por[id] || []; }, ids: Object.keys(por) };
})();
