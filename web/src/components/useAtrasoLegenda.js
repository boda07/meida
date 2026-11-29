import { useCallback, useEffect, useRef, useState } from "react";
import { useSettings } from "../settings/SettingsContext.jsx";
import { limitar, passoAtraso, DELAY_MIN, DELAY_MAX } from "./legendas.js";
import {
  chaveAtraso,
  chaveTitulo,
  atrasoEfetivo,
  lerMapa,
  gravar,
  apagar,
  usar,
} from "../storage/atrasosLegenda.js";

// O atraso das legendas: por (fonte, titulo), com o global como fallback.
//
// Sem `fonte` ou sem `tipo`/`id` — a pagina de extracao sem provider, um torrent
// sem ficha — a chave fica vazia e vale o global, como antes. Mexer no slider
// nesse caso grava no global; e' a unica coisa que se pode fazer sem saber a que
// titulo o ajuste pertence.
//
// Devolve { atraso, definir, ajustar }:
//   atraso  — segundos a aplicar (numero ja' limitado);
//   definir — grava para este titulo (ou no global, sem chave); `null` apaga a
//             entrada deste titulo, para voltar a seguir o global (o "Repor");
//   ajustar — passo de teclado: +1/-1 anda 0,5 s e 0 repoe.
export function useAtrasoLegenda({ fonte, tipo, id } = {}) {
  const { settings, update } = useSettings();
  const chave = chaveAtraso(fonte, chaveTitulo(tipo, id));
  const [mapa, setMapa] = useState(lerMapa);

  // Abrir um titulo conta como "usar": e' isso que faz do tecto um LRU do que
  // se VIU e nao do que se ajustou ha' mais tempo.
  useEffect(() => {
    if (!chave) return;
    setMapa(usar(chave));
  }, [chave]);

  const global = limitar(Number(settings.subDelay ?? 0), DELAY_MIN, DELAY_MAX, 0);
  const atraso = atrasoEfetivo(mapa, chave, global);

  const definir = useCallback(
    (valor) => {
      if (!chave) {
        update({ subDelay: limitar(Number(valor), DELAY_MIN, DELAY_MAX, 0) });
        return;
      }
      // `null` e' o "Repor": apagar e' diferente de gravar 0 (gravar 0 seria
      // fixar este titulo em 0 para sempre, por cima do global).
      if (valor === null) {
        setMapa(apagar(chave));
        return;
      }
      setMapa(gravar(chave, limitar(Number(valor), DELAY_MIN, DELAY_MAX, 0)));
    },
    [chave, update]
  );

  // Passo de teclado (`[` / `]` / `\`). Devolve o valor que aplicou: quem
  // mostra o aviso no ecra precisa dele JA', sem esperar pelo estado.
  //
  // `\` grava 0 (uma escolha deste titulo) e nao `null`: no teclado "repoe"
  // quer dizer "sem atraso", e apagar a entrada faria o titulo cair no global
  // antigo — um valor que o utilizador nao esta' a ver.
  // O valor corrente vive tambem num ref: numa rajada (tecla segurada) chegam
  // varios `keydown` antes de o React voltar a renderizar, e cada um leria o
  // `atraso` do render antigo — 22 presses davam +1 s em vez de +10 s. O ref
  // avanca dentro do proprio passo; o render volta a sincroniza-lo.
  const atrasoRef = useRef(atraso);
  atrasoRef.current = atraso;
  const ajustar = useCallback(
    (direcao) => {
      const valor = Number(direcao) === 0 ? 0 : passoAtraso(atrasoRef.current, direcao);
      atrasoRef.current = valor;
      definir(valor);
      return valor;
    },
    [definir]
  );

  return { atraso, definir, ajustar };
}
