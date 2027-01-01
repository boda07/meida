import assert from "node:assert/strict";
import { intervaloSalto, INTERVALOS_SALTO, destinoDoSalto } from "../web/src/components/tempoPlayer.js";
import { chaveDaRecap, destinoRecap, guardarRecap, lerRecap } from "../web/src/components/recapPlayer.js";

for (const n of INTERVALOS_SALTO) {
  assert.equal(intervaloSalto(n), n);
  assert.equal(destinoDoSalto(60, 120, -n), 60 - n);
  assert.equal(destinoDoSalto(60, 120, n), 60 + n);
}
assert.equal(intervaloSalto(42), 10);
assert.equal(intervaloSalto(undefined), 10);

const mapa = new Map();
globalThis.localStorage = { getItem: (chave) => mapa.get(chave), setItem: (chave, valor) => mapa.set(chave, valor) };
const e1 = chaveDaRecap("tv", 12, 1, 1);
const e2 = chaveDaRecap("tv", 12, 1, 2);
const intervalo = { start: 0, end: 42 };
assert.equal(destinoRecap(intervalo, 0, 900), 42);
assert.equal(destinoRecap(intervalo, 42, 900), null);
assert.equal(destinoRecap(intervalo, 2, 20), null);
assert.equal(destinoRecap({ start: 9, end: 4 }, 5, 900), null);
assert.equal(guardarRecap(e1, intervalo), true);
assert.deepEqual(lerRecap(e1), intervalo);
assert.equal(lerRecap(e2), null);
assert.equal(guardarRecap(e1, null), true);
assert.equal(lerRecap(e1), null);
console.log("Intervalos de salto e recapitulação por episódio verificados.");
