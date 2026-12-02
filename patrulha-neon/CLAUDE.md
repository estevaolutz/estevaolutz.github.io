# Patrulha Neon

Jogo de nave no estilo Space Invaders / River Raid, feito para jogar no projetor. Publicado em https://estevaolutz.github.io/patrulha-neon/ (aba Jogos) em 02/12/2026. Protótipo nasceu como artefato no app do Claude (https://claude.ai/artifact/4ZqKhWrrm4F27EhPoknC6X).

- Arquivo único: `index.html` (HTML + CSS + JS, sem bibliotecas; fonte Audiowide do Google Fonts).
- Visual (pedido do Estevão): fundo preto puro (o projetor não acende) e naves só com contornos brilhantes, centro vazio. `neon(cor, largura, build, alpha)` desenha cada traço em 3 passadas: halo largo translúcido, traço com shadowBlur e núcleo branco fino. Formas em `SH` (polígonos em coordenadas unitárias); explosões (`shatter`) soltam os próprios segmentos da forma. Brilho (`cfg.glow`) e espessura (`cfg.line`) ajustáveis no menu.
- Mundo com altura fixa `H=900` e largura conforme a tela (`W`), escala `S`.
- Inimigos (`spawn`): crab (formação tipo Invaders, `spawnFormation`; fila de cima lilás com 2 vidas), diver, zig, gunner, mine (onda 2: anel de 10 tiros ao chegar em `ty` ou ao morrer), split (onda 3: divide em 3), serpent (onda 4: `head` com `trail` + 8 `seg`), tank (onda 6: 3 escudos orbitando bloqueiam tiros, `tankBlock`), laser (onda 7: carrega e dispara raio vertical). Nave-mãe (`spawnBoss`) a cada 5 ondas; a partir da 10 também solta minas. Ondas em `makeWave` (fila de eventos com tempo; a onda em que um inimigo estreia traz um dele).
- Armas do jogador (`P.weapon`, `P.wt`): base, laser (contínuo, atravessa), missil (teleguiados), onda (arco que cresce e atravessa). Modificadores T (triplo) e R (rápido).
- Defesas: escudo (até 3 cargas), drones (bloqueiam tiros e atiram), refletor (devolve tiros), esquiva (Shift / B do controle / botão de toque; invulnerável), bomba (B ou X / X e Y do controle / toque duplo).
- Bônus em `POW` (letra, cor, nome, peso do sorteio); `collect(k)` aplica.
- Som: Web Audio, `sfx` + zumbido contínuo do laser (`setLaser`). Música synthwave gerada ao vivo (objeto `M`, `PROG` com modos menu 96 bpm / play 122 / boss 140, agendador com lookahead em `sched`/`playStep`: pad, arpejo com delay, baixo, bumbo, caixa, chimbal, melodia). Música (N) e efeitos (M) separados.
- Controles: teclado, gamepad (A atira, B/LB esquiva, X/Y bomba, Start pausa) e arrastar dedo/mouse (atira sozinho). Pausa sozinho ao perder o foco.
- localStorage: `pn_cfg` (ajustes) e `pn_hi` (recorde).
- Botão Voltar: `/lib/voltar.js` com `data-voltar="embaixo-direita"` (placar no canto de cima à esquerda, vidas à direita).
- Depois de qualquer mudança: commit e push no `main` (GitHub Pages).
