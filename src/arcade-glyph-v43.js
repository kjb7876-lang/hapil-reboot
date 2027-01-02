/* 붓길 편대 — 잡몹이 날면서 큰 붓글씨를 쓴다(2026-12-31, 사용자 "aaa급넘는 탄막명작게임으로 개선").
 * 잡몹 구간은 위에서 흘러내리는 줄뿐이라 184구간이 비슷하게 보였고, 몹이 위쪽에 뭉쳐 가운데가 비었다.
 *   - 구간마다 글자 하나(몹이 많으면 둘). 편대 하나가 획 하나를 맡아 붓이 지나가는 순서 그대로 날아간다. 지나간 자리에는 옅은 먹이 남는다.
 *   - 편대를 모두 쓰러뜨리면 남은 길까지 단숨에 물감이 흐르고 그 획은 영웅의 것이 된다(일필). 놓친 획은 마른 먹으로 남는다.
 *   - 한 글자의 획이 모두 영웅의 것이면 글자가 피어난다(점수·하트·색).
 *   - 어떤 몹이 몇 마리 나오고 무엇을 쏘는지, 정예가 언제 나오는지는 구간 대본 그대로다(대본을 미리 한 번 읽어 배역만 얻는다). 탄은 하나도 지우지 않는다.
 * 엔진 층: DOM·난수를 쓰지 않는다. createRun({glyph:true}) 일 때만 켜진다. 상태는 s.glyph 하나(값만 담아 그대로 복제할 수 있다).
 * 글자는 가로·세로가 십자로 엇갈리는 것을 고르지 않는다(십자가 금지, 11-16). */
