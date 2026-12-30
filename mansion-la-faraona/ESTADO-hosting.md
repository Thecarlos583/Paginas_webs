# Mansión La Faraona: paquete para hosting (prompt 88)
- Script repetible: herramientas/faraona-hosting/preparar_hosting.py (genera Entregas\faraona\faraona-hosting: sitio, zip, htaccess-nuevo.txt, LEEME-subir.md).
- Zip 16,6 MB, 35 páginas, rastros 0. Se quita noindex y la línea "Vista previa"; se excluye afiliados.html (demo con datos de ejemplo, sin enlaces desde otras páginas) y DESIGN.md.
- Subida a mansionlafaraona.com: hecha (ver abajo).
- Antes de reemplazar: revisar si /login y /miembros dependen de archivos en public_html.
- Revertir repo: git tag antes-de-88.

## Prompt 91 (21-12-2026): punto medio de claridad
Hecho: fotos sin velo claro (portada del teléfono con la foto limpia arriba; en computadora degradado verde solo detrás del texto), encabezados, pie y algunas bandas en verde profundo, fotos más grandes en habitaciones, accesos e instalaciones, y arreglo del menú que se montaba sobre el nombre desde 1440 px. Sin cambios de textos ni de orden; afiliados.html sin tocar. Zip regenerado.
Falta: que el Sr. Richard diga si le gusta; Regresar: etiqueta antes-de-91.

## 21-12, noche: version del 91 PUBLICADA en mansionlafaraona.com
- Respaldo previo de public_html: Entregas\faraona\faraona-hosting\respaldo-21-12\respaldo-web-21-12.zip (tambien en la carpeta home del hosting).
- Como se sube: el dueno de la sesion entra a cPanel en Chrome; se suben las partes de menos de 10 MB a la carpeta home (fuera de public_html) y se extraen sobre public_html. No se borra nada ni se toca .htaccess.
- Comprobado: 35 paginas en v=8, 118 archivos de faraona-assets sin 404, portada y paginas internas en 375 px y computadora.
- Quedan en la carpeta home del hosting: parte-21-12-1/2/3.zip y el respaldo.
- Falta: respuesta del Sr. Richard.

## 21-12, noche: cambio 92 (video, instalaciones sin efecto al bajar, fotos resaltadas)
- El Sr. Richard usa Windows 7: todo debe funcionar en Chrome 109.
- En GitHub Pages: publicado. En mansionlafaraona.com: PENDIENTE, la sesión de cPanel estaba cerrada.
- Para subirlo (con la sesión de cPanel ya iniciada): respaldar public_html, subir `parte-92-1.zip` y `parte-92-2.zip` (Entregas\faraona\faraona-hosting) a la carpeta home, extraer sobre public_html sin borrar nada y comprobar sin 404.
- Las fotos llevan ?v=9 porque el hosting las guarda 7 días.
- Regresar: etiqueta antes-de-92.

## 21-12, noche: cambio 98 (promociones de Navidad y fin de año)
- Publicado en GitHub Pages: sección «Promociones de temporada» en el Inicio (Nochebuena, Navidad 2026, Full Day Corporativo, Fin de Año), flyers con «Ver flyer», página plan-navidad-2026, botón «Ver el complejo desde el aire» en Quiénes somos, foto mejor de la piscina en el plan Básico y fotos chicas sin estirar en computadora.
- En mansionlafaraona.com: PENDIENTE (incluye también el cambio 92). Respaldar public_html, subir `parte-98-1.zip` y `parte-98-2.zip` (Entregas/faraona/faraona-hosting; reemplazan a las parte-92) a la carpeta home, extraer sobre public_html sin borrar nada y comprobar sin 404.
- Falta: 2 promociones que no llegaron, confirmar precio 45$ frente a Ref. 38 y el WhatsApp 0412. Después del 25-12 quitar Nochebuena.
- Regresar: etiqueta antes-de-98.

## 21-12, noche: cambios 92 y 98 PUBLICADOS en mansionlafaraona.com
- Respaldo previo de public_html en la carpeta home del hosting: `respaldo-web-21-12-antes-98.zip` (204,83 MB). El anterior `respaldo-web-21-12.zip` sigue intacto.
- Subidos `parte-98-1.zip` y `parte-98-2.zip` a la carpeta home y extraídos sobre public_html. No se borró nada ni se tocó .htaccess.
- Comprobado en el dominio: los 128 archivos de los zips idénticos byte a byte; 158 enlaces y archivos internos sin 404; /login y /miembros responden; Inicio (Promociones de temporada, flyers, video del aire) y plan-navidad-2026 en computadora y en ancho de 375 px.
- Las líneas «PENDIENTE» de arriba (92 y 98) quedan resueltas.
- Quedan en la carpeta home del hosting: las partes del 21-12 y del 98 y los dos respaldos.
- Falta: 2 promociones que no llegaron, confirmar precio 45$ frente a Ref. 38 y el WhatsApp 0412, respuesta del Sr. Richard. Después del 25-12 quitar Nochebuena.

