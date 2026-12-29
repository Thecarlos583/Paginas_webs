# Base de movimiento para apps

Para llevarla a otra app se copian `js/mover.js`, las funciones de tiempos y hojas de `js/util.js` y los bloques de `css/base.css` que se nombran abajo. Lo único que cambia de una app a otra son los colores.

## Las tres reglas
1. El dato y el texto cambian primero. El movimiento va encima y nunca frena un toque.
2. Solo se mueven `transform`, `opacity` y `clip-path`. Nada queda escondido esperando que alguien baje.
3. Todo se puede interrumpir: tocar, cerrar o volver atrás a medio camino deja la pantalla donde debe quedar.

## Variables (`css/base.css`, `:root`)

```css
--rapido:140ms;  /* responder a un toque, cifras */
--normal:220ms;  /* cambiar algo de lugar o de tamaño */
--panel:340ms;   /* hojas y cosas que viajan */
--sale:cubic-bezier(.23,1,.32,1);    /* lo que responde o entra */
--mueve:cubic-bezier(.77,0,.175,1);  /* lo que ya estaba y cambia */
--hoja:cubic-bezier(.32,.72,0,1);    /* hojas */
--r1:12px; --r2:16px; --r3:20px;     /* esquinas: control, tarjeta, hoja */
--sombra-foto; --sombra-alta;        /* lo apoyado y lo que flota */
```

Los colores que sí cambian: `--fondo`, `--tinta`, `--marca`, `--sobre-marca`, `--acento`, `--sobre-acento`. Llegan de `js/tema.js`.
`js/util.js` lee estos mismos tiempos con `dur('panel')` y `cur('hoja')`, así que cada número está escrito una sola vez.

## Cada momento

| Momento | Qué se mueve | Tiempo y curva | Dónde está |
|---|---|---|---|
| Tocar un botón, fila o ficha | Se encoge un poco mientras el dedo está puesto | `--rapido`, `--sale` | `:active` en cada CSS |
| Cifra que cambia (total, contador) | El texto nuevo ya está puesto y entra desde arriba si baja, desde abajo si sube | `--rapido`, `--sale` | `cifra()` en `mover.js`, atributo `data-cifra` |
| Abrir un producto | La foto de la lista llega a su lugar en la hoja, al ritmo de la hoja | `--panel`, `--hoja` | `llegaFoto()` en `mover.js`, `abrirFicha()` en `piezas.js` |
| Cambiar de tamaño | La pizza crece o encoge a escala real y se corta | `--normal`, `--mueve` | `.pz-disco` y `.pz-cortes` en `base.css`, `tam()` en `pizza.js` |
| Cambiar una mitad | Solo la mitad que cambió, por su lado | `--normal`, `--sale` | `poner()` en `pizza.js` |
| Agregar | Una copia de la foto va al botón del pedido, con camino curvo, y el botón la recibe | `--panel`; el botón, `--normal` | `alPedido()` en `mover.js`, `agregarRapido()` en `piezas.js` |
| Hoja que sube o baja | Sube entera; al cerrar deja de bloquear en el acto | Sube `--panel`, baja `--normal`, `--hoja` | `.hoja` en `base.css`, `hoja()` en `util.js` |
| Quitar de una lista y deshacer | Los demás cierran o abren el espacio a la vez | `--normal`, `--sale` | `tomar()` y `acomodar()` en `mover.js` |
| Pasar de una pantalla a otra | La nueva entra 28 px por el lado al que se va | `--normal`, `--sale` | `entra()` en `mover.js` |
| Pasar de una página a otra | Fundido corto; la barra y la franja se quedan quietas | `--rapido` | `@view-transition` en `base.css` |
| Pestaña o categoría activa | Una sola marca que se desliza | `--normal`, `--sale` | `.p-ind` en `panel.css`, `marcador()` en `mover.js` |
| Pedido que cambia de estado | La tarjeta va a la pestaña de su nueva lista y los demás suben. Si otra app tapó la pantalla, se ve al volver | `--panel` | `aSuLista()` en `mover.js`, `ver()` en `panel.js` |
| Agotado | El interruptor y la foto apagada cambian en el toque; se guarda después | `--normal` | `[data-agota]` en `panel.js` y `panel.css` |
| Precio guardado | Una marca en el mismo botón que se tocó, 1,9 s | Entra `--normal` | `guardado()` en `panel.js` |
| Aviso con «Deshacer» | Entra desde abajo. Si hay una hoja abierta, va dentro de ella | `--normal`; sale en `--rapido` | `aviso()` en `util.js` |
| Carga | Nada en los primeros 300 ms; después, la silueta de lo que viene | Sin animación | `main:empty::before` en `base.css` y `panel.css` |
| Botón que trabaja | Se bloquea en el toque y a los 300 ms dice qué está haciendo | Sin inventar esperas | `ocupar()` en `util.js` |
| Pedido listo | Entran las pizzas de ese pedido y se cortan. Una sola vez por pedido | `--panel` y 80 ms entre una y otra | `servir()` en `pedido.js` |

En el sitio público la pizza de la portada usa `--talla:.8s` (`css/sitio.css`). Es una escena para mirar; en las pantallas de trabajo no va.

## Lo que hace que se sienta firme
- `renovar()` en `mover.js` actualiza la pantalla en su sitio en vez de volver a crearla: conserva fotos, foco e interruptores a medio camino. Las listas necesitan `data-id`, `data-item`, `data-prod` o `data-ped`.
- `enTurno()` en `util.js` pinta las pantallas de a una y en orden. Sin eso, cambiar rápido de pestaña podía dejar la pantalla anterior encima de la nueva.
- `soltarToque()` y la guarda dentro de `hoja()` descartan el segundo toque de un doble toque cuando la pantalla cambió debajo del dedo.
- Las copias que viajan son `popover` para ir por encima de las hojas, no reciben toques y hay tres como máximo.
- Al cerrar un `<dialog>`, la clase que lo hace bajar va antes de `close()`. Al revés desaparece de golpe, porque `close()` lo oculta en el acto.
- `overflow-x:clip` en `html` y en `body`: sin eso, una pantalla que entra de lado ensancha la página un momento en el teléfono.
- En movimiento reducido la espera de 300 ms de la silueta se mantiene: es un tiempo de carga, no una animación.
- Un aviso puesto fuera de un `<dialog>` modal se ve, pero no se puede tocar. Por eso va dentro.

## Lo que se probó y se quitó
- El salto de la pestaña al recibir un pedido en el panel. Se confirma decenas de veces al día y el número ya cambia.
- La entrada de lado en la pantalla de pedido listo. Competía con las pizzas, que son la entrada.
- El movimiento en los nombres de las dos mitades. La pizza y el precio ya responden; el nombre solo tiene que leerse.

## Movimiento reducido
`dur()` devuelve 0 y `anima()` no hace nada: todo queda en su sitio final en el mismo toque. En `base.css` se apagan además las transiciones de CSS.

## Cómo se comprueba
`python pruebas/movimiento.py [chromium|webkit] [lento] [quieto]`. Toca dos veces, toca seis, cierra y vuelve atrás a medio camino y revisa que no quede nada duplicado, perdido ni tapado.
