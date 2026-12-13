// The Price Is Ice — TV (/host). Renders the server's host view; Robert lives in rob.js (#rob, outside #app).
let ws,st=JSON.parse(sessionStorage.piHost||'null'),QR='',JOIN='',V=null;
const go=(t,x={})=>ws&&ws.readyState===1&&ws.send(JSON.stringify({t,...x}));
const F=n=>Number(n).toLocaleString('en-US'),$$=n=>'$'+Number(n).toLocaleString('en-US',{minimumFractionDigits:n%1?2:0,maximumFractionDigits:2}),$p=n=>'$'+Number(n).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
function fit(){const s=document.getElementById('stage'),z=Math.min(innerWidth/1920,innerHeight/1080);s.style.transform='scale('+z+')';s.style.left=(innerWidth-1920*z)/2+'px';s.style.top=(innerHeight-1080*z)/2+'px'}
addEventListener('resize',fit);fit();
function conn(){ws=new WebSocket(wsUrl());ws.onopen=()=>{go(st?'host:resume':'host:create',st||{});go('host:rules',{n:(window.RULES||[]).length})};ws.onmessage=e=>on(JSON.parse(e.data));ws.onclose=()=>setTimeout(conn,1500)}
function on(m){if(m.t==='error'){if(m.msg==='nogame'){st=null;sessionStorage.removeItem('piHost');go('host:create',{});go('host:rules',{n:(window.RULES||[]).length})}return}
 if(m.t==='created'){st={code:m.code,hostKey:m.hostKey};sessionStorage.piHost=JSON.stringify(st);QR=m.qr;JOIN=m.joinUrl;return}
 if(m.t==='debug'){window.DBG=m;return}if(m.t==='view'){const o=V;V=m.v;SKEW=Date.now()-V.now;try{hostSounds(V,o)}catch(e){console.warn(e)}render(o)}}
const left=end=>Math.max(0,(end+SKEW-Date.now())/1000);
const LOGOH='<span class=logo-ice><span class=lt1>The Price</span><span class=lt2>Is <b>Ice</b><i class=ptag>$</i></span></span>';
const edBadge=()=>V&&V.edition==='movie'?'<span class=edbadge>🎬 Christmas Movie Edition</span>':'';
const fromL=it=>it&&it.movie?'<div class=from>From: <b>'+esc(it.movie)+'</b></div>':'';
const brandH=()=>'<div class="panel brand"><div class=brandlogo>'+LOGOH+'</div><small>with Robert Cane III</small>'+edBadge()+'</div>';
function rchips(){return '<div class="panel rounds">'+V.rounds.map((n,i)=>'<div class="rd '+(i<V.round?'done':i===V.round?'now':'')+'"><b>'+(i===2?'FINALE':'ROUND '+(i+1))+'</b><span>'+esc(n)+'</span></div>').join('')+'</div>'}
const hdr=right=>'<div class=hdr3>'+brandH()+rchips()+'<div class="panel info">'+right+'</div></div>';
// ---------- host dock (tap/move to show) ----------
function dock(){const d=document.getElementById('dock');if(!V||V.phase==='lobby'){d.innerHTML='';return}
 d.innerHTML='<button class="'+(V.paused?'on':'')+'" onclick="go(\'host:pause\')">'+(V.paused?'▶ Resume':'⏸ Pause')+'</button><button onclick="go(\'host:next\')">⏭ Next</button><button onclick="players()">👥 Players ('+(V.roster||[]).length+')</button>'}
let hideT;const showDock=()=>{const d=document.getElementById('dock');d.classList.add('show');clearTimeout(hideT);hideT=setTimeout(()=>d.classList.remove('show'),4000)};addEventListener('mousemove',showDock);addEventListener('touchstart',showDock,{passive:true});
addEventListener('keydown',e=>{if(!V||V.phase==='lobby')return;if(e.key===' '){e.preventDefault();go('host:pause')}else if(e.key==='n'||e.key==='ArrowRight')go('host:next')});
function players(){const r=V.roster||[];const n=prompt('Type a number to manage that player:\n'+r.map((p,i)=>(i+1)+'. '+p.name+(p.connected?'':' (offline)')).join('\n'));const p=r[+n-1];if(!p)return;
 const a=prompt(p.name+': type K to kick (they can rejoin) or B to ban this account (they can make a new one)');if(/^k/i.test(a||''))go('host:kick',{pid:p.id});else if(/^b/i.test(a||''))go('host:ban',{pid:p.id})}
