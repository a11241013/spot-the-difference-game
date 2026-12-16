/* rng.js — deterministic seeded random so both pictures share one scene */
(function (global) {
  "use strict";
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function helpers(rand) {
    return {
      rand: rand,
      range: function (min, max) { return min + rand() * (max - min); },
      int: function (min, max) { return Math.floor(min + rand() * (max - min + 1)); },
      pick: function (arr) { return arr[Math.floor(rand() * arr.length)]; },
      chance: function (p) { return rand() < p; },
      shuffle: function (arr) {
        var a = arr.slice();
        for (var i = a.length - 1; i > 0; i--) {
          var j = Math.floor(rand() * (i + 1));
          var tmp = a[i]; a[i] = a[j]; a[j] = tmp;
        }
        return a;
      }
    };
  }
  global.RNG = { create: function (seed) { return helpers(mulberry32(seed)); } };
})(window);
