/* Native range mapping and keyboard input, with a velocity-driven visual thumb. */
(() => {
  const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");

  function update(input, presetDefault) {
    const wrapper = input.closest(".glass-range");
    if (!wrapper) return;
    const fraction = value => 100 * (value - Number(input.min)) / (Number(input.max) - Number(input.min));
    wrapper.style.setProperty("--fraction", fraction(Number(input.value)) + "%");
    const marker = wrapper.querySelector(".default-marker");
    if (marker && presetDefault !== undefined) {
      marker.style.left = fraction(presetDefault) + "%";
      marker.title = "Preset default: " + presetDefault;
    }
  }

  function attach(input, { onStart, onEnd, defaultValue } = {}) {
    const wrapper = document.createElement("div");
    wrapper.className = "glass-range";
    input.before(wrapper);
    wrapper.append(input);
    const track = document.createElement("div");
    track.className = "range-decoration";
    track.setAttribute("aria-hidden", "true");
    if (defaultValue !== undefined) {
      const marker = document.createElement("i");
      marker.className = "default-marker";
      track.append(marker);
    }
    const thumb = document.createElement("i");
    thumb.className = "glass-thumb";
    track.append(thumb);
    wrapper.prepend(track);
    update(input, defaultValue);

    let pointer = null;
    let velocity = 0;
    let lastX = 0;
    let lastTime = 0;
    let settle;
    function relax() {
      velocity = 0;
      wrapper.style.removeProperty("--stretch");
      wrapper.style.removeProperty("--squash");
      wrapper.style.removeProperty("--smear-offset");
    }
    function finish(event) {
      if (pointer === null || (event?.pointerId !== undefined && pointer !== event.pointerId)) return;
      window.removeEventListener("pointerup", finish, true);
      window.removeEventListener("pointercancel", finish, true);
      window.removeEventListener("blur", finish);
      pointer = null;
      clearTimeout(settle);
      wrapper.classList.remove("is-pressed");
      relax();
      onEnd?.(input);
    }
    input.addEventListener("pointerdown", event => {
      if (event.button !== 0 || pointer !== null || input.disabled) return;
      pointer = event.pointerId;
      lastX = event.clientX;
      lastTime = event.timeStamp;
      wrapper.classList.add("is-pressed");
      window.addEventListener("pointerup", finish, true);
      window.addEventListener("pointercancel", finish, true);
      window.addEventListener("blur", finish);
      onStart?.(input);
    });
    input.addEventListener("pointermove", event => {
      if (pointer !== event.pointerId || reducedMotion.matches) return;
      const speed = (event.clientX - lastX) / Math.max(8, event.timeStamp - lastTime);
      velocity = .36 * velocity + .64 * speed;
      const stretch = Math.min(.85, Math.abs(velocity) * .68);
      wrapper.style.setProperty("--stretch", 1 + stretch);
      wrapper.style.setProperty("--squash", 1 - stretch * .24);
      wrapper.style.setProperty("--smear-offset", (-Math.sign(velocity) * stretch * 7) + "px");
      lastTime = event.timeStamp;
      lastX = event.clientX;
      clearTimeout(settle);
      settle = setTimeout(relax, 80);
    });
    input.addEventListener("lostpointercapture", finish);
    input.addEventListener("input", () => update(input));
    return finish;
  }

  window.ECG.glassRange = { attach, update };
})();
