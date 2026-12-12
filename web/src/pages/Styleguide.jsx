// Guia de estilo vivo: mostra os componentes que a app ja' usa e mede o que
// falta para serem um sistema. Nao e' uma maqueta: os botoes, campos e
// superficies abaixo sao as classes reais de `styles.css`. Se uma classe mudar,
// esta pagina muda com ela — e' esse o ponto.
//
// O CSS desta pagina vive em `Styleguide.css`, separado do CSS da app. Assim as
// medidas abaixo contam so o `styles.css` e nao se contaminam com a moldura do
// proprio guia.
import { useT } from "../i18n/I18nContext.jsx";
import LoadingStatus from "../components/LoadingStatus.jsx";
import "./Styleguide.css";

// Valores tecnicos do guia: nao sao interface, sao a medida que se mostra.
const MEDIDAS = {
  // i18n: medida tecnica
  h1: "clamp(42px, 6vw, 78px) · Archivo 900",
  // i18n: medida tecnica
  h2: "21px · Archivo 800",
  // i18n: medida tecnica
  h3: "16px · Archivo 800",
  // i18n: medida tecnica
  body: "16px · Manrope 400",
  // i18n: medida tecnica
  meta: "14px · Manrope 600",
  // i18n: medida tecnica
  eyebrow: "12px · 2.5px tracking",
  // i18n: medida tecnica
  number: "28px · Archivo 700",
};

const RAIOS = {
  // i18n: valor do token
  pill: "--radius-pill · 999px",
  // i18n: valor do token
  card: "--radius-card · 11px",
  // i18n: valor do token
  modal: "--radius-modal · 18px",
  // i18n: valor do exemplo
  field: "4px · login",
};

// i18n: nome de classe CSS
const CLASSE_SELECT = ".set-input · select";
// i18n: nome de classe CSS
const CLASSE_AUTH = ".auth-card input";

function Section({ title, children }) {
  return (
    <section className="sg-section">
      <div className="sg-section-head">
        <h2>{title}</h2>
      </div>
      {children}
    </section>
  );
}

function Swatch({ name, value, token, note, empty = false }) {
  return (
    <div className="sg-swatch-card">
      <div
        className={`sg-swatch${empty ? " sg-swatch-empty" : ""}`}
        style={empty ? undefined : { background: value }}
      >
        {empty ? "—" : null}
      </div>
      <div className="sg-swatch-name">{name}</div>
      <code className="sg-code">{token}</code>
      {note ? <span className="sg-swatch-note">{note}</span> : null}
    </div>
  );
}

function TypeRow({ label, spec, children }) {
  return (
    <div className="sg-type-row">
      <code className="sg-type-label">{label}</code>
      <div className="sg-type-sample">{children}</div>
      <code className="sg-code">{spec}</code>
    </div>
  );
}

function Demo({ code, children }) {
  return (
    <div className="sg-demo">
      <code className="sg-code">{code}</code>
      <div className="sg-demo-row">{children}</div>
    </div>
  );
}

