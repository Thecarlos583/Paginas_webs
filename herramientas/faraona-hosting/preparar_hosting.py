"""Genera el paquete de Mansion La Faraona para mansionlafaraona.com (raiz del dominio).
Uso: python preparar_hosting.py   (repetible; no toca la web del repo)"""
import re, shutil, sys, zipfile, pathlib
BASE = "https://mansionlafaraona.com"
SRC = pathlib.Path(__file__).resolve().parents[2] / "mansion-la-faraona"
OUT = pathlib.Path(__file__).resolve().parents[4] / "Entregas" / "faraona" / "faraona-hosting"
SITIO = OUT / "sitio"
EXCLUIR = {"DESIGN.md", "ESTADO-hosting.md", "AVANCE.md", "afiliados.html", "datos/afiliados.json", "assets/js/afiliados.js",
           "assets/js/afiliados-calculo.js", "assets/css/afiliados.css"}
if SITIO.exists(): shutil.rmtree(SITIO)
SITIO.mkdir(parents=True)
for f in SRC.rglob("*"):
    if f.is_dir(): continue
    rel = f.relative_to(SRC).as_posix()
    if rel in EXCLUIR or rel.startswith("."): continue
    # en el hosting la carpeta se llama faraona-assets (/assets ya esta ocupada alli)
    d = SITIO / re.sub(r"^assets/", "faraona-assets/", rel); d.parent.mkdir(parents=True, exist_ok=True)
    if f.suffix in (".html", ".js", ".json", ".css", ".md", ".txt"):
        t = f.read_text(encoding="utf-8")
        t = t.replace("https://thecarlos583.github.io/Paginas_webs/mansion-la-faraona", BASE)
        if f.suffix == ".html":
            t = re.sub(r'<meta name="robots" content="noindex, nofollow">\n?', '', t)
            t = re.sub(r'<p class="vp">Vista previa[^<]*</p>', '', t)
            if "afiliados.html" in t:
                print("AVISO enlace a afiliados en", rel)
        t = re.sub(r"(?<![\w-])assets/", "faraona-assets/", t)
        d.write_text(t, encoding="utf-8", newline="")
    else:
        shutil.copy2(f, d)
paginas = sorted(p.name for p in SITIO.glob("*.html") if 'http-equiv="refresh"' not in p.read_text(encoding="utf-8"))
urls = "".join(f"<url><loc>{BASE}/{'' if p=='index.html' else p}</loc></url>\n" for p in paginas)
(SITIO/"sitemap.xml").write_text('<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+urls+'</urlset>\n', encoding="utf-8")
(SITIO/"robots.txt").write_text(f"User-agent: *\nAllow: /\nSitemap: {BASE}/sitemap.xml\n", encoding="utf-8")
# rastros
malos = re.compile(r"github\.io|localhost|127\.0\.0\.1|[A-Za-z]:\\\\?Users|OneDrive|Paginas_webs|thecarlos583", re.I)
n = 0
for f in SITIO.rglob("*"):
    if f.is_file() and f.suffix in (".html",".js",".json",".css",".xml",".txt"):
        for m in malos.finditer(f.read_text(encoding="utf-8", errors="ignore")):
            n += 1; print("RASTRO", f.relative_to(SITIO), m.group())
print("rastros:", n)
z = OUT / "faraona-para-subir.zip"
if z.exists(): z.unlink()
with zipfile.ZipFile(z, "w", zipfile.ZIP_DEFLATED) as zf:
    for f in sorted(SITIO.rglob("*")):
        if f.is_file(): zf.write(f, f.relative_to(SITIO).as_posix())
print("zip MB:", round(z.stat().st_size/1048576, 1), "paginas:", len(paginas))
