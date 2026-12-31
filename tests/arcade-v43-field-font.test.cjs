'use strict';
// 화면 글꼴 조각(12-31): 휴대폰에 한글 명조가 없어도 게임 글이 고딕으로 떨어지지 않는다. 굽기: tools/build-field-font-v43.py
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const root=path.join(__dirname,'..'),read=f=>fs.readFileSync(path.join(root,f),'utf8');
test('the bundled Korean serif covers every Hangul letter the arcade writes',()=>{
  const have=new Set(read('media/fonts/hapil-serif-kr.txt').trim()),miss=new Map();
  for(const f of fs.readdirSync(path.join(root,'src')).filter(n=>/^(arcade|hero|ink).*\.js$/.test(n)).map(n=>'src/'+n).concat('arcade.html')){
    const text=read(f).replace(/\/\*[\s\S]*?\*\//g,'').replace(/(^|[^:])\/\/[^\n]*/g,'$1');for(const ch of text)if(ch>='가'&&ch<='힣'&&!have.has(ch))miss.set(ch,f);}
  assert.deepEqual([...miss],[],'run tools/build-field-font-v43.py again');
});
test('both weights ship small and are used for Hangul, digits and marks only',()=>{
  for(const w of ['500','700']){const n=fs.statSync(path.join(root,'media/fonts/hapil-serif-kr-'+w+'.woff2')).size;assert(n>60000&&n<200000,w+' '+n);}
  const src=read('src/hero-memory-v43.js'),range=/unicodeRange:'([^']+)'/.exec(src);assert(range);assert(/U\+AC00-D7A3/.test(range[1]));assert(!/U\+41|U\+61|U\+4E00/i.test(range[1]),'letters and Han of other languages keep their own fonts');
});
