/* 효과음 묶음 자리표. tools/build-sfx-v43.py 가 만든다(손으로 고치지 않는다).
 * 이름: [시작(초), 길이(초), 크기 배수]. 배수를 곱하면 모든 조각이 귀에 같은 크기(ref dB)로 들린다. mark = 맨 앞 똑 소리의 자리. */
(function(root){
  'use strict';
  var api={url:'media/sfx-v43/sfx.mp3',ref:-14.0,mark:0.0502,length:34.073,at:{
    kill1:[0.2,0.236,0.753],
    kill2:[0.5255,0.236,1.023],
    kill3:[0.8511,0.236,1.137],
    crush1:[1.1766,0.62,0.805],
    crush2:[1.8866,0.6,0.709],
    hurt:[2.5766,0.437,0.826],
    fallen:[3.1036,1.7,0.454],
    bossDown:[4.8936,2.852,0.637],
    burst1:[7.8355,0.42,0.731],
    burst2:[8.3455,0.511,0.651],
    phase:[8.9466,0.965,0.639],
    bomb:[10.0017,1.5,0.643],
    bombBell:[11.5917,1.84,0.649],
    laserWarn:[13.5217,0.644,0.704],
    laserFire:[14.2559,0.756,0.617],
    charge:[15.1019,0.43,0.692],
    reveal:[15.6215,1.7,0.58],
    horn:[17.4115,1.115,0.573],
    summon:[18.6169,0.791,0.621],
    stamp:[19.4977,0.971,0.747],
    gate:[20.559,0.5,0.919],
    swell1:[21.149,0.646,0.46],
    swell2:[21.8847,0.591,0.542],
    throw1:[22.5656,0.62,0.774],
    throw2:[23.2756,0.5,0.99],
    cannon:[23.8656,0.75,0.748],
    win:[24.7056,2.8,0.969],
    lose:[27.5955,3.152,0.804],
    wood:[30.8375,0.2,0.82],
    heart:[31.1275,0.429,0.703],
    flick:[31.6466,0.065,0.718],
    tap:[31.8018,0.1,1.376],
    page:[31.9918,0.2,0.572],
    bloom:[32.2818,1.701,0.866]
  }};
  // MP3 는 푸는 쪽마다 앞에 붙는 빈 시간이 다르다 → 맨 앞 똑 소리가 문턱을 넘는 자리로 맞춘다.
  api.shift=function(buffer){var d=buffer.getChannelData(0),n=Math.min(d.length,Math.floor(buffer.sampleRate*.2)),i;for(i=0;i<n;i++)if(Math.abs(d[i])>.25)return i/buffer.sampleRate-api.mark;return 0;};
  api.load=function(ctx,done){
    if(!root.fetch)return;
    try{
      root.fetch(api.url).then(function(r){if(!r.ok)throw new Error('sfx '+r.status);return r.arrayBuffer();})
        .then(function(bytes){ctx.decodeAudioData(bytes,function(buffer){done(buffer,api.shift(buffer));},function(){});}).catch(function(){});
    }catch(e){}
  };
  if(typeof module==='object'&&module.exports)module.exports=api;root.HapilSfx=api;
})(typeof window!=='undefined'?window:globalThis);
