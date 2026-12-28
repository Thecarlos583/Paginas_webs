// API del panel de documentos (/api/admin/...). Cada consulta revisa la sesión y el rol:
// el Administrador ve todo; el Asesor solo los documentos de los que es responsable.
import {
  COOKIE, SESION_CORTA_HORAS, SESION_DIAS, aleatorio, claveCorrecta, claveNueva, cookieSesion, fechaValida, hashClave, problemaClave,
  hoyVE, json, leerCookie, limpiar, norm, numero, sha256,
} from "./util.js";
import { SIGUIENTE, TIPOS, idCorto, limpiarContenido, parrafos } from "./contenido.js";
import { FACTURAS, facturaDesdeViaje } from "./factura.js";
import { bloquesPorAerolinea, facturasDeBloques } from "./boletos.js";
import { ESTADOS, estadoAuto, pendientes } from "./viaje.js";
import {
  AvisoSitio, borrarNoticia, borrarSuscriptor, crearNoticia, editarNoticia, exportarSuscriptores, listarNoticias, listarSuscriptores,
} from "./sitio.js";
import { AvisoCatalogo, agregarEntrada, aprenderDatosAerolinea, borrarEntrada, buscarAerolinea, editarEntrada, leerCatalogos } from "./catalogos.js";
import { AvisoCargo, borrarCargo, guardarCargo, leerCargos } from "./cargos.js";

const INTENTOS = 5;
const ESPERA_MS = 15 * 60 * 1000;
const MAX_CUERPO = 96 * 1024;
const USUARIO_OK = /^[a-z0-9._-]{3,30}$/;
const INTENTOS_IP = 20;                 // fallos por IP (cualquier usuario) antes de bloquear
const RETENCION_REGISTRO_MS = 90 * 864e5;

// La configuración del cliente queda guardada con la petición, para no pasarla por todas las funciones.
const CONF = new WeakMap();

class Aviso extends Error {
  constructor(msg, estado = 400, extra = {}) { super(msg); this.estado = estado; this.extra = extra; }
}

export async function api(req, env, ruta, conf) {
  const db = env.DOCUMENTOS;
  const metodo = req.method;
  CONF.set(req, conf);
  try {
    if (metodo !== "GET") {
      // Escrituras solo desde el propio panel: misma página de origen y cabecera propia.
      const origen = req.headers.get("origin");
      if (req.headers.get("x-panel") !== "1" || (origen && origen !== new URL(req.url).origin)) throw new Aviso("Solicitud no permitida.", 403);
      if (Number(req.headers.get("content-length") || 0) > MAX_CUERPO) throw new Aviso("El documento es demasiado largo.", 413);
    }

    if (ruta === "/api/admin/entrar" && metodo === "POST") return await entrar(req, db);
    if (ruta === "/api/admin/salir" && metodo === "POST") return await salir(req, db);

    const yo = await sesion(req, db);
    if (!yo && ruta === "/api/admin/yo") return json({ usuario: null });
    if (!yo) return json({ error: "Su sesión venció. Entre de nuevo.", sesion: false }, 401);

    if (ruta === "/api/admin/yo") return json({ usuario: yo, demo: await esDemo(db) });

    if (metodo !== "GET") await protegerEjemplos(req, db, ruta);

    if (ruta === "/api/admin/documentos") {
      if (metodo === "GET") return await listarDocs(req, db, yo);
      if (metodo === "POST") return await nuevoDoc(req, db, yo);
    }
    let m = ruta.match(/^\/api\/admin\/documentos\/(\d{1,9})(?:\/(convertir|pago|anular|factura|facturas|viaje|tasa|numero))?$/);
    if (m) {
      const id = Number(m[1]);
      if (!m[2] && metodo === "GET") return await verDoc(db, yo, id);
      if (!m[2] && metodo === "PUT") return await editarDoc(req, db, yo, id);
      if (m[2] === "convertir" && metodo === "POST") return await convertir(db, yo, id, conf, await cuerpo(req).catch(() => ({})));
      if (m[2] === "pago" && metodo === "POST") return await registrarPago(req, db, yo, id);
      if (m[2] === "anular" && metodo === "POST") return await anular(db, yo, id);
      if (m[2] === "factura" && metodo === "GET") return await prepararFactura(req, db, yo, id, conf);
      if (m[2] === "viaje" && metodo === "PUT") return await marcarViaje(req, db, yo, id);
      if (m[2] === "tasa" && metodo === "POST") return await actualizarTasa(req, db, yo, id);
      if (m[2] === "numero" && metodo === "POST") return await cambiarNumero(req, db, yo, id, conf);
      if (m[2] === "facturas" && metodo === "GET") return await prepararBloques(db, yo, id, conf);
      if (m[2] === "facturas" && metodo === "POST") return await generarFacturas(req, db, yo, id, conf);
    }

    // Vista previa: limpia y calcula igual que al guardar, pero no escribe nada.
    if (ruta === "/api/admin/previa" && metodo === "POST") {
      const d = await cuerpo(req);
      if (!TIPOS.includes(d.tipo) || d.tipo === "recibo") throw new Aviso("Sin vista previa para este documento.");
      try {
        const r = limpiarContenido(d.tipo, d.contenido);
        if (r.datos.formato === 2) r.datos.condiciones = (await condicionesDe(db, conf, d.tipo)).texto;
        if (r.datos.voucher) r.datos.voucher.condiciones = r.datos.voucher.condiciones || (await condicionesNuevas(db, conf));
        return json(r);
      } catch (e) { throw comoAviso(e); }
    }

    if (ruta === "/api/admin/pendientes" && metodo === "GET") return await verPendientes(req, db, yo);
    if (ruta === "/api/admin/numeracion") {
      if (yo.rol !== "admin") throw new Aviso("Esta parte es solo para el administrador.", 403);
      if (metodo === "GET") return await verNumeracion(db, conf);
      if (metodo === "PUT") { const r = await guardarNumeracion(req, db); await anotar(db, yo, "numeracion_cambiada"); return r; }
    }

    if (ruta === "/api/admin/registro" && metodo === "GET") {
      if (yo.rol !== "admin") throw new Aviso("Esta parte es solo para el administrador.", 403);
      return await verRegistro(req, db);
    }

    if (ruta === "/api/admin/hoteles") {
      if (metodo === "GET") return await listarHoteles(db);
      if (metodo === "POST") { const r = await guardarHotel(req, db); await anotar(db, yo, "hotel_guardado"); return r; }
    }
    // Plantillas de condiciones del voucher (48zg): las ve cualquiera con sesión; las cambia el Administrador.
    if (ruta === "/api/admin/plantillas") {
      if (metodo === "GET") return json({ plantillas: await plantillasVoucher(db, conf) });
      if (yo.rol !== "admin") throw new Aviso("Solo el Administrador cambia las plantillas.", 403);
      if (metodo === "PUT") { const r = await guardarPlantilla(req, db, conf); await anotar(db, yo, "plantilla_guardada"); return r; }
      if (metodo === "DELETE") { const r = await borrarPlantilla(req, db, conf); await anotar(db, yo, "plantilla_borrada"); return r; }
    }
    // Catálogos de aerolíneas y ciudades (48zl): los ve y los amplía cualquiera con sesión; editar o borrar es del Administrador.
    if (ruta === "/api/admin/catalogos") {
      try {
        if (metodo === "GET") return json(await leerCatalogos(db));
        if (metodo === "POST") {
          const d = await cuerpo(req);
          // La razón social y el RIF al crearla solo los pone el Administrador (los demás, desde una factura).
          const r = await agregarEntrada(db, String(d.tipo || ""), d.nombre, d.codigo, yo.rol === "admin" ? d : undefined);
          if (r.nueva) await anotar(db, yo, "catalogo_agregado", `${d.tipo}: ${r.nombre} (${r.codigo})`);
          return json({ ok: true, entrada: { nombre: r.nombre, codigo: r.codigo }, nueva: r.nueva });
        }
        if (yo.rol !== "admin") throw new Aviso("Solo el Administrador edita o borra estas listas.", 403);
        if (metodo === "PUT") {
          const d = await cuerpo(req);
          const r = await editarEntrada(db, String(d.tipo || ""), d.codigo_anterior, d.nombre, d.codigo, d);
          await anotar(db, yo, "catalogo_editado", `${d.tipo}: ${r.nombre} (${r.codigo})`);
          return json({ ok: true, entrada: r });
        }
        if (metodo === "DELETE") {
          const q = new URL(req.url).searchParams;
          await borrarEntrada(db, q.get("tipo") || "", q.get("codigo") || "");
          await anotar(db, yo, "catalogo_borrado", `${q.get("tipo")}: ${q.get("codigo")}`);
          return json({ ok: true });
        }
      } catch (e) { if (e instanceof AvisoCatalogo) throw new Aviso(e.message, e.estado); throw e; }
    }
    // Catálogo de cargos de las facturas (48ze): lo ven todos; lo cambia el Administrador.
    if (ruta === "/api/admin/cargos") {
      try {
        if (metodo === "GET") return json(await leerCargos(db));
        if (yo.rol !== "admin") throw new Aviso("Solo el Administrador cambia la lista de cargos.", 403);
        if (metodo === "POST" || metodo === "PUT") {
          const d = await cuerpo(req);
          const r = await guardarCargo(db, d.cargo, metodo === "PUT" ? d.anterior || {} : null);
          await anotar(db, yo, metodo === "PUT" ? "cargo_editado" : "cargo_agregado", `${r.tipo}: ${r.codigo}`);
          return json({ ok: true, cargo: r });
        }
        if (metodo === "DELETE") {
          const q = new URL(req.url).searchParams;
          await borrarCargo(db, q.get("tipo") || "", q.get("codigo") || "");
          await anotar(db, yo, "cargo_borrado", `${q.get("tipo")}: ${q.get("codigo")}`);
          return json({ ok: true });
        }
      } catch (e) { if (e instanceof AvisoCargo) throw new Aviso(e.message, e.estado); throw e; }
    }
    // Noticias de la web y suscriptores del boletín (prompt 90): todo es solo del Administrador.
    if (/^\/api\/admin\/(noticias|suscriptores)(\/|\.|$)/.test(ruta)) {
      if (yo.rol !== "admin") throw new Aviso("Esta parte es solo para el administrador.", 403);
      const s = conf.secciones || {};
      try {
        if (s.noticias && ruta === "/api/admin/noticias" && metodo === "GET") return await listarNoticias(db);
        if (s.noticias && ruta === "/api/admin/noticias" && metodo === "POST") {
          const r = await crearNoticia(db, await cuerpo(req)); await anotar(db, yo, "noticia_creada"); return r;
        }
        m = ruta.match(/^\/api\/admin\/noticias\/(\d{1,9})$/);
        if (s.noticias && m && metodo === "PUT") { const r = await editarNoticia(db, Number(m[1]), await cuerpo(req)); await anotar(db, yo, "noticia_cambiada"); return r; }
        if (s.noticias && m && metodo === "DELETE") { const r = await borrarNoticia(db, Number(m[1])); await anotar(db, yo, "noticia_borrada"); return r; }
        if (s.boletin && ruta === "/api/admin/suscriptores" && metodo === "GET") return await listarSuscriptores(db);
        if (s.boletin && ruta === "/api/admin/suscriptores.csv" && metodo === "GET") { await anotar(db, yo, "suscriptores_exportados"); return await exportarSuscriptores(db); }
        m = ruta.match(/^\/api\/admin\/suscriptores\/(\d{1,9})$/);
        if (s.boletin && m && metodo === "DELETE") { const r = await borrarSuscriptor(db, Number(m[1])); await anotar(db, yo, "suscriptor_borrado"); return r; }
      } catch (e) { if (e instanceof AvisoSitio) throw new Aviso(e.message, e.estado); throw e; }
      return json({ error: "No encontrado." }, 404);
    }
    if (ruta === "/api/admin/condiciones") {
      if (metodo === "GET") return json({ condiciones: await condicionesDe(db, conf, new URL(req.url).searchParams.get("tipo") || "voucher") });
      if (metodo === "PUT") { const r = await guardarCondiciones(req, db, yo); await anotar(db, yo, "condiciones_cambiadas"); return r; }
    }

    if (ruta === "/api/admin/clientes" && metodo === "GET") return await listarClientes(req, db, yo);
    if (ruta === "/api/admin/clientes/importar" && metodo === "POST") {
      if (yo.rol !== "admin") throw new Aviso("Esta parte es solo para el administrador.", 403);
      return await importarClientes(req, db, yo);
    }
    m = ruta.match(/^\/api\/admin\/clientes\/(\d{1,9})$/);
    if (m && metodo === "GET") return await verCliente(db, yo, Number(m[1]));
    if (m && metodo === "PUT") return await editarCliente(req, db, yo, Number(m[1]));

    if (ruta === "/api/admin/clave" && metodo === "POST") return await cambiarClave(req, db, yo);

    if (ruta.startsWith("/api/admin/usuarios") || ruta === "/api/admin/respaldo") {
      if (yo.rol !== "admin") throw new Aviso("Esta parte es solo para el administrador.", 403);
      if (ruta === "/api/admin/respaldo" && metodo === "GET") { await anotar(db, yo, "respaldo_descargado"); return await respaldo(db); }
      if (ruta === "/api/admin/usuarios" && metodo === "GET") return await listarUsuarios(db);
      if (ruta === "/api/admin/usuarios" && metodo === "POST") return await crearUsuario(req, db, yo);
      m = ruta.match(/^\/api\/admin\/usuarios\/(\d{1,9})$/);
      if (m && metodo === "POST") return await cambiarUsuario(req, db, yo, Number(m[1]));
    }
    return json({ error: "No encontrado." }, 404);
  } catch (e) {
    if (e instanceof Aviso) return json({ error: e.message, ...e.extra }, e.estado);
    throw e;
  }
}

