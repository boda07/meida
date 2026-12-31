import { capaEmTransicao } from "./transicaoCapa.js";

export default function CapaFicha({ src, capa }) {
  const image = src || capa?.src;
  if (!image) return null;
  return (
    <div
      className="details-backdrop"
      aria-hidden="true"
      data-capa-partilhada={capaEmTransicao(capa) ? "" : undefined}
    >
      {capa?.src && capa.src !== image && <img src={capa.src} alt="" />}
      <img
        key={image}
        src={image}
        alt=""
        fetchPriority="high"
        onError={(event) => { event.currentTarget.hidden = true; }}
      />
    </div>
  );
}
