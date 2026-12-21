// Página para desarrolladores. El widget no depende de nada de esto.
import { MOCK_BASE, MOCK_KEY, MOCK_KEY_BLOCKED, MOCK_TITLES } from './mock-api.js';

const CDN = 'https://dr0xik8q1x0m3.cloudfront.net/where-to-stream';
const $ = (id) => document.getElementById(id);

// 1) Mock instalado (import de arriba) → 2) configurar los widgets → 3) cargar el bundle.
for (const el of document.querySelectorAll('fabric-where-to-stream[data-demo]')) {
  el.setAttribute('api-base', MOCK_BASE);
  el.setAttribute('client-key', el.hasAttribute('data-blocked') ? MOCK_KEY_BLOCKED : MOCK_KEY);
}

const form = $('controls');
const live = $('live');
const label = (t) => `${t.name} (${t.year})`;
for (const t of MOCK_TITLES) $('titles').append(new Option(label(t)));
const titleInput = $('f-title');
let title = MOCK_TITLES[1];
titleInput.value = label(title);

let major = '2';
let tab = 'html';

function attrs() {
  const f = new FormData(form);
  const idType = f.get('idType');
  return {
    uid: idType === 'uid' ? title.uid : title[idType],
    'id-type': idType,
    country: f.get('country'),
    locale: f.get('locale'),
    theme: f.get('theme'),
    layout: f.get('layout'),
  };
}

// El snippet omite lo que está en su valor por defecto.
function snippetAttrs(a) {
  const shown = { ...a, 'client-key': 'pk_live_YOUR_KEY' };
  for (const [k, v] of [['id-type', 'uid'], ['locale', 'en'], ['theme', 'dark'], ['layout', 'full']]) {
    if (shown[k] === v) delete shown[k];
  }
  return Object.entries(shown);
}

function snippet(a) {
  const src = `${CDN}/${major}/where-to-stream.js`;
  const list = snippetAttrs(a);
  const el = (pad) => list.map(([k, v]) => `${pad}${k}="${v}"`).join('\n');
  if (tab === 'react') {
    return (
      `// Load the script once, e.g. in your root layout:\n` +
      `// <script src="${src}" defer></script>\n\n` +
      `export function WhereToStream() {\n  return (\n    <fabric-where-to-stream\n${el('      ')}\n    />\n  );\n}`
    );
  }
  const tag = `<fabric-where-to-stream\n${el('  ')}>\n</fabric-where-to-stream>`;
  if (tab === 'wp') {
    return (
      `<?php // functions.php\nadd_action('wp_enqueue_scripts', function () {\n` +
      `  wp_enqueue_script('where-to-stream', '${src}', [], null, ['strategy' => 'defer']);\n});\n\n` +
      `<!-- Custom HTML block in the post -->\n${tag}`
    );
  }
  return `<script src="${src}" defer></script>\n\n${tag}`;
}

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
// Resaltado mínimo: etiquetas, atributos y cadenas, en una sola pasada.
const highlight = (s) =>
  esc(s).replace(/(&lt;\/?[\w?-]+|\/?&gt;)|([\w-]+)(?==)|("[^"]*"|'[^']*')|(\/\/.*)/g, (m, tg, at, str) =>
    `<span class="${tg ? 't' : at ? 'a' : str ? 's' : 'c'}">${m}</span>`,
  );

function renderCode() {
  const text = snippet(attrs());
  $('code').innerHTML = text
    .split('\n')
    .map((l) => `<span class="l">${highlight(l)}</span>`)
    .join('\n');
  return text;
}

function update() {
  const a = attrs();
  live.setAttribute('api-base', MOCK_BASE);
  live.setAttribute('client-key', MOCK_KEY);
  for (const [k, v] of Object.entries(a)) live.setAttribute(k, v);
  $('post').dataset.theme = a.theme;
  $('post-h').textContent = `${title.name} is the rare ${title.type} that earns its hype`;
  $('f-idtype').textContent = a['id-type'];
  $('f-id').textContent = a.uid;
  setStatus('loading', '');
  renderCode();
}

