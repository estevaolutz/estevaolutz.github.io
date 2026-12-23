# Fliperama Neon

Coleção de 9 jogos de fliperama na estética da Patrulha Neon e do Circuito Fantasma (pedido do Estevão, 23/12/2026). `index.html` é o salão (menu); cada jogo fica em `jogos/<id>/index.html` e usa `neon.js` + `neon.css`, a base comum. Sem bibliotecas nem etapa de montagem.

## Regras da casa
- Fundo preto puro (projetor), formas só de contorno luminoso, vazadas. Nada de preenchimento chapado nem gradiente no lugar do neon.
- Tecla **F = tela cheia** (a base cuida). Nunca usar F para outra coisa.
- Joystick com os nomes: X, Círculo, Quadrado, Triângulo, LB, RB, LT, RT, Select, Start, L3, R3, Direcional, Analógico. Em código: `X O Q T LB RB LT RT SEL START L3 R3 cima baixo esq dir`.
- Som de fliperama espacial adulto, encorpado; nada infantil. Menus cabem numa tela, sem rolagem.
- Dificuldade justa; a tela não pode ficar sobrecarregada a ponto de não dar para escapar.
- Textos em português do Brasil, com maiúsculas de frase.

## Página de um jogo
```html
<!DOCTYPE html><html lang="pt-BR"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,user-scalable=no">
<title>Nome</title>
<link href="https://fonts.googleapis.com/css2?family=Audiowide&family=Chakra+Petch:wght@400;600&display=swap" rel="stylesheet">
<link rel="stylesheet" href="../../neon.css"></head><body><script src="../../neon.js"></script><script>
Neon.jogo({ id, titulo, frase, cor, cor2, jogadores:[1,2], modos:['A','B'], niveis:[...], controles:[['Mover','Analógico ou setas'],...],
  mundo:[1600,900] /* opcional: tamanho fixo; sem ele W×H acompanha a tela, com o lado menor = 900 */, alavanca:true, botoes:[{b:'X',nome:'Fogo',x:20,y:40}],
  teclas:{Code:'botão'}, teclas2:[{...},{...}], musica:{bpm,raiz,escala,prog,passo(o)}, iniciar({jogadores,nivel,modo}), atualizar(dt), desenhar(g), hud(g), demo(dt), depois(dt) });
</script></body></html>
```
`desenhar` recebe bloom; `hud` é desenhado depois, sem bloom (placar). `demo` roda atrás do menu. Ler `neon.js` antes de usar: os comentários dizem cada função.

## Teste
`python3 testa.py <id> --js 'Neon.comeca();Neon.passo(120);return Neon.estado' --foto /tmp/a.png`
