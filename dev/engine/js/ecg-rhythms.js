/* Shared engine installer: browser compatibility + independent CommonJS instances. */
(function (install) {
  "use strict";
  if (typeof module === "object" && module.exports) module.exports = install;
  else {
    window.ECG = window.ECG || {};
    install(window.ECG);
  }
})(function (ECG) {
  "use strict";
/* Timeline events use milliseconds, independent of paper size and zoom. */


  function seededRandom(seed) {
    let state = seed >>> 0;
    return () => {
      state = (Math.imul(1664525, state) + 1013904223) >>> 0;
      return state / 4294967296;
    };
  }

  function rhythmTimeline(config, startMs, endMs) {
    const profile = ECG.rhythmProfiles[config.preset];
    const pattern = profile.pattern;
    const rr = 60000 / config.rate;
    const random = seededRandom(config.seed);
    const atrial = [];
    const ventricular = [];
    const from = Math.min(-2000, startMs - 500);
    const until = endMs + 600;
    // A slow-rate example still has a visible beat at the start of a fresh strip.
    const anchor = rr > 2400 ? 480 + Math.floor((from - 480) / rr) * rr : from + 310;
    const addAtrial = (time, kind = "sinus") => atrial.push({ time, kind });
    const addVentricular = (time, kind = "sinus", index = 0) => ventricular.push({ time, kind, index });

    if (["flat", "vf"].includes(pattern)) return { atrial, ventricular, rr, anchor };

    if (pattern === "dissociated") {
      const pp = 60000 / config.atrialRate;
      const firstAtrial = 170 + Math.floor((from - 170) / pp) * pp;
      const firstVentricular = 530 + Math.floor((from - 530) / rr) * rr;
      for (let t = firstAtrial; t <= until; t += pp) addAtrial(t);
      for (let t = firstVentricular; t <= until; t += rr) addVentricular(t, "escape");
      return { atrial, ventricular, rr, anchor };
    }

    for (let time = anchor, index = 0; time <= until; time += rr, index++) {
      if (pattern === "irregular") {
        addVentricular(time);
        time += rr * 0.44 * (2 * random() - 1);
        continue;
      }
      if (pattern === "flutter") {
        addVentricular(time);
        continue;
      }
      if (pattern === "ventricular") {
        addVentricular(time, "ventricular", index);
        continue;
      }
      if (pattern === "junctional") {
        addVentricular(time);
        addAtrial(time + (config.preset === "svt" ? 32 : 92), "retrograde");
        continue;
      }

      const premature = (pattern === "pvc" && index % 8 === 4)
        || (pattern === "bigeminy" && index % 2 === 1)
        || (pattern === "trigeminy" && index % 3 === 2);
      if (premature) {
        addVentricular(time - rr * 0.28, "pvc", index);
        continue;
      }

      const respiratoryOffset = pattern === "respiratory" ? rr * 0.16 * Math.sin(index * 1.05) : 0;
      const isPAC = pattern === "pac" && index % 6 === 4;
      const beat = time + respiratoryOffset - (isPAC ? rr * 0.24 : 0);
      const pr = config.pr + (pattern === "wenckebach" ? (index % 4) * 36 : 0);
      addAtrial(beat - pr, isPAC ? "pac" : "sinus");

      const dropped = (pattern === "wenckebach" && index % 4 === 3)
        || (pattern === "mobitz" && index % 3 === 2);
      if (!dropped) addVentricular(beat);
    }
    atrial.sort((first, second) => first.time - second.time);
    return { atrial, ventricular, rr, anchor };
  }

  ECG.rhythmTimeline = rhythmTimeline;
});
