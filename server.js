// The Price Is Ice, with Robert Cane III. Christmas price-guessing party game. TV = /host, phones = /join
const express=require('express'),http=require('http'),fs=require('fs'),path=require('path'),crypto=require('crypto');
const {WebSocketServer}=require('ws');const AVA=require('./public/avatar.js');const QR=require('qrcode');
const PORT=+(process.env.PORT||3100),MAXP=24,LEAVE_MS=+(process.env.LEAVE_MS||45000);
const ITEMS=JSON.parse(fs.readFileSync(path.join(__dirname,'items.json'),'utf8')).map(({imgSrc,sourceFull,...x})=>x);
let MOVIE=[];try{MOVIE=JSON.parse(fs.readFileSync(path.join(__dirname,'items-movie.json'),'utf8')).map(({imgSrc,sourceFull,...x})=>x)}catch(e){}
const CART_N=9;
const ROUNDS=[{name:'Toys for Tots',pool:'small',n:5,size:'small'},{name:'Price Tag Plunder',pool:'big',n:5,size:'big'},{name:'The Frozen Cart',cart:true}];
const TARGET=500;
const app=express();app.use(express.static(path.join(__dirname,'public')));
app.get('/host',(q,r)=>r.sendFile(path.join(__dirname,'public/host.html')));
app.get(['/','/join'],(q,r)=>r.sendFile(path.join(__dirname,'public/play.html')));
app.get('/health',(q,r)=>r.json({ok:true,games:games.size,items:ITEMS.length,movie:MOVIE.length}));
app.get('/items-movie.json',(q,r)=>r.json(MOVIE));
app.get('/items.json',(q,r)=>r.json(ITEMS));
const server=http.createServer(app);const wss=new WebSocketServer({server});const games=new Map();
const publicUrl=()=>{const e=(process.env.PUBLIC_URL||process.env.RENDER_EXTERNAL_URL||'').trim().replace(/\/+$/,'');if(e)return e;try{const f=fs.readFileSync(path.join(__dirname,'public_url.txt'),'utf8').trim();if(f)return f}catch{}return 'http://localhost:'+PORT};
const send=(ws,m)=>{if(ws&&ws.readyState===1)ws.send(JSON.stringify(m))};
const isOn=p=>!!(p.ws&&p.ws.readyState===1);
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const NAME_MAX=12,SEG=new Intl.Segmenter('en',{granularity:'grapheme'});
const clipName=(s,max=NAME_MAX)=>{s=String(s||'').replace(/[\u0000-\u001f\u007f<>]/g,'').trim();return [...SEG.segment(s)].map(x=>x.segment).slice(0,max).join('').trim()};
// scoring: percentage error, so cheap and expensive items count the same
const itemPts=(g,price)=>g==null?0:Math.round(1000*Math.max(0,1-Math.abs(g-price)/price));
const isExact=(g,price)=>g!=null&&Math.round(price)===g;
const cartPts=t=>Math.round(3000*Math.max(0,1-Math.abs(t-TARGET)/TARGET));
const cartExact=t=>Math.round(t)===TARGET;
function edPool(ed,pool,used,n){const have=new Set();let got=ed==='movie'?shuffle(MOVIE.filter(x=>x.pool===pool&&!used.has(x.id))).slice(0,n):[];got.forEach(x=>have.add(x.id));
 if(got.length<n)got=got.concat(shuffle(ITEMS.filter(x=>x.pool===pool&&!used.has(x.id)&&!have.has(x.id))).slice(0,n-got.length));return got}
