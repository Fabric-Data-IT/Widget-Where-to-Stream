# Where to Stream · widget de Origin Nexus (v2)

Web component embebible que muestra **dónde ver** una película o serie en un país:
suscripción, gratis/AVOD, alquiler y compra. Shadow DOM, sin dependencias, **~6 KB gzip**.

```html
<script src="https://dr0xik8q1x0m3.cloudfront.net/where-to-stream/2/where-to-stream.js" defer></script>
<fabric-where-to-stream uid="oi-1234" country="US" client-key="pk_live_…"></fabric-where-to-stream>
```

> **Estado: beta.** El endpoint de datos (`GET /v1/where-to-stream`) está en producción desde
> el 06-10-2026 (repo `API-Insights-Integrations`, `docs/WHERE-TO-STREAM.md`). Para el MVP, API
> y bundle salen por **una distribución de CloudFront con su URL por defecto**
> (`dr0xik8q1x0m3.cloudfront.net`, stack `terraform/widget-cdn` de ese repo, aplicado el
> 16-12-2026); el dominio propio (`widgets.origin.fabricdata.com`) se suma después sin romper
> snippets. La demo sigue corriendo contra un **mock**.

| Doc | Qué tiene |
|-----|-----------|
| [Página para desarrolladores](https://fabric-data-it.github.io/Widget-Where-to-Stream/demo/) | Snippet, atributos, eventos, estados y alta de keys. Fuente en [`demo/`](demo/) (`npm run demo`) |

## Desarrollo

```bash
npm ci
npm run lint && npm run typecheck && npm test && npm run build && npm run size
npm run demo          # http://localhost:4173/demo/
npm run tokens:sync   # regenera src/tokens.generated.ts desde @fabric-data-it/nexus-tokens
```

```
src/element.ts          el custom element (render sin innerHTML)
src/api.ts              fetch + caché compartida + validación de la respuesta
src/styles.ts           CSS del shadow root (sobre tokens --nx-*)
src/tokens.generated.ts GENERADO desde @fabric-data-it/nexus-tokens
demo/                   página para desarrolladores + mock de la API (no entra en el bundle)
```

**Tokens:** el look sale de `@fabric-data-it/nexus-tokens` (fuente de verdad: Live Streaming).
Mientras el paquete no esté publicado en GitHub Packages, `tokens:sync` lo lee de una copia
local (`NEXUS_TOKENS_DIR`); el resultado se commitea, así que CI no depende del paquete.

## GitHub Pages

`.github/workflows/pages.yml` publica la demo v2 (con el mock de la API) en cada push a `main`:
<https://fabric-data-it.github.io/Widget-Where-to-Stream/>. Reemplaza a la demo v1 (Vue, marca
BB Media), que dependía del proxy `middle.bb-media.com`, apagado el 16-12-2026.

## Licencia

Propietaria — ver [`LICENSE`](LICENSE). Reemplaza la MIT
de "BB Media IT".
