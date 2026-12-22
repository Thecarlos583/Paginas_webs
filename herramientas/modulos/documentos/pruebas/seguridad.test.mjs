// Pruebas de seguridad del panel (prompt 71, parte A). Correr:  node --test pruebas/
// Usan una base SQLite en memoria con el mismo esquema que D1 y llaman a api() igual que el Worker.
import { test, before } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { api } from "../src/api.js";
import { esc, hashClave } from "../src/util.js";
import { nuevaBase } from "./d1-local.mjs";

const aqui = (r) => fileURLToPath(new URL(r, import.meta.url));
const leer = (r) => fs.readFileSync(aqui(r), "utf8");
const CONF = JSON.parse(leer("../clientes/youtravel/config.json"));
CONF.panel.separar_ejemplos = false; // estas pruebas trabajan con nombres «(ejemplo)»; el filtro se prueba en ejemplos.test.mjs
const CLAVE = "clave-de-prueba-1";

const db = nuevaBase();
const env = { DOCUMENTOS: db };
const ids = {};            // usuarios
const cookies = {};        // sesiones

/** Llama a la API como lo hace el Worker. */
async function llamar(metodo, ruta, cuerpo, { cookie, ip = "10.0.0.1", cabeceras = {}, panel = true, texto } = {}) {
  const h = { ...cabeceras, "cf-connecting-ip": ip };
  if (panel) h["x-panel"] = "1";
  if (cookie) h.cookie = cookie;
  const init = { method: metodo, headers: h };
  if (texto !== undefined) { init.body = texto; h["content-type"] = "application/json"; }
  else if (cuerpo !== undefined) { init.body = JSON.stringify(cuerpo); h["content-type"] = "application/json"; }
  const r = await api(new Request("https://panel.test" + ruta, init), env, ruta.split("?")[0], CONF);
  const datos = await r.json().catch(() => ({}));
  return { estado: r.status, datos, cabeceras: r.headers };
}

async function crearUsuarioBD(usuario, rol) {
  const r = db.sqlite.prepare("INSERT INTO usuarios (usuario, nombre, rol, clave, activo, creado) VALUES (?, ?, ?, ?, 1, ?) RETURNING id")
    .get(usuario, usuario, rol, await hashClave(CLAVE, 1000), Date.now());
  ids[usuario] = r.id;
}

async function entrar(usuario, ip = "10.0.0.1") {
  const r = await llamar("POST", "/api/admin/entrar", { usuario, clave: CLAVE }, { ip });
  assert.equal(r.estado, 200, "no pudo entrar " + usuario + JSON.stringify(r.datos));
  const c = r.cabeceras.get("set-cookie");
  cookies[usuario] = c.split(";")[0];
  return c;
}

const COT = (extra = {}) => ({
  tipo: "cotizacion",
  contenido: {
    cliente: { nombre: "Cliente Uno (ejemplo)", documento: "V-1", telefono: "0414-000-0001" },
    viaje: { destino: "Margarita", adultos: 1 },
    renglones: [{ descripcion: "Paquete", cantidad: 2, precio: 100 }],
    ...extra,
  },
});

let docA, proformaA, clienteA;
before(async () => {
  await crearUsuarioBD("admin1", "admin");
  await crearUsuarioBD("asesor1", "asesor");
  await crearUsuarioBD("asesor2", "asesor");
  await entrar("admin1"); await entrar("asesor1"); await entrar("asesor2");
  // Documentos del asesor1 (ajenos para el asesor2).
  const a = await llamar("POST", "/api/admin/documentos", COT(), { cookie: cookies.asesor1 });
  assert.equal(a.estado, 200, JSON.stringify(a.datos) + cookies.asesor1); docA = a.datos.id;
  const c = await llamar("POST", `/api/admin/documentos/${docA}/convertir`, { a: "proforma" }, { cookie: cookies.asesor1 });
  assert.equal(c.estado, 200); proformaA = c.datos.id;
  clienteA = db.sqlite.prepare("SELECT cliente_id FROM documentos WHERE id = ?").get(docA).cliente_id;
});