function pickCart(used,ed){const ok=x=>!used.has(x.id)&&x.price>=5&&x.price<=350;const mv=ed==='movie'?MOVIE.filter(ok):[],cl=ITEMS.filter(ok);
 // movie edition: movie items first, topped up from Classic only when the movie pool is short
 const all=mv.concat(cl.filter(x=>!mv.some(m=>m.id===x.id)));
 const trip=[];for(let i=0;i<all.length;i++)for(let j=i+1;j<all.length;j++)for(let k=j+1;k<all.length;k++){const t=all[i].price+all[j].price+all[k].price;if(Math.abs(t-TARGET)<=25)trip.push([all[i],all[j],all[k]])}
 const nearOf=six=>{let near=0;const n=six.length;for(let a=0;a<n;a++)for(let b=a+1;b<n;b++)for(let c=b+1;c<n;c++){if(Math.abs(six[a].price+six[b].price+six[c].price-TARGET)<=40)near++}return near};
 let best=null,bs=-1;
 for(let tries=0;tries<4000;tries++){let six=trip.length?[...trip[Math.floor(Math.random()*trip.length)]]:[];const have=new Set(six.map(x=>x.id));
  const pri=ed==='movie'?shuffle(mv.filter(x=>!have.has(x.id))).concat(shuffle(cl.filter(x=>!have.has(x.id)&&!mv.some(m=>m.id===x.id)))):shuffle(cl.filter(x=>!have.has(x.id)));
  six=six.concat(pri.slice(0,CART_N-six.length));if(six.length<CART_N)continue;
  const sm=six.filter(x=>x.price<45).length,bg=six.filter(x=>x.price>110).length;const near=nearOf(six);const sc=near+(sm>=3?2:0)+(bg>=2?1:0);
  if(sc>bs){bs=sc;best=six}if(near>=5&&sm>=3&&bg>=2)return shuffle(six)}
 return shuffle(best||shuffle(all).slice(0,CART_N))}
