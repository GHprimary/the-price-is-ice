// Robert Cane the Third on the TV: idle animation from robert-cane.js, speech bubbles (no voice yet), a short mouth flap per bubble, gestures.
import { RobertCane } from '/robert/robert-cane.js';
const el=document.createElement('div');el.id='rob';el.innerHTML='<div class=rbody></div><div class=rbub></div>';document.getElementById('stage').appendChild(el);
// a generic 0.9 s mouth movement clip (no lip sync: just a short "talking" flap while a bubble appears)
const env=[];for(let i=0;i<90;i++){const v=Math.round(48+60*Math.abs(Math.sin(i/6)))};
const envS=Array.from({length:90},(_,i)=>String.fromCharCode(48+Math.round(55*Math.abs(Math.sin(i/7))))).join('');
const cues=[{t:0,v:'X'},{t:.06,v:'C'},{t:.2,v:'B'},{t:.32,v:'D'},{t:.46,v:'C'},{t:.58,v:'B'},{t:.7,v:'E'},{t:.82,v:'X'}];
const data={clips:{flap:{dur:.9,cues,env:envS,beats:[.3],pauses:[],question:false,offset:.85},flap2:{dur:1.5,cues:[...cues,{t:.9,v:'C'},{t:1.05,v:'D'},{t:1.2,v:'B'},{t:1.38,v:'X'}],env:envS+envS.slice(0,60),beats:[.3,1],pauses:[],question:false,offset:1.45}}};
let R=null;try{R=new RobertCane(el.querySelector('.rbody'),{lipsync:data,leadMs:0})}catch(e){console.warn('robert',e)}
const bub=el.querySelector('.rbub');let bt=null,lastLine='';
function talk(long){if(!R)return;R.anticipate(200);setTimeout(()=>{const t0=performance.now();R.sync(long?'flap2':'flap',{clock:()=>(performance.now()-t0)/1000})},200)}
window.ROB={
 mode(m){if(el.dataset.mode!==m)el.dataset.mode=m},
 say(text,ms=4200){if(!text)return;lastLine=text;bub.innerHTML=text;bub.classList.remove('on');void bub.offsetWidth;bub.classList.add('on');talk(text.length>34);clearTimeout(bt);if(ms)bt=setTimeout(()=>bub.classList.remove('on'),ms)},
 hush(){bub.classList.remove('on')},
 gesture(){if(R)R.gest={t:performance.now()/1000}},
 plate(ms=5000){if(R)R.showNamePlate(ms)},
 celebrate(on){el.classList.toggle('cele',!!on);clearInterval(this._c);if(on){this.gesture();this._c=setInterval(()=>this.gesture(),2000)}},
 get ready(){return !!R}};
window.dispatchEvent(new Event('robready'));
