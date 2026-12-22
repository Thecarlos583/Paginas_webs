# Mansión La Faraona: paquete para hosting (prompt 88)
- Script repetible: herramientas/faraona-hosting/preparar_hosting.py (genera Descargas\faraona-hosting: sitio, zip, htaccess-nuevo.txt, LEEME-subir.md).
- Zip 16,6 MB, 35 páginas, rastros 0. Se quita noindex y la línea "Vista previa"; se excluye afiliados.html (demo con datos de ejemplo, sin enlaces desde otras páginas) y DESIGN.md.
- Subida a mansionlafaraona.com: hecha (ver abajo).
- Antes de reemplazar: revisar si /login y /miembros dependen de archivos en public_html.
- Revertir repo: git tag antes-de-88.

## Prompt 91 (21-12-2026): punto medio de claridad
Hecho: fotos sin velo claro (portada del teléfono con la foto limpia arriba; en computadora degradado verde solo detrás del texto), encabezados, pie y algunas bandas en verde profundo, fotos más grandes en habitaciones, accesos e instalaciones, y arreglo del menú que se montaba sobre el nombre desde 1440 px. Sin cambios de textos ni de orden; afiliados.html sin tocar. Zip regenerado.
Falta: que el Sr. Richard diga si le gusta; Regresar: etiqueta antes-de-91.

## 21-12, noche: version del 91 PUBLICADA en mansionlafaraona.com
- Respaldo previo de public_html: Descargas\faraona-hosting\respaldo-21-12\respaldo-web-21-12.zip (tambien en la carpeta home del hosting).
- Como se sube: el dueno de la sesion entra a cPanel en Chrome; se suben las partes de menos de 10 MB a la carpeta home (fuera de public_html) y se extraen sobre public_html. No se borra nada ni se toca .htaccess.
- Comprobado: 35 paginas en v=8, 118 archivos de faraona-assets sin 404, portada y paginas internas en 375 px y computadora.
- Quedan en la carpeta home del hosting: parte-21-12-1/2/3.zip y el respaldo.
- Falta: respuesta del Sr. Richard.

## 21-12, noche: cambio 92 (video, instalaciones sin efecto al bajar, fotos resaltadas)
- El Sr. Richard usa Windows 7: todo debe funcionar en Chrome 109.
- En GitHub Pages: publicado. En mansionlafaraona.com: PENDIENTE, la sesión de cPanel estaba cerrada.
- Para subirlo (con la sesión de cPanel ya iniciada): respaldar public_html, subir `parte-92-1.zip` y `parte-92-2.zip` (Descargas\faraona-hosting) a la carpeta home, extraer sobre public_html sin borrar nada y comprobar sin 404.
- Las fotos llevan ?v=9 porque el hosting las guarda 7 días.
- Regresar: etiqueta antes-de-92.

## 21-12, noche: cambio 98 (promociones de Navidad y fin de año)
- Publicado en GitHub Pages: sección «Promociones de temporada» en el Inicio (Nochebuena, Navidad 2026, Full Day Corporativo, Fin de Año), flyers con «Ver flyer», página plan-navidad-2026, botón «Ver el complejo desde el aire» en Quiénes somos, foto mejor de la piscina en el plan Básico y fotos chicas sin estirar en computadora.
- En mansionlafaraona.com: PENDIENTE (incluye también el cambio 92). Respaldar public_html, subir `parte-98-1.zip` y `parte-98-2.zip` (Descargas/faraona-hosting; reemplazan a las parte-92) a la carpeta home, extraer sobre public_html sin borrar nada y comprobar sin 404.
- Falta: 2 promociones que no llegaron, confirmar precio 45$ frente a Ref. 38 y el WhatsApp 0412. Después del 25-12 quitar Nochebuena.
- Regresar: etiqueta antes-de-98.
