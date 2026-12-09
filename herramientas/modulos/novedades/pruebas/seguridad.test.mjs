// Pruebas de seguridad del módulo de Novedades (prompt 71, parte A). Correr:  node --test "pruebas/*.test.mjs"
// Llaman al Worker (src/index.js) con un KV de mentira en memoria. HTMLRewriter no existe en Node, así que el HTML público
// se prueba con las funciones que lo arman (articuloHTML y metas).
import { test, before } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import worker from "../src/index.js";
import { articuloHTML, metas, tarjeta } from "../src/publico.js";
import { aSlug, SLUG_OK } from "../src/util.js";
import { timingSafeEqual } from "node:crypto";

// crypto.subtle.timingSafeEqual existe en Workers, no en Node: se imita para las pruebas.
if (!crypto.subtle.timingSafeEqual) crypto.subtle.timingSafeEqual = (a, b) => timingSafeEqual(Buffer.from(a.buffer ?? a, a.byteOffset, a.byteLength), Buffer.from(b.buffer ?? b, b.byteOffset, b.byteLength));

const aqui = (r) => fileURLToPath(new URL(r, import.meta.url));
const leer = (r) => fs.readFileSync(aqui(r), "utf8");
const jsonc = (t) => JSON.parse(t.replace(/^\s*\/\/.*$/gm, ""));
const WR = jsonc(leer("../clientes/youtravel/wrangler.jsonc"));
const CLIENTE = WR.vars.CLIENTE;
const CLAVE = "clave-de-prueba-71";

class KV {
  constructor() { this.m = new Map(); this.ttl = new Map(); }
  async get(k, tipo) {
    if (!this.m.has(k)) return null;
    const v = this.m.get(k).v;
    if (tipo === "json") return JSON.parse(typeof v === "string" ? v : new TextDecoder().decode(v));
    if (tipo === "arrayBuffer") return typeof v === "string" ? new TextEncoder().encode(v).buffer : v.buffer;
    return typeof v === "string" ? v : new TextDecoder().decode(v);
  }
  async getWithMetadata(k, tipo) { const x = this.m.get(k); return { value: x ? await this.get(k, tipo) : null, metadata: x ? x.meta : null }; }
  async put(k, v, o = {}) { this.m.set(k, { v, meta: o.metadata }); this.ttl.set(k, o.expirationTtl); }
  async delete(k) { this.m.delete(k); }
  async list({ prefix = "", limit = 1000 } = {}) { return { keys: [...this.m.keys()].filter((k) => k.startsWith(prefix)).slice(0, limit).map((name) => ({ name })) }; }
}

const env = { NOVEDADES: new KV(), PANEL_CLAVE: CLAVE, CLIENTE: JSON.stringify(CLIENTE), ASSETS: { fetch: async () => new Response("estatico", { status: 200 }) } };
const ctx = { waitUntil() {} };

async function llamar(metodo, ruta, { cuerpo, cookie, ip = "10.0.0.1", panel = true, origen, cabeceras = {} } = {}) {
  const h = { "cf-connecting-ip": ip, ...cabeceras };
  if (panel) h["x-panel"] = "1";
  if (cookie) h.cookie = cookie;
  if (origen) h.origin = origen;
  const init = { method: metodo, headers: h };
  if (cuerpo instanceof FormData) init.body = cuerpo;
  else if (cuerpo !== undefined) { init.body = JSON.stringify(cuerpo); h["content-type"] = "application/json"; }
  const r = await worker.fetch(new Request("https://panel.test" + ruta, init), env, ctx);
  const t = await r.text();
  let datos = {}; try { datos = JSON.parse(t); } catch { /* no es JSON */ }
  return { estado: r.status, datos, texto: t, cab: r.headers };
}

let cookie;
async function entrar(ip = "10.0.0.1", clave = CLAVE) {
  const r = await llamar("POST", "/api/panel/entrar", { cuerpo: { clave }, ip });
  if (r.estado === 200) cookie = r.cab.get("set-cookie").split(";")[0];
  return r;
}

const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4, 5, 6, 7, 8]);
const WEBP = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0, 0, 0, 0, 0x57, 0x45, 0x42, 0x50, 1, 2]);
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
const SVG = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"></svg>');

