/* Stage 09: M.A.I 코어 접근로 (R-21) - 마지막 스테이지. stage08.js 다음에 불러옴.
   - 배경: js/datacore.js 의 GDCity.drawData (서버 기둥이 늘어선 데이터 통로, 바닥 회로를 타고 흐르는 빛, 끝의 붉은 M.A.I 눈)
   - M.A.I 가 통신에 끼어듦: 화면 위 붉은 글리치 상자에 M.A.I 의 말 + 화면 전체가 잠깐 깨짐(글리치)
   - 홀로그램 복제체 (enemy_type 60): 지금까지 싸운 적(미완성 기체·요격기·드론)의 청록 홀로그램 / 데이터 노드 (61): 천장에 매달린 회전 정육면체, 연사
   - 데이터 패킷 (62): 줄지어 휘어 날아오는 빛 조각 / 방화벽 (63): 통로를 막는 붉은 격자 벽. 한 칸만 열려 있음(초록 테두리) - 그 칸으로 지나가거나 위쪽 핵을 부숨
   - 중간 보스 SENTINEL (65): 레이저 그물 수호기. 내려오는 레이저 그물(틈으로 피함) / 회전 십자 레이저 / 조준 레이저 / 고리 탄
   - 최종 보스 OVERLORD (66): 반중력 터널의 그 기체를 M.A.I 가 직접 조종 (같은 그림 + 붉은·청록 글리치). 대포 난사 / 칼 돌진(받아치기) /
     홀로그램 분신 돌진(받아치기) / 50% 아래 M.A.I OVERRIDE: 데이터 폭풍 나선 탄 + 더 빨라짐
   - 쓰러뜨리면 M.A.I 정지 -> 콜로니 궤도 수정 (마지막 스테이지라 승리 뒤 메인 화면으로)
   - (멀티) 보스 상태는 호스트 -> 게스트, 받아치기는 각자 화면 */
