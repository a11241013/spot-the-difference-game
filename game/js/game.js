/* game.js — Twin Worlds game loop: clicks, timer, score, hints, levels */
(function () {
  "use strict";
  var $ = function (id) { return document.getElementById(id); };
  var leftCanvas = $("canvas-left"), rightCanvas = $("canvas-right");
  var fxLeft = $("fx-left"), fxRight = $("fx-right");

  var state = {
    levelIndex: 0, scene: null, found: 0, score: 0, totalScore: 0,
    seconds: 0, timer: null, hints: 3, combo: 0, lastFindAt: 0,
    mistakes: 0, playing: false, completed: {}
  };

  function fmtTime(sec) {
    var m = Math.floor(sec / 60), s = sec % 60;
    return m + ":" + (s < 10 ? "0" : "") + s;
  }
  function setMessage(text, cls) {
    var el = $("message");
    el.textContent = text;
    el.className = "message" + (cls ? " " + cls : "");
  }
  function updateHUD() {
    var total = state.scene ? state.scene.diffs.length : 0;
    $("hud-level").textContent = (state.levelIndex + 1) + " / " + Scenes.LEVELS.length;
    $("hud-left").textContent = total - state.found;
    $("hud-found").textContent = state.found + " / " + total;
    $("hud-time").textContent = fmtTime(state.seconds);
    $("hud-score").textContent = state.totalScore + state.score;
    $("hint-count").textContent = "(" + state.hints + ")";
    $("btn-hint").disabled = state.hints <= 0 || !state.playing;
    $("progress-fill").style.width = total ? (state.found / total * 100) + "%" : "0%";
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

  function startLevel(index, keepTotal) {
    state.levelIndex = index;
    state.scene = Scenes.makeLevel(index);
    state.found = 0; state.score = 0; state.seconds = 0;
    state.hints = 3; state.combo = 0; state.mistakes = 0;
    state.playing = true;
    if (!keepTotal) state.totalScore = 0;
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
    updateHUD(); renderPicker();
  }

  function addMarker(diff) {
    [fxLeft, fxRight].forEach(function (layer) {
      var m = document.createElement("div");
      m.className = "marker";
      var size = Math.max(56, diff.r * 1.7);
      m.style.width = size / Scenes.W * 100 + "%";
      m.style.aspectRatio = "1";
      m.style.left = diff.x / Scenes.W * 100 + "%";
      m.style.top = diff.y / Scenes.H * 100 + "%";
      layer.appendChild(m);
    });
  }
  function addMiss(layer, x, y) {
    var m = document.createElement("div");
    m.className = "miss"; m.textContent = "✕";
    m.style.left = x / Scenes.W * 100 + "%";
    m.style.top = y / Scenes.H * 100 + "%";
    layer.appendChild(m);
    setTimeout(function () { m.remove(); }, 750);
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
        addMarker(hit);
        SoundFX.found(state.combo);
        var left = state.scene.diffs.length - state.found;
        if (left > 0) {
          setMessage("✓ Found it — that one " + hit.label + "! +" + gained + " pts · " +
            left + (left === 1 ? " difference" : " differences") + " left.", "good");
        }
        updateHUD();
        if (left === 0) finishLevel();
      } else {
        state.mistakes++;
        state.combo = 0;
        state.seconds += 5;
        state.score = Math.max(0, state.score - 25);
        addMiss(layer, x, y);
        SoundFX.miss();
        var board = canvas.parentElement;
        board.classList.remove("shake"); void board.offsetWidth; board.classList.add("shake");
        setMessage("✕ Not there! +5 seconds, −25 points. " +
          (state.scene.diffs.length - state.found) + " differences still hiding.", "bad");
        updateHUD();
      }
    };
  }

  function finishLevel() {
    state.playing = false;
    clearInterval(state.timer);
    var timeBonus = Math.max(0, 300 - state.seconds * 2);
    state.score += timeBonus;
    state.totalScore += state.score;
    var levelScore = state.score;
    state.score = 0;
    state.completed[state.levelIndex] = true;
    SoundFX.win();
    updateHUD(); renderPicker();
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
    setTimeout(function () { $("overlay").classList.remove("hidden"); }, 650);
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
  $("btn-hint").addEventListener("click", function () {
    if (!state.playing || state.hints <= 0) return;
    SoundFX.unlock();
    var remaining = state.scene.diffs.filter(function (d) { return !d.found; });
    if (!remaining.length) return;
    var d = remaining[Math.floor(Math.random() * remaining.length)];
    state.hints--;
    state.score = Math.max(0, state.score - 50);
    SoundFX.hint();
    [fxLeft, fxRight].forEach(function (layer) {
      var ring = document.createElement("div");
      ring.className = "hint-ring";
      var size = Math.max(90, d.r * 2.4);
      ring.style.width = size / Scenes.W * 100 + "%";
      ring.style.aspectRatio = "1";
      ring.style.left = d.x / Scenes.W * 100 + "%";
      ring.style.top = d.y / Scenes.H * 100 + "%";
      layer.appendChild(ring);
      setTimeout(function () { ring.remove(); }, 3100);
    });
    setMessage("💡 Hint used (−50 pts): look inside the golden ring!", "");
    updateHUD();
  });

  leftCanvas.addEventListener("click", onBoardClick(leftCanvas, fxLeft));
  rightCanvas.addEventListener("click", onBoardClick(rightCanvas, fxRight));

  startLevel(0, false);
})();
