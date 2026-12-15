// Pruebas del voucher (48zg): tipo, número automático y editable. Correr:  node --test pruebas/
// Los nombres y cédulas son inventados (ejemplo). Base SQLite en memoria, igual que seguridad.test.mjs.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { api } from "../src/api.js";
import { hashClave } from "../src/util.js";
import { nuevaBase } from "./d1-local.mjs";

const CONF = JSON.parse(fs.readFileSync(new URL("../clientes/youtravel/config.json", import.meta.url), "utf8"));
const CLAVE = "clave-de-prueba-1";
const db = nuevaBase();
const env = { DOCUMENTOS: db };
const cookies = {};

async function llamar(metodo, ruta, cuerpo, quien = "admin1") {
  const h = { "x-panel": "1", "cf-connecting-ip": "10.0.0.1" };
  if (cookies[quien]) h.cookie = cookies[quien];
  if (cuerpo !== undefined) h["content-type"] = "application/json";
  const r = await api(new Request("https://panel.test" + ruta, { method: metodo, headers: h, body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo) }), env, ruta.split("?")[0], CONF);
  return { estado: r.status, datos: await r.json().catch(() => ({})), cabeceras: r.headers };
}

const VOUCHER = (voucher = {}, emision = "2026-12-14") => ({
  tipo: "voucher",
  emision,
  contenido: {
    cliente: { nombre: "Huésped de Ejemplo (ejemplo)", documento: "V-00000009" },
    viaje: { hotel: "Posada de Ejemplo", ida: "2027-01-10", vuelta: "2027-01-12", adultos: 2 },
    voucher: { estatus: "CONFIRMADO", localizador: "", ...voucher },
  },
});

const ver = async (id) => (await llamar("GET", `/api/admin/documentos/${id}`)).datos.documento;

before(async () => {
  for (const [u, rol] of [["admin1", "admin"], ["asesor1", "asesor"]]) {
    db.sqlite.prepare("INSERT INTO usuarios (usuario, nombre, rol, clave, activo, creado) VALUES (?, ?, ?, ?, 1, ?)").run(u, u, rol, await hashClave(CLAVE, 1000), Date.now());
    const r = await llamar("POST", "/api/admin/entrar", { usuario: u, clave: CLAVE }, "nadie");
    cookies[u] = r.cabeceras.get("set-cookie").split(";")[0];
  }
});

test("el número sale solo, con la fecha y el correlativo, y sube de uno en uno", async () => {
  const a = await llamar("POST", "/api/admin/documentos", VOUCHER());
  const b = await llamar("POST", "/api/admin/documentos", VOUCHER({ localizador: "LOC-1 (ejemplo)" }));
  assert.equal(a.datos.numero, "V-261214-001");
  assert.equal(b.datos.numero, "V-261214-002");
  // Anular no libera el número.
  await llamar("POST", `/api/admin/documentos/${b.datos.id}/anular`, {});
  assert.equal((await llamar("POST", "/api/admin/documentos", VOUCHER())).datos.numero, "V-261214-003");
});

test("no choca con una cotización del mismo día que lleve el mismo correlativo", async () => {
  db.sqlite.prepare("UPDATE contadores SET n = (SELECT n FROM contadores WHERE tipo = 'voucher') WHERE tipo = 'cotizacion'").run();
  db.sqlite.prepare("UPDATE contadores SET n = n + 1 WHERE tipo = 'voucher'").run();
  const c = await llamar("POST", "/api/admin/documentos", { tipo: "cotizacion", emision: "2026-12-14", contenido: { formato: 2, cliente: { nombre: "Cliente (ejemplo)" }, viaje: { destino: "Margarita", adultos: 1 }, renglones: [] } });
  db.sqlite.prepare("UPDATE contadores SET n = n - 1 WHERE tipo = 'voucher'").run();
  const v = await llamar("POST", "/api/admin/documentos", VOUCHER());
  assert.equal(c.estado, 200, JSON.stringify(c.datos));
  assert.equal(v.estado, 200, JSON.stringify(v.datos));
  assert.equal(c.datos.numero, "261214-004");
  assert.equal(v.datos.numero, "V-261214-004");
});

test("tipo de voucher: hospedaje por defecto, paquete si se elige, y los guardados antes no cambian", async () => {
  const h = await llamar("POST", "/api/admin/documentos", VOUCHER());
  const p = await llamar("POST", "/api/admin/documentos", VOUCHER({ clase: "paquete" }));
  assert.equal((await ver(h.datos.id)).datos.voucher.clase, "hospedaje");
  assert.equal((await ver(p.datos.id)).datos.voucher.clase, "paquete");
  // Uno guardado antes del 48zg (sin tipo) se edita y sigue sin tipo: conserva su título y su número.
  const viejo = db.sqlite.prepare("SELECT datos FROM documentos WHERE id = ?").get(h.datos.id);
  const d = JSON.parse(viejo.datos);
  delete d.voucher.clase;
  db.sqlite.prepare("UPDATE documentos SET datos = ?, numero = '0007' WHERE id = ?").run(JSON.stringify(d), h.datos.id);
  const r = await llamar("PUT", `/api/admin/documentos/${h.datos.id}`, VOUCHER({ localizador: "X" }));
  assert.equal(r.estado, 200, JSON.stringify(r.datos));
  const despues = await ver(h.datos.id);
  assert.equal(despues.datos.voucher.clase, undefined);
  assert.equal(despues.numero, "0007");
});

test("cambiar el número pide confirmación, no repite y no reutiliza", async () => {
  const a = await llamar("POST", "/api/admin/documentos", VOUCHER());
  const b = await llamar("POST", "/api/admin/documentos", VOUCHER());
  const cambiar = (id, numero, confirmado = true, quien) => llamar("POST", `/api/admin/documentos/${id}/numero`, { numero, confirmado }, quien);
  assert.equal((await cambiar(a.datos.id, "1223", false)).estado, 400);
  assert.equal((await cambiar(a.datos.id, b.datos.numero)).estado, 400);
  assert.equal((await cambiar(a.datos.id, "261214-099")).estado, 400, "formato de cotización");
  assert.equal((await cambiar(a.datos.id, "V-261214-999")).estado, 400, "número que aún no ha salido");
  assert.equal((await cambiar(a.datos.id, "<b>x</b>")).estado, 400);
  assert.equal((await cambiar(a.datos.id, "1223", true, "asesor1")).estado, 404, "documento ajeno");
  assert.equal((await cambiar(a.datos.id, "1223")).estado, 200);
  assert.equal((await ver(a.datos.id)).numero, "1223");
  assert.equal((await cambiar(b.datos.id, a.datos.numero)).estado, 400, "el anterior no se reutiliza");
  // Editar el voucher no borra el recuerdo del número anterior.
  await llamar("PUT", `/api/admin/documentos/${a.datos.id}`, VOUCHER());
  assert.equal((await cambiar(b.datos.id, a.datos.numero)).estado, 400);
});
