// Falling over. A body becomes 15 points joined by sticks (Verlet physics) until it comes to rest, then the person gets up
// through hands and knees or sitting. Cycles topple and slide on their own.
import {Q} from './crowd.js';
const {mul,mix,eul,q4}=Q,n3=(x,y,z)=>{const l=Math.hypot(x,y,z)||1;return[x/l,y/l,z/l]},cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
// points: pelvis, neck, head, shoulders L R, elbows, hands, hips, knees, ankles
const JOINT=[0,4,5,7,11,8,12,9,13,14,18,15,19,16,20],RAD=[.12,.11,.1,.08,.08,.05,.05,.045,.045,.1,.1,.065,.065,.07,.07],SOLID=[0,1,2,7,8,11,12];
const STICK=[[0,1,1],[0,9,1],[0,10,1],[9,10,1],[1,3,1],[1,4,1],[3,4,1],[9,3,.6],[10,4,.6],[9,4,.6],[10,3,.6],[1,2,1],[3,2,.35],[4,2,.35],[3,5,1],[5,7,1],[4,6,1],[6,8,1],[9,11,1],[11,13,1],[10,12,1],[12,14,1]];
const APART=[[2,0,.52],[13,9,.36],[14,10,.36],[7,3,.2],[8,4,.2],[11,12,.13],[13,14,.12],[7,0,.17],[8,0,.17],[7,2,.16],[8,2,.16],[11,1,.32],[12,1,.32]];
const q0=q4(),qP=q4(),qC=q4(),qH=q4(),qU=q4(),qF=q4(),qx=q4();
function basis(o,x,y,z){const t=x[0]+y[1]+z[2];if(t>0){const s=.5/Math.sqrt(t+1);o[3]=.25/s;o[0]=(y[2]-z[1])*s;o[1]=(z[0]-x[2])*s;o[2]=(x[1]-y[0])*s}else if(x[0]>y[1]&&x[0]>z[2]){const s=2*Math.sqrt(1+x[0]-y[1]-z[2]);o[3]=(y[2]-z[1])/s;o[0]=.25*s;o[1]=(y[0]+x[1])/s;o[2]=(z[0]+x[2])/s}else if(y[1]>z[2]){const s=2*Math.sqrt(1+y[1]-x[0]-z[2]);o[3]=(z[0]-x[2])/s;o[0]=(y[0]+x[1])/s;o[1]=.25*s;o[2]=(z[1]+y[2])/s}else{const s=2*Math.sqrt(1+z[2]-x[0]-y[1]);o[3]=(x[1]-y[0])/s;o[0]=(z[0]+x[2])/s;o[1]=(z[1]+y[2])/s;o[2]=.25*s}return o}
const fromYX=(o,y,x)=>{const z=n3(...cross(x,y));return[basis(o,cross(y,z),y,z),cross(y,z),z]},fromYZ=(o,y,z)=>{const x=n3(...cross(y,z)),w=cross(x,y);basis(o,x,y,w);return[o,x,w]};
class Rag{
  constructor(J,k,ground,walls){this.k=k;this.ground=ground;this.walls=walls;const a=this.a=[];for(const j of JOINT)a.push([J[j*3],J[j*3+1],J[j*3+2]]);const h=a[2],n=a[1];for(let i=0;i<3;i++)h[i]+=(h[i]-n[i])*.9;
    this.o=a.map(p=>[...p]);this.len=STICK.map(([i,j])=>Math.hypot(a[i][0]-a[j][0],a[i][1]-a[j][1],a[i][2]-a[j][2]));this.t=0;this.acc=0;this.still=0;this.x=a[0][0];this.y=a[0][1];this.z=a[0][2]}
  push(vx,vy,vz,top=1,low=1){const h=1/120;for(let i=0;i<15;i++){const f=i<9&&i>0?top:i>10?low:(top+low)/2;this.o[i][0]=this.a[i][0]-vx*f*h;this.o[i][1]=this.a[i][1]-(vy+(Math.random()-.5)*.5)*h;this.o[i][2]=this.a[i][2]-vz*f*h}}
  axes(){const a=this.a,up=n3(a[1][0]-a[0][0],a[1][1]-a[0][1],a[1][2]-a[0][2]),l=n3(a[9][0]-a[10][0],a[9][1]-a[10][1],a[9][2]-a[10][2]),s=n3(a[3][0]-a[4][0],a[3][1]-a[4][1],a[3][2]-a[4][2]);return{up,l,s,f:n3(...cross(l,up)),cf:n3(...cross(s,up))}}
  step(h){const a=this.a,o=this.o,G=this.ground;this.t+=h;
    for(let i=0;i<15;i++){const p=a[i],q=o[i],g=G(p[0],p[2],p[1]),on=p[1]<g+RAD[i]+.012,f=on?Math.exp(-h*(i===0||i===1||i>8&&i<11?7.5:10)):.9985;for(let c=0;c<3;c++){let v=(p[c]-q[c])*(c===1?.9985:f);v=Math.max(-.11,Math.min(.11,v));q[c]=p[c];p[c]+=v}p[1]-=9.8*h*h}
    // the hands reach out to break the fall
    if(this.t<.55){const x=this.axes();for(const i of[7,8]){const s=i===7?1:-1,p=a[i],n=a[1];for(let c=0;c<3;c++)p[c]+=(n[c]+x.cf[c]*.42+x.s[c]*s*.24-(c===1?.12:0)-p[c])*.05}}
    for(let it=0;it<7;it++){for(let k=0;k<STICK.length;k++){const[i,j,w]=STICK[k],p=a[i],q=a[j],dx=q[0]-p[0],dy=q[1]-p[1],dz=q[2]-p[2],d=Math.hypot(dx,dy,dz)||1e-5,e=(d-this.len[k])/d*.5*w;p[0]+=dx*e;p[1]+=dy*e;p[2]+=dz*e;q[0]-=dx*e;q[1]-=dy*e;q[2]-=dz*e}
      for(const[i,j,m]of APART){const p=a[i],q=a[j],dx=q[0]-p[0],dy=q[1]-p[1],dz=q[2]-p[2],d=Math.hypot(dx,dy,dz)||1e-5;if(d>m*this.k)continue;const e=(d-m*this.k)/d*.3;p[0]+=dx*e;p[1]+=dy*e;p[2]+=dz*e;q[0]-=dx*e;q[1]-=dy*e;q[2]-=dz*e}
      if(it%3===0){const x=this.axes(),bend=(u,m,l,f,s)=>{const A=a[u],B=a[m],C=a[l],d=((B[0]-(A[0]+C[0])/2)*f[0]+(B[1]-(A[1]+C[1])/2)*f[1]+(B[2]-(A[2]+C[2])/2)*f[2])*s-.015;if(d<0)for(let c=0;c<3;c++){B[c]-=f[c]*s*d*.55;A[c]+=f[c]*s*d*.2;C[c]+=f[c]*s*d*.35}};bend(9,11,13,x.f,1);bend(10,12,14,x.f,1);bend(3,5,7,x.cf,-1);bend(4,6,8,x.cf,-1)}
      for(let i=0;i<15;i++){const p=a[i],g=G(p[0],p[2],p[1])+RAD[i];if(p[1]<g)p[1]=g}}
    for(const i of SOLID){const p=a[i],q={x:p[0],y:p[1]-RAD[i],z:p[2]};if(this.walls(q,RAD[i]+.03,RAD[i]*2)){p[0]=q.x;p[2]=q.z}}}
  update(dt){this.acc=Math.min(.05,this.acc+dt);const h=1/120;while(this.acc>=h){this.acc-=h;this.step(h)}const p=this.a[0],v=Math.hypot(p[0]-this.x,p[1]-this.y,p[2]-this.z)/Math.max(dt,.001);this.x=p[0];this.y=p[1];this.z=p[2];this.still=v<.35?this.still+dt:0;return this.t>1.15&&this.still>.3||this.t>2.6}
  // turns the points into bone directions for the skinned body
  fill(M,R){const a=this.a,al=M.al,d=(i,j)=>n3(a[j][0]-a[i][0],a[j][1]-a[i][1],a[j][2]-a[i][2]),up=d(0,1),[,px,pz]=fromYX(qP,up,d(10,9)),[,cx,cz]=fromYX(qC,up,d(4,3));mul(R[0],qP,al[0]);mul(R[1],mix(q0,qP,qC,.3),al[1]);mul(R[2],mix(q0,qP,qC,.65),al[2]);mul(R[3],qC,al[3]);
    fromYX(qH,d(1,2),cx);mul(R[4],mix(q0,qC,qH,.5),al[4]);mul(R[5],qH,al[5]);mul(R[24],R[5],M.jaw);mul(R[25],R[5],M.lid);
    const limb=(j,i0,i1,i2,front,ref)=>{const u=d(i0,i1),l=d(i1,i2),y=[-u[0],-u[1],-u[2]],k=dot(l,u),z=[0,1,2].map(c=>(l[c]-u[c]*k)*front+ref[c]*.3),[,x]=fromYZ(qU,y,z);mul(R[j],qU,al[j]);fromYX(qF,[-l[0],-l[1],-l[2]],x);mul(R[j+1],qF,al[j+1])};
    limb(7,3,5,7,1,cz);mul(R[6],qC,al[6]);mul(R[9],qF,al[9]);mul(R[22],mul(qx,qF,eul(q0,0,0,-.35)),al[22]);limb(11,4,6,8,1,cz);mul(R[10],qC,al[10]);mul(R[13],qF,al[13]);mul(R[23],mul(qx,qF,eul(q0,0,0,.35)),al[23]);
    limb(14,9,11,13,-1,pz);mul(R[16],mul(qx,qF,eul(q0,.38,0,0)),al[16]);mul(R[17],R[16],M.toe[0]);limb(18,10,12,14,-1,pz);mul(R[20],mul(qx,qF,eul(q0,.38,0,0)),al[20]);mul(R[21],R[20],M.toe[1])}
}
export class Falls{
  constructor({crowd,ground,walls,sound}){Object.assign(this,{crowd,ground,walls,sound});this.down=[];this.bikes=[]}
  // o: speed vx vz, up, top and low: how much of it the shoulders and the feet get
  fall(p,o){if(p.rag||p.down||!p.show)return false;const J=this.crowd.joints(p);if(!J)return false;p.rag=new Rag(J,p.scale,this.ground,this.walls);p.rag.push(o.vx,o.up??1,o.vz,o.top??1,o.low??1);p.down={from:{x:p.x,y:p.y,z:p.z,yaw:p.yaw,pose:p.pose},then:o.then,back:o.back,t:0,seq:null};p.spd=0;p.speak=0;this.down.push(p);return true}
  // a cycle topples to one side and slides to a stop. b is a mesh or a plain {position,rotation} object
  drop(b,vx,vz,yaw){const s=Math.random()<.5?-1:1;this.bikes=this.bikes.filter(q=>q.b!==b);b.rotation.order='YXZ';this.bikes.push({b,vx:vx*.7,vz:vz*.7,roll:0,vr:s*2.6,s,yaw,vy:s*Math.min(3,Math.hypot(vx,vz)*.22),t:0})}
  update(dt){for(const q of this.bikes){q.t+=dt;const f=Math.exp(-dt*(Math.abs(q.roll)>1.3?3.4:1));q.vx*=f;q.vz*=f;q.vy*=Math.exp(-dt*2.6);const g={x:q.b.position.x+q.vx*dt,y:.1,z:q.b.position.z+q.vz*dt};if(this.walls(g,.45,.6)){q.vx*=.4;q.vz*=.4}q.b.position.x=g.x;q.b.position.z=g.z;q.yaw+=q.vy*dt;q.vr+=q.s*13*Math.max(.15,Math.sin(Math.abs(q.roll)))*dt;q.roll+=q.vr*dt;if(Math.abs(q.roll)>1.44){q.roll=q.s*1.44;q.vr*=-.28;if(!q.hit){q.hit=1;this.sound?.('clatter')}}q.b.rotation.set(0,q.yaw,q.roll);q.b.position.y=.06+Math.abs(Math.sin(q.roll))*.05}
    this.bikes=this.bikes.filter(q=>q.t<4);
    for(const p of[...this.down]){const d=p.down;if(p.rag){if(!p.show||p.gone&&d.t>4){p.rag=null;this.end(p);continue}d.t+=dt;const done=p.rag.update(dt);p.x=p.rag.x;p.z=p.rag.z;if(done)this.rise(p)}
      else if(d.seq){d.t-=dt;if(d.t<=0){const s=d.seq.shift();if(!s){d.seq=null;if(!d.back){this.end(p);continue}}else{p.pose=s[0];p.ft=s[2];d.t=s[1]}}}
      else{// walk back to where they were
        const g=d.from,dx=g.x-p.x,dz=g.z-p.z,e=Math.hypot(dx,dz);if(e<.12||d.t<-6){p.x=g.x;p.y=g.y;p.z=g.z;p.yaw=g.yaw;p.spd=0;p.pose=g.pose;this.end(p);continue}d.t-=dt;p.pose='stand';p.spd=1.25;const a=Math.atan2(dx,dz);p.yaw+=Math.atan2(Math.sin(a-p.yaw),Math.cos(a-p.yaw))*Math.min(1,dt*7);p.x+=dx/e*Math.min(e,1.25*dt);p.z+=dz/e*Math.min(e,1.25*dt)}}}
  rise(p){const r=p.rag,x=r.axes(),prone=x.cf[1]<.12,g=this.ground(r.x,r.z,r.y),dir=prone?1:-1,yaw=Math.hypot(x.up[0],x.up[2])>.2?Math.atan2(x.up[0]*dir,x.up[2]*dir):p.yaw;this.crowd.settle(p,yaw,g);p.rag=null;p.down.seq=prone?[['fours',.75,.6],['crouch',.6,.55],['stand',.35,.55]]:[['situp',.8,.65],['crouch',.65,.6],['stand',.35,.55]];p.down.t=0;p.spd=0}
  end(p){const d=p.down;p.down=null;p.rag=null;p.ft=0;const i=this.down.indexOf(p);if(i>=0)this.down.splice(i,1);d?.then?.(p)}
}
