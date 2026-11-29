/* Shared teaching copy and the same schematic waveform in both layouts. */
(() => {
  const ECG = window.ECG;
  const waveTips = {
    pr: "Time from the start of the P wave to the start of the QRS complex.",
    p: "Height of the P wave, which represents atrial depolarization.",
    q: "Depth of the first negative deflection before the R wave.",
    r: "Height of the positive deflection in the QRS complex.",
    s: "Depth of the negative deflection that follows the R wave.",
    tw: "Height of the T wave, which represents ventricular repolarization. Negative values invert it.",
    pwidth: "Duration of the P wave.",
    qwidth: "Width of the Q component within the QRS complex.",
    rwidth: "Width of the R component within the QRS complex.",
    swidth: "Width of the S component within the QRS complex.",
    qrs: "Duration of the QRS complex, which represents ventricular depolarization.",
    twidth: "Duration of the T wave."
  };
  const parts = [
    ["p", "P", 41, 25, "M22 53Q28 53 33 46Q41 31 49 46Q55 53 62 53", "#66dcab"],
    ["q", "Q", 93, 76, "M84 53L92 63L99 53", "#edaa8b"],
    ["r", "R", 112, 13, "M99 53L112 19L124 53", "#72dfe8"],
    ["s", "S", 133, 78, "M124 53L132 70L143 53", "#f4bf69"],
    ["tw", "T", 190, 26, "M160 53Q169 53 177 43Q190 25 204 43Q211 53 218 53", "#c7a8ff"]
  ];
  const related = { pwidth: "p", qwidth: "q", rwidth: "r", swidth: "s", twidth: "tw" };

  function waveDiagram(key) {
    if (key !== "all" && !Object.hasOwn(waveTips, key)) return "";
    const highlight = related[key] ?? key;
    const range = highlight === "pr" ? [22, 84, "PR"] : highlight === "qrs" ? [84, 143, "QRS"] : null;
    const band = range
      ? `<path d="M${range[0]} 14v-5H${range[1]}v5" stroke="#72dfe8" fill="none" stroke-width="1.5"/><text x="${(range[0] + range[1]) / 2}" y="8" fill="#bcebf1">${range[2]}</text>`
      : "";
    return `<svg class="ecg-tip-diagram" viewBox="0 0 240 86" role="img" aria-label="PQRST teaching diagram">
      <rect width="240" height="86" rx="8" fill="#102334"/>
      <g font-family="system-ui,sans-serif" font-size="10" font-weight="700" text-anchor="middle">
      <path d="M10 53H22M62 53H84M143 53H160M218 53H230" fill="none" stroke="#93aebe" stroke-width="1.7"/>
      ${band}
      ${parts.map(([id, label, x, y, path, color]) => {
        const active = highlight === "all" || highlight === id || (highlight === "qrs" && ["q", "r", "s"].includes(id));
        return `<g opacity="${active || range ? 1 : .46}"><path d="${path}" fill="none" stroke="${color}" stroke-width="${active ? 3 : 2}" stroke-linejoin="round"/><text x="${x}" y="${y}" fill="${color}">${label}</text></g>`;
      }).join("")}</g></svg>`;
  }

  // A compact, theme-aware indicator for the active Height/Width control.
  // Keep the full outline for context, but label only the selected wave.
  function waveIndicator(key) {
    const highlight = related[key] ?? key;
    const complex = highlight === "qrs";
    if (!complex && !parts.some(([id]) => id === highlight)) return "";
    const activeLabel = complex ? "QRS" : parts.find(([id]) => id === highlight)[1];
    return `<svg class="ecg-wave-indicator" viewBox="0 0 240 86" role="img" aria-label="${activeLabel} waveform component">
      <g font-family="system-ui,sans-serif" font-size="13" font-weight="800" text-anchor="middle">
      <path d="M10 53H22M62 53H84M143 53H160M218 53H230" fill="none" stroke="var(--studio-muted)" stroke-opacity=".4" stroke-width="1.5"/>
      ${parts.map(([id, label, x, y, path]) => {
        const active = highlight === id || (complex && ["q", "r", "s"].includes(id));
        return `<path data-wave="${id}" d="${path}" fill="none" stroke="${active ? "var(--studio-accent)" : "var(--studio-muted)"}" stroke-opacity="${active ? 1 : .28}" stroke-width="${active ? 4 : 1.5}" stroke-linecap="round" stroke-linejoin="round"/>${active && !complex ? `<text x="${x}" y="${y}" fill="var(--studio-accent)">${label}</text>` : ""}`;
      }).join("")}
      ${complex ? '<path d="M84 8V4H143V8" stroke="var(--studio-accent)" stroke-width="1.5" fill="none"/><text x="113.5" y="83" fill="var(--studio-accent)">QRS</text>' : ""}
      </g></svg>`;
  }

  function presetHint(profile) {
    return profile.rate === null
      ? "This preset has no organized BPM setting."
      : "Example simulator setting (not a clinical target): " + profile.defaults.rate + " BPM.";
  }

  ECG.education = { waveTips, waveDiagram, waveIndicator, presetHint };
})();
