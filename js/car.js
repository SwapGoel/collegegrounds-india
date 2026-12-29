// Cars. One small five-door hatchback of our own design: it follows no real make and carries no badge. The body is a smooth
// surface worked out from a few curves, with the wheel arches cut into it. Parked cars are drawn from two shared models (paint and
// everything else); the one you drive also has clear glass, a cabin, steering and turning wheels, and lamps that work.
// The car faces +z, stands on y=0 and is right-hand drive (the driver's side is -x). Sizes in metres.
import * as T from '../vendor/three.module.js';import {merge,M,box,cyl,ball,rod,bend,cham,loft} from './models.js';
const PI=Math.PI,clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),ss=(a,b,x)=>{const t=clamp((x-a)/(b-a),0,1);return t*t*(3-2*t)},mixp=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
// smooth curve through points that never overshoots them
const curve=k=>{const n=k.length,d=[],m=[];for(let i=0;i<n-1;i++)d.push((k[i+1][1]-k[i][1])/(k[i+1][0]-k[i][0]));for(let i=0;i<n;i++)m.push(i===0?d[0]:i===n-1?d[n-2]:d[i-1]*d[i]<=0?0:2*d[i-1]*d[i]/(d[i-1]+d[i]));
  return x=>{let i=0;while(i<n-2&&x>k[i+1][0])i++;const h=k[i+1][0]-k[i][0],t=clamp((x-k[i][0])/h,0,1),u=t*t,v=u*t;return(2*v-3*u+1)*k[i][1]+(v-2*u+t)*h*m[i]+(3*u-2*v)*k[i+1][1]+(v-u)*h*m[i+1]}};
// a grid of points as a surface with smooth normals; cut(cell) then hands out any part of it, still smooth at the seams
function sheet(P,nu,nv,{wrap=false,inside=[0,.7,0],flip,mid=-1}={}){const pos=[],N=new Float64Array(nu*nv*3),id=(i,j)=>(wrap?i%nu:i)*nv+j,mu=wrap?nu:nu-1;for(let i=0;i<nu;i++)for(let j=0;j<nv;j++)pos.push(P(i,j));
  const tri=(a,b,c)=>{const p=pos[a],q=pos[b],r=pos[c],e=[q[0]-p[0],q[1]-p[1],q[2]-p[2]],f=[r[0]-p[0],r[1]-p[1],r[2]-p[2]],n=[e[1]*f[2]-e[2]*f[1],e[2]*f[0]-e[0]*f[2],e[0]*f[1]-e[1]*f[0]];for(const o of[a,b,c])for(let k=0;k<3;k++)N[o*3+k]+=n[k]};
  for(let i=0;i<mu;i++)for(let j=0;j<nv-1;j++){tri(id(i,j),id(i+1,j),id(i+1,j+1));tri(id(i,j),id(i+1,j+1),id(i,j+1))}
  if(mid>=0)for(let i=0;i<nu;i++)N[id(i,mid)*3]=0;let s=0;for(let o=0;o<pos.length;o++){const l=Math.hypot(N[o*3],N[o*3+1],N[o*3+2])||1;for(let k=0;k<3;k++){N[o*3+k]/=l;s+=N[o*3+k]*(pos[o][k]-inside[k])}}const f=flip??s<0;if(f)for(let i=0;i<N.length;i++)N[i]*=-1;
  return(keep=()=>true,out=0)=>{const p=[],n=[],put=o=>{p.push(pos[o][0]+N[o*3]*out,pos[o][1]+N[o*3+1]*out,pos[o][2]+N[o*3+2]*out);n.push(N[o*3],N[o*3+1],N[o*3+2])};for(let i=0;i<mu;i++)for(let j=0;j<nv-1;j++){if(!keep(i,j))continue;const a=id(i,j),b=id(i+1,j),c=id(i+1,j+1),d=id(i,j+1);for(const t of f?[a,c,b,a,d,c]:[a,b,c,a,c,d])put(t)}
    const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('normal',new T.Float32BufferAttribute(n,3));return g}}