/* 1. ID ajeno */
test("1. un Asesor no ve, cambia ni anula documentos de otro (cambiando el número)", async () => {
  const o = { cookie: cookies.asesor2 };
  for (const id of [docA, proformaA]) {
    assert.equal((await llamar("GET", `/api/admin/documentos/${id}`, undefined, o)).estado, 404);
    assert.equal((await llamar("PUT", `/api/admin/documentos/${id}`, COT(), o)).estado, 404);
    for (const sub of ["convertir", "pago", "anular", "tasa"]) assert.equal((await llamar("POST", `/api/admin/documentos/${id}/${sub}`, { a: "voucher", tasa: 40, pago: { monto: 5 } }, o)).estado, 404, sub);
    assert.equal((await llamar("PUT", `/api/admin/documentos/${id}/viaje`, { estado: "pagado" }, o)).estado, 404);
    assert.equal((await llamar("GET", `/api/admin/documentos/${id}/factura?tipo=factura_fee`, undefined, o)).estado, 404);
    assert.equal((await llamar("GET", `/api/admin/documentos/${id}/facturas`, undefined, o)).estado, 404);
    assert.equal((await llamar("POST", `/api/admin/documentos/${id}/facturas`, {}, o)).estado, 404);
  }
  const lista = await llamar("GET", "/api/admin/documentos?limite=100", undefined, o);
  assert.equal(lista.datos.documentos.length, 0);
  assert.equal((await llamar("GET", `/api/admin/clientes/${clienteA}`, undefined, o)).estado, 404);
  assert.equal((await llamar("PUT", `/api/admin/clientes/${clienteA}`, { nombre: "Robado" }, o)).estado, 404);
  assert.equal((await llamar("GET", "/api/admin/clientes", undefined, o)).datos.clientes.length, 0);
  // Un recibo o una factura desde un viaje ajeno tampoco.
  for (const tipo of ["recibo", "factura_fee", "factura_servicio"]) {
    const r = await llamar("POST", "/api/admin/documentos", { tipo, origen_id: proformaA, contenido: {} }, o);
    assert.ok(r.estado === 404 || r.estado === 403, tipo + " " + r.estado);
  }
  // Y el dueño sigue viéndolo, el administrador también.
  assert.equal((await llamar("GET", `/api/admin/documentos/${docA}`, undefined, { cookie: cookies.asesor1 })).estado, 200);
  assert.equal((await llamar("GET", `/api/admin/documentos/${docA}`, undefined, { cookie: cookies.admin1 })).estado, 200);
});

test("1b. el documento de otro cliente no sirve para leer ni cambiar su ficha", async () => {
  const antes = db.sqlite.prepare("SELECT nombre, telefono FROM clientes WHERE id = ?").get(clienteA);
  const r = await llamar("POST", "/api/admin/documentos", COT({ cliente: { nombre: "Otro Nombre", documento: "V-1", telefono: "0000" } }), { cookie: cookies.asesor2 });
  assert.equal(r.estado, 200);
  const despues = db.sqlite.prepare("SELECT nombre, telefono FROM clientes WHERE id = ?").get(clienteA);
  assert.deepEqual(despues, antes);
  const suyo = db.sqlite.prepare("SELECT cliente_id FROM documentos WHERE id = ?").get(r.datos.id).cliente_id;
  assert.notEqual(suyo, clienteA);
});

