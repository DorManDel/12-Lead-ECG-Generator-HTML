'use strict';

const ECG = window.ECG;
const $ = id => document.getElementById(id);
const app = $("app");
const sheet = $("sheet");
const graph = $("graphHolder");
const svg = $("ecgSvg");
const motionPreference = matchMedia("(prefers-reduced-motion: reduce)");
const info = $("info");
const pickers = {
  lead: { trigger: $("leadPicker"), panel: $("leadOptions") },
  rhythm: { trigger: $("rhythmPicker"), panel: $("rhythmOptions") }
};
const limbLeads = ["I", "II", "III", "aVR", "aVL", "aVF"];
const leadLabel = lead => lead === "All" ? (prefs.rightSided ? "12 leads · Right-sided" : "12 leads") : "Lead " + lead;
const options = ECG.rhythmProfiles;
const noiseTypes = {
  clean: "Clean", baseline: "Baseline wander", muscle: "Muscle tremor",
  mains: "50 Hz interference", mains60: "60 Hz interference", motion: "Motion artifact"
};
const defaultArtifactLevel = 35;
const rateRange = ECG.rateRange;
const controls = {
  rate: { label: "Heart rate", ...rateRange, step: 1, unit: "BPM", help: "Sets the underlying ventricular timing. For a regular rhythm, RR = 60,000 / BPM in milliseconds." },
  atrialRate: { label: "Atrial rate", ...rateRange, step: 1, unit: "BPM", help: "Sets the separate P-wave clock in complete AV block." },
  pr: { label: "PR interval", min: 60, max: 500, step: 1, unit: "ms", help: "Time from the beginning of the P wave to the start of a conducted QRS." },
  p: { label: "P height", min: 0, max: 400, step: 5, unit: "%", icon: "p-wave", help: "Scales the amplitude of the atrial depolarization wave." },
  q: { label: "Q depth", min: 0, max: 400, step: 5, unit: "%", icon: "q-depth", help: "Scales the initial negative deflection before the R wave." },
  r: { label: "R height", min: 0, max: 400, step: 5, unit: "%", icon: "r-height", help: "Scales the positive deflection of the QRS complex." },
  s: { label: "S depth", min: 0, max: 400, step: 5, unit: "%", icon: "s-depth", help: "Scales the negative deflection after the R wave." },
  tw: { label: "T height", min: -400, max: 400, step: 5, unit: "%", icon: "t-wave", help: "Scales ventricular repolarization. A negative value reverses the T wave." },
  pwidth: { label: "P width", min: 20, max: 250, step: 5, unit: "ms", icon: "p-wave", help: "Sets the modeled sinus P-wave duration. Premature and retrograde P waves use shorter variants." },
  qwidth: { label: "Q width", min: 25, max: 400, step: 5, unit: "%", icon: "q-depth", help: "Stretches or shortens Q around its center within the QRS window." },
  rwidth: { label: "R width", min: 25, max: 400, step: 5, unit: "%", icon: "r-height", help: "Stretches or shortens R around its center within the QRS window." },
  swidth: { label: "S width", min: 25, max: 400, step: 5, unit: "%", icon: "s-depth", help: "Stretches or shortens S around its center within the QRS window." },
  qrs: { label: "QRS width", min: 30, max: 400, step: 5, unit: "ms", icon: "qrs-width", help: "Sets the overall QRS duration. Escape and premature beats also apply their widening factor." },
  twidth: { label: "T width", min: 20, max: 400, step: 5, unit: "ms", icon: "t-width", help: "Sets the T-wave duration. Heart rate can still affect the position of the wave." },
  noiseAmount: { label: "Noise level", min: 0, max: 100, step: 5, unit: "%", help: "Strength of the selected artifact. Zero gives an artifact-free signal." }
};
const groups = {
  height: ["Wave heights", "Height", "height", ["p", "q", "r", "s", "tw"]],
  timing: ["Timing", "Timing", "clock", ["rate", "atrialRate", "pr"]],
  width: ["Wave widths", "Width", "width", ["pwidth", "qwidth", "rwidth", "swidth", "qrs", "twidth"]],
  noise: ["Noise & artifacts", "Artifacts", "noise", ["noiseAmount"]]
};
const orientationQuery = matchMedia("(orientation: landscape) and (max-height: 600px), (orientation: landscape) and (pointer: coarse)");
const format = (key, value) => value + (controls[key].unit === "%" ? "%" : " " + controls[key].unit);
const icon = name => `<svg width="16" height="16" aria-hidden="true"><use href="#i-${name}"/></svg>`;
const gridSizes = [3, 4, 5, 6];
const screenGains = ["auto", "2.5", "5", "10"];
const prefs = { rightSided: false, theme: "dark", clock: false, gridSize: 4, screenGain: "auto", diagnostics: false };
try {
  const previous = JSON.parse(localStorage.getItem("ecg-v2-ux-prefs") || "{}");
  prefs.theme = previous.theme === "light" ? "light" : "dark";
  prefs.clock = previous.clock === true;
  prefs.rightSided = previous.rightSided === true;
  if (gridSizes.includes(previous.gridSize)) prefs.gridSize = previous.gridSize;
  if (screenGains.includes(previous.screenGain)) prefs.screenGain = previous.screenGain;
  prefs.diagnostics = previous.diagnostics === true;
} catch {}
let state = { preset: "normal", ...options.normal.defaults, seed: 151, noiseType: "clean" };
let orientation = "portrait";
let rotationFrom;
let rotationAnimation;
let activeGroup = "height";
let activePanel = "";
let selectedLead = "All";
let presenter = false;
let zoom = 1;
let centerX = .5;
let centerY = .5;
let paperWidth = 0;
let visibleWidth = 0;
let atStart = true;
let openPicker = "";
let paperHeight = 0;
let layout = { columns: 2, gain: 10 };
let liveRange = null;
let finishDrag;
let signal;
let frame;
let toastTimer;
let wheelGesture = null;
let wheelDragged = false;
let sheetGesture = null;
let waveReference = "";
let guide = null;
let includeRhythmOnPrint = false;

