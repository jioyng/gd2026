/* Stage 07: 생산 공장 (R-19) - M.A.I 가 전투 기체를 찍어 내는 거대한 격납고. stage06.js 다음에 불러옴.
   - 배경: js/forge.js 의 GDCity.drawForge (컨베이어 벨트 세 줄이 앞으로 흘러옴, 용광로 창, 매달린 미완성 기체, 불티·증기)
   - 미완성 기체 (enemy_type 40): 벨트에 실려 다가오다 가까워지면 깨어나 일어서서 사격. 벨트를 따라 그대로 지나감
   - 용접 드론 (enemy_type 41): 편대로 날아와 앞에서 옆으로 미끄러지며 불꽃탄
   - 유압 프레스 (enemy_type 42): 천장에서 벨트 위로 내리찍음 (바닥에 붉은 경고). 쏴서 부술 수도 있음
   - 생산 라인 (enemy_type 43): 벽에 붙은 조립 기계. 살아 있으면 벨트로 기체를 계속 내보냄. 부수면 공장 생산량이 줄어 적이 덜 나옴
   - 중간 보스 ASSEMBLER (enemy_type 45): 천장 크레인 레일에 매달린 네 팔 조립 로봇. 리벳 연사 / 용접 빔 쓸기 / 기체 투하 / 집게 내리꽂기(검으로 막기)
   - 최종 보스 PROTOTYPE Ω (enemy_type 46): 조립 구덩이에서 일어나는 거대 시제 기체. 미사일 / 용융탄 / 망치 내려치기(불기둥 줄) / 칼날 돌진(검으로 막기)
     체력 60% 아래로 떨어지면 장갑을 벗어 던지고(ARMOR PURGE) 가슴 노심이 드러나 더 빠르고 아프게 맞음
   - (멀티) 적·보스 상태는 보통 객체(gdNat / mid / boss)에 담겨 호스트 -> 게스트로 전해짐. 맞는 판정은 각자 자기 기체로 */
