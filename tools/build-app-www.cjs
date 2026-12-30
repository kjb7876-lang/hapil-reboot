#!/usr/bin/env node
'use strict';
/* 앱 포장용 폴더(app/www)를 만든다. 세로판(arcade.html)이 실제로 쓰는 파일만 모은다(약 84MB, 2026-12-11).
 * - arcade.html → www/index.html, 화면이 싣는 src/*.js, media/arcade-v43*·bgm·gunner. 예전 media/music.mp3 은 bgm/field.mp3 과 같은 곡이라 묶음에서 뺐다.
 * - 출시 빌드라 개발자 모드 버튼을 숨긴다(DEV_VISIBLE=false). 저장소 원본은 바꾸지 않는다.
 * - 닷츠 QA_HOLD 그림은 기본 포함(사용자 확인 11-15). 빼야 하면 --exclude-held.
 * - 앱 아이콘은 tools/build-app-icons.py 가 원본 한 장에서 만든다(웹·안드로이드·iOS).
 * 사용: node tools/build-app-www.cjs [출력 폴더, 기본 app/www] [--exclude-held] [--store=none|onestore|play] */
const fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..'),outArg=process.argv.slice(2).find(a=>!a.startsWith('--')),out=outArg?path.resolve(process.cwd(),outArg):path.join(root,'app/www'); // 인자는 지금 폴더 기준
const MEDIA=['media/arcade-v43','media/arcade-v43-party','media/arcade-v43-fx','media/arcade-v43-laser','media/arcade-v43-hero','media/arcade-v43-heroes','media/arcade-v43-cutin','media/arcade-v43-ink','media/arcade-v43-hue','media/sfx-v43','media/phase2-v43','media/phase2-extra','media/phase2-p1','media/phase2-early','media/phase2-late','media/phase2-far','media/phase2-last','media/phase2-rest','media/phase2-sheets','media/fonts','media/gunner.webp'];
function copy(rel){const from=path.join(root,rel),to=path.join(out,rel);const st=fs.statSync(from);
  if(st.isDirectory()){for(const f of fs.readdirSync(from))copy(path.join(rel,f));return;}
  fs.mkdirSync(path.dirname(to),{recursive:true});fs.copyFileSync(from,to);bytes+=st.size;files++;}
let bytes=0,files=0;
fs.rmSync(out,{recursive:true,force:true});fs.mkdirSync(out,{recursive:true});
const html=fs.readFileSync(path.join(root,'arcade.html'),'utf8');
const scripts=[...html.matchAll(/<script src="([^"?]+)/g)].map(m=>m[1]);
if(!scripts.includes('src/arcade-app-v43.js'))throw new Error('arcade.html does not load src/arcade-app-v43.js');
// The companion workshop opens inside the campaign and uses the same offline save.
const partyHtml=fs.readFileSync(path.join(root,'party.html'),'utf8');
const partyScripts=[...partyHtml.matchAll(/<script src="([^"?]+)/g)].map(m=>m[1]);
for(const s of new Set([...scripts,...partyScripts]))copy(s);
const styles=[...(html+'\n'+partyHtml).matchAll(/<link rel="stylesheet" href="([^"?]+)/g)].map(m=>m[1]);
for(const style of new Set(styles))copy(style);
const appParty=partyHtml.replaceAll('./arcade.html','./index.html');
fs.writeFileSync(path.join(out,'party.html'),appParty);bytes+=Buffer.byteLength(appParty);files++;
copy('src/arcade-i18n-privacy-v43.js');
copy('manifest.webmanifest');copy('media/icons/apple-touch-icon.png');copy('media/icons/favicon.ico');copy('media/icons/icon-192.png');copy('media/icons/icon-32.png');copy('media/icons/icon-512.png');copy('media/icons/maskable-192.png');copy('media/icons/maskable-512.png');copy('media/icons/store-512.png'); // 앱 아이콘(원본 source/ 는 묶음에서 뺀다)
copy('privacy.html'); // 앱 안 개인정보처리방침 링크(스토어 제출용 공개 주소는 따로 필요)
copy('docs/v43/canonical-story.txt'); // 규칙 메뉴의 정본 원문: 오프라인 앱에서도 읽을 수 있게 포함한다.
copy('media/combat/boss01-purple-sword-spider-angel-cutin.webp'); // 보라검 천사 본보스 전용 컷인.
for(const m of MEDIA)copy(m);
// 2~9스테이지의 큰 공격 열여섯 개는 새 그림(media/phase2-early)으로 바꿨다(12-25). 예전 장면은 저장소에 남기고, 어느 스크립트도 부르지 않는 그림은 묶음에서 뺀다(약 2.3MB).
{const dir=path.join(out,'media/phase2-p1'),code=scripts.map(s=>fs.readFileSync(path.join(root,s),'utf8')).join('\n');
  for(const f of fs.readdirSync(dir))if(f.endsWith('.webp')&&!code.includes(f)){const p=path.join(dir,f);bytes-=fs.statSync(p).size;files--;fs.unlinkSync(p);}}
