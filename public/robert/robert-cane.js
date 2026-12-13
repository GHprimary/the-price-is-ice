// Robert Cane the Third — animated, lip-synced host for Weakest Elf.
// One inline SVG, transforms on <g> groups, a handful of small mouth/jaw paths rebuilt per frame, one rAF loop.
import { RC_ART, RC_RIG } from './robert-cane-art.js';

const NS = 'http://www.w3.org/2000/svg';
const C = { K:'#080506', S:'#fcb193', MD:'#5b0304', MM:'#790f11', T:'#e4121c', W:'#fefefe', R:'#cb0b13' };
// jaw-rig targets per Preston Blair / Rhubarb shape: open, wide, pucker, teeth, tongue
export const SHAPES = {
  X:{open:.05,wide:.55,pucker:0,teeth:1,tongue:0}, A:{open:0,wide:.45,pucker:0,teeth:0,tongue:0},
  B:{open:.25,wide:.7,pucker:0,teeth:1,tongue:0},  C:{open:.5,wide:.75,pucker:0,teeth:1,tongue:.3},
  D:{open:.9,wide:.65,pucker:0,teeth:1,tongue:.6}, E:{open:.55,wide:.3,pucker:.4,teeth:0,tongue:.3},
  F:{open:.2,wide:.1,pucker:1,teeth:0,tongue:0},   G:{open:.15,wide:.5,pucker:0,teeth:1,tongue:0},
  H:{open:.45,wide:.55,pucker:0,teeth:1,tongue:1}
};
const CHEEK = { B:1, C:1, X:1 };
const HEAD_H = 350;                 // brow line->chin in concept px (face height)
const JAW_PER_OPEN = 0.12 * HEAD_H; // chin travel per unit of open
const OPEN_REF = 0.6;               // concept chin = rest + this much opening (keeps his proportions at rest; wide-open tucks the chin behind the bow tie)
const ease = t => t<=0?0:t>=1?1:t*t*(3-2*t);
const clamp = (v,a,b) => Math.max(a, Math.min(b, v));
const rnd = (a,b) => a + Math.random()*(b-a);

function el(tag, attrs, parent) { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }
function frag(svgInner, parent) { // parse static art once at construction
  const doc = new DOMParser().parseFromString('<svg xmlns="'+NS+'">'+svgInner+'</svg>', 'image/svg+xml');
  const g = el('g', {}, parent); for (const n of [...doc.documentElement.childNodes]) g.appendChild(document.importNode(n, true)); return g;
}
class Spring { // critically damped by default (k=900, c=60)
  constructor(v=0,k=900,c=60){ this.x=v; this.v=0; this.k=k; this.c=c; this.t=v; }
  step(dt){ const a = this.k*(this.t-this.x) - this.c*this.v; this.v += a*dt; this.x += this.v*dt; return this.x; }
}