function savePrefs() {
  try { localStorage.setItem("ecg-v2-ux-prefs", JSON.stringify(prefs)); } catch {}
}

function setTheme(theme) {
  prefs.theme = theme;
  app.classList.toggle("light", theme === "light");
  $("themeToggle").classList.toggle("off", theme === "light");
  $("themeToggle").setAttribute("aria-pressed", String(theme === "dark"));
  savePrefs();
}

function setOrientation(value) {
  finishDrag?.();
  cancelSheetDrag();
  if (orientation !== value) {
    if (visibleWidth && paperHeight && !motionPreference.matches) {
      rotationFrom = { width: visibleWidth, height: paperHeight, landscape: value === "landscape" };
    }
    fit();
  }
  pointers.clear();
  closeWheel();
  closePicker();
  orientation = value;
  $("device").classList.toggle("landscape", value === "landscape");
  app.classList.toggle("landscape", value === "landscape");
  $("viewPortrait").classList.toggle("selected", value === "portrait");
  $("viewLandscape").classList.toggle("selected", value === "landscape");
  $("viewPortrait").setAttribute("aria-pressed", String(value === "portrait"));
  $("viewLandscape").setAttribute("aria-pressed", String(value === "landscape"));
  scheduleRender();
}

function setPanel(panel) {
  finishDrag?.();
  cancelSheetDrag();
  closeWheel();
  closePicker();
  activePanel = panel;
  const isNav = panel === "nav";
  const isControls = panel === "controls";
  $("backdrop").classList.toggle("visible", Boolean(panel));
  $("nav").classList.toggle("visible", isNav);
  $("nav").inert = !isNav;
  sheet.classList.toggle("visible", isControls);
  sheet.inert = !isControls;
  $("menuBtn").classList.toggle("open", isNav);
  $("menuBtn").setAttribute("aria-expanded", String(isNav));
  $("waveBtn").setAttribute("aria-expanded", String(isControls));
}

function togglePanel(panel) {
  if (presenter) setPresenter(false);
  const open = activePanel !== panel;
  setPanel(open ? panel : "");
  if (open) $(panel === "nav" ? "navClose" : "sheetClose").focus({ preventScroll: true });
}

function setPresenter(on) {
  if (on) setPanel("");
  if (presenter !== on) fit();
  presenter = on;
  app.classList.toggle("mode-presenter", on);
  const button = $("presentBtn");
  const label = on ? "Exit Presenter" : "Enter Presenter";
  button.setAttribute("aria-label", label);
  button.title = label;
  button.querySelector("use").setAttribute("href", on ? "#i-close" : "#i-expand");
  scheduleRender();
}

function openInfo(title, content) {
  guide = null;
  info.classList.remove("explorer-dialog");
  finishDrag?.();
  closeWheel();
  closePicker();
  $("infoTitle").textContent = title;
  $("infoBody").innerHTML = content;
  if (!info.open) info.showModal();
}

function showToast(message) {
  document.querySelector(".toast")?.remove();
  clearTimeout(toastTimer);
  const note = document.createElement("div");
  note.className = "toast";
  note.setAttribute("role", "status");
  note.textContent = message;
  app.append(note);
  toastTimer = setTimeout(() => note.remove(), 2200);
}

function isAvailable(key) {
  const { pattern, rate } = options[state.preset];
  if (key === "noiseAmount") return state.noiseType !== "clean";
  if (key === "atrialRate") return pattern === "dissociated";
  if (key === "rate") return rate !== null;
  if (["flat", "vf"].includes(pattern)) return false;
  if (key === "p" || key === "pwidth") return !["irregular", "flutter", "ventricular"].includes(pattern);
  if (key === "pr") return !["irregular", "flutter", "ventricular", "junctional", "dissociated"].includes(pattern);
  return true;
}

function controlLabel(key) {
  return key === "rate" && options[state.preset].pattern === "dissociated" ? "Ventricular rate" : controls[key].label;
}

function controlDefault(key) {
  if (key === "noiseAmount" && state.noiseType !== "clean") return defaultArtifactLevel;
  return options[state.preset].defaults[key];
}

