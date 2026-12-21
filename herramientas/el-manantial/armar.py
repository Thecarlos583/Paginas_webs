"""Arma el paquete para Netlify de Posada El Manantial.

Uso:  python armar.py        (se puede repetir; no toca la web del repo)

La dirección pública vive solo en config.json ("urlBase"). Cuando se sepa el enlace
definitivo, o llegue el .com, se cambia ahí y se vuelve a correr.

Deja en Descargas/el-manantial-entrega/:
  sitio/                          la web lista para subir
  el-manantial-para-subir.zip     lo mismo, con index.html en la raíz
"""
import base64
import hashlib
import json
import re
import shutil
import sys
import zipfile
from pathlib import Path

AQUI = Path(__file__).resolve().parent
CFG = json.loads((AQUI / "config.json").read_text(encoding="utf-8"))
BASE = CFG["urlBase"].rstrip("/")
REPO = CFG["urlRepo"].rstrip("/")
ORIGEN = AQUI.parents[1] / "vista-previa" / "el-manantial-dnvz"
SALIDA = Path.home() / "Downloads" / "el-manantial-entrega"
SITIO = SALIDA / "sitio"
ZIP = SALIDA / "el-manantial-para-subir.zip"
PAGINAS = ["index.html", "aviso-legal.html", "privacidad.html", "terminos-reserva.html"]
FUERA = {"CREDITOS.md"}
TEXTO = (".html", ".css", ".js", ".json", ".txt", ".xml", "")


def escribir(ruta, texto):
    ruta.parent.mkdir(parents=True, exist_ok=True)
    ruta.write_text(texto, encoding="utf-8", newline="\n")


def direccion(pagina):
    return BASE + "/" + ("" if pagina == "index.html" else pagina)


def limpiar_codigo(t):
    """Quita notas de trabajo del código publicado."""
    t = re.sub(r"[ \t]*/\*[^*]*\*/[ \t]*\n?", lambda m: "\n" if m.group(0).endswith("\n") else "", t)
    return t


def preparar_html(nombre, t):
    t = t.replace(REPO, BASE)
    t, n = re.subn(r'<meta name="robots" content="noindex, nofollow">\n', "", t)
    if n != 1:
        sys.exit(f"ERROR: no encontré el noindex de la copia del repo en {nombre}")
    canonica = f'<link rel="canonical" href="{direccion(nombre)}">\n'
    t = t.replace("<title>", canonica + "<title>", 1)
    t = limpiar_codigo(t)
    if nombre == "index.html":
        t = t.replace("<!--auto-inicio-->\n", "").replace("<!--auto-fin-->\n", "")
        for viejo in ("  var HORNEAR = /[?&]hornear\\b/.test(location.search);\n", "  if (HORNEAR) return;\n"):
            if viejo not in t:
                sys.exit("ERROR: cambió el código de la página, revisar armar.py: " + viejo.strip())
            t = t.replace(viejo, "")
        t = t.replace('"url": "' + BASE + '/",', '"url": "' + BASE + '/",\n  "image": "' + BASE + '/assets/compartir.jpg",')
    return t


def huellas(html):
    """sha256 de cada script en línea que se ejecuta, para la política de contenido."""
    lista = []
    for atributos, codigo in re.findall(r"(?s)<script([^>]*)>(.*?)</script>", html):
        if "ld+json" in atributos:
            continue
        h = "'sha256-" + base64.b64encode(hashlib.sha256(codigo.encode("utf-8")).digest()).decode() + "'"
        if h not in lista:
            lista.append(h)
    return lista


def pagina_404():
    return """<!doctype html>
<html lang="es-VE">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex">
<base href="/">
<meta name="description" content="La página que busca no existe. Posada El Manantial, La Azulita.">
<title>Página no encontrada · Posada El Manantial</title>
<meta name="theme-color" content="#0A341F">
<link rel="icon" type="image/png" href="assets/favicon.png">
<link rel="stylesheet" href="assets/paginas.css">
</head>
<body>
<header><div class="ancho">
  <a href="index.html" aria-label="Posada El Manantial, inicio"><img src="assets/logo.png" alt="Posada El Manantial, comodidad y confort" width="332" height="214"></a>
  <a class="btn" href="https://wa.me/584265751764?text=Hola%2C%20quisiera%20informaci%C3%B3n%20para%20reservar%20en%20Posada%20El%20Manantial." target="_blank" rel="noopener noreferrer">Escribir por WhatsApp</a>
</div></header>
<main><div class="ancho">
<h1>Esta página no existe</h1>
<p>Puede que el enlace esté mal escrito o que la página haya cambiado.</p>
<p><a class="btn" href="index.html">Ir al inicio</a></p>
</div></main>
</body>
</html>
"""


