/* The view box moves over a fixed paper coordinate system. */
(() => {
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));

  function viewportBox(width, height, zoom, centerX, centerY) {
    const fullWidth = width / zoom;
    const fullHeight = height / zoom;
    const center = position => zoom <= 1 ? .5 : clamp(position, .5 / zoom, 1 - .5 / zoom);
    const x = center(centerX);
    const y = center(centerY);
    return { x: x * width - fullWidth / 2, y: y * height - fullHeight / 2,
      width: fullWidth, height: fullHeight, centerX: x, centerY: y };
  }

  window.ECG.viewportBox = viewportBox;
})();
