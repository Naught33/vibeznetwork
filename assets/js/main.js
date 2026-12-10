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

  /* ---------- Quote form (EmailJS) ---------- */
  var COMPANY_EMAIL = "solomon@vibeznetworksolution.com";
  var COMPANY_PHONE = "+1 678-487-5504";
  var ENV = window.ENV || {};
  // EmailJS allows 1 request per second, so space out the two emails.
  var SEND_GAP_MS = 1200;

  var isSet = function (v) { return typeof v === "string" && v !== "" && v.indexOf("YOUR_") !== 0; };
  var emailReady = function () {
    return !!window.emailjs && [
      ENV.EMAILJS_PUBLIC_KEY,
      ENV.EMAILJS_SERVICE_ID,
      ENV.EMAILJS_BUSINESS_TEMPLATE_ID,
      ENV.EMAILJS_CUSTOMER_TEMPLATE_ID
    ].every(isSet);
  };
  var sendEmail = function (templateId, params) {
    return window.emailjs.send(ENV.EMAILJS_SERVICE_ID, templateId, params, { publicKey: ENV.EMAILJS_PUBLIC_KEY });
  };

  Array.prototype.forEach.call(document.querySelectorAll("form[data-quote-form]"), function (form) {
    var status = form.querySelector(".form-status");
    var button = form.querySelector('button[type="submit"]');
    var buttonLabel = button && button.querySelector("span");
    var idleLabel = buttonLabel ? buttonLabel.textContent : "";
    var sending = false;

    var setStatus = function (msg, ok) {
      if (!status) return;
      status.textContent = msg;
      status.className = "form-status " + (ok ? "ok" : "fail");
    };

    var setSending = function (on) {
      sending = on;
      if (button) button.disabled = on;
      if (buttonLabel) buttonLabel.textContent = on ? "Sending\u2026" : idleLabel;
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

    // Fallback if EmailJS is not configured or its script was blocked.
    var openMailApp = function (data) {
      var body = Object.keys(data).map(function (k) { return k.replace(/_/g, " ") + ": " + data[k]; }).join("\n");
      window.location.href = "mailto:" + COMPANY_EMAIL + "?subject=" + encodeURIComponent("Quote request: " + (data.service || "Project")) + "&body=" + encodeURIComponent(body);
      setStatus("Opening your email app. If nothing happens, email " + COMPANY_EMAIL + " directly.", true);
    };

    form.addEventListener("submit", function (e) {
      e.preventDefault();
      if (sending) return;
      var trap = form.querySelector(".hp input");
      if (trap && trap.value) return; // honeypot
      if (!validate()) { setStatus("Please complete the highlighted fields.", false); return; }

      var data = {};
      new FormData(form).forEach(function (v, k) { if (k !== "website") data[k] = v.trim(); });

      if (!emailReady()) {
        console.warn("EmailJS is not available. Check assets/js/env.js and the EmailJS script tag.");
        openMailApp(data);
        return;
      }

      var params = {
        full_name: data.full_name,
        company: data.company || "Not provided",
        email: data.email,
        phone: data.phone || "Not provided",
        service: data.service,
        location: data.location,
        message: data.message,
        page_url: window.location.href.split(/[?#]/)[0],
        submitted_at: new Date().toLocaleString("en-US", { timeZone: "America/New_York", dateStyle: "medium", timeStyle: "short" }) + " (Atlanta time)"
      };

      setSending(true);
      if (status) { status.textContent = ""; status.className = "form-status"; }

      // 1) Notify the business. This one decides success or failure.
      sendEmail(ENV.EMAILJS_BUSINESS_TEMPLATE_ID, params).then(function () {
        var thanks = "Thanks. We received your request and will reply shortly.";
        form.reset();
        setStatus(thanks, true);

        // 2) Confirm to the customer. A failure here must not look like a lost request.
        window.setTimeout(function () {
          sendEmail(ENV.EMAILJS_CUSTOMER_TEMPLATE_ID, params)
            .then(function () { setStatus(thanks + " A confirmation is on its way to " + params.email + ".", true); })
            .catch(function (err) { console.warn("Confirmation email failed:", err); })
            .then(function () { setSending(false); });
        }, SEND_GAP_MS);
      }).catch(function (err) {
        console.error("Quote email failed:", err);
        setSending(false);
        setStatus("Your request didn\u2019t send. Please try again, call " + COMPANY_PHONE + " or email " + COMPANY_EMAIL + ".", false);
      });
    });
  });

  /* ---------- Footer year ---------- */
  var y = document.querySelector("[data-year]");
  if (y) y.textContent = new Date().getFullYear();
})();
