/* zenday.js — optionale Komfortfunktionen zu zenday.css (Version 0.12.2: CTA-Leiste ohne Doppelung; Begrüßung nach Tageszeit, Scroll-Fortschritt; Fächer, Glossar; animierte Beispielansicht, FAQ-Hinweis, Schritte mit Licht, Regler, Ausprobieren, Scroll-Geschichte; aktiver Menüpunkt je Bereich und Abschnitt, Tipp-Animation in Formularen, Feinschliff mit Spotlight, Zähler, Einblenden, Header-Schatten, Laufband)
   Einbinden am Ende des <body>: <script src="/zenday.js" defer></script>
   Ohne dieses Skript funktioniert alles weiterhin, nur das Menü schließt sich nicht von selbst. */
(function () {
  var menues = document.querySelectorAll('.zd-menue');

  menues.forEach(function (menue) {
    var summary = menue.querySelector('summary');
    var sync = function () { if (summary) summary.setAttribute('aria-expanded', menue.open ? 'true' : 'false'); };
    sync();
    menue.addEventListener('toggle', sync);

    // Menü schließen, sobald ein Link angetippt wird
    menue.querySelectorAll('a').forEach(function (link) {
      link.addEventListener('click', function () { menue.open = false; });
    });
  });

  // Aufklappmenüs in der Desktop-Navigation (zd-nav__drop) gemeinsam behandeln
  var drops = document.querySelectorAll('.zd-nav__drop');
  drops.forEach(function (d) {
    d.addEventListener('toggle', function () {
      if (d.open) drops.forEach(function (o) { if (o !== d) o.open = false; });
    });
    d.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { d.open = false; }); });
  });
  var alleKlapp = Array.prototype.slice.call(menues).concat(Array.prototype.slice.call(drops));

  // Feature-Tabs (zd-tabs): ohne JavaScript bleiben alle Inhalte sichtbar
  document.querySelectorAll('.zd-tabs').forEach(function (box) {
    var tabs = Array.prototype.slice.call(box.querySelectorAll('[role="tab"]'));
    var zeige = function (tab, fokus) {
      tabs.forEach(function (t) {
        var an = t === tab;
        t.setAttribute('aria-selected', an ? 'true' : 'false');
        t.tabIndex = an ? 0 : -1;
        var p = document.getElementById(t.getAttribute('aria-controls'));
        if (p) p.hidden = !an;
      });
      if (fokus) tab.focus();
      // Nur die Tab-Leiste seitlich verschieben, nie die ganze Seite
      // (scrollIntoView hat beim Laden die Startseite nach unten gescrollt)
      var leiste = tab.parentNode;
      var lr = leiste.getBoundingClientRect(), tr = tab.getBoundingClientRect();
      if (tr.left < lr.left) leiste.scrollLeft -= lr.left - tr.left;
      else if (tr.right > lr.right) leiste.scrollLeft += tr.right - lr.right;
    };
    box.classList.add('zd-tabs--aktiv');
    var start = tabs.filter(function (t) { return t.getAttribute('aria-selected') === 'true'; })[0] || tabs[0];
    if (start) zeige(start, false);
    tabs.forEach(function (t, i) {
      t.addEventListener('click', function () { zeige(t, false); });
      t.addEventListener('keydown', function (e) {
        var n = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : null;
        if (n === null) return;
        e.preventDefault();
        zeige(tabs[(n + tabs.length) % tabs.length], true);
      });
    });
  });

  // Schließen mit Escape oder Klick außerhalb
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    alleKlapp.forEach(function (m) { if (m.open) { m.open = false; var s = m.querySelector('summary'); if (s) s.focus(); } });
  });
  document.addEventListener('click', function (e) {
    alleKlapp.forEach(function (m) { if (m.open && !m.contains(e.target)) m.open = false; });
  });

  // Beim Wechsel auf Desktop-Breite offenes Menü schließen
  var desktop = window.matchMedia('(min-width: 1024px)');
  var zu = function () { menues.forEach(function (m) { if (desktop.matches) m.open = false; }); drops.forEach(function (d) { if (!desktop.matches) d.open = false; }); };
  desktop.addEventListener ? desktop.addEventListener('change', zu) : desktop.addListener(zu);

  // Aktuellen Menüpunkt markieren:
  // gleiche Seite → aria-current="page", Unterseite eines Bereichs (z. B. /learning-lab/mini-apps/…) → aria-current="true".
  // Aufklappmenüs, die die aktuelle Seite enthalten, bekommen zd-nav__drop--aktiv.
  var pfad = location.pathname.replace(/\/index\.html$/, '/');
  document.querySelectorAll('.zd-nav a, .zd-menue__panel a:not(.zd-btn), .zd-pills a').forEach(function (a) {
    var ziel = (a.getAttribute('href') || '').replace(/\/index\.html$/, '/');
    if (!ziel || ziel.charAt(0) !== '/' || ziel.indexOf('#') !== -1) return;
    if (ziel === pfad) a.setAttribute('aria-current', 'page');
    else if (ziel !== '/' && ziel.slice(-1) === '/' && pfad.indexOf(ziel) === 0) a.setAttribute('aria-current', 'true');
  });
  drops.forEach(function (d) { if (d.querySelector('a[aria-current]')) d.classList.add('zd-nav__drop--aktiv'); });

  // Startseite: Menüpunkte mit Sprungziel (#funktionen, #faq …) leuchten, solange ihr Abschnitt im Bild ist
  if ('IntersectionObserver' in window) {
    var spy = [];
    document.querySelectorAll('.zd-nav a[href*="#"], .zd-menue__panel a[href*="#"]:not(.zd-btn)').forEach(function (a) {
      var h = a.getAttribute('href'), i = h.indexOf('#'), seite = h.slice(0, i);
      if (seite && seite.replace(/\/index\.html$/, '/') !== pfad) return;
      var ziel = document.getElementById(h.slice(i + 1));
      if (ziel) spy.push({ a: a, ziel: ziel });
    });
    if (spy.length) {
      var sichtbar = {};
      var setzen = function () {
        var aktiv = null;
        spy.forEach(function (s) { if (sichtbar[s.ziel.id] && !aktiv) aktiv = s.ziel.id; });
        spy.forEach(function (s) { s.a.classList.toggle('ist-aktiv', s.ziel.id === aktiv); });
      };
      var spion = new IntersectionObserver(function (eintraege) {
        eintraege.forEach(function (e) { sichtbar[e.target.id] = e.isIntersecting; });
        setzen();
      }, { rootMargin: '-35% 0px -55% 0px' });
      spy.forEach(function (s) { spion.observe(s.ziel); });
    }
  }
})();

