// Compara com o motor original (sem a nossa ponte) e testa a linha com valores exatos.
use solver_poker::Jogo; use postflop_solver::*;
fn main(){let o:Range="66+,A8s+,A5s-A4s,AJo+,K9s+,KQo,QTs+,JTs,96s+,85s+,75s+,65s,54s".parse().unwrap();let i:Range="QQ-22,AQs-A2s,ATo+,K5s+,KJo+,Q8s+,J8s+,T7s+,96s+,86s+,75s+,64s+,53s+".parse().unwrap();
 let f=flop_from_str("Td9d6h").unwrap();let t=card_from_str("Qc").unwrap();
 let bs=BetSizeOptions::try_from(("33%,75%","3x")).unwrap();
 let tc=TreeConfig{initial_state:BoardState::Turn,starting_pot:200,effective_stack:900,rake_rate:0.0,rake_cap:0.0,flop_bet_sizes:[bs.clone(),bs.clone()],turn_bet_sizes:[bs.clone(),bs.clone()],river_bet_sizes:[bs.clone(),bs],turn_donk_sizes:None,river_donk_sizes:None,add_allin_threshold:1.5,force_allin_threshold:0.15,merging_threshold:0.1};
 let mut g=PostFlopGame::with_config(CardConfig{range:[o,i],flop:f,turn:t,river:NOT_DEALT},ActionTree::new(tc).unwrap()).unwrap();g.allocate_memory(false);solve(&mut g,400,0.4,false);g.cache_normalized_weights();
 let media=|e:&[f32],w:&[f32]|compute_average(e,w);println!("original: EV {:.2} equidade {:.4}",media(&g.expected_values(0),g.normalized_weights(0)),media(&g.equity(0),g.normalized_weights(0)));
 let b=vec![f[0],f[1],f[2],t];let mut j=Jogo::new(o.raw_data(),i.raw_data(),&b,200,900,"33%","33%,75%","33%,75%","3x",9,9,9,"",0.0,0.0).unwrap();j.alocar(false);for _ in 0..200{j.passo()}println!("explorabilidade {:.3}",j.explorabilidade());j.finalizar();
 let ev=j.ev_acoes();let st=j.estrategia();let w=j.normalizados(0);let n=w.len();let k=st.len()/n;let mut s=0f64;let mut q=0f64;for h in 0..n{for a in 0..k{s+=(w[h]*st[a*n+h]*ev[a*n+h]) as f64}q+=w[h] as f64}println!("ponte:    EV {:.2}  acoes {}",s/q,j.acoes());
 let mut j=Jogo::new(o.raw_data(),i.raw_data(),&b,200,900,"33%","33%,75%","33%,75%","3x",2,2,1,"check:0/bet:91/raise:288/raise:640",0.0,0.0).unwrap();
 j.alocar(false);for _ in 0..60{j.passo()}j.finalizar();let mut h=vec![];for x in ["check:0","bet:91","raise:288","raise:640"]{j.historico(&h);let a=j.acoes();let p=a.split('/').position(|y|y==x).unwrap();println!("{a} -> {x}");h.push(p)}j.historico(&h);println!("{} vez {}",j.acoes(),j.vez());let e=j.ev_acoes();let n=e.len()/2;println!("EV fold {:?} call {:?}",&e[..3],&e[n..n+3]);
}
