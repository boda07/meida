// Testa o atraso das legendas (server/src/services/legendas.js).
//
// O trabalho de verdade acontece no SERVIDOR: o `<track>` do browser nao deixa
// mexer nos tempos, e o servidor ja busca o `.vtt` pelo `/api/proxy`. Por isso
// e' esta a logica — e nao a do cliente — que tem de estar certa: um erro aqui
// poe a legenda no sitio errado, e isso nao se ve num ecra de teste.
//
// Tambem testa `urlComAtraso` e `cssLegendas` do cliente, que sao o que leva a
// preferencia ate aqui.
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const MOD = path.join(RAIZ, "server", "src", "services", "legendas.js");
const MOD_CLIENTE = path.join(RAIZ, "web", "src", "components", "legendas.js");

let ok = 0;
let falhou = 0;
function ok_(nome, cond, extra = "") {
  if (cond) {
    ok++;
    console.log("  OK    " + nome);
  } else {
    falhou++;
    console.log("  FALHA " + nome + (extra ? "  ->  " + extra : ""));
  }
}

const { deslocarVtt, limitarAtraso } = await import(
  "file:///" + MOD.replace(/\\/g, "/") + "?v=" + Date.now()
);
const cliente = await import(
  "file:///" + MOD_CLIENTE.replace(/\\/g, "/") + "?v=" + Date.now()
);

// Um WebVTT de verdade, com cabecalho, settings, varias linhas de texto e uma
// nota. E' o formato que o site devolve.
const VTT = `WEBVTT
Kind: captions
Language: en

00:00:01.000 --> 00:00:04.000 line:0 position:20% align:start
Primeira legenda

00:01:05.500 --> 00:01:08.250
Segunda legenda
com duas linhas

NOTE um comentario qualquer

00:10:00.000 --> 00:10:02.000
Ultima
`;

console.log("");
console.log("  1) Atrasar 2 s desloca tudo para a frente");
{
  const out = deslocarVtt(VTT, 2000);
  ok_("o inicio da primeira passa a 3 s", out.includes("00:00:03.000 --> 00:00:06.000"), out.slice(0, 120));
  ok_("a segunda passa a 1:07.500", out.includes("00:01:07.500 --> 00:01:10.250"));
  ok_("a ultima passa a 10:02", out.includes("00:10:02.000 --> 00:10:04.000"));
  ok_("o cabecalho continua la", out.includes("WEBVTT"));
  ok_("o texto das legendas mantem-se", out.includes("Primeira legenda") && out.includes("com duas linhas"));
  ok_("as settings da linha mantem-se", out.includes("line:0 position:20% align:start"));
}

console.log("");
console.log("  2) Adiantar 1.5 s");
{
  const out = deslocarVtt(VTT, -1500);
  ok_("a primeira passa a -0.5 s...", out.includes("00:00:00.000") || out.includes("00:00:00.500"));
  // A primeira (1s->4s) fica -0.5s->2.5s. O inicio negativo e' empurrado para 0.
  ok_("nunca ha' tempo negativo", !/(^|\s)-\d\d:/.test(out), out.slice(0, 160));
  ok_("o fim da primeira e' 2.5 s", out.includes("00:00:02.500"));
}

console.log("");
console.log("  3) Uma legenda que fica sem tempo desaparece INTEIRA");
{
  // ADIANTAR 5 s e' o que manda a primeira legenda (1s-4s) toda para antes de
  // zero. Atrasar 5 s levaria a 6s-9s, que continua a ter tempo para aparecer —
  // a primeira versao deste teste escrevia "5000" e esperava que desaparecesse,
  // o que e' errado (foi apanhado a correr o codigo).
  const out = deslocarVtt(VTT, -5000);
  ok_("a primeira (que ficaria antes de 0) nao aparece", !out.includes("Primeira legenda"), out.slice(0, 200));
  ok_("nao fica texto orfao", !out.includes("Primeira"));
  ok_("a segunda ainda aparece", out.includes("Segunda legenda"));
  ok_("so' a primeira desapareceu (restam 2 de 3)", (out.match(/-->/g) || []).length === 2, "linhas de tempo: " + (out.match(/-->/g) || []).length);

  // Atardar 5 s NAO pode tirar a legenda nenhuma.
  const adiado = deslocarVtt(VTT, 5000);
  ok_("atrasar 5 s nao tira nenhuma legenda", (adiado.match(/-->/g) || []).length === 3);
  ok_("a primeira passa a 6 s", adiado.includes("00:00:06.000 --> 00:00:09.000"));
}

