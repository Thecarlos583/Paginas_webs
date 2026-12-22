# AVANCE 99: app instalable de YouTravel (guardado 22-12-2026, límite al 93 %)

Pedido completo: `C:\Users\carlo\.claude\uploads\4a17f86a-dad1-4f11-bf3a-30f0eda1c9be\1933a599-prompt-99-app-instalable-youtravel-y-todas-las-webs.md`. DETENERSE al terminar la Fase 2 (Fase 3 solo con OK de Carlos).
Nada de esto está publicado en el dominio. Regreso: etiqueta `antes-de-99-youtravel` aquí (`antes-de-99` ya era de La Faraona) y `antes-de-99` en el repo webs-carlos. Generador: `contexto-claude-code/herramientas/agencias/respaldos/antes-99/`.

## Fase 0 (hecha, solo lectura)
- Panel: https://youtravelagenciadeviajes.com/admin (documentos, noticias, suscriptores). Login propio: usuario y contraseña (PBKDF2, tabla `usuarios` en Cloudflare D1), cookie `doc_sesion` HttpOnly, Secure, SameSite=Strict, 30 días; en la base solo el hash. Sobrevive a cerrar y abrir. 5 fallos = 15 min.
- Hay un segundo panel, `/panel` (Requisitos por país), con contraseña única aparte y su propio manifest. No se toca.
- Páginas del /admin: Inicio, Documentos (cotización, proforma, comprobante, voucher, recibo, facturas), Clientes, Ajustes, Noticias, Suscriptores. Muchos formularios con montos, fechas y cantidades.
- Hosting: Cloudflare Worker `youtravel` + static assets, HTTPS forzado (http y www redirigen 301).
- El panel y la web ya tenían manifest y service worker. Fallos vistos: el sw público guardaba en caché `/admin` (solo excluía /panel y /api); sin página de sin conexión; en iPhone con la franja «Demostración» la cabecera quedaría bajo la hora al bajar.
- Lista de webs publicadas para la Fase 3: FALTA escribirla (carpetas de Paginas_webs + repos golondrinas, cotomaya, chaletrancholuis, landing-carlos-mendoza, thecarlos583.github.io; Manantial en Netlify; mansionlafaraona.com en hosting del cliente).

## Hecho
1. Módulo en la skill: `contexto-claude-code/Skills/webs-carlos/assets/instalar-app/` (instalar.js, instalar.css, sw.plantilla.js, sin-conexion.plantilla.html, manifest.plantilla.webmanifest, app.plantilla.html, instalar_app.py). Genera bien; el QR se lee de vuelta. FALTA: LEEME.md, comprobar.py (instalabilidad con Chrome/CDP), regla y mención en SKILL.md, verlo en pantalla.
2. `youtravel/datos/app.json` (configuración del módulo).
3. Generador `contexto-claude-code/herramientas/agencias/` (no está en git): agencia.py, base/sitio.js y base/base.css usan el módulo si existe `datos/app.json` (pie, contacto, head, sw). Probado en una copia, no se ha corrido sobre `youtravel/`.

## Falta (en orden)
4. Worker: en `herramientas/modulos/novedades/src/index.js` servir `/app` y `/app/` con `/app/index.html`; en `clientes/youtravel/wrangler.jsonc` agregar "/app" y "/app/" a run_worker_first.
5. Panel (`herramientas/modulos/documentos/src/`): copiar instalar.js e instalar.css a `cliente/`; en panel.js importarlos, sumarlos a VERSION y a `archivo()`, `<script src="/admin/instalar.js" data-nombre data-sw="/admin/sw.js" data-alcance="/admin" data-enlace="/admin" data-nota>`, botón «Instalar aplicación» en la cabecera (en teléfono ocultar «Documentos» si el botón se ve), sw con página «Sin conexión» sin guardar nada; nombre «YouTravel Panel» en config.json; íconos propios con el símbolo de `youtravel/img/favicon-512.png` sobre blanco (`img/panel-*.png`); cabecera con zona segura también con la franja de demostración; en app.js quitar el `instalar` viejo (Ajustes) y usar los botones del módulo; botón Reintentar si no hay red al arrancar.
6. Valores aceptados en app.js: escucha en captura que limpia inputmode numeric/decimal (sin negativos ni letras; no tocar pi-dx, pi-dy, ni N° factura/control), miles «1.234» a «1234» en montos (no en tasas), revisar() antes de guardar (fechas, rangos, correo, regreso no antes de salida, pago no futuro), cantidades enteras, asterisco en obligatorios. Solo revisar lo tocado, para no trabar documentos viejos. No cambiar lógica ni diseño.
7. Generar: `AGENCIA_BUILD=99 python contexto-claude-code/herramientas/agencias/agencia.py youtravel`.
8. Probar en local: `wrangler dev -c herramientas\modulos\novedades\clientes\youtravel\wrangler.jsonc --persist-to %LOCALAPPDATA%\wrangler-local\yt99` con usuario de prueba local (scripts/d1.mjs sql-demo, clave al azar). NO correr demo.ps1 ni pasar-a-real.ps1 en remoto. Login, sesión al cerrar y abrir, salir, 390 px, guía, instalación y que instalar la web pública no estorbe al panel (alcances / y /admin). Pruebas: `node --test` en documentos/pruebas y novedades/pruebas.
9. Publicar: commit, `git pull --rebase`, push, `herramientas\modulos\novedades\publicar.ps1 youtravel`; comprobar con curl.
10. Entregar mensaje para la Sra. Patricia, oferta «App para sus clientes», capturas; ESTADO.md, LEEME de documentos, agencia-carlos\contexto; borrar este archivo y la rama `avance-99`.

## Dónde seguir
Worktree limpio en `C:\Users\carlo\AppData\Local\wt99` (rama `avance-99`, sale de 0ec7686, que es lo publicado en el Worker). Aquí NO va 48ze. Publicar desde este worktree y luego unir a main con cuidado (48ze tocó app.js y app.css).
Pasos 4 a 7 hechos. Siguiente: 8 (probar en local).

### Bitácora
- 22-12 mediodía: servidor local en http://localhost:8799 (base `wrangler-local\yt99`, claves de prueba solo en el scratchpad). `comprobar.py` hecho en el módulo: `/app` y `/admin` sin errores de instalación, caché vacía, página sin conexión bien. Sigue: mirar capturas, probar login, sesión, salir y validaciones.
- 22-12 12:20: unido con main (48ze y 48zj, lo que esta vivo). Pruebas en verde. Sigue: publicar desde wt99 (antes comprobar que el build vivo sea 48zj-20261222-1210), empujar a main, skill (LEEME, SKILL.md), textos, ESTADO, limpieza.
