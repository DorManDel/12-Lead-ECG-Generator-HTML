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
/* Synthetic teaching examples. Rates and shape modifiers are editable model inputs. */
ECG.rateRange = Object.freeze({ min: 1, max: 300 });

{
  const groups = {
    "Sinus": {
      normal: ["Normal sinus rhythm", 75, "sinus", "Regular ventricular timing with one P wave before each QRS."],
      brady: ["Sinus bradycardia", 45, "sinus", "Sinus morphology with a longer interval between beats."],
      tachy: ["Sinus tachycardia", 120, "sinus", "Sinus morphology with a shorter interval between beats.", { pr: 140 }],
      sinusArrhythmia: ["Sinus arrhythmia", 75, "respiratory", "The intervals drift with a repeating respiratory cycle."]
    },
    "Atrial and junctional": {
      afib: ["Atrial fibrillation", 150, "irregular", "Irregular ventricular intervals over low-amplitude atrial activity, with no discrete P waves. Default teaching example: rapid ventricular response (150 BPM); slower ventricular rates are possible."],
      flutter: ["Atrial flutter (3:1)", 100, "flutter", "Regular atrial flutter waves with one ventricular beat per three atrial cycles."],
      pac: ["Premature atrial complex (PAC)", 75, "pac", "An early atrial beat with a different P shape and a narrow QRS."],
      svt: ["SVT (AVNRT-like)", 175, "junctional", "A regular fast narrow-complex example with atrial deflection near the QRS."],
      junctional: ["Junctional rhythm", 50, "junctional", "An escape example with a small retrograde atrial deflection after the QRS."]
    },
    "AV conduction": {
      av1: ["First-degree AV block", 70, "sinus", "Every P wave conducts with an extended PR interval.", { pr: 240 }],
      mobitz1: ["Second-degree AV block (Mobitz I)", 75, "wenckebach", "The PR interval lengthens across conducted beats before a dropped QRS."],
      mobitz2: ["Second-degree AV block (Mobitz II)", 75, "mobitz", "Conducted beats have a fixed PR interval and a periodic P wave has no QRS."],
      av3: ["Complete AV block (third-degree)", 40, "dissociated", "P waves and ventricular escape complexes follow independent clocks. Timing lets you adjust each rate separately."]
    },
    "Intraventricular conduction": {
      rbbb: ["Right bundle branch block", 75, "sinus", "Widened QRS with a late right-precordial R′ and broad lateral S.", { qrs: 140 }],
      lbbb: ["Left bundle branch block", 75, "sinus", "Widened QRS with broad lateral R waves and discordant repolarization.", { qrs: 150 }],
      wpw: ["WPW (pre-excitation pattern)", 75, "sinus", "Short PR with a slurred initial ventricular deflection.", { pr: 105, qrs: 130 }]
    },
    "Ventricular": {
      pvc: ["Premature ventricular complex (PVC)", 75, "pvc", "An early wide ventricular beat followed by a compensatory pause."],
      bigeminy: ["Ventricular bigeminy", 75, "bigeminy", "A premature ventricular beat follows each sinus beat in this example."],
      trigeminy: ["Ventricular trigeminy", 75, "trigeminy", "A premature ventricular beat follows every two sinus beats."],
      vt: ["Monomorphic ventricular tachycardia", 175, "ventricular", "A fast, regular sequence of wide ventricular complexes.", { qrs: 155 }],
      torsades: ["Torsades de pointes", 210, "ventricular", "Wide complexes change amplitude and polarity over several beats.", { qrs: 150 }],
      vf: ["Ventricular fibrillation", null, "vf", "Continuous irregular ventricular activity with no organized QRS complexes."],
      asystole: ["Asystole", null, "flat", "No organized electrical waveform. The artifact control can add interference to the baseline."]
    },
    "ST and repolarization": {
      stemiAnterior: ["Anterior ST elevation pattern", 80, "sinus", "Illustrative anterior ST elevation centered on V1–V4."],
      stemiInferior: ["Inferior ST elevation pattern", 75, "sinus", "Illustrative inferior ST elevation in II, III and aVF."],
      stemiInferiorRV: ["Inferior ST elevation + RV involvement", 75, "sinus", "Illustrative inferior ST elevation with additional right ventricular changes. Switch to Right-sided ECG to compare V3R–V6R."],
      stemiLateral: ["Lateral ST elevation pattern", 75, "sinus", "Illustrative lateral ST elevation in I, aVL and V5–V6."],
      stemiPosterior: ["Posterior injury pattern", 75, "sinus", "Illustrative reciprocal ST depression and tall R waves in V1–V3."],
      hyperkalemia: ["Hyperkalemia pattern", 75, "sinus", "Narrow, peaked T waves with reduced P amplitude in this example.", { qrs: 110, p: 40, tw: 185, twidth: 55 }],
      hypokalemia: ["Hypokalemia pattern", 75, "sinus", "Flattened T waves and a more prominent U wave in this example.", { tw: 35 }],
      pericarditis: ["Pericarditis pattern", 85, "sinus", "Diffuse modeled ST elevation with PR depression and reciprocal changes in aVR."]
    }
  };

  ECG.rhythmProfiles = Object.fromEntries(Object.entries(groups).flatMap(([group, profiles]) =>
    Object.entries(profiles).map(([id, [label, rate, pattern, description, overrides]]) => {
      const defaults = { rate: rate ?? 75, atrialRate: 80, pr: 160, p: 100, q: 100, r: 100, s: 100,
        tw: 100, pwidth: 95, qwidth: 100, rwidth: 100, swidth: 100, qrs: 90, twidth: 120, noiseAmount: 0, ...overrides };
      return [id, { label, group, rate, pattern, description, defaults }];
    })
  ));
}
});