function controlRow(key) {
  const { min, max, step, icon: waveIcon } = controls[key];
  const label = controlLabel(key);
  const disabled = isAvailable(key) ? "" : " disabled";
  const afNotice = disabled && state.preset === "afib" && ["p","pwidth","pr"].includes(key)
    ? '<small class="unavailable-reason">No discrete P waves in atrial fibrillation.</small>' : "";
  const symbol = waveIcon ? `<img class="wave-glyph" src="../assets/icons/wave/${waveIcon}.svg" alt="">` : "";
  return `<div class="control-row${disabled ? " unavailable" : ""}" data-row="${key}">
    <div class="row-top"><span class="row-name">${symbol}<span>${label}</span>
    <button type="button" class="row-reset" data-tip="${key}" aria-label="About ${label}">${icon("info")}</button></span>
    <span class="row-value"><b class="value">${format(key, state[key])}</b>
    <button type="button" class="row-reset" data-reset="${key}" aria-label="Reset ${label} to preset default"${disabled}>${icon("reset")}</button></span></div>
    <div class="stepper"><button type="button" data-step="${key}" data-delta="-1" aria-label="Decrease ${label}"${disabled}>−</button>
    <input type="range" data-range="${key}" min="${min}" max="${max}" step="${step}" value="${state[key]}" aria-label="${label}"${disabled}>
    <button type="button" data-step="${key}" data-delta="1" aria-label="Increase ${label}"${disabled}>+</button></div>${afNotice}</div>`;
}

function updateWaveReference(key) {
  const target = $("waveIndicator");
  const supported = activeGroup === "height" || activeGroup === "width";
  const keys = supported ? groups[activeGroup][3].filter(isAvailable) : [];
  const selected = keys.includes(key) ? key : keys[0] ?? "";
  target.hidden = !selected;
  if (!selected) {
    waveReference = "";
    target.innerHTML = "";
    return;
  }
  if (waveReference === selected && target.childElementCount) return;
  waveReference = selected;
  target.innerHTML = `<span>${controlLabel(selected)}</span>${ECG.education.waveIndicator(selected)}`;
}

function drawControls() {
  finishDrag?.();
  updateWaveReference();
  $("tabs").innerHTML = Object.entries(groups).map(([key, [label, short, symbol]]) =>
    `<button type="button" data-group="${key}" class="${key === activeGroup ? "selected" : ""}"
      aria-label="${label}" aria-pressed="${key === activeGroup}">${icon(symbol)}<span>${short}</span></button>`).join("");
  const [label, , , keys] = groups[activeGroup];
  const noise = activeGroup === "noise" ? `<label class="noise-choice">Artifact type
    <select id="noiseType" class="setting-choice">${Object.entries(noiseTypes).map(([key, name]) => `<option value="${key}">${name}</option>`).join("")}</select></label>
    ${state.noiseType === "clean" ? '<p class="control-note">Choose an artifact to adjust its level.</p>' : ""}` : "";
  $("groups").innerHTML = `<article class="group"><h4>${label}<button type="button" data-reset-group>Reset group</button></h4>
    ${noise}${keys.filter(key => key !== "atrialRate" || isAvailable(key)).map(controlRow).join("")}</article>`;
  for (const range of $("groups").querySelectorAll("[data-range]")) {
    const row = range.closest(".control-row");
    const end = ECG.glassRange.attach(range, {
      defaultValue: controlDefault(range.dataset.range),
      onStart(input) {
        finishDrag?.();
        liveRange = input;
        updateWaveReference(range.dataset.range);
        finishDrag = end;
        row.classList.add("live-row");
        sheet.classList.add("is-editing");
      },
      onEnd(input) {
        if (liveRange !== input) return;
        liveRange = null;
        finishDrag = null;
        row.classList.remove("live-row");
        sheet.classList.remove("is-editing");
      }
    });
    range.addEventListener("input", () => setValue(range.dataset.range, range.value));
  }
  if ($("noiseType")) {
    $("noiseType").value = state.noiseType;
    $("noiseType").onchange = event => {
      state.noiseType = event.target.value;
      if (state.noiseType === "clean") state.noiseAmount = 0;
      else if (state.noiseAmount === 0) state.noiseAmount = defaultArtifactLevel;
      drawControls();
      $("noiseType").focus({ preventScroll: true });
      updateSignal();
    };
  }
}

function setValue(key, value) {
  const control = controls[key];
  if (activePanel === "controls") updateWaveReference(key);
  if (!isAvailable(key) || !Number.isFinite(Number(value))) return;
  const aligned = control.min + Math.round((Number(value) - control.min) / control.step) * control.step;
  state[key] = Math.min(control.max, Math.max(control.min, aligned));
  const row = $("groups").querySelector(`[data-row="${key}"]`);
  if (row) {
    const input = row.querySelector("input");
    input.value = state[key];
    ECG.glassRange.update(input);
    row.querySelector(".value").textContent = format(key, state[key]);
  }
  if (key === "rate") syncRate();
  updateSignal();
}

function choosePreset(preset) {
  if (!Object.hasOwn(options, preset)) return;
  state = { preset, ...options[preset].defaults, noiseType: state.noiseType,
    noiseAmount: state.noiseAmount, seed: state.seed };
  updatePicker("rhythm", preset, options[preset].label);
  drawControls();
  syncRate();
  updateSignal();
}

function syncRate() {
  const enabled = isAvailable("rate");
  const input = $("rateInput");
  const next = enabled ? String(state.rate) : "";
  if (input.value !== next) input.value = next;
  input.setAttribute("aria-label", controlLabel("rate") + " in BPM");
  $("rateInput").placeholder = "—";
  for (const id of ["rateInput", "wheelBtn", "recommendedRate"]) $(id).disabled = !enabled;
  $("rateDisplay").textContent = enabled ? next : "—";
  $("recommendedRate").title = ECG.education.presetHint(options[state.preset]);
  $("wheelPrevV").textContent = Math.min(rateRange.max, state.rate + 1);
  $("wheelNextV").textContent = Math.max(rateRange.min, state.rate - 1);
  if (!enabled) closeWheel();
}

