# Módulo: panel de seguimiento de contactos

Base reutilizable para cualquier negocio que recibe muchas consultas por WhatsApp y llamadas (salones de fiestas, posadas, agencias, estudios). Primera versión: Salón de Fiestas D'Galance (prompt 85).

No es un bot: es una aplicación web para el teléfono que la dueña usa sola. HTML, CSS y JS sin librerías; gráficos con CSS y SVG.

## Pantallas

1. **Hoy:** a quién le toca escribir o llamar, con WhatsApp y mensaje ya escrito, Hecho y Posponer. Escena firma: **la mesa del día** (un puesto por persona; al marcar Hecho se sirve el plato; mesa completa cierra el anillo dorado).
2. **Contactos:** buscador, filtros por estado y por tipo de evento (quedan en la dirección, `#contactos/estado=cotizado&tipo=quince`), ficha con estado, próximo seguimiento, notas y mensajes rápidos. Agregar contacto con **cronómetro de carga** (novedad: muestra en cuántos segundos se guardó, meta 15 s).
3. **Llamadas:** se anotan a mano (recibida o hecha, resultado, nota). Si el nombre no existe, crea el contacto.
4. **Resumen del mes:** total, barras por tipo de evento, cotizado y confirmado, sin seguimiento (con «Ver quiénes»), origen y llamadas. Flechas para cambiar de mes.
5. **Mensajes rápidos:** copiar, abrir en WhatsApp, editar, agregar y borrar.

Sin etiquetas de temperatura (nada de «caliente», «tibio» o «frío»): solo los estados del negocio y «Último contacto: hace N días». Pedido de Carlos.

## Cómo se usa con otro negocio

1. Copiar `configs/dgalance.json` a `configs/<negocio>.json` y cambiar: `id`, `carpeta`, `prompt`, nombre, zona, colores, letras, tipos de evento, orígenes, estados, mensajes de seguimiento, mensajes rápidos, resultados de llamada y datos de ejemplo.
2. `python armar.py <negocio>` (marca de build automática `<prompt>-AAAAMMDD-HHMM`, o `--build`).
3. Sale en `Paginas_webs/<carpeta>/` (index.html, panel.css, panel.js, config.js). No se edita la salida: se edita `base/` o el JSON y se vuelve a armar.

## Datos

- Vista previa (`vistaPrevia: true`, `whatsappEjemplo`): los contactos de ejemplo se generan cada día, relativos a la fecha de hoy, y todos los WhatsApp van al número de ejemplo.
- Los cambios se guardan en `localStorage` del teléfono (con try/catch; si falla, funcionan en la sesión). Nada va a un servidor.
- Para un cliente real haría falta guardar en la nube (Supabase o Sheets) y quitar `whatsappEjemplo` para que cada botón abra el chat de la persona. No está hecho.
