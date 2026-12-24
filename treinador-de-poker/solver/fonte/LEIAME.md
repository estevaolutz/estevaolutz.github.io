# Solver do Treinador de Poker

Licença AGPL-3.0-or-later (veja LICENSE). Usa o postflop-solver, de Wataru Inariba:
https://github.com/b-inary/postflop-solver (commit 9d1509fe5077d019825f833eed04b16d342dfda1), com o ajuste de postflop-solver.patch.
rayon_adapter.rs e workerHelpers.js vêm do wasm-postflop e do wasm-bindgen-rayon (Google, Apache 2.0).

Para construir: clone o motor em ../ext/postflop-solver, aplique o patch, instale Rust nightly com rust-src e o alvo wasm32-unknown-unknown, wasm-bindgen-cli e Node, e rode ./construir.sh.
Conferência contra o motor original: cargo run --release --example confere
