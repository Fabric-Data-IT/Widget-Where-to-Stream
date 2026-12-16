<!--
BORRADOR para la base de conocimiento pública. Antes de publicar:
- Reemplazar 2.0.0 y el hash de integrity por los del release publicado.
- Confirmar con Legal el link a los términos de la licencia comercial.
- Confirmar el canal de soporte para pedir keys.
Este comentario no se publica.
-->

# Where to Stream widget

Show your readers where a movie or series is available in their country — subscription,
free, rent or buy — with one script tag and one HTML element.

- **Lightweight:** about 6 KB gzipped, no dependencies.
- **Isolated:** renders in a Shadow DOM, so your CSS and the widget's never clash.
- **Localized:** English, Spanish and Portuguese, with prices in the local currency.
- **Three layouts:** a full list grouped by access model, a compact row of logos with the
  lowest rental price, or an inline badge.

## 1. Get a key

Each customer gets a **publishable key** (`pk_live_…`) tied to the websites where the widget
may run. To request one, send us:

- the exact origins where you will embed the widget, with scheme — for example
  `https://www.example.com` (a subdomain wildcard such as `https://*.example.com` is also
  possible);
- the countries you plan to show.

A publishable key is not a secret: it is visible in your page source. What protects it is
the list of allowed origins — the widget only loads on those websites. We also issue
`pk_test_…` keys for local development.

## 2. Add the widget

```html
<script
  src="https://dr0xik8q1x0m3.cloudfront.net/where-to-stream/2.0.0/where-to-stream.js"
  integrity="sha384-…"
  crossorigin="anonymous"
  defer></script>

<fabric-where-to-stream
  uid="tt1375666"
  id-type="imdb"
  country="US"
  client-key="pk_live_…">
</fabric-where-to-stream>
```

- **Pinned version + `integrity`** (recommended): the file never changes, and the browser
  refuses it if it does.
- **Major alias** (`/where-to-stream/2/where-to-stream.js`): receives fixes automatically,
  without `integrity`.
- You can place several widgets on the same page; they share the script and the requests.

## 3. Attributes

| Attribute | Required | Values | Default |
|-----------|----------|--------|---------|
| `uid` | yes | Title ID | — |
| `id-type` | no | `uid` (Origin ID) · `imdb` (`tt…`) · `tmdb` | `uid` |
| `country` | yes | ISO 3166-1 alpha-2 code, e.g. `US`, `BR` | — |
| `client-key` | yes | Your publishable key | — |
| `locale` | no | `en` · `es` · `pt` | page `lang`, then browser, then `en` |
| `theme` | no | `dark` · `light` | `dark` |
| `layout` | no | `full` · `compact` · `badge` | `full` |
| `debug` | no | present or absent | absent. Shows key and domain errors on the page; without it they only show on `localhost` and `*.test`. Remove it before going live. |

Changing an attribute at runtime updates the widget.

### Layouts

- **`full`** — offers grouped by access model (Stream, Free, Rent, Buy), with price and
  quality.
- **`compact`** — a single row of platform logos.
- **`badge`** — an inline pill: "Watch on" plus up to three platform logos and a "+N" count.
  Good for title lists and cards.

## 4. Styling

The widget uses CSS variables you can override from your page:

```css
fabric-where-to-stream {
  --nx-color-surface: #101418;
  --nx-radius-card: 4px;
  --nx-font-family: Georgia, serif;
  max-width: 420px;
}
```

For finer control, use `::part()`: `container`, `header`, `title`, `group`, `offer`,
`footer`. The widget does not load web fonts: it uses your page's font if it has one.

## 5. Events

Events bubble out of the widget, so you can listen on `document`:

| Event | `detail` |
|-------|----------|
| `fws:load` | `{ id, country, offers, groups, ms }` — offers shown, groups with offers, request time |
| `fws:click` | `{ platformId, monetization, provider, group, price, url }` — `price` is `{ amount, currency }` or `null` |
| `fws:error` | `{ id, country, kind, status, code }` — `kind`/`code`: `auth` · `rate` · `network` · `server` · `invalid`; `status` is the HTTP status, 0 without a response |

```js
document.addEventListener('fws:click', (e) => {
  analytics.track('where_to_stream_click', e.detail);
});
```

## 6. Click attribution

Every "watch" link goes through our click tracker before reaching the platform. Your key
carries your partner tag, so each click is attributed to you without extra setup. Links open
in a new tab and are marked `rel="sponsored"`.

## 7. Security and privacy

- The widget never sets cookies and never sends your site's cookies.
- Data from our API is inserted as text only, never as HTML; only `https:` links are
  accepted.
- If your site uses a Content Security Policy, allow:
  - `script-src https://dr0xik8q1x0m3.cloudfront.net`
  - `connect-src https://dr0xik8q1x0m3.cloudfront.net`
  - `img-src` for platform logos.
- Clicks are counted per customer, country and platform only: the click tracker does not
  store IP addresses, user agents or referrers, and opens the platform with
  `Referrer-Policy: no-referrer`.

## 8. Troubleshooting

| What you see | Likely cause |
|--------------|--------------|
| "Widget not configured: missing …" | A required attribute is missing or empty. |
| Nothing on the live site, "Key not valid for this domain" on `localhost` or with `debug`, and a console warning | The key is wrong or revoked, or the page's origin is not in the key's allowed list. Check the exact scheme and subdomain (`https://www.` vs `https://`). |
| "Streaming options are unavailable right now." | The API could not be reached or failed. It clears on its own. |
| "Not streaming in … yet" | The title has no offers in that country, or the ID is unknown. Check `id-type`. In `badge` nothing is shown. |
| The widget never appears | The script was blocked: check your CSP and the `integrity` hash. |

## 9. Browser support

Current versions of Chrome, Edge, Firefox and Safari (desktop and mobile).

## License

The widget is licensed under your commercial agreement with Fabric Data.
