'use strict';
/* Phone performance report for arcade.html (report only; numbers rank builds, they are not a real device).
 * Serves the repo, opens arcade.html as an emulated phone, then plays the first segment and the three
 * densest spell cards (most bullets on screen, normal difficulty) with the player kept alive.
 *   node tools/perf-phone-v43.cjs            CPU 4x slower (mid-range phone)
 *   PERF_CPU=6 PERF_MEMORY=2 node ...         CPU 6x slower, page sees 2GB memory (low-end: the game picks light graphics)
 *   PERF_PROFILE=1 node ...                   also list the functions that took the most time in each dense card
 * Needs Playwright with Chromium (CI installs it). */
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const PROFILE=process.env.PERF_PROFILE==='1',CPU=Number(process.env.PERF_CPU)||4,MEMORY=Number(process.env.PERF_MEMORY)||0,SECONDS=Number(process.env.PERF_SECONDS)||10;
// Densest spell cards on mobile normal (tools/measure-density-v43.cjs with the app's entranceAll/compact settings, 2026-12-11).
const SEGMENTS=[{label:'first segment',seg:0},{label:'stage 30 densest card',seg:389},{label:'stage 46 dense card',seg:574},{label:'stage 51 dense card',seg:631}];
const mime={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.mp3':'audio/mpeg','.css':'text/css','.woff2':'font/woff2'};
const server=http.createServer((req,res)=>{
  let file;try{file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://local').pathname));}catch(e){res.writeHead(400).end();return;}
  if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}
  fs.stat(file,(err,stat)=>{if(err||!stat.isFile()){res.writeHead(404).end();return;}
    res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Content-Length':stat.size});fs.createReadStream(file).pipe(res);});
});
const round=n=>Math.round(n*10)/10;
function topFunctions(profile,limit){ // self time per function from a CPU profile, as percent of the sampled time
  const byId=new Map(profile.nodes.map(n=>[n.id,n])),self=new Map();let total=0;
  for(let i=0;i<profile.samples.length;i++){const n=byId.get(profile.samples[i]),dt=profile.timeDeltas[i]||0;total+=dt;
    const f=n.callFrame,key=(f.functionName||'(anonymous)')+' '+(f.url?path.basename(f.url.split('?')[0])+':'+(f.lineNumber+1):'');self.set(key,(self.get(key)||0)+dt);}
  return [...self].sort((a,b)=>b[1]-a[1]).slice(0,limit).map(([k,v])=>round(v/total*100)+'% '+k.trim());
}
function tabMemory(){ // largest Chromium renderer = the game tab (proportional set size, MB)
  const kids=[];
  for(const pid of fs.readdirSync('/proc').filter(n=>/^\d+$/.test(n))){
    try{const cmd=fs.readFileSync('/proc/'+pid+'/cmdline','utf8');if(!cmd.includes('--type=renderer'))continue;
      kids.push(Number(/Pss:\s+(\d+)/.exec(fs.readFileSync('/proc/'+pid+'/smaps_rollup','utf8'))[1])/1024);}catch(e){}
  }
  return kids.length?round(Math.max(...kids)):null;
}
(async()=>{
  await new Promise(done=>server.listen(0,'127.0.0.1',done));
  const base='http://127.0.0.1:'+server.address().port+'/arcade.html';
  const browser=await chromium.launch();
  const context=await browser.newContext({viewport:{width:360,height:640},deviceScaleFactor:2,isMobile:true,hasTouch:true,
    userAgent:'Mozilla/5.0 (Linux; Android 11; SM-A022F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36'});
  if(MEMORY)await context.addInitScript(gb=>{Object.defineProperty(Navigator.prototype,'deviceMemory',{configurable:true,get:()=>gb});},MEMORY);
  const page=await context.newPage(),cdp=await context.newCDPSession(page),errors=[];
  page.on('pageerror',e=>errors.push(String(e.message).split('\n')[0]));
  await cdp.send('Performance.enable');await cdp.send('HeapProfiler.enable');
  await cdp.send('Emulation.setCPUThrottlingRate',{rate:CPU});
  const t0=Date.now();
  await page.goto(base,{waitUntil:'load',timeout:180000});
  await page.waitForFunction(()=>window.HapilArcadeApp&&HapilArcadeApp.getState().mode,null,{timeout:120000});
  const boot={loadMs:Date.now()-t0,mode:await page.evaluate(()=>HapilArcadeApp.getState().mode),
    domContentLoadedMs:await page.evaluate(()=>Math.round(performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd))};
  const metric=async()=>Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(m=>[m.name,m.value]));
  const report={phone:{width:360,height:640,dpr:2,cpuSlowdown:CPU,deviceMemoryGb:MEMORY||'browser default',seconds:SECONDS},boot,segments:[]};
  for(const s of SEGMENTS){
    const started=await page.evaluate(i=>{const d=HapilArcadeApp.debugState();const r=d.jumpSegment(i,false);return r&&r.mode;},s.seg);
    await page.waitForFunction(()=>{const a=HapilArcadeApp.getState();return a.mode==='playing'&&!a.loading.length;},null,{timeout:60000}).catch(()=>{});
    await page.evaluate(()=>{ // keep the player alive and count real frames
      clearInterval(window.__keep);window.__keep=setInterval(()=>{const st=HapilArcadeApp.debugState().state;if(st&&st.player){st.player.invulnerableUntil=st.tick+999;st.player.hp=Math.max(st.player.hp,3);}},250);
      const run=window.__run=(window.__run||0)+1;let last=0;window.__frames=0;window.__slow=0;window.__bullets=0;
      const count=t=>{if(run!==window.__run)return;if(last&&t-last>50)window.__slow++;last=t;window.__frames++;const a=HapilArcadeApp.getState();if(a.bullets>window.__bullets)window.__bullets=a.bullets;requestAnimationFrame(count);};
      requestAnimationFrame(count);
    });
    const profiling=PROFILE&&s.seg>0;if(profiling){await cdp.send('Profiler.enable');await cdp.send('Profiler.setSamplingInterval',{interval:500});await cdp.send('Profiler.start');}
    const a=await metric();await page.waitForTimeout(SECONDS*1000);const b=await metric();
    const prof=profiling?(await cdp.send('Profiler.stop')).profile:null;
    const got=await page.evaluate(()=>{window.__run++;const a=HapilArcadeApp.getState();return {frames:window.__frames,slow:window.__slow,bullets:window.__bullets,mode:a.mode,lite:a.lite,scale:a.scale,frameMs:a.frameMs,seg:a.seg};});
    const wall=b.Timestamp-a.Timestamp;
    report.segments.push({label:s.label,segment:s.seg,started,endMode:got.mode,endSegment:got.seg,fps:round(got.frames/wall),framesOver50ms:got.slow,
      gameFrameMs:round(got.frameMs),mostBullets:got.bullets,lightGraphics:got.lite,canvasScale:got.scale,
      cpuPercent:round((b.TaskDuration-a.TaskDuration)/wall*100),scriptPercent:round((b.ScriptDuration-a.ScriptDuration)/wall*100),...(prof?{topFunctions:topFunctions(prof,25)}:{})});
  }
  await cdp.send('Emulation.setCPUThrottlingRate',{rate:1});await cdp.send('HeapProfiler.collectGarbage');
  const m=await metric();report.memory={heapMb:round(m.JSHeapUsedSize/1048576),tabMb:tabMemory()};
  report.pageErrors=errors.slice(0,5);
  await browser.close();server.close();
  console.log(JSON.stringify(report,null,1));
})().catch(e=>{console.error(e);process.exit(1);});
