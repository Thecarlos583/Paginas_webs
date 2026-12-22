// Pruebas del voucher (48zg): tipo, número automático y editable. Correr:  node --test pruebas/
// Los nombres y cédulas son inventados (ejemplo). Base SQLite en memoria, igual que seguridad.test.mjs.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { api } from "../src/api.js";
import { hashClave } from "../src/util.js";
import { nuevaBase } from "./d1-local.mjs";

const CONF = JSON.parse(fs.readFileSync(new URL("../clientes/youtravel/config.json", import.meta.url), "utf8"));
CONF.panel.separar_ejemplos = false; // estas pruebas trabajan con nombres «(ejemplo)»; el filtro se prueba en ejemplos.test.mjs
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

const LINEA = "Toda anulación o disminución de servicios garantizados y pagados generará un cobro por gastos administrativos (consultar).";

test("un voucher nuevo lleva la plantilla General y se puede cambiar solo para él", async () => {
  const a = await llamar("POST", "/api/admin/documentos", VOUCHER());
  const c = (await ver(a.datos.id)).datos.voucher.condiciones;
  assert.deepEqual(c, { notas: [], texto: [LINEA], plantilla: "general", titulo: "CONDICIONES DEL SERVICIO:" });
  const r = await llamar("PUT", `/api/admin/documentos/${a.datos.id}`, VOUCHER({ condiciones: { ...c, texto: ["Primera línea\nSegunda línea", "Otro párrafo"] } }));
  assert.equal(r.estado, 200);
  assert.deepEqual((await ver(a.datos.id)).datos.voucher.condiciones.texto, ["Primera línea\nSegunda línea", "Otro párrafo"]);
  // La plantilla no se tocó.
  const l = (await llamar("GET", "/api/admin/plantillas")).datos.plantillas;
  assert.deepEqual(l[0].texto, [LINEA]);
  // Sin mandar condiciones al editar, conserva las suyas.
  await llamar("PUT", `/api/admin/documentos/${a.datos.id}`, VOUCHER());
  assert.equal((await ver(a.datos.id)).datos.voucher.condiciones.texto.length, 2);
});

test("las plantillas: la de hotel es la política completa sin cambios, ciudad y todo incluido vacías", async () => {
  const l = (await llamar("GET", "/api/admin/plantillas", undefined, "asesor1")).datos.plantillas;
  assert.deepEqual(l.map((p) => p.id), ["general", "hotel", "ciudad", "todo-incluido"]);
  assert.deepEqual(l[1].notas, CONF.documentos.voucher.notas_destacadas);
  assert.deepEqual(l[1].texto, CONF.documentos.voucher.condiciones);
  for (const p of l.slice(2)) assert.ok(!p.notas.length && !p.texto.length, p.id);
  assert.ok(!l[0].texto.join(" ").includes("NO ES REEMBOLSABLE"), "el recuadro de hotel no se duplica en la General");
});

test("guardar como plantilla: solo el Administrador; se reemplaza o se crea, y las de la agencia no se borran", async () => {
  const cuerpo = { nombre: "Hotel de ciudad", notas: [], texto: ["Texto de ciudad (ejemplo)"] };
  assert.equal((await llamar("PUT", "/api/admin/plantillas", cuerpo, "asesor1")).estado, 403);
  assert.equal((await llamar("PUT", "/api/admin/plantillas", cuerpo)).datos.id, "ciudad");
  const nueva = await llamar("PUT", "/api/admin/plantillas", { nombre: "Crucero (ejemplo)", texto: ["Texto"] });
  assert.equal(nueva.estado, 200);
  let l = (await llamar("GET", "/api/admin/plantillas")).datos.plantillas;
  assert.equal(l.length, 5);
  assert.deepEqual(l.find((p) => p.id === "ciudad").texto, ["Texto de ciudad (ejemplo)"]);
  assert.equal((await llamar("PUT", "/api/admin/plantillas", { id: "general", nombre: "General", texto: [] })).estado, 400);
  assert.equal((await llamar("DELETE", "/api/admin/plantillas?id=general")).estado, 400);
  assert.equal((await llamar("DELETE", `/api/admin/plantillas?id=${nueva.datos.id}`, undefined, "asesor1")).estado, 403);
  assert.equal((await llamar("DELETE", `/api/admin/plantillas?id=${nueva.datos.id}`)).estado, 200);
  l = (await llamar("GET", "/api/admin/plantillas")).datos.plantillas;
  assert.equal(l.length, 4);
});

test("edades según el hotel (48zj): se guardan por voucher, se editan sin cambiar el número y los de antes no las traen", async () => {
  const viejo = await llamar("POST", "/api/admin/documentos", VOUCHER());
  assert.equal((await ver(viejo.datos.id)).datos.voucher.edades, undefined);
  const antes = (await ver(viejo.datos.id)).numero;
  const edades = { adulto: "5", nino_de: "", nino_a: "", inf_de: "", inf_a: "" };
  assert.equal((await llamar("PUT", `/api/admin/documentos/${viejo.datos.id}`, VOUCHER({ edades }))).estado, 200);
  const d = await ver(viejo.datos.id);
  assert.deepEqual(d.datos.voucher.edades, { adulto: 5, nino_de: "", nino_a: "", inf_de: "", inf_a: "" });
  assert.equal(d.numero, antes);
  assert.equal((await llamar("POST", "/api/admin/documentos", VOUCHER({ edades: { ...edades, adulto: "18" } }))).estado, 400);
});
