import { dadosBarraNota } from "./notaVisual.js";

// Barra fina no topo do cartaz: a largura e a cor seguem a nota (1-100), por
// isso a mesma lista lê-se de relance (verde = nota alta, vermelho = baixa).
// Só desenha quando há nota; o número em si continua no badge do canto, por
// isso a barra é decorativa (`aria-hidden`).
export default function NotaBarra({ nota }) {
  const barra = dadosBarraNota(nota);
  if (!barra) return null;
  return (
    <div className="card-nota" aria-hidden="true">
      <span
        className="card-nota-fill"
        style={{ width: `${barra.largura}%`, background: barra.fundo }}
      />
    </div>
  );
}
