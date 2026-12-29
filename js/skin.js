// Draws many people and dogs cheaply. Every visible character owns one row of a data texture that holds its bone
// matrices and clothing tints; each model is then drawn once per detail level with GPU instancing.
import * as T from '../vendor/three.module.js';
let shared=()=>({});export const useShared=f=>{shared=f};
export const RW=100,XT=93;                       // texels in a row, first texel after the bones
export async function unzip(url){const r=await fetch(url);if(!r.ok)throw Error(url+' '+r.status);let b=new Uint8Array(await r.arrayBuffer());
  if(b[0]===31&&b[1]===139)b=new Uint8Array(await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());return b}
export async function image(url,srgb=true,ani=6){const r=await fetch(url);if(!r.ok)throw Error(url+' '+r.status);const bmp=await createImageBitmap(await r.blob(),{premultiplyAlpha:'none',colorSpaceConversion:'none'});const t=new T.Texture(bmp);t.flipY=false;t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.anisotropy=ani;t.needsUpdate=true;t.onUpdate=()=>{bmp.close?.();t.onUpdate=null};return t}
// ---- model file: header, then delta-coded streams (see tools/people)
function decode(b){const v=new DataView(b.buffer,b.byteOffset),hl=v.getUint32(0,true),h=JSON.parse(new TextDecoder().decode(b.subarray(4,4+hl)));let o=4+hl;
  const S=(n,c,C)=>{const N=n*c,a=new C(N),lo=o,hi=o+N;for(let k=0,j=0;j<c;j++){let p=0;for(let i=0;i<n;i++,k++){const z=b[lo+k]|b[hi+k]<<8;p=(p+((z>>>1)^-(z&1)))<<16>>16;a[i*c+j]=p}}o+=N*2;return a},Y=(n,c,C)=>{const a=new C(n*c);for(let j=0;j<c;j++)for(let i=0;i<n;i++)a[i*c+j]=b[o++];return a};
  const n=h.n,P=S(n,3,Int16Array),N=Y(n,3,Int8Array),U=S(n,2,Uint16Array),J=Y(n,4,Uint8Array),Wt=Y(n,4,Uint8Array),tot=h.lod.reduce((x,y)=>x+y,0),I=S(tot,1,Uint16Array),p=new Float32Array(n*3),nn=new Float32Array(n*3);for(let i=0;i<n*3;i++){p[i]=P[i]*2.2/32767;nn[i]=N[i]/127}
  return{n,lod:h.lod,rig:h.rig,p,nn,U,J,Wt,I}}
