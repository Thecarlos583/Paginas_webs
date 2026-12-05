(function () {
  var TEL = "584244328477";
  var calma = matchMedia("(prefers-reduced-motion: reduce)").matches;
  function safe(f, n) { try { f(); } catch (e) { console.warn(n, e); } }
  function $(s) { return document.querySelector(s); }
  function $$(s) { return [].slice.call(document.querySelectorAll(s)); }
  function wa(t) { return "https://wa.me/" + TEL + "?text=" + encodeURIComponent(t); }

  safe(function menu() {
    var h = $("#hoja"), a = $("#abrir");
    function pon(v) { h.hidden = !v; a.setAttribute("aria-expanded", v); (v ? $("#cerrar") : a).focus(); }
    a.onclick = function () { pon(true); };
    $("#cerrar").onclick = function () { pon(false); };
    addEventListener("keydown", function (e) { if (e.key === "Escape" && !h.hidden) pon(false); });
  }, "menu");

  safe(function telon() {
    var t = $("#telon");
    addEventListener("pageshow", function () { t.className = ""; });
    if (calma) return;
    document.addEventListener("click", function (e) {
      var a = e.target.closest("a[href]");
      if (!a || e.ctrlKey || e.metaKey || e.shiftKey || a.target || !/^[a-z]+\.html$/.test(a.getAttribute("href"))) return;
      e.preventDefault(); t.className = "sube";
      setTimeout(function () { location.href = a.href; }, 300);
    });
  }, "telon");

  safe(function mueble() {
    var f = $("#form-mueble"); if (!f) return;
    var svg = $("#axo"), abierto = false;
    /* acabado: frente, tapa, costado, nombre */
    var MAT = { nogal: ["#7A4E30", "#9A6840", "#53341F", "nogal"], roble: ["#BE9260", "#DAB47E", "#8F6B43", "roble claro"], negro: ["#302D26", "#48443A", "#1B1A16", "negro mate"], blanco: ["#DCD5C6", "#F4F0E8", "#B0A895", "blanco cálido"] };
    var TIPO = { tv: ["Mueble de TV", 55, 45], biblio: ["Biblioteca", 200, 34], closet: ["Clóset", 230, 60] };
    var BASE = { patas: "con patas", zocalo: "con zócalo", aire: "flotante" };

    function dibuja() {
      var tipo = f.elements.tipo.value, an = +f.elements.ancho.value, n = +f.elements.mod.value, m = MAT[f.elements.acab.value], base = f.elements.base.value;
      var H = TIPO[tipo][1], D = TIPO[tipo][2], z0 = base === "patas" ? 18 : base === "aire" ? 34 : 9;
      /* axonometría: x a lo ancho, y hacia el frente, z hacia arriba */
      function pr(x, y, z) { return [x * 0.94 - y * 0.6, x * 0.24 + y * 0.42 - z]; }
      var esq = [], xs = [-6, an + 6], ys = [0, D + 40], zs = [0, z0 + H];
      xs.forEach(function (x) { ys.forEach(function (y) { zs.forEach(function (z) { esq.push(pr(x, y, z)); }); }); });
      var minx = Math.min.apply(0, esq.map(function (p) { return p[0]; })), maxx = Math.max.apply(0, esq.map(function (p) { return p[0]; }));
      var miny = Math.min.apply(0, esq.map(function (p) { return p[1]; })), maxy = Math.max.apply(0, esq.map(function (p) { return p[1]; }));
      var k = Math.min(590 / (maxx - minx), 390 / (maxy - miny));
      var ox = 320 - (minx + maxx) / 2 * k, oy = 220 - (miny + maxy) / 2 * k;
      function P(x, y, z) { var p = pr(x, y, z); return (ox + p[0] * k).toFixed(1) + "," + (oy + p[1] * k).toFixed(1); }
      function pol(pts, fill, extra) {
        return '<polygon points="' + pts.map(function (p) { return P(p[0], p[1], p[2]); }).join(" ") + '" fill="' + fill + '" stroke="#0C0B09" stroke-width="1" stroke-linejoin="round" ' + (extra || "") + "/>";
      }
      function frente(a, b, y, z1, z2, fill) { return pol([[a, y, z1], [b, y, z1], [b, y, z2], [a, y, z2]], fill); }
      function caja(x, y, z, w, d, h) {
        return pol([[x, y, z + h], [x + w, y, z + h], [x + w, y + d, z + h], [x, y + d, z + h]], m[1])
          + pol([[x + w, y, z], [x + w, y + d, z], [x + w, y + d, z + h], [x + w, y, z + h]], m[2])
          + frente(x, x + w, y + d, z, z + h, m[0]);
      }
      var o = pol([[-6, 6, 0], [an + 16, 6, 0], [an + 16, D + 24, 0], [-6, D + 24, 0]], "#000", 'opacity=".45"');
      if (base === "patas") [[4, 4], [an - 10, 4], [4, D - 10], [an - 10, D - 10]].forEach(function (p) { o += caja(p[0], p[1], 0, 5, 5, z0); });
      if (base === "zocalo") o += caja(5, 2, 0, an - 10, D - 8, z0);
      o += caja(0, 0, z0, an, D, H);
      var w = (an - 4) / n, hojas = "";
      for (var i = 0; i < n; i++) {
        var a = 2 + i * w + 1.5, b = 2 + (i + 1) * w - 1.5, z1 = z0 + 3, z2 = z0 + H - 3;
        var libre = tipo === "biblio" ? i % 2 === 0 : tipo === "tv" && n > 2 && i > 0 && i < n - 1;
        if (libre || abierto) {
          o += frente(a, b, D, z1, z2, "#17130D");
          var reps = tipo === "biblio" ? 5 : tipo === "closet" ? 3 : 2;
          for (var r = 1; r < reps; r++) { var z = z1 + (z2 - z1) * r / reps; o += frente(a, b, D, z - 1.5, z + 1.5, m[1]); }
          if (tipo === "biblio") for (var q = 0; q < 3; q++) o += frente(a + 3 + q * 5, a + 7 + q * 5, D, z1, z1 + 22 + (q * 7 + i * 3) % 12, ["#E5A021", "#B4AEA2", "#F4F0E8"][(q + i) % 3]);
        }
        if (libre) continue;
        if (abierto) {
          var ancho = b - a;
          hojas += pol([[a, D, z1], [a - ancho * 0.12, D + Math.min(ancho * 0.7, 40), z1], [a - ancho * 0.12, D + Math.min(ancho * 0.7, 40), z2], [a, D, z2]], m[2]);
        } else {
          o += frente(a, b, D, z1, z2, m[0]);
          for (var v = 1; v < 4; v++) o += '<path d="M' + P(a + (b - a) * v / 4, D, z1 + 4) + "L" + P(a + (b - a) * v / 4, D, z2 - 4) + '" stroke="' + m[2] + '" opacity=".5"/>';
          var tx = i % 2 ? a + 5 : b - 5, zm = (z1 + z2) / 2, lt = Math.min(24, H * 0.3);
          o += frente(tx - 1, tx + 1, D, zm - lt / 2, zm + lt / 2, "#E5A021");
        }
      }
      o += hojas;
      var A = P(0, D + 34, 0), B = P(an, D + 34, 0), pa = A.split(",").map(Number), pb = B.split(",").map(Number);
      var med = (an / 100).toFixed(2).replace(".", ",") + " m";
      o += '<path d="M' + A + "L" + B + '" stroke="#E5A021" stroke-width="1.5"/><circle cx="' + pa[0] + '" cy="' + pa[1] + '" r="3.5" fill="#E5A021"/><circle cx="' + pb[0] + '" cy="' + pb[1] + '" r="3.5" fill="#E5A021"/>'
        + '<text x="' + ((pa[0] + pb[0]) / 2 - 14) + '" y="' + ((pa[1] + pb[1]) / 2 + 24) + '" fill="#F4F0E8" font-size="19" text-anchor="middle" font-family="Cabinet Grotesk,sans-serif">' + med + "</text>";
      svg.innerHTML = o;
      $("#o-ancho").textContent = med; $("#o-mod").textContent = n;
      var frase = TIPO[tipo][0] + " de " + med + ", " + n + " módulos, " + m[3] + ", " + BASE[base];
      $("#lectura").textContent = frase;
      $("#enviar").href = wa("Hola, armé esta idea de mueble en su página: " + frase + ". Quiero conversarla en una cita.");
    }
    f.addEventListener("input", dibuja);
    f.addEventListener("change", dibuja);
    f.addEventListener("submit", function (e) { e.preventDefault(); });
    $("#puertas").onclick = function () { abierto = !abierto; this.setAttribute("aria-pressed", abierto); this.textContent = abierto ? "Cerrar puertas" : "Abrir puertas"; dibuja(); };
    dibuja();
  }, "mueble");

  safe(function galeria() {
    var v = $("#visor"); if (!v) return;
    var items = $$(".item"), actual = 0;
    function visibles() { return items.filter(function (i) { return !i.hidden; }); }
    function filtra(c) {
      items.forEach(function (i) { i.hidden = !!c && i.dataset.c.indexOf(c) < 0; });
      $$("[data-f]").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.f === c); });
      try { history.replaceState(null, "", c ? "?area=" + c : location.pathname); } catch (e) {}
    }
    $$("[data-f]").forEach(function (b) { b.onclick = function () { filtra(b.dataset.f); }; });
    var q = new URLSearchParams(location.search).get("area"); if (/^(arq|int|mue)$/.test(q)) filtra(q);
    function ver(n) {
      var l = visibles(); actual = (n + l.length) % l.length;
      var im = l[actual].querySelector("img"), g = v.querySelector("img");
      g.src = (im.currentSrc || im.src); g.alt = im.alt;
      v.querySelector("p").textContent = "Imagen referencial · " + (actual + 1) + " de " + l.length;
    }
    items.forEach(function (i) { i.querySelector("button").onclick = function () { ver(visibles().indexOf(i)); v.showModal(); }; });
    $$("#visor [data-d]").forEach(function (b) { b.onclick = function () { var d = +b.dataset.d; if (d) ver(actual + d); else v.close(); }; });
    v.addEventListener("keydown", function (e) { if (e.key === "ArrowRight") ver(actual + 1); if (e.key === "ArrowLeft") ver(actual - 1); });
  }, "galeria");

  safe(function cita() {
    var f = $("#form-cita"); if (!f) return;
    var q = new URLSearchParams(location.search), el = f.elements;
    $$('[name="espacio"]').forEach(function (r) { if (r.value === q.get("espacio")) r.checked = true; });
    var hoy = new Date(); hoy.setMinutes(hoy.getMinutes() - hoy.getTimezoneOffset());
    el.fecha.min = hoy.toISOString().slice(0, 10);
    if (q.get("fecha")) el.fecha.value = q.get("fecha");
    function arma() {
      var serv = $$('[name="serv"]:checked').map(function (c) { return c.value.toLowerCase(); });
      var l = ["Quiero pedir una cita.", "Espacio: " + el.espacio.value];
      if (serv.length) l.push("Necesito: " + serv.join(", "));
      if (el.fecha.value) l.push("Fecha deseada: " + el.fecha.value.split("-").reverse().join("/"));
      if (el.nombre.value.trim()) l.push("Nombre: " + el.nombre.value.trim());
      if (el.nota.value.trim()) l.push(el.nota.value.trim());
      $("#resumen").textContent = l.join("\n");
      $("#enviar-cita").href = wa("Hola. " + l.join("\n"));
    }
    f.addEventListener("input", arma); f.addEventListener("change", arma);
    f.addEventListener("submit", function (e) { e.preventDefault(); });
    arma();
  }, "cita");
})();