if(fs.existsSync(path.join(root,'media/bgm')))copy('media/bgm'); // 구간별 배경음악(arcade-music-v43.js)
// --exclude-held: 닷츠가 보류(QA_HOLD)라고 적은 그림을 묶음에서 뺀다. 게임은 그림이 없으면 그 효과만 건너뛴다.
const held=[],keepHeld=!process.argv.includes('--exclude-held'); // 11-15 사용자: QA_HOLD 시트는 닷츠(사용자 작업자)가 만든 것 → 기본 포함, 닷츠 최종 판정(CX-0103AV)에서 NO가 나오면 --exclude-held
for(const d of keepHeld?[]:['media/arcade-v43-fx','media/arcade-v43-laser']){const idx=path.join(root,d,'index.json');if(!fs.existsSync(idx))continue;
  const list=JSON.parse(fs.readFileSync(idx,'utf8'));const entries=[].concat(...[list.effects,list.sheets].filter(Boolean).map(x=>Array.isArray(x)?x:Object.values(x)));for(const e of entries)if(/QA_HOLD/i.test(String(e.status||''))){const f=path.join(out,d,e.file);if(fs.existsSync(f)){bytes-=fs.statSync(f).size;files--;fs.rmSync(f);held.push(d+'/'+e.file);}}}
if(held.length)console.log('held back (QA_HOLD): '+held.join(', '));
const appJs=path.join(out,'src/arcade-app-v43.js'),code=fs.readFileSync(appJs,'utf8');
if(!/var DEV_VISIBLE=true[;,]/.test(code))throw new Error('DEV_VISIBLE switch not found');
fs.writeFileSync(appJs,code.replace(/var DEV_VISIBLE=true([;,])/,'var DEV_VISIBLE=false$1'));
// --store=onestore|play: 앱판의 결제·광고 어댑터(src/store-v43.js). 없으면 none(광고·구매 없음). 12-16부터 원스토어판은 onestore(원애드맥스 광고만, 결제는 store-v43.js CONFIG.billing 으로 꺼 둠).
const storeArg=(process.argv.find(a=>a.startsWith('--store='))||'').slice(8)||'none';
if(!['none','onestore','play'].includes(storeArg))throw new Error('--store must be none, onestore or play');
let appHtml=storeArg==='none'?html:html.replace('<script src="src/store-v43.js','<script>window.HAPIL_STORE_TARGET='+JSON.stringify(storeArg)+';</script>\n  <script src="src/store-v43.js');
if(storeArg!=='none'&&appHtml===html)throw new Error('store-v43.js script tag not found');
// HR-스토어1(12-18): 원스토어 심사는 앱 안의 구글 플레이 링크를 다른 스토어 유도로 본다. 첫 출시판은 store=none 이므로(12-20) 구글플레이판만 빼고 모두 바꾼다(12-22). 오래된 WebView 안내는 남기고 링크와 "Play 스토어" 문구만 뺀다(웹판은 그대로).
if(storeArg!=='play'){const swaps=[
  ["'이 휴대폰의 Android System WebView가 오래되어 게임을 열 수 없습니다. Play 스토어에서 Android System WebView(또는 Chrome)를 업데이트한 뒤 다시 열어 주세요.'","'이 휴대폰의 Android System WebView가 오래되어 게임을 열 수 없습니다. 휴대폰의 앱 업데이트에서 Android System WebView(또는 Chrome)를 업데이트한 뒤 다시 열어 주세요.'"],
  ["'This phone\\'s Android System WebView is too old to run the game. Update Android System WebView (or Chrome) in the Play Store, then open the game again.'","'This phone\\'s Android System WebView is too old to run the game. Update Android System WebView (or Chrome) from your phone\\'s app updates, then open the game again.'"],
  [",url='https://play.google.com/store/apps/details?id=com.google.android.webview'",""],
  ["n.appendChild(p);n.appendChild(a);","n.appendChild(p);"]];
  const guard=/<script id="old-webview-guard">[\s\S]*?<\/script>/;let g=(appHtml.match(guard)||[])[0];if(!g)throw new Error('old-webview-guard not found');
  for(const [a,b] of swaps){if(!g.includes(a))throw new Error('old-webview-guard text changed: '+a.slice(0,40));g=g.replace(a,b);}
  g=g.replace(/\n\s*var a=d\.createElement\('a'\);[^\n]*\n/,'\n');if(/play\.google|createElement\('a'\)/.test(g))throw new Error('store link left in old-webview-guard');
  appHtml=appHtml.replace(guard,()=>g);}
fs.writeFileSync(path.join(out,'index.html'),appHtml);bytes+=appHtml.length;files++;
if(storeArg!=='none')console.log('store target: '+storeArg);
console.log(`app www: ${files} files, ${(bytes/1048576).toFixed(1)} MB → ${path.relative(root,out)}`);
