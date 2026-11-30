/* ==========================================================================
   Portfolio interactions — no dependencies, no build step.
   ========================================================================== */
(function () {
  "use strict";

  var P = window.PROFILE || {};
  var $ = function (sel, root) { return (root || document).querySelector(sel); };
  var $$ = function (sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); };
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  var finePointer = window.matchMedia("(pointer: fine)").matches;

  function el(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function toast(message) {
    var t = $("#toast");
    t.textContent = message;
    t.classList.add("show");
    clearTimeout(toast.timer);
    toast.timer = setTimeout(function () { t.classList.remove("show"); }, 2600);
  }

  function escapeHTML(value) {
    return String(value == null ? "" : value).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  /* ---------- Boot sequence ---------- */
  function boot() {
    var loader = $("#loader");
    var bar = $("#loaderBar");
    var text = $("#loaderText");
    var stages = ["INITIALIZING PORTFOLIO...", "LOADING SKILL MATRIX...", "SYNCING PROJECT FEED...", "READY."];
    var start = performance.now();
    var duration = reduced ? 100 : 1050;

    function frame(now) {
      var p = Math.min((now - start) / duration, 1);
      var eased = 1 - Math.pow(1 - p, 3);
      bar.style.width = (eased * 100).toFixed(1) + "%";
      text.textContent = stages[Math.min(stages.length - 1, Math.floor(p * stages.length))];
      if (p < 1) requestAnimationFrame(frame);
      else setTimeout(function () { loader.classList.add("done"); }, 160);
    }
    requestAnimationFrame(frame);
  }

  /* ---------- Static content binding ---------- */
  function bindContent() {
    var contact = P.contact || {};
    var links = P.links || {};
    var values = {
      name: P.name,
      tagline: P.tagline,
      availability: contact.availability,
      email: contact.email,
      phone: contact.phone,
      location: contact.location,
      locationShort: (contact.location || "").split(",")[0] + ", India"
    };
    $$("[data-bind]").forEach(function (node) {
      var val = values[node.dataset.bind];
      if (val) node.textContent = val;
    });

    var setHref = function (id, href) { var n = $(id); if (n && href) n.href = href; };
    setHref("#heroResume", links.resume);
    setHref("#viewResume", links.resume);
    setHref("#downloadResume", links.resume);
    setHref("#heroGithub", links.github);
    setHref("#heroLinkedin", links.linkedin);
    setHref("#contactGithub", links.github);
    setHref("#contactLinkedin", links.linkedin);
    setHref("#contactLeetcode", links.leetcode);
    setHref("#heroMail", "mailto:" + contact.email);
    setHref("#contactEmailCard", "mailto:" + contact.email);
    setHref("#contactPhoneCard", "tel:" + String(contact.phone || "").replace(/[^\d+]/g, ""));

    $("#year").textContent = new Date().getFullYear();
  }

  /* ---------- Hero typing ---------- */
  function typing() {
    var node = $("#roleType");
    var roles = P.roles || ["Developer"];
    if (!node) return;
    if (reduced) { node.textContent = roles[0]; return; }

    var role = 0, char = 0, deleting = false;
    function step() {
      var current = roles[role];
      if (!deleting) {
        char++;
        node.textContent = current.slice(0, char);
        if (char === current.length) { deleting = true; return setTimeout(step, 1900); }
        return setTimeout(step, 62);
      }
      char--;
      node.textContent = current.slice(0, char);
      if (char === 0) { deleting = false; role = (role + 1) % roles.length; return setTimeout(step, 380); }
      return setTimeout(step, 30);
    }
    setTimeout(step, 900);
  }

  /* ---------- Stats with count-up ---------- */
  function stats() {
    var strip = $("#statStrip");
    (P.stats || []).forEach(function (s) {
      var item = el("div", "stat");
      var value = el("span", "stat-value");
      value.dataset.target = s.value;
      value.dataset.decimals = String(s.value).indexOf(".") > -1 ? "2" : "0";
      value.textContent = "0" + (s.suffix || "");
      item.appendChild(value);
      item.appendChild(el("span", "stat-label", s.label));
      strip.appendChild(item);
    });

    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        var node = entry.target;
        var target = parseFloat(node.dataset.target);
        var decimals = parseInt(node.dataset.decimals, 10);
        var suffix = (P.stats.find(function (s) { return String(s.value) === node.dataset.target; }) || {}).suffix || "";
        if (reduced) { node.textContent = target.toFixed(decimals) + suffix; observer.unobserve(node); return; }
        var start = performance.now();
        var dur = 1400;
        function tick(now) {
          var p = Math.min((now - start) / dur, 1);
          var eased = 1 - Math.pow(1 - p, 3);
          node.textContent = (target * eased).toFixed(decimals) + suffix;
          if (p < 1) requestAnimationFrame(tick);
        }
        requestAnimationFrame(tick);
        observer.unobserve(node);
      });
    }, { threshold: 0.6 });
    $$(".stat-value").forEach(function (n) { observer.observe(n); });
  }

  /* ---------- Skills + terminal ---------- */
  function skills() {
    var groups = {};
    (P.skills || []).forEach(function (s) {
      (groups[s.group] = groups[s.group] || []).push(s);
    });
    var container = $("#skillGroups");
    Object.keys(groups).forEach(function (name) {
      var group = el("div", "skill-group");
      group.appendChild(el("div", "skill-group-title", name));
      groups[name].forEach(function (s) {
        var row = el("div", "skill");
        var top = el("div", "skill-top");
        top.appendChild(el("span", null, s.name));
        top.appendChild(el("span", null, s.level + "%"));
        var track = el("div", "skill-track");
        var fill = el("span", "skill-fill");
        fill.style.setProperty("--level", s.level + "%");
        track.appendChild(fill);
        row.appendChild(top);
        row.appendChild(track);
        group.appendChild(row);
      });
      container.appendChild(group);
    });

    var terminal = $("#terminalBody");
    var lines = [
      { cmd: "whoami", val: P.name },
      { key: "role", val: (P.roles || [])[0] },
      { key: "location", val: P.contact.location },
      { key: "cgpa", val: "9.02 / 10" },
      { key: "leetcode", val: "1415 rating · 122+ solved" },
      { key: "hackathons", val: "4× finalist", accent: true },
      { cmd: "cat objective.txt", val: "Build useful things, learn loudly." },
      { key: "status", val: "available for opportunities", accent: true }
    ];
    lines.forEach(function (line) {
      var row = el("div");
      var prompt = el("span", "prompt", line.cmd ? "$ " : "› ");
      row.appendChild(prompt);
      row.appendChild(el("span", line.cmd ? "cmd" : "key", line.cmd || (line.key + ": ")));
      row.appendChild(el("span", line.accent ? "val accent" : "val", line.val));
      terminal.appendChild(row);
    });

    var marquee = $("#marqueeTrack");
    var items = P.marquee || [];
    for (var copy = 0; copy < 2; copy++) {
      items.forEach(function (item) { marquee.appendChild(el("span", "marquee-item", item)); });
    }
  }

  /* ---------- Projects ---------- */
  var projects = (P.projects || []).slice();
  var activeFilter = "All";

  function categoryFor(repo) {
    var text = ((repo.name || "") + " " + (repo.description || "")).toLowerCase();
    if (/hackathon|hackothan|roadwatch|trust-track|aic_bits|ragxthon|bits|iit/.test(text)) return "Hackathon";
    if (/python|jupyter|machine.?learning|\bml\b|deep.?learning|image|ai|neural|dl-/.test(text)) return "AI / ML";
    if (/next|react|web|ecommerce|landing|javascript|typescript|pong|neon|html|app/.test(text)) return "Web";
    if (/csharp|rust|windows|speech|clipboard/.test(text)) return "Systems";
    if ((repo.language || "") === "C#" || (repo.language || "") === "Rust") return "Systems";
    return "Other";
  }

  function fallbackDescription(repo) {
    var lang = repo.language || "code";
    var base = repo.description && repo.description.trim();
    if (base) return base;
    return "An experiment built with " + lang + ". Explore the source and latest commits on GitHub.";
  }

  function glyphFor(category) {
    return { Web: "◈", "AI / ML": "✦", Hackathon: "◆", Systems: "⌘", Other: "◉" }[category] || "◉";
  }

  function makeCard(repo) {
    var category = repo.category || categoryFor(repo);
    var card = el("article", "project-card");
    card.dataset.category = category;

    var top = el("div", "card-top");
    top.appendChild(el("span", "card-glyph", glyphFor(category)));
    top.appendChild(el("span", "card-category", category));
    card.appendChild(top);

    var title = el("h3", "card-title");
    var link = el("a", null, repo.name);
    link.href = repo.url;
    link.target = "_blank";
    link.rel = "noopener";
    title.appendChild(link);
    card.appendChild(title);

    card.appendChild(el("p", "card-desc", fallbackDescription(repo)));

    var tags = el("div", "card-tags");
    if (repo.language) tags.appendChild(el("span", "card-tag", repo.language));
    if (repo.fork) tags.appendChild(el("span", "card-tag fork", "fork"));
    card.appendChild(tags);

    var foot = el("div", "card-foot");
    var meta = el("div", "card-meta");
    meta.appendChild(el("span", null, "★ " + (repo.stars || 0)));
    meta.appendChild(el("span", null, "updated"));
    foot.appendChild(meta);

    var links = el("div", "card-links");
    var src = el("a", "card-link", "↗");
    src.href = repo.url;
    src.target = "_blank";
    src.rel = "noopener";
    src.setAttribute("aria-label", "Open " + repo.name + " on GitHub");
    links.appendChild(src);
    if (repo.demo) {
      var demo = el("a", "card-link", "◉");
      demo.href = repo.demo;
      demo.target = "_blank";
      demo.rel = "noopener";
      demo.setAttribute("aria-label", "Open live demo of " + repo.name);
      links.appendChild(demo);
    }
    foot.appendChild(links);
    card.appendChild(foot);

    return card;
  }

  var projectObserver = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add("in-view");
        projectObserver.unobserve(entry.target);
      }
    });
  }, { threshold: 0.12 });

  function renderProjects() {
    var grid = $("#projectGrid");
    grid.replaceChildren();
    projects.forEach(function (repo) {
      var card = makeCard(repo);
      if (activeFilter !== "All" && card.dataset.category !== activeFilter) card.classList.add("hidden");
      grid.appendChild(card);
      projectObserver.observe(card);
    });
    $("#countAll").textContent = String(projects.length).padStart(2, "0");
    $("#projectSummary").textContent = "Showing " + $$(".project-card:not(.hidden)").length + " of " + projects.length + " repositories · live from GitHub";
  }

  function initFilters() {
    $$(".filter").forEach(function (btn) {
      btn.addEventListener("click", function () {
        $$(".filter").forEach(function (b) { b.classList.remove("active"); });
        btn.classList.add("active");
        activeFilter = btn.dataset.filter;
        $$(".project-card").forEach(function (card) {
          card.classList.toggle("hidden", activeFilter !== "All" && card.dataset.category !== activeFilter);
        });
        $("#projectSummary").textContent = "Showing " + $$(".project-card:not(.hidden)").length + " of " + projects.length + " repositories · live from GitHub";
      });
    });
  }

  function syncGithub() {
    var status = $("#feedStatus");
    fetch("https://api.github.com/users/" + encodeURIComponent(P.handle || "Saipavanq") + "/repos?per_page=100&sort=updated")
      .then(function (r) { if (!r.ok) throw new Error("GitHub API " + r.status); return r.json(); })
      .then(function (data) {
        if (!Array.isArray(data) || !data.length) throw new Error("Empty feed");
        projects = data.map(function (r) {
          return {
            name: r.name,
            description: r.description,
            language: r.language,
            category: categoryFor(r),
            url: r.html_url,
            demo: r.homepage || null,
            stars: r.stargazers_count,
            fork: r.fork
          };
        });
        renderProjects();
        status.innerHTML = '<span class="status-dot"></span> LIVE FROM GITHUB · ' + projects.length + ' REPOS';
      })
      .catch(function () {
        status.classList.add("error");
        status.innerHTML = '<span class="status-dot"></span> OFFLINE MODE · CURATED FEED';
      });
  }

  /* ---------- Journey / resume ---------- */
  function journey() {
    var timeline = $("#timeline");
    (P.timeline || []).forEach(function (item) {
      var node = el("div", "timeline-item reveal");
      node.appendChild(el("div", "timeline-period", item.period));
      node.appendChild(el("h3", "timeline-title", item.title));
      node.appendChild(el("div", "timeline-org", item.org));
      node.appendChild(el("p", "timeline-detail", item.detail));
      timeline.appendChild(node);
    });

    var list = $("#hackathonList");
    (P.hackathons || []).forEach(function (h) {
      var row = el("div", "hack-row");
      var left = el("div");
      left.appendChild(el("div", "hack-name", h.name));
      left.appendChild(el("div", "hack-org", h.org));
      row.appendChild(left);
      row.appendChild(el("span", "badge-finalist", h.result.toUpperCase()));
      list.appendChild(row);
    });

    var certs = $("#certList");
    (P.certifications || []).forEach(function (c) { certs.appendChild(el("span", "cert-chip", c)); });

    var highlights = $("#resumeHighlights");
    (P.resumeHighlights || []).forEach(function (h) { highlights.appendChild(el("li", null, h)); });
  }

  /* ---------- Reveal on scroll + nav state ---------- */
  function reveals() {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("in-view");
        observer.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });

    $$(".reveal").forEach(function (node, i) {
      node.style.transitionDelay = Math.min(i % 5, 4) * 70 + "ms";
      observer.observe(node);
    });

    // Stagger hero children more deliberately.
    $$(".hero-copy > .reveal").forEach(function (node, i) { node.style.transitionDelay = i * 90 + "ms"; });
  }

  function navState() {
    var nav = $("#nav");
    var progress = $("#scrollProgress");
    var links = $$(".nav-link");
    var sections = $$("main section[id]");

    function onScroll() {
      var y = window.scrollY;
      nav.classList.toggle("scrolled", y > 40);
      var max = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.width = (max > 0 ? (y / max) * 100 : 0) + "%";

      var current = "";
      sections.forEach(function (section) {
        if (section.getBoundingClientRect().top <= window.innerHeight * 0.35) current = section.id;
      });
      links.forEach(function (a) {
        a.classList.toggle("active", a.getAttribute("href") === "#" + current);
      });
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
  }

  function menu() {
    var toggle = $("#menuToggle");
    var links = $("#navLinks");
    toggle.addEventListener("click", function () {
      var open = links.classList.toggle("open");
      toggle.classList.toggle("active", open);
      toggle.setAttribute("aria-expanded", String(open));
      document.body.classList.toggle("menu-open", open);
    });
    $$(".nav-link").forEach(function (a) {
      a.addEventListener("click", function () {
        links.classList.remove("open");
        toggle.classList.remove("active");
        toggle.setAttribute("aria-expanded", "false");
        document.body.classList.remove("menu-open");
      });
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && links.classList.contains("open")) {
        links.classList.remove("open");
        toggle.classList.remove("active");
        toggle.setAttribute("aria-expanded", "false");
        document.body.classList.remove("menu-open");
      }
    });
  }

  /* ---------- Motion flourishes ---------- */
  function flourishes() {
    if (reduced || !finePointer) return;

    var glow = $("#cursorGlow");
    var gx = 0, gy = 0, cx = 0, cy = 0, ticking = false;
    window.addEventListener("pointermove", function (e) {
      gx = e.clientX; gy = e.clientY;
      glow.classList.add("on");
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(function () {
          cx += (gx - cx) * 0.12;
          cy += (gy - cy) * 0.12;
          glow.style.left = cx + "px";
          glow.style.top = cy + "px";
          ticking = false;
        });
      }
    }, { passive: true });

    $$(".magnetic").forEach(function (btn) {
      btn.addEventListener("pointermove", function (e) {
        var r = btn.getBoundingClientRect();
        var dx = (e.clientX - r.left - r.width / 2) * 0.12;
        var dy = (e.clientY - r.top - r.height / 2) * 0.16;
        btn.style.transform = "translate(" + dx + "px," + dy + "px)";
      });
      btn.addEventListener("pointerleave", function () { btn.style.transform = ""; });
    });

    // Delegated so cards injected later from the live GitHub feed also tilt.
    var grid = $("#projectGrid");
    grid.addEventListener("pointermove", function (e) {
      var card = e.target.closest(".project-card");
      if (!card) return;
      var r = card.getBoundingClientRect();
      var px = (e.clientX - r.left) / r.width;
      var py = (e.clientY - r.top) / r.height;
      card.style.setProperty("--mx", px * 100 + "%");
      card.style.setProperty("--my", py * 100 + "%");
      card.style.transform = "perspective(900px) rotateX(" + ((0.5 - py) * 5).toFixed(2) + "deg) rotateY(" + ((px - 0.5) * 6).toFixed(2) + "deg) translateY(-4px)";
    });
    grid.addEventListener("pointerout", function (e) {
      var card = e.target.closest(".project-card");
      if (card && !card.contains(e.relatedTarget)) card.style.transform = "";
    });

    var visual = $("#heroVisual");
    var orbit = $("#orbitSystem");
    visual.addEventListener("pointermove", function (e) {
      var r = visual.getBoundingClientRect();
      var dx = (e.clientX - r.left - r.width / 2) / r.width;
      var dy = (e.clientY - r.top - r.height / 2) / r.height;
      orbit.style.transform = "translate(" + dx * 14 + "px," + dy * 14 + "px)";
    });
    visual.addEventListener("pointerleave", function () { orbit.style.transform = ""; });
  }

  /* ---------- Animated particle background ---------- */
  function background() {
    if (reduced) return;
    var canvas = $("#bgCanvas");
    var ctx = canvas.getContext("2d");
    var particles = [];
    var w = 0, h = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);
    var pointer = { x: -9999, y: -9999 };

    function resize() {
      w = window.innerWidth; h = window.innerHeight;
      canvas.width = w * dpr; canvas.height = h * dpr;
      canvas.style.width = w + "px"; canvas.style.height = h + "px";
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      var count = Math.max(28, Math.min(72, Math.round(w * h / 26000)));
      particles = [];
      for (var i = 0; i < count; i++) {
        particles.push({
          x: Math.random() * w,
          y: Math.random() * h,
          vx: (Math.random() - 0.5) * 0.24,
          vy: (Math.random() - 0.5) * 0.24,
          r: Math.random() * 1.5 + 0.6,
          hue: Math.random() > 0.72 ? "101,99,127" : "74,109,119"
        });
      }
    }

    function draw() {
      if (document.hidden) return requestAnimationFrame(draw);
      ctx.clearRect(0, 0, w, h);

      particles.forEach(function (p) {
        p.x += p.vx; p.y += p.vy;
        if (p.x < -20) p.x = w + 20;
        if (p.x > w + 20) p.x = -20;
        if (p.y < -20) p.y = h + 20;
        if (p.y > h + 20) p.y = -20;

        ctx.beginPath();
        ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(" + p.hue + ",0.55)";
        ctx.fill();
      });

      for (var i = 0; i < particles.length; i++) {
        for (var j = i + 1; j < particles.length; j++) {
          var a = particles[i], b = particles[j];
          var dx = a.x - b.x, dy = a.y - b.y;
          var dist2 = dx * dx + dy * dy;
          if (dist2 < 19000) {
            var alpha = (1 - dist2 / 19000) * 0.16;
            ctx.beginPath();
            ctx.moveTo(a.x, a.y);
            ctx.lineTo(b.x, b.y);
            ctx.strokeStyle = "rgba(70,90,110," + alpha.toFixed(3) + ")";
            ctx.lineWidth = 0.7;
            ctx.stroke();
          }
        }
      }

      particles.forEach(function (p) {
        var dx = p.x - pointer.x, dy = p.y - pointer.y;
        var d2 = dx * dx + dy * dy;
        if (d2 < 26000) {
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(pointer.x, pointer.y);
          ctx.strokeStyle = "rgba(74, 109, 119," + ((1 - d2 / 26000) * 0.22).toFixed(3) + ")";
          ctx.lineWidth = 0.8;
          ctx.stroke();
        }
      });
      requestAnimationFrame(draw);
    }

    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", function (e) { pointer.x = e.clientX; pointer.y = e.clientY; }, { passive: true });
    resize();
    requestAnimationFrame(draw);
  }

  /* ---------- Contact form ---------- */
  function contactForm() {
    var form = $("#contactForm");
    form.addEventListener("submit", function (e) {
      e.preventDefault();
      var data = new FormData(form);
      var name = String(data.get("name") || "").trim();
      var email = String(data.get("email") || "").trim();
      var subject = String(data.get("subject") || "").trim() || "Portfolio message";
      var message = String(data.get("message") || "").trim();
      var body = message + "\n\n— " + name + "\n" + email;
      window.location.href = "mailto:" + (P.contact.email || "") +
        "?subject=" + encodeURIComponent(subject) + "&body=" + encodeURIComponent(body);
      toast("Opening your email app...");
    });
  }

  /* ---------- Avatar fallback ---------- */
  function avatar() {
    var img = $("#avatarImg");
    var fallback = $("#avatarFallback");
    function show() { fallback.classList.add("show"); img.style.display = "none"; }
    img.addEventListener("error", show);
    if (img.complete && img.naturalWidth === 0) show();
  }

  /* ---------- Init ---------- */
  function init() {
    bindContent();
    boot();
    typing();
    stats();
    skills();
    journey();
    renderProjects();
    initFilters();
    reveals();
    navState();
    menu();
    flourishes();
    background();
    contactForm();
    avatar();
    syncGithub();
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", init);
  else init();
})();
