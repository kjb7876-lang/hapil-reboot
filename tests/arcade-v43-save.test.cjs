'use strict';
/* 저장·불러오기와 세이브 파일(사용자 12-26 "저장불러오기등도 그리고 세이브파일로 이어서 할 수 있게"). */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const A=require('../src/arcade-v43.js'),S=require('../src/arcade-save-v43.js'),C=require('../src/arcade-chapters-v43.js');
const read=p=>fs.readFileSync(path.join(__dirname,'..',p),'utf8');
const SAVE='hapil-arcade-save-v43',CHECK='hapil-arcade-checkpoint-v43',RUN='hapil.ai-party.expedition.campaign.v1',SETTINGS='hapil-arcade-settings-v43';
function store(init={},limit=Infinity){
 const m=new Map(Object.entries(init));
 return {m,limit,getItem:k=>m.has(k)?m.get(k):null,removeItem:k=>{m.delete(k);},
  setItem(k,v){let n=String(v).length;for(const [x,y] of m)if(x!==k)n+=y.length;if(n>this.limit)throw new Error('QuotaExceededError');m.set(k,String(v));}};
}
function cleared(n,d='normal'){let p=A.Progress.fresh();for(let i=0;i<n;i++)p=A.Progress.record(p,{stage:i,stars:2,score:10*(i+1)},d);return JSON.stringify(Object.assign(p,{difficulty:d}));}
const checkpoint=(stage,at)=>JSON.stringify({v:1,layout:44,stage,seg:A.STAGES[stage].first+2,hero:'memory',difficulty:'normal',at});

test('a save file carries the whole game state to another device and round-trips',()=>{
 const a=store({[SAVE]:cleared(14),[CHECK]:checkpoint(14,1000),'hapil-arcade-grove-v1':'{"fed":5}','hapil-arcade-lang-v43':'ko','hapil-store-v1':'{"adfree":true}'});
 const text=S.pack(S.capture(a,5000)),b=S.unpack(text);assert(b);assert.equal(b.at,5000);
 assert.equal(b.keys['hapil-arcade-grove-v1'],'{"fed":5}');
 assert(!('hapil-store-v1' in b.keys),'purchases never travel in a save file');assert(!('hapil-arcade-lang-v43' in b.keys),'language belongs to the device');
 const other=store({[SAVE]:cleared(3,'gentle'),'hapil-arcade-chapters-v43':'{"v":2}','hapil-store-v1':'{"adfree":false}'});
 assert.equal(S.apply(other,b,9e12),true);
 assert.equal(other.getItem(SAVE),a.getItem(SAVE));assert.equal(other.getItem('hapil-arcade-chapters-v43'),null,'loading replaces, it does not mix two runs');
 assert.equal(other.getItem('hapil-store-v1'),'{"adfree":false}');
 const cp=JSON.parse(other.getItem(CHECK));assert.equal(cp.at,9e12,'an old file still resumes mid-stage (checkpoints expire after 30 days)');assert.equal(cp.seg,A.STAGES[14].first+2);
});

test('damaged, edited, foreign or oversized files are refused',()=>{
 const text=S.pack(S.capture(store({[SAVE]:cleared(5)}),1));assert(S.unpack('\ufeff'+text),'a byte order mark added by an editor is fine');
 for(const bad of ['','hello','[]','null',text.slice(0,-20),text.replace('"score','"scorf').replace('cleared','clearex'),text.replace('HAPIL','OTHER'),' '.repeat(2000001)])assert.equal(S.unpack(bad),null,bad.slice(0,30));
 for(const bad of [null,7,{},{game:'HAPIL',kind:'save',v:1,keys:{}},{game:'HAPIL',kind:'save',v:1,keys:{[SAVE]:'{"cleared":3}'}}])assert.equal(S.clean(bad),null);
 const extra=S.clean({game:'HAPIL',kind:'save',v:1,at:1,keys:{[SAVE]:cleared(1),evil:'x',[CHECK]:7}});assert.deepEqual(Object.keys(extra.keys),[SAVE],'only known text values survive');
});