export default function Styleguide() {
  const t = useT();
  // Numeros medidos a 2026-12-12 em `styles.css` (a app), sem `Styleguide.css`:
  // 80 tokens; 0 brancos rgba e 0 hex fora do `:root`; 6 passos de texto;
  // 7 passos de espaco; 27 valores de raio (6 em tokens).
  const rows = [
    {
      issue: t("Paddings de botão diferentes"),
      proof: t(
        "As classes antigas já partilham a base, mas cada uma tem o seu padding."
      ),
      why: t("O mesmo gesto ainda parece outra coisa em cada ecrã."),
      next: t("Unificar o padding e a cor com os tokens."),
    },
    {
      issue: t("Raios ad hoc"),
      proof: t("27 valores de raio; 6 raios são tokens."),
      why: t("Ajustar o aspeto exige editar regras uma a uma."),
      next: t("Usar `--radius-sm/md/lg`."),
    },
    {
      issue: t("Campos sem componente"),
      proof: t(
        "`.set-input`, `.auth-card input` e a pesquisa têm regras próprias."
      ),
      why: t("O mesmo campo parece diferente em cada formulário."),
      next: t("Um `.field` com label, ajuda e erro."),
    },
    {
      issue: t("Foco inconsistente"),
      proof: t("`.set-input` tira o outline e só muda a borda."),
      why: t("O teclado perde a pista do sítio onde está."),
      next: t("Um só anel de foco em todos os controlos."),
    },
  ];

  return (
    <div className="sub-page sg-page">
      <header className="sg-head">
        <p className="eyebrow">
          <span className="eyebrow-dot" />
          {t("Sistema visual")}
        </p>
        <h1>{t("Guia de estilo")}</h1>
        <p className="sg-lead">
          {t(
            "Os exemplos são componentes reais da app. A auditoria no fim mostra o que está inconsistente e o que falta."
          )}
        </p>
      </header>

      <Section title={t("Resumo")}>
        <div className="sg-metrics">
          <div className="sg-metric">
            <strong>80</strong>
            <span>{t("tokens com nome")}</span>
          </div>
          <div className="sg-metric">
            <strong>0</strong>
            <span>{t("brancos rgba à mão")}</span>
          </div>
          <div className="sg-metric">
            <strong>6</strong>
            <span>{t("tamanhos de letra")}</span>
          </div>
          <div className="sg-metric">
            <strong>7</strong>
            <span>{t("pontos de quebra")}</span>
          </div>
        </div>
        <p className="sg-callout">
          {t(
            "A base é boa, mas ainda não é um sistema: 9 194 linhas no `styles.css` da app."
          )}
        </p>
        <p className="sg-note">
          {t(
            "As contagens medem só `styles.css` (a app). O CSS desta página está em `Styleguide.css` e fica fora da conta. Medido a 2026-12-12."
          )}
        </p>
      </Section>

      <div className="sg-columns">
        <div className="sg-panel">
          <h3 className="sg-subtitle">{t("O que está bem")}</h3>
          <ul className="sg-list">
            <li>
              {t(
                "Duas famílias com papéis claros: Archivo para títulos, Manrope para texto."
              )}
            </li>
            <li>
              {t(
                "O acento de texto (`--accent-text`) resolve o contraste sem mudar a cor da marca."
              )}
            </li>
            <li>
              {t(
                "Os três raios principais e as superfícies escuras já estão em tokens."
              )}
            </li>
            <li>
              {t("Foco visível e `prefers-reduced-motion` já existem.")}
            </li>
            <li>
              {t(
                "O `.btn` base e as variantes `ghost`, `danger` e `icon` já existem; as classes antigas já partilham a forma."
              )}
            </li>
            <li>
              {t("O perigo, o sucesso e o aviso já são tokens.")}
            </li>
            <li>
              {t(
                "Os brancos rgba e os hex da app já são tokens: 0 valores crus fora do `:root`."
              )}
            </li>
            <li>
              {t(
                "A escala de texto (6 passos) e a de espaço (7 passos) já está aplicada."
              )}
            </li>
          </ul>
        </div>
        <div className="sg-panel">
          <h3 className="sg-subtitle">{t("O que falta")}</h3>
          <ul className="sg-list">
            <li>
              {t(
                "Sem componente de campo: cada formulário tem o seu input."
              )}
            </li>
            <li>
              {t(
                "Sem componentes de estado: erro, vazio e carregamento repetem marcação."
              )}
            </li>
          </ul>
        </div>
      </div>

      <Section title={t("Cores da app")}>
        <div className="sg-swatches">
          <Swatch name={t("Fundo")} value="var(--bg-dark)" token="--bg-dark" />
          <Swatch
            name={t("Superfície")}
            value="var(--bg-surface)"
            token="--bg-surface"
          />
          <Swatch
            name={t("Superfície 2")}
            value="var(--bg-surface2)"
            token="--bg-surface2"
          />
          <Swatch
            name={t("Superfície 3")}
            value="var(--bg-surface3)"
            token="--bg-surface3"
          />
          <Swatch name={t("Acento")} value="var(--accent)" token="--accent" />
          <Swatch
            name={t("Acento como texto")}
            value="var(--accent-text)"
            token="--accent-text"
          />
          <Swatch name={t("Texto")} value="var(--text)" token="--text" />
          <Swatch
            name={t("Texto secundário")}
            value="var(--text-secondary)"
            token="--text-secondary"
          />
          <Swatch
            name={t("Texto muted")}
            value="var(--text-muted)"
            token="--text-muted"
          />
        </div>
        <h3 className="sg-subtitle">{t("Cores de estado")}</h3>
        <p className="sg-note">
          {t("As cores de estado já são tokens.")}
        </p>
        <div className="sg-swatches">
          <Swatch name={t("Sucesso")} value="var(--success)" token="--success" />
          <Swatch name={t("Perigo")} value="var(--danger)" token="--danger" />
          <Swatch name={t("Aviso")} value="var(--warning)" token="--warning" />
        </div>
      </Section>

      <Section title={t("Tipografia da app")}>
        <div className="sg-type">
          <TypeRow label="h1" spec={MEDIDAS.h1}>
            <span className="sg-type-display">MEIDA</span>
          </TypeRow>
          <TypeRow label="h2" spec={MEDIDAS.h2}>
            <h2 className="sg-h2">{t("Título de secção")}</h2>
          </TypeRow>
          <TypeRow label="h3" spec={MEDIDAS.h3}>
            <h3 className="sg-h3">{t("Subtítulo")}</h3>
          </TypeRow>
          <TypeRow label=".body-text" spec={MEDIDAS.body}>
            <p className="body-text sg-body">
              {t(
                "Um texto de corpo para mostrar a leitura normal da app, com a largura e o ritmo que já usamos."
              )}
            </p>
          </TypeRow>
          <TypeRow label=".meta" spec={MEDIDAS.meta}>
            <p className="meta">{t("12 episódios · 2026")}</p>
          </TypeRow>
          <TypeRow label=".eyebrow" spec={MEDIDAS.eyebrow}>
            <p className="eyebrow">
              <span className="eyebrow-dot" />
              {t("Sistema visual")}
            </p>
          </TypeRow>
          <TypeRow label=".st-cifra" spec={MEDIDAS.number}>
            <div className="st-cifra">
              <dt>{t("títulos")}</dt>
              <dd>1 248</dd>
            </div>
          </TypeRow>
        </div>
      </Section>

      <Section title={t("Forma e espaço")}>
        <div className="sg-shape-grid">
          <div className="sg-shape-card">
            <div className="sg-shape sg-radius-pill" />
            <span>{t("Raio de pílula")}</span>
            <code className="sg-code">{RAIOS.pill}</code>
          </div>
          <div className="sg-shape-card">
            <div className="sg-shape sg-radius-card" />
            <span>{t("Raio de cartão")}</span>
            <code className="sg-code">{RAIOS.card}</code>
          </div>
          <div className="sg-shape-card">
            <div className="sg-shape sg-radius-modal" />
            <span>{t("Raio de modal")}</span>
            <code className="sg-code">{RAIOS.modal}</code>
          </div>
          <div className="sg-shape-card">
            <div className="sg-shape sg-radius-field" />
            <span>{t("Raio de campo")}</span>
            <code className="sg-code">{RAIOS.field}</code>
          </div>
        </div>

        <h3 className="sg-subtitle">{t("Escala em uso")}</h3>
        <div className="sg-space">
          {[4, 8, 12, 16, 24, 32, 48].map((n) => (
            <div className="sg-space-item" key={n}>
              <div className="sg-space-bar" style={{ height: n }} />
              <span>{n}</span>
            </div>
          ))}
        </div>
        <p className="sg-note">
          {t(
            "O CSS já usa os 7 passos de espaço. Restam 27 valores de raio; estes 3 raios chegavam para quase tudo."
          )}
        </p>
      </Section>

      <Section title={t("Botões e controlos")}>
        <div className="sg-demos">
          <Demo code=".modal-btn">
            <button className="modal-btn" type="button">
              OK
            </button>
          </Demo>
          <Demo code=".modal-btn.ghost">
            <button className="modal-btn ghost" type="button">
              OK
            </button>
          </Demo>
          <Demo code=".pick-btn">
            <button className="pick-btn" type="button">
              OK
            </button>
          </Demo>
          <Demo code=".set-clear.danger">
            <button className="set-clear danger" type="button">
              OK
            </button>
          </Demo>
          <Demo code=".tf-chip.active">
            <button className="tf-chip active" type="button">
              A
            </button>
          </Demo>
          <Demo code=".mode-tabs">
            <div className="mode-tabs">
              <button className="active" type="button">
                1
              </button>
              <button type="button">2</button>
            </div>
          </Demo>
          <Demo code=".icon-btn">
            <button className="icon-btn" type="button" aria-label={t("Mais")}>
              +
            </button>
          </Demo>
          <Demo code=".modal-btn:disabled">
            <button className="modal-btn" type="button" disabled>
              OK
            </button>
          </Demo>
          <Demo code=".btn">
            <button className="btn" type="button">
              OK
            </button>
          </Demo>
          <Demo code=".btn.ghost">
            <button className="btn ghost" type="button">
              OK
            </button>
          </Demo>
          <Demo code=".btn.danger">
            <button className="btn danger" type="button">
              OK
            </button>
          </Demo>
          <Demo code=".btn.icon">
            <button className="btn icon" type="button" aria-label={t("Mais")}>
              +
            </button>
          </Demo>
        </div>
        <p className="sg-note">
          {t(
            "Os quatro últimos botões são a base e as variantes `ghost`, `danger` e `icon`. As classes antigas já partilham a forma; falta unificar o padding."
          )}
        </p>
      </Section>

      <Section title={t("Formulários e estados")}>
        <div className="sg-form-grid">
          <div className="sg-form-card">
            <code className="sg-code">.set-input</code>
            <input className="set-input" placeholder="email@example.com" />
          </div>
          <div className="sg-form-card">
            <code className="sg-code">{CLASSE_SELECT}</code>
            <select className="set-input" defaultValue="pt">
              <option value="pt">PT</option>
              <option value="en">EN</option>
            </select>
          </div>
          <div className="sg-form-card">
            <code className="sg-code">{CLASSE_AUTH}</code>
            <div className="auth-card sg-auth-card">
              <input placeholder="email@example.com" />
            </div>
          </div>
        </div>

        <div className="sg-states">
          <div className="sg-state">
            <code className="sg-code">.auth-error</code>
            <p className="auth-error">{t("Erro")}</p>
          </div>
          <div className="sg-state">
            <code className="sg-code">.feed-empty</code>
            <div className="feed-empty">
              <p className="muted">{t("Vazio")}</p>
            </div>
          </div>
          <div className="sg-state">
            <code className="sg-code">.loading-status</code>
            <LoadingStatus>{t("A carregar")}</LoadingStatus>
          </div>
        </div>
      </Section>

      <Section title={t("Auditoria")}>
        <div className="sg-table-wrap">
          <table className="sg-table">
            <thead>
              <tr>
                <th>{t("O que está mal")}</th>
                <th>{t("Prova")}</th>
                <th>{t("Porque importa")}</th>
                <th>{t("Próximo passo")}</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.issue}>
                  <td>{row.issue}</td>
                  <td>{row.proof}</td>
                  <td>{row.why}</td>
                  <td>{row.next}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="sg-callout">
          <strong>{t("Próximo passo")}:</strong>{" "}
          {t(
            "não redesenhar. Unificar os raios, o padding dos botões e o anel de foco; depois criar o componente de campo. O aspeto fica igual; as exceções desaparecem."
          )}
        </p>
      </Section>
    </div>
  );
}
