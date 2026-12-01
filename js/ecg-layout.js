/* Responsive navigation shared by both layouts. Explicit views are pinned. */
(function(root,factory){
  if(typeof module==="object"&&module.exports)module.exports=factory();
  else root.ECGLayout=factory().attach(root,root.document.documentElement.dataset.layout);
})(typeof window==="undefined"?null:window,function(){
  "use strict";
  const query="(max-width: 760px), (pointer: coarse) and (hover: none), (max-width: 1100px) and (max-height: 520px)";
  function desiredView(mode,narrow){
    if(mode==="desktop")return "desktop";
    if(mode==="mobile"||mode==="preview")return "mobile";
    return narrow?"mobile":"desktop";
  }
  function attach(win,current){
    const media=win.matchMedia(query);
    const base=new URL(current==="mobile"?"../":"./",win.location.href);
    const key="ecg-layout-handoff:"+base.pathname;
    let capture, timer, navigating=false;
    const studio=new URLSearchParams(win.location.search).get('studio')==='1';
    const snapshotKey='ecg-studio-builder:v1:'+base.pathname;
    function persist(){if(studio&&capture)try{win.localStorage.setItem(snapshotKey,JSON.stringify(capture()));}catch{}}
    if(studio){win.addEventListener('pagehide',persist);win.addEventListener('visibilitychange',()=>{if(win.document?.visibilityState==='hidden')persist()});win.addEventListener('change',persist);}
    function restore(){if(studio)try{return JSON.parse(win.localStorage.getItem(snapshotKey))}catch{}return null;}
    const mode=()=>new URLSearchParams(win.location.search).get("view");
    const storageKey=name=>base.pathname.includes("/dev/engine/")?"ecg-preview:"+base.pathname+":"+name:name;
    const resolvedView=()=>desiredView(mode(),media.matches);
    function check(){
      const requested=mode(),next=resolvedView();
      if(navigating||next===current)return;
      const dest=new URL(next==="mobile"?"mobile/":"./",base);
      dest.search=win.location.search;
      if(requested!=="desktop"&&requested!=="mobile"&&requested!=="preview")dest.searchParams.delete("view");
      if(capture)try{
        const value=capture();
        win.sessionStorage.setItem(key,JSON.stringify({target:next,at:Date.now(),value}));
      }catch{}
      navigating=true;
      win.location.replace(dest.href);
    }
    function schedule(){win.clearTimeout(timer);timer=win.setTimeout(check,180);}
    media.addEventListener("change",schedule);
    win.addEventListener("resize",schedule,{passive:true});
    // Re-evaluate when returning to an entry in the browser history.
    win.addEventListener("pageshow",schedule);
    check();
    return {registerCapture(fn){capture=fn;},takeHandoff(){
      try{
        const raw=win.sessionStorage.getItem(key);
        if(!raw)return restore();
        win.sessionStorage.removeItem(key);
        const handoff=JSON.parse(raw);
        return handoff.target===current&&Date.now()-handoff.at<30000?handoff.value:restore();
      }catch{return null;}
    },storageKey,resolvedView};
  }
  return {desiredView,query,attach};
});
