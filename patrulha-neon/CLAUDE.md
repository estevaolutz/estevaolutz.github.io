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
- Controles: teclado, joystick (configurável, ver abaixo) e arrastar dedo/mouse (atira sozinho, só o J1). Pausa sozinho ao perder o foco. Botão de pausa redondo na tela (`#pb`, canto de cima à direita, abaixo das vidas; só aparece jogando).
- localStorage: `pn_cfg` (ajustes), `pn_hi` (recorde), `pn_rank` (placar, 10 melhores) e `pn_names` (últimos nomes digitados).
- Botão Voltar: `/lib/voltar.js` com `data-voltar="embaixo-direita"` (placar no canto de cima à esquerda, vidas à direita). Some durante o jogo (`body.playing #voltar-inicio`) para não cobrir o botão Bomba de toque; aparece nos menus e na pausa (04/12/2026).
- Depois de qualquer mudança: commit e push no `main` (GitHub Pages).

## Sem internet e app do projetor (02/12/2026)

- Web: instalável (PWA) — `manifest.json` (`orientation: any`: no celular gira para vertical ou horizontal; só o APK do projetor fica travado em paisagem — 04/12/2026), `sw.js` (cache `patrulha-neon-vN`; subir o número quando mudar a lista de arquivos), ícones `icon-192.png`/`icon-512.png`/`apple-touch-icon.png`, fonte local `audiowide.woff2` (@fontsource, sem Google Fonts). Botão "Instalar app" aparece quando o navegador oferece.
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

## Joystick configurável (02/12/2026)

- Tela "Controle" (menu e pausa): mostra o joystick ao vivo (botões e eixos numerados a partir de 1), cada ação (`ACOES`: atirar, esquiva esquerda, esquiva direita, bomba, pausa, cima, baixo, esquerda, direita) tem uma lista de ligações — `bN` (botão) ou `aN+`/`aN-` (eixo além de 0,5). "Trocar" e "+ Outro" aprendem o próximo botão/eixo apertado (`learn`, compara com o estado na hora do clique; tira a ligação de outra ação se já estava lá); "Limpar"; alavanca analógica com eixos escolhidos, inverter e zona morta. Salvo em localStorage `pn_pad`; `PAD_PADRAO` = layout padrão (A, RT, RB atiram etc.).
- Funções: `act(g,ação)`, `actEdge(g,ação,chave)`, `padMove(g)`. A mesma configuração vale para os dois joysticks.

## 2 jogadores (02/12/2026)

- `newGame(2)`: `PL` = lista de jogadores (`newPlayer`), `P` aponta para o jogador da vez (o código do jogador roda num laço com `P=pl`). Vidas e pontos da equipe (+2 vidas no modo 2), bombas, escudo, armas e bônus de cada um. Cores `PCOL` (J1 ciano, J2 rosa), número embaixo da nave, barras do J2 no canto direito.
- Inimigos miram no jogador mais perto (`nearestPl`); raios e colisões testam os dois (`hurtWhere`).
- Entrada: `inputFor(i)` = teclado (`KEYSET`: J1 WASD/Espaço/Shift esq./Q·B; J2 setas/Enter/Shift dir./ponto; com 1 jogador vale tudo, `KEY1`) + joystick nº i (`getPads()`); `want[i]` guarda esquiva/bomba. No menu, apertar no joystick 2 começa o modo 2 jogadores.
- Setor 3D: J1 pilota (câmera), J2 é o artilheiro com mira própria rosa (`V3.aim2`) e tiros que vão até o ponto sob a mira; bomba do J2 também vale.

## Ajustes de tela (02/12/2026)

