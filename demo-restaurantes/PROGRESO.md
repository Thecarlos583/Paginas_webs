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
  - [x] recorrido.py WebKit 83 de 83; quien tenía la 115 guardada recibe la 116 y conserva su carrito
- [x] Fase 6. `recorrido.html`, `crear-enlace.html`, instalable y sin internet (`sw.js`, `manifest.json`)

## Cierre
- [x] Fase 7. Pruebas en `pruebas/`: Chromium 91 de 91 (390 y 1440 px y sin internet) y WebKit sin fallos
- [x] Fase 8a. Arreglos de la revisión en 360, 375, 390 y 1900 px (toques de 44 px, desborde del segundo negocio, hoja de promociones a 360 px, panel ancho). Chromium 91 de 91 después
- [x] Fase 8b. Publicada con la marca 115-20261229-0858. Sobre la dirección pública: Chromium 91 de 91, WebKit 83 de 83 y las 8 páginas sin errores de consola

# Prompt 116: darle vida (movimiento, toque y aspecto)
Estado: terminado (116-20261229-1851)
Alcance: solo cómo se ve y cómo se siente. No cambian datos, cálculos, textos del negocio ni orden de pantallas.
Regreso: etiqueta `antes-de-116`. Grabaciones en `Descargas\app-116` (fuera del repo). Se graba con `python pruebas/grabar.py antes|despues`.

- [x] Fase 1. «Antes» grabado (pedido 32,5 s, panel 23,4 s, sitio 27,9 s) y lista de 10 momentos secos
- [x] Fase 2. Referencias en `docs/referencias-116.md`
- [x] Fase 3. Base de movimiento, aspecto y estados
- [x] Fase 4. Los momentos, con prueba nueva `pruebas/movimiento.py` (Chromium y WebKit)
  - [x] Doble toque entre pantallas y cambios rápidos de pestaña: ya no envían ni pintan encima
  - [x] Pedido: foto que viaja, tamaños, mitades, carrito y «Deshacer» arreglado
  - [x] Panel: pedido a su nueva lista, agotado, precio confirmado en su sitio, indicador
  - [x] Carga: silueta a los 300 ms y botones que dicen que trabajan
  - [x] Pedido listo: las pizzas del pedido, una sola vez
- [x] Fase 5. Comprobar, quitar lo que sobra, pruebas y publicar
  - [x] «Después» grabado, dos GIF, prueba de quitar (tres animaciones fuera)
  - [x] recorrido.py Chromium 91 de 91; movimiento.py 74 de 74 en Chromium y WebKit, con y sin movimiento reducido, y 72 de 72 con procesador 4 veces más lento
  - [x] qa-carlos automático en 12 pantallas y 5 anchos: sin defectos en teléfono
- [x] Fase 6. `docs/movimiento-base.md`

## Los 10 momentos más secos (de más a menos notorio)
1. Carrito: «Deshacer» no responde al toque. El aviso queda fuera de la hoja, que lo bloquea, y además tapa el total.
2. Panel: el pedido que cambia de estado desaparece y la lista salta. No se ve a dónde fue.
3. Al agregar, la hoja se cierra y nada une la pizza con el carrito. El número y el total cambian de golpe.
4. Al eliminar en el carrito, el producto se borra de un cuadro a otro y la hoja encoge de golpe.
5. La ficha sube tapando todo y la foto de la lista no tiene relación con la de la ficha.
6. Mitad y mitad: la mitad sin foto se ve marrón oscura mientras carga, y cambiar un lado redibuja la pizza entera.
7. Panel: un precio guardado cambia callado. La confirmación sale lejos, abajo.
8. Menú, datos, resumen y listo saltan de uno a otro, y el final no se distingue de cualquier pantalla.
9. El precio del botón y el total cambian de golpe al tocar tamaño, extra o cantidad.
10. Barra del panel, categorías, pestañas y filtros: la marca aparece en el lugar nuevo sin moverse.
