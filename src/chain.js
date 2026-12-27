'use strict';

// Cubic paths in viewport coordinates. Build the centres only when the viewport changes.
// X is the long axis of the original Blender mesh. All distances use its local units.
function dentalStrands(w,h,phone){
 const paths=phone ? [
  [[-.15,.112],[.15,.108],[.40,.061],[.625,.144],[.86,.231],[.77,.39],[1.19,.329]],
  [[-.12,.76],[.09,.69],[.19,.44],[.43,.52],[.74,.66],[.84,.44],[1.13,.41]],
  [[-.22,.824],[.2,1.02],[.395,.611],[.68,.728],[.92,.83],[1.055,.622],[1.28,.71]]
 ] : [
  [[-.16,.152],[.09,.162],[.19,.089],[.296,.216],[.425,.37],[.52,.21],[.59,.17],[.70,.107],[.761,-.11],[.651,-.37]],
  [[-.11,.93],[.08,.84],[.20,.479],[.37,.544],[.58,.624],[.622,.32],[.787,.355],[.89,.377],[.928,.285],[1.21,.153]],
  [[.32,1.28],[.18,1.04],[.34,.859],[.539,.724],[.724,.601],[.88,.593],[.96,.745],[1.073,.947],[1.17,.785],[1.32,.575]]
 ];
 // The centre strand continues across all scenes. The other two arc out
 // of the viewport near the opening title. Sample each as a single curve.
 if(phone){
  paths[0].push([1.41,.297],[1.35,-.10],[1.55,-.31]);
  paths[2].push([1.49,.79],[1.54,1.19],[1.70,1.40]);
  paths[1].push(
   [1.42,.38],[1.68,.48],[1.95,.645],
   [2.25,.83],[2.58,.51],[2.93,.715],
   [3.25,.90],[3.57,.90],[3.95,.70],
   [4.24,.55],[4.54,.73],[4.79,.51],
   [5.04,.29],[4.91,-.03],[5.11,-.30]
  );
 }else{
  paths[2].splice(-3,3,[1.05,.91],[1.08,1.24],[1.28,1.46]);
  paths[1].splice(-3,3,
   [.90,.38],[.99,.43],[1.18,.47],
   [1.41,.518],[1.67,.49],[1.88,.72],
   [2.08,.90],[2.27,.89],[2.46,.70],
   [2.67,.49],[2.83,.22],[3.03,.17],
   [3.32,.10],[3.46,.20],[3.66,.55],
   [3.86,.90],[4.14,.90],[4.38,.815],
   [4.66,.716],[4.77,.39],[4.94,.23],
   [5.11,.07],[5.13,-.15],[5.39,-.22]
  );
 }
 const base=Math.max(26,Math.min(w*.044,h*.08))*(phone?1.17:.94);
 return paths.map((line,layer)=>{
  const scale=base*[.62,1.04,1.3][layer], pitch=scale*.60;
  const points=[];
  let length=0;
  for(let j=0;j<line.length-1;j+=3){
   for(let n=j?1:0;n<=128;n++){
    const u=n/128,v=1-u;
    const coord=i=>v*v*v*line[j][i]+3*v*v*u*line[j+1][i]+3*v*u*u*line[j+2][i]+u*u*u*line[j+3][i];
    const x=coord(0)*w,y=coord(1)*h,prev=points[points.length-1];
    if(prev)length+=Math.hypot(x-prev.x,y-prev.y);
    points.push({x,y,length});
   }
  }
  // Continue along the end tangents so there are never exposed ends at screen edges.
  function sample(d){
   let lo=0,hi=points.length-1;
   while(hi-lo>1){
    const mid=(lo+hi)>>1;
    if(points[mid].length<d)lo=mid;else hi=mid;
   }
   const a=points[lo],b=points[hi],r=(d-a.length)/(b.length-a.length);
   return {x:a.x+(b.x-a.x)*r,y:a.y+(b.y-a.y)*r};
  }
  const links=[],extra=Math.ceil(.43*Math.max(w,h)/pitch);
  for(let i=-extra;i*pitch<length+extra*pitch;i++){
   const d=i*pitch,p=sample(d),a=sample(d-pitch*.46),b=sample(d+pitch*.46);
   const dx=b.x-a.x,dy=b.y-a.y,k=1/Math.hypot(dx,dy);
   links.push({x:p.x,y:p.y,tx:dx*k,ty:dy*k,odd:i&1});
  }
  return {links,scale};
 });
}