function formulario(campos, archivos = {}) {
  const f = new FormData();
  for (const [k, v] of Object.entries(campos)) f.append(k, v);
  for (const [k, [bytes, nombre, tipo]] of Object.entries(archivos)) f.append(k, new Blob([bytes], { type: tipo }), nombre);
  return f;
}
const BASE = { titulo: "Requisitos para Colombia", subtitulo: "Lo que necesitas para viajar", cuerpo: "Pasaporte vigente.", pais: "Colombia", estado: "publicado" };

before(async () => { assert.equal((await entrar()).estado, 200); });

test("1. un solo usuario: cada cliente tiene su propio KV y las claves no se pueden armar", async () => {
  const dir = aqui("../clientes/");
  const ids = fs.readdirSync(dir).map((c) => jsonc(fs.readFileSync(dir + c + "/wrangler.jsonc", "utf8")).kv_namespaces[0].id);
  assert.equal(new Set(ids).size, ids.length, "dos clientes comparten KV");
  // slug con separadores, prefijos o "../": no existe y no llega a KV
  for (const s of ["..%2Findice", "art:indice", "foto:x", "%2e%2e", "a/b", "indice%00", "ART", "-x", "x-", "a--b"]) {
    const r = await llamar("GET", "/api/novedades/" + s, { cookie });
    assert.equal(r.estado, 404, s);
  }
  assert.ok(!SLUG_OK.test("../indice") && !SLUG_OK.test("a:b"));
  for (const t of ["../../x", "foto:abc", "a/b", "\\u0000"]) assert.match(aSlug(t), SLUG_OK);
});

test("2. nadie se da más permisos: campos extra del formulario se ignoran", async () => {
  const f = formulario({ ...BASE, rol: "admin", admin: "1", slug: "indice", creado: "1", publicado_en: "1", foto: "x" });
  const r = await llamar("POST", "/api/novedades", { cuerpo: f, cookie });
  assert.equal(r.estado, 200);
  assert.equal(r.datos.articulo.slug, "requisitos-para-colombia");
  const guardado = await env.NOVEDADES.get("art:requisitos-para-colombia", "json");
  assert.deepEqual(Object.keys(guardado).sort(), ["actualizado", "creado", "estado", "foto", "pais", "publicado_en", "slug", "subtitulo", "titulo", "cuerpo"].sort());
  assert.ok(guardado.creado > 1e12 && guardado.publicado_en > 1e12);
  assert.equal(await env.NOVEDADES.get("art:indice"), null);
});

test("3 y 7. toda la API exige sesión en el servidor; escribir exige además cabecera y mismo origen", async () => {
  const rutas = [["GET", "/api/novedades"], ["POST", "/api/novedades"], ["GET", "/api/novedades/requisitos-para-colombia"], ["POST", "/api/novedades/requisitos-para-colombia"],
    ["DELETE", "/api/novedades/requisitos-para-colombia"], ["GET", "/api/panel/yo"], ["GET", "/api/panel/registro"], ["GET", "/api/otra-cosa"]];
  const falsas = [undefined, "nov_sesion=", "nov_sesion=1.abc", "nov_sesion=99999999999999.AAAA", "nov_sesion=' OR 1=1--", `nov_sesion=${Date.now() - 1000}.x`];
  for (const [m, r] of rutas) for (const c of falsas) {
    const x = await llamar(m, r, { cookie: c, cuerpo: m === "GET" || m === "DELETE" ? undefined : formulario(BASE) });
    assert.equal(x.estado, 401, `${m} ${r} con ${c}`);
  }
  assert.ok(await env.NOVEDADES.get("art:requisitos-para-colombia"), "el artículo debía seguir ahí");
  // sin cabecera propia o desde otro origen: 403 aunque haya sesión
  assert.equal((await llamar("DELETE", "/api/novedades/requisitos-para-colombia", { cookie, panel: false })).estado, 403);
  assert.equal((await llamar("DELETE", "/api/novedades/requisitos-para-colombia", { cookie, origen: "https://malo.example" })).estado, 403);
  assert.equal((await llamar("POST", "/api/novedades", { cookie, panel: false, cuerpo: formulario(BASE) })).estado, 403);
  assert.ok(await env.NOVEDADES.get("art:requisitos-para-colombia"));
  // el panel solo es la cáscara: sin datos de artículos
  const p = await llamar("GET", "/panel");
  assert.equal(p.estado, 200);
  assert.ok(!p.texto.includes("requisitos-para-colombia"));
  // otros métodos en rutas públicas
  assert.equal((await llamar("POST", "/requisitos", { panel: false })).estado, 405);
  assert.equal((await llamar("DELETE", "/requisitos/requisitos-para-colombia", { panel: false })).estado, 405);
});

