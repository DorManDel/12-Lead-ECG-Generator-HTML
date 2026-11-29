/* ============================================================
   ECG 12 LEAD GENERATOR - MAIN SCRIPT
   Educational simulator only. Not for diagnosis.
============================================================ */

/* ============================================================
   PROJECT MAP - SCRIPT.JS
   ============================================================

   00. App Namespace
   01. Canvas Setup
   02. DOM References
   03. Preferences / Local Storage
   04. Safety + Debug Helpers
   05. Math Helpers
   06. ECG Wave Generator
   07. Draw Helpers
   08. Main Render Function
   09. UI Events
   10. App Init

   Tip:
   Use Ctrl + F and search "#region 08" to jump to events.

============================================================ */


/* #region 00 - App Namespace */

window.ECG = window.ECG || {};

/* #endregion */


/* #region 01 - Canvas Setup */

const canvas = document.getElementById("ecgCanvas");
const ctx = canvas.getContext("2d");

/* #endregion */


/* #region 02 - DOM References */

const controls = {
  heartRate: document.getElementById("heartRate"),
  heartRateHint: document.getElementById("heartRateHint"),
  rhythm: document.getElementById("rhythm"),
  noiseLevel: document.getElementById("noiseLevel"),


  recommendedHrBtn: document.getElementById("recommendedHrBtn"),

  fitPageScaleBtn: document.getElementById("fitPageScaleBtn"),

  printBtn: document.getElementById("printBtn"),
  settingsBtn: document.getElementById("settingsBtn"),

  ecgControlsBtn: document.getElementById("ecgControlsBtn"),
  ecgControlsOverlay: document.getElementById("ecgControlsOverlay"),
  closeEcgControlsBtn: document.getElementById("closeEcgControlsBtn"),
  closeEcgControlsFooterBtn: document.getElementById("closeEcgControlsFooterBtn"),

  manualBtn: document.getElementById("manualBtn"),
  manualOverlay: document.getElementById("manualOverlay"),
  closeManualBtn: document.getElementById("closeManualBtn"),
  closeManualFooterBtn: document.getElementById("closeManualFooterBtn"),

  drawerPrSlider: document.getElementById("drawerPrSlider"),
  drawerPrValue: document.getElementById("drawerPrValue"),

  drawerPHeightSlider: document.getElementById("drawerPHeightSlider"),
  drawerPHeightValue: document.getElementById("drawerPHeightValue"),

  drawerQDepthSlider: document.getElementById("drawerQDepthSlider"),
  drawerQDepthValue: document.getElementById("drawerQDepthValue"),

  drawerRHeightSlider: document.getElementById("drawerRHeightSlider"),
  drawerRHeightValue: document.getElementById("drawerRHeightValue"),

  drawerSDepthSlider: document.getElementById("drawerSDepthSlider"),
  drawerSDepthValue: document.getElementById("drawerSDepthValue"),

  drawerTHeightSlider: document.getElementById("drawerTHeightSlider"),
  drawerTHeightValue: document.getElementById("drawerTHeightValue"),

  drawerQrsWidthSlider: document.getElementById("drawerQrsWidthSlider"),
  drawerQrsWidthValue: document.getElementById("drawerQrsWidthValue"),

  drawerTWidthSlider: document.getElementById("drawerTWidthSlider"),
  drawerTWidthValue: document.getElementById("drawerTWidthValue"),

  drawerResetWaveformBtn: document.getElementById("drawerResetWaveformBtn"),

  settingsOverlay: document.getElementById("settingsOverlay"),
  closeSettingsBtn: document.getElementById("closeSettingsBtn"),
  saveSettingsBtn: document.getElementById("saveSettingsBtn"),
  resetSettingsBtn: document.getElementById("resetSettingsBtn"),

  darkModeToggle: document.getElementById("darkModeToggle"),

  pageScaleSlider: document.getElementById("pageScaleSlider"),
  pageScaleValue: document.getElementById("pageScaleValue"),

  signalHeightSlider: document.getElementById("signalHeightSlider"),
  signalHeightValue: document.getElementById("signalHeightValue"),
  rightSidedToggle: document.getElementById("rightSidedToggle"),


  gridOpacitySlider: document.getElementById("gridOpacitySlider"),
  gridOpacityValue: document.getElementById("gridOpacityValue"),
};