/* ------------------------------------------------------------------
   Lead-Daten für die Meta Conversions API (für alle Seiten)
   - Merkt sich die fbclid aus der Anzeigen-URL (90 Tage), daraus wird fbc.
   - Jede Formular-Übermittlung an Zapier (hooks.zapier.com) bekommt
     automatisch: event_id, fbc, fbp, event_source_url,
     client_user_agent, event_time. Zapier schickt den Lead damit
     serverseitig an Meta, auch ohne Pixel-Einwilligung.
   - Browser-Pixel und Zapier nutzen dieselbe event_id
     (window.zdLeadId()), damit Meta den Lead nur einmal zählt.
   ------------------------------------------------------------------ */
(function () {
  var FBCLID_KEY = 'zd-fbclid';
  var cookie = function (n) {
    var m = document.cookie.match('(?:^|; )' + n + '=([^;]*)');
    return m ? decodeURIComponent(m[1]) : '';
  };
  try {
    var klick = new URLSearchParams(location.search).get('fbclid');
    if (klick) localStorage.setItem(FBCLID_KEY, JSON.stringify({ id: klick, zeit: Date.now() }));
  } catch (e) {}

  var fbc = function () {
    var c = cookie('_fbc');
    if (c) return c;
    try {
      var f = JSON.parse(localStorage.getItem(FBCLID_KEY) || 'null');
      if (f && Date.now() - f.zeit < 90 * 864e5) return 'fb.1.' + f.zeit + '.' + f.id;
    } catch (e) {}
    return '';
  };

  /* Eine Lead-ID gilt 60 Sekunden: Pixel und Formular-Versand nutzen
     dieselbe ID, egal in welcher Reihenfolge sie aufgerufen werden. */
  var offen = null;
  window.zdLeadId = function () {
    if (!offen || Date.now() - offen.zeit > 60e3) {
      offen = { id: 'lead-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10), zeit: Date.now() };
    }
    return offen.id;
  };

  var felder = function () {
    return {
      event_id: window.zdLeadId(),
      fbc: fbc(),
      fbp: cookie('_fbp'),
      event_source_url: location.origin + location.pathname,
      client_user_agent: navigator.userAgent,
      event_time: String(Math.floor(Date.now() / 1000))
    };
  };

  var ergaenzen = function (body) {
    var f = felder();
    try {
      if ((typeof FormData !== 'undefined' && body instanceof FormData) || body instanceof URLSearchParams) {
        Object.keys(f).forEach(function (k) { if (!body.has(k)) body.append(k, f[k]); });
        return body;
      }
      if (typeof body === 'string') {
        var t = body.trim();
        if (t.charAt(0) === '{') {
          var o = JSON.parse(t);
          Object.keys(f).forEach(function (k) { if (!(k in o)) o[k] = f[k]; });
          return JSON.stringify(o);
        }
        var u = new URLSearchParams(t);
        Object.keys(f).forEach(function (k) { if (!u.has(k)) u.append(k, f[k]); });
        return u.toString();
      }
    } catch (e) {}
    return body;
  };

  if (typeof window.fetch !== 'function') return;
  var originalFetch = window.fetch;
  window.fetch = function (url, opt) {
    try {
      var ziel = typeof url === 'string' ? url : (url && url.url) || '';
      if (/^https:\/\/hooks\.zapier\.com\//.test(ziel) && opt && opt.body) {
        opt = Object.assign({}, opt, { body: ergaenzen(opt.body) });
        return originalFetch.call(this, url, opt);
      }
    } catch (e) {}
    return originalFetch.apply(this, arguments);
  };
})();

/* ------------------------------------------------------------------
   Meta Pixel mit Einwilligung (für alle Seiten)
   - Ohne Pixel-ID passiert nichts: kein Banner, kein Pixel.
   - Der Pixel lädt erst nach „Akzeptieren“. Vorher existiert window.fbq
     nicht, die bestehenden Aufrufe (Lead, Schedule, Video…) laufen dann ins Leere.
   - Entscheidung wird 12 Monate gespeichert; über „Cookie-Einstellungen“
     im Footer jederzeit änderbar.
   ------------------------------------------------------------------ */
(function () {
  var META_PIXEL_ID = '447084240075338';   // Pixel-ID aus dem Meta Events Manager
  if (!META_PIXEL_ID) return;

  var SCHLUESSEL = 'zd-einwilligung';
  var GUELTIG_TAGE = 365;

  var lesen = function () {
    try {
      var w = JSON.parse(localStorage.getItem(SCHLUESSEL) || 'null');
      if (w && (Date.now() - w.zeit) / 864e5 < GUELTIG_TAGE) return w.marketing;
    } catch (e) {}
    return null;
  };
  var speichern = function (ja) {
    try { localStorage.setItem(SCHLUESSEL, JSON.stringify({ marketing: ja, zeit: Date.now() })); } catch (e) {}
  };

  /* Lead-Event über den Seitenwechsel retten:
     Formulare rufen window.zdLeadMerken('slug') auf und leiten dann auf die Danke-Seite weiter.
     Ein direkt vor dem Redirect gefeuertes fbq('track','Lead') wird vom Seitenwechsel abgebrochen.
     Deshalb wird der Lead hier gemerkt und auf der nächsten Seite gesendet, sobald der Pixel geladen ist
     (genau einmal; verfällt nach 30 Minuten). */
  var LEAD_SCHLUESSEL = 'zd-lead-offen';
  window.zdLeadMerken = function (name) {
    var id = window.zdLeadId ? window.zdLeadId() : '';
    try { sessionStorage.setItem(LEAD_SCHLUESSEL, JSON.stringify({ name: name || '', id: id, zeit: Date.now() })); } catch (e) {}
  };
  var offenenLeadSenden = function () {
    try {
      var l = JSON.parse(sessionStorage.getItem(LEAD_SCHLUESSEL) || 'null');
      if (!l) return;
      sessionStorage.removeItem(LEAD_SCHLUESSEL);
      if (Date.now() - l.zeit > 30 * 60e3) return;
      var daten = l.name ? { content_name: l.name } : {};
      if (l.id) window.fbq('track', 'Lead', daten, { eventID: l.id });
      else window.fbq('track', 'Lead', daten);
      /* Google Ads: E-Book-Lead (zen-day.ai) */
      if (typeof window.gtag === 'function') {
        window.gtag('event', 'conversion', { send_to: GOOGLE_ADS_ID + '/' + GOOGLE_LABEL_LEAD, transaction_id: l.id || undefined });
      }
    } catch (e) {}
  };

  /* Google Ads Conversion-Tracking: lädt wie der Pixel erst nach „Akzeptieren“. */
  var GOOGLE_ADS_ID = 'AW-474137898';
  var GOOGLE_LABEL_LEAD = '9x_aCKXY98odEKqKi-IB';   // Conversion „E-Book-Lead (zen-day.ai)“
  var GOOGLE_LABEL_DEMO = 'EaMpCIL-87AZEKqKi-IB';   // Conversion „Demo booked“
  /* Google Analytics 4: lädt im selben Schritt wie Google Ads, also erst nach „Akzeptieren“.
     Leer = GA4 aus. Mess-ID aus GA4 > Verwaltung > Datenstreams > zen-day.ai. */
  var GA4_ID = 'G-LSZJ51RLES';
  window.zdDemoGebucht = function () {
    if (typeof window.gtag === 'function') window.gtag('event', 'conversion', { send_to: GOOGLE_ADS_ID + '/' + GOOGLE_LABEL_DEMO });
    if (typeof window.fbq === 'function') window.fbq('trackCustom', 'DemoGebucht');
  };
  var googleLaden = function () {
    if (window.gtag) return;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', GOOGLE_ADS_ID);
    if (GA4_ID) window.gtag('config', GA4_ID);
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + GOOGLE_ADS_ID;
    document.head.appendChild(s);
  };

  var pixelLaden = function () {
    googleLaden();
    if (window.fbq) { offenenLeadSenden(); return; }
    /* Offizielles Meta-Pixel-Basisskript */
    !function (f, b, e, v, n, t, s) {
      if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
      if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = [];
      t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
    }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
    window.fbq('init', META_PIXEL_ID);
    window.fbq('track', 'PageView');
    offenenLeadSenden();
  };

  /* Banner */
  var stil = document.createElement('style');
  stil.textContent =
    '.zd-cookie{position:fixed;z-index:1000;left:16px;right:16px;bottom:calc(16px + env(safe-area-inset-bottom));max-width:560px;margin-inline:auto;' +
    'background:var(--zd-weiss,#fff);border:1px solid rgba(43,47,56,.10);border-radius:20px;padding:20px 22px;' +
    'box-shadow:0 4px 8px rgba(43,47,56,.04),0 18px 48px rgba(43,47,56,.14);font-family:inherit;color:var(--zd-text,#2B2F38)}' +
    '.zd-cookie h2{font-size:1.0625rem;margin:0 0 6px;color:#2B2F38}' +
    '.zd-cookie p{font-size:var(--zd-fs-s,15px);line-height:1.5;margin:0}' +
    '.zd-cookie__knoepfe{display:flex;gap:10px;margin-top:16px}' +
    '.zd-cookie__knoepfe .zd-btn{flex:1}' +
    '.zd-cookie-link{background:none;border:0;padding:0;font:inherit;color:inherit;text-decoration:underline;cursor:pointer}' +
    '@media (max-width:420px){.zd-cookie__knoepfe{flex-direction:column}}';
  document.head.appendChild(stil);

  var banner = null;
  var zeigen = function () {
    if (banner) { banner.hidden = false; return; }
    banner = document.createElement('div');
    banner.className = 'zd-cookie';
    banner.setAttribute('role', 'dialog');
    banner.setAttribute('aria-labelledby', 'zd-cookie-titel');
    banner.innerHTML =
      '<h2 id="zd-cookie-titel">Ihre Einwilligung</h2>' +
      '<p>Mit Ihrer Einwilligung nutzen wir den Meta Pixel, das Conversion-Tracking von Google Ads' + (GA4_ID ? ' und Google Analytics' : '') + ', um zu messen, wie gut unsere Anzeigen und Inhalte funktionieren. ' +
      'Dabei werden Daten an Meta und Google übermittelt, auch in die USA. Sie können Ihre Entscheidung jederzeit über „Cookie-Einstellungen“ im Seitenfuß ändern. ' +
      'Mehr in der <a href="/datenschutz">Datenschutzerklärung</a>.</p>' +
      '<div class="zd-cookie__knoepfe">' +
      '<button type="button" class="zd-btn zd-btn--sekundaer zd-btn--klein" data-wahl="nein">Ablehnen</button>' +
      '<button type="button" class="zd-btn zd-btn--sekundaer zd-btn--klein" data-wahl="ja">Akzeptieren</button>' +
      '</div>';
    banner.addEventListener('click', function (e) {
      var k = e.target.closest('[data-wahl]');
      if (!k) return;
      var ja = k.getAttribute('data-wahl') === 'ja';
      var vorher = lesen();
      speichern(ja);
      banner.hidden = true;
      if (ja) pixelLaden();
      else if (vorher === true) location.reload(); // Widerruf: Pixel sauber entladen
    });
    document.body.appendChild(banner);
  };

  /* „Cookie-Einstellungen“ im Footer neben dem Impressum */
  var footerLink = function () {
    var imp = document.querySelector('footer a[href*="impressum"]');
    if (!imp) return;
    var knopf = document.createElement('button');
    knopf.type = 'button';
    knopf.className = 'zd-cookie-link';
    knopf.textContent = 'Cookie-Einstellungen';
    knopf.addEventListener('click', zeigen);
    var li = imp.closest('li');
    if (li) { var neu = document.createElement('li'); neu.appendChild(knopf); li.parentNode.insertBefore(neu, li.nextSibling); }
    else imp.parentNode.insertBefore(knopf, imp.nextSibling);
  };

  var start = function () {
    footerLink();
    var w = lesen();
    if (w === true) pixelLaden();
    else if (w === null && !/\/(datenschutz|impressum)\/?$/.test(location.pathname)) zeigen();
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();

/* ------------------------------------------------------------------
   Demo-Buchung im Calendly-Popup statt auf calendly.com
   - Jeder Link auf calendly.com/digitalesqm/… öffnet den Kalender als
     Popup auf der Seite. Der Besucher bleibt auf zen-day.ai.
   - Nach der Buchung meldet Calendly „calendly.event_scheduled“;
     dann zählt window.zdDemoGebucht() die Conversion „Demo booked“
     in Google Ads (nur mit Einwilligung, siehe oben).
   - Lädt das Calendly-Skript nicht innerhalb von 4 Sekunden, geht der
     Link ganz normal auf calendly.com.
   ------------------------------------------------------------------ */
(function () {
  var geladen = null;
  var laden = function () {
    if (geladen) return geladen;
    geladen = new Promise(function (ok, fehler) {
      var css = document.createElement('link');
      css.rel = 'stylesheet';
      css.href = 'https://assets.calendly.com/assets/external/widget.css';
      document.head.appendChild(css);
      var s = document.createElement('script');
      s.src = 'https://assets.calendly.com/assets/external/widget.js';
      s.async = true;
      s.onload = function () { window.Calendly ? ok() : fehler(); };
      s.onerror = fehler;
      document.head.appendChild(s);
      setTimeout(fehler, 4000);
    });
    return geladen;
  };

  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href*="calendly.com/digitalesqm"]');
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button === 1) return;
    e.preventDefault();
    var url = a.href;
    laden().then(function () {
      window.Calendly.initPopupWidget({ url: url });
    }, function () {
      geladen = null;
      location.href = url;
    });
  });

  var gezaehlt = false;
  window.addEventListener('message', function (e) {
    if (e.origin !== 'https://calendly.com' || !e.data || e.data.event !== 'calendly.event_scheduled') return;
    if (gezaehlt) return;
    gezaehlt = true;
    if (typeof window.zdDemoGebucht === 'function') window.zdDemoGebucht();
  });
})();

