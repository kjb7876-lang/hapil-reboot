# 웹판(SNS 링크용) 배포 안내 — 2026-12-22

사용자 계획: 원스토어는 등급·등록용으로 내고, 전 세계에는 SNS(쇼츠·릴스·틱톡 등) 링크로 바로 여는 웹판을 뿌린다. 수익은 광고.

## 무엇이 준비됐나

| 항목 | 파일 | 상태 |
|---|---|---|
| 웹판 빌드 | `tools/build-web.cjs` → `dist-web/` | 완료. 앱 묶음과 같은 파일 + 웹 전용 층 |
| 첫 로딩 화면 | `web/boot-head.html`, `web/boot-body.html` | 완료. 코드가 오기 전 한지 바탕 로딩 막대, 덜 그려진 메뉴 안 보임 |
| 코드 압축 | build-web 안 terser | 완료(ink-v43.js 제외: 워커로 함수 글을 옮기는 구조) |
| 재방문 캐시 | `web/sw.js` | 완료. 두 번째 방문부터 코드·그림을 기기에서 읽음. 새 빌드마다 캐시 교체. 새 판이 퍼지는 동안 옛 파일이 섞여 굳지 않게 빌드 20분 뒤부터 담음 |
| 앱 안 브라우저 안내 | `web/boot-body.html` | 인스타그램·페이스북·틱톡·카카오톡·라인·네이버·X·스냅챗에서 열면 위쪽에 '브라우저로 열기' 띠(14초, 닫기 가능) |
| 광고 부활 | `src/arcade-v43.js` `revive`, `src/arcade-app-v43.js` | 쓰러진 순간 멈추고 "광고 보고 이 자리에서 부활" 제안 → 끝까지 보면 하트 1·필살 채움·탄 지움·무적 5초로 그 자리에서 이어 함. 판당 횟수는 `src/store-v43.js` `CONFIG.revivesPerRun`(지금 1) |
| 웹 광고 연결 | `src/store-web-v43.js` | 구글 H5 게임 광고(보상형·결과 화면 전면) + 애드센스 배너 띠. 광고 번호를 넣기 전에는 광고·부활 제안 모두 꺼짐 |
| 링크 미리보기 | `og.jpg`(1200×630) + og 메타 | 완료 |
| 호스팅 설정 | `_headers`, `robots.txt`, `ads.txt` | 완료(ads.txt 는 광고 번호가 있을 때만) |
| 안내 쪽 | `tools/build-web-pages.cjs`, `web/pages/`, `web/links.html` | 완료. `/guide/`(게임 안내), `/guide/bosses/`(52보스 공략), `/about/`(만든 곳) 한국어·영어, `/story/1~8/`(정본 전문, 한국어), `404.html`, `sitemap.xml`. 시작 화면 아래에 링크 한 줄(높이 720px 이하 세로 화면은 '설정·더 보기' 창 안, 원스토어 앱 안에서는 숨김) |
| 자동 배포 | `.github/workflows/web-deploy.yml` | main 에 병합되면 빌드. Cloudflare 설정을 넣으면 자동으로 올림 |

GitHub Pages(지금 주소)는 그대로 둔다. Pages 와 앱판에는 광고·부활 제안이 뜨지 않는다(대상이 'web' 일 때만).

## 첫 로딩 측정(헤드리스, 390×844 폰 크기, 압축 전송 서버)

| 망 | 전 | 후 |
|---|---|---|
| 느린 4G(1.6Mbps, 150ms) — 시작 단추가 눌릴 때까지 | 11.6초, 1.49MB | 9.6초, 1.22MB |
| 빠른 4G(9Mbps, 60ms) | 2.5초 | 2.3초 |

- 후에는 첫 0.5초 안에 로딩 화면이 뜬다(전에는 어두운 옛 메뉴가 몇 초 보였다가 먹 화풍으로 바뀌었음).
- Cloudflare 는 brotli 압축을 써서 실제로는 조금 더 줄어든다(미측정).
- 실제 휴대폰·실제 인스타그램/틱톡 앱 안에서는 아직 안 열어 봤다(사용자 기기 확인 필요).

## 호스팅: Cloudflare Pages 추천

- GitHub Pages 는 월 100GB 대역폭 제한, 사업용 호스팅 금지(docs.github.com).
- Cloudflare Pages 는 "All plans come with unlimited sites, seats, requests, and bandwidth"(cloudflare.com/products/pages). 무료 한도: 파일 2만 개, 파일 하나 25MiB(developers.cloudflare.com/pages/platform/limits). 웹판은 약 1,340개·84MB 로 들어간다(빌드가 넘으면 멈춤).
- itch.io 는 HTML5 묶음 파일 수 제한이 있어 지금 통짜(1,336개)로는 안 맞을 수 있다 → 1부만 담은 맛보기판을 따로 만들어 홍보용으로 쓰는 게 낫다(아직 안 만듦).

## 원스토어 웹 상품(AI 게임)

원스토어 안내: AI 게임은 Web 상품으로 등록하고, 원스토어 앱에서 돌려면 Web SDK 연동이 필요하다. 앱은 게임 주소를 iframe 으로 연다.

