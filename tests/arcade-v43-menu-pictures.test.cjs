'use strict';
// 그림이 된 두 메뉴(12-25): 보스 도록(보스 체험)과 그림 규칙(규칙 첫 두 쪽)
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),path=require('path');
const ROOT=path.join(__dirname,'..'),read=p=>fs.readFileSync(path.join(ROOT,p),'utf8');
const Arcade=require('../src/arcade-v43.js');
const LANGS=['en','ja','zh-Hans','zh-Hant','es','pt-BR','hi','fr','id','vi','th','tr','ru','ar'];

// 두 모듈이 쓰는 만큼만 흉내 낸 문서
function page(){
  const ids={};
  class Node{
    constructor(tag){this.tag=tag;this.children=[];this.attrs={};this.dataset={};this.listeners={};this.hidden=false;this.vars={};this.names=new Set();
      const node=this;this.style={setProperty:(k,v)=>{node.vars[k]=v;}};
      this.classList={add:c=>node.names.add(c),remove:c=>node.names.delete(c),contains:c=>node.names.has(c),toggle:(c,on)=>on?node.names.add(c):node.names.delete(c)};}
    set className(v){this.names=new Set(v.split(' '));}get className(){return [...this.names].join(' ');}
    set textContent(v){this.children=[];this.own=String(v);}get textContent(){return (this.own||'')+this.children.map(c=>c.textContent).join('');}
    get firstChild(){return this.children[0]||null;}
    setAttribute(k,v){this.attrs[k]=v;}appendChild(n){this.children.push(n);return n;}
    insertBefore(n,at){const i=at?this.children.indexOf(at):this.children.length;this.children.splice(i,0,n);return n;}
    addEventListener(k,f){this.listeners[k]=f;}click(){this.listeners.click();}focus(){}
    querySelector(sel){const cls=sel.slice(1);const find=n=>n.children.reduce((r,c)=>r||(c.names.has(cls)?c:find(c)),null);return find(this);}
    get offsetWidth(){return 1;}
  }
  return {Node,document:{baseURI:'https://game.test/',createElement:t=>new Node(t),getElementById:id=>ids[id]||(ids[id]=new Node('div'))},ids};
}
function load(file,global){const code=read(file);new Function('window','globalThis','URL',code)(global,global,URL);return global;}

test('every stage has its own ink portrait, and it is the last form of the boss the player meets there',()=>{
  const list=/BOSSES = '''([\s\S]*?)'''/.exec(read('tools/build-boss-book-v43.py'))[1].split(/\s+/).filter(Boolean);
  assert.equal(list.length,Arcade.STAGES.length);
  list.forEach((name,i)=>{
    // 모습이 바뀌는 보스(10·27·29)는 마지막 모습 — 도록이 부르는 이름도 마지막 모습의 이름이다
    const last=Arcade.segArt(Arcade.SEGMENTS.filter(g=>g.stage===i&&g.kind==='card'&&!g.mid).pop());
    assert.ok(name===last||name===(Arcade.FORM_BASE||{})[last],'STAGE '+(i+1)+' '+name+' / '+last);
    const file=path.join(ROOT,'media/arcade-v43-ink/bosses',String(i+1).padStart(2,'0')+'.webp');
    assert.ok(fs.statSync(file).size>4000,file);
  });
});

