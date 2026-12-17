// Small admin console for /cdtest. The page itself holds no state: it asks for
// CDTEST_ADMIN_TOKEN, keeps it in sessionStorage for this tab only, and calls
// the JSON admin API with `Authorization: Bearer <token>`.
import { VERSIONED_PAGES, versionsOf } from './pages.js'

const TEMPLATE = `<!DOCTYPE html>
<html lang="en"><head><meta charset="utf-8"><title>cdtest admin</title>
<meta name="robots" content="noindex">
<style>
  :root { color-scheme: light dark; }
  body { margin: 16px; font: 14px/1.5 system-ui, -apple-system, "Segoe UI", Roboto, Arial, sans-serif; }
  table { border-collapse: collapse; margin-top: 12px; }
  th, td { border: 1px solid #8888; padding: 4px 8px; text-align: left; vertical-align: top; }
  td.cur { font-weight: 600; }
  button { margin-right: 4px; }
  button.on { outline: 2px solid #3a7; }
  #msg { margin-left: 8px; }
  pre { font-size: 12px; white-space: pre-wrap; }
</style></head>
<body>
  <h1>cdtest admin</h1>
  <form id="auth"><input id="token" type="password" placeholder="CDTEST_ADMIN_TOKEN" size="40" autocomplete="off">
  <button>Use token</button> <button type="button" id="reset">Reset all to v1</button><span id="msg"></span></form>
  <table id="state"><thead><tr><th>Page</th><th>Current</th><th>Switch to</th><th>Log</th></tr></thead><tbody></tbody></table>
  <h2>Request log <span id="logpage"></span></h2>
  <pre id="log"></pre>
  <script>
  (function () {
    var VERSIONS = __VERSIONS__;
    var tokenKey = 'cdtest-admin-token';
    var msg = document.getElementById('msg');
    function token() { return sessionStorage.getItem(tokenKey) || ''; }
    function api(method, path, body) {
      return fetch('/cdtest/_admin/' + path, {
        method: method,
        headers: Object.assign({ Authorization: 'Bearer ' + token() }, body ? { 'Content-Type': 'application/json' } : {}),
        body: body ? JSON.stringify(body) : undefined,
        cache: 'no-store'
      }).then(function (r) {
        return r.json().then(function (j) { if (!r.ok) throw new Error(r.status + ' ' + (j.error || '')); return j; });
      });
    }
    function show(text) { msg.textContent = text; }
    function render(state) {
      var tbody = document.querySelector('#state tbody');
      tbody.innerHTML = '';
      Object.keys(VERSIONS).forEach(function (page) {
        var tr = document.createElement('tr');
        var a = document.createElement('td'); var link = document.createElement('a');
        link.href = '/cdtest/' + page; link.textContent = page; link.target = '_blank'; a.appendChild(link);
        var b = document.createElement('td'); b.className = 'cur'; b.textContent = state[page] || '-';
        var c = document.createElement('td');
        VERSIONS[page].forEach(function (v) {
          var btn = document.createElement('button'); btn.textContent = v;
          if (state[page] === v) btn.className = 'on';
          btn.onclick = function () {
            api('POST', 'state', { page: page, version: v }).then(load).then(function () { show(page + ' -> ' + v); })
              .catch(function (e) { show(e.message); });
          };
          c.appendChild(btn);
        });
        var d = document.createElement('td'); var lb = document.createElement('button'); lb.textContent = 'show';
        lb.onclick = function () { showLog(page); }; d.appendChild(lb);
        tr.appendChild(a); tr.appendChild(b); tr.appendChild(c); tr.appendChild(d);
        tbody.appendChild(tr);
      });
    }
    function load() { return api('GET', 'state').then(render).catch(function (e) { show(e.message); }); }
    function showLog(page) {
      document.getElementById('logpage').textContent = '(' + page + ')';
      api('GET', 'log?page=' + encodeURIComponent(page) + '&limit=50').then(function (rows) {
        document.getElementById('log').textContent = JSON.stringify(rows, null, 2);
      }).catch(function (e) { show(e.message); });
    }
    document.getElementById('auth').onsubmit = function (e) {
      e.preventDefault();
      sessionStorage.setItem(tokenKey, document.getElementById('token').value.trim());
      document.getElementById('token').value = '';
      load();
    };
    document.getElementById('reset').onclick = function () {
      api('POST', 'reset').then(load).then(function () { show('all pages reset to v1'); }).catch(function (e) { show(e.message); });
    };
    if (token()) load();
  })();
  </script>
</body></html>
`

const versions = Object.fromEntries(VERSIONED_PAGES.map((p) => [p, versionsOf(p)]))
export const ADMIN_HTML = TEMPLATE.replace('__VERSIONS__', JSON.stringify(versions).replace(/</g, '\\u003c'))
