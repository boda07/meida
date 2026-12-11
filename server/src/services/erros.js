// Respostas de erro com um codigo estavel.
//
// PORQUE O CODIGO E' SEPARADO DA MENSAGEM: a mensagem e' para uma pessoa ler e
// pode mudar (ou ser traduzida). O codigo e' para o programa decidir: o cliente
// pode cair para o iframe quando o codigo e' `sem-fontes`, sem comparar texto
// em portugues. Comparar frases parte em silencio quando alguem melhora a
// mensagem.
//
// A forma e' `{ error: "texto", code: "codigo" }`. O `error` continua a ser o
// que era, por isso as rotas antigas e os testes por texto nao mudam.
export function erro(res, status, code, mensagem) {
  return res.status(status).json({ error: mensagem, code });
}
