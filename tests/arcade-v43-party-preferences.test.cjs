'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path');
const bridge=fs.readFileSync(path.join(__dirname,'../src/arcade-party-link-v43.js'),'utf8');
const pref='hapil.arcade.party-controls.v1';

function title(storage, query=''){
  const elements=new Map();
  const href='https://game.test/arcade.html'+query;
  const win={location:new URL(href),URL,history:{replaceState(){}},
    document:{getElementById(id){
      if(!elements.has(id)) elements.set(id,{addEventListener(type,fn){this[type]=fn;}});
      return elements.get(id);
    }},
    localStorage:{getItem:key=>storage.get(key)??null,setItem:(key,v)=>storage.set(key,v)},
    PartyForge:{loadCampaign:()=>({}),battleConfig:()=>({companions:[]})},
    CustomEvent:class{},addEventListener(){},dispatchEvent(){}};
  win.window=win;
  vm.runInNewContext(bridge,win);
  return {win,box:elements.get('arcade-party-enabled')};
}

test('Hell offers the wing on first visit and remembers an explicit solo choice independently',()=>{
  const storage=new Map(),{win,box}=title(storage);
  win.HapilPartySetDifficulty('hell');assert.equal(box.checked,true);
  assert.equal(win.HapilPartyExplicitlyEnabled(),false);
  box.checked=false;box.change();
  win.HapilPartySetDifficulty('handicap');assert.equal(box.checked,false);
  win.HapilPartyActivate({auto:true});
  const loaded=title(storage);
  loaded.win.HapilPartySetDifficulty('hell');assert.equal(loaded.box.checked,false);
  assert.equal(loaded.win.HapilPartyLoadout(),null);
  loaded.win.HapilPartySetDifficulty('handicap');assert.equal(loaded.box.checked,true);
  assert(loaded.win.HapilPartyExplicitlyEnabled());assert(loaded.win.HapilPartyPilotAuto());
});

test('the AI wing sorties from Hell upward only: Easy and Normal always fly solo and hide the switch',()=>{
  const storage=new Map([[pref,JSON.stringify({choices:{gentle:true,normal:true,hell:true},auto:false})]]);
  const {win,box}=title(storage);
  const row=win.document.getElementById('arcade-party-settings');
  for(const mode of ['gentle','normal']){
    win.HapilPartySetDifficulty(mode);
    assert.equal(box.checked,false,mode);assert.equal(row.hidden,true,mode);
    assert.equal(win.HapilPartyAllowed(),false,mode);
    assert.equal(win.HapilPartyLoadout(),null,mode);assert.equal(win.HapilPartyEnterStage(1),null,mode);
    assert.equal(win.HapilPartyExplicitlyEnabled(),false,mode);
    box.checked=true;box.change();assert.equal(box.checked,false,mode);
    win.HapilPartyActivate({auto:true});assert.equal(win.HapilPartyLoadout(),null,mode);
  }
  win.HapilPartySetDifficulty('hell');
  assert.equal(row.hidden,false);assert(box.checked);assert(win.HapilPartyLoadout());
  const saved=JSON.parse(storage.get(pref));assert.equal(saved.choices.normal,true,'old choices are kept, only ignored below Hell');
});

test('an existing pilot preference survives the upgrade and an expedition link activates only an allowed mode',()=>{
  const storage=new Map([[pref,JSON.stringify({enabled:false,auto:true})]]);
  const prior=title(storage);prior.win.HapilPartySetDifficulty('hell');assert.equal(prior.box.checked,false);
  const below=title(storage,'?expedition=1');below.win.HapilPartySetDifficulty('normal');
  assert.equal(below.box.checked,false);
  below.win.HapilPartySetDifficulty('hell');assert(below.box.checked,'the link waits for a mode that allows the wing');
  assert(below.win.HapilPartyPilotAuto());
  below.win.HapilPartySetDifficulty('handicap');assert.equal(below.box.checked,false);
});
