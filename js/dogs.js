// The campus street dogs. Two skeletons are reshaped into many different dogs (height, build, ears, tail, coat). Paws are planted
// by the gait, so nobody slides. Each dog has a home, a name and simple habits: doze, sniff about, follow friends, chase fast cycles.
import {Q} from './crowd.js';import {RW,XT} from './skin.js';
const {mul,eul,mix,rot,V}=Q,N=31,PAR=[-1,0,1,2,3,4,5,6,7,7,7,3,11,12,13,3,15,16,17,0,19,20,21,0,23,24,25,0,27,28,29],PI=Math.PI;
const LEGS=[[11,12,13,14,1],[15,16,17,18,1],[19,20,21,22,-1],[23,24,25,26,-1]];   // left front, right front, left hind, right hind; bend of the middle joint
const clamp=(v,a,b)=>v<a?a:v>b?b:v,lerp=(a,b,t)=>a+(b-a)*t,sm=t=>t*t*(3-2*t),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),rnd=(a,b)=>a+Math.random()*(b-a),pick=a=>a[Math.random()*a.length|0];
const q4=()=>new Float32Array([0,0,0,1]),G=Array.from({length:N},q4),P=new Float32Array(N*3),qa=q4(),qb=q4(),qw=q4(),qy=q4(),TG=new Float32Array(36);
// ---- who lives here. m: mesh, c/c2: coat and second colour, r: how much of the painted coat is replaced, p: how much second colour
const LOOK=[
  {n:'Sheru',m:'B',c:'#b98650',c2:'#eadfcb',r:1,p:.3},{n:'Kaalu',m:'B',c:'#2b2623',c2:'#d9d0c0',r:1,p:.16},{n:'Bhoora',m:'A',c:'#80552f',c2:'#e6dac4',r:1,p:.3},{n:'Moti',m:'A',c:'#dcc7a2',c2:'#f2ebdd',r:1,p:.35,fat:1.12},
  {n:'Laali',m:'B',c:'#a5602f',c2:'#ecdcc2',r:1,p:.36,s:.92},{n:'Tiger',m:'B',c:'#a77642',c2:'#2a221d',r:.35,p:0},{n:'Rocky',m:'A',c:'#fff',c2:'#fff',r:0,p:0},{n:'Rani',m:'B',c:'#e9e1d2',c2:'#b07b47',r:1,p:.5,s:.93},
  {n:'Jalebi',m:'A',c:'#c27a37',c2:'#f0e4cf',r:1,p:.34},{n:'Biscuit',m:'B',c:'#cfa771',c2:'#f0e6d5',r:1,p:.3},{n:'Golu',m:'A',c:'#5b3b26',c2:'#dccdb5',r:1,p:.3,fat:1.18},{n:'Simba',m:'B',c:'#c8974f',c2:'#8a5c30',r:1,p:.34},
  {n:'Bruno',m:'B',c:'#4d3222',c2:'#cdb999',r:1,p:.22},{n:'Coco',m:'A',c:'#6b4429',c2:'#efe5d3',r:1,p:.46},{n:'Chhotu',m:'A',c:'#b88a58',c2:'#f3ecdf',r:1,p:.4,s:.82},{n:'Sultan',m:'B',c:'#8d6238',c2:'#1f1a17',r:.8,p:.36,s:1.08}];
