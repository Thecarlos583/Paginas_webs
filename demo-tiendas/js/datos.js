// Rubros, productos de ejemplo (todo inventado, sin marcas) y sus ilustraciones de línea.
'use strict';

/* ================= Ilustraciones (viewBox 0 0 120 120, línea del color del tema) ================= */
const ALETA = '<path d="M36 18c-8 0-12 6-12 14l4 52c1 8 6 12 12 12s11-4 12-12l4-52c0-8-4-14-12-14z"/><path d="M30 36h20M34 50l2 34M44 50l-2 34"/>';
const CHOLA = '<path d="M38 14c14 0 22 10 22 26 0 14-5 22-5 36 0 16-5 28-17 28s-17-12-17-28c0-14-5-22-5-36 0-16 8-26 22-26z"/><path d="M38 34 26 58M38 34l12 24"/><circle cx="38" cy="34" r="2.5"/>';
const ILUS = {
  lentes: '<rect x="16" y="46" width="38" height="26" rx="13"/><rect x="66" y="46" width="38" height="26" rx="13"/><path d="M54 57c3-4 9-4 12 0"/><path d="M16 59c-6 0-9 3-11 8M104 59c6 0 9 3 11 8"/><path d="M25 55c3-3 8-4 12-3M75 55c3-3 8-4 12-3" opacity=".45"/>',
  lentesjr: '<ellipse cx="41" cy="60" rx="17" ry="13"/><ellipse cx="79" cy="60" rx="17" ry="13"/><path d="M58 58c1.5-2.5 2.5-2.5 4 0"/><path d="M24 60c-8 0-12 3-14 9M96 60c8 0 12 3 14 9"/><circle cx="35" cy="55" r="2.5"/><circle cx="73" cy="55" r="2.5"/>',
  gorro: '<path d="M20 80c0-27 18-46 40-46s40 19 40 46z"/><path d="M20 80h80"/><path d="M36 54c6-7 14-11 24-11" opacity=".45"/><path d="M48 66h24"/>',
  gorrotela: '<path d="M22 82c0-26 17-44 38-44s38 18 38 44z"/><path d="M60 38v44M41 46c4 10 6 23 6 36M79 46c-4 10-6 23-6 36" stroke-dasharray="3 5"/><path d="M22 82h76"/>',
  traje: '<path d="M44 16v20c0 6-9 11-9 24 0 15 6 22 10 33l15 11 15-11c4-11 10-18 10-33 0-13-9-18-9-24V16"/><path d="M44 18c4 9 10 13 16 13s12-4 16-13"/><path d="M45 92c4-4 9-6 15-6s11 2 15 6"/><path d="M50 52c4 4 16 4 20 0" opacity=".45"/>',
  jammer: '<path d="M30 26h60l5 72H67l-7-42-7 42H25z"/><path d="M30 35h60"/><path d="M60 35v7"/><path d="M36 60l3 30M84 60l-3 30" opacity=".45"/>',
  brief: '<path d="M22 40h76l-7 16c-11 5-19 15-23 32H52c-4-17-12-27-23-32z"/><path d="M23 48h74"/><path d="M60 48v6" opacity=".45"/>',
  aletas: ALETA + '<g transform="translate(40 8)">' + ALETA + '</g>',
  tabla: '<path d="M28 26c0-7 9-12 32-12s32 5 32 12v60c0 13-13 21-32 21s-32-8-32-21z"/><rect x="47" y="25" width="26" height="11" rx="5.5"/><path d="M40 60h40M44 74h32" opacity=".45"/>',
  pull: '<path d="M38 20h44c8 0 13 6 13 14s-6 13-14 15v22c8 2 14 7 14 15s-5 14-13 14H38c-8 0-13-6-13-14s6-13 14-15V49c-8-2-14-7-14-15s5-14 13-14z"/><path d="M39 49h42M39 71h42" opacity=".45"/>',
  paletas: '<rect x="32" y="16" width="56" height="88" rx="24"/><circle cx="48" cy="38" r="3"/><circle cx="72" cy="38" r="3"/><circle cx="60" cy="60" r="3"/><circle cx="48" cy="82" r="3"/><circle cx="72" cy="82" r="3"/><path d="M42 50v22M78 50v22"/>',
  toalla: '<path d="M20 34h70v52H20z"/><path d="M20 48h70M20 72h70"/><path d="M90 34c7 0 10 4 10 11v35c0 7-3 10-10 10"/><path d="M28 60h54" stroke-dasharray="3 5" opacity=".45"/>',
  franela: '<path d="M42 20 20 33l9 17 11-5v55h40V45l11 5 9-17-22-13c-3 7-10 10-18 10s-15-3-18-10z"/><path d="M48 58h24" opacity=".45"/>',
  camisa: '<path d="M44 20 26 28l-9 64h12l9-48v56h44V44l9 48h12l-9-64-18-8"/><path d="M44 20l16 14 16-14M60 34v66"/><circle cx="60" cy="50" r="1.6"/><circle cx="60" cy="66" r="1.6"/><circle cx="60" cy="82" r="1.6"/>',
  jean: '<path d="M38 16h44l6 88H68l-8-54-8 54H32z"/><path d="M38 27h44M47 27c0 7-4 11-10 11M73 27c0 7 4 11 10 11"/><path d="M60 27v20" opacity=".45"/>',
  short: '<path d="M32 34h56l6 50H66l-6-22-6 22H26z"/><path d="M32 43h56"/><path d="M29 68l10 16M91 68 81 84"/><path d="M56 43v8M64 43v8" opacity=".45"/>',
  vestido: '<path d="M48 16v14l-6 14 4 7-17 51h62L74 51l4-7-6-14V16"/><path d="M48 30h24"/><path d="M50 60c-4 14-8 28-10 42M70 60c4 14 8 28 10 42" opacity=".45"/>',
  blusa: '<path d="M46 22 28 30l-7 27 13 2 4-14v51h44V45l4 14 13-2-7-27-18-8c-2 6-7 9-14 9s-12-3-14-9z"/><path d="M52 36l8 10 8-10"/>',
  sudadera: '<path d="M44 26c0-9 7-14 16-14s16 5 16 14l20 11-6 56H80V58v42H40V58v35H30l-6-56z"/><path d="M44 26c2 8 8 12 16 12s14-4 16-12"/><path d="M46 72h28v14H46z"/><path d="M56 38v12M64 38v12" opacity=".45"/>',
  gorra: '<path d="M26 72c0-23 15-38 34-38s34 15 34 38z"/><path d="M26 72c-7 0-12 4-13 9h59"/><circle cx="60" cy="33" r="2.5"/><path d="M60 36v36M44 40c-4 9-5 20-5 32" opacity=".45"/>',
  deportivo: '<path d="M12 84V63l19-4 12-17c6 6 14 9 23 9l8 10c14 2 29 8 33 23z"/><path d="M12 84h95v7H12z"/><path d="M41 49l6 6M49 45l6 6M58 47l4 6"/><path d="M24 74h20" opacity=".45"/>',
  casual: '<path d="M10 82c0-12 4-18 12-18 10 0 23-2 33-9 15 2 27 9 41 13 9 2 13 6 13 14z"/><path d="M10 82h99v7H10z"/><path d="M40 61c4 4 9 6 15 6"/><path d="M70 66l12 4" opacity=".45"/>',
  sandalia: '<path d="M12 86c0-6 4-9 10-9h66c12 0 21 3 21 9z"/><path d="M34 77c2-15 11-24 22-24M56 53c9 2 15 11 17 24"/><path d="M88 77l6-22"/><path d="M84 55h14"/>',
  bota: '<path d="M34 14h34v48l25 8c9 3 14 9 14 18H22V60c0-13 4-23 12-26z"/><path d="M22 88h85v7H22z"/><path d="M42 24h18M42 34h18M42 44h18"/><path d="M68 62l-4 10" opacity=".45"/>',
  escolar: '<path d="M12 82c0-10 4-17 11-19l31-7c10-6 21-10 31-6 12 5 22 11 22 32z"/><path d="M12 82h95v7H12z"/><path d="M58 57c4 6 4 13 0 19"/><path d="M64 54l10 4M66 62l10 3" opacity=".45"/>',
  cholas: CHOLA + '<g transform="translate(44 4)">' + CHOLA + '</g>',
  mocasin: '<path d="M10 80c0-8 6-14 14-16 17-4 31-6 45-6 19 0 35 8 39 22z"/><path d="M10 80h98v7H10z"/><path d="M50 60c5 8 15 8 19 0"/><path d="M48 68h24" opacity=".45"/>',
  tacon: '<path d="M14 80V62c0-6 4-10 10-10 15 0 25 10 39 16 12 5 29 5 41 7 4 1 6 4 6 8H34"/><path d="M14 80h20l-4 20h-8z"/><path d="M40 62c6 2 10 6 12 10" opacity=".45"/>',
  termo: '<rect x="40" y="26" width="40" height="80" rx="10"/><rect x="44" y="12" width="32" height="14" rx="4"/><path d="M40 46h40M40 88h40"/><path d="M50 56v22" opacity=".45"/>',
  morral: '<path d="M30 40c0-12 12-20 30-20s30 8 30 20v56c0 6-4 10-10 10H40c-6 0-10-4-10-10z"/><path d="M48 20c0-6 6-10 12-10s12 4 12 10"/><rect x="40" y="64" width="40" height="28" rx="6"/><path d="M40 74h40"/>',
  botella: '<path d="M44 34h32v66c0 5-4 8-8 8H52c-4 0-8-3-8-8z"/><path d="M48 34V22h24v12"/><path d="M55 22v-9h10v9"/><path d="M44 54h32M44 82h32"/>',
  paraguas: '<path d="M16 60c0-24 20-40 44-40s44 16 44 40c-6-6-15-6-22 0-6-6-16-6-22 0-6-6-16-6-22 0-7-6-16-6-22 0z"/><path d="M60 20v74c0 9-13 9-13 0"/><path d="M60 20c-10 10-14 24-16 40M60 20c10 10 14 24 16 40" opacity=".45"/>',
  viaje: '<rect x="16" y="44" width="88" height="52" rx="12"/><path d="M42 44c0-14 8-21 18-21s18 7 18 21"/><path d="M16 63h88"/><path d="M54 58h12v9H54z"/>',
  cartera: '<path d="M24 50h72l-6 50H30z"/><path d="M44 50c0-16 7-25 16-25s16 9 16 25"/><path d="M24 50l36 19 36-19"/>',
  lonchera: '<rect x="20" y="42" width="80" height="58" rx="10"/><path d="M46 42v-8c0-4 4-6 8-6h12c4 0 8 2 8 6v8"/><path d="M20 60h80"/><rect x="54" y="56" width="12" height="9" rx="2"/>',
  cava: '<path d="M20 46h80v52H20z"/><path d="M15 37h90v9H15z"/><path d="M47 37v-9h26v9"/><path d="M32 64h56" opacity=".45"/>',
};
const ilus = (k, clase = '') => `<svg class="ilus ${clase}" viewBox="0 0 120 120" aria-hidden="true">${ILUS[k] || ILUS.caja || ''}</svg>`;

