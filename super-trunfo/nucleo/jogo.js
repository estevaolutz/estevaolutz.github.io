/* Super Trunfo das Mitologias — o jogo: menus, motor das rodadas, computador, mesa, rede, entrada (toque, mouse, teclado, joystick).
   Comum a todas as mitologias; precisa de baralho.js, mitologias.js, carta.js e som.js carregados antes.
   Chaves de localStorage (não renomear: são os dados salvos de quem já joga): st-estilo, st-som, st-nome, st-vit, st-der, st-vol-mus, st-vol-sfx. */
const $ = id => document.getElementById(id);
const PREFIXO = "supertrunfo-" + BARALHO.id + "-estevao-v1-";
const POR_COD = Object.fromEntries(CARTAS.map(c => [c.cod, c]));
const NOMES_BOT = BARALHO.bots;
const Som = window.SomTrunfo; Som.cor = BARALHO.id;
const NAV = {ligada:false, pad:false};   // navegação por teclado/joystick ligada; joystick em uso
const CALMO = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- preferências ---------- */
const P = {
  get(k, d){ try{ const v = localStorage.getItem(k); return v === null ? d : v; }catch(e){ return d; } },
  set(k, v){ try{ localStorage.setItem(k, v); }catch(e){} }
};
let ESTILO = P.get("st-estilo", "original"); if(!["original","faixa","nobre"].includes(ESTILO)) ESTILO = ESTILO === "anfora" ? "faixa" : ESTILO === "marmore" ? "nobre" : "original";
ESTILOS.forEach(e => $("est").insertAdjacentHTML("beforeend", `<option value="${e.k}">${e.n}</option>`));
$("est").value = ESTILO;
function mudarEstilo(k){ ESTILO = k; P.set("st-estilo", k); $("est").value = k; redesenhar(); }
$("est").onchange = () => mudarEstilo($("est").value);
function pintarSom(){ $("som").textContent = Som.vol.mudo ? "🔇" : "🔊"; const b = $("bt-mudo"); if(b) b.textContent = Som.vol.mudo ? "🔇 Som desligado" : "🔊 Som ligado"; }
function alternarMudo(){ Som.volumes({mudo: !Som.vol.mudo}); pintarSom(); if(!Som.vol.mudo) Som.tocar("botao"); }
$("som").onclick = alternarMudo; pintarSom();
$("nome").value = P.get("st-nome", "");
$("nome").onchange = () => P.set("st-nome", $("nome").value.trim());
function meuNome(){ return ($("nome").value.trim() || "Você").slice(0, 14); }

document.querySelectorAll(".opc").forEach(g => g.addEventListener("click", e => {
  const b = e.target.closest("button"); if(!b) return;
  g.querySelectorAll("button").forEach(x => x.classList.toggle("sel", x === b));
}));
const opcao = id => $(id).querySelector(".sel").dataset.v;

/* ---------- telas ---------- */
function telaAtiva(){ const t = document.querySelector(".tela.ativa"); return t ? t.id : ""; }
function mostrar(id){
  document.querySelectorAll(".tela").forEach(t => t.classList.toggle("ativa", t.id === id));
  document.body.classList.toggle("jogando", id === "s-jogo");
  Som.emJogo(id === "s-jogo");
  window.scrollTo(0, 0);
  if(NAV.ligada) setTimeout(focoPadrao, 30);
  pintarDicas();
}
function irInicio(){
  if(J.ativo){ perguntar("Sair da partida?", "Sair", () => { encerrarPartida(); mostrar("s-inicio"); }); return; }
  encerrarPartida(); mostrar("s-inicio");
}
function toast(t, ms=2200){ const el = $("toast"); el.textContent = t; el.classList.add("on"); clearTimeout(toast.h); toast.h = setTimeout(() => el.classList.remove("on"), ms); }
// volta = o que o Esc / Círculo fazem com a janela aberta (padrão: fechar)
let MODAL_VOLTA = null;
function modal(html, volta){
  $("modal-in").innerHTML = html; $("modal").classList.add("on"); MODAL_VOLTA = volta || fecharModal;
  $("modal-in").scrollTop = 0;
  if(NAV.ligada) setTimeout(focoPadrao, 30);
}
function fecharModal(){ $("modal").classList.remove("on"); MODAL_VOLTA = null; if(NAV.ligada) setTimeout(focoPadrao, 30); }
function modalAberto(){ return $("modal").classList.contains("on"); }
$("modal").addEventListener("click", e => { if(e.target.id === "modal" && MODAL_VOLTA) MODAL_VOLTA(); });
let SIM = null;
function perguntar(txt, sim, fn){
  SIM = () => { fecharModal(); fn(); };
  modal(`<h2>${txt}</h2><button class="bt ouro" onclick="SIM()">${sim}</button><button class="bt" onclick="fecharModal()">Continuar jogando</button>`);
}
function vibrar(ms){ try{ navigator.vibrate && navigator.vibrate(ms); }catch(e){} }

// som dos botões da interface (os sons da mesa são tocados pelo próprio jogo)
document.addEventListener("click", e => {
  const b = e.target.closest("button, a.bt, .mitos a, .grade .carta"); if(!b || b.closest("#mesa") || b.id === "som" || b.id === "bt-mudo") return;
  Som.tocar(/←|Sair|Fechar|Cancelar|Menu|Continuar/.test(b.textContent) ? "volta" : "botao");
});

