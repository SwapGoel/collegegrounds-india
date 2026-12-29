// Driving. Every parked car on campus can be driven off and left anywhere else. Up goes where the front points, down brakes and then
// backs up, left and right steer, Space is the handbrake, H the horn. People step aside, dogs run, and whatever is solid stops the car.
import * as T from '../vendor/three.module.js';import {carModel,driveModel,CAR,AT} from './car.js';import {IDLE} from './sound.js';import {partMat,omat,glass,LOW} from './mat.js';
const PI=Math.PI,clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,sm=t=>t*t*(3-2*t),less=(v,s)=>Math.abs(v)<=s?0:v-Math.sign(v)*s;
// circles that stand for the car's outline: how far to the left, how far ahead, radius
const BODY=[[.42,1.42,.46],[-.42,1.42,.46],[0,.6,.86],[0,-.6,.86],[.42,-1.42,.46],[-.42,-1.42,.46]];
const BASE=CAR.front-CAR.rear,TOP=[10.5,23],GRIP=[6,10.5],GEAR=[0,6.5,12,17.5,26],NEAR=LOW?16:46;   // soft ground first, tarmac second
export class Cars{
  // needs: scene, W, col, P (the player), me (the player's body), crowd, dogs, falls, ball, seated, audio(), tone, hiss, toast, say(person), moved()
  constructor(o){Object.assign(this,o);this.v=this.w=this.steer=this.gas=this.roll=this.pitch=this.rv=this.pv=this.acc=this.spin=this.dist=this.stall=this.shake=this.skid=this.rpm=this.honk=this.calm=this.told=this.kick=this.rub=this.gear=this.shift=this.load=0;this.y=.05;this.cur=null;this.left=this.W.cars.filter(c=>c.out);this.braking=this.backing=false;this.t=9;this.from=null;this.rides=0;
    const d=driveModel(),R=this.rig=new T.Group(),B=this.body=new T.Group(),mk=(g,m,p=B,cast=true)=>{const q=new T.Mesh(g,m);q.castShadow=cast;q.receiveShadow=true;p.add(q);return q},lamp=(g,c,k)=>{const q=mk(g,new T.MeshBasicMaterial({color:c}),B,false);q.material.color.multiplyScalar(k);q.receiveShadow=q.visible=false;return q};
    R.add(B);R.visible=false;this.paint=partMat({},true);this.solid=[mk(d.paint,this.paint),mk(d.trim,omat)];this.glass=mk(d.glass,glass('#1b2624',.24),B,false);
    const s=new T.Group();s.position.set(...CAR.wheel);s.rotation.x=.45;B.add(s);this.hub=mk(d.steer,omat,s,false);
    this.wheels=AT.map(([x,z])=>{const h=new T.Group();h.position.set(x,CAR.r,z);h.rotation.y=x>0?0:PI;R.add(h);return{h,w:mk(d.wheel,omat,h),s:x>0?1:-1,f:z>0}});
    this.head=lamp(d.head,'#fff0cf',2.6);this.tail=lamp(d.tail,'#ff2414',1);this.rev=lamp(d.rev,'#eef2ff',1.8);R.add(new T.Mesh(this.W.blobG,this.W.blob));
    // the light of the headlamps on the road
    const c=document.createElement('canvas');c.width=64;c.height=128;const x=c.getContext('2d'),im=x.createImageData(64,128);for(let j=0;j<128;j++)for(let i=0;i<64;i++){const u=((i+.5)/64-.5)*11,v=(j+.5)/128*21;let e=0;for(const l of[-.6,.6])e+=Math.exp(-(((u-l*1.4)/(v*.2+.45))**2));e*=sm(clamp(v/3.2,0,1))/(1+(v/6.5)**2)*(1-sm(clamp((v-14)/7,0,1)))*sm(clamp((5.5-Math.abs(u))/1.5,0,1));im.data[(j*64+i)*4+3]=255*clamp(e,0,1);for(let k=0;k<3;k++)im.data[(j*64+i)*4+k]=255}x.putImageData(im,0,0);
    const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;this.beam=new T.Mesh(new T.PlaneGeometry(11,21).rotateX(-PI/2).translate(0,.035,12.3),new T.MeshBasicMaterial({map:t,color:'#ffe6b8',transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-12,polygonOffsetUnits:-36}));this.beam.visible=false;R.add(this.beam);this.scene.add(R)}
  // ---- parked cars
  near(x,z){let b=null,bd=1.35;for(const c of this.W.cars){const dx=x-c.x,dz=z-c.z;if(Math.abs(dx)>3.4||Math.abs(dz)>3.4)continue;const s=Math.sin(c.yaw),k=Math.cos(c.yaw),u=clamp(dx*s+dz*k,-CAR.len,CAR.len),l=clamp(dx*k-dz*s,-CAR.wide,CAR.wide),X=c.x+s*u+k*l,Z=c.z+k*u-s*l,d=Math.hypot(X-x,Z-z);if(d<bd){bd=d;b={c,x:X,z:Z}}}return b}
  // takes a car out of the row it was parked in
  _lift(c){if(c.put){const m0=new T.Matrix4().makeScale(0,0,0);for(const[m,i]of c.put){m.setMatrixAt(i,m0);m.instanceMatrix.needsUpdate=true}c.put=null}if(c.obj)c.obj.visible=false;c.ref.on=false;this.col.drop(c.ref,c.x,c.z)}
  // a car left somewhere, while another one is driven, gets a simple body of its own
  _settle(c){if(!c.obj){const g=c.obj=new T.Group(),p=partMat({color:c.c},true),mk=(q,m)=>{const e=new T.Mesh(q,m);e.castShadow=e.receiveShadow=true;g.add(e);return e},n=carModel(),f=carModel(true);c.hi=[mk(n.paint,p),mk(n.trim,omat)];c.lo=[mk(f.paint,p),mk(f.trim,omat)];for(const e of c.lo)e.layers.enable(3);g.add(new T.Mesh(this.W.blobG,this.W.blob));this.scene.add(g)}c.obj.position.set(c.x,this.W.hard(c.x,c.z)?.05:.015,c.z);c.obj.rotation.y=c.yaw;c.obj.visible=true}
  // cars that stand somewhere people walk
  still(){return this.P.car&&Math.abs(this.v)<2.5?[...this.left,this.P]:this.left}
  // drives into somebody's car
  ram(v,e){const now=performance.now();this.traffic.rammed(v);if(now<(this.rams||0))return;this.rams=now+4500;this.shake=Math.min(.3,e*.03);this.hiss(.25,Math.min(.6,.15+e*.05),900);this.tone(95,.2,Math.min(.17,.04+e*.02),'sine',40);this.hitCar(v)}
  enter(c){const P=this.P;if(this.cur&&this.cur!==c)this._settle(this.cur);this._lift(c);this.left=this.left.filter(q=>q!==c);this.cur=c;P.car=c;this.from={x:P.x,z:P.z};this.t=0;P.x=c.x;P.z=c.z;P.y=.06;P.yaw=c.yaw;P.vx=P.vz=P.vy=0;P.on=true;P.busy=null;this.y=this.W.hard(c.x,c.z)?.05:.015;
    this.paint.color.set(c.c);this.rig.visible=true;for(const m of this.solid)m.layers.disable(3);this.v=this.w=this.steer=this.roll=this.pitch=this.rv=this.pv=this.stall=this.lock=this.acc=this.kick=this.rub=0;this._body(0);this.hiss(.12,.4,520);this.tone(88,.1,.12,'sine',48);setTimeout(()=>{if(P.car===c)this.tone(62,.4,.07,'sawtooth',118)},330);this.moved()}
  _park(){const P=this.P,c=P.car;c.x=P.x;c.z=P.z;c.yaw=P.yaw;c.ref={on:true};this.W.solidCar(c);this.left.push(c);P.car=null;P.vx=P.vz=this.v=this.w=0;for(const m of this.solid)m.layers.enable(3);this.moved()}
  leave(){if(this.P.car)this._park()}
  // the car stands still while the drone flies
  halt(){const P=this.P;if(P.car)P.vx=P.vz=this.v=this.w=this.acc=0}
  // the driver's door first (right), then the other side, then behind or in front
  exit(){const P=this.P,sy=Math.sin(P.yaw),cy=Math.cos(P.yaw),at=(l,u)=>({x:P.x+cy*l+sy*u,y:.06,z:P.z-sy*l+cy*u}),free=(q,r)=>!this.col.resolve({...q},r)&&!this.W.wet(q.x,q.z)&&!this.W.find(q.x,q.z)&&Math.abs(this.W.ground(q.x,q.z)-.06)<.25;
    for(const[l,u,l1,u1]of[[-1.38,-.2,-1.1,-.2],[1.38,-.2,1.1,-.2],[-1.38,-1.2,-1.1,-1.2],[1.38,-1.2,1.1,-1.2],[0,-2.5,0,-2.15],[0,2.5,0,2.15]]){const q=at(l,u);if(!free(at(l1,u1),.2)||!free(q,.3))continue;const s=at(...CAR.seat);this.from={x:s.x,z:s.z};this.t=0;this._park();P.x=q.x;P.z=q.z;P.y=.06;this.hiss(.12,.45,480);this.tone(80,.12,.13,'sine',44);return true}
    this.toast('No room to open a door here. Move the car a little.',2600);return false}
  horn(){this.honk=performance.now();const a=this.audio();if(!a)return;const t=a.currentTime,g=a.createGain(),f=a.createBiquadFilter();f.type='lowpass';f.frequency.value=2100;g.gain.setValueAtTime(.0001,t);g.gain.exponentialRampToValueAtTime(.075,t+.02);g.gain.setValueAtTime(.075,t+.3);g.gain.exponentialRampToValueAtTime(.0001,t+.42);f.connect(g).connect(a.destination);for(const h of[418,522]){const o=a.createOscillator();o.type='sawtooth';o.frequency.value=h;o.connect(f);o.start();o.stop(t+.45)}}
  // ---- one step at the wheel. ix, iz: stick or keys (up is -1), hand: handbrake
  drive(dt,ix,iz,hand){const P=this.P,W=this.W,soft=!W.hard(P.x,P.z),top=TOP[soft?0:1],grip=GRIP[soft?0:1],now=performance.now();this.stall=Math.max(0,this.stall-dt);const gas=this.stall>0?0:clamp(-iz*1.15,-1,1);let sy=Math.sin(P.yaw),cy=Math.cos(P.yaw),v=P.vx*sy+P.vz*cy;const l=P.vx*cy-P.vz*sy,v0=v;this.braking=hand||this.stall>.1;this.backing=false;
    if(hand)v=less(v,(soft?5:7.5)*dt);else if(this.stall>0)v=less(v,6*dt);
    else if(gas>.05){if(v<-.2){v=Math.min(0,v+10*dt);this.braking=true}else{const a=6.6*(gas-(v/top)**2);v+=Math.max(a,-3)*dt}}
    else if(gas<-.05){if(v>.35){v=Math.max(0,v+10.5*gas*dt);this.braking=true}else{v+=(6*gas-v)*Math.min(1,dt*1.5);this.backing=true}}
    else v=less(v*Math.exp(-dt*.2),.45*dt);
    this.gas=gas;this.steer+=(ix-this.steer)*Math.min(1,dt*(Math.abs(ix)>.05?6.5:9));
    // front wheels turn less the faster it goes; the car turns about its back axle
    const a=Math.abs(v),lock=Math.min(.58,Math.atan(grip*BASE/Math.max(1,a*a))),w=-v*Math.tan(this.steer*lock)/BASE*(hand&&a>4?1.75:1),ux=sy*v+cy*l,uz=cy*v-sy*l;P.yaw+=(w+this.kick)*dt;this.kick*=Math.exp(-dt*4.5);this.rub=Math.max(0,this.rub-dt);this.w=w;this.lock=this.steer*lock;
    sy=Math.sin(P.yaw);cy=Math.cos(P.yaw);const f=ux*sy+uz*cy,to=w*-CAR.rear;let g=ux*cy-uz*sy;g+=(to-g)*Math.min(1,dt*(hand?1.5:this.rub>0?2.2:soft?5:10));P.vx=sy*f+cy*g;P.vz=cy*f-sy*g;
    this.skid=soft?0:clamp((Math.abs(g-to)-1.3)/3+(hand&&a>3?.45:0)+(this.braking&&!hand&&a>9?.25:0)+(this.rub>0?.3*Math.min(1,a/7):0),0,1);
    // move in small steps, so that nothing is ever driven through
    const sp=Math.hypot(P.vx,P.vz),n=Math.max(1,Math.ceil(sp*dt/.2));let hit=0;for(let i=0;i<n;i++){const x=P.x,z=P.z,q=P.yaw;P.x+=P.vx*dt/n;P.z+=P.vz*dt/n;hit=Math.max(hit,this._walls(),this._walls());if(this._wet()){P.x=x;P.z=z;P.yaw=q;hit=Math.max(hit,Math.hypot(P.vx,P.vz));P.vx*=-.2;P.vz*=-.2;break}}
    P.x=clamp(P.x,-1080,1080);P.z=clamp(P.z,-1030,1030);if(hit>1.1){this.shake=Math.min(.32,hit*.03);if(now>this.told){this.told=now+240;this.hiss(.2,Math.min(.6,hit*.06),380+hit*22);this.tone(105,.18,Math.min(.17,hit*.025),'sine',40)}}
    this._others(dt,now);sy=Math.sin(P.yaw);cy=Math.cos(P.yaw);this.v=P.vx*sy+P.vz*cy;this.acc=lerp(this.acc,clamp((this.v-v0)/Math.max(dt,.004),-14,9),Math.min(1,dt*9));this.dist+=Math.abs(this.v)*dt;this.spin+=(hand?this.v*.25:this.v)*dt/CAR.r;this.y=lerp(this.y,soft?.015:.05,Math.min(1,dt*9));P.y=.06;P.vy=0;P.on=true;this.soft=soft;this._body(dt)}
  _walls(){const P=this.P;let hit=0;for(const[l,u,r]of BODY){const sy=Math.sin(P.yaw),cy=Math.cos(P.yaw),x=P.x+sy*u+cy*l,z=P.z+cy*u-sy*l,q={x,y:P.y,z},wall=this.col.resolve(q,r,1.35,true),other=this.traffic?.push(q,r,true);if(!wall&&!other)continue;if(other){const into=(P.vx-Math.sin(other.yaw)*other.v)*(other.x-P.x)+(P.vz-Math.cos(other.yaw)*other.v)*(other.z-P.z),e=into/(Math.hypot(other.x-P.x,other.z-P.z)||1);if(e>1.6)this.ram(other,e)}const dx=q.x-x,dz=q.z-z,d=Math.hypot(dx,dz);if(d<1e-5)continue;const nx=dx/d,nz=dz/d,into=-(P.vx*nx+P.vz*nz),arm=u*(nx*cy-nz*sy)-l*(nx*sy+nz*cy);P.x+=dx;P.z+=dz;P.yaw+=clamp(arm*d*.42,-.06,.06);this.rub=.18;
      // what is left of the speed runs along the wall, and the car swings round with it
      if(into>0){const k=1-Math.min(.45,into*.02);P.vx=(P.vx+nx*into*1.12)*k;P.vz=(P.vz+nz*into*1.12)*k;this.kick=clamp(this.kick+arm*into*.24,-1.9,1.9);hit=Math.max(hit,into)}}return hit}
  _wet(){const P=this.P,s=Math.sin(P.yaw),c=Math.cos(P.yaw);for(const u of[1.6,-1.6]){const x=P.x+s*u,z=P.z+c*u;if(this.W.wet(x,z)||Math.abs(this.W.ground(x,z)-.06)>.2)return true}return false}
  // people, dogs, cycles and the football in the way
  _others(dt,now){const P=this.P,sy=Math.sin(P.yaw),cy=Math.cos(P.yaw),v=P.vx*sy+P.vz*cy,sp=Math.hypot(P.vx,P.vz),at=(x,z,m)=>{const dx=x-P.x,dz=z-P.z;if(dx>3||dx<-3||dz>3||dz<-3)return null;const u=dx*sy+dz*cy,l=dx*cy-dz*sy;return Math.abs(u)<CAR.len+m&&Math.abs(l)<CAR.wide+m?[u,l,l<0?-1:1]:null};
    for(const p of this.crowd.people){if(p===this.me||!p.show||p.gone||p.indoor||p.pose==='drive'||p.spot?.i||Math.abs(p.y-P.y)>1.2)continue;const q=at(p.x,p.z,.25);if(!q)continue;const[u,l,s]=q,into=u*v>0;
      if(p.down||this.seated.has(p.pose)){// somebody sits or lies there: the car stops
        if(into&&Math.abs(u)>1.1&&Math.abs(l)<1.02){if(sp>4&&now>this.told){this.told=now+3500;this.shake=.1;this.toast('Good brakes. Somebody is right in front of you.',2200)}const k=Math.min(.12,CAR.len+.25-Math.abs(u))*Math.sign(u);P.x-=sy*k;P.z-=cy*k;P.vx=P.vz=0}continue}
      if(sp>3.4&&into&&now>this.calm){const k=Math.min(.6,5/sp),vx=P.vx*k+cy*s*2.1,vz=P.vz*k-sy*s*2.1,ride=p.pose==='ride'||p.pose==='moto',fell=this.falls.fall(p,{vx,vz,up:1.5,top:1.25,low:.5,back:true});if(fell&&ride){const o=p.fb=new T.Object3D();o.position.set(p.x,.06,p.z);this.falls.drop(o,vx*.8,vz*.8,p.yaw)}this._stop(3,now);this.say(p,fell?'car':'')}
      else{const k=(CAR.wide+.3-Math.abs(l))*Math.min(1,dt*9);p.x+=cy*s*k;p.z-=sy*s*k}}
    for(const d of this.dogs.list){if(d.mode==='tumble')continue;const q=at(d.x,d.z,.2);if(!q)continue;if(sp>3.2&&q[0]*v>0){const k=Math.min(.6,5/sp);this.dogs.hit(d,P.vx*k+cy*q[2]*2,P.vz*k-sy*q[2]*2);this._stop(4,now);this.hitDog(d,'car')}else{const k=(CAR.wide+.25-Math.abs(q[1]))*Math.min(1,dt*9);d.x+=cy*q[2]*k;d.z-=sy*q[2]*k;this.dogs.dodge(d,q[2])}}
    for(const b of this.W.bikes){if(!b.visible||Math.abs(b.rotation.z)>.3||sp<.5)continue;if(at(b.position.x,b.position.z,.22)){const k=Math.min(.7,6/sp);this.falls.drop(b,P.vx*k,P.vz*k,b.rotation.y);P.vx*=.92;P.vz*=.92;this.hiss(.15,.25,2600)}}
    const b=this.ball,q=b.y<1.3&&at(b.x,b.z,.22);if(q&&sp>.5){b.vx=P.vx*1.3+cy*q[2]*.8;b.vz=P.vz*1.3-sy*q[2]*.8;b.vy=Math.min(4.5,1+sp*.22);this.tone(160,.12,.12,'sine',60)}}
  // hard braking after an accident; the engine needs a moment
  _stop(to,now){const P=this.P,k=Math.min(1,to/Math.max(.1,Math.hypot(P.vx,P.vz)));P.vx*=k;P.vz*=k;this.stall=1;this.calm=now+600;this.shake=.16;this.hiss(.22,.45,420);this.tone(110,.2,.15,'sine',42)}
  // where the body, the wheels and the steering wheel are now; the body leans in bends and dips when braking
  _body(dt){const P=this.P,R=this.rig,B=this.body;R.position.set(P.x,this.y,P.z);R.rotation.y=P.yaw;const tr=clamp(this.v*this.w*.0088,-.075,.075),tp=clamp(-this.acc*.006,-.045,.06);this.rv+=((tr-this.roll)*70-this.rv*11)*dt;this.roll+=this.rv*dt;this.pv+=((tp-this.pitch)*80-this.pv*11)*dt;this.pitch+=this.pv*dt;const j=this.soft?Math.sin(this.dist*1.9)*.011*Math.min(1,Math.abs(this.v)/5):0;
    B.rotation.set(this.pitch+j*.5,0,this.roll+j*.6);B.position.y=j+Math.sin(performance.now()*.075)*.0006;for(const w of this.wheels){w.w.rotation.x=this.spin*w.s;if(w.f)w.h.rotation.y=(w.s>0?0:PI)-(this.lock||0)}this.hub.rotation.z=this.steer*2.1}
  // ---- once a frame: the driver's place, lamps and sounds. on: the game is running, n: how dark it is
  show(dt,on,n,first,cam){const P=this.P,me=this.me,c=P.car;this.t+=dt;this.shake*=Math.exp(-dt*7);
    for(const q of this.left)if(q.obj&&q!==this.cur){const d=Math.hypot(q.x-cam.x,q.z-cam.z),h=d<NEAR;for(const e of q.hi)e.visible=h;for(const e of q.lo)e.visible=!h}
    if(c){const[x,z]=CAR.seat,s=Math.sin(P.yaw),k=Math.cos(P.yaw);let X=P.x+k*x+s*z,Z=P.z-s*x+k*z;if(this.t<.42){const e=sm(this.t/.42);X=lerp(this.from.x,X,e);Z=lerp(this.from.z,Z,e)}Object.assign(me,{x:X,y:this.y,z:Z,yaw:P.yaw,pose:'drive',spd:0,air:false,lean:0,turn:this.steer*2.1})}
    else if(this.t<.36&&this.from&&!me.down){const e=sm(this.t/.36);me.x=lerp(this.from.x,me.x,e);me.z=lerp(this.from.z,me.z,e)}
    this.glass.visible=!(first&&c);const dark=!!c&&n>0,b=!!c&&this.braking;this.head.visible=this.beam.visible=dark;this.beam.material.opacity=n*.62;this.tail.visible=dark||b;this.tail.material.color.set('#ff2414').multiplyScalar(b?3.2:1.1);this.rev.visible=!!c&&this.backing;this._sound(dt,on&&!!c)}
  // the driver's eyes in the world
  eye(v){this.rig.updateMatrixWorld();return this.body.localToWorld(v.set(...CAR.eye))}
  // borrows one of the street lamps' lights for the road ahead
  light(b,n){const P=this.P;b.position.set(P.x+Math.sin(P.yaw)*8.5,1.15,P.z+Math.cos(P.yaw)*8.5);b.distance=19;b.intensity=n*17}
  // the engine turns as fast as the gear asks for; changing up takes the foot off the pedal for a moment
  _sound(dt,on){const a=this.audio();if(!a)return;const v=Math.abs(this.v);let k=0;while(k<3&&v>GEAR[k+1])k++;if(k>this.gear&&this.gas>.05)this.shift=.2;this.gear=k;this.shift-=dt;const lo=GEAR[k]*.6,r=clamp((v-lo)/(GEAR[k+1]-lo),0,1)*.9+(this.gas>.1&&v<1?.14:0),l=this.gas>.05&&this.shift<=0?.55+.45*clamp(this.gas,0,1):0;this.rpm+=(r-this.rpm)*Math.min(1,dt*6);this.load+=(l-this.load)*Math.min(1,dt*9);this.engine()?.update(dt,on,IDLE+100*this.rpm,this.load);
    // tyres and wind
    if(!this.air){if(!on)return;const n=a.createBufferSource(),f=a.createBiquadFilter(),g=a.createGain(),b=a.createBuffer(1,a.sampleRate*1.5|0,a.sampleRate),q=b.getChannelData(0);for(let i=0;i<q.length;i++)q[i]=Math.random()*2-1;n.buffer=b;n.loop=true;f.type='bandpass';f.Q.value=1.1;g.gain.value=0;n.connect(f).connect(g).connect(a.destination);n.start();this.air={f,g}}
    const t=a.currentTime;this.air.f.frequency.setTargetAtTime(this.skid>.08?1250:380,t,.05);this.air.g.gain.setTargetAtTime(on?this.skid*.13+Math.min(.022,v*.001):0,t,.05)}
}
