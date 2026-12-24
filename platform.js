/* Original side-scrolling platform game. Fixed timestep, keyboard and multitouch. */
'use strict';
const REBORN_LEVELS=[
 {name:'Ⅰ · 旧馆回廊',length:1900,oxygen:100,bg:'aquarium.webp',platforms:[[0,300,228],[380,640,219],[720,960,232],[1050,1280,210],[1380,1600,230],[1700,1900,220]],hazards:[[530,30],[1180,25],[1530,28]],bubbles:[474,880,1430],ghost:100,line:'洛嫣：跟上我！前面有出口。'},
 {name:'Ⅱ · 沉没的泳道',length:2300,oxygen:100,bg:'water.webp',platforms:[[0,245,226],[345,515,216],[620,815,233],[900,1115,207],[1220,1445,232],[1545,1725,210],[1825,2030,233],[2135,2300,215]],hazards:[[442,26],[730,23],[1320,32],[1658,23],[1940,28]],bubbles:[380,980,1584,2175],ghost:117,line:'别停下。身后的影子正在靠近。'},
 {name:'Ⅲ · 天光',length:2590,oxygen:100,bg:'exit-water.webp',platforms:[[0,260,228],[366,540,210],[650,815,233],[925,1080,201],[1190,1400,222],[1505,1690,200],[1800,1990,226],[2095,2290,205],[2398,2590,213]],hazards:[[450,28],[735,25],[1000,20],[1280,30],[1602,22],[1910,30],[2190,24]],bubbles:[395,950,1540,2140,2430],ghost:130,line:'再游一次。为了你自己。'}
];
function PixelChase(canvas,level,opts){
 const ctx=canvas.getContext('2d'),W=640,H=300,L=REBORN_LEVELS[level],keys=new Set(),buttons=[...document.querySelectorAll('[data-run]')],bg=new Image();bg.src='assets/'+L.bg;
 canvas.width=W;canvas.height=H;let x=45,y=L.platforms[0][2]-25,vx=0,vy=0,ground=true,oxygen=100,energy=100,ghost=-175,t=0,raf=0,active=true,paused=false,done=false,last=performance.now(),acc=0,dir=1,blink=0;const taken=new Set(),listeners=[];
 const on=(el,event,fn)=>{el.addEventListener(event,fn);listeners.push(()=>el.removeEventListener(event,fn))};
 const keyMap={ArrowLeft:'left',a:'left',A:'left',ArrowRight:'right',d:'right',D:'right',ArrowUp:'jump',w:'jump',W:'jump',' ':'jump',Shift:'dash',x:'dash',X:'dash'};
 function jump(){if(ground&&!paused&&!done){vy=-326;ground=false}}
 function down(k){if(k==='jump'&&!keys.has(k))jump();keys.add(k)}
 function up(k){keys.delete(k)}
 buttons.forEach(b=>{const k=b.dataset.run;on(b,'pointerdown',e=>{e.preventDefault();b.setPointerCapture(e.pointerId);b.classList.add('active');down(k)});const release=e=>{b.classList.remove('active');up(k)};on(b,'pointerup',release);on(b,'pointercancel',release);on(b,'lostpointercapture',release)});
 on(window,'keydown',e=>{if(!keyMap[e.key])return;e.preventDefault();down(keyMap[e.key])});on(window,'keyup',e=>{if(!keyMap[e.key])return;up(keyMap[e.key])});on(window,'blur',()=>{keys.clear()});
 const groundAt=z=>L.platforms.find(a=>z>=a[0]&&z<=a[1]);
 function fail(s){if(done)return;done=true;opts.fail(s)}
 function step(dt){if(paused||done)return;t+=dt;let dash=keys.has('dash')&&energy>2,move=(keys.has('right')?1:0)-(keys.has('left')?1:0),speed=dash?253:158;
 if(opts.assist)speed*=1.07;vx=move*speed;if(move)dir=move;energy=Math.min(100,Math.max(0,energy+(dash&&move?-31:15)*dt));let nx=Math.max(10,Math.min(L.length-10,x+vx*dt)),oldBottom=y+25,ny=y+vy*dt;vy+=680*dt;ground=false;
 for(const [a,b,py] of L.platforms){if(nx+8>a&&nx-8<b&&vy>=0&&oldBottom<=py+3&&ny+25>=py){ny=py-25;vy=0;ground=true;break}}
 x=nx;y=ny;ghost+=((opts.assist?64:L.ghost)+Math.max(0,(x-ghost-290)*.10))*dt;if(ghost>x-95&&dash)ghost-=33*dt;oxygen-=(opts.assist?1.3:4.1+(level*.7)+(dash?1.1:0))*dt;
 for(let i=0;i<L.bubbles.length;i++){let bx=L.bubbles[i],p=groundAt(bx);if(!taken.has(i)&&Math.abs(x-bx)<24&&Math.abs(y+10-(p[2]-43))<45){taken.add(i);oxygen=Math.min(100,oxygen+14);ghost-=22}}
 for(const [bx,w] of L.hazards){let p=groundAt(bx);if(x+7>bx&&x-7<bx+w&&y+25>p[2]-17&&y<p[2]){if(opts.assist&&blink<=0){blink=.9;oxygen-=15;vy=-220;ghost-=30}else if(!opts.assist) return fail('被破碎的玻璃挡住了。')}}
 blink=Math.max(0,blink-dt);if(y>H+25)return fail('坠入深水。');if(oxygen<=0)return fail('氧气耗尽。');if(x-ghost<20)return fail('过去的影子追上了你。');if(x>L.length-25){done=true;opts.end()}
 }
 const shortHair=['   HHHHH  ','  HHHHHHH ',' HHHHHHHHH',' HHHssHHHH',' HsSssSsHH','  ssesssH ','   ssss   ','   BWWB   ','  BBBWBB  ',' sBBBBBBs ','  BBBBBB  ','  DDDDDD  ','  DD  DD  ','  ss  ss  ','  ss  ss  ',' SSS  SSS '];
 const longHair=['  HHHHHH  ',' HHHHHHHH ',' HHHHHHHHH',' HHHssHHHH',' HsSssSsHH',' HssesssHH',' HHssssHHH',' HHWBBWHHH',' HHWBBWHHH',' HsWBBWsHH',' HWWBBWW H','  BBBBBB  ','  DD  DD  ','  ss  ss  ','  ss  ss  ',' SSS  SSS '];
 function girl(px,py,kind,face=1,opacity=1){const pat=kind===1?longHair:shortHair,pal=kind===1?{H:'#6b463d',s:'#f4d8bb',S:'#e5ad89',e:'#473638',B:'#637e9e',W:'#e6eff2',D:'#566d9b'}:{H:'#243d59',s:'#ffdfbd',S:'#eab38d',e:'#273a5e',B:'#3c81b9',W:'#ecf7ff',D:'#243d73'};ctx.save();ctx.globalAlpha=opacity;ctx.translate(Math.round(px),Math.round(py));if(face<0)ctx.scale(-1,1);let bob=Math.abs(vx)>1&&ground?Math.round(Math.sin(t*19)):0;for(let row=0;row<pat.length;row++)for(let col=0;col<pat[row].length;col++){let c=pat[row][col];if(c===' ')continue;ctx.fillStyle=kind===2?({H:'#13436d',B:'#3292a5',W:'#6bcad0',D:'#205569',s:'#92e9ec',S:'#71a3c7',e:'#24546b'}[c]):pal[c];ctx.fillRect((col-5)*1.55,(row-16)*1.55+bob,1.65,1.65)}ctx.restore()}
 function rect(x,y,w,h,c){ctx.fillStyle=c;ctx.fillRect(Math.floor(x),Math.floor(y),Math.ceil(w),Math.ceil(h))}
 function paint(){let cam=Math.max(0,Math.min(L.length-W,x-155)),now=t;ctx.fillStyle='#072642';ctx.fillRect(0,0,W,H);
 if(bg.complete&&bg.naturalWidth){let ratio=Math.max(W/bg.naturalWidth,H/bg.naturalHeight),iw=bg.naturalWidth*ratio,ih=bg.naturalHeight*ratio;ctx.drawImage(bg,(W-iw)/2+(cam/L.length-.5)*32,(H-ih)/2,iw,ih)}
 let g=ctx.createLinearGradient(0,0,0,H);g.addColorStop(0,'#11538b44');g.addColorStop(.6,'#062a4a22');g.addColorStop(1,'#03152ee0');ctx.fillStyle=g;ctx.fillRect(0,0,W,H);
 for(let i=0;i<18;i++){let xx=((i*79+Math.sin(now*.7+i)*37-now*16)%710+710)%710-25,yy=((i*43-now*11)%270+270)%270;ctx.strokeStyle='#d3f8ff65';ctx.strokeRect(Math.round(xx),Math.round(yy),2+i%3,2+i%3)}
 for(let i=0;i<8;i++){ctx.fillStyle='#b9f9ff12';ctx.beginPath();let bx=(i*106+Math.sin(now*.5+i)*28)%W;ctx.moveTo(bx,0);ctx.lineTo(bx+15,0);ctx.lineTo(bx+150,170);ctx.lineTo(bx+87,200);ctx.closePath();ctx.fill()}
 for(const [a,b,py] of L.platforms){let left=a-cam,right=b-cam;if(right<0||left>W)continue;rect(left,py,right-left,H-py,'#0b344d');rect(left,py,right-left,5,'#79b9c5');rect(left,py+5,right-left,3,'#1c6b86');for(let z=a;z<b;z+=24){ctx.strokeStyle='#3a718766';ctx.strokeRect(z-cam,py+8,24,19);ctx.strokeRect(z-cam+12,py+27,24,19);rect(z-cam+2,py+1,11,2,'#b8e5de')}}
 for(const [bx,w] of L.hazards){let p=groundAt(bx),xx=bx-cam;for(let i=0;i<w;i+=8){ctx.beginPath();ctx.moveTo(xx+i,p[2]);ctx.lineTo(xx+i+4,p[2]-17);ctx.lineTo(xx+i+8,p[2]);ctx.fillStyle='#df9baf';ctx.fill();ctx.strokeStyle='#713348';ctx.stroke()}}
 L.bubbles.forEach((bx,i)=>{if(taken.has(i))return;let py=groundAt(bx)[2]-43,xx=bx-cam;ctx.fillStyle='#7deaff55';ctx.beginPath();ctx.arc(xx,py+Math.sin(t*3+i)*3,10,0,7);ctx.fill();ctx.strokeStyle='#b9f5ff';ctx.stroke();ctx.fillStyle='#fff';ctx.font='9px sans-serif';ctx.fillText('O₂',xx-6,py+3)});
 let exit=L.length-28-cam,ep=L.platforms.at(-1)[2];rect(exit-7,ep-68,15,68,'#c2f8ecaa');ctx.strokeStyle='#efffae';ctx.strokeRect(exit-8,ep-69,17,69);
 let lx=Math.min(L.length-30,x+58+Math.sin(t*2)*8),lp=groundAt(lx),ly=lp?lp[2]-3:y+20;girl(lx-cam,ly-1,1,1,.93);
 girl(Math.max(ghost-cam,13),y+25,2,1,.62);if(!blink||Math.floor(t*10)%2)girl(x-cam,y+25,0,dir);let progress=document.querySelector('#runProgress');if(progress)progress.textContent=Math.floor(x/L.length*100)+'%';let bar=document.querySelector('#runO2');if(bar)bar.style.width=Math.max(0,oxygen)+'%';let o=document.querySelector('#runO2text');if(o){o.textContent=Math.max(0,Math.ceil(oxygen))+'%';o.style.color=oxygen<28?'#ffb1b8':'#eaffff';}let d=document.querySelector('#runDash');if(d)d.textContent=Math.floor(energy)+'%';}
 function frame(now){if(!active)return;raf=requestAnimationFrame(frame);const dt=Math.min(.065,(now-last)/1000);last=now;acc+=dt;while(acc>1/120){step(1/120);acc-=1/120}paint()}
 raf=requestAnimationFrame(frame);return {pause(v){paused=v;if(v)keys.clear()},stop(){active=false;cancelAnimationFrame(raf);listeners.forEach(f=>f());keys.clear()},snapshot(){return{x,y,ghost,t,oxygen,energy,done}},};
}
