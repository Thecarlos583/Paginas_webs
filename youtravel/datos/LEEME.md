# Cómo agregar una posada

Archivo: `posadas.json` (Los Roques, Canaima y Margarita).

1. Escribe el nombre dentro de `opciones` del destino (hasta unas 12):
   `"opciones": [{"nombre": "Nombre de la posada"}]`
2. Fotos (opcional): guárdalas en `fotos/posadas/<destino>/` (WebP, unos 960 px de ancho) y anótalas:
   `{"nombre": "...", "fotos": ["fotos/posadas/los-roques/nombre-1.webp"]}`
3. Si una posada incluye algo distinto (opcional):
   `{"nombre": "...", "incluye": ["..."], "no_incluye": ["..."]}`
4. Regenera: `python agencia.py youtravel` (en `contexto-claude-code/herramientas/agencias/`).
5. Publica: `git push` y `herramientas/modulos/novedades/publicar.ps1 youtravel`.

Con `opciones` vacío el bloque no sale. «Aún no sé, recomiéndenme» se agrega solo.

**Fotos y ubicación:** campo opcional `"mapa"` con el enlace de Google Maps del lugar. Sale el botón "Ver fotos y ubicación". Ábrelo antes y confirma que cae en el lugar correcto.