class Game{
 constructor(host){this.code=newCode();this.hostKey=crypto.randomUUID();this.host=host;this.players=new Map();this.banned=new Set();this.phase='lobby';
  this.edition='classic';this.cfg={guessSecs:20,cartSecs:30,welcomeMs:11000,ruleMs:3600,introMs:9000,stackMs:4200,flipMs:2200,showMs:2600,drumMs:2600,priceMs:3000,boardMs:0,thawMs:900,countMs:4200,winMs:5000,awardScale:1};
  this.round=-1;this.used=new Set();this.paused=false;this.joinUrl=publicUrl()+'/join?code='+this.code}
 active(){return [...this.players.values()].filter(p=>!p.left)}
 onlinePlayers(){return this.active().filter(p=>isOn(p)&&p.avatar)}
 at(ms){this.stageEnds=ms?Date.now()+ms:null}
 // ---------- flow ----------
 start(){if(this.phase!=='lobby'||!this.active().length)return;this.phase='welcome';this.at(this.cfg.welcomeMs);this.broadcast()}
 rules(){this.phase='rules';this.rule=0;this.nRules=this.nRules||6;this.at(this.cfg.ruleMs);this.broadcast()}
 roundIntro(){this.round++;const R=ROUNDS[this.round];this.phase='roundIntro';this.at(this.cfg.introMs);
  if(R.cart){this.cartItems=pickCart(this.used,this.edition);this.cartItems.forEach(x=>this.used.add(x.id))}
  else{const pool=edPool(this.edition,R.pool,this.used,R.n);pool.forEach(x=>this.used.add(x.id));this.items=pool}
  for(const p of this.players.values()){p.roundPts=0}this.broadcast()}
 afterIntro(){const R=ROUNDS[this.round];if(R.cart){this.phase='cart';this.picks={};this.at(this.cfg.cartSecs*1000);this.stageSecs=this.cfg.cartSecs}else{this.itemIdx=-1;this.guesses=this.items.map(()=>({}));this.nextItem()}this.broadcast()}
 nextItem(){this.itemIdx++;if(this.itemIdx>=this.items.length){this.phase='stack';this.at(this.cfg.stackMs);return}
  this.phase='guess';this.at(this.cfg.guessSecs*1000);this.stageSecs=this.cfg.guessSecs}
 lockGuess(p,g){if(this.phase!=='guess')return;if(!Number.isFinite(g)||g<0||g>99999)return;const G=this.guesses[this.itemIdx];if(G[p.id]!=null)return;G[p.id]=Math.round(g);this.checkAll()}
 checkAll(){const on=this.onlinePlayers();if(this.phase==='guess'){const G=this.guesses[this.itemIdx];if(on.length&&on.every(p=>G[p.id]!=null)){this.nextItem()}}
  else if(this.phase==='cart'){if(on.length&&on.every(p=>this.picks[p.id]&&this.picks[p.id].locked))this.endCart()}this.broadcast()}
 // reveal one item at a time: show guesses on the lecterns, drumroll, price + points
 startReveal(){this.phase='reveal';this.revIdx=0;this.revStep='show';this.at(this.cfg.showMs);this.scoreItem(0)}
 scoreItem(i){const it=this.items[i],G=this.guesses[i];this.revPts={};this.revExact={};for(const p of this.active()){const g=G[p.id];const pts=isExact(g,it.price)?1500:itemPts(g,it.price);this.revPts[p.id]=pts;this.revExact[p.id]=isExact(g,it.price);p.pending=pts}}
 awardInt(){const n=this.active().filter(p=>p.avatar).length;return n<=4?900:n<=8?650:n<=12?460:330}
 awardDur(extra){const n=this.active().filter(p=>p.avatar).length;return Math.round((this.awardInt()*n+extra)*(this.cfg.awardScale??1))}
 awardOrder(pts){return this.active().filter(p=>p.avatar).sort((a,b)=>((pts[a.id]||0)-(pts[b.id]||0))||a.name.localeCompare(b.name)).map(p=>p.id)}
 stepReveal(){if(this.revStep==='show'){this.revStep='drum';this.at(this.cfg.drumMs)}
  else if(this.revStep==='drum'){this.revStep='price';for(const p of this.active()){p.score+=p.pending||0;p.roundPts=(p.roundPts||0)+(p.pending||0);p.pending=0}this.at(this.cfg.priceMs)}
  else if(this.revStep==='price'){this.revStep='award';this.at(this.awardDur(3200))}
  else{this.revIdx++;if(this.revIdx>=this.items.length){this.toBoard();return}this.revStep='show';this.scoreItem(this.revIdx);this.at(this.cfg.showMs)}}
 standings(){return this.active().sort((a,b)=>b.score-a.score||a.name.localeCompare(b.name)).map((p,i,a)=>({id:p.id,name:p.name,avatar:p.avatar,score:p.score,roundPts:p.roundPts||0,place:a.findIndex(x=>x.score===p.score)+1}))}
 toBoard(){this.phase='board';this.at(this.cfg.boardMs);this.board=this.standings()}
 afterBoard(){if(this.round<2)this.roundIntro();else this.finalReveal()}
 // Frozen Cart
 cartPick(p,sel,lock){if(this.phase!=='cart')return;const cur=this.picks[p.id];if(cur&&cur.locked)return;if(!Array.isArray(sel))return;sel=[...new Set(sel.filter(i=>Number.isInteger(i)&&i>=0&&i<CART_N))].slice(0,3);
  if(lock&&sel.length!==3)return;this.picks[p.id]={sel,locked:!!lock};if(lock)this.checkAll();else send(p.ws,{t:'view',v:this.playerView(p)})}
 endCart(){if(this.phase!=='cart')return;this.phase='cartReveal';this.thaw=0;this.revStep='thaw';this.at(this.cfg.thawMs);
  this.cartRes={};for(const p of this.active()){const k=this.picks[p.id];if(k&&k.locked){const t=Math.round(k.sel.reduce((s,i)=>s+this.cartItems[i].price,0)*100)/100;const pts=cartExact(t)?4000:cartPts(t);this.cartRes[p.id]={sel:k.sel,total:t,pts,exact:cartExact(t)}}else this.cartRes[p.id]={sel:[],total:null,pts:0}}}
 stepCart(){if(this.revStep==='thaw'){this.thaw++;if(this.thaw>=CART_N){this.revStep='count';this.at(this.cfg.countMs)}else this.at(this.cfg.thawMs)}
  else if(this.revStep==='count'){this.revStep='win';for(const p of this.active()){const r=this.cartRes[p.id];if(r){p.score+=r.pts;p.roundPts=r.pts}}this.at(this.awardDur(3600))}
  else this.toBoard()}
 finalReveal(){this.phase='final';this.at(null);this.final=this.standings()}
 hostNext(){const ph=this.phase;
  if(ph==='lobby')this.start();else if(ph==='welcome')this.rules();else if(ph==='rules')this.roundIntro();else if(ph==='roundIntro')this.afterIntro();
  else if(ph==='guess'){this.nextItem();this.broadcast();return}else if(ph==='stack'){this.phase='flip';this.at(this.cfg.flipMs)}else if(ph==='flip')this.startReveal();
  else if(ph==='reveal')this.stepReveal();else if(ph==='board')this.afterBoard();else if(ph==='cart')this.endCart();else if(ph==='cartReveal')this.stepCart();
  this.broadcast()}
 togglePause(){if(this.paused){const d=Date.now()-this.pausedAt;if(this.stageEnds)this.stageEnds+=d;this.paused=false}else{this.paused=true;this.pausedAt=Date.now()}this.broadcast()}
 tick(){if(this.paused||!this.stageEnds||Date.now()<this.stageEnds)return;const ph=this.phase;
  if(ph==='rules'){if(this.rule<this.nRules){this.rule++;this.at(this.rule>=this.nRules?2500:this.cfg.ruleMs);this.broadcast()}else{this.stageEnds=null;this.roundIntro()}return}
  this.stageEnds=null;this.hostNext()}
 // ---------- views ----------
 mini(p){return p&&{id:p.id,name:p.name,avatar:p.avatar,connected:isOn(p)}}
 common(){const R=ROUNDS[this.round];return{edition:this.edition,phase:this.phase,paused:this.paused,now:Date.now(),round:this.round,roundName:R?R.name:'',rounds:ROUNDS.map(r=>r.name),stageEnds:this.stageEnds,stageSecs:this.stageSecs,target:TARGET}}
 hostView(){const c=this.common(),ps=this.active().filter(p=>p.avatar);const roster=ps.map(p=>this.mini(p));const ph=this.phase;
  if(ph==='lobby')return{...c,movieN:MOVIE.length,movieNeed:{small:5,big:5,cart:CART_N},movieHave:{small:MOVIE.filter(x=>x.pool==='small').length,big:MOVIE.filter(x=>x.pool==='big').length,cart:MOVIE.filter(x=>x.price>=5&&x.price<=350).length},code:this.code,joinUrl:this.joinUrl,players:this.active().map(p=>this.mini(p))};
  if(ph==='rules')return{...c,roster,rule:this.rule};
  if(ph==='roundIntro')return{...c,roster,size:ROUNDS[this.round].size,cart:!!ROUNDS[this.round].cart};
  if(ph==='guess'){const G=this.guesses[this.itemIdx];return{...c,roster,item:this.items[this.itemIdx],idx:this.itemIdx,n:this.items.length,locked:Object.keys(G)}}
  if(ph==='stack'||ph==='flip')return{...c,roster,items:this.items};
  if(ph==='reveal'){const G=this.guesses[this.revIdx];const shown=this.revStep!=='show'||true;return{...c,roster,items:this.items,revIdx:this.revIdx,step:this.revStep,item:this.items[this.revIdx],guesses:G,pts:this.revStep==='award'?this.revPts:null,exact:this.revStep==='award'?this.revExact:null,awardOrder:this.revStep==='award'?this.awardOrder(this.revPts):null,awardMs:Math.round(this.awardInt()*(this.cfg.awardScale??1)),price:this.revStep==='price'||this.revStep==='award'?this.items[this.revIdx].price:null,scores:Object.fromEntries(ps.map(p=>[p.id,p.score]))}}
  if(ph==='board')return{...c,roster,board:this.board.slice(0,10),total:this.board.length,last:this.round>=2};
  if(ph==='cart')return{...c,roster,cartItems:this.cartItems.map(({price,...x})=>x),locked:Object.entries(this.picks).filter(([k,v])=>v.locked).map(([k])=>k)};
  if(ph==='cartReveal'){const showPrices=this.cartItems.map((x,i)=>i<this.thaw||this.revStep!=='thaw'?x.price:null);
   const res=this.revStep==='thaw'?null:this.cartRes;let best=null;if(res){let bd=1e9;for(const [id,r] of Object.entries(res))if(r.total!=null){const d=Math.abs(r.total-TARGET);if(d<bd){bd=d;best=[id]}else if(d===bd)best.push(id)}}
   const ao=this.revStep==='win'?this.awardOrder(Object.fromEntries(Object.entries(this.cartRes).map(([k,r])=>[k,(r).pts]))):null;
   return{...c,roster,cartItems:this.cartItems.map((x,i)=>({...x,price:showPrices[i]})),thaw:this.thaw,step:this.revStep,res,best,awardOrder:ao,awardMs:Math.round(this.awardInt()*(this.cfg.awardScale??1))}}
  if(ph==='final')return{...c,roster,final:this.final};
  return{...c,roster}}
 playerView(p){const c={...this.common(),me:{id:p.id,name:p.name,avatar:p.avatar,score:p.score}};const ph=this.phase;
  if(!p.avatar)return{...c,screen:'avatar'};
  const rank=()=>{const s=this.standings();const m=s.find(x=>x.id===p.id);return{place:m?m.place:null,of:s.length}};
  if(ph==='guess'){const it=this.items[this.itemIdx];const g=this.guesses[this.itemIdx][p.id];return{...c,screen:'guess',item:{name:it.name,image:it.image,movie:it.movie||null},idx:this.itemIdx,n:this.items.length,myGuess:g??null}}
  if(ph==='reveal'){const it=this.items[this.revIdx];const pr=this.revStep==='price'||this.revStep==='award';return{...c,screen:'reveal',step:pr?'price':this.revStep,item:{name:it.name,image:it.image,movie:it.movie||null},idx:this.revIdx,myGuess:this.guesses[this.revIdx][p.id]??null,price:pr?it.price:null,pts:pr?this.revPts[p.id]||0:null,exact:pr?!!this.revExact[p.id]:false}}
  if(ph==='cart'){const k=this.picks[p.id]||{sel:[],locked:false};return{...c,screen:'cart',cartItems:this.cartItems.map(x=>({name:x.name,image:x.image})),sel:k.sel,locked:k.locked}}
  if(ph==='cartReveal'){const r=this.cartRes[p.id];return{...c,screen:'cartReveal',step:this.revStep,total:this.revStep==='thaw'?null:r&&r.total,pts:this.revStep==='win'?r&&r.pts:null,exact:r&&r.exact}}
  if(ph==='board')return{...c,screen:'board',...rank(),last:this.round>=2};
  if(ph==='final'){const s=this.final.find(x=>x.id===p.id);return{...c,screen:'final',place:s?s.place:null,of:this.final.length,top:this.final.slice(0,3)}}
  if(ph==='roundIntro')return{...c,screen:'roundIntro',size:ROUNDS[this.round].size,cart:!!ROUNDS[this.round].cart};
  return{...c,screen:ph}}
 broadcast(){send(this.host,{t:'view',v:this.hostView()});for(const p of this.players.values())if(!p.left)send(p.ws,{t:'view',v:this.playerView(p)})}
 leave(p,keep){if(p.left)return;if(this.phase==='lobby'&&!keep)this.players.delete(p.id);else p.left=true;this.checkAll()}
}
function newCode(){let c;do{c=String(Math.floor(1000+Math.random()*9000))}while(games.has(c));return c}
setInterval(()=>{for(const g of games.values())try{g.tick()}catch(e){console.error(e)}},100);
// tidy: drop games idle > 6 h
setInterval(()=>{const now=Date.now();for(const [k,g] of games)if(now-(g.touched||now)>6*3600e3)games.delete(k)},600000);
async function created(ws,g){send(ws,{t:'created',code:g.code,hostKey:g.hostKey,joinUrl:g.joinUrl,qr:await QR.toDataURL(g.joinUrl,{width:600,margin:1})});send(ws,{t:'view',v:g.hostView()})}
wss.on('connection',ws=>{
 ws.on('message',async raw=>{let m;try{m=JSON.parse(raw)}catch{return}try{await handle(ws,m)}catch(e){console.error(e);send(ws,{t:'error',msg:'Server error'})}});
 ws.on('close',()=>{const g=games.get(ws.code);if(!g||ws.role!=='player')return;const p=g.players.get(ws.pid);if(!p||p.ws!==ws)return;
  clearTimeout(p.leaveTimer);p.leaveTimer=setTimeout(()=>{if(!isOn(p))g.leave(p)},g.phase==='lobby'?Math.min(LEAVE_MS,10000):LEAVE_MS);g.checkAll()})});
