// node tools/reveal-shots.js <players> <classic|movie> <tag>  -> screenshots-out/rv-<tag>-*.png
const {spawn}=require('child_process');const WebSocket=require('ws');const AVA=require('../public/avatar.js');const {chromium}=require('playwright-core');
const N=+(process.argv[2]||3),ED=process.argv[3]||'classic',TAG=process.argv[4]||ED+N;const PORT=3196,B='http://localhost:'+PORT,OUT=__dirname+'/../screenshots-out/',sleep=ms=>new Promise(r=>setTimeout(r,ms));require('fs').mkdirSync(OUT,{recursive:true});
const NAMES=['Grandma','Uncle Bob','Kenzie','Dallas','Jen','Sobergranny','Max','Puff N Stuff','Ty','Liv','Sam','Ava','Noah','Mia','Eli','Zoe'];
const SH=(tv,n)=>tv.screenshot({path:OUT+'rv-'+TAG+'-'+n+'.png'});
(async()=>{const srv=spawn('node',['server.js'],{cwd:__dirname+'/..',env:{...process.env,PORT,PI_DEBUG:'1'},stdio:'ignore'});await sleep(900);
 const br=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox','--autoplay-policy=no-user-gesture-required']});
 const tv=await br.newPage({viewport:{width:1920,height:1080}});const errs=[];tv.on('pageerror',e=>errs.push(e.message));
 await tv.goto(B+'/host');await sleep(2500);const code=await tv.evaluate(()=>V.code);
 if(ED==='movie')await tv.evaluate(()=>go('host:edition',{e:'movie'}));
 await tv.evaluate(()=>go('host:settings',{cfg:{welcomeMs:2500,ruleMs:50,introMs:300,stackMs:1500,flipMs:1300,showMs:2800,drumMs:800,priceMs:1500,guessSecs:6}}));await tv.evaluate(()=>go('host:rules',{n:2}));
 const bots=[];for(let i=0;i<N;i++){const ws=new WebSocket(B.replace('http','ws'));await new Promise(r=>ws.on('open',r));ws.on('message',()=>{});ws.send(JSON.stringify({t:'join',code,name:NAMES[i%16],outfit:AVA.random()}));bots.push(ws)}
 await sleep(2200);await SH(tv,'lobby');
 await tv.evaluate(()=>startParty());await sleep(1200);await SH(tv,'curtain-closed');await sleep(2600);await SH(tv,'curtain-opening');
 const wait=async(f,a,ms)=>{const t=Date.now();while(Date.now()-t<(ms||40000)){if(await tv.evaluate(f,a))return true;await sleep(50)}return false};
 for(let i=0;i<60;i++){const p=await tv.evaluate(()=>V.phase);if(p==='guess')break;if(p==='rules'||p==='roundIntro'||p==='welcome')await tv.evaluate(()=>go('host:next'));await sleep(350)}
 await tv.evaluate(()=>{window.DBG=null;go('host:debug')});await wait(()=>window.DBG&&window.DBG.items);const items=await tv.evaluate(()=>DBG.items);
 for(let i=0;i<5;i++){await wait(k=>V.phase==='guess'&&V.idx===k,i);await sleep(500);if(i<2){await SH(tv,'item'+i);console.log('item',i,items[i].name,'| movie:',items[i].movie||'-')}
  bots.forEach((ws,k)=>{const pr=items[i].price;const g=k===0?Math.round(pr):Math.max(1,Math.round(pr*(0.35+0.11*k)));ws.send(JSON.stringify({t:'guess',v:g}))})}
 await wait(()=>V.phase==='reveal'&&V.step==='show');await sleep(1400);await SH(tv,'reveal-show');
 await wait(()=>V.phase==='reveal'&&V.step==='price');await sleep(700);await SH(tv,'reveal-price');
 await wait(()=>V.phase==='reveal'&&V.step==='award');const ms=await tv.evaluate(()=>V.awardMs);await sleep(350+ms*Math.ceil(N/3)+200);await SH(tv,'award-mid');
 await wait(()=>!!document.querySelector('.bestbanner'));await sleep(900);await SH(tv,'award-best');
 console.log('errors:',errs.length?errs.join(' | '):'none');await br.close();srv.kill();process.exit(0)})().catch(e=>{console.error(e);process.exit(1)});