- HUD: "ONDA n" fica embaixo do recorde, no canto esquerdo (antes no alto, no centro, cruzava com a formação). No 3D, "SETOR 3D" também à esquerda.
- Faixas grandes (nome da nave-mãe, SETOR 3D, GUARDIÃO) encolhem para caber na largura (`fitSize`).
- Barra de vida da nave-mãe: em tela estreita (W < 900) ocupa a largura toda abaixo do placar; nome embaixo, à direita. Naves-mãe encolhem em tela estreita (`sc` em `spawnBoss`).
- Cruzador redesenhado (`SH.boss`): casco com asas, ponte de comando, núcleo, placas, 3 motores com chamas, pods e canhões (as rajadas saem dos canos, ±0,73·r), luzes de navegação piscando nas pontas das asas.

## Controle do 3D pelo toque (02/12/2026, "muito limitado, não consigo direcionar")

- Toque/mouse no 3D = joystick virtual: onde o dedo encosta vira o centro (`ptr.ox/oy`), arrastar dá direção e intensidade (raio `STICK_R`; o centro acompanha se o dedo passar do raio); atira sozinho enquanto toca. Anel e bolinha desenhados na tela.
- Área de movimento da câmera maior (`CAMX` = ±950, y −400…320) e velocidade maior (880/620); inimigos nascem perto de onde a nave está e dentro da largura da tela.
- Mira assistida (`lockTarget`): o inimigo cuja imagem está perto da mira fica marcado com um círculo vermelho girando e os tiros do J1 vão direto nele.

## Zonas, setores 3D e música por fase (02/12/2026)

Ciclo: zona 2D (15 ondas, 3 naves-mãe) → portal → setor 3D → volta por outro portal para a próxima zona 2D → …

- Zonas 2D (`ZONES`, `zoneOf(onda)` = (onda−1)/15; cenário em `initZone`/`drawZoneBg`, inimigos por zona em `ZPOOL` (tipo, onda local de estreia, peso); depois da 4ª zona repetem mais difíceis, misturando inimigos):
  1. Órbita — estrelas; inimigos originais.
  2. Cinturão de Asteroides — rochas ao fundo; `rocha` (se parte em 2 → 2), `cometa` (rastro, quica nas bordas), `orbitador` (gira em volta de um ponto atirando e depois investe).
  3. Nebulosa — faixas de nuvem e relâmpagos; `fantasma` (some e fica intangível, reaparece em outro lugar), `medusa` (tentáculos, solta esporos teleguiados), `espelho` (fechado reflete os tiros de volta, só leva dano aberto).
  4. Cânion (homenagem ao River Raid) — margens que rolam (`cany`, `canyonAt(y)`); encostar machuca; `helice` (helicóptero), `barco`, `ponte` (atravessa o rio de margem a margem: tem que ser destruída).
- Naves-mãe: 6 modelos (`BOSSES`), 3 por zona — Cruzador, Colmeia, Fortaleza | Arraia, Mineradora (arremessa rochas, investida), Hidra (3 cabeças: três raios, solta serpentes). `bossInfo`: kind = (k−1)%6, tier = (k−1)/6.
- Setores 3D (`V3.sector` = (ciclo−1)%3, `SETORES`): Hiperespaço (sol synthwave + chão de grade), Túnel de Luz (anéis; área de voo menor, `bounds3d`), Campo de Destroços (planeta ao fundo, rochas `rocha3` que vêm na direção da nave). Meta de inimigos maior (30 + 8 por ciclo), esquadrilhas em V a cada 10.
- Chefes especiais 3D (`CHEFES3D`, `spawnBoss3d`/`updateBoss3d`): Guardião (anel, só o núcleo leva dano), Leviatã (serpente de 12+ gomos que seguem a cabeça e protegem; cada gomo derrubável), Olho (satélites em órbita formam um escudo; só depois de destruí-los o olho leva dano). Partes = `parts3d()`; dano unificado em `damage3d`; tiro contra o chefe em `boltBoss`.
- Bônus no 3D (`V3.pows`): caem de inimigos e chegam em cápsulas; pega atirando nelas ou passando por dentro (`collect3d`). Armas no 3D: laser (feixe contínuo no alvo travado), mísseis teleguiados, onda (anel que avança e cresce), drones (atiram mísseis), refletor (orbes que chegam são destruídos), escudo, triplo, rápido, bomba, vida.
- Música (`TH`, `themeFor`, `musicMode`): tema por zona (z0 synthwave Lá menor 122, z1 Mi frígio pesado 108, z2 nebulosa lídia 100, z3 Ré dórico galope 138), por setor 3D (s0 trance Fá♯ menor 128, s1 breakbeat Dó menor 140 com baixo "reese", s2 industrial Si♭ menor 116), nave-mãe 2D (`boss`, muda tom/andamento) e chefe 3D (`boss3d` = tema do setor +12 bpm). Padrões de bateria/baixo/arpejo por tema em `playStep`.

