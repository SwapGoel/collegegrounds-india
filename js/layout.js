// Generates one storey's floor plan inside a building's real outline. Room positions are invented, not surveyed.
import {inBuilding,local,overlap,rectInside,rng,area} from './geo.js';
export const MUSEUM_R=34;
export const H=3.6;                       // storey height
export const STAIR={u0:-5,u1:2,hv:1.2};   // stair flight, in the core's local frame
export const LIFT={u:4.8,h:1.2};          // lift shaft centre and half size, same frame
const ROOM={ // width along the wall, depth, door offset along the wall
  bed:{w:4,d:4.4,door:1.1},class:{w:9.4,d:7.6,door:-3.2},lab:{w:8,d:6.4,door:-2.8},office:{w:4.4,d:4.4,door:1.2},ward:{w:5,d:4.6,door:1.4},cabin:{w:4.4,d:4.8,door:1.3},rlab:{w:8,d:6.4,door:-2.9},club:{w:7,d:5.4,door:2.4},wash:{w:4.6,d:4.8,door:1.3},bath:{w:7.2,d:5,door:2.5}};
const PLAN={hostel:['bed'],academic:['class','cabin','rlab','cabin','wash','lab','class','cabin'],office:['cabin','office','wash','office'],health:['ward','office','ward','wash'],library:['wash'],heritage:['class','cabin','cabin','rlab','wash'],workshop:['wash'],sports:['club','club','wash'],cafe:[]};
const FURN={
  bed:[['bed',-1.35,-1,0],['desk',1.2,-1.75,0],['chair',1.2,-1,Math.PI],['cupboard',-1.55,1.5,-Math.PI/2],['bucket',.1,-1.9,0]],
  class:[['board',-4.5,0,Math.PI/2],['podium',-3.5,-3.25,Math.PI/2],...[-.9,.9,2.7].flatMap(u=>[['bench',u,-1.9,-Math.PI/2],['bench',u,1.5,-Math.PI/2]])],
  lab:[['pcdesk',-2.4,-2.6,0],['chair',-2.4,-1.8,Math.PI],['pcdesk',-.4,-2.6,0],['chair',-.4,-1.8,Math.PI],['pcdesk',1.6,-2.6,0],['chair',1.6,-1.8,Math.PI],['labbench',1.4,1.2,0]],
  cabin:[['pcdesk',-.5,-.9,Math.PI],['chair',-.5,-1.75,0],['chair',-1,.35,Math.PI],['chair',.1,.35,Math.PI],['bookcase',-1.95,1.1,-Math.PI/2],['plant',1.8,-2,0]],
  rlab:[['labbench',-1.6,-1.2,0],['labbench',1.9,-1.2,0],['pcdesk',3.45,1.2,Math.PI/2],['chair',2.7,1.2,-Math.PI/2],['machine',-.2,1.3,0],['cupboard',.6,-2.85,0]],
  office:[['pcdesk',-.4,-1.2,0],['chair',-.4,-.4,Math.PI],['cupboard',-1.75,1.2,-Math.PI/2],['plant',1.7,-1.7,0]],
  club:[['table',-1,-.6,0],['chair',-1.7,-1.5,0],['chair',-.3,-1.5,0],['chair',-1.7,.3,Math.PI],['chair',-.3,.3,Math.PI],['cupboard',-3.1,1.4,-Math.PI/2],['notice',2.3,-2.55,0]],
  wash:[['stall',-1.55,-1.6,0],['stall',-.45,-1.6,0],['stall',.65,-1.6,0],['basin',-1.98,.9,-Math.PI/2]],
  bath:[...[-2.95,-1.8,-.65,.5].map(u=>['stall',u,-1.7,0]),['shower',1.65,-1.7,0],['shower',2.8,-1.7,0],['basin',-3.28,.6,-Math.PI/2],['basin',-2.2,2.12,Math.PI],['basin',-.2,2.12,Math.PI]],
  ward:[['bed',-1.5,-1,0],['bed',.9,-1,0],['cupboard',-1.9,1.6,-Math.PI/2]]};
