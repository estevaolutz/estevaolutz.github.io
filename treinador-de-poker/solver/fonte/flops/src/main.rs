// Resolve flops com antecedência e guarda as decisões do flop. Licença AGPL-3.0-or-later.
// uso: biblioteca <parte> <de quantas> <pasta de saida> [precisao % do pote] [limite de casos]
use postflop_solver::*;
use std::{fs, io::Write, time::Instant};
fn podar(t: &mut ActionTree, h: &mut Vec<Action>, n: u8, chk: bool, rua: usize, max: &[u8; 3]) {
    t.apply_history(h).unwrap();
    if t.is_terminal_node() || rua > 2 { return }
    for a in t.available_actions().to_vec() {
        let forte = matches!(a, Action::Bet(_) | Action::Raise(_) | Action::AllIn(_));
        h.push(a);
        if forte && n >= max[rua] { t.remove_line(h).unwrap(); }
        else if a != Action::Fold {
            if a == Action::Call || (a == Action::Check && chk) { podar(t, h, 0, false, rua + 1, max) }
            else { podar(t, h, n + forte as u8, a == Action::Check, rua, max) }
        }
        h.pop();
    }
}
fn nome(a: &Action) -> String { match a { Action::Fold => "fold:0".into(), Action::Check => "check:0".into(), Action::Call => "call:0".into(), Action::Bet(x) => format!("bet:{x}"), Action::Raise(x) => format!("raise:{x}"), Action::AllIn(x) => format!("allin:{x}"), _ => "?".into() } }
fn lista<T: std::fmt::Display>(v: impl Iterator<Item = T>) -> String { v.map(|x| x.to_string()).collect::<Vec<_>>().join(",") }
/// percorre só os nós do flop
fn andar(g: &mut PostFlopGame, h: &mut Vec<usize>, nomes: &mut Vec<String>, o: &mut Vec<String>) {
    g.apply_history(h);
    if g.is_terminal_node() || g.is_chance_node() { return }
    g.cache_normalized_weights();
    let p = g.current_player(); let ac = g.available_actions().to_vec();
    let (w, es, ev, eq) = (g.weights(p).to_vec(), g.strategy(), g.expected_values_detail(p), g.equity(p));
    let nw = g.normalized_weights(p).to_vec();
    o.push(format!("{{\"h\":[{}],\"v\":{p},\"a\":[{}],\"w\":[{}],\"nw\":[{}],\"s\":[{}],\"e\":[{}],\"q\":[{}]}}", nomes.iter().map(|x| format!("\"{x}\"")).collect::<Vec<_>>().join(","), ac.iter().map(|x| format!("\"{}\"", nome(x))).collect::<Vec<_>>().join(","),
        lista(w.iter().map(|x| (x * 1000.).round() / 1000.)), lista(nw.iter().map(|x| (x * 100.).round() / 100.)), lista(es.iter().map(|x| (x * 1000.).round() / 1000.)), lista(ev.iter().map(|x| (x * 10.).round() / 10.)), lista(eq.iter().map(|x| (x * 1000.).round() / 1000.))));
    for i in 0..ac.len() { h.push(i); nomes.push(nome(&ac[i])); andar(g, h, nomes, o); h.pop(); nomes.pop(); }
}
fn main() {
    let a: Vec<String> = std::env::args().collect();
    let (parte, de): (usize, usize) = (a[1].parse().unwrap(), a[2].parse().unwrap());
    let alvo: f32 = a.get(4).map(|x| x.parse().unwrap()).unwrap_or(1.);
    let lim: usize = a.get(5).map(|x| x.parse().unwrap()).unwrap_or(usize::MAX);
    let flops: Vec<[u8; 3]> = fs::read_to_string("flops.txt").unwrap().lines().map(|l| { let v: Vec<u8> = l.split(' ').map(|x| x.parse().unwrap()).collect(); [v[0], v[1], v[2]] }).collect();
    let txt = fs::read_to_string("faixas.txt").unwrap(); let l: Vec<&str> = txt.lines().collect();
    let casos: Vec<(usize, usize)> = (0..flops.len()).flat_map(|f| (0..l.len() / 3).map(move |s| (s, f))).collect();
    let mut feitos = 0;
    for (s, f) in casos.into_iter().filter(|(s, f)| (s + f) % de == parte) {
        let c: Vec<&str> = l[s * 3].split(' ').collect(); let (p, st): (i32, i32) = (c[1].parse().unwrap(), c[2].parse().unwrap());
        let arq = format!("{}/{}_{}.json", a[3], c[0], lista(flops[f].iter()).replace(',', "-"));
        if fs::metadata(&arq).is_ok() { continue }
        if feitos >= lim { break } feitos += 1;
        let t0 = Instant::now();
        let rg: Vec<Vec<f32>> = (1..3).map(|k| l[s * 3 + k].split(' ').map(|x| x.parse().unwrap()).collect()).collect();
        let b = |x: &str, r: &str| BetSizeOptions::try_from((x, r)).unwrap();
        let raso = (st as f32) < 6. * p as f32;
        let (fb, tb, rb) = if raso { (b("33%,66%", "60%"), b("66%,a", "a"), b("66%,a", "a")) } else { (b("33%,75%", "60%"), b("66%", "60%"), b("66%", "60%")) };
        let monta = |fb: BetSizeOptions| { let cfg = TreeConfig { initial_state: BoardState::Flop, starting_pot: p, effective_stack: st, rake_rate: 0.05, rake_cap: 100., flop_bet_sizes: [fb.clone(), fb], turn_bet_sizes: [tb.clone(), tb.clone()], river_bet_sizes: [rb.clone(), rb.clone()], turn_donk_sizes: None, river_donk_sizes: None, add_allin_threshold: 0., force_allin_threshold: 0.2, merging_threshold: 0.1 };
            let mut t = ActionTree::new(cfg).unwrap(); podar(&mut t, &mut vec![], 0, false, 0, &[2, 1, 1]);
            PostFlopGame::with_config(CardConfig { range: [Range::from_raw_data(&rg[0]).unwrap(), Range::from_raw_data(&rg[1]).unwrap()], flop: flops[f], turn: NOT_DEALT, river: NOT_DEALT }, t).unwrap() };
        let mut g = monta(fb); let m = g.memory_usage(); g.allocate_memory(m.0 > 2_800_000_000);
        let ex = solve(&mut g, 120, p as f32 * alvo / 100., false) / p as f32 * 100.;
        g.back_to_root(); g.cache_normalized_weights();
        let mut o = vec![]; let maos: Vec<String> = (0..2).map(|j| lista(g.private_cards(j).iter().map(|&(x, y)| x as u32 * 52 + y as u32))).collect();
        let ev: Vec<f32> = (0..2).map(|j| compute_average(&g.expected_values(j), g.normalized_weights(j))).collect();
        let eq: Vec<f32> = (0..2).map(|j| compute_average(&g.equity(j), g.normalized_weights(j))).collect();
        andar(&mut g, &mut vec![], &mut vec![], &mut o);
        let tmp = arq.clone() + ".tmp";
        writeln!(fs::File::create(&tmp).unwrap(), "{{\"k\":\"{}\",\"f\":[{}],\"p\":{p},\"st\":{st},\"erro\":{ex:.2},\"ev\":[{},{}],\"eq\":[{},{}],\"m\":[[{}],[{}]],\"n\":[{}]}}", c[0], lista(flops[f].iter()), ev[0], ev[1], eq[0], eq[1], maos[0], maos[1], o.join(",")).unwrap();
        fs::rename(&tmp, &arq).unwrap();
        eprintln!("{arq} {:.1}s mem {}MB erro {ex:.2}% nos {}", t0.elapsed().as_secs_f32(), m.0 >> 20, o.len());
    }
}
