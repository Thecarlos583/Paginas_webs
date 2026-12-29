"""Prueba la demostración como la usaría una persona, en teléfono (390) y en computadora (1440).
Uso: python pruebas/recorrido.py [direccion base] [chromium|webkit]
WhatsApp y la tasa se interceptan: no sale ningún mensaje y la tasa es siempre 298,1432."""
import html, json, pathlib, re, subprocess, sys, urllib.parse
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding="utf-8")
BASE = (sys.argv[1] if len(sys.argv) > 1 else "http://127.0.0.1:8114/").rstrip("/") + "/"
MOTOR = sys.argv[2] if len(sys.argv) > 2 else "chromium"
AQUI = pathlib.Path(__file__).resolve().parents[1]
bien = mal = 0
NEG = json.loads((AQUI / "negocios/pys.json").read_text(encoding="utf-8")); NOMBRE, CORTO = NEG["nombre"], NEG["corto"]

def ver(nombre, ok, dato=""):
    global bien, mal
    bien += bool(ok); mal += not ok
    print(("  bien  " if ok else "  MAL   ") + nombre + (f"  [{dato}]" if dato != "" else ""))

def abrir(ctx, pagina, negocio="pys", ancla=""):
    p = ctx.new_page(); p.errores = []
    p.on("pageerror", lambda e: p.errores.append(str(e)))
    p.goto(f"{BASE}{pagina}?negocio={negocio}{ancla}"); p.wait_for_selector("main > *"); p.wait_for_timeout(500)
    return p

def tocar_radio(p, nombre, valor):
    l = p.locator(f'input[name="{nombre}"][value="{valor}"]')
    l.evaluate("e => e.scrollIntoView({block:'center'})"); p.wait_for_timeout(120); l.check(force=True)

def pedir(p, sede, delivery=None, mitades=None, extras=(), cantidad=1, simple=None, pago=None):
    if mitades:
        p.click("[data-mitades]"); h = p.locator("dialog[open]")
        for i, s in enumerate(mitades): h.locator(f'[data-lado="{i}"][data-p="{s}"]').click(); p.wait_for_timeout(700)
        for x in extras: h.locator(f'input[value="{x}"]').check(force=True)
        h.locator("[data-agregar]").click(); p.wait_for_timeout(500)
    if simple: p.click(f'[data-rapido="{simple[0]}"][data-tam="{simple[1]}"]'); p.wait_for_timeout(300)
    if p.viewport_size["width"] < 900:
        p.click(".barra-pedido"); zona = p.locator("dialog[open]")
    else: zona = p.locator("[data-lateral]")
    zona.locator("[data-item]").first.wait_for()
    for _ in range(cantidad - 1): zona.locator("[data-mas]").first.click(); p.wait_for_timeout(250)
    zona.locator("[data-continuar]").click(); p.wait_for_selector("[data-form]")
    if sede: tocar_radio(p, "sede", sede)
    tocar_radio(p, "entrega", "delivery" if delivery else "retiro"); p.wait_for_timeout(200)
    if delivery:
        tocar_radio(p, "zona", delivery); p.fill('[name=direccion]', "Calle 26, casa 4"); p.fill('[name=referencia]', "Portón verde")
    p.fill('[name=nombre]', "Prueba <b>Ana</b>"); p.fill('[name=telefono]', "0414 000 9999")
    if pago: tocar_radio(p, "pago", "efectivo"); p.fill('[name=pagaCon]', pago)
    p.click('[data-form] [type=submit]'); p.wait_for_selector("[data-enviar]")
    href = p.get_attribute("[data-enviar]", "href")
    r = {"usd": p.inner_text("[data-total-usd]"), "bs": p.inner_text("[data-total-bs]"), "msg": urllib.parse.unquote(href.split("?text=")[1]), "href": href, "aviso": p.locator(".aviso-precios").count()}
    with p.context.expect_page() as nueva: p.click("[data-enviar]")
    nueva.value.close(); p.wait_for_selector(".listo"); r["listo"] = p.inner_text(".listo h1")
    r["num"] = re.search(r"#(\d+)", p.inner_text(".listo-num")).group(1)
    return r

