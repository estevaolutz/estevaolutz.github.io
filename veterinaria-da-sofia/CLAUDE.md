# Veterinária da Sofia

Jogo infantil (5 anos) para iPad e computador, publicado em https://estevaolutz.github.io/veterinaria-da-sofia/ (aba Jogos). Irmão da Pizzaria e da Confeitaria da Sofia.

- Arquivo único: `index.html` (HTML + CSS + JS, sem bibliotecas). Sons sintetizados com Web Audio.
- Visual (refeito em 03/dez/2026, estilo livro infantil): bichos em SVG com gradientes por instância (`petSVG`: cachorro, gato, coelho; `v` = variante de cor 0–2 com marcas próprias — mancha, listras de gato; coleira; olhos com íris e brilho, cílios nas fêmeas; sola rosa da pata aparece quando a pata está erguida). Gradientes compartilhados (efeitos, ferramentas) ficam no `<svg>` de `<defs>` no início do `<body>` (ids g*/i*). Cenários em SVG atrás do bicho: `cenaClinica()` (janela, prateleira, diploma, potinho, planta; também é o fundo da sala de espera) e `cenaBanho()` (azulejos, espelho, toalha, bolhas flutuando). Ferramentas desenhadas em `IC`, avatar da doutora em `AV`. Ao remover ids de miniaturas, só os ids de lógica são tirados (os de gradiente ficam).
- Dois modos: Consultório (sala de espera com 4 pacientes, um de cada doença em `DOENCAS`: pulga, espinho, torcida, febre) e Hora do banho (`banhoPassos`).
- Motor de passos: cada passo tem `tool`, `type` ('drop' soltar na zona, 'rub' esfregar na zona, 'pull' puxar o espinho), `zone` (zBody, zHead, zMouth, pawR), `need` (distância em unidades do SVG), `mov`, `ini`, `fim` e `say` (número da fala). A ferramenta da vez brilha na maleta.
- Todo gesto usa Pointer Events (dedo e mouse); no toque, o ponto ativo fica 46 px acima do dedo.
- Falas: tabela `FALA` (número → texto). As falas não citam o nome do bicho (o nome só aparece na tela) para poderem ser gravadas. Gravações em `audio/NN.mp3`, listadas em `audio/lista.json` (ex.: [1,2,3]); sem gravação, usa a voz do aparelho (speechSynthesis). 38 e 39 (Au au, Miau) só tocam se gravadas. Para incluir: mp3 mono (ffmpeg -i in -ac 1 -ar 44100 -q:a 3, com corte de silêncio e normalização), salvar como NN.mp3 e pôr o número em lista.json.
- Vozes gravadas pelo Estevão (03/dez/2026), 39 falas em audio/01–39.mp3, cortadas de uma gravação única (alinhamento por pausas e contagem de sílabas). Ao terminar um passo, a próxima instrução espera a fala gravada acabar (até 4,5 s).
- Sons do banho (09/dez/2026): texturas contínuas com ruído em loop (`TEX`: chuveiro, espuma, toalha, secador), volume seguindo a velocidade do dedo (`som.textura` no `mover`, `som.paraTudo` ao soltar/concluir); `som.bolha` (estouro), `som.xampu` (esguicho + ploc), `som.pingo` (respingo). Nada de varreduras de tom longas (soavam como tiro de nave).
- Estrelas no localStorage `vetSofiaEstrelas`.
- Botão "Voltar": `/lib/voltar.js` (posto por `python3 tools/voltar.py`).
- Depois de qualquer mudança: commit e push no `main` (GitHub Pages).
