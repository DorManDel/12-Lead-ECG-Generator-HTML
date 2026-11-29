const test=require("node:test"),assert=require("node:assert/strict");
const {desiredView,attach}=require("../js/ecg-layout.js");
test("automatic and pinned layouts",()=>{
  for(const narrow of [false,true]){
    assert.equal(desiredView(null,narrow),narrow?"mobile":"desktop");
    assert.equal(desiredView("desktop",narrow),"desktop");
    assert.equal(desiredView("mobile",narrow),"mobile");
    assert.equal(desiredView("preview",narrow),"mobile");
  }
});
test("responsive changes transfer the session and preserve deployment prefixes",()=>{
  const store=new Map();
  function fake(href,narrow){
    const media={matches:narrow,addEventListener(_,fn){this.change=fn}};
    const win={location:{href,search:new URL(href).search,replace(next){this.next=next}},matchMedia:()=>media,addEventListener(){},setTimeout(fn){fn();return 1},clearTimeout(){},sessionStorage:{getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k)}};
    return {win,media};
  }
  const a=fake("https://example.test/project/dev/engine/",false),desktop=attach(a.win,"desktop");
  assert.equal(a.win.location.next,undefined);
  desktop.registerCapture(()=>({code:"example",lead:"II"}));
  a.media.matches=true;a.media.change();
  assert.equal(a.win.location.next,"https://example.test/project/dev/engine/mobile/");
  const b=fake(a.win.location.next,true),mobile=attach(b.win,"mobile");
  assert.deepEqual(mobile.takeHandoff(),{code:"example",lead:"II"});
  assert.equal(mobile.takeHandoff(),null);
  assert.notEqual(mobile.storageKey("prefs"),"prefs");
  b.media.matches=false;b.media.change();
  assert.equal(b.win.location.next,"https://example.test/project/dev/engine/");
});
