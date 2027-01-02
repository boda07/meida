// A paleta de comandos (Ctrl/Cmd+K): um campo unico para ir a qualquer pagina
// ou abrir um titulo do catalogo sem tirar as maos do teclado.
//
// O estado e o atalho vivem no `usePaletaComandos` (e no `paletaStore`); a
// lista e a seleccao com as setas vivem aqui. Abre so' pelo atalho global
// (Ctrl/Cmd+K), que chama `alternarPaleta()`.
import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { imageUrl } from "../api/client.js";
import { useT } from "../i18n/I18nContext.jsx";
import { useFocoDialogo } from "./useFocoDialogo.js";
import { usePaletaComandos } from "./usePaletaComandos.js";
import { proximoIndice, rotaPesquisa } from "./paleta.js";

function LupaIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" strokeWidth="2" strokeLinecap="round">
      <circle cx="11" cy="11" r="8" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  );
}

export default function PaletaComandos() {
  const t = useT();
  const navigate = useNavigate();
  const {
    aberta,
    consulta,
    setConsulta,
    pesquisando,
    falha,
    paginas,
    opcoes,
    mostrarPesquisa,
    fechar,
  } = usePaletaComandos();
  const [indice, setIndice] = useState(0);
  const inputRef = useRef(null);

  const caixaRef = useRef(null);
  useFocoDialogo(aberta, caixaRef, fechar);

  // Cada abertura (e cada mudanca na lista) comeca no primeiro item.
  useEffect(() => {
    setIndice(0);
  }, [aberta, consulta, opcoes.length]);

  // O campo recebe o foco ao abrir, para escrever logo.
  useEffect(() => {
    if (aberta) inputRef.current?.focus();
  }, [aberta]);

  // A opcao seleccionada fica sempre visivel na lista que rola.
  useEffect(() => {
    if (!aberta) return;
    const el = document.getElementById("paleta-op-" + indice);
    if (el && el.scrollIntoView) el.scrollIntoView({ block: "nearest" });
  }, [aberta, indice]);

  if (!aberta) return null;

  // A lista e' uma so': paginas -> titulos -> "Ver todos". O indice das setas
  // anda por esta ordem; os grupos sao so' titulos visuais.
  const itens = paginas.map((p) => ({
    chave: "p:" + p.id,
    tipo: "pagina",
    rotulo: p.rotulo,
    to: p.to,
  }));
  if (mostrarPesquisa) {
    for (const o of opcoes) itens.push({ ...o, tipo: "titulo" });
    itens.push({
      chave: "todos",
      tipo: "todos",
      rotulo: t('Ver todos os resultados para "{q}"', { q: consulta.trim() }),
      to: rotaPesquisa(consulta),
    });
  }
  const totalPaginas = paginas.length;
  const totalTitulos = mostrarPesquisa ? opcoes.length : 0;
  const indiceTodos = totalPaginas + totalTitulos;
  const atual = itens[indice] || null;
  const rotuloTipo = { movie: t("Filme"), tv: t("Série"), anime: t("Anime") };

  const escolher = (item) => {
    if (!item) return;
    fechar();
    navigate(item.to);
  };

  const aoTeclarNoCampo = (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setIndice((i) => proximoIndice(i, 1, itens.length));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setIndice((i) => proximoIndice(i, -1, itens.length));
    } else if (e.key === "Enter") {
      e.preventDefault();
      escolher(itens[indice]);
    }
  };

  // A classe calcula-se fora do JSX: dentro do atributo o auditor de traducao
  // le' o resto da linha como texto (foi o que obrigou ao mesmo cuidado no
  // NavBaixo).
  const opcao = (item, i, conteudo) => {
    const classe = i === indice ? "paleta-op on" : "paleta-op";
    return (
      <li key={item.chave} role="presentation">
        <button
          type="button"
          id={"paleta-op-" + i}
          role="option"
          aria-selected={i === indice}
          className={classe}
          onMouseEnter={() => setIndice(i)}
          onClick={() => escolher(item)}
        >
          {conteudo}
        </button>
      </li>
    );
  };

  return (
    <div className="paleta-overlay" onClick={fechar}>
      <div
        className="paleta-caixa"
        ref={caixaRef}
        role="dialog"
        aria-modal="true"
        aria-label={t("Paleta de comandos")}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="paleta-topo">
          <LupaIcon />
          <input
            ref={inputRef}
            type="text"
            value={consulta}
            onChange={(e) => setConsulta(e.target.value)}
            onKeyDown={aoTeclarNoCampo}
            placeholder={t("Pesquisar títulos ou páginas…")}
            aria-label={t("Pesquisar títulos ou páginas…")}
            role="combobox"
            aria-expanded="true"
            aria-controls="paleta-lista"
            aria-autocomplete="list"
            aria-activedescendant={atual ? "paleta-op-" + indice : undefined}
            autoComplete="off"
            spellCheck="false"
          />
          <kbd>{t("Esc")}</kbd>
        </div>
        <ul
          className="paleta-lista"
          id="paleta-lista"
          role="listbox"
          aria-label={t("Paleta de comandos")}
        >
          {totalPaginas > 0 && (
            <li className="paleta-grupo" role="presentation">
              {t("Páginas")}
            </li>
          )}
          {paginas.map((p, k) =>
            opcao(itens[k], k, <span className="paleta-op-rot">{p.rotulo}</span>)
          )}
          {mostrarPesquisa && (
            <li className="paleta-grupo" role="presentation">
              {pesquisando ? t("A pesquisar…") : t("Títulos")}
            </li>
          )}
          {mostrarPesquisa && falha && (
            <li className="paleta-vazio" role="presentation">
              {falha}
            </li>
          )}
          {mostrarPesquisa && !falha && !pesquisando && !opcoes.length && !totalPaginas && (
            <li className="paleta-vazio" role="presentation">
              {t('Sem resultados para "{q}".', { q: consulta.trim() })}
            </li>
          )}
          {opcoes.map((o, k) => {
            const i = totalPaginas + k;
            const imagem = imageUrl(o.poster, "w92");
            const sub = [o.ano, rotuloTipo[o.tipo]].filter(Boolean).join(" · ");
            return opcao(
              itens[i],
              i,
              <>
                {imagem ? <img src={imagem} alt="" loading="lazy" /> : null}
                <span className="paleta-op-rot">{o.rotulo}</span>
                {sub ? <span className="paleta-op-sub">{sub}</span> : null}
              </>
            );
          })}
          {mostrarPesquisa
            ? opcao(
                itens[indiceTodos],
                indiceTodos,
                <span className="paleta-op-rot">{itens[indiceTodos].rotulo}</span>
              )
            : null}
          {!mostrarPesquisa && !totalPaginas && (
            <li className="paleta-vazio" role="presentation">
              {t("Nenhuma página encontrada.")}
            </li>
          )}
        </ul>
        <div className="paleta-pe">
          <span>
            <kbd>↑</kbd> <kbd>↓</kbd> {t("navegar")}
          </span>
          <span>
            <kbd>{t("Enter")}</kbd> {t("abrir")}
          </span>
          <span>
            <kbd>{t("Esc")}</kbd> {t("fechar")}
          </span>
        </div>
      </div>
    </div>
  );
}