/* ================= Rubros ================= */
const TALLAS_ROPA = ['S', 'M', 'L', 'XL'];
const TALLAS_ZAPATO = ['36', '37', '38', '39', '40', '41', '42'];
const RUBROS = {
  natacion: {
    nombre: 'natación', lema: ['Listos', 'para el agua'],
    sub: 'Lentes, gorros, trajes de baño y equipo de entrenamiento. Al detal y al mayor, con envíos a todo el país.',
    cats: ['Lentes', 'Gorros', 'Trajes de baño', 'Entrenamiento', 'Accesorios'],
    heroe: ['lentes', 'gorro', 'aletas'],
    productos: [
      ['Lentes de entrenamiento', 'Lentes', 'lentes', 'Color', ['Humo', 'Azul', 'Transparente'], 12, 8.5, 6, 8, 'Lente antiempañante y correa doble ajustable. Para entrenar todos los días.'],
      ['Lentes junior', 'Lentes', 'lentesjr', 'Color', ['Azul', 'Rosado', 'Verde agua'], 9, 6, 6, 6, 'Para niños de 6 a 12 años. Cómodos, con correa fácil de ajustar.'],
      ['Gorro de silicona', 'Gorros', 'gorro', 'Color', ['Negro', 'Azul rey', 'Blanco'], 8, 5, 10, 10, 'Silicona gruesa que no jala el cabello. Talla única.'],
      ['Gorro de tela', 'Gorros', 'gorrotela', 'Color', ['Negro', 'Rojo'], 5, 3.2, 12, 8, 'Tela elástica y fresca, ideal para clases y aguas abiertas.'],
      ['Traje de baño entero', 'Trajes de baño', 'traje', 'Talla', ['28', '30', '32', '34', '36'], 38, 27, 4, 6, 'Tela resistente al cloro, espalda deportiva. Para entrenar y competir.'],
      ['Jammer de competencia', 'Trajes de baño', 'jammer', 'Talla', ['26', '28', '30', '32', '34'], 32, 23, 4, 6, 'Corte hasta la rodilla, tela compresiva resistente al cloro.'],
      ['Bañador brief', 'Trajes de baño', 'brief', 'Talla', ['S', 'M', 'L'], 22, 15, 4, 6, 'El clásico de entrenamiento. Cordón interno y tela que dura.'],
      ['Aletas cortas', 'Entrenamiento', 'aletas', 'Talla', ['35-36', '37-38', '39-40', '41-42', '43-44'], 28, 20, 4, 5, 'Hoja corta para trabajar la patada sin perder la técnica.'],
      ['Tabla de patada', 'Entrenamiento', 'tabla', '', ['Única'], 14, 9.5, 6, 5, 'Espuma firme que no se deshace. Para niños y adultos.'],
      ['Pull buoy', 'Entrenamiento', 'pull', '', ['Único'], 12, 8, 6, 5, 'Flotador de piernas para trabajar brazada.'],
      ['Paletas de mano', 'Entrenamiento', 'paletas', 'Talla', ['S', 'M', 'L'], 13, 9, 6, 6, 'Con huecos para el agua y ligas ajustables.'],
      ['Toalla de microfibra', 'Accesorios', 'toalla', 'Color', ['Azul', 'Gris'], 16, 11, 6, 5, 'Seca rápido y ocupa poco en el bolso.'],
    ],
  },
  ropa: {
    nombre: 'ropa', lema: ['Lo nuevo', 'ya llegó'],
    sub: 'Ropa para dama y caballero. Al detal y al mayor, con envíos a todo el país.',
    cats: ['Franelas', 'Pantalones', 'Dama', 'Abrigos y gorras'],
    heroe: ['franela', 'jean', 'gorra'],
    productos: [
      ['Franela básica de algodón', 'Franelas', 'franela', 'Talla', TALLAS_ROPA, 9, 6, 12, 12, 'Algodón peinado, cuello que no se deforma.'],
      ['Camisa manga larga', 'Franelas', 'camisa', 'Talla', TALLAS_ROPA, 22, 15, 6, 6, 'Tela fresca, para la oficina o salir.'],
      ['Jean clásico', 'Pantalones', 'jean', 'Talla', ['28', '30', '32', '34', '36'], 28, 19, 6, 8, 'Corte recto, tela gruesa con un poco de elasticidad.'],
      ['Short deportivo', 'Pantalones', 'short', 'Talla', TALLAS_ROPA, 12, 8, 6, 6, 'Tela liviana de secado rápido.'],
      ['Vestido casual', 'Dama', 'vestido', 'Talla', ['S', 'M', 'L'], 26, 18, 4, 5, 'Caída suave, para el día a día.'],
      ['Blusa de tiras', 'Dama', 'blusa', 'Talla', ['S', 'M', 'L'], 15, 10, 6, 6, 'Fresca y fácil de combinar.'],
      ['Suéter con capucha', 'Abrigos y gorras', 'sudadera', 'Talla', TALLAS_ROPA, 30, 21, 4, 5, 'Felpa por dentro, para las noches frías.'],
      ['Gorra bordada', 'Abrigos y gorras', 'gorra', 'Color', ['Negro', 'Beige', 'Azul'], 10, 6.5, 12, 8, 'Visera curva y cierre ajustable.'],
    ],
  },
  calzado: {
    nombre: 'calzado', lema: ['Pise', 'firme'],
    sub: 'Zapatos para todos los días, el trabajo y el colegio. Al detal y al mayor, con envíos a todo el país.',
    cats: ['Deportivo', 'Casual', 'Dama', 'Escolar y trabajo'],
    heroe: ['deportivo', 'bota', 'sandalia'],
    productos: [
      ['Zapato deportivo para correr', 'Deportivo', 'deportivo', 'Talla', TALLAS_ZAPATO, 45, 32, 6, 8, 'Suela con amortiguación y malla que respira.'],
      ['Cholas de playa', 'Deportivo', 'cholas', 'Talla', ['36', '38', '40', '42'], 8, 5, 12, 10, 'Goma suave que no resbala.'],
      ['Zapato casual de cuero', 'Casual', 'casual', 'Talla', TALLAS_ZAPATO, 48, 34, 4, 6, 'Cuero liso y plantilla acolchada.'],
      ['Mocasín', 'Casual', 'mocasin', 'Talla', TALLAS_ZAPATO, 40, 28, 4, 6, 'Sin trenzas, cómodo para todo el día.'],
      ['Sandalia de dama', 'Dama', 'sandalia', 'Talla', ['35', '36', '37', '38', '39'], 24, 16, 6, 6, 'Tiras suaves y suela firme.'],
      ['Zapato de tacón bajo', 'Dama', 'tacon', 'Talla', ['35', '36', '37', '38', '39'], 35, 24, 4, 5, 'Tacón de 4 cm, para la oficina.'],
      ['Zapato escolar', 'Escolar y trabajo', 'escolar', 'Talla', ['30', '32', '34', '36', '38'], 30, 21, 6, 8, 'Cuero resistente, suela cosida.'],
      ['Bota de seguridad', 'Escolar y trabajo', 'bota', 'Talla', ['38', '39', '40', '41', '42', '43'], 55, 40, 4, 5, 'Puntera reforzada y suela antideslizante.'],
    ],
  },
  general: {
    nombre: 'artículos variados', lema: ['Para todos', 'los días'],
    sub: 'Bolsos, termos, loncheras y más. Al detal y al mayor, con envíos a todo el país.',
    cats: ['Hogar', 'Bolsos', 'Escolar', 'Viaje'],
    heroe: ['termo', 'morral', 'paraguas'],
    productos: [
      ['Termo de acero 1 litro', 'Hogar', 'termo', 'Color', ['Negro', 'Plateado', 'Verde'], 18, 12, 6, 6, 'Mantiene frío o caliente por horas.'],
      ['Cava pequeña', 'Hogar', 'cava', 'Color', ['Azul', 'Roja'], 25, 17, 4, 4, 'Para la playa, el río o el trabajo.'],
      ['Morral escolar', 'Escolar', 'morral', 'Color', ['Negro', 'Azul', 'Morado'], 22, 15, 6, 6, 'Tres compartimientos y tirantes acolchados.'],
      ['Lonchera térmica', 'Escolar', 'lonchera', 'Color', ['Azul', 'Rosada', 'Gris'], 12, 8, 6, 6, 'Forro térmico que se limpia fácil.'],
      ['Botella deportiva', 'Escolar', 'botella', 'Color', ['Transparente', 'Negra'], 7, 4.5, 12, 10, 'Tapa a prueba de derrames, 750 ml.'],
      ['Cartera de dama', 'Bolsos', 'cartera', 'Color', ['Negra', 'Camel'], 28, 19, 4, 4, 'Asa de mano y correa larga.'],
      ['Bolso de viaje', 'Viaje', 'viaje', 'Color', ['Negro', 'Gris'], 35, 24, 4, 4, 'Grande, con bolsillo para zapatos.'],
      ['Paraguas plegable', 'Viaje', 'paraguas', 'Color', ['Negro', 'Azul'], 11, 7, 12, 8, 'Cabe en la cartera, no se voltea con el viento.'],
    ],
  },
};