const HEAD=`uniform highp sampler2D uB;attribute vec4 skI;attribute vec4 skW;attribute float aRow;varying vec3 vTs;varying vec3 vTt;varying vec3 vTl;
vec4 gT(int x){return texelFetch(uB,ivec2(x,int(aRow+.5)),0);}
mat4 gB(float b){int x=int(b+.5)*3;vec4 a=gT(x),c=gT(x+1),d=gT(x+2);return mat4(a.x,c.x,d.x,0.,a.y,c.y,d.y,0.,a.z,c.z,d.z,0.,a.w,c.w,d.w,1.);}
`,SK=`mat4 SK=gB(skI.x)*skW.x+gB(skI.y)*skW.y;if(skW.z>0.)SK+=gB(skI.z)*skW.z+gB(skI.w)*skW.w;vTs=gT(${XT}).rgb;vTt=gT(${XT+1}).rgb;vTl=gT(${XT+2}).rgb;
`;
const NOISE=`varying vec4 vBp;float hs(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}float nz(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z);}`;
export class Skins{
  constructor(scene,{rows=300,low=false}={}){this.scene=scene;this.rows=rows;this.low=low;this.n=0;this.data=new Float32Array(RW*4*rows);const t=this.tex=new T.DataTexture(this.data,RW,rows,T.RGBAFormat,T.FloatType);t.minFilter=t.magFilter=T.NearestFilter;t.generateMipmaps=false;t.needsUpdate=true;this.uB={value:t};this.list=[]}
  _patch(m,kind,extra={}){m.onBeforeCompile=s=>{Object.assign(s.uniforms,shared());s.uniforms.uB=this.uB;Object.assign(s.uniforms,extra);s.vertexShader=HEAD+(kind==='dog'?'varying vec4 vBp;\n':'')+s.vertexShader.replace('#include <uv_vertex>','#include <uv_vertex>\n'+SK+(kind==='dog'?'vBp=vec4(position,-normal.y);':'')).replace('#include <beginnormal_vertex>','vec3 objectNormal=normalize(mat3(SK)*normal);').replace('#include <begin_vertex>','vec3 transformed=(SK*vec4(position,1.)).xyz;');
      if(kind==='depth')return;
      let f='varying vec3 vTs;varying vec3 vTt;varying vec3 vTl;'+(extra.uNm?'uniform sampler2D uNm;':'')+(kind==='dog'?NOISE:'')+'\n'+s.fragmentShader;
      const mask=kind==='man'?'vec3 kM=vMapUv.y<.6?pow(texture2D(map,vec2(.33333+vMapUv.x*.66667,.6+vMapUv.y*.66667)).rgb,vec3(.4545)):vec3(0.);diffuseColor.rgb*=mix(vec3(1.),vTs,kM.r)*mix(vec3(1.),vTt,kM.g)*mix(vec3(1.),vTl,kM.b);':
        // dogs: the painted fur keeps its texture, its colour is replaced by two coat colours laid out in patches on the body
        `float kK=diffuseColor.a;diffuseColor.a=1.;const vec3 LU=vec3(.3,.59,.11);float dt=clamp(pow(dot(diffuseColor.rgb,LU)/max(dot(textureLod(map,vMapUv,6.).rgb,LU),.004),.75),.4,1.7);float pn=nz(vBp.xyz*vec3(8.,6.,5.)+vTt.z*31.)*.65+nz(vBp.xyz*19.+vTt.z*7.)*.12;pn+=(max(0.,vBp.w)*.2+.34*(1.-smoothstep(.03,.15,vBp.y)))*step(.05,vTt.y);float pt=smoothstep(.9-vTt.y*.72,.97-vTt.y*.72,pn+.25);diffuseColor.rgb=mix(diffuseColor.rgb,mix(vTs,vTl,pt)*dt*.95,(1.-kK)*vTt.x);`;
      f=f.replace('#include <map_fragment>','#include <map_fragment>\n'+mask).replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>\nroughnessFactor=${kind==='man'?'mix(roughnessFactor,.50,kM.r)':'.78'};`);
      if(extra.uNm)f=f.replace('#include <normal_fragment_maps>',`#include <normal_fragment_maps>
if(vMapUv.x<.5&&vMapUv.y<.6){vec2 q=vec2(vMapUv.x*2.,vMapUv.y/.6);vec3 mN=texture2D(uNm,q).xyz*2.-1.;mN.xy*=1.15;vec3 e0=dFdx(vViewPosition),e1=dFdy(vViewPosition);vec2 s0=dFdx(q),s1=dFdy(q);vec3 c1=cross(e1,normal),c0=cross(normal,e0),tt=c1*s0.x+c0*s1.x,bb=c1*s0.y+c0*s1.y;float dd=max(dot(tt,tt),dot(bb,bb)),sc=dd==0.?0.:inversesqrt(dd);normal=normalize(-tt*sc*mN.x+bb*sc*mN.y+normal*mN.z);}`);
      s.fragmentShader=f};m.customProgramCacheKey=()=>'skin-'+kind+(extra.uNm?'-n':'');return m}
  // (the blending above keeps hair-edge alpha out of the canvas, otherwise the page would shine through)
  // geometry and first texture; returns the model once it can be drawn
  async add(id,{base,file=id,tex=file,normal=null,kind='man',lods=4,cap=90}){const[b,map,nm]=await Promise.all([unzip(base+file+'.bin'),image(base+tex+'.webp'),normal?image(base+normal+'.webp',false):null]),d=decode(b),A=(a,c,n)=>new T.BufferAttribute(a,c,n);
    const at={position:A(d.p,3),normal:A(d.nn,3),uv:A(d.U,2,true),skI:A(d.J,4),skW:A(d.Wt,4,true)},ix=A(d.I,1);
    const dog=kind==='dog',o={side:dog?T.FrontSide:T.DoubleSide,shadowSide:T.BackSide,map,alphaTest:dog?0:.42},mat=dog&&!this.low?new T.MeshStandardMaterial({...o,roughness:.8,metalness:0}):this.low?new T.MeshLambertMaterial(o):new T.MeshStandardMaterial({...o,alphaToCoverage:true,roughness:.88,metalness:0,blending:T.CustomBlending,blendSrc:T.OneFactor,blendDst:T.ZeroFactor,blendSrcAlpha:T.ZeroFactor,blendDstAlpha:T.OneFactor});this._patch(mat,kind,nm?{uNm:{value:nm}}:{});
    const dep=this._patch(new T.MeshDepthMaterial(dog?{}:{map,alphaTest:.42}),'depth'),M={id,rig:d.rig,mat,g:[]};let st=0;
    d.lod.slice(0,lods).forEach((cnt,l)=>{const g=new T.InstancedBufferGeometry();for(const k in at)g.setAttribute(k,at[k]);g.setIndex(ix);g.setDrawRange(st,cnt);st+=cnt;const rows=new Float32Array(cap),ra=new T.InstancedBufferAttribute(rows,1);ra.setUsage(T.DynamicDrawUsage);g.setAttribute('aRow',ra);g.instanceCount=0;const m=new T.Mesh(g,mat);m.frustumCulled=false;m.castShadow=l<3;m.receiveShadow=true;m.customDepthMaterial=dep;m.visible=false;m.matrixAutoUpdate=false;this.scene.add(m);M.g.push({m,g,rows,ra,cap,n:0})});
    M.setMap=t=>{const old=mat.map;mat.map=t;if(!dog)dep.map=t;old?.dispose()};this.list.push(M);return M}
  begin(){this.n=0;for(const M of this.list)for(const g of M.g)g.n=0}
  // takes a row for this frame; returns where to write in `data`, or -1 when full
  row(M,lod){const g=M.g[Math.min(lod,M.g.length-1)];if(this.n>=this.rows||g.n>=g.cap)return-1;g.rows[g.n++]=this.n;return this.n++*RW*4}
  end(){for(const M of this.list)for(const g of M.g){g.g.instanceCount=g.n;g.m.visible=g.n>0;if(g.n){g.ra.clearUpdateRanges();g.ra.addUpdateRange(0,g.n);g.ra.needsUpdate=true}}
    if(this.n){const t=this.tex;t.clearUpdateRanges();for(let i=0;i<this.n;i++)t.updateRanges.push({start:i*RW*4,count:RW*4});if(this.n>this.rows*.6)t.clearUpdateRanges();t.needsUpdate=true}}
}
