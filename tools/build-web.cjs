#!/usr/bin/env node
'use strict';
/* SNS 링크용 웹 배포판(2026-12-22, 사용자 "원스토어만 등록해서 … itch.io나 그냥 웹버전 링크로 전세계에 뿌릴생각", "sns이용해서 링크로바로 접속하는 방식").
 * 앱 묶음(tools/build-app-www.cjs)과 같은 파일을 모은 뒤 웹판에만 필요한 것을 더한다. 저장소 원본(arcade.html 등)은 바꾸지 않는다.
 *  - 첫 화면: 한지 바탕 로딩 화면을 HTML 안에 넣어 코드가 오기 전에 바로 그린다(web/boot-*.html). 앱 안 브라우저(인스타·틱톡 등) 안내 띠.
 *  - 코드 압축: terser(있으면). ink-v43.js 는 함수 글을 워커로 옮기는 구조라 압축하지 않는다.
 *  - 재방문 캐시: 서비스 워커(web/sw.js).
 *  - 광고: --ads-client=ca-pub-… 를 주면 구글 H5 게임 광고(src/store-web-v43.js)를 켜고 ads.txt 를 만든다. 없으면 광고 없는 웹판.
 *  - 링크 미리보기: og:image 등(--site-url=https://… 가 있으면 절대 주소).
 *  - 안내 쪽(게임 안내·보스 공략·이야기·만든 곳)·404·사이트맵: tools/build-web-pages.cjs. 시작 화면 아래에 링크 한 줄(web/links.html, 다른 페이지 안에서 열리면 숨김).
 *  - 호스팅 설정: Cloudflare Pages/Netlify 가 읽는 _headers(캐시·보안), robots.txt.
 *  - 원스토어 웹 상품(AI 게임): 원스토어 앱의 iframe 안에서만 원스토어 Web SDK 를 불러 로딩·시작·멈춤·뒤로 가기·종료를 잇는다(web/onestore.html).
 * 사용: node tools/build-web.cjs [출력 폴더, 기본 dist-web] [--onestore-sdk=v1.2.0|off] [--site-url=https://…] [--ads-client=ca-pub-…] [--ads-banner-slot=123…]
 *        [--ads-banner=menu|play|off] [--ads-page-slot=123…] [--ads-test] [--no-minify]
 */