/* #endregion */


/* #region 03 - Preferences / Local Storage */

const DEFAULT_PREFS = {
  darkMode: false,
  pageScale: 88,
  signalHeight: 100,
  gridOpacity: 100,

  heartRate: 75,
  rhythm: "normal",
  noiseLevel: "0",
  rightSided: false,

  pr: 160,

  pHeightScale: 100,
  qDepthScale: 100,
  rHeightScale: 100,
  sDepthScale: 100,
  tHeightScale: 100,
  qrsWidthScale: 100,
  tWidthScale: 100
};

const STORAGE_KEY = "dor_ecg_generator_prefs_v2";

let prefs = { ...DEFAULT_PREFS };

/**
 * Loads saved user preferences from localStorage.
 *
 * If no preferences exist, the app uses DEFAULT_PREFS.
 *
 * Time Complexity: O(1)
 * Space Complexity: O(1)
 */
function loadPrefs() {
  const saved = localStorage.getItem(STORAGE_KEY);

  if (!saved) {
    prefs = { ...DEFAULT_PREFS };
    return;
  }

  try {
    prefs = { ...DEFAULT_PREFS, ...JSON.parse(saved) };
  } catch (error) {
    console.warn("Could not parse saved ECG preferences. Using defaults.", error);
    prefs = { ...DEFAULT_PREFS };
  }
}

/**
 * Saves the current preferences to localStorage.
 *
 * Time Complexity: O(1)
 * Space Complexity: O(1)
 */
function savePrefs() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
}

/**
 * Reads all current UI values into the prefs object.
 *
 * Time Complexity: O(1)
 * Space Complexity: O(1)
 */
function readPrefsFromUI() {
  prefs.darkMode = controls.darkModeToggle.checked;
  prefs.pageScale = Number(controls.pageScaleSlider.value);
  prefs.signalHeight = Number(controls.signalHeightSlider.value);
  prefs.rightSided = controls.rightSidedToggle.checked;
  prefs.gridOpacity = Number(controls.gridOpacitySlider.value);

  prefs.heartRate = Number(controls.heartRate.value);
  prefs.rhythm = controls.rhythm.value;
  prefs.noiseLevel = controls.noiseLevel.value;


  /*** Waveform Scales - Drawer Source ***/
  prefs.pr = Number(controls.drawerPrSlider.value);

  prefs.pHeightScale = Number(controls.drawerPHeightSlider.value);
  prefs.qDepthScale = Number(controls.drawerQDepthSlider.value);
  prefs.rHeightScale = Number(controls.drawerRHeightSlider.value);
  prefs.sDepthScale = Number(controls.drawerSDepthSlider.value);
  prefs.tHeightScale = Number(controls.drawerTHeightSlider.value);
  prefs.qrsWidthScale = Number(controls.drawerQrsWidthSlider.value);
  prefs.tWidthScale = Number(controls.drawerTWidthSlider.value);
}

/**
 * Applies the current prefs object back into the UI.
 *
 * This keeps the HTML controls synchronized with localStorage.
 *
 * Time Complexity: O(1)
 * Space Complexity: O(1)
 */
