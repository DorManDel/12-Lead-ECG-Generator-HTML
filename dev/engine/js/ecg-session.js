/* Canonical session schema for shared desktop/mobile preset codes. */
(() => {
  const ECG = window.ECG;
const noiseTypes = {
  clean: "Clean", baseline: "Baseline wander", muscle: "Muscle tremor",
  mains: "50 Hz interference", mains60: "60 Hz interference", motion: "Motion artifact"
};
const defaultArtifactLevel = 35;
const rateRange = ECG.rateRange;
const controls = {
  rate: { label: "Heart rate", ...rateRange, step: 1, unit: "BPM", help: "Sets the underlying ventricular timing. For a regular rhythm, RR = 60,000 / BPM in milliseconds." },
  atrialRate: { label: "Atrial rate", ...rateRange, step: 1, unit: "BPM", help: "Sets the separate P-wave clock in complete AV block." },
  pr: { label: "PR interval", min: 60, max: 500, step: 1, unit: "ms", help: "Time from the beginning of the P wave to the start of a conducted QRS." },
  p: { label: "P height", min: 0, max: 400, step: 5, unit: "%", icon: "p-wave", help: "Scales the amplitude of the atrial depolarization wave." },
  q: { label: "Q depth", min: 0, max: 400, step: 5, unit: "%", icon: "q-depth", help: "Scales the initial negative deflection before the R wave." },
  r: { label: "R height", min: 0, max: 400, step: 5, unit: "%", icon: "r-height", help: "Scales the positive deflection of the QRS complex." },
  s: { label: "S depth", min: 0, max: 400, step: 5, unit: "%", icon: "s-depth", help: "Scales the negative deflection after the R wave." },
  tw: { label: "T height", min: -400, max: 400, step: 5, unit: "%", icon: "t-wave", help: "Scales ventricular repolarization. A negative value reverses the T wave." },
  pwidth: { label: "P width", min: 20, max: 250, step: 5, unit: "ms", icon: "p-wave", help: "Sets the modeled sinus P-wave duration. Premature and retrograde P waves use shorter variants." },
  qwidth: { label: "Q width", min: 25, max: 400, step: 5, unit: "%", icon: "q-depth", help: "Stretches or shortens Q around its center within the QRS window." },
  rwidth: { label: "R width", min: 25, max: 400, step: 5, unit: "%", icon: "r-height", help: "Stretches or shortens R around its center within the QRS window." },
  swidth: { label: "S width", min: 25, max: 400, step: 5, unit: "%", icon: "s-depth", help: "Stretches or shortens S around its center within the QRS window." },
  qrs: { label: "QRS width", min: 30, max: 400, step: 5, unit: "ms", icon: "qrs-width", help: "Sets the overall QRS duration. Escape and premature beats also apply their widening factor." },
  twidth: { label: "T width", min: 20, max: 400, step: 5, unit: "ms", icon: "t-width", help: "Sets the T-wave duration. Heart rate can still affect the position of the wave." },
  noiseAmount: { label: "Noise level", min: 0, max: 100, step: 5, unit: "%", help: "Strength of the selected artifact. Zero gives an artifact-free signal." }
};

  function available(state,key) {
    const {pattern,rate}=ECG.rhythmProfiles[state.preset];
    if(key==="noiseAmount")return state.noiseType!=="clean";
    if(key==="atrialRate")return pattern==="dissociated";
    if(key==="rate")return rate!==null;
    if(["flat","vf"].includes(pattern))return false;
    if(key==="p"||key==="pwidth")return !["irregular","flutter","ventricular"].includes(pattern);
    if(key==="pr")return !["irregular","flutter","ventricular","junctional","dissociated"].includes(pattern);
    return true;
  }
  function encode(state) {
    return "ECG1."+btoa(JSON.stringify({v:1,preset:state.preset,rate:state.rate,seed:state.seed,
      wave:Object.fromEntries(Object.keys(controls).filter(k=>k!=="rate"&&k!=="noiseAmount").map(k=>[k,state[k]])),
      noise:{type:state.noiseType,amount:state.noiseAmount},units:"ms"})).replaceAll("+","-").replaceAll("/","_").replace(/=+$/,"");
  }
  function decode(code) {
    if(!/^ECG1\.[a-zA-Z0-9_-]{1,3000}$/.test(code))throw Error("Enter a valid ECG1 preset code.");
    const payload=JSON.parse(atob(code.slice(5).replaceAll("-","+").replaceAll("_","/")));
    const preset=payload.preset??payload.presetId??payload.p;
    if((payload.v??payload.schemaVersion)!==1||!Object.hasOwn(ECG.rhythmProfiles,preset))throw Error("Unsupported preset or code version.");
    const state={preset,...ECG.rhythmProfiles[preset].defaults,noiseType:"clean",seed:151};
    const legacy=payload.w;
    const wave=payload.wave??payload.waveform??(legacy?{...legacy,tw:legacy.t,twidth:legacy.tw}:{});
    for(const [key,bounds] of Object.entries(controls)){
      let value=key==="rate"?payload.rate??payload.bpm:key==="noiseAmount"?payload.noise?.amount:wave[key];
      if(value===undefined)continue;
      if(payload.units!=="ms"&&key==="qrs")value=Math.round(value*.9/5)*5;
      if(payload.units!=="ms"&&key==="twidth")value=Math.round(value*1.2/5)*5;
      if(!Number.isFinite(value)||value<bounds.min||value>bounds.max)throw Error("A waveform value is outside its supported range.");
      state[key]=bounds.min+Math.round((value-bounds.min)/bounds.step)*bounds.step;
    }
    if(Object.hasOwn(noiseTypes,payload.noise?.type))state.noiseType=payload.noise.type;
    if(Number.isInteger(payload.seed)&&payload.seed>=0&&payload.seed<=4294967295)state.seed=payload.seed;
    return state;
  }
  ECG.session={controls,noiseTypes,available,encode,decode};
})();
