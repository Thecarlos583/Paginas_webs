# Seguridad del módulo de Novedades (revisión del prompt 71, parte A)

Revisión del 08-12-2026 sobre `src/` del módulo. Hoy lo usa un solo cliente (YouTravel, sección «Requisitos»), con una sola contraseña de panel y un espacio de Workers KV propio. Sin datos de clientes reales en este informe. La lista de cuentas (parte C) ya está hecha: ver `../../documentos/docs/seguridad-cuentas.md`. El informe del otro panel está en `../../documentos/docs/seguridad.md`.

## Cómo correr las pruebas

```
cd herramientas\modulos\novedades
node --test "pruebas/*.test.mjs"
```

`pruebas/seguridad.test.mjs` llama al Worker (`src/index.js`) con un KV de mentira en memoria. En Node no existe `HTMLRewriter`, así que el HTML público se prueba con las funciones que lo arman (`articuloHTML`, `metas`, `tarjeta`). Correrlas antes de cada despliegue.

## Resultado por punto

| # | Punto | Resultado | Cómo se comprobó y qué se cambió |
|---|---|---|---|
| 1 | ID ajeno | ✔ | Es de un solo usuario. Cada cliente tiene su propio KV (la prueba exige ids distintos entre `clientes/*/wrangler.jsonc`), así que un Worker no ve el de otro. Los artículos se piden por slug y la ruta solo acepta `[a-z0-9-]`; `../`, `:`, `%2F`, `%00` y mayúsculas dan 404 y nunca llegan a KV. Un slug mal codificado (`%`) antes daba error 500; ahora da 404. |
| 2 | Rol por la puerta de atrás | ✔ | No hay roles. Al crear o editar solo se leen título, subtítulo, cuerpo, país, estado y fotos; `rol`, `admin`, `slug`, `creado` o `publicado_en` enviados en el formulario se ignoran (prueba con el objeto guardado). |
| 3 | Rutas del panel | ✔ | Toda `/api/*` salvo entrar y salir pide la cookie firmada en el servidor: 401 sin cookie, con cookie vacía, mal formada, vencida, firmada con otra clave o con SQL. `/panel` es solo la cáscara (HTML y JS sin datos de artículos). |
| 4 | Claves y secretos | ✔ | `PANEL_CLAVE` solo existe como secreto del Worker. `gitleaks detect` sobre todo el historial (403 commits): sin hallazgos. La prueba busca patrones de llaves en los archivos rastreados del módulo. |
| 5 | `.env`, `.dev.vars`, `.wrangler` | ✔ | Ignorados por el `.gitignore` del repo y del módulo; la prueba comprueba que ninguno está rastreado. |
| 6 | Montos manipulados | No aplica | Novedades no maneja dinero. El único número que viene del navegador es el ancho y el alto de la foto, acotados a 1–4000. |
| 7 | Avisos falsos | ✔ | Ninguna ruta publica, cambia o borra sin sesión. Además, las escrituras exigen la cabecera `x-panel: 1` y el mismo origen (403 si falta o si viene de otro sitio). Las rutas públicas rechazan POST/DELETE con 405. |
| 8 | Fuerza bruta | ✔ (con una mejora) | 5 fallos desde una misma conexión bloquean 15 min; durante el bloqueo ni la clave correcta entra; otra conexión no queda bloqueada. Es un solo usuario, así que el límite por conexión es el límite por usuario. Sin `PANEL_CLAVE` nadie entra, ni con clave vacía. **Mejora:** si hay 20 fallos en total en 15 min (ataque repartido entre varias conexiones) queda un aviso `alerta-muchos-fallos` en el registro y un `console.warn` en los registros del Worker. No se bloquea a todos para que un atacante no deje fuera a la dueña. Endpoints abiertos: solo páginas y fotos públicas (las fotos van en caché un año); no tienen límite propio en el Worker (ver pendientes). |
| 9 | XSS | ✔ | `<script>`, `<img onerror>`, `"><svg onload>`, `'><script>` y `</script><script>` en título, subtítulo, cuerpo y país: se guardan como texto y en la página del artículo, la tarjeta de la lista y las etiquetas Open Graph salen escapados; el enlace (slug) solo lleva letras, números y guiones; el JSON-LD escapa `<`. El cuerpo es texto plano (párrafos), no admite negritas ni enlaces, así que no hay `javascript:`. El panel pinta con `textContent` (la prueba falla si aparece `document.write`, `eval`, `outerHTML`, `insertAdjacentHTML` o un `innerHTML` con algo distinto de los íconos fijos). No se vio la vista previa de WhatsApp real con esos textos (ver pendientes). |
| 10 | Subida de archivos | ✔ | El servidor lee los bytes: solo WebP (`RIFF…WEBP`) o JPEG (`FF D8 FF`) reales; SVG, PNG o texto disfrazados de `.jpg`/`.webp` dan 400. Tope de 700 KB por foto, 400 KB la imagen de compartir (debe ser JPEG) y 1,5 MB declarados por petición (413). El nombre del archivo subido nunca se usa: el id es aleatorio de 20 caracteres y la extensión sale del tipo detectado. |
| 11 | Inyección | ✔ | No hay D1 en este módulo. En KV las claves son `art:<slug validado>`, `foto:<id de 20 caracteres validado>` y `reg:...` armado por el servidor; los slugs reservados (`foto`, `compartir`, `feed`, `panel`, `registro`) no se pueden usar. |
| 12 | Respaldos | ✔ (nuevo) | Antes no había forma. Ahora `respaldo.mjs` baja todos los artículos y fotos a un JSON (por defecto en `%USERPROFILE%\secretos\respaldos\`, fuera del repo) y lo restaura en cualquier espacio KV: `node respaldo.mjs respaldar youtravel` y `node respaldo.mjs restaurar <archivo> <namespace-id>`. **Restauración probada de verdad:** se respaldó el KV de producción, se restauró en un espacio KV nuevo y temporal, se compararon por hash el índice, el artículo y la foto (idénticos) y se borró el espacio de prueba. |
| 13 | Registros | ✔ (nuevo) | Se guardan en KV (`reg:...`, con vencimiento automático a los 90 días): entradas, primer fallo de cada racha, bloqueos, aviso de muchos fallos, y crear, editar y borrar artículos (con slug y IP). Nunca se guarda la contraseña. Se leen con `GET /api/panel/registro` (con sesión); todavía no hay pantalla. Se registra solo el primer fallo de cada racha para cuidar las 1000 escrituras diarias del plan gratis. |
| 14 | Cabeceras y noindex | ✔ (con mejoras) | Panel: CSP con `frame-ancestors 'none'`, `base-uri 'none'`, `form-action 'self'` y **scripts permitidos solo por huella SHA-256** (se quitó `'unsafe-inline'` de `script-src`; la prueba verifica que las huellas coinciden con los dos scripts reales), HSTS, Permissions-Policy, nosniff, Referrer-Policy, `X-Frame-Options: DENY` y `noindex`. API: `noindex`, HSTS y nosniff. Páginas públicas: siguen indexables y ahora llevan HSTS, nosniff, Permissions-Policy y `frame-ancestors 'self'`. `robots.txt` ya bloquea `/panel` y `/api/`. |

## Archivos cambiados

`src/index.js`, `src/api.js`, `src/datos.js`, `src/util.js`, `src/panel.js`, `src/publico.js` (solo se exportan funciones para las pruebas), `respaldo.mjs` (nuevo), `pruebas/seguridad.test.mjs` (nuevo), `docs/seguridad.md` (nuevo).

## Publicado

El 08-12-2026 (versión `8ebe0b07`). No dependía de datos nuevos en KV ni de secretos nuevos (el registro usa el mismo KV), así que no hubo que aplicar nada antes. Se desplegó desde una copia limpia del último commit para no llevarse los cambios sin confirmar de otra sesión en `documentos/`. Comprobado en el dominio real: `/panel` 200 con CSP por huellas, noindex y HSTS; `/api/novedades` y `/api/panel/registro` 401 sin sesión; entrada con la contraseña real 200; lista de artículos 200 (el artículo de la clienta intacto); registro legible con la entrada anotada; `/requisitos`, el artículo, su foto, `/novedades` (301) y `/admin` responden bien. No se creó ni borró ningún artículo en producción.

## Qué no se pudo comprobar sin ayuda externa

- Que el panel funcione visualmente en un navegador real con la CSP nueva (las huellas coinciden con los scripts servidos, pero conviene abrir `/panel` en el teléfono y entrar una vez).
- La vista previa real de WhatsApp con textos hostiles (el HTML sale escapado por construcción).
- Límite de peticiones en el borde de Cloudflare (reglas de rate limiting o Turnstile) para las páginas públicas y la entrada: se configura en el panel de Cloudflare. Hoy la protección es la del Worker.
- Las pruebas usan un KV en memoria y no el runtime real de Workers.

## Decisiones que quedan como están

- La sesión dura 30 días y es una cookie firmada con la contraseña (`HttpOnly`, `Secure`, `SameSite=Strict`). Salir borra la cookie del navegador; para cerrar todas las sesiones hay que cambiar la contraseña. Con una sola usuaria es suficiente.
- Las fotos de un artículo en borrador se pueden ver si alguien conoce su id (20 caracteres al azar, imposible de adivinar). Al borrar un artículo, la foto puede seguir en la caché de Cloudflare hasta un año.
