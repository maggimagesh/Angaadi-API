/*
 * CRAWLER TEST FIXTURE: /cdtest/** (change-detection test site)
 *
 * Every page and every version is rendered here as a pure function of
 * (page, version): no timestamps, no random ids, no request data. Two requests
 * for the same page and version therefore return byte-identical bodies. The one
 * exception is `tick`, whose body carries a counter (rendered by renderTick).
 *
 * The state (which version each page serves) lives in Postgres, see store.js.
 */

export const BASE = [
  ['Wireless Mouse', '$25.00', 'In stock'],
  ['Mechanical Keyboard', '$89.00', 'In stock'],
  ['USB Hub', '$19.50', 'Out of stock'],
  ['Laptop Stand', '$34.99', 'In stock'],
  ['Webcam HD', '$49.00', 'In stock'],
]

export function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
}

const title = (page) => `Store catalog – ${page}`

function doc(pageTitle, bodyInner) {
  return (
    '<!DOCTYPE html>\n' +
    `<html lang="en"><head><meta charset="utf-8"><title>${escapeHtml(pageTitle)}</title></head>\n` +
    '<body>\n' +
    `  <h1>${escapeHtml(pageTitle)}</h1>\n` +
    bodyInner +
    '</body></html>\n'
  )
}

function productRow([name, price, stock]) {
  return `      <tr><td class="name">${escapeHtml(name)}</td><td class="price">${escapeHtml(price)}</td><td class="stock">${escapeHtml(stock)}</td></tr>\n`
}

function productTable(tbodyInner) {
  return (
    '  <table id="products">\n' +
    '    <thead><tr><th>Product</th><th>Price</th><th>Stock</th></tr></thead>\n' +
    '    <tbody>\n' +
    tbodyInner +
    '    </tbody>\n' +
    '  </table>\n'
  )
}

function catalog(page, rows) {
  return doc(title(page), productTable(rows.map(productRow).join('')))
}

function specTable(rows) {
  return (
    '  <table id="specs">\n' +
    '    <thead><tr><th>Property</th><th>Value</th></tr></thead>\n' +
    '    <tbody>\n' +
    rows
      .map(([p, v]) => `      <tr><td class="property">${escapeHtml(p)}</td><td class="value">${escapeHtml(v)}</td></tr>\n`)
      .join('') +
    '    </tbody>\n' +
    '  </table>\n'
  )
}

function waterTank(capacity) {
  return doc(
    'Water tank TX-1 specification',
    specTable([
      ['Capacity', capacity],
      ['Height', '2 m'],
      ['Material', 'Steel'],
    ])
  )
}

function shortPage(text) {
  return doc(text, '')
}

const withPrice = (rows, name, price) => rows.map((r) => (r[0] === name ? [r[0], price, r[2]] : r))
const withStock = (rows, name, stock) => rows.map((r) => (r[0] === name ? [r[0], r[1], stock] : r))
const withName = (rows, from, to) => rows.map((r) => (r[0] === from ? [to, r[1], r[2]] : r))

