'use strict';
/* 큰 조각 공격(2~9스테이지 src/arcade-phase2-early-v43.js 16개, 11~25스테이지 src/arcade-phase2-late-v43.js 13개, 27~38스테이지 src/arcade-phase2-far-v43.js 12개, 40~52스테이지 src/arcade-phase2-last-v43.js 12개)을 진짜 브라우저의 캔버스와 <img> 로 확인한다.
   ready 는 엔진과 그리기, composite 는 실제 게임 화면(배경·보스까지 다 그린 판), missing·delayed 는 그림이 없거나 늦을 때.
   씨앗을 고정한 폰 크기 크로뮴(DPR 2)이다. 사람이 하는 플레이나 실제 휴대폰은 아니다. */
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const ART={...require('../src/arcade-phase2-early-art-v43.js'),...require('../src/arcade-phase2-late-art-v43.js'),...require('../src/arcade-phase2-far-art-v43.js'),...require('../src/arcade-phase2-last-art-v43.js'),...require('../src/arcade-phase2-rest-art-v43.js')},E=require('../src/arcade-phase2-early-v43.js')(require('../src/arcade-v43.js'),{more:[require('../src/arcade-phase2-late-v43.js'),require('../src/arcade-phase2-far-v43.js'),require('../src/arcade-phase2-last-v43.js'),require('../src/arcade-phase2-rest-v43.js')]});
const PHONE={viewport:{width:390,height:844},deviceScaleFactor:2,isMobile:true,hasTouch:true};
module.exports=async function earlyPanels(browser,uri,out,only){
 const list=Object.values(E.specs).filter(q=>!only||only.includes(q.seg)).map(q=>({seg:q.seg,stage:q.stage,scene:q.scene,theme:q.theme,file:ART[q.theme].path.split('/').pop()})),report={scope:'폰 크기 크로뮴 DPR 2, 씨앗 고정',ready:[],composite:[],late:[]};
 async function open(errors,gate){
  const page=await browser.newPage(PHONE);page.on('pageerror',e=>errors.push(e.message));
  await page.addInitScript(()=>{const made=window.__made=[];window.Image=new Proxy(window.Image,{construct(T,a){const im=Reflect.construct(T,a);made.push(im);return im;}});});
  if(gate)await page.route(/\/media\/phase2-(early|late|far|last|rest)\//,gate);
  await page.goto(uri+'/arcade.html?mono=2&eyes=0',{waitUntil:'domcontentloaded'});
  await page.waitForFunction(()=>window.HapilArcade?.createRun&&window.HapilPhase2Native?.preload&&window.HapilInk?.mono===2&&window.HapilInkBrush?.ready()&&document.getElementById('arcade-start')&&!document.getElementById('arcade-start').disabled);
  return page;
 }
 const loaded=(page,file)=>page.waitForFunction(f=>window.__made.some(im=>im.src.includes(f)&&HapilPhase2Source.ready(im)),file,{timeout:15000});
 const errors=[];let page=await open(errors);
 try{
  for(const q of list){
   await page.evaluate(q=>HapilPhase2Native.preload(q.stage,q.scene),q);await loaded(page,q.file);
   const r=await page.evaluate(q=>{
    const A=HapilArcade,N=HapilPhase2Native,W=A.WIDTH,H=A.HEIGHT,s=A.createRun({segment:q.seg,spellOnly:true,entranceAll:true,difficulty:'hell',compact:true,seed:5815,distort:false});
    s.player.x=90;s.bombs=0;s.player.invulnerableUntil=1e9;for(let i=0;i<900&&N.inspect(s)?.phase!=='telegraph';i++)A.step(s,{});
    const v=N.inspect(s);if(v?.phase!=='telegraph'||v.theme!==q.theme)return {failed:JSON.stringify(v)+s.stage+s.n};
    const canvas=document.createElement('canvas');canvas.width=W*2;canvas.height=H*2;const g=canvas.getContext('2d',{willReadFrequently:true});g.scale(2,2);
    const seen=new Int32Array(W*H).fill(-999),[warn,live]=v.timing,home=[s.player.x,s.player.y],out={timing:v.timing,n:s.n,early:0,late:0,hits:0,unseen:0,weak:0,bright:0,redAtOnce:0,point:null};let preview=null;
    for(let t=0;N.inspect(s)?.phase;t++){
     if(t%2===0||t===warn-1){
      g.clearRect(0,0,W,H);N.paint(g,s);const d=g.getImageData(0,0,W*2,H*2).data;let red=0;
      const at=(x,y)=>((y*2+1)*W*2+x*2+1)*4;
      for(let y=0;y<H;y++)for(let x=0;x<W;x++){const i=at(x,y);if(d[i+3]>24&&d[i]-Math.max(d[i+1],d[i+2])>36){seen[y*W+x]=t;red++;}}
      if(t===10)out.redAtOnce=red;
      if(t%4===0||t===warn-1){
       for(let y=41;y<626;y+=3)for(let x=8;x<352;x+=3){
        s.player.x=x+.75;s.player.y=y+.75;if(!N.hit(s))continue;
        if(t<warn)out.early++;else if(t>=warn+live)out.late++;out.hits++;const i=at(x,y);
        if(d[i+3]<98)out.weak++;else if(.2126*d[i]+.7152*d[i+1]+.0722*d[i+2]>150)out.bright++;
        let warned=false;for(const [dx,dy] of [[0,0],[-6,0],[6,0],[0,-6],[0,6],[-3,-3],[3,3]]){const u=x+dx,w=y+dy;if(u>=0&&u<W&&w>=0&&w<H&&t-seen[w*W+u]<=60)warned=true;}
        if(warned)seen[y*W+x]=t;else out.unseen++; // 떨어져 쌓인 채 남는 것은 그 자리에 계속 보인다
        if(t>warn+3&&!out.point&&x>30&&x<330&&y>100)out.point=[x+.75,y+.75,t];
       }
       [s.player.x,s.player.y]=home;
      }
      if(!preview&&t>=warn+live*.4)preview=canvas.toDataURL('image/webp',.85);
     }
     A.step(s,{});[s.player.x,s.player.y]=home;
    }
    // 실제 한 걸음으로 맞아 본다: 자동 필살기 없이 목숨이 딱 하나
    const b=A.createRun({segment:q.seg,spellOnly:true,entranceAll:true,difficulty:'hell',compact:true,seed:5815,distort:false});b.player.x=90;b.bombs=0;b.player.invulnerableUntil=1e9;
    for(let i=0;i<900&&N.inspect(b)?.phase!=='telegraph';i++)A.step(b,{});for(let i=0;i<out.point?.[2]-1;i++){A.step(b,{});[b.player.x,b.player.y]=home;}
    const hp=b.player.hp,hits=b.hits;[b.player.x,b.player.y]=out.point||home;b.player.invulnerableUntil=0;A.step(b,{});out.hurt=hp-b.player.hp;out.damage=[b.hits-hits,b.bombsUsed,b.autoBombs];
    return {...out,preview};
   },q);
   const {preview,...rest}=r;if(preview)fs.writeFileSync(path.join(out,'early-'+q.seg+'-active.webp'),Buffer.from(preview.split(',')[1],'base64'));
   report.ready.push({seg:q.seg,...rest});console.log('EARLY_PANEL '+JSON.stringify({seg:q.seg,...rest}));
   assert(!r.failed,q.seg+': 붉은 예고가 시작되지 않음 '+r.failed);assert.equal(r.n,0);
   assert.equal(r.early+r.late,0,q.seg+': 예고 동안이나 걷힌 뒤에 맞는다');assert(r.hits>60,q.seg+': 맞는 자리 '+r.hits);
   assert(r.redAtOnce>2500,q.seg+': 첫 순간의 붉은 자리 '+r.redAtOnce);assert(r.unseen<=r.hits*.003,q.seg+': 붉은 예고 없이 맞는 자리 '+r.unseen+'/'+r.hits);
   assert.equal(r.weak,0,q.seg+': 보이지 않는 먹에 맞음');assert(r.bright<=r.hits*.02,q.seg+': 밝은 자리에서 맞음 '+r.bright+'/'+r.hits);
   assert.equal(r.hurt,1);assert.deepEqual(r.damage,[1,0,0]);
  }
  // 실제 게임 화면: 배경과 보스 위에서도 맞는 먹이 뚜렷하고, 오류 없이 끝까지 그린다
  // 12-31: 되풀이라 여정에서 빠진 페이즈(offRoute)로는 갈 수 없다. 그 공격은 여정에 남은 페이즈에서 재고, 한 가지도 빠지지 않았는지 확인한다
  const Engine=require('../src/arcade-v43.js'),route=list.filter(q=>!Engine.offRoute(q.seg));
  assert.deepEqual([...new Set(list.map(q=>q.theme))].filter(t=>!route.some(q=>q.theme===t)),[],'여정에서 사라진 큰 공격');
  for(const q of route){
   await page.evaluate(q=>HapilArcadeApp.debugState().jumpSegment(q.seg,true),q);
   for(let i=0;i<3&&await page.evaluate(()=>HapilArcadeApp.getState().mode)==='story';i++)await page.locator('#story-skip').click();
   // 조각이 판 안에 넉넉히 들어온 바로 그 순간의 화면을 잰다(기다리는 함수 안에서 한 번에: 다음 걸음과 섞이지 않게)
   const seen=await page.waitForFunction(()=>{
    const s=HapilArcadeApp.debugState().state,N=HapilPhase2Native,A=HapilArcade,v=N.inspect(s);s.player.invulnerableUntil=1e12;if(v?.phase!=='active'||v.local<7)return false; // 1-2: 5~6 에서는 49스테이지 두루마리가 아직 보스의 흰 옷 뒤라 옷을 쟀다(.745~.764 로 기준 .75 를 오르내림, 공개판도 같음). 7 부터 .80 을 넘는다
    const home=[s.player.x,s.player.y],at=[];for(let y=100;y<600;y+=5)for(let x=20;x<340;x+=5){s.player.x=x;s.player.y=y;if(N.hit(s))at.push([x,y]);}[s.player.x,s.player.y]=home;if(at.length<=60)return false;
    const canvas=document.getElementById('arcade-canvas'),k=canvas.width/A.WIDTH,d=canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data;let dark=0;
    for(const [x,y] of at){const i=(Math.floor(y*k)*canvas.width+Math.floor(x*k))*4;if(.2126*d[i]+.7152*d[i+1]+.0722*d[i+2]<150)dark++;}
    return {theme:v.theme,local:v.local,hits:at.length,dark,image:canvas.toDataURL('image/webp',.85)};
   },null,{timeout:30000,polling:50}).then(h=>h.jsonValue());
   assert.equal(seen.theme,q.theme);
   fs.writeFileSync(path.join(out,'early-'+q.seg+'-game.webp'),Buffer.from(seen.image.split(',')[1],'base64'));
   report.composite.push({seg:q.seg,local:seen.local,hits:seen.hits,dark:seen.dark});
   assert(seen.dark>=seen.hits*.75,q.seg+': 게임 화면에서 맞는 먹이 옅다 '+seen.dark+'/'+seen.hits); // 착지 흔들림(몇 px)만큼은 봐준다
  }
  assert.deepEqual(errors,[]);
 }finally{await page.close();}
 for(const mode of ['missing','delayed']){
  let release=null;const gate=new Promise(r=>{release=r;}),asked=new Set(),bad=[];
  page=await open(bad,async route=>{asked.add(route.request().url().split('/').pop().split('?')[0]);if(mode==='missing')await route.fulfill({status:404,body:''});else{await gate;await route.continue();}});
  try{
   const rows=await page.evaluate(async list=>{
    const A=HapilArcade,N=HapilPhase2Native,rows=[];window.__runs=[];
    for(const q of list){N.preload(q.stage,q.scene);const s=A.createRun({segment:q.seg,spellOnly:true,entranceAll:true,difficulty:'hell',compact:true,seed:5815,distort:false});s.bombs=0;s.player.invulnerableUntil=1e9;
     for(let i=0;i<900&&!(s.stage==='card'&&s.n>0)&&!N.inspect(s)?.phase;i++){A.step(s,{});if(i%40===0)await new Promise(requestAnimationFrame);}
     window.__runs.push(s);rows.push({seg:q.seg,phase:N.inspect(s)?.phase??null,n:s.n,stage:s.stage});}
    return rows;
   },list);
   for(const q of list)assert(asked.has(q.file),q.file+' 를 부르지 않음');for(const r of rows)assert(r.phase===null&&r.n>0&&r.stage==='card',mode+' '+JSON.stringify(r));
   if(mode==='delayed'){release();for(const q of list)await loaded(page,q.file);}
   const after=await page.evaluate(()=>window.__runs.map(s=>{let inserted=false;for(let i=0;i<120;i++){HapilArcade.step(s,{});inserted=inserted||!!HapilPhase2Native.inspect(s)?.phase;}return {seg:s.seg,inserted,segTick:s.segTick};}));
   for(const a of after)assert(!a.inserted&&a.segTick>100,mode+' '+JSON.stringify(a));report.late.push({mode,cases:after.length});assert.deepEqual(bad,[]);
  }finally{release();await page.close();}
 }
 fs.writeFileSync(path.join(out,'early-panels.json'),JSON.stringify(report,null,2));
 return report;
};