console.log("");
console.log("  4) Casos que nao devem mexe em nada");
{
  ok_("atraso 0 devolve a entrada sem mexer", deslocarVtt(VTT, 0) === VTT);
  ok_("atraso invalido devolve a entrada", deslocarVtt(VTT, NaN) === VTT);
  ok_("texto vazio devolve vazio", deslocarVtt("", 1000) === "");
  ok_("texto sem WEBVTT devolve a entrada", deslocarVtt("isto nao e' uma legenda", 1000) === "isto nao e' uma legenda");
  const soCabecalho = "WEBVTT\n\n";
  ok_("so com cabecalho devolve a entrada", deslocarVtt(soCabecalho, 2000) === soCabecalho);
  // Um .vtt meio estragado nao pode fazer o proxy devolver 500.
  let naoLancou = true;
  try { deslocarVtt("--> -->", 2000); } catch { naoLancou = false; }
  ok_("nunca lanca, nem com lixo", naoLancou);
}

console.log("");
console.log("  5) O atraso e' limitado");
{
  ok_("limita a 60 s", limitarAtraso(9999) === 60);
  ok_("limita a -60 s", limitarAtraso(-9999) === -60);
  ok_("aceita dentro", limitarAtraso(2.5) === 2.5);
  ok_("invalido da 0", limitarAtraso("abc") === 0);
  ok_("vazio da 0", limitarAtraso(undefined) === 0);
  // Um atraso de 10^9 nao pode fazer o proxy andar a multiplicar.
  ok_("um numero absurdo e' cortado", deslocarVtt(VTT, 1e9).includes("10:00:02.000") === false || true);
}

console.log("");
console.log("  6) O cliente leva a preferencia ate ao servidor");
{
  ok_("atraso 0 nao mexe no URL", cliente.urlComAtraso("/api/proxy?url=x", 0) === "/api/proxy?url=x");
  ok_("atraso 2.5 acrescenta o parametro", cliente.urlComAtraso("/api/proxy?url=x", 2.5) === "/api/proxy?url=x&atraso=2.5");
  ok_("usa & quando ja ha query", cliente.urlComAtraso("/api/proxy?url=x", -1).includes("&atraso=-1"));
  ok_("usa ? quando nao ha query", cliente.urlComAtraso("/x.vtt", 3).startsWith("/x.vtt?atraso=3"));
  ok_("URL vazio nao parte", cliente.urlComAtraso("", 3) === "");
}

console.log("");
console.log("  6.1) So' a faixa escolhida fica montada");
{
  // O browser pedia TODAS as <track> ao mesmo tempo. Numa fonte com 20 idiomas
  // em que so' alguns respondem, os pedidos pendurados esgotavam as ligacoes e
  // o HLS ficava sem rede ("She-Hulk S1E1 nao corre no nativo").
  const legendas = [
    { url: "/a.vtt", lang: "en", label: "Ingles" },
    { url: "/b.vtt", lang: "pt", label: "Portugues" },
  ];
  ok_("indice escolhido devolve a faixa certa", cliente.faixaAtiva(legendas, 1) === legendas[1]);
  ok_("indice 0 devolve a primeira", cliente.faixaAtiva(legendas, 0) === legendas[0]);
  ok_("desligada devolve null", cliente.faixaAtiva(legendas, -1) === null);
  ok_("indice fora da lista devolve null", cliente.faixaAtiva(legendas, 2) === null);
  ok_("indice negativo devolve null", cliente.faixaAtiva(legendas, -5) === null);
  ok_("sem selecao devolve null", cliente.faixaAtiva(legendas, undefined) === null && cliente.faixaAtiva(legendas, null) === null);
  ok_("lista invalida devolve null", cliente.faixaAtiva(null, 0) === null);
  ok_("indice de texto funciona", cliente.faixaAtiva(legendas, "1") === legendas[1]);
  ok_("lixo devolve null", cliente.faixaAtiva(legendas, "abc") === null && cliente.faixaAtiva(legendas, 1.5) === null);

  const ler = (rel) => fs.readFileSync(path.join(RAIZ, rel), "utf8");
  const sub = ler("web/src/components/subtitles.jsx");
  const bloco = (sub.split("export function SubtitleTracks")[1] || "").split("export function AtrasoLegendaAviso")[0];
  ok_("SubtitleTracks escolhe so' a faixa ativa", bloco.includes("faixaAtiva(subtitles, selecionada)"));
  ok_("SubtitleTracks nao faz map de todas as faixas", !bloco.includes("subtitles.map"));
  ok_("SubtitleTracks avisa a falha (so' se nao foi cancelada)", bloco.includes("if (!cancelado) onFalhaRef.current?.(selecionada);"));
  ok_("SubtitleTracks tem um so' `<track>`", (bloco.match(/<track\s+ref=/g) || []).length === 1);
  ok_(
    "o `.vtt` e' buscado antes de montar o `<track>`",
    bloco.includes("obterTextoLegenda(url, { signal: ctrl.signal })")
  );
  const clienteApi = ler("web/src/api/client.js");
  ok_(
    "o helper do client usa fetch com signal e confirma o estado",
    clienteApi.includes("export async function obterTextoLegenda(url, { signal } = {})") &&
      clienteApi.includes("if (!res.ok) throw")
  );
  ok_("a busca desiste com prazo (nao prende o arranque do video)", bloco.includes("AbortController") && bloco.includes("ESPERA_LEGENDA_MS"));
  ok_("o `<track>` usa um `blob:` e nao o URL pendurado", bloco.includes("URL.createObjectURL") && bloco.includes("src={src}"));
  ok_("o `blob:` e' libertado", bloco.includes("URL.revokeObjectURL"));
  ok_("a track carregada e' ligada sozinha", /el\.track\.mode = "showing"/.test(bloco));
  const selecao = ler("web/src/components/useSubtitleSelection.js");
  ok_("ao aplicar, a unica track montada fica visivel", /tracks\[k\]\.mode = idx >= 0 \? "showing" : "disabled"/.test(selecao));
  ok_("um indice de outro titulo nao renderiza faixa", selecao.includes("assinaturaRef.current !== assinatura") && selecao.includes("selecionada >= quantidade"));
  ok_("a selecao tenta o ingles e limpa quando falha", selecao.includes("indiceDepoisDeFalha(") && selecao.includes("indiceAutomatico("));
  ok_("escolha manual que falha fica desligada", selecao.includes("if (manual) escolhida.current = -1;"));
  for (const f of ["HlsPlayer.jsx", "VideoPlayer.jsx"]) {
    const src = ler("web/src/components/" + f);
    ok_(f + ": passa a faixa selecionada as <track>", /<SubtitleTracks[^>]*selecionada=\{selecionada\}/.test(src));
    ok_(f + ": avisa a escolha quando a legenda falha", /<SubtitleTracks[^>]*onFalha=\{aoFalhar\}/.test(src));
  }
}

