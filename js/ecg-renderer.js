/* SVG geometry is shared by the responsive viewport and the 1:1 print layout. */
(() => {
  const ECG = window.ECG;
  const { speed, gain, pulseMs, pulseMv } = ECG.calibration;

  function trace(signal, lead, x, baseline, width, unit, fromMs) {
    const duration = width / (speed * unit) * 1000;
    const count = Math.ceil(duration / 4);
    const points = [];
    for (let index = 0; index <= count; index++) {
      const offset = index / count;
      const y = baseline - signal.sample(lead, fromMs + offset * duration) * gain * unit;
      points.push((x + width * offset).toFixed(2) + " " + y.toFixed(2));
    }
    return "M" + points.join("L");
  }

  function svgContents(signal, { width, height, unit, lead = "II", layout = "focus", prefix = "screen", print = false, gridOpacity = 1 }) {
    const major = unit * 5;
    const textSize = print ? 2.7 : Math.max(12, unit * 2.8);
    const text = (x, y, label, size = textSize) => `<text x="${x}" y="${y}" font-family="Arial,sans-serif" font-size="${size}" font-weight="600" fill="#30424d">${label}</text>`;
    const strip = (label, title, x, y, w, h, start = 0, index = 0) => {
      const name = prefix + "-clip-" + index;
      const baseline = y + h * .57;
      return `<defs><clipPath id="${name}"><rect x="${x}" y="${y}" width="${w}" height="${h}"/></clipPath></defs>
        ${text(x + unit * 1.1, y + textSize, title)}
        <path data-trace="${label}" d="${trace(signal, label, x, baseline, w, unit, start)}" clip-path="url(#${name})"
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
    </defs><rect width="${width}" height="${height}" fill="#fffafa"/>
      <rect width="${width}" height="${height}" fill="url(#${prefix}-grid)" opacity="${gridOpacity}"/>`;

    if (layout === "overview") {
      const margin = unit * 4;
      const top = (print ? 20 : 1.5) * unit;
      const available = height - top - unit * 3;
      const row = available / (print ? 4 : 3);
      const column = (width - margin * 2) / 4;
      ECG.leads.forEach((name, index) => {
        const col = index % 4;
        svg += strip(name, name, margin + column * col, top + Math.floor(index / 4) * row,
          column - unit * 1.5, row - unit, col * column / (unit * speed) * 1000, index);
      });
      if (print) {
        svg += strip("II", "Rhythm strip II", margin, top + row * 3, width - margin * 2, row - unit, 0, 12);
        const x = width - 61 * unit;
        const y = 15 * unit;
        const rise = gain * pulseMv * unit;
        const span = speed * pulseMs / 1000 * unit;
        svg += `<path data-calibration d="M${x} ${y}h${2 * unit}v-${rise}h${span}v${rise}h${2 * unit}"
          stroke="#1e2631" stroke-width="${unit * .32}" fill="none"/>`;
        svg += text(x + unit * 12, y - 6 * unit, "1 mV · 200 ms");
        svg += text(x + unit * 12, y - 2 * unit, "25 mm/s · 10 mm/mV");
        svg += text(margin, 7 * unit, "ECG Studio · Synthetic ECG");
        svg += text(margin, 13 * unit, ECG.rhythmProfiles[signal.config.preset].label);
      }
    } else {
      const margin = unit * 2.5;
      const split = height * .67;
      svg += strip(lead, lead, margin, unit * 3, width - margin * 2, split - unit * 3);
      svg += `<path d="M0 ${split}H${width}" stroke="#e5919d" stroke-width="1"/>`;
      svg += strip("II", "Rhythm strip II", margin, split + unit * 1.5, width - margin * 2, height - split - unit * 2.5, 0, 1);
    }
    return svg;
  }

  ECG.svgContents = svgContents;
})();
