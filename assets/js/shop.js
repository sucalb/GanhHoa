/* =========================================================
   HIÊN HOA – shop.js
   Giỏ hàng (localStorage), header, tìm kiếm, ngăn kéo giỏ hàng
   và xử lý riêng cho từng trang: main#page[data-page].
   ========================================================= */
(function () {
  "use strict";
  var D = window.HH;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var money = function (n) { return Math.round(n).toLocaleString("vi-VN") + "đ"; };
  var qs = function (k) { return new URLSearchParams(location.search).get(k); };
  var fold = function (s) { return String(s).toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/đ/g, "d"); };
  var esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); };
  var IMG = "assets/img/hoa/";
  var store = {
    get: function (k, d) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? d : v; } catch (e) { return d; } },
    set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  };
  var byMa = function (ma) { return D.sanPham.filter(function (p) { return p.ma === ma; })[0]; };
  var catOf = function (ma) { return D.danhMuc.filter(function (c) { return c.ma === ma; })[0]; };
  var toneOf = function (ma) { return D.tongMau.filter(function (t) { return t.ma === ma; })[0]; };
  var dipOf = function (ma) { return D.dip.filter(function (d) { return d.ma === ma; })[0]; };
  var toneCss = function (t) { return t.mau === "conic" ? "conic-gradient(#a3122e,#e9b923,#4f79b8,#e79aae,#a3122e)" : t.mau; };
  var pct = function (p) { return p.giaCu ? Math.round(100 - p.gia * 100 / p.giaCu) : 0; };
  var PLUS = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>';
  var ARROW = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';

  /* ---------- Tùy chọn theo loại hoa ---------- */
  function sizesOf(p) {
    if (p.loai === "khai-truong") return [{ k: "1t", t: "1 tầng", note: "như ảnh", x: 1 }, { k: "2t", t: "2 tầng", note: "+60% hoa", x: 1.6 }];
    if (p.loai === "hoa-cuoi") return [{ k: "vua", t: "Như ảnh", note: "đường kính 25cm", x: 1 }, { k: "lon", t: "Bó rủ dài", note: "+40% hoa", x: 1.4 }];
    return [{ k: "vua", t: "Như ảnh", note: "tiêu chuẩn", x: 1 }, { k: "lon", t: "Lớn hơn", note: "+35% hoa", x: 1.35 }];
  }
  function extrasOf(p) {
    if (p.loai === "khai-truong") return [{ k: "bang", t: "Băng chúc mừng in tên", g: 0 }, { k: "lap", t: "Lắp đặt trước 7h sáng", g: 100000 }];
    if (p.loai === "hoa-cuoi") return [{ k: "cai", t: "Hoa cài áo chú rể", g: 150000 }, { k: "tay", t: "Hoa cổ tay phù dâu", g: 250000 }, { k: "nem", t: "Bó hoa ném", g: 450000 }];
    return [{ k: "thiep", t: "Thiệp viết tay", g: 0 }, { k: "socola", t: "Socola Ferrero 8 viên", g: 120000 }, { k: "gau", t: "Gấu bông nhỏ", g: 190000 }, { k: "banh", t: "Bánh kem mini", g: 250000 }];
  }
  function unitPrice(p, sizeK, extras) {
    var s = sizesOf(p).filter(function (x) { return x.k === sizeK; })[0] || sizesOf(p)[0];
    var base = Math.round(p.gia * s.x / 10000) * 10000;
    return base + extrasOf(p).filter(function (e) { return extras.indexOf(e.k) > -1; }).reduce(function (a, e) { return a + e.g; }, 0);
  }

  /* ---------- Giỏ hàng ---------- */
  var Cart = {
    KEY: "hh_gio",
    raw: function () { return store.get(this.KEY, []).filter(function (i) { return byMa(i.ma); }); },
    save: function (items) { store.set(this.KEY, items); UI.count(true); UI.drawer(); },
    add: function (ma, size, extras, qty) {
      var items = this.raw(), key = [ma, size, extras.slice().sort().join("+")].join("|");
      var hit = items.filter(function (i) { return i.key === key; })[0];
      if (hit) hit.qty = Math.min(20, hit.qty + qty); else items.push({ key: key, ma: ma, size: size, extras: extras, qty: qty });
      this.save(items);
    },
    setQty: function (key, q) { var items = this.raw(); items.forEach(function (i) { if (i.key === key) i.qty = Math.min(20, Math.max(1, q)); }); this.save(items); },
    remove: function (key) { this.save(this.raw().filter(function (i) { return i.key !== key; })); },
    lines: function () {
      return this.raw().map(function (i) {
        var p = byMa(i.ma), s = sizesOf(p).filter(function (x) { return x.k === i.size; })[0] || sizesOf(p)[0];
        var ex = extrasOf(p).filter(function (e) { return i.extras.indexOf(e.k) > -1; });
        return { key: i.key, p: p, qty: i.qty, unit: unitPrice(p, i.size, i.extras), note: [s.t].concat(ex.map(function (e) { return e.t; })).join(" · ") };
      });
    },
    sub: function () { return this.lines().reduce(function (a, l) { return a + l.unit * l.qty; }, 0); },
    count: function () { return this.raw().reduce(function (a, i) { return a + i.qty; }, 0); }
  };
  var FREE = 800000;
  var COUPONS = {
    HIENHOA10: { t: "Giảm 10% (tối đa 150.000đ)", min: 0, calc: function (s) { return Math.min(150000, Math.round(s * .1 / 1000) * 1000); } },
    YEUHOA50: { t: "Giảm 50.000đ cho đơn từ 800.000đ", min: 800000, calc: function () { return 50000; } },
    FREESHIP: { t: "Miễn phí giao hoa", min: 0, ship: true, calc: function () { return 0; } }
  };
  function couponCheck(code, sub) {
    var c = COUPONS[code];
    if (!c) return { ok: false, msg: "Mã giảm giá không đúng. Thử HIENHOA10, YEUHOA50 hoặc FREESHIP." };
    if (sub < c.min) return { ok: false, msg: "Mã " + code + " áp dụng cho đơn từ " + money(c.min) + "." };
    return { ok: true, c: c, off: c.calc(sub), msg: "Đã áp dụng " + code + ": " + c.t + "." };
  }

  /* ---------- UI chung ---------- */
  var UI = {
    count: function (bump) {
      var n = Cart.count();
      $$("[data-count]").forEach(function (el) { el.textContent = n; el.hidden = !n; if (bump) { el.classList.remove("bump"); el.offsetWidth; el.classList.add("bump"); } });
    },
    lock: function (on) { document.body.style.overflow = on ? "hidden" : ""; document.body.classList.toggle("lock", on); },
    toast: function (t) { var el = $("#toast"); el.textContent = t; el.classList.add("on"); clearTimeout(this.tt); this.tt = setTimeout(function () { el.classList.remove("on"); }, 2800); },
    openDrawer: function () { this.drawer(); $("#drawer").classList.add("on"); $("#veil").classList.add("on"); this.lock(true); },
    closeAll: function () {
      ["#drawer", "#veil"].forEach(function (s) { var e = $(s); if (e) e.classList.remove("on"); });
      ["#search", "#mnav"].forEach(function (s) { var e = $(s); if (e) e.classList.remove("open"); });
      this.lock(false);
    },
    freeBar: function (sub) {
      var left = FREE - sub;
      return '<div class="free">' + (left > 0 ? "Thêm <b>" + money(left) + "</b> để được miễn phí giao hoa nội thành" : "🎉 Đơn của bạn được <b>miễn phí giao hoa</b> nội thành") +
        '<div class="free__bar"><i style="width:' + Math.min(100, sub / FREE * 100) + '%"></i></div></div>';
    },
    lineHTML: function (l, big) {
      return '<div class="line-item"><a href="san-pham.html?ma=' + l.p.ma + '"><img src="' + IMG + l.p.anh[0] + '" alt="' + esc(l.p.ten) + '"></a>' +
        '<div><b><a href="san-pham.html?ma=' + l.p.ma + '">' + esc(l.p.ten) + '</a></b><small>' + esc(l.note) + (big ? "<br>Đơn giá " + money(l.unit) : "") + "</small>" +
        '<div class="qty"><button type="button" data-q="-1" data-k="' + esc(l.key) + '" aria-label="Bớt">−</button><input type="number" min="1" max="20" value="' + l.qty + '" data-k="' + esc(l.key) + '" aria-label="Số lượng"><button type="button" data-q="1" data-k="' + esc(l.key) + '" aria-label="Thêm">+</button></div>' +
        '<br><button class="rm" type="button" data-rm="' + esc(l.key) + '">Xóa</button></div><span class="price">' + money(l.unit * l.qty) + "</span></div>";
    },
    emptyHTML: function () {
      return '<div class="empty-cart"><svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1"><circle cx="12" cy="12" r="2"/><path d="M12 10c-1-3-4-4-5-2s1 4 5 4c-3 1-5 3-3 5s4 0 3-3c1 3 4 4 5 2s-1-4-5-4c3-1 5-3 3-5s-4 0-3 3"/></svg><p>Giỏ hàng đang trống</p><a class="btn btn--ink" href="bo-hoa.html">Chọn hoa ngay ' + ARROW + "</a></div>";
    },
    drawer: function () {
      var body = $("#drawerBody"), foot = $("#drawerFoot"); if (!body) return;
      var lines = Cart.lines(), sub = Cart.sub();
      $("#drawerN").textContent = Cart.count();
      body.innerHTML = lines.length ? lines.map(function (l) { return UI.lineHTML(l); }).join("") : this.emptyHTML();
      foot.hidden = !lines.length;
      foot.innerHTML = this.freeBar(sub) + '<div class="sum sum--total"><span>Tạm tính</span><span>' + money(sub) + "</span></div>" +
        '<div style="display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:16px"><a class="btn btn--line" href="gio-hang.html">Xem giỏ hàng</a><a class="btn btn--wine" href="thanh-toan.html">Đặt hoa</a></div>';
    },
    fly: function (img) {
      var target = $(".hd__cart"); if (!img || !target || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
      var a = img.getBoundingClientRect(), b = target.getBoundingClientRect();
      var f = document.createElement("img"); f.src = img.currentSrc || img.src; f.className = "flyer";
      f.style.cssText = "left:" + a.left + "px;top:" + a.top + "px;width:" + a.width + "px;height:" + a.height + "px";
      document.body.appendChild(f);
      requestAnimationFrame(function () {
        f.style.transform = "translate(" + (b.left + b.width / 2 - a.left - a.width / 2) + "px," + (b.top + b.height / 2 - a.top - a.height / 2) + "px) scale(" + (40 / a.width) + ")";
        f.style.opacity = ".4";
      });
      setTimeout(function () { f.remove(); }, 950);
    },
    quickAdd: function (ma, img) {
      var p = byMa(ma); if (!p) return;
      Cart.add(ma, sizesOf(p)[0].k, extrasOf(p)[0].g === 0 ? [extrasOf(p)[0].k] : [], 1);
      this.fly(img);
      var self = this; setTimeout(function () { self.openDrawer(); }, 650);
    },
    search: function (q) {
      var box = $("#searchRes"), w = fold(q.trim());
      if (w.length < 2) { box.innerHTML = ""; return; }
      var list = D.sanPham.filter(function (p) { return fold(p.ten + " " + p.hoa.join(" ") + " " + catOf(p.loai).ten + " " + toneOf(p.tong).ten).indexOf(w) > -1; });
      box.innerHTML = list.length ? list.slice(0, 8).map(function (p) {
        return '<a href="san-pham.html?ma=' + p.ma + '"><img src="' + IMG + p.anh[0] + '" alt="" loading="lazy"><b>' + esc(p.ten) + "</b><small>" + money(p.gia) + "</small></a>";
      }).join("") + (list.length > 8 ? '<a class="search__empty" href="tim-kiem.html?q=' + encodeURIComponent(q) + '">Xem tất cả ' + list.length + " kết quả →</a>" : "")
        : '<p class="search__empty">Chưa có mẫu hoa phù hợp, bạn thử từ khác nhé.</p>';
    },
    init: function () {
      this.count(); this.drawer();
      // dòng thông báo chạy lên
      var tr = $(".notice__track");
      if (tr) { var i = 0, n = tr.children.length; setInterval(function () { i = (i + 1) % n; tr.style.transform = "translateY(" + (-36 * i) + "px)"; }, 3800); }
      var sIn = $("#searchIn");
      if (sIn) sIn.addEventListener("input", function () { UI.search(sIn.value); });
      document.addEventListener("click", function (e) {
        var t = e.target, a = t.closest("[data-act]"), act = a && a.getAttribute("data-act");
        if (act === "cart") { e.preventDefault(); UI.openDrawer(); }
        if (act === "search") { $("#search").classList.add("open"); UI.lock(true); setTimeout(function () { sIn.focus(); }, 200); }
        if (act === "menu") { $("#mnav").classList.add("open"); UI.lock(true); }
        if (act === "close" || t.id === "veil") UI.closeAll();
        var add = t.closest("[data-add]");
        if (add) { e.preventDefault(); var card = add.closest(".pc"); UI.quickAdd(add.getAttribute("data-add"), card && $("img", card)); }
        var q = t.closest("[data-q]");
        if (q) { var k = q.getAttribute("data-k"), it = Cart.raw().filter(function (i) { return i.key === k; })[0]; if (it) Cart.setQty(k, it.qty + +q.getAttribute("data-q")); Pages.refresh(); }
        var rm = t.closest("[data-rm]");
        if (rm) { Cart.remove(rm.getAttribute("data-rm")); UI.toast("Đã xóa khỏi giỏ hàng"); Pages.refresh(); }
      });
      document.addEventListener("change", function (e) {
        var k = e.target.getAttribute && e.target.getAttribute("data-k");
        if (k && e.target.tagName === "INPUT") { Cart.setQty(k, parseInt(e.target.value, 10) || 1); Pages.refresh(); }
      });
      document.addEventListener("keydown", function (e) { if (e.key === "Escape") UI.closeAll(); });
      // đăng ký nhận tin ở chân trang
      var nf = $("#newsForm");
      if (nf) nf.addEventListener("submit", function (e) {
        e.preventDefault();
        var v = nf.email.value.trim(), ok = /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(v);
        $("small", nf.parentNode).textContent = ok ? "Cảm ơn bạn! Mã HIENHOA10 đã được gửi tới " + v : "Email chưa đúng định dạng.";
        if (ok) { var list = store.get("hh_tin", []); list.push(v); store.set("hh_tin", list); nf.reset(); }
      });
    }
  };

  /* ---------- Thẻ sản phẩm ---------- */
  function card(p, i) {
    var t = toneOf(p.tong), d = pct(p);
    var tag = d ? '<span class="pc__tag">−' + d + "%</span>" : p.daBan > 172 ? '<span class="pc__tag pc__tag--hot">Bán chạy</span>' : "";
    return '<article class="pc" style="--i:' + (i || 0) + '"><div class="pc__frame">' +
      '<a class="pc__media" href="san-pham.html?ma=' + p.ma + '" data-cursor="Xem">' + tag +
      '<img src="' + IMG + p.anh[0] + '" alt="' + esc(p.ten) + '" loading="lazy"><img class="alt" src="' + IMG + p.anh[p.anh.length - 1] + '" alt="" loading="lazy"></a>' +
      '<button class="pc__add" type="button" data-add="' + p.ma + '" aria-label="Thêm ' + esc(p.ten) + ' vào giỏ">' + PLUS + "Thêm vào giỏ</button></div>" +
      '<div class="pc__info"><h3><a href="san-pham.html?ma=' + p.ma + '">' + esc(p.ten) + "</a></h3>" +
      '<p class="pc__meta"><i style="background:' + toneCss(t) + '"></i>' + esc(p.hoa.slice(0, 2).join(", ")) + "</p>" +
      '<p class="pc__price">' + money(p.gia) + (p.giaCu ? "<s>" + money(p.giaCu) + "</s>" : "") + "</p></div></article>";
  }
  function fill(el, list) {
    el.classList.remove("swap"); el.offsetWidth;
    el.innerHTML = list.length ? list.map(card).join("") : '<div class="nores"><p>Chưa có mẫu phù hợp bộ lọc</p><button class="btn btn--line" type="button" data-reset>Bỏ lọc</button></div>';
    el.classList.add("swap");
  }

  /* ---------- Các trang ---------- */
  var Pages = {
    refresh: function () { var pg = $("#page").getAttribute("data-page"); if (pg === "cart") this.cart(); if (pg === "checkout" && this.co) this.co(); },

    home: function () {
      // tab sản phẩm nổi bật
      var tabs = $("#homeTabs"), grid = $("#homeGrid");
      var best = D.sanPham.slice().sort(function (a, b) { return b.daBan - a.daBan; });
      tabs.innerHTML = '<button class="chip on" type="button" data-c="">Bán chạy</button>' + D.danhMuc.map(function (c) { return '<button class="chip" type="button" data-c="' + c.ma + '">' + c.ten + "</button>"; }).join("");
      var show = function (c) {
        fill(grid, (c ? best.filter(function (p) { return p.loai === c; }) : best).slice(0, 8));
        $$("button", tabs).forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-c") === c); });
        $("#homeMore").href = c ? catOf(c).trang : "tim-kiem.html";
      };
      tabs.addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) show(b.getAttribute("data-c")); });
      show("");

      // chồng thẻ "tuyển chọn tuần này" – kéo để lật
      var picks = ["bo-hoa-grand-amour", "hop-love-letter", "hoa-cuoi-blush-orchid", "gio-mau-don-hong", "binh-red-velvet", "ke-hong-cam-thinh-vuong"].map(byMa);
      var deck = $("#deck"), info = $("#deckInfo"), order = picks.map(function (_, i) { return i; });
      deck.innerHTML = picks.map(function (p, i) { return '<figure class="deck__card" data-i="' + i + '" data-cursor="Kéo"><img src="' + IMG + p.anh[0] + '" alt="' + esc(p.ten) + '" draggable="false"><figcaption>' + esc(p.ten) + "</figcaption></figure>"; }).join("");
      var cards = $$(".deck__card", deck);
      var layout = function () {
        order.forEach(function (idx, pos) {
          var c = cards[idx];
          c.style.zIndex = 10 - pos;
          c.style.setProperty("--rot", (pos === 0 ? 0 : (pos % 2 ? 1 : -1) * (3 + pos * 2.2)) + "deg");
          c.style.setProperty("--tx", (pos * 14) + "px"); c.style.setProperty("--ty", (pos * -6) + "px");
          c.style.setProperty("--sc", 1 - pos * .04); c.style.opacity = pos > 3 ? 0 : 1;
        });
        var p = picks[order[0]];
        info.innerHTML = '<div class="swap"><span class="deck-info__no">0' + (order[0] + 1) + " / 0" + picks.length + " · " + esc(catOf(p.loai).ten) + "</span><h3>" + esc(p.ten) + "</h3><p>" + esc(p.moTa[0]) + '</p><p class="price">' + money(p.gia) +
          '</p><div style="display:flex;gap:10px;flex-wrap:wrap"><button class="btn btn--light" type="button" data-deckadd="' + p.ma + '">' + PLUS + ' Thêm vào giỏ</button><a class="btn btn--line" href="san-pham.html?ma=' + p.ma + '" style="color:var(--paper)">Chi tiết</a></div></div>';
      };
      var next = function (dir) {
        var top = cards[order[0]];
        top.style.setProperty("--tx", (dir || 1) * 130 + "%"); top.style.setProperty("--rot", (dir || 1) * 24 + "deg"); top.style.opacity = 0;
        setTimeout(function () { order.push(order.shift()); top.style.transition = "none"; layout(); top.offsetHeight; top.style.transition = ""; }, 380);
      };
      var prev = function () { order.unshift(order.pop()); layout(); };
      layout();
      $("#deckNext").onclick = function () { next(1); };
      $("#deckPrev").onclick = prev;
      info.addEventListener("click", function (e) { var b = e.target.closest("[data-deckadd]"); if (b) UI.quickAdd(b.getAttribute("data-deckadd"), $("img", cards[order[0]])); });
      // kéo thả
      var drag = null;
      deck.addEventListener("pointerdown", function (e) {
        var c = e.target.closest(".deck__card"); if (!c || +c.getAttribute("data-i") !== order[0]) return;
        drag = { c: c, x: e.clientX, y: e.clientY }; c.classList.add("drag"); c.setPointerCapture(e.pointerId);
      });
      deck.addEventListener("pointermove", function (e) {
        if (!drag) return;
        var dx = e.clientX - drag.x, dy = e.clientY - drag.y;
        drag.dx = dx; drag.c.style.setProperty("--tx", dx + "px"); drag.c.style.setProperty("--ty", dy * .4 + "px"); drag.c.style.setProperty("--rot", dx / 14 + "deg");
      });
      var end = function () {
        if (!drag) return; drag.c.classList.remove("drag");
        if (Math.abs(drag.dx || 0) > 110) next(drag.dx > 0 ? 1 : -1); else layout();
        drag = null;
      };
      deck.addEventListener("pointerup", end); deck.addEventListener("pointercancel", end);

      // lời khen khách hàng
      var qs2 = $$(".quote"), dots = $("#qDots"), qi = 0, timer;
      dots.innerHTML = qs2.map(function (_, i) { return '<button type="button" aria-label="Lời khen ' + (i + 1) + '"></button>'; }).join("");
      var go = function (i) {
        qi = i; qs2.forEach(function (q, k) { q.classList.toggle("on", k === i); });
        $$("button", dots).forEach(function (b, k) { b.classList.toggle("on", k === i); });
        clearTimeout(timer); timer = setTimeout(function () { go((qi + 1) % qs2.length); }, 6000);
      };
      dots.addEventListener("click", function (e) { var b = e.target.closest("button"); if (b) go($$("button", dots).indexOf(b)); });
      go(0);
    },

    category: function () {
      var key = $("#page").getAttribute("data-cat"), all = D.sanPham.filter(function (p) { return p.loai === key; });
      var st = { tone: [], price: "", dip: "", sort: "pho-bien" };
      var tones = D.tongMau.filter(function (t) { return all.some(function (p) { return p.tong === t.ma; }); });
      var chips = $("#toneChips");
      chips.innerHTML = '<button class="chip on" type="button" data-t="">Tất cả màu</button>' + tones.map(function (t) { return '<button class="chip" type="button" data-t="' + t.ma + '"><i style="background:' + toneCss(t) + '"></i>' + t.ten + "</button>"; }).join("");
      var dipSel = $("#dipSel");
      D.dip.filter(function (d) { return all.some(function (p) { return p.dip.indexOf(d.ma) > -1; }); }).forEach(function (d) { dipSel.insertAdjacentHTML("beforeend", '<option value="' + d.ma + '">' + d.ten + "</option>"); });
      var SORT = { "pho-bien": function (a, b) { return b.daBan - a.daBan; }, "gia-tang": function (a, b) { return a.gia - b.gia; }, "gia-giam": function (a, b) { return b.gia - a.gia; }, "ten": function (a, b) { return a.ten.localeCompare(b.ten, "vi"); } };
      var draw = function () {
        var pr = st.price ? st.price.split("-").map(Number) : null;
        var list = all.filter(function (p) {
          return (!st.tone.length || st.tone.indexOf(p.tong) > -1) && (!pr || (p.gia >= pr[0] && p.gia <= pr[1])) && (!st.dip || p.dip.indexOf(st.dip) > -1);
        }).sort(SORT[st.sort]);
        fill($("#catGrid"), list);
        $("#catCount").textContent = list.length + " / " + all.length + " mẫu";
      };
      chips.addEventListener("click", function (e) {
        var b = e.target.closest("button"); if (!b) return;
        var t = b.getAttribute("data-t");
        if (!t) st.tone = []; else st.tone = st.tone.indexOf(t) > -1 ? st.tone.filter(function (x) { return x !== t; }) : st.tone.concat(t);
        $$("button", chips).forEach(function (x) { var v = x.getAttribute("data-t"); x.classList.toggle("on", v ? st.tone.indexOf(v) > -1 : !st.tone.length); });
        draw();
      });
      $("#priceSel").onchange = function () { st.price = this.value; draw(); };
      dipSel.onchange = function () { st.dip = this.value; draw(); };
      $("#sortSel").onchange = function () { st.sort = this.value; draw(); };
      $("#catGrid").addEventListener("click", function (e) {
        if (!e.target.closest("[data-reset]")) return;
        st.tone = []; st.price = st.dip = ""; $("#priceSel").value = ""; dipSel.value = "";
        $$("button", chips).forEach(function (x, i) { x.classList.toggle("on", i === 0); }); draw();
      });
      draw();
    },

    product: function () {
      var p = byMa(qs("ma")) || D.sanPham[0], cat = catOf(p.loai), t = toneOf(p.tong), d = pct(p);
      document.title = p.ten + " – Hiên Hoa";
      $("#crumb").innerHTML = '<a href="index.html">Trang chủ</a><span><a href="' + cat.trang + '">' + cat.ten + "</a></span><span>" + esc(p.ten) + "</span>";
      // thư viện ảnh + phóng to theo chuột
      var main = $("#mainImg"), box = $("#galMain");
      main.src = IMG + p.anh[0]; main.alt = p.ten;
      $("#thumbs").innerHTML = p.anh.map(function (a, i) { return '<button type="button" class="' + (i ? "" : "on") + '" data-src="' + a + '" aria-label="Ảnh ' + (i + 1) + '"><img src="' + IMG + a + '" alt=""></button>'; }).join("");
      $("#thumbs").addEventListener("click", function (e) {
        var b = e.target.closest("button"); if (!b) return;
        $$("#thumbs button").forEach(function (x) { x.classList.toggle("on", x === b); });
        main.classList.add("fade"); setTimeout(function () { main.src = IMG + b.getAttribute("data-src"); main.classList.remove("fade"); }, 250);
      });
      box.addEventListener("click", function () { box.classList.toggle("zoom"); });
      box.addEventListener("mousemove", function (e) { var r = box.getBoundingClientRect(); main.style.transformOrigin = ((e.clientX - r.left) / r.width * 100) + "% " + ((e.clientY - r.top) / r.height * 100) + "%"; });
      box.addEventListener("mouseleave", function () { box.classList.remove("zoom"); });

      var sizes = sizesOf(p), extras = extrasOf(p);
      var h = new Date().getHours(), eta = h < 18 ? "Đặt trước 18:00 – giao ngay trong hôm nay" : "Đặt bây giờ – giao từ 8:00 sáng mai";
      if (p.loai === "hoa-cuoi") eta = "Hoa cưới cần đặt trước tối thiểu 3 ngày";
      $("#info").innerHTML = '<p class="info__cat">' + cat.ten + " · " + t.ten + "</p><h1>" + esc(p.ten) + "</h1>" +
        '<div class="info__rate"><b>★★★★★</b>' + p.danhGia + " · đã bán " + p.daBan + "</div>" +
        '<p class="info__price" id="price"></p><p class="info__lead">' + esc(p.moTa[0]) + "</p>" +
        '<div class="info__flowers">' + p.hoa.map(function (f) { return "<span>" + esc(f) + "</span>"; }).join("") + "</div>" +
        '<div class="opt"><p class="opt__t">Kích cỡ <span>' + esc(p.kichThuoc) + '</span></p><div class="opt__vals">' +
        sizes.map(function (s, i) { return '<label><input type="radio" name="size" value="' + s.k + '"' + (i ? "" : " checked") + "><span>" + s.t + "<small>" + s.note + "</small></span></label>"; }).join("") + "</div></div>" +
        '<div class="opt"><p class="opt__t">Tặng kèm <span>chọn nhiều</span></p><div class="opt__vals">' +
        extras.map(function (x, i) { return '<label><input type="checkbox" name="extra" value="' + x.k + '"' + (i === 0 && x.g === 0 ? " checked" : "") + "><span>" + x.t + "<small>" + (x.g ? "+" + money(x.g) : "Miễn phí") + "</small></span></label>"; }).join("") + "</div></div>" +
        '<div class="buy"><div class="qty"><button type="button" data-step="-1" aria-label="Bớt">−</button><input id="qty" type="number" min="1" max="20" value="1" aria-label="Số lượng"><button type="button" data-step="1" aria-label="Thêm">+</button></div>' +
        '<button class="btn btn--ink" type="button" id="addBtn" data-magnet>' + PLUS + ' Thêm vào giỏ</button><button class="btn btn--wine" type="button" id="buyBtn">Đặt ngay ' + ARROW + "</button></div>" +
        '<p class="eta"><i></i>' + eta + "</p>" +
        '<div class="acc"><details open><summary>Mô tả</summary><div class="acc__body">' + p.moTa.map(function (x) { return "<p>" + esc(x) + "</p>"; }).join("") + "</div></details>" +
        '<details><summary>Thành phần &amp; kích thước</summary><div class="acc__body"><ul>' + p.hoa.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "<li>" + esc(p.kichThuoc) + "</li></ul></div></details>" +
        '<details><summary>Cách chăm hoa</summary><div class="acc__body">' + p.chamSoc.map(function (x) { return "<p>" + esc(x) + "</p>"; }).join("") + "</div></details>" +
        '<details><summary>Giao hàng &amp; đổi trả</summary><div class="acc__body"><p>Giao nội thành Hà Nội trong 2 – 3 giờ, miễn phí đơn từ 800.000đ. Gửi ảnh hoa thực tế trước khi giao.</p><p>Hoa không đúng mẫu hoặc héo khi nhận, Hiên Hoa đổi bó mới trong vòng 8 giờ.</p></div></details></div>';

      var form = $("#info"), qty = $("#qty");
      var opts = function () { return { size: $("[name=size]:checked", form).value, extras: $$("[name=extra]:checked", form).map(function (c) { return c.value; }) }; };
      var price = function () {
        var o = opts(), u = unitPrice(p, o.size, o.extras);
        $("#price").innerHTML = money(u) + (p.giaCu && o.size === sizes[0].k ? "<s>" + money(p.giaCu) + "</s><em>−" + d + "%</em>" : "");
      };
      form.addEventListener("change", price); price();
      $$("[data-step]", form).forEach(function (b) { b.onclick = function () { qty.value = Math.min(20, Math.max(1, (+qty.value || 1) + +b.getAttribute("data-step"))); }; });
      var add = function () { var o = opts(); Cart.add(p.ma, o.size, o.extras, Math.max(1, Math.min(20, +qty.value || 1))); };
      $("#addBtn").onclick = function () { add(); UI.fly(main); setTimeout(function () { UI.openDrawer(); }, 650); };
      $("#buyBtn").onclick = function () { add(); location.href = "thanh-toan.html"; };

      // cùng bộ sưu tập + vừa xem
      var rel = D.sanPham.filter(function (x) { return x.loai === p.loai && x.ma !== p.ma; }).slice(0, 8);
      $("#related").innerHTML = rel.map(card).join("");
      window.HHRail && window.HHRail($("#related"));
      var seen = store.get("hh_xem", []).filter(function (m) { return m !== p.ma && byMa(m); });
      store.set("hh_xem", [p.ma].concat(seen).slice(0, 10));
      if (seen.length) { $("#seenSec").hidden = false; $("#seen").innerHTML = seen.slice(0, 8).map(function (m) { return card(byMa(m)); }).join(""); window.HHRail && window.HHRail($("#seen")); }
    },

    search: function () {
      var q = (qs("q") || "").trim(), dip = qs("dip") || "", tone = qs("tong") || "";
      var inp = $("#sq"); inp.value = q;
      $("#sDips").innerHTML = '<a class="chip' + (dip ? "" : " on") + '" href="tim-kiem.html' + (q ? "?q=" + encodeURIComponent(q) : "") + '">Mọi dịp</a>' +
        D.dip.map(function (d) { return '<a class="chip' + (d.ma === dip ? " on" : "") + '" href="tim-kiem.html?dip=' + d.ma + (q ? "&q=" + encodeURIComponent(q) : "") + '">' + d.ten + "</a>"; }).join("");
      var words = fold(q).split(/\s+/).filter(Boolean);
      var list = D.sanPham.filter(function (p) {
        var hay = fold([p.ten, p.hoa.join(" "), catOf(p.loai).ten, toneOf(p.tong).ten, p.dip.map(function (x) { return dipOf(x).ten; }).join(" ")].join(" "));
        return words.every(function (w) { return hay.indexOf(w) > -1; }) && (!dip || p.dip.indexOf(dip) > -1) && (!tone || p.tong === tone);
      });
      var label = [q && "“" + q + "”", dip && dipOf(dip) && "hoa " + dipOf(dip).ten.toLowerCase()].filter(Boolean).join(" · ");
      $("#sTitle").innerHTML = label ? "Kết quả cho <em>" + esc(label) + "</em>" : "Tất cả <em>mẫu hoa</em>";
      $("#sCount").textContent = list.length + " mẫu hoa";
      var sortSel = $("#sSort");
      var draw = function () {
        var s = sortSel.value;
        fill($("#sGrid"), list.slice().sort(s === "gia-tang" ? function (a, b) { return a.gia - b.gia; } : s === "gia-giam" ? function (a, b) { return b.gia - a.gia; } : function (a, b) { return b.daBan - a.daBan; }));
      };
      sortSel.onchange = draw; draw();
    },

    cart: function () {
      var view = $("#cartView"), lines = Cart.lines();
      if (!lines.length) { view.innerHTML = UI.emptyHTML(); return; }
      var sub = Cart.sub(), code = store.get("hh_ma", ""), res = code ? couponCheck(code, sub) : null;
      var off = res && res.ok ? res.off : 0;
      view.innerHTML = '<div class="cartp"><div>' + lines.map(function (l) { return UI.lineHTML(l, true); }).join("") +
        '<p style="margin-top:20px"><a class="link-u" href="bo-hoa.html">← Chọn thêm hoa</a></p></div>' +
        '<aside class="panel"><h3>Tóm tắt đơn</h3>' + UI.freeBar(sub) +
        '<div class="sum"><span>Tạm tính (' + Cart.count() + ' món)</span><span>' + money(sub) + "</span></div>" +
        (off ? '<div class="sum"><span>Giảm giá (' + code + ')</span><span>−' + money(off) + "</span></div>" : "") +
        '<div class="sum"><span>Phí giao hoa</span><span class="muted">Tính ở bước sau</span></div>' +
        '<form class="coupon" id="cpForm"><input id="cp" placeholder="Mã giảm giá" value="' + esc(code) + '" aria-label="Mã giảm giá"><button type="submit">Áp dụng</button></form>' +
        '<p class="coupon-msg ' + (res ? (res.ok ? "ok" : "bad") : "") + '">' + (res ? res.msg : "") + "</p>" +
        '<p class="codes">Mã đang có: <button type="button" data-code="HIENHOA10">HIENHOA10</button> · <button type="button" data-code="YEUHOA50">YEUHOA50</button> · <button type="button" data-code="FREESHIP">FREESHIP</button></p>' +
        '<div class="sum sum--total"><span>Tổng tạm</span><span>' + money(sub - off) + "</span></div>" +
        '<a class="btn btn--wine btn--block" href="thanh-toan.html" style="margin-top:18px">Tiến hành đặt hoa ' + ARROW + "</a></aside></div>";
      var apply = function (c) { store.set("hh_ma", c.trim().toUpperCase()); Pages.cart(); };
      $("#cpForm").onsubmit = function (e) { e.preventDefault(); apply($("#cp").value); };
      $$("[data-code]", view).forEach(function (b) { b.onclick = function () { apply(b.getAttribute("data-code")); }; });
    },

    checkout: function () {
      var view = $("#coView");
      if (!Cart.lines().length) { view.innerHTML = UI.emptyHTML(); return; }
      var f = $("#coForm");
      // ngày giao: từ hôm nay, khung giờ đã qua thì khóa lại
      var pad = function (n) { return n < 10 ? "0" + n : n; }, now = new Date();
      var today = now.getFullYear() + "-" + pad(now.getMonth() + 1) + "-" + pad(now.getDate());
      f.date.min = today; f.date.value = now.getHours() >= 18 ? (function () { var t = new Date(now.getTime() + 864e5); return t.getFullYear() + "-" + pad(t.getMonth() + 1) + "-" + pad(t.getDate()); })() : today;
      var slotState = function () {
        var isToday = f.date.value === today;
        $$("[name=slot]", f).forEach(function (r) { r.disabled = isToday && +r.value.slice(0, 2) <= now.getHours() + 1; if (r.disabled && r.checked) r.checked = false; });
        if (!$("[name=slot]:checked", f)) { var first = $$("[name=slot]", f).filter(function (r) { return !r.disabled; })[0]; if (first) first.checked = true; }
        f.express.disabled = !isToday; if (!isToday) f.express.checked = false;
      };
      // xem trước thiệp
      var card = function () {
        $("#cardText").textContent = f.msg.value.trim() || "Lời nhắn của bạn sẽ hiện ở đây…";
        $("#cardFrom").textContent = f.anon.checked ? "— Một người thương" : "— " + (f.sname.value.trim() || "Người gửi");
        $("#msgLeft").textContent = (200 - f.msg.value.length) + " ký tự";
      };
      var same = function () {
        var on = f.self.checked;
        ["name", "phone"].forEach(function (k) { f["r" + k].readOnly = on; if (on) f["r" + k].value = f["s" + k].value; });
      };
      var code = store.get("hh_ma", "");
      if (code) f.code.value = code;
      if (localStorage.getItem("hh_note")) f.note.value = localStorage.getItem("hh_note");
      var calc = function () {
        var sub = Cart.sub(), res = f.code.value.trim() ? couponCheck(f.code.value.trim().toUpperCase(), sub) : null;
        var off = res && res.ok ? res.off : 0, opt = f.district.selectedOptions[0], zone = opt ? opt.getAttribute("data-zone") : "";
        var ship = !zone ? null : zone === "in" ? (sub >= FREE ? 0 : 30000) : 60000;
        if (ship !== null && res && res.ok && res.c.ship) ship = 0;
        var exp = f.express.checked ? 50000 : 0;
        return { sub: sub, off: off, ship: ship, exp: exp, res: res, total: sub - off + (ship || 0) + exp };
      };
      var draw = function () {
        var c = calc();
        $("#coSum").innerHTML = '<h3>Đơn hoa của bạn</h3>' + Cart.lines().map(function (l) {
          return '<div class="co-item"><img src="' + IMG + l.p.anh[0] + '" alt=""><div><b>' + esc(l.p.ten) + " × " + l.qty + "</b><small>" + esc(l.note) + "</small></div><span>" + money(l.unit * l.qty) + "</span></div>";
        }).join("") +
          '<div class="coupon"><input name="code2" id="code2" placeholder="Mã giảm giá" value="' + esc(f.code.value) + '" aria-label="Mã giảm giá"><button type="button" id="cpBtn">Áp dụng</button></div>' +
          '<p class="coupon-msg ' + (c.res ? (c.res.ok ? "ok" : "bad") : "") + '">' + (c.res ? c.res.msg : "") + "</p>" +
          '<div class="sum"><span>Tạm tính</span><span>' + money(c.sub) + "</span></div>" +
          (c.off ? '<div class="sum"><span>Giảm giá</span><span>−' + money(c.off) + "</span></div>" : "") +
          '<div class="sum"><span>Phí giao hoa</span><span>' + (c.ship === null ? "Chọn quận" : c.ship ? money(c.ship) : "Miễn phí") + "</span></div>" +
          (c.exp ? '<div class="sum"><span>Giao hỏa tốc 2 giờ</span><span>' + money(c.exp) + "</span></div>" : "") +
          '<div class="sum sum--total"><span>Tổng cộng</span><span>' + money(c.total) + "</span></div>" +
          '<button class="btn btn--wine btn--block" type="submit" form="coForm" style="margin-top:18px">Hoàn tất đặt hoa ' + ARROW + "</button>" +
          '<p class="muted" style="font-size:12.5px;margin-top:12px;text-align:center">Hiên Hoa gửi ảnh hoa thực tế qua Zalo trước khi giao.</p>';
        $("#cpBtn").onclick = function () { f.code.value = $("#code2").value.trim().toUpperCase(); store.set("hh_ma", f.code.value); draw(); };
        $("#bank").hidden = f.pay.value !== "Chuyển khoản";
      };
      Pages.co = draw;
      f.addEventListener("input", function (e) { if (/msg|sname|anon/.test(e.target.name)) card(); if (/sname|sphone/.test(e.target.name) && f.self.checked) same(); if (e.target.name === "note") localStorage.setItem("hh_note", f.note.value); });
      f.addEventListener("change", function (e) { if (e.target.name === "date") slotState(); if (e.target.name === "self") same(); card(); draw(); });
      var rules = {
        sname: function (v) { return v.trim().length >= 2 || "Nhập họ tên người gửi"; },
        sphone: function (v) { return /^0[35789]\d{8}$/.test(v.replace(/[\s.]/g, "")) || "Số điện thoại gồm 10 số, bắt đầu bằng 03, 05, 07, 08, 09"; },
        email: function (v) { return !v || /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(v) || "Email chưa đúng định dạng"; },
        rname: function (v) { return v.trim().length >= 2 || "Nhập tên người nhận"; },
        rphone: function (v) { return /^0[35789]\d{8}$/.test(v.replace(/[\s.]/g, "")) || "Số điện thoại người nhận chưa đúng"; },
        address: function (v) { return v.trim().length >= 6 || "Nhập địa chỉ giao (số nhà, đường, phường)"; },
        district: function (v) { return !!v || "Chọn quận / huyện"; },
        date: function (v) { return (v && v >= today) || "Chọn ngày giao từ hôm nay"; }
      };
      var check = function (n) {
        var r = rules[n](f[n].value), box = f[n].closest(".f"), s = $("small.err", box);
        box.classList.toggle("bad", r !== true); s.textContent = r === true ? "" : r; return r === true;
      };
      Object.keys(rules).forEach(function (n) { f[n].addEventListener("blur", function () { check(n); }); });
      f.addEventListener("submit", function (e) {
        e.preventDefault();
        var ok = Object.keys(rules).map(check).every(Boolean);
        if (!$("[name=slot]:checked", f)) { ok = false; UI.toast("Hôm nay đã hết khung giờ giao, bạn chọn ngày khác nhé"); }
        if (!ok) { var bad = $(".f.bad", f); if (bad) bad.scrollIntoView({ behavior: "smooth", block: "center" }); return; }
        var c = calc(), lines = Cart.lines(), d = f.date.value.split("-");
        var order = { ma: "HH" + d[2] + d[1] + "-" + Math.floor(1000 + Math.random() * 9000), luc: Date.now(), tong: c.total,
          nguoiNhan: f.rname.value.trim(), sdt: f.rphone.value.trim(), diaChi: f.address.value.trim() + ", " + f.district.value + ", Hà Nội",
          ngay: d[2] + "/" + d[1] + "/" + d[0], gio: $("[name=slot]:checked", f).value + (f.express.checked ? " (hỏa tốc)" : ""), thiep: f.msg.value.trim(), thanhToan: f.pay.value,
          hang: lines.map(function (l) { return { ma: l.p.ma, ten: l.p.ten, sl: l.qty, gia: l.unit }; }) };
        var orders = store.get("hh_don", []); orders.unshift(order); store.set("hh_don", orders.slice(0, 20));
        store.set(Cart.KEY, []); store.set("hh_ma", ""); try { localStorage.removeItem("hh_note"); } catch (x) {}
        UI.count();
        $("#steps").innerHTML = '<span class="ok"><i>✓</i>Giỏ hàng</span><b></b><span class="ok"><i>✓</i>Thông tin</span><b></b><span class="on"><i>3</i>Hoàn tất</span>';
        view.innerHTML = '<div class="done"><div class="done__seal"><svg width="46" height="46" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M5 12.5l4.5 4.5L19 7"/></svg></div>' +
          "<h1>Cảm ơn bạn, <em>hoa đang được cắm</em></h1><p>Hiên Hoa sẽ gọi xác nhận trong 15 phút và gửi ảnh hoa thực tế qua Zalo trước khi giao.</p>" +
          "<table><tr><td>Mã đơn</td><td><b>" + order.ma + "</b></td></tr><tr><td>Người nhận</td><td>" + esc(order.nguoiNhan) + " – " + esc(order.sdt) + "</td></tr><tr><td>Giao đến</td><td>" + esc(order.diaChi) + "</td></tr>" +
          "<tr><td>Thời gian</td><td>" + order.ngay + ", " + esc(order.gio) + "</td></tr>" + (order.thiep ? "<tr><td>Lời nhắn thiệp</td><td>" + esc(order.thiep) + "</td></tr>" : "") +
          "<tr><td>Thanh toán</td><td>" + esc(order.thanhToan) + "</td></tr><tr><td>Tổng tiền</td><td><b>" + money(order.tong) + "</b></td></tr></table>" +
          '<a class="btn btn--ink" href="index.html">Về trang chủ</a> <a class="btn btn--line" href="bo-hoa.html">Xem thêm hoa</a></div>';
        $("#coTitle").hidden = true; window.scrollTo(0, 0); petals();
      });
      slotState(); card(); same(); draw();
    }
  };

  function petals() {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    var cols = ["#7a162c", "#e8b4a6", "#c96f7f", "#f3d9cf", "#a3122e"];
    for (var i = 0; i < 46; i++) {
      var s = document.createElement("i"); s.className = "petal";
      s.style.cssText = "left:" + Math.random() * 100 + "vw;background:" + cols[i % 5] + ";animation-duration:" + (3 + Math.random() * 3) + "s;animation-delay:" + Math.random() * 1.2 + "s;--dx:" + (Math.random() * 200 - 100) + "px;--r:" + (Math.random() * 720) + "deg";
      document.body.appendChild(s); setTimeout(s.remove.bind(s), 7000);
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    UI.init();
    var pg = $("#page").getAttribute("data-page");
    if (Pages[pg]) Pages[pg]();
  });
})();
