#!/usr/bin/env node
'use strict';
/* 스토어 등록용 세로 스크린샷(원스토어: 720×1280 권장, 장당 1MB 이하, 2~8장)을 실제 게임 화면에서 찍는다.
 * record-promo-v43.cjs 와 같은 방식: 시계를 멈추고 게임 시간만 밀어 기기 속도와 상관없는 장면을 만든다.
 * 영웅은 무적(개발자 모드 저장값)이고 개발자 배지·일시정지 버튼은 숨긴다.
 * 사용: node tools/store-shots-v43.cjs --url http://localhost:4420/arcade.html --out store/screens [--lang ko]
 * 장면 목록은 아래 SHOTS 한 곳. 결과: 01-title.jpg … (JPEG, 1MB 넘으면 품질을 낮춰 다시 저장). */
const fs=require('fs'),path=require('path');
const arg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i<0?d:(process.argv[i+1]&&!process.argv[i+1].startsWith('--')?process.argv[i+1]:true);};
const URL_=arg('url','http://localhost:4420/arcade.html'),OUT=path.resolve(arg('out','store/screens')),LANG=arg('lang','ko');
/* stage: 0부터 센 스테이지 번호, boss: 보스전으로 바로, warm: 찍기 전 게임 초, difficulty */
const SHOTS=[
  {name:'01-title',title:true},
  {name:'02-stage1',stage:0,warm:9},
  {name:'03-boss-early',stage:2,boss:true,warm:7},
  {name:'04-boss-mid',stage:14,boss:true,warm:9},
  {name:'05-field-late',stage:30,warm:12,difficulty:'hell'},
  {name:'06-boss-late',stage:38,boss:true,warm:10},
  {name:'07-boss-final',stage:51,boss:true,warm:11}
];
const MAX=1000*1024;
(async()=>{
  const {chromium}=require('playwright');
  fs.mkdirSync(OUT,{recursive:true});
  const b=await chromium.launch();
  for(const shot of SHOTS){
    const pg=await b.newPage({viewport:{width:360,height:640},deviceScaleFactor:2,isMobile:true,hasTouch:true,locale:LANG});
    await pg.addInitScript(([d,lang])=>{try{localStorage.setItem('hapil-arcade-dev-unlock-v43','1');localStorage.setItem('hapil-arcade-dev-v43','1');localStorage.setItem('hapil-arcade-save-v43',JSON.stringify({version:43,cleared:[],stars:{},best:{},rewards:[],difficulty:d}));localStorage.setItem('hapil-language',lang);}catch(e){}},[shot.difficulty||'normal',LANG]);
    await pg.clock.install();
    await pg.goto(URL_+(URL_.includes('?')?'&':'?')+'lang='+LANG);
    for(let i=0;i<60&&await pg.evaluate(()=>{const s=document.getElementById('arcade-start');return !s||s.disabled;});i++)await pg.clock.runFor(200);
    await pg.addStyleTag({content:'#arcade-dev-badge,#arcade-pause-button,[data-dev-only]{display:none!important}'});
    if(!shot.title){
      await pg.evaluate(([i,boss])=>HapilArcadeApp.debugState().jumpStage(i,boss),[shot.stage,!!shot.boss]);
      await pg.waitForTimeout(1500);
      const steer=()=>pg.evaluate(()=>{const d=HapilArcadeApp.debugState(),s=d.state;if(!s)return;const p=s.player;
        let tx=180;if(s.stage==='card'||s.stage==='intro')tx=s.boss.x;else if(s.mobs.length){let m=null;for(const o of s.mobs)if(o.y>0&&o.y<460&&(!m||o.y>m.y))m=o;if(m)tx=m.x;}
        const t=s.tick/60;tx+=Math.sin(t*1.7)*26;const ty=520+Math.sin(t*.9)*30;p.x+=Math.max(-3.2,Math.min(3.2,tx-p.x));p.y+=Math.max(-2.4,Math.min(2.4,ty-p.y));});
      for(let i=0;i<(shot.warm||8)*30;i++){await steer();await pg.clock.runFor(1000/30);}
    }else{await pg.waitForTimeout(1500);await pg.clock.runFor(1500);}
    let q=90,file=path.join(OUT,shot.name+'.jpg');
    for(;;){await pg.screenshot({path:file,type:'jpeg',quality:q});if(fs.statSync(file).size<=MAX||q<=60)break;q-=6;}
    console.log(file,(fs.statSync(file).size/1024).toFixed(0)+'KB q'+q);
    await pg.close();
  }
  await b.close();
})().catch(e=>{console.error(e);process.exit(1);});
