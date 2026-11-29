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
/* Morphology uses compact pulses with amplitudes in mV and durations in ms. */

  const tau = 2 * Math.PI;

  function lastEventBefore(events, time) {
    let first = 0;
    let last = events.length;
    while (first < last) {
      const mid = (first + last) >>> 1;
      if (events[mid].time <= time) first = mid + 1;
      else last = mid;
    }
    return first - 1;
  }
  ECG.calibration = Object.freeze({ speed: 25, gain: 10, pulseMs: 200, pulseMv: 1 });

  const stShift = {
    stemiAnterior: { V1: .14, V2: .28, V3: .30, V4: .22, V5: .06, I: .04, II: -.10 },
    stemiInferior: { I: -.10, II: .24, V1: -.07, V2: -.06 },
    stemiInferiorRV: { I: -.10, II: .24, V1: .10, V2: -.06, V3R: .19, V4R: .30, V5R: .20, V6R: .13 },
    stemiLateral: { I: .23, II: .02, V5: .25, V6: .25 },
    stemiPosterior: { V1: -.16, V2: -.24, V3: -.18 },
    hypokalemia: { I: -.08, II: -.13, V2: -.10, V3: -.13, V4: -.13, V5: -.12, V6: -.10 },
    pericarditis: { I: .12, II: .17, V1: -.08, V2: .07, V3: .11, V4: .14, V5: .16, V6: .15 }
  };

  function pulse(time, start, duration) {
    const phase = (time - start) / duration;
    return phase > 0 && phase < 1 ? Math.sin(Math.PI * phase) ** 2 : 0;
  }

  function segment(time, start, end, ramp) {
    if (time < start || time >= end) return 0;
    const mix = Math.min(1, (time - start) / ramp, (end - time) / ramp);
    return mix * mix * (3 - 2 * mix);
  }

  function complexPart(time, width, offset, fraction, scale) {
    const nominal = width * fraction;
    const duration = nominal * scale / 100;
    const start = width * offset + (nominal - duration) / 2;
    const window = start < 0 || start + duration > width ? segment(time, 0, width, width * .065) : 1;
    return window * pulse(time, start, duration);
  }

  function artifact(time, config, offset) {
    const t = time / 1000;
    const phase = offset + (config.seed % 401) * .053;
    const sine = frequency => Math.sin(tau * frequency * t + phase);
    const amplitude = config.noiseAmount / 100;
    if (config.noiseType === "baseline") return amplitude * .24 * sine(.27);
    if (config.noiseType === "mains" || config.noiseType === "mains60") {
      return amplitude * .13 * sine(config.noiseType === "mains" ? 50 : 60);
    }
    if (config.noiseType === "muscle") return amplitude * (.055 * sine(29) + .045 * sine(37) + .025 * sine(67));
    if (config.noiseType === "motion") return amplitude * (.18 * sine(.65) + .15 * pulse((time + offset * 180) % 1100, 430, 210));
    return 0;
  }

  function createSignal(settings, startMs = 0, endMs = 12000) {
    const preset = Object.hasOwn(ECG.rhythmProfiles, settings.preset) ? settings.preset : "normal";
    const profile = ECG.rhythmProfiles[preset];
    const config = { ...profile.defaults, noiseType: "clean", seed: 151, ...settings, preset };
    for (const key of ["rate", "atrialRate"]) {
      const { min, max } = ECG.rateRange;
      const value = Number(config[key]);
      config[key] = Number.isFinite(value) ? Math.min(max, Math.max(min, value)) : profile.defaults[key];
    }
    const timeline = ECG.rhythmTimeline(config, startMs, endMs);
    const { atrial, ventricular, rr } = timeline;
    const widths = ventricular.map(event => event.kind === "pvc" || event.kind === "escape"
      ? config.qrs * 1.55 : config.qrs);

    const widthLimit = Math.max(0, ...widths) + config.twidth + 250;

    function independentSample(lead, time) {
      const [p, q, r, s, t] = ECG.leadShape[lead];
      let voltage = 0;
      if (profile.pattern === "irregular") {
        voltage += (p * .035 + (lead === "V1" ? .038 : .008)) *
          (Math.sin(time * .043) + .55 * Math.sin(time * .057 + 1) + .24 * Math.sin(time * .083));
      }
      if (profile.pattern === "flutter") {
        const phase = (((time - timeline.anchor) * 3 / rr) % 1 + 1) % 1;
        const triangle = phase < .82 ? phase / .82 : (1 - phase) / .18;
        voltage += (lead === "I" ? -.035 : lead === "II" ? -.17 : lead === "V1" ? .15 : .045) * (triangle - .5);
      }
      if (profile.pattern === "vf") {
        const phase = time * .001;
        voltage += (.19 * Math.sin(tau * 4.9 * phase + Math.sin(tau * 1.1 * phase))
          + .11 * Math.sin(tau * 6.8 * phase + 1) + .06 * Math.sin(tau * 3.35 * phase + t)) * (r + .35);
      }
      for (let index = lastEventBefore(atrial, time); index >= 0; index--) {
        const event = atrial[index];
        const dt = time - event.time;
        if (dt >= 420) break;
        const polarity = event.kind === "retrograde" ? -1 : 1;
        const duration = config.pwidth * (event.kind === "pac" ? .71 : event.kind === "retrograde" ? .65 : 1);
        voltage += p * polarity * .15 * config.p / 100 * pulse(dt, 0, duration);
        if (preset === "pericarditis") voltage -= p * .045 * segment(dt, duration + 2, config.pr, 10);
      }
      for (let index = lastEventBefore(ventricular, time); index >= 0; index--) {
        const event = ventricular[index];
        const dt = time - event.time;
        if (dt >= widthLimit) break;
        const width = widths[index];
        const ectopic = event.kind !== "sinus";
        const escapeScale = event.kind === "escape" ? .66 : 1;
        const ventricularAxis = (lead === "I" ? -.72 : lead === "II" ? .92 : r - .49) * escapeScale;
        const envelope = preset === "torsades" ? Math.sin(event.index * .54) : 1;
        if (ectopic) {
          voltage += ventricularAxis * envelope * (
            -.28 * config.q / 100 * complexPart(dt, width, 0, .30, config.qwidth)
            + 1.45 * config.r / 100 * complexPart(dt, width, .12, .54, config.rwidth)
            - .75 * config.s / 100 * complexPart(dt, width, .51, .49, config.swidth));
        } else {
          const posteriorR = preset === "stemiPosterior" && /^V[1-3]$/.test(lead) ? 1.8 : 1;
          const rightDelay = preset === "rbbb" && /^V[12]$/.test(lead);
          const leftDelay = preset === "lbbb" && /^(I|V[56])$/.test(lead);
          const earlyR = preset === "lbbb" && /^V[12]$/.test(lead) ? .45 : 1;
          const depth = preset === "lbbb" && /^V[12]$/.test(lead) ? 1.65 : 1;
          const upstroke = leftDelay ? .64 : preset === "wpw" ? .41 : .40;
          voltage += (leftDelay ? 0 : -.19) * q * config.q / 100 * complexPart(dt, width, 0, .30, config.qwidth);
          voltage += 1.13 * r * config.r / 100 * posteriorR * earlyR * complexPart(dt, width, .17, upstroke, config.rwidth);
          voltage -= .36 * s * config.s / 100 * depth * complexPart(dt, width, .49, .51, config.swidth);
          if (rightDelay) voltage += .70 * s * config.r / 100 * complexPart(dt, width, .66, .34, config.rwidth);
          if (preset === "rbbb" && /^(I|V[56])$/.test(lead)) voltage -= .18 * s * config.s / 100 * complexPart(dt, width, .58, .42, config.swidth);
          if (leftDelay) voltage += .28 * r * config.r / 100 * complexPart(dt, width, .55, .45, config.rwidth);
          if (preset === "wpw") voltage += .31 * r * config.r / 100 * complexPart(dt, width, 0, .42, config.rwidth);
        }

        // Rate adjustment is a synthetic model, with a cap on T onset at fast rates.
        const tStart = width + Math.min(115, Math.max(10, 95 * Math.cbrt(rr / 800)), rr * .28);
        const tWidth = config.twidth;
        const tAxis = ectopic ? -ventricularAxis * .95 * envelope
          : preset === "lbbb" && /^(I|V[56])$/.test(lead) ? -t : t;
        voltage += .34 * tAxis * config.tw / 100 * pulse(dt, tStart, tWidth);
        voltage += (stShift[preset]?.[lead] ?? 0) * segment(dt, width, tStart + tWidth * .55, 23);
        if (preset === "hypokalemia") voltage += .17 * t * pulse(dt, tStart + tWidth + 16, 105);
      }
      return voltage + artifact(time, config, r * 4.3);
    }

    function sample(lead, time) {
      const mix = ECG.limbLeadMix[lead];
      if (mix) return independentSample("I", time) * mix[0] + independentSample("II", time) * mix[1];
      return independentSample(lead, time);
    }
    return { sample, timeline, config };
  }

  ECG.createSignal = createSignal;
});
