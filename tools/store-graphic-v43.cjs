#!/usr/bin/env node
'use strict';
/* 원스토어 '그래픽 이미지'(1024×578)를 앱 아이콘·게임 글꼴·스토어 스크린샷으로 합성한다.
 * 먼저 tools/store-shots-v43.cjs 로 store/screens/*.jpg 를 만든 뒤 실행.
 * 사용: node tools/store-graphic-v43.cjs --base http://localhost:4420 --out store/feature-1024x578.png */
const path=require('path');
const arg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i<0?d:process.argv[i+1];};
const BASE=arg('base','http://localhost:4420'),OUT=path.resolve(arg('out','store/feature-1024x578.png'));
const html=`<!doctype html><html><head><meta charset="utf-8"><style>
@font-face{font-family:H;src:url(${BASE}/media/fonts/hapil-serif-v43.woff2)}
html,body{margin:0;width:1024px;height:578px;overflow:hidden;background:#f2e9d6}
.bg{position:absolute;inset:0;background:radial-gradient(80% 90% at 28% 50%,rgba(255,250,238,.9),rgba(226,214,190,.95) 70%,#cdbd9c)}
.icon{position:absolute;left:46px;top:74px;width:300px;height:300px;border-radius:44px;box-shadow:0 10px 30px rgba(40,30,20,.35)}
.t{position:absolute;left:50px;top:392px;font:700 92px/1 H,serif;color:#1e1a18;letter-spacing:.04em}
.seal{display:inline-block;margin-left:12px;font:700 34px/52px H,serif;width:52px;height:52px;text-align:center;color:#f2e9d6;background:#b23a2c;border-radius:4px;vertical-align:42px}
.s{position:absolute;left:54px;top:500px;font:600 25px/1.2 H,serif;color:#4a3d30;letter-spacing:.06em}
.shot{position:absolute;top:22px;height:534px;width:300px;object-fit:cover;object-position:50% 20%;border-radius:10px;border:3px solid #2a2118;box-shadow:0 8px 24px rgba(30,20,10,.4)}
</style></head><body><div class="bg"></div>
<img class="icon" src="${BASE}/media/icons/store-512.png">
<div class="t">합일<span class="seal">合</span></div>
<div class="s">수묵 탄막 슈팅 · 52 스테이지</div>
<img class="shot" style="left:404px;transform:rotate(-2deg)" src="${BASE}/store/screens/07-boss-final.jpg">
<img class="shot" style="left:708px;transform:rotate(1.5deg)" src="${BASE}/store/screens/06-boss-late.jpg">
</body></html>`;
(async()=>{
  const {chromium}=require('playwright');const b=await chromium.launch();
  const pg=await b.newPage({viewport:{width:1024,height:578},deviceScaleFactor:1});
  await pg.goto(BASE+'/index.html');await pg.setContent(html,{waitUntil:'networkidle'});await pg.evaluate(()=>document.fonts.ready);
  await pg.screenshot({path:OUT});await b.close();console.log(OUT);
})().catch(e=>{console.error(e);process.exit(1);});
