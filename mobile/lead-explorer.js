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
  const electrodes = {RA:[67,205],LA:[233,205],RL:[124,345],LL:[176,345]};
  const connections = {
    I:{positive:["LA"],negative:["RA"]},
    II:{positive:["LL"],negative:["RA"]},
    III:{positive:["LL"],negative:["LA"]},
    aVR:{positive:["RA"],reference:["LA","LL"]},
    aVL:{positive:["LA"],reference:["RA","LL"]},
    aVF:{positive:["LL"],reference:["RA","LA"]}
  };
  function leadConnection(name) {
    return connections[name] ?? {positive:[name],reference:["RA","LA","LL"]};
  }
  const markup = '<section class="explorer" id="leadExplorer">'+
    '<div class="explorer-toolbar"><label>Rhythm<select data-ex-preset aria-label="Rhythm"></select></label><label>BPM<input type="number" data-ex-rate min="1" max="300" inputmode="numeric" aria-label="BPM"></label>'+
    '<div class="explorer-lead-picker"><span class="explorer-field-label">Lead</span><button type="button" class="explorer-lead-trigger" data-ex-picker aria-expanded="false" aria-controls="explorerLeadOptions"><span data-ex-picker-label>II</span><span aria-hidden="true">⌄</span></button>'+
    '<div id="explorerLeadOptions" class="picker-options explorer-lead-options" hidden></div></div>'+
    '<div class="explorer-compare-control"><span class="explorer-field-label">Compare</span><button type="button" data-ex-all aria-pressed="false" title="Compare all 12 leads" aria-label="Compare all 12 leads">12</button></div></div>'+
    '<div class="explorer-visual-tabs" role="group" aria-label="Anatomical views"><button type="button" data-ex-view="reference" aria-pressed="false">Anatomy reference</button><button type="button" data-ex-view="interactive" aria-pressed="true">Interactive map</button></div>'+
    '<div data-ex-reference hidden><figure class="explorer-reference"><img loading="lazy" decoding="async" src="https://upload.wikimedia.org/wikipedia/commons/7/71/Gray1216.svg" alt="Anterior thorax showing relationships of ribs, lungs, pleura and heart"><figcaption>Gray’s Anatomy, plate 1216 (1918), H. V. Carter; vectorized by Mysid. <a href="https://commons.wikimedia.org/wiki/File:Gray1216.svg" target="_blank" rel="noopener">Public domain source</a>.</figcaption></figure>'+
    '<details class="explorer-reference"><summary>Chest electrode placement (V1–V6)</summary><img loading="lazy" decoding="async" src="https://upload.wikimedia.org/wikipedia/commons/c/c4/Precordial_Leads_3.svg" alt="Standard chest electrode placement"><div class="explorer-source">Jmarchn, <a href="https://commons.wikimedia.org/wiki/File:Precordial_Leads_3.svg" target="_blank" rel="noopener">Wikimedia Commons</a> · <a href="https://creativecommons.org/licenses/by-sa/3.0/" target="_blank" rel="noopener">CC BY-SA 3.0</a> · unmodified</div></details>'+
    '<details class="explorer-reference"><summary>All ten electrodes — full-body reference</summary><img loading="lazy" decoding="async" src="https://upload.wikimedia.org/wikipedia/commons/c/ca/Annotated_ECGcolor.svg" alt="Full-body diagram of ten ECG electrodes"><div class="explorer-source">Tazie25, <a href="https://commons.wikimedia.org/wiki/File:Annotated_ECGcolor.svg" target="_blank" rel="noopener">Wikimedia Commons</a> · <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noopener">CC BY-SA 4.0</a> · unmodified</div></details>'+
    '<p class="explorer-caption">Historical/reference illustrations; use the interactive map for the selected lead and polarity.</p></div>'+
    '<div data-ex-map></div>'+
    '<div class="explorer-live"><div class="explorer-live-heading"><h4 data-ex-name></h4><span data-ex-formula></span></div><p data-ex-description></p><div data-ex-trace></div></div>'+
    '<p class="explorer-caption" data-ex-scale></p><div data-ex-comparison class="explorer-comparison" hidden></div>'+
    '<div class="explorer-actions"><button type="button" data-ex-show>Show selected lead on main ECG</button></div>'+
    '<details class="explorer-more"><summary>More learning resources</summary><div class="explorer-more-content">'+
    '<details><summary>Heart and thoracic landmarks — Gray’s Anatomy</summary><figure class="explorer-reference"><img loading="lazy" decoding="async" src="https://upload.wikimedia.org/wikipedia/commons/7/71/Gray1216.svg" alt="Gray’s Anatomy plate 1216, anterior thorax"><figcaption>H. V. Carter; vectorized by Mysid. <a href="https://commons.wikimedia.org/wiki/File:Gray1216.svg" target="_blank" rel="noopener">Public domain source</a>.</figcaption></figure></details>'+
    '<details><summary>Wave components (PQRST)</summary><div data-ex-wave></div><p class="explorer-caption">P: atrial depolarization. QRS: ventricular depolarization. T: ventricular repolarization. Schematic reference.</p></details>'+
    '<details><summary>Placement notes and sources</summary><p>10 electrodes produce 12 electrical views. RA = right arm, LA = left arm, LL = left leg, RL = right leg (reference/ground; not a measuring lead). The augmented leads use the mean of the other two limb electrodes. Chest leads use the Wilson central terminal (mean of RA, LA, LL). The body and chest are educational schematics, not anatomically calibrated; V6 is on the lateral chest wall. Right-sided mode retains V1/V2 and mirrors V3–V6.</p>'+
    '<p><a target="_blank" rel="noopener" href="https://www.jacc.org/doi/full/10.1016/j.jacc.2007.01.024">AHA/ACC/HRS standardization statement</a> · <a target="_blank" rel="noopener" href="https://litfl.com/ECG-lead-positioning/">Chest placement reference</a></p></details>'+
    '</div></details>'+
    '<p class="explorer-caption">Synthetic educational model; not clinically validated or for diagnosis.</p></section>';

  function formula(name) {
    const conn=leadConnection(name);
    return conn.negative ? name+" = "+conn.positive[0]+" − "+conn.negative[0] :
      name+" = "+conn.positive[0]+" − ("+conn.reference.join(" + ")+")/"+conn.reference.length;
  }
  function mapSvg(selected, right) {
    const points = right ? rightChest : chest;
    const names = ECG.chestLeadNames(right);
    const conn=leadConnection(selected);
    const isLimb=limb.includes(selected);
    const tone=name=>conn.positive.includes(name)?"#0c9387":(conn.negative??[]).includes(name)?"#cb5366":(conn.reference??[]).includes(name)?"#c59342":"#74899b";
    const role=name=>conn.positive.includes(name)?"+":(conn.negative??[]).includes(name)?"−":(conn.reference??[]).includes(name)?"ref":name==="RL"?"GND":"";
    const chestMarkers=points.map(([x,y],i)=>{
      const name=names[i],active=selected===name,dy=i===2?-16:19;
      return '<g data-lead="'+name+'" role="button" tabindex="0" aria-label="Select '+name+'" aria-pressed="'+active+'">'+
      '<circle cx="'+x+'" cy="'+y+'" r="14" fill="transparent"/>'+(active?'<circle cx="'+x+'" cy="'+y+'" r="12" fill="#0c9387" opacity=".18" stroke="#0c9387" stroke-dasharray="3 2"/>':'')+
      '<circle cx="'+x+'" cy="'+y+'" r="'+(active?8:6)+'" fill="'+tone(name)+'" stroke="#fff" stroke-width="1.5"/>'+
      '<text x="'+x+'" y="'+(y+dy)+'" text-anchor="middle" font-size="11" font-weight="'+(active?800:600)+'" fill="'+(active?"#08766d":"#263e4b")+'" paint-order="stroke" stroke="#f4f7f6" stroke-width="3">'+name+'</text></g>';
    }).join("");
    const theta=angles[selected];
    const axis=(a,len=45)=>[150+len*Math.cos(a*Math.PI/180),142+len*Math.sin(a*Math.PI/180)];
    const arrow=Number.isFinite(theta)?'<path d="M150 142L'+axis(theta).join(" ")+'" stroke="#0c9387" stroke-width="3" marker-end="url(#bodyArrow)"/>':"";
    const routes=isLimb&&conn.negative?'<path d="M'+electrodes[conn.negative[0]].join(" ")+'L'+electrodes[conn.positive[0]].join(" ")+'" fill="none" stroke="#0c9387" stroke-width="2.4" stroke-dasharray="7 4" marker-end="url(#bodyArrow)"/>':"";
    const limbMarkers=Object.entries(electrodes).map(([name,[x,y]])=>{
      const side=x<150?-1:1,active=role(name)&&name!=="RL";
      return '<g data-electrode="'+name+'"><circle cx="'+x+'" cy="'+y+'" r="'+(active?13:9)+'" fill="'+tone(name)+'" opacity=".2"/>'+
      '<circle cx="'+x+'" cy="'+y+'" r="6" fill="'+tone(name)+'" stroke="#fff" stroke-width="1.5"/>'+
      '<text x="'+(x+side*13)+'" y="'+(y-3)+'" text-anchor="'+(side<0?"end":"start")+'" font-size="11" font-weight="700" fill="#29404e">'+name+'</text>'+
      '<text x="'+(x+side*13)+'" y="'+(y+10)+'" text-anchor="'+(side<0?"end":"start")+'" font-size="10" font-weight="700" fill="'+tone(name)+'">'+role(name)+'</text></g>';
    }).join("");
    const tinyChest=points.map(([x,y],i)=>'<circle cx="'+(150+(x-150)*.43)+'" cy="'+(105+(y-130)*.50)+'" r="'+(selected===names[i]?4.5:2.5)+'" fill="'+tone(names[i])+'" stroke="#fff" stroke-width=".7"/>').join("");
    const axisButtons=Object.entries(angles).map(([name,a])=>{
      const [x,y]=axis(a,60),[bx,by]=axis(a,45),active=name===selected;
      return '<g data-lead="'+name+'" role="button" tabindex="0" aria-label="Select lead '+name+'" aria-pressed="'+active+'"><path d="M150 142L'+bx+' '+by+'" stroke="'+(active?"#0c9387":"#9aafba")+'" stroke-width="1" stroke-dasharray="2 3"/><circle cx="'+x+'" cy="'+y+'" r="13" fill="'+(active?"#0c9387":"#eff3f4")+'" stroke="'+(active?"#0c9387":"#a8bbc4")+'"/><text x="'+x+'" y="'+(y+3.5)+'" font-size="10" font-weight="700" fill="'+(active?"#fff":"#314c5c")+'" text-anchor="middle">'+name+'</text></g>';
    }).join("");
    const ribs=[69,85,101,118,141,164,181].map(y=>'<path d="M140 '+y+'Q107 '+(y-9)+' 78 '+(y+10)+'L55 '+(y+13)+'M160 '+y+'Q193 '+(y-9)+' 222 '+(y+10)+'L245 '+(y+13)+'" fill="none" stroke="#c8b9a3" stroke-width="4" stroke-opacity=".75"/>').join("");
    const chestSvg='<svg class="explorer-map explorer-chest-map" viewBox="0 0 300 218" role="group" aria-label="Chest electrode positions"><defs><linearGradient id="chestSkin"><stop stop-color="#b9a494"/><stop offset=".5" stop-color="#f0dac9"/><stop offset="1" stop-color="#b9a494"/></linearGradient></defs>'+
      '<rect width="300" height="218" rx="12" fill="#f4f7f6"/><text x="12" y="16" font-size="10" fill="#516a77">Patient right</text><text x="288" y="16" text-anchor="end" font-size="10" fill="#516a77">Patient left</text>'+
      '<path d="M132 22L129 40C109 42 82 47 62 64C43 80 36 104 30 139L25 203H275L270 139C264 104 257 80 238 64C218 47 191 42 171 40L168 22" fill="url(#chestSkin)" stroke="#9a887d" stroke-width="1.5"/>'+
      '<path d="M142 58Q109 44 80 70M158 58Q191 44 220 70" fill="none" stroke="#fff2da" stroke-width="6" stroke-linecap="round"/>'+
      '<path d="M138 63Q91 56 78 102L73 177Q105 199 136 170ZM162 63Q209 56 222 102L227 177Q195 199 164 170Z" fill="#93b6c0" opacity=".46"/>'+ribs+
      '<path d="M141 61H159L157 151 150 171 143 151Z" fill="#e3cbb1" stroke="#c2aa94"/><path d="M148 106C124 92 119 122 132 145C144 169 167 188 193 190C190 172 207 153 203 132C200 108 175 97 160 111Z" fill="#ba6673" opacity=".46"/>'+
      '<path d="M55 130H245M45 151H255M102 60V178M198 60V178" fill="none" stroke="#718e9b" stroke-width=".8" stroke-dasharray="3 4" opacity=".8"/>'+
      '<text x="10" y="127" font-size="9" fill="#516a77">4th ICS</text><text x="10" y="149" font-size="9" fill="#516a77">5th ICS</text>'+chestMarkers+'</svg>';
    const bodySvg='<svg class="explorer-map explorer-body-map" viewBox="0 0 300 372" role="group" aria-label="Full body electrode locations and frontal-plane lead axes">'+
      '<defs><linearGradient id="bodySkin"><stop stop-color="#c4ad9e"/><stop offset=".42" stop-color="#f1dfce"/><stop offset="1" stop-color="#c4ad9e"/></linearGradient><marker id="bodyArrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto"><path d="M0 0L6 3 0 6Z" fill="#0c9387"/></marker></defs>'+
      '<rect width="300" height="372" rx="12" fill="#f4f7f6"/><g font-family="system-ui,sans-serif"><text x="12" y="17" font-size="10" fill="#516a77">Patient right</text><text x="288" y="17" text-anchor="end" font-size="10" fill="#516a77">Patient left</text>'+
      '<ellipse cx="150" cy="40" rx="22" ry="27" fill="url(#bodySkin)" stroke="#b19a8a"/>'+
      '<path d="M138 62L137 73C120 79 106 77 95 92C84 110 83 138 76 163L60 202C57 209 58 219 64 221C72 223 77 210 79 204L99 165L110 128L112 190C111 208 109 228 115 254L118 305L113 340C110 350 112 355 123 355L135 355C141 353 139 346 137 338L139 299L150 249L161 299L163 338C161 346 159 353 165 355L177 355C188 355 190 350 187 340L182 305L185 254C191 228 189 208 188 190L190 128L201 165L221 204C223 210 228 223 236 221C242 219 243 209 240 202L224 163C217 138 216 110 205 92C194 77 180 79 163 73L162 62" fill="url(#bodySkin)" stroke="#ac9789" stroke-width="1.5"/>'+
      '<path d="M137 80Q120 80 104 98M163 80Q180 80 196 98M150 81V125M122 125Q136 133 148 128M178 125Q164 133 152 128M135 193Q150 201 165 193M150 168V218M124 251L125 305M176 251L175 305" fill="none" stroke="#b19a89" stroke-width="1.4" opacity=".65"/>'+
      '<path d="M149 111C138 101 131 112 138 128C146 140 154 146 168 149C169 132 178 121 170 111C163 104 154 105 149 111Z" fill="#bc6673" opacity=".6"/>'+
      routes+tinyChest+axisButtons+arrow+'<circle cx="150" cy="142" r="3" fill="#365865"/>'+limbMarkers+
      '</g></svg>';
    return '<div class="explorer-anatomy"><figure><figcaption>Full body · limb leads &amp; axes</figcaption>'+bodySvg+'</figure><figure><figcaption>Chest close-up · '+(right?"right-sided":"standard")+'</figcaption>'+chestSvg+'<p class="explorer-caption">V6/V6R lies on the lateral chest wall.</p></figure></div>'+
      '<div class="explorer-legend"><span><i style="background:#0c9387"></i> Positive</span><span><i style="background:#cb5366"></i> Negative</span><span><i style="background:#c59342"></i> Reference</span><span><i style="background:#74899b"></i> Other / ground</span></div>';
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
    let view = "interactive";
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
      q("[data-ex-picker-label]").textContent=selected;
      pickerPanel.innerHTML='<div class="lead-options-actions"><button type="button" data-ex-all aria-pressed="'+compare+'">Compare all 12</button><button type="button" class="right-lead-toggle" data-ex-side aria-pressed="'+right+'"><span>Right-sided ECG</span><span>'+(right?"On":"Off")+'</span></button></div>'+
        Object.entries({"Limb leads":limb,"Chest leads":ECG.chestLeadNames(right)}).map(([label,leads])=>'<section><h3>'+label+'</h3><div class="lead-options-grid">'+leads.map(name=>'<button type="button" data-lead="'+name+'" aria-pressed="'+(selected===name)+'">'+name+'</button>').join("")+'</div></section>').join("");
      q("[data-ex-name]").textContent="Lead "+selected;
      q("[data-ex-description]").textContent=descriptions[selected];
      q("[data-ex-formula]").textContent=formula(selected);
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
      selected=name; view="interactive"; updateMap(); refresh(true);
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
  ECG.leadExplorer={markup,mount,sampleAll,displayGain,traceSvg,leadConnection,formula,mapSvg};
})();
