import { TOKENS_CSS } from './tokens.generated';

/**
 * Estilos del shadow root. Todo sale de los tokens `--nx-*`: el host puede cambiar cualquiera
 * desde afuera (`fabric-where-to-stream { --nx-color-surface: … }`), porque las reglas del
 * documento sobre el elemento le ganan a `:host`.
 *
 * La fuente (Source Sans 3) NO se carga desde el widget: si el sitio ya la tiene, se usa; si
 * no, cae al stack del sistema. Cargarla costaría ~40 KB y un request a terceros.
 */
const CSS = `
:host{display:block;max-width:560px;font-family:var(--nx-font-family);color:var(--nx-color-text);line-height:1.3;-webkit-font-smoothing:antialiased;--fws-danger:#F2555A}
:host([theme="light"]){--fws-danger:#B4233A}
:host([hidden]),.w[hidden]{display:none}
*{box-sizing:border-box}
.w{display:flex;flex-direction:column;gap:14px;padding:var(--nx-sp-4);background:var(--nx-color-surface);border:1px solid var(--nx-color-border);border-radius:var(--nx-radius-card)}
.hd{display:flex;flex-direction:column;gap:1px;min-width:0}
h2{margin:0;font-size:var(--nx-text-title);font-weight:800}
.sub{font-size:var(--nx-text-micro);font-weight:var(--nx-font-weight-semibold);color:var(--nx-color-text-muted);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.g{display:flex;flex-direction:column;gap:var(--nx-sp-2)}
h3{margin:0;font-size:10px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:var(--nx-color-text-muted)}
ul{list-style:none;margin:0;padding:0;display:flex;flex-wrap:wrap;gap:var(--nx-sp-2)}
li{display:flex}
.o{display:flex;flex-direction:column;align-items:center;gap:5px;width:72px;padding:4px 0;border-radius:var(--nx-radius-block);color:inherit;text-decoration:none;text-align:center;transition:background-color var(--nx-motion-fast)}
a.o:hover{background:var(--nx-overlay-hover)}
a:focus-visible{outline:none;box-shadow:var(--nx-shadow-focus)}
.lg{flex:none;width:44px;height:44px;border-radius:10px;object-fit:cover;background:var(--nx-color-bg)}
.in{display:grid;place-items:center;background:var(--nx-gradient-primary);color:#fff;font-size:var(--nx-text-micro);font-weight:var(--nx-font-weight-bold)}
.tx{display:flex;flex-direction:column;align-items:center;gap:1px;max-width:100%}
.nm{max-width:100%;font-size:11px;font-weight:var(--nx-font-weight-bold);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mt{font-size:11px;font-weight:var(--nx-font-weight-semibold);color:var(--nx-color-text-muted);white-space:nowrap}
.vh{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.msg{margin:0;font-size:var(--nx-text-body);color:var(--nx-color-text-muted)}
.ft{display:flex;justify-content:space-between;gap:var(--nx-sp-2);padding-top:10px;border-top:1px solid var(--nx-color-border);font-size:10px;font-weight:var(--nx-font-weight-semibold);color:var(--nx-color-text-muted)}
.by{margin-left:auto;font-weight:var(--nx-font-weight-bold)}
.ft a{color:inherit;text-decoration:none;border-radius:2px}
.ft a:hover{color:var(--nx-color-text)}
.sk{width:72px;height:72px;border-radius:var(--nx-radius-block);background:linear-gradient(90deg,var(--nx-overlay-subtle) 25%,var(--nx-overlay-hover) 50%,var(--nx-overlay-subtle) 75%);background-size:200% 100%;animation:s 1.2s linear infinite}
@keyframes s{to{background-position:-200% 0}}
.nt{display:flex;flex-direction:column;align-items:center;gap:6px;text-align:center;font-size:11px;font-weight:var(--nx-font-weight-semibold);line-height:1.4;color:var(--nx-color-text-muted)}
.nt b{font-size:var(--nx-text-micro);font-weight:800;color:var(--nx-color-text)}
.nt svg{color:var(--nx-color-text-disabled)}
.er{align-items:flex-start;text-align:left}
.er b{display:flex;align-items:center;gap:6px;color:var(--fws-danger)}
.er svg{color:inherit}
:host([layout="compact"]) .w{width:max-content;max-width:100%;gap:var(--nx-sp-2);padding:var(--nx-sp-3);border-radius:10px}
:host([layout="compact"]) h2{font-size:var(--nx-text-micro)}
:host([layout="compact"]) .sub,:host([layout="compact"]) .ft,:host([layout="badge"]) .hd,:host([layout="badge"]) .ft{display:none}
:host([layout="compact"]) ul,:host([layout="badge"]) ul{flex-wrap:nowrap;gap:6px}
:host([layout="compact"]) .o,:host([layout="badge"]) .o{width:auto;padding:0}
:host([layout="compact"]) .tx,:host([layout="badge"]) .tx{display:none}
:host([layout="compact"]) .lg,:host([layout="compact"]) .sk,.mo{width:28px;height:28px;border-radius:6px}
.mo{display:grid;place-items:center;background:var(--nx-overlay-subtle);color:var(--nx-color-text-muted);font-size:10px;font-weight:800}
.from{margin:0;font-size:11px;font-weight:var(--nx-font-weight-bold);color:var(--nx-color-text-muted)}
:host([layout="badge"]){display:inline-block;max-width:100%;vertical-align:middle}
:host([layout="badge"]) .w{flex-direction:row;align-items:center;gap:6px;padding:0;background:none;border:0}
.bl{font-size:var(--nx-text-micro);font-weight:var(--nx-font-weight-semibold);color:var(--nx-color-text-muted);white-space:nowrap}
.pl{display:inline-flex;align-items:center;gap:4px;padding:3px 8px 3px 4px;border:1px solid var(--nx-color-border);border-radius:999px;background:var(--nx-color-surface)}
:host([layout="badge"]) ul{gap:4px}
:host([layout="badge"]) .lg,:host([layout="badge"]) .sk{width:20px;height:20px;border-radius:5px}
:host([layout="badge"]) .in{font-size:8px}
.cnt{font-size:11px;font-weight:800;white-space:nowrap}
:host([layout="badge"]) .msg{font-size:var(--nx-text-label)}
@media (prefers-reduced-motion:reduce){.sk{animation:none}.o{transition:none}}
`;

export const STYLES = TOKENS_CSS + CSS.replace(/\n/g, '');

let sheet: CSSStyleSheet | null | undefined;

/** Una hoja compartida por todas las instancias, si el navegador soporta adoptedStyleSheets. */
export function sharedSheet(): CSSStyleSheet | null {
  if (sheet !== undefined) return sheet;
  try {
    const s = new CSSStyleSheet();
    s.replaceSync(STYLES);
    sheet = s;
  } catch {
    sheet = null;
  }
  return sheet;
}
