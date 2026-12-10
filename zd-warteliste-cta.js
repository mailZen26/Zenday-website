/* zd-warteliste-cta.js — Wartelisten-CTA zenday 2.0 für E-Book- und Mini-App-Seiten (Version 1.0)

   1. Ankündigungsleiste oben (wie auf der Startseite), Link zur Warteliste, für die Sitzung schließbar.
   2. Ein-Klick-Warteliste nach dem Opt-in:
      - Merkt sich beim Absenden eines Lead-Formulars Vorname, E-Mail, Telefon und Rolle
        in sessionStorage (nur dieser Tab, wird beim Schließen gelöscht).
      - E-Book-Danke-Seiten (/ebooks/<thema>/danke/): Karte unter dem Hero.
      - Mini-Apps (/learning-lab/mini-apps/<app>/): kleine Einblendung nach dem Freischalten.
      - Ein Klick auf „Ja, Platz sichern“ trägt die Person auf die Warteliste ein
        (gleicher Zapier-Workflow wie die Startseite). Ohne gespeicherte Daten: Link zur Warteliste.

   Einbinden: <script src="/zd-warteliste-cta.js?v=1.0" defer></script> */
(function () {
  'use strict';

  var ENDPOINT = 'https://hooks.zapier.com/hooks/catch/5504389/wtUb5ebMG1q4iShm/'; // wie warteliste.js
  var WL_URL = '/#warteliste';
  var K_DATEN = 'zd-wl-daten', K_STATUS = 'zd-wl-status', K_LEISTE = 'zd-ki-leiste', K_NEIN = 'zd-wl-nein';
  var pfad = location.pathname;
  var mEbook = pfad.match(/^\/ebooks\/([^\/]+)\/(danke\/)?/);
  var mApp = pfad.match(/^\/learning-lab\/mini-apps\/([^\/]+)\//);
  var quelle = mEbook ? 'ebook-' + mEbook[1] : mApp ? 'mini-app-' + mApp[1] : 'website';

  function lesen(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
  function schreiben(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} }
  function daten() { try { return JSON.parse(lesen(K_DATEN) || 'null'); } catch (e) { return null; } }
  function eingetragen() { return lesen(K_STATUS) === 'eingetragen'; }
  function esc(s) { return String(s || '').replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  /* ---------- Styles ---------- */
  var CSS = '' +
    '.zdwl__box{display:grid;gap:var(--zd-s-6);padding:var(--zd-s-6);border-radius:var(--zd-radius-l);background:var(--zd-weiss);border:1px solid var(--zd-linie);box-shadow:var(--zd-schatten-l)}' +
    '@media (min-width:860px){.zdwl__box{grid-template-columns:minmax(0,1.3fr) minmax(0,.7fr);align-items:center;padding:var(--zd-s-7)}}' +
    '.zdwl__video{width:100%;max-width:320px;margin-inline:auto;border-radius:var(--zd-radius-l);overflow:hidden;border:1px solid var(--zd-linie);background:var(--zd-linie);aspect-ratio:4/5}' +
    '.zdwl__video video{display:block;width:100%;height:100%;object-fit:cover}' +
    '.zdwl__aktion{display:flex;flex-wrap:wrap;gap:var(--zd-s-3);align-items:center}' +
    '.zdwl__ok{display:flex;gap:var(--zd-s-2);align-items:center;color:#128c82;font-weight:600;margin:0}' +
    '.zdwl-pop{position:fixed;right:24px;bottom:24px;z-index:900;width:min(390px,calc(100vw - 24px));background:var(--zd-weiss);border:1px solid var(--zd-linie);border-radius:var(--zd-radius-l);box-shadow:var(--zd-schatten-l);padding:var(--zd-s-5);transform:translateY(16px);opacity:0;transition:transform .35s ease,opacity .35s ease}' +
    '.zdwl-pop.ist-da{transform:none;opacity:1}' +
    '.zdwl-pop h2{font-size:var(--zd-fs-h4,1.15rem);line-height:1.25;margin:0 36px var(--zd-s-2) 0}' +
    '.zdwl-pop p{margin:0 0 var(--zd-s-3)}' +
    '.zdwl-pop__zu{position:absolute;top:6px;right:6px;width:44px;height:44px;border:0;background:none;font-size:1.5rem;line-height:1;color:var(--zd-text-leise);cursor:pointer}' +
    '@media (max-width:639px){.zdwl-pop{right:12px;left:12px;width:auto;bottom:calc(12px + env(safe-area-inset-bottom))}.zd-mit-cta-leiste .zdwl-pop{bottom:calc(88px + env(safe-area-inset-bottom))}}' +
    '@media (prefers-reduced-motion:reduce){.zdwl-pop{transition:none}}';
  var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);

  /* ---------- 1. Ankündigungsleiste ---------- */
  if (!document.querySelector('.zd-ankuendigung') && lesen(K_LEISTE) !== 'zu') {
    var leiste = document.createElement('div');
    leiste.className = 'zd-ankuendigung';
    leiste.innerHTML = '<div class="zd-container zd-ankuendigung__innen">' +
      '<p><span class="zd-ankuendigung__neu">Neu</span><strong>zenday 2.0 startet im März 2027</strong>' +
      '<span class="zd-ankuendigung__lang">: Die ersten 20 Praxen erhalten 20 % auf die Jahresgebühr</span>. ' +
      '<a href="' + WL_URL + '" data-wl-link>Zur Warteliste</a></p>' +
      '<button type="button" data-schliessen aria-label="Hinweis schließen">×</button></div>';
    var skip = document.querySelector('.zd-skip-link');
    if (skip && skip.parentNode === document.body) skip.insertAdjacentElement('afterend', leiste);
    else document.body.insertBefore(leiste, document.body.firstChild);
    leiste.querySelector('[data-schliessen]').addEventListener('click', function () {
      leiste.hidden = true; schreiben(K_LEISTE, 'zu');
    });
  }

  /* ---------- Daten aus Lead-Formularen merken ---------- */
  document.addEventListener('submit', function (ev) {
    var f = ev.target;
    if (!f || f.tagName !== 'FORM' || f.hasAttribute('data-warteliste')) return;
    var email = f.querySelector('[name=email]');
    if (!email || !email.value) return;
    var wert = function (n) { var el = f.querySelector('[name="' + n + '"]'); return el ? el.value.trim() : ''; };
    var check = function (n) { var el = f.querySelector('[name="' + n + '"]'); return !!(el && el.checked); };
    schreiben(K_DATEN, JSON.stringify({
      vorname: wert('vorname'), email: email.value.trim(), telefon: wert('telefon'), rolle: wert('rolle'),
      consent: (check('consent') || check('tipps')) ? 'ja' : 'nein'
    }));
    if (check('warteliste_ki')) schreiben(K_STATUS, 'eingetragen');
    if (mApp) setTimeout(function () { if (!fehlerSichtbar(f)) einblenden(); }, 3000);
  }, true);

  function fehlerSichtbar(f) {
    var els = f.querySelectorAll('[role=alert],[data-fehler],.zd-feld__fehler');
    for (var i = 0; i < els.length; i++) {
      var e = els[i];
      if (!e.hidden && e.offsetParent !== null && e.textContent.trim()) return true;
    }
    return false;
  }

  /* ---------- Eintragen ---------- */
  function eintragen(d) {
    var p = new URLSearchParams(location.search);
    var data = new URLSearchParams();
    data.set('vorname', d.vorname || ''); data.set('email', d.email || '');
    data.set('telefon', d.telefon || ''); data.set('rolle', d.rolle || '');
    data.set('bestandskunde', 'nein'); data.set('consent', d.consent || 'nein');
    data.set('produkt', 'ki-teamassistenz'); data.set('persona', 'alle');
    data.set('angebot', 'zenday-2-0-early-bird'); data.set('eintrag', 'ein-klick');
    data.set('quelle', quelle);
    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content'].forEach(function (k) { data.set(k, p.get(k) || ''); });
    data.set('seite', pfad); data.set('zeitstempel', new Date().toISOString());
    return fetch(ENDPOINT, { method: 'POST', body: data }).then(function (r) {
      if (!r.ok) throw new Error('Status ' + r.status);
      schreiben(K_STATUS, 'eingetragen');
      if (typeof window.fbq === 'function') window.fbq('trackCustom', 'Warteliste', { content_name: quelle });
    });
  }

  var HAKEN = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var OK_TEXT = 'Danke! Sie stehen auf der Warteliste für zenday 2.0. Wir melden uns vor dem Start.';
  var FEHLER_TEXT = 'Das hat leider nicht geklappt. Bitte versuchen Sie es erneut oder nutzen Sie die <a href="' + WL_URL + '">Warteliste auf der Startseite</a>.';

  function knopfVerdrahten(root, d, nachher) {
    var btn = root.querySelector('[data-wl-ja]'), status = root.querySelector('[data-wl-status]');
    if (!btn) return;
    btn.addEventListener('click', function () {
      btn.disabled = true; btn.textContent = 'Wird eingetragen …'; status.innerHTML = '';
      eintragen(d).then(function () {
        root.querySelector('[data-wl-aktion]').innerHTML = '<p class="zdwl__ok" role="status">' + HAKEN + '<span>' + OK_TEXT + '</span></p>';
        if (nachher) nachher();
      }).catch(function () {
        btn.disabled = false; btn.textContent = 'Ja, Platz sichern';
        status.innerHTML = FEHLER_TEXT;
      });
    });
  }

  function aktionHtml(d) {
    if (eingetragen()) return '<p class="zdwl__ok" role="status">' + HAKEN + '<span>Sie stehen bereits auf der Warteliste für zenday 2.0.</span></p>';
    if (d && d.email) return '<div class="zdwl__aktion"><button type="button" class="zd-btn zd-btn--primaer" data-wl-ja>Ja, Platz sichern</button>' +
      '<span data-wl-extra></span></div>' +
      '<p class="zd-klein zd-leise" style="margin-top:var(--zd-s-3)">Wir tragen Sie mit <strong>' + esc(d.email) + '</strong> auf die Warteliste ein. Unverbindlich und kostenlos. ' +
      '<a href="https://www.zen-day.ai/datenschutz" target="_blank" rel="noopener">Datenschutz</a></p>' +
      '<p class="zd-klein" data-wl-status role="alert"></p>';
    return '<div class="zdwl__aktion"><a class="zd-btn zd-btn--primaer" href="' + WL_URL + '">Zur Warteliste</a></div>';
  }

  /* ---------- 2a. Karte auf E-Book-Danke-Seiten ---------- */
  if (mEbook && mEbook[2]) {
    var d = daten();
    var sek = document.createElement('section');
    sek.className = 'zd-sektion zd-sektion--weiss zdwl';
    sek.setAttribute('aria-labelledby', 'zdwl-titel');
    sek.innerHTML = '<div class="zd-container"><div class="zdwl__box">' +
      '<div class="zd-stack">' +
        '<span class="zd-badge zd-badge--violett zd-badge--punkt">Neu: zenday 2.0 · Start März 2027</span>' +
        '<h2 class="zd-h3" id="zdwl-titel">Noch eine Sache: Sichern Sie sich 20 % auf zenday 2.0</h2>' +
        '<p>Die ersten 20 Praxen erhalten 20 % auf die Jahresgebühr. zenday 2.0 erinnert Ihr Team von selbst an Prüfungen, Wartungen und Unterweisungen. Bei Fragen hilft der KI-Teamassistent.</p>' +
        '<div data-wl-aktion>' + aktionHtml(d) + '</div>' +
      '</div>' +
      '<div class="zdwl__video"><video muted playsinline loop controls preload="none" poster="/assets/videos/zenday-2-0-poster.jpg" width="864" height="1080" ' +
        'aria-label="Erklärvideo: Das kann zenday 2.0 (88 Sekunden, ohne Ton verständlich, Darstellung beispielhaft)">' +
        '<source src="/assets/videos/zenday-2-0.mp4" type="video/mp4"></video></div>' +
      '</div></div>';
    var hero = document.querySelector('main section');
    if (hero) hero.insertAdjacentElement('afterend', sek); else (document.querySelector('main') || document.body).appendChild(sek);
    knopfVerdrahten(sek, d);
    var v = sek.querySelector('video');
    var ruhig = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if ('IntersectionObserver' in window && !ruhig) {
      new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { var p = v.play(); if (p && p.catch) p.catch(function () {}); } else v.pause(); });
      }, { threshold: 0.5 }).observe(v);
    }
    v.addEventListener('play', function () { if (typeof window.fbq === 'function') window.fbq('trackCustom', 'VideoStart', { content_name: 'zenday-2-0-' + quelle }); }, { once: true });
  }

  /* ---------- 2b. Einblendung in Mini-Apps ---------- */
  var pop = null;
  function einblenden() {
    var d = daten();
    if (pop || !d || !d.email || eingetragen() || lesen(K_NEIN) === '1') return;
    var cookie = document.querySelector('.zd-cookie');
    if (cookie && !cookie.hidden && cookie.getClientRects().length) { setTimeout(einblenden, 800); return; } // erst nach der Cookie-Abfrage
    pop = document.createElement('div');
    pop.className = 'zdwl-pop';
    pop.setAttribute('role', 'dialog'); pop.setAttribute('aria-labelledby', 'zdwl-pop-titel');
    pop.innerHTML = '<button type="button" class="zdwl-pop__zu" aria-label="Schließen" data-wl-nein>×</button>' +
      '<span class="zd-badge zd-badge--violett zd-badge--punkt">Neu: zenday 2.0</span>' +
      '<h2 id="zdwl-pop-titel" style="margin-top:var(--zd-s-3)">Noch eine Sache: 20 % auf zenday 2.0</h2>' +
      '<p>Die ersten 20 Praxen erhalten 20 % auf die Jahresgebühr. Start im März 2027.</p>' +
      '<div data-wl-aktion>' + aktionHtml(d) + '</div>';
    document.body.appendChild(pop);
    var extra = pop.querySelector('[data-wl-extra]');
    if (extra) extra.outerHTML = '<button type="button" class="zd-btn zd-btn--link" data-wl-nein>Nein danke</button>';
    pop.querySelectorAll('[data-wl-nein]').forEach(function (b) {
      b.addEventListener('click', function () { schreiben(K_NEIN, '1'); schliessen(); });
    });
    knopfVerdrahten(pop, d, function () { setTimeout(schliessen, 5000); });
    requestAnimationFrame(function () { pop.classList.add('ist-da'); });
  }
  function schliessen() {
    if (!pop) return;
    pop.classList.remove('ist-da');
    var p = pop; setTimeout(function () { if (p.parentNode) p.parentNode.removeChild(p); }, 400);
  }
  window.zdWartelisteCta = { einblenden: einblenden };
})();
