# Changelog

Formato [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/), versionado SemVer.

## [Sin publicar]

### Quitado

- Documentación interna del repo (contrato de la API, guía de integración y borrador de la guía pública): la referencia pública es la página para desarrolladores.

### Agregado

- Página para desarrolladores: sección «Get a key». Entrega al instante una key de prueba que funciona desde localhost y deja pedida la key de producción para los dominios indicados, que se aprueba a mano.

### Cambiado

- La demo de Pages pasa a ser la página para desarrolladores (diseño de Pencil, marca Origin Insights): playground con tipo de ID, vista previa en un artículo de ejemplo con tamaños de pantalla, código para HTML, React y WordPress, registro de eventos en vivo, última petición, galería de estados y referencia.

## [2.0.0-beta.2] - 2026-12-16

En el CDN: `https://dr0xik8q1x0m3.cloudfront.net/where-to-stream/2.0.0-beta.2/where-to-stream.js`
(el alias `/where-to-stream/2/` pasa a esta versión).

### Cambiado

- Diseño nuevo (archivo de Pencil `where-to-stream-devtools.pen`): título «Where to watch», logos de 44 px en grilla con nombre y precio debajo, grupo «Subscription».
- Pie: «Prices updated …» (desde `updatedAt`) y «Powered by Origin Insights».
- `compact`: un logo por plataforma, hasta 4 y «+N», más la línea «Alquiler desde …» con el precio más bajo.
- `badge`: «Watch it on» + pastilla con hasta 3 logos y el total de opciones.
- Sin ofertas: aviso con ícono y una segunda línea. En `badge` no se muestra nada.
- Key inválida o dominio no permitido: el lector no ve nada; en localhost/`*.test` o con `debug` se ve un aviso para quien integra.

### Agregado

- Atributo `debug`.
- Eventos: `fws:load` suma `groups` y `ms`; `fws:click` suma `provider`, `group`, `price` y `url`; `fws:error` suma `status` y `code`. Los campos anteriores siguen.

## [2.0.0-beta.1] - 2026-12-16

Primera versión publicada en el CDN: `https://dr0xik8q1x0m3.cloudfront.net/where-to-stream/2.0.0-beta.1/where-to-stream.js`
(alias de major: `/where-to-stream/2/`). Reescritura completa, sin compatibilidad con el snippet
legacy (ver `docs/INTEGRACION.md` §7).

### Agregado
- Web component `<fabric-where-to-stream>` con Shadow DOM, sin dependencias (~6 KB gzip).
- Look & feel de Origin Nexus vía `@fabric-data-it/nexus-tokens`: tema oscuro y claro.
- Layouts `full` (ofertas agrupadas por modelo: suscripción, gratis/AVOD, alquiler y compra, con precio y calidad), `compact` (fila de logos) y `badge` (pastilla en línea con hasta 3 logos, uno por plataforma, y «+N»).
- i18n `en`/`es`/`pt`; eventos `fws:load`, `fws:click`, `fws:error`; `::part()` para estilos.
- Contrato de API propio (`docs/API-CONTRACT.md`) con publishable key por cliente; el endpoint `GET /v1/where-to-stream` está en producción desde el 06-10-2026.
- `api-base` por defecto fijada al compilar (`WIDGET_BASE_URL`): la URL de CloudFront.
- Build versionado para CDN con SRI, presupuesto de tamaño, tests (Vitest + happy-dom) y CI.
- Workflow `publish.yml`: publica en el CDN desde tags `v*`, con aprobación en el environment `cdn`.
- Demo con mock de la API (`demo/`), publicada en GitHub Pages.
- Borrador de la guía pública para clientes (`docs/public/where-to-stream.md`).

### Quitado
- Marca BB Media, dependencia del proxy `middle.bb-media.com` y del script `bb-media.com/widgets/where_to_stream.js`.
- Demo v1 (Vue + Bootstrap) de GitHub Pages.

### Seguridad
- Sin `innerHTML` con datos; URLs solo `https:`; requests sin credenciales; links `noopener noreferrer sponsored`.

### Licencia
- MIT reemplazada por licencia propietaria.

[Sin publicar]: https://github.com/Fabric-Data-IT/Widget-Where-to-Stream/compare/v2.0.0-beta.2...HEAD
[2.0.0-beta.2]: https://github.com/Fabric-Data-IT/Widget-Where-to-Stream/compare/v2.0.0-beta.1...v2.0.0-beta.2
[2.0.0-beta.1]: https://github.com/Fabric-Data-IT/Widget-Where-to-Stream/releases/tag/v2.0.0-beta.1
