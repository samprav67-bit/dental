'use strict';
const $=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s));
const scenes=all('.scene'), main=$('main'), bar=$('.progress'), links=$('#links');
const chain=createDentalChain(links,dentalLink);
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v));
const mix=(a,b,t)=>a+(b-a)*t;
function fade(v){v=clamp(v);return v*v*(3-2*v)}
// Browser scroll positions, including the two states of the implant on slide 04.
const stops=[0,1.14,2.3,3.46,5.54,7.03];
const track=[...stops.slice(0,4),4.58,...stops.slice(4)];
const section=[0,1,2,3,3,4,5];
const skies=['#eeedf9','#151320','#e4dffe','#171525','#def5fb','#e5deff'];
let W,H,pixel,dist,current=-1,s=0,auto=null,frameTime=0,tx=0,ty=0,mx=0,my=0,cx=0,cy=0;
const mobile=matchMedia('(max-aspect-ratio: 9/10), (max-width: 720px) and (orientation:portrait)');
const sky=document.createElement('canvas'),tint=document.createElement('div');
sky.className='homeGlow';tint.className='tint';
sky.setAttribute('aria-hidden','true');tint.setAttribute('aria-hidden','true');
sky.width=sky.height=256;
main.prepend(tint,sky);
function lightHome(){
 const ctx=sky.getContext('2d');
 ctx.clearRect(0,0,256,256);
 function glow(x,y,rx,ry,color){
  ctx.save();ctx.translate(x*256,y*256);ctx.scale(rx*256,ry*256);
  const g=ctx.createRadialGradient(0,0,0,0,0,1);
  g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
  ctx.fillStyle=g;ctx.fillRect(-1,-1,2,2);ctx.restore();
 }
 glow(.30,.04,.634,.869,'#ffffff99');
 glow(.54,.44,.328,.341,'#c2b5ff93');
 if(mobile.matches)glow(.52,.61,.42,.217,'#48307136');
}
lightHome();
mobile.addEventListener('change',lightHome);
const navigation=all('header,footer');
const navButton=$('.menuButton'), menu=$('nav'), further=$('#further');
function menuOpen(open){navButton.setAttribute('aria-expanded',open);menu.classList.toggle('open',open)}
navButton.onclick=()=>menuOpen(!menu.classList.contains('open'));
let scrollMark=null,resizeID=0;
function syncScroll(pos){
 const y=Math.round(pos*dist);
 scrollMark=y;
 window.scrollTo(0,y);
}
function size(){
 W=innerWidth;H=innerHeight;dist=Math.max(520,H*.92);pixel=Math.min(2,devicePixelRatio);
 document.body.style.height=(track[6]*dist+H)+'px';
 chain.resize(W,H,pixel,mobile.matches);
}
size();
window.addEventListener('resize',()=>{
 // A phone's collapsing address bar must not restart a transition, or reallocate
 // a full-resolution WebGL buffer on every intermediate height.
 const chromeOnly=mobile.matches&&innerWidth===W&&Math.abs(innerHeight-H)<H*.24;
 clearTimeout(resizeID);
 function resize(){
  if(W===innerWidth&&H===innerHeight&&pixel===Math.min(2,devicePixelRatio))return;
  size();syncScroll(auto?auto.to:s);
 }
 if(chromeOnly)resizeID=setTimeout(resize,160);else resize();
});
addEventListener('pointermove',e=>{tx=e.clientX/W*2-1;ty=e.clientY/H*2-1},{passive:true});
document.documentElement.addEventListener('pointerleave',()=>{tx=ty=0});
for(const a of all('[data-jump]'))a.onclick=e=>{e.preventDefault();jump(+a.dataset.jump)};
scenes.forEach((el,i)=>{
 const b=document.createElement('button');b.ariaLabel=el.ariaLabel;b.title=el.ariaLabel;
 b.onclick=()=>jump(i);bar.append(b);
});
further.onclick=()=>jump((current+1)%6);
addEventListener('keydown',e=>{
 if(e.key==='Escape')menuOpen(false);
 if(e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||/INPUT|BUTTON|SELECT|TEXTAREA/.test(e.target.tagName))return;
 if(['PageDown','ArrowDown',' ','ArrowRight','PageUp','ArrowUp','ArrowLeft','Home','End'].includes(e.key)){
  e.preventDefault();
  if(!dentalIntro.input())return;
  if(e.key==='Home'||e.key==='End')return jump(e.key==='Home'?0:5);
  if(e.repeat&&auto)return;
  step(['PageUp','ArrowUp','ArrowLeft'].includes(e.key)||(e.key===' '&&e.shiftKey)?-1:1);
 }
});
function updateNav(n){
 if(current===n)return;
 if(current===4||n===4)resetCare();
 current=n;
 for(const el of navigation)el.classList.toggle('night',n===1||n===3);
 $('.counter b').textContent='0'+(n+1);
 further.classList.toggle('top',n===5);
 further.lastElementChild.textContent=n===5?'Наверх':'Листайте вниз';
 scenes.forEach((el,i)=>{
  el.classList.toggle('active',i===n);el.inert=i!==n;
  bar.children[i].classList.toggle('active',i===n);
  bar.children[i].toggleAttribute('aria-current',i===n);
 });
 for(const a of all('nav a'))a.toggleAttribute('aria-current',+a.dataset.jump===n);
}
const objects=[['Брекет','molar',1],['Пластинка','plate',.86],['Имплант','implant',.86],['Щётка','care',.85],['Брекеты','braces',1.02]];
let oi=0;
const hero=$('.molar'), heroMirror=$('.mirror'), heroPlate=$('.plate'), prop=$('.props'), word=$('.word');
const assembly=document.createElement('div');
assembly.className='flying toothImplant';assembly.dataset.drift='1';
assembly.innerHTML=$('.screw').innerHTML;prop.append(assembly);
function switchObject(d){
 oi=(oi+d+objects.length)%objects.length;
 let [name,id,scale]=objects[oi];
 $('#objectName').textContent=name;
 hero.hidden=id==='implant';assembly.hidden=!hero.hidden;
 if(!hero.hidden)hero.src='assets/'+id+'.png';
 heroPlate.src='assets/'+(id==='plate'?'molar':'plate')+'.png';
 const el=hero.hidden?assembly:hero;
 el.style.setProperty('--sz',scale);
 if(!reduced)el.animate([{opacity:0,scale:'.85'},{opacity:1,scale:'1'}],{duration:500,easing:'ease-out'});
}
assembly.hidden=true;
$('.prev').onclick=()=>switchObject(-1);
$('.next').onclick=()=>switchObject(1);
const fly=all('.flying');
function startFrame(t,q=0){
 for(let i=0;i<fly.length;i++){
  const el=fly[i],d=+el.dataset.drift,dx=(mx*W*.034+Math.cos(t*.61+i)*W*.004)*d,dy=(my*H*.04+Math.sin(t*.91+i*2)*H*.01)*d;
  const rz=mx*4*d+Math.cos(t*.61+i*3)*2.4*d+q*15*(i%2?1:-1);
  el.style.transform='translate(-50%,-50%) translate3d('+dx+'px,'+dy+'px,0) rotate('+rz+'deg) scale('+(el.style.getPropertyValue('--sz')||1)+')';
 }
 chain.draw(t,q,cx,cy);
}
const range=$('.slider input');
range.oninput=()=>{$('.slider').style.setProperty('--split',range.value+'%');range.setAttribute('aria-valuetext',range.value+'% до, '+(100-range.value)+'% после')};
range.oninput();
const swatches=[['Лаванда','#8564ec',0],['Мята','#42d6ba',-100],['Розовый','#ff83bd',78],['Голубой','#3aaaf7',-55],['Мандарин','#ff9955',133],['Графит','#504b5a',null]];
swatches.forEach(([name,color,hue],i)=>{
 const b=document.createElement('button');b.setAttribute('aria-label',name);b.title=name;b.style.setProperty('--color',color);
 b.setAttribute('aria-pressed',!i);
 b.onclick=()=>{
  all('.swatches button').forEach(x=>x.setAttribute('aria-pressed',x===b));
  $('#bands').style.filter=hue===null?'grayscale(1) brightness(.65)':'hue-rotate('+hue+'deg) saturate('+(i?1.4:1)+')';
  $('#colorName').textContent=name;
 };
 $('.swatches').append(b);
});
const screw=$('.screw'), pieces=all('.screw img'), pButtons=all('.parts button');
let selected=-1;
const partCopy=['Титановый винт служит опорой конструкции.','Соединяет коронку с имплантом.','Видимая часть конструкции, повторяющая форму зуба.'];
function selectPart(n){
 selected=n;pieces.forEach((im,i)=>im.style.opacity=n<0||i===n?1:.24);
 pButtons.forEach(b=>b.setAttribute('aria-pressed',+b.dataset.part===n));
 $('#partText').textContent=n<0?'Выберите деталь или прокрутите вниз, чтобы собрать модель.':partCopy[n]
}
pButtons.forEach(b=>b.onclick=()=>{
 const n=+b.dataset.part;selectPart(selected===n?-1:n);
 if(s>3.6)move(3.46,540)
});
function buttonText(sel,text){const x=$(sel).firstChild;if(x.nodeValue!==text)x.nodeValue=text}
$('.assemble').onclick=()=>{selectPart(-1);move(s>4.04?3.46:4.58,850)};
function implantFrame(t){
 const k=clamp((s-3.46)/1.12);
 if(k>0 && selected>=0 && (!auto||auto.to>3.6))selectPart(-1);
 pieces[1].style.transform='translateY('+7.99*k+'%)';
 pieces[1].style.clipPath='inset(0 0 '+(43+8*k)+'% 0)';
 pieces[2].style.transform='translateY('+21.59*k+'%)';
 screw.style.transform='translate(-50%,'+(-50-k*10+my*3+Math.sin(t)*.9)+'%) rotate('+(-12+mx*5+k*16)+'deg)';
 buttonText('.assemble',k>.5?'Разобрать ':'Собрать ');
}
// Vertical scrolling only navigates scenes. Strokes remove plaque from the areas touched.
const teeth=$('.plaque'),enamel=$('#cleanSmile'),polish=$('#polish'),brush=$('#brush'),foam=$('.foam'),flash=$('.flash');
const wash=$('.wash'),layer=polish.getContext('2d');
const careLabel=$('#careLabel'),careDefault=careLabel.textContent;
const views=all('#brush img'),paste=$('.paste'),soundButton=$('#sound');
const audio=new Audio('assets/brush.mp3');
audio.loop=true;audio.preload='auto';audio.volume=.55;
let seed=8191;
function random(){seed=seed*16807%2147483647;return seed/2147483647}
// The stained render is always the base layer. Wait for the complete images
// before enabling a stroke. A known image width alone does not mean it is ready.
const requiredImages=[teeth,enamel,...views];
function readyToClean(){
 if(!requiredImages.every(img=>img.complete&&img.naturalWidth>0))return;
 teeth.classList.add('ready');
 $('.brushToggle').disabled=false;
}
for(const img of requiredImages)img.addEventListener('load',readyToClean,{once:true});
readyToClean();
for(let i=0;i<85;i++){
 const b=document.createElement('i'),x=random();
 b.style.left=x*94+'%';b.style.top=(25+random()*40)+'%';
 b.x=x;b.v=.48+random()*1.12;foam.append(b);
}
for(let i=0;i<10;i++){
 const star=document.createElementNS('http://www.w3.org/2000/svg','svg');
 star.innerHTML='<use href="#gleam"/>';star.style.left=(2+random()*82)+'%';star.style.top=(12+random()*50)+'%';flash.append(star)
}
const bubbles=[...foam.children],stars=[...flash.children];
let soundOn=true,blocked=false,audible=false;
function soundUI(){
 const label=soundOn&&!blocked?'Выключить звук щётки':'Включить звук щётки';
 soundButton.setAttribute('aria-pressed',soundOn&&!blocked);
 soundButton.setAttribute('aria-label',label);soundButton.title=label;
 $('#silent').textContent=blocked&&soundOn?'Нажмите на динамик, чтобы включить звук.':'';
}
function stopSound(){
 if(!audio.paused)audio.pause();
 audible=false;
}
function playSound(){
 if(audible||blocked||!soundOn||document.hidden)return;
 audible=true;audio.volume=.58;
 audio.play().catch(e=>{
  audible=false;
  if(e.name==='NotAllowedError'){blocked=true;soundUI()}
 });
}
soundButton.onclick=()=>{
 soundOn=blocked||!soundOn;blocked=false;soundUI();
 if(!soundOn)stopSound();else if(demoStarted!==null||stroke?.active)playSound();
};
// One bucket per percent of the tooth row. Backtracking never restores plaque.
const cleared=new Uint8Array(100);
let covered=0,stroke=null,demoStarted=null,brushPos=0,lastMotion=-1000,doneAt=null;
function resetCare(){
 stroke=null;demoStarted=null;brushPos=0;lastMotion=-1000;doneAt=null;
 wash.classList.remove('held');stopSound();covered=0;cleared.fill(0);
 polish.hidden=true;
 layer.clearRect(0,0,polish.width,polish.height);
 careLabel.textContent=careDefault;buttonText('.brushToggle','Почистить зубы ');
 careFrame(0);
}
function showBrushedAreas(){
 const w=polish.width,h=polish.height;
 polish.hidden=covered===0;
 if(!covered)return;
 layer.clearRect(0,0,w,h);
 layer.drawImage(enamel,0,0,w,h);
 if(covered===100)return;
 // Restrict the clean enamel to the union of the strokes. Feather both sides.
 const mask=layer.createLinearGradient(0,0,w,0);
 for(let i=0;i<cleared.length;){
  if(!cleared[i]){i++;continue}
  const start=i;
  while(i<cleared.length&&cleared[i])i++;
  const a=start===0?0:.055+.89*start/100;
  const b=i===100?1:.055+.89*i/100;
  if(a>0)mask.addColorStop(a,'transparent');
  mask.addColorStop(a>0?a+.017:0,'black');
  mask.addColorStop(b<1?b-.017:1,'black');
  if(b<1)mask.addColorStop(b,'transparent');
 }
 layer.save();layer.globalCompositeOperation='destination-in';layer.fillStyle=mask;
 layer.fillRect(0,0,w,h);layer.restore();
}
polish.addEventListener('contextrestored',showBrushedAreas);
function sweep(from,to,now){
 if(doneAt!==null)return;
 const lo=clamp(Math.min(from,to)-.075),hi=clamp(Math.max(from,to)+.075);
 const previous=covered;
 for(let i=Math.floor(lo*100);i<Math.ceil(hi*100);i++){
  if(!cleared[i]){cleared[i]=1;covered++}
 }
 if(previous!==covered)showBrushedAreas();
 brushPos=to;lastMotion=now;
 if(covered===100){
  doneAt=now;demoStarted=null;stopSound();
  careLabel.textContent='Готово! Эмаль блестит. Нажмите «Сначала», чтобы повторить чистку.';
  buttonText('.brushToggle','Сначала ');
 }else {if(audible)audio.volume=.58;playSound()}
}
const brushX=(x,box)=>clamp(((x-box.left)/box.width-.055)/.89+stroke.offset);
wash.addEventListener('pointerdown',e=>{
 if(!teeth.classList.contains('ready')||current!==4||e.button!==0||!e.isPrimary||doneAt!==null)return;
 // A tap or the beginning of a vertical swipe must not clean a tooth.
 const box=wash.getBoundingClientRect();
 const offset=e.target===brush?brushPos-((e.clientX-box.left)/box.width-.055)/.89:0;
 stroke={id:e.pointerId,x:e.clientX,y:e.clientY,box,offset,active:false};
 wash.setPointerCapture(e.pointerId);
});
wash.addEventListener('pointermove',e=>{
 if(!stroke||stroke.id!==e.pointerId||doneAt!==null)return;
 if(!stroke.active){
  const dx=Math.abs(e.clientX-stroke.x),dy=Math.abs(e.clientY-stroke.y);
  if(dy>6&&dy>dx){stroke=null;return}
  if(dx<5||dx<=dy)return;
  stroke.active=true;demoStarted=null;
  brushPos=brushX(stroke.x,stroke.box);wash.classList.add('held');
  if(blocked&&soundOn){blocked=false;soundUI()}
 }
 const x=brushX(e.clientX,stroke.box);
 if(x!==brushPos)sweep(brushPos,x,performance.now());
});
function releaseBrush(e){
 if(stroke?.id!==e.pointerId)return;
 stroke=null;wash.classList.remove('held');
}
for(const event of ['pointerup','pointercancel','lostpointercapture'])wash.addEventListener(event,releaseBrush);
$('.brushToggle').onclick=()=>{
 if(doneAt!==null){resetCare();return}
 if(demoStarted!==null)return;
 demoStarted=performance.now();lastMotion=demoStarted;brushPos=0;
 if(soundOn){blocked=false;soundUI();playSound()}
};
function careFrame(t){
 const now=performance.now();
 if(demoStarted!==null){
  const r=clamp((now-demoStarted)/(reduced?1800:4450));
  const pos=clamp(r+(reduced?0:.032*Math.sin(r*Math.PI*30)));
  sweep(brushPos,pos,now);
 }
 const age=now-lastMotion,finished=doneAt!==null;
 const press=finished?0:1-fade((age-75)/190);
 if(audible&&age>100){
  audio.volume*=.6;if(audio.volume<.02)stopSound();
 }
 const rise=finished?(reduced?1:fade((now-doneAt)/365)):0;
 const phase=reduced?0:t*20;
 const y=48+press*(10*Math.cos(phase*.53)+4*Math.sin(phase));
 const tilt=-8+press*16*Math.cos(phase*.52)+brushPos*12;
 // Centre of the bent bristle tips in all three Blender renders.
 const contact=5.5+89*brushPos;
 paste.style.transform='translate(-50%,-50%) rotate('+(tilt-42)+'deg)';
 paste.style.left=contact+'%';paste.style.top=y+'%';paste.style.opacity=(1-rise)*(1-.85*fade(covered/35));
 brush.style.left=(contact-12.2+rise*12)+'%';brush.style.top=(y-35+rise*14)+'%';
 brush.style.visibility=rise>=1?'hidden':'visible';
 brush.style.opacity=1-rise;brush.style.transform='rotate('+tilt+'deg)';
 const roll=press*(1+.97*Math.sin(.63*phase+.8));
 views[1].style.opacity=clamp(roll);views[2].style.opacity=clamp(roll-1);
 bubbles.forEach((b,i)=>{
  const k=press*(1-fade(Math.abs(b.x-brushPos)/.17))*b.v;
  b.style.transform='translateY('+Math.cos(i+t*4)*12+'%) scale('+k+')';
  b.style.opacity=clamp(k*3);
 });
 stars.forEach((b,i)=>{
  const m=rise*(.62+.57*Math.sin(t*3+i*8.25));b.style.transform='rotate('+t*23+'deg) scale('+m+')'
 });
}
document.addEventListener('visibilitychange',()=>{if(document.hidden){demoStarted=null;stopSound()}});
addEventListener('pageshow',e=>{if(e.persisted)resetCare()});
resetCare();


