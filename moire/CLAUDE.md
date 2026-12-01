# Moiré

Obra visual (com som opcional) sobre o efeito moiré: 2 a 4 camadas de retícula se sobrepõem e se movem; as franjas de interferência não existem em nenhuma camada isolada. Arquivo único: `index.html`. Publicado em https://estevaolutz.github.io/moire/

## Como funciona
- Cada camada é um `Path2D` construído uma vez por (tipo, período, espessura, raio de cobertura) e só transformado a cada quadro (translate/rotate/scale) — leve mesmo com 4 camadas.
- Padrões: `linhas`, `grade`, `aneis`, `raios`, `espiral`.
- Parâmetros por camada: período, espessura (duty), ângulo, rotação (rad/s), órbita (fração do menor lado), vel. órbita, escala, respiração (pulso de escala), cor (ou tinta padrão do modo).
- Mistura (`MODES`): Diferença = fundo preto + `difference` (XOR); Tinta = fundo branco + `multiply` (CMY); Luz = fundo preto + `screen`.
- Deriva automática (padrão ligada): a cada 9–14 s novos alvos de movimento (suavizados); a cada 4 ciclos, composição aleatória nova com fade de 1,2 s.
- Composições prontas em `PRESETS`: Clássico, Anéis (inicial), Raios, Espiral, Grade, Tinta CMY, Misto. `randomComp()` gera as aleatórias.
- Som (botão Som / tecla S): um oscilador por camada (razões 1, 1, 1,5, 2 sobre uma base que segue o período), com desafinação proporcional à diferença de rotação/período/escala em relação à camada 1 → batimentos acústicos espelhando as franjas. Passa-baixas + reverb de convolução gerado.

## Controles
H painel · Espaço nova composição · F tela cheia · S som. As teclas da obra ignoram Shift/Cmd/Ctrl/Alt.

## Saída
- `../lib/projecao.js` com `data-calibrar` (Shift+P) e `../lib/gravacao.js` (Shift+R grava MP4 com o som, Shift+F tela cheia). Botão "Controles" embaixo à direita (os de `lib/` ficam embaixo à esquerda). Elementos de interface com classe `semproj`.

## Regras
- Qualquer alteração: commit e push direto (GitHub Pages publica sozinho).

- Botão "Voltar" para a página principal: vem de `/lib/voltar.js` (script no <head>). Não tirar; página nova → `python3 tools/voltar.py` na raiz do repositório.

- Setas laterais ‹ › (01/12/2026, pedido do Estevão): `/lib/setas.js` põe botões semitransparentes à esquerda e à direita da figura para a imagem anterior/próxima, sem tocar na imagem (o toque nelas não chega à obra). Script no <head> e chamada `Setas({anterior, proxima, alvo})`. Histórico das composições (`HIST`, até 60) para ← / → e para as setas; Espaço continua sendo nova composição.
