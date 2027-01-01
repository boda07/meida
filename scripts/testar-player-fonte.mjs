import assert from "node:assert/strict";
import { indiceInicial, indiceSeguinte } from "../web/src/lib/fallbackFontes.js";

const lista = ["a", "b", "c", "d"].map((provider) => ({ provider }));
const mortos = new Set(["c"]);

assert.equal(indiceInicial(lista, 1, mortos, false), 1);
assert.equal(indiceInicial(lista, 2, mortos, false), 3);
assert.equal(indiceInicial(lista, 2, mortos, true), 2);
assert.equal(indiceInicial([], 0, mortos, false), 0);

const tentadas = new Set(["b"]);
assert.equal(indiceSeguinte(lista, 1, mortos, tentadas), 3);
tentadas.add("d");
assert.equal(indiceSeguinte(lista, 3, mortos, tentadas), 0);
tentadas.add("a");
assert.equal(indiceSeguinte(lista, 0, mortos, tentadas), -1);
assert.equal(indiceSeguinte(lista, 0, new Set(["b", "c", "d"]), tentadas), -1);
assert.equal(indiceSeguinte([], 0, mortos, tentadas), -1);
console.log("9 verificações da escolha e do fallback de fontes passaram.");