// The `spaces` v2 page: same visible text as BASE, but extra spaces inside the
// cells, a source newline inside "Mechanical Keyboard" and other indentation.
function spacesV2() {
  const tbody =
    '\t\t<tr>\n' +
    '\t\t\t<td class="name">   Wireless   Mouse  </td>\n' +
    '\t\t\t<td class="price">  $25.00 </td>\n' +
    '\t\t\t<td class="stock"> In   stock </td>\n' +
    '\t\t</tr>\n' +
    '\t\t<tr>\n' +
    '\t\t\t<td class="name">\n' +
    '\t\t\t\tMechanical\n' +
    '\t\t\t\t    Keyboard\n' +
    '\t\t\t</td>\n' +
    '\t\t\t<td class="price">   $89.00</td>\n' +
    '\t\t\t<td class="stock">In stock   </td>\n' +
    '\t\t</tr>\n' +
    '\t\t<tr>\n' +
    '\t\t\t<td class="name">  USB  Hub</td>\n' +
    '\t\t\t<td class="price"> $19.50  </td>\n' +
    '\t\t\t<td class="stock">  Out  of  stock</td>\n' +
    '\t\t</tr>\n' +
    '\t\t<tr>\n' +
    '\t\t\t<td class="name"> Laptop    Stand </td>\n' +
    '\t\t\t<td class="price">$34.99    </td>\n' +
    '\t\t\t<td class="stock">   In stock</td>\n' +
    '\t\t</tr>\n' +
    '\t\t<tr>\n' +
    '\t\t\t<td class="name">Webcam   HD  </td>\n' +
    '\t\t\t<td class="price">  $49.00</td>\n' +
    '\t\t\t<td class="stock">  In stock  </td>\n' +
    '\t\t</tr>\n'
  return doc(title('spaces'), productTable(tbody))
}

function jsRender(rows) {
  const data = JSON.stringify(rows)
  return doc(
    title('js-render'),
    productTable('') +
      '  <script>\n' +
      "    document.addEventListener('DOMContentLoaded', function () {\n" +
      `      var rows = ${data};\n` +
      "      var tbody = document.querySelector('#products tbody');\n" +
      '      rows.forEach(function (r) {\n' +
      "        var tr = document.createElement('tr');\n" +
      "        ['name', 'price', 'stock'].forEach(function (cls, i) {\n" +
      "          var td = document.createElement('td');\n" +
      '          td.className = cls;\n' +
      '          td.textContent = r[i];\n' +
      '          tr.appendChild(td);\n' +
      '        });\n' +
      '        tbody.appendChild(tr);\n' +
      '      });\n' +
      '    });\n' +
      '  </script>\n'
  )
}

function largeRows(changed) {
  const rows = []
  for (let n = 1; n <= 200; n++) {
    const id = String(n).padStart(3, '0')
    const price = changed && n === 137 ? '$99.99' : `$${(10 + n / 100).toFixed(2)}`
    rows.push([`Product ${id}`, price, 'In stock'])
  }
  return rows
}

const DUP = [
  ['USB-C Cable', '$9.99', 'In stock'],
  ['Wireless Mouse', '$25.00', 'In stock'],
  ['USB-C Cable', '$14.99', 'In stock'],
]

const UNICODE = withName(
  withName(withName(BASE, 'Wireless Mouse', 'வயர்லெஸ் மவுஸ்'), 'Mechanical Keyboard', 'メカニカルキーボード'),
  'USB Hub',
  'Clé USB'
)

const ok = (body) => ({ status: 200, body })

/*
 * PAGES[page][version] -> { status, body, headers?, delayMs? }
 * The order here is the order on the index page and in the admin state JSON.
 */
