# Ferro Fluido

Obra audiovisual: limalha de ferro sobre papel num campo magnético formado por objetos que o usuário posiciona, modulada pelo som. Arquivo único: `index.html` (Canvas 2D). Publicado em https://estevaolutz.github.io/ferro-fluido/

## Etapas (painel à direita, teclas 1 2 3)
1. **Montar**: ímã em barra, ferradura, bobina, polo N, polo S; arrastar move, alça/roda do mouse/R gira, Delete remove. Cada objeto tem força, polaridade e a banda de áudio a que responde (graves, médios, agudos, tudo, fixo). Arranjos prontos e prévia das linhas de campo.
2. **Campo**: "Formar campo" polvilha a limalha. Física: campo 2D de polos (q·r/(r²+ε²)); fios se alinham ao campo, migram pelo gradiente de |B| (grade 128×N) e se encadeiam em linhas pela função de corrente ψ = Σ sinal·θ (força ∝ sin(dens·ψ) na normal). Espinhos de ferrofluido nos polos. Paletas Papel e ferro, Noite prateada, Óxido.
3. **Som**: arquivo (botão ou arrastar), microfone, "Ver exemplo" (batida sintetizada). Bandas modulam a força de cada objeto, RMS sacode a limalha, batida no grave = "bater no papel", espinhos crescem com o som. No silêncio o campo segura a limalha parada.

## Saída
- `../lib/projecao.js` (data-calibrar) e `../lib/gravacao.js` (MP4 com som, tela cheia); funções próprias de reserva se as libs não carregarem.
- Atalhos: H painel, F tela cheia, Espaço bater no papel, R girar, Delete remover, 1 2 3 etapas.

## Regras
- Qualquer alteração: commit e push direto (GitHub Pages publica sozinho).

- Botão "Voltar" para a página principal: vem de `/lib/voltar.js` (script no <head>). Não tirar; página nova → `python3 tools/voltar.py` na raiz do repositório.
