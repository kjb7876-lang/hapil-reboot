/* 웹판 재방문 캐시(tools/build-web.cjs 가 넣는다, 12-22). 두 번째 방문부터 게임 코드·그림을 기기에서 바로 읽어 SNS 재방문 로딩을 줄인다.
   - 페이지(html): 네트워크 먼저(새 판이 나오면 바로 받는다), 끊기면 캐시.
   - 게임 코드(src/*.js?v=…): 주소에 판 번호가 붙어 있어 캐시 먼저.
   - 그림(media/*, 소리 제외): 캐시 먼저. 새 빌드가 올라오면 캐시를 통째로 비우므로 바뀐 그림도 다음 방문에 받는다(재방문마다 다시 받는 데이터 낭비 없음).
   - 다른 주소(광고 등)는 건드리지 않는다. 새 빌드마다 BUILD 가 바뀌어 옛 캐시를 지운다.
   - 새 판이 올라간 뒤 1분쯤은 서버마다 옛 파일과 새 파일이 섞여 나온다(12-31 공개 주소에서 확인: 새 페이지 + 옛 CSS).
     그때 받은 파일을 담아 두면 다음 판까지 섞인 채로 남으므로, SETTLE(빌드 20분 뒤)까지는 담지 않는다. */
'use strict';
const BUILD='__BUILD__',SETTLE=Number('__SETTLE__'),CACHE='hapil-web-'+BUILD,settled=()=>Date.now()>=SETTLE;
self.addEventListener('install',e=>{self.skipWaiting();});
self.addEventListener('activate',e=>{e.waitUntil((async()=>{for(const k of await caches.keys())if(k.startsWith('hapil-web-')&&k!==CACHE)await caches.delete(k);await self.clients.claim();})());});
self.addEventListener('fetch',e=>{
  const req=e.request;if(req.method!=='GET')return;
  const url=new URL(req.url);if(url.origin!==self.location.origin)return;
  if(req.headers.has('range'))return; // 소리 파일 부분 요청은 브라우저에 맡긴다
  const path=url.pathname;
  if(req.mode==='navigate'||path.endsWith('.html')||path.endsWith('/')){
    e.respondWith(fetch(req).then(r=>{if(r.ok){const c=r.clone();caches.open(CACHE).then(x=>x.put(req,c));}return r;}).catch(()=>caches.match(req).then(r=>r||caches.match('./index.html'))));return;}
  if(/\/src\/.+\.(js|css)$/.test(path)){
    e.respondWith(caches.match(req).then(hit=>hit||fetch(req).then(r=>{if(r.ok&&settled()){const c=r.clone();caches.open(CACHE).then(x=>x.put(req,c));}return r;})));return;}
  if(/\/media\//.test(path)&&!/\.mp3$/.test(path)){
    e.respondWith(caches.open(CACHE).then(x=>x.match(req).then(hit=>hit||fetch(req).then(r=>{if(r.ok&&settled())x.put(req,r.clone());return r;}))));}
});