// ---- measurements: axles, wheel radius, half track, where the driver sits, and the space a car takes up
export const CAR={front:1.21,rear:-1.24,r:.3,track:.725,len:1.9,wide:.86,seat:[-.37,-.22],eye:[-.37,1.19,-.1],wheel:[-.37,.87,.1]};
const AR=.372,BM=.842,AM=1.9,NF=4.6,NR=5.6,DARK='#17191b',TRIM='#222528',CHR='#c9ced1';
const top=curve([[-1.9,.95],[-1.6,.985],[-.9,.965],[0,.945],[.7,.925],[1.05,.895],[1.45,.83],[1.72,.76],[1.9,.7]]);           // shoulder line, seen from the side
const wide=curve([[.2,.772],[.3,.806],[.45,.836],[.62,.842],[.76,.838],[.86,.822],[1,.794]]);                                   // half width at a height
const nose=curve([[.2,1.78],[.34,1.885],[.47,1.9],[.58,1.878],[.7,1.838],[.8,1.79],[1,1.7]]),tail=curve([[.2,1.78],[.34,1.885],[.5,1.9],[.62,1.862],[.8,1.845],[1,1.79]]);
const arch=z=>{for(const c of[CAR.front,CAR.rear]){const d=Math.abs(z-c);if(d<AR)return CAR.r+Math.sqrt(AR*AR-d*d)}return 0};
// a point on the lower body: q runs from 0 (middle of the back) over 1 (side, at z) to 2 (middle of the front)
const skin=(x0,z0,y)=>{const f=z0>0,k=ss(1.62,1.8,Math.abs(z0)),z=z0*(1+k*((f?nose(y):tail(y))/AM-1));let x=x0*wide(y)/BM,e=1e9;for(const c of[CAR.front,CAR.rear])e=Math.min(e,Math.hypot(z0-c,y-CAR.r)-AR);if(x0>.6)x+=.02*(1-ss(0,.1,Math.max(0,e)))*(y>CAR.r-.1?1:0);return[x,y,z]};
const plan=z=>{const n=z>0?NF:NR;return BM*Math.pow(Math.max(0,1-Math.pow(Math.abs(z)/AM,n)),1/n)},planX=(x,f)=>{const n=f?NF:NR;return(f?1:-1)*AM*Math.pow(Math.max(0,1-Math.pow(Math.abs(x)/BM,n)),1/n)};

function shell(lo){// columns round the right half, then the same mirrored
  const c=[],side=[],na=lo?4:12;for(const x of lo?[0,.5]:[0,.14,.28,.42,.54])c.push([x,planX(x,false)]);
  const zs=lo?[-1.78,-1.66]:[-1.82,-1.76,-1.7,-1.645];for(const z of zs)side.push(z);const ar=a=>{for(let i=0;i<=na;i++)side.push(a-AR*Math.cos(i/na*PI)*(i===0||i===na?1.0001:1))};ar(CAR.rear);for(const z of lo?[]:[-.72,-.5,-.25,0,.25,.5,.7])side.push(z);ar(CAR.front);for(const z of lo?[1.66,1.78]:[1.63,1.69,1.75,1.8,1.84])side.push(z);
  for(const z of side)c.push([plan(z),z]);for(const x of lo?[.42,0]:[.47,.38,.28,.18,.09,0])c.push([x,planX(x,true)]);
  const K=c.length-1,ring=[...c.map((q,i)=>[q,1]),...c.slice(1,-1).reverse().map(q=>[q,-1])],g=lo?[0,.12,.55,1]:[0,.06,.2,.36,.52,.68,.84,1],nr=g.length+(lo?2:4);
  const pt=(q,j)=>{const[x0,z0]=q,yt=top(z0),a=arch(z0),yl=a||.235,ys=yt-.055;if(j<g.length){let y=yl+(ys-yl)*g[j];if(j===1)y=a?yl+.026:.3;return skin(x0,z0,y)}
    const e=(lo?[[.012,-.004],[.085,.004]]:[[.004,-.03],[.016,-.01],[.042,0],[.1,.004]])[j-g.length],p=skin(x0,z0,yt+e[1]),l=Math.hypot(p[0],p[2]*.35)||1;return[p[0]-Math.min(p[0],e[0]*(p[0]/l+.0)),p[1],p[2]-Math.sign(z0)*e[0]*Math.min(1,Math.abs(p[2])*.35/l)]};
  const f=sheet((i,j)=>{const[q,s]=ring[i],p=pt(q,j);return[p[0]*s,p[1],p[2]]},ring.length,nr,{wrap:true});
  // bonnet: from the shoulder all round to a line down the middle, slightly domed; it starts where the windscreen stands
  const from=c.findIndex(q=>q[1]>.64),nx=lo?3:8,hc=[];for(let k=from;k<=K;k++)hc.push([k,1]);for(let k=K-1;k>=from;k--)hc.push([k,-1]);
  const hood=sheet((i,j)=>{const[k,s]=hc[i],[x,y,z]=pt(c[k],nr-1),r=j/(nx-1),zs=.9+.54*ss(.6,1.86,z)**1.2,q=1-(1-r)*(1-r),ys=top(zs)+.042;return[x*(1-r)*s,y+(ys-y)*q,z+(zs-z)*r]},hc.length,nx,{inside:[0,0,.8],mid:nx-1});
  const back=c.findIndex(q=>q[1]>-1.62),shelf=sheet((i,j)=>{const[x,y,z]=pt(c[i],nr-1);return[x*(j-1),y,z]},back+1,3,{inside:[0,0,0]});
  return{paint:[f((i,j)=>j>0)],sill:[f((i,j)=>j===0)],hood:hood(),shelf:shelf(),c,pt}}