## Ajustes (03/12/2026)
- Vidas no HUD: um ícone de nave + "×N" no canto de cima à direita (antes uma fileira de ícones que invadia o placar).
- Onda no 3D: faixa horizontal (arco largo que se abre para os lados e avança), não mais anel; acerta quem está na altura dela (±70 + tamanho); com tiro triplo saem três faixas em alturas diferentes.

## Sons (03/12/2026)
- Efeitos refeitos em camadas (`sfx`, `boom`): cada voz sai por `outV(x, reverb, volume)` — panorâmico estéreo pela posição x na tela + envio para um reverb curto (convolver com resposta gerada) — e passa pelo compressor geral. `okT` limita repetições (tiro 45 ms, impacto 35 ms…) para não embolar.
- Explosão: grave senoidal que cai (95→32 Hz), golpe triangular, corpo de ruído em passa-baixas com distorção (waveshaper tanh) e estilhaços (grãos de ruído agudo espalhados); tamanho controla duração, brilho e reverb. Tiro: quadrada + triangular com queda rápida de afinação e clique de ruído, afinação levemente aleatória. Impacto: três parciais inarmônicas (metálico) + clique. Escudo/bloqueio: ruído em passa-faixa ressonante + sinos. Míssil: varredura de ruído; Onda: FM; Morte: explosão grande + glitch; Bomba: explosão + queda grave longa.
- Níveis medidos (render offline): tiros ≈ −19 dBFS de pico, impactos ≈ −17, explosões −7 a −5, bomba −1,4; sem clipe.

## Música em 16 compassos (03/12/2026)
- Cada tema (`TH`) tem 16 acordes (`prog('Am F C G …')`, tríades vozeadas por `voice`), escala (`scale`) e tônica (`tonic`). Forma A (1–4), A' (5–8, repete o começo do A com final diferente), B (9–12, outra harmonia, notas longas), C (13–16, descida até a cadência).
- Melodia composta na carga (`buildMelody`, semente fixa pelo nome do tema, então é sempre a mesma): ritmos por parte, notas do acorde nos tempos fortes e graus da escala nos fracos, termina na tônica. Na 1ª volta a melodia entra no compasso 5; depois toca a forma inteira (chefes: sempre).
- Arranjo por parte: pad mais aberto na B, chimbal dobrado na B, arpejo uma oitava acima na C, prato no começo da B e de cada volta, virada de caixa no compasso 16.
- 03/12/2026: impactos mais graves e pesados — `sfx.hit(x, peso)` com peso = tamanho do alvo (2D: r/28; 3D: s/40, nave-mãe ≈ 5): baque senoidal 180→42 Hz + triangular 75→36 Hz, corpo de ruído abafado (passa-baixas cai com o peso) e chapa metálica grave (f0 ≈ 380/√peso); alvos grandes repetem no máximo a cada 70 ms. Barreiras (escudos orbitais, anel do Guardião, escudo do Olho) = `sfx.block`: baque 95→38 Hz + ressonância de chapa grossa em ~180 Hz com cauda longa. Medido: >90% da energia abaixo de 250 Hz; picos −15 (nave leve) a −7 dBFS (nave-mãe). Reverb do efeitos escurecido (resposta mais filtrada + passa-baixas 3,8 kHz).
- 03/12/2026: bônus não se sobrepõem — `separar(lista, distância)` empurra os pares próximos a cada quadro (2D: 70 px, e ficam dentro do cânion; 3D: 240 unidades entre cápsulas com |Δz| < 300); os letreiros (nome do bônus, pontos) também se afastam na vertical.
- 03/12/2026: esquiva sem limite e só no joystick (ação "dash" do `pad`; tirada do teclado — `dash:[]` em `KEY1`/`KEYSET` — e do botão de toque); recarga = só a duração da esquiva (`dcool` 0,23–0,26 s). Texto "ESQUIVA" removido do HUD. Bombas no HUD como as vidas: ícone de bomba + "×N" (`bombHud`; 2D embaixo, J1 à esquerda e J2 à direita na cor do jogador; 3D no painel da cabine).
- 03/12/2026: mísseis teleguiados não miram rochas (2D `rocha`, 3D `rocha3`) nem fantasmas invisíveis; procuram naves. Se uma rocha estiver no caminho, ainda colide.
- 04/12/2026: botão "Tela cheia" também no menu de pausa (`#fs2`); os dois botões viram "Sair da tela cheia" quando ela está ativa (`syncFs` no `fullscreenchange`).

