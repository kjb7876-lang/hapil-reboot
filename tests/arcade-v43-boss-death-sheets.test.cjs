'use strict';
/* 보스 모션 전수조사(11-17): 드라이브 CX-0135 A5 쓰러짐 8칸 시트를 같은 인물 보스에만 연결한다.
 * 이름이 다른 u203·u204·u205 시트는 일치하는 보스가 없어 쓰지 않는다. */
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..'),man=JSON.parse(fs.readFileSync(path.join(root,'media/arcade-v43/manifest.json'),'utf8'));
const app=fs.readFileSync(path.join(root,'src/arcade-app-v43.js'),'utf8');
test('violet and the first comrade have an 8-frame death strip beside their attack strip',()=>{
 for(const k of ['violet','p1_comrade']){const e=man[k+'@death.webp'];assert(e&&e.frames===8,k);assert(fs.existsSync(path.join(root,'media/arcade-v43',k+'@death.webp')));
  assert((man[k+'.webp'].motions||[]).includes('death'),k+' lists the death motion');assert(man[k+'@attack.webp'],k+' still has its attack');}
});
test('a death strip plays once by fall progress instead of looping',()=>{
 assert.match(app,/deathProg>=0&&\/@death\$\/\.test\(key\)/);assert.match(app,/deathProg=k;try\{drawArt\(fall\.actor/);
});
// 스토리월드(m0 r104) 보스 공격 4칸을 같은 이름·같은 드라이브 번호의 중간보스에 연결(사용자 11-17 "스토리월드에서 가져온 보스들은 다 공격모션 있을텐데?").
test('mid-bosses that match an m0 boss by name now attack with the m0 pose strip; look-alike or different-phase ones do not',()=>{
 for(const k of ['mb_06','mb_14','mb_15','mb_17','mb_20','mb_21','mb_27','mb_52','mb_53','mb_54']){const e=man[k+'@attack.webp'];assert(e&&e.frames===4,k);assert((man[k+'.webp'].motions||[]).includes('attack'),k);}
 // 12-09 사용자 "반복되는건 … 새로 … 모션까지": 몹·보스와 같은 그림이던 16·25·35·49 중간보스는 스토리월드 재디자인 세트(걷기·공격 6칸)로 바뀌었다.
 for(const k of ['mb_16','mb_25','mb_35','mb_49']){const e=man[k+'@attack.webp'];assert(e&&e.frames>=4&&/m0-v43\/r1395\//.test(e.source),k);assert((man[k+'.webp'].motions||[]).includes('attack'),k);}
 for(const k of ['p2_chairman','p2_beelzebub','p2_wrath'])assert.equal(man[k+'@attack.webp'].source,'media/boss-art-v43/'+k+'-attack.webp',k+' uses its own current-form artwork');
});