/* ---------- motor do jogo (roda no aparelho que comanda) ---------- */
function embaralhar(a){ for(let i = a.length - 1; i > 0; i--){ const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

function comparar(c0, c1, k){
  if(c0.superTrunfo && !c1.desafiante) return {v:0, motivo:"trunfo"};
  if(c1.superTrunfo && !c0.desafiante) return {v:1, motivo:"trunfo"};
  if(c0[k] > c1[k]) return {v:0, motivo:"atr"};
  if(c1[k] > c0[k]) return {v:1, motivo:"atr"};
  return {v:-1, motivo:"empate"};
}

const MOTOR = {
  novo(maxRodadas){
    const ids = embaralhar(CARTAS.map(c => c.cod));
    this.maos = [[], []]; ids.forEach((id, i) => this.maos[i % 2].push(id));
    this.monte = []; this.vez = Math.random() < .5 ? 0 : 1; this.rodada = 0; this.max = +maxRodadas || 0;
    this.fase = "escolha"; this.rev = null; this.fim = null;
  },
  escolher(j, k){
    if(this.fase !== "escolha" || this.vez !== j || !ATRIBUTOS.some(a => a.k === k)) return false;
    const a = this.maos[0].shift(), b = this.maos[1].shift();
    const r = comparar(POR_COD[a], POR_COD[b], k);
    if(r.v >= 0){
      const ganhou = r.v === 0 ? [a, b] : [b, a];
      this.maos[r.v].push(...ganhou, ...this.monte);
      this.levou = this.monte.length; this.monte = []; this.vez = r.v;
    } else { this.monte.push(a, b); this.levou = 0; }
    this.rodada++;
    this.rev = {cartas:[a, b], k, v:r.v, motivo:r.motivo, escolheu:j, levou:this.levou};
    this.fase = "revela";
    const n0 = this.maos[0].length, n1 = this.maos[1].length;
    if(n0 === 0 || n1 === 0 || (this.max && this.rodada >= this.max) || this.rodada >= 400){
      const vencedor = n0 > n1 ? 0 : n1 > n0 ? 1 : -1;
      this.fimPendente = {v:vencedor, n:[n0, n1]};
    } else this.fimPendente = null;
    return true;
  },
  proxima(){
    if(this.fase !== "revela") return false;
    if(this.fimPendente){ this.fase = "fim"; this.fim = this.fimPendente; }
    else { this.fase = "escolha"; this.rev = null; }
    return true;
  },
  vista(i){
    const j = 1 - i, r = this.rev;
    return {
      fase:this.fase, rodada:this.rodada, max:this.max, monte:this.monte.length,
      eu:{n:this.maos[i].length, topo:this.maos[i][0] || null},
      adv:{n:this.maos[j].length},
      minhaVez:this.vez === i,
      rev: r ? {eu:r.cartas[i], adv:r.cartas[j], k:r.k, motivo:r.motivo, levou:r.levou,
        res: r.v === -1 ? "empate" : (r.v === i ? "ganhou" : "perdeu"), euEscolhi:r.escolheu === i} : null,
      fim: this.fim ? {res: this.fim.v === -1 ? "empate" : (this.fim.v === i ? "ganhou" : "perdeu"), eu:this.fim.n[i], adv:this.fim.n[j]} : null
    };
  }
};

/* ---------- computador ----------
   Medido em testes/simula.js (milhares de partidas): quem escolhe sempre o maior número da carta vence o fácil em ~4 de 5 partidas,
   empata com o médio e perde um pouco mais da metade para o difícil. Nenhum nível olha a carta do jogador. */
const BOT = {
  nivel:"medio",
  maior(c){
    const max = Math.max(...ATRIBUTOS.map(a => c[a.k]));
    const op = ATRIBUTOS.filter(a => c[a.k] === max); return op[Math.floor(Math.random() * op.length)].k;
  },
  // o atributo com mais chance de vencer contra um conjunto de cartas (empate vale um pouco menos que meia vitória: as cartas ficam em jogo)
  melhor(c, contra){
    let melhor = null, pm = -1;
    ATRIBUTOS.forEach(a => {
      let p = 0;
      contra.forEach(o => { if(o.cod === c.cod) return; const r = comparar(c, o, a.k); p += r.v === 0 ? 1 : r.v < 0 ? .45 : 0; });
      p += Math.random() * .01; if(p > pm){ pm = p; melhor = a.k; }
    });
    return melhor;
  },
  escolher(cod){
    const c = POR_COD[cod];
    // fácil: quase sempre o maior número, mas de vez em quando chuta
    if(this.nivel === "facil") return Math.random() < .8 ? this.maior(c) : ATRIBUTOS[Math.floor(Math.random() * ATRIBUTOS.length)].k;
    // médio: o maior número; às vezes pensa no baralho todo
    if(this.nivel === "medio") return Math.random() < .85 ? this.maior(c) : this.melhor(c, CARTAS);
    // difícil: conta as cartas — sabe quais ainda estão com o jogador (não a ordem) e escolhe o que mais vence contra elas
    return this.melhor(c, MOTOR.maos[0].map(k => POR_COD[k]));
  }
};

/* ---------- estado da partida neste aparelho ---------- */
const J = {ativo:false, modo:null, host:false, nomeAdv:"", vista:null, timer:null, botT:null, revistaRod:-1, denovoEu:false, denovoAdv:false, seq:0, foco:0, passos:[]};

function iniciarSolo(){
  P.set("st-nome", $("nome").value.trim());
  BOT.nivel = opcao("opc-nivel");
  Object.assign(J, {ativo:true, modo:"solo", host:true, nomeAdv:NOMES_BOT[BOT.nivel], revistaRod:-1, vista:null});
  MOTOR.novo(opcao("opc-modo-solo"));
  mostrar("s-jogo"); Som.tocar("embaralhar"); atualizar();
}

// o aparelho que comanda chama isto depois de cada mudança
function atualizar(){
  const v = MOTOR.vista(0);
  desenharJogo(v);
  if(J.modo === "online") enviar({t:"vista", v:MOTOR.vista(1), nome:meuNome()});
  clearTimeout(J.timer); clearTimeout(J.botT);
  if(MOTOR.fase === "revela") J.timer = setTimeout(() => { if(MOTOR.proxima()) atualizar(); }, MOTOR.rev.motivo === "trunfo" ? 6200 : 5000);
  if(J.modo === "solo" && MOTOR.fase === "escolha" && MOTOR.vez === 1){
    J.botT = setTimeout(() => { if(MOTOR.escolher(1, BOT.escolher(MOTOR.maos[1][0]))) atualizar(); }, 1300 + Math.random() * 800);
  }
}

function escolherAtributo(k){
  const v = J.vista; if(!v || v.fase !== "escolha" || !v.minhaVez || J.saindo) return;
  J.foco = Math.max(0, ATRIBUTOS.findIndex(a => a.k === k));
  Som.tocar("escolha");
  if(J.host){ if(MOTOR.escolher(0, k)) atualizar(); }
  else { enviar({t:"escolha", k}); J.vista.minhaVez = false; $("aviso").textContent = "…"; $("c-eu").querySelectorAll("li").forEach(li => { li.onclick = null; li.classList.toggle("marcado", li.dataset.k === k); }); }
}
function pedirProxima(){
  if(!J.vista || J.vista.fase !== "revela") return;
  if(J.host){ clearTimeout(J.timer); if(MOTOR.proxima()) atualizar(); }
  else enviar({t:"proxima"});
}

/* ---------- desenho da mesa ---------- */
function plural(n, s){ return n + " " + s + (n === 1 ? "" : "s"); }
function nomeAtr(k){ return ATRIBUTOS.find(a => a.k === k).n; }
function misturaCor(hex, base, p){   // p de hex sobre base
  const h = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16)), a = h(hex), b = h(base);
  return "#" + a.map((x, i) => Math.round(x * p + b[i] * (1 - p)).toString(16).padStart(2, "0")).join("");
}
{ const cor = /^#[0-9a-f]{6}$/i.test(BARALHO.versoCor || "") ? BARALHO.versoCor : "#1d3f8f";
  $("mesa").style.setProperty("--verso-cor", cor); $("mesa").style.setProperty("--mesa-cor", misturaCor(cor, "#1a1510", .34)); }
