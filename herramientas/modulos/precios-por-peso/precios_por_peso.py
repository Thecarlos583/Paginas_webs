# -*- coding: utf-8 -*-
"""Genera el HTML de las fichas por kilo y de la lista de pedido (módulo precios-por-peso).

Uso desde el generador de una web:

    sys.path.insert(0, ".../Paginas_webs/herramientas/modulos/precios-por-peso")
    import precios_por_peso as pp
    datos = pp.cargar(ruta_precios_json)
    html_fichas = pp.fichas(datos, imagenes={"camaron": "<img ...>"})     # sección de fichas
    html_pedido = pp.pedido(datos, wa="58...", negocio="Mi negocio", ns="minegocio")  # va en TODAS las páginas
    pp.copiar_assets(carpeta_assets)                                        # copia el .js y el .css

El precio y la temporada se escriben en el HTML al generar, y el .js los vuelve a leer de precios.json
al abrir la página: cambiar el JSON y subirlo basta, sin regenerar.
"""
import html
import json
import pathlib
import shutil

AQUI = pathlib.Path(__file__).resolve().parent
e = html.escape


def cargar(ruta):
    return json.loads(pathlib.Path(ruta).read_text(encoding="utf-8"))


def coma(n, d=2):
    s = f"{n:,.{d}f}"
    return s.replace(",", "X").replace(".", ",").replace("X", ".")


def dinero(n, simbolo="$"):
    return f"{simbolo}{coma(n)}"


def fecha_larga(iso):
    meses = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"]
    a, m, d = iso[:10].split("-")
    return f"{int(d)} de {meses[int(m) - 1]} de {a}"


def vigente(prod, datos):
    if "temporadas" in prod:
        v = prod["temporadas"].get(datos.get("temporada", "alta"))
        return v if isinstance(v, (int, float)) else None
    v = prod.get("precio")
    return v if isinstance(v, (int, float)) else None


def fichas(datos, imagenes=None, opciones=(0.5, 1, 2), mensaje_sin_js=None):
    """Una ficha por producto. imagenes: {id: '<img ...>'} (opcional)."""
    sim = datos.get("simbolo", "$")
    out = []
    for p in datos["productos"]:
        pr = vigente(p, datos)
        attrs = f'data-pp-ficha data-id="{e(p["id"])}" data-nombre="{e(p["nombre"])}"'
        if "temporadas" in p:
            attrs += f" data-temporadas='{json.dumps(p['temporadas'])}'"
        else:
            attrs += f' data-precio="{"" if p.get("precio") is None else p["precio"]}"'
        precio_txt = "Precio por confirmar" if pr is None else dinero(pr, sim)
        cls = ' class="pp-pendiente"' if pr is None else ""
        temp = f"Temporada {datos.get('temporada', 'alta')}" if "temporadas" in p else ""
        foto = f'<div class="pp-foto">{imagenes[p["id"]]}</div>' if imagenes and p["id"] in imagenes else ""
        nota = f'<p class="pp-nota-ficha">{e(p["nota"])}</p>' if p.get("nota") else ""
        radios = "".join(
            f'<label class="pp-chip"><input type="radio" name="kg-{e(p["id"])}" value="{o}"{" checked" if o == 1 else ""}>'
            f'<span>{"0,5" if o == 0.5 else int(o)} kg</span></label>' for o in opciones)
        sin_js = ""
        if mensaje_sin_js:
            sin_js = f'<a class="btn btn-wa btn-chico pp-sin-js" href="{e(mensaje_sin_js(p))}" target="_blank" rel="noopener">Consultar por WhatsApp</a>'
        out.append(f"""<li><article class="pp-ficha" {attrs}>
  {foto}
  <div class="pp-cuerpo">
    <h3>{e(p["nombre"])}</h3>
    <p class="pp-precio"><b data-pp-precio{cls}>{precio_txt}</b><span data-pp-unidad{" hidden" if pr is None else ""}>por kilo</span></p>
    <p class="pp-temp" data-pp-temp>{temp}</p>
    {nota}
    <div class="pp-ctrl">
      <fieldset><legend>Cuántos kilos</legend>
        <div class="pp-kg">{radios}<input class="pp-otro" type="text" inputmode="decimal" data-pp-otro placeholder="Otra" aria-label="Otra cantidad de kilos de {e(p["nombre"])}" autocomplete="off"></div>
      </fieldset>
      <p class="pp-error" data-pp-error role="alert"></p>
      <button type="button" class="btn btn-tinta pp-agregar" data-pp-agregar><span>Agregar al pedido</span></button>
      <p class="pp-ok" data-pp-ok role="status" aria-live="polite"></p>
    </div>
    {sin_js}
  </div>
</article></li>""")
    return f'<ul class="pp-grilla">{"".join(out)}</ul>'


