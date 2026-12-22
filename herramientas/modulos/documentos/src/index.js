// Módulo de documentos (agencia de Carlos): /admin y /api/admin/ dentro del Worker de la web del cliente.
// conDocumentos(config, siguiente) envuelve otro Worker (por ejemplo el de Novedades) sin cambiarlo:
// lo que no es /admin ni /api/admin/ pasa tal cual al siguiente (o a los archivos de la web si no hay otro).
import { api, sesionAdmin } from "./api.js";
import { archivo, manifiesto, panel, sw, VERSION } from "./panel.js";
import { publico } from "./sitio.js";
import { json } from "./util.js";

const NOINDEX = { "x-robots-tag": "noindex, nofollow", "x-content-type-options": "nosniff", "referrer-policy": "same-origin", "strict-transport-security": "max-age=31536000; includeSubDomains", "permissions-policy": "camera=(), microphone=(), geolocation=(), payment=()" };

export function conDocumentos(conf, siguiente) {
  return {
    async fetch(req, env, ctx) {
      const ruta = new URL(req.url).pathname;
      const esApi = ruta.startsWith("/api/admin/");
      const esPanel = ruta === "/admin" || ruta.startsWith("/admin/");
      // Noticias de la web y suscripción al boletín (lo único público del módulo).
      if (ruta === "/api/noticias" || ruta === "/api/suscribir") {
        const r = await publico(req, env, ruta, conf);
        if (r) return r;
      }
      // El panel de requisitos (del Worker de abajo) se abre dentro de este panel: la sesión de un Administrador
      // de /admin vale también allí. Se revisa aquí, en el servidor; su contraseña de siempre sigue sirviendo.
      if (siguiente && (ruta === "/api/novedades" || ruta.startsWith("/api/novedades/") || ruta.startsWith("/api/panel/"))) {
        const origen = req.headers.get("origin");
        const propio = !origen || origen === new URL(req.url).origin;
        if (propio && (await sesionAdmin(req, env.DOCUMENTOS))) return siguiente.fetch(req, { ...env, SESION_ADMIN: true }, ctx);
      }
      if (!esApi && !esPanel) return siguiente ? siguiente.fetch(req, env, ctx) : env.ASSETS.fetch(req);

      try {
        if (esApi) {
          // La versión del panel viaja en cada respuesta: si el navegador tiene una más vieja abierta, se actualiza solo (48zh).
          const r = await api(req, env, ruta, conf);
          const h = new Headers(r.headers); h.set("x-panel-version", VERSION);
          return new Response(r.body, { status: r.status, statusText: r.statusText, headers: h });
        }
        if (req.method !== "GET" && req.method !== "HEAD") return new Response("Método no permitido", { status: 405, headers: NOINDEX });
        if (ruta === "/admin/") return Response.redirect(new URL("/admin", req.url).toString(), 301);
        if (ruta === "/admin") return panel(conf, NOINDEX);
        if (ruta === "/admin/manifest.webmanifest") return manifiesto(conf);
        if (ruta === "/admin/sw.js") return sw(conf);
        const a = archivo(ruta, new URL(req.url).searchParams.get("v"));
        if (a) return a;
        return new Response("No encontrado", { status: 404, headers: { ...NOINDEX, "content-type": "text/plain; charset=utf-8" } });
      } catch (e) {
        console.error(e && e.stack ? e.stack : e);
        if (esApi) return json({ error: "Algo falló de nuestro lado. Lo que estaba escribiendo sigue guardado en este equipo: intente de nuevo en un momento." }, 500);
        return new Response("Algo falló. Intente de nuevo en un momento.", { status: 500, headers: { ...NOINDEX, "content-type": "text/plain; charset=utf-8" } });
      }
    },
  };
}
