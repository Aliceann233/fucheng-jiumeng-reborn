/* Real time top-down maze chase. The first decision does not choose the ending. */
'use strict';
const chaseStages21=[
 ['chase1','玻璃回廊','记忆里，第一扇门亮了。'],
 ['chase2','封闭检修区','那些没能说出口的话，正一点点追上来。'],
 ['chase3','最后的隧道','水面就在前方。']
];
renderChase=function(){const r=R(),l=Math.min(2,Math.max(0,r.level||0)),[kind,label]=chaseStages21[l];root.classList.add('landscape');root.innerHTML='<div class="maze-shell maze21" id="mazeShell"><canvas id="mazeCanvas"></canvas><header class="maze-hud"><div class="maze-location21"><b>'+label+'</b><small>'+['I','II','III'][l]+' / III</small></div><div class="maze-stat"><span>O₂</span><div class="maze-track"><i id="mazeO2"></i></div><b id="mazeO2text">100%</b></div><div class="maze-stat energy"><span>冲刺</span><div class="maze-track"><i id="mazeEnergy"></i></div></div><div class="maze-object" id="mazeObjective"></div>'+btn('Ⅱ','runMenu')+'</header><div id="mazeMsg" class="maze-msg"></div><div class="joy" id="joy"><div class="joy-cross">✚</div><div class="joyknob" id="joyKnob"></div></div><div class="maze-actions"><button id="dash">冲刺<small>长按</small></button><button id="interact">互动</button></div><div class="maze-minimap"><canvas id="mapCanvas"></canvas><div class="map-legend21"><span>● 你</span><span>◆ 阀门</span><span>■ 补氧</span></div></div><div id="mazeDanger" class="maze-danger"></div></div>';
 chase=DiveMaze($('#mazeCanvas'),{kind,mapCanvas:$('#mapCanvas'),vibrate,reduced:!state.settings.motion,assist:r.assist,onFail(reason){stopMusic();showModal(reason.includes('氧气')?'氧气耗尽':'幽影追上了你','<p>'+esc(reason)+'</p><p>本关从入口重新挑战。已通过的回廊会保留。</p>'+btn('重试此关','runRetry','','control-action')+btn('降低难度后重试','runAssist','','control-alt')+btn('保存并返回标题','title','','control-alt'),true)},onEnd(){if(l<2){r.level=l+1;persist();showModal('通过回廊','<p>'+chaseStages21[l][2]+'</p>'+btn('继续向前','runNext','','control-action'),true)}else{r.level=3;r.runDone=true;r.truthPage=0;persist();go('truth')}}});
 music('chase-theme',.58);
};
/* Keep one Komorebi media element alive across the entire final act.
   Scene changes and retry dialogs must not interrupt the soundtrack. */
const priorGoChase21=go, priorMusic21=music, priorStopMusic21=stopMusic;
let finalScore21=false, scorePlayPending21=null;
function ensureFinalScore21(){
 if(!finalScore21||state.settings.mute||document.hidden)return;
 if(!audio||audio.dataset.track!=='chase-theme'){
  if(audio)audio.pause();
  audio=new Audio(assets('komorebi-chase.mp3'));
  audio.dataset.track='chase-theme';
  audio.loop=true;
  audio.preload='auto';
  audio.volume=Math.min(1,Math.max(0,.58*(state.settings.volume??.7)/.7));
 }
 if(!audio.paused||scorePlayPending21===audio)return;
 const current=audio;
 scorePlayPending21=current;
 try{
  Promise.resolve(current.play()).catch(()=>{}).finally(()=>{if(scorePlayPending21===current)scorePlayPending21=null});
 }catch{if(scorePlayPending21===current)scorePlayPending21=null}
}
music=function(name='theme',volume=.35){
 if(finalScore21){ensureFinalScore21();return}
 return priorMusic21(name,volume);
};
stopMusic=function(){
 // Only the actual mute control or a backgrounded browser may pause the track.
 // Keep its playhead intact so the next interaction resumes it.
 if(finalScore21&&!state.settings.mute&&!document.hidden)return;
 return priorStopMusic21();
};
go=function(p,opt={}){
 const continues=p==='chase'||p==='truth'||p==='float'||p==='sink'||(p==='choice'&&R().runDone);
 if(continues)finalScore21=true;
 else if(finalScore21){finalScore21=false;scorePlayPending21=null;priorStopMusic21()}
 const result=priorGoChase21(p,opt);
 if(finalScore21)ensureFinalScore21();
 return result;
};
// A real user gesture retries playback if mobile autoplay policy rejected it.
document.addEventListener('click',()=>{if(finalScore21)ensureFinalScore21()},true);
document.addEventListener('keydown',()=>{if(finalScore21)ensureFinalScore21()});
document.addEventListener('visibilitychange',()=>{if(finalScore21&&!document.hidden)ensureFinalScore21()});

