{
const $ = id => document.getElementById(id), { PASSOS, PARADO, poseEm, montar } = Passos, { PESSOAS } = Boneco;
const tela = $('tela'), g = tela.getContext('2d'), agora = () => performance.now() / 1000, T = 'Chango, "Arial Black", sans-serif', N = 'Nunito, sans-serif';
let W = 1280, H = 720; const medir = () => { const d = Math.min(devicePixelRatio || 1, 1.5); W = innerWidth; H = innerHeight; tela.width = W * d; tela.height = H * d; g.setTransform(d, 0, 0, d, 0, 0); }; addEventListener('resize', medir); medir();
const ler = (k, p) => { try { return JSON.parse(localStorage.getItem('baile_' + k)) ?? p; } catch (e) { return p; } }, gravar = (k, v) => { try { localStorage.setItem('baile_' + k, JSON.stringify(v)); } catch (e) {} };
Camera.video = $('video');

let cena = 'inicio', gente = ler('gente', ['sofia', 'martina', 'mamae', 'papai']).filter(p => PESSOAS[p]), modo = ler('modo', 'cada'), meus = ler('passos', []).map(p => ({ ...p, familia: true })), recordes = ler('recordes', {});
let musica = null, coreo = null, J = [], toca = null, usaCam = true, ctx = null; const buffers = {};
const audio = () => { ctx ||= new (window.AudioContext || webkitAudioContext)(); ctx.resume(); return ctx; };
function ir(c) { cena = c; document.querySelectorAll('.cena').forEach(e => e.classList.toggle('on', e.id === c)); document.activeElement?.blur?.(); window.focus(); }

// ---------- música tocando ----------
function tocarBuf(buf, de = 0, atraso = 0) { const c = audio(), s = c.createBufferSource(), v = c.createGain(); s.buffer = buf; s.connect(v).connect(c.destination); const t0 = c.currentTime + .06 + atraso; s.start(t0, Math.max(0, de)); return { s, v, zero: t0 - de, buf }; }
const parar = () => { if (toca) { try { toca.s.stop(); } catch (e) {} toca = null; } };
const pos = () => toca?.vivo ? ctx.currentTime : toca ? ctx.currentTime - toca.zero - (ctx.outputLatency || 0) : 0;
const batida = t => (t - (musica.inicio || 0)) * musica.bpm / 60, tempo = b => (musica.inicio || 0) + b * 60 / musica.bpm;

// ---------- pontuação ----------
const dif = (a, b) => Math.abs(((a - b + 540) % 360) - 180), lim = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const NOTAS = [[.8, 'PERFEITO!', '#ffe14d'], [.62, 'ÓTIMO!', '#7dffb0'], [.42, 'BOM!', '#8fe3ff'], [.22, 'QUASE!', '#ffb3d6'], [-1, 'Vamos!', '#ffffff']];
function semelhanca(am, ch, folga) {
  let s = 0, p = 0; const tol = 17 + folga * 13, faixa = 52 + folga * 22;
  for (let i = 0; i < 9; i++) {
    const perna = i > 3 && i < 8, amp = ch.amp ? ch.amp[i] : 60; let w = i === 8 ? .1 + Math.min(.4, amp / 60) : perna ? .06 + Math.min(.5, amp / 90) : .2 + Math.min(1, amp / 80) + .5 * Math.min(1, dif(ch.pose[i], PARADO[i]) / 120);
    if (am.vis[i] < .45) { if (perna) continue; if (am.vis[i] < .2) w *= .6; else w *= .8; }           // pernas fora do quadro não contam
    const d = dif(am.ang[i], ch.pose[i]), k = i === 8 || perna ? .75 : 1; s += w * lim(1 - Math.max(0, d - tol * k) / (faixa * k)); p += w;
  }
  return p ? s / p : 0;
}
function avaliar(slot, ch, ant, tb, folga, durBat) {       // tb = hora da batida no relógio da câmera
  const js = slot.amostras.filter(a => a.t > tb - .1 && a.t < tb + Math.min(.36, durBat * .6)); if (!js.length) return null;
  let melhor = [-1]; for (const a of js) { const s = semelhanca(a, ch, folga) * (1 - Math.max(0, a.t - tb - .24) * 1.6); if (s > melhor[0]) melhor = [s, a]; }
  // quem fica parado numa pose não ganha: o braço precisa ter andado parecido com o do boneco
  if (ant) { const esp = [0, 1, 2, 3].reduce((q, i) => q + dif(ant.pose[i], ch.pose[i]), 0); if (esp > 60) { const v = slot.amostras.filter(a => a.t > tb - durBat - .2 && a.t < tb + .4); let mv = 0; for (let i = 0; i < 4; i++) { let m = 0; for (const a of v) m = Math.max(m, dif(a.ang[i], melhor[1].ang[i])); mv += m; } melhor[0] *= lim(.15 + 1.3 * mv / esp); } }
  return lim((melhor[0] - .16) / .78);
}
function pontuar(b, t) {
  const n = agora();
  for (; prox < coreo.chaves.length; prox++) {
    const ch = coreo.chaves[prox]; if (t < tempo(ch.b) + .42) break;
    const tb = n - (t - tempo(ch.b)); const ant = coreo.chaves[prox - 1] || null;
    J.forEach((j, i) => {
      const s = Camera.slots[i], folga = j.ajuda ? 1 : 0, v = avaliar(s, ch, ant, tb, folga, 60 / musica.bpm);
      const peso = ch.ouro ? 2 : 1; j.max += peso; if (v === null) { j.sumiu++; j.seq = 0; return; } j.sumiu = 0; j.pts += v * peso; j.vals.push(v);
      const k = NOTAS.findIndex(q => v >= q[0]); if (k === 0) { j.perf++; j.seq++; } else if (k > 2) j.seq = 0;
      j.fala = { txt: ch.ouro && k === 0 ? 'OURO!' : NOTAS[k][1], cor: NOTAS[k][2], t: n, k }; j.feliz = 1 - k * .22; if (k === 0) confete(j.x, H * .4, 14);
    });
  }
}
const totalPts = coreo => coreo.chaves.reduce((s, c) => s + (c.ouro ? 2 : 1), 0);
const den = () => musica.vivo ? Math.max(40, ...J.map(j => j.max)) : tot;        // na música ouvida ninguém sabe a duração: a nota é o aproveitamento até agora
const nota = j => Math.round(j.pts / den() * 10000), estrelas = v => [1200, 2800, 4400, 6000, 7600].filter(x => v >= x).length;

let papel = []; function confete(x, y, n) { for (let i = 0; i < n; i++) papel.push({ x, y, vx: (Math.random() - .5) * 700, vy: -Math.random() * 620 - 100, c: ['#ffe14d', '#ff4f9a', '#0fb5c9', '#fff', '#7dff6a'][i % 5], r: Math.random() * 6, t: agora() }); }
function desenharPapel(dt) { const n = agora(); papel = papel.filter(p => n - p.t < 2.2 && p.y < H + 20); for (const p of papel) { p.vy += 900 * dt; p.vx *= .985; p.x += p.vx * dt; p.y += p.vy * dt; g.save(); g.translate(p.x, p.y); g.rotate(p.r + (n - p.t) * 7); g.fillStyle = p.c; g.fillRect(-6, -4, 12, 8); g.restore(); } }

// ---------- começar / acabar ----------
let prox = 0, tot = 1, inicioJogo = 0;
async function abrirMusica(m) { try { const r = await fetch(window.EMBUTIDO?.[m.id] || `musicas/${m.id}.mp3`); if (r.ok) return await ctx.decodeAudioData(await r.arrayBuffer()); } catch (e) {} return Musicas.tocar(m); }
async function preparar(m) {
  $('aviso').textContent = ''; musica = m; audio(); if (m.vivo) { coreo = montar(Passos.sortear(m.nome || 'sala ' + Math.floor(Date.now() / 6e4), 180, m.nivel, meus)); tot = 1; posicionar(); return; } const el = document.querySelector(`[data-id="${m.id}"]`), tx = el?.querySelector('small'); const era = tx?.textContent; if (tx) tx.textContent = 'Afinando…';
  try { if (!buffers[m.id]) buffers[m.id] = m.buffer || await abrirMusica(m); } catch (e) { console.error(e); $('aviso').textContent = 'A música não abriu. Tente de novo.'; return; } finally { if (tx) tx.textContent = era; }
  const bl = m.buffer ? Passos.sortear(m.nome, Math.floor(batida(m.buffer.duration) / 4), m.nivel, meus) : Musicas.coreografia(m, meus); coreo = montar(bl); tot = totalPts(coreo);
  posicionar();
}
async function posicionar() {
  ir('lugar'); lembrar(); $('lugOK').disabled = true; $('lugC').hidden = true; Camera.vagas(gente.length); maoDesde = 0; $('lugT').textContent = 'Achem o seu lugar'; $('lugM').textContent = 'Ligando a câmera…';
  try { await Camera.abrir(); } catch (e) { $('lugM').textContent = e.name === 'NotFoundError' ? 'Não achei nenhuma câmera ligada neste aparelho.' : 'A câmera está bloqueada aqui. Abra o jogo no Chrome, no computador, e permita a câmera quando ele perguntar.'; return; }
  navigator.mediaDevices.enumerateDevices().then(l => $('lugC').hidden = l.filter(d => d.kind === 'videoinput').length < 2);
  if (!Camera.pronto) { $('lugM').textContent = 'Preparando o olho do jogo… na primeira vez demora um pouco.'; try { await Camera.carregar(); } catch (e) { $('lugM').textContent = Camera.erro + ' Confira a internet ou dance sem câmera.'; return; } }
}
let maoDesde = 0;
function cuidarLugar() {
  if (!Camera.pronto || !Camera.on) return; const n = agora(), vis = Camera.slots.filter(s => n - s.visto < .6); $('lugOK').disabled = !vis.length;
  const falta = gente.filter((p, i) => n - Camera.slots[i].visto > .6).map(p => PESSOAS[p].ap);
  const mao = Camera.slots.some(Camera.maoNoAlto); if (falta.length || !mao) maoDesde = 0; else maoDesde ||= n;
  $('lugM').textContent = falta.length ? 'Falta aparecer: ' + falta.join(', ') + '. Afastem uns 2 a 3 metros da câmera.' : maoDesde ? 'Segura… ' + Math.ceil(1.6 - (n - maoDesde)) : 'Todos na tela! Levantem a mão bem alto para começar.';
  if (maoDesde && n - maoDesde > 1.6) comecar(true);
}
function comecar(comCam) {
  usaCam = comCam; if (!comCam && Camera.on) Camera.fechar(); ir('jogo'); parar(); prox = 0; papel = [];
  J = gente.map(id => ({ id, ajuda: id === 'sofia', pts: 0, max: 0, perf: 0, seq: 0, sumiu: 0, vals: [], feliz: .5, fala: null, x: 0 }));
  Camera.slots.forEach(s => { s.x = s.casa; }); inicioJogo = agora(); if (musica.vivo) { base = null; toca = { vivo: true, zero: 0, s: { stop() {} }, buf: { duration: Infinity } }; musica.bpm = Ouvido.bpm || 110; musica.inicio = ctx.currentTime; } else toca = tocarBuf(buffers[musica.id], 0, .5);
}
let base = null;
function pausar() { if (cena !== 'jogo' || !toca) return; $('pVivo').hidden = !toca.vivo; toca.parou = ctx.currentTime - toca.zero; try { toca.s.stop(); } catch (e) {} ir('pausa'); }
function continuar() { if (toca.vivo) { if (base !== null) { seguir(); const b = batida(pos()); while (prox < coreo.chaves.length && coreo.chaves[prox].b < b) prox++; } ir('jogo'); return; } const de = Math.max(0, toca.parou - 1.2); toca = tocarBuf(buffers[musica.id], de, .8); ir('jogo'); }
function sair() { parar(); musica = null; if (!Ouvido.aqui) Ouvido.desligar(); tocador(''); lembrar(null); listar(); if (Camera.on) Camera.fechar(); ir('inicio'); }
function terminar() {
  if (musica.item && Ouvido.bpm) { musica.item.bpm = Math.round(Ouvido.bpm * 10) / 10; gravar('nossas', nossas); }
  if (musica.vivo) Ouvido.reset(musica.item?.bpm);
  parar(); ir('fim'); maoDesde = 0; const ns = $('notas'); ns.replaceChildren(); ns.hidden = !usaCam;
  if (!usaCam) { $('fimT').textContent = 'Que dança boa!'; confete(W / 2, H * .4, 60); return; }
  const med = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0, r = J.map(j => ({ j, n: nota(j) })).sort((a, b) => b.n - a.n);
  const premios = [['Mais passos perfeitos', j => j.perf], ['Melhor final', j => med(j.vals.slice(-16))], ['Melhor começo', j => med(j.vals.slice(0, 16))], ['Mais animação', j => j.vals.length]], livres = new Set(r.map(x => x.j));
  for (const [nome, f] of premios) { if (!livres.size) break; const b = [...livres].sort((a, c) => f(c) - f(a))[0]; b.premio = nome; livres.delete(b); }
  const media = Math.round(r.reduce((s, x) => s + x.n, 0) / r.length), ch = musica.id + (modo === 'juntos' ? '_juntos' : ''), v = modo === 'juntos' ? media : r[0].n, novo = v > (recordes[ch] || 0) && v > 0; if (novo) { recordes[ch] = v; gravar('recordes', recordes); listar(); }
  $('fimT').textContent = modo === 'juntos' ? `A família fez ${media.toLocaleString('pt-BR')}` + (novo ? ', recorde!' : '!') : r.length > 1 ? `${PESSOAS[r[0].j.id].ap} ganhou` + (novo ? ' e bateu o recorde!' : '!') : novo ? 'Recorde novo!' : 'Arrasou!';
  for (const j of J) { const d = document.createElement('div'), n = nota(j), e = estrelas(n); d.style.setProperty('--c', PESSOAS[j.id].cor); d.innerHTML = `<em>${PESSOAS[j.id].ap}</em><b>${n.toLocaleString('pt-BR')}</b><span class="est" aria-label="${e} de 5 estrelas">${'★'.repeat(e)}${'☆'.repeat(5 - e)}</span><em>${j.premio}</em>`; ns.append(d); j.ganhou = j === r[0].j; }
  confete(W * .3, H * .4, 50); confete(W * .7, H * .4, 50);
}

// ---------- música do Spotify ou do Tidal, ouvida na sala ----------
let nossas = ler('nossas', []); const RE = /^https:\/\/(?:open\.spotify\.com|spotify\.link|(?:www\.|listen\.)?tidal\.com|tidal\.link)\//i, PALCOS = ['lagoa', 'disco', 'rock', 'carnaval', 'paredao', 'barras'], CORES = [['#0fb5c9', '#ffe14d'], ['#0c6b52', '#ff9ecb'], ['#2246c8', '#ff7a1a'], ['#ff4f9a', '#ffd23f'], ['#1b1f24', '#b9f227'], ['#ff6a3d', '#ffd23f']];
const servico = u => /spotify/i.test(u) ? 'Spotify' : 'Tidal', sorte = s => { let h = 5; for (const c of s) h = (h * 33 + c.charCodeAt(0)) >>> 0; return h % 6; };
// permitir câmera ou microfone recarrega a página: lembra onde estava
function lembrar(v) { try { v === null ? sessionStorage.removeItem('baile') : musica?.vivo && sessionStorage.setItem('baile', JSON.stringify({ t: Date.now(), nome: musica.nome, nivel: musica.nivel, item: musica.item ? nossas.indexOf(musica.item) : -1 })); } catch (e) {} }
const podeDentro = !!navigator.mediaDevices?.getDisplayMedia && !window.claude && document.featurePolicy?.allowsFeature('display-capture') !== false;
function abrirEscuta(item) {
  const i = item ? sorte(item.nome) : Math.floor(Math.random() * 6); musica = { id: 'vivo:' + (item?.nome || 'sala'), vivo: true, item, nome: item?.nome || '', nivel: item?.n || 1, palco: PALCOS[i], cor: CORES[i][0], cor2: CORES[i][1], bpm: item?.bpm || 110, inicio: 0 };
  $('esT').textContent = item ? item.nome : 'Qual é a música?'; $('esL').value = item?.url || ''; $('esN').value = item?.nome || ''; $('esX').hidden = !item; $('esLb').hidden = !!item; $('esNL').hidden = true; avisoAte = 0; travouEm = 0; nivelVivo(musica.nivel); Ouvido.reset(item?.bpm); ir('escuta'); links(); if (!item) $('esL').focus();
}
// tocador do Spotify ou do Tidal dentro do jogo
const TOCA = $('toca'); let tocaUrl = '', tocaAlt = 0;
function embutir(u) {
  let m = u.match(/open\.spotify\.com\/(?:intl-[a-z-]+\/)?(?:embed\/)?(playlist|album|track|artist|episode|show)\/([A-Za-z0-9]+)/); if (m) return [`https://open.spotify.com/embed/${m[1]}/${m[2]}?utm_source=generator&theme=0`, 152];
  m = u.match(/tidal\.com\/(?:browse\/|embed\/)?(playlist|album|track|mix)s?\/([A-Za-z0-9-]+)/); if (m) return [`https://embed.tidal.com/${{ playlist: 'playlists', album: 'albums', track: 'tracks', mix: 'mix' }[m[1]]}/${m[2]}?disableAnalytics=true`, m[1] === 'track' ? 120 : 260];
  return null;
}
function tocador(u) { const e = u && podeDentro ? embutir(u) : null, url = e ? e[0] : ''; tocaAlt = e ? e[1] : 0; if (url === tocaUrl) return !!e; tocaUrl = url; TOCA.src = url || 'about:blank'; return !!e; }
function porTocador() {        // grande na escolha, pequeno embaixo durante a dança; nunca sai da página, senão a música para
  const onde = tocaUrl && ['escuta', 'lugar', 'jogo', 'pausa', 'fim'].includes(cena); TOCA.classList.toggle('on', !!onde); if (!onde) return; const s = TOCA.style; let x, y, w, h;
  if (cena === 'escuta') { const r = $('esP').getBoundingClientRect(); [x, y, w, h] = [r.left, r.top, r.width, tocaAlt]; } else { w = Math.min(cena === 'fim' ? 250 : 330, W * .3); h = Math.min(tocaAlt, tocaUrl.includes('spotify') ? 80 : 120); x = cena === 'jogo' || cena === 'pausa' ? (W - w) / 2 : cena === 'fim' ? W - w - 14 : 14; y = cena === 'jogo' || cena === 'pausa' ? H - h - 6 : 14; }
  const k = [x, y, w, h].map(Math.round).join(); if (s._k !== k) { s._k = k; s.left = x + 'px'; s.top = y + 'px'; s.width = w + 'px'; s.height = h + 'px'; }
}
let pedido = 0;
async function links() {
  const u = $('esL').value.trim(), ok = RE.test(u), tem = tocador(ok ? u : ''); $('esP').style.height = tem ? tocaAlt + 'px' : '0'; if (!ok || musica.item) return; const n = ++pedido;
  const igual = nossas.find(x => x.url === u); if (igual) { abrirEscuta(igual); return; } let nome = '';
  try { const r = await fetch((servico(u) === 'Spotify' ? 'https://open.spotify.com/oembed?url=' : 'https://oembed.tidal.com/?url=') + encodeURIComponent(u)); const d = await r.json(); nome = String(d.title || '').slice(0, 40); } catch (e) {}
  if (n !== pedido || cena !== 'escuta' || musica.item) return; if (nome) { $('esN').value = nome; guardarMusica(); } else { $('esNL').hidden = false; }
}
const nivelVivo = n => { musica.nivel = n; $('esNivel').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.n === n)); };
$('esNivel').onclick = e => e.target.dataset.n && nivelVivo(+e.target.dataset.n); $('esL').oninput = links; $('esN').onchange = () => { if ($('esN').value.trim()) guardarMusica(); };
function guardarMusica() { const url = $('esL').value.trim(), nome = $('esN').value.trim(); if (!RE.test(url) || !nome) return;
  let it = musica.item; if (!it) { it = {}; nossas.unshift(it); } Object.assign(it, { nome, url, n: musica.nivel }); gravar('nossas', nossas); musica.item = it; musica.nome = nome; musica.id = 'vivo:' + nome; $('esT').textContent = nome; $('esX').hidden = false; }
