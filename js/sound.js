// Vehicle sounds. The loops are cut from real recordings (all CC0, see LICENSES.txt); their pitch and loudness follow the
// rotors of the drone and the engine of the car.
const clamp=(v,a,b)=>v<a?a:v>b?b:v,smooth=(a,b,v)=>{v=clamp((v-a)/(b-a),0,1);return v*v*(3-2*v)};
export class Bank{
  constructor(ac,base='assets/sound/'){this.ac=ac;this.base=base;this.m={}}
  // the sound if it is there already; otherwise it starts loading and nothing is heard for a moment
  get(k){const e=this.m[k];if(e)return e.b;const q=this.m[k]={b:null};q.p=fetch(this.base+k+'.wav').then(r=>r.ok?r.arrayBuffer():Promise.reject(Error(k+' '+r.status))).then(b=>this.ac.decodeAudioData(b)).then(b=>{q.b=b}).catch(()=>{});return null}
  load(...k){return Promise.all(k.map(k=>{this.get(k);return this.m[k].p}))}}
const loop=(ac,b,to,at=0)=>{const s=ac.createBufferSource(),g=ac.createGain();s.buffer=b;s.loop=true;g.gain.value=0;s.connect(g).connect(to);s.start(0,at);return{s,g}};
// ---- a camera drone with four rotors: two copies of the hover recording, one for each side, each with its own unsteadiness
export class Rotors{
  constructor(ac,bank,out=ac.destination){Object.assign(this,{ac,bank,out,s:0,t:0,calm:0,n:null})}
  _start(b){const ac=this.ac,f=ac.createBiquadFilter(),g=ac.createGain();f.type='lowpass';f.Q.value=.4;f.frequency.value=900;f.connect(g).connect(this.out);const side=[-1,1].map(e=>{let to=f;if(ac.createStereoPanner){to=ac.createStereoPanner();to.pan.value=e*.4;to.connect(f)}const q=loop(ac,b,to,e>0?b.duration*.47:0);q.g.gain.value=.7;return q});return{f,g,side}}
  // go: in the air; v: speed over ground, up: climbing speed (m/s)
  update(dt,go,v=0,up=0){const ac=this.ac;if(!this.n){if(!go)return;const b=this.bank.get('hover');if(!b)return;this.n=this._start(b);this.n.g.gain.value=0}
    const n=this.n,now=ac.currentTime;this.t+=dt;this.s+=((go?1:0)-this.s)*(1-Math.exp(-dt*(go?3:3.6)));
    if(!go&&this.s<.03){n.g.gain.setTargetAtTime(0,now,.04);for(const q of n.side)q.s.stop(now+.3);this.n=null;this.s=0;return}
    // the motors work harder when climbing and when flying fast; in a steady hover the sound steps back
    const s=this.s,work=clamp(v/30,0,1.6)*.5+clamp(up/11,0,1.2)*.6,sink=clamp(-up/9,0,1);this.calm+=((work<.15?1:0)-this.calm)*(1-Math.exp(-dt*(work<.15?.35:2.5)));
    const r=(.3+.7*s)*(1+clamp(up,-10,13)*.0085+Math.min(v,64)*.0021);n.side.forEach((q,i)=>{const t=this.t,w=.0032*Math.sin(t*1.9+i*2.1)+.002*Math.sin(t*5.3+i*4.4)+sink*.011*Math.sin(t*(11+i*2.3));q.s.playbackRate.setTargetAtTime(r*(1+(i?.0022:-.0022)+w),now,.04)});
    n.f.frequency.setTargetAtTime(500+1700*s+1500*work,now,.08);n.g.gain.setTargetAtTime(s*s*(.05+.043*Math.min(1.5,work))*(1-.38*this.calm),now,.06)}}
