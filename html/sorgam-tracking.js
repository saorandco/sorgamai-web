(function () {
  'use strict';

  var CFG = {
    GOOGLE_TAG: 'GT-P3MWTW4T',        // mismo Google tag que saorandco.com (misma propiedad GA4)
    GOOGLE_ADS: 'AW-17754408317',
    META_PIXEL: '836122536089835',    // mismo píxel que saorandco.com
    CLARITY_ID: '',                   // opcional: ID de Microsoft Clarity (mapas de calor y grabaciones)
    LEAD_VALUE: 0,                    // valor estimado de un lead en EUR (0 = no se envía)
    CURRENCY: 'EUR',
    COOKIES_URL: 'https://saorandco.com/politica-de-cookies/',
    FORMS: { 'demo-form': 'llamada_demo', 'lead-form': 'agente_a_medida', 'buy-form': 'prueba_7_dias' },
    SECTIONS: ['agentes', 'prueba', 'a-medida', 'preguntas', 'calc-t', 'how-t', 'trust-t'],
    CONFIRM_TIMEOUT_MS: 6000
  };

  var DEBUG = /[?&]sorgam_debug=1/.test(location.search);
  function log() { if (DEBUG && window.console) console.log.apply(console, ['[sorgam]'].concat([].slice.call(arguments))); }

  // ---------- utilidades ----------
  var KEY_CONSENT = 'sorgam_consent';
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function jGet(k) { try { return JSON.parse(lsGet(k) || 'null'); } catch (e) { return null; } }
  function jSet(k, v) { lsSet(k, JSON.stringify(v)); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 10); }
  function cookie(n) { var m = document.cookie.match(new RegExp('(?:^|; )' + n + '=([^;]*)')); return m ? decodeURIComponent(m[1]) : ''; }
  function txt(el) { return ((el && (el.getAttribute('aria-label') || el.textContent)) || '').replace(/\s+/g, ' ').trim().slice(0, 60); }

  var SESSION_ID = (function () {
    try { var s = sessionStorage.getItem('sorgam_sid'); if (!s) { s = uid(); sessionStorage.setItem('sorgam_sid', s); } return s; }
    catch (e) { return uid(); }
  })();

  // ---------- Google tag + Consent Mode v2 ----------
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = window.gtag || gtag;

  gtag('consent', 'default', {
    ad_storage: 'denied', analytics_storage: 'denied',
    ad_user_data: 'denied', ad_personalization: 'denied', wait_for_update: 500
  });
  var storedConsent = lsGet(KEY_CONSENT);
  if (storedConsent === 'granted') {
    gtag('consent', 'update', { ad_storage: 'granted', analytics_storage: 'granted', ad_user_data: 'granted', ad_personalization: 'granted' });
  }
  gtag('js', new Date());
  gtag('config', CFG.GOOGLE_TAG);
  if (CFG.GOOGLE_ADS) gtag('config', CFG.GOOGLE_ADS);
  (function () {
    var s = document.createElement('script');
    s.async = true; s.src = 'https://www.googletagmanager.com/gtag/js?id=' + CFG.GOOGLE_TAG;
    document.head.appendChild(s);
  })();

  // ---------- Meta Pixel (solo tras consentimiento) ----------
  var metaReady = false, metaLoaded = false, metaQ = [];
  function loadMeta() {
    if (metaLoaded) return; metaLoaded = true;
    !function (f, b, e, v, n, t, s) {
      if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
      if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = [];
      t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
    }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
    window.fbq('init', CFG.META_PIXEL);
    window.fbq('track', 'PageView');
    metaReady = true;
    metaQ.splice(0).forEach(function (a) { metaSend.apply(null, a); });
  }
  function metaSend(kind, name, data, eventId) {
    log('meta', kind, name, data || {}, eventId || '');
    if (eventId) window.fbq(kind, name, data || {}, { eventID: eventId });
    else window.fbq(kind, name, data || {});
  }
  function mt(kind, name, data, eventId) {
    if (metaReady) metaSend(kind, name, data, eventId);
    else if (metaQ.length < 60) metaQ.push([kind, name, data, eventId]);
  }

  // ---------- Clarity (opcional) ----------
  function loadClarity() {
    if (!CFG.CLARITY_ID || window.clarity) return;
    (function (c, l, a, r, i, t, y) {
      c[a] = c[a] || function () { (c[a].q = c[a].q || []).push(arguments); };
      t = l.createElement(r); t.async = 1; t.src = 'https://www.clarity.ms/tag/' + i;
      y = l.getElementsByTagName(r)[0]; y.parentNode.insertBefore(t, y);
    })(window, document, 'clarity', 'script', CFG.CLARITY_ID);
  }

  // ---------- Consentimiento ----------
  function consentGranted() { return lsGet(KEY_CONSENT) === 'granted'; }
  function applyConsent(granted) {
    var v = granted ? 'granted' : 'denied';
    gtag('consent', 'update', { ad_storage: v, analytics_storage: v, ad_user_data: v, ad_personalization: v });
    if (granted) { loadMeta(); loadClarity(); }
  }
  function setConsent(granted) {
    lsSet(KEY_CONSENT, granted ? 'granted' : 'denied');
    applyConsent(granted);
    var b = document.getElementById('sorgam-cc'); if (b) b.parentNode.removeChild(b);
    track('cookie_consent', { choice: granted ? 'accept' : 'reject' });
  }
  function showBanner() {
    if (document.getElementById('sorgam-cc')) return;
    var d = document.createElement('div');
    d.id = 'sorgam-cc'; d.setAttribute('role', 'dialog'); d.setAttribute('aria-label', 'Preferencias de cookies');
    d.style.cssText = 'position:fixed;left:12px;right:12px;bottom:12px;max-width:560px;margin:0 auto;z-index:2147483000;background:#0B1F3A;color:#fff;padding:14px 16px;border-radius:14px;font:14px/1.45 system-ui,-apple-system,Segoe UI,sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.35)';
    var btn = 'cursor:pointer;border-radius:10px;padding:9px 16px;font:600 14px system-ui,sans-serif;border:1px solid #2EC4B6;';
    d.innerHTML = '<div>Usamos cookies de analítica y publicidad para mejorar la web y medir nuestros anuncios. Tú decides. <a href="' + CFG.COOKIES_URL + '" target="_blank" rel="noopener" style="color:#2EC4B6">Más información</a></div>' +
      '<div style="display:flex;gap:8px;margin-top:10px;justify-content:flex-end">' +
      '<button type="button" id="sorgam-cc-no" style="' + btn + 'background:transparent;color:#fff">Rechazar</button>' +
      '<button type="button" id="sorgam-cc-yes" style="' + btn + 'background:#2EC4B6;color:#0B1F3A">Aceptar</button></div>';
    document.body.appendChild(d);
    document.getElementById('sorgam-cc-yes').onclick = function () { setConsent(true); };
    document.getElementById('sorgam-cc-no').onclick = function () { setConsent(false); };
  }
  window.sorgamOpenCookies = function () { try { localStorage.removeItem(KEY_CONSENT); } catch (e) {} showBanner(); };

  // ---------- Atribución ----------
  var ATTR_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid', 'gclid', 'wbraid', 'gbraid'];
  (function captureAttribution() {
    var q; try { q = new URLSearchParams(location.search); } catch (e) { return; }
    var cur = {}, has = false;
    ATTR_KEYS.forEach(function (k) { var v = q.get(k); if (v) { cur[k] = v.slice(0, 200); has = true; } });
    if (!jGet('sorgam_ft')) jSet('sorgam_ft', { ts: Date.now(), landing: location.pathname + location.search.slice(0, 150), ref: (document.referrer || '').slice(0, 200), p: cur });
    if (has) jSet('sorgam_lt', { ts: Date.now(), p: cur });
    if (cur.fbclid && !cookie('_fbc')) jSet('sorgam_fbc', 'fb.1.' + Date.now() + '.' + cur.fbclid);
  })();
  function getAttr() {
    var lt = jGet('sorgam_lt'), ft = jGet('sorgam_ft') || {};
    var p = (lt && lt.p) || ft.p || {};
    var out = {}; ATTR_KEYS.forEach(function (k) { out[k] = p[k] || ''; });
    out.first_touch_source = (ft.p && ft.p.utm_source) || (ft.ref ? 'referral' : 'direct');
    out.first_touch_campaign = (ft.p && ft.p.utm_campaign) || '';
    out.landing_url = ft.landing || '';
    out.referrer = ft.ref || '';
    out.fbp = cookie('_fbp'); out.fbc = cookie('_fbc') || lsGet('sorgam_fbc') || '';
    out.session_id = SESSION_ID;
    return out;
  }
  window.sorgamAttribution = getAttr;

  function injectHidden(form) {
    var a = getAttr();
    Object.keys(a).forEach(function (k) {
      var el = form.querySelector('input[data-sorgam="' + k + '"]');
      if (!el) { el = document.createElement('input'); el.type = 'hidden'; el.name = k; el.setAttribute('data-sorgam', k); form.appendChild(el); }
      el.value = a[k];
    });
  }
  function refreshHidden() { Object.keys(CFG.FORMS).forEach(function (id) { var f = document.getElementById(id); if (f) injectHidden(f); }); }

  // ---------- Envío de eventos ----------
  var state = { section: '', maxScroll: 0, engaged: 0, started: {}, formViewed: {}, sentScroll: {}, errors: 0, converted: !!lsGet('sorgam_converted') };
  function track(name, params, meta) {
    params = params || {};
    if (state.section) params.page_section = state.section;
    if (state.converted) params.returning_lead = 1;
    log('ga', name, params);
    gtag('event', name, params);
    if (meta) mt(meta.kind || 'trackCustom', meta.name, meta.data, meta.id);
  }
  window.sorgamTrack = track;

  // ---------- Formularios ----------
  var pending = null; // intento de envío esperando confirmación
  function formValues(form) {
    var g = function (names) { for (var i = 0; i < names.length; i++) { var el = form.elements[names[i]]; if (el && el.value) return String(el.value).trim(); } return ''; };
    return {
      email: g(['email']).toLowerCase(),
      phone: g(['telefono', 'phone']).replace(/[^\d+]/g, ''),
      agent: g(['interes', 'agent'])
    };
  }
  function onFormEvent(e) {
    var form = e.target && e.target.closest ? e.target.closest('form') : null;
    if (!form || !CFG.FORMS[form.id]) return;
    var id = form.id, type = e.type;
    if (type === 'focusin' || type === 'input') {
      if (!state.started[id]) { state.started[id] = Date.now(); track('form_start', { form_id: id, form_type: CFG.FORMS[id] }); }
      return;
    }
    if (type === 'focusout') {
      var t = e.target;
      if (t && t.name && t.value && t.type !== 'hidden' && !t.getAttribute('data-sorgam')) {
        var key = 'f_' + id + '_' + t.name;
        if (!state[key]) { state[key] = 1; track('form_field_complete', { form_id: id, field: t.name }); }
      }
      return;
    }
    if (type === 'submit') {
      injectHidden(form);
      var eid = uid();
      var h = form.querySelector('input[data-sorgam="sorgam_event_id"]');
      if (!h) { h = document.createElement('input'); h.type = 'hidden'; h.name = 'sorgam_event_id'; h.setAttribute('data-sorgam', 'sorgam_event_id'); form.appendChild(h); }
      h.value = eid;
      if (!form.checkValidity()) {
        var bad = []; for (var i = 0; i < form.elements.length; i++) { var el = form.elements[i]; if (el.willValidate && !el.checkValidity() && el.name) bad.push(el.name); }
        track('form_error', { form_id: id, fields: bad.join(',').slice(0, 100) });
        return;
      }
      var vals = formValues(form);
      track('lead_submit_attempt', { form_id: id, form_type: CFG.FORMS[id], agent: vals.agent });
      pending = { id: id, eid: eid, vals: vals, t: Date.now(), done: false };
      var mine = pending;
      setTimeout(function () { if (pending === mine && !mine.done) confirmLead(mine, 'timer'); }, CFG.CONFIRM_TIMEOUT_MS);
    }
  }
  ['focusin', 'focusout', 'input', 'submit'].forEach(function (t) { document.addEventListener(t, onFormEvent, true); });

  function confirmLead(p, method) {
    if (!p || p.done) return; p.done = true; if (pending === p) pending = null;
    state.converted = true; lsSet('sorgam_converted', '1');
    var type = CFG.FORMS[p.id], params = { form_id: p.id, lead_type: type, agent: p.vals.agent, confirm_method: method };
    if (CFG.LEAD_VALUE) { params.value = CFG.LEAD_VALUE; params.currency = CFG.CURRENCY; }
    var attr = getAttr(); params.utm_campaign = attr.utm_campaign; params.utm_content = attr.utm_content;
    // Enhanced conversions (solo con consentimiento; Google lo cifra)
    if (consentGranted() && (p.vals.email || p.vals.phone)) {
      var ud = {}; if (p.vals.email) ud.email = p.vals.email; if (p.vals.phone) ud.phone_number = p.vals.phone;
      gtag('set', 'user_data', ud);
    }
    track('generate_lead', params);
    window.dataLayer.push({ event: 'sorgam_lead', form_id: p.id, lead_type: type, event_id: p.eid });
    if (consentGranted() && window.fbq && (p.vals.email || p.vals.phone)) {
      var um = { }; if (p.vals.email) um.em = p.vals.email; if (p.vals.phone) um.ph = p.vals.phone.replace(/^\+/, '');
      window.fbq('init', CFG.META_PIXEL, um);
    }
    var md = { content_name: type, content_category: 'sorgam_ai', form_id: p.id };
    if (CFG.LEAD_VALUE) { md.value = CFG.LEAD_VALUE; md.currency = CFG.CURRENCY; }
    mt('track', 'Lead', md, p.eid);
    if (p.id === 'buy-form') mt('track', 'StartTrial', md, p.eid + '_trial');
    log('lead confirmado', p.id, method);
  }

  // Detecta si el envío del formulario fue bien o mal mirando las peticiones POST
  var origFetch = window.fetch;
  var TRACKER = /google|googletagmanager|doubleclick|facebook|fbcdn|clarity|analytics/i;
  if (origFetch) {
    window.fetch = function (input, init) {
      var p = origFetch.apply(this, arguments);
      try {
        var url = typeof input === 'string' ? input : (input && input.url) || '';
        var method = ((init && init.method) || (input && input.method) || 'GET').toUpperCase();
        var cur = pending;
        if (cur && !cur.done && method !== 'GET' && !TRACKER.test(url)) {
          p.then(function (r) {
            if (cur.done) return;
            if (r && r.ok) confirmLead(cur, 'fetch_ok');
            else { cur.done = true; if (pending === cur) pending = null; track('lead_submit_failed', { form_id: cur.id, status: r ? r.status : 0 }); }
          }, function () {
            if (cur.done) return; cur.done = true; if (pending === cur) pending = null;
            track('lead_submit_failed', { form_id: cur.id, status: 0 });
          });
        }
      } catch (e) {}
      return p;
    };
  }

  // ---------- Clics ----------
  document.addEventListener('click', function (e) {
    var el = e.target && e.target.closest ? e.target.closest('a,button,summary') : null;
    if (!el) return;
    var href = el.getAttribute('href') || '', label = txt(el);
    if (/^tel:/i.test(href)) { track('click_phone', { label: label }, { kind: 'track', name: 'Contact', data: { content_name: 'telefono' } }); return; }
    if (/^mailto:/i.test(href)) { track('click_email', { label: label }, { kind: 'track', name: 'Contact', data: { content_name: 'email' } }); return; }
    if (/wa\.me|whatsapp/i.test(href)) { track('click_whatsapp', { label: label }, { kind: 'track', name: 'Contact', data: { content_name: 'whatsapp' } }); return; }
    if (/politica|aviso-legal|cookies/i.test(href)) { track('click_legal', { label: label, href: href.slice(0, 80) }); return; }
    if (el.tagName === 'SUMMARY') { track('faq_open', { question: label }); return; }
    if (el.closest('form') && CFG.FORMS[el.closest('form').id] && el.type === 'submit') return; // lo cubre el submit
    if (href.charAt(0) === '#') { track('nav_click', { label: label, target: href.slice(0, 30) }); return; }
    if (el.closest('#sorgam-cc')) return;
    var pricing = /gratis|prueba|pack|empezar|790|330|probar|recuperar/i.test(label);
    track('cta_click', { label: label, cta_type: pricing ? 'plan' : 'other' },
      pricing ? { kind: 'trackCustom', name: 'PlanClick', data: { label: label } } : null);
  }, true);

  // ---------- Calculadora (sliders h, v, c) ----------
  var calcTimer;
  document.addEventListener('input', function (e) {
    var t = e.target; if (!t || (t.type !== 'range' && !/^(h|v|c)$/.test(t.id || ''))) return;
    if (t.closest && t.closest('form')) return;
    clearTimeout(calcTimer);
    calcTimer = setTimeout(function () {
      var tot = document.getElementById('total');
      track('calculator_use', { slider: t.id || 'x', total_shown: tot ? txt(tot) : '' },
        { kind: 'trackCustom', name: 'CalculatorUse', data: { total: tot ? txt(tot) : '' } });
    }, 900);
  }, true);

  // ---------- Scroll, tiempo y secciones ----------
  var STEPS = [25, 50, 75, 90];
  var scrollTick;
  window.addEventListener('scroll', function () {
    if (scrollTick) return;
    scrollTick = setTimeout(function () {
      scrollTick = null;
      var h = document.documentElement, max = h.scrollHeight - h.clientHeight; if (max <= 0) return;
      var pct = Math.round((window.pageYOffset || h.scrollTop) / max * 100);
      if (pct > state.maxScroll) state.maxScroll = pct;
      STEPS.forEach(function (s) {
        if (pct >= s && !state.sentScroll[s]) {
          state.sentScroll[s] = 1;
          track('scroll_depth', { percent: s }, s === 25 ? { kind: 'track', name: 'ViewContent', data: { content_name: 'sorgam_landing' } } : (s >= 75 ? { kind: 'trackCustom', name: 'Scroll' + s, data: {} } : null));
        }
      });
    }, 150);
  }, { passive: true });

  [15, 30, 60, 120].forEach(function (s) {
    setTimeout(function () { if (document.visibilityState === 'visible') { state.engaged = s; track('engaged_time', { seconds: s }, s === 30 ? { kind: 'trackCustom', name: 'Engaged30s', data: {} } : null); } }, s * 1000);
  });

  function observe() {
    if (!('IntersectionObserver' in window)) return;
    var seen = {};
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (!en.isIntersecting) return;
        var id = en.target.id;
        if (CFG.FORMS[id]) { if (!state.formViewed[id]) { state.formViewed[id] = 1; track('form_view', { form_id: id, form_type: CFG.FORMS[id] }); } }
        else { state.section = id; if (!seen[id]) { seen[id] = 1; track('view_section', { section_id: id }); } }
      });
    }, { threshold: 0.35 });
    CFG.SECTIONS.concat(Object.keys(CFG.FORMS)).forEach(function (id) { var el = document.getElementById(id); if (el) io.observe(el); });
  }

  // ---------- Salida y errores ----------
  window.addEventListener('pagehide', function () {
    gtag('event', 'page_exit', { transport_type: 'beacon', max_scroll: state.maxScroll, engaged_s: state.engaged, forms_started: Object.keys(state.started).join(','), converted: state.converted ? 1 : 0 });
  });
  window.addEventListener('error', function (e) {
    if (state.errors++ > 4) return;
    track('js_error', { message: String(e.message || '').slice(0, 100), source: String(e.filename || '').split('/').pop().slice(0, 40), line: e.lineno || 0 });
  });

  // ---------- Arranque ----------
  function init() {
    refreshHidden();
    observe();
    var mo; try { new MutationObserver(function () { clearTimeout(mo); mo = setTimeout(refreshHidden, 300); }).observe(document.body, { childList: true, subtree: true }); } catch (e) {}
    if (storedConsent === 'granted') { loadMeta(); loadClarity(); }
    else if (storedConsent !== 'denied') showBanner();
    track('landing_view', { device: window.innerWidth < 768 ? 'mobile' : 'desktop' });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();

// ---------- Mejoras de conversión (botón WhatsApp + mensaje opcional) ----------
(function () {
  function cro() {
    var a0 = document.querySelector('.ctas a.btn-line[href="#prueba"]');
    if (a0 && !document.getElementById('sorgam-wa-cta')) {
      var a = document.createElement('a');
      a.id = 'sorgam-wa-cta'; a.className = 'btn btn-line'; a.target = '_blank'; a.rel = 'noopener';
      a.href = 'https://wa.me/34614873603?text=' + encodeURIComponent('Hola, vengo de la web de SORGAM AI y quiero más información sobre los agentes de IA.');
      a.textContent = 'Escríbenos por WhatsApp';
      a0.insertAdjacentElement('afterend', a);
    }
    var m = document.querySelector('#lead-form [name=message]');
    if (m) {
      m.required = false;
      var fl = m.closest('.field'), lb = fl && fl.querySelector('label');
      if (lb && !/opcional/.test(lb.textContent)) lb.textContent += ' (opcional)';
    }
  }
  document.addEventListener('submit', function (e) {
    var f = e.target; if (!f || f.id !== 'lead-form') return;
    var m = f.elements.message; if (m && m.value.trim().length < 5) m.value = 'Sin detallar (formulario rápido)';
  }, true);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', cro); else cro();
})();