// ---- cabin: columns from the middle of the windscreen round to the middle of the rear window. [x,z] at the shoulder, [x,z] and height at the roof
const ST=[[0,.93,0,.2,1.432],[.6,.835,.475,.125,1.402],[.742,.665,.572,.0,1.388],[.762,-.2,.592,-.235,1.392],[.762,-.285,.592,-.31,1.392],[.75,-1.03,.584,-1.0,1.378],[.7,-1.58,.55,-1.37,1.362],[.58,-1.705,.47,-1.46,1.372],[0,-1.77,0,-1.52,1.4]];
const roofC=curve([[-1.52,1.4],[-1.1,1.458],[-.5,1.482],[-.1,1.476],[.2,1.432]]);
function cabin(lo){const s=[0];for(let i=1;i<ST.length;i++)s.push(s[i-1]+Math.hypot(ST[i][0]-ST[i-1][0],ST[i][1]-ST[i-1][1]));const F=[0,1,2,3,4].map(k=>curve(ST.map((q,i)=>[s[i],q[k]]))),div=lo?[2,1,1,1,1,1,1,2]:[6,3,6,1,5,4,3,5],u=[],zone=[];div.forEach((n,i)=>{for(let k=0;k<n;k++){u.push(s[i]+(s[i+1]-s[i])*k/n);zone.push(i)}});u.push(s.at(-1));
  const K=u.length-1,rows=lo?[0,.08,.9,1]:[0,.045,.07,.25,.5,.72,.885,.915,1],nr=rows.length+(lo?1:2),pt=(k,j)=>{const[xb,zb,xr,zr,yr]=F.map(f=>f(u[k])),r=j<rows.length?rows[j]:1,b=Math.sin(PI*r)*.017,p=[xb+(xr-xb)*r+b*(xb>.3?1:xb/.3),top(zb)+(yr-top(zb))*r,zb+(zr-zb)*r];
    if(j>=rows.length){const e=lo?[[.04,.018]]:[[.012,.012],[.04,.022]],q=e[j-rows.length],l=Math.hypot(p[0],(p[2]+.6)*.6)||1;p[0]-=q[0]*p[0]/l;p[2]-=q[0]*(p[2]+.6)*.6/l;p[1]=Math.min(p[1]+q[1],xr<.02?yr+q[1]*.4:9)}return p};
  const ring=[...u.map((_,i)=>[i,1]),...u.slice(1,-1).map((_,i)=>[u.length-2-i,-1])],f=sheet((i,j)=>{const[k,s]=ring[i],p=pt(k,j);return[p[0]*s,p[1],p[2]]},ring.length,nr,{wrap:true,inside:[0,1,-.5]}),zi=i=>i<K?zone[i]:zone[2*K-1-i],bot=lo?1:2,tp=rows.length-(lo?2:3);
  const pane=(i,j)=>j>=bot&&j<tp&&[0,2,4,7].includes(zi(i)),rub=(i,j)=>!lo&&!pane(i,j)&&(j>=bot-1&&j<tp+1&&[0,2,3,4,7].includes(zi(i))||j===0);
  const nx=lo?5:11,rf=sheet((i,j)=>{const[x,y,z]=pt(i,nr-1),q=j/(nx-1)*2-1;return[x*q,y+Math.max(0,roofC(z)+.012-y)*(1-q*q),z]},K+1,nx,{inside:[0,0,0]});
  return{paint:[f((i,j)=>!pane(i,j)&&!rub(i,j)),rf()],rubber:[f(rub)],glass:f(pane),pt,K,u}}

