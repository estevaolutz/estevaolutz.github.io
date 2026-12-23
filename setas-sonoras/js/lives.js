/* Setas Sonoras (EN: Arrowtone) — Lutz Lab
 * lives.js: vidas globais e persistentes (padrão do gênero).
 *
 *  - Contador único para o jogo todo, máximo MAX (5). Errar um toque consome 1 vida.
 *  - Passar de fase NÃO devolve vidas.
 *  - Vidas voltam só por: anúncio recompensado (+1), moedas na loja (+1 ou encher), compra de pacote
 *    (encher) ou de vidas infinitas temporárias (monetization.js) e, se REGEN_ENABLED, 1 vida a cada
 *    REGEN_MINUTES minutos de relógio (contados a partir da primeira vida perdida).
 *  - Com 0 vidas não se começa fase (aparece a tela de recarga).
 *  - Fica em SS.save.data.lives = { n, ts, infiniteUntil } (localStorage com try/catch, em core.js).
 */
(function (SS) {
  'use strict';
  const Lives = {
    MAX: 5,
    REGEN_ENABLED: true,   // ← false desliga a recarga por tempo (vidas só por anúncio/loja)
    REGEN_MINUTES: 30,     // ← 1 vida a cada 30 minutos
    COST_ONE: 60,          // moedas por +1 vida
    COST_REFILL: 250,      // moedas para encher
    now: () => Date.now(), // trocável nos testes (simular o relógio)

    data() {
      const d = SS.save.data;
      if (!d.lives || typeof d.lives !== 'object') d.lives = { n: Lives.MAX, ts: 0, infiniteUntil: 0 };
      const L = d.lives;
      if (!(L.n >= 0)) L.n = Lives.MAX;
      L.n = Math.min(Lives.MAX, Math.floor(L.n));
      if (!(L.ts >= 0)) L.ts = 0;
      if (!(L.infiniteUntil >= 0)) L.infiniteUntil = 0;
      return L;
    },
    period() { return Lives.REGEN_MINUTES * 60000; },
    /** Aplica a recarga por tempo. */
    sync() {
      const L = Lives.data(), now = Lives.now();
      if (L.ts > now) L.ts = now;                   // relógio do aparelho voltou: recomeça a contagem
      if (L.n >= Lives.MAX) { L.ts = now; return L; }
      if (!Lives.REGEN_ENABLED) return L;
      const k = Math.floor((now - L.ts) / Lives.period());
      if (k > 0) {
        L.n = Math.min(Lives.MAX, L.n + k);
        L.ts = L.n >= Lives.MAX ? now : L.ts + k * Lives.period();
        SS.save.write();
      }
      return L;
    },
    count() { return Lives.sync().n; },
    infinite() { return Lives.data().infiniteUntil > Lives.now(); },
    infiniteLeft() { return Math.max(0, Lives.data().infiniteUntil - Lives.now()); },
    full() { return Lives.count() >= Lives.MAX; },
    canPlay() { return Lives.infinite() || Lives.count() > 0; },
    /** Erro do jogador: consome 1 vida (nada com vidas infinitas). Devolve se ainda dá para jogar. */
    consume() {
      if (Lives.infinite()) return true;
      const L = Lives.sync();
      if (L.n <= 0) return false;
      if (L.n >= Lives.MAX) L.ts = Lives.now();      // começa a contar a recarga na primeira vida perdida
      L.n--;
      SS.save.write();
      return L.n > 0;
    },
    add(k) {
      const L = Lives.sync();
      L.n = Math.min(Lives.MAX, L.n + (k || 1));
      if (L.n >= Lives.MAX) L.ts = Lives.now();
      SS.save.write();
      return L.n;
    },
    refill() { return Lives.add(Lives.MAX); },
    addInfinite(ms) {
      const L = Lives.data();
      L.infiniteUntil = Math.max(Lives.now(), L.infiniteUntil) + ms;
      Lives.refill();
    },
    /** ms até a próxima vida (0 se cheias, infinitas ou recarga desligada). */
    nextIn() {
      if (Lives.infinite() || !Lives.REGEN_ENABLED) return 0;
      const L = Lives.sync();
      if (L.n >= Lives.MAX) return 0;
      return Math.max(0, Lives.period() - (Lives.now() - L.ts));
    },
    fmt(ms) {
      const s = Math.ceil(ms / 1000), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), ss = s % 60;
      const p = n => String(n).padStart(2, '0');
      return h ? h + ':' + p(m) + ':' + p(ss) : m + ':' + p(ss);
    },
    /** Texto curto de estado: "+1 vida em 12:34" / "Vidas cheias" / "Infinitas: 1:59:00". */
    status() {
      if (Lives.infinite()) return SS.t('infiniteFor', Lives.fmt(Lives.infiniteLeft()));
      if (Lives.full()) return SS.t('livesFull');
      const ms = Lives.nextIn();
      return ms ? SS.t('nextLife', Lives.fmt(ms)) : '';
    }
  };
  SS.Lives = Lives;
})(window.SS);
