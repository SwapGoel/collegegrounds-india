// Everybody on campus. Bodies are skinned models with motion capture; special activities (games, cycling, typing...) are posed here
// joint by joint on the same skeleton. A person's name always matches the body they get.
import * as T from '../vendor/three.module.js';import {Skins,unzip,image,RW,XT} from './skin.js';import {HANDY,BAG,SPECS} from './gear.js';
export const SKIN=['#d9a87e','#c68e63','#b57d54','#a06a43','#8a5637','#6f432b'],TOP=['#f2f0ea','#b9322b','#1f6f78','#d99a24','#27406e','#55753a','#7c3f6c','#23282f','#c46a42','#8fb4c4'],LEG=['#27324a','#26272b','#6e604c','#46607c','#161c26','#555a52'];
const TOPF=['#c2416a','#d9942f','#2b7d78','#6f4d98','#d1623f','#3a5c9c','#9db044','#efe4d2','#8a2a3a','#4f988f','#f2f0ea','#23282f'],CLOTH=['#f2f0ea','#3f5f9a','#2b2f3a','#8a2a3a','#4f6b3a'];
export const MEN='Aarav Kabir Rohan Vivek Sahil Arjun Dev Imran Harpreet Tenzin Joseph Birsa Manish Farhan Gaurav Nikhil Aditya Kunal Rahul Siddharth Ayaan Mohit Pranav Suresh Vikram Anand Karthik Ritwik Sameer Yash Abhishek Deepak Lokesh Naveen Omkar Parth Rajat Shubham Tarun Varun'.split(' ');
export const WOMEN='Diya Ananya Ishita Meera Pooja Nisha Kavya Zoya Lakshmi Sunita Ritu Neha Shreya Tanvi Aditi Priya Sneha Fatima Gurleen Aishwarya Divya Swati Riya Sanya Mansi Komal Pallavi Anjali Tara Kritika Bhavna Jyoti Madhuri Nandini Rashmi Simran Trisha Urvi Vaishnavi Yamini'.split(' ');
export const SURNAME='Mishra Sinha Das Iyer Khan Mahato Banerjee Reddy Sharma Gupta Nair Singh Kumar Bose Verma Patel Murmu Joshi Rao Prasad'.split(' ');
// ---- who can look like what. [model, may its top be recoloured, may its trousers be recoloured]
const M_ST=['m08','m09','m11','m16','m01','m06','m10','m12','m17','m20','m02','m07'],F_ST=['f08','f17','f03','f01','f05','f07','f14','f06'];
export const CAST={student:{m:M_ST,f:F_ST},prof:{m:['m14','m13','m03','o07'],f:['f09','bf4']},scholar:{m:['lab','o06','m02','m07'],f:['f14','f05','f07']},staff:{m:['o06','m14','m15'],f:['f09','bf4']},guard:{m:['grd'],f:['fgd']},cook:{m:['wrk'],f:['f09']},sport:{m:['spm'],f:['spf']}};
const LITE={student:{m:M_ST.slice(0,6),f:F_ST.slice(0,5)},prof:{m:['m14','m13'],f:['f09']},scholar:{m:['lab','o06'],f:['f05']},staff:{m:['o06','m14'],f:['f09']},guard:{m:['grd'],f:['fgd']},cook:{m:['wrk'],f:['f09']},sport:{m:['spm'],f:['f08']}};
export const LOOKS={m:['m08','m09','m11','m16','m01','m06','m10','m12','m17','m20','m02','m07','m15'],f:['f08','f17','f03','f01','f05','f07','f14','f06','f09']};
const FIXED=new Set(['grd','fgd','lab','m13','m17','m12','bf4']);   // clothes that keep their own colours
const pick=a=>a[Math.random()*a.length|0],lum=c=>c.r*.21+c.g*.72+c.b*.07;
// role: student, prof, staff, guard, cook, scholar
export function lookFor(role,g,lite=false,sport=false){const r=Math.random,set=(lite?LITE:CAST)[sport?'sport':role]||CAST.student,av=pick(set[g]),f=g==='f',keep=FIXED.has(av)||r()<.42;
  return{g,av,skin:pick(SKIN),top:keep?null:pick(f?TOPF:TOP),leg:FIXED.has(av)||r()<.6?null:pick(LEG),bag:role==='student'&&r()<.42,bagc:pick(TOP),glasses:r()<(role==='prof'?.6:role==='scholar'?.45:.2)&&av!=='f06'}}
