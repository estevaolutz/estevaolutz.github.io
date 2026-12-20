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
   - `Snd` (autoload, audio/snd.gd): som e música (amostras renderizadas a partir do áudio original).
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
