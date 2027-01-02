# Catalogue, pricing, orders and tracking

How the storefront catalogue, cart/order pricing and order tracking work in
this API. The UI implements identical pricing/tracking rules
(`src/lib/pricing.ts`, `src/lib/tracking.ts` are the source of truth here).

## Pricing rules (INR)

- Money fields are rounded half-up to 2 decimals (paise).
- `lineTotal = round2(price * qty)`; `subtotal` is the sum of line totals.
- `youSave = sum(round2(max(0, oldprice - price) * qty))`;
  `mrpTotal = subtotal + youSave`.
- Base delivery: free for an empty cart, when `subtotal >= 499`
  (`freeDeliveryThreshold`), or when every item has `freedelivery`;
  otherwise ₹49. `amountToFreeDelivery = max(0, 499 - subtotal)`.
- Delivery slots add a fee on top: `standard` ₹0, `evening` ₹40,
  `priority` ₹120. `deliveryFee = deliveryBase + slotFee` (₹0 for an
  empty cart).
- Prices are GST-inclusive. The included 18% tax component is reported as
  `taxIncluded` (and as `tax` for back-compat) but never added:
  `taxIncluded = round2(subtotal - subtotal / 1.18)`,
  `total = subtotal + deliveryFee`.

The server never trusts client amounts. `POST /api/v1/orders` accepts
`{ addressId, slotId?, deliverySlot?, paymentMethod? }`; any client-sent
`deliveryFee` is ignored and totals are recomputed from the DB cart.
`slotId` must be `standard`, `evening` or `priority` (default `standard`;
if omitted, the slot is inferred from the `deliverySlot` label).

Cart quantities must be whole numbers between 1 and available stock:
`POST /api/v1/cart` adds, `PUT /api/v1/cart { productId, quantity }` sets
an exact quantity (0 removes the line), `DELETE` removes a line.

## Orders and stock

- Creating an order validates and reserves (decrements) stock for every
  line in one transaction.
- `paymentMethod: "cod"` → status `confirmed`, `paymentStatus: "pending"`,
  cart cleared immediately.
- Prepaid (e.g. `razorpay`) → status `pending_payment` with stock reserved;
  payment success marks it `paid`/`completed` and clears the cart, payment
  failure marks it `payment_failed`/`failed` and restores stock (once —
  repeat failure calls are no-ops).
- Cancelling restores stock and sets status `cancelled`; a completed
  payment moves to `paymentStatus: "refund_pending"` (no gateway refund is
  issued automatically). Delivered orders cannot be cancelled.

## Tracking

Every order returned by `GET /api/v1/orders`, `GET /api/v1/orders/[orderId]`
and order creation includes a `tracking` object derived deterministically
from the order row (no shipment table yet):

```json
{
  "trackingId": "AGDTRK-20270101-AB12C",
  "carrier": "Angaadi Logistics",
  "currentStatus": "confirmed",
  "estimatedDeliveryDate": "2027-01-05T10:00:00.000Z",
  "deliveredAt": null,
  "history": [
    { "status": "placed", "label": "Order placed", "at": "...", "completed": true }
  ]
}
```

Stages: `placed → confirmed → packed → shipped → out_for_delivery →
delivered`, plus `cancelled`. Stored order statuses map as:
`pending_payment`/`payment_failed` → `placed`, `paid`/`confirmed` →
`confirmed`, then `packed`, `shipped`, `out_for_delivery`, `delivered`,
`cancelled` as-is. History timestamps are fixed offsets from `created_at`
(placed +0h, confirmed +1h, packed +6h, shipped +24h, out for delivery
+72h, delivered +96h); future stages have `at: null`. Estimated delivery
is `created_at + 4 days` (`+ 2 days` for the priority slot).

Endpoints (auth required, owner only; `[orderId]` accepts the numeric id
or the order number):

- `GET /api/v1/orders/[orderId]/tracking` → `{ tracking, order }`
- `POST /api/v1/orders/[orderId]/tracking { "action": "advance" }` —
  demo/admin fulfilment progression for showing the tracking UI end to
  end: `confirmed → packed → shipped → out_for_delivery → delivered`.
  There is no warehouse system behind this yet; do not expose it as a
  customer feature beyond the demo.
- `POST /api/v1/orders/[orderId]/tracking { "action": "cancel" }` —
  cancels the order and restores stock.

## Catalogue seed

`prisma/catalogSeedData.ts` holds 16 categories (mobiles-tablets,
laptops-computers, tvs-appliances, audio-headphones, home-kitchen,
smartwatches, fashion-lifestyle, beauty-personal-care, books-media,
sports-fitness, grocery-gourmet, gaming, baby-care, pet-supplies,
automotive, furniture) with 13 products each (208 total). Product
`imageurl` points at our own storage; see "Pictures" below. Category ids
match the ones in the storefront's addresses (`src/lib/categorySlugs.ts`).

```bash
# Validate the data and print counts (no database needed):
npm run seed:catalog:dry

# Upsert into the database (idempotent, matched by slug):
DATABASE_URL=... DIRECT_URL=... NEXT_PUBLIC_SUPABASE_URL=... npm run seed:catalog
```

`DATABASE_URL` is the pooled Supabase connection string and `DIRECT_URL`
the direct one (see `prisma/schema.prisma`). The seed updates each
category's `productcount` from the actual product rows after upserting.
Re-running is safe: existing rows are updated in place by slug. Note it
also resets seeded products' `stock` to the seed values, so avoid running
it against a live store with real inventory movement.

Products by category: `POST /api/v1/products/by-category` accepts either
`{ "categoryid": 3 }` or `{ "slug": "gaming" }`; `{ "slug": "all" }` returns
every shelf. The categories' former slugs (such as `mobiles-and-tablets`)
still work.
`GET /api/v1/products` returns the active categories.

## Pictures

Every picture the storefront shows is a file in the public `site-images`
Supabase bucket and a row in `site_images`. Sets: `daybreak`, `royal-noir`,
`liquid-glass` (one per theme) and `shared`.

- `GET /api/v1/images` lists them; `?set=daybreak` lists one set.
- `GET /api/v1/images/{set}/{name}` redirects to the file, so it works as an
  `<img src>`. An extension is accepted and ignored.

To change a picture, upload a file over the old one in the bucket. To add one,
upload it and insert a `site_images` row. To give a product its own picture,
upload it under `products/` and set the product's `imageurl` to its public URL.
Browsers can keep an old picture for up to a day.

The originals are in `assets/site-images/` with a `manifest.json`.
