// Campo único da app: label, controlo, ajuda e erro.
//
// O aspeto vive em `.field` no `styles.css`. O componente só liga as peças e
// garante acessibilidade: o label aponta para o controlo (`htmlFor`/`id`), a
// ajuda e o erro ligam-se por `aria-describedby`, e um erro marca o controlo
// com `aria-invalid`. Aceita qualquer controlo como filho (input, select,
// textarea ou componente que passe o `id` e os `aria-*` para o controlo real).
import { Children, cloneElement, isValidElement, useId } from "react";

export default function Field({
  label,
  help,
  error,
  htmlFor,
  id,
  className = "",
  children,
  ...rest
}) {
  const gerado = useId();
  const filhoUnico = Children.count(children) === 1 && isValidElement(children);
  const idFilho = filhoUnico ? children.props.id : undefined;
  const campoId = id || htmlFor || idFilho || gerado;
  const ajudaId = help ? `${campoId}-ajuda` : undefined;
  const erroId = error ? `${campoId}-erro` : undefined;
  const descrito = [ajudaId, erroId].filter(Boolean).join(" ") || undefined;

  let controlo = children;
  if (filhoUnico) {
    const extra = {};
    if (!children.props.id) extra.id = campoId;
    const descritoFilho = [children.props["aria-describedby"], descrito]
      .filter(Boolean)
      .join(" ");
    if (descritoFilho) extra["aria-describedby"] = descritoFilho;
    if (error) extra["aria-invalid"] = true;
    controlo = cloneElement(children, extra);
  }

  const classe =
    "field" +
    (error ? " field-com-erro" : "") +
    (className ? " " + className : "");

  return (
    <div className={classe} {...rest}>
      {label != null && label !== "" && (
        <label className="field-label" htmlFor={campoId}>
          {label}
        </label>
      )}
      {controlo}
      {help && (
        <p className="field-help" id={ajudaId}>
          {help}
        </p>
      )}
      {error && (
        <p className="field-error" id={erroId} role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
