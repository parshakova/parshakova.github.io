(function () {
  "use strict";

  var explorer = document.getElementById("line-search-explorer");
  if (!explorer) return;
  var byId = function (id) { return document.getElementById("line-search-" + id); };
  var stepInput = byId("step");
  var c1Input = byId("c1");
  var c2Input = byId("c2");
  var tangentInput = byId("tangent");
  var curvatureInputs = explorer.querySelectorAll('input[name="line-search-curvature"]');
  var muted = "#5a5c63", blue = "#2757dd";
  var green = "#3f7d33", purple = "#872ee0";
  var xmax = 2.1;
  var mathJax = null;
  var mathCache = {};
  var mathDirty = false;

  // Both examples have the same initial loss and slope. Only the curvature changes.
  function evaluate(sign, eta, c1, c2) {
    var loss = function (t) { return -0.5 - t + sign * t * t / 2; };
    var slope = function (t) { return -1 + sign * t; };
    var armijo = function (t) { return -0.5 - c1 * t; };
    var wolfe = function () { return -c2; };
    var tolerance = 1e-12;
    return {
      loss: loss, slope: slope, armijo: armijo, wolfe: wolfe,
      armijoPass: loss(eta) <= armijo(eta) + tolerance,
      curvaturePass: slope(eta) >= wolfe() - tolerance,
      secant: eta * (slope(eta) - slope(0))
    };
  }

  function format(value, digits) {
    return value.toFixed(digits).replace(/^-/, "−");
  }

  // Use the site's MathJax renderer for formulas that change as the sliders move.
  // Keep a readable fallback while MathJax loads (or if it is unavailable).
  function mathText(id, tex, fallback) {
    var el = byId(id);
    var key = mathJax ? "tex:" + tex : "text:" + fallback;
    if (mathCache[id] === key) return;
    if (mathJax) {
      try {
        var options = mathJax.getMetricsFor(el, false);
        el.replaceChildren(mathJax.tex2chtml(tex, options));
        mathDirty = true;
        mathCache[id] = key;
        return;
      } catch (error) {
        // Leave the interaction usable if a math font or renderer fails to load.
      }
    }
    el.textContent = fallback;
    mathCache[id] = "text:" + fallback;
  }

  function refreshMathStyles() {
    if (!mathDirty) return;
    mathDirty = false;
    if (typeof mathJax.chtmlStylesheet !== "function") return;
    var sheet = mathJax.chtmlStylesheet();
    var previous = document.getElementById("MJX-CHTML-styles");
    if (!previous) document.head.appendChild(sheet);
    else if (previous !== sheet && previous.textContent !== sheet.textContent) previous.replaceWith(sheet);
  }

  function draw(svg, type, sign, eta, test, showTrialTangent) {
    var isLoss = type === "loss";
    var left = 36, right = 263, top = 8, bottom = 144;
    var limits = isLoss ? (sign < 0 ? [-5.5, 0.2] : [-2.8, 0.2])
      : (sign < 0 ? [-3.35, 0.2] : [-1.3, 1.3]);
    var yticks = isLoss ? (sign < 0 ? [-4, -2, 0] : [-2, -1, 0])
      : (sign < 0 ? [-3, -2, -1, 0] : [-1, 0, 1]);
    var yMin = limits[0], yMax = limits[1];
    var x = function (t) { return left + t / xmax * (right - left); };
    var y = function (v) { return bottom - (v - yMin) / (yMax - yMin) * (bottom - top); };
    var coord = function (v) { return v.toFixed(2); };
    var curve = isLoss ? test.loss : test.slope;
    var bound = isLoss ? test.armijo : test.wolfe;
    var pass = isLoss ? test.armijoPass : test.curvaturePass;
    var color = pass ? green : purple;
    var title = isLoss ? "Sufficient decrease" : "Curvature condition";
    var clipId = "line-search-" + type + "-clip";

    function path(fn, from, to, count) {
      var d = "";
      for (var i = 0; i <= count; i++) {
        var t = from + (to - from) * i / count;
        d += (i ? "L" : "M") + coord(x(t)) + " " + coord(y(fn(t))) + " ";
      }
      return d;
    }
    function line(x1, y1, x2, y2, stroke, width, dash) {
      return '<path d="M' + coord(x1) + ' ' + coord(y1) + 'L' + coord(x2) + ' ' + coord(y2) +
        '" fill="none" stroke="' + stroke + '" stroke-width="' + width + '"' +
        (dash ? ' stroke-dasharray="' + dash + '"' : '') + '/>';
    }
    function text(x0, y0, content, attributes) {
      return '<text x="' + coord(x0) + '" y="' + coord(y0) + '" ' + (attributes || '') + '>' + content + '</text>';
    }
    function plottedPath(d, stroke, width, dash) {
      return '<path d="' + d + '" fill="none" stroke="' + stroke + '" stroke-width="' + width +
        '" stroke-linejoin="round"' + (dash ? ' stroke-dasharray="' + dash + '"' : '') + '/>';
    }
    function marker(t, v, stroke, fill, radius) {
      return '<circle cx="' + coord(x(t)) + '" cy="' + coord(y(v)) + '" r="' + radius +
        '" fill="' + fill + '" stroke="' + stroke + '" stroke-width="1.7"/>';
    }
    function curveLabels(labels) {
      // Keep labels separated even when the convex loss nearly touches the bound.
      labels.forEach(function (label) { label.y = y(label.fn(xmax)); label.labelY = label.y; });
      labels.sort(function (a, b) { return a.y - b.y; });
      labels[0].labelY = Math.max(top + 5, labels[0].labelY);
      for (var i = 1; i < labels.length; i++) {
        labels[i].labelY = Math.max(labels[i].labelY, labels[i - 1].labelY + 15);
      }
      var last = labels.length - 1;
      if (labels[last].labelY > bottom - 5) {
        labels[last].labelY = bottom - 5;
        for (var j = last - 1; j >= 0; j--) {
          labels[j].labelY = Math.min(labels[j].labelY, labels[j + 1].labelY - 15);
        }
      }
      return labels.map(function (label) {
        return line(right, label.y, right + 6, label.labelY, label.color, 0.9) +
          text(right + 9, label.labelY + 3.5, label.label, 'font-size="11" fill="' + label.color + '"');
      }).join("");
    }

    var markup = '<defs><clipPath id="' + clipId + '"><rect x="' + left + '" y="' + top +
      '" width="' + (right - left) + '" height="' + (bottom - top) + '"/></clipPath></defs>' +
      '<g font-family="-apple-system, BlinkMacSystemFont, Helvetica, Arial, sans-serif" font-size="11.5" fill="' + muted + '">';

    // The shaded region contains values that satisfy the corresponding test.
    var edge = isLoss ? bottom : top;
    markup += '<path d="' + path(bound, 0, xmax, 1) + 'L' + right + ' ' + edge + 'H' + left +
      'Z" fill="#f2f7f0" clip-path="url(#' + clipId + ')"/>';
    yticks.forEach(function (v) {
      markup += line(left, y(v), right, y(v), "#e5e8eb", 0.6) +
        text(left - 7, y(v) + 4, String(v).replace(/^-/, "−"), 'text-anchor="end"');
    });
    [0, 0.5, 1, 1.5, 2].forEach(function (t) {
      markup += line(x(t), bottom, x(t), bottom + 4, muted, 0.9) +
        text(x(t), bottom + 17, String(t), 'text-anchor="middle"');
    });
    markup += line(left, top, left, bottom, muted, 0.9) + line(left, bottom, right, bottom, muted, 0.9);
    markup += '<g clip-path="url(#' + clipId + ')">';
    markup += line(x(eta), y(curve(eta)), x(eta), bottom, "#b6bac1", 0.9, "3 3");
    var initialTangent = function (t) { return -0.5 - t; };
    if (isLoss) {
      // First-order approximation at the initial point, as in the standard line-search diagram.
      markup += plottedPath(path(initialTangent, 0, xmax, 1), "#969aa3", 1.3, "2 3");
    }
    markup += plottedPath(path(bound, 0, xmax, 1), muted, 1.6, "6 4");
    markup += plottedPath(path(curve, 0, xmax, 84), blue, 2.3);
    if (isLoss && showTrialTangent) {
      // The moving tangent reveals how the slope changes with the trial step.
      var tangent = function (t) { return test.loss(eta) + test.slope(eta) * (t - eta); };
      markup += plottedPath(path(tangent, Math.max(0, eta - 0.34), Math.min(xmax, eta + 0.34), 1), purple, 1.6, "4 3");
    }
    markup += '</g>';
    markup += marker(0, curve(0), blue, "#fff", 3.5) +
      marker(eta, curve(eta), color, color, 4.6);
    var labels = [
      { fn: curve, label: isLoss ? "Loss" : "Slope", color: blue },
      { fn: bound, label: isLoss ? "Armijo bound" : "Wolfe bound", color: muted }
    ];
    if (isLoss) labels.push({ fn: initialTangent, label: "Initial tangent", color: "#777b83" });
    markup += curveLabels(labels);
    svg.innerHTML = markup + '</g>';
    svg.setAttribute("aria-label", title + " at step " + format(eta, 2) + ": " + (pass ? "pass" : "fail"));
  }

  function setStatus(id, label, pass) {
    var el = byId(id);
    el.textContent = label;
    el.className = pass ? "line-search-pass" : "line-search-fail";
  }

  function update() {
    var eta = Number(stepInput.value), c1 = Number(c1Input.value), c2 = Number(c2Input.value);
    var sign = explorer.querySelector('input[name="line-search-curvature"]:checked').value === "positive" ? 1 : -1;
    var test = evaluate(sign, eta, c1, c2);
    var accept = test.armijoPass && test.curvaturePass;
    byId("step-value").textContent = format(eta, 2);
    byId("c1-value").textContent = format(c1, 2);
    byId("c2-value").textContent = format(c2, 2);
    mathText("parameter-values", "c_1=" + c1.toFixed(2) + ",\\quad c_2=" + c2.toFixed(2),
      "c₁ = " + format(c1, 2) + ", c₂ = " + format(c2, 2));
    mathText("model", sign > 0 ? "\\phi(\\eta)=\\tfrac{1}{2}(1-\\eta)^2-1" : "\\phi(\\eta)=-\\tfrac{1}{2}(1+\\eta)^2",
      sign > 0 ? "φ(η) = (1 − η)²/2 − 1" : "φ(η) = −(1 + η)²/2");
    mathText("loss-axis", "\\phi(\\eta)", "φ(η)");
    mathText("slope-axis", "\\phi'(\\eta)", "φ′(η)");
    mathText("loss-step-axis", "\\eta", "η");
    mathText("slope-step-axis", "\\eta", "η");
    draw(byId("loss-plot"), "loss", sign, eta, test, tangentInput.checked);
    draw(byId("slope-plot"), "slope", sign, eta, test, false);
    setStatus("armijo-status", "Armijo: " + (test.armijoPass ? "pass" : "fail"), test.armijoPass);
    setStatus("curvature-status", "Curvature: " + (test.curvaturePass ? "pass" : "fail"), test.curvaturePass);
    setStatus("wolfe-status", "Wolfe: " + (accept ? "accept" : "reject"), accept);
    mathText("armijo-values", test.loss(eta).toFixed(3) + (test.armijoPass ? "\\leq " : ">") + test.armijo(eta).toFixed(3),
      format(test.loss(eta), 3) + (test.armijoPass ? " ≤ " : " > ") + format(test.armijo(eta), 3));
    mathText("curvature-values", test.slope(eta).toFixed(3) + (test.curvaturePass ? "\\geq " : "<") + test.wolfe().toFixed(3),
      format(test.slope(eta), 3) + (test.curvaturePass ? " ≥ " : " < ") + format(test.wolfe(), 3));
    var secantDigits = Math.abs(test.secant) < 0.01 ? 4 : 3;
    mathText("secant-value", "s_t^\\top y_t=" + test.secant.toFixed(secantDigits),
      "sᵀy = " + format(test.secant, secantDigits));
    refreshMathStyles();
    byId("caption").textContent = "The trial point must lie in the green region in both panels." +
      (tangentInput.checked ? " The purple dashed line is the tangent at the trial step." : "");
  }

  [stepInput, c1Input, c2Input].forEach(function (input) { input.addEventListener("input", update); });
  tangentInput.addEventListener("change", update);
  curvatureInputs.forEach(function (input) { input.addEventListener("change", update); });
  update();
  byId("interactive").hidden = false;
  byId("fallback").hidden = true;

  if (typeof window !== "undefined") {
    var mathPending = false;
    function connectMathJax() {
      var candidate = window.MathJax;
      if (mathJax || mathPending || !candidate || !candidate.startup || !candidate.startup.promise) return;
      mathPending = true;
      candidate.startup.promise.then(function () {
        if (typeof candidate.tex2chtml === "function") {
          mathJax = candidate;
          update();
        }
      }).catch(function () { mathPending = false; });
    }
    var script = document.getElementById("MathJax-script");
    if (script) script.addEventListener("load", connectMathJax, { once: true });
    window.addEventListener("load", connectMathJax, { once: true });
    connectMathJax();
  }
})();