function updateSignal() {
  signal = null;
  scheduleRender();
}

function getSignal() {
  return signal ??= ECG.createSignal(state, 0, 24000);
}

function scheduleRender() {
  if (!frame) frame = requestAnimationFrame(renderScreen);
}

function renderScreen() {
  frame = null;
  const w = graph.clientWidth;
  const h = graph.clientHeight;
  if (!w || !h) return;

  const overview = selectedLead === "All";
  const columns = w < 580 ? 2 : 4;
  const unit = prefs.gridSize;
  const laneHeight = overview ? h / (12 / columns) : h * .65;
  const gain = prefs.screenGain === "auto"
    ? Math.min(10, Math.max(2, Math.floor((laneHeight * .44 / (unit * 1.45)) * 2) / 2))
    : Number(prefs.screenGain);

  visibleWidth = w;
  const { speed } = ECG.calibration;
  // A single lead has another five seconds of paper to drag through at 100%.
  paperWidth = overview ? w : w + 5 * speed * unit;
  paperHeight = h;
  $("graphTitle").textContent = leadLabel(selectedLead);
  $("graphRate").hidden = !isAvailable("rate");
  $("graphRate").textContent = state.rate + " BPM";
  $("speedGain").textContent = `${speed} mm/s · ${gain} mm/mV`;
  $("clock").classList.toggle("on", prefs.clock && orientation === "landscape");
  layout = { columns: overview ? columns : 1, gain };
  svg.innerHTML = ECG.svgContents(getSignal(), {
    width: paperWidth, height: h, unit, lead: selectedLead, layout: overview ? "overview" : "focus",
    columns, screenGain: gain, rightSided: prefs.rightSided
  });
  applyViewport();
  if (rotationFrom) animateRotation(w, h);
  if (info.open) guide?.refresh();
}

function animateRotation(width, height) {
  const previous = rotationFrom;
  rotationFrom = null;
  if (!svg.animate || motionPreference.matches) return;
  // Use a visible quarter-turn entrance, scaled to fit the new graph.
  // Native mobile orientation transitions are controlled by the browser/OS.
  const turn = previous.landscape ? -90 : 90;
  const scale = Math.min(.92, width / Math.max(height, 1), height / Math.max(width, 1));
  rotationAnimation?.cancel();
  rotationAnimation = svg.animate([
    { transform: "rotate(" + turn + "deg) scale(" + scale + ")", opacity: .35 },
    { transform: "rotate(" + turn * .28 + "deg) scale(.85)", opacity: .82, offset: .58 },
    { transform: "rotate(0deg) scale(1)", opacity: 1 }
  ], { duration: 460, easing: "cubic-bezier(.2,.75,.25,1)" });
}

function applyViewport() {
  if (!paperWidth || !paperHeight) return;
  const box = ECG.viewportBox(paperWidth, paperHeight, zoom, atStart ? 0 : centerX, centerY, visibleWidth);
  graph.classList.toggle("is-pannable", paperWidth > box.width || paperHeight > box.height);
  centerX = box.centerX;
  centerY = box.centerY;
  svg.setAttribute("viewBox", [box.x, box.y, box.width, box.height].join(" "));
  // Signature is SVG text on the visible paper, not an HTML badge.
  const signature = svg.querySelector("[data-screen-signature]");
  if (signature) {
    signature.setAttribute("x", Math.min(paperWidth, box.x + box.width) - 10 / zoom);
    signature.setAttribute("y", Math.min(paperHeight, box.y + box.height) - 7 / zoom);
    signature.setAttribute("font-size", 14 / zoom);
  }
  $("zoomReset").textContent = Math.round(zoom * 100) + "%";
  const output = $("diagnostics");
  output.hidden = !prefs.diagnostics;
  if (prefs.diagnostics) {
    output.textContent = `${orientation} · ${visibleWidth}×${paperHeight} px · ${layout.columns} col · grid ${prefs.gridSize} px · zoom ${Math.round(zoom * 100)}%`;
  }
}

function changeZoom(factor, anchorX = .5, anchorY = .5) {
  const next = Math.max(.75, Math.min(5, zoom * factor));
  const shift = 1 / zoom - 1 / next;
  if (next === zoom) return;
  atStart = false;
  centerX += (anchorX - .5) * shift * visibleWidth / paperWidth;
  centerY += (anchorY - .5) * shift;
  zoom = next;
  applyViewport();
}

function fit() {
  zoom = 1;
  centerX = centerY = .5;
  atStart = true;
  applyViewport();
}

function showPrint() {
  $("printPaper").innerHTML = ECG.printSheet(getSignal(), 1, prefs.rightSided, includeRhythmOnPrint);
}

function openPrintOptions() {
  openInfo("Print ECG / PDF", `<div class="settings-fields">
    <label class="setting-check"><input id="printRhythm" type="checkbox"> Include rhythm name</label>
    </div><button id="printContinue" type="button" class="action">Print / Save PDF</button>`);
  $("printContinue").onclick = () => {
    includeRhythmOnPrint = $("printRhythm").checked;
    showPrint();
    info.close();
    window.print();
  };
}

function fullscreenElement() {
  return document.fullscreenElement || document.webkitFullscreenElement;
}

function syncFullscreen() {
  const on = Boolean(fullscreenElement());
  document.documentElement.classList.toggle("is-fullscreen", on);
  $("fullscreenBtn").setAttribute("aria-pressed", String(on));
  $("fullscreenBtn").querySelector("span").textContent = on ? "Exit full screen" : "Full screen";
  scheduleRender();
}

