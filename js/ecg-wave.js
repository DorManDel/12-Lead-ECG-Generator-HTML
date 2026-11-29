/* Morphology uses compact pulses with amplitudes in mV and durations in ms. */
(() => {
  const ECG = window.ECG;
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

  function artifact(time, config, offset) {
    const t = time / 1000;
    const phase = offset + (config.seed % 401) * .053;
    const sine = frequency => Math.sin(tau * frequency * t + phase);
    const amplitude = config.noiseAmount / 100;
    if (config.noiseType === "baseline") return amplitude * .24 * sine(.27);
    if (config.noiseType === "mains") return amplitude * .09 * sine(50);
    if (config.noiseType === "muscle") return amplitude * (.055 * sine(29) + .045 * sine(37) + .025 * sine(67));
    if (config.noiseType === "motion") return amplitude * (.18 * sine(.65) + .15 * pulse((time + offset * 180) % 1100, 430, 210));
    return 0;
  }

  function createSignal(settings, startMs = 0, endMs = 12000) {
    const preset = Object.hasOwn(ECG.rhythmProfiles, settings.preset) ? settings.preset : "normal";
    const profile = ECG.rhythmProfiles[preset];
    const config = { ...profile.defaults, noiseType: "clean", seed: 151, ...settings, preset };
    const timeline = ECG.rhythmTimeline(config, startMs, endMs);
    const { atrial, ventricular, rr } = timeline;
    const widths = ventricular.map(event => event.kind === "pvc" || event.kind === "escape"
      ? Math.max(145, config.qrs * 1.55) : config.qrs);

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
        voltage += p * polarity * .15 * config.p / 100 * pulse(dt, 0, event.kind === "pac" ? 67 : Math.min(95, config.pr - 8));
        if (preset === "pericarditis") voltage -= p * .045 * segment(dt, 97, config.pr, 10);
      }
      for (let index = lastEventBefore(ventricular, time); index >= 0; index--) {
        const event = ventricular[index];
        const dt = time - event.time;
        if (dt >= 850) break;
        const width = widths[index];
        const ectopic = event.kind !== "sinus";
        const ventricularAxis = (lead === "I" ? -.72 : lead === "II" ? .92 : r - .49);
        const envelope = preset === "torsades" ? Math.sin(event.index * .54) : 1;
        if (ectopic) {
          voltage += ventricularAxis * envelope * (
            -.28 * config.q / 100 * pulse(dt, 0, width * .30)
            + 1.45 * config.r / 100 * pulse(dt, width * .12, width * .54)
            - .75 * config.s / 100 * pulse(dt, width * .51, width * .49));
        } else {
          const posteriorR = preset === "stemiPosterior" && /^V[1-3]$/.test(lead) ? 1.8 : 1;
          const rightDelay = preset === "rbbb" && /^V[12]$/.test(lead);
          const leftDelay = preset === "lbbb" && /^(I|V[56])$/.test(lead);
          const earlyR = preset === "lbbb" && /^V[12]$/.test(lead) ? .45 : 1;
          const depth = preset === "lbbb" && /^V[12]$/.test(lead) ? 1.65 : 1;
          const upstroke = leftDelay ? .64 : preset === "wpw" ? .41 : .40;
          voltage += (leftDelay ? 0 : -.19) * q * config.q / 100 * pulse(dt, 0, width * .30);
          voltage += 1.13 * r * config.r / 100 * posteriorR * earlyR * pulse(dt, width * .17, width * upstroke);
          voltage -= .36 * s * config.s / 100 * depth * pulse(dt, width * .49, width * .51);
          if (rightDelay) voltage += .70 * s * config.r / 100 * pulse(dt, width * .66, width * .34);
          if (preset === "rbbb" && /^(I|V[56])$/.test(lead)) voltage -= .18 * s * config.s / 100 * pulse(dt, width * .58, width * .42);
          if (leftDelay) voltage += .28 * r * config.r / 100 * pulse(dt, width * .55, width * .45);
          if (preset === "wpw") voltage += .31 * r * config.r / 100 * pulse(dt, 0, width * .42);
        }

        // Rate adjustment is a synthetic model, with a cap on T onset at fast rates.
        const tStart = width + Math.min(115, Math.max(10, 95 * Math.cbrt(rr / 800)), rr * .28);
        const tWidth = config.twidth * Math.cbrt(rr / 800);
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
})();
