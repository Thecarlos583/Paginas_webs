/* Franja de fotos por país ("country photo rail"), prueba 48j.
   Solo en escritorio con mouse y sin "reducir movimiento": la sección se fija arriba y el scroll vertical
   mueve la franja (2 alturas de pantalla, lineal, scrub .1). Las tarjetas que entran por la derecha llegan
   desde rotación 15°, escala .5 y 20 % de desplazamiento, y se devuelven al regresar.
   En teléfono y tableta no hace nada: tarjetas apiladas y scroll normal (todo en riel.css). */
(function () {
  "use strict";
  function iniciar() {
    var sec = document.querySelector("[data-riel]");
    if (!sec || !window.gsap || !window.ScrollTrigger) return;
    var raiz = document.documentElement, pista = sec.querySelector("[data-riel-pista]"), pin = sec.querySelector(".riel-pin");
    if (!pista || !pin) return;
    gsap.registerPlugin(ScrollTrigger);
    var items = gsap.utils.toArray(".riel-item", pista);
    var mm = gsap.matchMedia();
    mm.add("(min-width: 1024px) and (hover: hover) and (pointer: fine) and (prefers-reduced-motion: no-preference)", function () {
      raiz.classList.add("riel-activo");
      function distancia() { return Math.max(0, pista.scrollWidth - window.innerWidth); }
      // las tarjetas que ya se ven al llegar no hacen la entrada (se mide antes de mover nada)
      var entran = items.filter(function (it) { return it.offsetLeft + it.offsetWidth * 0.5 > window.innerWidth; });
      var mover = gsap.to(pista, {
        x: function () { return -distancia(); }, ease: "none",
        scrollTrigger: {
          trigger: sec, start: "top top", end: function () { return "+=" + window.innerHeight * 2; },
          pin: true, scrub: 0.1, anticipatePin: 1, invalidateOnRefresh: true
        }
      });
      entran.forEach(function (it) {
        gsap.fromTo(it, { rotation: 15, scale: 0.5, xPercent: 20 }, {
          rotation: 0, scale: 1, xPercent: 0, duration: 1, ease: "power4.out",
          scrollTrigger: { trigger: it, containerAnimation: mover, start: "left right", toggleActions: "play none none reverse" }
        });
      });
      // teclado: al enfocar una tarjeta, el scroll lleva la franja hasta ella (nada queda fuera de la pantalla)
      function alFoco(ev) {
        var it = ev.target && ev.target.closest ? ev.target.closest(".riel-item") : null; if (!it) return;
        pin.scrollLeft = 0;
        var st = mover.scrollTrigger, max = distancia(); if (!st || !max) return;
        var x = Math.min(max, Math.max(0, it.offsetLeft + it.offsetWidth / 2 - window.innerWidth / 2));
        window.scrollTo(0, Math.round(st.start + (st.end - st.start) * x / max));
      }
      sec.addEventListener("focusin", alFoco);
      return function () { raiz.classList.remove("riel-activo"); sec.removeEventListener("focusin", alFoco); };
    });
  }
  try { iniciar(); } catch (err) { if (window.console) console.warn("[riel]", err); }
})();