async function toggleFullscreen() {
  const root = document.documentElement;
  const target = fullscreenElement() ? document : root;
  const action = target === document
    ? document.exitFullscreen || document.webkitExitFullscreen
    : root.requestFullscreen || root.webkitRequestFullscreen;
  if (!action) {
    showToast("Full screen is unavailable in this browser. Presenter still hides the ECG controls.");
    return;
  }
  try {
    await action.call(target);
  } catch {
    showToast("The browser could not open full screen. Presenter is available from the chart toolbar.");
  }
}

function setPresetInfo() {
  const profile = options[state.preset];
  openInfo(profile.label, `<p>${profile.description}</p><p>${ECG.education.presetHint(profile)}</p><p>Synthetic teaching example.</p>`);
}

function openPage(page) {
  if (page === "controls") return togglePanel("controls");
  setPanel("");
  if (page === "print") openPrintOptions();
  if (page === "fullscreen") toggleFullscreen();
  if (page === "share") openShare();
  if (page === "manual") {
    openInfo("Manual / Guide", ECG.leadExplorer.markup);
    info.classList.add("explorer-dialog");
    guide = ECG.leadExplorer.mount($("infoBody"), {
      getSignal, getState: () => state, getRight: () => prefs.rightSided,
      initialLead: selectedLead === "All" ? "II" : selectedLead,
      setPreset: choosePreset, setRate: value => setValue("rate", value),
      canSetRate: () => isAvailable("rate"),
      showLead(lead, right) {
        if (prefs.rightSided !== right) {
          prefs.rightSided = right;
          savePrefs();
          drawLeadPicker();
        }
        chooseLead(lead);
        info.close();
      }
    });
  }
  if (page === "settings") openSettings();
  if (page === "about") openInfo("About & Contact", `<p>ECG Studio is an educational 12-lead ECG simulator by Dor Mandel.</p>
    <p><a href="https://github.com/DorManDel/12-Lead-ECG-Generator-HTML/issues">Send feedback on GitHub</a></p>`);
}

function openSettings() {
  openInfo("Settings", `<div class="settings-fields">
    <label>Screen grid size <select id="gridSize">${gridSizes.map(size => `<option value="${size}">${size} px per small square</option>`).join("")}</select></label>
    <label>Screen gain <select id="screenGain">${screenGains.map(value => `<option value="${value}">${value === "auto" ? "Auto fit" : value + " mm/mV"}</option>`).join("")}</select></label>
    <label class="setting-check"><input id="showDiagnostics" type="checkbox"> Debug view</label>
  </div><p><a href="../?view=desktop">Open desktop layout</a></p>`);
  $("gridSize").value = prefs.gridSize;
  $("screenGain").value = prefs.screenGain;
  $("showDiagnostics").checked = prefs.diagnostics;
  $("gridSize").onchange = event => {
    prefs.gridSize = Number(event.target.value);
    savePrefs();
    scheduleRender();
  };
  $("screenGain").onchange = event => {
    prefs.screenGain = event.target.value;
    savePrefs();
    scheduleRender();
  };
  $("showDiagnostics").onchange = event => {
    prefs.diagnostics = event.target.checked;
    savePrefs();
    applyViewport();
  };
}

function encodePreset() {
  return "ECG1." + btoa(JSON.stringify({
    v: 1, preset: state.preset, rate: state.rate, seed: state.seed,
    wave: Object.fromEntries(Object.keys(controls).filter(key => key !== "rate" && key !== "noiseAmount").map(key => [key, state[key]])),
    noise: { type: state.noiseType, amount: state.noiseAmount }, units: "ms"
  })).replaceAll("+", "-").replaceAll("/", "_").replace(/=+$/, "");
}

function importPreset(code) {
  if (!/^ECG1\.[a-zA-Z0-9_-]{1,3000}$/.test(code)) throw new Error("Enter a valid ECG1 preset code.");
  const text = code.slice(5).replaceAll("-", "+").replaceAll("_", "/");
  const payload = JSON.parse(atob(text));
  const preset = payload.preset ?? payload.presetId ?? payload.p;
  if ((payload.v ?? payload.schemaVersion) !== 1 || !Object.hasOwn(options, preset)) throw new Error("Unsupported preset or code version.");
  const candidate = { preset, ...options[preset].defaults, noiseType: "clean", seed: 151 };
  const legacy = payload.w;
  const wave = payload.wave ?? payload.waveform ?? (legacy ? { ...legacy, tw: legacy.t, twidth: legacy.tw } : {});
  for (const [key, bounds] of Object.entries(controls)) {
    let value = key === "rate" ? payload.rate ?? payload.bpm : key === "noiseAmount" ? payload.noise?.amount : wave[key];
    if (value === undefined) continue;
    if (payload.units !== "ms" && key === "qrs") value = Math.round(value * .9 / 5) * 5;
    if (payload.units !== "ms" && key === "twidth") value = Math.round(value * 1.2 / 5) * 5;
    if (!Number.isFinite(value) || value < bounds.min || value > bounds.max) throw new Error("A waveform value is outside its supported range.");
    candidate[key] = bounds.min + Math.round((value - bounds.min) / bounds.step) * bounds.step;
  }
  if (Object.hasOwn(noiseTypes, payload.noise?.type)) candidate.noiseType = payload.noise.type;
  if (Number.isInteger(payload.seed) && payload.seed >= 0 && payload.seed <= 4294967295) candidate.seed = payload.seed;
  state = candidate;
  updatePicker("rhythm", preset, options[preset].label);
  drawControls();
  syncRate();
  updateSignal();
}

