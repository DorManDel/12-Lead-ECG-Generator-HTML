(() => {
  "use strict";
  const E=window.ECG,$=id=>document.getElementById(id),num=id=>$(id).valueAsNumber;
  const clamp=(v,lo,hi,fallback)=>Number.isFinite(v)?Math.max(lo,Math.min(hi,v)):fallback;
  for(const [id,p] of Object.entries(E.rhythmProfiles))$("preset").append(new Option(p.label,id));
  for(const lead of new Set([...E.leadOrder(false),...E.leadOrder(true)]))$("lead").append(new Option(lead,lead));
  $("lead").value="II";
  let frame,pending=false;
  const schedule=()=>{if(pending)return;pending=true;requestAnimationFrame(()=>{pending=false;render();});};
  const fmt=v=>v===null?"—":v.toFixed(1);
  const xFor=(span,t)=>40+t*664/span;
  function grid(span,tick,h){let s="";for(let t=0;t<=span;t+=tick){let x=xFor(span,t);s+='<path d="M'+x+' 12V'+(h-20)+'" stroke="#365065"/><text x="'+x+'" y="'+(h-5)+'" text-anchor="middle" fill="#a3bccb" font-size="10">'+t+'</text>';}return s;}
  function curve(values,span,step,y,color){return '<path d="'+values.map((v,i)=>(i?"L":"M")+xFor(span,i*step).toFixed(2)+" "+y(v).toFixed(2)).join("")+'" stroke="'+color+'" stroke-width="1.6" fill="none"/>';}
  function render(){
    const preset=$("preset").value,p=E.rhythmProfiles[preset];
    $("rate").disabled=p.rate===null;$("atrial").disabled=p.pattern!=="dissociated";
    frame=E.inspection.sampleFrame({preset,rate:clamp(num("rate"),1,300,p.defaults.rate),atrialRate:clamp(num("atrial"),1,300,p.defaults.atrialRate),seed:Math.round(clamp(num("seed"),0,4294967295,151))},{leads:[$("lead").value]});
    const e=frame.events,v=frame.channels[0].valuesMv,peak=Math.max(.2,...v.map(Math.abs)),y=v=>124-v*85/peak;
    $("metrics").innerHTML=[["Nominal BPM",e.nominalRateBpm],["Observed BPM",e.ventricular.observedRateBpm],["Mean RR (ms)",e.ventricular.meanIntervalMs],["Mean PP (ms)",e.atrial.meanIntervalMs]].map(([k,v])=>'<div><small>'+k+'</small><strong>'+fmt(v)+'</strong></div>').join("");
    let svg=grid(4000,500,270);
    for(const value of [-peak,0,peak])svg+='<path d="M40 '+y(value)+'H704" stroke="#365065"/><text x="35" y="'+(y(value)+3)+'" font-size="10" text-anchor="end" fill="#a3bccb">'+value.toFixed(2)+'</text>';
    for(const [ch,color,yy] of [[e.atrial,"#73d9a5",220],[e.ventricular,"#e1ae80",240]])for(const event of ch.events){const x=xFor(4000,event.time);svg+='<path d="M'+x+' 12V'+yy+'" stroke="'+color+'" stroke-opacity=".25" stroke-dasharray="3 3"/><circle cx="'+x+'" cy="'+yy+'" r="4" fill="'+color+'"/>';}
    $("plot").innerHTML=svg+curve(v,4000,frame.stepMs,y,"#5ae3e6");
    $("events").textContent=JSON.stringify(e,null,2);$("description").textContent=p.description+" · "+e.atrial.count+" P events · "+e.ventricular.count+" QRS events";
  }
  function pulse(){
    const a=num("a"),d=num("d"),s=num("s"),t=num("t"),v=ms=>a*E.math.pulse(ms,s,d),y=mv=>194-mv*330;
    $("av").textContent=a.toFixed(2)+" mV";$("dv").textContent=d+" ms";$("sv").textContent=s+" ms";$("tv").textContent=t+" ms";
    let svg=grid(400,50,230);
    for(let level=0;level<=.51;level+=.1)svg+='<path d="M40 '+y(level)+'H704" stroke="#365065"/><text x="35" y="'+(y(level)+3)+'" text-anchor="end" font-size="10" fill="#a3bccb">'+level.toFixed(1)+'</text>';
    const x=xFor(400,t);$("pulse").innerHTML=svg+curve(Array.from({length:401},(_,i)=>v(i)),400,1,y,"#5ae3e6")+'<path d="M'+x+' 12V194" stroke="#a78bfa" stroke-dasharray="4 3"/><circle cx="'+x+'" cy="'+y(v(t))+'" r="4" fill="#a78bfa"/>';
    $("voltage").textContent="Voltage at cursor: "+v(t).toFixed(5)+" mV";
  }
  $("preset").onchange=()=>{const p=E.rhythmProfiles[$("preset").value];$("rate").value=p.defaults.rate;$("atrial").value=p.defaults.atrialRate;schedule();};
  for(const id of ["rate","atrial","lead","seed"])$(id).addEventListener("input",schedule);
  for(const id of ["a","d","s","t"])$(id).addEventListener("input",pulse);
  $("export").onclick=()=>{const url=URL.createObjectURL(new Blob([JSON.stringify(frame,null,2)],{type:"application/json"})),a=document.createElement("a");a.href=url;a.download="ecg-"+frame.config.preset+"-frame.json";a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};
  render();pulse();
})();