const AGENCIAS = ['MRW', 'Zoom', 'Tealca'];
const METODOS = { pago_movil: 'Pago móvil', zelle: 'Zelle', efectivo: 'Efectivo' };
const ESTADOS = [
  ['nuevo', 'Nuevo'], ['verificado', 'Pago verificado'], ['empacado', 'Empacado'], ['enviado', 'Enviado'], ['entregado', 'Entregado'],
];
const nombreEstado = (k, pd) => (k === 'enviado' && pd && pd.entrega.modo === 'retiro' ? 'Listo para retirar' : (ESTADOS.find((e) => e[0] === k) || [k, k])[1]);
const pasoDe = (k) => ESTADOS.findIndex((e) => e[0] === k);

/* ================= Datos de ejemplo ================= */
const CLIENTES_DETAL = [
  ['María Gómez', 'Mérida'], ['José Rondón', 'Caracas'], ['Andreína Peña', 'Valencia'], ['Luis Carrero', 'Barquisimeto'],
  ['Daniela Ruiz', 'Maracaibo'], ['Gabriel Torres', 'San Cristóbal'], ['Valentina Rojas', 'Puerto Ordaz'],
];
const MAYORISTAS = [['Comercial El Centro', 'Valera'], ['Inversiones La Plaza', 'Barinas'], ['Variedades Mi Barrio', 'El Vigía']];

