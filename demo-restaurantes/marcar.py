"""Pone la misma marca de versión en todas las páginas y en sw.js. Uso: python marcar.py  (antes de cada commit que se publica)"""
import datetime, pathlib, re, sys
sys.stdout.reconfigure(encoding="utf-8")
aqui = pathlib.Path(__file__).parent
marca = "116-" + datetime.datetime.now().strftime("%Y%m%d-%H%M")
for f in [*aqui.glob("*.html"), aqui / "sw.js"]:
    t = f.read_text(encoding="utf-8")
    n = re.sub(r"11\d-\d{8}-\d{4}", marca, t)
    assert n.count(marca) == 1, f.name
    f.write_text(n, encoding="utf-8", newline="\n")
print(marca)