function applyPrefsToUI() {
  document.body.classList.toggle("dark-mode", prefs.darkMode);

  controls.darkModeToggle.checked = prefs.darkMode;
  controls.pageScaleSlider.value = prefs.pageScale;
  controls.signalHeightSlider.value = prefs.signalHeight;
  controls.rightSidedToggle.checked = prefs.rightSided;
  controls.gridOpacitySlider.value = prefs.gridOpacity;

  controls.heartRate.value = prefs.heartRate;
  controls.rhythm.value = Object.hasOwn(window.ECG.rhythmProfiles, prefs.rhythm) ? prefs.rhythm : "normal";
  controls.noiseLevel.value = prefs.noiseLevel;


  controls.drawerPrSlider.value = prefs.pr;

  controls.drawerPHeightSlider.value = prefs.pHeightScale;
  controls.drawerQDepthSlider.value = prefs.qDepthScale;
  controls.drawerRHeightSlider.value = prefs.rHeightScale;
  controls.drawerSDepthSlider.value = prefs.sDepthScale;
  controls.drawerTHeightSlider.value = prefs.tHeightScale;
  controls.drawerQrsWidthSlider.value = prefs.qrsWidthScale;
  controls.drawerTWidthSlider.value = prefs.tWidthScale;

  updateDrawerLabels();

  updateSettingsLabels();
  updateHeartRateHint();

  document.documentElement.style.setProperty("--ecg-scale", prefs.pageScale / 100);
}

/**
 * Updates visible values next to each settings slider.
 *
 * Time Complexity: O(1)
 * Space Complexity: O(1)
 */
function desktopDefault(key) {
  const defaults = getProfile(controls.rhythm.value).defaults;
  return key === "qrs" || key === "twidth" ? 100 : defaults[key];
}

function updateSettingsLabels() {
  for (const input of document.querySelectorAll('input[type="range"]')) {
    const key = waveFields[input.id];
    window.ECG.glassRange.update(input, key ? desktopDefault(key) : undefined);
  }
  controls.pageScaleValue.textContent = `${controls.pageScaleSlider.value}%`;
  controls.signalHeightValue.textContent = controls.signalHeightSlider.value + "%";
  controls.gridOpacityValue.textContent = `${controls.gridOpacitySlider.value}%`;

}



/**
 * Updates visible values inside the ECG drawer.
 *
 * Time Complexity: O(1)
 * Space Complexity: O(1)
 */
function updateDrawerLabels() {
  controls.drawerPrValue.textContent = `${controls.drawerPrSlider.value} ms`;
  controls.drawerPHeightValue.textContent = `${controls.drawerPHeightSlider.value}%`;
  controls.drawerQDepthValue.textContent = `${controls.drawerQDepthSlider.value}%`;
  controls.drawerRHeightValue.textContent = `${controls.drawerRHeightSlider.value}%`;
  controls.drawerSDepthValue.textContent = `${controls.drawerSDepthSlider.value}%`;
  controls.drawerTHeightValue.textContent = `${controls.drawerTHeightSlider.value}%`;
  controls.drawerQrsWidthValue.textContent = `${controls.drawerQrsWidthSlider.value}%`;
  controls.drawerTWidthValue.textContent = `${controls.drawerTWidthSlider.value}%`;
}


/**
 * Updates the small heart-rate recommendation text according to rhythm.
 *
 * Time Complexity: O(1)
 * Space Complexity: O(1)
 */
function updateHeartRateHint() {
  const profile = getProfile(controls.rhythm.value);
  controls.heartRate.disabled = profile.rate === null;
  controls.recommendedHrBtn.disabled = profile.rate === null;
  controls.heartRateHint.textContent = profile.rate === null ? "No organized heart rate" : "Preset default: " + profile.rate + " BPM";
}

/**
 * Resets all preferences to the default app state.
 *
 * Time Complexity: O(1)
 * Space Complexity: O(1)
 */
function resetPrefs() {
  localStorage.removeItem(STORAGE_KEY);
  prefs = { ...DEFAULT_PREFS };

  applyPrefsToUI();
  savePrefs();
  drawAllLeads(false);
}

