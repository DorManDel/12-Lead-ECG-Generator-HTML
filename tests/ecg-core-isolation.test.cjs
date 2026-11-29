"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { createEngine } = require("../engine/index.cjs");

test("headless engine has no global window dependency and instances are independent", () => {
  const a = createEngine(), b = createEngine();
  assert.notEqual(a, b);
  assert.notEqual(a.rhythmProfiles, b.rhythmProfiles);
  assert.notEqual(a.leadShape, b.leadShape);
  const before = b.rhythmProfiles.normal.defaults.rate;
  a.rhythmProfiles.normal.defaults.rate = 123;
  assert.equal(b.rhythmProfiles.normal.defaults.rate, before);
  assert.equal(b.createSignal({preset:"normal"}).config.rate, before);
});

test("browser compatibility path matches the isolated engine across every preset and lead", () => {
  const context = vm.createContext({window:{}});
  for (const file of ["data/rhythm-profiles.js","js/ecg-leads.js","js/ecg-rhythms.js","js/ecg-math.js","js/ecg-artifacts.js","js/ecg-wave.js","js/ecg-inspection.js"]) {
    vm.runInContext(fs.readFileSync(path.join(__dirname,"..",file),"utf8"), context);
  }
  const browser = context.window.ECG, core = createEngine();
  for (const preset of Object.keys(core.rhythmProfiles)) {
    for (const noiseType of ["clean","baseline","mains","mains60","muscle","motion"]) {
      const config = {preset,seed:991,noiseType,noiseAmount:35};
      const a = browser.createSignal(config), b = core.createSignal(config);
      assert.equal(JSON.stringify(a.timeline), JSON.stringify(b.timeline), preset);
      for (const right of [false,true]) for (const lead of core.leadOrder(right)) {
        for (let ms=0;ms<=4000;ms+=37) {
          assert.equal(a.sample(lead,ms), b.sample(lead,ms), preset+" "+lead+" "+ms);
        }
      }
    }
  }
});

test("compact pulse and calibrated sample frame", () => {
  const engine=createEngine(), {math,inspection}=engine;
  assert.equal(math.pulse(50,0,100),1);
  assert.equal(math.pulse(100,0,100),0);
  const settings={preset:"normal",rate:75,seed:151};
  const frame=inspection.sampleFrame(settings,{leads:["II","V1"]});
  assert.equal(frame.provenance,"synthetic");
  assert.equal(frame.sampleCount,1000);
  assert.equal(frame.stepMs,4);
  assert.equal(frame.events.ventricular.meanIntervalMs,800);
  const signal=engine.createSignal(settings,0,4000);
  for(const c of frame.channels) for(let i=0;i<c.valuesMv.length;i++) assert.equal(c.valuesMv[i],signal.sample(c.lead,i*4));
  assert.throws(()=>inspection.sampleFrame(settings,{leads:["invalid"]}));
  assert.equal(inspection.sampleFrame({preset:"afib"}).events.atrial.count,0);
  const block=inspection.sampleFrame({preset:"av3",rate:40,atrialRate:80},{endMs:8000});
  assert.equal(block.events.atrial.observedRateBpm,80);
  assert.equal(block.events.ventricular.observedRateBpm,40);
});
