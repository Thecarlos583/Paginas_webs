# Módulo de documentos (panel administrativo)

Panel privado en `/admin` para que una agencia haga **cotización, proforma, comprobante de pago y voucher** con su mismo formato, los convierta uno en el siguiente con un toque y los mande en PDF por WhatsApp. Primer cliente: YouTravel (prompt 48e, 26-11-2026). Sirve igual para PF Travels y las próximas agencias: solo cambia la configuración.

Los PDF no llevan aviso de factura fiscal en el pie (48zd): solo el número y la página. La factura sigue en la forma libre o en lo que exija el SENIAT.

Gratis y sin tarjeta: Cloudflare Workers + D1 (plan Free). Nada de R2.

## Cómo funciona

```
navegador ──> dominio del cliente ──> Worker del cliente
                                       ├─ /admin              el panel (HTML corto + app.js + pdf.js + app.css)
                                       ├─ /api/admin/...      la API (sesión y rol en cada consulta)
                                       └─ todo lo demás        pasa tal cual al Worker de Novedades (o a los archivos de la web)
```

- **Se monta encima del Worker que ya tiene la web.** `clientes/<cliente>/worker.js` hace `conDocumentos(config, novedades)`: lo que no es `/admin` ni `/api/admin/` lo atiende el Worker de Novedades sin ningún cambio. Si la agencia no tiene Novedades, se pasa `null` y lo demás va a los archivos de la web (`env.ASSETS`).
- **Datos en D1** (`esquema.sql`): `usuarios`, `sesiones`, `intentos`, `clientes`, `documentos` (el contenido completo va en JSON en `datos`), `contadores` (numeración) y `ajustes` (modo demostración).
- **Numeración:** `COT-0001`, `PRO-0001`, `CP-0001`, `VOU-0001` (prefijos en la configuración; los formatos de la agencia usan fecha y correlativo, y el voucher de YouTravel `V-AAMMDD-NNN`). El número sale del contador en la misma transacción que el INSERT y la columna es UNIQUE: aunque dos personas guarden a la vez, nunca se repite (probado con 10 guardados simultáneos). Un documento anulado conserva su número.
- **La cadena:** cotización → "Convertir en proforma" → "Registrar pago" (sale el comprobante y el pago queda en la proforma) → "Emitir voucher". Cada documento guarda `origen_id` y `cadena_id`. Dos toques seguidos no crean dos documentos. Si se anula un comprobante, su pago sale de la proforma.
- **Lo que debe un cliente** = saldo de sus proformas activas.
- **El PDF se arma en el teléfono o la computadora** con pdfmake (texto real, se puede copiar, pesa ~80 KB). Letras TTF de Fontsource por jsDelivr. La vista previa la pinta pdf.js. Las librerías se cargan solo al abrir un documento; la primera vez tarda un poco más y después quedan en caché.
- **Compartir por WhatsApp:** en el teléfono abre la hoja de compartir del sistema con el PDF; en la computadora descarga el PDF y abre WhatsApp Web con el mensaje listo.
- **Respaldo:** botón "Descargar respaldo" (solo Administrador): un Excel con Clientes, Documentos, Renglones y Pagos (SheetJS por CDN).
- **Borrador en el equipo:** lo que se está llenando se guarda en `localStorage` mientras se escribe; si se cierra la página, al volver aparece "Recuperamos lo que dejó a medio llenar".

## Formatos de la agencia (48x, 5-12-2026)

Se activan por documento en `config.json` con `"formato": "agencia"`. Los documentos hechos antes conservan su diseño (solo los que tienen `datos.formato = 2` usan el nuevo). No hubo cambios de esquema en D1.

### Los modelos leídos

| Documento | Título | Campos en orden | Se repite |
|---|---|---|---|
| Cotización (3 hojas: Margarita, Canaima, Los Roques) | Presupuesto N° (AAMMDD-NNN), fecha de emisión | receptor (nombre, RIF/cédula/pasaporte, dirección, teléfono, condición de pago, forma de pago, condición de cotización); tabla Código / Concepto / PAX / Adulto / Niño / Total; NAC con itinerario (fecha, salida, llegada, equipaje); HTL (categoría, check-in, check-out, plan, habitación, descripción, incluye, no incluye); ACT; TRS; subtotales; total; plan de cuotas; condiciones; forma de pago y datos bancarios | membrete, receptor, bloques por código |
| Proforma | Proforma N° (AAMMDD-NN) | receptor; lista de pasajeros; paquete y vuelos; Código / Concepto / Cant / Unitario / USD; subtotal; conversión y tasa BCV; total USD y Bs.; solicitado por; orden de compra; aviso de sujeto a cambio | igual |
| Comprobante (4 hojas: terrestre, ferry, boletos, hotel) | Comprobante de pago N° (AAAAMMDD-NNN) | receptor; pasajeros con cédula y ticket; servicio; Cant / Unitario / USD; total pagado; conversión Bs. | igual |
| Voucher | Voucher de servicio paquetes turísticos | ya descrito abajo | membrete y logo |

- **"Comprobante o recibo":** el archivo trae un solo formato, así que es un solo documento con el título elegible (`documentos.comprobante.titulos`). Los `REC-` hechos antes siguen abriendo; ya no se crean nuevos.
- **Cotización unificada:** un solo formato con bloques que salen solo si se llenan (pasajeros, vuelos, hoteles, traslados, actividades). La estructura la marca la hoja de Los Roques.
- **No se incluyó:** el texto de franquicia de equipaje y de boleto que está fuera del área de impresión de la proforma y de la hoja "hotel", ni el comprobante y el recibo internos que van debajo de las facturas.
- **Errores vistos en los modelos:** fórmulas `#REF!` en la parte de factura; dos direcciones distintas (PB local B21-B y piso 1 local D-22; se usa B21-B); "5 días y 4 noches" con fechas de 3 noches (Canaima y Los Roques); voucher con salida anterior a la entrada y anticipo mayor que el total; vuelos de 2025 en un presupuesto de 2026; edad de niño 4-10 y 4-11 mezclada; actividades de Margarita dentro del presupuesto de Los Roques.