/**
 * Resets ECG-related controls for the currently selected rhythm.
 *
 * This resets:
 * - HR to the default value of the selected rhythm
 * - Signal height
 * - PR interval
 * - P/Q/R/S/T morphology sliders
 * - QRS/T width sliders
 *
 * It does not reset:
 * - Dark mode
 * - Page scale
 * - Grid opacity
 * - Selected rhythm
 * - Noise level
 *
 * Time Complexity: O(1)
 * Space Complexity: O(1)
 */
function resetWaveformPrefs() {
  const selectedRhythm = controls.rhythm.value;
  const selectedProfile = getProfile(selectedRhythm);

  prefs.heartRate = selectedProfile.defaults.rate;

  prefs.signalHeight = DEFAULT_PREFS.signalHeight;
  prefs.pr = selectedProfile.defaults.pr;

  prefs.pHeightScale = selectedProfile.defaults.p;
  prefs.qDepthScale = selectedProfile.defaults.q;
  prefs.rHeightScale = selectedProfile.defaults.r;
  prefs.sDepthScale = selectedProfile.defaults.s;
  prefs.tHeightScale = selectedProfile.defaults.tw;
  prefs.qrsWidthScale = DEFAULT_PREFS.qrsWidthScale;
  prefs.tWidthScale = DEFAULT_PREFS.tWidthScale;

  applyPrefsToUI();
  updateHeartRateHint();
  updateDrawerLabels();

  savePrefs();
  drawAllLeads(false);
}

/**
 * Reads settings, saves them, updates UI labels/hints,
 * and redraws the ECG.
 *
 * Used by sliders and select controls for live updates.
 *
 * Time Complexity: O(W)
 * Space Complexity: O(1)
 */
function liveUpdateSettings() {
  readPrefsFromUI();
  savePrefs();

  updateSettingsLabels();
  updateHeartRateHint();

  document.documentElement.style.setProperty("--ecg-scale", prefs.pageScale / 100);
  document.body.classList.toggle("dark-mode", prefs.darkMode);

  drawAllLeads(false);
}

/* #endregion */


/* #region 04 - Safety + Debug Helpers */

/**
 * Checks that required DOM elements and ECG modules exist.
 *
 * This helps locate bugs quickly in the browser console.
 *
 * Time Complexity: O(N)
 * Space Complexity: O(N)
 */
function assertRequiredElements() {
  const missing = Object.entries(controls)
    .filter(([, element]) => !element)
    .map(([name]) => name);

  if (missing.length > 0) {
    console.error("Missing DOM elements:", missing);
    return false;
  }

  if (!window.ECG.drawGrid) {
    console.error("ECG.drawGrid is missing. Check js/ecg-grid.js.");
    return false;
  }

  if (!window.ECG.leads || !window.ECG.createSignal) {
    console.error("ECG leads are missing. Check js/ecg-leads.js.");
    return false;
  }

  if (!window.ECG.rhythmProfiles) {
    console.error("ECG rhythm profiles are missing. Check data/rhythm-profiles.js.");
    return false;
  }

  return true;
}

/* #endregion */


function getProfile(rhythm) {
  return window.ECG.rhythmProfiles[rhythm] || window.ECG.rhythmProfiles.normal;
}

const waveFields = {
  drawerPrSlider: "pr", drawerPHeightSlider: "p", drawerQDepthSlider: "q",
  drawerRHeightSlider: "r", drawerSDepthSlider: "s", drawerTHeightSlider: "tw",
  drawerQrsWidthSlider: "qrs", drawerTWidthSlider: "twidth"
};

function createCurrentSignal() {
  const defaults = getProfile(prefs.rhythm).defaults;
  return window.ECG.createSignal({
    preset: prefs.rhythm, rate: prefs.heartRate || defaults.rate,
    pr: prefs.pr, p: prefs.pHeightScale, q: prefs.qDepthScale, r: prefs.rHeightScale,
    s: prefs.sDepthScale, tw: prefs.tHeightScale,
    qrs: defaults.qrs * prefs.qrsWidthScale / 100,
    twidth: defaults.twidth * prefs.tWidthScale / 100,
    noiseType: Number(prefs.noiseLevel) ? "muscle" : "clean",
    noiseAmount: Number(prefs.noiseLevel) / .06 * 100
  }, 0, 15000);
}

