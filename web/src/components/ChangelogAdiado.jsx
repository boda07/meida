import { lazy, Suspense } from "react";
import { useChangelogAdiado } from "./useChangelogAdiado.js";

// A changelog traz os textos de todas as versoes (~113 KB; ~40 KB em br) e o
// botao "Novidades". Monta-se depois de a pagina ter carregado, para o chunk
// nao competir com o JS/API que a pessoa esta a espera para ver a Home.
const Changelog = lazy(() => import("./Changelog.jsx"));

export default function ChangelogAdiado() {
  const pronto = useChangelogAdiado();
  if (!pronto) return null;
  return (
    <Suspense fallback={null}>
      <Changelog />
    </Suspense>
  );
}
