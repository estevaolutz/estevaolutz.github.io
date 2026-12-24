#!/bin/bash
# Gera site/solver/{st,mt}: st = uma thread, mt = vários núcleos (exige cross-origin isolation)
set -e
cd "$(dirname "$0")"; OUT=${1:-pkg}; mkdir -p $OUT
RUSTFLAGS="-C target-feature=+simd128 -C link-arg=--max-memory=4294967296" cargo +nightly build --release --target wasm32-unknown-unknown --lib --features rapido --target-dir target-st
wasm-bindgen --target web --no-typescript --out-dir $OUT/st target-st/wasm32-unknown-unknown/release/solver_poker.wasm
RUSTFLAGS="-C target-feature=+atomics,+bulk-memory,+mutable-globals,+simd128 -C link-arg=--shared-memory -C link-arg=--import-memory -C link-arg=--max-memory=4294967296 -C link-arg=--export=__wasm_init_tls -C link-arg=--export=__tls_size -C link-arg=--export=__tls_align -C link-arg=--export=__tls_base -C link-arg=--export=__heap_base" cargo +nightly build --release --target wasm32-unknown-unknown --lib --features mt --target-dir target-mt -Z build-std=panic_abort,std
wasm-bindgen --target web --no-typescript --out-dir $OUT/mt target-mt/wasm32-unknown-unknown/release/solver_poker.wasm
W=node_modules/.bin/wasm-opt; [ -x $W ] || npm i --no-save --silent binaryen
for d in st mt; do $W -O4 --enable-simd --enable-bulk-memory --enable-mutable-globals --enable-threads --enable-nontrapping-float-to-int --enable-sign-ext --enable-reference-types --enable-multivalue $OUT/$d/solver_poker_bg.wasm -o $OUT/$d/o.wasm; mv $OUT/$d/o.wasm $OUT/$d/solver_poker_bg.wasm; done