const fs=require('fs'),path=require('path'),cp=require('child_process'),crypto=require('crypto');
const root=path.join(__dirname,'..');
// 인자가 없으면 같은 뜻의 환경 변수를 읽는다(Cloudflare Pages 'Git 연결' 빌드 화면에서 변수만 넣으면 되게): WEB_SITE_URL, ADSENSE_CLIENT, ADSENSE_BANNER_SLOT, ADSENSE_BANNER, ADSENSE_PAGE_SLOT(안내 쪽 광고 한 칸), ADSENSE_TEST=on, ONESTORE_SDK,
// ONESTORE_REWARD_PLACEMENT, ONESTORE_INTERSTITIAL_PLACEMENT(원스토어 개발자센터에서 받은 광고 지면 ID)
const ENV={'site-url':'WEB_SITE_URL','ads-client':'ADSENSE_CLIENT','ads-banner-slot':'ADSENSE_BANNER_SLOT','ads-banner':'ADSENSE_BANNER','ads-page-slot':'ADSENSE_PAGE_SLOT','onestore-sdk':'ONESTORE_SDK','onestore-reward':'ONESTORE_REWARD_PLACEMENT','onestore-interstitial':'ONESTORE_INTERSTITIAL_PLACEMENT'};
const args=process.argv.slice(2),opt=k=>{const a=args.find(x=>x.startsWith('--'+k+'='));return a?a.slice(k.length+3):(ENV[k]&&process.env[ENV[k]]||'').trim();},flag=k=>args.includes('--'+k)||(k==='ads-test'&&process.env.ADSENSE_TEST==='on');
const outArg=args.find(a=>!a.startsWith('--')),out=outArg?path.resolve(process.cwd(),outArg):path.join(root,'dist-web');
const siteUrl=opt('site-url').replace(/\/+$/,''),client=opt('ads-client').replace(/^pub-/,'ca-pub-'),bannerSlot=opt('ads-banner-slot'),banner=opt('ads-banner')||'menu',pageSlot=opt('ads-page-slot'),adsTest=flag('ads-test');
if(siteUrl&&!/^https:\/\/[^\s"'<>]+$/.test(siteUrl))throw new Error('--site-url must be https://…');
// 애드센스 계정 화면은 번호를 pub-… 로 보여 주므로 그대로 넣어도 받는다
if(client&&!/^ca-pub-\d{6,}$/.test(client))throw new Error('--ads-client must look like ca-pub-1234567890123456');
if(bannerSlot&&!/^\d{5,}$/.test(bannerSlot))throw new Error('--ads-banner-slot must be the numeric ad unit id');
if(pageSlot&&!/^\d{5,}$/.test(pageSlot))throw new Error('--ads-page-slot must be the numeric ad unit id');
if(!['menu','play','off'].includes(banner))throw new Error('--ads-banner must be menu, play or off');
const osReward=opt('onestore-reward'),osInter=opt('onestore-interstitial');
for(const v of [osReward,osInter])if(v&&!/^[A-Za-z0-9_.:-]{3,80}$/.test(v))throw new Error('ONE store placement id has unexpected characters: '+v);

// 1) 앱 묶음과 같은 파일(store=none: 광고 SDK·결제 없음, 개발자 버튼 숨김)
cp.execFileSync(process.execPath,[path.join(__dirname,'build-app-www.cjs'),out,'--store=none'],{stdio:['ignore','ignore','inherit']});
const W=rel=>path.join(out,rel);
let html=fs.readFileSync(W('index.html'),'utf8');
const ver=(html.match(/src\/store-v43\.js\?v=([^"]+)"/)||[])[1];if(!ver)throw new Error('store-v43.js tag not found');
const build=crypto.createHash('sha256').update(html+Date.now()).digest('hex').slice(0,10);

// 2) 웹판 광고 층: store-v43.js 바로 뒤
fs.copyFileSync(path.join(root,'src/store-web-v43.js'),W('src/store-web-v43.js'));
const ads={client:client||'',test:adsTest,banner:banner,bannerSlot:bannerSlot||''};
const storeTag=`<script src="src/store-v43.js?v=${ver}"></script>`;if(!html.includes(storeTag))throw new Error('store-v43 tag shape changed');
html=html.replace(storeTag,`<script>window.HAPIL_STORE_TARGET='web';window.HAPIL_WEB_ADS=${JSON.stringify(ads)};window.HAPIL_ONESTORE_ADS=${JSON.stringify({rewarded:osReward,interstitial:osInter})};</script>\n  ${storeTag}\n  <script src="src/store-web-v43.js?v=${ver}"></script>`);

// 3) 첫 화면 로딩 화면·앱 안 브라우저 안내
const total=[...html.matchAll(/<script src="src\//g)].length;
const head=fs.readFileSync(path.join(root,'web/boot-head.html'),'utf8').replace(/url\("web-boot-logo-(ko|latin)\.webp"\)/g,(m,v)=>'url("data:image/webp;base64,'+fs.readFileSync(path.join(root,`web/boot-logo-${v}.webp`)).toString('base64')+'")'),body=fs.readFileSync(path.join(root,'web/boot-body.html'),'utf8').replace(/__TOTAL__/g,String(total)); // 로고를 HTML 안에 넣어 첫 그림과 함께 바로 보이게(각 12KB)
if(!html.includes('</head>')||!/<body[^>]*>/.test(html))throw new Error('head/body not found');
html=html.replace('</head>',head+'</head>').replace(/<body([^>]*)>/,m=>m+'\n'+body);
// 원스토어 앱 안(iframe)에서 열릴 때만 원스토어 Web SDK 를 붙인다(web/onestore.html). --onestore-sdk=off 로 뺄 수 있다.
const osVer=opt('onestore-sdk')||'v1.2.0';
if(osVer!=='off'){if(!/^v\d+\.\d+\.\d+$/.test(osVer))throw new Error('--onestore-sdk must look like v1.2.0 or off');
  html=html.replace('</head>',fs.readFileSync(path.join(root,'web/onestore.html'),'utf8').replace(/__OS_VER__/g,osVer)+'</head>');}

// 4) 링크 미리보기(SNS)·서비스 워커 등록
fs.copyFileSync(path.join(root,'web/og-1200x630.jpg'),W('og.jpg'));
const abs=p=>siteUrl?siteUrl+'/'+p:p;
const meta=[`<meta property="og:type" content="website">`,`<meta property="og:title" content="합일 HAPIL — 수묵 탄막 슈팅">`,
  `<meta property="og:description" content="설치 없이 바로. 52스테이지 세로 탄막 슈팅 · Ink-wash bullet-hell, play in your browser.">`,
  `<meta property="og:image" content="${abs('og.jpg')}">`,`<meta property="og:image:width" content="1200">`,`<meta property="og:image:height" content="630">`,
  `<meta name="twitter:card" content="summary_large_image">`].concat(siteUrl?[`<meta property="og:url" content="${siteUrl}/">`,`<link rel="canonical" href="${siteUrl}/">`]:[]);
if(client)meta.push(`<meta name="google-adsense-account" content="${client}">`); // 애드센스가 사이트 주인을 확인하는 표시
html=html.replace('</head>','  '+meta.join('\n  ')+'\n</head>');
// 시작 화면 아래 안내 링크 한 줄(#arcade-title 의 마지막 자식). 원스토어 앱 안(iframe)에서는 보이지 않는다.
{const links=fs.readFileSync(path.join(root,'web/links.html'),'utf8'),at=/(<p class="note" id="arcade-privacy-line">[\s\S]*?<\/p>\n)/;if(!at.test(html))throw new Error('title privacy line not found');html=html.replace(at,m=>m+links);}
fs.writeFileSync(W('sw.js'),fs.readFileSync(path.join(root,'web/sw.js'),'utf8').replace('__BUILD__',build).replace('__SETTLE__',String(Date.now()+20*60e3)));
html=html.replace('</body>',`<script>if('serviceWorker' in navigator&&location.protocol==='https:'&&!/[?&]nosw=1/.test(location.search))addEventListener('load',function(){navigator.serviceWorker.register('sw.js').catch(function(){});});</script>\n</body>`);
fs.writeFileSync(W('index.html'),html);
// 바로가기(홈 화면에 추가)는 웹판 첫 화면에서 시작
const man=JSON.parse(fs.readFileSync(W('manifest.webmanifest'),'utf8'));man.start_url='./';man.background_color='#f2e9d6';fs.writeFileSync(W('manifest.webmanifest'),JSON.stringify(man,null,2));

// 5) 코드 압축(ink-v43.js 제외)
let minified=0,saved=0;
if(!flag('no-minify')){
  let terser=null;try{terser=require('terser');}catch(e){console.warn('terser not installed: skipping minify (npm install --no-save terser)');}
  if(terser){const skip=new Set(['ink-v43.js']);const files=[];(function walk(d){for(const f of fs.readdirSync(d)){const p=path.join(d,f);if(fs.statSync(p).isDirectory())walk(p);else if(f.endsWith('.js')&&!skip.has(f))files.push(p);}})(W('src'));
    const jobs=files.map(async f=>{const src=fs.readFileSync(f,'utf8');const r=await terser.minify(src,{ecma:2020,compress:{passes:1},mangle:true,format:{comments:false}});if(r.code&&r.code.length<src.length){fs.writeFileSync(f,r.code);minified++;saved+=src.length-r.code.length;}});
    Promise.all(jobs).then(finish,e=>{console.error(e);process.exit(1);});}else finish();
}else finish();

function finish(){
  // 6) 호스팅 설정
  fs.writeFileSync(W('_headers'),[
    // 원스토어 앱은 게임을 iframe 으로 연다: X-Frame-Options 를 두지 않고 frame-ancestors 에 원스토어 도메인을 넣는다(원스토어 Web SDK 02. 사전준비).
    // 다른 사이트(예: 게임 포털)가 이 주소를 iframe 으로 열어야 하면 여기에 그 도메인을 더한다.
    '/*',"  Content-Security-Policy: frame-ancestors 'self' https://*.onestore.co.kr https://*.onestore.net",'  X-Content-Type-Options: nosniff','  Referrer-Policy: strict-origin-when-cross-origin','  Permissions-Policy: camera=(), microphone=(), geolocation=()',
    '/','  Cache-Control: no-cache','/index.html','  Cache-Control: no-cache','/sw.js','  Cache-Control: no-cache',
    // 오래 담아 두는 일은 sw.js 가 맡는다. 여기서 1년을 주면 새 판이 퍼지는 1분 사이에 받은 옛 파일이 새 ?v= 주소로 굳는다. SETTLE(20분)보다 짧아야 한다.
    '/src/*','  Cache-Control: public, max-age=600',
    '/media/*','  Cache-Control: public, max-age=86400, stale-while-revalidate=604800',''].join('\n'));
  const pages=require('./build-web-pages.cjs')(out,{siteUrl,client,pageSlot});
  fs.writeFileSync(W('robots.txt'),'User-agent: *\nAllow: /\nDisallow: /docs/\n'+(siteUrl?`\nSitemap: ${siteUrl}/sitemap.xml\n`:'')); // /docs/ 의 정본 글 파일은 게임 안에서만 연다(이야기 쪽과 겹친다)
  if(client||osReward||osInter)patchPrivacy(!!client,!!(osReward||osInter));
  if(client)fs.writeFileSync(W('ads.txt'),`google.com, ${client.replace(/^ca-/,'')}, DIRECT, f08c47fec0942fa0\n`);
  let bytes=0,files=0,big=[];(function walk(d){for(const f of fs.readdirSync(d)){const p=path.join(d,f),st=fs.statSync(p);if(st.isDirectory())walk(p);else{bytes+=st.size;files++;if(st.size>25*1024*1024)big.push(p);}}})(out);
  if(big.length)throw new Error('files over 25 MiB (Cloudflare Pages limit): '+big.join(', '));
  if(files>20000)throw new Error('more than 20,000 files (Cloudflare Pages free limit): '+files);
  console.log(`web build ${build}: ${files} files, ${pages} guide pages, ${(bytes/1048576).toFixed(1)} MB → ${path.relative(root,out)||out} · minified ${minified} js (−${(saved/1048576).toFixed(2)} MB) · google ads ${client?(adsTest?'TEST ':'')+client+' banner='+banner:'off'} · onestore ads ${osReward||osInter?'reward='+(osReward||'-')+' interstitial='+(osInter||'-'):'off'}`);
}
/* 광고를 켠 웹판은 개인정보처리방침의 '광고 없음' 문장을 실제로 쓰는 광고(원스토어·구글)에 맞게 바꾼다(시행일 = 빌드 날짜).
   한국어·영어만 새로 쓴다(다른 언어 화면에서는 이 문단이 한국어 원문으로 보인다). 출시 전에 문구를 직접 확인할 것(docs/release/WEB-DEPLOY.md). */
function patchPrivacy(google,onestore){
  const f=W('privacy.html');let p=fs.readFileSync(f,'utf8');const today=new Date().toISOString().slice(0,10);
  const who=[onestore&&'원스토어',google&&'Google'].filter(Boolean).join('·'),whoEn=[onestore&&'ONE store',google&&'Google'].filter(Boolean).join(' and ');
  const ko=[],en=[];
  if(onestore){ko.push('원스토어 앱 안에서 실행할 때는 원스토어 주식회사의 웹게임 광고(보상형·전면)를 보여 줍니다. 광고를 고르고 보여 주기 위해 원스토어와 그 광고 협력사가 광고 식별자 등 기기 정보를 처리할 수 있으며, 그 처리는 원스토어의 개인정보처리방침을 따릅니다.');
    en.push('Inside the ONE store app, the game shows ONE store web-game ads (rewarded and interstitial). To choose and show ads, ONE store and its ad partners may process device information such as the advertising ID under ONE store\'s privacy policy.');}
  if(google){ko.push('웹 브라우저에서는 Google(애드센스·H5 게임 광고)의 광고를 보여 줍니다. Google과 그 협력사는 쿠키 등으로 이 사이트와 다른 사이트 방문 정보를 읽어 광고를 고르고 효과를 잴 수 있습니다. 맞춤 광고는 https://adssettings.google.com 에서 끌 수 있고, Google의 정보 이용은 https://policies.google.com/technologies/partner-sites 에 있습니다.');
    en.push('In a web browser, the game shows ads from Google (AdSense, H5 Games Ads). Google and its partners may use cookies to read visits to this and other sites to choose ads and measure them. You can turn off personalised ads at https://adssettings.google.com. See https://policies.google.com/technologies/partner-sites.');}
  ko.push('광고를 보고 부활하거나 하트를 더 받는 것은 이용자가 고를 때만이며, 게임 진행 기록은 광고 사업자에게 보내지 않습니다.');en.push('Watching an ad to revive or get an extra heart is always your choice, and your game progress is never sent to ad providers.');
  const swaps=[
    ['웹 버전과 현재 안드로이드 앱에는 분석 도구와 광고가 없습니다.',`분석 도구는 없습니다. 이 웹 게임에는 ${who} 광고가 있습니다(3항). / There are no analytics tools. This web game shows ${whoEn} ads (section 3).`],
    ['광고: 현재 버전에는 광고가 없습니다. 나중에 업데이트로 광고를 넣게 되면, 그 업데이트를 내기 전에 광고 사업자와 수집되는 정보(광고 식별자 등)를 이 방침에 먼저 적고 시행일을 바꿉니다.','광고: '+ko.join(' ')+' / Ads: '+en.join(' ')],
    ['The web version and the current Android app contain no analytics tools or ads.',`There are no analytics tools. This web game shows ${whoEn} ads (section 3).`],
    ['Ads: The current version contains no ads. If a later update adds ads, before releasing that update we will list the ad provider and the information it collects (such as the advertising ID) in this policy and update the effective date.','Ads: '+en.join(' ')]];
  for(const [a,b] of swaps){if(!p.includes(a))throw new Error('privacy text changed: '+a.slice(0,30));p=p.replace(a,b);}
  p=p.replace(/시행일: \d{4}-\d{2}-\d{2}/,'시행일: '+today).replace(/Effective: \d{4}-\d{2}-\d{2}/,'Effective: '+today);
  fs.writeFileSync(f,p);
}
