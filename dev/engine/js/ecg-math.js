(function(install) {
  "use strict";
  if(typeof module==="object"&&module.exports)module.exports=install;
  else {window.ECG=window.ECG||{};install(window.ECG);}
})(function(ECG) {
  "use strict";
  function lastEventBefore(events, time) {
    let first = 0;
    let last = events.length;
    while (first < last) {
      const mid = (first + last) >>> 1;
      if (events[mid].time <= time) first = mid + 1;
      else last = mid;
    }
    return first - 1;
  }

  function pulse(time, start, duration) {
    const phase = (time - start) / duration;
    return phase > 0 && phase < 1 ? Math.sin(Math.PI * phase) ** 2 : 0;
  }

  function segment(time, start, end, ramp) {
    if (time < start || time >= end) return 0;
    const mix = Math.min(1, (time - start) / ramp, (end - time) / ramp);
    return mix * mix * (3 - 2 * mix);
  }

  function complexPart(time, width, offset, fraction, scale) {
    const nominal = width * fraction;
    const duration = nominal * scale / 100;
    const start = width * offset + (nominal - duration) / 2;
    const window = start < 0 || start + duration > width ? segment(time, 0, width, width * .065) : 1;
    return window * pulse(time, start, duration);
  }
  ECG.math={lastEventBefore,pulse,segment,complexPart};
});
