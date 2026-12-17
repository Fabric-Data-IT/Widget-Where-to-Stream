import { ApiError, DEFAULT_API_BASE, fetchAvailability, type Query } from './api';
import { ago, countryName, formatPrice, locale as toLocale, t, type Locale } from './i18n';
import { STYLES, sharedSheet } from './styles';
import type { IdType, Monetization, Offer, WhereToStreamResponse } from './types';

declare const __VERSION__: string;
export const VERSION = typeof __VERSION__ === 'string' ? __VERSION__ : 'dev';

export const TAG = 'fabric-where-to-stream';

/** Orden y agrupación en pantalla. `ads` (AVOD/FAST) va junto con `free`. */
const GROUPS: ReadonlyArray<{ key: 'subscription' | 'free' | 'rent' | 'buy'; of: Monetization[] }> = [
  { key: 'subscription', of: ['subscription'] },
  { key: 'free', of: ['free', 'ads'] },
  { key: 'rent', of: ['rent'] },
  { key: 'buy', of: ['buy'] },
];

const ID_TYPES: readonly IdType[] = ['uid', 'imdb', 'tmdb'];
/** Logos que entran en el badge y en el compact; el resto se resume en un contador. */
const BADGE_MAX = 3;
const COMPACT_MAX = 4;
const BRAND_URL = 'https://insights.fabricdata.com';
/** Hosts de desarrollo: ahí el widget muestra los errores de configuración. */
const DEV_HOST = /^(localhost|127\.0\.0\.1|\[::1\])$|\.(localhost|test)$/;

type Attrs = Record<string, string | null | undefined>;

/**
 * Crea un nodo. Los textos van SIEMPRE por `textContent` y los atributos por `setAttribute`:
 * en este componente no hay `innerHTML` con datos, ni uno.
 */
function h(tag: string, attrs: Attrs = {}, children: Array<Node | string | null> = []): HTMLElement {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null) el.setAttribute(k, v);
  for (const c of children) if (c != null) el.append(typeof c === 'string' ? document.createTextNode(c) : c);
  return el;
}

const SVG_NS = 'http://www.w3.org/2000/svg';

/** Ícono de trazo (lucide). Mismo criterio que `h`: nada de `innerHTML`. */
function icon(size: number, shapes: Array<[string, Attrs]>): SVGElement {
  const svg = document.createElementNS(SVG_NS, 'svg');
  const attrs: Attrs = {
    width: String(size), height: String(size), viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor',
    'stroke-width': '2', 'stroke-linecap': 'round', 'stroke-linejoin': 'round', 'aria-hidden': 'true',
  };
  for (const [k, v] of Object.entries(attrs)) svg.setAttribute(k, v as string);
  for (const [tag, a] of shapes) {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(a)) el.setAttribute(k, v as string);
    svg.append(el);
  }
  return svg;
}

const TV_ICON: Array<[string, Attrs]> = [
  ['path', { d: 'M7 21h10' }],
  ['rect', { width: '20', height: '14', x: '2', y: '3', rx: '2' }],
];
const SHIELD_ICON: Array<[string, Attrs]> = [
  ['path', { d: 'M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z' }],
  ['path', { d: 'm14.5 9.5-5 5' }],
  ['path', { d: 'm9.5 9.5 5 5' }],
];

const groupOf = (o: Offer) => GROUPS.find((g) => g.of.includes(o.monetization))!;
const order = (o: Offer) => GROUPS.indexOf(groupOf(o));

/** Una oferta por plataforma, en el orden de los grupos (suscripción primero). */
function byPlatform(offers: Offer[]): Offer[] {
  const seen = new Set<string>();
  // Ordena una copia: `toSorted()` no existe en los navegadores del target (es2020).
  return (
    [...offers]
      // oxlint-disable-next-line unicorn/no-array-sort
      .sort((a, b) => order(a) - order(b))
      .filter((o) => !seen.has(o.platformId) && seen.add(o.platformId))
  );
}

