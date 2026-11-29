"use strict";

// The same four source modules used by the browser, without DOM or global state.
const installers = [
  require("../data/rhythm-profiles.js"),
  require("../js/ecg-leads.js"),
  require("../js/ecg-rhythms.js"),
  require("../js/ecg-wave.js")
];

function createEngine() {
  const engine = {};
  for (const install of installers) install(engine);
  return engine;
}

module.exports = { createEngine };
