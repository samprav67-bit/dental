'use strict';

// Count resources that have loaded and decoded. Nothing on the main page waits
// for the cosmetic animation, and an unavailable asset cannot trap the visitor.
const dentalIntro=(()=>{
 const pane=document.getElementById('intro');
 const root=document.documentElement;
 const preview=root.hasAttribute('data-preview');
 const go=pane.querySelector('.introGo'),wait=pane.querySelector('.introWait');
 const gauge=pane.querySelector('.introLine'),line=gauge.firstElementChild;
 const number=pane.querySelector('.introNumber span');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const panels=[...document.querySelectorAll('header,main,footer')];
 const images=[...new Map(Array.from(document.images,im=>[im.currentSrc||im.src,im])).values()];
 const total=images.length+3;
 let done=0,last=-1,display=0,previous=performance.now(),closed=false,appReady=false;
 let prime=null,restore=null;
 let ready=false,failed=false,loop=0;
 for(const el of panels)el.inert=true;
 if(preview)pane.classList.add('preview');
 root.classList.add('preparing');
 function release(){
  root.classList.remove('preparing');
  for(const el of panels)el.inert=false;
 }
 function leave(){
  if(closed)return;
  closed=true;
  if(restore){restore();restore=null;pane.style.removeProperty("opacity")}
  clearTimeout(limit);cancelAnimationFrame(loop);release();
  pane.classList.remove('preview');pane.classList.add('leaving');
  pane.setAttribute('aria-hidden','true');pane.inert=true;
  const remove=()=>{pane.hidden=true;root.classList.remove('booting')};
  pane.addEventListener('animationend',e=>{if(e.target===pane)remove()});
  setTimeout(remove,reduced?120:500);
  if(preview&&location.protocol!=='file:')history.replaceState(null,'','./');
 }
 function unlock(){
  if(closed||ready)return;
  ready=true;root.classList.remove('preparing');
  if(preview){
   wait.hidden=true;go.hidden=false;
   go.onclick=()=>{leave();document.querySelector('.logo').focus({preventScroll:true})};
  }else if(prime){
   // Keep the compositor from discarding the covered layers during warm-up.
   pane.style.opacity='.995';
   restore=prime();
   let frames=0;
   const finish=()=>{
    if(closed)return;
    if(++frames<6)requestAnimationFrame(finish);
    else leave();
   };
   requestAnimationFrame(finish);
  }else requestAnimationFrame(leave);
 }
 const limit=setTimeout(()=>{
  // A background tab may not get animation frames. Do not count a pending
  // image as finished simply because a timeout expired.
  if(!appReady){leave();return}
  if(images.some(im=>!im.complete))unlock();
 },8000);
 function draw(t){
  if(closed)return;
  const goal=Math.floor(100*done/total);
  display=reduced?goal:Math.min(goal,display+Math.max(0,t-previous)*.205);
  previous=t;
  const n=Math.floor(display);
  if(n!==last){
   number.textContent=n;line.style.transform='scaleX('+n/100+')';
   gauge.setAttribute('aria-valuenow',n);
   last=n;
  }
  if(done===total&&n===100){unlock();return}
  loop=requestAnimationFrame(draw);
 }
 function complete(){done++}
 function decoded(im){
  if(!im.naturalWidth){failed=true;complete();return}
  if(im.decode)im.decode().then(complete,complete);else complete();
 }
 for(const im of images){
  if(im.complete)decoded(im);
  else{
   im.addEventListener('load',()=>decoded(im),{once:true});
   im.addEventListener('error',()=>{failed=true;complete()},{once:true});
  }
 }
 (document.fonts?.ready||Promise.resolve()).then(complete,complete);
 loop=requestAnimationFrame(draw);
 function start(prepareTransition){
  prime=prepareTransition;
  appReady=true;complete();
  let count=0;
  function frame(){
   if(closed)return;
   const renderer=document.querySelector('#links canvas')?.dataset.renderer;
   if(++count>=4&&(renderer||count>40||failed)){complete();return}
   requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
 }
 function input(){
  if(closed)return true;
  if(preview)return false;
  if(!appReady)return false;
  leave();return true;
 }
 return {start,input};
})();
