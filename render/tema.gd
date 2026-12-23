class_name Tema
## Direção de arte: 5 mundos com 5 lugares; cada pista pronta tem o seu lugar (céu, astro, paleta, construções, clima do ar).
## Pistas do construtor recebem um dos lugares pelo hash das peças. Cores com significado de jogo
## (turbo amarelo, recarga verde, item verde-água, obstáculo vermelho) NÃO mudam de um lugar para outro.

const T := [
	{nome='Metrópole', horizon='#4a1470', zenith='#070318', ca='#ff2f9a', cb='#3f5bff', dir=Vector3(.86, .25, -.45), kind=0, size=.46, a1='#1f9fc4', a2='#8df4ff',
		rail='#ff3d7f', wall='#9a6cff', grid='#6d50e6', deck='#0b0618', ground='#5a35c8', gbase='#080414', pulse='#ff4fae', edge='#8a5cff', body='#0a0518', wa='#ffb45e', wb='#4fe3ff', windows=1.0, taper=1.0,
		arch='#2ff0c8', tun='#2ff0c8', key='#ff9ad0', dust='#c9b8ff', drift=Vector3(0, -.6, 0), swell=4.0},
	{nome='Cânion em Brasa', plantas=['mesa', 'mesa2', 'mesa3', 'mina', 'mesa', 'mesa3', 'refinaria'], horizon='#8f2c1c', zenith='#0a0a24', ca='#ff6a2a', cb='#1f7f9c', dir=Vector3(.93, .12, -.3), kind=1, size=.5, a1='#ff7a2e', a2='#ffd27a',
		rail='#ff5a3c', wall='#ffb03a', grid='#c4553a', deck='#130709', ground='#c2502e', gbase='#10060a', pulse='#ffd05a', edge='#ff8a4a', body='#1a0a0c', wa='#ffb45e', wb='#ff7a2e', windows=0.0, taper=.55,
		arch='#33d6e8', tun='#33d6e8', key='#ffb067', dust='#ffb27a', drift=Vector3(5, 1.5, 2), swell=9.0},
	{nome='Selva de Aurora', plantas=['tronco', 'tronco2', 'cogumelo', 'tronco', 'tronco2'], plantas_longe=['tronco_l'], horizon='#07503f', zenith='#030a18', ca='#37ff9a', cb='#a04dff', dir=Vector3(.84, .3, .42), kind=2, size=.4, a1='#6a4dd8', a2='#a8ffe0',
		rail='#22f0a0', wall='#2fb4ff', grid='#1fa58a', deck='#03100f', ground='#138a70', gbase='#020c0c', pulse='#c86bff', edge='#35e0b0', body='#04100f', wa='#c8ff5a', wb='#5affc0', windows=0.0, taper=.12,
		arch='#ff5ad0', tun='#ff5ad0', key='#9dffd8', dust='#9dffcf', drift=Vector3(.8, 1.6, .5), swell=6.0},
	{nome='Abismo', horizon='#14307c', zenith='#020310', ca='#ff8a3d', cb='#5a3dff', dir=Vector3(.88, .34, -.32), kind=3, size=.62, a1='#ff9a3d', a2='#7a5cff',
		rail='#3fa8ff', wall='#a06cff', grid='#3f62d8', deck='#040818', ground='#2c50c8', gbase='#030612', pulse='#ffb067', edge='#5a8cff', body='#040816', wa='#ffd9a0', wb='#7ab8ff', windows=1.0, taper=.5,
		arch='#ffb04a', tun='#ffb04a', key='#ffc48a', dust='#a9c4ff', drift=Vector3(-1, 0, 1), swell=12.0},
	{nome='Tempestade', horizon='#5c1038', zenith='#08040f', ca='#ff2f55', cb='#8a4dff', dir=Vector3(.87, .22, .44), kind=4, size=.5, a1='#ff4a3a', a2='#ffb45e',
		rail='#ff3350', wall='#c56bff', grid='#8a3fb8', deck='#0d0412', ground='#8f2a7a', gbase='#0a0310', pulse='#7df0ff', edge='#e04a9a', body='#0c0412', wa='#ff8a5e', wb='#c08aff', windows=1.0, taper=.8,
		arch='#7df0ff', tun='#7df0ff', key='#ff8a9a', dust='#ffc0d8', drift=Vector3(-9, -16, 3), swell=8.0, bolt=1},
	# ---- mundo 1: Profundezas (sky 5 = água, gm 1 = leito com cáusticas). mus/amb = trilha e ambiência reaproveitadas dos lugares originais
	{nome='Recife', cons=['cupulas', 'torre_mar'], sky=5, v1=.55, gm=1, horizon='#0a5674', zenith='#0b6f8c', ca='#1fd6c8', cb='#9df4ff', dir=Vector3(.8, .62, -.35), kind=5, size=.8, a1='#8fe0d8', a2='#ffffff',
		rail='#ff7a5c', wall='#ffd36b', grid='#2fb8d8', deck='#04202e', ground='#5fe6e0', gbase='#073040', pulse='#ff6fb0', edge='#ff8fb8', body='#0d3346', wa='#ffd36b', wb='#ff7ab8', windows=0.0, taper=.5,
		arch='#ff5fa8', tun='#ff5fa8', key='#d8fff4', dust='#dffcff', drift=Vector3(1.5, 4, .8), swell=6.0, obj='coral', float='', dsz=2.6, bub=1, amp=.55, mus=2, amb=3},
	{nome='Águas-vivas', cons=['cupulas', 'torre_mar', 'torre_mar'], sky=5, v1=.45, gm=1, horizon='#3a1f86', zenith='#1b2c9c', ca='#ff5fd8', cb='#7a9cff', dir=Vector3(.86, .32, .4), kind=7, size=.62, a1='#ff6fdc', a2='#8fd8ff',
		rail='#ff5fd0', wall='#6fd8ff', grid='#7a5ce8', deck='#0b0726', ground='#8a6cff', gbase='#100a34', pulse='#7dffee', edge='#c07aff', body='#150c3a', wa='#ff9ae6', wb='#7df0ff', windows=0.0, taper=.3,
		arch='#7dffee', tun='#7dffee', key='#ffb8f0', dust='#e0c8ff', drift=Vector3(-1, 2.6, 1), swell=7.0, obj='kelp', float='jelly', dsz=2.0, bub=1, amp=.6, mus=2, amb=2},
	{nome='Ruínas Submersas', plantas=['zigurate', 'templo', 'quebrada', 'aqueduto', 'obelisco', 'quebrada'], plantas_longe=['quebrada', 'zigurate', 'obelisco'], sky=5, v1=.55, gm=1, horizon='#0a4a52', zenith='#0d6a6a', ca='#2fe0a8', cb='#8fffd8', dir=Vector3(.82, .5, -.4), kind=5, size=.75, a1='#7fc8b0', a2='#ffffff',
		rail='#ffc24a', wall='#3fe8c0', grid='#1fa08e', deck='#041a1c', ground='#3fd0a8', gbase='#06282a', pulse='#ffd36b', edge='#3fe0c0', body='#07282c', wa='#ffd98a', wb='#6fffd8', windows=1.0, taper=.86,
		arch='#ffc24a', tun='#8fffd8', key='#c8ffe8', dust='#cfffee', drift=Vector3(.6, 2.2, 0), swell=4.0, obj='', float='fish', dsz=2.0, bub=1, amp=.5, mus=0, amb=3},
	{nome='Fossa Vulcânica', plantas=['chamine', 'mesa3', 'chamine', 'sonda'], sky=5, v1=.16, gm=1, horizon='#3a1420', zenith='#0a0c24', ca='#ff5a2a', cb='#ff9a5a', dir=Vector3(.9, .1, .3), kind=5, size=.9, a1='#ff6a2a', a2='#ffc07a',
		rail='#ff5a2e', wall='#ff9a3c', grid='#a8402e', deck='#12060a', ground='#ff6a2a', gbase='#14060a', pulse='#ffd05a', edge='#ff7a3c', body='#1a090c', wa='#ffb45e', wb='#ff6a1e', windows=0.0, taper=.22,
		arch='#3fe0ff', tun='#3fe0ff', key='#ffa070', dust='#ffb48a', drift=Vector3(1, 7, 1), swell=13.0, obj='', float='', dsz=1.7, bub=0, amp=1.5, warn='#ffe14d', mus=1, amb=1},
	{nome='Olho do Leviatã', cons=['torre_mar', 'cupulas', 'torre_mar'], sky=5, v1=.10, gm=1, horizon='#06222e', zenith='#01060e', ca='#0f8f8a', cb='#1fe0b0', dir=Vector3(.9, .27, -.28), kind=6, size=.72, a1='#c8ff4a', a2='#0fa88a',
		rail='#b4ff3c', wall='#1fc8a8', grid='#14706c', deck='#010c10', ground='#1f9a88', gbase='#020c12', pulse='#c8ff4a', edge='#2fe0b0', body='#03141a', wa='#c8ff4a', wb='#1fe0c0', windows=0.0, taper=.15,
		arch='#c8ff4a', tun='#1fe0c0', key='#c8ff7a', dust='#9affd8', drift=Vector3(0, 1.2, 0), swell=11.0, obj='kelp', float='jelly', dsz=1.7, bub=0, amp=1.25, warn='#ff9a2e', mus=3, amb=3},
	# ---- mundo 2: Coroa de Gelo (sky 6 = noite polar, gm 2 = lençol rachado)
	{nome='Lago de Vidro', cons=['polar', 'cupulas', 'farol', 'radar'], sky=6, v1=.4, gm=2, horizon='#2c4a78', zenith='#0a1236', ca='#4fc8b0', cb='#5a7ad0', dir=Vector3(.86, .3, -.4), kind=2, size=.42, a1='#8fb0dc', a2='#cfe4ff',
		rail='#4adcff', wall='#d8f4ff', grid='#5fa8e0', deck='#0a1a30', ground='#7cc4e8', gbase='#0e2138', pulse='#ffffff', edge='#9fd8ff', body='#0f2340', wa='#ffffff', wb='#8fe0ff', windows=0.0, taper=.4,
		arch='#ff7ac0', tun='#ff7ac0', key='#e8f4ff', dust='#ffffff', drift=Vector3(1, -2, .5), swell=.6, obj='shard', float='', dsz=1.4, bub=0, amp=.8, mus=0, amb=1},
	{nome='Desfiladeiro Azul', cons=['radar', 'farol', 'polar'], sky=6, v1=.12, gm=2, horizon='#1b4488', zenith='#060e34', ca='#4fa8d8', cb='#2f5cc8', dir=Vector3(.92, .2, .28), kind=8, size=.6, a1='#c8b890', a2='#6fb0e8',
		rail='#2f8cff', wall='#8fe8ff', grid='#3f86e8', deck='#061230', ground='#4a94e0', gbase='#081a3e', pulse='#e8fbff', edge='#7fc8ff', body='#0a1f48', wa='#ffffff', wb='#5fd0ff', windows=0.0, taper=.72,
		arch='#ffb04a', tun='#8fe8ff', key='#fff0d8', dust='#eaf6ff', drift=Vector3(3, -3, 1), swell=3.0, obj='shard', float='', dsz=1.4, bub=0, amp=2.1, mus=1, amb=1},
	{nome='Nevasca', cons=['polar', 'radar', 'farol'], sky=6, v1=.05, gm=2, horizon='#46546c', zenith='#1a2234', ca='#5a6880', cb='#48587a', dir=Vector3(.88, .25, -.3), kind=5, size=.5, a1='#8a8478', a2='#ffffff',
		rail='#ff4a5e', wall='#ffb0a0', grid='#7088b0', deck='#141b2c', ground='#8ea4c4', gbase='#1c2638', pulse='#ffffff', edge='#b8cce8', body='#1a2436', wa='#ffd8a0', wb='#d8ecff', windows=0.0, taper=.5,
		arch='#ff4a5e', tun='#ffb0a0', key='#fff4e8', dust='#ffffff', drift=Vector3(-34, -13, 16), swell=2.0, obj='shard', float='', dsz=2.0, bub=0, amp=.9, dens=2.2, dam=2.4, mus=4, amb=4},
	{nome='Catedral de Cristal', cons=['catedral'], sky=6, v1=.45, gm=2, horizon='#2f2878', zenith='#0c0830', ca='#9a5fe0', cb='#4a7ad0', dir=Vector3(.86, .32, .36), kind=0, size=.48, a1='#6a78d0', a2='#e0a8e8',
		rail='#b47aff', wall='#ff9ae0', grid='#7a6ce8', deck='#0c0826', ground='#8a7ce0', gbase='#0f0b34', pulse='#ffd0ff', edge='#e0b0ff', body='#130e42', wa='#ffffff', wb='#ff9af0', windows=0.0, taper=.3,
		arch='#7df9ff', tun='#7df9ff', key='#ffd8ff', dust='#f0e0ff', drift=Vector3(.5, -1.6, .5), swell=1.5, obj='shard', big=1.9, float='gem', dsz=1.5, bub=0, amp=.8, mus=2, amb=2},
	{nome='Pico Boreal', cons=['radar', 'polar', 'cupulas'], sky=6, v1=.75, gm=2, horizon='#0b3644', zenith='#040a1e', ca='#2fd888', cb='#9a3fd8', dir=Vector3(.9, .4, .25), kind=2, size=.26, a1='#9fb4c8', a2='#9dffd8',
		rail='#3dffa8', wall='#c87aff', grid='#2f9c98', deck='#04141c', ground='#3fb8a0', gbase='#061a24', pulse='#c87aff', edge='#8fffd8', body='#07202c', wa='#ffffff', wb='#7dffd0', windows=0.0, taper=.45,
		arch='#c87aff', tun='#c87aff', key='#d8fff0', dust='#eafff8', drift=Vector3(-8, -5, 3), swell=2.5, obj='shard', float='', dsz=1.5, bub=0, amp=2.4, mus=3, amb=1},
	# ---- mundo 3: Órbita (sky 7 = esfera inteira; sem chão, sem montanha, sem pilares)
	{nome='Estação Zênite', cons=['roda', 'trelica', 'cargueiro', 'habitat', 'estaleiro', 'cargueiro'], sky=7, v1=.25, low=.20, vazio=1, horizon='#0c1a3a', zenith='#02040c', ca='#24509c', cb='#5a9cd8', dir=Vector3(.86, .3, -.42), kind=8, size=.5, a1='#fff4d8', a2='#9fd0ff',
		rail='#4ab4ff', wall='#ffffff', grid='#3f78c8', deck='#070c18', ground='#3f78c8', gbase='#04060c', pulse='#ffd36b', edge='#a8d4ff', body='#141c30', wa='#ffd98a', wb='#8fe0ff', windows=1.0, taper=1.0,
		arch='#ffc24a', tun='#ffc24a', key='#fff4e0', dust='#c8dcff', drift=Vector3(0, 0, 0), swell=0.0, obj='', float='', dsz=.8, bub=0, mus=0, amb=0},
	{nome='Cinturão de Ferro', cons=['mineradora', 'cargueiro', 'trelica'], sky=7, v1=.4, vazio=1, horizon='#2c1a14', zenith='#070406', ca='#8a4828', cb='#543444', dir=Vector3(.88, .26, .4), kind=0, size=.95, a1='#d88a4a', a2='#ffdca8',
		rail='#ff9a3c', wall='#ffe0b0', grid='#a8683a', deck='#120a08', ground='#a8683a', gbase='#0a0606', pulse='#7df0ff', edge='#ffb87a', body='#2a1a16', wa='#ffd98a', wb='#ff8a4a', windows=0.0, taper=1.0,
		arch='#5fe0ff', tun='#5fe0ff', key='#ffe0b8', dust='#ffd8b0', drift=Vector3(3, 0, 1), swell=0.0, obj='', float='rock', nf=1.7, dsz=1.4, bub=0, warn='#ffe14d', mus=1, amb=3},
	{nome='Anéis de Aurora', cons=['aneis', 'habitat', 'cargueiro'], sky=7, v1=.7, vazio=1, horizon='#0c3a3c', zenith='#03070e', ca='#1f9c74', cb='#9a3cb8', dir=Vector3(.84, .3, -.45), kind=0, size=1.15, a1='#2f9c8a', a2='#e8a8ff',
		rail='#e05aff', wall='#4affc8', grid='#8a4ad8', deck='#0a0616', ground='#8a4ad8', gbase='#060410', pulse='#4affc8', edge='#b0ffe0', body='#101a2c', wa='#ffffff', wb='#4affc8', windows=0.0, taper=1.0,
		arch='#4affc8', tun='#4affc8', key='#d0ffe8', dust='#d8ffee', drift=Vector3(0, 1, 0), swell=0.0, obj='', float='gem', dsz=1.1, bub=0, mus=2, amb=2},
	{nome='Pulsar', cons=['observatorio', 'trelica', 'cargueiro'], sky=7, v1=.45, vazio=1, horizon='#14206c', zenith='#03030f', ca='#2f44c0', cb='#8a2ab8', dir=Vector3(.9, .28, .3), kind=9, size=.95, a1='#9fd8ff', a2='#7a5cff',
		rail='#7a8cff', wall='#ff5fd8', grid='#4a50d8', deck='#06061a', ground='#4a50d8', gbase='#04040e', pulse='#ffffff', edge='#9fb0ff', body='#12143a', wa='#ffffff', wb='#ff7ae0', windows=1.0, taper=1.0,
		arch='#ff5fd8', tun='#7df9ff', key='#c8e0ff', dust='#c0c8ff', drift=Vector3(-4, 0, 4), swell=0.0, obj='', float='rock', dsz=1.0, bub=0, mus=4, amb=3},
	{nome='Fim do Tempo', cons=['estaleiro', 'aneis', 'cargueiro', 'roda', 'observatorio'], sky=7, v1=.35, vazio=1, horizon='#3a0c10', zenith='#040203', ca='#b03418', cb='#7a1030', dir=Vector3(.92, .3, -.2), kind=3, size=1.35, a1='#ffb45a', a2='#ff3a2a',
		rail='#ff3a2e', wall='#ffd08a', grid='#9c3428', deck='#100506', ground='#9c3428', gbase='#080304', pulse='#ffd08a', edge='#ffa06a', body='#20100e', wa='#ffd98a', wb='#ff5a3a', windows=1.0, taper=1.0,
		arch='#ffffff', tun='#ffd08a', key='#ffd0a0', dust='#ffc8a0', drift=Vector3(14, 0, -5), swell=0.0, obj='', float='', dsz=1.2, bub=0, warn='#ffe14d', mus=3, amb=3},
	# ---- mundo 4: Coração de Fogo (sky 9 = cinza e vulcões ao longe, gm 4 = crosta de lava). Peças em render/vulcao.gd (fogo)
	{nome='Rio de Lava', sky=9, v1=1.0, gm=4, dia=1, semserra=1, horizon='#7a2418', zenith='#12060e', ca='#4a1c1e', cb='#ff8a3a', dir=Vector3(.9, .20, -.34), kind=1, size=.42, a1='#ff7a3a', a2='#ffd27a',
		rail='#ffd23c', wall='#ff4a2a', grid='#c8502a', deck='#0e0708', ground='#ff5a1a', gbase='#1c0a08', pulse='#ffc83c', edge='#ff9a4a', body='#1c0e0e', wa='#ffe0a8', wb='#ff7a1c', windows=0.0, taper=.8,
		arch='#5fe8ff', tun='#5fe8ff', key='#ff9a5a', dust='#ffb050', drift=Vector3(1.5, 7, .5), swell=3.0, obj='fogo', float='', fogo={vulcao=.45, basalto=1.3, arco=.35, cascata=.3, brasa=.4}, dsz=1.2, bub=0, warn='#7df0ff', mus=5, amb=5},
	{nome='Vale do Enxofre', sky=9, v1=.55, gm=4, dia=1, semserra=1, horizon='#c8a83c', zenith='#2c6a6a', ca='#7a7a34', cb='#fff0a0', dir=Vector3(.82, .42, .38), kind=5, size=.8, a1='#fff2b0', a2='#d8ff8a',
		rail='#ff4f9a', wall='#8a4aff', grid='#a89a30', deck='#141206', ground='#d8ee4a', gbase='#4a4212', pulse='#7affe0', edge='#fff08a', body='#4a3c16', wa='#ffffff', wb='#7affd8', windows=0.0, taper=.8,
		arch='#ff4f9a', tun='#8a4aff', key='#fff0b0', dust='#f4ffc0', drift=Vector3(3, 5, 1), swell=3.0, obj='fogo', float='', fogo={geiser=1.5, basalto=.9, arco=.5, vulcao=.12}, dsz=1.4, bub=0, warn='#ff3d5f', mus=5, amb=5},
	{nome='Garganta de Obsidiana', sky=9, v1=.8, gm=4, semserra=1, horizon='#4a1450', zenith='#07030f', ca='#2c1040', cb='#e05aff', dir=Vector3(.88, .26, .42), kind=2, size=.5, a1='#ff9ae0', a2='#7a4ae0',
		rail='#ff5ad8', wall='#ff9a3c', grid='#7a3ab8', deck='#07040e', ground='#ff3a9a', gbase='#0c0614', pulse='#ffb03c', edge='#d88aff', body='#0c0716', wa='#ffd0f0', wb='#ff4a9a', windows=0.0, taper=.8,
		arch='#7affd0', tun='#ff9a3c', key='#e0a0ff', dust='#ff9ae0', drift=Vector3(-1, 4, 1), swell=3.0, obj='fogo', float='', fogo={presa=2.6, basalto=.4, cascata=.35, vulcao=.15}, dsz=1.0, bub=0, warn='#ffe14d', mus=5, amb=5},
	{nome='Cidade-Forja', sky=9, v1=.7, gm=4, dia=1, semserra=1, horizon='#26405c', zenith='#050a16', ca='#1a2c42', cb='#ff9a4a', dir=Vector3(.9, .26, -.3), kind=4, size=.42, a1='#ff8a3a', a2='#5a8ac8',
		rail='#4ad0ff', wall='#ff8a2a', grid='#3c6a9a', deck='#060b14', ground='#ff7a1c', gbase='#0c1420', pulse='#ffd890', edge='#8ab8e8', body='#0f1a28', wa='#ffd98a', wb='#ff8a24', windows=0.0, taper=.8,
		arch='#4ad0ff', tun='#ff8a2a', key='#a8c8f0', dust='#ffb060', drift=Vector3(1, 8, -1), swell=2.0, obj='fogo', float='', cons=['refinaria', 'mina', 'chamine'], fogo={alto_forno=1.0, cadinho=.8, cascata=.25}, dsz=1.1, bub=0, warn='#ff4d6d', mus=6, amb=6},
	{nome='Coração de Fogo', sky=9, v1=1.25, gm=4, dia=1, semserra=1, horizon='#a83410', zenith='#1c0406', ca='#5a1008', cb='#ffd060', dir=Vector3(.9, .36, .26), kind=4, size=.95, a1='#ffb03a', a2='#ff4a1c',
		rail='#ffffff', wall='#ffb43c', grid='#d8401c', deck='#0c0403', ground='#ff8a1c', gbase='#2a0a04', pulse='#fff0a0', edge='#ffd070', body='#200a06', wa='#ffe0a0', wb='#ffa02a', windows=0.0, taper=.8,
		arch='#6ae8ff', tun='#ffffff', key='#ffc070', dust='#ffe08a', drift=Vector3(.5, 11, -.5), swell=5.0, obj='fogo', float='', fogo={vulcao=.5, presa=.8, cascata=.6, arco=.5, brasa=1.4}, dsz=1.4, bub=0, warn='#7df0ff', mus=6, amb=6},
]
const MUNDOS := ['Fronteira Neon', 'Profundezas', 'Coroa de Gelo', 'Órbita', 'Coração de Fogo']
const MUNDO_COR := ['#ff3d7f', '#2fe0d0', '#a8e0ff', '#ffb45e', '#ff7a3c']
## mundo de uma pista pronta (campo world em Trk.PRESETS)
static func mundo(def: Dictionary) -> int: return int(def.get("world", 0))
static var cur := 0
static var t: Dictionary = T[0]

static func pick(def) -> int:
	for a in OS.get_cmdline_user_args():
		if a.begins_with("--tema="): return int(a.substr(7)) % T.size()
	if def == null: return 0
	for i in Trk.PRESETS.size():
		if def.name == Trk.PRESETS[i].name: return i % T.size()
	return absi(hash(",".join(PackedStringArray(def.pieces)))) % 5      # as pistas do jogador continuam nos cinco lugares originais

static func set_tema(i: int) -> void:
	cur = i; t = T[i]
	for k in ['rail', 'wall', 'arch', 'tun']: Rd.set_sty(k, t[k])
	Rd.set_sty('towerHi', t.edge); Rd.set_sty('tower', t.edge); Rd.set_sty('mount', t.edge); Rd.set_sty('pylon', '#' + Color.html(t.wall).darkened(.62).to_html(false)); Rd.set_sty('post', t.wall)
	Rd.set_sty('warn', t.get('warn', '#ffe14d' if i == 1 else '#ff9a2e'))

static func c(k: String) -> Color: return Color.html(t[k])
