// Módulo de Novedades (agencia de Carlos): un Cloudflare Worker que sirve la web estática del cliente
// y además /novedades, /novedades/<slug> y /panel. Configuración por cliente: clientes/<cliente>/wrangler.jsonc
import { CABECERAS_SEGURAS, cliente, seccion } from "./util.js";
import { api } from "./api.js";
import { imagen, paginaArticulo, paginaLista, sitemap, urlFoto } from "./publico.js";
import { panel, panelManifiesto, panelSW } from "./panel.js";
import { publicados } from "./datos.js";

const SEGURIDAD = { "x-content-type-options": "nosniff", "x-frame-options": "DENY", "referrer-policy": "same-origin", "strict-transport-security": CABECERAS_SEGURAS["strict-transport-security"], "permissions-policy": CABECERAS_SEGURAS["permissions-policy"] };

/** Las páginas y fotos que arma el Worker llevan las cabeceras de seguridad (lo que sale de los archivos estáticos las pone Cloudflare/la web). */
function conCabeceras(r) {
  if (r.status >= 300 && r.status < 400) return r;
  const h = new Headers(r.headers);
  for (const [k, v] of Object.entries(CABECERAS_SEGURAS)) if (!h.has(k)) h.set(k, v);
  if (!h.has("content-security-policy") && (h.get("content-type") || "").startsWith("text/html")) h.set("content-security-policy", "frame-ancestors 'self'");
  return new Response(r.body, { status: r.status, statusText: r.statusText, headers: h });
}

export default {
  async fetch(req, env, ctx) {
    const r = await manejar(req, env, ctx);
    const p = new URL(req.url).pathname;
    // solo lo que arma el Worker (no los archivos estáticos de la web, que traen sus propias cabeceras)
    const sec = seccion(cliente(env)).ruta;
    const mia = p.startsWith("/api/") || p.startsWith("/panel") || p === "/sitemap.xml" || p === "/" + sec || p.startsWith("/" + sec + "/") || p === "/" + sec + ".html" || p === "/novedades" || p.startsWith("/novedades/");
    return mia ? conCabeceras(r) : r;
  },
};

async function manejar(req, env, ctx) {
  {
    const url = new URL(req.url);
    const ruta = url.pathname;
    const c = cliente(env);

    try {
      // Para la franja de noticias del Inicio: solo lo publicado, lo mismo que ya se ve en la sección.
      if (ruta === "/api/publicadas" && req.method === "GET") {
        const lista = (await publicados(env)).slice(0, 6).map((a) => ({
          titulo: a.titulo, texto: a.subtitulo || "", pais: a.pais || "", enlace: `/${seccion(c).ruta}/${a.slug}`,
          foto: urlFoto(a, seccion(c)) || "",
        }));
        return new Response(JSON.stringify({ publicadas: lista }), { headers: { "content-type": "application/json; charset=utf-8", "cache-control": "public, max-age=60" } });
      }
      if (ruta.startsWith("/api/")) return await api(req, env, ruta, c);

      if (req.method !== "GET" && req.method !== "HEAD") return new Response("Método no permitido", { status: 405 });

      if (ruta === "/" ) return env.ASSETS.fetch(new Request(new URL("/index.html", req.url), req));
      // La página «Instalar aplicación» (módulo instalar-app de webs-carlos), si la web la trae.
      if (ruta === "/app" || ruta === "/app/") return env.ASSETS.fetch(new Request(new URL("/app/index.html", req.url), req));
      if (ruta === "/sitemap.xml") return await sitemap(req, env, c);

      const s = seccion(c);
      const base = "/" + s.ruta;
      // La sección cambió de nombre: lo que ya se compartió con /novedades sigue entrando.
      const vieja = s.ruta !== "novedades" && /^\/novedades(?:\.html$|\/|$)/.test(ruta);

      // Las fotos se sirven en las dos direcciones (WhatsApp guarda la vista previa con la anterior).
      let m = ruta.match(/^\/([a-z-]+)\/(foto|compartir)\/([a-z0-9]+)\.(?:webp|jpg)$/);
      if (m && (m[1] === s.ruta || m[1] === "novedades")) return await imagen(req, env, ctx, m[2] + ":", m[3]);

      if (vieja) {
        const resto = ruta.replace(/^\/novedades(?:\.html)?/, "").replace(/\/$/, "");
        return Response.redirect(new URL(base + resto + url.search, req.url).toString(), 301);
      }
      if (ruta === base + ".html" || ruta === base + "/") return Response.redirect(new URL(base + url.search, req.url).toString(), 301);
      if (ruta === base) return await paginaLista(req, env, c);
      if (ruta.startsWith(base + "/")) {
        m = ruta.slice(base.length).match(/^\/([^/]+)\/?$/);
        if (m) {
          if (ruta.endsWith("/")) return Response.redirect(new URL(ruta.slice(0, -1), req.url).toString(), 301);
          return await paginaArticulo(req, env, c, slugDe(m[1]));
        }
      }

      if (ruta === "/panel/" ) return Response.redirect(new URL("/panel", req.url).toString(), 301);
      if (ruta === "/panel") {
        const r = await panel(c, SEGURIDAD);
        if (url.searchParams.get("dentro") !== "1") return r;
        // Dentro del panel de documentos: solo el mismo dominio puede enmarcarlo y sin su cabecera.
        const h = new Headers(r.headers);
        h.set("x-frame-options", "SAMEORIGIN");
        h.set("content-security-policy", h.get("content-security-policy").replace("frame-ancestors 'none'", "frame-ancestors 'self'"));
        return new Response((await r.text()).replace("</head>", "<style>.cab,#instalar{display:none!important}</style></head>"), { status: r.status, headers: h });
      }
      if (ruta === "/panel/manifest.webmanifest") return panelManifiesto(c);
      if (ruta === "/panel/sw.js") return panelSW();

      return env.ASSETS.fetch(req);
    } catch (e) {
      console.error(e && e.stack ? e.stack : e);
      if (ruta.startsWith("/api/")) {
        return new Response(JSON.stringify({ error: "Algo falló de nuestro lado. Su artículo no se perdió, intente de nuevo en un momento." }), {
          status: 500, headers: { "content-type": "application/json; charset=utf-8" },
        });
      }
      return new Response("Algo falló. Intente de nuevo en un momento.", { status: 500, headers: { "content-type": "text/plain; charset=utf-8" } });
    }
  }
}

function slugDe(t) {
  try { return decodeURIComponent(t).toLowerCase(); } catch { return ""; }
}
