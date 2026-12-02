# Cataploft! (antes "Fortinhos")

Duelo de catapultas, inspirado de longe no Worms, publicado em https://estevaolutz.github.io/cataploft/ (aba Jogos). Chamava-se "Fortinhos" até 02/12/2026; a pasta `fortinhos/` ficou só com um redirecionamento para cá. As chaves de localStorage continuam `fortinhos*` (mesmo site), para não perder placar, desafios e personalização. Protótipo nasceu como artefato no app do Claude (https://claude.ai/artifact/6M8hTYSBZ5jsAH8KAp4vhs) em 02/12/2026.

- Arquivos: `index.html` (HTML + CSS + JS num arquivo só) e `planck.min.js` (Planck.js 1.5.0, física Box2D, copiado do npm — sem CDN).
- Fluxo (`S.phase`): `menu` → `build` (cada jogador empilha N caixas na faixa plana perto do meio, `BOXZ`; catapulta no fundo, `CATZ`) → `handoff` (2 jogadores) → `battle` (turnos) → `ending` → `win`. Contra o robô, ele monta a barreira no começo (`preset(1)`).
- Física: caixas de papelão leves (`BOX_D`), pedra (`BALL_D`), catapultas são corpos estáticos que inclinam com o terreno (`catPose`). A pedra atravessa caixas nos primeiros `GRACE` s (sai do balde mesmo com caixa caída em cima) e só some ao tocar o chão, ao parar ou sair da tela.
- Catapulta: mira de estilingue (puxar para trás), ângulo sempre em arco (`ANG`: 20–75°), o braço gira de `cockAng` até `stopAng` e solta a pedra pela tangente (`relAngle`).
- Terreno: mapa de alturas `S.ter` (passo `TDX`), corpo `Chain` reconstruído a cada cratera (`carve`, raio `CR`). Relevo 100% sorteado por partida em `genTerrain` (1–4 elementos: morro, mesa, rampa, pico, vale; cada lado com altura `S.baseH` e ondulação próprias) — nunca simétrico, nunca repetido.
- Câmera (`camTarget`/`camUpdate`): zoom `VIEW_W×VIEW_H` células (52×27 desde 02/12/2026, mais aberto), segue a pedra; 🔭 / tecla V mostra o campo inteiro.
- Cenários em `THEMES` (Campo, Deserto, Neve, Pôr do sol) com camadas de fundo, estratos, decorações.
- Sons sintetizados (Web Audio, objeto `sfx`): caixa de papelão com pan estéreo (`sfx.box`, disparado em `boxSound` no begin-contact só quando a velocidade de aproximação passa de `BOX_SND_MIN` — caixa tremendo ou assentando não faz barulho; intervalo por caixa e no máximo 5 batidas a cada 50 ms).
- Trilha sonora (`music`, 02/12/2026): sintetizada com lookahead (setInterval 25 ms, 150 ms à frente), Dó–Lá m–Fá–Sol, camadas marimba/baixo/bumbo/caixa/chimbal/melodia/tensão misturadas por fase em `MIX` (`moodNow`: menu, build 96 bpm, battle 112, flight = pedra no ar, ending = só a fanfarra). Melodia pentatônica nova por partida (`makePhrase`). Botão 🎵 / tecla M liga e desliga só a música (localStorage `fortinhos-musica`); 🔊 desliga tudo.
- Versão 2 (02/12/2026, "deixar mais emocionante"):
  - Munições (`AMMO`): pedra ∞, bomba (cratera 2,8 + empurrão radial + dano por distância), boliche (pesada, rola, "Strike!" com 4+ caixas), tripla (3 pedrinhas ±5°), balão d'água (empurra, não cava). Vários projéteis ao mesmo tempo em `S.projs`; colisões chegam por `pr.ev` (begin-contact). Seletor na barra de baixo / teclas 1–5.
  - Vidas: `MAXHP` 3; `damage()` (direto 1, raspão/estouro/caixa caindo/água ½; cooldown curto). Corações no placar e sobre a catapulta.
  - Presentes de paraquedas (`S.gifts`, 35% por turno a partir do 3º): acertar dá +1 munição especial ou +2 caixas.
  - Conserto: +1 caixa por turno no estoque (`P.stock`, máx. 6), botão 📦 / tecla B (uma caixa por toque; o modo desliga sozinho depois de pôr); o robô também usa (`cpuRepair`, só com 2+ no estoque, metade das vezes, caixa apoiada no chão à frente da catapulta). Toda caixa posta mostra "+📦" ("🤖 +📦" no robô).
  - Emoção: câmera lenta (`updateSlow`, pedra chegando perto do alvo e tiro fatal), textos flutuantes (`addText`: Quase!, Na mosca!, Fogo amigo!, BUM!, Splash!, Strike!), expressões (medo, feliz, dor, surpresa, piscar) e replay do tiro decisivo (`S.rec` grava corpos/projéteis/catapultas e o terreno a cada cratera; `startReplay`).
  - Cronômetro opcional (`S.timer` 20/30 s; atira sozinho no zero) e morte súbita (`S.sudden`, a partir do turno `SD_TURN` a água sobe 0,75 por turno; caixas boiam; submerso perde ½).
  - Torneio melhor de 3/5 (`S.series`, `S.sw`).
  - Desafios (`LEVELS`, 12 fases com relevo semeado `rngOf(seed)`, estruturas com caixas e pranchas `tabua`, alvo com 1–2 vidas, munição limitada, estrelas pelo `par`; progresso em localStorage `fortinhos-desafios`).
  - Personalização (`S.look`): 8 cores (`PAL`), 6 carinhas, 6 chapéus; prévia no menu (`drawCat` desenha em qualquer contexto).
- Robô: `cpuPlan` simula centenas de tiros (inclui vento e terreno) e escolhe o melhor, com erro conforme a dificuldade.
- Tela cheia (02/12/2026): botão ⛶ / tecla F (`toggleFull`, Fullscreen API com prefixo webkit para o iPad). No iPhone a API não existe: o botão explica Compartilhar → Adicionar à Tela de Início; `manifest.json` (display fullscreen, paisagem) + metas apple-mobile-web-app fazem o jogo abrir sem as barras; ícones `icon-192.png`/`icon-512.png` desenhados com `drawCat`. Instalado (standalone), o botão some.
- Botão Voltar: `/lib/voltar.js` com `data-voltar="embaixo"` (o canto de cima à esquerda é o placar).
- Depois de qualquer mudança: commit e push no `main` (GitHub Pages).
