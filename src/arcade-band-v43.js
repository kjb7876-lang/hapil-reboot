/* 색을 따라 두꺼워지는 장단(12-30). 배경음악 파일은 그대로 두고, 그 위에 장구·가야금을 실시간으로 얹는다.
 *  · 색이 차오를수록(25·50·75·100) 장구 가락이 촘촘해지고, 만개하면 가야금이 함께 휘몰아친다. 맞아서 색이 빠지면 도로 성겨진다.
 *  · 보스가 한 묶음을 쏘면 장구 한 대로 받는다. 엔진(createRun song)이 쏘는 순간을 곡의 잔박에 얹어 주므로 공격이 곧 북가락이 된다.
 *  · 음량은 배경음 음량을 따른다(배경음을 끄면 같이 꺼지고, 잦아들면 같이 잦아든다). 타이머를 만들지 않고 화면이 한 칸마다 부른다. */
(function(root){
  'use strict';
  // 곡 파일의 0초가 첫 박이고 길이는 마디 수에 꼭 맞는다(tests/arcade-v43-band.test.cjs 가 파일 길이와 맞춰 본다).
  // bpm: 한 박, cut: 한 박을 나눈 잔박, bar: 한 마디의 잔박 수, bars: 마디 수
  var SONGS={
    field:{bpm:92,cut:3,bar:12,bars:32},field2:{bpm:80,cut:3,bar:12,bars:24},field3:{bpm:100,cut:3,bar:9,bars:40},field4:{bpm:128,cut:3,bar:12,bars:32},
    boss:{bpm:132,cut:3,bar:12,bars:40},boss2:{bpm:200,cut:2,bar:10,bars:44},boss3:{bpm:108,cut:3,bar:12,bars:36},final:{bpm:120,cut:3,bar:12,bars:40}
  };
  Object.keys(SONGS).forEach(function(k){var d=SONGS[k];d.step=60/d.bpm/d.cut;d.steps=d.bar*d.bars;d.length=d.step*d.steps;});
  /* 가락(마디 하나). d 여린 덕, D 센 덕, k 여린 쿵, K 센 쿵, r 겹채(두 번 구르기). 줄 차례: 색 25·50·75·100, 만개 */
  var BEATS={
    12:['...d.....d..','k..d..k..d.d','K.dd.dk.dd.d','K.dDd.k.dDdr','KddDddKddDdr'],
    10:['...d....d.','k..d.k..d.','K.dd.k.dd.','K.dDdk.dDr','KddDdKddDr'],
    9:['...d..d..','k..d..k.d','K.dk.dd.d','K.dkddD.r','KddKddDdr']
  };
  var HIT={d:['deok',.5,1.06],D:['deok',.86,1],k:['kung',.4,1.22],K:['kung',.62,1.16]};
  /* 가야금(음계의 몇째 음). 네 마디를 한 바퀴로 돈다. 75부터 박마다 한 음, 만개하면 잔박마다 흐른다. */
  var LINE=[[0,2,4,2],[1,3,5,3],[2,4,6,4],[5,4,2,1]],FLOW=[[0,2,4,5,4,2],[1,3,5,6,5,3],[2,4,6,7,6,4],[7,6,5,4,3,2]];
  var LEVEL={drum:.115,string:.068,boss:.15,field:.78},AHEAD=.13,LATE=.03;
  var last=-1,song='',shotSeen=-1,shotAt=-1,drift=0,rate=1,struck=0,answered=0;
  function levelOf(s){var h=s&&s.hue;if(!h)return 0;return s.tick<h.until?5:h.lv;}
  function silent(player){last=-1;song='';drift=0;if(player&&rate!==1){rate=1;player.pace(1);}}
  // 한 잔박에 칠 것들. 검사와 화면이 같은 표를 읽는다.
  function strokes(key,step,level){
    var d=SONGS[key],out=[];if(!d||!level)return out;
    var at=step%d.bar,bar=Math.floor(step/d.bar)%4,c=BEATS[d.bar][level-1].charAt(at),beat=at%d.cut===0;
    if(c==='r'){out.push(['deok',.42,1.06,0],['deok',.62,1.1,d.step*.5]);}
    else if(HIT[c])out.push([HIT[c][0],HIT[c][1],HIT[c][2],0]);
    if(level===5)out.push(['string',at%d.cut===0?.9:.6,FLOW[bar][at%6]+(at>=d.bar/2?1:0),0]);
    else if(level>=3&&beat)out.push(['string',level===4?.86:.68,LINE[bar][at/d.cut%4],0]);
    return out;
  }
  /* 화면이 한 칸마다 부른다. player: HapilMusic, fx: HapilAudio, run: 지금 판, live: 싸우는 중인가 */
  function tick(player,fx,run,live){
    var now=player&&player.clock?player.clock():null,d=now&&SONGS[now.key];
    if(!live||!d||!now.playing||!fx||!fx.stroke||!run){silent(player);return;}
    if(song!==now.key){song=now.key;last=-1;drift=0;if(fx.tune)fx.tune(song);}
    align(player,run,now,d);
    var gain=now.level*(song==='final'?.8:run.song&&run.song.on?1:LEVEL.field),level=levelOf(run),from=now.time/d.step,to=(now.time+AHEAD)/d.step,n=Math.ceil(from-LATE/d.step);
    if(last>=0){var ahead=((last-n)%d.steps+d.steps)%d.steps;if(ahead<d.steps/2)n+=ahead+1;} // 이미 친 잔박은 다시 치지 않는다(곡의 끝과 처음은 이어진 것으로 센다)
    for(;n<=to;n++){
      last=n%d.steps;var list=strokes(now.key,last,level),wait=Math.max(0,n*d.step-now.time);
      for(var i=0;i<list.length;i++){struck++;fx.stroke(list[i][0],gain*list[i][1]*(list[i][0]==='string'?LEVEL.string:LEVEL.drum),wait+list[i][3],list[i][2]);}
    }
    answer(fx,run,now,d);
  }
  // 보스 한 묶음 = 장구 한 대. 잔박마다 쏘아 대도 기관총 소리가 되지 않게 두 잔박에 한 번만, 많이 쏠수록 세게.
  function answer(fx,run,now,d){
    var g=run.song;if(!g||!g.on||g.shot<0||g.shot===shotSeen)return;shotSeen=g.shot;
    if(g.shot<=shotAt+g.step*1.5&&g.shot>=shotAt)return;shotAt=g.shot;answered++;
    var big=g.shots>=14,power=Math.min(1,.5+g.shots*.03);
    fx.stroke(big?'kung':'deok',now.level*LEVEL.boss*power,0,big?1.12:1.18);if(big)fx.stroke('deok',now.level*LEVEL.boss*power*.7,0,1);
  }
  /* 곡을 판의 박에 맞춘다. 멈춤 연출·끊긴 프레임으로 어긋난 만큼 곡을 2.5% 안에서 살짝 당기거나 늦춘다(가장 가까운 잔박으로만, 건너뛰지 않는다). */
  function align(player,run,now,d){
    var g=run.song;if(!g||!g.on||g.key!==now.key){if(rate!==1){rate=1;player.pace(1);}return;}
    var off=((now.time-(run.tick-g.origin)/60)/d.step)%1;if(off>.5)off-=1;if(off<-.5)off+=1;off*=d.step;
    drift=Math.abs(off-drift)>d.step*.6?off:drift+(off-drift)*.12;
    var want=Math.abs(drift)<.008?1:Math.abs(drift)<.02&&rate===1?1:1-Math.max(-.025,Math.min(.025,drift*.5));
    want=Math.round(want*200)/200;if(want!==rate){rate=want;player.pace(rate);}
  }
  root.HapilBand={SONGS:SONGS,BEATS:BEATS,strokes:strokes,tick:tick,levelOf:levelOf,stats:function(){return {song:song,struck:struck,answered:answered,drift:drift,rate:rate};}};
  if(typeof module==='object'&&module.exports)module.exports=root.HapilBand;
})(typeof window!=='undefined'?window:globalThis);
