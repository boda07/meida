import { Link } from "react-router-dom";

// Link para a pagina de pessoa que leva a ficha de origem (caminho e titulo) no
// state do react-router; a pagina de pessoa usa isso no "Voltar a [titulo]".
export default function LinkPessoa({ to, origem, className, children }) {
  return (
    <Link className={className} to={to} state={origem ? { origem } : undefined}>
      {children}
    </Link>
  );
}
