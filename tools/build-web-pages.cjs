'use strict';
/* 웹판 안내 쪽(12-22): 게임 안내·보스 공략·이야기·만든 곳 + 404·사이트맵. tools/build-web.cjs 가 부른다.
 * 왜: 애드센스는 '방문자에게 쓸모 있는 고유한 글과 알아보기 쉬운 메뉴'를 보고 사이트를 승인한다(support.google.com/adsense/answer/7299563).
 *     게임 화면 하나만 있는 주소는 읽을 글이 거의 없다. 새 이용자에게도 조작·난이도·보스 대처법을 찾을 곳이 필요하다.
 * 글: web/pages/text.cjs(안내·만든 곳), web/pages/bosses.cjs(보스 52줄). 보스 이름·대사·패턴 이름은 게임 데이터에서, 이야기는 정본(docs/v43/canonical-story.txt)에서 그대로 읽는다.
 * 광고: client+pageSlot 이 있을 때만 게임 안내·보스 공략에 한 칸. 이야기 쪽에는 광고를 넣지 않는다. */
const fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..'),src=f=>require(path.join(root,'src',f));
const esc=s=>String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
// 이야기 쪽에서 빼는 장면: 스스로 목숨을 끊는 순간을 1인칭으로 그린다. 검색·광고 심사에 그대로 내놓지 않고 게임 안에서만 읽게 한다.
const STORY_SKIP=new Set(['옥상의 순환']);
// 보스 공략에 적지 않는 패턴 이름(약물 이름)
const CARD_SKIP=/펜타닐/;

