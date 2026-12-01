/* Independent expected zoom geometry; actual CSS transform is supplied by renderer. */
(function(root,factory){if(typeof module==="object"&&module.exports)module.exports=factory();else root.StudioCalibration=factory()})(typeof window==="undefined"?null:window,function(){
function measure(unit,zoom,scaleX,scaleY,gain,speed){
 if(![unit,zoom,scaleX,scaleY,gain,speed].every(v=>Number.isFinite(v)&&v>0))return null;
 const expected=unit*zoom,x=unit*scaleX,y=unit*scaleY;
 return {expectedGrid:expected,actualGridX:x,actualGridY:y,errorX:100*(x/expected-1),errorY:100*(y/expected-1),largeGridX:5*x,largeGridY:5*y,msPerSquare:1000/speed,mvPerSquare:1/gain,pass:Math.max(Math.abs(x/expected-1),Math.abs(y/expected-1))<=.01};
}
return {measure};
});