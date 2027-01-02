// O primeiro pedido pode estar em cache sem os cabeçalhos CORS para canvas.
export async function relerCartaz(url, signal) {
  const resposta = await fetch(url, {
    cache: "reload", mode: "cors", credentials: "omit", referrerPolicy: "no-referrer", signal,
  });
  return resposta.ok ? resposta.blob() : null;
}