if(!$("clarao")) document.body.insertAdjacentHTML("beforeend", '<div id="clarao"></div>');

function depois(ms, fn){ const s = J.seq; J.passos.push(setTimeout(() => { if(s === J.seq) fn(); }, CALMO ? 0 : ms)); }
function pintarPlacar(eu, adv, monte, v){
  const set = (id, n) => { const el = $(id); if(el.textContent !== String(n)){ el.textContent = n; el.classList.remove("pulsa"); void el.offsetWidth; el.classList.add("pulsa"); } };
  set("n-eu", eu); set("n-adv", adv);
  const tot = Math.max(1, eu + adv + monte);
  $("cabo-eu").style.width = (100 * eu / tot) + "%"; $("cabo-monte").style.width = (100 * monte / tot) + "%";
  $("n-rodada").textContent = (v.rodada + (v.fase === "escolha" ? 1 : 0)) + (v.max ? "/" + v.max : "");
  $("rodada").textContent = monte ? "monte: " + monte : "rodada";
  $("pl-meio").classList.toggle("tem-monte", !!monte);
}
function pilha(id, n){ $(id).dataset.p = n >= 4 ? 2 : n >= 2 ? 1 : 0; }

function desenharJogo(v){
  const ant = J.vista; J.vista = v;
  J.seq++; J.passos.forEach(clearTimeout); J.passos = []; J.saindo = false;
  // as cartas da rodada anterior vão para quem ganhou (ou para o monte) antes de a nova rodada aparecer
  if(!CALMO && ant && ant.fase === "revela" && ant.rev && v.fase !== "revela" && $("c-eu").firstElementChild && $("s-jogo").classList.contains("ativa")){
    const cl = ant.rev.res === "ganhou" ? "vai-eu" : ant.rev.res === "perdeu" ? "vai-adv" : "vai-monte";
    ["c-eu", "c-adv"].forEach(id => { const el = $(id).firstElementChild; if(el){ el.classList.remove("ganhadora", "perdedora", "trunfo-vence", "entra-vira"); el.classList.add(cl); } });
    $("bt-prox").style.display = "none"; J.saindo = true;
    depois(330, () => { J.saindo = false; desenhar(v, true); });
    return;
  }
  desenhar(v, true);
}

