'use strict';
// 화면 파일(src/arcade-app-v43.js)은 한 함수 안에 선언이 수백 개 있다. 같은 이름을 두 번 선언하면 뒤의 값이 앞의 값을 말없이 덮는다:
// 1-2 에 탄 테두리 굵기 RIM 을 보스 테두리 자리표가 덮어 보스전 탄이 한 알도 그려지지 않았는데 오류 하나 나지 않았다.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const src=fs.readFileSync(path.join(__dirname,'..','src','arcade-app-v43.js'),'utf8');
function declared(line){ // 한 줄의 var 선언에서 맨 바깥 쉼표로 나뉜 이름들
 const t=line.slice(6),out=[];let depth=0,quote='',cur='';
 const push=()=>{const m=/^\s*([A-Za-z_$][\w$]*)/.exec(cur);if(m)out.push(m[1]);cur='';};
 for(let i=0;i<t.length;i++){const c=t[i];
  if(quote){if(c==='\\')i++;else if(c===quote)quote='';continue;}
  if(c==='"'||c==="'"||c==='`'){quote=c;continue;}
  if(c==='/'&&t[i+1]==='/')break;if(c==='/'&&t[i+1]==='*'){const e=t.indexOf('*/',i);i=e<0?t.length:e+1;continue;}
  if('([{'.includes(c))depth++;else if(')]}'.includes(c))depth--;else if(c===';'&&!depth)break;else if(c===','&&!depth){push();continue;}
  cur+=c;}
 push();return out;}
test('no two declarations at the top of the app file share a name',()=>{
 const seen=new Map(),twice=[];
 src.split('\n').forEach((line,i)=>{
  const fn=/^  function ([A-Za-z_$][\w$]*)\(/.exec(line),names=fn?[fn[1]]:line.startsWith('  var ')?declared(line):[];
  for(const n of names){if(seen.has(n))twice.push(`${n} (${seen.get(n)}, ${i+1})`);else seen.set(n,i+1);}});
 assert.ok(seen.size>500,'names '+seen.size);assert.deepEqual(twice,[]);
});
