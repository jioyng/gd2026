/* Stage 06: 수중 탱크 (R-18) - 콜로니의 거대한 물탱크 안. stage05.js 다음에 불러옴.
   - 배경: js/water.js 의 GDCity.drawWater (수중 파이프라인·인공 암초·바위·해초·기포·빛줄기)
   - (물의 저항으로 기체를 느리게 하던 것은 없앰: 다른 스테이지와 같은 속도)
   - 소형 잠수정 (enemy_type 30): 멀리서 다가와 앞에서 머물며 어뢰 발사
   - 기뢰 (enemy_type 31): 바닥에 사슬로 묶여 떠 있음. 부딪히면 폭발(체력 -2). 쏘면 터짐
   - 드론 상어 (enemy_type 32): 다가와 주위를 돌다가 물기 돌진 / 꼬리 후려치기 후 도망감
   - 드론 물고기 (enemy_type 33): 풍선처럼 둥근 흰동가리 모양 조무래기, 떼로 몰려와 거품탄
   - 중간 보스 LEVIATHAN (enemy_type 34): 거대 최신 잠수함. 정면 접근(함포·중앙 빔) -> 옆으로 돌아 어뢰 일제 발사 -> 뒤로 돌아 후퇴(기뢰·후방 어뢰) -> 다시 정면
   - 최종 보스 ABYSS KRAKEN (enemy_type 35): 거대 생체 기계 크라켄. 갑각 팔 네 개로 몸을 감싸면 공격이 안 통하고 눈에서 레이저,
     갑각 팔을 펼치면 유도 어뢰 폭격 또는 다가와 빔 사벨 베기 (칼로 막으면 체력 +1). 몸 뒤로 마디 촉수가 꿈틀거림
   - 그림은 모두 코드로 그림 (참고 이미지를 바탕으로 새로 디자인)
   - (멀티) 적·보스 상태는 모두 보통 객체(gdNat / mid / boss)에 담겨 호스트 -> 게스트로 전해짐. 화면 위치는 비율(0~1)로 저장.
     맞는 판정은 각자 자기 기체로 하고, 한 번만 일어나야 하는 것(물기·빔 피격·폭발 연출)은 각 화면에서 한 번씩만 (lhit/once) */
(function(){
    if(window.__gdStage06Loaded)return;window.__gdStage06Loaded=true;
    var K=window.GDS3Kit;if(!K||!window.GDCity||!GDCity.drawWater)return;
    function W(){return theCanvas.clientWidth;}function H(){return theCanvas.clientHeight;}
    function snd(s){try{s.currentTime=0;s.play();}catch(e){}}
    function fx(){return window.GDFx||null;}
    var rnd=K.rnd,S3=K.S3;
    function V(){return window.__gdWaterView||null;}
    function TR(){var v=V();return v?v.travel:0;}
    function at(z,x,y){var v=V();if(v)return v.at(z,x,y);var w=W(),h=H(),f=w*.62;return{x:w/2+(x||0)*1.3/z*f,y:h/4+(1.05-(y==null?.5:y)*2.1)/z*f,s:f/z,rot:0};}
    function setR(e,x,y,w,h,life){e.gdRect={x:x,y:y,w:w,h:h};e.enemyx=x;e.enemyy=y;e.enemyw=w;e.enemyh=h;if(life!=null)e.enemy_life=life;}
    function hideR(e){e.gdRect=null;e.enemyx=-9999;e.enemyy=-9999;e.enemyw=1;e.enemyh=1;}
    function kill(e){e.enemyy=null;e.gdRect=null;e.gdSentry=null;e.gdNat=null;}
    function touching(x,y,r){var pc=playerCenter();return Math.abs(pc.x-x)<playerWidth*.28+r&&Math.abs(pc.y-y)<playerHeight*.28+r;}
    function segD(px,py,ax,ay,bx,by){var dx=bx-ax,dy=by-ay,L=dx*dx+dy*dy||1,k=Math.max(0,Math.min(1,((px-ax)*dx+(py-ay)*dy)/L));return Math.hypot(px-(ax+dx*k),py-(ay+dy*k));}
    function wrapA(a){return Math.atan2(Math.sin(a),Math.cos(a));}
    function hurt(e,extra){if(!K.canHitPlayer())return;var lb=player_life;hitPlayerBy(e);if(player_life===lb&&player_life>1)player_life--;for(var q=0;q<(extra||0)&&player_life>1;q++)player_life--;}
    function guest(){return !!(window.GDNet&&GDNet.active&&!GDNet.isHost&&GDNet.connected);}
    //(멀티) 각 화면에서 한 번만: 같은 객체·같은 이름이면 두 번째부터 false (호스트 상태로 덮여도 객체는 그대로라 다시 일어나지 않음)
    //(멀티) 게스트가 받아치기·베기 한 기록은 내 기기에만 둠 - 보스 상태는 0.1초마다 호스트 것으로 덮여서 보스 안에 적어 두면 지워져, 받아친 뒤에도 맞던 문제
    var LOC={};function LK(L){return 'L'+L.n+'_'+L.i;}function PL(L){return !!(L.par||LOC[LK(L)]);}function CP(b){return !!LOC['C'+(b.an||0)];}
    var LH=new WeakMap();function lhit(o,k){if(!o||typeof o!=='object')return false;var m=LH.get(o);if(!m){m={};LH.set(o,m);}if(m[k])return false;m[k]=1;return true;}
    function once(b,k){return lhit(b,'o_'+k);}
    function fA(z){return Math.max(0,Math.min(1,(30-z)/12));}   //물안개 속에서 서서히 나타남
    function ease(k){k=Math.max(0,Math.min(1,k));return k*k*(3-2*k);}
    function lerp(a,b,k){return a+(b-a)*k;}
    var PAL={o:'120,220,255',m:'90,170,255',c:'235,250,255',acc:'255,120,80',bits:['#2a3440','#4a5868','#7a8898','#1a2028','#c0a050'],glow:'120,230,255',flash:'210,245,255'};

    // ---------- 곡 / 물속 소리 ----------
    window.gdStage6Track=function(){if(!window.__abyssTrack)window.__abyssTrack=GDMusic.track('abyss',{volume:.62});return window.__abyssTrack;};
    setTimeout(function(){try{if(gdStage>=5&&!window.__abyssTrack)window.__abyssTrack=GDMusic.track('abyss',{volume:.62});}catch(e){}},5000);   //미리 녹음 준비
    var AC=null,AOUT=null,TOUCH=('ontouchstart' in window)||(navigator.maxTouchPoints>0);
    function actx(){if(AC)return AC;var E=window.GDAudio&&GDAudio._sfx&&GDAudio._sfx();if(E){AC=E.ctx;AOUT=E.out;}else{AC=new (window.AudioContext||window.webkitAudioContext)();AOUT=AC.destination;}return AC;}
    var AMB=null;
    function ambStart(){   //물속 웅웅거림 (먹먹한 저음 + 물 흐르는 소리)
        if(AMB)return;
        try{var ac=actx();if(ac.state==='suspended')ac.resume();var t0=ac.currentTime,g=ac.createGain();g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(TOUCH?.07:.09,t0+2.5);g.connect(AOUT);
            var nb=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate),nd=nb.getChannelData(0),last=0;for(var j=0;j<nd.length;j++){last=(last+(Math.random()*2-1)*.05)*.982;nd[j]=last*7;}
            var ns=ac.createBufferSource();ns.buffer=nb;ns.loop=true;var lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=TOUCH?520:320;ns.connect(lp);lp.connect(g);ns.start(t0);
            var o=ac.createOscillator(),og=ac.createGain();o.type='sine';o.frequency.value=TOUCH?88:52;og.gain.value=.35;o.connect(og);og.connect(g);o.start(t0);
            AMB={g:g,ns:ns,o:o};}catch(err){AMB=null;}
    }
    function ambStop(){if(!AMB)return;var s=AMB;AMB=null;try{var t=AC.currentTime;s.g.gain.cancelScheduledValues(t);s.g.gain.setTargetAtTime(0,t,.3);setTimeout(function(){try{s.ns.stop();s.o.stop();}catch(e){}},1500);}catch(err){}}
    function blub(v){try{var ac=actx(),t0=ac.currentTime,o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.setValueAtTime(200+Math.random()*180,t0);o.frequency.exponentialRampToValueAtTime(650+Math.random()*500,t0+.08);g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(v||.05,t0+.01);g.gain.exponentialRampToValueAtTime(.001,t0+.12);o.connect(g);g.connect(AOUT);o.start(t0);o.stop(t0+.14);}catch(e){}}
    function sonar(v){   //소나 핑 + 메아리
        try{var ac=actx(),t0=ac.currentTime;[[0,1],[.42,.4],[.84,.16]].forEach(function(q){var o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.setValueAtTime(1480,t0+q[0]);o.frequency.linearRampToValueAtTime(1420,t0+q[0]+1);g.gain.setValueAtTime(0,t0+q[0]);g.gain.linearRampToValueAtTime((v||.12)*q[1],t0+q[0]+.01);g.gain.exponentialRampToValueAtTime(.001,t0+q[0]+1.1);o.connect(g);g.connect(AOUT);o.start(t0+q[0]);o.stop(t0+q[0]+1.2);});}catch(e){}
    }
    //---- 스테이지 06 전용 효과음 (모두 Web Audio로 합성)
    function nBuf(ac,sec){var b=ac.createBuffer(1,Math.floor(ac.sampleRate*sec),ac.sampleRate),d=b.getChannelData(0);for(var i=0;i<d.length;i++)d[i]=Math.random()*2-1;return b;}
    var lastTorp=0;
    var clankT=0;
    function clank(v){   //총알이 두꺼운 철판에 맞는 소리: 짧은 금속 "팅" + 긁히는 잡음
        var n=performance.now();if(n-clankT<70)return;clankT=n;v=v||.12;
        try{var ac=actx(),t0=ac.currentTime,g=ac.createGain();g.gain.setValueAtTime(v,t0);g.gain.exponentialRampToValueAtTime(.0001,t0+.18);g.connect(AOUT);
            var f=1400+Math.random()*1600;[[f,'triangle',.6],[f*2.7,'sine',.3]].forEach(function(q){var o=ac.createOscillator(),og=ac.createGain();o.type=q[1];o.frequency.setValueAtTime(q[0],t0);o.frequency.exponentialRampToValueAtTime(q[0]*.8,t0+.15);og.gain.value=q[2];o.connect(og);og.connect(g);o.start(t0);o.stop(t0+.2);});
            var ns=ac.createBufferSource();ns.buffer=nBuf(ac,.1);var hp=ac.createBiquadFilter();hp.type='highpass';hp.frequency.value=2500;var ng=ac.createGain();ng.gain.value=.8;ns.connect(hp);hp.connect(ng);ng.connect(g);ns.start(t0);}catch(err){}}
    var thudT=0;
    function thud(v){   //크라켄 피격음: 깡통 같은 "깡" 대신 두꺼운 몸통을 때리는 묵직하고 둔탁한 "퍽/쿵"
        var n=performance.now();if(n-thudT<95)return;thudT=n;v=v||.2;
        try{var ac=actx(),t0=ac.currentTime,f0=58+Math.random()*14,o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.setValueAtTime(f0*1.9,t0);o.frequency.exponentialRampToValueAtTime(f0*.55,t0+.16);g.gain.setValueAtTime(.0001,t0);g.gain.exponentialRampToValueAtTime(v*1.6,t0+.006);g.gain.exponentialRampToValueAtTime(.0008,t0+.24);o.connect(g);g.connect(AOUT);o.start(t0);o.stop(t0+.26);
            var ns=ac.createBufferSource();ns.buffer=nBuf(ac,.14);var lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.setValueAtTime(520,t0);lp.frequency.exponentialRampToValueAtTime(120,t0+.12);lp.Q.value=.7;var ng=ac.createGain();ng.gain.setValueAtTime(v*1.1,t0);ng.gain.exponentialRampToValueAtTime(.0008,t0+.13);ns.connect(lp);lp.connect(ng);ng.connect(AOUT);ns.start(t0);ns.stop(t0+.15);}catch(err){}}
    var boomT=0;
    function hitBoom(v,big){   //잠수함 피격음: 가벼운 "팅" 대신 물속에서 먹먹하게 터지는 "쿵/콰광" 폭발음
        var n=performance.now();if(n-boomT<(big?70:110))return;boomT=n;v=v||.2;
        try{var ac=actx(),t0=ac.currentTime,o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.setValueAtTime(big?120:95,t0);o.frequency.exponentialRampToValueAtTime(35,t0+.28);g.gain.setValueAtTime(v*1.5,t0);g.gain.exponentialRampToValueAtTime(.001,t0+(big?.4:.3));o.connect(g);g.connect(AOUT);o.start(t0);o.stop(t0+.45);
            var ns=ac.createBufferSource();ns.buffer=nBuf(ac,.6);var lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.setValueAtTime(big?1500:900,t0);lp.frequency.exponentialRampToValueAtTime(160,t0+.45);var ng=ac.createGain();ng.gain.setValueAtTime(v*(big?1.3:1),t0);ng.gain.exponentialRampToValueAtTime(.001,t0+(big?.55:.4));ns.connect(lp);lp.connect(ng);ng.connect(AOUT);ns.start(t0);ns.stop(t0+.6);
            if(big)setTimeout(function(){try{var t1=ac.currentTime,n2=ac.createBufferSource();n2.buffer=nBuf(ac,.3);var bp=ac.createBiquadFilter();bp.type='bandpass';bp.frequency.value=700;bp.Q.value=.9;var g2=ac.createGain();g2.gain.setValueAtTime(v*.6,t1);g2.gain.exponentialRampToValueAtTime(.001,t1+.25);n2.connect(bp);bp.connect(g2);g2.connect(AOUT);n2.start(t1);n2.stop(t1+.3);}catch(e){}},60);   //이어지는 파편 튀는 소리
        }catch(err){}}
    var clapT=0;
    function clapBoom(v){   //집게 박수: 두꺼운 갑각이 맞부딪치는 금속 "꽝" + 물속을 울리는 깊은 "쿠웅"
        var n=performance.now();if(n-clapT<150)return;clapT=n;v=v||.3;
        try{var ac=actx(),t0=ac.currentTime;
            [173,251,389,527].forEach(function(f,i){var o=ac.createOscillator(),g=ac.createGain();o.type=i%2?'triangle':'square';o.frequency.setValueAtTime(f,t0);o.frequency.exponentialRampToValueAtTime(f*.82,t0+.35);g.gain.setValueAtTime(v*(.32-i*.05),t0);g.gain.exponentialRampToValueAtTime(.0008,t0+.32+i*.03);var lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=1700;o.connect(lp);lp.connect(g);g.connect(AOUT);o.start(t0);o.stop(t0+.45);});   //금속 울림 (낮고 둔탁하게)
            var ns=ac.createBufferSource();ns.buffer=nBuf(ac,.25);var bp=ac.createBiquadFilter();bp.type='bandpass';bp.frequency.value=1300;bp.Q.value=.8;var ng=ac.createGain();ng.gain.setValueAtTime(v*1.2,t0);ng.gain.exponentialRampToValueAtTime(.001,t0+.18);ns.connect(bp);bp.connect(ng);ng.connect(AOUT);ns.start(t0);ns.stop(t0+.26);   //부딪치는 순간 "착"
            var o2=ac.createOscillator(),g2=ac.createGain();o2.type='sine';o2.frequency.setValueAtTime(90,t0);o2.frequency.exponentialRampToValueAtTime(28,t0+.7);g2.gain.setValueAtTime(.0001,t0);g2.gain.exponentialRampToValueAtTime(v*2,t0+.02);g2.gain.exponentialRampToValueAtTime(.001,t0+.8);o2.connect(g2);g2.connect(AOUT);o2.start(t0);o2.stop(t0+.85);   //깊은 쿠웅
        }catch(err){}}
    var hullT=0,HIT=[],SCO=[],HSP=null;
    function hullRect(){var R=window.gdShields&&window.gdShields[0];return R&&R.t>=gameTime-2?R:null;}
    //(최적화) 그을림·섬광·달아오름은 미리 그려 둔 작은 그림(스프라이트)을 늘려 붙임 - 예전엔 자국마다 매 프레임 그라데이션을 여러 개 새로 만들어 휴대폰에서 느려졌음
    function hullSprites(){if(HSP)return HSP;function sp(stops,ell){var c2=cv(64,64),x=c2.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);stops.forEach(function(s){g.addColorStop(s[0],s[1]);});x.fillStyle=g;x.fillRect(0,0,64,64);return c2;}
        HSP={soot:sp([[0,'rgba(12,8,6,.62)'],[.6,'rgba(30,20,14,.3)'],[1,'rgba(30,20,14,0)']]),ember:sp([[0,'rgba(255,110,40,1)'],[1,'rgba(255,60,10,0)']]),hot:sp([[0,'rgba(255,250,80,.9)'],[.5,'rgba(255,70,20,.5)'],[1,'rgba(160,20,0,0)']]),flash:sp([[0,'rgba(255,252,230,.95)'],[.3,'rgba(255,190,100,.7)'],[1,'rgba(255,110,30,0)']])};return HSP;}
    function hullFx(c){var R=hullRect(),vw=mid?midView(mid):'',S=hullSprites();
        if(SCO.length&&R){c.save();   //그을림 자국: 장갑에 붙어 함께 움직임. 처음엔 빨갛게 달아오른 쇠 -> 식으면서 검게 그을린 자국 -> 서서히 옅어짐
            for(var i=SCO.length-1;i>=0;i--){var s=SCO[i];s.t++;if(s.t>420||s.vw!==vw){SCO.splice(i,1);continue;}var x=R.x+s.u*R.w,y=R.y+s.v*R.h,rr=Math.max(7,s.s*R.w),fo=s.t<330?1:1-(s.t-330)/90;
                c.globalCompositeOperation='source-over';c.globalAlpha=fo;for(var j=0;j<2;j++){var ox=s.o[j*2]*rr,oy=s.o[j*2+1]*rr*.7,r2=rr*(1-j*.2);c.drawImage(S.soot,x+ox-r2,y+oy-r2*.7,r2*2,r2*1.4);}
                c.globalCompositeOperation='lighter';c.globalAlpha=1;c.strokeStyle='rgba(150,120,200,'+(.32*fo).toFixed(3)+')';c.lineWidth=Math.max(1,rr*.12);c.beginPath();c.ellipse(x,y,rr*.95,rr*.66,0,0,6.2832);c.stroke();   //가장자리 열 변색(푸르스름한 보랏빛 테)
                var emb=s.t<330?.22+.08*Math.sin(s.t*.15+s.o[0]*9):0;if(emb>0){c.globalAlpha=emb*fo;c.drawImage(S.ember,x-rr*.4,y-rr*.4,rr*.8,rr*.8);}   //오래 남는 깜빡이는 불씨
                var hot=Math.max(0,1-s.t/90);if(hot>0){c.globalAlpha=hot;c.drawImage(S.hot,x-rr*.6,y-rr*.6,rr*1.2,rr*1.2);}   //달아오른 쇠
                c.globalAlpha=1;if(s.t<160&&s.t%9===0&&Math.random()<.6)bub(x,y-rr*.3,1,4);}   //식으며 피어오르는 기포
            c.restore();}
        if(!HIT.length)return;c.save();c.globalCompositeOperation='lighter';c.lineCap='round';   //맞은 자리: 하얗게 달아오른 섬광 + 퍼지는 고리 + 사방으로 튀는 불꽃 줄기
        for(var i=HIT.length-1;i>=0;i--){var q=HIT[i];q.t++;var f=1-q.t/(q.k?14:10);if(f<=0){HIT.splice(i,1);continue;}var rr=q.r*(1+.6*(1-f));c.globalAlpha=f;c.drawImage(S.flash,q.x-rr*2,q.y-rr*2,rr*4,rr*4);c.globalAlpha=1;
            if(q.k){c.strokeStyle='rgba(255,220,160,'+(.6*f).toFixed(3)+')';c.lineWidth=2;c.beginPath();c.arc(q.x,q.y,rr*(2.2-f),0,6.2832);c.stroke();}
            c.strokeStyle='rgba(255,215,120,'+(f*.95).toFixed(3)+')';c.beginPath();for(var j=0;j<q.sp.length;j++){var a=q.sp[j],d0=q.t*q.v[j],d1=d0+q.v[j]*2.4,gy=q.t*q.t*.12;c.moveTo(q.x+Math.cos(a)*d0,q.y+Math.sin(a)*d0+gy);c.lineTo(q.x+Math.cos(a)*d1,q.y+Math.sin(a)*d1+gy*1.1);}c.lineWidth=2;c.stroke();}   //튀는 불꽃 줄기 (한 번에 그림)
        c.restore();}
    //(몸통도 약간 피해) 관제탑이 약점이지만 몸통(장갑)에 맞아도 체력이 조금 줄어듦. 게스트가 맞힌 건 호스트에 알려 호스트가 깎음
    function midKill(){mid.life=0;mid.dying=1;mid.beam=null;mid.salvo=null;try{if(!guest())gdDropRevive(W()/2,H()*.4);}catch(err){}eBullets=[];eLasers=[];gameScore=parseInt(gameScore)+6000;}
    function hullDmg(a){if(!mid||mid.dying||(mid.ph==='enter'&&mid.t<200))return;if(guest()){try{GDNet.send({t:'s6h',d:a});}catch(err){}return;}mid.life-=a;if(mid.life<=0)midKill();}
    try{if(window.GDNet&&GDNet.on)GDNet.on('s6h',function(m){if(!guest()&&m&&m.d>0&&m.d<10)hullDmg(m.d);});}catch(err){}
    //(미사일 발사구 파괴) 잠수함의 어뢰·미사일 발사구를 맞히면 내구도가 깎이고, 다 깎이면 폭발 -> 그 발사구에서는 더 이상 쏘지 않음
    // 정면 f0~f3, 측면 s0~s5, 후면 b0~b1. 멀티: 게스트가 맞힌 건 호스트로(s6t), 호스트가 부수면 모두에게(s6tk)
    var TUBES={front:[['f0',218,282],['f1',482,282],['f2',218,372],['f3',482,372]],side:[['s0',420,244],['s1',498,244],['s2',576,244],['s3',654,244],['s4',732,244],['s5',810,244]],back:[['b0',250,410],['b1',450,410]]},TUBE_HP=14;
    function tubeDead(b,k){return !!(b&&b.tk&&b.tk[k]);}
    function tubePos(b,k){for(var v in TUBES)for(var i=0;i<TUBES[v].length;i++){var q=TUBES[v][i];if(q[0]===k)return{v:v,p:q};}return null;}
    function tubeBoom(k){var b=mid;if(!b)return;b.tk=b.tk||{};if(b.tk[k])return;b.tk[k]=1;var T=tubePos(k),vw=midView(b);
        if(T&&T.v===vw){var m=midScr(b,vw,T.p[1],T.p[2]),r=Math.max(18,m.sc*70);try{K.flash(m.x,m.y,.35,PAL.flash);K.pop(m.x,m.y,r,PAL,false);K.bits(m.x,m.y,14,r*.05,PAL,10);K.embers(m.x,m.y,r*.5,18,'255,150,70',1.3);}catch(err){}burst(m.x,m.y,'255,120,60',16);bub(m.x,m.y,14,r*.6,true);camKick=Math.max(camKick||0,.35);}
        try{snd(window.explosion_sound);}catch(err){}popText.push({x:W()/2,y:H()*.38,text:'LAUNCHER DESTROYED!',t:0,col:'#ff6a4a'});gameScore=parseInt(gameScore)+500;
        if(!guest()){b.life-=120;if(b.life<=0)midKill();try{GDNet.send({t:'s6tk',k:k});}catch(err){}}}
    function tubeHit(k,a){var b=mid;if(!b||b.dying||tubeDead(b,k))return;if(guest()){try{GDNet.send({t:'s6t',k:k,d:a});}catch(err){}b.th=b.th||{};b.th[k]=(b.th[k]||0)+a;return;}b.th=b.th||{};b.th[k]=(b.th[k]||0)+a;if(b.th[k]>=TUBE_HP)tubeBoom(k);}
    function tubeAt(x,y){var b=mid;if(!b||b.dying)return null;var vw=midView(b),L=TUBES[vw];if(!L)return null;for(var i=0;i<L.length;i++){var q=L[i];if(tubeDead(b,q[0]))continue;var m=midScr(b,vw,q[1],q[2]),r=Math.max(12,m.sc*46);if((x-m.x)*(x-m.x)+(y-m.y)*(y-m.y)<r*r)return q[0];}return null;}
    try{if(window.GDNet&&GDNet.on){GDNet.on('s6t',function(m){if(!guest()&&m&&typeof m.k==='string'&&m.d>0&&m.d<10)tubeHit(m.k,m.d);});GDNet.on('s6tk',function(m){if(guest()&&m&&typeof m.k==='string')tubeBoom(m.k);});}}catch(err){}
    function drawTubes(c,b){var vw=midView(b),L=TUBES[vw];if(!L||b.z>20)return;c.save();
        for(var i=0;i<L.length;i++){var q=L[i],m=midScr(b,vw,q[1],q[2]),r=Math.max(6,m.sc*34);
            if(tubeDead(b,q[0])){var S=hullSprites();c.globalCompositeOperation='source-over';c.globalAlpha=.95;c.drawImage(S.soot,m.x-r*1.5,m.y-r*1.1,r*3,r*2.2);c.globalCompositeOperation='lighter';c.globalAlpha=.35+.3*Math.sin(b.t*.3+i);c.drawImage(S.ember,m.x-r*.6,m.y-r*.6,r*1.2,r*1.2);c.globalAlpha=1;if(b.t%10===i%10){bub(m.x,m.y-r*.3,1,6);if(Math.random()<.4)try{K.embers(m.x,m.y,r*.3,1,'255,140,60',1);}catch(err){}}}   //부서진 발사구: 검게 탄 구멍 + 남은 불씨·기포
            else{var hp=b.th&&b.th[q[0]]?b.th[q[0]]/TUBE_HP:0,pl=.5+.5*Math.sin(b.t*.18+i);c.globalCompositeOperation='lighter';c.strokeStyle='rgba(255,'+Math.round(70-50*hp)+',40,'+(.35+.35*pl+.3*hp).toFixed(3)+')';c.lineWidth=Math.max(1.2,r*.12);c.beginPath();c.arc(m.x,m.y,r*.75,0,6.2832);c.stroke();if(hp>0){c.globalAlpha=Math.min(1,hp*1.2);c.drawImage(hullSprites().hot,m.x-r*.6,m.y-r*.6,r*1.2,r*1.2);c.globalAlpha=1;}}}   //살아 있는 발사구: 붉게 깜빡이는 고리 (맞을수록 달아오름)
        c.restore();}
    function hullHit(x,y,k){   //잠수함 장갑에 맞음: 튀는 불꽃·파편 + 둔탁한 금속 "퉁/쿵" (k: 1 레이저·레일건, 2 이온포)
        var tk0=tubeAt(x,y);if(tk0)tubeHit(tk0,k===2?4:k?2:1);   /*발사구에 맞음*/
        var HR=hullRect(),HO=HR&&HR.hole;if(!(HO&&x>HO.x-6&&x<HO.x+HO.w+6&&y>HO.y-6&&y<HO.y+HO.h+6))hullDmg(k===2?2.5:k?1.2:.35);   /*몸통(관제탑 밖)에 맞으면 조금 피해*/
        if(HIT.length<24){var sp=[],sv=[],ns=k?7:4;for(var j=0;j<ns;j++){sp.push(-Math.PI/2+rnd(-1.6,1.6)+(Math.random()<.3?Math.PI:0));sv.push(k?rnd(4,9):rnd(3,6));}HIT.push({x:x,y:y,t:0,r:k?16+Math.random()*10:8+Math.random()*5,k:k||0,sp:sp,v:sv});}   /*맞은 자리 섬광·불꽃 줄기는 잠시 남김 (그림은 hullFx)*/
        var R=hullRect();if(R&&(k||Math.random()<.25)){var su=(x-R.x)/R.w,sv2=(y-R.y)/R.h,near=null;for(var i=0;i<SCO.length;i++){var s0=SCO[i];if(Math.abs(s0.u-su)<.025&&Math.abs(s0.v-sv2)<.04){near=s0;break;}}
            if(near){near.t=Math.min(near.t,20);near.s=Math.min(near.s*1.05,.13);}   /*같은 자리를 계속 맞으면 자국이 커지고 다시 달아오름*/
            else{if(SCO.length>=20)SCO.shift();SCO.push({u:su,v:sv2,t:0,s:(k?rnd(.05,.07):rnd(.028,.038)),vw:mid?midView(mid):'',o:[rnd(-.3,.3),rnd(-.3,.3),rnd(-.3,.3),rnd(-.3,.3),rnd(-.3,.3),rnd(-.3,.3)]});}}   /*그을림 자국*/
        burst(x,y,'255,210,140',k?9:3);if(k||Math.random()<.35)try{K.embers(x,y,k?10:4,k?5:3,'255,170,90',1.2);}catch(err){}if(Math.random()<.3)bub(x,y,1,6);
        var n=performance.now();if(n-hullT<(k?90:130))return;hullT=n;var v=k?(TOUCH?.24:.2):(TOUCH?.13:.11);
        try{var ac=actx(),t0=ac.currentTime,o=ac.createOscillator(),og=ac.createGain();o.type='triangle';o.frequency.setValueAtTime(150+Math.random()*30,t0);o.frequency.exponentialRampToValueAtTime(70,t0+.12);og.gain.setValueAtTime(v,t0);og.gain.exponentialRampToValueAtTime(.001,t0+.16);var lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=700;o.connect(lp);lp.connect(og);og.connect(AOUT);o.start(t0);o.stop(t0+.18);
            var ns=ac.createBufferSource();ns.buffer=nBuf(ac,.08);var bp=ac.createBiquadFilter();bp.type='bandpass';bp.frequency.value=900;bp.Q.value=1.2;var ng=ac.createGain();ng.gain.setValueAtTime(v*.8,t0);ng.gain.exponentialRampToValueAtTime(.001,t0+.07);ns.connect(bp);bp.connect(ng);ng.connect(AOUT);ns.start(t0);ns.stop(t0+.09);}catch(err){}}   //둔탁한 장갑 타격음
    function deckSpark(big){   //잠수함에 총알이 맞은 자리: 작은 폭발(마크는 크게) + 불꽃·파편 + 기포 + 폭발음
        var b=mid;if(!b||!b.hz)return;var H2=b.hz,x=H2.x+rnd(-H2.w*.5,H2.w*.5),y=H2.y-rnd(0,H2.h);
        burst(x,y,'255,220,140',4);if(Math.random()<.5)K.embers(x,y,6,3,'255,190,90',1.2);
        var c=Context;c.save();c.globalCompositeOperation='lighter';c.fillStyle='rgba(255,240,190,.9)';c.beginPath();c.arc(x,y,4+Math.random()*4,0,6.2832);c.fill();c.restore();
        if(Math.random()<.35)bub(x,y,1,6);
        if(Math.random()<(big?.6:.3)){K.pop(x,y,big?rnd(14,24):rnd(8,14),PAL,false);burst(x,y,'255,170,90',big?8:4);bub(x,y,big?4:2,big?14:8);if(big)K.embers(x,y,12,5,'255,150,70',1.3);}   //폭발 꽃
        hitBoom(big?(TOUCH?.26:.22):(TOUCH?.18:.15),big);}
    function torpLaunch(v){   //어뢰 발사: 둔탁한 압축 공기 "쿵" + 물을 가르는 쉬익 + 기포
        if(gameTime-lastTorp<5)return;lastTorp=gameTime;v=v||.14;
        try{var ac=actx(),t0=ac.currentTime,o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.setValueAtTime(130,t0);o.frequency.exponentialRampToValueAtTime(38,t0+.22);g.gain.setValueAtTime(v*1.6,t0);g.gain.exponentialRampToValueAtTime(.001,t0+.3);o.connect(g);g.connect(AOUT);o.start(t0);o.stop(t0+.32);
            var ns=ac.createBufferSource();ns.buffer=nBuf(ac,.7);var bp=ac.createBiquadFilter();bp.type='bandpass';bp.Q.value=1.4;bp.frequency.setValueAtTime(1600,t0);bp.frequency.exponentialRampToValueAtTime(260,t0+.6);var ng=ac.createGain();ng.gain.setValueAtTime(0,t0);ng.gain.linearRampToValueAtTime(v*.9,t0+.05);ng.gain.exponentialRampToValueAtTime(.001,t0+.65);ns.connect(bp);bp.connect(ng);ng.connect(AOUT);ns.start(t0);
            blub(v*.5);}catch(err){}}
    var lastMsl=-99,lastHg=-99;
    function missileSfx(v){   //갑판 유도 어뢰 발사: 묵직한 "쿠웅" 발사 충격 + 로켓 모터가 "콰아아" 하고 타오르며 멀어지는 굉음 + 물 끓는 소리
        if(gameTime-lastMsl<7)return;lastMsl=gameTime;v=v||.3;
        try{var ac=actx(),t0=ac.currentTime;
            var o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.setValueAtTime(95,t0);o.frequency.exponentialRampToValueAtTime(30,t0+.35);g.gain.setValueAtTime(v*1.8,t0);g.gain.exponentialRampToValueAtTime(.001,t0+.45);o.connect(g);g.connect(AOUT);o.start(t0);o.stop(t0+.5);   //발사 충격
            var o2=ac.createOscillator(),g2=ac.createGain();o2.type='sawtooth';o2.frequency.setValueAtTime(70,t0);o2.frequency.exponentialRampToValueAtTime(42,t0+.3);var lp2=ac.createBiquadFilter();lp2.type='lowpass';lp2.frequency.value=260;g2.gain.setValueAtTime(v*.7,t0);g2.gain.exponentialRampToValueAtTime(.001,t0+.35);o2.connect(lp2);lp2.connect(g2);g2.connect(AOUT);o2.start(t0);o2.stop(t0+.4);
            var ns=ac.createBufferSource();ns.buffer=nBuf(ac,1.4);var lp=ac.createBiquadFilter();lp.type='lowpass';lp.Q.value=.8;lp.frequency.setValueAtTime(500,t0);lp.frequency.exponentialRampToValueAtTime(1300,t0+.18);lp.frequency.exponentialRampToValueAtTime(220,t0+1.3);
            var ng=ac.createGain();ng.gain.setValueAtTime(0,t0);ng.gain.linearRampToValueAtTime(v*1.1,t0+.05);ng.gain.setValueAtTime(v*1.1,t0+.25);ng.gain.exponentialRampToValueAtTime(.001,t0+1.35);ns.connect(lp);lp.connect(ng);ng.connect(AOUT);ns.start(t0);ns.stop(t0+1.4);   //로켓 모터 굉음
            blub(v*.8);setTimeout(function(){blub(v*.5);},120);}catch(err){}}   //(물속 유도 어뢰: 높은 소리는 먹먹하게, 기포는 크게)
    function heavyGunSfx(v){   //갑판·관제탑 포: 가벼운 "틱" 대신 둔탁하고 무거운 "둥" 포성
        if(gameTime-lastHg<4)return;lastHg=gameTime;v=v||.2;
        try{var ac=actx(),t0=ac.currentTime,o=ac.createOscillator(),g=ac.createGain();o.type='triangle';o.frequency.setValueAtTime(150,t0);o.frequency.exponentialRampToValueAtTime(45,t0+.12);g.gain.setValueAtTime(v*1.4,t0);g.gain.exponentialRampToValueAtTime(.001,t0+.18);o.connect(g);g.connect(AOUT);o.start(t0);o.stop(t0+.2);
            var ns=ac.createBufferSource();ns.buffer=nBuf(ac,.25);var lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=900;var ng=ac.createGain();ng.gain.setValueAtTime(v,t0);ng.gain.exponentialRampToValueAtTime(.001,t0+.16);ns.connect(lp);lp.connect(ng);ng.connect(AOUT);ns.start(t0);ns.stop(t0+.2);}catch(err){}}
    var HUM=null;
    function humSet(lv){   //거대 잠수함 엔진: 낮게 웅웅대며 맥동하는 추진기 소리 (가까울수록 크게)
        try{if(!HUM){if(lv<=0)return;var ac=actx(),t0=ac.currentTime,g=ac.createGain();g.gain.value=0;g.connect(AOUT);
                var o1=ac.createOscillator(),o2=ac.createOscillator();o1.type='sawtooth';o1.frequency.value=34;o2.type='sine';o2.frequency.value=51;var lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=180;
                var am=ac.createGain();am.gain.value=.6;var lfo=ac.createOscillator(),lg=ac.createGain();lfo.frequency.value=2.2;lg.gain.value=.4;lfo.connect(lg);lg.connect(am.gain);
                o1.connect(lp);o2.connect(lp);lp.connect(am);am.connect(g);o1.start(t0);o2.start(t0);lfo.start(t0);HUM={g:g,o:[o1,o2,lfo],lv:0};}
            if(Math.abs(HUM.lv-lv)<.02)return;HUM.lv=lv;var t=AC.currentTime;HUM.g.gain.setTargetAtTime(lv*.16,t,.4);
            if(lv<=0){var h=HUM;HUM=null;setTimeout(function(){try{h.o.forEach(function(o){o.stop();});}catch(e){}},2500);}}catch(err){HUM=null;}}
    function beamSfx(kind,len,v){   //함수(艦首) 빔: 충전 = 점점 높아지는 윙 소리 + 끓는 기포 / 발사 = 묵직한 웅웅 굉음 + 물을 가르는 쉬익 (빔이 나가는 동안 이어짐)
        try{var ac=actx(),t0=ac.currentTime,out=ac.createGain();v=v||.3;out.connect(AOUT);
            if(kind==='charge'){out.gain.setValueAtTime(.0001,t0);out.gain.exponentialRampToValueAtTime(v,t0+len*.9);out.gain.exponentialRampToValueAtTime(.0001,t0+len+.08);
                [[180,1,'sawtooth'],[181.5,.7,'sawtooth'],[360,.3,'triangle']].forEach(function(q){var o=ac.createOscillator(),g=ac.createGain();o.type=q[2];o.frequency.setValueAtTime(q[0],t0);o.frequency.exponentialRampToValueAtTime(q[0]*5,t0+len);g.gain.value=q[1]*.35;o.connect(g);g.connect(out);o.start(t0);o.stop(t0+len+.1);});
                var ns=ac.createBufferSource();ns.buffer=nBuf(ac,len+.1);var bp=ac.createBiquadFilter();bp.type='bandpass';bp.Q.value=3;bp.frequency.setValueAtTime(400,t0);bp.frequency.exponentialRampToValueAtTime(2400,t0+len);var am=ac.createGain();am.gain.value=.5;var lf=ac.createOscillator(),lg=ac.createGain();lf.frequency.setValueAtTime(10,t0);lf.frequency.linearRampToValueAtTime(30,t0+len);lg.gain.value=.4;lf.connect(lg);lg.connect(am.gain);ns.connect(bp);bp.connect(am);am.connect(out);ns.start(t0);lf.start(t0);lf.stop(t0+len+.1);}
            else{out.gain.setValueAtTime(.0001,t0);out.gain.exponentialRampToValueAtTime(v*1.4,t0+.05);out.gain.setValueAtTime(v,t0+.3);out.gain.setValueAtTime(v,t0+len*.8);out.gain.exponentialRampToValueAtTime(.0001,t0+len);
                var lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=1600;lp.connect(out);
                [[55,1,'sawtooth'],[82,.7,'sawtooth'],[110,.5,'square'],[880,.12,'sine']].forEach(function(q){var o=ac.createOscillator(),g=ac.createGain();o.type=q[2];o.frequency.setValueAtTime(q[0]*1.6,t0);o.frequency.exponentialRampToValueAtTime(q[0],t0+.25);g.gain.value=q[1]*.4;o.connect(g);g.connect(lp);o.start(t0);o.stop(t0+len+.05);});
                var vib=ac.createOscillator(),vg=ac.createGain();vib.frequency.value=13;vg.gain.value=6;vib.connect(vg);vib.start(t0);vib.stop(t0+len);
                var ns2=ac.createBufferSource();ns2.buffer=nBuf(ac,len+.1);var hp=ac.createBiquadFilter();hp.type='bandpass';hp.Q.value=.7;hp.frequency.value=1200;var ng=ac.createGain();ng.gain.value=.45;ns2.connect(hp);hp.connect(ng);ng.connect(out);ns2.start(t0);
                var th=ac.createOscillator(),tg=ac.createGain();th.type='sine';th.frequency.setValueAtTime(90,t0);th.frequency.exponentialRampToValueAtTime(28,t0+.4);tg.gain.setValueAtTime(1.2,t0);tg.gain.exponentialRampToValueAtTime(.001,t0+.5);th.connect(tg);tg.connect(out);th.start(t0);th.stop(t0+.55);}   //발사 순간 쿵
        }catch(err){}}
    function passBy(v,len){   //거대 잠수함이 바로 밑을 지나가는 소리: 땅을 울리는 엔진 굉음이 점점 커졌다(도플러로 낮아지며) 멀어짐 + 추진기 맥동 + 거센 물살
        v=v||.5;len=len||6;
        try{var ac=actx(),t0=ac.currentTime,pk=t0+len*.45,out=ac.createGain();out.gain.setValueAtTime(.0001,t0);out.gain.exponentialRampToValueAtTime(v,pk);out.gain.exponentialRampToValueAtTime(.0001,t0+len);out.connect(AOUT);
            var lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.setValueAtTime(140,t0);lp.frequency.linearRampToValueAtTime(420,pk);lp.frequency.linearRampToValueAtTime(110,t0+len);lp.connect(out);
            var am=ac.createGain();am.gain.value=.65;var lfo=ac.createOscillator(),lg=ac.createGain();lfo.frequency.setValueAtTime(7,t0);lfo.frequency.linearRampToValueAtTime(9,pk);lfo.frequency.linearRampToValueAtTime(4,t0+len);lg.gain.value=.35;lfo.connect(lg);lg.connect(am.gain);am.connect(lp);   //추진기 맥동
            [[44,1,'sawtooth'],[66,.6,'sawtooth'],[29,.9,'sine'],[88,.25,'square']].forEach(function(q){var o=ac.createOscillator(),g=ac.createGain();o.type=q[2];o.frequency.setValueAtTime(q[0]*1.12,t0);o.frequency.linearRampToValueAtTime(q[0],pk);o.frequency.exponentialRampToValueAtTime(q[0]*.72,t0+len);g.gain.value=q[1]*.5;o.connect(g);g.connect(am);o.start(t0);o.stop(t0+len+.1);});
            var ns=ac.createBufferSource();ns.buffer=nBuf(ac,len+.2);var bp=ac.createBiquadFilter();bp.type='bandpass';bp.Q.value=.8;bp.frequency.setValueAtTime(300,t0);bp.frequency.linearRampToValueAtTime(900,pk);bp.frequency.linearRampToValueAtTime(220,t0+len);var ng=ac.createGain();ng.gain.value=.55;ns.connect(bp);bp.connect(ng);ng.connect(out);ns.start(t0);   //거센 물살
            lfo.start(t0);lfo.stop(t0+len+.1);}catch(err){}}
    function roar(v,len){   //크라켄 포효: 으르렁대는 저음 톱니파 + 떨리는 목울림 + 일그러진 거친 숨소리 + 땅울림
        v=v||.3;len=len||2.2;
        try{var ac=actx(),t0=ac.currentTime,out=ac.createGain();out.gain.setValueAtTime(0,t0);out.gain.linearRampToValueAtTime(v*1.6,t0+.18);out.gain.setValueAtTime(v*1.6,t0+len*.6);out.gain.exponentialRampToValueAtTime(.001,t0+len);
            var ws=ac.createWaveShaper(),cu=new Float32Array(1024);for(var i=0;i<1024;i++){var xx=i/512-1;cu[i]=Math.tanh(xx*1.7)/Math.tanh(1.7);}ws.curve=cu;ws.oversample='4x';var lpR=ac.createBiquadFilter();lpR.type='lowpass';lpR.frequency.value=2200;lpR.Q.value=.5;var cmp=ac.createDynamicsCompressor();cmp.threshold.value=-18;cmp.knee.value=12;cmp.ratio.value=8;cmp.attack.value=.005;cmp.release.value=.2;ws.connect(lpR);lpR.connect(out);out.connect(cmp);cmp.connect(AOUT);   /*(깨짐 수정) 일그러짐을 약하게 + 거친 고음 거르고 + 압축기로 찢어지지 않게*/
            [[62,1],[93,.7],[124,.4]].forEach(function(q){var o=ac.createOscillator(),g=ac.createGain();o.type='sawtooth';o.frequency.setValueAtTime(q[0]*1.25,t0);o.frequency.exponentialRampToValueAtTime(q[0],t0+.4);o.frequency.setValueAtTime(q[0],t0+len*.55);o.frequency.exponentialRampToValueAtTime(q[0]*.62,t0+len);
                var vib=ac.createOscillator(),vg=ac.createGain();vib.frequency.value=7+Math.random()*3;vg.gain.value=q[0]*.06;vib.connect(vg);vg.connect(o.frequency);
                var trem=ac.createOscillator(),tg=ac.createGain();trem.frequency.value=28;tg.gain.value=.16*q[1];g.gain.value=.24*q[1];trem.connect(tg);tg.connect(g.gain);
                o.connect(g);g.connect(ws);o.start(t0);vib.start(t0);trem.start(t0);o.stop(t0+len+.1);vib.stop(t0+len+.1);trem.stop(t0+len+.1);});
            var ns=ac.createBufferSource();ns.buffer=nBuf(ac,len+.2);var bp=ac.createBiquadFilter();bp.type='bandpass';bp.Q.value=2.5;bp.frequency.setValueAtTime(380,t0);bp.frequency.linearRampToValueAtTime(1100,t0+len*.35);bp.frequency.exponentialRampToValueAtTime(240,t0+len);var ng=ac.createGain();ng.gain.value=.35;ns.connect(bp);bp.connect(ng);ng.connect(ws);ns.start(t0);ns.stop(t0+len+.2);
            var th=ac.createOscillator(),thg=ac.createGain();th.type='sine';th.frequency.setValueAtTime(48,t0);th.frequency.exponentialRampToValueAtTime(26,t0+.9);thg.gain.setValueAtTime(v*1.2,t0);thg.gain.exponentialRampToValueAtTime(.001,t0+1);th.connect(thg);thg.connect(AOUT);th.start(t0);th.stop(t0+1.05);
            camKick=Math.max(camKick||0,.9);shakeUntil=Math.max(shakeUntil||0,gameTime+Math.round(len*40));}catch(err){}}

    // ---------- 흐름 ----------
    var mid=null,boss=null,s6Win=null,s6After=0,s6MidDone=false,s6Primed=false,s6LastTime=-1,nextFish=0,nextSub=0,nextMine=0,nextShark=0,nextPod=0,MID_AT=4100;   //(중간보스까지 약 68초 - 더 길게)
    function s6Reset(){humSet(0);s6Squad=0;SQ6_AT=800;s6Pil=0;nextPod=0;GQ=null;mid=null;boss=null;s6Win=null;s6After=0;s6MidDone=false;s6Primed=false;nextFish=0;nextSub=0;nextMine=0;nextShark=0;FXB.length=0;SCO.length=0;HIT.length=0;}
    var baseNextStage=gdNextStage;
    gdNextStage=function(){var r=baseNextStage.apply(this,arguments);if(gdStage===6){s6Reset();gdCaption(FEM?'콜로니 물탱크 안이야… 물이 무거워서 빨리 못 움직여! 기뢰에 부딪히지 마!':'콜로니 수조 구역이다. 물의 저항으로 기동이 둔해진다… 기뢰를 조심해라.');}else{ambStop();}return r;};
    //물의 저항: 최대 속도 2/3

    // ---------- 물거품 효과 (각 화면에서만 그리는 장식) ----------
    var FXB=[];
    function bub(x,y,n,spread,big){for(var i=0;i<n&&FXB.length<260;i++)FXB.push({x:x+rnd(-spread,spread),y:y+rnd(-spread,spread)*.6,vx:rnd(-1.2,1.2),vy:rnd(-2.4,-.4),r:(big?rnd(3,10):rnd(1.5,5)),a:1,t:0,ph:Math.random()*6});}
    function drawFXB(){
        var c=Context;if(!FXB.length)return;c.save();c.lineWidth=1.2;
        for(var i=FXB.length-1;i>=0;i--){var b=FXB[i];b.t++;b.vy-=.045;b.vx*=.97;b.x+=b.vx+Math.sin(b.t*.18+b.ph)*.5;b.y+=b.vy;b.a-=.008;if(b.a<=0||b.y<-20){FXB.splice(i,1);continue;}
            c.strokeStyle='rgba(215,250,255,'+(b.a*.8).toFixed(3)+')';c.fillStyle='rgba(170,235,255,'+(b.a*.15).toFixed(3)+')';c.beginPath();c.arc(b.x,b.y,b.r,0,6.2832);c.fill();c.stroke();
            if(b.r>4){c.fillStyle='rgba(255,255,255,'+(b.a*.7).toFixed(3)+')';c.beginPath();c.arc(b.x-b.r*.35,b.y-b.r*.35,b.r*.25,0,6.2832);c.fill();}}
        c.restore();
    }
    function popW(x,y,r,big){K.ring(x,y,r*2.2,big?10:6,'190,240,255',big?26:18);burst(x,y,'255,200,140',big?30:14);bub(x,y,big?40:16,r*.6,big);if(big){K.embers(x,y,r*.8,20,'255,170,90',1);}}

    // ================= 일반 적 =================
    function mk(type,d){var e=foeMakeEnemy(type);if(!e)return null;e.gdSquad6=false;e.gdNat=d;e.gdSentry=d;e.enemyx=0;e.enemyy=0;e.enemyw=10;e.enemyh=10;e.enemy_life=d.life;return e;}
    function count(t){return enemy_array.filter(function(q){return q&&q.enemy_type==t&&q.enemyy!=null;}).length;}
    function subStart(){mk(30,{kind:'sub',t:0,wz:TR()+26,x:rnd(-.75,.75),y:rnd(.35,.8),hold:rnd(4.2,6.5),ht:0,life:7,ph:Math.random()*6,fn:0});}
    function mineField(){popText.push({x:W()/2,y:H()*.22,text:'MINE FIELD AHEAD!',t:0,col:'#ff7a4a'});try{sonar(.07);}catch(err){}var n=5+Math.floor(Math.random()*4),bx=rnd(-.6,.6);for(var i=0;i<n;i++){var hid=Math.random()<.5,px=[-.17,0,.17][Math.floor(Math.random()*3)];   /*절반은 파이프 사이·바닥에 숨어 있음*/
        mk(31,{kind:'mine',t:0,wz:TR()+20+i*rnd(1.4,3),x:hid?px+rnd(-.08,.08):Math.max(-.92,Math.min(.92,bx+rnd(-.45,.45))),y:hid?rnd(.05,.16):rnd(.18,.72),hid:hid,life:2,ph:Math.random()*6});}}
    //뒤(화면 아래)나 양옆에서 갑자기 튀어나오는 상어: 바로 플레이어 주위를 돌다 물기/꼬리 공격
    function sharkFlank(side){var w=W(),h=H(),pc=playerCenter(),sd=side||(Math.random()<.5?-1:1),fromRear=Math.random()<.4,x=fromRear?pc.x+rnd(-.25,.25)*w:(sd<0?-.15*w:1.15*w),y=fromRear?h*1.1:h*rnd(.68,.98);   //뒤(아래 가운데) 4할, 하단 양 좌·우 6할
        mk(32,{kind:'shark',t:0,ph:'circle',pt:0,u:x/w,v:y/h,sz:.065,a:fromRear?-Math.PI/2:(sd<0?0:Math.PI),oa:Math.atan2(y-pc.y,x-pc.x),life:12,sw:Math.random()*6,n:0});}
    function sharkPack(){var n=1+(Math.random()<.6?1:0)+(Math.random()<.35?1:0),pk=n>=2&&Math.random()<.5?{go:gameTime+100+Math.floor(Math.random()*40)}:null;for(var i=0;i<n;i++)sharkFlank(i%2?1:-1);if(pk)enemy_array.forEach(function(q){if(q&&q.enemy_type==32&&q.gdNat&&q.gdNat.kind==='shark'&&q.gdNat.t===0)q.gdNat.pk=pk;});/*가끔 2~3마리가 둘러싼 뒤 한꺼번에 덤벼듦*/popText.push({x:W()/2,y:H()*.26,text:'SHARK DRONES BEHIND!',t:0,col:'#ff7a5a'});try{sonar(.08);}catch(e){}}
    function sharkStart(){mk(32,{kind:'shark',t:0,ph:'come',wz:TR()+24,x:rnd(-.7,.7),y:rnd(.35,.75),life:12,sw:Math.random()*6,n:0});popText.push({x:W()/2,y:H()*.26,text:'SHARK DRONE!',t:0,col:'#ff7a5a'});try{sonar(.08);}catch(e){}}
    function fishSchool(){var n=3+Math.floor(Math.random()*3),bx=rnd(-.6,.6),by=rnd(.3,.75),z0=TR()+21;for(var i=0;i<n;i++)mk(33,{kind:'fish',t:0,wz:z0+i*.9,x:bx+rnd(-.25,.25),y:by+rnd(-.12,.12),life:2,ph:Math.random()*6,dir:bx<0?1:-1});}
    //죽을 때: 바로 지우지 않고 몇 프레임 동안 폭발을 그림 (게스트 화면에도 같은 폭발이 보이게 상태로 남김)
    function dieMinor(e,d,score){if(d.boom)return;d.boom=1;hideR(e);gameScore=parseInt(gameScore)+score;if(!guest()&&Math.random()<.16&&fx()){var r=e.__lastP;if(r)fx().dropCapsule(r.x,r.y);}}
    function boomTick(e,d,p,s){
        if(lhit(d,'boom')){popW(p.x,p.y,s,d.kind==='mine'||d.kind==='sub');try{explosion_sound.currentTime=0;explosion_sound.play();}catch(err){}blub(.06);}
        d.boom++;var k=d.boom/22,c=Context;c.save();c.globalCompositeOperation='lighter';var g=c.createRadialGradient(p.x,p.y,0,p.x,p.y,s*2*(.5+k));g.addColorStop(0,'rgba(255,240,210,'+(1-k).toFixed(3)+')');g.addColorStop(.4,'rgba(255,150,80,'+((1-k)*.7).toFixed(3)+')');g.addColorStop(1,'rgba(80,200,255,0)');c.fillStyle=g;c.beginPath();c.arc(p.x,p.y,s*2*(.5+k),0,6.2832);c.fill();c.restore();
        if(d.boom>22)kill(e);
    }
    //소형 잠수정: 앞쪽(깊이 hold)까지 와서 잠시 머물며 어뢰를 쏘고, 아래로 잠수해 지나감
    function subUpdate(e){
        var d=e.gdNat,c=Context;d.t++;var z=d.wz-TR();
        if(!d.boom){if(z<=d.hold&&d.ht<300){d.ht++;d.wz=TR()+d.hold+Math.sin(d.t*.02)*.2;z=d.hold;}else if(d.ht>=300){d.wz-=.035;d.y=Math.max(.05,d.y-.0025);}
            d.x+=Math.sin(d.t*.012+d.ph)*.003;d.x=Math.max(-.9,Math.min(.9,d.x));}
        if(z<.8){kill(e);return;}
        var p=at(z,d.x,d.y+Math.sin(d.t*.03+d.ph)*.02),s=p.s*.2;e.__lastP=p;
        if(d.boom){boomTick(e,d,p,s);return;}
        if(z<15&&z>2&&d.t%56===30){var pc=playerCenter(),a=angTo(p.x,p.y,pc.x,pc.y);d.fn++;eShoot(e,p.x-s*.4,p.y+s*.2,a+rnd(-.12,.12),3.1,d.fn%2===0?'homing':'rocket');eShoot(e,p.x+s*.4,p.y+s*.2,a+rnd(-.12,.12),3.1,'rocket');if(d.fn%3===0)eShoot(e,p.x,p.y+s*.3,a,2.8,'homing');K.ring(p.x,p.y+s*.2,s*.8,3,'255,190,120',8);burst(p.x,p.y+s*.2,'255,200,130',5);   /*(더 자주) 어뢰 2~3발 + 발사 섬광*/gdEnemySfx('homing');torpLaunch();bub(p.x,p.y+s*.2,4,s*.3);}
        c.save();c.globalAlpha=fA(z);drawSub(c,p.x,p.y,s,d.t,d.x);c.restore();
        if(z<1.7&&touching(p.x,p.y,s*.9)&&K.canHitPlayer()&&lhit(d,'hit')){hurt(e,0);burst(p.x,p.y,'255,200,120',12);}
        setR(e,p.x-s*1.1,p.y-s*.8,s*2.2,s*1.6,d.life);
    }
    function drawSub(c,x,y,s,t,lean){   //정면에서 본 소형 잠수정: 둥근 몸체 + 큰 관측창 + 옆 지느러미 + 위 조종탑 + 뒤 프로펠러 고리
        c.save();c.translate(x,y);c.rotate(-lean*.25+Math.sin(t*.04)*.05);
        c.strokeStyle='rgba(30,40,50,.9)';c.lineWidth=Math.max(1,s*.06);for(var k=0;k<3;k++){var a=t*.3+k*2.094;c.beginPath();c.moveTo(0,0);c.lineTo(Math.cos(a)*s*1.05,Math.sin(a)*s*.9);c.stroke();}   //뒤 프로펠러
        c.fillStyle='#3a4450';c.beginPath();c.ellipse(0,0,s*1.05,s*.92,0,0,6.2832);c.fill();   //프로펠러 덮개 고리
        var g=c.createRadialGradient(-s*.3,-s*.3,s*.1,0,0,s*.9);g.addColorStop(0,'#6a7480');g.addColorStop(1,'#1c2228');c.fillStyle=g;c.beginPath();c.arc(0,0,s*.82,0,6.2832);c.fill();   //어두운 강철 몸체
        c.fillStyle='#2a3038';c.fillRect(-s*1.55,-s*.12,s*.8,s*.24);c.fillRect(s*.75,-s*.12,s*.8,s*.24);   //옆 지느러미
        c.fillStyle='#3a434c';c.fillRect(-s*.3,-s*1.15,s*.6,s*.45);c.fillStyle='#2a3038';c.fillRect(-s*.04,-s*1.45,s*.08,s*.32);   //조종탑 + 잠망경
        c.fillStyle='#0e1a24';c.beginPath();c.arc(0,s*.05,s*.48,0,6.2832);c.fill();var gw=c.createRadialGradient(-s*.15,-s*.1,0,0,s*.05,s*.48);gw.addColorStop(0,'rgba(255,120,90,.85)');gw.addColorStop(1,'rgba(90,10,10,.3)');c.fillStyle=gw;c.beginPath();c.arc(0,s*.05,s*.44,0,6.2832);c.fill();   //관측창
        c.strokeStyle='#8a949e';c.lineWidth=Math.max(1,s*.07);c.beginPath();c.arc(0,s*.05,s*.5,0,6.2832);c.stroke();c.fillStyle='#c84a1a';c.fillRect(-s*.82,-s*.06,s*.22,s*.12);c.fillRect(s*.6,-s*.06,s*.22,s*.12);
        c.fillStyle='#222';c.fillRect(-s*.5,s*.55,s*.22,s*.22);c.fillRect(s*.28,s*.55,s*.22,s*.22);   //어뢰관
        c.globalCompositeOperation='lighter';var bl=(t%40<20)?1:.3;c.fillStyle='rgba(255,80,60,'+bl+')';c.beginPath();c.arc(0,-s*1.2,s*.08,0,6.2832);c.fill();
        var hl=c.createRadialGradient(0,s*.05,0,0,s*.05,s*1.6);hl.addColorStop(0,'rgba(200,250,255,.25)');hl.addColorStop(1,'rgba(200,250,255,0)');c.fillStyle=hl;c.fillRect(-s*1.6,-s*1.5,s*3.2,s*3.2);
        c.restore();
    }
    //---- 구형 소형 잠수정(조무래기): 둥근 강철 몸체 + 앞의 커다란 유리 돔 조종석 + 조명등 + 집게팔 + 아래 썰매 다리.
    //     멀리서 다가와 앞쪽에 멈춰 떠 있으면서 집게팔 레이저를 두세 번 쏘고(조준선 -> 발사), 위로 떠올라 사라짐
    function podStart(){mk(36,{kind:'pod',t:0,wz:TR()+28,x:rnd(-.6,.6),y:rnd(.4,.8),hold:rnd(11,15),ht:0,life:9,ph:Math.random()*6,ln:0,las:null});}
    function podUpdate(e){
        var d=e.gdNat,c=Context;d.t++;var z=d.wz-TR(),pc=playerCenter(),w=W(),h=H();
        if(!d.boom){if(z<=d.hold&&d.ht<330){d.ht++;d.wz=TR()+d.hold+Math.sin(d.t*.03)*.15;z=d.hold;}else if(d.ht>=330){d.wz-=.02;d.y+=.006;}
            d.x+=Math.sin(d.t*.017+d.ph)*.0035;d.x=Math.max(-.9,Math.min(.9,d.x));}
        if(z<.8||d.y>1.6){kill(e);return;}
        var p=at(z,d.x,d.y+Math.sin(d.t*.04+d.ph)*.025),s=p.s*.13;e.__lastP=p;
        if(d.boom){d.las=null;boomTick(e,d,p,s);return;}
        var fd=d.x<0?1:-1,arm={x:p.x+fd*s*.95,y:p.y+s*.55};   //집게팔 끝 (화면 가운데 쪽)
        if(!guest()&&!d.las&&d.ht>40&&d.ht<300&&d.t%110===0){d.ln++;d.las={t:0,a:angTo(arm.x,arm.y,pc.x,pc.y),n:d.ln};}
        c.save();c.globalAlpha=fA(z);drawPod(c,p.x,p.y,s,d.t,fd,d.las&&d.las.t<34?d.las.t/34:0);c.restore();
        if(d.las){var L=d.las;L.t++;var LL=Math.hypot(w,h)*1.3,ex=arm.x+Math.cos(L.a)*LL,ey=arm.y+Math.sin(L.a)*LL;c.save();c.globalCompositeOperation='lighter';c.lineCap='round';
            if(L.t<34){L.a+=wrapA(angTo(arm.x,arm.y,pc.x,pc.y)-L.a)*.06;c.strokeStyle='rgba(120,255,200,'+(.2+.3*Math.sin(L.t*.8))+')';c.lineWidth=1.2;c.setLineDash([8,7]);c.beginPath();c.moveTo(arm.x,arm.y);c.lineTo(ex,ey);c.stroke();c.setLineDash([]);}   //조준선
            else{var k=L.t-34,fade=Math.min(1,(22-k)/6),bw=Math.max(2.5,s*.16);if(k===0)gdEnemySfx('laser');
                [[bw*2.4,'40,255,170',.3],[bw,'140,255,210',.75],[bw*.35,'240,255,250',1]].forEach(function(q){c.strokeStyle='rgba('+q[1]+','+(q[2]*fade)+')';c.lineWidth=q[0];c.beginPath();c.moveTo(arm.x,arm.y);c.lineTo(ex,ey);c.stroke();});
                if(segD(pc.x,pc.y,arm.x,arm.y,ex,ey)<bw*.6+playerWidth*.18&&K.canHitPlayer()&&lhit(L,'h')){hurt(e,0);popText.push({x:pc.x,y:pc.y-80,text:'LASER!',t:0,col:'#6affc8'});}
                if(k>22)d.las=null;}
            c.restore();}
        setR(e,p.x-s,p.y-s*.9,s*2,s*1.8,d.life);
    }
    function drawPod(c,x,y,s,t,fd,chg){
        c.save();c.translate(x,y);c.rotate(Math.sin(t*.035)*.06);
        //썰매 다리 + 버팀대
        c.strokeStyle='#1a1e24';c.lineWidth=Math.max(1.5,s*.08);c.lineCap='round';[-1,1].forEach(function(q){c.beginPath();c.moveTo(q*s*.45,s*.6);c.lineTo(q*s*.6,s*1.05);c.stroke();c.beginPath();c.moveTo(q*s*.15,s*.7);c.lineTo(q*s*.4,s*1.05);c.stroke();});
        c.lineWidth=Math.max(2,s*.11);c.beginPath();c.moveTo(-s*1.05,s*1.08);c.lineTo(s*1.05,s*1.08);c.stroke();c.beginPath();c.moveTo(-s*1.05,s*1.08);c.quadraticCurveTo(-s*1.25,s*1.06,-s*1.2,s*.92);c.stroke();
        //옆 추진기 둘
        [-1,1].forEach(function(q){c.fillStyle='#2a3038';c.beginPath();c.ellipse(q*s*1.02,s*.05,s*.2,s*.32,0,0,6.2832);c.fill();c.strokeStyle='#6a7480';c.lineWidth=Math.max(1,s*.04);c.stroke();c.fillStyle='rgba(120,220,255,.35)';c.beginPath();c.ellipse(q*s*1.02,s*.05,s*.1,s*.2,0,0,6.2832);c.fill();});
        //둥근 강철 몸체
        var g=c.createRadialGradient(-s*.35,-s*.4,s*.1,0,0,s*.95);g.addColorStop(0,'#8a949e');g.addColorStop(.45,'#3e4650');g.addColorStop(1,'#12161a');c.fillStyle=g;c.beginPath();c.arc(0,0,s*.88,0,6.2832);c.fill();
        c.strokeStyle='rgba(0,0,0,.45)';c.lineWidth=Math.max(1,s*.03);for(var k=-2;k<=2;k++){c.beginPath();c.ellipse(0,0,s*.88*Math.abs(Math.cos(k*.5)),s*.88,0,0,6.2832);c.stroke();}   //이음새
        c.fillStyle='#b8a070';for(k=0;k<10;k++){var a=k/10*6.2832;c.beginPath();c.arc(Math.cos(a)*s*.8,Math.sin(a)*s*.8,Math.max(.8,s*.03),0,6.2832);c.fill();}   //볼트 고리
        //위 안테나·잠망경 + 붉은 표시등
        c.fillStyle='#2a3038';c.fillRect(-s*.1,-s*1.12,s*.2,s*.3);c.fillRect(s*.3,-s*1.3,s*.04,s*.5);
        //앞 유리 돔 조종석 (어두운 내부에 붉은 계기 불빛)
        c.fillStyle='#4a525c';c.beginPath();c.arc(fd*s*.12,s*.02,s*.66,0,6.2832);c.fill();
        var dg=c.createRadialGradient(fd*s*.12-s*.2,-s*.2,0,fd*s*.12,s*.02,s*.6);dg.addColorStop(0,'rgba(40,70,90,.95)');dg.addColorStop(.7,'rgba(8,16,22,.95)');dg.addColorStop(1,'rgba(2,6,10,1)');c.fillStyle=dg;c.beginPath();c.arc(fd*s*.12,s*.02,s*.58,0,6.2832);c.fill();
        c.fillStyle='rgba(255,60,40,.55)';c.fillRect(fd*s*.12-s*.28,s*.22,s*.56,s*.08);c.fillStyle='rgba(0,0,0,.8)';c.beginPath();c.ellipse(fd*s*.12,s*.05,s*.18,s*.24,0,0,6.2832);c.fill();   //계기판 + 조종사 그림자
        c.strokeStyle='rgba(220,240,255,.55)';c.lineWidth=Math.max(1,s*.05);c.beginPath();c.arc(fd*s*.12,s*.02,s*.5,3.6,4.7);c.stroke();   //유리 반사
        c.strokeStyle='#7a848e';c.lineWidth=Math.max(1.5,s*.07);c.beginPath();c.arc(fd*s*.12,s*.02,s*.6,0,6.2832);c.stroke();
        //집게팔 (레이저 발사구)
        c.strokeStyle='#30363e';c.lineWidth=Math.max(2,s*.12);c.beginPath();c.moveTo(fd*s*.55,s*.45);c.lineTo(fd*s*.8,s*.38);c.lineTo(fd*s*.95,s*.55);c.stroke();
        c.strokeStyle='#8a949e';c.lineWidth=Math.max(1,s*.05);c.beginPath();c.moveTo(fd*s*.95,s*.55);c.lineTo(fd*s*1.08,s*.48);c.moveTo(fd*s*.95,s*.55);c.lineTo(fd*s*1.08,s*.64);c.stroke();
        //조명등 둘 + 레이저 충전 빛
        c.globalCompositeOperation='lighter';[[-.55,-.45],[.62,-.4]].forEach(function(q){var lg=c.createRadialGradient(q[0]*s,q[1]*s,0,q[0]*s,q[1]*s,s*.35);lg.addColorStop(0,'rgba(255,250,220,.95)');lg.addColorStop(1,'rgba(255,240,200,0)');c.fillStyle=lg;c.fillRect(q[0]*s-s*.35,q[1]*s-s*.35,s*.7,s*.7);});
        c.fillStyle='rgba(255,60,50,'+((t%36<18)?.9:.25)+')';c.beginPath();c.arc(s*.32,-s*1.3,Math.max(1,s*.05),0,6.2832);c.fill();
        if(chg>0){var cg=c.createRadialGradient(fd*s*.95,s*.55,0,fd*s*.95,s*.55,s*(.15+.45*chg));cg.addColorStop(0,'rgba(220,255,240,1)');cg.addColorStop(.4,'rgba(60,255,180,.7)');cg.addColorStop(1,'rgba(0,255,150,0)');c.fillStyle=cg;c.beginPath();c.arc(fd*s*.95,s*.55,s*(.15+.45*chg),0,6.2832);c.fill();}
        c.restore();
    }
    //---- 갑판 드론 로봇: 잠수함 갑판에 웅크려 타고 있다가 추진기를 켜고 날아올라 -> 플레이어 위를 맴돌며 유도탄 -> 마지막에 몸통 박치기 돌진 (화면 비율 좌표)
    function botLaunch(x,y){if(guest())return;var w=W(),h=H();mk(37,{kind:'bot',t:0,u:x/w,v:y/h,vx:rnd(-.002,.002),vy:-.007,life:3,ph:Math.random()*6,sd:Math.random()<.5?-1:1});}
    function botUpdate(e){
        var d=e.gdNat,c=Context,w=W(),h=H(),pc=playerCenter();d.t++;var S=h*.034;
        var x=d.u*w,y=d.v*h;e.__lastP={x:x,y:y};
        if(d.boom){boomTick(e,d,{x:x,y:y},S);return;}
        if(d.t<34){d.vy*=.96;d.u+=d.vx;d.v+=d.vy;}   //날아오름
        else if(d.t<230){var tx=pc.x/w+d.sd*(.16+.05*Math.sin(d.t*.03+d.ph)),ty=pc.y/h-.28+.04*Math.sin(d.t*.05);d.vx+=(tx-d.u)*.0009;d.vy+=(ty-d.v)*.0009;d.vx*=.94;d.vy*=.94;d.u+=d.vx;d.v+=d.vy;
            if(d.t===90||d.t===170){var a=angTo(x,y,pc.x,pc.y);eShoot(e,x,y,a+rnd(-.3,.3),2.4,'homing');burst(x,y,'255,150,90',4);gdEnemySfx('homing');}}
        else{if(d.t===230){d.da=angTo(x,y,pc.x,pc.y);popText.push({x:x,y:y-30,text:'!',t:0,col:'#ff5a4a'});}d.u+=Math.cos(d.da)*.009;d.v+=Math.sin(d.da)*.009*w/h;if(d.u<-.2||d.u>1.2||d.v>1.2||d.v<-.2){kill(e);return;}}   //박치기 돌진
        var ang=d.t<230?Math.atan2(d.vy,d.vx)*.3:d.da-Math.PI/2;
        c.save();c.translate(x,y);c.rotate(d.t<230?d.vx*20:ang*.6);
        c.globalCompositeOperation='lighter';var fl=c.createRadialGradient(0,S*.75,0,0,S*.75,S*.7);fl.addColorStop(0,'rgba(200,240,255,.9)');fl.addColorStop(.4,'rgba(80,170,255,.5)');fl.addColorStop(1,'rgba(0,80,255,0)');c.fillStyle=fl;c.beginPath();c.arc(0,S*.75,S*.7,0,6.2832);c.fill();c.globalCompositeOperation='source-over';   //추진기 분사
        c.fillStyle='#16191c';[-1,1].forEach(function(q){c.beginPath();c.moveTo(q*S*.28,S*.1);c.lineTo(q*S*.62,S*.32+Math.sin(d.t*.3)*S*.05);c.lineTo(q*S*.5,S*.42);c.closePath();c.fill();});   //팔
        var g=c.createLinearGradient(-S*.4,-S*.4,S*.4,S*.5);g.addColorStop(0,'#7a7e80');g.addColorStop(.5,'#34383b');g.addColorStop(1,'#111314');c.fillStyle=g;c.beginPath();c.moveTo(-S*.32,-S*.32);c.lineTo(S*.32,-S*.32);c.lineTo(S*.42,S*.1);c.lineTo(S*.22,S*.5);c.lineTo(-S*.22,S*.5);c.lineTo(-S*.42,S*.1);c.closePath();c.fill();c.strokeStyle='#060708';c.lineWidth=1.2;c.stroke();   //몸통
        c.fillStyle='#2a2e31';c.fillRect(-S*.2,-S*.56,S*.4,S*.26);c.fillStyle='rgba(255,50,40,'+(.7+.3*Math.sin(d.t*.4))+')';c.fillRect(-S*.15,-S*.47,S*.3,S*.07);   //머리 + 붉은 바이저
        c.fillStyle='#c84a1a';c.fillRect(-S*.3,-S*.05,S*.6,S*.06);c.restore();
        if(touching(x,y,S*.5)&&K.canHitPlayer()&&lhit(d,'hit')){hurt(e,0);burst(x,y,'255,180,100',14);dieMinor(e,d,0);}
        setR(e,x-S*.5,y-S*.6,S,S*1.2,d.life);
    }
    function drawDeckBot(c,x,y,S,t,i){   //갑판에 웅크린 드론 로봇 (출발 전)
        c.save();c.translate(x,y);c.fillStyle='#121416';c.fillRect(-S*.45,-S*.15,S*.9,S*.2);var g=c.createLinearGradient(0,-S*.7,0,0);g.addColorStop(0,'#6a6e70');g.addColorStop(1,'#1a1d1f');c.fillStyle=g;c.beginPath();c.moveTo(-S*.32,-S*.05);c.lineTo(-S*.28,-S*.5);c.lineTo(S*.28,-S*.5);c.lineTo(S*.32,-S*.05);c.closePath();c.fill();c.strokeStyle='#060708';c.lineWidth=1;c.stroke();
        c.fillStyle='#2a2e31';c.fillRect(-S*.16,-S*.72,S*.32,S*.22);c.fillStyle='rgba(255,50,40,'+(.55+.45*Math.sin(t*.15+i))+')';c.fillRect(-S*.12,-S*.64,S*.24,S*.06);c.restore();}
    //기뢰: 바닥에 사슬로 묶여 물결에 흔들림. 가까워질수록 붉은 등이 빨리 깜빡임
    //물속 기둥 장애물: 바닥부터 천장까지 이어진 굵은 강철 기둥이 줄지어 다가옴 (부술 수 없음 - 빈 틈으로 피해야 함)
    var PIL_AT=[1300,2900],s6Pil=0;
    function pillarRow(){var lanes=[-.62,0,.62];popText.push({x:W()/2,y:H()*.22,text:'PILLARS AHEAD! DODGE!',t:0,col:'#ffb04a'});try{sonar(.09);}catch(err){}
        for(var r=0;r<3;r++){var gap=Math.floor(Math.random()*3);lanes.forEach(function(lx,i){if(i!==gap)mk(31,{kind:'pillar',rw:s6Pil,t:0,wz:TR()+22+r*7,x:lx+rnd(-.05,.05),life:999,ph:Math.random()*6});});}}
    function pillarUpdate(e){
        var d=e.gdNat,c=Context;d.t++;var z=d.wz-TR();if(z<.45){kill(e);return;}hideR(e);if(guest()&&!LOC['P'+d.rw]){LOC['P'+d.rw]=1;popText.push({x:W()/2,y:H()*.22,text:'PILLARS AHEAD! DODGE!',t:0,col:'#ffb04a'});}   /*(멀티) 게스트 화면에도 경고*/e.__lastP=at(z,d.x,.5);if(z>30)return;
        var pb=at(z,d.x,-1.0),pt=at(z,d.x,2.0),hw=Math.max(2,pb.s*.17),x0=pb.x,x1=pt.x;
        c.save();c.globalAlpha=fA(z);
        var g=c.createLinearGradient(x0-hw,0,x0+hw,0);g.addColorStop(0,'#0b0d0f');g.addColorStop(.3,'#46505a');g.addColorStop(.45,'#5c666e');g.addColorStop(.7,'#262c31');g.addColorStop(1,'#08090a');c.fillStyle=g;
        c.beginPath();c.moveTo(x1-hw,pt.y);c.lineTo(x1+hw,pt.y);c.lineTo(x0+hw,pb.y);c.lineTo(x0-hw,pb.y);c.closePath();c.fill();c.strokeStyle='rgba(0,0,0,.8)';c.lineWidth=Math.max(1,hw*.06);c.stroke();
        var L=pb.y-pt.y;for(var k=1;k<6;k++){var yy=pt.y+L*k/6,xx=x1+(x0-x1)*k/6;c.fillStyle='rgba(0,0,0,.45)';c.fillRect(xx-hw*1.06,yy-hw*.08,hw*2.12,hw*.16);c.fillStyle='rgba(200,190,160,.35)';for(var q=-2;q<=2;q++)c.fillRect(xx+q*hw*.4-1,yy-hw*.03,2,2);}   //이음 띠 + 리벳
        for(var k=0;k<5;k++){var rx=x1+(x0-x1)*(.15+k*.17)+Math.sin(k*3.1+d.ph)*hw*.5,ry=pt.y+L*(.15+k*.17);var rg=c.createLinearGradient(0,ry,0,ry+L*.1);rg.addColorStop(0,'rgba(120,70,30,.4)');rg.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=rg;c.fillRect(rx,ry,Math.max(1,hw*.12),L*.1);}   //녹 흘러내림
        var hy=pt.y+L*.55,hx=x1+(x0-x1)*.55;c.save();c.beginPath();c.rect(hx-hw,hy-hw*.35,hw*2,hw*.7);c.clip();c.fillStyle='#c9a21c';c.fillRect(hx-hw,hy-hw*.35,hw*2,hw*.7);c.fillStyle='#111';for(var s2=-4;s2<4;s2++){c.beginPath();c.moveTo(hx+s2*hw*.5,hy+hw*.35);c.lineTo(hx+s2*hw*.5+hw*.25,hy+hw*.35);c.lineTo(hx+s2*hw*.5+hw*.6,hy-hw*.35);c.lineTo(hx+s2*hw*.5+hw*.35,hy-hw*.35);c.closePath();c.fill();}c.restore();   //노랑·검정 경고 띠
        if((d.t>>3)%2===0||z<6){c.globalCompositeOperation='lighter';[.12,.88].forEach(function(f){var lx=x1+(x0-x1)*f,ly=pt.y+L*f,lr=Math.max(3,hw*.35),lg=c.createRadialGradient(lx,ly,0,lx,ly,lr*2.2);lg.addColorStop(0,'rgba(255,90,60,.95)');lg.addColorStop(1,'rgba(255,40,20,0)');c.fillStyle=lg;c.beginPath();c.arc(lx,ly,lr*2.2,0,6.2832);c.fill();});}   //붉은 경고등
        c.restore();
        if(d.t%9===0&&z<14)bub(x1+(x0-x1)*Math.random(),pt.y+L*Math.random(),1,hw*.3);
        if(z<1.3&&z>.6){var pc=playerCenter(),px=x1+(x0-x1)*Math.max(0,Math.min(1,(pc.y-pt.y)/(L||1)));if(Math.abs(pc.x-px)<hw+playerWidth*.2&&K.canHitPlayer()&&lhit(d,'hit')){hurt(e,0);burst(pc.x,pc.y,'255,200,140',18);clank(.25);camKick=Math.max(camKick||0,1.2);shakeUntil=Math.max(shakeUntil||0,gameTime+20);popText.push({x:pc.x,y:pc.y-80,text:'CRASH!',t:0,col:'#ff5a4a'});}}
    }
    function mineUpdate(e){if(e.gdNat&&e.gdNat.kind==='pillar'){pillarUpdate(e);return;}
        var d=e.gdNat,c=Context;d.t++;var z=d.wz-TR();
        if(z<.7){kill(e);return;}
        var yy=d.y+Math.sin(d.t*.035+d.ph)*(d.hid?.006:.025),p=at(z,d.x,yy),b0=at(z,d.x+Math.sin(d.t*.02+d.ph)*.02,0),s=p.s*.095;e.__lastP=p;
        if(d.boom){boomTick(e,d,p,s*1.6);return;}
        c.save();c.globalAlpha=fA(z);
        c.strokeStyle='rgba(40,50,56,.9)';c.lineWidth=Math.max(1,s*.12);c.setLineDash([Math.max(2,s*.25),Math.max(1,s*.12)]);c.beginPath();c.moveTo(b0.x,b0.y);c.lineTo(p.x,p.y+s);c.stroke();c.setLineDash([]);   //사슬
        c.fillStyle='#262c32';c.fillRect(b0.x-s*.6,b0.y-s*.3,s*1.2,s*.3);   //닻 덩어리
        c.fillStyle='#3a3f44';for(var k=0;k<8;k++){var a=k/8*6.2832+.2;c.save();c.translate(p.x,p.y);c.rotate(a);c.fillRect(-s*.1,-s*1.45,s*.2,s*.5);c.fillStyle='#8a8f94';c.fillRect(-s*.13,-s*1.5,s*.26,s*.12);c.fillStyle='#3a3f44';c.restore();}   //뿔(촉발 장치)
        var g=c.createRadialGradient(p.x-s*.35,p.y-s*.35,s*.1,p.x,p.y,s);g.addColorStop(0,'#6a7178');g.addColorStop(1,'#1c2024');c.fillStyle=g;c.beginPath();c.arc(p.x,p.y,s,0,6.2832);c.fill();
        c.strokeStyle='rgba(220,180,60,.8)';c.lineWidth=Math.max(1,s*.1);c.beginPath();c.moveTo(p.x-s,p.y);c.lineTo(p.x+s,p.y);c.stroke();   //노란 띠
        var rate=z<5?6:z<10?12:22,on=(d.t%rate)<rate/2&&(!d.hid||z<9);   /*숨은 기뢰는 가까워져야 깜빡임*/c.globalCompositeOperation='lighter';var rg=c.createRadialGradient(p.x,p.y-s*.2,0,p.x,p.y-s*.2,s*(on?1.4:.6));rg.addColorStop(0,'rgba(255,80,60,'+(on?.95:.4)+')');rg.addColorStop(1,'rgba(255,40,40,0)');c.fillStyle=rg;c.beginPath();c.arc(p.x,p.y-s*.2,s*(on?1.4:.6),0,6.2832);c.fill();
        c.restore();
        var pcm=playerCenter();if(z<3.2&&Math.hypot(pcm.x-p.x,pcm.y-p.y)<s*4+playerWidth*.3&&K.canHitPlayer()){hurt(e,1);var pc=pcm;popText.push({x:pc.x,y:pc.y-80,text:'MINE!!  -2',t:0,col:'#ff6a4a'});camKick=Math.max(camKick||0,1.4);shakeUntil=Math.max(shakeUntil||0,gameTime+30);snd(window.crash02_sound);try{gdVibrate([120,40,160]);}catch(err){}damageEnemy(e,99);}
        setR(e,p.x-s*1.3,p.y-s*1.3,s*2.6,s*2.6,d.life);
    }
    //드론 상어: 멀리서 헤엄쳐 오다가 가까워지면 화면 위(비율 좌표)에서 플레이어 주위를 돌고 -> 물기 돌진 / 꼬리 후려치기 -> 도망
    function sharkUpdate(e){
        var d=e.gdNat,c=Context,w=W(),h=H(),pc=playerCenter();d.t++;
        if(d.ph==='come'){
            d.wz-=.07;var z=d.wz-TR();d.x+=Math.sin(d.t*.03+d.sw)*.006;d.x=Math.max(-.85,Math.min(.85,d.x));
            var p=at(z,d.x,d.y),s=p.s*.25;e.__lastP=p;
            if(d.boom){boomTick(e,d,p,s);return;}
            if(z<2.6){d.ph='circle';d.pt=0;d.u=p.x/w;d.v=p.y/h;d.sz=s/h;d.a=Math.cos(d.t*.03+d.sw)>0?0:Math.PI;d.oa=Math.atan2(p.y-pc.y,p.x-pc.x);}
            else{c.save();c.globalAlpha=fA(z);drawShark(c,p.x,p.y,s,Math.cos(d.t*.03+d.sw)>0?.15:Math.PI-.15,d.t,0);c.restore();setR(e,p.x-s,p.y-s*.45,s*2,s*.9,d.life);return;}
        }
        if(d.kv==null)d.kv=d.v;var kf=function(v){return .35+.85*Math.max(.05,Math.min(1.15,v));};   //원근감: 화면 위(앞쪽 멀리)로 갈수록 작게, 아래(가까이)로 올수록 크게
        var x=d.u*w,y=d.v*h,S=d.sz*h*kf(d.v)/kf(d.kv);e.__lastP={x:x,y:y};
        if(d.boom){boomTick(e,d,{x:x,y:y},S);return;}
        d.pt++;var tx,ty,spd,mouth=0;
        if(d.ph==='circle'){d.oa+=.035;var R=h*.26;tx=pc.x+Math.cos(d.oa)*R;ty=pc.y+Math.sin(d.oa)*R*.7;spd=.07;if(d.pk?gameTime>=d.pk.go:d.pt>70+(d.n%2)*30){if(d.pk&&once(d.pk,'say')){popText.push({x:w/2,y:h*.3,text:'PACK ATTACK!!',t:0,col:'#ff5a4a'});try{sonar(.1);}catch(err){}}d.ph=d.pk?'bite':Math.random()<.6?'bite':'tail';d.pk=null;d.pt=0;d.n++;d.lx=pc.x/w;d.ly=pc.y/h;}}
        else if(d.ph==='bite'){mouth=1;if(d.pt<14){tx=x;ty=y;spd=0;d.a=angTo(x,y,pc.x,pc.y);mouth=d.pt/14;}else{tx=d.lx*w+(pc.x-d.lx*w)*.5;ty=d.ly*h+(pc.y-d.ly*h)*.5;spd=.16;}
            if(d.pt>=14&&touching(x+Math.cos(d.a)*S*.8,y+Math.sin(d.a)*S*.8,S*.4)){
                if(typeof lastSlash!=='undefined'&&gameTime-lastSlash<16&&lhit(d,'par'+d.n)){popText.push({x:x,y:y-50,text:'PARRY!',t:0,col:'#9fe8ff'});burst(x,y,'200,240,255',24);damageEnemy(e,6);d.ph='flee';d.pt=0;}
                else if(K.canHitPlayer()&&lhit(d,'bite'+d.n)){hurt(e,0);popText.push({x:pc.x,y:pc.y-80,text:'BITE!!',t:0,col:'#ff5a4a'});burst(pc.x,pc.y,'255,140,120',22);camKick=Math.max(camKick||0,1.1);shakeUntil=Math.max(shakeUntil||0,gameTime+22);snd(window.crash01_sound);d.ph='flee';d.pt=0;}}
            if(d.pt>44){d.ph='flee';d.pt=0;}}
        else if(d.ph==='tail'){   //옆으로 붙은 뒤 몸을 휙 돌려 꼬리로 후려침
            if(d.pt<26){var sd=x<pc.x?-1:1;tx=pc.x+sd*S*1.3;ty=pc.y-S*.2;spd=.12;d.a=sd<0?0:Math.PI;}
            else{tx=x;ty=y;spd=0;var k=Math.min(1,(d.pt-26)/12);d.spin=k;var ta=d.a+Math.PI*k*(x<pc.x?1:-1),tail={x:x-Math.cos(ta)*S*1.1,y:y-Math.sin(ta)*S*1.1};
                if(k>.3&&k<1&&Math.hypot(tail.x-pc.x,tail.y-pc.y)<S*.7+playerWidth*.25&&K.canHitPlayer()&&lhit(d,'tail'+d.n)){hurt(e,0);popText.push({x:pc.x,y:pc.y-80,text:'TAIL HIT!',t:0,col:'#ff5a4a'});burst(pc.x,pc.y,'255,160,120',20);camKick=Math.max(camKick||0,1);}
                if(d.pt>46){d.ph='flee';d.pt=0;d.spin=0;d.a+=Math.PI;}}}
        else{   //도망: 화면 바깥쪽으로 헤엄쳐 멀어짐(작아짐)
            var ex=x<w/2?-.3*w:1.3*w;tx=ex;ty=y-h*.1;spd=.04+d.pt*.002;d.sz*=.992;if(d.pt>120||x<-w*.2||x>w*1.2){kill(e);return;}}
        if(spd>0){var nx=x+(tx-x)*spd,ny=y+(ty-y)*spd;if(d.ph!=='tail'||d.pt<26){var mv=Math.atan2(ny-y,nx-x);if(Math.hypot(nx-x,ny-y)>.5)d.a=d.a+wrapA(mv-d.a)*.25;}x=nx;y=ny;}
        x=Math.max(-w*.3,Math.min(w*1.3,x));y=Math.max(h*.08,Math.min(h*.95,y));d.u=x/w;d.v=y/h;
        var ra=d.a+(d.spin?Math.PI*d.spin*(x<pc.x?1:-1):0);
        drawShark(c,x,y,S,ra,d.t,mouth);
        setR(e,x-S*.9,y-S*.45,S*1.8,S*.9,d.life);
        if(d.ph!=='flee'&&d.t%20===0)bub(x-Math.cos(ra)*S,y-Math.sin(ra)*S,2,S*.1);
    }
    function drawShark(c,x,y,S,a,t,mouth){   //전투 기계 상어 옆모습 (머리 = +x 방향): 각진 장갑판·노출된 관절·유압 실린더·마디 꼬리·센서 바이저·금속 턱
        c.save();c.translate(x,y);c.rotate(a);if(Math.cos(a)<0)c.scale(1,-1);var L=S,sw=Math.sin(t*.25)*.25,lw=Math.max(1,L*.014);
        c.lineJoin='miter';
        //꼬리: 관절 원판으로 이어진 네 마디 + 칼날 꼬리지느러미
        c.save();c.translate(-L*.5,0);
        for(var k=0;k<4;k++){c.rotate(sw*(.4+k*.25));var hh=L*(.13-k*.022);
            c.fillStyle='#1a1e22';c.beginPath();c.arc(0,0,hh*.75,0,6.2832);c.fill();c.fillStyle='#6a737c';c.beginPath();c.arc(0,0,hh*.38,0,6.2832);c.fill();   //관절
            var tg=c.createLinearGradient(0,-hh,0,hh);tg.addColorStop(0,'#5a636c');tg.addColorStop(.5,'#2c3238');tg.addColorStop(1,'#15191c');c.fillStyle=tg;
            c.beginPath();c.moveTo(-L*.02,-hh);c.lineTo(-L*.15,-hh*.8);c.lineTo(-L*.15,hh*.8);c.lineTo(-L*.02,hh);c.closePath();c.fill();c.strokeStyle='#0a0c0e';c.lineWidth=lw;c.stroke();
            c.fillStyle='#d8601c';c.fillRect(-L*.12,-hh*.85,L*.05,hh*.18);c.translate(-L*.15,0);}
        c.fillStyle='#22272c';c.beginPath();c.moveTo(0,-L*.04);c.lineTo(-L*.12,-L*.42);c.lineTo(-L*.2,-L*.4);c.lineTo(-L*.1,0);c.lineTo(-L*.18,L*.3);c.lineTo(-L*.1,L*.3);c.lineTo(0,L*.04);c.closePath();c.fill();c.strokeStyle='#8a949e';c.lineWidth=lw;c.beginPath();c.moveTo(-L*.12,-L*.42);c.lineTo(-L*.02,-L*.05);c.stroke();   //꼬리 칼날
        c.restore();
        //몸통 밑판(어두운 프레임)
        c.fillStyle='#0e1114';c.beginPath();c.moveTo(L*.98,L*.02);c.lineTo(L*.72,-L*.2);c.lineTo(L*.2,-L*.27);c.lineTo(-L*.38,-L*.19);c.lineTo(-L*.56,-L*.08);c.lineTo(-L*.56,L*.08);c.lineTo(-L*.3,L*.19);c.lineTo(L*.2,L*.21);c.lineTo(L*.66,L*.16);c.closePath();c.fill();
        //등 장갑판 세 장 (겹쳐 있음)
        var pl=[[L*.98,L*.0,L*.7,-L*.21,L*.4,-L*.22,L*.42,L*.02],[L*.44,-L*.23,L*.05,-L*.27,-L*.1,-L*.03,L*.4,-L*.01],[L*.06,-L*.25,-L*.38,-L*.18,-L*.5,-L*.05,-L*.08,-L*.04]];
        for(var p=0;p<3;p++){var q=pl[p],ag=c.createLinearGradient(0,-L*.27,0,0);ag.addColorStop(0,'#8a949e');ag.addColorStop(.35,'#4c555e');ag.addColorStop(1,'#262c32');c.fillStyle=ag;c.beginPath();c.moveTo(q[0],q[1]);c.lineTo(q[2],q[3]);c.lineTo(q[4],q[5]);c.lineTo(q[6],q[7]);c.closePath();c.fill();c.strokeStyle='#0a0c0e';c.lineWidth=lw;c.stroke();
            c.strokeStyle='rgba(200,210,220,.5)';c.beginPath();c.moveTo(q[2],q[3]+lw);c.lineTo(q[4],q[5]+lw);c.stroke();}
        //배 쪽: 노출된 기계 프레임 + 유압 실린더
        c.fillStyle='#2a3036';c.beginPath();c.moveTo(L*.62,L*.02);c.lineTo(L*.6,L*.15);c.lineTo(L*.2,L*.2);c.lineTo(-L*.3,L*.17);c.lineTo(-L*.5,L*.06);c.lineTo(-L*.5,0);c.closePath();c.fill();
        c.strokeStyle='#7a848e';c.lineWidth=Math.max(1,L*.025);c.beginPath();c.moveTo(L*.35,L*.1);c.lineTo(-L*.15,L*.12);c.stroke();c.strokeStyle='#b8c0c8';c.lineWidth=Math.max(1,L*.012);c.beginPath();c.moveTo(L*.12,L*.1);c.lineTo(-L*.15,L*.12);c.stroke();   //실린더 피스톤
        c.fillStyle='#d8601c';c.fillRect(-L*.36,L*.03,L*.1,L*.04);
        c.fillStyle='#14181c';for(var gl=0;gl<4;gl++){c.beginPath();c.moveTo(L*(.38-gl*.05),-L*.02);c.lineTo(L*(.36-gl*.05),L*.12);c.lineTo(L*(.34-gl*.05),L*.12);c.lineTo(L*(.36-gl*.05),-L*.02);c.closePath();c.fill();}   //흡입구 슬릿
        //등지느러미: 각진 칼날 + 가장자리 금속광
        c.fillStyle='#1c2126';c.beginPath();c.moveTo(L*.18,-L*.25);c.lineTo(-L*.05,-L*.62);c.lineTo(-L*.12,-L*.6);c.lineTo(-L*.2,-L*.2);c.closePath();c.fill();c.strokeStyle='#9aa4ae';c.lineWidth=lw;c.beginPath();c.moveTo(L*.18,-L*.25);c.lineTo(-L*.05,-L*.62);c.stroke();
        //가슴지느러미 (관절에서 꺾임)
        c.fillStyle='#1a1e22';c.beginPath();c.arc(L*.26,L*.17,L*.04,0,6.2832);c.fill();c.fillStyle='#2c3238';c.beginPath();c.moveTo(L*.28,L*.17);c.lineTo(L*.02,L*.48);c.lineTo(-L*.04,L*.46);c.lineTo(L*.18,L*.17);c.closePath();c.fill();c.strokeStyle='#8a949e';c.lineWidth=lw;c.stroke();
        //금속 아래턱 (물 때 벌어짐) + 톱니 이빨
        var jo=mouth*L*.13;c.save();c.translate(L*.62,L*.1);c.rotate(mouth*.35);c.fillStyle='#3a4249';c.beginPath();c.moveTo(0,0);c.lineTo(L*.34,-L*.06);c.lineTo(L*.3,L*.04);c.lineTo(0,L*.08);c.closePath();c.fill();c.strokeStyle='#0a0c0e';c.lineWidth=lw;c.stroke();
        if(mouth>0){c.fillStyle='#d8dee4';for(var tt=0;tt<5;tt++){var tx=L*(.04+tt*.06);c.beginPath();c.moveTo(tx,-L*.02);c.lineTo(tx+L*.03,-L*.02);c.lineTo(tx+L*.015,-L*.07);c.closePath();c.fill();}}c.restore();
        if(mouth>0){c.fillStyle='#d8dee4';for(var tu=0;tu<5;tu++){var ux=L*(.66+tu*.06);c.beginPath();c.moveTo(ux,L*.07);c.lineTo(ux+L*.03,L*.07);c.lineTo(ux+L*.015,L*.12);c.closePath();c.fill();}}
        //센서 바이저 (가로 슬릿 + 붉은 스캔 점)
        c.fillStyle='#050607';c.beginPath();c.moveTo(L*.84,-L*.07);c.lineTo(L*.58,-L*.13);c.lineTo(L*.56,-L*.08);c.lineTo(L*.82,-L*.03);c.closePath();c.fill();
        c.globalCompositeOperation='lighter';var sx=L*(.6+.2*(.5+.5*Math.sin(t*.15))),eg=c.createRadialGradient(sx,-L*.08,0,sx,-L*.08,L*.12);eg.addColorStop(0,'rgba(255,235,220,1)');eg.addColorStop(.3,'rgba(255,40,30,.95)');eg.addColorStop(1,'rgba(255,0,0,0)');c.fillStyle=eg;c.fillRect(sx-L*.12,-L*.2,L*.24,L*.24);
        c.fillStyle='rgba(255,60,40,.55)';c.fillRect(L*.58,-L*.1,L*.25,Math.max(1,L*.01));
        var th=c.createRadialGradient(-L*.56,0,0,-L*.56,0,L*.14);th.addColorStop(0,'rgba(150,230,255,.7)');th.addColorStop(1,'rgba(100,200,255,0)');c.fillStyle=th;c.fillRect(-L*.72,-L*.15,L*.3,L*.3);
        c.restore();
    }
    //드론 물고기: 검은 장갑 전투 드론 (작고 떼로 다님)
    function fishUpdate(e){
        var d=e.gdNat,c=Context;d.t++;d.wz-=.02;var z=d.wz-TR();d.x+=Math.sin(d.t*.04+d.ph)*.005+d.dir*.0015;d.y+=Math.cos(d.t*.05+d.ph)*.003;d.x=Math.max(-.95,Math.min(.95,d.x));d.y=Math.max(.1,Math.min(.9,d.y));
        if(z<.85){kill(e);return;}
        var p=at(z,d.x,d.y),s=p.s*.055;e.__lastP=p;
        if(d.boom){boomTick(e,d,p,s);return;}
        if(z<12&&z>2.4&&(d.t%70===40||d.t%70===48)){var pc=playerCenter();eShoot(e,p.x,p.y,angTo(p.x,p.y,pc.x,pc.y)+rnd(-.08,.08),3,'aim');burst(p.x,p.y,'255,150,80',3);if(d.t%70===40)blub(.03);}   //(더 자주) 2연발
        if(!d.dash&&z<5&&z>2&&Math.random()<.006)d.dash=1;if(d.dash){d.wz-=.09;var pc3=playerCenter();d.x+=((pc3.x/W()-.5)*1.6-d.x)*.04;}   //가끔 플레이어에게 몸통 돌진
        c.save();c.globalAlpha=fA(z);drawFish(c,p.x,p.y,s,d.t,d.dir*(Math.cos(d.t*.04+d.ph)>0?1:-1));c.restore();
        if(z<1.6&&touching(p.x,p.y,s*.8)&&K.canHitPlayer()&&lhit(d,'hit')){hurt(e,0);burst(p.x,p.y,'255,180,100',12);}
        setR(e,p.x-s*1.1,p.y-s,s*2.2,s*2,d.life);
    }
    function drawFish(c,x,y,s,t,dir){   //전투용 드론 물고기: 각진 검은 장갑 몸체 + 주황 경고 도장 + 붉은 센서 + 꼬리 추진기
        c.save();c.translate(x,y+Math.sin(t*.1)*s*.06);if(dir<0)c.scale(-1,1);var sw=Math.sin(t*.4)*.18;
        c.save();c.translate(-s*.85,0);c.rotate(sw);c.fillStyle='#1a1f24';c.beginPath();c.moveTo(0,0);c.lineTo(-s*.55,-s*.5);c.lineTo(-s*.4,0);c.lineTo(-s*.55,s*.5);c.closePath();c.fill();c.fillStyle='#d8601c';c.fillRect(-s*.5,-s*.05,s*.35,s*.1);c.restore();   //꼬리지느러미
        var g=c.createLinearGradient(0,-s*.6,0,s*.6);g.addColorStop(0,'#4a525c');g.addColorStop(.5,'#22282e');g.addColorStop(1,'#0e1216');c.fillStyle=g;
        c.beginPath();c.moveTo(s*1.05,0);c.lineTo(s*.55,-s*.5);c.lineTo(-s*.35,-s*.58);c.lineTo(-s*.9,-s*.18);c.lineTo(-s*.9,s*.18);c.lineTo(-s*.35,s*.55);c.lineTo(s*.55,s*.45);c.closePath();c.fill();c.strokeStyle='#07090b';c.lineWidth=Math.max(1,s*.05);c.stroke();
        c.fillStyle='#d8601c';c.beginPath();c.moveTo(s*.2,-s*.52);c.lineTo(s*.32,-s*.52);c.lineTo(s*.12,s*.5);c.lineTo(0,s*.5);c.closePath();c.fill();c.beginPath();c.moveTo(-s*.32,-s*.56);c.lineTo(-s*.22,-s*.56);c.lineTo(-s*.4,s*.53);c.lineTo(-s*.5,s*.5);c.closePath();c.fill();   //주황 경고 띠
        c.strokeStyle='rgba(140,150,160,.45)';c.lineWidth=Math.max(1,s*.03);c.beginPath();c.moveTo(s*.55,-s*.5);c.lineTo(s*.55,s*.45);c.moveTo(-s*.6,-s*.4);c.lineTo(-s*.6,s*.4);c.stroke();   //장갑 이음선
        c.fillStyle='#14181c';c.beginPath();c.moveTo(-s*.1,-s*.56);c.lineTo(-s*.5,-s*.95);c.lineTo(-s*.45,-s*.5);c.closePath();c.fill();c.beginPath();c.moveTo(s*.1,s*.45);c.lineTo(-s*.25,s*.85);c.lineTo(-s*.2,s*.47);c.closePath();c.fill();   //날카로운 지느러미
        c.fillStyle='#050608';c.fillRect(s*.5,-s*.2,s*.38,s*.12);c.globalCompositeOperation='lighter';var eg=c.createRadialGradient(s*.72,-s*.14,0,s*.72,-s*.14,s*.3);eg.addColorStop(0,'rgba(255,220,200,.95)');eg.addColorStop(.3,'rgba(255,50,40,.9)');eg.addColorStop(1,'rgba(255,0,0,0)');c.fillStyle=eg;c.fillRect(s*.4,-s*.45,s*.65,s*.6);   //붉은 센서
        var th=c.createRadialGradient(-s*.95,0,0,-s*.95,0,s*.3);th.addColorStop(0,'rgba(150,220,255,.6)');th.addColorStop(1,'rgba(100,200,255,0)');c.fillStyle=th;c.fillRect(-s*1.3,-s*.3,s*.6,s*.6);
        c.restore();
    }
    function minorDamage6(e,dmg){
        var d=e.gdNat;if(!d||d.boom)return;
        if(d.kind==='pillar'){var r9=e.gdRect;return;}   //기둥은 부서지지 않음
        if(d.kind==='mine'){dieMinor(e,d,90);return;}
        if(d.kind==='shark'&&typeof lastSlash!=='undefined'&&gameTime===lastSlash){   //다가온 로봇 상어는 검으로 베면 한 번에 두 동강 + 체력 1 회복
            var r2=e.gdRect,sx=r2?r2.x+r2.w/2:W()/2,sy=r2?r2.y+r2.h/2:H()/2;d.life=0;e.enemy_life=0;burst(sx,sy,'160,230,255',22);burst(sx,sy,'255,200,140',14);K.ring(sx,sy,70,5,'170,235,255',12);bub(sx,sy,14,30);
            popText.push({x:sx,y:sy-40,text:'SLASH!',t:0,col:'#9fe8ff'});
            if(player_life<ini_player_life){player_life++;var pc2=playerCenter();popText.push({x:pc2.x,y:pc2.y-70,text:'체력 +1',t:0,col:'#ff6b7d'});burst(pc2.x,pc2.y,'255,90,110',16);}
            dieMinor(e,d,320);return;}
        d.life-=dmg;e.enemy_life=d.life;var r=e.gdRect;if(r)burst(r.x+r.w/2,r.y+r.h/2,'255,190,120',5);
        if(d.life<=0)dieMinor(e,d,d.kind==='bot'?150:d.kind==='pod'?300:d.kind==='sub'?260:d.kind==='shark'?320:110);
    }

    // ================= 어뢰 그림 (이 스테이지의 유도탄·직진탄 = 어뢰, 연기 대신 기포 꼬리) =================
    var baseDrawEB=drawEB;
    drawEB=function(c,b){
        if(gdStage!==6||!(b.kind==='homing'||b.kind==='rocket'))return baseDrawEB(c,b);
        if(b.fish)return drawFishTorp(c,b);
        var size=b._size*(b.big?1.35:1);
        c.globalCompositeOperation='source-over';c.lineWidth=1;
        for(var s=0;s<b.smoke.length;s++){var sm=b.smoke[s];c.strokeStyle='rgba(210,248,255,'+Math.min(1,sm.a*1.8).toFixed(3)+')';c.beginPath();c.arc(sm.x+Math.sin(sm.r+s)*2,sm.y-(8-sm.r*.3),Math.max(1,sm.r*.3),0,6.2832);c.stroke();}
        c.save();c.translate(b.x,b.y);c.rotate(b.a);
        c.globalCompositeOperation='lighter';c.globalAlpha=.55+.25*Math.sin(b.t*.4);c.drawImage(bulletSprite('255,40,30'),-size*1.7,-size*1.05,size*3.4,size*2.1);c.globalAlpha=1;c.globalCompositeOperation='source-over';   /*(눈에 잘 띄게) 붉은 빛 테두리*/
        c.fillStyle='#c4161a';c.beginPath();c.moveTo(size*.95,0);c.quadraticCurveTo(size*.85,-size*.27,size*.5,-size*.27);c.lineTo(-size*1.05,-size*.24);c.lineTo(-size*1.05,size*.24);c.lineTo(size*.5,size*.27);c.quadraticCurveTo(size*.85,size*.27,size*.95,0);c.fill();
        c.fillStyle='#ff8a70';c.fillRect(-size*.9,-size*.22,size*1.4,size*.09);
        c.fillStyle='#ffe0a0';c.fillRect(size*.25,-size*.27,size*.12,size*.54);
        c.fillStyle='#161b20';c.beginPath();c.moveTo(-size*.8,0);c.lineTo(-size*1.2,-size*.45);c.lineTo(-size*1.05,0);c.lineTo(-size*1.2,size*.45);c.closePath();c.fill();
        c.strokeStyle='rgba(30,36,42,.9)';c.lineWidth=Math.max(1,size*.08);var pa=b.t*.8;c.beginPath();c.moveTo(-size*1.15,Math.sin(pa)*size*.35);c.lineTo(-size*1.15,-Math.sin(pa)*size*.35);c.stroke();
        c.globalCompositeOperation='lighter';c.drawImage(bulletSprite(b.kind==='homing'?'255,110,80':'255,220,140'),size*.55,-size*.45,size*.9,size*.9);
        c.restore();
    };

    //---- 물고기 어뢰: 총·검으로 맞받아 터뜨릴 수 있고, 플레이어에 맞아도 터짐. (멀티) 게스트가 터뜨린 것은 호스트에 알려 지움
    var fishN=0;
    function fishBoom(x,y,big){burst(x,y,'255,200,120',big?26:18);burst(x,y,'200,240,255',12);K.ring(x,y,big?70:50,5,'255,190,120',14);try{K.pop(x,y,big?28:20,PAL,false);}catch(err){}try{K.embers(x,y,12,5,'255,160,80',1.3);}catch(err){}bub(x,y,8,22);hitBoom(TOUCH?.3:.26,true);camKick=Math.max(camKick||0,.6);}
    function fishGone(b){if(!b.fid)return;LOC['F'+b.fid]=1;if(guest())try{GDNet.send({t:'s6f',f:b.fid});}catch(err){}}
    window.gdFishHit=function(b,x,y){fishBoom(x,y,true);fishGone(b);};
    if(typeof shootDownMissile==='function'){var baseSDM=shootDownMissile;shootDownMissile=function(b,i){if(b&&b.fish){fishBoom(b.x,b.y,false);fishGone(b);}return baseSDM(b,i);};}
    try{if(window.GDNet&&GDNet.on)GDNet.on('s6f',function(m){for(var i=eBullets.length-1;i>=0;i--){var q=eBullets[i];if(q.fid===m.f){fishBoom(q.x,q.y,false);eBullets.splice(i,1);}}});}catch(err){}
    function fishUpd(){   //검으로 베면 근처 물고기 어뢰 폭발 + 게스트: 이미 터뜨린 것은 호스트 상태로 다시 나타나도 지움
        if(!eBullets||!eBullets.length)return;var pc=playerCenter(),sl=typeof lastSlash!=='undefined'&&gameTime-lastSlash<=4,R=playerWidth*.9+70;
        for(var i=eBullets.length-1;i>=0;i--){var q=eBullets[i];if(!q.fish)continue;if(q.fid&&LOC['F'+q.fid]){eBullets.splice(i,1);continue;}
            if(sl&&Math.hypot(q.x-pc.x,q.y-pc.y)<R+(q._size||10)){popText.push({x:q.x,y:q.y-30,text:'SLICE!',t:0,col:'#9fe8ff'});shootDownMissile(q,i);}}}
    function drawFishTorp(c,b){   //크라켄의 유도탄: 크고 사나운 기계 물고기 어뢰 (장갑 비늘판·톱니 턱·붉은 눈·퍼덕이는 꼬리, 꼬리 쪽 추진 불빛)
        var L=b._size*2.2,hh=L*.3,fl=Math.sin(b.t*.55)*.45;c.globalCompositeOperation='source-over';c.lineWidth=1;
        for(var s=0;s<b.smoke.length;s++){var sm=b.smoke[s];c.strokeStyle='rgba(210,248,255,'+Math.min(1,sm.a*1.8).toFixed(3)+')';c.beginPath();c.arc(sm.x+Math.sin(sm.r+s)*2,sm.y-(8-sm.r*.3),Math.max(1,sm.r*.35),0,6.2832);c.stroke();}
        c.save();c.translate(b.x,b.y);c.rotate(b.a);c.lineJoin='round';
        c.save();c.translate(-L*.78,0);c.rotate(fl);c.fillStyle='#1b2127';c.beginPath();c.moveTo(L*.08,-hh*.18);c.lineTo(-L*.42,-hh*1.15);c.lineTo(-L*.28,-hh*.2);c.lineTo(-L*.3,0);c.lineTo(-L*.28,hh*.2);c.lineTo(-L*.42,hh*1.15);c.lineTo(L*.08,hh*.18);c.closePath();c.fill();c.strokeStyle='#07090b';c.stroke();
            c.strokeStyle='rgba(150,170,190,.45)';c.beginPath();c.moveTo(0,0);c.lineTo(-L*.36,-hh*.9);c.moveTo(0,0);c.lineTo(-L*.36,hh*.9);c.stroke();c.restore();   //갈라진 꼬리지느러미 (퍼덕임)
        c.fillStyle='#161b20';c.beginPath();c.moveTo(-L*.15,-hh*.9);c.lineTo(-L*.42,-hh*1.75);c.lineTo(-L*.05,-hh*1.55);c.lineTo(L*.18,-hh*1.45);c.lineTo(L*.32,-hh*.85);c.closePath();c.fill();c.strokeStyle='#07090b';c.stroke();   //등의 칼날 지느러미
        c.beginPath();c.moveTo(L*.05,hh*.75);c.lineTo(-L*.3,hh*1.45);c.lineTo(-L*.12,hh*.8);c.closePath();c.fill();c.stroke();   //배 지느러미
        var g=c.createLinearGradient(0,-hh,0,hh);g.addColorStop(0,'#7c8894');g.addColorStop(.3,'#3e4852');g.addColorStop(.7,'#1c2228');g.addColorStop(1,'#0a0d10');c.fillStyle=g;
        c.beginPath();c.moveTo(-L*.82,-hh*.22);c.quadraticCurveTo(-L*.3,-hh*1.15,L*.45,-hh*.95);c.quadraticCurveTo(L*.85,-hh*.75,L*1.02,-hh*.12);c.lineTo(L*.62,hh*.05);c.lineTo(L*.98,hh*.3);c.quadraticCurveTo(L*.7,hh*1.0,L*.2,hh*.95);c.quadraticCurveTo(-L*.4,hh*.95,-L*.82,hh*.22);c.closePath();c.fill();c.strokeStyle='#05070a';c.lineWidth=Math.max(1,L*.025);c.stroke();   //몸통 (벌린 턱)
        c.fillStyle='#2a0806';c.beginPath();c.moveTo(L*1.0,-hh*.1);c.lineTo(L*.6,hh*.05);c.lineTo(L*.96,hh*.28);c.closePath();c.fill();   //입속
        c.fillStyle='#d8dde2';for(var k=0;k<4;k++){var tx=L*(.66+k*.085);c.beginPath();c.moveTo(tx,-hh*(.06+k*.018));c.lineTo(tx+L*.035,hh*.1);c.lineTo(tx+L*.06,-hh*(.07+k*.018));c.fill();c.beginPath();c.moveTo(tx,hh*(.1+k*.045));c.lineTo(tx+L*.035,-hh*.0);c.lineTo(tx+L*.06,hh*(.12+k*.045));c.fill();}   //톱니 이빨
        c.strokeStyle='rgba(0,0,0,.55)';c.lineWidth=Math.max(1,L*.018);c.beginPath();for(var k=0;k<4;k++){var px=-L*.5+k*L*.24;c.moveTo(px,-hh*.85+k*hh*.02);c.quadraticCurveTo(px+L*.08,0,px,hh*.85);}c.stroke();   //장갑 비늘판 이음매
        c.strokeStyle='rgba(200,215,230,.5)';c.lineWidth=Math.max(1,L*.015);c.beginPath();c.moveTo(-L*.6,-hh*.55);c.quadraticCurveTo(0,-hh*.95,L*.55,-hh*.78);c.stroke();   //등 반사광
        c.fillStyle='#0b0e11';c.beginPath();c.arc(L*.58,-hh*.42,hh*.24,0,6.2832);c.fill();
        c.globalCompositeOperation='lighter';var ep=.75+.25*Math.sin(b.t*.4),eg=c.createRadialGradient(L*.58,-hh*.42,0,L*.58,-hh*.42,hh*.55);eg.addColorStop(0,'rgba(255,230,200,'+ep+')');eg.addColorStop(.3,'rgba(255,60,40,'+ep+')');eg.addColorStop(1,'rgba(255,0,0,0)');c.fillStyle=eg;c.beginPath();c.arc(L*.58,-hh*.42,hh*.55,0,6.2832);c.fill();   //붉은 눈
        var tg=c.createRadialGradient(-L*.84,0,0,-L*.84,0,hh*.9);tg.addColorStop(0,'rgba(220,250,255,.9)');tg.addColorStop(.4,'rgba(90,200,255,.45)');tg.addColorStop(1,'rgba(0,120,255,0)');c.fillStyle=tg;c.beginPath();c.arc(-L*.84,0,hh*.9,0,6.2832);c.fill();   //꼬리 추진 불빛
        c.restore();c.globalCompositeOperation='source-over';
    }
    // ================= 중간 보스: LEVIATHAN (거대 최신 잠수함) =================
    var MS=null;   //정면·측면·후면 그림 (처음 한 번 그려 둠)
    var SIDE={w:1200,h:440,L:12},FRONT={w:700,h:540,L:4.8},BACK={w:700,h:540,L:4.8};   //(통로가 좁아 보이지 않게 폭을 줄임)
    function cv(w,h){var c=document.createElement('canvas');c.width=w;c.height=h;return c;}
    function hullGrad(x,y0,y1){var g=x.createLinearGradient(0,y0,0,y1);g.addColorStop(0,'#59636d');g.addColorStop(.12,'#353d45');g.addColorStop(.5,'#1d2328');g.addColorStop(.85,'#121619');g.addColorStop(1,'#07090b');return g;}
    //흡음 타일: 선체를 덮은 아주 옅은 격자 (clip 안에서)
    function tiles(x,x0,y0,x1,y1,s){x.strokeStyle='rgba(0,0,0,.28)';x.lineWidth=1;x.beginPath();for(var a=x0;a<x1;a+=s){x.moveTo(a,y0);x.lineTo(a,y1);}for(var b=y0;b<y1;b+=s*.8){x.moveTo(x0,b);x.lineTo(x1,b);}x.stroke();
        x.strokeStyle='rgba(140,155,170,.06)';x.beginPath();for(a=x0+1;a<x1;a+=s){x.moveTo(a,y0);x.lineTo(a,y1);}x.stroke();}
    //근접 방어 기관포(연발포): 흰 레이더 돔 + 회전 총열 다발. fw=true 면 정면(총구 다발이 보임), 아니면 옆모습(총열이 앞으로)
    function ciwsArt(x,cx,cy,s,fw){x.save();x.translate(cx,cy);x.scale(s,s);
        x.fillStyle='#1a1f24';x.beginPath();x.moveTo(-24,0);x.lineTo(-18,-16);x.lineTo(18,-16);x.lineTo(24,0);x.closePath();x.fill();x.strokeStyle='#07090b';x.lineWidth=2;x.stroke();   //받침
        var g=x.createRadialGradient(-6,-44,2,0,-36,22);g.addColorStop(0,'#c8ccd0');g.addColorStop(.6,'#7a8288');g.addColorStop(1,'#3a4046');x.fillStyle=g;x.beginPath();x.ellipse(0,-36,15,22,0,0,6.2832);x.fill();x.stroke();   //레이더 돔
        x.fillStyle='#2a3036';x.fillRect(-13,-24,26,10);
        if(fw){x.fillStyle='#0c0f12';x.beginPath();x.arc(0,-8,10,0,6.2832);x.fill();x.fillStyle='#000';for(var k=0;k<6;k++){var a=k/6*6.2832;x.beginPath();x.arc(Math.cos(a)*5.5,-8+Math.sin(a)*5.5,1.8,0,6.2832);x.fill();}}
        else{x.fillStyle='#0c0f12';x.fillRect(10,-22,46,7);x.fillStyle='#3a434c';x.fillRect(10,-20,46,1.5);x.fillRect(52,-24,6,11);}   //총열 다발
        x.fillStyle='rgba(255,60,40,.9)';x.fillRect(-3,-46,6,3);x.restore();}
    //갑판 미사일 상자 발사기 (뚜껑 열린 발사관 2x3)
    function boxArt(x,cx,cy,s){x.save();x.translate(cx,cy);x.scale(s,s);x.fillStyle='#22282e';x.fillRect(-26,-22,52,22);x.strokeStyle='#07090b';x.lineWidth=2;x.strokeRect(-26,-22,52,22);
        for(var i=0;i<3;i++)for(var j=0;j<2;j++){x.fillStyle='#08090b';x.beginPath();x.arc(-16+i*16,-15+j*9,4,0,6.2832);x.fill();x.fillStyle='rgba(255,140,60,.5)';x.beginPath();x.arc(-16+i*16,-15+j*9,1.6,0,6.2832);x.fill();}x.restore();}
    //스텔스 포탑(측면): 각진 포탑 + 긴 쌍열 포신
    function turretSide(x,cx,cy,dir){
        x.fillStyle='#14181c';x.fillRect(cx-34,cy-4,68,6);
        var g=x.createLinearGradient(0,cy-36,0,cy);g.addColorStop(0,'#5a646e');g.addColorStop(1,'#1e2429');x.fillStyle=g;
        x.beginPath();x.moveTo(cx-38,cy);x.lineTo(cx-30,cy-30);x.lineTo(cx+22*dir,cy-34);x.lineTo(cx+40*dir,cy-14);x.lineTo(cx+38,cy);x.closePath();x.fill();x.strokeStyle='#07090b';x.lineWidth=2;x.stroke();
        x.fillStyle='#0c0f12';x.fillRect(cx+(dir>0?36:-116),cy-25,80,6);x.fillRect(cx+(dir>0?36:-116),cy-15,80,6);x.fillStyle='#3a434c';x.fillRect(cx+(dir>0?110:-118),cy-27,8,10);x.fillRect(cx+(dir>0?110:-118),cy-17,8,10);   //쌍열 포신 + 포구 제퇴기
        x.fillStyle='rgba(255,60,40,.85)';x.fillRect(cx-22,cy-24,5,3);   //표적 센서
    }
    //거칠고 투박한 표면: 전체를 조금 밝게(누런 회색) + 덧댄 장갑판 + 용접 이음 + 녹·때 흘러내린 자국 + 긁힘·얼룩 알갱이 + 리벳 줄
    var SAILTX=null;function sailTex(){if(SAILTX!==null)return SAILTX;try{var cv=document.createElement('canvas');cv.width=cv.height=320;var x=cv.getContext('2d');x.fillStyle='rgb(128,128,128)';x.fillRect(0,0,320,320);rough(cv,57);rough(cv,91);var id=x.getImageData(0,0,320,320),dd=id.data;for(var i=0;i<dd.length;i+=4){var v=(dd[i]+dd[i+1]+dd[i+2])/3-128,rr=dd[i]-dd[i+2];if(v<0){dd[i]=rr>8?40:0;dd[i+1]=rr>8?18:0;dd[i+2]=0;dd[i+3]=Math.min(255,-v*4.2);}else{dd[i]=230;dd[i+1]=220;dd[i+2]=195;dd[i+3]=Math.min(255,v*3.2);}}x.putImageData(id,0,0);SAILTX=Context.createPattern(cv,'repeat');   /*회색과의 차이만 남김 -> 어두운 면에도 판·리벳·녹·긁힘이 보임*/}catch(err){SAILTX=false;}return SAILTX;}   //관제탑 질감 무늬 (회색 바탕 = overlay 에서 원래 색 유지)
    function rough(cnv,seed){var x=cnv.getContext('2d'),W0=cnv.width,H0=cnv.height,sd=seed||11,i;function r(){sd=(sd*16807)%2147483647;return sd/2147483647;}
        x.save();x.globalCompositeOperation='source-atop';
        x.fillStyle='rgba(150,142,120,.08)';x.fillRect(0,0,W0,H0);x.fillStyle='rgba(10,12,14,.12)';x.fillRect(0,0,W0,H0);
        for(i=0;i<W0*H0/9000;i++){var pw=20+r()*90,ph=14+r()*60,px=r()*W0,py=r()*H0,dk=r()<.5;x.fillStyle=dk?'rgba(20,18,14,.18)':'rgba(190,180,150,.12)';x.fillRect(px,py,pw,ph);x.strokeStyle='rgba(0,0,0,.35)';x.lineWidth=1.2;x.strokeRect(px,py,pw,ph);
            if(r()<.6){x.fillStyle='rgba(210,200,170,.35)';for(var k=0;k<pw;k+=9){x.fillRect(px+k+2,py+2,1.6,1.6);x.fillRect(px+k+2,py+ph-3.6,1.6,1.6);}}}   //덧댄 판 + 리벳
        for(i=0;i<W0*H0/5000;i++){var sx=r()*W0,sy=r()*H0,sl=20+r()*90,g=x.createLinearGradient(0,sy,0,sy+sl),rust=r()<.55;g.addColorStop(0,rust?'rgba(120,70,30,.32)':'rgba(10,10,8,.3)');g.addColorStop(1,'rgba(0,0,0,0)');x.fillStyle=g;x.fillRect(sx,sy,2+r()*5,sl);}   //녹·때 흘러내림
        x.strokeStyle='rgba(30,26,20,.45)';x.lineWidth=2;for(i=0;i<W0*H0/14000;i++){var wx=r()*W0,wy=r()*H0,wl=30+r()*140,hz=r()<.5;x.beginPath();x.moveTo(wx,wy);for(var q=0;q<wl;q+=6)hz?x.lineTo(wx+q,wy+(r()-.5)*2):x.lineTo(wx+(r()-.5)*2,wy+q);x.stroke();}   //울퉁불퉁한 용접선
        for(i=0;i<W0*H0/40;i++){var dx=r()*W0,dy2=r()*H0,v=r();x.fillStyle=v<.5?'rgba(0,0,0,'+(.1+v*.25).toFixed(2)+')':'rgba(220,210,180,'+((v-.5)*.3).toFixed(2)+')';x.fillRect(dx,dy2,1+r()*2.2,1+r()*2.2);}   //거친 알갱이
        x.strokeStyle='rgba(225,215,190,.25)';x.lineWidth=1;for(i=0;i<W0*H0/9000;i++){var cx0=r()*W0,cy0=r()*H0,a=r()*6.28,cl=8+r()*30;x.beginPath();x.moveTo(cx0,cy0);x.lineTo(cx0+Math.cos(a)*cl,cy0+Math.sin(a)*cl);x.stroke();}   //긁힘
        x.restore();}
    function buildMid(){
        MS={};
        //---- 측면 (뱃머리 = 오른쪽)
        var c=cv(SIDE.w,SIDE.h),x=c.getContext('2d'),k;
        //X자 꼬리날개 (먼 쪽 두 장은 어둡게)
        x.fillStyle='#0d1013';x.beginPath();x.moveTo(250,200);x.lineTo(150,96);x.lineTo(196,92);x.lineTo(300,190);x.closePath();x.fill();x.beginPath();x.moveTo(250,290);x.lineTo(150,394);x.lineTo(196,398);x.lineTo(300,300);x.closePath();x.fill();
        //선체
        x.save();x.beginPath();x.moveTo(1188,246);x.bezierCurveTo(1170,176,1080,150,960,148);x.lineTo(880,148);x.lineTo(860,126);x.lineTo(470,124);x.lineTo(450,148);x.lineTo(330,150);x.bezierCurveTo(230,156,150,196,96,232);x.lineTo(96,258);x.bezierCurveTo(150,296,230,330,330,336);x.lineTo(960,338);x.bezierCurveTo(1080,336,1170,312,1188,246);x.closePath();
        x.fillStyle=hullGrad(x,124,338);x.fill();x.clip();tiles(x,90,120,1190,340,22);
        x.fillStyle='rgba(0,0,0,.35)';x.fillRect(90,300,1100,40);   //배 아래 그늘
        x.strokeStyle='rgba(0,0,0,.6)';x.lineWidth=2;for(k=0;k<9;k++){var px=360+k*90;x.beginPath();x.moveTo(px,124);x.lineTo(px,338);x.stroke();}   //선체 블록 이음
        x.strokeStyle='rgba(150,165,180,.22)';x.lineWidth=2;x.beginPath();x.moveTo(470,126);x.lineTo(860,128);x.stroke();
        x.fillStyle='#08090b';for(k=0;k<28;k++)x.fillRect(340+k*22,312,10,5);   //배수구(림버 홀)
        x.restore();
        x.strokeStyle='#050607';x.lineWidth=3;x.stroke();
        //미사일 갑판 수직 발사관 해치
        for(k=0;k<12;k++){var hx=486+k*31;x.fillStyle='#262c32';x.fillRect(hx,116,24,9);x.strokeStyle='#0a0c0e';x.lineWidth=1.5;x.strokeRect(hx,116,24,9);x.fillStyle='rgba(255,70,50,.7)';x.fillRect(hx+10,119,4,2);}
        //조종탑(세일): 각진 스텔스형
        var g=x.createLinearGradient(0,30,0,126);g.addColorStop(0,'#525c66');g.addColorStop(.4,'#2a3137');g.addColorStop(1,'#14181c');x.fillStyle=g;
        x.beginPath();x.moveTo(600,124);x.lineTo(628,58);x.lineTo(650,40);x.lineTo(760,38);x.lineTo(800,70);x.lineTo(830,124);x.closePath();x.fill();x.strokeStyle='#050607';x.lineWidth=3;x.stroke();
        x.strokeStyle='rgba(160,175,190,.35)';x.lineWidth=2;x.beginPath();x.moveTo(650,40);x.lineTo(760,38);x.stroke();
        x.fillStyle='#14181c';x.beginPath();x.moveTo(700,82);x.lineTo(860,76);x.lineTo(868,86);x.lineTo(700,92);x.closePath();x.fill();   //세일 잠항타
        x.fillStyle='#0a0c0e';x.fillRect(680,6,6,34);x.fillRect(700,0,4,40);x.fillRect(722,14,10,26);x.fillRect(745,20,4,20);   //잠망경·마스트
        x.fillStyle='#050607';x.beginPath();x.moveTo(660,56);x.lineTo(770,54);x.lineTo(776,62);x.lineTo(656,64);x.closePath();x.fill();
        x.fillStyle='rgba(120,220,255,.55)';for(var wv=0;wv<6;wv++)x.fillRect(668+wv*17,57,10,4);   //함교 관측창(가는 띠)
        turretSide(x,390,150,1);turretSide(x,480,124,1);turretSide(x,880,124,1);turretSide(x,960,150,1);
        ciwsArt(x,560,124,1);ciwsArt(x,1030,152,1);ciwsArt(x,300,152,.9);ciwsArt(x,715,40,.8);ciwsArt(x,1110,172,.8);boxArt(x,1170,198,.7);   //연발 기관포·미사일 상자
        //어뢰관 문 (선체에 맞춰 닫힌 패널)
        for(var tb=0;tb<6;tb++){var tx=420+tb*78;x.fillStyle='#0b0d10';x.beginPath();x.ellipse(tx,244,20,11,0,0,6.2832);x.fill();x.strokeStyle='#3e474f';x.lineWidth=2;x.stroke();x.fillStyle='rgba(255,60,40,.6)';x.fillRect(tx-2,229,4,3);}
        //뱃머리 소나 어레이 + 빔 발사구
        x.save();x.beginPath();x.moveTo(1188,246);x.bezierCurveTo(1170,176,1100,158,1050,156);x.lineTo(1050,334);x.bezierCurveTo(1100,330,1170,312,1188,246);x.clip();
        x.strokeStyle='rgba(0,0,0,.4)';x.lineWidth=1;for(k=0;k<16;k++){x.beginPath();x.moveTo(1050+k*9,150);x.lineTo(1050+k*9,340);x.stroke();}x.restore();
        x.fillStyle='#050607';x.beginPath();x.ellipse(1160,246,22,15,0,0,6.2832);x.fill();
        var bg=x.createRadialGradient(1162,246,0,1162,246,18);bg.addColorStop(0,'rgba(200,240,255,.9)');bg.addColorStop(.5,'rgba(60,160,255,.5)');bg.addColorStop(1,'rgba(0,60,120,0)');x.fillStyle=bg;x.beginPath();x.arc(1162,246,18,0,6.2832);x.fill();
        //펌프젯 덮개 + 수평 안정판
        var pg=x.createLinearGradient(0,196,0,294);pg.addColorStop(0,'#3e464e');pg.addColorStop(1,'#0c0f12');x.fillStyle=pg;x.beginPath();x.moveTo(110,206);x.lineTo(40,198);x.lineTo(40,292);x.lineTo(110,284);x.closePath();x.fill();x.strokeStyle='#050607';x.lineWidth=2;x.stroke();
        x.fillStyle='#0a0c0e';for(var sr=0;sr<6;sr++)x.fillRect(48,206+sr*14,52,5);
        x.fillStyle='#22282e';x.beginPath();x.moveTo(250,200);x.lineTo(130,86);x.lineTo(180,82);x.lineTo(300,190);x.closePath();x.fill();x.beginPath();x.moveTo(250,290);x.lineTo(130,404);x.lineTo(180,408);x.lineTo(300,300);x.closePath();x.fill();
        x.strokeStyle='rgba(150,165,180,.3)';x.lineWidth=2;x.beginPath();x.moveTo(130,86);x.lineTo(180,82);x.moveTo(130,404);x.lineTo(180,408);x.stroke();
        x.fillStyle='rgba(150,160,170,.25)';x.font='bold 26px Arial';x.fillText('SSX-07',1000,216);   //흐릿한 선체 번호
        x.fillStyle='rgba(255,50,40,.85)';x.fillRect(330,180,6,4);x.fillRect(1020,182,6,4);   //항해등
        MS.side=c;
        //---- 정면
        c=cv(FRONT.w,FRONT.h);x=c.getContext('2d');
        x.fillStyle='#14181c';x.beginPath();x.moveTo(350,336);x.lineTo(10,326);x.lineTo(22,306);x.lineTo(350,306);x.closePath();x.fill();x.beginPath();x.moveTo(350,336);x.lineTo(690,326);x.lineTo(678,306);x.lineTo(350,306);x.closePath();x.fill();   //잠항타
        x.strokeStyle='rgba(150,165,180,.3)';x.lineWidth=2;x.beginPath();x.moveTo(22,306);x.lineTo(350,306);x.lineTo(678,306);x.stroke();
        x.fillStyle='#0a0c0e';x.beginPath();x.moveTo(330,430);x.lineTo(350,530);x.lineTo(370,430);x.closePath();x.fill();
        x.save();x.beginPath();x.moveTo(110,300);x.bezierCurveTo(110,214,220,186,350,184);x.bezierCurveTo(480,186,590,214,590,300);x.bezierCurveTo(590,400,480,444,350,446);x.bezierCurveTo(220,444,110,400,110,300);x.closePath();
        var rg=x.createRadialGradient(300,250,20,350,320,290);rg.addColorStop(0,'#59636d');rg.addColorStop(.45,'#262c32');rg.addColorStop(1,'#08090b');x.fillStyle=rg;x.fill();x.clip();tiles(x,100,180,600,450,20);
        x.strokeStyle='rgba(0,0,0,.4)';x.lineWidth=1;for(k=0;k<14;k++){x.beginPath();x.arc(350,328,90+k*14,0,6.2832);x.stroke();}x.restore();
        x.strokeStyle='#050607';x.lineWidth=4;x.stroke();
        g=x.createLinearGradient(0,40,0,190);g.addColorStop(0,'#525c66');g.addColorStop(1,'#14181c');x.fillStyle=g;x.beginPath();x.moveTo(296,188);x.lineTo(312,74);x.lineTo(330,52);x.lineTo(370,52);x.lineTo(388,74);x.lineTo(404,188);x.closePath();x.fill();x.stroke();
        x.fillStyle='#14181c';x.fillRect(196,110,308,10);x.fillStyle='#0a0c0e';x.fillRect(340,10,5,44);x.fillRect(356,20,4,34);
        x.fillStyle='#050607';x.fillRect(318,74,64,10);x.fillStyle='rgba(120,220,255,.55)';x.fillRect(322,77,56,4);
        [[240,212],[460,212]].forEach(function(q){var tg=x.createLinearGradient(0,q[1]-36,0,q[1]);tg.addColorStop(0,'#5a646e');tg.addColorStop(1,'#1e2429');x.fillStyle=tg;x.beginPath();x.moveTo(q[0]-44,q[1]);x.lineTo(q[0]-34,q[1]-34);x.lineTo(q[0]+34,q[1]-34);x.lineTo(q[0]+44,q[1]);x.closePath();x.fill();x.strokeStyle='#07090b';x.lineWidth=2;x.stroke();
            x.fillStyle='#3a434c';x.beginPath();x.arc(q[0]-13,q[1]-20,9,0,6.2832);x.arc(q[0]+13,q[1]-20,9,0,6.2832);x.fill();x.fillStyle='#020304';x.beginPath();x.arc(q[0]-13,q[1]-20,5,0,6.2832);x.arc(q[0]+13,q[1]-20,5,0,6.2832);x.fill();});   //함포 (정면 포구)
        ciwsArt(x,165,258,.9,true);ciwsArt(x,535,258,.9,true);ciwsArt(x,350,54,.8,true);ciwsArt(x,200,112,.7,true);ciwsArt(x,500,112,.7,true);boxArt(x,262,206,.8);boxArt(x,438,206,.8);   //갑판 연발포·미사일 상자
        [[218,282],[482,282],[218,372],[482,372]].forEach(function(q){x.fillStyle='#08090b';x.beginPath();x.arc(q[0],q[1],20,0,6.2832);x.fill();x.strokeStyle='#3e474f';x.lineWidth=3;x.stroke();x.fillStyle='rgba(255,60,40,.6)';x.fillRect(q[0]-2,q[1]-28,4,3);});   //어뢰관
        x.fillStyle='#1c2126';x.beginPath();x.arc(350,328,76,0,6.2832);x.fill();x.strokeStyle='#4a535c';x.lineWidth=3;x.stroke();
        for(k=0;k<8;k++){var aa=k/8*6.2832;x.fillStyle='#0a0c0e';x.save();x.translate(350+Math.cos(aa)*66,328+Math.sin(aa)*66);x.rotate(aa);x.fillRect(-6,-3,12,6);x.restore();}   //빔 발사구 고정 클램프
        x.fillStyle='#030405';x.beginPath();x.arc(350,328,54,0,6.2832);x.fill();
        var cg=x.createRadialGradient(350,328,0,350,328,50);cg.addColorStop(0,'rgba(210,245,255,.9)');cg.addColorStop(.3,'rgba(70,170,255,.6)');cg.addColorStop(1,'rgba(0,40,90,0)');x.fillStyle=cg;x.beginPath();x.arc(350,328,50,0,6.2832);x.fill();
        MS.front=c;
        //---- 후면
        c=cv(BACK.w,BACK.h);x=c.getContext('2d');
        x.fillStyle='#14181c';[[-1,-1],[1,-1],[-1,1],[1,1]].forEach(function(q){x.beginPath();x.moveTo(350+q[0]*60,320+q[1]*50);x.lineTo(350+q[0]*240,320+q[1]*200);x.lineTo(350+q[0]*205,320+q[1]*222);x.lineTo(350+q[0]*40,320+q[1]*70);x.closePath();x.fill();x.strokeStyle='rgba(150,165,180,.3)';x.lineWidth=2;x.beginPath();x.moveTo(350+q[0]*240,320+q[1]*200);x.lineTo(350+q[0]*205,320+q[1]*222);x.stroke();});   //X자 꼬리날개
        x.save();x.beginPath();x.moveTo(130,300);x.bezierCurveTo(130,226,230,200,350,198);x.bezierCurveTo(470,200,570,226,570,300);x.bezierCurveTo(570,392,470,430,350,432);x.bezierCurveTo(230,430,130,392,130,300);x.closePath();
        rg=x.createRadialGradient(300,250,20,350,320,280);rg.addColorStop(0,'#6a747e');rg.addColorStop(.5,'#2e353c');rg.addColorStop(1,'#101316');x.fillStyle=rg;x.fill();x.clip();x.strokeStyle='rgba(0,0,0,.35)';x.lineWidth=2;for(var rr=0;rr<9;rr++){x.beginPath();x.arc(350,320,125+rr*13,0,6.2832);x.stroke();}x.restore();x.strokeStyle='#050607';x.lineWidth=4;x.stroke();
        g=x.createLinearGradient(0,60,0,206);g.addColorStop(0,'#4a535c');g.addColorStop(1,'#14181c');x.fillStyle=g;x.beginPath();x.moveTo(305,206);x.lineTo(320,82);x.lineTo(334,64);x.lineTo(366,64);x.lineTo(380,82);x.lineTo(395,206);x.closePath();x.fill();x.stroke();
        x.fillStyle='#2a3036';x.beginPath();x.arc(350,320,108,0,6.2832);x.fill();x.strokeStyle='#4a535c';x.lineWidth=4;x.stroke();   //펌프젯 덮개
        x.fillStyle='#050607';x.beginPath();x.arc(350,320,88,0,6.2832);x.fill();
        for(k=0;k<9;k++){var ba=k/9*6.2832;x.strokeStyle='#22282e';x.lineWidth=7;x.beginPath();x.moveTo(350+Math.cos(ba)*24,320+Math.sin(ba)*24);x.lineTo(350+Math.cos(ba+.35)*84,320+Math.sin(ba+.35)*84);x.stroke();}   //추진 날개
        var jg=x.createRadialGradient(350,320,0,350,320,80);jg.addColorStop(0,'rgba(120,210,255,.55)');jg.addColorStop(1,'rgba(20,80,140,0)');x.fillStyle=jg;x.beginPath();x.arc(350,320,80,0,6.2832);x.fill();
        x.fillStyle='#2a3036';x.beginPath();x.arc(350,320,20,0,6.2832);x.fill();
        [[250,410],[450,410]].forEach(function(q){x.fillStyle='#08090b';x.beginPath();x.arc(q[0],q[1],16,0,6.2832);x.fill();x.strokeStyle='#3e474f';x.lineWidth=3;x.stroke();});   //후방 어뢰관
        x.fillStyle='#2a3137';x.beginPath();x.moveTo(310,214);x.lineTo(320,190);x.lineTo(380,190);x.lineTo(390,214);x.closePath();x.fill();x.fillStyle='#0c0f12';x.fillRect(338,176,8,18);x.fillRect(354,176,8,18);
        x.fillStyle='rgba(255,50,40,.85)';x.fillRect(196,300,6,4);x.fillRect(498,300,6,4);
        ciwsArt(x,215,246,.9,true);ciwsArt(x,485,246,.9,true);ciwsArt(x,350,66,.8,true);ciwsArt(x,150,300,.7,true);ciwsArt(x,550,300,.7,true);
        MS.back=c;bioMid();rough(MS.side,7);rough(MS.front,13);rough(MS.back,29);
    }
    //---- 생체 기계 표면: 장갑 사이로 살 조직·뼈 돌기·아가미·핏줄이 섞여 있음 (빛나는 핏줄은 따로 그려 맥박처럼 깜빡임)
    var bseed=7;function br(){bseed=(bseed*16807)%2147483647;return bseed/2147483647;}
    function vein(x,g,x0,y0,a,len,wd,dep){var px=x0,py=y0,st=Math.max(3,len/14|0);x.lineCap=g.lineCap='round';
        for(var i=0;i<st;i++){a+=(br()-.5)*.7;var nx=px+Math.cos(a)*14,ny=py+Math.sin(a)*14,ww=wd*(1-i/st*.6);
            x.strokeStyle='rgba(40,8,14,.9)';x.lineWidth=ww+2;x.beginPath();x.moveTo(px,py);x.lineTo(nx,ny);x.stroke();x.strokeStyle='#6a1e2a';x.lineWidth=ww;x.stroke();
            g.strokeStyle='rgba(90,255,220,.9)';g.lineWidth=Math.max(1,ww*.45);g.beginPath();g.moveTo(px,py);g.lineTo(nx,ny);g.stroke();
            if(dep>0&&br()<.18)vein(x,g,nx,ny,a+(br()<.5?-1:1)*(.6+br()*.5),len*.5,ww*.6,dep-1);px=nx;py=ny;}}
    function flesh(x,x0,y0,wd,hh){var fg=x.createLinearGradient(x0-wd/2,0,x0+wd/2,0);fg.addColorStop(0,'#1a0a0e');fg.addColorStop(.5,'#5a2430');fg.addColorStop(1,'#1a0a0e');x.fillStyle=fg;x.fillRect(x0-wd/2,y0,wd,hh);
        x.fillStyle='rgba(150,70,80,.35)';for(var y=y0+4;y<y0+hh;y+=9){x.beginPath();x.ellipse(x0,y,wd*.42,2.2,0,0,6.2832);x.fill();}}   //근육 결
    function gill(x,cx,cy,hh){x.fillStyle='#14060a';x.beginPath();x.ellipse(cx,cy,5,hh/2,0,0,6.2832);x.fill();x.fillStyle='#7a2232';x.beginPath();x.ellipse(cx+1,cy,2.5,hh/2-4,0,0,6.2832);x.fill();x.strokeStyle='rgba(170,110,110,.5)';x.lineWidth=2;x.beginPath();x.ellipse(cx-3,cy,4,hh/2,0,1.8,4.5);x.stroke();}
    function spine(x,x0,y0,n,dx,hh){for(var i=0;i<n;i++){var sx=x0+i*dx,sh=hh*(.6+.4*Math.sin(i/(n-1)*3.1416)),sg=x.createLinearGradient(0,y0-sh,0,y0);sg.addColorStop(0,'#9a8a72');sg.addColorStop(1,'#3a3028');x.fillStyle=sg;x.beginPath();x.moveTo(sx-dx*.35,y0);x.quadraticCurveTo(sx-dx*.1,y0-sh*.6,sx+dx*.25,y0-sh);x.quadraticCurveTo(sx+dx*.1,y0-sh*.4,sx+dx*.35,y0);x.closePath();x.fill();x.strokeStyle='rgba(20,14,10,.8)';x.lineWidth=1.5;x.stroke();}}   //뼈 돌기
    function nodule(x,cx,cy,r){var ng=x.createRadialGradient(cx-r*.3,cy-r*.3,0,cx,cy,r);ng.addColorStop(0,'#8a5a5a');ng.addColorStop(.6,'#4a2228');ng.addColorStop(1,'#1a080c');x.fillStyle=ng;x.beginPath();x.arc(cx,cy,r,0,6.2832);x.fill();}
    function mkMip(vw){[['_h',2],['_q',4]].forEach(function(m){[vw,vw+'G'].forEach(function(k){var src=MS[k];if(!src||MS[k+m[0]])return;var d=cv(Math.ceil(src.width/m[1]),Math.ceil(src.height/m[1])),x=d.getContext('2d');x.imageSmoothingQuality='high';x.drawImage(src,0,0,d.width,d.height);MS[k+m[0]]=d;});});}   //(최적화) 멀리서 작게 보일 때 쓸 1/2·1/4 크기 그림
    //(최적화) 잠수함 그림을 미리 전부 준비: 정면·측면·후면의 1/2·1/4 크기 그림까지 만들고, 한 번씩 그려 그래픽 메모리에 올려 둠
    // -> 잠수함이 처음 나타날 때·옆으로 돌 때 그림을 새로 만드느라 화면이 멈칫하던 문제
    function warmMid(){try{if(!MS)buildMid();if(!MS.top)buildTop();['front','side','back'].forEach(function(v){mkMip(v);});var wc=cv(8,8),wx=wc.getContext('2d');for(var k in MS){var im=MS[k];if(im&&im.width)wx.drawImage(im,0,0,8,8);}wx.getImageData(0,0,1,1);}catch(err){}}
    function bioMask(cnv,G){var gx=G.getContext('2d');gx.globalCompositeOperation='destination-in';gx.drawImage(cnv,0,0);return G;}
    function bioMid(){
        bseed=7;
        //측면
        var c=MS.side,x=c.getContext('2d'),G=cv(SIDE.w,SIDE.h),g=G.getContext('2d'),k;x.save();x.globalCompositeOperation='source-atop';
        [360,540,720,900].forEach(function(px){flesh(x,px,150,14,186);});   //장갑 사이 살 조직
        for(k=0;k<9;k++)vein(x,g,320+k*95+br()*30,200+br()*90,(br()-.5)*2+(br()<.5?0:3.14),90+br()*90,5,2);
        for(k=0;k<14;k++)nodule(x,200+br()*900,290+br()*36,4+br()*7);   //배 쪽 따개비 같은 혹
        for(k=0;k<5;k++)gill(x,985+k*16,246,70-k*8);   //뱃머리 아가미
        x.restore();
        spine(x,300,150,6,26,30);spine(x,880,148,6,26,26);   //등뼈 돌기
        MS.sideG=bioMask(c,G);
        //정면
        c=MS.front;x=c.getContext('2d');G=cv(FRONT.w,FRONT.h);g=G.getContext('2d');x.save();x.globalCompositeOperation='source-atop';
        x.strokeStyle='#4a1a24';x.lineWidth=14;x.beginPath();x.arc(350,328,96,0,6.2832);x.stroke();x.strokeStyle='rgba(150,70,80,.4)';x.lineWidth=2;for(k=0;k<36;k++){var a=k/36*6.2832;x.beginPath();x.moveTo(350+Math.cos(a)*90,328+Math.sin(a)*90);x.lineTo(350+Math.cos(a)*102,328+Math.sin(a)*102);x.stroke();}   //빔 발사구를 둘러싼 근육 고리
        for(k=0;k<10;k++){var va=k/10*6.2832+br()*.3;vein(x,g,350+Math.cos(va)*104,328+Math.sin(va)*104,va,80+br()*60,5,2);}
        for(k=0;k<3;k++){gill(x,160+k*14,330,60-k*10);gill(x,540-k*14,330,60-k*10);}
        for(k=0;k<8;k++)nodule(x,160+br()*380,400+br()*30,4+br()*5);
        x.restore();spine(x,322,190,3,26,16);
        MS.frontG=bioMask(c,G);
        //후면
        c=MS.back;x=c.getContext('2d');G=cv(BACK.w,BACK.h);g=G.getContext('2d');x.save();x.globalCompositeOperation='source-atop';
        x.strokeStyle='#4a1a24';x.lineWidth=12;x.beginPath();x.arc(350,320,118,0,6.2832);x.stroke();
        for(k=0;k<10;k++){var vb=k/10*6.2832+br()*.3;vein(x,g,350+Math.cos(vb)*122,320+Math.sin(vb)*122,vb,70+br()*50,5,2);}
        for(k=0;k<8;k++)nodule(x,150+br()*400,240+br()*170,4+br()*5);
        x.restore();
        MS.backG=bioMask(c,G);
    }
    //꼬리 쪽에 늘어진 촉수 (화면 좌표 그대로 그림, 그림 좌표계 안에서 호출)
    function tendrils(c,ox,oy,n,len,dir,t){c.lineCap='round';for(var i=0;i<n;i++){var y0=oy+(i-(n-1)/2)*26,ph=t*.06+i*1.3;c.strokeStyle='#2a0e14';c.lineWidth=12-i%2*3;c.beginPath();c.moveTo(ox,y0);
        c.bezierCurveTo(ox+dir*len*.35,y0+Math.sin(ph)*30,ox+dir*len*.7,y0+Math.sin(ph+1.2)*45,ox+dir*len,y0+Math.sin(ph+2.2)*55);c.stroke();c.strokeStyle='rgba(120,50,60,.6)';c.lineWidth=3;c.stroke();}}
    function vInfo(view){return view==='side'?SIDE:view==='back'?BACK:FRONT;}
    //보스 그림 좌표(px,py: 그림 안 위치) -> 화면 위치
    function midScr(b,view,px,py){var I=vInfo(view),p=at(b.z,b.x,b.y),sc=p.s*I.L/I.w,fl=(view==='side'&&b.dir<0)?-1:1,sx=b.sx==null?1:b.sx;return{x:p.x+(px-I.w/2)*sc*fl*sx,y:p.y+(py-I.h/2)*sc,sc:sc};}
    function midView(b){if(b._tv)return b._tv;if(b.turn){return b.turn.k<.5?b.turn.from:b.turn.to;}return b.view;}
    //(회전 연출) 돌아설 때 그림을 납작하게 접었다 펴는 대신, 보이는 길이를 천천히 늘이거나 줄이며 앞 모습 -> 옆 모습으로 서서히 겹쳐 바뀜
    function turnInfo(b){var T=b.turn,k=T.k,ke=k*k*(3-2*k),Lf=vInfo(T.from).L,Lt=vInfo(T.to).L,Lm=Lf+(Lt-Lf)*ke;return{ke:ke,Lm:Lm,sf:Lm/Lf,st:Lm/Lt};}
    function midStart(){
        var e=foeMakeEnemy(34);if(!e)return;K.clearMinions(e);eBullets=[];eLasers=[];gdFinalStage=true;
        mid={e:e,t:0,life:12000,maxLife:12000,z:32,x:0,y:.55,view:'front',dir:1,ph:'enter',pt:0,turn:null,hit:0,dying:0,rage:false,beam:null,bn:0,fn:0};
        e.enemyx=0;e.enemyy=0;e.enemyw=10;e.enemyh=10;e.enemy_life=mid.life;
        popText.push({x:W()/2,y:H()*.2,text:'WARNING!!!  LEVIATHAN',t:0,col:'#7ad8ff'});
        gdCaption(FEM?'엄청 큰 잠수함이 와…! 정면 빔이랑 옆구리 어뢰를 조심해!':'거대 잠수함 접근. 함수 빔과 측면 어뢰 일제 사격에 주의해라.');
        snd(window.alam_sound);setTimeout(function(){try{alam_sound.pause();}catch(err){}},2000);sonar(.14);setTimeout(function(){sonar(.1);},2600);
    }
    function midTurn(b,to){b.turn={from:b.view,to:to,k:0};}
    function sayWeak(b){   //관제 안내 음성: 관제탑이 약점 - 집중 공격 (다른 대사를 끊고 바로, 같은 말은 20초 안에 반복 안 함)
        popText.push({x:W()/2,y:H()*.36,text:'WEAK POINT: EMBLEM!',t:0,col:'#ffd04a'});
        try{if(Date.now()-(gdSayLast['s6weak']||0)<20000)return;gdCap.until=0;gdSayAny=0;window.__voiceBusyUntil=0;gdCap.text='';gdSay('s6weak','관제탑의 새 마크가 약점입니다! 마크를 집중 공격하세요!','관제탑의 새 마크가 약점이야! 마크를 집중 공격해!',20000);}catch(err){}}
    function midUpdate(e){
        var b=mid;if(!b||b.e!==e){e.enemyy=null;e.gdRect=null;return;}
        if(!MS||!MS.front_q)warmMid();
        var c=Context,w=W(),h=H(),pc=playerCenter();b.t++;gdEnsureListed(e,false);
        humSet(b.dying||b.ph==='gap'?0:Math.min(1,(b.ph==='charge'||b.ph==='riseA'?4.5:3)/Math.max(1.5,b.z)));   //엔진 소리 (가까울수록 크게)
        if(b.dying){midDeath(b,e,c,w,h);return;}
        if(b.hit>0)b.hit--;
        if(!b.rage&&b.life<b.maxLife*.5){b.rage=true;popText.push({x:w/2,y:h*.3,text:'BERSERK',t:0,col:'#ff4a3a'});gdCaption(FEM?'화났어! 어뢰가 더 많아졌어!':'놈이 격앙했다. 사격이 더 거세진다!');camKick=Math.max(camKick||0,.8);}
        var R=b.rage?1.25:1;b.pt++;
        var pu=Math.max(-.85,Math.min(.85,(pc.x/w-.5)*2.2));   //플레이어 쪽 가로 위치
        if(b.turn){b.turn.k+=1/(b.turn.sp||120);if(b.turn.k>=1){b.view=b.turn.to;b.turn=null;b.pt=0;}}   //천천히 돌아섬 (약 2초) - 도는 동안에도 계속 움직임
        if(b.ph==='side'&&b.turn){}
        else if(b.ph==='enter'){var k=Math.min(1,b.t/260);b.z=lerp(36,7.5,ease(k));b.y=.06;if(b.t%60===0){shakeUntil=Math.max(shakeUntil||0,gameTime+8);}if(k>=1){b.ph='front';b.pt=0;sayWeak(b);}}
        //정면: 거리를 두고 버티며 함포·뱃머리 빔·정면 어뢰
        else if(b.ph==='front'){b.z+=(7.5-b.z)*.012;b.x+=(pu*.45-b.x)*.005;b.y+=(.06-b.y)*.015;
            if(b.pt===70&&!b.beam){b.bn++;b.beam={n:b.bn,t:0,ch:54,dur:b.rage?96:80,a:0};popText.push({x:w/2,y:h*.32,text:'BOW BEAM!',t:0,col:'#7ae8ff'});}
            if(b.pt%(b.rage?50:70)===40&&!b.beam){var nf=0;[[218,282],[482,282],[218,372],[482,372]].forEach(function(q,i){if(tubeDead(b,'f'+i))return;nf++;var m=midScr(b,'front',q[0],q[1]);eShoot(e,m.x,m.y,angTo(m.x,m.y,pc.x,pc.y)+(i-1.5)*.3,2.6,'homing');bub(m.x,m.y,3,12);});if(nf){gdEnemySfx('homing');torpLaunch();}}
            if(b.pt>(b.rage?280:330)&&!b.beam){b.ph='charge';b.pt=0;}}
        //측면: 옆으로 돌아 미끄러지며 어뢰관 일제 사격 -> 다시 정면으로 돌아 돌진 준비
        else if(b.ph==='side'){b.z+=(8-b.z)*.02;b.y+=(.45-b.y)*.02;b.x+=b.dir*.0055*R;
            if(b.pt%(b.rage?70:92)===20){b.salvo={t:0,n:b.rage?2:1};popText.push({x:w/2,y:h*.3,text:'TORPEDO SALVO!',t:0,col:'#ffb04a'});gdEnemySfx('lcharge');}
            if(Math.abs(b.x)>1.1||b.pt>300){midTurn(b,'front');b.ph='charge';}}
        //돌진: 앞으로 쭉 다가오다 플레이어 밑으로 잠항해 지나가며 화면 아래로 사라짐
        else if(b.ph==='charge'){if(b.pt===1){popText.push({x:w/2,y:h*.3,text:'DIVE CHARGE!',t:0,col:'#ff7a5a'});sonar(.14);}
            b.z=Math.max(5.5,b.z-.006);b.x+=(pu*.25-b.x)*.008;var dk=Math.min(1,b.pt/100);b.y+=((.06-.18*dk*dk*(3-2*dk))-b.y)*.08;   //(갑판 모습의 뱃머리 높이와 꼭 맞게)   /*아직 멀리 있을 때 먼저 낮게 내려앉음 -> 작게 보일 때 위에서 본 모습으로 천천히 바뀐 뒤 그대로 다가옴*/
            if(b.pt%40===0)camKick=Math.max(camKick||0,.25);
            var tfi=[2,3,0,1][b.fn%4];if(b.pt>16&&b.pt%Math.round(18/R)===0&&(b.fn++,!tubeDead(b,'f'+tfi))){var tq2=[[218,372],[482,372],[218,282],[482,282]][(b.fn-1)%4],tm=midScr(b,'front',tq2[0],tq2[1]);eShoot(e,tm.x,tm.y,angTo(tm.x,tm.y,pc.x,pc.y)+rnd(-.45,.45),2.6+Math.random()*.6,'homing');bub(tm.x,tm.y,4,12);gdEnemySfx('homing');torpLaunch();}   //내려가면서 어뢰관 사격
            if(b.pt>=105){b.ph='under';b.pt=0;b.beam=null;b.halt=null;b.salvo=null;b.zb=b.z;b.uy=0;}}   //충분히 가까워졌을 때(크기가 맞을 때) 위에서 본 두툼한 선체로 바뀜   //밑으로 지나가는 순간부터 위에서 본 선체
        else if(b.ph==='under'){}
        //뒤(화면 아래)에서 떠올라 앞으로 나아가며 어뢰를 마구 쏨
        else if(b.ph==='riseA'){b.z+=(4.4-b.z)*.012;b.y+=(.12-b.y)*.016;b.x+=(pu*.35-b.x)*.008;
            if(b.pt===10)popText.push({x:w/2,y:h*.5,text:'TORPEDO STORM!',t:0,col:'#ffb04a'});
            if(b.pt>10&&b.pt%(b.rage?12:16)===0&&(b.fn++,!tubeDead(b,(b.fn-1)%2?'b0':'b1'))){var q=(b.fn-1)%2?[250,410]:[450,410],m=midScr(b,'back',q[0],q[1]);eShoot(e,m.x,m.y,angTo(m.x,m.y,pc.x,pc.y)+rnd(-.5,.5),2.4+Math.random()*.8,b.fn%3?'rocket':'homing');bub(m.x,m.y,3,14);gdEnemySfx('homing');torpLaunch();}
            if(b.pt>300){b.ph='riseB';b.pt=90;}}
        //다시 밑으로 잠항해 사라짐
        else if(b.ph==='dive'){b.y-=.012+b.pt*.0008;b.z+=(2.6-b.z)*.02;if(b.y<-3.2){b.ph='riseB';b.pt=0;b.z=1.9;b.x=pu*.3;}}
        //다시 밑에서 올라와 공격하며 통로 끝(중앙 먼 곳)으로 멀어져 사라짐
        else if(b.ph==='riseB'){var kb=Math.min(1,(b.pt-90)/160);b.y+=(.45-b.y)*(.006+.014*Math.max(0,kb));b.z+=b.pt<90?(3.4-b.z)*.03:.035+.002*(b.pt-90);b.x+=(0-b.x)*.01;
            if(b.pt%40===20&&b.z<16){[[250,410],[450,410]].forEach(function(q,i){if(tubeDead(b,'b'+i))return;var m=midScr(b,midView(b),q[0],q[1]);eShoot(e,m.x,m.y,angTo(m.x,m.y,pc.x,pc.y)+rnd(-.3,.3),2.6,'homing');});gdEnemySfx('homing');torpLaunch();}
            if(b.pt%60===40&&b.z>4&&!guest()&&count(31)<8)mk(31,{kind:'mine',t:0,wz:TR()+b.z-.4,x:b.x+rnd(-.4,.4),y:rnd(.2,.6),life:2,ph:Math.random()*6});   //멀어지며 기뢰 투하
            if(b.z>26){b.ph='farTurn';b.pt=0;b.dir=Math.random()<.5?1:-1;midTurn(b,'side');}}
        //아주 멀리 가서 작아졌을 때만 천천히 돌아섬 (뒤 -> 옆 -> 정면), 옆일 때 어뢰 일제 사격
        else if(b.ph==='farTurn'){b.x+=b.dir*(b.turn?.0012:.0026);b.z+=(28-b.z)*.03;b.y+=(.32-b.y)*.01;   //아주 멀리서 천천히 옆으로 돌아 미끄러지며 어뢰 일제 사격 2번 -> 다시 천천히 정면으로
            if(b.view==='side'&&!b.turn&&(b.pt===16||b.pt===100)){b.salvo={t:0,n:b.rage?3:2};popText.push({x:w/2,y:h*.3,text:'TORPEDO SALVO!',t:0,col:'#ffb04a'});gdEnemySfx('lcharge');}
            if(b.view==='side'&&!b.turn&&b.pt>180){midTurn(b,'front');b.ph='return';sonar(.1);}}
        //정면을 보며 먼 곳에서 서서히 나타남 -> 다시 거리를 두고 공격
        else if(b.ph==='return'){if(b.turn){b.z+=(27.5-b.z)*.03;b.x+=(0-b.x)*.004;}else{b.z+=(7.5-b.z)*.007;b.y+=(.2-b.y)*.02;b.x+=(pu*.45-b.x)*.01;if(b.z<8.6){b.ph='front';b.pt=0;}}}
        //천천히 좌우·위아래로 흔들리며 떠 있음 (흔들림만큼만 더해 줌: 원래 움직임은 그대로)
        if(b.ph!=='enter'&&b.ph!=='under'&&b.ph!=='over'&&b.ph!=='gap'){var tt=b.t;b.x+=(Math.sin(tt*.011)-Math.sin((tt-1)*.011))*.14+(Math.sin(tt*.029+1)-Math.sin((tt-1)*.029+1))*.04;b.y+=(Math.sin(tt*.017)-Math.sin((tt-1)*.017))*.05+(Math.sin(tt*.043)-Math.sin((tt-1)*.043))*.015;}
        if(b.ph==='gap'){midGap(b,e,w,h);GQ=[b,'LEVIATHAN','#7a1a2a','#ff8a3a'];return;}
        if(b.ph==='under'||b.ph==='over'){midUnder(b,e,c,w,h,pc,R);GQ=[b,'LEVIATHAN','#7a1a2a','#ff8a3a'];return;}
        //함포: 갑판 포탑들이 번갈아 조준 사격
        var vw=midView(b);
        var onS=at(b.z,b.x,b.y).y<h*1.05;if(onS&&(!b.turn&&b.ph!=='enter'||b.t>140)){if(b.t%Math.round(64/R)===0&&b.z<14){var gp=vw==='side'?[[390,124],[480,124],[850,124],[940,124],[300,146],[1080,150]]:vw==='back'?[[350,200],[215,236],[485,236]]:[[240,190],[460,190],[150,248],[550,248]];var q=gp[b.fn++%gp.length],m=midScr(b,vw,q[0],q[1]),a=angTo(m.x,m.y,pc.x,pc.y);eShoot(e,m.x,m.y,a,4.2,'aim');if(b.rage){eShoot(e,m.x,m.y,a+.18,4,'aim');eShoot(e,m.x,m.y,a-.18,4,'aim');}gdEnemySfx('aim');}}
        //연발포: 흰 돔 기관포가 짧고 빠른 연발 사격 (예고 붉은 점멸 뒤 9발)
        if(onS&&b.z<14&&!b.turn&&b.ph!=='enter'){if(!b.ciws&&b.t%Math.round(80/R)===40){var cp=vw==='side'?[[560,104],[1030,132],[715,24],[1110,156],[300,134]]:vw==='back'?[[215,234],[485,234],[350,50],[150,288],[550,288]]:[[165,246],[535,246],[350,38],[200,98],[500,98]];b.ciws={t:0,p:cp[b.fn++%cp.length]};}
            if(b.ciws){var CW=b.ciws;CW.t++;var cm=midScr(b,vw,CW.p[0],CW.p[1]);if(CW.t>=16&&CW.t%3===0){eShoot(e,cm.x,cm.y,angTo(cm.x,cm.y,pc.x,pc.y)+rnd(-.07,.07),5.4,'aim');burst(cm.x,cm.y,'255,230,150',2);if(CW.t%6===0)gdEnemySfx('aim');}if(CW.t>16+27)b.ciws=null;}}else b.ciws=null;
        //정면 빔: 모았다가 뱃머리 발사구에서 굵은 빔 (조준 방향을 천천히 따라감)
        if(b.beam){var B=b.beam;B.t++;var o=midScr(b,'front',350,328),ta=angTo(o.x,o.y,pc.x,pc.y);if(B.t===1)B.a=ta;B.a+=wrapA(ta-B.a)*(B.t<B.ch?.08:.012*R);
            if(B.t>=1&&B.t<B.ch&&once(b,'bc'+B.n))beamSfx('charge',(B.ch-B.t)/60,TOUCH?.32:.26);if(B.t>=B.ch&&once(b,'bf'+B.n)){beamSfx('fire',(B.dur-(B.t-B.ch))/60+.2,TOUCH?.36:.3);camKick=Math.max(camKick||0,.6);}
            if(B.t>B.ch+B.dur||b.view!=='front'||b.turn)b.beam=null;}
        if(b.salvo){var S=b.salvo;S.t++;if(S.t%6===0&&S.t<=36){var ti=S.t/6-1,tq=midScr(b,'side',420+ti*78,244);if(!tubeDead(b,'s'+ti))for(var nn=0;nn<S.n;nn++){var aa=angTo(tq.x,tq.y,pc.x,pc.y)+rnd(-.35,.35);eShoot(e,tq.x,tq.y,aa,2.6+nn*.3,'homing');}bub(tq.x,tq.y,5,20);gdEnemySfx('homing');torpLaunch();}if(S.t>40||b.view!=='side')b.salvo=null;}
        drawMid(c,b);drawTubes(c,b);hullFx(c);
        if(b.ciws&&b.ciws.t<16){var cw2=midScr(b,midView(b),b.ciws.p[0],b.ciws.p[1]);c.save();c.globalCompositeOperation='lighter';c.fillStyle='rgba(255,60,40,'+(b.ciws.t%4<2?.9:.3)+')';c.beginPath();c.arc(cw2.x,cw2.y,4+b.ciws.t*.3,0,6.2832);c.fill();c.restore();}   //연발포 예고 점멸
        if(b.beam)drawMidBeam(c,b,e,pc,w,h);
        //맞는 곳
        var I=vInfo(vw),pp=at(b.z,b.x,b.y),sc=pp.s*I.L/I.w,sx=b.turn?(b.turn.k<.5?turnInfo(b).sf:turnInfo(b).st):1,bw=I.w*sc*sx*.86,bh=I.h*sc*.55;
        //맞는 곳은 관제탑(조종탑)만: 몸통은 너무 두꺼워 못 부수고, 관제탑을 부수면 퇴각 (자동 조준도 관제탑을 노림)
        var SB={front:[326,78,374,120],side:[688,74,736,118],back:[285,36,415,218]}[vw],sa=midScr(b,vw,SB[0],SB[1]),sb2=midScr(b,vw,SB[2],SB[3]),rx0=Math.min(sa.x,sb2.x),rx1=Math.max(sa.x,sb2.x),ry0=Math.min(sa.y,sb2.y),ry1=Math.max(sa.y,sb2.y),pad=Math.max(0,(44-(rx1-rx0))/2);rx0-=pad;rx1+=pad;if(ry1-ry0<34)ry0=ry1-34;b.zone='sail';b.hz={x:(rx0+rx1)/2,y:ry1,w:rx1-rx0,h:ry1-ry0};
        if((b.ph==='enter'&&b.t<200)||pp.y-bh/2>h||b.z>24)hideR(e);else{setR(e,rx0,ry0,rx1-rx0,ry1-ry0,b.life);
            var hx0=pp.x-bw/2,hy0=pp.y-bh*.62;window.gdShields=[{x:hx0,y:hy0,w:bw,h:bh*1.25,t:gameTime,hole:{x:rx0,y:ry0,w:rx1-rx0,h:ry1-ry0},fx:hullHit}];}   /*몸통 = 막는 장갑: 총알·빔이 표면에 부딪혀 불꽃 + 둔탁한 소리 (뒤로 빠져나가지 않음)*/
        GQ=[b,'LEVIATHAN','#7a1a2a','#ff8a3a'];   //체력 게이지는 맨 위에(다른 그림에 안 가리게) 그림
        if(b.t%140===0)sonar(.05);
    }
    //---- 플레이어 밑을 지나갈 때: 위에서 내려다본 거대한 선체 (뱃머리 = 화면 아래쪽). 길고 검은 선체 + 조종탑과 잠항타 + 수직 발사관 + X자 꼬리 + 생체 핏줄
    var TOPV={w:240,h:1000};
    function buildTop(){
        var c=cv(TOPV.w,TOPV.h),x=c.getContext('2d'),G=cv(TOPV.w,TOPV.h),g2=G.getContext('2d'),k;
        function hull(ctx){ctx.beginPath();ctx.moveTo(120,996);ctx.bezierCurveTo(40,990,22,900,22,800);ctx.lineTo(24,300);ctx.bezierCurveTo(26,180,70,70,98,30);ctx.lineTo(142,30);ctx.bezierCurveTo(170,70,214,180,216,300);ctx.lineTo(218,800);ctx.bezierCurveTo(218,900,200,990,120,996);ctx.closePath();}
        //X자 꼬리 지느러미 (선체 밑에)
        x.fillStyle='#1a1e22';[[-1],[1]].forEach(function(q){var s=q[0];x.beginPath();x.moveTo(120+s*30,150);x.lineTo(120+s*112,70);x.lineTo(120+s*104,52);x.lineTo(120+s*26,110);x.closePath();x.fill();});
        hull(x);var hg=x.createLinearGradient(22,0,218,0);hg.addColorStop(0,'#0a0c0e');hg.addColorStop(.22,'#2e353c');hg.addColorStop(.48,'#59626b');hg.addColorStop(.56,'#454d55');hg.addColorStop(.8,'#20262b');hg.addColorStop(1,'#07090a');x.fillStyle=hg;x.fill();
        x.save();hull(x);x.clip();x.strokeStyle='rgba(0,0,0,.25)';x.lineWidth=1;for(k=40;k<1000;k+=22){x.beginPath();x.moveTo(0,k);x.lineTo(240,k);x.stroke();}for(k=34;k<220;k+=26){x.beginPath();x.moveTo(k,0);x.lineTo(k,1000);x.stroke();}   //흡음 타일
        x.fillStyle='rgba(0,0,0,.35)';x.fillRect(116,40,8,940);x.restore();
        x.strokeStyle='#050607';x.lineWidth=3;hull(x);x.stroke();
        //펌프제트 (꼬리 끝)
        x.fillStyle='#14181c';x.beginPath();x.ellipse(120,34,26,12,0,0,6.2832);x.fill();x.strokeStyle='#5a646e';x.lineWidth=2;x.stroke();
        //수직 발사관 두 줄 + 둥근 해치
        for(k=0;k<6;k++)[90,150].forEach(function(cx){x.fillStyle='#16191c';x.fillRect(cx-13,430+k*30,26,22);x.strokeStyle='#6a747e';x.lineWidth=1.5;x.strokeRect(cx-13,430+k*30,26,22);x.fillStyle='rgba(255,90,40,.35)';x.fillRect(cx-3,438+k*30,6,6);});
        [[120,330,16],[120,880,12],[120,260,10]].forEach(function(q){x.fillStyle='#16191c';x.beginPath();x.arc(q[0],q[1],q[2],0,6.2832);x.fill();x.strokeStyle='#6a747e';x.lineWidth=2;x.stroke();});
        //조종탑 + 잠항타(옆으로 뻗은 날개) + 포탑
        x.fillStyle='#202529';x.fillRect(26,700,188,22);x.strokeStyle='#050607';x.lineWidth=2;x.strokeRect(26,700,188,22);x.fillStyle='rgba(255,255,255,.12)';x.fillRect(26,700,188,4);
        var sg=x.createLinearGradient(92,0,148,0);sg.addColorStop(0,'#14181b');sg.addColorStop(.5,'#4a535b');sg.addColorStop(1,'#101315');x.fillStyle=sg;x.beginPath();x.moveTo(98,640);x.quadraticCurveTo(120,620,142,640);x.lineTo(146,770);x.quadraticCurveTo(120,800,94,770);x.closePath();x.fill();x.stroke();
        x.fillStyle='#0c0e10';x.fillRect(108,650,24,10);x.fillStyle='#d8b45a';x.fillRect(114,665,12,6);   //잠망경 구멍·노란 표식
        x.fillStyle='#1a1e22';x.beginPath();x.arc(120,560,20,0,6.2832);x.fill();x.strokeStyle='#6a747e';x.stroke();x.fillStyle='#2a3036';x.fillRect(114,520,12,44);   //포탑 + 포신(뒤쪽을 향함)
        //갑판 무기 (위에서 본 모습): 쌍열 포탑(포신은 뱃머리 쪽) + 흰 돔 연발포 + 미사일 상자
        [[120,850],[120,395]].forEach(function(q){x.fillStyle='#0c0f12';x.fillRect(q[0]-9,q[1],6,46);x.fillRect(q[0]+3,q[1],6,46);var tg=x.createRadialGradient(q[0]-6,q[1]-6,2,q[0],q[1],24);tg.addColorStop(0,'#6a747e');tg.addColorStop(1,'#1a1e22');x.fillStyle=tg;x.beginPath();x.moveTo(q[0]-22,q[1]-14);x.lineTo(q[0]+22,q[1]-14);x.lineTo(q[0]+20,q[1]+16);x.lineTo(q[0]-20,q[1]+16);x.closePath();x.fill();x.strokeStyle='#050607';x.lineWidth=2;x.stroke();x.fillStyle='rgba(255,60,40,.9)';x.fillRect(q[0]-3,q[1]-10,6,4);});
        [[62,640],[178,640],[66,250],[174,250],[120,940],[56,450],[184,450],[70,890],[170,890],[60,330],[180,330]].forEach(function(q){var dg=x.createRadialGradient(q[0]-4,q[1]-4,1,q[0],q[1],13);dg.addColorStop(0,'#d0d4d8');dg.addColorStop(1,'#4a5056');x.fillStyle=dg;x.beginPath();x.arc(q[0],q[1],12,0,6.2832);x.fill();x.strokeStyle='#07090b';x.lineWidth=1.5;x.stroke();x.fillStyle='#0c0f12';x.fillRect(q[0]-2.5,q[1]+8,5,14);});
        [[74,780],[166,780]].forEach(function(q){x.fillStyle='#22282e';x.fillRect(q[0]-14,q[1]-20,28,40);x.strokeStyle='#07090b';x.lineWidth=1.5;x.strokeRect(q[0]-14,q[1]-20,28,40);x.fillStyle='#08090b';for(var i=0;i<2;i++)for(var j=0;j<3;j++){x.beginPath();x.arc(q[0]-6+i*12,q[1]-11+j*11,3.5,0,6.2832);x.fill();}});
        //생체 핏줄 (선체 이음새를 따라 붉게 맥동)
        x.strokeStyle='#3a0e14';g2.strokeStyle='rgba(255,40,50,1)';x.lineCap=g2.lineCap='round';
        [[60,900,-1],[180,900,1],[56,380,-1],[184,380,1],[70,200,-1],[170,200,1]].forEach(function(q){var px=q[0],py=q[1];x.lineWidth=g2.lineWidth=4;x.beginPath();g2.beginPath();x.moveTo(px,py);g2.moveTo(px,py);for(var s=0;s<9;s++){px+=Math.sin(s*1.7+q[1])*7;py-=22;x.lineTo(px,py);g2.lineTo(px,py);}x.stroke();g2.stroke();});
        x.lineWidth=g2.lineWidth=3;x.beginPath();g2.beginPath();x.moveTo(120,960);g2.moveTo(120,960);x.lineTo(120,800);g2.lineTo(120,800);x.moveTo(120,620);g2.moveTo(120,620);x.lineTo(120,60);g2.lineTo(120,60);x.stroke();g2.stroke();   //등줄기 이음새
        rough(c,41);MS.top=c;MS.topG=bioMask(c,G);
    }
    //선체를 바닥 가까이 눕힌 채 원근법으로 그림: 먼 꼬리는 작고 가까운 뱃머리는 크게. 앞으로 다가오며 플레이어 밑을 지나 화면 아래로 빠져나감
    //선체를 바닥 가까이에 두께 있게 그림: 갑판(윗면) + 옆구리·뱃머리 면(아래로 두툼하게) + 우뚝 선 조종탑. 먼 꼬리는 작고 가까운 뱃머리는 크게
    var UL=12,UW=3.5,YT=.08,YB=-.62,UN=140;
    function underStrips(b){var out=[],x0=b.x,dy=b.uy||0,zF=b.zb+UL,zN=Math.max(.38,b.zb);if(zF<=.38)return out;   /*화면 맨 아래 너머까지 그려서 빈 곳이 없게*/var iF=1/zF,iN=1/zN;   /*화면 높이가 고르게 되도록 1/z 간격으로 나눔*/
        for(var i=0;i<UN;i++){var zf=1/lerp(iF,iN,i/UN),zn=1/lerp(iF,iN,(i+1)/UN),u0=1-(zf-b.zb)/UL,u1=1-(zn-b.zb)/UL;out.push({u0:u0,u1:u1,pf:at(zf,x0,YT+dy),pn:at(zn,x0,YT+dy),bn:at(zn,x0,YB+dy),z:zn,zf:zf});}return out;}
    function alignFront(b,ST){   //정면 모습을 갑판 모습의 뱃머리 면과 꼭 같은 자리·크기에 그림 (겹쳐 바뀔 때 크기가 갑자기 바뀌지 않게)
        var qN=ST[ST.length-1];if(!qN||b.zb<.55){b.z=Math.max(1.3,b.zb);return;}var cw=qN.pn.s*UW*.94,chh=cw*262/480,sc=cw/480,tgt=qN.pn.y-chh*.04+(270-184)*sc;
        b.z=qN.z;var y0=YT+(b.uy||0),p0=at(b.z,b.x,y0),p1=at(b.z,b.x,y0+.1),per=(p1.y-p0.y)/.1;b.y=Math.abs(per)>1e-3?y0+(tgt-p0.y)/per:y0;b.jx=0;b.jy=0;}
    function hullW(u){return u>.96?Math.sqrt(Math.max(0,(1-u)/.04))*.9+.1:u<.25?.35+.65*(u/.25):1;}   //뱃머리는 둥글게, 꼬리는 가늘게
    //건닷지 엠블럼 (타이틀 화면의 금색 고리 + 붉은 새 문양) - viewBox 360x330, 중심 (180,160)
    var EMB=[[100,200],[80,296],[380,156],[20,156],[320,396]];
    var EMB_AT={front:[350,99,24],side:[712,96,22]};   //정면·옆 그림에서 새 마크 자리(관제탑 앞면) [x,y,반지름]
    function scorch(c,x,y,r,a,t){c.save();c.globalAlpha=a;var g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(0,0,0,.95)');g.addColorStop(.6,'rgba(20,10,5,.85)');g.addColorStop(1,'rgba(40,20,10,0)');c.fillStyle=g;c.beginPath();c.arc(x,y,r,0,6.2832);c.fill();   //부서진 마크: 시커멓게 탄 구멍 + 안에서 일렁이는 불
        c.globalCompositeOperation='lighter';var f=.5+.5*Math.sin(t*.4)*Math.sin(t*.17);var g2=c.createRadialGradient(x,y,0,x,y,r*.7);g2.addColorStop(0,'rgba(255,170,70,'+(.5+.4*f)+')');g2.addColorStop(1,'rgba(255,60,20,0)');c.fillStyle=g2;c.beginPath();c.arc(x,y,r*.7,0,6.2832);c.fill();c.restore();}
    function drawEmblem(c,x,y,r,a,t){c.save();c.translate(x,y);var k=r/150;c.scale(k,k*.9);c.translate(-180,-160);c.globalAlpha=a;
        c.strokeStyle='rgba(214,170,70,.95)';c.lineWidth=7;c.beginPath();c.arc(180,160,140,0,6.2832);c.stroke();
        c.lineWidth=2.5;c.setLineDash([6,14]);c.beginPath();c.arc(180,160,152,t*.01,t*.01+6.2832);c.stroke();c.setLineDash([]);
        c.save();c.translate(180,160);c.scale(.74,.74);c.translate(-200,-276);   /*새 문양을 동그라미 한가운데로*/c.fillStyle='rgba(201,29,29,.95)';c.beginPath();c.moveTo(EMB[0][0],EMB[0][1]);for(var i=1;i<5;i++)c.lineTo(EMB[i][0],EMB[i][1]);c.closePath();c.fill('evenodd');
        c.globalCompositeOperation='lighter';c.fillStyle='rgba(255,70,50,'+(.15+.12*Math.sin(t*.08))+')';c.fill('evenodd');c.restore();c.restore();}
    function drawSail(c,b,a){   //관제탑: 낮고 날렵한 쐐기형 장갑 탑 - 뒤로 젖혀진 앞날, 겹친 장갑판, 빛나는 이음선, 앞면에 건닷지 엠블럼, 꼭대기 쌍열 함포 + 발칸 돔 + 레이더
        b.sailG=null;b.sailR=null;var u0=.6,u1=.8,zb0=b.zb+(1-u0)*UL,zb1=b.zb+(1-u1)*UL;if(zb1<.6)return;a*=Math.min(1,(zb1-.6)/.7);var dy=b.uy||0,SH=.1;   /*머리 위를 지나 사라질 때 갑자기 없어지지 않고 서서히 흐려짐*/   //(조금 더 높여 눈에 띄게 - 화면 위로 올라가면 여전히 피할 수 있음)
        var fb=at(zb1,b.x,YT+dy),fm=at(zb1+.35,b.x,YT+SH*.9+dy),ft=at(zb1+.8,b.x,YT+SH+dy),bt=at(zb0-.4,b.x,YT+SH*.95+dy),bb=at(zb0,b.x,YT+dy);
        var hw1=fb.s*UW*.15,hwm=fm.s*UW*.12,hwt=ft.s*UW*.07,hb=bt.s*UW*.05;
        c.save();c.globalAlpha=a;c.lineJoin='round';
        var TX=sailTex(),tk=Math.max(.15,Math.min(3,hw1/160));try{TX.setTransform(new DOMMatrix([tk,0,0,tk,fb.x,fb.y]));}catch(err){}
        function poly(pts,fill,st){c.fillStyle=fill;c.beginPath();c.moveTo(pts[0],pts[1]);for(var i=2;i<pts.length;i+=2)c.lineTo(pts[i],pts[i+1]);c.closePath();c.fill();c.strokeStyle=st||'rgba(0,0,0,.65)';c.lineWidth=Math.max(1,hw1*.025);c.stroke();
            if(TX&&hw1>6){var x0=1e9,y0=1e9,x1=-1e9,y1=-1e9;for(var j=0;j<pts.length;j+=2){x0=Math.min(x0,pts[j]);x1=Math.max(x1,pts[j]);y0=Math.min(y0,pts[j+1]);y1=Math.max(y1,pts[j+1]);}c.save();c.clip();c.globalAlpha*=.85;c.fillStyle=TX;c.fillRect(x0,y0,x1-x0,y1-y0);c.restore();}}   //다른 표면과 같은 거친 철판 질감(덧댄 판·리벳·녹·용접선·긁힘)
        //아래로 퍼지는 받침 장갑 (선체와 이어지는 치마)
        var sk=at(zb1-.25,b.x,YT+dy),hws=sk.s*UW*.2;poly([sk.x-hws,sk.y,fb.x-hw1,fb.y-fb.s*.04,bb.x-hw1*.8,bb.y,bb.x+hw1*.8,bb.y,fb.x+hw1,fb.y-fb.s*.04,sk.x+hws,sk.y],'#2a2925');
        //윗면 (뒤로 가늘어지는 등뼈 능선)
        var g=c.createLinearGradient(0,bt.y,0,ft.y);g.addColorStop(0,'#2e2d29');g.addColorStop(1,'#4e4c45');poly([bt.x-hb,bt.y,bt.x+hb,bt.y,ft.x+hwt,ft.y,ft.x-hwt,ft.y],g);
        c.strokeStyle='rgba(255,80,50,.55)';c.lineWidth=Math.max(1,hwt*.08);c.beginPath();c.moveTo(ft.x,ft.y);c.lineTo(bt.x,bt.y);c.stroke();   //등뼈의 붉은 빛줄
        //뒤로 젖혀진 앞 경사면 (좌우 두 장으로 꺾임)
        g=c.createLinearGradient(fm.x-hwm,0,fm.x+hwm,0);g.addColorStop(0,'#3a3934');g.addColorStop(.5,'#6c6a61');g.addColorStop(1,'#33322d');
        poly([ft.x-hwt,ft.y,ft.x,ft.y-ft.s*.03,ft.x+hwt,ft.y,fm.x+hwm,fm.y,fm.x,fm.y+fm.s*.02,fm.x-hwm,fm.y],g);
        //앞면 (아래가 넓은 방패꼴) + 겹친 장갑판
        g=c.createLinearGradient(0,fm.y,0,fb.y);g.addColorStop(0,'#5a5850');g.addColorStop(1,'#34332e');
        poly([fm.x-hwm,fm.y,fm.x+hwm,fm.y,fb.x+hw1,fb.y-fb.s*.06,fb.x+hw1*.85,fb.y,fb.x-hw1*.85,fb.y,fb.x-hw1,fb.y-fb.s*.06],g);
        var fh=fb.y-fm.y;[-1,1].forEach(function(sd){poly([fm.x+sd*hwm,fm.y,fb.x+sd*hw1,fb.y-fb.s*.06,fb.x+sd*hw1*.7,fb.y-fb.s*.02,fm.x+sd*hwm*.78,fm.y+fh*.1],sd<0?'#2a2925':'#24231f');   //양 모서리 덧댄 장갑
            c.strokeStyle='rgba(120,220,255,'+(.45+.35*Math.sin(b.t*.1+sd))+')';c.lineWidth=Math.max(1,hw1*.02);c.beginPath();c.moveTo(fm.x+sd*hwm*.78,fm.y+fh*.1);c.lineTo(fb.x+sd*hw1*.7,fb.y-fb.s*.02);c.stroke();});   //푸른 이음선
        //관측 바이저 (붉은 슬릿)
        var vy=fm.y+fh*.08,vg=c.createLinearGradient(0,vy-fh*.05,0,vy+fh*.05);vg.addColorStop(0,'rgba(255,60,40,0)');vg.addColorStop(.5,'rgba(255,90,60,'+(.7+.3*Math.sin(b.t*.12))+')');vg.addColorStop(1,'rgba(255,60,40,0)');c.fillStyle=vg;c.fillRect(fm.x-hwm*.6,vy-fh*.05,hwm*1.2,fh*.1);
        //앞면 엠블럼
        var emx=(fm.x+fb.x)/2,emy=fm.y+fh*.55,emr=Math.min(hw1*.42,fh*.47);b.embR={x:emx,y:emy,r:emr};if(b.dying)scorch(c,emx,emy,emr*1.2,a,b.t);else drawEmblem(c,emx,emy,emr,a*.95,b.t);   //약점: 관제탑 앞면의 새 마크
        //옆으로 뻗은 날개형 잠항타
        var pm=at((zb0+zb1)/2,b.x,YT+SH*.45+dy),pw=pm.s*UW*.36;[-1,1].forEach(function(sd){poly([pm.x+sd*hw1*.6,pm.y-pm.s*.05,pm.x+sd*pw,pm.y+pm.s*.01,pm.x+sd*pw*.92,pm.y+pm.s*.05,pm.x+sd*hw1*.6,pm.y+pm.s*.04],'#2c2b27');c.fillStyle='rgba(255,60,40,'+(b.t%40<20?.9:.25)+')';c.beginPath();c.arc(pm.x+sd*pw*.96,pm.y+pm.s*.02,Math.max(1.2,pm.s*.012),0,6.2832);c.fill();});
        //레이더 마스트
        var mx=bt.x,my=bt.y;c.strokeStyle='#1c1b18';c.lineWidth=Math.max(1,hb*.14);c.beginPath();c.moveTo(mx,my);c.lineTo(mx,my-bt.s*.25);c.stroke();var ra=b.t*.06;c.strokeStyle='#5a5850';c.lineWidth=Math.max(1,hb*.12);c.beginPath();c.moveTo(mx-Math.cos(ra)*hb*1.2,my-bt.s*.25);c.lineTo(mx+Math.cos(ra)*hb*1.2,my-bt.s*.25);c.stroke();
        //꼭대기 쌍열 함포 (플레이어 쪽을 향함)
        var tp=at(zb1+1.4,b.x,YT+SH+dy),tr=tp.s*UW*.05,pc=playerCenter(),ta=Math.atan2(pc.y-tp.y,pc.x-tp.x);
        c.fillStyle='#22211d';c.beginPath();c.moveTo(tp.x-tr*1.2,tp.y+tr*.5);c.lineTo(tp.x-tr*.8,tp.y-tr*.8);c.lineTo(tp.x+tr*.8,tp.y-tr*.8);c.lineTo(tp.x+tr*1.2,tp.y+tr*.5);c.closePath();c.fill();c.strokeStyle='#0a0a08';c.stroke();
        c.save();c.translate(tp.x,tp.y);c.rotate(ta);c.fillStyle='#14130f';c.fillRect(0,-tr*.42,tr*2.2,tr*.24);c.fillRect(0,tr*.18,tr*2.2,tr*.24);c.restore();
        c.fillStyle='#6a675e';c.beginPath();c.arc(tp.x,tp.y,tr*.5,0,6.2832);c.fill();
        //양옆 발칸 돔 4기
        var vgs=[];[[-1,.3],[1,.3],[-1,.7],[1,.7]].forEach(function(q){var zq=zb1+.3+q[1]*(zb0-zb1-.3),pq=at(zq,b.x,YT+SH*.8+dy),ww=pq.s*UW*.08;var vx=pq.x+q[0]*ww,vy2=pq.y,vr=Math.max(2,pq.s*UW*.02);c.fillStyle='#d8d4c8';c.beginPath();c.arc(vx,vy2,vr,Math.PI,0);c.fill();c.fillStyle='#3a3934';c.fillRect(vx-vr,vy2,vr*2,vr*.5);c.fillStyle='#111';c.fillRect(vx-vr*.15,vy2,vr*.3,vr*1.4);vgs.push([vx,vy2+vr]);});
        b.sailG={cx:tp.x,cy:tp.y,cr:tr,v:vgs};
        b.sailR={x:fb.x-hw1*.9,y:ft.y,w:hw1*1.8,h:fb.y-ft.y,z:zb1};   //부딪힘 판정용 (관제탑 앞면)
        c.restore();}
    //막간: 잠수함이 앞으로 지나가 사라진 뒤, 갑판에 남아 있던 드론 로봇들이 화면 아래에서 차례로 날아올라 공격 -> 다 부서지면(또는 돌진해 사라지면) 잠수함이 뒤에서 다시 서서히 나타남
    function midGap(b,e,w,h){
        hideR(e);if(b.pt===1){humSet(0);popText.push({x:w/2,y:h*.4,text:'DECK DRONES LAUNCHED!',t:0,col:'#7ac8ff'});sonar(.1);}
        var left=Math.max(3,6-Object.keys(b.bl||{}).length);b.gapN=b.gapN||0;
        if(!guest()&&b.gapN<left&&b.pt%14===2){var k=b.gapN++,fx=.2+.6*((k*3)%left)/Math.max(1,left-1);botLaunch(w*fx,h*1.02);bub(w*fx,h*.98,8,20);blub(.08);}
        if(b.pt>60&&b.gapN>=left){var any=false;for(var i=0;i<enemy_array.length;i++){var q=enemy_array[i];if(q&&q.enemy_type==37&&q.enemyy!=null&&q.gdNat){any=true;break;}}
            if((!any||b.pt>1500)&&!guest()){b.ph='over';b.pt=0;b.fo=0;b.gapN=0;b.bl={};}}   //다 부수면 뒤에서 다시 등장 (갑판 로봇도 새로 태움)
    }
    function midUnder(b,e,c,w,h,pc,R){
        if(!MS.top)buildTop();
        var over=b.ph==='over',sp;
        if(b.pt===1){b.haltZ=rnd(2.4,3.4);b.haltO=Math.random()<.65;}   //멈춰 설 자리·물러날 때도 멈출지 무작위
        var slow=(b.cyc||0)>0?.7:1;   //두 번째 접근부터 더 천천히
        var szb=b.zb+(1-.8)*UL;if(szb>.3&&szb<2.6)slow*=.45+.55*Math.max(0,Math.min(1,Math.abs(szb-1.3)/1.3));   //관제탑이 바로 앞·머리 위를 지날 땐 확 지나가지 않게 더 천천히
        if(over)sp=b.halt?0:(.009+.005*Math.min(1,b.pt/220))*slow;else sp=b.halt?0:(b.zb>4?.02:.009+.007*Math.min(1,b.pt/180))*(b.rage?1.1:1)*slow;   //(더 천천히) 관제탑 레이저를 쏠 땐 멈춤   //멀리서는 조금 빨리 다가오다가 가까이선 천천히
        b.zb+=over?sp:-sp;   //올라올 땐 내려갔던 길을 거꾸로, 더 느리게 서서히 물러남
        b.x+=((pc.x/w-.5)*.4-b.x)*.003+(Math.sin(b.t*.011)-Math.sin((b.t-1)*.011))*.12;b.uy=Math.sin(b.t*.017)*.05+Math.sin(b.t*.041)*.015;   //천천히 좌우·위아래로 흔들림
        if(b.pt===40&&!over)sayWeak(b);if(b.pt===1&&!over){popText.push({x:w/2,y:h*.3,text:'PASSING BELOW!',t:0,col:'#ff7a5a'});sonar(.12);passBy(TOUCH?.55:.45,7);}if(b.pt===1&&over)passBy(.25,6);if(over&&b.zb+UL>2.5&&once(b,'storm'+b.cyc)){popText.push({x:w/2,y:h*.5,text:'MISSILE STORM!!',t:0,col:'#ffb04a'});sonar(.12);gdEnemySfx('lcharge');}
        if(b.pt%40===0)camKick=Math.max(camKick||0,.25);
        var ST=underStrips(b),fk=Math.min(1,b.pt/80),fa=fk*fk*(3-2*fk);   //정면 -> 위에서 본 모습: 약 0.8초 동안 부드럽게 겹쳐 바뀜
        if(over){fa=1;if(b.zb>3.6){b.fo=(b.fo||0)+1;fa=Math.max(0,1-b.fo/30);alignFront(b,ST);b.view='front';c.save();c.globalAlpha=1-fa;drawMid(c,b);c.restore();if(b.fo>=30){b.ph='riseB';b.pt=90;b.fo=0;return;}}}
        else if(b.pt<80){alignFront(b,ST);c.save();c.globalAlpha=1-fa;drawMid(c,b);c.restore();}   //정면 모습도 함께 계속 다가오며 사라짐   //정면 모습에서 자연스럽게 넘어감
        if(!ST.length){if(!over&&b.zb+UL<.38){b.ph='gap';b.pt=0;b.fo=0;b.cyc=(b.cyc||0)+1;}hideR(e);return;}   //다 지나가면 막간: 갑판의 드론 로봇들이 날아올라 공격
        //물속 항적: 꼬리 추진기(펌프제트)에서 소용돌이치며 뒤로 길게 끌리는 기포 기둥 + 선체 가장자리에서 떨어져 위로 떠오르는 잔기포
        var zs=b.zb+UL*.99;if(zs>.6){c.save();for(var k=0;k<26;k++){var zk=zs+k*.32,sw=Math.sin(b.t*.25-k*.7)*.09*(k/26),sy=Math.cos(b.t*.25-k*.7)*.06*(k/26),pk=at(zk,b.x+sw,YT-.12+sy+(b.uy||0));for(var j=0;j<3;j++){var rr=pk.s*(.03+.02*Math.abs(Math.sin(k*1.9+j*2.2+b.t*.07)))*(1+k*.05),ox=Math.sin(k*2.7+j*2.1+b.t*.11)*pk.s*.12*(1+k*.06);c.strokeStyle='rgba(215,250,255,'+(.5*(1-k/26)*fa).toFixed(3)+')';c.fillStyle='rgba(170,235,255,'+(.1*(1-k/26)*fa).toFixed(3)+')';c.lineWidth=1;c.beginPath();c.arc(pk.x+ox,pk.y-j*rr*1.5,rr,0,6.2832);c.fill();c.stroke();}}c.restore();
            var ps=at(zs,b.x,YT-.12+(b.uy||0));if(b.t%2===0&&ps.y>-20&&ps.y<h+20)bub(ps.x,ps.y,2,ps.s*.12);}
        if(b.t%3===0&&ST.length){var qe=ST[Math.floor(Math.random()*ST.length)];if(qe.pn.y>0&&qe.pn.y<h){var sd2=Math.random()<.5?-1:1;bub(qe.pn.x+sd2*qe.pn.s*UW*.38,qe.bn.y-(qe.bn.y-qe.pn.y)*.3,1,qe.pn.s*.06);}}
        //먼 쪽부터: 옆구리·뱃머리 면(두툼한 어두운 띠) -> 그 위에 갑판 띠
        var minX=1e9,maxX=-1e9,minY=1e9,maxY=-1e9;
        c.save();   //(최적화) 맞을 때 밝기 필터는 띠 120장에 걸려 매우 무거워서 쓰지 않음 - 대신 불꽃 효과
        ST.forEach(function(q){var y0=q.pf.y,y1=q.pn.y+.8,hwn=hullW(q.u1),wd=(q.pf.s+q.pn.s)/2*UW,cx=(q.pf.x+q.pn.x)/2;if(y0>h+20)return;var al=fa*Math.max(.4,fA(q.z));c.globalAlpha=al;
            var bw=q.pn.s*UW*hwn*.8,by=q.bn.y;if(b.zb<.55)by=y1;if(by>y1+1){var sg=c.createLinearGradient(0,y1,0,by);sg.addColorStop(0,'#3e4244');sg.addColorStop(.35,'#25292b');sg.addColorStop(1,'#0e1011');c.fillStyle=sg;c.fillRect(q.pn.x-bw/2,y1-1,bw,by-y1+1);}   //옆구리
            if(y1>-20)c.drawImage(MS.top,0,q.u0*TOPV.h,TOPV.w,(q.u1-q.u0)*TOPV.h+.5,cx-wd/2,y0,wd,y1-y0);
            minX=Math.min(minX,cx-wd*.45);maxX=Math.max(maxX,cx+wd*.45);minY=Math.min(minY,y0);maxY=Math.max(maxY,Math.max(y1,by));});
        //뱃머리 면: 정면 모습의 둥근 뱃머리(어뢰관·빔 발사구)를 두께 면에 그대로 씌움
        if(b.zb>=.55){var qN=ST[ST.length-1],ct=qN.pn.y,cb=qN.bn.y,cw=qN.pn.s*UW*.94,chh=cw*262/480;if(cb-ct>4){var cwF=cw*700/480,bfA=Math.min(1,(b.zb-.55)/.35);c.globalAlpha=fa*bfA;c.drawImage(MS.front,0,184,700,262,qN.pn.x-cwF/2,ct-chh*.04,cwF,chh);c.globalCompositeOperation='lighter';c.globalAlpha=fa*.5*bfA;c.drawImage(MS.frontG,0,184,700,262,qN.pn.x-cwF/2,ct-chh*.04,cwF,chh);/*(양 끝 날개까지 - 정면 모습과 같게)*/c.globalCompositeOperation='source-over';maxY=Math.max(maxY,ct+chh*.96);}}   //(비율 유지: 위아래로 눌려 구겨져 보이던 문제)
        c.filter='none';c.globalCompositeOperation='lighter';var hb=Math.pow(.5+.5*Math.sin(b.t*(b.rage?.16:.09)),2);
        ST.forEach(function(q,i){if(i%2)return;var y0=q.pf.y,y1=q.pn.y+.8,wd=(q.pf.s+q.pn.s)/2*UW,cx=(q.pf.x+q.pn.x)/2;if(y1<-20||y0>h+20)return;c.globalAlpha=fa*(.2+.5*hb);var q2=ST[i+1]||q;c.drawImage(MS.topG,0,q.u0*TOPV.h,TOPV.w,(q2.u1-q.u0)*TOPV.h+.5,cx-wd/2,y0,wd,q2.pn.y-y0+.8);});
        c.restore();
        //좌우 지느러미(날개): 정면 모습의 양 끝 날개와 같게 - 중앙 주날개 한 쌍 + 꼬리 안정날개 한 쌍 (갑판보다 조금 아래, 뒤로 젖혀짐)
        (function(){var dy=b.uy||0,FY=YT-.03+dy;[[.76,.46,.60,.50,3.1,1],[.17,.02,.07,.0,2.0,.8]].forEach(function(F){[-1,1].forEach(function(sd){
            var zr0=b.zb+(1-F[0])*UL,zr1=b.zb+(1-F[1])*UL,zt0=b.zb+(1-F[2])*UL,zt1=b.zb+(1-F[3])*UL;if(zr0<.4)return;
            var rw=UW*.42*hullW(F[0]),rw2=UW*.42*hullW(F[1]),A=at(zr0,b.x+sd*rw,FY),B=at(zt0,b.x+sd*F[4],FY-.02),C=at(zt1,b.x+sd*F[4]*.96,FY-.02),D=at(zr1,b.x+sd*rw2,FY);
            if(A.y<-40&&D.y<-40)return;if(A.y>h+200&&D.y>h+200)return;
            c.save();c.globalAlpha=fa;var g=c.createLinearGradient(A.x,A.y,B.x,B.y);g.addColorStop(0,'#4a4e50');g.addColorStop(.6,'#33373a');g.addColorStop(1,'#1e2224');c.fillStyle=g;
            c.beginPath();c.moveTo(A.x,A.y);c.lineTo(B.x,B.y);c.lineTo(C.x,C.y);c.lineTo(D.x,D.y);c.closePath();c.fill();c.strokeStyle='#050607';c.lineWidth=Math.max(1,A.s*.02);c.stroke();
            c.strokeStyle='rgba(170,180,185,.35)';c.lineWidth=Math.max(1,A.s*.012);c.beginPath();c.moveTo(A.x,A.y);c.lineTo(B.x,B.y);c.stroke();   //앞날 반사
            c.strokeStyle='rgba(0,0,0,.45)';for(var k=1;k<4;k++){var t=k/4,P=at(zr0+(zt0-zr0)*t,b.x+sd*(rw+(F[4]-rw)*t),FY),Q=at(zr1+(zt1-zr1)*t,b.x+sd*(rw2+(F[4]*.96-rw2)*t),FY);c.beginPath();c.moveTo(P.x,P.y);c.lineTo(Q.x,Q.y);c.stroke();}   //장갑판 이음
            c.strokeStyle='rgba(90,200,255,.45)';c.lineWidth=Math.max(1,A.s*.01);c.beginPath();c.moveTo((A.x+D.x)/2,(A.y+D.y)/2);c.lineTo((B.x+C.x)/2,(B.y+C.y)/2);c.stroke();   //푸른 이음선
            if(F[5]===1&&(b.t>>4)%2===0){c.globalCompositeOperation='lighter';c.fillStyle='rgba(255,60,40,.9)';c.beginPath();c.arc((B.x+C.x)/2,(B.y+C.y)/2,Math.max(2,B.s*.035),0,6.2832);c.fill();}   //날개 끝 경고등
            c.restore();});});})();
        drawSail(c,b,fa);
        //관제탑에 부딪힘: 관제탑 앞면이 플레이어 높이까지 다가왔을 때 겹치면 에너지 차감 (화면 위로 올라가면 피할 수 있음)
        var SR=b.sailR;if(SR&&SR.z<2.2&&SR.z>.6&&(b.sailHitT||0)<gameTime&&K.canHitPlayer()&&pc.x>SR.x&&pc.x<SR.x+SR.w&&pc.y>SR.y+SR.h*.15&&pc.y<SR.y+SR.h){b.sailHitT=gameTime+90;hurt(e,0);burst(pc.x,pc.y,'255,200,120',18);K.ring(pc.x,pc.y,60,5,'255,170,90',14);camKick=Math.max(camKick||0,1.2);clank(.25);popText.push({x:pc.x,y:pc.y-50,text:'CRASH!',t:0,col:'#ff5a4a'});}
        if(SR&&SR.z<4&&SR.z>2.2&&once(b,'sw'+b.cyc+(b.ph==='over'?'o':'u'))&&pc.x>SR.x-SR.w*.3&&pc.x<SR.x+SR.w*1.3)popText.push({x:w/2,y:h*.42,text:'PULL UP!',t:0,col:'#ffb04a'});   //정면에 있으면 경고
        //관제탑 함포: 위에 있는 플레이어에게 쌍열 포탄 / 발칸 돔: 번갈아 연사
        var SG=b.sailG;if(SG&&SG.cy>0&&SG.cy<h){if(b.pt>30&&b.pt%Math.round(70/R)===35){var a2=angTo(SG.cx,SG.cy,pc.x,pc.y);[-1,1].forEach(function(sd){var ox=Math.cos(a2+Math.PI/2)*SG.cr*.3*sd,oy=Math.sin(a2+Math.PI/2)*SG.cr*.3*sd,mx2=SG.cx+Math.cos(a2)*SG.cr*2.1+ox,my2=SG.cy+Math.sin(a2)*SG.cr*2.1+oy;eShoot(e,mx2,my2,a2,3.4,'aim');burst(mx2,my2,'255,200,120',5);});K.ring(SG.cx,SG.cy,SG.cr*2,3,'255,190,120',8);heavyGunSfx(.3);camKick=Math.max(camKick||0,.2);}
            if(b.pt%Math.round(50/R)<15&&b.pt%3===0&&b.pt>40){var vq=SG.v[Math.floor(b.pt/Math.round(50/R))%SG.v.length];if(vq){eShoot(e,vq[0],vq[1],angTo(vq[0],vq[1],pc.x,pc.y)+rnd(-.08,.08),5,'aim');burst(vq[0],vq[1],'255,230,150',2);}}}
        //관제탑 레이저 함포: 관제탑이 플레이어 앞(위)에 오면 잠시 멈춰 서서 조준 -> 굵은 레이저 2회 (멈춘 동안이 새 마크를 집중 공격할 기회)
        var SR3=b.sailR,SG3=b.sailG;
        var hk=(b.cyc||0)+(over?'o':'u');if(!b.halt&&b.haltK!==hk&&(!over||b.haltO)&&SR3&&Math.abs(SR3.z-(b.haltZ||2.9))<.45&&SG3&&SG3.cy>0){b.halt={t:0,dur:170+Math.floor(Math.random()*130)};b.haltK=hk;popText.push({x:w/2,y:h*.28,text:'BRIDGE LASER CANNON!',t:0,col:'#ff5a4a'});popText.push({x:w/2,y:h*.35,text:'NOW! HIT THE EMBLEM!',t:0,col:'#ffd04a'});sayWeak(b);sonar(.1);}
        if(b.halt){var HL=b.halt;HL.t++;
            if(SG3&&SG3.cy>0&&SG3.cy<h){var L=HL.las;
                if(!L&&HL.t>=24&&HL.t<HL.dur-70&&(HL.t-24)%Math.round(95+((b.cyc||0)%2)*20)===0){HL.las=L={t:0,a:angTo(SG3.cx,SG3.cy,pc.x,pc.y),n:HL.t};}
                if(L){L.t++;var CH=50,FD=38,ox=SG3.cx,oy=SG3.cy,bw=Math.max(18,SG3.cr*1.5);
                    c.save();c.globalCompositeOperation='lighter';c.translate(ox,oy);
                    if(L.t<CH){L.a+=wrapA(angTo(ox,oy,pc.x,pc.y)-L.a)*.07;if(L.t===1)beamSfx('charge',CH/60,TOUCH?.3:.24);   //충전: 조준선이 플레이어를 따라오고 포구에 붉은 빛이 모임
                        var ck=L.t/CH;c.rotate(L.a);c.strokeStyle='rgba(255,60,50,'+(.25+.5*ck)+')';c.lineWidth=1.5+2*ck;c.setLineDash([14,10]);c.lineDashOffset=-L.t*3;c.beginPath();c.moveTo(0,0);c.lineTo(2400,0);c.stroke();c.setLineDash([]);
                        var cg=c.createRadialGradient(0,0,0,0,0,bw*(.6+1.4*ck));cg.addColorStop(0,'rgba(255,240,220,'+(.5+.5*ck)+')');cg.addColorStop(.4,'rgba(255,70,50,'+(.5*ck)+')');cg.addColorStop(1,'rgba(255,40,30,0)');c.fillStyle=cg;c.beginPath();c.arc(0,0,bw*(.6+1.4*ck),0,6.2832);c.fill();}
                    else if(L.t<CH+FD){if(L.t===CH){beamSfx('fire',FD/60+.2,TOUCH?.34:.28);camKick=Math.max(camKick||0,.9);shakeUntil=Math.max(shakeUntil||0,gameTime+FD);}   //발사: 굵은 붉은 레이저
                        var fk=1-(L.t-CH)/FD,fw=bw*(.75+.25*Math.sin(L.t*1.7))*(.4+.6*Math.min(1,fk*3));c.rotate(L.a);var lg=c.createLinearGradient(0,-fw,0,fw);lg.addColorStop(0,'rgba(255,40,30,0)');lg.addColorStop(.3,'rgba(255,80,50,.75)');lg.addColorStop(.5,'rgba(255,250,240,.98)');lg.addColorStop(.7,'rgba(255,80,50,.75)');lg.addColorStop(1,'rgba(255,40,30,0)');c.fillStyle=lg;c.fillRect(0,-fw,2400,fw*2);
                        var mg=c.createRadialGradient(0,0,0,0,0,fw*2.2);mg.addColorStop(0,'rgba(255,255,240,.95)');mg.addColorStop(1,'rgba(255,60,40,0)');c.fillStyle=mg;c.beginPath();c.arc(0,0,fw*2.2,0,6.2832);c.fill();
                        var dx=pc.x-ox,dy=pc.y-oy,al=dx*Math.cos(L.a)+dy*Math.sin(L.a),pp2=Math.abs(-dx*Math.sin(L.a)+dy*Math.cos(L.a));
                        if(al>0&&pp2<fw*.8+playerWidth*.18&&K.canHitPlayer()&&lhit(b,'sl'+hk+'_'+L.n)){hurt(e,0);burst(pc.x,pc.y,'255,120,90',20);popText.push({x:pc.x,y:pc.y-80,text:'LASER HIT!',t:0,col:'#ff5a4a'});}
                        if(L.t%3===0)bub(ox+Math.cos(L.a)*rnd(40,500),oy+Math.sin(L.a)*rnd(40,500),2,10);}
                    else HL.las=null;
                    c.restore();}}
            if(HL.t>HL.dur&&!HL.las)b.halt=null;}   //약 3~5초(무작위) 멈춰 쏜 뒤 다시 지나감
        //갑판 수직 미사일 발사관: 지나가는 동안 뚜껑(해치)이 차례로 열리며 경고등 -> 미사일 연속 발사 -> 다시 닫힘
        var VLS=[[.32,-1],[.32,1],[.38,-1],[.38,1],[.44,-1],[.44,1],[.5,-1],[.5,1],[.56,-1],[.56,1]];b.vls=b.vls||[];
        if(!over&&b.pt>20&&b.pt%Math.round(22/R)===0){var cand=[];VLS.forEach(function(q,i){var st=b.vls[i];if(st&&st.t>=0)return;var zq=b.zb+(1-q[0])*UL;if(zq<.7)return;var pq=at(zq,b.x,YT);if(pq.y>h*.05&&pq.y<h*.8)cand.push(i);});if(cand.length)b.vls[cand[Math.floor(Math.random()*cand.length)]]={t:0};}
        VLS.forEach(function(q,i){var zq=b.zb+(1-q[0])*UL;if(zq<.6)return;var dy=b.uy||0,pq=at(zq,b.x+q[1]*UW*.2,YT+dy);if(pq.y<-30||pq.y>h+30)return;var S=pq.s*UW*.085,st=b.vls[i],op=0;
            if(st&&st.t>=0){st.t++;op=st.t<12?st.t/12:st.t<52?1:Math.max(0,1-(st.t-52)/12);if(st.t>64)st.t=-1;}
            c.save();c.globalAlpha=fa;c.translate(pq.x,pq.y);
            c.fillStyle='#0c0d0e';c.fillRect(-S/2,-S*.35,S,S*.7);   //발사관 구멍
            if(op>0){var gg=c.createRadialGradient(0,0,0,0,0,S*.6);gg.addColorStop(0,'rgba(255,120,60,'+(.8*op)+')');gg.addColorStop(1,'rgba(255,60,20,0)');c.globalCompositeOperation='lighter';c.fillStyle=gg;c.fillRect(-S/2,-S*.35,S,S*.7);c.globalCompositeOperation='source-over';
                c.fillStyle='#2a2b2c';c.fillRect(-S/2,-S*.35-S*.75*op,S,S*.75*op);c.fillStyle='rgba(230,190,40,.8)';for(var k=0;k<4;k++)c.fillRect(-S/2+k*S/4,-S*.35-S*.75*op,S/8,Math.max(1,S*.06));   //위로 젖혀진 뚜껑(노랑 경고 줄)
                if(st.t<12&&st.t%4<2){c.fillStyle='rgba(255,50,40,.95)';c.beginPath();c.arc(S*.6,0,Math.max(1.5,S*.1),0,6.2832);c.fill();}}   //경고등
            else{c.fillStyle='#3a3b3a';c.fillRect(-S/2,-S*.35,S,S*.7);c.strokeStyle='rgba(230,190,40,.55)';c.lineWidth=Math.max(1,S*.05);c.strokeRect(-S/2,-S*.35,S,S*.7);c.fillStyle='rgba(0,0,0,.5)';c.fillRect(-S*.04,-S*.35,S*.08,S*.7);}   //닫힌 뚜껑
            c.restore();
            if(st&&(st.t===16||st.t===28||st.t===40)){eShoot(e,pq.x,pq.y,-Math.PI/2+rnd(-.5,.5),2.3+Math.random()*.6,'homing');burst(pq.x,pq.y,'255,200,120',8);K.ring(pq.x,pq.y,S*1.2,4,'255,190,120',10);bub(pq.x,pq.y,6,S*.5);missileSfx(st.t===16?.34:.26);}});   //솟구쳤다 휘어 들어오는 유도 미사일
        //갑판에 올라탄 드론 로봇들: 차례로 추진기를 켜고 날아올라 공격하러 옴
        if(b.pt===1)b.bl={};var BOTS=[[.2,-.2],[.36,.22],[.5,-.24],[.7,.25],[.84,-.16],[.28,.05]];
        BOTS.forEach(function(q,i){if(b.bl&&b.bl[i])return;var zq=b.zb+(1-q[0])*UL;if(zq<.6)return;var pq=at(zq,b.x+q[1]*UW*.75/1.3,YT+(b.uy||0));if(pq.y<-20||pq.y>h+20)return;var S2=pq.s*.3;
            c.save();c.globalAlpha=fa;drawDeckBot(c,pq.x,pq.y,S2,b.t,i);c.restore();
            if(b.pt>20&&(b.pt+i*23)%Math.round(75/R)===0&&pq.y>h*.05&&pq.y<h*.9){var gx=pq.x,gy=pq.y-S2*.55;eShoot(e,gx,gy,angTo(gx,gy,pc.x,pc.y)+rnd(-.12,.12),3.6,'aim');c.save();c.globalCompositeOperation='lighter';c.fillStyle='rgba(255,220,140,.9)';c.beginPath();c.arc(gx,gy,Math.max(2,S2*.3),0,6.2832);c.fill();c.restore();}   //갑판 위에서 로봇이 직접 사격
            if(b.bl&&b.pt>30&&b.pt%Math.round(46/R)===0&&!b.blT&&pq.y>h*.12&&pq.y<h*.85&&!guest()){b.bl[i]=1;b.blT=1;botLaunch(pq.x,pq.y-S2*.4);K.ring(pq.x,pq.y,S2*1.2,4,'120,200,255',12);bub(pq.x,pq.y,6,S2*.5);blub(.08);}});
        b.blT=0;
        if(b.t%6===0){var qb=ST[Math.floor(Math.random()*ST.length)];bub(qb.pn.x+rnd(-.5,.5)*qb.pn.s*UW,qb.pn.y,2,8);}
        var vis=ST.filter(function(q){return q.u0>.15&&q.u0<.9&&q.pn.y>0&&q.pn.y<h;});
        function deckShot(kind){var qm=vis[Math.floor(Math.random()*vis.length)],off=rnd(-.3,.3),hx=qm.pn.x+off*qm.pn.s*UW,hy=qm.pn.y;
            if(kind===0){eShoot(e,hx,hy,-Math.PI/2+rnd(-.6,.6),2.4+Math.random()*.6,'homing');K.ring(hx,hy,qm.pn.s*.35,3,'255,200,140',10);burst(hx,hy,'255,190,120',5);}   //수직 발사관 미사일 (솟구쳤다 휘어 들어옴)
            else if(kind===1)eShoot(e,hx,hy,angTo(hx,hy,pc.x,pc.y)+rnd(-.35,.35),2.6+Math.random()*.6,'homing');   //유도 어뢰
            else eShoot(e,hx,hy,angTo(hx,hy,pc.x,pc.y)+rnd(-.5,.5),3.2+Math.random()*.8,'rocket');
            bub(hx,hy,4,10);}
        if(vis.length){
            if(over){if(b.pt>12&&b.pt%Math.round(6/R)===0){var rr=Math.random();deckShot(rr<.55?0:1);if(b.pt%12===0)missileSfx(.28);}}   //물러나며 갑판에서 마구잡이 미사일·유도 어뢰
            else if(b.pt>20&&b.pt%Math.round(30/R)===0){deckShot(1);missileSfx(.24);}}   //(미사일은 위 발사관 해치에서) 가끔 유도 어뢰
        //갑판 발칸(흰 돔 기관포)들이 번갈아 연발 사격 (붉은 점멸 예고 뒤 9발)
        if(!b.vb&&b.pt%Math.round(60/R)===30)b.vb={t:0,u:[.25,.33,.45,.64,.89,.94][b.fn++%6],sd:Math.random()<.5?-1:1};
        if(b.vb){var VB=b.vb;VB.t++;var qv=null;for(var iv=0;iv<ST.length;iv++)if(ST[iv].u0<=VB.u&&ST[iv].u1>=VB.u){qv=ST[iv];break;}
            if(qv&&qv.pn.y>0&&qv.pn.y<h){var vx=qv.pn.x+VB.sd*qv.pn.s*UW*.27,vy=qv.pn.y;if(VB.t<12){c.save();c.globalCompositeOperation='lighter';c.fillStyle='rgba(255,60,40,'+(VB.t%4<2?.9:.3)+')';c.beginPath();c.arc(vx,vy,4+VB.t*.4,0,6.2832);c.fill();c.restore();}
                else if(VB.t%3===0){eShoot(e,vx,vy,angTo(vx,vy,pc.x,pc.y)+rnd(-.07,.07),5.2,'aim');burst(vx,vy,'255,230,150',2);if(VB.t%6===0)heavyGunSfx(.16);}}
            if(VB.t>12+27)b.vb=null;}
        //맞는 범위는 플레이어보다 앞쪽 갑판까지만: 총알이 위로 날아가다 갑판(천장)에 부딪혀 맞음
        var ER=b.embR;if(ER&&ER.y+ER.r<pc.y-20&&ER.y+ER.r>0&&ER.r>2){var sw2=Math.max(44,ER.r*2.2),sh2=Math.max(34,ER.r*2.2),sx2=ER.x-sw2/2,sy2=ER.y-sh2/2;setR(e,sx2,sy2,sw2,sh2,b.life);b.zone='sail';b.hz={x:sx2+sw2/2,y:sy2+sh2,w:sw2,h:sh2};}   //관제탑이 플레이어 앞(위)에 보이면 그걸 노림
        else{minY=Math.max(0,minY);maxY=Math.min(h,maxY,pc.y-h*.12);b.zone='deck';if(maxY-minY>20&&maxX>minX){setR(e,minX,minY,maxX-minX,maxY-minY,b.life);b.hz={x:pc.x,y:maxY,w:Math.min(90,maxX-minX),h:Math.min(70,maxY-minY)};}else{hideR(e);b.hz=null;}}
    }
    function drawMid(c,b,al){
        if(b.turn&&!b._tv){var TI=turnInfo(b),a0=al==null?1:al,T0=b.turn,lo=TI.ke<.5;   //돌아서는 중: 두 모습을 겹쳐 그림 (지금 더 많이 보이는 쪽을 위에)
            b._tv=lo?T0.to:T0.from;b._sxo=lo?TI.st:TI.sf;drawMid(c,b,a0*(lo?TI.ke*2:(1-TI.ke)*2));b._tv=lo?T0.from:T0.to;b._sxo=lo?TI.sf:TI.st;drawMid(c,b,a0);b._tv=null;b._sxo=null;return;}
        var vw=midView(b),I=vInfo(vw),im=MS[vw],p=at(b.z,b.x,b.y),sc=p.s*I.L/I.w,sx=b._sxo!=null?b._sxo:1,fl=(vw==='side'&&b.dir<0)?-1:1;b.sx=sx;
        c.save();c.globalAlpha=(al==null?1:al)*Math.max(fA(b.z),b.z<34?.6:0);c.translate(p.x+(b.jx||0),p.y+(b.jy||0));c.rotate(p.rot*.5+Math.sin(b.t*.019)*.03+Math.sin(b.t*.047)*.01);c.scale(sc*sx*fl,sc);
        if(vw==='side')tendrils(c,60-I.w/2,244-I.h/2,3,300,-1,b.t);   //꼬리 쪽 촉수 (선체 뒤에)
        var mip=sc<.3?'_q':sc<.6?'_h':'';if(mip){if(!MS[vw+mip])mkMip(vw);im=MS[vw+mip];c.scale(mip==='_q'?4:2,mip==='_q'?4:2);}   //(최적화) 멀리 있을 땐 미리 줄여 둔 그림 사용
        var MW=mip==='_q'?I.w/4:mip==='_h'?I.w/2:I.w,MH=mip==='_q'?I.h/4:mip==='_h'?I.h/2:I.h;c.drawImage(im,-MW/2,-MH/2);/*(최적화) 맞을 때 선체 그림 전체를 한 번 더 덧그리던 번쩍임은 뺌 (계속 쏘면 매 프레임 큰 그림을 두 번 그려 느려졌음) - 맞은 자리 섬광·불꽃으로 대신*/if(mip)c.scale(mip==='_q'?.25:.5,mip==='_q'?.25:.5);
        var EP=EMB_AT[vw];if(EP){var mk2=mip==='_q'?4:mip==='_h'?2:1,ex=(EP[0]-I.w/2)/mk2,ey=(EP[1]-I.h/2)/mk2,er=EP[2]/mk2;c.globalCompositeOperation='source-over';if(b.dying)scorch(c,ex,ey,er*1.3,1,b.t);else{drawEmblem(c,ex,ey,er,.95,b.t);if(b.hit>0&&b.zone==='sail'){c.globalCompositeOperation='lighter';c.fillStyle='rgba(255,220,160,.5)';c.beginPath();c.arc(ex,ey,er*1.1,0,6.2832);c.fill();c.globalCompositeOperation='source-over';}}}   //약점: 관제탑의 새 마크
        c.globalCompositeOperation='lighter';var pulse=.6+.4*Math.sin(b.t*.12);
        var bgl=mip?null:MS[vw+'G'];if(mip){var gm=MS[vw+'G'+mip];if(gm){var ga1=c.globalAlpha,hb1=Math.pow(.5+.5*Math.sin(b.t*(b.rage?.16:.09)),2),k2=mip==='_q'?4:2;c.globalAlpha=ga1*(.25+.65*hb1);c.save();c.scale(k2,k2);c.drawImage(gm,-I.w/2/k2,-I.h/2/k2);c.restore();c.globalAlpha=ga1;}}if(bgl){var ga=c.globalAlpha,hb=Math.pow(.5+.5*Math.sin(b.t*(b.rage?.16:.09)),2);c.globalAlpha=ga*(.25+.65*hb);c.drawImage(bgl,-I.w/2,-I.h/2);c.globalAlpha=ga;}   //맥박치듯 빛나는 핏줄
        if(vw==='back'){var tg=c.createRadialGradient(350-I.w/2,320-I.h/2,0,350-I.w/2,320-I.h/2,90);tg.addColorStop(0,'rgba(200,250,255,'+(.7*pulse+.3)+')');tg.addColorStop(.5,'rgba(60,170,255,.6)');tg.addColorStop(1,'rgba(0,80,200,0)');c.fillStyle=tg;c.beginPath();c.arc(350-I.w/2,320-I.h/2,90,0,6.2832);c.fill();
            c.strokeStyle='rgba(20,30,40,.9)';c.lineWidth=8;for(var bl=0;bl<6;bl++){var ba=b.t*.25+bl*1.047;c.beginPath();c.moveTo(350-I.w/2,320-I.h/2);c.lineTo(350-I.w/2+Math.cos(ba)*80,320-I.h/2+Math.sin(ba)*80);c.stroke();}}   //돌아가는 추진 날개 + 푸른 분사
        if(vw==='side'){var jx=(b.dir>0?40:40)-I.w/2,jg=c.createRadialGradient(jx,244-I.h/2,0,jx,244-I.h/2,70);jg.addColorStop(0,'rgba(150,230,255,.7)');jg.addColorStop(1,'rgba(60,160,255,0)');c.fillStyle=jg;c.fillRect(jx-70,244-I.h/2-70,140,140);
            if(b.salvo)for(var tb=0;tb<6;tb++){var lit=b.salvo.t>=tb*6&&b.salvo.t<tb*6+10&&!tubeDead(b,'s'+tb);if(lit){var tx=420+tb*78-I.w/2,tgl=c.createRadialGradient(tx,244-I.h/2,0,tx,244-I.h/2,40);tgl.addColorStop(0,'rgba(255,200,120,.9)');tgl.addColorStop(1,'rgba(255,120,60,0)');c.fillStyle=tgl;c.fillRect(tx-40,244-I.h/2-40,80,80);}}
            for(var lt=0;lt<8;lt++){c.fillStyle='rgba(120,230,255,'+(((b.t>>3)+lt)%4===0?.9:.25)+')';c.fillRect(330+lt*80-I.w/2,196-I.h/2,8,5);}}
        if(vw==='front'){var B=b.beam,ck=B?(B.t<B.ch?B.t/B.ch:1):.15,gr=40+50*ck,bg=c.createRadialGradient(0,328-I.h/2,0,0,328-I.h/2,gr*1.6);bg.addColorStop(0,'rgba(230,255,255,'+(.4+.6*ck)+')');bg.addColorStop(.4,'rgba(80,220,255,'+(.3+.5*ck)+')');bg.addColorStop(1,'rgba(0,120,255,0)');c.fillStyle=bg;c.beginPath();c.arc(0,328-I.h/2,gr*1.6,0,6.2832);c.fill();
            [[300,240],[400,240]].forEach(function(q){var sg=c.createRadialGradient(q[0]-I.w/2,q[1]-I.h/2,0,q[0]-I.w/2,q[1]-I.h/2,26);sg.addColorStop(0,'rgba(255,255,230,.95)');sg.addColorStop(1,'rgba(255,255,200,0)');c.fillStyle=sg;c.fillRect(q[0]-I.w/2-26,q[1]-I.h/2-26,52,52);});}   //탐조등
        c.restore();
        if(b.t%12===0&&!b.dying){var bt=vw==='side'?midScr(b,'side',60,244):vw==='back'?midScr(b,'back',350,320):midScr(b,'front',350,440);bub(bt.x,bt.y,2,10);}
    }
    function drawMidBeam(c,b,e,pc,w,h){
        var B=b.beam,o=midScr(b,'front',350,328),L=Math.hypot(w,h)*1.4,ex=o.x+Math.cos(B.a)*L,ey=o.y+Math.sin(B.a)*L;
        c.save();c.globalCompositeOperation='lighter';c.lineCap='round';
        if(B.t<B.ch){c.strokeStyle='rgba(120,240,255,'+(.25+.35*Math.sin(B.t*.6))+')';c.lineWidth=2;c.setLineDash([12,10]);c.beginPath();c.moveTo(o.x,o.y);c.lineTo(ex,ey);c.stroke();c.setLineDash([]);   //조준선
            var cg=c.createRadialGradient(o.x,o.y,0,o.x,o.y,o.sc*90*(B.t/B.ch));cg.addColorStop(0,'rgba(240,255,255,.9)');cg.addColorStop(1,'rgba(60,200,255,0)');c.fillStyle=cg;c.beginPath();c.arc(o.x,o.y,o.sc*90*(B.t/B.ch)+2,0,6.2832);c.fill();}
        else{var k=B.t-B.ch,fade=Math.min(1,(B.dur-k)/12),bw=(o.sc*95+10)*(1+.12*Math.sin(k*.8))*fade;
            [[bw*2.2,'60,170,255',.25],[bw,'120,230,255',.6],[bw*.4,'240,255,255',.95]].forEach(function(q){c.strokeStyle='rgba('+q[1]+','+(q[2]*fade)+')';c.lineWidth=Math.max(1,q[0]);c.beginPath();c.moveTo(o.x,o.y);c.lineTo(ex,ey);c.stroke();});
            if(k%4===0)bub(o.x+Math.cos(B.a)*rnd(40,400),o.y+Math.sin(B.a)*rnd(40,400),2,bw*.4);
            if(segD(pc.x,pc.y,o.x,o.y,ex,ey)<bw*.45+playerWidth*.22&&K.canHitPlayer()&&lhit(b,'beam'+B.n)){hurt(e,1);popText.push({x:pc.x,y:pc.y-80,text:'BEAM HIT!  -2',t:0,col:'#7ae8ff'});camKick=Math.max(camKick||0,1.4);shakeUntil=Math.max(shakeUntil||0,gameTime+30);try{gdVibrate([120,40,200]);}catch(err){}}}
        c.restore();
    }
    var MID_BOOM=140;
    function midDeath(b,e,c,w,h){   //게이지를 다 쓰면 폭발하지 않고 연기를 뿜으며 뒤돌아 멀리 도망감 (나중에 다시 등장)
        var d=++b.dying;
        if(d===1||once(b,'start')){if(b.ph==='under'||b.ph==='over'){b.z=Math.max(3.2,(b.zb||4)+2);b.y=.03;b.uy=0;}b.ph='flee';b.beam=null;b.salvo=null;b.turn=null;b.vb=null;b.ciws=null;eBullets=[];eLasers=[];torpLaunch(.2);
            var hz0=b.hz;if(hz0){var bx=hz0.x,by=hz0.y-hz0.h*.5,br=Math.max(60,hz0.w*1.4);K.flash(bx,by,.7,PAL.flash);K.plasma(bx,by,br,60,PAL);K.ring(bx,by,br*2,14,PAL.o,24);K.bits(bx,by,30,br*.06,PAL,14);K.embers(bx,by,br*.5,40,'255,170,90',1.4);bub(bx,by,50,br*.5,true);camKick=Math.max(camKick||0,1.6);shakeUntil=Math.max(shakeUntil||0,gameTime+40);K.sfx(true);}   //관제탑 폭파
            popText.push({x:w/2,y:h*.26,text:'BRIDGE DESTROYED!',t:0,col:'#ff6a4a'});popText.push({x:w/2,y:h*.34,text:'LEVIATHAN RETREATING!',t:0,col:'#ffb04a'});gdCaption(FEM?'관제탑 파괴! 도망친다... 다시 올 거야.':'관제탑 파괴. 적 잠수함 이탈 - 다시 나타날 것이다.');}
        if(d<70){b.view='front';var sh=2.2*(1-d/70);b.jx=rnd(-sh,sh);b.jy=rnd(-sh,sh)*.5;}   //피격 충격에 흔들림
        else{b.jx=b.jy=0;if(d===70)b.turn={from:b.view,to:'side',k:0,sp:80};else if(d===150)b.turn={from:'side',to:'back',k:0,sp:80};if(b.turn){b.turn.k+=1/b.turn.sp;if(b.turn.k>=1){b.view=b.turn.to;b.turn=null;}}   /*물러나면서 천천히 옆 -> 뒤로 돌아섬 (갑자기 그림이 바뀌지 않게)*/
            var k=Math.min(1,Math.max(0,(d-90)/160));b.z+=.03+.22*k*k;b.y+=(.25-b.y)*.01;b.x+=(0-b.x)*.01;}   //점점 빨라지며 멀리 달아남
        var pp=at(b.z,b.x,b.y),half=pp.s*3;
        if(d%4===0){var sx=pp.x+rnd(-1,1)*half*.5,sy=pp.y+rnd(-.4,.2)*half*.3;bub(sx,sy,3,half*.15,true);if(d%12===0)K.embers(sx,sy,half*.12,3,'255,150,70',1);}   //파손 부위에서 기포·불티
        var SP={front:[350,99],side:[712,96],back:[350,120]}[midView(b)],sp2=midScr(b,midView(b),SP[0],SP[1]);if(d%3===0){K.embers(sp2.x,sp2.y,Math.max(8,sp2.sc*40),2,'255,140,60',1.2);bub(sp2.x,sp2.y,2,sp2.sc*30,true);}if(d%9===0)K.pop(sp2.x+rnd(-1,1)*sp2.sc*30,sp2.y,Math.max(6,sp2.sc*24),PAL,false);   //부서진 관제탑에서 계속 불꽃·연기
        if(d%26===5&&d<110){var hx=pp.x+rnd(-1,1)*half*.6,hy=pp.y+rnd(-.2,.2)*half*.3;K.pop(hx,hy,half*rnd(.06,.1),PAL,false);}
        if(d>110&&d%3===0)bub(pp.x+rnd(-.2,.2)*half,pp.y,4,half*.2);   //추진 기포
        c.save();c.globalAlpha=Math.max(0,Math.min(1,(34-b.z)/8));drawMid(c,b);c.restore();
        if(d===111){humSet(0);passBy(.3,5);}
        if(b.z>34||d>520){e.enemyy=null;e.gdRect=null;mid=null;humSet(0);if(!guest())s6After=gameTime+90;}
    }

    // ================= 최종 보스: ABYSS KRAKEN (거대 생체 기계 크라켄: 갑각 팔 네 개 + 촉수) =================
    var BS=null,BB={w:520,h:760},WG={w:300,h:720,px:120,py:40};
    //창 다리 축 (몸 그림 좌표) / 각도(오른쪽 기준, 0 = 아래, + = 바깥으로): 웅크림(위로 접어 올려 몸을 고치처럼 감쌈) / 펼침(거미처럼 버티고 섬)
    var WPIV=[{x:200,y:470,c:-2.72,o:1.05},{x:226,y:520,c:-2.3,o:.5}];
    var HEADS=[[206,98],[314,98]],EYE=[[194,105],[218,105],[206,84],[302,105],[326,105],[314,84]],ECOL=['255,40,40','255,170,30','190,90,255','40,210,255','90,255,120','255,70,210'],LEGS=.8,HT0=70;   //두 눈 = 레이저 발사구, 창 다리 크기 비율
    //기계 크라켄 공통 색: 검보랏빛 강철 + 날 선 모서리 반사 + 붉은 발광
    var KC={DK:'#09080c',LO:'#1b1922',MID:'#3a3646',HI:'#9890aa',ED:'#d4cce4',RED:'#8a1622'};
    function kPlate(x,pts,lw){var minY=1e9,maxY=-1e9,minX=1e9,maxX=-1e9;for(var i=0;i<pts.length;i+=2){minX=Math.min(minX,pts[i]);maxX=Math.max(maxX,pts[i]);minY=Math.min(minY,pts[i+1]);maxY=Math.max(maxY,pts[i+1]);}
        var g=x.createLinearGradient(minX,minY,maxX,maxY);g.addColorStop(0,KC.HI);g.addColorStop(.3,KC.MID);g.addColorStop(.75,KC.LO);g.addColorStop(1,KC.DK);
        x.beginPath();x.moveTo(pts[0],pts[1]);for(i=2;i<pts.length;i+=2)x.lineTo(pts[i],pts[i+1]);x.closePath();x.fillStyle=g;x.fill();x.strokeStyle=KC.DK;x.lineWidth=lw||2.5;x.lineJoin='miter';x.stroke();
        x.strokeStyle='rgba(212,204,228,.55)';x.lineWidth=1.6;x.beginPath();x.moveTo(pts[0],pts[1]);x.lineTo(pts[2],pts[3]);x.stroke();}   //윗모서리 반사
    function kBolts(x,pts){x.fillStyle='#b8b0c8';for(var i=0;i<pts.length;i+=2){x.beginPath();x.arc(pts[i],pts[i+1],2.2,0,6.2832);x.fill();}}
    function kPiston(x,x0,y0,x1,y1,w){var a=Math.atan2(y1-y0,x1-x0),L=Math.hypot(x1-x0,y1-y0);x.save();x.translate(x0,y0);x.rotate(a);x.fillStyle=KC.LO;x.fillRect(0,-w,L*.55,w*2);x.strokeStyle=KC.DK;x.lineWidth=1.5;x.strokeRect(0,-w,L*.55,w*2);
        var g=x.createLinearGradient(0,-w*.6,0,w*.6);g.addColorStop(0,'#e8e4f0');g.addColorStop(.5,'#8a8498');g.addColorStop(1,'#3a3644');x.fillStyle=g;x.fillRect(L*.5,-w*.55,L*.5,w*1.1);x.restore();}
    function buildBoss(){
        BS={};var c=cv(BB.w,BB.h+HT0),x=c.getContext('2d'),k;x.translate(0,HT0);
        function P(pts,lw){kPlate(x,pts,lw);}
        function M(pts){var o=[];for(var i=0;i<pts.length;i+=2)o.push(BB.w-pts[i],pts[i+1]);return o;}
        function B(pts){P(pts);P(M(pts));}
        //아랫몸 허브: 다리가 돋는 거대한 기계 고리 + 겹친 치마 장갑 + 붉은 배기구
        x.fillStyle=KC.DK;x.beginPath();x.arc(260,500,112,0,6.2832);x.fill();
        var rg=x.createRadialGradient(240,470,10,260,500,110);rg.addColorStop(0,KC.HI);rg.addColorStop(.5,KC.MID);rg.addColorStop(1,KC.LO);x.fillStyle=rg;x.beginPath();x.arc(260,500,100,0,6.2832);x.fill();
        x.strokeStyle=KC.DK;x.lineWidth=4;for(k=0;k<16;k++){var a=k/16*6.2832;x.beginPath();x.moveTo(260+Math.cos(a)*62,500+Math.sin(a)*62);x.lineTo(260+Math.cos(a)*100,500+Math.sin(a)*100);x.stroke();}   //터빈 갈비
        x.fillStyle=KC.DK;x.beginPath();x.arc(260,500,56,0,6.2832);x.fill();x.fillStyle=KC.RED;x.beginPath();x.arc(260,500,30,0,6.2832);x.fill();   //붉은 동력로
        B([200,560,250,572,244,660,222,700,196,640]);B([150,540,198,558,186,640,150,610]);   //아래 치마 장갑(뾰족)
        //몸통: V자로 겹친 가슴 장갑 + 드러난 기계 갈비(피스톤) + 잘록한 허리
        P([200,330,320,330,330,410,190,410]);
        for(k=0;k<4;k++){kPiston(x,206+k*4,340+k*18,252,350+k*18,4);kPiston(x,314-k*4,340+k*18,268,350+k*18,4);}   //배 피스톤
        x.fillStyle=KC.DK;x.fillRect(248,334,24,74);x.strokeStyle='#6a6478';x.lineWidth=2;for(k=0;k<6;k++){x.beginPath();x.moveTo(250,340+k*12);x.lineTo(270,340+k*12);x.stroke();}   //척추 케이블
        B([150,170,258,182,258,262,214,330,170,300,140,230]);   //가슴 왼판 (V)
        B([182,190,250,198,248,248,214,300,184,272]);
        x.fillStyle=KC.DK;x.beginPath();x.moveTo(236,230);x.lineTo(284,230);x.lineTo(276,292);x.lineTo(260,306);x.lineTo(244,292);x.closePath();x.fill();
        x.fillStyle=KC.RED;x.beginPath();x.moveTo(246,240);x.lineTo(274,240);x.lineTo(268,286);x.lineTo(260,294);x.lineTo(252,286);x.closePath();x.fill();   //가슴 노심
        kBolts(x,[160,200,176,240,188,288,360,200,344,240,332,288]);
        //가슴의 괴물 얼굴: 성난 V자 눈썹 장갑 + 붉게 타는 눈구멍 + 쇠 송곳니가 늘어선 벌어진 아가리
        P([204,206,258,214,260,236,214,226]);P([316,206,262,214,260,236,306,226]);   //눈썹 장갑 (가운데로 깊게 꺾임)
        x.fillStyle='#030204';x.beginPath();x.moveTo(218,232);x.lineTo(252,240);x.lineTo(246,254);x.lineTo(222,246);x.closePath();x.fill();x.beginPath();x.moveTo(302,232);x.lineTo(268,240);x.lineTo(274,254);x.lineTo(298,246);x.closePath();x.fill();   //눈구멍
        P([210,248,226,250,234,276,212,268]);P([310,248,294,250,286,276,308,268]);   //광대 장갑
        P([254,240,266,240,264,262,256,262]);   //콧등
        x.fillStyle='#060304';x.beginPath();x.moveTo(222,266);x.lineTo(298,266);x.lineTo(290,312);x.lineTo(260,330);x.lineTo(230,312);x.closePath();x.fill();   //벌어진 아가리
        x.fillStyle='#d8d0e0';for(k=0;k<7;k++){var fx=226+k*11.3,fl=k===1||k===5?22:12;x.beginPath();x.moveTo(fx-4,266);x.lineTo(fx+4,266);x.lineTo(fx,266+fl);x.closePath();x.fill();}   //윗송곳니
        for(k=0;k<5;k++){var lx=236+k*12,ll=k===0||k===4?16:10;x.beginPath();x.moveTo(lx-4,314+Math.abs(k-2)*3);x.lineTo(lx+4,314+Math.abs(k-2)*3);x.lineTo(lx,314+Math.abs(k-2)*3-ll);x.closePath();x.fill();}   //아랫송곳니
        P([226,312,260,330,294,312,290,332,260,348,230,332]);   //아래턱 장갑
        //팔 네 개: 각진 장갑 팔뚝 + 피스톤 + 칼날 손가락
        [[150,196,70,262,40,340],[176,280,96,320,66,396]].forEach(function(q){[1,-1].forEach(function(s){function X(v){return s>0?v:BB.w-v;}
            kPiston(x,X(q[0]),q[1],X(q[2]),q[3],7);
            P(s>0?[q[2]-18,q[3]-14,q[2]+16,q[3]-10,q[4]+14,q[5]-6,q[4]-14,q[5]-2]:M([q[2]-18,q[3]-14,q[2]+16,q[3]-10,q[4]+14,q[5]-6,q[4]-14,q[5]-2]));   //팔뚝 장갑
            x.fillStyle=KC.DK;x.beginPath();x.arc(X(q[2]),q[3],10,0,6.2832);x.fill();x.fillStyle='#6a6478';x.beginPath();x.arc(X(q[2]),q[3],4,0,6.2832);x.fill();   //팔꿈치 관절
            for(var f=-1;f<=1;f++){var fx=X(q[4]+f*9),fy=q[5];x.fillStyle='#c8c0d8';x.beginPath();x.moveTo(fx-4,fy);x.lineTo(fx+4,fy);x.lineTo(fx+s*-(4+f*6),fy+38-Math.abs(f)*8);x.closePath();x.fill();x.strokeStyle=KC.DK;x.lineWidth=1.5;x.stroke();}});});   //칼날 손가락
        //어깨: 세 겹 각진 견갑 + 뿔 + 붉은 테
        [0,1].forEach(function(i){var s=i?-1:1;function X(v){return i?BB.w-v:v;}
            P([X(96),180,X(150),126,X(210),150,X(206),208,X(130),224]);P([X(80),206,X(140),168,X(192),192,X(180),246,X(104),250]);P([X(86),232,X(150),212,X(186),232,X(168),276,X(110),270]);
            x.fillStyle=KC.RED;x.beginPath();x.moveTo(X(104),250);x.lineTo(X(180),246);x.lineTo(X(178),252);x.lineTo(X(106),256);x.closePath();x.fill();
            P([X(124),136,X(138),70,X(150),130]);P([X(150),130,X(176),84,X(180),142]);   //어깨 뿔
            kBolts(x,[X(120),196,X(160),182,X(130),236]);});
        //가운데 길고 큰 뿔: 두 목 사이에서 하늘로 솟은 마디진 강철 뿔 + 붉은 날 + 옆 가시
        P([236,190,284,190,276,120,268,40,262,-62,256,-62,250,40,244,120]);
        for(k=0;k<6;k++){var hy0=176-k*36,hw=22-k*3.2;x.strokeStyle=KC.DK;x.lineWidth=2.5;x.beginPath();x.moveTo(260-hw,hy0);x.lineTo(260,hy0-8);x.lineTo(260+hw,hy0);x.stroke();}   //뿔 마디
        x.strokeStyle='rgba(255,60,50,.9)';x.lineWidth=2.5;x.beginPath();x.moveTo(260,180);x.lineTo(259,-56);x.stroke();
        [[-1,130,22],[1,96,20],[-1,60,16],[1,24,14]].forEach(function(q){P([260+q[0]*14,q[1],260+q[0]*(14+q[2]),q[1]-q[2]*1.3,260+q[0]*12,q[1]-10]);});   //옆 가시
        //머리 둘: 각자 목(케이블+피스톤) 위에 작고 날카로운 투구 머리, 눈 셋(이마 하나 + 아래 둘), 아래턱 갈고리, 짧은 촉수 수염
        HEADS.forEach(function(H0,hi){var cx=H0[0],cy=H0[1],sg=hi?1:-1;
            x.strokeStyle='#2a2632';x.lineWidth=7;x.lineCap='round';for(k=-1;k<=1;k++){x.beginPath();x.moveTo(cx-sg*18+k*9,184);x.quadraticCurveTo(cx-sg*8+k*10,160,cx+k*7,cy+26);x.stroke();}
            kPiston(x,cx-sg*30,186,cx-sg*6,cy+26,4);
            [[-.9,34],[-.35,44],[.25,38]].forEach(function(q){var a=-1.5708+sg*(.35+q[0]*.5),bx=cx+sg*4,by=cy-24;P([bx-5,by,bx+Math.cos(a)*q[1],by+Math.sin(a)*q[1],bx+6,by+3]);});   //뒤로 넘긴 칼날 볏
            P([cx-22,cy-28,cx+22,cy-28,cx+30,cy-6,cx+24,cy+18,cx+12,cy+30,cx-12,cy+30,cx-24,cy+18,cx-30,cy-6]);   //투구
            P([cx-28,cy-4,cx,cy+2,cx+28,cy-4,cx+24,cy+8,cx,cy+12,cx-24,cy+8]);   //눈썹 차양
            P([cx-30,cy+8,cx-18,cy+16,cx-20,cy+42,cx-28,cy+52,cx-34,cy+28]);P([cx+30,cy+8,cx+18,cy+16,cx+20,cy+42,cx+28,cy+52,cx+34,cy+28]);   //턱 갈고리
            x.fillStyle='#030204';[[-12,7],[12,7],[0,-14]].forEach(function(o,j){var ex=cx+o[0],ey=cy+o[1],r=j===2?7:6;x.beginPath();x.moveTo(ex-r*1.4,ey);x.lineTo(ex,ey-r*.8);x.lineTo(ex+r*1.4,ey);x.lineTo(ex,ey+r*.8);x.closePath();x.fill();});   //눈구멍 셋
            x.fillStyle='#050407';x.fillRect(cx-10,cy+18,20,10);x.strokeStyle='#8a8498';x.lineWidth=1.5;for(k=0;k<4;k++){x.beginPath();x.moveTo(cx-7+k*4.7,cy+19);x.lineTo(cx-7+k*4.7,cy+27);x.stroke();}   //그릴 입
            for(k=0;k<4;k++){var tx=cx-9+k*6,tl=20+(k===1||k===2?14:4),dir=(k-1.5)*.2;for(var sgm=0;sgm<4;sgm++){var t0=sgm/4,t1=(sgm+1)/4;x.strokeStyle=KC.DK;x.lineWidth=5-sgm;x.beginPath();x.moveTo(tx+Math.sin(dir+t0)*tl*.4*t0,cy+29+tl*t0);x.lineTo(tx+Math.sin(dir+t1)*tl*.4*t1,cy+29+tl*t1);x.stroke();x.strokeStyle=sgm%2?'#4a4656':'#7a7488';x.lineWidth=3-sgm*.5;x.stroke();}}
            kBolts(x,[cx-20,cy-20,cx+20,cy-20]);});
        x.globalCompositeOperation='source-atop';var sg2=x.createLinearGradient(0,0,0,BB.h);sg2.addColorStop(0,'rgba(220,210,240,.06)');sg2.addColorStop(.7,'rgba(0,0,0,0)');sg2.addColorStop(1,'rgba(0,0,4,.45)');x.fillStyle=sg2;x.fillRect(0,0,BB.w,BB.h);x.globalCompositeOperation='source-over';
        BS.body=c;
        //붉은 발광 (동력로·가슴 노심·어깨 테·배기)
        var G=cv(BB.w,BB.h+HT0),g2=G.getContext('2d');g2.translate(0,HT0);var gg=g2.createRadialGradient(260,500,0,260,500,60);gg.addColorStop(0,'rgba(255,220,200,1)');gg.addColorStop(.4,'rgba(255,40,40,.9)');gg.addColorStop(1,'rgba(255,0,0,0)');g2.fillStyle=gg;g2.fillRect(190,430,140,140);
        gg=g2.createRadialGradient(260,296,0,260,296,40);gg.addColorStop(0,'rgba(255,200,160,1)');gg.addColorStop(.5,'rgba(255,40,30,.85)');gg.addColorStop(1,'rgba(255,0,0,0)');g2.fillStyle=gg;g2.fillRect(210,250,100,100);[[236,244],[284,244]].forEach(function(q){var eg=g2.createRadialGradient(q[0],q[1],0,q[0],q[1],20);eg.addColorStop(0,'rgba(255,235,220,1)');eg.addColorStop(.35,'rgba(255,30,30,.95)');eg.addColorStop(1,'rgba(255,0,0,0)');g2.fillStyle=eg;g2.fillRect(q[0]-20,q[1]-20,40,40);});
        g2.fillStyle='rgba(255,60,50,.9)';g2.fillRect(104,248,76,4);g2.fillRect(BB.w-180,248,76,4);BS.glow=G;
        //---- 창 다리: 각진 넓적다리 블록 + 피스톤 -> 볼트 박힌 무릎 허브 -> 겹친 판으로 된 긴 창날 (바깥쪽 = +x)
        c=cv(WG.w,WG.h);x=c.getContext('2d');
        kPlate(x,[70,30,170,24,236,232,190,300,142,290]);kPlate(x,[96,60,160,56,210,210,170,250]);
        kPiston(x,110,70,206,260,8);
        x.fillStyle=KC.DK;x.beginPath();x.arc(200,300,40,0,6.2832);x.fill();var kg=x.createRadialGradient(190,290,4,200,300,34);kg.addColorStop(0,KC.HI);kg.addColorStop(1,KC.LO);x.fillStyle=kg;x.beginPath();x.arc(200,300,34,0,6.2832);x.fill();
        x.fillStyle=KC.RED;x.beginPath();x.arc(200,300,12,0,6.2832);x.fill();kBolts(x,[200,272,224,288,224,314,200,328,176,314,176,288]);   //무릎 허브
        kPlate(x,[176,318,236,330,214,470,150,456]);kPlate(x,[154,458,214,472,186,600,140,580]);kPlate(x,[142,582,186,602,140,716,132,640]);   //창날 세 겹
        x.strokeStyle='rgba(255,60,50,.85)';x.lineWidth=3;x.beginPath();x.moveTo(230,336);x.lineTo(208,470);x.lineTo(182,600);x.lineTo(142,708);x.stroke();   //붉은 날 선
        for(k=0;k<8;k++){var t3=k/8,sx=228-t3*84,sy=350+t3*330;kPlate(x,[sx,sy,sx+20-t3*10,sy-6,sx+2,sy+16]);}   //바깥 톱니
        kPlate(x,[176,40,214,2,206,60]);kPlate(x,[204,110,246,84,226,150]);   //넓적다리 뿔
        BS.wing=c;
    }
    //등에서 솟아 휘감기는 기계 촉수: 척추처럼 이어진 금속 마디 + 끝의 붉은 칼날 갈고리
    var TENT=[[196,180,-2.0],[324,180,-1.14],[206,236,-2.6],[314,236,-.54],[226,420,-2.9],[294,420,-.24]];
    var TIPS=[];
    //---- 원거리 촉수 레이저: 멀리 물러나 있을 때 촉수 끝 초록 불빛에서 가는 레이저를 마구 쏨 (충전: 끝이 초록으로 커지며 조준선 -> 발사: 가는 초록 레이저)
    var TL_CH=22,TL_FI=12;
    function tipLaserSpawn(b,pc){if(guest())return;b.tl=b.tl||[];if(b.tl.length>=(b.rage?7:5))return;var cand=[];TIPS.forEach(function(t,i){if(t&&t.x>-20&&t.x<W()+20&&t.y>-20&&t.y<H()*.8&&!b.tl.some(function(L){return L.i===i;}))cand.push(i);});if(!cand.length)return;
        var i=cand[Math.floor(Math.random()*cand.length)],t=TIPS[i];b.tln=(b.tln||0)+1;b.tl.push({i:i,t:0,a:angTo(t.x,t.y,pc.x,pc.y)+rnd(-.06,.06),n:b.tln});}
    function tipLaserUpd(b,e,pc,w,h,c){if(!b.tl||!b.tl.length)return;c.save();c.lineCap='round';
        for(var j=b.tl.length-1;j>=0;j--){var L=b.tl[j];L.t++;var t=TIPS[L.i];if(!t||L.t>TL_CH+TL_FI){b.tl.splice(j,1);continue;}
            if(L.t<TL_CH-6)L.a+=wrapA(angTo(t.x,t.y,pc.x,pc.y)-L.a)*.08;   //충전 초반엔 플레이어를 따라 조준
            var ex=t.x+Math.cos(L.a)*1800,ey=t.y+Math.sin(L.a)*1800;c.globalCompositeOperation='lighter';
            if(L.t<TL_CH){var k=L.t/TL_CH,r=4+10*k,g=c.createRadialGradient(t.x,t.y,0,t.x,t.y,r*2.2);g.addColorStop(0,'rgba(230,255,220,'+(.5+.5*k)+')');g.addColorStop(.35,'rgba(110,255,110,'+(.6*k+.2)+')');g.addColorStop(1,'rgba(30,255,80,0)');c.fillStyle=g;c.beginPath();c.arc(t.x,t.y,r*2.2,0,6.2832);c.fill();
                c.strokeStyle='rgba(120,255,140,'+(.12+.25*k)+')';c.lineWidth=1;c.setLineDash([6,8]);c.beginPath();c.moveTo(t.x,t.y);c.lineTo(ex,ey);c.stroke();c.setLineDash([]);
                if(L.t===TL_CH-1){try{gdEnemySfx('laser');}catch(err){}}}
            else{var f=(L.t-TL_CH)/TL_FI,al=f<.2?f/.2:1-(f-.2)/.8;
                c.strokeStyle='rgba(60,255,110,'+(.45*al)+')';c.lineWidth=9;c.beginPath();c.moveTo(t.x,t.y);c.lineTo(ex,ey);c.stroke();
                c.strokeStyle='rgba(170,255,170,'+(.85*al)+')';c.lineWidth=3.5;c.stroke();c.strokeStyle='rgba(255,255,255,'+al+')';c.lineWidth=1.3;c.stroke();
                var gt=c.createRadialGradient(t.x,t.y,0,t.x,t.y,16);gt.addColorStop(0,'rgba(240,255,235,'+al+')');gt.addColorStop(1,'rgba(40,255,90,0)');c.fillStyle=gt;c.beginPath();c.arc(t.x,t.y,16,0,6.2832);c.fill();
                if(segD(pc.x,pc.y,t.x,t.y,ex,ey)<5+playerWidth*.16&&K.canHitPlayer()&&lhit(b,'tl'+L.n)){halfHurt(e,pc,'LASER HIT!','#8aff9a');burst(pc.x,pc.y,'140,255,150',14);camKick=Math.max(camKick||0,.6);}}}
        c.restore();}
    function tentacles(c,b,a){var S=b.sz*H(),w=W(),h=H();c.save();c.globalAlpha=a;
        TENT.forEach(function(q,i){var o=bossPt(b,q[0],q[1]),ang=q[2],n=30,seg=S*.05,px=o.x,py=o.y,w0=S*.05,pts=[],cu=(q[2]<-1.57?-1:1);
            for(var k=0;k<n;k++){ang+=Math.sin(b.t*.025+i*2.1+k*.22)*.08+cu*.05*Math.pow(k/n,1.5)*2.2;px+=Math.cos(ang)*seg;py+=Math.sin(ang)*seg;pts.push([px,py,ang]);}
            //던지는 공격 중이면 목표 지점까지 휘어지며 뻗음
            var L=lashOf(b,i),ex=L?lashExt(L):0;
            if(ex>0){var tx=L.tx*w,ty=L.ty*h,mx=(o.x+tx)/2,my=(o.y+ty)/2,dd=Math.hypot(tx-o.x,ty-o.y),nx=-(ty-o.y)/(dd||1),ny=(tx-o.x)/(dd||1),cx2=mx+nx*dd*.28*cu,cy2=my+ny*dd*.28*cu;
                for(k=0;k<n;k++){var u=(k+1)/n,sx=(1-u)*(1-u)*o.x+2*(1-u)*u*cx2+u*u*tx,sy=(1-u)*(1-u)*o.y+2*(1-u)*u*cy2+u*u*ty;pts[k][0]+=(sx-pts[k][0])*ex;pts[k][1]+=(sy-pts[k][1])*ex;}}
            for(k=0;k<n;k++){var pv=k?pts[k-1]:[o.x,o.y];pts[k][2]=Math.atan2(pts[k][1]-pv[1],pts[k][0]-pv[0]);pts[k][3]=Math.hypot(pts[k][0]-pv[0],pts[k][1]-pv[1]);}
            for(k=n-1;k>=0;k--){var p=pts[k],sl=Math.max(seg,p[3]),ww=Math.max(2,w0*Math.pow(1-k/n,.6));c.save();c.translate(p[0]-Math.cos(p[2])*sl*.5,p[1]-Math.sin(p[2])*sl*.5);c.rotate(p[2]);
                c.fillStyle=KC.DK;c.fillRect(-sl*.62,-ww*.62,sl*1.24,ww*1.24);var g=c.createLinearGradient(0,-ww*.5,0,ww*.5);g.addColorStop(0,KC.HI);g.addColorStop(.45,KC.MID);g.addColorStop(1,KC.DK);c.fillStyle=g;c.fillRect(-sl*.5,-ww*.5,sl,ww);   //금속 마디
                if(k%2===0&&ww>5){c.fillStyle=KC.MID;c.beginPath();c.moveTo(-sl*.2,-ww*.5);c.lineTo(sl*.1,-ww*.95);c.lineTo(sl*.25,-ww*.5);c.closePath();c.fill();}   //등 가시
                c.fillStyle='rgba(255,50,50,'+(ex>0?.9:(.35+.35*Math.sin(b.t*.1-k*.4)))+')';c.fillRect(-sl*.08,-ww*.12,sl*.16,ww*.24);c.restore();}   //마디를 타고 흐르는 붉은 빛
            var e1=pts[n-1],ta=e1[2],hk=S*(ex>0?.1:.07);TIPS[i]={x:e1[0],y:e1[1]};   /*촉수 끝 위치 기록 (원거리 레이저 발사 지점)*/c.fillStyle='#c8c0d8';c.beginPath();c.moveTo(e1[0],e1[1]);c.lineTo(e1[0]+Math.cos(ta+cu*1.1)*hk,e1[1]+Math.sin(ta+cu*1.1)*hk);c.lineTo(e1[0]+Math.cos(ta)*hk*.45,e1[1]+Math.sin(ta)*hk*.45);c.closePath();c.fill();c.strokeStyle=KC.DK;c.lineWidth=1.5;c.stroke();   //칼날 갈고리
            if(L){var gp=.75+.25*Math.sin(b.t*.5),tr=S*(ex>0?.2:.15);c.save();c.globalCompositeOperation='lighter';   //(공격 중) 촉수 끝이 초록빛으로 번쩍 - 잘 보여서 피하기 쉽게
                for(k=Math.max(0,n-9);k<n;k++){var f=(k-(n-9))/9,pq=pts[k],rq=S*(.035+.06*f);var gq=c.createRadialGradient(pq[0],pq[1],0,pq[0],pq[1],rq);gq.addColorStop(0,'rgba(120,255,120,'+(.55*f*gp)+')');gq.addColorStop(1,'rgba(40,255,90,0)');c.fillStyle=gq;c.beginPath();c.arc(pq[0],pq[1],rq,0,6.2832);c.fill();}
                var gt=c.createRadialGradient(e1[0],e1[1],0,e1[0],e1[1],tr);gt.addColorStop(0,'rgba(230,255,220,'+gp+')');gt.addColorStop(.25,'rgba(110,255,110,'+(.85*gp)+')');gt.addColorStop(1,'rgba(30,255,80,0)');c.fillStyle=gt;c.beginPath();c.arc(e1[0],e1[1],tr,0,6.2832);c.fill();
                c.strokeStyle='rgba(150,255,140,'+(.6*gp)+')';c.lineWidth=2;c.beginPath();c.arc(e1[0],e1[1],tr*.55,0,6.2832);c.stroke();c.restore();}
            });
        c.restore();}
    //---- 촉수 던지기 (철퇴처럼): 예고 표식 -> 순식간에 뻗어 내리꽂음 -> 충격파 -> 거둬들임
    var L_CH=30,L_ST=7,L_HD=22,L_RT=20;
    function lashOf(b,i){if(!b.lash)return null;for(var j=0;j<b.lash.length;j++)if(b.lash[j].i===i&&b.lash[j].t>=0)return b.lash[j];return null;}
    function lashExt(L){var t=L.t;if(t<L_CH)return 0;if(t<L_CH+L_ST)return ease((t-L_CH)/L_ST);if(t<L_CH+L_ST+L_HD)return 1;return Math.max(0,1-(t-L_CH-L_ST-L_HD)/L_RT);}
    function lashStart(b,cnt,pc,w,h){if(guest())return;b.lash=b.lash||[];var used={};b.lash.forEach(function(L){used[L.i]=1;});var free=[];for(var i=0;i<TENT.length;i++)if(!used[i])free.push(i);
        for(var j=0;j<cnt&&free.length;j++){var ii=free.splice(Math.floor(Math.random()*free.length),1)[0],aim=j===0||Math.random()<.4,tx=aim?pc.x/w:rnd(.12,.88),ty=aim?pc.y/h:rnd(.45,.92);b.ln=(b.ln||0)+1;
            b.lash.push({i:ii,t:-j*Math.round(rnd(8,20)),tx:Math.max(.06,Math.min(.94,tx+(aim?rnd(-.04,.04):0))),ty:Math.max(.3,Math.min(.95,ty)),n:b.ln});}}
    function lashParry(b,e,L,pc,tx,ty){var mx=(pc.x+tx)/2,my=(pc.y+ty)/2-20;try{if(GDAudio.clang)GDAudio.clang();}catch(err){}thud(.3);
        burst(mx,my,'255,245,210',30);burst(mx,my,'120,255,140',18);K.ring(mx,my,60,5,'140,255,160',16);camKick=Math.max(camKick||0,.9);try{clashFx.push({x:mx,y:my,t:0});}catch(err){}
        popText.push({x:mx,y:my-40,text:'PARRY!',t:0,col:'#9fffb0'});damageEnemy(e,40);}   /*(체력 회복 없음 - 회복은 집게 받아치기만)*/
    function halfHurt(e,pc,txt,col){   //반 칸 피해: 처음 맞으면 반 칸만 깎이고(게이지 ◧), 한 번 더 맞으면 한 칸이 깎임
        if(!K.canHitPlayer())return;if(window.gdHalfHit){window.gdHalfHit=0;hurt(e,0);}else{window.gdHalfHit=1;playerInvulUntil=Math.max(playerInvulUntil||0,gameTime+45);shakeUntil=Math.max(shakeUntil||0,gameTime+8);try{gdVibrate([60]);}catch(err){}try{snd(window.crash02_sound);}catch(err){}}
        popText.push({x:pc.x,y:pc.y-80,text:txt+'  -0.5',t:0,col:col});}
    function lashUpdate(b,e,pc,w,h,c){if(!b.lash||!b.lash.length)return;var S=b.sz*h;
        for(var j=b.lash.length-1;j>=0;j--){var L=b.lash[j];L.t++;if(L.t<0)continue;var tx=L.tx*w,ty=L.ty*h;
            if(!PL(L)&&L.t>=L_CH-14&&L.t<L_CH+L_ST+L_HD&&typeof lastSlash!=='undefined'&&gameTime-lastSlash<=3&&Math.hypot(pc.x-tx,pc.y-ty)<S*.14+playerWidth*.3+70){   //(받아치기) 촉수가 날아올 때 칼을 휘두르면 튕겨내고 체력 +1
                LOC[LK(L)]=1;L.par=1;lashParry(b,e,L,pc,tx,ty);if(L.t<L_CH+L_ST)L.t=L_CH+L_ST+L_HD;continue;}
            if(L.t<L_CH){var k=L.t/L_CH,rr=S*.16*(1.3-k*.5);c.save();c.globalCompositeOperation='lighter';c.strokeStyle='rgba(255,50,40,'+(.35+.4*Math.sin(L.t*.6))+')';c.lineWidth=2.5;c.beginPath();c.arc(tx,ty,rr,0,6.2832);c.stroke();c.beginPath();c.moveTo(tx-rr*.5,ty-rr*.5);c.lineTo(tx+rr*.5,ty+rr*.5);c.moveTo(tx+rr*.5,ty-rr*.5);c.lineTo(tx-rr*.5,ty+rr*.5);c.stroke();c.restore();}   //예고 표식
            if(L.t===L_CH)torpLaunch(.1);
            if(L.t>=L_CH+L_ST&&lhit(b,'imp'+LK(L))){K.ring(tx,ty,S*.3,5,'255,120,90',18);bub(tx,ty,14,S*.12,true);burst(tx,ty,'255,140,110',18);camKick=Math.max(camKick||0,.8);shakeUntil=Math.max(shakeUntil||0,gameTime+14);snd(window.crash02_sound);
                if(Math.hypot(pc.x-tx,pc.y-ty)<S*.14+playerWidth*.3&&K.canHitPlayer()){
                    if(PL(L)){}else if(typeof lastSlash!=='undefined'&&gameTime-lastSlash<16){LOC[LK(L)]=1;L.par=1;lashParry(b,e,L,pc,tx,ty);}
                    else if(lhit(b,'ls'+L.n)){hurt(e,1);popText.push({x:pc.x,y:pc.y-80,text:'TENTACLE SLAM!!  -2',t:0,col:'#ff5a4a'});camKick=Math.max(camKick||0,1.3);try{gdVibrate([90,30,140]);}catch(err){}}}}
            if(L.t>L_CH+L_ST+L_HD+L_RT)b.lash.splice(j,1);}}
    //---- 가슴 괴물 아가리의 수중 음파: 부채꼴 파동이 퍼져 나옴 (칼로 베면 사라짐)
    function waveUpd(b,e,pc,w,h,c){if(!b.waves||!b.waves.length)return;var S=b.sz*h,maxR=Math.hypot(w,h);
        c.save();c.globalCompositeOperation='lighter';c.lineCap='round';
        for(var j=b.waves.length-1;j>=0;j--){var V=b.waves[j];
            if(V.cl&&!LOC['K'+V.n]){LOC['K'+V.n]=1;clapBoom(TOUCH?.95:.85);thud(.5);hitBoom(TOUCH?.42:.36,true);snd(window.crash01_sound);camKick=Math.max(camKick||0,1.1);shakeUntil=Math.max(shakeUntil||0,gameTime+12);K.ring(V.x,V.y,S*.9,6,'220,250,255',14);K.ring(V.x,V.y,S*.5,4,'120,220,255',10);burst(V.x,V.y,'220,245,255',16);burst(V.x,V.y,'255,220,160',8);bub(V.x,V.y,10,S*.25);popText.push({x:V.x,y:V.y-30,text:'꽝!!',t:0,col:'#cfefff'});}   /*집게 맞부딪침: 꽝 + 섬광*/
            V.r+=h*.0048*(b.rage?1.15:1)*(V.fs?2.6:1);   /*(더 느리게)*/var band=S*.05+V.r*.04,al=Math.max(0,1-V.r/maxR);
            for(var s=0;s<3;s++){var rr=V.r-s*band*.45;if(rr<=0)continue;c.strokeStyle='rgba('+(s?'120,220,255':'220,250,255')+','+(al*(.7-s*.18)).toFixed(3)+')';c.lineWidth=Math.max(1.5,band*(s?.5:.32));c.beginPath();
                var pen=false;for(var q=0;q<=36;q++){var aa=V.a-V.span+2*V.span*q/36;if(V.gw&&Math.abs(aa-V.a-V.gc)<V.gw){pen=false;continue;}var wob=Math.sin(aa*9+V.r*.05)*band*.15;var px=V.x+Math.cos(aa)*(rr+wob),py=V.y+Math.sin(aa)*(rr+wob);if(pen)c.lineTo(px,py);else{c.moveTo(px,py);pen=true;}}c.stroke();}
            if(V.gw){c.fillStyle='rgba(150,255,170,'+(al*.8).toFixed(3)+')';[-1,1].forEach(function(sg){var ea=V.a+V.gc+sg*V.gw,ex=V.x+Math.cos(ea)*V.r,ey=V.y+Math.sin(ea)*V.r;c.beginPath();c.arc(ex,ey,Math.max(2.5,band*.22),0,6.2832);c.fill();});}   /*틈 양끝 초록 표시*/
            var d=Math.hypot(pc.x-V.x,pc.y-V.y),da=Math.abs(wrapA(Math.atan2(pc.y-V.y,pc.x-V.x)-V.a));
            var inGap=V.gw&&Math.abs(wrapA(Math.atan2(pc.y-V.y,pc.x-V.x)-V.a-V.gc))<V.gw*.92;
            if(da<V.span&&!inGap&&Math.abs(d-V.r)<band*.6+playerWidth*.15&&!V.cut&&!LOC['W'+V.n]){
                if(typeof lastSlash!=='undefined'&&gameTime-lastSlash<12){V.cut=1;LOC['W'+V.n]=1;popText.push({x:pc.x,y:pc.y-90,text:'CUT!',t:0,col:'#9fe8ff'});}
                else if(K.canHitPlayer()&&lhit(b,'wv'+V.n)){hurt(e,0);popText.push({x:pc.x,y:pc.y-80,text:'SONIC WAVE!',t:0,col:'#7ae8ff'});camKick=Math.max(camKick||0,.9);}}
            if(V.r>maxR||V.cut||LOC['W'+V.n])b.waves.splice(j,1);}
        c.restore();}
    function bossPt(b,px,py){var S=b.sz*H(),sc=S/BB.h;return{x:b.u*W()+(px-BB.w/2)*sc+(b.jx||0),y:b.v*H()+(py-BB.h/2)*sc+(b.jy||0),sc:sc};}
    function wingAng(b,i){var p=WPIV[i];return lerp(p.c,p.o,ease(b.wing));}
    function wingTip(b,i,side){var p=WPIV[i],a=wingAng(b,i),piv=bossPt(b,side>0?BB.w-p.x:p.x,p.y),L=(WG.h-WG.py-70)*piv.sc*LEGS;return{x:piv.x+side*Math.sin(a)*L,y:piv.y+Math.cos(a)*L};}
    function bossStart(){
        var e=foeMakeEnemy(35);if(!e)return;K.clearMinions(e);eBullets=[];eLasers=[];gdFinalStage=true;
        var v=V(),gx=v?v.gx/W():.5,gy=v?v.gy/H():.3;
        boss={e:e,t:0,life:14400,maxLife:14400,/*(난이도 -10%) 16000 -> 14400*/u:gx,v:gy,u0:gx,v0:gy,sz:.05,tu:.5,tv:.42,wing:0,mode:'emerge',mt:0,atk:null,at:0,hit:0,dying:0,rage:false,eye:null,en:0,sw:null,swn:0,nAtk:0,guardT:0};
        e.enemyx=0;e.enemyy=0;e.enemyw=10;e.enemyh=10;e.enemy_life=boss.life;
        popText.push({x:W()/2,y:H()*.2,text:'WARNING!!!  ABYSS KRAKEN',t:0,col:'#9fd8ff'});
        gdCaption(FEM?'거대한 크라켄이야…! 갑각 팔로 몸을 감쌀 땐 공격이 안 통해! 팔을 펼 때를 노려! 칼은 막으면 돼!':'최종 보스, 거대 크라켄이다. 갑각 팔로 몸을 감싼 동안은 공격이 통하지 않는다. 팔을 펼칠 때 노려라. 빔 사벨은 검으로 막아라.');
        snd(window.alam_sound);setTimeout(function(){try{alam_sound.pause();}catch(err){}},2400);sonar(.16);
        try{if(window.__finalTrack){if(audio&&audio!==window.__finalTrack&&audio.fadeOut)audio.fadeOut(1);audio=window.__finalTrack;audio.volume=.85;audio.currentTime=0;audio.play();}}catch(err){}
    }
    function drawWing(c,b,i,side,al){
        var p=WPIV[i],a=wingAng(b,i),piv=bossPt(b,side>0?BB.w-p.x:p.x,p.y),sc=piv.sc*LEGS,open=ease(b.wing);
        c.save();c.translate(piv.x,piv.y);if(side<0)c.scale(-1,1);c.rotate(-a);c.scale(sc,sc);c.globalAlpha=al;
        c.drawImage(BS.wing,-WG.px,-WG.py);
        c.globalCompositeOperation='lighter';var gl=.25+.6*open+.15*Math.sin(b.t*.2+i);
        c.translate(-WG.px,-WG.py);[[124,190],[132,322],[144,450],[150,550]].forEach(function(q){var pg=c.createRadialGradient(q[0],q[1],0,q[0],q[1],44);pg.addColorStop(0,'rgba(140,255,230,'+(gl*.3).toFixed(3)+')');pg.addColorStop(1,'rgba(40,200,200,0)');c.fillStyle=pg;c.fillRect(q[0]-44,q[1]-44,88,88);});c.translate(WG.px,WG.py);   //빛나는 에너지 줄
        if(b.wing<.5&&b.hit>0){c.fillStyle='rgba(150,230,255,.35)';c.fillRect(-WG.px,-WG.py,WG.w,WG.h);}   //막을 때 번쩍
        c.restore();
    }
    function drawBoss(c,b,al){
        if(!BS)buildBoss();var a=al==null?1:al,S=b.sz*H(),sc=S/BB.h,x=b.u*W()+(b.jx||0),y=b.v*H()+(b.jy||0),closed=b.wing<.5;
        function wings(){for(var side=-1;side<=1;side+=2){if(b.wingsOff)continue;drawWing(c,b,1,side,a);}for(side=-1;side<=1;side+=2){if(b.wingsOff)continue;drawWing(c,b,0,side,a);}}
        tentacles(c,b,a);if(!closed)wings();
        c.save();c.globalAlpha=a;c.translate(x,y);c.rotate(b.tilt||0);c.scale(sc,sc);if(b.hit>0&&!closed)c.filter='brightness(1.6)';
        c.drawImage(BS.body,-BB.w/2,-BB.h/2-HT0);c.filter='none';
        c.globalCompositeOperation='lighter';
        var hb=Math.pow(.5+.5*Math.sin(b.t*(b.rage?.15:.08)),2);c.globalAlpha=a*(.15+.6*hb);c.drawImage(BS.glow,-BB.w/2,-BB.h/2-HT0);c.globalAlpha=a;
        if(b.atk==='wave'&&b.at<40&&!b.clapW){var mk2=b.at/40,mg=c.createRadialGradient(0,296-BB.h/2,0,0,296-BB.h/2,40+90*mk2);mg.addColorStop(0,'rgba(220,250,255,'+(.4+.6*mk2)+')');mg.addColorStop(.4,'rgba(80,200,255,'+(.5*mk2)+')');mg.addColorStop(1,'rgba(0,100,255,0)');c.fillStyle=mg;c.beginPath();c.arc(0,296-BB.h/2,40+90*mk2,0,6.2832);c.fill();}   //아가리에 음파 모으기   //맥박치는 핏줄 발광
        var E=b.eye,ek=E?(E.t<E.ch?E.t/E.ch:1):0,er=12+26*ek;
        EYE.forEach(function(q,j){var on=E&&E.i===j,er=on?12+30*ek:9+3*Math.sin(b.t*.1+j),eg=c.createRadialGradient(q[0]-BB.w/2,q[1]-BB.h/2,0,q[0]-BB.w/2,q[1]-BB.h/2,er);eg.addColorStop(0,'rgba(255,250,245,'+(on?1:.85)+')');eg.addColorStop(.35,'rgba('+ECOL[j]+','+(on?.95:.75)+')');eg.addColorStop(1,'rgba('+ECOL[j]+',0)');c.fillStyle=eg;c.beginPath();c.arc(q[0]-BB.w/2,q[1]-BB.h/2,er*1.4,0,6.2832);c.fill();});   //여섯 눈 (색이 다 다름, 레이저 모으는 눈은 커짐)
        c.restore();
        if(closed)wings();
        //전자 쌍도끼 (양손)
        if(!b.wingsOff){var AA=axeAngs(b),hot=b.atk==='axe';HANDS.forEach(function(hp,j){var hd=bossPt(b,hp[0],hp[1]),tp=drawAxe(c,hd.x,hd.y,AA[j],S,b.t,hot,a);
            if(b.atk==='axe'&&(b.dash===1||b.dash===2)){var spn=b.t*(j?-.42:.42),R1=S*.5,ga=b.dash===2?1:Math.min(1,(b.dt||0)/12);c.save();c.globalCompositeOperation='lighter';c.lineCap='round';   //집게 둘레를 도는 검기: 세 줄기 칼날 빛이 빙빙 돌며 잔상
                for(var q=0;q<3;q++){var a0=spn+q*2.094;[[S*.07,'80,180,255',.28],[S*.03,'160,235,255',.75],[S*.011,'255,255,255',.95]].forEach(function(st){c.strokeStyle='rgba('+st[1]+','+(st[2]*ga).toFixed(3)+')';c.lineWidth=Math.max(1.5,st[0]);c.beginPath();c.arc(hd.x,hd.y,R1,a0,a0+1.15);c.stroke();});
                    c.strokeStyle='rgba(120,210,255,'+(.22*ga).toFixed(3)+')';c.lineWidth=Math.max(1,S*.02);c.beginPath();c.arc(hd.x,hd.y,R1*.82,a0-.6*(j?-1:1),a0+.5);c.stroke();}
                var tg2=c.createRadialGradient(tp.x,tp.y,0,tp.x,tp.y,S*.16);tg2.addColorStop(0,'rgba(220,250,255,'+(.7*ga)+')');tg2.addColorStop(1,'rgba(80,180,255,0)');c.fillStyle=tg2;c.beginPath();c.arc(tp.x,tp.y,S*.16,0,6.2832);c.fill();c.restore();}   //칼끝 빛
            if(b.sw){var SW=b.sw,k=SW.t/SW.dur,a0=j?-.9:-2.25,a1=AA[j];c.save();c.globalCompositeOperation='lighter';c.strokeStyle='rgba(120,220,255,'+((1-k)*.55).toFixed(3)+')';c.lineWidth=S*.1;c.beginPath();c.arc(hd.x,hd.y,S*.46,Math.min(a0,a1),Math.max(a0,a1));c.stroke();c.restore();}});}
        if(b.wingsOff&&b.debris)b.debris.forEach(function(q){q.x+=q.vx;q.y+=q.vy;q.vy+=.12;q.r+=q.vr;c.save();c.translate(q.x,q.y);c.rotate(q.r);if(q.s<0)c.scale(-1,1);c.scale(sc,sc);c.globalAlpha=Math.max(0,1-q.t++/120);c.drawImage(BS.wing,-WG.px,-WG.py);c.restore();});
    }
    function bossUpdate(e){
        var b=boss;if(!b||b.e!==e){e.enemyy=null;e.gdRect=null;return;}
        var c=Context,w=W(),h=H(),pc=playerCenter();b.t++;gdEnsureListed(e,false);
        if(b.dying){bossDeath(b,e,c,w,h);return;}
        if(b.hit>0)b.hit--;if(b.guardT>0)b.guardT--;
        if(b.mode==='emerge'){var k=Math.min(1,b.t/220),ek=ease(k);if(b.t===50)roar(.34,2.8);b.u=lerp(b.u0,.5,ek);b.v=lerp(b.v0,.42,ek);b.sz=lerp(.04,.22,ek);b.wing=0;
            if(b.t%30===0){shakeUntil=Math.max(shakeUntil||0,gameTime+8);camKick=Math.max(camKick||0,.2+.5*ek);}
            if(k>=1){b.mode='closed';b.mt=0;b.tu=b.u;b.tv=b.v;}drawBoss(c,b,Math.min(1,b.t/60));hideR(e);GQ=[b,'ABYSS KRAKEN','#7a1020','#ff5a3a'];return;}
        if(!b.rage&&b.life<b.maxLife*.5){b.rage=true;popText.push({x:b.u*w,y:b.v*h-b.sz*h*.6,text:'BERSERK',t:0,col:'#ff4a6a'});roar(.38,3);gdCaption(FEM?'더 빨라졌어! 팔을 펴는 시간이 짧아!':'놈이 격앙했다. 공격이 더 빠르다!');camKick=Math.max(camKick||0,1);}
        b.mt++;var R=b.rage?1.3:1;
        //거리: 평소엔 멀찍이(작게) 버티다가, 빔 사벨로 덤빌 때만 앞으로 확 다가와 거대해짐
        if(b.dzc==null||b.dzc!==b.dzc){b.dz=b.dz||1;b.dzc=1;b.dzT=b.dzT||b.t+300;}if(!guest()&&b.t>=b.dzT&&b.atk!=='axe'&&b.atk!=='rush'){var DZ=[.38,.45,.52,.6,.7,.95].filter(function(v){return Math.abs(v-b.dz)>.15;});b.dz=DZ[Math.floor(Math.random()*DZ.length)];b.dzT=b.t+(b.dz<.8?360:200)+Math.floor(Math.random()*200);}   /*(원근) 앞뒤로 헤엄쳐 멀어졌다(작게) 다가왔다(크게) - 멀리서도 공격*/
        if(b.atk==='axe'||b.atk==='rush')b.dz=1;var pUp=Math.max(0,Math.min(1,(.66-pc.y/h)/.36)),dzE=(b.atk==='axe'||b.atk==='rush')?b.dz:Math.max(.36,b.dz*(1-.6*pUp));b.dzc+=(dzE-b.dzc)*(pUp>.05?.02:.012);   /*(플레이어가 위로 올라오면) 뒤로 물러나 작게 - 멀리서 공격*/
        var near=b.atk==='axe'&&(b.dash===1||b.dash===2),tsz=near?.36:(b.mode==='open'?.24:.22)*b.dzc;if(b.atk!=='rush')b.sz+=(tsz-b.sz)*(near?.045:.025);
        //움직임: 웅크리면 무겁게, 펴면 빠르게 (비율 좌표)
        if(b.atk!=='axe'&&b.atk!=='rush'){if(b.t%(b.mode==='open'?50:90)===0){b.tu=rnd(.26,.74);b.tv=rnd(.28,.4);}var sp=(b.mode==='open'?.03:.012)*R,tvz=b.tv-(1-b.dzc)*.13+Math.sin(b.t*.045)*.012*b.dzc,tuz=.5+(b.tu-.5)*(.55+.45*b.dzc);b.u+=(tuz-b.u)*sp;b.v+=(tvz-b.v)*sp;   /*멀수록 소실점(위·가운데) 쪽 + 헤엄치는 출렁임*/b.tilt=Math.max(-.1,Math.min(.1,(b.tu-b.u)*.4));}
        if(b.mode==='closed'){b.wing=Math.max(0,b.wing-.04);
            if(b.mt%Math.round(90/R)===75&&!guest())lashStart(b,b.rage?2:1,pc,w,h);   //웅크린 채로도 촉수를 던짐
            if(!b.eye&&b.mt>40&&b.mt%Math.round(110/R)===40&&!guest()){b.en++;var ei;do{ei=Math.floor(Math.random()*6);}while(ei===b.lastEye);b.lastEye=ei;b.eye={n:b.en,i:ei,t:0,ch:40,dur:ei===2?(b.rage?90:76):(b.rage?80:66),a:0};gdEnemySfx('lcharge');}
            if(b.mt>(b.rage?300:400)&&!b.eye){b.mode='open';b.mt=0;b.nAtk=0;popText.push({x:b.u*w,y:b.v*h-b.sz*h*.55,text:'CLAWS OPEN!',t:0,col:'#9fe8ff'});snd(window.crash01_sound);roar(.24,1.6);}}
        else{b.wing=Math.min(1,b.wing+.05);
            if(!b.atk&&b.mt>30){b.nAtk++;var bag=['lash','lash','lash','wave','wave','torp','torp','axe','rush'].concat(b.dzc<.8?['wave','wave']:[]).filter(function(v){return v!==b.lastAtk;});b.atk=bag[Math.floor(Math.random()*bag.length)];b.lastAtk=b.atk;b.at=0;}
            if(b.atk)bossAttack(b,e,pc,w,h,R);
            if(!b.atk&&b.nAtk>=(b.rage?4:3)&&b.mt>60){b.mode='closed';b.mt=0;popText.push({x:b.u*w,y:b.v*h-b.sz*h*.55,text:'GUARD',t:0,col:'#a0b8ff'});}}
        //다리 미사일: 가끔 네 창 다리 무릎에서 미사일을 줄줄이 쏨
        if(!guest()&&b.t%Math.round(260/R)===130&&b.atk!=='axe'){b.legM={t:0};popText.push({x:b.u*w,y:b.v*h+b.sz*h*.3,text:'LEG MISSILES!',t:0,col:'#ffb04a'});gdEnemySfx('lcharge');}
        if(b.legM){var LM=b.legM;LM.t++;if(LM.t%5===0&&LM.t<=40){var li=(LM.t/5-1)%4,ls=li<2?-1:1,lp=WPIV[li%2],pv=bossPt(b,ls>0?BB.w-lp.x:lp.x,lp.y),tp2=wingTip(b,li%2,ls),mx=lerp(pv.x,tp2.x,.45),my=lerp(pv.y,tp2.y,.45),la=angTo(mx,my,pc.x,pc.y)+rnd(-.25,.25);eShoot(e,mx,my,la,3.3+Math.random()*.6,'rocket');bub(mx,my,4,10);burst(mx,my,'255,180,110',6);torpLaunch(.08);}if(LM.t>44)b.legM=null;}
        drawBoss(c,b,1);lashUpdate(b,e,pc,w,h,c);waveUpd(b,e,pc,w,h,c);
        if(!b.fz&&b.life<b.maxLife*.3){b.fz=true;popText.push({x:b.u*w,y:b.v*h-b.sz*h*.75,text:'FRENZY!!',t:0,col:'#8aff9a'});roar(.42,3);gdCaption(FEM?'폭주했어! 촉수 끝에서 레이저가 나와!':'놈이 폭주한다. 촉수 끝 레이저를 조심해라!');camKick=Math.max(camKick||0,1.2);}   /*체력 30%: 폭주 -> 촉수 레이저 시작*/
        var farL=b.fz&&b.dzc<.8&&b.atk!=='axe'&&b.atk!=='rush';if(farL&&!b.farOn){b.farOn=1;if(!guest())popText.push({x:b.u*w,y:b.v*h-b.sz*h*.7,text:'TENTACLE LASERS!',t:0,col:'#8aff9a'});}else if(!farL)b.farOn=0;
        if(farL&&b.t%Math.round(b.rage?8:12)===0)tipLaserSpawn(b,pc);tipLaserUpd(b,e,pc,w,h,c);   /*원거리: 촉수 끝 초록 레이저 난사*/fishUpd();skUpd(b,e,pc,w,h,c);
        if(b.eye)eyeLaser(b,e,pc,w,h,c);
        var S=b.sz*h,x=b.u*w,y=b.v*h;
        if(b.wing<.55)setR(e,x-S*.42,y-S*.5,S*.84,S*.95,b.life);else setR(e,x-S*.24,y-S*.45,S*.48,S*.9,b.life);   //웅크리면 날개 전체가 방패(맞아도 막음)
        GQ=[b,'ABYSS KRAKEN','#7a1020','#ff5a3a'];
        if(b.t%20===0)bub(x+rnd(-S*.2,S*.2),y-S*.3,2,S*.05);
    }
    //눈 레이저: 여섯 눈이 색도 모양도 다른 레이저를 쏨 (모으는 동안 조준선)
    //  0 빨강 = 굵은 직선 빔(천천히 따라옴)  1 주황 = 세 갈래 부채  2 보라 = 크게 휩쓰는 빔  3 하늘 = 끊어 쏘는 펄스 탄  4 초록 = 물결치는 빔  5 분홍 = 번개처럼 꺾이는 빔
    var EYE_NM=['CRIMSON BEAM','AMBER FAN','VIOLET SWEEP','CYAN PULSE','VENOM WAVE','HEX LIGHTNING'];
    function eyeGeo(E,o,k,L){var out=[],a=E.a,i;
        function ray(an){return[[o.x,o.y],[o.x+Math.cos(an)*L,o.y+Math.sin(an)*L]];}
        if(E.i===0)out.push(ray(a));
        else if(E.i===1){[-.32,0,.32].forEach(function(d){out.push(ray(a+d));});}
        else if(E.i===2)out.push(ray(a+(-.85+1.7*Math.min(1,k/E.dur))*E.sd));
        else if(E.i===3){var per=L/9,off=(k*34)%per;for(i=0;i<10;i++){var d0=i*per+off-per,d1=d0+per*.35;if(d1<=0)continue;d0=Math.max(0,d0);out.push([[o.x+Math.cos(a)*d0,o.y+Math.sin(a)*d0],[o.x+Math.cos(a)*d1,o.y+Math.sin(a)*d1]]);}}
        else if(E.i===4){[-.06,.06].forEach(function(d){out.push(ray(a+d));});}   /*(직선) 예전 구불구불한 파동 -> 나란한 두 줄기 직선*/
        else out.push(ray(a));   /*(직선) 예전 지그재그 번개 -> 곧은 빔*/
        return out;}
    function eyeLaser(b,e,pc,w,h,c){
        var E=b.eye;E.t++;var o=bossPt(b,EYE[E.i][0],EYE[E.i][1]),ta=angTo(o.x,o.y,pc.x,pc.y),col=ECOL[E.i];if(E.t===1){E.a=ta;E.sd=pc.x<o.x?-1:1;}
        if(E.t<E.ch||E.i===0)E.a+=wrapA(ta-E.a)*(E.t<E.ch?.1:.016*(b.rage?1.3:1));
        var L=Math.hypot(w,h)*1.4;
        c.save();c.globalCompositeOperation='lighter';c.lineCap='round';c.lineJoin='round';
        if(E.t<E.ch){c.strokeStyle='rgba('+col+','+(.25+.3*Math.sin(E.t*.7))+')';c.lineWidth=1.5;c.setLineDash([10,8]);eyeGeo(E,o,0,L).forEach(function(pl){c.beginPath();c.moveTo(pl[0][0],pl[0][1]);for(var q=1;q<pl.length;q++)c.lineTo(pl[q][0],pl[q][1]);c.stroke();});c.setLineDash([]);}
        else{var k=E.t-E.ch,fade=Math.min(1,(E.dur-k)/10),bw=Math.max(3,h*(E.i===0?.016:E.i===3?.013:.009))*(1+.15*Math.sin(k)),G=eyeGeo(E,o,k,L*Math.min(1,(k+1)/4));   /*발사되면 순식간에 뻗어 나감*/
            G.forEach(function(pl){[[bw*2.6,col,.3],[bw,col,.75],[bw*.35,'255,250,250',1]].forEach(function(q){c.strokeStyle='rgba('+q[1]+','+(q[2]*fade)+')';c.lineWidth=q[0];c.beginPath();c.moveTo(pl[0][0],pl[0][1]);for(var z=1;z<pl.length;z++)c.lineTo(pl[z][0],pl[z][1]);c.stroke();});});
            if(k===0){gdEnemySfx('laser');popText.push({x:o.x,y:o.y-40,text:EYE_NM[E.i],t:0,col:'rgb('+col+')'});}
            var hit=false;G.forEach(function(pl){for(var z=1;z<pl.length&&!hit;z++)if(segD(pc.x,pc.y,pl[z-1][0],pl[z-1][1],pl[z][0],pl[z][1])<bw*.6+playerWidth*.2)hit=true;});
            if(hit&&K.canHitPlayer()&&lhit(b,'eye'+E.n)){hurt(e,0);popText.push({x:pc.x,y:pc.y-80,text:'EYE LASER!',t:0,col:'rgb('+col+')'});camKick=Math.max(camKick||0,1);shakeUntil=Math.max(shakeUntil||0,gameTime+20);}
            if(k>E.dur)b.eye=null;}
        c.restore();
    }
    //양손: 거대한 칼날 집게발 (예전 전자 쌍도끼 자리)
    function drawAxe(c,hx,hy,ang,S,t,hot,al){   //(도끼 대신) 거대한 칼날 집게발: 장갑 팔 + 톱니 날이 선 두 개의 낫 모양 집게 (공격 땐 크게 벌리고 날이 달아오름)
        var bw=S*.13,L=S*.27,BL=S*.62,op=hot?.62+.08*Math.sin(t*.5):.2+.06*Math.sin(t*.07),ex=hx+Math.cos(ang)*(L+BL*.9),ey=hy+Math.sin(ang)*(L+BL*.9);
        c.save();c.globalAlpha=al;c.translate(hx,hy);c.rotate(ang);c.lineJoin='round';
        var ag=c.createLinearGradient(0,-bw*.4,0,bw*.4);ag.addColorStop(0,'#3a3440');ag.addColorStop(.5,'#1c1922');ag.addColorStop(1,'#0a090d');c.fillStyle=ag;   //장갑 팔 (점점 굵어짐)
        c.beginPath();c.moveTo(0,-bw*.22);c.lineTo(L,-bw*.42);c.lineTo(L,bw*.42);c.lineTo(0,bw*.22);c.closePath();c.fill();c.strokeStyle='#050407';c.lineWidth=Math.max(1,S*.006);c.stroke();
        for(var k=1;k<3;k++){var jx=L*k/3;c.fillStyle='#0c0b10';c.fillRect(jx-bw*.05,-bw*.36,bw*.1,bw*.72);c.fillStyle=KC.RED;c.beginPath();c.arc(jx,0,bw*.06,0,6.2832);c.fill();}   //마디 + 붉은 관절등
        c.translate(L,0);c.fillStyle='#24202a';c.beginPath();c.arc(0,0,bw*.5,0,6.2832);c.fill();c.strokeStyle='#08070a';c.stroke();   //집게 관절 덩어리
        [-1,1].forEach(function(sg){c.save();c.rotate(sg*op);c.scale(1,.62);   //위·아래 두 칼날(가늘게): 길게 휘어 끝이 안쪽으로 갈고리처럼 꺾인 낫 + 등의 가시 + 안쪽 갈고리 톱니
            var IN=[],n=8;for(var i=0;i<=n;i++){var f=i/n,px=BL*(.9-.82*f),py=sg*bw*(.1+.22*f*f)-sg*bw*.18*Math.sin(f*3.14)*(1-f);IN.push([px,py]);}
            var bg=c.createLinearGradient(0,sg*bw*1.5,BL*.6,-sg*bw*.2);bg.addColorStop(0,'#0e0c12');bg.addColorStop(.45,'#332d3b');bg.addColorStop(.8,'#5e5668');bg.addColorStop(1,'#8a8296');c.fillStyle=bg;
            c.beginPath();c.moveTo(0,sg*bw*.5);c.quadraticCurveTo(BL*.14,sg*bw*1.2,BL*.36,sg*bw*1.34);
            c.lineTo(BL*.2,sg*bw*1.95);c.lineTo(BL*.47,sg*bw*1.32);   //등의 큰 가시
            c.quadraticCurveTo(BL*.6,sg*bw*1.3,BL*.68,sg*bw*1.18);c.lineTo(BL*.62,sg*bw*1.62);c.lineTo(BL*.76,sg*bw*1.06);   //작은 가시
            c.bezierCurveTo(BL*.95,sg*bw*.75,BL*1.1,sg*bw*.05,BL*1.04,-sg*bw*.62);   //길게 휘어 안쪽으로 꺾이는 끝
            c.quadraticCurveTo(BL*.99,-sg*bw*.1,IN[0][0],IN[0][1]);
            for(var i=0;i<n;i++){var a1=IN[i],a2=IN[i+1],tl=(1-i/n)*.75+.35;c.quadraticCurveTo(a1[0]-BL*.02,a1[1]-sg*bw*.05,a1[0]+(a2[0]-a1[0])*.35+BL*.04*tl,a1[1]-sg*bw*.34*tl);c.lineTo(a2[0],a2[1]);}   //앞쪽으로 휜 갈고리 톱니 (끝쪽일수록 큼)
            c.lineTo(0,sg*bw*.12);c.closePath();c.fill();c.strokeStyle='#050407';c.lineWidth=Math.max(1,S*.006);c.stroke();
            c.strokeStyle='rgba(0,0,0,.6)';c.lineWidth=Math.max(1,S*.007);c.beginPath();c.moveTo(BL*.08,sg*bw*.55);c.bezierCurveTo(BL*.4,sg*bw*.95,BL*.8,sg*bw*.6,BL*.98,-sg*bw*.35);c.stroke();   //날 가운데 홈
            c.strokeStyle='rgba(210,205,225,.6)';c.lineWidth=Math.max(1,S*.004);c.beginPath();c.moveTo(BL*.1,sg*bw*.9);c.quadraticCurveTo(BL*.4,sg*bw*1.28,BL*.72,sg*bw*1.1);c.bezierCurveTo(BL*.92,sg*bw*.75,BL*1.06,sg*bw*.1,BL*1.03,-sg*bw*.55);c.stroke();   //등날 반사
            c.globalCompositeOperation='lighter';var ga=(hot?.9:.4)+.1*Math.sin(t*.9);c.strokeStyle='rgba(120,220,255,'+ga+')';c.lineWidth=Math.max(1.5,S*(hot?.011:.008));c.beginPath();c.moveTo(BL*1.04,-sg*bw*.62);c.quadraticCurveTo(BL*.99,-sg*bw*.1,IN[0][0],IN[0][1]);IN.forEach(function(q){c.lineTo(q[0],q[1]);});c.stroke();   //달아오른 안쪽 날
            var tg=c.createRadialGradient(BL*1.04,-sg*bw*.62,0,BL*1.04,-sg*bw*.62,bw*.5);tg.addColorStop(0,'rgba(220,245,255,'+(hot?.85:.7)+')');tg.addColorStop(1,'rgba(255,255,255,0)');c.fillStyle=tg;c.fillRect(BL*1.04-bw*.5,-sg*bw*.62-bw*.5,bw,bw);   //칼끝 번뜩임
            c.restore();});

        c.restore();return{x:ex,y:ey};}
    var HANDS=[[66,396],[454,396]];
    function clapPose(b){   //원거리 음파: 양 집게를 크게 벌렸다가 앞에서 맞부딪침. 반환 {o:벌림 0~1, a:[왼,오른 각도], x,y:부딪치는 점}
        if(!b.clapW||b.atk!=='wave')return null;var t=b.at,WI=b.rage?20:24,nw=b.rage?5:4,last=36+(nw-1)*WI;if(t>last+10)return null;
        var since=t>=36?(t-36)%WI:999,dn=t<36?36-t:(t>last?999:(WI-since)%WI),o=Math.max(0,Math.min(1,t/12,since<4?0:(since-4)/6,dn/5));if(t>last)o=0;
        var h0=bossPt(b,HANDS[0][0],HANDS[0][1]),h1=bossPt(b,HANDS[1][0],HANDS[1][1]),S=b.sz*H(),R=S*.83,hd=Math.max(1,(h1.x-h0.x)/2),ca=Math.acos(Math.min(.98,hd/R)),dy=Math.sin(ca)*R;
        var C=[ca,Math.PI-ca],O=[-2.5,Math.PI*2-.64],ee=o*o*(3-2*o);return{o:o,a:[C[0]+(O[0]-C[0])*ee,C[1]+(O[1]-C[1])*ee],x:(h0.x+h1.x)/2,y:(h0.y+h1.y)/2+dy};}
    function axeAngs(b){var cp=clapPose(b);if(cp)return cp.a;var sw=b.sw,rest=[2.1,1.04],up=[-2.25,-.9];if(sw){var k=Math.min(1,sw.t/(sw.dur*.75));return[up[0]+3.1*k,up[1]-3.1*k];}if(b.atk==='axe'&&b.dash===1){var sp=6.2832*2*Math.min(1,(b.dt||0)/55);return[up[0]+sp,up[1]-sp];}   /*다가오며 집게를 두 바퀴 빙빙 돌림(끝나면 치켜든 자세로)*/if(b.atk==='axe'&&b.dash<=1)return up;return[rest[0]+Math.sin(b.t*.05)*.1,rest[1]-Math.sin(b.t*.05)*.1];}
    function bossAttack(b,e,pc,w,h,R){
        b.at++;var done=false,S=b.sz*h;
        if(b.atk==='rush'){   //멀리 뒤로 물러났다가(작아짐) -> 잠시 노려보다 -> 급속도로 돌진해 와서 쌍도끼로 내리찍음
            if(b.at===1){popText.push({x:b.u*w,y:b.v*h-S*.6,text:'...',t:0,col:'#ff6a6a'});}
            if(b.at<=90){b.sz+=(.11-b.sz)*.04;b.u+=(.5-b.u)*.03;b.v+=(.24-b.v)*.03;b.tilt=0;}
            else if(b.at<=122){b.jx=rnd(-2,2);b.jy=rnd(-2,2);if(b.at===100){roar(.32,1.6);popText.push({x:b.u*w,y:b.v*h-S*.8,text:'RUSH!!',t:0,col:'#ff4a4a'});}if(b.at===122){b.jx=b.jy=0;b.ax=pc.x/w;b.ay=(pc.y-h*.4*.42)/h;}}
            else{b.sz+=(.4-b.sz)*.2;b.u+=(b.ax-b.u)*.2;b.v+=(b.ay-b.v)*.2;if(b.at%2===0)bub(b.u*w+rnd(-S*.3,S*.3),b.v*h-S*.4,3,S*.08);camKick=Math.max(camKick||0,.5);
                if(b.at>=142){b.atk='axe';b.dash=2;b.swn++;b.sw={t:0,dur:18,n:b.swn};b.at=999;snd(window.crash01_sound);shakeUntil=Math.max(shakeUntil||0,gameTime+16);}}}
        else if(b.atk==='lash'){   //촉수 여섯 개를 무작위로 연달아 던져 내리꽂음
            if(b.at===1){popText.push({x:b.u*w,y:b.v*h-S*.6,text:'TENTACLE STORM!!',t:0,col:'#ff6a5a'});roar(.22,1.2);lashStart(b,b.rage?6:5,pc,w,h);}
            if(b.at===70&&b.rage)lashStart(b,3,pc,w,h);
            if(b.at>(b.rage?170:150)&&(!b.lash||!b.lash.length))done=true;}
        else if(b.atk==='wave'){   //가슴 괴물 아가리에서 수중 음파 연사
            if(b.at===1){if(!guest())b.clapW=b.dzc<.8?1:0;popText.push({x:b.u*w,y:b.v*h-S*.6,text:b.clapW?'CLAW CLAP!':'SONIC BLAST!',t:0,col:'#7ae8ff'});roar(.26,1.4);b.waves=b.waves||[];}   /*원거리면 양 집게를 맞부딪쳐 음파*/
            var nw=b.rage?5:4,WI=b.rage?20:24;if(b.at>=36&&b.at<36+nw*WI&&(b.at-36)%WI===0&&!guest()){var cq=clapPose(b),mo=cq?{x:cq.x,y:cq.y}:bossPt(b,260,296);b.wn=(b.wn||0)+1;var sp9=.48+Math.random()*.12,gs=(b.wn%2?1:-1)*rnd(.18,.55)*sp9;if(cq)b.waves.push({x:mo.x,y:mo.y,a:angTo(mo.x,mo.y,pc.x,pc.y)+rnd(-.1,.1),r:S*.05,span:sp9,gc:gs,gw:.17+Math.random()*.05,n:b.wn,cl:1});else b.waves.push({x:mo.x,y:mo.y,a:angTo(mo.x,mo.y,pc.x,pc.y)+rnd(-.04,.04),r:S*.05,span:.18,gc:0,gw:0,n:b.wn,cl:0,fs:1});   /*입 음파: 좁고 곧게 빠르게 날아가는 음파 (옆으로 피함)*/   /*(피할 틈) 파동마다 빈 틈 하나 - 좌우 번갈아, 간격도 넓게*/camKick=Math.max(camKick||0,.4);blub(.12);}
            if(b.at>36+nw*WI+30)done=true;}
        else if(b.atk==='torp'){   //날개 끝 네 곳에서 유도 어뢰를 번갈아 마구 발사 (처음엔 바깥으로 퍼졌다가 휘어 들어옴)
            if(b.at===1){popText.push({x:b.u*w,y:b.v*h-S*.6,text:'HOMING TORPEDOES!!',t:0,col:'#ffb04a'});gdEnemySfx('lcharge');}
            var dur=b.rage?150:120;
            if(b.at>20&&b.at<=20+dur&&b.at%Math.round(7/R)===0){var wi=(b.at>>3)%4,side=wi<2?-1:1,tp=wingTip(b,wi%2,side),a=angTo(tp.x,tp.y,pc.x,pc.y)+side*rnd(.5,1.1);eShoot(e,tp.x,tp.y,a,3.7+Math.random()*.9,'homing');var nb=eBullets[eBullets.length-1];if(nb&&nb.owner===e&&nb.t===0){nb.big=1;nb.fish=1;nb.hk=1.5;nb.fid=++fishN;}   /*크라켄 유도탄 = 큰 물고기형 어뢰*/bub(tp.x,tp.y,3,8);gdEnemySfx('homing');torpLaunch();}
            if(b.at>20+dur+30)done=true;}
        else{   //전자 쌍도끼 돌격: 두 도끼를 치켜들고(예고) -> 플레이어 앞으로 확 다가와 -> 두 도끼를 X자로 내리찍음 (칼로 막으면 체력 +1, 보스는 튕겨나감)
            var tele=b.rage?18:26;
            if(b.at===1){popText.push({x:b.u*w,y:b.v*h-S*.6,text:'CLAW ASSAULT!!',t:0,col:'#ff7a5a'});gdEnemySfx('lcharge');b.dash=0;b.parT=0;b.an=(b.an||0)+1;}
            if(b.at<=tele){if(b.at%6===0)burst(b.u*w,b.v*h,'140,220,255',3);}
            else if(b.dash===0){b.dash=1;b.dt=0;b.ax=pc.x/w;b.ay=(pc.y-S*.42)/h;roar(.2,1);}
            if((b.dash===1&&b.dt>=30||b.dash===2)&&!b.parT&&!CP(b)&&typeof lastSlash!=='undefined'&&gameTime-lastSlash<=3&&Math.hypot(pc.x-b.u*w,pc.y-b.v*h)<S*.95){b.parT=1;LOC['C'+(b.an||0)]=1;clawParry(b,e,pc,S,w,h);}   /*(받아치기) 다가와 내리찍기 직전·도중에 칼을 휘두르면 집게를 튕겨냄*/
            if(b.dash===1){b.dt++;var dk=Math.min(1,b.dt/50);b.u+=(b.ax-b.u)*(.02+.06*dk);b.v+=(b.ay-b.v)*(.02+.06*dk);b.tilt=0;   //천천히 묵직하게 다가옴
                if(b.dt>=55){b.dash=2;b.swn++;b.sw={t:0,dur:18,n:b.swn};snd(window.crash01_sound);}}
            if(b.dash===2&&b.sw){var SW=b.sw;SW.t++;var AA=axeAngs(b);
                if(SW.t>=4&&SW.t<=SW.dur-2){var hitA=false,tipA=null;HANDS.forEach(function(hp,j){var hd=bossPt(b,hp[0],hp[1]),tp={x:hd.x+Math.cos(AA[j])*S*.72,y:hd.y+Math.sin(AA[j])*S*.72};if(segD(pc.x,pc.y,hd.x,hd.y,tp.x,tp.y)<S*.08+playerWidth*.3){hitA=true;tipA=tp;}});
                    if(hitA){if(typeof lastSlash!=='undefined'&&gameTime-lastSlash<18&&!b.parT&&!CP(b)){b.parT=1;LOC['C'+(b.an||0)]=1;clawParry(b,e,pc,S,w,h,tipA);}
                        else if(!CP(b)&&K.canHitPlayer()&&lhit(b,'sw'+SW.n)){hurt(e,1);popText.push({x:pc.x,y:pc.y-80,text:'CLAW SLASH!!  -2',t:0,col:'#ff7a5a'});burst(pc.x,pc.y,'150,220,255',30);camKick=Math.max(camKick||0,1.4);shakeUntil=Math.max(shakeUntil||0,gameTime+34);snd(window.crash02_sound);try{gdVibrate([100,30,160]);}catch(err){}}}}
                if(SW.t===Math.round(SW.dur*.6)){skSpawn(b,S);gdEnemySfx('laser');}   /*X자 베기 순간 집게에서 검기 발사*/
                if(SW.t===Math.round(SW.dur*.75)){K.ring(b.u*w,b.v*h+S*.4,S*.5,5,'140,220,255',16);camKick=Math.max(camKick||0,.9);}
                if(b.sw&&SW.t>=SW.dur){b.sw=null;if(b.rage&&!b.twice){b.twice=1;b.dash=0;b.at=tele;}else{b.twice=0;b.dash=3;b.rt=0;}}}
            if(b.dash===3){b.rt++;b.u+=(.5-b.u)*.035;b.v+=(.38-b.v)*.035;b.tilt=0;if(b.rt>50)done=true;}}
        if(done){b.atk=null;b.at=0;b.sw=null;b.dash=0;b.saberA=null;b.mt=Math.min(b.mt,40);}
    }
    //---- 집게 검기: X자로 휘두르는 순간 양 집게 끝에서 초승달 모양 칼날 기운이 X자로 날아감 (칼로 베면 사라짐)
    function skSpawn(b,S){if(guest())return;b.sk=b.sk||[];var AA=axeAngs(b);HANDS.forEach(function(hp,j){var hd=bossPt(b,hp[0],hp[1]),tp={x:hd.x+Math.cos(AA[j])*S*.72,y:hd.y+Math.sin(AA[j])*S*.72};b.skn=(b.skn||0)+1;b.sk.push({x:tp.x,y:tp.y,a:j?2.25:.89,v:H()*.0065,r:S*.32,t:0,n:b.skn});});}
    function skUpd(b,e,pc,w,h,c){if(!b.sk||!b.sk.length)return;c.save();c.globalCompositeOperation='lighter';c.lineCap='round';
        for(var i=b.sk.length-1;i>=0;i--){var q=b.sk[i];q.t++;q.x+=Math.cos(q.a)*q.v;q.y+=Math.sin(q.a)*q.v;q.r*=1.012;var cx=q.x-Math.cos(q.a)*q.r,cy=q.y-Math.sin(q.a)*q.r,al=Math.min(1,q.t/4)*Math.max(0,1-q.t/110);
            [[q.r*.24,'rgba(60,170,255,'+(.4*al)+')'],[q.r*.1,'rgba(150,230,255,'+(.85*al)+')'],[q.r*.04,'rgba(255,255,255,'+al+')']].forEach(function(s){c.strokeStyle=s[1];c.lineWidth=Math.max(1.5,s[0]);c.beginPath();c.arc(cx,cy,q.r,q.a-1.05,q.a+1.05);c.stroke();});
            for(var k=1;k<4;k++){c.strokeStyle='rgba(120,210,255,'+(.25*al/k)+')';c.lineWidth=Math.max(1,q.r*.05/k);c.beginPath();c.arc(cx-Math.cos(q.a)*k*q.v*1.6,cy-Math.sin(q.a)*k*q.v*1.6,q.r,q.a-.9,q.a+.9);c.stroke();}   //잔상
            var d=Math.hypot(pc.x-cx,pc.y-cy),da=Math.abs(wrapA(Math.atan2(pc.y-cy,pc.x-cx)-q.a));
            if(q.t>5&&da<1.05&&Math.abs(d-q.r)<q.r*.12+playerWidth*.2&&!LOC['S'+q.n]){
                if(typeof lastSlash!=='undefined'&&gameTime-lastSlash<10){LOC['S'+q.n]=1;popText.push({x:pc.x,y:pc.y-90,text:'CUT!',t:0,col:'#9fe8ff'});burst(q.x,q.y,'170,235,255',16);try{if(GDAudio.clang)GDAudio.clang();}catch(err){}}
                else if(K.canHitPlayer()&&lhit(b,'sk'+q.n)){hurt(e,0);popText.push({x:pc.x,y:pc.y-80,text:'CLAW WAVE!',t:0,col:'#7ad0ff'});burst(pc.x,pc.y,'150,220,255',20);camKick=Math.max(camKick||0,.9);}}
            if(q.t>110||LOC['S'+q.n]||q.x<-200||q.x>w+200||q.y>h+200)b.sk.splice(i,1);}
        c.restore();}
    function clawParry(b,e,pc,S,w,h,tp){   //집게를 칼로 튕겨냄: 칼 부딪힘(체력 +1) + 큰 불꽃 + 보스 피해 + 뒤로 크게 밀려남
        var mx=tp?tp.x:(pc.x+b.u*w)/2,my=tp?tp.y:(pc.y+b.v*h)/2;try{if(GDAudio.clang)GDAudio.clang();}catch(err){}thud(.32);try{gdSayClash('clashheal',6000);}catch(err){}try{clashFx.push({x:mx,y:my,t:0});}catch(err){}
        if(player_life<ini_player_life){player_life++;popText.push({x:pc.x,y:pc.y-70,text:'체력 +1',t:0,col:'#ff6b7d'});burst(pc.x,pc.y,'255,90,110',16);}   /*(멀티) 게스트에서도 확실히 체력 +1 (예전엔 칼 부딪힘 처리에 맡겨 보스 판정 영역이 없으면 빠졌음)*/
        popText.push({x:pc.x,y:pc.y-110,text:'PARRY!!',t:0,col:'#9fe8ff'});K.ring(mx,my,S*.45,6,'255,200,150',18);burst(mx,my,'255,230,180',30);try{K.embers(mx,my,16,6,'255,170,90',1.4);}catch(err){}
        camKick=Math.max(camKick||0,1.2);shakeUntil=Math.max(shakeUntil||0,gameTime+18);damageEnemy(e,60);b.v-=.08;b.sw=null;b.dash=3;b.rt=0;b.twice=0;}
    var B_BOOM=170;
    function bossDeath(b,e,c,w,h){
        var d=++b.dying,S=b.sz*h,cx=b.u*w,cy=b.v*h;
        if(d>=2&&once(b,'start')){roar(.4,3.2);b.lash=[];b.waves=[];b.sk=[];eBullets=[];eLasers=[];b.atk=null;b.sw=null;b.eye=null;S3.rays={x:cx,y:cy,t:0,k:1,list:[],rgb:PAL.o,core:PAL.c};gdCaption(FEM?'갑각 팔이 부서져…! 전부 터져!':'갑각 팔이 부서진다. 동력로가 폭주한다… 버텨라!');}
        if(d>=40&&once(b,'wings')){b.wingsOff=true;b.debris=[];for(var side=-1;side<=1;side+=2)for(var i=0;i<2;i++){var tp=wingTip(b,i,side),pv=bossPt(b,side>0?BB.w-WPIV[i].x:WPIV[i].x,WPIV[i].y);b.debris.push({x:pv.x,y:pv.y,vx:side*rnd(2,4),vy:rnd(-3,-1),r:-wingAng(b,i)*side,vr:side*rnd(.02,.05),s:side,t:0});K.pop(pv.x,pv.y,S*.12,PAL,true);bub(pv.x,pv.y,20,20,true);}snd(window.crash02_sound);}
        if(d<B_BOOM){var sh=3+d*.06;b.jx=rnd(-sh,sh);b.jy=rnd(-sh,sh)*.6;b.tilt=Math.min(.3,d*.002);
            if(S3.rays){S3.rays.x=cx;S3.rays.y=cy;if(d%6===0&&S3.rays.list.length<18)S3.rays.list.push({a:Math.random()*6.283,va:rnd(-.006,.006),w:rnd(.04,.09),len:Math.max(w,h)*rnd(.5,1.1),t0:S3.rays.t});}
            if(d%9===4){K.pop(cx+rnd(-.5,.5)*S*.5,cy+rnd(-.5,.5)*S*.6,S*rnd(.06,.1),PAL,d%18===4);bub(cx,cy,8,S*.3,true);}if(d%3===0)K.arcs(cx,cy,S*.4,1,PAL.m);
            drawBoss(c,b,1);}
        if(d>=B_BOOM&&once(b,'boom')){var big=Math.max(w,h);S3.rays=null;S3.tint=0;K.flash(cx,cy,1,PAL.flash);K.plasma(cx,cy,big*.36,90,PAL);for(var k=0;k<6;k++){var a=k/6*6.283;K.plasma(cx+Math.cos(a)*S*.3,cy+Math.sin(a)*S*.3,S*rnd(.25,.4),rnd(50,70),PAL,4+k*3);}
            K.ring(cx,cy,big*1.4,34,PAL.o,36);K.ring(cx,cy,big*.9,20,PAL.c,30,6);K.ring(cx,cy,big*.5,10,'255,140,200',22,10);K.bits(cx,cy,50,S*.03,PAL,20);K.arcs(cx,cy,S*1.3,14,PAL.m);K.embers(cx,cy,S*.8,70,'255,170,90',1.6);bub(cx,cy,200,S*.9,true);camKick=Math.max(camKick||0,2.4);shakeUntil=Math.max(shakeUntil||0,gameTime+80);K.sfx(true);}
        if(d>=B_BOOM+16&&d<B_BOOM+24&&once(b,'af1')){K.pop(cx-S*.4,cy+S*.1,S*.2,PAL,true);bub(cx-S*.4,cy,40,30,true);}
        if(d>=B_BOOM+30&&d<B_BOOM+38&&once(b,'af2')){K.pop(cx+S*.4,cy-S*.1,S*.2,PAL,true);bub(cx+S*.4,cy,40,30,true);}
        if(d>=B_BOOM+50&&d<B_BOOM+58&&once(b,'wave')){K.ring(cx,cy,Math.max(w,h)*1.6,30,PAL.c,40);camKick=Math.max(camKick||0,1.6);shakeUntil=Math.max(shakeUntil||0,gameTime+40);K.sfx(true);}
        if(d>B_BOOM+110){e.enemyy=null;e.gdRect=null;boss=null;s6Win={t:0};}
    }
    function s6WinTick(){var g=s6Win;if(!g)return;g.t++;gdFinalStage=true;
        if(g.t===1){K.clearMinions(null);eBullets=[];eLasers=[];gdCaption(FEM?'해냈어…! 물탱크 위로 올라가자!':'격파 완료. 수조를 벗어나 상부로 부상한다.');}
        if(g.t%12===1){eBullets=[];eLasers=[];}
        if(g.t%3===0)bub(rnd(0,W()),H()+10,3,10,true);   //위로 떠오르는 기포 (부상)
        if(g.t>150){var a=Math.min(1,(g.t-150)/40),cx=Context;cx.save();cx.fillStyle='rgba(220,250,255,'+a+')';cx.fillRect(0,0,W(),H());cx.restore();}
        if(g.t===195){ambStop();K.clearMinions(null);eBullets=[];eLasers=[];gdVictoryStart();}
        if(g.t>195)s6Win=null;}

    // ================= 흐름 연결 =================
    var baseFoeShipStart=foeShipStart;foeShipStart=function(){if(gdStage===6)return;return baseFoeShipStart.apply(this,arguments);};   //옛 보스(전함)는 이 구역에 없음: 중간 보스는 시간이 되면 나옴
    var baseFusionStart=gdFactoryFusionStart;gdFactoryFusionStart=function(){if(gdStage===6)return;return baseFusionStart.apply(this,arguments);};
    var baseBlast=gdFinalBlastUpdate;gdFinalBlastUpdate=function(){var r=baseBlast.apply(this,arguments);if(status==2&&gdStage===6){if(gameTime<s6LastTime-5&&!mid&&!boss)s6Reset();s6LastTime=gameTime;if(!AMB&&!gdVictory)ambStart();s6WinTick();}else if(AMB&&gdStage!==6)ambStop();return r;};
    //기체보다 앞에 그리는 단계: 물거품 효과 + 내 기체 뒤로 나오는 기포
    var baseFront=eBulletsDrawFront;eBulletsDrawFront=function(){var r=baseFront.apply(this,arguments);if(gdStage===6&&status==2){if(gameTime%4===0&&!(typeof ghost!=="undefined"&&ghost)){var pc=playerCenter();bub(pc.x+rnd(-playerWidth*.2,playerWidth*.2),pc.y+playerHeight*.25,1,4);}if(Math.random()<.01)blub(.025);drawFXB();if(GQ){var gq=GQ;GQ=null;s6Gauge(gq[0],gq[1],gq[2],gq[3]);}}return r;};
    var GQ=null;
    //보스 체력 게이지 (잘 안 보이던 문제): 더 굵고 밝게, 어두운 판 + 빛나는 테두리 + 맞으면 흰 잔상이 따라 줄어듦 + 남은 % 표시. 등장할 때부터 보임
    function s6Gauge(b,label,col0,col1){if(!b||b.t<10)return;var c=Context,w=W(),bw=Math.min(w*.7,620),bx=(w-bw)/2,by=(window.GDNet&&GDNet.active)?236:176,bh=22,k=Math.max(0,Math.min(1,b.life/b.maxLife));
        if(b.gLag==null||b.gLag<k)b.gLag=k;b.gLag+=(k-b.gLag)*.04;
        c.save();c.globalAlpha=b.dying?Math.max(0,1-b.dying/50):Math.min(1,(b.t-10)/25);
        c.fillStyle='rgba(4,8,14,.82)';c.fillRect(bx-10,by-34,bw+20,bh+44);
        c.font='900 20px Arial';c.textAlign='center';c.lineWidth=4;c.strokeStyle='rgba(0,0,0,.9)';c.strokeText(label,w/2,by-11);c.fillStyle='#ffb09a';c.fillText(label,w/2,by-11);
        c.textAlign='right';c.font='bold 15px Arial';var pct=Math.ceil(k*100)+'%';c.strokeText(pct,bx+bw,by-11);c.fillStyle='#fff';c.fillText(pct,bx+bw,by-11);
        c.fillStyle='rgba(40,8,12,.95)';c.fillRect(bx,by,bw,bh);
        c.fillStyle='rgba(255,245,235,.75)';c.fillRect(bx,by,bw*b.gLag,bh);   //맞은 만큼 흰 잔상
        var g=c.createLinearGradient(bx,0,bx+bw,0);g.addColorStop(0,col0);g.addColorStop(1,col1);c.fillStyle=g;c.fillRect(bx,by,bw*k,bh);
        var hl=c.createLinearGradient(0,by,0,by+bh);hl.addColorStop(0,'rgba(255,255,255,.35)');hl.addColorStop(.5,'rgba(255,255,255,0)');c.fillStyle=hl;c.fillRect(bx,by,bw*k,bh);
        c.fillStyle='rgba(0,0,0,.45)';for(var i=1;i<10;i++)c.fillRect(bx+bw*i/10-1,by,2,bh);
        var pulse=b.hit>0?1:.55+.25*Math.sin(gameTime*.12);c.shadowColor=col1;c.shadowBlur=12*pulse;c.strokeStyle='rgba(255,170,140,'+(.7+.3*pulse)+')';c.lineWidth=2.5;c.strokeRect(bx-3,by-3,bw+6,bh+6);c.restore();}
    //---- 분대장 드론(스테이지 1의 분대장 보스, 물속 색): 스테이지 초반에 한 번 나옴. 중간 보스 등장과는 상관없음
    var s6Squad=0,SQ6_AT=800,sq6Imgs=null;
    function sq6Tint(img){try{if(!img||!img.naturalWidth)return img;var cv2=document.createElement('canvas');cv2.width=img.naturalWidth;cv2.height=img.naturalHeight;var x=cv2.getContext('2d');x.filter='hue-rotate(185deg) saturate(1.4) brightness(.95)';x.drawImage(img,0,0);var im=new Image();im.src=cv2.toDataURL();return im;}catch(e){return img;}}
    function squad6Spawn(){
        var i,pick=-1;for(i=0;i<enemy_array.length;i++){var q=enemy_array[i];if(!q||q.enemyy==null||q.enemy_collision_yn=='Y'){pick=i;break;}}
        if(pick<0)return false;
        var gt=gameTime,b1=enemy_boss_01_status,b2=enemy_boss_02_status;gameTime=Math.max(gameTime,2000);enemy_boss_01_status=-1;enemy_boss_02_status=0;   //옛 규칙(두 번째 보스 시간)을 잠시 빌려 분대장 기체로 만듦
        var e;try{e=new enemy_init(pick);}finally{gameTime=gt;enemy_boss_01_status=b1;}
        if(!e||e.enemy_type!=3){enemy_boss_01_status=b1;enemy_boss_02_status=2;return false;}
        enemy_array[pick]=e;e.weappon_create();e.weappon_init();e.ini_enemy_life=100;e.enemy_life=100;e.gdSquad6=true;
        if(!sq6Imgs)sq6Imgs={b:sq6Tint(enemy03Image),g:sq6Tint(enemy03GunImage),n:sq6Tint(engin03Image)};e.enemyImage=sq6Imgs.b;e.enemyGunImage=sq6Imgs.g;e.enginImage=sq6Imgs.n;
        popText.push({x:W()/2,y:H()*.24,text:'분대장 출현!',t:0,col:'#7affe0'});
        gdCaption(FEM?'분대장 드론이야! 물속까지 쫓아왔어!':'분대장 기체 접근. 물속에서도 끈질기군.');return true;
    }
    //로봇 상어가 덤벼들면 검(근접 모드)이 켜짐: 좌우로 밀거나 방향키로 베어 한 번에 두 동강 (칼 든 적이 아니어서 검이 안 나가던 문제)
    var baseMelee=meleeUpdate;meleeUpdate=function(){baseMelee.apply(this,arguments);if(gdStage!==6||status!=2)return;
        var pc=playerCenter(),best=null,bd=1e9;for(var i=0;i<enemy_array.length;i++){var q=enemy_array[i],d=q&&q.gdNat;if(!d||d.kind!=='shark'||d.boom||q.enemyy==null||!q.gdRect)continue;var r=q.gdRect,dx=r.x+r.w/2-pc.x,dy=r.y+r.h/2-pc.y,dd=Math.hypot(dx,dy),hot=d.ph==='bite'||d.ph==='tail';if((hot&&dd<MELEE_ALERT)||dd<MELEE_ALERT*.55){if(dd<bd){bd=dd;best={x:r.x+r.w/2,y:r.y+r.h/2,hot:hot};}}}
        if(boss&&boss.lash&&!boss.dying)boss.lash.forEach(function(L){if(PL(L)||L.t<L_CH-26||L.t>=L_CH+L_ST+L_HD)return;var tx=L.tx*W(),ty=L.ty*H(),dd=Math.hypot(tx-pc.x,ty-pc.y);if(dd<MELEE_ALERT*1.3&&dd<bd){bd=dd;best={x:tx,y:ty,hot:true};}});
        if(boss&&!boss.dying&&boss.atk==='axe'&&(boss.dash===1||boss.dash===2)&&!boss.parT&&!CP(boss)){var Sb=boss.sz*H(),bx=boss.u*W(),by=boss.v*H()+Sb*.35,dB=Math.hypot(bx-pc.x,by-pc.y);if(dB<Sb*1.1+MELEE_ALERT){bd=0;best={x:bx,y:by,hot:true};}}   //(받아치기) 집게 돌격도 칼로
        if(!best)return;meleeActive=true;if(gameTime-lastSlash>30)lastSwipeDir=best.x<pc.x?-1:1;   //검이 상어·촉수 쪽을 향함
        if(best.hot){var c=Context,pr=26+6*Math.sin(gameTime*.5);c.save();c.globalCompositeOperation='lighter';c.strokeStyle='rgba(120,230,255,.85)';c.lineWidth=3;c.beginPath();c.arc(best.x,best.y,pr,0,6.2832);c.stroke();c.globalCompositeOperation='source-over';c.fillStyle='#9fe8ff';c.font='bold 18px Arial';c.textAlign='center';c.fillText('SWING!',best.x,best.y-pr-8);c.restore();}};   //베라는 표시
    var baseMinor=gdMinorSpawner;    gdMinorSpawner=function(){
        if(gdStage===6&&status==2){
            if(!s6Primed){s6Primed=true;setTimeout(warmMid,1500);nextFish=gameTime+110;nextMine=gameTime+280;nextSub=gameTime+420;nextShark=gameTime+300;nextPod=gameTime+360;}
            nextTank=gameTime+1500;nextSentry=gameTime+1500;nextJetWave=gameTime+1500;nextMinor=gameTime+1500;   //(땅 위 탱크·감시 로봇·비행기 편대·작은 드론은 물속에 없음)
            if(enemy_boss_01_status==0)enemy_boss_01_status=2;if(enemy_boss_02_status==0)enemy_boss_02_status=2;   //옛 보스 대신 잠수함
            var two=window.gdMpTwoP&&gdMpTwoP(),calm=player_size<=140&&!gdFinalStage&&!mid&&!boss&&!s6Win&&!gdVictory;
            if(calm&&gameTime>=nextFish){nextFish=gameTime+(two?170:210)+Math.floor(Math.random()*140);if(count(33)<(two?10:8))fishSchool();}
            if(calm&&gameTime>=nextMine){nextMine=gameTime+200+Math.floor(Math.random()*150);if(count(31)<16)mineField();}   //(더 자주) 곳곳에 기뢰 지대
            if(calm&&s6Pil<PIL_AT.length&&gameTime>=PIL_AT[s6Pil]){s6Pil++;pillarRow();}   //물속 기둥 장애물 (중간보스 전 2번)
            if(calm&&gameTime>=nextSub){nextSub=gameTime+(two?300:360)+Math.floor(Math.random()*200);if(count(30)<(two?4:3))subStart();}
            if(calm&&gameTime>=nextPod){nextPod=gameTime+(two?300:360)+Math.floor(Math.random()*220);if(count(36)<(two?3:2))podStart();}
            if(!guest()&&calm&&gameTime>=SQ6_AT&&!enemy_array.some(function(q){return q&&q.gdSquad6&&q.enemyy!=null&&q.enemy_collision_yn!='Y';})){if(squad6Spawn()){s6Squad=1;SQ6_AT=gameTime+1000+Math.floor(Math.random()*500);}else SQ6_AT=gameTime+90;}   //(더 자주) 분대장: 처음 약 13초, 그 뒤 쓰러뜨리면 약 17~25초마다 다시
            if(calm&&gameTime>=nextShark){nextShark=gameTime+(two?180:210)+Math.floor(Math.random()*140);var ns=count(32);if(ns<(two?7:6)){if(Math.random()<.8)sharkPack();else sharkStart();}}   //편대기 대신 뒤에서 로봇 상어 떼가 자주
            if(!s6MidDone&&!mid&&!boss&&gameTime>=MID_AT&&player_size<=140){s6MidDone=true;midStart();}
            if(s6After&&gameTime>=s6After&&!mid&&!boss){s6After=0;bossStart();}
        }
        return baseMinor.apply(this,arguments);
    };
    var basePos=gdEnemyPosition;
    function s6Endgame(){return gdStage===6&&((boss&&boss.dying)||s6Win||gdVictory);}
    gdEnemyPosition=function(e){
        if(e&&gdStage===6&&e.enemy_type!=35&&e.enemy_type!=34&&s6Endgame()){kill(e);return 'handled';}
        if(e&&gdStage===6&&e.enemy_type>=1&&e.enemy_type<=8&&e.enemyy!=null&&!e.gdSquad6){e.enemyy=null;e.gdRect=null;return 'handled';}   //하늘을 나는 일반 비행기는 물속에 없음
        if(e&&e.enemy_type>=30&&e.enemy_type<=37){
            if(e.enemy_type==34){s6Assist();midUpdate(e);return 'handled';}
            if(e.enemy_type==35){s6Assist();bossUpdate(e);return 'handled';}
            if(!e.gdNat||e.enemyy==null){e.gdRect=null;return 'handled';}
            var t=e.enemy_type;if(t==37)botUpdate(e);else if(t==36)podUpdate(e);else if(t==30)subUpdate(e);else if(t==31)mineUpdate(e);else if(t==32)sharkUpdate(e);else fishUpdate(e);
            return 'handled';}
        return basePos.apply(this,arguments);
    };
    var baseDamage=damageEnemy;
    damageEnemy=function(e,dmg){
        if(e&&((e.enemy_type>=30&&e.enemy_type<=33)||e.enemy_type==36||e.enemy_type==37)){minorDamage6(e,dmg);return;}
        if((e&&e.enemy_type==34&&mid&&mid.e===e)||(e&&e.enemy_type==35&&boss&&boss.e===e)){if(dmg<1)dmg*=5;}
        if(e&&e.enemy_type==34&&mid&&mid.e===e){if(mid.dying||(mid.ph==='enter'&&mid.t<200))return;var mul=mid.zone==='sail'?2.6:.25;mid.life-=Math.max(.15,dmg*mul);mid.hit=4;deckSpark(mul>1);/*관제탑은 크게, 두꺼운 갑판(몸통)은 조금만*/if(mid.life<=0){mid.life=0;mid.dying=1;mid.beam=null;mid.salvo=null;try{if(!guest())gdDropRevive(W()/2,H()*.4);}catch(err){}eBullets=[];eLasers=[];gameScore=parseInt(gameScore)+6000;}return;}
        if(e&&e.enemy_type==35&&boss&&boss.e===e){if(boss.dying||boss.mode==='emerge')return;
            if(boss.wing<.55){boss.hit=3;if(boss.guardT<=0){boss.guardT=26;var r=e.gdRect;if(r){popText.push({x:r.x+r.w/2,y:r.y,text:'GUARD',t:0,col:'#a0c8ff'});K.ring(r.x+r.w/2,r.y+r.h*.4,r.w*.5,5,'150,220,255',14);}}thud(.24);return;}   //날개를 웅크린 동안은 공격이 안 통함
            boss.life-=Math.max(.5,dmg);boss.hit=4;thud(.2);if(boss.life<=0){boss.life=0;boss.dying=1;boss.atk=null;boss.sw=null;boss.eye=null;eBullets=[];eLasers=[];gameScore=parseInt(gameScore)+15000;}return;}
        return baseDamage.apply(this,arguments);
    };
    //(조준 보조) 보스전 중엔 조준점·사거리·유도를 보스에 맞춤 (다른 스테이지와 같은 방식)
    function s6BossE(){return mid&&!mid.dying&&!(mid.ph==='enter'&&mid.t<200)?mid.e:(boss&&!boss.dying&&boss.mode!=='emerge'?boss.e:null);}
    //(전 스테이지 공통) 손을 떼면 조준은 도로 끝으로 - 보스를 자동으로 따라가지 않음 (누른 채 잡으면 잠금: stage01 updateAim)
    var baseGunRange=gunRange;gunRange=function(){var r=baseGunRange();try{var t=gdStage===6&&s6BossE();if(t){var ec=enemyCenter(t),mx=playerX+playerWidth*.5,my=playerY+playerHeight*.55;if(ec){var d=Math.sqrt((ec.x-mx)*(ec.x-mx)+(ec.y-my)*(ec.y-my))+60;if(d>r)r=d;}}}catch(err){}return r;};
    var baseHitMis=hitEnemyMissiles;hitEnemyMissiles=function(){var r=baseHitMis.apply(this,arguments);return r&&!(gdStage===6&&s6BossE());};
    function s6Assist(){var t=s6BossE();if(!t)return;var ec=enemyCenter(t);if(!ec)return;
        if(typeof gunShots!=='undefined')for(var i=0;i<gunShots.length;i++){var s=gunShots[i],sp=Math.sqrt(s.vx*s.vx+s.vy*s.vy),dx=ec.x-s.x,dy=ec.y-s.y,d=Math.sqrt(dx*dx+dy*dy)||1;s.vx+=(dx/d*sp-s.vx)*.35;s.vy+=(dy/d*sp-s.vy)*.35;s.life=Math.max(s.life,Math.ceil(d/sp)+1);}
        if(typeof railShots!=="undefined"&&aimTgt===t)for(var j=0;j<railShots.length;j++){railShots[j].tx=ec.x;railShots[j].ty=ec.y;}}   /*레일탄은 보스를 잠갔을 때만 보스로 휨*/
    //개발/테스트: ?boss=s6mid 는 중간 보스, ?boss=s6final 은 최종 보스부터
    try{var qp=new URLSearchParams(location.search),bp=qp.get('boss');if(bp==='s6mid'||bp==='s6final'){var wait=setInterval(function(){if(typeof status!=='undefined'&&status==2&&gameTime>60&&player_size<=140&&gdStage===6){clearInterval(wait);if(guest())return;s6MidDone=true;if(bp==='s6mid')midStart();else bossStart();}},300);}}catch(err){}
    window.__gdS6={pillars:function(){pillarRow();},hull:function(x,y,k){hullHit(x,y,k);return SCO.length;},set:function(m,b){mid=m;boss=b;},clearWin:function(){s6Win=null;},   /*(멀티) 게스트가 호스트의 보스 상태를 그대로 받음*/
        mid:function(){midStart();},boss:function(){bossStart();},sub:subStart,mine:mineField,shark:sharkStart,pack:sharkPack,fish:fishSchool,pod:podStart,squad:function(){return squad6Spawn();},state:function(){return{mid:mid,boss:boss,win:s6Win};},tubes:function(){if(!mid)return[];var vw=midView(mid);return (TUBES[vw]||[]).map(function(q){var m=midScr(mid,vw,q[1],q[2]);return{k:q[0],x:m.x,y:m.y,dead:tubeDead(mid,q[0])};});}};   //(개발용)
})();
//(stage06.js 로 옮김: 맨 마지막 파일에서 곱해야 함)
//기체별 공격력: 모든 스테이지의 피해 처리(damageEnemy)가 다 덮어쓴 뒤 맨 바깥에서 한 번만 곱함 (기체 01 = 1.3배, 전체 위력 PLAYER_DMG_MUL)
//(버그 수정) 예전엔 stage04.js 끝에 있어서, 뒤에 불러오는 stage05.js(반중력 터널)의 적·보스에는 기체 01 공격력 1.3배가 안 들어갔음 -> 마지막 파일로 옮김
(function(){
    if (typeof damageEnemy !== 'function' || typeof mechaAttackMul !== 'function') return;
    var baseDamage = damageEnemy;
    damageEnemy = function(e, dmg){ return baseDamage(e, (typeof dmg === 'number') ? dmg * mechaAttackMul() : dmg); };
})();
