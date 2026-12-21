'use strict';
/* HR-스토어1(12-18): 원스토어 심사는 앱 안의 다른 스토어(구글 플레이) 링크를 반려 사유로 본다.
 * 원스토어판 묶음에는 play.google.com 링크와 "Play 스토어" 안내가 없어야 하고, 오래된 WebView 안내 자체는 남아야 한다.
 * 웹판(arcade.html)은 그대로 둔다. */
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('fs'),path=require('path'),os=require('os'),cp=require('child_process'),vm=require('vm');
const root=path.join(__dirname,'..');
function build(store){const out=fs.mkdtempSync(path.join(os.tmpdir(),'hapil-www-'));
  cp.execFileSync(process.execPath,[path.join(root,'tools/build-app-www.cjs'),out,'--store='+store],{stdio:'pipe'});
  const html=fs.readFileSync(path.join(out,'index.html'),'utf8');fs.rmSync(out,{recursive:true,force:true});return html;}
function guardNote(html,lang){const i=html.indexOf('<script id="old-webview-guard">');assert(i>0,'guard kept');
  const code=html.slice(i,html.indexOf('</script>',i)).replace(/^<script[^>]*>/,'');const kids=[];
  const doc={body:{appendChild:n=>kids.push(n)},getElementById:()=>null,createElement:t=>({tagName:t,style:{},setAttribute(){},appendChild(c){(this.kids||(this.kids=[])).push(c);}}),addEventListener:(k,f)=>{if(k==='DOMContentLoaded')f();}};
  vm.runInNewContext(code,{window:{navigator:{language:lang},addEventListener(){},Function:function(){throw new SyntaxError('old');}},document:doc,Object});
  assert.equal(kids.length,1,'old WebView still gets a notice');return kids[0];}
for(const store of ['none','onestore'])test(store+' app bundle has no Google Play link or Play Store wording',()=>{ // 12-20 결정으로 원스토어 첫 출시판은 none 이다
  const html=build(store);
  assert.doesNotMatch(html,/play\.google\.com/);assert.doesNotMatch(html,/Play 스토어|Play Store|market:\/\//);
  for(const lang of ['ko-KR','en-US']){const note=guardNote(html,lang),texts=JSON.stringify(note.kids.map(k=>[k.textContent,k.href]));
    assert.match(texts,/WebView/);assert.doesNotMatch(texts,/play\.google|Play/);}
});
test('web page keeps its WebView update link',()=>{assert.match(fs.readFileSync(path.join(root,'arcade.html'),'utf8'),/play\.google\.com\/store\/apps\/details\?id=com\.google\.android\.webview/);});
