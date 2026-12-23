/* Navy Battle / Batalha Naval — o que só existe no app: anúncios, consentimento, botão Voltar, convite e ajustes.
   No navegador (testes) os plug-ins não existem e tudo vira passagem direta. */
"use strict";
const APP=(()=>{
  const C=window.Capacitor, nativo=!!(C&&C.isNativePlatform&&C.isNativePlatform()), P=nativo?C.Plugins:{}, Ad=P.AdMob||window.__AdFalso||null;
  const VERSAO="1.0.0", PRIV="https://estevaolutz.github.io/lutz-lab/privacidade/";
  const ler=()=>{ try{ return JSON.parse(localStorage.getItem("bn2-anuncios"))||{}; }catch(e){ return {}; } }, gravar=o=>{ try{ localStorage.setItem("bn2-anuncios",JSON.stringify(o)); }catch(e){} };
  let pronto=false, pode=false, opcoes=false, aberto=null, carregando=false, pedido=null;
  async function consentir(){ if(!Ad) return;
    try{ let i=await Ad.requestConsentInfo(); if(i.isConsentFormAvailable&&i.status==="REQUIRED") i=await Ad.showConsentForm(); pode=!!i.canRequestAds; opcoes=i.privacyOptionsRequirementStatus==="REQUIRED"; }catch(e){ pode=false; }
    if(pode) await iniciar(); }
  async function iniciar(){ if(pedido) return pedido; return pedido=(async()=>{ try{
      await Ad.initialize({initializeForTesting:ANUNCIOS.teste,maxAdContentRating:"General"});
      Ad.addListener("interstitialAdDismissed",()=>fechar()); Ad.addListener("interstitialAdFailedToShow",()=>fechar()); carregar(); }catch(e){ pedido=null; } })(); }
  async function carregar(){ if(!Ad||!pode||pronto||carregando) return; carregando=true; try{ await Ad.prepareInterstitial({adId:ANUNCIOS.intersticial,isTesting:ANUNCIOS.teste}); pronto=true; }catch(e){ pronto=false; } carregando=false; }
  function fechar(){ const f=aberto; if(!f) return; aberto=null; if(SOM.ac&&!document.hidden) SOM.ac.resume(); f(); carregar(); }
  function cabe(){ const s=ler(); return pronto&&pode&&(s.fim||0)>ANUNCIOS.primeiraDepoisDe&&(s.fim-(s.no||0))>=ANUNCIOS.aCada&&Date.now()-(s.em||0)>=ANUNCIOS.intervalo*1e3; }
  // segue sempre: com anúncio, sem anúncio ou se ele falhar
  function anuncio(f){ if(aberto){ fechar(); return; }   // se dá para tocar no jogo, o anúncio já saiu da frente
    if(!G||G.phase!=="end"||!cabe()){ f(); return; } const s=ler(); s.no=s.fim; s.em=Date.now(); gravar(s); pronto=false; aberto=f; if(SOM.ac) SOM.ac.suspend();
    Ad.showInterstitial().catch(()=>fechar()); }
  function fimDePartida(){ const s=ler(); s.fim=(s.fim||0)+1; gravar(s); carregar(); }
  function idioma(l){ if(l===LANG) return; try{ localStorage.setItem("bn2-idioma",l); }catch(e){} location.reload(); }
  function ajustes(){
    sheet_(`<h2>${tr("Ajustes","Settings")}</h2><div class="cfg"><span>${tr("Idioma","Language")}</span><div class="seg"><button data-lang="pt" class="${LANG==="pt"?"on":""}">Português</button><button data-lang="en" class="${LANG==="en"?"on":""}">English</button></div></div>
      <h3>${tr("Privacidade","Privacy")}</h3><p>${tr("Seu nome, recordes e partidas ficam só neste aparelho. Na partida entre dois aparelhos, seu nome vai para o outro jogador por uma conexão pela internet. Os anúncios são do Google AdMob.","Your name, records and matches stay on this device only. When you play on two devices, your name is sent to the other player over the internet. Ads are provided by Google AdMob.")}</p>
      <p><a href="${PRIV}" target="_blank" rel="noopener">${tr("Política de privacidade","Privacy policy")}</a></p><p>${tr("Versão","Version")} ${VERSAO} · Lutz Lab</p>`,
      [[tr("Som","Sound"),"line",()=>{ setTimeout(soundSheet); }],...(opcoes?[[tr("Opções de anúncios","Ad privacy options"),"line",()=>{ Ad.showPrivacyOptionsForm().then(()=>consentir()).catch(()=>{}); }]]:[]),[tr("Fechar","Close"),"red"]]);
    document.querySelectorAll("#sheet-in [data-lang]").forEach(b=>b.onclick=()=>idioma(b.dataset.lang)); }
  function voltar(){ if(aberto){ fechar(); return; } const s=$("sheet");
    if(!s.hidden){ s.hidden=true; if(G&&G.phase==="end") $("b-result").hidden=false; return; }
    if(SCREEN==="s-home"){ if(P.App) P.App.minimizeApp(); return; }
    if(SCREEN==="s-lobby"){ leave(); return; } quit(); }
  if(P.App) P.App.addListener("backButton",voltar);
  const cv=()=>{ if(!nativo&&!window.__AdFalso) return; consentir(); };
  addEventListener("load",cv);
  return {anuncio,fimDePartida,ajustes,voltar,versao:VERSAO,share:P.Share?o=>P.Share.share(o):null,_:{cabe,carregar}};
})();