- `web/onestore.html`: 다른 페이지 안(iframe)에서 열렸을 때만 원스토어 H5 Game SDK v1.2.0(`https://h5sdk.onestore.net/lib/v1.2.0/onestore-h5-sdk.min.js`)을 부른다. SNS 로 바로 들어온 사람에게는 요청이 늘지 않는다.
- 순서: 이벤트 등록(pause·resume·exit·뒤로 가기) → `initializeAsync` → `setLoadingProgress`(로딩 막대와 같이) → 첫 화면 준비가 끝나면 `startGameAsync`.
- 원스토어 밖이면 SDK 가 `{err:'Platform Not Supported'}` 를 돌려주므로 아무것도 안 한다.
- 멈춤(배경 등) → 판 멈춤·소리 끔, 종료 → 즉시 중간 저장, 안드로이드 뒤로 가기 → 겹친 창 닫기 / 플레이 중이면 멈춤 / 메뉴면 한 단계 뒤로 / 시작 화면이면 원스토어 앱의 종료 확인 창.
- 광고(사용자 12-22 "광고있는데 왜 없다고함"): 원스토어 앱 안에서는 **원스토어 광고만** 쓴다. 쓰러졌을 때 부활 = 보상형(`showRewardedAsync`, 광고마다 새 requestId, 결과가 `rewarded` 일 때만 부활), 결과 화면 = 전면(`showInterstitialAsync`, 처음 4판·15분 없음, 3판에 한 번·8분 간격). 구글 광고와 배너는 원스토어 안에서 켜지 않는다.
- 지면 ID 는 빌드 변수 `ONESTORE_REWARD_PLACEMENT`, `ONESTORE_INTERSTITIAL_PLACEMENT` 로 넣는다(원스토어 개발자센터에서 보상형·전면 따로 발급). 비어 있으면 원스토어 광고도 꺼진다. 웹 상품 Web AID: OH01015691.
- 보상 확인: 원스토어 문서는 서버 확인(SSV) 또는 getRewardStatusAsync 를 30초까지 기다린 뒤 주라고 권한다. 이 게임은 서버가 없고 보상이 그 판 안의 부활뿐이라, 쓰러진 화면에서 30초를 기다리게 하지 않고 `rewarded` 결과로 바로 부활시킨다(위조해도 얻는 것이 한 판 부활뿐).
- 호스팅 헤더: `Content-Security-Policy: frame-ancestors 'self' https://*.onestore.co.kr https://*.onestore.net`, X-Frame-Options 없음(원스토어 Web SDK '02. 사전준비' 권장안). 다른 포털이 이 주소를 iframe 으로 띄워야 하면 `tools/build-web.cjs` 의 그 줄에 도메인을 더한다.
- 실행 URL 은 **주소 끝이 `/` 인 첫 주소**로 넣는다(예: `https://hapil.pages.dev/`). `/index.html` 로 넣으면 Cloudflare 가 `/` 로 넘기는(리다이렉트) 응답을 줘서 "HTTP 200" 조건에 걸릴 수 있다.
- 시험(원스토어 문서 07): 원스토어 콘솔 Web 상품 기본정보에 시험 URL 등록 → 시험 ID 등록 → 그 ID 로 원스토어 앱 로그인 → MY > 이용안내 > 웹게임 테스트에서 실행.
- 검증: 가짜 SDK 로 iframe 안 동작(초기화·로딩 100·시작·뒤로 가기·종료 저장, 광고 꺼짐)과 일반 브라우저에서 SDK 요청 0건을 헤드리스로 확인. 실제 원스토어 앱 안 실행은 미검증.

## 사용자가 할 일(Windows PC, 쉬운 순서)

설치할 프로그램은 없다. 브라우저로만 한다.

1. **Cloudflare 가입**: https://dash.cloudflare.com/sign-up (무료).
2. **GitHub 저장소 연결**: Cloudflare 왼쪽 메뉴 Workers & Pages → Create → Pages 탭 → "Connect to Git" → GitHub 로그인 → `hapil-reboot` 저장소 선택.
3. **빌드 설정** 화면에 이렇게 넣는다.
   - Project name: `hapil` (주소가 `https://hapil.pages.dev/` 가 된다. 이미 있으면 다른 이름)
   - Production branch: `main`
   - Framework preset: None
   - Build command: `npm install --no-save --no-package-lock --ignore-scripts terser@5.39.0 && node tools/build-web.cjs dist-web`
   - Build output directory: `dist-web`
   - Environment variables: `SKIP_DEPENDENCY_INSTALL` = `1`, `WEB_SITE_URL` = `https://hapil.pages.dev` (2번에서 정한 주소)
   - 원스토어 광고 지면 ID 를 받으면 여기에 `ONESTORE_REWARD_PLACEMENT`(보상형), `ONESTORE_INTERSTITIAL_PLACEMENT`(전면)를 더하고 다시 배포(Deployments → Retry). 광고 지면을 넣으면 웹판 개인정보처리방침의 '광고 없음' 문장이 원스토어 광고 안내로 바뀐다.
