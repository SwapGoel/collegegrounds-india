// Lectures and videos: the lists that come with the game, a search of all of YouTube when a key is set in config.js, and
// YouTube's own embedded player. Where a page may not load that player, every video is still one link away.
import {YOUTUBE_KEY} from './config.js';
let LEC=null;export const loadLectures=async()=>LEC||(LEC=await(await fetch('data/lectures.json')).json());
export const courses=s=>LEC?.[s]||[],subjects=()=>Object.keys(LEC||{});
export const watch=(id,list)=>id?`https://www.youtube.com/watch?v=${id}${list?'&list='+list:''}`:`https://www.youtube.com/playlist?list=${list}`;
export const results=q=>'https://www.youtube.com/results?search_query='+encodeURIComponent(q);
export const thumb=id=>`https://i.ytimg.com/vi/${id}/mqdefault.jpg`;
const all=()=>Object.entries(LEC||{}).flatMap(([s,L])=>L.flatMap(c=>c.v.map(([id,t])=>({id,t,c:c.c,s,k:c.t,l:c.l}))));
export const someLectures=(n,s)=>{const L=all().filter(v=>!s||v.s===s),o=[],seen=new Set();for(let i=0;i<400&&o.length<Math.min(n,L.length);i++){const v=L[Math.random()*L.length|0],k=s?v.id:v.s;if(!seen.has(k)){seen.add(k);o.push(v)}}return o};
// ---- search. A pasted link or a bare video code plays at once
export function linkIn(q){q=q.trim();const m=/(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#\s]*&)?v=|embed\/|shorts\/|live\/|v\/))([\w-]{11})/.exec(q),l=/[?&]list=([\w-]{10,60})/.exec(q);return m||l&&/youtu/.test(q)?{id:m?.[1],list:l?.[1]}:null}
const words=s=>s.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu,' ').trim().split(' ').filter(Boolean),SKIP=new Set(['the','a','an','of','and','in','on','to','for','lecture','lectures','video','videos','course','class','by','with','how','what','is']);
export function findLectures(q,n=60){let W=words(q).filter(w=>!SKIP.has(w));if(!W.length)W=words(q);if(!W.length)return[];const o=[];for(const v of all()){const F=[[words(v.t),3],[words(v.s),2.4],[words(v.k+' '+v.c),1.4]];let p=0,hit=0;for(const w of W){let b=0;for(const[L,k]of F)for(const x of L){const m=x===w?1:x.startsWith(w)&&w.length>1?.8:w.length>3&&x.includes(w)?.45:w.length>4&&x.length>3&&w.startsWith(x)?.5:0;if(m*k>b)b=m*k}if(b){hit++;p+=b}}if(hit)o.push([p*(hit/W.length)**2,v])}
  o.sort((a,b)=>b[0]-a[0]);return o.filter(x=>x[0]>=o[0][0]*.4).slice(0,n).map(x=>x[1])}
export const canSearchAll=!!YOUTUBE_KEY;const kept=new Map(),plain=s=>new DOMParser().parseFromString(s||'','text/html').documentElement.textContent;
export async function searchAll(q){const k=words(q).join(' ');if(kept.has(k))return kept.get(k);const r=await fetch('https://www.googleapis.com/youtube/v3/search?'+new URLSearchParams({part:'snippet',type:'video',videoEmbeddable:'true',maxResults:'25',q,key:YOUTUBE_KEY}));if(!r.ok)throw new Error(r.status===403||r.status===429?'limit':'failed');
  const L=((await r.json()).items||[]).filter(i=>i.id?.videoId).map(i=>({id:i.id.videoId,t:plain(i.snippet.title),c:plain(i.snippet.channelTitle)}));kept.set(k,L);return L}
// ---- the player
let api=null;const live=new Set();
export const page={barred:false};   // true once this page has refused anything from YouTube
const loadApi=()=>api||(api=new Promise((ok,no)=>{if(window.YT?.Player)return ok(window.YT);const old=window.onYouTubeIframeAPIReady,bad=()=>{api=null;no(new Error('blocked'))},s=document.createElement('script');window.onYouTubeIframeAPIReady=()=>{old?.();ok(window.YT)};s.src='https://www.youtube.com/iframe_api';s.onerror=bad;setTimeout(bad,15000);document.head.append(s)}));
document.addEventListener('securitypolicyviolation',e=>{if(/youtube|ytimg/.test(e.blockedURI)){page.barred=true;for(const t of live)t.fail()}});
// a click into the video hands the keyboard to the player. It comes back by itself a moment later, so that Esc always leads out.
// Whoever got there with the Tab key keeps it.
let tab=-1e9;const keysBack=()=>{const a=document.activeElement;if(live.size&&a?.tagName==='IFRAME'){a.blur();focus()}};
addEventListener('keydown',e=>{if(e.key==='Tab')tab=performance.now()},true);addEventListener('blur',()=>{if(performance.now()-tab>500)setTimeout(()=>{if(document.hasFocus())keysBack()},300)});addEventListener('pointermove',keysBack,{passive:true});
export class Tube{ // on: ended(), playing(), error(code), fail() - fail means that this page may not show the player at all
  constructor(box,on){this.box=box;this.on=on;live.add(this)}
  fail(){if(this.dead||this.failed)return;this.failed=true;this.box.replaceChildren();this.on.fail?.()}
  async play(id,list){this.id=id;this.list=list;if(this.failed||page.barred){this.failed=true;return this.on.fail?.()}if(this.ready)return id?this.p.loadVideoById(id):this.p.loadPlaylist({list});if(this.busy)return;this.busy=true;
    try{const YT=await loadApi();if(this.dead||this.failed)return;const d=document.createElement('div');this.box.replaceChildren(d);const slow=setTimeout(()=>{if(!this.ready)this.fail()},20000),first=this.id,V={autoplay:1,playsinline:1,rel:0,origin:location.origin};if(!first)Object.assign(V,{listType:'playlist',list:this.list});
      this.p=new YT.Player(d,{width:'100%',height:'100%',videoId:first||undefined,host:'https://www.youtube-nocookie.com',playerVars:V,events:{onReady:e=>{clearTimeout(slow);this.ready=true;if(this.id!==first)this.play(this.id,this.list);else if(!this.held)e.target.playVideo()},onStateChange:e=>{if(e.data===0)this.on.ended?.();else if(e.data===1)this.on.playing?.(e.target.getVideoData?.().title)},onError:e=>this.on.error?.(e.data)}})}
    catch{this.fail()}}
  // the usual keys of the player: pause, ten seconds back or on, sound off
  key(c){const p=this.p;if(!this.ready||!['Space','KeyK','ArrowLeft','ArrowRight','KeyM'].includes(c)||c==='Space'&&document.activeElement?.tagName==='BUTTON')return false;if(c==='KeyM')p.isMuted()?p.unMute():p.mute();else if(c[0]==='A')p.seekTo(Math.max(0,p.getCurrentTime()+(c==='ArrowLeft'?-10:10)),true);else p.getPlayerState()===1?p.pauseVideo():p.playVideo();return true}
  hold(on){this.held=on;this.box.style.visibility=on?'hidden':'';if(this.ready)on?this.p.pauseVideo():this.p.playVideo()}
  close(){this.dead=true;live.delete(this);try{this.p?.destroy()}catch{}this.box.replaceChildren()}}
