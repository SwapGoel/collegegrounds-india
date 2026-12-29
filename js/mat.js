// The look of every surface: scanned materials in one texture array, reflections of the sky, lamp light inside rooms and two
// shadow maps (sharp around you, a wide one for the rest of the campus). Phones get the colours without bumps and shine.
import * as T from '../vendor/three.module.js';import {image,useShared} from './skin.js';
export const LOW=matchMedia('(pointer:coarse)').matches||/[?&]touch/.test(location.search);
// layer numbers inside the arrays; from 24 on: plain finishes without a scan
export const L={plaster:0,cement:1,concrete:2,brick:3,asphalt:4,flags:5,pavers:6,grass:7,lawn:8,moss:9,dirt:10,terrazzo:11,granite:12,tiles:13,wood:14,dark:15,steel:16,rust:17,cloth:18,bark:19,stone:20,boards:21,redstone:22,tar:23,paint:24,metal:25,gloss:26,matt:27};
export const AV=[[.5231,.5276,.5039],[.3233,.3032,.2536],[.4899,.4899,.4899],[.3488,.166,.106],[.1759,.1758,.1758],[.5121,.4136,.3176],[.227,.1431,.0993],[.0996,.1279,.0239],[.0792,.1407,.0128],[.3201,.296,.1016],[.1424,.1001,.0579],[.7021,.6504,.5791],[.4232,.327,.2534],[.9381,.9372,.9356],[.442,.1739,.047],[.1046,.0319,.0039],[.2257,.2309,.2399],[.1029,.0705,.0645],[.2241,.2045,.1844],[.1818,.1259,.0761],[.3973,.3224,.2341],[.1524,.0536,.0042],[.2767,.1153,.0534],[.0401,.0395,.0362]];
// per layer: metres per tile, colour strength, bump, roughness scale and offset
const P=[[2.5,.8,.7,.55,.42],[3,.6,.8,.5,.45],[3,.75,.8,.5,.4],[1.6,1,1.15,.4,.5],[2,1,1,.3,.62],[3,1,1,.4,.45],[2,1,1.1,.4,.5],[1.9,1,1.2,.3,.7],[1.8,1,1.2,.3,.7],[2.7,1,1,.3,.68],[2.7,1,1.1,.3,.7],[1.5,1,.3,.3,.16],[1.4,1,.25,.3,.16],[2.4,1,.6,.5,.1],[1.1,.85,.6,.5,.3],[1.1,.55,.5,.5,.3],[1.6,.5,.5,.5,.22],[2.3,1,1,.4,.5],[.32,.7,1.2,.2,.78],[1.2,1,1.5,.3,.68],[2.6,1,.8,.6,.2],[2.6,.9,.4,.5,.22],[1.4,1,.3,.4,.34],[4,1,1,.3,.6]];
export const SIZE=P.map(p=>p[0]);
const f=n=>Number.isInteger(n)?n+'.':String(n),N=P.length,tab=(n,k)=>`const float ${n}[${N}]=float[${N}](${P.map(p=>f(p[k])).join()});`,TABLE=tab('SZ',0)+tab('CS',1)+tab('BU',2)+tab('RS',3)+tab('RO',4)+`const vec3 AV[${N}]=vec3[${N}](${AV.map(a=>`vec3(${a.map(f)})`).join()});`;
const V4=T.Vector4,C=T.Color,v3=c=>`vec3(${(Array.isArray(c)?c:new C(c).toArray()).map(x=>x.toFixed(4))})`;
const blank=v=>{const t=new T.DataArrayTexture(new Uint8Array(4*N).fill(v),1,1,N);t.needsUpdate=true;return t},one=new T.DataTexture(new Uint8Array(4),1,1);one.needsUpdate=true;
// values shared by every shader: textures, sky colours, the building you are in
export const G={uA:{value:blank(128)},uN:{value:blank(128)},uSun:{value:new T.Vector3(0,1,0)},uZen:{value:new C()},uHor:{value:new C()},uGnd:{value:new C()},uEnv:{value:1},uIn:{value:0},uBox:{value:new V4(0,0,1,1)},uTop:{value:10},uGrid:{value:new T.Vector2()},uMask:{value:one},uRoom:{value:new C()},uDay:{value:new C()},uLampC:{value:new C()},uNight:{value:0},uTm:{value:0}};
T.Material.prototype.onBeforeCompile=function(s){Object.assign(s.uniforms,G)};useShared(()=>G);
export const LEAF={};
export async function loadSurfaces(base='assets/'){const get=async(u,srgb)=>{const b=await createImageBitmap(await(await fetch(base+u)).blob(),{premultiplyAlpha:'none',colorSpaceConversion:'none'}),c=document.createElement('canvas');c.width=b.width;c.height=b.height;const x=c.getContext('2d',{willReadFrequently:true});x.drawImage(b,0,0);b.close?.();const w=c.width,d=x.getImageData(0,0,w,c.height).data;if(!srgb)for(let i=1;i<d.length;i+=4)d[i]=255-d[i];
    // neighbours in the packed file bleed into the first and last rows of a layer: take the colour there from further inside
    const e=Math.max(3,Math.round(w/80)),lum=i=>d[i]*.3+d[i+1]*.59+d[i+2]*.11+.5;for(let l=0;l<c.height/w;l++)for(let r=0;r<e;r++)for(const[y,q]of[[r,2*e-r],[w-1-r,w-1-2*e+r]])for(let i=0;i<w;i++){const a=((l*w+y)*w+i)*4,b=((l*w+q)*w+i)*4,k=srgb?lum(a)/lum(b):1;for(let j=0;j<3;j++)d[a+j]=d[b+j]*k}
    const t=new T.DataArrayTexture(new Uint8Array(d.buffer),w,w,c.height/w);t.format=T.RGBAFormat;t.type=T.UnsignedByteType;t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=LOW?2:8;t.needsUpdate=true;t.onUpdate=()=>{t.image.data=null;t.onUpdate=null};return t};
  const[a,n]=await Promise.all([get(LOW?'surfs.webp':'surf.webp',true),LOW?null:get('surfn.webp',false)]);G.uA.value=a;if(n)G.uN.value=n;await Promise.all(['leafA','leafB','leafC','frond'].map(async k=>{const t=LEAF[k]=await image(base+k+'.webp',true,LOW?2:6);t.wrapS=t.wrapT=T.ClampToEdgeWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true}))}