4. Save and Deploy → 몇 분 뒤 주소가 열리면 끝. 이후 main 에 병합될 때마다 자동으로 새로 올라간다.
5. **원스토어 등록**: 실행 URL 칸에 `https://hapil.pages.dev/` (끝에 `/`). 개인정보처리방침 주소는 `https://hapil.pages.dev/privacy.html`. 등록 문구의 광고 항목은 '있음(보상형·전면)'.
6. (광고 전) **자체 도메인**: Cloudflare 에서 도메인을 사서 Pages 프로젝트 → Custom domains 에 연결하고, 환경 변수 `WEB_SITE_URL` 을 새 주소로 바꿔 다시 배포한다. `https://hapil.pages.dev/` 는 도메인을 연결한 뒤에도 계속 열리므로 **원스토어 실행 URL 은 그대로 둔다**(바꾸면 재검증). pages.dev 를 새 도메인으로 넘기는 설정(리다이렉트)은 하지 않는다. 저장 기록은 주소마다 따로이므로 SNS 에 뿌릴 주소를 먼저 정한다.
7. (나중) **광고**: 아래 '구글 광고 켜는 순서'.
8. (광고 전) **등급**: 원스토어 등급이 한국 웹 배포에도 통하는지 게임물관리위원회에 문의.

GitHub Actions 로 올리는 방법(`.github/workflows/web-deploy.yml`, Secrets `CLOUDFLARE_API_TOKEN`·`CLOUDFLARE_ACCOUNT_ID`, Variables `CF_PAGES_PROJECT`·`WEB_SITE_URL`)도 있지만, 위의 Git 연결이 더 쉽다. 둘 중 하나만 쓴다. Actions 쪽은 설정이 없으면 빌드 결과(dist-web)만 남기고 올리지 않는다.

## 구글 광고 켜는 순서(12-22 조사)

- 무료 주소로 되나: `pages.dev` 는 공용 접미사 목록(publicsuffix.org)에 있어 `hapil.pages.dev` 를 애드센스 사이트로 **추가할 수는 있다**(support.google.com/adsense/answer/12170421). 승인 여부에 대한 공개 기준은 없다. 자체 도메인을 쓰면 그 아래 하위 주소(다음 게임)는 따로 심사받지 않는다.
- 승인 기준: 방문자에게 쓸모 있는 고유한 글과 알아보기 쉬운 메뉴(answer/7299563). 게임 화면 하나뿐이던 것을 안내 쪽으로 채웠다.
- H5 게임 광고(부활·전면)는 애드센스 승인 뒤 따로 신청한다(adsense.google.com/start/h5-beta). 통과 보장 없음. 통과 전에는 광고가 오지 않아 부활 제안도 뜨지 않는다.

1. 애드센스 가입(계정은 한 사람에 하나. 개인/사업자 종류는 나중에 못 바꾼다: answer/9729, answer/10163).
2. 환경 변수 `ADSENSE_CLIENT` = `ca-pub-…` 를 넣고 다시 배포 → `/ads.txt` 와 모든 쪽의 `google-adsense-account` 표시가 생긴다.
3. 애드센스에서 ads.txt 또는 메타 태그로 확인 → 검토 요청(보통 며칠, 길면 2~4주: answer/9130110).
4. **자동 광고(Auto ads)는 끈 채로 둔다.** 켜면 구글이 게임 화면 안에도 광고를 끼워 넣는다.
5. 승인되면: 유럽 동의 메시지(개인 정보 보호 및 메시지) 만들기(answer/13554116), H5 게임 광고 신청, 디스플레이 광고 단위 하나 → `ADSENSE_PAGE_SLOT`(게임 안내·보스 공략에 한 칸씩, 이야기 쪽에는 없음).
6. H5 승인 뒤 `ADSENSE_TEST` = `on` 으로 확인하고 지운다.

`ADSENSE_BANNER_SLOT`(게임 메뉴 배너)은 처음에 비워 둔다: 구글은 게임 화면에서 디스플레이 광고를 150px 이상 떼거나 게임이 있는 쪽에서는 빼라고 권한다(answer/2768340). 메뉴 배너는 게임과 같은 쪽이라 정책 지적 위험이 있다.

## 직접 빌드해 보기

```
npm install --no-save --no-package-lock terser@5.39.0
node tools/build-web.cjs dist-web --site-url=https://hapil.pages.dev
# 광고 시험: --ads-client=ca-pub-… --ads-test [--ads-page-slot=…] [--ads-banner-slot=… --ads-banner=menu]
```

## 광고 위치 원칙

- 플레이 중 전면광고 없음. 전면은 결과 화면에서만, 처음 4판·첫 15분 없음, 3판에 한 번·8분 간격(`CONFIG.interstitial`) + 구글 자체 빈도 제한.
- 보상형은 사용자가 누를 때만: 쓰러졌을 때 부활(판당 1회), 결과 화면 "하트 하나 더 들고 다시".
- 배너: 메뉴·결과 화면에만(`menu`, 사용자 12-22 결정). 플레이·부활 제안·이야기 화면에는 없음. `play` 값은 남아 있지만 쓰지 않는다.