test('a load that does not fit puts everything back',()=>{
 const mine={[SAVE]:cleared(2),'hapil-arcade-grove-v1':'{"mine":1}'},d=store(mine),big=S.capture(store({[SAVE]:cleared(20),'hapil-arcade-chapters-v43':'x'.repeat(5000)}),1);
 d.limit=2500;assert.equal(S.apply(d,big,2),false);assert.deepEqual(Object.fromEntries(d.m),mine);
 assert.equal(S.apply(d,{junk:1},2),false);assert.deepEqual(Object.fromEntries(d.m),mine);
});

test('when the browser refuses to write, the file still carries the current progress',()=>{
 const stale=store({[SAVE]:cleared(3),'hapil-arcade-grove-v1':'{"fed":1}'}),b=S.capture(stale,1,{[SAVE]:cleared(9),'not-a-save-key':'x'});
 assert.equal(b.keys[SAVE],cleared(9));assert.equal(b.keys['hapil-arcade-grove-v1'],'{"fed":1}');assert(!('not-a-save-key' in b.keys));
 assert(S.unpack(S.pack(S.capture(store(),1,{[SAVE]:cleared(2)}))),'loadable even if nothing was ever stored');
});

test('sound and control settings only fill an empty device',()=>{
 const b=S.capture(store({[SAVE]:cleared(1),[SETTINGS]:'{"music":0}'}),1),fresh=store(),used=store({[SETTINGS]:'{"music":1}'});
 S.apply(fresh,b,2);S.apply(used,b,2);assert.equal(fresh.getItem(SETTINGS),'{"music":0}');assert.equal(used.getItem(SETTINGS),'{"music":1}');
});

test('three slots and the undo record survive damage to the slot store',()=>{
 const d=store(),s=S.readSlots(d);assert.deepEqual(s.slots,[null,null,null]);assert.equal(s.undo,null);
 s.slots[1]=S.capture(store({[SAVE]:cleared(4)}),77);s.undo=s.slots[1];assert.equal(S.writeSlots(d,s),true);
 const r=S.readSlots(d);assert.equal(r.slots[1].at,77);assert(r.undo);assert.equal(r.slots[0],null);
 d.setItem(S.SLOTS_KEY,'{"slots":[1,{"game":"HAPIL"}],"undo":[]}');assert.deepEqual(S.readSlots(d),{v:1,slots:[null,null,null],undo:null});
 d.setItem(S.SLOTS_KEY,'{oops');assert.deepEqual(S.readSlots(d).slots,[null,null,null]);
 d.limit=10;assert.equal(S.writeSlots(d,s),false);
 assert(!S.KEYS.includes(S.SLOTS_KEY),'slots do not nest inside a save');
});

test('the summary names the stage that continue will open',()=>{
 let i=S.describe(S.capture(store({[SAVE]:cleared(14)}),5),A);assert.equal(i.stage,14);assert.equal(i.part,A.STAGES[14].part);assert.equal(i.cleared,14);assert.equal(i.stars,28);assert.equal(i.difficulty,'normal');
 i=S.describe(S.capture(store({[SAVE]:cleared(14,'hell'),[RUN]:JSON.stringify({status:'battle',difficulty:'hell',stage:7})}),5),A);assert.equal(i.stage,6,'a running squad expedition wins, as in the app');
 assert.equal(S.fileName({stage:14},new Date(2026,11,26,9,5)),'HAPIL-STAGE15-20261226-0905.json');
});

test('a save code carries the same bundle, and older codes are still recognised as progress only',()=>{
 const b=S.capture(store({[SAVE]:cleared(6),[CHECK]:checkpoint(6,3)}),3);assert.deepEqual(S.clean(C.decode(C.encode(b))),b);
 assert.equal(S.clean(C.decode(C.encode({v:1,progress:JSON.parse(cleared(6))}))),null,'the app merges these instead');
});

test('the page has the save screen, its entry points and the script before the app',()=>{
 const html=read('arcade.html');
 for(const id of ['arcade-save-screen','arcade-save-body','save-message','save-file','save-code','arcade-save-back','arcade-save-open','arcade-save-pause','chapter-save-open','chapter-export','chapter-import','chapter-code','chapter-import-go'])assert.equal(html.split('id="'+id+'"').length,2,id);
 assert(html.indexOf('src/arcade-save-v43.js')>0&&html.indexOf('src/arcade-save-v43.js')<html.indexOf('src/arcade-app-v43.js'));
 assert.match(read('app/android/app/src/main/java/kr/hapil/arcade/MainActivity.java'),/registerPlugin\(HapilFilesPlugin\.class\)/);
});
