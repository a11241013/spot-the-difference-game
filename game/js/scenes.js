/* scenes.js — procedural twin scenes: one element list, right side mutated.
   Every difference is a real element change (color / missing / extra / size /
   flipped), so what you click is exactly what changed. */
(function (global) {
  "use strict";
  var W = 640, H = 480;

  var LEVELS = [
    { name: "Sunny Meadow", seed: 1101, diffs: 5, theme: "meadow",
      sky: ["#8fd8ff", "#dff6ff"], ground: "#7ed957", ground2: "#57b93c", sun: "#ffd93d" },
    { name: "Seaside Day", seed: 2202, diffs: 6, theme: "beach",
      sky: ["#7cc7ff", "#e6fbff"], ground: "#ffe3a3", ground2: "#f6c96b", sun: "#ffcf3f", sea: "#2fb9e8" },
    { name: "Autumn Village", seed: 3303, diffs: 7, theme: "village",
      sky: ["#ffb37c", "#ffe9c9"], ground: "#e8a558", ground2: "#c97f35", sun: "#ff9a3d" },
    { name: "Pine Forest", seed: 4404, diffs: 8, theme: "forest",
      sky: ["#a8e6cf", "#f2fff6"], ground: "#4fae62", ground2: "#2f7d45", sun: "#fff3a6" },
    { name: "Balloon Festival", seed: 5505, diffs: 9, theme: "balloons",
      sky: ["#9db8ff", "#ffe3f1"], ground: "#8fe388", ground2: "#5cb85c", sun: "#ffe066" },
    { name: "Starry Night Town", seed: 6606, diffs: 10, theme: "night",
      sky: ["#1b2350", "#3d3a7a"], ground: "#2c355e", ground2: "#1e2547", sun: "#f6f1d3" }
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

  function buildElements(level, r) {
    var els = [];
    var horizon = level.theme === "beach" ? 300 : 330;
    // sky objects
    var i, x, y;
    for (i = 0; i < 5; i++) els.push({ type: "cloud", x: r.range(60, W - 60), y: r.range(45, 150), s: r.range(0.7, 1.25), c: level.theme === "night" ? "#3a4170" : "#ffffff" });
    if (level.theme === "night") {
      for (i = 0; i < 26; i++) els.push({ type: "star", x: r.range(20, W - 20), y: r.range(18, 250), s: r.range(0.6, 1.3), c: r.pick(PALETTES.star) });
      els.push({ type: "moon", x: 545, y: 78, s: 1, c: "#f6f1d3" });
    } else {
      els.push({ type: "sun", x: r.pick([88, 552]), y: 80, s: 1, c: level.sun });
      for (i = 0; i < 4; i++) els.push({ type: "bird", x: r.range(80, W - 80), y: r.range(60, 190), s: r.range(0.8, 1.2), c: "#33415c" });
    }
    // theme features
    if (level.theme === "meadow" || level.theme === "forest" || level.theme === "balloons") {
      for (i = 0; i < 7; i++) els.push({ type: "tree", x: 45 + i * 92 + r.range(-16, 16), y: horizon + r.range(-6, 46), s: r.range(0.85, 1.35), c: r.pick(PALETTES.tree) });
    }
    if (level.theme === "village" || level.theme === "night") {
      for (i = 0; i < 4; i++) els.push({ type: "house", x: 92 + i * 152 + r.range(-12, 12), y: horizon + 58, s: r.range(0.9, 1.15), c: r.pick(PALETTES.house), c2: r.pick(PALETTES.roof) });
      for (i = 0; i < 3; i++) els.push({ type: "tree", x: 60 + i * 250 + r.range(-20, 20), y: horizon + r.range(0, 30), s: r.range(0.8, 1.1), c: r.pick(PALETTES.tree) });
      for (i = 0; i < 4; i++) els.push({ type: "lamp", x: 130 + i * 135, y: horizon + 118, s: 1, c: "#ffd93d" });
    }
    if (level.theme === "beach") {
      for (i = 0; i < 3; i++) els.push({ type: "boat", x: 120 + i * 200 + r.range(-30, 30), y: r.range(238, 282), s: r.range(0.85, 1.2), c: r.pick(PALETTES.boat) });
      for (i = 0; i < 3; i++) els.push({ type: "umbrella", x: 110 + i * 205 + r.range(-25, 25), y: r.range(368, 415), s: r.range(0.9, 1.2), c: r.pick(PALETTES.balloon) });
      for (i = 0; i < 6; i++) els.push({ type: "shell", x: r.range(40, W - 40), y: r.range(395, 458), s: r.range(0.8, 1.2), c: r.pick(["#ffb3c6", "#ffd6a5", "#caffbf", "#ffffff"]) });
    }
    if (level.theme === "balloons") {
      for (i = 0; i < 7; i++) els.push({ type: "balloon", x: 62 + i * 86 + r.range(-18, 18), y: r.range(82, 215), s: r.range(0.8, 1.25), c: r.pick(PALETTES.balloon) });
    }
    // ground scatter (flowers / grass tufts / stones) — great hiding spots
    for (i = 0; i < 22; i++) {
      els.push({ type: r.chance(0.62) ? "flower" : "tuft",
        x: r.range(26, W - 26), y: r.range(horizon + 42, H - 22),
        s: r.range(0.75, 1.25), c: r.pick(PALETTES.flower) });
    }
    for (i = 0; i < 5; i++) els.push({ type: "butterfly", x: r.range(50, W - 50), y: r.range(190, 330), s: r.range(0.8, 1.15), c: r.pick(PALETTES.balloon) });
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

  /* ---------- drawing ---------- */
  function circle(ctx, x, y, r, fill) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
  }
  function drawBackground(ctx, level) {
    var g = ctx.createLinearGradient(0, 0, 0, H);
    g.addColorStop(0, level.sky[0]); g.addColorStop(1, level.sky[1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    var horizon = level.theme === "beach" ? 300 : 330;
    if (level.theme === "beach") {
      var sea = ctx.createLinearGradient(0, 215, 0, horizon + 30);
      sea.addColorStop(0, "#57ccf2"); sea.addColorStop(1, level.sea);
      ctx.fillStyle = sea; ctx.fillRect(0, 215, W, horizon - 185);
      ctx.strokeStyle = "rgba(255,255,255,.75)"; ctx.lineWidth = 3;
      for (var i = 0; i < 7; i++) {
        ctx.beginPath();
        ctx.arc(50 + i * 92, 258 + (i % 3) * 22, 26, Math.PI * 0.15, Math.PI * 0.85);
        ctx.stroke();
      }
    }
    // rolling hills
    ctx.fillStyle = level.ground2;
    ctx.beginPath(); ctx.ellipse(120, horizon + 130, 360, 150, 0, Math.PI, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.ellipse(540, horizon + 140, 380, 160, 0, Math.PI, Math.PI * 2); ctx.fill();
    ctx.fillStyle = level.ground;
    ctx.fillRect(0, horizon + 62, W, H - horizon);
    ctx.beginPath(); ctx.ellipse(320, horizon + 66, 430, 58, 0, 0, Math.PI * 2); ctx.fill();
    if (level.theme === "night") {
      ctx.fillStyle = "rgba(255,217,61,.10)";
      ctx.fillRect(0, horizon + 62, W, H - horizon);
    }
  }

  function drawElement(ctx, el, level) {
    var s = el.s || 1, x = el.x, y = el.y;
    ctx.save(); ctx.translate(x, y); ctx.scale((el.flip ? -1 : 1) * s, s);
    ctx.lineWidth = 3; ctx.strokeStyle = "rgba(29,36,64,.55)"; ctx.lineJoin = "round";
    switch (el.type) {
      case "sun":
        ctx.strokeStyle = "#ffb340"; ctx.lineWidth = 6; ctx.lineCap = "round";
        for (var i = 0; i < 8; i++) {
          var a = i * Math.PI / 4;
          ctx.beginPath();
          ctx.moveTo(Math.cos(a) * 40, Math.sin(a) * 40);
          ctx.lineTo(Math.cos(a) * 54, Math.sin(a) * 54); ctx.stroke();
        }
        circle(ctx, 0, 0, 34, el.c); ctx.strokeStyle = "rgba(29,36,64,.4)"; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(0, 0, 34, 0, Math.PI * 2); ctx.stroke();
        circle(ctx, -11, -6, 4, "#1d2440"); circle(ctx, 11, -6, 4, "#1d2440");
        ctx.beginPath(); ctx.arc(0, 4, 13, Math.PI * 0.15, Math.PI * 0.85); ctx.stroke();
        break;
      case "moon":
        circle(ctx, 0, 0, 32, el.c);
        circle(ctx, 15, -9, 27, level.sky[0]);
        circle(ctx, -14, 10, 5, "rgba(29,36,64,.18)"); circle(ctx, -6, -16, 4, "rgba(29,36,64,.18)");
        break;
      case "cloud":
        ctx.fillStyle = el.c;
        [[-30, 8, 22], [0, -6, 30], [30, 8, 23], [0, 12, 27]].forEach(function (p) {
          ctx.beginPath(); ctx.arc(p[0], p[1], p[2], 0, Math.PI * 2); ctx.fill();
        });
        break;
      case "star":
        ctx.fillStyle = el.c; ctx.beginPath();
        for (var j = 0; j < 10; j++) {
          var ang = -Math.PI / 2 + j * Math.PI / 5, rad = j % 2 ? 7 : 16;
          var px = Math.cos(ang) * rad, py = Math.sin(ang) * rad;
          if (j === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
        }
        ctx.closePath(); ctx.fill();
        break;
      case "bird":
        ctx.strokeStyle = el.c; ctx.lineWidth = 4; ctx.lineCap = "round";
        ctx.beginPath(); ctx.arc(-13, 0, 13, Math.PI * 1.15, Math.PI * 1.95); ctx.stroke();
        ctx.beginPath(); ctx.arc(13, 0, 13, Math.PI * 1.05, Math.PI * 1.85); ctx.stroke();
        break;
      case "tree":
        ctx.fillStyle = "#8a5a33"; ctx.fillRect(-6, 8, 12, 42);
        circle(ctx, 0, -26, 34, el.c); circle(ctx, -26, -4, 24, el.c); circle(ctx, 26, -4, 24, el.c);
        circle(ctx, -14, -30, 5, "#ff5d73"); circle(ctx, 16, -14, 5, "#ffd93d"); circle(ctx, 2, -48, 5, "#ff5d73");
        break;
      case "house":
        ctx.fillStyle = el.c; ctx.fillRect(-42, -8, 84, 62); ctx.strokeRect(-42, -8, 84, 62);
        ctx.fillStyle = el.c2; ctx.beginPath();
        ctx.moveTo(-52, -8); ctx.lineTo(0, -52); ctx.lineTo(52, -8); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "#8a5a33"; ctx.fillRect(-11, 18, 22, 36);
        circle(ctx, 6, 37, 3, "#ffd93d");
        ctx.fillStyle = level.theme === "night" ? "#ffd93d" : "#bfe8ff";
        ctx.fillRect(-34, 6, 18, 18); ctx.strokeRect(-34, 6, 18, 18);
        ctx.fillRect(17, 6, 18, 18); ctx.strokeRect(17, 6, 18, 18);
        ctx.fillStyle = "#9b9186"; ctx.fillRect(24, -48, 13, 26);
        break;
      case "lamp":
        ctx.strokeStyle = "#33415c"; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(0, 44); ctx.lineTo(0, -26); ctx.stroke();
        circle(ctx, 0, -34, 15, "rgba(255,217,61,.35)");
        circle(ctx, 0, -34, 9, el.c);
        break;
      case "boat":
        ctx.fillStyle = el.c; ctx.beginPath();
        ctx.moveTo(-44, 12); ctx.lineTo(44, 12); ctx.lineTo(30, 34); ctx.lineTo(-30, 34);
        ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = "#8a5a33"; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(0, 12); ctx.lineTo(0, -46); ctx.stroke();
        ctx.fillStyle = "#ffffff"; ctx.beginPath();
        ctx.moveTo(3, -44); ctx.lineTo(3, 6); ctx.lineTo(34, 6); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.fillStyle = el.c; ctx.beginPath();
        ctx.moveTo(-3, -36); ctx.lineTo(-3, 6); ctx.lineTo(-26, 6); ctx.closePath(); ctx.fill();
        break;
      case "umbrella":
        ctx.strokeStyle = "#8a5a33"; ctx.lineWidth = 4;
        ctx.beginPath(); ctx.moveTo(0, -8); ctx.lineTo(6, 44); ctx.stroke();
        for (var k = 0; k < 4; k++) {
          ctx.fillStyle = k % 2 ? "#ffffff" : el.c;
          ctx.beginPath(); ctx.moveTo(0, -34);
          ctx.arc(0, -6, 46, Math.PI + k * Math.PI / 4, Math.PI + (k + 1) * Math.PI / 4);
          ctx.closePath(); ctx.fill();
        }
        circle(ctx, 0, -36, 5, el.c);
        break;
      case "shell":
        ctx.fillStyle = el.c; ctx.beginPath();
        ctx.arc(0, 6, 17, Math.PI, Math.PI * 2); ctx.closePath(); ctx.fill(); ctx.stroke();
        ctx.strokeStyle = "rgba(29,36,64,.35)"; ctx.lineWidth = 2;
        [-11, 0, 11].forEach(function (dx) {
          ctx.beginPath(); ctx.moveTo(0, 6); ctx.lineTo(dx, -9); ctx.stroke();
        });
        break;
      case "balloon":
        ctx.strokeStyle = "rgba(29,36,64,.6)"; ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(0, 34); ctx.quadraticCurveTo(8, 52, 0, 68); ctx.stroke();
        ctx.fillStyle = "#8a5a33"; ctx.fillRect(-9, 66, 18, 13);
        ctx.fillStyle = el.c; ctx.beginPath(); ctx.ellipse(0, 0, 30, 36, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = "rgba(255,255,255,.55)"; ctx.beginPath();
        ctx.ellipse(0, 0, 11, 36, 0, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.moveTo(-6, 34); ctx.lineTo(6, 34); ctx.lineTo(0, 44); ctx.closePath();
        ctx.fillStyle = el.c; ctx.fill();
        break;
      case "flower":
        ctx.strokeStyle = "#2f7d45"; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.moveTo(0, 16); ctx.lineTo(0, 0); ctx.stroke();
        for (var p = 0; p < 5; p++) {
          var pa = p * Math.PI * 2 / 5 - Math.PI / 2;
          circle(ctx, Math.cos(pa) * 9, -8 + Math.sin(pa) * 9, 7.5, el.c);
        }
        circle(ctx, 0, -8, 5.5, "#ffd93d");
        break;
      case "tuft":
        ctx.strokeStyle = level.theme === "night" ? "#4a5aa0" : "#2f9e44"; ctx.lineWidth = 3; ctx.lineCap = "round";
        [-9, -3, 3, 9].forEach(function (dx) {
          ctx.beginPath(); ctx.moveTo(dx, 12);
          ctx.quadraticCurveTo(dx * 1.4, -4, dx * 1.9, -13); ctx.stroke();
        });
        break;
      case "butterfly":
        ctx.fillStyle = el.c;
        ctx.beginPath(); ctx.ellipse(-13, -6, 14, 9, -0.6, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(13, -6, 14, 9, 0.6, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(-11, 8, 11, 7, 0.5, 0, Math.PI * 2); ctx.fill();
        ctx.beginPath(); ctx.ellipse(11, 8, 11, 7, -0.5, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = "#1d2440"; ctx.beginPath(); ctx.ellipse(0, 0, 4, 13, 0, 0, Math.PI * 2); ctx.fill();
        break;
    }
    ctx.restore();
  }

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
  }

  global.Scenes = { LEVELS: LEVELS, makeLevel: makeLevel, drawScene: drawScene, W: W, H: H };
})(window);