// animar = false quando é só redesenho (troca de visual): mostra o estado final, sem sons
function desenhar(v, animar){
  const mesa = $("mesa");
  $("nm-eu").textContent = meuNome(); $("nm-adv").textContent = J.nomeAdv || "Adversário";
  $("q-adv").textContent = J.nomeAdv || "Adversário";
  $("pl-eu").classList.toggle("vez", v.fase === "escolha" && v.minhaVez);
  $("pl-adv").classList.toggle("vez", v.fase === "escolha" && !v.minhaVez);
  $("bt-prox").style.display = v.fase === "revela" ? "block" : "none";
  $("s-jogo").classList.toggle("revela", v.fase === "revela");
  const aviso = $("aviso");

  if(v.fase === "escolha"){
    aviso.className = "";
    mesa.className = "mesa fase-escolha";
    pintarPlacar(v.eu.n, v.adv.n, v.monte, v);
    $("c-eu").innerHTML = v.eu.topo ? htmlCarta(POR_COD[v.eu.topo], ESTILO, {escolhivel:v.minhaVez}) : "";
    $("c-adv").innerHTML = htmlVerso(ESTILO);
    pilha("c-eu", v.eu.n); pilha("c-adv", v.adv.n);
    $("duelo").innerHTML = "";
    const minha = $("c-eu").firstElementChild;
    if(animar && minha){ minha.classList.add("chega"); Som.tocar("carta", -.35); }
    if(v.minhaVez){
      aviso.className = "eu"; aviso.textContent = "Sua vez: escolha o atributo mais forte da sua carta"; if(animar) vibrar(15);
      $("c-eu").querySelectorAll("li").forEach((li, i) => { li.tabIndex = 0; li.setAttribute("role", "button"); li.onclick = () => escolherAtributo(li.dataset.k); });
    } else aviso.textContent = `Vez de ${J.nomeAdv || "Adversário"}… escolhendo um atributo`;
    if(NAV.ligada && !modalAberto()) focoPadrao();
  }
  else if(v.fase === "revela" && v.rev){
    const r = v.rev, ce = POR_COD[r.eu], ca = POR_COD[r.adv], st = POR_COD[BARALHO.superTrunfo];
    const nova = animar && J.revistaRod !== v.rodada;
    mesa.className = "mesa fase-revela";
    pilha("c-eu", 0); pilha("c-adv", 0);
    const adv = J.nomeAdv || "Adversário";
    const quem = r.euEscolhi ? "Você escolheu" : `${adv} escolheu`;
    const trunfo = r.motivo === "trunfo", desafio = !trunfo && ((ce.superTrunfo && ca.desafiante) || (ca.superTrunfo && ce.desafiante));
    const linha = li => { li.classList.remove("bate"); void li.offsetWidth; li.classList.add("bate"); };
    const marcados = () => document.querySelectorAll("#mesa li.marcado");
    const cls = x => r.res === "empate" ? "e" : (r.res === "ganhou") === (x === "eu") ? "v" : "d";

    const passoFrente = () => {   // a carta do adversário aparece
      $("c-adv").innerHTML = htmlCarta(ca, ESTILO, {marcar:r.k});
      if(nova) $("c-adv").firstElementChild.classList.add("entra-vira");
    };
    const passoNumeros = final => {   // os dois números lado a lado
      let h;
      if(trunfo) h = `<span class="st">⚡ ${esc(st.nome.toUpperCase())} · SUPER TRUNFO</span><small>Vence qualquer carta que não seja Desafiante, sem comparar atributos.</small>`;
      else h = `<span class="at">${nomeAtr(r.k)}</span><b class="n ${final ? cls("eu") : ""}">${ce[r.k]}</b><span class="x">×</span><b class="n ${final ? cls("adv") : ""}">${ca[r.k]}</b>`
        + (desafio ? `<small>⚡ ${esc((ce.desafiante ? ce : ca).nome)} é Desafiante: contra ${esc(st.nome)}, vale o atributo.</small>` : "");
      $("duelo").innerHTML = h;
      if(nova && !final){ marcados().forEach(linha); if(!trunfo) Som.tocar("comparar"); }
    };
    const passoResultado = () => {
      passoNumeros(true);
      pintarPlacar(v.eu.n, v.adv.n, v.monte, v);
      const extra = r.levou ? ` e leva o monte (+${r.levou})` : "";
      const conta = trunfo ? `${st.nome} é o Super Trunfo` : `${quem} ${nomeAtr(r.k)}: ${ce[r.k]} contra ${ca[r.k]}`;
      const eEu = $("c-eu").firstElementChild, eAdv = $("c-adv").firstElementChild;
      if(r.res === "ganhou"){ aviso.className = trunfo ? "trunfo" : "ganhou"; aviso.textContent = `${conta}. Você ganhou a rodada${extra}!`; eEu.classList.add(trunfo ? "trunfo-vence" : "ganhadora"); eAdv.classList.add("perdedora"); }
      else if(r.res === "perdeu"){ aviso.className = "perdeu"; aviso.textContent = `${conta}. ${adv} ganhou a rodada${extra}.`; eAdv.classList.add(trunfo ? "trunfo-vence" : "ganhadora"); eEu.classList.add("perdedora"); }
      else { aviso.className = ""; aviso.textContent = `${conta}. Empate! As duas cartas vão para o monte.`; }
      if(nova){
        J.revistaRod = v.rodada;
        if(trunfo){ Som.tocar("trunfo", r.res === "ganhou"); const c = $("clarao"); c.classList.remove("on"); void c.offsetWidth; c.classList.add("on"); }
        else Som.tocar(r.res);
        if(r.levou) depois(520, () => Som.tocar("monte", r.levou + 2, r.res === "ganhou" ? -.5 : .5));
        vibrar(trunfo ? [40, 50, 90] : r.res === "ganhou" ? [30, 40, 30] : 60);
      }
      if(NAV.ligada && !modalAberto()) focoPadrao();
    };

    $("c-eu").innerHTML = htmlCarta(ce, ESTILO, {marcar:r.k});
    if(!nova){ passoFrente(); passoResultado(); return; }
    // rodada nova: verso → vira → números → resultado
    aviso.className = ""; aviso.textContent = `${quem} ${nomeAtr(r.k)}…`;
    $("duelo").innerHTML = trunfo || CALMO ? "" : `<span class="at">${nomeAtr(r.k)}</span><b class="n">${ce[r.k]}</b><span class="x">×</span><b class="n">?</b>`;
    $("c-adv").innerHTML = htmlVerso(ESTILO); $("c-adv").firstElementChild.classList.add("sai-vira");
    Som.tocar("virada", .35);
    depois(200, passoFrente);
    if(desafio) depois(430, () => Som.tocar("desafio"));
    depois(desafio ? 1050 : 560, () => passoNumeros(false));
    depois(desafio ? 1500 : trunfo ? 700 : 1000, passoResultado);
  }
  else if(v.fase === "fim" && v.fim){
    const f = v.fim, adv = J.nomeAdv || "Adversário";
    pintarPlacar(f.eu, f.adv, v.monte, v);
    const tit = f.res === "ganhou" ? "Você venceu!" : f.res === "perdeu" ? `${esc(adv)} venceu` : "Empate!";
    const ic = f.res === "ganhou" ? "🏆" : f.res === "perdeu" ? "🏛️" : "⚖️";
    if(J.fimVisto !== v.rodada){
      J.fimVisto = v.rodada; J.denovoEu = J.denovoAdv = false; Som.tocar("fim", f.res);
      if(f.res === "ganhou") P.set("st-vit", +P.get("st-vit", 0) + 1); else if(f.res === "perdeu") P.set("st-der", +P.get("st-der", 0) + 1);
    }
    const sair = () => { fecharModal(); J.ativo = false; irInicio(); };
    modal(`<div class="ic">${ic}</div><h2>${tit}</h2>
      <p>Cartas no fim: <b>${esc(meuNome())} ${f.eu}</b> × <b>${esc(adv)} ${f.adv}</b>${v.monte ? ` (monte: ${v.monte})` : ""}</p>
      <p>Foram ${v.rodada} rodadas. Seu histórico neste aparelho: ${plural(+P.get("st-vit", 0), "vitória")}, ${plural(+P.get("st-der", 0), "derrota")}.</p>
      <button class="bt ouro" onclick="jogarDeNovo()">Jogar de novo</button>
      <button class="bt" onclick="fecharModal();J.ativo=false;irInicio()">Menu</button>`, sair);
  }
}

function jogarDeNovo(){
  fecharModal(); J.fimVisto = -1;
  if(J.modo === "solo"){ MOTOR.novo(MOTOR.max); J.revistaRod = -1; J.vista = null; Som.tocar("embaralhar"); atualizar(); return; }
  J.denovoEu = true; enviar({t:"denovo"});
  if(J.host) talvezReiniciar(); else toast("Esperando " + J.nomeAdv + " aceitar…");
}
function talvezReiniciar(){
  if(J.host && J.denovoEu && J.denovoAdv){ J.denovoEu = J.denovoAdv = false; MOTOR.novo(MOTOR.max); J.revistaRod = -1; J.vista = null; fecharModal(); Som.tocar("embaralhar"); atualizar(); }
  else if(J.host && J.denovoEu) toast("Esperando " + J.nomeAdv + " aceitar…");
}

