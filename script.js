/* TRANSFORMADAS · landing Metamorfosis Consciente
   Eventos canónicos: view_hero · section_view · scroll_depth · cta_click · whatsapp_click → window.dataLayer
   Medición (15 dic 2026): Meta Pixel y GA4 SOLO se cargan si la visitante acepta cookies.
   Para conectarlos, reemplazar los dos marcadores de abajo por los IDs reales de las cuentas de Tata.
   Mapeo: whatsapp_click → Meta «Lead» + GA4 «generate_lead». El resto va a GA4 como evento propio. */
(function () {
  'use strict';

  var META_PIXEL_ID = 'META_PIXEL_ID'; // ej.: '123456789012345'
  var GA4_ID = 'GA4_ID';               // ej.: 'G-XXXXXXXXXX'
  var CONSENT_KEY = 'tf_consent_v1';   // 'granted' | 'denied'

  function isSet(id) { return !!id && !/^(META_PIXEL_ID|GA4_ID)$/.test(id); }

  var dl = (window.dataLayer = window.dataLayer || []);
  var consent = null;
  try { consent = localStorage.getItem(CONSENT_KEY); } catch (e) {}
  var loaded = false;

  // ---- Cargadores (solo tras aceptar) ----
  function loadGA4() {
    if (!isSet(GA4_ID)) return;
    window.gtag = window.gtag || function () { dl.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', GA4_ID, { anonymize_ip: true });
    var s = document.createElement('script');
    s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA4_ID);
    document.head.appendChild(s);
  }
  function loadPixel() {
    if (!isSet(META_PIXEL_ID)) return;
    /* Código base oficial de Meta Pixel */
    !function (f, b, e, v, n, t, s) { if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); }; if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = []; t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s); }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
    window.fbq('init', META_PIXEL_ID);
    window.fbq('track', 'PageView');
  }
  function loadMeasurement() {
    if (loaded) return; loaded = true;
    loadGA4(); loadPixel();
  }

  // ---- track(): dataLayer siempre; GA4/Pixel solo con consentimiento ----
  function track(event, params) {
    params = params || {};
    dl.push(Object.assign({ event: event }, params));
    if (consent !== 'granted') return;
    if (window.gtag && isSet(GA4_ID)) {
      if (event === 'whatsapp_click') window.gtag('event', 'generate_lead', { method: 'whatsapp', ctx: params.ctx });
      else window.gtag('event', event, params);
    }
    if (window.fbq && isSet(META_PIXEL_ID) && event === 'whatsapp_click') {
      window.fbq('track', 'Lead', { content_name: 'Transformadas cohorte 1', ctx: params.ctx });
    }
  }

  // ---- Aviso de cookies ----
  var banner = document.querySelector('.cookies');
  // Sin IDs de medición no hay cookies que pedir: ni aviso ni botón de preferencias.
  if (!isSet(GA4_ID) && !isSet(META_PIXEL_ID)) banner = null;
  else document.querySelectorAll('[data-cookie-wrap]').forEach(function (w) { w.hidden = false; });
  function setConsent(v) {
    var prev = consent; consent = v;
    try { localStorage.setItem(CONSENT_KEY, v); } catch (e) {}
    dl.push({ event: 'consent_update', consent: v });
    if (banner) banner.hidden = true;
    if (v === 'granted') loadMeasurement();
    else if (prev === 'granted' && loaded) location.reload(); // descarga los scripts ya cargados
  }
  if (banner) {
    banner.querySelectorAll('[data-consent]').forEach(function (b) {
      b.addEventListener('click', function () { setConsent(b.getAttribute('data-consent')); });
    });
    if (consent !== 'granted' && consent !== 'denied') banner.hidden = false;
  }
  document.querySelectorAll('[data-cookie-prefs]').forEach(function (b) {
    b.addEventListener('click', function () { if (banner) banner.hidden = false; });
  });
  if (consent === 'granted') loadMeasurement();

  // ---- CTA → WhatsApp ----
  document.querySelectorAll('[data-cta]').forEach(function (a) {
    a.addEventListener('click', function () {
      var ctx = a.getAttribute('data-cta');
      track('cta_click', { ctx: ctx });
      track('whatsapp_click', { ctx: ctx });
    });
  });

  var hasIO = 'IntersectionObserver' in window;

  // section_view + view_hero (una vez por sección)
  if (hasIO) {
    var seen = {};
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting || seen[e.target.id]) return;
        seen[e.target.id] = true;
        if (e.target.id === 'inicio') track('view_hero');
        track('section_view', { id: e.target.id });
      });
    }, { threshold: 0.35 });
    document.querySelectorAll('[data-section]').forEach(function (s) { io.observe(s); });
  }

  // scroll_depth 25/50/75/100
  var marks = [25, 50, 75, 100], sent = {};
  function onScroll() {
    var h = document.documentElement;
    var pct = ((h.scrollTop + window.innerHeight) / h.scrollHeight) * 100;
    marks.forEach(function (m) { if (pct >= m - 0.5 && !sent[m]) { sent[m] = true; track('scroll_depth', { pct: m }); } });
  }
  window.addEventListener('scroll', onScroll, { passive: true });

  // Sticky móvil: aparece al salir del hero, se oculta con el CTA final en pantalla
  var sticky = document.querySelector('.sticky');
  var hero = document.getElementById('inicio');
  var cierre = document.getElementById('cierre');
  if (sticky && hero && cierre && hasIO) {
    var heroOut = false, cierreIn = false;
    var upd = function () {
      var on = heroOut && !cierreIn;
      sticky.classList.toggle('is-on', on);
      sticky.setAttribute('aria-hidden', on ? 'false' : 'true');
      sticky.querySelectorAll('a').forEach(function (a) { a.tabIndex = on ? 0 : -1; });
    };
    new IntersectionObserver(function (e) { heroOut = e[0].isIntersecting || e[0].boundingClientRect.top < 0; upd(); }, { threshold: 0 }).observe(document.getElementById('camino'));
    new IntersectionObserver(function (e) { cierreIn = e[0].isIntersecting; upd(); }, { threshold: 0.15 }).observe(cierre);
  }

  // Reveal suave (respeta prefers-reduced-motion vía CSS)
  if (hasIO) {
    var targets = document.querySelectorAll('.sec h2, .card3, .estudio, .oferta__card, .para__col, .cita, .testi, .galeria figure');
    var rio = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add('is-in'); rio.unobserve(e.target); } });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    targets.forEach(function (t) { t.setAttribute('data-reveal', ''); rio.observe(t); });
  }
})();