function datosEjemplo(rubro) {
  const R = RUBROS[rubro];
  const rnd = azar(57 + rubro.length * 13);
  const hoyF = hoy();
  const productos = R.productos.map((x, i) => {
    const [nombre, cat, ilusK, tipoVar, vars, precio, mayor, minMayor, minimo, desc] = x;
    return {
      id: 'p' + (i + 1), nombre, cat, ilus: ilusK, tipoVar, precio, mayor, minMayor, minimo, desc,
      destacado: i % 3 === 0,
      variantes: vars.map((n, j) => ({ id: 'v' + (j + 1), n, stock: 3 + Math.floor(rnd() * 12) })),
    };
  });
  // Uno agotado, dos bajo el mínimo y algunas tallas con poquito
  const nP = productos.length;
  productos[nP - 3].variantes.forEach((v) => { v.stock = 0; });
  productos[2].variantes.forEach((v, j) => { v.stock = j === 0 ? 2 : 1; });
  productos[nP - 1].variantes.forEach((v) => { v.stock = 1; });
  productos[0].variantes[0].stock = 3;
  productos[4].variantes[1].stock = 2;
  productos[1].variantes[productos[1].variantes.length - 1].stock = 0;
  const bajos = [2, nP - 1, nP - 3];
  productos.forEach((p, i) => {
    if (bajos.includes(i)) return;
    const total = suma(p.variantes, (v) => v.stock);
    if (total <= p.minimo) p.variantes[p.variantes.length - 1].stock += p.minimo - total + 4;
  });

  const clientes = CLIENTES_DETAL.map(([nombre, ciudad], i) => ({ id: 'c' + (i + 1), nombre, ciudad, tipo: 'detal', tel: `0414 000 00${String(i + 11)}` }))
    .concat(MAYORISTAS.map(([nombre, ciudad], i) => ({ id: 'm' + (i + 1), nombre, ciudad, tipo: 'mayor', tel: `0424 000 00${String(i + 21)}` })));

  // [cliente, tipo, estado, días atrás, hora, [[producto, variante, cantidad]], entrega, agencia, pago]
  const P = (i) => Math.min(i, nP - 1);
  const specs = [
    ['c1', 'detal', 'nuevo', 0, '10:42', [[P(0), 1, 1], [P(2), 0, 2]], 'agencia', 'MRW', 'pago_movil'],
    ['m1', 'mayor', 'nuevo', 0, '09:15', [[P(0), 0, 6], [P(0), 1, 6], [P(3), 0, 12]], 'agencia', 'Zoom', 'zelle'],
    ['c2', 'detal', 'nuevo', 1, '19:20', [[P(4), 2, 1]], 'agencia', 'Tealca', 'pago_movil'],
    ['c3', 'detal', 'verificado', 0, '08:05', [[P(5), 1, 1], [P(1), 0, 1]], 'retiro', '', 'efectivo'],
    ['m2', 'mayor', 'verificado', 1, '15:30', [[P(6), 0, 3], [P(6), 1, 3]], 'agencia', 'MRW', 'pago_movil'],
    ['c4', 'detal', 'empacado', 2, '11:10', [[P(7), 2, 1]], 'agencia', 'Zoom', 'zelle'],
    ['m3', 'mayor', 'enviado', 3, '14:00', [[P(1), 0, 6], [P(1), 1, 6]], 'agencia', 'Tealca', 'zelle'],
    ['c5', 'detal', 'enviado', 4, '17:45', [[P(10), 1, 1], [P(0), 2, 1]], 'agencia', 'MRW', 'pago_movil'],
    ['c6', 'detal', 'entregado', 6, '12:20', [[P(5), 3, 1]], 'agencia', 'Zoom', 'pago_movil'],
    ['c7', 'detal', 'entregado', 9, '16:05', [[P(4), 0, 1], [P(3), 1, 2]], 'retiro', '', 'efectivo'],
  ];
  const OFICINAS = { MRW: 'Av. principal, centro', Zoom: 'Centro comercial, planta baja', Tealca: 'Zona industrial, galpón 3' };
  const movs = [];
  let n = 1041;
  const pedidos = specs.map(([cid, tipo, estado, dias, hora, its, modo, agencia, metodo], k) => {
    const fecha = sumarDias(hoyF, -dias);
    const cli = clientes.find((c) => c.id === cid);
    const items = its.map(([pi, vi, cant]) => {
      const p = productos[pi];
      const v = p.variantes[Math.min(vi, p.variantes.length - 1)];
      return { pid: p.id, vid: v.id, cant, precio: tipo === 'mayor' ? p.mayor : p.precio };
    });
    const paso = pasoDe(estado);
    const historial = ESTADOS.slice(0, paso + 1).map(([e], j) => ({ estado: e, fecha: sumarDias(fecha, Math.min(j, dias)), hora: j === 0 ? hora : '' }));
    const pd = {
      id: 'pd' + (k + 1), num: 'P-' + (n++), fecha, hora, cliente: cid, nombre: cli.nombre, tel: cli.tel, ciudad: cli.ciudad, tipo, items,
      entrega: modo === 'retiro' ? { modo } : { modo, agencia, oficina: `${agencia} ${cli.ciudad}, ${OFICINAS[agencia]}` },
      pago: { metodo, ref: metodo === 'efectivo' ? '' : String(100000 + Math.floor(rnd() * 899999)).slice(0, metodo === 'zelle' ? 6 : 4) },
      estado, guia: paso >= 3 && modo === 'agencia' ? String(Math.floor(1e9 + rnd() * 8e9)) : '', historial, descontado: paso >= 1,
    };
    if (paso >= 1) for (const it of items) movs.push({ id: uid(), fecha: historial[1].fecha, pid: it.pid, vid: it.vid, cant: -it.cant, tipo: 'venta', nota: `Pedido ${pd.num}` });
    return pd;
  });
  // Entradas de mercancía de los últimos días
  [[0, 0, 12, 8], [4, 2, 6, 5], [7, 1, 10, 12]].forEach(([pi, vi, cant, dias]) => {
    const p = productos[P(pi)]; const v = p.variantes[Math.min(vi, p.variantes.length - 1)];
    movs.push({ id: uid(), fecha: sumarDias(hoyF, -dias), pid: p.id, vid: v.id, cant, tipo: 'entrada', nota: 'Llegó mercancía del proveedor' });
  });
  movs.sort((a, b) => b.fecha.localeCompare(a.fecha));
  // Lo más vendido de ejemplo
  const vendidos = {};
  [[0, 46], [3, 38], [6, 27], [1, 22], [4, 19], [7, 14]].forEach(([pi, c]) => { vendidos[productos[P(pi)].id] = c; });

  const estado = { v: 1, rubro, base: hoyF, productos, clientes, pedidos, movs, vendidos, sig: n, carrito: [], mayor: false, evento: null, inscritos: [], sigIns: 1 };
  if (NEG.eventos) { const x = eventoEjemplo(); estado.evento = x.evento; estado.inscritos = x.inscritos; estado.sigIns = x.inscritos.length + 1; }
  return estado;
}

