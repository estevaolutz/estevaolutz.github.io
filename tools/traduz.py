# Aplicado uma vez sobre a versão web de 23/12/2026: troca cada texto por tr("português","inglês") e liga o app (anúncios, voltar, convite).
import re,sys
J=open('www/jogo.js').read(); R=open('www/regras.js').read(); H=open('www/index.html').read(); C=open('www/estilo.css').read()
def q(s): return s
def sub(txt,pares):
    for a,b in pares:
        n=txt.count(a)
        if n<1: sys.exit('NÃO ACHEI: '+a[:120])
        txt=txt.replace(a,b)
    return txt
def S(p,e): # string simples entre aspas
    return ('"'+p+'"','tr("'+p+'","'+e+'")')
def T(p,e): # template
    return ('`'+p+'`','tr(`'+p+'`,`'+e+'`)')
J=sub(J,[
 S("Mar inimigo","Enemy waters"), S("Volume da música e dos efeitos","Music and effects volume"),
 T('<h2>Som</h2>${row("m","Música")}${row("e","Efeitos")}','<h2>Sound</h2>${row("m","Music")}${row("e","Effects")}'),
 S("Fechar","Close"), S("Comandante","Commander"),
 T("${G.me.name} já escondeu a frota.\\nAgora é a sua vez de posicionar os navios.","${G.me.name} has hidden their fleet.\\nNow it is your turn to place your ships."),
 T("Sou ${G.op.name}","I am ${G.op.name}"), T("Sou ${n}","I am ${n}"),
 S("As duas frotas estão no mar. Você atira primeiro.","Both fleets are at sea. You fire first."),
 T("Esperando ${foe()}","Waiting for ${foe()}"), T("Frota de ${G.me.name}","${G.me.name}'s fleet"), S("Posicione sua frota","Place your fleet"),
 S("A batalha começa quando os dois estiverem prontos.","The battle starts when both of you are ready."),
 S("Arraste os navios para o mar. Toque num navio para girar.","Drag your ships into the sea. Tap a ship to rotate it."),
 T("${foe()} já está pronto.","${foe()} is ready."), S("Tudo no lugar. Arraste para ajustar ou toque em Pronto.","All set. Drag to adjust, or tap Ready."),
 T("${TYPES[t].n}, faltam ${n}","${TYPES[t].n}, ${n} left"), S("Frota no mar.","Fleet at sea."), S("Nenhum navio encosta em outro, nem na diagonal.","Ships can never touch, not even diagonally."),
 S("Não cabe aí: um navio não pode encostar em outro.","It doesn't fit there: ships can't touch each other."), S("Sem espaço para girar aqui.","No room to rotate here."),
 S("Próximo navio: em pé.","Next ship: vertical."), S("Próximo navio: deitado.","Next ship: horizontal."),
 T("${coord(r,c)} é água com certeza.","${coord(r,c)} is definitely water."), T("Você já atirou em ${coord(r,c)}.","You already fired at ${coord(r,c)}."),
 T("${foe()} usou o sonar perto de ${coord(x.r,x.c)}.","${foe()} used sonar near ${coord(x.r,x.c)}."),
 T('Sonar: ${x.n} ${x.n>1?"casas":"casa"} de navio em volta de ${coord(x.r,x.c)}.','Sonar: ${x.n} ship ${x.n>1?"squares":"square"} around ${coord(x.r,x.c)}.'),
 T("Sonar: só água em volta de ${coord(x.r,x.c)}.","Sonar: only water around ${coord(x.r,x.c)}."),
 T("O avião de ${foe()} sobrevoou a linha ${x.r+1}.","${foe()}'s plane flew over row ${x.r+1}."),
 T('O avião viu navio em ${x.cs.map(c=>coord(x.r,c)).join(", ")}.','The plane spotted ships at ${x.cs.map(c=>coord(x.r,c)).join(", ")}.'),
 T("O avião não viu nada na linha ${x.r+1}.","The plane saw nothing on row ${x.r+1}."),
 T("O torpedo de ${foe()} passou direto pela coluna ${LET[x.c]}.","${foe()}'s torpedo ran straight through column ${LET[x.c]}."),
 T("O torpedo passou direto pela coluna ${LET[x.c]}.","The torpedo ran straight through column ${LET[x.c]}."),
 T("Afundaram seu ${n(h)}!","Your ${n(h)} was sunk!"), T("Acertaram você em ${at}!","You were hit at ${at}!"), T("Água em ${at}.","Miss at ${at}."),
 T("Você afundou o ${n(h)}!","You sank the ${n(h)}!"), T("Acertou em ${at}!","Hit at ${at}!"),
 S("torpedo na água","torpedo missed"), ('"afundou "','tr("afundou ","sank ")'), S("acertou","hit"), ('"água")','tr("água","miss"))'),
 T("Sua vez, ${G.me.name}","Your turn, ${G.me.name}"), S("Sua vez","Your turn"),
 T('Vez ${G.kind==="solo"?"do":"de"} ${foe()}',"${foe()}'s turn"),
 S("Toque no mar para mirar e depois em Fogo.","Tap the sea to aim, then tap Fire."), S("Toque no mar para mirar.","Tap the sea to aim."), S("Espere os tiros dele.","Brace for incoming fire."),
 T('Tiros de ${G.me.name}:\\n${G.log?G.log.t.join("\\n"):""}','Shots by ${G.me.name}:\\n${G.log?G.log.t.join("\\n"):""}'),
 S("Fogo!","Fire!"),S("Lançar!","Launch!"),S("Decolar!","Take off!"),S("Escutar!","Listen!"),S("Aguarde","Wait"),S("Escolha a mira","Pick a target"),
 ('"Coluna "','tr("Coluna ","Column ")'),('"Linha "','tr("Linha ","Row ")'),(' Vale um tiro."','"+tr(" Vale um tiro."," Costs one shot.")'),
 S("Frota inimiga","Enemy fleet"),S("Sua frota","Your fleet"),
 S("Primeira vitória","First victory"),S("Vença uma partida.","Win a match."),S("Trinca","Hat-trick"),S("Acerte 3 tiros na mesma rodada.","Hit 3 shots in the same round."),
 S("Olho de águia","Eagle eye"),S("Vença acertando 35% dos tiros ou mais.","Win with 35% accuracy or better."),S("Muralha","Iron wall"),S("Vença perdendo no máximo 2 navios.","Win losing no more than 2 ships."),
 S("Por um fio","By a thread"),S("Vença com um único navio boiando.","Win with a single ship afloat."),S("Relâmpago","Lightning"),S("Vença a Rápida com até 40 tiros.","Win a Quick match in 40 shots or fewer."),
 S("Grande guerra","Great war"),S("Vença uma partida Clássica.","Win a Classic match."),S("Arsenal completo","Full arsenal"),S("Vença usando os três poderes.","Win using all three powers."),
 S("Xeque no Almirante","Admiral down"),S("Vença o robô mais difícil.","Beat the toughest opponent."),S("Mar dominado","Ruler of the seas"),S("Vença 3 seguidas contra o computador.","Win 3 in a row against the computer."),
 S("Duelo de amigos","Friendly duel"),S("Termine uma partida contra outra pessoa.","Finish a match against another person."),
 T("Novo recorde: ${G.me.st.shots} tiros (era ${b}).","New record: ${G.me.st.shots} shots (was ${b})."),T("Seu primeiro recorde aqui: ${G.me.st.shots} tiros.","Your first record here: ${G.me.st.shots} shots."),T("Seu recorde é de ${b} tiros.","Your record is ${b} shots."),
 S("Fim da batalha","Battle over"),S("A frota inimiga está no fundo.","The enemy fleet is on the seabed."),S("Os navios em amarelo sobraram.","The ships in yellow survived."),
 ('+" venceu!"','+tr(" venceu!"," wins!")'),S("Vitória!","Victory!"),S("Sua frota afundou","Your fleet was sunk"),
 ('"Boa batalha. "','tr("Boa batalha. ","Good battle. ")'),("}Placar: $",'}${tr("Placar","Score")}: $'),
 ('row("Tiros"','row(tr("Tiros","Shots")'),('row("Acertos"','row(tr("Acertos","Hits")'),('row("Pontaria"','row(tr("Pontaria","Accuracy")'),('row("Navios afundados"','row(tr("Navios afundados","Ships sunk")'),
 ('${G.rounds>1?"rodadas":"rodada"} em ','${G.rounds>1?tr("rodadas","rounds"):tr("rodada","round")} ${tr("em","in")} '),
 T("Esperando ${foe()}…","Waiting for ${foe()}…"),T("${foe()} quer revanche. Jogar!","${foe()} wants a rematch. Play!"),S("Jogar de novo","Play again"),
 S("Ver os mares","View the seas"),S("Voltar ao início","Back to menu"),
 ('" com poderes"','tr(" com poderes"," with powers")'),("<td>${b} tiros</td>",'<td>${b} ${tr("tiros","shots")}</td>'),
 ("<h2>Medalhas</h2><p>${R.medals.length} de ${MEDALS.length}. Partidas: ${R.games}, vitórias: ${R.wins}.</p>",'<h2>${tr("Medalhas","Medals")}</h2><p>${tr(`${R.medals.length} de ${MEDALS.length}. Partidas: ${R.games}, vitórias: ${R.wins}.`,`${R.medals.length} of ${MEDALS.length}. Matches: ${R.games}, wins: ${R.wins}.`)}</p>'),
 ("<h3>Vitórias com menos tiros</h3>",'<h3>${tr("Vitórias com menos tiros","Wins with the fewest shots")}</h3>'),
 S("Entendi","Got it"),("<h2>Sair da partida?</h2>",'<h2>${tr("Sair da partida?","Leave the match?")}</h2>'),
 T("A partida com ${esc(foe())} acaba para os dois.","The match with ${esc(foe())} ends for both of you."),S("Você pode guardar esta partida e continuar depois.","You can save this match and continue later."),
 S("Continuar jogando","Keep playing"),S("Sair","Leave"),S("Guardar e sair","Save and exit"),S("Desistir da partida","Give up the match"),
 S("Partida retomada.","Match resumed."),S("Continuar","Continue"),
 ("} contra ${s.op.name}, ",'} ${tr("contra","vs")} ${s.op.name}, '),
 S("Não deu para carregar a conexão","Couldn't load the connection"),S("Verifique a internet e abra a página de novo.","Check your internet and open the game again."),
 S("Sala não encontrada","Room not found"),T("Confira o código ${R.code} ou peça uma sala nova.","Check the code ${R.code} or ask for a new room."),
 S("Sem conexão","No connection"),S("Não deu para falar com o servidor. Verifique a internet e tente de novo.","Couldn't reach the server. Check your internet and try again."),
 S("Sala cheia","Room full"),S("Essa sala já tem dois jogadores.","This room already has two players."),S("Adversário","Opponent"),
 T("${foe()} entrou na partida.","${foe()} joined the match."),
 ("<h2>${esc(n)} saiu</h2><p>Placar final: ",'<h2>${esc(n)} ${tr("saiu","left")}</h2><p>${tr("Placar final","Final score")}: '),
 T("${n} saiu da partida","${n} left the match"),S("A batalha terminou sem vencedor.","The battle ended with no winner."),
 S("O outro aparelho não respondeu. Confira o código e a internet dos dois.","The other device didn't answer. Check the code and both connections."),
 T("A conexão com ${foe()} caiu. A partida está guardada e continua de onde parou assim que os dois voltarem.","The connection with ${foe()} dropped. The match is saved and continues as soon as you are both back."),
 S("Jogador 2","Player 2"),S("Criando a sala…","Creating room…"),S("<h2>Falta o código</h2><p>O código da sala tem 4 letras ou números.</p>","<h2>Missing code</h2><p>The room code has 4 letters or numbers.</p>"),S("Entrando…","Joining…"),
 S("Link copiado. Mande para o outro jogador.","Link copied. Send it to the other player."),
 ("location.origin+location.pathname+\"?sala=\"",'"https://estevaolutz.github.io/batalha-naval/?sala="'),
 ('if(navigator.share){ try{ await navigator.share({title:"Batalha Naval",text:`Bora jogar Batalha Naval? Código da sala: ${NET.room.code}`,url:link()}); }catch(e){} }',
  'const o={title:tr("Batalha Naval","Navy Battle"),text:tr(`Bora jogar Batalha Naval? Código da sala: ${NET.room.code}`,`Fancy a game of Navy Battle? Room code: ${NET.room.code}`),url:link()}; if(APP.share||navigator.share){ try{ await (APP.share?APP.share(o):navigator.share(o)); }catch(e){} }'),
 # anúncio só depois de uma partida terminada, na saída do resultado; nunca entre dois aparelhos que combinam revanche
 ("result(); return false; } again(); return false; }]","result(); return false; } APP.anuncio(again); return false; }]"),
 ('"line",()=>{ leave(); }]]);\n}','"line",()=>{ APP.anuncio(leave); }]]);\n}'),
 ('store.set("bn2-recordes",R); save();','store.set("bn2-recordes",R); save(); APP.fimDePartida();'),
 ('$("b-medals").onclick=medals;','$("b-medals").onclick=medals; $("b-cfg").onclick=()=>APP.ajustes();'),
])
# ajuda inteira
a=J.index("function help(){"); b=J.index("/* ---------- sair e voltar")
J=J[:a]+'''function help(){ const p=POWERS; sheet_(tr(`<h2>Como jogar</h2><p>Esconda sua frota e afunde a do outro. Cada jogador dá <b>3 tiros por rodada</b>, acertando ou não.</p>
  <h3>Mirar</h3><p>Toque no mar ou arraste o dedo para mirar com a lupa. Aperte <b>Fogo!</b> ou toque de novo na mira para atirar.</p>
  <h3>Navios</h3><p>Nenhum navio encosta em outro, nem na diagonal. Por isso, quando um afunda, a água em volta dele aparece marcada.</p>
  <h3>Poderes</h3><p>Um de cada por partida, e cada uso vale um tiro.<br><b>Sonar:</b> ${p.sonar.d}<br><b>Torpedo:</b> ${p.torp.d}<br><b>Avião:</b> ${p.plane.d}</p>`,
  `<h2>How to play</h2><p>Hide your fleet and sink the other one. Each player fires <b>3 shots per round</b>, hit or miss.</p>
  <h3>Aiming</h3><p>Tap the sea, or drag your finger to aim with the magnifier. Press <b>Fire!</b> or tap the target again to shoot.</p>
  <h3>Ships</h3><p>Ships never touch, not even diagonally. So when one sinks, the water around it gets marked.</p>
  <h3>Powers</h3><p>One of each per match, and each use costs one shot.<br><b>Sonar:</b> ${p.sonar.d}<br><b>Torpedo:</b> ${p.torp.d}<br><b>Plane:</b> ${p.plane.d}</p>`),[[tr("Entendi","Got it"),"red"]]); }

'''+J[b:]
# o convite por endereço (?sala=) é da versão web
i=J.index("const sala=new URLSearchParams"); J=J[:i].rstrip()+"\n"
open('www/jogo.js','w').write(J)

