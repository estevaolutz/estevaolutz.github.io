// Mede quanto cada classe de mão rende depois do flop num pote a dois, com a taxa da sala.
// uso: medir <potes a medir> <saida> <parte> <de quantas> [precisao % do pote]
use postflop_solver::*;
use std::{collections::HashMap, fs, io::Write, time::Instant};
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
fn card_pair_to_index(a: u8, b: u8) -> usize { let (a, b) = (a.min(b) as usize, a.max(b) as usize); a * (101 - a) / 2 + b - 1 }
fn classe(a: u8, b: u8) -> usize { let (r, s) = ((a >> 2) as usize, (b >> 2) as usize); let (x, y) = (r.max(s), r.min(s)); if x == y { x * 14 } else if a & 3 == b & 3 { x * 13 + y } else { y * 13 + x } }
fn main() {
    let a: Vec<String> = std::env::args().collect();
    let (parte, de): (usize, usize) = (a[3].parse().unwrap(), a[4].parse().unwrap());
    let alvo: f32 = a.get(5).map(|x| x.parse().unwrap()).unwrap_or(0.6);
    let flops: Vec<([u8; 3], f64)> = fs::read_to_string("dados/flops.txt").unwrap().lines().map(|l| { let v: Vec<f64> = l.split(' ').map(|x| x.parse().unwrap()).collect(); ([v[0] as u8, v[1] as u8, v[2] as u8], v[3]) }).collect();
    let txt = fs::read_to_string(&a[1]).unwrap(); let l: Vec<&str> = txt.lines().collect();
    let mut out = fs::OpenOptions::new().create(true).append(true).open(&a[2]).unwrap();
    let ord = [2, 3, 4, 5, 0, 1];
    let mut n = 0;
    for sp in l.chunks(3) {
        let c: Vec<&str> = sp[0].split(|c| c == ' ' || c == '|').collect();
        let (id, pote, ja, jb): (usize, f32, usize, usize) = (c[0].parse().unwrap(), c[2].parse().unwrap(), c[3].parse().unwrap(), c[4].parse().unwrap());
        let inv: f32 = c[5].parse().unwrap();
        let cl: Vec<Vec<f32>> = (1..3).map(|k| sp[k].split_whitespace().map(|x| x.parse::<f32>().unwrap()).collect()).collect();
        let aoop = ord[ja] < ord[jb]; // o primeiro da lista fala antes?
        let rg: Vec<Vec<f32>> = (0..2).map(|j| { let q = &cl[if aoop { j } else { 1 - j }]; let mx = q.iter().cloned().fold(0f32, f32::max); let mut v = vec![0f32; 1326]; for x in 0u8..52 { for y in x + 1..52 { v[card_pair_to_index(x, y)] = if q[classe(x, y)] < 0. { 0. } else { (q[classe(x, y)] / mx).max(0.004) } } } v }).collect();
        for (fi, (f, w)) in flops.iter().enumerate() {
            n += 1; if n % de != parte { continue }
            let t0 = Instant::now();
            let (p, s) = ((pote * 10.).round() as i32, ((100. - inv) * 10.).round() as i32);
            let b = |x: &str| BetSizeOptions::try_from((x, "60%")).unwrap();
            let (fb, tb, rb) = if s as f32 / (p as f32) < 2.2 { (b("33%"), b("66%,a"), b("a")) } else { (b("50%"), b("66%"), b("75%")) };
            let tree = TreeConfig { initial_state: BoardState::Flop, starting_pot: p, effective_stack: s, rake_rate: 0.05, rake_cap: 100., flop_bet_sizes: [fb.clone(), fb], turn_bet_sizes: [tb.clone(), tb], river_bet_sizes: [rb.clone(), rb], turn_donk_sizes: None, river_donk_sizes: None, add_allin_threshold: 0., force_allin_threshold: 0.2, merging_threshold: 0.1 };
            let mut tree = ActionTree::new(tree).unwrap(); podar(&mut tree, &mut vec![], 0, false, 0, &[2, 1, 1]);
            let cards = CardConfig { range: [Range::from_raw_data(&rg[0]).unwrap(), Range::from_raw_data(&rg[1]).unwrap()], flop: *f, turn: NOT_DEALT, river: NOT_DEALT };
            let mut g = PostFlopGame::with_config(cards, tree).unwrap(); let m = g.memory_usage(); g.allocate_memory(m.0 > 2_500_000_000);
            let ex = solve(&mut g, 30, p as f32 * alvo / 100., false);
            g.back_to_root(); g.cache_normalized_weights();
            for j in 0..2 { // j: 0 fala primeiro
                let (e, q, nw) = (g.expected_values(j), g.equity(j), g.normalized_weights(j).to_vec());
                let mut s = vec![[0f64; 3]; 169];
                for (k, &(x, y)) in g.private_cards(j).iter().enumerate() { let c = classe(x, y); let z = nw[k] as f64; s[c][0] += z; s[c][1] += z * e[k] as f64 / 10.; s[c][2] += z * q[k] as f64; }
                let quem = if aoop { j } else { 1 - j };
                write!(out, "{id} {fi} {w} {quem}").unwrap(); for v in &s { write!(out, " {:.5e} {:.5e} {:.5e}", v[0], v[1], v[2]).unwrap(); } writeln!(out).unwrap();
            }
            eprintln!("{id} {} flop {fi} {:.1}s mem {}MB erro {:.2}% ", sp[0].split('|').nth(1).unwrap(), t0.elapsed().as_secs_f32(), m.0 >> 20, ex / p as f32 * 100.);
        }
    }
    let _: HashMap<u8, u8> = HashMap::new();
}