function createDentalChain(host,mesh){
 const unpack=(raw,Type)=>new Type(Uint8Array.from(atob(raw),c=>c.charCodeAt(0)).buffer);
 const vertices=unpack(mesh.vertices,Int16Array),indices=unpack(mesh.indices,Uint16Array);
 const chrome=new Image();
 let w,h,dpr,phone,strands,instances,renderer,dirty=true;
 const canvas=document.createElement('canvas');
 host.append(canvas);
 function fallback(){
  const replacement=document.createElement('canvas');
  host.replaceChildren(replacement);
  renderer=dentalSoftware(replacement,vertices,indices,chrome);
  if(strands)resize(w,h,dpr,phone);
 }
 chrome.onload=()=>{
  try{
   renderer=dentalGPU(canvas,vertices,indices,chrome,unpack(mesh.lowIndices,Uint16Array));
  }catch(err){console.warn('Chain renderer',err.message)}
  if(!renderer){fallback();return}
  canvas.addEventListener('webglcontextlost',fallback,{once:true});
  if(strands)resize(w,h,dpr,phone);
 };
 chrome.onerror=()=>console.warn('Cannot load the Blender chrome material.');
 chrome.src=mesh.material;
 function resize(width,height,pixel,portrait){
  w=width;h=height;dpr=pixel;phone=portrait;
  strands=dentalStrands(w,h,phone);
  instances=new Float32Array(strands.reduce((n,s)=>n+s.links.length,0)*6);
  if(renderer)renderer.resize(Math.round(w*dpr),Math.round(h*dpr),instances.byteLength,strands[2].scale*dpr);
  dirty=true;
 }
 let lastT=-1,lastQ=-1,lastX,lastY;
 function draw(t,q,x,y){
  if(!renderer||(!dirty&&t===lastT&&q===lastQ&&x===lastX&&y===lastY))return;
  dirty=false;lastT=t;lastQ=q;lastX=x;lastY=y;
  // All strands use one rotation, including the offscreen links. The only difference
  // between neighbours is a fixed quarter turn to keep the two loops interlocked.
  const roll=.46+t*(2*Math.PI/16),cs=Math.cos(roll),sn=Math.sin(roll);
  const tilt=.012*Math.sin(t*.55)+.012*x,ct=Math.cos(tilt),st=Math.sin(tilt);
  const px=w*.5,py=h*.46,travel=w*(q-.045*Math.sin(q*Math.PI*2));
  const dx=w*(.036*x+.007*Math.sin(t*.54)),dy=h*(.032*y+.012*Math.cos(t*.72));
  let n=0;
  for(let i=0;i<3;i++){
   const strand=strands[i],scale=strand.scale;
   const ox=px+dx*(.69+i*.25);
   const oy=py+dy*(i===0?.35:.83+i*.16);
   for(const p of strand.links){
    const u=p.x-px-travel,v=p.y-py;
    const lx=ox+ct*u-st*v,ly=oy+st*u+ct*v;
    if(lx< -scale||lx>w+scale||ly< -scale||ly>h+scale)continue;
    instances[n++]=lx;instances[n++]=ly;
    instances[n++]=(ct*p.tx-st*p.ty)*scale;
    instances[n++]=(st*p.tx+ct*p.ty)*scale;
    instances[n++]=p.odd;instances[n++]=i;
   }
  }
  renderer.draw(instances,n/6,cs,sn,w,h);
 }
 return {resize,draw};
}

