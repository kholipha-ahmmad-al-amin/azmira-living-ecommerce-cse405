/* Azmira Living - main application logic
   CSE405 project, Azmira Akter (222-0253-203), Dept. of CSE, ADUST.

   Everything runs in the browser with plain JavaScript.
   Data is kept in localStorage so cart, orders and admin edits
   survive a page refresh. The first visit loads the seed data
   from data.js. Use "Reset demo data" in the admin panel to
   go back to the original state. */

(function () {
  "use strict";

  var DB_KEY = "azmira_living_db_v1";
  var app = document.getElementById("app");

  /* ---------- small helpers ---------- */

  function clone(obj) { return JSON.parse(JSON.stringify(obj)); }
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function taka(n) { return "৳" + Number(n).toLocaleString("en-IN"); }
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }

  /* ---------- database ---------- */

  function loadDb() {
    try {
      var raw = localStorage.getItem(DB_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && parsed.products && parsed.users) return parsed;
      }
    } catch (e) { /* corrupted storage, fall through to seed */ }
    var seed = clone(window.AZMIRA_SEED);
    seed.cart = [];
    seed.wishlist = [];
    seed.session = null;
    seed.coupon = null;
    return seed;
  }

  var db = loadDb();

  function save() {
    try { localStorage.setItem(DB_KEY, JSON.stringify(db)); } catch (e) { /* storage full or blocked */ }
  }

  function currentUser() {
    if (!db.session) return null;
    for (var i = 0; i < db.users.length; i++) {
      if (db.users[i].email === db.session) return db.users[i];
    }
    return null;
  }

  /* role based access control: every protected action asks can() first */
  function can(permission) {
    var user = currentUser();
    var role = user ? user.role : "guest";
    var list = (window.AZMIRA_SEED.permissions[role]) || [];
    return list.indexOf(permission) !== -1;
  }

  function productById(id) {
    for (var i = 0; i < db.products.length; i++) {
      if (db.products[i].id === Number(id)) return db.products[i];
    }
    return null;
  }

  function cartCount() {
    return db.cart.reduce(function (sum, item) { return sum + item.qty; }, 0);
  }

  function cartTotals() {
    var subtotal = 0;
    db.cart.forEach(function (item) {
      var p = productById(item.id);
      if (p) subtotal += p.price * item.qty;
    });
    var discount = 0;
    if (db.coupon) {
      var c = db.coupons.filter(function (x) { return x.code === db.coupon && x.active; })[0];
      if (c) discount = Math.round(subtotal * c.percent / 100);
    }
    var delivery = 0;
    if (subtotal > 0 && subtotal - discount < db.settings.freeDeliveryOver) {
      delivery = db.settings.deliveryFee;
    }
    return { subtotal: subtotal, discount: discount, delivery: delivery, total: subtotal - discount + delivery };
  }

  /* ---------- toast ---------- */

  function toast(message, isError) {
    var wrap = document.getElementById("toastWrap");
    var el = document.createElement("div");
    el.className = "toast" + (isError ? " error" : "");
    el.textContent = message;
    wrap.appendChild(el);
    setTimeout(function () { el.remove(); }, 3400);
  }

  /* ---------- header ---------- */

  function initials(name) {
    return name.split(" ").map(function (w) { return w[0]; }).slice(0, 2).join("").toUpperCase();
  }

  function renderHeader() {
    var user = currentUser();
    var cc = document.getElementById("cartCount");
    var wc = document.getElementById("wishCount");
    cc.textContent = cartCount();
    cc.hidden = cartCount() === 0;
    wc.textContent = db.wishlist.length;
    wc.hidden = db.wishlist.length === 0;
    document.getElementById("navAdmin").hidden = !can("dashboard");
    document.getElementById("announce").textContent = db.settings.announcement;

    var area = document.getElementById("authArea");
    if (user) {
      area.innerHTML =
        '<div class="user-chip">' +
          '<button class="avatar" data-nav="profile" title="My profile" aria-label="My profile">' + esc(initials(user.name)) + "</button>" +
          '<span class="who"><strong>' + esc(user.name) + '</strong>' +
          '<span class="role-pill ' + esc(user.role) + '">' + esc(user.role) + "</span></span>" +
          '<button class="btn ghost small" id="logoutBtn">Logout</button>' +
        "</div>";
      document.getElementById("logoutBtn").addEventListener("click", function () {
        db.session = null;
        save();
        toast("You have been logged out. See you soon.");
        go("home");
      });
    } else {
      area.innerHTML = '<button class="btn small" data-nav="login">Sign in</button>';
    }
    bindNav(area);
  }

  /* ---------- navigation ---------- */

  var view = { name: "home", category: "All", query: "", sort: "featured", maxPrice: 70000, adminTab: "dashboard", profileTab: "overview" };

  function go(name, opts) {
    view.name = name;
    if (opts) { for (var k in opts) view[k] = opts[k]; }
    document.getElementById("mainNav").classList.remove("open");
    render();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  function bindNav(root) {
    $all("[data-nav]", root).forEach(function (el) {
      el.addEventListener("click", function (e) {
        e.preventDefault();
        var opts = {};
        if (el.getAttribute("data-cat")) opts.category = el.getAttribute("data-cat");
        if (el.getAttribute("data-nav") === "shop" && !el.getAttribute("data-cat")) opts.category = "All";
        go(el.getAttribute("data-nav"), opts);
      });
    });
  }

  /* ---------- shared pieces ---------- */

  function stars(rating, reviews) {
    var full = Math.round(rating);
    var s = "";
    for (var i = 0; i < 5; i++) s += i < full ? "★" : "☆";
    return '<div class="stars" aria-label="Rated ' + rating + ' out of 5">' + s +
      " <span>" + rating.toFixed(1) + " (" + reviews + " reviews)</span></div>";
  }

  function discountPercent(p) {
    if (!p.oldPrice || p.oldPrice <= p.price) return 0;
    return Math.round((1 - p.price / p.oldPrice) * 100);
  }

  function productCard(p) {
    var wished = db.wishlist.indexOf(p.id) !== -1;
    var off = discountPercent(p);
    return (
      '<article class="product-card reveal">' +
        '<div class="product-media">' +
          '<img src="' + esc(p.img) + '" alt="' + esc(p.name) + '" loading="lazy">' +
          (p.tag ? '<span class="tag">' + esc(p.tag) + "</span>" : (off ? '<span class="tag sale">-' + off + "%</span>" : "")) +
          '<button class="wish-toggle' + (wished ? " on" : "") + '" data-wish="' + p.id + '" aria-label="Toggle wishlist for ' + esc(p.name) + '">' +
            '<svg viewBox="0 0 24 24"><path d="M12 20.5C7 16.5 3.5 13.2 3.5 9.6 3.5 6.8 5.6 5 8 5c1.6 0 3.1.8 4 2.1C12.9 5.8 14.4 5 16 5c2.4 0 4.5 1.8 4.5 4.6 0 3.6-3.5 6.9-8.5 10.9Z"/></svg>' +
          "</button>" +
        "</div>" +
        '<div class="product-body">' +
          '<span class="product-cat">' + esc(p.category) + "</span>" +
          '<a href="#" class="product-name" data-quick="' + p.id + '">' + esc(p.name) + "</a>" +
          stars(p.rating, p.reviews) +
          (p.stock === 0
            ? '<span class="stock-note low">Out of stock</span>'
            : p.stock <= 8
              ? '<span class="stock-note low">Only ' + p.stock + " left in stock</span>"
              : '<span class="stock-note">In stock</span>') +
          '<div class="price-row"><span class="price">' + taka(p.price) + "</span>" +
            (off ? '<span class="old-price">' + taka(p.oldPrice) + "</span>" : "") +
          "</div>" +
          '<div class="card-actions">' +
            '<button class="btn terra" data-add="' + p.id + '"' + (p.stock === 0 ? " disabled" : "") + ">Add to cart</button>" +
            '<button class="btn ghost" data-quick="' + p.id + '">Details</button>' +
          "</div>" +
        "</div>" +
      "</article>"
    );
  }

  function bindProductActions(root) {
    $all("[data-add]", root).forEach(function (btn) {
      btn.addEventListener("click", function () { addToCart(Number(btn.getAttribute("data-add")), 1, btn); });
    });
    $all("[data-wish]", root).forEach(function (btn) {
      btn.addEventListener("click", function () { toggleWish(Number(btn.getAttribute("data-wish"))); });
    });
    $all("[data-quick]", root).forEach(function (el) {
      el.addEventListener("click", function (e) {
        e.preventDefault();
        openQuickView(Number(el.getAttribute("data-quick")));
      });
    });
  }

  function addToCart(id, qty, sourceBtn) {
    var p = productById(id);
    if (!p) return;
    if (p.stock === 0) { toast("Sorry, this product is out of stock.", true); return; }
    var line = db.cart.filter(function (i) { return i.id === id; })[0];
    if (line) line.qty = Math.min(line.qty + qty, p.stock);
    else db.cart.push({ id: id, qty: Math.min(qty, p.stock) });
    save();
    renderHeader();
    renderCart();
    toast(p.name + " added to your cart.");
    if (flyToCart(sourceBtn)) setTimeout(openCart, 560);
    else openCart();
  }

  function toggleWish(id) {
    var idx = db.wishlist.indexOf(id);
    if (idx === -1) { db.wishlist.push(id); toast("Saved to your wishlist."); }
    else { db.wishlist.splice(idx, 1); toast("Removed from your wishlist."); }
    save();
    renderHeader();
    render();
  }

  /* reveal on scroll, staggered inside each grid so a row
     arrives as one movement instead of eight separate ones */
  var observer = null;
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  function initReveal() {
    if (observer) observer.disconnect();
    observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          entry.target.classList.add("in");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.08, rootMargin: "0px 0px -6% 0px" });
    $all(".reveal").forEach(function (el, i) {
      var parent = el.parentElement;
      var siblings = parent ? Array.prototype.filter.call(parent.children, function (c) {
        return c.classList && c.classList.contains("reveal");
      }) : [];
      var index = siblings.indexOf(el);
      el.style.transitionDelay = (index > 0 ? Math.min(index, 7) * 70 : 0) + "ms";
      observer.observe(el);
    });
    initCounters();
    initTilt();
  }

  /* numbers count up once when they first appear */
  function initCounters() {
    $all("[data-count]").forEach(function (el) {
      if (el.dataset.done) return;
      el.dataset.done = "1";
      var target = Number(el.getAttribute("data-count")) || 0;
      if (reduceMotion) { el.textContent = target; return; }
      var start = null;
      function step(ts) {
        if (!start) start = ts;
        var p = Math.min((ts - start) / 900, 1);
        el.textContent = Math.round(target * (1 - Math.pow(1 - p, 3)));
        if (p < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    });
  }

  /* a gentle tilt on product cards, pointer devices only */
  function initTilt() {
    if (reduceMotion || !window.matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    $all(".product-card").forEach(function (card) {
      if (card.dataset.tilt) return;
      card.dataset.tilt = "1";
      card.addEventListener("pointermove", function (e) {
        var r = card.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width - 0.5;
        var y = (e.clientY - r.top) / r.height - 0.5;
        card.style.transform = "perspective(900px) rotateX(" + (-y * 4).toFixed(2) +
          "deg) rotateY(" + (x * 5).toFixed(2) + "deg) translateY(-4px)";
      });
      card.addEventListener("pointerleave", function () { card.style.transform = ""; });
    });
  }

  /* the product photo flies to the cart button, then the
     drawer opens, so the eye can follow where it went */
  function flyToCart(sourceBtn) {
    if (reduceMotion || !sourceBtn) return false;
    var card = sourceBtn.closest(".product-card, .price-tag, .qv-body");
    var img = card ? card.querySelector("img") : null;
    var cartBtn = document.getElementById("cartBtn");
    if (!img || !cartBtn) return false;
    var from = img.getBoundingClientRect();
    var to = cartBtn.getBoundingClientRect();
    var clone = img.cloneNode();
    clone.className = "fly-clone";
    clone.style.left = from.left + "px";
    clone.style.top = from.top + "px";
    clone.style.width = from.width + "px";
    clone.style.height = from.height + "px";
    document.body.appendChild(clone);
    requestAnimationFrame(function () {
      clone.style.transform = "translate(" + (to.left + to.width / 2 - from.left - from.width / 2) + "px," +
        (to.top + to.height / 2 - from.top - from.height / 2) + "px) scale(0.06)";
      clone.style.opacity = "0.25";
      clone.style.borderRadius = "50%";
    });
    setTimeout(function () {
      clone.remove();
      cartBtn.classList.remove("pop");
      void cartBtn.offsetWidth;
      cartBtn.classList.add("pop");
    }, 720);
    return true;
  }

  /* ---------- home ---------- */

  function categories() {
    var seen = {};
    db.products.forEach(function (p) { seen[p.category] = (seen[p.category] || 0) + 1; });
    return Object.keys(seen).map(function (name) { return { name: name, count: seen[name] }; });
  }

  var CAT_IMAGES = {
    Fashion: "assets/images/hero-fashion.jpg",
    Electronics: "assets/images/headphones.jpg",
    Home: "assets/images/sofa.jpg",
    Beauty: "assets/images/skincare.jpg"
  };

  function homeView() {
    var featured = db.products.slice().sort(function (a, b) { return b.reviews - a.reviews; }).slice(0, 8);
    var fresh = db.products.filter(function (p) { return p.tag === "New" || p.tag === "Premium"; }).slice(0, 4);
    var cats = categories();

    app.innerHTML =
      '<section class="hero">' +
        '<div class="hero-inner">' +
          '<div class="hero-copy">' +
            '<p class="hero-kicker hero-in" style="--d:0">A student run store from Dhaka</p>' +
            '<h1>' +
              '<span class="line"><span style="--d:1">Good things</span></span>' +
              '<span class="line"><span style="--d:2">for the home</span></span>' +
              '<span class="line"><span style="--d:3">you live in.</span></span>' +
            "</h1>" +
            '<p class="lead hero-in" style="--d:4">Fashion, electronics, home and beauty, ' +
            "28 products picked one by one, delivered across Bangladesh with cash on delivery.</p>" +
            '<div class="hero-cta hero-in" style="--d:5">' +
              '<button class="btn terra" data-nav="shop">Shop the 28 products</button>' +
              '<button class="btn ghost" data-nav="about">How this store works</button>' +
            "</div>" +
            '<div class="hero-meta hero-in" style="--d:6">' +
              "<span><strong data-count=\"" + db.products.length + "\">0</strong> products</span>" +
              "<span><strong data-count=\"4\">0</strong> categories</span>" +
              "<span><strong data-count=\"3\">0</strong> coupon codes</span>" +
            "</div>" +
          "</div>" +
          '<div class="hero-visual">' +
            '<div class="arch-frame main"><img class="hero-photo" src="assets/images/hero-store.jpg" alt="Shelves inside the Azmira Living store"></div>' +
            '<div class="arch-frame small"><img src="assets/images/hero-fashion.jpg" alt="A customer carrying shopping bags"></div>' +
            '<div class="price-tag">' +
              "<span>Milano Leather Handbag</span>" +
              '<strong>' + taka(7850) + "</strong>" +
              '<button class="tag-add" data-add="5">Add to cart</button>' +
            "</div>" +
          "</div>" +
        "</div>" +
      "</section>" +

      /* marquee: the same four notes repeated four times, so each
         half of the track is wider than any screen and the loop
         never shows an empty gap on either side */
      '<div class="marquee" aria-hidden="true"><div class="marquee-track">' +
        (function () {
          var notes = "<span>Free delivery in Dhaka over ৳2,000</span>" +
            "<span>Cash on delivery available</span>" +
            "<span>7 day easy returns</span>" +
            "<span>Use code AZMIRA10 for 10% off</span>";
          return notes + notes + notes + notes;
        })() +
      "</div></div>" +

      '<section class="section"><div class="wrap">' +
        '<div class="section-head reveal"><span class="sec-index">01</span><div><h2>Shop by category</h2>' +
        "<p>Four collections. Start with the room or the person you are buying for.</p></div></div>" +
        '<div class="cat-grid">' +
          cats.map(function (c) {
            return '<a href="#" class="cat-tile reveal" data-nav="shop" data-cat="' + esc(c.name) + '">' +
              '<img src="' + (CAT_IMAGES[c.name] || "assets/images/hero-store.jpg") + '" alt="' + esc(c.name) + '" loading="lazy">' +
              '<span class="cat-label"><h3>' + esc(c.name) + "</h3><span>" + c.count + " products</span></span></a>";
          }).join("") +
        "</div>" +
      "</div></section>" +

      '<section class="section" style="padding-top:0"><div class="wrap">' +
        '<div class="section-head reveal"><span class="sec-index">02</span><div><h2>Most reviewed</h2>' +
        "<p>Ranked by how many customers rated them, not by what we want to push.</p></div>" +
        '<button class="btn ghost" data-nav="shop">View all products</button></div>' +
        '<div class="product-grid">' + featured.map(productCard).join("") + "</div>" +
      "</div></section>" +

      '<section class="section" style="padding-top:0"><div class="wrap">' +
        '<div class="student-card reveal">' +
          '<div class="avatar">AA</div>' +
          "<div><h2>A CSE405 project by Azmira Akter</h2>" +
          "<p>Student ID: 222-0253-203 | Department of CSE | Atish Dipankar University of Science and Technology. " +
          "This store is built with vanilla HTML, CSS and JavaScript, with a full admin panel and role based access control. " +
          "Sign in with the demo accounts from the README to try every role.</p>" +
          '<div class="hero-cta"><button class="btn light" data-nav="login">Try the demo accounts</button>' +
          '<button class="btn ghost" style="color:#f5eedd;border-color:#f5eedd" data-nav="about">About the project</button></div>' +
          "</div>" +
        "</div>" +
      "</div></section>" +

      '<section class="section" style="padding-top:0"><div class="wrap">' +
        '<div class="section-head reveal"><span class="sec-index">03</span><div><h2>New and premium</h2>' +
        "<p>The latest arrivals, and the pieces at the top of the shelf.</p></div></div>" +
        '<div class="product-grid">' + fresh.map(productCard).join("") + "</div>" +
      "</div></section>";

    bindNav(app);
    bindProductActions(app);
    initReveal();
  }

  /* ---------- shop ---------- */

  function filteredProducts() {
    var list = db.products.slice();
    if (view.category !== "All") list = list.filter(function (p) { return p.category === view.category; });
    if (view.query) {
      var q = view.query.toLowerCase();
      list = list.filter(function (p) {
        return (p.name + " " + p.category + " " + p.desc).toLowerCase().indexOf(q) !== -1;
      });
    }
    list = list.filter(function (p) { return p.price <= view.maxPrice; });
    if (view.sort === "price-low") list.sort(function (a, b) { return a.price - b.price; });
    else if (view.sort === "price-high") list.sort(function (a, b) { return b.price - a.price; });
    else if (view.sort === "rating") list.sort(function (a, b) { return b.rating - a.rating; });
    else if (view.sort === "name") list.sort(function (a, b) { return a.name.localeCompare(b.name); });
    else list.sort(function (a, b) { return b.reviews - a.reviews; });
    return list;
  }

  function shopView() {
    var cats = [{ name: "All", count: db.products.length }].concat(categories());
    var list = filteredProducts();

    app.innerHTML =
      '<section class="section"><div class="wrap">' +
        '<div class="section-head"><div><h2>' + (view.category === "All" ? "All products" : esc(view.category)) + "</h2>" +
        "<p>Search, filter and sort. Prices include VAT, delivery is calculated at checkout.</p></div></div>" +
        '<div class="shop-layout">' +
          '<aside class="filters">' +
            "<h3>Filters</h3>" +
            '<label>Category</label><div class="cat-list">' +
              cats.map(function (c) {
                return '<button data-cat-btn="' + esc(c.name) + '" class="' + (view.category === c.name ? "on" : "") + '">' +
                  esc(c.name) + " (" + c.count + ")</button>";
              }).join("") +
            "</div>" +
            '<label for="priceRange">Max price: <span id="priceLabel">' + taka(view.maxPrice) + "</span></label>" +
            '<input type="range" id="priceRange" min="500" max="70000" step="500" value="' + view.maxPrice + '">' +
            '<label for="sortSel">Sort by</label>' +
            '<select id="sortSel">' +
              '<option value="featured"' + (view.sort === "featured" ? " selected" : "") + ">Featured</option>" +
              '<option value="price-low"' + (view.sort === "price-low" ? " selected" : "") + ">Price, low to high</option>" +
              '<option value="price-high"' + (view.sort === "price-high" ? " selected" : "") + ">Price, high to low</option>" +
              '<option value="rating"' + (view.sort === "rating" ? " selected" : "") + ">Highest rated</option>" +
              '<option value="name"' + (view.sort === "name" ? " selected" : "") + ">Name A to Z</option>" +
            "</select>" +
            '<button class="btn ghost block" id="clearFilters" style="margin-top:18px">Clear filters</button>' +
          "</aside>" +
          "<div>" +
            '<div class="toolbar">' +
              '<div class="search-box">' +
                '<svg viewBox="0 0 24 24"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.8-3.8"/></svg>' +
                '<input type="search" id="shopSearch" placeholder="Search headphones, serum, chair..." value="' + esc(view.query) + '" aria-label="Search products">' +
              "</div>" +
              '<span class="count">' + list.length + " product" + (list.length === 1 ? "" : "s") + " found</span>" +
            "</div>" +
            (list.length
              ? '<div class="product-grid cols-3">' + list.map(productCard).join("") + "</div>"
              : '<div class="empty"><h3>No products match</h3><p>Try a different search word or clear the filters.</p></div>') +
          "</div>" +
        "</div>" +
      "</div></section>";

    $all("[data-cat-btn]", app).forEach(function (btn) {
      btn.addEventListener("click", function () { view.category = btn.getAttribute("data-cat-btn"); render(); });
    });
    var range = document.getElementById("priceRange");
    range.addEventListener("input", function () {
      document.getElementById("priceLabel").textContent = taka(Number(range.value));
    });
    range.addEventListener("change", function () { view.maxPrice = Number(range.value); render(); });
    document.getElementById("sortSel").addEventListener("change", function (e) { view.sort = e.target.value; render(); });
    var search = document.getElementById("shopSearch");
    search.addEventListener("input", function () {
      view.query = search.value;
      var pos = search.selectionStart;
      render();
      var again = document.getElementById("shopSearch");
      again.focus();
      again.setSelectionRange(pos, pos);
    });
    document.getElementById("clearFilters").addEventListener("click", function () {
      view.category = "All"; view.query = ""; view.sort = "featured"; view.maxPrice = 70000;
      render();
    });
    bindProductActions(app);
    initReveal();
  }

  /* ---------- quick view modal ---------- */

  function openModal(html) {
    var back = document.getElementById("modalBackdrop");
    document.getElementById("modalBox").innerHTML = html;
    back.hidden = false;
    document.body.style.overflow = "hidden";
  }
  function closeModal() {
    document.getElementById("modalBackdrop").hidden = true;
    document.body.style.overflow = "";
  }

  function openQuickView(id) {
    var p = productById(id);
    if (!p) return;
    var off = discountPercent(p);
    var related = db.products.filter(function (x) { return x.category === p.category && x.id !== p.id; }).slice(0, 3);
    openModal(
      '<button class="icon-btn modal-close" id="modalClose" aria-label="Close">×</button>' +
      '<div class="quick-view">' +
        '<div class="qv-media"><img src="' + esc(p.img) + '" alt="' + esc(p.name) + '"></div>' +
        '<div class="qv-body">' +
          '<span class="product-cat">' + esc(p.category) + (p.tag ? " | " + esc(p.tag) : "") + "</span>" +
          "<h2>" + esc(p.name) + "</h2>" +
          stars(p.rating, p.reviews) +
          "<p>" + esc(p.desc) + "</p>" +
          '<div class="price-row"><span class="price" style="font-size:1.6rem">' + taka(p.price) + "</span>" +
            (off ? '<span class="old-price">' + taka(p.oldPrice) + '</span><span class="tag sale" style="position:static">Save ' + off + "%</span>" : "") +
          "</div>" +
          '<p class="stock-note' + (p.stock <= 8 ? " low" : "") + '">' +
            (p.stock === 0 ? "Out of stock" : p.stock + " pieces in stock") + " | Delivery in 2 to 4 days</p>" +
          '<div style="display:flex;gap:12px;align-items:center;margin:18px 0;flex-wrap:wrap">' +
            '<span class="qty"><button id="qvMinus" aria-label="Decrease quantity">-</button><span id="qvQty">1</span><button id="qvPlus" aria-label="Increase quantity">+</button></span>' +
            '<button class="btn terra" id="qvAdd"' + (p.stock === 0 ? " disabled" : "") + ">Add to cart</button>" +
            '<button class="btn ghost" id="qvWish">' + (db.wishlist.indexOf(p.id) !== -1 ? "Saved" : "Save for later") + "</button>" +
          "</div>" +
          (related.length
            ? "<h3 style=\"font-size:1.1rem;margin-top:24px\">You may also like</h3>" +
              related.map(function (r) {
                return '<div class="order-line"><a href="#" data-related="' + r.id + '"><strong>' + esc(r.name) + "</strong></a><span>" + taka(r.price) + "</span></div>";
              }).join("")
            : "") +
        "</div>" +
      "</div>"
    );
    var qty = 1;
    document.getElementById("modalClose").addEventListener("click", closeModal);
    document.getElementById("qvMinus").addEventListener("click", function () {
      qty = Math.max(1, qty - 1);
      document.getElementById("qvQty").textContent = qty;
    });
    document.getElementById("qvPlus").addEventListener("click", function () {
      qty = Math.min(Math.max(p.stock, 1), qty + 1);
      document.getElementById("qvQty").textContent = qty;
    });
    document.getElementById("qvAdd").addEventListener("click", function () {
      closeModal();
      addToCart(p.id, qty);
    });
    document.getElementById("qvWish").addEventListener("click", function () {
      toggleWish(p.id);
      closeModal();
    });
    $all("[data-related]").forEach(function (el) {
      el.addEventListener("click", function (e) {
        e.preventDefault();
        openQuickView(Number(el.getAttribute("data-related")));
      });
    });
  }

  /* ---------- cart drawer ---------- */

  function openCart() {
    renderCart();
    document.getElementById("backdrop").hidden = false;
    var drawer = document.getElementById("cartDrawer");
    drawer.classList.add("open");
    drawer.setAttribute("aria-hidden", "false");
  }
  function closeCart() {
    document.getElementById("backdrop").hidden = true;
    var drawer = document.getElementById("cartDrawer");
    drawer.classList.remove("open");
    drawer.setAttribute("aria-hidden", "true");
  }

  function renderCart() {
    var body = document.getElementById("cartBody");
    if (!db.cart.length) {
      body.innerHTML =
        '<div class="empty" style="margin-top:20px"><h3>Your cart is empty</h3>' +
        "<p>Add something beautiful from the shop.</p>" +
        '<button class="btn terra" id="emptyShopBtn">Start shopping</button></div>';
      document.getElementById("emptyShopBtn").addEventListener("click", function () { closeCart(); go("shop"); });
      return;
    }
    var t = cartTotals();
    var remaining = Math.max(0, db.settings.freeDeliveryOver - (t.subtotal - t.discount));
    var progress = Math.min(100, Math.round((t.subtotal - t.discount) / db.settings.freeDeliveryOver * 100));

    body.innerHTML =
      db.cart.map(function (item) {
        var p = productById(item.id);
        if (!p) return "";
        return '<div class="cart-item">' +
          '<img src="' + esc(p.img) + '" alt="' + esc(p.name) + '">' +
          '<div class="grow"><strong>' + esc(p.name) + "</strong>" +
            '<span class="stock-note">' + taka(p.price) + " each</span>" +
            '<div style="display:flex;justify-content:space-between;align-items:center;margin-top:8px">' +
              '<span class="qty"><button data-dec="' + p.id + '" aria-label="Decrease">-</button><span>' + item.qty + '</span><button data-inc="' + p.id + '" aria-label="Increase">+</button></span>' +
              "<strong>" + taka(p.price * item.qty) + "</strong>" +
            "</div>" +
            '<button class="link-btn" data-remove="' + p.id + '" style="margin-top:6px;font-size:.85rem">Remove</button>' +
          "</div></div>";
      }).join("") +
      '<div class="summary">' +
        (remaining > 0
          ? "<p style=\"margin:0;font-size:.9rem\">Add <strong>" + taka(remaining) + "</strong> more for free delivery in Dhaka.</p>"
          : '<p style="margin:0;font-size:.9rem;color:var(--ok);font-weight:700">You unlocked free delivery.</p>') +
        '<div class="free-bar"><i style="transform:scaleX(' + (progress/100) + ')"></i></div>' +
        '<div class="coupon-row"><input id="couponInput" placeholder="Coupon code" value="' + esc(db.coupon || "") + '" aria-label="Coupon code">' +
        '<button class="btn ghost small" id="applyCoupon">Apply</button></div>' +
        '<div class="summary-row"><span>Subtotal</span><span>' + taka(t.subtotal) + "</span></div>" +
        (t.discount ? '<div class="summary-row"><span>Discount (' + esc(db.coupon) + ')</span><span style="color:var(--ok)">-' + taka(t.discount) + "</span></div>" : "") +
        '<div class="summary-row"><span>Delivery</span><span>' + (t.delivery ? taka(t.delivery) : "Free") + "</span></div>" +
        '<div class="summary-row total"><span>Total</span><span>' + taka(t.total) + "</span></div>" +
        '<button class="btn terra block" id="checkoutBtn" style="margin-top:16px">Proceed to checkout</button>' +
        '<button class="btn ghost block" id="continueBtn" style="margin-top:10px">Continue shopping</button>' +
      "</div>";

    $all("[data-inc]", body).forEach(function (b) {
      b.addEventListener("click", function () {
        var line = db.cart.filter(function (i) { return i.id === Number(b.getAttribute("data-inc")); })[0];
        var p = productById(line.id);
        line.qty = Math.min(line.qty + 1, p.stock);
        save(); renderHeader(); renderCart();
      });
    });
    $all("[data-dec]", body).forEach(function (b) {
      b.addEventListener("click", function () {
        var line = db.cart.filter(function (i) { return i.id === Number(b.getAttribute("data-dec")); })[0];
        line.qty -= 1;
        if (line.qty <= 0) db.cart = db.cart.filter(function (i) { return i.id !== line.id; });
        save(); renderHeader(); renderCart();
      });
    });
    $all("[data-remove]", body).forEach(function (b) {
      b.addEventListener("click", function () {
        db.cart = db.cart.filter(function (i) { return i.id !== Number(b.getAttribute("data-remove")); });
        save(); renderHeader(); renderCart();
        toast("Removed from cart.");
      });
    });
    document.getElementById("applyCoupon").addEventListener("click", function () {
      var code = document.getElementById("couponInput").value.trim().toUpperCase();
      var found = db.coupons.filter(function (c) { return c.code === code && c.active; })[0];
      if (found) {
        db.coupon = code;
        toast("Coupon applied. You saved " + found.percent + "%.");
      } else {
        db.coupon = null;
        toast("That coupon code is not valid. Try AZMIRA10.", true);
      }
      save(); renderCart();
    });
    document.getElementById("checkoutBtn").addEventListener("click", function () {
      closeCart();
      if (!can("checkout")) {
        toast("Please sign in to complete your order.");
        go("login");
        return;
      }
      go("checkout");
    });
    document.getElementById("continueBtn").addEventListener("click", closeCart);
  }

  /* ---------- auth ---------- */

  function demoAccountsHtml() {
    var demos = [
      { label: "Admin - Azmira Akter", email: "azmira@student.adust.edu.bd", pass: "Azmira@405" },
      { label: "Manager", email: "manager@azmiraliving.shop", pass: "Manager@405" },
      { label: "Customer", email: "customer@azmiraliving.shop", pass: "Customer@405" }
    ];
    return '<div class="demo-accounts"><p style="margin:0;font-weight:700">Demo accounts, click to fill:</p>' +
      demos.map(function (d) {
        return '<button type="button" data-demo-email="' + d.email + '" data-demo-pass="' + d.pass + '">' +
          "<strong>" + d.label + "</strong><span>" + d.email + " | " + d.pass + "</span></button>";
      }).join("") + "</div>";
  }

  function loginView() {
    if (currentUser()) { go("profile"); return; }
    app.innerHTML =
      '<section class="auth-wrap">' +
        '<div class="auth-side"><h2>Welcome back to Azmira Living.</h2>' +
        "<p>Sign in to track orders, manage your wishlist and, if you are on the team, open the admin panel. " +
        "Each role sees a different set of tools. That is the role based access control part of this project.</p>" +
        demoAccountsHtml() + "</div>" +
        '<div class="auth-card"><h2>Sign in</h2><p style="color:var(--muted)">New here? <a href="#" data-nav="register" class="link-btn">Create an account</a></p>' +
          '<form id="loginForm" novalidate>' +
            '<div class="field"><label for="loginEmail">Email address</label>' +
            '<input id="loginEmail" type="email" autocomplete="email" placeholder="you@example.com" required>' +
            '<span class="error">Please enter a valid email address.</span></div>' +
            '<div class="field"><label for="loginPass">Password</label>' +
            '<input id="loginPass" type="password" autocomplete="current-password" placeholder="Your password" required>' +
            '<span class="error">Password is required.</span></div>' +
            '<button class="btn terra block" type="submit">Sign in</button>' +
          "</form>" +
        "</div>" +
      "</section>";
    bindNav(app);
    $all("[data-demo-email]", app).forEach(function (btn) {
      btn.addEventListener("click", function () {
        document.getElementById("loginEmail").value = btn.getAttribute("data-demo-email");
        document.getElementById("loginPass").value = btn.getAttribute("data-demo-pass");
        toast("Demo account filled. Now press Sign in.");
      });
    });
    document.getElementById("loginForm").addEventListener("submit", function (e) {
      e.preventDefault();
      var email = document.getElementById("loginEmail").value.trim().toLowerCase();
      var pass = document.getElementById("loginPass").value;
      var user = db.users.filter(function (u) { return u.email === email && u.password === pass; })[0];
      if (!user) { toast("Email or password did not match. Please try again.", true); return; }
      db.session = user.email;
      save();
      renderHeader();
      toast("Welcome, " + user.name + ". You are signed in as " + user.role + ".");
      go(can("dashboard") ? "admin" : "profile");
    });
  }

  function registerView() {
    if (currentUser()) { go("profile"); return; }
    app.innerHTML =
      '<section class="auth-wrap">' +
        '<div class="auth-side"><h2>Join Azmira Living.</h2>' +
        "<p>Create a customer account to place orders and keep your wishlist in one place. " +
        "New accounts always start with the customer role. An admin can change roles later from the admin panel.</p>" +
        demoAccountsHtml() + "</div>" +
        '<div class="auth-card"><h2>Create account</h2><p style="color:var(--muted)">Already have one? <a href="#" data-nav="login" class="link-btn">Sign in</a></p>' +
          '<form id="registerForm" novalidate>' +
            '<div class="field"><label for="regName">Full name</label><input id="regName" type="text" autocomplete="name" placeholder="Your full name" required><span class="error">Please enter your name.</span></div>' +
            '<div class="field"><label for="regEmail">Email address</label><input id="regEmail" type="email" autocomplete="email" placeholder="you@example.com" required><span class="error">Please enter a valid email address.</span></div>' +
            '<div class="form-grid">' +
              '<div class="field"><label for="regPhone">Phone</label><input id="regPhone" type="tel" autocomplete="tel" placeholder="+880 1XXX-XXXXXX" required><span class="error">Phone is required.</span></div>' +
              '<div class="field"><label for="regPass">Password</label><input id="regPass" type="password" autocomplete="new-password" placeholder="At least 6 characters" required><span class="error">Use at least 6 characters.</span></div>' +
            "</div>" +
            '<div class="field"><label for="regAddress">Delivery address</label><input id="regAddress" type="text" autocomplete="street-address" placeholder="House, road, area, city"></div>' +
            '<button class="btn terra block" type="submit">Create my account</button>' +
          "</form>" +
        "</div>" +
      "</section>";
    bindNav(app);
    $all("[data-demo-email]", app).forEach(function (btn) {
      btn.addEventListener("click", function () { go("login"); });
    });
    document.getElementById("registerForm").addEventListener("submit", function (e) {
      e.preventDefault();
      var name = document.getElementById("regName").value.trim();
      var email = document.getElementById("regEmail").value.trim().toLowerCase();
      var phone = document.getElementById("regPhone").value.trim();
      var pass = document.getElementById("regPass").value;
      var address = document.getElementById("regAddress").value.trim();
      if (name.length < 3) { toast("Please enter your full name.", true); return; }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { toast("Please enter a valid email address.", true); return; }
      if (pass.length < 6) { toast("Password must be at least 6 characters.", true); return; }
      if (db.users.some(function (u) { return u.email === email; })) {
        toast("An account with this email already exists. Please sign in.", true);
        return;
      }
      db.users.push({ name: name, email: email, password: pass, role: "customer", phone: phone, address: address });
      db.session = email;
      save();
      renderHeader();
      toast("Account created. Welcome to Azmira Living, " + name + ".");
      go("profile");
    });
  }

  /* ---------- checkout ---------- */

  function checkoutView() {
    if (!can("checkout")) { toast("Please sign in to complete your order."); go("login"); return; }
    if (!db.cart.length) { toast("Your cart is empty."); go("shop"); return; }
    var user = currentUser();
    var t = cartTotals();

    app.innerHTML =
      '<section class="section"><div class="wrap">' +
        '<div class="section-head"><div><h2>Checkout</h2><p>Almost there. Confirm your delivery details and payment method.</p></div></div>' +
        '<div class="two-col">' +
          '<form class="panel" id="checkoutForm" novalidate><h3>Delivery details</h3>' +
            '<div class="form-grid">' +
              '<div class="field"><label for="coName">Full name</label><input id="coName" value="' + esc(user.name) + '" required></div>' +
              '<div class="field"><label for="coPhone">Phone</label><input id="coPhone" value="' + esc(user.phone || "") + '" required></div>' +
            "</div>" +
            '<div class="field"><label for="coAddress">Delivery address</label><textarea id="coAddress" rows="2" required>' + esc(user.address || "") + "</textarea></div>" +
            '<div class="field"><label for="coNote">Order note (optional)</label><input id="coNote" placeholder="Anything we should know?"></div>' +
            "<h3 style=\"margin-top:24px\">Payment method</h3>" +
            '<div class="pay-options">' +
              '<label><input type="radio" name="pay" value="Cash on Delivery" checked> Cash on Delivery</label>' +
              '<label><input type="radio" name="pay" value="bKash"> bKash</label>' +
              '<label><input type="radio" name="pay" value="Card"> Card</label>' +
            "</div>" +
            '<p class="hint" style="color:var(--muted);font-size:.86rem;margin-top:12px">This is a course project, so no real payment is taken. The order is saved in your browser and appears in the admin panel.</p>' +
            '<button class="btn terra block" type="submit" style="margin-top:10px">Place order | ' + taka(t.total) + "</button>" +
          "</form>" +
          '<aside class="panel"><h3>Order summary</h3>' +
            db.cart.map(function (item) {
              var p = productById(item.id);
              return '<div class="order-line"><span>' + esc(p.name) + " × " + item.qty + "</span><strong>" + taka(p.price * item.qty) + "</strong></div>";
            }).join("") +
            '<div class="summary-row" style="margin-top:12px"><span>Subtotal</span><span>' + taka(t.subtotal) + "</span></div>" +
            (t.discount ? '<div class="summary-row"><span>Discount (' + esc(db.coupon) + ')</span><span style="color:var(--ok)">-' + taka(t.discount) + "</span></div>" : "") +
            '<div class="summary-row"><span>Delivery</span><span>' + (t.delivery ? taka(t.delivery) : "Free") + "</span></div>" +
            '<div class="summary-row total"><span>Total</span><span>' + taka(t.total) + "</span></div>" +
          "</aside>" +
        "</div>" +
      "</div></section>";

    document.getElementById("checkoutForm").addEventListener("submit", function (e) {
      e.preventDefault();
      var name = document.getElementById("coName").value.trim();
      var phone = document.getElementById("coPhone").value.trim();
      var address = document.getElementById("coAddress").value.trim();
      if (!name || !phone || !address) { toast("Please fill in name, phone and address.", true); return; }
      var payment = document.querySelector('input[name="pay"]:checked').value;
      var totals = cartTotals();
      var order = {
        id: "AL-" + (1000 + db.orders.length + 1),
        email: user.email,
        name: name,
        phone: phone,
        address: address,
        note: document.getElementById("coNote").value.trim(),
        payment: payment,
        status: "Pending",
        date: new Date().toISOString().slice(0, 10),
        items: db.cart.map(function (item) {
          var p = productById(item.id);
          return { id: p.id, name: p.name, price: p.price, qty: item.qty };
        }),
        subtotal: totals.subtotal,
        discount: totals.discount,
        delivery: totals.delivery,
        total: totals.total
      };
      /* reduce stock so inventory stays honest */
      db.cart.forEach(function (item) {
        var p = productById(item.id);
        if (p) p.stock = Math.max(0, p.stock - item.qty);
      });
      db.orders.unshift(order);
      db.cart = [];
      db.coupon = null;
      save();
      renderHeader();
      view.lastOrder = order.id;
      go("success");
    });
  }

  function successView() {
    var order = db.orders.filter(function (o) { return o.id === view.lastOrder; })[0];
    app.innerHTML =
      '<section class="success-hero">' +
        '<div class="success-mark">✓</div>' +
        "<h1 style=\"font-size:2.6rem\">Order placed. Thank you.</h1>" +
        (order
          ? "<p>Your order <strong>" + esc(order.id) + "</strong> of <strong>" + taka(order.total) + "</strong> is confirmed. " +
            "Payment method: " + esc(order.payment) + ". We will call " + esc(order.phone) + " before delivery.</p>"
          : "<p>Your order is confirmed.</p>") +
        '<div class="hero-cta" style="justify-content:center">' +
          '<button class="btn terra" data-nav="profile">View my orders</button>' +
          '<button class="btn ghost" data-nav="shop">Continue shopping</button>' +
        "</div>" +
      "</section>";
    bindNav(app);
  }

  /* ---------- profile ---------- */

  function orderCard(o) {
    return '<div class="panel" style="margin-bottom:16px">' +
      '<div style="display:flex;justify-content:space-between;gap:14px;flex-wrap:wrap;align-items:center">' +
        "<strong>" + esc(o.id) + '</strong><span class="stock-note">' + esc(o.date) + " | " + esc(o.payment) + "</span>" +
        '<span class="status-pill ' + esc(o.status) + '">' + esc(o.status) + "</span>" +
      "</div>" +
      o.items.map(function (i) {
        return '<div class="order-line"><span>' + esc(i.name) + " × " + i.qty + "</span><span>" + taka(i.price * i.qty) + "</span></div>";
      }).join("") +
      '<div class="summary-row total"><span>Total</span><span>' + taka(o.total) + "</span></div>" +
    "</div>";
  }

  function profileView() {
    var user = currentUser();
    if (!user) { toast("Please sign in first."); go("login"); return; }
    var myOrders = db.orders.filter(function (o) { return o.email === user.email; });
    var wished = db.products.filter(function (p) { return db.wishlist.indexOf(p.id) !== -1; });
    var tab = view.profileTab;

    var body = "";
    if (tab === "orders") {
      body = myOrders.length ? myOrders.map(orderCard).join("")
        : '<div class="empty"><h3>No orders yet</h3><p>Your orders will appear here after checkout.</p></div>';
    } else if (tab === "wishlist") {
      body = wished.length
        ? '<div class="product-grid cols-3">' + wished.map(productCard).join("") + "</div>"
        : '<div class="empty"><h3>Wishlist is empty</h3><p>Tap the heart on any product to save it here.</p></div>';
    } else if (tab === "settings") {
      body =
        '<form class="panel" id="profileForm"><h3>Edit profile</h3>' +
          '<div class="form-grid">' +
            '<div class="field"><label for="pfName">Full name</label><input id="pfName" value="' + esc(user.name) + '"></div>' +
            '<div class="field"><label for="pfPhone">Phone</label><input id="pfPhone" value="' + esc(user.phone || "") + '"></div>' +
          "</div>" +
          '<div class="field"><label>Email (cannot be changed)</label><input value="' + esc(user.email) + '" disabled></div>' +
          '<div class="field"><label for="pfAddress">Address</label><input id="pfAddress" value="' + esc(user.address || "") + '"></div>' +
          '<button class="btn terra" type="submit">Save changes</button>' +
        "</form>";
    } else {
      body =
        '<div class="info-grid">' +
          "<div><span>Full name</span><strong>" + esc(user.name) + "</strong></div>" +
          "<div><span>Email</span><strong>" + esc(user.email) + "</strong></div>" +
          "<div><span>Role</span><strong style=\"text-transform:capitalize\">" + esc(user.role) + "</strong></div>" +
          "<div><span>Phone</span><strong>" + esc(user.phone || "Not set") + "</strong></div>" +
          (user.studentId ? "<div><span>Student ID</span><strong>" + esc(user.studentId) + "</strong></div>" : "") +
          (user.department ? "<div><span>Department</span><strong>" + esc(user.department) + "</strong></div>" : "") +
          (user.university ? "<div><span>University</span><strong>" + esc(user.university) + "</strong></div>" : "") +
          (user.course ? "<div><span>Course</span><strong>" + esc(user.course) + "</strong></div>" : "") +
          "<div><span>Address</span><strong>" + esc(user.address || "Not set") + "</strong></div>" +
          "<div><span>Orders placed</span><strong>" + myOrders.length + "</strong></div>" +
        "</div>" +
        (can("dashboard")
          ? '<div class="notice" style="margin-top:22px">You have team access. Open the <a href="#" data-nav="admin" class="link-btn">admin panel</a> to manage products and orders.</div>'
          : "");
    }

    app.innerHTML =
      '<section class="section"><div class="wrap">' +
        '<div class="panel"><div class="profile-head">' +
          '<div class="avatar">' + esc(initials(user.name)) + "</div>" +
          "<div><h2 style=\"margin:0\">" + esc(user.name) + "</h2>" +
          '<p style="margin:4px 0;color:var(--muted)">' + esc(user.email) + "</p>" +
          '<span class="role-pill ' + esc(user.role) + '">' + esc(user.role) + "</span>" +
          (user.studentId ? ' <span class="role-pill">ID ' + esc(user.studentId) + "</span>" : "") +
          "</div></div></div>" +
        '<div class="tabs">' +
          ["overview", "orders", "wishlist", "settings"].map(function (t) {
            return '<button data-ptab="' + t + '" class="' + (tab === t ? "on" : "") + '">' +
              t.charAt(0).toUpperCase() + t.slice(1) + (t === "orders" ? " (" + myOrders.length + ")" : "") + "</button>";
          }).join("") +
        "</div>" +
        body +
      "</div></section>";

    bindNav(app);
    bindProductActions(app);
    initReveal();
    $all("[data-ptab]", app).forEach(function (btn) {
      btn.addEventListener("click", function () { view.profileTab = btn.getAttribute("data-ptab"); render(); });
    });
    var form = document.getElementById("profileForm");
    if (form) {
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        user.name = document.getElementById("pfName").value.trim() || user.name;
        user.phone = document.getElementById("pfPhone").value.trim();
        user.address = document.getElementById("pfAddress").value.trim();
        save();
        renderHeader();
        toast("Profile updated.");
        render();
      });
    }
  }

  /* ---------- about ---------- */

  function aboutView() {
    app.innerHTML =
      '<section class="section"><div class="wrap">' +
        '<div class="about-grid">' +
          "<div><h2 style=\"font-size:2.6rem\">A small store with a big heart, built for CSE405.</h2>" +
          "<p>Azmira Living is an e-commerce website designed and developed by <strong>Azmira Akter</strong> " +
          "(Student ID: 222-0253-203), Department of CSE, Atish Dipankar University of Science and Technology, " +
          "as a course project for CSE405.</p>" +
          "<p>The whole application is written in vanilla HTML, CSS and JavaScript. There is no framework and no " +
          "build step, so the project runs by simply opening index.html or serving the folder with any static host.</p>" +
          '<div class="hero-cta"><button class="btn terra" data-nav="shop">Browse the shop</button>' +
          '<button class="btn ghost" data-nav="login">Try demo accounts</button></div></div>' +
          '<img src="assets/images/hero-fashion.jpg" alt="Shopping at Azmira Living">' +
        "</div>" +
      "</div></section>" +
      '<section class="section" style="padding-top:0"><div class="wrap">' +
        '<div class="section-head"><div><h2>What this project includes</h2></div></div>' +
        '<div class="feature-grid">' +
          '<div class="feature-card reveal"><h3>Storefront</h3><p>Product catalogue with search, category filters, price range and sorting, quick view, wishlist, cart drawer with coupons and a full checkout flow.</p></div>' +
          '<div class="feature-card reveal"><h3>Admin panel</h3><p>Sales dashboard with charts, product create, edit and delete, order status management, coupon management and store settings.</p></div>' +
          '<div class="feature-card reveal"><h3>Role based access</h3><p>Admin, manager, customer and guest roles. Each role only sees and can do what its permission list allows, checked before every action.</p></div>' +
          '<div class="feature-card reveal"><h3>Motion design</h3><p>Scroll reveal animations, a floating hero card, marquee strip, hover lift on cards and smooth drawer and modal transitions, with reduced motion support.</p></div>' +
          '<div class="feature-card reveal"><h3>Data persistence</h3><p>Cart, wishlist, users, products and orders are saved in localStorage, so the store remembers everything between visits.</p></div>' +
          '<div class="feature-card reveal"><h3>Responsive layout</h3><p>The layout adapts from wide desktop screens down to small phones, with a collapsible navigation menu.</p></div>' +
        "</div>" +
      "</div></section>" +
      '<section class="section" style="padding-top:0"><div class="wrap">' +
        '<div class="student-card reveal"><div class="avatar">AA</div>' +
        "<div><h2>Azmira Akter</h2>" +
        "<p>Student ID: 222-0253-203<br>Department of CSE<br>Atish Dipankar University of Science and Technology<br>Course: CSE405</p>" +
        "</div></div>" +
      "</div></section>";
    bindNav(app);
    initReveal();
  }

  /* ---------- admin ---------- */

  function adminGuard() {
    if (!can("dashboard")) {
      app.innerHTML =
        '<section class="success-hero"><div class="success-mark" style="background:var(--terra)">!</div>' +
        "<h1 style=\"font-size:2.4rem\">Admin access needed</h1>" +
        "<p>This area is only for admin and manager accounts. Sign in with a demo team account to continue.</p>" +
        '<div class="hero-cta" style="justify-content:center"><button class="btn terra" data-nav="login">Sign in</button>' +
        '<button class="btn ghost" data-nav="home">Back to home</button></div></section>';
      bindNav(app);
      return false;
    }
    return true;
  }

  function adminShell(content) {
    var user = currentUser();
    var tabs = [
      ["dashboard", "Dashboard"],
      ["products", "Products"],
      ["orders", "Orders"],
      ["coupons", "Coupons"]
    ];
    if (can("users:write")) tabs.push(["users", "Users and roles"]);
    if (can("settings:write")) tabs.push(["settings", "Store settings"]);

    app.innerHTML =
      '<section class="section"><div class="wrap">' +
        '<div class="section-head"><div><h2>Admin panel</h2>' +
        "<p>Signed in as " + esc(user.name) + " (" + esc(user.role) + "). " +
        (user.role === "manager"
          ? "Managers can manage products and orders, but cannot delete products, manage users or change store settings."
          : "Admins have full control over products, orders, users, coupons and settings.") +
        "</p></div></div>" +
        '<div class="admin-layout">' +
          '<aside class="admin-side"><h3>Azmira Living</h3><p>Store management</p><nav>' +
            tabs.map(function (t) {
              return '<button data-atab="' + t[0] + '" class="' + (view.adminTab === t[0] ? "on" : "") + '">' + t[1] + "</button>";
            }).join("") +
          "</nav></aside>" +
          "<div>" + content + "</div>" +
        "</div>" +
      "</div></section>";

    $all("[data-atab]", app).forEach(function (btn) {
      btn.addEventListener("click", function () { view.adminTab = btn.getAttribute("data-atab"); render(); });
    });
  }

  function drawChart(canvas, labels, values) {
    var dpr = window.devicePixelRatio || 1;
    var w = canvas.clientWidth, h = 240;
    canvas.width = w * dpr;
    canvas.height = h * dpr;
    var ctx = canvas.getContext("2d");
    ctx.scale(dpr, dpr);
    var max = Math.max.apply(null, values.concat([1]));
    var pad = 34, chartH = h - pad - 34, chartW = w - 16;
    var step = chartW / values.length;
    var barW = Math.min(54, step * 0.55);
    var best = values.indexOf(max);
    function frame(progress) {
      ctx.clearRect(0, 0, w, h);
      ctx.strokeStyle = "#e5dccb";
      ctx.lineWidth = 1;
      for (var g = 0; g <= 4; g++) {
        var gy = 26 + chartH - (chartH * g / 4);
        ctx.beginPath(); ctx.moveTo(8, gy); ctx.lineTo(w - 8, gy); ctx.stroke();
      }
      values.forEach(function (v, i) {
      var bh = chartH * v / max * progress;
      var x = 8 + step * i + (step - barW) / 2;
      var yTop = 26 + chartH - bh;
      ctx.fillStyle = i === best ? "#c96f4a" : "#123b2f";
      ctx.beginPath();
      if (ctx.roundRect) ctx.roundRect(x, yTop, barW, bh, [7, 7, 0, 0]);
      else ctx.rect(x, yTop, barW, bh);
      ctx.fill();
      ctx.fillStyle = "#68766e";
      ctx.font = "600 11px Hind Siliguri, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(labels[i], x + barW / 2, h - 12);
      ctx.fillStyle = "#1d2a24";
      ctx.font = "700 11px Hind Siliguri, sans-serif";
      ctx.fillText("৳" + Math.round(v / 1000) + "k", x + barW / 2, yTop - 6);
      });
    }
    if (reduceMotion) { frame(1); return; }
    var start = null;
    function animate(ts) {
      if (!start) start = ts;
      var p = Math.min((ts - start) / 750, 1);
      frame(1 - Math.pow(1 - p, 3));
      if (p < 1) requestAnimationFrame(animate);
    }
    requestAnimationFrame(animate);
  }

  function adminDashboard() {
    var revenue = db.orders.filter(function (o) { return o.status !== "Cancelled"; })
      .reduce(function (s, o) { return s + o.total; }, 0);
    var pending = db.orders.filter(function (o) { return o.status === "Pending"; }).length;
    var lowStock = db.products.filter(function (p) { return p.stock <= 8; });

    /* last 7 days of revenue for the chart */
    var labels = [], values = [];
    for (var d = 6; d >= 0; d--) {
      var date = new Date();
      date.setDate(date.getDate() - d);
      var key = date.toISOString().slice(0, 10);
      labels.push(date.toLocaleDateString("en-GB", { weekday: "short" }));
      values.push(db.orders.filter(function (o) { return o.date === key && o.status !== "Cancelled"; })
        .reduce(function (s, o) { return s + o.total; }, 0));
    }
    /* if the demo week is empty, chart the seed orders by their own dates */
    if (values.every(function (v) { return v === 0; })) {
      var byDate = {};
      db.orders.forEach(function (o) { byDate[o.date] = (byDate[o.date] || 0) + o.total; });
      var keys = Object.keys(byDate).sort().slice(-7);
      labels = keys.map(function (k) { return k.slice(5); });
      values = keys.map(function (k) { return byDate[k]; });
    }

    adminShell(
      '<div class="stat-grid">' +
        '<div class="stat-card"><span>Total revenue</span><strong>' + taka(revenue) + "</strong><small>from " + db.orders.length + " orders</small></div>" +
        '<div class="stat-card"><span>Orders</span><strong>' + db.orders.length + "</strong><small>" + pending + " waiting for review</small></div>" +
        '<div class="stat-card"><span>Products</span><strong>' + db.products.length + "</strong><small>" + lowStock.length + " low on stock</small></div>" +
        '<div class="stat-card"><span>Registered users</span><strong>' + db.users.length + "</strong><small>across all roles</small></div>" +
      "</div>" +
      '<div class="chart-card"><h3 style="margin-bottom:14px">Revenue by day</h3><canvas id="revChart" aria-label="Revenue chart"></canvas></div>' +
      '<div class="dash-panels">' +
        '<div class="panel"><h3>Latest orders</h3>' +
          db.orders.slice(0, 5).map(function (o) {
            return '<div class="order-line"><span><strong>' + esc(o.id) + "</strong> | " + esc(o.name) + '</span>' +
              '<span><span class="status-pill ' + esc(o.status) + '">' + esc(o.status) + "</span> " + taka(o.total) + "</span></div>";
          }).join("") +
        "</div>" +
        '<div class="panel"><h3>Low stock alerts</h3>' +
          (lowStock.length
            ? lowStock.map(function (p) {
                return '<div class="order-line"><span>' + esc(p.name) + '</span><strong style="color:var(--bad)">' + p.stock + " left</strong></div>";
              }).join("")
            : "<p>All products are well stocked.</p>") +
        "</div>" +
      "</div>"
    );
    drawChart(document.getElementById("revChart"), labels, values);
  }

  function adminProducts() {
    var canDelete = can("products:delete");
    adminShell(
      (canDelete ? "" : '<div class="notice">Manager role: you can add and edit products, but deleting is reserved for admins.</div>') +
      '<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px;flex-wrap:wrap;gap:12px">' +
        "<h3 style=\"margin:0;font-size:1.4rem\">Products (" + db.products.length + ')</h3>' +
        '<button class="btn terra small" id="addProductBtn">Add new product</button></div>' +
      '<div class="table-wrap"><table><thead><tr><th>Product</th><th>Category</th><th>Price</th><th>Stock</th><th>Rating</th><th>Actions</th></tr></thead><tbody>' +
      db.products.map(function (p) {
        return "<tr>" +
          '<td data-label="Product"><span class="td-product"><img src="' + esc(p.img) + '" alt="">' + esc(p.name) + "</span></td>" +
          "<td data-label=\"Category\">" + esc(p.category) + "</td>" +
          "<td data-label=\"Price\"><strong>" + taka(p.price) + "</strong>" + (p.oldPrice ? '<br><span class="old-price">' + taka(p.oldPrice) + "</span>" : "") + "</td>" +
          '<td data-label="Stock">' + (p.stock <= 8 ? '<strong style="color:var(--bad)">' + p.stock + "</strong>" : p.stock) + "</td>" +
          "<td data-label=\"Rating\">" + p.rating.toFixed(1) + " (" + p.reviews + ")</td>" +
          '<td data-label="Actions"><span class="row-actions"><button class="mini-btn" data-edit="' + p.id + '">Edit</button>' +
          (canDelete ? '<button class="mini-btn danger" data-del="' + p.id + '">Delete</button>' : "") +
          "</span></td></tr>";
      }).join("") +
      "</tbody></table></div>"
    );
    document.getElementById("addProductBtn").addEventListener("click", function () { productForm(null); });
    $all("[data-edit]", app).forEach(function (b) {
      b.addEventListener("click", function () { productForm(productById(b.getAttribute("data-edit"))); });
    });
    $all("[data-del]", app).forEach(function (b) {
      b.addEventListener("click", function () {
        var p = productById(b.getAttribute("data-del"));
        if (!can("products:delete")) { toast("Your role cannot delete products.", true); return; }
        if (!window.confirm("Delete \"" + p.name + "\" from the store?")) return;
        db.products = db.products.filter(function (x) { return x.id !== p.id; });
        db.cart = db.cart.filter(function (i) { return i.id !== p.id; });
        db.wishlist = db.wishlist.filter(function (id) { return id !== p.id; });
        save(); renderHeader(); render();
        toast("Product deleted.");
      });
    });
  }

  function productForm(p) {
    if (!can("products:write")) { toast("Your role cannot edit products.", true); return; }
    var isNew = !p;
    p = p || { name: "", category: "Fashion", price: "", oldPrice: "", stock: 10, img: "assets/images/handbag.jpg", tag: "", desc: "" };
    var imageChoices = ["handbag", "headphones", "watch", "sneakers-red", "perfume", "serum", "chair", "lamp", "camera", "keyboard", "backpack", "dress", "earbuds", "smartwatch", "sofa", "wallet", "lipstick", "vase"]
      .map(function (n) { return "assets/images/" + n + ".jpg"; });

    openModal(
      '<button class="icon-btn modal-close" id="modalClose" aria-label="Close">×</button>' +
      '<div style="padding:34px"><h2>' + (isNew ? "Add new product" : "Edit product") + "</h2>" +
      '<form id="productForm">' +
        '<div class="field"><label for="pfName2">Product name</label><input id="pfName2" value="' + esc(p.name) + '" required></div>' +
        '<div class="form-grid">' +
          '<div class="field"><label for="pfCat">Category</label><select id="pfCat">' +
            ["Fashion", "Electronics", "Home", "Beauty"].map(function (c) {
              return '<option' + (p.category === c ? " selected" : "") + ">" + c + "</option>";
            }).join("") + "</select></div>" +
          '<div class="field"><label for="pfTag">Tag</label><select id="pfTag">' +
            ["", "New", "Bestseller", "Trending", "Premium"].map(function (t) {
              return '<option value="' + t + '"' + (p.tag === t ? " selected" : "") + ">" + (t || "None") + "</option>";
            }).join("") + "</select></div>" +
        "</div>" +
        '<div class="form-grid">' +
          '<div class="field"><label for="pfPrice">Price (BDT)</label><input id="pfPrice" type="number" min="1" value="' + p.price + '" required></div>' +
          '<div class="field"><label for="pfOld">Old price (optional)</label><input id="pfOld" type="number" min="0" value="' + (p.oldPrice || "") + '"></div>' +
        "</div>" +
        '<div class="form-grid">' +
          '<div class="field"><label for="pfStock">Stock</label><input id="pfStock" type="number" min="0" value="' + p.stock + '" required></div>' +
          '<div class="field"><label for="pfImg">Image</label><select id="pfImg">' +
            imageChoices.map(function (src) {
              return '<option value="' + src + '"' + (p.img === src ? " selected" : "") + ">" + src.split("/").pop() + "</option>";
            }).join("") + "</select></div>" +
        "</div>" +
        '<div class="field"><label for="pfDesc">Description</label><textarea id="pfDesc" rows="3">' + esc(p.desc) + "</textarea></div>" +
        '<button class="btn terra block" type="submit">' + (isNew ? "Add product" : "Save changes") + "</button>" +
      "</form></div>"
    );
    document.getElementById("modalClose").addEventListener("click", closeModal);
    document.getElementById("productForm").addEventListener("submit", function (e) {
      e.preventDefault();
      var data = {
        name: document.getElementById("pfName2").value.trim(),
        category: document.getElementById("pfCat").value,
        tag: document.getElementById("pfTag").value,
        price: Number(document.getElementById("pfPrice").value),
        oldPrice: Number(document.getElementById("pfOld").value) || 0,
        stock: Number(document.getElementById("pfStock").value),
        img: document.getElementById("pfImg").value,
        desc: document.getElementById("pfDesc").value.trim()
      };
      if (!data.name || data.price <= 0) { toast("Name and a valid price are required.", true); return; }
      if (isNew) {
        data.id = db.products.reduce(function (m, x) { return Math.max(m, x.id); }, 0) + 1;
        data.rating = 4.5;
        data.reviews = 0;
        db.products.unshift(data);
        toast("Product added to the store.");
      } else {
        for (var k in data) p[k] = data[k];
        toast("Product updated.");
      }
      save();
      closeModal();
      render();
    });
  }

  function adminOrders() {
    var statuses = ["Pending", "Processing", "Shipped", "Delivered", "Cancelled"];
    adminShell(
      "<h3 style=\"font-size:1.4rem;margin-bottom:16px\">Orders (" + db.orders.length + ")</h3>" +
      '<div class="table-wrap"><table><thead><tr><th>Order</th><th>Customer</th><th>Items</th><th>Payment</th><th>Total</th><th>Status</th></tr></thead><tbody>' +
      db.orders.map(function (o) {
        return "<tr><td data-label=\"Order\"><strong>" + esc(o.id) + '</strong><br><span class="stock-note">' + esc(o.date) + "</span></td>" +
          "<td data-label=\"Customer\">" + esc(o.name) + '<br><span class="stock-note">' + esc(o.phone) + "<br>" + esc(o.address) + "</span></td>" +
          "<td data-label=\"Items\">" + o.items.map(function (i) { return esc(i.name) + " × " + i.qty; }).join("<br>") + "</td>" +
          "<td data-label=\"Payment\">" + esc(o.payment) + "</td>" +
          "<td data-label=\"Total\"><strong>" + taka(o.total) + "</strong></td>" +
          '<td data-label="Status"><select class="inline" data-order-status="' + esc(o.id) + '">' +
            statuses.map(function (s) {
              return '<option' + (o.status === s ? " selected" : "") + ">" + s + "</option>";
            }).join("") + "</select></td></tr>";
      }).join("") +
      "</tbody></table></div>"
    );
    $all("[data-order-status]", app).forEach(function (sel) {
      sel.addEventListener("change", function () {
        if (!can("orders:write")) { toast("Your role cannot update orders.", true); render(); return; }
        var order = db.orders.filter(function (o) { return o.id === sel.getAttribute("data-order-status"); })[0];
        order.status = sel.value;
        save();
        toast("Order " + order.id + " is now " + order.status + ".");
        render();
      });
    });
  }

  function adminCoupons() {
    var canWrite = can("coupons:write");
    adminShell(
      (canWrite ? "" : '<div class="notice">Manager role: coupons are read only for you. Admins manage coupon codes.</div>') +
      "<h3 style=\"font-size:1.4rem;margin-bottom:16px\">Coupon codes</h3>" +
      '<div class="table-wrap" style="margin-bottom:22px"><table><thead><tr><th>Code</th><th>Discount</th><th>Status</th>' +
      (canWrite ? "<th>Actions</th>" : "") + "</tr></thead><tbody>" +
      db.coupons.map(function (c) {
        return "<tr><td data-label=\"Code\"><strong>" + esc(c.code) + "</strong></td><td data-label=\"Discount\">" + c.percent + "% off</td>" +
          "<td data-label=\"Status\">" + (c.active ? '<span class="status-pill Delivered">Active</span>' : '<span class="status-pill Cancelled">Off</span>') + "</td>" +
          (canWrite
            ? '<td data-label="Actions"><span class="row-actions"><button class="mini-btn" data-coupon-toggle="' + esc(c.code) + '">' + (c.active ? "Turn off" : "Turn on") + "</button>" +
              '<button class="mini-btn danger" data-coupon-del="' + esc(c.code) + '">Delete</button></span></td>'
            : "") +
          "</tr>";
      }).join("") +
      "</tbody></table></div>" +
      (canWrite
        ? '<form class="panel" id="couponForm"><h3>Add a coupon</h3><div class="form-grid">' +
          '<div class="field"><label for="cpCode">Code</label><input id="cpCode" placeholder="EID20" style="text-transform:uppercase" required></div>' +
          '<div class="field"><label for="cpPercent">Percent off</label><input id="cpPercent" type="number" min="1" max="90" placeholder="20" required></div>' +
          '</div><button class="btn terra" type="submit">Add coupon</button></form>'
        : "")
    );
    $all("[data-coupon-toggle]", app).forEach(function (b) {
      b.addEventListener("click", function () {
        var c = db.coupons.filter(function (x) { return x.code === b.getAttribute("data-coupon-toggle"); })[0];
        c.active = !c.active;
        save(); render();
        toast("Coupon " + c.code + " is now " + (c.active ? "active" : "off") + ".");
      });
    });
    $all("[data-coupon-del]", app).forEach(function (b) {
      b.addEventListener("click", function () {
        db.coupons = db.coupons.filter(function (x) { return x.code !== b.getAttribute("data-coupon-del"); });
        save(); render();
        toast("Coupon deleted.");
      });
    });
    var form = document.getElementById("couponForm");
    if (form) {
      form.addEventListener("submit", function (e) {
        e.preventDefault();
        var code = document.getElementById("cpCode").value.trim().toUpperCase();
        var percent = Number(document.getElementById("cpPercent").value);
        if (!code || percent < 1 || percent > 90) { toast("Enter a code and a percent between 1 and 90.", true); return; }
        if (db.coupons.some(function (c) { return c.code === code; })) { toast("That code already exists.", true); return; }
        db.coupons.push({ code: code, percent: percent, active: true });
        save(); render();
        toast("Coupon " + code + " added.");
      });
    }
  }

  function adminUsers() {
    if (!can("users:write")) { view.adminTab = "dashboard"; render(); return; }
    var me = currentUser();
    adminShell(
      "<h3 style=\"font-size:1.4rem;margin-bottom:8px\">Users and roles</h3>" +
      '<p style="color:var(--muted)">Change a role and that user immediately gains or loses access. ' +
      "Admin: full control. Manager: products and orders. Customer: shopping and own orders.</p>" +
      '<div class="table-wrap"><table><thead><tr><th>User</th><th>Email</th><th>Phone</th><th>Role</th></tr></thead><tbody>' +
      db.users.map(function (u) {
        return "<tr><td data-label=\"User\"><span class=\"td-product\"><span class=\"avatar\" style=\"width:40px;height:40px;font-size:.85rem\">" + esc(initials(u.name)) + "</span>" +
          esc(u.name) + (u.studentId ? '<br><span class="stock-note">ID ' + esc(u.studentId) + "</span>" : "") + "</span></td>" +
          "<td data-label=\"Email\">" + esc(u.email) + "</td><td data-label=\"Phone\">" + esc(u.phone || "-") + "</td>" +
          '<td data-label="Role"><select class="inline" data-user-role="' + esc(u.email) + '"' + (u.email === me.email ? " disabled title=\"You cannot change your own role\"" : "") + ">" +
            ["admin", "manager", "customer"].map(function (r) {
              return '<option value="' + r + '"' + (u.role === r ? " selected" : "") + ">" + r + "</option>";
            }).join("") + "</select></td></tr>";
      }).join("") +
      "</tbody></table></div>"
    );
    $all("[data-user-role]", app).forEach(function (sel) {
      sel.addEventListener("change", function () {
        var u = db.users.filter(function (x) { return x.email === sel.getAttribute("data-user-role"); })[0];
        u.role = sel.value;
        save();
        toast(u.name + " is now a " + u.role + ".");
        render();
      });
    });
  }

  function adminSettings() {
    if (!can("settings:write")) { view.adminTab = "dashboard"; render(); return; }
    adminShell(
      '<form class="panel" id="settingsForm"><h3>Store settings</h3>' +
        '<div class="field"><label for="stAnnounce">Announcement bar text</label><input id="stAnnounce" value="' + esc(db.settings.announcement) + '"></div>' +
        '<div class="form-grid">' +
          '<div class="field"><label for="stFee">Delivery fee (BDT)</label><input id="stFee" type="number" min="0" value="' + db.settings.deliveryFee + '"></div>' +
          '<div class="field"><label for="stFree">Free delivery over (BDT)</label><input id="stFree" type="number" min="0" value="' + db.settings.freeDeliveryOver + '"></div>' +
        "</div>" +
        '<button class="btn terra" type="submit">Save settings</button>' +
      "</form>" +
      '<div class="panel" style="margin-top:22px"><h3>Demo data</h3>' +
      "<p style=\"color:var(--muted)\">Reset everything back to the original seed data. Useful before a class presentation, " +
      "so products, orders and accounts look exactly like the README describes.</p>" +
      '<button class="btn ghost" id="resetBtn">Reset demo data</button></div>'
    );
    document.getElementById("settingsForm").addEventListener("submit", function (e) {
      e.preventDefault();
      db.settings.announcement = document.getElementById("stAnnounce").value.trim();
      db.settings.deliveryFee = Number(document.getElementById("stFee").value) || 0;
      db.settings.freeDeliveryOver = Number(document.getElementById("stFree").value) || 0;
      save();
      renderHeader();
      toast("Store settings saved.");
    });
    document.getElementById("resetBtn").addEventListener("click", function () {
      if (!window.confirm("Reset all demo data to the original state?")) return;
      localStorage.removeItem(DB_KEY);
      db = loadDb();
      save();
      renderHeader();
      toast("Demo data has been reset.");
      go("home");
    });
  }

  function adminView() {
    if (!adminGuard()) return;
    if (view.adminTab === "products") adminProducts();
    else if (view.adminTab === "orders") adminOrders();
    else if (view.adminTab === "coupons") adminCoupons();
    else if (view.adminTab === "users") adminUsers();
    else if (view.adminTab === "settings") adminSettings();
    else adminDashboard();
  }

  /* ---------- router ---------- */

  function render() {
    renderHeader();
    $all(".main-nav a").forEach(function (a) {
      a.classList.toggle("active", a.getAttribute("data-nav") === view.name);
    });
    if (view.name === "shop") shopView();
    else if (view.name === "login") loginView();
    else if (view.name === "register") registerView();
    else if (view.name === "checkout") checkoutView();
    else if (view.name === "success") successView();
    else if (view.name === "profile") profileView();
    else if (view.name === "admin") adminView();
    else if (view.name === "about") aboutView();
    else homeView();
    app.classList.remove("view-in");
    void app.offsetWidth;
    app.classList.add("view-in");
  }

  /* ---------- global events ---------- */

  document.getElementById("cartBtn").addEventListener("click", openCart);
  document.getElementById("closeCart").addEventListener("click", closeCart);
  document.getElementById("backdrop").addEventListener("click", closeCart);
  document.getElementById("wishBtn").addEventListener("click", function () {
    if (currentUser()) { view.profileTab = "wishlist"; go("profile"); }
    else { toast("Sign in to see your wishlist, or keep browsing as a guest."); go("shop"); }
  });
  document.getElementById("searchBtn").addEventListener("click", function () {
    go("shop");
    setTimeout(function () {
      var s = document.getElementById("shopSearch");
      if (s) s.focus();
    }, 60);
  });
  document.getElementById("menuBtn").addEventListener("click", function () {
    document.getElementById("mainNav").classList.toggle("open");
  });
  document.getElementById("modalBackdrop").addEventListener("click", function (e) {
    if (e.target === this) closeModal();
  });
  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { closeModal(); closeCart(); }
  });

  var header = document.querySelector(".site-header");
  var progress = document.getElementById("scrollProgress");
  window.addEventListener("scroll", function () {
    var y = window.scrollY;
    header.classList.toggle("scrolled", y > 24);
    var max = document.documentElement.scrollHeight - window.innerHeight;
    if (progress) progress.style.transform = "scaleX(" + (max > 0 ? y / max : 0) + ")";
  }, { passive: true });

  bindNav(document.querySelector(".site-header"));
  bindNav(document.querySelector(".site-footer"));
  save();
  render();
})();
