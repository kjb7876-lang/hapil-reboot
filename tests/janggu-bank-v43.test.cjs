'use strict';
// 리듬 레이저의 장구·가야금 소리(12-22): 은행 파일을 풀어 쓰고, 덩은 두 가죽을 함께, 가야금은 배경음의 음계를 따른다.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const bank=require('../src/janggu-bank-v43.js');globalThis.HapilJanggu=bank;
const audio=require('../src/audio-v37.js'),Rhythm=require('../src/arcade-laser-rhythm-v43.js');
const CLIPS=Object.fromEntries(bank.names.map(n=>[n,bank.decode(n).samples]));
function fixture(autoEnd=true){
 const starts=[],node=x=>Object.assign({connect(){},disconnect(){}},x),param=()=>({value:0,setValueAtTime(){},exponentialRampToValueAtTime(){}});let gain=null;
 const ctx={state:'running',currentTime:0,sampleRate:44100,destination:{},createGain(){return gain=node({gain:param()});},createDynamicsCompressor(){return node({threshold:param(),knee:param(),ratio:param(),attack:param(),release:param()});},
  createBuffer(c,n,r){const d=new Float32Array(n);return {length:n,sampleRate:r,getChannelData:()=>d};},createOscillator(){return node({frequency:param(),start(){},stop(){}});},createBiquadFilter(){return node({frequency:param(),Q:param()});},createStereoPanner(){return node({pan:param()});},
  createBufferSource(){return node({playbackRate:{value:1},start(){const data=this.buffer.getChannelData();starts.push({name:Object.keys(CLIPS).find(n=>CLIPS[n].length===data.length&&CLIPS[n].every((v,i)=>v===data[i])),rate:this.playbackRate.value,gain:gain.gain.value});if(autoEnd)this.onended();},stop(){}});}};
 let t=0;const fx=audio.create({AudioContext:function(){return ctx;},now:()=>t+=1000});fx.unlock();return {fx,starts};
}
test('bank holds four short clips that start at once, peak near full scale and fade to silence',()=>{
 assert.deepEqual(bank.names,['kung','deok','string64','string70']);assert.equal(bank.decode('없음'),null);
 for(const n of bank.names){const {rate,samples:x}=bank.decode(n),peak=x.reduce((m,v)=>Math.max(m,Math.abs(v)),0),at=x.findIndex(v=>Math.abs(v)>peak*.2);
  assert(x.length/rate<.8,n+' 길이');assert(peak>.9&&peak<=1,n+' 최고 '+peak);assert(at/rate<.006,n+' 은 누르는 순간 나야 한다');assert(x.slice(-40).every(v=>Math.abs(v)<.01),n+' 끝이 뚝 끊긴다');}
 assert(fs.statSync(path.join(__dirname,'../src/janggu-bank-v43.js')).size<75000);
});
test('kung, deok and deong are three different strikes',()=>{
 const {fx,starts}=fixture(),hit=n=>{starts.length=0;assert(fx.play(n,0),n);return starts.map(s=>s.name);};
 assert.deepEqual(hit('noteKung'),['kung']);assert.deepEqual(hit('noteDeok'),['deok']);assert.deepEqual(hit('noteDung'),['kung','deok']);
});
test('gayageum notes follow the scale of the boss music that is playing',()=>{
 const {fx,starts}=fixture(),scale={boss:[4,7,9,11,2],boss2:[9,0,2,4,7],boss3:[2,5,7,9,0],final:[2,5,7,9,0]}; // 음이름(도=0): 미·라·레 계면조
 for(const track of ['boss','boss2','boss3','final']){fx.tune(track);let prev=0;
  for(let i=0;i<5;i++){starts.length=0;assert(fx.play('notePluck'+i,0));const [note,low]=starts,midi=Number(note.name.replace('string',''))+Math.log2(note.rate)*12;
   assert(Math.abs(midi-Math.round(midi))<1e-6&&scale[track].includes(Math.round(midi)%12)&&midi>prev,`${track} ${i}번 음 ${midi}`);assert(note.rate>.8&&note.rate<1.25,'원음에서 너무 멀다');assert.equal(low.name,'kung');assert(low.gain<note.gain);prev=midi;}}
 fx.tune('field');assert(fx.play('notePluck0',0),'모르는 곡이면 기본 음계');
});
test('a laser note is still heard when every voice is taken',()=>{
 const {fx}=fixture(false);for(let i=0;i<40;i++)fx.play('noteDung',0);
 assert(fx.stats().voices>=28);assert.equal(fx.play('graze',0),false,'덜 중요한 소리는 버린다');
 for(const tone of ['k','t','d',0,1,2,3,4])assert(fx.play(Rhythm.cueOf({tone}),0),'음표 '+tone);
});
test('arcade.html loads the bank before the sound engine',()=>{
 const html=fs.readFileSync(path.join(__dirname,'../arcade.html'),'utf8');assert(html.indexOf('janggu-bank-v43.js')>0&&html.indexOf('janggu-bank-v43.js')<html.indexOf('audio-v37.js'));
});