function dentalGPU(canvas,vertices,indices,chrome,lowIndices){
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,depth:true,powerPreference:'low-power'});
 if(!gl)return null;
 const program=gl.createProgram();
 function shader(type,source){
  const s=gl.createShader(type);
  gl.shaderSource(s,source);gl.compileShader(s);
  if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
  gl.attachShader(program,s);gl.deleteShader(s);
 }
 shader(gl.VERTEX_SHADER,`#version 300 es
 layout(location=0) in vec3 position;
 layout(location=1) in vec3 normal;
 layout(location=2) in vec4 frame;
 layout(location=3) in vec2 order;
 uniform vec2 viewport;
 uniform vec2 roll;
 out vec3 N;
 out float cavity;
 flat out float back;
 void main(){
  vec2 r=order.x>.5 ? vec2(-roll.y,roll.x) : roll;
  mat2 rotateX=mat2(r,vec2(-r.y,r.x));
  vec2 yz=rotateX*position.yz;
  vec2 nyz=rotateX*normal.yz;
  mat2 basis=mat2(frame.zw,vec2(frame.w,-frame.z));
  vec2 pixel=frame.xy+basis*vec2(position.x,yz.y);
  gl_Position=vec4(pixel/viewport*vec2(2.,-2.)+vec2(-1.,1.),(1.-order.y)*.60+yz.x*.50,1.);
  N=vec3(basis*vec2(normal.x,nyz.y)/length(frame.zw),-nyz.x);
  cavity=smoothstep(-.22,.18,dot(normal,position));
  back=1.-step(.5,order.y);
 }`);
 shader(gl.FRAGMENT_SHADER,`#version 300 es
 precision highp float;
 uniform sampler2D chrome;
 in vec3 N;
 in float cavity;
 flat in float back;
 out vec4 result;
 void main(){
  vec3 n=normalize(N);
  vec3 color=texture(chrome,vec2(.5)+n.xy*.496).rgb;
  float rim=pow(1.-abs(n.z),3.);
  color=(color-.5)*1.18+.50;
  color=color*(.74+.33*cavity)+.28*rim;
  color=mix(color,vec3(.937,.93,.975),back*.18);
  result=vec4(color,1.);
 }`);
 gl.linkProgram(program);
 if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(program));
 gl.useProgram(program);
 const viewport=gl.getUniformLocation(program,'viewport'),roll=gl.getUniformLocation(program,'roll');
 gl.bindTexture(gl.TEXTURE_2D,gl.createTexture());
 gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,chrome);
 gl.generateMipmap(gl.TEXTURE_2D);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
 gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
 gl.enable(gl.DEPTH_TEST);gl.enable(gl.CULL_FACE);
 function attribute(slot,size,type,normalized,stride,offset,divisor){
  gl.enableVertexAttribArray(slot);
  gl.vertexAttribPointer(slot,size,type,normalized,stride,offset);
  gl.vertexAttribDivisor(slot,divisor);
 }
 gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());
 let triangleIndices;
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
 gl.bufferData(gl.ARRAY_BUFFER,vertices,gl.STATIC_DRAW);
 attribute(0,3,gl.SHORT,true,12,0,0);
 attribute(1,3,gl.SHORT,true,12,6,0);
 gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
 attribute(2,4,gl.FLOAT,false,24,0,1);
 attribute(3,2,gl.FLOAT,false,24,16,1);
 canvas.dataset.renderer='webgl2';
 return {
  resize(width,height,bytes,maxPixels){
   const selected=maxPixels<=86?lowIndices:indices;
   if(triangleIndices!==selected){
    triangleIndices=selected;gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,selected,gl.STATIC_DRAW);
   }
   canvas.width=width;canvas.height=height;
   gl.viewport(0,0,width,height);
   gl.bufferData(gl.ARRAY_BUFFER,bytes,gl.DYNAMIC_DRAW);
  },
  draw(data,count,cs,sn,w,h){
   gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
   gl.uniform2f(viewport,w,h);
   gl.uniform2f(roll,cs,sn);
   gl.bufferSubData(gl.ARRAY_BUFFER,0,data,0,count*6);
   gl.drawElementsInstanced(gl.TRIANGLES,triangleIndices.length,gl.UNSIGNED_SHORT,0,count);
  }
 };
}

