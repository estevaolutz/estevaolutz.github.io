/* IDs do AdMob. Os de baixo são os IDs PÚBLICOS DE TESTE do Google: não rendem nada e não podem ir para a loja.
   Antes de publicar: trocar os dois (o do app também em tools/prepara_android.py) e pôr teste:false. */
const ANUNCIOS={ teste:true, appId:"ca-app-pub-3940256099942544~3347511713", intersticial:"ca-app-pub-3940256099942544/1033173712",
  primeiraDepoisDe:2,      // nenhum anúncio nas 2 primeiras partidas terminadas
  aCada:2,                 // depois, no máximo a cada 2 partidas
  intervalo:180 };         // e nunca com menos de 180 s entre dois
