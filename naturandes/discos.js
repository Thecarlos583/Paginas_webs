/* Naturandes · discos.js: catálogo 3D de sabores (mecánica MONO adaptada a las pulpas).
   JS clásico; necesita window.THREE (assets/js/three.min.js, r159). Lo carga sitio.js cuando la portada está a la vista.
   Cada disco lleva impresa la foto de su fruta (data-fotos); el centro es un cubo transparente con su hueco real. */
(function () {
  "use strict";
  if (!window.THREE) return;
  var T = window.THREE;

  function bez(x1, y1, x2, y2) {           // cubic-bezier para la interpolación de 0,46 s
    function a(p1, p2) { return 1 - 3 * p2 + 3 * p1; } function b(p1, p2) { return 3 * p2 - 6 * p1; } function c(p1) { return 3 * p1; }
    function f(t, p1, p2) { return ((a(p1, p2) * t + b(p1, p2)) * t + c(p1)) * t; }
    function d(t, p1, p2) { return 3 * a(p1, p2) * t * t + 2 * b(p1, p2) * t + c(p1); }
    return function (x) {
      if (x <= 0) return 0; if (x >= 1) return 1;
      var t = x; for (var i = 0; i < 8; i++) { var dx = f(t, x1, x2) - x, s = d(t, x1, x2); if (Math.abs(dx) < 1e-5 || !s) break; t -= dx / s; }
      return f(t, y1, y2);
    };
  }
  var CAJON = bez(.32, .72, 0, 1);
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function amort(rate, dt) { return 1 - Math.exp(-rate * dt); }

  /* ---------- texturas procedurales ---------- */
  function lienzo(n) { var c = document.createElement("canvas"); c.width = c.height = n; return c; }
  function normalDesdeAltura(alt, n, fuerza) {
    var c = lienzo(n), x = c.getContext("2d"), img = x.createImageData(n, n);
    function h(i, j) { i = (i + n) % n; j = (j + n) % n; return alt[j * n + i]; }
    for (var j = 0; j < n; j++) for (var i = 0; i < n; i++) {
      var nx = (h(i - 1, j) - h(i + 1, j)) * fuerza, ny = (h(i, j - 1) - h(i, j + 1)) * fuerza, nz = 1;
      var l = Math.sqrt(nx * nx + ny * ny + nz * nz), k = (j * n + i) * 4;
      img.data[k] = (nx / l * .5 + .5) * 255; img.data[k + 1] = (ny / l * .5 + .5) * 255; img.data[k + 2] = (nz / l * .5 + .5) * 255; img.data[k + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    var t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; return t;
  }
  function normalFrente() {               // grano fino y rayones
    var n = 256, alt = new Float32Array(n * n), i;
    for (i = 0; i < alt.length; i++) alt[i] = Math.random() * .25;
    for (var r = 0; r < 18; r++) {
      var x0 = Math.random() * n, y0 = Math.random() * n, ang = Math.random() * Math.PI, largo = 12 + Math.random() * 50;
      for (var s = 0; s < largo; s++) { var px = Math.round(x0 + Math.cos(ang) * s), py = Math.round(y0 + Math.sin(ang) * s); if (px >= 0 && py >= 0 && px < n && py < n) alt[py * n + px] += .35; }
    }
    return normalDesdeAltura(alt, n, .8);
  }
  function normalReverso() {              // surcos radiales sin(radio * 3,2)
    var n = 512, alt = new Float32Array(n * n), c = n / 2;
    for (var j = 0; j < n; j++) for (var i = 0; i < n; i++) { var r = Math.hypot(i - c, j - c); alt[j * n + i] = .5 + .5 * Math.sin(r * 3.2); }
    return normalDesdeAltura(alt, n, .9);
  }
  function mapaCubo() {
    var n = 512, c = lienzo(n), x = c.getContext("2d"), g = x.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2);
    g.addColorStop(0, "#d9dde4"); g.addColorStop(.42, "#f0f2f5"); g.addColorStop(.72, "#cfd4dc"); g.addColorStop(1, "#b8bec8");
    x.fillStyle = g; x.fillRect(0, 0, n, n);
    x.strokeStyle = "rgba(255,255,255,.35)"; x.lineWidth = 1;
    for (var r = 4; r < n / 2; r += 3) { x.beginPath(); x.arc(n / 2, n / 2, r, 0, Math.PI * 2); x.stroke(); }
    var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
  }
  function texturaFoto(img, n) {          // recorte "cover" a un lienzo cuadrado, sin estirar
    var c = lienzo(n), x = c.getContext("2d"), w = img.naturalWidth, h = img.naturalHeight, lado = Math.min(w, h);
    x.drawImage(img, (w - lado) / 2, (h - lado) / 2, lado, lado, 0, 0, n, n);
    var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
  }

  /* ---------- geometrías ---------- */
  function uvPlano(geo, escala) {
    var p = geo.attributes.position, uv = new Float32Array(p.count * 2);
    for (var i = 0; i < p.count; i++) { uv[i * 2] = p.getX(i) / escala * .5 + .5; uv[i * 2 + 1] = p.getY(i) / escala * .5 + .5; }
    geo.setAttribute("uv", new T.BufferAttribute(uv, 2)); return geo;
  }
  function geoCara() { return uvPlano(new T.RingGeometry(.24, .974, 220, 1), 1); }
  function geoCanto() {
    var perfil = [[.974, .005], [.993, .005], [1, .002], [1, -.002], [.993, -.005], [.974, -.005]].map(function (p) { return new T.Vector2(p[0], p[1]); });
    var g = new T.LatheGeometry(perfil, 256); g.rotateX(Math.PI / 2); return g;
  }
  function geoBanda(r0, r1, medio, rr, segs) {
    var sup = [], k, t;
    for (k = 0; k <= 6; k++) { t = k / 6; sup.push([r0 + (r1 - r0) * t, medio * (1 - rr) + medio * rr * (.6 + .4 * Math.cos(3 * Math.PI * t))]); }
    var pts = [new T.Vector2(r0, -sup[0][1])];
    sup.forEach(function (p) { pts.push(new T.Vector2(p[0], p[1])); });            // cara de arriba
    for (k = sup.length - 1; k >= 0; k--) pts.push(new T.Vector2(sup[k][0], -sup[k][1])); // pared de afuera y cara de abajo
    var g = new T.LatheGeometry(pts, segs); g.rotateX(Math.PI / 2); return uvPlano(g, .24);
  }

  /* ---------- entorno: sala neutra con franjas de luz ---------- */
  function entorno(renderer) {
    var es = new T.Scene(), sala = new T.Mesh(new T.BoxGeometry(12, 7, 12), new T.MeshBasicMaterial({ color: 0x9aa0a8, side: T.BackSide }));
    es.add(sala);
    for (var i = 0; i < 8; i++) {
      var brillo = i % 2 ? 1.2 : 4, m = new T.MeshBasicMaterial({ color: new T.Color(brillo, brillo, brillo) });
      var f = new T.Mesh(new T.PlaneGeometry(.7, 5), m), a = i / 8 * Math.PI * 2;
      f.position.set(Math.sin(a) * 5.6, 0, Math.cos(a) * 5.6); f.lookAt(0, 0, 0); es.add(f);
    }
    var arriba = new T.Mesh(new T.PlaneGeometry(6, .8), new T.MeshBasicMaterial({ color: new T.Color(5, 5, 5) }));
    arriba.position.set(0, 3.3, 0); arriba.rotation.x = Math.PI / 2; es.add(arriba);
    var pm = new T.PMREMGenerator(renderer), tex = pm.fromScene(es, .02).texture;
    pm.dispose(); es.traverse(function (o) { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
    return tex;
  }

  function cargarImagen(url) {
    return new Promise(function (ok) {
      var im = new Image(); im.crossOrigin = "anonymous"; im.decoding = "async";
      im.onload = function () { (im.decode ? im.decode() : Promise.resolve()).then(function () { ok(im); }, function () { ok(im); }); };
      im.onerror = function () { ok(null); };
      im.src = url;
    });
  }

  function montar(caja, op) {
    op = op || {};
    var fotos = JSON.parse(caja.getAttribute("data-fotos") || "[]"), N = fotos.length;
    var movilQ = matchMedia("(max-width: 991px)");
    var reducido = !!op.reducido;
    var canvas = document.createElement("canvas"), garabato = document.createElement("canvas");
    canvas.className = "discos-3d"; garabato.className = "discos-garabato"; garabato.setAttribute("aria-hidden", "true");
    canvas.setAttribute("aria-hidden", "true");
    var renderer;
    try { renderer = new T.WebGLRenderer({ canvas: canvas, antialias: true, alpha: true, powerPreference: "high-performance" }); }
    catch (e) { return null; }
    renderer.setClearColor(0x000000, 0);
    renderer.outputColorSpace = T.SRGBColorSpace;
    renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = .86;
    var escena = new T.Scene(), camara = new T.PerspectiveCamera(40, 1, .1, 60);
    camara.position.set(0, 0, 4.4);
    escena.environment = entorno(renderer);
    var luzClave = new T.DirectionalLight(0xffe9cf, .75); luzClave.position.set(3.5, -8, 4);
    var luzRelleno = new T.DirectionalLight(0xffffff, .3); luzRelleno.position.set(-4, 2, 5);
    var luzBorde = new T.DirectionalLight(0x499ff5, .75); luzBorde.position.set(-3, 4, -5);
    var luzArriba = new T.DirectionalLight(0xffffff, 1.9); luzArriba.position.set(0, 7, 1.5);
    escena.add(luzClave, luzRelleno, luzBorde, luzArriba);

    var padre = new T.Group(); padre.rotation.set(-Math.PI / 6, -Math.PI / 6, 0, "XYZ"); escena.add(padre);

    // geometrías y materiales compartidos
    var gCara = geoCara(), gCanto = geoCanto();
    var gClaro = geoBanda(.214, .24, .0102 / 2, .22, 160), gMatriz = geoBanda(.174, .214, .0102 * .88 / 2, .12, 128), gEscarcha = geoBanda(.14, .174, .0102 * .96 / 2, .4, 128);
    var nFrente = normalFrente(), nReverso = normalReverso(), tCubo = mapaCubo();
    var mReverso = new T.MeshPhysicalMaterial({ color: 0x1a1e2a, roughness: .23, metalness: 1, clearcoat: .34, iridescence: 1, iridescenceIOR: 1.86, iridescenceThicknessRange: [900, 900], normalMap: nReverso, normalScale: new T.Vector2(.5, .5) });
    var mCanto = new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: .04, metalness: .55 });
    var mClaro = new T.MeshPhysicalMaterial({ color: 0xffffff, map: tCubo, roughness: .38, transmission: .68, thickness: .6, ior: 2, transparent: true, side: T.DoubleSide });
    var mMatriz = new T.MeshPhysicalMaterial({ color: 0xdfe3e8, map: tCubo, roughness: .28, metalness: .82 });
    var mEscarcha = new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: .547, transmission: .23, ior: 1.5, transparent: true, side: T.DoubleSide });
    var gReverso = gCara.clone(); gReverso.rotateY(Math.PI);

    var discos = [], caras = [], mats = [], texs = [];
    for (var i = 0; i < N; i++) {
      var base = new T.Group(), giro = new T.Group();
      var mCara = new T.MeshPhysicalMaterial({ color: 0xffffff, roughness: .42, metalness: .48, clearcoat: .8, normalMap: nFrente, normalScale: new T.Vector2(.3, .3) });
      var cara = new T.Mesh(gCara, mCara); cara.position.z = .005; cara.userData.i = i;
      var rev = new T.Mesh(gReverso, mReverso); rev.position.z = -.005;
      giro.add(cara, rev, new T.Mesh(gCanto, mCanto), new T.Mesh(gClaro, mClaro), new T.Mesh(gMatriz, mMatriz), new T.Mesh(gEscarcha, mEscarcha));
      base.add(giro); padre.add(base);
      discos.push({ base: base, giro: giro, x: 0, y: 0, z: 0, yaw: 0, s: .8, vuelta: 0 });
      caras.push(cara); mats.push(mCara);
    }

    // estado
    var sel = clamp(op.inicial || 0, 0, N - 1), selPrev = sel, vel = 0, reportado = Math.round(sel);
    var tween = null, volteo = 0, volteoMeta = 0, giroMano = 0, giroVel = 0, soltadoEn = 0, girando = false;
    var movil = movilQ.matches, escalaPadre = 1.08, ancho = 1, alto = 1, dpr = 1;
    var activo = true, visible = true, raf = 0, ultimo = 0, enMarcha = false, perdido = false;

    function meta(i) {
      var m = i - sel, am = Math.abs(m), o = {};
      if (!movil) {
        var th = .35 * m; o.x = Math.sin(th) * 2.3 * 2.4; o.z = (1 - Math.cos(th)) * 2.4; o.y = 0; o.yaw = -th;
        o.s = .8 + .2 * Math.max(0, 1 - am);
      } else {
        var c = Math.min(am, 2.5); o.x = 2.2 * m; o.y = -c; o.z = -.5 * c; o.yaw = 0;
        o.s = .6 + .9 * Math.max(0, 1 - am);
      }
      o.y += .06 * Math.max(0, 1 - am);
      return o;
    }

    function ajustar() {                    // escala única del padre por búsqueda binaria (24 pasos)
      var r = caja.getBoundingClientRect();
      ancho = Math.max(1, r.width); alto = Math.max(1, r.height);
      dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      renderer.setPixelRatio(dpr); renderer.setSize(ancho, alto, false);
      garabato.width = Math.round(ancho * dpr); garabato.height = Math.round(alto * dpr);
      camara.aspect = ancho / alto; camara.updateProjectionMatrix();
      movil = movilQ.matches;
      var sSel = movil ? 1.5 : 1, mx = movil ? .1 : .16, my = movil ? .08 : .14;
      var lo = .15, hi = 4, v = new T.Vector3();
      for (var k = 0; k < 24; k++) {
        var s = (lo + hi) / 2, cabe = true;
        padre.scale.setScalar(s); padre.updateMatrixWorld(true);
        for (var a = 0; a < 16 && cabe; a++) {
          var ang = a / 16 * Math.PI * 2;
          v.set(Math.cos(ang) * sSel, Math.sin(ang) * sSel + .06, 0).applyMatrix4(padre.matrixWorld).project(camara);
          if (Math.abs(v.x) > 1 - mx || Math.abs(v.y) > 1 - my) cabe = false;
        }
        if (cabe) lo = s; else hi = s;
      }
      escalaPadre = Math.min(lo, movil ? 9 : 1.08 * 1.6);
      padre.scale.setScalar(escalaPadre);
      if (reducido) colocarYa();
      pedir();
    }

    function colocarYa() {
      discos.forEach(function (d, i) { var o = meta(i); d.x = o.x; d.y = o.y; d.z = o.z; d.yaw = o.yaw; d.s = o.s; });
    }

    function ir(i, inmediato) {
      i = clamp(Math.round(i), 0, N - 1);
      if (reducido || inmediato) { tween = null; sel = i; colocarYa(); avisar(); pedir(); return; }
      tween = { de: sel, a: i, t0: performance.now() };
      volteoMeta = 0;
      pedir();
    }

    function avisar() {
      var r = clamp(Math.round(sel), 0, N - 1);
      if (r !== reportado) { reportado = r; volteoMeta = 0; if (op.alElegir) op.alElegir(r); }
    }

    /* ---------- garabato al pasar el mouse ---------- */
    var g2 = garabato.getContext("2d"), sobre = false, gT0 = 0, gUlt = 0, jit = [[], []], gx = 0, gy = 0, gr = 0, gIni = false;
    function nuevoJit() { for (var l = 0; l < 2; l++) for (var k = 0; k < 24; k++) jit[l][k] = Math.random() * 2 - 1; }
    nuevoJit();
    function proyectado() {
      var d = discos[clamp(Math.round(sel), 0, N - 1)], c = new T.Vector3(), b = new T.Vector3();
      d.giro.updateMatrixWorld(true);
      c.setFromMatrixPosition(d.giro.matrixWorld);
      b.set(1, 0, 0).applyMatrix4(d.giro.matrixWorld);
      var c2 = c.clone().project(camara), b2 = b.project(camara);
      var cx = (c2.x * .5 + .5) * ancho, cy = (-c2.y * .5 + .5) * alto, bx = (b2.x * .5 + .5) * ancho, by = (-b2.y * .5 + .5) * alto;
      var u = new T.Vector3(0, 1, 0).applyMatrix4(d.giro.matrixWorld).project(camara);
      var ux = (u.x * .5 + .5) * ancho, uy = (-u.y * .5 + .5) * alto;
      return [cx, cy, Math.max(Math.hypot(bx - cx, by - cy), Math.hypot(ux - cx, uy - cy))];
    }
    function dibujarGarabato(ahora, dt) {
      g2.setTransform(dpr, 0, 0, dpr, 0, 0); g2.clearRect(0, 0, ancho, alto);
      if (!sobre || reducido) { gIni = false; return false; }
      var p = proyectado();
      if (!gIni) { gx = p[0]; gy = p[1]; gr = p[2]; gIni = true; }
      var a = amort(15, dt); gx += (p[0] - gx) * a; gy += (p[1] - gy) * a; gr += (p[2] - gr) * a;
      if (ahora - gUlt > 100) { nuevoJit(); gUlt = ahora; }
      var prog = clamp((ahora - gT0) / 680, 0, 1); prog = 1 - Math.pow(1 - prog, 3);
      g2.strokeStyle = getComputedStyle(caja).getPropertyValue("--t") || "#111";
      g2.lineWidth = Math.max(1.2, .012 * gr); g2.lineCap = "round"; g2.lineJoin = "round";
      for (var l = 0; l < 2; l++) {
        var R = gr * (1 + .06 + l * .045), barrido = prog * (1 + .4 * (l ? .6 : .2)), pts = [];
        var totales = Math.max(2, Math.ceil(24 * Math.min(1, barrido)) + 1), fase = l * .7;
        for (var k = 0; k < totales; k++) {
          var t = k / 24, ang = fase + t * Math.PI * 2 * Math.min(1.08, barrido), rr = R * (1 + .028 * jit[l][k % 24]);
          pts.push([gx + Math.cos(ang) * rr, gy + Math.sin(ang) * rr * .98]);
        }
        g2.beginPath(); g2.moveTo(pts[0][0], pts[0][1]);
        for (k = 1; k < pts.length - 1; k++) { var mxp = (pts[k][0] + pts[k + 1][0]) / 2, myp = (pts[k][1] + pts[k + 1][1]) / 2; g2.quadraticCurveTo(pts[k][0], pts[k][1], mxp, myp); }
        g2.lineTo(pts[pts.length - 1][0], pts[pts.length - 1][1]); g2.stroke();
      }
      return true;
    }

    /* ---------- bucle (solo dibuja cuando algo se mueve) ---------- */
    function pedir() { if (!raf && activo && visible && !perdido) { ultimo = performance.now(); raf = requestAnimationFrame(cuadro); } }
    function cuadro(ahora) {
      raf = 0;
      var dt = clamp((ahora - ultimo) / 1000, 0, 1 / 30); ultimo = ahora;
      var mueve = false;
      if (tween) {
        var p = clamp((ahora - tween.t0) / 460, 0, 1);
        sel = tween.de + (tween.a - tween.de) * CAJON(p);
        if (p >= 1) { sel = tween.a; tween = null; }
        mueve = true;
      }
      var vInst = dt ? (sel - selPrev) / dt : 0; selPrev = sel;
      vel += (vInst - vel) * amort(10, dt);
      if (Math.abs(vel) < .002) vel = 0;
      avisar();
      var lean = clamp(.055 * vel, -.3, .3), banco = .32 * lean, caida = Math.min(.09, .014 * Math.abs(vel));
      // giro con la mano y resorte al soltar
      if (!girando && (giroMano || giroVel)) {
        var w = 9.5, acel = -w * w * giroMano - 12 * giroVel;
        giroVel += acel * dt; giroVel *= Math.pow(.89, dt * 60 * .15); giroMano += giroVel * dt;
        if ((Math.abs(giroMano) < .001 && Math.abs(giroVel) < .001) || ahora - soltadoEn > 1200) { giroMano = 0; giroVel = 0; }
        mueve = true;
      }
      volteo += (volteoMeta - volteo) * amort(9, dt);
      if (Math.abs(volteoMeta - volteo) > .001) mueve = true; else volteo = volteoMeta;
      var activa = clamp(Math.round(sel), 0, N - 1);
      for (var i = 0; i < N; i++) {
        var d = discos[i], o = meta(i), m = Math.abs(i - sel);
        var rate = m < 3 ? Math.max(6.5, 15 - 1.15 * m) : 11, a = reducido ? 1 : amort(rate, dt);
        d.x += (o.x - d.x) * a; d.y += (o.y - d.y) * a; d.z += (o.z - d.z) * a; d.yaw += (o.yaw - d.yaw) * a; d.s += (o.s - d.s) * a;
        if (Math.abs(o.x - d.x) + Math.abs(o.y - d.y) + Math.abs(o.yaw - d.yaw) + Math.abs(o.s - d.s) > .0015) mueve = true;
        d.base.position.set(d.x, d.y - caida, d.z);
        d.base.rotation.set(0, d.yaw + lean, banco, "YXZ");
        d.base.scale.setScalar(d.s);
        d.base.visible = m < 4.6;
        d.giro.rotation.y = i === activa ? volteo + giroMano : 0;
      }
      if (vel) mueve = true;
      renderer.render(escena, camara);
      if (dibujarGarabato(ahora, dt)) mueve = true;
      if (mueve) pedir();
    }

    /* ---------- entrada: teclado, rueda horizontal y arrastre ---------- */
    caja.addEventListener("keydown", function (ev) {
      var r = clamp(Math.round(tween ? tween.a : sel), 0, N - 1);
      if (ev.key === "ArrowRight") { ev.preventDefault(); ir(r + 1); }
      else if (ev.key === "ArrowLeft") { ev.preventDefault(); ir(r - 1); }
      else if (ev.key === "Home") { ev.preventDefault(); ir(0); }
      else if (ev.key === "End") { ev.preventDefault(); ir(N - 1); }
      else if (ev.key === " " || ev.key === "Spacebar") { ev.preventDefault(); voltear(); }
      else if (ev.key === "Enter") { ev.preventDefault(); if (op.alDetalle) op.alDetalle(); }
    });
    function voltear() { volteoMeta = volteoMeta ? 0 : Math.PI; if (reducido) volteo = volteoMeta; pedir(); }

    // rueda: solo el gesto horizontal (el vertical sigue bajando la página)
    var rAcum = 0, rDir = 0, rUlt = 0, rPaso = 0, rEspera = false, rEnv = 0;
    caja.addEventListener("wheel", function (ev) {
      var dx = ev.deltaX * (ev.deltaMode === 1 ? 16 : 1);
      if (ev.shiftKey && !dx) dx = ev.deltaY;
      if (Math.abs(dx) <= Math.abs(ev.deltaY) && !ev.shiftKey) return;
      ev.preventDefault();
      var ahora = performance.now(), mag = Math.abs(dx);
      if (mag < .3) return;
      mag = Math.min(mag, 24);
      var dir = dx > 0 ? 1 : -1, quieto = ahora - rUlt;
      rEnv *= Math.exp(-quieto / 550);
      if (quieto > 150) { rAcum = 0; rEspera = false; }
      if (rEspera && quieto > 130) rEspera = false;
      rUlt = ahora;
      if (rEspera) return;
      if (dir !== rDir) { rAcum = 0; rDir = dir; }
      rAcum += mag; rEnv = Math.max(rEnv, mag);
      var flick = rEnv >= 20, espera = flick ? 190 : 90;
      if (rAcum >= 6 && ahora - rPaso >= espera) {
        rPaso = ahora; rAcum = 0; rEspera = flick;
        ir(clamp(Math.round(tween ? tween.a : sel), 0, N - 1) + dir);
      }
    }, { passive: false });

    var ray = new T.Raycaster(), ndc = new T.Vector2();
    var pt = null;
    function sobreActiva(ev) {
      var r = canvas.getBoundingClientRect();
      ndc.set((ev.clientX - r.left) / r.width * 2 - 1, -(ev.clientY - r.top) / r.height * 2 + 1);
      ray.setFromCamera(ndc, camara);
      var h = ray.intersectObjects(caras, false);
      return h.length && h[0].object.userData.i === clamp(Math.round(sel), 0, N - 1);
    }
    caja.addEventListener("pointerdown", function (ev) {
      if (ev.button > 0) return;
      var girar = ev.pointerType === "mouse" && sobreActiva(ev);
      pt = { id: ev.pointerId, x: ev.clientX, y: ev.clientY, sel0: sel, arrastra: false, girar: girar, ux: ev.clientX, ut: performance.now(), v: 0 };
    });
    caja.addEventListener("pointermove", function (ev) {
      if (sobre && ev.pointerType === "mouse") pedir();
      if (!pt || ev.pointerId !== pt.id) return;
      var dx = ev.clientX - pt.x;
      if (!pt.arrastra) {
        if (Math.abs(dx) < 5 || Math.abs(dx) < Math.abs(ev.clientY - pt.y)) return;
        pt.arrastra = true; tween = null; try { caja.setPointerCapture(ev.pointerId); } catch (e) {}
        caja.classList.add("arrastrando");
      }
      var ahora = performance.now(), ddt = Math.max(1, ahora - pt.ut);
      if (pt.girar) {
        girando = true;
        var dGiro = (ev.clientX - pt.ux) / ancho * Math.PI * .95;
        giroMano = clamp(giroMano + dGiro, -Math.PI * .9, Math.PI * .9);
        pt.v += (clamp(dGiro / (ddt / 16.7), -.5, .5) - pt.v) * .32;
      } else {
        var paso = movil ? ancho * .62 : ancho * .26;
        sel = clamp(pt.sel0 - dx / paso, -.35, N - 1 + .35);
        pt.v += (((ev.clientX - pt.ux) / paso) / (ddt / 1000) - pt.v) * .32;
      }
      pt.ux = ev.clientX; pt.ut = ahora;
      pedir();
    });
    function soltar(ev) {
      if (!pt || (ev && ev.pointerId !== pt.id)) return;
      caja.classList.remove("arrastrando");
      if (pt.arrastra) {
        if (pt.girar) { girando = false; giroVel = pt.v * 60; soltadoEn = performance.now(); }
        else { var dest = clamp(Math.round(sel - clamp(pt.v, -8, 8) * .12), 0, N - 1); tween = { de: sel, a: dest, t0: performance.now() }; }
        pedir();
      } else if (ev && ev.type === "pointerup") {
        var r = canvas.getBoundingClientRect();
        ndc.set((ev.clientX - r.left) / r.width * 2 - 1, -(ev.clientY - r.top) / r.height * 2 + 1);
        ray.setFromCamera(ndc, camara);
        var h = ray.intersectObjects(caras, false);
        if (h.length) { var i = h[0].object.userData.i; if (i !== clamp(Math.round(sel), 0, N - 1)) ir(i); else voltear(); }
      }
      pt = null;
    }
    caja.addEventListener("pointerup", soltar);
    caja.addEventListener("pointercancel", soltar);
    caja.addEventListener("lostpointercapture", function () { if (pt && pt.arrastra) soltar({ pointerId: pt.id, type: "cancel" }); });
    caja.addEventListener("pointerenter", function (ev) { if (ev.pointerType !== "mouse" || reducido) return; sobre = true; gT0 = performance.now(); gIni = false; pedir(); });
    caja.addEventListener("pointerleave", function () { sobre = false; pedir(); });
    caja.addEventListener("blur", function () { sobre = false; pedir(); });

    /* ---------- ciclo de vida ---------- */
    var ro = new ResizeObserver(function () { ajustar(); });
    var io = new IntersectionObserver(function (en) { visible = en[0].isIntersecting; if (visible) pedir(); }, { rootMargin: "100px" });
    function alVer() { activo = !document.hidden; if (activo) pedir(); }
    document.addEventListener("visibilitychange", alVer);
    movilQ.addEventListener && movilQ.addEventListener("change", ajustar);
    canvas.addEventListener("webglcontextlost", function (ev) { ev.preventDefault(); perdido = true; caja.classList.remove("discos-listo"); if (op.alPerder) op.alPerder(); });

    var api = {
      ir: function (i) { ir(i); },
      pausar: function () { activo = false; if (raf) cancelAnimationFrame(raf); raf = 0; },
      reanudar: function () { activo = true; pedir(); },
      destruir: function () {
        api.pausar(); ro.disconnect(); io.disconnect(); document.removeEventListener("visibilitychange", alVer);
        [gCara, gReverso, gCanto, gClaro, gMatriz, gEscarcha].forEach(function (g) { g.dispose(); });
        mats.concat([mReverso, mCanto, mClaro, mMatriz, mEscarcha]).forEach(function (m) { m.dispose(); });
        texs.concat([nFrente, nReverso, tCubo, escena.environment]).forEach(function (t) { if (t) t.dispose(); });
        renderer.dispose(); canvas.remove(); garabato.remove();
      }
    };

    // decodificar todas las fotos antes de entrar
    var lado = movil ? 512 : 1024;
    Promise.all(fotos.map(cargarImagen)).then(function (imgs) {
      imgs.forEach(function (im, i) {
        if (im) { var t = texturaFoto(im, lado); texs.push(t); mats[i].map = t; mats[i].needsUpdate = true; }
        else { mats[i].color.set(caja.getAttribute("data-color-" + i) || "#cccccc"); }
      });
      caja.appendChild(canvas); caja.appendChild(garabato);
      ajustar(); colocarYa();
      ro.observe(caja); io.observe(caja);
      renderer.render(escena, camara);
      requestAnimationFrame(function () { caja.classList.add("discos-listo"); if (op.alListo) op.alListo(api); });
      pedir();
    });
    return api;
  }

  window.NaturandesDiscos = { montar: montar };
})();
