// O handler do `/api/proxy`: valida, busca, reescreve e passa os bytes.
//
// Proxy para HLS: contorna CORS e o Referer exigido pelos hosts de video.
// Reescreve as playlists .m3u8 para que segmentos/chaves passem tambem por aqui.
// E' tambem onde se desloca o `.vtt` das legendas (`&atraso=N`).
import { deslocarVtt, limitarAtraso } from "../legendas.js";
import { assinaturaValida } from "./assinatura.js";
import { alvoSeguro, segurancaDesligada } from "./ssrf.js";
import { comecaComoPlaylist, isLegendas, isPlaylist, rewritePlaylist } from "./urls.js";
import { seguirRedirectos } from "./redirecionamentos.js";

const UA =
  "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36";

export async function handleProxy(req, res) {
  const target = req.query.url;
  const ts = req.query.ts;
  const sig = req.query.sig;
  const referer = req.query.ref || "";

  // Sem assinatura valida, o proxy nao serve nada. Fecha a porta a quem
  // tentasse usar `/api/proxy?url=` directamente. No modo de teste este
  // portao fica desligado (ver `__ativarModoTeste`).
  if (!segurancaDesligada()) {
    if (!target || !ts || !sig || !assinaturaValida(target, ts, sig)) {
      return res.status(403).json({ error: "proxy requer assinatura valida" });
    }

    const seguro = await alvoSeguro(target);
    if (!seguro.ok) {
      return res.status(403).json({ error: seguro.motivo });
    }
  }

  const headers = {
    "User-Agent": UA,
    Accept: "*/*",
  };
  if (referer) {
    headers.Referer = referer;
    try {
      headers.Origin = new URL(referer).origin;
    } catch {
      /* referer invalido: sem Origin e seguir */
    }
  }
  if (req.headers.range) headers.Range = req.headers.range;

  // O cliente abortou (troca de legenda, fecho do player, timeout do `.vtt`):
  // desiste do fetch pendente ao upstream. Sem isto o servidor ficava 20 s a
  // segurar uma ligacao mesmo depois de o browser ter desistido.
  const ctrl = new AbortController();
  const abortar = () => ctrl.abort();
  if (typeof res?.once === "function") {
    res.once("close", () => {
      if (!res.writableEnded) abortar();
    });
  }
  if (typeof req?.once === "function") req.once("aborted", abortar);
  if (req?.aborted) abortar();

  // Segue os redirecionamentos um a um, revalidando cada destino. Antes disto
  // era um unico `fetch(..., { redirect: "manual" })` que devolvia um 302 **sem
  // `Location`** ao cliente — um beco sem saida, porque a resposta so' copiava
  // content-type/length/range/accept-ranges. Qualquer provider que redirecione
  // a playlist ou os segmentos deixava de funcionar.
  let upstream;
  let urlFinal;
  try {
    ({ resposta: upstream, url: urlFinal } = await seguirRedirectos(target, headers, ctrl.signal));
  } catch (e) {
    if (ctrl.signal.aborted) return;
    return res.status(e.status || 502).json({ error: `proxy falhou: ${e.message}` });
  }
  if (ctrl.signal.aborted) return;

  // Ler o corpo tambem pode ser abortado (o signal do fetch cancela o stream).
  // Devolve `null` quando o cliente ja' nao esta' la' para o receber.
  const lerTexto = async () => {
    try {
      return await upstream.text();
    } catch (e) {
      if (ctrl.signal.aborted) return null;
      throw e;
    }
  };

  const contentType = upstream.headers.get("content-type") || "";

  // O URL final tambem conta: um redirecionamento pode levar de `/play` (sem
  // extensao) a `/master.m3u8`, e sem esta segunda verificacao essa playlist
  // passava a ser tratada como video e nao seria reescrita.
  if (isPlaylist(target, contentType) || isPlaylist(urlFinal, contentType)) {
    res.status(upstream.status);

    // E um erro NAO se reescreve
    // a pagina de erro do fornecedor (HTML) e' passada tal e qual, com o status
    // que o site deu, sem a reescrever como playlist.
    if (!upstream.ok) {
      const corpo = await lerTexto();
      if (corpo === null) return;
      res.setHeader("Access-Control-Allow-Origin", "*");
      return res.send(corpo);
    }

    const text = await lerTexto();
    if (text === null) return;
    // **O URL final, nao o pedido.** Os segmentos de uma playlist sao quase
    // sempre relativos (`seg1.ts`); resolvidos contra o URL que redirected
    // dariam o caminho errado.
    const rewritten = rewritePlaylist(text, urlFinal, referer);
    res.setHeader("Content-Type", "application/vnd.apple.mpegurl");
    res.setHeader("Access-Control-Allow-Origin", "*");
    return res.send(rewritten);
  }

  if (isLegendas(target, contentType) || isLegendas(urlFinal, contentType)) {
    const atraso = limitarAtraso(req.query.atraso);
    let text = await lerTexto();
    if (text === null) return;
    if (atraso !== 0) text = deslocarVtt(text, Math.round(atraso * 1000));
    res.status(upstream.status);
    res.setHeader("Content-Type", "text/vtt; charset=utf-8");
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Cache-Control", "no-store");
    return res.send(text);
  }

  if (!upstream.body) {
    res.status(upstream.status);
    for (const h of ["content-type", "content-length", "content-range", "accept-ranges"]) {
      const v = upstream.headers.get(h);
      if (v) res.setHeader(h, v);
    }
    res.setHeader("Access-Control-Allow-Origin", "*");
    return res.end();
  }
  const reader = upstream.body.getReader();
  if (typeof req?.on === "function") req.on("close", () => reader.cancel().catch(() => {}));
  try {
    // Le os primeiros bytes para ver se o corpo e' uma playlist m3u8, mesmo
    // quando a extensao/content-type dizem imagem (`playlist.jpg`).
    const pedacos = [];
    let total = 0;
    while (total < 16) {
      const { done, value } = await reader.read();
      if (done) break;
      pedacos.push(Buffer.from(value));
      total += value.byteLength;
    }
    const inicio = Buffer.concat(pedacos);

    if (upstream.ok && comecaComoPlaylist(inicio)) {
      const resto = [];
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        resto.push(Buffer.from(value));
      }
      const texto = Buffer.concat([inicio, ...resto]).toString("utf8");
      res.status(upstream.status);
      res.setHeader("Content-Type", "application/vnd.apple.mpegurl");
      res.setHeader("Access-Control-Allow-Origin", "*");
      return res.send(rewritePlaylist(texto, urlFinal, referer));
    }

    res.status(upstream.status);
    for (const h of ["content-type", "content-length", "content-range", "accept-ranges"]) {
      const v = upstream.headers.get(h);
      if (v) res.setHeader(h, v);
    }
    res.setHeader("Access-Control-Allow-Origin", "*");
    if (inicio.length) res.write(inicio);
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      res.write(Buffer.from(value));
    }
  } catch {
    // cliente desligou
  }
  res.end();
}