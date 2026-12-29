// Walls are line segments with a height range; the player is a circle. Floors are looked up, so stairs and lifts just work.
export class Colliders{
  constructor(cell=8){this.c=cell;this.m=new Map()}
  _put(x0,z0,x1,z1,o){const c=this.c;for(let i=Math.floor(x0/c);i<=Math.floor(x1/c);i++)for(let j=Math.floor(z0/c);j<=Math.floor(z1/c);j++){const k=i*4096+j;let a=this.m.get(k);if(!a)this.m.set(k,a=[]);a.push(o)}}
  seg(ax,az,bx,bz,y0,y1,ref,soft){this._put(Math.min(ax,bx)-.5,Math.min(az,bz)-.5,Math.max(ax,bx)+.5,Math.max(az,bz)+.5,{ax,az,bx,bz,y0,y1,ref,soft})}
  circle(x,z,r,y0,y1,ref,big){this._put(x-r-.5,z-r-.5,x+r+.5,z+r+.5,{ax:x,az:z,bx:x,bz:z,y0,y1,r,ref,big})}   // big: stops cars only
  box(pts,y0,y1,ref,soft=true){pts.forEach((p,i)=>{const q=pts[(i+1)%pts.length];this.seg(p[0],p[1],q[0],q[1],y0,y1,ref,soft)})}
  // forget everything that belongs to ref around a place
  drop(ref,x,z,r=3){const c=this.c;for(let i=Math.floor((x-r)/c);i<=Math.floor((x+r)/c);i++)for(let j=Math.floor((z-r)/c);j<=Math.floor((z+r)/c);j++){const k=i*4096+j,a=this.m.get(k);if(a)this.m.set(k,a.filter(s=>s.ref!==ref))}}
  at(x,z){return this.m.get(Math.floor(x/this.c)*4096+Math.floor(z/this.c))||[]}
  resolve(p,r,h=1.6,car=false){let hit=false;for(const s of this.at(p.x,p.z)){if(s.big&&!car||s.ref&&!s.ref.on||p.y>=s.y1||p.y+h<=s.y0)continue;
    const dx=s.bx-s.ax,dz=s.bz-s.az,l=dx*dx+dz*dz,t=l?Math.max(0,Math.min(1,((p.x-s.ax)*dx+(p.z-s.az)*dz)/l)):0,ex=p.x-s.ax-t*dx,ez=p.z-s.az-t*dz,d=Math.hypot(ex,ez),R=r+(s.r||0);
    if(d<R&&d>1e-6){p.x+=ex/d*(R-d);p.z+=ez/d*(R-d);hit=true}}return hit}
  ray(x,y,z,dx,dy,dz,max){ // distance to the first wall along a ray
    for(let d=.2;d<max;d+=.2){const px=x+dx*d,py=y+dy*d,pz=z+dz*d;for(const s of this.at(px,pz)){if(s.big||s.ref&&!s.ref.on||s.soft||py>s.y1||py<s.y0)continue;const ex=s.bx-s.ax,ez=s.bz-s.az,l=ex*ex+ez*ez,t=l?Math.max(0,Math.min(1,((px-s.ax)*ex+(pz-s.az)*ez)/l)):0;if(Math.hypot(px-s.ax-t*ex,pz-s.az-t*ez)<.16+(s.r||0))return d-.2}}return max}}
