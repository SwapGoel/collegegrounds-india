// The cycle and the motorbike you ride: a rig with turning wheels, a fork that steers, pedals, and lamps after dark. The two-wheeler
// itself (an entry of W.bikes) stays where it is and is hidden while the rig stands in for it.
import * as T from '../vendor/three.module.js';import {merge,BIKE} from './models.js';import {motoParts,MOTO,coat,bare} from './street.js';import {vmat,omat,partMat} from './mat.js';
const PI=Math.PI,clamp=(v,a,b)=>v<a?a:v>b?b:v;
// the parts once for everybody: yours and the ones other people ride
let S=null;export const shapes=()=>{if(S)return S;const p=motoParts(),[x,y,z]=MOTO.stem,fork=L=>merge(L).translate(-x,-y,-z);
  return S={moto:{paint:merge(coat(p.body)),trim:merge(bare(p.body)),fpaint:fork(coat(p.fork)),ftrim:fork(bare(p.fork)),wheel:merge(p.wheel(0,0))},cycle:{paint:BIKE.paint(),trim:BIKE.trim(),wheel:BIKE.wheel(),crank:BIKE.crank()}}};
export const AXIS=new T.Vector3(...MOTO.axis).normalize(),STEM=new T.Vector3(...MOTO.stem),HUB=new T.Vector3(0,MOTO.r,MOTO.front).sub(STEM);
// the light a single headlamp throws on the road
let beamT=null;export function beamMap(){if(beamT)return beamT;const c=document.createElement('canvas');c.width=64;c.height=128;const x=c.getContext('2d'),im=x.createImageData(64,128),sm=t=>t*t*(3-2*t);for(let j=0;j<128;j++)for(let i=0;i<64;i++){const u=((i+.5)/64-.5)*8,v=(j+.5)/128*18,e=Math.exp(-((u/(v*.24+.4))**2))*sm(clamp(v/2.6,0,1))/(1+(v/6)**2)*(1-sm(clamp((v-12)/6,0,1)))*sm(clamp((4-Math.abs(u))/1.2,0,1)),k=(j*64+i)*4;im.data[k]=im.data[k+1]=im.data[k+2]=255;im.data[k+3]=255*clamp(e,0,1)}x.putImageData(im,0,0);beamT=new T.CanvasTexture(c);beamT.colorSpace=T.SRGBColorSpace;return beamT}
export const beamG=()=>new T.PlaneGeometry(8,18).rotateX(-PI/2).translate(0,.035,9.9);
export const beamMat=()=>new T.MeshBasicMaterial({map:beamMap(),color:'#ffe6b8',transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending,polygonOffset:true,polygonOffsetFactor:-12,polygonOffsetUnits:-36});
export class TwoWheeler{
  constructor(scene,W){this.b=null;const s=shapes(),mk=(g,m,p,cast=true)=>{const q=new T.Mesh(g,m);q.castShadow=cast;q.receiveShadow=true;p.add(q);return q},glow=(g,c,k,p)=>{const q=mk(g,new T.MeshBasicMaterial({color:c}),p,false);q.material.color.multiplyScalar(k);q.receiveShadow=q.visible=false;return q};
    {const G=this.cycle=new T.Group();this.coat=partMat({});mk(s.cycle.paint,this.coat,G);mk(s.cycle.trim,vmat,G);this.w=BIKE.WHEELS.map(([y,z])=>{const m=mk(s.cycle.wheel,vmat,G);m.position.set(0,y,z);return m});this.c=mk(s.cycle.crank,vmat,G);this.c.position.set(0,...BIKE.CRANK);G.visible=false;scene.add(G)}
    {const G=this.moto=new T.Group();this.skin=partMat({},true);mk(s.moto.paint,this.skin,G);mk(s.moto.trim,omat,G);const F=this.fork=new T.Group();F.position.copy(STEM);G.add(F);mk(s.moto.fpaint,this.skin,F);mk(s.moto.ftrim,omat,F);const a=mk(s.moto.wheel,omat,F),b=mk(s.moto.wheel,omat,G);a.position.copy(HUB);b.position.set(0,MOTO.r,MOTO.rear);this.mw=[a,b];
      this.head=glow(new T.CylinderGeometry(.078,.078,.006,20).rotateX(PI/2).translate(0,.04,.139),'#fff0cf',2.6,F);this.tail=glow(new T.BoxGeometry(.13,.05,.008).translate(0,.76,-.944),'#ff2414',1,G);
      this.beam=mk(beamG(),beamMat(),scene,false);this.beam.receiveShadow=this.beam.visible=false;G.visible=false;scene.add(G)}
    this.W=W;this.sp=0}
  // b: what is ridden (or nothing), p: the rider, m: {v speed, steer, brake}, n: how dark it is
  show(b,p,dt,m,n){if(this.b!==b){if(this.b)this.b.visible=true;this.b=b;this.cycle.visible=this.moto.visible=false;if(b){b.visible=false;const G=this[b.kind];G.visible=true;(b.kind==='moto'?this.skin:this.coat).color.set(b.c||BIKE.RED)}}
    const lit=b?.kind==='moto';this.beam.visible=this.head.visible=lit&&n>0;this.tail.visible=lit&&(n>0||m.brake);if(!b)return;const G=this[b.kind];G.position.copy(b.position);G.quaternion.copy(b.quaternion);
    if(!lit){for(const w of this.w)w.rotation.x+=m.v*dt/.336;this.c.rotation.x=p.sp2||0;return}
    this.sp+=m.v*dt/MOTO.r;for(const w of this.mw)w.rotation.x=this.sp;this.fork.quaternion.setFromAxisAngle(AXIS,m.steer);this.tail.material.color.set('#ff2414').multiplyScalar(m.brake?3.2:1.1);
    this.beam.material.opacity=n*.6;this.beam.position.set(b.position.x,b.position.y,b.position.z);this.beam.rotation.y=b.rotation.y}}
