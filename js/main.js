/* Ember & Clay sample shop: cart, product rendering and small interactions.
   Pages stay static HTML; this script fills in product grids and the cart.
   The cart lives in localStorage when the browser allows it, in memory otherwise. */
(function () {
  'use strict';

  const S = window.SHOP;
  if (!S) return;

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const money = new Intl.NumberFormat(S.locale, { style: 'currency', currency: S.currency, maximumFractionDigits: 0 });
  const fmt = (n) => money.format(n);
  const byId = (id) => S.products.find((p) => p.id === id);
  const img = (p, glaze) => `images/products/${p.id}-${glaze || p.glazes[0]}.svg`;
  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ESC[c]);
  const ICON_ARROW = '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

  function stars(r) {
    const full = Math.round(r);
    return `<span class="stars" aria-hidden="true">${'★'.repeat(full)}${'☆'.repeat(5 - full)}</span>`;
  }

  /* ---------------- cart store ---------------- */
  const KEY = 'ember-clay-cart';
  let memory = [];

  function clean(items) {
    if (!Array.isArray(items)) return [];
    return items
      .filter((i) => i && byId(i.id) && byId(i.id).glazes.includes(i.glaze) && Number.isInteger(i.qty) && i.qty > 0)
      .map((i) => ({ id: i.id, glaze: i.glaze, qty: Math.min(i.qty, S.maxQty) }));
  }

  const cart = {
    read() {
      try {
        const raw = localStorage.getItem(KEY);
        return raw ? clean(JSON.parse(raw)) : clean(memory);
      } catch (e) {
        return clean(memory);
      }
    },
    write(items) {
      memory = clean(items);
      try { localStorage.setItem(KEY, JSON.stringify(memory)); } catch (e) { /* private mode: keep it in memory */ }
      renderCount();
    },
    add(id, glaze, qty) {
      const items = cart.read();
      const hit = items.find((i) => i.id === id && i.glaze === glaze);
      if (hit) hit.qty = Math.min(hit.qty + qty, S.maxQty);
      else items.push({ id, glaze, qty: Math.min(qty, S.maxQty) });
      cart.write(items);
    },
    setQty(id, glaze, qty) {
      const items = cart.read();
      const hit = items.find((i) => i.id === id && i.glaze === glaze);
      if (hit) hit.qty = Math.max(1, Math.min(qty, S.maxQty));
      cart.write(items);
    },
    remove(id, glaze) {
      cart.write(cart.read().filter((i) => !(i.id === id && i.glaze === glaze)));
    },
    count() {
      return cart.read().reduce((n, i) => n + i.qty, 0);
    },
    subtotal() {
      return cart.read().reduce((sum, i) => sum + byId(i.id).price * i.qty, 0);
    }
  };

  function renderCount() {
    const n = cart.count();
    $$('[data-cart-count]').forEach((el) => {
      el.textContent = n > 99 ? '99+' : String(n);
      el.hidden = n === 0;
    });
    $$('[data-cart-link]').forEach((el) => {
      el.setAttribute('aria-label', n ? `Cart, ${n} ${n === 1 ? 'item' : 'items'}` : 'Cart, empty');
    });
  }

  function clampQty(v) {
    const n = parseInt(v, 10);
    if (!Number.isFinite(n) || n < 1) return 1;
    return Math.min(n, S.maxQty);
  }

  /* ---------------- toast ---------------- */
  let toastTimer;
  function toast(msg, linkText, href) {
    const t = $('#toast');
    if (!t) return;
    t.innerHTML = `<span>${esc(msg)}</span>${href ? `<a href="${href}">${esc(linkText)}</a>` : ''}`;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 4000);
  }

  /* ---------------- product card ---------------- */
  function card(p) {
    const first = S.glazes[p.glazes[0]];
    const second = p.glazes[1];
    const badge = p.badge ? `<span class="badge${p.badge === 'New' ? ' is-new' : ''}">${esc(p.badge)}</span>` : '';
    const dots = p.glazes.map((g) => `<i style="--c:${S.glazes[g].hex}" title="${esc(S.glazes[g].name)}"></i>`).join('');
    return `<article class="card">
  <a class="card-link" href="product.html?id=${p.id}">
    <div class="card-media">
      ${badge}
      <img src="${img(p)}" alt="${esc(p.name)} in ${esc(first.name)} glaze" width="800" height="800" loading="lazy">
      ${second ? `<img class="alt" src="${img(p, second)}" alt="" width="800" height="800" loading="lazy">` : ''}
    </div>
    <div class="card-body">
      <h3 class="card-title">${esc(p.name)}</h3>
      <p class="card-sub">${esc(p.subtitle)}</p>
      <div class="card-meta">
        <span class="price">${fmt(p.price)}</span>
        <span class="dots" role="img" aria-label="Available in ${p.glazes.length} glazes">${dots}</span>
      </div>
    </div>
  </a>
</article>`;
  }

  /* ---------------- shared chrome ---------------- */
  function initChrome() {
    const header = $('.site-header');
    const toggle = $('.menu-toggle');
    if (header && toggle) {
      const setOpen = (open) => {
        header.classList.toggle('open', open);
        toggle.setAttribute('aria-expanded', String(open));
        toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
      };
      toggle.addEventListener('click', () => setOpen(!header.classList.contains('open')));
      document.addEventListener('keydown', (e) => { if (e.key === 'Escape') setOpen(false); });
      document.addEventListener('click', (e) => { if (!header.contains(e.target)) setOpen(false); });
    }

    $$('[data-year]').forEach((el) => { el.textContent = new Date().getFullYear(); });

    $$('form[data-newsletter]').forEach((form) => {
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const email = $('input[type="email"]', form);
        if (email && !email.checkValidity()) { email.reportValidity(); return; }
        form.innerHTML = '<p class="form-success" role="status">Thank you, you are on the list. Look out for our next kiln opening.</p>';
      });
    });

    const contact = $('form[data-contact]');
    if (contact) {
      contact.addEventListener('submit', (e) => {
        e.preventDefault();
        if (!contact.checkValidity()) { contact.reportValidity(); return; }
        const name = ($('#c-name', contact).value || '').trim().split(/\s+/)[0];
        const done = $('#contact-done');
        $('#contact-done-name').textContent = name || 'there';
        contact.hidden = true;
        done.hidden = false;
        done.focus();
      });
    }

    window.addEventListener('storage', (e) => {
      if (e.key !== KEY) return;
      renderCount();
      if (document.body.dataset.page === 'cart' && typeof renderCart === 'function') renderCart();
    });

    renderCount();
  }

  /* ---------------- home ---------------- */
  function initHome() {
    const grid = $('#bestsellers');
    if (grid) grid.innerHTML = S.featured.map(byId).filter(Boolean).map(card).join('');
  }

  /* ---------------- shop ---------------- */
  const SORTS = {
    featured: (a, b) => S.products.indexOf(a) - S.products.indexOf(b),
    'price-asc': (a, b) => a.price - b.price,
    'price-desc': (a, b) => b.price - a.price,
    name: (a, b) => a.name.localeCompare(b.name)
  };

  function initShop() {
    const grid = $('#shop-grid');
    const select = $('#sort');
    const params = new URLSearchParams(location.search);
    let cat = S.categories[params.get('cat')] ? params.get('cat') : 'all';
    let sort = SORTS[params.get('sort')] ? params.get('sort') : 'featured';
    select.value = sort;

    $$('.chip').forEach((chip) => {
      const c = chip.dataset.cat;
      const n = c === 'all' ? S.products.length : S.products.filter((p) => p.category === c).length;
      $('.n', chip).textContent = n;
      chip.addEventListener('click', () => { cat = c; render(true); });
    });
    select.addEventListener('change', () => { sort = select.value; render(true); });

    function render(updateUrl) {
      const list = S.products.filter((p) => cat === 'all' || p.category === cat).sort(SORTS[sort]);
      grid.innerHTML = list.map(card).join('');
      $('#result-count').textContent = `${list.length} ${list.length === 1 ? 'piece' : 'pieces'}`;

      const c = S.categories[cat];
      $('#shop-title').textContent = c ? c.name : 'Shop all';
      $('#shop-blurb').textContent = c ? c.blurb : S.allBlurb;
      $('#crumb-current').textContent = c ? c.name : 'Shop all';
      document.title = `${c ? c.name : 'Shop all'} | ${S.name}`;
      $$('.chip').forEach((chip) => chip.setAttribute('aria-pressed', String(chip.dataset.cat === cat)));

      $$('.nav-links a').forEach((a) => {
        const u = new URL(a.getAttribute('href'), location.href);
        if (!/shop\.html$/.test(u.pathname)) return;
        if ((u.searchParams.get('cat') || 'all') === cat) a.setAttribute('aria-current', 'page');
        else a.removeAttribute('aria-current');
      });

      if (updateUrl) {
        try {
          const u = new URL(location.href);
          if (cat === 'all') u.searchParams.delete('cat'); else u.searchParams.set('cat', cat);
          if (sort === 'featured') u.searchParams.delete('sort'); else u.searchParams.set('sort', sort);
          history.replaceState(null, '', u);
        } catch (e) { /* file:// in some browsers */ }
      }
    }
    render(false);
  }

  /* ---------------- product detail ---------------- */
  function initProduct() {
    const params = new URLSearchParams(location.search);
    const p = byId(params.get('id'));
    if (!p) {
      $('#pdp-wrap').hidden = true;
      $('#related-wrap').hidden = true;
      $('#not-found').hidden = false;
      document.title = `Piece not found | ${S.name}`;
      return;
    }

    const cat = S.categories[p.category];
    let glaze = p.glazes.includes(params.get('glaze')) ? params.get('glaze') : p.glazes[0];

    document.title = `${p.name} | ${S.name}`;
    const meta = $('meta[name="description"]');
    if (meta) meta.setAttribute('content', p.short);

    const crumbCat = $('#crumb-cat');
    crumbCat.innerHTML = `<a href="shop.html?cat=${p.category}">${esc(cat.name)}</a>`;
    $('#crumb-name').textContent = p.name;
    $('#p-cat').textContent = cat.name;
    $('#p-name').textContent = p.name;
    $('#p-sub').textContent = p.subtitle;
    $('#p-rating').innerHTML = `${stars(p.rating)}<span>${p.rating.toFixed(1)} from ${p.reviews} reviews</span>`;
    $('#p-price').innerHTML = `${fmt(p.price)}<small>incl. GST</small>`;
    $('#p-short').textContent = p.short;
    $('#p-desc').textContent = p.description;
    $('#p-details').innerHTML = p.details.map((d) => `<li>${esc(d)}</li>`).join('');
    $('#p-dims').textContent = p.dimensions;
    $('#p-care').textContent = p.care || S.care;

    $$('.nav-links a').forEach((a) => {
      if (a.getAttribute('href') === `shop.html?cat=${p.category}`) a.setAttribute('aria-current', 'page');
    });

    const main = $('#p-image');
    const thumbs = $('#p-thumbs');
    thumbs.innerHTML = p.glazes.map((g) => `<button type="button" class="thumb" data-glaze="${g}" aria-label="Show ${esc(S.glazes[g].name)} glaze" aria-pressed="false">
      <img src="${img(p, g)}" alt="" width="800" height="800"></button>`).join('');
    $('#p-swatches').innerHTML = p.glazes.map((g) => `<label class="swatch" title="${esc(S.glazes[g].name)}">
      <input type="radio" name="glaze" value="${g}"><span class="dot" style="--c:${S.glazes[g].hex}"></span>
      <span class="sr-only">${esc(S.glazes[g].name)}</span></label>`).join('');

    function select(g, updateUrl) {
      glaze = g;
      main.src = img(p, g);
      main.alt = `${p.name} in ${S.glazes[g].name} glaze`;
      $('#p-glaze-name').textContent = S.glazes[g].name;
      $$('.thumb', thumbs).forEach((t) => t.setAttribute('aria-pressed', String(t.dataset.glaze === g)));
      $$('input[name="glaze"]').forEach((r) => { r.checked = r.value === g; });
      if (updateUrl) {
        try {
          const u = new URL(location.href);
          u.searchParams.set('glaze', g);
          history.replaceState(null, '', u);
        } catch (e) { /* ignore */ }
      }
    }
    thumbs.addEventListener('click', (e) => {
      const b = e.target.closest('.thumb');
      if (b) select(b.dataset.glaze, true);
    });
    $('#p-swatches').addEventListener('change', (e) => {
      if (e.target.name === 'glaze') select(e.target.value, true);
    });
    select(glaze, false);

    const qty = $('#qty');
    const minus = $('#qty-minus');
    const syncQty = () => { qty.value = clampQty(qty.value); minus.disabled = Number(qty.value) <= 1; };
    minus.addEventListener('click', () => { qty.value = clampQty(qty.value) - 1; syncQty(); });
    $('#qty-plus').addEventListener('click', () => { qty.value = clampQty(qty.value) + 1; syncQty(); });
    qty.addEventListener('change', syncQty);
    syncQty();

    $('#buy-form').addEventListener('submit', (e) => {
      e.preventDefault();
      const q = clampQty(qty.value);
      cart.add(p.id, glaze, q);
      toast(`Added ${q} × ${p.name}, ${S.glazes[glaze].name}`, 'View cart', 'cart.html');
    });

    const related = S.products
      .filter((x) => x.category === p.category && x.id !== p.id)
      .concat(S.products.filter((x) => x.category !== p.category))
      .slice(0, 4);
    $('#related').innerHTML = related.map(card).join('');
  }

  /* ---------------- cart ---------------- */
  let renderCart = null;

  function initCart() {
    const list = $('#cart-items');
    const layout = $('#cart-layout');
    const empty = $('#cart-empty');

    renderCart = function () {
      const items = cart.read();
      const n = items.reduce((s, i) => s + i.qty, 0);
      layout.hidden = n === 0;
      empty.hidden = n > 0;
      $('#cart-sub').textContent = n ? `${n} ${n === 1 ? 'piece' : 'pieces'} ready to go home with you.` : 'Nothing in here yet.';

      const inCart = new Set(items.map((i) => i.id));
      const suggest = S.products.filter((p) => !inCart.has(p.id));
      $('#cart-suggest').innerHTML = suggest
        .sort((a, b) => S.featured.indexOf(b.id) - S.featured.indexOf(a.id))
        .slice(0, 4)
        .map(card)
        .join('');

      if (!n) return;

      list.innerHTML = items.map((i) => {
        const p = byId(i.id);
        const g = S.glazes[i.glaze];
        const href = `product.html?id=${p.id}&amp;glaze=${i.glaze}`;
        return `<li class="cart-item" data-id="${p.id}" data-glaze="${i.glaze}">
  <a href="${href}" tabindex="-1"><img src="${img(p, i.glaze)}" alt="${esc(p.name)} in ${esc(g.name)} glaze" width="800" height="800"></a>
  <div>
    <h3><a href="${href}">${esc(p.name)}</a></h3>
    <p class="meta">${esc(g.name)} glaze · ${fmt(p.price)} each</p>
    <div class="item-controls">
      <div class="qty small">
        <button type="button" data-act="dec" aria-label="One fewer ${esc(p.name)}"${i.qty <= 1 ? ' disabled' : ''}>−</button>
        <input type="number" min="1" max="${S.maxQty}" value="${i.qty}" inputmode="numeric" aria-label="Quantity of ${esc(p.name)}">
        <button type="button" data-act="inc" aria-label="One more ${esc(p.name)}"${i.qty >= S.maxQty ? ' disabled' : ''}>+</button>
      </div>
      <button type="button" class="remove" data-act="remove">Remove</button>
    </div>
  </div>
  <p class="line-total">${fmt(p.price * i.qty)}</p>
</li>`;
      }).join('');

      const sub = cart.subtotal();
      const ship = sub >= S.freeShippingFrom ? 0 : S.shippingFee;
      const left = Math.max(0, S.freeShippingFrom - sub);
      $('#sum-sub').textContent = fmt(sub);
      $('#sum-ship').textContent = ship ? fmt(ship) : 'Free';
      $('#sum-total').textContent = fmt(sub + ship);
      $('#ship-msg').innerHTML = left
        ? `Add <strong>${fmt(left)}</strong> more for free shipping.`
        : 'Nice, your order ships <strong>free</strong>.';
      $('#ship-bar').style.width = `${Math.min(100, (sub / S.freeShippingFrom) * 100)}%`;
    };

    list.addEventListener('click', (e) => {
      const btn = e.target.closest('button[data-act]');
      if (!btn) return;
      const li = btn.closest('.cart-item');
      const { id, glaze } = li.dataset;
      const item = cart.read().find((i) => i.id === id && i.glaze === glaze);
      if (!item) return;
      if (btn.dataset.act === 'remove') {
        cart.remove(id, glaze);
        toast(`Removed ${byId(id).name}`);
      } else {
        cart.setQty(id, glaze, item.qty + (btn.dataset.act === 'inc' ? 1 : -1));
      }
      renderCart();
      const again = $(`.cart-item[data-id="${id}"][data-glaze="${glaze}"] button[data-act="${btn.dataset.act}"]`);
      if (again && !again.disabled) again.focus();
    });

    list.addEventListener('change', (e) => {
      if (!e.target.matches('input[type="number"]')) return;
      const { id, glaze } = e.target.closest('.cart-item').dataset;
      cart.setQty(id, glaze, clampQty(e.target.value));
      renderCart();
    });

    $('#checkout').addEventListener('click', () => {
      const d = $('#demo-dialog');
      if (d && typeof d.showModal === 'function') d.showModal();
      else window.alert('This is a sample shop, so checkout is switched off.');
    });

    renderCart();
  }

  /* ---------------- boot ---------------- */
  function boot() {
    initChrome();
    const page = document.body.dataset.page;
    if (page === 'home') initHome();
    if (page === 'shop') initShop();
    if (page === 'product') initProduct();
    if (page === 'cart') initCart();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
