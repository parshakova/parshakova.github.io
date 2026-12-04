(function () {
  "use strict";
  var outline = document.getElementById("side-outline");
  var outlineButton = document.getElementById("outline-fab");
  function closeOutline() {
    outline.classList.remove("open");
    outlineButton.setAttribute("aria-expanded", "false");
  }
  outlineButton.addEventListener("click", function () {
    var open = outline.classList.toggle("open");
    outlineButton.setAttribute("aria-expanded", String(open));
  });
  outline.addEventListener("click", function (event) {
    if (event.target.closest("a")) closeOutline();
  });
  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape" && outline.classList.contains("open")) {
      closeOutline();
      outlineButton.focus();
    }
  });
  var sections = [];
  outline.querySelectorAll('a[href^="#"]').forEach(function (link) {
    var section = document.getElementById(link.getAttribute("href").slice(1));
    if (section) sections.push({ section: section, link: link });
  });
  if ("IntersectionObserver" in window) {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (!entry.isIntersecting) return;
        sections.forEach(function (item) {
          var active = item.section === entry.target;
          item.link.classList.toggle("active", active);
          if (active) item.link.setAttribute("aria-current", "location");
          else item.link.removeAttribute("aria-current");
        });
      });
    }, { rootMargin: "-15% 0px -70% 0px" });
    sections.forEach(function (item) { observer.observe(item.section); });
  }

  async function setupDriftAnimation() {
    var image = document.querySelector(".drift-plot");
    if (!image || typeof Element.prototype.animate !== "function") return;

    var plot;
    try {
      var response = await fetch(image.src, { mode: "same-origin" });
      if (!response.ok) return;
      var source = new DOMParser().parseFromString(await response.text(), "image/svg+xml");
      if (source.documentElement.localName !== "svg") return;
      plot = document.importNode(source.documentElement, true);
    } catch (error) {
      return;
    }

    var layers = plot.querySelectorAll("[data-drift-step]");
    if (!layers.length) return;
    plot.classList.add("drift-plot");
    plot.setAttribute("role", "img");
    plot.setAttribute("aria-label", image.alt);
    image.replaceWith(plot);

    var reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    var visible = !("IntersectionObserver" in window);
    var animations = [];
    var duration = 4200;

    function updatePlayback() {
      if (reducedMotion.matches || !visible) {
        animations.forEach(function (animation) { animation.pause(); });
        return;
      }
      if (!animations.length) {
        animations = Array.from(layers, function (layer) {
          var start = Number(layer.getAttribute("data-drift-step")) * 700;
          return layer.animate([
            { opacity: 0, offset: 0 },
            { opacity: 0, offset: start / duration },
            { opacity: 1, offset: (start + 350) / duration },
            { opacity: 1, offset: 0.92 },
            { opacity: 0, offset: 1 }
          ], { duration: duration, iterations: Infinity });
        });
      } else {
        animations.forEach(function (animation) { animation.play(); });
      }
    }

    reducedMotion.addEventListener("change", function (event) {
      if (event.matches) {
        animations.forEach(function (animation) { animation.cancel(); });
        animations = [];
      }
      updatePlayback();
    });
    if ("IntersectionObserver" in window) {
      var visibilityObserver = new IntersectionObserver(function (entries) {
        visible = entries[0].intersectionRatio >= 0.15;
        updatePlayback();
      }, { threshold: 0.15 });
      visibilityObserver.observe(plot);
    }
    updatePlayback();
  }
  setupDriftAnimation();

  // Eigenvalue standard deviations are (ratio, 1). Diagonal normalization
  // gives covariance [[1, rho], [rho, 1]], whose eigenvalues are 1 +/- rho.
  var ratio = document.getElementById("noise-ratio");
  var angle = document.getElementById("noise-angle");
  var raw = document.getElementById("raw-ellipse");
  var diagonal = document.getElementById("diagonal-ellipse");
  var unitRadius = Number(raw.getAttribute("ry"));
  function updateEllipses() {
    var r = Number(ratio.value);
    var degrees = Number(angle.value);
    var theta = degrees * Math.PI / 180;
    var c = Math.cos(theta), s = Math.sin(theta);
    var xx = r * r * c * c + s * s;
    var yy = r * r * s * s + c * c;
    var xy = (r * r - 1) * s * c;
    var rho = Math.max(-1, Math.min(1, xy / Math.sqrt(xx * yy)));
    document.getElementById("noise-ratio-value").value = r.toFixed(1);
    document.getElementById("noise-angle-value").value = degrees + "°";
    raw.setAttribute("rx", String(unitRadius * r));
    raw.setAttribute("transform", "rotate(" + (-degrees) + " 115 115)");
    raw.parentNode.setAttribute("aria-label", "Original noise: standard deviation ratio " + r.toFixed(1) + ", rotation " + degrees + " degrees");
    diagonal.setAttribute("rx", String(unitRadius * Math.sqrt(1 + rho)));
    diagonal.setAttribute("ry", String(unitRadius * Math.sqrt(1 - rho)));
    diagonal.parentNode.setAttribute("aria-label", "After diagonal scaling: marginal variances one, correlation " + rho.toFixed(2));
  }
  ratio.addEventListener("input", updateEllipses);
  angle.addEventListener("input", updateEllipses);
  updateEllipses();
  document.querySelector(".explorer-controls").hidden = false;
})();
