# 원스토어 한국 테스트 → 구글플레이 출시 준비 (2026-12-11)

순서: 원스토어(베타게임존, 한국·안드로이드 전용) → 스토브(PC 윈도우판, 나중) → D-U-N-S 발급 뒤 구글플레이(광고 + 광고 제거 결제).

## 1. 서명 키 (한 번만, 내 PC에서)
원스토어 문서: 타 마켓이나 원스토어가 만든 키가 아니라 **직접 만든 키**여야 다른 마켓과 같은 앱으로 업데이트가 이어진다.
그래서 키를 내가 만들고, 원스토어와 구글플레이 양쪽에 같은 키를 쓴다.

1. `bash tools/make-upload-key.sh` → `~/hapil-release-keys/hapil-upload.jks` 와 `.jks.b64` 생성. 비밀번호는 keytool 이 묻는다.
2. 키 파일·비밀번호를 비공개 클라우드와 USB 에 따로 백업. **저장소에 절대 넣지 않는다**(.gitignore 로 막아 둠, 이 저장소는 공개).
3. GitHub → Settings → Secrets and variables → Actions 에 4개 입력:
   `HAPIL_UPLOAD_KEYSTORE_B64`, `HAPIL_KEYSTORE_PASSWORD`, `HAPIL_KEY_ALIAS`(=hapil-upload), `HAPIL_KEY_PASSWORD`.

## 2. 출시 빌드
Actions → **Android Release** → Run workflow (version_code 는 올릴 때마다 증가).
결과물: `…-onestore.apk`(서명 APK), `…-play.aab`(구글플레이용). 서명 인증서 SHA-256 이 로그에 찍힌다.
내 PC에서 하려면 `app/android/keystore.properties`(깃 무시)에 storeFile/storePassword/keyAlias/keyPassword 를 적고 `./gradlew assembleRelease bundleRelease`.

## 3. 원스토어 등록 (사용자가 직접)
- 개발자 회원가입: 회원구분 **개인사업자** → 상호·영문상호·사업자번호·사업장 주소·담당자. 가입 뒤 [계정 설정 > 회원정보 > 세금 정보] 등록.
- 앱 등록: OS **Android**, 패키지명 `kr.hapil.arcade`(등록 뒤 못 바꿈), 출시 형태 **베타게임존**(한국·Android 만).
- 바이너리: APK 로 등록. 서명 키 옵션은 **앱 서명 사용 안 함 → 서명한 APK 등록**이 가장 단순하다(같은 키를 구글에도 씀). 한 번 AAB 로 바꾸면 APK 로 못 돌아간다.
- 등급: IARC 콘텐츠 평가 설문. 이 ID 는 다른 스토어에서도 쓸 수 있다.
- 수수료(국내): 원스토어 결제 20%, 월 매출 USD 5,000 이하 개발자는 50% 감면.

## 3-1. 원애드맥스 광고 (2026-12-16, 원스토어판은 광고만·결제 꺼짐)
- 회원가입·약관 동의·매체 등록은 사용자가 직접: 원애드맥스 공식 홈페이지 가입 → 콘솔 **매체 관리 > + 신규 매체 등록**(아직 원스토어에 없는 앱은 직접 입력, 패키지 `kr.hapil.arcade`) → **매체 키(앱 키)**.
- **플레이스먼트 관리 > + 앱 플레이스먼트** 를 두 개 만든다: **보상형 동영상**(게임오버 화면 "광고 보고 하트 하나 더 들고 다시") 하나, **전면(인터스티셜)** 하나. 배너는 쓰지 않는다(탄막 화면을 가리지 않게).
- 값 넣는 곳: GitHub 저장소 Settings → Secrets and variables → Actions → **Variables** 에 `HAPIL_ONEADMAX_APP_KEY`, `HAPIL_ONEADMAX_INTERSTITIAL_ID`, `HAPIL_ONEADMAX_REWARDED_ID`. 내 PC 빌드는 `app/android/oneadmax.properties`(깃 무시)에 `appKey=`, `interstitialId=`, `rewardedId=`. 비어 있으면 광고 없이 빌드된다.
- 출시 빌드: Android Release 의 store 입력을 **onestore**(기본값)로.
- 광고 간격과 결제 스위치는 `src/store-v43.js` 맨 위 `CONFIG` 한 곳: 전면광고는 4판 지나서부터, 3판마다, 8분 이상 간격, 설치 뒤 15분은 안 나옴, 보스전·플레이 중엔 안 나옴(결과 화면에서만). 보상형을 본 뒤 8분은 전면광고 쉼. 광고 제거를 팔 때는 `CONFIG.billing.onestore` 를 true 로 바꾸고 결제 플러그인을 붙이면 된다.
- 실기기 시험: 원스토어 앱이 깔린 안드로이드 폰에서. 원애드맥스 문서에 시험용 플레이스먼트 ID 는 없어 콘솔에서 만든 ID 로 시험한다(광고를 너무 자주 불러오면 차단될 수 있다고 문서에 적혀 있어, 실패하면 1분부터 최대 15분까지 간격을 늘려 다시 불러온다).
- 웹판(GitHub Pages)에는 광고가 없다.

## 4. 구글플레이 (D-U-N-S 뒤)
- Play App Signing 에서 **"Java 키 저장소에서 키 내보내고 업로드"(PEPK)** 를 골라 1번 키를 앱 서명 키로 올린다 → 원스토어판과 서명이 같아진다.
- 광고 제거는 구글 결제(Play Billing) 필수. 애드몹은 원스토어를 지원 스토어로 보지 않아 원스토어판에선 제한 게재 → 애드몹은 플레이판에만.
- Android 13+ 타깃: 광고 ID 권한(AD_ID) 선언(GMA SDK 20.4.0+ 는 자동). Data safety 에 '기기 ID - 광고' 기재.

## 5. 남은 일 체크리스트
- [ ] 임시 그림 교체: stage 40·52 보스(chief_swarm, cultist_awake). 보류(QA_HOLD) 14개는 `exclude_held` 로 뺄 수 있음.
- [ ] 실제 휴대폰에서 탄 600개 이상 장면 프레임 확인.
- [ ] privacy.html: 운영자(몽세기록소)·연락 이메일 추가. 원애드맥스 광고 항목(광고 ID 등 수집 주체, 광고 ID 재설정)은 12-16에 넣음 → 사용자 검토, 국외 이전 여부는 원애드맥스 약관 보고 확인.
- [ ] 스토어 그림: 아이콘 512(있음), 스크린샷, 구글용 1024×500 그래픽.
- [ ] 닷츠 그림 도구 상업 이용 조건 확인.
- [ ] 저장소 공개 여부(유료 판매 전 비공개 검토).
