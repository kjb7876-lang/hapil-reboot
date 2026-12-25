/* 살아 있는 먹(12-26): 그림 한 장으로 그린 보스의 몸을 GPU 에서 매 프레임 휘고, 바닥의 먹을 진짜 유체로 흘린다.
   - body(): 이미 그려 둔 몸 층(meltLayer)을 받아 숨·옷자락·관성·예비 동작·피격 파문으로 휘어 돌려준다. 얼굴과 가슴은 거의 움직이지 않는다.
   - flood: 속도장과 먹 농도를 따로 가진 작은 유체. 몹이 터지고 보스가 움직이고 영웅이 지나간 자리가 서로 밀고 섞인다.
   눈에 보이는 것만 바꾼다. 판정·난수·엔진 상태는 읽기만 하고 쓰지 않는다. WebGL2 가 없으면 아무 일도 하지 않고 예전 그림이 그대로 나온다. */
(function(global){
  'use strict';
  if(!global.document)return;
  var gl=null,surface=null,dead=false,fault='',progs={},quad=null,bodyTex=null,noiseTex=null;
  // 그래픽 칩 없이 셈으로만 그리는 컴퓨터에서는 켜지 않는다(예전 그림이 더 빠르다). 자동 촬영은 ?living=1 로 켠다.
  var FORCE=/[?&]living=1\b/.test((global.location&&global.location.search)||'');
  var VERT='#version 300 es\nin vec2 a;out vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}';
  /* 구름 무늬는 셰이더에서 셈하지 않고 한 번 구운 그림(되풀이해도 이음매가 없는 128칸)에서 읽는다: 휴대폰에서 셈이 1/10 이 된다. */
  var NOISE='uniform sampler2D nz;float fbm(vec2 p){return texture(nz,p*.125).r;}vec2 fog(vec2 p){return texture(nz,p*.125).rg;}';
  function noiseMap(){
    var N=128,out=new Uint8Array(N*N*4),seed=9,c,o,x,y,i;
    function rnd(){seed=(seed*16807)%2147483647;return seed/2147483647;}
    for(c=0;c<2;c++){var sum=new Float32Array(N*N),amp=.5;
      for(o=0;o<4;o++){var cells=8<<o,step=N/cells,g=[];for(i=0;i<cells*cells;i++)g.push(rnd());
        for(y=0;y<N;y++)for(x=0;x<N;x++){var gx=x/step,gy=y/step,x0=Math.floor(gx),y0=Math.floor(gy),fx=gx-x0,fy=gy-y0,x1=(x0+1)%cells,y1=(y0+1)%cells;fx=fx*fx*(3-2*fx);fy=fy*fy*(3-2*fy);
          sum[y*N+x]+=amp*((g[y0*cells+x0]*(1-fx)+g[y0*cells+x1]*fx)*(1-fy)+(g[y1*cells+x0]*(1-fx)+g[y1*cells+x1]*fx)*fy);}
        amp*=.5;}
      for(i=0;i<N*N;i++)out[i*4+c]=Math.min(255,sum[i]*255);}
    for(i=0;i<N*N;i++)out[i*4+3]=255;
    var t=texture(gl.REPEAT);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,N,N,0,gl.RGBA,gl.UNSIGNED_BYTE,out);return t;
  }
  /* 몸의 자리는 키를 1 로 본 좌표 q(가운데 0, 아래가 +)로 센다. d 는 '이 자리에 어디의 그림을 가져올까'의 어긋남이다. */
  var BODY='#version 300 es\nprecision highp float;in vec2 v;out vec4 o;uniform sampler2D t;uniform vec2 box,full,mid;uniform float tall,time,seed,heave,rage;uniform vec2 lag;uniform vec4 hit;'+NOISE+
    'vec4 at(vec2 px){px=clamp(px,vec2(.5),box-.5);return texture(t,px/full);}'+
    'vec2 bend(vec2 q){'+
      'float side=abs(q.x),s=q.x<0.?-1.:1.;'+
      'float far=smoothstep(.10,.62,length(vec2(q.x,(q.y+.12)*.8)));'+           // 가슴에서 멀수록 늦게, 크게 움직인다
      'float wing=smoothstep(.16,.75,side)*(1.-smoothstep(.1,.45,q.y));'+          // 어깨 위로 벌어진 것: 날개·팔·무기
      'float robe=smoothstep(.02,.5,q.y);'+                                        // 허리 아래의 옷자락
      'float breath=sin(time*1.9+seed);'+
      'vec2 d=vec2(0.);'+
      'd.x+=q.x*.016*breath*exp(-pow((q.y+.16)/.2,2.));d.y+=.007*breath*(1.-smoothstep(-.1,.3,q.y));'+
      'float beat=time*2.3+seed*1.7;'+
      'd.y+=wing*(.052+.026*rage)*sin(beat-side*3.2);d.x+=s*wing*.024*cos(beat-side*3.2);'+
      'd.x+=robe*(.024+.04*side)*sin(time*2.7-q.y*7.+q.x*3.+seed)+robe*.012*sin(time*4.3-q.y*13.+seed*2.);'+
      'd+=lag*far*(.55+.45*side);'+
      'd+=vec2(s*side,(q.y+.12)*.45)*heave*.13*far;d.y+=heave*.018*(1.-far);'+       // 쏘기 전에 팔을 오므렸다가 쏘는 순간 활짝 편다
      'vec2 r=q-hit.xy;float l=length(r)+1e-4,w=l-hit.z;d+=r/l*exp(-w*w*190.)*hit.w*smoothstep(0.,.1,l);'+
      'return d;}'+
    'void main(){vec2 px=vec2(v.x,1.-v.y)*box,q=(px-mid)/tall,d=bend(q);'+
      'float edge=smoothstep(.14,.6,length(q*vec2(1.,.8)));'+
      'vec2 n=fog(q*7.+vec2(seed,time*.55))-.47;'+
      'vec4 c=at(px-(d+n*.022*edge)*tall);'+
      // 몸에서 피어올라 뒤로 흐르는 먹 기운: 아래쪽 그림을 거칠게 끌어올려 몸 뒤에만 깐다
      'float a=0.;for(int i=1;i<=4;i++){float k=float(i);vec2 m=fog(q*4.6+vec2(seed+k*3.1,time*.7+k))-.47;'+
        'a+=at(px-(d+vec2(m.x*.13*k*.5,-.028*k+m.y*.07*k*.5)+lag*.35*k)*tall).a*(.36-.07*k);}'+
      'float torn=smoothstep(.34,.62,fbm(q*vec2(9.,6.)+vec2(seed,time*.9)));'+
      'a*=torn*(.62+.34*rage)*smoothstep(.12,.42,length(q*vec2(1.,.9)));'+
      'vec4 smoke=vec4(vec3(.085,.075,.08)*a,a);'+
      'o=c+smoke*(1.-c.a)*(1.-smoothstep(.04,.30,c.a));}';
  function boot(){
    if(gl||dead)return !!gl;
    try{surface=document.createElement('canvas');surface.width=surface.height=4;
      gl=surface.getContext('webgl2',{failIfMajorPerformanceCaveat:!FORCE,alpha:true,premultipliedAlpha:true,antialias:false,depth:false,stencil:false,powerPreference:'low-power'});
      if(!gl){dead=true;return false;}
      var info=gl.getExtension('WEBGL_debug_renderer_info'),chip=String(gl.getParameter(info?info.UNMASKED_RENDERER_WEBGL:gl.RENDERER)||'');
      if(!FORCE&&/swiftshader|llvmpipe|softpipe|software|basic render/i.test(chip)){gl=null;dead=true;fault='no graphics chip';return false;}
      surface.addEventListener('webglcontextlost',function(e){e.preventDefault();gl=null;flood=null;dead=true;}); // 휴대폰이 문맥을 거둬 가면 예전 그림으로 돌아간다
      quad=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,quad);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
      gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);gl.disable(gl.DITHER);
      progs.body=program(BODY,['t','box','full','mid','tall','time','seed','heave','rage','lag','hit','nz']);bodyTex=texture();gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,false);noiseTex=noiseMap();gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
    }catch(e){gl=null;dead=true;fault=String(e&&e.message||e);}
    return !!gl;
  }
  function program(frag,names){
    var p=gl.createProgram();[[gl.VERTEX_SHADER,VERT],[gl.FRAGMENT_SHADER,frag]].forEach(function(q){var sh=gl.createShader(q[0]);gl.shaderSource(sh,q[1]);gl.compileShader(sh);
      if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(sh));gl.attachShader(p,sh);});
    gl.bindAttribLocation(p,0,'a');gl.linkProgram(p);if(!gl.getProgramParameter(p,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(p));
    var out={p:p};names.forEach(function(n){out[n]=gl.getUniformLocation(p,n);});return out;
  }
  function texture(wrap){var t=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,t);[[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,wrap||gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,wrap||gl.CLAMP_TO_EDGE]].forEach(function(q){gl.texParameteri(gl.TEXTURE_2D,q[0],q[1]);});return t;}
  function size(w,h){if(surface.width<w||surface.height<h){surface.width=Math.max(w,surface.width);surface.height=Math.max(h,surface.height);}}

  /* 몸의 상태: 가슴은 바로 움직이고 팔·옷자락은 용수철로 따라온다. */
  var pose={who:'',x:0,y:0,lx:0,ly:0,vx:0,vy:0,at:0,hitAt:-9,hx:0,hy:0};
  function follow(who,x,y,time){
    if(pose.who!==who||time<pose.at||time-pose.at>.5){pose.who=who;pose.lx=pose.ly=pose.vx=pose.vy=0;pose.hitAt=-9;}
    else{var dt=Math.min(.05,time-pose.at),n=Math.max(1,Math.ceil(dt/.012)),i,h=dt/n;
      pose.lx-=x-pose.x;pose.ly-=y-pose.y;
      for(i=0;i<n;i++){pose.vx+=(-70*pose.lx-7.5*pose.vx)*h;pose.vy+=(-70*pose.ly-7.5*pose.vy)*h;pose.lx+=pose.vx*h;pose.ly+=pose.vy*h;}}
    pose.x=x;pose.y=y;pose.at=time;
  }
  function soft(v,m){return v/(1+Math.abs(v)/m);}
  /* 쏘는 동작의 세기: 앞의 0.13초는 오므리고(-), 터지는 순간 펴고(+), 천천히 제자리로. since 는 틱. */
  function castCurve(since){if(!(since>=0)||since>64)return 0;if(since<8)return -Math.sin(since/8*1.5708)*.8;if(since<14)return -.8+1.8*((since-8)/6);return Math.exp(-(since-14)/13)*Math.cos((since-14)*.13);}
  function body(layer,box,o){
    if(!boot())return null;
    follow(o.who,o.x,o.y,o.time);
    if(o.hit){pose.hitAt=o.time;pose.hx=o.hitX||0;pose.hy=o.hitY||.1;}
    try{
      var P=progs.body,w=box.w,h=box.h,k=o.scale,age=o.time-pose.hitAt;size(w,h);
      gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,surface.height-h,w,h);gl.disable(gl.BLEND);gl.useProgram(P.p);
      gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,bodyTex);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,layer);
      gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,noiseTex);gl.activeTexture(gl.TEXTURE0);gl.uniform1i(P.t,0);gl.uniform1i(P.nz,1);gl.uniform2f(P.box,w,h);gl.uniform2f(P.full,layer.width,layer.height);gl.uniform2f(P.mid,o.x*k+o.dx-box.x,o.y*k+o.dy-box.y);gl.uniform1f(P.tall,o.tall*k);
      gl.uniform1f(P.time,o.time%600);gl.uniform1f(P.seed,o.seed||0);gl.uniform1f(P.heave,castCurve(o.since));gl.uniform1f(P.rage,o.rage||0);
      gl.uniform2f(P.lag,soft(pose.lx/o.tall,.16),soft(pose.ly/o.tall,.12));
      gl.uniform4f(P.hit,pose.hx,pose.hy,age*1.5,age>=0&&age<.6?.026*Math.pow(1-age/.6,1.5):0);
      gl.drawArrays(gl.TRIANGLES,0,3);return surface;
    }catch(e){dead=true;gl=null;return null;}
  }
  /* ── 흐르는 먹 ── 판 전체(360×640)를 덮는 작은 유체. r 은 물에 떠서 흐르는 먹, g 는 한지에 스며 남은 자국(흐르지 않고 천천히 마른다). */
  var FW=360,FH=640,VX=72,VY=128,DX=288,DY=512,MAX=12,PRESS=8,flood=null,sheet=null,noFlood=false,queue=[],qPos=new Float32Array(MAX*4),qForce=new Float32Array(MAX*4);
  var HEAD='#version 300 es\nprecision highp float;in vec2 v;out vec4 o;';
  var SPLAT=HEAD+'uniform vec4 at[12],by[12];uniform int n;uniform float ink,time;uniform vec2 board;'+NOISE+
    'void main(){vec2 p=v*board;vec4 s=vec4(0.);float rag=fog(p*.055).x*.9+fog(p*.19+3.).y*.5;for(int i=0;i<12;i++){if(i>=n)break;vec2 d=p-at[i].xy;float r=at[i].z,l=length(d);'+
      'if(ink>.5){float e=l/r*(.55+rag*.75);float m=exp(-e*e*e*2.2);s.r+=max(0.,by[i].z)*m;s.b+=max(0.,-by[i].z)*m;}'+                                   // 먹은 가장자리가 고르지 않게 떨어진다
      'else{float w=exp(-l*l/(r*r));s.xy+=(by[i].xy+d/r*by[i].w+vec2(-d.y,d.x)/r*at[i].w)*w;}}o=s;}';           // 밀기, 터지기, 휘돌기
  var ADVECT=HEAD+'uniform sampler2D q,u;uniform float dt,keep;uniform vec2 board;void main(){vec2 w=v-texture(u,v).xy*dt/board;o=vec4(texture(q,w).xy*keep,0.,1.);}';
  var CURL=HEAD+'uniform sampler2D u;uniform vec2 px;void main(){o=vec4(texture(u,v+vec2(px.x,0.)).y-texture(u,v-vec2(px.x,0.)).y-texture(u,v+vec2(0.,px.y)).x+texture(u,v-vec2(0.,px.y)).x,0.,0.,1.);}';
  var WHIRL=HEAD+'uniform sampler2D u,c;uniform vec2 px;uniform float dt;void main(){float l=abs(texture(c,v-vec2(px.x,0.)).x),r=abs(texture(c,v+vec2(px.x,0.)).x),b=abs(texture(c,v-vec2(0.,px.y)).x),t=abs(texture(c,v+vec2(0.,px.y)).x);'+
    'vec2 g=vec2(r-l,t-b);g/=length(g)+1e-3;vec2 q=texture(u,v).xy+vec2(g.y,-g.x)*texture(c,v).x*dt*16.;o=vec4(clamp(q,-900.,900.),0.,1.);}';
  var DIV=HEAD+'uniform sampler2D u;uniform vec2 px;void main(){float l=texture(u,v-vec2(px.x,0.)).x,r=texture(u,v+vec2(px.x,0.)).x,b=texture(u,v-vec2(0.,px.y)).y,t=texture(u,v+vec2(0.,px.y)).y;o=vec4(.5*(r-l+t-b),0.,0.,1.);}';
  var PRS=HEAD+'uniform sampler2D q,c;uniform vec2 px;void main(){o=vec4((texture(q,v-vec2(px.x,0.)).x+texture(q,v+vec2(px.x,0.)).x+texture(q,v-vec2(0.,px.y)).x+texture(q,v+vec2(0.,px.y)).x-texture(c,v).x)*.25,0.,0.,1.);}';
  var GRAD=HEAD+'uniform sampler2D q,u;uniform vec2 px;void main(){o=vec4(texture(u,v).xy-.5*vec2(texture(q,v+vec2(px.x,0.)).x-texture(q,v-vec2(px.x,0.)).x,texture(q,v+vec2(0.,px.y)).x-texture(q,v-vec2(0.,px.y)).x),0.,1.);}';
  var DYE=HEAD+'uniform sampler2D q,u;uniform float dt,keep,dry;uniform vec2 board,px;void main(){vec2 w=v-texture(u,v).xy*dt/board;vec4 c=(texture(q,w)*(1.-.035*4.)+(texture(q,w+px*vec2(1.6,0.))+texture(q,w-px*vec2(1.6,0.))+texture(q,w+px*vec2(0.,1.6))+texture(q,w-px*vec2(0.,1.6)))*.035)*keep;float r=c.x,g=texture(q,v).y;o=vec4(r,max(g*dry,min(r*.55,g*dry+r*dt*1.6)),c.z*(1.-dt*1.2),1.);}';
  /* 먹이 고인 가장자리는 짙고 속은 맑다(번진 먹의 테). 한지 결을 따라 얼룩지고, 옅은 끝은 결을 타고 거칠게 스민다. 짙은 속은 한 겹 더 검다. */
  var SHOW=HEAD+'uniform sampler2D q;uniform vec2 px,board;uniform float top;'+NOISE+
    'float body(float r,vec2 g,vec2 f){r*=mix(.45+1.1*f.x,1.,smoothstep(.08,.8,r));return (1.-exp(-r*(.62+.5*g.x+.32*f.y)*1.5))*.62+smoothstep(.7,2.6,r*(.55+.9*g.y))*.26;}'+
    'void main(){vec4 c=texture(q,v),l=texture(q,v-vec2(px.x,0.)),rr=texture(q,v+vec2(px.x,0.)),b=texture(q,v-vec2(0.,px.y)),t=texture(q,v+vec2(0.,px.y));'+
      'float r=max(0.,c.x-.035)+max(0.,c.y-.05)*.6,z=max(0.,c.z-.03);vec2 g=fog(v*board*.11),f=fog(v*board*.42);'+
      'float rim=clamp(length(vec2(rr.x-l.x,t.x-b.x))*3.4,0.,1.)*smoothstep(.02,.3,r),glow=clamp(length(vec2(rr.z-l.z,t.z-b.z))*3.4,0.,1.)*smoothstep(.02,.3,z);'+
      'float a=clamp(body(r,g,f)+rim*.34,0.,1.)*top,k=clamp(body(z,g,f)*.9+glow*.3,0.,1.)*top;'+
      'o=vec4(vec3(.115,.10,.105)*a+vec3(.70,.16,.12)*k*(1.-a),a+k*(1.-a));}';
  function pond(w,h,inner,fmt){var t=texture(),f=gl.createFramebuffer();gl.bindTexture(gl.TEXTURE_2D,t);gl.texImage2D(gl.TEXTURE_2D,0,inner,w,h,0,fmt,gl.HALF_FLOAT,null);gl.bindFramebuffer(gl.FRAMEBUFFER,f);gl.framebufferTexture2D(gl.FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,t,0);
    if(gl.checkFramebufferStatus(gl.FRAMEBUFFER)!==gl.FRAMEBUFFER_COMPLETE)throw new Error('half float');gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);return {t:t,f:f,w:w,h:h};}
  function pair(w,h,i,f){return [pond(w,h,i,f),pond(w,h,i,f)];}
  function dig(){
    if(flood||noFlood)return !!flood;if(!boot())return false;
    try{
      if(!gl.getExtension('EXT_color_buffer_float')&&!gl.getExtension('EXT_color_buffer_half_float'))throw new Error('no float target');
      gl.activeTexture(gl.TEXTURE0);
      progs.splat=program(SPLAT,['at','by','n','ink','time','board','nz']);progs.advect=program(ADVECT,['q','u','dt','keep','board']);progs.curl=program(CURL,['u','px']);progs.whirl=program(WHIRL,['u','c','px','dt']);
      progs.div=program(DIV,['u','px']);progs.prs=program(PRS,['q','c','px']);progs.grad=program(GRAD,['q','u','px']);progs.dye=program(DYE,['q','u','dt','keep','dry','board','px']);progs.show=program(SHOW,['q','px','board','top','nz']);
      flood={vel:pair(VX,VY,gl.RG16F,gl.RG),prs:pair(VX,VY,gl.R16F,gl.RED),dye:pair(DX,DY,gl.RGBA16F,gl.RGBA),div:pond(VX,VY,gl.R16F,gl.RED),curl:pond(VX,VY,gl.R16F,gl.RED),still:0};
    }catch(e){noFlood=true;flood=null;fault=String(e&&e.message||e);}
    return !!flood;
  }
  function into(o){gl.bindFramebuffer(gl.FRAMEBUFFER,o.f);gl.viewport(0,0,o.w,o.h);}
  function bind(unit,o){gl.activeTexture(gl.TEXTURE0+unit);gl.bindTexture(gl.TEXTURE_2D,o.t||o);}
  function go(P){gl.drawArrays(gl.TRIANGLES,0,3);}
  function use(P){gl.useProgram(P.p);if(P.board)gl.uniform2f(P.board,FW,FH);return P;}
  /* 먹 한 방울: ink 농도(음수면 인주), burst 사방으로 미는 힘, spin 도는 힘. 자리와 힘은 판 좌표(초당). y 는 아래가 + */
  function drop(x,y,r,ink,o){o=o||{};if(queue.length>=MAX*4||!(x===x&&y===y))return;queue.push([x,FH-y,r,-(o.spin||0),o.fx||0,-(o.fy||0),ink||0,o.burst||0]);}
  /* 터지는 먹: 가운데 한 방울과 사방으로 뻗는 줄기. 물은 눌리지 않으므로 고르게 부풀리지 않고 줄기로 밀어야 소용돌이 꽃이 핀다. */
  function splash(x,y,r,ink,power,seed){
    var n=r>24?7:5,i,a,far;drop(x,y,r*.8,ink);
    for(i=0;i<n;i++){a=(seed||0)+i*6.283/n+Math.sin((seed||0)*7+i*2.4)*.34;far=.75+.5*Math.abs(Math.sin((seed||0)*3.1+i*1.9));
      drop(x+Math.cos(a)*r*.55,y+Math.sin(a)*r*.55,r*.42,ink*.75,{fx:Math.cos(a)*power*far,fy:Math.sin(a)*power*far});}
  }
  function flow(dt){
    if(!dig())return false;var F=flood,P,i,n,k;
    try{
      gl.disable(gl.BLEND);dt=Math.min(1/30,Math.max(.001,dt));
      if(queue.length)F.still=0;else F.still+=dt;if(F.still>9)return true; // 다 마른 판은 셈하지 않는다
      while(queue.length){n=Math.min(MAX,queue.length);for(i=0;i<n;i++){var q=queue[i];qPos.set([q[0],q[1],q[2],q[3]],i*4);qForce.set([q[4],q[5],q[6],q[7]],i*4);}queue.splice(0,n);
        P=use(progs.splat);gl.uniform4fv(P.at,qPos);gl.uniform4fv(P.by,qForce);gl.uniform1i(P.n,n);gl.uniform1i(P.nz,1);bind(1,noiseTex);gl.enable(gl.BLEND);gl.blendFunc(gl.ONE,gl.ONE);
        into(F.vel[0]);gl.uniform1f(P.ink,0);go();into(F.dye[0]);gl.uniform1f(P.ink,1);go();gl.disable(gl.BLEND);}
      P=use(progs.curl);gl.uniform1i(P.u,0);gl.uniform2f(P.px,1/VX,1/VY);bind(0,F.vel[0]);into(F.curl);go();
      P=use(progs.whirl);gl.uniform1i(P.u,0);gl.uniform1i(P.c,1);gl.uniform2f(P.px,1/VX,1/VY);gl.uniform1f(P.dt,dt);bind(0,F.vel[0]);bind(1,F.curl);into(F.vel[1]);go();F.vel.reverse();
      P=use(progs.div);gl.uniform1i(P.u,0);gl.uniform2f(P.px,1/VX,1/VY);bind(0,F.vel[0]);into(F.div);go();
      P=use(progs.prs);gl.uniform1i(P.q,0);gl.uniform1i(P.c,1);gl.uniform2f(P.px,1/VX,1/VY);bind(1,F.div);for(k=0;k<PRESS;k++){bind(0,F.prs[0]);into(F.prs[1]);go();F.prs.reverse();}
      P=use(progs.grad);gl.uniform1i(P.q,0);gl.uniform1i(P.u,1);gl.uniform2f(P.px,1/VX,1/VY);bind(0,F.prs[0]);bind(1,F.vel[0]);into(F.vel[1]);go();F.vel.reverse();
      P=use(progs.advect);gl.uniform1i(P.q,0);gl.uniform1i(P.u,1);gl.uniform1f(P.dt,dt);gl.uniform1f(P.keep,Math.exp(-dt*.9));bind(0,F.vel[0]);bind(1,F.vel[0]);into(F.vel[1]);go();F.vel.reverse();
      P=use(progs.dye);gl.uniform1i(P.q,0);gl.uniform2f(P.px,1/DX,1/DY);gl.uniform1i(P.u,1);gl.uniform1f(P.dt,dt);gl.uniform1f(P.keep,Math.exp(-dt*1.55));gl.uniform1f(P.dry,Math.exp(-dt*1.05));bind(0,F.dye[0]);bind(1,F.vel[0]);into(F.dye[1]);go();F.dye.reverse();
    }catch(e){noFlood=true;flood=null;return false;}
    return true;
  }
  /* 흐르는 먹을 g 에 깐다(g 는 판 좌표). strength 는 가장 짙은 자리의 세기 */
  function pour(g,strength){
    if(!flood||flood.still>9)return false;var P,w=DX,h=DY;size(w,h);
    gl.bindFramebuffer(gl.FRAMEBUFFER,null);gl.viewport(0,surface.height-h,w,h);gl.disable(gl.BLEND);P=use(progs.show);gl.uniform1i(P.q,0);gl.uniform1i(P.nz,1);gl.uniform2f(P.px,1/DX,1/DY);gl.uniform1f(P.top,strength);bind(0,flood.dye[0]);bind(1,noiseTex);go();
    if(!sheet){sheet=document.createElement('canvas');sheet.width=w;sheet.height=h;}var c=sheet.getContext('2d');c.globalCompositeOperation='copy';c.drawImage(surface,0,0,w,h,0,0,w,h); // 몸 층이 같은 GPU 판을 이어 쓰므로 한 장 떠 둔다
    g.drawImage(sheet,0,0,FW,FH);return true;
  }
  /* 같은 먹을 몸 앞에도 한 번 더: 아랫몸이 물에 풀린 먹 속에 잠긴다. 네 변이 모두 서서히 옅어지는 탈을 씌워 곧은 끝이 서지 않게 한다. */
  var scrap=null,mask=null;
  function softMask(){
    var c=document.createElement('canvas'),g=c.getContext('2d'),N=48,d,x,y,q=function(v,m){v=Math.max(0,Math.min(1,v/m));return v*v*(3-2*v);};c.width=c.height=N;d=g.createImageData(N,N);
    for(y=0;y<N;y++)for(x=0;x<N;x++)d.data[(y*N+x)*4+3]=255*q(y/(N-1),.42)*q(1-y/(N-1),.4)*q(x/(N-1),.3)*q(1-x/(N-1),.3);
    g.putImageData(d,0,0);return c;
  }
  function veil(g,x,top,w,h){
    if(!flood||!sheet||flood.still>9)return false;var k=DX/FW,sw=Math.ceil(w*k),sh=Math.ceil(h*k),c;
    if(!scrap){scrap=document.createElement('canvas');mask=softMask();}if(scrap.width<sw||scrap.height<sh){scrap.width=Math.max(sw,scrap.width);scrap.height=Math.max(sh,scrap.height);}
    c=scrap.getContext('2d');c.globalCompositeOperation='source-over';c.clearRect(0,0,sw,sh);c.drawImage(sheet,-(x-w/2)*k,-top*k);c.globalCompositeOperation='destination-in';c.drawImage(mask,0,0,sw,sh);
    g.drawImage(scrap,0,0,sw,sh,x-w/2,top,w,h);return true;
  }
  function dryUp(){queue.length=0;if(!flood||!gl)return;[flood.vel,flood.dye,flood.prs].forEach(function(two){two.forEach(function(o){into(o);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);});});flood.still=99;}
  global.HapilLivingInk={body:body,drop:drop,splash:splash,flow:flow,pour:pour,veil:veil,wet:function(){return !!flood;},dryUp:dryUp,castCurve:castCurve,off:function(){dead=true;gl=null;flood=null;},alive:function(){return !!gl;},fault:function(){return fault;}};
})(typeof window!=='undefined'?window:globalThis);