BE={'Peixinho':'Little Fish','Muito fácil':'Very easy','Só dá 1 tiro por rodada e atira para qualquer lado.':'Fires only 1 shot per round, in any direction.',
'Ué, acertei?!':'Huh, I hit something?!','Glub! Que sorte!':'Glub! Lucky me!','Glub glub…':'Glub glub…','Ops, só água!':'Oops, just water!','Cadê os navios?':'Where are the ships?','Afundei um! Sem querer!':'I sank one! By accident!','Ai, minha nadadeira!':'Ouch, my fin!','Você é bom nisso!':"You're good at this!",'Glub… esse era bonito.':'Glub… that was a pretty one.','Glub? Eu ganhei?':'Glub? Did I win?','Você ganhou! Que batalha!':'You won! What a battle!',
'Marujo':'Sailor','Fácil':'Easy','Distraído: esquece onde acertou e atira onde já é água.':'Absent-minded: forgets his hits and shoots at known water.','Opa! Pegou em alguma coisa.':'Whoa! That hit something.','Eita, acertei!':'Hey, a hit!','Hum… água de novo.':'Hmm… water again.','Eu ia jurar que era ali.':'I could have sworn it was there.','Errei. Estava olhando a gaivota.':'Missed. I was watching the seagull.','Afundou! O capitão vai adorar.':'It sank! The captain will love this.','Capitão, tem um furo aqui!':"Captain, there's a hole here!",'Isso não estava no contrato.':"This wasn't in my contract.",'Lá se vai o meu beliche…':'There goes my bunk…','Ganhei! Nem eu acredito.':"I won! I can't believe it either.",'Vou esfregar convés pro resto da vida.':"I'll be scrubbing decks for life.",
'Capitão':'Captain','Normal':'Normal','Varre o mar em xadrez e persegue o navio que acertou.':'Sweeps the sea in a checkerboard and hunts down ships he hits.','Na mosca!':'Bullseye!','Ajustar a mira. De novo ali!':'Adjust aim. Same spot again!','Senti o cheiro da pólvora.':'I love the smell of gunpowder.','Você se esconde bem.':'You hide well.','Recarregar!':'Reload!','Água… por enquanto.':'Water… for now.','Menos um na sua frota.':'One less in your fleet.','Direto para o fundo!':'Straight to the bottom!','Belo tiro.':'Nice shot.','Controle de danos, já!':'Damage control, now!','Vai pagar por esse navio.':"You'll pay for that ship.",'O mar é meu. Boa batalha.':'The sea is mine. Good battle.','Você comanda bem. Meus respeitos.':'You command well. My respects.',
'Almirante':'Admiral','Difícil':'Hard','Calcula em que casa cada navio que falta pode estar.':'Works out where every remaining ship could be.','Como previsto.':'As expected.','Coordenadas confirmadas.':'Coordinates confirmed.','A probabilidade não mente.':'Probability never lies.','Uma hipótese a menos.':'One less hypothesis.','Isso também é informação.':'That is information too.','O cerco está fechando.':'The net is closing.','Alvo eliminado. Próximo.':'Target destroyed. Next.','Restam poucos, comandante.':'Few remain, commander.','Interessante…':'Interesting…','Um acerto. Não se acostume.':"A hit. Don't get used to it.",'Perda aceitável.':'Acceptable loss.','O resultado era só questão de tempo.':'It was only a matter of time.','Impossível. Refaçam os cálculos!':'Impossible. Redo the calculations!',
'Porta-aviões':'Carrier','Destroyer':'Destroyer','Hidroavião':'Seaplane','Encouraçado':'Cruiser','Submarino':'Submarine','Rápida':'Quick','Clássica':'Classic','Torpedo':'Torpedo','Avião':'Plane','Sonar':'Sonar',
'Escuta uma área de 3 × 3 e conta quantas casas de navio há nela.':'Listens to a 3 × 3 area and counts the ship squares in it.','Sobe pela coluna e explode no primeiro navio que encontrar.':'Runs up the column and hits the first ship it meets.','Sobrevoa a linha inteira e mostra onde há navio.':'Flies over the whole row and shows where ships are.'}
R=sub(R,[('"%s"'%p,'tr("%s","%s")'%(p,e)) for p,e in BE.items() if p!=e])
R=R.replace('"use strict";\n','"use strict";\nif(typeof tr==="undefined") globalThis.tr=p=>p;   // nos testes em Node não há idioma\n',1)
open('www/regras.js','w').write(R)

H=re.sub(r'<!-- og:inicio.*?og:fim -->\n','',H,flags=re.S)
HE=[('<script src="/lib/voltar.js" defer></script>\n',''),('<a class="back" href="/">‹ Voltar</a>',''),('/lib/vendor/peerjs.min.js','lib/peerjs.min.js'),('?v=5',''),
 ('<script src="regras.js">','<script src="idioma.js"></script><script src="anuncios.config.js"></script><script src="app.js"></script><script src="regras.js">'),
 ('<button class="btn line" id="b-medals">Medalhas</button>','<button class="btn line" id="b-medals">Medalhas</button><button class="btn line" id="b-cfg">Ajustes</button>')]
H=sub(H,HE); open('www/index.html','w').write(H)
C+='''
/* app: respeita o recorte da câmera e o idioma */
.hero .round{top:calc(12px + env(safe-area-inset-top));right:calc(12px + env(safe-area-inset-right))}
.home .two .btn{padding:0 8px}
.cfg{display:flex;justify-content:space-between;align-items:center;gap:12px;min-height:50px;font-weight:700;font-size:18px}.cfg .seg{margin:0;width:220px}.cfg .seg button{min-height:44px}
'''
open('www/estilo.css','w').write(C)
