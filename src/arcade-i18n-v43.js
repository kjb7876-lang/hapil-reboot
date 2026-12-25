/* Bundled offline localization for the arcade release. Keep save data and simulation identifiers in the source language. */
(function(global){
  'use strict';
  var KEY='hapil-arcade-lang-v43';
  var LANGS={ko:'한국어', en:'English', ja:'日本語', 'zh-Hans':'简体中文', 'zh-Hant':'繁體中文', es:'Español', 'pt-BR':'Português (Brasil)', hi:'हिन्दी', fr:'Français', id:'Bahasa Indonesia', vi:'Tiếng Việt', th:'ไทย', tr:'Türkçe', ru:'Русский', ar:'العربية'};
  // 앞 7개는 표(행) 열 순서와 같다. 힌디어(12-08)와 12-22에 더한 7개 언어는 표 밖 파일(HapilLocaleHi·HapilLocaleExtra)에서 읽는다.
  var RTL={ar:1};
  var DICT={
    ko:{
      kicker:'HAPIL · 원큐 여정 · 52 STAGES',controls:'끌어서 이동 · 공격은 자동<br><b>초능력</b>을 누른 채 다른 손가락으로 정밀 이동 · <b>폭탄</b>(필살기)으로 탄을 지웁니다<span class=pc-only><br>PC: 방향키·WASD · <span data-keyl=focus>Shift</span> 초능력 · <span data-keyl=bomb>X</span> 폭탄 · 키는 일시정지 설정에서 변경</span>',
      continue:'이어하기',continueStage:'이어하기 · STAGE {n}',continueMid:'이어하기 · STAGE {n} 중간부터',loading:'불러오는 중…',fromStart:'처음부터',here:'여기서',stageSelect:'스테이지 선택',
      difficulty:'난이도',gentle:'이지',normal:'노멀',hell:'헬',handicap:'핸디캡',
      noteGentle:'목숨 {hp} · 폭탄 {bombs} · 쉬운 패턴 · 느린 탄 · 작은 피격점 · 다음 부 진입 시 목숨 전부 회복 · 목표 약 {minutes}분',noteNormal:'목숨 {hp} · 폭탄 {bombs} · 이지보다 촘촘한 탄막 · 피격점 접촉 시 확률 회피·자동폭탄 · 다음 부 진입 시 목숨 전부 회복 · 목표 약 {minutes}분',noteHell:'목숨 {hp} · 폭탄 {bombs} · 가장 촘촘하고 빠른 탄막 · 수동폭탄만 · 자동회피 없음 · 다음 부 진입 시 목숨 전부 회복 · 목표 약 {minutes}분',noteHandicap:'목숨 {hp} · 폭탄 {bombs} · 헬과 같은 탄막 · 시공간 왜곡·성장나무 열매·자동 필살 없음 · 초능력은 그대로 · 순수 피지컬 · 목표 약 {minutes}분',
      keepsakes:'기념물',keepsakesCount:'기념물 {n}/{max}',bossPractice:'보스 체험',soundOn:'소리 켜짐',soundOff:'소리 꺼짐',
      starsBest:'별 <b id="title-stars">0</b> / <span id="title-stars-max">168</span> · 최고 점수 <b id="title-best">00000000</b>',noSave:'이 브라우저에서는 기록을 저장할 수 없습니다.',
      report:'기기 진단 복사',privacy:'개인정보처리방침',credit:'음악: 자체 작곡 · 악기 소리 Fluid R3 GM (Frank Wen, CC BY 3.0)',reportDone:'복사됨 · 문의나 피드백에 붙여 넣어 주세요',reportFail:'복사 안 됨 · 길게 눌러 선택',
      start:'시작',back:'돌아가기',paused:'잠시 멈춤',resume:'계속하기',toTitle:'처음 화면으로',best:'최고 점수',retryStage:'이 스테이지부터 다시',retryFallen:'다시하기 · 이 스테이지 처음부터',retryBoss:'한 번 더',
      unionName:'윤서하 · 기억사수',unionAwakening:'두 기억이 하나로',settings:'플레이 설정',ability:'능력조절',abilityPower:'기억사수 출력조절',abilityTime:'서하 시간제어',abilityTimeAwakened:'서하 각성 · 시간제어',focusMemory:'초능력: 공격 ×1.3 · 필살 게이지 ×1.5',focusSeoha:'원 안 적탄은 한층 더 느려짐',seohaTrade:'서하 특전: 하트 2배 · 성장 2배 · 보스 큰 하트 목숨 +1',abilityOff:'끔',abilityStep:'{n}단계',abilityOffNote:'꺼짐 · 기본 상태',abilityPowerNote:'공격 피해 +{d}% · 적탄 {s}% 빨라짐',abilityTimeNote:'초능력 중: 적탄·서하 이동 {s}% 느려짐',music:'배경음악',sfx:'효과음',musicVolume:'배경음악 음량',sfxVolume:'효과음 음량',hitSound:'적중 빗소리',haptics:'진동',screenShake:'화면 흔들림',inkRedShots:'플레이어 공격 인주색',lowQuality:'절전 그래픽',focusActive:'발동 중',
      pauseHelp:'초능력: 버튼을 누른 채 다른 손가락으로 움직이면 정밀 이동하며 피격점이 강조됩니다.<span class=pc-only> PC는 <span data-keyl=focus>Shift</span>.</span><br>폭탄: 버튼<span class=pc-only> 또는 <span data-keyl=bomb>X</span></span>. 지옥은 수동 사용만 가능합니다.<br>설정은 자동 저장됩니다.<span class=pc-only> Esc로 전투에 복귀합니다.</span>',
      keysGroup:'조작 키 (PC)',keyFocusName:'초능력 키',keyBombName:'필살기(폭탄) 키',keyReset:'기본값으로',keyPress:'키를 누르세요…',keyWait:'바꿀 키를 누르세요. Esc는 취소',keyChangedFocus:'초능력 키를 {k}(으)로 바꿨습니다',keyChangedBomb:'필살기 키를 {k}(으)로 바꿨습니다',keySwapped:'{k} 키가 겹쳐 초능력 키와 필살기 키를 맞바꿨습니다',keyCancel:'취소했습니다',keyDefaulted:'기본값(초능력 Shift · 필살 X)으로 되돌렸습니다',keyReserved:'{k} 키는 이동·일시정지 등에 쓰여 고를 수 없습니다. 다른 키를 누르세요',drillFocus:'{k} 또는 [초능력]을 누른 채 움직이면 느려지고 피격점(가운데 점)만 맞는다',drillBomb:'{k} 또는 [폭탄] — 화면의 적 탄을 지운다. 맞기 직전이면 저절로 터진다(헬 제외)',
      pause:'일시정지',lifeLabel:'목숨',bombLabel:'필살',focus:'초능력',focusLabel:'초능력 (누르고 있는 동안)',bomb:'폭탄',rulesBody:"<p><b>이동·사격</b> — 드래그<span class=pc-only> 또는 방향키/WASD</span>로 이동하며 사격은 자동입니다. <span class=pc-only><span data-keyl=focus>Shift</span> 또는 </span>초능력 버튼을 누르면 정밀 이동과 피격점 표시가 켜집니다.<span class=pc-only> 초능력·폭탄 키는 일시정지 설정의 '조작 키 (PC)'에서 바꿀 수 있습니다.</span></p> <p><b>피격점·스침</b> — 캐릭터 그림 전체가 아닌 작은 피격점으로 판정합니다. 탄 가까이를 지나 스침 게이지를 채우면 폭탄 재고를 얻습니다.</p> <p><b>봉인·수집선·하트 값</b> — 이름 붙은 패턴을 맞지 않고 폭탄 없이 넘기면 '봉인'입니다. 봉인 보너스는 패턴 이름 아래에 보이며 시간이 지날수록 줄어듭니다. 봉인 3번마다 목숨 1(가득이면 폭탄 1)을 얻습니다. 스칠수록 하트 한 개의 값이 오르고, 화면 위쪽 수집선 위로 올라가면 하트를 모두 최대값으로 거둡니다. 화면 맨 아래 붉은 표식은 보스의 가로 위치입니다. 탄은 시간이 지난다고 사라지지 않습니다. 수집선 위에 있으면 선 아래로 지나가 닿을 수 없게 된 탄만 빠르게 물러나고, 선 위에 오래 머물면 탄·가로 광선·솟는 묵벽이 견제합니다.</p> <p><b>대형탄 파괴</b> — 균열 표시가 있는 대형탄만 사격으로 부술 수 있습니다. 터지면 작은 잔탄 3개가 남습니다. 잔탄은 처음 잠깐 옅게 보이다가 위험해집니다. 작은 구슬·버블·쌀알탄과 표시 없는 탄은 피하세요.</p> <p><b>아래에서 올라오는 요소</b> — 바닥의 빛·화살표는 상승하는 적의 예고입니다. 솟아오르는 먹 그림은 장식이 아니라 장애물이며, 예고 뒤 닿으면 피해를 줍니다. 사격으로 부수거나 옆으로 피하세요. 떨어지는 블록도 사격으로 부술 수 있습니다. 쌓인 블록·솟은 지형은 피해 없이 위로 밀어 올리므로 위쪽 탄막도 살펴야 합니다. 바닥 가로 레이저는 예고 뒤 활성화되니 위아래 빈 곳으로 피하세요.</p> <p><b>문양 레이저</b> — 밝을 때 위험하고 꺼진 동안 통과할 수 있습니다. 재점등 직전 옅게 밝아지는 예고에는 피해가 없습니다.</p> <p><b>폭탄·난이도</b> — <span class=pc-only><span data-keyl=bomb>X</span> 또는 </span>폭탄 버튼으로 사용합니다. 이지·노멀은 피격점 접촉 시 확률 회피 후 폭탄이 있으면 자동 사용합니다. 헬은 수동폭탄만 가능하며 자동회피가 없습니다. 격파하면 폭탄이 찹니다: 중간보스 +1, 보스 +2, 챕터 막보스 +3. 보관은 이지 7·노멀 5·헬 3개까지입니다.</p> <p><b>목숨·회복</b> — 시작 목숨은 휴대폰 이지 5·노멀 3·헬 2, PC 이지 3·노멀 2·헬 1입니다. 일반 스테이지마다 완전 회복하지 않고, 한 부(챕터)를 마치고 다음 부로 넘어갈 때 목숨을 전부 회복합니다. 영웅의 공격·필살 단계는 챕터가 바뀌어도 이어지고, 제n부는 최소 Lv.n에서 시작합니다(제7부부터 만렙 Lv.7). 적 격파와 패턴 완료로 공격 경험치를 얻습니다. 피격되어도 공격·필살 단계와 공격 경험치는 유지됩니다. 이어하기나 재도전에서도 올린 필살 단계를 이어갑니다.</p> <p><b>휴대폰 화면</b> — 화면을 누른 채 밀면 영웅이 같은 방향으로 움직입니다. 손을 떼고 다른 곳에서 이어서 밀 수 있습니다. 모바일은 같은 난이도의 PC보다 적탄이 적고 느리며, 레이저 예고를 더 오래 보여 줍니다.</p> <p><b>원코인·이어하기</b> — 처음부터 게임 오버 없이 끝내는 것이 원코인 클리어입니다. 이어하기·구간 선택·재도전·개발자 모드는 연습용이며 원코인 클리어에 포함하지 않습니다. 일시정지와 대화 읽기는 가능합니다.</p> <p><b>영웅 선택</b> — 기억사수·윤서하(수련생)·윤서하(각성) 중 선택합니다. 수련생은 아카데미움 시절, 각성은 최초명령의 힘이 깨어난 뒤의 윤서하입니다. 윤서하의 두 모습은 시간검 분산·집중 사격을 사용합니다. 수련생은 스침과 필살 하트로 게이지를 1.77배 채웁니다. 적도 영웅에 맞춰 달라집니다: 윤서하 상대로는 탄이 더 많고 빨라지고, 기억사수 상대로는 보스전 레이저가 늘어납니다. 일시정지 설정의 능력조절(끔·1~7단계)로 영웅별 출력과 시간제어를 고를 수 있습니다.</p> <p><b>초능력 간이 필살</b> — 초능력(<span class=pc-only><span data-keyl=focus>Shift</span>·</span>초능력 버튼) 중에는 확률적으로 간이 필살이 저절로 나갑니다. 탄은 지우지 않습니다. 기억사수는 「인과의 역전」(적을 쫓는 레이저가 확률로 번개처럼 이어져 연쇄), 윤서하는 「시간차 공격」(시계가 돈 뒤 굵은 시간검이 적을 자동 추적)입니다. 초능력을 누르는 동안 기억사수는 공격 ×1.3·필살 게이지 ×1.5, 윤서하는 원 안 적탄이 크게 느려집니다(시간제어는 초능력을 누를 때만).</p><p><b>보스 등장·페이즈</b> — 모든 보스와 중간보스는 수묵 컷인 → 전장 등장 → 짧은 대사 순서로 나타난 뒤 전투가 시작됩니다(탭·Enter로 넘기기). 보스 탄은 위쪽에만 머물지 않고 결국 아래로 내려옵니다. 보스는 PHASE 1~N 으로 나뉘며 2페이즈부터 황금각·장미 곡선·리사주·별 다각형 같은 수학 도형 탄막이 페이즈마다 다르게 얹힙니다.</p><p><b>보스의 기억</b> — 7대죄 등 일부 본보스는 등장 직전에 컷신과 정본 발췌 또는 보스 대사를 보여줄 수 있습니다(기억 다시 보기에서 확인). 7대죄와 후속 형태는 각자의 등장 대사를 갖습니다. 등장 전 모든 탄막을 정리하고 보스 등장 후 약 2초 뒤 공격을 시작합니다. 컷신 보스를 쓰러뜨리면 탄막을 정리하고 약 2초 뒤 다음 구간으로 갑니다. 다음/건너뛰기 또는 Enter·Space로 넘기고, 자동 진행을 끄면 천천히 읽을 수 있습니다. 이미 본 기억은 다음 시도에 생략합니다.</p>",rules:'탄막 기본 규칙',storyMainBoss:'본보스',storyCanon:'서사 정본 · 기억',storyDialogue:'보스 등장 · 대사',storyNext:'다음',storyFight:'전투 시작',storySkip:'건너뛰기',storyAuto:'자동 진행 · Esc로 멈춤',storyReplay:'본 기억 다시 표시',storyReplayDone:'다음 보스부터 기억을 다시 표시합니다',field:'세로 탄막 전투장',bossStage:'보스 스테이지',language:'언어'
    },
    en:{
      kicker:'HAPIL · ONE-RUN JOURNEY · 52 STAGES',controls:'Drag to move · Shots fire automatically<br>Hold <b>Psi</b> and drag with another finger for precise movement · <b>Bomb</b> (ultimate) clears bullets<span class=pc-only><br>PC: arrows/WASD · <span data-keyl=focus>Shift</span> Psi · <span data-keyl=bomb>X</span> Bomb · rebind in the pause settings</span>',
      continue:'Continue',continueStage:'Continue · STAGE {n}',continueMid:'Continue · STAGE {n} (checkpoint)',loading:'Loading…',fromStart:'New game',here:'Play',stageSelect:'Select stage',
      difficulty:'Difficulty',gentle:'Easy',normal:'Normal',hell:'Hell',handicap:'Handicap',
      noteGentle:'{hp} lives · {bombs} bombs · easy patterns · slow bullets · tiny hitbox · refill all lives on entering the next part · target ~{minutes} min',noteNormal:'{hp} lives · {bombs} bombs · denser volleys than Easy · chance dodge and auto-bomb on hitbox contact · refill all lives on entering the next part · target ~{minutes} min',noteHell:'{hp} lives · {bombs} bomb · the densest, fastest volleys · manual bombs only, no auto-dodge · refill all lives on entering the next part · target ~{minutes} min',noteHandicap:'{hp} life · {bombs} bombs · Hell volleys · no time warp, no fruit bonus, no auto-bomb · Psi power kept · pure skill · target ~{minutes} min',
      keepsakes:'Keepsakes',keepsakesCount:'Keepsakes {n}/{max}',bossPractice:'Boss practice',soundOn:'Sound on',soundOff:'Sound off',
      starsBest:'Stars <b id="title-stars">0</b> / <span id="title-stars-max">168</span> · Best <b id="title-best">00000000</b>',noSave:'Progress cannot be saved in this browser.',
      report:'Copy device report',privacy:'Privacy Policy',credit:'Music: original score · Instrument samples Fluid R3 GM (Frank Wen, CC BY 3.0)',reportDone:'Copied · paste it to the developer',reportFail:'Copy failed · long-press to select',
      start:'Start',back:'Back',paused:'Paused',resume:'Resume',toTitle:'Title screen',best:'Best',retryStage:'Retry this stage',retryFallen:'Rise again · from this stage\'s start',retryBoss:'Again',
      unionName:'Seoha · Memory Gunner',unionAwakening:'Two Memories, One',settings:'Play settings',ability:'Abilities',abilityPower:'Memory Gunner output',abilityTime:'Seoha time control',abilityTimeAwakened:'Awakened Seoha · time control',focusMemory:'Psi: damage ×1.3 · bomb charge ×1.5',focusSeoha:'Bullets inside the circle slow even more',seohaTrade:'Seoha bonus: hearts ×2 · growth ×2 · boss big heart +1 life',abilityOff:'Off',abilityStep:'Lv.{n}',abilityOffNote:'Off · default',abilityPowerNote:'Shot damage +{d}% · enemy bullets {s}% faster',abilityTimeNote:'While using Psi: bullets and Seoha {s}% slower',music:'Background music',sfx:'Sound effects',musicVolume:'Music volume',sfxVolume:'Effects volume',hitSound:'Rain hit sound',haptics:'Vibration',screenShake:'Screen shake',inkRedShots:'Vermilion player attacks',lowQuality:'Low-power graphics',focusActive:'Psi on',
      pauseHelp:'Psi: hold the button and move with another finger for precise movement and a highlighted hitbox.<span class=pc-only> Use <span data-keyl=focus>Shift</span> on PC.</span><br>Bomb: tap the button<span class=pc-only> or press <span data-keyl=bomb>X</span></span>. Hell uses manual bombs only.<br>Settings save automatically.<span class=pc-only> Press Esc to resume.</span>',
      keysGroup:'Keyboard keys (PC)',keyFocusName:'Psi key',keyBombName:'Bomb key',keyReset:'Reset to default',keyPress:'Press a key…',keyWait:'Press the new key. Esc cancels',keyChangedFocus:'Psi key set to {k}',keyChangedBomb:'Bomb key set to {k}',keySwapped:'{k} was in use, so Psi and Bomb keys were swapped',keyCancel:'Cancelled',keyDefaulted:'Restored defaults (Psi Shift · Bomb X)',keyReserved:'{k} is used for movement or pause. Press another key',drillFocus:'Hold {k} or [Psi] while moving to slow down; only the center hitbox can be hit',drillBomb:'{k} or [Bomb] — clears enemy bullets. Fires automatically right before a hit (not on Hell)',
      pause:'Pause',lifeLabel:'LIFE',bombLabel:'ULT',focus:'Psi',focusLabel:'Psi power (hold)',bomb:'Bomb',rules:'How to play',storyMainBoss:'MAIN BOSS',storyCanon:'CANONICAL STORY · MEMORY',storyDialogue:'BOSS ENTRANCE · DIALOGUE',storyNext:'Next',storyFight:'Begin battle',storySkip:'Skip',storyAuto:'Auto advance · Esc to pause',storyReplay:'Show memories again',storyReplayDone:'Memories will appear at the next boss',rulesBody:'<p><b>Move and fire</b> — Drag to move<span class=pc-only> or use arrows/WASD</span>. Fire is automatic. Hold Psi<span class=pc-only> or <span data-keyl=focus>Shift</span></span> for precise movement and a visible hitbox.<span class=pc-only> Psi and Bomb keys can be rebound under “Keyboard keys (PC)” in the pause settings.</span></p><p><b>Hitbox and graze</b> — The small hitbox determines damage. Graze nearby bullets to fill the gauge and earn bomb stock.</p><p><b>Seals, collection line and heart value</b> — Clear a named pattern without being hit or bombing to seal it. The seal bonus under the pattern name shrinks over time. Every third seal restores one life (or a bomb when full). Grazing raises the value of each heart, and rising above the collection line near the top gathers every heart at full value. The red marker on the bottom edge shows the boss’s horizontal position. Bullets never expire with time. While you are above the collection line, only bullets that have already passed below it and can no longer reach you retreat quickly; linger above it and bullets, horizontal beams and rising ink walls will press you.</p><p><b>Large bullets</b> — Only large bullets marked with a crack can be shot apart. Three small bullets remain; they start faint and briefly harmless, then become dangerous. Dodge small orbs, bubbles, rice and unmarked bullets.</p><p><b>From below</b> — Light and arrows along the floor warn of rising enemies. Rising ink pictures are obstacles: after their warning, contact hurts. Shoot them or move aside. Falling blocks can be shot too. Stacked blocks and rising ground push you upward without damage; watch the bullets above. Horizontal floor lasers turn dangerous after their warning: move above or below them.</p><p><b>Glyph lasers</b> — Bright means danger. Cross while dim. The brief recharge warning is harmless.</p><p><b>Bombs</b> — Use <span class=pc-only><span data-keyl=bomb>X</span> or </span>the bomb button. Easy/Normal can dodge by chance or spend a bomb automatically on contact. Hell has manual bombs only and no automatic evasion. Defeats refill bombs: mid-boss +1, boss +2, chapter final boss +3. Stock holds up to 7 on Easy, 5 on Normal, 3 on Hell.</p><p><b>Lives</b> — Mobile: Easy 5 / Normal 3 / Hell 2. PC: Easy 3 / Normal 2 / Hell 1. Finishing a part (chapter) refills all lives as you enter the next. Attack and ultimate levels carry across chapters; part n starts at Lv.n or higher (Lv.7 max from part 7). Defeating enemies and patterns earns attack experience. Hits preserve your attack and ultimate levels and attack experience. Your earned ultimate level carries over when continuing or retrying. Ordinary stage clears do not refill lives.</p><p><b>On phones</b> — Drag anywhere on the field to move in that direction. Lift your finger and start another drag wherever it is comfortable. Mobile has fewer, slower enemy bullets and longer laser warnings than PC on the same difficulty.</p><p><b>One-credit clear</b> — Start from the beginning and finish without a game over. Continue, stage select, retries and developer mode are practice. Pauses and reading are allowed.</p><p><b>Heroes</b> — Choose the Memory Gunner, Seoha the Apprentice (her Academium days) or Seoha Awakened (after the First Command awakens in her). Both Seoha forms spread time swords and concentrate them while using Psi. Trainee Seoha charges her bomb gauge 1.77× as fast from grazing and bomb hearts. Enemies adapt to your hero: against Seoha bullets are denser and faster, against the Memory Gunner bosses use more lasers. Abilities (Off, Lv.1–7) in the pause settings tune each hero’s output and time control.</p><p><b>Memories</b> — A cinematic with a canonical excerpt or boss dialogue appears before the main boss arrives. Every deadly sin and follow-up form has its own lines. Combat freezes and bullets clear before the entrance; attacks begin about two seconds after arrival. Defeating a cinematic boss clears all bullets and waits about two seconds before advancing. Next/Skip or Enter/Space advances; turn off Auto to read at your pace. Seen memories are skipped on later attempts.</p><p><b>Psi skill</b> — While moving in focus (<span class=pc-only><span data-keyl=focus>Shift</span> / </span>Focus button) a mini ultimate fires at random without clearing bullets: Memory Gunner casts &quot;Causal Reversal&quot; (a homing laser that may chain like lightning); Yoon Seoha casts &quot;Delayed Strike&quot; (a clock spins, then a thick time sword homes in). While Psi is held, the Memory Gunner gets attack ×1.3 and bomb gauge ×1.5, and Seoha slows bullets inside her circle heavily (time control works only while Psi is held).</p><p><b>Boss entrances and phases</b> — Every boss and mid-boss arrives with an ink cut-in, takes the field and speaks a short line before the fight (tap or Enter to skip). Boss bullets do not stay near the boss; they eventually curve down. Bosses have PHASE 1-N, and from phase 2 each phase layers a different math-shape barrage (golden angle, rose curve, Lissajous, star polygon).</p>',field:'Vertical bullet-hell field',bossStage:'Boss stage',language:'Language'
    }
  };
  var codes=Object.keys(LANGS);
  var extra=global.HapilLocaleUI||{},HI=global.HapilLocaleHi||{ui:{},text:{}}; // 힌디어(12-08)는 따로 둔 파일(arcade-i18n-hi-v43.js)에서 읽는다
  var EXTRA=Object.assign({hi:HI},global.HapilLocaleExtra); // 언어별 파일(arcade-i18n-<code>-v43.js): {ui:{키:번역}, text:{한국어 원문:번역}}
  Object.keys(EXTRA).forEach(function(code){if(EXTRA[code]&&EXTRA[code].ui)extra[code]=Object.assign({},extra[code],EXTRA[code].ui);});
  codes.forEach(function(code){
    DICT[code]=Object.assign({},DICT[code],extra[code]);
  });
  var sources=new Map();
  // The row order matches the language picker. Index once, including the Korean text of keyed UI messages.
  Object.keys(DICT.ko).forEach(function(key){
    sources.set(DICT.ko[key],codes.map(function(code){return DICT[code][key];}));
  });
  [global.HapilLocaleWorld,global.HapilLocaleStory,global.HapilLocaleCombat,global.HapilLocaleMenus,global.HapilLocaleProgress,global.HapilLocalePrivacy].forEach(function(rows){
    if(rows)rows.forEach(function(row){sources.set(row[0],row);});
  });

  function resolve(tag){
    var parts=String(tag||'').trim().toLowerCase().replace(/_/g,'-').split('-'),base=parts[0];
    if(base==='zh'){
      if(parts.includes('hans'))return 'zh-Hans';
      if(parts.some(function(p){return ['hant','tw','hk','mo'].includes(p);}))return 'zh-Hant';
      return 'zh-Hans';
    }
    if(base==='pt')return 'pt-BR';
    if(base==='in'||base==='ms')return 'id'; // 옛 안드로이드는 인도네시아어를 in 으로 준다. 말레이어 사용자도 인도네시아어가 가깝다
    return codes.includes(base)?base:null;
  }
  function pick(){
    var query=/(?:^\?|&)lang=([A-Za-z_-]+)(?:&|$)/i.exec(global.location&&global.location.search||''),saved;
    try{saved=global.localStorage.getItem(KEY);}catch(e){}
    var chosen=resolve(query&&query[1])||resolve(saved);
    if(chosen)return chosen;
    var nav=global.navigator;
    if(!nav)return 'ko';
    var preferred=Array.from(nav.languages||[]).concat(nav.language||[]);
    return preferred.map(resolve).find(Boolean)||(preferred.length?'en':'ko');
  }
  var lang=pick(),column=codes.indexOf(lang);
  function format(value,vars){
    return vars?value.replace(/\{(\w+)\}/g,function(all,key){return vars[key]==null?all:String(vars[key]);}):value;
  }
  function t(key,vars){
    var value=DICT[lang][key]||(lang!=='ko'&&DICT.en[key])||DICT.ko[key]||key; // 빠진 번역은 한국어보다 영어로
    return format(value,vars);
  }
  function text(source,vars){
    if(source==null)return '';
    var row=lang==='ko'?null:sources.get(source),value=row&&row[column];
    if(!value&&EXTRA[lang])value=EXTRA[lang].text&&EXTRA[lang].text[source]||row&&row[1]; // 힌디어·12-22 언어는 표 밖(언어별 파일 text)에 있다. 없으면 영어
    return format(value||String(source),vars);
  }
  function apply(root){
    if(!root||!root.querySelectorAll)return;
    if(root.documentElement){root.documentElement.lang=lang;root.documentElement.dir=RTL[lang]?'rtl':'ltr';} // 아랍어는 오른쪽에서 왼쪽
    root.querySelectorAll('[data-i18n]').forEach(function(el){el.textContent=t(el.getAttribute('data-i18n'));});
    // HTML translations contain only bundled markup. Interpolated/user text is never inserted here.
    root.querySelectorAll('[data-i18n-html]').forEach(function(el){el.innerHTML=t(el.getAttribute('data-i18n-html'));});
    root.querySelectorAll('[data-i18n-label]').forEach(function(el){el.setAttribute('aria-label',t(el.getAttribute('data-i18n-label')));});
    root.querySelectorAll('[data-i18n-title]').forEach(function(el){el.setAttribute('title',t(el.getAttribute('data-i18n-title')));}); // 툴팁·iframe 제목도 고른 언어로(12-05 검수: 편대 편성 창 title 이 한글로 남음)
    root.querySelectorAll('[data-i18n-content]').forEach(function(el){el.setAttribute('content',t(el.getAttribute('data-i18n-content')));});
    var policy=root.getElementById&&root.getElementById('arcade-privacy');
    if(policy)policy.setAttribute('href','privacy.html?lang='+lang);
    root.querySelectorAll('[data-language-picker]').forEach(function(select){
      if(!select.options.length){
        codes.forEach(function(code){
          var option=select.ownerDocument.createElement('option');
          option.value=code;option.lang=code;option.textContent=LANGS[code];select.appendChild(option);
        });
        select.addEventListener('change',function(){set(select.value);});
      }
      select.value=lang;
    });
  }
  function set(next){
    if(!codes.includes(next))return false;
    // An explicit choice also supersedes a shared ?lang= link on the next reload.
    try{global.localStorage.setItem(KEY,next);}catch(e){}
    if(global.history&&global.location&&global.location.search){
      try{
        var url=new URL(global.location.href);
        if(url.searchParams.has('lang')){
          url.searchParams.set('lang',next);
          global.history.replaceState(global.history.state,'',url.href);
        }
      }catch(e){/* Some embedded browsers restrict history while still allowing in-game preferences. */}
    }
    if(next!==lang){
      lang=next;column=codes.indexOf(next);apply(global.document);
      if(global.dispatchEvent)global.dispatchEvent(new global.Event('hapil-languagechange'));
    }
    return true;
  }
  global.HapilI18n={t:t,text:text,apply:apply,set:set,get lang(){return lang;},get rtl(){return !!RTL[lang];},LANGS:LANGS,DICT:DICT,EXTRA:EXTRA};
})(typeof window!=='undefined'?window:globalThis);