function kick(id,n){if(confirm('Kick '+n+'? They can rejoin.'))go('host:kick',{pid:id})}
function ban(id,n){if(confirm('Ban '+n+"'s account? They can join again with a new name & character."))go('host:ban',{pid:id})}
const nx=lbl=>'<button class="cane nextb" onclick="go(\'host:next\')"><span class=cg>'+lbl+'</span></button>';
// ---------- lectern stage (from Weakest Elf, slight 3D) ----------
// opts: W,H (px), mode: 'status' (green light when locked) | 'screen' (text on the front screen) ; scr(id)->html ; pts(id)->html ; cls(id)->class
function lecterns(ps,o){const n=Math.max(1,ps.length),W=o.W,H=o.H;
 const dn=n>=9,sp=o.fill&&!dn?1.3:1.04;let lw=Math.min(o.max||150,(W-30)/((n-1)*sp+1.1));if(o.fill)lw=Math.min(lw,(H-o.top-18)/(o.mode==='screen'?1.34:1.14));lw=Math.round(lw);const gap=n===1?0:Math.min(lw*(o.fill&&!dn?1.45:1.9),(W-lw-20)/(n-1));
 const bt=Math.round(lw*.72),bh=Math.round(Math.max(o.mode==='screen'?44:30,lw*(o.mode==='screen'?.62:.42))),lh=bt+bh,amp=Math.max(0,Math.min(40,H-lh-o.top-6));
 const x0=W/2-gap*(n-1)/2;
 const html=ps.map((p,i)=>{const t=n===1?0:(i-(n-1)/2)/((n-1)/2);const y=o.top+Math.round(amp*(1-t*t));const x=x0+gap*i;const sc=(1-.1*(1-t*t)).toFixed(3),ry=(-t*10).toFixed(1);
  const scr=o.scr?o.scr(p):'',pt=o.pts?o.pts(p):'',cls=o.cls?o.cls(p):'';
  return '<div class="lec '+cls+' '+(p.connected===false?'off':'')+'" data-id="'+p.id+'" style="left:'+x.toFixed(1)+'px;top:'+y+'px;z-index:'+(2+Math.round((1-t*t)*-6+10))+';--sc:'+sc+';--ry:'+ry+'deg"><div class=lch>'+AV(p.avatar)+'</div>'+(pt?'<div class=lpts>'+pt+'</div>':'')+'<div class=lbox><i class=lsh></i><i class=lsl></i><i class=lsr></i><i class=ltp></i><div class=lfr>'+(o.mode==='status'?'<i class=lamp></i>':'<div class=lscr>'+scr+'</div>')+'<span class=lnm>'+esc(p.name)+'</span></div></div></div>'}).join('');
 return '<div class="lstage '+(o.mode||'')+(o.fill?' fill':'')+'" style="width:'+W+'px;height:'+H+'px;--lw:'+lw+'px;--lh:'+lh+'px;--bt:'+bt+'px;--bh:'+bh+'px"><div class=stagefloor></div>'+html+'</div>'}
const edPick=v=>{const mv=v.edition==='movie',H=v.movieHave||{},N=v.movieNeed||{};const short=mv&&(H.small<N.small||H.big<N.big||H.cart<N.cart);
 return '<div class=edpick><button class="ed '+(mv?'':'on')+'" onclick="go(\'host:edition\',{e:\'classic\'})">🎄 Classic</button><button class="ed '+(mv?'on':'')+'" onclick="go(\'host:edition\',{e:\'movie\'})">🎬 Christmas Movie Edition</button></div>'+(short?'<div class=edwarn>Movie items so far: '+H.small+' small · '+H.big+' big · '+H.cart+' cart. Missing ones are filled in from Classic.</div>':'')};
