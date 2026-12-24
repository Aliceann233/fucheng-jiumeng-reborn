/* GPU driven refraction and moving caustics. Original shaders, no external runtime. */
window.WaterFX=(function(){
let stop=()=>{}; const vertex='attribute vec2 p; varying vec2 uv; void main(){uv=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
const fragment=`precision mediump float; varying vec2 uv; uniform sampler2D tex; uniform vec2 resolution; uniform vec2 imageSize; uniform float t; uniform float mode; 
float wave(vec2 p,float a,float f,float s){return sin(dot(p,vec2(cos(a),sin(a)))*f+t*s);}
vec2 hash2(vec2 p){return fract(sin(vec2(dot(p,vec2(127.1,311.7)),dot(p,vec2(269.5,183.3))))*43758.5453);}
float caustic(vec2 p){vec2 ip=floor(p),fp=fract(p);float m1=10.,m2=10.;for(int j=-1;j<=1;j++){for(int i=-1;i<=1;i++){vec2 g=vec2(float(i),float(j));vec2 h=hash2(ip+g);vec2 o=.5+.36*sin(t*.48+6.2831*h);vec2 r=g+o-fp;float d=dot(r,r);if(d<m1){m2=m1;m1=d;}else if(d<m2){m2=d;}}}float border=m2-m1;return exp(-22.*abs(border));}
void main(){
vec2 q=vec2(uv.x,1.-uv.y);vec2 p=q*vec2(resolution.x/resolution.y,1.)*10.;
float u=wave(p,.43,2.2,.64)+wave(p,2.1,3.7,-.71)*.44;
float v=wave(p,1.31,2.8,-.62)+wave(p,3.0,4.2,.65)*.35;
float glass=smoothstep(.13,.38,q.x)*smoothstep(.19,.36,q.y)*(1.-smoothstep(.72,.87,q.y));
float floorlight=smoothstep(.57,.94,q.y);
float mask=mode>.5?.7+floorlight*.3:glass*.84+floorlight*.14;
vec2 off=vec2(u,v)*(.0028+mask*.0046);
vec2 aspect=vec2(1.0);float a=resolution.x/resolution.y,b=imageSize.x/imageSize.y;if(a>b)aspect.y=b/a;else aspect.x=a/b;
vec2 src=(q-.5)*aspect+.5;vec2 coord=clamp(src+off*aspect,.003,.997);
vec3 col=texture2D(tex,coord).rgb;
float lum=dot(col,vec3(.21,.64,.15));
vec2 qca=p*vec2(1.45,1.05)+vec2(t*.08,-t*.05);
qca+=vec2(sin(qca.y*1.48+t*.68),cos(qca.x*1.91-t*.55))*.28;
float ca=caustic(qca);
float surf=pow(max(0.,1.-q.y),2.0);
float ray=pow(max(0.,sin((q.x-.53)*17.+q.y*3.1+sin(t*.22)*.7)),6.)*surf;
float beam=pow(max(0.,sin(q.x*32.+q.y*7.+t*.33)),10.)*surf;
float scint=pow(max(0.,.5+.5*sin(u*1.8+v*1.5+t*.3)),3.);
float gain=mask*(.28+lum*.85)*(mode>.5?.52:.38);
col=col*(.97+.055*sin(u+v)+.045*scint);
col+=vec3(.22,.83,.78)*ca*gain*.40;
col+=vec3(.04,.18,.20)*(ray*.27+beam*.18)*(mode>.5?1.:glass);
float crest=exp(-pow((q.y-.43-.065*sin(q.x*5.3+t*.52))*10.,2.));col+=vec3(.04,.21,.24)*scint*glass*.22+vec3(.11,.57,.54)*crest*scint*glass*.12;
float edge=smoothstep(.32,.81,length((q-vec2(.5,.47))*vec2(.78,1.0)));
col*=1.-edge*.22;
gl_FragColor=vec4(col,1.);}

`;
function start(canvas,src,mode=0,reduced=false){stop(); if(!canvas)return;const gl=canvas.getContext('webgl',{alpha:false,antialias:false,preserveDrawingBuffer:false});if(!gl){canvas.style.background='url('+src+') center/cover';if(!reduced)canvas.classList.add('water-fallback');return}canvas.classList.remove('water-fallback');const make=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));return s};let pr;try{pr=gl.createProgram();gl.attachShader(pr,make(gl.VERTEX_SHADER,vertex));gl.attachShader(pr,make(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(pr);if(!gl.getProgramParameter(pr,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pr));gl.useProgram(pr)}catch(e){canvas.style.background='url('+src+') center/cover';return}
const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);let loc=gl.getAttribLocation(pr,'p');gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,2,gl.FLOAT,false,0,0);
let tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,1,1,0,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array([4,45,56,255]));
const un=n=>gl.getUniformLocation(pr,n),ut=un('t'),ur=un('resolution'),us=un('imageSize');gl.uniform1f(un('mode'),mode);let iw=1,ih=1,live=true,id=0,t0=performance.now(),last=0;const img=new Image();img.onload=()=>{if(!live)return;iw=img.width;ih=img.height;gl.bindTexture(gl.TEXTURE_2D,tex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,img)};img.src=src;function loop(now){if(!live||!canvas.isConnected)return;id=requestAnimationFrame(loop);if(now-last<32)return;last=now;const d=Math.min(1.16,window.devicePixelRatio||1),w=Math.max(1,Math.round(canvas.clientWidth*d)),h=Math.max(1,Math.round(canvas.clientHeight*d));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;gl.viewport(0,0,w,h)}gl.uniform2f(ur,w,h);gl.uniform2f(us,iw,ih);gl.uniform1f(ut,reduced?0:(now-t0)*.001);gl.drawArrays(gl.TRIANGLES,0,6)}id=requestAnimationFrame(loop);stop=()=>{live=false;cancelAnimationFrame(id);try{gl.deleteTexture(tex);gl.deleteBuffer(b);gl.deleteProgram(pr);/* release only resources; context can be reused */}catch(e){}}}
return{start,stop:()=>stop()};
})();
window.ChaseGame=function(canvas,opts){
 const ctx=canvas.getContext('2d'),g=canvas.parentNode;let W=0,H=0,dpr=1,last=0,raf=0,active=true,paused=false,elapsed=0,spawnAt=.45,x=1,lane=1,boost=false,energy=100,oxygen=100,threat=22,flash=0,hits=0,passedGate=false,obstacles=[],particles=[],warning='',warnEnd=0;
 const segment=opts.segment, duration=[22,25,29][segment]||22, gateAt=duration-6, pattern=[[0,2],[1],[0,1],[2],[1,2],[0],[0,2],[1],[0,1],[2],[0],[1,2],[0,2]], sprite=[]; for(let n=1;n<=4;n++){const im=new Image();im.src='assets/swim-'+n+'.webp';sprite.push(im)}const luo=new Image();luo.src='assets/luo.webp';
 const el=id=>document.getElementById(id);const ui=()=>{el('o2bar').style.width=Math.max(0,oxygen)+'%';el('o2text').textContent=Math.ceil(oxygen)+'%';el('threatbar').style.width=Math.min(100,threat)+'%';el('threattext').textContent=threat>75?'逼近':threat>45?'正在接近':'距离尚远';el('distance').textContent=Math.max(0,Math.ceil(duration-elapsed))+' 秒';el('boost').classList.toggle('hot',boost&&energy>1);el('boost').textContent='冲刺 '+Math.floor(energy)+'%';el('chase-msg').textContent=elapsed<warnEnd?warning:(elapsed<3?'左右滑动躲避，长按冲刺拉开距离':'')};
 function msg(s,sec=1.8){warning=s;warnEnd=elapsed+sec}
 function layout(){dpr=Math.min(2,devicePixelRatio||1);W=canvas.clientWidth;H=canvas.clientHeight;const w=Math.round(W*dpr),h=Math.round(H*dpr);if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}}
 function laneX(l,z){const horizon=W*.5,spread=W*(.13+.24*z);return horizon+(l-1)*spread}
 function pos(z){return H*(.22+.58*z)}
 function damage(n){oxygen-=n;threat+=15;hits++;flash=.27;opts.vibrate?.(30);msg('撞到障碍！氧气下降',1.1)}
 function spawn(){let idx=Math.floor(spawnAt*100)%pattern.length;let lanes=pattern[idx];if(segment===0&&elapsed<4)lanes=[0];if(segment===0&&lanes.length===2&&elapsed<8)lanes=[lanes[0]];if(elapsed>gateAt-4&&elapsed<gateAt+4)return;for(const l of lanes)obstacles.push({lane:l,z:0,type:'debris',tilt:(l-1)*.21});const free=[0,1,2].filter(l=>!lanes.includes(l));if(Math.random()<.42||elapsed<6)obstacles.push({lane:free[Math.floor(Math.random()*free.length)],z:-.085,type:'air'})}
 function end(win,reason){if(!active)return;active=false;cancelAnimationFrame(raf);opts.onEnd(win,reason)}
 function frame(now){if(!active)return;raf=requestAnimationFrame(frame);layout();let dt=Math.min(.10,(now-last)/1000||.016);last=now;if(paused)return;elapsed+=dt;const b=boost&&energy>1;energy=Math.max(0,Math.min(100,energy+(b?-34:14)*dt));if(energy===0)boost=false;oxygen-=(b?2.35:1.31+segment*.17)*dt;threat+=((b?-20:2.3+segment*.31))*dt;threat=Math.max(3,threat);x+=(lane-x)*Math.min(1,dt*10.5);flash=Math.max(0,flash-dt);
 if(elapsed>=spawnAt&&elapsed<duration-3){spawn();spawnAt+=Math.max(.91,1.55-segment*.17-elapsed*.009)}
 if(!passedGate&&elapsed>gateAt){passedGate=true;let correct=segment===0?0:segment===1?2:1;obstacles.push({type:'gate',lane:correct,z:-.08});msg(segment===0?'分水闸：旋律第 1 个音':'分水闸：旋律第 '+(segment===1?'3':'4')+' 个音',3.5)}
 let speed=(.25+segment*.035+(b?.10:0));for(const o of obstacles){o.z+=dt*speed;if(!o.hit&&o.z>=.82){o.hit=true;if(o.type==='debris'&&Math.abs(x-o.lane)<.42)damage(19);if(o.type==='air'&&Math.abs(x-o.lane)<.45){oxygen=Math.min(100,oxygen+17);threat=Math.max(0,threat-4);msg('补充氧气 +17%',.9)}if(o.type==='gate'){if(Math.abs(x-o.lane)>.5){damage(24);msg('错误水闸！记住恢复的旋律',2)}else{oxygen=Math.min(100,oxygen+9);msg('水闸通过',1.4)}}}}
 obstacles=obstacles.filter(o=>o.z<1.28);
 if(oxygen<=0||threat>=100){end(false,oxygen<=0?'氧气耗尽':'被暗流追上');return}if(elapsed>=duration){end(true);return}
 ctx.setTransform(dpr,0,0,dpr,0,0);ctx.clearRect(0,0,W,H);
 // moving particles and lane lights
 const time=elapsed;ctx.save();ctx.globalAlpha=.42;for(let i=0;i<75;i++){const z=((i*.137+time*(.10+(b?.09:0)))%1);const px=(Math.sin(i*415.24)*.5+.5)*W,py=H*(.10+.88*z);ctx.fillStyle=i%5===0?'#a1f8e9':'#84c3c8';ctx.beginPath();ctx.arc(px,py,(.3+z*1.8)*(i%3+1)*.5,0,Math.PI*2);ctx.fill()}ctx.restore();
 // flowing swimmer lanes, subtle not grid over scenery
 ctx.strokeStyle='#75b9bb49';ctx.lineWidth=1;for(let n=0;n<2;n++){ctx.beginPath();ctx.moveTo(laneX(n+.5,0),pos(0));ctx.lineTo(laneX(n+.5,1.25),pos(1.25));ctx.stroke()}
 const sorted=obstacles.slice().sort((a,b)=>a.z-b.z);for(const o of sorted){const z=Math.max(0,o.z),px=laneX(o.lane,z),py=pos(z),size=15+z*63;ctx.save();ctx.translate(px,py);if(o.type==='air'){ctx.shadowBlur=12;ctx.shadowColor='#8dfff2';ctx.strokeStyle='#a8ffed';ctx.fillStyle='#5dd8e84d';ctx.lineWidth=2;ctx.beginPath();ctx.arc(0,0,size*.35,0,Math.PI*2);ctx.fill();ctx.stroke();ctx.fillStyle='#dcfffd';ctx.font='bold '+Math.max(8,size*.27)+'px Arial';ctx.textAlign='center';ctx.fillText('O₂',0,size*.09)}else if(o.type==='debris'){ctx.rotate(o.tilt+Math.sin(elapsed+o.lane)*.07);ctx.fillStyle='#193c43';ctx.strokeStyle='#9eccc7';ctx.lineWidth=2;ctx.shadowColor='#001015';ctx.shadowBlur=5;ctx.fillRect(-size*.58,-size*.24,size*1.16,size*.48);ctx.strokeRect(-size*.58,-size*.24,size*1.16,size*.48);ctx.strokeStyle='#6c9290';for(let j=-2;j<=2;j++){ctx.beginPath();ctx.moveTo(j*size*.18,-size*.24);ctx.lineTo(j*size*.18,size*.24);ctx.stroke()}ctx.fillStyle='#e6bd66';ctx.fillRect(-size*.57,-size*.24,size*.13,size*.48);ctx.fillRect(size*.44,-size*.24,size*.13,size*.48)}else{const nums=segment===0?[3,1,6]:segment===1?[1,6,5]:[3,6,1];for(let n=0;n<3;n++){let dx=laneX(n,z)-px,sz=size*1.35;ctx.strokeStyle='#9ce1e1';ctx.lineWidth=3;ctx.fillStyle='#071f2ceb';ctx.fillRect(dx-sz*.43,-sz*.66,sz*.86,sz*1.05);ctx.strokeRect(dx-sz*.43,-sz*.66,sz*.86,sz*1.05);ctx.font='bold '+Math.max(11,sz*.46)+'px Arial';ctx.fillStyle='#b4f5ed';ctx.textAlign='center';ctx.fillText(nums[n],dx,-sz*.03)}}ctx.restore()}
 // dark pressure wave encroaching from below, visually reacts to threat; no human model
 let dangerY=H*(1.14-threat*.0044);let gr=ctx.createLinearGradient(0,dangerY-H*.09,0,H);gr.addColorStop(0,'#00101b00');gr.addColorStop(.37,'#00101999');gr.addColorStop(1,'#000811f8');ctx.fillStyle=gr;ctx.beginPath();ctx.moveTo(0,H);ctx.lineTo(0,dangerY);for(let i=0;i<=W;i+=6)ctx.lineTo(i,dangerY+Math.sin(i*.036+elapsed*4)*14+Math.cos(i*.075-elapsed*3.2)*7);ctx.lineTo(W,H);ctx.closePath();ctx.fill();ctx.save();ctx.globalAlpha=Math.min(.35,threat/260);ctx.strokeStyle='#7ce2de';ctx.lineWidth=1.5;for(let j=0;j<6;j++){ctx.beginPath();for(let i=0;i<=W;i+=8){let yy=dangerY+j*8+Math.sin(i*.043+elapsed*5+j*.78)*11+Math.cos(i*.066-elapsed*2)*4;if(i===0)ctx.moveTo(i,yy);else ctx.lineTo(i,yy)}ctx.stroke()}ctx.restore();
 const px=laneX(x,.84),py=pos(.84),sw=Math.min(W*.30,116),sh=sw*1.42;let im=sprite[Math.floor(elapsed*(b?10:5))%4];ctx.save();ctx.translate(px,py);ctx.rotate((lane-x)*.28);ctx.shadowColor='#76eddb';ctx.shadowBlur=10;ctx.globalAlpha=flash>0&&Math.floor(elapsed*25)%2?0.35:1;if(im.complete&&im.naturalWidth)ctx.drawImage(im,-sw/2,-sh*.65,sw,sh);ctx.restore();
 // colored trail bubbles when boosting
 if(b){ctx.fillStyle='#d7ffec99';for(let i=0;i<13;i++){ctx.beginPath();ctx.arc(px+Math.sin(i*3+time*7)*16,py+20+i*5,2.6-i*.12,0,Math.PI*2);ctx.fill()}}
 if(segment===2&&elapsed<6&&luo.complete&&luo.naturalWidth){ctx.globalAlpha=Math.max(0,(6-elapsed)/6)*.75;ctx.drawImage(luo,W*.65,H*.28,52,76);ctx.globalAlpha=1}
 if(flash>0){ctx.fillStyle='rgba(220,50,35,'+flash*.8+')';ctx.fillRect(0,0,W,H)}ui();
 }
 function move(d){lane=Math.max(0,Math.min(2,lane+d))}
 let sx=0,sy=0,drag=false;canvas.addEventListener('pointerdown',e=>{sx=e.clientX;sy=e.clientY;drag=true;canvas.setPointerCapture?.(e.pointerId)});canvas.addEventListener('pointermove',e=>{if(!drag)return;let dx=e.clientX-sx,dy=e.clientY-sy;if(Math.abs(dx)>35){move(dx>0?1:-1);sx=e.clientX}else if(dy<-40){boost=true;sy=e.clientY}});const release=()=>{drag=false;boost=false};canvas.addEventListener('pointerup',release);canvas.addEventListener('pointercancel',release);
 const key=e=>{if(e.key==='ArrowLeft')move(-1);if(e.key==='ArrowRight')move(1);if(e.key===' '){boost=true;e.preventDefault()}};const up=e=>{if(e.key===' ')boost=false};window.addEventListener('keydown',key);window.addEventListener('keyup',up);
 const clean=()=>{active=false;cancelAnimationFrame(raf);window.removeEventListener('keydown',key);window.removeEventListener('keyup',up)};raf=requestAnimationFrame(frame);return{move,boost:v=>boost=v,pause:v=>paused=v,stop:clean};
};