async function cuerpo(req) {
  let texto;
  try { texto = await req.text(); } catch { throw new Aviso("No se pudo leer lo que envió. Intente de nuevo."); }
  // Tope real del cuerpo (la cabecera content-length se puede omitir con envío por partes).
  if (texto.length > MAX_CUERPO) throw new Aviso("El documento es demasiado largo.", 413);
  try { return JSON.parse(texto); } catch { throw new Aviso("No se pudo leer lo que envió. Intente de nuevo."); }
}

/* ---------- registro de actividad (se guarda 90 días) ---------- */

/** Anota quién hizo qué. Si falla, no tumba la operación. */
async function anotar(db, yo, accion, detalle = "", ip = "") {
  try {
    await db.prepare("INSERT INTO registro (creado, usuario_id, usuario, accion, detalle, ip) VALUES (?, ?, ?, ?, ?, ?)")
      .bind(Date.now(), yo ? yo.id : null, yo ? yo.usuario : "", accion, String(detalle).slice(0, 300), ip).run();
  } catch (e) { console.error("registro:", e && e.message); }
}

async function verRegistro(req, db) {
  const q = new URL(req.url).searchParams;
  const limite = Math.min(500, Math.max(1, Number(q.get("limite")) || 100));
  const accion = q.get("accion") || "";
  const { results } = accion
    ? await db.prepare("SELECT id, creado, usuario, accion, detalle, ip FROM registro WHERE accion = ? ORDER BY id DESC LIMIT ?").bind(accion, limite).all()
    : await db.prepare("SELECT id, creado, usuario, accion, detalle, ip FROM registro ORDER BY id DESC LIMIT ?").bind(limite).all();
  return json({ registro: results });
}

/* ---------- sesión ---------- */

export async function sesionAdmin(req, db) {
  const yo = db && (await sesion(req, db));
  return !!(yo && yo.rol === "admin");
}

/* ---------- ejemplos aparte ----------
   Es un ejemplo lo que lleva «(ejemplo)» en el nombre del cliente. No se marca ni se cambia nada en la base:
   solo se filtra. Las listas y los totales de siempre los dejan fuera y no se pueden tocar. */
const ES_EJEMPLO = "(ejemplo)";
const esEjemplo = (nombre) => String(nombre || "").toLowerCase().includes(ES_EJEMPLO);
function filtroEjemplos(req, columna) {
  if (!((CONF.get(req) || {}).panel || {}).separar_ejemplos) return "";
  const solo = req && new URL(req.url).searchParams.get("ejemplos") === "1";
  return ` AND ${columna} ${solo ? "" : "NOT "}LIKE '%${ES_EJEMPLO}%'`;
}

async function protegerEjemplos(req, db, ruta) {
  if (!((CONF.get(req) || {}).panel || {}).separar_ejemplos) return;
  let fila = null, m;
  if ((m = ruta.match(/^\/api\/admin\/documentos\/(\d{1,9})(?:\/|$)/))) fila = await db.prepare("SELECT cliente_nombre AS n FROM documentos WHERE id = ?").bind(Number(m[1])).first();
  else if ((m = ruta.match(/^\/api\/admin\/clientes\/(\d{1,9})$/))) fila = await db.prepare("SELECT nombre AS n FROM clientes WHERE id = ?").bind(Number(m[1])).first();
  else if (ruta === "/api/admin/documentos") {
    const d = await cuerpo(req.clone()).catch(() => ({}));
    if (Number.isInteger(d.origen_id)) fila = await db.prepare("SELECT cliente_nombre AS n FROM documentos WHERE id = ?").bind(d.origen_id).first();
    if (!(fila && esEjemplo(fila.n))) fila = { n: d.contenido && d.contenido.cliente && d.contenido.cliente.nombre };
  }
  if (fila && esEjemplo(fila.n)) throw new Aviso("Es un ejemplo: solo se puede mirar. Para trabajar, haga el documento con el nombre del cliente.", 409);
}

async function sesion(req, db) {
  const valor = leerCookie(req, COOKIE);
  if (!/^[A-Za-z0-9_-]{40,60}$/.test(valor)) return null;
  const r = await db.prepare(
    `SELECT u.id, u.usuario, u.nombre, u.rol FROM sesiones s JOIN usuarios u ON u.id = s.usuario_id
     WHERE s.token = ? AND s.vence > ? AND u.activo = 1`,
  ).bind(await sha256(valor), Date.now()).first();
  return r || null;
}

async function esDemo(db) {
  const r = await db.prepare("SELECT valor FROM ajustes WHERE clave = 'demo'").first();
  return !!(r && r.valor === "1");
}

/** Cuenta un intento fallido en `clave`; al llegar al límite bloquea 15 minutos. Devuelve { n, bloqueado }. */
async function contarFallo(db, clave, limite, ahora) {
  const r = await db.prepare(
    `INSERT INTO intentos (clave, n, hasta, vence) VALUES (?1, 1, 0, ?2)
     ON CONFLICT (clave) DO UPDATE SET n = CASE WHEN intentos.vence < ?3 THEN 1 ELSE intentos.n + 1 END, vence = ?2
     RETURNING n`,
  ).bind(clave, ahora + ESPERA_MS, ahora).first();
  if (r.n >= limite) {
    await db.prepare("UPDATE intentos SET n = 0, hasta = ? WHERE clave = ?").bind(ahora + ESPERA_MS, clave).run();
    return { n: r.n, bloqueado: true };
  }
  return { n: r.n, bloqueado: false };
}

async function entrar(req, db) {
  const d = await cuerpo(req);
  const usuario = String(d.usuario || "").trim().toLowerCase().slice(0, 40);
  const ip = req.headers.get("cf-connecting-ip") || "local";
  const clave = `${ip}|${usuario}`;
  const claveIp = `${ip}|*`;           // contador por IP: probar muchos usuarios distintos tampoco sirve
  const ahora = Date.now();

  const bloq = await db.prepare("SELECT MAX(hasta) AS hasta FROM intentos WHERE clave IN (?1, ?2)").bind(clave, claveIp).first();
  if (bloq && bloq.hasta > ahora) {
    const min = Math.max(1, Math.ceil((bloq.hasta - ahora) / 60000));
    throw new Aviso(`Por seguridad, espere ${min} ${min === 1 ? "minuto" : "minutos"} antes de intentar de nuevo.`, 429, { bloqueado: true, espera: Math.ceil((bloq.hasta - ahora) / 1000) });
  }

  const u = usuario ? await db.prepare("SELECT id, usuario, nombre, rol, clave, activo FROM usuarios WHERE usuario = ?").bind(usuario).first() : null;
  const ok = await claveCorrecta(d.clave, u && u.activo ? u.clave : "");
  if (ok) {
    const token = aleatorio(32);
    // «Mantener mi sesión en este dispositivo»: viene encendido; solo un `false` explícito la acorta.
    const recordar = d.recordar !== false;
    const dura = recordar ? SESION_DIAS * 864e5 : SESION_CORTA_HORAS * 3600e3;
    await db.batch([
      db.prepare("DELETE FROM intentos WHERE clave = ?").bind(clave),
      db.prepare("DELETE FROM intentos WHERE vence < ? AND hasta < ?").bind(ahora, ahora),
      db.prepare("DELETE FROM sesiones WHERE vence < ?").bind(ahora),
      db.prepare("INSERT INTO sesiones (token, usuario_id, vence) VALUES (?, ?, ?)").bind(await sha256(token), u.id, ahora + dura),
    ]);
    // Retención: lo de más de 90 días se borra (si la tabla aún no existe, la entrada sigue funcionando).
    try { await db.prepare("DELETE FROM registro WHERE creado < ?").bind(ahora - RETENCION_REGISTRO_MS).run(); } catch (e) { console.error("registro:", e && e.message); }
    await anotar(db, u, "entrada", "", ip);
    return json({ ok: true, usuario: { id: u.id, usuario: u.usuario, nombre: u.nombre, rol: u.rol } }, 200,
      { "set-cookie": cookieSesion(token, recordar ? SESION_DIAS * 86400 : null) });
  }

  const porUsuario = await contarFallo(db, clave, INTENTOS, ahora);
  const porIp = await contarFallo(db, claveIp, INTENTOS_IP, ahora);
  await anotar(db, null, "entrada_fallida", `usuario: ${usuario.slice(0, 40)}`, ip);
  if (porUsuario.bloqueado || porIp.bloqueado) {
    // Aviso: muchos intentos fallidos seguidos desde la misma IP.
    await anotar(db, null, "bloqueo", porIp.bloqueado ? "muchos intentos desde una IP" : `usuario: ${usuario.slice(0, 40)}`, ip);
    throw new Aviso("Por seguridad, espere 15 minutos antes de intentar de nuevo.", 429, { bloqueado: true, espera: ESPERA_MS / 1000 });
  }
  const quedan = INTENTOS - porUsuario.n;
  throw new Aviso(`Usuario o contraseña incorrectos. ${quedan === 1 ? "Le queda 1 intento." : `Le quedan ${quedan} intentos.`}`, 401);
}