titleInput.addEventListener('change', () => {
  const v = titleInput.value.trim().toLowerCase();
  const hit = MOCK_TITLES.find((t) => label(t).toLowerCase() === v) ||
    MOCK_TITLES.find((t) => t.name.toLowerCase().includes(v));
  if (hit) title = hit;
  titleInput.value = label(title);
  update();
});
form.addEventListener('change', (e) => e.target !== titleInput && update());
form.addEventListener('submit', (e) => e.preventDefault());

// Vista previa: ancho del artículo.
for (const b of document.querySelectorAll('.vp button')) {
  b.addEventListener('click', () => {
    for (const o of document.querySelectorAll('.vp button')) o.setAttribute('aria-pressed', String(o === b));
    $('post').style.maxWidth = b.dataset.w ? `${b.dataset.w}px` : '';
  });
}

// Pestañas del código.
for (const b of document.querySelectorAll('[role="tab"]')) {
  b.addEventListener('click', () => {
    tab = b.dataset.tab;
    for (const o of document.querySelectorAll('[role="tab"]')) o.setAttribute('aria-selected', String(o === b));
    renderCode();
  });
}

$('copy').addEventListener('click', async () => {
  const txt = $('copy').querySelector('span');
  try {
    await navigator.clipboard.writeText(snippet(attrs()));
    txt.textContent = 'Copied';
  } catch {
    txt.textContent = 'Select & copy';
  }
  setTimeout(() => (txt.textContent = 'Copy'), 1600);
});

function setStatus(text, kind) {
  const s = $('status');
  s.textContent = text;
  s.className = `status ${kind}`;
}

// Panel de eventos.
const money = (p) => (p ? new Intl.NumberFormat('en', { style: 'currency', currency: p.currency }).format(p.amount) : '');
const SUMMARY = {
  'fws:load': (d) => `${d.offers} offers · ${d.groups} groups · ${d.ms} ms`,
  'fws:click': (d) => [`provider=${d.provider}`, `group=${d.group}`, money(d.price)].filter(Boolean).join(' · '),
  'fws:error': (d) => `country=${d.country} · ${d.status} ${d.code}`,
};

function logEvent(e) {
  const li = document.createElement('li');
  const time = new Date().toTimeString().slice(0, 8) + '.' + String(Date.now() % 1000).padStart(3, '0');
  const name = e.type.slice(4);
  li.innerHTML = `<time></time><span class="ev ${name}"></span><span class="d"></span>`;
  li.children[0].textContent = time;
  li.children[1].textContent = e.type;
  li.children[2].textContent = SUMMARY[e.type](e.detail);
  li.title = JSON.stringify(e.detail);
  $('events').prepend(li);
  while ($('events').children.length > 12) $('events').lastChild.remove();
  $('events-empty').hidden = true;
}

for (const type of Object.keys(SUMMARY)) live.addEventListener(type, logEvent);
live.addEventListener('fws:load', (e) => setStatus(`200 · ${e.detail.offers} offers`, 'ok'));
live.addEventListener('fws:error', (e) => setStatus(`${e.detail.status || 'network'} · ${e.detail.code}`, 'bad'));
// En la demo los enlaces son de ejemplo: se registra el clic y no se navega.
live.addEventListener('click', (e) => e.preventDefault());

$('clear').addEventListener('click', () => {
  $('events').replaceChildren();
  $('events-empty').hidden = false;
});