def main():
    if not (ORIGEN / "index.html").exists():
        sys.exit(f"ERROR: no está la web en {ORIGEN}")
    if SITIO.exists():
        shutil.rmtree(SITIO)
    SITIO.mkdir(parents=True)

    hashes = []
    for nombre in PAGINAS:
        t = preparar_html(nombre, (ORIGEN / nombre).read_text(encoding="utf-8"))
        hashes += [h for h in huellas(t) if h not in hashes]
        escribir(SITIO / nombre, t)

    for f in sorted((ORIGEN / "assets").rglob("*")):
        if f.is_dir() or f.name in FUERA or f.name.startswith("."):
            continue
        destino = SITIO / f.relative_to(ORIGEN)
        destino.parent.mkdir(parents=True, exist_ok=True)
        if f.suffix == ".css":
            escribir(destino, limpiar_codigo(f.read_text(encoding="utf-8")))
        else:
            shutil.copy2(f, destino)

    escribir(SITIO / "404.html", pagina_404())
    urls = "".join(f"  <url><loc>{direccion(p)}</loc></url>\n" for p in PAGINAS)
    escribir(SITIO / "sitemap.xml",
             '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
             + urls + "</urlset>\n")
    escribir(SITIO / "robots.txt", f"User-agent: *\nAllow: /\n\nSitemap: {BASE}/sitemap.xml\n")

    csp = ("default-src 'self'; script-src 'self' " + " ".join(hashes) +
           "; style-src 'self' 'unsafe-inline'; img-src 'self' data:; font-src 'self'; connect-src 'self'; "
           "object-src 'none'; base-uri 'self'; form-action 'self' https://wa.me https://api.whatsapp.com; "
           "frame-ancestors 'self'; upgrade-insecure-requests")
    escribir(SITIO / "_headers",
             "/*\n"
             f"  Content-Security-Policy: {csp}\n"
             "  X-Content-Type-Options: nosniff\n"
             "  Referrer-Policy: strict-origin-when-cross-origin\n"
             "  Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=()\n"
             "\n/assets/*\n"
             "  Cache-Control: public, max-age=604800\n")

    # rastros: nada de la copia del repo ni de la PC puede salir publicado
    malos = re.compile(r"github\.io|localhost|127\.0\.0\.1|file:|[A-Za-z]:[\\/]+Users|/c/Users|OneDrive|Paginas_webs|"
                       r"thecarlos583|vista[- ]previa|noindex, nofollow|ejemplo|hornear|claude|POR LLENAR|POR CONFIRMAR", re.I)
    rastros = 0
    for f in sorted(SITIO.rglob("*")):
        if f.is_file() and f.suffix in TEXTO:
            for m in malos.finditer(f.read_text(encoding="utf-8", errors="ignore")):
                rastros += 1
                print("RASTRO", f.relative_to(SITIO).as_posix(), m.group())
    print("rastros:", rastros)
    if rastros:
        sys.exit(1)

    # enlaces internos
    rotos = 0
    for f in SITIO.glob("*.html"):
        t = re.sub(r"(?s)<script.*?</script>", "", f.read_text(encoding="utf-8"))
        for ref in re.findall(r'(?:href|src)="([^"]+)"', t):
            if re.match(r"(https?:|mailto:|tel:|data:|#)", ref):
                continue
            ruta, _, ancla = ref.partition("#")
            destino = SITIO / (ruta.lstrip("/") or "index.html")
            if not destino.is_file() or (ancla and f'id="{ancla}"' not in destino.read_text(encoding="utf-8")):
                rotos += 1
                print("ROTO", f.name, ref)
    print("enlaces internos rotos:", rotos)
    if rotos:
        sys.exit(1)

    if ZIP.exists():
        ZIP.unlink()
    with zipfile.ZipFile(ZIP, "w", zipfile.ZIP_DEFLATED) as z:
        for f in sorted(SITIO.rglob("*")):
            if f.is_file():
                z.write(f, f.relative_to(SITIO).as_posix())
    with zipfile.ZipFile(ZIP) as z:
        assert "index.html" in z.namelist() and z.testzip() is None
        cuantos = len(z.namelist())
    print(f"dirección: {BASE}")
    print(f"zip: {ZIP}  {ZIP.stat().st_size / 1024:.0f} KB, {cuantos} archivos")


if __name__ == "__main__":
    main()
