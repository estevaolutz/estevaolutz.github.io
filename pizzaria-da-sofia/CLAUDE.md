# Pizzaria da Sofia

Jogo infantil (5 anos) para iPad e computador, publicado em https://estevaolutz.github.io/pizzaria-da-sofia/ (aba Jogos da página inicial).

- Arquivo único: `index.html` (HTML + CSS + JS, sem bibliotecas). Desenho todo em canvas; sons sintetizados com Web Audio; fala com speechSynthesis (pt-BR, escolha de voz no botão 🗣️).
- Etapas (objeto `S`): `dough` (arrastar ingredientes da prateleira até o pote e girar para misturar) → `roll` (rolo) → `sauce` → `cheese` → `tops` (ingredientes de cada receita, arrastar ou tocar) → `oven` (8 s) → `eat` (mordidas).
- Receitas em `RECIPES`; desenho dos ingredientes em `TOP`; ingredientes da massa em `DOUGH_INGS`.
- Formatos (`SHAPES`: redonda, quadrada, unicórnio): escolhidos depois do sabor (`showShapes`). `shapePath(c,sh,s)` desenha o contorno no tamanho s (480 = pizza aberta) e `inShape` testa pontos; tudo que antes era círculo (massa, crosta, molho, queijo, ingredientes, forno, mordidas) passa por elas. Unicórnio ganha olho (`drawUnicornFace`). Falas 58–61 gravadas.
- Todo gesto usa Pointer Events: precisa funcionar com dedo e mouse. Testar com device_scale_factor=2 (telas Retina).
- Falas e ações: as ações são liberadas a partir da METADE de cada fala (`METADE=.5`, `speech.livre` = instante em que a fala chega no meio; `meio()`). `aposFala(ms,fn)` executa quando não há fala na fila e a atual já passou do meio (troca de etapa, botões "Pro forno"/"Fazer outra"). Enquanto uma instrução do conjunto `BLOCK` não chegou no meio (ou está na fila), `travado()` ignora toques (prateleira, canvas, cartões, botão grande).
- Depois de qualquer mudança: commit e push no `main` (GitHub Pages).
- Personagem: Chef Beppe, chef italiano (SVG em `chefSVG()`), que ajuda a Sofia; falas com toques de italiano (Ciao, Andiamo, Mamma mia, Bravissima, Perfetto). Vozes gravadas pelo Estevão (dez/2026), 57 falas em audio/01–57.mp3; números em italiano (34–43).
- Falas: tabela `FALAS` (chave → número do arquivo e texto). Gravações em `audio/NN.mp3` e listadas em `audio/lista.json` (ex.: ["01","02"]). Se a gravação de uma fala não existe, o jogo usa a voz do aparelho (speechSynthesis). Para incluir gravações novas: converter para mp3 mono (ffmpeg -i in -ac 1 -ar 44100 -q:a 3, com corte de silêncio e normalização), salvar como NN.mp3 e acrescentar o número em lista.json.

- Botão "Voltar" para a página principal: vem de `/lib/voltar.js` (script no <head>). Não tirar; página nova → `python3 tools/voltar.py` na raiz do repositório.
