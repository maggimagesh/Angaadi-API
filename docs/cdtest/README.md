# Change detection test site (`/cdtest`)

Public test pages for checking a web-page change-detection tool. Every page has
one fixed URL for its whole life. Its content is switched between versions only
through the admin API, and a request log shows which version each request got.

**Base URL:** `https://angaadi.dev/cdtest/` (index page linking every test page)

## How it is built

- The pages are served by the existing **Angaadi-API** Next.js app on Vercel:
  route `pages/api/cdtest/[[...path]].ts`, code in `src/cdtest/`.
- **Angaadi-UI** (angaadi.dev) forwards `/cdtest` and `/cdtest/*` to it with external
  rewrites in its `vercel.json`, placed before the SPA catch-all. The public URL stays
  `https://angaadi.dev/cdtest/<page>`. Nothing else in either app changed.
- Pages are rendered on the server as plain HTML from `(page, version)` only, so two
  requests for the same version are byte-identical (except `tick`).
- Every test page response sends `Content-Type: text/html; charset=utf-8` and
  `Cache-Control: no-store, max-age=0`, and the rewrite has caching turned off, so
  Vercel's CDN never caches them.
- State (current version per page, the `tick` counter) and the request log live in
  the Angaadi Supabase Postgres database, schema `cdtest` (tables `page_state`,
  `counter`, `request_log`), so they are shared by all instances and survive
  restarts. The API reaches them through its existing Prisma client and
  `DATABASE_URL`; no extra database setting is needed.
- `robots.txt` on angaadi.dev has `Allow: /cdtest/`.
- The log keeps the newest 50,000 requests.
- The Fly.io webhook host (webhooks.angaadi.dev) is not involved; it only changes
  when you deploy it yourself.

## Environment variable (Vercel project `angaadi-api`)

| Name | What it is |
|---|---|
| `CDTEST_ADMIN_TOKEN` | Bearer token for the admin API. Pick any long random string. |

### Setting `CDTEST_ADMIN_TOKEN`

1. Make a token, for example: `openssl rand -hex 32`
2. Vercel dashboard → project **angaadi-api** → **Settings** → **Environment Variables**
   → **Add New**: Key `CDTEST_ADMIN_TOKEN`, Value your token, Environments
   **Production** (and Preview if you want it there), mark it **Sensitive**, **Save**.
3. Redeploy so the function picks it up: **Deployments** → latest production
   deployment → **⋯** → **Redeploy**.

With the Vercel CLI instead (run inside the Angaadi-API folder):
`vercel env add CDTEST_ADMIN_TOKEN production --sensitive`, paste the token when
asked, then redeploy.

If the variable is missing, every admin call answers 401 with a hint saying so.

## Pages and versions

Product pages use the BASE list (Wireless Mouse $25.00 In stock, Mechanical Keyboard
$89.00 In stock, USB Hub $19.50 Out of stock, Laptop Stand $34.99 In stock, Webcam HD
$49.00 In stock) in `<table id="products">` with cells `td.name`, `td.price`, `td.stock`.
Title is "Store catalog – &lt;page&gt;" unless noted. Every page starts at `v1`.

| Page | v1 | v2 (v3) |
|---|---|---|
| `static` | BASE | none, never changes |
| `price` | BASE | Mechanical Keyboard $89.00 → $79.00 |
| `stock` | BASE | Webcam HD In stock → Out of stock |
| `add` | BASE | adds Bluetooth Speaker, $39.00, In stock at the end |
| `remove` | BASE | USB Hub row removed |
| `rename` | BASE | Webcam HD → Webcam Full HD |
| `reorder` | BASE | same 5 rows, reverse order |
| `spaces` | BASE | same visible text; extra spaces in cells, a source newline inside "Mechanical Keyboard", other indentation |
| `gone` | BASE | HTTP 404, short "Not found" page |
| `err500` | BASE | HTTP 500, short "Server error" page |
| `slow` | BASE | BASE content after a 90 second delay |
| `empty` | BASE | HTTP 200, one row `<td colspan="3">No products available</td>` |
| `redirect` | BASE | HTTP 301 to `/cdtest/price` |
| `auth` | BASE | HTTP 401 with `WWW-Authenticate: Basic realm="cdtest"` |
| `dup` | USB-C Cable $9.99; Wireless Mouse $25.00; USB-C Cable $14.99 | first USB-C Cable → $11.99 |
| `money` | BASE with Mechanical Keyboard "$1,299.00" | v2 "$1299" (same value), v3 "$1,299.50" (real change) |
| `superscript` | "Water tank TX-1 specification", `<table id="specs">` Property/Value: Capacity "10³ litres", Height "2 m", Material "Steel" | Capacity "103 litres" |
| `fullwidth` | like `superscript`, Capacity "１２３ litres" | Capacity "123 litres" |
| `unicode` | BASE with names வயர்லெஸ் மவுஸ், メカニカルキーボード, Clé USB, Laptop Stand, Webcam HD | メカニカルキーボード $89.00 → $79.00 |
| `large` | 200 rows Product 001…200, price $10.00 + n cents, all In stock | only Product 137 → $99.99 |
| `js-render` | empty `<tbody>` filled by an inline script after DOMContentLoaded with BASE | same script, Laptop Stand $29.99 |
| `tick` | one row "Visitor counter" with a count that goes up by 1 on every GET (HEAD and admin calls don't count) | no versions; `reset` sets it to 0 |

## Admin API

Every call needs `Authorization: Bearer $CDTEST_ADMIN_TOKEN`. Without it (or with a
wrong one) the answer is 401.

```bash
export CDT=https://angaadi.dev/cdtest
export TOKEN='your token'

# Current version of every page
curl -s -H "Authorization: Bearer $TOKEN" $CDT/_admin/state

# Switch one page (400 for an unknown page or version)
curl -s -X POST -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"page":"price","version":"v2"}' $CDT/_admin/state

# Everything back to v1, tick counter back to 0 (the log is kept)
curl -s -X POST -H "Authorization: Bearer $TOKEN" $CDT/_admin/reset

# Latest requests for one page, newest first (limit up to 1000; leave out page for all pages)
curl -s -H "Authorization: Bearer $TOKEN" "$CDT/_admin/log?page=price&limit=50"
```

A log entry looks like:

```json
{"timestamp":"2026-12-17T07:04:19.702Z","page":"price","version":"v2","status":200,
 "method":"GET","client_ip":"203.0.113.7","user_agent":"MyCrawler/1.0"}
```

For `tick`, `version` holds the count that request saw, like `count=12`. For `slow`,
a request is logged when it arrives, before the 90 second wait.

**Admin page:** `https://angaadi.dev/cdtest/_admin` shows each page, its current
version and buttons to switch it, plus the log. The page holds no data itself: paste
the token once and it is kept for that browser tab only.

## Quick checks

```bash
curl -sI $CDT/price                                   # 200, text/html; charset=utf-8, no-store
curl -s $CDT/price | sha256sum; curl -s $CDT/price | sha256sum   # identical
```
