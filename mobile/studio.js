'use strict';

const ECG = window.ECG;
const $ = id => document.getElementById(id);
const app = $("app");
const sheet = $("sheet");
const graph = $("graphHolder");
const svg = $("ecgSvg");
const info = $("info");
const options = ECG.rhythmProfiles;
const noiseTypes = {
  clean: "Clean", baseline: "Baseline wander", muscle: "Muscle tremor",
  mains: "50 Hz interference", motion: "Motion artifact"
};
const controls = {
  rate: { label: "Heart rate", min: 30, max: 220, step: 1, unit: "BPM", help: "For steady sinus, RR = 60,000 / BPM in milliseconds. For patterned rhythms, this value sets the underlying timing clock." },
  pr: { label: "PR interval", min: 80, max: 310, step: 1, unit: "ms", help: "Time from the beginning of the P wave to the start of a conducted QRS." },
  p: { label: "P height", min: 0, max: 250, step: 5, unit: "%", icon: "p-wave", help: "Scales the amplitude of the atrial depolarization wave." },
  q: { label: "Q depth", min: 0, max: 250, step: 5, unit: "%", icon: "q-depth", help: "Scales the initial negative deflection before the R wave." },
  r: { label: "R height", min: 0, max: 300, step: 5, unit: "%", icon: "r-height", help: "Scales the positive deflection of the QRS complex." },
  s: { label: "S depth", min: 0, max: 250, step: 5, unit: "%", icon: "s-depth", help: "Scales the negative deflection after the R wave." },
  tw: { label: "T height", min: -100, max: 300, step: 5, unit: "%", icon: "t-wave", help: "Scales ventricular repolarization. A negative value reverses the T wave." },
  qrs: { label: "QRS width", min: 50, max: 250, step: 5, unit: "ms", icon: "qrs-width", help: "Duration of the modeled ventricular depolarization. Escape and premature beats apply their own widening." },
  twidth: { label: "T width", min: 50, max: 300, step: 5, unit: "ms", icon: "t-width", help: "Sets the T-wave duration at 75 BPM. The synthetic timing model adjusts the actual duration with heart rate." },
  noiseAmount: { label: "Noise level", min: 0, max: 100, step: 5, unit: "%", help: "Strength of the selected interference. Zero gives an artifact-free signal." }
};
const groups = {
  height: ["Wave heights", ["p", "q", "r", "s", "tw"]],
  timing: ["Timing", ["rate", "pr"]],
  width: ["Wave widths", ["qrs", "twidth"]],
  noise: ["Noise & artifacts", ["noiseAmount"]]
};
const orientationQuery = matchMedia("(orientation: landscape) and (max-height: 600px)");
const format = (key, value) => value + (controls[key].unit === "%" ? "%" : " " + controls[key].unit);
const icon = name => `<svg width="16" height="16" aria-hidden="true"><use href="#i-${name}"/></svg>`;
const prefs = { theme: "dark", clock: false };
try {
  const previous = JSON.parse(localStorage.getItem("ecg-v2-ux-prefs") || "{}");
  prefs.theme = previous.theme === "light" ? "light" : "dark";
  prefs.clock = previous.clock === true;
} catch {}
let state = { preset: "normal", ...options.normal.defaults, seed: 151, noiseType: "clean" };
let orientation = "portrait";
let activeGroup = "height";
let activePanel = "";
let selectedLead = "II";
let presenter = false;
let zoom = 1;
let pan = 0;
let liveRange = null;
let finishDrag;
let signal;
let frame;
let toastTimer;
let wheelY;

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
  closeWheel();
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
  presenter = on;
  app.classList.toggle("mode-presenter", on);
  scheduleRender();
}

function openInfo(title, content) {
  finishDrag?.();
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
  if (key === "noiseAmount") return true;
  if (key === "rate") return rate !== null;
  if (["flat", "vf"].includes(pattern)) return false;
  if (key === "p") return !["irregular", "flutter", "ventricular"].includes(pattern);
  if (key === "pr") return !["irregular", "flutter", "ventricular", "junctional", "dissociated"].includes(pattern);
  return true;
}