export class RobertCane {
  /** @param {HTMLElement} container  @param {{lipsync:object, baseUrl?:string, leadMs?:number}} opts */
  constructor(container, opts = {}) {
    this.opts = opts; this.data = opts.lipsync || { clips:{} };
    this.leadMs = opts.leadMs ?? 50;
    this.userOffsetMs = +(localStorage.getItem('rc_lipsync_offset_ms') || 0) || 0;
    this.root = document.createElement('div'); this.root.className = 'rc-host'; container.appendChild(this.root);
    const svg = this.svg = el('svg', { viewBox:'0 0 864 1152', class:'rc-svg', 'aria-label':'Robert Cane the Third' }, this.root);
    const R = RC_RIG;
    const defs = el('defs', {}, svg);
    this.mouthClipPath = el('path', {}, el('clipPath', { id:'rc-mclip' }, defs));
    R.eyes.forEach((e,i) => el('circle', { cx:e.c[0], cy:e.c[1], r:e.r-1 }, el('clipPath', { id:'rc-eclip'+i }, defs)));
    this.gRoot = el('g', {}, svg);
    this.gBody = el('g', {}, this.gRoot);
    // neck shows between chin and collar when the jaw is up
    el('path', { d:'M318 330 L318 520 L446 520 L446 330 Z', fill:C.S }, this.gBody);
    el('path', { d:'M318 380 L321 515 M446 380 L442 515', stroke:C.K, 'stroke-width':9, fill:'none', 'stroke-linecap':'round' }, this.gBody);
    frag(RC_ART.body, this.gBody);
    // fillers under the rotating arms (no outline) so the shoulders never open a gap
    el('circle', { cx:R.pivots.gest[0]+6, cy:R.pivots.gest[1]+8, r:30, fill:C.R }, this.gBody);
    el('circle', { cx:R.pivots.mic[0]-8, cy:R.pivots.mic[1], r:30, fill:C.R }, this.gBody);
    this.gHead = el('g', {}, this.gBody);
    frag(RC_ART.head, this.gHead);
    // eyes: pupils + lids, clipped to each eye white
    this.pupils = []; this.lids = []; this.lowLids = [];
    R.eyes.forEach((e,i) => {
      const clip = el('g', { 'clip-path':'url(#rc-eclip'+i+')' }, this.gHead);
      const p = el('g', {}, clip);
      el('circle', { cx:e.pupil[0], cy:e.pupil[1], r:e.pr*1.08, fill:C.K }, p);
      el('circle', { cx:e.pupil[0]+e.hl[0], cy:e.pupil[1]+e.hl[1], r:e.hr, fill:C.W }, p);
      const lid = el('g', {}, clip);
      el('path', { d:'M'+(e.c[0]-e.r-4)+' '+(e.c[1]-e.r-4)+' h'+(2*e.r+8)+' v'+(2*e.r+4)+' q'+(-(e.r+4))+' 10 '+(-(2*e.r+8))+' 0 Z', fill:C.S }, lid);
      el('path', { d:'M'+(e.c[0]-e.r-4)+' '+(e.c[1]+e.r)+' q'+(e.r+4)+' 10 '+(2*e.r+8)+' 0', stroke:C.K, 'stroke-width':6, fill:'none' }, lid);
      const low = el('path', { d:'M'+(e.c[0]-e.r-4)+' '+(e.c[1]+e.r+3)+' q'+(e.r+4)+' -14 '+(2*e.r+8)+' 0 V'+(e.c[1]+e.r+30)+' H'+(e.c[0]-e.r-4)+' Z', fill:C.S }, clip);
      this.pupils.push({ g:p, e, x:new Spring(0,631,15.1), y:new Spring(0,631,15.1) }); this.lids.push({ g:lid, e }); this.lowLids.push({ g:low, e });
    });
    // brows
    this.brows = R.brows.map(pts => { const g = el('g', {}, this.gHead); el('path', { d:'M'+pts.map(p=>p.join(' ')).join(' L')+' Z', fill:C.K, stroke:C.K, 'stroke-width':1.5, 'stroke-linejoin':'round' }, g); return g; });
    // lower face (jaw) + mouth
    this.jawFill = el('path', { fill:C.S }, this.gHead);
    this.jawLine = el('path', { fill:'none', stroke:C.K, 'stroke-width':R.outline*0.95, 'stroke-linejoin':'round', 'stroke-linecap':'round' }, this.gHead);
    this.dimple = el('path', { fill:'none', stroke:C.K, 'stroke-width':6, 'stroke-linecap':'round' }, this.gHead);
    const gm = this.gMouth = el('g', {}, this.gHead);
    this.mInterior = el('path', { fill:C.MD }, gm);
    const mc = el('g', { 'clip-path':'url(#rc-mclip)' }, gm);
    this.mTongue = el('path', { fill:C.T, stroke:C.K, 'stroke-width':4 }, mc);
    this.mTeeth = el('path', { fill:C.W, stroke:C.K, 'stroke-width':4.5, 'stroke-linejoin':'round' }, mc);
    this.mOutline = el('path', { fill:'none', stroke:C.K, 'stroke-width':8.5, 'stroke-linejoin':'round', 'stroke-linecap':'round' }, gm);
    this.mCorners = el('path', { fill:'none', stroke:C.K, 'stroke-width':6, 'stroke-linecap':'round' }, gm);
    frag(RC_ART.collar, this.gBody);
    this.gMic = el('g', {}, this.gBody); frag(RC_ART.mic, this.gMic);
    this.gGest = el('g', {}, this.gBody); frag(RC_ART.gest, this.gGest);
    // name plate (lower third)
    this.plate = document.createElement('div'); this.plate.className = 'rc-plate';
    this.plate.innerHTML = '<b>Robert Cane III</b><span>your host</span>'; this.root.appendChild(this.plate);
    // precompute jaw geometry
    this.jaw = R.jaw; const ys = this.jaw.map(p=>p[1]); this.chinY = Math.max(...ys);
    const cx = R.cut.map(p=>p[0]), cy = R.cut.map(p=>p[1]); this.cutAt = x => { let i = cx.findIndex(v=>v>=x); if (i<=0) return cy[Math.max(0,i)]; const f=(x-cx[i-1])/(cx[i]-cx[i-1]); return cy[i-1]+f*(cy[i]-cy[i-1]); };
    this.jawW = this.jaw.map(([x,y]) => Math.pow(clamp((y-this.cutAt(x))/(this.chinY-this.cutAt(x)),0,1),1.1));
    // state
    this.p = {}; for (const k of ['open','wide','pucker','teeth','tongue']) this.p[k] = new Spring(SHAPES.X[k]);
    this.cheek = new Spring(1,600,49); this.puff = 0; this.micS = new Spring(8,140,23.7); this.tilt = new Spring(0,90,19); 
    this.clip = null; this.t0 = performance.now(); this.lastNow = 0; this.prevHead = [0,0]; this.prevHeadV = [0,0];
    this.blinkAt = performance.now()/1000 + rnd(1,3); this.blinkQ = []; this.browEv = []; this.nodEv = []; this.gest = null; this.settle = null; this.antic = null;
    this.saccadeAt = 0; this.sacc = [0,0];
    this._frame = this._frame.bind(this); this.running = true; requestAnimationFrame(this._frame);
  }
  setOffset(ms) { this.userOffsetMs = clamp(ms,-300,300); localStorage.setItem('rc_lipsync_offset_ms', String(this.userOffsetMs)); }
  showNamePlate(ms = 4000) { this.plate.classList.add('on'); clearTimeout(this._pt); this._pt = setTimeout(()=>this.plate.classList.remove('on'), ms); }
  /** Start the 300 ms pre-line anticipation (inhale, head back, brow flick, mouth cracks open). say() calls this for you. */
  anticipate(ms = 300) { this.antic = { t: performance.now()/1000, d: ms/1000 }; }
  /** Anticipate for 300 ms, then start the audio and lip-sync it. audio: HTMLAudioElement or {ctx, buffer, destination?} */
  async say(key, audio, { anticipationMs = 300 } = {}) {
    this.antic = { t: performance.now()/1000, d: anticipationMs/1000 };
    await new Promise(r => setTimeout(r, anticipationMs));
    if (audio instanceof HTMLMediaElement) { audio.currentTime = 0; const pr = audio.play(); this.sync(key, audio); try { await pr; } catch(e) {} return new Promise(r => audio.addEventListener('ended', r, { once:true })); }
    const src = audio.ctx.createBufferSource(); src.buffer = audio.buffer; src.connect(audio.destination || audio.ctx.destination);
    const start = audio.ctx.currentTime + 0.03; src.start(start); this.sync(key, { ctx: audio.ctx, startTime: start });
    return new Promise(r => src.onended = r);
  }
  /** Lip-sync an already playing clip. src: HTMLAudioElement, or {ctx: AudioContext, startTime: number} */
  sync(key, src) {
    const c = this.data.clips[key]; if (!c) { console.warn('RobertCane: no cues for', key); return; }
    const env = Array.from(c.env, ch => (ch.charCodeAt(0)-48)/74);
    const beats = c.beats.map(t => ({ t, amp: rnd(3.5,5) }));
    const pauses = c.pauses || [];
    this.clip = { key, c, src, env, beats, pauses, ci:0, gestDone: c.dur < 2.5, lastA:-1, prevShape:'X', pi:0, browPhr:-1, anchor:null };
    // brow up on the line start; plan nods + brows on stress beats; a blink + new tilt at each long pause
    this.browEv.push({ t:'rel', at: 0, amp: 1 });
    for (const b of beats) this.browEv.push({ t:'rel', at:b.t-0.05, amp: .7 });
    if (c.question) this.browEv.push({ t:'rel', at: Math.max(0,c.offset-0.6), amp: 1.2, hold: .4 });
    for (const p of pauses) this.browEv.push({ t:'rel', at:p[1], amp: .8 });
    this.browEv.forEach(e => e.clip = key);
    this.tilt.t = rnd(2,4) * (Math.random()<.5?-1:1);
  }
  stop() { if (this.clip) this._endLine(); }
  _clipTime(now) { // AudioContext / media clock, interpolated with performance.now (iOS currentTime is jumpy)
    const k = this.clip, s = k.src; let raw, rate = 1;
    if (typeof s.clock === 'function') { const t = s.clock(); return t > k.c.dur + .3 ? 1e9 : t; }
    if (s instanceof HTMLMediaElement) { if (s.paused && !s.ended && s.currentTime === 0) return -1; raw = s.currentTime; rate = s.playbackRate || 1; if (s.ended) return 1e9; }
    else { const ts = s.ctx.getOutputTimestamp ? s.ctx.getOutputTimestamp() : null; raw = (ts && ts.contextTime ? ts.contextTime + (now - ts.performanceTime)/1000 : s.ctx.currentTime) - s.startTime; if (raw > k.c.dur + .3) return 1e9; return raw; }
    if (!k.anchor || raw !== k.anchor.raw) { // re-anchor, but never jump backwards by small amounts
      const pred = k.anchor ? k.anchor.t + (now - k.anchor.now)/1000*rate : raw;
      const t = Math.abs(pred - raw) < 0.08 ? pred + (raw - pred)*0.15 : raw;
      k.anchor = { raw, t, now };
    }
    return k.anchor.t + (now - k.anchor.now)/1000*rate;
  }
  _endLine() { const end = performance.now()/1000; this.clip = null; this.settle = { t:end }; this.browEv = []; this.blinkQ.push({ t:end+.12, slow:true }); }
  _frame(nowMs) {
    if (!this.running) return; requestAnimationFrame(this._frame);
    const now = nowMs/1000; let dt = this.lastNow ? now - this.lastNow : 1/60; this.lastNow = now; dt = clamp(dt, 0, 1/20);
    const sub = Math.ceil(dt / (1/240)); const h = dt/sub;
    let shape = this.forceShape || 'X', envV = 0.6, talking = false, nod = 0, clipT = -1, A = false;
    const k = this.clip;
    if (k) {
      const t = this._clipTime(nowMs); clipT = t;
      if (t >= k.c.dur + 0.05) this._endLine();
      else if (t >= 0) {
        talking = true;
        const tl = t + (this.leadMs + this.userOffsetMs)/1000; const cues = k.c.cues;
        while (k.ci+1 < cues.length && cues[k.ci+1].t <= tl) k.ci++;
        while (k.ci > 0 && cues[k.ci].t > tl) k.ci--;
        shape = cues[k.ci].v; A = shape === 'A';
        if (k.prevShape === 'A' && !A) this.puff = 1;
        k.prevShape = shape;
        const ei = clamp(Math.round(tl*100), 0, k.env.length-1); envV = k.env[ei];
        for (const b of k.beats) { const d = tl - b.t; if (d > -0.1 && d < 0.27) nod = Math.max(nod, b.amp * (d < 0.02 ? ease((d+0.1)/0.12) : 1 - ease((d-0.02)/0.25))); }
        // gesture on the first big stress of a long line
        if (!k.gestDone && k.beats.length) { const big = k.beats.find(b => b.t > 0.35) || k.beats[0]; if (tl > big.t - 0.2) { k.gestDone = true; this.gest = { t: now }; } }
        // phrase pauses: blink + new tilt
        while (k.pi < k.pauses.length && tl > k.pauses[k.pi][0]) { this.blinkQ.push({ t: now }); this.tilt.t = rnd(2,4) * (this.tilt.t > 0 ? -1 : 1); k.pi++; }
        for (const e of this.browEv) if (e.t === 'rel') { e.t = 'abs'; e.at = now + (e.at - tl); }
      }
    }
    // --- mouth targets ---
    const tg = SHAPES[shape];
    const sc = talking ? 0.7 + 0.45*clamp(envV/0.75,0,1) : 1;
    let openT = tg.open * sc, wideT = tg.wide;
    if (this.antic && !talking) { const a = now - this.antic.t; if (a < this.antic.d + .1) openT = Math.max(openT, .15*ease(a/0.15)); }
    if (this.settle && !talking) { const s = now - this.settle.t; if (s < .6) wideT = .8; }
    this.p.open.t = openT; this.p.wide.t = wideT; this.p.pucker.t = tg.pucker; this.p.teeth.t = tg.teeth; this.p.tongue.t = tg.tongue;
    this.p.open.k = A ? 3000 : 900; this.p.open.c = A ? 110 : 60;
    this.cheek.t = CHEEK[shape] ? 1 : 0; this.micS.t = talking ? -2 : 8;
    for (let i = 0; i < sub; i++) { for (const s of Object.values(this.p)) s.step(h); this.cheek.step(h); this.micS.step(h); this.tilt.step(h); }
    if (A) this.p.open.x = Math.min(this.p.open.x, 0.015);
    if (!talking && !this.antic) this.tilt.t *= 0.995;
    this.puff = Math.max(0, this.puff - dt/0.12);
    const P = { open:clamp(this.p.open.x,0,1.2), wide:clamp(this.p.wide.x,0,1.1), pucker:clamp(this.p.pucker.x,0,1), teeth:clamp(this.p.teeth.x,0,1), tongue:clamp(this.p.tongue.x,0,1), cheek:clamp(this.cheek.x,0,1), puff:this.puff };
    // --- body / head motion ---
    const breath = Math.sin(now*2*Math.PI/4); let chest = 0.01*breath, headBack = 0;
    if (this.antic) { const a = now - this.antic.t; const f = a < this.antic.d ? ease(a/this.antic.d) : 1 - ease((a-this.antic.d)/0.35); chest += 0.015*f; headBack = -2*f; if (a > this.antic.d + .4) this.antic = null; if (a < 0.02) this.browEv.push({ t:'abs', at: now, amp: .8 }); }
    let bob = 0; if (this.settle) { const s = now - this.settle.t; bob = s < .4 ? 2*Math.sin(Math.PI*s/.4) : 0; if (s > 1) this.settle = null; }
    const sway = 0.5*Math.sin(now*2*Math.PI*0.2);
    const headRot = nod + headBack + bob + this.tilt.x*0.0 ; // nod: +deg = chin down
    const tiltDeg = this.tilt.x;
    const R = RC_RIG, piv = R.pivots;
    this.gRoot.setAttribute('transform', 'rotate('+sway.toFixed(3)+' '+piv.feet[0]+' '+piv.feet[1]+')');
    this.gBody.setAttribute('transform', 'translate(0 '+(1100*-chest).toFixed(2)+') scale(1 '+(1+chest).toFixed(4)+')');
    const stretch = 1 + 0.025*clamp(P.open,0,1);
    this.gHead.setAttribute('transform', 'rotate('+(tiltDeg + headRot*0.25).toFixed(3)+' '+piv.neck[0]+' '+piv.neck[1]+') translate(0 '+(headRot*2.2).toFixed(2)+') rotate('+(headRot*0.35).toFixed(3)+' 380 300) translate(0 '+(140*(1-stretch)).toFixed(2)+') scale(1 '+stretch.toFixed(4)+')');
    // arms
    let g = 0; if (this.gest) { const a = now - this.gest.t; if (a < .2) g = 5*ease(a/.2); else if (a < .45) g = 5 - 18*ease((a-.2)/.25); else if (a < .6) g = -13 + 1*ease((a-.45)/.15); else if (a < 1.3) g = -12; else if (a < 1.8) g = -12*(1-ease((a-1.3)/.5)); else this.gest = null; }
    this.gGest.setAttribute('transform', 'rotate('+g.toFixed(2)+' '+piv.gest[0]+' '+piv.gest[1]+')');
    this.gMic.setAttribute('transform', 'rotate('+(-this.micS.x).toFixed(2)+' '+piv.mic[0]+' '+piv.mic[1]+')');
    // --- eyes ---
    const headPos = [tiltDeg*3 + sway*4, headRot*3 + chest*400];
    const v = [(headPos[0]-this.prevHead[0])/dt, (headPos[1]-this.prevHead[1])/dt]; const acc = [(v[0]-this.prevHeadV[0])/dt, (v[1]-this.prevHeadV[1])/dt];
    this.prevHead = headPos; this.prevHeadV = v;
    if (now > this.saccadeAt) { const r = rnd(1,3), a = rnd(0, Math.PI*2); this.sacc = [r*Math.cos(a), r*Math.sin(a)]; this.saccadeAt = now + rnd(.8,2); }
    this.pupils.forEach((pp, i) => {
      const lim = pp.e.r - pp.e.pr*1.08 - 2;
      for (const [ax, s] of [[0, pp.x], [1, pp.y]]) { s.t = this.sacc[ax]; const f = clamp(-acc[ax]*0.004, -400, 400); for (let j = 0; j < sub; j++) { s.v += f*h; s.step(h); } }
      let dx = pp.x.x, dy = pp.y.x; const m = Math.hypot(dx, dy); if (m > lim) { dx *= lim/m; dy *= lim/m; pp.x.x = dx; pp.y.x = dy; }
      pp.g.setAttribute('transform', 'translate('+dx.toFixed(2)+' '+dy.toFixed(2)+')');
    });
    // blinks
    if (now > this.blinkAt) { this.blinkQ.push({ t: now }); if (Math.random() < .15) this.blinkQ.push({ t: now + .22 }); this.blinkAt = now + rnd(2.5,5); }
    if (Math.abs(acc[1]) > 2500 && !this.blinkQ.some(b => now - b.t < .5)) this.blinkQ.push({ t: now });
    let lid = 0; this.blinkQ = this.blinkQ.filter(b => { const a = now - b.t, sl = b.slow ? 2 : 1; if (a < 0) return true; if (a > .17*sl + .05) return false; lid = Math.max(lid, a < .05*sl ? ease(a/(.05*sl)) : a < .08*sl ? 1 : 1 - ease((a-.08*sl)/(.09*sl))); return true; });
    this.lids.forEach(L => { const e = L.e, cover = (2*e.r+8)*lid; L.g.setAttribute('transform', 'translate(0 '+(-(2*e.r+10) + cover).toFixed(2)+')'); });
    this.lowLids.forEach(L => L.g.setAttribute('transform', 'translate(0 '+(-L.e.r*0.08*P.cheek - 2).toFixed(2)+')'));
    // brows
    let bL = 0, bR = 0; this.browEv = this.browEv.filter(e => { if (e.t !== 'abs') return true; const a = now - e.at; if (a < 0) return true; const hold = e.hold || 0; if (a > .45 + hold) return false; const f = a < .15 ? ease(a/.15) : a < .15 + hold ? 1 : 1 - ease((a-.15-hold)/.3); bL = Math.max(bL, f*e.amp); bR = Math.max(bR, f*e.amp*0.8); return true; });
    const eyeH = 78; this.brows[0].setAttribute('transform', 'translate(0 '+(-0.1*eyeH*bL - 1.5*P.cheek).toFixed(2)+')'); this.brows[1].setAttribute('transform', 'translate(0 '+(-0.1*eyeH*bR - 1.5*P.cheek).toFixed(2)+') rotate('+(-3*bR).toFixed(2)+' 410 160)');
    this._drawFace(P);
    if (this.onframe) this.onframe({ now, clipT, shape, P });
  }
  _drawFace(P) {
    const jawOff = (P.open - OPEN_REF) * JAW_PER_OPEN;
    // mouth frame: corners of the concept grin, tilted like the art
    const L0 = [276,316], R0 = [476,281], cx = (L0[0]+R0[0])/2, cy = (L0[1]+R0[1])/2;
    const ang = Math.atan2(R0[1]-L0[1], R0[0]-L0[0]), ca = Math.cos(ang), sa = Math.sin(ang);
    const hw0 = Math.hypot(R0[0]-L0[0], R0[1]-L0[1]) / 2;
    const hw = hw0 * (0.74 + 0.32*P.wide) * (1 - 0.38*P.pucker);
    const pt = (u, v) => [cx + u*ca - v*sa, cy + u*sa + v*ca];
    const cornerUp = -(7 + 5*P.cheek) * (1 - 0.5*P.pucker) - 2;     // corners always turned up
    const sag = 13 * (1 - 0.6*P.pucker);                              // smile curve of the upper lip
    const depth = 5 + P.open * 100 * (1 - 0.2*P.pucker);              // lower lip below the upper lip centre
    const Lc = pt(-hw, cornerUp), Rc = pt(hw, cornerUp + 2);
    const U = pt(0, 2*sag - cornerUp*0) ;                               // quadratic control for the upper lip
    const lowY = sag + depth, roundness = 0.55 + 0.4*P.pucker;
    const c1 = pt(hw*roundness, lowY*1.28), c2 = pt(-hw*roundness*1.05, lowY*1.3);
    const f = n => n.toFixed(1);
    const upper = 'M'+f(Lc[0])+' '+f(Lc[1])+' Q'+f(U[0])+' '+f(U[1])+' '+f(Rc[0])+' '+f(Rc[1]);
    const lower = ' C'+f(c1[0])+' '+f(c1[1])+' '+f(c2[0])+' '+f(c2[1])+' '+f(Lc[0])+' '+f(Lc[1]);
    const mouth = upper + lower + 'Z';
    this.mInterior.setAttribute('d', mouth); this.mouthClipPath.setAttribute('d', mouth); this.mOutline.setAttribute('d', mouth);
    // upper teeth band follows the upper lip
    const th = Math.min(30, depth*0.62) * P.teeth;
    if (th > 0.5) { const U2 = pt(0, 2*sag + th*1.2), L2 = pt(-hw, cornerUp + th), R2 = pt(hw, cornerUp + 2 + th);
      this.mTeeth.setAttribute('d', upper + ' L'+f(R2[0])+' '+f(R2[1])+' Q'+f(U2[0])+' '+f(U2[1])+' '+f(L2[0])+' '+f(L2[1])+' Z'); } else this.mTeeth.setAttribute('d', '');
    const ty = sag + depth*(0.92 - 0.5*P.tongue), tc = pt(hw*0.08, ty), tr = hw*0.62;
    this.mTongue.setAttribute('d', depth > 12 ? 'M'+f(tc[0]-tr)+' '+f(tc[1]+40)+' Q'+f(tc[0]-tr)+' '+f(tc[1]-6)+' '+f(tc[0])+' '+f(tc[1]-10)+' Q'+f(tc[0]+tr)+' '+f(tc[1]-6)+' '+f(tc[0]+tr)+' '+f(tc[1]+40)+' Z' : '');
    // corner creases (dimples) – the grin
    const lc1 = pt(-hw-4, cornerUp-2), lc2 = pt(-hw-14, cornerUp-6), rc1 = pt(hw+3, cornerUp), rc2 = pt(hw+10, cornerUp+14);
    this.mCorners.setAttribute('d', 'M'+f(Lc[0])+' '+f(Lc[1])+' Q'+f(lc1[0])+' '+f(lc1[1])+' '+f(lc2[0])+' '+f(lc2[1])+' M'+f(Rc[0])+' '+f(Rc[1]-3)+' Q'+f(rc1[0]+4)+' '+f(rc1[1])+' '+f(rc2[0])+' '+f(rc2[1]));
    // jaw contour: chin follows the jaw, cheeks push up a touch, puff after B/P release
    const pts = this.jaw.map(([x,y], i) => { const w = this.jawW[i]; const side = Math.sin(Math.PI*w); const out = (x < 380 ? -1 : 1) * P.puff * 0.02 * 170 * side;
      return [x + out, y + w*jawOff - side*P.cheek*0.035*60]; });
    let d = 'M'+pts.map(p=>f(p[0])+' '+f(p[1])).join(' L');
    this.jawLine.setAttribute('d', d);
    const top = RC_RIG.cut.filter(c => c[0] > pts[0][0]-30 && c[0] < pts[pts.length-1][0]+30).slice().reverse();
    this.jawFill.setAttribute('d', d + ' L' + f(pts[pts.length-1][0]) + ' ' + f(this.cutAt(pts[pts.length-1][0]) - 6) + top.map(c => ' L'+c[0]+' '+f(c[1]-6)).join('') + ' L'+f(pts[0][0])+' '+f(this.cutAt(pts[0][0])-6)+' Z');
    // chin crease (moves with the jaw)
    const ch = 455 + (OPEN_REF*0+1)*jawOff*0.9;
    this.dimple.setAttribute('d', 'M292 '+f(ch-28)+' q10 12 4 28');
  }
}
if (typeof window !== 'undefined') window.RobertCane = RobertCane;
