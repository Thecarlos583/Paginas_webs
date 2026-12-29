# Demostración para restaurantes (prompts 114 y 115)

Sitio web, menú con pedidos y panel, en HTML, CSS y JS sin compilar. Un restaurante por archivo de `negocios/`.
Publicada en https://thecarlos583.github.io/Paginas_webs/demo-restaurantes/recorrido.html?negocio=pys

| Pantalla | Archivo |
|---|---|
| Recorrido para el dueño | `recorrido.html` |
| Sitio | `index`, `promociones`, `nosotros`, `ubicacion` (`js/sitio.js`) |
| Menú y pedido | `menu.html` (`js/pedido.js`) |
| Panel | `panel.html` (`js/panel.js`) |
| Enlace para otro restaurante | `crear-enlace.html` |

## Cómo se hace otro negocio
- Rápido: `crear-enlace.html` pone nombre, ciudad y colores sobre los datos de ejemplo.
- A la medida: copie `negocios/ejemplo.json`, cambie los datos y abra `?negocio=<archivo>`. Cada dato lleva `origen` (`confirmado`, `por confirmar`, `ejemplo`) y lo no confirmado se marca solo.
- Si cambia un JSON ya publicado, suba `semilla` en uno: vuelve a cargar los datos en los aparatos que ya la abrieron.

## Reglas de cobro
- Todo en centavos enteros. Mitad y mitad: la mitad más cara o el promedio, se escoge en el panel (medio centavo sube).
- Las promociones no se combinan con mitad y mitad. Los extras se cobran completos por pizza.
- Bolívares: se convierte el total en dólares una sola vez, con la tasa de ve.dolarapi.com. Cada pedido conserva sus precios y su tasa.

## Límites
- Guarda en el aparato (IndexedDB, una base por negocio). Un pedido hecho en otro teléfono no llega. Para un cliente real se reemplaza `js/datos.js`, el único archivo que lee y guarda.
- WhatsApp abre sin número. No cobra en línea.
- El asistente no se construyó ni se menciona.

## Publicar
`python marcar.py`, `node pruebas/dinero.mjs`, `python pruebas/recorrido.py` (con la carpeta servida en el puerto 8114), commit y push. Después, comprobar la marca con `curl`.

## Falta (lo tiene que decir el dueño)
Precios de hoy y si llevan IVA, cómo cobra la mitad y mitad, zonas y costo del delivery, formas de pago, datos de la sede de Ejido, historia, fotos propias y logo en buena calidad.
