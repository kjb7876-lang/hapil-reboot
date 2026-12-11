'use strict';
/* Which drawing layers cost the most on a slow phone (report only).
 * Opens arcade.html as an emulated low-end phone, plays one dense spell card, and
 *  1) counts, per drawing function, the canvas calls and the pixels they cover each frame;
 *  2) switches each of the biggest drawing functions off in turn and measures the frame rate.
 * A layer whose removal raises the frame rate a lot is where to save work.
 *   PERF_CPU=6 PERF_MEMORY=2 PERF_SEGMENT=389 node tools/perf-layers-v43.cjs
 * Needs Playwright with Chromium (CI installs it). */
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'..');
const CPU=Number(process.env.PERF_CPU)||6,MEMORY=Number(process.env.PERF_MEMORY)||2,SEG=Number(process.env.PERF_SEGMENT)||389,SECONDS=Number(process.env.PERF_SECONDS)||6,TOP=Number(process.env.PERF_TOP)||12;
const mime={'.html':'text/html','.js':'text/javascript','.json':'application/json','.webp':'image/webp','.jpg':'image/jpeg','.png':'image/png','.mp3':'audio/mpeg','.css':'text/css','.woff2':'font/woff2'};
const server=http.createServer((req,res)=>{
  let file;try{file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://local').pathname));}catch(e){res.writeHead(400).end();return;}
  if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}
  fs.stat(file,(err,stat)=>{if(err||!stat.isFile()){res.writeHead(404).end();return;}
    res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Content-Length':stat.size});fs.createReadStream(file).pipe(res);});
});
const round=n=>Math.round(n*10)/10;
// Runs in the page: wrap the game canvas's drawing calls, note the calling function, count pixels, and skip the calls of window.__skip.
function instrument(){
  const P=CanvasRenderingContext2D.prototype,names=['drawImage','fillRect','fill','stroke','fillText','strokeText','putImageData','clearRect','strokeRect'];
  window.__layers={};window.__skip=null;Error.stackTraceLimit=6;
  const caller=()=>{const lines=String(new Error().stack).split('\n');
    for(let i=3;i<lines.length;i++){const m=/at (?:Object\.|HTMLCanvasElement\.)?([\w$.]+) \(.*\/(\w[\w.-]*\.js):(\d+)/.exec(lines[i]);if(m&&m[2]!=='ink-v43.js')return m[1]+' '+m[2];}
    return '?';};
  for(const n of names){const raw=P[n];P[n]=function(){
    if(this.canvas&&this.canvas.id==='arcade-canvas'){const who=caller();
      if(window.__skip&&window.__skip.includes(who))return;
      if(window.__count){const L=window.__layers[who]||(window.__layers[who]={calls:0,px:0});L.calls++;
        let px=0;if(n==='drawImage'||n==='fillRect'||n==='clearRect'){const a=arguments,w=a.length>=5?a[a.length===9?7:3]:(a[0].width||0),h=a.length>=5?a[a.length===9?8:4]:(a[0].height||0),t=this.getTransform();px=Math.abs(w*h*(t.a*t.d-t.b*t.c));}
        else if(n==='fill'||n==='stroke')px=-1;
        if(px>0)L.px+=px;}}
    return raw.apply(this,arguments);};}
}
(async()=>{
  await new Promise(done=>server.listen(0,'127.0.0.1',done));
  const browser=await chromium.launch();
  const context=await browser.newContext({viewport:{width:360,height:640},deviceScaleFactor:2,isMobile:true,hasTouch:true,
    userAgent:'Mozilla/5.0 (Linux; Android 11; SM-A022F) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36'});
  if(MEMORY)await context.addInitScript(gb=>{Object.defineProperty(Navigator.prototype,'deviceMemory',{configurable:true,get:()=>gb});},MEMORY);
  await context.addInitScript(instrument);
  const page=await context.newPage(),cdp=await context.newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate',{rate:CPU});
  await page.goto('http://127.0.0.1:'+server.address().port+'/arcade.html',{waitUntil:'load',timeout:180000});
  await page.waitForFunction(()=>window.HapilArcadeApp&&HapilArcadeApp.getState().mode,null,{timeout:120000});
  await page.evaluate(i=>HapilArcadeApp.debugState().jumpSegment(i,false),SEG);
  await page.waitForFunction(()=>{const a=HapilArcadeApp.getState();return a.mode==='playing'&&!a.loading.length;},null,{timeout:60000}).catch(()=>{});
  await page.evaluate(()=>{setInterval(()=>{const st=HapilArcadeApp.debugState().state;if(st&&st.player){st.player.invulnerableUntil=st.tick+999;st.player.hp=Math.max(st.player.hp,3);}},250);
    window.__frames=0;const count=()=>{window.__frames++;requestAnimationFrame(count);};requestAnimationFrame(count);});
  await page.waitForTimeout(3000); // first draws bake sprites; let that settle
  const fps=async skip=>{await page.evaluate(k=>{window.__skip=k;},skip);await page.waitForTimeout(1000);
    const a=await page.evaluate(()=>[window.__frames,performance.now()]);await page.waitForTimeout(SECONDS*1000);
    const b=await page.evaluate(()=>[window.__frames,performance.now(),HapilArcadeApp.getState()]);
    return {fps:round((b[0]-a[0])/((b[1]-a[1])/1000)),frameMs:round(b[2].frameMs),bullets:b[2].bullets,seg:b[2].seg,lite:b[2].lite};};
  // 1) what each drawing function asks of the canvas, per frame
  const f0=await page.evaluate(()=>{window.__layers={};window.__count=true;return window.__frames;});
  await page.waitForTimeout(SECONDS*1000);
  const counted=await page.evaluate(()=>{window.__count=false;return {frames:window.__frames,layers:window.__layers,canvas:[document.getElementById('arcade-canvas').width,document.getElementById('arcade-canvas').height]};});
  const frames=Math.max(1,counted.frames-f0),screen=counted.canvas[0]*counted.canvas[1];
  const layers=Object.entries(counted.layers).map(([who,L])=>({who,callsPerFrame:round(L.calls/frames),screensPerFrame:Math.round(L.px/frames/screen*100)/100}))
    .sort((a,b)=>b.screensPerFrame-a.screensPerFrame||b.callsPerFrame-a.callsPerFrame);
  // 2) switch the biggest ones off one at a time
  const base=await fps(null),trials=[];
  const pick=[...layers.slice(0,TOP)];for(const L of [...layers].sort((a,b)=>b.callsPerFrame-a.callsPerFrame).slice(0,4))if(!pick.includes(L))pick.push(L);
  for(const L of pick){const r=await fps([L.who]);trials.push({off:L.who,fps:r.fps,gain:round(r.fps-base.fps),frameMs:r.frameMs});}
  const all=await fps(pick.map(L=>L.who));
  console.log(JSON.stringify({phone:{cpuSlowdown:CPU,deviceMemoryGb:MEMORY,segment:SEG,canvas:counted.canvas},baseline:base,allListedOff:all,
    layers:layers.slice(0,25),switchedOff:trials.sort((a,b)=>b.gain-a.gain)},null,1));
  await browser.close();server.close();
})().catch(e=>{console.error(e);process.exit(1);});