// Canvas fallback for browsers without WebGL2. Project the same mesh twice per
// frame, then reuse the two perpendicular loops on every path. The depth split
// lets each loop pass behind and in front of its neighbours at the crossings.
function dentalSoftware(canvas,vertices,indices,chrome){
 const ctx=canvas.getContext('2d'),tiles=document.createElement('canvas');
 const size=128,span=size*2;
 tiles.width=span+size;tiles.height=span;
 const off=tiles.getContext('2d');
 off.drawImage(chrome,0,0,span,span);
 const tex=off.getImageData(0,0,span,span).data;
 const stamp=off.createImageData(span,span),out=stamp.data;
 const depth=new Float32Array(size*size);
 const v=Float32Array.from(vertices,k=>k/32767),p=new Float32Array(v.length/6*8);
 function project(side,c,s){
  depth.fill(1);
  for(let i=0,j=0;i<v.length;i+=6,j+=8){
   p[j]=size*(.5+v[i])-.5;
   p[j+1]=size*(.5-v[i+1]*s-v[i+2]*c)-.5;
   p[j+2]=v[i+1]*c-v[i+2]*s;
   p[j+3]=v[i+3];
   p[j+4]=-v[i+4]*s-v[i+5]*c;
   p[j+5]=-v[i+4]*c+v[i+5]*s;
   const u=Math.min(1,Math.max(0,(v[i]*v[i+3]+v[i+1]*v[i+4]+v[i+2]*v[i+5]+.22)*2.5));
   p[j+6]=.72+.34*u*u*(3-2*u);
   p[j+7]=p[j+2]+.084*p[j+5];
  }
  for(let i=0;i<indices.length;i+=3){
   const a=8*indices[i],b=8*indices[i+1],d=8*indices[i+2];
   if(p[a+5]<=0&&p[b+5]<=0&&p[d+5]<=0)continue;
   const ax=p[a],ay=p[a+1],bx=p[b],by=p[b+1],dx=p[d],dy=p[d+1];
   const det=(bx-ax)*(dy-ay)-(by-ay)*(dx-ax);
   if(Math.abs(det)<.00001)continue;
   const left=Math.ceil(Math.min(ax,bx,dx)),right=Math.floor(Math.max(ax,bx,dx));
   const top=Math.ceil(Math.min(ay,by,dy)),bottom=Math.floor(Math.max(ay,by,dy));
   for(let y=top;y<=bottom;y++)for(let x=left;x<=right;x++){
    const f=((x-ax)*(dy-ay)-(y-ay)*(dx-ax))/det;
    const g=((bx-ax)*(y-ay)-(by-ay)*(x-ax))/det;
    const e=1-f-g;
    if(f<0||g<0||e<0)continue;
    const z=e*p[a+2]+f*p[b+2]+g*p[d+2],key=y*size+x;
    if(z>=depth[key])continue;
    depth[key]=z;
    const nx=e*p[a+3]+f*p[b+3]+g*p[d+3],ny=e*p[a+4]+f*p[b+4]+g*p[d+4];
    const nz=e*p[a+5]+f*p[b+5]+g*p[d+5];
    const inv=1/Math.sqrt(nx*nx+ny*ny+nz*nz);
    const u=(span*(.5+.496*nx*inv))|0,vv=(span*(.5+.496*ny*inv))|0;
    const sample=4*(u+vv*span);
    const light=e*p[a+6]+f*p[b+6]+g*p[d+6],rim=71*(1-Math.abs(nz*inv))**3;
    const near=e*p[a+7]+f*p[b+7]+g*p[d+7]<0;
    const start=x+size*side+y*span,back=4*start,front=4*(start+size*span);
    const slot=near?front:back;
    out[slot]=tex[sample]*light+rim;
    out[slot+1]=tex[sample+1]*light+rim;
    out[slot+2]=tex[sample+2]*light+rim;
    out[slot+3]=255;out[(near?back:front)+3]=0;
   }
  }
 }
 canvas.dataset.renderer='canvas2d';
 return {
  resize(width,height){
   canvas.width=width;canvas.height=height;
   ctx.imageSmoothingQuality='low';
  },
  draw(data,count,cs,sn,w,h){
   out.fill(0);project(0,cs,sn);project(1,-sn,cs);
   off.putImageData(stamp,0,0);
   // Downsample once per orientation. Reuse the smaller tiles on thin strands.
   off.clearRect(span,0,size,span);
   off.drawImage(tiles,0,0,span,span,span,0,size,size);
   off.drawImage(tiles,span,0,size,size,span,size,size/2,size/2);
   ctx.resetTransform();ctx.clearRect(0,0,canvas.width,canvas.height);
   const sx=canvas.width/w,sy=canvas.height/h;
   for(let layer=0;layer<3;layer++){
    ctx.globalAlpha=layer===0?.82:1;
    for(let pass=0;pass<2;pass++)for(let i=0;i<count*6;i+=6){
     if(data[i+5]!==layer)continue;
     const dx=data[i+2],dy=data[i+3];
     ctx.setTransform(sx*dx,sy*dy,-sx*dy,sy*dx,sx*data[i],sy*data[i+1]);
     const pixels=Math.hypot(sx*dx,sy*dy);
     const tile=pixels<40?size/4:pixels<80?size/2:size;
     const u=(tile===size?0:span)+tile*data[i+4],v=(tile===size/4?size:0)+tile*pass;
     ctx.drawImage(tiles,u,v,tile,tile,-.5,-.5,1,1);
    }
   }
  }
 };
}