export const PAGES = {
  static: { v1: () => ok(catalog('static', BASE)) },
  price: {
    v1: () => ok(catalog('price', BASE)),
    v2: () => ok(catalog('price', withPrice(BASE, 'Mechanical Keyboard', '$79.00'))),
  },
  stock: {
    v1: () => ok(catalog('stock', BASE)),
    v2: () => ok(catalog('stock', withStock(BASE, 'Webcam HD', 'Out of stock'))),
  },
  add: {
    v1: () => ok(catalog('add', BASE)),
    v2: () => ok(catalog('add', [...BASE, ['Bluetooth Speaker', '$39.00', 'In stock']])),
  },
  remove: {
    v1: () => ok(catalog('remove', BASE)),
    v2: () => ok(catalog('remove', BASE.filter((r) => r[0] !== 'USB Hub'))),
  },
  rename: {
    v1: () => ok(catalog('rename', BASE)),
    v2: () => ok(catalog('rename', withName(BASE, 'Webcam HD', 'Webcam Full HD'))),
  },
  reorder: {
    v1: () => ok(catalog('reorder', BASE)),
    v2: () => ok(catalog('reorder', [...BASE].reverse())),
  },
  spaces: {
    v1: () => ok(catalog('spaces', BASE)),
    v2: () => ok(spacesV2()),
  },
  gone: {
    v1: () => ok(catalog('gone', BASE)),
    v2: () => ({ status: 404, body: shortPage('Not found') }),
  },
  err500: {
    v1: () => ok(catalog('err500', BASE)),
    v2: () => ({ status: 500, body: shortPage('Server error') }),
  },
  slow: {
    v1: () => ok(catalog('slow', BASE)),
    v2: () => ({ status: 200, body: catalog('slow', BASE), delayMs: 90_000 }),
  },
  empty: {
    v1: () => ok(catalog('empty', BASE)),
    v2: () =>
      ok(doc(title('empty'), productTable('      <tr><td colspan="3">No products available</td></tr>\n'))),
  },
  redirect: {
    v1: () => ok(catalog('redirect', BASE)),
    v2: () => ({ status: 301, body: shortPage('Moved Permanently'), headers: { Location: '/cdtest/price' } }),
  },
  auth: {
    v1: () => ok(catalog('auth', BASE)),
    v2: () => ({
      status: 401,
      body: shortPage('Unauthorized'),
      headers: { 'WWW-Authenticate': 'Basic realm="cdtest"' },
    }),
  },
  dup: {
    v1: () => ok(catalog('dup', DUP)),
    v2: () => ok(catalog('dup', [['USB-C Cable', '$11.99', 'In stock'], DUP[1], DUP[2]])),
  },
  money: {
    v1: () => ok(catalog('money', withPrice(BASE, 'Mechanical Keyboard', '$1,299.00'))),
    v2: () => ok(catalog('money', withPrice(BASE, 'Mechanical Keyboard', '$1299'))),
    v3: () => ok(catalog('money', withPrice(BASE, 'Mechanical Keyboard', '$1,299.50'))),
  },
  superscript: {
    v1: () => ok(waterTank('10³ litres')),
    v2: () => ok(waterTank('103 litres')),
  },
  fullwidth: {
    v1: () => ok(waterTank('１２３ litres')),
    v2: () => ok(waterTank('123 litres')),
  },
  unicode: {
    v1: () => ok(catalog('unicode', UNICODE)),
    v2: () => ok(catalog('unicode', withPrice(UNICODE, 'メカニカルキーボード', '$79.00'))),
  },
  large: {
    v1: () => ok(catalog('large', largeRows(false))),
    v2: () => ok(catalog('large', largeRows(true))),
  },
  'js-render': {
    v1: () => ok(jsRender(BASE)),
    v2: () => ok(jsRender(withPrice(BASE, 'Laptop Stand', '$29.99'))),
  },
}

export const TICK_PAGE = 'tick'

export const VERSIONED_PAGES = Object.keys(PAGES)
export const ALL_PAGES = [...VERSIONED_PAGES, TICK_PAGE]

export function versionsOf(page) {
  return PAGES[page] ? Object.keys(PAGES[page]) : []
}

export function renderPage(page, version) {
  const variants = PAGES[page]
  if (!variants) return null
  const make = variants[version] || variants.v1
  return make()
}

export function renderTick(count) {
  return doc(
    title('tick'),
    productTable(
      `      <tr><td class="name">Visitor counter</td><td class="price">${escapeHtml(count)}</td><td class="stock"></td></tr>\n`
    )
  )
}

export function renderNotFound() {
  return shortPage('Not found')
}

export function renderIndex() {
  const items = ALL_PAGES.map((p) => {
    const versions = p === TICK_PAGE ? 'counter, no versions' : versionsOf(p).join(', ')
    return `    <li><a href="/cdtest/${escapeHtml(p)}">${escapeHtml(p)}</a> (${escapeHtml(versions)})</li>\n`
  }).join('')
  return doc('Change detection test pages', '  <ul>\n' + items + '  </ul>\n')
}
