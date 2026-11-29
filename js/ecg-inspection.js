(function(install) {
  "use strict";
  if(typeof module==="object"&&module.exports)module.exports=install;
  else {window.ECG=window.ECG||{};install(window.ECG);}
})(function(ECG) {
  "use strict";
  function inspectTimeline(signal,startMs,endMs) {
    if(!Number.isFinite(startMs)||!Number.isFinite(endMs)||endMs<=startMs)throw new RangeError("Invalid time window");
    function inspect(events){
      const visible=events.filter(e=>e.time>=startMs&&e.time<endMs).map(e=>({...e}));
      const intervalsMs=visible.slice(1).map((e,i)=>e.time-visible[i].time);
      const meanIntervalMs=intervalsMs.length?intervalsMs.reduce((a,b)=>a+b,0)/intervalsMs.length:null;
      return {events:visible,count:visible.length,intervalsMs,meanIntervalMs,observedRateBpm:meanIntervalMs>0?60000/meanIntervalMs:null};
    }
    return {startMs,endMs,nominalRateBpm:ECG.rhythmProfiles[signal.config.preset].rate===null?null:signal.config.rate,nominalRrMs:ECG.rhythmProfiles[signal.config.preset].rate===null?null:signal.timeline.rr,atrial:inspect(signal.timeline.atrial),ventricular:inspect(signal.timeline.ventricular)};
  }
  function sampleFrame(settings,{startMs=0,endMs=4000,sampleRateHz=250,leads=["II"]}={}){
    if(!Number.isFinite(startMs)||!Number.isFinite(endMs)||startMs<0||endMs>120000||endMs<=startMs||endMs-startMs>60000)throw new RangeError("Invalid sampling window");
    if(!Number.isInteger(sampleRateHz)||sampleRateHz<1||sampleRateHz>2000)throw new RangeError("Sampling rate must be 1–2000 Hz");
    const valid=new Set([...ECG.leadOrder(false),...ECG.leadOrder(true)]);
    if(!Array.isArray(leads)||!leads.length||leads.length>16||new Set(leads).size!==leads.length||leads.some(l=>!valid.has(l)))throw new RangeError("Invalid lead selection");
    const stepMs=1000/sampleRateHz,sampleCount=Math.ceil((endMs-startMs)*sampleRateHz/1000);
    if(sampleCount*leads.length>1000000)throw new RangeError("Too many samples");
    const signal=ECG.createSignal(settings,startMs,endMs);
    const channels=leads.map(lead=>({lead,valuesMv:Array.from({length:sampleCount},(_,i)=>signal.sample(lead,startMs+i*stepMs))}));
    if(channels.some(c=>c.valuesMv.some(v=>!Number.isFinite(v))))throw Error("Non-finite signal sample");
    return {schema:"ecg.signal.v1",provenance:"synthetic",units:{time:"ms",voltage:"mV"},startMs,endMs,sampleRateHz,stepMs,sampleCount,channels,config:{...signal.config},events:inspectTimeline(signal,startMs,endMs)};
  }
  ECG.inspection={inspectTimeline,sampleFrame};
});
