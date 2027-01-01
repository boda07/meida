function areaComum(a, b) {
  const largura = Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x));
  const altura = Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y));
  return largura * altura;
}

function limitar(valor, minimo, maximo) {
  return Math.max(minimo, Math.min(maximo, valor));
}

function restaurarJanela(guardada, monitores, principal) {
  const valida = guardada && ["x", "y", "width", "height"].every((campo) => Number.isSafeInteger(guardada[campo])) &&
    guardada.width > 0 && guardada.height > 0;
  let area = principal.workArea;
  let visivel = 0;
  if (valida) {
    for (const monitor of monitores) {
      const intersecao = areaComum(guardada, monitor.workArea);
      if (intersecao > visivel) {
        visivel = intersecao;
        area = monitor.workArea;
      }
    }
  }
  const minWidth = Math.min(900, area.width);
  const minHeight = Math.min(600, area.height);
  const width = limitar(valida ? guardada.width : 1320, minWidth, area.width);
  const height = limitar(valida ? guardada.height : 840, minHeight, area.height);
  const x = visivel ? limitar(guardada.x, area.x, area.x + area.width - width)
    : area.x + Math.floor((area.width - width) / 2);
  const y = visivel ? limitar(guardada.y, area.y, area.y + area.height - height)
    : area.y + Math.floor((area.height - height) / 2);

  return { bounds: { x, y, width, height }, minWidth, minHeight, maximizada: Boolean(valida && guardada.maximizada === true) };
}

module.exports = { restaurarJanela };