/** El precio más bajo de alquiler; si no hay, el de compra. */
function cheapest(offers: Offer[]): { kind: 'rentFrom' | 'buyFrom'; offer: Offer } | null {
  for (const [m, kind] of [['rent', 'rentFrom'], ['buy', 'buyFrom']] as const) {
    const priced = offers.filter((o) => o.monetization === m && o.price);
    if (priced.length) {
      return { kind, offer: priced.reduce((a, b) => (b.price!.amount < a.price!.amount ? b : a)) };
    }
  }
  return null;
}

function initials(name: string): string {
  const parts = name.replace(/[^\p{L}\p{N} ]/gu, ' ').trim().split(/\s+/);
  return ((parts[0]?.[0] ?? '') + (parts[1]?.[0] ?? parts[0]?.[1] ?? '')).toUpperCase() || '·';
}

export class FabricWhereToStream extends HTMLElement {
  static get observedAttributes(): string[] {
    return ['uid', 'id-type', 'country', 'client-key', 'api-base', 'locale', 'layout', 'debug'];
  }

  private root: ShadowRoot;
  private body: HTMLElement;
  /** Ignora respuestas viejas si los atributos cambiaron mientras se esperaba. */
  private seq = 0;
  private scheduled = false;

  constructor() {
    super();
    this.root = this.attachShadow({ mode: 'open' });
    const s = sharedSheet();
    if (s) this.root.adoptedStyleSheets = [s];
    else {
      const style = document.createElement('style');
      style.textContent = STYLES;
      this.root.append(style);
    }
    this.body = h('section', { class: 'w', part: 'container', 'aria-live': 'polite' });
    this.root.append(this.body);
  }

  connectedCallback(): void {
    this.schedule();
  }

  disconnectedCallback(): void {
    this.seq++;
  }

  attributeChangedCallback(_name: string, oldV: string | null, newV: string | null): void {
    if (oldV !== newV && this.isConnected) this.schedule();
  }

  /** Junta varios cambios de atributos en un solo render. */
  private schedule(): void {
    if (this.scheduled) return;
    this.scheduled = true;
    queueMicrotask(() => {
      this.scheduled = false;
      void this.load();
    });
  }

  private get loc(): Locale {
    return toLocale(this.getAttribute('locale') || document.documentElement.lang || navigator.language);
  }

  private query(): Query | { missing: string } {
    const id = (this.getAttribute('uid') || '').trim();
    const country = (this.getAttribute('country') || '').trim().toUpperCase();
    const clientKey = (this.getAttribute('client-key') || '').trim();
    if (!id) return { missing: 'uid' };
    if (!/^[A-Z]{2}$/.test(country)) return { missing: 'country' };
    if (!clientKey) return { missing: 'client-key' };
    const rawType = (this.getAttribute('id-type') || 'uid').toLowerCase() as IdType;
    return {
      apiBase: this.getAttribute('api-base') || DEFAULT_API_BASE,
      id,
      idType: ID_TYPES.includes(rawType) ? rawType : 'uid',
      country,
      locale: this.loc,
      clientKey,
    };
  }

  private async load(): Promise<void> {
    const seq = ++this.seq;
    const l = this.loc;
    const q = this.query();
    if ('missing' in q) {
      console.warn(`[${TAG}] falta el atributo "${q.missing}"`);
      this.paint(l, null, [h('p', { class: 'msg' }, [t(l, 'config', { x: q.missing })])]);
      return;
    }

    this.renderLoading(l);
    const t0 = performance.now();
    try {
      const data = await fetchAvailability(q);
      if (seq !== this.seq) return;
      this.renderData(l, data);
      this.emit('fws:load', {
        id: q.id,
        country: q.country,
        offers: data.offers.length,
        groups: GROUPS.filter((g) => data.offers.some((o) => g.of.includes(o.monetization))).length,
        ms: Math.round(performance.now() - t0),
      });
    } catch (e) {
      if (seq !== this.seq) return;
      const kind = e instanceof ApiError ? e.kind : 'network';
      const status = e instanceof ApiError ? e.status : 0;
      this.body.removeAttribute('aria-busy');
      if (kind === 'auth') {
        console.warn(`[${TAG}] client-key inválida o dominio no autorizado para esta key`);
        this.renderAuth(l);
      } else {
        this.paint(l, null, [h('p', { class: 'msg' }, [t(l, 'error')])]);
      }
      this.emit('fws:error', { id: q.id, country: q.country, kind, status, code: kind });
    }
  }

