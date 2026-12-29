// Limite de erro para componentes carregados em chunk adiado.
//
// Estes componentes ficam fora do ErrorBoundary principal (Header, onboarding,
// mini-player). Se o chunk falhar (rede em baixo, cache antiga), o React.lazy
// rejeita e, sem um limite local, a app inteira desaparecia. Aqui o componente
// adiado esconde-se e o resto da app continua a funcionar.
import { Component } from "react";
import { reportarErroCliente } from "../clientErros.js";

export default class LimiteAdiado extends Component {
  state = { falhou: false };

  static getDerivedStateFromError() {
    return { falhou: true };
  }

  // Uma falha de chunk (ou um erro no componente adiado) era engolida em
  // silêncio; agora vai para o log do servidor (o "chunk" é classificado no
  // relator pelo texto do erro).
  componentDidCatch(error) {
    reportarErroCliente(error, { tipo: "react" });
  }

  render() {
    return this.state.falhou ? null : this.props.children;
  }
}