function sairJogo(){ perguntar("Sair da partida?", "Sair", () => { J.ativo = false; encerrarPartida(); mostrar("s-inicio"); }); }
function encerrarPartida(){
  clearTimeout(J.timer); clearTimeout(J.botT); J.seq++; J.passos.forEach(clearTimeout); J.passos = [];
  if(J.modo === "online") sairOnline(true);
  J.ativo = false; J.modo = null; J.vista = null; fecharModal();
}

function redesenhar(){
  montarLeque();
  if($("s-galeria").classList.contains("ativa")) desenharGaleria();
  if(J.vista && $("s-jogo").classList.contains("ativa")){
    J.seq++; J.passos.forEach(clearTimeout); J.passos = []; J.saindo = false;
    if(J.vista.fase === "revela") J.revistaRod = J.vista.rodada;   // a troca de visual no meio da virada mostra logo o resultado
    if(J.vista.fase !== "fim") desenhar(J.vista, false);
  }
  montarDesafiantes();
}

/* ---------- rede (PeerJS, como na Batalha Naval) ---------- */
const R = {peer:null, conn:null, saindo:false};
function setRede(on, txt){ const el = $("rede"); el.style.display = "flex"; el.classList.toggle("on", on); el.querySelector("span").textContent = txt; }
function novoPeer(id){
  return new Peer(id, {debug:0, config:{iceServers:[
    {urls:"stun:stun.l.google.com:19302"}, {urls:"stun:stun1.l.google.com:19302"},
    {urls:"turn:eu-0.turn.peerjs.com:3478", username:"peerjs", credential:"peerjsp"},
    {urls:"turn:us-0.turn.peerjs.com:3478", username:"peerjs", credential:"peerjsp"},
  ]}});
}
function gerarCodigo(){ const a = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; let s = ""; for(let i = 0; i < 4; i++) s += a[Math.floor(Math.random() * a.length)]; return s; }
function enviar(m){ if(R.conn && R.conn.open) R.conn.send(m); }

function criarSala(t=0){
  if(typeof Peer === "undefined"){ toast("Sem internet para o modo online"); return; }
  P.set("st-nome", $("nome").value.trim());
  sairOnline(true); R.saindo = false;
  Object.assign(J, {modo:"online", host:true, maxOn:opcao("opc-modo-on")});
  const cod = gerarCodigo(); setRede(false, "conectando…");
  const p = novoPeer(PREFIXO + cod); R.peer = p;
  p.on("open", () => { $("cod-sala").textContent = cod; $("sala-msg").textContent = "Esperando o outro jogador entrar…"; mostrar("s-sala"); setRede(false, "sala " + cod); });
  p.on("connection", c => {
    if(R.conn && R.conn.open){ c.on("open", () => { c.send({t:"cheia"}); setTimeout(() => c.close(), 400); }); return; }
    ligar(c);
  });
  p.on("error", e => { if(e.type === "unavailable-id" && t < 5){ p.destroy(); criarSala(t + 1); return; } erroRede(e); });
  p.on("disconnected", () => { try{ p.reconnect(); }catch(e){} });
}
function entrarSala(cod){
  cod = (cod || "").toUpperCase().trim();
  if(cod.length !== 4){ toast("O código tem 4 letras"); return; }
  if(typeof Peer === "undefined"){ toast("Sem internet para o modo online"); return; }
  P.set("st-nome", $("nome").value.trim());
  sairOnline(true); R.saindo = false;
  Object.assign(J, {modo:"online", host:false});
  setRede(false, "conectando…"); toast("Procurando a sala " + cod + "…");
  const p = novoPeer(); R.peer = p;
  p.on("open", () => {
    const c = p.connect(PREFIXO + cod, {reliable:true}); ligar(c);
    setTimeout(() => { if(!(R.conn && R.conn.open) && !R.saindo) aviso("🔎", "Sala não encontrada", "Confira o código ou peça para o outro jogador criar a sala de novo."); }, 12000);
  });
  p.on("error", e => { if(e.type === "peer-unavailable"){ aviso("🔎", "Sala não encontrada", "Confira o código " + cod + "."); return; } erroRede(e); });
}
function ligar(c){
  R.conn = c;
  c.on("open", () => {
    setRede(true, "conectado");
    enviar({t:"oi", nome:meuNome()});
    if(J.host){ Object.assign(J, {ativo:true, revistaRod:-1}); MOTOR.novo(J.maxOn); mostrar("s-jogo"); setTimeout(atualizar, 300); }
  });
  c.on("data", aoReceber);
  c.on("close", () => { setRede(false, "desconectado"); if(!R.saindo && J.modo === "online"){ J.ativo = false; aviso("📡", "Conexão perdida", (J.nomeAdv || "O outro jogador") + " saiu ou a internet caiu."); } });
}
function aoReceber(m){
  switch(m.t){
    case "cheia": aviso("🚫", "Sala cheia", "Essa sala já tem dois jogadores."); break;
    case "oi": J.nomeAdv = String(m.nome || "Adversário").slice(0, 14); if(J.host) toast(J.nomeAdv + " entrou!"); break;
    case "vista": // convidado recebe o estado
      if(!J.host){
        if(m.nome) J.nomeAdv = String(m.nome).slice(0, 14);
        if(!J.ativo){ J.ativo = true; J.revistaRod = -1; mostrar("s-jogo"); }
        if(m.v.fase === "escolha" && J.vista && J.vista.fase === "fim") fecharModal();
        desenharJogo(m.v);
      } break;
    case "escolha": if(J.host && MOTOR.escolher(1, m.k)) atualizar(); break;
    case "proxima": if(J.host){ clearTimeout(J.timer); if(MOTOR.proxima()) atualizar(); } break;
    case "denovo": J.denovoAdv = true; if(J.host) talvezReiniciar(); if(!J.denovoEu) toast(J.nomeAdv + " quer jogar de novo!"); break;
  }
}
function aviso(ic, t, txt){ modal(`<div class="ic">${ic}</div><h2>${t}</h2><p>${txt}</p><button class="bt ouro" onclick="fecharModal();encerrarPartida();mostrar('s-inicio')">OK</button>`); }
function erroRede(e){ console.warn(e); if(R.saindo) return; aviso("⚠️", "Erro de conexão", "Não deu para conectar (" + (e.type || e) + "). Verifique a internet e tente de novo."); }
function sairOnline(silencioso){
  R.saindo = true;
  try{ R.conn && R.conn.close(); }catch(e){} try{ R.peer && R.peer.destroy(); }catch(e){}
  R.conn = R.peer = null; $("rede").style.display = "none";
  if(!silencioso) mostrar("s-online");
}

