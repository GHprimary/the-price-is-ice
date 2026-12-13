// Screenshots: node tools/shots.js [N]  -> screenshots-out/ (TV 1920x1080 + phones at 4 iPhone sizes)
const {spawn}=require('child_process');const WebSocket=require('ws');const AVA=require('../public/avatar.js');const {chromium}=require('playwright-core');
const PORT=3198,B='http://localhost:'+PORT,OUT=__dirname+'/../screenshots-out/',sleep=ms=>new Promise(r=>setTimeout(r,ms));require('fs').mkdirSync(OUT,{recursive:true});
const N=+(process.argv[2]||16),SIZES=[[375,667],[390,844],[393,852],[440,956]];
(async()=>{const srv=spawn('node',['server.js'],{cwd:__dirname+'/..',env:{...process.env,PORT,PI_DEBUG:'1'},stdio:'ignore'});await sleep(900);
 const br=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 const tv=await br.newPage({viewport:{width:1920,height:1080}});const errs=[];tv.on('pageerror',e=>errs.push('TV '+e.message));
 await tv.goto(B+'/host');await sleep(2500);const code=await tv.evaluate(()=>V.code);
 await tv.evaluate(()=>go('host:settings',{cfg:{welcomeMs:999999,ruleMs:999999,introMs:999999,stackMs:999999,flipMs:999999,showMs:999999,drumMs:999999,priceMs:999999,thawMs:999999,countMs:999999,winMs:999999,guessSecs:999,cartSecs:999}}));
 const phones=[];for(const [w,h] of SIZES){const ctx=await br.newContext({viewport:{width:w,height:h},deviceScaleFactor:2,isMobile:true,hasTouch:true});const p=await ctx.newPage();p.on('pageerror',e=>errs.push(w+' '+e.message));phones.push({p,w,h})}
 const shotP=async tag=>{for(const ph of phones){await ph.p.screenshot({path:OUT+'phone-'+ph.w+'x'+ph.h+'-'+tag+'.png'});
   const clip=await ph.p.evaluate(()=>{const r=document.getElementById('root');if(!r)return 'noroot';const bad=[];const R=document.documentElement.getBoundingClientRect();document.querySelectorAll('#root *').forEach(e=>{const b=e.getBoundingClientRect();if(b.width&&(b.bottom>innerHeight+1||b.right>innerWidth+1||b.left<-1))bad.push(e.className||e.tagName)});return bad.slice(0,4).join(',')});if(clip)console.log('  overflow',ph.w+'x'+ph.h,tag,clip)}};
 // phone join flow
 await phones[0].p.goto(B+'/join?code='+code);await sleep(1200);await shotP0('join');
 async function shotP0(tag){await phones[0].p.screenshot({path:OUT+'phone-375x667-'+tag+'.png'})}
 for(const [i,ph] of phones.entries()){if(i>0){await ph.p.goto(B+'/join?code='+code);await sleep(600)}await ph.p.fill('#n','Phone'+ph.w+(i===1?'🦌':''));await ph.p.click('button.cane');await sleep(500);if(i===0)await shotP0('customize');await ph.p.click('.pbtn button.cane:last-child');await sleep(300)}
 const bots=[];for(let i=0;i<N-4;i++){const ws=new WebSocket(B.replace('http','ws'));await new Promise(r=>ws.on('open',r));ws.send(JSON.stringify({t:'join',code,name:['Grandma','Uncle Bob','Kenzie','Dallas','Jen','Sobergranny','Max','Puff N Stuff','Ty','Liv','Sam','Ava','Noah','Mia','Eli','Zoe'][i%16],outfit:AVA.random()}));ws.on('message',()=>{});bots.push(ws)}
 await sleep(2500);await tv.mouse.click(300,1000);await tv.screenshot({path:OUT+'tv-lobby.png'});await shotP('lobby');
 const next=async(ms=1600)=>{await tv.evaluate(()=>go('host:next'));await sleep(ms)};
 const toPhase=async p=>{for(let i=0;i<80&&(await tv.evaluate(()=>V.phase))!==p;i++)await next(150)};
 await tv.evaluate(()=>startParty());await sleep(3000);await tv.screenshot({path:OUT+'tv-curtain.png'});await sleep(5000);await tv.screenshot({path:OUT+'tv-welcome.png'});
 await next(1500);await tv.evaluate(()=>{});await tv.screenshot({path:OUT+'tv-rules-a.png'});
 // light up rule 3
 await next(2500);await tv.screenshot({path:OUT+'tv-round1-intro.png'});await shotP('roundintro');
 await next(1500);await tv.screenshot({path:OUT+'tv-guess-empty.png'});await shotP('guess-empty');
 for(const ph of phones){await ph.p.click('.pk >> text=4');await ph.p.click('.pk >> text=9');}await sleep(300);await shotP('guess-typed');
 bots.slice(0,5).forEach(ws=>ws.send(JSON.stringify({t:'guess',v:25})));await sleep(800);await tv.screenshot({path:OUT+'tv-guess-locking.png'});
 await phones[0].p.click('#lkb');await sleep(600);await shotP('guess-locked');
 for(let i=0;i<5;i++){bots.forEach(ws=>ws.send(JSON.stringify({t:'guess',v:Math.round(5+Math.random()*60)})));for(const ph of phones){try{await ph.p.click('.pk >> text=2',{timeout:500});await ph.p.click('#lkb',{timeout:500})}catch(e){}}await sleep(900)}
 await sleep(500);await tv.screenshot({path:OUT+'tv-stack.png'});await sleep(2000);await tv.screenshot({path:OUT+'tv-stack-b.png'});
 await next(2300);await tv.screenshot({path:OUT+'tv-flip.png'});
 await next(1800);await tv.screenshot({path:OUT+'tv-reveal-guesses.png'});await shotP('reveal-wait');
 await next(1500);await tv.screenshot({path:OUT+'tv-reveal-drum.png'});
 await next(1600);await tv.screenshot({path:OUT+'tv-reveal-price.png'});await shotP('reveal-price');
 await toPhase('board');await sleep(1500);await tv.screenshot({path:OUT+'tv-leaderboard.png'});await shotP('board');
 await next(2000);await tv.screenshot({path:OUT+'tv-round2-intro.png'});await next(800);
 for(let i=0;i<5;i++){bots.forEach(ws=>ws.send(JSON.stringify({t:'guess',v:Math.round(150+Math.random()*900)})));for(const ph of phones){try{await ph.p.click('.pk >> text=5',{timeout:500});await ph.p.click('.pk >> text=0',{timeout:500});await ph.p.click('#lkb',{timeout:500})}catch(e){}}await sleep(900)}
 await toPhase('board');await sleep(500);
 const ph0=await tv.evaluate(()=>V.phase);if(ph0!=='roundIntro')for(let i=0;i<6&&(await tv.evaluate(()=>V.phase))!=='roundIntro';i++)await next(200);
 await sleep(1800);await tv.screenshot({path:OUT+'tv-cart-intro.png'});await shotP('cart-intro');
 await next(1500);await tv.screenshot({path:OUT+'tv-cart.png'});
 for(const ph of phones){await ph.p.click('.cc >> nth=0');await ph.p.click('.cc >> nth=2');}await sleep(300);await shotP('cart-2picked');
 for(const ph of phones){await ph.p.click('.cc >> nth=4');}await sleep(300);await shotP('cart-3picked');
 bots.forEach((ws,k)=>ws.send(JSON.stringify({t:'cart',sel:k%2?[0,1,2]:[3,4,5],lock:true})));await phones[1].p.click('#lkb');await sleep(800);await tv.screenshot({path:OUT+'tv-cart-locking.png'});await shotP('cart-locked');
 for(const ph of phones){try{await ph.p.click('#lkb',{timeout:500})}catch(e){}}await sleep(1500);
 await tv.screenshot({path:OUT+'tv-cart-thaw-0.png'});await next(500);await next(500);await next(900);await tv.screenshot({path:OUT+'tv-cart-thaw.png'});
 for(let i=0;i<20&&(await tv.evaluate(()=>V.step))!=='count';i++)await next(300);await sleep(3600);await tv.screenshot({path:OUT+'tv-cart-totals.png'});await shotP('cart-total');
 await next(1500);await tv.screenshot({path:OUT+'tv-cart-win.png'});await shotP('cart-win');
 await next(1500);await tv.screenshot({path:OUT+'tv-final-standings.png'});
 await next(3000);await tv.screenshot({path:OUT+'tv-final-podium-mid.png'});await sleep(6000);await tv.screenshot({path:OUT+'tv-winner.png'});await shotP('final');
 console.log('errors:',errs.length?errs.slice(0,8).join(' | '):'none');await br.close();srv.kill();process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});