const MORE='Jimmy Tommy Chikoo Pista Kachori Tuffy Raja Gabbar Basanti Bhola Chutki Ginger Mishti Pepper Toffee Leo Jackie Bittu Nawab Rustam Pari Lucky Kulfi Laddoo Heera Raju Sona Zoro'.split(' ');
const hex=h=>{const n=parseInt(h.length===4?h.slice(1).replace(/./g,x=>x+x):h.slice(1),16);return[n>>16,n>>8&255,n&255].map(v=>{v/=255;return v<.04045?v/12.92:((v+.055)/1.055)**2.4})};
// joint offsets and scales for one dog's build
function build(rig,o){const b=new Float32Array(N*3),S=new Float32Array(N*3).fill(1),O=new Float32Array(N*3);for(let j=0;j<N;j++){const r=rig[j]||rig[j===4?5:9];for(let k=0;k<3;k++)b[j*3+k]=r[k]}if(!rig[10])b[30]=-b[27];
  const s=(j,x,y,z)=>{S[j*3]=x;S[j*3+1]=y;S[j*3+2]=z},A=o.m==='A',f=(o.fat||1)*(A?.88:.8);for(const j of[0,1,2,3])s(j,f,(j===1||j===2?A?.9:.84:A?.96:.92)*(o.fat?1.05:1),1.04);s(4,A?.84:.78,A?.92:.86,1);s(5,A?.82:.76,A?.92:.84,1);s(6,.9,.94,1);const h=o.hs||(A?.93:.94);s(7,h*.96,h,h);s(8,h*.94,h,h);const e=o.es||(A?.66:.92);s(9,e,e,e);s(10,e,e,e);
  const L=o.leg||(A?1.32:1.1),t=A?.95:.86;for(const g of LEGS){s(g[0],t,L,t);s(g[1],t,L,t);s(g[2],t,L,t)}for(let j=27;j<31;j++)s(j,A?.95:.6,A?1.02:.92,A?.95:.6);
  for(let j=1;j<N;j++){const p=PAR[j];for(let k=0;k<3;k++)O[j*3+k]=(b[j*3+k]-b[p*3+k])*S[p*3+k]}
  const Y=j=>O[j*3+1],Z=j=>O[j*3+2],legs=LEGS.map(g=>({j:g,bend:g[4],l1:Math.hypot(Y(g[1]),Z(g[1])),l2:Math.hypot(Y(g[2]),Z(g[2])),l3:Math.hypot(Y(g[3]),Z(g[3])),f1:Math.atan2(Z(g[1]),Y(g[1])),f2:Math.atan2(Z(g[2]),Y(g[2])),f3:Math.atan2(Z(g[3]),Y(g[3])),z:Z(g[1])+Z(g[2])+Z(g[3]),y:b[g[3]*3+1],h:-(Y(g[1])+Y(g[2])+Y(g[3]))}));
  let sy=0,sz=0;for(const j of[1,2,3,11]){sy+=Y(j);sz+=Z(j)}const hip=legs[2].h+legs[2].y,sho=legs[0].h+legs[0].y;
  return{A,b,S,O,legs,hip:hip*.965,sho:sho*.97,sy,sz,p0:Math.atan2(hip*.965+sy-sho*.97,sz),r:A?.146:.215,w:A?.082:.1,len:sz}}