/* ---------- galeria ---------- */
let FILTRO = "todas";
function abrirGaleria(){ mostrar("s-galeria"); desenharGaleria(); }
function desenharGaleria(){
  const fs = [["todas", "Todas (" + CARTAS.length + ")"], ...Object.entries(GRUPOS).map(([k, g]) => [k, g.n])];
  $("filtros").innerHTML = fs.map(([k, n]) => `<button data-k="${k}" class="${k === FILTRO ? "sel" : ""}">${n}</button>`).join("");
  $("filtros").querySelectorAll("button").forEach(b => b.onclick = () => { FILTRO = b.dataset.k; desenharGaleria(); });
  const lista = FILTRO === "todas" ? CARTAS : CARTAS.filter(c => c.grupo === FILTRO);
  $("grade").innerHTML = lista.map(c => htmlCarta(c, ESTILO)).join("");
  $("grade").querySelectorAll(".carta").forEach(el => el.onclick = () => verCarta(el.dataset.cod));
}
function paginaFonte(c){
  if(!c.img.startsWith("https://commons.wikimedia.org")) return "";
  const f = decodeURIComponent(c.img.split("Special:FilePath/")[1].split("?")[0]);
  return `<a href="https://commons.wikimedia.org/wiki/File:${encodeURIComponent(f)}" target="_blank" rel="noopener">ver no Wikimedia Commons</a>`;
}
function verCarta(cod){
  const c = POR_COD[cod], g = GRUPOS[c.grupo];
  const extra = c.superTrunfo ? "<p><b>⚡ Super Trunfo:</b> vence qualquer carta, exceto os Desafiantes.</p>"
    : c.desafiante ? "<p><b>⚡ Desafiante:</b> contra o Super Trunfo (" + POR_COD[BARALHO.superTrunfo].nome + "), vale o atributo escolhido.</p>" : "";
  modal(`<div class="grande">${htmlCarta(c, ESTILO)}</div>
    <p><b>${c.cod} · ${c.nome}</b> — ${g.n}</p><p>${c.mito}</p>${extra}
    <p class="creditos">Imagem: ${c.obra} ${paginaFonte(c)}</p>
    <button class="bt" onclick="fecharModal()">Fechar</button>`);
}

/* ---------- início, regras, créditos ---------- */
function montarLeque(){
  $("leque").innerHTML = BARALHO.leque.map(k => htmlCarta(POR_COD[k], ESTILO)).join("");
}
function montarDesafiantes(){
  $("regras-des").innerHTML = [BARALHO.superTrunfo, ...BARALHO.desafiantes].map(k => htmlCarta(POR_COD[k], ESTILO)).join("");
}
$("regras-grupos").innerHTML = "Grupos: " + Object.entries(GRUPOS).map(([k, g]) => `<b style="color:${g.cor}">${k} · ${g.n}</b>`).join(", ") + ".";
$("mitos").innerHTML = MITOLOGIAS.map(m => `<a href="${m.url}" class="${m.id === BARALHO.id ? "atual" : ""}">${m.simbolo} ${m.n}<small>${m.d}</small></a>`).join("");
$("lista-creditos").innerHTML = CARTAS.filter(c => c.img.startsWith("https://")).map(c => `<div>${c.cod} ${c.nome}: ${c.obra} — ${paginaFonte(c)}</div>`).join("");
montarLeque(); montarDesafiantes();
$("cod-in").addEventListener("keydown", e => { if(e.key === "Enter") entrarSala($("cod-in").value); });
// entrar direto por link: ?sala=ABCD
const qs = new URLSearchParams(location.search);
if(qs.get("sala")){ $("cod-in").value = qs.get("sala"); mostrar("s-online"); }

/* ---------- opções: visual, volumes, tela cheia ---------- */
function abrirOpcoes(){
  const pc = v => Math.round(v * 100);
  const cheia = document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen;
  modal(`<h2>Opções</h2>
    <label class="rot">Visual das cartas</label>
    <div class="opc" id="opc-estilo">${ESTILOS.map(e => `<button data-v="${e.k}" class="${e.k === ESTILO ? "sel" : ""}">${e.n}</button>`).join("")}</div>
    <label class="rot" for="v-mus">Música</label>
    <div class="vol"><input type="range" id="v-mus" min="0" max="100" step="5" value="${pc(Som.vol.mus)}"><output id="o-mus">${pc(Som.vol.mus)}%</output></div>
    <label class="rot" for="v-sfx">Efeitos</label>
    <div class="vol"><input type="range" id="v-sfx" min="0" max="100" step="5" value="${pc(Som.vol.sfx)}"><output id="o-sfx">${pc(Som.vol.sfx)}%</output></div>
    <button class="bt" id="bt-mudo" onclick="alternarMudo()"></button>
    ${cheia ? '<button class="bt" onclick="telaCheia()">⛶ Tela cheia<small>no teclado: tecla F</small></button>' : ""}
    <button class="bt ouro" onclick="fecharModal()">Fechar</button>`);
  pintarSom();
  $("opc-estilo").addEventListener("click", e => { const b = e.target.closest("button"); if(!b) return; $("opc-estilo").querySelectorAll("button").forEach(x => x.classList.toggle("sel", x === b)); mudarEstilo(b.dataset.v); });
  $("v-mus").oninput = () => { Som.volumes({mus: $("v-mus").value / 100}); $("o-mus").textContent = $("v-mus").value + "%"; };
  let h = 0;
  $("v-sfx").oninput = () => { Som.volumes({sfx: $("v-sfx").value / 100}); $("o-sfx").textContent = $("v-sfx").value + "%"; clearTimeout(h); h = setTimeout(() => Som.tocar("ganhou"), 140); };
}
function telaCheia(){
  const d = document, el = d.documentElement;
  try{
    if(d.fullscreenElement || d.webkitFullscreenElement) (d.exitFullscreen || d.webkitExitFullscreen).call(d);
    else { const r = el.requestFullscreen || el.webkitRequestFullscreen; const p = r && r.call(el); if(p && p.catch) p.catch(() => {}); }
  }catch(e){}
}