  private emit(name: string, detail: Record<string, unknown>): void {
    this.dispatchEvent(new CustomEvent(name, { detail, bubbles: true, composed: true }));
  }

  private get layout(): 'full' | 'compact' | 'badge' {
    const v = this.getAttribute('layout');
    return v === 'compact' || v === 'badge' ? v : 'full';
  }

  private renderLoading(l: Locale): void {
    const lay = this.layout;
    const n = { full: 3, compact: COMPACT_MAX, badge: BADGE_MAX }[lay];
    const list = h('ul', { 'aria-hidden': 'true' });
    for (let i = 0; i < n; i++) list.append(h('li', { class: 'sk' }));
    this.body.setAttribute('aria-busy', 'true');
    const status = h('span', { class: 'vh', role: 'status' }, [t(l, 'loading')]);
    if (lay === 'badge') this.paint(l, null, [status, h('span', { class: 'bl' }, [t(l, 'on')]), h('span', { class: 'pl' }, [list])]);
    else this.paint(l, null, [status, list]);
  }

  private renderData(l: Locale, data: WhereToStreamResponse): void {
    this.body.removeAttribute('aria-busy');
    const lay = this.layout;
    if (!data.offers.length) {
      // En un badge (texto en línea) un aviso de "no está" no aporta: no se muestra nada.
      if (lay === 'badge') this.hide();
      else this.notice([icon(20, TV_ICON), h('b', {}, [t(l, 'empty', { c: countryName(l, data.country) })]), h('span', {}, [t(l, 'emptySub')])]);
      return;
    }

    const blocks: HTMLElement[] = [];
    if (lay === 'badge') {
      const unique = byPlatform(data.offers);
      const n = String(unique.length);
      blocks.push(
        h('span', { class: 'bl' }, [t(l, 'on')]),
        h('span', { class: 'pl' }, [
          this.list(l, unique.slice(0, BADGE_MAX)),
          h('span', { class: 'cnt' }, [t(l, unique.length === 1 ? 'option' : 'options', { n })]),
        ]),
      );
    } else if (lay === 'compact') {
      const unique = byPlatform(data.offers);
      const list = this.list(l, unique.slice(0, COMPACT_MAX));
      const extra = unique.length - COMPACT_MAX;
      if (extra > 0) {
        const more = t(l, 'more', { n: String(extra) });
        list.append(h('li', {}, [h('span', { class: 'mo', role: 'img', 'aria-label': more, title: more }, [`+${extra}`])]));
      }
      blocks.push(list);
      const c = cheapest(data.offers);
      if (c) blocks.push(h('p', { class: 'from' }, [t(l, c.kind, { p: formatPrice(l, c.offer.price!.amount, c.offer.price!.currency) })]));
    } else {
      for (const g of GROUPS) {
        const offers = data.offers.filter((o) => g.of.includes(o.monetization));
        if (!offers.length) continue;
        const id = `g-${g.key}`;
        blocks.push(
          h('div', { class: 'g', role: 'group', 'aria-labelledby': id, part: 'group' }, [
            h('h3', { id }, [t(l, g.key)]),
            this.list(l, offers),
          ]),
        );
      }
    }
    this.paint(l, data, blocks);
  }

  /**
   * Key inválida o dominio no permitido. Los lectores no ven nada; quien integra ve el aviso
   * en su máquina (localhost, *.test) o con el atributo `debug`.
   */
  private renderAuth(l: Locale): void {
    if (!this.hasAttribute('debug') && !DEV_HOST.test(location.hostname)) return this.hide();
    this.notice(
      [h('b', {}, [icon(15, SHIELD_ICON), t(l, 'authTitle')]), h('span', {}, [t(l, 'authBody', { h: location.host || location.origin })])],
      'nt er',
    );
  }

