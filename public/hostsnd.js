// TV sound cues: one sound for every big event (sounds are in sfx.js)
function hostSounds(v,p){if(!p||(typeof MUTED!=='undefined'&&MUTED))return;const S=(k,a,d)=>d?setTimeout(()=>SFX.play(k,a),d):SFX.play(k,a),ph=v.phase;
 if(v.paused!==p.paused){MUSIC.pause(v.paused);S(v.paused?'pause':'resume')}
 if(ph!==p.phase){
  if(ph==='welcome')S('dramatic');else if(ph==='rules')S('rules');
  else if(ph==='roundIntro'){if(v.cart){S('finalStart');S('fanfare',0,600);S('crack',0,300)}else{S('roundStart');S('swish',0,200)}}
  else if(ph==='guess'){S('roundGo');S('swish',0,100)}
  else if(ph==='stack'){[0,1,2,3,4].forEach(i=>S('card',i,i*330));S('float',0,2200)}
  else if(ph==='flip')S('flip');
  else if(ph==='reveal')S('swish');
  else if(ph==='board'){S('score');if(v.last)S('dramatic',0,300)}
  else if(ph==='cart'){S('roundGo');S('crack',0,200)}
  else if(ph==='cartReveal')S('crack');
  else if(ph==='final')S('finalIntro')}
 else if(ph==='lobby'){if(v.players.some(x=>!p.players.some(y=>y.id===x.id)))S('drop')}
 else if(ph==='guess'||ph==='cart'){if(ph==='guess'&&v.idx!==p.idx){S('swish');return}const old=new Set(p.locked||[]);const nw=(v.locked||[]).filter(id=>!old.has(id));
  nw.forEach((id,i)=>{S('buzz',0,i*140);setTimeout(()=>{const e=document.querySelector('.lec[data-id="'+id+'"]');if(e){e.classList.remove('bump');void e.offsetWidth;e.classList.add('bump')}},30+i*140)})}
 else if(ph==='rules'){if(v.rule!==p.rule)S('pop',v.rule+2)}
 else if(ph==='reveal'){if(v.revIdx!==p.revIdx||v.step!==p.step){
   if(v.step==='show'){S('card');v.roster.forEach((x,i)=>S('pop',i%12,400+i*90))}
   else if(v.step==='drum'){S('drum',2.4);MUSIC.hushFor(2.5)}
   else if(v.step==='price'){SFX.stop('drum');S('ding');S(v.exact&&Object.values(v.exact).some(Boolean)?'exact':'correct',0,250);S('score',0,700)}}}
 else if(ph==='cartReveal'){if(v.step==='thaw'&&v.thaw!==p.thaw)S('crack',v.thaw);if(v.step!==p.step){if(v.step==='count'){S('roll')}else if(v.step==='win'){S('fanfare');S('winnerPhone',0,500)}}}
}