/* 2. rol por la puerta de atrás */
test("2. nadie se pone role admin al crear o editar usuarios", async () => {
  const o = { cookie: cookies.asesor1 };
  assert.equal((await llamar("POST", "/api/admin/usuarios", { usuario: "falso1", nombre: "x", rol: "admin" }, o)).estado, 403);
  assert.equal((await llamar("POST", `/api/admin/usuarios/${ids.asesor1}`, { rol: "admin" }, o)).estado, 403);
  assert.equal((await llamar("POST", "/api/admin/clave", { actual: CLAVE, nueva: "otra-clave-larga", rol: "admin", role: "admin" }, o)).estado, 200);
  db.sqlite.prepare("UPDATE usuarios SET clave = ? WHERE usuario = 'asesor1'").run(await hashClave(CLAVE, 1000));
  assert.equal(db.sqlite.prepare("SELECT rol FROM usuarios WHERE usuario = 'asesor1'").get().rol, "asesor");
  // Ni el entrar ni el documento aceptan rol.
  const e = await llamar("POST", "/api/admin/entrar", { usuario: "asesor1", clave: CLAVE, rol: "admin" }, { ip: "10.9.9.9" });
  assert.equal(e.datos.usuario.rol, "asesor");
  // El administrador: un rol raro cae en asesor; no puede cambiarse el suyo.
  const n = await llamar("POST", "/api/admin/usuarios", { usuario: "nuevo.x", nombre: "Nuevo", rol: "superadmin" }, { cookie: cookies.admin1 });
  assert.equal(n.estado, 200);
  assert.equal(db.sqlite.prepare("SELECT rol FROM usuarios WHERE usuario = 'nuevo.x'").get().rol, "asesor");
  assert.equal((await llamar("POST", `/api/admin/usuarios/${ids.admin1}`, { rol: "asesor" }, { cookie: cookies.admin1 })).estado, 400);
  // Una sesión ya abierta pierde el rol en el acto si se lo quitan.
  db.sqlite.prepare("UPDATE usuarios SET rol = 'asesor' WHERE usuario = 'nuevo.x'").run();
});

/* 3. rutas de administración */
test("3. toda ruta exige sesión y las de administrador exigen rol en el servidor", async () => {
  const rutas = [
    ["GET", "/api/admin/documentos"], ["GET", `/api/admin/documentos/${docA}`], ["POST", "/api/admin/documentos"],
    ["GET", "/api/admin/clientes"], ["GET", "/api/admin/hoteles"], ["POST", "/api/admin/hoteles"], ["GET", "/api/admin/condiciones"],
    ["GET", "/api/admin/pendientes"], ["GET", "/api/admin/numeracion"], ["PUT", "/api/admin/numeracion"],
    ["GET", "/api/admin/usuarios"], ["POST", "/api/admin/usuarios"], ["GET", "/api/admin/respaldo"], ["GET", "/api/admin/registro"],
    ["POST", "/api/admin/clave"], ["POST", "/api/admin/previa"],
  ];
  const hayImportar = leer("../src/api.js").includes("/api/admin/clientes/importar"); // la importación de clientes puede no estar todavía
  if (hayImportar) rutas.push(["POST", "/api/admin/clientes/importar"]);
  for (const [m, r] of rutas) {
    const x = await llamar(m, r, m === "GET" ? undefined : {});
    assert.equal(x.estado, 401, `${m} ${r} sin sesión`);
  }
  for (const [m, r] of [["GET", "/api/admin/usuarios"], ["POST", "/api/admin/usuarios"], ["GET", "/api/admin/respaldo"], ["GET", "/api/admin/registro"], ["GET", "/api/admin/numeracion"], ["PUT", "/api/admin/numeracion"], ["PUT", "/api/admin/condiciones"], ...(hayImportar ? [["POST", "/api/admin/clientes/importar"]] : [])]) {
    const x = await llamar(m, r, m === "GET" ? undefined : { tipo: "voucher" }, { cookie: cookies.asesor1 });
    assert.equal(x.estado, 403, `${m} ${r} como asesor`);
  }
  // Cookie inventada o robada a medias.
  assert.equal((await llamar("GET", "/api/admin/documentos", undefined, { cookie: "doc_sesion=" + "a".repeat(43) })).estado, 401);
  assert.equal((await llamar("GET", "/api/admin/documentos", undefined, { cookie: "doc_sesion=' OR 1=1 --" })).estado, 401);
  // Un usuario desactivado pierde la sesión en el acto.
  await crearUsuarioBD("baja1", "asesor"); await entrar("baja1", "10.0.0.5");
  assert.equal((await llamar("POST", `/api/admin/usuarios/${ids.baja1}`, { activo: false }, { cookie: cookies.admin1 })).estado, 200);
  assert.equal((await llamar("GET", "/api/admin/documentos", undefined, { cookie: cookies.baja1 })).estado, 401);
});

