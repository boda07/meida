// Liga a paleta de comandos ao atalho global e a pesquisa do catalogo.
// A componente (PaletaComandos.jsx) so' desenha o que este gancho devolve.
import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { api } from "../api/client.js";
import { useT } from "../i18n/I18nContext.jsx";
import {
  PAGINAS,
  atalhoPaleta,
  filtrarPaginas,
  podePesquisar,
  resultadosParaOpcoes,
} from "./paleta.js";
import {
  alternarPaleta,
  fecharPaleta,
  paletaAberta,
  subscreverPaleta,
} from "./paletaStore.js";

const ATRASO_PESQUISA_MS = 250;

export function usePaletaComandos() {
  const t = useT();
  const aberta = useSyncExternalStore(subscreverPaleta, paletaAberta, paletaAberta);
  const [consulta, setConsultaState] = useState("");
  const [resultados, setResultados] = useState([]);
  const [pesquisando, setPesquisando] = useState(false);
  const [falha, setFalha] = useState(null);
  const pedidoRef = useRef(0);
  const anteriorRef = useRef(null);

  // Ctrl/Cmd+K abre e fecha, em qualquer pagina (tambem com um campo focado).
  useEffect(() => {
    const aoTeclar = (e) => {
      if (!atalhoPaleta(e)) return;
      e.preventDefault();
      alternarPaleta();
    };
    window.addEventListener("keydown", aoTeclar);
    return () => window.removeEventListener("keydown", aoTeclar);
  }, []);

  // Ao fechar: limpa o que estava escrito (nao reaparece na proxima abertura),
  // ignora respostas pendentes e devolve o foco a quem abriu.
  useEffect(() => {
    if (aberta) {
      anteriorRef.current = document.activeElement;
      return;
    }
    setConsultaState("");
    setResultados([]);
    setPesquisando(false);
    setFalha(null);
    pedidoRef.current += 1;
    const anterior = anteriorRef.current;
    anteriorRef.current = null;
    if (anterior && typeof anterior.focus === "function") anterior.focus();
  }, [aberta]);

  // Pesquisa os titulos com um pequeno atraso para nao pedir uma vez por tecla.
  // `pedidoRef` ignora respostas que chegam fora de ordem: uma pesquisa antiga
  // mais lenta nao pode substituir a actual.
  useEffect(() => {
    if (!aberta || !podePesquisar(consulta)) {
      setResultados([]);
      setPesquisando(false);
      setFalha(null);
      return undefined;
    }
    const meu = ++pedidoRef.current;
    setPesquisando(true);
    setFalha(null);
    const timer = setTimeout(() => {
      api
        .search(consulta.trim())
        .then((d) => {
          if (pedidoRef.current !== meu) return;
          setResultados(Array.isArray(d.results) ? d.results : []);
        })
        .catch((e) => {
          if (pedidoRef.current !== meu) return;
          setResultados([]);
          setFalha(e && e.message ? e.message : String(e));
        })
        .finally(() => {
          if (pedidoRef.current === meu) setPesquisando(false);
        });
    }, ATRASO_PESQUISA_MS);
    return () => clearTimeout(timer);
  }, [aberta, consulta]);

  const setConsulta = useCallback((valor) => setConsultaState(valor), []);

  // Rotulos das paginas: vivem aqui (e nao no modulo puro) porque `t("...")`
  // literal e' o que o auditor de traducao le. A ordem segue `PAGINAS`.
  const rotulos = useMemo(
    () => ({
      inicio: t("Início"),
      filmes: t("Filmes"),
      series: t("Séries"),
      anime: t("Anime"),
      feed: t("Feed"),
      calendario: t("Calendário"),
      biblioteca: t("Biblioteca"),
      historico: t("Histórico"),
      diario: t("Diário"),
      estatisticas: t("Estatísticas"),
      conquistas: t("Conquistas"),
      pick: t("Escolhe algo para mim"),
      comparar: t("Comparar notas"),
      pessoas: t("Pessoas"),
      definicoes: t("Definições"),
    }),
    [t]
  );

  const paginas = useMemo(
    () =>
      filtrarPaginas(
        PAGINAS.map((p) => ({ ...p, rotulo: rotulos[p.id] || p.id })),
        consulta
      ),
    [rotulos, consulta]
  );

  const opcoes = useMemo(() => resultadosParaOpcoes(resultados), [resultados]);
  const mostrarPesquisa = podePesquisar(consulta);

  return {
    aberta,
    consulta,
    setConsulta,
    pesquisando,
    falha,
    paginas,
    opcoes,
    mostrarPesquisa,
    fechar: fecharPaleta,
  };
}