async function salir(req, db) {
  const valor = leerCookie(req, COOKIE);
  if (valor) await db.prepare("DELETE FROM sesiones WHERE token = ?").bind(await sha256(valor)).run();
  return json({ ok: true }, 200, { "set-cookie": cookieSesion("", 0) });
}

/* ---------- documentos ---------- */

// Filtro de permisos: el Administrador ve todo, el Asesor solo lo suyo.
const PUEDE = "(?1 = 'admin' OR d.usuario_id = ?2)";

function filaCorta(r) {
  return {
    id: r.id, tipo: r.tipo, numero: r.numero, estado: r.estado, emision: r.emision, cliente_id: r.cliente_id,
    cliente: r.cliente_nombre, destino: r.destino, total: r.total, abonado: r.abonado, saldo: r.saldo,
    asesor: r.asesor || "", creado: r.creado,
  };
}

async function listarDocs(req, db, yo) {
  const u = new URL(req.url);
  const q = norm(u.searchParams.get("q") || "").slice(0, 60);
  const tipo = TIPOS.includes(u.searchParams.get("tipo")) ? u.searchParams.get("tipo") : "";
  const limite = Math.min(100, Math.max(1, Number(u.searchParams.get("limite")) || 30));
  const binds = [yo.rol, yo.id];
  let donde = PUEDE;
  if (tipo) { binds.push(tipo); donde += ` AND d.tipo = ?${binds.length}`; }
  for (const palabra of q.split(" ").filter(Boolean).slice(0, 5)) {
    binds.push(`%${palabra}%`);
    donde += ` AND d.busqueda LIKE ?${binds.length}`;
  }
  donde += filtroEjemplos(req, "d.cliente_nombre");
  binds.push(limite);
  const { results } = await db.prepare(
    `SELECT d.*, u.nombre AS asesor FROM documentos d LEFT JOIN usuarios u ON u.id = d.usuario_id
     WHERE ${donde} ORDER BY d.creado DESC LIMIT ?${binds.length}`,
  ).bind(...binds).all();
  return json({ documentos: results.map(filaCorta) });
}

async function docVisible(db, yo, id) {
  const r = await db.prepare(
    `SELECT d.*, u.nombre AS asesor FROM documentos d LEFT JOIN usuarios u ON u.id = d.usuario_id WHERE d.id = ?3 AND ${PUEDE}`,
  ).bind(yo.rol, yo.id, id).first();
  if (!r) throw new Aviso("Ese documento no existe o no tiene permiso para verlo.", 404);
  return { ...filaCorta(r), usuario_id: r.usuario_id, origen_id: r.origen_id, cadena_id: r.cadena_id, actualizado: r.actualizado, datos: JSON.parse(r.datos) };
}

async function cadenaDe(db, yo, doc) {
  const { results } = await db.prepare(
    `SELECT d.id, d.tipo, d.numero, d.estado, d.origen_id, d.emision, d.total, json_extract(d.datos, '$.factura.aerolinea') AS aerolinea,
      json_extract(d.datos, '$.factura.proveedor') AS proveedor FROM documentos d WHERE d.cadena_id = ?3 AND ${PUEDE} ORDER BY d.creado`,
  ).bind(yo.rol, yo.id, doc.cadena_id || doc.id).all();
  return results;
}

async function verDoc(db, yo, id) {
  const doc = await docVisible(db, yo, id);
  return json({ documento: doc, cadena: await cadenaDe(db, yo, doc), viaje: await viajeDe(db, yo, doc), versiones: await versionesDe(db, doc) });
}

/* ---------- tasa de una proforma ---------- */

async function versionesDe(db, doc) {
  if (doc.tipo !== "proforma") return [];
  const { results } = await db.prepare(
    `SELECT v.id, v.creado, v.tasa_anterior, v.tasa_nueva, v.datos, u.nombre AS quien FROM versiones v
     LEFT JOIN usuarios u ON u.id = v.usuario_id WHERE v.documento_id = ? ORDER BY v.id DESC LIMIT 20`,
  ).bind(doc.id).all();
  return results.map((r) => ({ ...r, datos: JSON.parse(r.datos) }));
}

// Guarda cómo estaba la proforma antes de cambiarle la tasa. `doc.datos` es lo anterior.
function sentenciaVersion(db, doc, tasaNueva, yo, ahora) {
  const antes = doc.datos.bs || {};
  return db.prepare("INSERT INTO versiones (documento_id, creado, usuario_id, tasa_anterior, tasa_nueva, datos) VALUES (?, ?, ?, ?, ?, ?)")
    .bind(doc.id, ahora, yo.id, antes.mostrar ? antes.tasa : null, tasaNueva, JSON.stringify(doc.datos));
}

/** Mismo código, misma fecha de emisión y mismos datos: solo cambian la tasa y la fecha de la conversión. */
async function actualizarTasa(req, db, yo, id) {
  const doc = await docVisible(db, yo, id);
  if (!puedeEditar(yo, doc)) throw new Aviso("No puede editar este documento.", 403);
  if (doc.tipo !== "proforma") throw new Aviso("La tasa se actualiza en la proforma.");
  if (doc.estado === "anulado") throw new Aviso("Este documento está anulado.");
  const tasa = numero((await cuerpo(req)).tasa, 0.0001, 100000000);
  if (tasa === null) throw new Aviso("Escriba la tasa BCV.");
  const antes = doc.datos.bs || {};
  const bs = { mostrar: true, tasa, fecha: hoyVE() };
  if (antes.mostrar && antes.tasa === tasa && antes.fecha === bs.fecha) return json({ ok: true, igual: true });
  const ahora = Date.now();
  await db.batch([
    sentenciaVersion(db, doc, tasa, yo, ahora),
    db.prepare("UPDATE documentos SET datos = ?2, actualizado = ?3 WHERE id = ?1").bind(id, JSON.stringify({ ...doc.datos, bs }), ahora),
  ]);
  await anotar(db, yo, "tasa_cambiada", `${doc.numero} ${antes.mostrar ? antes.tasa : "sin"}->${tasa}`);
  return json({ ok: true });
}

/* ---------- viaje (la cadena) y pendientes ---------- */

const CAMPOS_VIAJE = `d.id, d.tipo, d.numero, d.estado, d.cadena_id, d.emision, d.cliente_nombre, d.destino, d.abonado, d.saldo,
  json_extract(d.datos, '$.viaje.ida') AS ida, json_extract(d.datos, '$.viaje.vuelta') AS vuelta, json_extract(d.datos, '$.validez_dias') AS validez`;

async function viajeDe(db, yo, doc) {
  const k = doc.cadena_id || doc.id;
  const { results } = await db.prepare(`SELECT ${CAMPOS_VIAJE} FROM documentos d WHERE d.cadena_id = ?3 AND ${PUEDE} ORDER BY d.creado`).bind(yo.rol, yo.id, k).all();
  const marca = await db.prepare("SELECT estado FROM viajes WHERE cadena_id = ?").bind(k).first();
  const auto = estadoAuto(results, hoyVE());
  return { estado: marca ? marca.estado : auto, auto, manual: marca ? marca.estado : "" };
}

async function marcarViaje(req, db, yo, id) {
  const doc = await docVisible(db, yo, id);
  if (!puedeEditar(yo, doc)) throw new Aviso("No puede cambiar este viaje.", 403);
  const d = await cuerpo(req);
  const k = doc.cadena_id || doc.id;
  if (!d.estado) await db.prepare("DELETE FROM viajes WHERE cadena_id = ?").bind(k).run();
  else {
    if (!ESTADOS.includes(d.estado)) throw new Aviso("Estado desconocido.");
    await db.prepare("INSERT INTO viajes (cadena_id, estado, actualizado) VALUES (?1, ?2, ?3) ON CONFLICT (cadena_id) DO UPDATE SET estado = ?2, actualizado = ?3")
      .bind(k, d.estado, Date.now()).run();
  }
  return json({ ok: true, viaje: await viajeDe(db, yo, doc) });
}

async function verPendientes(req, db, yo) {
  const donde = PUEDE + filtroEjemplos(req, "d.cliente_nombre");
  const { results } = await db.prepare(`SELECT ${CAMPOS_VIAJE} FROM documentos d WHERE ${donde} ORDER BY d.creado DESC LIMIT 3000`).bind(yo.rol, yo.id).all();
  const m = await db.prepare("SELECT cadena_id, estado FROM viajes").all();
  return json(pendientes(results.reverse(), new Map(m.results.map((x) => [x.cadena_id, x.estado])), hoyVE()));
}

/* ---------- facturas internas ---------- */

async function prepararFactura(req, db, yo, id, conf) {
  const tipo = new URL(req.url).searchParams.get("tipo");
  if (!FACTURAS.includes(tipo)) throw new Aviso("Tipo de factura desconocido.");
  const doc = await docVisible(db, yo, id);
  const cliente = await db.prepare("SELECT telefono, direccion FROM clientes WHERE id = ?").bind(doc.cliente_id).first();
  const { results } = await db.prepare(`SELECT d.tipo, d.numero, d.datos FROM documentos d WHERE d.cadena_id = ?3 AND d.estado = 'activo' AND ${PUEDE} ORDER BY d.creado`)
    .bind(yo.rol, yo.id, doc.cadena_id || doc.id).all();
  const docs = results.map((r) => ({ ...r, datos: JSON.parse(r.datos) }));
  const contenido = facturaDesdeViaje(tipo, doc, docs, cliente, conf);
  // 48zu: la razón social y el RIF guardados de la aerolínea llegan ya puestos.
  const aero = await buscarAerolinea(db, contenido.factura.aerolinea);
  if (aero) {
    contenido.factura.proveedor = aero.razon_social || contenido.factura.proveedor;
    contenido.factura.proveedor_rif = aero.rif || contenido.factura.proveedor_rif;
  }
  return json({ contenido });
}

async function nuevaFactura(db, yo, d, conf) {
  // Desde el inicio («Nueva factura») no hay viaje: queda como documento suelto, igual que un recibo hecho desde cero.
  if (!Number.isInteger(d.origen_id)) {
    return json({ ok: true, ...(await crearDoc(db, { tipo: d.tipo, contenido: d.contenido, emision: fechaValida(d.emision), yo, usuarioId: yo.id }, conf)) });
  }
  const origen = await docVisible(db, yo, d.origen_id);
  if (!puedeEditar(yo, origen)) throw new Aviso("No puede facturar este viaje.", 403);
  if (origen.estado === "anulado") throw new Aviso("Ese documento está anulado.");
  const cadena = origen.cadena_id || origen.id;
  // 48zw: «Agregar factura de otra aerolínea» es la única vía para una segunda Factura 1 en el expediente.
  if (d.otra === true && d.tipo === "factura_servicio" && origen.tipo === "factura_servicio") return await otraFactura(db, yo, d, conf, origen, cadena);
  // Un viaje tiene una factura activa de cada tipo: para rehacerla, se anula la anterior.
  const ya = await db.prepare("SELECT id, numero FROM documentos WHERE cadena_id = ? AND tipo = ? AND estado = 'activo' LIMIT 1").bind(cadena, d.tipo).first();
  if (ya) return json({ ok: true, ...ya, existia: true });
  const hecho = await crearDoc(db, { tipo: d.tipo, contenido: d.contenido, emision: fechaValida(d.emision), yo, usuarioId: origen.usuario_id, origenId: origen.id, cadenaId: cadena }, conf);
  return json({ ok: true, ...hecho });
}

