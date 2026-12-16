/* scenes.js — procedural twin scenes: one element list, right side mutated.
   Every difference is a real element change (color / missing / extra / size /
   flipped), so what you click is exactly what changed.
   Core level generation, RNG stream, and diff geometry remain deterministic. */
(function (global) {
  "use strict";
  var W = 640, H = 480;

  var LEVELS = [
    { name: "Sunny Meadow", seed: 1101, diffs: 5, theme: "meadow",
      sky: ["#58b8ff", "#bce9ff", "#fff5d6"], ground: "#7bd658", ground2: "#4ea83b", sun: "#ffd93d" },
    { name: "Seaside Day", seed: 2202, diffs: 6, theme: "beach",
      sky: ["#3fa9f5", "#9be2ff", "#e8fbff"], ground: "#f7d994", ground2: "#e8be6b", sun: "#ffd43b", sea: "#1398c8" },
    { name: "Autumn Village", seed: 3303, diffs: 7, theme: "village",
      sky: ["#d95d4c", "#f4975c", "#ffe3b8"], ground: "#d99248", ground2: "#b5692c", sun: "#ffb74d" },
    { name: "Pine Forest", seed: 4404, diffs: 8, theme: "forest",
      sky: ["#6cc7b8", "#b9eedd", "#eefcf4"], ground: "#469e5d", ground2: "#296e43", sun: "#fff1a8" },
    { name: "Balloon Festival", seed: 5505, diffs: 9, theme: "balloons",
      sky: ["#6e8df7", "#c6a6f7", "#ffd8e8"], ground: "#7bd47a", ground2: "#4ca858", sun: "#ffe066" },
    { name: "Starry Night Town", seed: 6606, diffs: 10, theme: "night",
      sky: ["#0d1436", "#1d275c", "#353978"], ground: "#252f59", ground2: "#182042", sun: "#f7f2d0" }
  ];

  var PALETTES = {
    flower: ["#ff5d73", "#ffb340", "#c77dff", "#ffffff", "#ff8fab"],
    balloon: ["#ff5d73", "#ffb340", "#12b5a5", "#4cc9f0", "#c77dff", "#ff8fab"],
    house: ["#fff1d6", "#ffe0e6", "#d9f2ff", "#e6ffd9", "#f3e8ff"],
    roof: ["#e4572e", "#c93b4a", "#7a4a9e", "#2a9d8f", "#e9a03b"],
    tree: ["#2f9e44", "#57b93c", "#1f7a4d", "#e8871e", "#d64550"],
    boat: ["#ff5d73", "#ffb340", "#12b5a5", "#4cc9f0"],
    star: ["#fff3a6", "#ffffff", "#ffd93d"]
  };

  /* Theme-specific 5-swatch tree palettes (same length as PALETTES.tree so
     buildElements consumes the exact same RNG sequence). */
  var THEME_TREE_PALETTES = {
    meadow:   ["#3db34a", "#5ec953", "#2b9448", "#74cc4e", "#44a65a"],
    village:  ["#e8641c", "#f29727", "#cf3834", "#dc7628", "#e5a632"],
    forest:   ["#1d6f49", "#27825a", "#165c40", "#2f9167", "#1e755c"],
    balloons: ["#43b058", "#5fc769", "#2f9b58", "#74d16c", "#3a9456"],
    night:    ["#254c73", "#1d3e61", "#2e5c82", "#224669", "#315b85"]
  };

  /* Theme-tuned house wall & roof palettes (exact same 5-item length). */
  var THEME_HOUSE_PALETTES = {
    village: ["#fff0d4", "#ffe4cf", "#f7ebd2", "#fae0d8", "#f3e6cf"],
    night:   ["#4b5485", "#5a4f7d", "#3f5878", "#5d5780", "#495d82"]
  };
  var THEME_ROOF_PALETTES = {
    village: ["#c84628", "#a8333a", "#9c5221", "#b84a39", "#8c3b2b"],
    night:   ["#322854", "#452c59", "#28395e", "#4d2f4e", "#2d2a54"]
  };

  /* =========================================================================
     1. DETERMINISTIC LEVEL & DIFF GENERATION (UNCHANGED DETECTION LOGIC)
     ========================================================================= */

  function buildElements(level, r) {
    var els = [];
    var horizon = level.theme === "beach" ? 300 : 330;
    var treePal = THEME_TREE_PALETTES[level.theme] || PALETTES.tree;
    var housePal = THEME_HOUSE_PALETTES[level.theme] || PALETTES.house;
    var roofPal = THEME_ROOF_PALETTES[level.theme] || PALETTES.roof;
    var i;
    // sky objects
    for (i = 0; i < 5; i++) {
      els.push({
        type: "cloud",
        x: r.range(60, W - 60),
        y: r.range(45, 150),
        s: r.range(0.7, 1.25),
        c: level.theme === "night" ? "#454e82" : (level.theme === "village" ? "#fff0dc" : "#ffffff")
      });
    }
    if (level.theme === "night") {
      for (i = 0; i < 26; i++) {
        els.push({ type: "star", x: r.range(20, W - 20), y: r.range(18, 250), s: r.range(0.6, 1.3), c: r.pick(PALETTES.star) });
      }
      els.push({ type: "moon", x: 545, y: 78, s: 1, c: "#f7f2d0" });
    } else {
      els.push({ type: "sun", x: r.pick([88, 552]), y: 80, s: 1, c: level.sun });
      for (i = 0; i < 4; i++) {
        els.push({ type: "bird", x: r.range(80, W - 80), y: r.range(60, 190), s: r.range(0.8, 1.2), c: "#2c3a57" });
      }
    }
    // theme features
    if (level.theme === "meadow" || level.theme === "forest" || level.theme === "balloons") {
      for (i = 0; i < 7; i++) {
        els.push({ type: "tree", x: 45 + i * 92 + r.range(-16, 16), y: horizon + r.range(-6, 46), s: r.range(0.85, 1.35), c: r.pick(treePal) });
      }
    }
    if (level.theme === "village" || level.theme === "night") {
      for (i = 0; i < 4; i++) {
        els.push({ type: "house", x: 92 + i * 152 + r.range(-12, 12), y: horizon + 58, s: r.range(0.9, 1.15), c: r.pick(housePal), c2: r.pick(roofPal) });
      }
      for (i = 0; i < 3; i++) {
        els.push({ type: "tree", x: 60 + i * 250 + r.range(-20, 20), y: horizon + r.range(0, 30), s: r.range(0.8, 1.1), c: r.pick(treePal) });
      }
      for (i = 0; i < 4; i++) {
        els.push({ type: "lamp", x: 130 + i * 135, y: horizon + 118, s: 1, c: "#ffd93d" });
      }
    }
    if (level.theme === "beach") {
      for (i = 0; i < 3; i++) {
        els.push({ type: "boat", x: 120 + i * 200 + r.range(-30, 30), y: r.range(238, 282), s: r.range(0.85, 1.2), c: r.pick(PALETTES.boat) });
      }
      for (i = 0; i < 3; i++) {
        els.push({ type: "umbrella", x: 110 + i * 205 + r.range(-25, 25), y: r.range(368, 415), s: r.range(0.9, 1.2), c: r.pick(PALETTES.balloon) });
      }
      for (i = 0; i < 6; i++) {
        els.push({ type: "shell", x: r.range(40, W - 40), y: r.range(395, 458), s: r.range(0.8, 1.2), c: r.pick(["#ffb3c6", "#ffd6a5", "#caffbf", "#ffffff"]) });
      }
    }
    if (level.theme === "balloons") {
      for (i = 0; i < 7; i++) {
        els.push({ type: "balloon", x: 62 + i * 86 + r.range(-18, 18), y: r.range(82, 215), s: r.range(0.8, 1.25), c: r.pick(PALETTES.balloon) });
      }
    }
    // ground scatter (flowers / grass tufts)
    for (i = 0; i < 22; i++) {
      els.push({
        type: r.chance(0.62) ? "flower" : "tuft",
        x: r.range(26, W - 26),
        y: r.range(horizon + 42, H - 22),
        s: r.range(0.75, 1.25),
        c: r.pick(PALETTES.flower)
      });
    }
    for (i = 0; i < 5; i++) {
      els.push({ type: "butterfly", x: r.range(50, W - 50), y: r.range(190, 330), s: r.range(0.8, 1.15), c: r.pick(PALETTES.balloon) });
    }
    els.forEach(function (el, idx) { el.id = idx; });
    return els;
  }

  var MUTATABLE = ["cloud", "star", "bird", "tree", "house", "lamp", "boat",
    "umbrella", "shell", "balloon", "flower", "butterfly", "sun", "moon"];
  var ALT_COLORS = ["#ff5d73", "#ffb340", "#12b5a5", "#4cc9f0", "#c77dff", "#7ed957", "#ffffff", "#33415c"];

  function radiusOf(el) {
    var base = { sun: 42, moon: 36, cloud: 44, tree: 46, house: 58, balloon: 40,
      boat: 46, umbrella: 42, lamp: 30, bird: 24, butterfly: 24, flower: 22,
      star: 20, shell: 22, tuft: 20 };
    return (base[el.type] || 30) * (el.s || 1);
  }

  function makeLevel(index) {
    var level = LEVELS[index];
    var r = RNG.create(level.seed);
    var elements = buildElements(level, r);
    // choose well-spread difference targets
    var candidates = r.shuffle(elements.filter(function (e) { return MUTATABLE.indexOf(e.type) >= 0; }));
    var chosen = [];
    for (var i = 0; i < candidates.length && chosen.length < level.diffs; i++) {
      var c = candidates[i];
      var tooClose = chosen.some(function (o) {
        var dx = o.x - c.x, dy = o.y - c.y;
        return dx * dx + dy * dy < 95 * 95;
      });
      if (!tooClose) chosen.push(c);
    }
    // relax spacing if needed
    for (i = 0; chosen.length < level.diffs && i < candidates.length; i++) {
      if (chosen.indexOf(candidates[i]) < 0) chosen.push(candidates[i]);
    }
    var kinds = ["color", "missing", "color", "extra", "size", "color", "missing", "flip", "color", "size"];
    var diffs = chosen.map(function (el, k) {
      var kind = kinds[k % kinds.length];
      if (kind === "flip" && ["bird", "boat", "butterfly", "umbrella"].indexOf(el.type) < 0) kind = "color";
      if (kind === "extra" && ["sun", "moon", "house"].indexOf(el.type) >= 0) kind = "missing";
      var alt = r.pick(ALT_COLORS.filter(function (c) { return c !== el.c; }));
      return { id: k, elId: el.id, x: el.x, y: el.y, r: Math.max(30, radiusOf(el)),
        kind: kind, altColor: alt, found: false,
        label: { color: "changed color", missing: "went missing", extra: "sneaky twin appeared",
          size: "changed size", flip: "flipped around" }[kind] };
    });
    return { index: index, name: level.name, theme: level.theme, level: level,
      elements: elements, diffs: diffs };
  }

  /* =========================================================================
     2. COLOR & DRAWING HELPERS
     ========================================================================= */

  function shadeColor(hex, pct) {
    if (!hex || hex[0] !== "#" || hex.length !== 7) return hex || "#888888";
    var num = parseInt(hex.slice(1), 16);
    var r = (num >> 16) & 255;
    var g = (num >> 8) & 255;
    var b = num & 255;
    var amt = Math.round(2.55 * pct);
    r = Math.max(0, Math.min(255, r + amt));
    g = Math.max(0, Math.min(255, g + amt));
    b = Math.max(0, Math.min(255, b + amt));
    return "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
  }

  function circle(ctx, x, y, r, fill) {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  }

  function roundRect(ctx, x, y, w, h, rad) {
    ctx.beginPath();
    ctx.moveTo(x + rad, y);
    ctx.lineTo(x + w - rad, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rad);
    ctx.lineTo(x + w, y + h - rad);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rad, y + h);
    ctx.lineTo(x + rad, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rad);
    ctx.lineTo(x, y + rad);
    ctx.quadraticCurveTo(x, y, x + rad, y);
    ctx.closePath();
  }

  function drawSkyGradient(ctx, stops) {
    var g = ctx.createLinearGradient(0, 0, 0, H * 0.78);
    if (stops.length === 3) {
      g.addColorStop(0, stops[0]);
      g.addColorStop(0.56, stops[1]);
      g.addColorStop(1, stops[2]);
    } else {
      g.addColorStop(0, stops[0]);
      g.addColorStop(1, stops[1]);
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  function drawShadow(ctx, x, y, rx, ry, alpha) {
    ctx.save();
    ctx.fillStyle = "rgba(18, 25, 52, " + (alpha || 0.16) + ")";
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  /* =========================================================================
     3. SIX DISTINCT HANDCRAFTED PAINTERLY THEME BACKGROUNDS
     ========================================================================= */

  function drawSkyWisps(ctx, yBase, color, alpha) {
    ctx.save();
    ctx.fillStyle = color;
    ctx.globalAlpha = alpha;
    [
      [120, yBase, 110, 11],
      [340, yBase - 22, 140, 13],
      [530, yBase + 10, 95, 10],
      [230, yBase + 28, 125, 9]
    ].forEach(function (w) {
      ctx.beginPath();
      ctx.ellipse(w[0], w[1], w[2], w[3], -0.04, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }

  function drawSunbeams(ctx, originX, originY, color, count) {
    ctx.save();
    for (var i = 0; i < count; i++) {
      var angle = 0.25 + i * 0.28;
      var grad = ctx.createLinearGradient(originX, originY, originX + Math.cos(angle) * 520, originY + Math.sin(angle) * 520);
      grad.addColorStop(0, color);
      grad.addColorStop(1, "rgba(255,255,255,0)");
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.moveTo(originX, originY);
      ctx.lineTo(originX + Math.cos(angle - 0.06) * 560, originY + Math.sin(angle - 0.06) * 560);
      ctx.lineTo(originX + Math.cos(angle + 0.06) * 560, originY + Math.sin(angle + 0.06) * 560);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawMeadowBackground(ctx, level, r) {
    drawSkyGradient(ctx, ["#3fa5f5", "#9ad9ff", "#fff5d6"]);
    drawSkyWisps(ctx, 96, "#ffffff", 0.26);
    drawSunbeams(ctx, 560, 40, "rgba(255, 250, 210, 0.16)", 4);

    // Warm sunlit horizon atmosphere
    var haze = ctx.createRadialGradient(340, 305, 15, 340, 305, 390);
    haze.addColorStop(0, "rgba(255, 249, 206, 0.72)");
    haze.addColorStop(0.6, "rgba(225, 248, 255, 0.30)");
    haze.addColorStop(1, "rgba(255, 249, 206, 0)");
    ctx.fillStyle = haze;
    ctx.fillRect(0, 110, W, 250);

    // Far misty pastel-lavender mountains
    var farMt = ctx.createLinearGradient(0, 205, 0, 320);
    farMt.addColorStop(0, "#9ab8e8");
    farMt.addColorStop(1, "#c8e0f5");
    ctx.fillStyle = farMt;
    ctx.beginPath();
    ctx.moveTo(0, 305);
    ctx.bezierCurveTo(90, 224, 175, 232, 265, 282);
    ctx.bezierCurveTo(355, 204, 445, 216, 535, 276);
    ctx.quadraticCurveTo(595, 238, W, 274);
    ctx.lineTo(W, 360); ctx.lineTo(0, 360); ctx.closePath();
    ctx.fill();

    // Closer sunlit sage-blue foothills
    var midMt = ctx.createLinearGradient(0, 242, 0, 345);
    midMt.addColorStop(0, "#74ba9d");
    midMt.addColorStop(1, "#9bd4a8");
    ctx.fillStyle = midMt;
    ctx.beginPath();
    ctx.moveTo(0, 320);
    ctx.bezierCurveTo(125, 254, 240, 282, 355, 266);
    ctx.bezierCurveTo(465, 250, 560, 270, W, 312);
    ctx.lineTo(W, 380); ctx.lineTo(0, 380); ctx.closePath();
    ctx.fill();

    // Distant tiny red barn & silo on far-left hill crest
    ctx.save();
    ctx.translate(148, 286);
    ctx.fillStyle = "#c95b53";
    ctx.fillRect(-13, -6, 20, 14);
    ctx.beginPath(); ctx.moveTo(-15, -6); ctx.lineTo(-3, -15); ctx.lineTo(9, -6); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#e8dcd0";
    ctx.fillRect(8, -14, 7, 22);
    ctx.fillStyle = "#8a4842";
    ctx.beginPath(); ctx.arc(11.5, -14, 3.8, Math.PI, 0); ctx.fill();
    ctx.restore();

    // Rolling sunlit spring hills with sunlit rim crest
    var hill1 = ctx.createLinearGradient(0, 262, 0, 378);
    hill1.addColorStop(0, "#8ae05a");
    hill1.addColorStop(0.35, "#5cc248");
    hill1.addColorStop(1, "#3b9138");
    ctx.fillStyle = hill1;
    ctx.beginPath();
    ctx.moveTo(0, 330);
    ctx.bezierCurveTo(135, 264, 265, 274, 388, 318);
    ctx.bezierCurveTo(492, 268, 575, 274, W, 316);
    ctx.lineTo(W, 420); ctx.lineTo(0, 420); ctx.closePath();
    ctx.fill();
    // Sunlit golden rim highlight along the hills
    ctx.strokeStyle = "rgba(235, 255, 165, 0.55)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 330);
    ctx.bezierCurveTo(135, 264, 265, 274, 388, 318);
    ctx.bezierCurveTo(492, 268, 575, 274, W, 316);
    ctx.stroke();

    // Detailed storybook Dutch windmill on center ridge
    ctx.save();
    ctx.translate(318, 258);
    // Soft ground shadow
    ctx.fillStyle = "rgba(28, 72, 30, 0.25)";
    ctx.beginPath(); ctx.ellipse(0, 24, 20, 5, 0, 0, Math.PI * 2); ctx.fill();
    // Brick base & tapered body
    var wmGrad = ctx.createLinearGradient(-14, 0, 14, 0);
    wmGrad.addColorStop(0, "#e25d55"); wmGrad.addColorStop(1, "#b43939");
    ctx.fillStyle = wmGrad;
    ctx.strokeStyle = "rgba(42, 30, 36, 0.62)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-14, 23); ctx.lineTo(-9, -16); ctx.lineTo(9, -16); ctx.lineTo(14, 23); ctx.closePath();
    ctx.fill(); ctx.stroke();
    // Timber deck ring
    ctx.fillStyle = "#7a4e2d"; ctx.fillRect(-13, 3, 26, 3.5);
    // Dome cap
    ctx.fillStyle = "#7f292b";
    ctx.beginPath(); ctx.arc(0, -16, 9.5, Math.PI, 0); ctx.fill(); ctx.stroke();
    // Arched door & window
    ctx.fillStyle = "#fff4cf";
    roundRect(ctx, -3.5, 11, 7, 11, 2); ctx.fill();
    circle(ctx, 0, -4, 3, "#fff4cf");
    // Lattice wooden windmill sails
    for (var b = 0; b < 4; b++) {
      var a = b * Math.PI / 2 + 0.42;
      ctx.save();
      ctx.translate(0, -13);
      ctx.rotate(a);
      ctx.fillStyle = "rgba(255, 248, 224, 0.72)";
      ctx.fillRect(4, -2.2, 23, 5.5);
      ctx.strokeStyle = "#fff9ef"; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(28, 0); ctx.stroke();
      ctx.strokeStyle = "rgba(130, 86, 48, 0.55)"; ctx.lineWidth = 1;
      ctx.strokeRect(5, -2, 21, 5);
      ctx.restore();
    }
    circle(ctx, 0, -13, 3.4, "#ffd93d");
    ctx.restore();

    // Foreground lush meadow with layered light contours
    var meadow = ctx.createLinearGradient(0, 338, 0, H);
    meadow.addColorStop(0, "#97e864");
    meadow.addColorStop(0.45, "#6ec94b");
    meadow.addColorStop(1, "#459e35");
    ctx.fillStyle = meadow;
    ctx.beginPath();
    ctx.moveTo(0, 358);
    ctx.quadraticCurveTo(320, 322, W, 360);
    ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath();
    ctx.fill();

    // Soft sculpted sunlit & shaded meadow bands
    ctx.fillStyle = "rgba(220, 255, 145, 0.16)";
    ctx.beginPath(); ctx.ellipse(140, 405, 170, 26, -0.06, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(510, 420, 165, 24, 0.08, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "rgba(32, 96, 36, 0.14)";
    ctx.beginPath(); ctx.ellipse(315, 466, 280, 34, 0, 0, Math.PI * 2); ctx.fill();

    // Winding warm sandy country footpath with pebble edging
    ctx.save();
    var pathGrad = ctx.createLinearGradient(230, 340, 360, H);
    pathGrad.addColorStop(0, "#f9e7b8");
    pathGrad.addColorStop(0.55, "#ebd08e");
    pathGrad.addColorStop(1, "#d8b166");
    ctx.fillStyle = pathGrad;
    ctx.beginPath();
    ctx.moveTo(276, 340);
    ctx.bezierCurveTo(252, 384, 366, 412, 318, H);
    ctx.lineTo(410, H);
    ctx.bezierCurveTo(426, 412, 304, 380, 296, 340);
    ctx.closePath();
    ctx.fill();
    // Subtle center sunlit highlight on dirt path
    ctx.strokeStyle = "rgba(255, 250, 224, 0.45)";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(286, 344);
    ctx.bezierCurveTo(272, 384, 386, 412, 364, H);
    ctx.stroke();
    ctx.restore();

    // Split-rail wooden pasture fence along right hillside
    ctx.strokeStyle = "#8a5a33";
    ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(395, 336); ctx.quadraticCurveTo(500, 323, 615, 340); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(395, 344); ctx.quadraticCurveTo(500, 331, 615, 348); ctx.stroke();
    for (var fx = 404; fx <= 608; fx += 24) {
      var fy = 330 + Math.sin((fx - 404) * 0.015) * 5;
      ctx.beginPath(); ctx.moveTo(fx, fy - 4); ctx.lineTo(fx, fy + 14); ctx.stroke();
    }

    // Soft floating dandelion seeds & meadow pollen bokeh
    for (var i = 0; i < 16; i++) {
      var px = r.range(24, W - 24), py = r.range(160, 440);
      circle(ctx, px, py, r.range(1.4, 2.8), "rgba(255, 253, 232, 0.55)");
    }
  }

  function drawBeachBackground(ctx, level, r) {
    drawSkyGradient(ctx, ["#2b98ec", "#86dcff", "#fff3d1"]);
    drawSkyWisps(ctx, 82, "#ffffff", 0.30);
    drawSunbeams(ctx, 100, 45, "rgba(255, 248, 206, 0.16)", 4);

    // Warm tropical golden horizon glow
    var glow = ctx.createLinearGradient(0, 155, 0, 222);
    glow.addColorStop(0, "rgba(255, 255, 255, 0)");
    glow.addColorStop(1, "rgba(255, 246, 204, 0.72)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 155, W, 68);

    // Distant hazy blue headland on the left horizon
    ctx.fillStyle = "rgba(96, 168, 204, 0.55)";
    ctx.beginPath();
    ctx.moveTo(0, 218);
    ctx.quadraticCurveTo(68, 186, 155, 218);
    ctx.closePath();
    ctx.fill();

    // Sculpted rocky cove island + architectural lighthouse on the right
    var islGrad = ctx.createLinearGradient(460, 180, 615, 224);
    islGrad.addColorStop(0, "#4ea382");
    islGrad.addColorStop(0.55, "#3d8779");
    islGrad.addColorStop(1, "#7d7766");
    ctx.fillStyle = islGrad;
    ctx.beginPath();
    ctx.moveTo(462, 222);
    ctx.bezierCurveTo(498, 188, 566, 184, 616, 222);
    ctx.closePath();
    ctx.fill();
    // Warm sunlit cliff rocks at island base
    ctx.fillStyle = "#b59672";
    ctx.beginPath();
    ctx.ellipse(508, 219, 24, 6, 0, Math.PI, Math.PI * 2);
    ctx.ellipse(574, 219, 28, 7, 0, Math.PI, Math.PI * 2);
    ctx.fill();

    ctx.save();
    ctx.translate(546, 198);
    // Soft lighthouse lantern gleam
    var beam = ctx.createRadialGradient(0, -32, 2, 0, -32, 34);
    beam.addColorStop(0, "rgba(255, 240, 150, 0.65)");
    beam.addColorStop(1, "rgba(255, 240, 150, 0)");
    ctx.fillStyle = beam;
    ctx.beginPath(); ctx.arc(0, -32, 34, 0, Math.PI * 2); ctx.fill();
    // Tower body
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "rgba(29, 36, 64, 0.5)"; ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(-7, 5); ctx.lineTo(-4.5, -28); ctx.lineTo(4.5, -28); ctx.lineTo(7, 5); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#e84855";
    ctx.fillRect(-5.4, -20, 10.8, 6.5);
    ctx.fillRect(-6.2, -7, 12.4, 6.5);
    // Gallery deck + lantern room + red cupola
    ctx.fillStyle = "#2b3654"; ctx.fillRect(-7, -29.5, 14, 2.5);
    ctx.fillStyle = "#ffe066"; ctx.fillRect(-4, -35.5, 8, 6);
    ctx.fillStyle = "#d62839";
    ctx.beginPath(); ctx.moveTo(-6.5, -35.5); ctx.lineTo(0, -44); ctx.lineTo(6.5, -35.5); ctx.closePath(); ctx.fill();
    ctx.restore();

    // Rich multi-stop tropical Mediterranean ocean
    var sea = ctx.createLinearGradient(0, 215, 0, 340);
    sea.addColorStop(0, "#0b6ea8");
    sea.addColorStop(0.28, "#1695cc");
    sea.addColorStop(0.68, "#33c7dc");
    sea.addColorStop(0.92, "#7cebe8");
    sea.addColorStop(1, "#c7fbf6");
    ctx.fillStyle = sea;
    ctx.fillRect(0, 215, W, 130);

    // Crisp horizon highlight line
    ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
    ctx.fillRect(0, 215, W, 2);

    // Sparkling golden sunlight reflection track on ocean
    for (var s = 0; s < 11; s++) {
      var sy = 221 + s * 9.5;
      var sw = 22 + s * 8.5;
      ctx.fillStyle = s % 2 === 0 ? "rgba(255, 252, 210, 0.42)" : "rgba(255, 255, 255, 0.30)";
      roundRect(ctx, 114 - sw / 2 + Math.sin(s * 1.3) * 10, sy, sw, 3.2, 2);
      ctx.fill();
    }

    // Layered sea wave crests with perspective scaling
    ctx.strokeStyle = "rgba(255, 255, 255, 0.62)";
    ctx.lineCap = "round";
    for (var w = 0; w < 11; w++) {
      var wx = 28 + w * 60 + (w % 2) * 12;
      var wy = 236 + (w % 3) * 28;
      var len = 14 + (wy - 230) * 0.14;
      ctx.lineWidth = 1.6 + (wy - 230) * 0.012;
      ctx.beginPath();
      ctx.moveTo(wx - len, wy);
      ctx.quadraticCurveTo(wx, wy - 5.5, wx + len, wy);
      ctx.stroke();
    }

    // Double foaming surf shoreline
    ctx.fillStyle = "rgba(255, 255, 255, 0.55)";
    ctx.beginPath();
    ctx.moveTo(0, 326);
    ctx.bezierCurveTo(160, 304, 330, 338, 490, 318);
    ctx.bezierCurveTo(560, 310, 610, 318, W, 324);
    ctx.lineTo(W, 344); ctx.lineTo(0, 344); ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "rgba(255, 255, 255, 0.92)";
    ctx.beginPath();
    ctx.moveTo(0, 334);
    ctx.bezierCurveTo(160, 312, 330, 346, 490, 326);
    ctx.bezierCurveTo(560, 318, 610, 326, W, 332);
    ctx.lineTo(W, 354); ctx.lineTo(0, 354); ctx.closePath();
    ctx.fill();

    // Glossy wet reflective sand band
    var wet = ctx.createLinearGradient(0, 328, 0, 366);
    wet.addColorStop(0, "#d9ae68");
    wet.addColorStop(1, "#ecc47c");
    ctx.fillStyle = wet;
    ctx.beginPath();
    ctx.moveTo(0, 341);
    ctx.bezierCurveTo(160, 319, 330, 353, 490, 333);
    ctx.bezierCurveTo(560, 325, 610, 333, W, 339);
    ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath();
    ctx.fill();

    // Sculpted sunlit golden beach dunes
    var sand = ctx.createLinearGradient(0, 346, 0, H);
    sand.addColorStop(0, "#ffebb8");
    sand.addColorStop(0.5, "#f7d082");
    sand.addColorStop(1, "#e5b25b");
    ctx.fillStyle = sand;
    ctx.beginPath();
    ctx.moveTo(0, 356);
    ctx.bezierCurveTo(170, 338, 340, 368, 505, 348);
    ctx.quadraticCurveTo(585, 340, W, 354);
    ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath();
    ctx.fill();

    // Soft wind-carved sand dune ripples
    ctx.fillStyle = "rgba(204, 144, 62, 0.14)";
    ctx.beginPath(); ctx.ellipse(160, 412, 145, 18, -0.05, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(495, 434, 160, 20, 0.06, 0, Math.PI * 2); ctx.fill();

    // Subtle weathered nautical rope posts framing the far left beach edge
    ctx.save();
    ctx.strokeStyle = "#8a623c"; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(14, 376); ctx.quadraticCurveTo(36, 390, 56, 374); ctx.stroke();
    [[14, 372], [56, 370]].forEach(function (pt) {
      ctx.fillStyle = "#9c7047";
      roundRect(ctx, pt[0] - 3.5, pt[1], 7, 26, 2); ctx.fill();
      ctx.fillStyle = "#c99b6d";
      ctx.fillRect(pt[0] - 3.5, pt[1], 7, 4);
    });
    ctx.restore();

    // Sparkly sand grains & pebbles
    for (var i = 0; i < 34; i++) {
      ctx.fillStyle = i % 2 ? "rgba(176, 118, 46, 0.18)" : "rgba(255, 255, 255, 0.36)";
      circle(ctx, r.range(16, W - 16), r.range(366, H - 12), r.range(1.3, 2.8), null);
      ctx.fill();
    }
  }

  function drawVillageBackground(ctx, level, r) {
    drawSkyGradient(ctx, ["#c94b4b", "#f08a4b", "#ffe3b0"]);
    drawSkyWisps(ctx, 112, "#ffe6b8", 0.32);

    // Warm glowing golden-hour sunset bloom
    var sunGlow = ctx.createRadialGradient(480, 240, 20, 480, 240, 360);
    sunGlow.addColorStop(0, "rgba(255, 236, 168, 0.72)");
    sunGlow.addColorStop(0.5, "rgba(255, 178, 112, 0.25)");
    sunGlow.addColorStop(1, "rgba(255, 160, 96, 0)");
    ctx.fillStyle = sunGlow;
    ctx.fillRect(0, 40, W, 310);

    // Distant hazy plum-rose mountains
    var farRidge = ctx.createLinearGradient(0, 210, 0, 320);
    farRidge.addColorStop(0, "#a85c6b");
    farRidge.addColorStop(1, "#d98c74");
    ctx.fillStyle = farRidge;
    ctx.beginPath();
    ctx.moveTo(0, 298);
    ctx.bezierCurveTo(115, 224, 235, 244, 330, 278);
    ctx.bezierCurveTo(435, 216, 535, 230, W, 282);
    ctx.lineTo(W, 360); ctx.lineTo(0, 360); ctx.closePath();
    ctx.fill();

    // Distant storybook stone viaduct bridge tucked in the valley dip
    ctx.save();
    ctx.fillStyle = "rgba(138, 68, 58, 0.52)";
    ctx.fillRect(156, 270, 92, 26);
    ctx.fillStyle = "#d98c74";
    for (var va = 0; va < 4; va++) {
      ctx.beginPath();
      ctx.arc(168 + va * 22, 294, 7.5, Math.PI, 0);
      ctx.fill();
    }
    ctx.restore();

    // Mid autumn rolling hills with sunlit golden rim
    var hill = ctx.createLinearGradient(0, 268, 0, 372);
    hill.addColorStop(0, "#e3883b");
    hill.addColorStop(0.45, "#c4682b");
    hill.addColorStop(1, "#944720");
    ctx.fillStyle = hill;
    ctx.beginPath();
    ctx.moveTo(0, 334);
    ctx.bezierCurveTo(135, 268, 285, 288, 425, 324);
    ctx.bezierCurveTo(518, 274, 590, 284, W, 322);
    ctx.lineTo(W, 410); ctx.lineTo(0, 410); ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = "rgba(255, 220, 140, 0.55)";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(0, 334);
    ctx.bezierCurveTo(135, 268, 285, 288, 425, 324);
    ctx.bezierCurveTo(518, 274, 590, 284, W, 322);
    ctx.stroke();

    // Distant hilltop village church spire + miniature cypress silhouettes
    ctx.save();
    ctx.fillStyle = "rgba(115, 48, 34, 0.68)";
    ctx.fillRect(306, 252, 16, 42);
    ctx.beginPath(); ctx.moveTo(302, 252); ctx.lineTo(314, 228); ctx.lineTo(326, 252); ctx.closePath(); ctx.fill();
    circle(ctx, 314, 264, 3.2, "#ffe28a");
    // Tiny cypress trees flanking the chapel
    [292, 299, 331, 338].forEach(function (cx, idx) {
      ctx.beginPath();
      ctx.ellipse(cx, 284 + (idx % 2) * 3, 4.5, 13, 0, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();

    // Warm autumn terraced village turf
    var gnd = ctx.createLinearGradient(0, 342, 0, H);
    gnd.addColorStop(0, "#ebad59");
    gnd.addColorStop(0.55, "#d1873c");
    gnd.addColorStop(1, "#a86125");
    ctx.fillStyle = gnd;
    ctx.beginPath();
    ctx.moveTo(0, 355);
    ctx.quadraticCurveTo(320, 328, W, 356);
    ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath();
    ctx.fill();

    // Low stacked-stone village garden wall behind the cobblestone street
    ctx.fillStyle = "#b59d84";
    ctx.fillRect(0, 412, W, 9);
    ctx.fillStyle = "rgba(84, 62, 46, 0.32)";
    ctx.fillRect(0, 420, W, 2.5);

    // Perspective European cobblestone plaza lane
    var road = ctx.createLinearGradient(0, 418, 0, H);
    road.addColorStop(0, "#d4c0a8");
    road.addColorStop(0.5, "#b9a38c");
    road.addColorStop(1, "#96806b");
    ctx.fillStyle = road;
    ctx.beginPath();
    ctx.moveTo(0, 422);
    ctx.quadraticCurveTo(320, 405, W, 426);
    ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath();
    ctx.fill();

    // Individual shaded cobblestones
    for (var c = 0; c < 26; c++) {
      var cx = r.range(16, W - 16), cy = r.range(426, H - 7);
      ctx.fillStyle = c % 2 ? "rgba(255, 240, 215, 0.22)" : "rgba(82, 62, 46, 0.16)";
      ctx.beginPath(); ctx.ellipse(cx, cy, r.range(9, 17), r.range(3.5, 5.5), 0, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = "rgba(82, 62, 46, 0.24)"; ctx.lineWidth = 1.2; ctx.stroke();
    }

    // Drifting sunlit golden & crimson autumn leaves
    var leafCols = ["#ffb703", "#f48c06", "#e85d04", "#d64550"];
    for (var lf = 0; lf < 18; lf++) {
      ctx.save();
      ctx.translate(r.range(20, W - 20), r.range(115, 445));
      ctx.rotate(r.range(0, Math.PI * 2));
      ctx.fillStyle = leafCols[lf % leafCols.length];
      ctx.globalAlpha = 0.72;
      ctx.beginPath(); ctx.ellipse(0, 0, 5.2, 2.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }

  function drawForestBackground(ctx, level, r) {
    drawSkyGradient(ctx, ["#54b7ab", "#a8e6d4", "#f0fcf6"]);
    drawSkyWisps(ctx, 88, "#ffffff", 0.34);

    // Majestic snow-capped Alpine peaks (4 faceted peaks with cool shadow & warm snow light)
    var peaks = [
      { x: 92,  y: 158, w: 205 },
      { x: 262, y: 120, w: 245 },
      { x: 452, y: 142, w: 230 },
      { x: 595, y: 172, w: 170 }
    ];
    peaks.forEach(function (p) {
      // Shaded right rock face
      var shFace = ctx.createLinearGradient(p.x, p.y, p.x + p.w * 0.45, 315);
      shFace.addColorStop(0, "#4e7c94"); shFace.addColorStop(1, "#7ca8b8");
      ctx.fillStyle = shFace;
      ctx.beginPath();
      ctx.moveTo(p.x - p.w * 0.56, 316);
      ctx.lineTo(p.x, p.y);
      ctx.lineTo(p.x + p.w * 0.56, 316);
      ctx.closePath();
      ctx.fill();

      // Sunlit left glacier face
      var litFace = ctx.createLinearGradient(p.x - p.w * 0.4, p.y, p.x, 315);
      litFace.addColorStop(0, "#8cc0d1"); litFace.addColorStop(1, "#a6d1da");
      ctx.fillStyle = litFace;
      ctx.beginPath();
      ctx.moveTo(p.x - p.w * 0.56, 316);
      ctx.lineTo(p.x, p.y);
      ctx.lineTo(p.x + p.w * 0.05, 316);
      ctx.closePath();
      ctx.fill();

      // Sculpted sunlit & shaded snow cap
      ctx.fillStyle = "#f7fdff";
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.w * 0.17, p.y + 46);
      ctx.lineTo(p.x - p.w * 0.05, p.y + 34);
      ctx.lineTo(p.x + p.w * 0.04, p.y + 48);
      ctx.lineTo(p.x + p.w * 0.17, p.y + 42);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = "rgba(148, 198, 224, 0.48)";
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x + p.w * 0.04, p.y + 48);
      ctx.lineTo(p.x + p.w * 0.17, p.y + 42);
      ctx.closePath();
      ctx.fill();
    });

    // Atmospheric alpine valley mist ribbon
    var mist = ctx.createLinearGradient(0, 225, 0, 326);
    mist.addColorStop(0, "rgba(236, 253, 246, 0)");
    mist.addColorStop(0.65, "rgba(236, 253, 246, 0.72)");
    mist.addColorStop(1, "rgba(220, 246, 236, 0.90)");
    ctx.fillStyle = mist;
    ctx.fillRect(0, 225, W, 102);

    // THREE parallax layers of distant evergreen pine ridgelines
    [
      { base: 294, step: 20, col: "#6eb2a3", amp: 14 },
      { base: 310, step: 22, col: "#45947e", amp: 18 },
      { base: 326, step: 24, col: "#2c785c", amp: 20 }
    ].forEach(function (layer, li) {
      ctx.fillStyle = layer.col;
      ctx.beginPath();
      ctx.moveTo(0, 360);
      for (var tx = 0; tx <= W; tx += layer.step) {
        var th = layer.amp + Math.sin(tx * 0.08 + li * 2.1) * 9 + ((tx / layer.step) % 2 ? 7 : 0);
        ctx.lineTo(tx + layer.step * 0.5, layer.base - th);
        ctx.lineTo(tx + layer.step, layer.base);
      }
      ctx.lineTo(W, 380); ctx.lineTo(0, 380); ctx.closePath();
      ctx.fill();
    });

    // Rich terraced mossy emerald clearing
    var floor = ctx.createLinearGradient(0, 330, 0, H);
    floor.addColorStop(0, "#56b56b");
    floor.addColorStop(0.45, "#3a8f52");
    floor.addColorStop(1, "#215c36");
    ctx.fillStyle = floor;
    ctx.beginPath();
    ctx.moveTo(0, 344);
    ctx.quadraticCurveTo(320, 316, W, 346);
    ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath();
    ctx.fill();

    // Sunlit mossy glade patches
    ctx.fillStyle = "rgba(170, 240, 145, 0.16)";
    ctx.beginPath(); ctx.ellipse(145, 400, 130, 22, -0.08, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(520, 412, 135, 24, 0.08, 0, Math.PI * 2); ctx.fill();

    // Crystal-clear winding alpine brook with riverbanks & pebbles
    ctx.fillStyle = "#6c8c78"; // pebble shoreline border
    ctx.beginPath();
    ctx.moveTo(352, 334);
    ctx.bezierCurveTo(392, 376, 202, 412, 248, H);
    ctx.lineTo(360, H);
    ctx.bezierCurveTo(322, 418, 448, 378, 386, 334);
    ctx.closePath();
    ctx.fill();

    var stream = ctx.createLinearGradient(200, 340, 410, H);
    stream.addColorStop(0, "#a8f2f5");
    stream.addColorStop(0.45, "#42bdd6");
    stream.addColorStop(1, "#1e7ca6");
    ctx.fillStyle = stream;
    ctx.beginPath();
    ctx.moveTo(357, 335);
    ctx.bezierCurveTo(395, 376, 210, 412, 256, H);
    ctx.lineTo(351, H);
    ctx.bezierCurveTo(315, 418, 441, 378, 381, 335);
    ctx.closePath();
    ctx.fill();

    // Smooth brookside boulders & water shimmer
    [[346, 368, 9, 5], [272, 424, 11, 6], [358, 448, 10, 5.5], [394, 388, 8, 4.5]].forEach(function (st) {
      ctx.fillStyle = "#7a8d96";
      ctx.beginPath(); ctx.ellipse(st[0], st[1], st[2], st[3], 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.28)";
      ctx.beginPath(); ctx.ellipse(st[0] - 2, st[1] - 1.5, st[2] * 0.55, st[3] * 0.45, 0, 0, Math.PI * 2); ctx.fill();
    });
    ctx.strokeStyle = "rgba(255, 255, 255, 0.72)";
    ctx.lineWidth = 2; ctx.lineCap = "round";
    [[356, 358, 18], [326, 390, 24], [296, 426, 26], [308, 458, 22]].forEach(function (sp) {
      ctx.beginPath(); ctx.moveTo(sp[0] - sp[2] / 2, sp[1]); ctx.lineTo(sp[0] + sp[2] / 2, sp[1]); ctx.stroke();
    });

    // Cathedral diagonal alpine sunbeams
    drawSunbeams(ctx, 110, -20, "rgba(255, 254, 218, 0.14)", 4);
  }

  function drawBalloonsBackground(ctx, level, r) {
    // Rich dreamy sunrise sky
    var sky = ctx.createLinearGradient(0, 0, 0, 350);
    sky.addColorStop(0, "#5c7cf2");
    sky.addColorStop(0.38, "#ad94f2");
    sky.addColorStop(0.72, "#ffc6dd");
    sky.addColorStop(1, "#fff1c9");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // Radiant sunrise fan rays rising behind the canyon valley
    var burst = ctx.createRadialGradient(320, 312, 10, 320, 312, 370);
    burst.addColorStop(0, "rgba(255, 248, 200, 0.92)");
    burst.addColorStop(0.45, "rgba(255, 216, 224, 0.40)");
    burst.addColorStop(1, "rgba(255, 216, 224, 0)");
    ctx.fillStyle = burst;
    ctx.fillRect(0, 40, W, 320);

    ctx.save();
    for (var sr = 0; sr < 9; sr++) {
      var ang = Math.PI + 0.18 + sr * 0.34;
      var rg = ctx.createLinearGradient(320, 320, 320 + Math.cos(ang) * 340, 320 + Math.sin(ang) * 340);
      rg.addColorStop(0, "rgba(255, 248, 206, 0.24)");
      rg.addColorStop(1, "rgba(255, 248, 206, 0)");
      ctx.fillStyle = rg;
      ctx.beginPath();
      ctx.moveTo(320, 320);
      ctx.lineTo(320 + Math.cos(ang - 0.08) * 360, 320 + Math.sin(ang - 0.08) * 360);
      ctx.lineTo(320 + Math.cos(ang + 0.08) * 360, 320 + Math.sin(ang + 0.08) * 360);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();

    drawSkyWisps(ctx, 118, "#fff4e6", 0.30);

    // Far misty Cappadocia canyon mesas
    ctx.fillStyle = "#c8a9e0";
    ctx.beginPath();
    ctx.moveTo(0, 300);
    ctx.lineTo(42, 240); ctx.lineTo(148, 240); ctx.lineTo(192, 294);
    ctx.lineTo(436, 292); ctx.lineTo(480, 232); ctx.lineTo(596, 234); ctx.lineTo(W, 286);
    ctx.lineTo(W, 360); ctx.lineTo(0, 360); ctx.closePath();
    ctx.fill();

    // Closer rose-terracotta sunlit cliffs with golden rim
    var cliff = ctx.createLinearGradient(0, 248, 0, 330);
    cliff.addColorStop(0, "#d498ba");
    cliff.addColorStop(1, "#9a74b8");
    ctx.fillStyle = cliff;
    ctx.beginPath();
    ctx.moveTo(0, 314);
    ctx.lineTo(68, 260); ctx.lineTo(136, 262); ctx.lineTo(176, 304);
    ctx.lineTo(458, 302); ctx.lineTo(498, 256); ctx.lineTo(578, 258); ctx.lineTo(W, 304);
    ctx.lineTo(W, 365); ctx.lineTo(0, 365); ctx.closePath();
    ctx.fill();
    // Golden sunrise rim on mesa tops
    ctx.strokeStyle = "rgba(255, 242, 186, 0.72)"; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.moveTo(68, 260); ctx.lineTo(136, 262); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(498, 256); ctx.lineTo(578, 258); ctx.stroke();

    // Fleet of 6 distant miniature hot-air balloons for breathtaking festival scale
    var miniBalloons = [
      { x: 184, y: 242, c: "#ff8fab", s: 0.44 },
      { x: 256, y: 256, c: "#52d1b8", s: 0.34 },
      { x: 312, y: 224, c: "#ffd166", s: 0.40 },
      { x: 374, y: 254, c: "#ff7b54", s: 0.32 },
      { x: 428, y: 242, c: "#4cc9f0", s: 0.42 },
      { x: 525, y: 212, c: "#c77dff", s: 0.36 }
    ];
    miniBalloons.forEach(function (mb) {
      ctx.save();
      ctx.globalAlpha = 0.78;
      ctx.translate(mb.x, mb.y);
      ctx.scale(mb.s, mb.s);
      ctx.fillStyle = mb.c;
      ctx.beginPath(); ctx.ellipse(0, 0, 18, 22, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.48)";
      ctx.beginPath(); ctx.ellipse(0, 0, 6, 22, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#6c4a32";
      ctx.fillRect(-5, 27, 10, 7);
      ctx.restore();
    });

    // Lush rolling festival valley ridge
    var mid = ctx.createLinearGradient(0, 286, 0, 368);
    mid.addColorStop(0, "#75d478"); mid.addColorStop(1, "#3f964e");
    ctx.fillStyle = mid;
    ctx.beginPath();
    ctx.moveTo(0, 330);
    ctx.bezierCurveTo(160, 280, 320, 312, 480, 290);
    ctx.quadraticCurveTo(570, 280, W, 322);
    ctx.lineTo(W, 400); ctx.lineTo(0, 400); ctx.closePath();
    ctx.fill();

    // Striped carnival festival pavilions perched on the sunny overlooks
    [[236, 288, "#ff5d73"], [406, 286, "#4cc9f0"]].forEach(function (t) {
      ctx.save();
      ctx.translate(t[0], t[1]);
      ctx.fillStyle = "rgba(26, 74, 34, 0.25)";
      ctx.beginPath(); ctx.ellipse(0, 15, 22, 4.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "rgba(29, 36, 64, 0.45)"; ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(-21, 14); ctx.lineTo(0, -13); ctx.lineTo(21, 14); ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = t[2];
      ctx.beginPath(); ctx.moveTo(-21, 14); ctx.lineTo(0, -13); ctx.lineTo(-4, 14); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(6, 14); ctx.lineTo(0, -13); ctx.lineTo(21, 14); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#ffd93d";
      ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(0, -22); ctx.lineTo(9, -17.5); ctx.lineTo(0, -14); ctx.closePath(); ctx.fill();
      ctx.restore();
    });

    // Festival meadow foreground with subtle sunlit lawn stripes
    var gnd = ctx.createLinearGradient(0, 338, 0, H);
    gnd.addColorStop(0, "#97e88c");
    gnd.addColorStop(0.55, "#68c765");
    gnd.addColorStop(1, "#419948");
    ctx.fillStyle = gnd;
    ctx.beginPath();
    ctx.moveTo(0, 354);
    ctx.quadraticCurveTo(320, 322, W, 354);
    ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath();
    ctx.fill();

    ctx.fillStyle = "rgba(230, 255, 165, 0.14)";
    ctx.beginPath(); ctx.ellipse(170, 412, 160, 22, -0.05, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(475, 424, 155, 22, 0.06, 0, Math.PI * 2); ctx.fill();

    // Festive colorful bunting pennants strung cleanly across the valley
    var flags = ["#ff5d73", "#ffd166", "#12b5a5", "#4cc9f0", "#c77dff"];
    ctx.strokeStyle = "rgba(29, 36, 64, 0.48)"; ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(236, 274);
    ctx.quadraticCurveTo(321, 304, 406, 272);
    ctx.stroke();
    for (var fi = 0; fi < 11; fi++) {
      var u = (fi + 0.5) / 11;
      var bx = 236 + (406 - 236) * u;
      var by = (1 - u) * (1 - u) * 274 + 2 * (1 - u) * u * 304 + u * u * 272;
      ctx.fillStyle = flags[fi % flags.length];
      ctx.beginPath();
      ctx.moveTo(bx - 5.2, by); ctx.lineTo(bx + 5.2, by); ctx.lineTo(bx, by + 11.5); ctx.closePath();
      ctx.fill();
    }
  }

  function drawNightBackground(ctx, level, r) {
    // Deep velvety cosmic night gradient with twilight horizon glow
    var sky = ctx.createLinearGradient(0, 0, 0, 350);
    sky.addColorStop(0, "#090f2b");
    sky.addColorStop(0.45, "#151f4f");
    sky.addColorStop(0.82, "#2c2f6e");
    sky.addColorStop(1, "#443d82");
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // Sweeping dual-curtain Aurora Borealis (emerald-cyan + glowing amethyst)
    ctx.save();
    var aurora1 = ctx.createLinearGradient(20, 40, 580, 175);
    aurora1.addColorStop(0, "rgba(32, 232, 200, 0)");
    aurora1.addColorStop(0.28, "rgba(32, 232, 200, 0.28)");
    aurora1.addColorStop(0.62, "rgba(155, 114, 255, 0.30)");
    aurora1.addColorStop(1, "rgba(255, 114, 198, 0)");
    ctx.fillStyle = aurora1;
    ctx.beginPath();
    ctx.moveTo(0, 126);
    ctx.bezierCurveTo(155, 32, 345, 168, W, 56);
    ctx.lineTo(W, 134);
    ctx.bezierCurveTo(345, 224, 160, 110, 0, 188);
    ctx.closePath();
    ctx.fill();

    var aurora2 = ctx.createLinearGradient(60, 15, 520, 145);
    aurora2.addColorStop(0, "rgba(92, 242, 212, 0)");
    aurora2.addColorStop(0.45, "rgba(92, 242, 212, 0.18)");
    aurora2.addColorStop(1, "rgba(166, 130, 255, 0)");
    ctx.fillStyle = aurora2;
    ctx.beginPath();
    ctx.moveTo(0, 74);
    ctx.bezierCurveTo(190, 108, 390, 22, W, 95);
    ctx.lineTo(W, 146);
    ctx.bezierCurveTo(385, 78, 195, 162, 0, 128);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Subtle Milky Way stardust arch (tiny specks, distinct from clickable stars)
    for (var d = 0; d < 64; d++) {
      var sx = r.range(10, W - 10), sy = r.range(10, 255);
      ctx.fillStyle = d % 3 === 0 ? "rgba(186, 228, 255, 0.48)" : "rgba(255, 255, 255, 0.35)";
      circle(ctx, sx, sy, r.range(0.6, 1.4), null);
      ctx.fill();
    }

    // Distant moonlit alpine mountain skyline
    var farMt = ctx.createLinearGradient(0, 205, 0, 315);
    farMt.addColorStop(0, "#1c2557"); farMt.addColorStop(1, "#12183b");
    ctx.fillStyle = farMt;
    ctx.beginPath();
    ctx.moveTo(0, 306);
    ctx.bezierCurveTo(105, 226, 205, 248, 285, 286);
    ctx.bezierCurveTo(390, 212, 510, 228, W, 282);
    ctx.lineTo(W, 360); ctx.lineTo(0, 360); ctx.closePath();
    ctx.fill();

    // Fairytale illuminated hilltop castle / clocktower silhouette
    ctx.save();
    ctx.fillStyle = "#12183a";
    // Central clocktower + twin side turrets
    ctx.fillRect(298, 242, 22, 58);
    ctx.beginPath(); ctx.moveTo(294, 242); ctx.lineTo(309, 214); ctx.lineTo(324, 242); ctx.closePath(); ctx.fill();
    ctx.fillRect(276, 260, 22, 40);
    ctx.beginPath(); ctx.moveTo(274, 260); ctx.lineTo(287, 244); ctx.lineTo(300, 260); ctx.closePath(); ctx.fill();
    ctx.fillRect(320, 264, 20, 36);
    ctx.beginPath(); ctx.moveTo(318, 264); ctx.lineTo(330, 248); ctx.lineTo(342, 264); ctx.closePath(); ctx.fill();
    // Glowing golden clockface & tiny castle windows
    var clkGlow = ctx.createRadialGradient(309, 256, 2, 309, 256, 16);
    clkGlow.addColorStop(0, "rgba(255, 230, 128, 0.7)");
    clkGlow.addColorStop(1, "rgba(255, 230, 128, 0)");
    ctx.fillStyle = clkGlow; ctx.beginPath(); ctx.arc(309, 256, 16, 0, Math.PI * 2); ctx.fill();
    circle(ctx, 309, 256, 5, "#ffe896");
    ctx.fillStyle = "#ffd966";
    ctx.fillRect(284, 270, 4, 6);
    ctx.fillRect(328, 274, 4, 6);
    ctx.restore();

    // Serene moonlit twilight lake strip reflecting aurora & distant town lights
    var lake = ctx.createLinearGradient(0, 294, 0, 344);
    lake.addColorStop(0, "#1d295e");
    lake.addColorStop(0.5, "#24356e");
    lake.addColorStop(1, "#18214a");
    ctx.fillStyle = lake;
    ctx.fillRect(0, 294, W, 52);
    // Faint aurora & clocktower reflections on water
    ctx.fillStyle = "rgba(84, 224, 204, 0.14)";
    ctx.fillRect(80, 304, 150, 4);
    ctx.fillRect(420, 308, 130, 3.5);
    ctx.fillStyle = "rgba(255, 226, 128, 0.34)";
    ctx.fillRect(304, 300, 10, 2.5);
    ctx.fillRect(302, 306, 14, 2.5);
    ctx.fillRect(306, 312, 8, 2);

    // Night rolling town hills
    ctx.fillStyle = "#1b234a";
    ctx.beginPath();
    ctx.moveTo(0, 336);
    ctx.bezierCurveTo(145, 296, 310, 314, 465, 332);
    ctx.quadraticCurveTo(565, 302, W, 326);
    ctx.lineTo(W, 400); ctx.lineTo(0, 400); ctx.closePath();
    ctx.fill();

    // Deep indigo town square ground
    var gnd = ctx.createLinearGradient(0, 345, 0, H);
    gnd.addColorStop(0, "#273363");
    gnd.addColorStop(0.55, "#1c254d");
    gnd.addColorStop(1, "#111733");
    ctx.fillStyle = gnd;
    ctx.beginPath();
    ctx.moveTo(0, 354);
    ctx.quadraticCurveTo(320, 330, W, 355);
    ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath();
    ctx.fill();

    // Moonlit cobblestone avenue with soft flagstone sheen
    var lane = ctx.createLinearGradient(0, 418, 0, H);
    lane.addColorStop(0, "rgba(132, 154, 224, 0.26)");
    lane.addColorStop(1, "rgba(74, 92, 158, 0.14)");
    ctx.fillStyle = lane;
    ctx.beginPath();
    ctx.moveTo(0, 424);
    ctx.quadraticCurveTo(320, 406, W, 426);
    ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath();
    ctx.fill();
    for (var nc = 0; nc < 20; nc++) {
      var ncx = r.range(18, W - 18), ncy = r.range(428, H - 8);
      ctx.strokeStyle = "rgba(176, 196, 255, 0.16)"; ctx.lineWidth = 1.2;
      ctx.beginPath(); ctx.ellipse(ncx, ncy, r.range(9, 16), r.range(3.2, 5.2), 0, 0, Math.PI * 2); ctx.stroke();
    }

    // Warm glowing firefly bokeh orbs drifting across the night town
    for (var ff = 0; ff < 14; ff++) {
      var fx = r.range(30, W - 30), fy = r.range(245, 445);
      var fg = ctx.createRadialGradient(fx, fy, 0.5, fx, fy, 9);
      fg.addColorStop(0, "rgba(255, 244, 152, 0.92)");
      fg.addColorStop(0.45, "rgba(255, 220, 108, 0.35)");
      fg.addColorStop(1, "rgba(255, 220, 108, 0)");
      ctx.fillStyle = fg;
      ctx.beginPath(); ctx.arc(fx, fy, 9, 0, Math.PI * 2); ctx.fill();
    }
  }

  function drawBackground(ctx, level) {
    // Separate deterministic RNG purely for background decoration so makeLevel RNG is untouched
    var bgRng = RNG.create(level.seed + 9091);
    switch (level.theme) {
      case "meadow":   drawMeadowBackground(ctx, level, bgRng); break;
      case "beach":    drawBeachBackground(ctx, level, bgRng); break;
      case "village":  drawVillageBackground(ctx, level, bgRng); break;
      case "forest":   drawForestBackground(ctx, level, bgRng); break;
      case "balloons": drawBalloonsBackground(ctx, level, bgRng); break;
      case "night":    drawNightBackground(ctx, level, bgRng); break;
      default:         drawMeadowBackground(ctx, level, bgRng); break;
    }
  }

  /* =========================================================================
     4. HIGH-CRAFT ILLUSTRATED ELEMENT PAINTERS
     ========================================================================= */

  function drawElement(ctx, el, level) {
    var s = el.s || 1, x = el.x, y = el.y;
    var ink = level.theme === "night" ? "#101630" : "#1d2440";
    ctx.save();
    ctx.translate(x, y);
    ctx.scale((el.flip ? -1 : 1) * s, s);
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = ink;
    ctx.lineJoin = "round";
    ctx.lineCap = "round";

    switch (el.type) {
      case "sun": {
        // Soft sunlit aura
        var aura = ctx.createRadialGradient(0, 0, 26, 0, 0, 68);
        aura.addColorStop(0, "rgba(255, 234, 128, 0.55)");
        aura.addColorStop(1, "rgba(255, 234, 128, 0)");
        ctx.fillStyle = aura;
        ctx.beginPath(); ctx.arc(0, 0, 68, 0, Math.PI * 2); ctx.fill();
        // Alternating long & short golden rays
        ctx.strokeStyle = shadeColor(el.c, -12);
        ctx.lineWidth = 5.5;
        for (var i = 0; i < 12; i++) {
          var a = i * Math.PI / 6;
          var rOuter = i % 2 === 0 ? 54 : 46;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * 38, Math.sin(a) * 38);
          ctx.lineTo(Math.cos(a) * rOuter, Math.sin(a) * rOuter);
          ctx.stroke();
        }
        // Shaded sun body
        var sg = ctx.createRadialGradient(-10, -12, 4, 0, 0, 35);
        sg.addColorStop(0, shadeColor(el.c, 22));
        sg.addColorStop(0.7, el.c);
        sg.addColorStop(1, shadeColor(el.c, -18));
        circle(ctx, 0, 0, 33, sg);
        ctx.strokeStyle = ink; ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.arc(0, 0, 33, 0, Math.PI * 2); ctx.stroke();
        // Rosy cheeks + cheerful face
        circle(ctx, -15, 2, 5, "rgba(255, 110, 110, 0.35)");
        circle(ctx, 15, 2, 5, "rgba(255, 110, 110, 0.35)");
        circle(ctx, -10, -6, 3.8, ink);
        circle(ctx, 10, -6, 3.8, ink);
        circle(ctx, -11.2, -7.2, 1.3, "#ffffff");
        circle(ctx, 8.8, -7.2, 1.3, "#ffffff");
        ctx.beginPath(); ctx.arc(0, 3, 11, Math.PI * 0.16, Math.PI * 0.84); ctx.stroke();
        break;
      }

      case "moon": {
        // Luminous moon halo
        var mg = ctx.createRadialGradient(-4, 0, 12, 0, 0, 62);
        mg.addColorStop(0, "rgba(250, 243, 198, 0.45)");
        mg.addColorStop(1, "rgba(250, 243, 198, 0)");
        ctx.fillStyle = mg;
        ctx.beginPath(); ctx.arc(0, 0, 62, 0, Math.PI * 2); ctx.fill();
        // True geometric crescent (no sky-color cutout artifact)
        ctx.save();
        ctx.beginPath();
        ctx.arc(0, 0, 32, 0.45, Math.PI * 1.72, false);
        ctx.arc(16, -9, 25, Math.PI * 1.44, 0.72, true);
        ctx.closePath();
        var moonFill = ctx.createLinearGradient(-28, -24, 24, 28);
        moonFill.addColorStop(0, shadeColor(el.c, 16));
        moonFill.addColorStop(0.6, el.c);
        moonFill.addColorStop(1, shadeColor(el.c, -16));
        ctx.fillStyle = moonFill;
        ctx.fill();
        ctx.strokeStyle = "rgba(255, 255, 255, 0.5)";
        ctx.lineWidth = 2;
        ctx.stroke();
        ctx.clip();
        circle(ctx, -15, 11, 5.5, "rgba(30, 36, 70, 0.16)");
        circle(ctx, -18, -8, 3.8, "rgba(30, 36, 70, 0.14)");
        circle(ctx, -4, 20, 3.2, "rgba(30, 36, 70, 0.13)");
        ctx.restore();
        break;
      }

      case "cloud": {
        var cTop = shadeColor(el.c, 12);
        var cBot = shadeColor(el.c, -14);
        var cg = ctx.createLinearGradient(0, -32, 0, 28);
        cg.addColorStop(0, cTop);
        cg.addColorStop(0.68, el.c);
        cg.addColorStop(1, cBot);
        ctx.fillStyle = cg;
        ctx.beginPath();
        ctx.arc(-28, 8, 20, Math.PI * 0.5, Math.PI * 1.6);
        ctx.arc(-6, -8, 26, Math.PI * 1.05, Math.PI * 1.9);
        ctx.arc(20, -2, 22, Math.PI * 1.2, Math.PI * 1.95);
        ctx.arc(32, 10, 17, Math.PI * 1.45, Math.PI * 0.5);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = level.theme === "night" ? "rgba(180,198,255,0.22)" : "rgba(29,36,64,0.22)";
        ctx.lineWidth = 2;
        ctx.stroke();
        // Soft sunlit highlight ridge
        ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
        ctx.beginPath();
        ctx.ellipse(-6, -16, 15, 7, -0.15, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case "star": {
        // Twinkling glow halo
        var stGlow = ctx.createRadialGradient(0, 0, 2, 0, 0, 24);
        stGlow.addColorStop(0, "rgba(255, 246, 180, 0.55)");
        stGlow.addColorStop(1, "rgba(255, 246, 180, 0)");
        ctx.fillStyle = stGlow;
        ctx.beginPath(); ctx.arc(0, 0, 24, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = el.c;
        ctx.beginPath();
        for (var j = 0; j < 10; j++) {
          var ang = -Math.PI / 2 + j * Math.PI / 5;
          var rad = j % 2 ? 6.5 : 16;
          var px = Math.cos(ang) * rad, py = Math.sin(ang) * rad;
          if (j === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        circle(ctx, 0, 0, 4, "rgba(255,255,255,0.85)");
        break;
      }

      case "bird": {
        // Asymmetric stylized flying bird so flip & color diffs are super crisp
        ctx.fillStyle = el.c;
        ctx.strokeStyle = ink;
        ctx.lineWidth = 2.2;
        // Back wing
        ctx.beginPath();
        ctx.moveTo(-2, -2);
        ctx.quadraticCurveTo(-15, -22, -26, -8);
        ctx.quadraticCurveTo(-14, -7, -6, 2);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        // Body + tail
        ctx.beginPath();
        ctx.ellipse(2, 2, 13, 7.5, -0.12, 0, Math.PI * 2);
        ctx.fill(); ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(-9, 3); ctx.lineTo(-22, 9); ctx.lineTo(-17, 1); ctx.closePath();
        ctx.fill(); ctx.stroke();
        // Front swept wing
        ctx.fillStyle = shadeColor(el.c, 16);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.quadraticCurveTo(10, -24, 24, -12);
        ctx.quadraticCurveTo(12, -6, 7, 3);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        // Beak + bright eye
        ctx.fillStyle = "#ffb340";
        ctx.beginPath(); ctx.moveTo(14, -1); ctx.lineTo(22, 1); ctx.lineTo(14, 4); ctx.closePath(); ctx.fill();
        circle(ctx, 10, -1, 2, "#ffffff");
        circle(ctx, 10.6, -1, 1, ink);
        break;
      }

      case "tree": {
        drawShadow(ctx, 0, 48, 30, 9, 0.22);
        if (level.theme === "forest") {
          // Tiered Alpine Evergreen Pine Tree
          ctx.fillStyle = "#6e472b";
          roundRect(ctx, -7, 16, 14, 34, 3);
          ctx.fill(); ctx.stroke();
          var tiers = [
            { y: 24, w: 38, h: 32, shade: -14 },
            { y: 2,  w: 32, h: 30, shade: -4 },
            { y: -18, w: 25, h: 28, shade: 8 },
            { y: -36, w: 17, h: 24, shade: 16 }
          ];
          tiers.forEach(function (t) {
            ctx.fillStyle = shadeColor(el.c, t.shade);
            ctx.beginPath();
            ctx.moveTo(0, t.y - t.h);
            ctx.lineTo(t.w, t.y);
            ctx.quadraticCurveTo(t.w * 0.45, t.y + 5, 0, t.y + 1);
            ctx.quadraticCurveTo(-t.w * 0.45, t.y + 5, -t.w, t.y);
            ctx.closePath();
            ctx.fill(); ctx.stroke();
            // Sunlit left snow/frost highlight edge
            ctx.fillStyle = "rgba(255,255,255,0.22)";
            ctx.beginPath();
            ctx.moveTo(0, t.y - t.h + 2);
            ctx.lineTo(-t.w * 0.72, t.y - 2);
            ctx.lineTo(-t.w * 0.15, t.y - 2);
            ctx.closePath();
            ctx.fill();
          });
        } else {
          // Layered Storybook Tree (Meadow Blossom / Autumn Maple / Night Oak)
          var trunkGrad = ctx.createLinearGradient(-8, 0, 8, 0);
          trunkGrad.addColorStop(0, "#9c683d");
          trunkGrad.addColorStop(1, "#664023");
          ctx.fillStyle = trunkGrad;
          ctx.beginPath();
          ctx.moveTo(-6, 8); ctx.lineTo(6, 8); ctx.lineTo(10, 49); ctx.lineTo(-10, 49); ctx.closePath();
          ctx.fill(); ctx.stroke();
          // Main shaded foliage silhouette
          var darkLeaf = shadeColor(el.c, -18);
          var lightLeaf = shadeColor(el.c, 16);
          ctx.fillStyle = darkLeaf;
          circle(ctx, -23, -1, 23, darkLeaf);
          circle(ctx, 23, -1, 23, darkLeaf);
          circle(ctx, 0, -26, 33, el.c);
          ctx.fillStyle = el.c;
          circle(ctx, -20, -5, 21, el.c);
          circle(ctx, 19, -5, 21, el.c);
          circle(ctx, 0, -28, 30, el.c);
          // Sunlit crown highlights
          circle(ctx, -10, -37, 15, lightLeaf);
          circle(ctx, -22, -13, 10, lightLeaf);
          // Crisp outer outline arcs
          ctx.strokeStyle = ink; ctx.lineWidth = 2.6;
          ctx.beginPath(); ctx.arc(0, -26, 33, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
          ctx.beginPath(); ctx.arc(-23, -2, 22, Math.PI * 0.55, Math.PI * 1.38); ctx.stroke();
          ctx.beginPath(); ctx.arc(23, -2, 22, Math.PI * 1.62, Math.PI * 0.45); ctx.stroke();
          // Theme-specific accents (blossoms in meadow/balloons, golden berries in autumn, moonlit dewdrops in night)
          if (level.theme === "village") {
            circle(ctx, -13, -26, 4.5, "#ffd166");
            circle(ctx, 15, -14, 4.5, "#ff7b54");
            circle(ctx, 3, -44, 4, "#fff1a8");
          } else if (level.theme === "night") {
            circle(ctx, -12, -28, 3.2, "#9be8ff");
            circle(ctx, 14, -14, 3.2, "#ffe484");
            circle(ctx, 2, -44, 2.8, "#c7b8ff");
          } else {
            circle(ctx, -14, -29, 4.6, "#ff6b81");
            circle(ctx, 16, -13, 4.6, "#ffd93d");
            circle(ctx, 2, -46, 4.4, "#ff8fab");
          }
        }
        break;
      }

      case "house": {
        drawShadow(ctx, 0, 56, 52, 10, 0.24);
        var wallColor = el.c;
        var roofColor = (el.c === el.c2) ? shadeColor(el.c2, -20) : el.c2;
        // Stone chimney + gentle smoke puff
        ctx.fillStyle = "#8d837a";
        roundRect(ctx, 22, -52, 14, 32, 2);
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#6e655d";
        ctx.fillRect(20, -54, 18, 5); ctx.strokeRect(20, -54, 18, 5);
        // Subtle chimney puff
        ctx.fillStyle = level.theme === "night" ? "rgba(210,220,255,0.28)" : "rgba(255,255,255,0.55)";
        circle(ctx, 31, -63, 5.5, null); ctx.fill();
        circle(ctx, 37, -72, 7.5, null); ctx.fill();

        // House wall with subtle vertical shading
        var wg = ctx.createLinearGradient(-44, -8, 44, 54);
        wg.addColorStop(0, shadeColor(wallColor, 10));
        wg.addColorStop(1, shadeColor(wallColor, -10));
        ctx.fillStyle = wg;
        roundRect(ctx, -43, -8, 86, 62, 4);
        ctx.fill(); ctx.stroke();

        // Stone foundation strip
        ctx.fillStyle = "rgba(45, 52, 78, 0.2)";
        ctx.fillRect(-43, 45, 86, 9);

        // Cozy timber beams in Autumn Village
        if (level.theme === "village") {
          ctx.strokeStyle = "rgba(110, 68, 38, 0.45)";
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(-42, 0); ctx.lineTo(42, 0);
          ctx.moveTo(-16, -8); ctx.lineTo(-16, 53);
          ctx.moveTo(16, -8); ctx.lineTo(16, 53);
          ctx.stroke();
          ctx.strokeStyle = ink; ctx.lineWidth = 2.6;
        }

        // Shaded pitched roof with eaves overhang
        var rg = ctx.createLinearGradient(0, -56, 0, -6);
        rg.addColorStop(0, shadeColor(roofColor, 14));
        rg.addColorStop(1, shadeColor(roofColor, -14));
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.moveTo(-54, -6); ctx.lineTo(0, -55); ctx.lineTo(54, -6); ctx.closePath();
        ctx.fill(); ctx.stroke();
        // Gable attic circular window
        circle(ctx, 0, -24, 7, level.theme === "night" ? "#ffe066" : "#bce8ff");
        ctx.stroke();

        // Arched wooden front door
        ctx.fillStyle = "#8a532d";
        ctx.beginPath();
        ctx.moveTo(-11, 54); ctx.lineTo(-11, 24);
        ctx.arc(0, 24, 11, Math.PI, 0);
        ctx.lineTo(11, 54); ctx.closePath();
        ctx.fill(); ctx.stroke();
        circle(ctx, 6, 37, 2.5, "#ffd93d");

        // Windows with warm night glow or sunlit panes + flower boxes
        var winCol = level.theme === "night" ? "#ffe066" : "#b8ecff";
        [-34, 16].forEach(function (wx) {
          if (level.theme === "night") {
            var halo = ctx.createRadialGradient(wx + 9, 15, 4, wx + 9, 15, 28);
            halo.addColorStop(0, "rgba(255, 224, 102, 0.45)");
            halo.addColorStop(1, "rgba(255, 224, 102, 0)");
            ctx.fillStyle = halo;
            ctx.beginPath(); ctx.arc(wx + 9, 15, 28, 0, Math.PI * 2); ctx.fill();
          }
          ctx.fillStyle = winCol;
          roundRect(ctx, wx, 6, 18, 18, 2);
          ctx.fill(); ctx.stroke();
          // Mullion crossbars
          ctx.beginPath();
          ctx.moveTo(wx + 9, 6); ctx.lineTo(wx + 9, 24);
          ctx.moveTo(wx, 15); ctx.lineTo(wx + 18, 15);
          ctx.stroke();
          // Window flowerbox sill
          ctx.fillStyle = "#a35d32";
          ctx.fillRect(wx - 2, 23, 22, 4);
        });
        break;
      }

      case "lamp": {
        drawShadow(ctx, 0, 45, 16, 5, 0.22);
        // Warm glow cone on night/village
        var cone = ctx.createRadialGradient(0, -32, 6, 0, -24, level.theme === "night" ? 56 : 30);
        cone.addColorStop(0, level.theme === "night" ? "rgba(255, 225, 105, 0.58)" : "rgba(255, 225, 105, 0.34)");
        cone.addColorStop(1, "rgba(255, 225, 105, 0)");
        ctx.fillStyle = cone;
        ctx.beginPath(); ctx.arc(0, -28, level.theme === "night" ? 56 : 30, 0, Math.PI * 2); ctx.fill();
        // Ornate wrought-iron post & pedestal
        ctx.fillStyle = "#2b3654";
        ctx.beginPath(); ctx.moveTo(-8, 45); ctx.lineTo(-4, 30); ctx.lineTo(4, 30); ctx.lineTo(8, 45); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.strokeStyle = "#2b3654"; ctx.lineWidth = 4.5;
        ctx.beginPath(); ctx.moveTo(0, 32); ctx.lineTo(0, -22); ctx.stroke();
        // Crossbar
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(-9, -18); ctx.lineTo(9, -18); ctx.stroke();
        // Lantern glass housing
        ctx.fillStyle = el.c;
        ctx.strokeStyle = ink; ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-9, -22); ctx.lineTo(-11, -38); ctx.lineTo(11, -38); ctx.lineTo(9, -22); ctx.closePath();
        ctx.fill(); ctx.stroke();
        // Lantern cap
        ctx.fillStyle = "#2b3654";
        ctx.beginPath(); ctx.moveTo(-14, -38); ctx.lineTo(0, -48); ctx.lineTo(14, -38); ctx.closePath();
        ctx.fill(); ctx.stroke();
        break;
      }

      case "boat": {
        // Subtle water ripple & reflection under hull
        ctx.fillStyle = "rgba(255, 255, 255, 0.42)";
        ctx.beginPath(); ctx.ellipse(0, 35, 44, 6, 0, 0, Math.PI * 2); ctx.fill();
        // Mast & pennant flag (asymmetric for crisp flip diff!)
        ctx.strokeStyle = "#7a4d28"; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(0, 12); ctx.lineTo(0, -50); ctx.stroke();
        ctx.fillStyle = el.c;
        ctx.beginPath(); ctx.moveTo(0, -50); ctx.lineTo(15, -45); ctx.lineTo(0, -40); ctx.closePath(); ctx.fill();
        // Main billowing white sail
        ctx.strokeStyle = ink; ctx.lineWidth = 2.4;
        ctx.fillStyle = "#fffdf7";
        ctx.beginPath();
        ctx.moveTo(3, -44);
        ctx.quadraticCurveTo(28, -22, 36, 7);
        ctx.lineTo(3, 7);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        // Front jib colored sail
        ctx.fillStyle = shadeColor(el.c, 12);
        ctx.beginPath();
        ctx.moveTo(-3, -36);
        ctx.quadraticCurveTo(-20, -14, -28, 7);
        ctx.lineTo(-3, 7);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        // Painted wooden hull with stripe & portholes
        var hg = ctx.createLinearGradient(0, 11, 0, 34);
        hg.addColorStop(0, el.c); hg.addColorStop(1, shadeColor(el.c, -20));
        ctx.fillStyle = hg;
        ctx.beginPath();
        ctx.moveTo(-45, 11); ctx.lineTo(45, 11); ctx.lineTo(32, 33); ctx.lineTo(-32, 33); ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.fillStyle = "rgba(255,255,255,0.85)";
        ctx.fillRect(-37, 17, 74, 4);
        circle(ctx, -16, 25, 3.2, "#fff5cc");
        circle(ctx, 0, 25, 3.2, "#fff5cc");
        circle(ctx, 16, 25, 3.2, "#fff5cc");
        break;
      }

      case "umbrella": {
        drawShadow(ctx, 12, 44, 34, 9, 0.22);
        // Angled wooden pole with curved handle detail (asymmetric for flip!)
        ctx.strokeStyle = "#8a5a33"; ctx.lineWidth = 4.5;
        ctx.beginPath(); ctx.moveTo(-2, -10); ctx.lineTo(10, 44); ctx.stroke();
        // Scalloped beach umbrella canopy
        ctx.strokeStyle = ink; ctx.lineWidth = 2.4;
        for (var k = 0; k < 5; k++) {
          ctx.fillStyle = k % 2 ? "#fffdf7" : el.c;
          var a0 = Math.PI + k * Math.PI / 5;
          var a1 = Math.PI + (k + 1) * Math.PI / 5;
          ctx.beginPath();
          ctx.moveTo(0, -38);
          ctx.arc(0, -4, 48, a0, a1);
          ctx.closePath();
          ctx.fill(); ctx.stroke();
        }
        // Top finial knob
        circle(ctx, 0, -40, 5.5, shadeColor(el.c, -10));
        ctx.stroke();
        break;
      }

      case "shell": {
        drawShadow(ctx, 0, 8, 17, 5, 0.16);
        var shg = ctx.createRadialGradient(-4, -4, 2, 0, 4, 19);
        shg.addColorStop(0, shadeColor(el.c, 22));
        shg.addColorStop(1, shadeColor(el.c, -12));
        ctx.fillStyle = shg;
        ctx.beginPath();
        ctx.arc(0, 6, 17, Math.PI, Math.PI * 2);
        ctx.lineTo(7, 10); ctx.lineTo(-7, 10);
        ctx.closePath();
        ctx.fill(); ctx.stroke();
        ctx.strokeStyle = "rgba(29, 36, 64, 0.35)"; ctx.lineWidth = 1.8;
        [-11, -5, 0, 5, 11].forEach(function (dx) {
          ctx.beginPath(); ctx.moveTo(0, 7); ctx.lineTo(dx, -9); ctx.stroke();
        });
        break;
      }

      case "balloon": {
        // Suspension cables & burner flame
        ctx.strokeStyle = "rgba(29, 36, 64, 0.65)"; ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.moveTo(-7, 36); ctx.lineTo(-8, 56);
        ctx.moveTo(7, 36); ctx.lineTo(8, 56);
        ctx.stroke();
        // Tiny warm burner flame
        circle(ctx, 0, 44, 4, "#ffb340");
        circle(ctx, 0, 44, 2, "#fff5b8");
        // Woven wicker basket
        ctx.fillStyle = "#b0743f";
        ctx.strokeStyle = ink; ctx.lineWidth = 2.2;
        roundRect(ctx, -10, 55, 20, 14, 3);
        ctx.fill(); ctx.stroke();
        ctx.strokeStyle = "rgba(60,34,14,0.45)"; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(-10, 62); ctx.lineTo(10, 62); ctx.stroke();

        // Hot-air balloon envelope (classic teardrop)
        var bg = ctx.createRadialGradient(-10, -12, 4, 0, 0, 38);
        bg.addColorStop(0, shadeColor(el.c, 22));
        bg.addColorStop(0.65, el.c);
        bg.addColorStop(1, shadeColor(el.c, -20));
        ctx.fillStyle = bg;
        ctx.strokeStyle = ink; ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(-10, 35);
        ctx.bezierCurveTo(-34, 16, -36, -34, 0, -36);
        ctx.bezierCurveTo(36, -34, 34, 16, 10, 35);
        ctx.closePath();
        ctx.fill();
        // Decorative center gore & golden band clipped inside envelope
        ctx.save();
        ctx.clip();
        ctx.fillStyle = "rgba(255, 255, 255, 0.48)";
        ctx.beginPath(); ctx.ellipse(0, -2, 12, 38, 0, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "rgba(255, 226, 102, 0.78)";
        ctx.fillRect(-36, -5, 72, 10);
        ctx.restore();
        // Crisp outline
        ctx.beginPath();
        ctx.moveTo(-10, 35);
        ctx.bezierCurveTo(-34, 16, -36, -34, 0, -36);
        ctx.bezierCurveTo(36, -34, 34, 16, 10, 35);
        ctx.closePath();
        ctx.stroke();
        // Skirt collar
        ctx.fillStyle = shadeColor(el.c, -18);
        roundRect(ctx, -10, 33, 20, 6, 2);
        ctx.fill(); ctx.stroke();
        break;
      }

      case "flower": {
        drawShadow(ctx, 0, 16, 9, 3.5, 0.16);
        // Stem + tiny leaves
        ctx.strokeStyle = level.theme === "night" ? "#3b7562" : "#267d41";
        ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(0, 16); ctx.quadraticCurveTo(2, 6, 0, -4); ctx.stroke();
        ctx.fillStyle = level.theme === "night" ? "#3b7562" : "#3ca856";
        ctx.beginPath(); ctx.ellipse(-6, 8, 5, 2.5, -0.5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(6, 6, 5, 2.5, 0.5, 0, Math.PI * 2); ctx.fill();
        // Crisp 5-petal blossom
        ctx.strokeStyle = "rgba(29, 36, 64, 0.45)"; ctx.lineWidth = 1.6;
        for (var p = 0; p < 5; p++) {
          var pa = p * Math.PI * 2 / 5 - Math.PI / 2;
          circle(ctx, Math.cos(pa) * 9, -8 + Math.sin(pa) * 9, 7.2, el.c);
          ctx.stroke();
        }
        circle(ctx, 0, -8, 5.5, "#ffd93d");
        ctx.stroke();
        circle(ctx, -1.5, -9.5, 1.8, "#fff8d6");
        break;
      }

      case "tuft": {
        var tuftCol = level.theme === "night" ? "#46629e"
          : (level.theme === "beach" ? "#6eb05d"
          : (level.theme === "village" ? "#a86c2c" : "#268c44"));
        ctx.strokeStyle = tuftCol;
        ctx.lineWidth = 3;
        [-9, -3, 3, 9].forEach(function (dx, idx) {
          ctx.beginPath();
          ctx.moveTo(dx, 12);
          ctx.quadraticCurveTo(dx * 1.35, -3, dx * 1.85, idx % 2 ? -14 : -10);
          ctx.stroke();
        });
        break;
      }

      case "butterfly": {
        // Subtle glow in night theme so luna butterflies pop
        if (level.theme === "night") {
          var bglow = ctx.createRadialGradient(0, 0, 2, 0, 0, 24);
          bglow.addColorStop(0, "rgba(255,255,255,0.28)");
          bglow.addColorStop(1, "rgba(255,255,255,0)");
          ctx.fillStyle = bglow;
          ctx.beginPath(); ctx.arc(0, 0, 24, 0, Math.PI * 2); ctx.fill();
        }
        // Slight asymmetric profile tilt so horizontal flip diff is obvious
        ctx.strokeStyle = ink; ctx.lineWidth = 2;
        ctx.fillStyle = el.c;
        // Upper wings
        ctx.beginPath(); ctx.ellipse(-12, -7, 13, 9, -0.55, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(14, -5, 15, 10, 0.45, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // Lower wings
        ctx.fillStyle = shadeColor(el.c, -12);
        ctx.beginPath(); ctx.ellipse(-9, 8, 9, 6.5, 0.5, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.beginPath(); ctx.ellipse(11, 9, 11, 7.5, -0.45, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        // Wing spots
        circle(ctx, 16, -6, 3.5, "rgba(255,255,255,0.75)");
        circle(ctx, -12, -7, 2.8, "rgba(255,255,255,0.65)");
        // Body + antennae
        ctx.fillStyle = ink;
        ctx.beginPath(); ctx.ellipse(1, 1, 3.6, 12, 0.12, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = ink; ctx.lineWidth = 1.6;
        ctx.beginPath();
        ctx.moveTo(2, -10); ctx.quadraticCurveTo(8, -19, 13, -17);
        ctx.moveTo(0, -10); ctx.quadraticCurveTo(-4, -18, -8, -16);
        ctx.stroke();
        break;
      }
    }
    ctx.restore();
  }

  /* =========================================================================
     5. SCENE MUTATION & CRISP HIDPI RENDERING
     ========================================================================= */

  function mutatedCopy(el, diff) {
    if (!diff) return el;
    var copy = {};
    for (var k in el) copy[k] = el[k];
    if (diff.kind === "color") {
      copy.c = diff.altColor;
      if (el.type === "house") copy.c2 = diff.altColor;
    } else if (diff.kind === "size") {
      copy.s = (el.s || 1) * 1.45;
    } else if (diff.kind === "flip") {
      copy.flip = true;
    }
    return copy;
  }

  function drawScene(ctx, scene, side) {
    var scaleX = ctx.canvas.width / W;
    var scaleY = ctx.canvas.height / H;
    ctx.save();
    ctx.scale(scaleX, scaleY);

    drawBackground(ctx, scene.level);
    var byEl = {};
    scene.diffs.forEach(function (d) { byEl[d.elId] = d; });
    var sorted = scene.elements.slice().sort(function (a, b) { return a.y - b.y; });
    sorted.forEach(function (el) {
      var diff = byEl[el.id];
      if (side === "right" && diff) {
        if (diff.kind === "missing") return;
        drawElement(ctx, mutatedCopy(el, diff), scene.level);
        if (diff.kind === "extra") {
          var twin = mutatedCopy(el, null);
          twin.x = el.x + 52; twin.y = el.y + 30; twin.s = (el.s || 1) * 0.85;
          drawElement(ctx, twin, scene.level);
        }
      } else {
        drawElement(ctx, el, scene.level);
      }
    });

    // Subtle illustrative edge vignette for depth & framed polish
    var vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.42, W / 2, H / 2, W * 0.72);
    vig.addColorStop(0, "rgba(0,0,0,0)");
    vig.addColorStop(1, scene.level.theme === "night" ? "rgba(6, 9, 26, 0.34)" : "rgba(29, 36, 64, 0.11)");
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, W, H);

    ctx.restore();
  }

  global.Scenes = { LEVELS: LEVELS, makeLevel: makeLevel, drawScene: drawScene, W: W, H: H };
})(window);
