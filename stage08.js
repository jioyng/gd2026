/* Stage 08: 궤도 낙하 구역 (R-20) - 지구로 떨어지고 있는 콜로니의 바깥 선체. stage07.js 다음에 불러옴.
   - 배경: js/orbit.js 의 GDCity.drawOrbit (선체 위를 낮게 날아감, 지평선 너머 지구가 점점 커짐, 아치 골조·태양 전지판·찢어진 틈)
   - 화면이 천천히 기울고(window.__gdOrbitTilt), 선체가 터질 때(HULL BREACH) 크게 흔들리며 파편이 쏟아짐
   - 무중력 구역(ZERO-G): 중력 이상점이 생겨 적 탄과 내 탄이 그쪽으로 휘어 날아감 (시간으로 정해져서 호스트·게스트가 같음)
   - 선체 거미 기체 (enemy_type 50): 선체 위를 기어 다가오며 사격 / 우주 요격기 (51): 위에서 내리꽂듯 날아와 쏘고 빠짐
   - 선체 파편 (52): 빙글빙글 돌며 날아오는 장갑판 (쏴서 부수거나 피함) / 선체 포탑 (53): 해치에서 솟아 연사
   - 중간 보스 GRAVITON (55): 중력 제어 위성. 중력 우물(탄이 휘는 고리 탄막) / 파편 던지기(닿는 순간 검으로 받아치면 되돌아가 보스에 맞음) / 나선 탄
   - 최종 보스 ORBIT BREAKER (56): 선체를 붙잡고 콜로니를 지구 쪽으로 밀고 있는 거대 기체. 주포 빔(경고 줄) / 등 미사일 / 장갑판 투척(받아치기) / 주먹 내려치기
     체력 50% 아래: 추진기 폭주(THRUSTER OVERLOAD) - 지구가 빠르게 커지고 계속 무중력, 가슴 노심 노출
   - (멀티) 보스 상태(던진 파편 포함)는 호스트 -> 게스트. 받아치기는 각자 화면에서, 게스트가 되돌린 파편 피해는 호스트로 전달('s8h') */