/**
 * 48zw: la Factura 1 de otra aerolínea, en el mismo expediente. Si ya hay una activa de esa aerolínea, se pregunta
 * antes de guardar (`repetida`); con `confirmada` se guarda igual. `envio` identifica el formulario: dos toques, una factura.
 */
async function otraFactura(db, yo, d, conf, origen, cadena) {
  const envio = limpiar(d.envio, 40);
  const { datos } = limpiarContenido(d.tipo, d.contenido);
  const { results } = await db.prepare(
    `SELECT id, tipo, numero, json_extract(datos, '$.factura.aerolinea') AS aerolinea, json_extract(datos, '$.factura.proveedor') AS proveedor,
      json_extract(datos, '$.envio') AS envio FROM documentos WHERE cadena_id = ? AND tipo = 'factura_servicio' AND estado = 'activo' ORDER BY creado`,
  ).bind(cadena).all();
  const esta = envio && results.find((h) => h.envio === envio);
  if (esta) return json({ ok: true, id: esta.id, numero: esta.numero, existia: true });
  const aerolinea = datos.factura.aerolinea || datos.factura.proveedor;
  const igual = d.confirmada !== true && aerolinea && facturaDe(results, "factura_servicio", aerolinea);
  if (igual) return json({ ok: true, repetida: { numero: igual.numero, aerolinea } });
  const hecho = await crearDoc(db, { tipo: d.tipo, contenido: d.contenido, emision: fechaValida(d.emision), yo, usuarioId: origen.usuario_id, origenId: origen.id, cadenaId: cadena, envio }, conf);
  return json({ ok: true, ...hecho });
}

/* ---------- facturas por aerolínea ---------- */

// Los documentos activos del viaje, de dónde salen los datos (la proforma) y las facturas ya hechas.
async function viajeFacturable(db, yo, id) {
  const origen = await docVisible(db, yo, id);
  if (!puedeEditar(yo, origen)) throw new Aviso("No puede facturar este viaje.", 403);
  if (origen.estado === "anulado") throw new Aviso("Ese documento está anulado.");
  const cadena = origen.cadena_id || origen.id;
  const { results } = await db.prepare(`SELECT d.id, d.tipo, d.numero, d.datos FROM documentos d WHERE d.cadena_id = ?3 AND d.estado = 'activo' AND ${PUEDE} ORDER BY d.creado`)
    .bind(yo.rol, yo.id, cadena).all();
  const docs = results.map((r) => ({ ...r, datos: JSON.parse(r.datos) }));
  const de = (t) => [...docs].reverse().find((d) => d.tipo === t);
  const base = de("proforma") || de("cotizacion") || de("comprobante") || origen;
  const ficha = await db.prepare("SELECT telefono, direccion FROM clientes WHERE id = ?").bind(origen.cliente_id).first();
  const c = base.datos.cliente;
  const datos = { ...base.datos, cliente: { ...c, direccion: c.direccion || (ficha && ficha.direccion) || "", telefono: c.telefono || (ficha && ficha.telefono) || "" } };
  const hechas = docs.filter((d) => FACTURAS.includes(d.tipo)).map((d) => ({ id: d.id, tipo: d.tipo, numero: d.numero, proveedor: d.datos.factura.proveedor, aerolinea: d.datos.factura.aerolinea || "" }));
  return { origen, cadena, datos, hechas };
}

// Se compara por la aerolínea del catálogo (el proveedor puede ser su razón social); las de antes solo tienen el proveedor.
const facturaDe = (hechas, tipo, aerolinea) => hechas.find((h) => h.tipo === tipo && (tipo === "factura_fee" || norm(h.aerolinea || h.proveedor).trim() === norm(aerolinea).trim()));
/** Lo que se escribió la primera vez queda en la aerolínea para la próxima factura. */
async function aprenderAerolinea(db, yo, tipo, datos) {
  if (tipo !== "factura_servicio") return;
  const f = datos.factura;
  const r = await aprenderDatosAerolinea(db, f.aerolinea, f.proveedor, f.proveedor_rif);
  if (r) await anotar(db, yo, "catalogo_editado", `aerolineas: ${r.nombre} (${r.nuevos.join(" y ")} desde una factura)`);
}

async function prepararBloques(db, yo, id, conf) {
  const { datos, hechas } = await viajeFacturable(db, yo, id);
  const cfg = conf.documentos;
  const bloques = [];
  for (const b of bloquesPorAerolinea(datos, datos.cliente)) {
    const aero = await buscarAerolinea(db, b.aerolinea);
    bloques.push({ ...b, razon_social: (aero && aero.razon_social) || "", proveedor_rif: (aero && aero.rif) || b.proveedor_rif, iva: cfg.factura_servicio.iva, hecha: facturaDe(hechas, "factura_servicio", b.aerolinea) || null });
  }
  return json({
    cliente: datos.cliente.nombre,
    tasa: datos.bs && datos.bs.tasa ? datos.bs.tasa : "", tasa_fecha: hoyVE(),
    bloques,
    fee: cfg.factura_fee.renglones.map((r) => ({ ...r, alicuota: r.alicuota ?? cfg.factura_fee.iva, precio_usd: 0 })),
    fee_hecha: facturaDe(hechas, "factura_fee") || null,
  });
}

/** Crea de una vez la factura de cada aerolínea y la del fee. Las que ya existen no se repiten. */
async function generarFacturas(req, db, yo, id, conf) {
  const { origen, cadena, datos, hechas } = await viajeFacturable(db, yo, id);
  const pedido = await cuerpo(req);
  let nuevas;
  try {
    nuevas = facturasDeBloques({ base: datos, pedido }, conf).filter((f) => !facturaDe(hechas, f.tipo, f.contenido.factura.aerolinea || f.contenido.factura.proveedor));
    // Se revisan todas antes de crear la primera: o salen todas o ninguna.
    nuevas.forEach((f) => limpiarContenido(f.tipo, f.contenido));
  } catch (e) { throw comoAviso(e); }
  const creadas = [];
  for (const f of nuevas) {
    if (f.tipo === "factura_fee") {
      f.contenido.factura.fact_ref = [...hechas, ...creadas].filter((h) => h.tipo === "factura_servicio").map((h) => h.numero).join(", ");
      f.contenido.factura.fact_rel = "paga";
    }
    const hecho = await crearDoc(db, { tipo: f.tipo, contenido: f.contenido, emision: fechaValida(pedido.emision), yo, usuarioId: origen.usuario_id, origenId: origen.id, cadenaId: cadena }, conf);
    creadas.push({ ...hecho, tipo: f.tipo });
  }
  return json({ ok: true, creadas });
}

async function inicioDe(db, tipo, conf) {
  const r = await db.prepare("SELECT valor FROM ajustes WHERE clave = ?").bind("inicio_" + tipo).first();
  return Math.max(1, Math.floor(Number(r ? r.valor : conf.documentos[tipo]?.numero_inicial) || 1));
}

async function verNumeracion(db, conf) {
  const numeracion = [];
  for (const tipo of FACTURAS) {
    const c = await db.prepare("SELECT n FROM contadores WHERE tipo = ?").bind(tipo).first();
    numeracion.push({ tipo, siguiente: Math.max((c ? c.n : 0) + 1, await inicioDe(db, tipo, conf)) });
  }
  return json({ numeracion });
}

async function guardarNumeracion(req, db) {
  const d = await cuerpo(req);
  if (!FACTURAS.includes(d.tipo)) throw new Aviso("Tipo desconocido.");
  const n = Number(d.siguiente);
  if (!Number.isInteger(n) || n < 1 || n > 9999999) throw new Aviso("Escriba un número entero.");
  const c = await db.prepare("SELECT n FROM contadores WHERE tipo = ?").bind(d.tipo).first();
  if (c && n <= c.n) throw new Aviso(`Ya se usó hasta el ${c.n}. El siguiente debe ser mayor.`);
  await db.prepare("INSERT INTO ajustes (clave, valor) VALUES (?1, ?2) ON CONFLICT (clave) DO UPDATE SET valor = ?2").bind("inicio_" + d.tipo, String(n)).run();
  return json({ ok: true });
}

/**
 * Cambiar a mano el número de un voucher, solo con confirmación. Ningún número se repite ni se reutiliza:
 * el anterior queda guardado en el documento y no se puede poner en otro.
 */
async function cambiarNumero(req, db, yo, id, conf) {
  const doc = await docVisible(db, yo, id);
  if (!puedeEditar(yo, doc)) throw new Aviso("No puede editar este documento.", 403);
  if (doc.tipo !== "voucher") throw new Aviso("Solo el número del voucher se cambia a mano.");
  if (doc.estado === "anulado") throw new Aviso("Este documento está anulado. No se puede editar.");
  const d = await cuerpo(req);
  if (d.confirmado !== true) throw new Aviso("Falta confirmar el cambio de número.");
  const numero = limpiar(d.numero, 30).toUpperCase().replace(/\s+/g, "");
  if (!/^[A-Z0-9][A-Z0-9-]{0,29}$/.test(numero)) throw new Aviso("Use solo letras, números y guiones.");
  if (numero === doc.numero) return json({ ok: true, id, numero });
  const cfg = conf.documentos.voucher || {};
  // Los formatos de los otros documentos quedan reservados: si no, el sistema chocaría al llegar a ese número.
  const otros = Object.entries(conf.documentos).filter(([t, c]) => t !== "voucher" && c.prefijo).map(([, c]) => c.prefijo.toUpperCase());
  if (/^\d{6,8}-\d+$/.test(numero) || otros.some((p) => numero.startsWith(p + "-"))) throw new Aviso("Ese formato es de otro tipo de documento. Use el del voucher.");
  if (cfg.numero_fecha) {
    const auto = numero.match(new RegExp(`^${cfg.numero_letra ? cfg.numero_letra + "-" : ""}\\d{6,8}-(\\d+)$`));
    const c = await db.prepare("SELECT n FROM contadores WHERE tipo = 'voucher'").first();
    if (auto && Number(auto[1]) > (c ? c.n : 0)) throw new Aviso("Ese número todavía no ha salido: lo asigna el sistema solo.");
  }
  const usado = await db.prepare(
    `SELECT id FROM documentos WHERE id <> ?2 AND (upper(numero) = ?1
       OR EXISTS (SELECT 1 FROM json_each(documentos.datos, '$.numeros_anteriores') WHERE upper(value) = ?1)) LIMIT 1`,
  ).bind(numero, id).first();
  if (usado) throw new Aviso("Ese número ya se usó. Escriba otro.");
  const datos = { ...doc.datos, numeros_anteriores: [...(doc.datos.numeros_anteriores || []), doc.numero].slice(-20) };
  await db.prepare("UPDATE documentos SET numero = ?2, datos = ?3, busqueda = ?4 || ' ' || lower(replace(?2, '-', ' ')), actualizado = ?5 WHERE id = ?1")
    .bind(id, numero, JSON.stringify(datos), textoBusqueda(datos), Date.now()).run();
  await anotar(db, yo, "numero_cambiado", `${doc.numero} -> ${numero}`);
  return json({ ok: true, id, numero });
}