### Cómo funciona

- **Un viaje** es la cadena de documentos (`cadena_id`). Se llena una vez; desde cualquiera salen los demás con un botón (`/convertir` con `{a, hotel}`); un voucher por hotel; el comprobante sale con "Registrar pago".
- **Numeración:** `numero_fecha` (`AAMMDD` o `AAAAMMDD`) + `numero_cifras`; el correlativo sigue siendo el contador de cada tipo.
- **Condiciones** de los cuatro documentos: el Administrador las edita en Ajustes; cada documento guarda las suyas. **La cuenta bancaria se escribe ahí, nunca en `config.json` (el repo es público).**
- `/api/admin/previa` limpia y calcula sin guardar (paso "Revisar").

## Voucher de hotel, recibo, fichas y condiciones (48x)

- **Voucher** con `documentos.voucher.formato: "hotel"`: formato de la agencia (títulos en `etiquetas_voucher`, `estatus`, horas, `pagina: "LETTER"`, `prefijo: ""` y `numero_inicial`). Sin `voucher` en los datos (documentos viejos) se pinta con el formato genérico. Noches calculadas, salida posterior a la entrada, montos ocultos salvo el interruptor.
- **Recibo de pago** (`REC-`): desde cero o desde proforma o comprobante. Un abono ya registrado no se vuelve a descontar ni tiene dos recibos; un pago nuevo se suma a la proforma.
- **Fichas de hotel** (tabla `hoteles`): las crean y editan todos desde el panel. Iniciales en `clientes/<cliente>/semilla.sql`.
- **Condiciones del voucher:** plantillas (ver 48zg). Cada voucher guarda su propio texto.
- `demo.ps1` y `pasar-a-real.ps1` no borran fichas ni condiciones.
- **Base creada antes del 48x:** `instalar.ps1` y después, una vez, `migraciones/001-recibo.sql` (con copia previa: `wrangler d1 export`).

## Facturas internas, pendientes y viajes (48z)

- **Dos facturas** (`factura_servicio`, prefijo `FS`, y `factura_fee`, `FF`): se crean desde cualquier documento del viaje con los datos ya puestos; montos en dólares por la tasa BCV, salen en bolívares. Campos, orden y textos del Excel de la agencia (`etiquetas_factura`); página A4 vertical como su configuración de impresión (`factura_pagina`). IVA 8 % (boletos) y 16 % (fee), editable por renglón; 0 sale como exento. Una activa por viaje y tipo: para rehacerla, se anula (la excepción es la Factura 1 de otra aerolínea, 48zw). Número inicial en Ajustes (Administrador).
- **Inicio:** saldos por cobrar, cotizaciones que vencen en 3 días y salidas confirmadas en 15 días.
- **Estado del viaje** (`src/viaje.js`): cotizado, confirmado, pagado, viajó o anulado. Sale solo de los documentos; se puede fijar a mano (tabla `viajes`).
- **Asesor:** ve solo sus documentos y los clientes que registró o a los que les hizo documentos.
- **Base creada antes del 48z:** `instalar.ps1` y después, una vez, `migraciones/002-facturas.sql` (con copia previa).

## Boletos, tasa, pasajero por vuelo y factura por aerolínea (48za, 7-12-2026)

- **Boletos:** sin noches y regreso opcional. "Incluye" sale de los vuelos (ida y vuelta, solo ida o, si unos regresan y otros no, "lo especificado arriba"); se cambia con un toque y solo lo elegido a mano se conserva al editar (`datos.boleto_manual`). La regla está en `src/boletos.js` y repetida en `cliente/app.js`.
- **Actualizar tasa** (proforma): mismo número y emisión. Cada cambio guarda cómo estaba en la tabla `versiones` (ahí se vuelve a ver ese PDF); va en el respaldo (hoja Tasas).
- **Pasajero por vuelo:** cada pasajero tiene `id` y cada vuelo una lista `pax` (vacía = todos). El PDF ordena el itinerario por pasajero; quienes vuelan lo mismo comparten encabezado.
- **Facturas:** si el viaje tiene vuelos, "Generar facturas" arma un bloque por aerolínea (se puede pasar un pasajero de bloque), reparte el precio de la proforma y crea una factura de proveedor por aerolínea y una sola del fee (precio por pasajero). Sin vuelos, siguen los dos botones del 48z.
- **Una hoja:** presupuesto, proforma y comprobante se compactan solos si se pasan; queda la versión de menos hojas.
- **Pruebas de la lógica:** `node --test pruebas/boletos.test.mjs`.
- **Base creada antes del 48za:** correr `instalar.ps1` (crea `versiones`, no borra nada) antes de publicar.

## Las dos facturas del Excel, comparadas (48zb)

Van en la misma hoja, una encima de la otra, con corte de página entre las dos (filas 18 a 46 y 67 a 97). A4 vertical, sin título ni número: se imprimen sobre la forma libre. No hay filas ocultas.

| Orden | Factura del proveedor (arriba) | Factura de cargos por fee (abajo) |
|---|---|---|
| 1 | Fecha de emisión y datos del receptor (nombre, RIF, dirección, teléfono, forma y condición de pago) | Igual, tomados de la de arriba |
| 2 | Código, concepto, alícuota o (E), cantidad, precio unitario, monto en Bs. | Mismas columnas |
| 3 | NAC "Boleto Nº" y TAX "Tasas y Otros Impuestos Aéreos" por pasajero | SEBN, EIVA, MGDS y GAYT, con "FACT Nº" en el primer renglón |
| 4 | Pax | Pax |
| 5 | Rutas, itinerario y Dom/Tlf | **No los lleva** (`sin_viaje: true`) |
| 6 | Tasa cambiaria BCV | Igual |
| 7 | "Ventas por Cuentas de Terceros con", RIF y nota del Art. 10 de la Ley IVA | **No los lleva** |
| 8 | Sub-total, IVA 8 % sobre base, exento, total en Bs. | Sub-total, IVA 16 % sobre base, exento, total en Bs. |

