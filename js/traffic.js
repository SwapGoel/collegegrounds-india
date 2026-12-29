// Cars and motorbikes in use. They keep left on the roads of the campus and on the main road outside, slow down for bends, wait for
// whoever is in the way and go round if there is room. On foot you can wave one down: the driver stops and waits for a while.
import * as T from '../vendor/three.module.js';import {carModel,driveModel,CAR,AT} from './car.js';import {MODELS} from './models.js';import {MOTO} from './street.js';import {shapes,AXIS,STEM,HUB,beamG,beamMat} from './twowheel.js';import {omat,glass,LOW} from './mat.js';
const PI=Math.PI,hyp=Math.hypot,clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,rnd=n=>Math.random()*n|0,arc=a=>Math.atan2(Math.sin(a),Math.cos(a)),pick=a=>a[rnd(a.length)];
// half width, half length, distance from the middle to the axles, how hard it pulls away, corner radius left and right
const KIND={car:{hw:.88,hl:1.92,f:CAR.front,r:-CAR.rear,acc:2.5,bend:[3.6,6.5],cols:['#e9ebec','#b9bfc3','#2a3038','#8c1f28','#27425f','#dcd6c8','#6f7478','#a9702f']},moto:{hw:.42,hl:1,f:.66,r:.62,acc:3.3,bend:[2.7,4.6],cols:['#8c1f28','#22282c','#27425f','#1f4f86','#a8a9a6','#2f6a45']}};
export const LINES={stop:['Haan bhai, bolo?','Kya hua? I am already late.','Need directions? Ask quickly.','Arre, careful! What is it?','Yes? The next class starts in five minutes.'],car:['Arre! Meri gaadi!','Oye! That is my car!','Guard bhaiya! Somebody took my car!'],moto:['Oye! Meri bike!','Arre, give my bike back!','Bhai, that is not funny. My bike!'],cycle:['Oye! Meri cycle!','Arre, my cycle! Chor!','Bhai, I need that cycle for my lab!'],ram:['Arre! Dekh ke chalao!','Oye, my bumper!','Who gave you a licence?']};
// ---- the lanes: every road in both directions, the main road in one. Ends without a way out are left away
function network(map,W,col){const N=new Map(),E=[],node=p=>{const k=p.join();let n=N.get(k);if(!n)N.set(k,n={x:p[0],z:p[1],out:[]});return n};
  for(const r of map.roads){if(!(r.in||r.pub)||r.w<4.5)continue;for(let i=1;i<r.p.length;i++){const a=node(r.p[i-1]),b=node(r.p[i]),L=hyp(b.x-a.x,b.z-a.z);if(L<.05)continue;const mk=(a,b)=>{const e={a,b,L,ux:(b.x-a.x)/L,uz:(b.z-a.z)/L,w:r.w,pub:!!r.pub,off:r.pub?1.55:r.w/4,car:null,moto:null};a.out.push(e);E.push(e);return e},e=mk(a,b);if(!r.pub){e.back=mk(b,a);e.back.back=e}}}
  // is there room? a lane may move a little to one side to pass something
  for(const e of E)for(const k in KIND){const h=KIND[k].hw;for(const d of[0,-.25,.2,-.5,-.8,.4]){const o=e.off+d;let ok=o<e.w/2-h+.25;for(let t=0;ok&&t<=e.L;t+=.8){const q={x:e.a.x+e.ux*t+e.uz*o,y:.06,z:e.a.z+e.uz*t-e.ux*o};if(col.resolve(q,h+.08,1.3,true)||W.find(q.x,q.z))ok=false}if(ok){e[k]=o;break}}}
  for(const k in KIND)for(let ch=true;ch;){ch=false;for(const e of E)if(e[k]!==null&&!e.b.out.some(o=>o[k]!==null&&o!==e.back)&&!(e.pub&&!e.b.out.length)){e[k]=null;ch=true}}
  return E}