let avisoAte = 0; let travouEm = 0; $('esX').onclick = () => { nossas = nossas.filter(x => x !== musica.item); gravar('nossas', nossas); sair(); };
const dancar = () => { if (!musica?.vivo || cena !== 'escuta') return; musica.nome ||= $('esN').value.trim(); if (musica.item) { musica.item.n = musica.nivel; gravar('nossas', nossas); } preparar(musica); };
$('esF').onclick = sair; $('esO').onclick = async () => {
  if (Ouvido.on) { dancar(); return; } if (!podeDentro) { $('esK').click(); return; }
  try { await Ouvido.ligarDentro(audio(), true); Ouvido.reset(musica.item?.bpm, true); avisoAte = 0; } catch (e) { console.warn(e); avisoAte = agora() + 15; $('esM').textContent = e.name === 'SemSom' ? 'O Chrome passou a imagem, mas não o som. Toque em Começar de novo e deixe ligada a chave de áudio antes de aceitar.' : 'O Chrome não liberou. Toque em Começar de novo e aceite.'; } };
$('esI').hidden = !podeDentro;
$('esI').onclick = async () => { try { await Ouvido.ligarDentro(audio()); Ouvido.reset(musica.item?.bpm, true); avisoAte = 0; } catch (e) { console.warn(e); avisoAte = agora() + 12; $('esM').textContent = e.name === 'SemSom' ? 'Veio a imagem, mas sem o som. Escolha de novo e ligue a chave de áudio na janela do Chrome.' : 'O som do computador não foi liberado. Na janela do Chrome, escolha a guia da música e ligue a chave de áudio.'; } };
addEventListener('som-acabou', () => { if (cena === 'jogo') terminar(); avisoAte = agora() + 8; $('esM').textContent = 'O Chrome parou de passar o som. Ligue de novo.'; });
$('esK').onclick = async () => {
  lembrar(); $('esK').disabled = true; try { await Ouvido.ligar(audio()); Ouvido.reset(musica.item?.bpm, true); } catch (e) { console.warn(e); avisoAte = agora() + 9; $('esM').textContent = e.name === 'NotFoundError' ? 'Não achei nenhum microfone neste aparelho.' : 'O microfone está bloqueado. Abra no Chrome, no computador, e permita o microfone.'; } $('esK').disabled = false; };
