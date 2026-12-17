/*
 * Request handling for the change-detection test site (/cdtest/**).
 * Test pages: GET /cdtest/<page>. Index: GET /cdtest/.
 * Admin API under /cdtest/_admin/* needs `Authorization: Bearer <CDTEST_ADMIN_TOKEN>`.
 * Served by pages/api/cdtest/[[...path]].ts; angaadi.dev forwards /cdtest/* here.
 * See docs/cdtest/README.md.
 */
import { timingSafeEqual, createHash } from 'node:crypto'
import {
  PAGES,
  TICK_PAGE,
  VERSIONED_PAGES,
  versionsOf,
  renderPage,
  renderTick,
  renderNotFound,
  renderIndex,
} from './pages.js'
import * as store from './store.js'
import { ADMIN_HTML } from './adminPage.js'

const HTML_HEADERS = {
  'Content-Type': 'text/html; charset=utf-8',
  'Cache-Control': 'no-store, max-age=0',
}

const JSON_HEADERS = {
  'Content-Type': 'application/json; charset=utf-8',
  'Cache-Control': 'no-store, max-age=0',
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

function send(res, status, headers, body) {
  res.statusCode = status
  for (const [k, v] of Object.entries(headers)) res.setHeader(k, v)
  res.setHeader('Content-Length', Buffer.byteLength(body))
  res.end(body)
}

const sendHtml = (res, status, body, extra = {}) => send(res, status, { ...HTML_HEADERS, ...extra }, body)
const sendJson = (res, status, obj) => send(res, status, JSON_HEADERS, JSON.stringify(obj) + '\n')

// The path below /cdtest/, without leading or trailing slashes. Next.js gives
// the catch-all segments as req.query.path; otherwise it is read from the URL.
function subPath(req) {
  const url = new URL(req.url || '/', 'http://localhost')
  const seg = req.query && req.query.path
  let p
  if (Array.isArray(seg)) p = seg.join('/')
  else if (typeof seg === 'string') p = seg
  else p = url.pathname.replace(/^\/(api\/)?cdtest\/?/, '')
  return { path: p.replace(/^\/+/, '').replace(/\/+$/, ''), url }
}

function clientIp(req) {
  const xff = req.headers['x-forwarded-for']
  if (typeof xff === 'string' && xff.trim()) return xff.split(',')[0].trim()
  const real = req.headers['x-real-ip']
  if (typeof real === 'string' && real) return real
  return req.socket?.remoteAddress || null
}

function userAgent(req) {
  const ua = req.headers['user-agent']
  return typeof ua === 'string' ? ua : null
}

const digest = (s) => createHash('sha256').update(String(s)).digest()

function isAdmin(req) {
  const expected = process.env.CDTEST_ADMIN_TOKEN
  if (!expected) return false
  const header = req.headers.authorization
  if (typeof header !== 'string') return false
  const m = header.match(/^Bearer\s+(.+)$/i)
  if (!m) return false
  return timingSafeEqual(digest(m[1].trim()), digest(expected))
}

async function readBody(req) {
  if (req.body !== undefined && req.body !== null && typeof req.body === 'object' && !Buffer.isBuffer(req.body)) {
    return req.body
  }
  let raw = ''
  if (typeof req.body === 'string') raw = req.body
  else if (Buffer.isBuffer(req.body)) raw = req.body.toString('utf8')
  else {
    raw = await new Promise((resolve, reject) => {
      let data = ''
      req.setEncoding('utf8')
      req.on('data', (c) => {
        data += c
        if (data.length > 10_000) reject(new Error('body too large'))
      })
      req.on('end', () => resolve(data))
      req.on('error', reject)
    })
  }
  if (!raw.trim()) return {}
  return JSON.parse(raw)
}

async function handleAdmin(req, res, rest, url) {
  // The HTML console itself holds no data; it asks for the token and then
  // calls the JSON endpoints below with the Authorization header.
  if (rest === '') {
    if (req.method !== 'GET' && req.method !== 'HEAD') return sendJson(res, 405, { error: 'method not allowed' })
    return sendHtml(res, 200, ADMIN_HTML)
  }

  if (!isAdmin(req)) {
    const hint = process.env.CDTEST_ADMIN_TOKEN ? undefined : 'CDTEST_ADMIN_TOKEN is not set on the server'
    res.setHeader('WWW-Authenticate', 'Bearer realm="cdtest-admin"')
    return sendJson(res, 401, hint ? { error: 'unauthorized', hint } : { error: 'unauthorized' })
  }

  if (rest === 'state') {
    if (req.method === 'GET') {
      const saved = await store.getAllVersions()
      const state = {}
      for (const p of VERSIONED_PAGES) state[p] = saved[p] && PAGES[p][saved[p]] ? saved[p] : 'v1'
      return sendJson(res, 200, state)
    }
    if (req.method === 'POST') {
      let body
      try {
        body = await readBody(req)
      } catch {
        return sendJson(res, 400, { error: 'body must be JSON like {"page":"price","version":"v2"}' })
      }
      const page = body && body.page
      const version = body && body.version
      if (typeof page !== 'string' || !PAGES[page]) {
        return sendJson(res, 400, { error: 'unknown page', page: page ?? null, pages: VERSIONED_PAGES })
      }
      if (typeof version !== 'string' || !PAGES[page][version]) {
        return sendJson(res, 400, { error: 'unknown version', page, version: version ?? null, versions: versionsOf(page) })
      }
      await store.setVersion(page, version)
      return sendJson(res, 200, { ok: true, page, version })
    }
    return sendJson(res, 405, { error: 'method not allowed' })
  }

  if (rest === 'reset') {
    if (req.method !== 'POST') return sendJson(res, 405, { error: 'method not allowed' })
    await store.resetAll()
    return sendJson(res, 200, { ok: true, reset: 'all pages set to v1, tick counter set to 0' })
  }

  if (rest === 'log') {
    if (req.method !== 'GET') return sendJson(res, 405, { error: 'method not allowed' })
    const page = url.searchParams.get('page') || null
    if (page && !PAGES[page] && page !== TICK_PAGE) {
      return sendJson(res, 400, { error: 'unknown page', page })
    }
    let limit = parseInt(url.searchParams.get('limit') || '50', 10)
    if (!Number.isFinite(limit) || limit < 1) limit = 50
    limit = Math.min(limit, 1000)
    return sendJson(res, 200, await store.readLog(page, limit))
  }

  return sendJson(res, 404, { error: 'unknown admin endpoint' })
}

async function handleTick(req, res) {
  const count = req.method === 'GET' ? await store.incrementTick() : await store.readTick()
  await store.logRequest({
    page: TICK_PAGE,
    version: `count=${count}`,
    status: 200,
    method: req.method,
    clientIp: clientIp(req),
    userAgent: userAgent(req),
  })
  return sendHtml(res, 200, renderTick(count))
}

async function handlePage(req, res, page) {
  const version = await store.getVersion(page)
  const served = PAGES[page][version] ? version : 'v1'
  const out = renderPage(page, served)
  // Logged on arrival so a request shows up even if the client gives up on `slow`.
  await store.logRequest({
    page,
    version: served,
    status: out.status,
    method: req.method,
    clientIp: clientIp(req),
    userAgent: userAgent(req),
  })
  if (out.delayMs) await sleep(out.delayMs)
  return sendHtml(res, out.status, out.body, out.headers || {})
}

export async function handle(req, res) {
  const { path, url } = subPath(req)
  try {
    if (path === '_admin' || path.startsWith('_admin/')) {
      return await handleAdmin(req, res, path.slice('_admin'.length).replace(/^\//, ''), url)
    }
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.setHeader('Allow', 'GET, HEAD')
      return sendHtml(res, 405, renderNotFound().replace(/Not found/g, 'Method not allowed'))
    }
    if (path === '') return sendHtml(res, 200, renderIndex())
    if (path === TICK_PAGE) return await handleTick(req, res)
    if (Object.prototype.hasOwnProperty.call(PAGES, path)) return await handlePage(req, res, path)
    return sendHtml(res, 404, renderNotFound())
  } catch (err) {
    console.error('[cdtest]', err)
    if (res.headersSent) return res.end()
    // 503, not 500, so a store failure can't be mistaken for the err500 page.
    return send(res, 503, HTML_HEADERS, '<!DOCTYPE html>\n<html lang="en"><head><meta charset="utf-8"><title>cdtest unavailable</title></head>\n<body>\n  <h1>cdtest state store unavailable</h1>\n</body></html>\n')
  }
}