Debajo (filas 107 a 151), fuera del área de impresión, hay un comprobante y un recibo de pago internos con casillas de forma de pago. No son facturas y no se hicieron.

## Ajustes de la Sra. Patricia (48zc, 8-12-2026)

- **Ticket electrónico:** opcional, por vuelo y por pasajero (`vuelos[].tickets = {idPasajero: ticket}`). El interruptor `mostrarTicket` de cada documento en `config.json` decide si sale (cotización apagado, los demás encendidos). La columna solo aparece si hay algún ticket escrito. Se conserva al convertir un documento en otro. Las facturas lo toman de los vuelos de cada aerolínea.
- **Montos:** selector «Un solo renglón con el total» / «Desglosar» (`datos.modo_montos`). Cada modo guarda lo suyo mientras se edita; siempre se puede agregar renglón.
- **WhatsApp:** hoja de confirmación con nombre, número y mensaje editables; «Enviar a este número» y «Elegir otro contacto» (`wa.me/?text=`). En el teléfono se abre la hoja de compartir con el PDF. La ficha del cliente tiene «Persona de contacto» (columna `contacto`).
- **Tipo de habitación (48zc-b, 9-12):** un solo selector (Sencilla, Doble, Triple, Cuádruple, Junior suite, Suite y Otro; «Otro» abre un campo de texto). Reemplaza a la categoría y a la acomodación aparte. La lista se edita en `config.json > listas.habitaciones` (debe conservar «Otro» al final). Se guarda en `habitacion`. Los documentos viejos no se reescriben: una categoría vieja (Estándar, Superior...) se ve en «Otro» al abrirlos y sale igual al imprimir; si traen `acomodacion`, sigue saliendo con su etiqueta «Acomodación».
- **Plan de cuotas:** inicial y resto se calculan solos (dólares y bolívares si hay tasa), suman el total exacto al centavo y salen en el documento.
- **Clientes:** búsqueda por RIF o cédula al escribirla (sin importar guiones o puntos) y botón «Importar desde Excel o CSV» (solo Administrador).
- **Nueva factura** en el inicio: Factura 1 (servicio del proveedor) y Factura 2 (fee). Sin viaje queda como documento suelto.

### Importar clientes para otra agencia

1. Clientes, «Importar desde Excel o CSV». La primera fila del archivo lleva los títulos de las columnas.
2. Asignar cada columna (RIF o cédula, nombre, dirección, teléfono, correo, persona de contacto). Se adivinan por el título.
3. Elegir si los RIF ya guardados se omiten o se actualizan, tocar «Revisar antes de importar» y después «Importar ahora».
4. El archivo se lee en el equipo (SheetJS) y viaja por tandas de 100 filas solo a la base D1. Se omiten filas sin RIF, sin nombre o repetidas dentro del archivo, y la lista sale al final con el número de fila. Nada de esos datos va al repo.
- **Base creada antes del 48zc:** correr una vez `migraciones/004-contacto.sql` (con copia previa: `wrangler d1 export`).

## Seguro de viaje y eSIM (48zd, 8-12-2026)

- **Dos secciones nuevas** en el paso Servicios, después de Actividades por día: «Seguro de viaje» (+ Agregar seguro) y «eSIM» (+ Agregar eSIM). Cada una sale en los PDF solo si tiene datos.
- **Se apagan o encienden por agencia** en `config.json`: `"secciones": {"seguro": true, "esim": true}`. Sin la clave `secciones`, no aparecen (YouTravel las tiene encendidas). Solo hay que cambiar eso; no hay otra instalación.
- **Seguro** (`datos.seguros[]`): aseguradora (lo único obligatorio), plan o cobertura, destino o región, desde, hasta (los días de cobertura se calculan solos, contando ambos extremos), pasajeros cubiertos (se eligen de la lista del documento; sin marcar es de todos), número de póliza o voucher, monto y notas.
- **eSIM** (`datos.esims[]`): proveedor (obligatorio), país o región, datos incluidos, días de vigencia, fecha de activación, pasajeros, código o número de la eSIM, monto y notas.
- **Póliza y código = como el ticket:** salen solo donde `mostrarTicket` del tipo de documento lo permite (en YouTravel, no en la cotización; sí en proforma, comprobante y voucher). El interruptor es el mismo, no hay otro.
- **Dónde salen:** cotización, proforma y comprobante (con los códigos `SEG` y `SIM` de `codigos`, junto a su renglón de montos si lo hay) y voucher de hotel (bloques propios debajo de los datos del hotel). **No salen en las facturas** (FS y FF): esas siguen el Excel de la agencia, que solo lleva boletos y cargos de fee.
- **Monto:** es opcional y no suma solo al total. El botón «Pasar el monto al detalle de montos» agrega un renglón `SEG` o `SIM` con ese precio. El monto no se imprime aparte para no duplicar.
- **Se conservan** al convertir un documento en otro y al editar. «Copiar como cotización nueva» borra fechas, póliza y código.
- **Base de datos:** sin cambios. Todo va dentro del JSON de cada documento (como los traslados): no hay migración nueva.
- **Pruebas de la lógica:** `node --test pruebas/boletos.test.mjs pruebas/seguro-esim.test.mjs`.

## Actividades: casilla «Título» (48zc fase 8, 9-12-2026)

- En Actividades por día, el campo que antes se llamaba «Nombre» ahora se llama **«Título (nombre del tour)»**. Era lo mismo que la Sra. Patricia pide como título, así que no se duplicó: se guarda en el mismo dato (`nombre`) y los documentos viejos siguen igual.
- **Obligatorio al guardar:** una actividad con fecha o descripción pero sin título no deja guardar; el aviso dice cuál actividad falta y lleva a su casilla. Una actividad completamente vacía se ignora.
- **En el PDF** sale en negrita encima de la descripción, junto a la fecha, en cotización, proforma, comprobante y voucher de hotel (el voucher ahora también imprime las actividades, en una sección «Actividades por día»). Si una actividad vieja no tiene título, sale solo la fecha, sin línea vacía.
- Los textos no se interpretan como HTML: un título con `<script>` se ve como texto.
- Base de datos: sin cambios ni migración.

