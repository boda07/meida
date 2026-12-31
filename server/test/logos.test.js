// Logotipos do TMDB para o hero (`services/tmdb/logos.js`).
import { test } from "node:test";
import assert from "node:assert/strict";
import { pickLogo, getLogo } from "../src/services/tmdb/logos.js";

const logo = (file_path, iso_639_1, vote_average = 5, width = 800) => ({
  file_path,
  iso_639_1,
  vote_average,
  width,
});

test("escolhe o logo do idioma pedido", () => {
  const logos = [logo("/en.png", "en", 9), logo("/pt.png", "pt", 5)];
  assert.equal(pickLogo(logos, "pt"), "/pt.png");
  assert.equal(pickLogo(logos, "en"), "/en.png");
});

test("cai para sem idioma e depois para ingles", () => {
  assert.equal(pickLogo([logo("/en.png", "en"), logo("/neutro.png", null)], "pt"), "/neutro.png");
  assert.equal(pickLogo([logo("/fr.png", "fr"), logo("/en.png", "en")], "pt"), "/en.png");
});

test("dentro do idioma escolhe o mais votado e depois o maior", () => {
  const logos = [logo("/a.png", "pt", 5, 1000), logo("/b.png", "pt", 8, 500), logo("/c.png", "pt", 8, 900)];
  assert.equal(pickLogo(logos, "pt"), "/c.png");
});

test("ignora entradas invalidas e listas vazias", () => {
  assert.equal(pickLogo(null, "pt"), null);
  assert.equal(pickLogo([], "pt"), null);
  assert.equal(pickLogo([{ iso_639_1: "pt" }, { file_path: "" }], "pt"), null);
  assert.equal(pickLogo([logo("/unico.png", "fr")], "pt"), "/unico.png");
});

test("getLogo recusa tipos e ids que nao sao TMDB", async () => {
  assert.equal(await getLogo("anime", 1), null);
  assert.equal(await getLogo("movie", "abc"), null);
  assert.equal(await getLogo("tv", 0), null);
});
