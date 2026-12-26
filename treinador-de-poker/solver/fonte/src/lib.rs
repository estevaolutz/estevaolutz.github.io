// Ponte entre o Treinador de Poker e o postflop-solver (Wataru Inariba). Licença AGPL-3.0-or-later.
use postflop_solver::*;
use wasm_bindgen::prelude::*;

#[cfg(all(feature = "mt", target_arch = "wasm32"))]
mod rayon_adapter;
/// roda no grupo de threads quando ele existe
fn em_paralelo<R: Send>(f: impl FnOnce() -> R + Send) -> R {
    #[cfg(all(feature = "mt", target_arch = "wasm32"))]
    unsafe { if let Some(p) = (*std::ptr::addr_of!(rayon_adapter::THREAD_POOL)).as_ref() { return p.install(f) } }
    f()
}

#[wasm_bindgen]
pub struct Jogo { g: PostFlopGame, it: u32 }

#[wasm_bindgen]
impl Jogo {
    /// ranges: 1326 pesos por jogador; board: 3 a 5 cartas (posto*4+naipe, naipes c d h s)
    #[wasm_bindgen(constructor)]
    pub fn new(oop: &[f32], ip: &[f32], board: &[u8], pote: i32, stack: i32, flop_b: &str, turn_b: &str, river_b: &str, raise: &str, max_f: u8, max_t: u8, max_r: u8, linha: &str, taxa: f64, teto: f64) -> Result<Jogo, String> {
        let (turn, river, st) = match board.len() { 3 => (NOT_DEALT, NOT_DEALT, BoardState::Flop), 4 => (board[3], NOT_DEALT, BoardState::Turn), 5 => (board[3], board[4], BoardState::River), _ => return Err("mesa inválida".into()) };
        let cards = CardConfig { range: [Range::from_raw_data(oop)?, Range::from_raw_data(ip)?], flop: [board[0], board[1], board[2]], turn, river };
        let b = |s: &str| BetSizeOptions::try_from((s, raise));
        let (f, t, r) = (b(flop_b)?, b(turn_b)?, b(river_b)?);
        let tree = TreeConfig { initial_state: st, starting_pot: pote, effective_stack: stack, rake_rate: taxa, rake_cap: teto,
            flop_bet_sizes: [f.clone(), f], turn_bet_sizes: [t.clone(), t], river_bet_sizes: [r.clone(), r],
            turn_donk_sizes: None, river_donk_sizes: None, add_allin_threshold: 1.5, force_allin_threshold: 0.15, merging_threshold: 0.1 };
        let mut tree = ActionTree::new(tree)?;
        // jogadas que já aconteceram nesta rua entram na árvore com o valor exato
        let mut real: Vec<Action> = vec![];
        for x in linha.split('/').filter(|x| !x.is_empty()) {
            let (n, v) = x.split_once(':').unwrap_or((x, "0"));
            let v: i32 = v.parse().map_err(|_| "valor inválido".to_string())?;
            tree.apply_history(&real)?;
            let a = match n { "check" => Action::Check, "call" => Action::Call, "bet" if v < stack => Action::Bet(v), "raise" if v < stack => Action::Raise(v), "bet" | "raise" | "allin" => Action::AllIn(stack), _ => return Err(format!("jogada desconhecida: {n}")) };
            let falta = !tree.available_actions().contains(&a);
            real.push(a);
            if falta {
                tree.add_line(&real)?;
                // o motor troca apostas quase totais por all-in
                let k = real.len() - 1;
                tree.apply_history(&real[..k])?;
                if !tree.available_actions().contains(&a) { real[k] = *tree.available_actions().iter().find(|x| matches!(x, Action::AllIn(_))).ok_or("aposta fora da árvore")?; }
            }
        }
        podar(&mut tree, &mut vec![], 0, false, board.len() - 3, &[max_f, max_t, max_r], &real)?;
        let g = PostFlopGame::with_config(cards, tree)?;
        Ok(Jogo { g, it: 0 })
    }
    pub fn memoria(&self, comprimida: bool) -> f64 { let m = self.g.memory_usage(); (if comprimida { m.1 } else { m.0 }) as f64 }
    pub fn alocar(&mut self, comprimida: bool) { self.g.allocate_memory(comprimida) }
    pub fn passo(&mut self) { let (g, i) = (&self.g, self.it); em_paralelo(|| solve_step(g, i)); self.it += 1 }
    /// quanto um adversário perfeito ainda ganharia, em fichas
    pub fn explorabilidade(&self) -> f32 { let g = &self.g; em_paralelo(|| compute_exploitability(g)) }
    pub fn finalizar(&mut self) { let g = &mut self.g; em_paralelo(|| finalize(g)); }
    pub fn historico(&mut self, h: &[usize]) { self.g.apply_history(h) }
    pub fn vez(&self) -> i32 { if self.g.is_terminal_node() { -2 } else if self.g.is_chance_node() { -1 } else { self.g.current_player() as i32 } }
    pub fn acoes(&self) -> String {
        self.g.available_actions().iter().map(|a| match a { Action::Fold => "fold:0".into(), Action::Check => "check:0".into(), Action::Call => "call:0".into(), Action::Bet(x) => format!("bet:{x}"), Action::Raise(x) => format!("raise:{x}"), Action::AllIn(x) => format!("allin:{x}"), _ => "?:0".into() }).collect::<Vec<String>>().join("/")
    }
    pub fn maos(&self, j: usize) -> Vec<u16> { self.g.private_cards(j).iter().map(|&(a, b)| a as u16 | ((b as u16) << 8)).collect() }
    pub fn pesos(&self, j: usize) -> Vec<f32> { self.g.weights(j).to_vec() }
    pub fn normalizados(&mut self, j: usize) -> Vec<f32> { self.g.cache_normalized_weights(); self.g.normalized_weights(j).to_vec() }
    pub fn estrategia(&self) -> Vec<f32> { self.g.strategy() }
    /// EV por ação e mão, em fichas, contando só o que vem deste ponto em diante
    pub fn ev_acoes(&mut self) -> Vec<f32> { self.g.cache_normalized_weights(); let p = self.g.current_player(); self.g.expected_values_detail(p) }
    pub fn equidade(&mut self, j: usize) -> Vec<f32> { self.g.cache_normalized_weights(); self.g.equity(j) }
}

/// limita quantas apostas e aumentos cabem em cada rua
fn podar(t: &mut ActionTree, h: &mut Vec<Action>, n: u8, chk: bool, rua: usize, max: &[u8; 3], real: &[Action]) -> Result<(), String> {
    t.apply_history(h)?;
    if t.is_terminal_node() || rua > 2 { return Ok(()) }
    for a in t.available_actions().to_vec() {
        let forte = matches!(a, Action::Bet(_) | Action::Raise(_) | Action::AllIn(_));
        h.push(a);
        let feita = real.starts_with(h);
        if forte && n >= max[rua] && !feita { t.remove_line(h)?; }
        else if a != Action::Fold {
            if a == Action::Call || (a == Action::Check && chk) { podar(t, h, 0, false, rua + 1, max, real)? }
            else { podar(t, h, n + forte as u8, a == Action::Check, rua, max, real)? }
        }
        h.pop();
    }
    Ok(())
}