// a piece of the nose or tail skin, lifted a little: t from 0 (side) to 1 (middle), between two heights that may slope
const patch=(front,s,t0,t1,y0,y1,out=.004,nu=10,nv=5)=>{const n=front?NF:NR,at=(t,y)=>{const a=t*PI/2,x=BM*Math.pow(Math.max(1e-13,Math.cos(a)),2/n),z=(front?1:-1)*AM*Math.pow(Math.max(1e-13,Math.sin(a)),2/n);return skin(x,z,y)},f=v=>typeof v==='function'?v:()=>v,a=f(y0),b=f(y1);return sheet((i,j)=>{const k=i/(nu-1),t=t0+(t1-t0)*k,y=a(k)+(b(k)-a(k))*j/(nv-1),p=at(t,y);return[p[0]*s,p[1],p[2]]},nu,nv)(undefined,out)};
// headlamp and tail lamp outlines, shared by the painted lamps and the glowing ones
const HL=(s,o)=>patch(true,s,.47,.79,k=>.605-.03*k,k=>.735-.05*k*k,o,12),TL=(s,o)=>patch(false,s,.43,.69,k=>.655+.015*k,k=>.9-.025*k,o,12),RL=(s,o)=>patch(false,s,.695,.765,.69,.78,o,5,3);
// thin dark joints between panels, drawn on the skin
const seam=(s,L)=>{const w=.0045,p=L.flatMap((a,i)=>{const b=L[i+1];return b?[0,1,2,3,4,5].map(k=>[a[0]+(b[0]-a[0])*k/6,a[1]+(b[1]-a[1])*k/6]):[a]}).map(([z,y])=>{const q=skin(plan(z),z,y);return[q[0]*s,q[1],q[2]]});return sheet((i,j)=>{const a=p[Math.max(0,i-1)],b=p[Math.min(p.length-1,i+1)],dz=b[2]-a[2],dy=b[1]-a[1],l=Math.hypot(dz,dy)||1,e=(j?1:-1)*w;return[p[i][0],p[i][1]+dz/l*e,p[i][2]-dy/l*e]},p.length,2,{inside:[0,.6,p[0][2]]})(undefined,.0042)};

// tyre and alloy wheel, axle along x, outer face towards +x
export const wheel=(lo=false)=>{const R=CAR.r,lathe=(pts,n)=>new T.LatheGeometry(pts.map(p=>new T.Vector2(...p)),n).rotateZ(-PI/2),o=[];
  if(lo)return[[new T.CylinderGeometry(R,R,.18,12).rotateZ(PI/2),DARK,undefined,'matt'],[new T.CylinderGeometry(R*.64,R*.64,.19,10).rotateZ(PI/2),'#a9afb4',undefined,'metal']];
  o.push([lathe([[.2,-.082],[.262,-.09],[.288,-.082],[.299,-.062],[.3,0],[.299,.062],[.288,.082],[.262,.09],[.2,.082]],32),DARK,undefined,'matt'],[lathe([[.205,.083],[.212,.074],[.196,.066],[.186,.02],[.18,-.06]],28),'#b9bfc4',undefined,'metal'],[lathe([[.2,-.05],[0,-.05]],20),'#2a2d30',undefined,'matt'],[new T.CylinderGeometry(.125,.125,.02,20).rotateZ(PI/2),'#7d8388',M(-.02,0,0),'metal']);
  for(let i=0;i<5;i++){const a=i/5*PI*2;for(const e of[-.13,.13])o.push([cham(.026,.155,.03,.007),'#c6cbd0',new T.Matrix4().makeRotationX(a+e).multiply(M(.057,.118,0,0,0,.06)),'metal'])}
  o.push([lathe([[.0,.079],[.036,.078],[.05,.066],[.054,.04]],18),'#d3d7da',undefined,'metal'],[new T.CylinderGeometry(.02,.02,.008,12).rotateZ(PI/2),'#3a3f43',M(.08,0,0),'gloss']);for(let i=0;i<4;i++){const a=i/4*PI*2+.4;o.push([new T.CylinderGeometry(.006,.006,.012,6).rotateZ(PI/2),'#5a6065',M(.072,Math.cos(a)*.037,Math.sin(a)*.037),'metal'])}return o};
