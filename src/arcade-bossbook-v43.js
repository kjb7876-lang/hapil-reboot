/* 보스 도록(12-25): '보스 체험' 화면.
   예전에는 고르는 칸 하나와 단추뿐이라, 처음 켠 사람에게는 빈 쪽이었다. 부(챕터)마다 그 부의 보스 초상을 걸어 두고, 쓰러뜨린 보스를 눌러 다시 싸운다.
   아직 못 쓰러뜨린 보스는 먹 그림자와 스테이지 번호만 보인다(이름은 가린다: 사용자 11-20 스포 방지).
   초상 52장과 얼굴 칸의 자리(FACE)는 tools/build-boss-book-v43.py 가 전투 그림 첫 칸에서 굽는다. */
(function(global){
  'use strict';
  var ART='media/arcade-v43-ink/bosses/',LAND='media/arcade-v43-ink/chapters/ch-',NUMERALS=['壹','貳','參','肆','伍','陸','柒','捌'];
  var FACE=/*FACE*/[[147.1,68.5,6.7],[186.7,75.8,4.8],[152.6,45.8,1.4],[161.5,80.3,1.4],[181.9,51.3,1.9],[167.5,53.4,2.4],[188.7,50.8,0.9],[149.7,51.7,4.3],[126.3,16.9,0.9],[209.4,50.5,6.7],[142.9,48.4,1.4],[183.6,66.2,0.9],[93.3,108.4,0.4],[135.2,42.9,1.4],[132.3,72.7,1.4],[136.1,11.1,1.9],[101.8,-418.7,1.4],[128.0,79.8,9.2],[107.3,-120.8,0.9],[96.4,50.0,50],[212.0,71.6,4.3],[165.4,75.3,5.0],[174.2,64.5,3.3],[175.9,35.1,1.4],[100.0,50,50.0],[143.3,47.8,1.4],[161.5,55.8,1.4],[167.9,46.5,0.9],[167.0,50.8,1.4],[140.3,53.5,5.8],[157.7,59.0,6.3],[145.0,47.9,1.4],[130.2,24.7,3.8],[100.0,50,50.0],[173.0,59.1,2.9],[135.7,-8.6,1.4],[136.1,47.3,5.8],[114.0,-23.1,5.3],[139.9,67.4,11.6],[219.6,51.8,3.8],[149.5,50.0,19.2],[172.9,31.0,3.7],[100.0,50,50.0],[127.6,51.7,1.4],[118.4,50.0,7.7],[149.6,68.1,3.2],[124.6,52.2,0.4],[144.1,41.0,0.9],[108.5,-14.0,8.2],[110.7,32.5,1.4],[180.2,51.1,1.9],[136.5,54.3,1.9]]/*END*/; // 스테이지 차례: 얼굴 칸 배경의 [크기 %, 가로 자리 %, 세로 자리 %]
  var book=null,part=1,chosen=-1;
  function $(id){return global.document.getElementById(id);}
  function make(tag,cls,text){var e=global.document.createElement(tag);if(cls)e.className=cls;if(text!==undefined)e.textContent=text;return e;}
  function file(i){return ART+(i<9?'0':'')+(i+1)+'.webp';}
  function stagesOf(n){return book.stages.filter(function(g){return g.part===n;});}
  function won(i){return book.cleared.indexOf(i)>=0;}
  /* o = {stages, cleared:[쓰러뜨린 스테이지], stars:{}, text(글,값), name(스테이지) → 보스 이름, start(스테이지)} */
  function open(o){
    var keep=book&&chosen>=0;book=o;
    if(!keep||!won(chosen)){chosen=o.cleared.length?o.cleared.slice().sort(function(a,b){return a-b;}).pop():0;part=o.stages[chosen].part;}
    draw();
  }
  function draw(){parts();grid();plate(false);}
  function parts(){
    var box=$('boss-parts');box.textContent='';
    NUMERALS.forEach(function(han,i){
      var n=i+1,all=stagesOf(n),beaten=all.filter(function(g){return won(g.index);}).length;
      var b=make('button','bb-part'+(beaten?' open':'')+(beaten===all.length?' done':''));b.type='button';b.setAttribute('aria-pressed',String(n===part));b.setAttribute('aria-label',book.text('제{n}부',{n:n})+' · '+beaten+'/'+all.length);
      b.appendChild(make('span','',han));b.appendChild(make('small','',String(n)));
      b.addEventListener('click',function(){
        if(part===n)return;part=n;var list=stagesOf(n),mine=list.filter(function(g){return won(g.index);});
        chosen=(mine[mine.length-1]||list[0]).index;parts();grid();plate(true);box.children[i].focus({preventScroll:true});});
      box.appendChild(b);
    });
  }
  /* 칸 수: 열이면 다섯씩 두 줄, 여섯이면 셋씩 두 줄, 넷이나 셋이면 큰 칸 한 줄 */
  function grid(){
    var box=$('boss-grid'),list=stagesOf(part);box.textContent='';box.style.setProperty('--cols',String(list.length>8?5:list.length>4?Math.ceil(list.length/2):list.length));box.classList.toggle('few',list.length<5);
    list.forEach(function(g){
      var i=g.index,ok=won(i),b=make('button','bb-cell'+(ok?'':' locked')),art=make('i','bb-face'),f=FACE[i];b.type='button';b.dataset.stage=String(i);
      art.style.backgroundImage='url("'+file(i)+'")';if(ok){art.style.backgroundSize=f[0]+'% auto';art.style.backgroundPosition=f[1]+'% '+f[2]+'%';} // 못 만난 보스는 얼굴을 키우지 않고 온몸의 먹 그림자(모양은 CSS)
      b.appendChild(art);b.appendChild(make('span','bb-no',String(i+1)));
      b.setAttribute('aria-pressed',String(i===chosen));b.setAttribute('aria-label','STAGE '+(i+1)+' · '+(ok?book.name(i):book.text('잠김')));
      b.addEventListener('click',function(){if(chosen===i)return;chosen=i;Array.prototype.forEach.call(box.children,function(c){c.setAttribute('aria-pressed',String(c===b));});plate(true);});
      box.appendChild(b);
    });
  }
  /* 한중일 이름은 족자처럼 세로로 쌓는다. 낱말을 지켜 여섯 글자 안팎에서 다음 줄(왼쪽)로 넘긴다. */
  function title(b,name){
    b.textContent='';b.setAttribute('aria-label',name);
    var down=/^[\u1100-\u11ff\u3000-\u30ff\u3400-\u9fff\uac00-\ud7af\s·・]+$/.test(name);b.classList.toggle('down',down);if(!down){b.textContent=name;return;}
    var rows=[];name.split(/\s+/).forEach(function(w){var last=rows[rows.length-1];if(last&&last.length+w.length<6)rows[rows.length-1]=last+'\u3000'+w;else rows.push(w);});
    var lines=[];rows.forEach(function(w){for(;w.length;w=w.slice(7))lines.push(w.slice(0,7));});b.style.setProperty('--n',String(Math.max.apply(null,lines.map(function(w){return w.length;}))));
    lines.forEach(function(w){var line=make('span');line.setAttribute('aria-hidden','true');w.split('').forEach(function(c){line.appendChild(make('i','',c));});b.appendChild(line);});
  }
  function plate(fresh){
    var g=book.stages[chosen],ok=won(chosen),box=$('boss-plate'),fig=$('boss-figure'),go=$('arcade-boss-start'),name=ok?book.name(chosen):book.text('잠김');
    box.dataset.part=String(g.part);box.classList.toggle('locked',!ok);box.style.setProperty('--land','url("'+new URL(LAND+g.part+'.webp',global.document.baseURI).href+'")');
    fig.src=file(chosen);fig.alt=ok?name:'';
    title($('boss-name'),name);
    $('boss-where').textContent=book.text('제{n}부',{n:g.part})+' · STAGE '+(chosen+1);
    $('boss-stage').textContent=ok?book.text(g.name):'';
    $('boss-stars').textContent=ok?book.starText(book.stars[chosen]||1):'';
    go.hidden=!ok;$('mode-note').textContent=book.text(ok?'고른 스테이지의 중간 보스와 보스만 연달아 싸웁니다.':'보스 스테이지를 깨면 여기서 다시 싸울 수 있습니다.');
    if(fresh){fig.classList.remove('in');void fig.offsetWidth;fig.classList.add('in');}
  }
  function start(){if(book&&won(chosen))book.start(chosen);}
  global.HapilBossBook={open:open,start:start,file:file,FACE:FACE};
})(typeof window!=='undefined'?window:globalThis);
