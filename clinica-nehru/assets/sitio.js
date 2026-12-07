(function () {
  "use strict";
  var CLINICA = "Clínica Veterinaria Nehru";
  var LLAVE = "nehru-fichas";
  var numero = "";
  function safe(fn, nombre) { try { fn(); } catch (e) { console.warn("[" + nombre + "]", e); } }
  function $(s, c) { return (c || document).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || document).querySelectorAll(s)); }
  function calmado() { return window.matchMedia("(prefers-reduced-motion: reduce)").matches; }

  /* ---------- WhatsApp y datos de la clínica ---------- */
  function urlWa(msg) { return "https://wa.me/" + numero + "?text=" + encodeURIComponent(msg); }

  function enviar(msg) {
    if (numero) { window.open(urlWa(msg), "_blank", "noopener"); return; }
    var d = $("#falta");
    $("#falta-msg").textContent = msg;
    if (d.showModal) d.showModal(); else window.alert("Falta el WhatsApp de la clínica.\n\n" + msg);
  }

  function initWa() {
    var ya = $('a[data-wa][href*="wa.me/"]');
    if (ya) numero = ya.href.split("wa.me/")[1].split("?")[0];
    document.addEventListener("click", function (ev) {
      var a = ev.target.closest && ev.target.closest("a[data-wa]");
      if (!a) return;
      ev.preventDefault();
      enviar(a.getAttribute("data-wa"));
    });
    var d = $("#falta");
    $("#cerrar").addEventListener("click", function () { d.close(); });
    $("#copiar").addEventListener("click", function () {
      var rotulo = $("span", this), texto = $("#falta-msg").textContent;
      if (!navigator.clipboard) { rotulo.textContent = "Mantenga presionado el mensaje"; return; }
      navigator.clipboard.writeText(texto).then(function () { rotulo.textContent = "Mensaje copiado"; },
        function () { rotulo.textContent = "Mantenga presionado el mensaje"; });
    });
  }

  function lleno(v) { v = String(v || "").trim(); return v.toUpperCase() === "POR LLENAR" ? "" : v; }

  function initConfig() {
    if (location.protocol === "file:" || !window.fetch) return;
    fetch("datos/config.json", { cache: "no-cache" }).then(function (r) { return r.json(); }).then(function (c) {
      var wa = lleno(c.whatsapp).replace(/\D/g, "");
      if (/^58\d{10}$/.test(wa)) {
        numero = wa;
        $$("a[data-wa]").forEach(function (a) { a.href = urlWa(a.getAttribute("data-wa")); a.target = "_blank"; a.rel = "noopener"; });
      }
      var dire = [lleno(c.direccion), lleno(c.ciudad)].filter(Boolean).join(", ");
      if (dire) $$('[data-c="direccion"]').forEach(function (el) { el.textContent = dire; });
      var hueco = $("[data-mapa]");
      if (hueco && lleno(c.direccion)) {
        var q = encodeURIComponent(CLINICA + ", " + dire);
        var m = document.createElement("iframe");
        m.className = "mapa"; m.title = "Mapa de la clínica"; m.loading = "lazy";
        m.src = "https://maps.google.com/maps?q=" + q + "&output=embed";
        hueco.replaceWith(m);
        var rutas = $("[data-rutas]");
        [["Abrir en Google Maps", "https://www.google.com/maps/search/?api=1&query=" + q, "btn btn-tinta"],
         ["Abrir en Waze", "https://waze.com/ul?q=" + q + "&navigate=yes", "btn btn-linea"]].forEach(function (x) {
          var a = document.createElement("a"); a.className = x[2]; a.href = x[1]; a.target = "_blank"; a.rel = "noopener"; a.textContent = x[0];
          a.style.paddingRight = "22px"; rutas.appendChild(a);
        });
      }
      var ig = lleno(c.instagram).replace(/^@/, "");
      if (ig) $$('[data-c="instagram"]').forEach(function (el) {
        var a = document.createElement("a"); a.href = "https://instagram.com/" + encodeURIComponent(ig); a.target = "_blank"; a.rel = "noopener"; a.textContent = "Instagram @" + ig;
        el.replaceWith(a);
      });
    }).catch(function () {});
  }

  /* ---------- Dial de 24 horas ---------- */
  var BANDAS = {
    madrugada: "Es de madrugada y la clínica está abierta. Si es una urgencia, escriba de una vez.",
    manana: "En la mañana está abierta. Puede pedir su cita.",
    tarde: "En la tarde también. Pida cita o pregunte por un servicio.",
    noche: "De noche sigue abierta. Si algo no puede esperar, toque Urgencia."
  };
  function banda(min) { var h = min / 60; return h < 6 ? "madrugada" : h < 12 ? "manana" : h < 18.5 ? "tarde" : "noche"; }
  function reloj(min) {
    var h = Math.floor(min / 60), m = min % 60, h12 = h % 12 || 12;
    return { t: h12 + ":" + (m < 10 ? "0" : "") + m, ap: h < 12 ? "a. m." : "p. m." };
  }

  function initDial() {
    var dial = $("#dial"); if (!dial) return;
    var portada = $("#portada"), perilla = $("#perilla"), brazo = $("#brazo"), gira = $(".gira", dial);
    var angulo = 0, valor = 720, bandaActual = "", tocado = false;

    function ahora() { var d = new Date(); return d.getHours() * 60 + d.getMinutes(); }

    function pintar(min, suave) {
      valor = ((Math.round(min) % 1440) + 1440) % 1440;
      var meta = (valor - 720) / 4; /* 12 del día arriba */
      var delta = ((meta - angulo) % 360 + 540) % 360 - 180;
      angulo += delta;
      dial.classList.toggle("suave", !!suave && !calmado());
      brazo.style.setProperty("--ang", angulo + "deg");
      gira.style.setProperty("--ang", angulo + "deg");
      var r = reloj(valor);
      $("#hora").textContent = r.t; $("#ampm").textContent = r.ap;
      perilla.setAttribute("aria-valuenow", valor);
      perilla.setAttribute("aria-valuetext", r.t + " " + r.ap + ", abierto");
      var b = banda(valor);
      portada.classList.toggle("de-noche", b === "noche" || b === "madrugada");
      if (b !== bandaActual) {
        bandaActual = b;
        $$(".fondo", portada).forEach(function (f) { f.classList.toggle("on", f.getAttribute("data-banda") === b); });
        if (tocado) $("#frase").textContent = BANDAS[b];
      }
    }

    function deEvento(ev) {
      var r = dial.getBoundingClientRect();
      var x = ev.clientX - r.left - r.width / 2, y = ev.clientY - r.top - r.height / 2;
      var grados = Math.atan2(x, -y) * 180 / Math.PI;
      return { min: Math.round((grados * 4 + 720) / 15) * 15, dist: Math.sqrt(x * x + y * y) / (r.width / 2) };
    }

    function manual(min, suave) {
      var primera = !tocado; tocado = true;
      pintar(min, suave);
      if (primera) $("#frase").textContent = BANDAS[bandaActual];
    }

    var arrastra = false;
    dial.addEventListener("pointerdown", function (ev) {
      var p = deEvento(ev);
      if (p.dist < 0.45 && !perilla.contains(ev.target)) return;
      arrastra = true;
      try { dial.setPointerCapture(ev.pointerId); } catch (e) {}
      if (!perilla.contains(ev.target) && ev.pointerType === "mouse") manual(p.min, true);
    });
    dial.addEventListener("pointermove", function (ev) { if (arrastra) manual(deEvento(ev).min, false); });
    dial.addEventListener("pointerup", function (ev) {
      if (arrastra && !perilla.contains(ev.target)) manual(deEvento(ev).min, false);
      arrastra = false;
    });
    dial.addEventListener("pointercancel", function () { arrastra = false; });
    perilla.addEventListener("keydown", function (ev) {
      var paso = { ArrowRight: 15, ArrowUp: 15, ArrowLeft: -15, ArrowDown: -15, PageUp: 60, PageDown: -60 }[ev.key];
      if (paso) { ev.preventDefault(); manual(valor + paso, false); }
      if (ev.key === "Home") { ev.preventDefault(); manual(0, true); }
      if (ev.key === "End") { ev.preventDefault(); manual(1425, true); }
    });
    $$("[data-ir]").forEach(function (b) {
      b.addEventListener("click", function () {
        var v = b.getAttribute("data-ir");
        manual(v === "ahora" ? ahora() : Number(v), true);
      });
    });

    if (calmado()) { pintar(ahora(), false); return; }
    pintar(0, false);
    setTimeout(function () { if (!tocado) pintar(ahora(), true); }, 450);
    setInterval(function () { if (!tocado && !document.hidden) pintar(ahora(), false); }, 30000);
  }

  /* ---------- Carrusel ---------- */
  function initCarrusel() {
    var c = $("#carrusel"); if (!c) return;
    var bs = $$("[data-car]");
    function estado() {
      bs[0].disabled = c.scrollLeft < 8;
      bs[1].disabled = c.scrollLeft > c.scrollWidth - c.clientWidth - 8;
    }
    bs.forEach(function (b) {
      b.addEventListener("click", function () {
        var paso = $(".tarj", c).offsetWidth + 16;
        c.scrollBy({ left: paso * Number(b.getAttribute("data-car")), behavior: calmado() ? "auto" : "smooth" });
        setTimeout(estado, 450);
      });
    });
    c.addEventListener("scroll", estado, { passive: true });
    estado();
  }

  /* ---------- Fichas guardadas ---------- */
  function leer() {
    try {
      var d = JSON.parse(localStorage.getItem(LLAVE));
      if (d && Array.isArray(d.lista)) return d;
    } catch (e) {}
    return { activa: 0, lista: [] };
  }
  function guardar(d) { try { localStorage.setItem(LLAVE, JSON.stringify(d)); return true; } catch (e) { return false; } }
  function edadTexto(n, u) {
    if (n === "" || n == null) return "";
    if (Number(n) === 1) return "1 " + (u === "meses" ? "mes" : "año");
    return n + " " + (u || "años");
  }

  function llenarCarnet(c, f, pie) {
    $('[data-f="inicial"]', c).textContent = f.nombre ? f.nombre.trim().charAt(0).toUpperCase() : "?";
    $('[data-f="nombre"]', c).textContent = f.nombre || "Sin nombre aún";
    $('[data-f="especie"]', c).textContent = f.especie || "Por elegir";
    $('[data-f="edad"]', c).textContent = f.edadTxt || "Por escribir";
    $('[data-f="motivo"]', c).textContent = f.motivo || "Por escribir";
    $('[data-f="urgente"]', c).hidden = !f.urgente;
    if (pie) $('[data-f="pie"]', c).textContent = pie;
  }

  function initCarnetInicio() {
    var c = $("#carnet-inicio"); if (!c) return;
    var d = leer(), f = d.lista[d.activa] || d.lista[0];
    if (!f) return;
    llenarCarnet(c, { nombre: f.nombre, especie: f.especie, edadTxt: edadTexto(f.edad, f.unidad), motivo: "Se escribe en cada consulta" }, "Su ficha, guardada en este teléfono");
  }

  /* ---------- Frases rápidas ---------- */
  function mensajeUrgencia(v) {
    var l = ["URGENCIA. Hola, " + CLINICA + "."];
    var quien = [v.especie, v.edadTxt].filter(Boolean).join(", ");
    if (v.nombre) l.push("Mascota: " + v.nombre + (quien ? " (" + quien + ")" : ""));
    else if (quien) l.push("Mascota: " + quien);
    l.push(v.motivo ? "Qué pasó: " + v.motivo : "Necesito atención para mi mascota.");
    return l.join("\n");
  }

  function initUrgenciaInicio() {
    var b = $("#burbuja-inicio"); if (!b) return;
    var chips = $$(".noche-banda [data-motivo]");
    function armar() {
      var d = leer(), f = d.lista[d.activa] || d.lista[0] || {};
      var motivo = chips.filter(function (x) { return x.getAttribute("aria-pressed") === "true"; }).map(function (x) { return x.getAttribute("data-motivo"); }).join(", ");
      var msg = mensajeUrgencia({ nombre: f.nombre, especie: f.especie, edadTxt: edadTexto(f.edad, f.unidad), motivo: motivo });
      b.textContent = msg;
      var a = $("#wa-inicio");
      a.setAttribute("data-wa", msg);
      if (numero) a.href = urlWa(msg);
    }
    chips.forEach(function (x) {
      x.addEventListener("click", function () { x.setAttribute("aria-pressed", x.getAttribute("aria-pressed") !== "true"); armar(); });
    });
    armar();
  }

  /* ---------- Formularios con ficha ---------- */
  function initForm(form, tipo) {
    var datos = leer(), actual = datos.lista.length ? Math.min(datos.activa, datos.lista.length - 1) : -1;
    var el = form.elements, caja = $("[data-guardadas]", form), carnet = $("#carnet-cita"), vista = $("[data-vista]", form);
    var borrar = $("[data-borrar]"), nueva = $("[data-nueva]");

    function valores() {
      var esp = $('input[name="especie"]:checked', form), uni = $('input[name="unidad"]:checked', form);
      var edad = el.edad.value.trim(), unidad = uni ? uni.value : "";
      return {
        nombre: el.nombre.value.trim(), especie: esp ? esp.value : "", edad: edad, unidad: unidad,
        edadTxt: tipo === "cita" ? edadTexto(edad, unidad) : edad,
        motivo: el.motivo.value.trim(), urgente: tipo === "urgencia" || el.urgente.checked
      };
    }
    function pintar() {
      var v = valores();
      if (carnet) llenarCarnet(carnet, v, actual >= 0 ? "Guardada solo en este teléfono" : "Se guarda solo en este teléfono");
      if (vista) vista.textContent = mensajeUrgencia(v);
      if (borrar) borrar.hidden = actual < 0;
    }
    function poner(f) {
      el.nombre.value = f.nombre || "";
      $$('input[name="especie"]', form).forEach(function (r) { r.checked = r.value === f.especie; });
      if (tipo === "cita") {
        el.edad.value = f.edad || "";
        $$('input[name="unidad"]', form).forEach(function (r) { r.checked = r.value === (f.unidad || "años"); });
      } else el.edad.value = edadTexto(f.edad, f.unidad);
      pintar();
    }
    function lista() {
      if (!caja) return;
      caja.textContent = "";
      caja.hidden = !datos.lista.length;
      if (!datos.lista.length) return;
      var t = document.createElement("p"); t.textContent = "Sus fichas guardadas"; caja.appendChild(t);
      datos.lista.forEach(function (f, i) {
        var b = document.createElement("button");
        b.type = "button"; b.className = "chip"; b.textContent = f.nombre; b.setAttribute("aria-pressed", i === actual);
        b.addEventListener("click", function () { actual = i; datos.activa = i; guardar(datos); lista(); poner(f); });
        caja.appendChild(b);
      });
    }
    function recordar() {
      if (tipo !== "cita" || !el.recordar.checked) return;
      var v = valores(); if (!v.nombre) return;
      var f = { nombre: v.nombre, especie: v.especie, edad: v.edad, unidad: v.unidad };
      if (actual < 0) {
        var igual = -1;
        datos.lista.forEach(function (x, i) { if (x.nombre.toLowerCase() === f.nombre.toLowerCase()) igual = i; });
        if (igual >= 0) actual = igual; else { if (datos.lista.length >= 6) datos.lista.shift(); actual = datos.lista.length; }
      }
      datos.lista[actual] = f; datos.activa = actual;
      guardar(datos); lista(); pintar();
    }

    $$("[data-motivo]", form).forEach(function (b) {
      b.addEventListener("click", function () {
        var t = b.getAttribute("data-motivo"), partes = el.motivo.value.split(/,\s*/).filter(Boolean), i = partes.indexOf(t);
        if (i >= 0) partes.splice(i, 1); else partes.push(t);
        el.motivo.value = partes.join(", ");
        b.setAttribute("aria-pressed", i < 0);
        pintar();
      });
    });
    form.addEventListener("input", pintar);
    form.addEventListener("change", function (ev) {
      pintar();
      if (/^(nombre|especie|edad|unidad|recordar)$/.test(ev.target.name)) recordar();
    });
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var v = valores(), error = $("[data-error]", form), msg;
      if (tipo === "cita") {
        var falta = !v.nombre ? "Escriba el nombre de su mascota." : !v.especie ? "Elija la especie." : !v.motivo ? "Cuente el motivo de la consulta." : "";
        error.textContent = falta; error.hidden = !falta;
        if (falta) { (!v.nombre ? el.nombre : !v.especie ? $('input[name="especie"]', form) : el.motivo).focus(); return; }
        recordar();
        msg = (v.urgente ? "URGENCIA. " : "") + "Hola, " + CLINICA + ". Quiero " + (v.urgente ? "atención para mi mascota." : "pedir una cita.") +
          "\nMascota: " + v.nombre + "\nEspecie: " + v.especie + (v.edadTxt ? "\nEdad: " + v.edadTxt : "") + "\nMotivo: " + v.motivo +
          "\nUrgente: " + (v.urgente ? "Sí" : "No");
      } else msg = mensajeUrgencia(v);
      enviar(msg);
    });

    if (nueva) nueva.addEventListener("click", function () { actual = -1; form.reset(); lista(); pintar(); el.nombre.focus(); });
    if (borrar) borrar.addEventListener("click", function () {
      if (actual < 0) return;
      datos.lista.splice(actual, 1); datos.activa = 0; actual = datos.lista.length ? 0 : -1;
      guardar(datos); form.reset(); lista();
      if (actual >= 0) poner(datos.lista[actual]); else pintar();
    });

    var q = new URLSearchParams(location.search);
    var especie = q.get("especie"), motivo = (q.get("motivo") || "").slice(0, 80);
    lista();
    if (actual >= 0 && (!especie || datos.lista[actual].especie === especie)) poner(datos.lista[actual]);
    else if (especie) {
      var i = -1; datos.lista.forEach(function (f, k) { if (f.especie === especie) i = k; });
      actual = i; lista();
      if (i >= 0) poner(datos.lista[i]);
      else $$('input[name="especie"]', form).forEach(function (r) { r.checked = r.value === especie; });
    }
    if (motivo) el.motivo.value = motivo;
    pintar();
  }

  function initHoy() {
    var hoy = new Date().getDay();
    $$('[data-dia="' + hoy + '"]').forEach(function (li) { li.classList.add("hoy"); li.setAttribute("aria-current", "date"); });
  }

  safe(initWa, "whatsapp");
  safe(initConfig, "config");
  safe(initDial, "dial");
  safe(initCarrusel, "carrusel");
  safe(initCarnetInicio, "carnet");
  safe(initUrgenciaInicio, "urgencia-inicio");
  safe(function () { var f = $("#form-cita"); if (f) initForm(f, "cita"); }, "cita");
  safe(function () { var f = $("#form-urgencia"); if (f) initForm(f, "urgencia"); }, "urgencia");
  safe(initHoy, "hoy");
})();
