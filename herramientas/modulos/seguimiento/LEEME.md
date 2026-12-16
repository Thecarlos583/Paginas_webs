# Módulo: panel de seguimiento de contactos

Base reutilizable para cualquier negocio que recibe muchas consultas por WhatsApp y llamadas (salones de fiestas, posadas, agencias, estudios). Primera versión: Salón de Fiestas D'Galance (prompt 85).

No es un bot: es una aplicación web para el teléfono que la dueña usa sola. HTML, CSS y JS sin librerías; gráficos con CSS y SVG.

## Pantallas

1. **Hoy:** a quién le toca escribir o llamar, con WhatsApp y mensaje ya escrito, Hecho y Posponer. Escena firma: **la mesa del día** (un puesto por persona; al marcar Hecho se sirve el plato; mesa completa cierra el anillo dorado).
2. **Contactos:** buscador, filtros por estado y por tipo de evento (quedan en la dirección, `#contactos/estado=cotizado&tipo=quince`), ficha con estado, próximo seguimiento, notas y mensajes rápidos. Agregar contacto con **cronómetro de carga** (novedad: muestra en cuántos segundos se guardó, meta 15 s).
3. **Llamadas:** se anotan a mano (recibida o hecha, resultado, nota). Si el nombre no existe, crea el contacto.
4. **Analítica de contactos** (la pantalla fuerte; en la ruta sigue siendo `#resumen`). Flechas de mes (abre en el último mes completo) y comparación con el anterior:
   - Lectura del mes en 1 o 2 frases, por **reglas fijas, no IA** (`lectura()` en panel.js): tipo con más contactos contra el que más confirma, y lo mismo por origen. Solo dice «pero X confirma más» si la diferencia es de 5 puntos o más (si no, «confirman parecido»). No compara confirmaciones si en el mes hay menos de 5. De todo grupo con menos de 10 contactos dice que no se saca conclusión.
   - Personas que contactaron, con barras de los meses con datos (sin proyectar nada).
   - Embudo: contactaron, contestadas, cotizadas, en seguimiento y confirmadas (cada paso con % del total y % del paso anterior), más no siguieron. Usa `etapa` (hasta dónde llegó cada contacto: 0 a 4).
   - Por tipo de evento y por origen: contactos, confirmados y tasa, con marcas «Más contactos», «Confirma más» y «Menos de 10».
   - Tiempo de respuesta promedio al primer mensaje (`respuestaMin`, sin contar los que llegaron por llamada) en 4 tramos, y cuántos llevan más de 3 días sin respuesta o sin seguimiento, con «Ver quiénes» (`#contactos/mes=AAAA-MM&sinresp=1` o `&sin=1`).
   - Llamadas del mes.
   - Al marcar Hecho o cambiar el estado se actualizan `etapa` y, si era la primera respuesta, `respuestaMin`.
5. **Mensajes rápidos:** copiar, abrir en WhatsApp, editar, agregar y borrar.

Sin etiquetas de temperatura (nada de «caliente», «tibio» o «frío»): solo los estados del negocio y «Último contacto: hace N días». Pedido de Carlos.

## Cómo se usa con otro negocio

1. Copiar `configs/dgalance.json` a `configs/<negocio>.json` y cambiar: `id`, `carpeta`, `prompt`, nombre, zona, colores, letras, tipos de evento (con `plural` para la lectura: «los matrimonios»), orígenes (con `por`: «por referido»), estados, mensajes de seguimiento, mensajes rápidos, resultados de llamada y datos de ejemplo. `confirmaEjemplo` solo mueve los datos de ejemplo (cuánto confirma cada tipo u origen); con contactos reales no se usa.
2. `python armar.py <negocio>` (marca de build automática `<prompt>-AAAAMMDD-HHMM`, o `--build`).
3. Sale en `Paginas_webs/<carpeta>/` (index.html, panel.css, panel.js, config.js). No se edita la salida: se edita `base/` o el JSON y se vuelve a armar.

## Datos

- Vista previa (`vistaPrevia: true`, `whatsappEjemplo`): los contactos de ejemplo se generan cada día, relativos a la fecha de hoy, y todos los WhatsApp van al número de ejemplo.
- Los cambios se guardan en `localStorage` del teléfono (con try/catch; si falla, funcionan en la sesión). Nada va a un servidor.
- Para un cliente real haría falta guardar en la nube (Supabase o Sheets) y quitar `whatsappEjemplo` para que cada botón abra el chat de la persona. No está hecho.