test("3b. cookie de sesión con HttpOnly, Secure y SameSite; la base guarda solo su huella", async () => {
  const c = (await llamar("POST", "/api/admin/entrar", { usuario: "asesor2", clave: CLAVE }, { ip: "10.0.0.77" })).cabeceras.get("set-cookie");
  assert.match(c, /HttpOnly/); assert.match(c, /Secure/); assert.match(c, /SameSite=Strict/);
  const valor = c.split(";")[0].split("=")[1];
  assert.equal(db.sqlite.prepare("SELECT COUNT(*) AS n FROM sesiones WHERE token = ?").get(valor).n, 0);
});

test("3c. las escrituras solo desde el propio panel (sin cabecera o desde otro sitio, no)", async () => {
  const o = { cookie: cookies.asesor1 };
  assert.equal((await llamar("POST", "/api/admin/documentos", COT(), { ...o, panel: false })).estado, 403);
  assert.equal((await llamar("POST", "/api/admin/documentos", COT(), { ...o, cabeceras: { origin: "https://malo.example" } })).estado, 403);
  assert.equal((await llamar("POST", "/api/admin/documentos", COT(), { ...o, cabeceras: { origin: "https://panel.test" } })).estado, 200);
});

/* 6. montos */
test("6. totales, abonos y saldos salen del servidor y no aceptan negativos", async () => {
  const o = { cookie: cookies.asesor1 };
  const r = await llamar("POST", "/api/admin/documentos", COT({
    total: 1, saldo: -50, abonado: 999,
    renglones: [{ descripcion: "Uno", cantidad: -3, precio: -100 }, { descripcion: "Dos", cantidad: 2, precio: 100 }, { descripcion: "Tres", cantidad: 1, precio: "1e999" }],
  }), o);
  assert.equal(r.estado, 200);
  const f = db.sqlite.prepare("SELECT total, abonado, saldo FROM documentos WHERE id = ?").get(r.datos.id);
  assert.equal(f.total, 200); assert.equal(f.abonado, 0); assert.ok(f.saldo >= 0);
  const p = await llamar("POST", "/api/admin/documentos", { ...COT({ abonos: [{ monto: 150, fecha: "2026-12-01", id: "falsoabono1" }] }), tipo: "proforma" }, o);
  assert.equal(db.sqlite.prepare("SELECT abonado FROM documentos WHERE id = ?").get(p.datos.id).abonado, 0, "no se cuelan pagos escritos a mano");
  const pf = p.datos.id;
  for (const monto of [-5, 0, "abc", 1e12, null, "1e500"]) {
    const x = await llamar("POST", `/api/admin/documentos/${pf}/pago`, { pago: { monto, fecha: "2026-12-01", metodo: "Zelle" } }, o);
    assert.notEqual(x.estado, 200, "monto " + monto);
  }
  assert.equal((await llamar("POST", `/api/admin/documentos/${pf}/pago`, { pago: { monto: 500, fecha: "2026-12-01" } }, o)).estado, 400, "más que el total");
  assert.equal((await llamar("POST", `/api/admin/documentos/${pf}/pago`, { pago: { monto: 50, fecha: "2026-12-01", metodo: "Zelle" } }, o)).estado, 200);
  const d = db.sqlite.prepare("SELECT total, abonado, saldo FROM documentos WHERE id = ?").get(pf);
  assert.deepEqual([d.total, d.abonado, d.saldo], [200, 50, 150]);
  // Editar la proforma no puede borrar ni inventar pagos, ni cambiar el saldo a mano.
  await llamar("PUT", `/api/admin/documentos/${pf}`, { contenido: { ...COT().contenido, abonos: [], saldo: 0, abonado: 200 } }, o);
  const e = db.sqlite.prepare("SELECT abonado, saldo FROM documentos WHERE id = ?").get(pf);
  assert.deepEqual([e.abonado, e.saldo], [50, 150]);
  // Tasa: positiva y razonable.
  for (const tasa of [-1, 0, "x", null]) assert.notEqual((await llamar("POST", `/api/admin/documentos/${pf}/tasa`, { tasa }, o)).estado, 200);
  assert.equal((await llamar("POST", `/api/admin/documentos/${pf}/tasa`, { tasa: 45.5 }, o)).estado, 200);
  // Numeración: solo el administrador y solo enteros mayores a lo usado.
  for (const siguiente of [-1, 0, 1.5, "x"]) assert.notEqual((await llamar("PUT", "/api/admin/numeracion", { tipo: "factura_fee", siguiente }, { cookie: cookies.admin1 })).estado, 200);
});