export const nameFor=(g,role)=>{const n=pick(g==='f'?WOMEN:MEN);return role==='prof'?`Prof. ${n[0]}. ${pick(SURNAME)}`:role==='guard'?`${n}, security guard`:role==='staff'?`${n} ${pick(SURNAME)}, office staff`:role==='scholar'?`${n}, research scholar`:role==='cook'?`${n}, at the counter`:n};
// ---- small quaternion kit on plain arrays [x,y,z,w]
const NB=26,PAR=[-1,0,1,2,3,4,3,6,7,8,3,10,11,12,0,14,15,16,0,18,19,20,9,13,5,5],KID=[-1,-1,-1,-1,-1,-1,-1,8,9,22,-1,12,13,23,15,16,-1,-1,19,20,-1,-1,-1,-1,-1,-1];
const buf=()=>new Float32Array(NB*4),views=a=>Array.from({length:NB},(_,i)=>a.subarray(i*4,i*4+4)),q4=()=>new Float32Array([0,0,0,1]);
const mul=(o,a,b)=>{const ax=a[0],ay=a[1],az=a[2],aw=a[3],bx=b[0],by=b[1],bz=b[2],bw=b[3];o[0]=aw*bx+ax*bw+ay*bz-az*by;o[1]=aw*by-ax*bz+ay*bw+az*bx;o[2]=aw*bz+ax*by-ay*bx+az*bw;o[3]=aw*bw-ax*bx-ay*by-az*bz;return o};
const cmul=(o,a,b)=>{const ax=-a[0],ay=-a[1],az=-a[2],aw=a[3],bx=b[0],by=b[1],bz=b[2],bw=b[3];o[0]=aw*bx+ax*bw+ay*bz-az*by;o[1]=aw*by-ax*bz+ay*bw+az*bx;o[2]=aw*bz+ax*by-ay*bx+az*bw;o[3]=aw*bw-ax*bx-ay*by-az*bz;return o};
const mulc=(o,a,b)=>{const ax=a[0],ay=a[1],az=a[2],aw=a[3],bx=-b[0],by=-b[1],bz=-b[2],bw=b[3];o[0]=aw*bx+ax*bw+ay*bz-az*by;o[1]=aw*by-ax*bz+ay*bw+az*bx;o[2]=aw*bz+ax*by-ay*bx+az*bw;o[3]=aw*bw-ax*bx-ay*by-az*bz;return o};
// rotation about x, then y, then z (in the limb's own frame)
const eul=(o,x,y,z)=>{const a=Math.sin(x/2),b=Math.cos(x/2),c=Math.sin(y/2),d=Math.cos(y/2),e=Math.sin(z/2),f=Math.cos(z/2);o[0]=a*d*f+b*c*e;o[1]=b*c*f-a*d*e;o[2]=b*d*e+a*c*f;o[3]=b*d*f-a*c*e;return o};
const mix=(o,a,b,t)=>{const s=a[0]*b[0]+a[1]*b[1]+a[2]*b[2]+a[3]*b[3]<0?-1:1,u=1-t,v=t*s;let x=a[0]*u+b[0]*v,y=a[1]*u+b[1]*v,z=a[2]*u+b[2]*v,w=a[3]*u+b[3]*v;const l=1/Math.sqrt(x*x+y*y+z*z+w*w||1);o[0]=x*l;o[1]=y*l;o[2]=z*l;o[3]=w*l;return o};
const V=new Float32Array(3),rot=(q,x,y,z)=>{const a=q[0],b=q[1],c=q[2],w=q[3],tx=2*(b*z-c*y),ty=2*(c*x-a*z),tz=2*(a*y-b*x);V[0]=x+w*tx+b*tz-c*ty;V[1]=y+w*ty+c*tx-a*tz;V[2]=z+w*tz+a*ty-b*tx;return V};
const between=(o,ax,ay,az,bx,by,bz)=>{const la=Math.hypot(ax,ay,az)||1,lb=Math.hypot(bx,by,bz)||1;ax/=la;ay/=la;az/=la;bx/=lb;by/=lb;bz/=lb;const d=ax*bx+ay*by+az*bz;if(d<-.9999){o[0]=1;o[1]=0;o[2]=0;o[3]=0;return o}o[0]=ay*bz-az*by;o[1]=az*bx-ax*bz;o[2]=ax*by-ay*bx;o[3]=1+d;const l=1/Math.hypot(o[0],o[1],o[2],o[3]);for(let i=0;i<4;i++)o[i]*=l;return o};
export const Q={mul,cmul,mulc,eul,mix,rot,between,V,q4,PAR,NB};
// ---- motion capture
export const CL={};
async function clips(url){const b=await unzip(url),v=new DataView(b.buffer,b.byteOffset),hl=v.getUint32(0,true),H=JSON.parse(new TextDecoder().decode(b.subarray(4,4+hl)));let o=4+hl;
  for(const[nm,m,dur,sp]of H){const N=m*103,q=new Float32Array(m*100),p=new Float32Array(m*3);for(let c=0,k=0;c<103;c++){let a=0;for(let f=0;f<m;f++,k++){const z=b[o+k]|b[o+N+k]<<8;a=(a+((z>>>1)^-(z&1)))<<16>>16;if(c<100)q[f*100+c]=a/8191;else p[f*3+c-100]=a/2000}}o+=2*N;CL[nm]={m,dur,sp,q,p,hip:nm[0]==='m'?.895:.92}}}
const LA=buf(),LAv=views(LA),LB=buf(),LBv=views(LB),R=buf(),RV=views(R),P=new Float32Array(NB*3),PA=new Float32Array(3),PB=new Float32Array(3);
function sample(c,ph,L,Pp,hip){const f=(ph-Math.floor(ph))*c.m,i=Math.min(c.m-1,Math.floor(f)),j=(i+1)%c.m,t=f-i,q=c.q,a=i*100,b=j*100;for(let k=0;k<100;k+=4){const s=q[a+k]*q[b+k]+q[a+k+1]*q[b+k+1]+q[a+k+2]*q[b+k+2]+q[a+k+3]*q[b+k+3]<0?-t:t,u=1-t;let x=q[a+k]*u+q[b+k]*s,y=q[a+k+1]*u+q[b+k+1]*s,z=q[a+k+2]*u+q[b+k+2]*s,w=q[a+k+3]*u+q[b+k+3]*s;const l=1/Math.sqrt(x*x+y*y+z*z+w*w||1);L[k]=x*l;L[k+1]=y*l;L[k+2]=z*l;L[k+3]=w*l}
  const h=hip/c.hip;for(let k=0;k<3;k++)Pp[k]=(c.p[i*3+k]*(1-t)+c.p[j*3+k]*t)*h}