## Voucher de hospedaje o de paquete (48zg, 14-12-2026)

- **Tipo de voucher** (selector en «Datos del voucher»): `voucher.clase` = `hospedaje` o `paquete`. Cambia el título («Voucher de servicio hospedaje» o «Voucher de servicio paquetes turísticos»). Un voucher nuevo, también el que sale de una cotización, empieza en Hospedaje. Los guardados antes no tienen `clase` y se siguen viendo como paquete.
- **Número:** automático al guardar, `V-AAMMDD-NNN`, sobre el contador `voucher` de siempre. La `V` evita chocar con el número de la cotización (`AAMMDD-NNN`), porque la columna `numero` es única para todos los documentos. Configuración: `numero_letra`, `numero_fecha`, `numero_cifras`.
- **Cambiarlo a mano:** botón «Cambiar el número» en la vista del voucher guardado, con confirmación (`POST /api/admin/documentos/<id>/numero`). No acepta un número usado, uno que ya fue reemplazado, uno automático que aún no ha salido ni el formato de otro documento.
- **Campos en blanco:** en el PDF no salen (localizador, asesor, estatus, horas y demás opcionales) y lo de abajo sube. Huésped, hotel y fechas son obligatorios: el panel avisa antes de guardar.
- **Plantillas de condiciones:** General (la de entrada), «Hotel, política completa» (usa `voucher.condiciones` y `notas_destacadas`), «Hotel de ciudad» y «Todo incluido» (vacías hasta que la agencia mande el texto; vacías no imprimen nada). El texto se copia al voucher y se puede cambiar solo para él; «Volver al texto de la plantilla» lo repone. Crear, guardar y borrar plantillas es solo del Administrador (Ajustes); las cuatro de base no se borran. Se guardan en `ajustes`, clave `plantillas_voucher`: sin migración.
- **Segunda hoja:** si las condiciones no caben, la hoja siguiente repite el membrete.
- **Falta:** el texto completo de las condiciones generales (hoy solo la línea del cobro por gastos administrativos) y los textos de ciudad y todo incluido.

## Aerolíneas y ciudades con sigla (48zl, 15-12-2026)

- **Pedido de la Sra. Patricia:** que se vayan guardando las aerolíneas y las ciudades con su sigla (Laser Airlines QL, Caracas CCS, Barquisimeto BRM...).
- **Dónde se guardan:** tabla `ajustes`, claves `catalogo_aerolineas` (nombre + código de 2 caracteres) y `catalogo_ciudades` (nombre + código de 3 letras), como las plantillas del voucher. **Sin migración.** Compartidos por todos los usuarios del panel. Mientras nadie los toque se usa la siembra de `src/catalogos.js`; al primer cambio se guarda la lista completa y manda lo guardado. `demo.ps1` y `pasar-a-real.ps1` no los borran.
- **API** (`/api/admin/catalogos`): `GET` (cualquier usuario), `POST {tipo, nombre, codigo}` (cualquier usuario agrega; nunca pisa una entrada existente: una sigla o un nombre ya usado da aviso), `PUT {tipo, codigo_anterior, nombre, codigo}` y `DELETE ?tipo=&codigo=` (solo Administrador). `tipo` = `aerolineas` o `ciudades`. Las altas, cambios y borrados quedan en el registro.
- **En el vuelo** (cotización, proforma, comprobante): Aerolínea, Desde y Hasta sugieren por nombre o por sigla (hasta 6, filas de 52 px). Al elegir se llena el nombre y se guarda la sigla en el vuelo (`aerolinea_cod`, `origen_cod`, `destino_cod`). Si el nombre no está en la lista aparece una casilla chica «Sigla»; al escribirla y salir de la casilla se guarda en la lista compartida para la próxima vez. Dejarla en blanco está permitido (el vuelo sale sin sigla).
- **Los datos del documento no cambian:** `aerolinea`, `origen` y `destino` siguen siendo el nombre solo (de ahí salen los bloques por aerolínea de las facturas y el regreso de los boletos). La sigla va aparte; cambiar o borrar una entrada del catálogo nunca altera un documento hecho, y un documento viejo sin siglas se abre igual (al editarlo, si el nombre está en la lista, se le pone la sigla).
- **PDF:** en el itinerario de la cotización, proforma y comprobante sale «Caracas (CCS) - Barquisimeto (BRM)» y «Laser Airlines (QL) 1234», solo si el vuelo tiene sigla. **Las facturas (FS y FF) y la factura en papel preimpreso quedan como estaban**: ahí el itinerario es un texto apretado del Excel de la agencia y cabe justo.
- **Ajustes** (Administrador): «Aerolíneas y ciudades (siglas)», dos listas plegables con buscador, Agregar, Editar y Borrar.
- **Siembra:** solo códigos IATA seguros: 33 aerolíneas y 73 ciudades o aeropuertos (Venezuela, Caribe y las Américas, Europa, Turquía, Grecia y Medio Oriente). Donde una ciudad tiene varios aeropuertos se eligió el principal (Nueva York JFK, Londres LHR, París CDG, Roma FCO, Buenos Aires EZE); Barcelona y Valencia llevan el país en el nombre porque hay dos. Todo se edita en Ajustes.
- **Pruebas:** `node --test pruebas/*.test.mjs` (incluye `pruebas/catalogos.test.mjs`).

## Seguridad

