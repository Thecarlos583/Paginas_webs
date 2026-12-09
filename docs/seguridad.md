# Seguridad: Parte B (webs estaticas) y barrido de repos (prompt 71, 9-dic-2026)

Alcance: Paginas_webs (menos documentos, novedades, demo-tiendas y demo-distribuidoras), cotomaya, chaletrancholuis, golondrinas, labrador-landing, landing-carlos-mendoza y thecarlos583.github.io. La Parte C (cuentas) esta en `herramientas/modulos/documentos/docs/seguridad-cuentas.md`.

## 1. Barrido de repos

gitleaks 8.30.1 sobre todo el historial de cada repo: 0 hallazgos en los 17. Busqueda extra (tokens de Meta/Telegram, cadenas de base de datos, claves de Google, IDs de hojas) en el codigo actual de repos publicos, n8n-workflows y asistente-labrador: solo marcadores de posicion (`<TOKEN_DE_META>`, `[YOUR-PASSWORD]`, `clave` en pruebas).

| Repo | Visibilidad | Secretos | Cambios |
|---|---|---|---|
| Paginas_webs | PUBLICO (Pages) | no | .gitignore, noindex, SRI |
| cotomaya | PUBLICO (Pages) | no | .gitignore |
| chaletrancholuis | PUBLICO (Pages) | no | .gitignore |
| golondrinas | PUBLICO (Pages) | no | .gitignore |
| thecarlos583.github.io | PUBLICO (Pages) | no | .gitignore |
| naturandes | PUBLICO (redirige a la app) | no | .gitignore |
| mi-rutina, mi-animo, fuerza-en-seco | PUBLICO (Pages de apps) | no | .gitignore |
| labrador-landing | privado | no | .gitignore |
| landing-carlos-mendoza | privado | no | _headers, .gitignore |
| n8n-workflows | privado | no (ver nota) | .gitignore |
| asistente-labrador | privado | no | .gitignore |
| archivo-claude-code, cupo-videos, cupo-respaldos, agencia-carlos | privados | no | .gitignore (solo los que son repos con carpeta de trabajo) |

Notas:
- n8n-workflows: los JSON exportados usan referencias a credenciales de n8n (nombres e IDs internos), no tokens. Las notas (ESTADO.md) mencionan una URL de ngrok vieja: inofensiva, el repo es privado.
- Paginas_webs es publico y contiene los paneles de YouTravel (ya revisados aparte). Mientras sirva Pages en plan gratis tiene que seguir publico: no hay nada que volver privado sin perder las webs.
- .gitignore: se agregaron `.env`, `.dev.vars`, `.wrangler/`, `node_modules/`, `CLAUDE.local.md`, `.venv/` y `venv/` donde faltaban.

## 2. Webs estaticas

1. Formularios: todos arman un mensaje de WhatsApp (`action=https://wa.me/...`). Unica llamada a un servicio de terceros: el formulario del portafolio (thecarlos583.github.io/main.js y la copia en `versiones-anteriores`) usa formsubmit.co, pero solo si `cfg.correo` esta configurado; hoy no lo esta y cae a WhatsApp. Cotomaya consulta clima y mar a open-meteo.com (solo lectura, sin datos del visitante).
2. Scripts de terceros: solo cdn.jsdelivr.net (GSAP 3.12.5 en mansion-la-faraona; chart.js en `_pruebas-webs-carlos-2`, carpeta de pruebas). GSAP ahora lleva `integrity` (SRI) y `crossorigin`, en la pagina y en el generador `faraona.py`. Chart.js sin version fija: no se puede fijar SRI; es una prueba, no se publica como web de cliente.
3. `target="_blank"`: ningun enlace `<a>` sin `rel="noopener noreferrer"` en las paginas publicadas; los generadores ya lo traen. Los formularios hacia wa.me con `target="_blank"` y los `window.open(wa.me, "_blank")` de algunos `sitio.js` se dejaron: el navegador ya aplica noopener implicito a `_blank` y cambiar `window.open` puede romper el respaldo si el popup se bloquea.
4. Datos privados en vistas previas: sin cedulas ni telefonos personales detectados. Solo hay RIF en los pies de El Labrador y Golondrinas, que son datos publicos de negocios reales.
5. noindex: se agrego a lotropueblo-pampatar (10 paginas, tambien en el generador `lotropueblo.py`), modelo-* (7), y las 6 posadas de demostracion (casa-solar, el-andanes, espiritu-santo, flor-de-merida, la-solariega, los-aches). Reales indexables: youtravel, el-labrador, golondrinas, cotomaya y chaletrancholuis (en sus repos propios). Las paginas con noindex en cotomaya y golondrinas son redirecciones viejas (`meta refresh`), correcto asi. Pendiente de Carlos: los generadores de modelo-* y de las 6 posadas no estan en `_generadores`; si se regeneran, hay que volver a poner el noindex.
6. Cabeceras: GitHub Pages no permite cabeceras propias; queda asi (el HTTPS si esta forzado). En Netlify (landing-carlos-mendoza) se agrego `_headers` con nosniff, Referrer-Policy, X-Frame-Options, frame-ancestors, HSTS y Permissions-Policy, y `preparar-netlify.ps1` ahora lo copia. Publicar en Netlify es manual (arrastrar `%USERPROFILE%\landing-netlify`): queda por hacer por Carlos.

## 3. Dominios (RDAP y DNS, 9-dic-2026)

| Dominio | Bloqueo transferencia | Vence | DNS |
|---|---|---|---|
| cotomayaturismo.com | si (client transfer prohibited) | 27-nov-2027 | NS Porkbun; A a GitHub Pages; MX fwd1/fwd2.porkbun.com; TXT SPF Porkbun |
| chaletrancholuis.com | si | 13-oct-2027 | igual |
| fincaagroturisticarincondelasgolondrinas.com | si | 26-nov-2027 | igual |
| youtravelagenciadeviajes.com | si | 25-nov-2027 | NS Cloudflare (Worker); A/AAAA Cloudflare; MX y SPF Porkbun |

Todos con delete prohibited tambien. Sin CAA en ninguno (opcional). Registros sobrantes: ninguno evidente. Los MX de Porkbun son el reenvio de correo por defecto: no se tocaron. La renovacion automatica no se ve desde fuera: queda en la lista de Carlos.