def todo(pw, ancho, alto):
    print(f"\n== {MOTOR}, {ancho} px")
    nav = pw.webkit.launch() if MOTOR == "webkit" else pw.chromium.launch(channel="msedge")
    tel = ancho < 600
    ctx = nav.new_context(viewport={"width": ancho, "height": alto}, is_mobile=tel, has_touch=tel, service_workers="block", locale="es-VE")
    ctx.route("https://wa.me/**", lambda r: r.fulfill(status=200, content_type="text/html", body="ok"))
    ctx.route("https://ve.dolarapi.com/**", lambda r: r.fulfill(status=200, content_type="application/json", headers={"access-control-allow-origin": "*"}, body=json.dumps({"promedio": 298.1432})))
    panel = abrir(ctx, "panel.html", ancla="#/menu"); menu = abrir(ctx, "menu.html"); inicio = abrir(ctx, "index.html"); promos = abrir(ctx, "promociones.html")

    print("1. El precio cambia en todas partes")
    panel.click('[data-precio="peperoni"][data-tam="fam"]'); panel.fill("dialog[open] input", "9,10"); panel.click("dialog[open] [data-ok]"); panel.wait_for_timeout(900)
    ver("menú abierto en otra pestaña", "9,10" in menu.inner_text('[data-id="peperoni"]'))
    ver("portada, sin recargar", "9,10" in inicio.inner_text(".heroe-pide") and "9,10" in inicio.inner_text('.antojo [data-id="peperoni"]'))
    ver("mitad y mitad de la portada", "9,10" in inicio.inner_text(".mitades-seccion [data-tam]"))
    panel.click('[data-precio="capresa"][data-tam="ind"]'); panel.fill("dialog[open] input", "4"); panel.click("dialog[open] [data-ok]"); panel.wait_for_timeout(900)
    ver("Promociones, con el descuento encima", "$3,60" in promos.inner_text("main") and "$3,60" in inicio.inner_text(".promos"))
    panel.click('[data-precio="peperoni"][data-tam="fam"]'); panel.fill("dialog[open] input", "7,54"); panel.click("dialog[open] [data-ok]"); panel.wait_for_timeout(600)

    print("2. Lo agotado no se puede pedir")
    menu.click('[data-rapido="polaca"][data-tam="ind"]'); menu.wait_for_timeout(300)
    panel.click('[data-agota="polaca"]'); panel.wait_for_timeout(800)
    ver("sin botones de precio en el menú", menu.locator('[data-rapido="polaca"]').count() == 0 and "Agotado" in menu.inner_text('[data-id="polaca"]'))
    ver("no sale para mitad y mitad ni en la portada", inicio.locator('[data-sabor="polaca"],[data-p="polaca"]').count() == 0)
    menu.click('[data-ficha="polaca"]'); ver("la ficha no deja agregar", menu.locator("dialog[open] [data-agregar]").count() == 0); menu.click("dialog[open] .hoja-pie [data-cerrar]"); menu.wait_for_timeout(400)
    if tel: menu.click(".barra-pedido")
    z = menu.locator("dialog[open]") if tel else menu.locator("[data-lateral]")
    ver("si ya estaba en el pedido, bloquea el envío", z.locator("[data-continuar]").is_disabled())
    z.locator("[data-quitar]").click(); menu.wait_for_timeout(600)
    panel.click('[data-agota="polaca"]'); panel.wait_for_timeout(500)

    print("3. Mitad y mitad, dos extras y delivery")
    r = pedir(menu, "merida", delivery="resto", mitades=["mammamia", "peperoni"], extras=["maiz", "tocineta"], cantidad=2, pago="30")
    # A mano: 8,06 (la más cara) + 0,91 + 0,91 = 9,88; por 2 = 19,76; más 2,50 = 22,26. Por 298,1432 = 6.636,67
    ver("resumen", r["usd"] == "$22,26" and r["bs"] == "Bs 6.636,67", f'{r["usd"]} y {r["bs"]}')
    ver("mensaje", "*Total: $22,26* (Bs 6.636,67)" in r["msg"] and "Delivery a Resto de la ciudad: $2,50" in r["msg"] and "vuelto $7,74" in r["msg"] and "Mitad Mamma Mia, mitad Peperoni" in r["msg"])
    ver("sale sin número", r["href"].startswith("https://wa.me/?text=")); ver("un solo aviso de precios en el resumen", r["aviso"] == 1)
    ver("texto final", r["listo"] == "Su pedido está listo. Falta tocar Enviar en WhatsApp")
    panel.goto(f"{BASE}panel.html?negocio=pys#/pedidos//confirmar"); panel.wait_for_timeout(900)
    panel.click(f'.ped-abre:has-text("#{r["num"]}")'); panel.wait_for_timeout(500)
    ver("panel, mismo total", panel.inner_text("[data-det-total]") == "$22,26" and panel.inner_text("[data-det-bs]") == "Bs 6.636,67", panel.inner_text("[data-det-total]") + " y " + panel.inner_text("[data-det-bs]"))
    ver("lo que escribe el cliente sale como texto", "Prueba <b>Ana</b>" in panel.inner_text(".det header"))
    ver("la sede del pedido es Mérida", panel.inner_text("[data-det-sede]") == "Mérida")
    pid = panel.get_attribute("[data-det]", "data-det")

    print("4. El pedido viejo conserva su total")
    panel.goto(f"{BASE}panel.html?negocio=pys#/menu"); panel.wait_for_selector("[data-precio]")
    panel.click('[data-precio="mammamia"][data-tam="fam"]'); panel.fill("dialog[open] input", "12"); panel.click("dialog[open] [data-ok]"); panel.wait_for_timeout(500)
    panel.goto(f"{BASE}panel.html?negocio=pys#/pedidos/{pid}"); panel.wait_for_selector("[data-det-total]")
    ver("sigue en $22,26 con la Mamma Mia a $12,00", panel.inner_text("[data-det-total]") == "$22,26")

    print("5. La promoción vencida no sale")
    ver("en ninguna página", all("Hawaiana de diciembre" not in p.inner_text("body") for p in (inicio, promos)) and inicio.locator('[data-ficha="hawaiana"] .etiqueta-promo').count() == 0)
    menu.goto(f"{BASE}menu.html?negocio=pys"); menu.wait_for_selector('[data-id="hawaiana"]')
    ver("ni en el precio del menú", "Promoción" not in menu.inner_text('[data-id="hawaiana"]') and "Promoción" in menu.inner_text('[data-id="capresa"]'))

    print("6. Sedes y negocios separados")
    r2 = pedir(menu, "ejido", simple=("margarita", "ind"))
    ver("el mensaje dice Ejido", "*Sede:* Ejido" in r2["msg"])
    panel.goto(f"{BASE}panel.html?negocio=pys#/pedidos//confirmar"); panel.wait_for_timeout(700)
    fila = f'.ped-abre:has-text("#{r2["num"]}")'; fila1 = f'.ped-abre:has-text("#{r["num"]}")'
    ver("en el panel sale como Ejido", "Ejido" in panel.inner_text(fila))
    panel.click('[data-sede="ejido"]'); panel.wait_for_timeout(500)
    ver("filtro Ejido: está, y el de Mérida no", panel.locator(fila).count() == 1 and panel.locator(fila1).count() == 0)
    panel.click('[data-sede="merida"]'); panel.wait_for_timeout(500)
    ver("filtro Mérida: al revés", panel.locator(fila).count() == 0 and panel.locator(fila1).count() == 1)
    panel.click('[data-sede=""]'); panel.wait_for_timeout(300)
    otro = abrir(ctx, "panel.html", "ejemplo", "#/pedidos//confirmar"); om = abrir(ctx, "menu.html", "ejemplo")
    ver("el otro negocio no ve esos pedidos", f'#{r["num"]}' not in otro.inner_text("main") and "Ana" not in otro.inner_text("main .p-lista").replace("Banana", ""))
    ver("ni el nombre ni los precios", CORTO not in otro.inner_text("body") + om.inner_text("body") + om.title() + otro.title() and "Mamma" not in om.inner_text("main"))
    ver("con una sola sede no la pregunta", otro.locator(".filtro").count() == 0)
    otro.close(); om.close()

    print("Otras: estados, cobro por promedio, cancelar y restablecer")
    panel.goto(f"{BASE}panel.html?negocio=pys#/pedidos/{pid}"); panel.wait_for_selector(".det .paso-btn")
    pasos = []
    for _ in range(4):
        b = panel.locator(".det .paso-btn"); pasos.append(b.inner_text().strip()); ver("avisa sin número", b.get_attribute("href").startswith("https://wa.me/?text=")) if len(pasos) == 1 else None
        with ctx.expect_page() as nu: b.click()
        nu.value.close(); panel.wait_for_timeout(600)
    ver("recorre los cinco estados del delivery", panel.inner_text(".det .estado") == "Entregado" and panel.locator(".det .paso-btn").count() == 0, " > ".join(pasos))
    panel.goto(f"{BASE}panel.html?negocio=pys#/mas/mitad"); panel.wait_for_selector("[data-mitad]"); panel.locator('[value="promedio"]').check(force=True); panel.wait_for_timeout(500)
    panel.goto(f"{BASE}panel.html?negocio=pys#/menu"); panel.wait_for_selector("[data-precio]"); panel.click('[data-precio="mammamia"][data-tam="fam"]'); panel.fill("dialog[open] input", "8,06"); panel.click("dialog[open] [data-ok]"); panel.wait_for_timeout(500)
    menu.goto(f"{BASE}menu.html?negocio=pys"); menu.wait_for_selector("[data-mitades]")
    r3 = pedir(menu, "merida", mitades=["mammamia", "peperoni"])
    ver("promedio de 8,06 y 7,54", r3["usd"] == "$7,80", r3["usd"])
    panel.goto(f"{BASE}panel.html?negocio=pys#/pedidos//confirmar"); panel.wait_for_timeout(600); panel.click(f'.ped-abre:has-text("#{r3["num"]}")'); panel.wait_for_timeout(400)
    panel.click(".det [data-cancela]"); panel.click('dialog[open] [data-si="no"]'); ver("cancelar pide el motivo", panel.inner_text("dialog[open] .error") != "")
    panel.locator('dialog[open] [name=m]').first.check(force=True); panel.click('dialog[open] [data-si="no"]'); panel.wait_for_timeout(900)
    panel.goto(f"{BASE}panel.html?negocio=pys#/pedidos//cancelado"); panel.wait_for_timeout(700); ver("queda en Cancelado", f'#{r3["num"]}' in panel.inner_text(".p-lista"))
    panel.goto(f"{BASE}panel.html?negocio=pys#/mas"); panel.wait_for_selector("[data-restablecer]"); panel.click("[data-restablecer]"); panel.click("dialog[open] [data-si]"); panel.wait_for_url("**#/hoy"); panel.wait_for_timeout(900)
    panel.goto(f"{BASE}panel.html?negocio=pys#/pedidos//confirmar"); panel.wait_for_timeout(700)
    ver("restablecer deja solo los de ejemplo", f'#{r2["num"]}' not in panel.inner_text(".p-lista") or "Prueba" not in panel.inner_text(".p-lista"))
    for p in ("index.html", "menu.html", "promociones.html", "nosotros.html", "ubicacion.html", "panel.html", "recorrido.html", "crear-enlace.html"):
        q = abrir(ctx, p); t = q.inner_text("body")
        w = q.evaluate("document.documentElement.scrollWidth"); ok = w <= ancho and "Demostración. No es la página oficial del negocio" in t and not q.errores and "—" not in t and not re.search(r"\bdemo\b|asistente", t, re.I)
        ver(p, ok, "" if ok else f"ancho {w} {q.errores}"); q.close()
    ver("sin errores de programa", not (panel.errores + menu.errores + inicio.errores + promos.errores), "; ".join(panel.errores + menu.errores + inicio.errores + promos.errores))
    nav.close()

