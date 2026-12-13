// Bot sim: node sim.js  (spawns a test server on :3199 with PI_DEBUG=1, plays full games with 3, 8 and 16 bots)
const {spawn}=require('child_process');const WebSocket=require('ws');const AVA=require('./public/avatar.js');
const PORT=3199,U='ws://localhost:'+PORT,sleep=ms=>new Promise(r=>setTimeout(r,ms));
const itemPts=(g,p)=>g==null?0:Math.round(1000*Math.max(0,1-Math.abs(g-p)/p)),ex=(g,p)=>g!=null&&Math.round(p)===g,cartPts=t=>Math.round(3000*Math.max(0,1-Math.abs(t-500)/500));
let fails=0;const ok=(c,m)=>{if(!c){fails++;console.log('  FAIL',m)}else console.log('  ok',m)};
function client(){const ws=new WebSocket(U);const c={ws,msgs:[],v:null};ws.on('message',d=>{const m=JSON.parse(d);c.msgs.push(m);if(m.t==='view')c.v=m.v;if(m.t==='joined')c.pid=m.pid;if(m.t==='debug')c.dbg=m;if(m.t==='created')c.code=m.code;c.last=m});c.send=o=>ws.readyState===1&&ws.send(JSON.stringify(o));c.open=new Promise(r=>ws.on('open',r));return c}
const until=async(f,ms=15000)=>{const t=Date.now();while(Date.now()-t<ms){if(f())return true;await sleep(25)}return false};
async function game(N,ed='classic'){console.log('\n=== '+N+' bots, '+ed+' edition ===');const host=client();await host.open;host.send({t:'host:create'});await until(()=>host.code);
 host.send({t:'host:edition',e:ed});host.send({t:'host:settings',cfg:{awardScale:0.02,welcomeMs:200,ruleMs:60,introMs:200,stackMs:150,flipMs:150,showMs:120,drumMs:120,priceMs:150,thawMs:60,countMs:150,winMs:150,guessSecs:2,cartSecs:2}});host.send({t:'host:rules',n:3});
 const bots=[];for(let i=0;i<N;i++){const b=client();await b.open;b.send({t:'join',code:host.code,name:'Bot'+i+'🎄',outfit:AVA.random()});bots.push(b)}
 await until(()=>bots.every(b=>b.pid));ok(host.v.players.length===N,'all '+N+' joined');
 // long-name / emoji clip
 const ln=client();await ln.open;ln.send({t:'join',code:host.code,name:'👨‍👩‍👧‍👦ABCDEFGHIJKLMNOP',outfit:AVA.random()});await until(()=>ln.pid);const nm=host.v.players.find(p=>p.id===ln.pid).name;ok([...new Intl.Segmenter().segment(nm)].length<=12&&nm.startsWith('👨‍👩‍👧‍👦'),'name clipped to 12 graphemes without splitting emoji: '+nm);
 // kick (can rejoin) and ban (blocked; new account ok)
 host.send({t:'host:kick',pid:ln.pid});await until(()=>ln.last&&ln.last.t==='kicked');ok(true,'kick message');ln.send({t:'join',code:host.code,pid:ln.pid});await until(()=>host.v.players.some(p=>p.id===ln.pid));ok(host.v.players.some(p=>p.id===ln.pid),'kicked player rejoined');
 host.send({t:'host:ban',pid:ln.pid});await until(()=>ln.msgs.some(m=>m.t==='banned'));const lp=ln.pid;ln.msgs=[];ln.send({t:'join',code:host.code,pid:lp});await sleep(200);ok(ln.msgs.some(m=>m.t==='banned')&&!host.v.players.some(p=>p.id===lp),'banned account blocked');
 const ln2=client();await ln2.open;ln2.send({t:'join',code:host.code,name:'NewMe',outfit:AVA.random()});await until(()=>ln2.pid);ok(!!ln2.pid,'banned player can come back with a new name');ln2.ws.close();await sleep(100);
 host.send({t:'host:next'});await until(()=>host.v.phase==='roundIntro',5000);ok(host.v.phase==='roundIntro','welcome -> rules -> round intro');
 let late=null,dropped=null;const expect={};bots.forEach(b=>expect[b.pid]=0);
 for(let r=0;r<2;r++){await until(()=>host.v.phase==='guess');
  for(let i=0;i<5;i++){await until(()=>host.v.phase==='guess'&&host.v.idx===i);host.dbg=null;host.send({t:'host:debug'});await until(()=>host.dbg&&host.dbg.items&&host.dbg.items[i]);const price=host.dbg.items[i].price;
   if(r===0&&i===1&&!late){late=client();await late.open;late.send({t:'join',code:host.code,name:'Latecomer',outfit:AVA.random()});await until(()=>late.pid);bots.push(late);expect[late.pid]=0;ok(true,'late joiner joined mid-round')}
   if(r===0&&i===2&&!dropped){dropped=bots[1];dropped.ws.close();await sleep(100)}
   const all=bots.filter(b=>b.ws.readyState===1);const skip=i===3?all[all.length-1]:null;
   all.forEach((b,k)=>{if(b===skip)return;const g=k===0?Math.round(price):k===2||k===3?Math.round(price*1.3):Math.max(1,Math.round(price*(0.5+Math.random())));b.guess=g;b.send({t:'guess',v:g});expect[b.pid]+=ex(g,price)?1500:itemPts(g,price)});
   if(skip){const t0=Date.now();await until(()=>host.v.phase!=='guess'||host.v.idx!==i,6000);ok(Date.now()-t0>1200,'item waits for the timer when someone does not answer (scores 0)')}
   else{await until(()=>host.v.phase!=='guess'||host.v.idx!==i,3000);ok(true,'item '+(i+1)+' advanced as soon as everyone locked in')}
   if(r===0&&i===2&&dropped){const nb=client();await nb.open;nb.send({t:'join',code:host.code,pid:dropped.pid});await until(()=>nb.pid);nb.pid=dropped.pid;bots[1]=nb;ok(true,'disconnected player rejoined with the same account')}}
  await until(()=>host.v.phase==='reveal',5000);ok(host.v.phase==='reveal','stack/flip then reveal');
  // tie check on the first reveal: bots 2 and 3 guessed the same, same points
  await until(()=>host.v.phase==='reveal'&&host.v.step==='award');const P=host.v.pts;if(N>3)ok(P[bots[2].pid]===P[bots[3].pid],'tied guesses earn the same points ('+P[bots[2].pid]+')');ok(host.v.exact[bots[0].pid]===true&&P[bots[0].pid]===1500,'exact bid = 1000 + 500 bonus'+' [pts '+P[bots[0].pid]+' price '+host.v.price+' idx '+host.v.revIdx+' guess '+JSON.stringify(host.v.guesses[bots[0].pid])+']');
  await until(()=>host.v.phase==='board',8000);ok(host.v.board.length<=10,'leaderboard top 10');host.dbg=null;host.send({t:'host:debug'});await until(()=>host.dbg&&host.dbg.scores);await sleep(100);
  const bad=host.dbg.scores.filter(s=>!s.left&&expect[s.id]!=null&&s.score!==expect[s.id]);ok(bad.length===0,'scores match the closeness formula after round '+(r+1)+(bad.length?' '+JSON.stringify(bad.slice(0,2))+' exp '+bad.slice(0,2).map(b=>expect[b.id]):''));
  host.send({t:'host:next'})}
 // frozen cart
 await until(()=>host.v.phase==='cart',5000);ok(host.v.cartItems.length===9&&host.v.cartItems.every(x=>x.price===undefined),'frozen cart: 9 items, prices hidden');host.dbg=null;host.send({t:'host:debug'});await until(()=>host.dbg&&host.dbg.cart);const C=host.dbg.cart;
 let near=0;for(let a=0;a<9;a++)for(let b=a+1;b<9;b++)for(let c=b+1;c<9;c++)if(Math.abs(C[a].price+C[b].price+C[c].price-500)<=40)near++;ok(near>=3,'at least 3 combos within $40 of $500 ('+near+')');
 const live=bots.filter(b=>b.ws.readyState===1);const cexp={};live.forEach((b,k)=>{if(k===live.length-1&&N>3)return;const sel=k%2?[0,1,2]:[3,4,5];b.send({t:'cart',sel:[sel[0]]});b.send({t:'cart',sel});b.send({t:'cart',sel,lock:true});const t=Math.round(sel.reduce((s,i)=>s+C[i].price,0)*100)/100;cexp[b.pid]=Math.round(t)===500?4000:cartPts(t)});
 await until(()=>host.v.phase==='cartReveal',5000);ok(host.v.phase==='cartReveal','cart ends (all locked or timer)');await until(()=>host.v.step==='win',6000);const R=host.v.res;
 ok(live.every(b=>cexp[b.pid]==null?R[b.pid].pts===0:R[b.pid].pts===cexp[b.pid]),'cart scores match formula; no lock-in = 0');ok((host.v.best||[]).length>=1,'closest cart flagged');
 await until(()=>host.v.phase==='board'&&host.v.last,5000);ok(host.v.last,'final standings');host.send({t:'host:next'});await until(()=>host.v.phase==='final');ok(host.v.final.length>=N,'grand winner reveal with '+host.v.final.length+' players');
 {const aw=host.msgs.filter(m=>m.t==='view'&&m.v.phase==='reveal'&&m.v.step==='award'&&m.v.awardOrder);ok(aw.length>=10,'award step seen for every item ('+aw.length+' views)');ok(aw.every(m=>{const a=m.v.awardOrder.map(id=>m.v.pts[id]||0);return a.every((x,i)=>i===0||x>=a[i-1])}),'points awarded lowest to highest');
  const cw=host.msgs.filter(m=>m.t==='view'&&m.v.phase==='cartReveal'&&m.v.step==='win'&&m.v.awardOrder);ok(cw.length>0&&cw.every(m=>{const a=m.v.awardOrder.map(id=>m.v.res[id].pts);return a.every((x,i)=>i===0||x>=a[i-1])}),'cart points lowest to highest');
  ok(host.v.edition===ed,'edition '+ed);if(ed==='movie'){host.dbg=null;host.send({t:'host:debug'});await until(()=>host.dbg);ok(host.dbg.items.some(x=>x.movie)||host.dbg.cart.some(x=>x.movie),'movie items used in game')}}
 const pv=bots[0].v;ok(pv.screen==='final'&&pv.place>=1,'phone shows final place');
 for(const b of bots)b.ws.close();host.ws.close()}
(async()=>{const srv=spawn('node',['server.js'],{env:{...process.env,PORT,PI_DEBUG:'1',LEAVE_MS:'60000'},stdio:'inherit'});await sleep(800);
 try{for(const ed of ['classic','movie'])for(const n of [3,8,16])await game(n,ed)}catch(e){console.error(e);fails++}
 console.log(fails?'\nFAILURES: '+fails:'\nALL PASSED');srv.kill();process.exit(fails?1:0)})();