## Modo fácil: vidas, poderes, continues e placar (07/12/2026)
- 2 jogadores no fácil (`SPLIT()`): vidas não são mais um monte só — cada uma tem `p.lv` = 5 (`VIDAS_F`); `lives` = soma (`sumLives`). Ao morrer gasta a própria; se acabou, `settle(p)` pega uma da outra (só se ela tiver ≥ 2, para não deixá-la sem nave) e mostra "J1 pegou uma vida da J2"; senão a jogadora fica de fora (`p.gone = OUT`) até ganhar vida (`addLife` dá +1 para cada e traz de volta quem estava fora) ou continuar. No 3D a nave é das duas (gasta da J1, depois da J2); `end3d` reaplica `settle`. HUD: duas naves com ×N na cor de cada uma (`livesHud`).
- Poderes compartilhados no fácil com 2 jogadores: `collect(k)` aplica `collect1` às duas (2D) e `collect3d` idem; letreiro "(as duas)". Vida extra = +1 para cada.
- Continues: `conts` = 3 no fácil (1 ou 2 jogadores). `gameOver` → tela `#cont` ("Continuar?", `showCont`/`doContinue`): volta na mesma onda, mesmo ponto, 5 vidas cada, bombas repostas. "Encerrar o jogo" ou Voltar do controle → `finalOver`. Joystick: atirar/start continua (ignora os primeiros 0,9 s, `stT`).
- Placar (`rank`): no fim, se entrar nos 10 melhores, entra na hora com o último nome usado e mostra campos de nome (J1/J2 no modo 2); digitar atualiza o registro. Guarda pontos, onda, modo (1/2 jog., fácil, continues usados) e data. Menu → "Recordes": tabela + "Melhor de cada um" (cada nome com sua melhor marca; no modo 2 a marca vale para as duas). Digitando num campo de texto as teclas do jogo não funcionam (Enter passa para o próximo campo).

## Esquiva para os dois lados e ícone (07/12/2026)
- Esquiva virou duas ações do joystick, cada uma com seu botão: `dashL` (esquiva ◀ esquerda; padrão LB e LT = `b4`,`b6`) e `dashR` (esquiva ▶ direita; padrão RB e B = `b5`,`b1`). RB saiu de Atirar (agora A e RT). `want[i].dash` = −1/0/+1 dá a direção (2D: `P.dvx`; 3D: `c.vx`), não depende mais da alavanca. Configuração antiga salva com `dash` é convertida na carga para o padrão novo (tira os botões repetidos das outras ações).
- Ícones refeitos por `android/patrulha-neon/gerar_icones.py` (web 512/192/apple 180 e Android 96/192): nave + chama inteiras dentro da zona segura dos ícones maskable (antes a ponta da chama encostava na borda e sumia no recorte). Cache do `sw.js` subiu para v3.