// Panel «Last request»: solo las peticiones del widget de la vista previa.
window.addEventListener('mock:request', ({ detail: r }) => {
  const q = r.url.searchParams;
  if (q.get('key') !== MOCK_KEY || q.get('id') !== live.getAttribute('uid') || q.get('country') !== live.getAttribute('country')) return;
  const shown = new URLSearchParams(q);
  shown.delete('key');
  $('req-path').textContent = `${r.url.pathname}?${shown}`;
  $('req-meta').textContent = `${r.ms} ms · ${(r.bytes / 1024).toFixed(1)} KB`;
  const counts = {};
  for (const o of r.body.offers || []) counts[o.monetization] = (counts[o.monetization] || 0) + 1;
  const rows = [
    ['status', String(r.status)],
    ['origin', `${location.host} ✓ allowed`],
    ['cache', 'public · max-age 3600'],
    ['offers', Object.entries(counts).map(([k, n]) => `${k} ${n}`).join(' · ') || 'none'],
  ];
  $('req-kv').replaceChildren(
    ...rows.flatMap(([k, v]) => {
      const dt = document.createElement('dt');
      const dd = document.createElement('dd');
      dt.textContent = k;
      dd.textContent = v;
      return [dt, dd];
    }),
  );
});

update();

const s = document.createElement('script');
s.src = '../dist/where-to-stream.js';
s.addEventListener('load', () => {
  const v = window.FabricWhereToStream?.VERSION;
  if (v) {
    $('version').textContent = `v${v}`;
    $('foot-version').textContent = `where-to-stream ${v}`;
    major = v.split('.')[0];
    renderCode();
  }
});
document.head.append(s);

// Get a key (OG-1109): pk_test al instante, la pk_live queda pendiente de aprobación.
const SIGNUP_URL = 'https://dr0xik8q1x0m3.cloudfront.net/v1/widget-keys';
const SIGNUP_ERRORS = {
  invalid_email: 'Check the email address.',
  missing_email: 'Check the email address.',
  invalid_company: 'Add your company name.',
  missing_company: 'Add your company name.',
  invalid_name: 'Check your name.',
  invalid_origins: 'Use up to 10 domains like https://www.example.com or https://*.example.com.',
};

async function sha256Hex(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

$('keyform').addEventListener('submit', async (e) => {
  e.preventDefault();
  const f = new FormData(e.target);
  const err = $('key-err');
  const btn = $('key-submit');
  const body = JSON.stringify({
    email: f.get('email'),
    company: f.get('company'),
    name: f.get('name'),
    origins: String(f.get('origins')).split(/\s+/).filter(Boolean),
    website: f.get('website'),
  });
  err.hidden = true;
  btn.disabled = true;
  try {
    // La URL de alta pasa por CloudFront con OAC: el POST tiene que traer el hash del body.
    const r = await fetch(SIGNUP_URL, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-amz-content-sha256': await sha256Hex(body) },
      body,
    });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(SIGNUP_ERRORS[data.error] || (r.status === 403 ? 'Too many requests. Try again in a few minutes.' : 'Something went wrong. Try again later.'));
    $('key-test').textContent = data.testKey;
    $('key-req').textContent = data.requestId;
    $('key-ports').textContent = [...new Set(data.testOrigins.map((o) => o.split(':').pop()))].join(', ');
    $('key-rate').textContent = data.testRateLimit;
    $('key-limits').textContent =
      (data.testDailyLimit ? ` and ${data.testDailyLimit.toLocaleString('en-US')} per day` : '') +
      (data.testExpiresAt ? `. Valid until ${new Date(data.testExpiresAt).toLocaleDateString('en-US', { dateStyle: 'medium' })}` : '');
    $('key-snippet').textContent =
      `<script src="${CDN}/${major}/where-to-stream.js" defer></script>\n\n` +
      `<fabric-where-to-stream\n  uid="tt1375666"\n  id-type="imdb"\n  country="US"\n  client-key="${data.testKey}">\n</fabric-where-to-stream>`;
    $('keyres').hidden = false;
    $('keyres').scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  } catch (x) {
    err.textContent = x instanceof TypeError ? 'Could not reach the key service. Try again later.' : x.message;
    err.hidden = false;
  } finally {
    btn.disabled = false;
  }
});

$('key-copy').addEventListener('click', async () => {
  const b = $('key-copy');
  try {
    await navigator.clipboard.writeText($('key-test').textContent);
    b.textContent = 'Copied';
  } catch {
    b.textContent = 'Select & copy';
  }
  setTimeout(() => (b.textContent = 'Copy'), 1600);
});