test('the boss book opens on the newest beaten boss and never tells the name of one still to come',()=>{
  const p=page(),started=[];const w=load('src/arcade-bossbook-v43.js',{document:p.document});
  assert.equal(w.HapilBossBook.FACE.length,52);
  const cleared=[...Array(12).keys()],names=i=>'보스'+(i+1);
  w.HapilBossBook.open({stages:Arcade.STAGES,cleared,stars:{},text:(s,v)=>s.replace('{n}',v?v.n:''),starText:n=>'★'.repeat(n),name:names,start:i=>started.push(i)});
  const part=Arcade.STAGES[11].part,cells=p.ids['boss-grid'].children;
  assert.equal(p.ids['boss-parts'].children.length,8);
  assert.equal(cells.length,Arcade.STAGES.filter(g=>g.part===part).length);
  assert.equal(p.ids['boss-name'].attrs['aria-label'],'보스12');
  for(const c of cells){
    const i=+c.dataset.stage,open=i<12;assert.equal(c.classList.contains('locked'),!open);
    assert.equal(c.attrs['aria-label'].includes('보스'+(i+1)),open,'STAGE '+(i+1));
  }
  w.HapilBossBook.start();assert.deepEqual(started,[11]);
  const shut=[...cells].find(c=>+c.dataset.stage>=12)||null;
  if(!shut)p.ids['boss-parts'].children[part].click();else shut.click();
  assert.equal(p.ids['boss-name'].attrs['aria-label'],'잠김');assert.equal(p.ids['arcade-boss-start'].hidden,true);assert.equal(p.ids['boss-stage'].textContent,'');
  w.HapilBossBook.start();assert.deepEqual(started,[11],'잠긴 보스는 시작되지 않는다');
});

test('with nothing beaten the book still shows the first page, all of it locked',()=>{
  const p=page(),w=load('src/arcade-bossbook-v43.js',{document:p.document});
  w.HapilBossBook.open({stages:Arcade.STAGES,cleared:[],stars:{},text:s=>s,starText:()=>'',name:()=>'이름',start(){assert.fail();}});
  assert.ok(p.ids['boss-grid'].children.every(c=>c.classList.contains('locked')));w.HapilBossBook.start();
});

test('the rules open with two pages of six pictures, once, before the text',()=>{
  const p=page(),w=load('src/arcade-rule-cards-v43.js',{document:p.document}),body=new p.Node('div'),text=new p.Node('p');body.appendChild(text);
  w.HapilRuleCards.insert(body);w.HapilRuleCards.insert(body);
  assert.deepEqual(body.children.map(c=>c.className||c.tag),['rule-page','rule-page','rule-hue','p']);
  const figs=body.children.slice(0,2).flatMap(c=>c.children);assert.equal(figs.length,12);
  figs.forEach((f,n)=>{assert.match(f.innerHTML,new RegExp('viewBox="'+n%4*360+' '+Math.floor(n/4)*232+' 360 232"'));assert.equal(f.children[0].textContent,w.HapilRuleCards.CARDS[n]);});
  // 여섯 칸의 그림 자리와 글 자리가 서로 겹치지 않는다(두 칸 배치·세 칸 배치)
  for(const c of [2,3]){const spots=figs.slice(0,6).flatMap(f=>[f.vars['--art'+c],f.vars['--cap'+c]]);assert.equal(new Set(spots).size,12);}
});

test('every caption is translated into every language',()=>{
  const w={document:undefined};
  for(const f of ['ui','story','world','combat','menus','progress','hi','fr','id','vi','th','tr','ru','ar','hue'].map(k=>'src/arcade-i18n-'+k+'-v43.js').filter(f=>fs.existsSync(path.join(ROOT,f))))load(f,w);
  load('src/arcade-i18n-v43.js',w);load('src/arcade-rule-cards-v43.js',w);
  const {CARDS,KEYS}=w.HapilRuleCards;
  for(const lang of LANGS){
    w.HapilI18n.set(lang);
    for(const line of [...CARDS,KEYS]){const out=w.HapilI18n.text(line);assert.notEqual(out,line,lang+': '+line);assert.ok(!/[가-힣]/.test(out),lang+': '+out);assert.ok(out.length<=74,lang+' 너무 길다: '+out);}
  }
});

test('the pager dims its button at the first and the last page',()=>{
  const code=read('src/arcade-fit-v43.js').split('\n').map(l=>l.replace(/\/\/.*$/,'')).join('\n');
  assert.match(code,/prev\.disabled = page === 0; next\.disabled = page === max - 1;/);
  assert.match(code,/cards\(\); chunk\(\); go\(page\)/);
});