def aviso(datos, texto_ejemplo=""):
    """Franja con la fecha de actualización y, si se pasa, el aviso de precios de ejemplo."""
    fecha = fecha_larga(datos["actualizado"]) if datos.get("actualizado") else ""
    ej = f"<b>{e(texto_ejemplo)}</b>" if texto_ejemplo else ""
    return f'<p class="pp-aviso">{ej}<span data-pp-actualizado>Precios actualizados el {fecha}</span></p>'


def pedido(datos, wa, negocio, ns, texto_ejemplo=""):
    """Píldora flotante + hoja con la lista. Va en todas las páginas, antes del script."""
    return f"""<button type="button" class="pp-pildora" data-pp-pildora data-pp-abrir hidden aria-haspopup="dialog">
  <span>Mi pedido<small data-pp-pild-n>0 productos</small></span><span class="pp-pild-ir" data-pp-pild-t>$0,00</span>
</button>
<div class="pp-hoja" id="pp-pedido" role="dialog" aria-modal="true" aria-labelledby="pp-t" hidden data-pp-pedido
     data-pp-json="precios.json" data-pp-wa="{e(wa)}" data-pp-negocio="{e(negocio)}" data-pp-ns="{e(ns)}" data-pp-temporada="{e(datos.get('temporada', 'alta'))}" data-pp-simbolo="{e(datos.get('simbolo', '$'))}" data-pp-datos="{e(json.dumps(datos, ensure_ascii=False))}">
  <div class="pp-fondo" data-pp-cerrar></div>
  <div class="pp-hoja-int">
    <span class="pp-asa" aria-hidden="true"></span>
    <h2 id="pp-t">Su pedido por peso</h2>
    <p class="pp-sub">{e(texto_ejemplo)}{" " if texto_ejemplo else ""}Se guarda mientras recorre la página.</p>
    <button type="button" class="pp-cerrar" data-pp-cerrar aria-label="Cerrar">&times;</button>
    <p class="pp-vacio" data-pp-vacio>Todavía no ha agregado nada. Escoja un producto y los kilos.</p>
    <ul class="pp-lineas" data-pp-lineas></ul>
    <div data-pp-pie hidden>
      <p class="pp-total"><span>Total estimado</span><b data-pp-total>$0,00</b></p>
      <p class="pp-nota">Precio final por confirmar con el negocio.<span data-pp-nota-pend hidden> Los productos con precio por confirmar no suman al total.</span></p>
      <div class="pp-acc">
        <a class="btn btn-wa" data-pp-enviar href="#" target="_blank" rel="noopener"><span>Enviar pedido por WhatsApp</span></a>
        <button type="button" class="pp-vaciar" data-pp-vaciar>Vaciar la lista</button>
      </div>
    </div>
  </div>
</div>"""


def copiar_assets(destino):
    destino = pathlib.Path(destino)
    destino.mkdir(parents=True, exist_ok=True)
    shutil.copy(AQUI / "precios-por-peso.js", destino / "precios-por-peso.js")
    shutil.copy(AQUI / "precios-por-peso.css", destino / "precios-por-peso.css")
