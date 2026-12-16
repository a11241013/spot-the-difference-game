/* audio.js — tiny WebAudio synth, no sound files needed */
(function (global) {
  "use strict";
  var ctx = null;
  var enabled = true;
  function ensure() {
    if (!ctx) {
      var AC = global.AudioContext || global.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
    }
    if (ctx.state === "suspended") ctx.resume();
    return ctx;
  }
  function tone(freq, start, dur, type, vol) {
    var c = ensure();
    if (!c || !enabled) return;
    var osc = c.createOscillator();
    var gain = c.createGain();
    osc.type = type || "sine";
    osc.frequency.setValueAtTime(freq, c.currentTime + start);
    gain.gain.setValueAtTime(0.0001, c.currentTime + start);
    gain.gain.exponentialRampToValueAtTime(vol || 0.16, c.currentTime + start + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + start + dur);
    osc.connect(gain); gain.connect(c.destination);
    osc.start(c.currentTime + start);
    osc.stop(c.currentTime + start + dur + 0.05);
  }
  global.SoundFX = {
    unlock: function () { ensure(); },
    setEnabled: function (v) { enabled = !!v; },
    isEnabled: function () { return enabled; },
    found: function (combo) {
      var base = 620 + Math.min(combo || 0, 6) * 70;
      tone(base, 0, 0.16, "sine", 0.2);
      tone(base * 1.5, 0.09, 0.22, "sine", 0.18);
      tone(base * 2, 0.18, 0.26, "triangle", 0.12);
    },
    miss: function () { tone(170, 0, 0.22, "sawtooth", 0.07); tone(130, 0.08, 0.26, "sawtooth", 0.06); },
    hint: function () { tone(980, 0, 0.14, "triangle", 0.14); tone(1318, 0.12, 0.2, "triangle", 0.12); },
    click: function () { tone(440, 0, 0.07, "triangle", 0.08); },
    win: function () {
      [523, 659, 784, 1046, 784, 1046, 1318].forEach(function (f, i) {
        tone(f, i * 0.13, 0.32, "triangle", 0.16);
      });
    }
  };
})(window);