(function(){
    if(window.__gdStage08Loaded)return;window.__gdStage08Loaded=true;
    var K=window.GDS3Kit;if(!K||!window.GDCity||!GDCity.drawOrbit)return;
    var ST=8;
    function W(){return theCanvas.clientWidth;}function H(){return theCanvas.clientHeight;}
    function snd(s){try{s.currentTime=0;s.play();}catch(e){}}
    function fx(){return window.GDFx||null;}
    var rnd=K.rnd;
    function V(){return window.__gdOrbitView||null;}
    function TR(){var v=V();return v?v.travel:0;}
    function at(z,x,y){var v=V();if(v)return v.at(z,x,y);var w=W(),h=H(),f=w*.6;return{x:w/2+(x||0)*2/z*f,y:h/4+(1.15-(y==null?.5:y)*3)/z*f,s:f/z,rot:0};}
    function setR(e,x,y,w,h,life){e.gdRect={x:x,y:y,w:w,h:h};e.enemyx=x;e.enemyy=y;e.enemyw=w;e.enemyh=h;if(life!=null)e.enemy_life=life;}
    function hideR(e){e.gdRect=null;e.enemyx=-9999;e.enemyy=-9999;e.enemyw=1;e.enemyh=1;}
    function kill(e){e.enemyy=null;e.gdRect=null;e.gdSentry=null;e.gdNat=null;}
    function touching(x,y,r){var pc=playerCenter();return Math.abs(pc.x-x)<playerWidth*.28+r&&Math.abs(pc.y-y)<playerHeight*.28+r;}
    function hurt(e,extra){if(!K.canHitPlayer())return;var lb=player_life;hitPlayerBy(e);if(player_life===lb&&player_life>1)player_life--;for(var q=0;q<(extra||0)&&player_life>1;q++)player_life--;}
    function guest(){return !!(window.GDNet&&GDNet.active&&!GDNet.isHost&&GDNet.connected);}
    var LH=new WeakMap();function lhit(o,k){if(!o||typeof o!=='object')return false;var m=LH.get(o);if(!m){m={};LH.set(o,m);}if(m[k])return false;m[k]=1;return true;}
    function once(b,k){return lhit(b,'o_'+k);}
    function fA(z){return Math.max(0,Math.min(1,(32-z)/12));}
    function ease(k){k=Math.max(0,Math.min(1,k));return k*k*(3-2*k);}
    function lerp(a,b,k){return a+(b-a)*k;}
    function wrapA(a){while(a>Math.PI)a-=6.2832;while(a<-Math.PI)a+=6.2832;return a;}
    var PAL={o:'150,200,255',m:'90,150,255',c:'235,245,255',acc:'255,120,60',bits:['#3a3e46','#5a5e66','#8a8e98','#1c1e22','#d0a040'],glow:'140,190,255',flash:'220,235,255'};
    var LOC={};

    // ---------- 곡 / 우주 소리 ----------
    window.gdStageScenes=window.gdStageScenes||{};window.gdStageScenes[ST]=GDCity.drawOrbit;
    window.gdStageTracks=window.gdStageTracks||{};window.gdStageTracks[ST]=function(){if(!window.__orbitTrack)window.__orbitTrack=GDMusic.track('orbit',{volume:.6});return window.__orbitTrack;};
    setTimeout(function(){try{if(gdStage>=7&&!window.__orbitTrack)window.__orbitTrack=GDMusic.track('orbit',{volume:.6});}catch(e){}},6000);
    var AC=null,AOUT=null,TOUCH=('ontouchstart' in window)||(navigator.maxTouchPoints>0);
    function actx(){if(AC)return AC;var E=window.GDAudio&&GDAudio._sfx&&GDAudio._sfx();if(E){AC=E.ctx;AOUT=E.out;}else{AC=new (window.AudioContext||window.webkitAudioContext)();AOUT=AC.destination;}return AC;}
    function nBuf(ac,dur){var b=ac.createBuffer(1,Math.ceil(ac.sampleRate*dur),ac.sampleRate),d=b.getChannelData(0);for(var i=0;i<d.length;i++)d[i]=Math.random()*2-1;return b;}
    var AMB=null;
    function ambStart(){   //선체를 타고 울리는 낮은 진동 + 멀리서 새는 공기 소리
        if(AMB)return;
        try{var ac=actx();if(ac.state==='suspended')ac.resume();var t0=ac.currentTime,g=ac.createGain();g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(TOUCH?.05:.07,t0+3);g.connect(AOUT);
            var ns=ac.createBufferSource();ns.buffer=nBuf(ac,2);ns.loop=true;var hp=ac.createBiquadFilter();hp.type='bandpass';hp.frequency.value=TOUCH?1600:1100;hp.Q.value=.5;var ng=ac.createGain();ng.gain.value=.25;ns.connect(hp);hp.connect(ng);ng.connect(g);ns.start(t0);
            var o=ac.createOscillator(),og=ac.createGain();o.type='sine';o.frequency.value=TOUCH?80:42;og.gain.value=.7;o.connect(og);og.connect(g);o.start(t0);
            AMB={g:g,ns:ns,o:o};}catch(err){AMB=null;}
    }
    function ambStop(){if(!AMB)return;var s=AMB;AMB=null;try{var t=AC.currentTime;s.g.gain.cancelScheduledValues(t);s.g.gain.setTargetAtTime(0,t,.3);setTimeout(function(){try{s.ns.stop();s.o.stop();}catch(e){}},1500);}catch(err){}}
    function boom(v){try{var ac=actx(),t0=ac.currentTime,o=ac.createOscillator(),g=ac.createGain();o.type='sine';o.frequency.setValueAtTime(90,t0);o.frequency.exponentialRampToValueAtTime(28,t0+.6);g.gain.setValueAtTime(v,t0);g.gain.exponentialRampToValueAtTime(.001,t0+.8);o.connect(g);g.connect(AOUT);o.start(t0);o.stop(t0+.85);
        var ns=ac.createBufferSource();ns.buffer=nBuf(ac,.6);var lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=700;var ng=ac.createGain();ng.gain.setValueAtTime(v*.8,t0);ng.gain.exponentialRampToValueAtTime(.001,t0+.55);ns.connect(lp);lp.connect(ng);ng.connect(AOUT);ns.start(t0);}catch(err){}}
    function warp(v){try{var ac=actx(),t0=ac.currentTime,o=ac.createOscillator(),g=ac.createGain();o.type='triangle';o.frequency.setValueAtTime(220,t0);o.frequency.exponentialRampToValueAtTime(60,t0+1.2);g.gain.setValueAtTime(0,t0);g.gain.linearRampToValueAtTime(v,t0+.2);g.gain.exponentialRampToValueAtTime(.001,t0+1.3);o.connect(g);g.connect(AOUT);o.start(t0);o.stop(t0+1.35);}catch(err){}}

    // ---------- 상태 ----------
    var mid=null,boss=null,s8Win=null,s8After=0,s8MidDone=false,s8LastTime=-1,GQ=null,JOLT=0;
    var nextCrawl=0,nextRaid=0,nextJunk=0,nextTur=0,nextBreach=0,MID_AT=3700;
    function s8Reset(){mid=null;boss=null;s8Win=null;s8After=0;s8MidDone=false;GQ=null;JOLT=0;nextCrawl=0;nextRaid=0;nextJunk=0;nextTur=0;nextBreach=0;LOC={};}
    function mk(type,d){var e=foeMakeEnemy(type);if(!e)return null;e.gdSquad6=false;e.gdNat=d;e.gdSentry=d;e.enemyx=0;e.enemyy=0;e.enemyw=10;e.enemyh=10;e.enemy_life=d.life;return e;}
    function count(t){return enemy_array.filter(function(q){return q&&q.enemy_type==t&&q.enemyy!=null;}).length;}
    function dieMinor(e,d,score){if(d.boom)return;d.boom=1;hideR(e);gameScore=parseInt(gameScore)+score;if(!guest()&&Math.random()<.16&&fx()){var r=e.__lastP;if(r)fx().dropCapsule(r.x,r.y);}}
    function boomTick(e,d,p,s,big){
        if(lhit(d,'boom')){K.pop(p.x,p.y,s*(big?2.2:1.3),PAL,big);K.bits(p.x,p.y,big?16:8,s*.04,PAL,big?12:9);try{explosion_sound.currentTime=0;explosion_sound.play();}catch(err){}if(big)boom(.2);}
        d.boom++;if(d.boom>24){kill(e);}
    }

    // ---------- 무중력 구역 (시간으로 정해짐 -> 호스트·게스트 같음) ----------
    function zeroG(){
        if(gdStage!==ST||status!=2)return null;
        if(boss&&boss.over&&!boss.dying)return{x:.5+Math.sin(gameTime*.006)*.25,y:.42,k:1,t:gameTime};
        if(mid||boss||s8Win)return mid&&mid.well?mid.well:null;
        var cyc=gameTime%1800;if(gameTime<700||cyc<1000||cyc>1600)return null;
        var u=(cyc-1000)/600;return{x:.5+Math.sin(gameTime*.004+Math.floor(gameTime/1800))*.3,y:.35+Math.sin(gameTime*.003)*.08,k:Math.min(1,Math.min(u,1-u)*8),t:cyc-1000};
    }
    function bendShots(z){   //적 탄(나이 90 프레임까지)과 내 탄을 이상점 쪽으로 휘게
        var gx=z.x*W(),gy=z.y*H(),i,b,d;
        for(i=0;i<eBullets.length;i++){b=eBullets[i];if(!b||b.t>90)continue;d=Math.hypot(gx-b.x,gy-b.y);if(d<50)continue;b.a+=wrapA(Math.atan2(gy-b.y,gx-b.x)-b.a)*Math.min(.03,10/d)*z.k;}
        if(typeof gunShots!=='undefined'&&!(mid||boss))for(i=0;i<gunShots.length;i++){b=gunShots[i];d=Math.hypot(gx-b.x,gy-b.y);if(d<40)continue;var sp=Math.hypot(b.vx,b.vy),a=Math.atan2(b.vy,b.vx);a+=wrapA(Math.atan2(gy-b.y,gx-b.x)-a)*Math.min(.02,6/d)*z.k;b.vx=Math.cos(a)*sp;b.vy=Math.sin(a)*sp;}
    }
    function drawWell(z){   //이상점: 휘어 도는 고리 + 빨려 드는 빛 줄기
        var c=Context,gx=z.x*W(),gy=z.y*H(),R=70+10*Math.sin(gameTime*.1),a=.55*z.k;if(a<=.02)return;
        c.save();c.globalCompositeOperation='lighter';c.translate(gx,gy);
        var g=c.createRadialGradient(0,0,0,0,0,R*1.6);g.addColorStop(0,'rgba(170,120,255,'+(a*.7).toFixed(3)+')');g.addColorStop(.4,'rgba(90,120,255,'+(a*.25).toFixed(3)+')');g.addColorStop(1,'rgba(60,80,255,0)');c.fillStyle=g;c.fillRect(-R*1.6,-R*1.6,R*3.2,R*3.2);
        c.lineWidth=2;for(var i=0;i<3;i++){c.strokeStyle='rgba(190,170,255,'+(a*(.8-i*.2)).toFixed(3)+')';c.beginPath();var r=R*(.5+i*.35),off=gameTime*(.05+i*.02);c.arc(0,0,r,off,off+4.2);c.stroke();}
        c.strokeStyle='rgba(220,210,255,'+(a*.6).toFixed(3)+')';c.lineWidth=1.5;for(i=0;i<8;i++){var aa=i*.785+gameTime*.03,r0=R*(1.6-((gameTime*.02+i*.3)%1)*1.2);c.beginPath();c.moveTo(Math.cos(aa)*r0,Math.sin(aa)*r0);c.lineTo(Math.cos(aa+.25)*r0*.8,Math.sin(aa+.25)*r0*.8);c.stroke();}
        c.restore();
    }

    // ---------- 선체 거미 기체 ----------
    function crawlStart(){mk(50,{kind:'crawl',wz:TR()+26,x:rnd(-.8,.8),t:0,life:5,ph:Math.random()*6,dir:Math.random()<.5?1:-1});}
    function crawlUpdate(e){
        var d=e.gdNat,c=Context;d.t++;if(!d.boom){d.wz-=.035;d.x+=d.dir*.006;if(Math.abs(d.x)>1)d.dir*=-1;}
        var z=d.wz-TR();if(z<.9){kill(e);return;}
        var p=at(z,d.x,0),s=p.s*.22;e.__lastP=p;
        if(d.boom){boomTick(e,d,{x:p.x,y:p.y-s*.4},s,false);return;}
        c.save();c.globalAlpha=fA(z);drawCrawler(c,p.x,p.y,s,d);c.restore();
        if(z>2&&z<14&&(d.t+Math.floor(d.ph*10))%80===0){var pc=playerCenter(),a=Math.atan2(pc.y-(p.y-s*.6),pc.x-p.x);eShoot(e,p.x,p.y-s*.6,a,3.8,'aim');eShoot(e,p.x,p.y-s*.6,a+.18,3.6,'aim');burst(p.x,p.y-s*.6,'255,120,90',4);}
        if(z<1.6&&touching(p.x,p.y-s*.4,s*.6)&&lhit(d,'hit'))hurt(e,0);
        setR(e,p.x-s*.9,p.y-s*.9,s*1.8,s*.9,d.life);
    }
    function drawCrawler(c,x,y,s,d){   //선체에 달라붙어 기는 여섯 다리 기체: 납작한 장갑 몸통 + 붉은 센서 3개
        c.save();c.translate(x,y);c.strokeStyle='#22252b';c.lineWidth=Math.max(1,s*.08);c.lineCap='round';
        for(var i=0;i<6;i++){var sd=i<3?-1:1,k=i%3,ph=Math.sin(d.t*.35+i*2.1)*.15,kx=sd*s*(.55+k*.15),ky=-s*.55+ph*s,fx2=sd*s*(.95+k*.12),fy=0;c.beginPath();c.moveTo(sd*s*.3,-s*.4+(k-1)*s*.05);c.lineTo(kx,ky);c.lineTo(fx2,fy);c.stroke();}
        var g=c.createLinearGradient(0,-s*.7,0,-s*.2);g.addColorStop(0,'#6a6e78');g.addColorStop(1,'#2a2c32');c.fillStyle=g;c.beginPath();c.moveTo(-s*.5,-s*.3);c.lineTo(-s*.38,-s*.62);c.lineTo(s*.38,-s*.62);c.lineTo(s*.5,-s*.3);c.lineTo(s*.3,-s*.2);c.lineTo(-s*.3,-s*.2);c.closePath();c.fill();
        c.fillStyle='#d0a040';c.fillRect(-s*.38,-s*.34,s*.76,s*.05);
        c.globalCompositeOperation='lighter';var fl=.6+.4*Math.sin(d.t*.3);for(i=-1;i<=1;i++){c.fillStyle='rgba(255,50,30,'+fl.toFixed(3)+')';c.beginPath();c.arc(i*s*.14,-s*.47,s*.045,0,6.2832);c.fill();}
        c.restore();
    }
    // ---------- 우주 요격기 ----------
    function raidWave(){var n=3+Math.floor(Math.random()*3),bx=rnd(-.6,.6),sd=Math.random()<.5?1:-1;for(var i=0;i<n;i++)mk(51,{kind:'raid',wz:TR()+22+i*1.4,x:bx+(i-(n-1)/2)*.25,y:1.5,t:-i*10,life:3,sd:sd,ph:Math.random()*6});popText.push({x:W()/2,y:H()*.24,text:'INTERCEPTORS!',t:0,col:'#8fd0ff'});}
    function raidUpdate(e){
        var d=e.gdNat,c=Context;d.t++;
        if(!d.boom&&d.t>0){var z0=d.wz-TR();if(z0>5){d.wz-=.09;d.y=Math.max(.35,d.y-.006);}else{d.x+=d.sd*.025;d.y+=.012;d.wz+=.03;}}
        var z=d.wz-TR();if(z<.8||Math.abs(d.x)>3||d.y>2.4){kill(e);return;}
        var p=at(z,d.x,d.y),s=p.s*.2;e.__lastP=p;
        if(d.boom){boomTick(e,d,p,s,false);return;}
        c.save();c.globalAlpha=fA(z);drawRaider(c,p.x,p.y,s,d);c.restore();
        if(z<12&&z>4&&d.t%50===10){var pc=playerCenter(),a=Math.atan2(pc.y-p.y,pc.x-p.x);eShoot(e,p.x,p.y,a,4.6,'aim');}
        setR(e,p.x-s,p.y-s*.5,s*2,s,d.life);
    }
    function drawRaider(c,x,y,s,d){   //우주 요격기: 앞으로 뾰족한 화살촉 몸체 + 양 날개 끝 포 + 뒤쪽 푸른 추진 불꽃
        c.save();c.translate(x,y);c.rotate(d.sd*(d.wz-TR()<5?.4:0));
        c.globalCompositeOperation='lighter';var fl=.7+.3*Math.sin(d.t*.9),g=c.createRadialGradient(0,-s*.5,0,0,-s*.5,s*.7);g.addColorStop(0,'rgba(150,200,255,'+fl.toFixed(3)+')');g.addColorStop(1,'rgba(80,140,255,0)');c.fillStyle=g;c.fillRect(-s*.7,-s*1.2,s*1.4,s*1.4);c.globalCompositeOperation='source-over';
        var bg=c.createLinearGradient(-s,0,s,0);bg.addColorStop(0,'#3a3e46');bg.addColorStop(.5,'#7a7e88');bg.addColorStop(1,'#2a2c32');c.fillStyle=bg;
        c.beginPath();c.moveTo(0,s*.6);c.lineTo(s*.25,-s*.1);c.lineTo(s,-s*.3);c.lineTo(s*.9,-s*.45);c.lineTo(s*.2,-s*.4);c.lineTo(0,-s*.55);c.lineTo(-s*.2,-s*.4);c.lineTo(-s*.9,-s*.45);c.lineTo(-s,-s*.3);c.lineTo(-s*.25,-s*.1);c.closePath();c.fill();
        c.fillStyle='#c83a2a';c.fillRect(-s*.9,-s*.44,s*.15,s*.08);c.fillRect(s*.75,-s*.44,s*.15,s*.08);
        c.fillStyle='rgba(255,80,50,.9)';c.fillRect(-s*.07,-s*.05,s*.14,s*.18);
        c.restore();
    }
    // ---------- 선체 파편 ----------
    function junkStart(x){mk(52,{kind:'junk',wz:TR()+24,x:x==null?rnd(-.9,.9):x,y:rnd(.3,.9),t:0,life:8,r:Math.random()*6,vr:rnd(-.08,.08),sz:rnd(.8,1.2),dx:rnd(-.004,.004)});}
    function junkUpdate(e){
        var d=e.gdNat,c=Context;d.t++;if(!d.boom){d.wz-=.07;d.r+=d.vr;d.x+=d.dx;}
        var z=d.wz-TR();if(z<.6){kill(e);return;}
        var p=at(z,d.x,d.y),s=p.s*.3*d.sz;e.__lastP=p;
        if(d.boom){boomTick(e,d,p,s*.6,false);return;}
        c.save();c.globalAlpha=fA(z);c.translate(p.x,p.y);c.rotate(d.r);
        var g=c.createLinearGradient(-s,-s,s,s);g.addColorStop(0,'#8a8e96');g.addColorStop(1,'#2e3036');c.fillStyle=g;c.beginPath();c.moveTo(-s,-s*.5);c.lineTo(s*.6,-s*.8);c.lineTo(s,s*.2);c.lineTo(s*.1,s*.7);c.lineTo(-s*.8,s*.5);c.closePath();c.fill();
        c.strokeStyle='#1a1b1f';c.lineWidth=Math.max(1,s*.05);c.beginPath();c.moveTo(-s*.5,-s*.2);c.lineTo(s*.5,-s*.4);c.moveTo(-s*.4,s*.2);c.lineTo(s*.6,0);c.stroke();
        c.fillStyle='#d0a040';c.fillRect(-s*.7,s*.25,s*.5,s*.1);
        c.restore();
        if(z<1.5&&touching(p.x,p.y,s*.7)&&lhit(d,'hit')){hurt(e,0);burst(p.x,p.y,'200,220,255',12);}
        setR(e,p.x-s*.8,p.y-s*.8,s*1.6,s*1.6,d.life);
    }
    // ---------- 선체 포탑 ----------
    function turStart(){mk(53,{kind:'tur',wz:TR()+28,x:(Math.random()<.5?-1:1)*rnd(.4,.9),t:0,life:12,up:0});}
    function turUpdate(e){
        var d=e.gdNat,c=Context;d.t++;var z=d.wz-TR();if(z<1){kill(e);return;}
        if(z<20)d.up=Math.min(1,d.up+.03);
        var p=at(z,d.x,0),s=p.s*.3;e.__lastP=p;
        if(d.boom){boomTick(e,d,{x:p.x,y:p.y-s*.4},s,true);return;}
        var pc=playerCenter(),aim=Math.atan2(pc.y-(p.y-s*.6),pc.x-p.x);
        c.save();c.globalAlpha=fA(z);c.translate(p.x,p.y);
        c.fillStyle='#14161a';c.beginPath();c.ellipse(0,0,s*.7,s*.16,0,0,6.2832);c.fill();
        var h=s*.6*ease(d.up);c.fillStyle='#4a4e56';c.fillRect(-s*.18,-h,s*.36,h);
        c.save();c.translate(0,-h);c.rotate(aim+Math.PI/2);c.fillStyle='#24262c';c.fillRect(-s*.12,-s*.65,s*.08,s*.5);c.fillRect(s*.04,-s*.65,s*.08,s*.5);c.restore();
        var dg=c.createLinearGradient(-s*.4,-h-s*.3,s*.4,-h);dg.addColorStop(0,'#8a8e98');dg.addColorStop(1,'#363a42');c.fillStyle=dg;c.beginPath();c.arc(0,-h,s*.36,Math.PI,0);c.closePath();c.fill();
        c.fillStyle='rgba(255,60,40,'+(.5+.5*Math.sin(d.t*.3)).toFixed(3)+')';c.fillRect(-s*.06,-h-s*.22,s*.12,s*.06);
        c.restore();
        if(d.up>=1&&z>2.5&&z<16&&d.t%80<15&&d.t%5===0){eShoot(e,p.x,p.y-h,aim+rnd(-.08,.08),4.2,'aim');burst(p.x,p.y-h,'255,150,90',3);}
        setR(e,p.x-s*.4,p.y-h-s*.4,s*.8,h+s*.4,d.life);
    }
    function minorDamage8(e,dmg){
        var d=e.gdNat;if(!d||d.boom)return;d.life-=dmg;e.enemy_life=d.life;
        var r=e.gdRect;if(r)burst(r.x+r.w/2,r.y+r.h/2,'200,220,255',3);
        if(d.life<=0)dieMinor(e,d,d.kind==='tur'?500:(d.kind==='junk'?120:150));
    }
    function breach(){   //선체 파열: 화면이 크게 기울고 흔들리며 파편이 쏟아짐
        popText.push({x:W()/2,y:H()*.26,text:'HULL BREACH!',t:0,col:'#ff6a4a'});boom(.25);JOLT=(Math.random()<.5?-1:1)*.16;shakeUntil=Math.max(shakeUntil||0,gameTime+30);
        if(!guest()){for(var i=0;i<4;i++)junkStart(rnd(-1,1));}
    }

    // ---------- 던지는 파편 (받아치기) - 보스 객체 안 배열 ch 에 담겨 호스트 -> 게스트로 전달 ----------
    var CHID=1;
    function chThrow(b,x0,y0,dur,sz){var pc=playerCenter();b.ch=b.ch||[];b.ch.push({id:(b.cyc||0)*100+(CHID++%100),x0:x0,y0:y0,x:x0,y:y0,tx:pc.x+rnd(-30,30),ty:pc.y,t:0,dur:dur||50,sz:sz||1,r:Math.random()*6,vr:rnd(-.15,.15),st:0});}
    function bossDmg(who,a){if(guest()){try{GDNet.send({t:'s8h',w:who,d:a});}catch(err){}return;}var b=who==='m'?mid:boss;if(!b||b.dying)return;b.life-=a;b.hit=6;if(b.life<=0){b.life=0;b.dying=1;}}
    try{if(window.GDNet&&GDNet.on)GDNet.on('s8h',function(m){if(!guest()&&m&&m.d>0&&m.d<=600)bossDmg(m.w,m.d);});}catch(err){}
    function chUpdate(b,who,c){
        if(!b.ch||!b.ch.length)return;var pc=playerCenter(),bp=b.cp||{x:W()/2,y:H()*.3};
        for(var i=b.ch.length-1;i>=0;i--){var q=b.ch[i];q.t++;q.r+=q.vr;
            if(q.st===0){var k=Math.min(1,q.t/q.dur),e2=k*k;q.x=lerp(q.x0,q.tx,e2);q.y=lerp(q.y0,q.ty,e2);
                if(k>=1){var rr=38*q.sz,near=Math.abs(pc.x-q.x)<rr+playerWidth*.3;
                    if(near&&!LOC['c'+q.id]&&gdParryOK(18,b.e,q.x)){LOC['c'+q.id]=1;gdClash(b.e);q.st=2;q.t=0;q.x0=q.x;q.y0=q.y;popText.push({x:q.x,y:q.y-60,text:'REFLECT!',t:0,col:'#9fe8ff'});}
                    else{q.st=1;q.t=0;if(near&&!LOC['h'+q.id]){LOC['h'+q.id]=1;hurt(b.e,0);burst(pc.x,pc.y,'200,220,255',14);}}}}
            else if(q.st===2){var k2=Math.min(1,q.t/26);q.x=lerp(q.x0,bp.x,k2);q.y=lerp(q.y0,bp.y,k2);if(k2>=1){K.pop(q.x,q.y,50,PAL,true);boom(.18);if(!LOC['r'+q.id]){LOC['r'+q.id]=1;bossDmg(who,450);b.stun=Math.max(b.stun||0,50);}b.ch.splice(i,1);continue;}}
            else if(q.t>16){b.ch.splice(i,1);continue;}
            var s=(q.st===2?(1-q.t/26)*.7+.3:Math.min(1,.25+q.t/q.dur*.9))*42*q.sz,al=q.st===1?Math.max(0,1-q.t/16):1;
            c.save();c.globalAlpha=al;c.translate(q.x,q.y);c.rotate(q.r);
            if(q.st===2){c.globalCompositeOperation='lighter';c.fillStyle='rgba(150,220,255,.35)';c.beginPath();c.arc(0,0,s*1.3,0,6.2832);c.fill();c.globalCompositeOperation='source-over';}
            var g=c.createLinearGradient(-s,-s,s,s);g.addColorStop(0,'#9a9ea8');g.addColorStop(1,'#2e3036');c.fillStyle=g;c.beginPath();c.moveTo(-s,-s*.5);c.lineTo(s*.6,-s*.8);c.lineTo(s,s*.2);c.lineTo(s*.1,s*.7);c.lineTo(-s*.8,s*.5);c.closePath();c.fill();
            c.strokeStyle='rgba(170,140,255,.7)';c.lineWidth=2;c.stroke();
            c.restore();}
    }
    function chNear(b){if(!b||!b.ch)return null;for(var i=0;i<b.ch.length;i++){var q=b.ch[i];if(q.st===0&&q.t>=q.dur-24)return q;}return null;}

    // =================== 중간 보스 GRAVITON ===================
    function midStart(){
        s8MidDone=true;var e=foeMakeEnemy(55);if(!e)return;K.clearMinions(e);eBullets=[];eLasers=[];gdFinalStage=true;
        mid={e:e,t:0,life:11000,maxLife:11000,z:28,x:0,y:.62,ph:'enter',pt:0,atk:null,at:0,hit:0,dying:0,rage:false,stun:0,cyc:0,ch:[],well:null,spin:0};
        e.enemyx=0;e.enemyy=0;e.enemyw=10;e.enemyh=10;e.enemy_life=mid.life;
        popText.push({x:W()/2,y:H()*.2,text:'WARNING!!!  GRAVITON',t:0,col:'#b9a0ff'});
        gdCaption(FEM?'중력 제어 위성이야! 던지는 파편이 닿는 순간 검으로 쳐 내면 되돌아가!':'중력 제어 위성 출현. 던지는 파편은 검으로 받아쳐 되돌려라.');
        snd(window.alam_sound);setTimeout(function(){try{alam_sound.pause();}catch(err){}},2000);warp(.15);
    }
    var MID_ATKS=['well','hurl','spiral','hurl','well','spiral','hurl'];
    function midUpdate(e){
        var b=mid;if(!b||b.e!==e){e.enemyy=null;e.gdRect=null;return;}
        var c=Context,w=W(),h=H(),pc=playerCenter();b.t++;b.pt++;gdEnsureListed(e,false);if(b.hit>0)b.hit--;
        b.spin+=b.atk==='spiral'?.06:.02;
        if(b.dying){midDeath(b,e,c,w,h);return;}
        if(!b.rage&&b.life<b.maxLife*.5){b.rage=true;popText.push({x:w/2,y:h*.3,text:'GRAVITY SURGE',t:0,col:'#c8a0ff'});}
        var R=b.rage?1.3:1;
        if(b.ph==='enter'){var k=Math.min(1,b.t/220);b.z=lerp(28,5.5,ease(k));if(k>=1){b.ph='fight';b.pt=0;}}
        else{
            if(b.stun>0){b.stun--;}
            else if(!b.atk){b.x+=(Math.sin(b.t*.01)*.5-b.x)*.02;if(b.pt>(b.rage?45:65)){b.atk=MID_ATKS[b.cyc++%MID_ATKS.length];b.at=0;b.pt=0;}}
            if(b.atk&&!b.stun)midAttack(b,e,w,h,pc,R);
        }
        var p=at(b.z,b.x,b.y+Math.sin(b.t*.03)*.03),s=p.s*1.45;b.cp={x:p.x,y:p.y};
        drawMid(c,b,p.x,p.y,s);chUpdate(b,'m',c);
        if(b.ph==='enter'&&b.t<120)hideR(e);else setR(e,p.x-s*.9,p.y-s*.6,s*1.8,s*1.2,b.life);
        GQ=[b,'GRAVITON','#2a1a5a','#b9a0ff'];
    }
    function midAttack(b,e,w,h,pc,R){
        b.at++;var o=b.cp||{x:w/2,y:h*.3};
        if(b.atk==='well'){   //중력 우물을 만들고 고리 탄막 -> 탄이 우물 쪽으로 휘어 들어감
            if(b.at===1){b.well={x:rnd(.25,.75),y:rnd(.45,.6),k:0,t:0};popText.push({x:w/2,y:h*.3,text:'GRAVITY WELL!',t:0,col:'#c8a0ff'});warp(.18);}
            if(b.well){b.well.t++;b.well.k=Math.min(1,b.well.t/30);if(b.at>200)b.well.k=Math.max(0,1-(b.at-200)/30);}
            if(b.at>30&&b.at<180&&b.at%Math.round(30/R)===0){var n=b.rage?14:11,off=b.at*.07;for(var i=0;i<n;i++)eShoot(e,o.x,o.y,off+i*6.2832/n,2.6,'aim');burst(o.x,o.y,'190,160,255',6);}
            if(b.at>230){b.atk=null;b.well=null;b.pt=0;}
        }else if(b.atk==='hurl'){   //견인 빔으로 선체 조각을 뜯어 던짐 (2~3개)
            var n2=b.rage?3:2;if(b.at===1)popText.push({x:w/2,y:h*.3,text:'DEBRIS THROW!',t:0,col:'#9fd0ff'});
            if(b.at%40===20&&b.at<20+n2*40){chThrow(b,o.x+rnd(-60,60),o.y+20,b.rage?44:52,rnd(.9,1.2));warp(.08);}
            if(b.at>n2*40+90){b.atk=null;b.pt=0;}
        }else if(b.atk==='spiral'){   //회전하며 나선 탄
            if(b.at>15&&b.at<140&&b.at%Math.round(6/R)===0){for(var j=0;j<3;j++)eShoot(e,o.x,o.y,b.spin*3+j*2.094,3.2,'aim');if(b.at%18===0)gdEnemySfx('aim');}
            if(b.at>160){b.atk=null;b.pt=0;}
        }
    }
    function drawMid(c,b,x,y,s){   //GRAVITON: 기울어진 거대한 고리(마디 6개가 돌아감) + 보랏빛 중력핵 + 위아래 안정 날개
        var al=b.dying?Math.max(0,1-(b.dying-110)/40):Math.min(1,fA(b.z)+.2);if(al<=0)return;
        c.save();c.globalAlpha=al;c.translate(x,y);
        var tilt=.35,i,a;
        //뒤쪽 고리 절반
        c.strokeStyle='#2a2c34';c.lineWidth=s*.12;c.beginPath();c.ellipse(0,0,s*1.05,s*1.05*tilt,0,Math.PI,6.2832);c.stroke();
        //안정 날개
        c.fillStyle='#3e424c';c.beginPath();c.moveTo(-s*.18,-s*.2);c.lineTo(0,-s*.85);c.lineTo(s*.18,-s*.2);c.closePath();c.fill();c.beginPath();c.moveTo(-s*.18,s*.2);c.lineTo(0,s*.75);c.lineTo(s*.18,s*.2);c.closePath();c.fill();
        c.strokeStyle='rgba(180,150,255,.6)';c.lineWidth=Math.max(1,s*.02);c.beginPath();c.moveTo(0,-s*.8);c.lineTo(0,-s*.3);c.moveTo(0,s*.7);c.lineTo(0,s*.3);c.stroke();
        //중력핵
        c.save();c.globalCompositeOperation='lighter';var pl=b.stun>0?.3:.6+.4*Math.sin(b.t*(b.rage?.25:.12)),g=c.createRadialGradient(0,0,0,0,0,s*.7);g.addColorStop(0,'rgba(240,230,255,'+pl.toFixed(3)+')');g.addColorStop(.3,'rgba(170,110,255,'+(pl*.8).toFixed(3)+')');g.addColorStop(1,'rgba(90,60,255,0)');c.fillStyle=g;c.fillRect(-s*.7,-s*.7,s*1.4,s*1.4);c.restore();
        var cg=c.createRadialGradient(-s*.1,-s*.1,0,0,0,s*.3);cg.addColorStop(0,'#5a4e7a');cg.addColorStop(1,'#16121e');c.fillStyle=cg;c.beginPath();c.arc(0,0,s*.3,0,6.2832);c.fill();
        c.save();c.globalCompositeOperation='lighter';c.fillStyle='rgba(200,170,255,'+(pl*.9).toFixed(3)+')';c.beginPath();c.arc(0,0,s*.13,0,6.2832);c.fill();c.restore();
        //앞쪽 고리 절반 + 돌아가는 마디
        c.strokeStyle='#4a4e5a';c.lineWidth=s*.12;c.beginPath();c.ellipse(0,0,s*1.05,s*1.05*tilt,0,0,Math.PI);c.stroke();
        c.strokeStyle='rgba(255,255,255,.12)';c.lineWidth=s*.03;c.beginPath();c.ellipse(0,-s*.03,s*1.05,s*1.05*tilt,0,0,Math.PI);c.stroke();
        for(i=0;i<6;i++){a=b.spin+i*1.047;var px=Math.cos(a)*s*1.05,py=Math.sin(a)*s*1.05*tilt,fr=Math.sin(a)>0;if(!fr)continue;
            c.fillStyle='#6a6e7a';c.fillRect(px-s*.13,py-s*.1,s*.26,s*.2);c.fillStyle='rgba(190,150,255,.9)';c.fillRect(px-s*.05,py-s*.03,s*.1,s*.06);}
        if(b.hit>3){c.globalCompositeOperation='lighter';c.fillStyle='rgba(220,210,255,.15)';c.beginPath();c.arc(0,0,s*.5,0,6.2832);c.fill();}
        if(b.stun>0&&b.t%6<3){c.globalCompositeOperation='lighter';c.strokeStyle='rgba(160,230,255,.8)';c.lineWidth=2;c.beginPath();c.arc(0,0,s*1.2,0,6.2832);c.stroke();}
        c.restore();
    }
    function midDeath(b,e,c,w,h){
        var d=++b.dying;if(once(b,'start')){b.atk=null;b.well=null;b.ch=[];eBullets=[];eLasers=[];popText.push({x:w/2,y:h*.28,text:'GRAVITON DOWN!',t:0,col:'#ffd04a'});}
        var p=at(b.z,b.x,b.y),s=p.s*1.45;b.spin+=.15;
        if(d%6===0)K.pop(p.x+rnd(-s,s),p.y+rnd(-s*.4,s*.4),s*rnd(.25,.5),PAL,false);
        drawMid(c,b,p.x,p.y,s);
        if(d===110){K.flash(p.x,p.y,.8,PAL.flash);K.plasma(p.x,p.y,s*2.2,70,PAL);K.ring(p.x,p.y,s*4,14,'190,160,255',28);K.bits(p.x,p.y,30,s*.06,PAL,14);K.sfx(true);boom(.3);camKick=Math.max(camKick||0,1);gameScore=parseInt(gameScore)+6000;try{if(!guest())gdDropRevive(w/2,h*.4);}catch(err){}}
        if(d>155){e.enemyy=null;e.gdRect=null;mid=null;gdFinalStage=false;if(!guest())s8After=gameTime+200;}
    }

    // =================== 최종 보스 ORBIT BREAKER ===================
    function bossStart(){
        var e=foeMakeEnemy(56);if(!e)return;K.clearMinions(e);eBullets=[];eLasers=[];gdFinalStage=true;
        boss={e:e,t:0,life:17000,maxLife:17000,z:5.2,x:0,ph:'enter',pt:0,atk:null,at:0,hit:0,dying:0,over:false,stun:0,cyc:0,ch:[],beam:null,fist:0,ov:0};
        e.enemyx=0;e.enemyy=0;e.enemyw=10;e.enemyh=10;e.enemy_life=boss.life;
        popText.push({x:W()/2,y:H()*.2,text:'WARNING!!!  ORBIT BREAKER',t:0,col:'#ff7a4a'});
        gdCaption(FEM?'저 거대 기체가 콜로니를 지구 쪽으로 밀고 있어…! 쓰러뜨려야 해!':'선체를 붙잡고 추진 중인 거대 기체 확인. 콜로니를 지구로 밀어붙이고 있다 - 격파하라.');
        snd(window.alam_sound);setTimeout(function(){try{alam_sound.pause();}catch(err){}},2500);boom(.3);
    }
    var B_ATKS=['beam','swarm','plates','fist','swarm','beam','plates'];
    function bGeo(b){var rise=b.ph==='enter'?ease(Math.min(1,b.t/200)):1,p=at(b.z,b.x,0),s=p.s*.95;return{p:p,s:s,bx:p.x,by:p.y+(1-rise)*s*3};}
    function bossUpdate(e){
        var b=boss;if(!b||b.e!==e){e.enemyy=null;e.gdRect=null;return;}
        var c=Context,w=W(),h=H(),pc=playerCenter();b.t++;b.pt++;gdEnsureListed(e,false);if(b.hit>0)b.hit--;
        if(b.dying){bossDeath(b,e,c,w,h);return;}
        if(b.ph==='enter'){if(b.t%25===0){shakeUntil=Math.max(shakeUntil||0,gameTime+10);boom(.1);}if(b.t>=200){b.ph='fight';b.pt=0;}}
        else{
            if(!b.over&&b.life<b.maxLife*.5){b.over=true;b.atk=null;b.beam=null;b.ov=1;popText.push({x:w/2,y:h*.3,text:'THRUSTER OVERLOAD!',t:0,col:'#ff5a3a'});gdCaption(FEM?'추진기가 폭주해! 지구가 빠르게 다가와… 가슴 노심이 열렸어, 지금 집중 사격!':'추진기 폭주. 낙하 가속 - 노출된 노심에 화력을 집중하라.');boom(.3);JOLT=.18;}
            if(b.ov&&b.ov<60)b.ov++;
            if(b.stun>0)b.stun--;
            else if(!b.atk){b.x+=(Math.sin(b.t*.008)*.25-b.x)*.02;if(b.pt>(b.over?45:65)){b.atk=B_ATKS[b.cyc++%B_ATKS.length];b.at=0;b.pt=0;}}
            if(b.atk&&!b.stun)bossAttack(b,e,w,h,pc);
        }
        var g=bGeo(b);b.cp={x:g.bx,y:g.by-g.s*1.45};
        drawBoss(c,b,g);if(b.beam)drawBeam(c,b,g,w,h,pc);chUpdate(b,'b',c);
        if(b.ph==='enter'&&b.t<130)hideR(e);else setR(e,g.bx-g.s*.9,g.by-g.s*2.1,g.s*1.8,g.s*1.6,b.life);
        GQ=[b,'ORBIT BREAKER','#3a1a10','#ff8a4a'];
    }
    function armPos(b,g,sd){var s=g.s,sx=g.bx+sd*s*1.05,sy=g.by-s*1.7;if(sd<0){var lift=b.fist;return{sx:sx,sy:sy,hx:g.bx-s*1.75,hy:g.by-lift*s*1.3};}return{sx:sx,sy:sy,hx:g.bx+s*1.35,hy:g.by-s*1.05};}
    function bossAttack(b,e,w,h,pc){
        b.at++;var g=bGeo(b),s=g.s,sp=b.over?1.3:1;
        if(b.atk==='beam'){   //오른팔 주포: 노리는 세로 줄에 붉은 경고 -> 굵은 빔
            if(b.at===1){var cols=5,ci=Math.max(0,Math.min(cols-1,Math.floor(pc.x/w*cols)));b.beam={ci:ci,n:cols,t:0,id:b.cyc,two:b.over?(ci+2)%cols:-1};popText.push({x:w/2,y:h*.3,text:'MAIN CANNON!',t:0,col:'#ff6a4a'});}
            if(b.beam)b.beam.t++;
            if(b.at===60){boom(.3);shakeUntil=Math.max(shakeUntil||0,gameTime+20);JOLT=(Math.random()<.5?-1:1)*.06;}
            if(b.at>110){b.atk=null;b.beam=null;b.pt=0;}
        }else if(b.atk==='swarm'){   //등 뒤 발사관에서 유도 미사일
            if(b.at===1)popText.push({x:w/2,y:h*.3,text:'MISSILE SWARM!',t:0,col:'#ffb04a'});
            if(b.at>15&&b.at<15+(b.over?60:44)&&b.at%6===0){var sd=(b.at/6)%2?1:-1,mx=g.bx+sd*s*.7,my=g.by-s*2.15;eShoot(e,mx,my,-Math.PI/2+sd*.8+rnd(-.3,.3),3*sp,'homing');burst(mx,my,'255,190,120',5);if(b.at%12===0)gdEnemySfx('homing');}
            if(b.at>100){b.atk=null;b.pt=0;}
        }else if(b.atk==='plates'){   //왼손으로 선체 장갑판을 뜯어 던짐 (닿는 순간 받아치기)
            var n=b.over?4:3;if(b.at===1)popText.push({x:w/2,y:h*.3,text:'HULL PLATE THROW!',t:0,col:'#9fd0ff'});
            if(b.at<30)b.fist=Math.min(1,b.at/25);
            if(b.at%32===30&&b.at<30+n*32){var a=armPos(b,g,-1);chThrow(b,a.hx,a.hy,b.over?40:48,rnd(1.1,1.4));boom(.08);}
            if(b.at>30+n*32)b.fist=Math.max(0,b.fist-.05);
            if(b.at>n*32+100){b.atk=null;b.fist=0;b.pt=0;}
        }else if(b.atk==='fist'){   //왼손을 치켜들었다 선체를 내려침 -> 화면 기울고 충격파 고리 탄
            if(b.at===1)popText.push({x:w/2,y:h*.3,text:'HULL SMASH!',t:0,col:'#ff7a4a'});
            if(b.at<45)b.fist=Math.min(1,b.at/40);else b.fist=Math.max(0,1-(b.at-45)/6);
            if(b.at===51){var a2=armPos(b,g,-1);boom(.35);shakeUntil=Math.max(shakeUntil||0,gameTime+26);camKick=Math.max(camKick||0,.8);JOLT=-.14;K.ring(a2.hx,a2.hy,s*3,10,'200,220,255',22);burst(a2.hx,a2.hy,'220,230,255',24);
                var nn=b.over?20:16;for(var i=0;i<nn;i++){var an=Math.PI*.05+i*(Math.PI*.9)/(nn-1);eShoot(e,a2.hx,a2.hy,an,2.7*sp,'aim');}
                if(!guest())for(var q=0;q<2;q++)junkStart(rnd(-.8,.8));}
            if(b.at>100){b.atk=null;b.pt=0;}
        }
    }
    function drawBeam(c,b,g,w,h,pc){
        var B=b.beam,cw=w/B.n,list=[B.ci];if(B.two>=0)list.push(B.two);
        var arm=armPos(b,g,1);
        c.save();c.globalCompositeOperation='lighter';
        list.forEach(function(ci){var x0=ci*cw,cx=x0+cw/2;
            if(B.t<60){c.fillStyle='rgba(255,50,30,'+((B.t%10<5?.2:.07)+B.t/60*.12).toFixed(3)+')';c.fillRect(x0,0,cw,h);c.strokeStyle='rgba(255,90,60,.6)';c.lineWidth=2;c.strokeRect(x0+2,0,cw-4,h);
                var cr=8+B.t*.4,cg=c.createRadialGradient(arm.hx,arm.hy,0,arm.hx,arm.hy,cr);cg.addColorStop(0,'rgba(255,230,200,.9)');cg.addColorStop(1,'rgba(255,90,40,0)');c.fillStyle=cg;c.fillRect(arm.hx-cr,arm.hy-cr,cr*2,cr*2);}
            else if(B.t<100){var k=(B.t-60)/40,wd=cw*(.42+.12*Math.sin(B.t*.7))*(1-k*.4);
                var gr=c.createLinearGradient(cx-wd,0,cx+wd,0);gr.addColorStop(0,'rgba(255,80,30,0)');gr.addColorStop(.3,'rgba(255,140,70,.7)');gr.addColorStop(.5,'rgba(255,245,230,.98)');gr.addColorStop(.7,'rgba(255,140,70,.7)');gr.addColorStop(1,'rgba(255,80,30,0)');
                c.fillStyle=gr;c.beginPath();c.moveTo(arm.hx-12,arm.hy);c.lineTo(arm.hx+12,arm.hy);c.lineTo(cx+wd,h);c.lineTo(cx-wd,h);c.closePath();c.fill();
                if(B.t%3===0)burst(cx+rnd(-wd*.5,wd*.5),h*rnd(.4,.95),'255,190,120',2);
                if(pc.x>x0&&pc.x<x0+cw&&K.canHitPlayer()&&!LOC['bm'+B.id+'_'+ci]){LOC['bm'+B.id+'_'+ci]=1;hurt(b.e,1);popText.push({x:pc.x,y:pc.y-70,text:'BURN!',t:0,col:'#ff6a3a'});}}
        });
        c.restore();
    }
    function mg(c,x0,y0,x1,y1,a,b2){var g=c.createLinearGradient(x0,y0,x1,y1);g.addColorStop(0,a);g.addColorStop(1,b2);return g;}
    function poly(c,P){c.beginPath();c.moveTo(P[0],P[1]);for(var i=2;i<P.length;i+=2)c.lineTo(P[i],P[i+1]);c.closePath();}
    function drawBoss(c,b,g){   //ORBIT BREAKER: 선체에 웅크려 붙은 거대 기체. 무릎 꿇은 다리 + 넓은 흉갑 + 등 뒤 대형 추진기 2기(불꽃) + 왼손은 선체를 움켜쥠, 오른팔은 장포신 주포
        var x=g.bx,y=g.by,s=g.s,al=b.dying?Math.max(0,1-(b.dying-160)/40):1;if(al<=0)return;
        c.save();c.globalAlpha=al;c.lineJoin='round';
        var LN='rgba(8,9,12,.8)',HL='rgba(220,235,255,.18)',AC='#c8661e',over=b.over,i;
        //등 추진기 + 불꽃 (몸 뒤)
        [-1,1].forEach(function(sd){var tx=x+sd*s*.75,ty=y-s*2.0;c.fillStyle=mg(c,tx-s*.3,ty,tx+s*.3,ty,'#2a2d34','#4c505a');poly(c,[tx-s*.28,ty+s*.5,tx-s*.34,ty-s*.5,tx+s*.34,ty-s*.5,tx+s*.28,ty+s*.5]);c.fill();c.strokeStyle=LN;c.lineWidth=Math.max(1,s*.02);c.stroke();
            c.fillStyle='#121318';c.beginPath();c.ellipse(tx,ty-s*.5,s*.3,s*.1,0,0,6.2832);c.fill();
            c.save();c.globalCompositeOperation='lighter';var fl=(over?1.6:1)*(.8+.2*Math.sin(b.t*.8+sd)),L=s*(.9+.4*fl),fg=c.createLinearGradient(tx,ty-s*.5,tx,ty-s*.5-L);fg.addColorStop(0,'rgba(230,240,255,.95)');fg.addColorStop(.3,over?'rgba(255,160,80,.8)':'rgba(120,170,255,.75)');fg.addColorStop(1,'rgba(80,120,255,0)');c.fillStyle=fg;c.beginPath();c.moveTo(tx-s*.26,ty-s*.5);c.lineTo(tx+s*.26,ty-s*.5);c.lineTo(tx+s*.08,ty-s*.5-L);c.lineTo(tx-s*.08,ty-s*.5-L);c.closePath();c.fill();c.restore();});
        //무릎 꿇은 다리
        c.fillStyle=mg(c,x-s,y-s*.6,x+s,y,'#3a3e46','#1a1c22');poly(c,[x-s*.95,y,x-s*.7,y-s*.55,x-s*.25,y-s*.5,x-s*.3,y]);c.fill();poly(c,[x+s*.3,y,x+s*.25,y-s*.5,x+s*.7,y-s*.55,x+s*.95,y]);c.fill();
        c.fillStyle='#5a5e68';c.beginPath();c.arc(x-s*.62,y-s*.55,s*.14,0,6.2832);c.arc(x+s*.62,y-s*.55,s*.14,0,6.2832);c.fill();   //무릎 관절
        //몸통 (흉갑)
        var T=[x-s*.55,y-s*.5,x+s*.55,y-s*.5,x+s*.95,y-s*1.5,x+s*.75,y-s*2.0,x-s*.75,y-s*2.0,x-s*.95,y-s*1.5];
        c.fillStyle=mg(c,x-s,y-s*2,x+s*.6,y-s*.5,'#6a6e7a','#20222a');poly(c,T);c.fill();c.strokeStyle=LN;c.lineWidth=Math.max(1,s*.025);c.stroke();
        c.strokeStyle=HL;c.lineWidth=Math.max(1,s*.02);c.beginPath();c.moveTo(x-s*.73,y-s*1.97);c.lineTo(x+s*.73,y-s*1.97);c.stroke();
        c.strokeStyle=LN;c.lineWidth=Math.max(1,s*.018);c.beginPath();c.moveTo(x-s*.85,y-s*1.5);c.lineTo(x-s*.4,y-s*1.5);c.lineTo(x-s*.3,y-s*.55);c.moveTo(x+s*.85,y-s*1.5);c.lineTo(x+s*.4,y-s*1.5);c.lineTo(x+s*.3,y-s*.55);c.stroke();
        c.fillStyle=AC;c.fillRect(x-s*.5,y-s*.72,s,s*.06);
        //가슴 노심 (폭주하면 장갑 덮개가 위아래로 열림)
        var cx=x,cy=y-s*1.45,op=over?Math.min(1,b.ov/40):0,pl=.6+.4*Math.sin(b.t*(over?.25:.1));
        c.fillStyle='#0c0d10';c.beginPath();c.arc(cx,cy,s*.3,0,6.2832);c.fill();
        c.save();c.globalCompositeOperation='lighter';var g2=c.createRadialGradient(cx,cy,0,cx,cy,s*.55);g2.addColorStop(0,'rgba(255,240,210,'+(.2+op*pl*.8).toFixed(3)+')');g2.addColorStop(.35,'rgba(255,120,50,'+(.12+op*pl*.7).toFixed(3)+')');g2.addColorStop(1,'rgba(255,60,20,0)');c.fillStyle=g2;c.fillRect(cx-s*.55,cy-s*.55,s*1.1,s*1.1);c.restore();
        c.fillStyle=mg(c,cx,cy-s*.4,cx,cy+s*.4,'#8a8e98','#3a3e46');var od=op*s*.28;
        poly(c,[cx-s*.36,cy-s*.32-od,cx+s*.36,cy-s*.32-od,cx+s*.3,cy-s*.02-od,cx-s*.3,cy-s*.02-od]);c.fill();poly(c,[cx-s*.3,cy+s*.02+od,cx+s*.3,cy+s*.02+od,cx+s*.36,cy+s*.32+od,cx-s*.36,cy+s*.32+od]);c.fill();
        //머리: 흉갑에 묻힌 낮은 투구, 가로 시야창
        var hx=x,hy=y-s*2.0;c.fillStyle=mg(c,hx,hy-s*.4,hx,hy,'#5e626c','#1e2026');poly(c,[hx-s*.3,hy+s*.02,hx-s*.32,hy-s*.22,hx-s*.14,hy-s*.38,hx+s*.14,hy-s*.38,hx+s*.32,hy-s*.22,hx+s*.3,hy+s*.02]);c.fill();c.strokeStyle=LN;c.lineWidth=Math.max(1,s*.02);c.stroke();
        c.save();c.globalCompositeOperation='lighter';var ey=b.stun>0?.3:.75+.25*Math.sin(b.t*.35);c.fillStyle='rgba(255,70,40,'+ey.toFixed(3)+')';c.fillRect(hx-s*.24,hy-s*.2,s*.48,s*.05);c.restore();
        //왼팔: 선체를 움켜쥔 손 (주먹 내려치기·장갑판 뜯기 때 들어 올림)
        var L=armPos(b,g,-1);c.strokeStyle='#2a2d34';c.lineWidth=s*.3;c.lineCap='round';var ex=(L.sx+L.hx)/2-s*.35,ey2=(L.sy+L.hy)/2-s*.1;c.beginPath();c.moveTo(L.sx,L.sy);c.lineTo(ex,ey2);c.lineTo(L.hx,L.hy-s*.15);c.stroke();
        c.strokeStyle='#5a5e68';c.lineWidth=s*.12;c.stroke();
        c.fillStyle=mg(c,L.hx-s*.3,L.hy-s*.4,L.hx+s*.3,L.hy,'#7a7e88','#2a2c32');poly(c,[L.hx-s*.32,L.hy,L.hx-s*.3,L.hy-s*.36,L.hx+s*.28,L.hy-s*.38,L.hx+s*.34,L.hy]);c.fill();c.strokeStyle=LN;c.lineWidth=Math.max(1,s*.02);c.stroke();
        c.fillStyle='#2a2c32';for(i=0;i<4;i++)c.fillRect(L.hx-s*.3+i*s*.16,L.hy-s*.04,s*.1,s*.12);   //손가락
        if(b.fist>.6){c.save();c.globalCompositeOperation='lighter';c.fillStyle='rgba(200,220,255,'+((b.fist-.6)*.8).toFixed(3)+')';c.beginPath();c.arc(L.hx,L.hy-s*.18,s*.45,0,6.2832);c.fill();c.restore();}
        //오른팔: 장포신 주포
        var R=armPos(b,g,1);c.strokeStyle='#2a2d34';c.lineWidth=s*.3;c.beginPath();c.moveTo(R.sx,R.sy);c.lineTo(R.hx-s*.1,R.hy-s*.3);c.stroke();
        c.fillStyle=mg(c,R.hx-s*.35,0,R.hx+s*.35,0,'#2a2c32','#6a6e78');poly(c,[R.hx-s*.3,R.hy-s*.6,R.hx+s*.3,R.hy-s*.6,R.hx+s*.24,R.hy+s*.1,R.hx-s*.24,R.hy+s*.1]);c.fill();c.strokeStyle=LN;c.stroke();
        c.fillStyle='#0a0b0e';c.beginPath();c.ellipse(R.hx,R.hy+s*.08,s*.2,s*.08,0,0,6.2832);c.fill();
        c.fillStyle=AC;c.fillRect(R.hx-s*.3,R.hy-s*.45,s*.6,s*.05);
        //어깨 장갑
        [-1,1].forEach(function(sd){var ox=x+sd*s*1.0,oy=y-s*1.85;c.fillStyle=mg(c,ox,oy-s*.35,ox,oy+s*.3,'#767a86','#2a2c34');poly(c,[ox-sd*s*.3,oy+s*.28,ox-sd*s*.34,oy-s*.2,ox,oy-s*.36,ox+sd*s*.4,oy-s*.22,ox+sd*s*.46,oy+s*.16,ox+sd*s*.2,oy+s*.32]);c.fill();c.strokeStyle=LN;c.lineWidth=Math.max(1,s*.02);c.stroke();c.fillStyle=AC;c.fillRect(Math.min(ox-sd*s*.3,ox+sd*s*.4),oy+s*.12,s*.7,s*.05);});
        if(b.hit>3){c.globalCompositeOperation='lighter';c.fillStyle='rgba(220,230,255,.1)';poly(c,T);c.fill();}
        if(b.stun>0&&b.t%6<3){c.globalCompositeOperation='lighter';c.strokeStyle='rgba(160,230,255,.8)';c.lineWidth=2;poly(c,T);c.stroke();}
        c.restore();
    }
    function bossDeath(b,e,c,w,h){
        var d=++b.dying,g=bGeo(b);
        if(once(b,'start')){b.atk=null;b.beam=null;b.ch=[];eBullets=[];eLasers=[];popText.push({x:w/2,y:h*.26,text:'ORBIT BREAKER DESTROYED!',t:0,col:'#ffd04a'});}
        if(d<160){b.z+=.02;}   //선체에서 떨어져 뒤로 밀려남
        if(d%5===0)K.pop(g.bx+rnd(-g.s,g.s),g.by-g.s*rnd(.5,2.2),g.s*rnd(.3,.6),PAL,d%15===0);
        if(d%9===0){shakeUntil=Math.max(shakeUntil||0,gameTime+6);boom(.12);}
        drawBoss(c,b,g);
        if(d===160){K.flash(g.bx,g.by-g.s*1.4,1,PAL.flash);K.plasma(g.bx,g.by-g.s*1.4,g.s*3.5,80,PAL);K.ring(g.bx,g.by-g.s*1.4,g.s*6,16,PAL.o,32);K.bits(g.bx,g.by-g.s*1.4,40,g.s*.07,PAL,16);K.sfx(true);boom(.4);camKick=Math.max(camKick||0,1.2);gameScore=parseInt(gameScore)+16000;}
        if(d>205){e.enemyy=null;e.gdRect=null;boss=null;s8Win={t:0};}
    }
    function s8WinTick(){var g=s8Win;if(!g)return;g.t++;gdFinalStage=true;
        if(g.t===1){K.clearMinions(null);eBullets=[];eLasers=[];gdCaption(FEM?'추진기를 멈췄어! 그래도 낙하는 계속되고 있어… M.A.I 코어로 가자!':'추진 기체 격파. 낙하는 계속된다 - M.A.I 코어로 진입한다.');}
        if(g.t%12===1){eBullets=[];eLasers=[];}
        if(g.t>150){var a=Math.min(1,(g.t-150)/40),cx=Context;cx.save();cx.fillStyle='rgba(220,235,255,'+a+')';cx.fillRect(0,0,W(),H());cx.restore();}
        if(g.t===195){ambStop();K.clearMinions(null);eBullets=[];eLasers=[];gdVictoryStart();}
        if(g.t>195)s8Win=null;}
    function s8Gauge(b,label,col0,col1){if(!b||b.t<10)return;var c=Context,w=W(),bw=Math.min(w*.7,620),bx=(w-bw)/2,by=(window.GDNet&&GDNet.active)?236:176,bh=22,k=Math.max(0,Math.min(1,b.life/b.maxLife));
        if(b.gLag==null||b.gLag<k)b.gLag=k;b.gLag+=(k-b.gLag)*.04;
        c.save();c.globalAlpha=b.dying?Math.max(0,1-b.dying/50):Math.min(1,(b.t-10)/25);
        c.fillStyle='rgba(4,8,16,.82)';c.fillRect(bx-10,by-34,bw+20,bh+44);
        c.fillStyle='#e0ecff';c.font='bold 17px Arial';c.textAlign='left';c.fillText(label,bx,by-10);c.textAlign='right';c.fillText(Math.ceil(k*100)+'%',bx+bw,by-10);
        c.fillStyle='rgba(10,14,30,.95)';c.fillRect(bx,by,bw,bh);c.fillStyle='rgba(240,245,255,.75)';c.fillRect(bx,by,bw*b.gLag,bh);
        var g=c.createLinearGradient(bx,0,bx+bw,0);g.addColorStop(0,col0);g.addColorStop(1,col1);c.fillStyle=g;c.fillRect(bx,by,bw*k,bh);
        c.fillStyle='rgba(0,0,0,.45)';for(var i=1;i<10;i++)c.fillRect(bx+bw*i/10-1,by,2,bh);
        var pulse=b.hit>0?1:.55+.25*Math.sin(gameTime*.12);c.shadowColor=col1;c.shadowBlur=12*pulse;c.strokeStyle='rgba(180,210,255,'+(.7+.3*pulse)+')';c.lineWidth=2.5;c.strokeRect(bx-3,by-3,bw+6,bh+6);c.restore();}

    // ================= 흐름 연결 =================
    var baseFoeShipStart=foeShipStart;foeShipStart=function(){if(gdStage===ST)return;return baseFoeShipStart.apply(this,arguments);};
    var baseFusionStart=gdFactoryFusionStart;gdFactoryFusionStart=function(){if(gdStage===ST)return;return baseFusionStart.apply(this,arguments);};
    var baseNextStage=gdNextStage;
    gdNextStage=function(){var r=baseNextStage.apply(this,arguments);if(gdStage===ST){s8Reset();gdCaption(FEM?'콜로니 바깥이야… 저기 지구가 보여. 점점 가까워지고 있어! 선체가 찢어지면 조심해!':'콜로니 외벽 진입. 지구와의 거리가 줄고 있다. 선체 파열과 무중력 구역에 주의.');}return r;};
    var baseBlast=gdFinalBlastUpdate;gdFinalBlastUpdate=function(){var r=baseBlast.apply(this,arguments);
        if(status==2&&gdStage===ST){if(gameTime<s8LastTime-5&&!mid&&!boss)s8Reset();s8LastTime=gameTime;if(!AMB&&!gdVictory)ambStart();
            var ek=Math.min(.75,gameTime/8000);if(boss)ek=Math.max(ek,.75+(boss.over?.25*Math.min(1,boss.ov/60):0));window.__gdOrbitEarth=lerp(window.__gdOrbitEarth||0,ek,.02);
            var z=zeroG();JOLT*=.97;window.__gdOrbitTilt=Math.sin(gameTime*.004)*.04+JOLT+(z?Math.sin(gameTime*.012)*.05*z.k:0);
            if(z&&!guest())bendShots(z);
            s8WinTick();}
        else if(gdStage!==ST){if(AMB)ambStop();window.__gdOrbitTilt=0;}
        return r;};
    var lastZG=false;
    var baseFront=eBulletsDrawFront;eBulletsDrawFront=function(){var r=baseFront.apply(this,arguments);if(gdStage===ST&&status==2){var z=zeroG();if(z){drawWell(z);if(!lastZG&&!mid&&!boss){popText.push({x:W()/2,y:H()*.28,text:'ZERO-G ZONE',t:0,col:'#c8a0ff'});warp(.14);}}lastZG=!!z;if(GQ){var gq=GQ;GQ=null;s8Gauge(gq[0],gq[1],gq[2],gq[3]);}}return r;};
    var baseMelee=meleeUpdate;meleeUpdate=function(){baseMelee.apply(this,arguments);if(gdStage!==ST||status!=2)return;
        var q=chNear(mid)||chNear(boss);if(!q)return;var pc=playerCenter();meleeActive=true;if(gameTime-lastSlash>30)lastSwipeDir=q.x<pc.x?-1:1;
        var c=Context,pr=28+6*Math.sin(gameTime*.5);c.save();c.globalCompositeOperation='lighter';c.strokeStyle='rgba(120,230,255,.85)';c.lineWidth=3;c.beginPath();c.arc(q.x,q.y,pr,0,6.2832);c.stroke();c.restore();};
    var baseMinor=gdMinorSpawner;gdMinorSpawner=function(){
        if(gdStage===ST&&status==2){
            nextTank=gameTime+1500;nextSentry=gameTime+1500;nextJetWave=gameTime+1500;nextMinor=gameTime+1500;
            if(enemy_boss_01_status==0)enemy_boss_01_status=2;if(enemy_boss_02_status==0)enemy_boss_02_status=2;
            var two=window.gdMpTwoP&&gdMpTwoP(),calm=!guest()&&player_size<=140&&!gdFinalStage&&!mid&&!boss&&!s8Win&&!gdVictory;
            if(!nextCrawl){nextCrawl=gameTime+150;nextRaid=gameTime+450;nextJunk=gameTime+300;nextTur=gameTime+700;nextBreach=gameTime+1300;}
            if(calm&&gameTime>=nextCrawl){nextCrawl=gameTime+(two?120:150)+Math.floor(Math.random()*90);if(count(50)<(two?8:6))crawlStart();}
            if(calm&&gameTime>=nextRaid){nextRaid=gameTime+(two?380:460)+Math.floor(Math.random()*200);if(count(51)<6)raidWave();}
            if(calm&&gameTime>=nextJunk){nextJunk=gameTime+200+Math.floor(Math.random()*160);if(count(52)<4)junkStart();}
            if(calm&&gameTime>=nextTur){nextTur=gameTime+600+Math.floor(Math.random()*300);if(count(53)<2)turStart();}
            if(calm&&gameTime>=nextBreach){nextBreach=gameTime+1300+Math.floor(Math.random()*400);breach();}
            if(!guest()&&!s8MidDone&&!mid&&!boss&&gameTime>=MID_AT&&player_size<=140){s8MidDone=true;midStart();}
            if(!guest()&&s8After&&gameTime>=s8After&&!mid&&!boss){s8After=0;bossStart();}
        }
        return baseMinor.apply(this,arguments);
    };
    var basePos=gdEnemyPosition;
    function s8Endgame(){return gdStage===ST&&((boss&&boss.dying)||s8Win||gdVictory);}
    gdEnemyPosition=function(e){
        if(e&&gdStage===ST&&e.enemy_type!=56&&e.enemy_type!=55&&s8Endgame()){kill(e);return 'handled';}
        if(e&&gdStage===ST&&(e.enemy_type==4)&&e.enemyy!=null){e.enemyy=null;e.gdRect=null;return 'handled';}
        if(e&&e.enemy_type>=50&&e.enemy_type<=56){
            if(e.enemy_type==55){s8Assist();midUpdate(e);return 'handled';}
            if(e.enemy_type==56){s8Assist();bossUpdate(e);return 'handled';}
            if(!e.gdNat||e.enemyy==null){e.gdRect=null;return 'handled';}
            var t=e.enemy_type;if(t==50)crawlUpdate(e);else if(t==51)raidUpdate(e);else if(t==52)junkUpdate(e);else if(t==53)turUpdate(e);else kill(e);
            return 'handled';}
        return basePos.apply(this,arguments);
    };
    var baseDamage=damageEnemy;
    damageEnemy=function(e,dmg){
        if(e&&e.enemy_type>=50&&e.enemy_type<=53){minorDamage8(e,dmg);return;}
        if((e&&e.enemy_type==55&&mid&&mid.e===e)||(e&&e.enemy_type==56&&boss&&boss.e===e)){if(dmg<1)dmg*=5;}
        if(e&&e.enemy_type==55&&mid&&mid.e===e){if(mid.dying||(mid.ph==='enter'&&mid.t<120))return;mid.life-=Math.max(.15,dmg*(mid.stun>0?1.5:1));mid.hit=4;if(mid.life<=0){mid.life=0;mid.dying=1;}return;}
        if(e&&e.enemy_type==56&&boss&&boss.e===e){if(boss.dying||(boss.ph==='enter'&&boss.t<130))return;var mul=(boss.over?1.25:.8)*(boss.stun>0?1.5:1);boss.life-=Math.max(.3,dmg*mul);boss.hit=4;if(boss.life<=0){boss.life=0;boss.dying=1;}return;}
        return baseDamage.apply(this,arguments);
    };
    function s8BossE(){return mid&&!mid.dying&&!(mid.ph==='enter'&&mid.t<120)?mid.e:(boss&&!boss.dying&&!(boss.ph==='enter'&&boss.t<130)?boss.e:null);}
    var baseGunRange=gunRange;gunRange=function(){var r=baseGunRange();try{var t=gdStage===ST&&s8BossE();if(t){var ec=enemyCenter(t),mx=playerX+playerWidth*.5,my=playerY+playerHeight*.55;if(ec){var d=Math.sqrt((ec.x-mx)*(ec.x-mx)+(ec.y-my)*(ec.y-my))+60;if(d>r)r=d;}}}catch(err){}return r;};
    var baseHitMis=hitEnemyMissiles;hitEnemyMissiles=function(){var r=baseHitMis.apply(this,arguments);return r&&!(gdStage===ST&&s8BossE());};
    function s8Assist(){var t=s8BossE();if(!t)return;var ec=enemyCenter(t);if(!ec)return;
        if(typeof gunShots!=='undefined')for(var i=0;i<gunShots.length;i++){var s=gunShots[i],sp=Math.sqrt(s.vx*s.vx+s.vy*s.vy),dx=ec.x-s.x,dy=ec.y-s.y,d=Math.sqrt(dx*dx+dy*dy)||1;s.vx+=(dx/d*sp-s.vx)*.35;s.vy+=(dy/d*sp-s.vy)*.35;s.life=Math.max(s.life,Math.ceil(d/sp)+1);}
        if(typeof railShots!=="undefined"&&aimTgt===t)for(var j=0;j<railShots.length;j++){railShots[j].tx=ec.x;railShots[j].ty=ec.y;}}
    try{var qp=new URLSearchParams(location.search),bp=qp.get('boss');if(bp==='s8mid'||bp==='s8final'){var wait=setInterval(function(){if(typeof status!=='undefined'&&status==2&&gameTime>60&&player_size<=140&&gdStage===ST){clearInterval(wait);if(guest())return;s8MidDone=true;if(bp==='s8mid')midStart();else bossStart();}},300);}}catch(err){}
    window.__gdS8={set:function(m,b){mid=m;boss=b;},clearWin:function(){s8Win=null;},state:function(){return{mid:mid,boss:boss,win:s8Win};},
        mid:function(){midStart();},boss:function(){bossStart();},crawl:crawlStart,raid:raidWave,junk:junkStart,tur:turStart,breach:breach,zg:zeroG};
})();