- Usuario y contraseña. Contraseñas con PBKDF2-SHA256 (100 000 iteraciones, el máximo de Workers) y sal propia. Nunca se guardan en claro.
- Sesión: cookie `doc_sesion` aleatoria (HttpOnly, Secure, SameSite=Strict) de 30 días; en D1 solo se guarda su SHA-256. Cambiar la contraseña o desactivar un usuario cierra sus sesiones.
- 5 intentos fallidos (por conexión y usuario) = 15 minutos de espera.
- Roles: **Administrador** ve todo, crea usuarios y descarga el respaldo. **Asesor** hace documentos y ve solo los suyos (un documento ajeno le responde "no existe"). Tampoco ve ni edita los clientes de otro.
- Escrituras solo con la cabecera `x-panel: 1` y el mismo origen. Todo se limpia y se recorta en el servidor (`src/contenido.js`) y el panel pinta con `textContent`: nada de HTML ni scripts.
- `/admin` y `/api/admin/` llevan `X-Robots-Tag: noindex` y no están en el sitemap. El panel tiene Content-Security-Policy.
- **No hay secretos del Worker:** las contraseñas viven cifradas en D1. Las de la demo y la del cliente quedan en `%USERPROFILE%\secretos\` (fuera de OneDrive y del repo).

## Archivos

| Archivo | Qué es |
|---|---|
| `src/index.js` | `conDocumentos(config, siguiente)`: rutas `/admin` y `/api/admin/` |
| `src/api.js` | entrar, documentos, convertir, pagos, anular, clientes, usuarios, respaldo |
| `src/contenido.js` | limpia el contenido de un documento y calcula total, abonado y saldo |
| `src/util.js` | textos, fechas, contraseñas (PBKDF2), cookies |
| `src/panel.js` | el HTML del panel, el manifiesto (instalable) y las cabeceras |
| `src/cliente/app.js` | la interfaz (JS clásico) |
| `src/cliente/pdf.js` | arma el PDF (el formato) |
| `src/cliente/app.css` | estilos; colores y letras vienen de la configuración |
| `esquema.sql` | las tablas |
| `clientes/<cliente>/config.json` | **la configuración de la agencia** (ver abajo) |
| `clientes/<cliente>/worker.js` | la entrada del Worker del cliente |
| `instalar.ps1`, `demo.ps1`, `pasar-a-real.ps1` | crear tablas, modo demostración y modo real |
| `scripts/` | ayudantes (Node y SQL) de esos tres |

## Cambiarle el formato a una agencia (`clientes/<cliente>/config.json`)

- `agencia`: nombre, RIF (si está vacío no sale), dirección, teléfonos, correo, web, WhatsApp.
- `documentos.<tipo>`: `titulo` (lo único que cambia entre los cuatro), `prefijo` de la numeración, `validez_dias` (cotización), `montos` (si muestra la tabla de montos; el voucher no), `pagos` (abonos y saldo) y `condiciones` (la lista fija del pie).
- `etiquetas`: los **textos fijos** del formato (Cliente, Cédula o RIF, Destino, Incluye…). Cambiarlos aquí cambia el panel y el PDF a la vez.
- `listas`: lo que sale para marcar con un toque en Incluye y No incluye, y las opciones de régimen, traslados y métodos de pago.
- `panel`: logo claro, íconos, letras (`fuentes_url`, `f_tit`, `f_txt`) y colores (`c1`, `c2`, `c3` forman el degradado).
- `pdf`: logo en **PNG** (pdfmake no lee WebP), letras TTF y los colores del PDF.
- Cambios de **orden o de diseño** del PDF: `src/cliente/pdf.js` (función `armar`). Si una agencia necesita un orden distinto, agregar una opción a la configuración en vez de copiar el archivo.

Después de cambiar algo: publicar el Worker del cliente.

## Instalar en una agencia nueva

1. **Configuración:** copiar `clientes/youtravel/` a `clientes/<cliente>/` y cambiar `config.json`.
2. **Base D1:** `wrangler d1 create documentos-<cliente>` (gratis, sin tarjeta).
3. **Worker:**
   - Si ya tiene Novedades: en su `novedades/clientes/<cliente>/wrangler.jsonc` cambiar `main` a `../../../documentos/clientes/<cliente>/worker.js` y agregar, como en YouTravel, `"/admin", "/admin/*"` en `run_worker_first`, la regla `rules` de tipo Text para `**/cliente/*.js` y `**/cliente/*.css`, y el `d1_databases` con `binding: "DOCUMENTOS"`.
   - Si no tiene Novedades: crear `clientes/<cliente>/wrangler.jsonc` aquí (assets de la web, las mismas `rules` y `d1_databases`, `run_worker_first: ["/admin", "/admin/*", "/api/admin/*"]`) y en `worker.js` usar `conDocumentos(config, null)`.
4. **Tablas:** `.\instalar.ps1 <cliente>`
5. **Publicar** el Worker (YouTravel: `..\novedades\publicar.ps1 youtravel`).
6. **Demostración:** `.\demo.ps1 <cliente> -Url https://<dominio>` (borra todo, crea `demo` y una asesora de ejemplo, y carga datos de ejemplo por la API real). Las contraseñas quedan en `%USERPROFILE%\secretos\<cliente>-documentos-demo.txt`. Los datos de ejemplo de `scripts/d1.mjs` son de viajes; para otro rubro, cambiarlos ahí.
7. **Cuando pague (un solo comando):**
   ```
   .\pasar-a-real.ps1 <cliente> -Usuario patricia -Nombre "Patricia ..."
   ```
   Borra los datos y usuarios de ejemplo, reinicia la numeración en 0001, quita la franja de demostración y crea su usuario Administrador con una contraseña nueva (sale en pantalla y queda en `%USERPROFILE%\secretos\<cliente>-documentos.txt`). Ella crea a sus asesores desde Ajustes.

## Pruebas en la computadora

D1 local falla dentro de OneDrive, por eso la base de pruebas va en `%LOCALAPPDATA%\wrangler-local\<cliente>`:

```
cd ..\novedades
wrangler dev -c clientes\youtravel\wrangler.jsonc --persist-to "$env:LOCALAPPDATA\wrangler-local\youtravel"
cd ..\documentos
.\instalar.ps1 youtravel -Local
.\demo.ps1 youtravel -Local -Url http://127.0.0.1:8787
```

## Si algo falla con la base (recuperar D1)

- **Volver atrás en el tiempo (lo primero):** D1 guarda el historial de los últimos 7 días en el plan gratis.
  ```
  wrangler d1 time-travel info documentos-<cliente> --timestamp=2026-11-26T15:00:00Z -c <wrangler.jsonc>
  wrangler d1 time-travel restore documentos-<cliente> --timestamp=2026-11-26T15:00:00Z -c <wrangler.jsonc>
  ```
  Usar una hora de antes del problema (en UTC: hora de Venezuela + 4).
- **Copia completa en SQL:** `wrangler d1 export documentos-<cliente> --remote --output=respaldo.sql -c <wrangler.jsonc>` (guardarla fuera de OneDrive si tiene datos reales). Se restaura en una base nueva con `wrangler d1 execute <base> --remote --file=respaldo.sql`.
- **El Excel del botón "Descargar respaldo"** sirve para consultar y como última copia, pero no se vuelve a cargar solo.

## Límites del plan gratis (para toda la cuenta)

D1: 5 millones de filas leídas y 100 000 escritas por día, 5 GB. Workers: 100 000 peticiones por día. Un documento son unas 5 escrituras: sobra.

## Panel desactualizado en una pestaña abierta (48zh, 15-12-2026)
- Causa del caso real: el panel es una sola página; una pestaña o la app instalada que quedó abierta desde antes de publicar el 48zg siguió usando el JS viejo (título «paquetes turísticos», localizador en blanco, nombre de archivo sin «Voucher ») mientras el servidor ya numeraba como V-AAMMDD-NNN.
- Ahora cada respuesta de `/api/admin/*` trae `x-panel-version` (huella de app.js, pdf.js y app.css) y la página lleva `<meta name="panel-version">`. Si no coinciden: se recarga sola (una vez por minuto como máximo); si la persona está escribiendo un documento, sale una barra «Hay una versión nueva del panel» con botón «Actualizar ahora» y no deja generar el PDF hasta actualizar. También se revisa al volver a la pestaña. Los borradores están en el equipo, no se pierden.
- Un campo con solo espacios cuenta como vacío en el voucher impreso (localizador, estatus y los campos anchos).
- La marca `build` del HTML se cambia a mano en `src/panel.js` en cada publicación; la huella se calcula sola.

## Impresión: saltos de página, encabezado único y papel preimpreso (48zh2 y 48zi)

- **Saltos de página (48zh2):** en cotización, proforma y comprobante, el título de cada código (HTL, ACT, TRS...) va pegado solo a la *cabeza* del primer detalle (nombre y datos principales del hotel, título y primer párrafo de la actividad); la *cola* (descripción, incluye, dirección) puede seguir en la otra hoja. Antes iba pegado al detalle entero y, si no cabía, saltaba todo y quedaba un hueco. Actividades cortas, traslados, seguros y eSIM no se parten; las largas se cortan entre párrafos. Los totales van enteros y las notas, el aviso y las condiciones van aparte. El voucher también prueba el modo apretado para ganar una hoja.
- **Encabezado único (48zi):** una sola función `cabecera()` en `pdf.js` arma el membrete de todos los documentos (logo y, a la derecha, razón social, RIF/RTN/LIC, dirección fiscal, teléfonos y correo, con la barra de degradado). Los datos salen de `agencia` en `config.json` (`razon_social`, `registros`, `direccion_fiscal`, `telefonos_texto`, `correo`). La altura que se reserva en el voucher es `ALTO_CABECERA`. La factura en papel preimpreso no lleva encabezado.
- **Papel preimpreso (48zi):** en la vista de una factura, el interruptor «Imprimir en» elige «PDF completo» (como siempre) o «Papel preimpreso». En preimpreso el PDF que se imprime es de tamaño carta con la media carta adentro (48zs), no lleva logo, datos de la agencia, título ni número, y empieza en «Fecha de Emisión»; todo cabe en el área de 14 × 14 cm con letra de 6,8 a 7,8 pt. La elección y los ajustes se guardan en el navegador de cada equipo.
- **Papel de la impresora (48zs):** la impresora trabaja con papel carta aunque se le ponga la hoja de media carta. Por eso el PDF que se imprime es carta (`papel_impresora`: 21,59 × 27,94 cm) y la media carta va adentro, donde entra la hoja (`entrada`: `centro`, `izquierda` o `derecha`; en pantalla, «Ajustes de impresión» → «Por dónde entra la hoja en la impresora»). El contenido mide siempre 12,97 cm, igual que la vista en pantalla. Reemplaza al `extra_izq_cm` de 48zq, que angostaba la tabla, cortaba «Monto Total Bs.» y pasaba los totales a otra hoja. Los desplazamientos guardados antes en cada equipo vuelven a 0 una sola vez. Los números de factura y de control no se parten en dos renglones. Las flechas y símbolos pegados de un boleto salen como guion. La factura de proveedor cabe en una hoja hasta con 3 pasajeros (NAC y TAX de cada uno); desde 4 sale el aviso. Pruebas: `node --test pruebas/impresion-48zs.test.mjs`.
- **Medidas** (`factura_pagina.preimpresa` en `config.json`), 48zo: la hoja es **media carta vertical, 139,7 × 215,9 mm** (dato de Carlos; las notas a mano del escaneo, 14/15/20, no se tomaron por medidas). Se midió sobre el escaneo en proporción a ese tamaño: `ancho_cm` 13,97, `alto_cm` 21,59, `lados_cm` 0,5, `arriba_cm` 4,2 (el membrete termina cerca de 3,9 cm), `area_alto_cm` 14 (el recuadro de la imprenta empieza cerca de 19 cm, 88 % de la altura; quedan unos 0,8 cm de aire). `pie_arriba_cm` 19 y `pie_abajo_cm` 19,85 (solo dibujan el recuadro en la hoja de calibración) y `numeros.control` / `numeros.factura` con el punto donde empieza cada número (12,1 y 3,05 cm; 11,6 y 3,76 cm). El escaneo no tiene regla ni bordes de hoja claros, así que son medidas a confirmar con la hoja de calibración.
- **Números de factura y de control (48zo):** en modo preimpreso aparecen dos casillas, «N° de factura» y «N° de control (lo que va después de «00-»)». Se recuerdan por factura en este equipo. Lo que se escribe sale en negrita de 11 pt a la derecha de «FACTURA N°» y de «Control N° 00-». Vacío, no se imprime nada (por si la imprenta ya numera las hojas). No se usa el número interno FS-0003: son los números legales de la hoja.
- **Ajustes de impresión (48zo):** desplazamiento horizontal y vertical en milímetros (+ derecha, + abajo, hasta 15 mm; mueve área y números juntos, sin cambiar el tamaño del área) y, plegadas, las medidas de la hoja. Se guardan en el navegador de cada equipo. «Imprimir hoja de calibración» saca, en papel carta, la media carta (en el mismo sitio que la factura) con rejilla de 1 mm, 5 mm y 1 cm (números en cm), en azul lo ya impreso en la hoja (membrete y recuadro de la imprenta, no se mueve) y en negro y rojo lo que imprime el panel (área, y los números de prueba «002351» y «2201») con el desplazamiento puesto. Se imprime en papel normal y se pone contra la luz sobre una hoja preimpresa. Al imprimir: escala 100 %, márgenes ninguno, sin encabezados y pies de página, papel **carta** (aunque la hoja que se ponga sea de media carta).
- Verificación (48zo): PDF de la factura y de la hoja de calibración superpuestos al escaneo en `docs/preimpresa-48zo/` (1, 3 y 8 pasajeros caben en una hoja; nada toca el membrete ni el recuadro).
- **Si no cabe:** en preimpreso, si la factura no entra en una hoja, sale un aviso con cuántos renglones (pasajeros y cargos) caben y al imprimir pide confirmación; la factura nunca se encoge más de lo legible.
- **Segunda factura (48zi):** desde una factura, el botón «Hacer: Factura de fee/servicio, con estos datos» abre la otra con el receptor completo, condición y forma de pago, pasajeros (mismo orden y cantidad), ruta e itinerario ya puestos (`facturaDesdeViaje` en `src/factura.js`). Si luego se cambian los pasajeros de la primera, la segunda ya guardada no cambia sola: muestra un aviso antes de imprimir. Pruebas: `node --test pruebas/facturas-48zi.test.mjs`.

## Noticias de la web y suscriptores (prompt 90)

- Se encienden por agencia en `config.json > secciones`: `noticias` y `boletin`. Solo el Administrador las ve y las cambia (`src/sitio.js`).
- Público y sin sesión: `GET /api/noticias` (las activas, máximo 3) y `POST /api/suscribir` (mismo origen, solo JSON, campo señuelo, 10 intentos por hora y por conexión, 200 por hora en total; un correo repetido no pisa al guardado).
- La web pone `/api/*` en `run_worker_first` y el generador trae la franja, la ventana y el botón (`avisos_portada`, `datos/boletin.json`).
- Base ya creada: correr una vez `migraciones/005-noticias-boletin.sql` antes de publicar.

## Facturas completas (48ze, 22-12-2026)
- **Catálogo de cargos** (`src/cargos.js`, tabla `ajustes`, clave `catalogo_cargos`, sin migración): tipo de servicio, código, descripción, alícuota y precio opcional en dólares. Viene con los seis de boletería; hotel y los demás vacíos. Lo cambia el Administrador en Ajustes, «Cargos de las facturas». En cada renglón de la factura: tipo de servicio y código, o «Renglón libre».
- **Factura relacionada:** número o números (o marcados de la lista), «paga» (por defecto) o «anula», frase editable y observación; desde el 48zw va en renglón propio bajo la tasa (ver abajo). Las guardadas antes siguen como se imprimían (en el primer cargo, con «FACT Nº» las más viejas) hasta que se editen y guarden. Al marcar una de la lista trae receptor, pasajeros, ruta e itinerario. «Suma de las facturas» y «Monto cobrado» solo en pantalla.
- **Pasajeros:** una fila por persona (se guarda como antes, una línea de texto). En boletería, los montos por pasajero arman un NAC y un TAX por cada uno. «Generar facturas» también hace un TAX por pasajero. Pruebas: `pruebas/facturas-48ze.test.mjs`.

## Factura asociada y varias aerolíneas en un expediente (48zw, 23-12-2026)

- **Renglón propio:** la nota de la factura relacionada va debajo de «Tasa Cambiaria BCV del», a todo el ancho, igual en PDF completo y preimpreso. «paga» se lee «Factura asociada a Nro: FS-0009» o «Factura asociada a Nros: FS-0009, FS-0010» (en orden); «anula» conserva su texto; la frase a mano y la observación van en ese mismo renglón. La frase por defecto se arma en `fraseRelacion` (`src/factura.js`) y `frasePorDefecto` (`src/cliente/app.js`).
- **Viejas y nuevas:** las guardadas desde el 48zw llevan `factura.fact_v = 2`. Sin ese dato se imprimen como antes. Al editarlas y guardarlas pasan al formato nuevo (una frase escrita a mano se respeta).
- **Otra aerolínea:** en una Factura 1 activa, «Agregar factura de otra aerolínea» (`#/factura/otra/de/<id>`). Llega con receptor, asesor, condición, forma de pago, tasa y pasajeros; el resto en blanco. Solo esa vía (`otra: true`) permite una segunda Factura 1 en la misma `cadena_id`; la del fee sigue siendo una. `envio` evita que dos toques creen dos; si ya hay una activa de esa aerolínea, pregunta antes (`repetida` y `confirmada`).
- **Expediente:** con dos o más facturas, la vista de cualquiera muestra el bloque con número, aerolínea o «Fee» y total; reemplaza a la línea «Del mismo viaje» para las facturas (los demás documentos del viaje siguen en su línea).
- **La del fee:** desde cualquier Factura 1 sale con todas las activas asociadas y todos sus pasajeros sin repetir (por documento o, si falta, por nombre), con sus boletos juntos. Si después se agrega o se anula una, su vista avisa y ofrece «Editar» con los números ya corregidos; no cambia sola.
- Sin cambios en la base D1. Pruebas: `pruebas/facturas-48zw.test.mjs` y `pruebas/expediente-48zw.test.mjs`.
- **Para probar en local:** un cliente con «(ejemplo)» en el nombre es de solo lectura en el panel; marque «(ejemplo)» en la dirección o en los pasajeros.

## Varias rutas, razón social de la aerolínea y opciones para marcar (48zu, 23-12-2026)

- **Asesor:** se marca (las personas de `panel.personas` o «Otra persona»). Viene marcado quien usa el panel; cambiarlo en una factura no cambia quién lo usa. Se guarda «Apellido, Nombre».
- **Receptor:** al escribir nombre o RIF salen los clientes guardados y llenan los datos. Un cliente nuevo queda registrado al guardar.
- **Condición y forma de pago:** la condición es una; la forma de pago, una o varias (salen separadas por comas). Las listas son `config.json > listas.factura_condicion` y `listas.factura_forma_pago`; «Otra» ya viene. Un texto viejo que no esté en la lista aparece en «Otra».
- **Rutas (solo Factura 1):** cada una con origen, llegada (catálogo de ciudades) e itinerario. Se guardan en `factura.rutas`, y `ruta` e `itinerario` se siguen llenando con el texto junto. Una factura vieja no se parte: se abre con su texto en una sola ruta. Desde un viaje entra una ruta por vuelo de esa aerolínea. Tope del servidor: 10.
- **Aerolínea:** se elige del catálogo; la razón social y el RIF son datos opcionales de cada aerolínea (Ajustes o la primera factura que los lleve). Con datos guardados, lo que se cambie en una factura vale solo para esa. Solo el Administrador cambia el catálogo. `factura.aerolinea` es la que se compara para no repetir facturas por aerolínea.
- **Cuántas rutas caben en preimpreso** (itinerario corto, boleto y tasas por pasajero): 1 pasajero, 5; 2 pasajeros, 3; 3 pasajeros, 1. Con el itinerario largo que trae un viaje (aerolínea, número, ciudades, fecha y hora): 1 pasajero, 3; 2 pasajeros, 2. Si no cabe, el aviso «Antes de imprimir» dice cuántas quitar. No se achica la letra ni se tocan los márgenes.
- Pruebas: `pruebas/facturas-48zu.test.mjs`.

## Etiquetas de las rutas y 7 mm vertical (48zv, 23-12-2026)

- En la factura el renglón de la ruta va sin siglas («CARACAS - PUERTO ORDAZ»). Con una ruta la etiqueta es «Rutas»; con varias, «Ruta 1», «Ruta 2». El itinerario es el texto escrito.
- `factura_pagina.preimpresa.desplazamiento_vertical_mm` (YouTravel: 7) es el desplazamiento de los equipos que no tienen uno propio; sin el dato es 0. No se suma con el del equipo. Un 0 guardado antes del 48zv pasa a 7; un 0 puesto después se respeta. «Volver a los valores de la hoja» deja el de la agencia.
- Pruebas: `pruebas/rutas-48zv.test.mjs`.

## Edades según el hotel (48zj, 22-12-2026)

Cada voucher guarda `voucher.edades` (adulto, nino_de, nino_a, inf_de, inf_a; 0 a 17 o en blanco). En 0 o en blanco no sale el paréntesis (niños e infantes: los dos extremos). Sin ese dato se imprimen 11+, 4 a 10 y 0 a 3. Solo cambia lo que se imprime; las cantidades las pone quien lo hace.

## Aplicación instalable y valores aceptados (99, 22-12-2026)

- El panel se instala como «YouTravel Panel» (nombre, colores e íconos en `clientes/<cliente>/config.json`), aparte de la app de la web pública. Alcance `/admin`; la web usa `/`.
- `src/cliente/instalar.js` e `instalar.css` son **copias** del módulo de la skill (`webs-carlos/assets/instalar-app/`). Si el módulo cambia, se copian otra vez; no se editan aquí.
- Botón «Instalar aplicación» en la cabecera y en Ajustes; «Compartir esta aplicación» en Ajustes. Solo se ven donde sirven.
- El service worker del panel **no guarda nada**: siempre va a la red y, sin conexión, muestra una página con el botón de reintentar. No agregarle caché.
- **Orden de instalación:** si en el mismo Chrome se instala primero la web pública, Chrome deja de ofrecer el botón del panel (la web cubre todo el dominio). Instalar primero el panel; así quedan las dos.
- Casillas: `inputmode="numeric"` es entero e `inputmode="decimal"` es monto; ninguna acepta negativos ni letras. `data-min` y `data-max` ponen el rango, `data-tasa` evita que el punto de la tasa se tome como miles, `data-libre` deja la casilla sin tocar. Todo está en `app.js`, bloque «valores aceptados (99)». El servidor valida igual que antes.

## La entrada del panel (49e, 28-12-2026)

- **Cuenta recordada en el aparato** (`panel-cuenta` en `localStorage`): solo nombre y usuario. «No soy yo» la borra, junto con el nombre elegido (`panel-persona`) y el último asesor. Los borradores no se borran: van por id de usuario. Con «Mantener mi sesión» apagada no se guarda ni nombre ni usuario (y se borra lo que hubiera de esa persona); queda solo la marca `panel-prestado`, y el nombre elegido y el asesor duran lo que la pestaña.
- **Mantener mi sesión:** encendida dura `SESION_DIAS` (30). Apagada, la cookie no lleva `Max-Age` y la base la vence a las `SESION_CORTA_HORAS` (12).
- **Sesión vencida:** no se cambia de pantalla. Un diálogo tapa todo y pide la contraseña; si es la misma persona sigue con lo que tenía escrito. Salir y cambiar de cuenta recargan la página para que no quede nada en memoria.
- **Contraseña nueva:** la regla está en `src/util.js` (`problemaClave`) y repetida en `cliente/app.js` (bloque `reglas-clave`); la prueba `entrada.test.mjs` las compara. Las contraseñas anteriores no se revisan al entrar.
- **Olvido:** la restablece otro Administrador en Ajustes, Usuarios. El único Administrador no puede restablecerse solo desde el panel.
- Sin cambios de esquema ni migraciones.