const ajeitar = async e => { const x = e.target.dataset.x; if (!x) return; if (x === '+' || x === '-') { Ouvido.ajustar(x === '+' ? 20 : -20); gravar('atraso', Ouvido.fino); sincTxt(); } else if (x === 'mic') { const n = await Ouvido.trocar(); avisoAte = agora() + 3; $('esM').textContent = n ? 'Ouvindo por: ' + n : 'Só há um microfone.'; } else if (Ouvido.travado) { if (x === 'meia') Ouvido.inicio += 30 / Ouvido.bpm; else { const b = base === null ? 0 : Ouvido.beat(pos()) - base; Ouvido.mexer(+x); if (base !== null) base = Math.round(Ouvido.beat(pos()) - b); } } };
const sincTxt = () => $('esSt').textContent = 'Atraso do som: ' + Ouvido.fino + ' ms'; Ouvido.fino = ler('atraso', 0); sincTxt(); $('esA').onclick = $('pVivo').onclick = ajeitar; $('pFim').onclick = () => terminar(); $('esB').innerHTML = [0, 1, 2, 3].map(() => '<i style="width:28px;height:28px;border-radius:50%;border:4px solid var(--tinta)"></i>').join('');
function cenaEscuta() {
  const on = Ouvido.on, tr = Ouvido.travado, tem = !!tocaUrl, link = RE.test($('esL').value.trim());
  Palco.fundo(g, W, H, musica.palco, tr ? Math.max(0, Ouvido.beat(ctx.currentTime)) : agora() * .5, 0); $('esO').textContent = on ? 'Dançar!' : podeDentro ? 'Começar' : 'Ligar o microfone'; $('esO').disabled = podeDentro && !on && !tem;
  $('esPr').hidden = !tocaUrl; { const l = tocaUrl.includes('spotify') ? 'https://open.spotify.com/' : 'https://tidal.com/login?autoredirect=true'; if ($('esLog').href !== l) $('esLog').href = l; } $('esSom').hidden = $('esA').hidden = !on; $('esMic').hidden = Ouvido.dentro; $('esSin').hidden = !Ouvido.dentro; const b = tr ? Ouvido.beat(ctx.currentTime) : -1, q = ((Math.floor(b) % 4) + 4) % 4;
  $('esV').style.width = on ? Math.min(100, Math.sqrt(Ouvido.nivel) * 260) + '%' : 0; [...$('esB').children].forEach((e, i) => e.style.background = tr && q === i && b - Math.floor(b) < .5 ? (i ? '#0fb5c9' : '#ff4f9a') : '#fff');
  if (agora() > avisoAte) $('esM').textContent = on ? (tr ? `Achei a batida: ${Math.round(Ouvido.bpm)} por minuto!` : Ouvido.nivel < .0015 ? (Ouvido.aqui && tem ? 'Agora aperte o play no tocador aqui em cima.' : Ouvido.dentro ? 'Deem o play no Spotify ou no Tidal.' : 'Ainda não escuto música. Aumentem o som ou cheguem o microfone mais perto.') : 'Procurando a batida…')
    : !podeDentro ? 'Aqui o jogo só consegue ouvir pelo microfone. No Chrome do computador ele pega o som por dentro.' : !link ? 'Abra a música no Spotify ou no Tidal, toque em Compartilhar e copie o link.' : tem ? 'Toque em Começar. O Chrome pergunta uma vez se o jogo pode usar esta guia: aceite.' : 'Não consigo abrir esse link aqui dentro. Copie o link de uma música, álbum ou playlist pelo computador.';
  // achou a batida com o tocador do jogo: segue sozinho para a câmera
  if (on && Ouvido.aqui && tr && Ouvido.silencio < .3) { travouEm ||= agora(); if (agora() - travouEm > 1.2) dancar(); } else travouEm = 0;
}
function seguir() { musica.bpm = Ouvido.bpm; musica.inicio = Ouvido.inicio + base * 60 / Ouvido.bpm; }
function esperarSom(dt) { // no palco, antes de achar a batida
  if (Ouvido.travado && Ouvido.silencio < .3) { base = Math.ceil(Ouvido.beat(ctx.currentTime) / 4) * 4 - 4; seguir(); return; }
  const n = agora(), u = H / 720, b = n * 1.7; Palco.fundo(g, W, H, musica.palco, b * .3, 0); const xs = lugares(J.length), alt = Math.min(H * .6, W / J.length * .95); J.forEach((j, i) => Boneco.desenhar(g, j.id, Passos.S(40 + Math.sin(b + i) * 14, 20, { x: Math.sin(b + i) * .02 }), xs[i], H * .885, alt, { t: n })); if (Camera.on) Camera.quadro();
  const som = Ouvido.nivel > .0015; txt(som ? 'Achando a batida…' : 'Solta o som!', W / 2, H * .2, Math.min(76 * u, W / 11), '#fff'); barra2(W / 2 - 160 * u, H * .29, 320 * u, 18 * u, Math.sqrt(Ouvido.nivel) * 2.6); if (!som) txt(tocaUrl ? 'Deem o play no tocador aqui embaixo' : 'Deem o play no Spotify ou no Tidal', W / 2, H * .36, 26 * u, '#ffe14d', 'center', N);
}
const barra2 = (x, y, w, h, v) => { g.fillStyle = '#1d1420'; g.fillRect(x - 4, y - 4, w + 8, h + 8); g.fillStyle = '#ffe14d'; g.fillRect(x, y, w * lim(v), h); };

