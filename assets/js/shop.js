/* ===== Gánh Hoa – shop.js =====
 * Giỏ hàng (localStorage), tìm kiếm gợi ý, banner trượt, popup thêm giỏ
 * và xử lý riêng từng trang theo main#page[data-page].
 */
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

  /* ---------- Tùy chọn theo loại hoa ---------- */
  function sizesOf(p) {
    if (p.loai === "khai-truong") return [{ k: "1t", t: "1 tầng (như ảnh)", x: 1 }, { k: "2t", t: "2 tầng", x: 1.6 }];
    if (p.loai === "hoa-cuoi") return [{ k: "vua", t: "Như ảnh", x: 1 }, { k: "lon", t: "Bó rủ dài", x: 1.4 }];
    return [{ k: "vua", t: "Như ảnh", x: 1 }, { k: "lon", t: "Size lớn (+35% hoa)", x: 1.35 }];
  }
  function extrasOf(p) {
    if (p.loai === "khai-truong") return [{ k: "bang", t: "Băng rôn in tên", g: 0 }, { k: "lap", t: "Lắp đặt trước 7h sáng", g: 100000 }];
    if (p.loai === "hoa-cuoi") return [{ k: "cai", t: "Hoa cài áo chú rể", g: 150000 }, { k: "tay", t: "Hoa cổ tay phù dâu", g: 250000 }, { k: "nem", t: "Bó hoa ném", g: 450000 }];
    return [{ k: "thiep", t: "Thiệp chúc mừng", g: 0 }, { k: "socola", t: "Socola Ferrero 8 viên", g: 120000 }, { k: "gau", t: "Gấu bông 30cm", g: 190000 }, { k: "banh", t: "Bánh kem mini", g: 250000 }];
  }
  function unitPrice(p, sizeK, extras) {
    var s = sizesOf(p).filter(function (x) { return x.k === sizeK; })[0] || sizesOf(p)[0];
    return Math.round(p.gia * s.x / 10000) * 10000 + extrasOf(p).filter(function (e) { return extras.indexOf(e.k) > -1; }).reduce(function (a, e) { return a + e.g; }, 0);
  }

  /* ---------- Giỏ hàng ---------- */
  var Cart = {
    KEY: "gh_gio",
    raw: function () { return store.get(this.KEY, []).filter(function (i) { return byMa(i.ma); }); },
    save: function (items) { store.set(this.KEY, items); UI.count(); },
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
        return { key: i.key, p: p, qty: i.qty, unit: unitPrice(p, i.size, i.extras), note: [s.t].concat(ex.map(function (e) { return e.t; })).join(", ") };
      });
    },
    sub: function () { return this.lines().reduce(function (a, l) { return a + l.unit * l.qty; }, 0); },
    count: function () { return this.raw().reduce(function (a, i) { return a + i.qty; }, 0); }
  };
  var FREE = 800000;
  var COUPONS = {
    GANHHOA10: { t: "Giảm 10% (tối đa 150.000đ)", min: 0, calc: function (s) { return Math.min(150000, Math.round(s * .1 / 1000) * 1000); } },
    YEUHOA50: { t: "Giảm 50.000đ cho đơn từ 800.000đ", min: 800000, calc: function () { return 50000; } },
    FREESHIP: { t: "Miễn phí giao hoa", min: 0, ship: true, calc: function () { return 0; } }
  };
  function couponCheck(code, sub) {
    var c = COUPONS[code];
    if (!c) return { ok: false, msg: "Mã giảm giá không tồn tại." };
    if (sub < c.min) return { ok: false, msg: "Mã " + code + " chỉ áp dụng cho đơn từ " + money(c.min) + "." };
    return { ok: true, c: c, off: c.calc(sub), msg: "Áp dụng thành công: " + c.t + "." };
  }

  /* ---------- Thẻ sản phẩm: con tem ---------- */
  function card(p) {
    var d = pct(p), url = "san-pham.html?ma=" + p.ma;
    return '<article class="pc"><div class="stamp">' + (d ? '<span class="pc__sale">-' + d + "%</span>" : "") +
      '<a class="stamp__pic" href="' + url + '"><img src="' + IMG + p.anh[0] + '" alt="' + esc(p.ten) + '" loading="lazy"></a>' +
      '<div class="stamp__face"><span class="stamp__code">' + p.maSP + '</span><span class="stamp__val">' + (p.giaCu ? "<s>" + money(p.giaCu) + "</s>" : "") + money(p.gia) + "</span></div></div>" +
      '<h3><a href="' + url + '">' + esc(p.ten) + '</a></h3><button class="pc__add" type="button" data-add="' + p.ma + '" aria-label="Thêm ' + esc(p.ten) + ' vào giỏ">+ Thêm vào giỏ</button></article>';
  }
  var fill = function (el, list, empty) { el.innerHTML = list.length ? list.map(card).join("") : '<p class="empty">' + (empty || "Không có mẫu hoa phù hợp.") + "</p>"; };
  var SLOTS = ["08:00 – 10:00", "10:00 – 12:00", "13:00 – 15:00", "15:00 – 17:00", "17:00 – 19:00", "19:00 – 21:00"];

  /* ---------- Giao diện chung ---------- */
  var UI = {
    count: function () { var n = Cart.count(); $$("[data-count]").forEach(function (el) { el.textContent = n; }); },
    toast: function (t) { var el = $("#toast"); el.textContent = t; el.classList.add("on"); clearTimeout(this.tt); this.tt = setTimeout(function () { el.classList.remove("on"); }, 2500); },
    close: function () { $("#mnav").classList.remove("open"); $$("[data-act=menu]").forEach(function (x) { x.setAttribute("aria-expanded", "false"); }); UI.hideAdded(); },
    hideAdded: function () { $("#added").classList.remove("on"); },
    popup: function (p, note, unit, qty) {
      var el = $("#added");
      el.innerHTML = '<div class="added__head">Đã thêm vào giỏ<button type="button" data-act="hide" aria-label="Đóng">×</button></div>' +
        '<div class="added__body"><img src="' + IMG + p.anh[0] + '" alt=""><div><b>' + esc(p.ten) + "</b><small>" + esc(note) + " · SL " + qty + '</small><small class="num">' + money(unit * qty) + "</small>" +
        '<small style="margin-top:6px">Giỏ hàng: ' + Cart.count() + " mẫu · " + money(Cart.sub()) + "</small></div></div>" +
        '<div class="added__foot"><a class="btn btn-line" href="gio-hang.html">Xem giỏ</a><a class="btn btn-red" href="thanh-toan.html">Đặt hoa</a></div>';
      el.classList.add("on");
      clearTimeout(UI.at); UI.at = setTimeout(UI.hideAdded, 6000);
    },
    quickAdd: function (ma) {
      var p = byMa(ma); if (!p) return;
      var size = sizesOf(p)[0].k, ex = extrasOf(p)[0].g === 0 ? [extrasOf(p)[0].k] : [];
      Cart.add(ma, size, ex, 1);
      var s = sizesOf(p)[0].t + (ex.length ? ", " + extrasOf(p)[0].t : "");
      this.popup(p, s, unitPrice(p, size, ex), 1);
    },
    init: function () {
      this.count();
      var q = $("#q"), box = $("#suggest");
      if (qs("q")) q.value = qs("q");
      q.addEventListener("input", function () {
        var w = fold(q.value.trim());
        if (w.length < 2) { box.style.display = "none"; return; }
        var list = D.sanPham.filter(function (p) { return fold(p.ten + " " + p.hoa.join(" ") + " " + catOf(p.loai).ten).indexOf(w) > -1; });
        box.innerHTML = list.length ? list.slice(0, 6).map(function (p) { return '<a href="san-pham.html?ma=' + p.ma + '"><img src="' + IMG + p.anh[0] + '" alt=""><span>' + esc(p.ten) + "</span><b>" + money(p.gia) + "</b></a>"; }).join("") +
          (list.length > 6 ? '<a href="tim-kiem.html?q=' + encodeURIComponent(q.value) + '"><span>Xem tất cả ' + list.length + " kết quả</span></a>" : "") : "<p>Không tìm thấy sản phẩm phù hợp.</p>";
        box.style.display = "block";
      });
      document.addEventListener("click", function (e) {
        var t = e.target;
        if (!t.closest(".search")) box.style.display = "none";
        var a = t.closest("[data-act]"), act = a && a.getAttribute("data-act");
        if (act === "menu") { $("#mnav").classList.add("open"); a.setAttribute("aria-expanded", "true"); }
        if (act === "close") UI.close();
        if (act === "hide") UI.hideAdded();
        if (act === "filter") $("#filters").classList.toggle("open");
        var add = t.closest("[data-add]"); if (add) UI.quickAdd(add.getAttribute("data-add"));
        var qb = t.closest("[data-q]");
        if (qb) { var k = qb.getAttribute("data-k"), it = Cart.raw().filter(function (i) { return i.key === k; })[0]; if (it) Cart.setQty(k, it.qty + +qb.getAttribute("data-q")); Pages.refresh(); }
        var rm = t.closest("[data-rm]");
        if (rm && confirm("Bạn muốn xóa sản phẩm này khỏi giỏ hàng?")) { Cart.remove(rm.getAttribute("data-rm")); Pages.refresh(); }
      });
      document.addEventListener("change", function (e) {
        var k = e.target.getAttribute && e.target.getAttribute("data-k");
        if (k && e.target.tagName === "INPUT") { Cart.setQty(k, parseInt(e.target.value, 10) || 1); Pages.refresh(); }
      });
      document.addEventListener("keydown", function (e) { if (e.key === "Escape") UI.close(); });
      var nf = $("#newsForm");
      nf.addEventListener("submit", function (e) {
        e.preventDefault();
        var v = nf.email.value.trim(), ok = /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(v);
        $("#newsMsg").textContent = ok ? "Đã ghi nhận. Mã GANHHOA10 sẽ gửi tới " + v + "." : "Email không hợp lệ, vui lòng kiểm tra lại.";
        if (ok) { var list = store.get("gh_tin", []); list.push(v); store.set("gh_tin", list); nf.reset(); }
      });
      var here = location.pathname.split("/").pop() || "index.html";
      $$(".nav a").forEach(function (a) { if (a.getAttribute("href") === here) { a.classList.add("on"); a.setAttribute("aria-current", "page"); } });
    }
  };

  /* ---------- Các trang ---------- */
  var pad = function (n) { return n < 10 ? "0" + n : "" + n; };
  var ymd = function (t) { return t.getFullYear() + "-" + pad(t.getMonth() + 1) + "-" + pad(t.getDate()); };
  var ICON = {
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    card: '<rect x="3" y="6" width="18" height="13" rx="1"/><path d="M3 7l9 6 9-6"/>',
    cam: '<path d="M4 8h3l2-2h6l2 2h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
    swap: '<path d="M4 7h13l-3-3M20 17H7l3 3"/>'
  };
  var svg = function (k) { return '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + ICON[k] + "</svg>"; };

  var Pages = {
    refresh: function () { var pg = $("#page").getAttribute("data-page"); if (pg === "cart") this.cart(); },

    home: function () {
      // khung giờ còn giao hôm nay (tính theo giờ thật)
      var now = new Date(), left = SLOTS.filter(function (v) { return +v.slice(0, 2) > now.getHours() + 1; }).length;
      $("#pms").innerHTML = SLOTS.map(function (v) {
        var past = left && +v.slice(0, 2) <= now.getHours() + 1;
        return '<div class="pm ' + (past ? "past" : "open") + '">' + v.slice(0, 5) + "<small>" + (past ? "ĐÃ QUA" : left ? "CÒN NHẬN" : "NGÀY MAI") + "</small></div>";
      }).join("");
      if (!left) { $("#todayH").textContent = "Đặt tối nay, giao sáng mai"; $("#todayBtn").textContent = "Chọn hoa giao sáng mai"; $("#pms").setAttribute("aria-label", "Các khung giờ giao ngày mai"); $("#todayNote").textContent = "Hôm nay đã hết khung giờ giao. Đơn đặt bây giờ được giao từ 8:00 sáng mai, bạn chọn khung giờ ở bước đặt hoa."; }
      var best = D.sanPham.slice().sort(function (a, b) { return b.daBan - a.daBan; });
      var tabs = $("#homeTabs");
      tabs.innerHTML = '<button class="chip on" type="button" role="tab" aria-selected="true" data-c="">Tất cả</button>' +
        D.danhMuc.filter(function (c) { return c.ma !== "hoa-cuoi"; }).map(function (c) { return '<button class="chip" type="button" role="tab" aria-selected="false" data-c="' + c.ma + '">' + c.ten + "</button>"; }).join("");
      var show = function (c) {
        fill($("#homeGrid"), (c ? best.filter(function (p) { return p.loai === c; }) : best.filter(function (p) { return p.loai !== "hoa-cuoi"; })).slice(0, 8));
        $$("button", tabs).forEach(function (b) { var on = b.getAttribute("data-c") === c; b.classList.toggle("on", on); b.setAttribute("aria-selected", on); });
        $("#homeMore").href = c ? catOf(c).trang : "tim-kiem.html";
      };
      tabs.onclick = function (e) { var b = e.target.closest("button"); if (b) show(b.getAttribute("data-c")); };
      show("");
      fill($("#weddingGrid"), best.filter(function (p) { return p.loai === "hoa-cuoi"; }).slice(0, 4));
    },

    category: function () {
      var key = $("#page").getAttribute("data-cat"), all = D.sanPham.filter(function (p) { return p.loai === key; });
      var per = 9, pageNo = 1;
      $("#toneBox").innerHTML = D.tongMau.filter(function (t) { return all.some(function (p) { return p.tong === t.ma; }); })
        .map(function (t) { return '<label><input type="checkbox" name="tone" value="' + t.ma + '"><i class="dot" style="background:' + toneCss(t) + '"></i>' + t.ten + "</label>"; }).join("");
      $("#dipBox").innerHTML = D.dip.filter(function (d) { return all.some(function (p) { return p.dip.indexOf(d.ma) > -1; }); })
        .map(function (d) { return '<label><input type="checkbox" name="dip" value="' + d.ma + '"> ' + d.ten + "</label>"; }).join("");
      var SORT = { "pho-bien": function (a, b) { return b.daBan - a.daBan; }, moi: function (a, b) { return b.id - a.id; }, "gia-tang": function (a, b) { return a.gia - b.gia; }, "gia-giam": function (a, b) { return b.gia - a.gia; } };
      var draw = function () {
        var pr = $("[name=price]:checked").value, r = pr ? pr.split("-").map(Number) : null;
        var tones = $$("[name=tone]:checked").map(function (c) { return c.value; }), dips = $$("[name=dip]:checked").map(function (c) { return c.value; });
        var list = all.filter(function (p) {
          return (!r || (p.gia >= r[0] && p.gia <= r[1])) && (!tones.length || tones.indexOf(p.tong) > -1) && (!dips.length || dips.some(function (d) { return p.dip.indexOf(d) > -1; }));
        }).sort(SORT[$("#sortSel").value]);
        var pages = Math.max(1, Math.ceil(list.length / per)); pageNo = Math.min(pageNo, pages);
        var from = (pageNo - 1) * per;
        fill($("#catGrid"), list.slice(from, from + per), 'Không có mẫu nào khớp bộ lọc. <button type="button" data-reset>Bỏ lọc</button>');
        $("#catCount").textContent = list.length ? list.length + " mẫu hoa" + (pages > 1 ? " · trang " + pageNo + "/" + pages : "") : "0 mẫu hoa";
        $("#pager").innerHTML = pages > 1 ? Array.apply(null, { length: pages }).map(function (_, k) { return '<button type="button" class="' + (k + 1 === pageNo ? "on" : "") + '" data-p="' + (k + 1) + '" aria-label="Trang ' + (k + 1) + '">' + (k + 1) + "</button>"; }).join("") : "";
      };
      $("#filters").addEventListener("change", function () { pageNo = 1; draw(); });
      $("#sortSel").onchange = function () { pageNo = 1; draw(); };
      $("#pager").onclick = function (e) { var b = e.target.closest("[data-p]"); if (!b) return; pageNo = +b.getAttribute("data-p"); draw(); $(".shop").scrollIntoView(); };
      $("#catGrid").addEventListener("click", function (e) {
        if (!e.target.closest("[data-reset]")) return;
        $$("#filters input[type=checkbox]").forEach(function (c) { c.checked = false; }); $("[name=price][value='']").checked = true; draw();
      });
      draw();
    },

    product: function () {
      var p = byMa(qs("ma")) || D.sanPham[0], cat = catOf(p.loai), d = pct(p);
      document.title = p.ten + " – Gánh Hoa";
      $("#crumb").innerHTML = '<a href="index.html">Trang chủ</a><a href="' + cat.trang + '">' + cat.ten + "</a>" + esc(p.ten);
      var main = $("#mainImg"), box = $("#galMain");
      main.src = IMG + p.anh[0]; main.alt = p.ten;
      $("#galCode").textContent = p.maSP;
      $("#thumbs").innerHTML = p.anh.map(function (a, i) { return '<button type="button" class="' + (i ? "" : "on") + '" data-src="' + a + '" aria-label="Ảnh ' + (i + 1) + '"><img src="' + IMG + a + '" alt=""></button>'; }).join("");
      $("#thumbs").onclick = function (e) { var b = e.target.closest("button"); if (!b) return; main.src = IMG + b.getAttribute("data-src"); $$("#thumbs button").forEach(function (x) { x.classList.toggle("on", x === b); }); };
      box.onclick = function () { box.classList.toggle("zoom"); };
      box.onmousemove = function (e) { var r = box.getBoundingClientRect(); main.style.transformOrigin = ((e.clientX - r.left) / r.width * 100) + "% " + ((e.clientY - r.top) / r.height * 100) + "%"; };
      box.onmouseleave = function () { box.classList.remove("zoom"); };

      var sizes = sizesOf(p), extras = extrasOf(p), h = new Date().getHours();
      var eta = p.loai === "hoa-cuoi" ? "Hoa cưới cần đặt trước tối thiểu 3 ngày." : h < 18 ? "Đặt trước 18:00 hôm nay: giao ngay trong ngày." : "Đặt bây giờ: giao từ 8:00 sáng mai.";
      $("#info").innerHTML = "<h1>" + esc(p.ten) + "</h1>" +
        '<p class="info__meta">' + cat.ten + " · mã " + p.maSP + " · còn hàng</p>" +
        '<div class="info__price"><b id="price"></b>' + (p.giaCu ? "<s>" + money(p.giaCu) + "</s>" : "") + "<small>Giá gồm VAT. Phí giao tính theo quận ở bước đặt hoa.</small></div>" +
        '<p class="info__lead">' + esc(p.moTa[0]) + "</p>" +
        '<fieldset class="opt"><legend>Kích cỡ<span>' + esc(p.kichThuoc) + '</span></legend><div class="tickets">' +
        sizes.map(function (s, i) { return '<label><input type="radio" name="size" value="' + s.k + '"' + (i ? "" : " checked") + "><span>" + s.t + "</span></label>"; }).join("") + "</div></fieldset>" +
        '<fieldset class="opt"><legend>Tặng kèm<span>chọn nhiều</span></legend><div class="tickets">' +
        extras.map(function (x, i) { return '<label><input type="checkbox" name="extra" value="' + x.k + '"' + (i === 0 && x.g === 0 ? " checked" : "") + "><span>" + x.t + "<small>" + (x.g ? "+" + money(x.g) : "miễn phí") + "</small></span></label>"; }).join("") + "</div></fieldset>" +
        '<div class="buy"><div class="qty"><button type="button" data-step="-1" aria-label="Bớt một">−</button><input id="qty" type="number" min="1" max="20" value="1" aria-label="Số lượng"><button type="button" data-step="1" aria-label="Thêm một">+</button></div>' +
        '<button class="btn btn-line" type="button" id="addBtn">Thêm vào giỏ</button><button class="btn btn-red" type="button" id="buyBtn">Đặt hoa ngay</button></div>' +
        '<ul class="facts"><li>' + svg("clock") + eta + "</li><li>" + svg("cam") + "Shop chụp ảnh bó hoa thật gửi bạn qua Zalo trước khi giao.</li><li>" + svg("card") + "Thiệp viết tay lời nhắn của bạn, miễn phí.</li><li>" + svg("swap") + "Hoa dập, héo hoặc khác mẫu: đổi bó mới trong 8 giờ.</li></ul>";
      var info = $("#info"), qty = $("#qty");
      var opts = function () { return { size: $("[name=size]:checked", info).value, extras: $$("[name=extra]:checked", info).map(function (c) { return c.value; }) }; };
      var price = function () { var o = opts(), u = money(unitPrice(p, o.size, o.extras)); $("#price").textContent = u; $("#galVal").textContent = u; };
      info.addEventListener("change", price); price();
      $$("[data-step]", info).forEach(function (b) { b.onclick = function () { qty.value = Math.min(20, Math.max(1, (+qty.value || 1) + +b.getAttribute("data-step"))); }; });
      var add = function () {
        var o = opts(), n = Math.max(1, Math.min(20, +qty.value || 1));
        Cart.add(p.ma, o.size, o.extras, n);
        var note = [sizes.filter(function (s) { return s.k === o.size; })[0].t].concat(extras.filter(function (x) { return o.extras.indexOf(x.k) > -1; }).map(function (x) { return x.t; })).join(", ");
        return { note: note, unit: unitPrice(p, o.size, o.extras), n: n };
      };
      $("#addBtn").onclick = function () { var r = add(); UI.popup(p, r.note, r.unit, r.n); };
      $("#buyBtn").onclick = function () { add(); location.href = "thanh-toan.html"; };

      var dips = p.dip.map(function (x) { return dipOf(x).ten.toLowerCase(); }).join(", ");
      $("#tab0").innerHTML = "<p>" + esc(p.moTa.join(" ")) + "</p><h4>Thành phần</h4><ul>" + p.hoa.map(function (f) { return "<li>" + esc(f.charAt(0).toUpperCase() + f.slice(1)) + "</li>"; }).join("") +
        "<li>Lá và hoa phụ theo mùa</li></ul><p><b>Kích thước:</b> " + esc(p.kichThuoc) + ". <b>Hợp để tặng:</b> " + esc(dips) + ".</p>" +
        "<h4>Lưu ý</h4><p>Hoa cắm thủ công nên bó thật có thể khác ảnh một chút; hoa chính, tông màu và kiểu dáng giữ đúng như ảnh. Hoa phụ, lá phụ thay theo mùa.</p>";
      $("#tab1").innerHTML = "<ul>" + p.chamSoc.map(function (x) { return "<li>" + esc(x) + "</li>"; }).join("") + "<li>Để hoa xa trái cây chín và nơi nóng.</li></ul>";
      $(".tabsx__head").onclick = function (e) {
        var b = e.target.closest("button"); if (!b) return;
        $$(".tabsx__head button").forEach(function (x) { x.classList.toggle("on", x === b); x.setAttribute("aria-selected", x === b); });
        [0, 1, 2].forEach(function (k) { $("#tab" + k).hidden = String(k) !== b.getAttribute("data-tab"); });
      };
      fill($("#related"), D.sanPham.filter(function (x) { return x.loai === p.loai && x.ma !== p.ma; }).slice(0, 4));
      var seen = store.get("gh_xem", []).filter(function (m) { return m !== p.ma && byMa(m); });
      store.set("gh_xem", [p.ma].concat(seen).slice(0, 10));
      if (seen.length) { $("#seenSec").hidden = false; fill($("#seen"), seen.slice(0, 4).map(byMa)); }
    },

    search: function () {
      var q = (qs("q") || "").trim(), dip = qs("dip") || "";
      $("#sq").value = q;
      $("#sDips").innerHTML = '<a class="chip' + (dip ? "" : " on") + '" href="tim-kiem.html' + (q ? "?q=" + encodeURIComponent(q) : "") + '">Mọi dịp</a>' +
        D.dip.map(function (d) { return '<a class="chip' + (d.ma === dip ? " on" : "") + '" href="tim-kiem.html?dip=' + d.ma + (q ? "&q=" + encodeURIComponent(q) : "") + '">' + d.ten + "</a>"; }).join("");
      var words = fold(q).split(/\s+/).filter(Boolean);
      var list = D.sanPham.filter(function (p) {
        var hay = fold([p.ten, p.maSP, p.hoa.join(" "), catOf(p.loai).ten, toneOf(p.tong).ten, p.dip.map(function (x) { return dipOf(x).ten; }).join(" ")].join(" "));
        return words.every(function (w) { return hay.indexOf(w) > -1; }) && (!dip || p.dip.indexOf(dip) > -1);
      });
      $("#sTitle").textContent = q ? "Tìm: “" + q + "”" : dip ? "Hoa " + dipOf(dip).ten.toLowerCase() : "Tất cả mẫu hoa";
      $("#sCount").textContent = list.length + " mẫu hoa";
      var draw = function () {
        var s = $("#sSort").value;
        fill($("#sGrid"), list.slice().sort(s === "gia-tang" ? function (a, b) { return a.gia - b.gia; } : s === "gia-giam" ? function (a, b) { return b.gia - a.gia; } : function (a, b) { return b.daBan - a.daBan; }),
          'Không tìm thấy. Thử: <a href="tim-kiem.html?q=hồng">hồng</a>, <a href="tim-kiem.html?q=lan">lan</a>, <a href="tim-kiem.html?q=hộp">hộp</a>, hoặc mã như HH0005.');
      };
      $("#sSort").onchange = draw; draw();
    },

    cart: function () {
      var view = $("#cartView"), lines = Cart.lines();
      if (!lines.length) { view.innerHTML = '<div class="cart-empty"><p>Giỏ hàng đang trống.</p><a class="btn btn-red" href="bo-hoa.html">Chọn hoa</a></div>'; return; }
      var sub = Cart.sub(), code = store.get("gh_ma", ""), res = code ? couponCheck(code, sub) : null, off = res && res.ok ? res.off : 0;
      view.innerHTML = '<div class="cart"><div>' + lines.map(function (l) {
        return '<div class="line"><a class="stamp" href="san-pham.html?ma=' + l.p.ma + '"><img src="' + IMG + l.p.anh[0] + '" alt="' + esc(l.p.ten) + '" style="aspect-ratio:4/5;object-fit:cover;width:100%"></a>' +
          '<div><b><a href="san-pham.html?ma=' + l.p.ma + '">' + esc(l.p.ten) + "</a></b><small>" + esc(l.note) + '</small><small class="num">Đơn giá ' + money(l.unit) + "</small>" +
          '<div class="qty"><button type="button" data-q="-1" data-k="' + esc(l.key) + '" aria-label="Bớt một">−</button><input type="number" min="1" max="20" value="' + l.qty + '" data-k="' + esc(l.key) + '" aria-label="Số lượng"><button type="button" data-q="1" data-k="' + esc(l.key) + '" aria-label="Thêm một">+</button></div><br>' +
          '<button class="rm" type="button" data-rm="' + esc(l.key) + '">Bỏ khỏi giỏ</button></div><span class="money">' + money(l.unit * l.qty) + "</span></div>";
      }).join("") + '<p style="margin-top:20px"><a class="link" href="bo-hoa.html">Chọn thêm hoa</a></p></div>' +
        '<aside class="card"><h2>Tạm tính</h2>' +
        (sub < FREE ? '<p class="free">Thêm ' + money(FREE - sub) + " để được giao miễn phí nội thành.</p>" : '<p class="free">Đơn được giao miễn phí nội thành.</p>') +
        '<div class="row"><span>' + Cart.count() + ' mẫu hoa</span><span class="num">' + money(sub) + "</span></div>" +
        (off ? '<div class="row"><span>Mã ' + code + '</span><span class="num">-' + money(off) + "</span></div>" : "") +
        '<form class="coupon" id="cpForm"><input id="cp" placeholder="Mã giảm giá" value="' + esc(code) + '" aria-label="Mã giảm giá"><button type="submit">Áp dụng</button></form>' +
        '<p class="cmsg ' + (res ? (res.ok ? "ok" : "bad") : "") + '" role="status">' + (res ? res.msg : "") + "</p>" +
        '<p class="hint">Mã đang có: <button type="button" data-code="GANHHOA10">GANHHOA10</button>, <button type="button" data-code="YEUHOA50">YEUHOA50</button>, <button type="button" data-code="FREESHIP">FREESHIP</button></p>' +
        '<div class="row row--total"><span>Cộng</span><span>' + money(sub - off) + '</span></div><p class="hint">Phí giao tính theo quận ở bước sau.</p>' +
        '<a class="btn btn-red btn-block" href="thanh-toan.html" style="margin-top:14px">Viết bưu thiếp và đặt hoa</a></aside></div>';
      var apply = function (c) { store.set("gh_ma", c.trim().toUpperCase()); Pages.cart(); };
      $("#cpForm").onsubmit = function (e) { e.preventDefault(); apply($("#cp").value); };
      $$("[data-code]", view).forEach(function (b) { b.onclick = function () { apply(b.getAttribute("data-code")); }; });
    },

    checkout: function () {
      var view = $("#coView"), lines0 = Cart.lines();
      if (!lines0.length) { view.innerHTML = '<div class="cart-empty"><p>Giỏ hàng trống, chưa có hoa để gửi.</p><a class="btn btn-red" href="bo-hoa.html">Chọn hoa</a></div>'; return; }
      var f = $("#coForm"), now = new Date(), today = ymd(now);
      $("#stampImg").src = IMG + lines0[0].p.anh[0]; $("#stampImg").alt = lines0[0].p.ten;
      f.date.min = today; f.date.value = now.getHours() >= 18 ? ymd(new Date(now.getTime() + 864e5)) : today;
      var restamp = function () { var b = $("#stampBox"); b.classList.remove("stamped"); b.offsetWidth; if ($("[name=slot]:checked", f)) b.classList.add("stamped"); };
      var slotState = function () {
        var isToday = f.date.value === today;
        $$("[name=slot]", f).forEach(function (r) { r.disabled = isToday && +r.value.slice(0, 2) <= now.getHours() + 1; if (r.disabled) r.checked = false; });
        if (!$("[name=slot]:checked", f)) { var first = $$("[name=slot]", f).filter(function (r) { return !r.disabled; })[0]; if (first) first.checked = true; }
        f.express.disabled = !isToday; if (!isToday) f.express.checked = false;
        restamp();
      };
      var msgLeft = function () { $("#msgLeft").textContent = "Còn " + (200 - f.msg.value.length) + " ký tự. Shop chép tay lời nhắn này lên thiệp" + (f.anon.checked ? ", không ghi tên người gửi." : ", ký tên người đặt."); };
      var same = function () { var on = f.self.checked; ["name", "phone"].forEach(function (k) { f["r" + k].readOnly = on; if (on) f["r" + k].value = f["s" + k].value; }); };
      f.code.value = store.get("gh_ma", "");
      var calc = function () {
        var sub = Cart.sub(), res = f.code.value ? couponCheck(f.code.value, sub) : null, off = res && res.ok ? res.off : 0;
        var opt = f.district.selectedOptions[0], zone = opt ? opt.getAttribute("data-zone") : "";
        var ship = !zone ? null : zone === "in" ? (sub >= FREE ? 0 : 30000) : 60000;
        if (ship !== null && res && res.ok && res.c.ship) ship = 0;
        var exp = f.express.checked ? 50000 : 0;
        return { sub: sub, off: off, ship: ship, exp: exp, res: res, total: sub - off + (ship || 0) + exp };
      };
      var draw = function () {
        var c = calc();
        $("#coSum").innerHTML = "<h2>Đơn hoa</h2>" + Cart.lines().map(function (l) {
          return '<div class="co-item"><img src="' + IMG + l.p.anh[0] + '" alt=""><div>' + esc(l.p.ten) + " × " + l.qty + "<small>" + esc(l.note) + "</small></div><b>" + money(l.unit * l.qty) + "</b></div>";
        }).join("") +
          '<div class="coupon"><input id="code2" placeholder="Mã giảm giá" value="' + esc(f.code.value) + '" aria-label="Mã giảm giá"><button type="button" id="cpBtn">Áp dụng</button></div>' +
          '<p class="cmsg ' + (c.res ? (c.res.ok ? "ok" : "bad") : "") + '" role="status">' + (c.res ? c.res.msg : "") + "</p>" +
          '<div class="row"><span>Tiền hoa</span><span class="num">' + money(c.sub) + "</span></div>" +
          (c.off ? '<div class="row"><span>Giảm giá</span><span class="num">-' + money(c.off) + "</span></div>" : "") +
          '<div class="row"><span>Phí giao</span><span class="num">' + (c.ship === null ? "chọn quận" : c.ship ? money(c.ship) : "miễn phí") + "</span></div>" +
          (c.exp ? '<div class="row"><span>Giao hỏa tốc</span><span class="num">' + money(c.exp) + "</span></div>" : "") +
          '<div class="row row--total"><span>Tổng</span><span>' + money(c.total) + "</span></div>" +
          '<button class="btn btn-red btn-block" type="submit" form="coForm" style="margin-top:14px">Gửi đơn hoa</button>' +
          '<p class="hint" style="margin-top:10px"><a class="link" href="gio-hang.html">Sửa giỏ hàng</a></p>';
        $("#cpBtn").onclick = function () { f.code.value = $("#code2").value.trim().toUpperCase(); store.set("gh_ma", f.code.value); draw(); };
        $("#bank").hidden = f.pay.value !== "Chuyển khoản";
      };
      f.addEventListener("input", function (e) { if (e.target.name === "msg") msgLeft(); if (/sname|sphone/.test(e.target.name) && f.self.checked) same(); });
      f.addEventListener("change", function (e) {
        if (e.target.name === "date") slotState();
        if (e.target.name === "slot") restamp();
        if (e.target.name === "self") same();
        msgLeft(); draw();
      });
      var rules = {
        rname: function (v) { return v.trim().length >= 2 || "Nhập tên người nhận"; },
        rphone: function (v) { return /^0[35789]\d{8}$/.test(v.replace(/[\s.]/g, "")) || "Số điện thoại gồm 10 số, bắt đầu bằng 03, 05, 07, 08 hoặc 09"; },
        address: function (v) { return v.trim().length >= 6 || "Nhập số nhà, ngõ, đường, phường"; },
        district: function (v) { return !!v || "Chọn quận / huyện để tính phí giao"; },
        sname: function (v) { return v.trim().length >= 2 || "Nhập họ tên người đặt"; },
        sphone: function (v) { return /^0[35789]\d{8}$/.test(v.replace(/[\s.]/g, "")) || "Số điện thoại gồm 10 số, bắt đầu bằng 03, 05, 07, 08 hoặc 09"; },
        email: function (v) { return !v || /^[^@\s]+@[^@\s]+\.[a-z]{2,}$/i.test(v) || "Email thiếu @ hoặc tên miền"; },
        date: function (v) { return (v && v >= today) || "Chọn ngày giao từ hôm nay"; }
      };
      var check = function (n) { var r = rules[n](f[n].value), box = f[n].closest(".f"); box.classList.toggle("bad", r !== true); f[n].setAttribute("aria-invalid", r !== true); $("small.err", box).textContent = r === true ? "" : r; return r === true; };
      Object.keys(rules).forEach(function (n) { f[n].addEventListener("blur", function () { check(n); }); });
      f.addEventListener("submit", function (e) {
        e.preventDefault();
        var ok = Object.keys(rules).map(check).every(Boolean);
        if (!$("[name=slot]:checked", f)) { ok = false; UI.toast("Hôm nay đã hết khung giờ giao, chọn ngày khác"); }
        if (!ok) { var bad = $(".f.bad", f); if (bad) { bad.scrollIntoView({ block: "center" }); $("input,select", bad).focus(); } return; }
        var c = calc(), lines = Cart.lines(), d = f.date.value.split("-");
        var order = { ma: "GH" + d[2] + d[1] + Math.floor(1000 + Math.random() * 9000), luc: Date.now(), tong: c.total, nguoiNhan: f.rname.value.trim(), sdt: f.rphone.value.trim(),
          diaChi: f.address.value.trim() + ", " + f.district.value + ", Hà Nội", ngay: d[2] + "/" + d[1] + "/" + d[0], gio: $("[name=slot]:checked", f).value + (f.express.checked ? " (hỏa tốc)" : ""),
          thiep: f.msg.value.trim(), thanhToan: f.pay.value, hang: lines.map(function (l) { return { ma: l.p.ma, ten: l.p.ten, sl: l.qty, gia: l.unit }; }) };
        var orders = store.get("gh_don", []); orders.unshift(order); store.set("gh_don", orders.slice(0, 20));
        store.set(Cart.KEY, []); store.set("gh_ma", ""); UI.count();
        $("#coTitle").textContent = "Đã nhận đơn";
        $("#steps").innerHTML = "<span>Giỏ hàng</span>›<span>Thông tin giao hoa</span>›<span class=\"on\">Hoàn tất</span>";
        view.innerHTML = '<div class="done"><div class="postcard"><img class="done__pm" src="assets/img/dau-da-nhan-don.png" alt="">' +
          "<h1>Đơn " + order.ma + "</h1><p>Shop sẽ gọi số " + esc(f.sphone.value.trim()) + " trong 15 phút để xác nhận, rồi gửi ảnh bó hoa qua Zalo trước khi giao.</p>" +
          "<table><tr><td>Người nhận</td><td>" + esc(order.nguoiNhan) + " · " + esc(order.sdt) + "</td></tr><tr><td>Địa chỉ</td><td>" + esc(order.diaChi) + "</td></tr>" +
          "<tr><td>Giao lúc</td><td>" + order.ngay + ", " + esc(order.gio) + "</td></tr>" + (order.thiep ? '<tr><td>Lời nhắn</td><td class="handline">' + esc(order.thiep) + "</td></tr>" : "") +
          "<tr><td>Thanh toán</td><td>" + esc(order.thanhToan) + '</td></tr><tr><td>Tổng</td><td class="num"><b>' + money(order.tong) + "</b></td></tr></table>" +
          '<div class="btns"><a class="btn btn-red" href="index.html">Về trang chủ</a><a class="btn btn-line" href="bo-hoa.html">Gửi thêm một bó</a></div></div></div>';
        scrollTo(0, 0);
      });
      slotState(); msgLeft(); same(); draw();
    }
  };

  document.addEventListener("DOMContentLoaded", function () {
    UI.init();
    var pg = $("#page").getAttribute("data-page");
    if (Pages[pg]) Pages[pg]();
  });
})();