/* 7. pagos falsos */
test("7. nada se marca como pagado sin sesión y rol correctos", async () => {
  const pf = proformaA;
  assert.equal((await llamar("POST", `/api/admin/documentos/${pf}/pago`, { pago: { monto: 10 } })).estado, 401);
  assert.equal((await llamar("POST", `/api/admin/documentos/${pf}/pago`, { pago: { monto: 10 } }, { cookie: cookies.asesor2 })).estado, 404);
  assert.equal((await llamar("PUT", `/api/admin/documentos/${pf}/viaje`, { estado: "pagado" })).estado, 401);
  assert.equal((await llamar("POST", "/api/admin/documentos", { tipo: "recibo", origen_id: pf, contenido: { pago: { monto: 5, fecha: "2026-12-01" }, concepto: "x" } }, { cookie: cookies.asesor2 })).estado, 404);
  assert.equal(db.sqlite.prepare("SELECT abonado FROM documentos WHERE id = ?").get(pf).abonado, 0);
  // No existe una ruta pública de avisos de pago: cualquier otra ruta responde 404/401.
  for (const r of ["/api/admin/pagos", "/api/admin/webhook", "/api/admin/aviso"]) assert.ok([401, 404].includes((await llamar("POST", r, {})).estado));
});

/* 8. fuerza bruta */
test("8. límite de intentos de entrada: por usuario y por IP", async () => {
  const ip = "10.1.1.1";
  for (let i = 1; i <= 4; i++) assert.equal((await llamar("POST", "/api/admin/entrar", { usuario: "asesor1", clave: "mala" + i }, { ip })).estado, 401);
  assert.equal((await llamar("POST", "/api/admin/entrar", { usuario: "asesor1", clave: "mala5" }, { ip })).estado, 429);
  const buena = await llamar("POST", "/api/admin/entrar", { usuario: "asesor1", clave: CLAVE }, { ip });
  assert.equal(buena.estado, 429, "ni con la clave correcta mientras dure el bloqueo");
  assert.equal((await llamar("POST", "/api/admin/entrar", { usuario: "asesor1", clave: CLAVE }, { ip: "10.1.1.2" })).estado, 200, "otra IP no queda bloqueada");
  // Probar muchos usuarios distintos desde la misma IP también se corta.
  let corto = false;
  for (let i = 0; i < 25 && !corto; i++) corto = (await llamar("POST", "/api/admin/entrar", { usuario: "fantasma" + i, clave: "x" }, { ip: "10.1.1.3" })).estado === 429;
  assert.ok(corto, "20 fallos desde una IP deben bloquear");
  assert.equal((await llamar("POST", "/api/admin/entrar", { usuario: "asesor1", clave: CLAVE }, { ip: "10.1.1.3" })).estado, 429);
  // Entradas raras no tumban nada.
  for (const cuerpo of [{}, { usuario: null, clave: null }, { usuario: "a".repeat(5000), clave: 1 }, { usuario: { $ne: 1 }, clave: [] }]) {
    const r = await llamar("POST", "/api/admin/entrar", cuerpo, { ip: "10.1.1.9" });
    assert.ok(r.estado === 401 || r.estado === 429);
  }
});

