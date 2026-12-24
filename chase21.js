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
const priorGoChase21=go;
go=function(p,opt={}){const result=priorGoChase21(p,opt);if(p==='chase')music('chase-theme',.58);return result};