const today=new Date();
function localDay(d){return new Date(d.getTime()-d.getTimezoneOffset()*6e4).toISOString().slice(0,10)}
$('#day').min=localDay(today);today.setDate(today.getDate()+1);$('#day').value=localDay(today);
const stamp=d=>d.toISOString().replace(/-|:|\.\d+/g,'');
$('.planner').onsubmit=e=>{
 e.preventDefault();
 const d=new Date($('#day').value+'T'+$('#time').value),status=$('.planner small');
 if(d<=new Date()){status.textContent='Выберите время в будущем.';return}
 const uid=Date.now()+'@dental.local';
 const ics=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Dental//Plan//RU','BEGIN:VEVENT','UID:'+uid,'DTSTAMP:'+stamp(new Date()),'DTSTART:'+stamp(d),'DTEND:'+stamp(new Date(+d+36e5)),'SUMMARY:Dental — '+$('#purpose').value,'DESCRIPTION:Личный план. Подтвердите приём в клинике.','BEGIN:VALARM','ACTION:DISPLAY','TRIGGER:-PT1H','DESCRIPTION:Dental','END:VALARM','END:VEVENT','END:VCALENDAR',''].join('\r\n');
 const a=document.createElement('a');a.download='Dental-'+$('#day').value+'.ics';a.href=URL.createObjectURL(new Blob([ics],{type:'text/calendar;charset=utf-8'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
 status.textContent='Откройте файл .ics, чтобы добавить напоминание. Запись в клинику не отправлена.'
};
// The only properties animated across panels are transforms and opacity. Keep
// expensive background paint and data loading out of the per-frame path.
const arch=$('.arch'),count=$('.counter'),meter=document.createElement('span');
$('.counter i').append(meter);
const queuedImages=new WeakSet();
function warm(id){
 if(!scenes[id])return;
 for(const im of scenes[id].querySelectorAll('img')){
  if(queuedImages.has(im)||!im.decode)continue;
  queuedImages.add(im);
  im.decode().catch(()=>queuedImages.delete(im));
 }
}
function nearest(u){
 let i=0;
 while(i<6&&u>=(track[i]+track[i+1])*.5)i++;
 return i;
}
let left=-1,right=-1,progress=0,targets=[],heroTime=0;
function present(a,b){
 if(left===a&&right===b)return;
 left=a;right=b;
 const lo=section[a],hi=section[b],same=lo===hi;
 for(let i=0;i<scenes.length;i++){
  const active=i===lo||i===hi;
  scenes[i].style.visibility=active?'visible':'hidden';
  scenes[i].classList.toggle('onstage',active);
 }
 links.style.visibility=word.style.visibility=sky.style.visibility=lo===0?'visible':'hidden';
 main.style.backgroundColor=skies[lo];
 tint.style.backgroundColor=skies[hi];
 tint.style.visibility=same?'hidden':'visible';
 warm(lo);warm(hi);
 targets=[];
 if(same){
  scenes[lo].style.transform='none';scenes[lo].style.opacity=1;
 }else{
  targets.push(
   [tint,q=>({opacity:1,transform:'translate3d(0,'+(1-q)*100+'%,0)'})],
   [scenes[lo],q=>({opacity:1,transform:'translate3d(0,'+(-100*q)+'%,0)'})],
   [scenes[hi],q=>({opacity:1,transform:'translate3d(0,'+(1-q)*100+'%,0)'})]
  );
 }
 if(lo===0){
  targets.push(
   [sky,q=>({opacity:1-q,transform:'translate3d(0,'+(-100*q)+'%,0)'})],
   [prop,q=>({transform:'translate3d(0,'+(-q*5)+'%,0) scale('+(1-q*.68)+')'})],
   [word,q=>({transform:'translate3d(0,'+(-q*H)+'px,0) scale('+(1-q*.45)+')',opacity:1-fade(q/.69)})],
   [links,q=>({opacity:1-fade((q-.34)/.42),transform:'translate3d(0,'+(-q*100)+'%,0)'})]
  );
 }
 targets.push([meter,q=>({transform:'scaleX('+((1+mix(lo,hi,q))/6)+')'})]);
}
function position(q,paint=true){
 progress=q;
 s=mix(track[left],track[right],q);
 updateNav(section[q<=.5?left:right]);
 const dark=i=>section[i]===1||section[i]===3;
 navigation[0].classList.toggle('night',dark(q<.94?left:right));
 navigation[1].classList.toggle('night',dark(q<.06?left:right));
 if(paint)for(const [el,styles] of targets)Object.assign(el.style,styles(q));
}
function rest(index){
 present(index,index);position(0);
 warm(section[index]-1);warm(section[index]+1);
}
// Let the browser compositor advance a complete slide, including the exit of
// the foreground objects. Native touch dragging uses the same pose functions.
function animateLayers(move){
 if(!Element.prototype.animate)return;
 const timing={duration:move.ms,fill:'both',easing:move.ease};
 try{
  for(const [element,styles] of targets){
   const frames=[];
   for(let i=0;i<=16;i++)frames.push(styles(mix(move.from,move.end,i/16)));
   const anim=element.animate(frames,timing);
   move.effects.push(anim);
  }
 }catch{
  for(const anim of move.effects)anim.cancel();
  move.effects.length=0;
 }
}
function releaseMotion(){
 if(!auto)return;
 position(progress);
 for(const effect of auto.effects)effect.cancel();
 auto=null;
}

let pending=-1,dragging=false,touching=false,nativeAim=0,origin=0,settleID=0,dir=1,touchUntil=0;
function travel(index,ms=610,glide=false){
 goal=null;
 if(auto?.wheel)releaseMotion();
 clearTimeout(settleID);dragging=false;
 index=clamp(index,0,6);pending=-1;
 if(auto?.index===index)return;
 if(index!==left&&index!==right&&left!==right&&progress>.001&&progress<.999){
  // There can be one following request. Repeated input never restarts the
  // current slide or queues every intermediate panel of a menu jump.
  const via=auto?auto.index:(progress<.5?left:right);
  if(!auto)travel(via,300,true);
  if(auto)pending=index;else travel(index);
  return;
 }
 releaseMotion();
 if(index!==left&&index!==right){
  const base=progress<.5?left:right;
  present(Math.min(base,index),Math.max(base,index));
  position(base===left?0:1);
 }
 const end=index===left?0:1,delta=Math.abs(end-progress);
 syncScroll(track[index]);
 if(reduced||delta<.002||left===right){
  rest(index);return;
 }
 const duration=Math.max(140,ms*Math.pow(delta,.62));
 const start=performance.now();
 auto={index,to:track[index],start,ms:duration,from:progress,end,effects:[],glide,
  ease:glide?'cubic-bezier(.333333,.50,.666667,1)':'cubic-bezier(.333333,.08,.666667,1)'};
 animateLayers(auto);
}
function move(target,ms=650){
 menuOpen(false);travel(nearest(target),ms);
}
function jump(id){
 menuOpen(false);travel(id>3?id+1:id);
}
function step(direction){
 const mid=left!==right&&progress>0&&progress<1;
 if(auto||mid){
  const to=direction>0?right:left;
  if(auto?.index===to)pending=clamp(to+direction,0,6);
  else travel(to,555);
  return;
 }
 const here=progress<.5?left:right;
 const to=clamp(here+direction,0,6);
 travel(to,section[here]===section[to]?760:610);
}
function tickTravel(time){
 const motion=auto,clock=motion.effects[0];
 const elapsed=clock?(clock.currentTime??0):time-motion.start;
 const t=clamp(elapsed/motion.ms);
 // x control points of one and two thirds make the Bezier parameter linear.
 const k=fade(t)+3*(motion.glide?.5:.08)*t*(1-t)*(1-t);
 position(mix(motion.from,motion.end,k),!motion.effects.length);
 if(t<1)return;
 const next=pending;pending=-1;
 releaseMotion();
 if(motion.wheel){
  if(motion.end===0||motion.end===1)rest(motion.index);
  advance();return;
 }
 rest(motion.index);
 if(next>=0&&next!==motion.index)travel(next);
}
// Detents along the timeline. The implant occupies three equal steps, every
// other interval has a real halfway stop. Input accumulates even while moving.
const ticks=[0,2,4,6,9,11,13];
let goal=null,lastWheel=-1e5,wheelDir=0,wheelSum=0;
const tickAtView=()=>mix(ticks[left],ticks[right],progress);
function advance(){
 if(goal===null)return;
 const diff=goal-tickAtView();
 if(Math.abs(diff)<.0001){if(auto?.wheel)releaseMotion();return}
 if(left===right){
  const n=left,neighbor=clamp(n+Math.sign(diff),0,6);
  if(n===neighbor)return;
  present(Math.min(n,neighbor),Math.max(n,neighbor));
  position(n===left?0:1);
 }
 const end=clamp((goal-ticks[left])/(ticks[right]-ticks[left]));
 if(auto?.wheel&&auto.end===end)return;
 releaseMotion();
 const index=end===1?right:left;
 const to=mix(track[left],track[right],end);
 syncScroll(to);
 if(reduced||Math.abs(end-progress)<.0001){
  position(end);
  if(end===0||end===1)rest(index);
  if(Math.abs(goal-tickAtView())>.0001)advance();
  return;
 }
 const ms=(section[left]===section[right]?570:415)*Math.pow(Math.abs(end-progress)*(ticks[right]-ticks[left]),.56);
 auto={index,to,start:performance.now(),ms:Math.max(150,ms),from:progress,end,effects:[],wheel:true,
  ease:'cubic-bezier(.333333,.08,.666667,1)'};
 animateLayers(auto);
}
function notch(sign){
 if(auto&&!auto.wheel)return;
 clearTimeout(settleID);dragging=false;pending=-1;
 const pos=goal??Math.round(tickAtView());
 goal=clamp(pos+sign,0,ticks[6]);
 advance();
}
function onWheel(e){
 if(e.defaultPrevented||e.ctrlKey||e.metaKey||!e.deltaY||Math.abs(e.deltaX)>Math.abs(e.deltaY)||!e.cancelable)return;
 if(e.target.closest?.('select,input[type="date"],input[type="time"]')&&e.target===document.activeElement)return;
 e.preventDefault();
 if(!dentalIntro.input())return;
 const now=performance.now(),sign=Math.sign(e.deltaY),gap=now-lastWheel;
 const delta=Math.abs(e.deltaY)*(e.deltaMode===1?18:e.deltaMode===2?H:1);
 if(gap>155||sign!==wheelDir)wheelSum=0;
 lastWheel=now;wheelDir=sign;
 // Discrete wheels send a full detent per event. Group fine trackpad pixels.
 if(e.deltaMode||delta>=48){wheelSum=0;notch(sign);return}
 wheelSum+=delta;
 if(wheelSum>=80){wheelSum-=80;notch(sign)}
}
addEventListener('wheel',onWheel,{passive:false});
function stopAtTick(v){
 let i=0;
 while(i<5&&v>ticks[i+1])i++;
 return mix(track[i],track[i+1],clamp((v-ticks[i])/(ticks[i+1]-ticks[i])));
}
function trackTo(u){
 let i=0;
 while(i<5&&u>track[i+1])i++;
 present(i,i+1);position(clamp((u-track[i])/(track[i+1]-track[i])));
}
function finishDrag(){
 clearTimeout(settleID);
 if(!dragging||touching)return;
 const d=nativeAim-stopAtTick(origin);
 goal=clamp(origin+(Math.abs(d)>.065?Math.sign(d):0),0,ticks[6]);
 dragging=false;advance();syncScroll(stopAtTick(goal));
}
function scheduleFinish(){
 clearTimeout(settleID);settleID=setTimeout(finishDrag,82);
}
addEventListener('touchstart',()=>{
 if(!dentalIntro.input())return;
 touching=true;touchUntil=performance.now()+800;
 if(auto)syncScroll(s);
},{passive:true});
function touchDone(){
 touching=false;touchUntil=performance.now()+450;
 if(dragging)scheduleFinish();
 else if(auto)syncScroll(auto.to);
}
for(const name of ['touchend','touchcancel'])addEventListener(name,touchDone,{passive:true});
addEventListener('scroll',()=>{
 const y=scrollY;
 if(scrollMark!==null&&Math.abs(y-scrollMark)<1.5)return;
 scrollMark=null;
 const u=clamp(y/dist,0,track[6]);
 if(!touching&&!dragging&&performance.now()>touchUntil){
  // Address bar navigation, restored scroll offsets and assistive commands.
  travel(nearest(u),470);return;
 }
 if(!dragging){
  origin=goal??Math.round(tickAtView());nativeAim=s;dragging=true;pending=-1;goal=null;releaseMotion();
 }
 if(Math.abs(nativeAim-u)>.001)dir=Math.sign(u-nativeAim);
 nativeAim=clamp(u,stopAtTick(origin-1),stopAtTick(origin+1));
 if(!touching)scheduleFinish();
},{passive:true});
addEventListener('scrollend',()=>{if(dragging&&!touching)finishDrag()},{passive:true});

function frame(time){
 const dt=clamp((time-frameTime)*.001,.001,.1);
 frameTime=time;
 if(auto)tickTravel(time);
 else if(dragging){
  // A free drag always follows its real scroll offset, even on a large fling.
  const d=nativeAim-s;
  if(Math.abs(d)>.00005){
   const limit=.085;
   trackTo(s+(reduced?d:clamp(d*(1-Math.exp(-dt*39)),-limit,limit)));
  }
 }
 const t=reduced?0:time*.001;
 const k=1-Math.exp(-dt*5.4);
 mx=mix(mx,reduced?0:tx,k);my=mix(my,reduced?0:ty,k);
 cx=mix(cx,mx,k*.65);cy=mix(cy,my,k*.65);
 const lo=section[left],hi=section[right];
 if(lo===0&&progress<.78){
  if(!reduced)heroTime+=Math.min(dt,.05);
  startFrame(heroTime,progress);
 }
 if(lo===2||hi===2)arch.style.transform='translate(-50%,-50%) translate('+mx*2+'%,'+(my*4+Math.sin(t)*1.1)+'%) rotate('+(my*3-2)+'deg)';
 if(lo===3||hi===3)implantFrame(t);
 if(current===4&&(demoStarted!==null||doneAt!==null||audible||time-lastMotion<350))careFrame(t);
 requestAnimationFrame(frame)
}
const requested=scenes.findIndex(el=>'#'+el.id===location.hash);
const initial=requested>=0?(requested>3?requested+1:requested):nearest(scrollY/dist);
rest(initial);syncScroll(track[initial]);
dentalIntro.start();
requestAnimationFrame(frame);
