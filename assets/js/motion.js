/* =========================================================
   HIÊN HOA – motion.js
   Hiệu ứng chuyển động viết bằng JavaScript thuần (không thư viện):
   màn chờ, chuyển trang, con trỏ, chữ hiện dần, parallax,
   hero "cửa hiên" mở khi cuộn, chạy chữ, cuộn ngang.
   ========================================================= */
(function () {
  "use strict";
  var RM = matchMedia("(prefers-reduced-motion: reduce)").matches;
  var TOUCH = matchMedia("(hover: none)").matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var root = document.documentElement;

  /* ---------- 1. Màn chờ (chỉ lần đầu vào trong phiên) ---------- */
  function preloader(done) {
    var el = $("#loader");
    if (!el) return done();
    if (root.classList.contains("seen") || RM) { el.remove(); return done(); }
    try { sessionStorage.setItem("hh_seen", "1"); } catch (e) {}
    var bar = $(".loader__bar i", el), cnt = $(".loader__count", el), n = 0;
    var t = setInterval(function () {
      n = Math.min(100, n + 3 + Math.round(Math.random() * 7));
      bar.style.width = n + "%"; cnt.textContent = (n < 10 ? "00" : n < 100 ? "0" : "") + n;
      if (n >= 100) {
        clearInterval(t);
        setTimeout(function () { el.classList.add("done"); done(); setTimeout(function () { el.remove(); }, 1300); }, 300);
      }
    }, 50);
  }

  /* ---------- 2. Chuyển trang bằng tấm màn đỏ rượu ---------- */
  function curtain() {
    var c = $("#curtain");
    if (!c) return;
    if (root.classList.contains("tr")) {
      requestAnimationFrame(function () {
        c.classList.add("out"); root.classList.remove("tr");
        setTimeout(function () { c.style.transition = "none"; c.classList.remove("out"); c.offsetHeight; c.style.transition = ""; }, 900);
      });
    }
    try { sessionStorage.removeItem("hh_tr"); } catch (e) {}
    document.addEventListener("click", function (e) {
      var a = e.target.closest("a[href]");
      if (!a || e.defaultPrevented || e.metaKey || e.ctrlKey || e.shiftKey || a.target === "_blank" || RM) return;
      var href = a.getAttribute("href");
      if (!/\.html(\?|$)/.test(href) || /^https?:/.test(href)) return;
      e.preventDefault();
      c.classList.add("in");
      try { sessionStorage.setItem("hh_tr", "1"); } catch (x) {}
      setTimeout(function () { location.href = href; }, 560);
    });
    window.addEventListener("pageshow", function (e) { if (e.persisted) c.classList.remove("in", "out"); });
  }

  /* ---------- 3. Con trỏ hoa ---------- */
  function cursor() {
    if (TOUCH || RM) return;
    var c = document.createElement("div"); c.className = "cursor"; c.innerHTML = "<span></span>";
    document.body.appendChild(c);
    var x = innerWidth / 2, y = innerHeight / 2, cx = x, cy = y;
    addEventListener("mousemove", function (e) { x = e.clientX; y = e.clientY; c.classList.remove("hide"); });
    document.addEventListener("mouseleave", function () { c.classList.add("hide"); });
    document.addEventListener("mouseover", function (e) {
      var t = e.target.closest("[data-cursor]");
      c.classList.toggle("big", !!t);
      if (t) c.firstChild.textContent = t.getAttribute("data-cursor");
    });
    (function loop() {
      cx += (x - cx) * .2; cy += (y - cy) * .2;
      c.style.transform = "translate(" + cx + "px," + cy + "px)";
      requestAnimationFrame(loop);
    })();
  }

  /* ---------- 4. Tách chữ thành từng từ để hiện dần ---------- */
  function splitWords(el) {
    var words = el.textContent.trim().split(/\s+/), html = "", ems = {};
    $$("em", el).forEach(function (em) { em.textContent.trim().split(/\s+/).forEach(function (w) { ems[w] = 1; }); });
    words.forEach(function (w, i) {
      var inner = ems[w] ? "<em>" + w + "</em>" : w;
      html += '<span class="w"><span style="--i:' + i + '">' + inner + "</span></span> ";
    });
    el.innerHTML = html;
  }
  function reveal() {
    $$("[data-split]").forEach(function (el) { splitWords(el); el.classList.add("split"); });
    $$("[data-fade-words]").forEach(function (el) {
      el.innerHTML = el.textContent.trim().split(/\s+/).map(function (w) { return '<span class="w">' + w + "</span>"; }).join(" ");
      el.classList.add("fade-words");
    });
    var targets = $$("[data-reveal],[data-split],.steps");
    if (RM || !("IntersectionObserver" in window)) { targets.forEach(function (t) { t.classList.add("in"); }); return; }
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { rootMargin: "0px 0px -8% 0px", threshold: .12 });
    targets.forEach(function (t) { io.observe(t); });
    window.HHReveal = function (els) { els.forEach(function (t) { RM ? t.classList.add("in") : io.observe(t); }); };
  }

  /* ---------- 5. Vòng lặp cuộn: header, parallax, hero, chạy chữ, cuộn ngang ---------- */
  function scrollScene() {
    var hd = $("#hd"), portal = $("#portal"), mq = $(".marquee"), hs = $(".hscroll"), track = hs && $(".hscroll__track", hs);
    var cap = portal && $(".portal__cap", portal);
    if (portal && hd) hd.classList.add("dark");
    var lastY = scrollY, vel = 0, ticking = false;
    var speedEls = $$("[data-speed]"), fadeEls = $$(".fade-words");

    function sizeHS() {
      if (!hs) return;
      if (innerWidth <= 760) { hs.style.height = ""; return; }
      hs.style.height = (track.scrollWidth - innerWidth + innerHeight) + "px";
    }
    sizeHS(); addEventListener("resize", sizeHS); addEventListener("load", sizeHS);

    function frame() {
      ticking = false;
      var y = scrollY, vh = innerHeight, dy = y - lastY; lastY = y;
      // header: nền đặc khi rời hero, ẩn khi cuộn xuống nhanh, hiện khi cuộn lên
      var limit = portal ? portal.offsetHeight - 90 : 30;
      if (hd) {
        hd.classList.toggle("solid", y > limit);
        hd.classList.toggle("away", y > Math.max(500, limit) && dy > 4 && !document.body.classList.contains("lock"));
        if (dy < -4) hd.classList.remove("away");
      }
      // hero cửa hiên
      if (portal && !RM) {
        var p = clamp((y - portal.offsetTop) / (portal.offsetHeight - vh), 0, 1);
        var p2 = clamp((p - .03) / .62, 0, 1); p2 = p2 < .5 ? 4 * p2 * p2 * p2 : 1 - Math.pow(-2 * p2 + 2, 3) / 2;
        portal.style.setProperty("--p", p.toFixed(4));
        portal.style.setProperty("--p2", p2.toFixed(4));
        if (cap) cap.classList.toggle("live", p > .8);
      }
      // parallax
      speedEls.forEach(function (el) {
        var r = el.getBoundingClientRect();
        if (r.bottom < -200 || r.top > vh + 200) return;
        el.style.transform = "translate3d(0," + ((r.top + r.height / 2 - vh / 2) * -parseFloat(el.dataset.speed)).toFixed(1) + "px,0)";
      });
      // chữ sáng dần theo cuộn
      fadeEls.forEach(function (el) {
        var r = el.getBoundingClientRect(), ws = el.children;
        var k = clamp((vh * .85 - r.top) / (r.height + vh * .35), 0, 1), n = Math.round(k * ws.length);
        for (var i = 0; i < ws.length; i++) ws[i].classList.toggle("lit", i < n);
      });
      // chạy chữ nghiêng theo tốc độ cuộn
      if (mq) { vel += (dy - vel) * .2; mq.style.setProperty("--skew", clamp(-vel * .4, -12, 12).toFixed(2) + "deg"); }
      // cuộn ngang
      if (hs && innerWidth > 760) {
        var r2 = hs.getBoundingClientRect(), max = track.scrollWidth - innerWidth;
        var k2 = clamp(-r2.top / (hs.offsetHeight - vh), 0, 1);
        track.style.transform = "translate3d(" + (-k2 * max).toFixed(1) + "px,0,0)";
      }
      if (Math.abs(vel) > .1) request();
    }
    function request() { if (!ticking) { ticking = true; requestAnimationFrame(frame); } }
    addEventListener("scroll", request, { passive: true });
    addEventListener("resize", request);
    window.HHScene = { refresh: function () { speedEls = $$("[data-speed]"); sizeHS(); request(); } };
    frame();
  }

  /* ---------- 6. Hero: chữ trồi lên sau màn chờ ---------- */
  function portalIntro() {
    var portal = $("#portal");
    if (portal) setTimeout(function () { portal.style.setProperty("--intro", 1); }, 120);
  }

  /* ---------- 7. Nút hút theo chuột ---------- */
  function magnets() {
    if (TOUCH || RM) return;
    $$("[data-magnet]").forEach(function (b) {
      b.addEventListener("mousemove", function (e) {
        var r = b.getBoundingClientRect();
        b.style.transform = "translate(" + (e.clientX - r.left - r.width / 2) * .25 + "px," + (e.clientY - r.top - r.height / 2) * .35 + "px)";
      });
      b.addEventListener("mouseleave", function () { b.style.transform = ""; });
    });
  }

  /* ---------- 8. Ô danh mục: vòng tròn ảnh cận cảnh mở theo vị trí chuột ---------- */
  function tiles() {
    $$(".cat-tile").forEach(function (t) {
      t.addEventListener("mousemove", function (e) {
        var r = t.getBoundingClientRect();
        t.style.setProperty("--x", (e.clientX - r.left) + "px");
        t.style.setProperty("--y", (e.clientY - r.top) + "px");
      });
    });
  }

  /* ---------- 9. Kéo để cuộn các dải sản phẩm ---------- */
  window.HHRail = function (rail) {
    var down = false, sx = 0, sl = 0, moved = false;
    rail.addEventListener("pointerdown", function (e) { if (e.pointerType !== "mouse") return; down = true; moved = false; sx = e.clientX; sl = rail.scrollLeft; });
    addEventListener("pointermove", function (e) {
      if (!down) return;
      if (Math.abs(e.clientX - sx) > 5) { moved = true; rail.classList.add("dragging"); }
      rail.scrollLeft = sl - (e.clientX - sx);
    });
    addEventListener("pointerup", function () { down = false; setTimeout(function () { rail.classList.remove("dragging"); }, 0); });
    rail.addEventListener("click", function (e) { if (moved) { e.preventDefault(); e.stopPropagation(); } }, true);
  };

  document.addEventListener("DOMContentLoaded", function () {
    curtain(); cursor(); reveal(); magnets(); tiles(); scrollScene();
    preloader(portalIntro);
  });
})();