/* ================= Competencia de ejemplo ================= */
const NADADORES = ['Sofía Briceño', 'Diego Paredes', 'Camila Uzcátegui', 'Samuel Rangel', 'Isabella Quintero', 'Mateo Dávila', 'Victoria Albornoz', 'Santiago Molina',
  'Paula Contreras', 'Sebastián Peña', 'Lucía Ramírez', 'Andrés Sulbarán', 'Mariana Guerrero', 'Emiliano Rivas', 'Antonella Salas', 'Joaquín Pérez',
  'Valeria Moreno', 'Thiago Araujo', 'Gabriela Linares', 'Daniel Sánchez', 'Natalia Rondón', 'Alejandro Vivas', 'Ana Paula Mora', 'Matías Zambrano'];
const CLUBES = ['Club Delfines', 'Club Tiburones', 'Club Marlins', 'Independiente'];
function eventoEjemplo() {
  const fecha = sumarDias(hoy(), 23);
  const evento = {
    nombre: 'Copa de Natación de Fin de Año', fecha, hora: '8:00 a. m.', sede: 'Piscina del complejo deportivo de la ciudad (sede de ejemplo)',
    costo: 12, cupo: 80, maxPruebas: 3,
    pruebas: ['25 libre', '50 libre', '50 espalda', '50 pecho', '50 mariposa', '100 libre', '100 combinado'],
    categorias: [
      { nombre: 'Preinfantil', desde: 0, hasta: 8 }, { nombre: 'Infantil A', desde: 9, hasta: 10 }, { nombre: 'Infantil B', desde: 11, hasta: 12 },
      { nombre: 'Juvenil A', desde: 13, hasta: 14 }, { nombre: 'Juvenil B', desde: 15, hasta: 17 }, { nombre: 'Abierta', desde: 18, hasta: 99 },
    ],
  };
  const rnd = azar(1957);
  const edades = [7, 8, 8, 9, 9, 10, 10, 10, 11, 11, 12, 12, 12, 13, 13, 14, 14, 15, 16, 16, 17, 19, 22, 27];
  const inscritos = NADADORES.map((nombre, i) => {
    const e = edades[i];
    const nac = sumarDias(fecha, -Math.round(e * 365.25 + 30 + rnd() * 300));
    const pr = evento.pruebas.filter(() => rnd() < 0.45).slice(0, 3);
    const pruebas = pr.length ? pr : [evento.pruebas[1]];
    const metodo = i % 5 === 3 ? 'zelle' : 'pago_movil';
    return {
      id: 'i' + (i + 1), num: 'I-' + String(i + 1).padStart(3, '0'), nombre, nac, club: CLUBES[i % CLUBES.length], pruebas,
      pago: { metodo, ref: String(1000 + Math.floor(rnd() * 8999)) }, verificado: ![3, 9, 16, 21].includes(i), fecha: sumarDias(hoy(), -Math.floor(rnd() * 12)),
    };
  });
  return { evento, inscritos };
}
const categoriaDe = (nac, ev) => { const e = edadEn(nac, ev.fecha); return (ev.categorias.find((c) => e >= c.desde && e <= c.hasta) || null); };