/* #region 07 - Draw Helpers */

/**
 * Draws the ECG calibration pulse.
 *
 * Time Complexity: O(1)
 * Space Complexity: O(1)
 */
function drawCalibrationPulse(x, y, gain) {
  const { speed, pulseMs, pulseMv } = window.ECG.calibration;
  const unit = 10;
  const rise = gain * pulseMv * unit;
  const span = speed * pulseMs / 1000 * unit;
  ctx.save();
  ctx.strokeStyle = "#111";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(x + 14, y);
  ctx.lineTo(x + 14, y - rise);
  ctx.lineTo(x + 14 + span, y - rise);
  ctx.lineTo(x + 14 + span, y);
  ctx.lineTo(x + 27 + span, y);
  ctx.stroke();
  ctx.restore();
}

/**
 * Safely attaches an event listener only if the element exists.
 *
 * This prevents the whole page from breaking if an ID is missing.
 *
 * Time Complexity: O(1)
 * Space Complexity: O(1)
 */
function safeAddEvent(element, eventName, handler) {
  if (!element) {
    return;
  }

  element.addEventListener(eventName, handler);
}

/**
 * Draws a small ownership watermark on the ECG print.
 *
 * Time Complexity: O(1)
 * Space Complexity: O(1)
 */
function drawWatermark() {
  ctx.save();

  ctx.globalAlpha = 0.34;
  ctx.fillStyle = "#111";
  ctx.font = "600 36px Rubik, Arial";
  ctx.textAlign = "right";
  ctx.direction = "ltr";

  ctx.fillText("Made by Dor Mandel", canvas.width - 40, canvas.height - 75);

  ctx.restore();
}

function drawLead(lane, gain) {
  const { lead, x, y, height, samples } = lane;
  const baseline = y + height * .57;
  const pixelsPerMv = gain * 10;

  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, samples.length, height);
  ctx.clip();
  ctx.fillStyle = "#111";
  ctx.textAlign = "left";
  ctx.direction = "ltr";
  ctx.font = "700 22px Rubik, Arial";
  ctx.fillText(lead, x + 8, y + 26);
  ctx.beginPath();
  ctx.strokeStyle = "#171717";
  ctx.lineWidth = 2.2;
  for (const [px, sample] of samples.entries()) {
    const drawY = baseline - sample * pixelsPerMv;
    if (px === 0) ctx.moveTo(x, drawY);
    else ctx.lineTo(x + px, drawY);
  }
  ctx.stroke();
  ctx.restore();
}

/* #endregion */


/* #region 08 - Main Render Function */

/**
 * Redraws the entire ECG sheet.
 *
 * Steps:
 * 1. Optionally reads UI values.
 * 2. Gets selected rhythm profile.
 * 3. Draws ECG grid.
 * 4. Draws calibration pulse.
 * 5. Draws all 12 leads.
 * 6. Draws long Lead II rhythm strip.
 * 7. Draws watermark.
 *
 * Time Complexity: O(12W + R)
 * Space Complexity: O(1)
 */
