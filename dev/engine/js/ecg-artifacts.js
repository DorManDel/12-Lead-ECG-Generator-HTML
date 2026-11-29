(function(install) {
  "use strict";
  if(typeof module==="object"&&module.exports)module.exports=install;
  else {window.ECG=window.ECG||{};install(window.ECG);}
})(function(ECG) {
  "use strict";
  const tau=2*Math.PI;
  const {pulse}=ECG.math;
  function artifact(time, config, offset) {
    const t = time / 1000;
    const phase = offset + (config.seed % 401) * .053;
    const sine = frequency => Math.sin(tau * frequency * t + phase);
    const amplitude = config.noiseAmount / 100;
    if (config.noiseType === "baseline") return amplitude * .24 * sine(.27);
    if (config.noiseType === "mains" || config.noiseType === "mains60") {
      return amplitude * .13 * sine(config.noiseType === "mains" ? 50 : 60);
    }
    if (config.noiseType === "muscle") return amplitude * (.055 * sine(29) + .045 * sine(37) + .025 * sine(67));
    if (config.noiseType === "motion") return amplitude * (.18 * sine(.65) + .15 * pulse((time + offset * 180) % 1100, 430, 210));
    return 0;
  }
  ECG.artifacts={sample:artifact};
});
