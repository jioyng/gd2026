/* Stage 04: 콜로니 자연 지구 (R-16). stage01.js, stage02.js, stage03.js 다음에 불러옴.
   - 배경: js/city.js 의 GDCity.drawNature (가운데 강 + 양옆 숲·공원, 강 끝 폭포)
   - 기계 익룡 (enemy_type 20): 하늘을 미끄러지듯 날다 탄을 뿌리고 플레이어에게 급강하
   - 메카 랩터 (enemy_type 21): 강둑을 따라 달려오며 입에서 플라스마, 가까이 오면 덮쳐 뜀
   - 날치 로봇 (enemy_type 22): 강물에서 튀어 올라 포물선으로 날아들며 한 발 쏨
   - 중간 보스 WILD RANGER (enemy_type 23): 녹색 소총 로봇 (img/stage4_midboss*.png)
   - 최종 보스 TYRANT REX (enemy_type 24): 메카 티라노사우루스 (코드로 그림) */
(function(){
    if(window.__gdStage04Loaded)return;window.__gdStage04Loaded=true;
    var K=window.GDS3Kit;if(!K)return;   //(stage03.js 의 폭발 연출·보스 도구를 같이 씀)
    function W(){return theCanvas.clientWidth;}function H(){return theCanvas.clientHeight;}
    function snd(s){try{s.currentTime=0;s.play();}catch(e){}}
    function fx(){return window.GDFx||null;}
    var rnd=K.rnd,S3=K.S3;
    function NV(){return window.__gdNatureView||{vx:W()/2,vy:H()/4,f:W()*.62,gx:W()/2,gy:H()*.18,gr:W()*.2,rb:1.3};}
    //강·숲 바닥 위 한 점 (배경과 같은 원근): x 좌우, y 높이, z 거리
    function proj(x,y,z){var v=NV();return{x:v.vx+x/z*v.f,y:v.vy+(2.2-y)/z*v.f,s:v.f/z};}
    function setR(e,x,y,w,h,life){e.gdRect={x:x,y:y,w:w,h:h};e.enemyx=x;e.enemyy=y;e.enemyw=w;e.enemyh=h;if(life!=null)e.enemy_life=life;}
    function hideR(e){e.gdRect=null;e.enemyx=-9999;e.enemyy=-9999;e.enemyw=1;e.enemyh=1;}
    function kill(e){e.enemyy=null;e.gdRect=null;e.gdSentry=null;e.gdNat=null;}
    function touching(x,y,r){var pc=playerCenter();return Math.abs(pc.x-x)<playerWidth*.28+r&&Math.abs(pc.y-y)<playerHeight*.28+r;}
    function splash(x,y,s){K.ring(x,y,s*1.6,Math.max(3,s*.12),'215,245,255',22);K.ring(x,y,s,Math.max(2,s*.08),'255,255,255',16,4);K.embers(x,y,s*.4,Math.min(14,4+(s/8)|0),'200,235,255',1.4);}

    // ---------- 그림 ----------
    function load(src){var im=new Image();im.src=src;return im;}
    var midImg=load('./img/stage4_midboss.png'),midAim=load('./img/stage4_midboss_aim.png');
    //최종 보스 그림 (있으면 사용): img/stage4_boss.png - 오른쪽을 보는 모습, 흰 배경은 자동으로 지움. 없으면 코드로 그린 메카 티라노
    var rexImg=null,REX_IH=1.15,REX_IW=1;
    //티라노 그림: 가장자리에서 이어진 밝은 회백색 배경만 지움(불투명 그림용) + 입·노심·미사일 위치를 그림에 맞춤
    function rexClean(im){
        try{var w=im.naturalWidth,h=im.naturalHeight,cv=document.createElement('canvas');cv.width=w;cv.height=h;var cx=cv.getContext('2d',{willReadFrequently:true});cx.drawImage(im,0,0);
            var id=cx.getImageData(0,0,w,h),d=id.data,seen=new Uint8Array(w*h),q=new Uint32Array(w*h),hd=0,tl=0;
            function ok(n){var p=n*4;if(d[p+3]<12)return true;var r=d[p],g=d[p+1],b=d[p+2];return Math.min(r,g,b)>205&&Math.max(r,g,b)-Math.min(r,g,b)<24;}
            function push(n){if(seen[n]||!ok(n))return;seen[n]=1;q[tl++]=n;}
            for(var x=0;x<w;x++){push(x);push((h-1)*w+x);}for(var y=0;y<h;y++){push(y*w);push(y*w+w-1);}
            while(hd<tl){var k=q[hd++],kx=k%w;if(kx>0)push(k-1);if(kx<w-1)push(k+1);if(k>=w)push(k-w);if(k+w<w*h)push(k+w);}
            for(var z=0;z<w*h;z++)if(seen[z])d[z*4+3]=0;cx.putImageData(id,0,0);return cv;}catch(err){return im;}
    }
    (function(){var im=new Image();im.onload=function(){rexImg=rexClean(im);REX_IW=REX_IH*im.naturalWidth/im.naturalHeight;
        function tb(r){return[(r[0]-.5)*REX_IW,-(1-r[1])*REX_IH];}
        REX_MOUTH=tb([.6,.31]);REX_CORE=tb([.52,.6]);REX_PLATES=[tb([.36,.16]),tb([.62,.1]),tb([.22,.55]),tb([.73,.55]),tb([.88,.52])];};   //눈, 머리 볏, 왼어깨, 오른어깨, 등 가시
        im.src='./img/stage4_boss.png?v=20261209a';})();

    // ---------- 스테이지 04 곡 ----------
    window.gdStage4Track=function(){if(!window.__natureTrack)window.__natureTrack=GDMusic.track('nature',{volume:.62});return window.__natureTrack;};
    setTimeout(function(){try{if(gdStage>=3&&!window.__natureTrack)window.__natureTrack=GDMusic.track('nature',{volume:.62});}catch(e){}},4000);   //미리 녹음 준비
    var baseNextStage=gdNextStage;
    gdNextStage=function(){var r=baseNextStage.apply(this,arguments);if(gdStage===4){s4Reset();gdCaption(FEM?'여기가 자연 지구… 콜로니 안에 이런 숲이 있었다니!':'자연 지구다. 강을 따라간다… 숲에 뭔가 숨어 있다.');}return r;};
    var nextBird=0,nextDino=0,nextFish=0,s4Primed=false,s4LastTime=-1,s4After=0,s4Win=null;
    function s4Reset(){mid=null;boss=null;nextBird=0;nextDino=0;nextFish=0;s4Primed=false;s4After=0;s4Win=null;}

    // ================= 일반 적 =================
    function natStart(type,d){var e=foeMakeEnemy(type);if(!e)return null;e.gdNat=d;e.gdSentry=d;e.enemyx=0;e.enemyy=0;e.enemyw=10;e.enemyh=10;e.enemy_life=d.life;return e;}

    // ---------- 기계 익룡 (enemy_type 20) ----------
    function birdStart(){
        var w=W(),h=H(),dir=Math.random()<.5?1:-1;
        natStart(20,{kind:'bird',t:0,phase:'glide',dir:dir,x:dir>0?-w*.08:w*1.08,y:h*(.08+Math.random()*.14),vx:dir*(2.2+Math.random()*1.4),s:w*.16,glide:70+(Math.random()*70|0),shot:25+(Math.random()*30|0),life:4});
    }
    function birdUpdate(e){
        var d=e.gdNat,c=Context,w=W(),h=H();d.t++;
        if(d.phase==='glide'){d.x+=d.vx;d.y+=Math.sin(d.t*.06)*.8;d.s+=w*.00012;
            if(d.t===d.shot){var pc=playerCenter(),a=angTo(d.x,d.y,pc.x,pc.y);for(var k=-1;k<=1;k++)eShoot(e,d.x,d.y,a+k*.22,3.4,'spread');gdEnemySfx('spread');}   //날개에서 탄 세 발
            if(d.t>=d.glide){var pc2=playerCenter();d.phase='dive';d.t=0;d.sx=d.x;d.sy=d.y;d.s0=d.s;d.tx=pc2.x;d.ty=pc2.y;d.dir=d.tx>d.x?1:-1;popText.push({x:d.x,y:d.y-20,text:'!',t:0,col:'#ffcf5a'});snd(window.warp_sound);}}
        else if(d.phase==='dive'){var k2=Math.min(1,d.t/60),kk=k2*k2;d.x=d.sx+(d.tx-d.sx)*kk;d.y=d.sy+(d.ty-d.sy)*kk;d.s=d.s0+(w*.3-d.s0)*kk;
            if(k2>.75&&!d.hit&&touching(d.x,d.y,d.s*.18)&&K.canHitPlayer()){d.hit=1;hitPlayerBy(e);burst(d.x,d.y,'255,200,120',12);}
            if(k2>=1){d.phase='exit';d.t=0;d.vx=d.dir*w*.012;d.vy=-h*.012;}}
        else{d.x+=d.vx;d.y+=d.vy;d.vy*=.97;d.s*=1.01;if(d.x<-w*.3||d.x>w*1.3||d.y<-h*.3||d.t>90){kill(e);return;}}
        if(d.x<-w*.4||d.x>w*1.4){kill(e);return;}
        drawBird(c,d.x,d.y,d.s,d.dir,Math.sin(d.t*(d.phase==='dive'?.25:.18)),d.phase==='dive');
        setR(e,d.x-d.s*.25,d.y-d.s*.12,d.s*.5,d.s*.3,d.life);
    }
    //기계 익룡 (아래 앞쪽에서 올려다본 모습): 녹슨 붉은 뼈대 날개 + 찢어진 막, 회색 기계 몸통, 등에서 솟은 은빛 쌍칼, 긴 부리와 볏. s = 날개 폭
    function drawBird(c,x,y,s,dir,flap,dive){
        c.save();c.translate(x,y);c.scale(s,s);c.rotate((dive?.25:.08)*dir+Math.sin(flap*1.3)*.03);c.lineJoin='round';c.lineCap='round';
        var up=flap;
        function wing(sg){
            var S=[sg*.06,-.02],E=[sg*.2,-.05-up*.06],Wr=[sg*.3,-.08-up*.14],T=[sg*.52,-.2-up*.26];
            //찢어진 날개막 (뒷전이 들쭉날쭉)
            c.fillStyle='rgba(84,30,26,.92)';c.beginPath();c.moveTo(S[0],S[1]);c.lineTo(E[0],E[1]);c.lineTo(Wr[0],Wr[1]);c.lineTo(T[0],T[1]);
            c.lineTo(sg*.45,-.09-up*.2);c.lineTo(sg*.42,-.05-up*.17);c.lineTo(sg*.36,.0-up*.12);c.lineTo(sg*.33,-.03-up*.1);c.lineTo(sg*.26,.03-up*.07);c.lineTo(sg*.2,.0-up*.05);c.lineTo(sg*.15,.06-up*.03);c.lineTo(sg*.07,.06);c.closePath();c.fill();
            c.strokeStyle='rgba(30,10,8,.5)';c.lineWidth=.006;c.beginPath();c.moveTo(E[0],E[1]);c.lineTo(sg*.2,.0-up*.05);c.moveTo(Wr[0],Wr[1]);c.lineTo(sg*.33,-.03-up*.1);c.stroke();   //막의 판 이음새
            //뼈대 (녹슨 붉은 금속)
            c.strokeStyle='#6e2620';c.lineWidth=.028;c.beginPath();c.moveTo(S[0],S[1]);c.lineTo(E[0],E[1]);c.lineTo(Wr[0],Wr[1]);c.lineTo(T[0],T[1]);c.stroke();
            c.strokeStyle='#b0503a';c.lineWidth=.008;c.beginPath();c.moveTo(S[0],S[1]-.008);c.lineTo(E[0],E[1]-.01);c.lineTo(Wr[0],Wr[1]-.01);c.lineTo(T[0],T[1]-.006);c.stroke();
            c.fillStyle='#62666b';[E,Wr].forEach(function(p){c.beginPath();c.arc(p[0],p[1],.02,0,Math.PI*2);c.fill();});   //관절
            c.fillStyle='#2a2c30';c.beginPath();c.arc(E[0],E[1],.008,0,Math.PI*2);c.fill();
        }
        wing(-1);wing(1);
        //등에서 솟은 은빛 쌍칼
        for(var b=0;b<2;b++){var bx=-.015+b*.05;c.fillStyle=b?'#c4cad2':'#a7afb9';c.beginPath();c.moveTo(bx-.012,-.04);c.quadraticCurveTo(bx-.02,-.24,bx+.04,-.44);c.quadraticCurveTo(bx+.01,-.24,bx+.012,-.04);c.closePath();c.fill();}
        //회색 기계 몸통 + 붉은 가슴판 + 바퀴 같은 관절
        var g=c.createLinearGradient(0,-.06,0,.12);g.addColorStop(0,'#868a90');g.addColorStop(1,'#3a3e43');c.fillStyle=g;
        c.beginPath();c.moveTo(-.065,-.05);c.lineTo(.065,-.05);c.lineTo(.055,.1);c.lineTo(-.055,.1);c.closePath();c.fill();
        c.fillStyle='#7a2a22';c.beginPath();c.moveTo(-.045,-.03);c.lineTo(.045,-.03);c.lineTo(.03,.04);c.lineTo(-.03,.04);c.closePath();c.fill();
        c.fillStyle='#2c2f33';[-.04,.04].forEach(function(px){c.beginPath();c.arc(px,.065,.022,0,Math.PI*2);c.fill();c.fillStyle='#5c6066';c.beginPath();c.arc(px,.065,.01,0,Math.PI*2);c.fill();c.fillStyle='#2c2f33';});
        //다리 발톱
        c.strokeStyle='#4a4e54';c.lineWidth=.014;c.beginPath();c.moveTo(-.03,.1);c.lineTo(-.04,.16);c.lineTo(-.02,.18);c.moveTo(.03,.1);c.lineTo(.04,.16);c.lineTo(.02,.18);c.stroke();
        //목 + 긴 부리 머리 + 뒤로 뻗은 볏
        var hd=dir;c.strokeStyle='#5a5e63';c.lineWidth=.03;c.beginPath();c.moveTo(0,.06);c.lineTo(hd*.07,.15);c.stroke();
        c.fillStyle='#7a2a22';c.beginPath();c.moveTo(hd*.06,.13);c.lineTo(-hd*.08,.05);c.lineTo(hd*.03,.15);c.closePath();c.fill();   //볏
        c.fillStyle='#8a8e94';c.beginPath();c.moveTo(hd*.05,.13);c.lineTo(hd*.3,.22);c.lineTo(hd*.05,.18);c.closePath();c.fill();   //윗부리
        c.fillStyle='#55595e';c.beginPath();c.moveTo(hd*.06,.17);c.lineTo(hd*.26,.225);c.lineTo(hd*.06,.19);c.closePath();c.fill();   //아랫부리
        c.globalCompositeOperation='lighter';c.drawImage(bulletSprite('255,60,40'),hd*.085-.025,.13,.05,.05);   //붉은 눈
        c.restore();
    }

    // ---------- 메카 랩터 (enemy_type 21) ----------
    function dinoStart(){
        var side=Math.random()<.5?-1:1;
        natStart(21,{kind:'dino',t:0,phase:'run',side:side,wx:side*(1.4+Math.random()*.6),z:15+Math.random()*4,vz:.055+Math.random()*.03,shots:Math.random()<.5?2:1,next:50+(Math.random()*40|0),life:6});
    }
    function dinoUpdate(e){
        var d=e.gdNat,c=Context,w=W(),h=H(),pc=playerCenter();d.t++;
        if(d.phase==='run'){d.z-=d.vz;d.wx+=(d.side*1.5-d.wx)*.02;var p=proj(d.wx,0,d.z);d.x=p.x;d.y=p.y;d.s=p.s*.95;d.dir=pc.x>d.x?1:-1;
            if(d.shots>0&&d.t>=d.next){d.shots--;d.next=d.t+45;d.mouth=12;var mp=dinoMouth(d);eShoot(e,mp.x,mp.y,angTo(mp.x,mp.y,pc.x,pc.y),4.2,'aim');gdEnemySfx('aim');}   //입에서 플라스마
            if(d.z<3.6){d.phase='leap';d.t=0;d.sx=d.x;d.sy=d.y;d.s0=d.s;d.tx=pc.x;d.ty=pc.y+playerHeight*.3;popText.push({x:d.x,y:d.y-d.s,text:'!',t:0,col:'#ff8a3a'});try{sword_sound.currentTime=0;sword_sound.play();}catch(err){}}}
        else{var k=Math.min(1,d.t/42),arc=Math.sin(k*Math.PI)*h*.18;d.x=d.sx+(d.tx-d.sx)*k;d.y=d.sy+(d.ty-d.sy)*k-arc;d.s=d.s0+(h*.36-d.s0)*k*k;
            if(k>.7&&!d.hit&&touching(d.x,d.y-d.s*.5,d.s*.2)&&K.canHitPlayer()){d.hit=1;hitPlayerBy(e);burst(pc.x,pc.y,'255,170,90',14);}
            if(k>=1){kill(e);return;}}
        if(d.mouth>0)d.mouth--;
        drawRaptor(c,d.x,d.y,d.s,d.dir,d.t*(d.phase==='run'?.35:.1),d.mouth>0?1:0,d.phase==='leap');
        setR(e,d.x-d.s*.45,d.y-d.s*.95,d.s*.9,d.s*.85,d.life);
    }
    function dinoMouth(d){return{x:d.x+d.dir*d.s*.62,y:d.y-d.s*.82};}
    //달리는 기계 랩터 (옆모습). x,y = 발 위치, s = 키
    function drawRaptor(c,x,y,s,dir,ph,mouth,leap){
        if(s<3)return;c.save();c.translate(x,y);c.scale(dir*s,s);c.lineCap='round';c.lineJoin='round';
        c.fillStyle='rgba(20,50,20,.3)';c.beginPath();c.ellipse(0,0,.45,.05,0,0,Math.PI*2);c.fill();
        function leg(p,c1,c2){var lift=leap?.12:Math.max(0,-Math.cos(p))*.12,hx=-.02,hy=-.5,a1=1.25+(leap?.5:.5*Math.sin(p)),kx=hx+Math.cos(a1)*.26,ky=hy+Math.sin(a1)*.26-lift,a2=2.1+(leap?.4:.3*Math.sin(p)),ax=kx+Math.cos(a2)*.2,ay=ky+Math.sin(a2)*.2-lift*.3,fx=ax+.12,fy=ay+.02;
            c.strokeStyle=c1;c.lineWidth=.11;c.beginPath();c.moveTo(hx,hy);c.lineTo(kx,ky);c.stroke();c.strokeStyle=c2;c.lineWidth=.06;c.beginPath();c.moveTo(kx,ky);c.lineTo(ax,ay);c.lineTo(fx,fy);c.stroke();
            c.strokeStyle='#d8dde0';c.lineWidth=.025;c.beginPath();c.moveTo(ax+.02,ay);c.quadraticCurveTo(ax+.03,ay-.08,ax+.08,ay-.07);c.stroke();}   //낫 발톱
        leg(ph+Math.PI,'#3e4a35','#333d2c');
        //꼬리
        c.fillStyle='#4d5b40';c.beginPath();c.moveTo(-.15,-.62);c.quadraticCurveTo(-.5,-.66+Math.sin(ph)*.03,-.85,-.6);c.lineTo(-.85,-.57);c.quadraticCurveTo(-.5,-.5,-.12,-.45);c.closePath();c.fill();
        c.fillStyle='#ff8a2a';for(var i=0;i<3;i++)c.fillRect(-.3-i*.15,-.6,.06,.025);
        //몸통
        var g=c.createLinearGradient(0,-.72,0,-.38);g.addColorStop(0,'#8a9a72');g.addColorStop(1,'#3b4730');c.fillStyle=g;c.beginPath();c.ellipse(.02,-.56,.26,.14,-.15,0,Math.PI*2);c.fill();
        c.strokeStyle='rgba(0,0,0,.4)';c.lineWidth=.012;c.beginPath();c.moveTo(-.1,-.68);c.lineTo(-.07,-.44);c.moveTo(.08,-.7);c.lineTo(.1,-.45);c.stroke();
        //목 + 머리
        c.fillStyle='#6d7d58';c.beginPath();c.moveTo(.15,-.62);c.lineTo(.3,-.86);c.lineTo(.4,-.8);c.lineTo(.26,-.55);c.closePath();c.fill();
        c.fillStyle='#7f9168';c.beginPath();c.moveTo(.28,-.92);c.lineTo(.6,-.86);c.lineTo(.62,-.8);c.lineTo(.3,-.78);c.closePath();c.fill();
        c.save();c.translate(.32,-.8);c.rotate(mouth?.35:.08);c.fillStyle='#55643f';c.beginPath();c.moveTo(0,0);c.lineTo(.28,.0);c.lineTo(.26,.04);c.lineTo(0,.05);c.closePath();c.fill();c.restore();
        if(mouth){c.globalCompositeOperation='lighter';c.drawImage(bulletSprite('255,140,40'),.45,-.92,.2,.2);c.globalCompositeOperation='source-over';}
        c.strokeStyle='#4a5a3a';c.lineWidth=.04;c.beginPath();c.moveTo(.2,-.58);c.lineTo(.27,-.5);c.lineTo(.32,-.53);c.stroke();   //작은 팔
        leg(ph,'#5a6a48','#4a5a3a');
        c.globalCompositeOperation='lighter';c.drawImage(bulletSprite('255,60,40'),.38,-.92,.07,.07);   //붉은 눈
        c.restore();
    }

    // ---------- 날치 로봇 (enemy_type 22) ----------
    function fishStart(){
        var v=NV(),z=6+Math.random()*6,wx=(Math.random()*2-1)*(v.rb-.25);
        natStart(22,{kind:'fish',t:0,wx:wx,z:z,phase:'leap',dur:70+(Math.random()*20|0),life:2,splashed:false});
    }
    function fishUpdate(e){
        var d=e.gdNat,c=Context,w=W(),h=H();d.t++;
        if(d.t===1){var p0=proj(d.wx,0,d.z);d.sx=p0.x;d.sy=p0.y;d.s0=p0.s*.35;var pc=playerCenter();d.tx=pc.x+(Math.random()-.5)*w*.15;d.ty=pc.y+playerHeight*.2;splash(d.sx,d.sy,d.s0*1.5);try{gdVibrate(20);}catch(err){}}
        var k=Math.min(1,d.t/d.dur),hgt=Math.sin(k*Math.PI)*h*.28,ox=d.x,oy=d.y;
        d.x=d.sx+(d.tx-d.sx)*k;d.y=d.sy+(d.ty-d.sy)*k*k-hgt;d.s=d.s0+(w*.1-d.s0)*k*k;
        d.ang=ox==null?-1:Math.atan2(d.y-oy,d.x-ox);
        if(d.t===Math.floor(d.dur*.45)){var pc2=playerCenter();eShoot(e,d.x,d.y,angTo(d.x,d.y,pc2.x,pc2.y),4.6,'aim');gdEnemySfx('aim');}   //꼭대기에서 한 발
        if(k>.8&&!d.hit&&touching(d.x,d.y,d.s*.2)&&K.canHitPlayer()){d.hit=1;hitPlayerBy(e);burst(d.x,d.y,'150,220,255',12);}
        if(k>=1){kill(e);return;}
        if(d.t%3===0)K.embers(d.x,d.y,d.s*.15,1,'190,230,255',.5);   //물방울이 흩날림
        drawFish(c,d.x,d.y,d.s,d.ang,d.t);
        setR(e,d.x-d.s*.3,d.y-d.s*.18,d.s*.6,d.s*.36,d.life);
    }
    function drawFish(c,x,y,s,ang,t){
        if(s<2)return;c.save();c.translate(x,y);c.rotate(ang);var fl=Math.abs(Math.cos(ang))<.3?1:1;c.scale(s,s*(Math.cos(ang)<0?-1:1));
        var fan=.8+.2*Math.sin(t*.8);
        //가슴지느러미 날개 (펼친 날치 날개, 빛나는 결)
        c.fillStyle='rgba(120,200,255,.55)';c.beginPath();c.moveTo(.02,0);c.lineTo(-.25,-.38*fan);c.lineTo(-.38,-.3*fan);c.lineTo(-.1,.02);c.closePath();c.fill();
        c.strokeStyle='rgba(220,245,255,.8)';c.lineWidth=.012;c.beginPath();for(var i=0;i<4;i++){c.moveTo(.0,0);c.lineTo(-.25-i*.035,-.36*fan+i*.02);}c.stroke();
        //몸통
        var g=c.createLinearGradient(0,-.1,0,.1);g.addColorStop(0,'#c8d8e4');g.addColorStop(.5,'#6f8ca4');g.addColorStop(1,'#2e4458');
        c.fillStyle=g;c.beginPath();c.moveTo(.32,0);c.quadraticCurveTo(.15,-.12,-.2,-.06);c.lineTo(-.3,0);c.lineTo(-.2,.06);c.quadraticCurveTo(.15,.12,.32,0);c.closePath();c.fill();
        c.fillStyle='#ff8a2a';c.fillRect(-.12,-.01,.28,.02);
        //꼬리
        c.fillStyle='#4a6a84';c.beginPath();c.moveTo(-.28,0);c.lineTo(-.45,-.12);c.lineTo(-.4,0);c.lineTo(-.47,.1);c.closePath();c.fill();
        c.fillStyle='rgba(150,215,255,.75)';c.beginPath();c.moveTo(.02,.02);c.lineTo(-.2,.26*fan);c.lineTo(-.28,.2*fan);c.lineTo(-.08,.03);c.closePath();c.fill();   //아래 날개
        c.globalCompositeOperation='lighter';c.drawImage(bulletSprite('255,220,80'),.17,-.05,.08,.08);
        c.restore();
    }

    // ================= 중간 보스: WILD RANGER (enemy_type 23) =================
    var mid=null;
    //그림 비율 기준 점: 몸 가운데(x), 평소 자세 총구, 조준 자세 총구, 눈
    var MB_CX=.72,MUZ_IDLE=[.008,.032],MUZ_AIM=[.03,.45],MB_EYE=[.692,.208],MB_FEET=[[.52,.98],[.83,.93]],MB_BACK=[[.62,.2],[.9,.22]];
    var PAL_MID={o:'60,160,70',m:'150,230,120',c:'240,255,230',acc:'255,190,60',bits:['#3d4f34','#56693f','#2a3326','#8a9a74','#4a5c3a'],glow:'140,230,110',flash:'220,255,200'};
    var PAL_REX={o:'200,40,70',m:'190,90,255',c:'255,225,245',acc:'255,80,110',bits:['#8a1c30','#c4304a','#34373e','#b8c2d6','#24262b'],glow:'200,100,255',flash:'255,210,240'};
    function midSize(){var ph=(typeof playerHeight!=="undefined"&&playerHeight>20)?playerHeight:H()*.1;return Math.min(H()*.3,ph*1.6);}
    function midIm(b){return b.aim?midAim:midImg;}
    function midPt(p){var b=mid,ih=b.s,iw=ih*1020/1011;return{x:b.x+(b.jx||0)+(p[0]-MB_CX)*iw*b.face,y:b.y+(b.jy||0)+p[1]*ih};}
    function midMuzzle(){return midPt(mid.aim?MUZ_AIM:MUZ_IDLE);}
    function midStart(){
        var e=foeMakeEnemy(23);if(!e)return;K.clearMinions(e);eBullets=[];eLasers=[];gdFinalStage=true;
        mid={e:e,t:0,life:1500,maxLife:1500,x:W()*.5,y:-H()*.5,ty:H()*.07,s:midSize(),s0:midSize(),cd:90,atk:null,at:0,hit:0,dying:0,face:1,vx:0,vz:0,z:1,tz:1,tx:W()*.5,mvT:40,speed:0,aim:false,flash:0};
        e.enemyx=0;e.enemyy=0;e.enemyw=10;e.enemyh=10;e.enemy_life=mid.life;
        popText.push({x:W()/2,y:H()*.2,text:'WARNING!!  WILD RANGER',t:0,col:'#9fe07a'});
        gdCaption(FEM?'숲에서 소총을 든 기체가 나왔어! 총구가 빛나면 피해!':'저격 기체다! 총구에 빛이 모이면 그 줄에서 벗어나라!');
        snd(window.alam_sound);setTimeout(function(){try{alam_sound.pause();}catch(e){}},1600);
    }
    function midFire(e,ang,spd,kind,n,spread){var m=midMuzzle();for(var k=0;k<n;k++)eShoot(e,m.x,m.y,ang+(k-(n-1)/2)*spread,spd,kind);mid.flash=5;}
    var MID_BOOM=90;
    function midDeath(b,e,c,w,h){
        var d=++b.dying,P=PAL_MID,ih=b.s,iw=ih*1020/1011,cx=b.x,cy=b.y+ih*.5;
        if(d===2){eBullets=[];eLasers=[];b.aim=false;gdCaption(FEM?'쓰러진다…! 폭발할 거야, 떨어져!':'놈의 동력로가 터진다! 거리를 벌려!');}
        if(d<MID_BOOM){var sh=2+d*.06;b.jx=rnd(-sh,sh);b.jy=rnd(-sh,sh)*.6;b.y+=.5;b.tilt=(b.tilt||0)+.004*b.face;
            if(d%8===3){var pp=midPt([rnd(.5,.95),rnd(.15,.85)]);K.pop(pp.x,pp.y,ih*rnd(.08,.13),P,d%16===3);}
            if(d%3===0)K.arcs(cx,cy,ih*.4,1,P.m);if(d%4===0)K.smoke(cx,cy,ih*.25,1);
            drawMid(c,b,1);
            c.save();c.globalCompositeOperation='lighter';c.globalAlpha=.1+.25*Math.random()+.35*Math.max(0,(d-70)/20);c.drawImage(bulletSprite(P.m),cx-iw*.4,cy-ih*.55,iw*.8,ih*1.1);c.restore();
            if(d>70&&!S3.implode)S3.implode={x:cx,y:cy,t:0,dur:MID_BOOM-70,max:ih*1.1,rgb:P.m,core:P.c};}
        if(d===MID_BOOM){K.flash(cx,cy,1,P.flash);K.plasma(cx,cy,ih*.8,60,P);K.plasma(cx-iw*.15,cy-ih*.2,ih*.4,50,P,4);K.plasma(cx+iw*.15,cy+ih*.15,ih*.4,50,P,7);
            K.ring(cx,cy,ih*3.2,20,P.m,30);K.ring(cx,cy,ih*2,12,P.c,22,6);
            K.shards(midIm(b),b.x-(b.face>0?MB_CX:1-MB_CX)*iw,b.y,iw,ih,b.face,P,5,5,10,cx,cy);K.bits(cx,cy,28,ih*.035,P,16);K.arcs(cx,cy,ih,8,P.m);K.embers(cx,cy,iw*.4,36,P.m,1.4);K.smoke(cx,cy,ih*.7,6);
            camKick=Math.max(camKick||0,1.6);shakeUntil=Math.max(shakeUntil||0,gameTime+45);K.sfx(true);}
        if(d===MID_BOOM+14||d===MID_BOOM+28)K.pop(cx+rnd(-1,1)*iw*.3,cy+rnd(-1,1)*ih*.4,ih*.15,P,d===MID_BOOM+28);
        if(d>MID_BOOM+70){e.enemyy=null;e.gdRect=null;mid=null;s4After=gameTime+150;gdCaption(FEM?'해치웠어…! 근데 이 땅울림은 뭐지…?':'격파. …잠깐, 폭포 쪽에서 땅이 울린다.');}
    }
    function midUpdate(e){
        var b=mid;if(!b||b.e!==e){e.enemyy=null;e.gdRect=null;return;}
        var c=Context,w=W(),h=H(),pc=playerCenter();b.t++;gdEnsureListed(e,false);
        if(b.dying){midDeath(b,e,c,w,h);return;}
        if(b.y<b.ty-1&&b.t<200){b.y+=(b.ty-b.y)*.04;b.speed=1.2;}   //하늘에서 내려옴
        else if(b.atk==='dash'){var ox=b.x;b.x+=(b.tx-b.x)*.12;b.vx=b.x-ox;b.speed=1.5;var wy=b.ty+(b.z-1)*h*.2;b.y+=(wy-b.y)*.12;}
        else{K.drift(b,w,h,{tmin:70,tvar:70,xl:.25,xr:.75,zl:.6,zr:1.2,acc:.0016,atkSlow:.4,maxV:3.4});var wy2=b.ty+(b.z-1)*h*.2+Math.sin(b.t*.05)*h*.012;b.y+=(wy2-b.y)*.12;}
        b.s=b.s0*b.z;b.face=pc.x<b.x?1:-1;
        if(b.t>120&&!b.atk&&--b.cd<=0){var r=Math.random();b.atk=r<.32?'rifle':(r<.55?'snipe':(r<.78?'grenade':'dash'));b.at=0;}
        if(b.atk){b.at++;var lv=b.life<b.maxLife*.5,m=midMuzzle();
            if(b.atk==='rifle'){   //소총 점사: 조준 자세로 세 발씩 (화나면 네 번)
                b.aim=true;if(b.at>=24&&(b.at-24)%18<9&&(b.at-24)%3===0&&(b.at-24)/18<(lv?4:3)){midFire(e,angTo(m.x,m.y,pc.x,pc.y),6.2,'aim',lv?2:1,.12);gdEnemySfx('aim');camKick=Math.max(camKick||0,.08);}
                if(b.at>24+18*(lv?4:3))b.atk=null;}
            else if(b.atk==='snipe'){   //저격: 총구에 빛이 모이다 가는 빛줄기 (맞으면 2칸)
                b.aim=true;var n=lv?2:1;
                if(b.at===1&&!b.snipeTold){b.snipeTold=1;gdCaption(FEM?'저격이야! 노란 선이 멈추면 바로 옆으로!':'저격 조준! 선이 멈추는 순간 옆으로 빠져라!');}
                if(b.at===1||(n>1&&b.at===70)){eLasers.push({owner:null,posFn:function(){return mid&&!mid.dying?midMuzzle():null;},t:0,ang:null,hit:false,w:18,ch:56,fire:16,dmg:2,rgb:'255,215,90'});gdEnemySfx('lcharge');}
                if(b.at>(n>1?70:1)+56+20)b.atk=null;}
            else if(b.atk==='grenade'){   //총류탄: 총을 치켜들고 부채꼴 로켓
                b.aim=false;if(b.at===30||(lv&&b.at===52)){var a=angTo(m.x,m.y,pc.x,pc.y);midFire(e,a,4.2,'rocket',5,.2);gdEnemySfx('rocket');camKick=Math.max(camKick||0,.2);}
                if(b.at>(lv?70:50))b.atk=null;}
            else{   //옆으로 급가속 회피하며 산탄
                b.aim=false;if(b.at===1){b.tx=Math.max(w*.2,Math.min(w*.8,b.x+(Math.random()<.5?-1:1)*w*.3));}
                if(b.at===18||b.at===30){var a2=angTo(m.x,m.y,pc.x,pc.y);midFire(e,a2,3.6,'spread',lv?7:5,.15);gdEnemySfx('spread');}
                if(b.at>40){b.atk=null;b.mvT=30;}}
            if(!b.atk){b.aim=false;b.cd=(lv?50:75)+Math.floor(Math.random()*40);}}
        drawMid(c,b,1);
        var iw=b.s*1020/1011;K.setRect(b,e,b.x-iw*.24,b.y+b.s*.12,iw*.5,b.s*.84);
        K.gauge(b,'WILD RANGER','#3f9a3a','#ffc04a');
    }
    function drawMid(c,b,alpha){
        var im=midIm(b);if(!K.ready(im))return;var ih=b.s,iw=ih*1020/1011;
        c.save();c.globalAlpha=alpha;
        if(!b.dying){var sp=.3+(b.speed||0),ta=K.thrustAng(b,Math.PI/2),RGB='150,230,120';   //발바닥·등 분사
            for(var f=0;f<MB_FEET.length;f++){var fp=midPt(MB_FEET[f]);K.thrust(c,fp.x,fp.y,ta,ih*(.08+.12*sp),ih*.035,RGB,b.t+f*3);}
            for(var i=0;i<MB_BACK.length;i++){var bp=midPt(MB_BACK[i]),ang=ta+(i?-.5:.5)*b.face*.6;K.thrust(c,bp.x,bp.y,ang,ih*(.1+.18*sp),ih*.04,RGB,b.t+i);if(b.speed>.3)K.emitTrail(bp.x,bp.y,ang,.6+b.speed*.5,RGB,1);}}
        K.drawTrail(c);c.globalAlpha=alpha;c.globalCompositeOperation='source-over';
        c.save();c.translate(b.x+(b.jx||0),b.y+(b.jy||0));if(b.tilt){c.translate(0,ih*.5);c.rotate(b.tilt);c.translate(0,-ih*.5);}c.scale(b.face,1);gdDrawSized(c,im,-MB_CX*iw,0,iw,ih);c.restore();
        if(!b.dying){c.globalCompositeOperation='lighter';
            var ep=midPt(MB_EYE),er=ih*(.025+.01*Math.sin(b.t*.3));c.globalAlpha=alpha*.8;c.drawImage(bulletSprite('255,210,60'),ep.x-er,ep.y-er,er*2,er*2);   //노란 눈
            var m=midMuzzle();
            if(b.atk==='snipe'){var ch=eLasers.some(function(l){return l.rgb==='255,215,90'&&l.t<l.ch;});if(ch){var cr=ih*(.04+.03*Math.random());c.globalAlpha=alpha;c.drawImage(bulletSprite('255,215,90'),m.x-cr*1.5,m.y-cr*1.5,cr*3,cr*3);}}
            if(b.atk&&b.at<24&&b.atk!=='snipe'){var pr=ih*(.02+.03*b.at/24);c.globalAlpha=alpha*.8;c.drawImage(bulletSprite('255,180,60'),m.x-pr,m.y-pr,pr*2,pr*2);}   //발사 예고
            if(b.flash>0){b.flash--;var fr=ih*.07;c.globalAlpha=alpha;c.drawImage(bulletSprite('255,230,150'),m.x-fr,m.y-fr,fr*2,fr*2);}}
        if(b.hit>0){b.hit--;c.globalCompositeOperation='lighter';c.globalAlpha=.25*alpha;c.drawImage(bulletSprite('235,255,220'),b.x-iw*.3,b.y+ih*.1,iw*.6,ih*.85);}
        c.restore();
    }

    // ================= 최종 보스: TYRANT REX (enemy_type 24) 메카 티라노사우루스 =================
    var boss=null;
    //몸 위 점 (키 1 기준, 앞쪽이 +x): 입, 가슴 노심, 등 미사일 판
    var REX_MOUTH=[.68,-.87],REX_CORE=[.2,-.6],REX_PLATES=[[-.3,-.75],[-.18,-.8],[-.06,-.83],[.06,-.84],[.17,-.82]];
    function rexPt(p){var b=boss,h=b.s*b.scale;return{x:b.x+(b.jx||0)+p[0]*h*b.dir,y:b.y+(b.jy||0)+p[1]*h};}
    function bossStart(){
        var e=foeMakeEnemy(24);if(!e)return;K.clearMinions(e);eBullets=[];eLasers=[];gdFinalStage=true;
        var v=NV();
        boss={e:e,t:0,life:3000,maxLife:3000,x:v.gx,y:v.gy+v.gr*.5,scale:.12,s:H()*.33,s0:H()*.33,tx:W()*.5,cd:120,atk:null,at:0,hit:0,dying:0,dir:-1,phase:'emerge',rage:false,vx:0,vz:0,z:1,tz:1,mvT:30,speed:0,wp:0,mouth:0,vent:0};
        e.enemyx=0;e.enemyy=0;e.enemyw=10;e.enemyh=10;e.enemy_life=boss.life;
        popText.push({x:W()/2,y:H()*.2,text:'WARNING!!!  TYRANT REX',t:0,col:'#ff9a3a'});
        gdCaption(FEM?'폭포 속에서… 기계 티라노사우루스?! 입이 빛나면 그 앞에서 피해!':'폭포를 뚫고 기계 티라노가 나온다…! 입에 불이 모이면 그 줄에서 벗어나라!');
        snd(window.alam_sound);setTimeout(function(){try{alam_sound.pause();}catch(e){}},2400);
        try{if(window.__finalTrack){if(audio&&audio!==window.__finalTrack&&audio.fadeOut)audio.fadeOut(1);audio=window.__finalTrack;audio.volume=.85;audio.currentTime=0;audio.play();}}catch(err){}
    }
    function roarFx(b){var m=rexPt(REX_MOUTH);K.ring(m.x,m.y,W()*.6,14,'255,200,140',30);K.ring(m.x,m.y,W()*.4,8,'255,255,255',22,6);camKick=Math.max(camKick||0,.8);shakeUntil=Math.max(shakeUntil||0,gameTime+40);snd(window.crash02_sound);try{gdVibrate(400);}catch(err){}}
    var REX_IMP=110,REX_BOOM=136;
    function bossDeath(b,e,c,w,h){
        var d=++b.dying,P=PAL_REX,hh=b.s*b.scale,core=rexPt(REX_CORE),cx=core.x,cy=core.y;
        if(d===2){eBullets=[];eLasers=[];b.atk=null;S3.rays={x:cx,y:cy,t:0,k:1,list:[],rgb:P.o,core:P.c};b.mouth=1;roarFx(b);gdCaption(FEM?'노심이 폭주해…! 마지막 비명이야, 버텨!':'노심 폭주다…! 크게 터진다, 버텨라!');}
        if(d<REX_BOOM){var sh=d<REX_IMP?2+d*.06:8;b.jx=rnd(-sh,sh);b.jy=rnd(-sh,sh)*.5;
            if(d<REX_IMP){b.tilt=Math.min(.35,d*.003);b.y+=.25;b.mouth=.6+.4*Math.sin(d*.2);   //비틀거리며 강물 속으로 쓰러짐
                if(S3.rays){S3.rays.x=cx;S3.rays.y=cy;if(d%6===0&&S3.rays.list.length<16)S3.rays.list.push({a:Math.random()*Math.PI*2,va:rnd(-.006,.006),w:rnd(.04,.09),len:Math.max(w,h)*rnd(.5,1.1),t0:S3.rays.t});}
                if(d%9===4){var pt=rexPt([rnd(-.6,.6),rnd(-.95,-.3)]);K.pop(pt.x,pt.y,hh*rnd(.08,.13),P,d%18===4);}
                if(d%3===0)K.arcs(cx,cy,hh*.5,1,P.m);if(d%4===0)K.embers(cx,cy,hh*.5,1,P.m);if(d%20===0)splash(b.x,b.y,hh*.4);
                S3.tint=Math.min(.25,d/400);}
            else{if(S3.rays)S3.rays.k=Math.max(0,1-(d-REX_IMP)/(REX_BOOM-REX_IMP));
                if(d===REX_IMP){S3.implode={x:cx,y:cy,t:0,dur:REX_BOOM-REX_IMP,max:Math.max(w,h)*.9,rgb:P.m,core:P.c};try{gdEnemySfx('lcharge');}catch(err){}}
                if(d%2===0)K.arcs(cx,cy,hh*.3,2,P.c);}
            drawRex(c,b,1);}
        if(d===REX_BOOM){var big=Math.max(w,h);S3.rays=null;S3.tint=0;
            K.flash(cx,cy,1,P.flash);K.plasma(cx,cy,big*.34,84,P);K.plasma(cx,cy,big*.2,60,{o:'90,220,255',m:'180,240,255',c:'240,255,255'},2);
            for(var k=0;k<5;k++){var a=k/5*Math.PI*2+rnd(0,.6);K.plasma(cx+Math.cos(a)*hh*.5,cy+Math.sin(a)*hh*.3,hh*rnd(.3,.45),rnd(50,70),P,4+k*3);}
            K.ring(cx,cy,big*1.3,32,P.m,34);K.ring(cx,cy,big*.8,18,P.acc,28,6);K.ring(cx,cy,big*.5,10,P.c,22,12);
            var sc=rexCanvas(b);K.shards(sc.cv,sc.x,sc.y,sc.cv.width,sc.cv.height,1,P,6,5,13,cx,cy);
            K.bits(cx,cy,46,hh*.03,P,20);K.arcs(cx,cy,hh*1.4,14,P.m);K.embers(cx,cy,hh*.8,70,P.m,1.6);K.smoke(cx,cy,hh*.8,8);splash(b.x,b.y,hh*1.2);
            camKick=Math.max(camKick||0,2.2);shakeUntil=Math.max(shakeUntil||0,gameTime+70);K.sfx(true);}
        if(d>REX_BOOM&&d<REX_BOOM+60&&d%12===0)K.pop(cx+rnd(-1,1)*hh*.8,cy+rnd(-1,1)*hh*.4,hh*.16,P,d%24===0);
        if(d>REX_BOOM&&d%4===0&&d<REX_BOOM+90)K.embers(cx,cy+hh*.3,hh,2,P.m,1.2);
        if(d>REX_BOOM+110){e.enemyy=null;e.gdRect=null;boss=null;s4Win={t:0};}
    }
    //승리: 잠시 숨을 고른 뒤 SUCCESS + 관제·조종사 음성 -> (마지막 스테이지면) 메인화면
    function s4WinTick(){var g=s4Win;if(!g)return;g.t++;gdFinalStage=true;
        if(g.t===1){K.clearMinions(null);eBullets=[];eLasers=[];gdCaption(FEM?'해냈어…! 숲이 다시 조용해졌어.':'격파 완료. 강물 소리만 남았군.');}
        if(g.t===60){K.clearMinions(null);eBullets=[];eLasers=[];gdVictoryStart();}
        if(g.t>60)s4Win=null;}
    function bossUpdate(e){
        var b=boss;if(!b||b.e!==e){e.enemyy=null;e.gdRect=null;return;}
        var c=Context,w=W(),h=H(),pc=playerCenter();b.t++;gdEnsureListed(e,false);
        if(b.dying){bossDeath(b,e,c,w,h);return;}
        if(b.mouth>0&&!(b.atk==='breath'||b.atk==='roar'))b.mouth=Math.max(0,b.mouth-.05);
        if(b.vent>0)b.vent--;
        if(b.phase==='emerge'){   //폭포를 뚫고 강을 따라 걸어 나옴: 작게 -> 크게, 걸음마다 물보라와 땅울림
            var k=Math.min(1,b.t/240),ek=k*k*(3-2*k),v=NV();
            b.scale=.12+.88*ek;b.x=v.gx+(w*.5-v.gx)*ek;b.y=(v.gy+v.gr*.5)+(h*.58-(v.gy+v.gr*.5))*ek;b.wp+=.11;b.dir=pc.x<b.x?-1:1;
            if(b.t%48===0){shakeUntil=Math.max(shakeUntil||0,gameTime+10+Math.floor(14*ek));camKick=Math.max(camKick||0,.2+.5*ek);snd(window.crash01_sound);try{gdVibrate(60);}catch(err){}splash(b.x,b.y,b.s*b.scale*.35);}
            if(b.t===200){b.mouth=1;roarFx(b);popText.push({x:b.x,y:b.y-b.s*1.05,text:'GRAAAOOH!!',t:0,col:'#ffb060'});}
            if(k>=1){b.phase='fight';b.scale=1;}}
        else{
            if(!b.rage&&b.life<b.maxLife*.45){b.rage=true;b.mouth=1;roarFx(b);popText.push({x:b.x,y:b.y-b.s*1.05,text:'BERSERK',t:0,col:'#ff4a3a'});gdCaption(FEM?'완전히 화났어! 불꽃이랑 미사일이 같이 와!':'광폭화했다! 화염과 미사일을 같이 퍼붓는다!');}
            if(b.atk!=='charge')K.drift(b,w,h,{tmin:b.rage?60:80,tvar:70,xl:.28,xr:.72,zl:.6,zr:b.rage?1.25:1.18,acc:b.rage?.0016:.0012,atkSlow:.3,maxV:b.rage?3.2:2.6});
            b.y=h*.58+(b.z-1)*h*.3;b.s=b.s0*b.z;
            var ow=b.wp;b.wp+=.05+Math.min(.2,(b.speed||0)*.15);if(Math.floor(ow/Math.PI)!==Math.floor(b.wp/Math.PI)&&b.speed>.2){shakeUntil=Math.max(shakeUntil||0,gameTime+6);camKick=Math.max(camKick||0,.15);splash(b.x+b.dir*b.s*.05,b.y,b.s*.25);}   //한 걸음마다 물보라
            if(!(b.atk==='breath'&&b.at>b.chargeEnd-20))b.dir=pc.x<b.x?-1:1;
            if(!b.atk&&--b.cd<=0){var pool=b.rage?['breath','roar','missiles','charge','breath','missiles']:['breath','roar','missiles','missiles','charge'];var pick=pool[Math.floor(Math.random()*pool.length)];if(pick===b.last&&Math.random()<.6)pick=pool[(pool.indexOf(pick)+1)%pool.length];b.atk=pick;b.last=pick;b.at=0;
                b.surge=Math.random()<(b.rage?.4:.25);if(b.surge){popText.push({x:b.x,y:b.y-b.s*1.1,text:'FURY!!',t:0,col:'#ff5a2a'});camKick=Math.max(camKick||0,.4);shakeUntil=Math.max(shakeUntil||0,gameTime+14);}}
            if(b.atk)bossAttack(b,e,pc,w,h);}
        drawRex(c,b,1);
        if(b.phase==='fight'){var hh=b.s;K.setRect(b,e,b.x+b.dir*hh*.08-hh*.55,b.y-hh*1.02,hh*1.1,hh*.85);}
        else{e.gdRect=null;e.enemyx=-9999;e.enemyy=-9999;e.enemyw=1;e.enemyh=1;}
        K.gauge(b,'TYRANT REX','#8a1c30','#b05aff');
    }
    function bossAttack(b,e,pc,w,h){
        b.at++;var done=false,m=rexPt(REX_MOUTH);
        if(b.atk==='breath'){   //화염 브레스: 입을 벌리고 불을 모으다 화면을 가르는 거대한 불줄기 (정통 4칸, 스침 2칸)
            if(b.at===1){var ch=b.rage?60:74;b.chargeEnd=ch;b.bFire=b.surge?96:72;eLasers.push({owner:null,big:true,wave:true,dmg:4,grazeDmg:2,posFn:function(){return boss&&!boss.dying?rexPt(REX_MOUTH):null;},t:0,ang:null,hit:false,w:(b.rage?160:140)*(b.surge?1.3:1),ch:ch,fire:b.bFire,rgb:'255,50,120'});gdEnemySfx('lcharge');popText.push({x:m.x,y:m.y-40,text:'INFERNO BREATH',t:0,col:'#ff5a9a'});}
            b.mouth=Math.min(1,b.at/(b.chargeEnd*.6));
            if(b.at===b.chargeEnd){camKick=Math.max(camKick||0,b.surge?1.2:.9);shakeUntil=Math.max(shakeUntil||0,gameTime+(b.surge?60:40));try{gdVibrate(300);}catch(err){}}
            var rings=b.surge?[0,16]:(b.rage?[0]:[]);for(var ri=0;ri<rings.length;ri++)if(b.at===b.chargeEnd+rings[ri]){var nr=b.surge?18:14,a0=Math.random()*Math.PI*2;for(var j=0;j<nr;j++)eShoot(e,m.x,m.y,a0+j/nr*Math.PI*2,3.3,'spread');gdEnemySfx('spread');}
            if(b.at>b.chargeEnd+b.bFire+2)done=true;}
        else if(b.atk==='roar'){   //포효: 입을 벌리고 충격파 고리 + 탄막 고리 여러 겹
            b.mouth=b.at<20?b.at/20:1;var n=b.surge?4:(b.rage?3:2);
            if(b.at===20){roarFx(b);popText.push({x:m.x,y:m.y-50,text:'ROAR!!',t:0,col:'#ffcf7a'});}
            for(var q=0;q<n;q++)if(b.at===20+q*14){var cnt=b.surge?22:16,aa=Math.random()*Math.PI*2;for(var j2=0;j2<cnt;j2++)eShoot(e,m.x,m.y,aa+j2/cnt*Math.PI*2,3+q*.35,'spread');gdEnemySfx('spread');}
            if(b.at>20+n*14+20)done=true;}
        else if(b.atk==='missiles'){   //등 판에서 미사일 무더기 (예고로 판이 주황빛)
            var vol=(b.rage?5:4)+(b.surge?3:0),gp=b.surge?8:10;b.vent=4;
            if(b.at>=26&&(b.at-26)%gp===0&&(b.at-26)/gp<vol){for(var i=0;i<REX_PLATES.length;i+=2){var p=rexPt(REX_PLATES[i]);eShoot(e,p.x,p.y,angTo(p.x,p.y,pc.x,pc.y)+(Math.random()-.5)*.3,4.3+Math.random()*(b.surge?1.4:.8),'rocket');}
                var hp=rexPt(REX_PLATES[(b.at/gp|0)%REX_PLATES.length]);eShoot(e,hp.x,hp.y,-Math.PI/2+(Math.random()-.5)*1.6,2.8,'homing');if(b.surge)eShoot(e,hp.x,hp.y,-Math.PI/2+(Math.random()-.5)*1.6,2.8,'homing');
                gdEnemySfx('rocket');camKick=Math.max(camKick||0,.15);}
            if(b.at>26+gp*vol+16)done=true;}
        else{   //돌진: 머리를 숙이고 화면 앞으로 달려들었다가 쿵 -> 땅을 타고 퍼지는 탄
            if(b.at===1){b.cx0=b.x;b.ctx=Math.max(w*.25,Math.min(w*.75,pc.x));popText.push({x:b.x,y:b.y-b.s,text:'!!',t:0,col:'#ff7a3a'});b.mouth=1;}
            if(b.at<=24){b.tilt=-.08*b.at/24;b.speed=.1;}   //웅크림 (예고)
            else if(b.at<=60){var k=(b.at-24)/36;b.x=b.cx0+(b.ctx-b.cx0)*k;b.z=1+(b.surge?.55:.42)*Math.sin(k*Math.PI*.5);b.tilt=-.12;b.speed=1.6;b.tz=b.z;b.vz=0;
                if(b.z>1.25&&!b.hit2&&K.canHitPlayer()){var hh=b.s;if(Math.abs(pc.x-b.x)<hh*.45&&pc.y>b.y-hh*.95&&pc.y<b.y+hh*.1){b.hit2=1;hitPlayerBy(e);burst(pc.x,pc.y,'255,160,80',18);}}}
            if(b.at===61){b.tilt=0;shakeUntil=Math.max(shakeUntil||0,gameTime+30);camKick=Math.max(camKick||0,1);snd(window.crash02_sound);splash(b.x,b.y,b.s*.6);
                var cnt2=b.surge?16:11;for(var j3=0;j3<cnt2;j3++){var a3=Math.PI+j3/(cnt2-1)*Math.PI;eShoot(e,b.x,b.y-b.s*.05,a3+Math.PI,3.6,'spread');}gdEnemySfx('spread');}   //쿵! 아래쪽으로 퍼지는 탄
            if(b.at>61){b.z+=(1-b.z)*.08;b.tz=1;b.mvT=50;}
            if(b.at>90){b.hit2=0;done=true;}}
        if(done){b.atk=null;b.surge=false;b.tilt=0;b.cd=(b.rage?40:62)+Math.floor(Math.random()*30);}
    }
    //메카 티라노 그리기 (키 1 기준 좌표, 발 = 0, 위쪽이 -). 앞쪽 = +x
    function rexBody(c,R,t){
        var p=R.wp||0,sway=Math.sin(t*.05)*.04,i;c.lineCap='round';c.lineJoin='round';
        function leg(ph,c1,c2,c3){var lift=Math.max(0,-Math.cos(ph))*.07,hx=-.02,hy=-.55,a1=1.27+.4*Math.sin(ph),kx=hx+Math.cos(a1)*.26,ky=hy+Math.sin(a1)*.26-lift,a2=2.12+.25*Math.sin(ph),ax=kx+Math.cos(a2)*.2,ay=ky+Math.sin(a2)*.2-lift,a3=1.12,fx=ax+Math.cos(a3)*.14,fy=Math.min(0,ay+Math.sin(a3)*.14-lift*.3);
            c.strokeStyle=c1;c.lineWidth=.15;c.beginPath();c.moveTo(hx,hy);c.lineTo(kx,ky);c.stroke();
            c.strokeStyle=c2;c.lineWidth=.09;c.beginPath();c.moveTo(kx,ky);c.lineTo(ax,ay);c.stroke();c.lineWidth=.07;c.beginPath();c.moveTo(ax,ay);c.lineTo(fx,fy);c.stroke();
            c.fillStyle=c3;c.beginPath();c.ellipse(hx+.02,hy+.06,.12,.1,.4,0,Math.PI*2);c.fill();   //허벅지 장갑
            c.strokeStyle='#b8c2d6';c.lineWidth=.03;c.beginPath();for(var k=-1;k<=1;k++){c.moveTo(fx,fy);c.lineTo(fx+.1,fy+k*.025-.005);}c.stroke();   //은빛 발톱
            c.fillStyle='#b8c2d6';c.beginPath();c.moveTo(kx-.02,ky-.03);c.lineTo(kx+.09,ky+.02);c.lineTo(kx,ky+.04);c.closePath();c.fill();}   //무릎 가시
        c.fillStyle='rgba(10,40,50,.35)';c.beginPath();c.ellipse(0,0,.75,.06,0,0,Math.PI*2);c.fill();
        //(컨셉: 진홍 장갑판 + 검회색 기계 골격 + 은빛 가시 + 보라 발광)
        var RED0='#c4304a',RED1='#8a1c30',RED2='#4a1020',FR='#34373e',FR2='#24262b',SPK='#b8c2d6',PUR='190,90,255';
        function spike(x,y,len,ang,wd,col){c.fillStyle=col||SPK;c.beginPath();c.moveTo(x-Math.sin(ang)*wd,y+Math.cos(ang)*wd);c.lineTo(x+Math.cos(ang)*len,y+Math.sin(ang)*len);c.lineTo(x+Math.sin(ang)*wd,y-Math.cos(ang)*wd);c.closePath();c.fill();}
        leg(p+Math.PI,FR2,'#1c1e22',RED2);
        c.strokeStyle=FR2;c.lineWidth=.035;c.beginPath();c.moveTo(.24,-.62);c.lineTo(.3,-.54);c.lineTo(.36,-.57);c.stroke();   //먼 팔
        //꼬리 (흔들림): 기계 골격 위에 붉은 장갑, 끝으로 은빛 가시
        c.fillStyle=FR;c.beginPath();c.moveTo(-.08,-.74);c.quadraticCurveTo(-.55,-.74+sway,-1.02,-.6+sway*2);c.lineTo(-1,-.57+sway*2);c.quadraticCurveTo(-.55,-.5+sway,-.1,-.45);c.closePath();c.fill();
        for(i=0;i<6;i++){var tx=-.18-i*.14,ty=-.74+i*.024+sway*(i/6)*1.6,tl=.14-i*.015;
            var tg=c.createLinearGradient(0,ty-.05,0,ty+.05);tg.addColorStop(0,RED0);tg.addColorStop(1,RED2);c.fillStyle=tg;
            c.beginPath();c.moveTo(tx+.03,ty-.03);c.lineTo(tx-tl,ty-.02+i*.004);c.lineTo(tx-tl+.02,ty+.045);c.lineTo(tx+.04,ty+.04);c.closePath();c.fill();
            spike(tx-.04,ty-.025,.09-i*.008,-2.2,.02);}
        spike(-1.0,-.59+sway*2,.14,Math.PI-.15,.03);   //꼬리 끝 칼날
        //몸통: 검회색 골격 (갈비 같은 기계 틀) + 붉은 장갑판
        c.save();c.translate(.04,-.6);c.rotate(-.18);
        c.fillStyle=FR;c.beginPath();c.ellipse(0,.02,.33,.19,0,0,Math.PI*2);c.fill();
        c.strokeStyle='#4a4e57';c.lineWidth=.025;c.beginPath();for(i=-3;i<=3;i++){c.moveTo(i*.07,-.08);c.lineTo(i*.07+.02,.17);}c.stroke();   //갈비 골격
        var g=c.createLinearGradient(0,-.24,0,.05);g.addColorStop(0,RED0);g.addColorStop(.6,RED1);g.addColorStop(1,RED2);c.fillStyle=g;
        c.beginPath();c.moveTo(-.36,.0);c.quadraticCurveTo(-.3,-.22,0,-.24);c.quadraticCurveTo(.3,-.22,.36,-.02);c.lineTo(.2,.04);c.lineTo(.05,-.02);c.lineTo(-.12,.05);c.closePath();c.fill();
        c.strokeStyle='rgba(0,0,0,.5)';c.lineWidth=.008;c.beginPath();c.moveTo(-.18,-.2);c.lineTo(-.12,.03);c.moveTo(.08,-.23);c.lineTo(.06,-.01);c.stroke();
        c.fillStyle='rgba(255,200,210,.18)';c.beginPath();c.ellipse(-.02,-.17,.22,.035,0,0,Math.PI*2);c.fill();
        c.restore();
        //등: 붉은 장갑 지느러미 + 은빛 가시 (미사일 발사구, 발사 예고 땐 주황빛)
        for(i=0;i<REX_PLATES.length;i++){var pp=REX_PLATES[i];
            c.fillStyle=i%2?RED1:RED0;c.beginPath();c.moveTo(pp[0]-.08,pp[1]+.03);c.lineTo(pp[0]+.06,pp[1]+.03);c.lineTo(pp[0]-.1,pp[1]-.15-(i==2?.05:0));c.closePath();c.fill();
            spike(pp[0]-.02,pp[1]-.02,.16+(i==2?.06:0),-2.0-i*.06,.025);
            c.fillStyle=R.vent>0?'#ffb04a':'#15161a';c.fillRect(pp[0]-.035,pp[1]+.005,.05,.018);}
        //목 (골격) + 머리 (붉은 투구 + 뒤로 뻗은 뿔)
        c.fillStyle=FR;c.beginPath();c.moveTo(.18,-.74);c.lineTo(.32,-.9);c.lineTo(.42,-.84);c.lineTo(.32,-.6);c.closePath();c.fill();
        c.strokeStyle='#4a4e57';c.lineWidth=.02;c.beginPath();c.moveTo(.24,-.72);c.lineTo(.34,-.84);c.moveTo(.28,-.66);c.lineTo(.38,-.78);c.stroke();
        spike(.3,-.98,.22,-2.75,.035,RED1);spike(.34,-1.0,.16,-2.45,.025,SPK);   //뒤로 뻗은 뿔
        var hg=c.createLinearGradient(0,-1.05,0,-.84);hg.addColorStop(0,RED0);hg.addColorStop(1,RED2);c.fillStyle=hg;
        c.beginPath();c.moveTo(.28,-.97);c.lineTo(.46,-1.05);c.lineTo(.66,-1.0);c.lineTo(.77,-.92);c.lineTo(.75,-.87);c.lineTo(.36,-.85);c.lineTo(.26,-.9);c.closePath();c.fill();
        c.fillStyle=FR2;c.beginPath();c.moveTo(.4,-.92);c.lineTo(.74,-.9);c.lineTo(.74,-.87);c.lineTo(.38,-.87);c.closePath();c.fill();   //윗턱 기계부
        var mo=(R.mouth||0)*.6;
        if(mo>.05){c.globalCompositeOperation='lighter';c.globalAlpha=Math.min(1,mo*2);c.drawImage(bulletSprite('255,60,120'),.45,-1.0,.38,.32);c.globalAlpha=1;c.globalCompositeOperation='source-over';}   //입 안의 불빛
        c.fillStyle='#e4e8f0';for(i=0;i<8;i++){var tx2=.4+i*.043;c.beginPath();c.moveTo(tx2,-.87);c.lineTo(tx2+.02,-.82);c.lineTo(tx2+.035,-.87);c.closePath();c.fill();}   //윗니
        c.save();c.translate(.34,-.86);c.rotate(mo);   //아래턱 (골격 + 붉은 턱판)
        c.fillStyle=FR;c.beginPath();c.moveTo(0,0);c.lineTo(.4,.0);c.lineTo(.38,.05);c.lineTo(.04,.09);c.closePath();c.fill();
        c.fillStyle=RED1;c.beginPath();c.moveTo(.05,.05);c.lineTo(.36,.04);c.lineTo(.3,.08);c.lineTo(.06,.09);c.closePath();c.fill();
        c.fillStyle='#e4e8f0';for(i=0;i<7;i++){var tx3=.07+i*.045;c.beginPath();c.moveTo(tx3,.0);c.lineTo(tx3+.018,-.045);c.lineTo(tx3+.034,0);c.closePath();c.fill();}
        c.restore();
        //가까운 팔 (은빛 발톱) + 다리
        c.strokeStyle=FR;c.lineWidth=.05;c.beginPath();c.moveTo(.22,-.6);c.lineTo(.3,-.5);c.stroke();spike(.3,-.5,.07,.2,.015);spike(.3,-.5,.07,.7,.015);
        leg(p,FR,'#2c2f35',RED0);
        //보라 눈 + 관절·노심 발광
        c.globalCompositeOperation='lighter';c.drawImage(bulletSprite(PUR),.45,-1.0,.09,.09);
        c.globalAlpha=.7;c.drawImage(bulletSprite(PUR),-.06,-.55,.08,.08);
        var cr=.06+.015*Math.sin(t*.15);c.globalAlpha=.85;c.drawImage(bulletSprite(PUR),REX_CORE[0]-cr,REX_CORE[1]-cr,cr*2,cr*2);c.globalAlpha=1;c.globalCompositeOperation='source-over';
    }
    function drawRex(c,b,alpha){
        var h=b.s*b.scale;if(h<4)return;
        c.save();c.globalAlpha=alpha;c.translate(b.x+(b.jx||0),b.y+(b.jy||0));if(b.tilt)c.rotate(b.tilt*b.dir);c.scale(b.dir*h,h);
        if(rexImg){c.drawImage(rexImg,-REX_IW/2,-REX_IH,REX_IW,REX_IH);var mo2=b.mouth||0;if(mo2>.05){c.globalCompositeOperation='lighter';c.globalAlpha=Math.min(1,mo2);c.drawImage(bulletSprite('255,60,130'),REX_MOUTH[0]-.15,REX_MOUTH[1]-.12,.3,.24);c.globalAlpha=1;c.globalCompositeOperation='source-over';}}else rexBody(c,b,b.t);
        c.restore();
        //미사일 예고: 등 판이 주황빛
        if(b.atk==='missiles'&&b.at<26){c.save();c.globalCompositeOperation='lighter';for(var i=0;i<REX_PLATES.length;i++){var p=rexPt(REX_PLATES[i]),r=h*.05*(Math.floor(b.t/3)%2?1:.75);c.drawImage(bulletSprite('255,150,50'),p.x-r,p.y-r,r*2,r*2);}c.restore();}
        if(b.atk==='breath'&&b.at<(b.chargeEnd||0)){var m=rexPt(REX_MOUTH),q=b.at/b.chargeEnd,cr=h*(.04+.12*q);c.save();c.globalCompositeOperation='lighter';c.globalAlpha=.6+.4*Math.sin(b.t*.8);c.drawImage(bulletSprite('255,60,130'),m.x-cr*2,m.y-cr*2,cr*4,cr*4);c.restore();}
        if(b.hit>0){b.hit--;c.save();c.globalCompositeOperation='lighter';c.globalAlpha=.2;c.drawImage(bulletSprite('255,240,220'),b.x-h*.6,b.y-h*1.05,h*1.2,h*.95);c.restore();}
        if(b.surge&&b.atk&&!b.dying){c.save();c.globalCompositeOperation='lighter';c.globalAlpha=.18+.12*Math.sin(b.t*.9);c.drawImage(bulletSprite('255,90,30'),b.x-h*.8,b.y-h*1.15,h*1.6,h*1.2);c.restore();if(b.t%4===0)K.arcs(b.x,b.y-h*.6,h*.5,1,'255,160,80');}
        if(b.dying&&b.dying<REX_BOOM){var hk=b.dying>REX_IMP?(b.dying-REX_IMP)/(REX_BOOM-REX_IMP):.15+.2*Math.random();c.save();c.globalCompositeOperation='lighter';c.globalAlpha=hk;c.drawImage(bulletSprite(PAL_REX.m),b.x-h*.8,b.y-h*1.1,h*1.6,h*1.15);c.restore();}
    }
    //폭발 때 조각낼 그림: 지금 모습을 따로 한 장 그림
    function rexCanvas(b){var h=b.s*b.scale,cw=Math.ceil(h*2.1),ch=Math.ceil(h*1.15),cv=document.createElement('canvas');cv.width=cw;cv.height=ch;var g=cv.getContext('2d');g.translate(cw/2,ch*.97);if(b.tilt)g.rotate(b.tilt*b.dir);g.scale(b.dir*h,h);rexBody(g,b,b.t);return{cv:cv,x:b.x-cw/2,y:b.y-ch*.97};}

    // ================= 흐름 연결 =================
    var baseBlast=gdFinalBlastUpdate;gdFinalBlastUpdate=function(){var r=baseBlast.apply(this,arguments);if(status==2&&gdStage===4)s4WinTick();return r;};
    //옛 보스 둘을 쓰러뜨리면 원래 수송함/합체 보스 -> 스테이지 04 에선 중간 보스
    var baseFoeShipStart=foeShipStart;foeShipStart=function(){if(gdStage>=4){if(!mid&&!boss)midStart();return;}return baseFoeShipStart.apply(this,arguments);};
    var baseFusionStart=gdFactoryFusionStart;gdFactoryFusionStart=function(){if(gdStage>=4){if(!mid&&!boss)midStart();return;}return baseFusionStart.apply(this,arguments);};
    function count(t){return enemy_array.filter(function(q){return q&&q.enemy_type==t&&q.enemyy!=null;}).length;}
    var baseMinor=gdMinorSpawner;
    gdMinorSpawner=function(){
        if(gdStage===4&&status==2){
            if(gameTime<s4LastTime)s4Reset();s4LastTime=gameTime;
            if(!s4Primed){s4Primed=true;nextBird=gameTime+150;nextDino=gameTime+200;nextFish=gameTime+90;}
            nextTank=gameTime+1500;nextSentry=gameTime+1500;   //(강 위를 달리는 탱크·공장 감시 로봇은 이 구역에 없음: 대신 랩터·시조새·날치)
            var calm=player_size<=140&&!gdFinalStage&&!mid&&!boss&&!s4Win&&!gdVictory;
            if(calm&&gameTime>=nextBird){nextBird=gameTime+240+Math.floor(Math.random()*160);if(count(20)<3)birdStart();}
            if(calm&&gameTime>=nextDino){nextDino=gameTime+220+Math.floor(Math.random()*150);if(count(21)<3)dinoStart();}
            if(calm&&gameTime>=nextFish){nextFish=gameTime+200+Math.floor(Math.random()*140);var nf=1+Math.floor(Math.random()*3);for(var i=0;i<nf&&count(22)<5;i++)(function(dl){setTimeout(function(){if(gdStage===4&&status==2&&!gdFinalStage)fishStart();},dl);})(i*260);}
            //중간 보스가 쓰러진 뒤 잠시 후 최종 보스가 폭포에서 나옴
            if(s4After&&gameTime>=s4After&&!boss){s4After=0;bossStart();}
        }
        return baseMinor.apply(this,arguments);
    };
    var basePos=gdEnemyPosition;
    function s4Endgame(){return gdStage===4&&((boss&&boss.dying)||s4Win||gdVictory);}
    gdEnemyPosition=function(e){
        if(e&&gdStage===4&&e.enemy_type!=24&&s4Endgame()){kill(e);return 'handled';}
        if(e&&e.enemy_type>=20&&e.enemy_type<=24){
            if(e.enemy_type==23){midUpdate(e);return 'handled';}
            if(e.enemy_type==24){bossUpdate(e);return 'handled';}
            if(!e.gdNat||e.enemyy==null){e.gdRect=null;return 'handled';}
            if(e.enemy_type==20)birdUpdate(e);else if(e.enemy_type==21)dinoUpdate(e);else fishUpdate(e);
            return 'handled';}
        return basePos.apply(this,arguments);
    };
    var baseDamage=damageEnemy;
    damageEnemy=function(e,dmg){
        if(e&&e.enemy_type>=20&&e.enemy_type<=22){var r=e.gdRect;minorDamage(e,dmg);if(!e.gdSentry&&e.gdNat){var kind=e.gdNat.kind;e.gdNat=null;if(r){gameScore=parseInt(gameScore)+(kind==='dino'?140:(kind==='bird'?110:60));if(fx())fx().boom(r.x+r.w/2,r.y+r.h/2,r.w*.8,false);if(kind==='fish')splash(r.x+r.w/2,r.y+r.h/2,r.w*.5);if(Math.random()<.18&&fx())fx().dropCapsule(r.x+r.w/2,r.y+r.h/2);}}return;}
        if(e&&e.enemy_type==23&&mid&&mid.e===e){if(mid.dying||mid.t<150)return;mid.life-=Math.max(.5,dmg);mid.hit=4;if(mid.life<=0){mid.life=0;mid.dying=1;mid.atk=null;mid.aim=false;eBullets=[];eLasers=[];gameScore=parseInt(gameScore)+7000;}return;}
        if(e&&e.enemy_type==24&&boss&&boss.e===e){if(boss.dying||boss.phase!=='fight')return;boss.life-=Math.max(.5,dmg);boss.hit=4;if(boss.life<=0){boss.life=0;boss.dying=1;boss.atk=null;eBullets=[];eLasers=[];gameScore=parseInt(gameScore)+15000;gdCaption(FEM?'쓰러진다…! 전부 날아가!':'놈이 무너진다…! 피해라!');}return;}
        return baseDamage.apply(this,arguments);
    };
    //개발/테스트: ?boss=s4mid 는 중간 보스, ?boss=s4final 은 최종 보스부터
    try{var bp=new URLSearchParams(location.search).get('boss');if(bp==='s4mid'||bp==='s4final'){var wait=setInterval(function(){if(typeof status!=='undefined'&&status==2&&gameTime>60&&player_size<=140){clearInterval(wait);if(bp==='s4mid')midStart();else bossStart();}},300);}}catch(err){}
    window.__gdS4={mid:function(){midStart();},boss:function(){bossStart();},bird:birdStart,dino:dinoStart,fish:fishStart,state:function(){return{mid:mid,boss:boss,win:s4Win};}};   //(개발용)
})();
