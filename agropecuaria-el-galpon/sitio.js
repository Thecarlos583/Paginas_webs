(function () {
  var P = {"pollitos-engorde": ["Pollitos de engorde", "caja", "cajas"], "pollitas-ponedoras": ["Pollitas ponedoras", "unidad", "unidades"], "incubadora": ["Incubadora de huevos", "unidad", "unidades"], "iniciador": ["Alimento iniciador", "saco", "sacos"], "engorde": ["Alimento de engorde", "saco", "sacos"], "ponedoras": ["Alimento para ponedoras", "saco", "sacos"], "comedero": ["Comedero colgante", "unidad", "unidades"], "bebedero": ["Bebedero para pollitos", "unidad", "unidades"], "viruta": ["Viruta para la cama", "saco", "sacos"], "nidal": ["Nidales para ponedoras", "unidad", "unidades"], "cartones": ["Cartones para huevos", "paquete", "paquetes"]}; /* id: [nombre, unidad, plural] */
  var WA = "584147445040";
  var CLAVE = "galpon-pedido";
  var SALUDO = "Hola, Agropecuaria El Galpón. Quisiera consultar por este pedido:";
  var todos = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var uno = function (s, r) { return (r || document).querySelector(s); };
  function safe(fn, nombre) { try { fn(); } catch (e) { console.warn("[" + nombre + "]", e); } }

  /* ---------- la lista ---------- */
  var lista, memoria = null, borrado = null;

  function leer() {
    var d = null;
    try { d = JSON.parse(localStorage.getItem(CLAVE)); } catch (e) { d = memoria; }
    var limpia = { items: {}, orden: [], nota: "" };
    if (d && d.items) {
      (d.orden || Object.keys(d.items)).forEach(function (id) {
        var it = d.items[id];
        if (P[id] && it && it.c > 0) {
          limpia.items[id] = { c: Math.min(999, Math.floor(it.c)), n: String(it.n || "") };
          limpia.orden.push(id);
        }
      });
      limpia.nota = String(d.nota || "");
    }
    return limpia;
  }

  function guardar() {
    memoria = lista;
    try { localStorage.setItem(CLAVE, JSON.stringify(lista)); } catch (e) {}
  }

  function poner(id, cantidad) {
    if (cantidad > 0) {
      if (!lista.items[id]) { lista.items[id] = { c: 0, n: "" }; lista.orden.push(id); }
      lista.items[id].c = Math.min(999, cantidad);
    } else {
      delete lista.items[id];
      lista.orden = lista.orden.filter(function (x) { return x !== id; });
    }
    guardar();
    pintar();
  }
  function cuanto(id) { return lista.items[id] ? lista.items[id].c : 0; }

  function mensaje() {
    var lineas = lista.orden.map(function (id, i) {
      var it = lista.items[id], p = P[id];
      var t = (i + 1) + ") " + p[0] + ": " + it.c + " " + (it.c === 1 ? p[1] : p[2]);
      if (it.n.trim()) t += "\n    Nota: " + it.n.trim();
      return t;
    });
    var m = SALUDO + "\n\n" + lineas.join("\n");
    if (lista.nota.trim()) m += "\n\nNota del pedido: " + lista.nota.trim();
    return m + "\n\n¿Me confirman disponibilidad, precio y forma de entrega?";
  }
  function enlace(texto) { return "https://wa.me/" + WA + "?text=" + encodeURIComponent(texto); }

  function crear(etiqueta, clase, texto) {
    var el = document.createElement(etiqueta);
    if (clase) el.className = clase;
    if (texto !== undefined) el.textContent = texto;
    return el;
  }

  function fila(id) {
    var p = P[id], it = lista.items[id];
    var li = crear("li"); li.setAttribute("data-fila", id);
    var f = crear("div", "it-fila"), txt = crear("div");
    txt.appendChild(crear("strong", "", p[0]));
    txt.appendChild(crear("small", "", "(ejemplo), por " + p[1]));
    var paso = crear("div", "paso");
    var menos = crear("button", "", "−"); menos.type = "button"; menos.setAttribute("data-menos", id); menos.setAttribute("aria-label", "Quitar uno de " + p[0]);
    var mas = crear("button", "", "+"); mas.type = "button"; mas.setAttribute("data-mas", id); mas.setAttribute("aria-label", "Sumar uno de " + p[0]);
    paso.appendChild(menos); paso.appendChild(crear("output", "", String(it.c))); paso.appendChild(mas);
    f.appendChild(txt); f.appendChild(paso); li.appendChild(f);

    var campo = crear("input"); campo.type = "text"; campo.value = it.n; campo.maxLength = 160;
    campo.setAttribute("data-nota-item", id); campo.setAttribute("aria-label", "Nota para " + p[0]);
    campo.placeholder = "Presentación, tamaño o detalle";
    campo.hidden = !it.n;
    var acc = crear("div", "it-acc");
    var bn = crear("button", "", "Agregar nota"); bn.type = "button"; bn.hidden = !!it.n;
    bn.addEventListener("click", function () { campo.hidden = false; bn.hidden = true; campo.focus(); });
    var bq = crear("button", "", "Quitar"); bq.type = "button"; bq.setAttribute("data-quitar", id); bq.setAttribute("aria-label", "Quitar " + p[0]);
    acc.appendChild(bn); acc.appendChild(bq);
    li.appendChild(campo); li.appendChild(acc);
    return li;
  }

  function pintarNotas() {
    todos("[data-nota-pedido]").forEach(function (caja) {
      var ul = uno("[data-items]", caja);
      var activo = document.activeElement, marca = null;
      if (activo && ul.contains(activo)) {
        ["data-menos", "data-mas"].forEach(function (a) { if (activo.hasAttribute(a)) marca = "[" + a + '="' + activo.getAttribute(a) + '"]'; });
      }
      ul.textContent = "";
      lista.orden.forEach(function (id) { ul.appendChild(fila(id)); });
      if (marca) { var v = uno(marca, ul); if (v) v.focus(); }
      uno("[data-vacia]", caja).hidden = lista.orden.length > 0;
      var nota = uno("[data-nota]", caja);
      if (nota !== document.activeElement) nota.value = lista.nota;
    });
  }

  function pintarEnvio() {
    var hay = lista.orden.length > 0, m = hay ? mensaje() : "";
    todos("[data-enviar]").forEach(function (a) {
      if (hay) {
        a.href = enlace(m); a.target = "_blank"; a.rel = "noopener";
        a.removeAttribute("aria-disabled");
      } else {
        a.removeAttribute("href");
        a.setAttribute("aria-disabled", "true");
      }
    });
    todos("[data-vista-mensaje]").forEach(function (v) {
      if (!v.hasAttribute("data-ejemplo")) v.setAttribute("data-ejemplo", v.textContent);
      v.textContent = hay ? m : v.getAttribute("data-ejemplo");
    });
  }

  function pintar() {
    var n = lista.orden.length;
    todos("[data-cuenta]").forEach(function (b) { b.textContent = n; b.hidden = !n; });
    todos(".control").forEach(function (c) {
      var q = cuanto(c.getAttribute("data-id"));
      var teniaFoco = c.contains(document.activeElement);
      uno(".anotar", c).hidden = q > 0;
      uno(".paso", c).hidden = q === 0;
      uno("output", c).textContent = q;
      if (teniaFoco && document.activeElement.offsetParent === null) uno(q > 0 ? "[data-mas]" : ".anotar", c).focus();
    });
    pintarNotas();
    pintarEnvio();
  }

  function initLista() {
    lista = leer();
    var cajon = uno("#cajon");

    document.addEventListener("click", function (e) {
      var t = e.target.closest ? e.target.closest("button, a") : null;
      if (!t) return;
      var id;
      if ((id = t.getAttribute("data-anotar"))) { poner(id, cuanto(id) + 1); var c = t.closest(".control"); if (c) uno("[data-mas]", c).focus(); }
      else if ((id = t.getAttribute("data-mas"))) poner(id, cuanto(id) + 1);
      else if ((id = t.getAttribute("data-menos"))) { if (cuanto(id) === 1 && t.closest("[data-nota-pedido]")) quitar(id); else poner(id, cuanto(id) - 1); }
      else if ((id = t.getAttribute("data-quitar"))) quitar(id);
      else if (t.hasAttribute("data-abrir-lista") && cajon) { if (cajon.showModal) cajon.showModal(); else cajon.setAttribute("open", ""); }
      else if (t.hasAttribute("data-cerrar") && cajon) cajon.close();
    });
    if (cajon) cajon.addEventListener("click", function (e) { if (e.target === cajon) cajon.close(); });

    function quitar(id) {
      borrado = { id: id, it: lista.items[id], i: lista.orden.indexOf(id) };
      poner(id, 0);
      todos("[data-deshacer]").forEach(function (d) { uno("span", d).textContent = "Se quitó " + P[id][0] + "."; d.hidden = false; });
    }
    todos("[data-deshacer] button").forEach(function (b) {
      b.addEventListener("click", function () {
        if (borrado && !lista.items[borrado.id]) {
          lista.items[borrado.id] = borrado.it;
          lista.orden.splice(borrado.i, 0, borrado.id);
          guardar(); pintar();
        }
        todos("[data-deshacer]").forEach(function (d) { d.hidden = true; });
      });
    });

    document.addEventListener("input", function (e) {
      var t = e.target;
      if (t.hasAttribute("data-nota")) {
        lista.nota = t.value;
        todos("[data-nota]").forEach(function (o) { if (o !== t) o.value = t.value; });
      } else if (t.hasAttribute("data-nota-item")) {
        var id = t.getAttribute("data-nota-item");
        if (lista.items[id]) lista.items[id].n = t.value;
      } else return;
      guardar(); pintarEnvio();
    });

    var releer = function () { lista = leer(); pintar(); };
    window.addEventListener("pageshow", releer);
    window.addEventListener("storage", function (e) { if (e.key === CLAVE) releer(); });
    pintar();
  }

  /* ---------- portada ---------- */
  function initPorton() {
    if (!uno(".galpon")) return;
    document.documentElement.classList.add("con-js");
    var corrales = todos("[data-corral]");
    function abrir(c) {
      corrales.forEach(function (a) { a.setAttribute("aria-current", a.getAttribute("data-corral") === c ? "true" : "false"); });
      todos("[data-estante]").forEach(function (e) { e.classList.toggle("activo", e.getAttribute("data-estante") === c); });
    }
    corrales.forEach(function (a) {
      a.addEventListener("click", function (e) {
        if (e.ctrlKey || e.metaKey || e.shiftKey) return;
        e.preventDefault();
        abrir(a.getAttribute("data-corral"));
      });
    });
    abrir(corrales[0].getAttribute("data-corral"));
    setTimeout(function () { try { sessionStorage.setItem("galpon-abierto", "1"); } catch (e) {} }, 2200);
  }

  function initEtapas() {
    var botones = todos("[data-etapa]");
    if (!botones.length) return;
    function ver(k) {
      botones.forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-etapa") === k ? "true" : "false"); });
      todos("[data-nota-etapa]").forEach(function (f) { f.classList.toggle("activo", f.getAttribute("data-nota-etapa") === k); });
    }
    botones.forEach(function (b) { b.addEventListener("click", function () { ver(b.getAttribute("data-etapa")); }); });
    todos("[data-nota-etapa]").forEach(function (f) {
      f.addEventListener("submit", function (e) {
        e.preventDefault();
        var marcados = todos("input:checked", f), aviso = uno(".talon-aviso", f);
        marcados.forEach(function (i) { if (!cuanto(i.value)) poner(i.value, 1); });
        aviso.textContent = "";
        if (!marcados.length) { aviso.textContent = "Marque al menos un producto."; return; }
        aviso.appendChild(document.createTextNode(marcados.length === 1 ? "Quedó en su lista. " : "Quedaron en su lista. "));
        var v = crear("button", "", "Ver mi lista"); v.type = "button"; v.setAttribute("data-abrir-lista", "");
        aviso.appendChild(v);
      });
    });
    ver(botones[0].getAttribute("data-etapa"));
  }

  /* ---------- productos ---------- */
  function initCatalogo() {
    var tarjetas = todos(".saco");
    if (!tarjetas.length) return;
    var campo = uno("#q"), botones = todos("[data-filtro]"), cat = "todo";
    function plano(s) { return s.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, ""); }
    function aplicar() {
      var q = plano(campo.value.trim()), n = 0;
      tarjetas.forEach(function (t) {
        var texto = plano(t.textContent + " " + t.getAttribute("data-cat"));
        var ok = (cat === "todo" || t.getAttribute("data-cat") === cat) && (!q || q.split(/\s+/).every(function (w) { return texto.indexOf(w) > -1; }));
        t.hidden = !ok;
        if (ok) n++;
      });
      botones.forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-filtro") === cat ? "true" : "false"); });
      uno("[data-hallados]").textContent = n === 1 ? "1 producto" : n + " productos";
      uno("[data-nada]").hidden = n > 0;
      if (!n) uno("[data-preguntar]").href = enlace("Hola, Agropecuaria El Galpón. ¿Tienen esto?: " + campo.value.trim());
      var u = new URLSearchParams();
      if (cat !== "todo") u.set("c", cat);
      if (campo.value.trim()) u.set("q", campo.value.trim());
      try { history.replaceState(null, "", location.pathname + (u.toString() ? "?" + u : "")); } catch (e) {}
    }
    var u = new URLSearchParams(location.search);
    campo.value = (u.get("q") || "").slice(0, 60);
    if (botones.some(function (b) { return b.getAttribute("data-filtro") === u.get("c"); })) cat = u.get("c");
    botones.forEach(function (b) { b.addEventListener("click", function () { cat = b.getAttribute("data-filtro"); aplicar(); }); });
    campo.addEventListener("input", aplicar);
    uno("[data-buscar]").addEventListener("submit", function (e) { e.preventDefault(); campo.blur(); });
    uno("[data-limpiar]").addEventListener("click", function () { campo.value = ""; cat = "todo"; aplicar(); });
    aplicar();
  }

  /* ---------- contacto ---------- */
  function initContacto() {
    var f = uno("[data-armador]");
    if (!f) return;
    var detalle = uno("#detalle"), aves = uno("#aves"), vista = uno("[data-vista]"), a = uno("[data-enviar-consulta]");
    function armar() {
      var m = uno('input[name="motivo"]:checked', f).value + detalle.value.trim();
      if (aves.value.trim()) m = m.trim() + "\nAves que tengo: " + aves.value.trim();
      vista.textContent = m;
      a.href = enlace(m);
    }
    f.addEventListener("input", armar);
    f.addEventListener("change", armar);
    f.addEventListener("submit", function (e) { e.preventDefault(); a.click(); });
    armar();
  }

  function initExtras() {
    todos("[data-copiar]").forEach(function (b) {
      b.addEventListener("click", function () {
        var s = uno("span", b), antes = "Copiar el número";
        var fin = function (t) { s.textContent = t; setTimeout(function () { s.textContent = antes; }, 2200); };
        if (!navigator.clipboard) return fin("Cópielo de arriba");
        navigator.clipboard.writeText(b.getAttribute("data-copiar")).then(function () { fin("Número copiado"); }, function () { fin("Cópielo de arriba"); });
      });
    });
    todos("[data-pausa]").forEach(function (b) {
      b.addEventListener("click", function () {
        var quieta = b.closest(".cinta-s").classList.toggle("quieta");
        b.setAttribute("aria-pressed", quieta ? "true" : "false");
        b.textContent = quieta ? "Mover las fotos" : "Pausar las fotos";
      });
    });
    document.addEventListener("visibilitychange", function () { document.body.classList.toggle("pausado", document.hidden); });
  }

  safe(initPorton, "porton");
  safe(initEtapas, "etapas");
  safe(initLista, "lista");
  safe(initCatalogo, "catalogo");
  safe(initContacto, "contacto");
  safe(initExtras, "extras");
})();