function puedeEditar(yo, doc) {
  return yo.rol === "admin" || doc.usuario_id === yo.id;
}

function limpiarDocumento(v) {
  return limpiar(v, 30).toUpperCase().replace(/\s+/g, "");
}

/** Guarda o actualiza el cliente del documento y devuelve su id. */
async function guardarCliente(db, c, yo) {
  const ahora = Date.now();
  const documento = limpiarDocumento(c.documento);
  const busqueda = `${norm(c.nombre)} ${norm(documento)} ${String(c.telefono || "").replace(/\D/g, "")}`.trim();
  let id = null;
  if (c.id) {
    const r = await db.prepare(`SELECT c.id FROM clientes c WHERE c.id = ?3 AND ${SUYO}`).bind(yo.rol, yo.id, c.id).first();
    if (r) id = r.id;
  }
  if (!id && documento) {
    // Solo entre los clientes que puede ver: el documento de otro cliente no sirve para leerlo ni cambiarlo.
    const r = await db.prepare(`SELECT c.id FROM clientes c WHERE c.documento = ?3 AND ${SUYO}`).bind(yo.rol, yo.id, documento).first();
    if (r) id = r.id;
  }
  if (!id) {
    const { results } = await db.prepare(`SELECT c.id, c.nombre FROM clientes c WHERE c.busqueda LIKE ?3 AND ${SUYO} LIMIT 20`).bind(yo.rol, yo.id, norm(c.nombre) + "%").all();
    const igual = results.find((x) => norm(x.nombre) === norm(c.nombre));
    if (igual) id = igual.id;
  }
  if (id) {
    await db.prepare(
      `UPDATE clientes SET nombre = ?2, documento = CASE WHEN ?3 = '' THEN documento ELSE ?3 END,
       telefono = CASE WHEN ?4 = '' THEN telefono ELSE ?4 END, correo = CASE WHEN ?5 = '' THEN correo ELSE ?5 END,
       busqueda = ?6, actualizado = ?7, direccion = CASE WHEN ?8 = '' THEN direccion ELSE ?8 END,
       contacto = CASE WHEN ?9 = '' THEN contacto ELSE ?9 END WHERE id = ?1`,
    ).bind(id, c.nombre, documento, c.telefono, c.correo, busqueda, ahora, c.direccion || "", c.contacto || "").run();
    return id;
  }
  const r = await db.prepare(
    `INSERT INTO clientes (nombre, documento, telefono, correo, busqueda, creado_por, creado, actualizado, direccion, contacto)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id`,
  ).bind(c.nombre, documento, c.telefono, c.correo, busqueda, yo.id, ahora, ahora, c.direccion || "", c.contacto || "").first();
  return r.id;
}

function textoBusqueda(datos) {
  return norm(`${datos.cliente.nombre} ${datos.cliente.documento} ${datos.viaje.destino} ${datos.viaje.hotel}`);
}

/**
 * Crea un documento con su número. El número sale del contador en la misma transacción que el INSERT
 * (D1 hace las escrituras una tras otra), y "numero" es UNIQUE: dos personas guardando a la vez nunca reciben el mismo.
 */
async function crearDoc(db, { tipo, contenido, emision, yo, usuarioId, origenId = null, cadenaId = null, envio = "" }, conf, previas = []) {
  const { datos, total, abonado, saldo } = limpiarContenido(tipo, contenido);
  datos.cliente.id = await guardarCliente(db, datos.cliente, yo);
  datos.cliente.documento = limpiarDocumento(datos.cliente.documento);
  const cfg = conf.documentos[tipo] || {};
  // Los documentos con el formato de la agencia se numeran como los suyos: fecha y correlativo (261205-007).
  const dia = emision || hoyVE();
  const porFecha = (datos.formato === 2 || datos.voucher) && cfg.numero_fecha;
  // numero_letra: distingue los números por fecha que usan el mismo formato (la columna "numero" es única).
  const prefijo = porFecha ? (cfg.numero_letra ? cfg.numero_letra + "-" : "") + (porFecha === "AAAAMMDD" ? dia : dia.slice(2)).replace(/-/g, "") : cfg.prefijo ?? tipo.slice(0, 3).toUpperCase();
  const cifras = porFecha ? Math.min(6, Math.max(2, Number(cfg.numero_cifras) || 3)) : 4;
  if (datos.formato === 2) datos.condiciones = (await condicionesDe(db, conf, tipo)).texto;
  const inicial = await inicioDe(db, tipo, conf);
  const ahora = Date.now();
  // 48zw: con `envio`, la segunda petición del mismo formulario no consume número ni inserta (todo en la misma transacción).
  if (envio) datos.envio = envio;
  const res = await db.batch([
    ...previas,
    db.prepare(`UPDATE contadores SET n = MAX(n + 1, ?2) WHERE tipo = ?1
      AND (?4 = '' OR NOT EXISTS (SELECT 1 FROM documentos WHERE cadena_id = ?3 AND json_extract(datos, '$.envio') = ?4))`).bind(tipo, inicial, cadenaId, envio),
    db.prepare(
      `INSERT INTO documentos (tipo, numero, cliente_id, usuario_id, creado_por, origen_id, cadena_id, emision,
         cliente_nombre, destino, total, abonado, saldo, datos, busqueda, creado, actualizado)
       SELECT ?1, ?2 || CASE WHEN ?2 = '' THEN '' ELSE '-' END || printf('%0${cifras}d', n), ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?14,
         ?15 || ' ' || CASE WHEN ?2 = '' THEN ?1 ELSE lower(?2) END || ' ' || printf('%04d', n), ?16, ?16
       FROM contadores WHERE tipo = ?1
         AND (?17 = '' OR NOT EXISTS (SELECT 1 FROM documentos WHERE cadena_id = ?7 AND json_extract(datos, '$.envio') = ?17)) RETURNING id, numero`,
    ).bind(tipo, prefijo, datos.cliente.id, usuarioId, yo.id, origenId, cadenaId, emision || hoyVE(),
      datos.cliente.nombre, datos.viaje.destino, total, abonado, saldo, JSON.stringify(datos), textoBusqueda(datos), ahora, envio),
    db.prepare("UPDATE documentos SET cadena_id = id WHERE cadena_id IS NULL"),
  ]);
  const fila = res[previas.length + 1].results[0];
  if (!fila) {
    const ya = await db.prepare("SELECT id, numero FROM documentos WHERE cadena_id = ? AND json_extract(datos, '$.envio') = ? LIMIT 1").bind(cadenaId, envio).first();
    return { id: ya.id, numero: ya.numero, existia: true };
  }
  await anotar(db, yo, "documento_creado", `${fila.numero} total ${total} abonado ${abonado}`);
  await aprenderAerolinea(db, yo, tipo, datos);
  return { id: fila.id, numero: fila.numero };
}

async function nuevoDoc(req, db, yo) {
  const d = await cuerpo(req);
  if (!TIPOS.includes(d.tipo)) throw new Aviso("Tipo de documento desconocido.");
  try {
    if (d.tipo === "recibo") return await nuevoRecibo(db, yo, d, CONF.get(req));
    if (FACTURAS.includes(d.tipo)) return await nuevaFactura(db, yo, d, CONF.get(req));
    const contenido = sinPagosAjenos(d.tipo, d.contenido);
    if (d.tipo === "voucher" && contenido.voucher) contenido.voucher = { ...contenido.voucher, clase: contenido.voucher.clase || "hospedaje", condiciones: contenido.voucher.condiciones || (await condicionesNuevas(db, CONF.get(req))) };
    const hecho = await crearDoc(db, { tipo: d.tipo, contenido, emision: fechaValida(d.emision), yo, usuarioId: yo.id }, CONF.get(req));
    return json({ ok: true, ...hecho });
  } catch (e) { throw comoAviso(e); }
}


/**
 * Recibo de pago. Desde cero no toca nada. Desde una proforma (o un comprobante): si el abono ya está
 * registrado, solo lo certifica (no se descuenta otra vez); si es nuevo, se suma a la proforma.
 */
async function nuevoRecibo(db, yo, d, conf) {
  const contenido = { ...(d.contenido || {}) };
  contenido.sumo = false; contenido.proforma = "";
  const emision = fechaValida(d.emision);
  if (!Number.isInteger(d.origen_id)) {
    return json({ ok: true, ...(await crearDoc(db, { tipo: "recibo", contenido, emision, yo, usuarioId: yo.id }, conf)) });
  }
  const origen = await docVisible(db, yo, d.origen_id);
  if (!puedeEditar(yo, origen)) throw new Aviso("No puede hacer recibos de este documento.", 403);
  if (origen.estado === "anulado") throw new Aviso("Ese documento está anulado.");
  if (origen.tipo !== "proforma" && origen.tipo !== "comprobante") throw new Aviso("El recibo se hace desde una proforma o un comprobante.");
  let pagoId = String(d.pago_id || "");
  if (origen.tipo === "comprobante") pagoId = origen.datos.pago.id;
  const p = origen.tipo === "proforma" ? origen : origen.origen_id ? await proformaDe(db, origen.origen_id) : null;
  const abonos = p ? p.datos.abonos || [] : [origen.datos.pago];
  let i = pagoId ? abonos.findIndex((a) => a.id === pagoId) : -1;
  if (pagoId && i < 0) throw new Aviso("Ese pago ya no está en la proforma.");
  if (i < 0 && contenido.pago) {
    // El mismo abono escrito a mano (mismo monto, fecha y referencia o método) no se cuenta dos veces.
    const n = contenido.pago;
    i = abonos.findIndex((a) => Math.abs(a.monto - Number(n.monto)) < 0.005 && a.fecha === n.fecha &&
      limpiar(n.referencia, 60) === a.referencia && limpiar(n.metodo, 40) === a.metodo);
  }
  const base = p || origen;
  const total = base.total;
  const previas = [];
  let abono;
  if (i >= 0) {
    abono = abonos[i];
    const ya = await db.prepare(
      "SELECT id, numero FROM documentos WHERE tipo = 'recibo' AND estado = 'activo' AND cadena_id = ? AND json_extract(datos, '$.pago.id') = ? LIMIT 1",
    ).bind(base.cadena_id || base.id, abono.id).first();
    if (ya) return json({ ok: true, ...ya, existia: true });
    contenido.saldo_pendiente = p ? Math.max(0, total - abonos.slice(0, i + 1).reduce((s, a) => s + a.monto, 0)) : origen.saldo;
  } else {
    abono = { ...(contenido.pago || {}), id: idCorto() };
    if (!(Number(abono.monto) > 0)) throw new Aviso("Escriba el monto recibido.");
    previas.push(sentenciaProforma(db, p, [...abonos, abono], Date.now()));
    contenido.sumo = true;
    contenido.saldo_pendiente = Math.max(0, total - abonos.reduce((s, a) => s + a.monto, 0) - Number(abono.monto));
  }
  contenido.pago = abono;
  contenido.cliente = base.datos.cliente;
  contenido.proforma = p ? p.numero : "";
  const hecho = await crearDoc(db, {
    tipo: "recibo", contenido, emision, yo, usuarioId: base.usuario_id, origenId: base.id, cadenaId: base.cadena_id || base.id,
  }, conf, previas);
  return json({ ok: true, ...hecho });
}

