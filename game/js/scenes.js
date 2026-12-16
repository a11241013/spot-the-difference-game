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
     3. SIX DISTINCT HANDCRAFTED THEME BACKGROUNDS
     ========================================================================= */

  function drawMeadowBackground(ctx, level, r) {
    drawSkyGradient(ctx, level.sky);
    // Warm golden horizon haze
    var haze = ctx.createRadialGradient(320, 310, 20, 320, 310, 360);
    haze.addColorStop(0, "rgba(255, 248, 204, 0.55)");
    haze.addColorStop(1, "rgba(255, 248, 204, 0)");
    ctx.fillStyle = haze;
    ctx.fillRect(0, 120, W, 240);

    // Distant pastel-blue mountain ridge
    ctx.fillStyle = "#8fc7e8";
    ctx.beginPath();
    ctx.moveTo(0, 315);
    ctx.quadraticCurveTo(110, 232, 230, 290);
    ctx.quadraticCurveTo(355, 215, 480, 282);
    ctx.quadraticCurveTo(570, 238, W, 295);
    ctx.lineTo(W, 360); ctx.lineTo(0, 360); ctx.closePath();
    ctx.fill();

    // Mid-distance lush sunlit hills
    var hill1 = ctx.createLinearGradient(0, 260, 0, 380);
    hill1.addColorStop(0, "#68c750"); hill1.addColorStop(1, "#3f9438");
    ctx.fillStyle = hill1;
    ctx.beginPath();
    ctx.moveTo(0, 330);
    ctx.bezierCurveTo(140, 265, 280, 285, 410, 332);
    ctx.bezierCurveTo(510, 272, 590, 282, W, 325);
    ctx.lineTo(W, 420); ctx.lineTo(0, 420); ctx.closePath();
    ctx.fill();

    // Charming distant red windmill on open sunlit center-left ridge
    ctx.save();
    ctx.translate(318, 258);
    ctx.fillStyle = "#d14b4b";
    ctx.strokeStyle = "rgba(42, 30, 36, 0.55)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-13, 22); ctx.lineTo(-8, -16); ctx.lineTo(8, -16); ctx.lineTo(13, 22); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#8a2c2c";
    ctx.beginPath(); ctx.arc(0, -16, 9, Math.PI, 0); ctx.fill(); ctx.stroke();
    ctx.fillStyle = "#fff4cf"; ctx.fillRect(-3.5, 4, 7, 10);
    ctx.strokeStyle = "#fff9ef"; ctx.lineWidth = 2.6;
    for (var b = 0; b < 4; b++) {
      var a = b * Math.PI / 2 + 0.42;
      ctx.beginPath(); ctx.moveTo(0, -13); ctx.lineTo(Math.cos(a) * 26, -13 + Math.sin(a) * 26); ctx.stroke();
    }
    circle(ctx, 0, -13, 3.2, "#ffd93d");
    ctx.restore();

    // Foreground meadow slope
    var meadow = ctx.createLinearGradient(0, 345, 0, H);
    meadow.addColorStop(0, "#8ae05e");
    meadow.addColorStop(0.55, "#69c447");
    meadow.addColorStop(1, "#4aa336");
    ctx.fillStyle = meadow;
    ctx.beginPath();
    ctx.moveTo(0, 360);
    ctx.quadraticCurveTo(320, 326, W, 362);
    ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath();
    ctx.fill();

    // Winding dirt country footpath
    ctx.save();
    var pathGrad = ctx.createLinearGradient(220, 345, 360, H);
    pathGrad.addColorStop(0, "#f5dfa6");
    pathGrad.addColorStop(1, "#dfba72");
    ctx.fillStyle = pathGrad;
    ctx.beginPath();
    ctx.moveTo(272, 344);
    ctx.bezierCurveTo(255, 385, 360, 415, 325, H);
    ctx.lineTo(405, H);
    ctx.bezierCurveTo(418, 415, 305, 382, 294, 344);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Wooden pasture fence along far hillside
    ctx.strokeStyle = "rgba(138, 90, 51, 0.72)";
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(395, 336); ctx.quadraticCurveTo(500, 325, 610, 342); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(395, 343); ctx.quadraticCurveTo(500, 332, 610, 349); ctx.stroke();
    for (var fx = 405; fx <= 605; fx += 24) {
      var fy = 332 + Math.sin((fx - 405) * 0.014) * 5;
      ctx.beginPath(); ctx.moveTo(fx, fy - 4); ctx.lineTo(fx, fy + 12); ctx.stroke();
    }

    // Soft dappled meadow patches & floating dandelion puffs
    for (var i = 0; i < 14; i++) {
      ctx.fillStyle = i % 2 ? "rgba(255,255,255,0.12)" : "rgba(42,115,38,0.12)";
      ctx.beginPath();
      ctx.ellipse(r.range(30, W - 30), r.range(375, H - 18), r.range(24, 60), r.range(6, 13), 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawBeachBackground(ctx, level, r) {
    drawSkyGradient(ctx, level.sky);
    // Warm tropical horizon glow
    var glow = ctx.createLinearGradient(0, 170, 0, 235);
    glow.addColorStop(0, "rgba(255,255,255,0)");
    glow.addColorStop(1, "rgba(255,250,224,0.65)");
    ctx.fillStyle = glow;
    ctx.fillRect(0, 170, W, 65);

    // Distant rocky island + red-and-white striped lighthouse
    ctx.fillStyle = "#5aa7b8";
    ctx.beginPath();
    ctx.moveTo(470, 222);
    ctx.quadraticCurveTo(535, 184, 608, 222);
    ctx.closePath();
    ctx.fill();
    ctx.save();
    ctx.translate(544, 198);
    ctx.fillStyle = "#ffffff";
    ctx.beginPath(); ctx.moveTo(-6, 4); ctx.lineTo(-4, -26); ctx.lineTo(4, -26); ctx.lineTo(6, 4); ctx.closePath(); ctx.fill();
    ctx.fillStyle = "#e84855";
    ctx.fillRect(-5, -18, 10, 6);
    ctx.fillRect(-5.5, -6, 11, 6);
    ctx.fillStyle = "#ffd93d"; ctx.fillRect(-3.5, -31, 7, 5);
    ctx.fillStyle = "#d62839";
    ctx.beginPath(); ctx.moveTo(-6, -31); ctx.lineTo(0, -39); ctx.lineTo(6, -31); ctx.closePath(); ctx.fill();
    ctx.restore();

    // Layered deep-to-turquoise ocean
    var sea = ctx.createLinearGradient(0, 215, 0, 336);
    sea.addColorStop(0, "#1081b8");
    sea.addColorStop(0.45, "#23b0df");
    sea.addColorStop(0.85, "#5ce0e6");
    sea.addColorStop(1, "#a8f3ef");
    ctx.fillStyle = sea;
    ctx.fillRect(0, 215, W, 125);

    // Sun shimmer track on water
    ctx.fillStyle = "rgba(255, 250, 200, 0.32)";
    for (var s = 0; s < 9; s++) {
      var sy = 224 + s * 11;
      var sw = 28 + s * 9;
      roundRect(ctx, 118 - sw / 2 + Math.sin(s) * 8, sy, sw, 4, 2);
      ctx.fill();
    }

    // Gentle ocean wave crests
    ctx.strokeStyle = "rgba(255, 255, 255, 0.65)";
    ctx.lineWidth = 2.5;
    ctx.lineCap = "round";
    for (var w = 0; w < 9; w++) {
      var wx = 34 + w * 74 + (w % 2) * 14;
      var wy = 244 + (w % 3) * 26;
      ctx.beginPath();
      ctx.moveTo(wx - 18, wy);
      ctx.quadraticCurveTo(wx, wy - 7, wx + 18, wy);
      ctx.stroke();
    }

    // Foaming curved shoreline
    ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
    ctx.beginPath();
    ctx.moveTo(0, 334);
    ctx.bezierCurveTo(160, 312, 330, 346, 490, 326);
    ctx.bezierCurveTo(560, 318, 610, 326, W, 332);
    ctx.lineTo(W, 355); ctx.lineTo(0, 355); ctx.closePath();
    ctx.fill();

    // Wet sand strip
    ctx.fillStyle = "#e8be74";
    ctx.beginPath();
    ctx.moveTo(0, 342);
    ctx.bezierCurveTo(160, 320, 330, 354, 490, 334);
    ctx.bezierCurveTo(560, 326, 610, 334, W, 340);
    ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath();
    ctx.fill();

    // Golden warm dry sand
    var sand = ctx.createLinearGradient(0, 345, 0, H);
    sand.addColorStop(0, "#ffe4a8");
    sand.addColorStop(0.55, "#f7cf80");
    sand.addColorStop(1, "#e7b663");
    ctx.fillStyle = sand;
    ctx.beginPath();
    ctx.moveTo(0, 358);
    ctx.bezierCurveTo(170, 338, 340, 368, 505, 348);
    ctx.quadraticCurveTo(585, 340, W, 354);
    ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath();
    ctx.fill();

    // Subtle sand ripples & pebbles
    for (var i = 0; i < 28; i++) {
      ctx.fillStyle = i % 2 ? "rgba(181,126,52,0.16)" : "rgba(255,255,255,0.28)";
      circle(ctx, r.range(18, W - 18), r.range(368, H - 14), r.range(1.5, 3.2), null);
      ctx.fill();
    }
  }

  function drawVillageBackground(ctx, level, r) {
    drawSkyGradient(ctx, level.sky);
    // Warm amber sunset bloom
    var sunGlow = ctx.createRadialGradient(320, 290, 20, 320, 290, 340);
    sunGlow.addColorStop(0, "rgba(255, 226, 158, 0.65)");
    sunGlow.addColorStop(1, "rgba(255, 180, 110, 0)");
    ctx.fillStyle = sunGlow;
    ctx.fillRect(0, 80, W, 280);

    // Distant hazy mauve-amber ridges
    ctx.fillStyle = "#c97a6b";
    ctx.beginPath();
    ctx.moveTo(0, 305);
    ctx.quadraticCurveTo(150, 232, 310, 284);
    ctx.quadraticCurveTo(475, 224, W, 288);
    ctx.lineTo(W, 360); ctx.lineTo(0, 360); ctx.closePath();
    ctx.fill();

    // Mid autumn rolling hills with burnt-orange & rust tones
    var hill = ctx.createLinearGradient(0, 275, 0, 375);
    hill.addColorStop(0, "#d4793b"); hill.addColorStop(1, "#a65224");
    ctx.fillStyle = hill;
    ctx.beginPath();
    ctx.moveTo(0, 336);
    ctx.bezierCurveTo(140, 272, 295, 295, 430, 332);
    ctx.bezierCurveTo(525, 280, 595, 290, W, 328);
    ctx.lineTo(W, 410); ctx.lineTo(0, 410); ctx.closePath();
    ctx.fill();

    // Distant village belltower silhouette on the hill
    ctx.save();
    ctx.fillStyle = "rgba(128, 56, 36, 0.55)";
    ctx.fillRect(306, 260, 14, 38);
    ctx.beginPath(); ctx.moveTo(303, 260); ctx.lineTo(313, 240); ctx.lineTo(323, 260); ctx.closePath(); ctx.fill();
    ctx.restore();

    // Golden autumn foreground meadow
    var gnd = ctx.createLinearGradient(0, 345, 0, H);
    gnd.addColorStop(0, "#e5a352");
    gnd.addColorStop(0.55, "#cf853a");
    gnd.addColorStop(1, "#ad6527");
    ctx.fillStyle = gnd;
    ctx.beginPath();
    ctx.moveTo(0, 355);
    ctx.quadraticCurveTo(320, 330, W, 356);
    ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath();
    ctx.fill();

    // Cobblestone village road across the lower foreground
    var road = ctx.createLinearGradient(0, 412, 0, H);
    road.addColorStop(0, "#c7b198"); road.addColorStop(1, "#9d8871");
    ctx.fillStyle = road;
    ctx.beginPath();
    ctx.moveTo(0, 422);
    ctx.quadraticCurveTo(320, 404, W, 426);
    ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath();
    ctx.fill();
    // Subtle cobblestone seams
    ctx.strokeStyle = "rgba(92, 72, 54, 0.28)";
    ctx.lineWidth = 1.5;
    for (var c = 0; c < 18; c++) {
      var cx = r.range(18, W - 18), cy = r.range(426, H - 8);
      ctx.beginPath(); ctx.ellipse(cx, cy, r.range(9, 16), r.range(3.5, 5.5), 0, 0, Math.PI * 2); ctx.stroke();
    }

    // Drifting golden/crimson autumn leaves in the air
    var leafCols = ["#f4a261", "#e76f51", "#e9c46a", "#d64550"];
    for (var lf = 0; lf < 14; lf++) {
      ctx.save();
      ctx.translate(r.range(24, W - 24), r.range(130, 395));
      ctx.rotate(r.range(0, Math.PI * 2));
      ctx.fillStyle = leafCols[lf % leafCols.length];
      ctx.globalAlpha = 0.65;
      ctx.beginPath(); ctx.ellipse(0, 0, 5, 2.5, 0, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }

  function drawForestBackground(ctx, level, r) {
    drawSkyGradient(ctx, level.sky);

    // Jagged snow-capped alpine mountain range
    var peaks = [
      { x: 95, y: 162, w: 190 },
      { x: 265, y: 128, w: 230 },
      { x: 455, y: 148, w: 220 },
      { x: 590, y: 178, w: 160 }
    ];
    peaks.forEach(function (p) {
      // Shaded right facet
      ctx.fillStyle = "#5c8ba0";
      ctx.beginPath();
      ctx.moveTo(p.x - p.w * 0.55, 315);
      ctx.lineTo(p.x, p.y);
      ctx.lineTo(p.x + p.w * 0.55, 315);
      ctx.closePath();
      ctx.fill();
      // Sunlit left facet
      ctx.fillStyle = "#7fb0c2";
      ctx.beginPath();
      ctx.moveTo(p.x - p.w * 0.55, 315);
      ctx.lineTo(p.x, p.y);
      ctx.lineTo(p.x + p.w * 0.06, 315);
      ctx.closePath();
      ctx.fill();
      // Crisp snow cap
      ctx.fillStyle = "#f4fbff";
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.w * 0.16, p.y + 44);
      ctx.lineTo(p.x - p.w * 0.04, p.y + 34);
      ctx.lineTo(p.x + p.w * 0.05, p.y + 46);
      ctx.lineTo(p.x + p.w * 0.16, p.y + 42);
      ctx.closePath();
      ctx.fill();
    });

    // Soft alpine valley mist
    var mist = ctx.createLinearGradient(0, 235, 0, 330);
    mist.addColorStop(0, "rgba(235, 252, 245, 0)");
    mist.addColorStop(1, "rgba(235, 252, 245, 0.72)");
    ctx.fillStyle = mist;
    ctx.fillRect(0, 235, W, 95);

    // Distant pine tree line silhouettes (atmospheric perspective)
    ctx.fillStyle = "#3c8570";
    ctx.beginPath();
    ctx.moveTo(0, 340);
    for (var tx = 0; tx <= W; tx += 22) {
      var th = 22 + Math.sin(tx * 0.09) * 10 + (tx % 44 === 0 ? 8 : 0);
      ctx.lineTo(tx + 11, 315 - th);
      ctx.lineTo(tx + 22, 315);
    }
    ctx.lineTo(W, 370); ctx.lineTo(0, 370); ctx.closePath();
    ctx.fill();

    // Rich mossy emerald forest floor
    var floor = ctx.createLinearGradient(0, 335, 0, H);
    floor.addColorStop(0, "#4ea864");
    floor.addColorStop(0.5, "#36854d");
    floor.addColorStop(1, "#226138");
    ctx.fillStyle = floor;
    ctx.beginPath();
    ctx.moveTo(0, 344);
    ctx.quadraticCurveTo(320, 318, W, 346);
    ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath();
    ctx.fill();

    // Shimmering winding alpine brook
    var stream = ctx.createLinearGradient(180, 345, 420, H);
    stream.addColorStop(0, "#8ae8f0");
    stream.addColorStop(0.5, "#42b8d4");
    stream.addColorStop(1, "#2686ad");
    ctx.fillStyle = stream;
    ctx.beginPath();
    ctx.moveTo(356, 336);
    ctx.bezierCurveTo(395, 376, 210, 412, 255, H);
    ctx.lineTo(352, H);
    ctx.bezierCurveTo(315, 418, 442, 378, 382, 336);
    ctx.closePath();
    ctx.fill();
    // Water sparkles
    ctx.strokeStyle = "rgba(255,255,255,0.65)";
    ctx.lineWidth = 2;
    ctx.lineCap = "round";
    [[355, 362, 18], [322, 392, 22], [295, 425, 24], [308, 456, 20]].forEach(function (sp) {
      ctx.beginPath(); ctx.moveTo(sp[0] - sp[2] / 2, sp[1]); ctx.lineTo(sp[0] + sp[2] / 2, sp[1]); ctx.stroke();
    });

    // Subtle diagonal forest sunbeams
    ctx.save();
    ctx.fillStyle = "rgba(255, 252, 214, 0.10)";
    for (var sb = 0; sb < 3; sb++) {
      ctx.beginPath();
      ctx.moveTo(60 + sb * 190, 0);
      ctx.lineTo(130 + sb * 190, 0);
      ctx.lineTo(250 + sb * 190, H);
      ctx.lineTo(160 + sb * 190, H);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  function drawBalloonsBackground(ctx, level, r) {
    drawSkyGradient(ctx, level.sky);

    // Radiant sunrise glow along the valley horizon
    var burst = ctx.createRadialGradient(320, 318, 12, 320, 318, 360);
    burst.addColorStop(0, "rgba(255, 245, 196, 0.85)");
    burst.addColorStop(0.5, "rgba(255, 212, 228, 0.35)");
    burst.addColorStop(1, "rgba(255, 212, 228, 0)");
    ctx.fillStyle = burst;
    ctx.fillRect(0, 60, W, 300);

    // Scenic pastel canyon mesas / valley amphitheater
    ctx.fillStyle = "#b497d6";
    ctx.beginPath();
    ctx.moveTo(0, 310);
    ctx.lineTo(55, 250); ctx.lineTo(140, 250); ctx.lineTo(190, 298);
    ctx.lineTo(435, 294); ctx.lineTo(485, 242); ctx.lineTo(585, 244); ctx.lineTo(W, 296);
    ctx.lineTo(W, 360); ctx.lineTo(0, 360); ctx.closePath();
    ctx.fill();

    // Tiny distant miniature hot-air balloons for depth & festival scale
    var miniBalloons = [
      { x: 184, y: 242, c: "#ff8fab", s: 0.45 },
      { x: 306, y: 232, c: "#ffd166", s: 0.40 },
      { x: 422, y: 246, c: "#4cc9f0", s: 0.42 },
      { x: 525, y: 215, c: "#c77dff", s: 0.36 }
    ];
    miniBalloons.forEach(function (mb) {
      ctx.save();
      ctx.globalAlpha = 0.72;
      ctx.translate(mb.x, mb.y);
      ctx.scale(mb.s, mb.s);
      ctx.fillStyle = mb.c;
      ctx.beginPath(); ctx.ellipse(0, 0, 18, 22, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "rgba(255,255,255,0.45)";
      ctx.beginPath(); ctx.ellipse(0, 0, 6, 22, 0, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = "#6c4a32";
      ctx.fillRect(-5, 27, 10, 7);
      ctx.restore();
    });

    // Mid green valley ridge
    var mid = ctx.createLinearGradient(0, 290, 0, 370);
    mid.addColorStop(0, "#66c470"); mid.addColorStop(1, "#3f944d");
    ctx.fillStyle = mid;
    ctx.beginPath();
    ctx.moveTo(0, 332);
    ctx.bezierCurveTo(160, 282, 320, 314, 480, 294);
    ctx.quadraticCurveTo(570, 284, W, 324);
    ctx.lineTo(W, 400); ctx.lineTo(0, 400); ctx.closePath();
    ctx.fill();

    // Two visible striped festival tents perched on the upper valley overlooks
    [[238, 290, "#ff5d73"], [404, 288, "#4cc9f0"]].forEach(function (t) {
      ctx.save();
      ctx.translate(t[0], t[1]);
      ctx.fillStyle = "#ffffff";
      ctx.strokeStyle = "rgba(29, 36, 64, 0.45)";
      ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.moveTo(-20, 14); ctx.lineTo(0, -12); ctx.lineTo(20, 14); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.fillStyle = t[2];
      ctx.beginPath(); ctx.moveTo(-20, 14); ctx.lineTo(0, -12); ctx.lineTo(-4, 14); ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.moveTo(6, 14); ctx.lineTo(0, -12); ctx.lineTo(20, 14); ctx.closePath(); ctx.fill();
      ctx.fillStyle = "#ffd93d";
      ctx.beginPath(); ctx.moveTo(0, -12); ctx.lineTo(0, -20); ctx.lineTo(8, -16); ctx.lineTo(0, -13); ctx.closePath(); ctx.fill();
      ctx.restore();
    });

    // Festival meadow foreground
    var gnd = ctx.createLinearGradient(0, 340, 0, H);
    gnd.addColorStop(0, "#8ee085");
    gnd.addColorStop(0.6, "#66c263");
    gnd.addColorStop(1, "#459e4c");
    ctx.fillStyle = gnd;
    ctx.beginPath();
    ctx.moveTo(0, 354);
    ctx.quadraticCurveTo(320, 324, W, 354);
    ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath();
    ctx.fill();

    // Festive colorful bunting pennants strung clearly between the overlook tents
    var flags = ["#ff5d73", "#ffd166", "#12b5a5", "#4cc9f0", "#c77dff"];
    ctx.strokeStyle = "rgba(29, 36, 64, 0.45)";
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(238, 276);
    ctx.quadraticCurveTo(321, 304, 404, 274);
    ctx.stroke();
    for (var fi = 0; fi < 11; fi++) {
      var u = (fi + 0.5) / 11;
      var bx = 238 + (404 - 238) * u;
      var by = (1 - u) * (1 - u) * 276 + 2 * (1 - u) * u * 304 + u * u * 274;
      ctx.fillStyle = flags[fi % flags.length];
      ctx.beginPath();
      ctx.moveTo(bx - 5, by); ctx.lineTo(bx + 5, by); ctx.lineTo(bx, by + 11); ctx.closePath();
      ctx.fill();
    }
  }

  function drawNightBackground(ctx, level, r) {
    drawSkyGradient(ctx, level.sky);

    // Subtle luminous aurora ribbon across upper midnight sky
    ctx.save();
    var aurora = ctx.createLinearGradient(40, 40, 560, 175);
    aurora.addColorStop(0, "rgba(45, 226, 200, 0)");
    aurora.addColorStop(0.32, "rgba(45, 226, 200, 0.22)");
    aurora.addColorStop(0.65, "rgba(155, 114, 255, 0.24)");
    aurora.addColorStop(1, "rgba(155, 114, 255, 0)");
    ctx.fillStyle = aurora;
    ctx.beginPath();
    ctx.moveTo(0, 130);
    ctx.bezierCurveTo(160, 40, 340, 175, W, 62);
    ctx.lineTo(W, 138);
    ctx.bezierCurveTo(350, 232, 165, 118, 0, 190);
    ctx.closePath();
    ctx.fill();
    ctx.restore();

    // Faint Milky Way dust specks (tiny background points, distinct from large diff stars)
    ctx.fillStyle = "rgba(255, 255, 255, 0.35)";
    for (var d = 0; d < 42; d++) {
      circle(ctx, r.range(10, W - 10), r.range(10, 240), r.range(0.7, 1.4), null);
      ctx.fill();
    }

    // Moonlit distant mountain range
    ctx.fillStyle = "#192045";
    ctx.beginPath();
    ctx.moveTo(0, 312);
    ctx.quadraticCurveTo(130, 232, 265, 290);
    ctx.quadraticCurveTo(420, 218, W, 286);
    ctx.lineTo(W, 360); ctx.lineTo(0, 360); ctx.closePath();
    ctx.fill();

    // Distant hilltop clocktower silhouette with glowing clockface
    ctx.save();
    ctx.fillStyle = "#141a38";
    ctx.fillRect(300, 246, 20, 54);
    ctx.beginPath(); ctx.moveTo(296, 246); ctx.lineTo(310, 220); ctx.lineTo(324, 246); ctx.closePath(); ctx.fill();
    circle(ctx, 310, 260, 4.5, "#ffe484");
    ctx.restore();

    // Night rolling hills
    ctx.fillStyle = "#1c244a";
    ctx.beginPath();
    ctx.moveTo(0, 336);
    ctx.bezierCurveTo(150, 285, 310, 304, 460, 334);
    ctx.quadraticCurveTo(560, 298, W, 326);
    ctx.lineTo(W, 400); ctx.lineTo(0, 400); ctx.closePath();
    ctx.fill();

    // Deep indigo town square ground
    var gnd = ctx.createLinearGradient(0, 345, 0, H);
    gnd.addColorStop(0, "#26315e");
    gnd.addColorStop(0.55, "#1d264d");
    gnd.addColorStop(1, "#131936");
    ctx.fillStyle = gnd;
    ctx.beginPath();
    ctx.moveTo(0, 355);
    ctx.quadraticCurveTo(320, 330, W, 355);
    ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath();
    ctx.fill();

    // Moonlit cobblestone lane
    ctx.fillStyle = "rgba(116, 134, 196, 0.22)";
    ctx.beginPath();
    ctx.moveTo(0, 424);
    ctx.quadraticCurveTo(320, 406, W, 426);
    ctx.lineTo(W, H); ctx.lineTo(0, H); ctx.closePath();
    ctx.fill();

    // Warm glowing firefly specks along the night town
    for (var ff = 0; ff < 10; ff++) {
      var fx = r.range(35, W - 35), fy = r.range(260, 445);
      var fg = ctx.createRadialGradient(fx, fy, 0.5, fx, fy, 7);
      fg.addColorStop(0, "rgba(255, 240, 140, 0.85)");
      fg.addColorStop(1, "rgba(255, 240, 140, 0)");
      ctx.fillStyle = fg;
      ctx.beginPath(); ctx.arc(fx, fy, 7, 0, Math.PI * 2); ctx.fill();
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