const GAIT={m:['mSlow','mStroll','mWalk','mJog','mRun'],f:['fSlow','fStroll','fWalk','fJog','mRun']};
// ---- posing by hand: legs and arms hang straight down at zero, a negative swing brings a limb forward
const qR=q4(),qT=q4(),qa=q4(),qb=q4(),qc=q4(),qd=q4(),qe=q4();let AV=null;
function trunk(ln=0,tw=0,nod=0,look=0,tilt=0){const al=AV.al;eul(qR,0,tw*.4,0);mul(qT,qR,eul(qa,ln,tw*.6,tilt));mul(RV[0],qR,al[0]);mul(RV[1],mix(qa,qR,qT,.3),al[1]);mul(RV[2],mix(qa,qR,qT,.65),al[2]);mul(RV[3],qT,al[3]);head(nod-ln*.7,look)}
function head(n,look){const al=AV.al;mul(RV[4],mul(qb,qT,eul(qa,n*.45,look*.4,0)),al[4]);mul(RV[5],mul(qb,qT,eul(qa,n,look,0)),al[5]);mul(RV[24],RV[5],AV.jaw);mul(RV[25],RV[5],AV.lid)}
const frames=()=>{mulc(qR,RV[0],AV.al[0]);mulc(qT,RV[3],AV.al[3])};
// side 1 = left, -1 = right
function leg(s,th,kn,sp=0,foot=null,ks=sp*1.5){const j=s>0?14:18,al=AV.al;mul(qb,qR,eul(qa,th,0,s*sp));mul(RV[j],qb,al[j]);mul(qb,qb,eul(qa,kn,0,-s*ks));mul(RV[j+1],qb,al[j+1]);if(foot==null)mul(RV[j+2],qR,al[j+2]);else mul(RV[j+2],mul(qb,qb,eul(qa,foot,0,0)),al[j+2]);mul(RV[j+3],RV[j+2],AV.toe[s>0?0:1])}
// up = swing of the upper arm, fo = elbow, out = away from the body, pr = palm turned down, inn = elbow turned so the forearm crosses the body
function arm(s,up,fo,out=.09,pr=0,wr=0,curl=.25,inn=0){const j=s>0?6:10,al=AV.al,lift=Math.max(0,Math.min(.45,(-up-1.1)*.28));mul(RV[j],mul(qb,qT,eul(qa,0,0,s*lift)),al[j]);mul(qb,qT,eul(qa,up,0,s*out));if(inn)mul(qb,qb,eul(qa,0,-s*inn,0));mul(RV[j+1],qb,al[j+1]);mul(qb,qb,eul(qa,fo,0,0));mul(RV[j+2],qb,al[j+2]);mul(qb,qb,eul(qa,wr,-s*pr,0));mul(RV[j+3],qb,al[j+3]);const f=s>0?22:23;mul(RV[f],mul(qb,qb,eul(qa,0,0,-s*curl)),al[f])}
const toModel=(L,Lv)=>{RV[0].set(Lv[0]);for(let j=1;j<NB;j++)mul(RV[j],RV[PAR[j]],Lv[j])};
function place(x,y,z){P[0]=x;P[1]=y;P[2]=z;const o=AV.off;for(let j=1;j<NB;j++){const k=PAR[j]*3;rot(RV[PAR[j]],o[j*3],o[j*3+1],o[j*3+2]);P[j*3]=P[k]+V[0];P[j*3+1]=P[k+1]+V[1];P[j*3+2]=P[k+2]+V[2]}}
// two-bone reach: puts joint c of the chain a-b-c on a target, keeping the bend where it was
function reach(a,b,c,x,y,z){const A=a*3,B=b*3,C=c*3,ux=P[B]-P[A],uy=P[B+1]-P[A+1],uz=P[B+2]-P[A+2],vx=P[C]-P[B],vy=P[C+1]-P[B+1],vz=P[C+2]-P[B+2],l1=Math.hypot(ux,uy,uz),l2=Math.hypot(vx,vy,vz);let gx=x-P[A],gy=y-P[A+1],gz=z-P[A+2],d=Math.hypot(gx,gy,gz)||1e-4;gx/=d;gy/=d;gz/=d;d=Math.min(d,(l1+l2)*.998);
  let k=ux*gx+uy*gy+uz*gz,px=ux-gx*k,py=uy-gy*k,pz=uz-gz*k,pl=Math.hypot(px,py,pz);if(pl<1e-3){px=0;py=0;pz=1;pl=1}px/=pl;py/=pl;pz/=pl;const h=(l1*l1-l2*l2+d*d)/(2*d),w=Math.sqrt(Math.max(0,l1*l1-h*h)),nx=gx*h+px*w,ny=gy*h+py*w,nz=gz*h+pz*w;
  mul(RV[a],between(qa,ux,uy,uz,nx,ny,nz),RV[a]);mul(RV[b],between(qa,vx,vy,vz,gx*d-nx,gy*d-ny,gz*d-nz),RV[b]);P[B]=P[A]+nx;P[B+1]=P[A+1]+ny;P[B+2]=P[A+2]+nz;const ox=P[C],oy=P[C+1],oz=P[C+2];P[C]=P[A]+gx*d;P[C+1]=P[A+1]+gy*d;P[C+2]=P[A+2]+gz*d;for(let j=c+1;j<NB;j++)if(PAR[j]===c||j===17&&c===16||j===21&&c===20){P[j*3]+=P[C]-ox;P[j*3+1]+=P[C+1]-oy;P[j*3+2]+=P[C+2]-oz}}