/* ---------- fichas de hotel y condiciones del voucher ---------- */

async function listarHoteles(db) {
  const { results } = await db.prepare("SELECT id, nombre, descripcion, incluye, direccion, entrada, salida FROM hoteles ORDER BY nombre COLLATE NOCASE LIMIT 300").all();
  return json({ hoteles: results });
}

async function guardarHotel(req, db) {
  const d = await cuerpo(req);
  const nombre = limpiar(d.nombre, 120);
  if (!nombre) throw new Aviso("Falta el nombre del hotel.");
  const otro = await db.prepare("SELECT id FROM hoteles WHERE nombre = ?").bind(nombre).first();
  const id = Number.isInteger(d.id) ? d.id : null;
  if (otro && otro.id !== id) throw new Aviso("Ya hay una ficha con ese nombre.");
  const h = (v) => (/^([01]\d|2[0-3]):[0-5]\d$/.test(String(v || "")) ? String(v) : "");
  const v = [nombre, limpiar(d.descripcion, 900, true), limpiar(d.incluye, 1500, true), limpiar(d.direccion, 250), h(d.entrada), h(d.salida), Date.now()];
  const r = id
    ? await db.prepare("UPDATE hoteles SET nombre = ?, descripcion = ?, incluye = ?, direccion = ?, entrada = ?, salida = ?, actualizado = ? WHERE id = ? RETURNING id").bind(...v, id).first()
    : await db.prepare("INSERT INTO hoteles (nombre, descripcion, incluye, direccion, entrada, salida, actualizado) VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING id").bind(...v).first();
  if (!r) throw new Aviso("Esa ficha no existe.", 404);
  return json({ ok: true, id: r.id });
}

/** Las condiciones de cada documento: las que guardó el Administrador o, si no, las de la configuración. */
async function condicionesDe(db, conf, tipo) {
  if (!TIPOS.includes(tipo)) tipo = "voucher";
  const r = await db.prepare("SELECT valor FROM ajustes WHERE clave = ?").bind("condiciones_" + tipo).first();
  if (r) return JSON.parse(r.valor);
  const v = conf.documentos[tipo] || {};
  return { notas: v.notas_destacadas || [], texto: v.condiciones_agencia || v.condiciones || [] };
}

/* ---------- plantillas de condiciones del voucher (48zg) ---------- */

const CLAVE_PLANTILLAS = "plantillas_voucher";
const TITULO_PLANTILLA = "CONDICIONES DEL SERVICIO:";

/** Lo que el Administrador guardó (las de la agencia que cambió y las que creó). */
async function plantillasGuardadas(db) {
  const r = await db.prepare("SELECT valor FROM ajustes WHERE clave = ?").bind(CLAVE_PLANTILLAS).first();
  return r ? JSON.parse(r.valor) : [];
}

const basesDe = (conf) => {
  const cfg = conf.documentos.voucher || {};
  return cfg.plantillas || [{ id: "general", nombre: "General", titulo: cfg.titulo_condiciones, de_condiciones: true }];
};

/** La primera es la que lleva un voucher nuevo. "de_condiciones" toma el texto largo de la configuración de la agencia. */
async function plantillasVoucher(db, conf) {
  const bases = basesDe(conf);
  const guardadas = await plantillasGuardadas(db);
  const largas = await condicionesDe(db, conf, "voucher");
  return bases.map((p) => {
    const k = guardadas.find((x) => x.id === p.id) || (p.de_condiciones ? largas : p);
    return { id: p.id, nombre: p.nombre, titulo: p.titulo || TITULO_PLANTILLA, notas: k.notas || [], texto: k.texto || [], base: true };
  }).concat(guardadas.filter((g) => !bases.some((p) => p.id === g.id)));
}

async function condicionesNuevas(db, conf) {
  const p = (await plantillasVoucher(db, conf))[0];
  return { plantilla: p.id, titulo: p.titulo, notas: p.notas, texto: p.texto };
}

const guardarPlantillas = (db, lista) =>
  db.prepare("INSERT INTO ajustes (clave, valor) VALUES (?1, ?2) ON CONFLICT (clave) DO UPDATE SET valor = ?2").bind(CLAVE_PLANTILLAS, JSON.stringify(lista)).run();

/** Guarda una plantilla: la del mismo id o nombre se reemplaza; si no existe, se crea. */
async function guardarPlantilla(req, db, conf) {
  const d = await cuerpo(req);
  const nombre = limpiar(d.nombre, 60);
  if (!nombre) throw new Aviso("Póngale un nombre a la plantilla.");
  const todas = await plantillasVoucher(db, conf);
  const antes = todas.find((p) => p.id === d.id) || todas.find((p) => norm(p.nombre) === norm(nombre));
  const nueva = {
    id: antes ? antes.id : "p-" + idCorto(),
    nombre: antes ? antes.nombre : nombre,
    titulo: antes ? antes.titulo : TITULO_PLANTILLA,
    notas: parrafos(d.notas, 6, 600),
    texto: parrafos(d.texto, 30, 5000),
  };
  if (nueva.id === todas[0].id && !nueva.notas.length && !nueva.texto.length) throw new Aviso(`La plantilla ${nueva.nombre} no puede quedar vacía.`);
  const guardadas = await plantillasGuardadas(db);
  const i = guardadas.findIndex((p) => p.id === nueva.id);
  if (i >= 0) guardadas[i] = nueva; else guardadas.push(nueva);
  if (guardadas.length > 40) throw new Aviso("Ya hay demasiadas plantillas. Borre alguna.");
  await guardarPlantillas(db, guardadas);
  return json({ ok: true, id: nueva.id });
}

/** Solo se borran las creadas aquí; las de la agencia se quedan. */
async function borrarPlantilla(req, db, conf) {
  const id = new URL(req.url).searchParams.get("id") || "";
  if (basesDe(conf).some((p) => p.id === id)) throw new Aviso("Esa plantilla no se puede borrar.");
  const guardadas = await plantillasGuardadas(db);
  if (!guardadas.some((p) => p.id === id)) throw new Aviso("Esa plantilla no existe.", 404);
  await guardarPlantillas(db, guardadas.filter((p) => p.id !== id));
  return json({ ok: true });
}

async function guardarCondiciones(req, db, yo) {
  if (yo.rol !== "admin") throw new Aviso("Solo el Administrador cambia las condiciones.", 403);
  const d = await cuerpo(req);
  const tipo = TIPOS.includes(d.tipo) ? d.tipo : "voucher";
  const partes = (v, max, largo) => (Array.isArray(v) ? v : []).map((x) => limpiar(x, largo, true)).filter(Boolean).slice(0, max);
  const k = { notas: partes(d.notas, 6, 600), texto: partes(d.texto, 30, 5000) };
  if (!k.texto.length && tipo === "voucher") throw new Aviso("Las condiciones no pueden quedar vacías.");
  await db.prepare("INSERT INTO ajustes (clave, valor) VALUES (?1, ?2) ON CONFLICT (clave) DO UPDATE SET valor = ?2").bind("condiciones_" + tipo, JSON.stringify(k)).run();
  return json({ ok: true });
}

function comoAviso(e) {
  if (e instanceof Aviso) return e;
  if (e instanceof Error && !/D1_|SQLITE|constraint/i.test(e.message) && e.message.length < 140) return new Aviso(e.message);
  return e;
}

/** En una proforma los pagos solo entran con "Registrar pago"; nunca escritos a mano en el formulario. */
function sinPagosAjenos(tipo, contenido) {
  const c = { ...(contenido || {}) };
  if (tipo === "proforma") c.abonos = [];
  if (tipo === "comprobante") c.abonos_previos = [];
  return c;
}

async function editarDoc(req, db, yo, id) {
  const doc = await docVisible(db, yo, id);
  if (!puedeEditar(yo, doc)) throw new Aviso("No puede editar este documento.", 403);
  if (doc.estado === "anulado") throw new Aviso("Este documento está anulado. No se puede editar.");
  const d = await cuerpo(req);
  const contenido = { ...(d.contenido || {}) };
  // Los pagos ya registrados no se tocan desde el formulario.
  if (doc.tipo === "proforma") contenido.abonos = doc.datos.abonos || [];
  if (doc.tipo === "comprobante") {
    contenido.abonos_previos = doc.datos.abonos_previos || [];
    if (contenido.pago && doc.datos.pago) contenido.pago = { ...contenido.pago, id: doc.datos.pago.id };
  }
  if (doc.tipo === "voucher" && contenido.voucher) {
    const antes = doc.datos.voucher && doc.datos.voucher.condiciones;
    const clase = contenido.voucher.clase || (doc.datos.voucher && doc.datos.voucher.clase);
    contenido.voucher = { ...contenido.voucher, clase, condiciones: contenido.voucher.condiciones || antes || (await condicionesNuevas(db, CONF.get(req))) };
  }
  if (doc.tipo === "recibo") {
    contenido.proforma = doc.datos.proforma; contenido.sumo = doc.datos.sumo;
    if (doc.origen_id) {
      // Ligado a una proforma: el cliente y el saldo no se escriben a mano; el monto solo si el pago lo puso este recibo.
      contenido.saldo_pendiente = doc.datos.saldo_pendiente;
      contenido.cliente = doc.datos.cliente;
      contenido.pago = doc.datos.sumo ? { ...contenido.pago, id: doc.datos.pago.id } : doc.datos.pago;
      if (doc.datos.sumo) contenido.saldo_pendiente = Math.max(0, doc.datos.saldo_pendiente + doc.datos.pago.monto - Number(contenido.pago.monto || 0));
    }
  }
  if (doc.datos.formato === 2) contenido.formato = 2;
  let lim;
  try { lim = limpiarContenido(doc.tipo, contenido); } catch (e) { throw comoAviso(e); }
  const { datos, total, abonado, saldo } = lim;
  if (doc.datos.condiciones) datos.condiciones = doc.datos.condiciones;
  if (doc.datos.numeros_anteriores) datos.numeros_anteriores = doc.datos.numeros_anteriores;
  datos.cliente.id = await guardarCliente(db, datos.cliente, yo);
  datos.cliente.documento = limpiarDocumento(datos.cliente.documento);
  const emision = fechaValida(d.emision) || doc.emision;
  const ahora = Date.now();
  const sentencias = [
    db.prepare(
      `UPDATE documentos SET cliente_id = ?2, emision = ?3, cliente_nombre = ?4, destino = ?5, total = ?6, abonado = ?7, saldo = ?8,
         datos = ?9, busqueda = ?10 || ' ' || lower(replace(numero, '-', ' ')), actualizado = ?11 WHERE id = ?1`,
    ).bind(id, datos.cliente.id, emision, datos.cliente.nombre, datos.viaje.destino, total, abonado, saldo, JSON.stringify(datos), textoBusqueda(datos), ahora),
  ];
  if (doc.tipo === "proforma" && datos.bs.mostrar && doc.datos.bs && doc.datos.bs.mostrar && datos.bs.tasa !== doc.datos.bs.tasa) {
    sentencias.push(sentenciaVersion(db, doc, datos.bs.tasa, yo, ahora));
  }
  // Si se corrige el pago de un comprobante, se corrige también en su proforma.
  if ((doc.tipo === "comprobante" || (doc.tipo === "recibo" && datos.sumo)) && doc.origen_id) {
    const p = await proformaDe(db, doc.origen_id);
    if (p) {
      const abonos = (p.datos.abonos || []).map((a) => (a.id === datos.pago.id ? datos.pago : a));
      sentencias.push(sentenciaProforma(db, p, abonos, ahora));
    }
  }
  await db.batch(sentencias);
  await aprenderAerolinea(db, yo, doc.tipo, datos);
  const cambio = total !== doc.total || abonado !== doc.abonado ? ` monto ${doc.total}->${total}, abonado ${doc.abonado}->${abonado}` : "";
  await anotar(db, yo, cambio ? "documento_monto_cambiado" : "documento_editado", `${doc.numero}${cambio}`);
  return json({ ok: true, id, numero: doc.numero });
}

