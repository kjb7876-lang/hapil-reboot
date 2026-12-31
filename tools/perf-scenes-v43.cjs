'use strict';
/* 장면마다 한 프레임에 드는 비용(보고용). 화질 자동 조절을 막고 재서 판끼리 견준다. 숫자는 실제 휴대폰의 프레임 수가 아니다.
 *   js     : 한 프레임의 자바스크립트 시간(ms) 가운데값·95%·최대
 *   screens: 게임 화면 몇 장 넓이를 칠했나(그래픽 칩 몫)
 *   calls  : 그리기 명령 수, slow: 그래픽 칩이 특히 힘들어하는 일(filter·shadowBlur·그 자리 그라데이션·픽셀 읽기)
 *   PERF_ROOT=<다른 판 폴더> PERF_CPU=4 PERF_SEGS=0,389 PERF_LITE=1 PERF_PROFILE=1 node tools/perf-scenes-v43.cjs */
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright');
const root=path.resolve(process.env.PERF_ROOT||path.join(__dirname,'..')),E=process.env;
const CPU=Number(E.PERF_CPU)||4,SECONDS=Number(E.PERF_SECONDS)||5,SETTLE=Number(E.PERF_SETTLE)||5,LITE=E.PERF_LITE==='1',PROFILE=E.PERF_PROFILE==='1',QUERY=E.PERF_QUERY||'';
const SEGS=(E.PERF_SEGS||'0,389,574,631').split(',').map(Number);
const mime={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.mp3':'audio/mpeg','.css':'text/css','.woff2':'font/woff2'};
const server=http.createServer((req,res)=>{
  let file;try{file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://local').pathname));}catch(e){res.writeHead(400).end();return;}
  if(!file.startsWith(root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){res.writeHead(404).end();return;}
  let body=fs.readFileSync(file);
  if(path.basename(file)==='arcade-app-v43.js')body=body.toString().replace('function adaptQuality(elapsedMs){','function adaptQuality(elapsedMs){return;');
  if(E.PERF_OFF&&file.endsWith('.js'))for(const f of E.PERF_OFF.split(','))body=body.toString().replace(new RegExp('function '+f+'\\(([^)]*)\\)\\{'),m=>m+'return;'); // 그 층을 끄고 재 본다
  res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream'});res.end(body);
});
const r1=n=>Math.round(n*10)/10,pick=(a,q)=>a.length?r1(a[Math.min(a.length-1,Math.floor(a.length*q))]):0;
function instrument(){
  const M=window.__m={on:false,js:[],gap:[],px:0,calls:0,off:0,who:{},num:{},bpx:0,slow:{}},P=CanvasRenderingContext2D.prototype;
  const slow=(k,n)=>{if(M.on){M.slow[k]=(M.slow[k]||0)+(n||1);}};
  let last=0;const raf=window.requestAnimationFrame;
  window.requestAnimationFrame=fn=>raf.call(window,t=>{const a=performance.now();fn(t);const b=performance.now();if(M.on&&/frame|finish/.test(String(fn).slice(0,60))){M.js.push(b-a);if(last)M.gap.push(t-last);}last=t;});
  if(!window.__count)return;
  for(const n of ['drawImage','fillRect','fill','stroke','fillText','strokeText','clearRect']){const raw=P[n];P[n]=function(){
    if(M.on){M.calls++;const main=this.canvas&&this.canvas.id==='arcade-canvas';let px=0;
      if(n==='drawImage'||n==='fillRect'||n==='clearRect'){const a=arguments,w=n!=='drawImage'?a[2]:a.length>=5?a[a.length===9?7:3]:(a[0].width||0),h=n!=='drawImage'?a[3]:a.length>=5?a[a.length===9?8:4]:(a[0].height||0),t=this.getTransform(),cw=this.canvas.width,ch=this.canvas.height;px=Math.min(Math.abs(w*h*(t.a*t.d-t.b*t.c)),cw*ch);if(!t.b&&!t.c){const X=n!=='drawImage'?a[0]:a.length===9?a[5]:a[1],Y=n!=='drawImage'?a[1]:a.length===9?a[6]:a[2],c1=(v,m)=>Math.max(0,Math.min(m,v)),x0=t.a*X+t.e,x1=t.a*(X+w)+t.e,y0=t.d*Y+t.f,y1=t.d*(Y+h)+t.f;px=Math.abs(c1(x1,cw)-c1(x0,cw))*Math.abs(c1(y1,ch)-c1(y0,ch));}}
      if(main)M.px+=px;else M.off+=px;
      if(this.shadowBlur>0)slow('shadowBlur');if(this.filter&&this.filter!=='none')slow('filter');
      const op=this.globalCompositeOperation;if(op!=='source-over'&&op!=='destination-out'&&op!=='lighter'&&op!=='destination-in'&&op!=='source-atop'){slow('blend');M.bpx+=px;}
      const key=op+' '+(main?'':'off ');M.at=key;
      if(px>40000||op==='multiply'||(this.filter&&this.filter!=='none')||this.shadowBlur>0){const L=String(new Error().stack).split('\n').slice(2,9).map(s=>(/at (?:[\w.]+\.)?([\w$]+)[^(]*\(.*?\/([\w.-]+)\.js/.exec(s)||[])).filter(m=>m[1]&&!(m[2]==='ink-v43'&&/drawImage|trim/.test(m[1]))).map(m=>m[1]+':'+m[2].replace(/arcade-|-v43|-v44/g,''))[0]||'?';const k=(main?'':'off ')+(op==='source-over'?'':op+' ')+(this.filter&&this.filter!=='none'?'FILTER ':'')+(this.shadowBlur>0?'SHADOW ':'')+L;M.who[k]=(M.who[k]||0)+px;M.num[k]=(M.num[k]||0)+1;}}
    return raw.apply(this,arguments);};}
  for(const n of ['createRadialGradient','createLinearGradient','getImageData','putImageData','createPattern']){const raw=P[n];P[n]=function(){slow(n);return raw.apply(this,arguments);};}
  const make=document.createElement;document.createElement=function(t){if(String(t).toLowerCase()==='canvas')slow('newCanvas');return make.apply(this,arguments);};
}
(async()=>{
  await new Promise(done=>server.listen(0,'127.0.0.1',done));
  const browser=await chromium.launch(),out=[];
  const JOBS=Number(E.PERF_JOBS)||1,line=SEGS.slice(); // PERF_JOBS 는 PERF_COUNT=only(시간을 재지 않는 셈)일 때만 1보다 크게
  await Promise.all(Array.from({length:JOBS},async()=>{while(line.length){const seg=line.shift(),row={seg};
    for(const count of E.PERF_COUNT==='0'?[false]:E.PERF_COUNT==='only'?[true]:[false,true]){
      const context=await browser.newContext({viewport:{width:360,height:640},deviceScaleFactor:2,isMobile:true,hasTouch:true});
      await context.addInitScript('window.__count='+count+';('+instrument+')()');
      if(LITE)await context.addInitScript(()=>Object.defineProperty(Navigator.prototype,'deviceMemory',{configurable:true,get:()=>2}));
      const page=await context.newPage(),cdp=await context.newCDPSession(page),errors=[];page.on('pageerror',e=>errors.push(String(e.message).split('\n')[0]));
      await page.goto('http://127.0.0.1:'+server.address().port+'/arcade.html'+QUERY,{waitUntil:'load',timeout:180000});
      await page.waitForFunction(()=>window.HapilArcadeApp&&HapilArcadeApp.getState().mode,null,{timeout:120000});
      const info=await page.evaluate(i=>{HapilArcadeApp.debugState().jumpSegment(i,true);const s=(window.HapilArcade||{}).SEGMENTS;return s?[s[i].stage+1,s[i].type||s[i].kind||'',s[i].name||''].join(' '):'';},seg);
      await page.waitForFunction(()=>{const a=HapilArcadeApp.getState();return a.mode==='playing'&&!a.loading.length;},null,{timeout:60000}).catch(()=>{});
      await page.evaluate(()=>{setInterval(()=>{const st=HapilArcadeApp.debugState().state;if(st&&st.player){st.player.invulnerableUntil=st.tick+999;if(st.boss&&st.boss.maxHp&&st.boss.hp<st.boss.maxHp*.6)st.boss.hp=st.boss.maxHp*.6;}},100);});
      await page.waitForTimeout(SETTLE*1000);
      if(!count)await cdp.send('Emulation.setCPUThrottlingRate',{rate:CPU});
      await cdp.send('Performance.enable');const metric=async()=>Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m=>[m.name,m.value]));
      if(PROFILE&&!count){await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:400});await cdp.send('Profiler.start');}
      const h0=await metric();await page.evaluate(()=>{__m.on=true;});await page.waitForTimeout(SECONDS*1000);
      const m=await page.evaluate(()=>{__m.on=false;const c=document.getElementById('arcade-canvas'),a=HapilArcadeApp.getState();return {...__m,screen:c.width*c.height,bullets:a.bullets,seg:a.seg,lite:a.lite,stage:a.stage};});const h1=await metric();
      if(!count){const js=m.js.sort((a,b)=>a-b),gap=m.gap.sort((a,b)=>a-b);Object.assign(row,{info,at:m.stage+' '+m.seg,bullets:m.bullets,fps:r1(m.js.length/SECONDS),js:[pick(js,.5),pick(js,.95),pick(js,1)],gap95:pick(gap,.95)});
        if(PROFILE){const p=(await cdp.send('Profiler.stop')).profile,by=new Map(p.nodes.map(n=>[n.id,n])),self={};let tot=0;p.samples.forEach((s,i)=>{const f=by.get(s).callFrame,d=p.timeDeltas[i]||0;if(f.functionName==='(idle)')return;tot+=d;const k=(f.functionName||'anon')+' '+(f.url?path.basename(f.url.split('?')[0]).replace(/arcade-|-v43|-v44|\.js/g,'')+':'+(f.lineNumber+1):'');self[k]=(self[k]||0)+d;});row.top=Object.entries(self).sort((a,b)=>b[1]-a[1]).slice(0,28).map(([k,v])=>r1(v/tot*100)+'% '+k);}}
      else{const n=Math.max(1,m.js.length);row.screens=r1(m.px/m.screen/n);row.offScreens=r1(m.off/m.screen/n);row.blendScreens=r1(m.bpx/m.screen/n);row.calls=Math.round(m.calls/n);row.slow=Object.fromEntries(Object.entries(m.slow).map(([k,v])=>[k,r1(v/n)]));row.blends=Object.entries(m.num).filter(([k])=>/multiply|screen|color|soft|FILTER|SHADOW/.test(k)).sort((a,b)=>b[1]-a[1]).slice(0,10).map(([k,v])=>'x'+r1(v/n)+' '+k);row.big=Object.entries(m.who).sort((a,b)=>b[1]-a[1]).slice(0,Number(E.PERF_TOP)||14).map(([k,v])=>r1(v/m.screen/n)+' x'+r1(m.num[k]/n)+' '+k);}
      if(errors.length)row.errors=errors.slice(0,3);await context.close();}
    out.push(row);console.log(JSON.stringify(row));}}));
  await browser.close();server.close();
})().catch(e=>{console.error(e);process.exit(1);});
