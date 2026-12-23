// Catálogos compartidos de aerolíneas (código IATA de 2 caracteres) y ciudades o aeropuertos (código de 3 letras) (48zl).
// Se guardan en la tabla `ajustes` (claves catalogo_aerolineas y catalogo_ciudades), como las plantillas del voucher: sin migración.
// Mientras nadie los toque se usan las listas de abajo; al primer cambio se guarda la lista completa y de ahí en adelante manda lo guardado.
// Los documentos guardan su propio nombre y sigla: borrar o cambiar una entrada nunca altera un documento hecho.
import { limpiar, norm } from "./util.js";

export const TIPOS_CATALOGO = {
  aerolineas: { clave: "catalogo_aerolineas", codigo: /^[A-Z0-9]{2}$/, largoCodigo: "2 caracteres (letras o números)", uno: "aerolínea" },
  ciudades: { clave: "catalogo_ciudades", codigo: /^[A-Z]{3}$/, largoCodigo: "3 letras", uno: "ciudad" },
};
const MAX_ENTRADAS = 400;
// Datos opcionales de cada aerolínea para la factura (48zu): empiezan vacíos.
const EXTRAS = [["razon_social", 120], ["rif", 30]];
function conExtras(tipo, entrada, dados, antes = {}) {
  if (tipo !== "aerolineas") return entrada;
  for (const [k, largo] of EXTRAS) {
    const v = dados && dados[k] !== undefined ? limpiar(dados[k], largo) : antes[k];
    if (v) entrada[k] = v;
  }
  return entrada;
}

// Solo códigos IATA que se saben con certeza. Son editables desde Ajustes (Administrador).
const AEROLINEAS = [
  ["Laser Airlines", "QL"], ["Conviasa", "V0"], ["Avior Airlines", "9V"], ["Estelar", "ES"], ["Rutaca Airlines", "5R"], ["Turpial Airlines", "T9"],
  ["Copa Airlines", "CM"], ["Avianca", "AV"], ["LATAM Airlines", "LA"], ["Wingo", "P5"], ["Arajet", "DM"], ["Satena", "9R"], ["Sky Airline", "H2"], ["Aerolíneas Argentinas", "AR"],
  ["Aeroméxico", "AM"], ["Iberia", "IB"], ["Air Europa", "UX"], ["Plus Ultra", "PU"], ["TAP Air Portugal", "TP"], ["Air France", "AF"], ["KLM", "KL"], ["Lufthansa", "LH"],
  ["British Airways", "BA"], ["Turkish Airlines", "TK"], ["Aegean Airlines", "A3"], ["ITA Airways", "AZ"], ["Emirates", "EK"], ["Qatar Airways", "QR"],
  ["American Airlines", "AA"], ["Delta Air Lines", "DL"], ["United Airlines", "UA"], ["JetBlue", "B6"], ["Air Canada", "AC"],
];
const CIUDADES = [
  // Venezuela
  ["Caracas", "CCS"], ["Barquisimeto", "BRM"], ["Puerto Ordaz", "PZO"], ["Maracaibo", "MAR"], ["Valencia", "VLN"], ["Porlamar", "PMV"], ["Mérida", "MRD"],
  ["Maturín", "MUN"], ["Barcelona, Venezuela", "BLA"], ["Ciudad Bolívar", "CBL"], ["Canaima", "CAJ"], ["Los Roques", "LRV"], ["Punto Fijo", "LSP"], ["Coro", "CZE"],
  ["San Antonio del Táchira", "SVZ"], ["Barinas", "BNS"], ["Valera", "VLV"], ["Cumaná", "CUM"], ["Carúpano", "CUP"], ["San Fernando de Apure", "SFD"],
  ["Puerto Ayacucho", "PYH"], ["Guanare", "GUQ"], ["Acarigua", "AGV"], ["Tucupita", "TUV"], ["El Vigía", "VIG"], ["Santa Elena de Uairén", "SNV"],
  // Caribe y las Américas
  ["Panamá", "PTY"], ["Bogotá", "BOG"], ["Medellín", "MDE"], ["Cartagena", "CTG"], ["Aruba", "AUA"], ["Curazao", "CUR"], ["Bonaire", "BON"], ["Punta Cana", "PUJ"],
  ["Santo Domingo", "SDQ"], ["La Habana", "HAV"], ["San Juan", "SJU"], ["Cancún", "CUN"], ["Ciudad de México", "MEX"], ["Lima", "LIM"], ["Quito", "UIO"],
  ["Guayaquil", "GYE"], ["San José, Costa Rica", "SJO"], ["Santiago de Chile", "SCL"], ["Buenos Aires", "EZE"], ["Montevideo", "MVD"], ["São Paulo", "GRU"],
  ["Río de Janeiro", "GIG"], ["Miami", "MIA"], ["Fort Lauderdale", "FLL"], ["Orlando", "MCO"], ["Nueva York", "JFK"], ["Los Ángeles", "LAX"], ["Toronto", "YYZ"],
  // Europa, Turquía, Grecia y Medio Oriente
  ["Estambul", "IST"], ["Antalya", "AYT"], ["Esmirna", "ADB"], ["Atenas", "ATH"], ["Santorini", "JTR"], ["Mykonos", "JMK"], ["Madrid", "MAD"], ["Barcelona, España", "BCN"],
  ["Valencia, España", "VLC"], ["Málaga", "AGP"], ["Lisboa", "LIS"], ["Roma", "FCO"], ["París", "CDG"], ["Londres", "LHR"], ["Ámsterdam", "AMS"], ["Frankfurt", "FRA"],
  ["Dubái", "DXB"], ["Doha", "DOH"], ["El Cairo", "CAI"],
];

