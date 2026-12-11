// Contas do calendario de estreias. Puro: sem React, sem browser, sem rede.
//
// A regra que importa: um evento do TMDB (data sem hora) NAO pode mudar de dia
// por causa do fuso. O do AniList (instante) cai no dia local de quem o ve'.
import assert from "node:assert/strict";
import {
  adicionarDias,
  chaveDia,
  diaDoEvento,
  diasAte,
  diasAteData,
  horaDoEvento,
  inicioDaSemana,
  itensDaSemana,
} from "../web/src/calendar/semana.js";

let ok = 0;
let falhou = 0;

function teste(nome, fn) {
  try {
    fn();
    ok++;
    console.log("  OK    " + nome);
  } catch (e) {
    falhou++;
    console.log("  FALHA " + nome + "  ->  " + e.message);
  }
}

console.log("");
console.log("  1) a semana comeca a' segunda e tem sete dias");
{
  const quarta = new Date(2026, 11, 9, 12, 0); // 9 dez 2026, quarta-feira
  const segunda = inicioDaSemana(quarta);
  teste("quarta 9 -> segunda 7", () => assert.equal(chaveDia(segunda), "2026-12-07"));
  teste("o domingo seguinte", () =>
    assert.equal(chaveDia(adicionarDias(segunda, 6)), "2026-12-13"));
  teste("a meia-noite local", () =>
    assert.equal(
      `${segunda.getHours()}:${segunda.getMinutes()}`,
      "0:0"
    ));

  const domingo = new Date(2026, 11, 13, 12, 0);
  teste("no domingo, a semana ainda e' a mesma", () =>
    assert.equal(chaveDia(inicioDaSemana(domingo)), "2026-12-07"));

  const segundaSeguinte = new Date(2026, 11, 14, 0, 1);
  teste("na segunda seguinte, muda a semana", () =>
    assert.equal(chaveDia(inicioDaSemana(segundaSeguinte)), "2026-12-14"));
}

console.log("");
console.log("  2) data sem hora nao muda de dia; hora do AniList e' local");
{
  const agora = new Date(2026, 11, 9, 12, 0);
  const soData = { dateOnly: true, date: "2026-12-09", at: "2026-12-09T12:00:00.000Z" };
  const comHora = {
    dateOnly: false,
    at: new Date(2026, 11, 10, 18, 5).toISOString(),
  };

  teste("a data do TMDB fica no proprio dia", () =>
    assert.equal(diaDoEvento(soData), "2026-12-09"));
  teste("a data do TMDB nao tem hora", () =>
    assert.equal(horaDoEvento(soData), null));
  teste("o AniList cai no dia local", () =>
    assert.equal(diaDoEvento(comHora), "2026-12-10"));
  teste("o AniList mostra a hora local", () =>
    assert.equal(horaDoEvento(comHora), "18:05"));
  teste("hoje e' zero", () => assert.equal(diasAte(soData, agora), 0));
  teste("amanha e' um", () => assert.equal(diasAte(comHora, agora), 1));
  teste("data sem hora a dois dias", () =>
    assert.equal(diasAteData(new Date(2026, 11, 11), agora), 2));
  teste("um evento de ontem da' negativo", () =>
    assert.equal(diasAteData(new Date(2026, 11, 8), agora), -1));
}

console.log("");
console.log("  3) a semana filtra e ordena, sem os de fora");
{
  const segunda = new Date(2026, 11, 7, 0, 0);
  const itens = [
    { dateOnly: true, date: "2026-12-10", at: "2026-12-10T12:00:00.000Z" },
    {
      dateOnly: false,
      at: new Date(2026, 11, 9, 21, 0).toISOString(),
    },
    { dateOnly: true, date: "2026-12-14", at: "2026-12-14T12:00:00.000Z" },
    { dateOnly: true, date: "2026-12-06", at: "2026-12-06T12:00:00.000Z" },
  ];
  const semana = itensDaSemana(itens, segunda);
  teste("ficam os dois da semana", () => assert.equal(semana.length, 2));
  teste("o dia 9 vem antes do dia 10", () => {
    assert.equal(diaDoEvento(semana[0]), "2026-12-09");
    assert.equal(diaDoEvento(semana[1]), "2026-12-10");
  });
  teste("as datas de fora nao entram", () => {
    assert.ok(semana.every((i) => i.date !== "2026-12-14"));
    assert.ok(semana.every((i) => i.date !== "2026-12-06"));
  });
  teste("uma lista vazia nao rebenta", () => {
    assert.deepEqual(itensDaSemana(null, segunda), []);
    assert.deepEqual(itensDaSemana([], segunda), []);
  });
}

console.log("");
console.log("  " + ok + " ok, " + falhou + " falha(s)");
process.exit(falhou ? 1 : 0);
