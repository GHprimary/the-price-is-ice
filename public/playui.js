let ws,ses=JSON.parse(localStorage.piP||'null'),V=null,HOLD=false,DRAFT=null,LK='';const code0=new URLSearchParams(location.search).get('code')||'';
if(ses&&code0&&ses.code!==code0)ses=null;
const send=m=>ws&&ws.readyState===1&&ws.send(JSON.stringify(m));const F=n=>Number(n).toLocaleString('en-US'),$p=n=>'$'+Number(n).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const left=e=>Math.max(0,(e+SKEW-Date.now())/1000);
function conn(cb){ws=new WebSocket(wsUrl());ws.onopen=cb;ws.onmessage=e=>on(JSON.parse(e.data));ws.onclose=()=>{if(ses&&!HOLD)setTimeout(()=>conn(()=>send({t:'join',code:ses.code,pid:ses.pid})),1500)}}
const R=(rows,h)=>{document.getElementById('app').innerHTML='<div id=root style="grid-template-rows:'+rows+'">'+h+'</div>'+(V&&V.paused?'<div class=pausep>⏸ Paused</div>':'');fitPhone(rows)};
const TITLE='<div class="panel me tt" style="grid-template-columns:1fr"><b class=ttl>❄️ The Price Is Ice</b></div>';
function form(err=''){V=null;R('66px minmax(0,1fr)',TITLE+'<div class="panel card2"><h1>Join the game</h1><p>Look at the TV for the code</p><input id=c inputmode=numeric placeholder="Game code" value="'+esc(code0)+'"><input id=n maxlength=40 placeholder="Your name (max 12)" value="'+esc(PEND?PEND.name:'')+'" oninput="const c=clipName(this.value);if(c!==this.value.trim())this.value=c"><button class=cane onclick="next1()"><span class=cg>Next: your character ▶</span></button><p class=err>'+esc(err)+'</p></div>')}
let PEND=null,PICK=null,CAT=0;DRAFT=(()=>{try{return AVA.norm(JSON.parse(localStorage.weOutfit))}catch{return null}})()||AVA.random();
function next1(){const code=document.getElementById('c').value.trim(),name=clipName(document.getElementById('n').value);if(!code||!name)return form('Enter the code and your name');PEND={code,name};PICK='join';picker('join')}
function join(){if(!PEND)return form();localStorage.weOutfit=JSON.stringify(DRAFT);const {code,name}=PEND;const s=()=>send({t:'join',code,name,outfit:DRAFT});PICK=null;ws&&ws.readyState===1?s():conn(s)}
const CATS=[['b','Character','🧝',AVA.BASES],['h','Headwear','🎅',AVA.HEADWEAR],['e','Eyewear','👓',AVA.EYEWEAR],['t','Top','👕',AVA.TOPS]];
function pickOpt(k,id){DRAFT={...DRAFT,[k]:id};if(k==='b'&&!localStorage.weTouched){const n=AVA.NATIVE[id]||{};DRAFT={...DRAFT,h:n.h||'none',e:n.e||'none',t:n.t||'none'}}picker(PICK)}
function stepOpt(d){const [k,,,L]=CATS[CAT];const i=L.findIndex(x=>x.id===DRAFT[k]);DRAFT={...DRAFT,[k]:L[(i+d+L.length)%L.length].id};if(k!=='b')localStorage.weTouched=1;picker(PICK)}
function shuffleAv(){DRAFT=AVA.random();localStorage.weTouched=1;picker(PICK)}
function pickDone(mode){localStorage.weOutfit=JSON.stringify(DRAFT);if(mode==='join')return join();PICK=null;send({t:'avatar',avatar:DRAFT});LK='';render()}
function picker(mode){PICK=mode;const g=document.getElementById('opts'),st=g?g.scrollTop:0,lastCat=window._lc;window._lc=CAT;const [k,lab,,L]=CATS[CAT];const cur=L.find(x=>x.id===DRAFT[k]);const name=mode==='join'?PEND&&PEND.name:V&&V.me.name;
 R('50px 246px 52px minmax(0,1fr) 64px','<div class="panel me" style="grid-template-columns:1fr"><b style="font-family:var(--font);font-size:30px;text-align:center">🎨 Build your character</b></div>'+
 '<div class="panel pv" id=pv><button class=arr onclick="stepOpt(-1)">‹</button><div class=pvc>'+AV(DRAFT)+'<b>'+esc(name||'')+'</b><small>'+esc(lab)+': '+esc(cur?cur.name:'')+'</small></div><button class=arr onclick="stepOpt(1)">›</button></div>'+
 '<div class=ctabs>'+CATS.map((c,i)=>'<button class="'+(i===CAT?'on':'')+'" onclick="CAT='+i+';picker(PICK)"><span>'+c[2]+'</span>'+c[1]+'</button>').join('')+'</div>'+
 '<div class="panel optw"><div class=opts id=opts>'+L.map(o=>'<div class="op '+(o.id===DRAFT[k]?'on':'')+'" onclick="'+(k==='b'?'':'localStorage.weTouched=1;')+'pickOpt(\''+k+'\',\''+o.id+'\')">'+AV(k==='b'?{...DRAFT,b:o.id}:{...DRAFT,[k]:o.id},k==='b'||k==='t'?{}:{crop:'head'})+'<small>'+esc(o.name.replace(/ Santa Hat$/,' Santa'))+'</small></div>').join('')+'</div></div>'+
 '<div class=pbtn><button class="cane shuf" onclick="shuffleAv()"><span class=cg>🎲 Shuffle</span></button><button class=cane onclick="pickDone(\''+mode+'\')"><span class=cg>'+(mode==='join'?'Join ▶':'Done ✔')+'</span></button></div>');
 const g2=document.getElementById('opts');if(g2&&lastCat===CAT)g2.scrollTop=st;
 const pv=document.getElementById('pv');let x0=null;pv.addEventListener('touchstart',e=>{x0=e.touches[0].clientX},{passive:true});pv.addEventListener('touchend',e=>{if(x0==null)return;const dx=e.changedTouches[0].clientX-x0;x0=null;if(Math.abs(dx)>40)stepOpt(dx<0?1:-1)})}