test("8. fuerza bruta: 5 fallos bloquean 15 min por conexión; ni la clave buena entra durante el bloqueo", async () => {
  const ip = "10.9.9.9";
  for (let i = 1; i <= 4; i++) assert.equal((await entrar(ip, "mala" + i)).estado, 401);
  const quinto = await entrar(ip, "mala5");
  assert.equal(quinto.estado, 429);
  assert.equal((await entrar(ip, CLAVE)).estado, 429, "la clave correcta no debe entrar bloqueada");
  assert.equal((await entrar("10.9.9.10", CLAVE)).estado, 200, "otra conexión no queda bloqueada");
  const cola = await llamar("POST", "/api/panel/entrar", { cuerpo: {}, ip: "10.9.9.11" });
  assert.equal(cola.estado, 401);
  const sinClave = await llamar("POST", "/api/panel/entrar", { cuerpo: { clave: "" }, ip: "10.9.9.12" });
  assert.equal(sinClave.estado, 401);
  const sinPanelClave = await worker.fetch(new Request("https://panel.test/api/panel/entrar", { method: "POST", headers: { "x-panel": "1" }, body: JSON.stringify({ clave: "" }) }), { ...env, PANEL_CLAVE: undefined }, ctx);
  assert.equal(sinPanelClave.status, 401, "sin PANEL_CLAVE nadie entra, ni con clave vacía");
});

test("8b. muchos fallos repartidos entre conexiones dejan un aviso en el registro", async () => {
  for (let i = 0; i < 25; i++) await entrar("10.5.0." + i, "mala");
  const reg = (await llamar("GET", "/api/panel/registro", { cookie })).datos.registro;
  assert.ok(reg.some((x) => x.accion === "alerta-muchos-fallos"));
  assert.ok(reg.some((x) => x.accion === "bloqueo"));
});