## 22-12: cambio 99 (sonido e instalaciones que pasan solas)
- Quiénes somos: el recorrido arranca mudo y tiene botón «Activar sonido» / «Silenciar»; se calla al salir de pantalla, al abrir otro video o al cambiar de pestaña. El recorrido en grande y el aéreo se abren con su sonido original (el recorrido trae la música de su edición; el aéreo, voz y música).
- Instalaciones destacadas (solo en Inicio): franja que pasa sola, como la de destinos de YouTravel. Con el dedo, el primer toque muestra el detalle y el segundo abre la sección.
- Publicado en GitHub Pages. En mansionlafaraona.com: PENDIENTE. Respaldar public_html, subir las partes `parte-99-*.zip` (Entregas/faraona/faraona-hosting) a la carpeta home y extraer sobre public_html sin borrar nada.
- Falta: confirmar que la música del recorrido y la voz del video aéreo son las que el Sr. Richard quiere en la web.
- Regresar: etiqueta antes-de-99.

## 22-12: cambio 99 PUBLICADO en mansionlafaraona.com
- Respaldo previo de public_html en la carpeta home del hosting: `respaldo-web-22-12-antes-99.zip` (214,21 MB). Los dos anteriores siguen intactos.
- Subidos `parte-99-1.zip` y `parte-99-2.zip` a la carpeta home y extraídos sobre public_html. No se borró nada ni se tocó .htaccess.
- Comprobado en el dominio: los 40 archivos de los zips idénticos byte a byte; 158 enlaces y archivos internos sin 404; /login y /miembros responden; en computadora y en 375 px la franja de instalaciones pasa sola, «Activar sonido» suena y el video aéreo abre con sonido.
- La línea «PENDIENTE» del cambio 99 queda resuelta.
- Falta: que el Sr. Richard confirme la música del recorrido y la voz del video aéreo; 2 promociones que no llegaron, precio 45$ frente a Ref. 38 y WhatsApp 0412. Después del 25-12 quitar Nochebuena.

## 22-12: cambio 100 (precios con $ en lugar de Ref.)
- Toda la web muestra los precios como `$ N` (tablas, fichas, cotizador, mensajes de WhatsApp y condiciones). El «45$» del Full Day Corporativo pasó a `$ 45`. No cambió ninguna cifra ni unidad. Flyers sin tocar; afiliados.html sin tocar.
- Publicado en GitHub Pages y en mansionlafaraona.com (22-12). Respaldo en la carpeta home del hosting: `respaldo-web-22-12-antes-100.zip` (los 37 archivos sobrescritos). Subido `parte-100-1.zip` y extraído sobre public_html, sin borrar nada ni tocar .htaccess. Comprobado: 37 archivos idénticos byte a byte, 157 enlaces sin 404, /login y /miembros responden, sin «Ref.» de precio.
- Precio 38 frente a 45: el 38 era el «Full Day navideño» del catálogo (mismo id full-day-navideno); el cambio 98 lo reemplazó por el flyer «Full Day Corporativo Navideño» a 45. El 38 ya no aparece en la web. Falta que se confirme.
- Regresar: etiqueta antes-de-precios-dolar.

## 22-12: cambios 101 y 102 (dos números y dos Full Day navideños) PUBLICADOS en GitHub Pages y en el dominio
- Son dos planes distintos (lo aclaró Carlos). «Full Day navideño», $ 38 por persona, vuelve a `plan-full-day-navideno.html` con el texto de antes del 98. «Full Day Corporativo Navideño», $ 45, con flyer, queda en `plan-full-day-corporativo.html` (Temporadas: `#full-day-corporativo`).
- Solo el Corporativo tiene dos botones de WhatsApp (0412 886 2006 y 0414 251 6392), en Inicio, Temporadas, su ficha y el cotizador al elegirlo.
- La foto vieja del $ 38 (`flyer-navidad`) no se restauró: es un flyer que dice «Full Day Corporativo». Se usa la foto de las mesas en la piscina.
- En el hosting: respaldo `respaldo-web-22-12-antes-102.zip`, subido y extraído `parte-102-1.zip`, sin borrar nada ni tocar .htaccess. Comprobado: 39 archivos idénticos, 158 enlaces sin 404, /login y /miembros responden, 375 px y computadora.
- Falta: que el Sr. Richard confirme que el 0412 tiene WhatsApp y qué foto quiere para el plan de $ 38.
- Regresar: etiquetas antes-de-dos-numeros (antes del 101 y 102).