function openShare() {
  openInfo("Share preset code", `<p>Copy an ECG1 code to share these waveform settings.</p>
    <label>Preset code<textarea id="shareCode" rows="5" spellcheck="false"></textarea></label>
    <div class="row-actions"><button class="action" id="copyCode">Copy code</button>
    <button class="muted-btn" id="loadCode">Import code</button></div><p id="infoFeedback" class="info-feedback" role="status"></p>`);
  $("shareCode").value = encodePreset();
  $("copyCode").onclick = async () => {
    try {
      await navigator.clipboard.writeText($("shareCode").value);
      $("infoFeedback").textContent = "Copied";
    } catch {
      $("shareCode").select();
      $("infoFeedback").textContent = "Copy the selected code.";
    }
  };
  $("loadCode").onclick = () => {
    try {
      importPreset($("shareCode").value.trim());
      info.close();
      showToast("Preset loaded");
    } catch (error) {
      $("infoFeedback").textContent = error instanceof SyntaxError ? "Enter a valid ECG1 preset code." : error.message;
    }
  };
}

function closeWheel() {
  $("wheel").classList.remove("visible");
  $("wheel").inert = true;
  $("wheelBtn").setAttribute("aria-expanded", "false");
}

$("tabs").onclick = event => {
  const button = event.target.closest("[data-group]");
  if (!button || activeGroup === button.dataset.group) return;
  activeGroup = button.dataset.group;
  $("groups").scrollTop = 0;
  drawControls();
  $("tabs").querySelector(".selected").focus({ preventScroll: true });
};
for (const eventName of ["focusin", "pointerdown"]) {
  $("groups").addEventListener(eventName, event => {
    const row = event.target.closest("[data-row]");
    if (row) updateWaveReference(row.dataset.row);
  });
}
info.addEventListener("close", () => { guide = null; info.classList.remove("explorer-dialog"); });
$("groups").onclick = event => {
  const button = event.target.closest("button");
  if (!button) return;
  const { tip, reset, step, delta } = button.dataset;
  if (tip) {
    const help = ECG.education.waveTips[tip] ?? controls[tip].help;
    openInfo(controlLabel(tip), `<p>${help}</p>${ECG.education.waveDiagram(tip)}<div class="info-box">Default · ${format(tip, controlDefault(tip))}</div>`);
  }
  if (reset) setValue(reset, controlDefault(reset));
  if (step) setValue(step, state[step] + controls[step].step * Number(delta));
  if (button.hasAttribute("data-reset-group")) {
    if (activeGroup === "noise") {
      state.noiseType = "clean";
      state.noiseAmount = 0;
      drawControls();
      $("groups").querySelector("[data-reset-group]").focus({ preventScroll: true });
      updateSignal();
    } else {
      for (const key of groups[activeGroup][3]) setValue(key, controlDefault(key));
    }
  }
};

$("viewPortrait").onclick = () => setOrientation("portrait");
$("viewLandscape").onclick = () => setOrientation("landscape");
$("labOpenControls").onclick = () => togglePanel("controls");
$("labOpenMenu").onclick = () => togglePanel("nav");
$("labPresenter").onclick = () => setPresenter(!presenter);
$("menuBtn").onclick = () => togglePanel("nav");
$("waveBtn").onclick = () => togglePanel("controls");
$("infoClose").onclick = () => {
  if (motionPreference.matches) return info.close();
  info.classList.add("is-closing");
  setTimeout(() => {
    info.classList.remove("is-closing");
    if (info.open) info.close();
  }, 130);
};
info.addEventListener("click", event => {
  if (event.target === info) {
    const { left, right, top, bottom } = info.getBoundingClientRect();
    if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) info.close();
  }
});
$("backdrop").onclick = () => setPanel("");
$("navClose").onclick = () => { setPanel(""); $("menuBtn").focus(); };
$("sheetClose").onclick = () => { setPanel(""); $("waveBtn").focus(); };
$("presentBtn").onclick = () => setPresenter(!presenter);
$("presetHelp").onclick = setPresetInfo;
$("rateInput").oninput = event => {
  const value = event.target.valueAsNumber;
  if (value >= rateRange.min && value <= rateRange.max) setValue("rate", value);
};
$("rateInput").onchange = event => {
  if (Number.isFinite(event.target.valueAsNumber)) setValue("rate", event.target.valueAsNumber);
  syncRate();
};
$("recommendedRate").onclick = () => setValue("rate", options[state.preset].defaults.rate);
$("wheelBtn").onclick = () => {
  closePicker();
  if ($("wheel").classList.toggle("visible")) {
    $("wheel").inert = false;
    $("wheelBtn").setAttribute("aria-expanded", "true");
  } else closeWheel();
};
document.addEventListener("pointerdown", event => {
  if ($("wheel").classList.contains("visible") && !event.target.closest("#wheel, #wheelBtn")) closeWheel();
  dismissPickerOutside(event.target);
});
document.addEventListener("focusin", event => dismissPickerOutside(event.target));
$("wheelPrev").onclick = () => setValue("rate", state.rate + 1);
$("wheelNext").onclick = () => setValue("rate", state.rate - 1);
const wheel = $("wheel");
wheel.addEventListener("pointerdown", event => {
  wheelDragged = false;
  if (!event.isPrimary || event.button !== 0 || event.target.closest("input")) return;
  wheelGesture = { id: event.pointerId, y: event.clientY, rate: state.rate };
  event.target.setPointerCapture(event.pointerId);
});
wheel.addEventListener("pointermove", event => {
  if (wheelGesture?.id !== event.pointerId) return;
  const delta = wheelGesture.y - event.clientY;
  if (Math.abs(delta) < 7 && !wheelDragged) return;
  wheelDragged = true;
  setValue("rate", wheelGesture.rate + Math.round(delta / 12));
});
for (const name of ["pointerup", "pointercancel", "lostpointercapture"]) {
  wheel.addEventListener(name, event => {
    if (wheelGesture?.id === event.pointerId) wheelGesture = null;
  });
}
wheel.addEventListener("click", event => {
  if (!wheelDragged) return;
  event.preventDefault();
  event.stopImmediatePropagation();
  wheelDragged = false;
}, true);
wheel.addEventListener("wheel", event => {
  if (event.target.closest("input") && document.activeElement !== event.target) return;
  event.preventDefault();
  setValue("rate", state.rate + (event.deltaY < 0 ? 1 : -1));
}, { passive: false });