export const AT=[[CAR.track,CAR.front],[-CAR.track,CAR.front],[CAR.track,CAR.rear],[-CAR.track,CAR.rear]];   // left front, right front, left rear, right rear
const seatP=(x,z,c='#3b3f45',w=.46)=>[[cham(w,.15,.52,.05),c,M(x,.335,z+.03,-.1),'cloth'],[cham(w,.62,.14,.055),c,M(x,.68,z-.26,-.37),'cloth'],[cham(w*.55,.16,.1,.04),c,M(x,1.06,z-.4,-.2),'cloth']];

// ---- the models. far: a light version for the distance
const memo={};
function parts(lo){const B=shell(lo),C=cabin(lo),paint=[...B.paint,B.hood,...C.paint].map(g=>[g,'#fff',undefined,'gloss']),trim=B.sill.map(g=>[g,TRIM,undefined,'matt']),glass=C.glass;trim.push(...C.rubber.map(g=>[g,'#141618',undefined,'matt']));
  // floor and the dark inside of the wheel arches
  trim.push([new T.BoxGeometry(1.16,.05,3.2),DARK,M(0,.25,0),'matt'],[new T.BoxGeometry(1.52,.05,1.66),DARK,M(0,.25,-.015),'matt']);for(const e of[1,-1])trim.push([new T.BoxGeometry(1.3,.05,.14),DARK,M(0,.262,e*1.6),'matt'],[new T.BoxGeometry(1.02,.05,.1),DARK,M(0,.262,e*1.7),'matt']);if(lo)trim.push([new T.BoxGeometry(1.2,.42,3.02),'#0c0d0e',M(0,.47,0),'matt']);if(!lo)for(const c of[CAR.front,CAR.rear])for(const s of[1,-1])trim.push([sheet((i,j)=>{const a=i/14*PI,z=c-AR*1.002*Math.cos(a),y=CAR.r+AR*1.002*Math.sin(a);return[s*(j?.5:skin(plan(z),z,Math.max(y,.3))[0]-.004),y,z]},15,2,{inside:[s*.65,CAR.r+.6,c],flip:s<0})(),'#0e0f10',undefined,'matt'],[new T.CircleGeometry(AR,16).rotateY(s*PI/2),'#0c0d0e',M(s*.5,CAR.r,c),'matt']);
  // lamps, grille, plates
  for(const s of[1,-1])trim.push([HL(s,.004),lo?'#dfe3e3':'#6f787d',undefined,'gloss'],[TL(s,.004),'#a3141a',undefined,'gloss']);
  trim.push([patch(true,1,.8,1,.335,.45,.004,6,3),DARK,undefined,'matt'],[patch(true,-1,.8,1,.335,.45,.004,6,3),DARK,undefined,'matt'],[cham(.5,.105,.014,.004),'#f1f1ea',M(0,.5,1.905),'paint'],[cham(.5,.105,.014,.004),'#f0c431',M(0,.56,-1.897),'paint']);
  if(lo)return{paint,trim,glass,B,C};
  for(const s of[1,-1]){// inner lamp details under the painted glass, indicators, fog lamps, handles, mirrors, joints
    trim.push([patch(true,s,.485,.535,.614,.724,.0055,4,4),'#e8902a',undefined,'gloss'],[patch(true,s,.553,.65,k=>.604-.01*k,k=>.722-.01*k,.0055,7,4),'#f7f8f4',undefined,'gloss'],[patch(true,s,.668,.772,k=>.593-.01*k,k=>.706-.014*k,.0055,7,4),'#f2f4f0',undefined,'gloss'],[RL(s,.004),'#e9e6e2',undefined,'gloss'],[patch(false,s,.45,.67,k=>.735+.008*k,k=>.775+.006*k,.0055,8,3),'#e07a1f',undefined,'gloss'],
      [new T.CylinderGeometry(.036,.036,.02,14).rotateX(PI/2),'#e3e6e2',M(s*.605,.39,1.79,0,s*.35),'gloss'],[new T.TorusGeometry(.043,.009,6,16),TRIM,M(s*.605,.39,1.797,0,s*.35),'matt']);
    for(const[z,y]of[[-.07,.86],[-.9,.875]]){const p=skin(plan(z),z,y);paint.push([cham(.022,.026,.17,.009),'#fff',M(s*(p[0]+.014),y,z),'gloss'])}
    paint.push([loft([[-.05,0,.075,.052,2.6],[0,0,.1,.068,2.8],[.05,.004,.088,.058,2.6],[.085,.004,.045,.03,2.4]],14),'#fff',M(s*.905,.995,.6,0,s*.12),'gloss']);trim.push([loft([[-.004,0,.082,.055,3],[.002,0,.084,.056,3]],14),'#8fa0a8',M(s*.902,.995,.548,0,s*.12),'gloss'],rod([s*.76,.955,.62],[s*.85,.975,.62],.016,DARK));
    trim.push([seam(s,[[.72,.31],[.75,.45],[.775,.62],[.745,.78],[.69,.885]]),'#0b0c0d',undefined,'matt'],[seam(s,[[-.245,.31],[-.245,.5],[-.245,.72],[-.245,.905]]),'#0b0c0d',undefined,'matt'],[seam(s,[[-.8,.31],[-.815,.5],[-.86,.66],[-.96,.8],[-1.02,.915]]),'#0b0c0d',undefined,'matt'],[seam(s,[[.72,.31],[.4,.31],[.1,.31],[-.245,.31],[-.5,.31],[-.8,.31]]),'#0b0c0d',undefined,'matt']);}
  for(const x of[.5,-.02]){const on=(a,r)=>{const z=.93-.16*Math.abs(a)**2,b=top(z);return[a,b+(1.43-b)*r+.012,z-.73*r+.012]};trim.push(rod(on(x,.035),on(x-.12,.075),.007,DARK,6),bend([0,.25,.5,.75,1].map(k=>on(x+.02-.5*k,.055+.045*k)),.006,DARK,10,5))}
  paint.push([loft([[-.13,-.012,.43,.007,3],[-.06,-.002,.47,.013,3],[.03,.004,.49,.013,3],[.1,0,.47,.006,3]],20),'#fff',M(0,1.396,-1.47),'gloss'],[cham(.62,.028,.03,.01),'#fff',M(0,.655,-1.876),'gloss']);
  // grille bar, lower grille slats, number plates with dark strokes, rear bumper insert, exhaust, wiper, aerial
  const slat=y=>[patch(true,1,.8,1,y,y+.012,.007,6,2),patch(true,-1,.8,1,y,y+.012,.007,6,2)].map(g=>[g,'#4a4f54',undefined,'matt']);trim.push(...slat(.36),...slat(.39),...slat(.42),[patch(true,1,.74,1,.6,.632,.005,6,3),TRIM,undefined,'gloss'],[patch(true,-1,.74,1,.6,.632,.005,6,3),TRIM,undefined,'gloss'],[patch(true,1,.74,1,.633,.64,.0065,6,2),CHR,undefined,'metal'],[patch(true,-1,.74,1,.633,.64,.0065,6,2),CHR,undefined,'metal'],[patch(false,1,.55,1,.31,.4,.004,8,3),TRIM,undefined,'matt'],[patch(false,-1,.55,1,.31,.4,.004,8,3),TRIM,undefined,'matt'],[new T.CylinderGeometry(.026,.026,.16,12).rotateX(PI/2),'#8d9398',M(-.45,.24,-1.83),'metal'],rod([0,1.44,-1.33],[0,1.58,-1.46],.0035,DARK,5));
  for(const[z,f,y]of[[1.915,1,.5],[-1.907,-1,.56]])for(let i=0;i<9;i++)if(i!==4)trim.push([cham(.026+(i*7%3)*.006,.056,.004,.001),'#15171a',M((i-4)*.05*f,y,z),'matt']);
  return{paint,trim,glass,B,C}}