// ---- additions to three's own lighting code
const K=T.ShaderChunk;
K.lights_pars_begin=`uniform vec3 uSun,uZen,uHor,uGnd,uRoom,uDay,uLampC;uniform float uEnv,uIn,uTop,uNight;uniform vec4 uBox;uniform vec2 uGrid;uniform sampler2D uMask;
const float LG=6.;
// how far inside the current building a point is: x inside or not, y distance from the outer walls
vec2 roomAt(vec3 w){
#ifdef OUTSIDE
 return vec2(0.);
#else
 if(uIn<.5||w.y>uTop)return vec2(0.);vec2 q=(w.xz-uBox.xy)/uBox.zw;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)return vec2(0.);vec2 m=texture2D(uMask,q).rg;return vec2(smoothstep(.42,.58,m.r),m.g);
#endif
}
vec3 skyRef(vec3 w,vec3 d,float r,float rm){
 float h=d.y,e=.04+r*.55;vec3 s=mix(uHor,uZen,pow(clamp(h,0.,1.),.5));float g=max(dot(d,uSun),0.);s+=uHor*pow(g,6.)*.35*(1.-uNight);s=mix(uGnd,s,smoothstep(-e,e,h));
#ifndef OUTSIDE
 if(rm>.0){float u=smoothstep(-.5,.6,d.y);vec3 c=uRoom*mix(.42,1.05,u);if(d.y>.04){float ce=(floor((w.y+.05)/3.6)+1.)*3.6-.18,t=(ce-w.y)/d.y;vec2 g=mod(w.xz+d.xz*t-uGrid+LG*.5,LG)-LG*.5,q=abs(g)-vec2(.7,.15);float k=r*t*.75+.03;c+=uLampC*2.6*smoothstep(k,-k,q.x)*smoothstep(k,-k,q.y)*min(1.,.42/((.7+k)*(.15+k)*4.))*smoothstep(26.,8.,t);}s=mix(s,c,rm);}
#endif
 return s;}
// lamps hang on a 6 m grid; the four nearest light a point
float lampAt(vec3 w,vec3 n){float ce=(floor((w.y+.05)/3.6)+1.)*3.6-.18,h=max(ce-w.y,.12),E=0.;vec2 b=floor((w.xz-uGrid)/LG);for(int i=0;i<4;i++){vec2 c=(b+vec2(float(i&1),float(i>>1)))*LG+uGrid-w.xz;c.x-=clamp(c.x,-.6,.6);vec3 l=vec3(c.x,h,c.y);float q=dot(l,l)+.12;E+=max(dot(n,l),0.)*h/(q*q);}return E;}
`+K.lights_pars_begin;
K.lights_fragment_maps+=`
#ifdef LEAFY
 irradiance*=1.75;
#endif
{vec3 wP=cameraPosition+(vec4(geometryPosition,0.)*viewMatrix).xyz,wN=inverseTransformDirection(geometryNormal,viewMatrix);vec2 rm=roomAt(wP);
#if defined( RE_IndirectDiffuse )
 if(rm.x>0.){float ed=1.-smoothstep(.5,.98,rm.y);irradiance=mix(irradiance,PI*(uRoom*mix(.66,1.,wN.y*.5+.5)+uDay*ed*.55)+uLampC*lampAt(wP,wN)*5.2,rm.x);}
#endif
#if defined( STANDARD ) && defined( RE_IndirectSpecular )
 {vec3 rv=reflect(-geometryViewDir,geometryNormal);rv=normalize(mix(rv,geometryNormal,material.roughness*material.roughness));rv=inverseTransformDirection(rv,viewMatrix);radiance+=skyRef(wP,rv,material.roughness,rm.x)*uEnv*mix(1.-.68*smoothstep(.22,.62,material.roughness),1.,metalnessFactor);}
#endif
}`;
{const s=K.lights_fragment_begin,i=s.indexOf('#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )'),end='#pragma unroll_loop_end\n#endif',j=s.indexOf(end,i)+end.length;if(i<0||j<end.length)throw Error('light chunk');
 K.lights_fragment_begin=s.slice(0,i)+`#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
 getDirectionalLightInfo( directionalLights[ 0 ], directLight );
 #if defined( USE_SHADOWMAP ) && NUM_DIR_LIGHT_SHADOWS > 0
 if ( receiveShadow ) {
  #define SHD(i) getShadow( directionalShadowMap[ i ], directionalLightShadows[ i ].shadowMapSize, directionalLightShadows[ i ].shadowIntensity, directionalLightShadows[ i ].shadowBias, directionalLightShadows[ i ].shadowRadius, vDirectionalShadowCoord[ i ] )
  #if NUM_DIR_LIGHT_SHADOWS > 1
   vec2 cE = abs( vDirectionalShadowCoord[ 0 ].xy / vDirectionalShadowCoord[ 0 ].w - .5 ); float cK = smoothstep( .43, .49, max( cE.x, cE.y ) );
   float cS = 1.; if ( cK < 1. ) cS = SHD(0); if ( cK > 0. ) cS = mix( cS, SHD(1), cK );
   directLight.color *= cS;
  #else
   directLight.color *= SHD(0);
  #endif
 }
 #endif
 RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
 #ifdef LEAFY
  // sunlight that shines through a leaf from behind
  reflectedLight.directDiffuse += directLight.color * diffuseColor.rgb * vec3( .62, .72, .18 ) * ( .10 + .55 * pow( max( dot( -geometryViewDir, directLight.direction ), 0. ), 3. ) );
 #endif
#endif`+s.slice(j)}
// slivers of triangles can give invalid numbers in single pixels, which the glow would blow up into white dots
K.opaque_fragment+=`
{uvec3 nq=floatBitsToUint(gl_FragColor.rgb)&uvec3(0x7fffffffu);if(max(nq.r,max(nq.g,nq.b))>=0x7f800000u)gl_FragColor.rgb=vec3(0.);}`;
// ---- material makers
export const std=(o={},r=.8,m=0)=>{const{roughness,metalness,...q}=o;return LOW?new T.MeshLambertMaterial(q):new T.MeshStandardMaterial({roughness:roughness??r,metalness:metalness??m,...q})};
const FN=`uniform mediump sampler2DArray uA,uN;${TABLE}
vec3 pert(vec3 n,vec3 e,vec2 uv,vec2 d){vec3 q0=dFdx(e),q1=dFdy(e);vec2 s0=dFdx(uv),s1=dFdy(uv);vec3 a=cross(q1,n),b=cross(n,q0),t=a*s0.x+b*s1.x,u=a*s0.y+b*s1.y;float m=max(dot(t,t),dot(u,u)),k=m==0.?0.:inversesqrt(m);return normalize(t*k*d.x+u*k*d.y+n);}
float h21(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}
float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h21(i),h21(i+vec2(1,0)),f.x),mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x),f.y);}
vec2 tN=vec2(0.);float tR=-1.,tM=-1.;
`;
// which coordinates the scan follows. 'uv': metres in uv, 'wall': along a flat upright wall, 'world': from above
const COORD={uv:'vQ=uv;',world:'{vec4 w=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nw=instanceMatrix*w;\n#endif\nvQ=(modelMatrix*w).xz;}',wall:'{vec4 w=vec4(transformed,1.);vec3 wn=objectNormal;\n#ifdef USE_INSTANCING\nw=instanceMatrix*w;wn=mat3(instanceMatrix)*wn;\n#endif\nw=modelMatrix*w;wn=normalize(mat3(modelMatrix)*wn);vQ=abs(wn.y)>.7?w.xz:vec2(dot(w.xz,vec2(wn.z,-wn.x)),w.y);}',
  part:`{int l=int(lay+.5);if(l<${N}){vQ=uv/SZ[l];vA=vec4(CS[l]*.85,BU[l],RS[l],RO[l]);vB=vec4(1./AV[l],float(l));}else{vQ=uv;vA=vec4(l==25?.7:0.,0.,0.,l==24?.5:l==25?.32:l==26?.1:.92);vB=vec4(1.,1.,1.,-1.);}}`};