// Drag the header/handle only; never intercept slider gestures or list scrolling.
function cancelSheetDrag() {
  sheetGesture = null;
  sheet.classList.remove("is-dragging");
  sheet.style.removeProperty("transform");
}
for (const handle of sheet.querySelectorAll(".sheet-handle, .sheet-header")) {
  handle.addEventListener("pointerdown", event => {
    if (activePanel !== "controls" || liveRange || !event.isPrimary || event.button !== 0 || event.target.closest("button")) return;
    const horizontal = orientation === "landscape";
    sheetGesture = { id: event.pointerId, horizontal, start: horizontal ? event.clientX : event.clientY, delta: 0 };
    handle.setPointerCapture(event.pointerId);
    sheet.classList.add("is-dragging");
  });
  handle.addEventListener("pointermove", event => {
    if (sheetGesture?.id !== event.pointerId) return;
    const g = sheetGesture;
    g.delta = Math.max(0, (g.horizontal ? event.clientX : event.clientY) - g.start);
    sheet.style.transform = g.horizontal ? "translateX(" + g.delta + "px)" : "translateY(" + g.delta + "px)";
  });
  handle.addEventListener("pointerup", event => {
    if (sheetGesture?.id !== event.pointerId) return;
    const g = sheetGesture;
    const extent = g.horizontal ? sheet.offsetWidth : sheet.offsetHeight;
    const dismiss = g.delta >= Math.min(100, extent * .25);
    cancelSheetDrag();
    if (dismiss) { setPanel(""); $("waveBtn").focus({ preventScroll: true }); }
  });
  for (const name of ["pointercancel", "lostpointercapture"]) {
    handle.addEventListener(name, event => { if (sheetGesture?.id === event.pointerId) cancelSheetDrag(); });
  }
}
$("zoomMinus").onclick = () => changeZoom(.8);
$("zoomPlus").onclick = () => changeZoom(1.25);
$("zoomReset").onclick = fit;
function chooseLead(lead) {
  if (selectedLead !== lead) fit();
  selectedLead = lead;
  updatePicker("lead", lead, leadLabel(lead));
  scheduleRender();
}
$("themeToggle").onclick = () => setTheme(prefs.theme === "dark" ? "light" : "dark");
$("clockToggle").checked = prefs.clock;
$("clockToggle").onchange = event => { prefs.clock = event.target.checked; savePrefs(); scheduleRender(); };
$("nav").querySelectorAll("[data-go]").forEach(button => button.onclick = () => openPage(button.dataset.go));
document.addEventListener("keydown", event => {
  if (event.key !== "Escape" || info.open) return;
  if (openPicker) {
    event.preventDefault();
    closePicker(true);
    return;
  }
  if ($("wheel").classList.contains("visible")) {
    closeWheel();
    $("wheelBtn").focus();
    return;
  }
  if (presenter) setPresenter(false);
  else if (activePanel) setPanel("");
  closeWheel();
});
window.addEventListener("beforeprint", showPrint);
window.addEventListener("afterprint", () => { includeRhythmOnPrint = false; });
document.addEventListener("fullscreenchange", syncFullscreen);
document.addEventListener("webkitfullscreenchange", syncFullscreen);

const pointers = new Map();
let distance = 0;
graph.addEventListener("pointerdown", event => {
  if (event.target.closest("button")) return;
  pointers.set(event.pointerId, event);
  graph.setPointerCapture(event.pointerId);
  if (pointers.size === 2) {
    const [a, b] = pointers.values();
    distance = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
  }
});
graph.addEventListener("pointermove", event => {
  const previous = pointers.get(event.pointerId);
  if (!previous) return;
  pointers.set(event.pointerId, event);
  if (pointers.size === 1) {
    if (!graph.classList.contains("is-pannable")) return;
    atStart = false;
    centerX -= (event.clientX - previous.clientX) / (paperWidth * zoom);
    centerY -= (event.clientY - previous.clientY) / (paperHeight * zoom);
    applyViewport();
  } else if (pointers.size === 2) {
    const [a, b] = pointers.values();
    const current = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    if (distance && current) {
      const rect = graph.getBoundingClientRect();
      const x = ((a.clientX + b.clientX) / 2 - rect.left) / rect.width;
      const y = ((a.clientY + b.clientY) / 2 - rect.top) / rect.height;
      changeZoom(current / distance, x, y);
    }
    distance = current;
  }
});
for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
  graph.addEventListener(type, event => { pointers.delete(event.pointerId); distance = 0; });
}
graph.addEventListener("wheel", event => {
  if (!event.ctrlKey && !presenter) return;
  event.preventDefault();
  const rect = graph.getBoundingClientRect();
  changeZoom(event.deltaY < 0 ? 1.1 : 1 / 1.1, (event.clientX - rect.left) / rect.width, (event.clientY - rect.top) / rect.height);
}, { passive: false });

