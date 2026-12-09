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

  var references = document.getElementById("references");
  if (references) {
    function openReferences(hash) {
      var target = document.getElementById(hash.slice(1));
      if (target && references.contains(target)) references.open = true;
    }
    openReferences(window.location.hash);
    window.addEventListener("hashchange", function () {
      openReferences(window.location.hash);
    });
    document.querySelectorAll('a[href="#references"], a[href^="#ref-"]').forEach(function (link) {
      link.addEventListener("click", function () { openReferences(link.hash); });
    });
  }
})();
