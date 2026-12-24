#!/usr/bin/env node
'use strict';
/* 무기·기물 그림탄의 외곽 판정점(사용자 11-20 "모든 무기이미지탄들은 외곽에 탄환넣어서 무기에 맞으면 피격으로 인정되게").
 * 기물 그림(media/arcade-v43/<key>.webp)의 불투명 가장자리를 따라 RIM_GAP(그려지는 크기 기준 px) 간격으로 점을 고르고,
 * 몸 판정점(12-24)도 같은 그림에서 만든다: 그림 안에 꼭 들어가는 가장 큰 원부터 차례로 골라 몸을 채운다. 예전에는 창·칼처럼 가는 기물도
 * 둥근 고리 모양 판정점을 써서, 그림에서 15~20px 떨어진 허공에서도 맞았다(가는 기물 열 점의 판정 넓이 45~59%가 그림 밖).
 * 엔진 src/arcade-v43.js 의 `var PROP_RIMS=…;` 와 `var PROP_BODIES=…;` 두 줄을 다시 쓴다. 좌표는 그림 가운데 기준, 엔진이 그리는 긴 변(propRenderSpan) 크기의 px.
 * 사용: node tools/build-prop-rims-v43.cjs [--check] */
const fs=require('fs'),path=require('path'),{createCanvas,loadImage}=require('@napi-rs/canvas');
const ROOT=path.join(__dirname,'..'),ENGINE=path.join(ROOT,'src/arcade-v43.js'),ART=path.join(ROOT,'media/arcade-v43');
const RIM_GAP=6.5,ALPHA=110,MAX_PTS=44,BODY_MAX=9,BODY_MIN_R=1.6;
// 그림 안쪽 원들: 가장자리까지 거리가 가장 먼 점부터 고르고, 이미 고른 원이 덮은 곳은 건너뛴다.
function bodyOf(on,w,h,k){
  const D=new Float32Array(w*h),S2=Math.SQRT2;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(on(x,y))D[y*w+x]=x&&y&&x<w-1&&y<h-1?1e6:1;
  const at=(x,y)=>x<0||y<0||x>=w||y>=h?0:D[y*w+x];
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){const i=y*w+x;if(D[i])D[i]=Math.min(D[i],at(x-1,y)+1,at(x,y-1)+1,at(x-1,y-1)+S2,at(x+1,y-1)+S2);}
  for(let y=h-1;y>=0;y--)for(let x=w-1;x>=0;x--){const i=y*w+x;if(D[i])D[i]=Math.min(D[i],at(x+1,y)+1,at(x,y+1)+1,at(x+1,y+1)+S2,at(x-1,y+1)+S2);}
  const pts=[];
  while(pts.length<BODY_MAX){
    let best=0,bi=-1;
    for(let i=0;i<D.length;i++){if(D[i]<=best)continue;const x=i%w,y=(i-x)/w;let ok=true;for(const q of pts)if((q[0]-x)**2+(q[1]-y)**2<(q[2]+D[i]*.6)**2){ok=false;break;}if(ok){best=D[i];bi=i;}}
    if(bi<0||best*k<BODY_MIN_R)break;
    const x=bi%w;pts.push([x,(bi-x)/w,best]);
  }
  return pts.map(p=>[+((p[0]+.5-w/2)*k).toFixed(1),+((p[1]+.5-h/2)*k).toFixed(1),+(p[2]*k).toFixed(1)]);
}
(async()=>{
  const src=fs.readFileSync(ENGINE,'utf8'),a=require(ENGINE),out={},body={};
  for(const prop of a.PROPS){
    const file=path.join(ART,prop.key+'.webp');if(!fs.existsSync(file))continue;
    const img=await loadImage(fs.readFileSync(file)),w=img.width,h=img.height,c=createCanvas(w,h),g=c.getContext('2d');g.drawImage(img,0,0);
    const d=g.getImageData(0,0,w,h).data,on=(x,y)=>x>=0&&y>=0&&x<w&&y<h&&d[(y*w+x)*4+3]>ALPHA;
    const span=a.propRenderSpan(prop),k=span/Math.max(w,h),gap=RIM_GAP/k,edge=[];
    for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(on(x,y)&&(!on(x-1,y)||!on(x+1,y)||!on(x,y-1)||!on(x,y+1)))edge.push([x,y]);
    let step=gap,pts;
    for(;;){pts=[];for(const p of edge){let ok=true;for(const q of pts){if((p[0]-q[0])**2+(p[1]-q[1])**2<step*step){ok=false;break;}}if(ok)pts.push(p);}if(pts.length<=MAX_PTS)break;step*=1.08;}
    body[prop.key]=bodyOf(on,w,h,k);
    out[prop.key]=pts.map(p=>[+((p[0]+.5-w/2)*k).toFixed(1),+((p[1]+.5-h/2)*k).toFixed(1)]);
  }
  const line='  var PROP_RIMS='+JSON.stringify(out)+'; // tools/build-prop-rims-v43.cjs 가 만든다(손대지 말 것)';
  const bodies='  var PROP_BODIES='+JSON.stringify(body)+'; // 같은 도구가 만든다: 그림 안쪽 원 [x,y,반지름]';
  const next=src.replace(/^  var PROP_RIMS=.*$/m,()=>line).replace(/^  var PROP_BODIES=.*$/m,()=>bodies);
  if(process.argv.includes('--check')){if(next!==src){console.error('PROP_RIMS or PROP_BODIES is stale: run node tools/build-prop-rims-v43.cjs');process.exit(1);}console.log('PROP_RIMS and PROP_BODIES up to date');return;}
  fs.writeFileSync(ENGINE,next);console.log(Object.keys(out).map(k=>k+':'+out[k].length).join(' '));
})();
