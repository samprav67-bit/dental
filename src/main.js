'use strict';
const $=s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s));
const scenes=all('.scene'), main=$('main'), bar=$('.progress'), links=$('#links'), ctx=links.getContext('2d');
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const clamp=(v,lo=0,hi=1)=>Math.max(lo,Math.min(hi,v));
const mix=(a,b,t)=>a+(b-a)*t;
function fade(v){v=clamp(v);return v*v*(3-2*v)}
const stops=[0,1.14,2.3,3.46,5.54,7.03], ends=[.17,1.42,2.58,4.68,6.12,7.03];
const skies=[[238,237,249],[21,19,32],[228,223,254],[23,21,37],[222,245,251],[229,222,255]];
let W,H,pixel,dist,current=-1,s=0,auto=null,frameTime=0,tx=0,ty=0,mx=0,my=0,cx=0,cy=0;
const mobile=matchMedia('(max-aspect-ratio: 9/10), (max-width: 720px) and (orientation:portrait)');
const navButton=$('.menuButton'), menu=$('nav'), further=$('#further');
function menuOpen(open){navButton.setAttribute('aria-expanded',open);menu.classList.toggle('open',open)}
navButton.onclick=()=>menuOpen(!menu.classList.contains('open'));
function size(){
 W=innerWidth;H=innerHeight;dist=Math.max(520,H*.92);pixel=Math.min(2,devicePixelRatio);
 document.body.style.height=(stops[5]*dist+H)+'px';
 links.width=Math.round(W*pixel);links.height=Math.round(H*pixel);
}
size();
function move(target,duration=900){
 menuOpen(false);
 auto={start:performance.now(),from:scrollY,to:Math.min(target,stops[5])*dist,ms:reduced?0:duration};
}
function jump(id){move(stops[id],800+Math.min(850,Math.abs(scrollY/dist-stops[id])*165))}
window.addEventListener('resize',()=>{const old=scrollY/dist;size();scrollTo(0,old*dist);auto=null});
for(const event of ['wheel','touchstart','pointerdown'])addEventListener(event,()=>auto=null,{passive:true});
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
 if(/INPUT|BUTTON|SELECT|TEXTAREA/.test(e.target.tagName))return;
 if(['PageDown','ArrowDown',' ','ArrowRight','PageUp','ArrowUp','ArrowLeft','Home','End'].includes(e.key)){
  e.preventDefault();
  const up=['PageUp','ArrowUp','ArrowLeft'].includes(e.key);
  if(e.key==='Home'||e.key==='End')return jump(e.key==='Home'?0:5);
  if(!up && current===3 && s<4.25)return move(4.58);
  jump(clamp(current+(up?-1:1),0,5));
 }
});
function updateNav(n){
 if(current===n)return;
 if(current===4||n===4)resetCare();
 current=n;
 document.body.classList.toggle('night',n===1||n===3);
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
const atlas=new Image();atlas.src='assets/chain.png';
function drawChain(t,retreat){
 if(!atlas.naturalWidth)return;
 ctx.setTransform(pixel,0,0,pixel,0,0);
 ctx.clearRect(0,0,W,H);
 const isPhone=mobile.matches;
 const driftX=W*cx*.042,driftY=H*cy*.046;
 const amp=Math.sin(t*.78)*.016;
 // Cubic segments in screen coordinates. Links are placed by arc length.
 const spine=isPhone?
 [[-.12,.76],[.09,.69],[.19,.44],[.43,.52],[.74,.66],[.84,.44],[1.13,.41]]:
 [[-.11,.93],[.08,.84],[.20,.479],[.37,.544+amp],[.58,.639+amp],[.622,.32],[.787,.355],[.89,.4],[.928,.285],[1.21,.153]];
 const loopAround=isPhone ?
 [[-.15,.078],[.14,.116],[.39,.077],[.625,.144],[.86,.218],[.77,.39],[1.19,.329]]:
 [[-.16,.13],[.05,.18],[.16,.084],[.267,.214],[.41,.365],[.49,.21],[.56,.17],[.66,.1],[.73,-.11],[.62,-.37]];
 const front=isPhone?
 [[-.22,.824],[.2,1.02],[.395,.611],[.68,.728],[.92,.83],[1.055,.622],[1.28,.71]]:
 [[.32,1.28],[.18,1.04],[.34,.859],[.539,.724],[.724,.601],[.88,.593],[.96,.745],[1.073,.947],[1.17,.785],[1.32,.575]];
 const paths=[loopAround,spine,front];
 const base=Math.max(26,Math.min(W*.044,H*.08))*(isPhone?1.23:1);
 for(let layer=0;layer<3;layer++){
 const line=paths[layer],factor=[.62,1.04,1.3][layer];
 const step=base*factor*(1-retreat*.35);
 ctx.globalAlpha=[.77,1,.99][layer];
 let last=null,need=0,k=0,parts=[];
 function piece(x,y,angle,r){
  let a=.45+Math.sin(t*.66+r*8+layer*3.4)*.36+cy*.38;
  let slot=Math.round(a*32/Math.PI+k%2*16+32)%32;
  let size=step*(.96+.18*Math.sin(1+r*8+t*.36)+.1*Math.cos(r*4));
  parts.push([x,y,angle,size,slot]);
  k++;return size*.566;
 }
 for(let j=0;j<line.length-1;j+=3){
  for(let l=j?1:0;l<=160;l++){
   const u=l/160,v=1-u,r=(j+3*u)/(line.length-1);
   const dim=i=>line[j][i]*v*v*v+3*line[j+1][i]*u*v*v+3*line[j+2][i]*u*u*v+line[j+3][i]*u*u*u;
   let x=dim(0)*W+driftX*factor*(1+.45*Math.sin(r*10+t))+Math.sin(t*.5+8*r+layer)*W*.011;
   let y=dim(1)*H+driftY*.65*factor+Math.cos(t*.82-r*12+layer)*H*.018+Math.sin(7*r+t)*cx*H*.026;
   if(layer===0&&!isPhone){y+=H*.002; y-=driftY*.28; x+=W*.031*Math.min(1,r*3)}
   y+=retreat*H*[-.32,.05,.38][layer]+retreat*H*(.18-r*.36);
   if(layer===0&&isPhone)y-=driftY*.27; if(layer===0 && x<W*.24){const lim=H*(isPhone?.105:.151); y=mix(y,lim+(y-lim)*.26,1-fade((x/W-.13)/.11))} if(layer===2)x+=retreat*W*.11;
   if(last){
    const dx=x-last[0],dy=y-last[1],len=Math.hypot(dx,dy);
    if(len>1e-6){
     while(need<=len){need+=piece(last[0]+dx*need/len,last[1]+dy*need/len,Math.atan2(dy,dx),r)}
     need-=len;
    }
   }
   last=[x,y];
  }
 }
 // Each strand passes in front of its neighbour on one half, behind on the other.
 for(let pass=0;pass<2;pass++){
  for(const [x,y,angle,size,slot] of parts){
   const half=(slot<16?1:0)^pass,sy=half?79:0;
   ctx.save();ctx.translate(x,y);ctx.rotate(angle);
   ctx.drawImage(atlas,slot%8*160,Math.floor(slot/8)*160+sy,160,81,-size/2,(sy/160-.5)*size,size,81/160*size);
   ctx.restore();
  }
 }
 }
 ctx.globalAlpha=1;
}
function startFrame(t){
 const q=fade((s-.04)/.94);
 prop.style.transform='translate3d(0,'+(-q*5)+'%,0) scale('+(1-q*.7)+')';
 word.style.transform='translateY('+q*30+'%) scale('+(1-q*.45)+')';
 for(let i=0;i<fly.length;i++){
  const el=fly[i],d=+el.dataset.drift,dx=(mx*W*.034+Math.cos(t*.61+i)*W*.004)*d,dy=(my*H*.04+Math.sin(t*.91+i*2)*H*.01)*d;
  const rz=mx*4*d+Math.cos(t*.61+i*3)*2.4*d+q*15*(i%2?1:-1);
  el.style.transform='translate(-50%,-50%) translate3d('+dx+'px,'+dy+'px,0) rotate('+rz+'deg) scale('+(el.style.getPropertyValue('--sz')||1)+')';
 }
 links.style.opacity=1-fade((s-.48)/.64);
 drawChain(t,q);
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
 if(s>3.6)move(3.51,540)
});
function buttonText(sel,text){const x=$(sel).firstChild;if(x.nodeValue!==text)x.nodeValue=text}
$('.assemble').onclick=()=>{selectPart(-1);move(s>4.04?3.46:4.60,1250)};
function implantFrame(t){
 const k=fade((s-3.64)/.84);
 if(k>0 && selected>=0 && (!auto||auto.to>3.6*dist))selectPart(-1);
 pieces[1].style.transform='translateY('+7.99*k+'%)';
 pieces[1].style.clipPath='inset(0 0 '+(43+8*k)+'% 0)';
 pieces[2].style.transform='translateY('+21.59*k+'%)';
 screw.style.transform='translate(-50%,'+(-50-k*10+my*3+Math.sin(t)*.9)+'%) rotate('+(-12+mx*5+k*16)+'deg)';
 buttonText('.assemble',k>.5?'Разобрать ':'Собрать ');
}
// Vertical scrolling only navigates scenes. Strokes remove plaque from the areas touched.
const teeth=$('.plaque'),dirt=$('#dirt'),brush=$('#brush'),foam=$('.foam'),flash=$('.flash');
const wash=$('.wash'),layer=dirt.getContext('2d'),original=document.createElement('canvas');
const careLabel=$('#careLabel'),careDefault=careLabel.textContent;
const views=all('#brush img'),paste=$('.paste'),soundButton=$('#sound');
const audio=new Audio('assets/brush.mp3');
audio.loop=true;audio.preload='auto';audio.volume=.55;
let seed=8191;
function random(){seed=seed*16807%2147483647;return seed/2147483647}
function preparePlaque(){
 original.width=dirt.width=1320;original.height=dirt.height=600;
 const c=original.getContext('2d');
 c.drawImage(teeth,0,0,1320,600);
 c.globalCompositeOperation='source-atop';
 for(let i=0;i<270;i++){
  const x=40+random()*1240,y=(i%2?198:389)+random()*89-39,r=10+random()*43;
  const g=c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,i%3?'rgba(146,76,15,.37)':'rgba(188,124,34,.44)');g.addColorStop(1,'rgba(147,64,12,0)');
  c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);
 }
 // Soften the edges at the gums without relying on browser-specific CSS masks.
 const gumFade=c.createLinearGradient(0,0,0,600);
 for(const [pos,value] of [[.14,'transparent'],[.33,'black'],[.65,'black'],[.85,'transparent']])gumFade.addColorStop(pos,value);
 c.globalCompositeOperation='destination-in';c.fillStyle=gumFade;c.fillRect(0,0,1320,600);
 layer.drawImage(original,0,0);
 teeth.classList.add('ready');$('.brushToggle').disabled=false;
}
if(teeth.naturalWidth)preparePlaque();else teeth.addEventListener('load',preparePlaque,{once:true});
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
 layer.clearRect(0,0,dirt.width,dirt.height);
 if(teeth.classList.contains('ready'))layer.drawImage(original,0,0);
 careLabel.textContent=careDefault;buttonText('.brushToggle','Почистить зубы ');
 careFrame(0);
}
function sweep(from,to,now){
 if(doneAt!==null)return;
 const lo=clamp(Math.min(from,to)-.075),hi=clamp(Math.max(from,to)+.075);
 const left=lo===0?0:(.055+lo*.89)*dirt.width;
 const right=hi===1?dirt.width:(.055+hi*.89)*dirt.width;
 layer.clearRect(left,0,right-left,dirt.height);
 // Feather the boundary of each stroke on the stained layer only.
 const edge=24,gradient=layer.createLinearGradient(left-edge,0,right+edge,0);
 const border=edge/(right-left+2*edge);
 gradient.addColorStop(0,'transparent');gradient.addColorStop(border,'black');
 gradient.addColorStop(1-border,'black');gradient.addColorStop(1,'transparent');
 layer.save();layer.globalCompositeOperation='destination-out';layer.fillStyle=gradient;
 layer.fillRect(left-edge,0,right-left+2*edge,dirt.height);layer.restore();
 for(let i=Math.floor(lo*100);i<Math.ceil(hi*100);i++){
  if(!cleared[i]){cleared[i]=1;covered++}
 }
 brushPos=to;lastMotion=now;
 if(covered===100){
  layer.clearRect(0,0,dirt.width,dirt.height);
  doneAt=now;demoStarted=null;stopSound();
  careLabel.textContent='Готово! Эмаль блестит. Нажмите «Сначала», чтобы повторить чистку.';
  buttonText('.brushToggle','Сначала ');
 }else {if(audible)audio.volume=.58;playSound()}
}
const brushX=(x,box)=>clamp(((x-box.left)/box.width-.055)/.89);
wash.addEventListener('pointerdown',e=>{
 if(!teeth.classList.contains('ready')||current!==4||e.button!==0||!e.isPrimary||doneAt!==null)return;
 // A tap or the beginning of a vertical swipe must not clean a tooth.
 stroke={id:e.pointerId,x:e.clientX,y:e.clientY,box:wash.getBoundingClientRect(),active:false};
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
const arch=$('.arch'), count=$('.counter');
let lastS=-1;
function position(){
 let n=0;
 while(n<5&&s>=(ends[n]+stops[n+1])/2)n++;
 updateNav(n);
 for(let i=0;i<scenes.length;i++){
  const scene=scenes[i];
  const enter=i>0?fade((s-ends[i-1])/(stops[i]-ends[i-1])):1;
  const leave=i<5?fade((s-ends[i])/(stops[i+1]-ends[i])):0;
  const a=enter*(1-leave);
  scene.style.visibility=a>.001?'visible':'hidden';
  scene.style.opacity=fade((a-.16)/.84);
  if(a>0&&!reduced)scene.style.transform='translate3d(0,'+((1-enter)*52-leave*24)+'%,'+(-leave*700)+'px)';
 }
 let from=n;
 if(s<stops[n])from--;
 from=clamp(from,0,4);
 const x=fade((s-ends[from])/(stops[from+1]-ends[from]));
 const color=skies[from].map((v,i)=>Math.round(mix(v,skies[from+1][i],x)));
 main.style.setProperty('--home-alpha',1-fade(s/.93));
 links.style.visibility=word.style.visibility=s>=stops[1]?'hidden':'visible';
 word.style.opacity=1-fade(s/.77);
 main.style.backgroundColor='rgb('+color.join(',')+')';
 count.style.setProperty('--pct',(16.66+s/stops[5]*83.34)+'%');
}
function frame(time){
 const dt=clamp((time-frameTime)*.001,.001,.1);
 frameTime=time;
 if(auto){
  const z=auto.ms===0?1:clamp((time-auto.start)/auto.ms);
  scrollTo(0,mix(auto.from,auto.to,fade(z)));
  if(z===1)auto=null;
 }
 const aim=clamp(scrollY/dist,0,stops[5]);
 if(!reduced && !auto && Math.abs(aim-s)<.54 && Math.abs(aim-s)>.002){
  s=mix(s,aim,1-Math.exp(-dt*13));
 }else s=aim;
 if(lastS!==s){position();lastS=s}
 const t=reduced?0:time*.001;
 const k=1-Math.exp(-dt*5.4);
 mx=mix(mx,reduced?0:tx,k);my=mix(my,reduced?0:ty,k);
 cx=mix(cx,mx,k*.65);cy=mix(cy,my,k*.65);
 if(s<stops[1])startFrame(t);
 if(s>ends[1]&&s<stops[3])arch.style.transform='translate(-50%,-50%) translate('+mx*2+'%,'+(my*4+Math.sin(t)*1.1)+'%) rotate('+(my*3-2)+'deg)';
 if(s>ends[2]&&s<stops[4])implantFrame(t);
 if(current===4)careFrame(t);
 requestAnimationFrame(frame)
}
let idleTimer=0,scrollDir=1,oldScroll=scrollY,startTouch=false;
addEventListener('touchstart',()=>startTouch=true,{passive:true});
addEventListener('touchend',()=>{startTouch=false;settle()},{passive:true});
function settle(){
 clearTimeout(idleTimer);
 idleTimer=setTimeout(()=>{
  if(auto||startTouch||reduced)return;
  const u=scrollY/dist;
  for(let i=0;i<5;i++){
   if(u<=ends[i]||u>=stops[i+1]) continue;
   const fraction=(u-ends[i])/(stops[i+1]-ends[i]);
   if(fraction<.055||fraction>.945)break;
   const target=fraction>(scrollDir>0?.15:.85)?stops[i+1]:ends[i];
   move(target,Math.max(270,Math.abs(target-u)*860));
   break;
  }
 },250);
}
addEventListener('scroll',()=>{
 if(scrollY!==oldScroll)scrollDir=Math.sign(scrollY-oldScroll);
 oldScroll=scrollY;
 if(!auto)settle();
},{passive:true});
const requested=scenes.findIndex(el=>'#'+el.id===location.hash);
if(requested>=0)scrollTo(0,stops[requested]*dist);
requestAnimationFrame(frame);

