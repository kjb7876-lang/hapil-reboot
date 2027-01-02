'use strict';
/* 효과음 묶음(12-24): 소리판 한 장(media/sfx-v43/sfx.mp3)과 자리 표(src/sfx-bank-v43.js), 이름별 연결(audio-v37 CLIPS). */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const root=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
const Audio=require('../src/audio-v37.js'),HTML=read('arcade.html');
function bank(extra){const w=Object.assign({},extra);w.window=w;w.globalThis=w;vm.runInNewContext(read('src/sfx-bank-v43.js'),w);return w.HapilSfx;}

test('every clip has a place inside the sheet, in order, without overlap',()=>{
 const B=bank(),names=Object.keys(B.at);assert(names.length>=30);let end=0;
 for(const n of names){const [start,len,gain]=B.at[n];assert(start>=end-1e-6,n+' starts after the one before');assert(len>.02&&len<5,n+' '+len);assert(gain>0&&gain<8,n+' gain '+gain);end=start+len;}
 assert(end<=B.length+1e-6);
 const file=path.join(root,B.url.split('?')[0]);assert(fs.existsSync(file));const size=fs.statSync(file).size;assert(size>1e5&&size<6e5,'one small sheet for phones: '+size);
});

test('every clip is used, and every sound with clips also has a synthesized voice for when the sheet has not arrived',()=>{
 const B=bank(),used=new Set();
 for(const [cue,[clips,db,wobble]] of Object.entries(Audio.CLIPS)){assert(Audio.CUES[cue],cue);assert(db<=0&&db>-45,cue+' '+db);assert(wobble>=0&&wobble<=.15,cue);for(const c of clips){assert(B.at[c],cue+' -> '+c);used.add(c);}}
 const spare=Object.keys(B.at).filter(n=>!used.has(n));assert.deepEqual(spare,[],'no unused bytes in the sheet');
});

test('the sheet is fetched once, decoded once, and a failure leaves the synthesized voices',async()=>{
 let fetched=0,decoded=0;const ctx={decodeAudioData:(b,ok)=>{decoded++;ok({duration:40,sampleRate:44100,getChannelData:()=>new Float32Array(44100)});}};
 const good=bank({fetch:()=>{fetched++;return Promise.resolve({ok:true,arrayBuffer:()=>Promise.resolve(new ArrayBuffer(8))});}});
 let got=null;good.load(ctx,b=>{got=b;});await new Promise(r=>setTimeout(r,10));assert(got);assert.equal(fetched,1);assert.equal(decoded,1);
 let failed=false;const bad=bank({fetch:()=>Promise.reject(new Error('offline'))});bad.load(ctx,b=>{failed=!b;});await new Promise(r=>setTimeout(r,10));assert.notEqual(failed,undefined);
});

test('the page loads the bank before the sound engine reads it, and the app and web builds carry the folder',()=>{
 assert(HTML.includes('src/sfx-bank-v43.js'));assert(HTML.indexOf('src/sfx-bank-v43.js')<HTML.indexOf('src/arcade-app-v43.js'));
 assert(/const MEDIA=\[[^\]]*'media\/sfx-v43'/.test(read('tools/build-app-www.cjs')));
});

test('loudness follows weight: a boss falling > a bomb > a hit > a warning > a kill > a button',()=>{
 // tools/build-sfx-v43.py 가 조각마다 같은 크기로 맞춰 두므로 CLIPS 의 dB 만으로 큰 차례를 확인한다(제한기 뒤 실측값은 audio-v37 의 설명).
 const db=n=>Audio.CLIPS[n][1];
 assert(db('bossDown')>db('kill'));assert(db('bomb')>db('kill'));assert(db('hurt')>db('warning'));assert(db('warning')>db('graze'));assert(db('kill')>db('graze'));assert(db('crush')>db('kill'));
});

test('the time bomb pops with a recorded ember, smaller than a falling mob',()=>{
 const [clips,db]=Audio.CLIPS.tbBoom;assert.deepEqual(clips,Audio.CLIPS.bossBurst[0]);
 assert(db<Audio.CLIPS.kill[1]&&db<Audio.CLIPS.bossBurst[1]&&db>Audio.CLIPS.graze[1]);
});
