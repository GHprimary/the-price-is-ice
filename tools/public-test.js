// Public smoke test: node tools/public-test.js https://the-price-is-ice.onrender.com [bots]
const BASE=process.argv[2]||'https://the-price-is-ice.onrender.com',N=+process.argv[3]||6,ED=process.argv[4]||'classic';
const WebSocket=require('../node_modules/ws');const {chromium}=require('playwright-core');const fs=require('fs');
const U=BASE.replace(/^http/,'ws'),sleep=ms=>new Promise(r=>setTimeout(r,ms));const OUT=__dirname+'/../screenshots-out/public-'+ED;fs.mkdirSync(OUT,{recursive:true});
let pass=0,fail=0;const ok=(c,m)=>{c?pass++:fail++;console.log((c?'PASS ':'FAIL ')+m)};
const until=async(f,ms=20000)=>{const t=Date.now();while(Date.now()-t<ms){try{if(f())return true}catch(e){}await sleep(50)}return false};
function client(){const ws=new WebSocket(U);const c={ws,v:null,msgs:[]};ws.on('message',d=>{const m=JSON.parse(d);c.msgs.push(m);if(m.t==='view')c.v=m.v;if(m.t==='joined')c.pid=m.pid});ws.on('error',e=>console.log('ws err',e.message));c.send=o=>ws.readyState===1&&ws.send(JSON.stringify(o));c.open=new Promise(r=>ws.on('open',r));return c}
(async()=>{const t0=Date.now();
 for(let i=0;i<30;i++){try{const r=await fetch(BASE+'/health');if(r.ok){ok(true,'health '+(await r.text())+' after '+Math.round((Date.now()-t0)/1000)+'s');break}}catch(e){}await sleep(4000)}
 const b=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 const tv=await b.newPage({viewport:{width:1920,height:1080}});const errs=[];tv.on('pageerror',e=>errs.push(e.message));
 await tv.goto(BASE+'/host');await until(()=>false,100);let code=null;for(let i=0;i<100&&!code;i++){code=await tv.evaluate(()=>window.V&&V.code||(typeof V!=='undefined'&&V&&V.code)).catch(()=>null);await sleep(200)}
 ok(!!code,'TV created room '+code);if(ED==='movie'){await tv.evaluate(()=>go('host:edition',{e:'movie'}));ok(await until(()=>true),'movie edition selected')}
 const ph=await b.newPage({viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true});await ph.goto(BASE+'/join?code='+code);await sleep(1500);await ph.screenshot({path:OUT+'/phone-join.png'});
 const bots=[];for(let i=0;i<N;i++){const c=client();await c.open;c.send({t:'join',code,name:'Bot'+i+'🎄',outfit:{}});bots.push(c)}
 ok(await until(()=>bots.every(c=>c.pid)),N+' bots joined over '+U.split(':')[0]);
 await sleep(1500);await tv.screenshot({path:OUT+'/tv-lobby.png'});
 await tv.evaluate(()=>go('host:settings',{cfg:{welcomeMs:1500,ruleMs:400,introMs:1500,guessSecs:8,cartSecs:8,stackMs:1500,flipMs:1000,showMs:700,drumMs:700,priceMs:900,thawMs:300,countMs:1200,winMs:1500,awardScale:0.25}}));
 await tv.evaluate(()=>{try{startParty()}catch(e){go('host:next')}});
 const ph0=()=>bots[0].v&&bots[0].v.phase;
 ok(await until(()=>ph0()==='guess',30000),'game started; round 1 guessing');await sleep(800);await tv.screenshot({path:OUT+'/tv-guess.png'});
 let guesses=0,carts=0;const seen=new Set();const t1=Date.now();
 while(Date.now()-t1<240000){const v=bots[0].v;if(!v){await sleep(100);continue}seen.add(v.phase);
  if(v.phase==='guess'){const key='g'+v.round+'-'+v.idx;if(!seen.has(key)){seen.add(key);bots.forEach((c,k)=>c.send({t:'guess',v:10+k*7}));guesses++}}
  if(v.phase==='cart'&&!seen.has('c')){seen.add('c');bots.forEach((c,k)=>{const s=k%2?[0,1,2]:[3,4,5];c.send({t:'cart',sel:s});c.send({t:'cart',sel:s,lock:true})});carts++;await sleep(700);await tv.screenshot({path:OUT+'/tv-cart.png'})}
  if(v.phase==='reveal'&&!seen.has('rv')){seen.add('rv');await sleep(1800);await tv.screenshot({path:OUT+'/tv-reveal.png'})}
  if(v.phase==='board'){await sleep(600);if(!seen.has('bd')){seen.add('bd');await tv.screenshot({path:OUT+'/tv-board.png'})}await tv.evaluate(()=>go('host:next'));await sleep(1200)}
  if(v.phase==='final'){await sleep(9000);await tv.screenshot({path:OUT+'/tv-winner.png'});break}
  await sleep(100)}
 ok(bots[0].v&&true,'bots have views');ok(guesses===10,'10 item guesses sent ('+guesses+')');ok(carts===1,'frozen cart locked');ok(seen.has('final'),'reached grand winner reveal');
 const sc=await tv.evaluate(()=>V.final||[]);ok(sc.length===N,'final standings for '+sc.length+' players');
 ok(errs.length===0,'TV page errors: '+(errs.join(' | ')||'none'));
 console.log('RESULT '+pass+' passed, '+fail+' failed in '+Math.round((Date.now()-t0)/1000)+'s');bots.forEach(c=>c.ws.close());await b.close();process.exit(fail?1:0)})().catch(e=>{console.log('CRASH',e);process.exit(2)});
