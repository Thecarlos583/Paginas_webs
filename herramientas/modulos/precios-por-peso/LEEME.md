# Módulo precios-por-peso

Productos que se venden por kilo (mariscos, carne, queso, frutas, granos), con temporada opcional y una lista de pedido que arma el mensaje de WhatsApp. Sin dependencias, JS clásico.

## Piezas
- `precios-por-peso.js` y `precios-por-peso.css`: fichas, píldora "Mi pedido" y hoja con la lista (se guarda en el navegador y sobrevive al cambiar de página).
- `precios_por_peso.py`: lo usa el generador de la web para escribir el HTML (`fichas`, `aviso`, `pedido`, `copiar_assets`).
- `precios.ejemplo.json`: formato del archivo de precios. `pruebas/nucleo.test.js`: prueba del cálculo y del mensaje (`node pruebas/nucleo.test.js`).

## Cómo se usa en otra web
1. Copiar `precios.ejemplo.json` a la carpeta de la web como `precios.json` y llenarlo.
2. En el generador: importar `precios_por_peso`, poner `pp.fichas(...)` donde van las fichas y `pp.pedido(...)` en TODAS las páginas, enlazar el css y el js, y `pp.copiar_assets(...)`.
3. Los precios se escriben en el HTML al generar y el js los vuelve a leer de `precios.json` al abrir la página.

## Cambiar precios (sin tocar código)
- Editar `precios.json`: `precio` de cada producto, `actualizado` (fecha AAAA-MM-DD, sale como "Precios actualizados el ...") y subir el archivo.
- Temporada: un solo interruptor, `"temporada": "alta"` o `"baja"`. Los productos con `temporadas: {alta, baja}` cambian de precio; `null` o sin precio muestra "Precio por confirmar" y no suma al total.

Usado en: Restaurant Yaneth J&H (vista-previa/restaurant-yaneth-gzgk).
