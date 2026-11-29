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
/* ============================================================
   ECG LEAD CONFIGURATION
============================================================ */

ECG.leads = [
  "I", "aVR", "V1", "V4",
  "II", "aVL", "V2", "V5",
  "III", "aVF", "V3", "V6"
];

ECG.chestLeadNames = function chestLeadNames(rightSided = false) {
  return ["V1", "V2", ...[3, 4, 5, 6].map(number => "V" + number + (rightSided ? "R" : ""))];
};
ECG.leadOrder = function leadOrder(rightSided = false, columns = 4) {
  const chest = ECG.chestLeadNames(rightSided);
  if (columns === 2) return ["I", "II", "III", "aVR", "aVL", "aVF"].flatMap((lead, index) => [lead, chest[index]]);
  return ECG.leads.map(lead => /^V[1-6]$/.test(lead) ? chest[Number(lead[1]) - 1] : lead);
};

/* Independent component axes. The limb leads are derived from I and II. */
ECG.leadShape = {
  I:   [0.70, 0.68, 0.74, 0.70, 0.68],
  II:  [1.00, 1.00, 1.00, 1.00, 1.00],
  V1:  [-0.28, 0.03, 0.20, 1.65, -0.30],
  V2:  [0.38, 0.12, 0.37, 1.65, 0.38],
  V3:  [0.56, 0.35, 0.71, 1.28, 0.82],
  V4:  [0.78, 0.55, 1.06, 0.84, 1.15],
  V5:  [0.81, 0.77, 1.15, 0.43, 1.10],
  V6:  [0.76, 0.76, 0.95, 0.27, 0.95],
  // Synthetic right-chest projections for the V1/V2 + V3R–V6R variant.
  V3R: [-0.19, 0.10, 0.36, 1.48, -0.15],
  V4R: [-0.08, 0.07, 0.28, 1.30, 0.08],
  V5R: [0.10, 0.05, 0.22, 1.10, 0.22],
  V6R: [0.22, 0.05, 0.18, 0.92, 0.30]
};
ECG.limbLeadMix = {
  III: [-1, 1], aVR: [-0.5, -0.5], aVL: [1, -0.5], aVF: [-0.5, 1]
};
});
