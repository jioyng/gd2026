/* Stage 05: 반중력 터널 (R-17) - 콜로니와 콜로니 사이를 잇는 터널. stage04.js 다음에 불러옴.
   - 배경: js/tunnel.js 의 GDCity.drawTunnel (금속 벽 / 유리 벽, 급하게 휘는 터널, 속도 변화)
   - 터널 드론 (enemy_type 27): 터널 안쪽에서 날아와 탄을 뿌림
   - 벽 포대 (enemy_type 28): 벽에 붙은 채 다가오며 조준 사격
   - 거대 터빈 (enemy_type 29): 통로를 막고 도는 회전 날개. 닿지 않고 틈으로 빠져나가야 함
   - 중간 보스 VOID WARDEN (enemy_type 25): 바닥에서 느리게 움직이며 가슴 빔 + 체인 철퇴 (img/stage5_midboss.webp)
   - 최종 보스 OVERLORD (enemy_type 26): 매우 빠름. 오른팔 대포 난사 + 왼팔 칼 돌진 (img/stage5_boss_aim.webp, stage5_boss_front.webp) */
(function(){
    if(window.__gdStage05Loaded)return;window.__gdStage05Loaded=true;
    var K=window.GDS3Kit;if(!K||!window.GDCity||!GDCity.drawTunnel)return;
    function W(){return theCanvas.clientWidth;}function H(){return theCanvas.clientHeight;}
    function snd(s){try{s.currentTime=0;s.play();}catch(e){}}
    function fx(){return window.GDFx||null;}
    var rnd=K.rnd,S3=K.S3;
    function V(){return window.__gdTunnelView||null;}
    function TR(){var v=V();return v?v.travel:0;}
    function SP(){var v=V();return v?v.spd:1;}
    //터널 안 한 점 (깊이 z: 작을수록 가까움, x: -1 왼벽 ~ 1 오른벽, y: 0 바닥 ~ 1 천장)의 화면 위치와 크기
    function at(z,x,y){var v=V();if(v)return v.at(z,x,y);var w=W(),h=H(),f=w*.62;return{x:w/2+(x||0)*1.3/z*f,y:h/4+(1.05-(y==null?.5:y)*2.1)/z*f,s:f/z,rot:0};}
    function setR(e,x,y,w,h,life){e.gdRect={x:x,y:y,w:w,h:h};e.enemyx=x;e.enemyy=y;e.enemyw=w;e.enemyh=h;if(life!=null)e.enemy_life=life;}
    function hideR(e){e.gdRect=null;e.enemyx=-9999;e.enemyy=-9999;e.enemyw=1;e.enemyh=1;}
    function kill(e){e.enemyy=null;e.gdRect=null;e.gdSentry=null;e.gdNat=null;}
    function touching(x,y,r){var pc=playerCenter();return Math.abs(pc.x-x)<playerWidth*.28+r&&Math.abs(pc.y-y)<playerHeight*.28+r;}
    function segD(px,py,ax,ay,bx,by){var dx=bx-ax,dy=by-ay,L=dx*dx+dy*dy||1,k=Math.max(0,Math.min(1,((px-ax)*dx+(py-ay)*dy)/L));return Math.hypot(px-(ax+dx*k),py-(ay+dy*k));}
    function wrapA(a){return Math.atan2(Math.sin(a),Math.cos(a));}
    function hurt(e,extra){var lb=player_life;hitPlayerBy(e);if(player_life===lb&&player_life>1)player_life--;for(var q=0;q<(extra||0)&&player_life>1;q++)player_life--;}
    function load(src,cb){var im=new Image();im.onload=function(){if(cb)cb(im);};im.src=src;return im;}
    var PAL={o:'120,160,255',m:'170,120,255',c:'235,240,255',acc:'255,90,90',bits:['#2c3140','#5a6074','#8a90a8','#1c1f2a','#b04058'],glow:'150,140,255',flash:'210,225,255'};

    // ---------- 스테이지 05 곡 / 흐름 ----------
    window.gdStage5Track=function(){if(!window.__tunnelTrack)window.__tunnelTrack=GDMusic.track('tunnel',{volume:.64});return window.__tunnelTrack;};
    var fork=null,nextFork=0,twinsState=0,s5MidAt=0,mid=null,boss=null,s5After=0,s5Win=null,s5Primed=false,s5LastTime=-1,nextDrone=0,nextTurret=0,nextTurbine=0;
    function s5Reset(){s5Squad=0;window.__gdTunnelGate=null;try{vacStop();}catch(err){}fork=null;nextFork=0;window.__gdFork=null;try{turbSndStop();}catch(err){}twinsState=0;s5MidAt=0;window.__gdTwinsDown=0;window.__gdBlackTwins=false;mid=null;boss=null;s5After=0;s5Win=null;s5Primed=false;nextDrone=0;nextTurret=0;nextTurbine=0;}
    var baseNextStage=gdNextStage;
    gdNextStage=function(){var r=baseNextStage.apply(this,arguments);if(gdStage===4){s5Reset();gdCaption(FEM?'콜로니 사이의 반중력 터널이야… 중력이 불안정해! 도는 터빈에 닿지 마!':'콜로니 간 반중력 터널이다. 중력장이 불안정하다… 회전 터빈 틈으로 빠져나가라.');}return r;};

    // ================= 일반 적 / 장애물 =================
    function mk(type,d){var e=foeMakeEnemy(type);if(!e)return null;e.gdNat=d;e.gdSentry=d;e.enemyx=0;e.enemyy=0;e.enemyw=10;e.enemyh=10;e.enemy_life=d.life;return e;}
    function droneStart(){mk(27,{kind:'drone',t:0,wz:TR()+17,x:rnd(-.8,.8),y:rnd(.25,.85),sx:rnd(-.0035,.0035),life:3,ph:Math.random()*6});}
    function turretStart(){var sd=Math.random()<.5?-1:1;if(Math.random()<.55){mk(28,{kind:'trooper',t:0,wz:TR()+17,x:sd*.95,sd:sd,y:rnd(.3,.62),vy:rnd(-.0025,.0025),tl:rnd(.15,1.1),life:4,ph:Math.random()*6});popText.push({x:W()/2+sd*W()*.3,y:H()*.3,text:sd<0?'◀ 벽면 병사!':'벽면 병사! ▶',t:0,col:'#ffb04a'});return;}mk(28,{kind:'turret',t:0,wz:TR()+15,x:sd*.97,sd:sd,y:rnd(.35,.7),life:5});}
    function turbineStart(force){var sh=force===true||Math.random()<.4,d={kind:sh?'shutter':'turbine',shut:sh,t:0,wz:TR()+20,ang:Math.random()*6.28,w:(Math.random()<.5?-1:1)*(.017+Math.random()*.008),n:Math.random()<.35?5:4,hit:0,life:99999};if(sh){d.hp=d.hpMax=SHUT_HP;}var e=mk(29,d);if(e){e.enemy_life=sh?SHUT_HP:99999;popText.push({x:W()/2,y:H()*.24,text:sh?'SHUTTER!!  쏴서 부수거나 아래로!':'TURBINE!!  틈으로 빠져나가!',t:0,col:'#ffb04a'});snd(window.alam_sound);setTimeout(function(){try{alam_sound.pause();}catch(err){}},900);}}
    function droneUpdate(e){
        var d=e.gdNat,c=Context,z=d.wz-TR();d.t++;d.x+=Math.sin(d.t*.03+d.ph)*.006+d.sx;d.x=Math.max(-.92,Math.min(.92,d.x));
        if(z<.9){kill(e);return;}
        var p=at(z,d.x,d.y),s=p.s*.13;
        if(z<8&&z>2.4&&d.t%52===0){var pc=playerCenter(),a=angTo(p.x,p.y,pc.x,pc.y);for(var k=-1;k<=1;k++)eShoot(e,p.x,p.y,a+k*.2,3.6,'spread');gdEnemySfx('spread');}
        if(z<1.7&&!d.hit&&touching(p.x,p.y,s*.9)&&K.canHitPlayer()){d.hit=1;hurt(e,0);burst(p.x,p.y,'255,200,120',12);}
        drawDrone(c,p.x,p.y,s,d.t,p.rot);
        setR(e,p.x-s,p.y-s*.75,s*2,s*1.5,d.life);
    }
    function drawDrone(c,x,y,s,t,rot){c.save();c.translate(x,y);c.rotate(rot*.5+Math.sin(t*.05)*.1);
        c.fillStyle='#1d2230';c.beginPath();c.moveTo(-s*1.6,-s*.1);c.lineTo(-s*.6,-s*.7);c.lineTo(s*.6,-s*.7);c.lineTo(s*1.6,-s*.1);c.lineTo(s*.7,s*.6);c.lineTo(-s*.7,s*.6);c.closePath();c.fill();   //날개처럼 퍼진 몸체
        c.strokeStyle='#6a7898';c.lineWidth=Math.max(1,s*.08);c.stroke();
        c.fillStyle='#2b3248';c.beginPath();c.arc(0,0,s*.55,0,6.283);c.fill();
        var g=c.createRadialGradient(0,0,0,0,0,s*.5);g.addColorStop(0,'rgba(255,230,200,1)');g.addColorStop(.4,'rgba(255,70,70,.95)');g.addColorStop(1,'rgba(120,0,20,0)');c.globalCompositeOperation='lighter';c.fillStyle=g;c.fillRect(-s*.6,-s*.6,s*1.2,s*1.2);   //붉은 눈
        c.fillStyle='rgba(120,190,255,.9)';c.fillRect(-s*1.5,-s*.05,s*.35,s*.12);c.fillRect(s*1.15,-s*.05,s*.35,s*.12);c.restore();}
    /* 벽면 병사: 진공이라 중력이 없어 좌우 벽에 비스듬히 붙어 서서 터널 안쪽(플레이어)을 향해 총을 쏨. 천천히 벽을 타고 위아래로 미끄러짐 */
    function trooperUpdate(e){
        var d=e.gdNat,c=Context,z=d.wz-TR();d.t++;
        if(z<1.1){kill(e);return;}
        if(!d.wv)d.wv=(d.vy<0?-1:1)*(.0042+Math.random()*.0024);d.y+=d.wv;if(d.y<.24||d.y>.74){d.wv=-d.wv;d.y=Math.max(.24,Math.min(.74,d.y));d.turn=d.t;}   /*벽 위를 걸어 다님: 끝에 닿으면 돌아섬*/
        d.wz+=Math.sin(d.t*.011+d.ph)*.05;   /*앞뒤로도 오가며 걸음*/
        d.walk=(d.walk||0)+Math.abs(d.wv)*70;
        var p=at(z,d.x,d.y),s=p.s*.19,pc=playerCenter(),a=angTo(p.x,p.y,pc.x,pc.y),sd=d.sd;
        if(z<9.5&&z>2.2){var ph=d.t%90;if(ph===60||ph===66||ph===72){eShoot(e,p.x+Math.cos(a)*s*.9,p.y+Math.sin(a)*s*.9,a+rnd(-.04,.04),4.2,'aim');gdEnemySfx('aim');}}
        /*그리기: 발이 벽에 닿고 머리는 안쪽으로 비스듬히 기운 사람 모양*/
        var lean=(Math.PI/2-.5)*(-sd)*-1;c.save();c.translate(p.x,p.y);c.rotate(p.rot+(sd<0?1:-1)*(Math.PI/2-d.tl+Math.sin(d.t*.03+d.ph)*.08));   /*중력이 없으니 기운 채로 가만히 서 있음*/
        c.fillStyle='#10131b';c.strokeStyle='#2c3344';c.lineWidth=Math.max(1,s*.06);
        c.fillRect(-s*.32,-s*.2,s*.64,s*.9);c.strokeRect(-s*.32,-s*.2,s*.64,s*.9);   /*몸통*/
        for(var lg=0;lg<2;lg++){var sw=Math.sin(d.walk*1.3+lg*Math.PI)*.55;c.save();c.translate(-s*.19+lg*s*.38,s*.7);c.rotate(sw);c.fillStyle='#10131b';c.fillRect(-s*.11,0,s*.22,s*.7);c.fillStyle='#262c3a';c.fillRect(-s*.18,s*.64,s*.32,s*.14);c.restore();}   /*걷는 다리: 번갈아 앞뒤로*/
        c.fillStyle='#161a24';c.beginPath();c.arc(0,-s*.42,s*.26,0,6.2832);c.fill();c.stroke();   /*머리*/
        c.fillStyle='rgba(120,200,255,.9)';c.fillRect(-s*.2,-s*.48,s*.4,s*.1);   /*바이저*/
        c.restore();
        c.save();c.strokeStyle='#3a4256';c.lineWidth=Math.max(2,s*.14);c.lineCap='round';c.beginPath();c.moveTo(p.x,p.y);c.lineTo(p.x+Math.cos(a)*s*1.1,p.y+Math.sin(a)*s*1.1);c.stroke();   /*플레이어를 겨눈 총*/
        c.strokeStyle='rgba(120,200,255,.9)';c.lineWidth=Math.max(1,s*.04);c.beginPath();c.moveTo(p.x+Math.cos(a)*s*1.1,p.y+Math.sin(a)*s*1.1);c.lineTo(p.x+Math.cos(a)*s*1.25,p.y+Math.sin(a)*s*1.25);c.stroke();c.restore();
        if(z<1.7&&!d.hit&&touching(p.x,p.y,s)&&K.canHitPlayer()){d.hit=1;hurt(e,0);burst(p.x,p.y,'255,200,120',12);}
        setR(e,p.x-s*.5,p.y-s*.8,s*1,s*2.2,d.life);
    }
    function turretUpdate(e){
        var d=e.gdNat,c=Context,z=d.wz-TR();d.t++;
        if(d.kind==='trooper'){trooperUpdate(e);return;}
        if(z<1.1){kill(e);return;}
        var p=at(z,d.x,d.y),s=p.s*.16,pc=playerCenter(),a=angTo(p.x,p.y,pc.x,pc.y);
        if(z<9&&z>2.2&&d.t%44===0){eShoot(e,p.x,p.y,a,4.2,'aim');if(d.t%88===0){eShoot(e,p.x,p.y,a+.22,4.2,'aim');eShoot(e,p.x,p.y,a-.22,4.2,'aim');}gdEnemySfx('aim');}
        c.save();c.translate(p.x,p.y);c.rotate(p.rot);
        c.fillStyle='#262c3c';c.fillRect(-s*.9,-s*.9,s*1.8,s*1.8);c.strokeStyle='#8090b4';c.lineWidth=Math.max(1,s*.1);c.strokeRect(-s*.9,-s*.9,s*1.8,s*1.8);
        c.restore();c.save();c.translate(p.x,p.y);c.rotate(a);c.fillStyle='#10131c';c.fillRect(0,-s*.18,s*1.5,s*.36);c.fillStyle='#ff4a4a';c.fillRect(s*1.35,-s*.12,s*.2,s*.24);c.restore();
        c.save();c.globalCompositeOperation='lighter';var g=c.createRadialGradient(p.x,p.y,0,p.x,p.y,s*.6);g.addColorStop(0,'rgba(255,120,90,.95)');g.addColorStop(1,'rgba(255,60,40,0)');c.fillStyle=g;c.fillRect(p.x-s*.7,p.y-s*.7,s*1.4,s*1.4);c.restore();
        setR(e,p.x-s*.9,p.y-s*.9,s*1.8,s*1.8,d.life);
    }
    // ---------- 터빈 소리: 낮게 울리는 톱니파 + 날개가 공기를 가르는 쉭쉭(맥동) + 가까워질수록 커지고 높아짐 ----------
    var TS=null,TSAC=null,TSOUT=null,TOUCH=('ontouchstart' in window)||(navigator.maxTouchPoints>0);
    function tsCtx(){if(TSAC)return TSAC;var E=window.GDAudio&&GDAudio._sfx&&GDAudio._sfx();if(E){TSAC=E.ctx;TSOUT=E.out;}else{TSAC=new (window.AudioContext||window.webkitAudioContext)();TSOUT=TSAC.destination;}return TSAC;}
    function turbSndStart(n){
        if(TS)return;
        try{var ac=tsCtx();if(ac.state==='suspended')ac.resume();var t0=ac.currentTime,master=ac.createGain();master.gain.value=0;
            var ws=ac.createWaveShaper(),cv=new Float32Array(1024);for(var i=0;i<1024;i++){var x=i/512-1;cv[i]=Math.tanh(x*3.2);}ws.curve=cv;
            var lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=TOUCH?1500:900;lp.Q.value=3;
            var amp=ac.createGain();amp.gain.value=.55;   //날개가 지나갈 때마다 쿵쿵 맥동
            var lfo=ac.createOscillator(),lg=ac.createGain();lfo.frequency.value=7+n*.8;lg.gain.value=.42;lfo.connect(lg);lg.connect(amp.gain);lfo.start(t0);
            ws.connect(lp);lp.connect(amp);amp.connect(master);master.connect(TSOUT);
            var oscs=[];[[TOUCH?96:62,'sawtooth',.5,0],[TOUCH?99:64.6,'sawtooth',.42,6],[TOUCH?190:124,'sawtooth',.3,-5],[TOUCH?0:31,'square',.5,0],[TOUCH?285:186,'sawtooth',.18,9]].forEach(function(v){if(!v[0])return;var o=ac.createOscillator(),og=ac.createGain();o.type=v[1];o.frequency.value=v[0];o.detune.value=v[3]*10;og.gain.value=v[2];o.connect(og);og.connect(ws);o.start(t0);oscs.push({o:o,f:v[0]});});
            var nb=ac.createBuffer(1,ac.sampleRate*2,ac.sampleRate),nd=nb.getChannelData(0);for(var j=0;j<nd.length;j++)nd[j]=Math.random()*2-1;
            var ns=ac.createBufferSource();ns.buffer=nb;ns.loop=true;var bp=ac.createBiquadFilter();bp.type='bandpass';bp.frequency.value=700;bp.Q.value=.9;var ng=ac.createGain();ng.gain.value=.5;ns.connect(bp);bp.connect(ng);ng.connect(amp);ns.start(t0);   //공기 가르는 소리
            TS={master:master,oscs:oscs,lfo:lfo,ns:ns,bp:bp,last:0,lv:-1};
        }catch(err){TS=null;}
    }
    function turbSndSet(z){
        if(!TS)return;var v=Math.max(0,Math.min(1,(11-z)/11));v=Math.pow(v,1.25);if(Math.abs(v-TS.lv)<.02&&TS.lv>=0)return;TS.lv=v;
        try{var ac=TSAC,t=ac.currentTime;TS.master.gain.setTargetAtTime(v*(TOUCH?.9:1.1),t,.08);TS.oscs.forEach(function(q){q.o.frequency.setTargetAtTime(q.f*(1+v*.4),t,.1);});TS.lfo.frequency.setTargetAtTime(7+v*7,t,.1);TS.bp.frequency.setTargetAtTime(500+v*1500,t,.1);}catch(err){}
    }
    /* 진공 분위기 소리: 공기가 없는 곳의 먹먹하고 낮은 웅웅거림(우주복 안에서 듣는 듯한 아주 작은 배경음) */
    var VAC=null;
    function vacStart(){
        if(VAC)return;
        try{var ac=tsCtx();if(ac.state==='suspended')ac.resume();var t0=ac.currentTime,g=ac.createGain();g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(TOUCH?.05:.07,t0+2.5);g.connect(TSOUT);
            var nb=ac.createBuffer(1,ac.sampleRate*3,ac.sampleRate),nd=nb.getChannelData(0),last=0;for(var j=0;j<nd.length;j++){last=(last+(Math.random()*2-1)*.04)*.985;nd[j]=last*9;}
            var ns=ac.createBufferSource();ns.buffer=nb;ns.loop=true;var lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=TOUCH?420:240;ns.connect(lp);lp.connect(g);ns.start(t0);
            var o=ac.createOscillator(),og=ac.createGain();o.type='sine';o.frequency.value=TOUCH?96:46;og.gain.value=.5;o.connect(og);og.connect(g);o.start(t0);
            VAC={g:g,ns:ns,o:o};}catch(err){VAC=null;}
    }
    function vacStop(){
        if(!VAC)return;var s=VAC;VAC=null;
        try{var ac=TSAC,t=ac.currentTime;s.g.gain.cancelScheduledValues(t);s.g.gain.setTargetAtTime(0,t,.3);setTimeout(function(){try{s.ns.stop();s.o.stop();}catch(e){}},1500);}catch(err){}
    }
    function turbSndStop(){
        if(!TS)return;var s=TS;TS=null;
        try{var ac=TSAC,t=ac.currentTime;s.master.gain.cancelScheduledValues(t);s.master.gain.setTargetAtTime(0,t,.12);setTimeout(function(){try{s.oscs.forEach(function(q){q.o.stop();});s.lfo.stop();s.ns.stop();}catch(err){}},700);}catch(err){}
    }
    //거대 회전 터빈: 통로 단면을 가득 채운 틀 + 도는 날개. 날개에 닿으면 큰 피해 (틈으로 지나가야 함)
    var TURB_ZC=.8;
    //(차단문 부수기) 셔터는 총알·무기로 일정량 맞히면 부서져 폭발 -> 그냥 지나갈 수 있음. 못 부수고 부딪히면 예전처럼 체력 감소
    var SHUT_HP=12;
    function shutterBreak(e,d){if(d.broken)return;d.broken=1;d.bt=0;d.hp=0;e.enemy_life=0;var r=e.gdRect||{x:W()*.2,y:H()*.2,w:W()*.6,h:H()*.3};hideR(e);
        var cx=r.x+r.w/2,cy=r.y+r.h/2;d.deb=[];for(var i=0;i<14;i++)d.deb.push({x:r.x+Math.random()*r.w,y:r.y+Math.random()*r.h,vx:(Math.random()-.5)*14,vy:-Math.random()*8-2,a:Math.random()*6,va:(Math.random()-.5)*.4,s:6+Math.random()*16});
        for(var k=0;k<6;k++)burst(r.x+r.w*(k+.5)/6,cy+(Math.random()-.5)*r.h*.6,'255,150,70',20);burst(cx,cy,'255,235,190',26);if(fx())fx().boom(cx,cy,Math.max(r.w,120)*.7,true);K.ring(cx,cy,Math.max(r.w,r.h)*.45,8,'255,170,90',22);
        snd(window.explosion_sound);snd(window.crash01_sound);camKick=Math.max(camKick||0,1.2);shakeUntil=Math.max(shakeUntil||0,gameTime+24);try{gdVibrate([60,30,90]);}catch(err){}
        gameScore=parseInt(gameScore)+800;popText.push({x:cx,y:cy-40,text:'SHUTTER DESTROYED!  +800',t:0,col:'#ffcf5a'});gdCaption(FEM?'문을 날려버렸어! 그대로 통과!':'차단문 파괴. 그대로 돌파한다.');}
    /* 터널 출구 셔터: 위에서부터 서서히 내려와 닫힘 -> 아래로 빠져나가야 함. 정면으로 막히면 -4, 윗부분만 스치면 -2 */
    function shutterUpdate(e,d,z){
        if(d.broken){d.bt++;if(d.deb&&d.bt<70){var cd=Context;cd.save();cd.globalAlpha=Math.max(0,1-d.bt/70);d.deb.forEach(function(q){q.x+=q.vx;q.y+=q.vy;q.vy+=.5;q.a+=q.va;cd.save();cd.translate(q.x,q.y);cd.rotate(q.a);cd.fillStyle='#2a2d38';cd.fillRect(-q.s/2,-q.s/3,q.s,q.s*.66);cd.strokeStyle='#d8c24a';cd.lineWidth=1.5;cd.strokeRect(-q.s/2,-q.s/3,q.s,q.s*.66);cd.restore();});cd.restore();}return;}   //부서진 문: 파편만 흩어지고 통과
        var c=Context,f=Math.max(0,Math.min(1,(17-z)/14))*.9,al=Math.max(.25,1-Math.max(0,z-3)/22),i,top=[],bot=[];
        for(i=0;i<=8;i++){var xx=-1+i/4;top.push(at(z,xx,1));bot.push(at(z,xx,1-f));}
        if(f>.01){c.save();c.globalAlpha=al;c.beginPath();c.moveTo(top[0].x,top[0].y);for(i=1;i<top.length;i++)c.lineTo(top[i].x,top[i].y);for(i=bot.length-1;i>=0;i--)c.lineTo(bot[i].x,bot[i].y);c.closePath();
            var gy0=top[4].y,gy1=bot[4].y,g=c.createLinearGradient(0,gy0,0,gy1);g.addColorStop(0,'#2a2d38');g.addColorStop(1,'#07080c');c.fillStyle=g;c.fill();c.save();c.clip();
            var bw=Math.max(6,Math.abs(bot[8].x-bot[0].x)/22);c.strokeStyle='rgba(12,13,18,.8)';c.lineWidth=Math.max(1,bw*.12);for(i=1;i<5;i++){var yy=gy0+(gy1-gy0)*i/5;c.beginPath();c.moveTo(Math.min(bot[0].x,top[0].x)-9,yy);c.lineTo(Math.max(bot[8].x,top[8].x)+9,yy);c.stroke();}
            c.restore();
            var th=Math.max(5,Math.abs(gy1-gy0)*.07);c.beginPath();c.moveTo(bot[0].x,bot[0].y);for(i=1;i<bot.length;i++)c.lineTo(bot[i].x,bot[i].y);c.lineWidth=th;c.strokeStyle='#d8c24a';c.stroke();c.setLineDash([th*1.6,th*1.6]);c.strokeStyle='#14151a';c.stroke();c.setLineDash([]);   /*아래 끝 경고 줄무늬*/
            c.restore();}
        if(f>.05&&z>TURB_ZC-.1&&z<17){var xs=top.concat(bot),x0=1e9,x1=-1e9,y0=1e9,y1=-1e9;xs.forEach(function(p){x0=Math.min(x0,p.x);x1=Math.max(x1,p.x);y0=Math.min(y0,p.y);y1=Math.max(y1,p.y);});
            var rx0=Math.max(0,x0),rx1=Math.min(W(),x1),ry0=Math.max(0,y0),ry1=Math.min(H(),y1);
            if(rx1-rx0>4&&ry1-ry0>4){e.gdRect={x:rx0,y:ry0,w:rx1-rx0,h:ry1-ry0};e.enemyx=rx0;e.enemyy=ry0;e.enemyw=rx1-rx0;e.enemyh=ry1-ry0;}
            //맞은 만큼 균열·달아오름 + 아래 끝에 남은 내구도 막대
            var dmgK=1-d.hp/d.hpMax,cx2=(bot[0].x+bot[8].x)/2,cy2=(top[4].y+bot[4].y)/2,ww=Math.abs(bot[8].x-bot[0].x);
            c.save();c.globalAlpha=al;if(dmgK>0){c.globalCompositeOperation='lighter';c.strokeStyle='rgba(255,'+(120+Math.round(80*(1-dmgK)))+',60,'+(.35+.5*dmgK).toFixed(2)+')';c.lineWidth=Math.max(1.5,ww*.006);var nC=Math.ceil(dmgK*7);for(var ci=0;ci<nC;ci++){var sx=cx2+(((ci*37)%11)/11-.5)*ww*.8,sy=cy2;c.beginPath();c.moveTo(sx,sy);for(var cj=1;cj<5;cj++)c.lineTo(sx+(((ci+cj)*53%13)/13-.5)*ww*.12,sy+(cj-2.5)*Math.abs(bot[4].y-top[4].y)*.12);c.stroke();}}
            if(d.fl>0){d.fl--;c.globalCompositeOperation='lighter';c.fillStyle='rgba(255,220,150,.18)';c.fillRect(rx0,ry0,rx1-rx0,ry1-ry0);}
            c.globalCompositeOperation='source-over';var hbW=Math.min(ww*.5,W()*.5),hbX=cx2-hbW/2,hbY=Math.min(H()-20,bot[4].y+10);c.fillStyle='rgba(0,0,0,.6)';c.fillRect(hbX-2,hbY-2,hbW+4,9);c.fillStyle=dmgK>.66?'#ff5a3a':'#ffcf5a';c.fillRect(hbX,hbY,hbW*(1-dmgK),5);c.restore();}
        if(z<12&&d.t%8===0){shakeUntil=Math.max(shakeUntil||0,gameTime+5);camKick=Math.max(camKick||0,.1);}
        if(!d.hit&&z<=TURB_ZC+.12&&z>TURB_ZC-.42&&K.canHitPlayer()){
            var pc=playerCenter(),edge=at(z,0,1-f).y,top0=pc.y-playerHeight*.3,over=edge-top0;   /*플레이어 윗부분이 문 아래 끝보다 위에 있으면 걸림*/
            if(over>0){d.hit=1;var full=over>playerHeight*.35;hurt(e,full?3:1);popText.push({x:pc.x,y:pc.y-80,text:full?'SHUTTER HIT!  -4':'GRAZE  -2',t:0,col:'#d8c24a'});burst(pc.x,pc.y,'200,200,210',26);camKick=Math.max(camKick||0,1.6);shakeUntil=Math.max(shakeUntil||0,gameTime+36);snd(window.crash02_sound);try{gdVibrate([120,40,200]);}catch(err){}}
        }
        if(!d.hit&&z<TURB_ZC-.42&&!d.passed){d.passed=1;gameScore=parseInt(gameScore)+300;popText.push({x:playerCenter().x,y:playerCenter().y-70,text:'PASS!  +300',t:0,col:'#9fe8ff'});}
    }
    function turbineUpdate(e){
        var d=e.gdNat,c=Context,z=d.wz-TR();d.t++;d.ang+=d.w*SP();hideR(e);
        if(z<.28){kill(e);turbSndStop();return;}
        if(d.shut){shutterUpdate(e,d,z);return;}
        if(z>26)return;if(!TS)turbSndStart(d.n);turbSndSet(z);
        var p=at(z,0,.5),sc=p.s,R=1.62,n=d.n,rot=p.rot,j,v=V(),pp=v&&v.pAt?v.pAt(d.wz):.2;
        //통로 단면 둘레 (원통 구간이면 원, 네모 구간이면 네모)
        var ring=[],M2=28;for(j=0;j<M2;j++){var th=(j+.5)/M2*6.2832,cc=Math.cos(th),ss=Math.sin(th),px=(cc<0?-1:1)*Math.pow(Math.abs(cc),pp),py=.5+.5*(ss<0?-1:1)*Math.pow(Math.abs(ss),pp);ring.push(at(z,px,py));}
        function rp(){c.beginPath();for(var k=0;k<ring.length;k++){if(k===0)c.moveTo(ring[k].x,ring[k].y);else c.lineTo(ring[k].x,ring[k].y);}c.closePath();}
        var fog=Math.max(0,Math.min(1,(z-2.5)/18)),al=1-fog*.6;
        c.save();c.globalAlpha=al;
        //다가오는 압박: 앞쪽 통로가 터빈 그림자로 어두워짐
        if(z<10){var dk=Math.min(.55,(10-z)/10*.6);c.fillStyle='rgba(2,3,8,'+dk+')';c.fillRect(0,0,W(),H());}
        rp();c.save();c.clip();
        c.translate(p.x,p.y);c.rotate(rot);
        //뒤쪽 어둠 (날개 사이로 보이는 안쪽을 어둡게) + 붉은 경고 불빛이 중심에서 새어 나옴
        var bg=c.createRadialGradient(0,0,0,0,0,1.5*sc);bg.addColorStop(0,'rgba(14,15,20,.55)');bg.addColorStop(.5,'rgba(8,8,14,.5)');bg.addColorStop(1,'rgba(2,2,6,.35)');c.fillStyle=bg;c.fillRect(-2*sc,-2*sc,4*sc,4*sc);
        for(var tr=2;tr>=0;tr--){   //회전 잔상
            c.save();c.rotate(d.ang-d.w*tr*2.6);c.globalAlpha=al*(tr===0?1:.16);
            for(j=0;j<n;j++){c.save();c.rotate(j*6.2832/n);
                //거대하고 육중한 날개: 뿌리는 두껍고 끝은 낫처럼 휜 검은 강철
                var g=c.createLinearGradient(0,-.3*sc,0,.3*sc);g.addColorStop(0,'#3a3f4e');g.addColorStop(.35,'#14161e');g.addColorStop(1,'#050609');
                c.fillStyle=g;c.beginPath();c.moveTo(.22*sc,-.3*sc);c.quadraticCurveTo(.9*sc,-.34*sc,R*sc,-.12*sc);c.lineTo(R*sc,.12*sc);c.quadraticCurveTo(.9*sc,.32*sc,.22*sc,.34*sc);c.closePath();c.fill();
                c.strokeStyle='rgba(120,130,150,.55)';c.lineWidth=Math.max(1,sc*.018);c.beginPath();c.moveTo(.22*sc,-.3*sc);c.quadraticCurveTo(.9*sc,-.34*sc,R*sc,-.12*sc);c.stroke();   //가장자리 하이라이트
                c.fillStyle='rgba(70,74,86,.9)';for(var h=0;h<4;h++){var x0=(.55+h*.24)*sc;c.beginPath();c.moveTo(x0,-.25*sc+h*.012*sc);c.lineTo(x0+.07*sc,-.25*sc+h*.012*sc);c.lineTo(x0+.0*sc,.2*sc);c.lineTo(x0-.07*sc,.2*sc);c.closePath();c.fill();}   //칙칙한 붉은 경고 줄무늬
                c.fillStyle='rgba(40,44,56,.9)';for(var rv=0;rv<6;rv++){c.beginPath();c.arc((.4+rv*.19)*sc,.2*sc,.016*sc,0,6.2832);c.fill();}   //리벳
                c.restore();}
            c.restore();}
        //중심축: 거대한 검은 허브 + 붉게 달아오른 눈
        var hg=c.createRadialGradient(0,0,0,0,0,.42*sc);hg.addColorStop(0,'#8a90a0');hg.addColorStop(.18,'#3a3e4a');hg.addColorStop(.5,'#16181f');hg.addColorStop(1,'#07080c');c.fillStyle=hg;c.beginPath();c.arc(0,0,.42*sc,0,6.2832);c.fill();
        c.strokeStyle='#4a5064';c.lineWidth=Math.max(1,sc*.05);c.stroke();
        for(j=0;j<8;j++){c.save();c.rotate(d.ang*.5+j*.7854);c.fillStyle='#2a2e3c';c.fillRect(.3*sc,-.03*sc,.12*sc,.06*sc);c.restore();}
        c.globalCompositeOperation='lighter';var eg=c.createRadialGradient(0,0,0,0,0,.7*sc);eg.addColorStop(0,'rgba(170,180,200,.28)');eg.addColorStop(1,'rgba(150,160,180,0)');c.fillStyle=eg;c.fillRect(-.8*sc,-.8*sc,1.6*sc,1.6*sc);
        c.restore();
        //두꺼운 쇠 테두리 (통로 단면에 꽉 끼운 케이싱) + 볼트 + 붉은 점멸등
        c.lineJoin='round';rp();c.strokeStyle='rgba(8,9,14,'+Math.min(1,al+.2)+')';c.lineWidth=Math.max(5,sc*.3);c.stroke();
        rp();c.strokeStyle='rgba(58,64,82,'+al+')';c.lineWidth=Math.max(2,sc*.1);c.stroke();
        rp();c.strokeStyle='rgba(130,140,165,'+(al*.6)+')';c.lineWidth=Math.max(1,sc*.02);c.stroke();
        var blink=(Math.floor(d.t/9)%2)?1:.25;for(j=0;j<M2;j+=4){c.fillStyle='rgba(190,196,210,'+(al*blink)+')';c.beginPath();c.arc(ring[j].x,ring[j].y,Math.max(1.5,sc*.05),0,6.2832);c.fill();}
        c.restore();
        //가까워지면 땅울림
        if(z<7&&d.t%6===0){shakeUntil=Math.max(shakeUntil||0,gameTime+6);camKick=Math.max(camKick||0,.12+(7-z)*.03);}
        //충돌: 날개가 플레이어가 서 있는 깊이(z=TURB_ZC)를 지나는 순간에만 판정
        if(!d.hit&&z<=TURB_ZC+.12&&z>TURB_ZC-.42&&K.canHitPlayer()){
            var pc=playerCenter(),dx=(pc.x-p.x)/sc,dy=(pc.y-p.y)/sc,cs=Math.cos(-rot),sn=Math.sin(-rot),wx=dx*cs-dy*sn,wy=dx*sn+dy*cs,r=Math.hypot(wx,wy),ph=Math.atan2(wy,wx),rw=playerWidth*.3/sc,bad=r<.44+rw,graze=!bad&&r<.44+rw+.16;
            if(!bad&&r<R+.2){for(j=0;j<n;j++){var da=Math.abs(wrapA(ph-(d.ang+j*6.2832/n)));if(da<Math.atan2(.22+rw,Math.max(.1,r))){bad=true;break;}if(da<Math.atan2(.22+rw+.16,Math.max(.1,r)))graze=true;}}
            if(bad||graze){d.hit=1;hurt(e,bad?3:1);popText.push({x:pc.x,y:pc.y-80,text:(bad?'TURBINE HIT!  -4':'GRAZE  -2'),t:0,col:'#c8ccd8'});burst(pc.x,pc.y,'255,150,90',30);K.ring(pc.x,pc.y,W()*.5,12,'255,170,120',22);camKick=Math.max(camKick||0,1.8);shakeUntil=Math.max(shakeUntil||0,gameTime+44);snd(window.crash02_sound);try{gdVibrate([120,40,200]);}catch(err){}}
        }
        if(!d.hit&&z<TURB_ZC-.42&&!d.passed){d.passed=1;gameScore=parseInt(gameScore)+300;popText.push({x:playerCenter().x,y:playerCenter().y-70,text:'PASS!  +300',t:0,col:'#9fe8ff'});}
    }

    // ================= 검은 쌍둥이: 스테이지 01 최종 보스 2마리가 동시에 (둘 다 검은색, stage01.js 의 쌍둥이 보스 틀을 씀) =================
    function twinsStart(){twinsState=1;window.__gdTwinsDown=0;window.__gdBlackTwins=true;K.clearMinions(null);eBullets=[];eLasers=[];gdFinalStage=true;finalBossStart();
        gdCaption(FEM?'검은 기체 둘이 동시에 와! 낫이랑 레이저, 교차 돌진을 조심해!':'검은 기체 두 대가 동시에 덮친다. 부메랑 낫과 교차 돌진에 대비해라.');}
    // ================= 중간 보스: VOID WARDEN =================
    /* 그림에 구워진 체크무늬(흰색·옅은 회색) 배경을 가장자리에서부터 번져 가며 투명하게 지움 */
    function cleanChecker(im){var w=im.naturalWidth||im.width,h=im.naturalHeight||im.height,cv=document.createElement('canvas');cv.width=w;cv.height=h;var x=cv.getContext('2d');x.drawImage(im,0,0);var id=x.getImageData(0,0,w,h),d=id.data,seen=new Uint8Array(w*h),st=[],i;
        function bg(p){var r=d[p*4],g=d[p*4+1],b=d[p*4+2],a=d[p*4+3];if(a<10)return true;var mx=Math.max(r,g,b),mn=Math.min(r,g,b);return mn>178&&mx-mn<16;}
        for(i=0;i<w;i++){st.push(i);st.push((h-1)*w+i);}for(i=0;i<h;i++){st.push(i*w);st.push(i*w+w-1);}
        while(st.length){var p=st.pop();if(seen[p])continue;if(!bg(p))continue;seen[p]=1;d[p*4+3]=0;var px=p%w,py=(p-px)/w;if(px>0)st.push(p-1);if(px<w-1)st.push(p+1);if(py>0)st.push(p-w);if(py<h-1)st.push(p+w);}
        /*겨드랑이 사이처럼 가장자리와 이어지지 않은 속 빈 곳의 체크무늬도 지움: 흰/회색이 크게 뭉친 덩어리만(작은 하이라이트는 남김)*/
        for(i=0;i<w*h;i++){if(seen[i]||!d[i*4+3]||!bg(i))continue;var comp=[],s2=[i];seen[i]=2;while(s2.length){var q=s2.pop();comp.push(q);var qx=q%w,qy=(q-qx)/w;if(qx>0&&!seen[q-1]&&d[(q-1)*4+3]&&bg(q-1)){seen[q-1]=2;s2.push(q-1);}if(qx<w-1&&!seen[q+1]&&d[(q+1)*4+3]&&bg(q+1)){seen[q+1]=2;s2.push(q+1);}if(qy>0&&!seen[q-w]&&d[(q-w)*4+3]&&bg(q-w)){seen[q-w]=2;s2.push(q-w);}if(qy<h-1&&!seen[q+w]&&d[(q+w)*4+3]&&bg(q+w)){seen[q+w]=2;s2.push(q+w);}}
            if(comp.length>220){for(var ci=0;ci<comp.length;ci++){d[comp[ci]*4+3]=0;}}}
        for(i=0;i<w*h;i++){if(d[i*4+3]&&(i%w===0?0:seen[i-1])+(i%w===w-1?0:seen[i+1])+(i>=w?seen[i-w]:0)+(i<w*h-w?seen[i+w]:0)>=2){d[i*4+3]=Math.min(d[i*4+3],140);}}   /*가장자리 반투명 처리*/
        x.putImageData(id,0,0);return cv;}
    var midImg=null;load('./img/stage5_warden.png?v=1',function(im){midImg=cleanChecker(im);try{   /*원본과 너무 같지 않게: 색조를 살짝 틀고 가로로 조금 좁힘(한 번만 구워 둠)*/
        var iw=midImg.naturalWidth||midImg.width,ih=midImg.naturalHeight||midImg.height,cv=document.createElement('canvas');cv.width=Math.round(iw*.86);cv.height=ih;var x=cv.getContext('2d');x.filter='hue-rotate(-105deg) saturate(.55) contrast(1.1) brightness(.9)';x.drawImage(midImg,0,0,cv.width,ih);x.filter='none';midImg=cv;}catch(err){}});
    var MP={sh:[.83,.25],eyeL:[.35,.1],eyeR:[.66,.1],chest:[.5,.27],hand:[.86,.55],tip:[.87,.9]};
    function midBox(b){var iw=midImg?(midImg.naturalWidth||midImg.width):984,ih=midImg?(midImg.naturalHeight||midImg.height):1169,h=b.s,w=h*iw/ih;return{x:b.x-w/2+(b.jx||0),y:b.y-h+(b.jy||0),w:w,h:h};}
    function midPt(b,p){var m=midBox(b),x=m.x+m.w*p[0],y=m.y+m.h*p[1],L=b.lean||0;if(!L)return{x:x,y:y};var dx=x-b.x,dy=y-b.y,cs=Math.cos(L),sn=Math.sin(L);return{x:b.x+dx*cs-dy*sn,y:b.y+dx*sn+dy*cs};}
    /* 빔 소리: 모을 때는 점점 높아지는 윙~ 하는 에너지 소리, 쏠 때는 쿵 울리는 저음 + 지지직 찢는 광선 소리 */
    function beamSnd(ph,dur){
        try{var ac=tsCtx();if(ac.state==='suspended')ac.resume();var t0=ac.currentTime,out=ac.createGain();out.connect(TSOUT);
            if(ph===1){var D=dur,o=ac.createOscillator(),o2=ac.createOscillator(),lp=ac.createBiquadFilter(),g=ac.createGain();lp.type='lowpass';lp.frequency.setValueAtTime(500,t0);lp.frequency.exponentialRampToValueAtTime(5000,t0+D);lp.Q.value=4;
                o.type='sawtooth';o2.type='square';o.frequency.setValueAtTime(110,t0);o.frequency.exponentialRampToValueAtTime(TOUCH?1100:900,t0+D);o2.frequency.setValueAtTime(55,t0);o2.frequency.exponentialRampToValueAtTime(TOUCH?560:450,t0+D);
                g.gain.setValueAtTime(.0001,t0);g.gain.exponentialRampToValueAtTime(.5,t0+D*.95);g.gain.exponentialRampToValueAtTime(.0001,t0+D+.05);out.gain.value=.95;
                var hm=ac.createOscillator(),hg=ac.createGain();hm.type='sawtooth';hm.frequency.setValueAtTime(TOUCH?90:48,t0);hm.frequency.exponentialRampToValueAtTime(TOUCH?200:120,t0+D);hg.gain.setValueAtTime(.0001,t0);hg.gain.exponentialRampToValueAtTime(.7,t0+D*.5);hg.gain.exponentialRampToValueAtTime(.0001,t0+D+.05);var hl=ac.createBiquadFilter();hl.type='lowpass';hl.frequency.value=TOUCH?600:300;hm.connect(hl);hl.connect(hg);hg.connect(out);hm.start(t0);hm.stop(t0+D+.1);   /*웅 하는 낮은 울림*/
                o.connect(lp);o2.connect(lp);lp.connect(g);g.connect(out);o.start(t0);o2.start(t0);o.stop(t0+D+.1);o2.stop(t0+D+.1);}
            else{var D2=dur,ws=ac.createWaveShaper(),cv=new Float32Array(1024);for(var i=0;i<1024;i++){var x=i/512-1;cv[i]=Math.tanh(x*5);}ws.curve=cv;var fg=ac.createGain();fg.gain.setValueAtTime(.0001,t0);fg.gain.exponentialRampToValueAtTime(1,t0+.04);fg.gain.setValueAtTime(.8,t0+D2*.6);fg.gain.exponentialRampToValueAtTime(.0001,t0+D2);ws.connect(fg);fg.connect(out);out.gain.value=1.4;
                [[TOUCH?150:70,'sawtooth'],[TOUCH?154:73,'sawtooth'],[TOUCH?300:140,'square']].forEach(function(v){var o=ac.createOscillator(),og=ac.createGain();o.type=v[1];o.frequency.setValueAtTime(v[0]*2.2,t0);o.frequency.exponentialRampToValueAtTime(v[0],t0+.25);og.gain.value=.45;o.connect(og);og.connect(ws);o.start(t0);o.stop(t0+D2);});
                var nb=ac.createBuffer(1,Math.floor(ac.sampleRate*D2),ac.sampleRate),nd=nb.getChannelData(0);for(var j=0;j<nd.length;j++)nd[j]=Math.random()*2-1;var ns=ac.createBufferSource();ns.buffer=nb;var bp=ac.createBiquadFilter();bp.type='bandpass';bp.frequency.setValueAtTime(3200,t0);bp.frequency.exponentialRampToValueAtTime(900,t0+D2);bp.Q.value=1.1;var ng=ac.createGain();ng.gain.value=.7;ns.connect(bp);bp.connect(ng);ng.connect(ws);ns.start(t0);
                var k=ac.createOscillator(),kg=ac.createGain();k.type='sine';k.frequency.setValueAtTime(TOUCH?130:90,t0);k.frequency.exponentialRampToValueAtTime(TOUCH?60:34,t0+.5);kg.gain.setValueAtTime(1.7,t0);kg.gain.exponentialRampToValueAtTime(.001,t0+.9);k.connect(kg);kg.connect(out);k.start(t0);k.stop(t0+1);var sb=ac.createOscillator(),sg=ac.createGain();sb.type='sine';sb.frequency.value=TOUCH?80:38;sg.gain.setValueAtTime(.0001,t0);sg.gain.exponentialRampToValueAtTime(1,t0+.1);sg.gain.setValueAtTime(.9,t0+D2*.6);sg.gain.exponentialRampToValueAtTime(.0001,t0+D2+.5);sb.connect(sg);sg.connect(out);sb.start(t0);sb.stop(t0+D2+.6);   /*거대한 저음 꼬리*/}
        }catch(err){}
    }
    /* 등장 대사 뒤에 깔리는 무시무시한 저음: 쿵 울리는 충격 + 일그러진 낮은 으르렁 + 금속 울림 */
    /* 대사: 다른 목소리 대사가 끊거나 음성이 아직 안 불러와졌을 때를 대비해, 말이 시작 안 되면 몇 번 더 시도 */
    function wardenSay(txt,tries){
        try{var sp=window.speechSynthesis;if(!sp)return;var go=function(){var u=new SpeechSynthesisUtterance(txt);u.lang='en-US';u.pitch=0;u.rate=.6;u.volume=1;var vs=sp.getVoices().filter(function(v){return /^en/i.test(v.lang);});var mv=vs.filter(function(v){return /male|david|mark|guy|daniel|alex|fred|george|james/i.test(v.name)&&!/female|zira|susan|hazel/i.test(v.name);})[0]||vs[0];if(mv)u.voice=mv;try{sp.cancel();}catch(e1){}try{sp.resume();}catch(e2){}sp.speak(u);
                if(tries>1)setTimeout(function(){if(!sp.speaking&&!sp.pending)wardenSay(txt,tries-1);},700);};
            if(!sp.getVoices().length&&tries>1){sp.onvoiceschanged=function(){sp.onvoiceschanged=null;go();};setTimeout(function(){go();},500);}else go();}catch(err){}
    }
    function scaryVoiceBed(){
        try{var ac=tsCtx();if(ac.state==='suspended')ac.resume();var t0=ac.currentTime,D=3.6,out=ac.createGain();out.gain.setValueAtTime(0,t0);out.gain.linearRampToValueAtTime(TOUCH?.7:.9,t0+.15);out.gain.setValueAtTime(TOUCH?.7:.9,t0+D*.6);out.gain.exponentialRampToValueAtTime(.001,t0+D);
            var ws=ac.createWaveShaper(),cv=new Float32Array(1024);for(var i=0;i<1024;i++){var x=i/512-1;cv[i]=Math.tanh(x*6);}ws.curve=cv;var lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=TOUCH?1400:800;lp.Q.value=5;ws.connect(lp);lp.connect(out);out.connect(TSOUT);
            [[TOUCH?90:48,'sawtooth',.6],[TOUCH?93:50,'sawtooth',.5],[TOUCH?135:72,'square',.3],[TOUCH?180:96,'sawtooth',.25]].forEach(function(v,ix){var o=ac.createOscillator(),og=ac.createGain();o.type=v[1];o.frequency.setValueAtTime(v[0]*1.3,t0);o.frequency.exponentialRampToValueAtTime(v[0],t0+.4);o.frequency.linearRampToValueAtTime(v[0]*.8,t0+D);var l=ac.createOscillator(),lg=ac.createGain();l.frequency.value=13+ix*5;lg.gain.value=v[0]*.07;l.connect(lg);lg.connect(o.frequency);l.start(t0);l.stop(t0+D);og.gain.value=v[2];o.connect(og);og.connect(ws);o.start(t0);o.stop(t0+D);});
            var nb=ac.createBuffer(1,Math.floor(ac.sampleRate*D),ac.sampleRate),nd=nb.getChannelData(0);for(var j=0;j<nd.length;j++)nd[j]=Math.random()*2-1;var ns=ac.createBufferSource();ns.buffer=nb;var bp=ac.createBiquadFilter();bp.type='bandpass';bp.frequency.value=420;bp.Q.value=1.5;var ng=ac.createGain();ng.gain.value=.4;ns.connect(bp);bp.connect(ng);ng.connect(ws);ns.start(t0);
            var k=ac.createOscillator(),kg=ac.createGain();k.type='sine';k.frequency.setValueAtTime(TOUCH?120:80,t0);k.frequency.exponentialRampToValueAtTime(TOUCH?60:30,t0+.7);kg.gain.setValueAtTime(1.2,t0);kg.gain.exponentialRampToValueAtTime(.001,t0+.9);k.connect(kg);kg.connect(TSOUT);k.start(t0);k.stop(t0+1);   /*쿵*/
        }catch(err){}
    }
    function midStart(){
        var e=foeMakeEnemy(25);if(!e)return;K.clearMinions(e);eBullets=[];eLasers=[];gdFinalStage=true;
        mid={e:e,t:0,life:11700,maxLife:11700,wz:16,bz:2.4,bx:0,x:W()/2,y:H()*.5,s:H()*.3,tz:2.5,tx:0,cd:90,atk:null,at:0,hit:0,dying:0,mvT:60,rage:false,vx:0};
        e.enemyx=0;e.enemyy=0;e.enemyw=10;e.enemyh=10;e.enemy_life=mid.life;
        popText.push({x:W()/2,y:H()*.2,text:'WARNING!!!  VOID WARDEN',t:0,col:'#b79aff'});
        gdCaption(FEM?'터널 바닥에서 뭔가 와… 가슴이 빛나면 그 줄에서 벗어나! 쇠사슬 철퇴도 조심해!':'터널 저편에서 거대한 수문장이 걸어온다. 가슴 빔의 줄과 쇠사슬 철퇴를 피해라.');
        snd(window.alam_sound);setTimeout(function(){try{alam_sound.pause();}catch(err){}},2000);
        try{if(window.gdSyn)gdSyn.robotLoad();}catch(err){}   /*등장 대사 녹음을 미리 불러둠*/
        setTimeout(function(){if(!mid||mid.e!==e)return;
            /*(어린아이 목소리처럼 들리던 문제) 브라우저 음성 합성은 기기마다 다른 목소리가 골라져 가늘게 들림 -> 녹음해 둔 대사를 아주 낮고 느리게 + 금속 떨림·찌그러짐으로 재생 (낮고 무서운 남자 기계 목소리)*/
            if(window.gdSyn&&gdSyn.robotSay){try{window.speechSynthesis&&speechSynthesis.cancel();}catch(e3){}gdSyn.robotSay('stop',{rate:.56,gain:1.15,ring:24,tone:1700});}else wardenSay("Stop right there. Don't come any closer.",3);
            scaryVoiceBed();popText.push({x:W()/2,y:H()*.3,text:"Stop right there. Don't come any closer.",t:0,col:'#ff8a8a'});},2600);   /*등장 대사 (저음 기계 느낌)*/
    }
    function midDeathEnd(b,e){e.enemyy=null;e.gdRect=null;mid=null;s5Win={t:0};}
    function midDeath(b,e,c,w,h){
        var d=++b.dying,P=PAL,cx=b.x,cy=b.y-b.s*.5;
        if(d===2){eBullets=[];eLasers=[];b.atk=null;b.chain=null;gdCaption(FEM?'노심이 폭주해! 버텨!':'노심 폭주다. 터진다, 버텨라!');}
        if(d<110){var sh=2+d*.05;b.jx=rnd(-sh,sh);b.jy=rnd(-sh,sh)*.5;if(d%8===3)K.pop(cx+rnd(-.5,.5)*b.s*.5,cy+rnd(-.9,.7)*b.s*.5,b.s*rnd(.08,.13),P,d%16===3);if(d%3===0)K.arcs(cx,cy,b.s*.45,1,P.m);if(d%5===0)K.embers(cx,cy,b.s*.4,2,P.o,1);}
        if(d===110){var big=Math.max(w,h);K.flash(cx,cy,1,P.flash);K.plasma(cx,cy,big*.3,80,P);for(var k=0;k<4;k++){var a=k/4*6.283;K.plasma(cx+Math.cos(a)*b.s*.3,cy+Math.sin(a)*b.s*.25,b.s*rnd(.25,.4),rnd(50,70),P,4+k*3);}
            K.ring(cx,cy,big*1.2,28,P.m,32);K.ring(cx,cy,big*.7,14,P.c,26,6);K.bits(cx,cy,40,b.s*.03,P,18);K.arcs(cx,cy,b.s*1.2,12,P.m);K.embers(cx,cy,b.s*.7,60,P.o,1.5);camKick=Math.max(camKick||0,2);shakeUntil=Math.max(shakeUntil||0,gameTime+60);K.sfx(true);}
        if(d<110)drawMid(c,b,1);
        if(d>170)midDeathEnd(b,e);
    }
    function drawChain(c,x0,y0,x1,y1,s,t,spin){
        var L=Math.hypot(x1-x0,y1-y0),n=Math.max(4,Math.round(L/(s*.075))),a=Math.atan2(y1-y0,x1-x0);
        /*길게 뻗은 검은 마디 팔: 어깨에서 끝까지 이어 붙인 블록(조금씩 굵기가 줄어듦)*/
        c.save();for(var i=0;i<=n;i++){var k=i/n,x=x0+(x1-x0)*k,y=y0+(y1-y0)*k,ls=s*.05*(1.15-k*.45),wob=Math.sin(t*.25+i*.9)*ls*.12;
            c.save();c.translate(x,y);c.rotate(a);c.fillStyle=i%2?'#15161c':'#262833';c.fillRect(-ls*.9,-ls*1.1+wob,ls*1.8,ls*2.2);c.fillStyle='#4b3f63';c.fillRect(-ls*.9,-ls*1.1+wob,ls*1.8,ls*.35);c.strokeStyle='#07070a';c.lineWidth=Math.max(1,ls*.2);c.strokeRect(-ls*.9,-ls*1.1+wob,ls*1.8,ls*2.2);c.restore();}
        c.restore();}
    function drawMace(c,x,y,r,t,a){c.save();c.translate(x,y);c.rotate(a||0);   /*팔 끝의 커다란 주먹: 마디 손가락 + 붉은 빛*/
        c.fillStyle='#1b1c24';c.strokeStyle='#08080b';c.lineWidth=Math.max(1,r*.12);c.beginPath();c.moveTo(-r*.5,-r*.9);c.lineTo(r*.7,-r*1.05);c.lineTo(r*1.25,-r*.4);c.lineTo(r*1.25,r*.4);c.lineTo(r*.7,r*1.05);c.lineTo(-r*.5,r*.9);c.closePath();c.fill();c.stroke();
        for(var f=0;f<4;f++){var fy=-r*.72+f*r*.48;c.fillStyle=f%2?'#2b2d39':'#3a3450';c.fillRect(r*.45,fy,r*.95,r*.36);c.strokeRect(r*.45,fy,r*.95,r*.36);}
        c.globalCompositeOperation='lighter';var gl=c.createRadialGradient(0,0,0,0,0,r*1.7);gl.addColorStop(0,'rgba(255,90,90,.3)');gl.addColorStop(1,'rgba(255,60,60,0)');c.fillStyle=gl;c.fillRect(-r*1.8,-r*1.8,r*3.6,r*3.6);c.restore();}
    function midDecor(c,b,m){
        function P(x,y){return{x:m.x+m.w*x,y:m.y+m.h*y};}
        function spike(x0,y0,x1,y1,x2,y2,col){var a=P(x0,y0),q=P(x1,y1),z=P(x2,y2),g=c.createLinearGradient(a.x,a.y,q.x,q.y);g.addColorStop(0,'#2b2e3a');g.addColorStop(1,col||'#0b0c10');c.fillStyle=g;c.strokeStyle='#05060a';c.lineWidth=Math.max(1,m.h*.004);c.beginPath();c.moveTo(a.x,a.y);c.lineTo(q.x,q.y);c.lineTo(z.x,z.y);c.closePath();c.fill();c.stroke();}
        spike(.36,.1,.24,-.04,.44,.06);spike(.64,.1,.76,-.04,.56,.06);   /*머리 뒤로 젖힌 두 뿔*/
        spike(.46,.07,.5,-.07,.54,.07,'#4a4f64');   /*가운데 긴 뿔*/
        spike(.16,.16,.04,.04,.26,.1);spike(.84,.16,.96,.05,.74,.1);   /*어깨 가시*/
        var a=P(.5,.5),g=c.createLinearGradient(P(.3,.5).x,0,P(.7,.5).x,0);g.addColorStop(0,'rgba(120,110,170,0)');g.addColorStop(.5,'rgba(190,170,255,.55)');g.addColorStop(1,'rgba(120,110,170,0)');c.fillStyle=g;c.fillRect(P(.3,.47).x,P(.3,.47).y,m.w*.4,m.h*.012);c.fillRect(P(.34,.5).x,P(.34,.5).y,m.w*.32,m.h*.008);   /*배 가로 빛줄*/
    }
    /* 철퇴 팔: 원본 그림의 어깨·윗팔 조각과 끝 뭉치 조각을 오려서, 그 사이를 마디 사슬로 잇고 휘두르는 방향으로 돌려 그림 (정지 자세 그림과 이질감 없이) */
    /* 유도 핵: 플레이어 쪽으로 방향을 조금씩 틀며 가속. 닿으면 폭발(체력 2칸), 검으로 받아치면 사라지고 1칸 회복, 약 4초 지나면 저절로 터짐 */
    function orbUpdate(b,e,pc){
        if(!b.orbs||!b.orbs.length)return;var c=Context,keep=[];
        for(var i=0;i<b.orbs.length;i++){var o=b.orbs[i];o.t++;var a=Math.atan2(o.vy,o.vx),dd0=Math.hypot(pc.x-o.x,pc.y-o.y),ofk=Math.min(1,dd0/320),gx=pc.x+(o.ox||0)*ofk+Math.cos(o.t*.07+(o.wp||0))*40*ofk,gy=pc.y+(o.oy||0)*ofk+Math.sin(o.t*.09+(o.wp||0))*30*ofk,ta=angTo(o.x,o.y,gx,gy),da=Math.atan2(Math.sin(ta-a),Math.cos(ta-a)),trn=o.t<(o.fr||0)?.012:(o.tr||.08),sp=Math.min((b.rage?11:9)*(o.ms||1),Math.hypot(o.vx,o.vy)+.1);a+=Math.max(-trn,Math.min(trn,da));   /*흩어져서 공격: 처음엔 부채꼴로 바깥쪽으로 퍼져 날아가다가(fr) 저마다 다른 꺾임·속도·조준 오프셋으로 사방에서 파고듦*/ o.vx=Math.cos(a)*sp;o.vy=Math.sin(a)*sp;o.x+=o.vx;o.y+=o.vy;
            var R=Math.max(10,o.r)*(1+.15*Math.sin(o.t*.6)),near=Math.hypot(pc.x-o.x,pc.y-o.y)<R*1.6+playerWidth*.3,boom=o.t>240;
            if(near&&typeof lastSlash!=='undefined'&&gameTime-lastSlash<16){gdClash(e);popText.push({x:o.x,y:o.y-40,text:'DEFLECT!  +1',t:0,col:'#9fe8ff'});K.ring(o.x,o.y,R*3,5,'255,255,220',16);burst(o.x,o.y,'255,200,150',20);continue;}
            if((near&&K.canHitPlayer())||boom){b.mblast={x:o.x,y:o.y,t:0,r:b.s*.3};burst(o.x,o.y,'255,150,70',36);K.ring(o.x,o.y,b.s*.3,7,'255,140,80',20);snd(window.crash02_sound);camKick=Math.max(camKick||0,1.2);shakeUntil=Math.max(shakeUntil||0,gameTime+22);
                if(near&&K.canHitPlayer()){hurt(e,1);popText.push({x:pc.x,y:pc.y-80,text:'CORE HIT!  -2',t:0,col:'#ff6a4a'});}continue;}
            c.save();c.globalCompositeOperation='lighter';for(var tr=1;tr<=5;tr++){var tx=o.x-o.vx*tr*2.2,ty=o.y-o.vy*tr*2.2;c.fillStyle='rgba(255,'+(90-tr*12)+',40,'+(.35-tr*.06)+')';c.beginPath();c.arc(tx,ty,R*(1-tr*.13),0,6.2832);c.fill();}
            var g1=c.createRadialGradient(o.x,o.y,0,o.x,o.y,R*2.2);g1.addColorStop(0,'rgba(255,70,40,.5)');g1.addColorStop(1,'rgba(200,0,0,0)');c.fillStyle=g1;c.beginPath();c.arc(o.x,o.y,R*2.2,0,6.2832);c.fill();
            var g2=c.createRadialGradient(o.x,o.y,0,o.x,o.y,R);g2.addColorStop(0,'rgba(255,255,235,.98)');g2.addColorStop(.4,'rgba(255,190,140,.9)');g2.addColorStop(.8,'rgba(255,60,40,.7)');g2.addColorStop(1,'rgba(220,20,20,0)');c.fillStyle=g2;c.beginPath();c.arc(o.x,o.y,R,0,6.2832);c.fill();c.restore();keep.push(o);}
        b.orbs=keep;
    }
    function drawWardenArm(c,b,m){
        if(!midImg)return;var iw=midImg.width,ih=midImg.height,S=midPt(b,MP.sh),T=b.chain,a=Math.atan2(T.y-S.y,T.x-S.x),dist=Math.hypot(T.x-S.x,T.y-S.y),sc=m.w/iw;
        var UL=Math.min(dist*.45,b.s*.28),E={x:S.x+Math.cos(a)*UL,y:S.y+Math.sin(a)*UL};
        /*사슬: 팔꿈치에서 끝, 휘두르는 힘에 따라 물결치듯 휘어짐*/
        var L=Math.hypot(T.x-E.x,T.y-E.y),cnt=Math.max(3,Math.round(L/(b.s*.062))),amp=Math.min(b.s*.14,L*.16)*(b.arch||1),px=-Math.sin(a),py=Math.cos(a);
        c.save();for(var i=0;i<=cnt;i++){var k=i/cnt,wv=Math.sin(k*Math.PI)*amp*Math.sin(b.t*.22-k*3),x=E.x+(T.x-E.x)*k+px*wv,y=E.y+(T.y-E.y)*k+py*wv,ls=b.s*.036*(1.1-k*.2);
            c.save();c.translate(x,y);c.rotate(a);var lw=i%2?ls*.62:ls*1.5,lh=ls*1.05;   /*마디마다 옆면 고리/정면 고리가 번갈아: 쇠사슬 느낌*/
            c.fillStyle=i%2?'#5a5e66':'#7a7e88';c.strokeStyle='#14151a';c.lineWidth=Math.max(1,ls*.2);c.beginPath();c.ellipse(0,0,lw*1.05,lh,0,0,6.2832);c.fill();c.stroke();
            c.fillStyle='#22242b';c.beginPath();c.ellipse(0,0,lw*.5,lh*.5,0,0,6.2832);c.fill();c.fillStyle='rgba(235,238,245,.35)';c.fillRect(-lw*.7,-lh*.9,lw*1.4,Math.max(1,ls*.14));c.restore();}
        c.restore();
        /*어깨와 윗팔 조각 (어깨를 축으로 돌림)*/
        c.save();c.translate(S.x,S.y);c.rotate(a-1.4);c.drawImage(midImg,iw*.72,ih*.1,iw*.27,ih*.44,-iw*.11*sc,-ih*.15*sc,iw*.27*sc,ih*.44*sc);c.restore();
        /*끝 뭉치(철퇴 머리) 조각: 끝으로 갈수록 크게*/
        var ha=Math.atan2(T.y-E.y,T.x-E.x);c.save();c.translate(T.x,T.y);c.rotate(ha-1.5+Math.sin(b.t*.3)*.15);var tw=iw*.22*sc*1.15,th=ih*.22*sc*1.15;c.drawImage(midImg,iw*.76,ih*.76,iw*.22,ih*.22,-tw/2,-th*.55,tw,th);c.restore();
        /*철퇴 머리 안쪽 핵이 붉게 빛남 (가슴 노심처럼 가운데는 하얗고 바깥은 빨강). 머리 그림은 그대로 보이게 작게, 머리와 함께 돎*/
        if(b.coreOut)return;   //핵이 떨어져 나간 동안엔 끝이 빛나지 않음
        var lowL=b.life<b.maxLife/3,gp=.85+.15*Math.sin(b.t*(lowL?.8:.35)),gr=Math.min(tw,th)*(lowL?.3:.2)*gp;   //(체력 1/3 이하) 핵이 더 크고 빠르게 깜빡임 = 폭발 예고
       c.save();c.translate(T.x,T.y);c.rotate(ha-1.5+Math.sin(b.t*.3)*.15);c.translate(0,-th*.05);c.globalCompositeOperation='lighter';
        var gg=c.createRadialGradient(0,0,0,0,0,gr*1.8);gg.addColorStop(0,'rgba(255,60,40,.45)');gg.addColorStop(1,'rgba(200,0,0,0)');c.fillStyle=gg;c.beginPath();c.arc(0,0,gr*1.8,0,6.2832);c.fill();
        var gc=c.createRadialGradient(0,0,0,0,0,gr);gc.addColorStop(0,'rgba(255,255,235,.95)');gc.addColorStop(.35,'rgba(255,190,140,.9)');gc.addColorStop(.75,'rgba(255,60,40,.75)');gc.addColorStop(1,'rgba(220,20,20,0)');c.fillStyle=gc;c.beginPath();c.ellipse(0,0,gr*1.15,gr*.8,0,0,6.2832);c.fill();c.restore();
    }
    /* 오른팔(그림 왼쪽) 칼 연장: 원래 칼끝에서 이어 붙여 더 길고 날카롭게. 어깨를 축으로 팔과 함께 돌아감 */
    function bladeExt(c,m,rot){
        var px=m.x+m.w*.25,py=m.y+m.h*.24;c.save();c.translate(px,py);c.rotate(rot);
        var x0=-.16*m.w,y0=.46*m.h,x1=-.27*m.w,y1=.46*m.h+.34*m.h,hw=m.w*.045,g=c.createLinearGradient(x0-hw,y0,x0+hw,y0);g.addColorStop(0,'#14161c');g.addColorStop(.55,'#3a3f4c');g.addColorStop(1,'#0a0b10');
        c.beginPath();c.moveTo(x0-hw,y0);c.lineTo(x1,y1);c.lineTo(x0+hw*1.1,y0);c.closePath();c.fillStyle=g;c.fill();c.strokeStyle='#05060a';c.lineWidth=Math.max(1,m.w*.004);c.stroke();
        c.strokeStyle='rgba(190,205,235,.55)';c.lineWidth=Math.max(1,m.w*.004);c.beginPath();c.moveTo(x0+hw*.9,y0);c.lineTo(x1+m.w*.004,y1-m.h*.01);c.stroke();
        c.restore();
    }
    function drawMid(c,b,alpha){   /*진공이라 벽 쪽으로 몸을 기울여 서 있음: 발밑을 축으로 전체를 기울여 그림*/
        c.save();c.translate(b.x,b.y);c.rotate(b.lean||0);c.translate(-b.x,-b.y);drawMid0(c,b,alpha);c.restore();
    }
    function drawMid0(c,b,alpha){
        var m=midBox(b);c.save();
        //발밑 그림자
        c.globalAlpha=.4*alpha;c.fillStyle='#000';c.beginPath();c.ellipse(b.x,b.y,m.w*.42,m.h*.05,0,0,6.283);c.fill();
        c.globalAlpha=alpha;
        if(b.hit>0){c.filter='brightness(1.7)';}
        if(midImg){if((b.spread>.02||b.armL)&&!b.chain){var iw3=midImg.width,ih3=midImg.height,sp=(b.spread||0)*.42,Lx=.27,Rx=.74;   /*양팔을 벌림: 몸통은 그대로, 양쪽 팔 조각을 어깨를 축으로 바깥으로 젖힘*/
            c.drawImage(midImg,iw3*Lx,0,iw3*(Rx-Lx),ih3,m.x+m.w*Lx,m.y,m.w*(Rx-Lx),m.h);
            bladeExt(c,m,-sp+(b.armL||0));c.save();c.translate(m.x+m.w*.25,m.y+m.h*.24);c.rotate(-sp+(b.armL||0));c.drawImage(midImg,0,0,iw3*(Lx+.03),ih3,-m.w*.25,-m.h*.24,m.w*(Lx+.03),m.h);c.restore();
            c.save();c.translate(m.x+m.w*.8,m.y+m.h*.24);c.rotate(sp);c.drawImage(midImg,iw3*(Rx-.03),0,iw3*(1-Rx+.03),ih3,m.w*(Rx-.03)-m.w*.8,-m.h*.24,m.w*(1-Rx+.03),m.h);c.restore();}
        else if(b.chain){var iw2=midImg.width,ih2=midImg.height,cw=.73;c.drawImage(midImg,0,0,iw2*cw,ih2,m.x,m.y,m.w*cw,m.h);bladeExt(c,m,0);}else{c.drawImage(midImg,m.x,m.y,m.w,m.h);bladeExt(c,m,0);}}
        midDecor(c,b,m);   /*덧붙인 자체 장식: 원본과 다른 실루엣*/
        c.filter='none';c.restore();
        //빛나는 눈(가슴 노심)
        var ch=midPt(b,MP.chest),pw=(b.atk==='beam'&&b.at<b.chargeEnd)?b.at/b.chargeEnd:(b.atk==='beam'?1:0);
        c.save();c.globalCompositeOperation='lighter';var gr=m.h*(.07+.1*pw),g=c.createRadialGradient(ch.x,ch.y,0,ch.x,ch.y,gr*2);g.addColorStop(0,'rgba(235,225,255,'+(.6+.4*pw)+')');g.addColorStop(.4,'rgba(150,90,255,'+(.5+.4*pw)+')');g.addColorStop(1,'rgba(120,60,255,0)');c.fillStyle=g;c.fillRect(ch.x-gr*2,ch.y-gr*2,gr*4,gr*4);c.restore();
        if(b.chain)drawWardenArm(c,b,m);
    }
    function midUpdate(e){
        var b=mid;if(!b||b.e!==e){e.enemyy=null;e.gdRect=null;return;}
        var c=Context,w=W(),h=H(),pc=playerCenter();b.t++;gdEnsureListed(e,false);
        if(b.dying){midDeath(b,e,c,w,h,pc);return;}
        if(b.hit>0)b.hit--;
        if(!b.rage&&b.life<b.maxLife*.5){b.rage=true;popText.push({x:b.x,y:b.y-b.s,text:'BERSERK',t:0,col:'#ff4a3a'});gdCaption(FEM?'광폭화야! 공격이 훨씬 빨라졌어!':'광폭화했다! 모든 공격이 더 빠르고 길어진다.');camKick=Math.max(camKick||0,.8);shakeUntil=Math.max(shakeUntil||0,gameTime+30);}
        //등장: 터널 저편에서 바닥을 밟고 걸어 나옴 (깊이 16 -> 2.5)
        if(b.t<260){var k=b.t/260,ek=k*k*(3-2*k);b.wz=16+(b.bz-16)*ek;}
        else{ //느리게 좌우·앞뒤로 걸음
            if(--b.mvT<=0){b.mvT=b.rage?95+(Math.random()*70|0):170+(Math.random()*120|0);b.tx=rnd(-.92,.92);b.tz=rnd(1.8,5.2);}
            b.bx+=(b.tx-b.bx)*(b.rage?.02:.011);b.lean=(b.lean||0)+((-b.bx*.55+Math.sin(b.t*.14)*.025*Math.min(1,Math.abs(b.tx-b.bx)*8))-(b.lean||0))*.07;var hiP=Math.max(0,Math.min(1,(h*.58-pc.y)/(h*.38)));b.bz+=((b.tz+hiP*3.4)-b.bz)*(hiP>0||b.bz>b.tz+.3?.007:.011);   /*플레이어가 화면 위쪽으로 올라가면 보스가 천천히 물러나 작아짐*/b.wz=b.bz;}
        var p=at(b.wz,b.bx,0),sc=p.s;b.s=sc*1.85;b.x=p.x;b.y=p.y+sc*.05;
        if(b.t%36===0&&b.t<260){shakeUntil=Math.max(shakeUntil||0,gameTime+8);camKick=Math.max(camKick||0,.15+.3*(b.t/260));}
        //공격
        if(b.t>=260){
            if(!b.atk&&--b.cd<=0){var lowp=b.life<b.maxLife*.3,pool=lowp?['storm','mace','storm','beam','storm','blade','storm','mace']:b.rage?['mace','beam','mace','blade','mace','storm','beam','mace','blade','eyes']:['mace','beam','mace','eyes','blade','mace','storm','beam'];b.atk=pool[Math.floor(Math.random()*pool.length)];b.at=0;if(b.last===b.atk&&b.atk!=='mace'&&!(lowp&&b.atk==='storm'))b.atk=pool[Math.floor(Math.random()*pool.length)];if(b.nextAtk){b.atk=b.nextAtk;b.nextAtk=null;}   /*(철퇴 던지기를 더 자주) 공격 고르기: 던지기(mace) 비중을 크게, 돌리기(storm) 뒤에는 바로 던지기*/ b.last=b.atk;}
            if(b.atk)midAttack(b,e,pc,w,h);
        }
        if(b.atk!=='beam'&&b.spread)b.spread=Math.max(0,b.spread-.06);
        waveUpdate(b,e,pc,w,h);
        orbUpdate(b,e,pc);
        if(b.mblast){var X=b.mblast;X.t++;var kx=X.t/40;if(kx>=1)b.mblast=null;else{var c2=Context;c2.save();c2.globalCompositeOperation='lighter';var rr=X.r*(.5+1.1*Math.sqrt(kx)),gx=c2.createRadialGradient(X.x,X.y,0,X.x,X.y,rr);gx.addColorStop(0,'rgba(255,250,220,'+(1-kx)+')');gx.addColorStop(.35,'rgba(255,170,80,'+(.85*(1-kx))+')');gx.addColorStop(.7,'rgba(230,50,30,'+(.5*(1-kx))+')');gx.addColorStop(1,'rgba(120,0,0,0)');c2.fillStyle=gx;c2.beginPath();c2.arc(X.x,X.y,rr,0,6.2832);c2.fill();c2.restore();}}   /*철퇴 폭발 불덩이*/
        drawMid(c,b,b.t<60?b.t/60:1);
        var m=midBox(b);setR(e,m.x+m.w*.2,m.y+m.h*.08,m.w*.6,m.h*.86,b.life);
        K.gauge(b,'VOID WARDEN','#7a1a2a','#9a5aff');
    }
    /* 검기 갱신: 초승달 모양 기운이 앞으로 날아가며 점점 커지고, 닿으면 피해. 검으로 쳐내면 사라지며 체력 회복 */
    function waveUpdate(b,e,pc,w,h){
        if(!b.waves||!b.waves.length)return;var c=Context,keep=[];
        for(var i=0;i<b.waves.length;i++){var q=b.waves[i];q.t++;q.x+=Math.cos(q.a)*q.v;q.y+=Math.sin(q.a)*q.v;q.v+=.12;var r=q.s*(1+q.t*.006);
            c.save();c.translate(q.x,q.y);c.rotate(q.a);c.globalCompositeOperation='lighter';
            for(var L=0;L<3;L++){c.beginPath();c.arc(-r*(.35+L*.07),0,r*(1-L*.08),-1.15,1.15);c.arc(-r*(.1+L*.04),0,r*(.9-L*.08),1.1,-1.1,true);c.closePath();c.fillStyle=L===0?'rgba(255,120,70,.28)':(L===1?'rgba(255,190,130,.5)':'rgba(255,245,225,.85)');c.fill();}
            c.restore();
            var dd=Math.hypot(pc.x-q.x,pc.y-q.y),near=dd<r*.6+playerWidth*.3;
            if(!q.hit&&near&&K.canHitPlayer()){q.hit=1;if(typeof lastSlash!=='undefined'&&gameTime-lastSlash<18){gdClash(e);popText.push({x:q.x,y:q.y-40,text:'DEFLECT!  +1',t:0,col:'#9fe8ff'});K.ring(q.x,q.y,r,5,'255,255,220',16);}else{hurt(e,1);popText.push({x:pc.x,y:pc.y-80,text:'SWORD WAVE!',t:0,col:'#ffb04a'});burst(pc.x,pc.y,'255,170,110',22);camKick=Math.max(camKick||0,1);snd(window.crash02_sound);}continue;}
            if(q.t<260&&q.x>-r*2&&q.x<w+r*2&&q.y>-r*2&&q.y<h+r*2)keep.push(q);}
        b.waves=keep;
    }
    function midAttack(b,e,pc,w,h){
        b.at++;var done=false,c=Context,ch=midPt(b,MP.chest);
        if(b.atk==='beam'){   //빔 3줄 동시: 가슴 중앙 + 양쪽 어깨 포신. 모으는 동안 따라가다가 마지막에 고정 -> 굵은 빔이 서로 엇갈려 쓸고 감
            b.spread=Math.min(1,(b.spread||0)+.045);
            var oL=midPt(b,MP.eyeL),oR=midPt(b,MP.eyeR),orgs=[ch,oL,oR];oL.x-=b.s*.1*b.spread;oR.x+=b.s*.1*b.spread;oL.y-=b.s*.03*b.spread;oR.y-=b.s*.03*b.spread;
            if(b.at===1){b.chargeEnd=b.rage?70:84;b.fireEnd=b.chargeEnd+(b.rage?50:56);b.bAngs=[0,0,0];for(var a0=0;a0<3;a0++)b.bAngs[a0]=angTo(orgs[a0].x,orgs[a0].y,pc.x,pc.y);beamSnd(1,(b.chargeEnd||80)/60);gdEnemySfx('lcharge');popText.push({x:ch.x,y:ch.y-b.s*.3,text:'TRIPLE BEAM!',t:0,col:'#ff6a6a'});b.beamHit=0;}
            var len=Math.max(w,h)*1.7,ws=[64,46,46],sw=b.rage?.5:.36;
            if(b.at<=b.chargeEnd){if(b.at<=b.chargeEnd-34)for(var a1=0;a1<3;a1++)b.bAngs[a1]=angTo(orgs[a1].x,orgs[a1].y,pc.x,pc.y);
                for(var q0=0;q0<3;q0++)drawBeam(c,orgs[q0].x,orgs[q0].y,b.bAngs[q0],len,ws[q0],true,b.at/b.chargeEnd,'170,110,255');}
            else if(b.at<=b.fireEnd){var kk=(b.at-b.chargeEnd)/(b.fireEnd-b.chargeEnd);
                if(b.at===b.chargeEnd+1){beamSnd(2,(b.fireEnd-b.chargeEnd)/60+.25);gdEnemySfx('aalaser');camKick=Math.max(camKick||0,1.1);shakeUntil=Math.max(shakeUntil||0,gameTime+(b.fireEnd-b.chargeEnd));try{gdVibrate(250);}catch(err){}}
                var dirs=[1,1,-1];   //가슴은 오른쪽으로, 왼쪽 어깨는 오른쪽으로, 오른쪽 어깨는 왼쪽으로 -> 가운데에서 엇갈림
                for(var q=0;q<3;q++){var ang=b.bAngs[q]+(kk-.5)*sw*dirs[q]*(q===0?.8:1.2);drawBeam(c,orgs[q].x,orgs[q].y,ang,len,ws[q],false,kk,q===0?'170,110,255':'130,140,255');
                    if(!b.beamHit&&K.canHitPlayer()){var x1=orgs[q].x+Math.cos(ang)*len,y1=orgs[q].y+Math.sin(ang)*len;if(segD(pc.x,pc.y,orgs[q].x,orgs[q].y,x1,y1)<ws[q]*.45+playerWidth*.3){b.beamHit=1;hurt(e,q===0?3:2);popText.push({x:pc.x,y:pc.y-80,text:'BEAM HIT!',t:0,col:'#ff6a6a'});K.ring(pc.x,pc.y,b.s*.6,6,'255,120,120',16);camKick=Math.max(camKick||0,1.2);}}}
                if(b.at%3===0)for(var q2=0;q2<3;q2++)K.embers(orgs[q2].x,orgs[q2].y,b.s*.06,2,'255,120,90',1.3);}
            else done=true;}
        else if(b.atk==='mace'){   //왼팔 철퇴: 어깨에서 팔(검은 마디 사슬)이 길게 뻗어 나감 -> 플레이어 쪽으로 쭉 뻗음 -> 가로로 쓸어감 -> 감아올림
            var sh=midPt(b,MP.sh);
            if(b.at===1){b.mace={tx:pc.x,ty:pc.y,sweep:(Math.random()<.5?1:-1),sw:(.35+Math.random()*.6)*(b.rage?1.5:1),zz:2+Math.floor(Math.random()*3),za:(Math.random()<.5?-1:1)*(.06+Math.random()*.14),ox:(Math.random()-.5)*w*(b.rage?.5:.3),oy:(Math.random()-.5)*h*.12,hit:0};b.arch=.8+Math.random()*1.6;gdEnemySfx('lcharge');popText.push({x:sh.x,y:sh.y-b.s*.2,text:'ARM WHIP!',t:0,col:'#ffb04a'});}
            var T1=(b.rage?14:22)+(b.mace.zz*3),T2=T1+(b.rage?13:26)+(b.mace.zz*2),T3=T2+(b.rage?30:32)+(b.mace.zz*(b.rage?6:4)),T4=T3+26+(b.mace.zz*2),M=b.mace,R=b.s*.09,mx,my;
            if(b.at<=T1){var kk1=b.at/T1,ek1=kk1*kk1*(3-2*kk1),a0=b.at*.5,tp0=midPt(b,MP.tip),cxp=sh.x+b.s*.16+Math.cos(a0)*b.s*.3,cyp=sh.y-b.s*.1+Math.sin(a0)*b.s*.22;mx=tp0.x+(cxp-tp0.x)*ek1;my=tp0.y+(cyp-tp0.y)*ek1;M.tx=pc.x;M.ty=pc.y;b.arch=1;}
            else if(b.at<=T2){var k2=(b.at-T1)/(T2-T1),ek2=1-Math.pow(1-k2,2),zg=Math.sin(k2*Math.PI*M.zz)*w*M.za*(1-k2*.4);mx=sh.x+(M.tx+M.ox*.5-sh.x)*ek2+zg;my=sh.y+(M.ty+M.oy-sh.y)*ek2+Math.cos(k2*Math.PI*M.zz)*h*M.za*.35;}
            else if(b.at<=T3){var k3=(b.at-T2)/(T3-T2);mx=M.tx+M.ox*.5+M.sweep*(k3-.3)*w*M.sw+Math.sin(k3*Math.PI*M.zz)*w*M.za*.5;my=M.ty+M.oy+Math.sin(k3*Math.PI*(1+M.zz*.5))*h*(.04+Math.abs(M.za)*.5);}
            else{var k4=(b.at-T3)/(T4-T3),ek4=k4*k4;var lx=M.tx+M.ox*.5+M.sweep*.4*w*M.sw,ly=M.ty+M.oy,tp1=midPt(b,MP.tip);mx=lx+(tp1.x-lx)*ek4;my=ly+(tp1.y-ly)*ek4;}
            b.chain={x:mx,y:my};
            /*(체력 1/3 이하) 던진 철퇴 끝(붉게 빛나는 핵)이 닿는 순간 폭발: 둘레에 있으면 피해. 폭발 직전 핵이 더 크게 깜빡여 예고*/
            if(b.life<b.maxLife/3&&b.at===T2){var XR=b.s*.38;b.mblast={x:mx,y:my,t:0,r:XR};burst(mx,my,'255,150,70',40);burst(mx,my,'255,240,200',18);K.ring(mx,my,XR,7,'255,140,80',22);
                popText.push({x:mx,y:my-50,text:'BLAST!',t:0,col:'#ff7a4a'});camKick=Math.max(camKick||0,1.3);shakeUntil=Math.max(shakeUntil||0,gameTime+26);snd(window.crash02_sound);try{gdVibrate(160);}catch(err){}
                if(K.canHitPlayer()&&Math.hypot(pc.x-mx,pc.y-my)<XR+playerWidth*.3){hurt(e,1);popText.push({x:pc.x,y:pc.y-80,text:'MACE BLAST!',t:0,col:'#ff6a4a'});burst(pc.x,pc.y,'255,170,90',24);}}
            if(b.at>T1&&b.at<=T3&&!M.hit&&typeof lastSlash!=='undefined'&&gameTime-lastSlash<24&&Math.hypot(pc.x-mx,pc.y-my)<R*2.8+playerWidth*1.1){M.hit=1;gdClash(e);b.at=Math.max(b.at,T3);popText.push({x:mx,y:my-40,text:'DEFLECT!  +1',t:0,col:'#9fe8ff'});K.ring(mx,my,b.s*.35,5,'255,255,220',16);camKick=Math.max(camKick||0,.8);}   /*검으로 쳐내면 튕겨나가고 체력 1칸 회복*/
            if(b.at>T1&&b.at<=T3&&!M.hit&&K.canHitPlayer()){var tipHit=Math.hypot(pc.x-mx,pc.y-my)<R*1.6+playerWidth*.22;if(tipHit||segD(pc.x,pc.y,sh.x,sh.y,mx,my)<6+playerWidth*.12){   /*철퇴 끝(붉은 빛)에 스치면 체력 2칸, 사슬에 맞으면 1칸*/
                if(typeof lastSlash!=='undefined'&&gameTime-lastSlash<24){M.hit=1;gdClash(e);b.at=Math.max(b.at,T3);popText.push({x:mx,y:my-40,text:'DEFLECT!  +1',t:0,col:'#9fe8ff'});K.ring(mx,my,b.s*.35,5,'255,255,220',16);}   /*검으로 쳐내면 튕겨 돌아가고 체력 +1*/
                else{M.hit=1;hurt(e,tipHit?1:0);popText.push({x:pc.x,y:pc.y-80,text:tipHit?'CRUSH!  -2':'CHAIN HIT!',t:0,col:'#ffb04a'});burst(pc.x,pc.y,'255,180,90',26);K.ring(pc.x,pc.y,b.s*.5,6,'255,200,140',18);camKick=Math.max(camKick||0,1.1);shakeUntil=Math.max(shakeUntil||0,gameTime+26);snd(window.crash02_sound);}}}
            if(b.at>T4){b.chain=null;done=true;}}
        else if(b.atk==='blade'){   /*오른팔(그림 왼쪽)의 큰 칼 베기: 칼을 머리 위로 치켜들었다가 앞으로 크게 내리그음. 베는 순간 초승달 모양 참격이 플레이어 쪽으로 날아감. 광폭화하면 연속 두 번*/
            var BS=midPt(b,[.25,.24]),W1=b.rage?28:40,W2=W1+(b.rage?8:10),W3=W2+(b.rage?16:22),Wn=b.rage?2:1,PH=W3+Wn*0,sw=Math.floor(b.at/1);
            if(b.at===1){b.bl={n:0,hit:0,t0:1,tz:b.tz};b.tz=1.8;popText.push({x:BS.x,y:BS.y-b.s*.4,text:'BLADE!!',t:0,col:'#ff9a6a'});gdEnemySfx('lcharge');}
            var bl=b.bl,lt=b.at-bl.t0,r0=-.1,r1=2.1,r2=5.5,rot2,ph;
            if(lt<=W1){var kk=lt/W1;rot2=r0+(r1-r0)*(kk*kk*(3-2*kk));ph=0;}
            else if(lt<=W2){rot2=r1+(r2-r1)*((lt-W1)/(W2-W1))*((lt-W1)/(W2-W1)*.4+.6);ph=1;}
            else{var kr=Math.min(1,(lt-W2)/20);rot2=r2+(6.2832-r2)*kr;ph=2;}
            b.armL=rot2;var ang3=Math.PI/2+rot2,BL=b.s*1.15,tipx=BS.x+Math.cos(ang3)*BL,tipy=BS.y+Math.sin(ang3)*BL;
            if(ph===0&&lt>W1-26){c.save();c.globalCompositeOperation='lighter';c.strokeStyle='rgba(255,140,100,'+(.2+.4*(lt-(W1-26))/26)+')';c.lineWidth=Math.max(3,b.s*.03);c.setLineDash([14,10]);c.beginPath();c.moveTo(BS.x,BS.y);c.lineTo(BS.x+Math.cos(Math.PI/2+r2*.85)*BL*1.2,BS.y+Math.sin(Math.PI/2+r2*.85)*BL*1.2);c.stroke();c.restore();}   /*내리그을 방향 예고선*/
            if(ph===1){c.save();c.globalCompositeOperation='lighter';c.strokeStyle='rgba(255,170,120,.8)';c.lineWidth=Math.max(4,b.s*.035);c.beginPath();c.moveTo(BS.x+Math.cos(ang3)*BL*.4,BS.y+Math.sin(ang3)*BL*.4);c.lineTo(tipx,tipy);c.stroke();c.strokeStyle='rgba(255,230,200,.9)';c.lineWidth=Math.max(2,b.s*.012);c.stroke();
                c.strokeStyle='rgba(255,120,80,.4)';c.lineWidth=Math.max(6,b.s*.06);c.beginPath();c.arc(BS.x,BS.y,BL*.9,Math.PI/2+r1+.1,ang3);c.stroke();c.restore();   /*휘두른 궤적*/
                if(lt===W1+3){var pa=angTo(BS.x,BS.y,pc.x,pc.y),wo=b.rage?(Math.random()<.5?[-.22,.22]:[-.3,0,.3]):[0];b.waves=b.waves||[];for(var wv=0;wv<wo.length;wv++)b.waves.push({x:BS.x+Math.cos(ang3)*BL*.5,y:BS.y+Math.sin(ang3)*BL*.5,a:pa+wo[wv],s:b.s*.5,v:b.rage?8.5:6.5,t:0,hit:0});   /*검기: 휘두를 때 초승달 모양 기운이 날아감*/gdEnemySfx('aalaser');camKick=Math.max(camKick||0,1.2);shakeUntil=Math.max(shakeUntil||0,gameTime+24);}
                if(!bl.hit&&K.canHitPlayer()){var dd=segD(pc.x,pc.y,BS.x,BS.y,tipx,tipy);if(dd<16+playerWidth*.3){bl.hit=1;if(typeof lastSlash!=='undefined'&&gameTime-lastSlash<16){gdClash(e);popText.push({x:pc.x,y:pc.y-80,text:'DEFLECT!  +1',t:0,col:'#9fe8ff'});K.ring(pc.x,pc.y,b.s*.35,5,'255,255,220',16);}else{hurt(e,1);popText.push({x:pc.x,y:pc.y-80,text:'SLASH!',t:0,col:'#ff9a6a'});burst(pc.x,pc.y,'255,160,110',24);camKick=Math.max(camKick||0,1.2);snd(window.crash02_sound);}}}}
            if(lt>W3+8){if(bl.n+1<Wn){bl.n++;bl.hit=0;bl.t0=b.at+1;}else{b.armL=0;b.tz=Math.max(2.2,bl.tz);done=true;}}}
        else if(b.atk==='storm'){   /*회오리 휘두르기: 철퇴 팔을 머리 위에서 빙글빙글 돌리다가 점점 크게 휘몰아침 -> 주위 전체를 쓸어버림(반지름이 커졌다 작아졌다 하니 가까이 붙거나 멀리 피해야 함)*/
            var S2=midPt(b,MP.sh),U1=34,U2=U1+(b.rage?210:140),U3=U2+34,tp2=midPt(b,MP.tip),R0=b.s*.12,spd=(b.rage?.4:.24),ang2;
            if(b.at===1){b.stormA=-1.2;b.stormHit=0;b.stormOrb=0;b.coreOut=0;popText.push({x:S2.x-60,y:S2.y-b.s*.35,text:'WHIRLWIND!!',t:0,col:'#ffb04a'});gdEnemySfx('lcharge');gdCaption(FEM?'철퇴를 마구 휘둘러! 거리를 잘 재!':'철퇴가 회오리처럼 휘몰아친다. 반지름이 줄어드는 순간을 노려라.');camKick=Math.max(camKick||0,.5);}
            var rr;
            if(b.at<=U1){var k5=b.at/U1,e5=k5*k5*(3-2*k5);b.stormA+=spd*(.3+.7*k5);ang2=b.stormA;rr=R0+b.s*.1*e5;var cx5=S2.x+Math.cos(ang2)*rr,cy5=S2.y-b.s*.12+Math.sin(ang2)*rr*.8;mx=tp2.x+(cx5-tp2.x)*e5;my=tp2.y+(cy5-tp2.y)*e5;}
            else if(b.at<=U2){var k6=(b.at-U1)/(U2-U1),open=Math.min(1,k6*5)*Math.min(1,(1-k6)*5+.2);b.stormA+=spd;ang2=b.stormA;rr=R0+b.s*(.22+.78*open*(.55+.45*Math.sin((b.at-U1)*.11)));mx=S2.x+Math.cos(ang2)*rr;my=S2.y-b.s*.1+Math.sin(ang2)*rr*.78;}
            else{var k7=(b.at-U2)/(U3-U2),e7=k7*k7;b.stormA+=spd*(1-k7*.7);ang2=b.stormA;rr=R0+b.s*.2*(1-e7);var cx7=S2.x+Math.cos(ang2)*rr,cy7=S2.y-b.s*.12+Math.sin(ang2)*rr*.8;mx=cx7+(tp2.x-cx7)*e7;my=cy7+(tp2.y-cy7)*e7;}
            b.chain={x:mx,y:my};b.arch=1.5;
            if(!b.stormOrb&&(b.stormA+1.2)>=6.2832*3){b.stormOrb=1;b.coreOut=1;b.orbs=b.orbs||[];var oa=angTo(mx,my,pc.x,pc.y),on=b.life<b.maxLife*.3?8:5,osp=on>5?.75:1;for(var ok=0;ok<on;ok++){var ob=ok-(on-1)/2;b.orbs.push({x:mx,y:my,vx:Math.cos(oa+ob*osp)*6,vy:Math.sin(oa+ob*osp)*6,t:-Math.abs(ob)*3,r:Math.max(12,b.s*.065),fr:18+Math.random()*22,tr:.045+Math.random()*.055,ms:.8+Math.random()*.45,ox:(Math.random()-.5)*260,oy:(Math.random()-.5)*160,wp:Math.random()*6.28});}popText.push({x:mx,y:my-50,text:'HOMING CORE!',t:0,col:'#ff5a3a'});burst(mx,my,'255,120,80',24);gdEnemySfx('lcharge');camKick=Math.max(camKick||0,.8);}   /*회오리로 3바퀴째 돌릴 때 철퇴 끝 붉은 핵이 5개(체력 70% 이상 깎이면 8개)로 갈라져 날아가 유도미사일처럼 쫓아옴*/
            /*휘몰아치는 바람: 어깨 주위로 도는 반투명 호*/
            if(b.at>U1*.5&&b.at<U3){c.save();c.globalCompositeOperation='lighter';c.strokeStyle='rgba(200,185,255,.35)';c.lineWidth=Math.max(2,b.s*.012);for(var wi=0;wi<3;wi++){c.beginPath();c.ellipse(S2.x,S2.y-b.s*.1,b.s*(.3+wi*.28),b.s*(.24+wi*.22),0,b.stormA-1.6-wi*.5,b.stormA-.1-wi*.5);c.stroke();}c.restore();}
            if(b.at%7===0){K.ring(mx,my,b.s*.12,3,'210,190,255',10);}
            if(b.at%10===0){shakeUntil=Math.max(shakeUntil||0,gameTime+6);}
            if(b.at>U1&&b.at<=U2+10){var R5=b.s*.09,tip5=!b.coreOut&&Math.hypot(pc.x-mx,pc.y-my)<R5*1.6+playerWidth*.22,hitNow=tip5||segD(pc.x,pc.y,S2.x,S2.y-b.s*.1,mx,my)<6+playerWidth*.12;
                if(hitNow&&K.canHitPlayer()&&gameTime>=(b.stormHit||0)){
                    if(typeof lastSlash!=='undefined'&&gameTime-lastSlash<16){b.stormHit=gameTime+40;gdClash(e);popText.push({x:mx,y:my-40,text:'DEFLECT!  +1',t:0,col:'#9fe8ff'});K.ring(mx,my,b.s*.35,5,'255,255,220',16);camKick=Math.max(camKick||0,.8);}
                    else{b.stormHit=gameTime+46;hurt(e,tip5?1:0);popText.push({x:pc.x,y:pc.y-80,text:tip5?'WHIRL HIT!  -2':'WHIRL HIT!',t:0,col:'#ffb04a'});burst(pc.x,pc.y,'255,180,90',22);camKick=Math.max(camKick||0,1);shakeUntil=Math.max(shakeUntil||0,gameTime+20);snd(window.crash02_sound);}}}
            if(b.at>U3){b.chain=null;done=true;b.coreOut=0;if(b.life>=b.maxLife*.3)b.nextAtk='mace';}}
        else{   //눈 사격: 두 어깨와 가슴에서 조준탄
            if(b.at===1)popText.push({x:ch.x,y:ch.y-b.s*.35,text:'EYE FIRE',t:0,col:'#ff8a8a'});
            var ft=b.rage?9:12;
            if(b.at>20&&b.at%ft===0&&b.at<20+ft*(b.rage?9:7)){var src=[midPt(b,MP.eyeL),midPt(b,MP.eyeR),ch];for(var s=0;s<3;s++){var a2=angTo(src[s].x,src[s].y,pc.x,pc.y)+rnd(-.08,.08);eShoot(e,src[s].x,src[s].y,a2,3.8,'aim');if(b.rage&&s===2){eShoot(e,src[s].x,src[s].y,a2+.25,3.8,'aim');eShoot(e,src[s].x,src[s].y,a2-.25,3.8,'aim');}}gdEnemySfx('aim');}
            if(b.at>20+ft*(b.rage?9:7)+16)done=true;}
        if(done){b.atk=null;b.cd=(b.rage?28:75)+(Math.random()*40|0);b.chain=null;}
    }

    // ================= 최종 보스: OVERLORD =================
    var bFront=null,bAim=null;
    load('./img/stage5_boss_front.webp?v=1',function(im){bFront=K.cleanWhite(im);});
    load('./img/stage5_boss_aim.webp?v=1',function(im){bAim=K.cleanWhite(im);});
    function bImg(b){return b.pose==='aim'?bAim:bFront;}
    function bDim(b){var im=bImg(b),iw=im?(im.naturalWidth||im.width):880,ih=im?(im.naturalHeight||im.height):1297;return{w:b.s*iw/ih,h:b.s};}
    function bPt(b,fx,fy){var d=bDim(b),fl=b.flip?-1:1;return{x:b.x+(b.jx||0)+(fx-.5)*d.w*fl,y:b.y+(b.jy||0)+(fy-.5)*d.h};}
    var MUZ=[.2,.27],BLADE=[.9,.42];
    function bossStart(){
        var e=foeMakeEnemy(26);if(!e)return;K.clearMinions(e);eBullets=[];eLasers=[];gdFinalStage=true;
        var v=V(),gx=v?v.gx:W()/2,gy=v?v.gy:H()*.25;
        boss={e:e,t:0,life:12000,maxLife:12000,x:gx,y:gy,s:H()*.05,s0:H()*.36,tx:W()/2,ty:H()*.42,vx:0,vy:0,cd:60,atk:null,at:0,hit:0,dying:0,phase:'emerge',rage:false,pose:'front',flip:false,mvT:20,dash:0};
        e.enemyx=0;e.enemyy=0;e.enemyw=10;e.enemyh=10;e.enemy_life=boss.life;
        popText.push({x:W()/2,y:H()*.2,text:'WARNING!!!  OVERLORD',t:0,col:'#ff4a4a'});
        gdCaption(FEM?'터널 끝의 대장… 엄청 빨라! 오른팔 대포 난사랑 왼팔 칼 돌진을 조심해!':'터널 끝에서 최종 보스가 나타났다. 초고속이다. 대포 난사와 칼 돌진을 조심해라.');
        snd(window.alam_sound);setTimeout(function(){try{alam_sound.pause();}catch(err){}},2400);
        try{if(window.__finalTrack){if(audio&&audio!==window.__finalTrack&&audio.fadeOut)audio.fadeOut(1);audio=window.__finalTrack;audio.volume=.85;audio.currentTime=0;audio.play();}}catch(err){}
    }
    function drawBoss(c,b,alpha){
        var im=bImg(b),d=bDim(b);if(!im)return;
        c.save();c.translate(b.x+(b.jx||0),b.y+(b.jy||0));c.rotate(b.tilt||0);if(b.flip)c.scale(-1,1);c.globalAlpha=alpha;
        if(b.hit>0)c.filter='brightness(1.7)';
        if(b.atk==='slash'&&b.at<(b.tele||18)){c.filter='brightness('+(1.2+.5*Math.sin(b.at*.9))+') sepia(1) saturate(5) hue-rotate(-30deg)';}
        c.drawImage(im,-d.w/2,-d.h/2,d.w,d.h);c.filter='none';c.restore();
        //대포 포구 불빛
        if(b.pose==='aim'&&b.atk==='cannon'){var m=bPt(b,MUZ[0],MUZ[1]),cc=b.at<(b.chg||22)?b.at/(b.chg||22):1;c.save();c.globalCompositeOperation='lighter';var gr=b.s*(.05+.07*cc),g=c.createRadialGradient(m.x,m.y,0,m.x,m.y,gr*2);g.addColorStop(0,'rgba(255,240,210,.95)');g.addColorStop(.4,'rgba(255,80,60,.7)');g.addColorStop(1,'rgba(255,40,40,0)');c.fillStyle=g;c.fillRect(m.x-gr*2,m.y-gr*2,gr*4,gr*4);c.restore();}
        //칼 휘두름 궤적
        if(b.sweep){var sw=b.sweep,k=sw.t/sw.dur,R=b.s*.9,a0=sw.a0,a1=sw.a0+sw.dir*2.4*Math.min(1,k*1.4);c.save();c.globalCompositeOperation='lighter';c.lineCap='round';
            for(var i=0;i<3;i++){c.strokeStyle='rgba('+(i===1?'255,250,255':'170,200,255')+','+((1-k)*(i===1?.95:.5))+')';c.lineWidth=(i===1?b.s*.04:b.s*.12);c.beginPath();c.arc(sw.cx,sw.cy,R*(1-i*.05),Math.min(a0,a1),Math.max(a0,a1));c.stroke();}c.restore();}
    }
    function bossDeath(b,e,c,w,h){
        var d=++b.dying,P=PAL,cx=b.x,cy=b.y;
        if(d===2){eBullets=[];eLasers=[];b.atk=null;b.sweep=null;S3.rays={x:cx,y:cy,t:0,k:1,list:[],rgb:P.o,core:P.c};gdCaption(FEM?'쓰러진다…! 전부 날아가!':'놈이 무너진다. 폭발에 휘말리지 마라.');}
        if(d<150){var sh=3+d*.07;b.jx=rnd(-sh,sh);b.jy=rnd(-sh,sh)*.6;b.tilt=Math.min(.3,d*.002);
            if(S3.rays){S3.rays.x=cx;S3.rays.y=cy;if(d%6===0&&S3.rays.list.length<16)S3.rays.list.push({a:Math.random()*6.283,va:rnd(-.006,.006),w:rnd(.04,.09),len:Math.max(w,h)*rnd(.5,1.1),t0:S3.rays.t});}
            if(d%9===4)K.pop(cx+rnd(-.5,.5)*b.s*.5,cy+rnd(-.9,.9)*b.s*.45,b.s*rnd(.08,.13),P,d%18===4);if(d%3===0)K.arcs(cx,cy,b.s*.5,1,P.m);
            drawBoss(c,b,1);}
        if(d===150){var big=Math.max(w,h);if(S3.rays)S3.rays=null;S3.tint=0;K.flash(cx,cy,1,P.flash);K.plasma(cx,cy,big*.34,84,P);for(var k=0;k<5;k++){var a=k/5*6.283;K.plasma(cx+Math.cos(a)*b.s*.3,cy+Math.sin(a)*b.s*.3,b.s*rnd(.25,.4),rnd(50,70),P,4+k*3);}
            K.ring(cx,cy,big*1.3,32,P.m,34);K.ring(cx,cy,big*.8,18,P.acc,28,6);K.bits(cx,cy,46,b.s*.03,P,20);K.arcs(cx,cy,b.s*1.3,14,P.m);K.embers(cx,cy,b.s*.8,70,P.o,1.6);K.smoke(cx,cy,b.s*.8,8);camKick=Math.max(camKick||0,2.2);shakeUntil=Math.max(shakeUntil||0,gameTime+70);K.sfx(true);}
        if(d>150&&d<210&&d%12===0)K.pop(cx+rnd(-1,1)*b.s*.7,cy+rnd(-1,1)*b.s*.5,b.s*.15,P,d%24===0);
        if(d>270){e.enemyy=null;e.gdRect=null;boss=null;s5Win={t:0};}
    }
    function s5WinTick(){var g=s5Win;if(!g)return;g.t++;gdFinalStage=true;
        if(g.t===1){K.clearMinions(null);eBullets=[];eLasers=[];window.__gdTunnelGate={k:0};gdCaption(FEM?'해냈어…! 터널 끝에 거대한 문이 열려!':'격파 완료. 터널 끝에서 거대한 관문이 열린다.');}
        if(g.t%12===1){eBullets=[];eLasers=[];}
        if(g.t>30&&window.__gdTunnelGate){window.__gdTunnelGate.k=Math.min(1,(g.t-30)/190);if(g.t%9===0){shakeUntil=Math.max(shakeUntil||0,gameTime+7);camKick=Math.max(camKick||0,.15+.5*window.__gdTunnelGate.k);}}
        if(g.t>200){var a=Math.min(1,(g.t-200)/36),cx=Context;cx.save();cx.fillStyle='rgba(235,240,255,'+a+')';cx.fillRect(0,0,W(),H());cx.restore();}
        if(g.t===240){vacStop();K.clearMinions(null);eBullets=[];eLasers=[];gdVictoryStart();}
        if(g.t>240){s5Win=null;window.__gdTunnelGate=null;}}
    function bossUpdate(e){
        var b=boss;if(!b||b.e!==e){e.enemyy=null;e.gdRect=null;return;}
        var c=Context,w=W(),h=H(),pc=playerCenter();b.t++;gdEnsureListed(e,false);
        if(b.dying){bossDeath(b,e,c,w,h);return;}
        if(b.hit>0)b.hit--;
        if(b.phase==='emerge'){var k=Math.min(1,b.t/200),ek=k*k*(3-2*k);var v=V(),gx=v?v.gx:w/2,gy=v?v.gy:h*.25;b.x=gx+(w/2-gx)*ek;b.y=gy+(h*.4-gy)*ek;b.s=b.s0*(.12+.88*ek);b.flip=false;
            if(b.t%30===0){shakeUntil=Math.max(shakeUntil||0,gameTime+8);camKick=Math.max(camKick||0,.2+.5*ek);}
            if(b.t===150){popText.push({x:w/2,y:h*.3,text:'DESTROY ALL!!',t:0,col:'#ff5a5a'});}
            if(k>=1){b.phase='fight';b.cd=40;b.tx=b.x;b.ty=b.y;}
            drawBoss(c,b,1);return;}
        if(!b.rage&&b.life<b.maxLife*.5){b.rage=true;popText.push({x:b.x,y:b.y-b.s*.6,text:'BERSERK',t:0,col:'#ff4a3a'});gdCaption(FEM?'더 빨라졌어!!':'광폭화. 속도가 더 올라간다!');camKick=Math.max(camKick||0,1);shakeUntil=Math.max(shakeUntil||0,gameTime+30);}
        var sp=b.rage?1.3:1;
        //빠른 이동: 목표 지점으로 가속 (칼 돌진 중엔 더 빠르게)
        if(b.atk!=='slash'||b.dashing!==1){
            if(--b.mvT<=0){b.mvT=b.rage?22:30;b.tx=rnd(w*.2,w*.8);b.ty=rnd(h*.3,h*.55);}
            var acc=.09*sp,mv=b.atk==='cannon'?.5:1;b.vx+=(b.tx-b.x)*acc*mv;b.vy+=(b.ty-b.y)*acc*mv;b.vx*=.82;b.vy*=.82;
            var mx=17*sp;b.vx=Math.max(-mx,Math.min(mx,b.vx));b.vy=Math.max(-mx,Math.min(mx,b.vy));b.x+=b.vx;b.y+=b.vy;b.tilt=Math.max(-.12,Math.min(.12,b.vx*.012));}
        if(b.pose==='front'||b.atk!=='cannon')b.flip=pc.x<b.x?true:false;   //칼은 그림에서 오른쪽 -> 플레이어가 왼쪽이면 뒤집음
        if(b.pose==='aim')b.flip=pc.x>b.x;   //대포 포구는 그림 왼쪽 -> 플레이어가 오른쪽이면 뒤집음
        if(!b.atk&&--b.cd<=0){var pool=b.rage?['slash','cannon','slash','slash','cannon']:['cannon','slash','cannon','slash','slash'];b.atk=pool[Math.floor(Math.random()*pool.length)];b.at=0;b.dashing=0;}
        if(b.atk)bossAttack(b,e,pc,w,h,sp);else{b.pose='front';}
        drawBoss(c,b,1);
        var d=bDim(b);setR(e,b.x-d.w*.32,b.y-d.h*.45,d.w*.64,d.h*.88,b.life);
        K.gauge(b,'OVERLORD','#7a1020','#ff5a3a');
    }
    function bossAttack(b,e,pc,w,h,sp){
        b.at++;var done=false;
        if(b.atk==='cannon'){   //오른팔 대포: 모았다가 조준 연사 + 큰 산탄
            b.pose='aim';b.chg=18;
            if(b.at===1){popText.push({x:b.x,y:b.y-b.s*.55,text:'CANNON!',t:0,col:'#ff7a5a'});gdEnemySfx('lcharge');}
            var dur=b.rage?96:78,m=bPt(b,MUZ[0],MUZ[1]);
            if(b.at>b.chg&&b.at<=b.chg+dur){
                if(b.at%4===0){var a=angTo(m.x,m.y,pc.x,pc.y);for(var k=-1;k<=1;k++)eShoot(e,m.x,m.y,a+k*.1+rnd(-.05,.05),5.2,'aim');gdEnemySfx('aim');K.embers(m.x,m.y,b.s*.04,2,'255,150,100',1);}
                if(b.at%20===0){var a2=angTo(m.x,m.y,pc.x,pc.y),nn=b.rage?9:7;for(var j=0;j<nn;j++)eShoot(e,m.x,m.y,a2+(j-(nn-1)/2)*.14,4,'spread');gdEnemySfx('spread');camKick=Math.max(camKick||0,.3);}
                if(b.rage&&b.at%34===0)eShoot(e,m.x,m.y,angTo(m.x,m.y,pc.x,pc.y),3.2,'homing');}
            if(b.at>b.chg+dur+14)done=true;}
        else{   //왼팔 칼 돌진: 예고 -> 번개처럼 다가가 베기(0.25초) -> 빠르게 이탈
            b.pose='front';b.tele=b.rage?14:18;
            if(b.at===1){popText.push({x:b.x,y:b.y-b.s*.55,text:'!!',t:0,col:'#ff4a3a'});gdEnemySfx('lcharge');b.slashN=0;}
            if(b.at<=b.tele){b.vx*=.5;b.vy*=.5;}
            else if(!b.dashing){b.dashing=1;b.dashT=0;b.ax=pc.x+(pc.x<w/2?1:-1)*b.s*.12;b.ay=pc.y-b.s*.18;}
            if(b.dashing===1){b.dashT++;var dd=12;b.x+=(b.ax-b.x)*Math.min(1,.38+b.dashT*.04);b.y+=(b.ay-b.y)*Math.min(1,.38+b.dashT*.04);b.flip=pc.x<b.x;b.tilt=(b.flip?1:-1)*.15;
                if(b.dashT>=dd||Math.hypot(b.ax-b.x,b.ay-b.y)<b.s*.06){b.dashing=2;b.swT=0;var side=b.flip?-1:1;b.sweep={t:0,dur:14,dir:-side,cx:b.x+side*b.s*.08,cy:b.y-b.s*.05,a0:b.flip?-.4:Math.PI+.4,hit:0};if(!b.flip)b.sweep.a0=-Math.PI+.5;snd(window.crash01_sound);}}
            if(b.dashing===2){var S=b.sweep;if(S){S.t++;
                var swk=S.t/S.dur,reach=b.s*.95;
                if(!S.hit&&S.t>=2&&S.t<=S.dur-3&&K.canHitPlayer()){var dxp=pc.x-S.cx,dyp=pc.y-S.cy,dist=Math.hypot(dxp,dyp);
                    if(dist<reach+playerWidth*.25&&dist>reach*.18){
                        if(typeof lastSlash!=='undefined'&&gameTime-lastSlash<18){S.hit=1;gdClash(e);}
                        else{S.hit=1;hurt(e,1);popText.push({x:pc.x,y:pc.y-80,text:'SLASH!!',t:0,col:'#ff4a3a'});burst(pc.x,pc.y,'255,160,120',30);K.ring(pc.x,pc.y,b.s*.5,6,'255,200,160',18);camKick=Math.max(camKick||0,1.4);shakeUntil=Math.max(shakeUntil||0,gameTime+34);snd(window.crash02_sound);try{gdVibrate([100,30,160]);}catch(err){}}}}
                if(S.t>=S.dur){b.sweep=null;b.slashN++;if(b.rage&&b.slashN<2&&Math.random()<.8){b.dashing=0;b.at=b.tele;b.dashT=0;}else{b.dashing=3;b.retT=0;}}}}
            if(b.dashing===3){b.retT++;b.tx=rnd(w*.15,w*.85);b.ty=rnd(h*.28,h*.5);b.vx=(b.tx-b.x)*.12;b.vy=(b.ty-b.y)*.12;b.x+=b.vx;b.y+=b.vy;b.tilt=0;if(b.retT>14){done=true;b.dashing=0;}}}
        if(done){b.atk=null;b.pose='front';b.cd=(b.rage?16:26)+(Math.random()*14|0);b.sweep=null;b.dashing=0;b.mvT=2;}
    }

    // ================= 흐름 연결 =================
    var baseFoeShipStart=foeShipStart;foeShipStart=function(){if(gdStage===4){if(!mid&&!boss&&twinsState===0)twinsStart();return;}return baseFoeShipStart.apply(this,arguments);};
    var baseFusionStart=gdFactoryFusionStart;gdFactoryFusionStart=function(){if(gdStage===4){if(!mid&&!boss&&twinsState===0)twinsStart();return;}return baseFusionStart.apply(this,arguments);};
    var baseBlast=gdFinalBlastUpdate;gdFinalBlastUpdate=function(){var r=baseBlast.apply(this,arguments);if(status==2&&gdStage===4)s5WinTick();return r;};
    function count(t){return enemy_array.filter(function(q){return q&&q.enemy_type==t&&q.enemyy!=null;}).length;}
    var baseMinor=gdMinorSpawner;
    /* 분대장 보스(스테이지 4판): 중간 보스(검은 쌍둥이) 전에 한 번 나옴. 스테이지 1과 다른 색(청록·보라빛), 체력 2배(100).
       쓰러뜨리면 원래 흐름대로(두 번째 보스 격파 -> 중간 보스) 검은 쌍둥이가 나옴. 그 전에는 옛 보스가 저절로 나오지 않게 상태를 -1(대기 잠금)로 둠 */
    var s5Squad=0,SQUAD_AT=3000,squadImgs=null;
    function squadTint(img){try{if(!img||!img.naturalWidth)return img;var cv=document.createElement('canvas');cv.width=img.naturalWidth;cv.height=img.naturalHeight;var x=cv.getContext('2d');x.filter='hue-rotate(165deg) saturate(1.7) brightness(1.1)';x.drawImage(img,0,0);var im=new Image();im.src=cv.toDataURL();return im;}catch(err){return img;}}
    function squadSpawn(){
        var i,pick=-1;
        for(i=0;i<enemy_array.length;i++){var q=enemy_array[i];if(!q||q.enemyy==null||q.enemy_collision_yn=='Y'){pick=i;break;}}
        if(pick<0)for(i=0;i<enemy_array.length;i++){var q2=enemy_array[i];if(q2&&!q2.gdFoeSlot&&!q2.gdJetSlot&&[1,2,6,7,8].indexOf(+q2.enemy_type)>=0){pick=i;break;}}
        if(pick<0){enemy_boss_01_status=2;enemy_boss_02_status=2;return;}   //(안전) 칸이 없으면 건너뛰고 바로 중간 보스
        enemy_boss_01_status=-1;enemy_boss_02_status=0;
        var e=new enemy_init(pick);enemy_array[pick]=e;e.weappon_create();e.weappon_init();
        if(e.enemy_type!=3){enemy_boss_01_status=2;enemy_boss_02_status=2;return;}
        e.ini_enemy_life=100;e.enemy_life=100;e.gdSquad4=true;
        if(!squadImgs)squadImgs={b:squadTint(enemy03Image),g:squadTint(enemy03GunImage),n:squadTint(engin03Image)};
        e.enemyImage=squadImgs.b;e.enemyGunImage=squadImgs.g;e.enginImage=squadImgs.n;
        popText.push({x:W()/2,y:H()*.24,text:'분대장 출현!',t:0,col:'#7affe0'});
        gdCaption(FEM?'분대장이야! 이번 녀석은 더 단단해 보여!':'분대장 기체 접근. 장갑이 두껍다… 앞으로 다가올 때를 노려라.');
    }
    gdMinorSpawner=function(){
        if(gdStage===4&&status==2){
            if(gameTime<s5LastTime)s5Reset();s5LastTime=gameTime;if(!VAC&&!gdVictory)vacStart();
            if(!s5Primed){s5Primed=true;nextDrone=gameTime+140;nextTurret=gameTime+330;nextTurbine=gameTime+560;}
            nextTank=gameTime+1500;nextSentry=gameTime+1500;
            var calm=player_size<=140&&!gdFinalStage&&!mid&&!boss&&!s5Win&&!gdVictory;
            if(calm&&gameTime>=nextDrone){nextDrone=gameTime+260+Math.floor(Math.random()*160);var nd=1+Math.floor(Math.random()*2);for(var i=0;i<nd&&count(27)<3;i++)(function(dl){setTimeout(function(){if(gdStage===4&&status==2&&!gdFinalStage)droneStart();},dl);})(i*320);}
            if(calm&&gameTime>=nextTurret){nextTurret=gameTime+430+Math.floor(Math.random()*220);if(count(28)<2)turretStart();}
            if(calm&&gameTime>=nextTurbine){nextTurbine=gameTime+760+Math.floor(Math.random()*500);if(count(29)<1)turbineStart();}
            //옛 보스가 저절로 나오지 않게 잠가 두었다가(-1), 약 3000틱(약 55초)에 색이 다른 분대장 보스를 한 번 내보냄 -> 쓰러뜨리면 중간 보스
            if(!s5Squad&&twinsState===0&&!mid&&!boss&&!s5Win){if(enemy_boss_01_status===0)enemy_boss_01_status=-1;if(enemy_boss_02_status===0)enemy_boss_02_status=-1;
                if(gameTime>=SQUAD_AT&&player_size<=140){s5Squad=1;squadSpawn();}}
            //(안전) 분대장이 쓰러지지 않은 채 화면에서 사라지거나 칸이 다른 적으로 바뀌면 중간 보스가 영영 안 나오던 문제 -> 바로 중간 보스로
            if(s5Squad===1&&twinsState===0&&!mid&&!boss&&!s5Win&&enemy_boss_02_status!==2&&!(window.GDNet&&GDNet.connected&&!GDNet.isHost)){
                var sqAlive=enemy_array.some(function(q){return q&&q.gdSquad4&&q.enemyy!=null&&q.enemy_collision_yn!='Y'&&q.enemy_life>0;});
                if(!sqAlive){s5Squad=2;enemy_boss_01_status=2;enemy_boss_02_status=2;}}
            if(s5After&&gameTime>=s5After&&!mid&&!boss){s5After=0;bossStart();}
            if(TS&&count(29)<1)turbSndStop();
            /*갈림길: 터널이 좌우로 갈라졌다 합쳐짐. 왼쪽은 드론 떼, 오른쪽은 포탑이 많이 나옴*/
            if(!nextFork)nextFork=gameTime+800;
            if(calm&&!fork&&gameTime>=nextFork&&count(29)<1){fork={fs:TR()+22,len:32,t:0,side:'',last:0};window.__gdFork={fs:fork.fs,len:fork.len};nextFork=gameTime+1900+Math.floor(Math.random()*700);nextTurbine=Math.max(nextTurbine,gameTime+700);popText.push({x:W()/2,y:H()*.24,text:'갈림길!  ◀ 왼쪽: 드론 떼   오른쪽: 포탑 ▶',t:0,col:'#ffd27a'});gdCaption(FEM?'터널이 둘로 갈라져! 어느 쪽으로 갈지 정해!':'터널이 좌우로 갈라진다. 왼쪽은 드론이 몰려 있고 오른쪽은 포탑이 많다.');}
            if(fork){var trv=TR();if(trv>fork.fs+fork.len){fork=null;window.__gdFork=null;gdCaption(FEM?'다시 합쳐졌어.':'갈림길이 다시 합쳐졌다.');}
                else if(trv>=fork.fs&&calm){var pcf=playerCenter(),sd=pcf.x<W()/2?'L':'R';if(sd!==fork.side){fork.side=sd;popText.push({x:pcf.x,y:pcf.y-110,text:sd==='L'?'◀ 드론 구간':'포탑 구간 ▶',t:0,col:'#ffd27a'});}
                    if(gameTime-fork.last>=(sd==='L'?60:95)){fork.last=gameTime;if(sd==='L'){if(count(27)<5)droneStart();}else{if(count(28)<3)turretStart();}}}}
            if(twinsState===1&&window.__gdTwinsDown){twinsState=2;window.__gdTwinsDown=0;s5MidAt=gameTime+110;gdCaption(FEM?'쌍둥이를 쓰러뜨렸어…! 근데 터널 저편에서 뭔가 걸어와.':'쌍둥이 격파. …터널 저편에서 묵직한 발소리가 다가온다.');}
            if(s5MidAt&&gameTime>=s5MidAt&&!mid&&!boss){s5MidAt=0;midStart();}
        }else if(VAC)vacStop();
        return baseMinor.apply(this,arguments);
    };
    var basePos=gdEnemyPosition;
    function s5Endgame(){return gdStage===4&&((boss&&boss.dying)||s5Win||gdVictory);}
    gdEnemyPosition=function(e){
        if(e&&gdStage===4&&e.enemy_type!=26&&s5Endgame()){kill(e);return 'handled';}
        if(e&&e.enemy_type>=25&&e.enemy_type<=29){
            if(e.enemy_type==25){s5Assist();midUpdate(e);return 'handled';}
            if(e.enemy_type==26){s5Assist();bossUpdate(e);return 'handled';}
            if(!e.gdNat||e.enemyy==null){e.gdRect=null;return 'handled';}
            if(e.enemy_type==27)droneUpdate(e);else if(e.enemy_type==28)turretUpdate(e);else turbineUpdate(e);
            return 'handled';}
        return basePos.apply(this,arguments);
    };
    var baseDamage=damageEnemy;
    damageEnemy=function(e,dmg){
        if(e&&(e.enemy_type==27||e.enemy_type==28)){var r=e.gdRect;minorDamage(e,dmg);if(!e.gdSentry&&e.gdNat){var kind=e.gdNat.kind;e.gdNat=null;if(r){gameScore=parseInt(gameScore)+(kind==="turret"?200:(kind==="trooper"?170:130));if(fx())fx().boom(r.x+r.w/2,r.y+r.h/2,r.w*.8,false);if(Math.random()<.18&&fx())fx().dropCapsule(r.x+r.w/2,r.y+r.h/2);}}return;}
        if(e&&e.enemy_type==29){var sd=e.gdNat;if(sd&&sd.shut&&!sd.broken&&e.gdRect){sd.hp-=Math.max(.35,dmg<1?dmg*2:dmg);sd.fl=4;e.enemy_life=Math.max(0,sd.hp);if(sd.hp<=0)shutterBreak(e,sd);}return;}   //터빈은 부술 수 없음 / 차단문은 일정량 맞으면 부서짐
        if((e&&e.enemy_type==25&&mid&&mid.e===e)||(e&&e.enemy_type==26&&boss&&boss.e===e)){if(dmg<1)dmg*=5;}
        if(e&&e.enemy_type==25&&mid&&mid.e===e){if(mid.dying||mid.t<270)return;mid.life-=Math.max(.5,dmg);mid.hit=4;if(mid.life<=0){mid.life=0;mid.dying=1;mid.atk=null;mid.chain=null;try{gdDropRevive(mid.x,mid.y-mid.s*.4);}catch(err){}eBullets=[];eLasers=[];gameScore=parseInt(gameScore)+9000;}return;}
        if(e&&e.enemy_type==26&&boss&&boss.e===e){if(boss.dying||boss.phase!=='fight')return;boss.life-=Math.max(.5,dmg);boss.hit=4;if(boss.life<=0){boss.life=0;boss.dying=1;boss.atk=null;boss.sweep=null;eBullets=[];eLasers=[];gameScore=parseInt(gameScore)+14000;}return;}
        return baseDamage.apply(this,arguments);
    };
    //(조준 보조) 보스전 중엔 손을 떼면 조준점이 보스를 따라가고, 사거리·유도를 보스에 맞춤 (스테이지 04 와 같은 방식)
    function s5BossE(){return mid&&!mid.dying&&mid.t>260?mid.e:(boss&&!boss.dying&&boss.phase==='fight'?boss.e:null);}
    //(전 스테이지 공통) 손을 떼면 조준은 도로 끝으로 - 보스를 자동으로 따라가지 않음 (누른 채 잡으면 잠금: stage01 updateAim)
    var baseGunRange=gunRange;gunRange=function(){var r=baseGunRange();try{var t=s5BossE();if(t){var ec=enemyCenter(t),mx=playerX+playerWidth*.5,my=playerY+playerHeight*.55;if(ec){var d=Math.sqrt((ec.x-mx)*(ec.x-mx)+(ec.y-my)*(ec.y-my))+60;if(d>r)r=d;}}}catch(err){}return r;};
    //(차단문 부수기) 차단문이 다가오는 동안엔 기관총 사거리를 문까지 늘림 -> 계속 쏘면 문에 맞음
    var baseGunRangeS=gunRange;gunRange=function(){var r=baseGunRangeS();try{if(gdStage===4)for(var i=0;i<enemy_array.length;i++){var q=enemy_array[i],sd=q&&q.gdNat;if(q&&q.enemy_type==29&&sd&&sd.shut&&!sd.broken&&q.gdRect){var R=q.gdRect,mx=playerX+playerWidth*.5,my=playerY+playerHeight*.55,dd=Math.hypot(R.x+R.w/2-mx,R.y+R.h*.85-my)+80;if(dd>r)r=dd;}}}catch(err){}return r;};
    var baseHitMis=hitEnemyMissiles;hitEnemyMissiles=function(){var r=baseHitMis.apply(this,arguments);return r&&!s5BossE();};
    function s5Assist(){var t=s5BossE();if(!t)return;var ec=enemyCenter(t);if(!ec)return;
        if(typeof gunShots!=='undefined')for(var i=0;i<gunShots.length;i++){var s=gunShots[i],sp=Math.sqrt(s.vx*s.vx+s.vy*s.vy),dx=ec.x-s.x,dy=ec.y-s.y,d=Math.sqrt(dx*dx+dy*dy)||1;s.vx+=(dx/d*sp-s.vx)*.35;s.vy+=(dy/d*sp-s.vy)*.35;s.life=Math.max(s.life,Math.ceil(d/sp)+1);}
        if(typeof railShots!=="undefined"&&aimTgt===t)for(var j=0;j<railShots.length;j++){railShots[j].tx=ec.x;railShots[j].ty=ec.y;}}   /*레일탄은 보스를 잠갔을 때만 보스로 휨*/
    //개발/테스트: ?boss=s5mid 는 중간 보스, ?boss=s5final 은 최종 보스부터, ?turbine=1 은 터빈을 바로 연달아
    try{var qp=new URLSearchParams(location.search),bp=qp.get('boss');if(bp==='s5mid'||bp==='s5final'||bp==='s5twins'){var wait=setInterval(function(){if(typeof status!=='undefined'&&status==2&&gameTime>60&&player_size<=140){clearInterval(wait);if(bp==='s5mid')midStart();else if(bp==='s5twins')twinsStart();else bossStart();}},300);}
        if(qp.get('turbine')==='1'){var tw=setInterval(function(){if(typeof status!=='undefined'&&status==2&&gameTime>60&&gdStage===4){clearInterval(tw);nextTurbine=gameTime+30;}},300);}}catch(err){}
    window.__gdS5={set:function(m,b){mid=m;boss=b;},clearWin:function(){s5Win=null;},   /*(멀티) 게스트가 호스트의 보스 상태를 그대로 받음*/
        twins:function(){twinsStart();},mid:function(){midStart();},boss:function(){bossStart();},drone:droneStart,turret:turretStart,turbine:turbineStart,shutter:function(){turbineStart(true);},state:function(){return{mid:mid,boss:boss,win:s5Win};}};   //(개발용)
})();
