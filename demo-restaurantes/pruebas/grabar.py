"""Graba a 390 px los recorridos del prompt 116, siempre con los mismos pasos, datos y tiempos.
Uso: python pruebas/grabar.py antes|despues [pedido|panel|sitio] [direccion base]
Deja los videos en Descargas/app-116/<antes|despues>. El punto que se ve al tocar lo pone este archivo, no la app."""
import json, pathlib, sys, time
from playwright.sync_api import sync_playwright
sys.stdout.reconfigure(encoding="utf-8")
CUAL = sys.argv[1]; SOLO = sys.argv[2] if len(sys.argv) > 2 and not sys.argv[2].startswith("http") else ""
BASE = next((a for a in sys.argv[2:] if a.startswith("http")), "http://127.0.0.1:8114/").rstrip("/") + "/"
SALIDA = pathlib.Path.home() / "Downloads/app-116" / CUAL; SALIDA.mkdir(parents=True, exist_ok=True)
DEDO = """addEventListener('pointerdown', (e) => { const d = document.createElement('div'); d.popover = 'manual';
 d.style.cssText = `position:fixed;inset:auto;left:${e.clientX-17}px;top:${e.clientY-17}px;width:34px;height:34px;margin:0;padding:0;border:2px solid #fff;border-radius:50%;background:rgb(90 90 90/.45);pointer-events:none`;
 (document.body || document.documentElement).append(d); d.showPopover(); setTimeout(() => d.remove(), 260); }, true);"""

def abrir(nav, pagina):
    ctx = nav.new_context(viewport={"width": 390, "height": 844}, is_mobile=True, has_touch=True, service_workers="block", locale="es-VE", record_video_dir=str(SALIDA / "crudo"), record_video_size={"width": 390, "height": 844})
    ctx.route("https://wa.me/**", lambda r: r.fulfill(status=200, content_type="text/html", body="ok"))
    ctx.route("https://ve.dolarapi.com/**", lambda r: r.fulfill(status=200, content_type="application/json", headers={"access-control-allow-origin": "*"}, body=json.dumps({"promedio": 298.1432})))
    ctx.add_init_script(DEDO); p = ctx.new_page(); p.t0 = time.time()
    p.goto(f"{BASE}{pagina}"); return ctx, p

def toca(p, sel, espera=900):
    l = p.locator(sel).first; l.wait_for()
    if l.evaluate("e => { const r = e.getBoundingClientRect(); const f = r.left < 0 || r.right > innerWidth || r.top < 150 || r.bottom > innerHeight - 70; if (f && !e.closest('nav,.hoja-pie,.aviso')) { e.scrollIntoView({ block: 'center', inline: 'center', behavior: 'smooth' }); return true; } return false; }"): p.wait_for_timeout(650)
    c = l.bounding_box()
    p.touchscreen.tap(c["x"] + c["width"] / 2, c["y"] + min(c["height"] / 2, 60)); p.wait_for_timeout(espera)

def baja(p, hasta, paso=7):
    p.evaluate("([h, v]) => new Promise((ok) => { const f = () => { const y = scrollY; scrollBy(0, Math.min(v, h - y)); (scrollY >= h - 1 || scrollY === y) ? ok() : requestAnimationFrame(f); }; f(); })", [hasta, paso])

def pedido(nav):
    ctx, p = abrir(nav, "menu.html?negocio=pys"); p.wait_for_selector(".fila"); p.wait_for_timeout(1500)
    y = p.evaluate("document.querySelector('[data-id=peperoni]').getBoundingClientRect().top + scrollY - 420"); baja(p, y, 12); p.wait_for_timeout(700)
    toca(p, '[data-ficha="peperoni"]', 1400)
    toca(p, "dialog[open] .tamanos label:first-child", 1200); toca(p, "dialog[open] .tamanos label:last-child", 1200)
    toca(p, "dialog[open] .contador [data-mas]", 700); toca(p, "dialog[open] [data-agregar]", 1500)
    toca(p, '[data-rapido="peperoni"]', 1300)
    p.evaluate("scrollTo({top: 0, behavior: 'smooth'})"); p.wait_for_timeout(1000)
    toca(p, "[data-mitades]", 1200); toca(p, 'dialog[open] [data-lado="1"]:nth-child(4)', 1500)
    p.locator("dialog[open] [data-agregar]").scroll_into_view_if_needed(); p.wait_for_timeout(500); toca(p, "dialog[open] [data-agregar]", 1500)
    toca(p, ".barra-pedido", 1300); toca(p, "dialog[open] [data-item] [data-quitar]", 1300); toca(p, ".aviso button", 1300)
    toca(p, "dialog[open] [data-continuar]", 1200)
    p.locator('[name=sede][value=merida]').check(force=True); p.fill("[name=nombre]", "María"); p.fill("[name=telefono]", "0414 000 0101"); p.wait_for_timeout(500)
    toca(p, "[data-form] [type=submit]", 1500)
    with ctx.expect_page() as nu: toca(p, "[data-enviar]", 0)
    nu.value.close(); p.wait_for_selector(".listo"); p.wait_for_timeout(2300)
    return ctx, p

def panel(nav):
    ctx, p = abrir(nav, "panel.html?negocio=pys"); p.wait_for_selector(".cifras"); p.wait_for_timeout(1500)
    toca(p, '[data-tab="pedidos"]', 1300)
    for _ in range(2):
        with ctx.expect_page() as nu: toca(p, ".ped .paso-btn", 0)
        nu.value.close(); p.wait_for_timeout(1700)
    toca(p, '.pestanas a:nth-child(2)', 1300); toca(p, ".ped .ped-abre", 1200); toca(p, ".det [data-callado]", 1500)
    toca(p, '[data-tab="menu"]', 1300); toca(p, '[data-precio="mammamia"]', 900); p.fill("dialog[open] input", "8,50"); p.wait_for_timeout(500)
    toca(p, "dialog[open] [data-ok]", 1900); toca(p, "[data-agota]", 1400); toca(p, "[data-agota]", 1200)
    toca(p, '[data-tab="clientes"]', 900); toca(p, '[data-tab="hoy"]', 1300)
    return ctx, p

def sitio(nav):
    ctx, p = abrir(nav, "index.html?negocio=pys"); p.wait_for_selector(".heroe"); p.wait_for_timeout(2200)
    for i, u in enumerate(("", "promociones.html", "nosotros.html", "ubicacion.html")):
        if u: p.evaluate("scrollTo(0,0)"); p.locator(f'.pie a[href^="{u}"]').evaluate("e => e.click()"); p.wait_for_load_state(); p.wait_for_selector("main > *"); p.wait_for_timeout(1000)
        baja(p, 99999, 9); p.wait_for_timeout(400)
    return ctx, p

with sync_playwright() as pw:
    nav = pw.chromium.launch(channel="msedge")
    for nombre, f in (("pedido", pedido), ("panel", panel), ("sitio", sitio)):
        if SOLO and SOLO != nombre: continue
        ctx, p = f(nav); v = p.video; seg = time.time() - p.t0; ctx.close()
        fin = SALIDA / f"{nombre}.webm"; pathlib.Path(v.path()).replace(fin); print(fin, f"{seg:.1f} s")
    nav.close()
