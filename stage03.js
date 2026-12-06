/* Stage 03: 콜로니 중앙 코어 접근 통제 구역 (R-15). stage01.js, stage02.js 다음에 불러옴.
   - 배경: js/city.js 의 GDCity.drawCore (불타는 구역 + 도로 끝 원형 게이트)
   - 날아드는 파괴 잔해 (enemy_type 17): 멀리 떠다니다가 플레이어 쪽으로 돌진
   - 중간 보스 HEAVY ARSENAL (enemy_type 18): 남색 미사일 로봇, 어깨·허리·무릎 포드에서 미사일
   - 최종 보스 OBLITERATOR (enemy_type 19): 보라색 팔 캐논 로봇, 상상 이상의 캐논 레이저 + 미사일 무더기 */
(function(){
    if(window.__gdStage03Loaded)return;window.__gdStage03Loaded=true;
    function W(){return theCanvas.clientWidth;}function H(){return theCanvas.clientHeight;}
    function snd(s){try{s.currentTime=0;s.play();}catch(e){}}
    function canHitPlayer(){return gameTime>=playerInvulUntil&&gameTime>=dashInvulUntil&&ready_time<=0&&!window.__gdDying;}
    function fx(){return window.GDFx||null;}

    // ---------- 그림 불러오기 ----------
    function load(src,onload){var im=new Image();im.onload=function(){if(onload)onload(im);};im.src=src;return im;}
    var debrisImgs=[1,2,3,4,5].map(function(n){return load('./img/stage3_debris'+n+'.png');});
    window.__gdCoreDebrisImgs=debrisImgs;
    window.__gdCoreGateImg=load('./img/stage3_gate.png');
    var midImg=load('./img/stage3_midboss.png'),bossImg=load('./img/stage3_boss.webp',function(im){bossClean=cleanWhite(im);});
    var bossClean=null;
    // 최종 보스 그림 가장자리에 남은 흰 조각: 투명한 바깥과 이어진 흰색만 지움
    function cleanWhite(im){
        try{var w=im.naturalWidth,h=im.naturalHeight,cv=document.createElement('canvas');cv.width=w;cv.height=h;var cx=cv.getContext('2d',{willReadFrequently:true});cx.drawImage(im,0,0);
            var id=cx.getImageData(0,0,w,h),d=id.data,seen=new Uint8Array(w*h),q=new Uint32Array(w*h),hd=0,tl=0;
            function ok(n){var p=n*4;if(d[p+3]<12)return true;var r=d[p],g=d[p+1],b=d[p+2];return Math.min(r,g,b)>200&&Math.max(r,g,b)-Math.min(r,g,b)<30;}
            function push(n){if(seen[n]||!ok(n))return;seen[n]=1;q[tl++]=n;}
            for(var n=0;n<w*h;n++)if(d[n*4+3]<12)push(n);
            while(hd<tl){var k=q[hd++],kx=k%w;if(kx>0)push(k-1);if(kx<w-1)push(k+1);if(k>=w)push(k-w);if(k+w<w*h)push(k+w);}
            for(var z=0;z<w*h;z++)if(seen[z])d[z*4+3]=0;cx.putImageData(id,0,0);return cv;}catch(err){return im;}
    }
    function ready(im){return im&&im.complete!==false&&(im.naturalWidth||im.width);}

    // ---------- 스테이지 03 곡 ----------
    window.gdStage3Track=function(){if(!window.__coreTrack)window.__coreTrack=GDMusic.track('core',{volume:.62});return window.__coreTrack;};
    setTimeout(function(){try{if(gdStage>=2&&!window.__coreTrack)window.__coreTrack=GDMusic.track('core',{volume:.62});}catch(e){}},3000);   //미리 녹음 준비
    var baseNextStage=gdNextStage;
    gdNextStage=function(){var r=baseNextStage.apply(this,arguments);if(gdStage>=3){try{if(audio&&audio!==window.gdStage3Track()&&audio.pause)audio.pause();audio=window.gdStage3Track();audio.volume=.62;audio.currentTime=0;audio.play();}catch(e){}s3Reset();gdCaption(FEM?'여기가 중앙 코어 구역… 온통 불타고 있어!':'중앙 코어 접근 통제 구역이다. 전부 불타고 있군.');}return r;};
    function s3Reset(){mid=null;boss=null;nextDebris=0;s3After=0;s3Primed=false;}

    // ---------- 날아드는 파괴 잔해 (enemy_type 17) ----------
    var nextDebris=0,s3Primed=false,s3LastTime=-1;
    function debrisStart(){
        var e=foeMakeEnemy(17);if(!e)return;var w=W(),h=H(),v=window.__gdCoreView||{vx:w/2,vy:h/4},pc=playerCenter(),dir=Math.random()<.5?-1:1;
        var d={t:0,phase:'drift',img:Math.floor(Math.random()*5),x:v.vx+dir*w*(.25+Math.random()*.25),y:v.vy-h*(.03+Math.random()*.08),vx:-dir*(1.2+Math.random()*1.4),
            drift:50+Math.floor(Math.random()*60),dur:95+Math.floor(Math.random()*35),s:w*.04,spin:(Math.random()-.5)*.25,rot:Math.random()*6,life:3};
        e.gdDebris=d;e.gdSentry=d;e.enemyx=0;e.enemyy=0;e.enemyw=10;e.enemyh=10;e.enemy_life=d.life;
    }
    function debrisUpdate(e){
        var d=e.gdDebris;if(!d||e.enemyy==null){e.gdRect=null;return;}
        var c=Context,w=W(),h=H();d.t++;d.rot+=d.spin;
        if(d.phase==='drift'){d.x+=d.vx;d.y+=Math.sin(d.t*.05)*.4;
            if(d.t>=d.drift){var pc=playerCenter();d.phase='rush';d.t=0;d.sx=d.x;d.sy=d.y;d.s0=d.s;d.tx=pc.x+(Math.random()-.5)*w*.12;d.ty=pc.y;d.spin*=2.2;
                popText.push({x:d.x,y:d.y-24,text:'!',t:0,col:'#ff6a4a'});snd(window.warp_sound);}}
        else{var k=Math.min(1,d.t/d.dur),kk=k*k*k;d.x=d.sx+(d.tx-d.sx)*kk;d.y=d.sy+(d.ty-d.sy)*kk;d.s=d.s0+(w*.24-d.s0)*kk;
            //도착 지점 경고 표시 (붉은 원이 좁혀짐)
            c.save();c.strokeStyle='rgba(255,70,50,'+(.35+.4*k)+')';c.lineWidth=2;c.setLineDash([8,6]);c.beginPath();c.arc(d.tx,d.ty,20+60*(1-k),0,Math.PI*2);c.stroke();c.setLineDash([]);c.restore();
            if(k>=1){var pc2=playerCenter();if(Math.abs(pc2.x-d.x)<playerWidth*.35+d.s*.3&&Math.abs(pc2.y-d.y)<playerHeight*.35+d.s*.3&&canHitPlayer()){hitPlayerBy(e);burst(pc2.x,pc2.y,'255,140,90',16);}
                if(fx())fx().boom(d.x,d.y,d.s*.6,false);e.enemyy=null;e.gdRect=null;e.gdSentry=null;e.gdDebris=null;return;}}
        var im=debrisImgs[d.img];if(ready(im)){var iw=im.naturalWidth,ih=im.naturalHeight,dh=d.s*ih/Math.max(iw,ih),dw=d.s*iw/Math.max(iw,ih);
            c.save();c.translate(d.x,d.y);c.rotate(d.rot);
            if(d.phase==='rush'){c.globalCompositeOperation='lighter';c.globalAlpha=.55;c.drawImage(bulletSprite('255,110,40'),-d.s*.7,-d.s*.7,d.s*1.4,d.s*1.4);c.globalCompositeOperation='source-over';c.globalAlpha=1;}   //불붙은 잔해
            c.drawImage(im,-dw/2,-dh/2,dw,dh);c.restore();}
        if(d.phase==='rush'&&d.s>w*.06){e.gdRect={x:d.x-d.s*.4,y:d.y-d.s*.4,w:d.s*.8,h:d.s*.8};e.enemyx=e.gdRect.x;e.enemyy=e.gdRect.y;e.enemyw=e.gdRect.w;e.enemyh=e.gdRect.h;e.enemy_life=d.life;}
        else{e.gdRect=null;e.enemyx=-9999;e.enemyy=-9999;e.enemyw=1;e.enemyh=1;}
    }

    // ---------- 공통: 보스 체력 막대 ----------
    function drawGauge(b,label,col0,col1){
        if(!b||b.t<50)return;var c=Context,w=W(),bw=w*.62,bx=(w-bw)/2+w*.06,by=182,bh=16,k=Math.max(0,b.life/b.maxLife);
        c.save();c.globalAlpha=b.dying?Math.max(0,1-b.dying/50):Math.min(1,(b.t-50)/30);
        c.font='bold 18px Arial';c.textAlign='center';c.fillStyle='#ff8a7a';c.fillText(label,w/2,by-8);
        c.fillStyle='rgba(20,10,12,.75)';c.fillRect(bx-3,by-3,bw+6,bh+6);
        var g=c.createLinearGradient(bx,0,bx+bw,0);g.addColorStop(0,col0);g.addColorStop(1,col1);c.fillStyle=g;c.fillRect(bx,by,bw*k,bh);
        c.strokeStyle='rgba(255,200,180,.8)';c.lineWidth=1.5;c.strokeRect(bx-3,by-3,bw+6,bh+6);
        c.fillStyle='rgba(0,0,0,.35)';for(var i=1;i<10;i++)c.fillRect(bx+bw*i/10,by,1.5,bh);c.restore();
    }
    function bossSetRect(b,e,x,y,w,h){e.gdRect={x:x,y:y,w:w,h:h};e.enemyx=x;e.enemyy=y;e.enemyw=w;e.enemyh=h;e.enemy_life=b.life;}
    function clearMinions(keep){for(var i=0;i<enemy_array.length;i++){var q=enemy_array[i];if(q&&q!==keep&&q.enemyy!=null&&q.enemy_type>0){q.enemyy=null;q.gdRect=null;}}}

    // ---------- 공통: 원근감 있는 이동 + 등 뒤 엔진 분출 ----------
    //b.z: 깊이 (1 = 기본, 클수록 앞으로 다가와 커지고 아래로, 작을수록 뒤로 물러나 작아지고 위로)
    function bossDrift(b,w,h,o){
        if(--b.mvT<=0){b.mvT=o.tmin+Math.floor(Math.random()*o.tvar);var nx=w*(o.xl+Math.random()*(o.xr-o.xl));if(Math.abs(nx-b.x)<w*.12)nx=b.x<w/2?nx+w*.2:nx-w*.2;b.tx=Math.max(w*o.xl,Math.min(w*o.xr,nx));b.tz=o.zl+Math.random()*(o.zr-o.zl);}
        var acc=o.acc*(b.atk?o.atkSlow:1);
        b.vx+=(b.tx-b.x)*acc;b.vx*=.93;b.vz+=(b.tz-b.z)*acc;b.vz*=.93;
        var mx=o.maxV*w/400;if(b.vx>mx)b.vx=mx;if(b.vx<-mx)b.vx=-mx;
        b.x+=b.vx;b.z+=b.vz;
        b.speed=Math.min(1.6,Math.abs(b.vx)/(w/400)*.55+Math.abs(b.vz)*90);   //엔진 세기
    }
    var trail=[];
    //불꽃 기둥 하나: (x,y)에서 ang 방향으로 len 길이
    function drawThrust(c,x,y,ang,len,wid,rgb,t){
        var fl=.85+.15*Math.sin(t*1.7+x)+Math.random()*.08;len*=fl;
        c.save();c.translate(x,y);c.rotate(ang);c.globalCompositeOperation='lighter';
        c.globalAlpha=.75;c.drawImage(bulletSprite(rgb),-wid*.3,-wid,len+wid*.6,wid*2);
        c.globalAlpha=.9;c.drawImage(bulletSprite('255,250,240'),-wid*.2,-wid*.45,len*.55,wid*.9);
        c.globalAlpha=.6;c.drawImage(bulletSprite(rgb),-wid*.9,-wid*.9,wid*1.8,wid*1.8);   //분사구 빛
        c.restore();
    }
    //분사구에서 흩어지는 불티 (움직일수록 많이)
    function emitTrail(x,y,ang,sp,rgb,n){
        for(var i=0;i<n;i++){if(trail.length>90)trail.shift();var a=ang+(Math.random()-.5)*.5,v=(2+Math.random()*3)*sp;trail.push({x:x,y:y,vx:Math.cos(a)*v,vy:Math.sin(a)*v,t:0,life:14+Math.random()*12,r:3+Math.random()*5,rgb:rgb});}
    }
    function drawTrail(c){
        if(!trail.length)return;c.save();c.globalCompositeOperation='lighter';
        for(var i=trail.length-1;i>=0;i--){var p=trail[i];p.t++;p.x+=p.vx;p.y+=p.vy;p.vx*=.92;p.vy*=.92;if(p.t>=p.life){trail.splice(i,1);continue;}var k=1-p.t/p.life,r=p.r*(1+p.t*.08);c.globalAlpha=k*.8;c.drawImage(bulletSprite(p.rgb),p.x-r,p.y-r,r*2,r*2);}
        c.restore();
    }
    //움직이는 반대쪽으로 기울어진 분사 방향 (기본은 아래쪽)
    function thrustAng(b,base){return base+Math.max(-1,Math.min(1,b.vx/(W()/400)*.32));}

    // ---------- 중간 보스: HEAVY ARSENAL (enemy_type 18) ----------
    var mid=null;
    //미사일 포드 위치 (그림 비율): 왼/오른 어깨, 왼/오른 허리, 무릎
    var MID_PODS=[[.17,.10],[.80,.09],[.24,.40],[.73,.42],[.38,.62]];
    function midStart(){
        var e=foeMakeEnemy(18);if(!e)return;clearMinions(e);eBullets=[];eLasers=[];gdFinalStage=true;
        mid={e:e,t:0,life:1300,maxLife:1300,x:W()*.5,y:-H()*.5,ty:H()*.09,s:H()*.30,s0:H()*.30,cd:90,atk:null,at:0,hit:0,dying:0,face:1,vx:0,vz:0,z:1,tz:1,tx:W()*.5,mvT:40,speed:0};
        e.enemyx=0;e.enemyy=0;e.enemyw=10;e.enemyh=10;e.enemy_life=mid.life;
        popText.push({x:W()/2,y:H()*.2,text:'WARNING!!  HEAVY ARSENAL',t:0,col:'#ff6a4a'});
        gdCaption(FEM?'미사일투성이 중무장 기체야! 포드가 빛나면 피해!':'중무장 기체 접근! 포드가 빛나면 미사일이 온다!');
        snd(window.alam_sound);setTimeout(function(){try{alam_sound.pause();}catch(e){}},1600);
    }
    function midPod(i){var b=mid,w=b.s*midImg.naturalWidth/midImg.naturalHeight,p=MID_PODS[i];return{x:b.x+(p[0]-.5)*w*b.face,y:b.y+p[1]*b.s};}
    function midUpdate(e){
        var b=mid;if(!b||b.e!==e){e.enemyy=null;e.gdRect=null;return;}
        var c=Context,w=W(),h=H(),pc=playerCenter();b.t++;gdEnsureListed(e,false);
        if(b.dying){b.dying++;var cx=b.x,cy=b.y+b.s*.45,F=fx();
            if(F){if(b.dying===2)F.boom(cx,cy,b.s*.55,true);if(b.dying>6&&b.dying<70&&b.dying%12===0)F.boom(cx+(Math.random()-.5)*b.s*.5,cy+(Math.random()-.5)*b.s*.7,b.s*.3,false);if(b.dying===80)F.boom(cx,cy,b.s*.9,true);}
            if(b.dying<80)drawMid(c,b,Math.max(0,1-b.dying/80));
            if(b.dying>84){e.enemyy=null;e.gdRect=null;mid=null;s3After=gameTime+150;gdCaption(FEM?'해치웠어…! 잠깐, 게이트가 열리고 있어!':'격파… 아니, 게이트가 열린다. 뭔가 나온다!');}
            return;}
        //등장: 위에서 내려옴
        if(b.y<b.ty-1&&b.t<200){b.y+=(b.ty-b.y)*.04;b.speed=1.2;}
        else{//앞뒤·좌우로 떠다니며 이동 (공격 중엔 느리게). 다가오면 커지고 아래로, 물러나면 작아지고 위로
            bossDrift(b,w,h,{tmin:70,tvar:70,xl:.22,xr:.78,zl:.78,zr:1.28,acc:.0016,atkSlow:.45,maxV:3.2});
            if(b.mvT>20&&Math.random()<.004)b.tx=pc.x;   //가끔 플레이어 쪽으로 붙음
            b.y=b.ty+(b.z-1)*h*.26+Math.sin(b.t*.05)*h*.012;}
        b.s=b.s0*b.z;
        b.face=pc.x<b.x?1:-1;
        if(b.t>120&&!b.atk&&--b.cd<=0){var r=Math.random(),rage=b.life<b.maxLife*.5;b.atk=r<.42?'salvo':(r<.72?'spray':'homing');b.at=0;}
        if(b.atk){b.at++;var lv=b.life<b.maxLife*.5;
            if(b.atk==='salvo'){   //어깨 포드: 30프레임 빛난 뒤 미사일 두 번 (화나면 세 번)
                if(b.at>=30&&(b.at-30)%16===0&&(b.at-30)/16<(lv?3:2)){for(var s=0;s<2;s++){var p=midPod(s);for(var k=-2;k<=2;k++)eShoot(e,p.x,p.y,angTo(p.x,p.y,pc.x,pc.y)+k*.16+(s?.05:-.05),4.6,'rocket');}gdEnemySfx('rocket');camKick=Math.max(camKick||0,.15);}
                if(b.at>30+16*(lv?3:2))b.atk=null;}
            else if(b.atk==='spray'){   //허리 포드: 부채꼴 탄 세 번
                if(b.at>=24&&b.at%14===10&&b.at<70){for(var s2=2;s2<4;s2++){var q=midPod(s2),base=angTo(q.x,q.y,pc.x,pc.y);for(var j=-3;j<=3;j++)eShoot(e,q.x,q.y,base+j*.14,3.6,'spread');}gdEnemySfx('spread');}
                if(b.at>76)b.atk=null;}
            else{   //무릎·어깨 포드: 유도 미사일
                if(b.at===28||b.at===44){for(var s3=0;s3<3;s3++){var o=midPod(s3===2?4:s3);eShoot(e,o.x,o.y,angTo(o.x,o.y,pc.x,pc.y)+(Math.random()-.5)*1.4,2.6,'homing');}gdEnemySfx('rocket');}
                if(b.at>60)b.atk=null;}
            if(!b.atk)b.cd=(lv?55:80)+Math.floor(Math.random()*40);}
        drawMid(c,b,1);
        var iw=b.s*midImg.naturalWidth/midImg.naturalHeight;bossSetRect(b,e,b.x-iw*.42,b.y+b.s*.05,iw*.84,b.s*.85);
        drawGauge(b,'HEAVY ARSENAL','#3d5bd6','#ff8a3a');
    }
    function drawMid(c,b,alpha){
        if(!ready(midImg))return;var ih=b.s,iw=ih*midImg.naturalWidth/midImg.naturalHeight;
        c.save();c.globalAlpha=alpha;
        //등 뒤 엔진(어깨 뒤에서 몸 바깥으로 삐져나옴)과 발바닥 분사: 움직일수록 길고 굵게
        if(!b.dying||b.dying<30){var sp=.35+(b.speed||0),ta=thrustAng(b,Math.PI/2),RGB='110,170,255';
            var backs=[[.20,.14,.5],[.78,.14,-.5]];
            for(var i=0;i<backs.length;i++){var bx=b.x+(backs[i][0]-.5)*iw*b.face,by=b.y+backs[i][1]*ih,ang=ta+backs[i][2]*b.face*.6;
                drawThrust(c,bx,by,ang,ih*(.16+.22*sp),ih*.05,RGB,b.t);if(b.speed>.25&&!b.dying)emitTrail(bx+Math.cos(ang)*ih*.15,by+Math.sin(ang)*ih*.15,ang,.6+b.speed*.5,RGB,b.speed>.8?2:1);}
            var feet=[[.36,.97],[.63,.98]];
            for(var f=0;f<feet.length;f++)drawThrust(c,b.x+(feet[f][0]-.5)*iw*b.face,b.y+feet[f][1]*ih,ta,ih*(.10+.14*sp),ih*.04,RGB,b.t+f*3);}
        drawTrail(c);c.globalAlpha=alpha;c.globalCompositeOperation='source-over';
        c.translate(b.x,b.y);c.scale(b.face,1);gdDrawSized(c,midImg,-iw/2,0,iw,ih);c.scale(b.face,1);c.translate(-b.x,-b.y);
        //공격 직전 포드가 주황빛으로 빛남 (예고)
        if(b.atk&&b.at<34&&!b.dying){c.globalCompositeOperation='lighter';var pods=b.atk==='salvo'?[0,1]:(b.atk==='spray'?[2,3]:[0,1,4]);for(var i=0;i<pods.length;i++){var p=midPod(pods[i]),r=ih*(.04+.05*b.at/34)*(Math.floor(b.t/3)%2?1:.8);c.drawImage(bulletSprite('255,150,50'),p.x-r,p.y-r,r*2,r*2);}}
        if(b.hit>0){b.hit--;c.globalCompositeOperation='lighter';c.globalAlpha=.25*alpha;c.drawImage(bulletSprite('255,240,220'),b.x-iw*.6,b.y+ih*.1,iw*1.2,ih*.8);}
        c.restore();
    }

    // ---------- 최종 보스: OBLITERATOR (enemy_type 19) ----------
    var boss=null,s3After=0;
    var MUZZLE=[.28,.25],BACK_PODS=[[.62,.10],[.80,.27],[.50,.05]];
    function bossStart(){
        var e=foeMakeEnemy(19);if(!e)return;clearMinions(e);eBullets=[];eLasers=[];gdFinalStage=true;
        var v=window.__gdCoreView||{gx:W()/2,gy:H()*.2};
        boss={e:e,t:0,life:2600,maxLife:2600,x:v.gx,y:v.gy,scale:.12,s:H()*.42,s0:H()*.42,tx:W()*.5,cd:120,atk:null,at:0,hit:0,dying:0,face:1,phase:'emerge',step:0,rage:false,vx:0,vz:0,z:1,tz:1,mvT:30,speed:0};
        e.enemyx=0;e.enemyy=0;e.enemyw=10;e.enemyh=10;e.enemy_life=boss.life;
        popText.push({x:W()/2,y:H()*.2,text:'WARNING!!!  OBLITERATOR',t:0,col:'#d07bff'});
        gdCaption(FEM?'저게 뭐야… 팔의 캐논이 빛나면 절대 그 앞에 있으면 안 돼!':'괴물이 나왔다… 캐논이 빛나면 그 줄에서 무조건 벗어나라!');
        snd(window.alam_sound);setTimeout(function(){try{alam_sound.pause();}catch(e){}},2400);
        try{if(window.__finalTrack){if(audio&&audio!==window.__finalTrack&&audio.fadeOut)audio.fadeOut(1);audio=window.__finalTrack;audio.volume=.85;audio.currentTime=0;audio.play();}}catch(err){}
    }
    function bossImgNow(){return bossClean||(ready(bossImg)?bossImg:null);}
    function bossPt(p){var b=boss,im=bossImgNow(),ih=b.s*b.scale,iw=im?ih*(im.width||im.naturalWidth)/(im.height||im.naturalHeight):ih*.7;return{x:b.x+(p[0]-.5)*iw*b.face,y:b.y-ih+p[1]*ih};}   //b.y = 발 위치
    function bossUpdate(e){
        var b=boss;if(!b||b.e!==e){e.enemyy=null;e.gdRect=null;return;}
        var c=Context,w=W(),h=H(),pc=playerCenter();b.t++;gdEnsureListed(e,false);
        if(b.dying){b.dying++;var cx=b.x,cy=b.y-b.s*.5,F=fx();
            if(F){if(b.dying===2){F.boom(cx,cy,b.s*.6,true);eBullets=[];eLasers=[];}if(b.dying>6&&b.dying<100&&b.dying%10===0)F.boom(cx+(Math.random()-.5)*b.s*.5,cy+(Math.random()-.5)*b.s*.8,b.s*(.25+Math.random()*.15),false);if(b.dying===104){F.boom(cx,cy,Math.max(w,h)*.38,true);F.ring(cx,cy,Math.max(w,h)*1.2,28);}}
            if(b.dying<20){b.x+=Math.sin(b.dying*1.9)*4;}
            if(b.dying<104)drawBoss(c,b,Math.max(0,1-Math.max(0,b.dying-60)/44));
            if(b.dying>150){e.enemyy=null;e.gdRect=null;boss=null;gdFinalStage=false;gdVictoryStart();}
            return;}
        if(b.phase==='emerge'){   //게이트에서 걸어 나옴: 작게 -> 크게, 한 걸음마다 땅이 울림
            var k=Math.min(1,b.t/220),ek=k*k*(3-2*k),v=window.__gdCoreView||{gx:w/2,gy:h*.2};
            b.scale=.12+.88*ek;b.x=v.gx+(w*.5-v.gx)*ek;b.y=(v.gy+b.s*.12)+(h*.52-(v.gy+b.s*.12))*ek;
            if(b.t%44===0){shakeUntil=Math.max(shakeUntil||0,gameTime+10+Math.floor(14*ek));camKick=Math.max(camKick||0,.2+.5*ek);snd(window.crash01_sound);try{gdVibrate(60);}catch(err){}}
            if(k>=1){b.phase='fight';b.scale=1;}}
        else{
            if(!b.rage&&b.life<b.maxLife*.45){b.rage=true;popText.push({x:b.x,y:b.y-b.s*1.05,text:'OVERDRIVE',t:0,col:'#ff4a6a'});gdCaption(FEM?'더 사나워졌어! 레이저랑 미사일이 같이 와!':'출력이 오른다! 레이저와 미사일을 동시에 쏜다!');}
            //등 뒤 엔진을 뿜으며 앞뒤·좌우로 미끄러지듯 이동 (공격 중엔 느리게, 화나면 더 크게·빠르게)
            bossDrift(b,w,h,{tmin:b.rage?60:80,tvar:70,xl:.26,xr:.74,zl:.82,zr:b.rage?1.22:1.14,acc:b.rage?.0015:.0012,atkSlow:.35,maxV:b.rage?3:2.4});
            var lift=Math.min(1,b.speed/1.1)*h*.035;   //빠르게 움직이면 살짝 떠오름
            b.hover=(b.hover||0)+(lift-(b.hover||0))*.08;
            b.y=h*.52+(b.z-1)*h*.32-b.hover;b.s=b.s0*b.z;
            b.step++;if(b.speed>.35&&b.hover<h*.012&&b.step%34===0){shakeUntil=Math.max(shakeUntil||0,gameTime+6);camKick=Math.max(camKick||0,.12);}
            b.face=pc.x<b.x?1:-1;
            if(!b.atk&&--b.cd<=0){var pool=b.rage?['cannon','barrage','burst','combo','combo']:['cannon','barrage','barrage','burst'];var pick=pool[Math.floor(Math.random()*pool.length)];if(pick===b.last&&Math.random()<.6)pick=pool[(pool.indexOf(pick)+1)%pool.length];b.atk=pick;b.last=pick;b.at=0;}
            if(b.atk)bossAttack(b,e,pc);}
        drawBoss(c,b,1);
        if(b.phase==='fight'){var im=bossImgNow(),ih=b.s,iw=im?ih*(im.width||im.naturalWidth)/(im.height||im.naturalHeight):ih*.7;bossSetRect(b,e,b.x-iw*.36,b.y-ih*.95,iw*.72,ih*.9);}
        else{e.gdRect=null;e.enemyx=-9999;e.enemyy=-9999;e.enemyw=1;e.enemyh=1;}
        drawGauge(b,'OBLITERATOR','#7a2bd6','#ff3a5c');
    }
    function bossAttack(b,e,pc){
        b.at++;var done=false,mz=bossPt(MUZZLE);
        if(b.atk==='cannon'||(b.atk==='combo'&&b.at<=1)){
            //캐논 레이저: 충전(조준선이 따라오다 마지막에 고정) -> 화면을 가르는 거대한 붉은 빛줄기 (맞으면 큰 피해)
            if(b.at===1){var ch=b.rage?58:76;eLasers.push({owner:null,big:true,wave:true,posFn:function(){return boss&&!boss.dying?bossPt(MUZZLE):null;},t:0,ang:null,hit:false,w:b.rage?150:128,ch:ch,fire:72,rgb:'255,40,80'});gdEnemySfx('lcharge');b.chargeEnd=ch;popText.push({x:mz.x,y:mz.y-40,text:'ANNIHILATION CANNON',t:0,col:'#ff5a7a'});}
            if(b.at===b.chargeEnd){camKick=Math.max(camKick||0,.9);shakeUntil=Math.max(shakeUntil||0,gameTime+40);try{gdVibrate(300);}catch(err){}}
            if(b.atk==='cannon'&&b.at>b.chargeEnd+74)done=true;
        }
        if(b.atk==='barrage'||b.atk==='combo'){
            //미사일 무더기: 등·어깨 발사기에서 연달아 (예고 빛 뒤)
            var start=b.atk==='combo'?b.chargeEnd+6:26,vol=b.rage?4:3;
            if(b.at>=start&&(b.at-start)%12===0&&(b.at-start)/12<vol){for(var i=0;i<BACK_PODS.length;i++){var p=bossPt(BACK_PODS[i]);for(var k=-1;k<=1;k++)eShoot(e,p.x,p.y,angTo(p.x,p.y,pc.x,pc.y)+k*.22+(Math.random()-.5)*.1,4.2+Math.random()*.8,'rocket');}var hp=bossPt(BACK_PODS[(b.at/12|0)%3]);eShoot(e,hp.x,hp.y,-Math.PI/2+(Math.random()-.5)*1.6,2.8,'homing');gdEnemySfx('rocket');camKick=Math.max(camKick||0,.18);}
            if(b.at>start+12*vol+20)done=true;
        }
        if(b.atk==='burst'){   //캐논 연사: 굵은 조준탄 다섯 발
            if(b.at>=30&&b.at%8===6&&b.at<70){eShoot(e,mz.x,mz.y,angTo(mz.x,mz.y,pc.x,pc.y),6.4,'aim');gdEnemySfx('aim');camKick=Math.max(camKick||0,.12);}
            if(b.at>80)done=true;
        }
        if(done){b.atk=null;b.cd=(b.rage?50:75)+Math.floor(Math.random()*35);}
    }
    function drawBoss(c,b,alpha){
        var im=bossImgNow();if(!im)return;var ih=b.s*b.scale,iw=ih*(im.width||im.naturalWidth)/(im.height||im.naturalHeight);
        c.save();c.globalAlpha=alpha;
        //발밑 붉은 불빛 (불타는 바닥에 서 있음)
        c.globalCompositeOperation='lighter';c.globalAlpha=.35*alpha;c.drawImage(bulletSprite('255,70,30'),b.x-iw*.6,b.y-ih*.12+(b.hover||0),iw*1.2,ih*.24);c.globalCompositeOperation='source-over';c.globalAlpha=alpha;
        //등 뒤 엔진 분출 (몸 뒤에서 뿜어 나옴): 움직일수록 길고 굵게, 걸어 나올 땐 약하게
        if(b.phase==='fight'&&(!b.dying||b.dying<40)){var sp=.3+(b.speed||0)+(b.rage?.25:0),ta=thrustAng(b,Math.PI/2),RGB='185,105,255';
            var backs=[[.86,.13,-.75,1.15],[.93,.37,-1.05,1],[.62,.04,-.35,.8]];
            for(var i=0;i<backs.length;i++){var q=bossPt(backs[i]),ang=ta+backs[i][2]*b.face*.7,L=ih*(.17+.26*sp)*backs[i][3];
                drawThrust(c,q.x,q.y,ang,L,ih*.065*backs[i][3],RGB,b.t+i*2);if(b.speed>.25&&!b.dying)emitTrail(q.x+Math.cos(ang)*L*.6,q.y+Math.sin(ang)*L*.6,ang,.6+b.speed*.5,RGB,b.speed>.8?2:1);}
            c.globalAlpha=alpha;c.globalCompositeOperation='source-over';}
        drawTrail(c);c.globalAlpha=alpha;c.globalCompositeOperation='source-over';
        c.translate(b.x,b.y);c.scale(b.face,1);gdDrawSized(c,im,-iw/2,-ih,iw,ih,'rgba(170,60,255,.55)',18);c.scale(b.face,1);c.translate(-b.x,-b.y);
        //캐논 포구: 평소엔 붉게 맥동, 충전 중엔 점점 커지는 빛
        c.globalCompositeOperation='lighter';var mz=bossPt(MUZZLE),charging=(b.atk==='cannon'||b.atk==='combo')&&b.at<(b.chargeEnd||0),cr=ih*(.03+.02*Math.sin(b.t*.2));
        if(charging){var q=b.at/b.chargeEnd;cr=ih*(.04+.12*q);c.globalAlpha=alpha*(.6+.4*Math.sin(b.t*.8));c.drawImage(bulletSprite('255,60,90'),mz.x-cr*2,mz.y-cr*2,cr*4,cr*4);}
        c.globalAlpha=alpha;c.drawImage(bulletSprite('255,40,60'),mz.x-cr,mz.y-cr,cr*2,cr*2);
        //미사일 발사 예고: 등 발사기가 주황빛
        if((b.atk==='barrage'&&b.at<26)||(b.atk==='combo'&&b.at>(b.chargeEnd||0)-14&&b.at<(b.chargeEnd||0)+6)){for(var i=0;i<BACK_PODS.length;i++){var p=bossPt(BACK_PODS[i]),r=ih*.05*(Math.floor(b.t/3)%2?1:.75);c.drawImage(bulletSprite('255,150,50'),p.x-r,p.y-r,r*2,r*2);}}
        if(b.hit>0){b.hit--;c.globalAlpha=.22*alpha;c.drawImage(bulletSprite('255,235,255'),b.x-iw*.5,b.y-ih*.95,iw,ih*.9);}
        c.restore();
    }

    // ---------- 스테이지 03 흐름 연결 ----------
    //두 번째 옛 보스를 쓰러뜨리면 원래는 수송함/합체 보스가 나옴 -> 스테이지 03 에선 중간 보스
    var baseFoeShipStart=foeShipStart;foeShipStart=function(){if(gdStage>=3){if(!mid&&!boss)midStart();return;}return baseFoeShipStart.apply(this,arguments);};
    var baseFusionStart=gdFactoryFusionStart;gdFactoryFusionStart=function(){if(gdStage>=3){if(!mid&&!boss)midStart();return;}return baseFusionStart.apply(this,arguments);};
    var baseMinor=gdMinorSpawner;
    gdMinorSpawner=function(){
        if(gdStage>=3&&status==2){
            if(gameTime<s3LastTime)s3Reset();s3LastTime=gameTime;
            if(!s3Primed){s3Primed=true;nextDebris=gameTime+120;}
            if(gameTime>=nextDebris&&player_size<=140&&!gdFinalStage&&!mid&&!boss){nextDebris=gameTime+150+Math.floor(Math.random()*140);
                var n=enemy_array.filter(function(q){return q&&q.enemy_type==17&&q.enemyy!=null;}).length;if(n<3)debrisStart();}
            //중간 보스가 쓰러진 뒤 잠시 후 최종 보스가 게이트에서 나옴
            if(s3After&&gameTime>=s3After&&!boss){s3After=0;bossStart();}
        }
        return baseMinor.apply(this,arguments);
    };
    var basePos=gdEnemyPosition;
    gdEnemyPosition=function(e){if(e){if(e.enemy_type==17){debrisUpdate(e);return 'handled';}if(e.enemy_type==18){midUpdate(e);return 'handled';}if(e.enemy_type==19){bossUpdate(e);return 'handled';}}return basePos.apply(this,arguments);};
    var baseDamage=damageEnemy;
    damageEnemy=function(e,dmg){
        if(e&&e.enemy_type==17){var r=e.gdRect;minorDamage(e,dmg);if(!e.gdSentry&&e.gdDebris){e.gdDebris=null;if(r){gameScore=parseInt(gameScore)+90;if(fx())fx().boom(r.x+r.w/2,r.y+r.h/2,r.w*.8,false);if(Math.random()<.2&&fx())fx().dropCapsule(r.x+r.w/2,r.y+r.h/2);}}return;}
        if(e&&e.enemy_type==18&&mid&&mid.e===e){if(mid.dying||mid.t<150)return;mid.life-=Math.max(.5,dmg);mid.hit=4;if(mid.life<=0){mid.life=0;mid.dying=1;mid.atk=null;eBullets=[];eLasers=[];gameScore=parseInt(gameScore)+6000;}return;}
        if(e&&e.enemy_type==19&&boss&&boss.e===e){if(boss.dying||boss.phase!=='fight')return;boss.life-=Math.max(.5,dmg);boss.hit=4;if(boss.life<=0){boss.life=0;boss.dying=1;boss.atk=null;eBullets=[];eLasers=[];gameScore=parseInt(gameScore)+12000;gdCaption(FEM?'쓰러진다…! 전부 날아가!':'놈이 무너진다…! 피해라!');}return;}
        return baseDamage.apply(this,arguments);
    };
    //검으로 베어도 보스에 피해가 들어가도록 (enemySlashHit 이 쓰는 원래 피해 처리로 연결)
    //개발/테스트: ?boss=s3mid 는 중간 보스, ?boss=s3final 은 최종 보스부터
    try{var bp=new URLSearchParams(location.search).get('boss');if(bp==='s3mid'||bp==='s3final'){var wait=setInterval(function(){if(typeof status!=='undefined'&&status==2&&gameTime>60&&player_size<=140){clearInterval(wait);if(bp==='s3mid')midStart();else bossStart();}},300);}}catch(err){}
    window.__gdS3={mid:function(){midStart();},boss:function(){bossStart();},debris:function(){debrisStart();},state:function(){return{mid:mid,boss:boss};}};   //(개발용)
})();
