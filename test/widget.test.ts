import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { buildUrl, clearCache, parse, safeUrl } from '../src/api';
import '../src/index';

const API = 'https://api.test';

function offer(over: Record<string, unknown> = {}) {
  return {
    platformId: 'netflix',
    platformName: 'Netflix',
    logoUrl: 'https://img.test/netflix.png',
    monetization: 'subscription',
    price: null,
    quality: 'HD',
    watchUrl: 'https://click.origin.fabricdata.com/r/abc',
    ...over,
  };
}

const price = (amount: number) => ({ amount, currency: 'MXN' });

function respond(body: unknown, status = 200) {
  return vi.fn(async () => new Response(JSON.stringify(body), { status }));
}

async function mount(attrs: Record<string, string>) {
  const el = document.createElement('fabric-where-to-stream');
  for (const [k, v] of Object.entries({ 'api-base': API, 'client-key': 'pk_test', ...attrs })) {
    el.setAttribute(k, v);
  }
  document.body.append(el);
  await settle();
  return el;
}

async function settle() {
  for (let i = 0; i < 5; i++) await new Promise((r) => setTimeout(r, 0));
}

const shadow = (el: Element) => el.shadowRoot!;

beforeEach(() => {
  clearCache();
  document.body.replaceChildren();
});
afterEach(() => vi.unstubAllGlobals());

