# Patrulha Neon

Jogo de nave no estilo Space Invaders / River Raid, feito para jogar no projetor. Publicado em https://estevaolutz.github.io/patrulha-neon/ (aba Jogos) em 02/12/2026. Protótipo nasceu como artefato no app do Claude (https://claude.ai/artifact/4ZqKhWrrm4F27EhPoknC6X).

- Arquivo único: `index.html` (HTML + CSS + JS, sem bibliotecas; fonte Audiowide do Google Fonts).
- Visual (pedido do Estevão): fundo preto puro (o projetor não acende) e naves só com contornos brilhantes, centro vazio. `neon(cor, largura, build, alpha)` desenha cada traço em 3 passadas: halo largo translúcido, traço com shadowBlur e núcleo branco fino. Formas em `SH` (polígonos em coordenadas unitárias); explosões (`shatter`) soltam os próprios segmentos da forma. Brilho (`cfg.glow`) e espessura (`cfg.line`) ajustáveis no menu.
- Mundo com altura fixa `H=900` e largura conforme a tela (`W`), escala `S`.
- Inimigos (`spawn`): crab (formação tipo Invaders, `spawnFormation`; fila de cima lilás com 2 vidas), diver, zig, gunner, mine (onda 2: anel de 10 tiros ao chegar em `ty` ou ao morrer), split (onda 3: divide em 3), serpent (onda 4: `head` com `trail` + 8 `seg`), tank (onda 6: 3 escudos orbitando bloqueiam tiros, `tankBlock`), laser (onda 7: carrega e dispara raio vertical). Naves-mãe a cada 5 ondas (ver abaixo). Ondas em `makeWave` (fila de eventos com tempo; a onda em que um inimigo estreia traz um dele).
- Armas do jogador (`P.weapon`, `P.wt`): base, laser (contínuo, atravessa), missil (teleguiados), onda (arco que cresce e atravessa). Modificadores T (triplo) e R (rápido).
- Defesas: escudo (até 3 cargas), drones (bloqueiam tiros e atiram), refletor (devolve tiros), esquiva (Shift / B do controle / botão de toque; invulnerável), bomba (B ou X / X e Y do controle / toque duplo).
- Bônus em `POW` (letra, cor, nome, peso do sorteio); `collect(k)` aplica.
- Som: Web Audio, `sfx` + zumbido contínuo do laser (`setLaser`). Música synthwave gerada ao vivo (objeto `M`, `PROG` com modos menu 96 bpm / play 122 / boss 140, agendador com lookahead em `sched`/`playStep`: pad, arpejo com delay, baixo, bumbo, caixa, chimbal, melodia). Música (N) e efeitos (M) separados.
- Controles: teclado, gamepad (A atira, B/LB esquiva, X/Y bomba, Start pausa) e arrastar dedo/mouse (atira sozinho). Pausa sozinho ao perder o foco.
- localStorage: `pn_cfg` (ajustes) e `pn_hi` (recorde).
- Botão Voltar: `/lib/voltar.js` com `data-voltar="embaixo-direita"` (placar no canto de cima à esquerda, vidas à direita).
- Depois de qualquer mudança: commit e push no `main` (GitHub Pages).

## Sem internet e app do projetor (02/12/2026)

- Web: instalável (PWA) — `manifest.json`, `sw.js` (cache `patrulha-neon-vN`; subir o número quando mudar a lista de arquivos), ícones `icon-192.png`/`icon-512.png`/`apple-touch-icon.png`, fonte local `audiowide.woff2` (@fontsource, sem Google Fonts). Botão "Instalar app" aparece quando o navegador oferece.
- Android (projetor HY300, Android 11): `android/patrulha-neon/` — WebView em tela cheia com o jogo em `assets/` (`MainActivity.java`, Voltar do controle remoto chama `window.voltarApp()`, sair do app chama `window.pausarApp()`). Montado sem Gradle por `build.sh` (aapt2, javac, d8, zipalign, apksigner) no GitHub Actions (`.github/workflows/patrulha-neon-apk.yml`), que faz commit de `patrulha-neon/patrulha-neon.apk` e do registro `android/patrulha-neon/ultimo-build.log`. O APK usa a mesma página, sem o que está entre `<!--web-->` e `<!--/web-->`. Assinatura: segredos do repositório `APK_KEYSTORE_B64` (keystore em base64, alias `patrulha`) e `APK_KEYSTORE_PASS`; sem eles, o `build.sh` gera uma chave provisória a cada montagem (então uma versão nova só instala depois de desinstalar a anterior). Nunca pôr keystore nem senha no repositório (é público).
- Controle remoto: setas navegam nos menus e movem a nave; OK (Enter) atira e confirma; Voltar pausa / volta ao menu / fecha.

## Naves-mãe (02/12/2026, pedido: "não podem ser todas iguais, cada vez mais difíceis")

- `BOSSES`: 4 modelos em rodízio — Cruzador (vermelho; leque, rajada, mergulho), Colmeia (âmbar, hexágono girando; espiral, enxame de zigues, anel), Fortaleza (índigo, escudos orbitais `orbN` que bloqueiam tiros, segue o jogador; raios verticais, leque, parede com uma brecha), Arraia (verde-ácido, oito no céu; investida contra o jogador, orbes teleguiados, parede, minas).
- `bossInfo(onda)`: k = número da nave-mãe, kind = (k−1) % 4, tier = volta do rodízio. Vida ×(1 + 0,4·(k−1)); `e.h` = 1 + 0,12·(k−1) acelera ataques e tiros; cada tier soma um ataque de outro modelo (`ALLPATS`) e mais projéteis por ataque. Abaixo de 50% de vida entra em FÚRIA (ataque extra `furia`, intervalos ×0,72, mais rápida).
- Ataques em `bossPat`, movimento e fúria em `updateBoss`. Faixa com o nome (e II, III… a partir da 2ª volta); a música da nave-mãe muda de tom (`M.tr`) e acelera (`M.bossBpm`) a cada uma.

## Setor 3D em primeira pessoa (02/12/2026)

- Depois de cada 3ª nave-mãe (ondas 15, 30, 45…): `portal` (2D, `updatePortal`/`drawPortal2d`) suga a nave e abre o setor 3D (`start3d`). Volta pelo portal de saída depois do Guardião (`end3d` → onda seguinte).
- Tudo em `V3`: câmera (`cam`, o jogador se desloca em x/y; mira fixa no centro), projeção em perspectiva no mesmo canvas 2D (`proj`, `seg3` com corte no plano próximo), modelos em arame `M3` (fighter, octa, tetra, cube, ring), chão de grade synthwave e estrelas em fluxo, cabine (painel, colunas, radar) desenhada por cima.
- Fases: `tunel` (hiperespaço) → `luta` (`goal` inimigos: caça, drone, kamikaze, bloco — `E3`) → `chefe` (Guardião: anel com núcleo; só o núcleo leva dano, o anel bloqueia; anel de orbes, rajada, caças, kamikazes, espiral na fúria) → `saida`. Ganha vida extra ao vencer o Guardião.
- Tiros: dois canhões que convergem na mira (`bolts`); orbes inimigos (`orbs`) vêm na direção da câmera, dá para desviar deslocando a nave ou derrubá-los a tiro. Bomba e esquiva funcionam igual; escudo/tiro triplo/rápido valem; armas especiais e drones não aparecem no 3D.
