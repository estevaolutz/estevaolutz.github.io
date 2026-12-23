# Batalha Naval (EN: Navy Battle) — app Android da Lutz Lab

Branch própria `batalha-naval-android` do repositório estevaolutz.github.io (nunca misturar com a `main`). Versão de loja do jogo web
https://estevaolutz.github.io/batalha-naval/ (pasta `batalha-naval/` da main, que segue sendo a versão do site).

## Decisões do Estevão (23/12/2026)
- Entra na lista da Google Play; nome em inglês **Navy Battle**; **grátis com anúncios**. Regras do jogo são dele: 3 tiros por rodada, nenhum navio encosta em outro nem na diagonal.
- Pacote `com.lutzlab.navybattle` é PROPOSTA: confirmar antes do primeiro envio (não muda depois).
- Nada é enviado à loja, pago ou aceito sem confirmação dele.

## Estrutura
- `www/`: jogo. `regras.js` (sem tela), `arte.js`, `som.js`, `jogo.js`, `idioma.js` (textos fixos + `tr("pt","en")`), `app.js` (anúncios, consentimento, Voltar, convite, Ajustes), `anuncios.config.js` (IDs do AdMob).
- Todo texto novo usa `tr("português","inglês")`. `tools/traduz.py` foi rodado uma vez sobre a versão web; é registro, não rodar de novo.
- Anúncio: só intersticial, só ao tocar em "Jogar de novo" ou "Voltar ao início" depois de uma partida TERMINADA; nenhum nas 2 primeiras partidas, no máximo a cada 2 e com 180 s de intervalo; nunca na revanche entre dois aparelhos.
- `loja/`: ícone, capa, capturas e textos da ficha (`ficha.md`). Refazer: `python3 loja/gera.py` e `python3 loja/capturas.py`.

## Comandos
- `node tests/regras.test.js` (partidas entre robôs) · `python3 tests/jogar.py` (telas nos 2 idiomas e 5 tamanhos, anúncios falsos, Voltar, retomar). Dois aparelhos: `npx peerjs --port 9955 --host 127.0.0.1` e `PEER=9955 python3 tests/jogar.py`.
- `ANDROID_HOME=... bash tools/monta_android.sh` gera APK de teste e AAB sem assinatura (Capacitor 8, Android 16). Não subir para o Capacitor 9 sem Node 24 e android-37.
- `tools/assina_mac.command`: o Estevão assina no Mac dele. Nunca guardar chave ou senha no repositório.

## Falta para a loja
1. Conta AdMob: trocar os 2 IDs de TESTE (`www/anuncios.config.js` e `tools/prepara_android.py`), `teste:false`, e criar a mensagem de consentimento no painel do AdMob.
2. Testar em aparelho de verdade (desempenho, som, recorte da câmera, anúncio de teste).
3. Partida entre dois aparelhos usa o servidor gratuito do PeerJS (sem garantia de funcionamento); avaliar servidor próprio se o jogo crescer.