export function carModel(lo=false){const k=lo?'far':'near';if(memo[k])return memo[k];const{paint,trim,glass}=parts(lo),t=[...trim,[glass,'#1a2126',undefined,'gloss']];for(const[x,z]of AT)for(const p of wheel(lo))t.push([p[0],p[1],M(x,CAR.r,z,0,x>0?0:PI).multiply(p[2]||new T.Matrix4()),p[3]]);
  if(!lo)t.push([cham(1.2,.24,.5,.04),'#22262a',M(0,.86,.5),'matt']);return memo[k]={paint:merge(paint),trim:merge(t)}}
// the inner side of a surface
const inner=(g,o=.014)=>{const p=g.attributes.position.array,n=g.attributes.normal.array,P=[],N=[];for(let i=0;i<p.length;i+=9)for(const k of[0,6,3])for(let c=0;c<3;c++){P.push(p[i+k+c]-n[i+k+c]*o);N.push(-n[i+k+c])}const q=new T.BufferGeometry();q.setAttribute('position',new T.Float32BufferAttribute(P,3));q.setAttribute('normal',new T.Float32BufferAttribute(N,3));return q};
// the car you sit in: open glass and a cabin
export function driveModel(){if(memo.drive)return memo.drive;const{paint,trim,glass,B,C}=parts(false),in_=[],W=CAR.wheel;trim.push([B.shelf,'#26292c',undefined,'matt'],...C.paint.map(g=>[inner(g),'#a9a69e',undefined,'matt']),...C.rubber.map(g=>[inner(g,.01),'#1b1d1f',undefined,'matt']));
  in_.push([loft([[.3,.8,.7,.1,5],[.42,.86,.71,.125,5],[.62,.88,.71,.105,4],[.82,.885,.6,.05,4]],22),'#2a2d31',undefined,'matt'],[cham(.3,.2,.07,.02),'#1b1d20',M(0,.78,.33,-.12),'gloss'],[cham(.24,.12,.012,.004),'#24364a',M(0,.815,.293,-.12),'gloss'],[loft([[.28,.95,.17,.035,3],[.42,.955,.16,.04,3]],14),'#1d2023',M(W[0],0,0),'matt'],...[-.075,.075].map(x=>[new T.CylinderGeometry(.052,.052,.008,20).rotateX(PI/2-.25),'#e9ecea',M(W[0]+x,.925,.302),'gloss']),
    [cham(.24,.22,.7,.04),'#2a2d31',M(0,.38,.05),'matt'],rod([0,.48,.12],[0,.62,.09],.01,CHR),ball(.026,0,.635,.088,'#17191b'),...seatP(-.37,-.24),...seatP(.37,-.24),...seatP(0,-1.04,'#3b3f45',1.16),rod([W[0],W[1]-.01,W[2]+.02],[W[0],W[1]-.12,.36],.026,'#1d1f22'),[cham(1.46,.05,2.5,.01),'#26282b',M(0,.29,-.2),'matt'],...[1,-1].map(s=>[cham(.04,.42,1.7,.015),'#33373b',M(s*.735,.7,-.25),'cloth']),[cham(.2,.05,.02,.008),'#1a1c1e',M(0,1.335,.13),'gloss'],[sheet((i,j)=>{const u=i/8*2-1,z=.1-j/8*1.5;return[u*.52,1.4+(1-u*u)*.04-Math.abs(z+.6)*.02,z]},9,9,{inside:[0,3,0]})(),'#cfc9bd',undefined,'cloth']);
  const steer=merge([[new T.TorusGeometry(.18,.0145,9,34),'#1a1c1f',undefined,'matt'],[cham(.13,.1,.035,.015),'#22252a',undefined,'matt'],...[0,2.2,-2.2].map(a=>[cham(.034,.13,.018,.006),'#2b2f34',new T.Matrix4().makeRotationZ(a+PI).multiply(M(0,.105,0)),'matt'])]);
  return memo.drive={paint:merge(paint),trim:merge([...trim,...in_]),glass,steer,wheel:merge(wheel()),head:join([HL(1,.0065),HL(-1,.0065)]),tail:join([TL(1,.0065),TL(-1,.0065)]),rev:join([RL(1,.0065),RL(-1,.0065)])}}
const join=L=>{const g=new T.BufferGeometry();for(const a of['position','normal'])g.setAttribute(a,new T.Float32BufferAttribute(L.flatMap(q=>[...q.attributes[a].array]),3));return g};