const SEMILLA = { aerolineas: AEROLINEAS, ciudades: CIUDADES };
const comoLista = (pares) => pares.map(([nombre, codigo]) => ({ nombre, codigo }));
const ordenar = (lista) => lista.slice().sort((a, b) => a.nombre.localeCompare(b.nombre, "es"));

export class AvisoCatalogo extends Error {
  constructor(msg, estado = 400) { super(msg); this.estado = estado; }
}

function definicion(tipo) {
  const t = TIPOS_CATALOGO[tipo];
  if (!t) throw new AvisoCatalogo("Catálogo desconocido.");
  return t;
}

/** Limpia una entrada: nombre sin espacios de más y sigla en mayúsculas con el largo del catálogo. */
export function entradaLimpia(tipo, nombre, codigo) {
  const t = definicion(tipo);
  const n = limpiar(nombre, 60);
  const c = String(codigo == null ? "" : codigo).toUpperCase().replace(/\s+/g, "");
  if (!n) throw new AvisoCatalogo(`Escriba el nombre de la ${t.uno}.`);
  if (!t.codigo.test(c)) throw new AvisoCatalogo(`La sigla debe tener ${t.largoCodigo}${tipo === "ciudades" ? " (por ejemplo CCS)" : " (por ejemplo QL)"}.`);
  return { nombre: n, codigo: c };
}

export async function leerCatalogo(db, tipo) {
  const t = definicion(tipo);
  const r = await db.prepare("SELECT valor FROM ajustes WHERE clave = ?").bind(t.clave).first();
  if (!r) return ordenar(comoLista(SEMILLA[tipo]));
  try {
    const v = JSON.parse(r.valor);
    return Array.isArray(v) ? ordenar(v.filter((x) => x && x.nombre && x.codigo)) : ordenar(comoLista(SEMILLA[tipo]));
  } catch { return ordenar(comoLista(SEMILLA[tipo])); }
}

export async function leerCatalogos(db) {
  return { aerolineas: await leerCatalogo(db, "aerolineas"), ciudades: await leerCatalogo(db, "ciudades") };
}

const guardar = (db, tipo, lista) =>
  db.prepare("INSERT INTO ajustes (clave, valor) VALUES (?1, ?2) ON CONFLICT (clave) DO UPDATE SET valor = ?2").bind(definicion(tipo).clave, JSON.stringify(ordenar(lista))).run();