/* ---- Feinschliff (ab zenday.js 0.8.0): Spotlight, Zähler, Einblenden,
        Header-Schatten, Laufband. Alles optional, ohne Abhängigkeiten. ---- */
(function () {
  var doc = document.documentElement;
  var ruhig = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  doc.classList.add('zd-js');

  // Links mit data-zeige-tab="TAB-ID" öffnen einen Tab der Feature-Tabs und scrollen hin
  // (ohne JavaScript springt der Link per href zum Panel, dann sind alle Panels sichtbar)
  document.addEventListener('click', function (e) {
    var link = e.target.closest && e.target.closest('[data-zeige-tab]');
    if (!link) return;
    var tab = document.getElementById(link.getAttribute('data-zeige-tab'));
    if (!tab) return;
    e.preventDefault();
    tab.click();
    var box = tab.closest('.zd-tabs') || tab;
    box.scrollIntoView({ behavior: ruhig ? 'auto' : 'smooth', block: 'start' });
    tab.focus({ preventScroll: true });
  });

  // Tipp-Animation: Formulare mit data-tipp-animation schreiben die Beispiele aus
  // data-tipp-beispiel Buchstabe für Buchstabe als graue Platzhalter in die Felder,
  // sobald das Formular ins Bild kommt. Tippt jemand selbst, stehen alle Beispiele sofort fertig da.
  document.querySelectorAll('form[data-tipp-animation]').forEach(function (form) {
    var felder = Array.prototype.slice.call(form.querySelectorAll('[data-tipp-beispiel]'));
    if (!felder.length) return;
    var fertig = function () { felder.forEach(function (f) { f.placeholder = f.getAttribute('data-tipp-beispiel'); }); };
    if (ruhig || !('IntersectionObserver' in window)) { fertig(); return; }
    var abgebrochen = false, timer = null;
    var abbrechen = function () { abgebrochen = true; clearTimeout(timer); fertig(); };
    form.addEventListener('focusin', abbrechen, { once: true });
    var tippe = function (i, n) {
      if (abgebrochen || i >= felder.length) return;
      var f = felder[i], text = f.getAttribute('data-tipp-beispiel');
      if (f.value) { timer = setTimeout(function () { tippe(i + 1, 0); }, 0); return; }
      f.placeholder = text.slice(0, n) + (n < text.length ? '|' : '');
      if (n < text.length) timer = setTimeout(function () { tippe(i, n + 1); }, 45 + Math.random() * 55);
      else timer = setTimeout(function () { tippe(i + 1, 0); }, 450);
    };
    var start = new IntersectionObserver(function (e) {
      if (!e[0].isIntersecting) return;
      start.disconnect();
      timer = setTimeout(function () { tippe(0, 0); }, 500);
    }, { threshold: 0.4 });
    start.observe(form);
  });

  // Spotlight-Karten: Mausposition als CSS-Variablen
  if (window.matchMedia('(hover: hover)').matches) {
    document.querySelectorAll('.zd-karte--spot').forEach(function (k) {
      k.addEventListener('pointermove', function (e) {
        var r = k.getBoundingClientRect();
        k.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        k.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    });
  }

  // Header: Schatten, sobald gescrollt wurde
  var header = document.querySelector('.zd-header');
  if (header) {
    var pruefe = function () { header.classList.toggle('zd-header--gescrollt', window.scrollY > 8); };
    pruefe();
    window.addEventListener('scroll', pruefe, { passive: true });
  }

  // Laufband: Liste verdoppeln, damit sie endlos läuft
  if (!ruhig) {
    document.querySelectorAll('.zd-laufband').forEach(function (band) {
      var spur = band.querySelector('.zd-laufband__spur');
      if (!spur || spur.dataset.verdoppelt) return;
      Array.prototype.slice.call(spur.children).forEach(function (li) {
        var kopie = li.cloneNode(true);
        kopie.setAttribute('aria-hidden', 'true');
        kopie.querySelectorAll('a').forEach(function (a) { a.tabIndex = -1; });
        spur.appendChild(kopie);
      });
      spur.dataset.verdoppelt = '1';
      band.classList.add('zd-laufband--laeuft');
    });
  }

  // Zähler: zählt von 0 auf data-zaehlen hoch (Text im HTML bleibt der Endwert)
  var zaehle = function (el) {
    var ziel = parseFloat(el.getAttribute('data-zaehlen'));
    if (isNaN(ziel) || ruhig) return;
    var suffix = el.getAttribute('data-suffix') || '';
    var start = null, dauer = 1400;
    var fmt = function (n) { return Math.round(n).toLocaleString('de-DE') + suffix; };
    var schritt = function (t) {
      if (start === null) start = t;
      var p = Math.min((t - start) / dauer, 1);
      el.textContent = fmt(ziel * (1 - Math.pow(1 - p, 3)));
      if (p < 1) requestAnimationFrame(schritt);
    };
    el.textContent = fmt(0);
    requestAnimationFrame(schritt);
  };

  // Schieberegler zu Zahlenfeldern mit data-regler
  document.querySelectorAll('input[type="number"][data-regler]').forEach(function (zahl) {
    var r = document.createElement('input');
    r.type = 'range'; r.className = 'zd-regler';
    r.min = zahl.min || 0; r.max = zahl.max || 100; r.step = zahl.step || 1;
    r.setAttribute('aria-label', (zahl.labels && zahl.labels[0] ? zahl.labels[0].textContent.trim() : 'Wert') + ' (Regler)');
    var fuellung = function () { var min = +r.min, max = +r.max; r.style.setProperty('--_f', ((r.value - min) / (max - min) * 100) + '%'); };
    var vonZahl = function () { if (zahl.value !== '') { r.value = zahl.value; fuellung(); } };
    r.value = zahl.value || zahl.placeholder.replace(/\D/g, '') || r.min; fuellung();
    r.addEventListener('input', function () {
      zahl.value = r.value; fuellung();
      zahl.dispatchEvent(new Event('input', { bubbles: true }));
      zahl.dispatchEvent(new Event('change', { bubbles: true }));
    });
    zahl.addEventListener('input', vonZahl);
    zahl.insertAdjacentElement('afterend', r);
  });

  // Ausprobieren-Bereiche: erstes Feld pulsiert, bis jemand etwas anfasst
  document.querySelectorAll('.zd-ausprobieren').forEach(function (box) {
    var erstes = box.querySelector('input:not([type="hidden"]):not([type="range"]), select');
    if (!erstes) return;
    var an = false;
    var stopp = function () { erstes.classList.remove('zd-puls'); };
    box.addEventListener('pointerdown', stopp, { once: true });
    box.addEventListener('focusin', stopp, { once: true });
    if ('IntersectionObserver' in window) {
      var b = new IntersectionObserver(function (e) {
        if (!e[0].isIntersecting || an) return;
        an = true; b.disconnect(); erstes.classList.add('zd-puls');
      }, { threshold: 0.5 });
      b.observe(box);
    }
  });

  // FAQ: Hinweis mit „Alle öffnen“ über jeder Liste, erste Frage offen, wenn keine offen ist
  document.querySelectorAll('.zd-faq').forEach(function (faq) {
    var fragen = Array.prototype.slice.call(faq.querySelectorAll(':scope > details'));
    if (fragen.length < 2) return;
    if (!fragen.some(function (d) { return d.open; })) fragen[0].open = true;
    var zeile = document.createElement('div');
    zeile.className = 'zd-faq__hinweis';
    zeile.innerHTML = '<span>Tippen Sie auf eine Frage, um die Antwort zu sehen.</span><button type="button" aria-expanded="false">Alle öffnen</button>';
    var knopf = zeile.querySelector('button');
    var aktualisieren = function () {
      var alle = fragen.every(function (d) { return d.open; });
      knopf.textContent = alle ? 'Alle schließen' : 'Alle öffnen';
      knopf.setAttribute('aria-expanded', alle ? 'true' : 'false');
    };
    knopf.addEventListener('click', function () {
      var alle = fragen.every(function (d) { return d.open; });
      fragen.forEach(function (d) { d.open = !alle; });
      aktualisieren();
    });
    fragen.forEach(function (d) { d.addEventListener('toggle', aktualisieren); });
    faq.parentNode.insertBefore(zeile, faq);
    aktualisieren();
  });

  // Schritte: nacheinander einblenden; Licht folgt der Maus (wie Spotlight-Karten)
  document.querySelectorAll('.zd-schritte').forEach(function (ol) {
    if (!ol.classList.contains('zd-einblenden-gruppe')) ol.classList.add('zd-einblenden-gruppe');
  });
  if (window.matchMedia('(hover: hover)').matches) {
    document.querySelectorAll('.zd-schritt').forEach(function (k) {
      k.addEventListener('pointermove', function (e) {
        var r = k.getBoundingClientRect();
        k.style.setProperty('--mx', (e.clientX - r.left) + 'px');
        k.style.setProperty('--my', (e.clientY - r.top) + 'px');
      });
    });
  }

  // Scroll-Geschichte: Schritt in der Bildmitte markieren
  if ('IntersectionObserver' in window) {
    document.querySelectorAll('.zd-story').forEach(function (story) {
      var schritte = Array.prototype.slice.call(story.querySelectorAll(':scope > .zd-story__schritt'));
      if (schritte[0]) schritte[0].classList.add('ist-aktiv');
      var so = new IntersectionObserver(function (eintraege) {
        eintraege.forEach(function (e) {
          if (!e.isIntersecting) return;
          schritte.forEach(function (s) { s.classList.toggle('ist-aktiv', s === e.target); });
        });
      }, { rootMargin: '-45% 0px -45% 0px' });
      schritte.forEach(function (s) { so.observe(s); });
    });
  }

  // Einblenden und Zähler beim Erreichen des Bildschirms starten
  var gruppen = document.querySelectorAll('.zd-einblenden-gruppe');
  gruppen.forEach(function (g) {
    Array.prototype.forEach.call(g.children, function (kind, i) { kind.style.setProperty('--zd-verzoegerung', Math.min(i, 6) * 90 + 'ms'); });
  });
  var ziele = Array.prototype.slice.call(document.querySelectorAll('.zd-einblenden, .zd-einblenden-gruppe > *, [data-zaehlen]'));
  if (!('IntersectionObserver' in window)) { ziele.forEach(function (el) { el.classList.add('ist-sichtbar'); }); return; }
  var beobachter = new IntersectionObserver(function (eintraege) {
    eintraege.forEach(function (e) {
      if (!e.isIntersecting) return;
      e.target.classList.add('ist-sichtbar');
      if (e.target.hasAttribute('data-zaehlen')) zaehle(e.target);
      beobachter.unobserve(e.target);
    });
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.15 });
  ziele.forEach(function (el) { beobachter.observe(el); });
})();

/* Quellen-Zuordnung (UTM), z. B. für YouTube-Kurzlinks wie zen-day.ai/yt3.
   Liest utm_* aus der aufgerufenen Adresse (auf Danke-Seiten aus der vorherigen Seite derselben Domain).
   Speichert nichts im Browser (kein Cookie, kein Storage).
   1) Formular-Sendungen an Zapier bekommen die Felder utm_source, utm_medium, utm_campaign, utm_content, utm_term angehängt.
   2) Interne Links und Calendly-Links bekommen die Werte beim Klick mit, damit auch die gebuchte Demo zugeordnet werden kann. */
(function () {
  var KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term'];
  var lies = function (suche) {
    var p = new URLSearchParams(suche || ''), o = {}, n = 0;
    KEYS.forEach(function (k) { var v = p.get(k); if (v) { o[k] = v.slice(0, 100); n++; } });
    return n ? o : null;
  };
  var utm = lies(location.search);
  if (!utm && document.referrer) {
    try { var r = new URL(document.referrer); if (r.origin === location.origin) utm = lies(r.search); } catch (e) {}
  }
  if (!utm) return;
  window.zdUtm = utm;

  var anhaengen = function (b) {
    Object.keys(utm).forEach(function (k) { if (!b.has(k)) b.append(k, utm[k]); });
  };
  var original = window.fetch;
  if (original) {
    window.fetch = function (eingabe, init) {
      try {
        var url = typeof eingabe === 'string' ? eingabe : (eingabe && eingabe.url) || '';
        if (url.indexOf('hooks.zapier.com') > -1 && init && init.body) {
          var b = init.body;
          if ((typeof FormData !== 'undefined' && b instanceof FormData) || b instanceof URLSearchParams) anhaengen(b);
          else if (typeof b === 'string') {
            try { var j = JSON.parse(b); Object.keys(utm).forEach(function (k) { if (!(k in j)) j[k] = utm[k]; }); init.body = JSON.stringify(j); }
            catch (e) { var sp = new URLSearchParams(b); anhaengen(sp); init.body = sp.toString(); }
          }
        }
      } catch (e) {}
      return original.apply(this, arguments);
    };
  }

  document.addEventListener('click', function (e) {
    var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
    if (!a) return;
    try {
      var ziel = new URL(a.href, location.href);
      var intern = ziel.origin === location.origin, calendly = /(^|\.)calendly\.com$/.test(ziel.hostname);
      if (!intern && !calendly) return;
      if (intern && ziel.pathname === location.pathname && ziel.hash) return;
      var geaendert = false;
      Object.keys(utm).forEach(function (k) { if (!ziel.searchParams.has(k)) { ziel.searchParams.set(k, utm[k]); geaendert = true; } });
      if (geaendert) a.href = ziel.toString();
    } catch (err) {}
  }, true);
})();

/* ---- Animierte Beispielansicht (ab zenday.js 0.10.0) ----
   zdGeschichte(app, schritte): app = .zd-app, schritte = [{ t: ms, zeile: i, dran, fertig,
   badge: [text, farbe], klein: text, wert: [text, '64%'], kopf: [text, farbe] }, …].
   Läuft nur, solange die Ansicht im Bild und der Tab sichtbar ist; nicht bei reduzierter Bewegung. */
window.zdGeschichte = function (app, schritte) {
  if (!app || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  var inhalt = app.querySelector('.zd-app__inhalt');
  var kopfBadge = app.querySelector('.zd-app__kopf .zd-badge');
  var original = inhalt.innerHTML, kopfOriginal = kopfBadge ? kopfBadge.outerHTML : null;
  app.classList.add('zd-geschichte');
  if (!app.getAttribute('role')) app.setAttribute('role', 'img');
  inhalt.setAttribute('aria-hidden', 'true');
  var timer = [], laeuft = false, sichtbar = false;
  var setzeBadge = function (b, x) { if (b) { b.textContent = x[0]; b.className = 'zd-badge' + (x[1] ? ' zd-badge--' + x[1] : ''); } };
  var tu = function (s) {
    var z = typeof s.zeile === 'number' ? inhalt.querySelectorAll('.zd-app-zeile')[s.zeile] : null;
    if (z && s.dran) z.classList.add('ist-dran');
    if (z && s.fertig) {
      z.classList.remove('ist-dran'); z.classList.add('zd-app-zeile--fertig');
      var h = z.querySelector('.zd-haken'); if (h) h.classList.add('zd-haken--fertig');
    }
    if (z && s.ende) z.classList.remove('ist-dran');
    if (z && s.badge) setzeBadge(z.querySelector('.zd-badge'), s.badge);
    if (z && s.klein) { var k = z.querySelector('small'); if (k) k.textContent = s.klein; }
    if (s.wert) {
      var w = inhalt.querySelector('.fortschritt__zeile span:last-child'); if (w) w.textContent = s.wert[0];
      var bal = inhalt.querySelector('.zd-balken span'); if (bal) bal.style.setProperty('--wert', s.wert[1]);
    }
    if (s.kopf) setzeBadge(kopfBadge, s.kopf);
  };
  var zuruecksetzen = function () {
    inhalt.innerHTML = original;
    if (kopfOriginal) { var neu = document.createElement('span'); neu.innerHTML = kopfOriginal; var n = neu.firstChild; kopfBadge.replaceWith(n); kopfBadge = n; }
  };
  var ende = schritte.reduce(function (m, s) { return Math.max(m, s.t); }, 0) + 4000;
  var runde = function () {
    schritte.forEach(function (s) { timer.push(setTimeout(function () { tu(s); }, s.t)); });
    timer.push(setTimeout(function () { app.classList.add('ist-reset'); }, ende));
    timer.push(setTimeout(function () { zuruecksetzen(); app.classList.remove('ist-reset'); }, ende + 600));
    timer.push(setTimeout(runde, ende + 1500));
  };
  var anhalten = function () { timer.forEach(clearTimeout); timer = []; if (laeuft) zuruecksetzen(); laeuft = false; app.classList.remove('ist-lebendig', 'ist-reset'); };
  var los = function () { if (laeuft || !sichtbar || document.hidden) return; laeuft = true; app.classList.add('ist-lebendig'); runde(); };
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (e) { sichtbar = e[0].isIntersecting; if (sichtbar) los(); else anhalten(); }, { threshold: 0.3 }).observe(app);
  }
  document.addEventListener('visibilitychange', function () { if (document.hidden) anhalten(); else los(); });
};

/* ---- Fächer und Glossar (ab zenday.js 0.11.0) ---- */
(function () {
  // Fächer: der Streifen unter der Maus (oder mit Tastaturfokus) klappt auf
  document.querySelectorAll('.zd-faecher').forEach(function (leiste) {
    var faecher = Array.prototype.slice.call(leiste.querySelectorAll('.zd-faecher__fach'));
    var waehle = function (f) { faecher.forEach(function (x) { x.classList.toggle('ist-aktiv', x === f); }); };
    faecher.forEach(function (f) {
      f.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') waehle(f); });
      f.addEventListener('focus', function () { waehle(f); });
    });
  });

  // Glossar: Fachbegriffe im Fließtext bekommen beim ersten Vorkommen je Seite eine Erklärung.
  // Abschalten für eine Seite: <body data-kein-glossar>. Für einen Bereich: data-kein-glossar am Element.
  var GLOSSAR = [
    ['Konstanzprüfung', /Konstanzprüfung(en)?/, 'Regelmäßige Prüfung, ob ein Röntgengerät bei gleicher Dosis gleichbleibend gute Bilder liefert.'],
    ['Chargenfreigabe', /Chargenfreigabe(n)?/, 'Dokumentierte Bestätigung, dass ein Aufbereitungsdurchgang erfolgreich war und die Instrumente verwendet werden dürfen.'],
    ['Thermodesinfektor', /Thermodesinfektor(s|en)?/, 'Reinigungs- und Desinfektionsgerät (RDG), das Instrumente maschinell reinigt und desinfiziert.'],
    ['Validierung', /Validierung(en)?/, 'Nachweis, dass ein Aufbereitungsprozess, etwa im Sterilisator, dauerhaft das geforderte Ergebnis liefert.'],
    ['Gefährdungsbeurteilung', /Gefährdungsbeurteilung(en)?/, 'Vom Arbeitsschutzgesetz verlangte Bewertung, welche Gefahren an einem Arbeitsplatz bestehen und wie das Team davor geschützt wird.'],
    ['Praxisbegehung', /Praxisbegehung(en)?/, 'Kontrolle der Praxis durch eine Behörde, zum Beispiel das Gesundheitsamt oder die Gewerbeaufsicht.'],
    ['DGUV Vorschrift 3', /DGUV Vorschrift 3/, 'Unfallverhütungsvorschrift zur regelmäßigen Prüfung elektrischer Anlagen und Geräte.'],
    ['Bowie-Dick-Test', /Bowie-Dick-Tests?/, 'Test, der zeigt, ob der Dampf im Sterilisator die Beladung vollständig durchdringt.'],
    ['Medizinproduktebuch', /Medizinproduktebuch/, 'Dokumentation zu bestimmten Medizinprodukten: Einweisungen, Prüfungen und Störungen.'],
    ['Bestandsverzeichnis', /Bestandsverzeichnis(se)?/, 'Liste der aktiven Medizinprodukte der Praxis, unter anderem mit Typ, Seriennummer und Standort.'],
    ['Pflichtunterweisung', /Pflichtunterweisung(en)?/, 'Vorgeschriebene, meist jährliche Unterweisung des Teams, etwa zu Hygiene, Arbeitsschutz und Datenschutz.'],
    ['Semikritische Medizinprodukte', /semikritische[rnms]? Medizinprodukte?/, 'Medizinprodukte, die mit Schleimhaut oder krankhaft veränderter Haut in Berührung kommen.']
  ];
  var haupt = document.querySelector('main');
  if (!haupt || document.body.hasAttribute('data-kein-glossar')) return;
  var SPERRE = 'a, button, summary, label, h1, h2, h3, h4, nav, form, figure, script, style, .zd-app, .zd-badge, .zd-laufband, .zd-begriff, .zd-faq__hinweis, .zd-eyebrow, [data-kein-glossar], [contenteditable]';
  // Begriffe, um die es auf der Seite selbst geht (stehen in der Hauptüberschrift), nicht erklären
  var h1 = (document.querySelector('h1') || {}).textContent || '';
  var offen = GLOSSAR.filter(function (g) { return !g[1].test(h1); }), nr = 0;
  var knoten = [], walker = document.createTreeWalker(haupt, NodeFilter.SHOW_TEXT, null);
  while (walker.nextNode()) knoten.push(walker.currentNode);
  knoten.forEach(function (t) {
    if (!offen.length || !t.nodeValue || t.nodeValue.length < 8) return;
    var eltern = t.parentElement;
    if (!eltern || !eltern.closest('p, li') || eltern.closest(SPERRE)) return;
    for (var i = 0; i < offen.length; i++) {
      var m = offen[i][1].exec(t.nodeValue);
      if (!m) continue;
      var rest = t.splitText(m.index); rest.splitText(m[0].length);
      var span = document.createElement('span'), info = document.createElement('span'), id = 'zd-begriff-' + (++nr);
      span.className = 'zd-begriff'; span.tabIndex = 0; span.setAttribute('aria-describedby', id);
      info.className = 'zd-begriff__info'; info.id = id; info.setAttribute('role', 'tooltip');
      var titel = document.createElement('b'); titel.textContent = offen[i][0];
      info.appendChild(titel); info.appendChild(document.createTextNode(offen[i][2]));
      rest.parentNode.replaceChild(span, rest); span.appendChild(rest); span.appendChild(info);
      offen.splice(i, 1);
      return;
    }
  });
  var zu = function () { document.querySelectorAll('.zd-begriff.ist-offen').forEach(function (b) { b.classList.remove('ist-offen'); }); };
  var auf = function (b) {
    if (b.classList.contains('ist-offen')) return;
    zu(); b.classList.add('ist-offen');
    var info = b.lastElementChild; info.style.setProperty('--_x', '0px');
    var r = info.getBoundingClientRect(), rand = 12, x = 0;
    if (r.left < rand) x = rand - r.left; else if (r.right > window.innerWidth - rand) x = window.innerWidth - rand - r.right;
    info.style.setProperty('--_x', x + 'px');
  };
  document.querySelectorAll('.zd-begriff').forEach(function (b) {
    b.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') auf(b); });
    b.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse' && document.activeElement !== b) zu(); });
    b.addEventListener('focus', function () { auf(b); });
    b.addEventListener('blur', zu);
    b.addEventListener('click', function (e) { e.stopPropagation(); if (b.classList.contains('ist-offen') && e.detail && !b.matches(':hover')) zu(); else auf(b); });
  });
  document.addEventListener('click', zu);
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') zu(); });
})();

/* ---- Begrüßung nach Tageszeit und Scroll-Fortschritt (ab zenday.js 0.12.0) ---- */
(function () {
  // <span data-gruss>Guten Tag</span> → Guten Morgen / Guten Tag / Guten Abend nach Uhrzeit des Besuchers
  var h = new Date().getHours();
  var gruss = h >= 5 && h < 11 ? 'Guten Morgen' : h >= 11 && h < 17 ? 'Guten Tag' : 'Guten Abend';
  document.querySelectorAll('[data-gruss]').forEach(function (el) { el.textContent = gruss; });

  // [data-scroll-fortschritt]: setzt --p von 0 auf 1, während das Element durch den Bildschirm läuft
  var ziele = Array.prototype.slice.call(document.querySelectorAll('[data-scroll-fortschritt]'));
  if (!ziele.length) return;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;   // bleibt beim Endzustand (--p: 1 aus dem CSS)
  var wartet = false;
  var rechnen = function () {
    wartet = false;
    var vh = window.innerHeight;
    ziele.forEach(function (el) {
      var r = el.getBoundingClientRect();
      var mitte = r.top + r.height / 2;
      var p = (vh * 0.72 - mitte) / (vh * 0.32);   // 0, sobald das Element ganz im Bild ist; 1 kurz über der Mitte
      el.style.setProperty('--p', Math.max(0, Math.min(1, p)).toFixed(3));
    });
  };
  var anstossen = function () { if (!wartet) { wartet = true; requestAnimationFrame(rechnen); } };
  window.addEventListener('scroll', anstossen, { passive: true });
  window.addEventListener('resize', anstossen);
  rechnen();
})();

/* ---- CTA-Leiste ohne Doppelung (ab zenday.js 0.12.2) ----
   Die feste Leiste am unteren Rand verschwindet, solange ein Haupt-Button der Seite im Bild ist. */
(function () {
  var leiste = document.querySelector('.zd-cta-leiste');
  if (!leiste || !('IntersectionObserver' in window)) return;
  var knoepfe = Array.prototype.slice.call(document.querySelectorAll('main .zd-btn--primaer'));
  if (!knoepfe.length) return;
  var sichtbar = new Set();
  var beob = new IntersectionObserver(function (eintraege) {
    eintraege.forEach(function (e) { if (e.isIntersecting) sichtbar.add(e.target); else sichtbar.delete(e.target); });
    leiste.classList.toggle('zd-cta-leiste--weg', sichtbar.size > 0);
  }, { rootMargin: '0px 0px -90px 0px' });
  knoepfe.forEach(function (k) { beob.observe(k); });
})();

