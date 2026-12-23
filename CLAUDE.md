# Patrulha Neon — versão Godot (port do jogo web)

Port fiel do `tools/original_index.html` (o jogo publicado em https://estevaolutz.github.io/patrulha-neon/)
para Godot 4.8, rumo à Google Play (gratuito com anúncios; AdMob entra só no fim).
Leia também `tools/original_CLAUDE.md` (notas de design do original — é a especificação).

## Regras do port (valem para todos os módulos)
1. **Fidelidade primeiro.** Mesmo comportamento, mesmos números, mesmos nomes do JS. Cada função do
   original vira `static func` com O MESMO NOME no módulo dono (tabela `tools/ownership.txt`).
   Parâmetros na mesma ordem; mantenha-os opcionais (`= null` ou com o padrão do JS) quando o JS tinha padrão.
2. **Módulos** (`class_name`, só funções/variáveis `static`):
   - `G` (autoload, `core/g.gd`): TODO o estado global compartilhado (P, PL, ens, bul, ebul, parts, rings, pows,
     texts, ghosts, form, score, lives, wave, waveQ, waveT, banner*, zone, cany, LT, V3, portal, time, shake,
     flash, state, cfg, W, H, LEVE...). Escreva `G.ens`, `G.P` etc. Só o dono do esqueleto mexe em g.gd;
     se precisar de estado novo, crie `static var` no SEU módulo.
   - `Core` (core/core.gd): laço, jogador, tiros, colisões, bônus, vidas, HUD, ondas (nextWave/makeWave).
   - `Neon` (core/neon.gd): formas `SH`, cores `C`, neon/neonSh/pathShape, glowText, fitSize, shatter, spark, updateFx.
   - `Cx` (core/cx.gd): emulação do canvas (save/restore/translate/rotate/caminhos/stroke/fill/texto). Pronto.
   - `Foes` (game/enemies.gd): inimigos comuns, zonas e cenários, cânion, spawn/spawnFormation, eshoot/eaim/mineBurst/tankBlock.
   - `Boss` (game/bosses.gd): naves-mãe 2D.
   - `Lat` (game/lateral.gd): travessia lateral (inclui SHL, genLBoss...).
   - `S3` (game/sector3d.gd): portal + setor 3D.
   - `Inp` (ui/inp.gd): teclado, toque, joystick configurável (KEYSET, inputFor, act, padMove, PAD_PADRAO...).
   - `Ui` (ui/ui.gd): menus, pausa, ajustes, recordes, continuar, tela de controle (nós Control no CanvasLayer "UI").
   - `Snd` (autoload, audio/snd.gd): som e música PRÓPRIOS do jogo (22/12/2026; ver "Áudio" abaixo). Nada é sintetizado durante o jogo.
   - `Save` (core/save.gd): substitui localStorage (`store.get/set` → `Save.get_v/set_v`, mesmas chaves sem "pn_").
3. **Chamadas entre módulos:** `Dono.funcao(...)`. Todas as funções do original já existem como STUB no dono
   (procure "STUBS gerados"), então seu arquivo compila antes dos outros ficarem prontos. Nunca implemente
   função de outro dono; se precisar de algo novo de outro módulo, crie no seu e avise no relatório final.
4. **Entidades são Dictionary** (como os objetos JS). Atenção: ler chave ausente dá erro → use
   `e.get("k", padrão)` sempre que o JS podia ter `undefined`. Truthiness do JS: `if(e.foo)` → `if e.get("foo")`
   (0, "", null e false são falsos nos dois). `e.foo=1` em chave nova funciona (`e.foo = 1` ou `e["foo"]=1`).
   Arrays: `filter` → `arr.filter(func(e): return ...)`; `push`→`append`; `shift()`→`pop_front()`;
   `unshift(x)`→`push_front(x)`; `arr.length=90` → `arr.resize(90)`.
5. **Matemática:** `Math.hypot(a,b)`→`Vector2(a,b).length()`; `Math.atan2`→`atan2`; `Math.sign`→`signf`;
   `Math.random()`→`randf()`; `x|0`→`int(x)`; `%` em float → `fmod` (cuidado com negativos: JS mantém o sinal, `fmod` também).
6. **Desenho:** só dentro de `Core.draw()` (chamado pelo `_draw` do Stage). `ctx.*` → `Cx.*`; `neon(...)` →
   `Neon.neon(col, w, func(): ..., a)`; `neonSh` → `Neon.neon_sh`; `glowText` → `Neon.glow_text`.
   Coordenadas idênticas ao JS: altura do mundo `G.H = 900`, largura `G.W` (varia com a tela; no celular em pé ~400).
   O cache de imagens do original (`sprite`, `SPR`) NÃO é portado: a GPU desenha direto.
7. **Som:** `sfx.nome(a, b)` → `Snd.sfx("nome", a, b)` (mesmos argumentos, na mesma ordem);
   `boom(tam, x)` → `Snd.boom(tam, x)`; `setLaser(v)` → `Snd.set_laser(v)`; `setEngine(...)` → `Snd.set_engine(...)`;
   `enginesOff()` → `Snd.engines_off()`; `musicMode(m)` → `Snd.music_mode(m)`; `M.tr`, `M.bossBpm` → `Snd.M.tr` etc.
8. **Entrada:** quem joga lê `Inp.inputFor(i)` (retorna `{ax, ay, fire}` como no JS) e `G.want[i]`; ponteiro em `Inp.ptr`.
9. **Desempenho em Android fraco:** evitar alocação por quadro onde for fácil, mas fidelidade vem antes.
10. **Verificar seu arquivo:** `cd /home/claude/pn && godot --headless --check-only --script res://CAMINHO.gd`
    (sem erros = ok). NÃO rode `godot --import`/editor (outro agente pode estar rodando); NÃO faça commit/push —
    o integrador faz. Só edite os arquivos do seu módulo (e assets na sua pasta).

## Telas e plataforma
- Paisagem e retrato (`keep_height`: altura sempre 900). Tecla **F** = tela cheia (regra do Estevão em todos os
  projetos; nunca usar F para outra coisa). Botão Voltar do Android = pausar/voltar.
- Teste visual: `xvfb-run -a godot --rendering-method gl_compatibility --resolution 1600x900 -- --shot=/tmp/x.png --frames=90`
  (`core/main.gd` salva o quadro e sai). Parâmetros extras de teste podem ser lidos em `OS.get_cmdline_user_args()`
  (ex.: `--onda=33`, `--fase=3d`, `--fase=lateral`, como os `?onda=` do original).

## Preferências do Estevão (valem sempre)
- **Sem tiros teleguiados** dos inimigos (os mísseis do JOGADOR continuam buscando o alvo: são arma dele).
- **Tela nunca sobrecarregada**: há teto de tiros inimigos (`Core.ebulCap`, 26–46 conforme a largura; naves-mãe +15%),
  no máximo 3 raios de nave-mãe ao mesmo tempo (2 no Cânion) e a espiral tem 2 braços (3 na fúria).
- **Sem travessias laterais** (a fase lateral saiu em 21/12/2026; o código de `Lat` ficou, sem uso no fluxo normal).
- **Bombas sem limite** de quantidade.
- **Nebulosa (zona 3) era difícil demais**: ver "Dificuldade". Não voltar a subir sem medir com o robô.
- Tecla **F** = tela cheia e mais nada. Joystick: **X confirma** nos menus, Triângulo volta; nomes dos botões:
  X, Círculo, Quadrado, Triângulo, LB, RB, LT, RT, Select, Start (`Inp.NOMES_BOT`).
- Ele é **engenheiro de áudio**: som medido, sem estalo, sem clipar, sem zumbido constante, efeito nunca idêntico duas vezes.
- Visual, naves-mãe e menus foram refeitos em 20–21/12/2026: não refazer.
- Nada de Google Play, anúncios, cobrança ou contas sem ele pedir; nunca apagar o save.

## Idiomas (23/12/2026)
- Português e inglês. O texto em **português é a chave**: o código continua em português e só na hora de mostrar passa por `Tx.t("frase")` ou `Tx.f("frase com %s", [valores])`
  (`core/tx.gd`); a tabela é `core/tx_en.gd`. `Ui._btn`, `Ui._lbl` e os títulos já traduzem o que recebem e guardam o português na meta `pt` do nó (é assim que a troca em Ajustes refaz os textos).
- Automático: aparelho em pt → português, qualquer outro → inglês; troca em Ajustes (guarda `idioma`). Nomes de nave-mãe: `Tx.nave` (nome + complemento). Letra do bônus: `Tx.letra` (só o desenho; a chave não muda).
- **Nunca guardar nem comparar texto traduzido**: o placar guarda `1J`/`2J`, o nome vazio e a data dd/mm/aa nos dois idiomas; `Tx.data` só muda como a data aparece.
- Título do jogo: `Tx.TITULO`. Conferir: `python3 tools/idioma.py` (segundos) e `xvfb-run -a godot --rendering-method gl_compatibility --resolution 420x900 -- --idiomas --idioma=en [--pasta=P]` (minutos: todas as telas).

## Áudio (refeito em 22/12/2026 — trilha e efeitos próprios, não são mais gravações da versão web)
- **Tudo é arquivo pronto** em `assets/music/*.ogg` (9 temas, 9,05 MB; eram 23 MB) e `assets/sfx/*.ogg` (98 arquivos, 1,5 MB).
  Gerados por síntese em Python (numpy/scipy + núcleos em C `tools/audio/dsp.c`, compilados com gcc na primeira vez; ffmpeg para o OGG):
  - `python3 tools/audio/sfx.py [nomes]` → efeitos. Cada evento tem 2–6 variações de síntese (sementes e parâmetros diferentes),
    todas a **−20 LUFS** (janela de 400 ms), teto −1,5 dBTP, 3 ms de silêncio no começo, fim em zero. Laços (laser, 3 jatos) a −24 LUFS, circulares.
  - `python3 tools/audio/musica.py [temas]` → trilha. Cada tema é um laço circular (a cauda de reverberação/eco do fim é somada ao começo;
    compressor e limitador do master rodam em círculo), **−16 LUFS, pico ≤ −1 dBTP medido no OGG**, grave em mono abaixo de 160 Hz, corte em 38 Hz.
    `tools/audio/sint.py` = instrumentos + sequenciador/mesa (`Faixa`); `tools/audio/nucleo.py` = DSP e medições (LUFS BS.1770, pico real 4×).
  - `python3 tools/audio/analise.py [musica|sfx]` → mede tudo e lista o que sair do alvo (hoje: nenhum). `seco.py` confere as partituras sem renderizar.
- **Temas** (cada um com tom, andamento e instrumentação seus; um motivo melódico comum, `MOTIVO`, amarra todos):
  menu (Ré menor, 92 bpm) · orbita (Lá menor, 118) · cinturao (Mi frígio, 104) · nebulosa (Si♭ lídio, 96) · canion (Ré dórico, 138) ·
  nave_mae (Dó menor, 148; naves-mãe das ondas 5 e 10 de cada zona) · guardiao (Fá♯ frígio dominante, 156; a 3ª nave-mãe, que guarda o portal) ·
  setor3d (Mi menor, 134) · chefe3d (Mi menor, 142). Duram 49–84 s, com seções (não é um compasso repetido) e sem nota pedal contínua.
- **`audio/snd.gd`**: tabela `MIX` (dB, variação de afinação, prioridade e máximo de vozes iguais por evento), sorteio de variação
  (nunca a mesma duas vezes seguidas) + afinação ±3–8% + volume ±0,8 dB, 16 vozes com panorâmico (8 no modo leve), intervalo mínimo por evento.
  `hit` escolhe hit_p/m/g pelo peso do alvo; `boom(tam)` escolhe boom_p/m/g/x. As chamadas antigas `Snd.tone(...)` viraram os efeitos
  espora/queda/investida/portal. A música cede e abafa (passa-baixas) na bomba e na morte; o tema da zona continua de onde parou depois da nave-mãe.
  Ganhos: `SFX_DB` +6,5, `MUS_DB` −5 (volume padrão 0,8). Master: só um limitador de segurança em −1 dB.
- **Medir o som real do jogo**: `godot --headless --audio-driver Dummy --max-fps 60 --path . -- --bot --imortal --onda=35 --wav=/tmp/x.wav --seg=60 [--mudo=Musica]`
  e `python3 tools/audio/mede_wav.py /tmp/x.wav`. Medido em 22/12: jogo (zona 1) −17,1 LUFS, nave-mãe −16,2 LUFS, menu −21,6 LUFS,
  pico ≤ −0,7 dBTP, limitador praticamente parado (0,001% das amostras no teto).
- Ninguém OUVIU isto ainda (foi feito e medido por máquina). Gosto musical e timbre precisam do ouvido do Estevão.

## Dificuldade (revisão de 22/12/2026)
- Medida com o robô: `godot --headless --audio-driver Dummy --path . -- --bot --imortal --turbo=30 --onda=31 --ate=46 --largura=900 --reacao=0.2 --zonas`
  (`--reacao` = atraso de reação em s; `--zonas` imprime mortes, tempo e tiros na tela por zona e por onda; `BOTCAUSA=1` diz do que morreu).
  O robô é imortal e conta "mortes" (vezes em que foi atingido). Sem janela a largura padrão é pequena: passe `--largura`.
- O que mudou: `Core.waveDif`/`ZDIF` (a densidade das ondas recomeça a cada zona em vez de crescer sem parar; Nebulosa a mais baixa),
  naves-mãe a partir da 4ª crescem devagar (`Boss.KD` 0,22: vida, velocidade dos tiros, cadência), fantasma (vida 2, atira a cada 1,8 s e espera
  depois de reaparecer), medusa (vida 3), espelho (vida 3, aberto 2 s, devolve no máximo 1 tiro a cada 0,45 s), teto de tiros menor.
- Naves-mãe na tela em pé: tiro mirado da rajada mais lento (×0,78) e espiral mais rala; rajada com no máximo 9 disparos; no máximo 3 raios.
- Resultado (vezes atingido por zona, média de 6 partidas, robô com 0,2 s de reação; zonas 1/2/3/4):
  largura 420 (celular em pé): antes 9,5 / 23,3 / 123,7 / 67,8 → depois 12,0 / 16,0 / 42,8 / 27,3;
  largura 900: antes 14,3 / 21,0 / 93,2 / 59,2 → depois 12,2 / 18,3 / 30,7 / 20,5;
  largura 1600: antes 13,8 / 26,0 / 77,8 / 77,8 → depois 14,0 / 16,5 / 26,5 / 27,8 (medida antes dos dois últimos ajustes das naves-mãe).
  Tiros inimigos na tela ao mesmo tempo (máximo): 40→29 (420), 56→40 (900), 75→52 (1600).
  A Nebulosa continua sendo a zona mais difícil no celular em pé (as naves-mãe das ondas 35 e 45 são o que mais pesa).
- Controle (medido no código, não mudou): teclado/joystick chegam a 90% da velocidade em ~170 ms (`k = dt·12`, 640×520 px/s);
  o toque segue o dedo a até 950 px/s; zona morta do joystick configurável (`Inp.pad.dz`).