## Sons refeitos: explosões, tiros, jatos e lasers (07/12/2026)
- Ruídos em laço: branco (`getNoise`), marrom para roncos (`getBrown`), branco estéreo para a largura das explosões (`getStereo`). `noiseV(..., buf)` aceita o buffer. `distV(dst, vol)` = saturação dura (`hardC`) que gera harmônicos do grave, para o peso aparecer no alto-falante pequeno do projetor.
- Explosão (`boom` → `boomAt(z,x,t,full)`): estalo saturado, soco grave 130→58→30 Hz (também passa pela saturação), corpo de ruído estéreo com passa-baixas que fecha e distorção, "fogo" em passa-faixa, ronco marrom longo, estilhaços espalhados no estéreo e cada vez mais raros; z ≥ 1,5 solta 1–2 explosões secundárias (`full=false`) logo depois. Volume 0,6/(1+0,45·z).
- Tiro do jogador: zap FM (serra com moduladora 1,5×, índice caindo) + filtro ressonante que fecha + triangular + soco 190→62 Hz + clique. Tiro inimigo: duas serras desafinadas num passa-baixas ressonante (Q 7) que fecha 3200→380 Hz + grave.
- Jatos: um motor contínuo por jogador (`engineInit`/`setEngine(i, ligado, velocidade 0–1, impulso 0–1, x)`): ronco marrom, sopro em passa-faixa que abre com a velocidade, serra grave com tremulação; esquiva e túnel do 3D dão impulso. 2D: velocidade = |v|/700 e panorâmico pela posição; 3D: J1 pela câmera. `enginesOff()` fora do estado `play`. Esquiva `sfx.dash(dir)`: rajada que abre e fecha, panorâmico indo para o lado da esquiva. Míssil: ignição saturada + jato que sobe + chiado + ronco.
- Laser do jogador (`laserInit`, `LZ`): 2 serras desafinadas + quadrada + sub 55 Hz, passa-faixa com LFO 5,5 Hz, zumbido pulsante a 37 Hz, chiado; `setLaser` liga com ignição (afinação sobe de 55% ao normal) e desliga com queda. Raio inimigo: `sfx.charge(x)` (zumbido que sobe com tremolo acelerando e faíscas) e `sfx.beam(x)` no disparo (estalo + cluster grave pulsando a 26 Hz + grave que cai), no lugar do `boom(0.5)`.
- Níveis (render offline no Chrome, cadeia do jogo): tiro −20 dBFS de pico, tiro inimigo −23, explosões −17 (pequena) a −3 (grande), bomba/morte ≈ −2, raio −13, carga −18, laser −20, jato −31 (parado) a −17 (esquiva), míssil/esquiva −24. Não usar um 2º DynamicsCompressor como limitador: no Chrome ele derrubava ~17 dB.