(function(root){
  'use strict';
  var W=360,STEP=3;
  /* 획의 가운데 길. 0~100 칸에 직접 찍은 점이다(글꼴 자료를 쓰지 않는다). 획 순서와 방향은 붓글씨 그대로. */
  var CHARS={
    '心':[[20,42,10,72],[36,34,38,70,54,86,76,80,78,64],[50,18,60,40],[78,30,92,52]],
    '人':[[52,8,46,42,30,70,8,92],[50,42,64,68,94,92]],
    '八':[[36,18,32,52,8,90],[60,12,70,52,94,90]],
    '川':[[20,14,22,52,8,90],[50,18,50,78],[82,10,82,92]],
    '水':[[50,6,50,90,38,80],[12,34,38,34,8,80],[86,18,60,42],[58,42,70,66,96,88]],
    '火':[[20,28,28,52],[84,24,68,48],[50,6,48,46,10,92],[52,50,66,72,94,92]],
    '山':[[50,8,50,82],[14,36,14,86,86,86],[86,34,86,90]],
    '月':[[30,8,30,60,12,94],[30,8,78,8,78,90,64,82],[32,36,76,36],[32,62,76,62]],
    '刀':[[14,18,82,18,76,86,58,78],[46,18,42,54,10,92]],
    '夕':[[42,4,32,28,10,52],[38,24,80,24,60,62,14,96],[34,46,54,64]],
    '小':[[50,6,50,90,36,80],[26,36,8,68],[74,34,92,66]],
    '之':[[46,4,56,20],[18,32,76,32,16,74],[12,72,34,84,94,92]],
    '光':[[50,4,50,38],[20,12,32,32],[80,10,66,32],[10,42,90,42],[38,44,34,70,8,94],[60,44,60,84,92,86,94,70]],
    '血':[[54,2,38,20],[18,26,18,88],[18,26,82,26,82,88],[40,28,40,86],[62,28,62,86],[4,92,96,92]],
    '口':[[16,18,16,86],[16,18,84,18,84,86],[18,82,82,82]],
    '冬':[[40,4,28,30,8,50],[36,22,74,22,46,58,6,76],[34,28,60,52,96,68],[42,68,62,78],[34,84,62,98]],
    '永':[[46,2,58,14],[30,28,52,28,52,92,38,82],[8,46,38,46,8,86],[86,26,60,48],[56,44,70,68,96,90]],
    '弓':[[20,10,76,10,76,34],[76,34,24,34,18,58],[18,58,82,58,72,94,52,86]],
    '乙':[[14,16,78,16,24,66,22,84,86,86,92,66]],
    '己':[[16,14,78,14,78,44],[22,46,76,46],[22,46,22,86,86,88,92,70]],
    '久':[[40,4,30,28,8,52],[36,24,72,24,44,64,6,96],[48,52,66,76,96,94]],
    '化':[[30,4,6,50],[22,34,22,94],[86,16,52,50],[54,4,54,82,92,84,94,66]],
    '北':[[36,10,36,90],[8,36,34,36],[6,80,34,66],[88,20,62,46],[60,6,60,84,92,86,94,66]],
    '今':[[50,4,34,34,4,60],[52,8,70,36,98,58],[40,44,60,52],[22,66,76,66,44,98]],
    '公':[[34,8,8,50],[62,6,94,48],[48,44,18,88,78,82],[66,64,86,94]],
    '亡':[[48,2,54,20],[8,28,92,28],[26,28,26,88,86,88]],
    '白':[[54,0,42,16],[20,20,20,92],[20,20,80,20,80,92],[22,54,78,54],[22,88,78,88]],
    '日':[[20,8,20,92],[20,8,80,8,80,92],[22,48,78,48],[22,88,78,88]],
    '門':[[10,8,10,94],[10,8,42,8,42,42],[12,40,42,40],[58,8,58,42],[58,8,92,8,92,92,78,84],[60,40,90,40]],
    '爪':[[76,4,48,12,14,16],[22,18,20,60,4,94],[48,16,48,88],[70,12,76,60,98,92]],
    '不':[[10,14,90,14],[52,16,36,46,6,68],[50,40,50,96],[60,42,88,66]],
    '死':[[6,10,94,10],[36,12,26,42,4,66],[30,34,54,34,36,72,8,96],[86,32,58,54],[58,34,58,86,92,88,94,70]],
    '入':[[34,8,56,20,72,60,96,92],[52,24,36,58,6,92]],
    '行':[[32,4,8,28],[34,28,6,56],[22,48,22,96],[50,16,92,16],[42,40,98,40],[76,40,76,92,62,84]],
    '仁':[[30,4,6,46],[20,36,20,94],[46,30,88,30],[38,82,96,82]],
    '江':[[12,10,26,22],[6,40,20,50],[8,92,32,60],[42,18,94,18],[68,18,68,84],[34,86,98,86]]
  };
  /* 스테이지마다 쓰는 글자(구간 순서). 그 장면의 이름과 이어지는 것을 골랐다. */
  var STAGE=[
    '入山心','口爪川山','水江川月','亡北刀','夕死亡月','火川光','入亡八火','血化人','口血心','光公化亡','日月門','夕口久','白心己',
    '口火弓','小心血','口公己','冬小白','火光人','公人光入','化心己乙','弓人行','死光仁','不己公北','門口公','心光入','門入今久',
    '弓刀山門','光刀亡化','水心夕久','入今光之','門山入北','今久亡小','不門口弓','刀火己公','川化光心','夕亡久死','亡火不死','今久門之','水月江己',
    '入血公門','人心不化','心光今人','小夕心','日化亡','水白江','川己之久','夕心爪','公火行','日今光','夕入門之','心今行光','永夕心光'];
  var BOX={x:180,y:62,sx:2.62,sy:2.42},V_IN=2.9,V_WRITE=1.34,V_OUT=2.3,GAP=3.55,ZIG=2.1,SIDE=2.3,LEAST=3,MOST=8,TWO=34,HASTE=2.2;
  var TOUGH={memory:1.9,seoha:1.45},FEW=4,NEXT=46; // 획을 쓰는 동안 버티는 정도(영웅의 화력이 다르다), 화면에 이만큼 이하로 남으면 다음 획이 곧 온다, 그래도 편대 사이는 이만큼(틱) 띄운다
  var tables={};
  function on(s){return !!(s&&s.glyph);}
  function charOf(stage,wave,extra){var row=STAGE[stage]||'永',list=Array.from(row);return list[(wave+(extra?1:0))%list.length];}
  function strokes(ch){return CHARS[ch].length;}
  /* 점들을 부드럽게 잇는다(구심 캣멀롬: 꺾이는 곳에서 고리가 지지 않는다) */
  function curve(P){
    var out=[],i,j,n=P.length,q=function(k){return k<0?[2*P[0][0]-P[1][0],2*P[0][1]-P[1][1]]:k>=n?[2*P[n-1][0]-P[n-2][0],2*P[n-1][1]-P[n-2][1]]:P[k];};
    for(i=0;i<n-1;i++){
      var a=q(i-1),b=q(i),c=q(i+1),d=q(i+2),t0=0,t1=t0+Math.sqrt(Math.hypot(b[0]-a[0],b[1]-a[1]))||1,t2=t1+(Math.sqrt(Math.hypot(c[0]-b[0],c[1]-b[1]))||1),t3=t2+(Math.sqrt(Math.hypot(d[0]-c[0],d[1]-c[1]))||1),m=14;
      for(j=0;j<m;j++){var t=t1+(t2-t1)*j/m,r=[];for(var k=0;k<2;k++){
        var A1=(t1-t)/(t1-t0)*a[k]+(t-t0)/(t1-t0)*b[k],A2=(t2-t)/(t2-t1)*b[k]+(t-t1)/(t2-t1)*c[k],A3=(t3-t)/(t3-t2)*c[k]+(t-t2)/(t3-t2)*d[k];
        var B1=(t2-t)/(t2-t0)*A1+(t-t0)/(t2-t0)*A2,B2=(t3-t)/(t3-t1)*A2+(t-t1)/(t3-t1)*A3;r.push((t2-t)/(t2-t1)*B1+(t-t1)/(t2-t1)*B2);}
        out.push(r);}
    }
    out.push(P[n-1].slice());return out;
  }
  function even(L){ // 같은 간격(STEP)으로 다시 찍는다
    var out=[L[0]],left=STEP,i,a=L[0];
    for(i=1;i<L.length;i++){var b=L[i],d=Math.hypot(b[0]-a[0],b[1]-a[1]);while(d>=left){a=[a[0]+(b[0]-a[0])*left/d,a[1]+(b[1]-a[1])*left/d];out.push(a);d=Math.hypot(b[0]-a[0],b[1]-a[1]);left=STEP;}left-=d;a=b;}
    out.push(L[L.length-1]);return out;
  }
  function place(x,y,mir){return [BOX.x+(x-50)*BOX.sx,BOX.y+y*BOX.sy];}
  /* 획 하나의 비행 길: 화면 밖 → 획 → 화면 밖. from·to 는 획이 차지하는 구간(거리) */
  function table(ch,k){
    var key=ch+k,hit=tables[key];if(hit)return hit;
    var raw=CHARS[ch][k],P=[],i;for(i=0;i<raw.length;i+=2)P.push(place(raw[i],raw[i+1]));
    var n=P.length,s0=P[0],s1=P[1],e0=P[n-2],e1=P[n-1],ux=s0[0]-s1[0],uy=s0[1]-s1[1],l=Math.hypot(ux,uy)||1,IN,OUT;ux/=l;uy/=l;
    // 들어오는 쪽: 획이 시작하는 방향 그대로 뒤로 물러난 화면 밖. 아래에서 솟지는 않는다
    if(uy>-.25)uy=-.25;var ty=(s0[1]+34)/-uy,tx=ux>0?(W+34-s0[0])/ux:ux<0?(s0[0]+34)/-ux:1e9,t=Math.min(ty,tx,330);IN=[s0[0]+ux*t,s0[1]+uy*t];
    // 나가는 쪽: 가던 방향을 따르되 영웅 쪽(아래)으로 내리꽂지 않고 가까운 옆으로 휘어 나간다
    var vx=e1[0]-e0[0],vy=e1[1]-e0[1],v=Math.hypot(vx,vy)||1,side=Math.abs(vx/v)>.3?(vx>0?1:-1):e1[0]<W/2?-1:1;
    var mid=[e1[0]+vx/v*46+side*16,Math.min(376,Math.max(30,e1[1]+vy/v*46))];OUT=[side>0?W+60:-60,Math.min(400,Math.max(20,mid[1]+(vy>0?26:-34)))];
    var body=even(curve(P)),lead=even(curve([IN,[ (IN[0]+s0[0])/2+ (IN[1]-s0[1])*.08,(IN[1]+s0[1])/2 ],s0,[s0[0]+(P[1][0]-s0[0])*.2,s0[1]+(P[1][1]-s0[1])*.2]]).slice(0,29)),tail=even(curve([[e1[0]-vx/v*20,e1[1]-vy/v*20],e1,mid,OUT]).slice(14));
    lead.pop();var all=lead.concat(body,tail.slice(1)),F=new Float32Array(all.length*2);
    for(i=0;i<all.length;i++){F[i*2]=all[i][0];F[i*2+1]=all[i][1];}
    return tables[key]={pts:F,n:all.length,from:lead.length*STEP,to:(lead.length+body.length-1)*STEP,len:(all.length-1)*STEP};
  }
  function at(T,d,out){ // 길 위의 자리와 방향. 앞뒤로 벗어나면 끝 방향 그대로 뻗는다
    var F=T.pts,n=T.n,i,f,a,b;
    if(d<=0||d>=T.len){a=d<=0?0:n-2;b=a+1;var dx=F[b*2]-F[a*2],dy=F[b*2+1]-F[a*2+1],q=Math.hypot(dx,dy)||1,o=d<=0?d:d-T.len,z=d<=0?0:n-1;out.ux=dx/q;out.uy=dy/q;out.x=F[z*2]+out.ux*o;out.y=F[z*2+1]+out.uy*o;return out;}
    f=d/STEP;i=Math.min(n-2,Math.floor(f));f-=i;a=i*2;out.x=F[a]+(F[a+2]-F[a])*f;out.y=F[a+1]+(F[a+3]-F[a+1])*f;
    var p=Math.max(0,i-2)*2,r=Math.min(n-1,i+3)*2,vx=F[r]-F[p],vy=F[r+1]-F[p+1],v=Math.hypot(vx,vy)||1;out.ux=vx/v;out.uy=vy/v;return out;
  }
  /* 편대 없이 획만 쓸 때(필살 7단계 憶). 100×100 칸의 점들을 (x,y) 에서 시작하는 size 크기로 놓는다 */
  function path(raw,x,y,size){
    var P=[],i,F,L;for(i=0;i<raw.length;i+=2)P.push([x+raw[i]*size/100,y+raw[i+1]*size/100]);L=even(curve(P));F=new Float32Array(L.length*2);
    for(i=0;i<L.length;i++){F[i*2]=L[i][0];F[i*2+1]=L[i][1];}return {pts:F,n:L.length,from:0,to:(L.length-1)*STEP,len:(L.length-1)*STEP};
  }
  function pace(T,d){ // 들어올 때는 빠르게, 쓰는 동안은 붓이 가듯 천천히, 나갈 때 다시 빠르게
    var k;if(d<T.from){k=Math.max(0,Math.min(1,(T.from-d)/70));return V_WRITE+(V_IN-V_WRITE)*k;}
    if(d>T.to){k=Math.min(1,(d-T.to)/60);return V_WRITE+(V_OUT-V_WRITE)*k;}return V_WRITE;
  }
  function waveOf(segments,seg){var n=0;for(var i=seg-1;i>=0&&segments[i].stage===segments[seg].stage;i--)if(segments[i].kind==='wave')n++;return n;}
  /* 구간 하나의 짜임: 대본에서 얻은 배역(cast)을 획에 나눈다 */
  function plan(stage,wave,cast,duration){
    var foes=cast.filter(function(c){return !c.elite;}),elites=cast.filter(function(c){return c.elite;}),chars=[charOf(stage,wave)],list=[],i,c,k;
    if(foes.length>TWO){var two=charOf(stage,wave,true);if(two!==chars[0])chars.push(two);}
    if(foes.length<LEAST)return null;
    for(c=0;c<chars.length;c++)for(k=0;k<strokes(chars[c]);k++)list.push({c:c,k:k,len:table(chars[c],k).to-table(chars[c],k).from});
    // 몹이 획보다 적으면 가장 짧은 획부터 앞 획에 붙여 한 편대가 잇달아 쓰지 않고, 그냥 빼지도 않는다: 처음부터 먹으로 놓여 있는 획(given)이 된다
    var given=[],room=Math.floor(foes.length/LEAST);while(list.length>room){var s=0;for(i=1;i<list.length;i++)if(list[i].len<list[s].len)s=i;given.push(list.splice(s,1)[0]);}
    var total=0,left=foes.length;for(i=0;i<list.length;i++){total+=list[i].len;list[i].n=LEAST;left-=LEAST;}
    while(left>0){var best=-1,need=-1e9;for(i=0;i<list.length;i++){var want=foes.length*list[i].len/total-list[i].n;if(list[i].n<MOST&&want>need){need=want;best=i;}}if(best<0)break;list[best].n++;left--;}
    // 다 나누고도 남는 몹은 긴 획부터 두 줄로 난다
    for(i=0;left>0;i=(i+1)%list.length){list[i].n++;left--;}
    var pool=foes.slice(),span=duration*.84/list.length;
    for(i=0;i<list.length;i++){var q=list[i],kind=pool[0].kind,take=[];for(k=0;k<pool.length&&take.length<q.n;)if(pool[k].kind===kind)take.push(pool.splice(k,1)[0]);else k++;while(take.length<q.n&&pool.length)take.push(pool.shift());q.cast=take;q.at=Math.round(span*list.length*Math.pow(i/list.length,.88));if(i===1&&stage>=40)q.at=Math.min(q.at,44);} // 뒤로 갈수록 촘촘하게 오고(중간보스 직전이 가장 빽빽하다), 끝 부의 구간은 두 획이 잇달아 시작해 첫 순간부터 조인다
    return {chars:chars,list:list,given:given,elites:elites};
  }
  function begin(s,seg,stage,wave,cast,duration){
    var p=plan(stage,wave,cast,duration),g=s.glyph,i;g.seg=seg;g.squads=[];g.elites=[];g.chars=[];g.next=0;g.won=0;g.age=0;
    if(!p)return false;
    for(i=0;i<p.chars.length;i++)g.chars.push({ch:p.chars[i],all:0,won:0,lost:0,done:0,tick:-1});
    p.list.forEach(function(q){g.chars[q.c].all++;g.squads.push({c:q.c,k:q.k,ch:p.chars[q.c],at:q.at,n:q.n,cast:q.cast,live:0,lead:0,state:0,tick:-1,x:0,y:0});});
    p.given.forEach(function(q){g.squads.push({c:q.c,k:q.k,ch:p.chars[q.c],at:0,n:0,cast:[],live:0,lead:0,state:3,tick:s.tick,x:0,y:0});});
    g.elites=p.elites;return true;
  }
  var HOLD=54;
  function pending(s){var g=s.glyph;for(var i=0;i<g.squads.length;i++)if(g.squads[i].state===0)return true;return false;}
  function active(s,seg){return on(s)&&s.glyph.seg===seg&&s.glyph.squads.length>0;}
  /* 구간 시계 w 에 맞춰 편대를 띄운다. make(cast) 는 몹 하나를 만들어 돌려준다(못 만들면 null) */
  function step(s,w,duration,cap,make){
    var g=s.glyph,i,j,q;g.age++;
    for(i=0;i<g.elites.length;i++){q=g.elites[i];if(q&&w>=Math.min(q.t,duration-1)){g.elites[i]=null;make(q,null);}}
    var few=0;for(i=0;i<s.mobs.length;i++)if(s.mobs[i].y>-60||s.mobs[i].sq===undefined)few++;
    for(i=0;i<g.chars.length;i++)if(g.chars[i].done===2&&s.tick-g.chars[i].tick<HOLD)return; // 글자가 다 차 피어나는 동안 다음 편대는 기다린다
    for(i=0;i<g.squads.length;i++){q=g.squads[i];if(q.state!==0||w<q.at&&w<duration-1&&!(few<=FEW&&s.tick-g.sent>=NEXT))continue;
      if(s.mobs.length+q.cast.length>cap)break;
      var T=table(q.ch,q.k),files=q.cast.length>MOST?2:1;q.state=1;q.tick=g.sent=s.tick;q.from=T.from;
      for(j=0;j<q.cast.length;j++){var m=make(q.cast[j],q);if(!m)continue;m.sq=i;m.hp=Math.round(m.hp*(s.hero==='memory'?TOUGH.memory:TOUGH.seoha));m.d=-j*m.r*(files>1?ZIG:GAP);m.off=files>1?(j%2?SIDE:-SIDE)*m.r:0; // 몸이 서로 겹치지 않게(그림 높이는 반지름의 네 배쯤): 한 줄이면 몸 하나씩 띄우고, 많으면 갈지자로 엇갈린다
        q.live++;move(s,m,0);}
      q.cast=[];break; // 한 틱에 한 편대
    }
  }
  var P={x:0,y:0,ux:0,uy:0};
  function move(s,m,speed){
    var q=s.glyph.squads[m.sq];if(!q)return;var T=table(q.ch,q.k),v=pace(T,m.d<T.from?Math.min(T.from,Math.max(m.d,q.lead)):m.d)*(speed===undefined?1:speed); // 들어오는 동안은 앞장선 몹의 빠르기를 따른다: 저마다 달리면 획 첫머리에서 뒷몹이 앞몹에 겹쳐 쌓였다(12-31, 간격이 절반으로 줄던 것)
    m.d+=v;at(T,m.d,P);m.x=m.baseX=P.x-P.uy*m.off;m.y=P.y+P.ux*m.off;m.vx=P.ux*Math.max(.5,v);m.vy=P.uy*Math.max(.5,v);
    if(m.d>q.lead)q.lead=m.d;
  }
  /* 획을 다 쓰고도 살아남은 몹은 한 번 더 돌아와 같은 획을 덧쓴다: 놓친 획을 되찾을 기회이고, 살아서 그냥 나가지 않는다 */
  function again(s,m){if(m.lap)return false;m.lap=1;m.d=-20;m.shots=m.shots|0;move(s,m,0);return true;}
  /* 몹 하나가 사라졌다. dead: 쓰러뜨렸는가. 편대의 마지막이면 그 획의 임자가 정해진다 */
  function drop(s,m,dead,tools){
    if(!on(s)||m.sq===undefined)return;var g=s.glyph,q=g.squads[m.sq];if(!q||q.state!==1)return;q.live--;if(!dead)q.miss=1;
    if(q.live>0)return;
    var c=g.chars[q.c];q.tick=s.tick;q.x=m.x;q.y=m.y;
    if(q.miss){q.state=3;c.lost++;}
    else{q.state=2;c.won++;g.won++;g.run=(g.run||0)+1;q.pay=g.last=800+200*Math.min(9,g.run);s.score+=q.pay;tools.gain(s,2);tools.note(s,'stroke');}
    if(q.miss)g.run=0;
    if(c.won+c.lost===c.all){c.tick=s.tick;c.done=c.lost?1:2;
      if(!c.lost){g.full=(g.full||0)+1;s.score+=5000;tools.gain(s,5);for(var i=0;i<3;i++)tools.item(s,BOX.x+(i-1)*46,BOX.y+120,i===1?1:0);tools.note(s,'glyph');}}
  }
  function create(){return {seg:-1,squads:[],elites:[],chars:[],next:0,won:0,run:0,full:0,age:0,sent:-999};}
  var api={CHARS:CHARS,STAGE:STAGE,BOX:BOX,STEP:STEP,GAP:GAP,MOST:MOST,create:create,on:on,active:active,begin:begin,step:step,move:move,again:again,drop:drop,pending:pending,plan:plan,table:table,path:path,at:at,waveOf:waveOf,charOf:charOf,HASTE:HASTE};
  if(typeof module==='object'&&module.exports)module.exports=api;else root.HapilGlyph=api;
})(typeof window!=='undefined'?window:typeof globalThis!=='undefined'?globalThis:this);
