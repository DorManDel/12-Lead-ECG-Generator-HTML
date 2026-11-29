const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const test = require("node:test");

const context = vm.createContext({ window: {} });
for (const file of ["data/rhythm-profiles.js", "js/ecg-leads.js", "js/ecg-rhythms.js",
  "js/ecg-math.js", "js/ecg-artifacts.js", "js/ecg-wave.js", "js/ecg-inspection.js", "js/ecg-renderer.js", "js/ecg-viewport.js", "js/ecg-print.js", "js/ecg-education.js"]) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, "..", file), "utf8"), context, { filename: file });
}
const ECG = context.window.ECG;
const create = (preset, state = {}) => ECG.createSignal({ preset, ...state });
const nearly = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual} != ${expected}`);

test("sinus RR and PR are absolute time measurements", () => {
  for (const rate of [1, 10, 30, 75, 120, 220, 300]) {
    const { timeline } = create("normal", { rate, pr: 165 });
    nearly(timeline.ventricular[1].time - timeline.ventricular[0].time, 60000 / rate);
    nearly(timeline.ventricular[1].time - timeline.atrial[1].time, 165);
  }
  const { timeline } = create("av1");
  nearly(timeline.ventricular[0].time - timeline.atrial[0].time, 240);
});

test("P, Q, PR, heart rate and both width controls independently change the trace", () => {
  const baseline = create("normal");
  for (const [key, value] of Object.entries({ p: 0, q: 0, pr: 220, rate: 100, qrs: 140, twidth: 65, pwidth: 175, qwidth: 350, rwidth: 200, swidth: 270 })) {
    const changed = create("normal", { [key]: value });
    const differ = Array.from({ length: 1200 }, (_, time) => changed.sample("II", time) - baseline.sample("II", time));
    assert.ok(differ.some(delta => Math.abs(delta) > .02), key);
  }
});

test("irregular and ectopic presets use deterministic event timing", () => {
  const first = create("afib", { seed: 888 });
  const second = create("afib", { seed: 888 });
  assert.deepEqual(first.timeline, second.timeline);
  assert.notDeepEqual(first.timeline, create("afib", { seed: 999 }).timeline);
  assert.equal(first.timeline.atrial.length, 0);
  const { ventricular } = create("pvc").timeline;
  const index = ventricular.findIndex(event => event.kind === "pvc");
  assert.ok(ventricular[index].time - ventricular[index - 1].time < 800);
  nearly(ventricular[index + 1].time - ventricular[index - 1].time, 1600);
});

test("AV block variants and ventricular arrest have distinct event rules", () => {
  const wenckebach = create("mobitz1").timeline;
  for (let index = 0; index < 3; index++) {
    nearly(wenckebach.ventricular[index].time - wenckebach.atrial[index].time, 160 + index * 36);
  }
  assert.ok(wenckebach.ventricular[3].time - wenckebach.atrial[3].time > 800);
  const dropped = create("mobitz2").timeline;
  nearly(dropped.ventricular[1].time - dropped.atrial[1].time, 160);
  nearly(dropped.ventricular[2].time - dropped.atrial[3].time, 160);
  const dissociated = create("av3").timeline;
  nearly(dissociated.ventricular[1].time - dissociated.ventricular[0].time, 1500);
  nearly(dissociated.atrial[1].time - dissociated.atrial[0].time, 750);
  const customized = create("av3", { rate: 16, atrialRate: 95 }).timeline;
  nearly(customized.ventricular[1].time - customized.ventricular[0].time, 3750);
  nearly(customized.atrial[1].time - customized.atrial[0].time, 60000 / 95);
  assert.ok(customized.ventricular.some(beat => beat.time > 0 && beat.time < 1000));
  assert.equal(create("vf").timeline.ventricular.length, 0);
  assert.equal(create("asystole").sample("II", 780), 0);
});

test("all 31 presets produce finite samples and honor the limb-lead equations", () => {
  const modes = Object.keys(ECG.rhythmProfiles);
  assert.equal(modes.length, 31);
  for (const preset of modes) {
    const { sample } = create(preset, { noiseType: "mains", noiseAmount: 70 });
    for (let time = 0; time < 8000; time += 17) {
      const leadI = sample("I", time);
      const leadII = sample("II", time);
      nearly(sample("III", time), leadII - leadI);
      nearly(sample("aVR", time), -(leadI + leadII) / 2);
      nearly(sample("aVL", time), leadI - leadII / 2);
      nearly(sample("aVF", time), leadII - leadI / 2);
      assert.ok(ECG.leads.every(lead => Number.isFinite(sample(lead, time))), preset);
    }
  }
});

test("right-sided layout keeps limb leads and V1/V2 and prints sampled right-chest leads", () => {
  const right = ECG.leadOrder(true);
  assert.deepEqual(Array.from(right).filter(lead => /^V/.test(lead)).sort(), ["V1", "V2", "V3R", "V4R", "V5R", "V6R"]);
  assert.deepEqual(Array.from(right).filter(lead => !/^V/.test(lead)), Array.from(ECG.leads).filter(lead => !/^V/.test(lead)));
  const ordinary = create("stemiInferior");
  const rightInjury = create("stemiInferiorRV");
  const beat = ordinary.timeline.ventricular.find(event => event.time > 0);
  const plateau = beat.time + ordinary.config.qrs + 44;
  assert.ok(rightInjury.sample("V4R", plateau) - ordinary.sample("V4R", plateau) > .25);
  assert.ok(ordinary.sample("V4", beat.time + 36) !== ordinary.sample("V4R", beat.time + 36));
  const print = ECG.printSheet(rightInjury, 1, true);
  assert.match(print, /data-trace="V4R"/);
  assert.doesNotMatch(print, /data-trace="V4"/);
  assert.doesNotMatch(print, /NaN|Infinity/);
});

test("the display gain leaves room for complete AV block and remains monotonic across the slider", () => {
  const signal = create("av3");
  const unit = 10;
  const height = 166;
  const lanes = ECG.leads.map(lead => Array.from({ length: 1500 }, (_, index) => signal.sample(lead, index * 4)));
  const fitted = Math.min(...lanes.map(samples => ECG.maxTraceGain(samples, height, unit)));
  const base = Math.min(10, fitted / 1.3);
  let previous = 0;
  for (const percent of [10, 50, 100, 130]) {
    const gain = base * percent / 100;
    assert.ok(gain > previous);
    previous = gain;
    assert.ok(lanes.every(samples => samples.every(sample => {
      const y = height * .57 - sample * gain * unit;
      return y > 0 && y < height;
    })));
  }
});

test("calibration is 5 mm wide and 10 mm high on the 1:1 print SVG", () => {
  const strip = ECG.printSheet(create("normal"));
  assert.match(strip, /width="267mm" height="158mm" viewBox="0 0 267 158"/);
  assert.match(strip, /data-calibration d="M4 36.10h2v-10h5v10h2"/);
  assert.match(strip, /data-signature>Made by Dor Mandel<\/text>/);
  assert.doesNotMatch(strip, /<p>|Print at actual size/);
  assert.equal([...strip.matchAll(/data-trace=/g)].length, 13);
  assert.doesNotMatch(strip, /NaN|Infinity/);
});

test("printed rhythm names are opt-in and the author mark is always present", () => {
  const signal = create("afib");
  const anonymous = ECG.printSheet(signal);
  const labeled = ECG.printSheet(signal, 1, false, true);
  assert.doesNotMatch(anonymous, /Atrial fibrillation/);
  assert.match(labeled, /Atrial fibrillation/);
  for (const sheet of [anonymous, labeled]) {
    assert.match(sheet, /data-signature>Made by Dor Mandel<\/text>/);
    assert.match(sheet, /data-calibration/);
    assert.equal([...sheet.matchAll(/data-trace=/g)].length, 13);
  }
});

test("zoom and pan bound the viewport to the paper, with space around a zoomed-out sheet", () => {
  const fit = ECG.viewportBox(390, 650, 1, 0, 1);
  assert.equal(fit.x, 0);
  assert.equal(fit.y, 0);
  const zoomed = ECG.viewportBox(825, 300, 2, 1.8, -1);
  assert.equal(zoomed.x, 412.5);
  assert.equal(zoomed.y, 0);
  assert.equal(zoomed.width, 412.5);
  const overview = ECG.viewportBox(390, 650, .75, 0, 1);
  assert.equal(overview.centerX, .5);
  assert.equal(overview.centerY, .5);
  nearly(overview.x, -65);
});

test("a single lead can pan across its paper at 100% without changing scale", () => {
  const paperWidth = 870;
  const visibleWidth = 370;
  const start = ECG.viewportBox(paperWidth, 570, 1, 0, .5, visibleWidth);
  const middle = ECG.viewportBox(paperWidth, 570, 1, .5, .5, visibleWidth);
  const end = ECG.viewportBox(paperWidth, 570, 1, 1, .5, visibleWidth);
  nearly(start.x, 0);
  nearly(middle.x, 250);
  nearly(end.x, 500);
  for (const box of [start, middle, end]) {
    assert.equal(box.width, visibleWidth);
    assert.equal(box.y, 0);
  }
});

test("the same screen grid unit is used at both viewport sizes", () => {
  const signal = create("normal");
  const portrait = ECG.svgContents(signal, { width: 370, height: 570, unit: 4, lead: "V3" });
  const landscape = ECG.svgContents(signal, { width: 790, height: 290, unit: 4, layout: "overview" });
  for (const svg of [portrait, landscape]) assert.match(svg, /<pattern id="screen-small" width="4" height="4"/);
  assert.deepEqual([...portrait.matchAll(/data-trace="([^"]+)"/g)].map(match => match[1]), ["V3"]);
  assert.equal([...landscape.matchAll(/data-trace=/g)].length, 12);
});

test("each artifact responds to strength and clean stays clean", () => {
  const clean = create("normal", { noiseAmount: 80 });
  for (const effect of ["baseline", "mains", "mains60", "muscle", "motion"]) {
    const muted = create("normal", { noiseType: effect, noiseAmount: 0 });
    const loud = create("normal", { noiseType: effect, noiseAmount: 100 });
    const times = [50, 84, 168, 361, 820, 1500];
    assert.ok(times.every(time => muted.sample("II", time) === clean.sample("II", time)), effect);
    assert.ok(times.some(time => Math.abs(loud.sample("II", time) - muted.sample("II", time)) > .05), effect);
  }
});


test("compact waveform indicators label only the active component and have no opaque backdrop", () => {
  for (const [key, label] of Object.entries({p:"P",q:"Q",r:"R",s:"S",tw:"T",pwidth:"P",qwidth:"Q",rwidth:"R",swidth:"S",twidth:"T",qrs:"QRS"})) {
    const svg = ECG.education.waveIndicator(key);
    assert.deepEqual(Array.from(svg.matchAll(/<text[^>]*>([^<]+)<\/text>/g), match => match[1]), [label], key);
    assert.doesNotMatch(svg, /<rect/);
    assert.equal(Array.from(svg.matchAll(/data-wave=/g)).length, 5);
  }
  for (const key of ["rate","pr","atrialRate","noiseAmount"]) assert.equal(ECG.education.waveIndicator(key), "");
  assert.equal(Array.from(ECG.education.waveDiagram("all").matchAll(/<text[^>]*>([^<]+)<\/text>/g)).length,5);
});


test("AF teaching example defaults to rapid ventricular response without discrete P waves", () => {
  const signal = create("afib");
  assert.equal(signal.config.rate, 150);
  assert.equal(signal.timeline.atrial.length, 0);
  assert.equal(create("afib", {rate:95}).config.rate, 95);
});


test("guide lead connections distinguish the ten electrodes from twelve electrical views", () => {
  const context = vm.createContext({ window: { ECG } });
  vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "mobile/lead-explorer.js"), "utf8"), context);
  const explorer = ECG.leadExplorer;
  assert.equal(explorer.formula("II"), "II = LL − RA");
  assert.equal(explorer.formula("aVR"), "aVR = RA − (LA + LL)/2");
  assert.equal(explorer.formula("V4"), "V4 = V4 − (RA + LA + LL)/3");
  for (const right of [false,true]) for (const lead of ECG.leadOrder(right)) {
    const svg = explorer.mapSvg(lead,right);
    assert.match(svg, /data-electrode="RA"/);
    assert.match(svg, /data-electrode="LA"/);
    assert.match(svg, /data-electrode="RL"/);
    assert.match(svg, /data-electrode="LL"/);
    assert.ok(svg.includes('data-lead="'+lead+'"'));
    assert.ok(svg.includes('aria-pressed="true"'));
    assert.doesNotMatch(svg, /NaN|Infinity/);
  }
});


test("printed author signature is embedded higher in the paper and translucent", () => {
  const print = ECG.printSheet(create("normal"));
  assert.match(print, /<text x="263" y="145" text-anchor="end"[^>]*\s+font-size="5\.5"[^>]*opacity="\.48"[^>]*data-signature>Made by Dor Mandel<\/text>/);
  assert.match(print, /data-calibration d="M4 36.10h2v-10h5v10h2"/);
});


test("shared ECG1 session schema round trips all presets and matches control availability", () => {
  const context = vm.createContext({window:{ECG}, btoa: value => Buffer.from(value,"latin1").toString("base64"), atob: value => Buffer.from(value,"base64").toString("latin1")});
  vm.runInContext(fs.readFileSync(path.join(__dirname,"..","js/ecg-session.js"),"utf8"),context);
  const session = ECG.session;
  for(const [preset,profile] of Object.entries(ECG.rhythmProfiles)){
    const state={preset,...profile.defaults,rate:170,noiseType:"mains60",noiseAmount:35,seed:4242};
    const restored=session.decode(session.encode(state));
    for(const key of Object.keys(state))assert.equal(restored[key],state[key],preset+" "+key);
  }
  assert.equal(session.available({preset:"afib",noiseType:"clean"},"p"),false);
  assert.equal(session.available({preset:"av3",noiseType:"clean"},"atrialRate"),true);
  assert.throws(()=>session.decode("invalid"));
});