/* ---------- navegação por teclado e joystick ----------
   Teclado: setas ou WASD movem o foco, Enter/Espaço confirmam, Esc volta, 1 a 7 escolhem o atributo. F é só tela cheia (lib/voltar.js).
   Joystick (nomes de PlayStation): direcional/analógico movem, X confirma, Círculo volta, Triângulo abre a carta (ou as cartas, no menu),
   Quadrado liga/desliga o som, LB/RB trocam o visual, LT/RT trocam o grupo na galeria, Start abre as opções, Select abre as regras. */
function ligarNav(on){ if(NAV.ligada === on) return; NAV.ligada = on; document.body.classList.toggle("nav", on); pintarDicas(); }
window.addEventListener("pointerdown", () => ligarNav(false), true);
function visivel(el){ const r = el.getBoundingClientRect(); return r.width > 0 && r.height > 0 && getComputedStyle(el).visibility !== "hidden"; }
function focaveis(){
  const raiz = modalAberto() ? $("modal-in") : document.querySelector(".tela.ativa");
  if(!raiz) return [];
  let sel = "button, a[href], input, select, .grade .carta, .carta.escolhivel li";
  const l = [...raiz.querySelectorAll(sel)].filter(el => !el.disabled && visivel(el));
  l.forEach(el => { if(el.tabIndex < 0 || el.matches(".grade .carta")) el.tabIndex = 0; });
  return l;
}
function focar(el){ if(!el) return; el.focus({preventScroll:true}); if(el.scrollIntoView) el.scrollIntoView({block:"nearest", inline:"nearest"}); }
function focoPadrao(){
  const l = focaveis(); if(!l.length) return;
  const at = document.activeElement;
  if(!modalAberto() && telaAtiva() === "s-jogo"){
    // na mesa o foco segue o jogo: atributos na minha vez, "Próxima" na revelação; esperando o adversário, nenhum (para o X não cair em "Sair")
    const linhas = l.filter(el => el.tagName === "LI");
    if(linhas.length){ if(!linhas.includes(at)) focar(linhas[Math.min(J.foco, linhas.length - 1)]); }
    else if($("bt-prox").style.display !== "none" && J.vista && J.vista.fase === "revela" && J.revistaRod === J.vista.rodada) focar($("bt-prox"));
    else if(at && at !== document.body && at.blur) at.blur();
    return;
  }
  if(l.includes(at)) return;
  focar(l.find(el => el.classList.contains("ouro")) || l[0]);
}
function navegar(dx, dy){
  ligarNav(true);
  const l = focaveis(), at = document.activeElement;
  if(!l.includes(at)){ focoPadrao(); if(!l.includes(document.activeElement)) focar(l[0]); return; }
  // em controles de valor, esquerda/direita mexem no valor
  if(dx && at.tagName === "SELECT"){ const n = at.options.length; at.selectedIndex = (at.selectedIndex + dx + n) % n; at.dispatchEvent(new Event("change", {bubbles:true})); return; }
  if(dx && at.type === "range"){ at.value = +at.value + dx * (+at.step || 1); at.dispatchEvent(new Event("input", {bubbles:true})); return; }
  const a = at.getBoundingClientRect(), ax = a.left + a.width / 2, ay = a.top + a.height / 2;
  let melhor = null, mp = Infinity;
  for(const el of l){
    if(el === at) continue;
    const b = el.getBoundingClientRect(), bx = b.left + b.width / 2, by = b.top + b.height / 2;
    // distância no eixo do movimento (entre as bordas) e desvio no outro eixo
    const frente = dx ? dx * (bx - ax) : dy * (by - ay); if(frente < 4) continue;
    const borda = dx ? (dx > 0 ? b.left - a.right : a.left - b.right) : (dy > 0 ? b.top - a.bottom : a.top - b.bottom);
    const lado = dx ? Math.max(0, Math.max(a.top - b.bottom, b.top - a.bottom)) : Math.max(0, Math.max(a.left - b.right, b.left - a.right));
    const desvio = dx ? Math.abs(by - ay) : Math.abs(bx - ax);
    const p = Math.max(0, borda) + lado * 4 + desvio * .15;
    if(p < mp){ mp = p; melhor = el; }
  }
  if(melhor){ focar(melhor); if(melhor.tagName === "LI"){ const i = ATRIBUTOS.findIndex(x => x.k === melhor.dataset.k); if(i >= 0) J.foco = i; } Som.tocar("foco"); }
}
function confirmar(){
  ligarNav(true);
  const l = focaveis(), at = document.activeElement;
  if(!l.includes(at)){ focoPadrao(); return; }
  if(at.tagName === "INPUT" && at.type !== "range"){ if(at.id === "cod-in") entrarSala(at.value); return; }
  if(at.tagName === "SELECT" || at.type === "range") return;
  at.click();
}
function voltar(){
  if(modalAberto()){ const f = MODAL_VOLTA; if(f){ Som.tocar("volta"); f(); } return; }
  const t = telaAtiva();
  if(t === "s-jogo") sairJogo();
  else if(t === "s-sala"){ Som.tocar("volta"); sairOnline(); }
  else if(t && t !== "s-inicio"){ Som.tocar("volta"); irInicio(); }
}
function estiloVizinho(d){ const i = ESTILOS.findIndex(e => e.k === ESTILO); mudarEstilo(ESTILOS[(i + d + ESTILOS.length) % ESTILOS.length].k); toast("Visual: " + ESTILOS.find(e => e.k === ESTILO).n, 1200); }
function filtroVizinho(d){
  if(telaAtiva() !== "s-galeria" || modalAberto()) return;
  const ks = ["todas", ...Object.keys(GRUPOS)]; FILTRO = ks[(ks.indexOf(FILTRO) + d + ks.length) % ks.length]; desenharGaleria(); if(NAV.ligada) focoPadrao();
}
function verMinhaCarta(){
  if(modalAberto()){ voltar(); return; }
  const t = telaAtiva();
  if(t === "s-jogo" && J.vista){ const cod = J.vista.fase === "revela" && J.vista.rev ? J.vista.rev.eu : J.vista.eu.topo; if(cod) verCarta(cod); }
  else if(t === "s-inicio") abrirGaleria();
}

