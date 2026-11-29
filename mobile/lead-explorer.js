/* Educational schematic and live samples from the existing ECG engine. */
(() => {
  "use strict";
  const ECG = window.ECG;
  const limb = ["I", "II", "III", "aVR", "aVL", "aVF"];
  const descriptions = {
    I: "LA − RA. Left arm relative to right arm.",
    II: "LL − RA. Left leg relative to right arm.",
    III: "LL − LA. Left leg relative to left arm.",
    aVR: "Right arm relative to the mean of the left arm and left leg.",
    aVL: "Left arm relative to the mean of the right arm and left leg.",
    aVF: "Left leg relative to the mean of the two arm electrodes.",
    V1: "Fourth intercostal space, right sternal border.",
    V2: "Fourth intercostal space, left sternal border.",
    V3: "Midway between V2 and V4.",
    V4: "Fifth intercostal space, left midclavicular line.",
    V5: "Left anterior axillary line, level with V4.",
    V6: "Left midaxillary line, level with V4.",
    V3R: "Between the right sternal landmark and V4R.",
    V4R: "Fifth intercostal space, right midclavicular line.",
    V5R: "Right anterior axillary line, level with V4R.",
    V6R: "Right midaxillary line, level with V4R."
  };
  const chest = [[135,130],[165,130],[181,140],[198,151],[225,151],[249,151]];
  const rightChest = [[135,130],[165,130],[119,140],[102,151],[75,151],[51,151]];
  const angles = { I:0, II:60, III:120, aVR:-150, aVL:-30, aVF:90 };
  const markup = '<section class="explorer" id="leadExplorer">'+
    '<p>Explore the 10 electrodes and 12 electrical views. The traces below use the current simulator settings, not canned illustrations.</p>'+
    '<div class="explorer-toolbar"><label>Rhythm<select data-ex-preset></select></label><label>BPM<input type="number" data-ex-rate min="1" max="300" inputmode="numeric"></label></div>'+
    '<div class="explorer-actions"><button type="button" data-ex-all aria-pressed="false">Compare all 12</button></div>'+
    '<div class="explorer-lead-picker"><button type="button" class="explorer-lead-trigger" data-ex-picker aria-expanded="false" aria-controls="explorerLeadOptions"><span data-ex-picker-label>Lead II</span><span aria-hidden="true">⌄</span></button>'+
    '<div id="explorerLeadOptions" class="picker-options explorer-lead-options" hidden></div></div>'+
    '<div class="explorer-visual-tabs" role="group" aria-label="Anatomical views"><button type="button" data-ex-view="reference" aria-pressed="true">Anatomy reference</button><button type="button" data-ex-view="interactive" aria-pressed="false">Interactive map</button></div>'+
    '<div data-ex-reference><figure class="explorer-reference"><img loading="lazy" decoding="async" src="https://upload.wikimedia.org/wikipedia/commons/c/c4/Precordial_Leads_3.svg" alt="Standard chest electrode placement on the anterior and lateral chest"><figcaption>Standard V1–V6 · <a href="https://commons.wikimedia.org/wiki/File:Precordial_Leads_3.svg" target="_blank" rel="noopener">Jmarchn, Wikimedia Commons</a> · <a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noopener">CC BY-SA 3.0</a> · unmodified</figcaption></figure>'+
    '<details class="explorer-reference"><summary>Heart and thoracic landmarks</summary><img loading="lazy" decoding="async" src="https://upload.wikimedia.org/wikipedia/commons/7/71/Gray1216.svg" alt="Anterior thorax showing relationships of ribs, lungs, pleura and heart"><figcaption>Gray’s Anatomy, plate 1216 (1918), H. V. Carter; vectorized by Mysid. <a href="https://commons.wikimedia.org/wiki/File:Gray1216.svg" target="_blank" rel="noopener">Public domain source</a>.</figcaption></details>'+
    '<p class="explorer-caption">Reference plates show standard anatomy. Switch to Interactive map to select electrodes directly or view right-sided placement.</p></div>'+
    '<div data-ex-map hidden></div>'+
    '<div class="explorer-live"><h4 data-ex-name></h4><p data-ex-description></p><div data-ex-trace></div></div>'+
    '<p class="explorer-caption" data-ex-scale></p><div data-ex-comparison class="explorer-comparison" hidden></div>'+
    '<div class="explorer-actions"><button type="button" data-ex-show>Show selected lead on main ECG</button></div>'+
    '<h4>Wave components</h4><div data-ex-wave></div><p class="explorer-caption">P: atrial depolarization. QRS: ventricular depolarization. T: ventricular repolarization. This reference is schematic, not a measured waveform.</p>'+
    '<details><summary>Placement notes and sources</summary><p>Chest illustration is an anterior schematic; V6 is on the lateral chest wall, projected to the edge in this view. Limb lead axes are conceptual frontal-plane views, not electrode positions. RA, LA, LL and RL are the four limb electrodes; RL is the reference/ground electrode. Right-sided mode follows this simulator’s V1/V2 retained + V3R–V6R convention.</p>'+
    '<p><a target="_blank" rel="noopener" href="https://www.jacc.org/doi/full/10.1016/j.jacc.2007.01.024">AHA/ACC/HRS standardization statement</a> · <a target="_blank" rel="noopener" href="https://litfl.com/ECG-lead-positioning/">Right-sided placement reference</a></p></details>'+
    '<p class="explorer-caption">Synthetic educational model; not clinically validated or for diagnosis.</p></section>';

  function mapSvg(selected, right) {
    const points = right ? rightChest : chest;
    const names = ECG.chestLeadNames(right);
    const markers = points.map(([x,y],i) => {
      const name = names[i], active = selected === name;
      return '<g data-lead="'+name+'" role="button" tabindex="0" aria-label="Select '+name+'" aria-pressed="'+active+'">'+
        '<circle cx="'+x+'" cy="'+y+'" r="'+(active?10:7)+'" fill="'+(active?'#37ded1':'#335c78')+'" stroke="#e0f9fc" stroke-width="1.2"/>'+
        '<text x="'+x+'" y="'+(y+(i===2?-12:18))+'" text-anchor="middle" fill="#fff" font-size="9" font-weight="700" stroke="#142838" stroke-width="2" paint-order="stroke">'+name+'</text></g>';
    }).join("");
    const theta = angles[selected];
    const arrow = Number.isFinite(theta) ? '<path d="M150 93L'+(150+52*Math.cos(theta*Math.PI/180)).toFixed(1)+' '+(93+52*Math.sin(theta*Math.PI/180)).toFixed(1)+'" stroke="#37ded1" stroke-width="3" marker-end="url(#exArrow)" />' : '';
    const ribs = [69,85,101,118,141,164,181].map(y=>{
      return '<path d="M140 '+y+'Q107 '+(y-9)+' 78 '+(y+10)+'L55 '+(y+13)+'M160 '+y+'Q193 '+(y-9)+' 222 '+(y+10)+'L245 '+(y+13)+'" fill="none" stroke="#c9b8a9" stroke-width="4" stroke-opacity=".65"/>';
    }).join("");
    return '<svg class="explorer-map" viewBox="0 0 300 322" xmlns="http://www.w3.org/2000/svg" role="group" aria-label="Electrode locations, chest and frontal-plane limb axes">'+
      '<defs><linearGradient id="exBody" x1="0" x2="1"><stop stop-color="#8c7771"/><stop offset=".5" stop-color="#c5a99b"/><stop offset="1" stop-color="#8c7771"/></linearGradient><radialGradient id="exHeart"><stop stop-color="#e39091"/><stop offset="1" stop-color="#8c3448"/></radialGradient><marker id="exArrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0 0L6 3 0 6Z" fill="#37ded1"/></marker></defs>'+
      '<g font-family="system-ui,sans-serif"><text x="12" y="15" fill="#b9d8e7" font-size="10">Patient right</text><text x="288" y="15" text-anchor="end" fill="#b9d8e7" font-size="10">Patient left</text>'+
      '<path d="M132 20L128 40Q99 42 74 54Q48 66 39 97L25 193L44 197 64 116 67 198Q150 220 233 198L236 116 256 197 275 193 261 97Q252 66 226 54Q201 42 172 40L168 20" fill="url(#exBody)" stroke="#c6aba1" stroke-width="1.5"/>'+
      '<path d="M142 58Q109 44 80 70M158 58Q191 44 220 70" fill="none" stroke="#f0d9c8" stroke-width="6" stroke-linecap="round"/>'+
      '<path d="M138 63Q91 56 78 102L73 177Q105 199 136 170ZM162 63Q209 56 222 102L227 177Q195 199 164 170Z" fill="#577887" opacity=".6"/>'+
      ribs+'<path d="M141 61H159L157 151 150 171 143 151Z" fill="#ddc8b4" stroke="#cdb7a5"/>'+
      '<path d="M148 106C124 92 119 122 132 145C144 169 167 188 193 190C190 172 207 153 203 132C200 108 175 97 160 111Z" fill="url(#exHeart)" stroke="#efb2ab" stroke-width="1.5" opacity=".85"/>'+
      '<path d="M158 112Q155 91 175 88Q192 88 190 111M144 110Q137 88 145 81" fill="none" stroke="#e59b97" stroke-width="6"/>'+
      '<path d="M55 130H245M45 151H255M102 60V178M198 60V178" fill="none" stroke="#d6f0f4" stroke-width=".8" stroke-dasharray="3 4" opacity=".55"/>'+
      '<text x="30" y="127" fill="#e7f5fa" font-size="8">4th</text><text x="30" y="149" fill="#e7f5fa" font-size="8">5th</text>'+
      markers+'<path d="M12 213H288" stroke="#4b6d80"/>'+
      '<text x="12" y="227" fill="#d0e5f1" font-size="10">Limb electrodes</text><text x="169" y="227" fill="#d0e5f1" font-size="10">Frontal lead axis</text>'+
      '<g transform="translate(0 166) scale(.55)"><circle cx="132" cy="130" r="12" fill="#b9a69c"/><path d="M120 146L99 154 73 190 85 196 108 168 108 213 95 260 109 265 132 218 154 265 168 260 155 213 155 168 180 196 192 190 165 154 144 146Z" fill="#a99288" stroke="#d4c0b4"/>'+
      '<g fill="#37ded1" stroke="#fff" stroke-width="1"><circle cx="81" cy="191" r="6"/><circle cx="184" cy="191" r="6"/><circle cx="103" cy="258" r="6"/><circle cx="161" cy="258" r="6"/></g><g fill="#fff" font-size="12"><text x="47" y="190">RA</text><text x="195" y="190">LA</text><text x="71" y="270">RL</text><text x="174" y="270">LL</text></g></g>'+
      '<g transform="translate(84 190) scale(.85)"><circle cx="150" cy="93" r="52" stroke="#638598" fill="none" stroke-dasharray="3 4"/>'+
      Object.values(angles).map(a=>'<path d="M150 93L'+(150+52*Math.cos(a*Math.PI/180)).toFixed(1)+' '+(93+52*Math.sin(a*Math.PI/180)).toFixed(1)+'" stroke="#638598" stroke-width="1"/>').join("")+
      arrow+'<circle cx="150" cy="93" r="3" fill="#fff"/></g></g></svg>';
  }

  // All views have the same 4-second time span and a shared display gain.
  const duration = 4000, sampleStep = 4, width = 400, height = 112, baseline = 56;
  function sampleAll(signal, names) {
    return Object.fromEntries(names.map(name => [name, Array.from({length:duration/sampleStep+1}, (_,i)=>signal.sample(name,i*sampleStep))]));
  }
  function displayGain(samples) {
    let peak=0;
    for (const values of Object.values(samples)) for (const value of values) if (Number.isFinite(value)) peak=Math.max(peak,Math.abs(value));
    return Math.min(10, 11/Math.max(peak,.01));
  }
  function traceSvg(name, values, gain, suffix) {
    const path=values.map((v,i)=>(i?"L":"M")+(i*width/(values.length-1)).toFixed(2)+" "+(baseline-(Number.isFinite(v)?v:0)*gain*4).toFixed(2)).join("");
    const id="exgrid-"+suffix;
    return '<svg class="explorer-trace" viewBox="0 0 400 112" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Synthetic '+name+' waveform, four seconds">'+
      '<defs><pattern id="'+id+'" width="4" height="4" patternUnits="userSpaceOnUse"><path d="M4 0H0V4" fill="none" stroke="#efb6bc" stroke-width=".45"/></pattern></defs>'+
      '<rect width="400" height="112" fill="#fffafa"/><rect width="400" height="112" fill="url(#'+id+')"/>'+
      '<path d="'+path+'" fill="none" stroke="#25333e" stroke-width="1.25" stroke-linejoin="round"/><text x="5" y="12" font-size="10" font-weight="700" fill="#30424d">'+name+'</text></svg>';
  }
  function mount(container,hooks) {
    const root=container.querySelector(".explorer"), q=s=>root.querySelector(s);
    let right=hooks.getRight(), selected=hooks.initialLead, compare=false, lastSignal, samples, gain;
    let view = right ? "interactive" : "reference";
    const picker=q("[data-ex-picker]"), pickerPanel=q("#explorerLeadOptions");
    function setPicker(open){pickerPanel.hidden=!open;picker.setAttribute("aria-expanded",String(open));}
    function setView(next){view=next;q("[data-ex-map]").hidden=view!=="interactive";q("[data-ex-reference]").hidden=view!=="reference";for(const b of root.querySelectorAll("[data-ex-view]"))b.setAttribute("aria-pressed",String(b.dataset.exView===view));}
    const preset=q("[data-ex-preset]"), rate=q("[data-ex-rate]");
    const groups = new Map();
    for(const [id,profile] of Object.entries(ECG.rhythmProfiles)){
      if(!groups.has(profile.group)) groups.set(profile.group,[]);
      groups.get(profile.group).push([id,profile.label]);
    }
    for(const [label,items] of groups){
      const group=document.createElement("optgroup");group.label=label;
      for(const [id,name] of items){const opt=document.createElement("option");opt.value=id;opt.textContent=name;group.append(opt);}
      preset.append(group);
    }
    q("[data-ex-wave]").innerHTML=ECG.education.waveDiagram("all");
    const names=()=>[...limb,...ECG.chestLeadNames(right)];
    if(!names().includes(selected)) selected="II";
    function updateMap(){
      q("[data-ex-map]").innerHTML=mapSvg(selected,right);
      q("[data-ex-picker-label]").textContent="Lead "+selected+(right?" · Right-sided":"");
      pickerPanel.innerHTML='<div class="lead-options-actions"><button type="button" data-ex-all aria-pressed="'+compare+'">Compare all 12</button><button type="button" class="right-lead-toggle" data-ex-side aria-pressed="'+right+'"><span>Right-sided ECG</span><span>'+(right?"On":"Off")+'</span></button></div>'+
        Object.entries({"Limb leads":limb,"Chest leads":ECG.chestLeadNames(right)}).map(([label,leads])=>'<section><h3>'+label+'</h3><div class="lead-options-grid">'+leads.map(name=>'<button type="button" data-lead="'+name+'" aria-pressed="'+(selected===name)+'">'+name+'</button>').join("")+'</div></section>').join("");
      q("[data-ex-name]").textContent="Lead "+selected;
      q("[data-ex-description]").textContent=descriptions[selected];
      for(const b of root.querySelectorAll("[data-ex-all]"))b.setAttribute("aria-pressed",String(compare));
      setView(view);
    }
    function refresh(force=false){
      if(!root.isConnected) return;
      const config=hooks.getState(), signal=hooks.getSignal();
      preset.value=config.preset;
      rate.disabled=!hooks.canSetRate();
      if(document.activeElement!==rate) rate.value=rate.disabled?"":config.rate;
      if(force||signal!==lastSignal){
        samples=sampleAll(signal,names()); gain=displayGain(samples); lastSignal=signal;
        q("[data-ex-trace]").innerHTML=traceSvg(selected,samples[selected],gain,"selected");
        q("[data-ex-scale]").textContent="4 s · 25 mm/s equivalent · "+gain.toFixed(1)+" mm/mV equivalent · shared display gain";
        const comparison=q("[data-ex-comparison]");
        comparison.hidden=!compare;
        comparison.innerHTML=compare?names().map((n,i)=>traceSvg(n,samples[n],gain,"mini-"+i)).join(""):"";
      }
    }
    function choose(name){
      if(!names().includes(name))return;
      selected=name; updateMap(); refresh(true);
    }
    root.addEventListener("click",event=>{
      const lead=event.target.closest("[data-lead]");
      if(lead){const name=lead.dataset.lead;const isButton=lead.tagName==="BUTTON";choose(name);if(isButton){setPicker(false);picker.focus({preventScroll:true});}return;}
      if(event.target.closest("[data-ex-picker]")){setPicker(pickerPanel.hidden);return;}
      const viewButton=event.target.closest("[data-ex-view]");
      if(viewButton){setView(viewButton.dataset.exView);return;}
      if(event.target.closest("[data-ex-side]")){
        right=!right;
        if(/^V[3-6]R?$/.test(selected)) selected=selected.slice(0,2)+(right?"R":"");
        if(right)view="interactive";
        updateMap();refresh(true);setPicker(false);picker.focus({preventScroll:true});
      }else if(event.target.closest("[data-ex-all]")){
        compare=!compare;updateMap();refresh(true);setPicker(false);
      }else if(event.target.closest("[data-ex-show]")) hooks.showLead(selected,right);
      else if(!pickerPanel.contains(event.target))setPicker(false);
    });
    root.addEventListener("keydown",event=>{
      if(event.key==="Escape"&&!pickerPanel.hidden){event.preventDefault();event.stopPropagation();setPicker(false);picker.focus();return;}
      const target=event.target.closest("g[data-lead]");
      if(target&&(event.key==="Enter"||event.key===" ")){event.preventDefault();const name=target.dataset.lead;choose(name);root.querySelector('g[data-lead="'+name+'"]')?.focus();}
    });
    preset.addEventListener("change",()=>{hooks.setPreset(preset.value);refresh(true);});
    rate.addEventListener("input",()=>{if(rate.valueAsNumber>=1&&rate.valueAsNumber<=300){hooks.setRate(rate.valueAsNumber);refresh(true);}});
    rate.addEventListener("change",()=>{if(Number.isFinite(rate.valueAsNumber))hooks.setRate(rate.valueAsNumber);rate.value=hooks.getState().rate;refresh(true);});
    updateMap();refresh(true);
    return {refresh};
  }
  ECG.leadExplorer={markup,mount,sampleAll,displayGain,traceSvg};
})();
