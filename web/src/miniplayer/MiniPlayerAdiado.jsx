// O mini-player so' existe depois de sair de uma ficha com um video a dar.
// O componente (`MiniPlayer.jsx`) e o HlsPlayer ficam em chunks proprios: a
// Home e a ficha nao os descarregam sem nunca terem usado o mini-player.
// O `MiniPlayer.jsx` fica igual (os testes leem-no); este wrapper so' o adia.
import { lazy, Suspense } from "react";
import LimiteAdiado from "../components/LimiteAdiado.jsx";
import { useMiniPlayer } from "./MiniPlayerContext.jsx";

const MiniPlayer = lazy(() => import("./MiniPlayer.jsx"));

export default function MiniPlayerAdiado() {
  const { mini } = useMiniPlayer();
  if (!mini) return null;
  return (
    <LimiteAdiado>
      <Suspense fallback={null}>
        <MiniPlayer />
      </Suspense>
    </LimiteAdiado>
  );
}
