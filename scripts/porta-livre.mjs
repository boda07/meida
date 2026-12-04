// Porta livre pedida ao sistema, para os testes que arrancam o servidor a serio.
//
// PORQUE: quase todos os scripts de teste faziam `5900 + (process.pid % 90)`.
// No Windows, e sobretudo no runner do GitHub (que reserva faixas de portas
// dinamicas ao arrancar), calhava uma porta bloqueada e o `listen` morria com
// `EACCES: permission denied`. O teste falhava sem ter nada a ver com o codigo:
// o mesmo commit deu verde e vermelho em tentativas seguidas.
//
// COMO: `listen(0)` deixa o sistema escolher uma porta livre; le-se o numero e
// fecha-se a sonda. Entre fechar e o servidor de teste a usar ha uma janela
// pequena, por isso nenhum teste pode depender de a porta ser sempre a mesma.
import net from "node:net";

export async function portaTemporaria() {
  const sonda = net.createServer();
  await new Promise((resolver, rejeitar) => {
    sonda.once("error", rejeitar);
    sonda.listen(0, "127.0.0.1", resolver);
  });
  const { port } = sonda.address();
  await new Promise((resolver) => sonda.close(resolver));
  return port;
}
