// Limite de erro para componentes carregados em chunk adiado.
//
// Estes componentes ficam fora do ErrorBoundary principal (Header, onboarding,
// mini-player). Se o chunk falhar (rede em baixo, cache antiga), o React.lazy
// rejeita e, sem um limite local, a app inteira desaparecia. Aqui o componente
// adiado esconde-se e o resto da app continua a funcionar.
import { Component } from "react";

export default class LimiteAdiado extends Component {
  state = { falhou: false };

  static getDerivedStateFromError() {
    return { falhou: true };
  }

  render() {
    return this.state.falhou ? null : this.props.children;
  }
}
