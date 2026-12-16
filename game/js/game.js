/* game.js — Twin Worlds game loop: clicks, timer, score, combo UI, hints, levels.
   Difference hit-testing, tolerance, scoring, and penalty rules are unchanged. */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var leftCanvas = $("canvas-left"), rightCanvas = $("canvas-right");
  var fxLeft = $("fx-left"), fxRight = $("fx-right");
  var ghostLeft = $("ghost-left"), ghostRight = $("ghost-right");

  var state = {
    levelIndex: 0, scene: null, found: 0, score: 0, totalScore: 0,
    seconds: 0, timer: null, hints: 3, combo: 0, lastFindAt: 0,
    comboTimer: null, overlayTimer: null, mistakes: 0, playing: false, completed: {}
  };

  /* =========================================================================
     1. HUD, DIFFERENCE PIPS & COMBO DISPLAY
     ========================================================================= */

  function fmtTime(sec) {
    var m = Math.floor(sec / 60), s = sec % 60;
    return m + ":" + (s < 10 ? "0" : "") + s;
  }

  function setMessage(text, cls) {
    var el = $("message");
    el.textContent = text;
    el.className = "message" + (cls ? " " + cls : "");
  }

  function bumpEl(el) {
    if (!el) return;
    el.classList.remove("bump");
    void el.offsetWidth;
    el.classList.add("bump");
  }

  function renderDiffPips(justFoundIdx) {
    var box = $("diff-pips");
    if (!box || !state.scene) return;
    var total = state.scene.diffs.length;
    box.innerHTML = "";
    for (var i = 0; i < total; i++) {
      var pip = document.createElement("span");
      var isFound = i < state.found;
      pip.className = "diff-pip" + (isFound ? " found" : "") + (i === justFoundIdx ? " just-found" : "");
      pip.textContent = isFound ? "✓" : String(i + 1);
      pip.title = isFound ? "Found #" + (i + 1) : "Remaining difference #" + (i + 1);
      box.appendChild(pip);
    }
  }

  function updateComboUI(active) {
    var pill = $("hud-combo");
    var bar = $("combo-bar-fill");
    var txt = $("combo-text");
    clearTimeout(state.comboTimer);
    if (!pill || !bar || !txt) return;

    if (active && state.combo >= 1 && state.playing) {
      var mult = state.combo + 1;
      var bonus = state.combo * 25;
      txt.textContent = "🔥 " + mult + "× COMBO · +" + bonus;
      pill.classList.remove("hidden", "pop");
      bar.classList.remove("draining");
      void pill.offsetWidth;
      pill.classList.add("pop");
      bar.classList.add("draining");
      state.comboTimer = setTimeout(function () {
        pill.classList.add("hidden");
        bar.classList.remove("draining");
      }, 9000);
    } else {
      pill.classList.add("hidden");
      bar.classList.remove("draining");
    }
  }

  function updateHUD(withBump) {
    var total = state.scene ? state.scene.diffs.length : 0;
    var left = total - state.found;
    $("hud-level").textContent = (state.levelIndex + 1) + " / " + Scenes.LEVELS.length;
    $("hud-left").textContent = left;
    $("hud-found").textContent = state.found + " / " + total;
    $("hud-time").textContent = fmtTime(state.seconds);
    $("hud-score").textContent = state.totalScore + state.score;
    $("hint-count").textContent = "(" + state.hints + ")";
    $("btn-hint").disabled = state.hints <= 0 || !state.playing;
    $("progress-fill").style.width = total ? (state.found / total * 100) + "%" : "0%";

    var leftPill = $("banner-left-pill");
    if (leftPill) {
      $("banner-left-num").textContent = left;
      $("banner-left-word").textContent = left === 0
        ? "All found!"
        : (left === 1 ? "difference left" : "differences left");
      leftPill.classList.toggle("done", left === 0);
    }

    if (withBump) {
      bumpEl($("hud-left-card"));
      bumpEl($("hud-found-card"));
      bumpEl($("hud-score-card"));
    }
  }

  function renderPicker() {
    var nav = $("level-picker");
    nav.innerHTML = "";
    Scenes.LEVELS.forEach(function (lv, i) {
      var b = document.createElement("button");
      b.type = "button";
      b.textContent = (state.completed[i] ? "✓ " : "") + (i + 1) + ". " + lv.name;
      if (i === state.levelIndex) b.className = "current";
      else if (state.completed[i]) b.className = "done";
      b.addEventListener("click", function () { SoundFX.unlock(); SoundFX.click(); startLevel(i, true); });
      nav.appendChild(b);
    });
  }

  /* =========================================================================
     2. VISUAL FX: MARKERS, SPARKLE BURSTS, FLOATING SCORE & HINT BEACON
     ========================================================================= */

  function clearHintBeacons(diffId) {
    [fxLeft, fxRight].forEach(function (layer) {
      var nodes = layer.querySelectorAll(".hint-beacon");
      nodes.forEach(function (n) {
        if (diffId === undefined || Number(n.dataset.diffId) === diffId) n.remove();
      });
    });
  }

  function addMarker(diff, orderNum) {
    var pctX = diff.x / Scenes.W * 100 + "%";
    var pctY = diff.y / Scenes.H * 100 + "%";
    var sizePct = Math.max(58, diff.r * 1.75) / Scenes.W * 100 + "%";
    [fxLeft, fxRight].forEach(function (layer) {
      var m = document.createElement("div");
      m.className = "marker";
      m.style.width = sizePct;
      m.style.aspectRatio = "1";
      m.style.left = pctX;
      m.style.top = pctY;
      var badge = document.createElement("span");
      badge.className = "marker-badge";
      badge.textContent = "✓" + orderNum;
      m.appendChild(badge);
      layer.appendChild(m);
    });
  }

  function spawnHitBurst(diff, gained, combo) {
    var pctX = diff.x / Scenes.W * 100 + "%";
    var pctY = diff.y / Scenes.H * 100 + "%";
    var rippleW = Math.max(66, diff.r * 2.0) / Scenes.W * 100 + "%";
    var colors = combo >= 1
      ? ["#ffd93d", "#ff6b4a", "#ff3b6b", "#ffffff", "#10e5a2", "#ffb338"]
      : ["#10e5a2", "#ffd93d", "#ffffff", "#4cc9f0", "#ff5d73", "#7ee081"];

    [fxLeft, fxRight].forEach(function (layer) {
      // Expanding ripple ring
      var rip = document.createElement("div");
      rip.className = "hit-ripple";
      rip.style.width = rippleW;
      rip.style.aspectRatio = "1";
      rip.style.left = pctX;
      rip.style.top = pctY;
      layer.appendChild(rip);
      setTimeout(function () { rip.remove(); }, 650);

      // 8 radial sparkles
      for (var i = 0; i < 8; i++) {
        var sp = document.createElement("div");
        var ang = i * Math.PI / 4 + 0.2;
        var dist = 28 + (i % 2) * 14;
        sp.className = "sparkle";
        sp.style.left = pctX;
        sp.style.top = pctY;
        sp.style.setProperty("--dx", Math.round(Math.cos(ang) * dist) + "px");
        sp.style.setProperty("--dy", Math.round(Math.sin(ang) * dist) + "px");
        sp.style.setProperty("--sp-col", colors[i % colors.length]);
        layer.appendChild(sp);
        setTimeout((function (node) { return function () { node.remove(); }; })(sp), 660);
      }
    });

    // Floating score / combo toast on both boards (clamped away from edges)
    var toastX = Math.max(18, Math.min(82, diff.x / Scenes.W * 100)) + "%";
    var toastY = Math.max(12, Math.min(88, diff.y / Scenes.H * 100 - 4)) + "%";
    var label = combo >= 1
      ? "+" + gained + " · " + (combo + 1) + "× COMBO!"
      : "+" + gained + " pts";
    [fxLeft, fxRight].forEach(function (layer) {
      var t = document.createElement("div");
      t.className = "float-toast " + (combo >= 1 ? "combo" : "hit");
      t.textContent = label;
      t.style.left = toastX;
      t.style.top = toastY;
      layer.appendChild(t);
      setTimeout(function () { t.remove(); }, 1080);
    });
  }

  function addMiss(layer, x, y) {
    var pctX = x / Scenes.W * 100 + "%";
    var pctY = y / Scenes.H * 100 + "%";
    var m = document.createElement("div");
    m.className = "miss";
    m.textContent = "✕";
    m.style.left = pctX;
    m.style.top = pctY;
    layer.appendChild(m);
    setTimeout(function () { m.remove(); }, 720);

    var t = document.createElement("div");
    t.className = "float-toast miss-toast";
    t.textContent = "−25 pts · +5s";
    t.style.left = Math.max(16, Math.min(84, x / Scenes.W * 100)) + "%";
    t.style.top = Math.max(12, y / Scenes.H * 100 - 5) + "%";
    layer.appendChild(t);
    setTimeout(function () { t.remove(); }, 1020);
  }

  function spawnHintBeacon(diff) {
    clearHintBeacons();
    var pctX = diff.x / Scenes.W * 100 + "%";
    var pctY = diff.y / Scenes.H * 100 + "%";
    var sizePct = Math.max(94, diff.r * 2.45) / Scenes.W * 100 + "%";
    [fxLeft, fxRight].forEach(function (layer) {
      var beacon = document.createElement("div");
      beacon.className = "hint-beacon" + (diff.y < 115 ? " below" : "");
      beacon.dataset.diffId = String(diff.id);
      beacon.style.width = sizePct;
      beacon.style.aspectRatio = "1";
      beacon.style.left = pctX;
      beacon.style.top = pctY;

      var wave1 = document.createElement("span");
      wave1.className = "hint-beacon-wave";
      var wave2 = document.createElement("span");
      wave2.className = "hint-beacon-wave delay";
      var core = document.createElement("span");
      core.className = "hint-beacon-core";
      var tag = document.createElement("span");
      tag.className = "hint-beacon-tag";
      tag.textContent = "✨ Look here";

      beacon.appendChild(wave1);
      beacon.appendChild(wave2);
      beacon.appendChild(core);
      beacon.appendChild(tag);
      layer.appendChild(beacon);
      setTimeout(function () { beacon.remove(); }, 3350);
    });
  }

  function spawnConfetti() {
    var box = $("confetti-layer");
    if (!box) return;
    box.innerHTML = "";
    var colors = ["#ff3b6b", "#ffd93d", "#10d998", "#4cc9f0", "#c77dff", "#ff8a5c"];
    for (var i = 0; i < 42; i++) {
      var p = document.createElement("span");
      p.className = "confetti-piece";
      p.style.left = (Math.random() * 100).toFixed(1) + "%";
      p.style.background = colors[i % colors.length];
      p.style.animationDelay = (Math.random() * 0.45).toFixed(2) + "s";
      p.style.setProperty("--dur", (1.8 + Math.random() * 1.1).toFixed(2) + "s");
      p.style.setProperty("--drift", Math.round((Math.random() - 0.5) * 140) + "px");
      p.style.setProperty("--rot", Math.round(320 + Math.random() * 540) + "deg");
      box.appendChild(p);
    }
  }

  /* =========================================================================
     3. LEVEL LIFECYCLE & CLICK DETECTION (UNCHANGED HIT/SCORE LOGIC)
     ========================================================================= */

  function startLevel(index, keepTotal) {
    state.levelIndex = index;
    state.scene = Scenes.makeLevel(index);
    state.found = 0; state.score = 0; state.seconds = 0;
    state.hints = 3; state.combo = 0; state.lastFindAt = 0; state.mistakes = 0;
    state.playing = true;
    clearTimeout(state.overlayTimer);
    if (!keepTotal) state.totalScore = 0;
    document.body.setAttribute("data-theme", state.scene.theme);
    fxLeft.innerHTML = ""; fxRight.innerHTML = "";
    $("overlay").classList.add("hidden");
    $("level-title").textContent = "Level " + (index + 1) + " · " + state.scene.name;
    $("level-total").textContent = state.scene.diffs.length;
    Scenes.drawScene(leftCanvas.getContext("2d"), state.scene, "left");
    Scenes.drawScene(rightCanvas.getContext("2d"), state.scene, "right");
    setMessage("Find " + state.scene.diffs.length + " differences — " +
      (state.scene.diffs.length - state.found) + " still hiding. Click either picture!");
    clearInterval(state.timer);
    state.timer = setInterval(function () {
      if (state.playing) { state.seconds++; $("hud-time").textContent = fmtTime(state.seconds); }
    }, 1000);
    updateComboUI(false);
    renderDiffPips(-1);
    updateHUD(false);
    renderPicker();
  }

  function onBoardClick(canvas, layer) {
    return function (ev) {
      if (!state.playing) return;
      SoundFX.unlock();
      var rect = canvas.getBoundingClientRect();
      var x = (ev.clientX - rect.left) / rect.width * Scenes.W;
      var y = (ev.clientY - rect.top) / rect.height * Scenes.H;
      var hit = null, best = Infinity;
      state.scene.diffs.forEach(function (d) {
        if (d.found) return;
        var dx = d.x - x, dy = d.y - y, dist = Math.sqrt(dx * dx + dy * dy);
        var tol = d.kind === "extra" ? d.r + 34 : d.r + 12;
        if (dist <= tol && dist < best) { best = dist; hit = d; }
      });
      if (hit) {
        hit.found = true;
        state.found++;
        var now = Date.now();
        state.combo = (now - state.lastFindAt < 9000) ? state.combo + 1 : 0;
        state.lastFindAt = now;
        var gained = 100 + state.combo * 25;
        state.score += gained;
        clearHintBeacons(hit.id);
        addMarker(hit, state.found);
        spawnHitBurst(hit, gained, state.combo);
        SoundFX.found(state.combo);
        var left = state.scene.diffs.length - state.found;
        if (left > 0) {
          var comboTag = state.combo >= 1 ? " · 🔥 " + (state.combo + 1) + "× Combo!" : "";
          setMessage("✓ Found #" + state.found + " — that one " + hit.label + "! +" + gained + " pts" + comboTag +
            " · " + left + (left === 1 ? " difference" : " differences") + " left.", "good");
        }
        renderDiffPips(state.found - 1);
        updateComboUI(state.combo >= 1 && left > 0);
        updateHUD(true);
        if (left === 0) finishLevel();
      } else {
        state.mistakes++;
        state.combo = 0;
        state.seconds += 5;
        state.score = Math.max(0, state.score - 25);
        addMiss(layer, x, y);
        SoundFX.miss();
        var board = canvas.parentElement;
        board.classList.remove("shake", "miss-flash");
        void board.offsetWidth;
        board.classList.add("shake", "miss-flash");
        setTimeout(function () { board.classList.remove("miss-flash"); }, 420);
        updateComboUI(false);
        setMessage("✕ Not there! +5 seconds, −25 points. " +
          (state.scene.diffs.length - state.found) + " differences still hiding.", "bad");
        updateHUD(false);
      }
    };
  }

  function finishLevel() {
    state.playing = false;
    clearInterval(state.timer);
    updateComboUI(false);
    var timeBonus = Math.max(0, 300 - state.seconds * 2);
    state.score += timeBonus;
    state.totalScore += state.score;
    var levelScore = state.score;
    state.score = 0;
    state.completed[state.levelIndex] = true;
    SoundFX.win();
    updateHUD(false);
    renderPicker();
    var isLast = state.levelIndex >= Scenes.LEVELS.length - 1;
    $("card-emoji").textContent = isLast ? "👑" : "🏆";
    $("card-title").textContent = isLast ? "You beat Twin Worlds!" : "Level complete!";
    $("card-text").textContent = isLast
      ? "Every twin scene solved. Eagle eyes confirmed!"
      : "All " + state.scene.diffs.length + " differences found in " + state.scene.name + ".";
    $("card-stats").innerHTML =
      "<div><b>" + fmtTime(state.seconds) + "</b><span>Time</span></div>" +
      "<div><b>" + state.mistakes + "</b><span>Mistakes</span></div>" +
      "<div><b>+" + timeBonus + "</b><span>Time bonus</span></div>" +
      "<div><b>" + levelScore + "</b><span>Level score</span></div>" +
      "<div><b>" + state.totalScore + "</b><span>Total score</span></div>";
    $("btn-next").textContent = isLast ? "↻ Play again" : "Next level →";
    clearTimeout(state.overlayTimer);
    state.overlayTimer = setTimeout(function () {
      spawnConfetti();
      $("overlay").classList.remove("hidden");
    }, 650);
  }

  /* =========================================================================
     4. CONTROLS, MIRRORED HOVER AIM & KEYBOARD SHORTCUTS
     ========================================================================= */

  function triggerHint() {
    if (!state.playing || state.hints <= 0) return;
    SoundFX.unlock();
    var remaining = state.scene.diffs.filter(function (d) { return !d.found; });
    if (!remaining.length) return;
    var d = remaining[Math.floor(Math.random() * remaining.length)];
    state.hints--;
    state.score = Math.max(0, state.score - 50);
    SoundFX.hint();
    spawnHintBeacon(d);
    setMessage("💡 Hint used (−50 pts): look inside the glowing golden radar ring!", "");
    updateHUD(false);
  }

  function bindMirrorCursor(srcCanvas, targetGhost) {
    if (!srcCanvas || !targetGhost) return;
    srcCanvas.addEventListener("pointermove", function (ev) {
      if (!state.playing) { targetGhost.classList.remove("active"); return; }
      var rect = srcCanvas.getBoundingClientRect();
      var px = (ev.clientX - rect.left) / rect.width * 100;
      var py = (ev.clientY - rect.top) / rect.height * 100;
      targetGhost.style.left = px + "%";
      targetGhost.style.top = py + "%";
      targetGhost.classList.add("active");
    });
    srcCanvas.addEventListener("pointerleave", function () {
      targetGhost.classList.remove("active");
    });
  }

  $("btn-next").addEventListener("click", function () {
    SoundFX.click();
    var next = state.levelIndex + 1;
    if (next >= Scenes.LEVELS.length) { state.completed = {}; startLevel(0, false); }
    else startLevel(next, true);
  });
  $("btn-restart").addEventListener("click", function () {
    SoundFX.unlock(); SoundFX.click(); startLevel(state.levelIndex, true);
  });
  $("btn-sound").addEventListener("click", function () {
    var on = !SoundFX.isEnabled();
    SoundFX.setEnabled(on);
    this.textContent = on ? "🔊 Sound" : "🔇 Muted";
    this.setAttribute("aria-pressed", String(on));
    if (on) { SoundFX.unlock(); SoundFX.click(); }
  });
  $("btn-hint").addEventListener("click", triggerHint);

  document.addEventListener("keydown", function (ev) {
    if (ev.ctrlKey || ev.metaKey || ev.altKey) return;
    var key = ev.key.toLowerCase();
    if (key === "h") { triggerHint(); }
    else if (key === "r") { SoundFX.unlock(); SoundFX.click(); startLevel(state.levelIndex, true); }
    else if (key >= "1" && key <= String(Scenes.LEVELS.length)) {
      SoundFX.unlock(); SoundFX.click(); startLevel(Number(key) - 1, true);
    } else if ((key === "enter" || key === " ") && !$("overlay").classList.contains("hidden")) {
      ev.preventDefault();
      $("btn-next").click();
    }
  });

  bindMirrorCursor(leftCanvas, ghostRight);
  bindMirrorCursor(rightCanvas, ghostLeft);
  leftCanvas.addEventListener("click", onBoardClick(leftCanvas, fxLeft));
  rightCanvas.addEventListener("click", onBoardClick(rightCanvas, fxRight));

  startLevel(0, false);
})();
