// Catálogo de cargos de las facturas (48ze): tipo de servicio, código, descripción, alícuota y precio opcional en dólares.
// Se guarda en la tabla `ajustes` (clave catalogo_cargos), como los catálogos de aerolíneas: sin migración.
// Las facturas guardan sus propios renglones: cambiar o borrar un cargo nunca altera una factura hecha.
import { cent, limpiar, norm, numero } from "./util.js";

const CLAVE = "catalogo_cargos";
const MAX_CARGOS = 300;
export const TIPOS_SERVICIO = ["Boletería", "Hotel", "Paquete turístico", "Otro"];

const boleteria = (codigo, descripcion, alicuota) => ({ tipo: "Boletería", codigo, descripcion, alicuota, precio_usd: null });
const SEMILLA = [
  boleteria("NAC", "Boleto Nº", 8),
  boleteria("TAX", "Tasas y otros impuestos aéreos", 0),
  boleteria("SEBN", "Cargos por servicios de emisión de boleto nacional", 16),
  boleteria("EIVA", "Cargos elaboración de itinerarios de vuelos y asesorías", 16),
  boleteria("MGDS", "Cargos por manejo de sistemas de reservaciones GDS", 16),
  boleteria("GAYT", "Cargos por gastos administrativos", 16),
];

export class AvisoCargo extends Error {
  constructor(msg, estado = 400) { super(msg); this.estado = estado; }
}

const igual = (a, b) => norm(a).trim() === norm(b).trim();
const posicion = (lista, tipo, codigo) => lista.findIndex((x) => igual(x.tipo, tipo) && igual(x.codigo, codigo));

export function cargoLimpio(d) {
  const tipo = limpiar(d && d.tipo, 40);
  const codigo = limpiar(d && d.codigo, 10).toUpperCase();
  const descripcion = limpiar(d && d.descripcion, 160);
  if (!tipo) throw new AvisoCargo("Escriba el tipo de servicio.");
  if (!codigo) throw new AvisoCargo("Escriba el código.");
  if (!descripcion) throw new AvisoCargo("Escriba la descripción.");
  const alicuota = numero(d.alicuota, 0, 100);
  if (alicuota === null) throw new AvisoCargo("Elija la alícuota.");
  const p = d.precio_usd === "" || d.precio_usd == null ? null : numero(d.precio_usd, 0, 1000000);
  return { tipo: TIPOS_SERVICIO.find((t) => igual(t, tipo)) || tipo, codigo, descripcion, alicuota, precio_usd: p ? cent(p) : null };
}

export async function leerCargos(db) {
  const r = await db.prepare("SELECT valor FROM ajustes WHERE clave = ?").bind(CLAVE).first();
  let cargos = SEMILLA;
  if (r) {
    try { const v = JSON.parse(r.valor); if (Array.isArray(v)) cargos = v.filter((x) => x && x.tipo && x.codigo); } catch { /* queda la semilla */ }
  }
  const tipos = [...TIPOS_SERVICIO];
  cargos.forEach((c) => { if (!tipos.some((t) => igual(t, c.tipo))) tipos.push(c.tipo); });
  return { tipos, cargos };
}

const guardar = (db, lista) => db.prepare("INSERT INTO ajustes (clave, valor) VALUES (?1, ?2) ON CONFLICT (clave) DO UPDATE SET valor = ?2")
  .bind(CLAVE, JSON.stringify(lista)).run();

/** Agrega un cargo, o cambia el que se indica en `anterior` ({tipo, codigo}). No se repite el código dentro de un tipo. */
export async function guardarCargo(db, datos, anterior) {
  const cargo = cargoLimpio(datos);
  const lista = [...(await leerCargos(db)).cargos];
  const i = anterior ? posicion(lista, anterior.tipo, anterior.codigo) : -1;
  if (anterior && i < 0) throw new AvisoCargo("Ese cargo ya no existe.", 404);
  const j = posicion(lista, cargo.tipo, cargo.codigo);
  if (j >= 0 && j !== i) throw new AvisoCargo(`El código ${cargo.codigo} ya existe en ${cargo.tipo}.`, 409);
  if (i >= 0) lista[i] = cargo;
  else {
    if (lista.length >= MAX_CARGOS) throw new AvisoCargo("La lista está llena. Borre algún cargo que no use.");
    lista.push(cargo);
  }
  await guardar(db, lista);
  return cargo;
}

export async function borrarCargo(db, tipo, codigo) {
  const lista = [...(await leerCargos(db)).cargos];
  const i = posicion(lista, tipo, codigo);
  if (i < 0) throw new AvisoCargo("Ese cargo ya no existe.", 404);
  lista.splice(i, 1);
  await guardar(db, lista);
}
