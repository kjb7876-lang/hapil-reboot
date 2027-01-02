# 출시판 자산 권리 정리 (원스토어 첫 출시, 2026-12-20)

앱 묶음(`node tools/build-app-www.cjs`, 광고 없는 판)은 파일 1,310개·83.6MB. 무엇이 어디서 왔는지와 출시 전에 사람이 확인할 것을 적는다.
파일별 원본 경로·해시표는 11-15에 만든 프로젝트 파일 `launch/asset-rights-v43.csv`(드라이브 ID 가 들어 있어 이 공개 저장소에는 넣지 않음)에 있다.

## 1. 묶음별 출처
| 묶음 | 파일 수 | 출처 | 상업 이용 | 크레딧 |
|---|---|---|---|---|
| media/arcade-v43(보스·몹·배경·탄) | 996 | 사용자 HAPIL 원본 그림, 닷츠(사용자가 쓰는 GPT 작업자)가 만든 시트, 드라이브 배경(제미나이) | 사용자 소유로 봄 → 생성 도구 약관 확인 필요(아래 3) | 필요 없음 |
| media/phase2-*, arcade-v43-ink·hero·heroes·cutin·party | 약 160 | 같은 출처(사용자·닷츠 그림) | 위와 같음 | 필요 없음 |
| 기념물 reward-* 52장, media/arcade-v43-ink/grove·chapters·over-ink | 52 + 18 | 12-22 ElevenLabs 이미지 생성(gpt-image 계열)으로 새로 만듦. 자르기 tools/import-ink-art-v43.py | 생성 도구 약관 확인 필요(아래 3) | 필요 없음 |
| media/arcade-v43-ink/risers 46장, fx-kit.webp | 47 | 12-24 새 먹 그림. 사용자의 HAPIL 원화와 12-24 ElevenLabs 이미지 생성(gpt-image 계열) 4장에서 오려 다시 구움. 도구 tools/build-riser-art-v43.py·build-fx-kit-v43.py | 생성 도구 약관 확인 필요(아래 3) | 필요 없음 |
| media/arcade-v43-ink/memorial-chair.webp | 1 | 12-25 14스테이지 격파 뒤의 빈 의자와 졸업사진. 의자는 사용자의 스토리월드(m0 저장소) 그림 r523/chair-w 를 먹으로 다시 구움, 사진은 코드로 그림(tools/build-story-ink-v43.py) | 생성 도구 약관 확인 필요(아래 3) | 필요 없음 |
| media/arcade-v43-ink/swamp-hands.webp | 1 | 12-25 3스테이지 뿔악마의 늪에서 솟는 손 셋. 사용자의 스토리월드(m0 저장소) 그림 r1674/water-hands 를 오려 먹으로 다시 구움(tools/build-story-ink-v43.py) | 생성 도구 약관 확인 필요(아래 3) | 필요 없음 |
| 잘려 있던 몹 그림 20종(media/arcade-v43 의 m0_kair_elite_*·m0_kair_guardian_*) | 20 | 12-24 사용자의 스토리월드(m0 저장소) 온전한 그림으로 바꿈(원천 media/m0-v43) | 사용자 소유로 봄 | 필요 없음 |
| 25스테이지 보스 p3_body 4장 | 4 | 12-25 같은 그림에서 가슴의 고리 넷을 한 줄 눈으로 고쳐 그림(자동차 상표처럼 보여서, tools/retouch-p3-body-v43.py) | 사용자 소유로 봄 | 필요 없음 |
| media/arcade-v43-ink/shot-art.webp(보스마다 다른 탄 38종과 방향 표시 1종) | 1 | 12-25 이미 가진 그림을 먹으로 다시 구움: 이 저장소의 risers·weapon-v13 그림 13종, 사용자의 스토리월드(m0 저장소) 투사체 그림 r912·r535·r1119·r843 6종, 나머지 20종은 코드로 깎아 그림(새로 생성한 그림 없음). 도구 tools/build-shot-art-v43.py | 생성 도구 약관 확인 필요(아래 3) | 필요 없음 |
| media/arcade-v43-ink/stone.webp(떨어지는 블록·쌓인 더미·성벽 조각의 돌 겉면) | 1 | 12-25 이미 가진 12-24 ElevenLabs 이미지 생성(gpt-image 계열) 그림의 비석에서 돌결만 떼어 이어 붙이고 금과 먹 번짐은 코드로 그림(새로 생성한 그림 없음). 도구 tools/build-stone-v43.py | 생성 도구 약관 확인 필요(아래 3) | 필요 없음 |
| media/phase2-early(2~9스테이지의 큰 공격 조각) | 16 | 12-25 이미 가진 그림을 큰 먹 조각으로 다시 구움: 사용자의 스토리월드(m0 저장소) 그림 r1337·r1640·r1642·r1674 와 12-24 ElevenLabs 이미지 생성(gpt-image 계열) 4장. 심전도 선·글씨·채찍 자국 등은 코드로 그림(새로 생성한 그림 없음). 도구 tools/build-early-panels-v43.py | 생성 도구 약관 확인 필요(아래 3) | 필요 없음 |
| media/arcade-v43-ink/brush-kit.webp, hud | 7 | 12-24 코드로 만든 붓 자국·도장(tools/build-brush-kit-v43.py·build-hud-ink-v43.py) | 가능 | 필요 없음 |
| 무기 탄 7종 교체(media/arcade-v43 의 p1_syringe·p2_electrode·p3_casing·p5_ring·p7_sedan·p7_signal·skull·demon-hand) | 8 | 12-24 사용자의 HAPIL 가로판·StoryWorld 그림과 이 저장소의 media/phase2-v43 그림에서 오림(tools/cut-weapon-props-v43.py, 원천 media/weapon-v13) | 사용자 소유로 봄 | 필요 없음 |
| 톱니 탄 1종 교체(media/weapon-v13/cog.webp, media/arcade-v43/gear.webp) | 2 | 27-01-02 이 저장소의 risers/gear.webp 왼쪽 칸에서 오림(새로 생성한 그림 없음) | 사용자 소유로 봄 | 필요 없음 |
| media/arcade-v43-fx | 17 | 닷츠 이펙트 시트. 14장 QA_HOLD·2장 REVIEW 표기 | 사용자 11-15 "닷츠가 만든거야" → 기본 포함 | 필요 없음 |
| media/arcade-v43-laser | 29 | 이 프로젝트에서 만든 레이저 그림 | 가능 | 필요 없음 |
| media/bgm(배경음악 9곡) | 11 | 직접 작곡·렌더(tools/compose-bgm-v43-gugak.py). 악기 소리 일부는 Fluid R3 GM 사운드폰트 | 가능(CC BY 3.0) | **필요**: 시작 화면 아래 줄에 표기돼 있음 |
| media/fonts(hapil-serif-v43) | 2 | Noto Serif KR 부분 글꼴 | 가능(SIL OFL 1.1) | 라이선스 파일 함께 묶음(LICENSE-NotoSerifKR-OFL.txt) |
| media/sfx-v43/sfx.mp3 (효과음 34조각을 한 파일로) | 1 | 12-24 ElevenLabs 효과음 생성(text-to-sound) 24종에서 골라 다듬음. 도구 tools/build-sfx-v43.py | 생성 도구 약관 확인 필요(아래 3) |
| media/arcade-v43-ink/finish-ink.webp | 1 | 12-25 저장소의 붓 획 계산 코드로 그림(외부 그림·생성 도구 없음). 도구 tools/build-finish-ink-v43.py | 직접 제작 | 필요 없음 |
| media/arcade-v43-ink/burst-ink.webp | 1 | 1-1 저장소의 붓 획 계산 코드로 그림(외부 그림·생성 도구 없음). 도구 tools/build-big-burst-v43.py | 직접 제작 | 필요 없음 |
| media/arcade-v43-ink/stroke-ink.webp | 1 | 1-2 저장소의 붓 획 계산 코드로 그림(외부 그림·생성 도구 없음). 도구 tools/build-stroke-ink-v43.py |
| media/arcade-v43-ink/side-peaks.webp | 1 | 1-1 저장소의 산수 계산 코드로 그림(외부 그림·생성 도구 없음). 도구 tools/build-side-peaks-v43.py | 직접 제작 | 필요 없음 |
| media/arcade-v43-ink/foot-mist.webp | 1 | 1-3 저장소의 붓 구름 계산 코드로 그림(외부 그림·생성 도구 없음). 도구 tools/build-foot-mist-v43.py | 직접 제작 | 필요 없음 |
| media/arcade-v43-ink/floors/*.webp | 4 | 1-3 저장소에 이미 있던 같은 스테이지의 바닥 그림에서 길만 이어 붙임(새 그림 생성 없음). 도구 tools/open-floor-lanes-v43.py | 원본 바닥 그림과 같음 | 원본과 같음 |
| media/arcade-v43-ink/slab.webp | 1 | 1-1 저장소의 계산 코드로 그린 젖은 먹 결(외부 그림·생성 도구 없음). 도구 tools/build-ink-slab-v43.py | 직접 제작 | 필요 없음 |
| media/arcade-v43/p7_sedan.webp | 1 | 위 12-24 조각을 1-1 저장소의 계산 코드로 먹 덩이로 다시 칠함(외부 그림·생성 도구 없음). 도구 tools/ink-night-car-v43.py | 직접 제작 | 필요 없음 |
| media/arcade-v43 보스·중간보스 시트(manifest 의 hd:2) | 298 | 1-1 같은 원화를 두 배 크기로 다시 자름. 확대는 이 컴퓨터 안에서 Real-ESRGAN(BSD-3-Clause)으로 함. 새로 그린 그림 아님. 도구 tools/build-hd-art-v43.py | 원화의 권리를 그대로 따름 | 필요 없음(모델은 게임에 들어가지 않음) |
| 효과음 (녹음 조각을 받기 전·없는 소리) | - | 코드로 합성(src/audio-v37.js 등) | 가능 | 필요 없음 |
| src/janggu-bank-v43.js(장구·가야금 소리) | 1 | Fluid R3 GM 원음을 다듬음(tools/build-janggu-bank-v43.py) | 가능(CC BY 3.0) | 배경음악과 같은 줄로 이미 표기돼 있음 |
| media/gunner.webp | 1 | 기억사수 기본 그림. 사용자가 AI 로 만든 그림(사용자 12-20 "다ai로 만들었는데") | AI 도구 약관 확인(아래 3) | 필요 없음 |
| src/*.js, 문구 | 80 | 이 프로젝트 코드·사용자 서사 정본 | 가능 | - |

음악 크레딧(앱 시작 화면 `#arcade-credit`): "음악: 자체 작곡 · 악기 소리 Fluid R3 GM (Frank Wen, CC BY 3.0)". 원스토어 상품 설명 끝에도 한 줄 넣어도 된다(선택).

## 2. 닷츠 이펙트 보류분(QA_HOLD 14 + REVIEW 2)
fx-meteor, blood-spear, corpse-burst, infection, curse-brand, tentacles, poison-mist, cold-wave, ice-spikes, lightning, gravity-well, bone-spikes, rift, barrier(QA_HOLD), light-pillar, violet-blast(REVIEW).
- 지금: 사용자 결정(11-15)으로 출시 묶음에 **포함**. 닷츠 최종 판정 요청서 CX-0103AV 의 결과(`CX-0103AV_r1_result.json`)는 아직 받지 못했다.
- 빼고 출시하려면 Android Release 실행 때 `exclude_held` 를 켠다. 그림이 없으면 그 효과만 건너뛰고 게임은 돈다.
- 권리 면에서는 사용자 쪽 작업자가 만든 그림이라 외부 권리 문제는 아니다. 보류 표시는 품질 판정이다.

## 3. 출시 전에 사람이 확인할 것
1. ~~gunner.webp 출처~~ → 12-20 사용자 확인: 게임 그림은 모두 사용자가 AI 로 만든 것.
2. 그림을 만든 AI 도구(닷츠=GPT, 제미나이 등)의 상업 이용 조건(유료 판매 전 필수, 무료 출시에도 확인 권장). 계정 종류별 약관을 사용자가 확인.
3. 외부 게임(디아블로·동방 등) 그림·소리를 복사한 것은 없다(작업 규칙으로 금지, 패턴만 참고).
4. 이름 '합일'과 보스 이름이 다른 상표와 겹치지 않는지 KIPRIS(특허정보검색)에서 한 번 검색.
