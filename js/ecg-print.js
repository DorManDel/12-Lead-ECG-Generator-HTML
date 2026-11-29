(() => {
  const ECG = window.ECG;
  ECG.printSheet = (signal, gridOpacity = 1, rightSided = false, includeRhythm = false) =>
    `<svg xmlns="http://www.w3.org/2000/svg" width="267mm" height="158mm" viewBox="0 0 267 158"
      role="img" aria-label="Printable synthetic ${rightSided ? "right-sided " : ""}12-lead ECG">
      ${ECG.svgContents(signal, { width: 267, height: 158, unit: 1, layout: "overview", prefix: "paper", print: true, gridOpacity, rightSided, includeRhythm })}
    </svg>`;
})();
