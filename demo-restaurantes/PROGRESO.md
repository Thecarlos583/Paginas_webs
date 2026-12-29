# Progreso: demostración para restaurantes (prompts 114 y 115)
Estado: terminado
Alcance vigente: tres módulos (sitio web, menú con pedidos, panel). El asistente quedó fuera y no se construyó nada de él.
Regreso: etiqueta `antes-de-114`.

## Hecho
- [x] Fase 1. Investigación del negocio (queda fuera de este repo, que es público) y datos en `negocios/pys.json` y `negocios/ejemplo.json`
- [x] Fase 2. Base común: `js/dinero.js`, `js/datos.js`, `js/util.js`, `js/marco.js`, `js/pizza.js`, `js/piezas.js`
- [x] Fase 3. Sitio: `index`, `promociones`, `nosotros`, `ubicacion` con `js/sitio.js`
- [x] Fase 4. Menú con pedidos: `menu.html` con `js/pedido.js`
- [x] Fase 5. Panel: `panel.html` con `js/panel.js`
- [x] Fase 6. `recorrido.html`, `crear-enlace.html`, instalable y sin internet (`sw.js`, `manifest.json`)

## Cierre
- [x] Fase 7. Pruebas en `pruebas/`: Chromium 91 de 91 (390 y 1440 px y sin internet) y WebKit sin fallos
- [x] Fase 8a. Arreglos de la revisión en 360, 375, 390 y 1900 px (toques de 44 px, desborde del segundo negocio, hoja de promociones a 360 px, panel ancho). Chromium 91 de 91 después
- [x] Fase 8b. Publicada con la marca 115-20261229-0858. Sobre la dirección pública: Chromium 91 de 91, WebKit 83 de 83 y las 8 páginas sin errores de consola

# Prompt 116: darle vida (movimiento, toque y aspecto)
Estado: en curso
Alcance: solo cómo se ve y cómo se siente. No cambian datos, cálculos, textos del negocio ni orden de pantallas.
Regreso: etiqueta `antes-de-116`. Grabaciones en `Descargas\app-116` (fuera del repo). Se graba con `python pruebas/grabar.py antes|despues`.

- [ ] Fase 1. Grabar el «antes» y lista de 10 momentos secos
- [ ] Fase 2. Referencias en `docs/referencias-116.md`
- [ ] Fase 3. Base de movimiento, aspecto y estados
- [ ] Fase 4. Los momentos (pedido, panel, carga, pedido listo)
- [ ] Fase 5. Comprobar, quitar lo que sobra, pruebas y publicar
- [ ] Fase 6. `docs/movimiento-base.md`