function controlRow(key) {
  const { label, min, max, step, icon: waveIcon } = controls[key];
  const disabled = isAvailable(key) ? "" : " disabled";
  const symbol = waveIcon ? `<img class="wave-glyph" src="../assets/icons/wave/${waveIcon}.svg" alt="">` : "";
  return `<div class="control-row${disabled ? " unavailable" : ""}" data-row="${key}">
    <div class="row-top"><span class="row-name">${symbol}<span>${label}</span>
    <button type="button" class="row-reset" data-tip="${key}" aria-label="About ${label}">${icon("info")}</button></span>
    <span class="row-value"><b class="value">${format(key, state[key])}</b>
    <button type="button" class="row-reset" data-reset="${key}" aria-label="Reset ${label} to preset default"${disabled}>${icon("reset")}</button></span></div>
    <div class="stepper"><button type="button" data-step="${key}" data-delta="-1" aria-label="Decrease ${label}"${disabled}>−</button>
    <input type="range" data-range="${key}" min="${min}" max="${max}" step="${step}" value="${state[key]}" aria-label="${label}"${disabled}>
    <button type="button" data-step="${key}" data-delta="1" aria-label="Increase ${label}"${disabled}>+</button></div></div>`;
}

function drawControls() {
  finishDrag?.();
  $("tabs").innerHTML = Object.entries(groups).map(([key, [label]]) =>
    `<button type="button" data-group="${key}" class="${key === activeGroup ? "selected" : ""}"
      aria-pressed="${key === activeGroup}">${label}</button>`).join("");
  const [label, keys] = groups[activeGroup];
  const noise = activeGroup === "noise" ? `<label class="noise-choice">Artifact type
    <select id="noiseType" class="setting-choice">${Object.entries(noiseTypes).map(([key, name]) => `<option value="${key}">${name}</option>`).join("")}</select></label>` : "";
  $("groups").innerHTML = `<article class="group"><h4>${label}<button type="button" data-reset-group>Reset group</button></h4>
    ${keys.map(controlRow).join("")}${noise}</article>`;
  const defaults = options[state.preset].defaults;
  for (const range of $("groups").querySelectorAll("[data-range]")) {
    const row = range.closest(".control-row");
    const end = ECG.glassRange.attach(range, {
      defaultValue: defaults[range.dataset.range],
      onStart(input) {
        finishDrag?.();
        liveRange = input;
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
      updateSignal();
    };
  }
}

function setValue(key, value) {
  const control = controls[key];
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
  state = { preset, ...options[preset].defaults, noiseType: state.noiseType, seed: state.seed };
  $("presetSelect").value = preset;
  drawControls();
  syncRate();
  updateSignal();
}

function syncRate() {
  const enabled = isAvailable("rate");
  $("rateInput").value = enabled ? state.rate : "";
  $("rateInput").placeholder = "—";
  for (const id of ["rateInput", "rateUp", "rateDown", "wheelBtn"]) $(id).disabled = !enabled;
  $("wheelValue").textContent = state.rate;
  $("wheelPrevV").textContent = Math.min(220, state.rate + 1);
  $("wheelNextV").textContent = Math.max(30, state.rate - 1);
  if (!enabled) closeWheel();
}

function updateSignal() {
  signal = null;
  scheduleRender();
}

function getSignal() {
  return signal ??= ECG.createSignal(state, 0, 15000);
}

function scheduleRender() {
  if (!frame) frame = requestAnimationFrame(renderScreen);
}

function renderScreen() {
  frame = null;
  const w = Math.round(graph.clientWidth);
  const h = Math.round(graph.clientHeight);
  if (!w || !h) return;
  const overview = orientation === "landscape" || selectedLead === "All" || presenter;
  const rate = isAvailable("rate") ? " · " + state.rate + " BPM" : "";
  $("statusBadge").textContent = (overview ? "12 leads" : "Lead " + selectedLead) + rate;
  $("clock").classList.toggle("on", prefs.clock && orientation === "landscape");
  const unit = overview ? Math.max(w / 330, Math.min(w / 240, h / 79)) : Math.max(w / 150, h / 130, 2.8);
  svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
  svg.innerHTML = ECG.svgContents(getSignal(), {
    width: w, height: h, unit, lead: selectedLead, layout: overview ? "overview" : "focus"
  });
  updateTransform();
}

function updateTransform() {
  svg.style.transform = `translateX(${pan}px) scale(${zoom})`;
  svg.style.transformOrigin = "center";
}

function changeZoom(factor) {
  zoom = Math.max(.75, Math.min(3, zoom * factor));
  updateTransform();
}

function fit() {
  zoom = 1;
  pan = 0;
  updateTransform();
}

function showPrint() {
  $("printPaper").innerHTML = ECG.printSheet(getSignal());
}

function setPresetInfo() {
  const profile = options[state.preset];
  openInfo(profile.label, `<p>${profile.description}</p><p>Synthetic teaching example.</p>`);
}

function openPage(page) {
  if (page === "controls") return togglePanel("controls");
  setPanel("");
  if (page === "print") {
    showPrint();
    window.print();
  }
  if (page === "share") openShare();
  if (page === "manual") openInfo("Manual / Guide", `<p>Choose a rhythm preset. Open Waveform Controls to adjust wave heights, timing, widths or artifacts.</p>
    <p>Drag a slider for a live preview. The amber mark shows the preset's default. Use Reset to restore that value.</p>
    <p>Tap a lead for a larger tracing. Pinch to zoom, or open Presenter for a full 12-lead view.</p>`);
  if (page === "settings") openInfo("Page settings", `<p>Display zoom is independent of the printed grid and calibration.</p>
    <div class="row-actions"><button class="muted-btn" id="zoomOut2">Zoom out</button><button class="muted-btn" id="zoomIn2">Zoom in</button>
    <button class="muted-btn" id="zoomFit2">Fit to screen</button></div><p><a href="../?view=desktop">Open desktop layout</a></p>`);
  if (page === "about") openInfo("About & Contact", `<p>ECG Studio is an educational 12-lead ECG simulator by Dor Mandel.</p>
    <p><a href="https://github.com/DorManDel/12-Lead-ECG-Generator-HTML/issues">Send feedback on GitHub</a></p>`);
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
  $("presetSelect").value = preset;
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
$("groups").onclick = event => {
  const button = event.target.closest("button");
  if (!button) return;
  const { tip, reset, step, delta } = button.dataset;
  const defaults = options[state.preset].defaults;
  if (tip) openInfo(controls[tip].label, `<p>${controls[tip].help}</p><div class="info-box">Preset default · ${format(tip, defaults[tip])}</div>`);
  if (reset) setValue(reset, defaults[reset]);
  if (step) setValue(step, state[step] + controls[step].step * Number(delta));
  if (button.hasAttribute("data-reset-group")) {
    for (const key of groups[activeGroup][1]) setValue(key, defaults[key]);
    if (activeGroup === "noise") {
      state.noiseType = "clean";
      $("noiseType").value = "clean";
      updateSignal();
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
$("infoClose").onclick = () => info.close();
info.addEventListener("click", event => {
  if (event.target === info) {
    const { left, right, top, bottom } = info.getBoundingClientRect();
    if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) info.close();
  }
  if (event.target.id === "zoomOut2") changeZoom(.8);
  if (event.target.id === "zoomIn2") changeZoom(1.25);
  if (event.target.id === "zoomFit2") fit();
});
$("backdrop").onclick = () => setPanel("");
$("navClose").onclick = () => { setPanel(""); $("menuBtn").focus(); };
$("sheetClose").onclick = () => { setPanel(""); $("waveBtn").focus(); };
$("presentBtn").onclick = () => setPresenter(true);
$("presentExit").onclick = () => setPresenter(false);
$("shareBtn").onclick = openShare;
$("presetHelp").onclick = setPresetInfo;
$("presetSelect").onchange = event => choosePreset(event.target.value);
$("rateInput").oninput = event => {
  const value = event.target.valueAsNumber;
  if (value >= 30 && value <= 220) setValue("rate", value);
};
$("rateInput").onchange = () => syncRate();
$("rateDown").onclick = () => setValue("rate", state.rate - 1);
$("rateUp").onclick = () => setValue("rate", state.rate + 1);
$("wheelBtn").onclick = () => {
  if ($("wheel").classList.toggle("visible")) {
    $("wheel").inert = false;
    $("wheelBtn").setAttribute("aria-expanded", "true");
  } else closeWheel();
};
$("wheelPrev").onclick = () => setValue("rate", state.rate + 1);
$("wheelNext").onclick = () => setValue("rate", state.rate - 1);
$("wheel").addEventListener("touchstart", event => { wheelY = event.touches[0].clientY; }, { passive: true });
$("wheel").addEventListener("touchend", event => {
  const delta = wheelY - event.changedTouches[0].clientY;
  if (Math.abs(delta) > 12) setValue("rate", state.rate + Math.round(delta / 15));
}, { passive: true });
for (const id of ["rateInput", "wheel"]) {
  $(id).addEventListener("wheel", event => {
    if (id === "rateInput" && document.activeElement !== $(id)) return;
    event.preventDefault();
    setValue("rate", state.rate + (event.deltaY < 0 ? 1 : -1));
  }, { passive: false });
}
$("zoomMinus").onclick = () => changeZoom(.8);
$("zoomPlus").onclick = () => changeZoom(1.25);
$("zoomReset").onclick = fit;
$("leadChips").onclick = event => {
  const chip = event.target.closest("[data-lead]");
  if (!chip) return;
  selectedLead = chip.dataset.lead;
  $("leadChips").querySelectorAll("button").forEach(button => {
    button.classList.toggle("selected", button === chip);
    button.setAttribute("aria-pressed", String(button === chip));
  });
  scheduleRender();
};
$("themeToggle").onclick = () => setTheme(prefs.theme === "dark" ? "light" : "dark");
$("clockToggle").checked = prefs.clock;
$("clockToggle").onchange = event => { prefs.clock = event.target.checked; savePrefs(); scheduleRender(); };
$("nav").querySelectorAll("[data-go]").forEach(button => button.onclick = () => openPage(button.dataset.go));
document.addEventListener("keydown", event => {
  if (event.key !== "Escape" || info.open) return;
  if (presenter) setPresenter(false);
  else if (activePanel) setPanel("");
  closeWheel();
});
window.addEventListener("beforeprint", showPrint);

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
    pan = Math.max(-300, Math.min(300, pan + event.clientX - previous.clientX));
    updateTransform();
  } else if (pointers.size === 2) {
    const [a, b] = pointers.values();
    const current = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    if (distance && current) changeZoom(current / distance);
    distance = current;
  }
});
for (const type of ["pointerup", "pointercancel", "lostpointercapture"]) {
  graph.addEventListener(type, event => { pointers.delete(event.pointerId); distance = 0; });
}
graph.addEventListener("wheel", event => {
  if (!event.ctrlKey && !presenter) return;
  event.preventDefault();
  changeZoom(event.deltaY < 0 ? 1.1 : 1 / 1.1);
}, { passive: false });

const leadOrder = ["II", "I", "All", "III", "aVR", "aVL", "aVF", "V1", "V2", "V3", "V4", "V5", "V6"];
$("leadChips").innerHTML = leadOrder.map(lead => `<button type="button" class="chip${lead === "II" ? " selected" : ""}"
  data-lead="${lead}" aria-pressed="${lead === "II"}">${lead === "All" ? "12 leads" : lead}</button>`).join("");
const select = $("presetSelect");
for (const [id, profile] of Object.entries(options)) {
  let group = Array.from(select.children).find(element => element.label === profile.group);
  if (!group) {
    group = document.createElement("optgroup");
    group.label = profile.group;
    select.append(group);
  }
  group.append(new Option(profile.label, id));
}
const updateClock = () => { $("clock").textContent = new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }); };
updateClock();
setInterval(updateClock, 5000);
setTheme(prefs.theme);
setOrientation(orientationQuery.matches ? "landscape" : "portrait");
orientationQuery.addEventListener("change", event => setOrientation(event.matches ? "landscape" : "portrait"));
choosePreset("normal");
new ResizeObserver(scheduleRender).observe(graph);