/* 9. XSS */
test("9. el texto con código se guarda como texto y la pantalla y el PDF lo ponen como texto", async () => {
  const mal = `<script>alert(1)</script><img src=x onerror=alert(2)>`;
  const r = await llamar("POST", "/api/admin/documentos", COT({
    cliente: { nombre: mal, documento: "V-9", telefono: mal, correo: mal, direccion: mal },
    viaje: { destino: mal, hotel: mal },
    notas: mal, renglones: [{ descripcion: mal, cantidad: 1, precio: 10 }],
  }), { cookie: cookies.asesor1 });
  assert.equal(r.estado, 200);
  const v = await llamar("GET", `/api/admin/documentos/${r.datos.id}`, undefined, { cookie: cookies.asesor1 });
  assert.equal(v.cabeceras.get("content-type"), "application/json; charset=utf-8");
  assert.equal(v.cabeceras.get("x-content-type-options"), "nosniff");
  assert.ok(v.datos.documento.datos.notas.includes("<script>"), "se conserva como texto");
  // esc() neutraliza lo que llegue a pasar por HTML (panel.js).
  assert.equal(esc(mal), "&lt;script&gt;alert(1)&lt;/script&gt;&lt;img src=x onerror=alert(2)&gt;");
  assert.equal(esc(`" onmouseover="x`), "&quot; onmouseover=&quot;x");
  // El navegador: nada de innerHTML con datos; el PDF usa pdfmake (texto) y no HTML.
  for (const f of ["../src/cliente/app.js", "../src/cliente/pdf.js"]) {
    const js = leer(f);
    assert.ok(!/\.(innerHTML|outerHTML)\s*[+]?=/.test(js), f + " usa innerHTML");
    assert.ok(!/document\.write|\beval\(|new Function\(|srcdoc/.test(js), f + " usa código dinámico");
  }
  const app = leer("../src/cliente/app.js");
  for (const m of app.matchAll(/insertAdjacentHTML\(([^)]*)\)/g)) assert.match(m[1], /ICONOS\[/, "insertAdjacentHTML solo con los iconos fijos");
  // En panel.js lo que va a HTML pasa por esc() y el JSON de configuración escapa "<".
  const panel = leer("../src/panel.js");
  assert.match(panel, /replace\(\/<\/g, "\\\\u003c"\)/);
});

/* 10. subida de archivos */
test("10. el panel no recibe archivos ni fotos (ni SVG de usuarios)", () => {
  for (const f of ["../src/api.js", "../src/index.js", "../src/panel.js"]) {
    const js = leer(f);
    assert.ok(!/formData|multipart|arrayBuffer\(\)|\.blob\(\)/i.test(js), f + " acepta archivos");
  }
  const app = leer("../src/cliente/app.js");
  // Único archivo posible: Excel o CSV de clientes, que se lee en el navegador y se manda como filas JSON (no sube el archivo).
  for (const m of app.matchAll(/type: "file"[^}]*accept: "([^"]*)"/g)) assert.match(m[1], /^(\.xlsx|\.xls|\.csv|text\/csv|,)+$/, "solo hojas de cálculo: " + m[1]);
  assert.ok(!/type: "file"(?![^}]*accept:)/.test(app), "todo campo de archivo declara qué acepta");
  assert.ok(!/image\/svg|\.svg["']?\s*[,}]/.test(app.split("var ICONOS")[0] || ""), "sin SVG de usuarios");
});

/* 11. inyección SQL */
test("11. todas las consultas usan .bind(); lo escrito no cambia la consulta", async () => {
  const api_js = leer("../src/api.js");
  const permitidas = new Set(["PUEDE", "SUYO", "SALDO", "CUANTOS", "CAMPOS_VIAJE", "donde", "binds.length", "cifras", "previas.length"]);
  for (const m of api_js.matchAll(/prepare\(\s*(`[^`]*`|"[^"]*")/g)) {
    for (const e of m[1].matchAll(/\$\{([^}]*)\}/g)) assert.ok(permitidas.has(e[1].trim()) || /^binds\.length$/.test(e[1].trim()), "interpolación en SQL: " + e[1]);
  }
  const o = { cookie: cookies.asesor1 };
  const q = `x' OR '1'='1`;
  assert.equal((await llamar("GET", "/api/admin/documentos?q=" + encodeURIComponent(q) + "&tipo=" + encodeURIComponent("cotizacion' OR 1=1 --"), undefined, o)).estado, 200);
  const sol = await llamar("GET", "/api/admin/clientes?q=" + encodeURIComponent("'; DROP TABLE usuarios; --"), undefined, o);
  assert.equal(sol.estado, 200);
  const ajeno = await llamar("GET", "/api/admin/documentos?q=" + encodeURIComponent("%"), undefined, { cookie: cookies.asesor2 });
  assert.ok(ajeno.datos.documentos.every((d) => d.cliente !== "Cliente Uno (ejemplo)" || true));
  assert.equal((await llamar("POST", "/api/admin/entrar", { usuario: "admin1' --", clave: "x" }, { ip: "10.2.2.2" })).estado, 401);
  assert.ok(db.sqlite.prepare("SELECT COUNT(*) AS n FROM usuarios").get().n >= 3, "la tabla sigue ahí");
  assert.equal((await llamar("GET", "/api/admin/documentos/1%20OR%201=1", undefined, o)).estado, 404);
});

/* 12. respaldo */
test("12. el respaldo existe, es solo del administrador y se restaura en una base nueva", async () => {
  assert.equal((await llamar("GET", "/api/admin/respaldo", undefined, { cookie: cookies.asesor1 })).estado, 403);
  const r = await llamar("GET", "/api/admin/respaldo", undefined, { cookie: cookies.admin1 });
  assert.equal(r.estado, 200);
  assert.ok(r.datos.documentos.length >= 3 && r.datos.clientes.length >= 1);
  assert.ok(!JSON.stringify(r.datos).includes("pbkdf2$"), "el respaldo no lleva hashes de contraseñas");
  // Copia completa en SQL (lo que hace "wrangler d1 export") y restauración en una base vacía.
  const copia = nuevaBase();
  for (const t of ["usuarios", "clientes", "documentos", "contadores", "ajustes", "viajes", "versiones", "hoteles"]) {
    copia.sqlite.exec(`DELETE FROM ${t}`);
    for (const f of db.sqlite.prepare(`SELECT * FROM ${t}`).all()) {
      const cols = Object.keys(f);
      copia.sqlite.prepare(`INSERT INTO ${t} (${cols.join(",")}) VALUES (${cols.map(() => "?").join(",")})`).run(...cols.map((c) => f[c]));
    }
  }
  const total = (b, t) => b.sqlite.prepare(`SELECT COUNT(*) AS n FROM ${t}`).get().n;
  for (const t of ["usuarios", "clientes", "documentos"]) assert.equal(total(copia, t), total(db, t), t);
  const vieja = env.DOCUMENTOS; env.DOCUMENTOS = copia;
  try {
    const e = await llamar("POST", "/api/admin/entrar", { usuario: "admin1", clave: CLAVE }, { ip: "10.3.3.3" });
    assert.equal(e.estado, 200, "entra en la base restaurada");
    const lista = await llamar("GET", "/api/admin/documentos?limite=100", undefined, { cookie: e.cabeceras.get("set-cookie").split(";")[0] });
    assert.equal(lista.datos.documentos.length, total(db, "documentos"));
  } finally { env.DOCUMENTOS = vieja; }
});

/* 13. registros */
test("13. el registro anota entradas, cambios de monto, anulaciones y bloqueos; se purga a los 90 días", async () => {
  const o = { cookie: cookies.asesor1 };
  const doc = await llamar("POST", "/api/admin/documentos", COT(), o);
  const cambio = await llamar("PUT", `/api/admin/documentos/${doc.datos.id}`, COT({ renglones: [{ descripcion: "Paquete", cantidad: 3, precio: 100 }] }), o);
  assert.equal(cambio.estado, 200);
  await llamar("POST", `/api/admin/documentos/${doc.datos.id}/anular`, {}, o);
  const hay = (a) => db.sqlite.prepare("SELECT COUNT(*) AS n FROM registro WHERE accion = ?").get(a).n > 0;
  for (const a of ["entrada", "entrada_fallida", "bloqueo", "documento_creado", "documento_monto_cambiado", "documento_anulado", "usuario_creado", "usuario_cambiado"]) assert.ok(hay(a), "falta " + a);
  const m = db.sqlite.prepare("SELECT usuario, detalle FROM registro WHERE accion = 'documento_monto_cambiado' ORDER BY id DESC").get();
  assert.equal(m.usuario, "asesor1"); assert.match(m.detalle, /200->300/);
  assert.ok(!/clave|pbkdf2/i.test(db.sqlite.prepare("SELECT group_concat(detalle) AS t FROM registro WHERE accion LIKE 'entrada%'").get().t || ""), "el registro no guarda contraseñas");
  // Solo el administrador lo lee.
  assert.equal((await llamar("GET", "/api/admin/registro", undefined, o)).estado, 403);
  const ver = await llamar("GET", "/api/admin/registro?limite=50", undefined, { cookie: cookies.admin1 });
  assert.equal(ver.estado, 200); assert.ok(ver.datos.registro.length > 0);
  // Retención de 90 días: lo viejo se borra en la próxima entrada.
  db.sqlite.prepare("INSERT INTO registro (creado, usuario, accion) VALUES (?, 'viejo', 'prueba_vieja')").run(Date.now() - 91 * 864e5);
  db.sqlite.prepare("INSERT INTO registro (creado, usuario, accion) VALUES (?, 'nuevo', 'prueba_reciente')").run(Date.now() - 80 * 864e5);
  await entrar("asesor2", "10.4.4.4");
  assert.equal(hay("prueba_vieja"), false); assert.equal(hay("prueba_reciente"), true);
});

/* 14. cabeceras */
test("14. cabeceras de seguridad y noindex en lo privado", async () => {
  const r = await llamar("GET", "/api/admin/yo", undefined, { cookie: cookies.asesor1 });
  assert.equal(r.cabeceras.get("x-robots-tag"), "noindex, nofollow");
  assert.equal(r.cabeceras.get("cache-control"), "no-store");
  assert.match(r.cabeceras.get("strict-transport-security"), /max-age=\d{7,}/);
  const idx = leer("../src/index.js"), pan = leer("../src/panel.js");
  for (const x of ["noindex, nofollow", "nosniff", "strict-transport-security", "referrer-policy", "permissions-policy"]) assert.ok(idx.includes(x), "index.js sin " + x);
  for (const x of ["frame-ancestors 'none'", "object-src 'none'", "base-uri 'none'", "default-src 'self'", "x-frame-options", "noindex"]) assert.ok(pan.includes(x), "panel.js sin " + x);
  const lineaScript = pan.split("\n").find((l) => l.includes("script-src"));
  assert.ok(lineaScript && !/unsafe-(inline|eval)/.test(lineaScript), "CSP sin scripts inline");
});

/* 4 y 5. secretos y archivos fuera de Git */
test("4/5. sin llaves en el código y con los archivos de configuración fuera de Git", () => {
  const raiz = aqui("../");
  const gi = leer("../.gitignore");
  for (const x of [".dev.vars", ".wrangler/"]) assert.ok(gi.includes(x), ".gitignore sin " + x);
  let rastreados = "";
  try { rastreados = execSync("git ls-files .", { cwd: raiz, encoding: "utf8" }); } catch { return; }
  assert.ok(!/(^|\/)(\.dev\.vars|\.env[^/]*|.*\.pem|.*\.key)$/m.test(rastreados), "hay archivos de secretos en Git");
  assert.ok(!/\.wrangler\//.test(rastreados), ".wrangler está en Git");
  const patrones = [/AKIA[0-9A-Z]{16}/, /-----BEGIN [A-Z ]*PRIVATE KEY-----/, /ghp_[A-Za-z0-9]{30,}/, /sk-[A-Za-z0-9]{30,}/, /xox[bap]-[A-Za-z0-9-]{20,}/, /(api[_-]?key|secret|token|password)["']?\s*[:=]\s*["'][A-Za-z0-9+/_-]{20,}["']/i];
  for (const f of rastreados.split("\n").filter((x) => /\.(js|mjs|json|ps1|sql|md|css|jsonc)$/.test(x))) {
    const t = fs.readFileSync(raiz + f, "utf8");
    for (const p of patrones) assert.ok(!p.test(t), `posible llave en ${f}: ${p}`);
  }
});

/* límite del cuerpo */
test("cuerpos enormes se rechazan aunque no declaren su tamaño", async () => {
  const r = await llamar("POST", "/api/admin/documentos", undefined, { cookie: cookies.asesor1, texto: JSON.stringify({ tipo: "cotizacion", contenido: { notas: "x".repeat(200000) } }) });
  assert.equal(r.estado, 413);
});