function on(m){if(m.t==='error'){if(!V){if(ses&&/not found|ended/i.test(m.msg)){ses=null;localStorage.removeItem('piP')}return form(m.msg)}return toast(m.msg)}
 if(m.t==='kicked'){V=null;HOLD=true;return R('minmax(0,1fr)','<div class="panel card2"><div class=big>👋</div><h1>Removed</h1><p>The host removed you from the game.</p><button class=cane onclick="HOLD=false;V=null;LK=\'\';const r=()=>send({t:\'join\',code:ses.code,pid:ses.pid});ws&&ws.readyState===1?r():conn(r)"><span class=cg>Rejoin ▶</span></button></div>')}
 if(m.t==='banned'){V=null;ses=null;localStorage.removeItem('piP');return form('That account was banned. Join again with a new name & character.')}
 if(m.t==='joined'){ses={code:m.code,pid:m.pid};localStorage.piP=JSON.stringify(ses)}
 if(m.t==='view'){const o=V;V=m.v;SKEW=Date.now()-V.now;sfx(o,V);const k=JSON.stringify({...V,now:0});if(k===LK)return;LK=k;render()}}
function buzz(){try{navigator.vibrate&&navigator.vibrate([60,40,120])}catch(e){}}
let SK='';function sfx(o,v){const k=v.screen+':'+(v.idx??'')+':'+(v.step??'');if(k===SK)return;const f=!SK;SK=k;if(f)return;
 if(v.screen==='guess'||v.screen==='cart')SFX.play('turn');
 else if(v.screen==='reveal'&&v.step==='price')SFX.play(v.exact?'exact':v.pts>=700?'correct':'score');
 else if(v.screen==='cartReveal'&&v.step==='win')SFX.play(v.exact?'exact':'correct');
 else if(v.screen==='final')SFX.play(v.place===1?'winnerPhone':'score')}
