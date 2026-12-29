// Pure 2D helpers in metres. x = east, z = south. A rect is {x,z,a,hu,hv}: centre, angle, half sizes.
export const inPoly=(x,z,p)=>{let c=false;for(let i=0,j=p.length-1;i<p.length;j=i++)if((p[i][1]>z)!==(p[j][1]>z)&&x<(p[j][0]-p[i][0])*(z-p[i][1])/(p[j][1]-p[i][1])+p[i][0])c=!c;return c};
export const inBuilding=(x,z,b)=>{if(!inPoly(x,z,b.rings[0]))return false;for(let i=1;i<b.rings.length;i++)if(inPoly(x,z,b.rings[i]))return false;return true};
export const area=p=>{let a=0;for(let i=0;i<p.length;i++){const q=p[(i+1)%p.length];a+=p[i][0]*q[1]-q[0]*p[i][1]}return a/2};
export const local=(r,u,v)=>[r.x+u*Math.cos(r.a)-v*Math.sin(r.a),r.z+u*Math.sin(r.a)+v*Math.cos(r.a)];
export const toLocal=(r,x,z)=>{const dx=x-r.x,dz=z-r.z,c=Math.cos(r.a),s=Math.sin(r.a);return[dx*c+dz*s,-dx*s+dz*c]};
export const corners=r=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>local(r,i*r.hu,j*r.hv));
export const inRect=(r,x,z,pad=0)=>{const[u,v]=toLocal(r,x,z);return Math.abs(u)<r.hu+pad&&Math.abs(v)<r.hv+pad};
export function overlap(A,B){
  const R=Math.hypot(A.hu,A.hv)+Math.hypot(B.hu,B.hv);if((A.x-B.x)**2+(A.z-B.z)**2>R*R)return false;
  const ca=corners(A),cb=corners(B);
  for(const a of[A.a,A.a+Math.PI/2,B.a,B.a+Math.PI/2]){const c=Math.cos(a),s=Math.sin(a);let a0=1e9,a1=-1e9,b0=1e9,b1=-1e9;
    for(const p of ca){const d=p[0]*c+p[1]*s;a0=Math.min(a0,d);a1=Math.max(a1,d)}
    for(const p of cb){const d=p[0]*c+p[1]*s;b0=Math.min(b0,d);b1=Math.max(b1,d)}
    if(a1<=b0+.01||b1<=a0+.01)return false}
  return true}
export function rectInside(b,r){
  for(const p of corners(r))if(!inBuilding(p[0],p[1],b))return false;
  const nu=Math.ceil(r.hu*2),nv=Math.ceil(r.hv*2);
  for(let i=0;i<=nu;i++)for(const v of[-r.hv,r.hv]){const p=local(r,-r.hu+2*r.hu*i/nu,v);if(!inBuilding(p[0],p[1],b))return false}
  for(let i=0;i<=nv;i++)for(const u of[-r.hu,r.hu]){const p=local(r,u,-r.hv+2*r.hv*i/nv);if(!inBuilding(p[0],p[1],b))return false}
  for(const g of b.rings)for(const p of g)if(inRect(r,p[0],p[1],-.05))return false;
  return true}
export const segDist=(x,z,a,b)=>{const dx=b[0]-a[0],dz=b[1]-a[1],l=dx*dx+dz*dz||1e-9,t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/l));return Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz)};
export const ringDist=(x,z,p,closed=true)=>{let m=1e9;for(let i=0;i<p.length-(closed?0:1);i++)m=Math.min(m,segDist(x,z,p[i],p[(i+1)%p.length]));return m};
export const rng=s=>{let a=(s*2654435761)>>>0;return()=>{a=(a+0x6D2B79F5)>>>0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return((t^t>>>14)>>>0)/4294967296}};
