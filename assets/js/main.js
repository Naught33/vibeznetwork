/* Vibez Network Solutions — main.js */
(function () {
  "use strict";

  var reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  /* ---------- Mobile nav ---------- */
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.querySelector(".nav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = nav.classList.toggle("is-open");
      toggle.setAttribute("aria-expanded", open ? "true" : "false");
    });
    nav.addEventListener("click", function (e) {
      if (e.target.tagName === "A") {
        nav.classList.remove("is-open");
        toggle.setAttribute("aria-expanded", "false");
      }
    });
  }

  /* ---------- Hero video slideshow (cross-fade, never a hard cut) ---------- */
  var hero = document.querySelector("[data-hero]");
  if (hero) {
    var videos = Array.prototype.slice.call(hero.querySelectorAll(".hero__videos video"));
    var dots = Array.prototype.slice.call(hero.querySelectorAll(".dot"));
    var FADE_MS = 1600;      // keep in sync with the CSS transition on .hero__videos video
    var MAX_SLIDE_MS = 9000; // each clip shows for at most this long
    var current = 0;
    var timer = null;

    var show = function (next) {
      if (next === current || !videos[next]) return;
      var incoming = videos[next];
      var outgoing = videos[current];

      // Start the next clip first, then fade it in over the current one.
      try { incoming.currentTime = 0; } catch (e) { /* metadata not ready yet */ }
      var p = incoming.play();
      if (p && p.catch) p.catch(function () {});
      incoming.classList.add("is-active");

      // Only after the fade completes do we remove and pause the old clip.
      window.setTimeout(function () {
        if (outgoing !== videos[current]) {
          outgoing.classList.remove("is-active");
          outgoing.pause();
        }
      }, FADE_MS);

      dots.forEach(function (d, i) {
        d.classList.toggle("is-active", i === next);
        d.setAttribute("aria-current", i === next ? "true" : "false");
      });
      current = next;
      schedule();
    };

    var schedule = function () {
      window.clearTimeout(timer);
      var v = videos[current];
      var remaining = MAX_SLIDE_MS;
      if (isFinite(v.duration) && v.duration > 0) {
        // Begin the cross-fade a little before the clip ends so there is no frozen frame.
        remaining = Math.min(MAX_SLIDE_MS, Math.max(2000, (v.duration - v.currentTime) * 1000 - FADE_MS));
      }
      timer = window.setTimeout(function () {
        show((current + 1) % videos.length);
      }, remaining);
    };

    if (videos.length) {
      if (reduceMotion) {
        // Respect reduced motion: show the first frame only.
        videos.forEach(function (v) { v.removeAttribute("autoplay"); v.pause(); });
        videos[0].classList.add("is-active");
      } else {
        videos[0].classList.add("is-active");
        var first = videos[0].play();
        if (first && first.catch) first.catch(function () {});
        videos[0].addEventListener("loadedmetadata", schedule, { once: true });
        schedule();
        if (videos.length > 1) {
          dots.forEach(function (d, i) {
            d.addEventListener("click", function () { show(i); });
          });
        }
        document.addEventListener("visibilitychange", function () {
          if (document.hidden) { window.clearTimeout(timer); videos[current].pause(); }
          else { videos[current].play().catch(function () {}); schedule(); }
        });
      }
    }
  }

  /* ---------- Quote form video background ---------- */
  Array.prototype.forEach.call(document.querySelectorAll(".quote__video"), function (v) {
    if (reduceMotion) { v.removeAttribute("autoplay"); v.pause(); }
  });

  /* ---------- Reveal on scroll ---------- */
  var reveals = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) {
        if (en.isIntersecting) { en.target.classList.add("is-in"); io.unobserve(en.target); }
      });
    }, { threshold: 0.12 });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add("is-in"); });
  }

  /* ---------- Quote form ---------- */
  var COMPANY_EMAIL = "solomon@vibeznetworksolution.com";
  Array.prototype.forEach.call(document.querySelectorAll("form[data-quote-form]"), function (form) {
    var status = form.querySelector(".form-status");

    var setStatus = function (msg, ok) {
      if (!status) return;
      status.textContent = msg;
      status.className = "form-status " + (ok ? "ok" : "fail");
    };

    var validate = function () {
      var good = true;
      Array.prototype.forEach.call(form.querySelectorAll("[required]"), function (el) {
        var wrap = el.closest(".field");
        var err = wrap && wrap.querySelector(".err");
        var ok = el.value.trim() !== "" && (el.type !== "email" || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(el.value.trim()));
        if (wrap) wrap.classList.toggle("invalid", !ok);
        if (err) err.textContent = ok ? "" : (el.type === "email" ? "Enter a valid email address." : "This field is required.");
        if (!ok) good = false;
      });
      return good;
    };

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (form.querySelector(".hp input") && form.querySelector(".hp input").value) return; // honeypot
      if (!validate()) { setStatus("Please complete the highlighted fields.", false); return; }

      var data = {};
      new FormData(form).forEach(function (v, k) { if (k !== "website") data[k] = v; });
      var endpoint = form.getAttribute("data-endpoint");

      if (endpoint) {
        // Set data-endpoint on the <form> to a Formspree/Getform/Netlify-style URL.
        fetch(endpoint, { method: "POST", headers: { "Content-Type": "application/json", "Accept": "application/json" }, body: JSON.stringify(data) })
          .then(function (r) {
            if (!r.ok) throw new Error("bad status");
            form.reset();
            setStatus("Thanks. We received your request and will reply shortly.", true);
          })
          .catch(function () { setStatus("Something went wrong. Please call +1 678-487-5504 or email " + COMPANY_EMAIL + ".", false); });
      } else {
        // No backend configured: open the visitor's email app with the details filled in.
        var body = Object.keys(data).map(function (k) { return k.replace(/_/g, " ") + ": " + data[k]; }).join("\n");
        window.location.href = "mailto:" + COMPANY_EMAIL + "?subject=" + encodeURIComponent("Quote request: " + (data.service || "Project")) + "&body=" + encodeURIComponent(body);
        setStatus("Opening your email app. If nothing happens, email " + COMPANY_EMAIL + " directly.", true);
      }
    });
  });

  /* ---------- Footer year ---------- */
  var y = document.querySelector("[data-year]");
  if (y) y.textContent = new Date().getFullYear();
})();
