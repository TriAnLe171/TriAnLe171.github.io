/* =========================================================
   Tri An Le — personal site
   Shared behaviour. Each feature runs only if its markup exists.
   ========================================================= */
(function () {
  "use strict";

  var doc = document.documentElement;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var mailLink = $('a[href^="mailto:"]');
  var EMAIL = mailLink ? mailLink.getAttribute("href").replace(/^mailto:/, "") : "";
  var TZ = "America/Chicago";
  var isHome = document.body.getAttribute("data-page") === "home";
  var isMac = /Mac|iPhone|iPad/.test(navigator.platform || navigator.userAgent);

  /* ---------- Theme ---------- */
  function setTheme(t) {
    doc.setAttribute("data-theme", t);
    localStorage.setItem("theme", t);
    $$('meta[name="theme-color"]').forEach(function (m) { m.setAttribute("content", t === "dark" ? "#0f1014" : "#f6f3ee"); });
    document.dispatchEvent(new CustomEvent("themechange"));
  }
  function toggleTheme() { setTheme(doc.getAttribute("data-theme") === "dark" ? "light" : "dark"); }
  $$("[data-theme-toggle]").forEach(function (b) { b.addEventListener("click", toggleTheme); });

  /* ---------- Toast + copy email ---------- */
  var toastEl = $(".toast"), toastTimer;
  function toast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { toastEl.classList.remove("show"); }, 2200);
  }
  function copyEmail() {
    if (!EMAIL) return;
    var fallback = function () { location.href = "mailto:" + EMAIL; };
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(EMAIL).then(function () { toast("Email copied: " + EMAIL); }, fallback);
    } else {
      fallback();
    }
  }
  $$("[data-copy-email]").forEach(function (b) { b.addEventListener("click", copyEmail); });

  /* ---------- Kbd hints match the platform ---------- */
  if (isMac) {
    $$(".kbd-hint kbd:first-child, .scroll-cue kbd:first-of-type").forEach(function (k) { k.textContent = "⌘"; });
    $$(".footer .kbd").forEach(function (k) { k.textContent = "⌘K"; });
  }

  /* ---------- Year ---------- */
  $$("span[data-year]").forEach(function (el) { el.textContent = new Date().getFullYear(); });

  /* ---------- Nav: scrolled state, progress, mobile menu ---------- */
  var nav = $(".nav"), progress = $(".progress");
  function onScroll() {
    var y = window.scrollY;
    if (nav) nav.classList.toggle("scrolled", y > 8);
    if (progress) {
      var h = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.setProperty("--p", h > 0 ? Math.min(1, y / h) : 0);
    }
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  var menuBtn = $("[data-menu]");
  if (menuBtn && nav) {
    menuBtn.addEventListener("click", function () {
      var open = nav.classList.toggle("open");
      menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    });
    $$(".nav-links a").forEach(function (a) {
      a.addEventListener("click", function () { nav.classList.remove("open"); menuBtn.setAttribute("aria-expanded", "false"); });
    });
  }

  /* Active section in nav */
  var navLinks = $$(".nav-links a[data-section]");
  if (isHome && navLinks.length && "IntersectionObserver" in window) {
    var sectionIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        var id = e.target.id;
        navLinks.forEach(function (a) { a.classList.toggle("active", a.getAttribute("data-section") === id); });
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    ["about", "research", "publications", "news", "beyond"].forEach(function (id) {
      var s = document.getElementById(id);
      if (s) sectionIO.observe(s);
    });
  } else if (!isHome) {
    var path = location.pathname.replace(/index\.html$/, "");
    if (path.slice(-1) !== "/") path += "/";
    $$(".nav-links a").forEach(function (a) {
      if (a.getAttribute("href") === path) a.classList.add("active");
    });
  }

  /* Land on the right section when arriving with a #hash (e.g. from a sub-page) */
  if (location.hash.length > 1) {
    var jump = function () {
      var target = document.getElementById(decodeURIComponent(location.hash.slice(1)));
      if (!target) return;
      doc.style.scrollBehavior = "auto";
      target.scrollIntoView();
      doc.style.scrollBehavior = "";
    };
    if (document.readyState === "complete") jump(); else window.addEventListener("load", jump);
  }

  /* ---------- Reveal on scroll ---------- */
  var reveals = $$(".reveal");
  if (reduceMotion || !("IntersectionObserver" in window)) {
    reveals.forEach(function (el) { el.classList.add("in"); });
  } else {
    var revealIO = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); revealIO.unobserve(e.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px", threshold: 0.05 });
    reveals.forEach(function (el) { revealIO.observe(el); });
  }

  /* ---------- Houston clock ---------- */
  function houstonNow() {
    var now = new Date(), o = {};
    new Intl.DateTimeFormat("en-US", { timeZone: TZ, hour: "numeric", minute: "2-digit", hour12: true, weekday: "short" })
      .formatToParts(now).forEach(function (p) { o[p.type] = p.value; });
    var h24 = parseInt(new Intl.DateTimeFormat("en-US", { timeZone: TZ, hour: "numeric", hourCycle: "h23" }).format(now), 10) % 24;
    return { hour: o.hour, minute: o.minute, ampm: (o.dayPeriod || "").toUpperCase(), weekday: o.weekday, h24: h24 };
  }

  /* ---------- Whereabouts (home) ---------- */
  var WEEKDAY = [ // [fromHour, toHour, kind, text]
    [0, 7, "off", "Asleep. Hopefully."],
    [7, 9, "off", "Coffee, then heading to campus."],
    [9, 12, "lab", "Probably in <em>PGH 235</em>, or in class."],
    [12, 13, "off", "Lunch break somewhere on campus."],
    [13, 18, "lab", "Probably in <em>PGH 235</em>, or in class."],
    [18, 20, "gym", "Most likely at <em>the gym</em>."],
    [20, 23, "off", "Off the clock, maybe reading a paper or two."],
    [23, 24, "off", "Asleep. Hopefully."]
  ];
  var WEEKEND = [
    [0, 8, "off", "Asleep. It's the weekend."],
    [8, 10, "off", "A slow weekend morning."],
    [10, 12, "gym", "Looking for a <em>pickup game</em>. Need a player?"],
    [12, 17, "off", "Catching up on reading, or out in Houston."],
    [17, 19, "gym", "Probably at <em>the gym</em>."],
    [19, 23, "off", "Off the clock."],
    [23, 24, "off", "Asleep. Hopefully."]
  ];
  function scheduleFor(weekday) { return (weekday === "Sat" || weekday === "Sun") ? WEEKEND : WEEKDAY; }
  function slotAt(sched, h) {
    for (var i = 0; i < sched.length; i++) if (h >= sched[i][0] && h < sched[i][1]) return sched[i];
    return sched[0];
  }

  var clockEl = $("[data-clock]"), miniClock = $("[data-clock-mini]"), whereEl = $("[data-where]"), dayBar = $("[data-daybar]");
  var lastHour = -1;
  function tick() {
    var t = houstonNow();
    if (clockEl) clockEl.innerHTML = t.hour + ":" + t.minute + '<span class="ampm">' + t.ampm + "</span>";
    if (miniClock) miniClock.textContent = t.weekday + " · " + t.hour + ":" + t.minute + " " + t.ampm;
    if (t.h24 !== lastHour) {
      lastHour = t.h24;
      var sched = scheduleFor(t.weekday);
      if (whereEl) whereEl.innerHTML = slotAt(sched, t.h24)[3];
      if (dayBar) {
        var html = "";
        for (var h = 0; h < 24; h++) {
          var label = (h % 12 || 12) + (h < 12 ? " AM" : " PM");
          html += '<i data-k="' + slotAt(sched, h)[2] + '"' + (h === t.h24 ? ' class="now"' : "") + ' title="' + label + '"></i>';
        }
        dayBar.innerHTML = html;
      }
    }
  }
  if (clockEl || miniClock) { tick(); setInterval(tick, 15000); }

  /* ---------- Typed tagline (home) ---------- */
  var typedEl = $("[data-typed]");
  if (typedEl && !reduceMotion) {
    var phrases = [
      "learn more effectively.",
      "get unstuck on hard problems.",
      "understand each other online.",
      "read between the lines of memes."
    ];
    var pi = 0, ci = phrases[0].length, deleting = true;
    var step = function () {
      var p = phrases[pi];
      if (deleting) {
        ci--;
        typedEl.textContent = p.slice(0, ci);
        if (ci <= 0) { deleting = false; pi = (pi + 1) % phrases.length; return setTimeout(step, 350); }
        return setTimeout(step, 28);
      }
      ci++;
      typedEl.textContent = p.slice(0, ci);
      if (ci >= p.length) { deleting = true; return setTimeout(step, 2600); }
      setTimeout(step, 55 + Math.random() * 45);
    };
    setTimeout(step, 3200);
  }

  /* ---------- Portrait tilt (home) ---------- */
  var tilt = $("[data-tilt]");
  if (tilt && !reduceMotion && window.matchMedia("(hover: hover)").matches) {
    var frame = $(".frame", tilt);
    tilt.addEventListener("pointermove", function (e) {
      var r = tilt.getBoundingClientRect();
      var x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      tilt.style.setProperty("--ry", ((x - 0.5) * 14).toFixed(2) + "deg");
      tilt.style.setProperty("--rx", ((0.5 - y) * 12).toFixed(2) + "deg");
      if (frame) { frame.style.setProperty("--gx", (x * 100).toFixed(1) + "%"); frame.style.setProperty("--gy", (y * 100).toFixed(1) + "%"); }
    });
    tilt.addEventListener("pointerleave", function () {
      tilt.style.setProperty("--ry", "0deg");
      tilt.style.setProperty("--rx", "0deg");
    });
  }

  /* ---------- Card spotlight ---------- */
  $$("[data-glow]").forEach(function (card) {
    card.addEventListener("pointermove", function (e) {
      var r = card.getBoundingClientRect();
      card.style.setProperty("--mx", (e.clientX - r.left) + "px");
      card.style.setProperty("--my", (e.clientY - r.top) + "px");
    });
  });

  /* ---------- Hero field: a grid of "tokens" that attend to the cursor ---------- */
  var canvas = $(".hero-canvas");
  if (canvas && canvas.getContext) {
    var ctx = canvas.getContext("2d");
    var hero = canvas.parentElement;
    var W = 0, H = 0, dpr = 1, pts = [], GAP = 30;
    var mouse = { x: -9999, y: -9999, tx: -9999, ty: -9999 };
    var colors = {};
    var visible = true, raf = null, t0 = performance.now();

    var readColors = function () {
      var cs = getComputedStyle(doc);
      colors.dot = cs.getPropertyValue("--faint").trim() || "#8d8a93";
      colors.accent = cs.getPropertyValue("--accent").trim() || "#c8102e";
    };
    var draw = function (now) {
      var t = (now - t0) / 1000;
      mouse.x += (mouse.tx - mouse.x) * 0.12;
      mouse.y += (mouse.ty - mouse.y) * 0.12;
      ctx.clearRect(0, 0, W, H);
      var R = 150, links = [];
      for (var i = 0; i < pts.length; i++) {
        var p = pts[i];
        var dx = p.x - mouse.x, dy = p.y - mouse.y;
        var d = Math.sqrt(dx * dx + dy * dy);
        var target = d < R ? 1 - d / R : 0;
        p.a += (target - p.a) * 0.15;
        var wave = reduceMotion ? 0.5 : Math.sin(p.x * 0.012 + p.y * 0.008 + t * 0.9) * 0.5 + 0.5;
        var push = p.a * 10;
        var nx = p.x + (d > 0 ? dx / d : 0) * push;
        var ny = p.y + (d > 0 ? dy / d : 0) * push;
        ctx.globalAlpha = 0.35 + wave * 0.2 + p.a * 0.5;
        ctx.fillStyle = p.a > 0.08 ? colors.accent : colors.dot;
        ctx.beginPath();
        ctx.arc(nx, ny, 0.8 + wave * 0.45 + p.a * 2.2, 0, 6.2832);
        ctx.fill();
        if (p.a > 0.35) links.push([nx, ny, p.a]);
      }
      // "attention" lines from the cursor to the most-attended tokens
      if (links.length) {
        ctx.strokeStyle = colors.accent;
        ctx.lineWidth = 0.6;
        for (var j = 0; j < links.length; j++) {
          ctx.globalAlpha = (links[j][2] - 0.35) * 0.9;
          ctx.beginPath();
          ctx.moveTo(mouse.x, mouse.y);
          ctx.lineTo(links[j][0], links[j][1]);
          ctx.stroke();
        }
      }
      ctx.globalAlpha = 1;
    };
    var resize = function () {
      var r = hero.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      W = r.width; H = r.height;
      canvas.width = W * dpr; canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      pts = [];
      var ox = (W % GAP) / 2, oy = (H % GAP) / 2;
      for (var y = oy; y < H; y += GAP) for (var x = ox; x < W; x += GAP) pts.push({ x: x, y: y, a: 0 });
      if (reduceMotion) draw(t0);
    };
    var loop = function (now) {
      draw(now);
      raf = visible ? requestAnimationFrame(loop) : null;
    };
    var start = function () { if (!raf && !reduceMotion) raf = requestAnimationFrame(loop); };

    readColors();
    resize();
    window.addEventListener("resize", resize);
    document.addEventListener("themechange", function () { readColors(); if (reduceMotion) draw(t0); });
    window.addEventListener("pointermove", function (e) {
      var r = hero.getBoundingClientRect();
      mouse.tx = e.clientX - r.left;
      mouse.ty = e.clientY - r.top;
      if (mouse.x < -999) { mouse.x = mouse.tx; mouse.y = mouse.ty; }
    }, { passive: true });
    document.documentElement.addEventListener("pointerleave", function () { mouse.tx = mouse.ty = -9999; });
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) {
        visible = es[0].isIntersecting;
        if (visible) start();
      }).observe(hero);
    }
    start();
  }

  /* ---------- MemeMatch pipeline explorer ---------- */
  var explorer = $("[data-explorer]");
  if (explorer) {
    var panel = $("#mm-panel", explorer);
    var arrows = $$(".arrow", explorer);
    var labels = ["Sarcasm or Irony", "Confusion or Disbelief", "Reaction or Reply", "Parody or Spoof", "Popular Meme Format",
      "Self-Deprecation", "Absurd or Random Humor", "Comparison or Contrast", "Emotional Frustration", "Product or Brand Promotion",
      "Media or Brand Critique", "Hyperbole or Exaggeration", "Sadness or Disappointment", "Punchline or Joke"];
    var STEPS = {
      input: {
        lit: 0,
        html: "<h4>One meme, two layers of meaning</h4>" +
          "<p>Each post pairs an image macro with overlay text and a title. Here is the example from the paper:</p>" +
          '<div class="mono-box"><span class="k">title   </span> <span class="s">"Darkness"</span><br>' +
          '<span class="k">overlay </span> "3DS owners: OH NO! We\'ll have to pirate games now! Wii owners:"<br>' +
          '<span class="k">template</span> [the well-known "First time?" image]<br>' +
          '<span class="k">noise   </span> "made with mematic", "First time?"</div>'
      },
      local: {
        lit: 1,
        html: "<h4>Local context: what this post says</h4>" +
          "<p>PaddleOCR and EasyOCR read the overlay text. Watermarks and the template's own caption are removed, and the post title is added.</p>" +
          '<div class="mono-box"><span class="k">local_context</span><br>"3DS owners: OH NO! We\'ll have to pirate games now! Wii owners: <span class="hl">Darkness</span>"<br><br>' +
          '<span class="k">topic_local  </span> <span class="s">46_mario_luigi_nintendo_smash</span> · p=0.87</div>'
      },
      global: {
        lit: 1,
        html: "<h4>Global context: what the template means</h4>" +
          "<p>With the text masked out, BLIP captions the underlying image: the shared visual joke every remix borrows.</p>" +
          '<div class="mono-box"><span class="k">global_context</span><br>"a man with a rope around his neck"<br><br>' +
          '<span class="k">topic_global  </span> <span class="s">144_rope_neck_barbed_tying</span> · p=0.45</div>'
      },
      annotate: {
        lit: 2,
        html: "<h4>Rich annotations for both contexts</h4>" +
          "<p>RoBERTa emotion vectors (14 dimensions, local and global), BERTopic topics, and zero-shot usage-intent labels from BART-Large-MNLI:</p>" +
          '<div class="chips">' + labels.map(function (l) { return '<span class="chip">' + l + "</span>"; }).join("") + "</div>"
      },
      search: {
        lit: 2,
        html: "<h4>Search by intent, not just keywords</h4>" +
          '<div class="search-mock"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg><span class="q" data-q></span><span class="caret" aria-hidden="true"></span></div>' +
          "<p>Queries are matched against both contexts and their labels. Image-based retrieval finds other memes built on the same template, which shows how a meme gets reframed across communities and how that relates to engagement.</p>"
      }
    };
    var qTimer;
    var typeQuery = function () {
      var el = $("[data-q]", panel);
      if (!el) return;
      var q = "sarcastic memes about college", i = 0;
      clearInterval(qTimer);
      if (reduceMotion) { el.textContent = q; return; }
      qTimer = setInterval(function () {
        el.textContent = q.slice(0, ++i);
        if (i >= q.length) clearInterval(qTimer);
      }, 55);
    };
    var nodes = $$(".node", explorer);
    var show = function (stepName) {
      var s = STEPS[stepName];
      if (!s) return;
      nodes.forEach(function (n) {
        var on = n.getAttribute("data-step") === stepName;
        n.setAttribute("aria-selected", on ? "true" : "false");
        n.tabIndex = on ? 0 : -1;
        if (on) panel.setAttribute("aria-labelledby", n.id);
      });
      arrows.forEach(function (a, i) { a.classList.toggle("lit", i < s.lit); });
      panel.style.animation = "none";
      void panel.offsetWidth;
      panel.style.animation = "";
      panel.innerHTML = s.html;
      if (stepName === "search") typeQuery();
    };
    var order = ["input", "local", "global", "annotate", "search"], oi = 0, auto = null;
    var stopAuto = function () { clearInterval(auto); auto = null; };
    nodes.forEach(function (n, idx) {
      n.addEventListener("click", function () { stopAuto(); show(n.getAttribute("data-step")); });
      n.addEventListener("keydown", function (e) {
        var k = e.key, next = null;
        if (k === "ArrowRight" || k === "ArrowDown") next = nodes[(idx + 1) % nodes.length];
        if (k === "ArrowLeft" || k === "ArrowUp") next = nodes[(idx - 1 + nodes.length) % nodes.length];
        if (next) { e.preventDefault(); next.focus(); next.click(); }
      });
    });
    show("input");
    // Gently walk through the steps once, until the visitor takes over
    if (!reduceMotion && "IntersectionObserver" in window) {
      var started = false;
      new IntersectionObserver(function (es) {
        if (es[0].isIntersecting && !started) {
          started = true;
          auto = setInterval(function () {
            oi++;
            show(order[oi]);
            if (oi >= order.length - 1) stopAuto();
          }, 4200);
        }
      }, { threshold: 0.5 }).observe(explorer);
    }
    explorer.addEventListener("pointerenter", stopAuto);
    explorer.addEventListener("focusin", stopAuto);
  }

  /* ---------- News filters ---------- */
  var filterBtns = $$("[data-filter]");
  if (filterBtns.length) {
    var events = $$(".event"), years = $$(".year-mark");
    filterBtns.forEach(function (b) {
      var f = b.getAttribute("data-filter");
      var n = f === "all" ? events.length : events.filter(function (e) { return e.getAttribute("data-kind") === f; }).length;
      var c = $(".count", b);
      if (c) c.textContent = n;
      b.addEventListener("click", function () {
        filterBtns.forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
        events.forEach(function (e) { e.classList.toggle("hidden", f !== "all" && e.getAttribute("data-kind") !== f); });
        years.forEach(function (y) {
          var yr = y.getAttribute("data-year");
          var any = events.some(function (e) { return e.getAttribute("data-year") === yr && !e.classList.contains("hidden"); });
          y.classList.toggle("hidden", !any);
        });
      });
    });
  }

  /* ---------- Command palette ---------- */
  var home = isHome ? "" : "/";
  var COMMANDS = [
    { label: "About", group: "Section", href: home + "#about" },
    { label: "Research", group: "Section", href: home + "#research" },
    { label: "MemeMatch explorer", group: "Section", href: home + "#mm-title" },
    { label: "Publications", group: "Section", href: home + "#publications" },
    { label: "News", group: "Section", href: home + "#news" },
    { label: "Beyond the lab", group: "Section", href: home + "#beyond" },
    { label: "Contact", group: "Section", href: home + "#contact" },
    { label: "Home", group: "Page", href: "/" },
    { label: "All publications", group: "Page", href: "/publications/" },
    { label: "CV", group: "Page", href: "/assets/" },
    { label: "Download CV (PDF)", group: "File", href: "/assets/2026_Tri_An_Le_CV_GS.pdf", ext: true },
    { label: "Copy email address", group: "Action", run: copyEmail },
    { label: "Toggle dark mode", group: "Action", run: toggleTheme },
    { label: "GitHub", group: "Link", href: "https://github.com/TriAnLe171", ext: true },
    { label: "LinkedIn", group: "Link", href: "https://www.linkedin.com/in/trianle/", ext: true },
    { label: "CGIM Lab", group: "Link", href: "https://graphics.cs.uh.edu/", ext: true },
    { label: "MemeMatch paper (ICWSM 2026)", group: "Link", href: "https://doi.org/10.1609/icwsm.v20i1.42785", ext: true }
  ];
  if (!EMAIL) COMMANDS = COMMANDS.filter(function (c) { return c.run !== copyEmail; });

  var backdrop = document.createElement("div");
  backdrop.className = "palette-backdrop";
  backdrop.innerHTML =
    '<div class="palette" role="dialog" aria-modal="true" aria-label="Quick navigation">' +
    '<input type="text" placeholder="Jump to a section, page or link…" aria-label="Search" autocomplete="off" spellcheck="false">' +
    '<ul role="listbox"></ul>' +
    "<footer><span><kbd>↑</kbd> <kbd>↓</kbd> move</span><span><kbd>Enter</kbd> open</span><span><kbd>Esc</kbd> close</span></footer>" +
    "</div>";
  document.body.appendChild(backdrop);
  var pInput = $("input", backdrop), pList = $("ul", backdrop), sel = 0, shown = [], lastFocus = null;

  var score = function (item, q) {
    if (!q) return 1;
    var s = (item.label + " " + item.group).toLowerCase();
    if (s.indexOf(q) === 0) return 3;
    if (s.indexOf(q) > -1) return 2;
    var i = 0;
    for (var c = 0; c < s.length && i < q.length; c++) if (s[c] === q[i]) i++;
    return i === q.length ? 1 : 0;
  };
  var render = function () {
    var q = pInput.value.trim().toLowerCase();
    shown = COMMANDS.map(function (c, i) { return { c: c, s: score(c, q), i: i }; })
      .filter(function (x) { return x.s > 0; })
      .sort(function (a, b) { return b.s - a.s || a.i - b.i; })
      .map(function (x) { return x.c; });
    sel = Math.min(sel, Math.max(0, shown.length - 1));
    pList.innerHTML = shown.length ? shown.map(function (c, i) {
      return '<li role="option" data-i="' + i + '" aria-selected="' + (i === sel) + '"' + (i === sel ? ' class="sel"' : "") +
        '><span class="label">' + c.label + (c.ext ? " ↗" : "") + '</span><span class="grp">' + c.group + "</span></li>";
    }).join("") : '<li class="empty">Nothing matches. Try "paper" or "email".</li>';
    var cur = $("li.sel", pList);
    if (cur) cur.scrollIntoView({ block: "nearest" });
  };
  var openPalette = function () {
    lastFocus = document.activeElement;
    backdrop.classList.add("open");
    pInput.value = ""; sel = 0; render();
    setTimeout(function () { pInput.focus(); }, 10);
  };
  var closePalette = function () {
    backdrop.classList.remove("open");
    if (lastFocus && lastFocus.focus) lastFocus.focus();
  };
  var runItem = function (c) {
    closePalette();
    if (!c) return;
    if (c.run) return c.run();
    if (c.ext) return window.open(c.href, "_blank", "noopener");
    location.href = c.href;
  };
  pInput.addEventListener("input", function () { sel = 0; render(); });
  pInput.addEventListener("keydown", function (e) {
    var n = Math.max(1, shown.length);
    if (e.key === "ArrowDown") { e.preventDefault(); sel = (sel + 1) % n; render(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); sel = (sel - 1 + n) % n; render(); }
    else if (e.key === "Enter") { e.preventDefault(); runItem(shown[sel]); }
    else if (e.key === "Tab") { e.preventDefault(); }
  });
  pList.addEventListener("click", function (e) {
    var li = e.target.closest("li[data-i]");
    if (li) runItem(shown[+li.getAttribute("data-i")]);
  });
  pList.addEventListener("pointermove", function (e) {
    var li = e.target.closest("li[data-i]");
    if (li && +li.getAttribute("data-i") !== sel) { sel = +li.getAttribute("data-i"); render(); }
  });
  backdrop.addEventListener("click", function (e) { if (e.target === backdrop) closePalette(); });
  $$("[data-open-palette]").forEach(function (b) { b.addEventListener("click", openPalette); });
  document.addEventListener("keydown", function (e) {
    var typing = /input|textarea|select/i.test(e.target.tagName || "") || e.target.isContentEditable;
    var open = backdrop.classList.contains("open");
    if ((e.key === "k" || e.key === "K") && (e.metaKey || e.ctrlKey)) {
      e.preventDefault();
      open ? closePalette() : openPalette();
    } else if (e.key === "/" && !typing && !open) {
      e.preventDefault(); openPalette();
    } else if (e.key === "Escape" && open) {
      closePalette();
    }
  });
})();