  private notice(children: Array<Node | string>, cls = 'nt'): void {
    this.body.hidden = false;
    this.body.replaceChildren(h('div', { class: cls, part: 'notice' }, children));
  }

  private hide(): void {
    this.body.replaceChildren();
    this.body.hidden = true;
  }

  private list(l: Locale, offers: Offer[]): HTMLElement {
    return h('ul', {}, offers.map((o) => h('li', {}, [this.offer(l, o)])));
  }

  private offer(l: Locale, o: Offer): HTMLElement {
    const price = o.price ? formatPrice(l, o.price.amount, o.price.currency) : o.monetization === 'ads' ? t(l, 'ads') : '';
    // La calidad no entra en el tile de 72px; va en el label y en el tooltip.
    const label = [`${t(l, 'on')} ${o.platformName}`, [price, o.quality].filter(Boolean).join(' · ')]
      .filter(Boolean)
      .join(', ');
    const attrs: Attrs = o.watchUrl
      ? {
          class: 'o',
          part: 'offer',
          href: o.watchUrl,
          target: '_blank',
          // `sponsored`: son links de afiliado (Google lo pide así).
          rel: 'noopener noreferrer sponsored',
          'aria-label': `${label} (${t(l, 'newTab')})`,
          title: label,
        }
      : { class: 'o', part: 'offer', title: label, 'aria-label': label };

    const el = h(o.watchUrl ? 'a' : 'div', attrs, [
      this.logo(o),
      h('span', { class: 'tx' }, [
        h('span', { class: 'nm' }, [o.platformName]),
        price ? h('span', { class: 'mt' }, [price]) : null,
      ]),
    ]);
    if (o.watchUrl) {
      const url = o.watchUrl;
      el.addEventListener('click', () =>
        this.emit('fws:click', {
          platformId: o.platformId,
          monetization: o.monetization,
          provider: o.platformId,
          group: groupOf(o).key,
          price: o.price,
          url,
        }),
      );
    }
    return el;
  }

  private logo(o: Offer): HTMLElement {
    const fallback = () => h('span', { class: 'lg in', 'aria-hidden': 'true' }, [initials(o.platformName)]);
    if (!o.logoUrl) return fallback();
    const img = h('img', {
      class: 'lg',
      src: o.logoUrl,
      alt: '',
      width: '44',
      height: '44',
      loading: 'lazy',
      decoding: 'async',
      referrerpolicy: 'no-referrer',
    });
    img.addEventListener('error', () => img.replaceWith(fallback()), { once: true });
    return img;
  }

  private paint(l: Locale, data: WhereToStreamResponse | null, content: HTMLElement[]): void {
    const sub = data?.title
      ? `${data.title.name}${data.title.year ? ` (${data.title.year})` : ''} · ${countryName(l, data.country)}`
      : null;
    const updated = data?.updatedAt ? ago(l, data.updatedAt) : null;
    const brand = h('a', { href: BRAND_URL, target: '_blank', rel: 'noopener noreferrer' }, ['Origin Insights']);
    this.body.hidden = false;
    this.body.replaceChildren(
      h('header', { class: 'hd', part: 'header' }, [
        h('h2', { part: 'title' }, [t(l, 'title')]),
        sub ? h('span', { class: 'sub' }, [sub]) : null,
      ]),
      ...content,
      h('footer', { class: 'ft', part: 'footer' }, [
        updated ? h('span', {}, [t(l, 'updated', { t: updated })]) : null,
        h('span', { class: 'by' }, [`${t(l, 'powered')} `, brand]),
      ]),
    );
  }
}

export function define(tag = TAG): void {
  if (typeof customElements !== 'undefined' && !customElements.get(tag)) {
    customElements.define(tag, FabricWhereToStream);
  }
}
