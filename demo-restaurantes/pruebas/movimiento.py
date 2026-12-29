"""Comprueba lo que se mueve (prompt 116): que nada se duplique, se pierda ni bloquee un toque.
Uso: python pruebas/movimiento.py [direccion base] [chromium|webkit] [lento] [quieto]
lento = procesador 4 veces más lento (solo chromium). quieto = movimiento reducido."""
import json, sys
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding="utf-8")
A = sys.argv[1:]; BASE = next((a for a in A if a.startswith("http")), "http://127.0.0.1:8114/").rstrip("/") + "/"
MOTOR = "webkit" if "webkit" in A else "chromium"; LENTO = "lento" in A; QUIETO = "quieto" in A
bien = mal = 0

def ver(nombre, ok, dato=""):
    global bien, mal
    bien += bool(ok); mal += not ok
    print(("  bien  " if ok else "  MAL   ") + nombre + (f"  [{dato}]" if dato != "" else ""))

def seco(p, sel, n=1, pausa=0):
    """Toca donde está ahora, sin esperar a que nada termine, como un dedo impaciente"""
    c = p.evaluate("s => { const r = document.querySelector(s)?.getBoundingClientRect(); return r && [r.left + r.width / 2, r.top + r.height / 2]; }", sel)
    for _ in range(n):
        p.touchscreen.tap(*c) if TEL else p.mouse.click(*c)
        if pausa: p.wait_for_timeout(pausa)

CARRO = "import('./js/datos.js').then(d => d.cuenta()).then(c => ({ n: c.unidades, total: c.subtotal, l: c.lineas.map(x => [x.producto, x.mitad, x.tamano, x.cantidad, x.extras.map(e => e.nombre || e).join('+'), x.nota, x.total].join('|')) }))"
PONER = "l => import('./js/datos.js').then(d => d.reponerCarrito(l))"
# Tiene ocupada la base de datos del aparato un rato, para ver qué dice la pantalla mientras tanto
TRANCAR = """ms => { (async () => { for (const x of await indexedDB.databases()) { const d = await new Promise(r => { const q = indexedDB.open(x.name); q.onsuccess = () => r(q.result); }), l = [...d.objectStoreNames]; if (!l.length) continue;
  const s = d.transaction(l, 'readwrite').objectStore(l[0]), fin = performance.now() + ms, sigue = () => { if (performance.now() < fin) s.get('x').onsuccess = sigue; else d.close(); }; sigue(); } })(); }"""
LIMPIO = "({ copias: document.querySelectorAll('.viajero').length, velos: document.querySelectorAll('.velo,.hoja').length, ocultas: [...document.querySelectorAll('.redonda,[data-pizza]')].filter(e => e.style.opacity === '0').length })"

def limpio(p, nombre):
    p.wait_for_timeout(900 * (3 if LENTO else 1)); d = p.evaluate(LIMPIO); ver(f"{nombre}: sin copias, hojas ni fotos ocultas", not any(d.values()), "" if not any(d.values()) else str(d))