describe('<fabric-where-to-stream>', () => {
  it('pinta las ofertas agrupadas por modelo, en orden', async () => {
    vi.stubGlobal(
      'fetch',
      respond({
        country: 'US',
        title: { name: 'Inception', year: 2010, type: 'movie' },
        updatedAt: new Date(Date.now() - 2 * 3600e3).toISOString(),
        offers: [
          offer({ platformId: 'apple', platformName: 'Apple TV', monetization: 'rent', price: { amount: 3.99, currency: 'USD' } }),
          offer(),
          offer({ platformId: 'pluto', platformName: 'Pluto TV', monetization: 'ads', logoUrl: null }),
        ],
      }),
    );
    const el = await mount({ uid: 'oi-123', country: 'us', locale: 'en' });
    const s = shadow(el);
    expect([...s.querySelectorAll('h3')].map((x) => x.textContent)).toEqual(['Subscription', 'Free', 'Rent']);
    expect(s.querySelector('h2')!.textContent).toBe('Where to watch');
    expect(s.querySelector('.sub')!.textContent).toBe('Inception (2010) · United States');
    expect(s.querySelector('a.o')!.getAttribute('rel')).toBe('noopener noreferrer sponsored');
    expect(s.textContent).toContain('$3.99');
    // Sin logo → iniciales.
    expect(s.querySelector('.in')!.textContent).toBe('PT');
    expect(s.querySelector('.by')!.textContent).toBe('Powered by Origin Insights');
    expect(s.querySelector('.ft')!.textContent).toMatch(/Prices updated 2\s?h/);
    expect(s.textContent).not.toMatch(/bb ?media/i);
  });

  it('manda id, país, locale y key en la query, sin credenciales', async () => {
    const f = respond({ offers: [] });
    vi.stubGlobal('fetch', f);
    await mount({ uid: 'tt1375666', 'id-type': 'imdb', country: 'AR', locale: 'es' });
    const [url, init] = f.mock.calls[0] as unknown as [string, RequestInit];
    const u = new URL(url);
    expect(u.origin + u.pathname).toBe(`${API}/v1/where-to-stream`);
    expect(Object.fromEntries(u.searchParams)).toEqual({
      id: 'tt1375666',
      idType: 'imdb',
      country: 'AR',
      locale: 'es',
      key: 'pk_test',
    });
    expect(init.credentials).toBe('omit');
  });

  it('escapa los datos: un nombre con HTML queda como texto', async () => {
    vi.stubGlobal(
      'fetch',
      respond({ offers: [offer({ platformName: '<img src=x onerror=alert(1)>Evil' })] }),
    );
    const el = await mount({ uid: 'x', country: 'US' });
    const s = shadow(el);
    expect(s.querySelectorAll('img[onerror]').length).toBe(0);
    expect(s.querySelector('.nm')!.textContent).toBe('<img src=x onerror=alert(1)>Evil');
  });

  it('descarta URLs que no son https (javascript:, data:)', async () => {
    vi.stubGlobal(
      'fetch',
      respond({
        offers: [
          offer({ watchUrl: 'javascript:alert(1)', logoUrl: 'data:image/svg+xml,<svg/>' }),
        ],
      }),
    );
    const el = await mount({ uid: 'x', country: 'US' });
    const s = shadow(el);
    expect(s.querySelector('a.o')).toBeNull();
    expect(s.querySelector('div.o')).not.toBeNull();
    expect(s.querySelector('img.lg')).toBeNull();
  });

  it('estado vacío con el país en el idioma del widget', async () => {
    vi.stubGlobal('fetch', respond({ country: 'AR', offers: [] }));
    const el = await mount({ uid: 'x', country: 'AR', locale: 'es' });
    expect(shadow(el).querySelector('.nt b')!.textContent).toBe('Todavía no está en Argentina');
  });

  it('404 se muestra como vacío, no como error', async () => {
    vi.stubGlobal('fetch', respond({ error: 'not found' }, 404));
    const el = await mount({ uid: 'x', country: 'US' });
    expect(shadow(el).querySelector('.nt b')!.textContent).toBe('Not streaming in United States yet');
  });

  it('403 en un sitio real: el lector no ve nada, sale fws:error con status', async () => {
    vi.stubGlobal('fetch', respond({}, 403));
    vi.stubGlobal('location', new URL('https://news.example.com/review'));
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const events: CustomEvent[] = [];
    document.addEventListener('fws:error', (e) => events.push(e as CustomEvent), { once: true });
    const el = await mount({ uid: 'x', country: 'US' });
    expect(shadow(el).querySelector('.w')!.hasAttribute('hidden')).toBe(true);
    expect(events[0]?.detail).toMatchObject({ kind: 'auth', status: 403, code: 'auth' });
    warn.mockRestore();
  });

  it('403 con `debug`: quien integra ve el aviso con su host', async () => {
    vi.stubGlobal('fetch', respond({}, 403));
    vi.stubGlobal('location', new URL('https://news.example.com/review'));
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const el = await mount({ uid: 'x', country: 'US', debug: '' });
    const s = shadow(el);
    expect(s.querySelector('.er b')!.textContent).toBe('Key not valid for this domain');
    expect(s.querySelector('.er span')!.textContent).toContain('news.example.com');
    warn.mockRestore();
  });

  it('sin atributos obligatorios no llama a la API', async () => {
    const f = respond({ offers: [] });
    vi.stubGlobal('fetch', f);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const el = await mount({ country: 'US' });
    expect(f).not.toHaveBeenCalled();
    expect(shadow(el).querySelector('.msg')!.textContent).toContain('uid');
    warn.mockRestore();
  });

  it('varias instancias con los mismos parámetros comparten un fetch', async () => {
    const f = respond({ offers: [offer()] });
    vi.stubGlobal('fetch', f);
    await Promise.all([mount({ uid: 'same', country: 'US' }), mount({ uid: 'same', country: 'US' })]);
    expect(f).toHaveBeenCalledTimes(1);
    expect(document.querySelectorAll('fabric-where-to-stream').length).toBe(2);
  });

  it('cambiar un atributo vuelve a pedir', async () => {
    const f = respond({ offers: [offer()] });
    vi.stubGlobal('fetch', f);
    const el = await mount({ uid: 'a', country: 'US' });
    el.setAttribute('country', 'GB');
    await settle();
    expect(f).toHaveBeenCalledTimes(2);
  });

  it('layout compact: sin grupos, 4 logos + "+N" y el alquiler más barato', async () => {
    vi.stubGlobal(
      'fetch',
      respond({
        offers: [
          offer(),
          offer({ platformId: 'max', platformName: 'Max' }),
          offer({ platformId: 'apple', platformName: 'Apple TV', monetization: 'rent', price: price(99) }),
          offer({ platformId: 'prime', platformName: 'Prime Video', monetization: 'rent', price: price(79) }),
          offer({ platformId: 'prime', platformName: 'Prime Video', monetization: 'buy', price: price(49) }),
          offer({ platformId: 'mubi', platformName: 'MUBI', monetization: 'rent', price: price(89) }),
          offer({ platformId: 'claro', platformName: 'Claro', monetization: 'buy', price: price(199) }),
        ],
      }),
    );
    const el = await mount({ uid: 'x', country: 'MX', layout: 'compact', locale: 'es' });
    const s = shadow(el);
    expect(s.querySelectorAll('h3').length).toBe(0);
    expect(s.querySelectorAll('.o').length).toBe(4);
    expect(s.querySelector('.mo')!.textContent).toBe('+2');
    expect(s.querySelector('.from')!.textContent).toMatch(/^Alquiler desde .*79/);
  });

  it('layout badge: un logo por plataforma, suscripción primero, máximo 3 y el total', async () => {
    vi.stubGlobal(
      'fetch',
      respond({
        offers: [
          offer({ platformId: 'apple', platformName: 'Apple TV', monetization: 'buy' }),
          offer({ platformId: 'apple', platformName: 'Apple TV', monetization: 'rent' }),
          offer({ platformId: 'pluto', platformName: 'Pluto TV', monetization: 'ads' }),
          offer({ platformId: 'mubi', platformName: 'MUBI', monetization: 'rent' }),
          offer({ platformId: 'prime', platformName: 'Prime Video', monetization: 'buy' }),
          offer(),
        ],
      }),
    );
    const el = await mount({ uid: 'x', country: 'US', locale: 'es', layout: 'badge' });
    const s = shadow(el);
    expect([...s.querySelectorAll('a.o')].map((a) => a.getAttribute('title'))).toEqual([
      'Ver en Netflix, HD',
      'Ver en Pluto TV, con anuncios · HD',
      'Ver en Apple TV, HD',
    ]);
    expect(s.querySelector('.bl')!.textContent).toBe('Ver en');
    expect(s.querySelector('.cnt')!.textContent).toBe('5 opciones');
  });

  it('layout badge con una plataforma: singular; sin ofertas: no muestra nada', async () => {
    vi.stubGlobal('fetch', respond({ offers: [offer()] }));
    const el = await mount({ uid: 'x', country: 'US', layout: 'badge' });
    expect(shadow(el).querySelector('.cnt')!.textContent).toBe('1 option');
    vi.stubGlobal('fetch', respond({ offers: [] }));
    const empty = await mount({ uid: 'y', country: 'US', layout: 'badge' });
    expect(shadow(empty).querySelector('.w')!.hasAttribute('hidden')).toBe(true);
  });

  it('eventos: fws:load con grupos y ms; fws:click con plataforma, grupo, precio y url', async () => {
    const rent = offer({ platformId: 'apple', monetization: 'rent', price: { amount: 5.99, currency: 'USD' } });
    vi.stubGlobal('fetch', respond({ offers: [offer(), rent] }));
    const got: Record<string, unknown>[] = [];
    const on = (e: Event) => got.push((e as CustomEvent).detail);
    document.addEventListener('fws:load', on);
    document.addEventListener('fws:click', on);
    const el = await mount({ uid: 'x', country: 'US' });
    (shadow(el).querySelectorAll('a.o')[1] as HTMLElement).dispatchEvent(new MouseEvent('click', { bubbles: true }));
    document.removeEventListener('fws:load', on);
    document.removeEventListener('fws:click', on);
    expect(got[0]).toMatchObject({ offers: 2, groups: 2 });
    expect(typeof got[0]!.ms).toBe('number');
    expect(got[1]).toMatchObject({
      provider: 'apple',
      group: 'rent',
      price: { amount: 5.99, currency: 'USD' },
      url: 'https://click.origin.fabricdata.com/r/abc',
    });
  });
});

