/* Idioma: português no aparelho em português, inglês no resto; a escolha dos Ajustes vence. */
"use strict";
const LANG=(()=>{ try{ const v=localStorage.getItem("bn2-idioma"); if(v==="pt"||v==="en") return v; }catch(e){} return /^pt/i.test(navigator.language||"")?"pt":"en"; })();
const tr=(p,e)=>LANG==="en"?e:p;
document.documentElement.lang=LANG==="en"?"en":"pt-BR";
if(LANG==="en"){
  document.title="Navy Battle"; const $t=(s,v)=>{ const e=document.querySelector(s); if(!e) throw Error("idioma: "+s); e.innerHTML=v; }, $a=(s,k,v)=>{ const l=document.querySelectorAll(s); if(!l.length) throw Error("idioma: "+s); l.forEach(e=>e.setAttribute(k,v)); };
  $t(".hero h1","Navy<br>Battle"); $t("#resume b","Continue match"); document.querySelector(".fld").firstChild.data="Your name";
  $a("#name","placeholder","Commander"); $a("#name2","placeholder","2nd player's name"); $a("#code","placeholder","CODE"); $a("#code","aria-label","Room code"); $a("#seg-mode","aria-label","Match size"); $a(".snd,#h-snd","aria-label","Sound"); $a("[data-quit]","aria-label","Leave");
  $t('[data-m="rapida"]',"<b>Quick</b><span>8 × 10, 6 ships</span>"); $t('[data-m="classica"]',"<b>Classic</b><span>12 × 18, 13 ships</span>"); $t("#pw span","<b>Powers</b> sonar, torpedo and plane, one of each per match");
  const h=document.querySelectorAll(".home h2"); ["Against the computer","Two players, one device","Two devices"].forEach((t,i)=>h[i].textContent=t);
  $t("#b-local","Play"); $t("#b-create","Create room"); $t("#b-join","Join"); $t("#b-help","How to play"); $t("#b-medals","Medals"); $t("#b-cfg","Settings");
  $t("#s-lobby h2","Room created"); $t("#lobby-t","Waiting for the other player to join…"); $t("#b-share","Send invite"); $t("#b-copy","Copy link"); $t("#b-cancel","Cancel");
  $t("#p-title","Place your fleet"); $a("#c-place","aria-label","Your sea, for placing ships"); $t("#b-rot","Rotate"); $t("#b-rand","Random"); $t("#b-clear","Clear"); $t("#b-ready","Ready for battle");
  $a("#c-sea","aria-label","Enemy waters. Arrows move the target, Enter fires."); $a("#c-mine","aria-label","Your fleet"); $t("#mine-t","Your fleet"); $t(".own small","Your fleet"); $t("#b-fire","<b>Fire!</b><span id=\"aim-t\">Pick a target</span>"); $t("#b-result","See result");
  $t("#curtain small","Pass the device to"); $t("#recon h2","Reconnecting…"); $t("#recon [data-quit]","Leave the match");
}