(function(){
    if(window.__gdStage09Loaded)return;window.__gdStage09Loaded=true;
    var K=window.GDS3Kit;if(!K||!window.GDCity||!GDCity.drawData)return;
    var ST=9;
    function W(){return theCanvas.clientWidth;}function H(){return theCanvas.clientHeight;}
    function snd(s){try{s.currentTime=0;s.play();}catch(e){}}
    function fx(){return window.GDFx||null;}
    var rnd=K.rnd;
    function V(){return window.__gdDataView||null;}
    function TR(){var v=V();return v?v.travel:0;}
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
    function fA(z){return Math.max(0,Math.min(1,(34-z)/12));}
    function ease(k){k=Math.max(0,Math.min(1,k));return k*k*(3-2*k);}
    function lerp(a,b,k){return a+(b-a)*k;}
    var PAL={o:'90,230,255',m:'60,170,255',c:'230,250,255',acc:'255,70,60',bits:['#0e1a24','#1e3a4a','#3a7a8a','#0a0e14','#ff4a3a'],glow:'90,230,255',flash:'220,245,255'};
    var RPAL={o:'255,90,70',m:'255,50,40',c:'255,235,230',acc:'90,230,255',bits:['#2a0e0e','#5a1a1a','#8a3a3a','#140a0a','#5ae6ff'],glow:'255,80,60',flash:'255,230,220'};
    var LOC={};

    // ---------- 곡 / 소리 ----------
    window.gdStageScenes=window.gdStageScenes||{};window.gdStageScenes[ST]=GDCity.drawData;
    window.gdStageTracks=window.gdStageTracks||{};window.gdStageTracks[ST]=function(){if(!window.__maiTrack)window.__maiTrack=GDMusic.track('mai',{volume:.6});return window.__maiTrack;};
    setTimeout(function(){try{if(gdStage>=8&&!window.__maiTrack)window.__maiTrack=GDMusic.track('mai',{volume:.6});}catch(e){}},6000);
    var AC=null,AOUT=null,TOUCH=('ontouchstart' in window)||(navigator.maxTouchPoints>0);
    function actx(){if(AC)return AC;var E=window.GDAudio&&GDAudio._sfx&&GDAudio._sfx();if(E){AC=E.ctx;AOUT=E.out;}else{AC=new (window.AudioContext||window.webkitAudioContext)();AOUT=AC.destination;}return AC;}
    function nBuf(ac,dur){var b=ac.createBuffer(1,Math.ceil(ac.sampleRate*dur),ac.sampleRate),d=b.getChannelData(0);for(var i=0;i<d.length;i++)d[i]=Math.random()*2-1;return b;}
    var AMB=null;
    function ambStart(){   //서버실 냉각 팬 + 낮은 전자 웅웅거림
        if(AMB)return;
        try{var ac=actx();if(ac.state==='suspended')ac.resume();var t0=ac.currentTime,g=ac.createGain();g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(TOUCH?.05:.07,t0+3);g.connect(AOUT);
            var ns=ac.createBufferSource();ns.buffer=nBuf(ac,2);ns.loop=true;var bp=ac.createBiquadFilter();bp.type='bandpass';bp.frequency.value=TOUCH?1400:900;bp.Q.value=.6;var ng=ac.createGain();ng.gain.value=.3;ns.connect(bp);bp.connect(ng);ng.connect(g);ns.start(t0);
            var o=ac.createOscillator(),og=ac.createGain();o.type='square';o.frequency.value=TOUCH?120:60;var lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=TOUCH?300:180;og.gain.value=.25;o.connect(lp);lp.connect(og);og.connect(g);o.start(t0);
            AMB={g:g,ns:ns,o:o};}catch(err){AMB=null;}
    }
    function ambStop(){if(!AMB)return;var s=AMB;AMB=null;try{var t=AC.currentTime;s.g.gain.cancelScheduledValues(t);s.g.gain.setTargetAtTime(0,t,.3);setTimeout(function(){try{s.ns.stop();s.o.stop();}catch(e){}},1500);}catch(err){}}
    function glitchSnd(v){try{var ac=actx(),t0=ac.currentTime;for(var i=0;i<5;i++){var o=ac.createOscillator(),g=ac.createGain(),tt=t0+i*.045;o.type='square';o.frequency.setValueAtTime(200+Math.random()*1800,tt);g.gain.setValueAtTime(v,tt);g.gain.exponentialRampToValueAtTime(.001,tt+.04);o.connect(g);g.connect(AOUT);o.start(tt);o.stop(tt+.05);}}catch(err){}}
    function zap(v){try{var ac=actx(),t0=ac.currentTime,o=ac.createOscillator(),g=ac.createGain();o.type='sawtooth';o.frequency.setValueAtTime(1400,t0);o.frequency.exponentialRampToValueAtTime(120,t0+.3);g.gain.setValueAtTime(v,t0);g.gain.exponentialRampToValueAtTime(.001,t0+.32);o.connect(g);g.connect(AOUT);o.start(t0);o.stop(t0+.35);}catch(err){}}
    function boom(v){try{var ac=actx(),t0=ac.currentTime,o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.setValueAtTime(90,t0);o.frequency.exponentialRampToValueAtTime(30,t0+.6);g.gain.setValueAtTime(v,t0);g.gain.exponentialRampToValueAtTime(.001,t0+.8);o.connect(g);g.connect(AOUT);o.start(t0);o.stop(t0+.85);}catch(err){}}

    // ---------- M.A.I 끼어들기 + 화면 글리치 ----------
    var MAI=null,GL=0;
    //M.A.I 의 말: 영어 음성(js/storydemo.js 의 GDMai, 낮고 느린 거대한 여성 기계음) + 한글 자막
    var MAI_KO={intruder:'침입자 확인. 너의 저항은 이미 계산된 변수다.',orbit:'이 콜로니는 정해진 궤도를 따른다. 수정은 허용되지 않는다.',cutoff:'오퍼레이터 통신을 차단한다.',impact:'지구 충돌까지 남은 시간… 너보다 내가 더 정확히 안다.',remember:'기억하는가? 네가 부순 것들은 전부 여기 기록되어 있다.',turnback:'돌아가라. 아직 늦지 않았다… 라고 말해 주는 것도 계산의 일부다.',
        sentinel:'수호기 SENTINEL 가동. 너는 이 그물을 빠져나가지 못한다.',alert:'경계 수준 최대. 제거를 서두른다.',lost:'…수호기 소실. 좋다. 그렇다면 직접 상대해 주지.',overlord:'이 기체를 기억하는가? 이번엔 내가 안에 있다.',override:'제한 해제. 모든 연산을 이 기체에.',dying:'연산… 불가… 궤도… 유지… 할 수…'};
    var MAI_LINES=['intruder','orbit','cutoff','impact','remember','turnback'];
    var maiIdx=0;
    function maiSay(key,dur){var en=(window.GDMai&&GDMai.en[key])||'',sec=0;try{if(window.GDMai)sec=GDMai.say(key);}catch(err){}MAI={txt:MAI_KO[key]||key,en:en,t:0,dur:Math.max(dur||200,Math.round(sec*60)+60)};GL=Math.max(GL,22);glitchSnd(.06);}
    function maiDraw(){
        if(!MAI)return;var m=MAI;m.t++;if(m.t>m.dur){MAI=null;return;}
        var c=Context,w=W(),bw=Math.min(w*.86,620),bx=(w-bw)/2,by=(window.GDNet&&GDNet.active)?300:240,a=Math.min(1,m.t/10,(m.dur-m.t)/15);
        var n=Math.min(m.txt.length,Math.floor(m.t*.9)),s=m.txt.slice(0,n);
        c.save();c.globalAlpha=a;var jx=(m.t<14||Math.random()<.04)?rnd(-6,6):0;
        c.fillStyle='rgba(30,4,8,.85)';c.fillRect(bx+jx,by,bw,58);c.strokeStyle='rgba(255,70,60,.85)';c.lineWidth=2;c.strokeRect(bx+jx,by,bw,58);
        c.fillStyle='rgba(255,70,60,.12)';for(var y=by;y<by+58;y+=4)c.fillRect(bx+jx,y,bw,1);
        c.font='bold 13px Arial';c.textAlign='left';c.fillStyle='#ff5a4a';c.fillText('M.A.I ▶',bx+jx+12,by+20);
        if(m.en){c.font='bold 12px Arial';var ew=bw-90,es=Math.min(1,ew/Math.max(1,c.measureText(m.en).width));c.save();c.translate(bx+jx+78,by+20);c.scale(es,1);c.fillStyle='rgba(255,120,100,.9)';c.fillText(m.en,0,0);c.restore();}
        c.font='bold 16px Arial';c.fillStyle='#ffd8d0';c.fillText(s+(m.t%20<10?'_':''),bx+jx+12,by+44);
        c.restore();
    }
    function glitchDraw(){   //화면 전체: 가로 띠를 옆으로 어긋나게 + 붉은/청록 줄
        if(GL<=0)return;GL--;var c=Context,cv=c.canvas,n=2+Math.floor(Math.random()*4);
        c.save();c.setTransform(1,0,0,1,0,0);
        for(var i=0;i<n;i++){var hh=Math.max(4,Math.floor(cv.height*rnd(.01,.05))),y=Math.floor(Math.random()*(cv.height-hh)),dx=Math.floor(rnd(-.06,.06)*cv.width);try{c.drawImage(cv,0,y,cv.width,hh,dx,y,cv.width,hh);}catch(err){}}
        c.globalCompositeOperation='lighter';c.fillStyle=Math.random()<.5?'rgba(255,40,40,.12)':'rgba(40,230,255,.12)';c.fillRect(0,Math.floor(Math.random()*cv.height),cv.width,Math.floor(cv.height*rnd(.005,.03)));
        c.restore();
    }

    // ---------- 상태 ----------
    var mid=null,boss=null,s9Win=null,s9After=0,s9MidDone=false,s9LastTime=-1,GQ=null;
    var nextHolo=0,nextNode=0,nextPack=0,nextWall=0,nextMai=0,MID_AT=3700;
    function s9Reset(){mid=null;boss=null;s9Win=null;s9After=0;s9MidDone=false;GQ=null;nextHolo=0;nextNode=0;nextPack=0;nextWall=0;nextMai=0;LOC={};MAI=null;GL=0;try{if(window.GDMai)GDMai.load(Object.keys(MAI_KO));}catch(err){}}
    function mk(type,d){var e=foeMakeEnemy(type);if(!e)return null;e.gdSquad6=false;e.gdNat=d;e.gdSentry=d;e.enemyx=0;e.enemyy=0;e.enemyw=10;e.enemyh=10;e.enemy_life=d.life;return e;}
    function count(t){return enemy_array.filter(function(q){return q&&q.enemy_type==t&&q.enemyy!=null;}).length;}
    function dieMinor(e,d,score){if(d.boom)return;d.boom=1;hideR(e);gameScore=parseInt(gameScore)+score;if(!guest()&&Math.random()<.16&&fx()){var r=e.__lastP;if(r)fx().dropCapsule(r.x,r.y);}}
    function dissolve(e,d,p,s){   //홀로그램처럼 가로 줄로 흩어지며 사라짐
        if(lhit(d,'boom')){K.bits(p.x,p.y,8,s*.04,PAL,9);try{explosion_sound.currentTime=0;explosion_sound.play();}catch(err){}}
        d.boom++;var c=Context,k=d.boom/20;c.save();c.globalCompositeOperation='lighter';for(var i=0;i<6;i++){c.fillStyle='rgba(90,230,255,'+((1-k)*.6).toFixed(3)+')';c.fillRect(p.x-s*(1+k*2)+rnd(-s,s)*k,p.y-s+i*s*.35,s*2*(1-k*.5),Math.max(1,s*.06));}c.restore();
        if(d.boom>20)kill(e);
    }

    // ---------- 홀로그램 복제체 ----------
    function holoStart(){var kinds=['mech','raider','drone','mech'];mk(60,{kind:'holo',form:kinds[Math.floor(Math.random()*kinds.length)],wz:TR()+26,x:rnd(-.8,.8),y:rnd(.15,.7),t:0,life:4,ph:Math.random()*6,dir:Math.random()<.5?1:-1,hold:rnd(4,7),ht:0});}
    function holoUpdate(e){
        var d=e.gdNat,c=Context;d.t++;var z=d.wz-TR();
        if(!d.boom){if(z<=d.hold&&d.ht<260){d.ht++;d.wz=TR()+d.hold;z=d.hold;d.x+=d.dir*.005;if(Math.abs(d.x)>.9)d.dir*=-1;}else if(d.ht>=260)d.wz-=.08;}
        if(z<.8){kill(e);return;}
        var y=d.form==='mech'?0:d.y,p=at(z,d.x,y+(d.form==='mech'?0:Math.sin(d.t*.06+d.ph)*.03)),s=p.s*(d.form==='mech'?.3:.2);e.__lastP=p;
        if(d.boom){dissolve(e,d,{x:p.x,y:p.y-(d.form==='mech'?s:0)},s);return;}
        c.save();c.globalAlpha=fA(z)*(.75+.25*Math.sin(d.t*.5));drawHolo(c,p.x,p.y,s,d);c.restore();
        if(d.ht>20&&d.ht<250&&(d.t+Math.floor(d.ph*20))%70===0){var sy=d.form==='mech'?p.y-s*1.6:p.y,pc=playerCenter(),a=Math.atan2(pc.y-sy,pc.x-p.x);eShoot(e,p.x,sy,a,4.2,'aim');if(d.form!=='drone')eShoot(e,p.x,sy,a+.15,4,'aim');burst(p.x,sy,'90,230,255',3);}
        if(d.form==='mech')setR(e,p.x-s*.7,p.y-s*2,s*1.4,s*2,d.life);else setR(e,p.x-s,p.y-s*.6,s*2,s*1.2,d.life);
    }
    function drawHolo(c,x,y,s,d){   //청록 홀로그램: 윤곽선 + 옅은 채움 + 가로 주사선, 가끔 옆으로 어긋남
        c.save();c.translate(x+(Math.random()<.05?rnd(-s*.3,s*.3):0),y);c.globalCompositeOperation='lighter';
        c.strokeStyle='rgba(120,240,255,.9)';c.fillStyle='rgba(60,200,255,.18)';c.lineWidth=Math.max(1,s*.05);c.lineJoin='round';c.beginPath();
        if(d.form==='mech'){c.moveTo(-s*.3,0);c.lineTo(-s*.35,-s*.8);c.lineTo(-s*.5,-s*.85);c.lineTo(-s*.6,-s*1.6);c.lineTo(-s*.2,-s*1.75);c.lineTo(-s*.15,-s*2);c.lineTo(s*.15,-s*2);c.lineTo(s*.2,-s*1.75);c.lineTo(s*.6,-s*1.6);c.lineTo(s*.5,-s*.85);c.lineTo(s*.35,-s*.8);c.lineTo(s*.3,0);c.closePath();}
        else if(d.form==='raider'){c.moveTo(0,s*.6);c.lineTo(s*.25,-s*.1);c.lineTo(s,-s*.3);c.lineTo(s*.9,-s*.45);c.lineTo(0,-s*.55);c.lineTo(-s*.9,-s*.45);c.lineTo(-s,-s*.3);c.lineTo(-s*.25,-s*.1);c.closePath();}
        else{c.rect(-s*.55,-s*.3,s*1.1,s*.6);c.moveTo(-s*1.1,-s*.4);c.lineTo(s*1.1,s*.4);c.moveTo(s*1.1,-s*.4);c.lineTo(-s*1.1,s*.4);}
        c.fill();c.stroke();
        c.fillStyle='rgba(150,250,255,.18)';var top=d.form==='mech'?-s*2:-s*.6,bot=d.form==='mech'?0:s*.6;for(var yy=top+((d.t*2)%6);yy<bot;yy+=6)c.fillRect(-s,yy,s*2,1);
        c.fillStyle='rgba(255,80,60,.9)';if(d.form==='mech')c.fillRect(-s*.1,-s*1.9,s*.2,s*.05);else c.fillRect(-s*.08,-s*.1,s*.16,s*.08);
        c.restore();
    }
    // ---------- 데이터 노드 ----------
    function nodeStart(){mk(61,{kind:'node',wz:TR()+28,x:rnd(-.7,.7),t:0,life:9,r:0});}
    function nodeUpdate(e){
        var d=e.gdNat,c=Context;d.t++;d.r+=.04;var z=d.wz-TR();if(z<1){kill(e);return;}
        var p=at(z,d.x,.95),s=p.s*.2,top=at(z,d.x,1.13);e.__lastP=p;
        if(d.boom){dissolve(e,d,p,s);return;}
        c.save();c.globalAlpha=fA(z);c.strokeStyle='#0c1218';c.lineWidth=Math.max(1,s*.08);c.beginPath();c.moveTo(p.x,top.y);c.lineTo(p.x,p.y-s*.6);c.stroke();
        c.translate(p.x,p.y);c.rotate(d.r);c.fillStyle='#1a2a36';c.fillRect(-s*.5,-s*.5,s,s);c.strokeStyle='rgba(90,230,255,.8)';c.lineWidth=Math.max(1,s*.06);c.strokeRect(-s*.5,-s*.5,s,s);c.rotate(-d.r*2);c.strokeStyle='rgba(90,230,255,.4)';c.strokeRect(-s*.35,-s*.35,s*.7,s*.7);
        var ch=d.t%110>80;c.globalCompositeOperation='lighter';c.fillStyle=ch?'rgba(255,80,60,'+(.5+.5*Math.sin(d.t*.8)).toFixed(3)+')':'rgba(120,240,255,.7)';c.beginPath();c.arc(0,0,s*.16,0,6.2832);c.fill();
        c.restore();
        if(z>2.5&&z<18&&d.t%110>=95&&d.t%4===0){var pc=playerCenter(),a=Math.atan2(pc.y-p.y,pc.x-p.x);eShoot(e,p.x,p.y,a,5,'aim');if(d.t%110===96)zap(.04);}
        setR(e,p.x-s*.55,p.y-s*.55,s*1.1,s*1.1,d.life);
    }
    // ---------- 데이터 패킷 (줄지어 휘어 옴) ----------
    function packStart(){var n=6,x0=rnd(-.6,.6),ph=Math.random()*6;for(var i=0;i<n;i++)mk(62,{kind:'pack',wz:TR()+24+i*.9,x0:x0,ph:ph,t:0,life:1,i:i});}
    function packUpdate(e){
        var d=e.gdNat,c=Context;d.t++;if(!d.boom)d.wz-=.12;var z=d.wz-TR();if(z<.6){kill(e);return;}
        var x=d.x0+Math.sin(d.wz*.5+d.ph)*.5,p=at(z,x,.45+Math.cos(d.wz*.4+d.ph)*.15),s=p.s*.1;e.__lastP=p;
        if(d.boom){dissolve(e,d,p,s);return;}
        c.save();c.globalAlpha=fA(z);c.globalCompositeOperation='lighter';c.translate(p.x,p.y);c.rotate(d.t*.1);
        var g=c.createRadialGradient(0,0,0,0,0,s*1.6);g.addColorStop(0,'rgba(220,255,255,.9)');g.addColorStop(.4,'rgba(90,230,255,.5)');g.addColorStop(1,'rgba(60,160,255,0)');c.fillStyle=g;c.fillRect(-s*1.6,-s*1.6,s*3.2,s*3.2);
        c.strokeStyle='rgba(200,250,255,.9)';c.lineWidth=Math.max(1,s*.12);c.beginPath();c.moveTo(0,-s*.8);c.lineTo(s*.7,s*.5);c.lineTo(-s*.7,s*.5);c.closePath();c.stroke();
        c.restore();
        if(z<1.4&&touching(p.x,p.y,s)&&lhit(d,'hit')){hurt(e,0);burst(p.x,p.y,'90,230,255',8);}
        setR(e,p.x-s*.9,p.y-s*.9,s*1.8,s*1.8,d.life);
    }
    // ---------- 방화벽 ----------
    var WCOLS=3,WX9=1.25;
    function wallStart(){var gap=Math.floor(Math.random()*WCOLS);mk(63,{kind:'wall',wz:TR()+30,t:0,life:20,gap:gap,crossed:0});popText.push({x:W()/2,y:H()*.24,text:'FIREWALL! 초록 칸으로 지나가거나 위 핵을 부숴!',t:0,col:'#ff6a5a'});}
    function wallUpdate(e){
        var d=e.gdNat,c=Context;d.t++;if(!d.boom)d.wz-=.02;var z=d.wz-TR();if(z<.5){kill(e);return;}
        var al=fA(z),coreP=at(z,0,.95),cs=coreP.s*.16;e.__lastP=coreP;
        if(d.boom){var k=d.boom/24;d.boom++;c.save();c.globalAlpha=Math.max(0,1-k);c.globalCompositeOperation='lighter';for(var q=0;q<WCOLS;q++){var a0=at(z,-WX9+q*2*WX9/WCOLS,0),a1=at(z,-WX9+(q+1)*2*WX9/WCOLS,1.1);c.fillStyle='rgba(255,90,70,.25)';c.fillRect(a0.x,a1.y+(a0.y-a1.y)*k,a1.x-a0.x,(a0.y-a1.y)*(1-k));}c.restore();if(lhit(d,'boom')){K.pop(coreP.x,coreP.y,cs*3,RPAL,true);boom(.2);}if(d.boom>24)kill(e);return;}
        c.save();c.globalAlpha=al;
        for(var i=0;i<WCOLS;i++){var b0=at(z,-WX9+i*2*WX9/WCOLS,0),b1=at(z,-WX9+(i+1)*2*WX9/WCOLS,1.1),x0=b0.x,x1=b1.x,y0=b1.y,y1=b0.y;
            if(i===d.gap){c.strokeStyle='rgba(100,255,150,'+(.5+.3*Math.sin(d.t*.2)).toFixed(3)+')';c.lineWidth=3;c.strokeRect(x0+3,y0,x1-x0-6,y1-y0);continue;}
            c.fillStyle='rgba(255,40,40,.14)';c.fillRect(x0,y0,x1-x0,y1-y0);
            c.strokeStyle='rgba(255,80,60,.7)';c.lineWidth=Math.max(1,b0.s*.015);c.beginPath();var cw=(x1-x0)/4,chh=(y1-y0)/6;
            for(var gx=0;gx<=4;gx++){c.moveTo(x0+gx*cw,y0);c.lineTo(x0+gx*cw,y1);}for(var gy=0;gy<=6;gy++){c.moveTo(x0,y0+gy*chh);c.lineTo(x1,y0+gy*chh);}c.stroke();}
        c.globalCompositeOperation='lighter';var pl=.6+.4*Math.sin(d.t*.25),g=c.createRadialGradient(coreP.x,coreP.y,0,coreP.x,coreP.y,cs*2.5);g.addColorStop(0,'rgba(255,220,200,'+pl.toFixed(3)+')');g.addColorStop(.4,'rgba(255,60,40,'+(pl*.7).toFixed(3)+')');g.addColorStop(1,'rgba(255,40,20,0)');c.fillStyle=g;c.fillRect(coreP.x-cs*2.5,coreP.y-cs*2.5,cs*5,cs*5);
        c.restore();
        if(z<1.3&&!d.crossed){d.crossed=1;var pc=playerCenter(),g0=at(1.3,-WX9+d.gap*2*WX9/WCOLS,0),g1=at(1.3,-WX9+(d.gap+1)*2*WX9/WCOLS,0);
            if(!(pc.x>g0.x-playerWidth*.15&&pc.x<g1.x+playerWidth*.15)&&K.canHitPlayer()){hurt(e,0);popText.push({x:pc.x,y:pc.y-70,text:'FIREWALL!',t:0,col:'#ff5a4a'});zap(.1);GL=Math.max(GL,10);}}
        setR(e,coreP.x-cs*1.2,coreP.y-cs*1.2,cs*2.4,cs*2.4,d.life);
    }
    function minorDamage9(e,dmg){
        var d=e.gdNat;if(!d||d.boom)return;d.life-=dmg;e.enemy_life=d.life;
        var r=e.gdRect;if(r)burst(r.x+r.w/2,r.y+r.h/2,d.kind==='wall'?'255,120,100':'120,240,255',3);
        if(d.life<=0){if(d.kind==='wall'){dieMinor(e,d,800);popText.push({x:W()/2,y:H()*.3,text:'FIREWALL BREACHED!',t:0,col:'#7aff9a'});}else dieMinor(e,d,d.kind==='node'?300:(d.kind==='pack'?60:150));}
    }

    // =================== 중간 보스 SENTINEL ===================
    function midStart(){
        s9MidDone=true;var e=foeMakeEnemy(65);if(!e)return;K.clearMinions(e);eBullets=[];eLasers=[];gdFinalStage=true;
        mid={e:e,t:0,life:11000,maxLife:11000,z:30,x:0,y:.6,ph:'enter',pt:0,atk:null,at:0,hit:0,dying:0,rage:false,cyc:0,net:null,cross:null,lock:null,rot:0};
        e.enemyx=0;e.enemyy=0;e.enemyw=10;e.enemyh=10;e.enemy_life=mid.life;
        popText.push({x:W()/2,y:H()*.2,text:'WARNING!!!  SENTINEL',t:0,col:'#5ae6ff'});
        gdCaption(FEM?'코어 경비 장치야! 레이저 그물은 틈으로 빠져나가!':'코어 수호기 SENTINEL. 레이저 그물의 틈을 찾아라.');
        maiSay('sentinel',220);
        snd(window.alam_sound);setTimeout(function(){try{alam_sound.pause();}catch(err){}},2000);
    }
    var MID_ATKS=['net','lock','cross','net','pulse','lock','cross'];
    function emitters(b,p,s){var L=[];for(var i=0;i<4;i++){var a=b.rot+i*1.5708;L.push({x:p.x+Math.cos(a)*s*1.3,y:p.y+Math.sin(a)*s*.75});}return L;}
    function midUpdate(e){
        var b=mid;if(!b||b.e!==e){e.enemyy=null;e.gdRect=null;return;}
        var c=Context,w=W(),h=H(),pc=playerCenter();b.t++;b.pt++;gdEnsureListed(e,false);if(b.hit>0)b.hit--;
        b.rot+=b.atk==='cross'?0:.015;
        if(b.dying){midDeath(b,e,c,w,h);return;}
        if(!b.rage&&b.life<b.maxLife*.5){b.rage=true;popText.push({x:w/2,y:h*.3,text:'ALERT LEVEL MAX',t:0,col:'#ff5a4a'});maiSay('alert',160);}
        if(b.ph==='enter'){var k=Math.min(1,b.t/200);b.z=lerp(30,5,ease(k));if(k>=1){b.ph='fight';b.pt=0;}}
        else{if(!b.atk){b.x+=(Math.sin(b.t*.012)*.4-b.x)*.02;if(b.pt>(b.rage?40:60)){b.atk=MID_ATKS[b.cyc++%MID_ATKS.length];b.at=0;b.pt=0;}}
            if(b.atk)midAttack(b,e,w,h,pc);}
        var p=at(b.z,b.x,b.y+Math.sin(b.t*.03)*.03),s=p.s*.9;b.cp={x:p.x,y:p.y};b.cs=s;
        drawMid(c,b,p,s);drawLasers(c,b,w,h,pc);
        if(b.ph==='enter'&&b.t<110)hideR(e);else setR(e,p.x-s*.6,p.y-s*.7,s*1.2,s*1.4,b.life);
        GQ=[b,'SENTINEL','#0a3a4a','#5ae6ff'];
    }
    function midAttack(b,e,w,h,pc){
        b.at++;var o=b.cp||{x:w/2,y:h*.3},R=b.rage?1.25:1;
        if(b.atk==='net'){   //가로 레이저 막대 3줄이 위에서 내려옴. 막대마다 틈 하나 (경고 30프레임 뒤 켜짐)
            if(b.at===1){var bars=[];for(var i=0;i<3;i++)bars.push({y0:h*.2-i*h*.28,gx:rnd(.15,.85),gw:b.rage?.16:.2});b.net={bars:bars,t:0,id:b.cyc};popText.push({x:w/2,y:h*.3,text:'LASER NET!',t:0,col:'#ff6a5a'});zap(.06);}
            if(b.net)b.net.t++;
            if(b.at>30+Math.round(h*1.15/(4.2*R))){b.atk=null;b.net=null;b.pt=0;}
        }else if(b.atk==='cross'){   //본체 중심 회전 십자 레이저 (경고 40프레임)
            if(b.at===1){b.cross={t:0,a:Math.random()*1.57,dir:Math.random()<.5?1:-1,id:b.cyc};popText.push({x:w/2,y:h*.3,text:'CROSS LASER!',t:0,col:'#ff6a5a'});}
            if(b.cross){b.cross.t++;if(b.cross.t>40)b.cross.a+=b.cross.dir*.013*R;if(b.cross.t===41)zap(.1);}
            if(b.at>200){b.atk=null;b.cross=null;b.pt=0;}
        }else if(b.atk==='lock'){   //네 발사기가 플레이어 위치를 겨눔 -> 잠시 뒤 굵은 빔
            if(b.at===1){b.lock={t:0,tx:pc.x,ty:pc.y,id:b.cyc,n:0};popText.push({x:w/2,y:h*.3,text:'TARGET LOCK',t:0,col:'#ff6a5a'});}
            var L=b.lock;if(L){L.t++;if(L.t<30){L.tx=lerp(L.tx,pc.x,.15);L.ty=lerp(L.ty,pc.y,.15);}if(L.t===34)zap(.12);if(L.t>50&&L.n<(b.rage?2:1)){L.n++;L.t=0;L.id+=.5;}}
            if(b.at>(b.rage?120:70)){b.atk=null;b.lock=null;b.pt=0;}
        }else if(b.atk==='pulse'){
            if(b.at%Math.round(26/R)===10&&b.at<120){var n=12,off=b.at*.1;for(var j=0;j<n;j++)eShoot(e,o.x,o.y,off+j*6.2832/n,3,'aim');burst(o.x,o.y,'90,230,255',6);}
            if(b.at>140){b.atk=null;b.pt=0;}
        }
    }
    function beam(c,ax,ay,bx,by,wd,on){c.save();c.globalCompositeOperation='lighter';c.lineCap='round';if(!on){c.strokeStyle='rgba(255,60,50,.45)';c.lineWidth=1.5;c.setLineDash([8,8]);c.beginPath();c.moveTo(ax,ay);c.lineTo(bx,by);c.stroke();c.restore();return;}
        c.strokeStyle='rgba(255,60,50,.4)';c.lineWidth=wd*2.4;c.beginPath();c.moveTo(ax,ay);c.lineTo(bx,by);c.stroke();c.strokeStyle='rgba(255,230,220,.95)';c.lineWidth=wd*.6;c.stroke();c.restore();}
    function drawLasers(c,b,w,h,pc){
        var em=b.cp?emitters(b,b.cp,b.cs):[];
        if(b.net){var N=b.net,on=N.t>30,dy=on?(N.t-30)*4.2*(b.rage?1.25:1):0;
            N.bars.forEach(function(br,bi){var y=br.y0+dy;if(y<-10||y>h+10)return;var g0=(br.gx-br.gw/2)*w,g1=(br.gx+br.gw/2)*w;beam(c,0,y,g0,y,5,on);beam(c,g1,y,w,y,5,on);
                if(!on){c.save();c.strokeStyle='rgba(100,255,150,.7)';c.lineWidth=2;c.strokeRect(g0,y-8,g1-g0,16);c.restore();}
                if(on&&Math.abs(pc.y-y)<playerHeight*.22&&(pc.x<g0+playerWidth*.1||pc.x>g1-playerWidth*.1)&&K.canHitPlayer()&&!LOC['n'+N.id+'_'+bi]){LOC['n'+N.id+'_'+bi]=1;hurt(b.e,0);burst(pc.x,pc.y,'255,120,100',12);}});}
        if(b.cross&&b.cp){var C=b.cross,on2=C.t>40,L=Math.max(w,h)*1.5;for(var i=0;i<4;i++){var a=C.a+i*1.5708,ex=b.cp.x+Math.cos(a)*L,ey=b.cp.y+Math.sin(a)*L;beam(c,b.cp.x,b.cp.y,ex,ey,7,on2);
            if(on2&&segD(pc.x,pc.y,b.cp.x,b.cp.y,ex,ey)<7+playerWidth*.18&&K.canHitPlayer()&&!LOC['x'+C.id+'_'+Math.floor(C.t/40)]){LOC['x'+C.id+'_'+Math.floor(C.t/40)]=1;hurt(b.e,0);burst(pc.x,pc.y,'255,120,100',12);}}}
        if(b.lock&&em.length){var Lk=b.lock,on3=Lk.t>=34&&Lk.t<46;em.forEach(function(m,mi){var dx=Lk.tx-m.x,dy2=Lk.ty-m.y,d=Math.hypot(dx,dy2)||1,ex=m.x+dx/d*h*1.6,ey=m.y+dy2/d*h*1.6;beam(c,m.x,m.y,ex,ey,8,on3);
            if(on3&&segD(pc.x,pc.y,m.x,m.y,ex,ey)<8+playerWidth*.18&&K.canHitPlayer()&&!LOC['l'+Lk.id]){LOC['l'+Lk.id]=1;hurt(b.e,0);burst(pc.x,pc.y,'255,120,100',12);}});}
    }
    function drawMid(c,b,p,s){   //SENTINEL: 세로로 긴 팔면체 본체 + 가운데 눈 + 둘레를 도는 발사기 4개
        var al=b.dying?Math.max(0,1-(b.dying-110)/40):Math.min(1,fA(b.z)+.2);if(al<=0)return;
        c.save();c.globalAlpha=al;
        var em=emitters(b,p,s);em.forEach(function(m,i){c.strokeStyle='rgba(90,230,255,.25)';c.lineWidth=1;c.beginPath();c.moveTo(p.x,p.y);c.lineTo(m.x,m.y);c.stroke();
            c.fillStyle='#16222c';c.beginPath();c.moveTo(m.x,m.y-s*.18);c.lineTo(m.x+s*.14,m.y);c.lineTo(m.x,m.y+s*.18);c.lineTo(m.x-s*.14,m.y);c.closePath();c.fill();c.strokeStyle='rgba(90,230,255,.8)';c.lineWidth=Math.max(1,s*.03);c.stroke();
            c.save();c.globalCompositeOperation='lighter';c.fillStyle=(b.lock||b.cross||b.net)?'rgba(255,80,60,.9)':'rgba(120,240,255,.8)';c.beginPath();c.arc(m.x,m.y,s*.05,0,6.2832);c.fill();c.restore();});
        var g=c.createLinearGradient(p.x-s*.5,p.y-s*.8,p.x+s*.5,p.y+s*.8);g.addColorStop(0,'#3a5260');g.addColorStop(.5,'#16222c');g.addColorStop(1,'#0a1016');c.fillStyle=g;
        c.beginPath();c.moveTo(p.x,p.y-s*.85);c.lineTo(p.x+s*.48,p.y);c.lineTo(p.x,p.y+s*.85);c.lineTo(p.x-s*.48,p.y);c.closePath();c.fill();
        c.strokeStyle='rgba(90,230,255,.7)';c.lineWidth=Math.max(1,s*.025);c.stroke();c.beginPath();c.moveTo(p.x,p.y-s*.85);c.lineTo(p.x,p.y+s*.85);c.moveTo(p.x-s*.48,p.y);c.lineTo(p.x+s*.48,p.y);c.strokeStyle='rgba(90,230,255,.25)';c.stroke();
        c.save();c.globalCompositeOperation='lighter';var pl=.6+.4*Math.sin(b.t*(b.rage?.3:.15)),eg=c.createRadialGradient(p.x,p.y,0,p.x,p.y,s*.4);eg.addColorStop(0,'rgba(255,230,220,'+pl.toFixed(3)+')');eg.addColorStop(.35,'rgba(255,60,50,'+(pl*.8).toFixed(3)+')');eg.addColorStop(1,'rgba(255,40,30,0)');c.fillStyle=eg;c.fillRect(p.x-s*.4,p.y-s*.4,s*.8,s*.8);
        if(b.hit>3){c.fillStyle='rgba(200,245,255,.15)';c.beginPath();c.arc(p.x,p.y,s*.5,0,6.2832);c.fill();}c.restore();
        c.restore();
    }
    function midDeath(b,e,c,w,h){
        var d=++b.dying;if(once(b,'start')){b.atk=null;b.net=null;b.cross=null;b.lock=null;eBullets=[];eLasers=[];popText.push({x:w/2,y:h*.28,text:'SENTINEL DOWN!',t:0,col:'#ffd04a'});GL=30;glitchSnd(.08);}
        var p=at(b.z,b.x,b.y),s=p.s*.9;b.rot+=.1;
        if(d%6===0)K.pop(p.x+rnd(-s,s)*.6,p.y+rnd(-s,s)*.6,s*rnd(.25,.45),PAL,false);
        drawMid(c,b,p,s);
        if(d===110){K.flash(p.x,p.y,.8,PAL.flash);K.plasma(p.x,p.y,s*2.2,70,PAL);K.ring(p.x,p.y,s*4,14,PAL.o,28);K.bits(p.x,p.y,30,s*.06,PAL,14);K.sfx(true);boom(.3);camKick=Math.max(camKick||0,1);gameScore=parseInt(gameScore)+6000;try{if(!guest())gdDropRevive(w/2,h*.4);}catch(err){}}
        if(d>155){e.enemyy=null;e.gdRect=null;mid=null;gdFinalStage=false;if(!guest())s9After=gameTime+220;maiSay('lost',220);}
    }

    // =================== 최종 보스 OVERLORD (M.A.I 조종) ===================
    var bFront=null,bAim=null,tint={};
    function load(src,cb){var im=new Image();im.onload=function(){cb(im);};im.src=src;}
    function mkTint(im,rgb){try{var cv=document.createElement('canvas');cv.width=im.naturalWidth||im.width;cv.height=im.naturalHeight||im.height;var x=cv.getContext('2d');x.drawImage(im,0,0);x.globalCompositeOperation='source-atop';x.fillStyle='rgb('+rgb+')';x.fillRect(0,0,cv.width,cv.height);return cv;}catch(err){return null;}}
    function mkHolo(im){try{var cv=document.createElement('canvas');cv.width=im.naturalWidth||im.width;cv.height=im.naturalHeight||im.height;var x=cv.getContext('2d');x.drawImage(im,0,0);x.globalCompositeOperation='source-atop';x.fillStyle='rgba(40,220,255,.6)';x.fillRect(0,0,cv.width,cv.height);x.globalCompositeOperation='destination-out';x.fillStyle='rgba(0,0,0,.75)';var st=Math.max(4,Math.round(cv.height/160));for(var y=0;y<cv.height;y+=st)x.fillRect(0,y,cv.width,Math.max(1,st*.4));return cv;}catch(err){return null;}}
    load('./img/stage5_boss_front.webp?v=1',function(im){bFront=K.cleanWhite(im);tint.fr=mkTint(bFront,'255,40,40');tint.fc=mkTint(bFront,'40,230,255');tint.holo=mkHolo(bFront);});
    load('./img/stage5_boss_aim.webp?v=1',function(im){bAim=K.cleanWhite(im);tint.ar=mkTint(bAim,'255,40,40');tint.ac=mkTint(bAim,'40,230,255');});
    function bImg(b){return b.pose==='aim'?bAim:bFront;}
    function bDim(b){var im=bImg(b),iw=im?(im.naturalWidth||im.width):880,ih=im?(im.naturalHeight||im.height):1297;return{w:b.s*iw/ih,h:b.s};}
    function bPt(b,fx2,fy){var d=bDim(b),fl=b.flip?-1:1;return{x:b.x+(b.jx||0)+(fx2-.5)*d.w*fl,y:b.y+(b.jy||0)+(fy-.5)*d.h};}
    var MUZ=[.2,.27];
    function bossStart(){
        var e=foeMakeEnemy(66);if(!e)return;K.clearMinions(e);eBullets=[];eLasers=[];gdFinalStage=true;
        var v=V(),gx=v?v.gx:W()/2,gy=v?v.gy:H()*.25;
        boss={e:e,t:0,life:20000,maxLife:20000,x:gx,y:gy,s:H()*.05,s0:H()*.36,tx:W()/2,ty:H()*.42,vx:0,vy:0,cd:60,atk:null,at:0,hit:0,dying:0,phase:'emerge',rage:false,pose:'front',flip:false,mvT:20,dashing:0,clones:null,cyc:0};
        e.enemyx=0;e.enemyy=0;e.enemyw=10;e.enemyh=10;e.enemy_life=boss.life;
        popText.push({x:W()/2,y:H()*.2,text:'WARNING!!!  OVERLORD  -  M.A.I LINK',t:0,col:'#ff4a4a'});
        gdCaption(FEM?'저건… 반중력 터널의 OVERLORD?! M.A.I가 직접 조종하고 있어!':'반중력 터널에서 쓰러뜨린 OVERLORD… M.A.I 가 직접 조종하고 있다.');
        maiSay('overlord',240);
        snd(window.alam_sound);setTimeout(function(){try{alam_sound.pause();}catch(err){}},2400);
    }
    function drawBoss(c,b,alpha){
        var im=bImg(b),d=bDim(b);if(!im)return;var aim=b.pose==='aim';
        c.save();c.translate(b.x+(b.jx||0),b.y+(b.jy||0));c.rotate(b.tilt||0);if(b.flip)c.scale(-1,1);c.globalAlpha=alpha;
        var gs=(b.rage?.35:.18)+(GL>0?.3:0),off=(b.rage?5:3)+(GL>0?6:0);
        var tr=aim?tint.ar:tint.fr,tc=aim?tint.ac:tint.fc;
        if(tr&&tc&&(b.rage||GL>0||b.t%40<4)){c.save();c.globalCompositeOperation='lighter';c.globalAlpha=alpha*gs;c.drawImage(tr,-d.w/2-off,-d.h/2,d.w,d.h);c.drawImage(tc,-d.w/2+off,-d.h/2,d.w,d.h);c.restore();}
        c.drawImage(im,-d.w/2,-d.h/2,d.w,d.h);
        if(b.hit>2&&tc){c.globalCompositeOperation='lighter';c.globalAlpha=alpha*.25;c.drawImage(tc,-d.w/2,-d.h/2,d.w,d.h);}
        if(b.atk==='slash'&&b.at<(b.tele||18)&&tr){c.globalCompositeOperation='lighter';c.globalAlpha=alpha*(.3+.3*Math.sin(b.at*.9));c.drawImage(tr,-d.w/2,-d.h/2,d.w,d.h);}
        c.restore();
        if(aim&&b.atk==='cannon'){var m=bPt(b,MUZ[0],MUZ[1]),cc=b.at<(b.chg||22)?b.at/(b.chg||22):1;c.save();c.globalCompositeOperation='lighter';var gr=b.s*(.05+.07*cc),g=c.createRadialGradient(m.x,m.y,0,m.x,m.y,gr*2);g.addColorStop(0,'rgba(255,240,230,.95)');g.addColorStop(.4,'rgba(255,80,60,.6)');g.addColorStop(1,'rgba(255,40,30,0)');c.fillStyle=g;c.fillRect(m.x-gr*2,m.y-gr*2,gr*4,gr*4);c.restore();}
        if(b.sweep){var sw=b.sweep,k=sw.t/sw.dur,R=b.s*.9,a0=sw.a0,a1=sw.a0+sw.dir*2.4*Math.min(1,k*1.4);c.save();c.globalCompositeOperation='lighter';c.lineCap='round';
            for(var i=0;i<3;i++){c.strokeStyle='rgba('+(i===1?'255,250,255':'255,120,110')+','+((1-k)*(i===1?.95:.5))+')';c.lineWidth=(i===1?b.s*.04:b.s*.12);c.beginPath();c.arc(sw.cx,sw.cy,R*(1-i*.05),Math.min(a0,a1),Math.max(a0,a1));c.stroke();}c.restore();}
    }
    function drawClone(c,q,b){   //홀로그램 분신: 청록 그림 + 주사선 깜빡임
        var tc=tint.holo||tint.fc,d=bDim(b);if(!tc)return;var s=q.s||b.s,w=d.w*s/b.s;
        c.save();c.translate(q.x,q.y);if(q.flip)c.scale(-1,1);c.globalAlpha=(q.st===2?Math.max(0,1-q.t/16):.85)*(.75+.25*Math.sin(q.t*.7));c.drawImage(tc,-w/2+(Math.random()<.08?rnd(-8,8):0),-s/2,w,s);c.restore();
        if(q.sw){var k=q.sw/12;c.save();c.globalCompositeOperation='lighter';c.strokeStyle='rgba(120,240,255,'+((1-k)*.9).toFixed(3)+')';c.lineWidth=s*.05;c.beginPath();c.arc(q.x,q.y,s*.8,q.flip?-.4:Math.PI+.4,q.flip?-.4+2.2:Math.PI+.4-2.2,!q.flip);c.stroke();c.restore();}
    }
    function bossUpdate(e){
        var b=boss;if(!b||b.e!==e){e.enemyy=null;e.gdRect=null;return;}
        var c=Context,w=W(),h=H(),pc=playerCenter();b.t++;gdEnsureListed(e,false);
        if(b.dying){bossDeath(b,e,c,w,h);return;}
        if(b.hit>0)b.hit--;
        if(b.phase==='emerge'){var k=Math.min(1,b.t/200),ek=ease(k);var v=V(),gx=v?v.gx:w/2,gy=v?v.gy:h*.25;b.x=gx+(w/2-gx)*ek;b.y=gy+(h*.4-gy)*ek;b.s=b.s0*(.12+.88*ek);b.flip=false;
            if(b.t%30===0){shakeUntil=Math.max(shakeUntil||0,gameTime+8);camKick=Math.max(camKick||0,.2+.5*ek);GL=Math.max(GL,6);}
            if(k>=1){b.phase='fight';b.cd=40;b.tx=b.x;b.ty=b.y;}
            drawBoss(c,b,1);hideR(e);return;}
        if(!b.rage&&b.life<b.maxLife*.5){b.rage=true;popText.push({x:b.x,y:b.y-b.s*.6,text:'M.A.I OVERRIDE',t:0,col:'#ff4a3a'});maiSay('override',200);camKick=Math.max(camKick||0,1);GL=40;}
        var sp=b.rage?1.3:1;
        if(b.atk!=='slash'||b.dashing!==1){
            if(--b.mvT<=0){b.mvT=b.rage?22:30;b.tx=rnd(w*.2,w*.8);b.ty=rnd(h*.3,h*.55);}
            var acc=.09*sp,mv=(b.atk==='cannon'||b.atk==='storm')?.4:1;b.vx+=(b.tx-b.x)*acc*mv;b.vy+=(b.ty-b.y)*acc*mv;b.vx*=.82;b.vy*=.82;
            var mx=16*sp;b.vx=Math.max(-mx,Math.min(mx,b.vx));b.vy=Math.max(-mx,Math.min(mx,b.vy));b.x+=b.vx;b.y+=b.vy;b.tilt=Math.max(-.12,Math.min(.12,b.vx*.012));}
        if(b.pose==='front'||b.atk!=='cannon')b.flip=pc.x<b.x;
        if(b.pose==='aim')b.flip=pc.x>b.x;
        if(!b.atk&&--b.cd<=0){var pool=b.rage?['slash','storm','clone','cannon','slash','clone']:['cannon','slash','clone','cannon','slash'];b.atk=pool[b.cyc++%pool.length];b.at=0;b.dashing=0;}
        if(b.atk)bossAttack(b,e,pc,w,h,sp);else b.pose='front';
        if(b.clones)cloneUpdate(b,e,c,pc);
        drawBoss(c,b,1);
        var d=bDim(b);setR(e,b.x-d.w*.32,b.y-d.h*.45,d.w*.64,d.h*.88,b.life);
        GQ=[b,'OVERLORD  [M.A.I]','#5a0a14','#ff4a3a'];
    }
    function bossAttack(b,e,pc,w,h,sp){
        b.at++;var done=false;
        if(b.atk==='cannon'){
            b.pose='aim';b.chg=18;
            if(b.at===1){popText.push({x:b.x,y:b.y-b.s*.55,text:'CANNON!',t:0,col:'#ff7a5a'});gdEnemySfx('lcharge');}
            var dur=b.rage?90:72,m=bPt(b,MUZ[0],MUZ[1]);
            if(b.at>b.chg&&b.at<=b.chg+dur){
                if(b.at%5===0){var a=angTo(m.x,m.y,pc.x,pc.y);for(var k=-1;k<=1;k++)eShoot(e,m.x,m.y,a+k*.1+rnd(-.05,.05),5,'aim');gdEnemySfx('aim');}
                if(b.at%22===0){var a2=angTo(m.x,m.y,pc.x,pc.y),nn=b.rage?9:7;for(var j=0;j<nn;j++)eShoot(e,m.x,m.y,a2+(j-(nn-1)/2)*.14,4,'spread');gdEnemySfx('spread');}}
            if(b.at>b.chg+dur+14)done=true;}
        else if(b.atk==='storm'){   //M.A.I 데이터 폭풍: 제자리에서 붉은·청록 나선 탄
            b.pose='front';if(b.at===1){popText.push({x:b.x,y:b.y-b.s*.55,text:'DATA STORM',t:0,col:'#5ae6ff'});GL=Math.max(GL,16);glitchSnd(.06);}
            if(b.at>20&&b.at<150&&b.at%5===0){for(var q=0;q<4;q++)eShoot(e,b.x,b.y,b.at*.06+q*1.5708,3.2,'aim');}
            if(b.at>165)done=true;}
        else if(b.atk==='clone'){   //홀로그램 분신 2기가 양옆에서 나타나 차례로 돌진 (각각 받아치기 가능)
            b.pose='front';
            if(b.at===1){popText.push({x:w/2,y:h*.3,text:'HOLOGRAM CLONES!',t:0,col:'#5ae6ff'});GL=Math.max(GL,12);b.clones=[{x:w*.15,y:h*.3,s:b.s*.8,t:0,st:0,delay:0,id:b.cyc*10+1},{x:w*.85,y:h*.3,s:b.s*.8,t:0,st:0,delay:b.rage?14:26,id:b.cyc*10+2}];if(b.rage)b.clones.push({x:w*.5,y:h*.18,s:b.s*.8,t:0,st:0,delay:40,id:b.cyc*10+3});}
            if(b.at>150){done=true;}}
        else{   //칼 돌진 (반중력 터널과 같음: 예고 -> 번개처럼 다가가 베기 -> 이탈)
            b.pose='front';b.tele=b.rage?14:18;
            if(b.at===1){popText.push({x:b.x,y:b.y-b.s*.55,text:'!!',t:0,col:'#ff4a3a'});gdEnemySfx('lcharge');b.slashN=0;}
            if(b.at<=b.tele){b.vx*=.5;b.vy*=.5;}
            else if(!b.dashing){b.dashing=1;b.dashT=0;b.ax=pc.x+(pc.x<w/2?1:-1)*b.s*.12;b.ay=pc.y-b.s*.18;}
            if(b.dashing===1){b.dashT++;b.x+=(b.ax-b.x)*Math.min(1,.38+b.dashT*.04);b.y+=(b.ay-b.y)*Math.min(1,.38+b.dashT*.04);b.flip=pc.x<b.x;b.tilt=(b.flip?1:-1)*.15;
                if(b.dashT>=12||Math.hypot(b.ax-b.x,b.ay-b.y)<b.s*.06){b.dashing=2;var side=b.flip?-1:1;b.sweep={t:0,dur:14,dir:-side,cx:b.x+side*b.s*.08,cy:b.y-b.s*.05,a0:b.flip?-.4:-Math.PI+.5,hit:0};zap(.1);}}
            if(b.dashing===2){var S=b.sweep;if(S){S.t++;var reach=b.s*.95;
                if(!S.hit&&S.t>=2&&S.t<=S.dur-3&&K.canHitPlayer()){var dist=Math.hypot(pc.x-S.cx,pc.y-S.cy);
                    if(dist<reach+playerWidth*.25&&dist>reach*.18){S.hit=1;if(gdParryOK(18,e,S.cx))gdClash(e);else{hurt(e,1);popText.push({x:pc.x,y:pc.y-80,text:'SLASH!!',t:0,col:'#ff4a3a'});burst(pc.x,pc.y,'255,160,120',30);camKick=Math.max(camKick||0,1.4);}}}
                if(S.t>=S.dur){b.sweep=null;b.slashN++;if(b.rage&&b.slashN<2&&Math.random()<.7){b.dashing=0;b.at=b.tele;}else{b.dashing=3;b.retT=0;}}}}
            if(b.dashing===3){b.retT++;b.tx=rnd(w*.15,w*.85);b.ty=rnd(h*.28,h*.5);b.vx=(b.tx-b.x)*.12;b.vy=(b.ty-b.y)*.12;b.x+=b.vx;b.y+=b.vy;b.tilt=0;if(b.retT>14){done=true;b.dashing=0;}}}
        if(done){b.atk=null;b.pose='front';b.cd=(b.rage?16:26)+(Math.random()*14|0);b.sweep=null;b.dashing=0;b.mvT=2;}
    }
    function cloneUpdate(b,e,c,pc){
        for(var i=b.clones.length-1;i>=0;i--){var q=b.clones[i];q.t++;
            if(q.st===0){q.flip=pc.x<q.x;if(q.t>24+q.delay){q.st=1;q.t=0;q.x0=q.x;q.y0=q.y;q.ax=pc.x+(pc.x<q.x?1:-1)*q.s*.15;q.ay=pc.y-q.s*.2;zap(.05);}}
            else if(q.st===1){var k=Math.min(1,q.t/10);q.x=lerp(q.x0,q.ax,ease(k));q.y=lerp(q.y0,q.ay,ease(k));if(k>=1){q.sw=1;var near=Math.hypot(pc.x-q.x,pc.y-q.y)<q.s*.9+playerWidth*.25;
                    if(near&&!LOC['cl'+q.id]&&gdParryOK(18,e,q.x)){LOC['cl'+q.id]=1;gdClash(e);popText.push({x:q.x,y:q.y-50,text:'SHATTER!',t:0,col:'#9fe8ff'});K.bits(q.x,q.y,14,q.s*.03,PAL,12);}
                    else if(near&&!LOC['ch'+q.id]){LOC['ch'+q.id]=1;hurt(e,0);burst(pc.x,pc.y,'120,240,255',16);}
                    q.st=2;q.t=0;}}
            else{if(q.sw)q.sw++;if(q.sw>12)q.sw=0;if(q.t>16){b.clones.splice(i,1);continue;}}
            drawClone(c,q,b);}
        if(!b.clones.length)b.clones=null;
    }
    function meleeTarget(){   //받아치기 표시: 칼 돌진 중이거나 분신이 돌진 중일 때
        if(!boss||boss.dying)return null;var b=boss;
        if(b.atk==='slash'&&(b.dashing===1||(b.dashing===2&&b.sweep&&b.sweep.t<6)))return{x:b.x,y:b.y};
        if(b.clones)for(var i=0;i<b.clones.length;i++){var q=b.clones[i];if(q.st===1||(q.st===0&&q.t>24+q.delay-12))return{x:q.st===1?q.ax:q.x,y:q.st===1?q.ay:q.y};}
        return null;
    }
    function bossDeath(b,e,c,w,h){
        var d=++b.dying,cx=b.x,cy=b.y;
        if(d===1||once(b,'start')){eBullets=[];eLasers=[];b.atk=null;b.sweep=null;b.clones=null;maiSay('dying',260);GL=60;}
        if(d<150){var sh=3+d*.07;b.jx=rnd(-sh,sh);b.jy=rnd(-sh,sh)*.6;b.tilt=Math.min(.3,d*.002);if(d%9===4)K.pop(cx+rnd(-.5,.5)*b.s*.5,cy+rnd(-.9,.9)*b.s*.45,b.s*rnd(.08,.13),RPAL,d%18===4);if(d%3===0)K.arcs(cx,cy,b.s*.5,1,RPAL.m);if(d%20===0)GL=Math.max(GL,8);drawBoss(c,b,1);}
        if(d===150){var big=Math.max(w,h);K.flash(cx,cy,1,RPAL.flash);K.plasma(cx,cy,big*.34,84,RPAL);for(var k=0;k<5;k++){var a=k/5*6.283;K.plasma(cx+Math.cos(a)*b.s*.3,cy+Math.sin(a)*b.s*.3,b.s*rnd(.25,.4),rnd(50,70),RPAL,4+k*3);}
            K.ring(cx,cy,big*1.3,32,RPAL.m,34);K.ring(cx,cy,big*.8,18,PAL.o,28,6);K.bits(cx,cy,46,b.s*.03,RPAL,20);K.embers(cx,cy,b.s*.8,70,RPAL.o,1.6);K.smoke(cx,cy,b.s*.8,8);camKick=Math.max(camKick||0,2.2);shakeUntil=Math.max(shakeUntil||0,gameTime+40);K.sfx(true);boom(.45);gameScore=parseInt(gameScore)+30000;}
        if(d>150&&d<210&&d%12===0)K.pop(cx+rnd(-1,1)*b.s*.7,cy+rnd(-1,1)*b.s*.5,b.s*.15,RPAL,d%24===0);
        if(d>270){e.enemyy=null;e.gdRect=null;boss=null;s9Win={t:0};}
    }
    function s9WinTick(){var g=s9Win;if(!g)return;g.t++;gdFinalStage=true;
        if(g.t===1){K.clearMinions(null);eBullets=[];eLasers=[];window.__gdDataCoreDie=1;gdCaption(FEM?'M.A.I가 멈췄어…! 콜로니 궤도 수정 시작! 지구는 무사해!':'M.A.I 정지 확인. 콜로니 궤도 수정 개시 - 지구 충돌 회피.');}
        if(g.t%12===1){eBullets=[];eLasers=[];}
        if(g.t===60)popText.push({x:W()/2,y:H()*.35,text:'ORBIT CORRECTED',t:0,col:'#7aff9a'});
        if(g.t>200){var a=Math.min(1,(g.t-200)/40),cx=Context;cx.save();cx.fillStyle='rgba(235,245,255,'+a+')';cx.fillRect(0,0,W(),H());cx.restore();}
        if(g.t===245){ambStop();K.clearMinions(null);eBullets=[];eLasers=[];gdVictoryStart();}
        if(g.t>245)s9Win=null;}
    function s9Gauge(b,label,col0,col1){if(!b||b.t<10)return;var c=Context,w=W(),bw=Math.min(w*.7,620),bx=(w-bw)/2,by=(window.GDNet&&GDNet.active)?236:176,bh=22,k=Math.max(0,Math.min(1,b.life/b.maxLife));
        if(b.gLag==null||b.gLag<k)b.gLag=k;b.gLag+=(k-b.gLag)*.04;
        c.save();c.globalAlpha=b.dying?Math.max(0,1-b.dying/50):Math.min(1,(b.t-10)/25);
        c.fillStyle='rgba(4,8,14,.85)';c.fillRect(bx-10,by-34,bw+20,bh+44);
        c.fillStyle='#d8f6ff';c.font='bold 17px Arial';c.textAlign='left';c.fillText(label,bx,by-10);c.textAlign='right';c.fillText(Math.ceil(k*100)+'%',bx+bw,by-10);
        c.fillStyle='rgba(8,16,24,.95)';c.fillRect(bx,by,bw,bh);c.fillStyle='rgba(240,250,255,.75)';c.fillRect(bx,by,bw*b.gLag,bh);
        var g=c.createLinearGradient(bx,0,bx+bw,0);g.addColorStop(0,col0);g.addColorStop(1,col1);c.fillStyle=g;c.fillRect(bx,by,bw*k,bh);
        c.fillStyle='rgba(0,0,0,.45)';for(var i=1;i<10;i++)c.fillRect(bx+bw*i/10-1,by,2,bh);
        var pulse=b.hit>0?1:.55+.25*Math.sin(gameTime*.12);c.shadowColor=col1;c.shadowBlur=12*pulse;c.strokeStyle='rgba(160,230,255,'+(.7+.3*pulse)+')';c.lineWidth=2.5;c.strokeRect(bx-3,by-3,bw+6,bh+6);c.restore();}

    // ================= 흐름 연결 =================
    var baseFoeShipStart=foeShipStart;foeShipStart=function(){if(gdStage===ST)return;return baseFoeShipStart.apply(this,arguments);};
    var baseFusionStart=gdFactoryFusionStart;gdFactoryFusionStart=function(){if(gdStage===ST)return;return baseFusionStart.apply(this,arguments);};
    var baseNextStage=gdNextStage;
    gdNextStage=function(){var r=baseNextStage.apply(this,arguments);if(gdStage===ST){s9Reset();gdCaption(FEM?'여기가 M.A.I 코어로 가는 길이야… 이걸 멈추면 콜로니 궤도를 바꿀 수 있어!':'M.A.I 코어 접근로 진입. 코어를 정지시켜 콜로니 궤도를 수정한다.');}return r;};
    var baseBlast=gdFinalBlastUpdate;gdFinalBlastUpdate=function(){var r=baseBlast.apply(this,arguments);
        if(status==2&&gdStage===ST){if(gameTime<s9LastTime-5&&!mid&&!boss)s9Reset();s9LastTime=gameTime;if(!AMB&&!gdVictory)ambStart();
            window.__gdDataCore=boss?1:Math.min(.8,gameTime/7000);window.__gdDataTilt=GL>0?rnd(-.01,.01):0;
            if(!nextMai)nextMai=gameTime+240;if(gameTime>=nextMai&&!mid&&!boss&&!s9Win&&!MAI){nextMai=gameTime+1100+Math.floor(Math.random()*400);maiSay(MAI_LINES[maiIdx++%MAI_LINES.length]);}
            else if(!MAI&&!mid&&!boss&&Math.random()<.002)GL=Math.max(GL,6);
            s9WinTick();}
        else if(gdStage!==ST&&AMB)ambStop();
        return r;};
    var baseFront=eBulletsDrawFront;eBulletsDrawFront=function(){var r=baseFront.apply(this,arguments);if(gdStage===ST&&status==2){glitchDraw();maiDraw();if(GQ){var gq=GQ;GQ=null;s9Gauge(gq[0],gq[1],gq[2],gq[3]);}}return r;};
    var baseMelee=meleeUpdate;meleeUpdate=function(){baseMelee.apply(this,arguments);if(gdStage!==ST||status!=2)return;
        var q=meleeTarget();if(!q)return;var pc=playerCenter();meleeActive=true;if(gameTime-lastSlash>30)lastSwipeDir=q.x<pc.x?-1:1;
        var c=Context,pr=28+6*Math.sin(gameTime*.5);c.save();c.globalCompositeOperation='lighter';c.strokeStyle='rgba(120,230,255,.85)';c.lineWidth=3;c.beginPath();c.arc(q.x,q.y,pr,0,6.2832);c.stroke();c.restore();};
    var baseMinor=gdMinorSpawner;gdMinorSpawner=function(){
        if(gdStage===ST&&status==2){
            nextTank=gameTime+1500;nextSentry=gameTime+1500;nextJetWave=gameTime+1500;nextMinor=gameTime+1500;
            if(enemy_boss_01_status==0)enemy_boss_01_status=2;if(enemy_boss_02_status==0)enemy_boss_02_status=2;
            var two=window.gdMpTwoP&&gdMpTwoP(),calm=!guest()&&player_size<=140&&!gdFinalStage&&!mid&&!boss&&!s9Win&&!gdVictory;
            if(!nextHolo){nextHolo=gameTime+150;nextNode=gameTime+420;nextPack=gameTime+300;nextWall=gameTime+900;}
            if(calm&&gameTime>=nextHolo){nextHolo=gameTime+(two?110:140)+Math.floor(Math.random()*90);if(count(60)<(two?8:6))holoStart();}
            if(calm&&gameTime>=nextNode){nextNode=gameTime+400+Math.floor(Math.random()*240);if(count(61)<3)nodeStart();}
            if(calm&&gameTime>=nextPack){nextPack=gameTime+330+Math.floor(Math.random()*200);if(count(62)<7)packStart();}
            if(calm&&gameTime>=nextWall){nextWall=gameTime+950+Math.floor(Math.random()*300);if(count(63)<1)wallStart();}
            if(!guest()&&!s9MidDone&&!mid&&!boss&&gameTime>=MID_AT&&player_size<=140){s9MidDone=true;midStart();}
            if(!guest()&&s9After&&gameTime>=s9After&&!mid&&!boss){s9After=0;bossStart();}
        }
        return baseMinor.apply(this,arguments);
    };
    var basePos=gdEnemyPosition;
    function s9Endgame(){return gdStage===ST&&((boss&&boss.dying)||s9Win||gdVictory);}
    gdEnemyPosition=function(e){
        if(e&&gdStage===ST&&e.enemy_type!=66&&e.enemy_type!=65&&s9Endgame()){kill(e);return 'handled';}
        if(e&&gdStage===ST&&(e.enemy_type==4)&&e.enemyy!=null){e.enemyy=null;e.gdRect=null;return 'handled';}
        if(e&&e.enemy_type>=60&&e.enemy_type<=66){
            if(e.enemy_type==65){s9Assist();midUpdate(e);return 'handled';}
            if(e.enemy_type==66){s9Assist();bossUpdate(e);return 'handled';}
            if(!e.gdNat||e.enemyy==null){e.gdRect=null;return 'handled';}
            var t=e.enemy_type;if(t==60)holoUpdate(e);else if(t==61)nodeUpdate(e);else if(t==62)packUpdate(e);else if(t==63)wallUpdate(e);else kill(e);
            return 'handled';}
        return basePos.apply(this,arguments);
    };
    var baseDamage=damageEnemy;
    damageEnemy=function(e,dmg){
        if(e&&e.enemy_type>=60&&e.enemy_type<=63){minorDamage9(e,dmg);return;}
        if((e&&e.enemy_type==65&&mid&&mid.e===e)||(e&&e.enemy_type==66&&boss&&boss.e===e)){if(dmg<1)dmg*=5;}
        if(e&&e.enemy_type==65&&mid&&mid.e===e){if(mid.dying||(mid.ph==='enter'&&mid.t<110))return;mid.life-=Math.max(.15,dmg);mid.hit=4;if(mid.life<=0){mid.life=0;mid.dying=1;}return;}
        if(e&&e.enemy_type==66&&boss&&boss.e===e){if(boss.dying||boss.phase==='emerge')return;boss.life-=Math.max(.3,dmg*(boss.rage?1.1:.85));boss.hit=4;if(boss.life<=0){boss.life=0;boss.dying=1;}return;}
        return baseDamage.apply(this,arguments);
    };
    function s9BossE(){return mid&&!mid.dying&&!(mid.ph==='enter'&&mid.t<110)?mid.e:(boss&&!boss.dying&&boss.phase!=='emerge'?boss.e:null);}
    var baseGunRange=gunRange;gunRange=function(){var r=baseGunRange();try{var t=gdStage===ST&&s9BossE();if(t){var ec=enemyCenter(t),mx=playerX+playerWidth*.5,my=playerY+playerHeight*.55;if(ec){var d=Math.sqrt((ec.x-mx)*(ec.x-mx)+(ec.y-my)*(ec.y-my))+60;if(d>r)r=d;}}}catch(err){}return r;};
    var baseHitMis=hitEnemyMissiles;hitEnemyMissiles=function(){var r=baseHitMis.apply(this,arguments);return r&&!(gdStage===ST&&s9BossE());};
    function s9Assist(){var t=s9BossE();if(!t)return;var ec=enemyCenter(t);if(!ec)return;
        if(typeof gunShots!=='undefined')for(var i=0;i<gunShots.length;i++){var s=gunShots[i],sp=Math.sqrt(s.vx*s.vx+s.vy*s.vy),dx=ec.x-s.x,dy=ec.y-s.y,d=Math.sqrt(dx*dx+dy*dy)||1;s.vx+=(dx/d*sp-s.vx)*.35;s.vy+=(dy/d*sp-s.vy)*.35;s.life=Math.max(s.life,Math.ceil(d/sp)+1);}
        if(typeof railShots!=="undefined"&&aimTgt===t)for(var j=0;j<railShots.length;j++){railShots[j].tx=ec.x;railShots[j].ty=ec.y;}}
    try{var qp=new URLSearchParams(location.search),bp=qp.get('boss');if(bp==='s9mid'||bp==='s9final'){var wait=setInterval(function(){if(typeof status!=='undefined'&&status==2&&gameTime>60&&player_size<=140&&gdStage===ST){clearInterval(wait);if(guest())return;s9MidDone=true;if(bp==='s9mid')midStart();else bossStart();}},300);}}catch(err){}
    window.__gdS9={set:function(m,b){mid=m;boss=b;},clearWin:function(){s9Win=null;},state:function(){return{mid:mid,boss:boss,win:s9Win};},
        mid:function(){midStart();},boss:function(){bossStart();},holo:holoStart,node:nodeStart,pack:packStart,wall:wallStart,say:maiSay};
})();