// ---- a small petrol engine: starter, idle and revs. f: how often it fires per second (29 at idle), load: foot on the pedal
export const IDLE=28.4,REVS=172.8,FIRE={car:{pre:'',idle:IDLE,revs:REVS,lo:40,hi:84,wait:1.7,key:.12,cut:[420,5,1100],vol:[.055,.03,.0002],gain:1.15},
// the single cylinder of the motorbike fires about ten times a second at idle and seventy times when it is revved
moto:{pre:'moto-',idle:10.64,revs:36,lo:13,hi:23,wait:1.1,key:.2,cut:[1500,55,2600],vol:[.085,.045,.0011],gain:1.05}};
export class Engine{
  constructor(ac,bank,out=ac.destination,kind='car'){Object.assign(this,{ac,bank,out,n:null,on:false,wait:0,K:FIRE[kind]})}
  _start(a,b){const ac=this.ac,f=ac.createBiquadFilter(),g=ac.createGain();f.type='lowpass';f.Q.value=.5;f.frequency.value=600;g.gain.value=0;f.connect(g).connect(this.out);return{f,g,a:loop(ac,a,f),b:loop(ac,b,f)}}
  update(dt,on,f=this.K.idle,load=0){const ac=this.ac,B=this.bank,now=ac.currentTime,K=this.K,W=K.pre;
    if(!on){if(this.on&&this.n){const n=this.n;n.g.gain.setTargetAtTime(0,now,.09);for(const q of[n.a,n.b])q.s.stop(now+.8);this.key?.gain.setTargetAtTime(0,now,.06);this.n=this.key=null}this.on=false;return}
    if(!this.on){const s=B.get(W+'start');if(!s|!B.get(W+'idle')|!B.get(W+'revs'))return;this.on=true;const k=ac.createBufferSource(),g=ac.createGain(),l=ac.createBiquadFilter();l.type='lowpass';l.frequency.value=W?4200:1500;k.buffer=s;g.gain.value=K.key;k.connect(l).connect(g).connect(this.out);k.start();this.key=g;this.n=this._start(B.get(W+'idle'),B.get(W+'revs'));this.wait=K.wait}
    const n=this.n;if(load>.15&&this.wait>.25)this.wait=.25;this.wait-=dt;const run=this.wait<=0;if(run&&this.key){this.key.gain.setTargetAtTime(0,now,.35);this.key=null}
    const x=smooth(K.lo,K.hi,f),t=.045;n.a.s.playbackRate.setTargetAtTime(f/K.idle,now,t);n.b.s.playbackRate.setTargetAtTime(f/K.revs,now,t);n.a.g.gain.setTargetAtTime(Math.cos(x*Math.PI/2),now,t);n.b.g.gain.setTargetAtTime(Math.sin(x*Math.PI/2)*K.gain,now,t);
    n.f.frequency.setTargetAtTime(K.cut[0]+f*K.cut[1]+K.cut[2]*load,now,.07);n.g.gain.setTargetAtTime(run?K.vol[0]+K.vol[1]*load+K.vol[2]*f:0,now,run?.12:.05)}}
// ---- the nearest engine of somebody else: louder when it comes close, from the side it is on, a little higher while it approaches
export class Passing{
  constructor(ac,bank,out=ac.destination){Object.assign(this,{ac,bank,out,n:null,k:null})}
  // v: null or {k:'car'|'moto', d distance, pan -1..1, near speed towards you, f 0..1 how fast the engine turns}
  update(v){const ac=this.ac,now=ac.currentTime;if(this.n&&(!v||v.k!==this.k||v.id!==this.id)){const n=this.n;n.g.gain.setTargetAtTime(0,now,.12);for(const q of[n.a,n.b])q.s.stop(now+.9);this.n=null}
    if(!v)return;const K=FIRE[v.k];if(!this.n){const a=this.bank.get(K.pre+'idle'),b=this.bank.get(K.pre+'revs');if(!a||!b)return;const f=ac.createBiquadFilter(),g=ac.createGain();f.type='lowpass';f.Q.value=.4;f.frequency.value=1200;g.gain.value=0;let to=this.out,pan=null;if(ac.createStereoPanner){pan=ac.createStereoPanner();pan.connect(this.out);to=pan}f.connect(g).connect(to);this.n={f,g,pan,a:loop(ac,a,f),b:loop(ac,b,f)};this.k=v.k;this.id=v.id}
    const n=this.n,h=v.k==='moto'?58:112,f=(K.idle+(h-K.idle)*v.f)*(1+clamp(v.near,-14,14)/340),x=smooth(K.lo,K.hi,f),t=.06;n.a.s.playbackRate.setTargetAtTime(f/K.idle,now,t);n.b.s.playbackRate.setTargetAtTime(f/K.revs,now,t);n.a.g.gain.setTargetAtTime(Math.cos(x*Math.PI/2),now,t);n.b.g.gain.setTargetAtTime(Math.sin(x*Math.PI/2),now,t);n.pan?.pan.setTargetAtTime(clamp(v.pan,-1,1)*.7,now,.08);n.f.frequency.setTargetAtTime(3800/(1+v.d*.05),now,.08);n.g.gain.setTargetAtTime((v.k==='moto'?.1:.075)*Math.max(0,1/(1+(v.d/7)**1.6)-.035),now,.08)}}
