export type Locale = 'en' | 'es' | 'pt';

export const LOCALES: readonly Locale[] = ['en', 'es', 'pt'];

/** `{c}` = país; `{x}` = atributo faltante; `{n}` = cantidad; `{p}` = precio; `{t}` = hace cuánto; `{h}` = host. */
const STRINGS = {
  en: {
    title: 'Where to watch',
    subscription: 'Subscription',
    free: 'Free',
    rent: 'Rent',
    buy: 'Buy',
    ads: 'with ads',
    empty: 'Not streaming in {c} yet',
    emptySub: 'We’ll show it here when it lands.',
    error: 'Streaming options are unavailable right now.',
    config: 'Widget not configured: missing “{x}”.',
    newTab: 'opens in a new tab',
    on: 'Watch it on',
    powered: 'Powered by',
    loading: 'Loading streaming options',
    more: '{n} more',
    option: '{n} option',
    options: '{n} options',
    rentFrom: 'Rent from {p}',
    buyFrom: 'Buy from {p}',
    updated: 'Prices updated {t}',
    authTitle: 'Key not valid for this domain',
    authBody: 'Add {h} to this key’s allowed domains. Readers see nothing; only you see this.',
  },
  es: {
    title: 'Dónde ver',
    subscription: 'Suscripción',
    free: 'Gratis',
    rent: 'Alquiler',
    buy: 'Compra',
    ads: 'con anuncios',
    empty: 'Todavía no está en {c}',
    emptySub: 'Cuando llegue, va a aparecer acá.',
    error: 'No pudimos cargar dónde verlo.',
    config: 'Widget sin configurar: falta “{x}”.',
    newTab: 'se abre en una pestaña nueva',
    on: 'Ver en',
    powered: 'Con datos de',
    loading: 'Cargando dónde ver',
    more: '{n} más',
    option: '{n} opción',
    options: '{n} opciones',
    rentFrom: 'Alquiler desde {p}',
    buyFrom: 'Compra desde {p}',
    updated: 'Precios actualizados {t}',
    authTitle: 'La key no es válida para este dominio',
    authBody: 'Agrega {h} a los dominios permitidos de esta key. Los lectores no ven nada; este aviso lo ves solo tú.',
  },
  pt: {
    title: 'Onde assistir',
    subscription: 'Assinatura',
    free: 'Grátis',
    rent: 'Aluguel',
    buy: 'Compra',
    ads: 'com anúncios',
    empty: 'Ainda não está em {c}',
    emptySub: 'Quando chegar, vai aparecer aqui.',
    error: 'Não foi possível carregar onde assistir.',
    config: 'Widget não configurado: falta “{x}”.',
    newTab: 'abre em uma nova aba',
    on: 'Assistir em',
    powered: 'Dados de',
    loading: 'Carregando onde assistir',
    more: 'mais {n}',
    option: '{n} opção',
    options: '{n} opções',
    rentFrom: 'Aluguel a partir de {p}',
    buyFrom: 'Compra a partir de {p}',
    updated: 'Preços atualizados {t}',
    authTitle: 'Chave inválida para este domínio',
    authBody: 'Adicione {h} aos domínios permitidos desta chave. Os leitores não veem nada; só você vê este aviso.',
  },
} as const;

export type Key = keyof (typeof STRINGS)['en'];

export function locale(value: string | null): Locale {
  const l = (value || '').slice(0, 2).toLowerCase();
  return (LOCALES as readonly string[]).includes(l) ? (l as Locale) : 'en';
}

export function t(l: Locale, key: Key, vars: Record<string, string> = {}): string {
  return STRINGS[l][key].replace(/\{(\w)\}/g, (_, k: string) => vars[k] ?? '');
}

/** `US` → `United States` en el idioma del widget. Si no resuelve, el código. */
export function countryName(l: Locale, iso2: string): string {
  try {
    return new Intl.DisplayNames([l], { type: 'region' }).of(iso2) ?? iso2;
  } catch {
    return iso2;
  }
}

export function formatPrice(l: Locale, amount: number, currency: string): string {
  try {
    return new Intl.NumberFormat(l, { style: 'currency', currency }).format(amount);
  } catch {
    return `${amount} ${currency}`;
  }
}

/** `2026-12-16T10:00Z` → «2 h ago» / «hace 2 h». `null` si la fecha no sirve o el navegador no sabe. */
export function ago(l: Locale, iso: string, now = Date.now()): string | null {
  const min = Math.round((now - Date.parse(iso)) / 60000);
  if (!(min >= 0)) return null;
  try {
    const rtf = new Intl.RelativeTimeFormat(l, { numeric: 'auto', style: 'narrow' });
    if (min < 60) return rtf.format(-min, 'minute');
    const hr = Math.round(min / 60);
    return hr < 24 ? rtf.format(-hr, 'hour') : rtf.format(-Math.round(hr / 24), 'day');
  } catch {
    return null;
  }
}