export const SIZE={bed:[.55,1.05],desk:[.65,.35],chair:[.25,.25],cupboard:[.55,.3],board:[3.1,.09],podium:[.3,.23],bench:[1.25,.6],pcdesk:[.65,.38],labbench:[1.6,.5],plant:[.25,.25],
  shelf:[2,.3],table:[1.3,.55],cafetable:[.45,.45],counter:[2,.4],case:[.9,.5],cooler:[.25,.25],treadmill:[.45,.95],sofa:[1,.42],notice:[1.1,.08],bookcase:[.8,.22],bucket:[.16,.16],mcase:[1.2,.55],cabinet:[1,.3],gemcase:[1,.5],fossil:[.6,.6],tt:[1.37,.77],tv:[.8,.15],carrom:[.45,.45],pooltable:[1.3,.75],machine:[1.1,.55],stage:[4,1.6],stall:[.55,.75],shower:[.55,.75],basin:[.9,.28]};
export const coreRect=c=>({x:local(c,-.25,.9)[0],z:local(c,-.25,.9)[1],a:c.a,hu:6.45,hv:2.4});
export const doorRect=d=>{const h=d.r?1.5:2.5;return{x:d.x-d.nx*(h+.1),z:d.z-d.nz*(h+.1),a:d.a,hu:2.4,hv:h}};
const COMMON_R=40;   // hostels: common hall within this distance of the main door, bedrooms beyond it
export function layoutFloor(b,floor){
  const R=rng((b.seed||1)*31+floor*7),rooms=[],items=[],walls=[],labels=[],doors=[],hard=[],aisle=[];
  if(b.core)hard.push(coreRect(b.core));
  if(floor===0)for(const d of b.doors)hard.push(doorRect(d));
  if(b.pool&&floor===0)hard.push({...b.pool,hu:b.pool.hu+2,hv:b.pool.hv+2});
  for(const c of b.clear?.[floor?1:0]||[])hard.push(c);   // passages kept open by tools/build-map.mjs
  const free=r=>rectInside(b,r)&&!hard.some(h=>overlap(h,r));
  const put=(t,x,z,a)=>items.push({t,x,z,a,floor});
  // rooms along the walls
  const types=b.kind==='sports'&&floor===0?[]:PLAN[b.kind]||[],D0=b.doors[0],far=(x,z)=>Math.hypot(x-D0.x,z-D0.z);
  const hall=b.kind==='heritage'&&floor===0,audi=hall&&b.audi;if(audi)hard.push({...audi,room:true});
  let no=1,turn=floor;const mostly=/Lecture/.test(b.name||'');
  // hostels: bedrooms have no attached washroom, so each floor gets a common one at the corners of the building
  const build=(ty,p,q,L,t,nx,nz,ang)=>{const k=ROOM[ty],m=t+k.w/2,bx=p[0]+(q[0]-p[0])*m/L,bz=p[1]+(q[1]-p[1])*m/L;
    const at=(d,hv)=>({x:bx+nx*d,z:bz+nz*d,a:ang,hu:k.w/2,hv}),room=at(k.d/2+.12,k.d/2),strip=at(k.d+1.1,.95);
    if(hall&&far(room.x,room.z)<MUSEUM_R||b.kind==='hostel'&&!floor&&ty==='bed'&&far(room.x,room.z)<COMMON_R||!free(room)||!rectInside(b,strip)||hard.some(h=>h.room&&overlap(h,strip))||aisle.some(h=>overlap(h,room)))return false;
    room.room=true;hard.push(room);aisle.push(strip);
    const n=(floor+1)*100+no++;rooms.push({...room,t:ty,n});
    const w=k.w/2,d=k.d/2,W=(u0,v0,u1,v1)=>walls.push([...local(room,u0,v0),...local(room,u1,v1)]);
    W(-w,-d,-w,d);W(w,-d,w,d);W(-w,d,k.door-.65,d);W(k.door+.65,d,w,d);
    const dp=local(room,k.door-.62,d);doors.push({x:dp[0],z:dp[1],a:ang});
    const lu=k.door+1.15<w-.1?k.door+1.15:k.door-1.15,lp=local(room,lu,d+.06);labels.push({x:lp[0],z:lp[1],a:ang,n:String(n),t:ty});
    for(const[it,u,v,ia]of FURN[ty]){const f=local(room,u,v);put(it,f[0],f[1],ang+ia)}
    return room};
  const wall=(ring,i)=>{const p=ring[i],q=ring[(i+1)%ring.length],L=Math.hypot(q[0]-p[0],q[1]-p[1]),a=Math.atan2(q[1]-p[1],q[0]-p[0]);let nx=-Math.sin(a),nz=Math.cos(a),ang=a;if(!inBuilding((p[0]+q[0])/2+nx*.4,(p[1]+q[1])/2+nz*.4,b)){nx=-nx;nz=-nz;ang=a+Math.PI}return[p,q,L,nx,nz,ang]};
  if(b.kind==='hostel'){const ring=b.rings[0],N=ring.length,cand=[];
    for(let i=0;i<N;i++){const[p,q,L,nx,nz,ang]=wall(ring,i);if(L<ROOM.bath.w+.4)continue;
      for(const e of[0,1]){const c=e?q:p,[p2,q2,L2]=wall(ring,e?(i+1)%N:(i+N-1)%N),o=e?q2:p2,convex=(o[0]-c[0])*nx+(o[1]-c[1])*nz>0;if(!convex)continue;
        cand.push([-Math.hypot(c[0]-b.c[0],c[1]-b.c[1])-Math.min(L,L2)*.3,()=>{for(let s=.15;s<Math.min(9,L-ROOM.bath.w-.1);s+=1){const r=build('bath',p,q,L,e?L-ROOM.bath.w-s:s,nx,nz,ang);if(r)return r}return false},c])}}
    cand.sort((x,y)=>x[0]-y[0]);const got=[];for(const[,make,c]of cand)if(!got.some(g=>Math.hypot(g[0]-c[0],g[1]-c[1])<24)&&make())got.push(c)}
  for(const ring of b.rings)for(let i=0;i<ring.length&&types.length;i++){
    const p=ring[i],q=ring[(i+1)%ring.length],L=Math.hypot(q[0]-p[0],q[1]-p[1]);if(L<4.4)continue;
    const a=Math.atan2(q[1]-p[1],q[0]-p[0]);let nx=-Math.sin(a),nz=Math.cos(a),flip=1;
    if(!inBuilding((p[0]+q[0])/2+nx*.4,(p[1]+q[1])/2+nz*.4,b)){nx=-nx;nz=-nz;flip=-1}
    const ang=flip>0?a:a+Math.PI;
    for(let t=.15;t<L-4;){let done=false;
      for(let ti=0;ti<types.length;ti++){const ty=mostly&&ti===0?'class':types[(turn+ti)%types.length],k=ROOM[ty];if(t+k.w>L-.1||(b.kind==='library'||b.kind==='workshop')&&rooms.length)continue;
        if(!build(ty,p,q,L,t,nx,nz,ang))continue;turn++;
        t+=k.w;done=true;break}
      if(!done)t+=1}
  }
  // furniture for the open floor area
  const base=b.core?b.core.a:b.doors[0]?.a||0,[x0,z0]=b.rings[0][0],ext=b.rings[0].reduce((m,p)=>Math.max(m,Math.hypot(p[0]-x0,p[1]-z0)),0);
  const grid=(set,su,sv,max=1e9,pad=.65,ok)=>{let n=0;const pu=pad[0]??pad,pv=pad[1]??pad;const o={x:x0,z:z0,a:base};
    for(let v=-ext;v<ext&&n<max;v+=sv)for(let u=-ext;u<ext&&n<max;u+=su){const p=local(o,u,v);if(!inBuilding(p[0],p[1],b)||ok&&!ok(p[0],p[1]))continue;
      const g=set[n%set.length],hu=Math.max(...g.map(i=>Math.abs(i[1])+(i[3]?Math.max(...SIZE[i[0]]):SIZE[i[0]][0]))),hv=Math.max(...g.map(i=>Math.abs(i[2])+(i[3]?Math.max(...SIZE[i[0]]):SIZE[i[0]][1])));
      const r={x:p[0],z:p[1],a:base,hu:hu+pu,hv:hv+pv};
      if(!free(r)||aisle.some(h=>overlap(h,r)))continue;
      hard.push(r);n++;for(const[t,du,dv,da]of g){const f=local(r,du,dv);put(t,f[0],f[1],base+da)}}};
  const TABLE=[['table',0,0,0],['chair',-.7,-.9,0],['chair',.7,-.9,0],['chair',-.7,.9,Math.PI],['chair',.7,.9,Math.PI]];
  const CAFE=[['cafetable',0,0,0],['chair',-.8,0,-Math.PI/2],['chair',.8,0,Math.PI/2]];
  const COUNTER=[['counter',0,0,0]],SH=[['shelf',0,0,0]],one=t=>[[t,0,0,0]];
  const top=b.levels-1;
  if(b.kind==='library'){
    if(floor===0){grid([COUNTER],9,9,2);grid([CAFE],3.6,3.4,16);grid([one('sofa'),one('plant'),one('cooler')],8,7,9);grid([SH],5.6,3,30)}
    else if(floor===top){grid([one('cooler')],20,20,2);grid([TABLE],4.6,4)}
    else{grid([one('pcdesk'),one('cooler')],14,14,4);grid([SH,SH,SH,TABLE],5.4,3.8)}}
  else if(hall){const near=(x,z)=>far(x,z)<MUSEUM_R;grid([one('fossil')],9,9,4,1,near);grid([one('mcase'),one('mcase'),one('mcase'),one('gemcase')],2.45,3.1,90,[.02,.6],near);grid([one('cabinet')],2.1,2.6,40,[.02,.55],near);
    if(audi){const o=(t,u,v)=>{const p=local(audi,u,v);put(t,p[0],p[1],audi.a)};o('stage',0,-audi.hv+2);for(let v=-audi.hv+5.4;v<audi.hv-1.6;v+=1.7)for(const u of audi.hu>5?[-3.2,3.2]:[-2])o('bench',u,v)}}
  else if(b.kind==='workshop'){grid([one('machine'),one('machine'),one('labbench')],4.6,4.4,110);grid([one('cupboard')],9,9,8)}
  else if(b.kind==='cafe'){grid([COUNTER],5,4,1,.4);grid([CAFE],3,2.6,6,.35)}
  else if(b.kind==='sports'){if(floor===0){grid([one('tt')],5.6,4.4,8,1);grid([one('pooltable')],5.4,4.4,4,1);grid([[['carrom',0,0,0],['chair',-.85,0,-Math.PI/2],['chair',.85,0,Math.PI/2]]],4,3.4,8);grid([COUNTER],10,8,1);grid([CAFE],3.4,3.2,14)}else if(floor===1)grid([one('treadmill')],2.6,3.6,20);grid([one('cooler'),one('sofa')],12,10,8)}
  else if(b.kind==='hostel'&&floor===0){const lobby=(x,z)=>far(x,z)<COMMON_R+4;grid([one('tt')],6,4.6,b.name==='Jasper Hostel'?6:2,1,lobby);grid([[['tv',0,-1.3,0],['sofa',0,1.2,Math.PI]]],8,7,b.name==='Jasper Hostel'?4:2,.65,lobby);if(/Sapphire|Diamond|Ruby/.test(b.name))grid([one('treadmill')],2.6,3.6,8);grid([COUNTER],10,8,3,.65,lobby);grid([[['carrom',0,0,0],['chair',-.85,0,-Math.PI/2],['chair',.85,0,Math.PI/2]]],4,3.4,3,.65,lobby);grid([TABLE],4.6,4,40,.65,lobby);grid([one('cooler'),one('sofa'),one('notice')],9,8,12)}
  else grid([one('sofa'),one('plant'),one('cooler'),one('notice')],9,7,floor?8:14);
  return{rooms,items,walls,labels,doors}}
export const DOOR_U=Object.fromEntries(Object.entries(ROOM).map(([k,v])=>[k,v.door]));
export const floorArea=b=>b.rings.reduce((s,r,i)=>s+(i?-1:1)*Math.abs(area(r)),0);