function updatePicker(kind, value, label) {
  const { trigger, panel } = pickers[kind];
  $(kind === "lead" ? "graphTitle" : "rhythmValue").textContent = label;
  trigger.title = label;
  for (const button of panel.querySelectorAll("button[data-value]")) {
    button.setAttribute("aria-pressed", String(button.dataset.value === value));
  }
}

function closePicker(restoreFocus = false) {
  if (!openPicker) return;
  const { trigger, panel } = pickers[openPicker];
  panel.hidden = true;
  trigger.setAttribute("aria-expanded", "false");
  openPicker = "";
  if (restoreFocus) trigger.focus({ preventScroll: true });
}

function dismissPickerOutside(target) {
  if (!openPicker) return;
  const { trigger, panel } = pickers[openPicker];
  if (!trigger.contains(target) && !panel.contains(target)) closePicker();
}

function setupPicker(kind, choose) {
  const { trigger, panel } = pickers[kind];
  trigger.onclick = () => {
    if (openPicker === kind) return closePicker(true);
    closePicker();
    closeWheel();
    openPicker = kind;
    panel.hidden = false;
    trigger.setAttribute("aria-expanded", "true");
    const current = panel.querySelector('button[data-value][aria-pressed="true"]');
    if (current) {
      if (kind === "rhythm" || panel.scrollHeight > panel.clientHeight) {
        panel.scrollTop = Math.max(0, current.offsetTop - panel.clientHeight / 2 + current.offsetHeight / 2);
      }
      current.focus({ preventScroll: true });
    }
  };
  panel.addEventListener("click", event => {
    const choice = event.target.closest("button[data-value]");
    if (!choice) return;
    if (choice.getAttribute("aria-pressed") !== "true") choose(choice.dataset.value);
    closePicker(true);
  });
  panel.addEventListener("keydown", event => {
    if (!["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const buttons = Array.from(panel.querySelectorAll("button"));
    const index = buttons.indexOf(document.activeElement);
    const distance = event.key === "ArrowUp" || event.key === "ArrowLeft" ? -1 : 1;
    const next = event.key === "Home" ? 0 : event.key === "End" ? buttons.length - 1
      : Math.min(buttons.length - 1, Math.max(0, index + distance));
    buttons[next]?.focus();
  });
}

function drawLeadPicker() {
  const chest = ECG.chestLeadNames(prefs.rightSided);
  pickers.lead.panel.innerHTML = `<div class="lead-options-actions"><button type="button" data-value="All">12 leads</button>
    <button type="button" id="rightLeadToggle" class="right-lead-toggle" aria-pressed="${prefs.rightSided}">
      <span>Right-sided ECG</span><span aria-hidden="true">${prefs.rightSided ? "On" : "Off"}</span>
    </button></div>` + Object.entries({ "Limb leads": limbLeads, "Chest leads": chest }).map(([group, leads]) =>
      `<section><h3>${group}</h3><div class="lead-options-grid">${leads.map(lead =>
        `<button type="button" data-value="${lead}" aria-label="Lead ${lead}">${lead}</button>`).join("")}</div></section>`).join("");
}

pickers.lead.panel.addEventListener("click", event => {
  if (!event.target.closest("#rightLeadToggle")) return;
  prefs.rightSided = !prefs.rightSided;
  savePrefs();
  const lead = /^V[3-6]R?$/.test(selectedLead) ? selectedLead.slice(0, 2) + (prefs.rightSided ? "R" : "") : selectedLead;
  const scroll = pickers.lead.panel.scrollTop;
  drawLeadPicker();
  chooseLead(lead);
  pickers.lead.panel.scrollTop = scroll;
  $("rightLeadToggle").focus({ preventScroll: true });
});
drawLeadPicker();
const rhythmGroups = new Map();
for (const [id, profile] of Object.entries(options)) {
  if (!rhythmGroups.has(profile.group)) rhythmGroups.set(profile.group, []);
  rhythmGroups.get(profile.group).push(`<button type="button" data-value="${id}">${profile.label}</button>`);
}
pickers.rhythm.panel.innerHTML = Array.from(rhythmGroups, ([group, items]) =>
  `<section><h3>${group}</h3>${items.join("")}</section>`).join("");
setupPicker("lead", chooseLead);
setupPicker("rhythm", choosePreset);
chooseLead(selectedLead);
const updateClock = () => { $("clock").textContent = new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }); };
updateClock();
setInterval(updateClock, 5000);
setTheme(prefs.theme);
setOrientation(orientationQuery.matches ? "landscape" : "portrait");
orientationQuery.addEventListener("change", event => setOrientation(event.matches ? "landscape" : "portrait"));
choosePreset("normal");
new ResizeObserver(scheduleRender).observe(graph);
