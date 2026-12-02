# Fortinhos

Duelo de catapultas, inspirado de longe no Worms, publicado em https://estevaolutz.github.io/fortinhos/ (aba Jogos). Protótipo nasceu como artefato no app do Claude (https://claude.ai/artifact/6M8hTYSBZ5jsAH8KAp4vhs) em 02/12/2026.

- Arquivos: `index.html` (HTML + CSS + JS num arquivo só) e `planck.min.js` (Planck.js 1.5.0, física Box2D, copiado do npm — sem CDN).
- Fluxo (`S.phase`): `menu` → `build` (cada jogador empilha N caixas na faixa plana perto do meio, `BOXZ`; catapulta no fundo, `CATZ`) → `handoff` (2 jogadores) → `battle` (turnos) → `ending` → `win`. Contra o robô, ele monta a barreira no começo (`preset(1)`).
- Física: caixas de papelão leves (`BOX_D`), pedra (`BALL_D`), catapultas são corpos estáticos que inclinam com o terreno (`catPose`). A pedra atravessa caixas nos primeiros `GRACE` s (sai do balde mesmo com caixa caída em cima) e só some ao tocar o chão, ao parar ou sair da tela.
- Catapulta: mira de estilingue (puxar para trás), ângulo sempre em arco (`ANG`: 20–75°), o braço gira de `cockAng` até `stopAng` e solta a pedra pela tangente (`relAngle`).
- Terreno: mapa de alturas `S.ter` (passo `TDX`), corpo `Chain` reconstruído a cada cratera (`carve`, raio `CR`). Relevo 100% sorteado por partida em `genTerrain` (1–4 elementos: morro, mesa, rampa, pico, vale; cada lado com altura `S.baseH` e ondulação próprias) — nunca simétrico, nunca repetido.
- Câmera (`camTarget`/`camUpdate`): zoom `VIEW_W×VIEW_H` células, segue a pedra; 🔭 / tecla V mostra o campo inteiro.
- Cenários em `THEMES` (Campo, Deserto, Neve, Pôr do sol) com camadas de fundo, estratos, decorações.
- Sons sintetizados (Web Audio, objeto `sfx`): caixa de papelão com pan estéreo (`sfx.box`, disparado no post-solve com intervalo por caixa).
- Trilha sonora (`music`, 02/12/2026): sintetizada com lookahead (setInterval 25 ms, 150 ms à frente), Dó–Lá m–Fá–Sol, camadas marimba/baixo/bumbo/caixa/chimbal/melodia/tensão misturadas por fase em `MIX` (`moodNow`: menu, build 96 bpm, battle 112, flight = pedra no ar, ending = só a fanfarra). Melodia pentatônica nova por partida (`makePhrase`). Botão 🎵 / tecla M liga e desliga só a música (localStorage `fortinhos-musica`); 🔊 desliga tudo.
- Robô: `cpuPlan` simula centenas de tiros (inclui vento e terreno) e escolhe o melhor, com erro conforme a dificuldade.
- Botão Voltar: `/lib/voltar.js` com `data-voltar="embaixo"` (o canto de cima à esquerda é o placar).
- Depois de qualquer mudança: commit e push no `main` (GitHub Pages).
