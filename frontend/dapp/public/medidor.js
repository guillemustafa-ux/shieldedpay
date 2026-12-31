// Page counter: tells the counter which page was opened, from where, and which link was clicked.
// No cookies and nothing about who you are: it only adds one to a total. To leave yourself out, open any page
// of the site once with ?no-contar; this browser remembers it.
(function () {
  'use strict';
  var API = 'https://agente-consultas.guille-mustafa.workers.dev/page';
  var MARKS = ['tv', 'x', 'li', 'ig', 'pulso', 'web'];
  var OFF = 'medidor:no-contar';
  var query = new URLSearchParams(location.search);
  try {
    if (query.has('no-contar')) localStorage.setItem(OFF, '1');
    if (localStorage.getItem(OFF)) return;
  } catch (e) {
    if (query.has('no-contar')) return;
  }
  if (navigator.webdriver) return;

  function send(body) {
    body.p = location.pathname;
    try {
      // Plain text needs no permission request first, and keepalive survives leaving the page.
      fetch(API, { method: 'POST', body: JSON.stringify(body), keepalive: true, credentials: 'omit' }).catch(function () {});
    } catch (e) { /* a lost count is not worth an error */ }
  }

  function opened(referrer) {
    var from = '';
    try {
      var url = new URL(referrer);
      from = url.protocol + '//' + url.host + url.pathname;
    } catch (e) { /* no referrer */ }
    send({ r: from.slice(0, 300), m: MARKS.filter(function (m) { return query.has(m); })[0] || '', u: (query.get('utm_source') || '').slice(0, 40) });
  }

  // A reload or the back button is the same visit.
  var how = performance.getEntriesByType && performance.getEntriesByType('navigation')[0];
  if (!how || how.type === 'navigate' || how.type === 'prerender') {
    if (document.prerendering) document.addEventListener('prerenderingchange', function () { opened(document.referrer); }, { once: true });
    else opened(document.referrer);
  }

  // Pages that change the address without loading again.
  var path = location.pathname;
  var push = history.pushState;
  history.pushState = function () {
    var result = push.apply(this, arguments);
    if (location.pathname !== path) {
      var before = location.origin + path;
      path = location.pathname;
      opened(before);
    }
    return result;
  };
  addEventListener('popstate', function () { path = location.pathname; });

  function clicked(event) {
    if (event.button > 1 || !(event.target instanceof Element)) return;
    var el = event.target.closest('a[href], [data-medir]');
    if (!el) return;
    var name = el.getAttribute('data-medir');
    if (name) return send({ c: '@' + name });
    var href = el instanceof HTMLAnchorElement ? el.href : '';
    if (!/^(https?|mailto):/.test(href)) return;
    if (href.split('#')[0] === location.href.split('#')[0]) return; // an anchor in this page
    send({ c: /^mailto:/.test(href) ? 'mailto:' : href.split(/[?#]/)[0].slice(0, 300) });
  }
  document.addEventListener('click', clicked, true);
  document.addEventListener('auxclick', clicked, true);
})();