const me=(v,line)=>'<div class="panel me"><div class=av>'+AV(v.me.avatar||'🎁')+'</div><div style="min-width:0"><b style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">'+esc(v.me.name)+'</b><div class=turn>'+line+'</div></div><div class=pts><b>'+F(v.me.score)+'</b><small>POINTS</small></div></div>';
const card=(v,line,big,h1,p)=>R('66px minmax(0,1fr)',me(v,line)+'<div class="panel card2">'+(big?'<div class=big>'+big+'</div>':'')+(h1?'<h1>'+h1+'</h1>':'')+(p||'')+'</div>');
// guess pad
let PAD='',PADK='';
function padKey(k){if(V&&V.myGuess!=null)return;if(k==='C')PAD='';else if(k==='<')PAD=PAD.slice(0,-1);else if(PAD.length<6)PAD=(PAD+k).replace(/^0+(?=\d)/,'');try{SFX.play('pop',PAD.length+1)}catch(e){}const d=document.getElementById('pd');if(d)d.innerHTML=padDisp();const b=document.getElementById('lkb');if(b)b.classList.toggle('dis',!PAD)}
const padDisp=()=>'<span class=dl>$</span>'+(PAD?F(+PAD):'<span class=ph>0</span>');
function lockGuess(){if(!PAD||V.myGuess!=null)return;const b=document.getElementById('lkb');if(b)b.classList.add('press');buzz();SFX.play('lockph');send({t:'guess',v:+PAD})}
const LOCK=(dis,fn,lbl)=>'<div class=lkwrap><button id=lkb class="redbtn '+(dis?'dis':'')+'" onpointerdown="this.classList.add(\'press\')" onpointerup="this.classList.remove(\'press\')" onclick="'+fn+'"><span>'+(lbl||'LOCK IT<br>IN')+'</span></button></div>';
// frozen cart
let SEL=[];
function tapCart(i){if(V.locked)return;const j=SEL.indexOf(i);if(j>=0)SEL.splice(j,1);else if(SEL.length<3)SEL.push(i);else{toast('Pick exactly 3. Tap one to unpick it.');return}try{SFX.play('pop',SEL.length+2)}catch(e){}send({t:'cart',sel:SEL});LK='';render()}
function lockCart(){if(SEL.length!==3||V.locked)return;buzz();SFX.play('lockph');send({t:'cart',sel:SEL,lock:true})}
function render(){const v=V;if(!v)return;
 if(PICK==='edit'&&v.phase!=='lobby')PICK=null;
 if(v.screen==='avatar'||PICK==='edit')return picker('edit');
 const ph=v.phase;
 if(ph==='lobby')return R('66px minmax(0,1fr)',me(v,"🎉 You're in!")+'<div class="panel card2 lobbyp"><div class=big>'+AV(v.me.avatar)+'</div><h1>You\'re in!</h1><p>Watch the TV. The game starts soon.</p><p>Guess the prices, get the points! ❄️</p><button class=cane onclick="DRAFT=AVA.norm(V.me.avatar);CAT=0;picker(\'edit\')"><span class=cg>Change character</span></button></div>');
 if(ph==='welcome'||ph==='rules')return card(v,'📺 Watch the TV','❄️','The Price Is Ice','<p>Robert is explaining the rules on the TV.</p>');
 if(ph==='roundIntro')return card(v,'🔔 Get ready',v.cart?'🧊':v.size==='small'?'🧸':'📺',esc(v.roundName),'<p>'+(v.cart?'Pick 3 items that add up closest to <b>$500</b>.':'5 '+(v.size==='small'?'small':'BIG')+' items. Guess each price!')+'</p>');
 if(v.screen==='guess'){if(PADK!==v.idx+':'+v.round){PADK=v.idx+':'+v.round;PAD=''}
  const top='<div class="panel itr"><img src="'+v.item.image+'" alt=""><div class=itn><small>ITEM '+(v.idx+1)+' OF '+v.n+'</small><b>'+esc(v.item.name)+'</b>'+(v.item.movie?'<em class=mv>From: '+esc(v.item.movie)+'</em>':'')+'</div>'+bcd(v,'ph sm')+'</div>';
  if(v.myGuess!=null)return R('66px 84px minmax(0,1fr)',me(v,'🔒 Locked in!')+top+'<div class="panel card2"><div class=big>🔒</div><h1>Locked in!</h1><h2>$'+F(v.myGuess)+'</h2><p>Waiting for everyone else…</p></div>');
  return R('66px 84px 76px minmax(0,1fr) 128px',me(v,'💲 Guess the price!')+top+'<div class=pdisp id=pd>'+padDisp()+'</div><div class=pad>'+['1','2','3','4','5','6','7','8','9','C','0','<'].map(k=>'<button class="pk '+(k==='C'||k==='<'?'fn':'')+'" onclick="padKey(\''+k+'\')">'+(k==='<'?'⌫':k==='C'?'Clear':k)+'</button>').join('')+'</div>'+LOCK(!PAD,'lockGuess()'))}
 if(v.screen==='reveal'){const g=v.myGuess==null?'—':'$'+F(v.myGuess);
  if(v.step!=='price')return card(v,'📺 Watch the TV',v.step==='drum'?'🥁':'🤔',esc(v.item.name),'<p>Your guess</p><h2>'+g+'</h2>');
  return R('66px minmax(0,1fr)',me(v,v.exact?'🎯 EXACT!':'💰 +'+F(v.pts))+'<div class="panel card2 '+(v.exact?'exactc':'')+'"><p>'+esc(v.item.name)+'</p><p>Actual price</p><h1>'+$p(v.price)+'</h1><p>Your guess: <b>'+g+'</b></p><h2>+'+F(v.pts)+' points'+(v.exact?' 🎯':'')+'</h2>'+(v.exact?'<p>Exact price! +500 bonus!</p>':'')+'</div>')}
 if(v.screen==='cart'){if(!v.locked)SEL=(v.sel||[]).slice();
  const cards=v.cartItems.map((x,i)=>{const k=SEL.indexOf(i);return '<div class="cc '+(k>=0?'on':'')+'" onclick="tapCart('+i+')"><img src="'+x.image+'" alt=""><b>'+esc(x.name)+'</b>'+(k>=0?'<i>✔</i>':'')+'</div>'}).join('');
  if(v.locked)return R('66px 70px minmax(0,1fr)',me(v,'🔒 Cart locked!')+'<div class="panel crow"><span>🔒 Locked in!</span>'+bcd(v,'ph sm')+'</div><div class="cgridp locked">'+cards+'</div>');
  return R('66px 70px minmax(0,1fr) 128px',me(v,'🛒 Pick 3 items')+'<div class="panel crow"><span>Pick <b>3</b> · closest to <b>$500</b><br><small>'+SEL.length+' / 3 picked</small></span>'+bcd(v,'ph sm')+'</div><div class=cgridp>'+cards+'</div>'+LOCK(SEL.length!==3,'lockCart()'))}
 if(v.screen==='cartReveal'){if(v.step==='thaw')return card(v,'📺 Watch the TV','🧊','Thawing…','<p>Watch the prices crack out of the ice!</p>');
  const t=v.total==null?'—':$p(v.total);return R('66px minmax(0,1fr)',me(v,v.step==='win'?'💰 +'+F(v.pts||0):'🛒 Your cart')+'<div class="panel card2 '+(v.step==='win'&&v.exact?'exactc':'')+'"><div class=big>🛒</div><p>Your cart total</p><h1>'+t+'</h1><p>Target: $500</p>'+(v.step==='win'?'<h2>+'+F(v.pts||0)+' points</h2>':'')+'</div>')}
 if(v.screen==='board')return card(v,'📊 Leaderboard',v.place===1?'🥇':v.place===2?'🥈':v.place===3?'🥉':'📊',(v.place?'You are #'+v.place:'Leaderboard'),'<p>of '+v.of+' players</p><h2>'+F(v.me.score)+' points</h2>'+(v.last?'<p>The winner reveal is next!</p>':'<p>Next round coming up!</p>'));
 if(v.screen==='final')return card(v,'🏁 Game over',v.place===1?'🏆':v.place===2?'🥈':v.place===3?'🥉':'❄️',v.place===1?'You win!':'You finished #'+v.place,'<h2>'+F(v.me.score)+' points</h2><p>of '+v.of+' players</p><div class=mine3>'+v.top.map((t,i)=>'<div><div style="font-size:40px">'+AV(t.avatar)+'</div><p>'+['🥇','🥈','🥉'][i]+' '+esc(t.name)+'</p></div>').join('')+'</div>');
 card(v,'📺 Watch the TV','📺','Watch the TV')}
if(ses)conn(()=>send({t:'join',code:ses.code,pid:ses.pid}));else form();
// Fit every phone screen: fixed rows; on short screens the whole layout scales down (no scrolling, no clipping).
function fitPhone(rows){const root=document.getElementById('root');if(!root)return;const app=document.getElementById('app');
 const W=app.clientWidth,H=app.clientHeight;const n=(rows.match(/px|fr\)|auto/g)||[]).length;
 const fixed=(rows.match(/(\d+(?:\.\d+)?)px/g)||[]).reduce((s,x)=>s+parseFloat(x),0),flex=(rows.match(/minmax\(0,1fr\)/g)||[]).length;
 const need=fixed+flex*230+Math.max(0,n-1)*8+30;const s=Math.min(1,H/need);
 if(s<1){const w=Math.min(480,W/s);root.style.cssText+=';inset:auto;left:'+((W-w*s)/2)+'px;top:0;width:'+w+'px;height:'+(H/s)+'px;max-width:none;margin:0;transform:scale('+s+');transform-origin:0 0'}
 root.dataset.fit=s.toFixed(3)}
addEventListener('resize',()=>{if(V){LK='';render()}});