async function proformaDe(db, id) {
  const r = await db.prepare("SELECT * FROM documentos WHERE id = ? AND tipo = 'proforma' AND estado = 'activo'").bind(id).first();
  return r ? { ...r, datos: JSON.parse(r.datos) } : null;
}

function sentenciaProforma(db, p, abonos, ahora) {
  let lim;
  try { lim = limpiarContenido("proforma", { ...p.datos, abonos }); } catch (e) { throw comoAviso(e); }
  if (p.datos.condiciones) lim.datos.condiciones = p.datos.condiciones;
  return db.prepare("UPDATE documentos SET abonado = ?2, saldo = ?3, datos = ?4, actualizado = ?5 WHERE id = ?1")
    .bind(p.id, lim.abonado, lim.saldo, JSON.stringify(lim.datos), ahora);
}

async function convertir(db, yo, id, conf, pedido = {}) {
  const doc = await docVisible(db, yo, id);
  if (!puedeEditar(yo, doc)) throw new Aviso("No puede convertir este documento.", 403);
  if (doc.estado === "anulado") throw new Aviso("Este documento está anulado.");
  if (doc.tipo === "recibo" || FACTURAS.includes(doc.tipo)) throw new Aviso("De este documento no sale otro.");
  // De cualquier documento del viaje sale cualquier otro (el comprobante, con "Registrar pago").
  const destino = ["cotizacion", "proforma", "voucher"].includes(pedido && pedido.a) ? pedido.a
    : doc.tipo === "cotizacion" ? "proforma" : doc.tipo === "comprobante" ? "voucher" : null;
  if (!destino || destino === doc.tipo) throw new Aviso(doc.tipo === "proforma" ? "Para seguir, registre un pago." : "De este documento no sale otro.");
  const hoteles = doc.datos.hospedajes || [];
  const i = Number.isInteger(pedido.hotel) && hoteles[pedido.hotel] ? pedido.hotel : 0;
  const hosp = destino === "voucher" ? hoteles[i] : null;
  // Un toque de más no crea dos documentos: si ya existe (un voucher por hotel), se devuelve ese.
  const ya = await db.prepare(
    `SELECT id, numero FROM documentos WHERE cadena_id = ?1 AND tipo = ?2 AND estado = 'activo'
       AND (?3 = '' OR json_extract(datos, '$.viaje.hotel') = ?3) LIMIT 1`,
  ).bind(doc.cadena_id || doc.id, destino, hosp ? hosp.hotel : "").first();
  if (ya) return json({ ok: true, id: ya.id, numero: ya.numero, existia: true });
  const contenido = { ...doc.datos };
  delete contenido.abonos; delete contenido.abonos_previos; delete contenido.pago; delete contenido.condiciones; delete contenido.titulo_doc;
  if (destino === "proforma") contenido.abonos = [];
  if (hosp) {
    contenido.viaje = { ...contenido.viaje, hotel: hosp.hotel, ida: hosp.entrada, vuelta: hosp.salida, regimen: hosp.plan };
  }
  if (destino === "voucher" && conf.documentos.voucher.formato === "hotel") {
    const v = contenido.viaje, cfg = conf.documentos.voucher;
    const h = v.hotel ? await db.prepare("SELECT * FROM hoteles WHERE nombre = ?").bind(v.hotel).first() : null;
    contenido.voucher = {
      clase: "hospedaje", estatus: cfg.estatus, asesor: contenido.asesor || "", plan: v.regimen,
      descripcion: h ? h.descripcion : "", incluye_hotel: h ? h.incluye : "", direccion: h ? h.direccion : "",
      hora_entrada: (h && h.entrada) || cfg.hora_entrada, hora_salida: (h && h.salida) || cfg.hora_salida,
      montos: { mostrar: false, total: doc.total, anticipo: doc.abonado },
      condiciones: await condicionesNuevas(db, conf),
    };
    if (hosp) {
      const w = contenido.voucher;
      Object.assign(w, {
        habitacion: hosp.habitacion, acomodacion: hosp.acomodacion || "", plan: hosp.plan || w.plan, descripcion: hosp.descripcion || w.descripcion,
        incluye_hotel: hosp.incluye || w.incluye_hotel, direccion: hosp.direccion || w.direccion,
        hora_entrada: hosp.hora_entrada || w.hora_entrada, hora_salida: hosp.hora_salida || w.hora_salida,
      });
    }
  }
  try {
    const hecho = await crearDoc(db, { tipo: destino, contenido, yo, usuarioId: doc.usuario_id, origenId: doc.id, cadenaId: doc.cadena_id || doc.id }, conf);
    return json({ ok: true, ...hecho });
  } catch (e) { throw comoAviso(e); }
}

async function registrarPago(req, db, yo, id) {
  const doc = await docVisible(db, yo, id);
  if (!puedeEditar(yo, doc)) throw new Aviso("No puede registrar pagos en este documento.", 403);
  if (doc.estado === "anulado") throw new Aviso("Este documento está anulado.");
  if (doc.tipo !== "proforma" && doc.tipo !== "comprobante") throw new Aviso("Los pagos se registran desde la proforma.");
  const d = await cuerpo(req);
  const pago = { ...(d.pago || {}), id: idCorto() };
  if (!fechaValida(pago.fecha)) pago.fecha = hoyVE();

  const ahora = Date.now();
  let base = doc, previos, previas = [];
  const p = doc.tipo === "proforma" ? doc : doc.origen_id ? await proformaDe(db, doc.origen_id) : null;
  if (p) {
    base = p;
    previos = p.datos.abonos || [];
    previas = [sentenciaProforma(db, p, [...previos, pago], ahora)];
  } else {
    previos = [...(doc.datos.abonos_previos || []), doc.datos.pago].filter(Boolean);
  }
  const contenido = { ...base.datos, abonos_previos: previos, pago, titulo_doc: limpiar(d.titulo_doc, 40) };
  delete contenido.abonos;
  try {
    const hecho = await crearDoc(db, {
      tipo: "comprobante", contenido, yo, usuarioId: base.usuario_id, origenId: base.id, cadenaId: base.cadena_id || base.id,
    }, CONF.get(req), previas);
    await anotar(db, yo, "pago_registrado", `${base.numero} ${hecho.numero} monto ${contenido.pago.monto}`);
    return json({ ok: true, ...hecho });
  } catch (e) { throw comoAviso(e); }
}

async function anular(db, yo, id) {
  const doc = await docVisible(db, yo, id);
  if (!puedeEditar(yo, doc)) throw new Aviso("No puede anular este documento.", 403);
  if (doc.estado === "anulado") return json({ ok: true });
  const ahora = Date.now();
  const sentencias = [db.prepare("UPDATE documentos SET estado = 'anulado', actualizado = ? WHERE id = ?").bind(ahora, id)];
  // Si se anula un comprobante (o el recibo que registró el pago), el pago sale de la proforma y el saldo vuelve a subir.
  if (doc.tipo === "comprobante" && doc.datos.pago) {
    // Y los recibos de ese mismo pago quedan anulados con él.
    sentencias.push(db.prepare("UPDATE documentos SET estado = 'anulado', actualizado = ?1 WHERE tipo = 'recibo' AND cadena_id = ?2 AND json_extract(datos, '$.pago.id') = ?3")
      .bind(ahora, doc.cadena_id || doc.id, doc.datos.pago.id));
  }
  if ((doc.tipo === "comprobante" || (doc.tipo === "recibo" && doc.datos.sumo)) && doc.origen_id && doc.datos.pago) {
    const p = await proformaDe(db, doc.origen_id);
    if (p) sentencias.push(sentenciaProforma(db, p, (p.datos.abonos || []).filter((a) => a.id !== doc.datos.pago.id), ahora));
  }
  await db.batch(sentencias);
  await anotar(db, yo, "documento_anulado", `${doc.numero} total ${doc.total}`);
  return json({ ok: true });
}

/* ---------- clientes ---------- */

// Lo que debe un cliente: el saldo de sus proformas activas (las cotizaciones todavía no son deuda).
const SALDO = `(SELECT COALESCE(SUM(d.saldo), 0) FROM documentos d WHERE d.cliente_id = c.id AND d.tipo = 'proforma' AND d.estado = 'activo' AND ${PUEDE})`;
// Un Asesor ve los clientes que registró o a los que les hizo documentos.
const SUYO = "(?1 = 'admin' OR c.creado_por = ?2 OR EXISTS (SELECT 1 FROM documentos x WHERE x.cliente_id = c.id AND x.usuario_id = ?2))";
const CUANTOS = `(SELECT COUNT(*) FROM documentos d WHERE d.cliente_id = c.id AND ${PUEDE})`;

async function listarClientes(req, db, yo) {
  const url = new URL(req.url);
  const q = norm(url.searchParams.get("q") || "").slice(0, 60);
  const binds = [yo.rol, yo.id];
  let donde = SUYO;
  // Por RIF o cédula: se compara sin guiones, puntos ni espacios (J-12345678-9 = J123456789).
  const doc = String(url.searchParams.get("doc") || "").toUpperCase().replace(/[^A-Z0-9]/g, "").slice(0, 20);
  if (doc) {
    binds.push(`${doc}%`);
    donde += ` AND REPLACE(REPLACE(REPLACE(c.documento, '-', ''), '.', ''), ' ', '') LIKE ?${binds.length}`;
  }
  for (const palabra of q.split(" ").filter(Boolean).slice(0, 5)) {
    binds.push(`%${palabra}%`);
    donde += ` AND c.busqueda LIKE ?${binds.length}`;
  }
  donde += filtroEjemplos(req, "c.nombre");
  const { results } = await db.prepare(
    `SELECT c.id, c.nombre, c.documento, c.telefono, c.correo, c.direccion, c.contacto, ${SALDO} AS saldo, ${CUANTOS} AS documentos
     FROM clientes c WHERE ${donde} ORDER BY c.actualizado DESC LIMIT 60`,
  ).bind(...binds).all();
  return json({ clientes: results });
}

async function verCliente(db, yo, id) {
  const c = await db.prepare(`SELECT c.*, ${SALDO} AS saldo FROM clientes c WHERE c.id = ?3 AND ${SUYO}`).bind(yo.rol, yo.id, id).first();
  if (!c) throw new Aviso("Ese cliente no existe.", 404);
  const { results } = await db.prepare(
    `SELECT d.*, u.nombre AS asesor FROM documentos d LEFT JOIN usuarios u ON u.id = d.usuario_id
     WHERE d.cliente_id = ?3 AND ${PUEDE} ORDER BY d.emision DESC, d.creado DESC LIMIT 200`,
  ).bind(yo.rol, yo.id, id).all();
  delete c.busqueda;
  return json({ cliente: c, documentos: results.map((r) => ({ ...filaCorta(r), cadena_id: r.cadena_id })) });
}

