# ECG Engine — baseline audit and isolation contract

Baseline: release/ecg-studio-v1, commit 43628b5a2634d7f122ed4bb98f03d7b24d651f99. This is a synthetic educational model, not a validated clinical simulator. The initial isolation must preserve the baseline waveform exactly. No numerical coefficients or rhythm defaults are intentionally changed in this phase.

## Ownership and dependencies

| Module | Responsibility | Existing dependencies |
|---|---|---|
| data/rhythm-profiles.js | 31 teaching presets, rate range, default parameters | Engine namespace |
| js/ecg-leads.js | Standard/right-sided order, PQRST multipliers, limb lead linear combinations | Engine namespace |
| js/ecg-rhythms.js | Seeded event timeline | Presets |
| js/ecg-wave.js | Continuous voltage sampling, compact pulses, ST shifts, artifacts | Timeline, lead model, presets |
| engine/index.cjs | Headless instance factory | Four installers above |
| js/ecg-renderer.js | SVG path, grid, display gain, author mark | Engine sample API, calibration |
| js/ecg-print.js | 267 × 158 mm print sheet | Renderer |
| js/ecg-viewport.js | Zoom/pan, paper coordinate system | None beyond namespace |
| mobile/studio.js, script.js | UI state and adapters | Engine, renderer, browser |
| mobile/lead-explorer.js | Teaching anatomy, samples for lead comparison | Engine sample API |

The existing browser script order is preserved. CommonJS consumers call createEngine() and receive an independent namespace; the browser still uses window.ECG. This first seam is an explicit dependency-injection boundary, not a claim that the entire engine is already decomposed into independently validated scientific components.

## Numerical contract (current, not normative)

- Time: milliseconds; voltage: millivolts; rate: BPM; amplitude/relative QRS component width controls: percentages.
- createSignal(settings, startMs=0, endMs=12000) returns {sample(lead,time), timeline, config}. Inputs should be valid supported preset/lead names and finite parameter values. UI bounds currently perform most parameter validation; the engine only normalizes the two rates.
- timeline contains atrial and ventricular event arrays, nominal RR and anchor. Events are {time,kind} or {time,kind,index}.
- RR = 60000 / ventricular rate. Complete AV block: PP = 60000 / atrialRate.
- LCG: state = (1664525 × state + 1013904223) mod 2^32. The AF interval perturbation is uniform ±44% of nominal RR.
- Respiratory model: beat offset 0.16 × RR × sin(index × 1.05).
- PVC occurs on fixed indexed cycles; offset −0.28 × RR. PAC offset −0.24 × RR. Mobitz I adds 36 ms per step then drops every fourth ventricular event. Mobitz II drops every third ventricular event. Flutter uses three atrial-wave cycles per ventricular interval.
- Pulse: sin²(π × (t−start)/duration) inside its support, zero outside.
- Smooth segment: u²(3−2u), with u = min(1,(t−start)/ramp,(end−t)/ramp) inside segment.
- Q/R/S nominal widths are fractions of QRS duration; individual percentage controls stretch around their centers. Nominal sinus Lead II amplitudes before overlap: P +0.15, Q −0.19, R +1.13, S −0.36, T +0.34 mV.
- PVC/escape QRS width multiplier 1.55; escape amplitude multiplier 0.66. T onset: QRS width + min(115,max(10,95*cbrt(RR/800)),0.28*RR). These are empirical synthetic rules, not established physiological equations.
- ST shifts: preset × independent lead lookup in ecg-wave.js. U-wave is modeled for hypokalemia. Special morphology branches cover RBBB, LBBB, WPW, posterior injury, ectopy and torsades.
- Limb leads: III=II−I; aVR=−(I+II)/2; aVL=I−II/2; aVF=II−I/2. Independent chest leads use per-component coefficient tables (not an anatomical forward solution).
- Artifact strength = noiseAmount/100. Baseline 0.27 Hz; mains 50/60 Hz; muscle composite 29,37,67 Hz; motion 0.65 Hz plus periodic compact transient. Current artifact is one type at a time, deterministic phase.
- Renderer converts time→x using 25 mm/s and voltage→y using 10 mm/mV (print). Screen display gain can differ. Print 1 mV/200 ms marker = 10 mm × 5 mm. Render trace sampling currently uses about 4 ms intervals.

## Risks and scientific backlog

| ID | Issue | Planned verification |
|---|---|---|
| E-01 | Event anchoring/seed depend on requested time window | Fixed absolute time origin, reproducible random access and overlapping-window tests before changing behavior |
| E-02 | Rate meaning in ectopy, dropped beats, flutter and AF differs from measured ventricular rate | Measure event RR/PP statistics, distinguish nominal and observed rate |
| E-03 | Component overlap, clipping windows, T timing at high rates; hard-coded atrial lookback 420 ms | Wave support and QT/rate tests; explicit component boundaries |
| E-04 | Lead weights are teaching coefficients, not a dipole/volume conductor model | Compare anatomical and electrical models; independent clinical references |
| E-05 | Artifact mixes preserve ideal limb identities but do not model independent electrode noise | Separate clean signal, electrode artifacts and measured channels; quantify SNR |
| E-06 | VF/AF/flutter and injury/conduction shapes are stylized | Clinical reference morphology per preset, clinician review |
| E-07 | Input validation incomplete; unsupported leads can throw | Typed/validated public contract, bounded durations, clear errors |
| E-08 | No structured sampled-signal interchange | Define stable sample schema, metadata and provenance |
| E-09 | UI labels include defaults, not validated recommendations | Explicit simulator semantics, avoid implying diagnosis |
| E-10 | Physical print depends on browser/printer scale | Keep calibrated rendering isolated and retain physical test |

## Validation stages

1. Exact numerical parity during structural extraction (all presets, standard/right-sided, multiple artifacts).
2. Isolate timing, morphology, lead projection and artifacts through explicit contracts, one seam at a time.
3. Build independent Signal Lab: waveform component decomposition, timeline markers, interval measurement, synchronized leads, noise visualization.
4. Create per-preset validation cards with references, expected traits, units, measured outcomes and reviewer status. Do not label clinical accuracy as passed until actually validated.
5. Benchmark sampling cost and memory separately from DOM rendering.

## Future ECG digitizer (not implemented)

Image/PDF -> provenance and permission check -> orientation/perspective correction -> detect paper grid and calibration -> identify lead labels/layout -> trace segmentation -> x/y digitization -> time/voltage samples + uncertainty/missing-data mask -> quality review -> optional re-render. Keep measured samples separate from synthesized/fitted samples. Do not infer hidden lead signals or falsely reconstruct clipped/missing regions. For a rhythm classifier, separate image extraction metrics (time/voltage MAE, coverage, lead recognition) from clinical classification metrics (per-class precision, recall, F1, confusion matrix and calibrated uncertainty on held-out labeled data). No accuracy figure without a defined evaluation dataset and test method. Patient images require consent/privacy and a clinically validated workflow before any diagnostic use.

## Run headless

```js
const { createEngine } = require("./engine/index.cjs");
const engine = createEngine();
const signal = engine.createSignal({ preset: "normal", rate: 75, seed: 151 });
console.log(signal.sample("II", 800)); // mV at 800 ms
```

```sh
node --test tests/ecg-engine.test.cjs tests/ecg-core-isolation.test.cjs
```