document.addEventListener("keydown", e => {
  if(e.ctrlKey || e.metaKey || e.altKey) return;
  const el = e.target, texto = el.tagName === "TEXTAREA" || (el.tagName === "INPUT" && el.type !== "range");
  const k = e.key, m = k.length === 1 ? k.toLowerCase() : k;
  if(texto){
    if(k === "Escape"){ el.blur(); e.preventDefault(); }
    else if(k === "ArrowDown" || k === "ArrowUp"){ e.preventDefault(); navegar(0, k === "ArrowDown" ? 1 : -1); }
    return;
  }
  const dir = {ArrowUp:[0, -1], ArrowDown:[0, 1], ArrowLeft:[-1, 0], ArrowRight:[1, 0], w:[0, -1], s:[0, 1], a:[-1, 0], d:[1, 0]}[m];
  if(dir){ e.preventDefault(); navegar(dir[0], dir[1]); return; }
  if(k === "Enter" || k === " "){
    // o navegador já aciona botões e links com Enter/Espaço; aqui só o que ele não faz sozinho
    const at = document.activeElement, nativo = at && (at.tagName === "BUTTON" || (at.tagName === "A" && k === "Enter") || at.tagName === "SELECT");
    if(nativo && focaveis().includes(at)){ ligarNav(true); return; }
    e.preventDefault(); if(!e.repeat) confirmar(); return;
  }
  if(k === "Escape"){ e.preventDefault(); if(!e.repeat) voltar(); return; }
  if(/^[1-7]$/.test(k) && !modalAberto() && telaAtiva() === "s-jogo" && !e.repeat){ escolherAtributo(ATRIBUTOS[+k - 1].k); }
});

// joystick: lido a cada quadro só enquanto houver um ligado
const PAD = {ant:[], rep:0, dir:"", rodando:false};
function lerPad(){
  const gps = navigator.getGamepads ? [...navigator.getGamepads()].filter(Boolean) : [];
  if(!gps.length){ PAD.rodando = false; if(NAV.pad){ NAV.pad = false; pintarDicas(); } return; }
  requestAnimationFrame(lerPad);
  if(document.hidden) return;
  const g = gps[0], b = i => !!(g.buttons[i] && (g.buttons[i].pressed || g.buttons[i].value > .5)), ax = i => g.axes[i] || 0;
  const aperta = i => b(i) && !PAD.ant[i];
  const agora = performance.now();
  const d = b(12) || ax(1) < -.55 ? "c" : b(13) || ax(1) > .55 ? "b" : b(14) || ax(0) < -.55 ? "e" : b(15) || ax(0) > .55 ? "d" : "";
  if(d && (d !== PAD.dir || agora > PAD.rep)){ PAD.rep = agora + (d !== PAD.dir ? 380 : 150); navegar(d === "e" ? -1 : d === "d" ? 1 : 0, d === "c" ? -1 : d === "b" ? 1 : 0); }
  PAD.dir = d;
  if(aperta(0)) confirmar();
  if(aperta(1)) voltar();
  if(aperta(2)) alternarMudo();
  if(aperta(3)) verMinhaCarta();
  if(aperta(4)) estiloVizinho(-1);
  if(aperta(5)) estiloVizinho(1);
  if(aperta(6)) filtroVizinho(-1);
  if(aperta(7)) filtroVizinho(1);
  if(aperta(8)){ if(modalAberto()) voltar(); else if(telaAtiva() === "s-regras") irInicio(); else if(telaAtiva() !== "s-jogo") mostrar("s-regras"); else verRegrasCurtas(); }
  if(aperta(9)){ if(modalAberto()) voltar(); else abrirOpcoes(); }
  if(!NAV.pad && g.buttons.some((x, i) => b(i))){ NAV.pad = true; ligarNav(true); pintarDicas(); }
  PAD.ant = g.buttons.map((x, i) => b(i));
}
function ligarPad(){ if(!PAD.rodando){ PAD.rodando = true; requestAnimationFrame(lerPad); } }
window.addEventListener("gamepadconnected", ligarPad);
if(navigator.getGamepads && [...navigator.getGamepads()].some(Boolean)) ligarPad();
function verRegrasCurtas(){
  const st = POR_COD[BARALHO.superTrunfo];
  modal(`<h2>Regras</h2><p>O maior número do atributo escolhido vence e leva as duas cartas; quem vence escolhe de novo. No empate, as cartas vão para o monte e quem vencer a próxima leva tudo.</p>
    <p><b>⚡ ${esc(st.nome)}</b> é o Super Trunfo: vence qualquer carta, menos os Desafiantes (${BARALHO.desafiantes.map(k => esc(POR_COD[k].nome)).join(", ")}): contra eles vale o atributo.</p>
    <button class="bt ouro" onclick="fecharModal()">Fechar</button>`);
}

function pintarDicas(){
  const el = $("dicas"); if(!el) return;
  const jogo = telaAtiva() === "s-jogo";
  let h = "";
  if(NAV.pad) h = jogo ? "<b>↕</b> atributo · <b>X</b> confirma · <b>Círculo</b> sai · <b>Triângulo</b> ver carta · <b>Quadrado</b> som · <b>LB/RB</b> visual · <b>Select</b> regras · <b>Start</b> opções"
    : "<b>Direcional</b> move · <b>X</b> confirma · <b>Círculo</b> volta · <b>Triângulo</b> cartas · <b>Quadrado</b> som · <b>LB/RB</b> visual · <b>LT/RT</b> grupo · <b>Select</b> regras · <b>Start</b> opções";
  else if(NAV.ligada && jogo) h = "<b>↑↓</b> ou <b>1–7</b> atributo · <b>Enter</b> confirma · <b>Esc</b> sai · <b>F</b> tela cheia";
  el.innerHTML = h; document.body.classList.toggle("com-dicas", !!h);
}