// ---------- desenho ----------
const txt = (s, x, y, tam, cor, al = 'center', f = T, borda = true) => { g.font = (f === N ? '900 ' : '400 ') + tam + 'px ' + f; g.textAlign = al; g.textBaseline = 'middle'; if (borda) { g.lineJoin = 'round'; g.lineWidth = tam * .2; g.strokeStyle = '#1d1420'; g.strokeText(s, x, y); } g.fillStyle = cor; g.fillText(s, x, y); };
const lugares = n => { const uso = Math.min(W * (n === 1 ? .3 : .69), n * H * .5), c = W * (n > 2 ? .505 : .5); return Array.from({ length: n }, (_, i) => c + (i - (n - 1) / 2) * uso / Math.max(1, n)); };
function cenaJogo(dt) {
  if (musica.vivo) { if (base === null) { esperarSom(dt); return; } seguir(); if ((Ouvido.silencio > 1.6 && batida(pos()) > 24) || batida(pos()) > coreo.chaves.at(-1).b + 4) { terminar(); return; } }
  const t = pos(), b = batida(t), n = agora(), pul = b < 0 ? 0 : (1 - (b % 1)) ** 2;
  Palco.fundo(g, W, H, musica.palco, b, pul);
  const xs = lugares(J.length), chao = H * .885, alt = Math.min(H * .6, W / J.length * .95), pose = poseEm(coreo, b);
  J.forEach((j, i) => { j.x = xs[i]; Boneco.desenhar(g, j.id, pose, xs[i], chao - pul * H * .008, alt, { t: n, feliz: j.feliz, nod: Math.sin(b * Math.PI) * .05 }); j.feliz += (.55 - j.feliz) * dt * .8; });
  desenharPapel(dt);
  if (usaCam) { Camera.quadro(); pontuar(b, t); }
  // placar de cada um, em cima
  const u = H / 720, vence = usaCam && modo === 'cada' && J.length > 1 ? [...J].sort((a, c) => c.pts - a.pts)[0] : null;
  if (usaCam && modo === 'juntos') { const v = J.reduce((s, j) => s + j.pts, 0) / J.length / den(), w = W * .5; barra(W / 2 - w / 2, 34 * u, w, 26 * u, v / .76, '#ffe14d'); txt('Família ' + Math.round(v * 10000).toLocaleString('pt-BR'), W / 2, 84 * u, 28 * u, '#fff'); }
  J.forEach((j, i) => { const x = xs[i], c = PESSOAS[j.id];
    if (usaCam && modo === 'cada') { const w = Math.min(200 * u, W / J.length * .7); barra(x - w / 2, 30 * u, w, 20 * u, j.pts / den() / .76, c.cor); txt((j === vence && j.pts > 1 ? '♛ ' : '') + c.ap + ' ' + nota(j).toLocaleString('pt-BR'), x, 74 * u, 23 * u, '#fff'); }
    if (j.fala && n - j.fala.t < .75) { const q = (n - j.fala.t) / .75, e = q < .2 ? .6 + q * 2.4 : 1.08 - q * .08; g.save(); g.globalAlpha = 1 - q ** 4; g.translate(x, chao - alt * c0(j.id) - 34 * u - q * 18 * u); g.rotate(-.05); g.scale(e, e); txt(j.fala.txt, 0, 0, Math.min((j.fala.k ? 30 : 40) * u, W / J.length / 6.4), j.fala.cor); g.restore(); }
    if (usaCam && j.sumiu > 5) txt('Cadê você?', x, chao - alt * c0(j.id) - 30 * u, 24 * u, '#fff'); if (j.seq >= 5) txt(j.seq + ' perfeitos seguidos', x, 102 * u, 17 * u, '#ffe14d'); });
  // próximos passos, à direita
  const cw = Math.min(150 * u, W * .13), ch = cw * 1.12, bx = W - cw - 18 * u, by = H - ch - 66 * u, at = coreo.blocos.findIndex(q => b < q.b + q.n - .3), corM = musica.cor2 || '#ffd23f';
  coreo.blocos.slice(Math.max(0, at), at + 3).forEach((q, k) => { const a = b >= q.b - .3 && k === 0, y = by - k * (ch + 12 * u), e = a ? 1 : .8, w = cw * e, h = ch * e, x = bx + cw - w; if (y < 100 * u) return; g.save(); g.globalAlpha = k === 2 ? .75 : 1; g.fillStyle = a ? '#1d1420' : '#fff8e4'; g.strokeStyle = '#1d1420'; g.lineWidth = 4; g.beginPath(); g.roundRect(x, y + ch - h, w, h, 16 * u); g.fill(); g.stroke();
    const falta = q.b - b, ps = a ? pose : q.p.k[Math.floor(b) % 2 ? Math.min(1, q.p.k.length - 1) : 0][1]; Boneco.icone(g, a ? ps : (q.esp ? Passos.espelho(ps) : ps), x + w / 2, y + ch - h * .08, h * .72, a ? '#fff8e4' : '#1d1420', '#ff4f9a'); if (q.ouro) { g.fillStyle = '#ffb700'; txt('★', x + w - 16 * u, y + ch - h + 16 * u, 24 * u, '#ffb700'); } if (k <= 1 && falta > 0 && falta <= 4) { g.fillStyle = '#ff4f9a'; for (let z = 0; z < 4; z++) { g.globalAlpha = z < Math.ceil(falta) ? .25 : 1; g.fillRect(x + w * (.1 + z * .21), y + ch - 8 * u, w * .17, 5 * u); } } g.restore(); });
  const bl = coreo.blocos[at]; if (bl && b >= bl.b - .3) txt((bl.ouro ? '★ ' : '') + bl.p.nome, W - 18 * u, H - 40 * u, Math.min(27 * u, W * .03), bl.ouro ? '#ffd23f' : '#fff', 'right');
  if (usaCam && Camera.on) { const w = Math.min((J.length > 3 ? 170 : 230) * u, W * .15), h = w * 9 / 16; Camera.desenhar(g, 16 * u, H - h - 16 * u, w, h, J.map(j => PESSOAS[j.id].cor), true); }
  // avisos grandes
  if (b < 8) { const c = b < 4 ? (b < 0 ? '' : musica.nome || 'Vai começar!') : ['4', '3', '2', '1'][Math.floor(b - 4)]; if (c) txt(c, W / 2, H * .3, b < 4 ? Math.min(58 * u, W / 13) : (130 - 50 * (b % 1)) * u, '#fff'); if (b >= 0 && b < 4) txt('Imite o seu boneco como num espelho: a mão colorida é a direita', W / 2, H * .3 + 58 * u, Math.min(24 * u, W / 38), '#ffe14d', 'center', N); }
  g.fillStyle = 'rgba(29,20,32,.35)'; g.fillRect(0, 0, W, 8 * u); g.fillStyle = corM; g.fillRect(0, 0, W * lim(t / toca.buf.duration), 8 * u);
  if (t > toca.buf.duration - .15) terminar();
}
const c0 = id => PESSOAS[id].s * (.73 + .27 * PESSOAS[id].cab) + .02;
function barra(x, y, w, h, v, cor) { g.fillStyle = '#1d1420'; g.beginPath(); g.roundRect(x - 4, y - 4, w + 8, h + 8, h); g.fill(); g.fillStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.roundRect(x, y, w, h, h / 2); g.fill(); if (v > .01) { g.fillStyle = cor; g.beginPath(); g.roundRect(x, y, Math.max(h, w * lim(v)), h, h / 2); g.fill(); } [1200, 2800, 4400, 6000, 7600].forEach(p => { const k = p / 7600, on = v >= k - .001; txt('★', x + (w - h * 1.1) * k + h * .1, y + h / 2, h * 1.15, on ? '#fff' : 'rgba(255,255,255,.35)', 'center', N, on); }); }
let vitrine = montar(['ola', 'laco', 'robo', 'sapo', 'moldura', 'frevo', 'cacto', 'corrida'].map((p, i) => ({ b: i * 8, n: 8, p: PASSOS[p] })));
function cenaInicio() {
  const b = (agora() * 108 / 60) % 64, n = Math.max(1, gente.length), est = W < 640; Palco.fundo(g, W, H, 'sala', b, 0); if (est) return;
  const alt = Math.min(H * .62, W * .5 / n * 1.5), chao = Math.min(H * .72, H - ($('embaixo').offsetHeight + 60)), larg = W * .5 / n; gente.forEach((id, i) => Boneco.desenhar(g, id, poseEm(vitrine, b), W * .485 + larg * (i + .5), chao, alt, { t: agora(), feliz: .6, nod: Math.sin(b * Math.PI) * .05 }));
}
function cenaLugar() {
  g.fillStyle = '#0b0d10'; g.fillRect(0, 0, W, H); Camera.quadro(); if (Camera.on) Camera.desenhar(g, 0, 0, W, H, gente.map(p => PESSOAS[p].cor), true);
  gente.forEach((p, i) => { const w = W / gente.length, x = i * w, ok = agora() - Camera.slots[i].visto < .6, c = PESSOAS[p]; g.strokeStyle = c.cor; g.lineWidth = ok ? 10 : 4; g.globalAlpha = ok ? 1 : .6; g.beginPath(); g.roundRect(x + 8, 90, w - 16, H - 250, 22); g.stroke(); g.globalAlpha = 1; txt((ok ? '✓ ' : '') + c.ap, x + w / 2, 124, Math.min(34, w / 6), ok ? c.cor : '#fff'); if (!ok) { g.globalAlpha = .5; Boneco.icone(g, PARADO, x + w / 2, H * .74, H * .5 * c.s, '#fff', c.cor); g.globalAlpha = 1; } }); cuidarLugar();
}
function cenaFim(dt) {
  const b = agora() * musica.bpm / 60; Palco.fundo(g, W, H, musica.palco, b, (1 - b % 1) ** 2); const xs = lugares(J.length), base = H - ($('notas').offsetHeight || 60) - 120, alt = Math.min(base * .72, W / J.length * .9);
  J.forEach((j, i) => { const v = usaCam && !j.ganhou && modo === 'cada' && J.length > 1; Boneco.desenhar(g, j.id, poseEm(vitrine, (b + (v ? 0 : 24)) % 64), xs[i], base, alt, { t: agora(), feliz: v ? .6 : .95 }); if (usaCam && j.ganhou && modo === 'cada' && J.length > 1) txt('♛', xs[i], base - alt * c0(j.id) - 28, alt * .15, '#ffe14d'); }); desenharPapel(dt);
  if (usaCam && Camera.on) { Camera.quadro(); const n = agora(), s = Camera.slots.some(s => { const a = s.amostras.at(-1); return a && n - s.visto < .4 && a.lm[15].y < a.lm[0].y - a.tam * .2 && a.lm[16].y < a.lm[0].y - a.tam * .2 && Math.min(a.lm[15].visibility, a.lm[16].visibility) > .5; }); if (!s) maoDesde = 0; else maoDesde ||= n; if (maoDesde && n - maoDesde > 2.2) { maoDesde = 0; posicionar(); } }
}

