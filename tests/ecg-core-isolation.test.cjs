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
  for (const file of ["data/rhythm-profiles.js","js/ecg-leads.js","js/ecg-rhythms.js","js/ecg-wave.js"]) {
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