async function editarCliente(req, db, yo, id) {
  const mio = await db.prepare(`SELECT c.id FROM clientes c WHERE c.id = ?3 AND ${SUYO}`).bind(yo.rol, yo.id, id).first();
  if (!mio) throw new Aviso("Ese cliente no existe.", 404);
  const d = await cuerpo(req);
  const nombre = limpiar(d.nombre, 120);
  if (!nombre) throw new Aviso("Falta el nombre del cliente.");
  const documento = limpiarDocumento(d.documento), telefono = limpiar(d.telefono, 30);
  const r = await db.prepare(
    `UPDATE clientes SET nombre = ?2, documento = ?3, telefono = ?4, correo = ?5, direccion = ?6, busqueda = ?7, actualizado = ?8, contacto = ?9 WHERE id = ?1 RETURNING id`,
  ).bind(id, nombre, documento, telefono, limpiar(d.correo, 120), limpiar(d.direccion, 200),
    `${norm(nombre)} ${norm(documento)} ${telefono.replace(/\D/g, "")}`.trim(), Date.now(), limpiar(d.contacto, 80)).first();
  if (!r) throw new Aviso("Ese cliente no existe.", 404);
  return json({ ok: true });
}

/**
 * Importar clientes desde Excel o CSV (solo el Administrador). El navegador lee el archivo y manda las filas
 * por tandas; aquí se limpian, se buscan repetidos por RIF o cédula y se guardan. Con `simular` no se escribe nada.
 */
async function importarClientes(req, db, yo) {
  const d = await cuerpo(req);
  const filas = Array.isArray(d.filas) ? d.filas.slice(0, 200) : [];
  const actualizar = d.modo === "actualizar";
  const simular = !!d.simular;
  const { results } = await db.prepare("SELECT id, documento FROM clientes WHERE documento != ''").all();
  const plano = (x) => String(x || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  const existentes = new Map(results.map((r) => [plano(r.documento), r.id]));
  const vistos = new Set();
  const salida = [], sentencias = [];
  const ahora = Date.now();
  for (const f of filas) {
    const c = {
      documento: limpiarDocumento(f && f.documento), nombre: limpiar(f && f.nombre, 120), direccion: limpiar(f && f.direccion, 250),
      telefono: limpiar(f && f.telefono, 30), correo: limpiar(f && f.correo, 120), contacto: limpiar(f && f.contacto, 80),
    };
    if (!c.documento) { salida.push({ estado: "omitido", motivo: "Sin RIF ni cédula" }); continue; }
    if (!c.nombre) { salida.push({ estado: "omitido", motivo: "Sin nombre" }); continue; }
    const k = plano(c.documento);
    if (vistos.has(k)) { salida.push({ estado: "omitido", motivo: "Repetido en el archivo" }); continue; }
    vistos.add(k);
    const id = existentes.get(k);
    const busqueda = `${norm(c.nombre)} ${norm(c.documento)} ${c.telefono.replace(/\D/g, "")}`.trim();
    if (id) {
      if (!actualizar) { salida.push({ estado: "omitido", motivo: "Ya estaba guardado" }); continue; }
      salida.push({ estado: "actualizado", motivo: "" });
      if (!simular) {
        sentencias.push(db.prepare(
          `UPDATE clientes SET nombre = ?2, telefono = CASE WHEN ?3 = '' THEN telefono ELSE ?3 END, correo = CASE WHEN ?4 = '' THEN correo ELSE ?4 END,
           direccion = CASE WHEN ?5 = '' THEN direccion ELSE ?5 END, contacto = CASE WHEN ?6 = '' THEN contacto ELSE ?6 END,
           busqueda = ?7, actualizado = ?8 WHERE id = ?1`,
        ).bind(id, c.nombre, c.telefono, c.correo, c.direccion, c.contacto, busqueda, ahora));
      }
      continue;
    }
    salida.push({ estado: "creado", motivo: "" });
    if (!simular) {
      sentencias.push(db.prepare(
        `INSERT INTO clientes (nombre, documento, telefono, correo, busqueda, creado_por, creado, actualizado, direccion, contacto)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      ).bind(c.nombre, c.documento, c.telefono, c.correo, busqueda, yo.id, ahora, ahora, c.direccion, c.contacto));
    }
  }
  if (sentencias.length) await db.batch(sentencias);
  if (!simular && sentencias.length) await anotar(db, yo, "clientes_importados", `${sentencias.length} filas`);
  return json({ filas: salida, simulado: simular });
}

/* ---------- usuarios ---------- */

async function cambiarClave(req, db, yo) {
  if (yo.usuario === "demo" && (await esDemo(db))) throw new Aviso("La contraseña de esta cuenta está fija. Pida el cambio a quien administra el panel.");
  const d = await cuerpo(req);
  const nueva = String(d.nueva || "");
  const falta = problemaClave(nueva, yo.usuario);
  if (falta) throw new Aviso(falta);
  if (d.repetir !== undefined && d.repetir !== nueva) throw new Aviso("Las dos contraseñas nuevas no coinciden.");
  const u = await db.prepare("SELECT clave FROM usuarios WHERE id = ?").bind(yo.id).first();
  if (!(await claveCorrecta(d.actual, u && u.clave))) throw new Aviso("La contraseña actual no es correcta.");
  await db.batch([
    db.prepare("UPDATE usuarios SET clave = ? WHERE id = ?").bind(await hashClave(nueva), yo.id),
    db.prepare("DELETE FROM sesiones WHERE usuario_id = ? AND token <> ?").bind(yo.id, await sha256(leerCookie(req, COOKIE))),
  ]);
  await anotar(db, yo, "clave_cambiada", "");
  return json({ ok: true });
}

async function listarUsuarios(db) {
  const { results } = await db.prepare(
    `SELECT u.id, u.usuario, u.nombre, u.rol, u.activo, (SELECT COUNT(*) FROM documentos d WHERE d.usuario_id = u.id) AS documentos
     FROM usuarios u ORDER BY u.rol, u.nombre`,
  ).all();
  return json({ usuarios: results });
}

async function crearUsuario(req, db, yo) {
  const d = await cuerpo(req);
  const nombre = limpiar(d.nombre, 60);
  const usuario = String(d.usuario || "").trim().toLowerCase();
  const rol = d.rol === "admin" ? "admin" : "asesor";
  if (!nombre) throw new Aviso("Falta el nombre.");
  if (!USUARIO_OK.test(usuario)) throw new Aviso("El usuario debe tener de 3 a 30 letras sin tildes ni espacios (puede usar números, punto o guion).");
  const ya = await db.prepare("SELECT id FROM usuarios WHERE usuario = ?").bind(usuario).first();
  if (ya) throw new Aviso("Ese usuario ya existe. Elija otro.");
  const clave = claveNueva();
  await db.prepare("INSERT INTO usuarios (usuario, nombre, rol, clave, activo, creado) VALUES (?, ?, ?, ?, 1, ?)")
    .bind(usuario, nombre, rol, await hashClave(clave), Date.now()).run();
  await anotar(db, yo, "usuario_creado", `${usuario} (${rol})`);
  return json({ ok: true, usuario, clave });
}

async function cambiarUsuario(req, db, yo, id) {
  const d = await cuerpo(req);
  const u = await db.prepare("SELECT id, usuario FROM usuarios WHERE id = ?").bind(id).first();
  if (!u) throw new Aviso("Ese usuario no existe.", 404);
  if (id === yo.id && (d.activo === false || d.rol)) throw new Aviso("No puede desactivarse ni cambiarse el rol a usted mismo.");
  if (u.usuario === "demo" && (await esDemo(db))) throw new Aviso("El usuario de la demostración no se puede cambiar.");
  const sentencias = [];
  let clave;
  if (typeof d.activo === "boolean") {
    sentencias.push(db.prepare("UPDATE usuarios SET activo = ? WHERE id = ?").bind(d.activo ? 1 : 0, id));
    if (!d.activo) sentencias.push(db.prepare("DELETE FROM sesiones WHERE usuario_id = ?").bind(id));
  }
  if (d.rol === "admin" || d.rol === "asesor") sentencias.push(db.prepare("UPDATE usuarios SET rol = ? WHERE id = ?").bind(d.rol, id));
  if (d.nueva_clave === true) {
    clave = claveNueva();
    sentencias.push(db.prepare("UPDATE usuarios SET clave = ? WHERE id = ?").bind(await hashClave(clave), id));
    sentencias.push(db.prepare("DELETE FROM sesiones WHERE usuario_id = ?").bind(id));
  }
  if (!sentencias.length) throw new Aviso("No hay cambios.");
  await db.batch(sentencias);
  await anotar(db, yo, "usuario_cambiado", `${u.usuario}:${typeof d.activo === "boolean" ? ` activo=${d.activo}` : ""}${d.rol === "admin" || d.rol === "asesor" ? ` rol=${d.rol}` : ""}${clave ? " clave nueva" : ""}`);
  return json({ ok: true, clave });
}

async function respaldo(db) {
  const [cl, docs, us, marcas, tasas] = await db.batch([
    db.prepare("SELECT id, nombre, documento, telefono, correo, direccion, contacto, creado FROM clientes ORDER BY id"),
    db.prepare("SELECT d.*, u.nombre AS asesor FROM documentos d LEFT JOIN usuarios u ON u.id = d.usuario_id ORDER BY d.id"),
    db.prepare("SELECT id, usuario, nombre, rol, activo FROM usuarios ORDER BY id"),
    db.prepare("SELECT cadena_id, estado FROM viajes"),
    db.prepare("SELECT d.numero, v.creado, u.nombre AS quien, v.tasa_anterior, v.tasa_nueva FROM versiones v JOIN documentos d ON d.id = v.documento_id LEFT JOIN usuarios u ON u.id = v.usuario_id ORDER BY v.id"),
  ]);
  const marca = new Map(marcas.results.map((x) => [x.cadena_id, x.estado]));
  const grupos = new Map();
  for (const r of docs.results) {
    const k = r.cadena_id || r.id, v = JSON.parse(r.datos).viaje || {};
    if (!grupos.has(k)) grupos.set(k, []);
    grupos.get(k).push({ ...r, ida: v.ida, vuelta: v.vuelta });
  }
  const viajes = [...grupos].map(([k, g]) => {
    const d = g.find((x) => x.ida) || g[0];
    return { viaje: k, cliente: d.cliente_nombre, destino: d.destino, ida: d.ida || "", vuelta: d.vuelta || "",
      estado: marca.get(k) || estadoAuto(g, hoyVE()), documentos: g.map((x) => x.numero).join(", "), asesor: d.asesor };
  });
  return json({
    generado: Date.now(),
    clientes: cl.results,
    documentos: docs.results.map((r) => ({ ...filaCorta(r), origen_id: r.origen_id, cadena_id: r.cadena_id, datos: JSON.parse(r.datos) })),
    usuarios: us.results,
    viajes,
    tasas: tasas.results,
  });
}
