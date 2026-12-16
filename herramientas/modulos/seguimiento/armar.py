"""Arma el panel de seguimiento de contactos de un negocio.

Uso (desde cualquier carpeta):
    python armar.py dgalance            # usa configs/dgalance.json y escribe Paginas_webs/<carpeta>/
    python armar.py dgalance --build 85-20261216-1530

Toma base/ (index.html, panel.css, panel.js), rellena el index con los datos del negocio,
escribe config.js con la configuración completa y estampa la marca de build en todo.
"""
import argparse
import datetime
import json
import pathlib
import shutil
import sys

AQUI = pathlib.Path(__file__).resolve().parent
REPO = AQUI.parent.parent.parent  # Paginas_webs


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("negocio")
    ap.add_argument("--build")
    a = ap.parse_args()

    cfg_path = AQUI / "configs" / f"{a.negocio}.json"
    cfg = json.loads(cfg_path.read_text(encoding="utf-8"))
    build = a.build or f"{cfg.get('prompt', 'x')}-{datetime.datetime.now():%Y%m%d-%H%M}"
    destino = REPO / cfg["carpeta"]
    destino.mkdir(parents=True, exist_ok=True)

    col = cfg["colores"]
    variables = (
        f"--fondo:{col['fondo']};--superficie:{col['superficie']};--elevada:{col['elevada']};"
        f"--acento:{col['acento']};--acento-2:{col['acentoProfundo']};--texto:{col['texto']};"
        f"--texto-2:{col['textoSuave']};--tenue:{col['tenue']};"
        f"--letra-titulos:\"{cfg['letras']['titulos']}\";--letra-texto:\"{cfg['letras']['texto']}\""
    )
    reemplazos = {
        "{{NEGOCIO}}": cfg["negocio"],
        "{{NOMBRE_CORTO}}": cfg["nombreCorto"],
        "{{MONOGRAMA}}": cfg["monograma"],
        "{{ZONA}}": cfg["zona"],
        "{{AVISO}}": cfg["aviso"],
        "{{BUILD}}": build,
        "{{FUENTES}}": cfg["letras"]["google"].replace("&", "&amp;"),
        "{{VARS}}": variables,
        "{{FONDO}}": col["fondo"],
        "{{FONDO_HEX}}": col["fondo"].lstrip("#"),
        "{{ACENTO_HEX}}": col["acento"].lstrip("#"),
    }
    html = (AQUI / "base" / "index.html").read_text(encoding="utf-8")
    for k, v in reemplazos.items():
        html = html.replace(k, v.replace("'", "&#39;") if k in ("{{NEGOCIO}}", "{{NOMBRE_CORTO}}") else v)
    if "{{" in html.replace("{{{", "").replace("}}}", ""):
        sys.exit("Quedó un marcador sin rellenar en index.html")
    (destino / "index.html").write_text(html, encoding="utf-8")

    publico = {k: v for k, v in cfg.items() if k not in ("carpeta", "prompt")}
    publico["build"] = build
    (destino / "config.js").write_text(
        f"/* Configuración del panel: {cfg['negocio']} (build {build}) */\n"
        f"window.SEGUIMIENTO_CONFIG = {json.dumps(publico, ensure_ascii=False, indent=1)};\n",
        encoding="utf-8")
    for nombre in ("panel.css", "panel.js"):
        shutil.copyfile(AQUI / "base" / nombre, destino / nombre)
    print(f"Listo: {destino} (build {build})")


if __name__ == "__main__":
    main()