/** Agrega una entrada. Cualquier usuario puede agregar; la misma pareja otra vez no hace nada. Nunca pisa una existente. */
export async function agregarEntrada(db, tipo, nombre, codigo, extras) {
  const e = conExtras(tipo, entradaLimpia(tipo, nombre, codigo), extras);
  const lista = await leerCatalogo(db, tipo);
  const mismoNombre = lista.find((x) => norm(x.nombre) === norm(e.nombre));
  const mismoCodigo = lista.find((x) => x.codigo === e.codigo);
  if (mismoNombre && mismoNombre.codigo === e.codigo) return { ...mismoNombre, nueva: false };
  if (mismoNombre) throw new AvisoCatalogo(`${mismoNombre.nombre} ya está en la lista con la sigla ${mismoNombre.codigo}. Si hay que cambiarla, lo hace el Administrador en Ajustes.`, 409);
  if (mismoCodigo) throw new AvisoCatalogo(`La sigla ${e.codigo} ya es de ${mismoCodigo.nombre}. Si hay que cambiarla, lo hace el Administrador en Ajustes.`, 409);
  if (lista.length >= MAX_ENTRADAS) throw new AvisoCatalogo("La lista está llena. Borre alguna entrada que no use.");
  lista.push(e);
  await guardar(db, tipo, lista);
  return { ...e, nueva: true };
}

/** Cambia el nombre o la sigla de una entrada (Administrador). `codigoAnterior` identifica cuál. */
export async function editarEntrada(db, tipo, codigoAnterior, nombre, codigo, extras) {
  const e = entradaLimpia(tipo, nombre, codigo);
  const lista = await leerCatalogo(db, tipo);
  const i = lista.findIndex((x) => x.codigo === String(codigoAnterior || "").toUpperCase());
  if (i < 0) throw new AvisoCatalogo("Esa entrada ya no existe.", 404);
  const otraNombre = lista.find((x, j) => j !== i && norm(x.nombre) === norm(e.nombre));
  const otraCodigo = lista.find((x, j) => j !== i && x.codigo === e.codigo);
  if (otraNombre) throw new AvisoCatalogo(`${otraNombre.nombre} ya está en la lista (sigla ${otraNombre.codigo}).`, 409);
  if (otraCodigo) throw new AvisoCatalogo(`La sigla ${e.codigo} ya es de ${otraCodigo.nombre}.`, 409);
  lista[i] = conExtras(tipo, e, extras, lista[i]);
  await guardar(db, tipo, lista);
  return e;
}

/** La razón social y el RIF escritos en una factura quedan en su aerolínea si todavía no los tenía. Nunca pisa los guardados. */
export async function aprenderDatosAerolinea(db, aerolinea, razon, rif) {
  if (!norm(aerolinea)) return null;
  const lista = await leerCatalogo(db, "aerolineas");
  const x = lista.find((e) => norm(e.nombre) === norm(aerolinea));
  if (!x) return null;
  const nuevos = [];
  // Si el proveedor es el mismo nombre de la aerolínea, no se escribió una razón social.
  if (!x.razon_social && razon && norm(razon) !== norm(x.nombre)) { x.razon_social = razon; nuevos.push("razón social"); }
  if (!x.rif && rif) { x.rif = rif; nuevos.push("RIF"); }
  if (!nuevos.length) return null;
  await guardar(db, "aerolineas", lista);
  return { nombre: x.nombre, nuevos };
}
/** La aerolínea del catálogo con ese nombre, o null. */
export async function buscarAerolinea(db, nombre) {
  if (!norm(nombre)) return null;
  return (await leerCatalogo(db, "aerolineas")).find((e) => norm(e.nombre) === norm(nombre)) || null;
}

export async function borrarEntrada(db, tipo, codigo) {
  const lista = await leerCatalogo(db, tipo);
  const resto = lista.filter((x) => x.codigo !== String(codigo || "").toUpperCase());
  if (resto.length === lista.length) throw new AvisoCatalogo("Esa entrada ya no existe.", 404);
  await guardar(db, tipo, resto);
}