def sin_internet(pw):
    print("\n== Sin internet")
    nav = pw.chromium.launch(channel="msedge"); ctx = nav.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True)
    p = ctx.new_page(); p.goto(f"{BASE}index.html?negocio=pys"); p.evaluate("navigator.serviceWorker.ready.then(()=>1)"); p.wait_for_timeout(2500); p.reload(); p.wait_for_timeout(3000)
    tasa = p.evaluate("import('./js/datos.js').then(d=>d.tasa())")
    ctx.set_offline(True)
    for u, s in (("index.html", ".heroe"), ("menu.html", ".fila"), ("panel.html", ".cifras"), ("ubicacion.html", ".sede"), ("recorrido.html", ".rec")):
        p.goto(f"{BASE}{u}?negocio=pys"); p.wait_for_timeout(1200); ver(u, p.locator(s).count() > 0)
    p.goto(f"{BASE}index.html?negocio=pys"); p.wait_for_timeout(1500)
    ver("las fotos ya vistas siguen", p.evaluate("[...document.querySelectorAll('.heroe-pizza img')].every(i=>i.naturalWidth>0)"))
    t2 = p.evaluate("import('./js/datos.js').then(d=>d.tasa())"); ver("queda la última tasa con su fecha", bool(tasa) and t2 == tasa, str(tasa and tasa["dia"]))
    ctx.route("https://wa.me/**", lambda r: r.fulfill(status=200, body="ok"))
    p.goto(f"{BASE}menu.html?negocio=pys"); p.wait_for_selector("[data-rapido]"); r = pedir(p, "merida", simple=("jamon", "fam")); ver("se arma un pedido sin señal", r["usd"] == "$6,24", r["usd"])
    nav.close()

print("Archivos")
fuera = [f.relative_to(AQUI).as_posix() for f in AQUI.rglob("*") if f.suffix in (".html", ".js", ".mjs", ".css", ".json", ".py") and f.name != "pys.json" and CORTO in html.unescape(f.read_text(encoding="utf-8"))]
ver("ningún archivo de código nombra al negocio", not fuera, ", ".join(fuera))
print(subprocess.run(["node", str(AQUI / "pruebas/dinero.mjs")], capture_output=True, text=True, encoding="utf-8").stdout.strip())
with sync_playwright() as pw:
    todo(pw, 390, 844); todo(pw, 1440, 900)
    if MOTOR == "chromium": sin_internet(pw)
print(f"\n{bien} bien, {mal} mal"); sys.exit(bool(mal))
