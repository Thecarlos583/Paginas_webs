/* Agropecuaria Mi Granja (prompt 70b). Se edita en _generadores/agropecuaria_mi_granja_sitio.js */
(function () {
  "use strict";
  var P = {"pollitos-engorde": ["Pollitos de engorde", "caja", "cajas"], "pollitas-ponedoras": ["Pollitas ponedoras", "unidad", "unidades"], "pollo-mesa": ["Pollo para la mesa", "kilo", "kilos"], "incubadora": ["Incubadora de huevos", "unidad", "unidades"], "iniciador": ["Alimento iniciador", "saco", "sacos"], "engorde": ["Alimento de engorde", "saco", "sacos"], "ponedoras": ["Alimento para ponedoras", "saco", "sacos"], "alimento-perros": ["Alimento para perros", "saco", "sacos"], "alimento-gatos": ["Alimento para gatos", "saco", "sacos"], "alimento-ganado": ["Alimento para ganado", "saco", "sacos"], "alimento-ovejas": ["Alimento para ovejas", "saco", "sacos"], "las-tunas": ["Alimento especial multipropósito Las Tunas", "saco", "sacos"], "comedero": ["Comedero colgante", "unidad", "unidades"], "bebedero": ["Bebedero para pollitos", "unidad", "unidades"], "viruta": ["Viruta para la cama", "saco", "sacos"], "nidal": ["Nidales para ponedoras", "unidad", "unidades"], "cartones": ["Cartones para huevos", "paquete", "paquetes"]}; /* id: [nombre, unidad, plural] */
  var WA = "584147445040";
  var CLAVE = "migranja-pedido";
  var CLAVE_VIEJA = "granja-pedido";
  var CLAVE_VIEJA2 = "galpon-pedido";
  var SALUDO = "Hola, Agropecuaria Mi Granja. Quisiera consultar este pedido:";
  var todos = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var uno = function (s, r) { return (r || document).querySelector(s); };
  function safe(fn, nombre) { try { fn(); } catch (e) { if (window.console) console.warn("[" + nombre + "]", e); } }
  function enlaceWa(t) { return "https://wa.me/" + WA + "?text=" + encodeURIComponent(t); }
  function unidad(id, c) { return c + " " + (c === 1 ? P[id][1] : P[id][2]); }
  function normal(s) { return String(s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); }

  /* ---------- aviso ---------- */
  var toastT;
  function aviso(t) {
    var el = uno(".aviso-toast");
    if (!el) return;
    el.textContent = t;
    el.classList.add("ver");
    clearTimeout(toastT);
    toastT = setTimeout(function () { el.classList.remove("ver"); }, 2200);
  }

  /* ---------- horómetro: contador de rodillos ---------- */
  function odo(el, n) {
    n = Math.max(0, Math.min(999, n | 0));
    var s = String(n);
    var cols = el.querySelectorAll(".odo-d");
    if (cols.length !== s.length) {
      el.textContent = "";
      for (var i = 0; i < s.length; i++) {
        var d = document.createElement("span");
        d.className = "odo-d";
        var r = document.createElement("span");
        r.className = "odo-r";
        for (var k = 0; k < 10; k++) { var sp = document.createElement("span"); sp.textContent = k; r.appendChild(sp); }
        d.appendChild(r);
        el.appendChild(d);
      }
      cols = el.querySelectorAll(".odo-d");
    }
    for (var j = 0; j < s.length; j++) cols[j].firstChild.style.transform = "translateY(" + (-1.5 * +s[j]) + "em)";
    el.setAttribute("data-odo", s);
  }

  /* ---------- la lista ---------- */
  var lista, memoria = null, borrado = null;

  function limpiar(d) {
    var l = { items: {}, orden: [], nota: "" };
    if (d && d.items) {
      (d.orden || Object.keys(d.items)).forEach(function (id) {
        var it = d.items[id];
        if (P[id] && it && it.c > 0 && l.orden.indexOf(id) < 0) {
          l.items[id] = { c: Math.min(999, Math.floor(it.c)), n: String(it.n || "").slice(0, 120) };
          l.orden.push(id);
        }
      });
      l.nota = String(d.nota || "").slice(0, 300);
    }
    return l;
  }
  function leer() {
    var d = null;
    try {
      d = JSON.parse(localStorage.getItem(CLAVE));
      if (!d) d = JSON.parse(localStorage.getItem(CLAVE_VIEJA)); 
      if (!d) d = JSON.parse(localStorage.getItem(CLAVE_VIEJA2)); 
    } catch (e) { d = memoria; }
    return limpiar(d);
  }
  function guardar() {
    memoria = lista;
    try { localStorage.setItem(CLAVE, JSON.stringify(lista)); } catch (e) {}
  }
  function poner(id, c) {
    if (!P[id]) return;
    if (c > 0) {
      if (!lista.items[id]) { lista.items[id] = { c: 0, n: "" }; lista.orden.push(id); }
      lista.items[id].c = Math.min(999, c);
    } else {
      delete lista.items[id];
      lista.orden = lista.orden.filter(function (x) { return x !== id; });
    }
    guardar();
    pintar();
  }
  function cantidad(id) { return lista.items[id] ? lista.items[id].c : 0; }
  function mensaje() {
    var lineas = lista.orden.map(function (id, i) {
      var it = lista.items[id];
      return (i + 1) + ") " + P[id][0] + ": " + unidad(id, it.c) + (it.n ? " (nota: " + it.n + ")" : "");
    });
    var t = SALUDO + "\n" + lineas.join("\n");
    if (lista.nota.trim()) t += "\nNota: " + lista.nota.trim();
    return t + "\n¿Me confirman disponibilidad y precio?";
  }

  function tocar() {
    todos(".ba-lista, .btn-lista").forEach(function (b) {
      b.classList.remove("toca");
      void b.offsetWidth;
      b.classList.add("toca");
    });
  }

  function filaLista(id) {
    var li = document.createElement("li");
    li.className = "li-item";
    li.setAttribute("data-id", id);
    var n = P[id][0];
    li.innerHTML =
      '<span class="li-n"></span>' +
      '<div class="paso"><button type="button" data-menos="' + id + '"></button>' +
      '<span class="paso-c"><span class="odo" aria-hidden="true"></span></span>' +
      '<button type="button" data-mas="' + id + '">+</button></div>' +
      '<div class="li-acc"><label class="campo li-nota"><span class="sr"></span>' +
      '<input type="text" maxlength="120" data-nota-item="' + id + '" placeholder="Nota (opcional)"></label>' +
      '<button type="button" class="li-quitar" data-quitar="' + id + '">Quitar</button></div>';
    li.querySelector(".li-n").innerHTML = "";
    li.querySelector(".li-n").appendChild(document.createTextNode(n));
    li.querySelector(".li-n").appendChild(document.createElement("small"));
    li.querySelector("[data-menos]").innerHTML = "&minus;";
    li.querySelector("[data-menos]").setAttribute("aria-label", "Quitar uno de " + n);
    li.querySelector("[data-mas]").setAttribute("aria-label", "Sumar uno de " + n);
    li.querySelector(".li-nota .sr").textContent = "Nota para " + n;
    return li;
  }

  function pintarLista() {
    var hoja = uno("#lista");
    if (!hoja) return;
    var ol = uno(".lista-items", hoja);
    var actuales = todos(".li-item", ol).map(function (li) { return li.getAttribute("data-id"); });
    if (actuales.join() !== lista.orden.join()) {
      var foco = document.activeElement && ol.contains(document.activeElement) ? document.activeElement : null;
      var focoSel = foco ? (foco.hasAttribute("data-mas") ? "[data-mas]" : foco.hasAttribute("data-menos") ? "[data-menos]" : null) : null;
      var focoId = foco ? foco.closest(".li-item").getAttribute("data-id") : null;
      ol.textContent = "";
      lista.orden.forEach(function (id) { ol.appendChild(filaLista(id)); });
      if (focoSel && lista.items[focoId]) { var f = uno('.li-item[data-id="' + focoId + '"] ' + focoSel, ol); if (f) f.focus(); }
    }
    todos(".li-item", ol).forEach(function (li) {
      var id = li.getAttribute("data-id"), it = lista.items[id];
      uno(".li-n small", li).textContent = unidad(id, it.c);
      odo(uno(".odo", li), it.c);
      var inp = uno("input", li);
      if (inp !== document.activeElement) inp.value = it.n;
    });
    hoja.classList.toggle("con-items", lista.orden.length > 0);
    var nota = uno(".lista-nota", hoja);
    if (nota && nota !== document.activeElement) nota.value = lista.nota;
    var env = uno(".lista-enviar", hoja);
    if (env) env.href = enlaceWa(mensaje());
  }

  function pintar() {
    todos(".control").forEach(function (ctl) {
      var id = ctl.getAttribute("data-id"), c = cantidad(id);
      var paso = uno(".paso", ctl), an = uno(".anotar", ctl);
      if (!paso || !an) return;
      paso.hidden = c === 0;
      an.hidden = c > 0;
      var o = uno(".odo", paso);
      if (o) odo(o, c);
      var out = uno("output", paso);
      if (out) out.textContent = c ? unidad(id, c) : "0";
      var f = ctl.closest(".ficha");
      if (f) f.classList.toggle("anotada", c > 0);
    });
    todos(".odo-cuenta, .odo-total").forEach(function (o) { odo(o, lista.orden.length); });
    todos("[data-nota-item]").forEach(function (inp) {
      if (inp.closest(".li-item")) return;
      var it = lista.items[inp.getAttribute("data-nota-item")];
      if (inp !== document.activeElement) inp.value = it ? it.n : "";
    });
    pintarLista();
  }

  /* ---------- diálogos ---------- */
  function abrir(d) {
    if (!d) return;
    if (d.open) return;
    if (typeof d.showModal === "function") d.showModal(); else d.setAttribute("open", "");
  }
  function cerrar(d) {
    if (!d) return;
    if (typeof d.close === "function") d.close(); else d.removeAttribute("open");
  }
  function alFondo(d) {
    d.addEventListener("click", function (e) {
      if (e.target !== d) return;
      var r = d.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) cerrar(d);
    });
  }

  function copiar(t) {
    function listo() { aviso("Número copiado: " + t); }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(t).then(listo, function () { viejo(); });
    } else viejo();
    function viejo() {
      var a = document.createElement("textarea");
      a.value = t; a.setAttribute("readonly", ""); a.style.position = "fixed"; a.style.opacity = "0";
      document.body.appendChild(a); a.select();
      try { document.execCommand("copy"); listo(); } catch (e) { aviso(t); }
      document.body.removeChild(a);
    }
  }

  /* ---------- clics ---------- */
  function clics() {
    document.addEventListener("click", function (e) {
      var b = e.target.closest("button, a");
      if (!b) return;
      var id;
      if ((id = b.getAttribute("data-anotar"))) {
        poner(id, 1); tocar(); aviso("Anotado: " + P[id][0]);
        var m = uno('.control[data-id="' + id + '"] [data-mas]', b.closest(".control"));
        if (m && document.activeElement === b) m.focus();
      } else if ((id = b.getAttribute("data-mas"))) {
        poner(id, cantidad(id) + 1);
      } else if ((id = b.getAttribute("data-menos"))) {
        var c = cantidad(id) - 1;
        if (c <= 0) quitar(id); else poner(id, c);
      } else if ((id = b.getAttribute("data-quitar"))) {
        quitar(id);
      } else if (b.hasAttribute("data-deshacer")) {
        if (borrado) {
          lista.items[borrado.id] = borrado.it;
          lista.orden.splice(Math.min(borrado.pos, lista.orden.length), 0, borrado.id);
          borrado = null; guardar(); pintar();
          uno(".deshacer").hidden = true;
        }
      } else if (b.hasAttribute("data-anotar-varios")) {
        var ids = b.getAttribute("data-anotar-varios").split(",");
        ids.forEach(function (x) { if (!cantidad(x)) poner(x, 1); });
        tocar(); aviso(ids.length + " productos en su lista");
      } else if (b.hasAttribute("data-abrir-lista")) {
        pintar(); abrir(uno("#lista"));
      } else if (b.hasAttribute("data-abrir-menu")) {
        abrir(uno("#menu"));
      } else if (b.hasAttribute("data-cerrar")) {
        cerrar(b.closest("dialog"));
      } else if (b.hasAttribute("data-copiar")) {
        copiar(b.getAttribute("data-copiar"));
      } else if (b.classList.contains("lista-enviar")) {
        if (!lista.orden.length) { e.preventDefault(); return; }
        b.href = enlaceWa(mensaje());
      }
    });
  }

  function quitar(id) {
    if (!lista.items[id]) return;
    borrado = { id: id, it: lista.items[id], pos: lista.orden.indexOf(id) };
    poner(id, 0);
    var d = uno(".deshacer");
    if (d && uno("#lista").open) {
      d.hidden = false;
      uno("span", d).textContent = "Quitó " + P[id][0] + ".";
    } else aviso("Quitó " + P[id][0] + " de su lista");
  }

  function notas() {
    document.addEventListener("input", function (e) {
      var t = e.target;
      var id = t.getAttribute && t.getAttribute("data-nota-item");
      if (id) {
        if (!lista.items[id]) {
          if (!t.value.trim()) return;
          poner(id, 1); tocar(); aviso("Anotado con su nota: " + P[id][0]);
        }
        lista.items[id].n = t.value.slice(0, 120);
        guardar();
        pintarLista();
      } else if (t.classList && t.classList.contains("lista-nota")) {
        lista.nota = t.value.slice(0, 300);
        guardar();
        pintarLista();
      }
    });
  }

  /* ---------- el portón y los corrales ---------- */
  function porton() {
    var esc = uno("[data-escena]");
    if (!esc) return;
    var btn = uno("[data-porton]", esc);
    var lista_c = uno(".corrales", esc);
    function cerrarPanel() {
      todos(".corral-panel", esc).forEach(function (p) { p.hidden = true; });
      lista_c.removeAttribute("aria-hidden");
    }
    btn.addEventListener("click", function () {
      document.documentElement.classList.remove("porton-cerrado");
      cerrarPanel();
      var cerrado = esc.classList.toggle("cerrado");
      btn.setAttribute("aria-pressed", cerrado ? "true" : "false");
      todos(".corral", esc).forEach(function (a) { if (cerrado) a.setAttribute("tabindex", "-1"); else a.removeAttribute("tabindex"); });
    });
    esc.addEventListener("click", function (e) {
      var a = e.target.closest("[data-corral]");
      if (a && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
        e.preventDefault();
        var p = uno('[data-panel="' + a.getAttribute("data-corral") + '"]', esc);
        cerrarPanel();
        p.hidden = false;
        lista_c.setAttribute("aria-hidden", "true");
        var x = uno("[data-volver]", p);
        if (x) x.focus({ preventScroll: true });
      } else if (e.target.closest("[data-volver]")) {
        var abierto = e.target.closest(".corral-panel");
        var cid = abierto.getAttribute("data-panel");
        cerrarPanel();
        var vuelta = uno('[data-corral="' + cid + '"]', esc);
        if (vuelta) vuelta.focus({ preventScroll: true });
      }
    });
    esc.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && uno(".corral-panel:not([hidden])", esc)) {
        var p = uno(".corral-panel:not([hidden])", esc);
        var cid = p.getAttribute("data-panel");
        cerrarPanel();
        var v = uno('[data-corral="' + cid + '"]', esc);
        if (v) v.focus({ preventScroll: true });
      }
    });
  }

  /* ---------- catálogo: filtros y buscador ---------- */
  function catalogo() {
    var cont = uno(".fichas-cat");
    if (!cont) return;
    var fichas = todos(".ficha", cont);
    var chips = todos("[data-filtro]");
    var q = uno("#q");
    var cuenta = uno(".cat-cuenta span");
    var vacio = uno(".cat-vacio");
    var params = new URLSearchParams(location.search);
    var cat = params.get("cat") || "todos";
    if (!chips.some(function (c) { return c.getAttribute("data-filtro") === cat; })) cat = "todos";
    q.value = params.get("q") || "";
    fichas.forEach(function (f) { f._busca = normal(f.getAttribute("data-busca")); });
    function aplicar(escribirUrl) {
      var texto = normal(q.value.trim());
      var palabras = texto.split(/\s+/).filter(Boolean);
      var n = 0;
      fichas.forEach(function (f) {
        var ok = (cat === "todos" || f.getAttribute("data-cat") === cat) &&
          palabras.every(function (p) { return f._busca.indexOf(p) >= 0; });
        f.hidden = !ok;
        if (ok) n++;
      });
      chips.forEach(function (c) { c.setAttribute("aria-pressed", c.getAttribute("data-filtro") === cat ? "true" : "false"); });
      cuenta.textContent = n;
      vacio.hidden = n > 0;
      var w = uno(".cat-vacio-wa");
      if (w) w.href = enlaceWa("Hola, Agropecuaria Mi Granja. Quisiera saber si tienen: " + (q.value.trim() || "un producto que no vi en la página"));
      if (escribirUrl && history.replaceState) {
        var u = new URLSearchParams();
        if (cat !== "todos") u.set("cat", cat);
        if (q.value.trim()) u.set("q", q.value.trim());
        var s = u.toString();
        history.replaceState(null, "", location.pathname + (s ? "?" + s : ""));
      }
    }
    chips.forEach(function (c) {
      c.addEventListener("click", function () { cat = c.getAttribute("data-filtro"); aplicar(true); });
    });
    q.addEventListener("input", function () { aplicar(true); });
    uno(".cat-buscar").addEventListener("submit", function (e) { e.preventDefault(); q.blur(); aplicar(true); });
    aplicar(false);
  }

  /* ---------- contacto: armador del mensaje ---------- */
  function armador() {
    var f = uno(".arm-form");
    if (!f) return;
    var textos = {
      disponibilidad: "Quisiera saber si tienen disponible:",
      orientacion: "Quisiera orientación sobre qué pedir.",
      entrega: "Quisiera saber cómo puedo recibir mi pedido.",
      otra: "Quisiera hacer una consulta."
    };
    function armar() {
      var m = (uno("input[name=motivo]:checked", f) || {}).value || "otra";
      var t = f.elements.texto.value.trim();
      var aves = parseInt(f.elements.aves.value, 10);
      var msj = "Hola, Agropecuaria Mi Granja. " + textos[m] + (t ? " " + t : "") + (aves > 0 ? "\nTengo " + aves + (aves === 1 ? " ave." : " aves.") : "");
      uno(".arm-msj").textContent = msj;
      uno(".arm-enviar").href = enlaceWa(msj);
    }
    f.addEventListener("input", armar);
    f.addEventListener("change", armar);
    armar();
  }

  /* ---------- visor de la galería ---------- */
  function visor() {
    var d = uno("#visor");
    if (!d) return;
    var btns = todos("[data-visor]");
    var img = uno("img", d), n = uno(".visor-c span", d), i = 0;
    function ver(k) {
      i = (k + btns.length) % btns.length;
      img.src = btns[i].getAttribute("data-full").replace(/&amp;/g, "&");
      n.textContent = i + 1;
    }
    btns.forEach(function (b, k) { b.addEventListener("click", function () { ver(k); abrir(d); }); });
    uno(".visor-ant", d).addEventListener("click", function () { ver(i - 1); });
    uno(".visor-sig", d).addEventListener("click", function () { ver(i + 1); });
    d.addEventListener("keydown", function (e) {
      if (e.key === "ArrowLeft") ver(i - 1);
      if (e.key === "ArrowRight") ver(i + 1);
    });
    var x0 = null;
    d.addEventListener("touchstart", function (e) { x0 = e.touches[0].clientX; }, { passive: true });
    d.addEventListener("touchend", function (e) {
      if (x0 === null) return;
      var dx = e.changedTouches[0].clientX - x0;
      if (Math.abs(dx) > 40) ver(i + (dx < 0 ? 1 : -1));
      x0 = null;
    });
  }

  /* ---------- arranque ---------- */
  safe(function () { lista = leer(); if (lista.orden.length) guardar(); pintar(); }, "lista");
  safe(clics, "clics");
  safe(notas, "notas");
  safe(function () { todos("dialog").forEach(alFondo); }, "dialogos");
  safe(porton, "porton");
  safe(catalogo, "catalogo");
  safe(armador, "armador");
  safe(visor, "visor");
  window.addEventListener("pageshow", function (e) { if (e.persisted) safe(function () { lista = leer(); pintar(); }, "volver"); });
  window.addEventListener("storage", function (e) { if (e.key === CLAVE) safe(function () { lista = leer(); pintar(); }, "otra-pestana"); });
})();
