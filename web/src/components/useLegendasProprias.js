import { useCallback, useEffect, useRef, useState } from "react";
import {
  MAX_BYTES,
  chaveEpisodio,
  converterParaVtt,
  guardarLegendaPropria,
  listarLegendasProprias,
  removerLegendaPropria,
} from "../lib/legendasProprias.js";

// Legendas do utilizador para o episodio aberto.
//
// Responsabilidade unica: ler do IndexedDB, converter o ficheiro e devolver
// faixas prontas para o `<track>`. O player nao sabe o que e' IndexedDB e o
// modulo de conversao nao sabe o que e' React.
//
// As URLs de objeto sao revogadas quando o episodio muda: sem isso, cada
// episodio deixava um blob na memoria ate' fechar a aba.
export function useLegendasProprias({ tipo, id, season, episode }) {
  const chave =
    tipo && id != null && episode != null
      ? chaveEpisodio(tipo, id, season, episode)
      : null;
  const [extras, setExtras] = useState([]);
  const [erro, setErro] = useState(null);
  const [carregando, setCarregando] = useState(false);
  const urls = useRef(new Set());

  useEffect(() => {
    let vivo = true;
    // O Set e' o mesmo; a copia local so' evita que o lint leia `urls.current`
    // dentro da limpeza (o objeto nao muda, os URLs e' que sim).
    const guardadas = urls.current;
    for (const u of guardadas) URL.revokeObjectURL(u);
    guardadas.clear();
    setExtras([]);
    setErro(null);
    if (!chave) return undefined;

    listarLegendasProprias(chave).then((itens) => {
      if (!vivo) return;
      setExtras(
        itens.map((it) => {
          const url = URL.createObjectURL(new Blob([it.vtt], { type: "text/vtt" }));
          urls.current.add(url);
          return { id: it.id, url, label: it.nome, lang: "pt", propria: true };
        })
      );
    });

    return () => {
      vivo = false;
      for (const u of guardadas) URL.revokeObjectURL(u);
      guardadas.clear();
    };
  }, [chave]);

  const carregar = useCallback(
    async (ficheiro) => {
      if (!chave || !ficheiro) return null;
      setErro(null);
      if (ficheiro.size > MAX_BYTES) {
        // i18n: chave traduzida no SubtitleMenu
        setErro("Ficheiro demasiado grande (máx. 2 MB).");
        return null;
      }
      setCarregando(true);
      try {
        const vtt = converterParaVtt(await ficheiro.text());
        if (!vtt) {
          // i18n: chave traduzida no SubtitleMenu
          setErro("Não encontrei legendas neste ficheiro.");
          return null;
        }
        const guardado = await guardarLegendaPropria(chave, {
          nome: String(ficheiro.name || "legenda").slice(0, 90),
          vtt,
          criada: new Date().toISOString(),
        });
        if (!guardado) {
          // i18n: chave traduzida no SubtitleMenu
          setErro("Já tens 4 legendas neste episódio.");
          return null;
        }
        const url = URL.createObjectURL(new Blob([vtt], { type: "text/vtt" }));
        urls.current.add(url);
        setExtras((antes) => [
          ...antes,
          { id: guardado.id, url, label: guardado.nome, lang: "pt", propria: true },
        ]);
        return guardado.id;
      } catch {
        // i18n: chave traduzida no SubtitleMenu
        setErro("Não consegui ler o ficheiro.");
        return null;
      } finally {
        setCarregando(false);
      }
    },
    [chave]
  );

  const remover = useCallback((legendaId) => {
    setExtras((antes) => {
      const alvo = antes.find((x) => x.id === legendaId);
      if (alvo) {
        URL.revokeObjectURL(alvo.url);
        urls.current.delete(alvo.url);
      }
      return antes.filter((x) => x.id !== legendaId);
    });
    removerLegendaPropria(legendaId).catch(() => {});
  }, []);

  return { extras, carregar, remover, erro, carregando };
}