def todo(pw, ancho, alto):
    global TEL; TEL = ancho < 600
    print(f"\n== {MOTOR}, {ancho} px{', procesador 4 veces más lento' if LENTO else ''}{', movimiento reducido' if QUIETO else ''}")
    nav = pw.webkit.launch() if MOTOR == "webkit" else pw.chromium.launch(channel="msedge")
    ctx = nav.new_context(viewport={"width": ancho, "height": alto}, is_mobile=TEL, has_touch=TEL, service_workers="block", locale="es-VE", reduced_motion="reduce" if QUIETO else "no-preference")
    ctx.route("https://wa.me/**", lambda r: r.fulfill(status=200, content_type="text/html", body="ok"))
    ctx.route("https://ve.dolarapi.com/**", lambda r: r.fulfill(status=200, content_type="application/json", headers={"access-control-allow-origin": "*"}, body=json.dumps({"promedio": 298.1432})))
    p = ctx.new_page(); err = []; p.on("pageerror", lambda e: err.append(str(e)))
    if LENTO: ctx.new_cdp_session(p).send("Emulation.setCPUThrottlingRate", {"rate": 4})
    k = 3 if LENTO else 1
    p.goto(f"{BASE}menu.html?negocio=pys"); p.wait_for_selector(".fila"); p.wait_for_timeout(1200 * k)
    p.locator('[data-id="peperoni"]').evaluate("e => e.scrollIntoView({block:'center', behavior:'instant'})"); p.wait_for_timeout(300)

    print("Agregar")
    seco(p, '[data-rapido="peperoni"][data-tam="fam"]', 6); p.wait_for_timeout(700 * k); c = p.evaluate(CARRO)
    ver("seis toques seguidos son seis pizzas", c["n"] == 6 and c["total"] == 6 * 754, c["n"])
    ver("el botón del pedido dice lo mismo", "$45,24" in p.inner_text(".barra-pedido" if TEL else ".cabecera .pedir"))
    seco(p, ".aviso button"); p.wait_for_timeout(500 * k); ver("Deshacer quita solo la última", p.evaluate(CARRO)["n"] == 5)
    limpio(p, "después de agregar")
    seco(p, '[data-ficha="peperoni"]', 2, 60); p.wait_for_timeout(700 * k); ver("doble toque en la foto abre una sola ficha y no la cierra", p.locator("dialog[open]").count() == 1, p.locator("dialog[open]").count())
    p.locator("dialog[open] .contador [data-mas]").click(); seco(p, "dialog[open] [data-agregar]", 2, 40); p.wait_for_timeout(700 * k); ver("doble toque en Agregar suma una sola vez (2)", p.evaluate(CARRO)["n"] == 7, p.evaluate(CARRO)["n"])
    seco(p, '[data-ficha="peperoni"]'); p.wait_for_timeout(90); p.keyboard.press("Escape"); p.wait_for_timeout(40); seco(p, '[data-rapido="peperoni"][data-tam="ind"]'); p.wait_for_timeout(700 * k)
    ver("cerrar a medio camino no bloquea el toque siguiente", p.evaluate(CARRO)["n"] == 8, p.evaluate(CARRO)["n"]); limpio(p, "después de cerrar a medio camino")

    seco(p, '[data-ficha="peperoni"]'); p.wait_for_timeout(700 * k)
    m = p.evaluate("async () => { const d = document.querySelector('dialog'); d.querySelector('[data-cerrar]').click(); let n = 0; const t = performance.now(); while (performance.now() - t < 160) { await new Promise(requestAnimationFrame); const g = getComputedStyle(d), x = new DOMMatrix(g.transform); if (d.isConnected && x.f > 0 && x.f < d.offsetHeight - 2 && g.display !== 'none') n++; } return n; }")
    ver("la hoja no se mueve al cerrar" if QUIETO else "la hoja baja al cerrar, no desaparece", m <= 1 if QUIETO else m >= 2, f"{m} cuadros a medio camino"); limpio(p, "después de cerrar la hoja")

    print("Deshacer en el pedido")
    p.evaluate(PONER, [{"id": "a", "producto": "mammamia", "mitad": None, "tamano": "fam", "extras": ["maiz", "tocineta"], "nota": "bien tostada", "cantidad": 3}, {"id": "b", "producto": "peperoni", "mitad": "polaca", "tamano": "fam", "extras": [], "nota": "", "cantidad": 1}, {"id": "c", "producto": "margarita", "mitad": None, "tamano": "ind", "extras": [], "nota": "", "cantidad": 2}])
    p.wait_for_timeout(400 * k); antes = p.evaluate(CARRO)
    if TEL: p.click(".barra-pedido"); p.wait_for_selector("dialog[open] [data-item]"); p.wait_for_timeout(500 * k)
    Z = "dialog[open]" if TEL else "[data-lateral]"
    alto = p.locator(Z).bounding_box()["height"]
    seco(p, f'{Z} [data-item="a"] [data-quitar]', 2, 70); p.wait_for_timeout(600 * k); q = p.evaluate(CARRO)
    ver("doble toque en quitar se lleva uno solo", len(q["l"]) == 2 and not any(x.startswith("mammamia") for x in q["l"]), len(q["l"]))
    if TEL: ver("la hoja no cambia de alto", abs(p.locator(Z).bounding_box()["height"] - alto) < 2)
    r = p.evaluate("() => { const a = document.querySelector('.aviso button').getBoundingClientRect(), t = document.querySelector('dialog[open] .total')?.getBoundingClientRect(); return [document.elementFromPoint(a.x + a.width / 2, a.y + a.height / 2)?.textContent, !t || a.bottom < t.top]; }")
    ver("«Deshacer» se puede tocar y no tapa el total", r == ["Deshacer", True], str(r))
    seco(p, ".aviso button"); p.wait_for_timeout(600 * k); d = p.evaluate(CARRO)
    ver("vuelve con cantidad, extras, nota y total", d == antes, d["l"][0])
    ver("y así se ve", p.locator(f'{Z} [data-item="a"] output').inner_text() == "3" and "Nota: bien tostada" in p.inner_text(f'{Z} [data-item="a"]') and p.locator(f"{Z} [data-item]").count() == 3)
    seco(p, f'{Z} [data-item="c"] [data-mas]', 5, 25); p.wait_for_timeout(700 * k); ver("cinco toques seguidos en más son cinco", p.evaluate(CARRO)["n"] == antes["n"] + 5, p.evaluate(CARRO)["n"])
    p.evaluate(PONER, [{"id": "a", "producto": "mammamia", "mitad": None, "tamano": "fam", "extras": [], "nota": "", "cantidad": 1}]); p.wait_for_timeout(400 * k)
    seco(p, f"{Z} [data-quitar]"); p.wait_for_timeout(500 * k); seco(p, ".aviso button"); p.wait_for_timeout(500 * k); ver("también al quitar el último", p.evaluate(CARRO)["n"] == 1)
    limpio(p, "después del pedido vacío") if not p.locator("dialog[open]").count() else p.keyboard.press("Escape"); p.wait_for_timeout(400)

    print("Ir y volver")
    if TEL: p.evaluate("location.hash = '#pedido'"); p.wait_for_timeout(100); p.go_back(); p.wait_for_timeout(600 * k); ver("volver atrás con la hoja subiendo la cierra", p.locator("dialog[open]").count() == 0)
    p.evaluate("location.hash = '#datos'"); p.wait_for_selector("[data-form]"); p.locator('[name=sede][value=merida]').check(force=True); p.fill("[name=nombre]", "María"); p.fill("[name=telefono]", "0414 000 0101"); p.wait_for_timeout(400)
    p.evaluate("document.querySelector('[data-form] [type=submit]').scrollIntoView({block:'nearest'})"); seco(p, "[data-form] [type=submit]", 2, 30); p.wait_for_selector("[data-enviar]"); p.wait_for_timeout(450 * k); ver("doble toque en Revisar no envía el pedido", p.evaluate("location.hash") == "#resumen"); p.go_back(); p.wait_for_timeout(30); p.go_forward(); p.wait_for_timeout(20); p.go_back(); p.wait_for_timeout(900 * k)
    ver("ir y volver rápido deja la pantalla que dice la dirección", p.evaluate("location.hash") == "#datos" and p.locator("[data-form]").count() == 1 and p.locator("[data-enviar]").count() == 0, p.evaluate("location.hash"))
    ver("los datos escritos siguen", p.input_value("[name=nombre]") == "María")
    p.evaluate("document.querySelector('[data-form] [type=submit]').click()"); p.wait_for_selector("[data-enviar]"); p.wait_for_timeout(400 * k)
    with ctx.expect_page() as nu: p.click("[data-enviar]")
    nu.value.close(); p.wait_for_selector(".listo"); p.wait_for_timeout(1200 * k); ver("el pedido listo muestra su pizza", p.locator(".mesa-pz").count() == 1 and p.evaluate("getComputedStyle(document.querySelector('.mesa-pz')).transform") == "none")

    print("Panel")
    p.goto(f"{BASE}panel.html?negocio=pys#/pedidos//confirmar"); p.wait_for_selector(".ped"); p.wait_for_timeout(700 * k)
    n = p.locator(".ped").count(); num = lambda e: int(p.inner_text(f'.pestanas a[href$="//{e}"] b')); prep = num("preparacion")
    if TEL:
        with ctx.expect_page() as nu: seco(p, ".ped .paso-btn", 2, 60)
        nu.value.close()
    else: seco(p, ".det [data-callado]", 2, 60)
    p.wait_for_timeout(800 * k); ver("doble toque mueve un solo pedido, un solo paso", p.locator(".ped").count() == n - 1 and num("preparacion") == prep + 1, f"{n} a {p.locator('.ped').count()}")
    seco(p, ".aviso button"); p.wait_for_timeout(600 * k); ver("Deshacer lo devuelve a su lista", p.locator(".ped").count() == n and num("preparacion") == prep); limpio(p, "después de mover")
    if TEL:
        seco(p, ".ped .ped-abre"); p.wait_for_selector(".det [data-callado]"); p.wait_for_timeout(700 * k); seco(p, ".det [data-callado]"); p.wait_for_selector(".aviso button")
        ver("en el detalle cambia de estado sin copias sueltas", p.locator(".viajero").count() == 0); seco(p, ".aviso button"); p.wait_for_timeout(600 * k); limpio(p, "después del detalle")
    p.evaluate("location.hash = '#/menu'"); p.wait_for_selector("[data-agota]"); p.wait_for_timeout(500 * k)
    seco(p, '[data-agota="margarita"]'); ver("agotado responde en el instante", p.evaluate("(() => { const l = document.querySelector('[data-prod=margarita]'); return l.classList.contains('esta-agotado') && l.querySelector('.agota').getAttribute('aria-checked'); })()") == "true"); p.wait_for_timeout(200)
    seco(p, '[data-agota="margarita"]', 2, 60); p.wait_for_timeout(600 * k); ver("tres toques seguidos quedan en agotado, también guardado", p.get_attribute('[data-agota="margarita"]', "aria-checked") == "true" and p.evaluate("import('./js/datos.js').then(d => d.producto('margarita')).then(x => x.agotado)"))
    seco(p, '[data-precio="margarita"][data-tam="ind"]'); p.wait_for_selector("dialog[open] input"); p.wait_for_timeout(450 * k); p.fill("dialog[open] input", "3"); seco(p, "dialog[open] [data-ok]", 2, 40); p.wait_for_timeout(300 * k)
    ver("el precio lo confirma en su botón", p.locator('[data-precio="margarita"][data-tam="ind"] .guardado.si').count() == 1 and "$3,00" in p.inner_text('[data-precio="margarita"][data-tam="ind"]'))
    seco(p, ".aviso button"); p.wait_for_timeout(500 * k); ver("y Deshacer devuelve el de antes, aun con doble toque", "$2,60" in p.inner_text('[data-precio="margarita"][data-tam="ind"]')); limpio(p, "después del precio")
    for t in ("hoy", "pedidos", "clientes", "mas", "menu"): seco(p, f'[data-tab="{t}"]'); p.wait_for_timeout(25)
    p.wait_for_timeout(700 * k); i = p.evaluate("(() => { const a = document.querySelector('[data-tab][aria-current]').getBoundingClientRect(), b = document.querySelector('.p-ind').getBoundingClientRect(); return [document.querySelector('.p-cab h1').textContent, Math.abs(a.left + a.width / 2 - b.left - b.width / 2) < 3 && Math.abs(a.top - b.top) < 3]; })()")
    ver("cinco pestañas a la carrera: pantalla e indicador en la última", i == ["Menú", True], str(i))
    print("Carga")
    estado = lambda: p.evaluate("[+getComputedStyle(document.querySelector('main'), '::before').opacity, document.querySelector('main').childElementCount]")
    quedan = []; ctx.route("**/negocios/pys.json", lambda r: quedan.append(r)); p.goto(f"{BASE}menu.html?negocio=pys", wait_until="commit"); p.wait_for_selector("main", state="attached"); p.wait_for_timeout(700 * k)
    ver("si tarda, sale la silueta", estado() == [1, 0], str(estado())); ctx.unroute("**/negocios/pys.json"); [r.continue_() for r in quedan]; p.wait_for_selector(".fila")
    if not LENTO:
        p.goto(f"{BASE}menu.html?negocio=pys", wait_until="commit"); vio = []
        while not p.locator(".fila").count(): vio.append(p.evaluate("(() => { const m = document.querySelector('main'); return !!m && document.styleSheets.length > 0 && !m.childElementCount && document.readyState !== 'loading' && getComputedStyle(m, '::before').opacity === '1'; })()"))
        ver("si carga normal, no sale", not any(vio), f"{len(vio)} miradas")
    p.evaluate(PONER, [{"id": "a", "producto": "peperoni", "mitad": None, "tamano": "fam", "extras": [], "nota": "", "cantidad": 1}]); p.evaluate("location.hash = '#datos'"); p.wait_for_selector("[data-form]"); p.wait_for_timeout(600 * k); B = "[data-form] [type=submit]"
    p.evaluate("s => document.querySelector(s).scrollIntoView({block:'center', behavior:'instant'})", B); p.evaluate(TRANCAR, 1500 * k); p.wait_for_timeout(80); seco(p, B, 2, 40); a = p.inner_text(B); p.wait_for_timeout(500 * k)
    ver("el botón responde en el acto y, si tarda, dice qué hace", a.strip() == "Revisar mi pedido" and p.inner_text(B).strip() == "Preparando su pedido", f"{a.strip()} / {p.inner_text(B).strip()}")
    p.wait_for_selector("[data-enviar]"); ver("y llega a la revisión, una sola vez", p.evaluate("location.hash") == "#resumen")
    ver("sin errores de programa", not err, "; ".join(err)); nav.close()

TEL = True
with sync_playwright() as pw: todo(pw, 390, 844); todo(pw, 1440, 900)
print(f"\n{bien} bien, {mal} mal"); sys.exit(bool(mal))
