# Ember & Clay: sample e-shop

Sample website by [perform.digital](https://perform.digital), used for paid marketing and media training.

A small static storefront for a made-up handmade ceramics studio. Plain HTML, one stylesheet and two small scripts. No framework and no build step. Ember & Clay is not a real business and no real orders are taken.

## Pages

| File | What it is |
| --- | --- |
| `index.html` | Home: hero, category tiles, bestsellers, studio story, reviews, newsletter |
| `shop.html` | Catalogue with category filter and sort (`?cat=drinkware`, `?sort=price-asc`) |
| `product.html` | Product page for any item (`?id=moon-vase`, optional `&glaze=charcoal`) |
| `cart.html` | Cart with quantity controls and shipping meter; Checkout places a test order |
| `thank-you.html` | Order confirmation shown after checkout (`?order=EC-...`), marked `noindex` |
| `about.html` | Studio story, process, glaze library, FAQ and contact form |

## Conversion tracking (for training)

Clicking Checkout saves the order in `localStorage`, empties the cart and opens `thank-you.html`. That page pushes one GA4-style ecommerce event to `window.dataLayer` per order (reloading does not fire it again):

```js
{ event: 'purchase', ecommerce: { transaction_id, value, shipping, currency: 'INR', items: [...] } }
```

Every page loads an Adobe Experience Platform Tags (Launch) **development** library in the `<head>`:

```html
<script src="https://assets.adobedtm.com/c707d339a7cd/29c2718fde23/launch-030ae673bfe2-development.min.js" async></script>
```

That file only exists once a library has been built for the Development environment in Adobe Tags; until then the browser console shows a 404 for it and the shop works normally. Rules can fire on the `purchase` event in `window.dataLayer` or on the `thank-you.html` page view. For a production setup, swap in the production embed code from the Adobe property's Environments tab.

## Run it

Open `index.html` directly in a browser, or serve the folder:

```
python -m http.server 8131
```

then visit http://localhost:8131.

## How it fits together

- `js/products.js` is the only product data. Prices, glazes, copy, shipping threshold and currency all live here.
- `js/main.js` renders product grids, the product page and the cart. The cart is stored in `localStorage` (falls back to memory in private windows).
- `css/styles.css` holds every style; colours and fonts are CSS variables at the top.
- `images/` are SVG illustrations: `products/<id>-<glaze>.svg` for every product and glaze, plus the hero, category, studio and glaze tile images.

Forms (newsletter, contact) and checkout are demo-only: nothing is sent and no payment is taken.

**Caching:** GitHub Pages lets browsers keep files for 10 minutes, so every page links its CSS and JS with a version tag, for example `js/main.js?v=3db328a8`. Whenever you change `css/styles.css` or a file in `js/`, change that file's `?v=` value in all six HTML files (any new value works). Otherwise visitors can get a new page running an old script.

## Adding a product

1. Add an entry to `products` in `js/products.js`.
2. Add a matching image for each glaze at `images/products/<id>-<glaze>.svg`. To draw new illustrations, extend `PRODUCTS` in `tools/make_images.py` and run `python tools/make_images.py images` (this redraws every image).
3. Header and footer markup is repeated in each HTML file, so menu changes need making in all six.
