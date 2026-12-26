'use strict';
/* 웹판 안내 쪽(게임 안내·만든 곳)의 글(12-22). 숫자는 탄막 기본 규칙(src/arcade-i18n-v43.js rulesBody)·docs/v43/grove.md 와 같다. 규칙이 바뀌면 같이 고친다.
   ads=true 는 광고를 켠 빌드(ADSENSE_CLIENT)일 때의 문장. */
module.exports=function(lang,o){
  const ko=lang==='ko',t=(k,e)=>ko?k:e;
  const guide={
    title:t('합일 게임 안내: 조작, 영웅, 난이도, 첫 판 요령','HAPIL guide: controls, heroes, difficulty and first-run tips'),
    desc:t('먹으로 그린 세로 탄막 슈팅 합일의 조작법, 두 영웅의 차이, 네 난이도, 봉인과 수집선, 성장나무까지 한 번에 정리했습니다.','Controls, the two heroes, four difficulty levels, seals, the collection line and the growth tree of HAPIL, an ink-wash vertical bullet-hell game.'),
    h1:t('게임 안내','Game guide'),
    lead:t('합일은 화선지에 먹으로 그린 세로 탄막 슈팅입니다. 설치 없이 브라우저에서 바로 열리고, 52개 스테이지가 여덟 부로 이어집니다. 스테이지마다 일반 적, 중간보스, 보스가 차례로 나옵니다. 끝까지 가는 데 이지는 한 시간, 노멀은 한 시간 반, 헬은 두 시간쯤을 봅니다.',
      'HAPIL is a vertical bullet-hell shooter painted in ink on paper. It opens in your browser with nothing to install, and its 52 stages run through eight parts. Each stage goes from regular enemies to a mid-boss to a boss. A full run takes about an hour on Easy, an hour and a half on Normal and two hours on Hell.'),
    body:[
      ['controls',t('조작','Controls'),t(`
<p>공격은 저절로 나갑니다. 손으로 할 일은 움직이기, 초능력, 폭탄 세 가지입니다.</p>
<table><thead><tr><th scope="col">하는 일</th><th scope="col">휴대폰</th><th scope="col">PC</th></tr></thead><tbody>
<tr><th scope="row">움직이기</th><td>화면을 누른 채 끌기</td><td>방향키 또는 WASD</td></tr>
<tr><th scope="row">초능력</th><td>왼쪽 아래 단추를 누르고 있기</td><td>Shift 누르고 있기</td></tr>
<tr><th scope="row">폭탄</th><td>오른쪽 아래 단추</td><td>X</td></tr>
<tr><th scope="row">멈추기</th><td>오른쪽 위 단추</td><td>Esc</td></tr></tbody></table>
<p>휴대폰에서는 영웅을 직접 짚을 필요가 없습니다. 빈 곳을 짚고 밀면 영웅이 같은 방향으로 움직이므로, 손가락이 탄을 가리지 않는 자리를 고르세요. 손을 떼고 다른 곳에서 이어서 밀어도 됩니다. PC의 초능력과 폭탄 키는 일시정지 설정에서 바꿀 수 있습니다.</p>`,`
<p>Your hero fires automatically. You only do three things: move, use Psi, and drop bombs.</p>
<table><thead><tr><th scope="col">Action</th><th scope="col">Phone</th><th scope="col">PC</th></tr></thead><tbody>
<tr><th scope="row">Move</th><td>Hold and drag anywhere</td><td>Arrow keys or WASD</td></tr>
<tr><th scope="row">Psi</th><td>Hold the lower-left button</td><td>Hold Shift</td></tr>
<tr><th scope="row">Bomb</th><td>Lower-right button</td><td>X</td></tr>
<tr><th scope="row">Pause</th><td>Upper-right button</td><td>Esc</td></tr></tbody></table>
<p>On a phone you do not have to touch the hero. Drag any empty area and the hero moves the same way, so pick a spot where your finger does not cover the bullets. You can lift your finger and continue from somewhere else. On PC, the Psi and Bomb keys can be changed in the pause settings.</p>`)],
      ['first',t('첫 판 요령','Tips for your first run'),t(`
<ol class="steps"><li><b>시작 화면에서 ‘이지’를 고릅니다.</b> 첫 판은 이기는 것보다 탄이 어떻게 오는지 보는 시간으로 쓰세요.</li>
<li><b>화면 아래쪽 가운데에 섭니다.</b> 좌우 어느 쪽으로든 비킬 자리가 남고, 공격은 위로 나가므로 적과 줄만 맞추면 됩니다.</li>
<li><b>탄이 빽빽해지면 초능력을 누릅니다.</b> 길이 보이지 않으면 망설이지 말고 폭탄을 씁니다.</li>
<li><b>붉은색은 나를 돕는 표시입니다.</b> 하트는 줍고, 붉은 끊긴 선은 곧 레이저가 올 자리이니 비켜서세요.</li>
<li><b>다음 부로 넘어가면 목숨이 모두 찹니다.</b> 한 부의 마지막 보스 앞에서는 남은 폭탄을 다 써도 괜찮습니다.</li></ol>`,`
<ol class="steps"><li><b>Choose Easy on the title screen.</b> Use the first run to watch how the bullets move, not to win.</li>
<li><b>Stay near the bottom centre.</b> You keep room on both sides, and your shots go straight up, so you only need to line up with the enemy.</li>
<li><b>When it gets crowded, hold Psi.</b> If you cannot see a way out, use a bomb without waiting.</li>
<li><b>Red marks are there to help you.</b> Pick up hearts, and step off a broken red line, because a laser is about to land there.</li>
<li><b>Your lives refill at the start of each part.</b> Feel free to spend your last bombs on the final boss of a part.</li></ol>`)],
      ['hitbox',t('맞는 곳은 아주 작습니다','Your hitbox is tiny'),t(`
<p>그림 전체가 아니라 가슴의 작은 점만 맞습니다. 초능력을 누르면 이 점이 또렷이 보이고 움직임이 세밀해집니다. 탄이 빽빽한 곳에서는 크게 돌아가기보다 초능력을 누르고 조금씩 비키는 편이 안전합니다.</p>
<p>탄 가까이를 스치면 게이지가 차고, 가득 차면 폭탄 하나를 얻습니다. 위험을 조금 받아들일수록 폭탄이 늘어나는 구조입니다.</p>`,`
<p>Only a small dot on the hero's chest can be hit, not the whole picture. Hold Psi to see the dot clearly and move with precision. In a dense volley, small steps with Psi are safer than a wide detour.</p>
<p>Passing close to a bullet fills the graze gauge, and a full gauge gives you a bomb. A little risk pays for your next escape.</p>`)],
      ['heroes',t('두 영웅','Two heroes'),t(`
<div class="heroes"><figure><img src="/media/arcade-v43-ink/portraits/memory-portrait.webp" width="512" height="512" alt="흰 두건을 쓰고 소총을 든 기억사수" loading="lazy"><figcaption>기억사수</figcaption></figure>
<figure><img src="/media/arcade-v43-ink/portraits/seoha-portrait.webp" width="512" height="512" alt="모래시계를 든 윤서하" loading="lazy"><figcaption>윤서하</figcaption></figure></div>
<p><b>기억사수</b>는 화력으로 밀어붙입니다. 곧은 주포와 적을 쫓는 유도탄을 함께 쏘고, 초능력을 누르는 동안 공격이 1.3배, 폭탄 게이지가 1.5배가 됩니다. 대신 보스가 레이저를 더 자주 씁니다. 예고선을 잘 읽는 사람에게 맞습니다.</p>
<p><b>윤서하</b>는 시간을 다룹니다. 평소에는 시간검을 넓게 펼쳐 쏘고, 초능력을 누르면 한곳에 모으면서 주변 탄을 크게 늦춥니다. 대신 적의 탄이 더 많고 빠릅니다. 탄 사이를 천천히 헤쳐 나가는 쪽이 편하다면 윤서하를 고르세요. 아카데미움 시절의 수련생과, 최초명령의 힘이 깨어난 각성, 두 모습 가운데 고를 수 있습니다.</p>`,`
<div class="heroes"><figure><img src="/media/arcade-v43-ink/portraits/memory-portrait.webp" width="512" height="512" alt="The Memory Gunner in a white hood holding a rifle" loading="lazy"><figcaption>Memory Gunner</figcaption></figure>
<figure><img src="/media/arcade-v43-ink/portraits/seoha-portrait.webp" width="512" height="512" alt="Yoon Seoha holding an hourglass" loading="lazy"><figcaption>Yoon Seoha</figcaption></figure></div>
<p><b>The Memory Gunner</b> wins with firepower. He fires a straight main gun and homing shots together, and holding Psi raises damage to 1.3 times and bomb charge to 1.5 times. In return, bosses use lasers more often against him. Choose him if you are good at reading warning lines.</p>
<p><b>Yoon Seoha</b> controls time. Her time blades normally spread wide. Holding Psi gathers them into one stream and slows nearby bullets a great deal. In return, enemies fire more and faster bullets. Choose her if you like to thread slowly through a crowd. She comes in two forms: the trainee, and the awakened Seoha after the power of the First Command returns.</p>`)],
      ['difficulty',t('난이도 고르기','Choosing a difficulty'),t(`
<table><thead><tr><th scope="col">난이도</th><th scope="col">시작 목숨</th><th scope="col">폭탄 보관</th><th scope="col">특징</th></tr></thead><tbody>
<tr><th scope="row">이지</th><td><span class="nb">휴대폰 5,</span> <span class="nb">PC 3</span></td><td>7개까지</td><td>쉬운 패턴과 느린 탄. 맞는 순간 폭탄이 저절로 터지기도 합니다.</td></tr>
<tr><th scope="row">노멀</th><td><span class="nb">휴대폰 3,</span> <span class="nb">PC 2</span></td><td>5개까지</td><td>촘촘한 본래 패턴. 자동 폭탄이 있습니다.</td></tr>
<tr><th scope="row">헬</th><td><span class="nb">휴대폰 2,</span> <span class="nb">PC 1</span></td><td>3개까지</td><td>폭탄은 직접 눌러야만 나갑니다.</td></tr>
<tr><th scope="row">핸디캡</th><td>1</td><td>2개까지</td><td>헬의 탄막에 목숨 하나. 적 탄속을 1배부터 6배까지 고릅니다.</td></tr></tbody></table>
<p>탄막 게임이 처음이면 이지로 1부까지 가 보고, 폭탄이 남는다면 노멀로 올리세요. 같은 난이도라도 휴대폰은 PC보다 탄이 적고 느리며 레이저 예고도 더 깁니다.</p>
<p>헬과 핸디캡에서는 'AI 편대 원정'을 켜고 동료 셋과 함께 나갈 수 있습니다. 스테이지 사이마다 보급과 보상을 고릅니다.</p>`,`
<table><thead><tr><th scope="col">Level</th><th scope="col">Starting lives</th><th scope="col">Bombs held</th><th scope="col">What changes</th></tr></thead><tbody>
<tr><th scope="row">Easy</th><td><span class="nb">Phone 5,</span> <span class="nb">PC 3</span></td><td>Up to 7</td><td>Simple patterns and slow bullets. A bomb may go off by itself when you are hit.</td></tr>
<tr><th scope="row">Normal</th><td><span class="nb">Phone 3,</span> <span class="nb">PC 2</span></td><td>Up to 5</td><td>The full, dense patterns. Auto-bomb is on.</td></tr>
<tr><th scope="row">Hell</th><td><span class="nb">Phone 2,</span> <span class="nb">PC 1</span></td><td>Up to 3</td><td>Bombs only go off when you press the button.</td></tr>
<tr><th scope="row">Handicap</th><td>1</td><td>Up to 2</td><td>Hell patterns with a single life. You choose enemy bullet speed from 1 to 6 times.</td></tr></tbody></table>
<p>If this is your first bullet-hell game, try Part 1 on Easy. If you finish it with bombs to spare, move up to Normal. On the same level, a phone gets fewer and slower bullets than a PC and longer laser warnings.</p>
<p>On Hell and Handicap you can turn on the AI squad expedition and fly with three companions, choosing supplies and rewards between stages.</p>`)],
      ['seals',t('봉인, 수집선, 하트','Seals, the collection line and hearts'),t(`
<p>보스의 이름 붙은 패턴을 맞지 않고 폭탄도 쓰지 않은 채 넘기면 <b>봉인</b>입니다. 봉인 보너스는 시간이 갈수록 줄어들고, 봉인 세 번마다 목숨 하나를 얻습니다. 목숨이 가득이면 폭탄으로 받습니다.</p>
<p>화면 위쪽의 점선은 <b>수집선</b>입니다. 이 선 위로 올라가면 화면의 하트를 모두 가장 높은 값으로 거둡니다. 다만 오래 머물면 가로 광선과 솟는 먹 바위가 견제하니, 올라갔다가 바로 내려오세요.</p>
<p>적을 쓰러뜨리면 폭탄이 찹니다. 중간보스는 하나, 보스는 둘, 한 부의 마지막 보스는 셋입니다. 폭탄을 아끼다가 쓰러지는 것보다 보스 앞에서 하나 쓰고 다시 채우는 편이 낫습니다.</p>
<figure class="shot"><img src="/guide/shot-line.jpg" width="720" height="1280" alt="점선으로 그은 수집선 아래에 하트가 떨어지고 오른쪽 아래에서 바위가 솟는 전투 장면" loading="lazy"><figcaption>위쪽 점선이 수집선입니다. 오른쪽 아래에서 먹 바위가 솟고 있습니다.</figcaption></figure>`,`
<p>If you survive a boss's named pattern without being hit and without using a bomb, you <b>seal</b> it. The seal bonus shrinks over time, and every three seals give you an extra life, or a bomb if your lives are full.</p>
<p>The dotted line near the top is the <b>collection line</b>. Rise above it and you collect every heart on screen at its highest value. If you stay too long, side beams and rising ink rocks will push you out, so go up and come straight back.</p>
<p>Defeating bosses refills bombs: one for a mid-boss, two for a boss, three for the last boss of a part. Spending one bomb on a hard boss and earning it back is better than falling with bombs unused.</p>
<figure class="shot"><img src="/guide/shot-line.jpg" width="720" height="1280" alt="Hearts falling around the dotted collection line while a rock rises at the lower right" loading="lazy"><figcaption>The dotted line at the top is the collection line. An ink rock is rising at the lower right.</figcaption></figure>`)],
      ['lasers',t('레이저와 아래에서 솟는 것들','Lasers and things that rise from below'),t(`
<p>레이저는 반드시 먼저 끊긴 예고선으로 자리를 알립니다. 예고선이 보이는 동안에는 지나가도 다치지 않습니다. 선이 굵어지기 전에 어느 쪽 빈칸으로 갈지 정하세요. 문양 레이저는 켜졌다 꺼지기를 되풀이하므로 꺼진 사이에 건너면 됩니다.</p>
<p>바닥의 화살표는 적이 아래에서 올라온다는 뜻입니다. 솟아오르는 먹 바위와 떨어지는 블록은 사격으로 부술 수 있습니다. 균열이 보이는 큰 탄도 부술 수 있지만 터지면 작은 조각 셋이 남으니 바로 아래에 서 있지 마세요.</p>
<figure class="shot"><img src="/guide/shot-laser.jpg" width="720" height="1280" alt="세로로 내려온 끊긴 예고선과 사방으로 흩어지는 열쇠 모양 탄" loading="lazy"><figcaption>가운데 세로로 내려온 끊긴 선이 레이저 예고입니다. 옆으로 한 걸음 비켜서면 됩니다.</figcaption></figure>`,`
<p>Every laser first shows its place with a broken warning line. While you see that line, passing through it does not hurt. Decide which gap you will take before the line grows thick. Figure lasers blink on and off, so cross while they are off.</p>
<p>Arrows on the floor mean an enemy is coming up from below. Rising ink rocks and falling blocks can be destroyed with your shots. Large bullets with cracks can be broken too, but they leave three small pieces, so do not stand right under them.</p>
<figure class="shot"><img src="/guide/shot-laser.jpg" width="720" height="1280" alt="A broken vertical warning line and key-shaped bullets spreading out" loading="lazy"><figcaption>The broken vertical line is a laser warning. One step to the side is enough.</figcaption></figure>`)],
      ['grove',t('성장나무','The growth tree'),t(`
<p>판을 하면서 얻은 점수는 성장나무의 양분이 됩니다. 나무를 키우면 '시공간 열매'가 맺히고, 열매를 달아 둔 만큼 위험한 순간에 주변 시간이 느려질 확률이 올라갑니다. 기본 7퍼센트에서 시작해 열매 하나마다 7퍼센트씩, 열 개를 모두 달면 77퍼센트가 됩니다.</p>
<p>위로 갈수록 열매가 맺힐 확률이 낮아지지만, 꽃이 정해진 횟수만큼 지면 다음에는 반드시 맺힙니다. 첫 열매는 노멀 기준으로 네 스테이지쯤이면 얻습니다. 핸디캡에서는 열매의 도움을 받지 않습니다.</p>`,`
<p>The points you score become nutrients for the growth tree. As the tree grows it bears spacetime fruit, and each fruit you equip raises the chance that time slows around you in a dangerous moment. It starts at 7 percent and adds 7 percent per fruit, up to 77 percent with all ten.</p>
<p>Higher fruit are rarer, but after a set number of failed blossoms the next one is guaranteed. On Normal you will usually get your first fruit after about four stages. Handicap does not use fruit.</p>`)],
      ['faq',t('자주 묻는 것','Common questions'),(ko?[
        ['기록은 어디에 저장되나요?','지금 쓰는 브라우저 안에만 저장됩니다. 다른 기기로 옮기려면 시작 화면의 ‘저장·불러오기’에서 ‘세이브 파일로 저장’을 누르고, 새 기기의 같은 화면에서 ‘세이브 파일 불러오기’로 그 파일을 고르세요. 멈춘 자리부터 이어집니다. 방문 기록을 지우면 게임 기록도 함께 지워지니, 그 전에 세이브 파일을 만들어 두세요.'],
        ['인스타그램이나 카카오톡 안에서 열어도 되나요?','열리지만, 앱을 닫으면 기록이 사라질 수 있습니다. 위쪽 안내에 따라 크롬이나 사파리로 여는 편이 안전합니다.'],
        ['소리가 안 나요.','휴대폰의 무음 스위치를 먼저 확인하고, 시작 화면의 ‘설정·더 보기’에서 소리가 켜져 있는지 보세요. 음악과 효과음 크기는 일시정지 화면에서 따로 조절합니다.'],
        ['화면이 끊겨요.','일시정지 설정에서 ‘절전 그래픽’을 켜 보세요. 배경 효과를 줄여 오래된 휴대폰에서도 부드러워집니다.'],
        ['한 보스만 연습할 수 있나요?','시작 화면의 ‘보스 체험’에서 한 번 깬 스테이지의 보스를 골라 싸울 수 있습니다. 각 보스를 피하는 법은 <a href="/guide/bosses/">보스 공략</a>에 정리했습니다.'],
        ['다른 말로도 할 수 있나요?','한국어, 영어, 일본어, 중국어 간체와 번체, 스페인어, 포르투갈어, 힌디어를 지원합니다. 이야기 정본은 한국어입니다.'],
        ['광고가 있나요?',o.ads?'있습니다. 쓰러졌을 때 광고를 보고 그 자리에서 부활할지는 직접 고르며, 싸우는 도중에는 광고가 나오지 않습니다.':'지금 웹판에는 광고가 없습니다.']
      ]:[
        ['Where is my progress saved?','Only in the browser you are using. To move it to another device, open “Save / Load” on the title screen, choose “Export save file”, then pick that file with “Load save file” on the same screen of the new device. You continue from where you stopped. Clearing your browsing data also clears your progress, so export a save file first.'],
        ['Can I play inside Instagram or another app?','Yes, but your progress may disappear when the app closes. Opening the game in Chrome or Safari is safer.'],
        ['There is no sound.','Check the silent switch on your phone first, then look at the sound option under the settings on the title screen. Music and effects have separate volume sliders on the pause screen.'],
        ['The game stutters.','Turn on power-saving graphics in the pause settings. It reduces background effects and runs more smoothly on older phones.'],
        ['Can I practise one boss?','Yes. Boss practice on the title screen lets you fight the bosses of stages you have cleared. How to dodge each boss is written in the <a href="/en/guide/bosses/">boss guide</a>.'],
        ['Which languages are supported?','Korean, English, Japanese, Simplified and Traditional Chinese, Spanish, Portuguese and Hindi. The full original story is in Korean.'],
        ['Are there ads?',o.ads?'Yes. When you fall you may choose to watch an ad and revive on the spot. No ads appear while you are fighting.':'The web version has no ads at the moment.']
      ]).map(q=>`<h3>${q[0]}</h3><p>${q[1]}</p>`).join('\n')]
    ]
  };
  const about={
    title:t('만든 곳과 문의: 몽세기록소','About and contact: Mongse Archive'),
    desc:t('합일을 만들고 운영하는 몽세기록소의 소개, 문의 이메일, 오류 신고 방법, 음악과 글꼴 출처입니다.','About Mongse Archive, the maker of HAPIL: contact, how to report a problem, and credits.'),
    h1:t('만든 곳','About'),
    lead:t('합일은 몽세기록소가 만들고 운영합니다. 악마로 변한 천사들 사이에서 마지막 수호자가 기억을 되찾아 가는 이야기 《합일몽세》를, 먹으로 그린 탄막 슈팅으로 옮겼습니다.',
      'HAPIL is made and run by Mongse Archive (몽세기록소). It turns our story “Hapil Mongse”, in which the last guardian recovers lost memories among angels turned into demons, into a bullet-hell game painted in ink.'),
    body:[
      ['made',t('어떤 게임을 만들고 싶었나','What we wanted to make'),t(`
<p>탄막 게임의 재미는 무섭게 보이는 화면에서 내가 지나갈 틈을 찾아내는 순간에 있습니다. 그래서 합일은 레이저와 보스의 큰 공격이 먼저 예고를 보이게 하고, 화면이 빽빽해도 지나갈 길이 남도록 만들었습니다. 보스마다 피하는 동작도 다릅니다. 어떤 보스 앞에서는 멈춰야 하고, 어떤 보스는 함께 돌아야 하고, 어떤 보스는 방금 위험했던 자리로 돌아가야 합니다.</p>
<p>색도 약속입니다. 적의 탄은 먹색이고, 붉은 인주색은 하트, 예고선, 내 공격처럼 플레이어 편인 것에만 씁니다.</p>`,`
<p>The joy of a bullet-hell game is the moment you find your own way through a screen that looks impossible. So lasers and big boss attacks in HAPIL give a warning first, and we build the patterns to leave a way through even when the screen is crowded. Each boss also asks for a different move. With one you must stand still, with another you turn together, and with another you step back into the place that was dangerous a moment ago.</p>
<p>Colour is a promise too. Enemy bullets are ink black, while vermilion is kept for what is on your side: hearts, warning lines and your own shots.</p>`)],
      ['contact',t('문의와 오류 신고','Contact and problem reports'),t(`
<p>이메일: <a href="mailto:fehu123@naver.com">fehu123@naver.com</a></p>
<p>오류를 알려 주실 때는 휴대폰이나 PC의 종류, 쓰시는 브라우저, 어느 스테이지에서 무엇을 하던 중이었는지를 적어 주세요. 화면 사진이 있으면 훨씬 빨리 찾을 수 있습니다.</p>`,`
<p>Email: <a href="mailto:fehu123@naver.com">fehu123@naver.com</a></p>
<p>When you report a problem, tell us your phone or computer model, your browser, the stage, and what you were doing. A screenshot helps us find the cause much faster.</p>`)],
      ['credits',t('출처','Credits'),t(`
<ul><li>이야기, 게임, 음악: 몽세기록소</li>
<li>악기 소리: Fluid R3 GM (Frank Wen), CC BY 3.0</li>
<li>글꼴: Noto Serif KR, SIL Open Font License 1.1</li></ul>
<p>개인정보를 어떻게 다루는지는 <a href="/privacy.html">개인정보처리방침</a>에 있습니다.</p>`,`
<ul><li>Story, game and music: Mongse Archive</li>
<li>Instrument samples: Fluid R3 GM (Frank Wen), CC BY 3.0</li>
<li>Typeface: Noto Serif KR, SIL Open Font License 1.1</li></ul>
<p>How we handle personal information is explained in the <a href="/privacy.html?lang=en">privacy policy</a>.</p>`)]
    ]
  };
  return {guide,about};
};