(function(){
    if(window.__gdStage07Loaded)return;window.__gdStage07Loaded=true;
    var K=window.GDS3Kit;if(!K||!window.GDCity||!GDCity.drawForge)return;
    var ST=7;
    function W(){return theCanvas.clientWidth;}function H(){return theCanvas.clientHeight;}
    function snd(s){try{s.currentTime=0;s.play();}catch(e){}}
    function fx(){return window.GDFx||null;}
    var rnd=K.rnd;
    function V(){return window.__gdForgeView||null;}
    function TR(){var v=V();return v?v.travel:0;}
    function BL(){var v=V();return v?v.belt:0;}
    function LANE(i){var v=V();return (v?v.lanes[i]:[-1.15,0,1.15][i])/2;}
    function at(z,x,y){var v=V();if(v)return v.at(z,x,y);var w=W(),h=H(),f=w*.6;return{x:w/2+(x||0)*2/z*f,y:h/4+(1.15-(y==null?.5:y)*3)/z*f,s:f/z,rot:0};}
    function setR(e,x,y,w,h,life){e.gdRect={x:x,y:y,w:w,h:h};e.enemyx=x;e.enemyy=y;e.enemyw=w;e.enemyh=h;if(life!=null)e.enemy_life=life;}
    function hideR(e){e.gdRect=null;e.enemyx=-9999;e.enemyy=-9999;e.enemyw=1;e.enemyh=1;}
    function kill(e){e.enemyy=null;e.gdRect=null;e.gdSentry=null;e.gdNat=null;}
    function touching(x,y,r){var pc=playerCenter();return Math.abs(pc.x-x)<playerWidth*.28+r&&Math.abs(pc.y-y)<playerHeight*.28+r;}
    function segD(px,py,ax,ay,bx,by){var dx=bx-ax,dy=by-ay,L=dx*dx+dy*dy||1,k=Math.max(0,Math.min(1,((px-ax)*dx+(py-ay)*dy)/L));return Math.hypot(px-(ax+dx*k),py-(ay+dy*k));}
    function hurt(e,extra){if(!K.canHitPlayer())return;var lb=player_life;hitPlayerBy(e);if(player_life===lb&&player_life>1)player_life--;for(var q=0;q<(extra||0)&&player_life>1;q++)player_life--;}
    function guest(){return !!(window.GDNet&&GDNet.active&&!GDNet.isHost&&GDNet.connected);}
    var LH=new WeakMap();function lhit(o,k){if(!o||typeof o!=='object')return false;var m=LH.get(o);if(!m){m={};LH.set(o,m);}if(m[k])return false;m[k]=1;return true;}
    function once(b,k){return lhit(b,'o_'+k);}
    function fA(z){return Math.max(0,Math.min(1,(32-z)/12));}
    function ease(k){k=Math.max(0,Math.min(1,k));return k*k*(3-2*k);}
    function lerp(a,b,k){return a+(b-a)*k;}
    var PAL={o:'255,170,80',m:'255,120,50',c:'255,240,210',acc:'255,90,40',bits:['#3a3430','#5a504a','#8a7a6a','#1e1a18','#d09040'],glow:'255,160,70',flash:'255,230,190'};
    var LOC={};   //(멀티) 받아치기 기록은 내 화면에만 (보스 상태가 호스트 것으로 덮여도 유지)

    // ---------- 곡 / 공장 소리 ----------
    window.gdStageScenes=window.gdStageScenes||{};window.gdStageScenes[ST]=GDCity.drawForge;
    window.gdStageTracks=window.gdStageTracks||{};window.gdStageTracks[ST]=function(){if(!window.__forgeTrack)window.__forgeTrack=GDMusic.track('forge',{volume:.6});return window.__forgeTrack;};
    setTimeout(function(){try{if(gdStage>=6&&!window.__forgeTrack)window.__forgeTrack=GDMusic.track('forge',{volume:.6});}catch(e){}},6000);
    var AC=null,AOUT=null,TOUCH=('ontouchstart' in window)||(navigator.maxTouchPoints>0);
    function actx(){if(AC)return AC;var E=window.GDAudio&&GDAudio._sfx&&GDAudio._sfx();if(E){AC=E.ctx;AOUT=E.out;}else{AC=new (window.AudioContext||window.webkitAudioContext)();AOUT=AC.destination;}return AC;}
    function nBuf(ac,dur){var b=ac.createBuffer(1,Math.ceil(ac.sampleRate*dur),ac.sampleRate),d=b.getChannelData(0);for(var i=0;i<d.length;i++)d[i]=Math.random()*2-1;return b;}
    var AMB=null;
    function ambStart(){   //공장 웅웅거림: 낮은 기계음 + 쇳소리 섞인 소음
        if(AMB)return;
        try{var ac=actx();if(ac.state==='suspended')ac.resume();var t0=ac.currentTime,g=ac.createGain();g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(TOUCH?.06:.08,t0+2.5);g.connect(AOUT);
            var ns=ac.createBufferSource();ns.buffer=nBuf(ac,2);ns.loop=true;var bp=ac.createBiquadFilter();bp.type='bandpass';bp.frequency.value=TOUCH?700:420;bp.Q.value=.7;var ng=ac.createGain();ng.gain.value=.5;ns.connect(bp);bp.connect(ng);ng.connect(g);ns.start(t0);
            var o=ac.createOscillator(),og=ac.createGain();o.type='sawtooth';o.frequency.value=TOUCH?96:55;var lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=TOUCH?260:160;og.gain.value=.4;o.connect(lp);lp.connect(og);og.connect(g);o.start(t0);
            AMB={g:g,ns:ns,o:o};}catch(err){AMB=null;}
    }
    function ambStop(){if(!AMB)return;var s=AMB;AMB=null;try{var t=AC.currentTime;s.g.gain.cancelScheduledValues(t);s.g.gain.setTargetAtTime(0,t,.3);setTimeout(function(){try{s.ns.stop();s.o.stop();}catch(e){}},1500);}catch(err){}}
    function clank(v,low){   //쇠가 부딪히는 "쾅"
        try{var ac=actx(),t0=ac.currentTime,o=ac.createOscillator(),g=ac.createGain();o.type='square';o.frequency.setValueAtTime(low?70:160,t0);o.frequency.exponentialRampToValueAtTime(low?35:60,t0+.25);g.gain.setValueAtTime(v,t0);g.gain.exponentialRampToValueAtTime(.001,t0+.35);var lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=low?500:1200;o.connect(lp);lp.connect(g);g.connect(AOUT);o.start(t0);o.stop(t0+.4);
            var ns=ac.createBufferSource();ns.buffer=nBuf(ac,.2);var bp=ac.createBiquadFilter();bp.type='bandpass';bp.frequency.value=low?600:1800;var ng=ac.createGain();ng.gain.setValueAtTime(v*.9,t0);ng.gain.exponentialRampToValueAtTime(.001,t0+.18);ns.connect(bp);bp.connect(ng);ng.connect(AOUT);ns.start(t0);ns.stop(t0+.2);}catch(err){}}
    function hiss(v,dur){try{var ac=actx(),t0=ac.currentTime,ns=ac.createBufferSource();ns.buffer=nBuf(ac,dur||.6);var hp=ac.createBiquadFilter();hp.type='highpass';hp.frequency.value=2500;var g=ac.createGain();g.gain.setValueAtTime(v,t0);g.gain.exponentialRampToValueAtTime(.001,t0+(dur||.6));ns.connect(hp);hp.connect(g);g.connect(AOUT);ns.start(t0);}catch(err){}}

    // ---------- 상태 ----------
    var mid=null,boss=null,s7Win=null,s7After=0,s7MidDone=false,s7LastTime=-1,PROD=1,GQ=null;
    var nextUnit=0,nextDrone=0,nextPress=0,nextFab=0,fabSide=1,MID_AT=3800;
    function s7Reset(){mid=null;boss=null;s7Win=null;s7After=0;s7MidDone=false;PROD=1;GQ=null;nextUnit=0;nextDrone=0;nextPress=0;nextFab=0;LOC={};}
    function mk(type,d){var e=foeMakeEnemy(type);if(!e)return null;e.gdSquad6=false;e.gdNat=d;e.gdSentry=d;e.enemyx=0;e.enemyy=0;e.enemyw=10;e.enemyh=10;e.enemy_life=d.life;return e;}
    function count(t){return enemy_array.filter(function(q){return q&&q.enemy_type==t&&q.enemyy!=null;}).length;}
    function dieMinor(e,d,score){if(d.boom)return;d.boom=1;hideR(e);gameScore=parseInt(gameScore)+score;if(!guest()&&Math.random()<.16&&fx()){var r=e.__lastP;if(r)fx().dropCapsule(r.x,r.y);}}
    function boomTick(e,d,p,s,big){
        if(lhit(d,'boom')){K.pop(p.x,p.y,s*(big?2.2:1.3),PAL,big);K.embers(p.x,p.y,s,big?20:8,'255,170,90',1.2);K.bits(p.x,p.y,big?16:8,s*.04,PAL,big?12:9);try{explosion_sound.currentTime=0;explosion_sound.play();}catch(err){}if(big)clank(.2,true);}
        d.boom++;if(d.boom>24){kill(e);}
    }
    function prodHit(n){if(guest())return;PROD=Math.max(.3,PROD-n);}

    // ---------- 미완성 기체 (벨트 위) ----------
    function unitStart(lane,bs){mk(40,{kind:'unit',lane:lane==null?Math.floor(Math.random()*3):lane,bs:bs==null?BL()+28:bs,t:0,life:6,act:0,fn:0,ph:Math.random()*6});}
    function unitUpdate(e){
        var d=e.gdNat,c=Context;d.t++;var z=d.bs-BL();
        if(z<.9){kill(e);return;}
        if(!d.boom&&z<13)d.act=Math.min(40,d.act+1);
        var up=ease(d.act/40),x=LANE(d.lane),p=at(z,x,.02+up*.1),s=p.s*.28;e.__lastP=p;
        if(d.boom){boomTick(e,d,{x:p.x,y:p.y-s},s,false);return;}
        c.save();c.globalAlpha=fA(z);drawUnit(c,p.x,p.y,s,d,up);c.restore();
        if(d.act>=40&&z>2.2&&z<11&&(d.t+Math.floor(d.ph*10))%74===0){var pc=playerCenter(),mx=p.x+s*.55,my=p.y-s*1.5,a=angTo(mx,my,pc.x,pc.y);eShoot(e,mx,my,a,3.6,'aim');if(z<7)eShoot(e,mx,my,a+rnd(-.2,.2),3.2,'aim');burst(mx,my,'255,160,90',4);}
        if(z<1.7&&touching(p.x,p.y-s,s*.8)&&K.canHitPlayer()&&lhit(d,'hit')){hurt(e,0);burst(p.x,p.y-s,'255,190,120',12);}
        setR(e,p.x-s*.7,p.y-s*(1.2+up*.9),s*1.4,s*(1.2+up*.9),d.life);
    }
    function drawUnit(c,x,y,s,d,up){   //미완성 전투 기체: 장갑이 덜 붙은 골격 몸통 + 외눈 + 팔 포신 (깨어나면 일어서며 눈이 붉게)
        c.save();c.translate(x,y);
        var h=s*(1.2+up*.9);
        c.fillStyle='rgba(0,0,0,.35)';c.beginPath();c.ellipse(0,0,s*.8,s*.18,0,0,6.2832);c.fill();   //그림자
        c.strokeStyle='#2a2624';c.lineWidth=Math.max(1,s*.14);c.lineCap='round';
        c.beginPath();c.moveTo(-s*.25,0);c.lineTo(-s*.3,-h*.42);c.moveTo(s*.25,0);c.lineTo(s*.3,-h*.42);c.stroke();   //다리 골격
        c.fillStyle='#4a4440';c.beginPath();c.moveTo(-s*.5,-h*.4);c.lineTo(s*.5,-h*.4);c.lineTo(s*.42,-h*.92);c.lineTo(-s*.42,-h*.92);c.closePath();c.fill();   //몸통
        c.fillStyle='#2e2a28';c.fillRect(-s*.2,-h*.86,s*.4,h*.4);   //장갑 안 붙은 가슴 (속이 보임)
        c.strokeStyle='rgba(200,70,40,.85)';c.lineWidth=Math.max(1,s*.04);c.beginPath();c.moveTo(-s*.14,-h*.8);c.lineTo(-s*.04,-h*.6);c.lineTo(-s*.12,-h*.5);c.moveTo(s*.12,-h*.82);c.lineTo(s*.05,-h*.62);c.stroke();   //붉은 배선
        c.fillStyle='#5a544e';c.fillRect(-s*.66,-h*.95,s*.3,s*.26);c.fillRect(s*.36,-h*.95,s*.3,s*.26);   //어깨
        c.fillStyle='#3a3532';c.fillRect(-s*.18,-h*1.08,s*.36,s*.24);   //머리
        var eye=up>.5?.6+.4*Math.sin(d.t*.3):.15;c.save();c.globalCompositeOperation='lighter';c.fillStyle='rgba(255,60,30,'+eye.toFixed(3)+')';c.fillRect(-s*.13,-h*1.01,s*.26,s*.06);if(up>.5){var g=c.createRadialGradient(0,-h*.98,0,0,-h*.98,s*.4);g.addColorStop(0,'rgba(255,80,40,.5)');g.addColorStop(1,'rgba(255,60,20,0)');c.fillStyle=g;c.fillRect(-s*.4,-h*1.4,s*.8,s*.8);}c.restore();   //외눈
        c.strokeStyle='#38322e';c.lineWidth=Math.max(1,s*.12);c.beginPath();c.moveTo(-s*.52,-h*.8);c.lineTo(-s*.62,-h*(.45+up*.15));c.stroke();   //왼팔
        c.save();c.translate(s*.52,-h*.8);c.rotate(-up*1.1);c.fillStyle='#4e4844';c.fillRect(-s*.08,0,s*.18,s*.62);c.fillStyle='#1a1716';c.fillRect(-s*.05,s*.5,s*.12,s*.16);c.restore();   //오른팔 포신 (깨어나면 들어 올림)
        c.restore();
    }

    // ---------- 용접 드론 ----------
    function droneWave(){var n=4+Math.floor(Math.random()*3),bx=rnd(-.5,.5);for(var i=0;i<n;i++)mk(41,{kind:'drone',wz:TR()+24+i*1.2,x:bx+(i-(n-1)/2)*.22,y:rnd(.45,.75),t:-i*8,life:2,hold:rnd(3.4,5),ht:0,dir:Math.random()<.5?1:-1,ph:Math.random()*6});popText.push({x:W()/2,y:H()*.24,text:'WELDER DRONES!',t:0,col:'#ffb04a'});}
    function droneUpdate(e){
        var d=e.gdNat,c=Context;d.t++;var z=d.wz-TR();
        if(!d.boom){if(z<=d.hold&&d.ht<320){d.ht++;d.wz=TR()+d.hold;z=d.hold;d.x+=d.dir*.006;if(Math.abs(d.x)>.85)d.dir*=-1;}else if(d.ht>=320){d.wz-=.06;d.y+=.004;}}
        if(z<.8||d.y>1.3){kill(e);return;}
        var p=at(z,d.x,d.y+Math.sin(d.t*.07+d.ph)*.03),s=p.s*.22;e.__lastP=p;
        if(d.boom){boomTick(e,d,p,s,false);return;}
        c.save();c.globalAlpha=fA(z);drawDrone(c,p.x,p.y,s,d);c.restore();
        if(d.ht>20&&d.ht<300&&(d.t+Math.floor(d.ph*20))%90===0){var pc=playerCenter(),a=angTo(p.x,p.y+s,pc.x,pc.y);eShoot(e,p.x,p.y+s,a,4.4,'aim');burst(p.x,p.y+s,'150,200,255',3);}
        setR(e,p.x-s*1.3,p.y-s*.8,s*2.6,s*1.8,d.life);
    }
    function drawDrone(c,x,y,s,d){   //용접 드론: 납작한 사각 몸체 + 회전 날개 4개 + 아래 용접 토치(푸른 불꽃)
        c.save();c.translate(x,y);c.rotate(Math.sin(d.t*.05+d.ph)*.12);
        c.fillStyle='#2c2826';for(var i=0;i<4;i++){var ax=(i%2?1:-1)*s*1.1,ay=(i<2?-1:1)*s*.35;c.fillRect(ax-s*.08,ay-s*.06,s*.16,s*.12);c.save();c.globalAlpha=.45;c.fillStyle='#8a8480';c.beginPath();c.ellipse(ax,ay-s*.12,s*.5*Math.abs(Math.sin(d.t*.9+i)),s*.08,0,0,6.2832);c.fill();c.restore();}
        c.strokeStyle='#3a3532';c.lineWidth=Math.max(1,s*.1);c.beginPath();c.moveTo(-s*1.1,-s*.35);c.lineTo(s*1.1,s*.35);c.moveTo(s*1.1,-s*.35);c.lineTo(-s*1.1,s*.35);c.stroke();
        c.fillStyle='#5a524c';c.fillRect(-s*.55,-s*.35,s*1.1,s*.7);c.fillStyle='#d09030';c.fillRect(-s*.55,-s*.35,s*1.1,s*.12);
        c.fillStyle='#1c1a18';c.fillRect(-s*.1,s*.35,s*.2,s*.4);
        c.globalCompositeOperation='lighter';var fl=.6+.4*Math.sin(d.t*.8),g=c.createRadialGradient(0,s*.85,0,0,s*.85,s*.6);g.addColorStop(0,'rgba(220,240,255,'+fl.toFixed(3)+')');g.addColorStop(.4,'rgba(100,170,255,'+(fl*.6).toFixed(3)+')');g.addColorStop(1,'rgba(60,120,255,0)');c.fillStyle=g;c.fillRect(-s*.6,s*.25,s*1.2,s*1.2);
        c.fillStyle='rgba(255,70,40,.9)';c.fillRect(-s*.2,-s*.12,s*.4,s*.1);
        c.restore();
    }

    // ---------- 유압 프레스 ----------
    function pressStart(lane){mk(42,{kind:'press',lane:lane==null?Math.floor(Math.random()*3):lane,wz:TR()+20,t:0,life:14,drop:0,slam:0});}
    function pressUpdate(e){
        var d=e.gdNat,c=Context;d.t++;var z=d.wz-TR();
        if(z<.7){kill(e);return;}
        var x=LANE(d.lane);
        //가까워지면(z 3.2 -> 1.9) 내리찍음
        if(!d.boom){if(z<3.4&&!d.slam){d.drop=Math.min(1,d.drop+.09);if(d.drop>=1){d.slam=1;}}else if(d.slam)d.slam++;}
        var hy=d.slam?Math.max(.02,.02+(d.slam>20?(d.slam-20)*.03:0)):lerp(1.05,.02,ease(d.drop)),top=at(z,x,1.2),p=at(z,x,hy),s=p.s*.55;e.__lastP=p;
        if(d.boom){boomTick(e,d,p,s*.6,true);return;}
        var al=fA(z);
        //바닥 경고: 가까워질수록 빠르게 깜빡이는 붉은 띠
        if(z<12&&!d.slam){var fl=Math.sin(d.t*(.25+(12-z)*.05))>0,f0=at(z-.35,x-.21,.03),f1=at(z+.35,x+.21,.03);c.save();c.globalAlpha=al*(fl?.65:.25);c.fillStyle='#ff3a20';c.beginPath();c.moveTo(at(z-.35,x-.21,.03).x,f0.y);c.lineTo(at(z-.35,x+.21,.03).x,f0.y);c.lineTo(at(z+.35,x+.21,.03).x,f1.y);c.lineTo(at(z+.35,x-.21,.03).x,f1.y);c.closePath();c.fill();c.restore();
            if(z<8&&once(d,'warn')){popText.push({x:p.x,y:H()*.3,text:'PRESS!',t:0,col:'#ff5a3a'});hiss(.08,.4);}}
        c.save();c.globalAlpha=al;
        c.strokeStyle='#2a2624';c.lineWidth=Math.max(2,s*.16);c.beginPath();c.moveTo(p.x-s*.3,top.y);c.lineTo(p.x-s*.3,p.y-s*.4);c.moveTo(p.x+s*.3,top.y);c.lineTo(p.x+s*.3,p.y-s*.4);c.stroke();   //유압 기둥
        c.fillStyle='#8a8070';c.fillRect(p.x-s*.12,top.y,s*.24,p.y-s*.4-top.y);   //피스톤
        c.fillStyle='#3e3834';c.fillRect(p.x-s*.75,p.y-s*.45,s*1.5,s*.45);c.fillStyle='#d0a030';for(var k=0;k<6;k++){c.beginPath();c.moveTo(p.x-s*.75+k*s*.25,p.y-s*.45);c.lineTo(p.x-s*.75+k*s*.25+s*.12,p.y-s*.45);c.lineTo(p.x-s*.75+k*s*.25,p.y);c.lineTo(p.x-s*.75+k*s*.25-s*.12,p.y);c.closePath();c.fill();}   //누름판 + 경고 띠
        if(e.__hit>0){e.__hit--;c.globalCompositeOperation='lighter';c.fillStyle='rgba(255,200,150,.35)';c.fillRect(p.x-s*.75,p.y-s*.45,s*1.5,s*.45);}
        c.restore();
        if(d.slam===1){clank(.28,true);shakeUntil=Math.max(shakeUntil||0,gameTime+12);camKick=Math.max(camKick||0,.4);K.ring(p.x,p.y,s*1.6,6,'255,200,140',16);burst(p.x,p.y,'255,190,110',20);for(var q=0;q<10;q++)K.embers(p.x+rnd(-s*.7,s*.7),p.y,s*.1,1,'255,160,80',1.2);}
        if(d.slam>=1&&d.slam<6&&K.canHitPlayer()&&lhit(d,'hit')){var pc=playerCenter();if(Math.abs(pc.x-p.x)<s*.75+playerWidth*.25&&pc.y>p.y-s*1.6-playerHeight*.3&&z<2.6){hurt(e,1);popText.push({x:pc.x,y:pc.y-70,text:'CRUSHED!',t:0,col:'#ff6a4a'});}}
        setR(e,p.x-s*.75,p.y-s*.45,s*1.5,s*.45,d.life);
    }

    // ---------- 생산 라인 (벽에 붙은 조립 기계) ----------
    function fabStart(side){mk(43,{kind:'fab',side:side,wz:TR()+30,t:0,life:30,fn:0});popText.push({x:W()/2,y:H()*.22,text:'PRODUCTION LINE - 부수면 적이 줄어요!',t:0,col:'#ffd04a'});}
    function fabUpdate(e){
        var d=e.gdNat,c=Context;d.t++;var z=d.wz-TR();
        if(z<1){kill(e);return;}
        var p=at(z,d.side*.95,.42),s=p.s*.55;e.__lastP=p;
        if(d.boom){boomTick(e,d,p,s*.7,true);return;}
        c.save();c.globalAlpha=fA(z);drawFab(c,p.x,p.y,s,d);c.restore();
        if(!guest()&&z>5&&z<24&&d.t%Math.round(150/PROD)===60&&count(40)<10){var ln=d.side<0?0:2;unitStart(ln,BL()+z);burst(p.x-d.side*s*.6,p.y+s*.3,'255,200,120',8);}   //벨트로 기체를 내보냄
        setR(e,p.x-s*.7,p.y-s*.8,s*1.4,s*1.6,d.life);
    }
    function drawFab(c,x,y,s,d){   //조립 기계: 벽에 박힌 큰 상자 + 붉게 맥동하는 핵 창 + 위아래로 움직이는 집게 팔
        c.save();c.translate(x,y);var sd=d.side;
        c.fillStyle='#3a3430';c.fillRect(-s*.7,-s*.8,s*1.4,s*1.6);c.strokeStyle='#1e1b19';c.lineWidth=Math.max(1,s*.05);c.strokeRect(-s*.7,-s*.8,s*1.4,s*1.6);
        c.fillStyle='#d0a030';c.fillRect(-s*.7,s*.62,s*1.4,s*.1);c.fillStyle='#1e1b19';for(var k=0;k<5;k++)c.fillRect(-s*.7+k*s*.3,s*.62,s*.15,s*.1);
        var pl=.55+.45*Math.sin(d.t*.12);c.save();c.globalCompositeOperation='lighter';var g=c.createRadialGradient(0,-s*.2,0,0,-s*.2,s*.45);g.addColorStop(0,'rgba(255,220,160,'+pl.toFixed(3)+')');g.addColorStop(.5,'rgba(255,90,30,'+(pl*.7).toFixed(3)+')');g.addColorStop(1,'rgba(255,40,10,0)');c.fillStyle=g;c.fillRect(-s*.45,-s*.65,s*.9,s*.9);c.restore();
        c.strokeStyle='#5a524c';c.lineWidth=Math.max(1,s*.05);c.strokeRect(-s*.3,-s*.5,s*.6,s*.6);
        var ay=Math.sin(d.t*.06)*s*.3;c.strokeStyle='#6a5e50';c.lineWidth=Math.max(1,s*.09);c.lineCap='round';c.beginPath();c.moveTo(-sd*s*.7,s*.2);c.lineTo(-sd*s*1.05,s*.1+ay);c.lineTo(-sd*s*1.25,s*.4+ay);c.stroke();   //집게 팔 (벨트 쪽으로)
        if(e7Flash(d)){c.globalCompositeOperation='lighter';c.fillStyle='rgba(255,220,180,.4)';c.fillRect(-s*.7,-s*.8,s*1.4,s*1.6);}
        c.restore();
    }
    function e7Flash(d){if(d.hitT>0){d.hitT--;return true;}return false;}
    function minorDamage7(e,dmg){
        var d=e.gdNat;if(!d||d.boom)return;
        d.life-=dmg;e.enemy_life=d.life;d.hitT=3;if(d.kind==='press')e.__hit=3;
        var r=e.gdRect;if(r)burst(r.x+r.w/2,r.y+r.h/2,'255,200,140',3);
        if(d.life<=0){
            if(d.kind==='fab'){dieMinor(e,d,1200);prodHit(.2);var pr=Math.round(PROD*100);popText.push({x:W()/2,y:H()*.3,text:'LINE DOWN!  PRODUCTION '+pr+'%',t:0,col:'#7aff9a'});gdCaption(FEM?'생산 라인 하나 부쉈어! 적이 줄어들 거야!':'생산 라인 파괴. 적 생산량 감소 확인.');}
            else if(d.kind==='press'){dieMinor(e,d,400);popText.push({x:r?r.x+r.w/2:W()/2,y:r?r.y:H()*.4,text:'PRESS DESTROYED!',t:0,col:'#ffd04a'});}
            else dieMinor(e,d,d.kind==='unit'?150:100);
        }
    }

    // =================== 중간 보스 ASSEMBLER ===================
    function midStart(){
        s7MidDone=true;var e=foeMakeEnemy(45);if(!e)return;K.clearMinions(e);eBullets=[];eLasers=[];gdFinalStage=true;
        mid={e:e,t:0,life:10000,maxLife:10000,z:30,x:0,y:.5,ph:'enter',pt:0,atk:null,at:0,hit:0,dying:0,rage:false,beam:null,claw:null,stun:0,fn:0,cyc:0};
        e.enemyx=0;e.enemyy=0;e.enemyw=10;e.enemyh=10;e.enemy_life=mid.life;
        popText.push({x:W()/2,y:H()*.2,text:'WARNING!!!  ASSEMBLER',t:0,col:'#ffb04a'});
        gdCaption(FEM?'천장에 매달린 조립 로봇이야! 집게로 내리꽂을 때 검으로 쳐 내!':'천장 크레인의 조립 로봇이다. 집게가 내려오면 검으로 받아쳐라.');
        snd(window.alam_sound);setTimeout(function(){try{alam_sound.pause();}catch(err){}},2000);clank(.2,true);
    }
    var MID_ATKS=['rivet','weld','claw','rivet','drop','weld','claw'];
    function midArm(b,i,p,s){   //팔 끝 위치 (0,1 위 팔 = 리벳총 / 2 왼쪽 아래 = 용접기 / 3 오른쪽 아래 = 집게)
        var sw=Math.sin(b.t*.05+i*1.7)*.15,cl=b.claw&&i===3?b.claw.k:0;
        var A=[[-1.25,-.15],[1.25,-.15],[-.95,.95],[.95,.95]][i];
        return{x:p.x+A[0]*s+sw*s*.3,y:p.y+A[1]*s+(i>=2?sw*s*.2:0)+cl*s*1.4};
    }
    function midUpdate(e){
        var b=mid;if(!b||b.e!==e){e.enemyy=null;e.gdRect=null;return;}
        var c=Context,w=W(),h=H(),pc=playerCenter();b.t++;b.pt++;gdEnsureListed(e,false);
        if(b.hit>0)b.hit--;
        if(b.dying){midDeath(b,e,c,w,h);return;}
        if(!b.rage&&b.life<b.maxLife*.5){b.rage=true;popText.push({x:w/2,y:h*.3,text:'OVERDRIVE',t:0,col:'#ff4a3a'});gdCaption(FEM?'과부하 상태야! 공격이 빨라졌어!':'과부하 가동. 공격 속도가 올라간다.');}
        var R=b.rage?1.3:1,pu=Math.max(-.6,Math.min(.6,(pc.x/w-.5)*1.6));
        if(b.ph==='enter'){var k=Math.min(1,b.t/220);b.z=lerp(30,4.6,ease(k));if(k>=1){b.ph='fight';b.pt=0;}}
        else{
            if(b.stun>0){b.stun--;b.atk=null;b.claw=null;b.beam=null;}
            else if(!b.atk){b.z+=(4.6-b.z)*.03;b.x+=(pu-b.x)*.01;if(b.pt>(b.rage?40:60)){b.atk=MID_ATKS[b.cyc++%MID_ATKS.length];b.at=0;b.pt=0;}}
            if(b.atk)midAttack(b,e,c,w,h,pc,R);
        }
        var p=at(b.z,b.x+Math.sin(b.t*.013)*.05,b.y),s=p.s*1.1;b.sp=p;b.ss=s;
        drawMid(c,b,p,s);
        if(b.beam)drawWeld(c,b,p,s,pc);
        var al=b.ph==='enter'&&b.t<120;if(al)hideR(e);else setR(e,p.x-s*1.1,p.y-s*.9,s*2.2,s*1.8,b.life);
        GQ=[b,'ASSEMBLER','#5a2a10','#ffb04a'];
    }
    function midAttack(b,e,c,w,h,pc,R){
        b.at++;var p=b.sp||at(b.z,b.x,b.y),s=b.ss||p.s*1.1;
        if(b.atk==='rivet'){   //위 팔 두 개의 리벳총으로 짧은 연사
            if(b.at>20&&b.at<90&&b.at%Math.round(7/R)===0){var i=b.at%2,m=midArm(b,i,p,s),a=angTo(m.x,m.y,pc.x,pc.y)+rnd(-.12,.12);eShoot(e,m.x,m.y,a,5,'aim');burst(m.x,m.y,'255,220,150',3);if(b.at%14===0)gdEnemySfx('aim');}
            if(b.at>100){b.atk=null;b.pt=0;}
        }else if(b.atk==='weld'){   //용접 빔: 붉은 예고선 -> 바닥을 가로질러 쓸어 가는 푸른 빔
            if(b.at===1){b.beam={t:0,dir:Math.random()<.5?1:-1,dbl:b.rage};popText.push({x:w/2,y:h*.3,text:'WELDING BEAM!',t:0,col:'#9fd8ff'});}
            if(b.beam){b.beam.t++;if(b.beam.t===50)hiss(.12,1.2);}
            if(b.at>150){b.atk=null;b.beam=null;b.pt=0;}
        }else if(b.atk==='drop'){   //벨트 위로 미완성 기체 투하
            if(b.at===20){popText.push({x:w/2,y:h*.28,text:'REINFORCEMENT!',t:0,col:'#ffb04a'});if(!guest()){for(var q=0;q<3;q++)unitStart(q,BL()+b.z+q*.6);}clank(.16,false);}
            if(b.at>70){b.atk=null;b.pt=0;}
        }else if(b.atk==='claw'){   //집게 내리꽂기: 플레이어 쪽으로 다가와 집게를 길게 뻗어 찍음 (찍는 순간 검으로 쳐 내면 막힘)
            if(b.at===1){b.claw={k:0,n:b.cyc,hit:0};popText.push({x:w/2,y:h*.3,text:'CLAW STRIKE!',t:0,col:'#ff7a5a'});}
            var C=b.claw;if(!C){b.atk=null;return;}
            if(b.at<50){b.z+=(2.7-b.z)*.05;b.x+=((pc.x/w-.5)*1.4-b.x)*.05;}
            if(b.at>=40&&b.at<58)C.k=Math.min(1,C.k+.07);
            if(b.at===58&&!C.hit){C.hit=1;var m=midArm(b,3,p,s),near=Math.hypot(m.x-pc.x,m.y-pc.y)<s*1.1+playerWidth*.5;
                if(near&&!LOC['c'+C.n]&&gdParryOK(18,e,m.x)){LOC['c'+C.n]=1;gdClash(e);b.stun=70;popText.push({x:m.x,y:m.y-40,text:'STAGGER!',t:0,col:'#9fe8ff'});clank(.25,false);}
                else if(near){hurt(e,1);burst(pc.x,pc.y,'255,160,110',16);}
                else{shakeUntil=Math.max(shakeUntil||0,gameTime+8);burst(m.x,m.y,'255,200,140',14);clank(.18,true);}}
            if(b.at>58)C.k=Math.max(0,C.k-.04);
            if(b.at>90){b.atk=null;b.claw=null;b.pt=0;}
        }
    }
    function weldLine(b,p,s,w,h){   //용접 빔 끝점: 왼쪽 아래 팔 -> 바닥 쪽 (가로로 쓸어 감)
        var B=b.beam,o=midArm(b,2,p,s),k=Math.max(0,Math.min(1,(B.t-50)/90)),tx=B.dir>0?lerp(w*.05,w*.95,k):lerp(w*.95,w*.05,k);return{o:o,tx:tx,ty:h*.92};
    }
    function drawWeld(c,b,p,s,pc){
        var B=b.beam,w=W(),h=H(),L=weldLine(b,p,s,w,h),lines=[L];
        if(B.dbl){var o2=midArm(b,3,p,s);lines.push({o:o2,tx:w-L.tx,ty:L.ty});}
        c.save();c.globalCompositeOperation='lighter';c.lineCap='round';
        lines.forEach(function(q,qi){
            if(B.t<50){var aim=B.dir>0?w*.05:w*.95;if(qi)aim=w-aim;c.strokeStyle='rgba(255,60,40,'+(.3+.4*(B.t%8<4?1:0))+')';c.lineWidth=2;c.beginPath();c.moveTo(q.o.x,q.o.y);c.lineTo(aim,q.ty);c.stroke();}
            else{var wd=10+4*Math.sin(B.t*.6);c.strokeStyle='rgba(120,180,255,.45)';c.lineWidth=wd*2.2;c.beginPath();c.moveTo(q.o.x,q.o.y);c.lineTo(q.tx,q.ty);c.stroke();c.strokeStyle='rgba(235,248,255,.95)';c.lineWidth=wd*.6;c.stroke();
                burst(q.tx,q.ty,'200,230,255',2);
                if(K.canHitPlayer()&&segD(pc.x,pc.y,q.o.x,q.o.y,q.tx,q.ty)<wd+playerWidth*.22&&lhit(B,'h'+Math.floor(B.t/30))){hurt(b.e,0);burst(pc.x,pc.y,'180,220,255',12);}}
        });
        c.restore();
    }
    function drawMid(c,b,p,s){   //ASSEMBLER: 천장 레일 대차 + 케이블 + 육각 몸체(경고 띠, 붉은 핵 눈) + 네 팔
        var al=b.dying?Math.max(0,1-(b.dying-120)/40):Math.min(1,fA(b.z)+.2);if(al<=0)return;
        c.save();c.globalAlpha=al;
        var top=at(b.z,b.x,1.18);
        c.strokeStyle='#1e1b19';c.lineWidth=Math.max(2,s*.08);c.beginPath();c.moveTo(p.x-s*.4,top.y);c.lineTo(p.x-s*.3,p.y-s*.8);c.moveTo(p.x+s*.4,top.y);c.lineTo(p.x+s*.3,p.y-s*.8);c.stroke();   //매단 케이블
        c.fillStyle='#4a423c';c.fillRect(p.x-s*.8,top.y-s*.15,s*1.6,s*.3);c.fillStyle='#d0a030';c.fillRect(p.x-s*.8,top.y+s*.1,s*1.6,s*.06);   //레일 대차
        for(var i=0;i<4;i++){var m=midArm(b,i,p,s),sh={x:p.x+(i%2?1:-1)*s*.75,y:p.y+(i<2?-.4:.45)*s},el={x:(sh.x+m.x)/2+(i%2?1:-1)*s*.25,y:(sh.y+m.y)/2-s*.2};
            c.strokeStyle='#2e2a27';c.lineWidth=Math.max(2,s*.2);c.lineCap='round';c.beginPath();c.moveTo(sh.x,sh.y);c.lineTo(el.x,el.y);c.lineTo(m.x,m.y);c.stroke();
            c.strokeStyle='#6a5e52';c.lineWidth=Math.max(1,s*.07);c.stroke();
            c.fillStyle='#1c1a18';c.beginPath();c.arc(el.x,el.y,s*.12,0,6.2832);c.fill();
            if(i<2){c.fillStyle='#3a3430';c.fillRect(m.x-s*.14,m.y-s*.1,s*.28,s*.34);c.fillStyle='#101010';c.fillRect(m.x-s*.05,m.y+s*.2,s*.1,s*.1);}   //리벳총
            else if(i===2){c.fillStyle='#3a3430';c.beginPath();c.arc(m.x,m.y,s*.14,0,6.2832);c.fill();c.save();c.globalCompositeOperation='lighter';var gl=b.beam?1:.35,g=c.createRadialGradient(m.x,m.y,0,m.x,m.y,s*.35);g.addColorStop(0,'rgba(220,240,255,'+gl+')');g.addColorStop(1,'rgba(80,150,255,0)');c.fillStyle=g;c.fillRect(m.x-s*.35,m.y-s*.35,s*.7,s*.7);c.restore();}   //용접기
            else{var op=b.claw?.5+.5*b.claw.k:.2;c.strokeStyle='#8a7a66';c.lineWidth=Math.max(2,s*.09);c.beginPath();c.moveTo(m.x,m.y);c.lineTo(m.x-s*.3*op-s*.1,m.y+s*.35);c.moveTo(m.x,m.y);c.lineTo(m.x+s*.3*op+s*.1,m.y+s*.35);c.stroke();}   //집게
        }
        //몸체
        c.fillStyle='#3e3732';c.beginPath();for(var k=0;k<6;k++){var a=k*Math.PI/3+Math.PI/6;c.lineTo(p.x+Math.cos(a)*s*.95,p.y+Math.sin(a)*s*.85);}c.closePath();c.fill();
        c.strokeStyle='#1e1b19';c.lineWidth=Math.max(1,s*.05);c.stroke();
        c.fillStyle='#d0a030';c.fillRect(p.x-s*.7,p.y+s*.45,s*1.4,s*.12);c.fillStyle='#1e1b19';for(k=0;k<6;k++)c.fillRect(p.x-s*.7+k*s*.24,p.y+s*.45,s*.12,s*.12);
        c.fillStyle='#1a1716';c.beginPath();c.arc(p.x,p.y-s*.05,s*.38,0,6.2832);c.fill();
        c.save();c.globalCompositeOperation='lighter';var pl=b.stun>0?.3:.6+.4*Math.sin(b.t*(b.rage?.3:.15)),g2=c.createRadialGradient(p.x,p.y-s*.05,0,p.x,p.y-s*.05,s*.5);g2.addColorStop(0,'rgba(255,230,190,'+pl.toFixed(3)+')');g2.addColorStop(.35,'rgba(255,80,30,'+(pl*.8).toFixed(3)+')');g2.addColorStop(1,'rgba(255,40,10,0)');c.fillStyle=g2;c.fillRect(p.x-s*.5,p.y-s*.55,s,s);
        if(b.hit>3){c.fillStyle='rgba(255,220,180,.12)';c.beginPath();c.arc(p.x,p.y,s*.95,0,6.2832);c.fill();}
        if(b.stun>0&&b.t%6<3){c.strokeStyle='rgba(160,230,255,.8)';c.lineWidth=2;c.beginPath();c.arc(p.x,p.y,s*1.1,0,6.2832);c.stroke();}
        c.restore();
        c.restore();
    }
    function midDeath(b,e,c,w,h){   //불꽃을 튀기며 레일에서 떨어져 벨트 위로 추락 -> 큰 폭발
        var d=++b.dying;if(d===1||once(b,'start')){b.beam=null;b.claw=null;b.atk=null;eBullets=[];eLasers=[];popText.push({x:w/2,y:h*.28,text:'ASSEMBLER DOWN!',t:0,col:'#ffd04a'});gdCaption(FEM?'떨어진다! 조심해!':'레일에서 떨어진다. 폭발에 주의.');}
        if(d<100){b.y=Math.max(.15,b.y-.0015*d*.08);b.x+=Math.sin(d*.3)*.004;}
        var p=at(b.z,b.x,b.y),s=p.s*1.1;
        if(d%6===0)K.pop(p.x+rnd(-s,s),p.y+rnd(-s*.6,s*.6),s*rnd(.3,.6),PAL,false);
        if(d%3===0)K.embers(p.x,p.y,s*.6,3,'255,160,70',1.2);
        drawMid(c,b,p,s);
        if(d===120){K.flash(p.x,p.y,.8,PAL.flash);K.plasma(p.x,p.y,s*2.4,70,PAL);K.ring(p.x,p.y,s*4,14,PAL.o,28);K.bits(p.x,p.y,30,s*.06,PAL,14);K.sfx(true);camKick=Math.max(camKick||0,1);gameScore=parseInt(gameScore)+6000;try{if(!guest())gdDropRevive(w/2,h*.4);}catch(err){}}
        if(d>165){e.enemyy=null;e.gdRect=null;mid=null;gdFinalStage=false;if(!guest())s7After=gameTime+200;}
    }

    // =================== 최종 보스 PROTOTYPE Ω ===================
    function bossStart(){
        var e=foeMakeEnemy(46);if(!e)return;K.clearMinions(e);eBullets=[];eLasers=[];gdFinalStage=true;
        boss={e:e,t:0,life:16000,maxLife:16000,z:5.2,x:0,rise:0,ph:'emerge',pt:0,atk:null,at:0,hit:0,dying:0,armor:1,purge:0,cols:null,blade:null,stun:0,fn:0,cyc:0,hammer:0};
        e.enemyx=0;e.enemyy=0;e.enemyw=10;e.enemyh=10;e.enemy_life=boss.life;
        popText.push({x:W()/2,y:H()*.2,text:'WARNING!!!  PROTOTYPE Ω',t:0,col:'#ff5a3a'});
        gdCaption(FEM?'조립 구덩이에서 거대한 기체가 일어나…! M.A.I가 직접 만든 시제기야!':'조립 구덩이에서 시제 기체 기동 확인. M.A.I 의 최신 병기다.');
        snd(window.alam_sound);setTimeout(function(){try{alam_sound.pause();}catch(err){}},2500);clank(.3,true);
    }
    var BOSS_ATKS1=['missile','slam','cannon','slam','missile','blade'],BOSS_ATKS2=['blade','slam','missile','blade','cannon','slam'];
    function bossGeo(b){var p=at(b.z,b.x,0),s=p.s*1.05,lift=(1-ease(b.rise))*s*3.2+s*.9;return{p:p,s:s,bx:p.x,by:p.y+lift};}   //by = 발 위치 (일어날 때 아래에서 올라옴)
    function bossUpdate(e){
        var b=boss;if(!b||b.e!==e){e.enemyy=null;e.gdRect=null;return;}
        var c=Context,w=W(),h=H(),pc=playerCenter();b.t++;b.pt++;gdEnsureListed(e,false);
        if(b.hit>0)b.hit--;
        if(b.dying){bossDeath(b,e,c,w,h);return;}
        if(b.ph==='emerge'){b.rise=Math.min(1,b.t/240);if(b.t%20===0){shakeUntil=Math.max(shakeUntil||0,gameTime+10);clank(.12,true);}if(b.t%4===0){var g0=bossGeo(b);K.embers(g0.bx+rnd(-g0.s,g0.s),g0.p.y,g0.s*.2,2,'255,150,60',1.4);}if(b.rise>=1){b.ph='fight';b.pt=0;}}
        else{
            if(b.armor&&b.life<b.maxLife*.6&&!b.purge){b.purge=1;b.atk=null;b.cols=null;b.blade=null;}
            if(b.purge){b.purge++;if(b.purge===30){b.armor=0;var gp=bossGeo(b);K.flash(gp.bx,gp.by-gp.s*1.9,.6,PAL.flash);K.ring(gp.bx,gp.by-gp.s*1.9,gp.s*3,10,PAL.o,24);K.bits(gp.bx,gp.by-gp.s*1.9,26,gp.s*.05,PAL,16);clank(.3,true);hiss(.18,1.4);popText.push({x:w/2,y:h*.3,text:'ARMOR PURGE!',t:0,col:'#ff7a3a'});gdCaption(FEM?'장갑을 벗었어! 가슴 노심이 드러났어, 지금이야!':'장갑 분리. 노심이 노출됐다 - 집중 사격!');}if(b.purge>70){b.purge=0;b.pt=0;}}
            else if(b.stun>0){b.stun--;b.atk=null;b.blade=null;}
            else if(!b.atk){b.z+=(5.2-b.z)*.03;b.x+=((pc.x/w-.5)*.45-b.x)*.008;if(b.pt>(b.armor?70:45)){var L=b.armor?BOSS_ATKS1:BOSS_ATKS2;b.atk=L[b.cyc++%L.length];b.at=0;b.pt=0;}}
            if(b.atk)bossAttack(b,e,c,w,h,pc);
        }
        var g=bossGeo(b);
        drawPit(c,b,g);drawBoss(c,b,g);drawWave(c,b,g);
        if(b.cols)drawCols(c,b,w,h,pc);
        var cy=g.by-g.s*1.9;b.core={x:g.bx,y:cy,r:g.s*.32};
        if(b.ph==='emerge'&&b.rise<.7)hideR(e);else setR(e,g.bx-g.s*.9,g.by-g.s*2.9,g.s*1.8,g.s*2.4,b.life);
        GQ=[b,'PROTOTYPE Ω','#5a1408','#ff6a3a'];
    }
    function bossAttack(b,e,c,w,h,pc){
        b.at++;var g=bossGeo(b),s=g.s,sp=b.armor?1:1.35;
        if(b.atk==='missile'){   //어깨 미사일 포드 일제 사격
            if(b.at===10)popText.push({x:w/2,y:h*.3,text:'MISSILE SALVO!',t:0,col:'#ffb04a'});
            if(b.at>20&&b.at<20+(b.armor?48:64)&&b.at%8===0){var sd=(b.at/8)%2?1:-1,mx=g.bx+sd*s*.95,my=g.by-s*2.55;eShoot(e,mx,my,-Math.PI/2+sd*.6+rnd(-.3,.3),3.2,'homing');burst(mx,my,'255,190,120',5);gdEnemySfx('homing');}
            if(b.at>100){b.atk=null;b.pt=0;}
        }else if(b.atk==='cannon'){   //가슴 아래 용융포: 크고 느린 불덩이
            if(b.at>24&&b.at%(b.armor?22:16)===0&&b.at<110){var mx2=g.bx,my2=g.by-s*1.5,a=angTo(mx2,my2,pc.x,pc.y);for(var q=-1;q<=1;q++)eShoot(e,mx2,my2,a+q*.22,2.6*sp,'aim');burst(mx2,my2,'255,140,60',8);clank(.1,true);}
            if(b.at>130){b.atk=null;b.pt=0;}
        }else if(b.atk==='slam'){   //망치 내려치기: 붉게 빛나는 세로 줄(경고) -> 불기둥이 솟음
            if(b.at===1){b.hammer=0;var n=5,pcol=Math.max(0,Math.min(n-1,Math.floor(pc.x/w*n))),set={};set[pcol]=1;var extra=b.armor?1:2;while(Object.keys(set).length<1+extra){set[Math.floor(Math.random()*n)]=1;}b.cols={n:n,on:Object.keys(set).map(Number),t:0,id:b.cyc};popText.push({x:w/2,y:h*.3,text:'HAMMER SLAM!',t:0,col:'#ff6a3a'});}
            b.hammer=b.at<40?b.at/40:Math.max(0,1-(b.at-40)/8);
            if(b.cols)b.cols.t++;
            if(b.at===48){clank(.35,true);shakeUntil=Math.max(shakeUntil||0,gameTime+16);camKick=Math.max(camKick||0,.7);K.ring(g.bx+s*1.1,g.by,s*2.5,8,'255,170,90',20);}
            if(b.at>95){b.atk=null;b.cols=null;b.pt=0;}
        }else if(b.atk==='blade'){   //칼날 검기: 왼팔 칼날을 치켜들었다 내리그어 초승달 검기를 날림. 검기가 닿는 순간 그쪽으로 검을 휘두르면 튕겨 내고 보스가 크게 휘청
            if(b.at===1){b.blade={k:0,n:b.cyc,wave:null};popText.push({x:w/2,y:h*.3,text:'BLADE WAVE!',t:0,col:'#ff5a5a'});hiss(.1,.5);}
            var B=b.blade;if(!B){b.atk=null;return;}
            if(b.at<40)B.k=Math.min(1,b.at/30);
            if(b.at===44){var tip=bladeTip(b,g);B.wave={x0:tip.x,y0:tip.y,x:tip.x,y:tip.y,tx:pc.x+rnd(-20,20),ty:pc.y,t:0,done:0};clank(.12,false);hiss(.14,.6);}
            if(b.at>44)B.k=Math.max(0,B.k-.05);
            var Wv=B.wave;
            if(Wv&&!Wv.done){Wv.t++;var kk=ease(Math.min(1,Wv.t/(b.armor?42:34)));Wv.x=lerp(Wv.x0,Wv.tx,kk);Wv.y=lerp(Wv.y0,Wv.ty,kk);
                if(kk>=1){Wv.done=1;var hw=s*.9,near=Math.abs(pc.x-Wv.x)<hw+playerWidth*.3;
                    if(near&&!LOC['b'+B.n]&&gdParryOK(18,e,Wv.x)){LOC['b'+B.n]=1;gdClash(e);b.stun=90;popText.push({x:Wv.x,y:Wv.y-60,text:'REFLECT!  STAGGER',t:0,col:'#9fe8ff'});clank(.3,false);K.ring(Wv.x,Wv.y,hw*1.6,6,'160,230,255',16);}
                    else if(near){hurt(e,1);burst(pc.x,pc.y,'255,150,110',18);popText.push({x:pc.x,y:pc.y-70,text:'HEAVY HIT',t:0,col:'#ff6a4a'});}
                    else burst(Wv.x,Wv.y,'255,200,150',10);}}
            if(b.at>130){b.atk=null;b.blade=null;b.pt=0;}
        }
    }
    function bladeTip(b,g){var s=g.s,sway=Math.sin(b.t*.03)*s*.03,ty=g.by-s*1.05,bk=b.blade?b.blade.k:0,a=.2+bk*.9,L=s*(.9+1.3*bk);return{x:g.bx-s*1.1+sway-Math.sin(a)*L,y:ty-s*1.35+Math.cos(a)*L};}
    function drawWave(c,b,g){var B=b.blade,Wv=B&&B.wave;if(!Wv||Wv.done&&Wv.t>60)return;if(Wv.done)Wv.t++;
        var k=Math.min(1,Wv.t/40),r=g.s*(.4+.6*k),al=Wv.done?Math.max(0,1-(Wv.t-40)/14):1;if(al<=0)return;
        var ang=Math.atan2(Wv.ty-Wv.y0,Wv.tx-Wv.x0);
        c.save();c.translate(Wv.x,Wv.y);c.rotate(ang);c.globalCompositeOperation='lighter';c.globalAlpha=al;
        c.strokeStyle='rgba(255,80,50,.45)';c.lineWidth=r*.35;c.beginPath();c.arc(-r*.4,0,r,-1.1,1.1);c.stroke();
        c.strokeStyle='rgba(255,220,200,.95)';c.lineWidth=r*.1;c.beginPath();c.arc(-r*.4,0,r,-1.05,1.05);c.stroke();
        c.restore();}
    function drawPit(c,b,g){   //조립 구덩이: 바닥에 뚫린 타원 구멍 + 안에서 올라오는 용융 빛
        var x=at(b.z,0,0).x,y=g.p.y,s=g.s,rw=s*2.1,rh=s*.34,pl=.55+.2*Math.sin(b.t*.08);
        c.save();c.globalAlpha=Math.min(1,fA(b.z)+.3);
        c.fillStyle='#0c0807';c.beginPath();c.ellipse(x,y,rw,rh,0,0,6.2832);c.fill();
        c.globalCompositeOperation='lighter';var gr=c.createRadialGradient(x,y,0,x,y,rw);gr.addColorStop(0,'rgba(255,140,50,'+(pl*.55).toFixed(3)+')');gr.addColorStop(.7,'rgba(255,70,20,'+(pl*.25).toFixed(3)+')');gr.addColorStop(1,'rgba(255,40,10,0)');c.fillStyle=gr;c.beginPath();c.ellipse(x,y,rw,rh,0,0,6.2832);c.fill();
        c.strokeStyle='rgba(208,160,48,.8)';c.lineWidth=Math.max(2,s*.05);c.beginPath();c.ellipse(x,y,rw,rh,0,0,6.2832);c.stroke();
        c.restore();
    }
    function drawCols(c,b,w,h,pc){   //불기둥 줄: 경고(붉은 띠 깜빡임) -> 솟구치는 불기둥 (그 줄에 있으면 피해)
        var C=b.cols,cw=w/C.n,fire=C.t>=48&&C.t<78,warn=C.t<48;
        c.save();c.globalCompositeOperation='lighter';
        C.on.forEach(function(ci){var x0=ci*cw;
            if(warn){c.fillStyle='rgba(255,50,30,'+((C.t%10<5?.22:.08)+C.t/48*.12).toFixed(3)+')';c.fillRect(x0,0,cw,h);c.strokeStyle='rgba(255,90,60,.6)';c.lineWidth=2;c.strokeRect(x0+2,0,cw-4,h);}
            else if(fire){var k=(C.t-48)/30,g=c.createLinearGradient(0,h,0,0);g.addColorStop(0,'rgba(255,240,190,.95)');g.addColorStop(.4,'rgba(255,130,40,'+(.8*(1-k*.5)).toFixed(3)+')');g.addColorStop(1,'rgba(255,60,10,0)');c.fillStyle=g;c.fillRect(x0+cw*.08,0,cw*.84,h);
                if(C.t%3===0)K.embers(x0+cw/2+rnd(-cw*.3,cw*.3),h*rnd(.3,.9),cw*.2,2,'255,170,80',1.4);
                if(pc.x>x0&&pc.x<x0+cw&&K.canHitPlayer()&&!LOC['f'+C.id+'_'+ci]){LOC['f'+C.id+'_'+ci]=1;hurt(b.e,0);popText.push({x:pc.x,y:pc.y-70,text:'BURN!',t:0,col:'#ff6a3a'});}}
        });
        c.restore();
    }
    function mgrad(c,x0,y0,x1,y1,a,b2){var g=c.createLinearGradient(x0,y0,x1,y1);g.addColorStop(0,a);g.addColorStop(1,b2);return g;}
    function poly(c,P){c.beginPath();c.moveTo(P[0],P[1]);for(var i=2;i<P.length;i+=2)c.lineTo(P[i],P[i+1]);c.closePath();}
    function drawBoss(c,b,g){   //PROTOTYPE Ω: 각진 흉갑 상체(패널 선·환기구·리벳) + 낮게 묻힌 투구형 머리와 붉은 시야 슬릿 + 거대한 어깨 장갑(미사일 해치) + 오른팔 유압 망치 + 왼팔 접이식 칼날, 가슴 노심(장갑 벗으면 드러남)
        var x=g.bx,y=g.by,s=g.s,dy=b.dying?Math.max(0,1-(b.dying-150)/40):1;if(dy<=0)return;
        c.save();c.globalAlpha=Math.min(1,fA(b.z)+.3)*dy;
        c.beginPath();c.rect(-W(),-H(),W()*3,g.p.y+H()+s*.1);c.clip();   //구덩이(바닥) 아래는 안 보임 (조립 구덩이에 허리까지 잠긴 채 싸움)
        var sw=Math.sin(b.t*.03)*s*.03,X=x+sw,DK='#221d1a',MD='#463c36',LT='#776a60',AC='#c8661e',LN='rgba(10,8,7,.75)',HL='rgba(255,230,200,.16)';
        c.lineJoin='round';
        //다리·골반 (대부분 구덩이 아래)
        c.fillStyle=mgrad(c,x-s*.6,0,x+s*.6,0,'#2e2723','#1a1614');c.fillRect(x-s*.58,y-s*1.0,s*.4,s*1.0);c.fillRect(x+s*.18,y-s*1.0,s*.4,s*1.0);
        c.fillStyle='#8a7a6a';c.fillRect(x-s*.42,y-s*.95,s*.07,s*.8);c.fillRect(x+s*.35,y-s*.95,s*.07,s*.8);   //유압 피스톤
        var ty=y-s*1.05;
        c.fillStyle=MD;poly(c,[x-s*.5,ty,x+s*.5,ty,x+s*.42,ty-s*.38,x-s*.42,ty-s*.38]);c.fill();
        c.fillStyle=AC;c.fillRect(x-s*.42,ty-s*.2,s*.84,s*.07);c.fillStyle=DK;for(var k=0;k<7;k++){c.beginPath();c.moveTo(x-s*.42+k*s*.12,ty-s*.2);c.lineTo(x-s*.36+k*s*.12,ty-s*.2);c.lineTo(x-s*.42+k*s*.12+s*.03,ty-s*.13);c.lineTo(x-s*.48+k*s*.12+s*.03,ty-s*.13);c.closePath();c.fill();}   //허리 경고 띠
        //등 뒤 배관 (어깨 -> 팔)
        c.strokeStyle='#15110f';c.lineWidth=Math.max(2,s*.07);c.beginPath();c.moveTo(X-s*.7,ty-s*1.3);c.quadraticCurveTo(X-s*1.3,ty-s*.9,X-s*1.2,ty-s*.5);c.moveTo(X+s*.7,ty-s*1.3);c.quadraticCurveTo(X+s*1.3,ty-s*.9,X+s*1.2,ty-s*.5);c.stroke();
        //흉갑 상체: 아래가 좁고 위가 넓은 각진 판
        var T=[X-s*.9,ty-s*.38,X+s*.9,ty-s*.38,X+s*1.12,ty-s*1.1,X+s*.95,ty-s*1.5,X-s*.95,ty-s*1.5,X-s*1.12,ty-s*1.1];
        c.fillStyle=mgrad(c,X-s,ty-s*1.5,X+s*.6,ty-s*.3,'#5a4e46','#1e1a17');poly(c,T);c.fill();c.strokeStyle=LN;c.lineWidth=Math.max(1,s*.025);c.stroke();
        c.strokeStyle=HL;c.lineWidth=Math.max(1,s*.02);c.beginPath();c.moveTo(X-s*.93,ty-s*1.47);c.lineTo(X+s*.93,ty-s*1.47);c.stroke();
        c.strokeStyle=LN;c.lineWidth=Math.max(1,s*.018);c.beginPath();c.moveTo(X-s*1.0,ty-s*1.1);c.lineTo(X-s*.58,ty-s*1.1);c.lineTo(X-s*.5,ty-s*.42);c.moveTo(X+s*1.0,ty-s*1.1);c.lineTo(X+s*.58,ty-s*1.1);c.lineTo(X+s*.5,ty-s*.42);c.stroke();   //패널 선
        c.fillStyle='#120e0c';for(k=0;k<4;k++){c.fillRect(X-s*.92,ty-s*(.95-k*.12),s*.3,s*.05);c.fillRect(X+s*.62,ty-s*(.95-k*.12),s*.3,s*.05);}   //옆구리 환기구
        c.fillStyle='#8a7a6a';[[-.8,-1.38],[.8,-1.38],[-.72,-.48],[.72,-.48]].forEach(function(r){c.beginPath();c.arc(X+r[0]*s,ty+r[1]*s,s*.025,0,6.2832);c.fill();});   //리벳
        //가슴 노심
        var cx=X,cy=ty-s*.85,pl=.6+.4*Math.sin(b.t*(b.armor?.1:.22));
        c.fillStyle='#0e0b0a';c.beginPath();c.arc(cx,cy,s*.34,0,6.2832);c.fill();
        c.save();c.globalCompositeOperation='lighter';var g2=c.createRadialGradient(cx,cy,0,cx,cy,s*.55);g2.addColorStop(0,'rgba(255,240,200,'+(b.armor?.25:pl).toFixed(3)+')');g2.addColorStop(.35,'rgba(255,110,30,'+(b.armor?.15:pl*.85).toFixed(3)+')');g2.addColorStop(1,'rgba(255,50,10,0)');c.fillStyle=g2;c.fillRect(cx-s*.55,cy-s*.55,s*1.1,s*1.1);c.restore();
        if(b.armor||(b.purge&&b.purge<30)){var off=b.purge?b.purge*s*.025:0,dn=b.purge?b.purge*s*.01:0;
            [[-1,cx-s*.04-off],[1,cx+s*.04+off]].forEach(function(q){var sd=q[0],px=q[1];c.fillStyle=mgrad(c,px,cy-s*.4,px+sd*s*.5,cy+s*.4,'#887a6e','#3e3530');poly(c,[px,cy-s*.42+dn,px+sd*s*.5,cy-s*.36+dn,px+sd*s*.56,cy+s*.2+dn,px+sd*s*.2,cy+s*.42+dn,px,cy+s*.36+dn]);c.fill();c.strokeStyle=LN;c.lineWidth=Math.max(1,s*.022);c.stroke();
                c.fillStyle=AC;c.fillRect(Math.min(px,px+sd*s*.36),cy+s*.12+dn,s*.36,s*.05);});}
        else{c.strokeStyle='#5a4e46';c.lineWidth=Math.max(1,s*.05);c.beginPath();c.arc(cx,cy,s*.34,0,6.2832);c.stroke();c.strokeStyle='rgba(255,150,70,.6)';c.lineWidth=Math.max(1,s*.02);for(k=0;k<6;k++){var aa=k*1.047+b.t*.02;c.beginPath();c.moveTo(cx+Math.cos(aa)*s*.2,cy+Math.sin(aa)*s*.2);c.lineTo(cx+Math.cos(aa)*s*.33,cy+Math.sin(aa)*s*.33);c.stroke();}if(b.t%5===0)K.embers(cx,cy,s*.15,1,'255,170,90',1);}
        //어깨 장갑 + 미사일 해치
        [-1,1].forEach(function(sd){var ox=X+sd*s*1.1,oy=ty-s*1.42;
            c.fillStyle=mgrad(c,ox,oy-s*.4,ox,oy+s*.35,'#6a5c52','#2a2420');poly(c,[ox-sd*s*.42,oy+s*.3,ox-sd*s*.5,oy-s*.22,ox-sd*s*.1,oy-s*.42,ox+sd*s*.48,oy-s*.3,ox+sd*s*.58,oy+s*.18,ox+sd*s*.3,oy+s*.38]);c.fill();c.strokeStyle=LN;c.lineWidth=Math.max(1,s*.025);c.stroke();
            c.fillStyle='#120e0c';for(var r=0;r<2;r++)for(var q=0;q<3;q++)c.fillRect(ox-s*.3+q*s*.2,oy-s*.25+r*s*.17,s*.13,s*.12);   //해치
            c.save();c.globalCompositeOperation='lighter';var on=(b.atk==='missile'&&b.at>10&&b.at<90)?1:.25+.2*Math.sin(b.t*.2+sd);c.fillStyle='rgba(255,60,30,'+on.toFixed(3)+')';c.fillRect(ox+sd*s*.38,oy-s*.02,s*.08*sd,s*.08);c.restore();
            c.fillStyle=AC;poly(c,[ox-sd*s*.45,oy+s*.2,ox+sd*s*.5,oy+s*.12,ox+sd*s*.52,oy+s*.18,ox-sd*s*.43,oy+s*.27]);c.fill();});
        //머리: 어깨 사이에 낮게 묻힌 투구 + 위로 솟은 볏 + 붉은 시야 슬릿
        var hx=X,hy=ty-s*1.5;
        c.fillStyle=mgrad(c,hx,hy-s*.45,hx,hy+s*.05,'#5e5249','#211c19');poly(c,[hx-s*.34,hy+s*.05,hx-s*.36,hy-s*.22,hx-s*.18,hy-s*.42,hx+s*.18,hy-s*.42,hx+s*.36,hy-s*.22,hx+s*.34,hy+s*.05]);c.fill();c.strokeStyle=LN;c.lineWidth=Math.max(1,s*.022);c.stroke();
        c.fillStyle='#3a322c';poly(c,[hx-s*.05,hy-s*.42,hx+s*.05,hy-s*.42,hx+s*.02,hy-s*.7,hx-s*.02,hy-s*.7]);c.fill();   //볏
        c.fillStyle='#0c0908';poly(c,[hx-s*.28,hy-s*.2,hx+s*.28,hy-s*.2,hx+s*.22,hy-s*.1,hx-s*.22,hy-s*.1]);c.fill();
        c.save();c.globalCompositeOperation='lighter';var ey=b.stun>0?.3:.7+.3*Math.sin(b.t*.4),sx=Math.sin(b.t*.05)*s*.12;c.fillStyle='rgba(255,40,20,'+ey.toFixed(3)+')';c.fillRect(hx-s*.24,hy-s*.17,s*.48,s*.04);c.fillStyle='rgba(255,220,190,'+ey.toFixed(3)+')';c.fillRect(hx+sx-s*.05,hy-s*.175,s*.1,s*.05);var eg=c.createRadialGradient(hx+sx,hy-s*.15,0,hx+sx,hy-s*.15,s*.45);eg.addColorStop(0,'rgba(255,60,30,'+(ey*.55).toFixed(3)+')');eg.addColorStop(1,'rgba(255,40,20,0)');c.fillStyle=eg;c.fillRect(hx-s*.5,hy-s*.6,s,s*.9);c.restore();
        //오른팔: 유압 망치 (내려치기 때 들어 올렸다 찍음)
        var ha=-b.hammer*1.9;c.save();c.translate(X+s*1.15,ty-s*1.25);c.rotate(ha);
        c.fillStyle=mgrad(c,-s*.16,0,s*.16,0,'#5a4e46','#2a2420');c.fillRect(-s*.16,0,s*.32,s*.95);c.fillStyle='#8a7a6a';c.fillRect(s*.1,s*.1,s*.05,s*.7);c.fillStyle='#15110f';c.beginPath();c.arc(0,s*.45,s*.13,0,6.2832);c.fill();
        c.fillStyle=mgrad(c,-s*.4,s*.9,s*.4,s*1.5,'#6a5c52','#221d1a');c.fillRect(-s*.4,s*.9,s*.8,s*.55);c.strokeStyle=LN;c.lineWidth=Math.max(1,s*.025);c.strokeRect(-s*.4,s*.9,s*.8,s*.55);
        c.fillStyle=AC;for(k=0;k<4;k++){c.beginPath();c.moveTo(-s*.4+k*s*.2,s*1.38);c.lineTo(-s*.3+k*s*.2,s*1.38);c.lineTo(-s*.36+k*s*.2,s*1.45);c.lineTo(-s*.46+k*s*.2,s*1.45);c.closePath();c.fill();}
        if(b.hammer>.5){c.globalCompositeOperation='lighter';c.fillStyle='rgba(255,140,60,'+((b.hammer-.5)*.7).toFixed(3)+')';c.fillRect(-s*.4,s*1.3,s*.8,s*.15);}c.restore();
        //왼팔: 접이식 칼날 (치켜들었다 내리그음)
        var bk=b.blade?b.blade.k:0;c.save();c.translate(X-s*1.15,ty-s*1.25);c.rotate(.2+bk*.9);
        c.fillStyle=mgrad(c,-s*.16,0,s*.16,0,'#2a2420','#5a4e46');c.fillRect(-s*.16,0,s*.32,s*.9);c.fillStyle='#8a7a6a';c.fillRect(-s*.15,s*.1,s*.05,s*.65);c.fillStyle='#15110f';c.beginPath();c.arc(0,s*.45,s*.13,0,6.2832);c.fill();
        var bl=.9+1.3*bk;c.fillStyle=mgrad(c,-s*.1,0,s*.14,0,'#e0e6ea','#6a747c');poly(c,[-s*.1,s*.82,s*.14,s*.82,s*.08,s*bl,-s*.02,s*(bl+.12)]);c.fill();c.strokeStyle='rgba(20,20,24,.6)';c.lineWidth=Math.max(1,s*.015);c.stroke();
        if(bk>.3){c.globalCompositeOperation='lighter';c.strokeStyle='rgba(255,110,70,'+(bk*.85).toFixed(3)+')';c.lineWidth=Math.max(1,s*.035);c.beginPath();c.moveTo(s*.13,s*.84);c.lineTo(s*.08,s*bl);c.lineTo(-s*.02,s*(bl+.12));c.stroke();}c.restore();
        if(b.hit>3){c.globalCompositeOperation='lighter';c.fillStyle='rgba(255,210,170,.1)';poly(c,T);c.fill();}
        if(b.stun>0&&b.t%6<3){c.globalCompositeOperation='lighter';c.strokeStyle='rgba(160,230,255,.8)';c.lineWidth=2;poly(c,T);c.stroke();}
        c.restore();
    }
    function bossDeath(b,e,c,w,h){
        var d=++b.dying,g=bossGeo(b);
        if(d===1||once(b,'start')){b.atk=null;b.cols=null;b.blade=null;eBullets=[];eLasers=[];popText.push({x:w/2,y:h*.26,text:'PROTOTYPE Ω DESTROYED!',t:0,col:'#ffd04a'});}
        if(d%5===0)K.pop(g.bx+rnd(-g.s,g.s),g.by-g.s*rnd(.5,2.6),g.s*rnd(.3,.7),PAL,d%15===0);
        if(d%9===0){shakeUntil=Math.max(shakeUntil||0,gameTime+6);clank(.15,true);}
        drawBoss(c,b,g);
        if(d===150){K.flash(g.bx,g.by-g.s*1.5,1,PAL.flash);K.plasma(g.bx,g.by-g.s*1.5,g.s*3.5,80,PAL);K.ring(g.bx,g.by-g.s*1.5,g.s*6,16,PAL.o,32);K.bits(g.bx,g.by-g.s*1.5,40,g.s*.07,PAL,16);K.sfx(true);camKick=Math.max(camKick||0,1.2);gameScore=parseInt(gameScore)+15000;}
        if(d>200){e.enemyy=null;e.gdRect=null;boss=null;s7Win={t:0};}
    }
    function s7WinTick(){var g=s7Win;if(!g)return;g.t++;gdFinalStage=true;
        if(g.t===1){K.clearMinions(null);eBullets=[];eLasers=[];gdCaption(FEM?'공장을 멈췄어! 이제 콜로니 바깥으로 나가자!':'생산 공장 제압. 외벽 구역으로 이동한다.');}
        if(g.t%12===1){eBullets=[];eLasers=[];}
        if(g.t>150){var a=Math.min(1,(g.t-150)/40),cx=Context;cx.save();cx.fillStyle='rgba(255,230,200,'+a+')';cx.fillRect(0,0,W(),H());cx.restore();}
        if(g.t===195){ambStop();K.clearMinions(null);eBullets=[];eLasers=[];gdVictoryStart();}
        if(g.t>195)s7Win=null;}
    //보스 체력 게이지
    function s7Gauge(b,label,col0,col1){if(!b||b.t<10)return;var c=Context,w=W(),bw=Math.min(w*.7,620),bx=(w-bw)/2,by=(window.GDNet&&GDNet.active)?236:176,bh=22,k=Math.max(0,Math.min(1,b.life/b.maxLife));
        if(b.gLag==null||b.gLag<k)b.gLag=k;b.gLag+=(k-b.gLag)*.04;
        c.save();c.globalAlpha=b.dying?Math.max(0,1-b.dying/50):Math.min(1,(b.t-10)/25);
        c.fillStyle='rgba(14,8,4,.82)';c.fillRect(bx-10,by-34,bw+20,bh+44);
        c.fillStyle='#ffe0c0';c.font='bold 17px Arial';c.textAlign='left';c.fillText(label,bx,by-10);c.textAlign='right';c.fillText(Math.ceil(k*100)+'%',bx+bw,by-10);
        c.fillStyle='rgba(40,12,6,.95)';c.fillRect(bx,by,bw,bh);c.fillStyle='rgba(255,245,235,.75)';c.fillRect(bx,by,bw*b.gLag,bh);
        var g=c.createLinearGradient(bx,0,bx+bw,0);g.addColorStop(0,col0);g.addColorStop(1,col1);c.fillStyle=g;c.fillRect(bx,by,bw*k,bh);
        c.fillStyle='rgba(0,0,0,.45)';for(var i=1;i<10;i++)c.fillRect(bx+bw*i/10-1,by,2,bh);
        var pulse=b.hit>0?1:.55+.25*Math.sin(gameTime*.12);c.shadowColor=col1;c.shadowBlur=12*pulse;c.strokeStyle='rgba(255,190,140,'+(.7+.3*pulse)+')';c.lineWidth=2.5;c.strokeRect(bx-3,by-3,bw+6,bh+6);c.restore();}
    function prodHud(){if(PROD>=1||mid||boss)return;var c=Context;c.save();c.font='bold 14px Arial';c.textAlign='center';c.fillStyle='rgba(120,255,160,.85)';c.fillText('적 생산량 '+Math.round(PROD*100)+'%',W()/2,(window.GDNet&&GDNet.active)?232:172);c.restore();}

    // ================= 흐름 연결 =================
    var baseFoeShipStart=foeShipStart;foeShipStart=function(){if(gdStage===ST)return;return baseFoeShipStart.apply(this,arguments);};
    var baseFusionStart=gdFactoryFusionStart;gdFactoryFusionStart=function(){if(gdStage===ST)return;return baseFusionStart.apply(this,arguments);};
    var baseNextStage=gdNextStage;
    gdNextStage=function(){var r=baseNextStage.apply(this,arguments);if(gdStage===ST){s7Reset();gdCaption(FEM?'M.A.I의 생산 공장이야… 벨트 위 기체들이 깨어나기 전에 부숴! 벽의 생산 라인을 부수면 적이 줄어!':'M.A.I 의 기체 생산 공장이다. 벨트의 기체가 깨어나기 전에 처리하고, 생산 라인을 우선 파괴해라.');}return r;};
    var baseBlast=gdFinalBlastUpdate;gdFinalBlastUpdate=function(){var r=baseBlast.apply(this,arguments);if(status==2&&gdStage===ST){if(gameTime<s7LastTime-5&&!mid&&!boss)s7Reset();s7LastTime=gameTime;if(!AMB&&!gdVictory)ambStart();s7WinTick();}else if(AMB&&gdStage!==ST)ambStop();return r;};
    var baseFront=eBulletsDrawFront;eBulletsDrawFront=function(){var r=baseFront.apply(this,arguments);if(gdStage===ST&&status==2){prodHud();if(GQ){var gq=GQ;GQ=null;s7Gauge(gq[0],gq[1],gq[2],gq[3]);}}return r;};
    //집게·칼날이 다가오면 검(근접 모드)이 켜지고 막을 곳에 파란 고리
    var baseMelee=meleeUpdate;meleeUpdate=function(){baseMelee.apply(this,arguments);if(gdStage!==ST||status!=2)return;
        var pc=playerCenter(),best=null;
        if(mid&&!mid.dying&&mid.claw&&mid.atk==='claw'&&mid.at>=30&&mid.at<=60&&mid.sp){var m=midArm(mid,3,mid.sp,mid.ss);if(Math.hypot(m.x-pc.x,m.y-pc.y)<mid.ss*2+MELEE_ALERT)best=m;}
        if(boss&&!boss.dying&&boss.blade&&boss.blade.wave&&!boss.blade.wave.done&&boss.blade.wave.t>=14){best={x:boss.blade.wave.x,y:boss.blade.wave.y};}
        if(!best)return;meleeActive=true;if(gameTime-lastSlash>30)lastSwipeDir=best.x<pc.x?-1:1;
        var c=Context,pr=26+6*Math.sin(gameTime*.5);c.save();c.globalCompositeOperation='lighter';c.strokeStyle='rgba(120,230,255,.85)';c.lineWidth=3;c.beginPath();c.arc(best.x,best.y,pr,0,6.2832);c.stroke();c.restore();};
    var baseMinor=gdMinorSpawner;gdMinorSpawner=function(){
        if(gdStage===ST&&status==2){
            nextTank=gameTime+1500;nextSentry=gameTime+1500;nextJetWave=gameTime+1500;nextMinor=gameTime+1500;   //(땅 위 탱크·비행기 편대·작은 드론 대신 공장 적)
            if(enemy_boss_01_status==0)enemy_boss_01_status=2;if(enemy_boss_02_status==0)enemy_boss_02_status=2;
            var two=window.gdMpTwoP&&gdMpTwoP(),calm=!guest()&&player_size<=140&&!gdFinalStage&&!mid&&!boss&&!s7Win&&!gdVictory;
            if(!nextUnit){nextUnit=gameTime+150;nextDrone=gameTime+500;nextPress=gameTime+900;nextFab=gameTime+420;}
            if(calm&&gameTime>=nextUnit){nextUnit=gameTime+Math.round(((two?130:160)+Math.random()*90)/PROD);if(count(40)<(two?9:7))unitStart();}
            if(calm&&gameTime>=nextDrone){nextDrone=gameTime+(two?420:520)+Math.floor(Math.random()*200);if(count(41)<6)droneWave();}
            if(calm&&gameTime>=nextPress){nextPress=gameTime+520+Math.floor(Math.random()*260);if(count(42)<2)pressStart();}
            if(calm&&gameTime>=nextFab){nextFab=gameTime+1100+Math.floor(Math.random()*300);if(count(43)<2){fabStart(fabSide);fabSide=-fabSide;}}
            if(!guest()&&!s7MidDone&&!mid&&!boss&&gameTime>=MID_AT&&player_size<=140){s7MidDone=true;midStart();}
            if(!guest()&&s7After&&gameTime>=s7After&&!mid&&!boss){s7After=0;bossStart();}
        }
        return baseMinor.apply(this,arguments);
    };
    var basePos=gdEnemyPosition;
    function s7Endgame(){return gdStage===ST&&((boss&&boss.dying)||s7Win||gdVictory);}
    gdEnemyPosition=function(e){
        if(e&&gdStage===ST&&e.enemy_type!=46&&e.enemy_type!=45&&s7Endgame()){kill(e);return 'handled';}
        if(e&&gdStage===ST&&(e.enemy_type==4)&&e.enemyy!=null){e.enemyy=null;e.gdRect=null;return 'handled';}   //비행기 편대는 공장 안에 없음
        if(e&&e.enemy_type>=40&&e.enemy_type<=46){
            if(e.enemy_type==45){s7Assist();midUpdate(e);return 'handled';}
            if(e.enemy_type==46){s7Assist();bossUpdate(e);return 'handled';}
            if(!e.gdNat||e.enemyy==null){e.gdRect=null;return 'handled';}
            var t=e.enemy_type;if(t==40)unitUpdate(e);else if(t==41)droneUpdate(e);else if(t==42)pressUpdate(e);else if(t==43)fabUpdate(e);else kill(e);
            return 'handled';}
        return basePos.apply(this,arguments);
    };
    var baseDamage=damageEnemy;
    damageEnemy=function(e,dmg){
        if(e&&e.enemy_type>=40&&e.enemy_type<=43){minorDamage7(e,dmg);return;}
        if((e&&e.enemy_type==45&&mid&&mid.e===e)||(e&&e.enemy_type==46&&boss&&boss.e===e)){if(dmg<1)dmg*=5;}
        if(e&&e.enemy_type==45&&mid&&mid.e===e){if(mid.dying||(mid.ph==='enter'&&mid.t<120))return;mid.life-=Math.max(.15,dmg*(mid.stun>0?1.6:1));mid.hit=4;if(mid.life<=0){mid.life=0;mid.dying=1;}return;}
        if(e&&e.enemy_type==46&&boss&&boss.e===e){if(boss.dying||(boss.ph==='emerge'&&boss.rise<.7))return;var mul=(boss.armor?.7:1.2)*(boss.stun>0?1.5:1);boss.life-=Math.max(.3,dmg*mul);boss.hit=4;if(boss.armor&&boss.t%6===0)clank(.05,false);if(boss.life<=0){boss.life=0;boss.dying=1;}return;}
        return baseDamage.apply(this,arguments);
    };
    function s7BossE(){return mid&&!mid.dying&&!(mid.ph==='enter'&&mid.t<120)?mid.e:(boss&&!boss.dying&&boss.ph!=='emerge'?boss.e:null);}
    var baseGunRange=gunRange;gunRange=function(){var r=baseGunRange();try{var t=gdStage===ST&&s7BossE();if(t){var ec=enemyCenter(t),mx=playerX+playerWidth*.5,my=playerY+playerHeight*.55;if(ec){var d=Math.sqrt((ec.x-mx)*(ec.x-mx)+(ec.y-my)*(ec.y-my))+60;if(d>r)r=d;}}}catch(err){}return r;};
    var baseHitMis=hitEnemyMissiles;hitEnemyMissiles=function(){var r=baseHitMis.apply(this,arguments);return r&&!(gdStage===ST&&s7BossE());};
    function s7Assist(){var t=s7BossE();if(!t)return;var ec=enemyCenter(t);if(!ec)return;
        if(typeof gunShots!=='undefined')for(var i=0;i<gunShots.length;i++){var s=gunShots[i],sp=Math.sqrt(s.vx*s.vx+s.vy*s.vy),dx=ec.x-s.x,dy=ec.y-s.y,d=Math.sqrt(dx*dx+dy*dy)||1;s.vx+=(dx/d*sp-s.vx)*.35;s.vy+=(dy/d*sp-s.vy)*.35;s.life=Math.max(s.life,Math.ceil(d/sp)+1);}
        if(typeof railShots!=="undefined"&&aimTgt===t)for(var j=0;j<railShots.length;j++){railShots[j].tx=ec.x;railShots[j].ty=ec.y;}}
    //개발/테스트: ?boss=s7mid 는 중간 보스, ?boss=s7final 은 최종 보스부터
    try{var qp=new URLSearchParams(location.search),bp=qp.get('boss');if(bp==='s7mid'||bp==='s7final'){var wait=setInterval(function(){if(typeof status!=='undefined'&&status==2&&gameTime>60&&player_size<=140&&gdStage===ST){clearInterval(wait);if(guest())return;s7MidDone=true;if(bp==='s7mid')midStart();else bossStart();}},300);}}catch(err){}
    window.__gdS7={set:function(m,b){mid=m;boss=b;},clearWin:function(){s7Win=null;},state:function(){return{mid:mid,boss:boss,win:s7Win};},
        mid:function(){midStart();},boss:function(){bossStart();},unit:unitStart,drone:droneWave,press:pressStart,fab:fabStart,prod:function(){return PROD;}};
})();
