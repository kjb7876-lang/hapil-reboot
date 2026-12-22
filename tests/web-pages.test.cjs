'use strict';
/* 12-22 웹판 안내 쪽(게임 안내·보스 공략·이야기·만든 곳·404·사이트맵): 애드센스 승인에 필요한 읽을 글과 메뉴(tools/build-web-pages.cjs). */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const root=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8'),build=require('../tools/build-web-pages.cjs');
const SITE='https://example.test',CLIENT='ca-pub-1234567890123456';
function make(o){const d=fs.mkdtempSync(path.join(os.tmpdir(),'web-pages-'));build(d,Object.assign({siteUrl:SITE},o));return {d,get:p=>fs.readFileSync(path.join(d,p),'utf8'),done:()=>fs.rmSync(d,{recursive:true,force:true})};}

test('guide pages exist, link to each other and are all in the sitemap',()=>{
 const w=make();
 try{
  const map=w.get('sitemap.xml'),pages=['guide/','guide/bosses/','about/','story/',...[1,2,3,4,5,6,7,8].map(n=>`story/${n}/`),'en/guide/','en/guide/bosses/','en/about/'];
  for(const p of pages){const h=w.get(p+'index.html');
   assert.ok(map.includes(`<loc>${SITE}/${p}</loc>`),p+' in sitemap');assert.ok(h.includes(`<link rel="canonical" href="${SITE}/${p}">`),p+' canonical');
   assert.match(h,/href="\/privacy\.html/,p+' links to the privacy policy');assert.match(h,/<a class="play" href="\/">/,p+' links to the game');
   for(const m of h.matchAll(/href="(\/[^"?#]*)["?#]/g)){const t=m[1];if(!t.endsWith('/')||t==='/')continue;assert.ok(fs.existsSync(path.join(w.d,t,'index.html')),`${p} → ${t}`);}}
  assert.match(w.get('404.html'),/name="robots" content="noindex"/);assert.ok(!map.includes('404'));
 }finally{w.done();}
});
test('boss guide has all 52 bosses in both languages, with a written tip each',()=>{
 const w=make();
 try{for(const p of ['guide/bosses/','en/guide/bosses/']){const h=w.get(p+'index.html');assert.equal((h.match(/<article class="boss( last)?"/g)||[]).length,52);assert.ok(!/undefined|\[object/.test(h),p);}
  assert.ok(!/[가-힣]/.test(w.get('en/guide/bosses/index.html').replace(/<nav[\s\S]*?<\/nav>|<footer[\s\S]*?<\/footer>/g,'')),'no Korean left in the English boss guide');
 }finally{w.done();}
});
test('story pages carry the canon word for word, except the one scene kept inside the game',()=>{
 const w=make(),esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
 try{const all=[1,2,3,4,5,6,7,8].map(n=>w.get(`story/${n}/index.html`)).join('\n');
  const canon=read('docs/v43/canonical-story.txt').split('[공개판 출처]')[0].split(/\n=+\n.+\n=+\n/).slice(1).join('\n\n');
  let skip=false,kept=0,left=0;
  for(const para of canon.split(/\n\s*\n/)){const s=para.trim();if(!s)continue;if(/^\[.+\]$/.test(s)){skip=s==='[옥상의 순환]';continue;}if(/^〈.+〉$/.test(s))continue;
   const has=all.includes('<p>'+esc(s.replace(/\n/g,' '))+'</p>');if(skip){left++;}else{kept++;assert.ok(has,'missing: '+s.slice(0,40));}}
  assert.ok(kept>300,'most of the story is there: '+kept);assert.ok(left>0,'the scene to keep out was found');
  assert.match(all,/이 장면은 게임에서 읽을 수 있습니다/);
 }finally{w.done();}
});
test('ads: nothing without an ad client; owner mark everywhere and one unit only on guide pages with a slot',()=>{
 const off=make(),mark=make({client:CLIENT}),on=make({client:CLIENT,pageSlot:'1234567890'});
 try{
  for(const p of ['guide/','guide/bosses/','story/1/','about/'])assert.ok(!/adsbygoogle|adsense/.test(off.get(p+'index.html')),p+' off');
  for(const p of ['guide/','story/1/','about/'])assert.ok(mark.get(p+'index.html').includes(`<meta name="google-adsense-account" content="${CLIENT}">`),p);
  assert.ok(!/<ins class="adsbygoogle"/.test(mark.get('guide/index.html')));
  for(const p of ['guide/','guide/bosses/','en/guide/','en/guide/bosses/'])assert.equal((on.get(p+'index.html').match(/<ins class="adsbygoogle"/g)||[]).length,1,p);
  for(const p of ['story/','story/1/','story/7/','about/'])assert.ok(!/adsbygoogle/.test(on.get(p+'index.html')),p+' has no ads');
  assert.ok(!/adsbygoogle/.test(on.get('404.html')));
 }finally{off.done();mark.done();on.done();}
});
test('title links: 15 languages, story only in Korean, gone inside another page (ONE store)',()=>{
 const l=read('web/links.html'),b=read('tools/build-web.cjs');
 for(const k of ["ko:","en:","ja:","'zh-Hans':","'zh-Hant':","es:","'pt-BR':","hi:","fr:","id:","vi:","th:","tr:","ru:","ar:"])assert.ok(l.includes(k),k);
 assert.match(l,/if\(w\.HAPIL_FRAMED\)\{n\.remove\(\);return;\}/);
 assert.ok(b.includes("web/links.html")&&b.includes('build-web-pages.cjs')&&b.includes("Disallow: /docs/"));
 assert.ok(b.includes("replace(/^pub-/,'ca-pub-')"),'the id copied from the AdSense account page (pub-…) works as it is');
});