describe('api', () => {
  const q = { apiBase: API, id: 'x', idType: 'uid' as const, country: 'US', locale: 'en', clientKey: 'k' };

  it('safeUrl solo deja https (y http en localhost)', () => {
    expect(safeUrl('https://a.test/x')).toBe('https://a.test/x');
    expect(safeUrl('http://localhost:5173/a')).toBe('http://localhost:5173/a');
    expect(safeUrl('http://a.test/x')).toBeNull();
    expect(safeUrl('javascript:alert(1)')).toBeNull();
    expect(safeUrl('  ')).toBeNull();
  });

  it('parse descarta ofertas malformadas y deduplica', () => {
    const r = parse(
      {
        offers: [
          offer(),
          offer(),
          { platformId: 'x' },
          offer({ monetization: 'lease' }),
          'nope',
          offer({ platformId: 'netflix', monetization: 'buy' }),
        ],
      },
      q,
    );
    expect(r.offers.map((o) => `${o.platformId}|${o.monetization}`)).toEqual([
      'netflix|subscription',
      'netflix|buy',
    ]);
  });

  it('parse rechaza un cuerpo sin offers', () => {
    expect(() => parse({ foo: 1 }, q)).toThrow();
  });

  it('buildUrl codifica los parámetros', () => {
    const u = buildUrl({ ...q, id: 'a b&c=d' });
    expect(new URL(u).searchParams.get('id')).toBe('a b&c=d');
  });
});
