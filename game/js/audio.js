/* audio.js — tiny WebAudio synth, zero external files or network requests */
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
    gain.gain.exponentialRampToValueAtTime(vol || 0.16, c.currentTime + start + 0.014);
    gain.gain.exponentialRampToValueAtTime(0.0001, c.currentTime + start + dur);
    osc.connect(gain);
    gain.connect(c.destination);
    osc.start(c.currentTime + start);
    osc.stop(c.currentTime + start + dur + 0.05);
  }

  global.SoundFX = {
    unlock: function () { ensure(); },
    setEnabled: function (v) { enabled = !!v; },
    isEnabled: function () { return enabled; },
    found: function (combo) {
      var step = Math.min(combo || 0, 6);
      var base = 587 + step * 68;
      tone(base, 0, 0.16, "sine", 0.19);
      tone(base * 1.25, 0.07, 0.18, "sine", 0.16);
      tone(base * 1.5, 0.14, 0.22, "triangle", 0.14);
      if (step >= 1) {
        tone(base * 2, 0.20, 0.26, "sine", 0.11);
      }
    },
    miss: function () {
      tone(175, 0, 0.18, "sawtooth", 0.065);
      tone(132, 0.08, 0.24, "sawtooth", 0.055);
    },
    hint: function () {
      tone(880, 0, 0.13, "triangle", 0.13);
      tone(1174, 0.10, 0.16, "triangle", 0.12);
      tone(1568, 0.20, 0.24, "sine", 0.10);
    },
    click: function () { tone(480, 0, 0.065, "triangle", 0.075); },
    win: function () {
      [523, 659, 784, 1046, 784, 1046, 1318].forEach(function (f, i) {
        tone(f, i * 0.12, 0.32, "triangle", 0.15);
      });
    }
  };
})(window);