// height of a shoulder above the ground and its distance ahead of the hips for a tilted, straight back
const shoulder=(B,py,p)=>[py+B.sy*Math.cos(p)-B.sz*Math.sin(p),B.sy*Math.sin(p)+B.sz*Math.cos(p)];
export class Dogs{
  constructor({W,col,crowd,P:player,low,sound}){Object.assign(this,{W,col,crowd,P:player,low,sound});this.list=[];this.M={};this.t=0;this.ready=false;
    for(const m of['A','B'])crowd.skins.add('dog'+m,{base:crowd.base,file:'dog'+m+(low?'s':''),tex:'dog'+m+(low?'s':''),kind:'dog',lods:low?3:4,cap:60}).then(M=>{this.M[m]=M;if(this.M.A&&this.M.B){this.settle();this.ready=true}}).catch(()=>{})}
  free(x,z,r=.35){if(this.W.find(x,z,.4))return false;const q={x,y:.06,z};return!this.col.resolve(q,r,.6)}
  near(x,z,r=6){for(let i=0;i<40;i++){const a=Math.random()*6.283,d=Math.sqrt(Math.random())*r*(1+i*.04),u=x+Math.sin(a)*d,v=z+Math.cos(a)*d;if(this.free(u,v))return[u,v]}return null}
  clear(ax,az,bx,bz){const d=Math.hypot(bx-ax,bz-az),n=Math.ceil(d/.35);for(let i=1;i<=n;i++){const x=ax+(bx-ax)*i/n,z=az+(bz-az)*i/n;if(!this.free(x,z,.22))return false}return true}
  add(look,x,z,r,o={}){const p=this.near(x,z,Math.min(r,5));if(!p)return null;const B=build(this.M[look.m].rig,{...look,...o});const s=(look.s||1)*(o.s||1)*(look.m==='A'?1.13:.8)*rnd(.96,1.04),c=hex(look.c),c2=hex(look.c2);
    const d={name:look.n,look,B,s,home:{x,z,r},x:p[0],z:p[1],y:.06,yaw:rnd(0,6.28),v:0,ph:Math.random(),mode:'rest',pose:pick(['sit','lie','curl','stand']),t:rnd(4,40),wag:0,tail:rnd(.55,1),ear:look.m==='A'?rnd(.2,.95):0,hx:0,hy:0,seed:Math.random()*9,X:new Float32Array(36),F:new Float32Array(36),fade:0,tint:new Float32Array([...c,0,look.r,look.p,Math.random(),0,...c2,0]),friend:0,roll:0,air:0,vy:0,...o.x};this.list.push(d);return d}
  // a dog or two outside every hostel, at the stalls, the gate, the gardens and grounds, the rest along the roads
  settle(){const W=this.W,H=[],at=(x,z,r,n=1)=>{for(let i=0;i<n;i++)H.push([x,z,r])},q=(o,u,v)=>[o.x+Math.cos(o.yaw)*u+Math.sin(o.yaw)*v,o.z-Math.sin(o.yaw)*u+Math.cos(o.yaw)*v];
    if(W.ram){at(...q(W.ram,2.6,3),4,2);at(...q(W.ram,-5.4,4.6),5)}at(...q(W.gate,5,6),8,2);for(const b of W.b)if(b.campus&&b.doors[0]){const d=b.doors[0];if(b.kind==='hostel')at(d.x+d.nx*7,d.z+d.nz*7,9);else if(/Library|Lecture|Activity|Heritage|Health/.test(b.name))at(d.x+d.nx*8,d.z+d.nz*8,10)}
    for(const s of W.stalls)if(!/Ramdhani/.test(s.name))at(s.x+Math.sin(s.yaw)*3,s.z+Math.cos(s.yaw)*3,7);at(W.pitch.x+24,W.pitch.z,14);at(W.theatre.x,W.theatre.z,12);if(W.benches[0])at(W.benches[0][0],W.benches[0][1],10,2);const max=this.low?26:44;
    for(let i=H.length-1;i>4;i--){const j=5+(Math.random()*(i-4)|0);[H[i],H[j]]=[H[j],H[i]]}while(H.length<max){const n=pick(W.nodes);at(n.x,n.z,14)}
    let i=0;for(const[x,z,r]of H.slice(0,max-4)){const base=LOOK[i%LOOK.length],l=i<LOOK.length?base:{...base,n:MORE[(i-LOOK.length)%MORE.length],s:(base.s||1)*rnd(.9,1.08)};this.add(l,x,z,r);i++}
    // a mother with three puppies near a hostel door
    const h=W.b.find(b=>/Jasper/.test(b.name))||W.b.find(b=>b.kind==='hostel'),d=h.doors[0],mum=this.add({n:'Mithi',m:'B',c:'#c9a06a',c2:'#f1e8d8',r:1,p:.36,s:.92},d.x+d.nx*9,d.z+d.nz*9,4,{x:{mum:1,pose:'side',t:60}});if(mum)for(const[n,c]of[['Pinku','#b88a55'],['Tinku','#3a2f29'],['Minku','#e2d3b8']])this.add({n,m:'A',c,c2:'#f3ecdf',r:1,p:.38},mum.x,mum.z,3,{s:.5,leg:.98,hs:1.3,es:.95,fat:1.25,x:{pup:mum,tail:.7,pose:'curl',t:rnd(3,12)}})}
  // ---- minds
  goal(d,x,z,run,next){d.mode='go';d.gx=x;d.gz=z;d.run=run;d.next=next;d.stuck=0;d.pose='stand'}
  wander(d){const h=d.home;if(d.pup){h.x=d.pup.x;h.z=d.pup.z}for(let i=0;i<7;i++){const a=Math.random()*6.283,r=Math.sqrt(Math.random())*h.r,x=h.x+Math.sin(a)*r,z=h.z+Math.cos(a)*r;if(Math.hypot(x-d.x,z-d.z)>1.2&&this.free(x,z)&&this.clear(d.x,d.z,x,z)){this.goal(d,x,z,Math.random()<(d.pup?.5:.22)?rnd(2.2,2.9):rnd(.85,1.2),Math.random()<.55?'sniff':'rest');return}}this.rest(d)}
  rest(d,night=this.night){d.mode='rest';d.pose=night&&Math.random()<.75?pick(['curl','side','curl']):pick(d.pup?['curl','sit','sit','lie']:['sit','lie','lie','curl','stand','side']);d.t=rnd(8,d.pup?20:46)*(night?1.8:1)}
  pet(d){d.mode='happy';d.t=2.6;d.pose='stand';d.wag=1;d.friend=rnd(25,34);d.calm=1;this.sound?.('whine',.5,d.s)}
  bark(d,n=2){if((d.bt||0)>this.t)return;d.bt=this.t+1.2;d.bk=n;d.bn=0}
  // knocked over: rolls away, yelps, gets up and runs off
  hit(d,vx,vz){if(d.mode==='tumble')return;d.mode='tumble';d.t=0;d.tv=[vx*.75,vz*.75];d.vy=1.6+Math.min(2,Math.hypot(vx,vz)*.12);d.air=.02;d.spin=(Math.random()<.5?-1:1)*(1+(Math.hypot(vx,vz)>9));d.friend=0;d.pose='side';this.sound?.('yelp',1,d.s)}
  flee(d){const P=this.P,a=Math.atan2(d.x-P.x,d.z-P.z);for(const k of[0,.7,-.7,1.4,-1.4,2.2]){const x=d.x+Math.sin(a+k)*14,z=d.z+Math.cos(a+k)*14;if(this.free(x,z)){this.goal(d,x,z,6.4,'home');return}}this.rest(d)}
  // out of the way of a car, to the side it is on already
  dodge(d,s){for(const k of[0,.45,-.45,.9,-.9]){const a=this.P.yaw+s*(1.4+k),x=d.x+Math.sin(a)*6,z=d.z+Math.cos(a)*6;if(this.free(x,z)){this.goal(d,x,z,6.4,'home');d.friend=0;return}}this.flee(d)}
  // gets up and walks out of the way of a vehicle that comes from (x,z) in direction yaw; a friend or a dog on the run minds itself
  shoo(d,yaw,run=1.7){if(d.mode==='tumble'||d.mode==='chase'||d.mode==='go'&&d.next==='home')return;const s=Math.sin(yaw),c=Math.cos(yaw);let b=null,bs=1e9;for(const l of[3.2,-3.2,4.6,-4.6])for(const u of[1,-1.5]){const x=d.x+c*l+s*u,z=d.z-s*l+c*u;if(!this.free(x,z)||!this.clear(d.x,d.z,x,z))continue;const e=Math.abs(l)+Math.abs(u)*.2+(d.side&&Math.sign(l)!==d.side?1:0);if(e<bs){bs=e;b=[x,z,Math.sign(l)]}}if(!b)return;d.friend=0;this.goal(d,b[0],b[1],run,'home');return true}
  close(r=1.8){let b=null,bd=r;for(const d of this.list){if(d.mode==='tumble')continue;const e=Math.hypot(d.x-this.P.x,d.z-this.P.z);if(e<bd){bd=e;b=d}}return b}
  touch(x,z,r){for(const d of this.list)if(d.mode!=='tumble'&&Math.hypot(d.x-x,d.z-z)<r)return d;return null}
  think(d,dt){const P=this.P,sp=Math.hypot(P.vx||0,P.vz||0),px=P.x-d.x,pz=P.z-d.z,pd=Math.hypot(px,pz),up=Math.abs(P.y-d.y)<1.2&&!this.indoors;let want=0;d.t-=dt;d.friend=Math.max(0,d.friend-dt);
    if(d.mode==='tumble'){d.t+=2*dt;d.vy-=11*dt;d.air=Math.max(0,d.air+d.vy*dt);if(!d.air&&d.vy<0){d.vy=d.vy<-1.6?-d.vy*.3:0;d.tv[0]*=.55;d.tv[1]*=.55}const f=Math.exp(-dt*(d.air?.2:4));d.tv[0]*=f;d.tv[1]*=f;d.x+=d.tv[0]*dt;d.z+=d.tv[1]*dt;this.col.resolve(d,.2,.5);d.roll=d.spin*6.283*sm(clamp(d.t/.62,0,1));d.v=0;if(d.t>1.25){d.roll=d.air=0;d.F.set(d.X);this.flee(d)}return}
    const car=P.car&&this.cars;if(car&&Math.abs(car.v)>1.4&&pd<34&&d.mode!=='chase'&&!(d.mode==='go'&&d.next==='home')){const s=Math.sin(P.yaw),c=Math.cos(P.yaw),u=-(px*s+pz*c)*Math.sign(car.v),l=pz*s-px*c;if(u>-1.5&&u<5+Math.abs(car.v)*1.15&&Math.abs(l)<2.2)this.dodge(d,l<0?-1:1)}
    if(d.mode==='rest'){if(up&&pd<3.2&&!d.pup&&d.pose!=='side'&&d.pose!=='curl'){d.wag=Math.max(d.wag,.55)}if(d.t<0){if(d.pose==='sit'&&Math.random()<.2&&!d.scr){d.pose='scratch';d.t=rnd(2.5,4.5);d.scr=1}else{d.scr=0;this.wander(d)}}
      if(up&&pd<1&&sp>1.2&&d.pose!=='stand'&&Math.random()<dt*3){const x=d.x-px/pd*1.6,z=d.z-pz/pd*1.6;if(this.free(x,z))this.goal(d,x,z,1.5,'rest')}}
    else if(d.mode==='sniff'){d.pose='sniff';want=.35;d.yaw+=Math.sin(this.t*.9+d.seed)*dt*.5;if(d.t<0)this.rest(d)}
    else if(d.mode==='happy'){d.wag=1;const a=Math.atan2(px,pz);d.yaw+=wrap(a-d.yaw)*Math.min(1,dt*5);if(d.t<0)d.mode='follow'}
    else if(d.mode==='follow'){d.wag=Math.max(d.wag,.5);const bk=P.car?3.4:.6,sd=P.car?1.5:.9,run=clamp((pd-1.5)*1.7,0,7.6);want=pd<(P.car?4:1.7)?0:run;if(want)this.steer(d,P.x-Math.sin(P.yaw)*bk+Math.cos(P.yaw)*sd,P.z-Math.cos(P.yaw)*bk-Math.sin(P.yaw)*sd,dt);d.pose=!want&&(d.still=(d.still||0)+dt)>2.4?'sit':'stand';if(want)d.still=0;if(d.friend<=0||pd>45||d.stuck>2.5){d.mode='rest';d.pose='sit';d.t=rnd(4,8);d.stuck=0}}
    else if(d.mode==='chase'){want=7.7;const bk=P.car?3.6:0;this.steer(d,P.x-Math.sin(P.yaw)*bk,P.z-Math.cos(P.yaw)*bk,dt);if(Math.random()<dt*1.6)this.bark(d,1);if(d.t<0||pd>16||!P.bike&&!P.car||P.car&&sp<2.5||d.stuck>.8){this.goal(d,d.home.x,d.home.z,2.2,'rest');d.cool=this.t+40}}
    else if(d.mode==='go'){want=d.run;const g=Math.hypot(d.gx-d.x,d.gz-d.z);this.steer(d,d.gx,d.gz,dt);if(g<.35||d.stuck>1){if(d.next==='sniff'&&g<.5){d.mode='sniff';d.t=rnd(3,7)}else if(d.next==='home'){d.mode='rest';d.pose='stand';d.t=rnd(3,7)}else this.rest(d)}else if(g<1)want=Math.min(want,.5+g*1.6)}
    // a cycle going past at speed is worth a chase
    if((P.bike&&sp>8.5||P.car&&sp>6)&&pd<9&&!this.night&&(d.cool||0)<this.t&&(d.mode==='rest'||d.mode==='sniff'||d.mode==='go')&&!d.pup&&!d.mum&&d.pose!=='side'){d.cool=this.t+25;if(Math.random()<.4){d.mode='chase';d.t=rnd(3,5.5);d.pose='stand';this.bark(d,3)}}
    d.v+=(want-d.v)*Math.min(1,dt*(want>d.v?3.4:6));if(d.v<.03)d.v=0;
    if(d.v){const ox=d.x,oz=d.z;d.x+=Math.sin(d.yaw)*d.v*dt;d.z+=Math.cos(d.yaw)*d.v*dt;if(this.col.resolve(d,.22,.5)&&Math.hypot(d.x-ox,d.z-oz)<d.v*dt*.5)d.stuck=(d.stuck||0)+dt*1.6;else d.stuck=Math.max(0,(d.stuck||0)-dt);if((d.dc=(d.dc||0)-dt)<0){d.dc=.12;d.inb=this.W.find(d.x,d.z)}if(d.inb){d.x=d.sx??ox;d.z=d.sz??oz;d.inb=null;d.v=0;d.stuck=2.6}else if(d.dc>.1){d.sx=ox;d.sz=oz}}}
  steer(d,x,z,dt){const a=wrap(Math.atan2(x-d.x,z-d.z)-d.yaw);d.yaw+=clamp(a,-1,1)*Math.min(1,dt*(d.v>3?4.5:5.5));d.turn=lerp(d.turn||0,clamp(a,-.7,.7),Math.min(1,dt*6))}
  // ---- one frame, called while the crowd is writing its own rows
  update(dt,cx,cy,cz,cam,fr,sph,indoors,night){if(!this.ready)return;this.t+=dt;this.indoors=indoors;this.night=night;const P=this.P,S=this.crowd.skins;
    for(const d of this.list){const pd=Math.hypot(d.x-P.x,d.z-P.z);if(pd<130)this.think(d,dt);const dx=d.x-cx,dz=d.z-cz,ds=Math.sqrt(dx*dx+dz*dz+(d.y-cy)**2*2);
      if(d.bk>0&&(d.bw=(d.bw||0)-dt)<0){d.bk--;d.bw=rnd(.24,.42);d.bn=.16;if(pd<70)this.sound?.('bark',clamp(1.25-pd/48,.06,1),d.s)}d.bn=Math.max(0,(d.bn||0)-dt);
      if(ds>(this.low?70:120)){d.off=1;continue}if(ds>14){sph.center.set(d.x,.4,d.z);if(!fr.intersectsSphere(sph)){d.off=1;continue}}
      const L=this.low?[-1,9,24]:[6,15,36],lod=ds<L[0]?0:ds<L[1]?1:ds<L[2]?2:3,o=S.row(this.M[d.look.m],this.low?Math.max(0,lod-1):lod);if(o<0)continue;this.pose(d,dt,pd);d.off=0;this.write(d,o,S.data)}}
  // target numbers for the current activity: 0 hip height, 1 hip z, 2 pitch, 3 roll, 4 back bend sideways, 5 back arch, 6 neck, 7 head, 8 head turn, 9 head tilt, 10 tail up, 11 ears back, 12 mouth, 13 legs follow the body, 16.. paw y,z, foot angle, toe angle
  pose(d,dt,pd){const B=d.B,L=B.legs,T=TG,t=this.t+d.seed*7,s=Math.sin,X=d.X;T.fill(0);const leg=(i,y,z,f=0,toe=0)=>{const k=16+i*4;T[k]=L[i].y+y;T[k+1]=z;T[k+2]=L[i].f3+f;T[k+3]=toe};
    const v=d.v/d.s,go=v>.12,key=go?(d.pose==='sniff'?'sniffgo':'go'):d.pose,P=this.P;let look=0,lookp=0;
    if(key!==d.key){d.F.set(d.key&&!d.off?X:TG);d.fade=d.key&&!d.off?1:0;d.fs=key==='go'||d.key==='go'?3.4:2.2;d.key=key}
    T[0]=B.hip;T[2]=B.p0;T[10]=d.tail;T[12]=this.hot&&!go?.22+s(t*17)*.05:0;
    if(go){const Λ=.42+.29*v,f=v/Λ;d.ph=(d.ph+f*dt)%1;const w=clamp((v-1.3)/.9,0,1),r=clamp((v-3.6)/1.8,0,1),duty=lerp(lerp(.64,.44,w),.27,r),A=Λ*duty/2,lift=(.05+.02*v)*(B.A?1:1.25),off=[lerp(lerp(.25,.5,w),.56,r),lerp(lerp(.75,1,w),.7,r),0,lerp(.5,.13,r)];
      for(let i=0;i<4;i++){const e=(d.ph+off[i]+1)%1,l=L[i],a=Math.min(A,l.h*.78);if(e<duty){const z=a*(1-2*e/duty);leg(i,0,l.z+z,z>0?0:-z*(i<2?.5:1.4)*-1*.6,z<-a*.55?-(z+a*.55)*2.2*0:0)}else{const k=(e-duty)/(1-duty),u=s(PI*k);leg(i,lift*u,l.z-a+2*a*sm(k),(i<2?1.25:.75)*u*(1-k*.45),.5*u)}}
      const c=d.ph*2*PI;T[0]+=lerp(-.006,s(c*2)*.012,w)*(1-r)+r*s(c+.6)*.03-r*.02;T[2]+=r*s(c+2.2)*.1;T[5]=r*s(c+.4)*.2;T[4]=-(d.turn||0)*.16+(1-r)*s(c)*.035;T[6]=lerp(-.12+s(c*2)*.03,.14,Math.max(w*.6,r));T[7]=lerp(.05,-.1,r);T[8]=(d.turn||0)*.4;T[10]=lerp(d.tail,.45,r);T[11]=r*.8;T[12]=v>2.4?.3+s(t*15)*.05:0;
      if(d.mode==='go'&&d.next==='home')T[10]=.05,T[11]=1;if(d.pose==='sniff'){T[6]=1.02;T[7]=.42+s(t*8)*.05;T[8]=s(t*1.1)*.4;T[2]+=.06;T[0]-=.01}}
    else{for(let i=0;i<4;i++)leg(i,0,L[i].z);const br=s(t*2.1)*.004;
      switch(d.pose){
        case'sit':case'scratch':{const p=-.66;const y=Math.max(B.hip*.33,B.sho*.985-shoulder(B,0,p)[0]);const sh=shoulder(B,y,p);T[0]=y;T[1]=-B.len*.1;T[2]=p;for(const i of[0,1])leg(i,0,sh[1]-B.len*.1-B.sz+.012,.06);for(const i of[2,3])leg(i,0,-B.len*.1+L[i].l1*.52,-1.28,.1);T[6]=.3;T[7]=.26;T[10]=d.tail*.25;T[5]=.05;
          if(d.pose==='scratch'){T[4]=.12;T[8]=.5;T[9]=.55;T[7]=.45;leg(2,B.sho*.62+s(t*42)*.018,B.len*.52+s(t*42)*.02,-.55,.3)}break}
        case'lie':{const y=B.r+br;T[0]=y;T[2]=B.A?-.04:.02;for(const i of[0,1])leg(i,0,L[i].l1*.35+L[i].l3+.03,-1.42);for(const i of[2,3])leg(i,0,L[i].l1*.5,-1.42);T[6]=-.1;T[7]=.1;T[10]=.05;break}
        case'curl':{T[0]=B.r*.8+br;T[2]=.03;T[3]=.3;T[4]=.5;T[5]=-.03;T[6]=1.25;T[7]=.5;T[8]=.55;T[9]=.35;T[13]=1;for(const i of[0,1])leg(i,.02,L[i].l1*.1,-1.9);for(const i of[2,3])leg(i,.02,L[i].l1*.75,-1.5);T[10]=-.15;T[14]=1;T[11]=.5;break}
        case'side':{T[3]=1.46;T[0]=B.w+br;for(let i=0;i<4;i++)leg(i,B.hip*.42*0,L[i].z+(i<2?.1:-.04)+(i&1?.05:0),i<2?.35:.3);T[6]=.22;T[7]=.12;T[9]=.12;T[10]=.12;T[15]=1;T[2]=0;break}
        case'sniff':T[6]=1.02;T[7]=.42+s(t*8)*.05;T[8]=s(t*1.1)*.4;T[2]+=.06;break;
        default:T[0]+=br;T[6]=-.1+s(t*.6)*.04;for(let i=0;i<4;i++)T[17+i*4]+=((i*7+(d.seed*10|0))%5-2)*.012}
      // looks at people who come close
      if(d.pose!=='curl'&&d.pose!=='side'&&d.pose!=='sniff'&&d.pose!=='scratch'){if(pd<5&&!this.indoors){look=clamp(wrap(Math.atan2(P.x-d.x,P.z-d.z)-d.yaw),-1,1);lookp=-.28*clamp(1.6-pd*.3,0,1)}else look=s(t*.27)*.55+s(t*.61)*.25;T[8]+=look;T[7]+=lookp}}
    if(d.mode==='happy'){T[11]=1;T[10]=Math.max(.75,d.tail);T[9]=s(t*2.2)*.16;T[4]=s(t*11)*.07;T[12]=.28;T[5]=.03}
    if(d.bn>0){T[12]=.6;T[7]-=.22}d.wag=Math.max(0,d.wag-dt*.35);
    if(d.fade>0){d.fade=Math.max(0,d.fade-dt*d.fs);const w=sm(1-d.fade);for(let i=0;i<36;i++)X[i]=d.F[i]+(T[i]-d.F[i])*w}else X.set(T);
    const hh=Math.min(1,dt*5);d.hx+=(X[8]-d.hx)*hh;d.hy+=(X[7]-d.hy)*hh;
    // ---- joints
    const F=(j,x,y,z)=>{mul(G[j],G[PAR[j]],eul(qa,x,y,z))},O=B.O,put=j=>{const p=PAR[j];rot(G[p],O[j*3],O[j*3+1],O[j*3+2]);P3[j*3]=P3[p*3]+V[0];P3[j*3+1]=P3[p*3+1]+V[1];P3[j*3+2]=P3[p*3+2]+V[2]},P3=PP;
    eul(G[0],X[2]-X[5],-X[4]*.6,0);PP[0]=0;PP[1]=X[0];PP[2]=B.b[2]+X[1];for(const j of[1,2,3]){put(j);F(j,j===1?X[5]:X[5]*.5,X[4]*(X[14]?1.05:.6),0)}
    const n=X[6],up=-X[2]*.55;put(4);F(4,n*.34+up*.3,X[4]*.5+d.hx*.16,0);put(5);F(5,n*.4+up*.4,X[4]*.5+d.hx*.2,0);put(6);F(6,n*.26+up*.3,X[4]*.4+d.hx*.24,X[9]*.3);put(7);F(7,d.hy-n*(n>.6?.42:.9)*.6,d.hx*.4,X[9]*.7);put(8);F(8,X[12],0,0);
    const er=d.ear,bk=X[11];put(9);put(10);if(B.A){F(9,-bk*.5,0,er*(1.55-bk*.9)+.12);F(10,-bk*.5,0,-er*(1.55-bk*.9)-.12)}else{F(9,-bk*.75,bk*.35,-bk*.25+s(t*.43)**12*.3);F(10,-bk*.75,-bk*.35,bk*.25-s(t*.37)**12*.3)}
    const u=X[10],wg=d.wag>.02&&d.pose!=='side'?s(t*(13+d.wag*5))*(.25+d.wag*.45):s(t*1.3)*.08;put(27);F(27,B.A?(u-1)*1.45:u*.85,wg*.6-(X[14]?1.1:0),B.A?0:0);for(const j of[28,29,30]){put(j);F(j,B.A?u*.3:u*.52,wg*.5-(X[14]?.55:0),0)}
    // ---- legs, solved in the plane of the body
    for(let i=0;i<4;i++){const l=L[i],[a,b,c,e]=l.j,k=16+i*4,par=PAR[a];put(a);const base=i<2?G[3]:G[0];// keep only the sideways part of the body's rotation
      const yaw=X[14]?Math.atan2(2*(base[0]*base[2]+base[3]*base[1]),1-2*(base[0]*base[0]+base[1]*base[1])):(i<2?X[4]*1.2:-X[4]*.6);eul(qy,0,yaw,0);
      const sy=PP[a*3+1],sz=PP[a*3+2],z0=B.b[2]+(i<2?B.sz:0),dz=X[13]>.5||X[14]?X[k+1]:z0+X[k+1]-sz;let ty=X[k]-sy,tz=dz;if(X[15]){ty=-l.h*.93}const f3=X[k+2];ty-=l.l3*Math.cos(f3);tz-=l.l3*Math.sin(f3);
      let D=Math.hypot(ty,tz);const M=(l.l1+l.l2)*.997,m=Math.abs(l.l1-l.l2)*1.04+.002;D=clamp(D,m,M);const fd=Math.atan2(tz,ty),f1=fd+l.bend*Math.acos(clamp((l.l1*l.l1+D*D-l.l2*l.l2)/(2*l.l1*D),-1,1)),kx=l.l1*Math.cos(f1),kz=l.l1*Math.sin(f1),f2=Math.atan2(D*Math.sin(fd)-kz,D*Math.cos(fd)-kx);
      mul(G[a],qy,eul(qa,f1-l.f1,0,0));put(b);mul(G[b],qy,eul(qa,f2-l.f2,0,0));put(c);mul(G[c],qy,eul(qa,f3-l.f3,0,0));put(e);mul(G[e],qy,eul(qa,X[k+3]+(X[15]?f3-l.f3:0),0,0))}}
  write(d,o,D){const B=d.B,k=d.s,S=B.S,b=B.b;eul(qa,0,0,d.X[3]+d.roll);eul(qb,0,d.yaw,0);mul(qw,qb,qa);const rl=d.X[3]+d.roll,h=d.X[0],lift=d.roll?B.w*1.1*Math.abs(Math.sin(d.roll/2)):0;
    for(let j=0;j<N;j++,o+=12){mul(qa,qw,G[j]);const x=qa[0],y=qa[1],z=qa[2],w=qa[3],sx=S[j*3]*k,sy=S[j*3+1]*k,sz=S[j*3+2]*k,bx=b[j*3],by=b[j*3+1],bz=b[j*3+2];rot(qw,PP[j*3],PP[j*3+1]-h,PP[j*3+2]);
      const a0=(1-2*(y*y+z*z))*sx,a1=2*(x*y-w*z)*sy,a2=2*(x*z+w*y)*sz,b0=2*(x*y+w*z)*sx,b1=(1-2*(x*x+z*z))*sy,b2=2*(y*z-w*x)*sz,c0=2*(x*z-w*y)*sx,c1=2*(y*z+w*x)*sy,c2=(1-2*(x*x+y*y))*sz;
      D[o]=a0;D[o+1]=a1;D[o+2]=a2;D[o+3]=d.x+V[0]*k-(a0*bx+a1*by+a2*bz);D[o+4]=b0;D[o+5]=b1;D[o+6]=b2;D[o+7]=d.y+d.air+(V[1]+h+lift)*k-(b0*bx+b1*by+b2*bz);D[o+8]=c0;D[o+9]=c1;D[o+10]=c2;D[o+11]=d.z+V[2]*k-(c0*bx+c1*by+c2*bz)}
    for(let i=0;i<12;i++)D[o+i]=d.tint[i]}
}
const PP=P;
