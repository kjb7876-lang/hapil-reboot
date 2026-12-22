/* Right-to-left support for Arabic (added 2026-12-22).
 * The page itself turns to dir=rtl (arcade-i18n-v43.js / party locale). Canvases are kept dir=ltr by CSS so every
 * existing x coordinate and textAlign keeps meaning the same thing. While the page is RTL, canvas text that contains
 * Arabic is drawn with direction='rtl' so mixed lines (numbers, STAGE, Lv.) are ordered right-to-left; 'start'/'end'
 * are pinned to the left/right they meant before, so nothing moves. Other languages never reach the patched path. */
(function(global){
  'use strict';
  var doc=global.document,P=global.CanvasRenderingContext2D&&global.CanvasRenderingContext2D.prototype;
  if(!doc||!P||P.__hapilRtl)return;
  var on=false,ARABIC=/[\u0600-\u06ff\u0750-\u077f\u08a0-\u08ff\ufb50-\ufdff\ufe70-\ufeff]/;
  function sync(){on=doc.documentElement&&doc.documentElement.dir==='rtl';}
  sync();
  if(global.MutationObserver)new global.MutationObserver(sync).observe(doc.documentElement,{attributes:true,attributeFilter:['dir']});
  function wrap(name){
    var base=P[name];
    P[name]=function(text){
      if(!on||!('direction' in this)||!ARABIC.test(text))return base.apply(this,arguments);
      var dir=this.direction,align=this.textAlign;
      this.direction='rtl';
      if(align==='start')this.textAlign='left';else if(align==='end')this.textAlign='right';
      try{return base.apply(this,arguments);}finally{this.direction=dir;this.textAlign=align;}
    };
  }
  wrap('fillText');wrap('strokeText');
  P.__hapilRtl=true;
  global.HapilRtl={get on(){return on;},test:function(t){return ARABIC.test(String(t));}};
})(typeof window!=='undefined'?window:globalThis);