const LL=v=>(v.roster||[]).length<=10?270:0;
// ---------- render ----------
let LOBBY_SEEN=null;
function render(o){dock();const a=document.getElementById('app'),v=V;let h='';const ph=v.phase;document.body.dataset.phase=ph;
 if(ph==='lobby'){h='<div class=full><div class="hdr3 lobh"><div class="panel brand big">'+'<div class=brandlogo>'+LOGOH+'</div><small>with Robert Cane III</small>'+edBadge()+'</div><div class="panel info">🎅 Scan to join! <small>PLAYERS '+v.players.length+'/24</small></div><div class="panel info">CODE <span class=glowice style="font-size:60px">'+v.code+'</span></div></div>'+
  '<div class="body lob"><div class="panel qrp">'+(QR?'<img src="'+QR+'">':'')+'<div class="code glowice">'+v.code+'</div><div class=url>'+esc((JOIN||'').replace(/^https?:\/\//,''))+'</div></div>'+
  '<div class="panel lpl"><div class=ptitle>❄️ THE CONTESTANTS</div><div class=pgrid>'+(v.players.map(p=>'<div class="pc '+(p.connected?'':'off')+'" data-id="'+p.id+'"><span class=kb><button title="Kick" onclick="kick(\''+p.id+'\',\''+esc(p.name).replace(/'/g,'')+'\')">✖</button><button title="Ban" onclick="ban(\''+p.id+'\',\''+esc(p.name).replace(/'/g,'')+'\')">⛔</button></span><div class=a>'+AV(p.avatar||'🎁')+'</div><div class=n>'+esc(p.name)+'</div></div>').join('')||'<div class=empty>Waiting for contestants…</div>')+'</div>'+
  '<div class=lfoot><div class=lfl>'+edPick(v)+'<small class=hint2>Hover or tap a player: ✖ kick · ⛔ ban</small></div>'+(v.players.length?'<button class=ginger onclick="startParty()" aria-label="Begin">'+gingerSVG()+'<span class=gtxt>Begin</span></button>':'')+'</div></div><div class=robspace></div></div></div>';ROB.mode('lobby')}
 else if(ph==='welcome'){h='<div class=full>'+hdr('🎄 WELCOME')+'<div class="body wel"><div class=welt>'+LOGOH+'</div></div></div>';ROB.mode('center')}
 else if(ph==='rules'){const R=window.RULES||[];h='<div class=rw><div class=xtitle>How to play</div><div class=rwb2><div class="rcard '+(v.rule<R.length?'sp':'')+'"><ul>'+R.map((x,i)=>'<li class="'+(i===v.rule?'say':i<v.rule?'past':'')+'">'+x+'</li>').join('')+'</ul></div></div><div class=rfoot>'+nx("Let's play ▶")+'</div></div>';ROB.mode('corner')}
 else if(ph==='roundIntro'){const c=v.cart;h='<div class=full>'+hdr(c?'🧊 FINALE':'ROUND '+(v.round+1))+'<div class="body ri2 '+(c?'fz':'')+'"><div class=robspace></div><div class="panel tcard"><div class=rkick>'+(c?'THE GRAND FINALE':'ROUND '+(v.round+1))+'</div><h1>'+esc(v.roundName)+'</h1><p>'+(c?'Pick 3 items that add up closest to <b>$500</b>!':v.size==='small'?'5 small items · guess each price':'5 BIG items · guess each price')+'</p><div class=cutbar><i style="animation-duration:'+(left(v.stageEnds)).toFixed(2)+'s"></i></div>'+nx('Start ▶')+'</div></div></div>';ROB.mode('intro')}
 else if(ph==='guess'){const it=v.item,L=new Set(v.locked);h='<div class=full>'+hdr('ITEM <b class=glowice>'+(v.idx+1)+'</b>&nbsp;OF '+v.n)+'<div class="body gz"><div class=robspace></div><div class="panel itemc"><div class=iph><img src="'+it.image+'" alt=""></div><div class=itx><small>ITEM '+(v.idx+1)+' OF '+v.n+'</small><h2>'+esc(it.name)+'</h2>'+fromL(it)+'<p>'+esc(it.desc)+'</p><div class=tmw>'+bcd(v,'tv big',true)+'</div><div class=lkc>🔒 '+L.size+' / '+v.roster.length+' locked in</div></div></div>'+
  '<div class=bglec>'+lecterns(v.roster,{W:1460,H:250,top:14,max:110,mode:'status',cls:p=>L.has(p.id)?'lk':''})+'</div></div></div>';ROB.mode('guess')}
 else if(ph==='stack'||ph==='flip'){h='<div class=full>'+hdr(ph==='stack'?'📦 STACKING UP':'🔄 TO THE CONTESTANTS!')+'<div class="body sk"><div class="robspace"></div>'+(ph==='stack'?'<div class=stackw>'+v.items.map((x,i)=>'<div class=scard style="--i:'+i+'"><img src="'+x.image+'"><b>'+esc(x.name)+'</b></div>').join('')+'</div>':'<div class=flipw style="left:'+LL(v)+'px">'+lecterns(v.roster,{W:1888-LL(v),H:610,top:110,max:400,fill:1,mode:'screen',scr:()=>'?'})+'</div>')+'</div></div>';ROB.mode(ph==='stack'?'stack':'reveal')}
 else if(ph==='reveal'){const it=v.item,G=v.guesses,step=v.step;const rest=v.items.length-v.revIdx-1;
  h='<div class=full>'+hdr('ITEM <b class=glowice>'+(v.revIdx+1)+'</b>&nbsp;OF '+v.items.length)+'<div class="body rv"><div class=hostlec><div class=hstack>'+Array.from({length:rest},(_,i)=>'<i style="--i:'+i+'"></i>').join('')+'</div><span>'+rest+' left</span></div>'+
  '<div class="panel pricebox '+(step==='price'||step==='award'?'price':step==='drum'?'drum':'wait')+'"><small>ACTUAL RETAIL PRICE</small><div class=pbv>'+(step==='price'||step==='award'?'<span class="glowgold pop">'+$p(v.price)+'</span>':step==='drum'?'<span class=drm>🥁</span>':'<span class=qm>$ ? ? ?</span>')+'</div>'+(step==='price'||step==='award'?'<div class=src>'+esc(it.store)+'</div>':'')+'</div>'+
  '<div class="panel rvitem"><img src="'+it.image+'"><div class=rvt><b>'+esc(it.name)+'</b>'+fromL(it)+'</div></div>'+
  '<div class=rvl style="left:'+LL(v)+'px">'+lecterns(v.roster,{W:1888-LL(v),H:610,top:110,max:400,fill:1,mode:'screen',scr:p=>G[p.id]==null?'—':$$(G[p.id]),pts:p=>v.pts?'<b class="'+(v.exact[p.id]?'ex':'')+'">+'+F(v.pts[p.id]||0)+(v.exact[p.id]?' 🎯':'')+'</b>':'',cls:p=>(step==='show'?'popin':'')})+'</div></div></div>';ROB.mode('reveal')}
 else if(ph==='board'){const S=v.board,rest=S.slice(3,10),pod=[1,0,2];h='<div class=full>'+hdr(v.last?'🏁 FINAL STANDINGS':'📊 LEADERBOARD')+'<div class="body fin"><div class="panel flist" style="grid-template-rows:auto repeat('+Math.max(rest.length,1)+',minmax(0,96px))"><div class=ptitle style="font-size:44px;text-align:center">'+(v.last?'Final standings':'After '+esc(v.roundName))+'</div>'+(rest.map(s=>'<div class=fr><span class=pl>'+s.place+'</span><span class=a>'+AV(s.avatar)+'</span><span class=n>'+esc(s.name)+'</span><span class=s>'+F(s.score)+'</span></div>').join('')||'<div class=empty style="margin-top:60px;font-size:44px">Just the podium!</div>')+'</div>'+
  '<div class="panel pod">'+pod.map(i=>{const s=S[i];if(!s)return'<div></div>';return '<div class="pst p'+(i+1)+'"><div class=who><div class=av>'+AV(s.avatar)+'</div><div class=n>'+esc(s.name)+'</div><div class="s glowgold">'+F(s.score)+'</div></div><div class=blk>'+s.place+'</div></div>'}).join('')+'<div class=podnext>'+nx(v.last?'The winner ▶':'Next round ▶')+'</div></div></div></div>';ROB.mode('board')}
 else if(ph==='cart'){const L=new Set(v.locked);h='<div class=full>'+hdr('🧊 FROZEN CART')+'<div class="body cz"><div class=robspace></div><div class=cmain><div class=ctop><div class=iceblk><small>TARGET</small><b>$500</b></div><div class=ctxt>Pick <b>3</b> items on your phone.<br>Closest total to <b>$500</b> wins!</div>'+bcd(v,'tv big',true)+'</div><div class=cgrid>'+v.cartItems.map((x,i)=>'<div class="panel ccard"><img src="'+x.image+'"><div class=cct><b>'+esc(x.name)+'</b>'+fromL(x)+'<span class=frz>$ ? ? ?</span></div></div>').join('')+'</div>'+
  '<div class=bglec>'+lecterns(v.roster,{W:1500,H:170,top:8,max:80,mode:'status',cls:p=>L.has(p.id)?'lk':''})+'</div></div></div></div>';ROB.mode('guess')}
 else if(ph==='cartReveal'){const R=v.res,thawing=v.step==='thaw';
  if(thawing){h='<div class=full>'+hdr('🧊 THAWING THE PRICES')+'<div class="body cz"><div class=robspace></div><div class=cmain><div class=ctop><div class=iceblk><small>TARGET</small><b>$500</b></div><div class=ctxt>The prices are thawing…</div></div><div class="cgrid big">'+v.cartItems.map((x,i)=>'<div class="panel ccard '+(x.price!=null?'th':'')+(i===v.thaw-1?' now':'')+'"><img src="'+x.image+'"><div class=cct><b>'+esc(x.name)+'</b>'+fromL(x)+'<span class=frz>'+(x.price!=null?$p(x.price):'$ ? ? ?')+'</span></div></div>').join('')+'</div></div></div></div>';ROB.mode('guess')}
  else{const ord=v.roster.slice().sort((a,b)=>{const ra=R[a.id],rb=R[b.id];const da=ra&&ra.total!=null?Math.abs(ra.total-500):1e9,db=rb&&rb.total!=null?Math.abs(rb.total-500):1e9;return db-da});const best=new Set(v.best||[]);
   h='<div class=full>'+hdr('🛒 THE CARTS')+'<div class="body rv"><div class=hostlec></div><div class="panel pricebox price"><small>TARGET</small><div class=pbv><span class=glowice>$500</span></div></div><div class="cstrip">'+v.cartItems.map(x=>'<div class=cs><img src="'+x.image+'"><b>'+$p(x.price)+'</b></div>').join('')+'</div>'+
   '<div class=rvl style="left:'+LL(v)+'px">'+lecterns(ord,{W:1888-LL(v),H:610,top:110,max:400,fill:1,mode:'screen',scr:p=>{const r=R[p.id];return r&&r.total!=null?'<span class=cnt data-to="'+r.total+'">$0</span>':'—'},pts:p=>v.step==='win'?'<b class="'+(R[p.id]&&R[p.id].exact?'ex':'')+'">+'+F((R[p.id]||{}).pts||0)+'</b>':'',cls:p=>''})+'</div></div></div>';ROB.mode('reveal')}}
 else if(ph==='final'){const S=v.final,pod=[1,0,2];h='<div class=full>'+hdr('🏆 THE WINNER')+'<div class="body fin2"><div class=robspace></div><div class="panel pod grand"><div class="ptitle wt">🎉 '+esc(S[0]?S[0].name:'')+' WINS! 🎉</div>'+pod.map(i=>{const s=S[i];if(!s)return'<div></div>';return '<div class="pst p'+(i+1)+' rv'+(i+1)+'"><div class=who><div class=av>'+AV(s.avatar)+'</div><div class=n>'+esc(s.name)+'</div><div class="s glowgold">'+F(s.score)+'</div></div><div class=blk>'+s.place+'</div></div>'}).join('')+'<div class=drum2>🥁</div></div></div></div>';ROB.mode('final')}
 const key=ph+':'+(v.idx??'')+':'+(v.revIdx??'')+':'+(v.step??'')+':'+(v.rule??'')+':'+(v.thaw??'');
 if(ph==='guess'||ph==='cart'||ph==='lobby'){a.innerHTML=h}else if(key!==render.k||JSON.stringify(v.roster)!==render.r){a.innerHTML=h}
 render.k=key;render.r=JSON.stringify(v.roster);
 a.insertAdjacentHTML('beforeend',v.paused?'<div class=pausebig>⏸ PAUSED</div>':'');
 lobbyDrops(v);countUps();robLines(o);if(ph==='final')finalShow(o)}
// ---- points awarded one at a time, lowest to highest; best guess gets the big finish ----
let AW=null;
function awardTick(){const v=V;const act=v&&((v.phase==='reveal'&&v.step==='award')||(v.phase==='cartReveal'&&v.step==='win'))&&v.awardOrder;if(!act){AW=null;return}
 const key=v.phase+':'+(v.revIdx??'c');if(!AW||AW.key!==key)AW={key,t0:performance.now(),sounded:-1,best:false,int:Math.max(40,v.awardMs||600)};
 const ord=v.awardOrder,cart=v.phase==='cartReveal';const pts=cart?Object.fromEntries(Object.entries(v.res||{}).map(([k,r])=>[k,r.pts])):(v.pts||{});
 const el=performance.now()-AW.t0-350,n=el<0?0:Math.min(ord.length,Math.floor(el/AW.int)+1);
 for(let i=0;i<n;i++){const e=document.querySelector('.lec[data-id="'+ord[i]+'"] .lpts');if(e)e.classList.add('on');if(i>AW.sounded){AW.sounded=i;try{SFX.play('rise',i)}catch(x){}}}
 const mx=Math.max(0,...ord.map(id=>pts[id]||0));
 if(n>=ord.length&&el>=ord.length*AW.int+150&&mx>0){const ids=ord.filter(id=>(pts[id]||0)===mx);
  if(!AW.best){AW.best=true;try{SFX.play('fanfare');if(!cart&&v.exact&&ids.some(id=>v.exact[id]))SFX.play('exact',0)}catch(x){}
   const ex=!cart&&v.exact&&ids.some(id=>v.exact[id]);ROB.say(ex?'Spot on! An exact bid!':cart?'Closest to $500!':'Best guess of the round so far!',3200);ROB.gesture()}
  ids.forEach(id=>{const e=document.querySelector('.lec[data-id="'+id+'"]');if(e)e.classList.add('best')});
  const rl=document.querySelector('.rvl');if(rl&&!rl.querySelector('.bestbanner')){const nm=ids.map(id=>{const p=(v.roster||[]).find(x=>x.id===id);return p?esc(p.name):''}).join(' & ');const ex=!cart&&v.exact&&ids.some(id=>v.exact[id]);
   rl.insertAdjacentHTML('afterbegin','<div class=bestbanner>'+(ex?'🎯 EXACT BID! ':'🏆 ')+nm+(cart?' is closest to $500!':ex?'':' — best guess!')+'</div>')}}}
setInterval(awardTick,40);
// ---- cart totals count up on the lectern screens ----
function countUps(){document.querySelectorAll('.cnt:not(.go)').forEach(e=>{e.classList.add('go');const to=+e.dataset.to,t0=performance.now(),D=2600+Math.random()*900;const f=()=>{const k=Math.min(1,(performance.now()-t0)/D);e.textContent=$p(to*(1-Math.pow(1-k,3)));if(k<1)requestAnimationFrame(f);else{e.classList.add('done');SFX.play('pop',4)}};requestAnimationFrame(f)})}
// ---- Robert's lines ----
function robLines(o){const v=V,p=o||{};if(!window.ROB)return;const ch=v.phase!==p.phase;const S=(t,ms)=>ROB.say(t,ms);
 if(v.phase==='lobby'&&ch)S('Come on down! Scan the code to join!',0);
 if(v.phase==='welcome'&&ch){ROB.plate(6000);S('Welcome to <b>The Price Is Ice!</b> I’m Robert Cane the 3rd, your host!',7000)}
 if(v.phase==='rules'&&(ch||v.rule!==p.rule)){if(ch)S("Here's how it works!",3000);ROB.gesture()}
 if(v.phase==='roundIntro'&&ch){S(v.cart?"It's the grand finale… <b>The Frozen Cart!</b> Pick three items and get as close to $500 as you can!":v.size==='small'?'Alrighty folks, for round one you will estimate the price of <b>small items</b>. I will show 5 items one at a time, and we move on when everyone has answered.':'Alrighty folks, for round two you will estimate the price of <b>BIG items</b>. I will show 5 items one at a time, and we move on when everyone has answered.',v.cart?7000:8500);ROB.gesture()}
 if(v.phase==='guess'&&(ch||v.idx!==p.idx))S(v.idx===0?'Guess the price!':['Next item!','What does this one cost?','Lock it in!','Last one!'][Math.min(3,v.idx-1)],2600);
 if(v.phase==='stack'&&ch)S('Now let’s see how you did!',3500);
 if(v.phase==='flip'&&ch)S('Over to our contestants!',2500);
 if(v.phase==='reveal'&&(v.step!==p.step||v.revIdx!==p.revIdx)){if(v.step==='show')S('Here are your guesses…',2200);else if(v.step==='drum'){S('And the actual retail price is…',2800);ROB.gesture()}else if(v.step==='price'){S('There it is!',2400);ROB.gesture()}else if(v.step==='award')S('Let’s see who did best…',2400)}
 if(v.phase==='board'&&ch)S(v.last?'What a game! Here are the final standings.':'Let’s check the leaderboard!',3500);
 if(v.phase==='cart'&&ch)S('Pick three! Closest to $500 wins!',3500);
 if(v.phase==='cartReveal'&&v.step!==p.step){if(v.step==='thaw')S('Let’s thaw those prices!',3000);else if(v.step==='count')S('Now… your cart totals!',3000);else if(v.step==='win'){S('Let’s hand out the points!',2600);ROB.gesture()}}
 if(v.phase==='final'&&ch){ROB.mode('final')}}
// ---- grand winner reveal: 3rd, 2nd, drumroll, winner + confetti + snow burst ----
let FIN=null;function finalShow(o){if(o&&o.phase==='final'&&FIN)return;if(FIN)return;FIN=1;const P=document.querySelector('.pod.grand');if(!P)return;
 const T=(f,ms)=>setTimeout(f,ms);ROB.celebrate(false);ROB.say('And now… the moment of truth!',3000);
 T(()=>{P.classList.add('s3');SFX.play('place',2)},1200);T(()=>{P.classList.add('s2');SFX.play('place',1)},2800);
 T(()=>{P.classList.add('drum');SFX.play('drum',3.2);MUSIC.hushFor(3.4);ROB.say('And the winner of The Price Is Ice is…',3200)},4200);
 T(()=>{SFX.stop('drum');P.classList.remove('drum');P.classList.add('s1');SFX.play('winner');MUSIC.cue('celebrate');confetti();ROB.celebrate(true);ROB.say('Our champion! Congratulations!',0)},7600)}
function confetti(){const c=document.createElement('div');c.id='confetti';let h='';const cols=['#ff3b3b','#ffd23b','#3bd16f','#4aa8ff','#ffffff','#9fe6ff','#ff9a2b'];
 for(let i=0;i<160;i++){const r=k=>{const x=Math.sin(i*91.7+k*47.3)*43758.5;return x-Math.floor(x)};const snow=i%3===0;
  h+='<i class="'+(snow?'sn':'')+'" style="left:'+(r(1)*100).toFixed(1)+'%;background:'+(snow?'#fff':cols[i%cols.length])+';animation-duration:'+(3+r(2)*4).toFixed(1)+'s;animation-delay:'+(r(3)*2.5).toFixed(2)+'s;--dx:'+((r(4)-.5)*300).toFixed(0)+'px;--rot:'+(r(5)*1080).toFixed(0)+'deg"></i>'}
 c.innerHTML=h;document.getElementById('stage').appendChild(c)}
// ---- join drop (lobby only) ----
let SEEN=null;const DROPS={},DROP_MS=1650;
function lobbyDrops(v){if(v.phase!=='lobby'){SEEN=null;return}
 if(SEEN===null){SEEN=new Set(v.players.map(p=>p.id));return}
 const now=performance.now();for(const p of v.players)if(!SEEN.has(p.id)){SEEN.add(p.id);DROPS[p.id]={t0:now}}
 const stage=document.getElementById('stage'),sr=stage.getBoundingClientRect(),z=sr.width/1920||1;
 for(const id of Object.keys(DROPS)){const d=DROPS[id],el=document.querySelector('.pc[data-id="'+id+'"]');
  if(now-d.t0>DROP_MS+80){if(d.ghost)d.ghost.remove();delete DROPS[id];if(el)el.classList.remove('dropping');continue}
  if(!el)continue;el.classList.add('dropping');
  if(!d.ghost||!d.ghost.isConnected){const r=el.getBoundingClientRect(),x=(r.left-sr.left)/z,y=(r.top-sr.top)/z,w=r.width/z,h=r.height/z;const g=el.cloneNode(true);g.classList.remove('dropping');g.classList.add('pcg');g.removeAttribute('data-id');
   g.style.cssText='left:'+x+'px;top:'+y+'px;width:'+w+'px;height:'+h+'px;--fy:'+(-(y+h+160))+'px;animation-delay:-'+Math.max(0,(now-d.t0)/1000).toFixed(3)+'s';stage.appendChild(g);d.ghost=g;
   setTimeout(()=>{g.remove();document.querySelectorAll('.pc.dropping[data-id="'+id+'"]').forEach(e=>e.classList.remove('dropping'));delete DROPS[id]},Math.max(60,DROP_MS-(now-d.t0)))}}}
setInterval(()=>{if(V&&V.phase==='final')return},1000);
conn();