// ---- activities: motion-capture pools [men, women] and the hand prop that goes with them
const POOL={sit:[['mSit','mSit2'],['fSit','fSit2']],read:[['mSit2'],['fSit2']],type:[['mDesk'],['fDesk']],listen:[['mDesk','mDesk2','mThink'],['fDesk','fDesk2','fThink']],eat:[['mDesk'],['fDesk']],phone:[['mPhone'],['fPhone']],sitphone:[['mSit','mSit2'],['fSit','fSit2']],talk:[['mTalk','mTalk2','mTalk3','mListen','mLaugh'],['fTalk','fTalk2','fListen','fTalk','fLaugh']],hear:[['mListen'],['fListen']],teach:[['mTeach','mTeachL','mTalk3'],['fTeach','fTalk2']],work:[['mWork'],['fWork']],cook:[['mWork'],['fWork']],wash:[['mWork'],['fWork']],guard:[['mIdle','mIdle2'],['fIdle','fIdle2']],cup:[['mCup','mDrink','mCup'],['fCup','fDrink','fCup']],cheer:[['mCheer','mClap'],['fCheer']],wave:[['mWave'],['fWave']],papers:[['mPaper'],['fPaper']],crouch:[['mCrouch'],['mCrouch']],swing:[['mSit'],['fSit']]};
const IDLE=[['mIdle','mIdle2'],['fIdle','fIdle2']],FIDGET=[['mLook','mLeg','mScratch'],['fLook','fHair','fLeg']],SEAT=new Set(['sit','read','type','listen','eat','sitphone','swing']);
const PROP={read:'book',phone:'phone',sitphone:'phone',guard:'stick',cup:'cup',cards:'cards',lap:'book',scroll:'phone',tt:'paddle',smash:'racket',bat:'bat',papers:'papers'};
const HAND=['phone','book','racket','paddle','cards','stick','cup','bat','papers'];
const m4=new T.Matrix4(),v3=new T.Vector3(),tq=new T.Quaternion(),one=new T.Vector3(1,1,1),fr=new T.Frustum(),sph=new T.Sphere(v3.clone(),1.15),col=new T.Color(),QW=q4(),QM=q4(),RO={h:0,x:0,z:0,pitch:0};
export class Crowd{
  constructor(scene,N=250,shadows=true,{low=false,base='assets/people/'}={}){this.N=N;this.low=low;this.base=base;this.people=[];this.skins=new Skins(scene,{rows:low?190:N+110,low});this.models={};this.queue=[];this.busy=0;this.any={};this.scene=scene;this.lod=low?[0,9,24]:[7,19,46];this.now=0;
    this.props={};const mk=(g,m,n)=>{const i=new T.InstancedMesh(g,m,n);i.frustumCulled=false;i.count=0;i.castShadow=!low;i.receiveShadow=!low;i.instanceMatrix.setUsage(T.DynamicDrawUsage);scene.add(i);return i};
    const pm=low?new T.MeshLambertMaterial({vertexColors:true}):new T.MeshStandardMaterial({vertexColors:true,roughness:.6});for(const k of HAND)this.props[k]=mk(HANDY[k](),pm,k==='racket'||k==='paddle'?40:90);this.bags=mk(BAG(),low?new T.MeshLambertMaterial({vertexColors:true}):new T.MeshStandardMaterial({vertexColors:true,roughness:.85}),N);this.bags.setColorAt(0,col.set('#fff'));this.specs=mk(SPECS(),low?pm:new T.MeshStandardMaterial({color:'#15171a',roughness:.25,metalness:.4}),N)}
  // the motion clips and the first bodies; the rest stream in while you play
  async start(first,tones){this.tones=tones||(await(await fetch(this.base+'tones.json')).json());await Promise.all([clips(this.base+'clips.bin'),...new Set(first)].map(x=>typeof x==='string'?this.model(x):x));return this}
  async model(id){if(this.models[id])return this.models[id].p;const e=this.models[id]={M:null};e.p=(async()=>{const s=this.low?id+'s':id,M=await this.skins.add(id,{base:this.base,file:s,tex:id+'s',normal:this.low?null:id+'n',lods:this.low?3:4});this._rig(M);M.f=/^(f|bf|spf)/.test(id);M.tone=this.tones[id];e.M=M;(this.any[M.f?'f':'m']??=M);return M})();return e.p}
  _rig(M){const r=M.rig,off=M.off=new Float32Array(NB*3),al=M.al=[],bq=M.bq=[],bp=M.bp=[];for(let j=0;j<NB;j++){bp.push(r[j].slice(0,3));bq.push(new Float32Array(r[j].slice(3)))}for(let j=0;j<NB;j++){if(PAR[j]>=0){const a=bp[PAR[j]],q=bq[PAR[j]];rot([-q[0],-q[1],-q[2],q[3]],bp[j][0]-a[0],bp[j][1]-a[1],bp[j][2]-a[2]);off.set(V,j*3)}const k=KID[j],o=q4();if(k>=0)mul(o,between(q4(),bp[k][0]-bp[j][0],bp[k][1]-bp[j][1],bp[k][2]-bp[j][2],0,-1,0),bq[j]);else if(j===22||j===23)mul(o,mulc(q4(),al[j===22?9:13],bq[j===22?9:13]),bq[j]);else o.set(bq[j]);al.push(o)}
    M.jaw=cmul(q4(),bq[5],bq[24]);M.lid=cmul(q4(),bq[5],bq[25]);M.toe=[cmul(q4(),bq[16],bq[17]),cmul(q4(),bq[20],bq[21])];M.hip=bp[0][1];M.eye=[bp[25][0]>0?0:0,bp[25][1]-bp[5][1],bp[25][2]-bp[5][2]]}
  _want(id,d){const e=this.models[id];if(e){if(e.M&&!this.low&&d<36&&!e.hi&&this.busy<2){e.hi=1;this.busy++;image(this.base+id+'.webp').then(t=>e.M.setMap(t)).catch(()=>{}).finally(()=>this.busy--)}return}if(this.busy>=2)return;this.busy++;this.model(id).catch(()=>{}).finally(()=>this.busy--)}
  add(o={}){if(this.people.length>=this.N)return null;const r=Math.random,p={i:this.people.length,x:0,y:.06,z:0,yaw:0,pose:'stand',ph:r(),spd:0,show:true,scale:1,look:null,prop:null,role:'student',ct:r()*20,cn:null,fade:0,L:buf(),PL:new Float32Array(3),tint:new Float32Array(12),lk:0,v:0,...o};p.Lv=views(p.L);this.people.push(p);this.cast(p,p.role,p.g||(r()<.38?'f':'m'),p.look);return p}
  cast(p,role,g=Math.random()<.38?'f':'m',look){p.role=role;p.g=g;p.look=look||lookFor(role,g,this.low,p.sport);p.name=nameFor(g,role);p.scale=(g==='f'?.965:.985)+Math.random()*.06-.03;p.cn=null;this.dress(p)}
  // clothes and skin are tinted from the average colour painted on the model
  dress(p){const l=p.look;if(!l.g)l.g=p.g||'m';if(!l.av||!(LOOKS[l.g].includes(l.av)||Object.values(CAST).some(c=>c[l.g].includes(l.av))))l.av=LOOKS[l.g][0];const t=this.tones?.[l.av];p.tint.fill(1);if(!t)return;const s=(k,c,m,cap)=>{if(!c)return;col.set(c);const a=[col.r,col.g,col.b],ml=(m[0]+m[1]+m[2])/3;for(let i=0;i<3;i++)p.tint[k*4+i]=Math.min(cap,a[i]/Math.max(.012,m[i]*.6+ml*.4))};s(0,l.skin,t.skin,3.2);s(1,l.top,t.top,ml3(t.top)<.05?5:9);s(2,l.leg,t.leg,ml3(t.leg)<.05?4:7)}
  hide(p){p.gone=true}
  _model(p){return this.models[p.look.av]?.M||this.any[p.g]||this.any.m}
  // where a person's joints are right now, in world space
  joints(p){const M=this._model(p);if(!M||!p.has)return null;AV=M;toModel(p.L,p.Lv);place(p.PL[0],p.PL[1],p.PL[2]);const k=p.scale,y=q4Y(p.yaw);eul(QW,p.r3||0,0,p.r4||0);mul(QW,y,QW);rot(y,(p.r1||0)+P[0],0,(p.r2||0)+P[2]);const X=p.x+V[0]*k,Y=p.y+(P[1]+(p.r0||0))*k,Z=p.z+V[2]*k,o=new Float32Array(NB*3);for(let j=0;j<NB;j++){rot(QW,P[j*3]-P[0],P[j*3+1]-P[1],P[j*3+2]-P[2]);o[j*3]=X+V[0]*k;o[j*3+1]=Y+V[1]*k;o[j*3+2]=Z+V[2]*k}return o}
  // after a fall: remember the lying pose so that getting up blends out of it
  settle(p,yaw,g){const M=this._model(p),r=p.rag;AV=M;r.fill(M,RV);for(let j=NB-1;j>0;j--)cmul(p.Lv[j],RV[PAR[j]],RV[j]);cmul(p.Lv[0],q4Y(yaw),RV[0]);p.PL[0]=p.PL[2]=0;p.PL[1]=(r.y-g)/p.scale;p.x=r.x;p.y=g;p.z=r.z;p.yaw=yaw;p.has=true;p.gone=false;p.fz=0;p.f0=null;p.key='rag'}
  _clip(p,pool,once){// a clip from the pool; at its end another one, blended
    let c=CL[p.cn];if(!c||!pool.includes(p.cn)){p.cn=pick(pool);c=CL[p.cn];p.ct=Math.random()*c.dur*.8;return c}if(p.ct>=c.dur){p.ct%=c.dur;if(pool.length>1&&Math.random()<.7){const n=pick(pool);if(n!==p.cn){p.cn=n;p.ct=0;p.fade=.5;c=CL[n]}}}return c}
  _idle(p,f,dt){p.nf=(p.nf??4+Math.random()*14)-dt;if(p.fx){const c=CL[p.fx];if(p.ct>=c.dur-.05){p.fx=null;p.fade=.45;p.ct=0;p.cn=pick(IDLE[f]);p.nf=7+Math.random()*16}else return c}else if(p.nf<0&&!p.prop){p.fx=pick(FIDGET[f]);p.ct=0;p.fade=.45;return CL[p.fx]}return this._clip(p,IDLE[f])}
  // fills R and the pelvis height for one person
  pose(p,M,dt){AV=M;const f=M.f?1:0,t=this.now+p.i*1.7,g=GAIT[f?'f':'m'];p.v+=(p.spd-p.v)*Math.min(1,dt*9);const v=p.pose==='tread'?2.7:p.v,ride=p.pose==='ride'||p.pose==='moto',swim=p.pose==='swim',go=(v>.12&&!ride&&!swim)||p.pose==='tread';let key=go?'go':p.pose,prop=p.prop||(go&&p.pose!=='phone'?null:PROP[p.pose]);RO.h=0;RO.x=RO.z=RO.pitch=0;let seat=false,ik=0;
    if(key!==p.key){if(p.key&&!p.gone)p.fade=p.ft||(p.key==='go'||key==='go'?.28:.42);p.ft=0;p.key=key;p.fx=null;if(!go)p.ct=0}
    const old=p.fade>0&&!p.gone&&p.has;
    if(p.rag){p.rag.fill(M,RV);place(0,0,0);p.has=false;p.fz=0;return null}
    if(go){let i=0;const s=k=>CL[g[k]].sp;while(i<g.length-2&&v>s(i+1))i++;const a=CL[g[i]],b=CL[g[i+1]],w=Math.max(0,Math.min(1,(v-a.sp)/(b.sp-a.sp))),st=a.sp*a.dur*(1-w)+b.sp*b.dur*w;p.ph+=v*dt/st;sample(a,p.ph,LA,PA,M.hip);if(w>.01){sample(b,p.ph,LB,PB,M.hip);for(let j=0;j<NB-1;j++)mix(LAv[j],LAv[j],LBv[j],w);for(let k=0;k<3;k++)PA[k]+=(PB[k]-PA[k])*w}LAv[25].set(M.lid);
      if(p.pose==='phone'){sample(CL[f?'fPhone':'mPhone'],t*.03,LB,PB,M.hip);for(const j of[10,11,12,13,23])LAv[j].set(LBv[j]);mix(LAv[5],LAv[5],LBv[5],.8)}toModel(LA,LAv);frames();if(p.air){leg(1,-.9,1.1,.1,.3);leg(-1,.15,.7,.1,.4)}}
    else if(POOL[p.pose]||p.pose==='stand'){const c=p.pose==='stand'?this._idle(p,f,dt):this._clip(p,POOL[p.pose][f]);p.ct+=dt*(p.pose==='stand'?1:.97);sample(c,p.ct/c.dur,LA,PA,M.hip);LAv[25].set(M.lid);toModel(LA,LAv);frames();seat=SEAT.has(p.pose);if(seat){PA[1]-=.035;ik=1}
      switch(p.pose){
        case'read':arm(1,-.5,-1.2,.16,-.5,.1,.6);arm(-1,-.5,-1.2,.16,-.5,.1,.6);ik=4;head(.42+Math.sin(t*.5)*.03,Math.sin(t*.31)*.08);break;
        case'type':{const b=Math.sin(t*.7)>.93;arm(1,-.62+Math.sin(t*9)*.015,-.92+Math.sin(t*11)*.04,-.02,1.35,.12+Math.sin(t*13)*.07,.45);arm(-1,b?-.8:-.62+Math.cos(t*8)*.015,b?-1.7:-.92+Math.cos(t*10)*.04,b?.1:-.02,1.35,.12+Math.cos(t*12)*.07,.45);head(.17,Math.sin(t*.4)*.12);ik=b?1:3;break}
        case'eat':{const e=Math.max(0,Math.sin(t*1.5))**1.5;arm(-1,-.55-e*.28,-.95-e*1.28,.12+e*.18,1-e*.9,-e*.35,.55);head(.24-e*.12,Math.sin(t*.4)*.25);break}
        case'sitphone':arm(-1,-.42,-1.72,.12,.35,.1,.45);head(.46,Math.sin(t*.2)*.06);break;
        case'swing':RO.pitch=Math.sin(t*1.7)*.35;RO.h=2.4-1.87*Math.cos(RO.pitch)-.53;RO.z=-1.87*Math.sin(RO.pitch);arm(1,-2.15,-.75,.12,0,0,1);arm(-1,-2.15,-.75,.12,0,0,1);ik=0;break;
        case'wash':trunk(.3,0,.4,0);arm(1,-.62+Math.sin(t*5)*.05,-.95+Math.cos(t*6)*.1,-.08,.6,0,.4);arm(-1,-.62+Math.cos(t*5)*.05,-.95+Math.sin(t*6)*.1,-.08,.6,0,.4);break;
        case'cook':arm(-1,-.55+Math.sin(t*3.2)*.1,-1+Math.cos(t*3.2)*.14,.1+Math.cos(t*3.2)*.1,1.1,0,1.1);head(.26,Math.sin(t*.4)*.3);break;
        case'guard':arm(-1,-.42,-.72,.14,.1,0,1.25);head(.02,Math.sin(t*.33)*.62);break;
      }}
    else{const s=Math.sin,S=(this._ph(p,dt)),sn=Math.sin(S),cs=Math.cos(S);PA[0]=PA[2]=0;let hy=.9;
      switch(p.pose){
        case'lap':case'floor':case'cards':{hy=.17;trunk(.14+s(t*.5)*.02,0,p.pose==='lap'?.45:.12,s(t*.5)*(p.pose==='lap'?.1:.38));leg(1,-1.42,2.25,.72,.5,.95);leg(-1,-1.3,2.2,.72,.5,.95);if(p.pose==='cards'){const e=Math.max(0,s(t*.9)-.8)*2.4;arm(1,-.55,-1.35,.12,.4,0,.7);arm(-1,-.6-e,-1.2+e*.7,.12,.5,0,.6)}else if(p.pose==='lap'){arm(1,-.5,-1.25,.14,.9,0,.5);arm(-1,-.5,-1.25,.14,.9,0,.5)}else{arm(1,-.55,-.8,.2,.7,0,.4);arm(-1,-.55+s(t*1.4)*.2,-.9+s(t*1.7)*.2,.2,.6,0,.4)}break}
        case'ride':{hy=.985;const b=p.v>7?.22:0;trunk(.3+b,0,-.3-b,0);leg(1,-1,1.2,.03,0);leg(-1,-1,1.2,.03,0);arm(1,-1,-.3,.12,1.35,-.3,1.1);arm(-1,-1,-.3,.12,1.35,-.3,1.1);ik=2;PA[2]=-.2;break}
        case'moto':{// astride: hands on the grips, feet on the pegs, one foot down when it stands
          const b=Math.min(1,Math.max(0,(p.v-9)/12))*.2;hy=.885;PA[2]=-.25;trunk(.24+b,0,-.2-b,s(t*.4)*.1);leg(1,-1.05,1.25,.16,.05);leg(-1,-1.05,1.25,.16,.05);arm(1,-.85,-.45,.2,1.3,-.25,1.0);arm(-1,-.85,-.45,.2,1.3,-.25,1.0);ik=6;break}
        case'drive':{// leaning back in a low seat; tall people sit lower, so that nobody's hair comes through the roof
          trunk(-.4,0,.16,s(t*.5)*.06);if(!M.sh){place(0,0,0);M.sh=P[16]+.245}hy=Math.max(.47,Math.min(.56,1.375/p.scale-M.sh))*.9/M.hip;leg(1,-1.9,1.3,.13,.1);leg(-1,-1.9,1.3,.13,.1);arm(1,-.75,-.95,.2,.5,0,1.1);arm(-1,-.75,-.95,.2,.5,0,1.1);ik=5;break}
        case'sleep':RO.pitch=-Math.PI/2;hy=.62;PA[2]=0;RO.z=-.12;trunk(0,0,.05,.25);leg(1,-.03,.06,.06,0);leg(-1,-.12,.3,.12,0);arm(1,-.12,-1.5,.12,.9,0,.4,1.2);arm(-1,.05,-.12,.2,.2,0,.4);break;
        case'scroll':RO.pitch=-Math.PI/2;hy=.62;RO.z=-.12;trunk(0,0,.38,0);leg(1,-.78,1.35,.05,.35);leg(-1,-.1,.15,.08,0);arm(1,-1.05,-.85,.02,.5,0,.5);arm(-1,-1.05,-.85,.02,.5,0,.5);break;
        case'exercise':{const e=s(t*2.4),d=Math.max(0,e);hy=.9-d*.3;trunk(d*.45,0,-d*.35,0);leg(1,-d*1.15,d*1.62,.1);leg(-1,-d*1.15,d*1.62,.1);arm(1,-.2-d*1.35,-.1,.12,1.2,0,.2);arm(-1,-.2-d*1.35,-.1,.12,1.2,0,.2);break}
        case'tt':{const u=p.sw!=null?p.sw*Math.PI:t*3.4+(p.side?Math.PI:0),a=Math.max(0,s(u));hy=.79;trunk(.42,-.32+a*.75,-.2,.1);leg(1,-.72,.95,.2);leg(-1,-.5,.92,.2);arm(-1,.05-a*.75,-1.2-a*.25,.42-a*.25,.9,0,1.1);arm(1,-.55,-1.1,.25,.6,0,.4);RO.x=p.sw!=null?0:s(u*.5)*.14;break}
        case'smash':{const u=p.sw!=null?p.sw*Math.PI:t*2.3+(p.side?Math.PI:0),a=Math.max(0,s(u));hy=.84+Math.max(0,a-.7)*.45;trunk(.2-a*.1,-.4+a*.85,-.28-a*.12,0);leg(1,-.5,.7,.16);leg(-1,-.12,.62,.16,a>.7?.3:null);arm(-1,-.9-a*1.9,-1.35+a*1.05,.35-a*.2,.3,-.35+a*.5,1.2);arm(1,-.5-a*.9,-.9+a*.3,.25,.6,0,.3);RO.x=p.sw!=null?0:s(u*.5)*.3;break}
        case'bat':{const a=Math.max(0,s(t*.9))**6;hy=.8;trunk(.5,1.0-a*1.7,-.3,-.9);leg(1,-.62,.8,.22);leg(-1,-.42,.75,.22);arm(1,-.55-a*.9,-.45,-.1,.4,0,1.2);arm(-1,-.45-a*.95,-.6,-.1,.4,0,1.2);break}
        case'ready':hy=.74+s(t*3)*.012;trunk(.55,0,-.35,s(t*.7)*.25);leg(1,-.95,1.25,.24);leg(-1,-.95,1.25,.24);arm(1,-.75,-.75,.18,.5,0,.35);arm(-1,-.75,-.75,.18,.5,0,.35);break;
        case'fours':RO.pitch=1.18;hy=.49;trunk(.05,0,-.75,s(t*.9)*.15);leg(1,-1.2,1.5,.05,1);leg(-1,-1.05,1.5,.05,1);arm(1,-1.34,-.12,.05,0,-1.2,.1);arm(-1,-1.3,-.12,.05,0,-1.2,.1);break;
        case'situp':RO.pitch=-.42;hy=.15;trunk(.3,0,.25,s(t*.8)*.3);leg(1,-1.05,1.1,.1,.2);leg(-1,-.95,1.15,.12,.2);arm(1,.42,-.12,.22,0,-.9,.1);arm(-1,.05,-1.9,.3,.2,0,.3);break;
        case'swim':RO.pitch=1.32;hy=p.v>.2?.42:.5;trunk(-.12,0,-.55,s(S)*.2);leg(1,sn*.32,.15,.04,.6);leg(-1,-sn*.32,.15,.04,.6);arm(1,-1.55+sn*1.45,-.25,.2,1,0,.05);arm(-1,-1.55-sn*1.45,-.25,.2,1,0,.05);break;
        default:trunk();leg(1,0,.03);leg(-1,0,.03);arm(1,.02,-.15);arm(-1,.02,-.15);}
      PA[1]=hy*M.hip/.9}
    p.has=true;
    // blend from the pose of a moment ago
    if(old){p.fade=Math.max(0,p.fade-dt);p.f0??=p.fade+dt;if(p.fade+dt>p.f0)p.f0=p.fade+dt;let w=1-p.fade/p.f0;w=w*w*(3-2*w);for(let j=NB-1;j>0;j--)cmul(LAv[j],RV[PAR[j]],RV[j]);LAv[0].set(RV[0]);const F=p.F||(p.F=buf(),p.Fv=views(p.F),p.FP=new Float32Array(3),p.L);if(!p.fz){p.F.set(p.L);p.FP.set(p.PL);p.fz=1}for(let j=0;j<NB;j++)mix(LAv[j],p.Fv[j],LAv[j],w);for(let k=0;k<3;k++)PA[k]=p.FP[k]+(PA[k]-p.FP[k])*w;toModel(LA,LAv);if(w<.98)ik=0;if(p.fade<=0){p.fz=0;p.f0=null}}else{p.fz=0;p.f0=null;p.fade=0}
    for(let j=NB-1;j>0;j--)cmul(p.Lv[j],RV[PAR[j]],RV[j]);p.Lv[0].set(RV[0]);p.PL.set(PA);
    // glance at the player, blink, move the mouth
    const lk=p.lkT||0;p.lk+=(lk-p.lk)*Math.min(1,dt*4);if(Math.abs(p.lk)>.01){eul(qc,0,p.lk*.4,0);mul(RV[4],qc,RV[4]);eul(qc,0,p.lk,0);mul(RV[5],qc,RV[5]);mul(RV[24],RV[5],M.jaw);mul(RV[25],RV[5],M.lid)}
    if((p.pose==='talk'||p.pose==='teach'||p.speak)&&p.near){const j=Math.max(0,Math.sin(t*11)*.6+Math.sin(t*7.3)*.5)*.13*(Math.sin(t*1.3)>-.5?1:0);mulc(qc,RV[5],M.al[5]);mul(qd,qc,eul(qa,j,0,0));mul(qd,qd,[-qc[0],-qc[1],-qc[2],qc[3]]);mul(RV[24],qd,RV[24])}
    place(PA[0],PA[1],PA[2]);
    if(p.near){const b=(t*.31)%1;if(b<.035){const k=Math.sin(b/.035*Math.PI);mulc(qc,RV[5],M.al[5]);rot(qc,0,-.0105*k,.0025*k);P[75]+=V[0];P[76]+=V[1];P[77]+=V[2]}}
    if(ik===3){const w=Math.sin(t*9)*.006;reach(7,8,9,.115,.8+w,.37);reach(11,12,13,-.115,.8-w,.37)}else if(ik===4){reach(7,8,9,.165,.845,.33);reach(11,12,13,-.165,.845,.33)}
    if(ik===5){// both hands on the wheel, turning with it, feet on the pedals
      const k=1/p.scale,w=Math.max(-.85,Math.min(.85,p.turn||0));for(const e of[1,-1]){const q=e*1.2-w,x=Math.sin(q)*.182,u=Math.cos(q)*.182;reach(e>0?7:11,e>0?8:12,e>0?9:13,x*k,(.87+u*.9+.005)*k,(.32+u*.43-.05)*k)}reach(14,15,16,.13*k,.4*k,.72*k);reach(18,19,20,-.08*k,.41*k,.74*k)}
    else if(ik===6){const k=1/p.scale,q=p.turn||0,C=Math.cos(q),S=Math.sin(q),g=Math.max(0,Math.min(1,1-p.v/1.6));for(const e of[1,-1]){const x=e*.3,z=-.128;reach(e>0?7:11,e>0?8:12,e>0?9:13,(x*C+z*S)*k,1.08*k,(.404+z*C-x*S)*k)}reach(14,15,16,(.2+.16*g)*k,(.385-.29*g)*k,(-.09+.12*g)*k);reach(18,19,20,-.2*k,.385*k,-.09*k)}
    else if(ik&&ik!==2){for(const[a,s]of[[14,1],[18,-1]]){const c=a+2;reach(a,a+1,c,P[c*3],Math.max(.095,P[c*3+1]+.035),P[c*3+2])}}
    else if(ik===2){for(const[a,s]of[[14,1],[18,-1]]){const u=S2(p)+(s>0?0:Math.PI);reach(a,a+1,a+2,s*.115,.29+Math.sin(u)*.165+.1,.02+Math.cos(u)*.165-.09)}reach(7,8,9,.27,1.055,.32);reach(11,12,13,-.27,1.055,.32)}
    return prop}
  _ph(p,dt){return p.sp2=(p.sp2||0)+dt*(p.pose==='ride'?Math.min(9,p.v*.75):p.pose==='swim'?3.2:0)}
  update(dt,cx,cy,cz,range,cam,me){this.now=performance.now()/1000;const S=this.skins,D=S.data,cnt={};S.begin();if(cam){m4.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse);fr.setFromProjectionMatrix(m4)}for(const k in this.props)cnt[k]=0;let nb=0,ns=0;dt=Math.min(dt,.1);
    for(const p of this.people){const dx=p.x-cx,dz=p.z-cz,d=dx*dx+dz*dz+(p.y-cy)**2*4;if(!p.show||d>range*range){p.gone=true;p.has=false;continue}
      const e=this.models[p.look.av];if(!e?.M||!e.hi)this._want(p.look.av,d);const M=e?.M||this.any[p.g]||this.any.m;if(!M)continue;
      if(cam&&d>150){sph.center.set(p.x,p.y+.9,p.z);if(!fr.intersectsSphere(sph)){p.gone=true;p.has=false;continue}}
      const ds=Math.sqrt(d),L=this.lod,lod=ds<L[0]?0:ds<L[1]?1:ds<L[2]?2:3,o=S.row(M,this.low?Math.max(0,lod-1):lod);if(o<0)continue;p.near=ds<9;
      // people close to the player turn their heads
      p.lkT=0;if(me&&p!==me&&p.near&&p.spd<.1&&!p.rag&&(p.pose==='stand'||p.pose==='guard'||p.pose==='sit'||p.pose==='talk'||p.pose==='cook'||p.pose==='cup'||p.pose==='wave')){const mx=me.x-p.x,mz=me.z-p.z,md=Math.hypot(mx,mz);if(md<4.2&&Math.abs(me.y-p.y)<1.5){let a=Math.atan2(mx,mz)-p.yaw;a=Math.atan2(Math.sin(a),Math.cos(a));if(Math.abs(a)<1.7)p.lkT=Math.max(-.95,Math.min(.95,a))*(md<2.6?1:.6)}}
      const prop=this.pose(p,M,dt),k=p.scale;p.gone=false;
      // model space to world: turn about the pelvis, then stand the person on their spot
      if(p.rag){QW.set(q4I);this._write(M,o,k,p.rag.x,p.rag.y,p.rag.z,0,0,0)}else{const ln=(p.pose==='ride'||p.pose==='moto')&&p.lean||0;if(ln){RO.x-=Math.sin(ln)*P[1];RO.h+=(Math.cos(ln)-1)*P[1]}p.r0=RO.h;p.r1=RO.x;p.r2=RO.z;p.r3=RO.pitch;p.r4=ln;eul(QW,RO.pitch,0,ln);const yaw=q4Y(p.yaw);mul(QW,yaw,QW);rot(yaw,RO.x+P[0],0,RO.z+P[2]);this._write(M,o,k,p.x+V[0]*k,p.y+(P[1]+RO.h)*k,p.z+V[2]*k,P[0],P[1],P[2])}
      const x=o+XT*4;for(let i=0;i<12;i++)D[x+i]=p.tint[i];
      if(ds<60){const l=p.look;if(prop&&this.props[prop]&&cnt[prop]<this.props[prop].instanceMatrix.count)this._prop(p,M,prop,cnt[prop]++);if(l.bag&&!SEAT.has(p.pose)&&p.pose!=='sleep'&&p.pose!=='scroll'&&p.pose!=='lap'&&p.pose!=='floor'&&p.pose!=='cards'&&p.pose!=='swim'&&p.pose!=='fall'&&p.pose!=='drive'){this._at(M,3,0,0,0);this.bags.setMatrixAt(nb,m4);this.bags.setColorAt(nb++,col.set(l.bagc||'#2f3b45'))}if(l.glasses&&ds<26){this._at(M,5,0,M.eye[1],M.eye[2]);this.specs.setMatrixAt(ns++,m4)}}}
    this.extra?.(dt,cx,cy,cz,cam,fr,sph);S.end();for(const k in cnt){const m=this.props[k];m.count=cnt[k];m.visible=cnt[k]>0;m.instanceMatrix.needsUpdate=true}this.bags.count=nb;this.bags.visible=nb>0;this.bags.instanceMatrix.needsUpdate=true;if(this.bags.instanceColor)this.bags.instanceColor.needsUpdate=true;this.specs.count=ns;this.specs.visible=ns>0;this.specs.instanceMatrix.needsUpdate=true}
  // bone matrices: world * pose * inverse bind
  _write(M,o,k,wx,wy,wz,px,py,pz){const D=this.skins.data;W0[0]=wx;W0[1]=wy;W0[2]=wz;W0[3]=k;W0[4]=px;W0[5]=py;W0[6]=pz;for(let j=0;j<NB;j++,o+=12){mulc(qa,RV[j],M.bq[j]);const b=M.bp[j];rot(qa,b[0],b[1],b[2]);const tx=P[j*3]-V[0]-px,ty=P[j*3+1]-V[1]-py,tz=P[j*3+2]-V[2]-pz;mul(qa,QW,qa);rot(QW,tx,ty,tz);const x=qa[0],y=qa[1],z=qa[2],w=qa[3];
      D[o]=(1-2*(y*y+z*z))*k;D[o+1]=2*(x*y-w*z)*k;D[o+2]=2*(x*z+w*y)*k;D[o+3]=wx+V[0]*k;D[o+4]=2*(x*y+w*z)*k;D[o+5]=(1-2*(x*x+z*z))*k;D[o+6]=2*(y*z-w*x)*k;D[o+7]=wy+V[1]*k;D[o+8]=2*(x*z-w*y)*k;D[o+9]=2*(y*z+w*x)*k;D[o+10]=(1-2*(x*x+y*y))*k;D[o+11]=wz+V[2]*k}}
  // world matrix of a point fixed to bone j, axes as if the limb hung straight down
  _at(M,j,x,y,z){mulc(qb,RV[j],M.al[j]);rot(qb,x,y,z);const a=P[j*3]+V[0]-W0[4],b=P[j*3+1]+V[1]-W0[5],c=P[j*3+2]+V[2]-W0[6];rot(QW,a,b,c);mul(qb,QW,qb);v3.set(W0[0]+V[0]*W0[3],W0[1]+V[1]*W0[3],W0[2]+V[2]*W0[3]);tq.set(qb[0],qb[1],qb[2],qb[3]);return m4.compose(v3,tq,one)}
  _prop(p,M,k,i){const m=this.props[k];if(k==='book'||k==='papers'){this._at(M,9,0,-.1,0);const a=v3.x,b=v3.y,c=v3.z;this._at(M,13,0,-.1,0);v3.set((v3.x+a)/2,(v3.y+b)/2+.02,(v3.z+c)/2);const flat=RO.pitch<-1;eul(qc,flat?-2.6:.62,0,0);mul(qc,q4Y(p.yaw),qc);tq.set(qc[0],qc[1],qc[2],qc[3]);m4.compose(v3,tq,one)}
    else if(k==='stick'){this._at(M,13,.0,-.085,.0);const y=q4Y(p.yaw);tq.set(y[0],y[1],y[2],y[3]);v3.y=p.y;m4.compose(v3,tq,one)}else this._at(M,13,0,-.085,0);m.setMatrixAt(i,m4)}
  // a point on somebody's body in world space, valid right after update for the last person posed
}
const ml3=m=>(m[0]+m[1]+m[2])/3,W0=new Float32Array(7),q4I=[0,0,0,1],yq=q4(),q4Y=a=>{yq[0]=yq[2]=0;yq[1]=Math.sin(a/2);yq[3]=Math.cos(a/2);return yq},S2=p=>p.sp2||0;