## Chefes que não se repetem, visual dos chefes e cabine 3D (08/12/2026)
Pedido: "os chefes não podem se repetir; elaborar mais o visual dos chefes; elaborar melhor os gráficos do cockpit no 3D".
- Naves-mãe 2D: `bossDef(k)` — k = nº da nave-mãe na partida. k 1–6 = os 6 modelos feitos à mão (`BOSSES`); k ≥ 7 = `genBoss(k)`, gerada com semente fixa (`rngOf`): casco (meia silhueta com perfil suave espelhada + miolo, espinha, placas, antenas), asas (flecha, delta, dupla, pods, garras, lâminas), cores (`hslHex`, matiz pelo ângulo de ouro), ataques (3–4 sorteados + fúria), escudos orbitais às vezes, movimento (`mov` 0–5, os mesmos dos 6 modelos, em `e.kind`). Nome único: `BNOMES` × `BEPI` (16 × 16). Guardadas em `BCACHE`. O banner não usa mais "II/III".
- Visual dos chefes 2D: `deco` = detalhes animados por cima do casco (`drawBossDeco`): `eng` chamas de motor, `core` núcleo pulsante (encolhe com a vida, vermelho na fúria), `gun` torres que miram o jogador mais perto (as rajadas saem delas, `e.guns`), `ring` anel girando, `lights` luzes piscando, `scan` fenda com varredura, `eye` olhos que seguem o jogador e piscam, `tent` tentáculos, `cells` células da Colmeia, `drill` broca da Mineradora. Cor secundária `col2`. Danos: rachaduras (`bossCracks`) aparecem abaixo de 75% de vida e soltam faíscas abaixo de 50%.
- Chefes 3D: `v` = volta do rodízio (`(ciclo−1)/3`). Da 2ª volta em diante: nome com complemento (`BEPI`), cores novas, núcleo do Guardião (`coreM` octa/cubo/tetra), gomos do Leviatã e satélites do Olho com outro modelo e cor. Detalhes (`drawBoss3dX`): Guardião com anéis extras girando em outros eixos, núcleo pulsante e raios até o anel; Leviatã com coluna ligando os gomos, barbatanas que ondulam, olhos e mandíbula; Olho com íris raiada, pupila que segue a nave, amarras até os satélites e coroa externa (2ª volta em diante).
- Cabine 3D (`drawCockpit`): painel com console central elevado e chanfro, colunas curvas do canopi com rebites e arco de cima, luzes do console piscando, "ALERTA" quando um orbe está perto ou a nave levou dano, radar redondo com varredura (inimigos, chefe pulsando na cor dele, bônus), tela ARMAS (bombas, 3 cargas de escudo, arma atual), tela VOO (horizonte artificial que inclina com a nave e barra de velocidade/altitude; no modo 2 jogadores mostra as bombas da J2), grades de botões nas laterais (tela larga), escada de arfagem no vidro, seta na borda apontando o chefe quando ele sai da tela; tudo treme quando a nave é atingida.

## Armas por uso, não por tempo (08/12/2026)
Pedido: "os power-ups não podem acabar com o tempo; só gastam quando eu atiro, para eu guardar as armas de maneira estratégica".
- `AMMO` (ganho por bônus / máximo acumulado): laser 8/24 segundos de feixe; mísseis 30/90 disparos; onda 24/72; triplo 50/150 e rápido 70/210 disparos. Bônus repetido soma até o máximo.
- A arma continua trocando pelo bônus que se pega (como sempre foi): `addAmmo` com outra arma descarta a atual e equipa a nova; com a mesma arma soma munição até o máximo. `ammo = {laser, missil, onda}` (só a da arma atual fica > 0); `triple`/`rapid` viraram contagem de disparos. `useAmmo` gasta (ao zerar volta para o canhão e mostra "… acabou"), `useMods` (triplo/rápido gastam 1 por disparo, o laser gasta 6 por segundo). Nada mais desconta por tempo (`P.wt` foi removido). Drones, refletor e escudo continuam por tempo (defesas). Morrer ainda perde armas e modificadores.
- Um botão de trocar arma chegou a existir e foi tirado a pedido ("não quero botão, quero que troque pelo que pego"); quem salvou a configuração com a ação `troca` tem o Y devolvido à Bomba na carga.
- HUD (`armasHud`): barra da arma atual com o que sobra (laser em segundos) e barras de triplo e rápido com a contagem.

## Travadas no projetor: modo leve e laço protegido (09/12/2026)
Relato: "o jogo trava no app do projetor". HY300 = processador fraco (ARM Cortex-A53) + WebView do Android 11; o canvas com `shadowBlur` (3 passadas por traço em `neon`) e os sons novos com muitas vozes pesam demais.
- `cfg.perf` = auto | leve | completo (botão "Desempenho" no menu, salvo em `pn_cfg`). `LEVE` (var, porque `resize` roda antes): auto começa leve no app (user agent com `; wv)`) e, no navegador, liga sozinho se a média do quadro passar de 24 ms em 150 quadros jogando (letreiro "MODO LEVE").
- Modo leve: `neon` e `glowText` sem `shadowBlur` (fica o halo largo translúcido + traço + núcleo branco), canvas em 75% da resolução com pixel ratio 1 (`resize`), `spark` com metade das partículas e teto de 220 (completo: 700), som sem estilhaços/explosões secundárias (`boomAt` sai cedo), sem envio de reverb (`outV`) e sem motor (`setEngine`).
- `frame` agenda o próximo quadro antes de tudo e roda `frameBody` dentro de try/catch: um erro não congela mais o jogo; aparece "erro: …" no canto de baixo à esquerda por 5 s (ajuda a descobrir problema no projetor). Fora do jogo aparece "NN qps" (e "· leve") no canto de baixo à direita.

