// O onboarding so' aparece a quem tem sessao. O componente e o modulo puro
// (`onboarding.js`) saem do bundle inicial e ficam neste chunk, pedido quando
// ha utilizador. O `Onboarding.jsx` continua a ser o componente real (os testes
// leem-no); este wrapper so' trata do carregamento adiado e de uma falha de rede.
import { lazy, Suspense } from "react";
import LimiteAdiado from "./LimiteAdiado.jsx";

const Onboarding = lazy(() => import("./Onboarding.jsx"));

export default function OnboardingLazy(props) {
  return (
    <LimiteAdiado>
      <Suspense fallback={null}>
        <Onboarding {...props} />
      </Suspense>
    </LimiteAdiado>
  );
}