// ---------- inventar passo ----------
let inv = null;
async function inventar() {
  ir('inventa'); audio(); inv = { fase: 'espera', dono: gente[0] || 'sofia' }; Camera.vagas(1); botoesInv(); $('invM').textContent = 'Ligando a câmera…'; $('invG').disabled = true;
  try { await Camera.abrir(); if (!Camera.pronto) { $('invM').textContent = 'Preparando o olho do jogo…'; await Camera.carregar(); } $('invG').disabled = false; $('invM').textContent = 'Uma pessoa na frente da câmera. São 4 tempos de contagem e 4 tempos de dança.'; } catch (e) { $('invM').textContent = 'Para inventar passos o jogo precisa da câmera. Abra no Chrome, no computador, e permita a câmera.'; }
}
function botoesInv() { const tem = inv.fase === 'mostra'; $('invS').hidden = $('invNL').hidden = !tem; $('invG').textContent = tem ? 'Gravar de novo' : 'Gravar passo'; const d = $('meus'); d.replaceChildren(...meus.map((p, i) => { const b = document.createElement('button'); b.textContent = p.nome + '  ✕'; b.setAttribute('aria-label', 'Apagar o passo ' + p.nome); b.onclick = () => { meus.splice(i, 1); guardarMeus(); botoesInv(); }; return b; })); }
const guardarMeus = () => gravar('passos', meus.map(({ id, nome, n, k }) => ({ id, nome, n, k })));
const BI = 60 / 92; const tique = (t, f) => { const o = ctx.createOscillator(), v = ctx.createGain(); o.frequency.value = f; v.gain.setValueAtTime(.35, t); v.gain.exponentialRampToValueAtTime(.001, t + .09); o.connect(v).connect(ctx.destination); o.start(t); o.stop(t + .1); };
function gravarPasso() { audio(); inv = { ...inv, fase: 'grava', t0: ctx.currentTime + .4 }; for (let i = 0; i < 9; i++) tique(inv.t0 + i * BI, i % 4 ? 900 : 1500); inv.p0 = agora() + .4; botoesInv(); $('invG').disabled = true; $('invM').textContent = 'Prepara…'; }
function fecharPasso() {
  const am = Camera.slots[0].amostras, ks = []; $('invG').disabled = false;
  for (let i = 0; i < 8; i++) { const t = inv.p0 + (4 + i / 2) * BI + .08, js = am.filter(a => Math.abs(a.t - t) < .16); if (js.length < 1) continue; const pose = PARADO.slice(); for (let q = 0; q < 9; q++) { const ok = js.filter(a => a.vis[q] > .45); if (!ok.length) continue; const r = ok[0].ang[q]; let m = r + ok.reduce((s, a) => s + (((a.ang[q] - r + 540) % 360) - 180), 0) / ok.length; if (q < 4 && m < -110) m += 360; pose[q] = Math.round(q === 8 ? lim(m, -30, 30) : q > 3 ? lim(m, -60, 110) : m); } ks.push([i / 2, pose]); }
  if (ks.length < 6) { inv.fase = 'espera'; $('invM').textContent = 'Perdi você de vista no meio. Afaste um pouco e tente de novo.'; botoesInv(); return; }
  const passo = { id: 'meu' + Date.now(), nome: '', n: 1, k: ks, familia: true }; if (Passos.amplitude(passo).slice(0, 8).every(a => a < 25)) { inv.fase = 'espera'; $('invM').textContent = 'Quase não vi movimento. Mexa bem os braços!'; botoesInv(); return; }
  inv.fase = 'mostra'; inv.passo = passo; inv.coreo = montar([{ b: 0, n: 4, p: passo }, { b: 4, n: 4, p: passo }, { b: 8, n: 4, p: passo }]); $('invM').textContent = 'Olha o seu passo! Dê um nome e guarde: ele entra nos refrões.'; botoesInv();
}
function cenaInventa() {
  Palco.fundo(g, W, H, 'sala', 0, 0); Camera.quadro(); const n = agora(), mostra = inv.fase === 'mostra', h = H * .6, w = Math.min(h * 16 / 9, W * .56); Camera.desenhar(g, W * .03, 26, w, w * 9 / 16, [PESSOAS[inv.dono].cor], true);
  Boneco.desenhar(g, inv.dono, mostra ? poseEm(inv.coreo, 4 + (n / BI) % 4) : PARADO, W * .8, H * .7, Math.min(H * .58, W * .36), { t: n, feliz: .6 });
  if (inv.fase === 'grava') { const b = (n - inv.p0) / BI; if (b >= 0 && b < 8) { txt(b < 4 ? String(4 - Math.floor(b)) : 'DANÇA!', W * .03 + w / 2, w * .28, b < 4 ? 130 : 70, b < 4 ? '#fff' : '#ffe14d'); $('invM').textContent = b < 4 ? 'Prepara…' : 'Valendo!'; } if (b > 8.4) fecharPasso(); }
}