## Travessia lateral — fases vistas de lado (09/12/2026)
Pedido: "criar fases de visão lateral; sugira como encaixam na sequência". Encaixe escolhido: em cada zona, depois da **2ª nave-mãe** (ondas 10, 25, 40…) a nave vira de lado e faz uma travessia horizontal (estilo Scramble/Gradius); depois volta para a onda 11 vista de cima, e a 3ª nave-mãe continua levando ao portal do setor 3D. Ciclo da zona: cima (1–10) → lado → cima (11–15) → 3D.
- Tudo em `LT` (bloco "TRAVESSIA LATERAL", antes do setor 3D). Usa o mesmo motor 2D (`ens`, `bul`, `ebul`, `pows`, `kill`, `hurt`, bomba, escudo, drones), com `LT.on` mudando: limites e rotação do jogador (`P.rot` = π/2, nariz para a direita), `spawnAt` (renascer), tiros girados 90° (`latRot` depois de `fireShot`; onda com `b.lat`), laser horizontal, drones e refletor para a direita, bônus andando para a esquerda, estrelas na horizontal, HUD "TRAVESSIA". Esquiva ◀ = para cima (o lado esquerdo da nave), ▶ = para baixo.
- Transição: `kill` da 2ª nave-mãe cria `portal={kind:'lat'}` → `updateTurn`/`drawTurn` (a nave gira e vai para a esquerda) → `startLat`. Fim: `endLat` (recolhe bônus, `initZone`, `nextWave`).
- Terreno (`LT.cols`, coluna a cada `LSTEP`=40 px, `latCol`, `latAt(x)` → [teto, chão], `latHit`): encostar machuca; tiros (do jogador e inimigos) batem no terreno. Cenário por zona (`LZON`): Estação Orbital (blocos com teto), Caverna do Asteroide (rocha com teto), Mar de Plasma (sem teto, ondas), Rio do Cânion (montanhas, sem teto). Vão mínimo `latGap` diminui por zona.
- Fases: `cruza` (roteiro `latScript`, 20+4·zona inimigos; a 1ª de cada cenário apresenta os tipos um a um) → `abre` (terreno se abre, 3,2 s) → `chefe` → `saida` (4 s).
- Inimigos (`spawnL`/`updateL`, todos com `lt:1`): `lzig` (esquadrilha de 6 em ondulação; derrubar todas = bônus, `grp`), `lcaca` (para, atira leque e depois investe), `lkami` (em trio, persegue na vertical), `ltorre` (torre no chão/teto que mira), `lfogue` (foguete no chão que decola quando a nave passa), `lmina` (explode em anel), `lrocha` (zona 2), `lbolha` (água-viva que sobe do plasma e solta esporos teleguiados, zona 3).
- Chefe lateral (`spawnLBoss`/`updateLBoss`/`latBossPat`): nave-mãe gerada `bossDef(1000+zona)` (nunca repete, nome próprio), desenhada de lado (`rot` π/2, acerto elíptico com `rx`/`ry` — `hits` aceita `e.rx`). Ataques: rajada das torres + sorteio entre leque, raio horizontal (`e.hb`, carrega e dispara na altura da nave), parede com brecha, minas, esquadrilha, orbes; fúria abaixo de 50% (espiral ou investida). Música `lat`/`latboss` (tema "Travessia", Mi menor 132 bpm, andamento muda por zona).
- Teste rápido: `index.html?fase=lateral&zona=N` (N = 1, 2…; `&j=2` para 2 jogadores) começa direto na travessia da zona N.