## 22-12: cambio 103 (queda solo el Full Day de $ 45) PUBLICADO en GitHub Pages y en el dominio
- Por decisión de Carlos se quitó el «Full Day navideño» de $ 38 de toda la web. Queda el «Full Day Corporativo Navideño», $ 45, con flyer y dos WhatsApp. Anula lo anotado en 102 sobre dos planes.
- `plan-full-day-navideno.html` redirige a `plan-full-day-corporativo.html` (lo genera `redirigir()` en faraona.py); `temporadas.html#full-day-navideno` sigue llevando al Corporativo.
- En el hosting: respaldo `respaldo-web-22-12-antes-103.zip`, subido y extraído `parte-103-1.zip`, sin borrar nada ni tocar .htaccess. Comprobado: 39 archivos idénticos, 157 enlaces sin 404, sin ningún $ 38, /login y /miembros responden, 375 px y computadora.
- Falta: confirmar que el 0412 886 2006 tiene WhatsApp.
- Regresar: etiqueta antes-de-quitar-38.

## 22-12: cambio 104 (fotos del Inicio)
- Causa de la queja: en la portada un video de baja resolución (402 px en teléfono) se reproducía encima de la foto nítida y se veía borroso; en teléfono varias tarjetas cargaban la versión de 600 px; y las fotos llevaban nitidez y contraste añadidos sobre material ya procesado.
- Portada: foto aérea de la presentación (2324 px), sin video encima. Full Day, Eventos, Temporadas, Excursiones y 6 de las 9 instalaciones destacadas con fotos o recortes de mejor fuente, todos del lugar. Textos, orden y estructura iguales.
- Todas las fotos se exportan ahora limpias (sin nitidez ni contraste añadidos, calidad 84 a 90) y en 600, 1000 y 1600 px. Los videos de «El día» y el recorrido, menos comprimidos.
- Fotos y videos con ?v=14. En Inicio las fotos de la franja salen de `foto_riel` y las nuevas de `INICIO` (faraona_medios.py inicio).
- Siguen limitadas por el original: habitación, caney, tasca, toro mecánico y vista de habitaciones (menos de 520 px). Lista en Descargas\fotos-faraona-pedir-al-cliente.md.
- Regresar: etiqueta antes-de-fotos-inicio.

## 22-12: cambio 105 (material nuevo del Sr. Richard)
- El 104 se publicó en GitHub Pages pero no llegó al dominio (la sesión de cPanel estaba cerrada). El paquete del 105 lleva los dos cambios.
- Fuente: Descargas\fotos faraona 2 (10 fotos y 12 videos). 25 fotos nuevas y 11 videos nuevos o rehechos, a 1280 px o 720 px de ancho; todo en `MATERIAL` y `VIDEOS` de faraona_medios.py (`material` y `videos id,id`).
- Inicio: Full Day, Hospedaje, «El día» completo y 7 de las 9 instalaciones destacadas con material nuevo. El recorrido de Quiénes somos se armó con las tomas nuevas y conserva su sonido. El video desde el aire pasó de 360 a 720 px de ancho.
- Fotos que no correspondían, corregidas: una habitación salía acostada, el Full Night mostraba el salón en vez de la tasca, el video de la piscina de cascada mostraba la semiolímpica, y «Pool, futbolito...» mostraba una mesa de cartas (quedó sin foto).
- Las fotos apaisadas piden la versión grande según su caja (`pide()` en faraona.py). Fotos y videos con ?v=15, sin metadatos, H.264 con faststart.
- No se usaron: IMG_9146 (collage con letras y caras), IMG_9078 (el flyer tapa todas las fotos), y de IMG_8900 la boda y de IMG_9080 los brindis (no se sabe si son del lugar).
- Regresar: etiqueta antes-de-material-nuevo.
- GitHub Pages: publicado. En mansionlafaraona.com: PUBLICADO el 22-12-2026 (incluye también el cambio 104). Sirve ?v=15.
- Respaldo previo en la carpeta home del hosting: `respaldo-web-22-12-antes-105.zip` (215 MB, public_html completo). Partes 1 a 7 extraídas sobre public_html, sin borrar nada ni tocar .htaccess.
- Comprobado en el dominio: los 217 archivos de `lista-105.txt` idénticos a la copia local, 224 fotos, videos y páginas enlazadas sin 404, /login y /miembros responden, y Inicio, Instalaciones, Hospedaje, Eventos y Galería sin errores ni desborde a 375 y 1440 px. Sin probar en teléfono real.
