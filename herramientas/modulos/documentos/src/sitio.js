// Noticias de la web y suscriptores del boletín (prompt 90). Mismo modelo que el resto del panel:
// datos en D1, sesión y rol en cada consulta. Lo público es solo leer las noticias activas y suscribirse.
// Se enciende por agencia en config.json: "secciones": { "noticias": true, "boletin": true }.
import { fechaValida, hoyVE, json, limpiar } from "./util.js";

const MAX_NOTICIAS = 200;
const PUBLICAS = 3;
const MAX_CUERPO = 4 * 1024;
const HORA = 3600 * 1000;
const POR_IP = 10;       // intentos de suscripción por conexión y por hora
const POR_HORA = 200;    // tope de toda la web por hora

export class AvisoSitio extends Error {
  constructor(msg, estado = 400) { super(msg); this.estado = estado; }
}

/* ---------- enlace de una noticia ---------- */

/** Acepta https://, una página de la web o un número de teléfono (se vuelve enlace de WhatsApp). Nada más. */
export function limpiarEnlace(v) {
  const t = limpiar(v, 400);
  if (!t) return "";
  if (/^\+?[\d\s().-]{10,20}$/.test(t)) {
    let n = t.replace(/\D/g, "");
    if (/^0\d{10}$/.test(n)) n = "58" + n.slice(1);
    return "https://wa.me/" + n;
  }
  if (/^[a-z0-9-]+\.html(#[\w-]*)?$/i.test(t) || /^\/(?![/\\])[\w./#?=&%-]*$/.test(t)) return t;
  const u = /^(www\.|wa\.me\/|instagram\.com\/)/i.test(t) ? "https://" + t : t;
  try {
    const x = new URL(u);
    if (x.protocol === "https:" && x.hostname.includes(".") && !x.username && !x.password) return x.href;
  } catch { /* no es un enlace */ }
  throw new AvisoSitio("El enlace no se reconoce. Escriba una dirección que empiece con https://, el nombre de una página (paquetes.html) o un número de WhatsApp.");
}

function limpiarNoticia(d) {
  const titulo = limpiar(d.titulo, 80), texto = limpiar(d.texto, 240, true);
  if (!titulo) throw new AvisoSitio("Escriba el título de la noticia.");
  if (!texto) throw new AvisoSitio("Escriba el texto de la noticia.");
  const desde = d.desde ? fechaValida(d.desde) : "", hasta = d.hasta ? fechaValida(d.hasta) : "";
  if ((d.desde && !desde) || (d.hasta && !hasta)) throw new AvisoSitio("Revise las fechas.");
  if (desde && hasta && hasta < desde) throw new AvisoSitio("La fecha final no puede ser anterior a la de inicio.");
  return { titulo, texto, enlace: limpiarEnlace(d.enlace), desde, hasta, visible: d.visible === false ? 0 : 1 };
}

const CAMPOS = "id, titulo, texto, enlace, visible, desde, hasta, creado";

/* ---------- panel (solo Administrador; la sesión y el rol se revisan en api.js) ---------- */

export async function listarNoticias(db) {
  const { results } = await db.prepare(`SELECT ${CAMPOS} FROM noticias ORDER BY id DESC LIMIT ${MAX_NOTICIAS}`).all();
  return json({ noticias: results, hoy: hoyVE() });
}

export async function crearNoticia(db, d) {
  const n = limpiarNoticia(d);
  const total = await db.prepare("SELECT COUNT(*) AS n FROM noticias").first();
  if (total.n >= MAX_NOTICIAS) throw new AvisoSitio("Hay demasiadas noticias guardadas. Borre las viejas.");
  const ahora = Date.now();
  const r = await db.prepare(
    "INSERT INTO noticias (titulo, texto, enlace, visible, desde, hasta, creado, actualizado) VALUES (?, ?, ?, ?, ?, ?, ?, ?) RETURNING id",
  ).bind(n.titulo, n.texto, n.enlace, n.visible, n.desde, n.hasta, ahora, ahora).first();
  return json({ ok: true, id: r.id });
}

export async function editarNoticia(db, id, d) {
  const n = limpiarNoticia(d);
  const r = await db.prepare(
    "UPDATE noticias SET titulo = ?, texto = ?, enlace = ?, visible = ?, desde = ?, hasta = ?, actualizado = ? WHERE id = ? RETURNING id",
  ).bind(n.titulo, n.texto, n.enlace, n.visible, n.desde, n.hasta, Date.now(), id).first();
  if (!r) throw new AvisoSitio("Esa noticia ya no existe.", 404);
  return json({ ok: true });
}

export async function borrarNoticia(db, id) {
  const r = await db.prepare("DELETE FROM noticias WHERE id = ? RETURNING id").bind(id).first();
  if (!r) throw new AvisoSitio("Esa noticia ya no existe.", 404);
  return json({ ok: true });
}

export async function listarSuscriptores(db) {
  const { results } = await db.prepare("SELECT id, nombre, correo, telefono, creado FROM suscriptores ORDER BY id DESC LIMIT 1000").all();
  const total = await db.prepare("SELECT COUNT(*) AS n FROM suscriptores").first();
  return json({ suscriptores: results, total: total.n });
}

export async function borrarSuscriptor(db, id) {
  const r = await db.prepare("DELETE FROM suscriptores WHERE id = ? RETURNING id").bind(id).first();
  if (!r) throw new AvisoSitio("Ese suscriptor ya no existe.", 404);
  return json({ ok: true });
}

/** Teléfono escrito de forma que Excel lo deje como texto (no le quita el cero ni lo toma como fórmula). */
function telExcel(t) {
  const s = String(t || "").trim();
  if (s.startsWith("+")) return s.replace(/^\+(\d{1,3})\s*/, "(+$1) ");
  return /^\d{5,}$/.test(s) ? s.slice(0, 4) + "-" + s.slice(4) : s;
}

function celda(v) {
  let s = String(v ?? "");
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;       // que Excel no lo ejecute como fórmula
  return '"' + s.replace(/"/g, '""') + '"';
}

/** Separado por punto y coma y con BOM: así lo abre Excel en español con las tildes bien. */
export function csvSuscriptores(filas) {
  const fecha = (ms) => { const [a, m, d] = hoyVE(ms).split("-"); return `${d}/${m}/${a}`; };
  const lineas = [["Nombre", "Correo", "Teléfono", "Fecha"].map(celda).join(";")]
    .concat(filas.map((f) => [f.nombre, f.correo, telExcel(f.telefono), fecha(f.creado)].map(celda).join(";")));
  return "\uFEFF" + lineas.join("\r\n") + "\r\n";
}

export async function exportarSuscriptores(db) {
  const { results } = await db.prepare("SELECT nombre, correo, telefono, creado FROM suscriptores ORDER BY id DESC").all();
  return new Response(csvSuscriptores(results), {
    headers: {
      "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="suscriptores-${hoyVE()}.csv"`,
      "cache-control": "no-store", "x-content-type-options": "nosniff", "x-robots-tag": "noindex, nofollow",
    },
  });
}

/* ---------- público (sin sesión) ---------- */

async function noticiasActivas(db) {
  const hoy = hoyVE();
  const { results } = await db.prepare(
    `SELECT titulo, texto, enlace FROM noticias
     WHERE visible = 1 AND (desde = '' OR desde <= ?1) AND (hasta = '' OR hasta >= ?1)
     ORDER BY creado DESC, id DESC LIMIT ${PUBLICAS}`,
  ).bind(hoy).all();
  return json({ noticias: results });
}

async function contar(db, clave, limite, ahora) {
  const r = await db.prepare(
    `INSERT INTO intentos (clave, n, hasta, vence) VALUES (?1, 1, 0, ?2)
     ON CONFLICT (clave) DO UPDATE SET n = CASE WHEN intentos.vence < ?3 THEN 1 ELSE intentos.n + 1 END,
       vence = CASE WHEN intentos.vence < ?3 THEN ?2 ELSE intentos.vence END
     RETURNING n`,
  ).bind(clave, ahora + HORA, ahora).first();
  return r.n > limite;
}

async function suscribir(req, db) {
  const origen = req.headers.get("origin");
  if (origen && origen !== new URL(req.url).origin) throw new AvisoSitio("Solicitud no permitida.", 403);
  if (!(req.headers.get("content-type") || "").includes("application/json")) throw new AvisoSitio("Solicitud no permitida.", 415);
  const texto = await req.text();
  if (texto.length > MAX_CUERPO) throw new AvisoSitio("Lo que envió es demasiado largo.", 413);
  let d;
  try { d = JSON.parse(texto); } catch { d = null; }
  if (!d || typeof d !== "object") throw new AvisoSitio("No se pudo leer lo que envió. Intente de nuevo.");

  const ahora = Date.now(), ip = req.headers.get("cf-connecting-ip") || "?";
  const muchos = "Ya hubo muchos intentos desde esta conexión. Intente de nuevo en una hora.";
  if (await contar(db, "bol|" + ip, POR_IP, ahora)) throw new AvisoSitio(muchos, 429);
  // campo señuelo: una persona no lo ve; si viene lleno es un programa. Se le responde igual y no se guarda.
  if (d.empresa_web) return json({ ok: true });

  const nombre = limpiar(d.nombre, 80), correo = limpiar(d.correo, 120).toLowerCase(), telefono = limpiar(d.telefono, 30);
  if ([...nombre].length < 2) throw new AvisoSitio("Escriba su nombre.");
  if (!/^[^\s@<>"',;]+@[^\s@<>"',;]+\.[a-z]{2,}$/i.test(correo)) throw new AvisoSitio("Revise el correo: debe verse como nombre@correo.com.");
  if (telefono && !(/^\+?[\d\s().-]+$/.test(telefono) && /^\d{7,15}$/.test(telefono.replace(/\D/g, "")))) {
    throw new AvisoSitio("Revise el teléfono, o déjelo en blanco.");
  }
  if (d.acepta !== true) throw new AvisoSitio("Para suscribirse, marque la casilla de uso de sus datos.");
  if (await contar(db, "bol|todos", POR_HORA, ahora)) throw new AvisoSitio(muchos, 429);

  // Un correo ya guardado no se cambia (nadie puede pisar los datos de otra persona) y se responde igual.
  await db.prepare("INSERT OR IGNORE INTO suscriptores (nombre, correo, telefono, creado) VALUES (?, ?, ?, ?)")
    .bind(nombre, correo, telefono, ahora).run();
  return json({ ok: true });
}

/** Rutas públicas. Devuelve null si la ruta no es de este módulo (o la agencia no la tiene encendida). */
export async function publico(req, env, ruta, conf) {
  const s = conf.secciones || {};
  const esNoticias = ruta === "/api/noticias" && s.noticias, esSuscribir = ruta === "/api/suscribir" && s.boletin;
  if (!esNoticias && !esSuscribir) return null;
  try {
    if (esNoticias) {
      if (req.method !== "GET") return json({ error: "Método no permitido." }, 405);
      return await noticiasActivas(env.DOCUMENTOS);
    }
    if (req.method !== "POST") return json({ error: "Método no permitido." }, 405);
    return await suscribir(req, env.DOCUMENTOS);
  } catch (e) {
    if (e instanceof AvisoSitio) return json({ error: e.message }, e.estado);
    console.error(e && e.stack ? e.stack : e);
    return json({ error: "No pudimos guardar sus datos. Intente de nuevo en un momento." }, 500);
  }
}
