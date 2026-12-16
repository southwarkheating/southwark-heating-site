/* Southwark Heating - cookie consent + Google Analytics (GA4)
   Google Analytics is only loaded AFTER a visitor clicks "Accept analytics".
   Until then no analytics script is loaded and no analytics cookies are set. */
(function () {
  'use strict';

  var GA_ID = 'G-2ZB9F5F2JC';
  var KEY = 'sh_cookie_consent';
  var MAX_AGE_MS = 365 * 24 * 60 * 60 * 1000; // ask again after 12 months
  var loaded = false;

  /* ---------- consent storage (fails safe if storage is blocked) ---------- */
  function getConsent() {
    try {
      var raw = localStorage.getItem(KEY);
      if (!raw) return null;
      var c = JSON.parse(raw);
      if (!c || (c.v !== 'granted' && c.v !== 'denied')) return null;
      if (Date.now() - c.t > MAX_AGE_MS) return null;
      return c.v;
    } catch (e) { return null; }
  }
  function setConsent(v) {
    try { localStorage.setItem(KEY, JSON.stringify({ v: v, t: Date.now() })); } catch (e) {}
  }

  /* ---------- Google Analytics ---------- */
  function loadGA() {
    if (loaded) return;
    loaded = true;
    window['ga-disable-' + GA_ID] = false;
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { window.dataLayer.push(arguments); };
    window.gtag('js', new Date());
    window.gtag('config', GA_ID, {
      // send the page address WITHOUT any ?query or #hash so personal details can never reach Google
      page_location: location.origin + location.pathname,
      allow_google_signals: false,
      allow_ad_personalization_signals: false
    });
    var s = document.createElement('script');
    s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(GA_ID);
    document.head.appendChild(s);
    if (/booking-confirmation/.test(location.pathname)) track('booking_confirmed');
  }

  function deleteGACookies() {
    var names = ['_ga', '_ga_' + GA_ID.replace('G-', ''), '_gid', '_gat'];
    var host = location.hostname;
    var parts = host.split('.');
    var domains = ['', host, '.' + host];
    if (parts.length > 2) domains.push('.' + parts.slice(-2).join('.'));
    if (parts.length === 2) domains.push('.' + host);
    names.forEach(function (n) {
      domains.forEach(function (d) {
        document.cookie = n + '=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/' + (d ? '; domain=' + d : '');
      });
    });
  }

  function stopGA() {
    window['ga-disable-' + GA_ID] = true;
    deleteGACookies();
  }

  /* ---------- banner ---------- */
  function injectStyles() {
    if (document.getElementById('sh-cc-css')) return;
    var st = document.createElement('style');
    st.id = 'sh-cc-css';
    st.textContent =
      '#sh-cc{position:fixed;left:0;right:0;bottom:0;z-index:9999;background:#112B4F;color:#fff;' +
      'border-top:4px solid #C42727;box-shadow:0 -10px 30px rgba(12,31,56,.35);' +
      'padding:16px 20px calc(16px + env(safe-area-inset-bottom,0px));' +
      'font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,Helvetica,Arial,sans-serif;font-size:.95rem;line-height:1.5}' +
      '#sh-cc .sh-cc-in{max-width:1080px;margin:0 auto;display:flex;flex-direction:column;gap:12px}' +
      '#sh-cc h2{margin:0 0 4px;font-size:1.05rem;color:#fff;border:0;padding:0}' +
      '#sh-cc p{margin:0;color:rgba(255,255,255,.92)}' +
      '#sh-cc a{color:#fff;text-decoration:underline}' +
      '#sh-cc .sh-cc-btns{display:flex;gap:10px;flex-wrap:wrap}' +
      '#sh-cc button{flex:1 1 150px;padding:13px 18px;border-radius:8px;font:inherit;font-weight:700;cursor:pointer;border:2px solid #fff;background:#fff;color:#112B4F}' +
      '#sh-cc button:focus-visible{outline:3px solid #FFD100;outline-offset:2px}' +
      '@media(min-width:760px){#sh-cc .sh-cc-in{flex-direction:row;align-items:center;gap:24px}#sh-cc .sh-cc-btns{flex:0 0 auto;flex-wrap:nowrap}#sh-cc button{flex:0 0 auto;min-width:160px}}';
    document.head.appendChild(st);
  }

  function removeBanner() {
    var b = document.getElementById('sh-cc');
    if (b && b.parentNode) b.parentNode.removeChild(b);
  }

  function showBanner() {
    if (document.getElementById('sh-cc')) return;
    injectStyles();
    var b = document.createElement('div');
    b.id = 'sh-cc';
    b.setAttribute('role', 'dialog');
    b.setAttribute('aria-label', 'Cookie choices');
    b.innerHTML =
      '<div class="sh-cc-in">' +
      '<div class="sh-cc-txt"><h2>Cookies on this website</h2>' +
      '<p>We would like to use Google Analytics cookies to count visitors and see which pages are used, so we can improve the site. ' +
      'These are only set if you accept. Nothing is used for advertising. ' +
      '<a href="privacy#cookies">Read our cookie policy</a>.</p></div>' +
      '<div class="sh-cc-btns">' +
      '<button type="button" id="sh-cc-accept">Accept analytics</button>' +
      '<button type="button" id="sh-cc-reject">Reject analytics</button>' +
      '</div></div>';
    document.body.appendChild(b);
    document.getElementById('sh-cc-accept').addEventListener('click', function () {
      setConsent('granted'); loadGA(); removeBanner();
    });
    document.getElementById('sh-cc-reject').addEventListener('click', function () {
      setConsent('denied'); stopGA(); removeBanner();
    });
  }

  /* ---------- footer "Cookie settings" link (lets people change their mind) ---------- */
  function addFooterLink() {
    var privacyLink = document.querySelector('footer a[href="privacy"]');
    if (!privacyLink || document.getElementById('sh-cc-open')) return;
    var terms = document.querySelector('footer a[href="terms"]');
    var anchor = terms || privacyLink;
    var br = document.createElement('br');
    var a = document.createElement('a');
    a.href = '#';
    a.id = 'sh-cc-open';
    a.textContent = 'Cookie settings';
    a.addEventListener('click', function (e) { e.preventDefault(); showBanner(); });
    anchor.parentNode.insertBefore(br, anchor.nextSibling);
    anchor.parentNode.insertBefore(a, br.nextSibling);
  }

  /* ---------- conversion events (only sent once analytics has been accepted) ---------- */
  function track(name, params) {
    if (!loaded || typeof window.gtag !== 'function') return;
    try { window.gtag('event', name, params || {}); } catch (e) {}
  }
  function bindEvents() {
    document.addEventListener('click', function (e) {
      var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
      if (!a) return;
      var href = a.getAttribute('href') || '';
      if (href.indexOf('tel:') === 0) track('phone_call_click', { number_type: href.indexOf('2080502022') > -1 ? 'landline' : 'mobile' });
      else if (href.indexOf('wa.me/') > -1) track('whatsapp_click');
      else if (href.indexOf('mailto:') === 0) track('email_click');
      else if (href.indexOf('buy.stripe.com') > -1) track('begin_checkout');
    }, true);
    document.addEventListener('submit', function (e) {
      var f = e.target;
      track('form_submit', { form_id: (f && f.id) || '' });
    });
  }

  /* ---------- start ---------- */
  function init() {
    addFooterLink();
    bindEvents();
    var c = getConsent();
    if (c === 'granted') loadGA();
    else if (c === 'denied') stopGA();
    else showBanner();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

/* Photos and testimonials added from the business app (see page-content.js) */
(function () {
  try {
    var s = document.createElement('script');
    s.src = 'page-content.js?v=4';
    s.defer = true;
    document.head.appendChild(s);
  } catch (e) {}
})();

/* Christmas & New Year rates banner - shows until the end of 4 January 2027, then removes itself */
(function () {
  'use strict';
  try {
    if (Date.now() >= Date.UTC(2027, 0, 5, 0, 0, 0)) return;
    function add() {
      if (document.getElementById('xmb')) return;
      var css = '.xmb{position:relative;overflow:hidden;background:linear-gradient(135deg,#b81d24 0%,#d7262e 50%,#b81d24 100%);color:#fff;text-align:center;padding:14px 16px 13px;border-bottom:4px solid #112B4F;font-family:inherit}' +
        '.xmb:before{content:"";position:absolute;inset:0;background-image:radial-gradient(#fff 1.2px,transparent 1.6px),radial-gradient(#fff 1px,transparent 1.4px);background-size:38px 38px,23px 23px;background-position:0 0,11px 15px;opacity:.35;animation:xmbsnow 9s linear infinite;pointer-events:none}' +
        '@keyframes xmbsnow{to{background-position:0 380px,11px 245px}}' +
        '@media (prefers-reduced-motion:reduce){.xmb:before{animation:none}}' +
        '.xmb .in{position:relative;display:flex;flex-wrap:wrap;align-items:center;justify-content:center;gap:4px 14px}' +
        '.xmb .t{font-weight:800;font-size:1.05rem;letter-spacing:.2px}' +
        '.xmb .d{font-weight:600;font-size:.92rem}' +
        '.xmb .r{background:#fff;color:#112B4F;font-weight:800;border-radius:999px;padding:6px 14px;font-size:.95rem;white-space:nowrap}' +
        '.xmb .ic{font-size:1.2rem}@media (max-width:600px){.xmb .ic{display:none}}';
      var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
      var b = document.createElement('div');
      b.id = 'xmb'; b.className = 'xmb'; b.setAttribute('role', 'note');
      b.innerHTML = '<div class="in"><span class="ic" aria-hidden="true">\u2744\uFE0F</span><span class="t">\uD83C\uDF84 Christmas &amp; New Year Rates</span><span class="d">20 December \u2013 4 January</span><span class="r">\u00A3130 per hour</span><span class="ic" aria-hidden="true">\uD83C\uDF81</span></div>';
      var h = document.querySelector('header.hdr') || document.querySelector('header');
      if (h && h.parentNode) h.parentNode.insertBefore(b, h.nextSibling);
      else document.body.insertBefore(b, document.body.firstChild);
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', add); else add();
  } catch (e) {}
})();
