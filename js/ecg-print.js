(() => {
  const ECG = window.ECG;
  ECG.printSheet = (signal, gridOpacity = 1) =>
    `<svg xmlns="http://www.w3.org/2000/svg" width="267mm" height="158mm" viewBox="0 0 267 158"
      role="img" aria-label="Printable synthetic 12-lead ECG">
      ${ECG.svgContents(signal, { width: 267, height: 158, unit: 1, layout: "overview", prefix: "paper", print: true, gridOpacity })}
    </svg><p>Educational simulation · Print at actual size (100%) to retain the stated calibration.</p>`;
})();
