# Seguridad del panel de documentos (revisión del prompt 71, parte A)

Revisión del 08-12-2026 sobre `src/` del módulo (el panel de YouTravel corre con este módulo en un Cloudflare Worker con D1). Sin datos ni números de clientes reales en este informe.

## Cómo correr las pruebas automáticas

```
cd herramientas\modulos\documentos
node --test "pruebas/*.test.mjs"
```

Hace falta Node 22 o más nuevo (usa `node:sqlite`). `pruebas/seguridad.test.mjs` llama a `api()` igual que el Worker, con una base SQLite en memoria creada desde `esquema.sql` (`pruebas/d1-local.mjs` imita la interfaz de D1). `pruebas/boletos.test.mjs` es de la lógica de boletos. Correrlas antes de cada despliegue.

## Resultado por punto

| # | Punto | Resultado | Cómo se comprobó y qué se cambió |
|---|---|---|---|
| 1 | ID ajeno | ✔ (con una corrección) | Un Asesor recibe 404 al pedir, editar, convertir, pagar, anular, facturar o cambiar el viaje de un documento de otro, y al abrir o editar un cliente ajeno. **Falló:** al guardar un documento con la cédula/RIF de un cliente de otro asesor, el servidor actualizaba la ficha de ese cliente. Ahora la búsqueda por documento solo mira los clientes que el usuario puede ver (`guardarCliente`). |
| 2 | Rol por la puerta de atrás | ✔ | Crear y cambiar usuarios es solo del administrador (403 al Asesor). Un rol raro cae en `asesor`. Nadie cambia su propio rol ni se desactiva. `cambiarClave` y el login ignoran un `rol` en el cuerpo. El rol se lee de la base en cada petición, no de la cookie. |
| 3 | Rutas de administración | ✔ | 17 rutas de `/api/admin/*` responden 401 sin sesión; las de administrador (usuarios, respaldo, registro, numeración, condiciones, importar clientes) responden 403 a un Asesor. Cookie falsa o con SQL: 401. Un usuario desactivado pierde la sesión al instante. La página `/admin` en sí es solo la cáscara del panel (HTML y JS sin datos); todo dato sale de la API. |
| 4 | Claves y secretos | ✔ | `gitleaks detect` sobre todo el historial del repo (397 commits): sin hallazgos. Sin llaves en `src/` ni en el navegador. El módulo no tiene secretos propios (las contraseñas viven con hash PBKDF2 en D1); `PANEL_CLAVE` es de Novedades y está en los secretos del Worker. |
| 5 | `.env` y configuración fuera de Git | ✔ | `.gitignore` del módulo incluye `.dev.vars` y `.wrangler/`; ninguno está rastreado (la prueba lo vuelve a revisar y busca patrones de llaves en los archivos rastreados). |
| 6 | Montos manipulados | ✔ | Total, abonado y saldo salen siempre de `limpiarContenido` en el servidor; los `total`, `saldo`, `abonado` que mande el navegador se ignoran. Cantidades y precios negativos, texto o `1e999` se descartan; un pago negativo, cero, NaN o mayor al total se rechaza; los pagos de una proforma solo entran por "Registrar pago". Tasas y numeración validadas. |
| 7 | Avisos o pagos falsos | ✔ | No existe ninguna ruta pública de pago o aviso. Marcar pagos o el estado del viaje exige sesión y ser dueño del documento (o administrador). |
| 8 | Fuerza bruta | ✔ (con una mejora) | 5 fallos seguidos de un usuario desde una IP bloquean 15 min (ni la clave correcta entra durante el bloqueo; otra IP no queda bloqueada). **Mejora:** antes, probar usuarios distintos desde una misma IP no tenía tope; ahora 20 fallos desde una IP la bloquean. Es la única ruta sin sesión. |
| 9 | XSS | ✔ | `<script>` y `<img onerror>` en nombre, teléfono, correo, dirección, destino, notas y descripción se guardan como texto y vuelven como JSON con `nosniff`. El navegador arma todo con `textContent`/nodos de texto (la prueba falla si aparece `innerHTML`, `document.write`, `eval`, o `insertAdjacentHTML` con algo distinto de los íconos fijos). El PDF lo hace pdfmake con texto, sin HTML. `esc()` cubre el HTML que genera el servidor. No se pudo ver el PDF final en un navegador real con esos textos (ver pendientes). |
| 10 | Subida de archivos | ✔ | El servidor no recibe archivos ni fotos. El único campo de archivo es la importación de clientes (solo administrador): acepta `.xlsx`, `.xls`, `.csv`, tope de 8 MB, se lee en el navegador y se envía como filas JSON limpiadas en el servidor. No hay SVG de usuarios. |
| 11 | Inyección SQL | ✔ | Todas las consultas usan `.bind()`. Las únicas interpolaciones en el SQL son constantes fijas del código (`PUEDE`, `SUYO`, `SALDO`, `CUANTOS`, `CAMPOS_VIAJE`, números de parámetro y el ancho `cifras` que sale de la configuración); una prueba revisa que no aparezca otra. Se probaron comillas, `OR 1=1` y `DROP TABLE` en búsqueda, tipo y login. |
| 12 | Respaldos | ✔ | (a) Botón "Descargar respaldo" (Excel, solo administrador; no lleva hashes de contraseña): sirve para consultar, no se vuelve a cargar. (b) D1 Time Travel activo en la base de producción (se comprobó con `wrangler d1 time-travel info`, solo lectura). (c) **Restauración probada de verdad:** se exportó la base remota con `wrangler d1 export`, se restauró en una base local nueva y se contaron las tablas, y ahí se aplicó la migración 003 (dos veces, sin error); la copia se borró después. (d) La prueba automática restaura una copia completa en una base vacía y entra con un usuario. |
| 13 | Registros | ✔ (nuevo) | Tabla `registro` (migración `003-registro.sql`): entradas, intentos fallidos, bloqueos (aviso por muchos intentos), documentos creados, cambios de monto (anterior y nuevo), pagos, tasas, anulaciones, usuarios creados o cambiados, cambio de clave, respaldo, importación, numeración, condiciones y hoteles. Nunca guarda contraseñas. Se purga a los 90 días en cada entrada. El administrador lo lee en `GET /api/admin/registro?limite=100&accion=bloqueo` (todavía no hay pantalla). |
| 14 | Cabeceras y noindex | ✔ (con una mejora) | CSP sin scripts inline, `frame-ancestors 'none'`, `object-src 'none'`, `base-uri 'none'`, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy`, `noindex, nofollow` en panel y API. **Añadido:** `Strict-Transport-Security` y `Permissions-Policy`. **Añadido:** huellas SRI en pdfmake y SheetJS (si el CDN cambia el archivo, el navegador no lo ejecuta). |

Otros ajustes: el tope de 96 KB del cuerpo ahora se aplica al texto recibido y no solo a la cabecera `content-length` (el envío por partes lo saltaba); la limpieza de intentos viejos se hace en cada entrada.

## Archivos cambiados

`src/api.js`, `src/util.js`, `src/index.js`, `src/cliente/app.js` (solo las huellas SRI), `esquema.sql`, `scripts/borrar-todo.sql`, `migraciones/003-registro.sql` (nuevo), `pruebas/seguridad.test.mjs` y `pruebas/d1-local.mjs` (nuevos), `docs/` (nuevo).

## Para publicar estos cambios (en este orden)

1. `.\instalar.ps1 youtravel` (o `wrangler d1 execute documentos-youtravel --remote --file=migraciones/003-registro.sql -c <wrangler.jsonc>`): crea la tabla `registro`. Es repetible. El Worker antiguo no se afecta.
2. Publicar con `herramientas\modulos\novedades\publicar.ps1 youtravel`.
3. Entrar al panel y comprobar que entra; luego `GET /api/admin/registro` como administrador.

**Publicado el 08-12-2026.** El código salió con el despliegue del 48zc (build `48zc-20261208-2019`). La tabla `registro` faltaba en D1 y por eso la entrada estuvo caída un rato; se aplicó `003-registro.sql` y se comprobó en el dominio: entrada con el usuario demo (200), registro legible por el administrador (200, anota la entrada), 401 sin sesión y cabeceras HSTS, CSP, noindex y Permissions-Policy presentes.

Lección para los demás módulos: si un cambio de código depende de una tabla nueva, la migración va **antes** de cualquier despliegue, también el de otra tarea que comparta la carpeta.

## Qué no se pudo comprobar sin ayuda externa

- Las pruebas corren sobre SQLite en memoria, no sobre D1 ni el runtime real de Workers (`wrangler dev` no se levantó). El SQL es el mismo; la diferencia posible es mínima.
- Ver el PDF con textos hostiles en un navegador real (el código es seguro por construcción, falta la comprobación visual).
- Límite de intentos en el borde de Cloudflare (reglas de rate limiting o Turnstile): se configuran en el panel de Cloudflare y no se pueden ver desde aquí. La protección actual está en el Worker.
- La seguridad de las cuentas (parte C): ver `seguridad-cuentas.md`.

## Decisiones que quedan como están (y por qué)

- Las fichas de hotel y las condiciones son compartidas: cualquier usuario con sesión puede guardar un hotel (los vouchers lo usan); las condiciones y las plantillas solo las cambia el administrador (cada usuario puede ajustar el texto de sus propios vouchers). Ahora queda anotado en el registro quién lo hizo.
- La sesión dura 30 días; la cookie es `HttpOnly`, `Secure`, `SameSite=Strict` y en la base solo se guarda su huella.