function drawAllLeads(shouldReadUI = true) {
  if (shouldReadUI) {
    readPrefsFromUI();
    savePrefs();
  }

  const signal = createCurrentSignal();
  window.ECG.drawGrid(ctx, canvas, { opacity: prefs.gridOpacity / 100 });
  const marginX = 105;
  const marginY = 132;
  const leadWidth = 365;
  const leadHeight = 200;
  const msPerPixel = 1000 / (window.ECG.calibration.speed * 10);

  const sampleLane = (lead, x, y, width, height, startMs) => ({
    lead, x, y, height,
    samples: Array.from({ length: width }, (_, index) => signal.sample(lead, startMs + index * msPerPixel))
  });
  const lanes = window.ECG.leadOrder(prefs.rightSided).map((lead, index) => {
    const col = index % 4;
    const row = Math.floor(index / 4);
    return sampleLane(lead, marginX + col * leadWidth, marginY + row * leadHeight,
      leadWidth - 28, leadHeight - 34, col * leadWidth * msPerPixel);
  });
  lanes.push(sampleLane("II", marginX, 770, 1430, 170, 0));

  // Set one display gain for all lanes, with headroom for the full slider range.
  const maxScale = Number(controls.signalHeightSlider.max) / 100;
  const fitted = Math.min(...lanes.map(lane => window.ECG.maxTraceGain(lane.samples, lane.height, 10)));
  const viewGain = Math.min(window.ECG.calibration.gain, fitted / maxScale) * prefs.signalHeight / 100;
  for (const lane of lanes) drawLead(lane, viewGain);
  drawCalibrationPulse(20, marginY + (leadHeight - 34) * .57, viewGain);
  document.getElementById("desktopGain").textContent = `Display gain: ${viewGain.toFixed(1)} mm/mV`;
  canvas.setAttribute("aria-label", prefs.rightSided ? "Right-sided 12-lead ECG" : "Standard 12-lead ECG");

  drawWatermark();
}

/* #endregion */


/* #region 09 - UI Events */

/**
 * Opens the settings popup.
 *
 * Time Complexity: O(1)
 * Space Complexity: O(1)
 */
function openSettings() {
  controls.settingsOverlay.classList.remove("hidden");
  controls.settingsOverlay.classList.remove("is-closing");
}

/**
 * Closes the settings popup.
 *
 * Time Complexity: O(1)
 * Space Complexity: O(1)
 */
function closeSettings() {
  controls.settingsOverlay.classList.add("is-closing");

  window.setTimeout(function () {
    controls.settingsOverlay.classList.add("hidden");
    controls.settingsOverlay.classList.remove("is-closing");
  }, 160);
}

/**
 * Opens the manual drawer.
 *
 * Time Complexity: O(1)
 * Space Complexity: O(1)
 */
function openManual() {
  if (!controls.manualOverlay) {
    return;
  }

  controls.manualOverlay.classList.remove("hidden");
  controls.manualOverlay.classList.remove("is-closing");
}

/**
 * Closes the manual drawer with the same left drawer animation
 * used by Page Settings.
 *
 * Time Complexity: O(1)
 * Space Complexity: O(1)
 */
function closeManual() {
  if (!controls.manualOverlay || controls.manualOverlay.classList.contains("hidden")) {
    return;
  }

  controls.manualOverlay.classList.add("is-closing");

  window.setTimeout(function () {
    controls.manualOverlay.classList.add("hidden");
    controls.manualOverlay.classList.remove("is-closing");
  }, 160);
}

/**
 * Opens the ECG waveform controls drawer.
 *
 * Time Complexity: O(1)
 * Space Complexity: O(1)
 */
function openEcgControls() {
  controls.ecgControlsOverlay.classList.remove("hidden");
  controls.ecgControlsOverlay.classList.remove("is-closing");
  updateDrawerLabels();
}


/**
 * Closes the ECG waveform controls drawer with an out animation.
 *
 * Time Complexity: O(1)
 * Space Complexity: O(1)
 */
function closeEcgControls() {
  controls.ecgControlsOverlay.classList.add("is-closing");

  window.setTimeout(function () {
    controls.ecgControlsOverlay.classList.add("hidden");
    controls.ecgControlsOverlay.classList.remove("is-closing");
  }, 160);
}

/* EVENT LISTENERS :*/

/* Print button event - triggers the browser's print dialog.
 *
 * Time Complexity: O(1)
 * Space Complexity: O(1)
 */
const printOptions = document.getElementById("desktopPrintOptions");
const printRhythm = document.getElementById("desktopPrintRhythm");
let includeRhythmOnPrint = false;