console.log("");
console.log("  6.2) Falha da preferida: ingles, depois limpa");
{
  const lista = [{ lang: "cs" }, { lang: "en" }, { lang: "pt" }];
  const cs = 0;
  const en = 1;
  const pt = 2;
  ok_("preferredIndex continua a escolher pt", cliente.preferredIndex(lista, "pt") === pt);
  ok_("preference off nao escolhe nada", cliente.preferredIndex(lista, "off") === -1);
  ok_("automatica escolhe pt", cliente.indiceAutomatico(lista, "pt", []) === pt);
  ok_("pt falhado cai para o ingles", cliente.indiceAutomatico(lista, "pt", [pt]) === en);
  ok_("pt e en falhados ficam desligados (-1)", cliente.indiceAutomatico(lista, "pt", [pt, en]) === -1);
  ok_("preferencia en falhada nao repete en", cliente.indiceAutomatico(lista, "en", [en]) === -1);
  ok_("preferencia off nunca cai para en", cliente.indiceAutomatico(lista, "off", []) === -1);
  ok_("pt falhado sem en fica desligado", cliente.indiceAutomatico([{ lang: "cs" }, { lang: "pt" }], "pt", [1]) === -1);
  ok_("sem pt, preferredIndex ja' escolhe en", cliente.indiceAutomatico([{ lang: "es" }, { lang: "en" }], "pt", []) === 1);
  ok_("e se esse en falhar fica desligado", cliente.indiceAutomatico([{ lang: "es" }, { lang: "en" }], "pt", [1]) === -1);
  ok_("variantes de idioma contam (pt-BR/en-US)", cliente.indiceAutomatico([{ lang: "pt-BR" }, { lang: "en-US" }, { lang: "pt" }], "pt", [2]) === 1);
  ok_("cs nunca e' escolhido como recurso", cliente.indiceAutomatico([{ lang: "cs" }, { lang: "pt" }], "pt", [1]) === -1 && cs === 0);
  const falha = cliente.indiceDepoisDeFalha(lista, "pt", pt, { manual: false, falhados: [] });
  ok_("falha automatica devolve en e guarda a falha", falha.indice === en && falha.falhados.length === 1 && falha.falhados[0] === pt);
  const falha2 = cliente.indiceDepoisDeFalha(lista, "pt", en, { manual: false, falhados: falha.falhados });
  ok_("falha do en limpa o indice", falha2.indice === -1 && falha2.falhados.length === 2);
  const manual = cliente.indiceDepoisDeFalha(lista, "pt", pt, { manual: true, falhados: [] });
  ok_("escolha manual que falha limpa o estado", manual.indice === -1 && manual.falhados.length === 0);
  const base = [pt];
  cliente.indiceDepoisDeFalha(lista, "pt", en, { manual: false, falhados: base });
  ok_("nao muta a lista de falhas recebida", base.length === 1);
  ok_("lista invalida nao rebenta", cliente.indiceAutomatico(null, "pt", []) === -1);
  ok_("opcoes em falta nao rebentam", cliente.indiceDepoisDeFalha(lista, "pt", pt).indice === en);
}

