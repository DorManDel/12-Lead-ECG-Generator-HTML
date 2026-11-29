/* The view box moves over a fixed paper coordinate system. */
(() => {
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

  function viewportBox(width, height, zoom, centerX, centerY, visibleWidth = width) {
    const fullWidth = visibleWidth / zoom;
    const fullHeight = height / zoom;
    const center = (position, fraction) => fraction >= 1 ? .5 : clamp(position, fraction / 2, 1 - fraction / 2);
    const x = center(centerX, fullWidth / width);
    const y = center(centerY, fullHeight / height);
    return { x: x * width - fullWidth / 2, y: y * height - fullHeight / 2,
      width: fullWidth, height: fullHeight, centerX: x, centerY: y };
  }

  window.ECG.viewportBox = viewportBox;
})();