controls.printBtn.addEventListener("click", () => {
  printRhythm.checked = false;
  printOptions.showModal();
});
document.getElementById("desktopPrintCancel").onclick = () => printOptions.close();
document.getElementById("desktopPrintContinue").onclick = () => {
  includeRhythmOnPrint = printRhythm.checked;
  printOptions.close();
  window.print();
};

controls.settingsBtn.addEventListener("click", openSettings);

controls.ecgControlsBtn.addEventListener("click", openEcgControls);
controls.closeEcgControlsBtn.addEventListener("click", closeEcgControls);
controls.closeEcgControlsFooterBtn.addEventListener("click", closeEcgControls);

controls.ecgControlsOverlay.addEventListener("click", function (event) {
  if (event.target === controls.ecgControlsOverlay) {
    closeEcgControls();
  }
});

controls.closeSettingsBtn.addEventListener("click", closeSettings);

controls.saveSettingsBtn.addEventListener("click", function () {
  liveUpdateSettings();
  closeSettings();
});

controls.resetSettingsBtn.addEventListener("click", resetPrefs);

controls.settingsOverlay.addEventListener("click", function (event) {
  if (event.target === controls.settingsOverlay) {
    closeSettings();
  }
});

/* Manual drawer events */
safeAddEvent(controls.manualBtn, "click", openManual);
safeAddEvent(controls.closeManualBtn, "click", closeManual);
safeAddEvent(controls.closeManualFooterBtn, "click", closeManual);

safeAddEvent(controls.manualOverlay, "click", function (event) {
  if (event.target === controls.manualOverlay) {
    closeManual();
  }
});


controls.recommendedHrBtn.addEventListener("click", function () {
  const selectedRhythm = controls.rhythm.value;

  const recommendedRate = getProfile(selectedRhythm).defaults.rate;

  controls.heartRate.value = recommendedRate;

  liveUpdateSettings();
});


document.addEventListener("keydown", function (event) {
  if (event.key === "Escape") {
    closeSettings();
    closeEcgControls();
    closeManual();
  }
});

/* Sets page scale to 88% for optimal fit on A4 paper at 25mm/s.*/
controls.fitPageScaleBtn.addEventListener("click", function () {
  controls.pageScaleSlider.value = 88;
  liveUpdateSettings();
});

/**
 * Live page-setting controls.
 *
 * These controls affect page view and ECG drawing:
 * - Dark mode
 * - ECG page scale
 * - Signal height
 * - Grid opacity
 *
 * Time Complexity: O(1) per event
 * Space Complexity: O(1)
 */
[
  controls.darkModeToggle,
  controls.pageScaleSlider,
  controls.signalHeightSlider,
  controls.gridOpacitySlider
].forEach(function (input) {
  input.addEventListener("input", liveUpdateSettings);
  input.addEventListener("change", liveUpdateSettings);
});

[
  controls.heartRate,
  controls.noiseLevel,
  controls.rightSidedToggle,
].forEach(function (input) {
  input.addEventListener("input", liveUpdateSettings);
  input.addEventListener("change", liveUpdateSettings);
});

[
  controls.drawerPrSlider,
  controls.drawerPHeightSlider,
  controls.drawerQDepthSlider,
  controls.drawerRHeightSlider,
  controls.drawerSDepthSlider,
  controls.drawerTHeightSlider,
  controls.drawerQrsWidthSlider,
  controls.drawerTWidthSlider
].forEach(function (input) {
  input.addEventListener("input", function () {
    liveUpdateSettings();
    updateDrawerLabels();
  });
});

controls.rhythm.addEventListener("change", () => {
  prefs.rhythm = controls.rhythm.value;
  resetWaveformPrefs();
});

window.addEventListener("beforeprint", () => {
  readPrefsFromUI();
  document.getElementById("printPaper").innerHTML = window.ECG.printSheet(createCurrentSignal(), prefs.gridOpacity / 100, prefs.rightSided, includeRhythmOnPrint);
});