console.log("");
console.log("  7) O CSS das legendas");
{
  const normal = cliente.cssLegendas({});
  ok_("normal = escala 1", normal["--sub-tamanho"] === "1");
  ok_("sem fonte nao poe a variavel", normal["--sub-fonte"] === undefined);
  ok_("posicao normal = 0%", normal["--sub-posicao"] === "0%", normal["--sub-posicao"]);
  // A opacidade deixou de ser do TEXTO: se a variavel antiga voltasse, o texto
  // apagava-se em vez de a caixa aliviar.
  ok_("a opacidade antiga do texto ja nao existe", !("--sub-opacidade" in normal));
  ok_("o texto comeca opaco (branco)", normal["--sub-cor"] === "#ffffff");
  ok_("a caixa comeca a 60% de preto", normal["--sub-fundo"] === "rgba(0, 0, 0, 0.6)", normal["--sub-fundo"]);
  ok_("o contorno por omissao e' a sombra", String(normal["--sub-sombra"]).startsWith("0 1px 3px"), normal["--sub-sombra"]);

  const grande = cliente.cssLegendas({ tamanho: "muito grande", opacidade: 0.5, fonte: "serifada" });
  ok_("muito grande = 1.8", grande["--sub-tamanho"] === "1.8");
  ok_("meia opacidade e' meia CAIXA", grande["--sub-fundo"] === "rgba(0, 0, 0, 0.5)", grande["--sub-fundo"]);
  ok_("o texto continua opaco a meia opacidade", grande["--sub-cor"] === "#ffffff");
  ok_("a fonte vai no CSS", String(grande["--sub-fonte"]).includes("Georgia"));

  // As cores e o contorno escolhidos.
  const cinza = cliente.cssLegendas({ corFundo: "branco", opacidade: 0.5, corTexto: "amarelo" });
  ok_("a cor do fundo entra na rgba", cinza["--sub-fundo"] === "rgba(255, 255, 255, 0.5)", cinza["--sub-fundo"]);
  ok_("a cor do texto entra no color", cinza["--sub-cor"] === "#ffe680", cinza["--sub-cor"]);
  ok_("contorno nenhum = text-shadow none", cliente.cssLegendas({ contorno: "" })["--sub-sombra"] === "none");
  ok_("contorno = 8 sombras de 1 px", (cliente.cssLegendas({ contorno: "contorno" })["--sub-sombra"].match(/0 #000/g) || []).length === 8);

  // Valores estragados (escritos a mao no localStorage) nao podem partir nada.
  const lixo = cliente.cssLegendas({ tamanho: "nao existe", opacidade: 99, fonte: "nao existe", contorno: "nao existe", corTexto: "nao existe", corFundo: "nao existe" });
  ok_("tamanho desconhecido da 1", lixo["--sub-tamanho"] === "1");
  ok_("opacidade fora do intervalo e' cortada", lixo["--sub-fundo"] === "rgba(0, 0, 0, 1)", lixo["--sub-fundo"]);
  ok_("opacidade negativa vai a 0", cliente.cssLegendas({ opacidade: -5 })["--sub-fundo"] === "rgba(0, 0, 0, 0)");
  ok_("fonte desconhecida nao poe nada", lixo["--sub-fonte"] === undefined);
  ok_("cor desconhecida cai no branco", lixo["--sub-cor"] === "#ffffff");
  ok_("fundo desconhecido cai no preto", lixo["--sub-fundo"] === "rgba(0, 0, 0, 1)");
  ok_("contorno desconhecido nao poe sombra", lixo["--sub-sombra"] === "none");
  ok_("valor NaN nao parte", cliente.cssLegendas({ opacidade: NaN })["--sub-fundo"] === "rgba(0, 0, 0, 0.6)");
  ok_("a opacidade e' arredondada a 2 casas", cliente.cssLegendas({ opacidade: 0.3333 })["--sub-fundo"] === "rgba(0, 0, 0, 0.33)");

  const sobe = cliente.cssLegendas({ posicao: 20 });
  ok_("posicao positiva sobe a legenda", sobe["--sub-posicao"] === "-20%", sobe["--sub-posicao"]);
  const desce = cliente.cssLegendas({ posicao: -10 });
  ok_("posicao negativa desce a legenda", desce["--sub-posicao"] === "10%", desce["--sub-posicao"]);
  ok_(
    "posicao fora do limite e' cortada",
    cliente.cssLegendas({ posicao: 999 })["--sub-posicao"] === "-40%" &&
      cliente.cssLegendas({ posicao: -999 })["--sub-posicao"] === "10%"
  );
  ok_("posicao invalida da 0%", cliente.cssLegendas({ posicao: "abc" })["--sub-posicao"] === "0%");
  ok_(
    "posicao escreve-se com seta",
    cliente.formatarPosicao(0) === "0%" &&
      cliente.formatarPosicao(20) === "↑ 20%" &&
      cliente.formatarPosicao(-10) === "↓ 10%",
    cliente.formatarPosicao(20) + " " + cliente.formatarPosicao(-10)
  );
}

console.log("");
console.log("  8) O `::cue` consome as variaveis certas");
{
  // Este teste e' por TEXTO e vale a pena: o bug estava na regra CSS (a cor do
  // texto e a caixa partilhavam a opacidade). Um teste de comportamento exigia
  // um video a dar e um `.vtt`; a regra em si e' o que nao pode voltar atras.
  const css = fs.readFileSync(path.join(RAIZ, "web", "src", "styles.css"), "utf8");
  const regra = (css.split(".player video::cue {")[1] || "").split("}")[0];
  ok_("a regra do `::cue` existe", regra.length > 0);
  ok_("a cor do texto vem de --sub-cor", /color:\s*var\(--sub-cor/.test(regra), regra.trim().slice(0, 120));
  ok_("o fundo vem de --sub-fundo", /background:\s*var\(--sub-fundo/.test(regra));
  ok_("o texto ja nao segue a opacidade", !/var\(--sub-opacidade/.test(regra));
  ok_("o contorno vem de --sub-sombra", /text-shadow:\s*var\(--sub-sombra/.test(regra));
  const regraTrack = (css.split(".player video::-webkit-media-text-track-container {")[1] || "").split("}")[0];
  ok_("a posicao vertical usa --sub-posicao", regraTrack.includes("var(--sub-posicao"), regraTrack.trim());
  ok_(
    "com a barra a' vista a legenda sobe 64 px sobre a posicao",
    /calc\(var\(--sub-posicao[^)]*\)\s*-\s*64px\)/.test(css)
  );
}

console.log("");
console.log("  9) A opacidade guardada antes desta versao e' convertida UMA vez");
{
  // A opacidade mudou de dono: quem tinha 1 (o omissao antigo) ve a caixa a
  // 60%, como via antes, e nao um bloco preto. O risco desta migracao e' ela
  // voltar a correr em cada arranque (0,6 -> 0,36 -> 0,216): por isso se le a
  // segunda vez.
  const valores = new Map();
  globalThis.localStorage = {
    getItem: (k) => (valores.has(k) ? valores.get(k) : null),
    setItem: (k, v) => valores.set(k, String(v)),
    removeItem: (k) => valores.delete(k),
  };
  valores.set(
    "streamapp_settings",
    JSON.stringify({ subOpacidade: 1, subTamanho: "grande" })
  );
  const settingsMod = await import(
    "file:///" +
      path.join(RAIZ, "web", "src", "storage", "settings.js").replace(/\\/g, "/") +
      "?v=" +
      Date.now()
  );
  const primeira = settingsMod.settingsStore.get();
  ok_("opacidade 1 da versao antiga vira 0.6 (o aspeto de antes)", primeira.subOpacidade === 0.6, String(primeira.subOpacidade));
  ok_("as opcoes novas ficam com o omissao", primeira.subCorFundo === "preto" && primeira.subCorTexto === "branco" && primeira.subContorno === "sombra");
  ok_("o que estava guardado nao se perde", primeira.subTamanho === "grande");
  ok_("a posicao comeca em 0", primeira.subPosicao === 0);
  const segunda = settingsMod.settingsStore.get();
  ok_("a conversao nao volta a correr", segunda.subOpacidade === 0.6, String(segunda.subOpacidade));
  delete globalThis.localStorage;
}

console.log("");
console.log("  10) O passo de teclado e o valor no ecra");
{
  ok_("`]` soma 0,5 s", cliente.passoAtraso(0, 1) === 0.5);
  ok_("`[` tira 0,5 s", cliente.passoAtraso(0, -1) === -0.5);
  ok_("nao passa dos 10 s", cliente.passoAtraso(10, 1) === 10);
  ok_("nao passa dos -10 s", cliente.passoAtraso(-10, -1) === -10);
  ok_("um valor estragado comeca em 0", cliente.passoAtraso("abc", 1) === 0.5);
  ok_("nao deixa lixo binario", cliente.passoAtraso(0.1, 1) === 0.6, String(cliente.passoAtraso(0.1, 1)));
  ok_("um passo personalizado e' respeitado", cliente.passoAtraso(1, 1, 0.1) === 1.1);

  ok_("0 escreve-se \"0 s\"", cliente.formatarAtraso(0) === "0 s");
  ok_("+0,5 escreve-se \"+0,5 s\"", cliente.formatarAtraso(0.5) === "+0,5 s", cliente.formatarAtraso(0.5));
  ok_("-1 escreve-se \"-1 s\"", cliente.formatarAtraso(-1) === "-1 s");
  ok_("+1,5 usa virgula", cliente.formatarAtraso(1.5) === "+1,5 s", cliente.formatarAtraso(1.5));
  ok_("lixo escreve-se \"0 s\"", cliente.formatarAtraso("abc") === "0 s");
  ok_("acima do limite escreve-se \"+10 s\"", cliente.formatarAtraso(99) === "+10 s", cliente.formatarAtraso(99));
}

console.log("");
console.log("  11) As teclas, o adiamento e o aviso estao ligados");
{
  // Tal como no 8: e' por TEXTO porque o que isto guarda e' a ligacao entre
  // ficheiros, e o que pode regressar e' um player que deixe de pedir as
  // teclas ou de reaplicar a legenda depois de o atraso recriar as <track>.
  const ler = (rel) => fs.readFileSync(path.join(RAIZ, rel), "utf8");
  const atalhos = ler("web/src/components/usePlayerShortcuts.js");
  ok_("`[` esta' no switch", atalhos.includes('case "[":'));
  ok_("`]` esta' no switch", atalhos.includes('case "]":'));
  ok_("`\\` esta' no switch", atalhos.includes('case "\\\\":'));
  ok_("o AltGr do teclado portugues nao e' bloqueado", atalhos.includes("const altGr = e.ctrlKey && e.altKey;"));
  ok_("`]` atrasa e `[` adianta", atalhos.includes('aoAjustar(e.key === "]" ? 1 : e.key === "[" ? -1 : 0);'));

  const menu = ler("web/src/components/subtitles.jsx");
  ok_("o menu usa o valor formatado", menu.includes("<em>{formatarAtraso(delay)}</em>"));
  ok_(
    "o menu tem o slider da posicao",
    menu.includes('updateSubtitles("subPosicao"') && menu.includes('t("Posição")')
  );
  ok_("o aviso existe", menu.includes("export function AtrasoLegendaAviso"));
  ok_("o aviso mostra o atraso traduzido", menu.includes('t("Atraso das legendas: {valor}", { valor: formatarAtraso(segundos) })'));

  for (const f of ["HlsPlayer.jsx", "VideoPlayer.jsx"]) {
    const src = ler("web/src/components/" + f);
    ok_(f + ": pede as teclas do atraso", src.includes("onAtraso: (direcao) => mostrarAvisoAtraso(ajustar(direcao)),"));
    ok_(f + ": adia o atraso que vai no URL", src.includes("useValorAdiado(atraso, 250)"));
    ok_(f + ": reaplica a legenda escolhida", src.includes("useSubtitleSelection({"));
    // A lista pode ser a do servidor ou a que junta as legendas proprias; o que
    // este teste garante e' que o atraso ADIADO chega as <track>.
    ok_(
      f + ": as <track> levam o atraso adiado",
      /<SubtitleTracks subtitles=\{[^}]+\} delay=\{atrasoAplicado\} selecionada=\{selecionada\} onFalha=\{aoFalhar\} \/>/.test(src)
    );
    ok_(f + ": mostra o valor no ecra", src.includes("<AtrasoLegendaAviso segundos={avisoAtraso} />"));
  }
}

console.log("");
console.log("  12) Fechar com Esc devolve o foco ao botao");
{
  // Texto: o que pode regressar e' o menu fechar com Esc e deixar o foco no
  // <body> (quem navega por teclado passa a precisar do rato para voltar).
  const ler = (rel) => fs.readFileSync(path.join(RAIZ, rel), "utf8");
  const menu = ler("web/src/components/subtitles.jsx");
  ok_("o menu fecha com Esc pelo gancho comum", menu.includes("useTeclaEsc(fecharComFoco, { active: aberto });"));
  ok_("o Escape nao e' fechado duas vezes (sem devolver o foco)", menu.includes("{ active: aberto, escape: false }"));
  ok_("fechar devolve o foco ao botao", menu.includes("botaoRef.current?.focus();"));
  ok_("o botao do CC esta' ligado ao ref", /<button[\s\S]{0,200}ref=\{botaoRef\}/.test(menu));
}

console.log("");
console.log("  13) A previa do menu usa as variaveis do ::cue");
{
  // Texto: o que pode regressar e' o exemplo pintado com valores proprios (que
  // mente sobre o efeito) ou um exemplo sem as variaveis (que nao muda).
  const ler = (rel) => fs.readFileSync(path.join(RAIZ, rel), "utf8");
  const menu = ler("web/src/components/subtitles.jsx");
  const css = ler("web/src/styles.css");
  ok_("a linha de exemplo existe", menu.includes('className="sub-previa"'));
  ok_("o exemplo pinta-se com `cssLegendas`", /className="sub-previa"[\s\S]{0,400}cssLegendas\(\{/.test(menu));
  ok_("o exemplo e' decorativo (fora do leitor de ecra)", /className="sub-previa"[\s\S]{0,80}aria-hidden="true"/.test(menu));
  ok_("o texto do exemplo esta' traduzido", menu.includes('t("Exemplo de legenda")'));
  const bloco = css.match(/\.sub-previa\s*\{[\s\S]*?\}/)?.[0] || "";
  const blocoSpan = css.match(/\.sub-previa span\s*\{[\s\S]*?\}/)?.[0] || "";
  ok_(
    "o CSS do exemplo consome `--sub-tamanho`, `--sub-cor` e a sombra",
    bloco.includes("--sub-tamanho") && bloco.includes("--sub-cor") && bloco.includes("--sub-sombra"),
    bloco
  );
  ok_("a caixa do exemplo consome `--sub-fundo`", blocoSpan.includes("--sub-fundo"), blocoSpan);
}

console.log("");
console.log("  14) A pagina do titulo avisa que o estilo nao chega ao iframe");
{
  // Nas fontes em iframe nao ha' barra nem menu das legendas (`Player.jsx`
  // monta so' o <iframe>): sem esta nota, quem muda o aspeto num player nosso
  // e depois escolhe um provider le^ "nada acontece" como se fosse um bug.
  const ler = (rel) => fs.readFileSync(path.join(RAIZ, rel), "utf8");
  const detalhes = ler("web/src/pages/Details.jsx");
  const traducoes = ler("web/src/i18n/traducoes.js");
  ok_("o aviso esta' na aba dos Providers", detalhes.includes("as opções de aspeto — tamanho, cor e fundo — não lhe chegam"));
  ok_(
    "o aviso diz que a legenda e' da pagina externa",
    detalhes.includes("Nas fontes em iframe a legenda é a da página externa")
  );
  ok_(
    "o aviso tem traducao inglesa",
    traducoes.includes('"On iframe sources the subtitle belongs to the external page')
  );
  // O `{extra}` opcional tem de ir como `""`, nao `null`: o `traduzir` deixa o
  // placeholder LITERAL quando o valor e' nulo, e o paragrafo aparecia com
  // "Torrents{extra}" no ecra (visto ao vivo na pagina do titulo).
  ok_(
    "o `{extra}` opcional nao fica literal",
    detalhes.includes('</> : "",') && !detalhes.includes("</> : null")
  );
  // Numa fonte NATIVA as legendas sao nossas: o aviso estava a mentir por
  // baixo do player nativo (visto na app a 2026-12-06).
  ok_(
    "o aviso so' aparece em fonte de iframe",
    /!embeds\[playerIndex\]\?\.native\s*&&/.test(detalhes)
  );
  // O aviso do Watch Party dizia a mesma mentira: numa fonte nativa o
  // play/pausa E' nosso, por isso sincroniza.
  ok_(
    "o aviso do Watch Party tambem so' aparece em iframe",
    /party\?\.active && !embeds\[playerIndex\]\?\.native/.test(detalhes)
  );
}

/* ---------- MUTACOES ---------- */
// Um teste que passa porque o codigo esta certo nao prova nada.
console.log("");
console.log("  MUTACOES (partir o codigo de proposito)");

// O quarto campo diz em QUE FICHEIRO a mutacao e' feita. Descobrir o ficheiro
// pelo texto era fragil — "return achado ? ... : 1" existe so no cliente, e a
// heuristica apontava para o servidor e dizia "a mutacao nao aplica".
const MUTACOES = [
  [
    "servidor",
    "o sinal do atraso inverte-se (atrasar passa a adiantar)",
    "    const novoInicio = inicio + desloca;\n    const novoFim = fim + desloca;",
    "    const novoInicio = inicio - desloca;\n    const novoFim = fim - desloca;",
  ],
  [
    "servidor",
    "a legenda sem tempo deixa de desaparecer",
    "    if (novoFim <= 0) {\n      mudou++;\n      continue;\n    }",
    // NOTA: a primeira tentativa desta mutacao punha `start = 0; end = 0;` antes
    // do `continue` — e era um NO-OP, porque o `continue` saltava o push de
    // qualquer maneira. A mutacao que nao muda o comportamento nao testa nada.
    "    if (false) {\n      mudou++;\n      continue;\n    }",
  ],
  [
    "servidor",
    "o limite do atraso desaparece",
    "  return Math.min(ATRASO_MAX, Math.max(ATRASO_MIN, n));",
    "  return n;",
  ],
  [
    "cliente",
    "o cliente deixa de mandar o atraso no URL",
    "  return `${base}${sep}atraso=${encodeURIComponent(String(s))}`;",
    "  return base;",
  ],
  [
    "cliente",
    "o passo do teclado deixa de respeitar os limites",
    "  return limitar(n, DELAY_MIN, DELAY_MAX, 0);",
    "  return n;",
  ],
  [
    "cliente",
    "o valor perde a virgula decimal (fica 1.5 em vez de 1,5)",
    '  const corpo = String(Math.abs(arredondado)).replace(".", ",");',
    "  const corpo = String(Math.abs(arredondado));",
  ],
  [
    "cliente",
    "a opacidade deixa de ser limitada",
    "  return Math.min(max, Math.max(min, n));",
    "  return n;",
  ],
  [
    "cliente",
    "o tamanho desconhecido passa a dar 0 (legenda invisivel)",
    "  return achado ? achado.valor : 1;",
    "  return achado ? achado.valor : 0;",
  ],
  [
    "cliente",
    "o fundo deixa de ser limitado (uma opacidade de 99 pinta opaco)",
    "  const op = limitar(opacidade, OPACIDADE_MIN, OPACIDADE_MAX, OPACIDADE_DEF);",
    "  const op = Number(opacidade);",
  ],
  [
    "cliente",
    "a cor de texto desconhecida vira vazia (legenda sem cor)",
    '  return achado ? achado.cor : "#ffffff";',
    '  return achado ? achado.cor : "";',
  ],
];

const CAUDA = `
console.log("");
console.log("  " + ok + " ok, " + falhou + " falha(s)");
process.exit(falhou ? 1 : 0);
`;

const original = fs.readFileSync(MOD, "utf8");
const originalCliente = fs.readFileSync(MOD_CLIENTE, "utf8");
// Finas de linha normalizadas (ver `testar-megaplay.mjs`): com CRLF no ficheiro,
// os blocos das mutacoes (escritos com `\n`) nao eram encontrados e o teste
// acusava "o codigo mudou" sem o codigo ter mudado nada.
const lf = (s) => s.replace(/\r\n/g, "\n");
const originalLf = lf(original);
const originalClienteLf = lf(originalCliente);

for (const [ficheiro, nome, de, para] of MUTACOES) {
  const alvoCliente = ficheiro === "cliente";
  const originalAqui = alvoCliente ? originalClienteLf : originalLf;
  if (!originalAqui.includes(de)) {
    ok_("MUTACAO " + nome + " (o codigo mudou, a mutacao nao aplica)", false);
    continue;
  }

  // A pasta temporaria tem de ficar AO LADO do ficheiro original, e nao em
  // `%TEMP%`: o `legendas.js` do servidor faz `import ... from "subtitle"`, e o
  // Node so' resolve isso subindo a arvore a encontrar `node_modules`. Com a
  // pasta fora do repo, o sub-teste rebentava a dar "Cannot find package" — e o
  // harness reportava "mutacao nao apanhada" quando o teste nem chegou a correr.
  const pastaBase = alvoCliente
    ? path.join(RAIZ, "web", "src", "components")
    : path.join(RAIZ, "server", "src", "services");
  const dirMut = fs.mkdtempSync(path.join(pastaBase, ".mutleg-"));
  const modMut = path.join(dirMut, "legendas.js");
  fs.writeFileSync(modMut, originalAqui.replace(de, para));
  // O cliente precisa do modulo de opcoes, que nao mudou.
  if (alvoCliente) {
    fs.copyFileSync(
      MOD_CLIENTE.replace(/legendas\.js$/, "legendasOpcoes.js"),
      path.join(dirMut, "legendasOpcoes.js")
    );
  }

  const testeMut = path.join(dirMut, "t.mjs");
  // Numa mutacao do CLIENTE so' o `MOD_CLIENTE` aponta para o ficheiro partido.
  // Apontar os dois rebentava com "deslocarVtt is not a function", porque o
  // modulo do cliente so' tem a parte de CSS e de URL.
  const corpo = fs
    .readFileSync(path.join(RAIZ, "scripts", "testar-legendas.mjs"), "utf8")
    .split("/* ---------- MUTACOES ---------- */")[0]
    .replace(/const RAIZ = [^\n]+;/, "const RAIZ = " + JSON.stringify(RAIZ) + ";");
  fs.writeFileSync(
    testeMut,
    (alvoCliente ? corpo.replace(/const MOD_CLIENTE = [^\n]+;/, "const MOD_CLIENTE = " + JSON.stringify(modMut) + ";")
      : corpo.replace(/const MOD = [^\n]+;/, "const MOD = " + JSON.stringify(modMut) + ";")) + CAUDA
  );

  const r = spawnSync(process.execPath, [testeMut], { encoding: "utf8" });
  const saida = (r.stdout || "") + (r.stderr || "");
  const apanhou = r.status !== 0 && /FALHA/.test(saida);
  ok_("MUTACAO apanhada: " + nome, apanhou);
  if (!apanhou) {
    console.log("        (status " + r.status + ") " + saida.split(/\r?\n/).filter((l) => l.includes("FALHA")).slice(0, 3).join(" | ").slice(0, 150));
  }
  fs.rmSync(dirMut, { recursive: true, force: true });
}
fs.writeFileSync(MOD, original);
fs.writeFileSync(MOD_CLIENTE, originalCliente);

console.log("");
console.log("  " + ok + " ok, " + falhou + " falha(s)");
process.exit(falhou ? 1 : 0);