export class Traffic{
  // needs: scene, W, map, col, P, me, crowd, life, falls, dogs, cars, cam, toast(text,ms), say(person,line,points), honk(d), hiss, points(n), mad(person,kind)
  constructor(o){Object.assign(this,o);this.E=network(this.map,this.W,this.col);this.list=[];this.mad=[];this.t=0;this.T=0;this.extra=[];
    this.net={car:this.E.filter(e=>e.car!==null),moto:this.E.filter(e=>e.moto!==null)};
    for(const[k,n]of[['car',LOW?2:4],['moto',LOW?3:6]])for(let i=0;i<n;i++){const p=this.crowd.add({show:false});if(!p)break;const v={k,K:KIND[k],i:this.list.length,p,c:pick(KIND[k].cols),x:0,z:0,yaw:0,v:0,s:0,lat:0,to:0,wait:0,held:0,stuck:0,ghost:0,off:0,path:[],spin:0,lean:0,steer:0,turn:0,rush:.86+Math.random()*.26,on:false};this.list.push(v);this._cast(v)}
    this._meshes()}
  _cast(v){const p=v.p;this.crowd.cast(p,Math.random()<.18?'prof':'student',Math.random()<.3?'f':'m');p.look.bag=v.k==='moto'&&p.look.bag;p.show=false;p.spd=0;p.prop=null}
  // ---- pictures: close ones have a cabin, clear glass, turning wheels and somebody inside, far ones are simple
  _meshes(){const n=k=>this.list.filter(v=>v.k===k).length,C=n('car')||1,B=n('moto')||1,im=(g,m,n,cast=true,tint=false)=>{const q=new T.InstancedMesh(g,m,n);q.frustumCulled=false;q.count=0;q.castShadow=cast;q.receiveShadow=cast;q.instanceMatrix.setUsage(T.DynamicDrawUsage);if(tint)q.setColorAt(0,new T.Color('#fff'));this.scene.add(q);return q},lamp=(g,n)=>im(g,new T.MeshBasicMaterial(),n,false,true),d=driveModel(),far=carModel(true),s=shapes().moto,beam=this.cars.beam;
    const near=LOW?carModel():d;this.M={cp:im(near.paint,omat,C,true,true),ct:im(near.trim,omat,C),fp:im(far.paint,omat,C,true,true),ft:im(far.trim,omat,C),blob:im(this.W.blobG,this.W.blob,C,false),ch:lamp(d.head,C),cl:lamp(d.tail,C),cb:im(beam.geometry,beam.material.clone(),C,false),
      mb:im(s.paint,omat,B,!LOW,true),mc:im(s.trim,omat,B,!LOW),mf:im(s.fpaint,omat,B,!LOW,true),mg:im(s.ftrim,omat,B,!LOW),mw:im(s.wheel,omat,B*2,!LOW),ml:im(MODELS.motorbike(),omat,B,!LOW,true),mh:lamp(new T.CylinderGeometry(.078,.078,.006,20).rotateX(PI/2).translate(0,.9,.609),B),mt:lamp(new T.BoxGeometry(.13,.05,.008).translate(0,.76,-.944),B),bb:im(beamG(),beamMat(),B,false)};
    if(!LOW)Object.assign(this.M,{cg:im(d.glass,glass('#1b2624',.26),C,false),cs:im(d.steer,omat,C,false),cw:im(d.wheel,omat,C*4)})}
  // ---- the way ahead: points about a metre apart, corners rounded off
  _put(v,x,z,e){const L=v.path,q=L.at(-1);if(!q)return void L.push({x,z,s:0,e});const d=hyp(x-q.x,z-q.z);if(d>.08)L.push({x,z,s:q.s+d,e})}
  _line(v,x,z,e){const q=v.path.at(-1),dx=x-q.x,dz=z-q.z,d=hyp(dx,dz);if(dx*e.ux+dz*e.uz<=.05)return;const n=Math.max(1,Math.ceil(d/1.1));for(let i=1;i<=n;i++)this._put(v,q.x+dx*i/n,q.z+dz*i/n,e)}
  _next(v,e){const L=e.b.out.filter(o=>o[v.k]!==null&&o!==e.back),A=L.map(o=>[o,Math.abs(Math.atan2(e.uz*o.ux-e.ux*o.uz,e.ux*o.ux+e.uz*o.uz))]);if(!A.length)return null;let B=A.filter(a=>a[1]<2);if(!B.length)B=A;let t=0;for(const a of B)t+=a[2]=a[1]<.5?2.6:1;let r=Math.random()*t;for(const a of B)if((r-=a[2])<=0)return a[0];return B[0][0]}
  _grow(v){const e=v.e,k=v.k,o=this._next(v,e),f=e[k],px=e.b.x+e.uz*f,pz=e.b.z-e.ux*f;if(!o){this._line(v,px,pz,e);v.end=true;return}
    const g=o[k],qx=o.a.x+o.uz*g,qz=o.a.z-o.ux*g,cr=e.ux*o.uz-e.uz*o.ux,th=Math.abs(Math.atan2(cr,e.ux*o.ux+e.uz*o.uz));
    if(th<.14){const m=Math.min(4,e.L*.45,o.L*.45);if(Math.abs(f-g)<.1)this._line(v,(px+qx)/2,(pz+qz)/2,e);else{this._line(v,px-e.ux*m,pz-e.uz*m,e);this._put(v,qx+o.ux*m,qz+o.uz*m,o)}}
    else{// where the two lanes meet, and how much of the corner is cut
      const t=((qx-px)*o.uz-(qz-pz)*o.ux)/cr,ix=px+e.ux*t,iz=pz+e.uz*t,R=th<.9?13:v.K.bend[cr<0?0:1],d=Math.min(R*Math.tan(Math.min(th,2.6)/2),e.L*.47,o.L*.47),ax=ix-e.ux*d,az=iz-e.uz*d,bx=ix+o.ux*d,bz=iz+o.uz*d,n=Math.max(3,Math.ceil(d*1.7));this._line(v,ax,az,e);
      for(let i=1;i<=n;i++){const u=i/n,w=1-u;this._put(v,w*w*ax+2*u*w*ix+u*u*bx,w*w*az+2*u*w*iz+u*u*bz,u<.5?e:o)}}
    v.e=o}
  _at(v,s,o){const L=v.path;let i=v.i0;if(L[i].s>s)i=0;while(i<L.length-2&&L[i+1].s<=s)i++;const a=L[i],b=L[i+1],d=b.s-a.s||1,t=(s-a.s)/d;o.ux=(b.x-a.x)/d;o.uz=(b.z-a.z)/d;o.x=a.x+(b.x-a.x)*t;o.z=a.z+(b.z-a.z)*t;o.e=b.e;o.i=i;return o}
  _top(v,e){return(e.pub?11.5:e.w>=7?8.2:e.w>=5?6.6:5)*(v.k==='moto'?1.14:1)*v.rush}
  // how fast a point of the way may be taken
  _lim(v,i){const L=v.path,p=L[i];if(p.k!==undefined)return p.k;const a=L[i-2],b=L[i+2];if(!a||!b)return this._top(v,p.e);const c=Math.abs(arc(Math.atan2(b.x-p.x,b.z-p.z)-Math.atan2(p.x-a.x,p.z-a.z)))/((b.s-a.s)/2);return p.k=Math.min(this._top(v,p.e),Math.max(2,Math.sqrt((v.k==='moto'?3.4:2.5)/Math.max(c,1e-3))))}
  // puts a vehicle on a road out of sight, or anywhere at the start
  spawn(v,far=true){const P=this.P,L=this.net[v.k],c=this.cam,fx=c?.matrixWorld?-c.matrixWorld.elements[8]:0,fz=c?.matrixWorld?-c.matrixWorld.elements[10]:0;for(let n=0;n<70;n++){const e=L[rnd(L.length)];if(Math.random()>e.L/22)continue;const t=Math.random()*e.L*.5,o=e[v.k],x=e.a.x+e.ux*t+e.uz*o,z=e.a.z+e.uz*t-e.ux*o,dx=x-P.x,dz=z-P.z,d=hyp(dx,dz);if(d>(far?185:130)||d<(far?(dx*fx+dz*fz>0?115:60):13))continue;if(this.list.some(q=>q!==v&&q.on&&hyp(q.x-x,q.z-z)<15))continue;
      Object.assign(v,{path:[],i0:0,e,end:false,s:v.K.r+.4,lat:0,to:0,wait:0,meet:0,held:0,stuck:0,ghost:0,jam:0,tight:0,dog:0,lean:0,steer:0,turn:0,w:0,on:true,fb:null,rise:0,lim:99});this._put(v,x,z,e);this._put(v,x+e.ux*1.2,z+e.uz*1.2,e);while(v.path.at(-1).s<60&&!v.end)this._grow(v);if(v.path.at(-1).s<14)continue;const f=this._at(v,v.s+v.K.f,A),r=this._at(v,v.s-v.K.r,B);v.x=(f.x+r.x)/2;v.z=(f.z+r.z)/2;v.yaw=Math.atan2(f.x-r.x,f.z-r.z);v.v=this._top(v,e)*.7;v.p.riding=true;return true}
    v.on=false;v.off=1.5;return false}
  start(){for(const v of this.list)this.spawn(v,false)}
  // ---- everything that can be in the way
  _things(){const O=this.O=[],P=this.P,add=(x,z,r,vx,vz,o)=>{O.push(Object.assign({x,z,r,vx,vz},o))},row=(q,vx,vz,o)=>{const s=Math.sin(q.yaw),c=Math.cos(q.yaw);for(const k of[-1.1,1.1])add(q.x+s*k,q.z+c*k,.95,vx,vz,o)};
    if(P.car)row(P,P.vx,P.vz,{you:1,veh:1});else if(Math.abs(P.y-.06)<1.2)add(P.x,P.z,P.bike?.5:.32,P.vx,P.vz,{you:1,veh:!!P.bike});
    for(const p of this.crowd.people)if(p!==this.me&&p.show&&!p.indoor&&!p.riding&&!p.spot?.i&&Math.abs(p.y-.06)<.7)add(p.x,p.z,p.down?.7:p.pose==='ride'?.5:.3,Math.sin(p.yaw)*p.spd,Math.cos(p.yaw)*p.spd,{p});
    for(const d of this.dogs.list)add(d.x,d.z,.35,0,0,{d});for(const c of this.cars.left)row(c,0,0,{});for(const b of this.W.bikes)if(b.visible&&b!==P.bike)add(b.position.x,b.position.z,.45,0,0,{});
    for(const v of this.list)if(v.on){const vx=Math.sin(v.yaw)*v.v,vz=Math.cos(v.yaw)*v.v,o={veh:1,v};if(v.fb)add(v.fb.position.x,v.fb.position.z,.7,0,0,o);else if(v.k==='car')row(v,vx,vz,o);else add(v.x,v.z,.75,vx,vz,o)}}
  // looks down its own way: how fast it may go (v.lim) and how far to the left or right it should pass (v.to)
  _look(v,dt){const K=v.K,D=K.hl+5+v.v*1.3+v.v*v.v/5,S=this.S??=[],stop=v.k==='car'?2.5:1.7;let n=0;for(let a=-K.hl-1;a<D;a+=1.4){this._at(v,v.s+a,S[n]??={});S[n++].a=a}const e=S[1].e,hw=e.w/2,off=e[v.k]??e.off,B=[];let lim=99,you=null;
    for(const o of this.O){if(o.v===v||v.ghost>0&&o.v)continue;const dx=o.x-v.x,dz=o.z-v.z,far=o.veh?D+30:D+5;if(dx*dx+dz*dz>far*far)continue;let b=null,bd=1e9;for(let i=0;i<n;i++){const q=S[i],d=(o.x-q.x)**2+(o.z-q.z)**2;if(d<bd){bd=d;b=q}}
      const ex=o.x-b.x,ez=o.z-b.z,a=b.a+ex*b.ux+ez*b.uz,l=ex*b.uz-ez*b.ux,al=o.vx*b.ux+o.vz*b.uz,sd=o.vx*b.uz-o.vz*b.ux,gap=a-K.hl-o.r;if(a<-K.hl-o.r-.2||gap>(al<-1&&o.veh?D+30:D)||Math.abs(l)>9)continue;
      const l1=l+clamp(sd,-3,3)*clamp(gap/Math.max(2.5,v.v-al),0,1.3),m=o.r+K.hw+(o.you&&!o.veh?.42:v.tight>0?.05:.24),q={lo:Math.min(l,l1)-m,hi:Math.max(l,l1)+m,gap,al,o};
      // somebody driving the same way at a good pace is followed, not passed
      if(o.veh&&al>1.2&&(al>v.top*.55||al>5)){if(gap>-K.hl&&q.lo<v.lat&&q.hi>v.lat)lim=Math.min(lim,Math.sqrt(al*al+5.4*Math.max(0,gap-1.4-v.v*.45)));continue}
      B.push(q);if(o.you&&q.lo<v.lat&&q.hi>v.lat&&gap>-1&&(!you||gap<you.gap))you=q}
    // the player on foot in the way: stop first, go round only after a while
    if(you&&!you.o.veh&&you.gap<16&&v.held<3.6)v.to=v.lat;
    else{const hi=hw-off-K.hw+(v.k==='moto'?.1:.3)+(v.tight>0?.45:0),lo=Math.min(0,-(hw+off-K.hw-.1)),free=c=>c>=lo-.001&&c<=hi+.001&&!B.some(q=>q.lo<c-.001&&q.hi>c+.001);let best=null,bs=1e9;for(const c of[0,...B.flatMap(q=>[q.lo,q.hi])]){if(!free(c))continue;const s=Math.abs(c)+.45*Math.abs(c-v.lat);if(s<bs){bs=s;best=c}}v.to=best??clamp(v.lat,lo,hi)}
    let by=null;for(const q of B){const cl=c=>q.lo<c-.002&&q.hi>c+.002;if(!cl(v.lat)&&!cl(v.to)){if(q.o.p&&q.gap<9&&q.gap>-K.hl*2&&Math.min(Math.abs(q.lo-v.to),Math.abs(q.hi-v.to))<.7)lim=Math.min(lim,5.2);continue}if(q.gap<-K.hl*1.2)continue;const br=Math.sqrt(Math.max(0,q.al)**2+5.6*Math.max(0,q.gap-stop));let c=br;
      if(!cl(v.to)){const w=v.to>v.lat?q.hi-v.lat:v.lat-q.lo,sl=v.v>4?.3:.62;if(q.gap-.3>w/sl)c=Math.max(br,q.gap>10?99:4.5);else c=Math.max(br,q.gap>.45?1.5:0)}
      if(c<lim){lim=c;by=q}}
    v.lim=lim;v.by=by;const held=v.v<.4&&lim<.6&&!(v.wait>0);if(held&&you){v.held+=dt;if(v.held>1.1&&!v.told){v.told=1;this.honk?.(v)}}else if(!you){v.held=0;v.told=0}
    // a dog in the way is honked at and gets up
    if(by?.o.d&&by.gap<4.5&&v.v<3){v.dog=(v.dog||0)+dt;if(v.dog>.9){v.dog=-2.5;if(hyp(v.x-this.P.x,v.z-this.P.z)<90)this.honk?.(v);this.dogs.shoo(by.o.d,v.yaw)}}else if(v.dog>0)v.dog=0;
    // behind somebody who waits for the player there is a queue; it only dissolves where nobody looks
    const ahead=by?.o.v;v.q=held&&!!ahead&&!(v.jam>45)&&(ahead.held>0||ahead.wait>0||ahead.meet>0||!!ahead.fb||!!ahead.q);
    if(v.tight>0)v.tight-=dt;if(held&&by&&!by.o.you){if(!v.q)v.stuck+=dt;v.jam=(v.jam||0)+dt;if(v.jam>5&&!(v.tight>0))v.tight=6;if(v.jam>14&&!this._seen(v)){v.on=false;v.off=1;v.jam=0;return}const f=hyp(v.x-this.P.x,v.z-this.P.z)>70;if(v.stuck>(ahead?(f?1.5:this._seen(v)?12:4.5):f?3:9)){v.stuck=0;v.ghost=4}}else{v.stuck=0;if(v.v>2)v.jam=0}}
  // can the player see it?
  _seen(v){const c=this.cam.position,e=this.cam.matrixWorld.elements,dx=v.x-c.x,dz=v.z-c.z,d=hyp(dx,dz);return d<9||d<150&&-(dx*e[8]+dz*e[10])/d>.25}
  // one step along the way
  _drive(v,dt){const K=v.K,P=this.P;while(!v.end&&v.path.at(-1).s-v.s<55)this._grow(v);if(v.i0>40){v.path.splice(0,v.i0-12);v.i0=12}
    const back=this._at(v,v.s-K.r,B);v.i0=Math.max(0,back.i-1);v.top=this._top(v,back.e);let t=Math.min(v.top,v.lim);const br=v.k==='car'?2.5:3.1,L=v.path;for(let i=back.i;i<L.length&&L[i].s<v.s+34;i++)t=Math.min(t,Math.sqrt(this._lim(v,i)**2+2*br*Math.max(0,L[i].s-v.s-1)));
    if(v.meet>0){const a=this._ahead(v);v.meet-=dt;if(a<.5||v.meet<=0||v.v<.25&&v.lim<.5){v.meet=0;v.wait=9}else t=Math.min(t,Math.max(1.5,Math.sqrt(6.4*Math.max(0,a-.4))))}
    if(v.wait>0){v.wait-=dt;t=0}const end=L.at(-1).s-K.f-.3;if(v.end&&v.s>=end-.5){v.on=false;v.off=.5;return}
    const v0=v.v;v.brake=t<v.v-.5;v.v=t>v.v?Math.min(t,v.v+K.acc*dt*(1-.5*v.v/v.top)):Math.max(t,v.v-(v.wait>0||t<v.v-3?7.5:4)*dt);if(v.v<.02)v.v=0;
    const s0=v.s,l0=v.lat,x0=v.x,z0=v.z,y0=v.yaw;v.s=Math.min(end,v.s+v.v*dt);const rate=v.v>4?.3*v.v:.62*v.v,m=clamp(v.to-v.lat,-rate*dt,rate*dt);v.lat+=m;v.ls=lerp(v.ls||0,dt>0?m/dt:0,Math.min(1,dt*6));
    const f=this._at(v,v.s+K.f,A),fx=f.x,fz=f.z,r=this._at(v,v.s-K.r,B),dx=fx-r.x,dz=fz-r.z,q=hyp(dx,dz)||1,yw=Math.atan2(dx,dz)+Math.atan2(v.ls,Math.max(2,v.v))*.9;v.x=(fx+r.x)/2+dz/q*v.lat;v.z=(fz+r.z)/2-dx/q*v.lat;
    const dy=arc(yw-v.yaw);v.yaw+=dy*Math.min(1,dt*(v.v>.3?11:0));
    // it never drives over somebody on foot or on a cycle
    if(!P.car&&v.v>0&&Math.abs(P.y-.06)<1.2){const g=this._gap(v,P.x,P.z),r=P.bike?.45:.3;if(g<r+.12&&((P.x-v.x)*Math.sin(v.yaw)+(P.z-v.z)*Math.cos(v.yaw))>-.2){v.s=s0;v.lat=l0;v.x=x0;v.z=z0;v.yaw=y0;v.v=0;v.ls=0}}
    const w=dt>0?arc(v.yaw-y0)/dt:0;v.w=lerp(v.w||0,w,Math.min(1,dt*8));v.lean=lerp(v.lean,v.k==='moto'?clamp(-v.w*v.v/9.8,-.5,.5):clamp(v.v*v.w*.0088,-.07,.07),Math.min(1,dt*6));v.turn=lerp(v.turn,clamp(v.w*(K.f+K.r)/Math.max(1.4,v.v),-.55,.55),Math.min(1,dt*9));v.dip=lerp(v.dip||0,clamp(-(v.v-v0)/Math.max(dt,.004)*.006,-.03,.045),Math.min(1,dt*7));v.spin+=v.v*dt/(v.k==='car'?CAR.r:MOTO.r)}
  // distance from a point to the outline of a vehicle
  _gap(v,x,z){const s=Math.sin(v.yaw),c=Math.cos(v.yaw),dx=x-v.x,dz=z-v.z;return hyp(Math.max(0,Math.abs(dx*s+dz*c)-v.K.hl),Math.max(0,Math.abs(dx*c-dz*s)-v.K.hw))}
  // keeps something round out of the cars (and, for people on foot, out of the motorbikes)
  push(q,r,cars=false){let hit=null;for(const v of this.list){if(!v.on||v.fb||cars&&v.k!=='car')continue;const dx=q.x-v.x,dz=q.z-v.z;if(dx*dx+dz*dz>16)continue;const s=Math.sin(v.yaw),c=Math.cos(v.yaw),u=dx*s+dz*c,l=dx*c-dz*s,K=v.K,U=clamp(u,-K.hl+.35,K.hl-.35),V=clamp(l,-K.hw+.35,K.hw-.35),R=r+(v.k==='car'?.35:.2);let a=u-U,b=l-V;const d=hyp(a,b);if(d>=R)continue;if(d<1e-4){a=0;b=l<0?-1:1;const k=K.hw+r-Math.abs(l);q.x+=c*b*k;q.z-=s*b*k}else{const k=(R-d)/d;a*=k;b*=k;q.x+=s*a+c*b;q.z+=c*a-s*b}hit=v}return hit}
  // cars that stand still are walked round
  still(){return this.list.filter(v=>v.on&&v.k==='car'&&v.v<.7)}
  // ---- waving one down and taking it
  near(x,z){let b=null,bs=1e9;const see=(o,k,X,Z,yaw,v,K)=>{const dx=x-X,dz=z-Z;if(dx*dx+dz*dz>300)return;const s=Math.sin(yaw),c=Math.cos(yaw),u=dx*s+dz*c,l=dx*c-dz*s,d=hyp(Math.max(0,Math.abs(u)-K.hl),Math.max(0,Math.abs(l)-K.hw)),go=v>.7;if(d>(go?(u>0?(k==='cycle'?10:13):4.5):1.5)||go&&Math.abs(l)>7.5)return;const q=d+(go?2:0);if(q<bs){bs=q;b={o,k,d,go,x:X,z:Z}}};
    for(const v of this.list)if(v.on&&!v.fb&&!v.p.down)see(v,v.k,v.x,v.z,v.yaw,v.v,v.K);for(const w of this.life.walk)if(w.cyc&&w.show&&!w.down&&!w.fb&&!w.route&&!(w.in>0))see(w,'cycle',w.x,w.z,w.yaw,w.spd,{hl:.9,hw:.35});return b}
  waiting(b){return b.o.meet>0||(b.k==='cycle'?b.o.stop>0:b.o.wait>0)}
  // how far it still is to the place beside the player
  _ahead(o){const P=this.P;return(P.x-o.x)*Math.sin(o.yaw)+(P.z-o.z)*Math.cos(o.yaw)-.3}
  stop(b){const p=b.k==='cycle'?b.o:b.o.p;b.o.meet=4;p.speak=1;setTimeout(()=>{p.speak=0},2600);this.hiss?.(.35,.12,b.k==='cycle'?2600:1300);this.say(p,pick(LINES.stop))}
  // the owner gets off (or out) on the free side; what you get is ready to be driven off
  take(b){const W=this.W,k=b.k,o=b.o,p=k==='cycle'?o:o.p,yaw=o.yaw,s=Math.sin(yaw),c=Math.cos(yaw),x=o.x,z=o.z,w=k==='car'?1.45:.85,u=k==='car'?-.2:-.1;let thing;
    const side=(this.P.x-x)*c-(this.P.z-z)*s<0?1:-1,at=l=>({x:x+c*l+s*u,y:.06,z:z-s*l+c*u}),ok=q=>!this.col.resolve({...q},.3)&&!W.find(q.x,q.z),q=[at(side*w),at(-side*w),at(side*w*1.5)].find(ok)||at(side*w);
    if(k==='car'){thing={x,z,yaw,c:o.c,put:null,ref:{on:true}};W.cars.push(thing)}else thing=W.wheels(k,x,z,yaw,k==='cycle'?o.col:o.c);thing.taken=1;this.extra.push(thing);
    if(k!=='cycle'){o.on=false;o.off=9+Math.random()*8;o.p=null}else{o.cyc=false;o.stop=o.meet=0}
    Object.assign(p,{x:q.x,y:.06,z:q.z,yaw:Math.atan2(x-q.x,z-q.z),pose:'stand',spd:0,lean:0,show:true,riding:false,mad:true,prop:null,helm:p.helm});this.mad.push({p,k,t:0,v:k==='cycle'?null:o});this._tidy();return thing}
  // vehicles that were taken and left far away disappear after a while
  _tidy(){const P=this.P,W=this.W;while(this.extra.length>5){const L=this.extra.filter(t=>t!==P.car&&t!==P.bike&&t!==this.cars.cur).map(t=>[hyp((t.position?.x??t.x)-P.x,(t.position?.z??t.z)-P.z),t]).sort((a,b)=>b[0]-a[0]);if(!L.length||L[0][0]<90)break;const t=L[0][1];this.extra.splice(this.extra.indexOf(t),1);if(t.position){W.bikes.splice(W.bikes.indexOf(t),1);this.scene.remove(t)}else{if(t.obj)this.scene.remove(t.obj);t.ref.on=false;this.col.drop(t.ref,t.x,t.z);W.cars.splice(W.cars.indexOf(t),1);this.cars.left=this.cars.left.filter(c=>c!==t)}}}
  // the owner runs after you, gives up, and then goes on foot; somebody far away gets the free vehicle
  _mad(dt){const P=this.P;for(const m of[...this.mad]){const p=m.p;m.t+=dt;if(p.down)continue;const dx=P.x-p.x,dz=P.z-p.z,d=hyp(dx,dz)||1,run=m.t>.7&&m.t<7.5&&d<70&&d>2.4;p.spd=lerp(p.spd,run?5.4:0,Math.min(1,dt*4));if(m.t>.35&&!m.said){m.said=1;p.speak=1;this.say(p,pick(LINES[m.k]),m.k)}if(m.t<8)p.yaw+=arc(Math.atan2(dx,dz)-p.yaw)*Math.min(1,dt*8);if(p.spd>.05){const q={x:p.x+Math.sin(p.yaw)*p.spd*dt,y:.06,z:p.z+Math.cos(p.yaw)*p.spd*dt};this.col.resolve(q,.3);p.x=q.x;p.z=q.z}p.pose=run||m.t<.7||p.spd>.3?'stand':'talk';
      if(m.t>10.5){this.mad.splice(this.mad.indexOf(m),1);p.speak=0;p.mad=false;p.helm=null;p.pose='stand';if(m.v)m.v.p=this.life.swap(p);else this.life.swap(p,true);if(m.v)this._cast(m.v)}}}
  // somebody drove into a car: it stops, and its driver has something to say
  rammed(v){v.v=0;v.wait=Math.max(v.wait,2.4)}
  // the engine that is heard: the nearest one, unless another comes clearly closer
  voice(){const c=this.cam.position,e=this.cam.matrixWorld.elements;let b=null,bd=44;for(const v of this.list)if(v.on&&!v.fb){const d=hyp(v.x-c.x,v.z-c.z,c.y)*(v===this.heard?.75:1);if(d<bd){bd=d;b=v}}this.heard=b;if(!b)return null;const dx=b.x-c.x,dz=b.z-c.z,d=hyp(dx,dz,c.y)||1,G=[0,5,9,14];let k=0;while(k<2&&b.v>G[k+1])k++;return{k:b.k,id:b.i,d,pan:(dx*e[0]+dz*e[2])/d,near:-(Math.sin(b.yaw)*dx+Math.cos(b.yaw)*dz)/d*b.v,f:b.v<.3?0:.12+.6*clamp((b.v-G[k]*.6)/(G[k+1]-G[k]*.6),0,1)}}
  // ---- once a frame. t: time of day, n: how dark it is
  update(dt,t,n){this.t+=dt;const P=this.P,quiet=t<5.4||t>23.2,cam=this.cam.position;if(dt>0){this._things();this._mad(dt);
      this.list.forEach((v,i)=>{const p=v.p;if(!v.on){if(p)p.riding=false;if(p&&p.show&&!p.mad)p.show=false;if((v.off-=dt)<0&&p&&!(quiet&&i%3))this.spawn(v);return}
        if(p.down){// knocked over: the rider picks the motorbike up again where it lies
          v.v=0;v.fb=p.fb||v.fb;if(v.fb)Object.assign(p.down.from,{x:v.fb.position.x,z:v.fb.position.z});return}
        if(v.fb){const f=v.fb,L=v.path;let b=0,bd=1e9;for(let j=0;j<L.length-1;j++){const d=hyp(L[j].x-f.position.x,L[j].z-f.position.z);if(d<bd){bd=d;b=j}}v.s=Math.max(L[0].s+v.K.r,L[b].s);v.i0=0;const q=this._at(v,v.s,A);v.lat=clamp((f.position.x-q.x)*q.uz-(f.position.z-q.z)*q.ux,-6,6);v.yaw=f.rotation.y;v.rise=f.rotation.z;v.fb=p.fb=null;v.v=0;v.wait=.8}
        v.rise=Math.abs(v.rise||0)<.02?0:v.rise*Math.exp(-dt*6);if(hyp(v.x-P.x,v.z-P.z)>250){v.on=false;v.off=.2+Math.random()*2;return}if(v.ghost>0)v.ghost-=dt;if((this.T+i)%3===0){this._look(v,dt*3);if(!v.on)return}this._drive(v,dt)});this.T++}
    this._draw(n,cam,dt)}
  _draw(n,cam,dt){const M=this.M,c={},put=(k,m,col)=>{const i=c[k]=(c[k]??-1)+1,q=M[k];q.setMatrixAt(i,m);if(col)q.setColorAt(i,col)},near=LOW?16:44,dark=n>0;
    for(const v of this.list){const p=v.p;if(!v.on||!p)continue;const f=v.fb,d=hyp(v.x-cam.x,v.z-cam.z,cam.y),y=.05;if(d>(LOW?190:420)){p.show=false;continue}C1.set(v.c);
      if(v.k==='car'){E1.set(v.dip||0,v.yaw,v.lean,'YXZ');M0.compose(V1.set(v.x,y,v.z),Q1.setFromEuler(E1),ONE);M1.compose(V1,Q1.setFromAxisAngle(UP,v.yaw),ONE);put('blob',M1);if(dark){put('ch',M0,C2.set('#fff0cf').multiplyScalar(2.6));put('cb',M1)}if(dark||v.brake||v.wait>0)put('cl',M0,C2.set('#ff2414').multiplyScalar(v.brake||v.wait>0?3.2:1.1));
        if(d<near){put('cp',M0,C1);put('ct',M0);if(M.cg){put('cg',M0);put('cs',M2.copy(M0).multiply(M3.makeTranslation(...CAR.wheel)).multiply(M3.makeRotationX(.45)).multiply(M3.makeRotationZ(-v.turn*3.4)));for(const[x,z]of AT)put('cw',M2.copy(M1).multiply(M3.makeTranslation(x,CAR.r,z)).multiply(M3.makeRotationY((x>0?0:PI)+(z>0?v.turn:0))).multiply(M3.makeRotationX(v.spin*(x>0?1:-1))))}}else{put('fp',M0,C1);put('ft',M0)}
        const s=Math.sin(v.yaw),k=Math.cos(v.yaw),[X,Z]=CAR.seat;Object.assign(p,{x:v.x+k*X+s*Z,y,z:v.z-s*X+k*Z,yaw:v.yaw,pose:'drive',spd:0,turn:-v.turn*3.4,show:!LOW&&d<near})}
      else{if(f){f.updateMatrix();M0.copy(f.matrix)}else{E1.set(0,v.yaw,v.lean+(v.rise||0),'YXZ');M0.compose(V1.set(v.x,y+.01,v.z),Q1.setFromEuler(E1),ONE);if(!p.down)Object.assign(p,{x:v.x,y:y+.01,z:v.z,yaw:v.yaw,pose:'moto',spd:v.v,lean:v.lean,turn:v.turn,show:true})}
        if(d<near){put('mb',M0,C1);put('mc',M0);M1.copy(M0).multiply(M2.compose(STEM,Q1.setFromAxisAngle(AXIS,f?.3:v.turn),ONE));put('mf',M1,C1);put('mg',M1);put('mw',M2.copy(M1).multiply(M3.makeTranslation(HUB.x,HUB.y,HUB.z)).multiply(M3.makeRotationX(v.spin)));put('mw',M2.copy(M0).multiply(M3.makeTranslation(0,MOTO.r,MOTO.rear)).multiply(M3.makeRotationX(v.spin)))}else put('ml',M0,C1);
        if(dark&&!f){put('mh',M0,C2.set('#fff0cf').multiplyScalar(2.6));put('bb',M1.compose(V1.set(v.x,y,v.z),Q1.setFromAxisAngle(UP,v.yaw),ONE))}if((dark||v.brake)&&!f)put('mt',M0,C2.set('#ff2414').multiplyScalar(v.brake?3.2:1.1))}}
    for(const k in M){const q=M[k],m=(c[k]??-1)+1;q.count=m;q.visible=m>0;if(m){q.instanceMatrix.needsUpdate=true;if(q.instanceColor)q.instanceColor.needsUpdate=true}}M.cb.material.opacity=n*.62;M.bb.material.opacity=n*.6}
}

const A={},B={},UP=new T.Vector3(0,1,0),ONE=new T.Vector3(1,1,1),V1=new T.Vector3(),Q1=new T.Quaternion(),E1=new T.Euler(),M0=new T.Matrix4(),M1=new T.Matrix4(),M2=new T.Matrix4(),M3=new T.Matrix4(),C1=new T.Color(),C2=new T.Color();