test("9. XSS: título, subtítulo, cuerpo y país se escapan en la página, la lista y la vista previa", async () => {
  const mal = ['<script>alert(1)</script>', '<img src=x onerror=alert(1)>', '"><svg onload=alert(1)>', "'><script>x</script>", "</script><script>alert(1)</script>"];
  for (const [i, p] of mal.entries()) {
    const f = formulario({ titulo: "T" + i + " " + p, subtitulo: p, cuerpo: p + "\n\n" + p, pais: "Colombia", estado: "publicado" });
    const r = await llamar("POST", "/api/novedades", { cuerpo: f, cookie });
    assert.equal(r.estado, 200, JSON.stringify(r.datos));
    assert.match(r.datos.articulo.slug, SLUG_OK, "el enlace solo lleva letras, números y guiones");
    const a = r.datos.articulo;
    const html = articuloHTML(a, CLIENTE, "https://x.test", [{ ...a, fecha: a.publicado_en }]) + metas(CLIENTE, "https://x.test", a, "https://x.test/requisitos/" + a.slug) + tarjeta({ ...a, fecha: a.publicado_en }, CLIENTE);
    assert.ok(!/<script(?![^>]*type="application\/ld\+json")[^>]*>/i.test(html.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/, "")), "script suelto");
    const sinValores = html.replace(/"[^"]*"/g, '""');   // lo que va entre comillas es valor de atributo (escapado), no etiqueta
    assert.ok(!/<[a-z][^>]*\son[a-z]+\s*=/i.test(sinValores), "controlador de eventos dentro de una etiqueta");
    assert.ok(!/content="[^"]*"\s*>\s*<svg/.test(html), "se salió de un atributo");
    // el JSON-LD no puede cerrar su etiqueta
    const ld = metas(CLIENTE, "https://x.test", a, "c").match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1];
    assert.ok(!ld.includes("<"));
  }
  // el panel pinta con textContent y no usa HTML dinámico con datos
  const js = leer("../src/panel.js");
  assert.ok(!/document\.write|eval\(|new Function|insertAdjacentHTML|outerHTML/.test(js));
  const innerHTMLs = js.match(/\.innerHTML\s*=\s*[^;]*;/g) || [];
  for (const l of innerHTMLs) assert.ok(/html;|Cargando sus artículos/.test(l), "innerHTML con algo distinto de íconos fijos: " + l);
  assert.ok(!/href\s*=\s*["']?javascript:/i.test(leer("../src/publico.js")), "el cuerpo no admite enlaces");
});

test("10. fotos: solo JPEG o WebP reales, con tope de tamaño, sin SVG ni PNG disfrazados", async () => {
  const casos = [
    ["svg como jpg", { foto: [SVG, "a.jpg", "image/jpeg"], compartir: [JPEG, "c.jpg", "image/jpeg"] }, 400],
    ["png como webp", { foto: [PNG, "a.webp", "image/webp"], compartir: [JPEG, "c.jpg", "image/jpeg"] }, 400],
    ["texto como jpg", { foto: [new TextEncoder().encode("<?php system($_GET[1]); ?>"), "a.php.jpg", "image/jpeg"], compartir: [JPEG, "c.jpg", "image/jpeg"] }, 400],
    ["compartir webp (debe ser jpeg)", { foto: [WEBP, "a.webp", "image/webp"], compartir: [WEBP, "c.webp", "image/webp"] }, 400],
    ["foto sin compartir", { foto: [JPEG, "a.jpg", "image/jpeg"] }, 400],
    ["foto enorme", { foto: [new Uint8Array(800 * 1024).fill(0xff), "a.jpg", "image/jpeg"], compartir: [JPEG, "c.jpg", "image/jpeg"] }, 400],
  ];
  for (const [nombre, arch, esperado] of casos) {
    const r = await llamar("POST", "/api/novedades", { cuerpo: formulario({ ...BASE, titulo: "Foto " + nombre }, arch), cookie });
    assert.equal(r.estado, esperado, nombre);
  }
  const bien = await llamar("POST", "/api/novedades", { cuerpo: formulario({ ...BASE, titulo: "Foto buena" }, { foto: [WEBP, "../../etc/pasa wd.webp", "image/webp"], compartir: [JPEG, "c.jpg", "image/jpeg"] }), cookie });
  assert.equal(bien.estado, 200);
  const f = bien.datos.articulo.foto;
  assert.match(f.id, /^[a-z0-9]{20}$/);
  assert.ok(f.ext === "webp" && !JSON.stringify(f).includes(".."), "el nombre del archivo no se usa");
  assert.equal((await env.NOVEDADES.getWithMetadata("foto:" + f.id)).metadata.tipo, "image/webp");
  // petición gigante: se corta por el tamaño declarado
  const g = await llamar("POST", "/api/novedades", { cuerpo: formulario(BASE), cookie, cabeceras: { "content-length": String(5 * 1024 * 1024) } });
  assert.equal(g.estado, 413);
  // ids de foto malos no llegan a KV
  for (const id of ["x", "indice", "a".repeat(19), "9".repeat(21)]) {
    const r = await worker.fetch(new Request(`https://panel.test/requisitos/foto/${id}.webp`), env, ctx);
    assert.equal(r.status, 404, id);
  }
});

test("11. KV: claves de artículo solo con slug válido; reservados no se pueden usar", async () => {
  for (const t of ["foto", "compartir", "panel", "registro", "feed"]) {
    const r = await llamar("POST", "/api/novedades", { cuerpo: formulario({ ...BASE, titulo: t }), cookie });
    assert.equal(r.estado, 200);
    assert.notEqual(r.datos.articulo.slug, t);
  }
  assert.ok(await env.NOVEDADES.get("indice"));
});

test("13. registro: quién entró, creó, editó y borró; sin contraseñas; 90 días", async () => {
  const c = await llamar("POST", "/api/novedades", { cuerpo: formulario({ ...BASE, titulo: "Para registro" }), cookie, ip: "10.2.2.2" });
  const slug = c.datos.articulo.slug;
  await llamar("POST", "/api/novedades/" + slug, { cuerpo: formulario({ ...BASE, titulo: "Para registro", subtitulo: "otro" }), cookie, ip: "10.2.2.2" });
  await llamar("DELETE", "/api/novedades/" + slug, { cookie, ip: "10.2.2.2" });
  const reg = (await llamar("GET", "/api/panel/registro", { cookie })).datos.registro;
  const mios = reg.filter((x) => x.slug === slug).map((x) => x.accion).sort();
  assert.deepEqual(mios, ["borrar", "crear", "editar"]);
  assert.ok(reg.some((x) => x.accion === "entrada"));
  assert.ok(!JSON.stringify(reg).includes(CLAVE));
  for (const [k, ttl] of env.NOVEDADES.ttl) if (k.startsWith("reg:")) assert.equal(ttl, 90 * 86400);
});

test("14. cabeceras: panel con CSP estricta y noindex; API noindex; páginas públicas indexables", async () => {
  const p = await llamar("GET", "/panel");
  const csp = p.cab.get("content-security-policy");
  assert.match(csp, /frame-ancestors 'none'/);
  assert.match(csp, /script-src 'self' 'sha256-[A-Za-z0-9+/=]+' 'sha256-[A-Za-z0-9+/=]+';/);
  assert.ok(!/script-src[^;]*unsafe-inline/.test(csp));
  assert.match(csp, /base-uri 'none'/);
  for (const h of ["strict-transport-security", "permissions-policy", "x-content-type-options", "referrer-policy", "x-frame-options"]) assert.ok(p.cab.get(h), h);
  assert.match(p.cab.get("x-robots-tag"), /noindex/);
  assert.match(p.texto, /noindex/);
  // las huellas del CSP corresponden a los scripts reales
  const { createHash } = await import("node:crypto");
  const scripts = [...p.texto.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => "'sha256-" + createHash("sha256").update(m[1]).digest("base64") + "'");
  assert.equal(scripts.length, 2);
  for (const s of scripts) assert.ok(csp.includes(s), "la CSP no cubre un script del panel");
  const a = await llamar("GET", "/api/panel/yo", { cookie });
  assert.match(a.cab.get("x-robots-tag"), /noindex/);
  assert.ok(a.cab.get("strict-transport-security"));
  const r = await llamar("GET", "/api/novedades");
  assert.equal(r.estado, 401);
  assert.match(r.cab.get("x-robots-tag"), /noindex/);
  // robots.txt de la web y la página pública no llevan noindex en las etiquetas que arma el Worker
  assert.ok(!metas(CLIENTE, "https://x.test", { slug: "a", titulo: "A", subtitulo: "b", actualizado: 1, creado: 1, publicado_en: 1 }, "c").includes("noindex"));
  assert.match(fs.readFileSync(aqui("../../../../youtravel/robots.txt"), "utf8"), /Disallow: \/panel[\s\S]*Disallow: \/api\//);
});

test("4 y 5. sin secretos en el repo; .env, .dev.vars y .wrangler fuera de Git", () => {
  const raiz = execSync("git rev-parse --show-toplevel", { cwd: aqui("./") }).toString().trim();
  const carpeta = aqui("../");
  const rastreados = execSync("git ls-files .", { cwd: carpeta }).toString().split("\n").filter(Boolean);
  assert.ok(!rastreados.some((f) => /(^|\/)(\.env|\.dev\.vars|\.wrangler\/)/.test(f)));
  const ignorado = execSync("git check-ignore -v .dev.vars .env .wrangler/x", { cwd: carpeta, stdio: ["ignore", "pipe", "ignore"] }).toString();
  assert.ok(ignorado.includes(".dev.vars") && ignorado.includes(".wrangler"));
  const patron = /(sk-[A-Za-z0-9]{20,}|AKIA[0-9A-Z]{16}|-----BEGIN [A-Z ]*PRIVATE KEY-----|PANEL_CLAVE["']?\s*[:=]\s*["'][^"']{6,}|cfut_[A-Za-z0-9]{20,}|ghp_[A-Za-z0-9]{30,})/;
  for (const f of rastreados.filter((x) => /\.(js|mjs|jsonc|json|md|ps1|py)$/.test(x))) {
    assert.ok(!patron.test(fs.readFileSync(carpeta + f, "utf8")), "posible secreto en " + f);
  }
  void raiz;
});

test("6. montos: Novedades no maneja dinero (no aplica)", () => {
  // Ningún campo numérico del artículo sale del navegador salvo el ancho y el alto de la foto, acotados a 1-4000.
  const api = leer("../src/api.js");
  assert.match(api, /entero\(f\.get\("foto_ancho"\), 1, 4000\)/);
  assert.ok(!/precio|monto|saldo|abono/i.test(api));
});