window.addEventListener("afterprint", () => { includeRhythmOnPrint = false; });

controls.drawerResetWaveformBtn.addEventListener("click", function () {
  resetWaveformPrefs();
  updateDrawerLabels();
});

/* #endregion */


/* #region 10 - App Init */

if (assertRequiredElements()) {
  for (const [id, profile] of Object.entries(window.ECG.rhythmProfiles)) {
    let group = Array.from(controls.rhythm.children).find(element => element.label === profile.group);
    if (!group) {
      group = document.createElement("optgroup");
      group.label = profile.group;
      controls.rhythm.append(group);
    }
    group.append(new Option(profile.label, id));
  }
  for (const input of document.querySelectorAll('input[type="range"]')) {
    const key = waveFields[input.id];
    const defaultValue = key ? desktopDefault(key) : input === controls.signalHeightSlider ? 100 : undefined;
    window.ECG.glassRange.attach(input, { defaultValue });
  }
  loadPrefs();
  applyPrefsToUI();
  drawAllLeads(false);
}

/* #endregion */
const desktopTip = document.getElementById("desktopTip");
let desktopTipAnchor;

function hideDesktopTip() {
  if (!desktopTipAnchor) return;
  desktopTipAnchor.removeAttribute("aria-describedby");
  desktopTipAnchor = null;
  desktopTip.hidden = true;
}

function showDesktopTip(anchor) {
  if (!anchor || anchor === desktopTipAnchor) return;
  hideDesktopTip();
  const key = anchor.dataset.ecgTip;
  const { education } = window.ECG;
  const profile = getProfile(controls.rhythm.value);
  const settings = {
    heart: ["Heart rate", "Adjusts the simulated beat rate in BPM. " + education.presetHint(profile)],
    recommended: ["Recommended", education.presetHint(profile) + " This resets the simulator's BPM for the current rhythm."],
    rhythm: [profile.label, profile.description + " " + education.presetHint(profile)],
    noise: ["Noise", "Adds simulated muscle interference. Clean disables the artifact. Higher levels increase its amplitude."],
    right: ["Right-sided ECG", "Displays V3R–V6R instead of V3–V6, with standard limb leads, V1 and V2. Also applies to Print / PDF."],
    height: ["Signal height", "Changes screen amplitude from left to right. The print gain remains 10 mm/mV."]
  };
  const label = anchor.querySelector(".drawer-label span")?.textContent.replace(/:$/, "");
  const [title, message] = settings[key] ?? [label, education.waveTips[key]];

  desktopTipAnchor = anchor;
  anchor.setAttribute("aria-describedby", "desktopTip");
  desktopTip.innerHTML = `<strong>${title}</strong><span>${message}</span>${education.waveDiagram(key)}`;
  desktopTip.hidden = false;
  const target = anchor.getBoundingClientRect();
  const tooltip = desktopTip.getBoundingClientRect();
  const left = Math.min(innerWidth - tooltip.width - 10, Math.max(10, target.left));
  const below = target.bottom + 8;
  const top = below + tooltip.height <= innerHeight ? below : Math.max(10, target.top - tooltip.height - 8);
  desktopTip.style.left = left + "px";
  desktopTip.style.top = top + "px";
}

for (const [enter, leave] of [["pointerover", "pointerout"], ["focusin", "focusout"]]) {
  document.addEventListener(enter, event => showDesktopTip(event.target.closest("[data-ecg-tip]")));
  document.addEventListener(leave, event => {
    if (!desktopTipAnchor || desktopTipAnchor.contains(event.relatedTarget)) return;
    hideDesktopTip();
  });
}
controls.rhythm.addEventListener("change", () => {
  const anchor = desktopTipAnchor;
  if (anchor?.dataset.ecgTip !== "rhythm") return;
  hideDesktopTip();
  showDesktopTip(anchor);
});
window.addEventListener("resize", hideDesktopTip);
document.addEventListener("scroll", hideDesktopTip, true);
