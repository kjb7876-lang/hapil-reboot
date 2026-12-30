/* 그림 규칙(12-25): 규칙 화면의 첫 두 쪽. 글 열네 문단만 있던 화면 앞에, 꼭 알아야 할 열두 가지를 그림 한 칸과 한 줄로 먼저 보여 준다.
   그림은 tools/build-rule-cards-v43.py 가 게임의 먹 그림으로 굽는다(4×3 칸, 순서 = CARDS). 자세한 글(rulesBody)은 뒤쪽에 그대로 있다. */
(function(global){
  'use strict';
  var CARDS=['끌어서 이동, 공격은 자동','맞는 곳은 가슴의 붉은 점 하나뿐','붉은 물은 곧 맞을 자리, 먹이 차면 맞습니다','옅은 그림자는 맞지 않고, 더 붉은 자리가 먼저 맞습니다','탄을 스칠수록 색이 돌아오고, 다 차면 필살이 만개로 바뀝니다','위쪽 수집선에 오르면 하트를 모두 거둡니다',
    '보스 단계를 피격과 필살 없이 넘기면 봉인, 셋이면 목숨 하나','초능력을 누르는 동안 느리고 정밀하게','필살은 탄을 지웁니다. 헬에서는 직접 누릅니다','금이 간 큰 탄은 쏘아서 깨뜨립니다','솟는 먹 그림은 장애물, 비키거나 쏘아 부숩니다','한 부를 마치면 목숨이 가득 찹니다'],KEYS='방향키로 이동, 공격은 자동',ART='media/arcade-v43-ink/rule-cards.webp',PER=6;
  var HUE='<p><b>채색·만개</b> — 탄을 스치면 먹빛 세상에 색이 돌아옵니다. 색이 짙을수록 공격과 점수가 커지고, 맞으면 절반이 빠집니다. 색이 다 차면 필살 단추가 만개로 바뀝니다. 만개하는 동안 가까운 탄은 꽃잎이 되어 적에게 날아가고, 필살기는 줄지 않습니다.</p>';
  function text(s){var I=global.HapilI18n;return I&&I.text?I.text(s):s;}
  /* body(rulesBody 글)가 새로 채워질 때마다 맨 앞에 그림 두 쪽을 끼운다. 쪽 나누기는 arcade-fit-v43.js 의 단(칼럼) 넘김을 그대로 쓴다. */
  function insert(body){
    var doc=global.document;if(!doc||!body||body.querySelector('.rule-page'))return;
    var keys=global.matchMedia&&global.matchMedia('(pointer:fine)').matches,first=body.firstChild;
    for(var p=0;p<CARDS.length;p+=PER){
      var page=doc.createElement('div');page.className='rule-page';
      CARDS.slice(p,p+PER).forEach(function(line,i){
        var n=p+i,fig=doc.createElement('figure'),cap=doc.createElement('figcaption');
        fig.innerHTML='<svg viewBox="0 0 360 232" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><svg width="360" height="232" viewBox="'+n%4*360+' '+Math.floor(n/4)*232+' 360 232"><image href="'+ART+'" width="1440" height="696"/></svg></svg>';
        // 폰은 두 칸씩 세 줄, 눕힌 폰은 세 칸씩 두 줄. 그림 줄과 글 줄이 번갈아 놓인다(arcade-ui-hand-v43.css)
        [2,3].forEach(function(c){var row=Math.floor(i/c)*2+1,col=i%c+1;fig.style.setProperty('--art'+c,row+'/'+col);fig.style.setProperty('--cap'+c,(row+1)+'/'+col);});
        cap.textContent=text(n===0&&keys?KEYS:line);fig.appendChild(cap);page.appendChild(fig);
      });
      body.insertBefore(page,first);
    }
    // 채색·만개(12-30): 이 게임의 핵심 규칙이라 글 쪽의 맨 앞에 둔다
    var hue=doc.createElement('div');hue.className='rule-hue';hue.innerHTML=text(HUE);body.insertBefore(hue,first);
  }
  global.HapilRuleCards={insert:insert,CARDS:CARDS,KEYS:KEYS};
})(typeof window!=='undefined'?window:globalThis);