// adds scanned detail to a material. body: GLSL that may change diffuseColor, tN (bump), tR (roughness) and tM (metal)
export function scan(m,{coord='uv',vhead='',body='',out=false,key,uni={},head='',end='',world=false}){const part=coord==='part',va='varying vec2 vQ;'+(part?'flat varying vec4 vA;flat varying vec4 vB;':'')+(world?'varying vec3 vWp;varying vec3 vWn;':'');
  m.onBeforeCompile=s=>{Object.assign(s.uniforms,G,uni);
    s.vertexShader=va+vhead+(part?'attribute float lay;'+TABLE:'')+'\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n'+(COORD[coord]||coord)+(world?'\n{vec4 w=vec4(transformed,1.);vec3 wn=objectNormal;\n#ifdef USE_INSTANCING\nw=instanceMatrix*w;wn=mat3(instanceMatrix)*wn;\n#endif\nvWp=(modelMatrix*w).xyz;vWn=normalize(mat3(modelMatrix)*wn);}':''));
    s.fragmentShader=(out?'#define OUTSIDE\n':'')+va+FN+s.fragmentShader.replace('void main() {',head+'\nvoid main() {').replace('#include <color_fragment>','#include <color_fragment>\n'+body).replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nif(tR>=0.)roughnessFactor=clamp(tR,.04,1.);').replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\nif(tM>0.)metalnessFactor=tM;').replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nif(tN!=vec2(0.))normal=pert(normal,-vViewPosition,vQ,tN*faceDirection);').replace('#include <opaque_fragment>',end+'\n#include <opaque_fragment>')};
  m.customProgramCacheKey=()=>'scan-'+key+coord+out+world+(m.defines?.LEAFY!==undefined);return m}