// ---------- música da família ----------
let aj = null;
async function abrirArquivo(f) {
  const av = $('aviso'); av.textContent = 'Ouvindo a música para achar a batida…';
  try { const buf = await audio().decodeAudioData(await f.arrayBuffer()); if (buf.duration < 20) throw 0; const r = await Musicas.analisar(buf); av.textContent = ''; const nome = f.name.replace(/\.[^.]+$/, '').slice(0, 40); musica = { id: 'fam:' + nome, nome, bpm: r.bpm, inicio: r.inicio, buffer: buf, nivel: 1, palco: 'barras', cor: '#ff6a3d', cor2: '#ffd23f' }; }
  catch (e) { av.textContent = 'Não consegui abrir esse arquivo. Use um MP3, M4A ou WAV com pelo menos 20 segundos (músicas baixadas do Spotify ou Tidal são protegidas e não abrem).'; return; }
  $('ajN').textContent = musica.nome; aj = { taps: [] }; marcarNivel(1); ir('ajuste'); parar(); toca = tocarBuf(musica.buffer, 0); mostrarBpm();
}
const mostrarBpm = () => $('ajB').textContent = musica.bpm.toLocaleString('pt-BR') + ' batidas por minuto';
const acertaInicio = () => { const c = 240 / musica.bpm; musica.inicio = ((musica.inicio % c) + c) % c; mostrarBpm(); };
const marcarNivel = n => { musica.nivel = n; $('ajNivel').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', +b.dataset.n === n)); };
$('ajNivel').onclick = e => e.target.dataset.n && marcarNivel(+e.target.dataset.n);
$('ajMeio').onclick = () => { if (musica.bpm > 90) musica.bpm /= 2; acertaInicio(); }; $('ajDobro').onclick = () => { if (musica.bpm < 110) musica.bpm *= 2; acertaInicio(); };
const tap = () => { const t = pos(), a = aj.taps; if (a.length && t - a.at(-1) > 2) a.length = 0; a.push(t); if (a.length > 3) { const n = a.length, mx = (n - 1) / 2, my = a.reduce((s, v) => s + v, 0) / n, k = a.reduce((s, v, i) => s + (i - mx) * (v - my), 0) / a.reduce((s, v, i) => s + (i - mx) ** 2, 0); musica.bpm = Math.round(600 / k) / 10; musica.inicio = my - mx * k; acertaInicio(); } $('ajB').textContent = a.length < 4 ? 'Continue batendo… ' + a.length : musica.bpm.toLocaleString('pt-BR') + ' batidas por minuto'; };
$('ajTap').onpointerdown = tap; const primeira = () => { const c = 60 / musica.bpm, t = pos(); musica.inicio += Math.round((t - musica.inicio) / c) * c; acertaInicio(); }; $('ajPri').onpointerdown = primeira;
$('ajV').onclick = sair; $('ajOK').onclick = () => { parar(); buffers[musica.id] = musica.buffer; preparar(musica); };
$('bolas').innerHTML = [0, 1, 2, 3].map(() => '<i style="width:34px;height:34px;border-radius:50%;border:4px solid var(--tinta)"></i>').join('');
function cenaAjuste() { Palco.fundo(g, W, H, 'barras', Math.max(0, batida(pos())), 0); const b = batida(pos()); [...$('bolas').children].forEach((e, i) => { const on = b > 0 && Math.floor(b) % 4 === i && b % 1 < .5; e.style.background = on ? (i ? '#0fb5c9' : '#ff4f9a') : '#fff'; }); if (pos() > musica.buffer.duration) { toca = tocarBuf(musica.buffer, 0); } }

// ---------- tela inicial ----------
function listar() {
  $('gente').replaceChildren(...Object.entries(PESSOAS).sort(([a], [b]) => (gente.indexOf(a) + 1 || 9) - (gente.indexOf(b) + 1 || 9)).map(([id, c]) => { const b = document.createElement('button'), i = gente.indexOf(id); b.style.setProperty('--c', c.cor); b.setAttribute('aria-pressed', i >= 0); b.innerHTML = `<i>${i >= 0 ? i + 1 : '+'}</i>${c.ap}`; b.onclick = () => { const q = gente.indexOf(id); if (q >= 0) { if (gente.length > 1) gente.splice(q, 1); } else if (gente.length < 4) gente.push(id); else { $('aviso').textContent = 'São no máximo 4 de cada vez. Tire alguém para ' + c.ap + ' entrar.'; return; } $('aviso').textContent = ''; gravar('gente', gente); listar(); }; return b; }));
  const niv = ['', 'Fácil', 'Médio', 'Difícil'], rec = id => { const v = recordes[id + (modo === 'juntos' ? '_juntos' : '')]; return v ? 'Recorde ' + v.toLocaleString('pt-BR') : ''; };
  const cartao = (cls, t, linhas, c, f) => { const b = document.createElement('button'), x = document.createElement('b'), y = document.createElement('span'); b.className = cls; b.style.setProperty('--c', c); x.textContent = t; linhas.filter(Boolean).forEach(l => { const q = document.createElement('small'); q.textContent = l; y.append(q); }); b.append(x, y); b.onclick = f; return b; };
  $('musicas').replaceChildren(cartao('nova', 'Tocar do Spotify ou do Tidal', ['Cole o link e dancem'], '#1d1420', () => abrirEscuta()), ...nossas.map(m => cartao('', m.nome, [servico(m.url) + ' · ' + niv[m.n || 1], rec('vivo:' + m.nome)], CORES[sorte(m.nome)][0], () => abrirEscuta(m))));
  const pil = (id, t, f) => { const b = document.createElement('button'), q = document.createElement('small'); q.textContent = t; b.dataset.id = id; b.append(q); b.onclick = f; return b; }, rot = document.createElement('span'); rot.textContent = 'Do próprio jogo:';
  $('casa').replaceChildren(rot, ...Musicas.MUSICAS.map(m => pil(m.id, m.nome, () => preparar(m))), pil('fam', 'Arquivo de áudio', () => $('arquivo').click()), pil('inv', 'Inventar passo' + (meus.length ? ` (${meus.length})` : ''), inventar));
  $('modo').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.m === modo));
}
$('modo').onclick = e => { if (e.target.dataset.m) { modo = e.target.dataset.m; gravar('modo', modo); listar(); } };
$('arquivo').onchange = e => { const f = e.target.files[0]; e.target.value = ''; if (f) abrirArquivo(f); }; addEventListener('dragover', e => e.preventDefault()); addEventListener('drop', e => { e.preventDefault(); const f = e.dataTransfer.files[0]; if (f && cena === 'inicio') abrirArquivo(f); });
$('lugV').onclick = $('pSai').onclick = $('fSai').onclick = sair; $('lugOK').onclick = () => comecar(true); $('lugS').onclick = () => comecar(false); $('lugC').onclick = () => Camera.trocar();
$('pVai').onclick = continuar; $('fDeNovo').onclick = () => usaCam ? posicionar() : comecar(false);
$('invV').onclick = () => { inv = null; musica = null; Camera.fechar(); listar(); ir('inicio'); }; $('invG').onclick = gravarPasso; $('invS').onclick = () => { inv.passo.nome = $('invN').value.trim() || 'Passo ' + PESSOAS[inv.dono].ap; meus.push(inv.passo); guardarMeus(); $('invN').value = ''; inv.fase = 'espera'; $('invM').textContent = 'Guardado! Ele já entra nas próximas músicas.'; botoesInv(); };
addEventListener('keydown', e => { if (e.target.tagName === 'INPUT' || e.metaKey || e.ctrlKey || e.altKey) return; const k = e.key.toLowerCase();
  if (k === 'f') { document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen().catch(() => {}); }
  else if (cena === 'ajuste' && k === 't') tap(); else if (cena === 'ajuste' && k === 'p') primeira();
  else if (k === ' ' && cena === 'jogo') { e.preventDefault(); pausar(); } else if (k === ' ' && cena === 'pausa' && e.target === document.body) { e.preventDefault(); continuar(); } else if (k === 'escape' && cena === 'jogo') pausar(); });
document.addEventListener('visibilitychange', () => document.hidden && pausar()); tela.addEventListener('pointerdown', () => cena === 'jogo' && agora() - inicioJogo > 1 && pausar());

let ant = agora();
const CENAS = { inicio: cenaInicio, lugar: cenaLugar, jogo: cenaJogo, fim: cenaFim, inventa: cenaInventa, escuta: cenaEscuta, ajuste: cenaAjuste };
function laco() { const n = agora(), dt = Math.min(.05, n - ant); ant = n; try { CENAS[cena]?.(dt); porTocador(); } catch (e) { console.error(e); } requestAnimationFrame(laco); }
listar(); try { const v = JSON.parse(sessionStorage.getItem('baile')); if (v && Date.now() - v.t < 12e4) { abrirEscuta(nossas[v.item]); musica.nome ||= v.nome; $('esN').value ||= v.nome; nivelVivo(v.nivel); } sessionStorage.removeItem('baile'); } catch (e) {} laco();
window.Baile = { get base() { return base; }, get musica() { return musica; }, semelhanca, avaliar, preparar, comecar, terminar, get J() { return J; }, get coreo() { return coreo; }, get toca() { return toca; }, get cena() { return cena; }, nota, batida, tempo, pos };
}