async function handle(ws,m){if(!m||typeof m.t!=='string')return;
 if(m.t==='host:create'){const g=new Game(ws);games.set(g.code,g);ws.code=g.code;ws.role='host';return created(ws,g)}
 if(m.t==='host:resume'){const g=games.get(m.code);if(!g||g.hostKey!==m.hostKey)return send(ws,{t:'error',msg:'nogame'});g.host=ws;ws.code=g.code;ws.role='host';return created(ws,g)}
 if(m.t.startsWith('host:')){const g=games.get(ws.code);if(!g||g.host!==ws)return;g.touched=Date.now();
  if(m.t==='host:next')g.hostNext();
  else if(m.t==='host:pause')g.togglePause();
  else if(m.t==='host:edition'&&g.phase==='lobby'){g.edition=m.e==='movie'?'movie':'classic';g.broadcast()}
  else if(m.t==='host:rules'&&g.phase==='lobby'){const n=+m.n;if(n>0&&n<20)g.nRules=n}
  else if(m.t==='host:settings'&&g.phase==='lobby'){const s=m.cfg||{};for(const k of Object.keys(g.cfg))if(s[k]!=null&&+s[k]>=0)g.cfg[k]=+s[k];g.broadcast()}
  else if(m.t==='host:kick'){const p=g.players.get(m.pid);if(p&&!p.left){send(p.ws,{t:'kicked'});g.leave(p,true)}}
  else if(m.t==='host:ban'){const p=g.players.get(m.pid);if(p){g.banned.add(p.id);send(p.ws,{t:'banned'});const w=p.ws;p.ws=null;g.leave(p);g.players.delete(p.id);setTimeout(()=>{try{w&&w.close()}catch{}},300);g.broadcast()}}
  else if(m.t==='host:debug'&&process.env.PI_DEBUG)send(ws,{t:'debug',items:g.items,cart:g.cartItems,scores:[...g.players.values()].map(p=>({id:p.id,name:p.name,score:p.score,left:!!p.left})),guesses:g.guesses,cartRes:g.cartRes});
  return}
 if(m.t==='join'){const g=games.get(String(m.code||'').trim());if(!g)return send(ws,{t:'error',msg:'Game not found. Check the code.'});
  if(m.pid&&g.banned.has(m.pid))return send(ws,{t:'banned'});
  let p=m.pid&&g.players.get(m.pid);
  if(p){if(p.ws&&p.ws!==ws)try{p.ws.close()}catch{};p.ws=ws;clearTimeout(p.leaveTimer);p.left=false}
  else{if(g.phase==='final')return send(ws,{t:'error',msg:'This game has ended.'});
   if(g.active().length>=MAXP)return send(ws,{t:'error',msg:'Game is full ('+MAXP+' players).'});
   let name=clipName(m.name);if(!name)return send(ws,{t:'error',msg:'Enter a nickname.'});
   const taken=new Set(g.active().map(x=>x.name.toLowerCase()));const base=name;let n=2;while(taken.has(name.toLowerCase()))name=clipName(base,NAME_MAX-String(n).length-1)+' '+(n++);
   p={id:crypto.randomUUID(),name,score:0,roundPts:0,ws,avatar:m.outfit&&typeof m.outfit==='object'?AVA.norm(m.outfit):null};g.players.set(p.id,p)}
  ws.code=g.code;ws.role='player';ws.pid=p.id;send(ws,{t:'joined',pid:p.id,name:p.name,code:g.code});g.broadcast();return}
 const g=games.get(ws.code),p=g&&g.players.get(ws.pid);if(!p||p.left||p.ws!==ws)return;
 if(m.t==='avatar'){if(m.avatar&&typeof m.avatar==='object'){p.avatar=AVA.norm(m.avatar);g.broadcast()}return}
 if(m.t==='leave')return g.leave(p);
 if(g.paused)return;
 if(m.t==='guess')g.lockGuess(p,+m.v);
 else if(m.t==='cart')g.cartPick(p,m.sel,!!m.lock)}
server.listen(PORT,'0.0.0.0',()=>console.log('The Price Is Ice on',PORT,'| items:',ITEMS.length));
module.exports={games,ITEMS,MOVIE,itemPts,cartPts,pickCart};