module.exports=function buildPages(out,{siteUrl='',client='',pageSlot='',framedAncestors}={}){
  const A=src('arcade-v43.js'),C=src('arcade-chapters-v43.js'),L=src('arcade-boss-lines-v43.js');
  src('arcade-i18n-world-v43.js');src('arcade-i18n-story-v43.js');
  const EN=new Map([].concat(globalThis.HapilLocaleWorld,globalThis.HapilLocaleStory).map(r=>[r[0],r[1]]));
  const man=JSON.parse(fs.readFileSync(path.join(root,'media/arcade-v43/manifest.json'),'utf8')),tips=require('../web/pages/bosses.cjs');
  if(tips.length!==A.STAGES.length)throw new Error('web/pages/bosses.cjs must have one line per stage');
  const urls=[],abs=p=>siteUrl+p;
  const NAV={ko:[['/guide/','게임 안내'],['/guide/bosses/','보스 공략'],['/story/','이야기'],['/about/','만든 곳']],
    en:[['/en/guide/','Game guide'],['/en/guide/bosses/','Boss guide'],['/en/about/','About']]};
  const adsHead=client&&pageSlot?`<script async src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${client}" crossorigin="anonymous"></script>`:'';
  const ad=lang=>client&&pageSlot?`<aside class="ad"><small>${lang==='ko'?'광고':'Advertisement'}</small><ins class="adsbygoogle" style="display:block" data-ad-client="${client}" data-ad-slot="${pageSlot}" data-ad-format="auto" data-full-width-responsive="true"></ins><script>(adsbygoogle=window.adsbygoogle||[]).push({});</script></aside>`:'';

  function page(url,{lang='ko',alt,title,desc,main,ads=false,index=true}){
    const ko=lang==='ko',nav=NAV[lang],pair=alt&&(ko?[url,alt]:[alt,url]);
    const html=`<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${esc(title)}</title>
<meta name="description" content="${esc(desc)}">
${index?`<link rel="canonical" href="${abs(url)}">`:'<meta name="robots" content="noindex">'}
${pair?`<link rel="alternate" hreflang="ko" href="${abs(pair[0])}">\n<link rel="alternate" hreflang="en" href="${abs(pair[1])}">\n`:''}<meta property="og:type" content="website"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:image" content="${abs('/og.jpg')}">
${client?`<meta name="google-adsense-account" content="${client}">\n`:''}<meta name="theme-color" content="#f2e9d6">
<link rel="icon" href="/media/icons/favicon.ico" sizes="any"><link rel="apple-touch-icon" href="/media/icons/apple-touch-icon.png">
<link rel="stylesheet" href="/guide/page.css">
${ads?adsHead:''}
</head>
<body>
<header class="top"><a class="logo" href="/"><img src="/media/arcade-v43-ink/logo-hapil-brush${ko?'':'-latin'}.webp" width="1024" height="384" alt="${ko?'합일 시작 화면':'HAPIL title screen'}"></a>
<nav aria-label="${ko?'안내':'Guide'}">${nav.map(n=>`<a href="${n[0]}"${n[0]===url?' aria-current="page"':n[0]==='/story/'&&url.startsWith('/story/')?' aria-current="true"':''}>${n[1]}</a>`).join('')}</nav>
<a class="play" href="/">${ko?'게임 하기':'Play'}</a></header>
<main>
${main}
</main>
<footer class="foot"><div>${nav.map(n=>`<a href="${n[0]}">${n[1]}</a>`).join('')}<a href="/privacy.html${ko?'':'?lang=en'}">${ko?'개인정보처리방침':'Privacy policy'}</a>${alt?`<a href="${alt}" hreflang="${ko?'en':'ko'}" lang="${ko?'en':'ko'}">${ko?'English':'한국어'}</a>`:''}
<p>${ko?'몽세기록소':'Mongse Archive (몽세기록소)'} · fehu123@naver.com</p></div></footer>
</body>
</html>
`;
    const f=path.join(out,url.endsWith('/')?url+'index.html':url);fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,html);if(index)urls.push({url,pair});
  }
  const play=lang=>`<a class="play" href="/">${lang==='ko'?'지금 하기':'Play now'}</a>`;

  /* 게임 안내·만든 곳 */
  for(const lang of ['ko','en']){
    const p=lang==='ko'?'':'/en',other=lang==='ko'?'/en':'',T=require('../web/pages/text.cjs')(lang,{ads:!!client});
    for(const [key,url] of [['guide','/guide/'],['about','/about/']]){
      const d=T[key],secs=d.body.map(b=>`<section id="${b[0]}"><h2>${b[1]}</h2>${b[2]}</section>`);
      if(key==='guide')secs.splice(5,0,ad(lang)); // 봉인 설명 뒤 한 칸
      page(p+url,{lang,alt:other+url,title:d.title,desc:d.desc,ads:key==='guide',main:
`<div class="head${key==='guide'?' art':''}"><h1>${d.h1}</h1><p>${d.lead}</p>${key==='guide'?`<div>${play(lang)}</div>`:''}</div>
<div class="cols"><nav class="toc" aria-label="${lang==='ko'?'차례':'Contents'}">${d.body.map(b=>`<a href="#${b[0]}">${b[1]}</a>`).join('')}</nav><div class="body">
${secs.join('\n')}
</div></div>`});
    }
  }

  /* 보스 공략 */
  const cards=A.SEGMENTS.filter(s=>s.kind==='card'&&!s.mid);
  function sprite(actor){const e=man[actor+'.webp']||{},cell=e.cell||e.size||[138,182],k=Math.min(132/cell[0],150/cell[1]),n=e.frames||1;
    return `<div class="fig"><span class="spr" role="img" aria-label="__NAME__" style="width:${Math.round(cell[0]*k)}px;height:${Math.round(cell[1]*k)}px;background-image:url(/media/arcade-v43/${actor}.webp);background-size:${Math.round(cell[0]*k)*n}px ${Math.round(cell[1]*k)}px"></span></div>`;}
  for(const lang of ['ko','en']){
    const ko=lang==='ko',tr=s=>ko?s:(EN.get(s)||(()=>{throw new Error('no English for '+s);})());
    const parts=C.list(A.STAGES).map(c=>{
      const rows=c.stages.map(i=>{
        const mine=cards.filter(s=>s.stage===i),last=mine[mine.length-1],name=tr(A.actorName(last.actor,i)),line=L.getLine(last.actor,i),say=line&&line.text;
        const named=[...new Set(mine.filter(s=>s.spell&&!CARD_SKIP.test(s.name)).map(s=>tr(s.name)))];
        return `<article class="boss" id="s${i+1}">${sprite(last.actor).replace('__NAME__',esc(name))}<div><p class="st">${ko?`${i+1}스테이지`:`Stage ${i+1}`} · ${esc(tr(A.STAGES[i].name))}</p><h3>${esc(name)}</h3>${say?`<q>${esc(tr(say))}</q>`:''}<p>${esc(tips[i][ko?0:1])}</p>${named.length?`<p class="cards">${ko?'이름 있는 패턴':'Named patterns'}: ${named.map(esc).join(', ')}</p>`:''}</div></article>`;});
      return `<section class="part" id="part${c.part}"><header><h2><small>${ko?`제${c.part}부 · ${c.first+1}~${c.last+1}스테이지`:`Part ${c.part} · Stages ${c.first+1}–${c.last+1}`}</small>${esc(tr(c.title))}</h2><img src="/media/arcade-v43-ink/chapters/ch-${c.part}.webp" width="624" height="168" alt="" loading="lazy"></header>
${rows.join('\n')}</section>`;});
    parts.splice(2,0,ad(lang));
    const url=(ko?'':'/en')+'/guide/bosses/';
    page(url,{lang,alt:(ko?'/en':'')+'/guide/bosses/',ads:true,
      title:ko?'합일 보스 공략: 52스테이지 보스마다 피하는 법':'HAPIL boss guide: how to dodge all 52 stage bosses',
      desc:ko?'합일 52개 스테이지의 보스마다 어떤 신호가 먼저 오고 어디로 움직여야 하는지 한 보스씩 정리한 공략입니다.':'What each of the 52 stage bosses in HAPIL signals first and where to move, one boss at a time.',
      main:`<div class="head"><h1>${ko?'보스 공략':'Boss guide'}</h1><p>${ko?'합일의 보스는 저마다 다른 동작을 요구합니다. 무엇이 먼저 보이고 어디로 움직이면 되는지, 만나는 순서대로 적었습니다. 난이도가 달라도 신호와 피하는 방향은 같고, 예고 시간만 달라집니다.':'Every boss in HAPIL asks for a different move. Here is what you see first and where to go, in the order you meet them. The signals and the way out are the same on every difficulty. Only the warning time changes.'}</p>
<p>${ko?'줄거리에 관한 설명은 넣지 않았습니다. 이야기는 <a href="/story/">이야기</a>에서 처음부터 읽을 수 있습니다.':'There are no story spoilers in the notes beyond boss names and their entrance lines.'}</p></div>
<div class="cols"><nav class="toc" aria-label="${ko?'차례':'Contents'}">${C.list(A.STAGES).map(c=>`<a href="#part${c.part}">${ko?`제${c.part}부 `:`${c.part}. `}${esc(tr(c.title))}</a>`).join('')}</nav><div>
${parts.join('\n')}
</div></div>`});
  }

  /* 이야기: 정본 글을 부마다 한 쪽으로. 글은 한 글자도 바꾸지 않는다. */
  const text=fs.readFileSync(path.join(root,'docs/v43/canonical-story.txt'),'utf8').split('[공개판 출처]')[0];
  const blocks=text.split(/\n=+\n(.+)\n=+\n/),chap={};let omitted=0; // [머리말, 제목, 글, 제목, 글 …]
  for(let i=1;i<blocks.length;i+=2){const h=blocks[i].trim(),m=h.match(/^제(\d)부 — (.+)$/),n=m?+m[1]:/^프롤로그/.test(h)?1:/^최종장/.test(h)?8:0;if(!n)throw new Error('unknown story heading '+h);
    let skip=false;const body=[];if(!m)body.push(`<h2>${esc(h)}</h2>`);
    for(const para of blocks[i+1].split(/\n\s*\n/)){const s=para.trim();if(!s)continue;let k;
      if((k=s.match(/^\[(.+)\]$/))){skip=STORY_SKIP.has(k[1]);if(!/^프롤로그 ·/.test(k[1]))body.push(`<h2>${esc(k[1])}</h2>`);if(skip){omitted++;body.push('<p>이 장면은 게임에서 읽을 수 있습니다. 시작 화면의 ‘탄막 기본 규칙’에서 ‘서사 정본 전체 읽기’를 누르세요.</p>');}continue;}
      if(skip)continue;
      if((k=s.match(/^〈(.+)〉$/))){body.push(`<p class="who">${esc(k[1])}</p>`);continue;}
      body.push(`<p>${esc(s.replace(/\n/g,' '))}</p>`);}
    chap[n]=(chap[n]||'')+body.join('\n')+'\n';}
  if(omitted!==STORY_SKIP.size)throw new Error('story section to omit was not found');
  const list=C.list(A.STAGES);
  page('/story/',{title:'합일몽세 이야기: 여덟 부로 읽는 정본',desc:'마지막 수호자가 악마가 된 천사들 사이에서 기억을 되찾아 가는 이야기 《합일몽세》를 처음부터 끝까지 여덟 부로 나누어 읽습니다.',main:
`<div class="head"><h1>이야기</h1><p>게임 합일의 바탕이 된 이야기 《합일몽세》입니다. 궁전 정원에 악마화 나무가 자라고 천사들이 악마가 된 뒤, 자아를 잃지 않은 마지막 수호자 EGO가 기억을 되찾아 갑니다. 게임에서는 스테이지 사이에 짧게 나오는 장면들을 여기서는 긴 글로 이어 읽을 수 있습니다.</p><p>싸움과 죽음, 병원과 중독을 다루는 어두운 이야기입니다. 15세 이상에게 권합니다. 뒤로 갈수록 게임의 결말이 드러납니다.</p></div>
<ol class="chap">${list.map(c=>`<li><a href="/story/${c.part}/"><div><span>제${c.part}부</span><b>${esc(c.title)}</b><span>${c.part===1?'프롤로그부터 ':''}${esc(A.STAGES[c.first].name)}에서 ${c.part===8?'최종장':esc(A.STAGES[c.last].name)}까지</span></div><img src="/media/arcade-v43-ink/chapters/ch-${c.part}.webp" width="624" height="168" alt="" loading="lazy"></a></li>`).join('')}</ol>`});
  for(const c of list){const n=c.part;
    page(`/story/${n}/`,{title:`제${n}부 ${c.title} | 합일몽세 이야기`,desc:`《합일몽세》 제${n}부 ‘${c.title}’ 전문. ${A.STAGES[c.first].name}에서 시작합니다.`,main:
`<div class="read"><div class="head"><img class="plate" src="/media/arcade-v43-ink/chapters/ch-${n}.webp" width="624" height="168" alt=""><h1>제${n}부<br>${esc(c.title)}</h1></div>
${chap[n]}
<nav class="turn" aria-label="다른 부">${n>1?`<a href="/story/${n-1}/">앞: 제${n-1}부 ${esc(list[n-2].title)}</a>`:'<a href="/story/">차례로</a>'}${n<8?`<a href="/story/${n+1}/">다음: 제${n+1}부 ${esc(list[n].title)}</a>`:'<a href="/story/">차례로</a>'}</nav></div>`});}

  /* 404: 이 파일이 없으면 Cloudflare Pages 는 없는 주소(예: 광고 전의 /ads.txt)에도 게임 화면을 200 으로 준다. */
  page('/404.html',{title:'찾는 쪽이 없습니다 | 합일',desc:'주소를 다시 확인해 주세요.',index:false,main:`<div class="head"><h1>찾는 쪽이 없습니다</h1><p>주소가 바뀌었거나 잘못 적혔습니다. 아래에서 다시 찾아보세요.</p><p lang="en">This page does not exist. <a href="/en/guide/">Go to the English guide</a>.</p><div>${play('ko')}</div></div>`});

  fs.copyFileSync(path.join(root,'web/pages/page.css'),path.join(out,'guide/page.css'));
  fs.copyFileSync(path.join(root,'store/screens/04-boss-mid.jpg'),path.join(out,'guide/shot-line.jpg'));
  if(siteUrl){const all=[{url:'/'},...urls,{url:'/privacy.html'}];
    fs.writeFileSync(path.join(out,'sitemap.xml'),'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'+all.map(u=>`<url><loc>${abs(u.url)}</loc></url>`).join('\n')+'\n</urlset>\n');}
  return urls.length;
};
