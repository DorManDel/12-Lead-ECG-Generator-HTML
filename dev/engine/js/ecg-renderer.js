/* SVG geometry is shared by the responsive viewport and the 1:1 print layout. */
(() => {
  const ECG = window.ECG;
  const { speed, gain, pulseMs, pulseMv } = ECG.calibration;

  function trace(signal, lead, x, baseline, width, unit, fromMs, screenGain) {
    const duration = width / (speed * unit) * 1000;
    const count = Math.ceil(duration / 4);
    const points = [];
    for (let index = 0; index <= count; index++) {
      const offset = index / count;
      const y = baseline - signal.sample(lead, fromMs + offset * duration) * screenGain * unit;
      points.push((x + width * offset).toFixed(2) + " " + y.toFixed(2));
    }
    return "M" + points.join("L");
  }

  function maxTraceGain(samples, height, unit, baselineFraction = .57) {
    let positive = 0;
    let negative = 0;
    for (const sample of samples) {
      positive = Math.max(positive, sample);
      negative = Math.max(negative, -sample);
    }
    const padding = height * .04;
    return Math.min((height * baselineFraction - padding) / (unit * positive),
      (height * (1 - baselineFraction) - padding) / (unit * negative));
  }

  function svgContents(signal, { width, height, unit, lead = "II", layout = "focus", prefix = "screen",
    print = false, gridOpacity = 1, columns = 4, screenGain = gain, rightSided = false, includeRhythm = false }) {
    const major = unit * 5;
    const textSize = print ? 2.7 : Math.max(12, unit * 2.8);
    const text = (x, y, label, size = textSize) => `<text x="${x}" y="${y}" font-family="Arial,sans-serif" font-size="${size}" font-weight="600" fill="#30424d">${label}</text>`;
    const strip = (label, title, x, y, w, h, start = 0, index = 0) => {
      const name = prefix + "-clip-" + index;
      const baseline = y + h * .57;
      return `<defs><clipPath id="${name}"><rect x="${x}" y="${y}" width="${w}" height="${h}"/></clipPath></defs>
        ${text(x + unit * 1.1, y + textSize, title)}
        <path data-trace="${label}" d="${trace(signal, label, x, baseline, w, unit, start, screenGain)}" clip-path="url(#${name})"
          fill="none" stroke="#1e2631" stroke-width="${unit * .31}" stroke-linecap="round" stroke-linejoin="round"/>`;
    };

    let svg = `<defs>
      <pattern id="${prefix}-small" width="${unit}" height="${unit}" patternUnits="userSpaceOnUse">
        <path d="M${unit} 0H0V${unit}" fill="none" stroke="#efb6bc" stroke-width="${unit * .115}"/>
      </pattern>
      <pattern id="${prefix}-grid" width="${major}" height="${major}" patternUnits="userSpaceOnUse">
        <rect width="${major}" height="${major}" fill="url(#${prefix}-small)"/>
        <path d="M${major} 0H0V${major}" fill="none" stroke="#e5919d" stroke-width="${unit * .20}"/>
      </pattern>
    </defs><rect data-paper width="${width}" height="${height}" fill="#fffafa"/>
      <rect data-grid width="${width}" height="${height}" fill="url(#${prefix}-grid)" opacity="${gridOpacity}"/>`;

    if (layout === "overview") {
      const margin = print ? 4 : Math.max(unit * 3, 12);
      const left = print ? 16 : margin;
      const top = print ? 18 : Math.max(unit * 1.5, 6);
      const rows = print ? 4 : Math.ceil(ECG.leads.length / columns);
      const row = (height - top - (print ? 9 : Math.max(23, unit * 2))) / rows;
      const column = (width - left - margin) / columns;
      const leadNames = ECG.leadOrder(rightSided, columns);
      leadNames.forEach((name, index) => {
        const col = index % columns;
        const start = print ? col * column / (unit * speed) * 1000 : 0;
        svg += strip(name, name, left + column * col, top + Math.floor(index / columns) * row,
          column - unit * 1.5, row - unit, start, index);
      });
      if (print) {
        svg += strip("II", "Rhythm strip II", left, top + row * 3, width - left - margin, row - unit, 0, 12);
        const y = top + (row - unit) * .57;
        const rise = gain * pulseMv * unit;
        const span = speed * pulseMs / 1000 * unit;
        svg += `<path data-calibration d="M${margin} ${y.toFixed(2)}h2v-${rise}h${span}v${rise}h2"
          stroke="#1e2631" stroke-width="${unit * .32}" fill="none"/>`;
        svg += text(margin, 7, rightSided ? "ECG Studio · Right-sided 12-lead ECG" : "ECG Studio · 12-lead ECG");
        if (includeRhythm) svg += text(margin, 13, ECG.rhythmProfiles[signal.config.preset].label);
        svg += text(width - 49, 7, "25 mm/s · 10 mm/mV");
        svg += text(width - 49, 13, "1 mV · 200 ms");
        svg += `<text x="${width - margin}" y="${height - 13}" text-anchor="end" font-family="Arial,sans-serif"
          font-size="5.5" font-weight="700" fill="#30424d" opacity=".48" pointer-events="none" data-signature>Made by Dor Mandel</text>`;
      }
    } else {
      const margin = unit * 2.5;
      const top = unit * 3;
      svg += strip(lead, "Lead " + lead, margin, top, width - margin * 2, height - top - Math.max(margin, 23));
    }
    if (!print) svg += `<text x="${width - 10}" y="${height - 7}" text-anchor="end" font-family="Arial,sans-serif" font-size="14" font-weight="700" fill="#30424d" pointer-events="none" data-screen-signature>Made by Dor Mandel</text>`;
    return svg;
  }

  ECG.svgContents = svgContents;
  ECG.maxTraceGain = maxTraceGain;
})();