// models made of vertex-coloured parts; each part names its material
export const partMat=(o={},out=false)=>scan(std({vertexColors:true,...o},.8),{coord:'part',out,key:'part',body:`if(vB.w>=0.){diffuseColor.rgb*=mix(vec3(1.),texture(uA,vec3(vQ,vB.w)).rgb*vB.rgb,vA.x);${LOW?'':'vec3 q=texture(uN,vec3(vQ,vB.w)).rgb;tN=(q.xy*2.-1.)*vA.y;tR=q.b*vA.z+vA.w;'}}else{tR=vA.w;tM=vA.x;}`});
export const vmat=partMat(),omat=partMat({},true);           // things that may stand indoors, things that never do
// ground: a scan in its own colours, broken up with a second one so the repeat never shows
export const ground=({a,b=a,tint='#fff',tb=tint,mix:mx=.5,soft=.16,scale=.045,out=true,off=0,sat=1,rough=0,bump=1.1,end=''})=>
  scan(std({polygonOffset:off!==0,polygonOffsetFactor:-off,polygonOffsetUnits:-off*3},.9),{out,key:['g',a,b,tint,tb,mx,soft,scale,sat,rough,bump].join(),end,body:`{float n1=vn(vQ*${f(scale)}),n2=vn(vQ*${f(+(scale*4.3).toFixed(4))}+7.),n3=vn(vQ*.31+3.);float k=smoothstep(${f(+(mx-soft).toFixed(3))},${f(+(mx+soft).toFixed(3))},n1*.62+n2*.38);vec2 u=vQ/${f(P[a][0])},w=vec2(vQ.x*.8-vQ.y*.6,vQ.x*.6+vQ.y*.8)/${f(P[b][0])}*.83;float j=smoothstep(.35,.65,n3);
vec3 ca=mix(texture(uA,vec3(u,${f(a)})).rgb,texture(uA,vec3(w.yx*.77+.4,${f(a)})).rgb,j)*${v3(tint)};${a===b&&tint===tb?'vec3 cc=ca;':`vec3 cc=mix(ca,texture(uA,vec3(w,${f(b)})).rgb*${v3(tb)},k);`}cc*=.82+.36*mix(n1,n2,.5);cc=mix(vec3(dot(cc,vec3(.3,.6,.1))),cc,${f(sat)});diffuseColor.rgb*=cc;${LOW?'':`vec3 q=mix(texture(uN,vec3(u,${f(a)})).rgb,texture(uN,vec3(w,${f(b)})).rgb,k);tN=(q.xy*2.-1.)*${f(bump)};tR=clamp(q.b*.3+.66+${f(rough)},.1,1.);`}}`});
// interlocking paving in two colours
export const checker=(c1,c2,s=.3,off=0,out=true)=>scan(std({polygonOffset:off!==0,polygonOffsetFactor:-off,polygonOffsetUnits:-off*3},.8),{out,key:['ck',c1,c2,s].join(),body:`{vec2 c=vQ/${f(s)},i=floor(c),e=fract(c),g=min(e,1.-e);float o=mod(i.x+i.y,2.),h=h21(i),w=fwidth(c.x)+fwidth(c.y),j=smoothstep(.02,.055+w*.6,min(g.x,g.y));vec3 d=texture(uA,vec3(vQ/3.,1.)).rgb/AV[1],p=mix(${v3(c1)},${v3(c2)},o)*(.8+.4*h)*mix(vec3(1.),d,.7);diffuseColor.rgb*=mix(p*.42,p,mix(j,.86,clamp(w*1.3,0.,1.)));${LOW?'':'vec3 q=texture(uN,vec3(vQ/3.,1.)).rgb;tN=(q.xy*2.-1.)*.8;tR=.74+q.b*.2;'}}`});
// polished floor laid as tiles with thin joints
export const floorTiles=({a,tint='#fff',t2=null,s=.6,rough=.1,joint=.55,sat=1,out=false,off=0})=>scan(std({polygonOffset:off!==0,polygonOffsetFactor:-off,polygonOffsetUnits:-off*3},.3),{out,key:['fl',a,tint,t2,s,rough,joint,sat].join(),body:`{vec2 u=vQ/SZ[${a}],c=vQ/${f(s)},i=floor(c),e=fract(c),g=min(e,1.-e);float h=h21(i),w=fwidth(c.x)+fwidth(c.y),j=smoothstep(.0,.012+w*.7,min(g.x,g.y));u+=vec2(h,fract(h*7.3))*step(.01,${f(joint)});vec3 cc=texture(uA,vec3(u,${f(a)})).rgb;cc=mix(vec3(dot(cc,vec3(.3,.6,.1))),cc,${f(sat)})*${t2?`mix(${v3(tint)},${v3(t2)},mod(i.x+i.y,2.))`:v3(tint)}*(.94+.12*h);diffuseColor.rgb*=cc*mix(1.-${f(joint)}*(1.-clamp(w,0.,.8)),1.,j);${LOW?'':`vec3 q=texture(uN,vec3(u,${f(a)})).rgb;tN=(q.xy*2.-1.)*BU[${a}]*.4+(h-.5)*.006;tR=mix(.7,${f(rough)}+q.b*.12+vn(vQ*1.7)*.05,j);`}}`});
// painted plaster on flat walls; the material's own map keeps the paint scheme
export const wallPaint=(o,out=false,key='',lay=0)=>scan(std({...o},.75),{coord:'wall',out,key:'wp'+key+lay,body:`{vec2 u=vQ/SZ[${lay}];vec3 c=texture(uA,vec3(u,${f(lay)})).rgb/AV[${lay}],d=texture(uA,vec3(vQ/7.3+.3,1.)).rgb/AV[1];diffuseColor.rgb*=mix(vec3(1.),c,.8)*mix(vec3(1.),vec3(d.g),.13);${LOW?'':`vec3 q=texture(uN,vec3(u,${f(lay)})).rgb;tN=(q.xy*2.-1.)*.75;tR=q.b*.3+.5;`}}`});
// painted road lines, rubbed off in places
export const roadPaint=(c,off)=>scan(std({color:c,polygonOffset:true,polygonOffsetFactor:-off,polygonOffsetUnits:-off*3},.7),{out:true,key:'rp',body:'{float w=texture(uA,vec3(vQ/2.1,4.)).g*.7+texture(uA,vec3(vQ/5.7,1.)).g*.3;diffuseColor.rgb*=mix(.42,1.,smoothstep(.1,.22,w));}'});
const NOI='uniform float uTm;vec2 wv(vec2 p,float t){vec2 g=vec2(0.);float a=1.,f=1.;for(int i=0;i<4;i++){float k=float(i)*1.9+.4;vec2 d=vec2(cos(k),sin(k));float h=dot(p,d)*f+t*(1.1+f*.35);g+=d*cos(h+vn(p*f*.7+k)*3.)*a;a*=.62;f*=1.9;}return g;}';
export const water=(c,{amp=.06,scale=1.6,opacity=1,off=0}={})=>scan(std({color:c,transparent:opacity<1,opacity,depthWrite:opacity===1,polygonOffset:off!==0,polygonOffsetFactor:-off,polygonOffsetUnits:-off*3},.04),{coord:'world',out:true,key:'wt'+amp+scale,head:NOI,body:LOW?'diffuseColor.rgb*=.85+.3*vn(vQ*1.3+uTm*.2);':`tN=wv(vQ*${f(scale)},uTm)*${f(amp)}/(1.+dot(fwidth(vQ),vec2(6.)));tR=.05;`,end:'{float F=.03+.97*pow(1.-clamp(dot(normalize(vViewPosition),normal),0.,1.),5.);diffuseColor.a=mix(diffuseColor.a,1.,F);'+(LOW?'vec3 r=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);outgoingLight=mix(outgoingLight,skyRef(vec3(0.),r,.05,0.),F);':'')+'}'});
// a pane you can look through, with the sky in it at flat angles
export const glass=(c='#16211f',opacity=.24,out=true,o={})=>scan(std({color:c,transparent:true,opacity,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,...o},.05),{out,key:'gs',end:'{float F=.05+.95*pow(1.-abs(dot(normalize(vViewPosition),normal)),5.);diffuseColor.a=mix(diffuseColor.a,1.,F);'+(LOW?'vec3 r=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);outgoingLight=mix(outgoingLight,skyRef(vec3(0.),r,.05,0.),F);':'')+'}'});
// ---- the building you are in: a small map of its floor plan tells the shaders what is indoors
export function setRoom(b,inPlan){if(!b){G.uIn.value=0;return}const m=1.5,[x0,z0,x1,z1]=b.box,w=x1-x0+m*2,h=z1-z0+m*2,n=LOW?96:192,a=new Float32Array(n*n);for(let j=0;j<n;j++)for(let i=0;i<n;i++){let s=0;for(const[u,v]of[[.25,.3],[.75,.3],[.3,.75],[.75,.75]])s+=inPlan(x0-m+(i+u)/n*w,z0-m+(j+v)/n*h,b)?.25:0;a[j*n+i]=s}
  let q=Float32Array.from(a);const blur=(src,r,dx,dy)=>{const o=new Float32Array(n*n);for(let j=0;j<n;j++)for(let i=0;i<n;i++){let s=0,c=0;for(let k=-r;k<=r;k++){const X=i+k*dx,Y=j+k*dy;c++;if(X>=0&&Y>=0&&X<n&&Y<n)s+=src[Y*n+X]}o[j*n+i]=s/c}return o},rx=Math.max(1,Math.round(2.2/w*n)),rz=Math.max(1,Math.round(2.2/h*n));for(let k=0;k<2;k++)q=blur(blur(q,rx,1,0),rz,0,1);
  const d=new Uint8Array(n*n*4);for(let i=0;i<n*n;i++){d[i*4]=a[i]*255;d[i*4+1]=q[i]*255;d[i*4+3]=255}const t=new T.DataTexture(d,n,n);t.magFilter=t.minFilter=T.LinearFilter;t.needsUpdate=true;if(G.uMask.value!==one)G.uMask.value.dispose();G.uMask.value=t;G.uBox.value.set(x0-m,z0-m,w,h);G.uTop.value=b.top-.02;G.uGrid.value.set(x0+3,z0+3);G.uIn.value=1}
