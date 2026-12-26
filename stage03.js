/* Stage 03: 콜로니 코어 통제 구역 (R-15). stage01.js, stage02.js 다음에 불러옴.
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
    gdNextStage=function(){var r=baseNextStage.apply(this,arguments);if(gdStage===3){try{if(audio&&audio!==window.gdStage3Track()&&audio.pause)audio.pause();audio=window.gdStage3Track();audio.volume=.62;audio.currentTime=0;audio.play();}catch(e){}s3Reset();gdCaption(FEM?'여기가 코어 통제 구역… 온통 불타고 있어!':'코어 통제 구역이다. 전부 불타고 있군.');}return r;};
    function s3Reset(){mid=null;boss=null;nextDebris=0;s3After=0;s3Primed=false;s3Gate=null;window.__gdCoreGateOpen=0;try{s3FxClear();}catch(e){}}
    //최종 보스 격파 뒤: 도로 끝 원형 게이트가 땅울림과 함께 갈라져 열림 -> 빛이 쏟아짐 -> 승리 연출(SUCCESS + 관제·조종사 음성) -> 메인화면
    var s3Gate=null,GATE_WAIT=40,GATE_OPEN=110;
    function s3GateTick(){
        var g=s3Gate;if(!g)return;g.t++;var v=window.__gdCoreView,ot=g.t-GATE_WAIT;
        if(g.t===1){gdFinalStage=true;clearMinions(null);eBullets=[];eLasers=[];   //게이트가 열리는 동안 일반 적·탄 없음
            gdCaption(FEM?'게이트가… 열리고 있어!':'코어 게이트가 열린다…!');try{alam_sound.currentTime=0;alam_sound.play();setTimeout(function(){try{alam_sound.pause();}catch(err){}},1200);}catch(err){}}
        if(ot>=0&&ot<=GATE_OPEN){var k=ot/GATE_OPEN;window.__gdCoreGateOpen=k;
            if(ot%18===0){shakeUntil=Math.max(shakeUntil||0,gameTime+12);camKick=Math.max(camKick||0,.25);snd(window.crash01_sound);try{gdVibrate(80);}catch(err){}}   //문이 밀려 열리는 땅울림
            if(v&&ot%4===0)s3Embers(v.gx+rnd(-1,1)*v.gr,v.gy+rnd(-1,1)*v.gr,v.gr*.2,1,'200,235,255',.6);
            if(ot===0)snd(window.warp_sound);
            if(ot===GATE_OPEN&&v){s3Flash(v.gx,v.gy,.75,'190,225,255');s3Ring(v.gx,v.gy,v.gr*4,14,'200,235,255',34);}}
        //승리 연출 중에도 gdFinalStage 를 켜 둠: 끄면 일반 적이 한꺼번에 다시 나와 승리(-> 메인화면)를 방해함
        if(g.t===GATE_WAIT+GATE_OPEN+30){gdFinalStage=true;clearMinions(null);eBullets=[];eLasers=[];gdVictoryStart();}
        if(g.t>GATE_WAIT+GATE_OPEN+30)s3Gate=null;   //(게이트는 열린 채로)
    }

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

    // ---------- 스테이지 03 전용 폭발 연출 (보스 색에 맞춘 플라스마·파편, 보스 그림이 실제로 조각나 흩어짐) ----------
    var PAL={
        mid:{o:'45,105,255',m:'125,190,255',c:'235,245,255',acc:'255,150,60',bits:['#2a3a6e','#46598f','#1d2442','#8792b5','#3b4f86'],glow:'110,170,255',flash:'190,220,255'},
        fin:{o:'135,35,255',m:'215,90,255',c:'255,235,255',acc:'255,40,90',bits:['#3a2a52','#66508a','#241d30','#a993c9','#52406e'],glow:'200,110,255',flash:'235,200,255'}};
    var S3={plasma:[],rings:[],bits:[],shards:[],arcs:[],embers:[],smoke:[],rockets:[],rays:null,implode:null,flash:0,fx:0,fy:0,frgb:'255,255,255',tint:0};
    function rnd(a,b){return a+Math.random()*(b-a);}
    function s3Plasma(x,y,r,life,P,delay){S3.plasma.push({x:x,y:y,r:r,life:life||40,t:-(delay||0),P:P});}
    function s3Ring(x,y,max,w,rgb,dur,delay){S3.rings.push({x:x,y:y,max:max,w:w,rgb:rgb,t:-(delay||0),dur:dur||26});}
    function s3Bits(x,y,n,size,P,spd){for(var i=0;i<n;i++){var a=Math.random()*Math.PI*2,v=rnd(.3,1)*(spd||14);S3.bits.push({x:x,y:y,vx:Math.cos(a)*v,vy:Math.sin(a)*v-rnd(2,6),r:Math.random()*6,vr:rnd(-.35,.35),s:size*rnd(.5,1.3),col:P.bits[(Math.random()*P.bits.length)|0],glow:Math.random()<.6?P.glow:P.acc,t:0,life:rnd(70,120)});}}
    function s3Arcs(x,y,rad,n,rgb){for(var i=0;i<n;i++){var a=Math.random()*Math.PI*2,len=rad*rnd(.5,1.2),pts=[],sx=x+rnd(-.3,.3)*rad,sy=y+rnd(-.3,.3)*rad,seg=6;
        for(var k=0;k<=seg;k++){var q=k/seg,j=k&&k<seg?rnd(-1,1)*len*.18:0;pts.push([sx+Math.cos(a)*len*q+Math.cos(a+1.57)*j,sy+Math.sin(a)*len*q+Math.sin(a+1.57)*j]);}
        S3.arcs.push({pts:pts,t:0,life:rnd(3,7)|0,rgb:rgb,w:rnd(1.5,3.5)});}}
    function s3Embers(x,y,spread,n,rgb,up){for(var i=0;i<n;i++){if(S3.embers.length>160)S3.embers.shift();S3.embers.push({x:x+rnd(-1,1)*spread,y:y+rnd(-1,1)*spread*.6,vx:rnd(-1.5,1.5),vy:-rnd(.5,2.5)*(up||1),t:0,life:rnd(40,110),r:rnd(2,5),rgb:rgb});}}
    function s3Smoke(x,y,r,n){for(var i=0;i<n;i++){if(S3.smoke.length>60)S3.smoke.shift();S3.smoke.push({x:x+rnd(-.5,.5)*r,y:y+rnd(-.5,.5)*r,r:r*rnd(.5,1),t:0,life:rnd(60,110)});}}
    function s3Flash(x,y,a,rgb){S3.flash=Math.max(S3.flash,a);S3.fx=x;S3.fy=y;S3.frgb=rgb;}
    function s3Sfx(big){try{explosion_sound.currentTime=0;explosion_sound.play();}catch(e){}if(big){try{crash02_sound.currentTime=0;crash02_sound.play();}catch(e){}try{gdVibrate(500);}catch(e){}}}
    //작은 과부하 폭발 (보스 몸 곳곳에서)
    function s3Pop(x,y,size,P,accent){var Q=accent?{o:P.acc,m:'255,200,120',c:'255,245,220',bits:P.bits,glow:P.acc,acc:P.acc}:P;
        s3Plasma(x,y,size,30,Q);s3Ring(x,y,size*2.2,6,Q.m,16);s3Bits(x,y,5,size*.09,P,8);s3Arcs(x,y,size*.9,2,P.m);s3Smoke(x,y,size*.6,1);
        camKick=Math.max(camKick||0,.35);shakeUntil=Math.max(shakeUntil||0,gameTime+8);s3Sfx(false);}
    //보스 그림을 실제 조각으로 잘라 폭발 중심에서 사방으로 날림 (일부는 화면 앞으로 날아와 커짐)
    function s3Shards(im,x,y,w,h,face,P,cols,rows,power,ox,oy){
        try{var KS=Math.min(1,320/Math.max(w,h,1)),W2=Math.max(2,Math.round(w*KS)),H2=Math.max(2,Math.round(h*KS)),   /*(최적화) 조각은 작게(최대 320px) 만들어 크게 그림 -> 폭발 순간 멈칫 줄임*/cv=document.createElement('canvas');cv.width=W2;cv.height=H2;var g=cv.getContext('2d',{willReadFrequently:true});
            if(face<0){g.translate(W2,0);g.scale(-1,1);}g.drawImage(im,0,0,W2,H2);g.setTransform(1,0,0,1,0,0);
            var data=g.getImageData(0,0,W2,H2).data,G=[],i,j;
            for(i=0;i<=cols;i++){G[i]=[];for(j=0;j<=rows;j++){var jx=(i&&i<cols)?rnd(-.35,.35)*W2/cols:0,jy=(j&&j<rows)?rnd(-.35,.35)*H2/rows:0;G[i][j]=[i/cols*W2+jx,j/rows*H2+jy];}}
            for(i=0;i<cols;i++)for(j=0;j<rows;j++){
                var poly=[G[i][j],G[i+1][j],G[i+1][j+1],G[i][j+1]],bx=Math.min(poly[0][0],poly[3][0])|0,by=Math.min(poly[0][1],poly[1][1])|0,ex=Math.ceil(Math.max(poly[1][0],poly[2][0])),ey=Math.ceil(Math.max(poly[2][1],poly[3][1])),bw=Math.max(2,ex-bx),bh=Math.max(2,ey-by),op=0;
                for(var sx=0;sx<4;sx++)for(var sy=0;sy<4;sy++){var px=Math.min(W2-1,bx+((sx+.5)/4*bw)|0),py=Math.min(H2-1,by+((sy+.5)/4*bh)|0);if(data[(py*W2+px)*4+3]>60)op++;}
                if(op<3)continue;
                var pc=document.createElement('canvas');pc.width=bw;pc.height=bh;var pg=pc.getContext('2d');pg.beginPath();for(var k=0;k<4;k++){var pt=poly[k];k?pg.lineTo(pt[0]-bx,pt[1]-by):pg.moveTo(pt[0]-bx,pt[1]-by);}pg.closePath();pg.clip();pg.drawImage(cv,-bx,-by);
                var hot=document.createElement('canvas');hot.width=bw;hot.height=bh;var hg=hot.getContext('2d');hg.drawImage(pc,0,0);hg.globalCompositeOperation='source-atop';hg.fillStyle='rgba('+P.m+',.9)';hg.fillRect(0,0,bw,bh);
                var cx=x+(bx+bw/2)/KS,cy=y+(by+bh/2)/KS,dx=cx-ox,dy=cy-oy,dl=Math.max(1,Math.sqrt(dx*dx+dy*dy)),sp=power*rnd(.55,1.35),toward=Math.random()<.28;
                S3.shards.push({cv:pc,hot:hot,w:bw/KS,h:bh/KS,x:cx,y:cy,vx:dx/dl*sp+rnd(-2,2),vy:dy/dl*sp-rnd(1,power*.45),rot:0,vr:rnd(-.22,.22),sc:1,vs:toward?rnd(.02,.045):-rnd(.003,.008),t:0,life:toward?rnd(45,70):rnd(80,130),glow:P.glow,emb:P.m});}
        }catch(err){}
    }
    function s3FxDraw(){
        var F=S3,c=Context,Wd=W(),Hd=H(),i;
        if(F.tint>0){c.save();c.fillStyle='rgba(50,0,80,'+F.tint+')';c.fillRect(0,0,Wd,Hd);c.restore();}
        if(!F.plasma.length&&!F.rings.length&&!F.bits.length&&!F.shards.length&&!F.arcs.length&&!F.embers.length&&!F.smoke.length&&!F.rockets.length&&!F.rays&&!F.implode&&F.flash<=0)return;
        c.save();
        //연기 (어두운 남색/보라 기운)
        for(i=F.smoke.length-1;i>=0;i--){var m=F.smoke[i];m.t++;var mk=m.t/m.life;if(mk>=1){F.smoke.splice(i,1);continue;}m.y-=.5;var mr=m.r*(1+mk*1.6);c.globalAlpha=.45*(1-mk)*Math.min(1,m.t/8);c.drawImage(bulletSprite('22,20,34'),m.x-mr,m.y-mr,mr*2,mr*2);}
        c.globalCompositeOperation='lighter';
        //과부하 광선 (몸 틈새로 새어 나오는 빛줄기)
        if(F.rays){var R=F.rays;R.t++;for(i=0;i<R.list.length;i++){var ry=R.list[i];ry.a+=ry.va;var L=ry.len*Math.min(1,(R.t-ry.t0)/12)*R.k,fl=.75+.25*Math.random();
            for(var pass=0;pass<2;pass++){var ww=ry.w*(pass?0.35:1);c.globalAlpha=(pass?.75:.28)*fl;c.fillStyle='rgb('+(pass?R.core:R.rgb)+')';c.beginPath();c.moveTo(R.x,R.y);c.lineTo(R.x+Math.cos(ry.a-ww)*L,R.y+Math.sin(ry.a-ww)*L);c.lineTo(R.x+Math.cos(ry.a+ww)*L,R.y+Math.sin(ry.a+ww)*L);c.closePath();c.fill();}}}
        //플라스마 불덩이 (바깥 보스색 -> 밝은 색 -> 하얀 심)
        for(i=F.plasma.length-1;i>=0;i--){var f=F.plasma[i];f.t++;if(f.t<0)continue;var k=f.t/f.life;if(k>=1){F.plasma.splice(i,1);continue;}
            var grow=1-Math.pow(1-Math.min(1,f.t/10),3),Rr=f.r*(.35+.75*grow+.3*k),fade=k<.3?1:Math.max(0,1-(k-.3)/.7);
            c.globalAlpha=fade;c.drawImage(bulletSprite(f.P.o),f.x-Rr*1.6,f.y-Rr*1.6,Rr*3.2,Rr*3.2);c.drawImage(bulletSprite(f.P.m),f.x-Rr,f.y-Rr,Rr*2,Rr*2);
            c.globalAlpha=fade*Math.max(0,1-k*1.3);c.drawImage(bulletSprite(f.P.c),f.x-Rr*.6,f.y-Rr*.6,Rr*1.2,Rr*1.2);}
        //충격파 고리
        for(i=F.rings.length-1;i>=0;i--){var r=F.rings[i];r.t++;if(r.t<0)continue;var q=Math.min(1,r.t/r.dur),rad=r.max*(1-Math.pow(1-q,2.2));if(q>=1){F.rings.splice(i,1);continue;}c.globalAlpha=1;c.strokeStyle='rgba('+r.rgb+','+(.85*(1-q))+')';c.lineWidth=r.w*(1-q)+1;c.beginPath();c.ellipse(r.x,r.y,rad,rad*.6,0,0,Math.PI*2);c.stroke();}
        //빨려 들어가는 고리 (대폭발 직전)
        if(F.implode){var I=F.implode;I.t++;var iq=Math.min(1,I.t/I.dur),ir=I.max*Math.pow(1-iq,1.6);c.globalAlpha=.4+.6*iq;c.strokeStyle='rgba('+I.rgb+','+(.4+.5*iq)+')';c.lineWidth=3+10*iq;c.beginPath();c.ellipse(I.x,I.y,ir,ir*.7,0,0,Math.PI*2);c.stroke();c.globalAlpha=.25+.5*iq;var cr=I.max*.08*(.5+iq*2);c.drawImage(bulletSprite(I.core),I.x-cr,I.y-cr,cr*2,cr*2);if(iq>=1)F.implode=null;}
        //전기 방전
        for(i=F.arcs.length-1;i>=0;i--){var A=F.arcs[i];A.t++;if(A.t>A.life){F.arcs.splice(i,1);continue;}c.globalAlpha=1-A.t/A.life;c.strokeStyle='rgba('+A.rgb+',1)';c.lineWidth=A.w;c.beginPath();for(var p=0;p<A.pts.length;p++)p?c.lineTo(A.pts[p][0],A.pts[p][1]):c.moveTo(A.pts[p][0],A.pts[p][1]);c.stroke();c.strokeStyle='rgba(255,255,255,.9)';c.lineWidth=A.w*.4;c.stroke();}
        //흩날리는 불티
        for(i=F.embers.length-1;i>=0;i--){var em=F.embers[i];em.t++;if(em.t>=em.life){F.embers.splice(i,1);continue;}em.x+=em.vx+Math.sin(em.t*.1+i)*.3;em.y+=em.vy;em.vy*=.99;var ek=1-em.t/em.life;c.globalAlpha=ek;c.drawImage(bulletSprite(em.rgb),em.x-em.r*2,em.y-em.r*2,em.r*4,em.r*4);}
        //튕겨 나간 미사일 (과부하로 포드에서 저절로 발사됨, 피해 없음)
        for(i=F.rockets.length-1;i>=0;i--){var rk=F.rockets[i];rk.t++;rk.x+=rk.vx;rk.y+=rk.vy;rk.vy+=.08;rk.a+=rk.spin;rk.vx+=Math.cos(rk.a)*.25;rk.vy+=Math.sin(rk.a)*.25;
            if(rk.t%2===0)s3Embers(rk.x,rk.y,3,1,'255,160,70',.3);c.globalAlpha=1;c.drawImage(bulletSprite('255,190,110'),rk.x-9,rk.y-9,18,18);
            if(rk.t>=rk.life){F.rockets.splice(i,1);s3Pop(rk.x,rk.y,Hd*.05,PAL.mid,true);}}
        c.restore();
        //보스 그림 조각 (빛나는 보스색으로 달궈졌다가 식으며 떨어짐)
        for(i=F.shards.length-1;i>=0;i--){var s=F.shards[i];s.t++;s.x+=s.vx;s.y+=s.vy;s.vx*=.985;s.vy=s.vy*.985+.2;s.rot+=s.vr;s.sc=Math.max(.15,s.sc+s.vs);
            if(s.t>s.life||s.y>Hd+200||s.sc>4){F.shards.splice(i,1);continue;}
            var sf=Math.min(1,(s.life-s.t)/25),sw=s.w*s.sc,sh=s.h*s.sc;
            if(s.t%3===0)s3Embers(s.x,s.y,sw*.2,1,s.emb,.4);
            c.save();c.translate(s.x,s.y);c.rotate(s.rot);
            c.globalCompositeOperation='lighter';c.globalAlpha=sf*Math.max(.25,1-s.t/50);var gr=Math.max(sw,sh)*.9;c.drawImage(bulletSprite(s.glow),-gr,-gr,gr*2,gr*2);
            c.globalCompositeOperation='source-over';c.globalAlpha=sf;c.drawImage(s.cv,-sw/2,-sh/2,sw,sh);
            var hk=Math.max(0,1-s.t/40);if(hk>0){c.globalAlpha=sf*hk;c.drawImage(s.hot,-sw/2,-sh/2,sw,sh);}
            c.restore();}
        //금속 파편 (보스 장갑 색)
        for(i=F.bits.length-1;i>=0;i--){var bt=F.bits[i];bt.t++;bt.x+=bt.vx;bt.y+=bt.vy;bt.vx*=.97;bt.vy=bt.vy*.97+.22;bt.r+=bt.vr;if(bt.t>bt.life||bt.y>Hd+60){F.bits.splice(i,1);continue;}
            var bf=Math.max(0,1-bt.t/bt.life);c.save();c.translate(bt.x,bt.y);c.rotate(bt.r);c.globalAlpha=Math.min(1,bf*1.5);c.fillStyle=bt.col;c.beginPath();c.moveTo(-bt.s,-bt.s*.5);c.lineTo(bt.s*1.2,-bt.s*.2);c.lineTo(bt.s*.6,bt.s*.6);c.lineTo(-bt.s*.8,bt.s*.4);c.closePath();c.fill();
            c.globalCompositeOperation='lighter';c.globalAlpha=.7*bf;c.drawImage(bulletSprite(bt.glow),-bt.s*1.4,-bt.s*1.4,bt.s*2.8,bt.s*2.8);c.restore();}
        //섬광 (보스색)
        if(F.flash>0){c.save();c.globalCompositeOperation='lighter';var gg=c.createRadialGradient(F.fx,F.fy,0,F.fx,F.fy,Math.max(Wd,Hd)*1.1);gg.addColorStop(0,'rgba(255,255,255,'+(.95*F.flash)+')');gg.addColorStop(.4,'rgba('+F.frgb+','+(.65*F.flash)+')');gg.addColorStop(1,'rgba('+F.frgb+','+(.2*F.flash)+')');c.fillStyle=gg;c.fillRect(0,0,Wd,Hd);c.restore();F.flash=Math.max(0,F.flash-.035);}
    }
    function s3FxClear(){S3.plasma=[];S3.rings=[];S3.bits=[];S3.shards=[];S3.arcs=[];S3.embers=[];S3.smoke=[];S3.rockets=[];S3.rays=null;S3.implode=null;S3.flash=0;S3.tint=0;}

    // ---------- 공통: 원근감 있는 이동 + 등 뒤 엔진 분출 ----------
    //b.z: 깊이 (1 = 기본, 클수록 앞으로 다가와 커지고 아래로, 작을수록 뒤로 물러나 작아지고 위로)
    function bossDrift(b,w,h,o){
        if(--b.mvT<=0){b.mvT=o.tmin+Math.floor(Math.random()*o.tvar);var nx=w*(o.xl+Math.random()*(o.xr-o.xl));if(Math.abs(nx-b.x)<w*.12)nx=b.x<w/2?nx+w*.2:nx-w*.2;b.tx=Math.max(w*o.xl,Math.min(w*o.xr,nx));var zm=(o.zl+o.zr)/2;b.tz=b.tz>zm?o.zl+Math.random()*(zm-o.zl)*.5:o.zr-Math.random()*(o.zr-zm)*.5;   //멀리 물러났다가 -> 가까이 다가오기를 번갈아
            if(b.tz<zm)b.tx=w*.5+(b.tx-w*.5)*.55;}   //멀리 갈 땐 길 가운데(게이트) 쪽으로
        var acc=o.acc*(b.atk?o.atkSlow:1);
        b.vx+=(b.tx-b.x)*acc;b.vx*=.93;b.vz+=(b.tz-b.z)*acc*1.25;b.vz*=.93;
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
    var MID_SY=.85;   //(키가 너무 커 보여서) 중간 보스 그림을 세로로만 85%로 (폭은 그대로)
    var MID_PODS=[[.17,.10],[.80,.09],[.24,.40],[.73,.42],[.38,.62]];
    //양손 검: 손 위치(그림 비율), 칼날 길이(몸 높이 대비), 시점(프레임): 점화 -> 조준 고정 -> 1차 X자 베기 -> (화나면) 되베기
    var MID_HANDS=[[.145,.46],[.895,.48]],BL_LEN=.585,BL_LOCK=40,BL_S1=58,BL_S2=80;   //(실제로 휘두르는 것처럼) 레이저 쌍칼 길이 1.3배 (.45 -> .585)
    function midHand(i){var b=mid,iw=b.s*midImg.naturalWidth/midImg.naturalHeight,q=MID_HANDS[i];return{x:b.x+(b.jx||0)+(q[0]-.5)*iw*b.face,y:b.y+(b.jy||0)+q[1]*b.s*MID_SY};}
    //p=0: 칼을 위로 치켜듦, p=1: 몸 앞 아래쪽으로 X자로 내려벰
    function bladeAng(b,i,p){var a=-1.25+2.5*p;if(i===1)a=Math.PI-a;if(b.face<0)a=Math.PI-a;return a;}
    function angNorm(x){while(x>Math.PI)x-=Math.PI*2;while(x<-Math.PI)x+=Math.PI*2;return x;}
    function midBlades(b,e,lv,w){
        var B=b.blade||(b.blade={len:0,p:0,pp:0,sl:false,dir:1,zone:false});B.pp=B.p;B.sl=false;
        if(b.at===1){try{sword_sound.currentTime=0;sword_sound.play();}catch(err){}popText.push({x:b.x,y:b.y-10,text:'!!',t:0,col:'#9fd4ff'});
            if(!b.bladeTold){b.bladeTold=1;gdCaption(FEM?'빛나는 칼을 뽑았어! 붉은 곳에서 벗어나!':'양손에 빔 블레이드! 붉게 표시된 곳에서 벗어나라!');}}
        B.len=Math.min(1,b.at/16);
        var s2=lv?BL_S2:9999,ease=function(k){return 1-Math.pow(1-Math.min(1,k),3);};
        if(b.at>=BL_S1&&b.at<=BL_S1+9){B.p=ease((b.at-BL_S1)/9);B.dir=1;B.sl=true;}
        else if(b.at>=s2&&b.at<=s2+9){B.p=1-ease((b.at-s2)/9);B.dir=-1;B.sl=true;}
        if(b.at===BL_S1||b.at===s2)B.parried=false;   //베기마다 다시 막을 수 있게
        if(b.at===BL_S1||b.at===s2){try{sword_sound.currentTime=0;sword_sound.play();}catch(err){}camKick=Math.max(camKick||0,.5);shakeUntil=Math.max(shakeUntil||0,gameTime+10);}
        B.zone=(b.at>=26&&b.at<BL_S1)||(lv&&b.at>BL_S1+12&&b.at<s2);
        //검으로 막기: 칼날이 휘둘러 오는 순간 플레이어도 검을 휘둘렀으면(최근 약 0.25초) 서로 맞부딪쳐 깡! -> 이번 베기는 피해 없음 + 체력 1칸 회복
        var pzs=B.dir>0?26:BL_S1+12,pwin=Math.max(20,b.at-pzs);   //(막기가 잘 안 되던 문제) 붉은 경고가 뜬 뒤에 벤 것은 모두 막기로 인정 (예전엔 휘두르기 직전 약 0.35초 안만)
        if(B.sl&&!B.parried&&typeof lastSlash!=='undefined'&&gameTime-lastSlash<pwin){var pcP=playerCenter(),LP=b.s*BL_LEN,prP=Math.max(playerWidth,playerHeight)*1.2;   //(막기가 잘 안 되던 문제) 반응 시간·판정 범위 넉넉하게
            for(var iP=0;iP<2;iP++){var hdP=midHand(iP),dxP=pcP.x-hdP.x,dyP=pcP.y-hdP.y,dP=Math.sqrt(dxP*dxP+dyP*dyP);if(dP>LP+prP)continue;
                var a0P=bladeAng(b,iP,B.pp),spanP=angNorm(bladeAng(b,iP,B.p)-a0P),offP=angNorm(Math.atan2(dyP,dxP)-a0P),tolP=prP/Math.max(dP,1);if(spanP<0){spanP=-spanP;offP=-offP;}
                if((offP>=-tolP*2&&offP<=spanP+tolP*2)||dP<LP*.7+prP){B.parried=true;gdClash(e);break;}}}   //(잘 부딪치게) 칼 궤적 판정 2배 넓게 + 보스 가까이(칼 길이 70% 안)면 방향 상관없이 부딪힘
        if(B.sl&&!B.parried&&canHitPlayer()){var pc=playerCenter(),L=b.s*BL_LEN,pr=Math.min(playerWidth,playerHeight)*.3;
            for(var i=0;i<2;i++){var hd=midHand(i),dx=pc.x-hd.x,dy=pc.y-hd.y,d=Math.sqrt(dx*dx+dy*dy);if(d>L+pr)continue;
                var a0=bladeAng(b,i,B.pp),span=angNorm(bladeAng(b,i,B.p)-a0),off=angNorm(Math.atan2(dy,dx)-a0),tol=pr/Math.max(d,1);if(span<0){span=-span;off=-off;}
                if(off>=-tol&&off<=span+tol){if(typeof lastSlash!=='undefined'&&gameTime-lastSlash<24){B.parried=true;gdClash(e);}else{hitPlayerBy(e);burst(pc.x,pc.y,'150,210,255',16);}break;}}}   //맞는 순간이라도 방금 검을 휘둘렀으면 부딪힘(체력 +1)
        if(b.at>(lv?s2+22:BL_S1+24)){b.atk=null;b.blade=null;b.lungeY=null;b.tz=.62;b.mvT=80;b.tx=w*(.3+Math.random()*.4);}   //베고 나면 멀리 물러남
    }
    function drawBlades(c,b,ih){
        var B=b.blade;if(!B)return;var L=ih*BL_LEN*B.len,Lf=ih*BL_LEN,wd=ih*.026;
        for(var i=0;i<2;i++){var hd=midHand(i),a=bladeAng(b,i,B.p);
            if(B.zone){   //베일 자리 예고 (붉은 부채꼴)
                var a0=bladeAng(b,i,B.p>.5?1:0),a1=bladeAng(b,i,B.p>.5?0:1);c.save();c.globalCompositeOperation='source-over';c.globalAlpha=.16+.12*Math.sin(b.t*.6);c.fillStyle='rgb(255,40,50)';
                c.beginPath();c.moveTo(hd.x,hd.y);c.arc(hd.x,hd.y,Lf,a0,a1,angNorm(a1-a0)<0);c.closePath();c.fill();c.globalAlpha=.5;c.strokeStyle='rgba(255,90,90,1)';c.lineWidth=2;c.stroke();c.restore();}
            c.save();c.globalCompositeOperation='lighter';
            if(B.sl){var tp=Math.max(0,Math.min(1,B.p-.45*B.dir)),t0=bladeAng(b,i,tp);c.globalAlpha=.5;c.fillStyle='rgba(140,210,255,1)';c.beginPath();c.moveTo(hd.x,hd.y);c.arc(hd.x,hd.y,L,t0,a,angNorm(a-t0)<0);c.closePath();c.fill();
                c.globalAlpha=.9;c.strokeStyle='rgba(235,250,255,1)';c.lineWidth=wd*1.2;c.beginPath();c.arc(hd.x,hd.y,L*.96,t0,a,angNorm(a-t0)<0);c.stroke();}
            c.translate(hd.x,hd.y);c.rotate(a);var fl=.9+.1*Math.random();
            c.globalAlpha=.8;c.drawImage(bulletSprite('70,150,255'),-wd*2,-wd*2.6*fl,L+wd*4,wd*5.2*fl);
            c.globalAlpha=1;c.drawImage(bulletSprite('215,240,255'),-wd*.5,-wd*.9,L+wd,wd*1.8);c.fillStyle='rgba(255,255,255,.95)';c.fillRect(0,-wd*.2,L*.97,wd*.4);
            c.drawImage(bulletSprite('120,190,255'),-wd*2.5,-wd*2.5,wd*5,wd*5);c.restore();}
    }
    function midStart(){
        var e=foeMakeEnemy(18);if(!e)return;if(window.gdSyn){gdSyn.robotLoad();setTimeout(function(){if(mid&&!mid.dying&&status==2){mid.shoutAt=gameTime;gdSyn.robotSay('sh_getoutofhere',{rate:.74,gain:1.0,ring:26,tone:2500});}},1400);}   //나타나며 외침clearMinions(e);eBullets=[];eLasers=[];gdFinalStage=true;
        mid={e:e,t:0,life:1300,maxLife:1300,x:W()*.5,y:-H()*.5,ty:H()*.09,s:midSize(),s0:midSize(),cd:90,atk:null,at:0,hit:0,dying:0,face:1,vx:0,vz:0,z:1,tz:1,tx:W()*.5,mvT:40,speed:0};
        e.enemyx=0;e.enemyy=0;e.enemyw=10;e.enemyh=10;e.enemy_life=mid.life;
        popText.push({x:W()/2,y:H()*.2,text:'WARNING!!  HEAVY ARSENAL',t:0,col:'#ff6a4a'});
        gdCaption(FEM?'미사일투성이 중무장 기체야! 포드가 빛나면 피해!':'중무장 기체 접근! 포드가 빛나면 미사일이 온다!');
        snd(window.alam_sound);setTimeout(function(){try{alam_sound.pause();}catch(e){}},1600);
    }
    function midSize(){var ph=(typeof playerHeight!=="undefined"&&playerHeight>20)?playerHeight:H()*.1;return Math.min(H()*.2,ph*1.3);}   //플레이어보다 약간 큰 크기
    function midPod(i){var b=mid,w=b.s*midImg.naturalWidth/midImg.naturalHeight,p=MID_PODS[i];return{x:b.x+(p[0]-.5)*w*b.face,y:b.y+p[1]*b.s*MID_SY};}
    //눈(초록 바이저) 위치 (그림 비율): 왼눈, 오른눈
    var MID_EYES=[[.405,.112],[.465,.112]],EYE_RGB='80,255,170';
    function midEye(i){var b=mid,w=b.s*midImg.naturalWidth/midImg.naturalHeight,p=MID_EYES[i];return{x:b.x+(b.jx||0)+(p[0]-.5)*w*b.face,y:b.y+(b.jy||0)+p[1]*b.s*MID_SY};}
    //눈 레이저: 바이저가 초록빛으로 모이다가 두 눈에서 빛줄기 (조준선이 멈추면 옆으로 피함)
    function midEyeBeams(b,lv){
        var vol=lv?3:2,gap=lv?34:44,ch=lv?40:48;
        if(b.at===1&&!b.eyeTold){b.eyeTold=1;gdCaption(FEM?'눈이 빛나! 초록 선이 멈추면 옆으로 피해!':'바이저에서 레이저! 조준선이 멈추면 옆으로 빠져라!');}
        if(b.at>=1&&(b.at-1)%gap===0&&(b.at-1)/gap<vol){
            for(var i=0;i<2;i++)(function(ei){eLasers.push({owner:null,posFn:function(){return mid&&!mid.dying?midEye(ei):null;},t:0,ang:null,hit:false,w:lv?24:20,ch:ch,fire:26,rgb:EYE_RGB});})(i);
            gdEnemySfx('lcharge');}
        if(b.at>1+gap*(vol-1)+ch+30)b.atk=null;
    }
    //중간 보스 최후: 포드 과부하(파란 방전 + 저절로 튀어나가는 미사일) -> 엔진이 꺼지며 뒤로 넘어가 멀어짐 -> 푸른 플라스마 폭발과 함께 몸이 조각나 흩어짐
    var MID_BOOM=96;
    function midDeath(b,e,c,w,h){
        var d=++b.dying,P=PAL.mid,ih=b.s*MID_SY,iw=b.s*midImg.naturalWidth/midImg.naturalHeight,cx=b.x,cy=b.y+ih*.45;
        if(d===2){eBullets=[];eLasers=[];b.blade=null;gdCaption(FEM?'포드가 폭주하고 있어! 떨어져!':'미사일 포드가 폭주한다! 거리를 벌려!');}
        if(d<MID_BOOM){
            var sh=d<64?2+d*.05:5;b.jx=rnd(-sh,sh);b.jy=rnd(-sh,sh)*.6;
            if(d<64){if(d%7===3){var pp=midPod((Math.random()*5)|0);s3Pop(pp.x,pp.y,ih*rnd(.09,.14),P,d%14===3);}
                if(d%2===0)s3Arcs(cx,cy,ih*.45,1+(Math.random()<.4),P.m);
                if(d===12||d===28||d===44){for(var r=0;r<3;r++){var q=midPod((Math.random()*2)|0),a=-Math.PI/2+rnd(-1.3,1.3);S3.rockets.push({x:q.x,y:q.y,vx:Math.cos(a)*6,vy:Math.sin(a)*6,a:a,spin:rnd(-.12,.12),t:0,life:(rnd(22,40))|0});}gdEnemySfx('rocket');}}
            else{   //엔진이 꺼지며 뒤로 넘어가 멀어짐
                b.z=Math.max(.45,b.z-.014);b.tilt=(b.tilt||0)+.011*b.face;b.s=b.s0*b.z;b.y=b.ty+(b.z-1)*h*.2+(d-64)*.6;
                if(d%3===0)s3Smoke(cx,cy,ih*.3,1);if(d%5===0)s3Arcs(cx,cy,ih*.4,1,P.m);if(d%9===0){var p2=midPod((Math.random()*5)|0);s3Pop(p2.x,p2.y,ih*.1,P,false);}}
            if(d%3===0)s3Embers(cx,cy,iw*.3,1,P.m);
            drawMid(c,b,1);
            //과부하 빛이 몸 전체에서 번쩍임
            c.save();c.globalCompositeOperation='lighter';c.globalAlpha=.12+.25*Math.random()+.3*Math.max(0,(d-80)/16);c.drawImage(bulletSprite(P.m),cx-iw*.7,cy-ih*.6,iw*1.4,ih*1.2);c.restore();
            if(d>80&&!S3.implode)S3.implode={x:cx,y:cy,t:0,dur:MID_BOOM-80,max:ih*1.1,rgb:P.m,core:P.c};
        }
        if(d===MID_BOOM){   //대폭발: 섬광 + 푸른 플라스마 + 몸이 조각나 흩어짐
            s3Flash(cx,cy,1,P.flash);s3Plasma(cx,cy,ih*.85,62,P);s3Plasma(cx-iw*.25,cy-ih*.15,ih*.45,50,P,4);s3Plasma(cx+iw*.25,cy+ih*.1,ih*.45,50,P,7);s3Plasma(cx,cy,ih*.35,40,{o:P.acc,m:'255,200,120',c:'255,250,230'},3);
            s3Ring(cx,cy,ih*3.4,22,P.m,30);s3Ring(cx,cy,ih*2.2,12,P.c,22,6);
            s3Shards(midImg,b.x-iw/2,b.y,iw,ih,b.face,P,4,6,10,cx,cy);s3Bits(cx,cy,30,ih*.035,P,16);s3Arcs(cx,cy,ih*1.1,10,P.m);s3Embers(cx,cy,iw*.5,40,P.m,1.4);s3Smoke(cx,cy,ih*.7,6);
            camKick=Math.max(camKick||0,1.7);shakeUntil=Math.max(shakeUntil||0,gameTime+45);s3Sfx(true);
        }
        if(d===MID_BOOM+14||d===MID_BOOM+28)s3Pop(cx+rnd(-1,1)*iw*.6,cy+rnd(-1,1)*ih*.4,ih*.16,P,d===MID_BOOM+28);
        if(d>MID_BOOM+70){e.enemyy=null;e.gdRect=null;mid=null;s3After=gameTime+120;gdCaption(FEM?'해치웠어…! 잠깐, 게이트가 열리고 있어!':'격파… 아니, 게이트가 열린다. 뭔가 나온다!');}
    }
    function midUpdate(e){
        var b=mid;if(!b||b.e!==e){e.enemyy=null;e.gdRect=null;return;}
        var c=Context,w=W(),h=H(),pc=playerCenter();b.t++;gdEnsureListed(e,false);
        if(b.dying){midDeath(b,e,c,w,h);return;}
        //등장: 위에서 내려옴
        if(b.y<b.ty-1&&b.t<200){b.y+=(b.ty-b.y)*.04;b.speed=1.2;}
        else if(b.atk==='blades'&&b.at<BL_S1+6){   //양손 검: 엔진을 최대로 뿜으며 플레이어 바로 앞까지 돌진
            if(b.at<BL_LOCK)b.tx=Math.max(w*.18,Math.min(w*.82,pc.x));
            var ox=b.x;b.x+=(b.tx-b.x)*.09;b.vx=b.x-ox;b.z+=(1.25-b.z)*.07;b.vz=0;b.speed=Math.min(1.6,.9+Math.abs(b.vx)*.2);
            if(b.at<BL_LOCK)b.lungeY=pc.y-b.s0*b.z*(MID_HANDS[0][1]*MID_SY+BL_LEN*.68);   //(칼끝만 스치던 문제) 더 바짝 다가와 칼 가운데쯤으로 벰 -> 칼끼리 부딪히기 쉬움
            b.y+=(Math.max(b.ty,b.lungeY||b.y)-b.y)*.1;}
        else{//앞뒤·좌우로 떠다니며 이동 (공격 중엔 느리게). 다가오면 커지고 아래로, 물러나면 작아지고 위로
            bossDrift(b,w,h,{tmin:70,tvar:70,xl:.22,xr:.78,zl:.55,zr:1.25,acc:.0016,atkSlow:.45,maxV:3.2});
            if(b.mvT>20&&Math.random()<.004)b.tx=pc.x;   //가끔 플레이어 쪽으로 붙음
            var wy=b.ty+(b.z-1)*h*.2+Math.sin(b.t*.05)*h*.012;b.y+=(wy-b.y)*.12;}
        b.s=b.s0*b.z;
        if(b.atk!=='blades'||b.at<BL_LOCK)b.face=pc.x<b.x?1:-1;
        if(b.t>120&&!b.atk&&--b.cd<=0){var r=Math.random(),rage=b.life<b.maxLife*.5;
            if(r<(rage?.5:.4))b.atk='blades';   //근접 칼 공격을 더 자주 (예전 .24/.32)
            else{r=Math.random();b.atk=r<.3?'salvo':(r<.52?'spray':(r<.8?'eyes':'homing'));}b.at=0;
            //공격하며 가끔 외침 (Get out of here! - 약 5초 안엔 반복 안 함, 칼 공격 땐 꼭)
            if(window.gdSyn&&gameTime-(b.shoutAt||-9999)>300&&(b.atk==='blades'||Math.random()<.45)){b.shoutAt=gameTime;gdSyn.robotSay('sh_getoutofhere',{rate:.74,gain:1.0,ring:26,tone:2500});}}
        if(b.atk){b.at++;var lv=b.life<b.maxLife*.5;
            if(b.atk==='blades')midBlades(b,e,lv,w);
            else if(b.atk==='eyes')midEyeBeams(b,lv);
            else if(b.atk==='salvo'){   //어깨 포드: 30프레임 빛난 뒤 미사일 두 번 (화나면 세 번)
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
        var iw=b.s*midImg.naturalWidth/midImg.naturalHeight;bossSetRect(b,e,b.x-iw*.42,b.y+b.s*MID_SY*.05,iw*.84,b.s*MID_SY*.85);
        drawGauge(b,'HEAVY ARSENAL','#3d5bd6','#ff8a3a');
    }
    function drawMid(c,b,alpha){
        if(!ready(midImg))return;var ih=b.s*MID_SY,iw=b.s*midImg.naturalWidth/midImg.naturalHeight;
        c.save();c.globalAlpha=alpha;
        //등 뒤 엔진(어깨 뒤에서 몸 바깥으로 삐져나옴)과 발바닥 분사: 움직일수록 길고 굵게
        if(!b.dying||(b.dying<64&&Math.random()<.45)){var sp=.35+(b.speed||0)+(b.atk==="blades"&&b.at<BL_S1?.6:0),ta=thrustAng(b,Math.PI/2),RGB="110,170,255";   //(쓰러질 땐 엔진이 꺼졌다 켜졌다)
            var backs=[[.20,.14,.5],[.78,.14,-.5]];
            for(var i=0;i<backs.length;i++){var bx=b.x+(backs[i][0]-.5)*iw*b.face,by=b.y+backs[i][1]*ih,ang=ta+backs[i][2]*b.face*.6;
                drawThrust(c,bx,by,ang,ih*(.16+.22*sp),ih*.05,RGB,b.t);if(b.speed>.25&&!b.dying)emitTrail(bx+Math.cos(ang)*ih*.15,by+Math.sin(ang)*ih*.15,ang,.6+b.speed*.5,RGB,b.speed>.8?2:1);}
            var feet=[[.36,.97],[.63,.98]];
            for(var f=0;f<feet.length;f++)drawThrust(c,b.x+(feet[f][0]-.5)*iw*b.face,b.y+feet[f][1]*ih,ta,ih*(.10+.14*sp),ih*.04,RGB,b.t+f*3);}
        drawTrail(c);c.globalAlpha=alpha;c.globalCompositeOperation='source-over';
        c.save();c.translate(b.x+(b.jx||0),b.y+(b.jy||0));if(b.tilt){c.translate(0,ih*.5);c.rotate(b.tilt);c.translate(0,-ih*.5);}c.scale(b.face,1);gdDrawSized(c,midImg,-iw/2,0,iw,ih);c.restore();
        //공격 직전 포드가 주황빛으로 빛남 (예고)
        if(b.blade&&!b.dying)drawBlades(c,b,b.s);   //칼 길이는 세로 축소(MID_SY)와 무관하게 판정과 똑같이
        if(b.atk==='eyes'&&!b.dying){c.globalCompositeOperation='lighter';var charging=eLasers.some(function(l){return l.rgb===EYE_RGB&&l.t<l.ch;});   //바이저가 초록빛으로 이글거림
            for(var ei=0;ei<2;ei++){var ep=midEye(ei),er=ih*(charging?.035+.02*Math.random():.025);c.globalAlpha=alpha*(charging?.9:.6);c.drawImage(bulletSprite(EYE_RGB),ep.x-er*2,ep.y-er*2,er*4,er*4);c.drawImage(bulletSprite('235,255,245'),ep.x-er*.6,ep.y-er*.6,er*1.2,er*1.2);}
            c.globalAlpha=alpha;c.globalCompositeOperation='source-over';}
        if(b.atk&&b.atk!=='blades'&&b.atk!=='eyes'&&b.at<34&&!b.dying){c.globalCompositeOperation='lighter';var pods=b.atk==='salvo'?[0,1]:(b.atk==='spray'?[2,3]:[0,1,4]);for(var i=0;i<pods.length;i++){var p=midPod(pods[i]),r=ih*(.04+.05*b.at/34)*(Math.floor(b.t/3)%2?1:.8);c.drawImage(bulletSprite('255,150,50'),p.x-r,p.y-r,r*2,r*2);}}
        if(b.hit>0){b.hit--;c.globalCompositeOperation='lighter';c.globalAlpha=.25*alpha;c.drawImage(bulletSprite('255,240,220'),b.x-iw*.6,b.y+ih*.1,iw*1.2,ih*.8);}
        c.restore();
    }

    // ---------- 최종 보스: OBLITERATOR (enemy_type 19) ----------
    var boss=null,s3After=0;
    var MUZZLE=[.28,.25],BACK_PODS=[[.62,.10],[.80,.27],[.50,.05]];
    function bossStart(){
        var e=foeMakeEnemy(19);if(!e)return;clearMinions(e);eBullets=[];eLasers=[];gdFinalStage=true;
        var v=window.__gdCoreView||{gx:W()/2,gy:H()*.2};
        boss={e:e,t:0,life:2600,maxLife:2600,x:v.gx,y:v.gy,scale:.12,s:H()*.294,s0:H()*.294,tx:W()*.5,cd:120,atk:null,at:0,hit:0,dying:0,face:1,phase:'emerge',step:0,rage:false,vx:0,vz:0,z:1,tz:1,mvT:30,speed:0};
        e.enemyx=0;e.enemyy=0;e.enemyw=10;e.enemyh=10;e.enemy_life=boss.life;
        popText.push({x:W()/2,y:H()*.2,text:'WARNING!!!  OBLITERATOR',t:0,col:'#d07bff'});
        gdCaption(FEM?'저게 뭐야… 팔의 캐논이 빛나면 절대 그 앞에 있으면 안 돼!':'괴물이 나왔다… 캐논이 빛나면 그 줄에서 무조건 벗어나라!');
        snd(window.alam_sound);setTimeout(function(){try{alam_sound.pause();}catch(e){}},2400);
        try{if(window.__finalTrack){if(audio&&audio!==window.__finalTrack&&audio.fadeOut)audio.fadeOut(1);audio=window.__finalTrack;audio.volume=.85;audio.currentTime=0;audio.play();}}catch(err){}
    }
    function bossImgNow(){return bossClean||(ready(bossImg)?bossImg:null);}
    function bossPt(p){var b=boss,im=bossImgNow(),ih=b.s*b.scale,iw=im?ih*(im.width||im.naturalWidth)/(im.height||im.naturalHeight):ih*.7;return{x:b.x+(p[0]-.5)*iw*b.face,y:b.y-ih+p[1]*ih};}   //b.y = 발 위치
    //최종 보스 최후: 노심 폭주(몸 틈새로 보라 광선이 뻗고, 캐논이 붉게 부풀며 무릎 꿇음) -> 빛이 한 점으로 빨려 듦 -> 보라 대폭발과 함께 몸이 조각나 흩어짐
    var FIN_IMP=100,FIN_BOOM=126;
    function bossDeath(b,e,c,w,h){
        var d=++b.dying,P=PAL.fin,im=bossImgNow(),ih=b.s*b.scale,iw=im?ih*(im.width||im.naturalWidth)/(im.height||im.naturalHeight):ih*.7,cx=b.x,cy=b.y-ih*.55;
        if(d===2){eBullets=[];eLasers=[];b.atk=null;S3.rays={x:cx,y:cy,t:0,k:1,list:[],rgb:P.o,core:P.c};gdCaption(FEM?'노심이 폭주해…! 엄청난 게 터질 거야!':'노심 폭주다…! 크게 터진다, 버텨!');try{alam_sound.currentTime=0;alam_sound.play();setTimeout(function(){try{alam_sound.pause();}catch(err){}},1500);}catch(err){}}
        if(d<FIN_BOOM){
            var sh=d<FIN_IMP?2+d*.06:8;b.jx=rnd(-sh,sh);b.jy=rnd(-sh,sh)*.5;
            if(d<FIN_IMP){b.tilt=Math.sin(d*.05)*.04*b.face;b.y+=.35;b.hover=0;   //비틀거리며 주저앉음
                if(S3.rays){S3.rays.x=cx;S3.rays.y=cy;if(d%6===0&&S3.rays.list.length<16)S3.rays.list.push({a:Math.random()*Math.PI*2,va:rnd(-.006,.006),w:rnd(.04,.09),len:Math.max(w,h)*rnd(.5,1.1),t0:S3.rays.t});}
                if(d%9===4){var pt=bossPt([rnd(.25,.85),rnd(.1,.8)]);s3Pop(pt.x,pt.y,ih*rnd(.08,.14),P,d%18===4);}
                if(d%3===0)s3Arcs(cx,cy,ih*.5,1,P.m);if(d%4===0)s3Embers(cx,cy,iw*.35,1,P.m);
                S3.tint=Math.min(.32,d/320);}
            else{   //빨려 듦: 광선이 짧아지고 빛이 한 점으로 모임
                if(S3.rays)S3.rays.k=Math.max(0,1-(d-FIN_IMP)/(FIN_BOOM-FIN_IMP));
                if(d===FIN_IMP){S3.implode={x:cx,y:cy,t:0,dur:FIN_BOOM-FIN_IMP,max:Math.max(w,h)*.9,rgb:P.m,core:P.c};try{gdEnemySfx('lcharge');}catch(err){}}
                if(d%2===0)s3Arcs(cx,cy,ih*.3,2,P.c);}
            drawBoss(c,b,1);
            //캐논 과부하: 포구가 붉게 부풀어 오름
            var mz=bossPt(MUZZLE),mr=ih*(.05+.16*Math.min(1,d/FIN_IMP))*(.85+.15*Math.random());c.save();c.globalCompositeOperation='lighter';c.drawImage(bulletSprite(P.acc),mz.x-mr*1.6,mz.y-mr*1.6,mr*3.2,mr*3.2);c.drawImage(bulletSprite('255,230,240'),mz.x-mr*.5,mz.y-mr*.5,mr,mr);c.restore();
        }
        if(d===FIN_BOOM){   //대폭발
            var big=Math.max(w,h);S3.rays=null;S3.tint=0;
            s3Flash(cx,cy,1,P.flash);s3Plasma(cx,cy,big*.34,84,P);s3Plasma(cx,cy,big*.2,60,{o:P.acc,m:'255,120,170',c:'255,240,250'},2);
            for(var k=0;k<5;k++){var a=k/5*Math.PI*2+rnd(0,.6);s3Plasma(cx+Math.cos(a)*ih*.4,cy+Math.sin(a)*ih*.3,ih*rnd(.3,.45),rnd(50,70),P,4+k*3);}
            s3Ring(cx,cy,big*1.3,32,P.m,34);s3Ring(cx,cy,big*.8,18,P.acc,28,6);s3Ring(cx,cy,big*.5,10,P.c,22,12);
            if(im)s3Shards(im,b.x-iw/2,b.y-ih,iw,ih,b.face,P,5,7,13,cx,cy);
            s3Bits(cx,cy,46,ih*.03,P,20);s3Arcs(cx,cy,ih*1.4,14,P.m);s3Embers(cx,cy,iw*.6,70,P.m,1.6);s3Smoke(cx,cy,ih*.8,8);
            camKick=Math.max(camKick||0,2.2);shakeUntil=Math.max(shakeUntil||0,gameTime+70);s3Sfx(true);
        }
        if(d>FIN_BOOM&&d<FIN_BOOM+60&&d%12===0){s3Pop(cx+rnd(-1,1)*iw*.7,cy+rnd(-1,1)*ih*.5,ih*.18,P,d%24===0);}
        if(d>FIN_BOOM&&d%4===0&&d<FIN_BOOM+90)s3Embers(cx,cy+ih*.3,iw*.8,2,P.m,1.2);   //잔불이 떠오름
        if(d>FIN_BOOM+110){e.enemyy=null;e.gdRect=null;boss=null;s3Gate={t:0};}   //게이트 개방 -> 승리 (s3GateTick)
    }
    function bossUpdate(e){
        var b=boss;if(!b||b.e!==e){e.enemyy=null;e.gdRect=null;return;}
        var c=Context,w=W(),h=H(),pc=playerCenter();b.t++;gdEnsureListed(e,false);
        if(b.dying){bossDeath(b,e,c,w,h);return;}
        if(b.phase==='emerge'){   //게이트에서 걸어 나옴: 작게 -> 크게, 한 걸음마다 땅이 울림
            var k=Math.min(1,b.t/220),ek=k*k*(3-2*k),v=window.__gdCoreView||{gx:w/2,gy:h*.2};
            b.scale=.12+.88*ek;b.x=v.gx+(w*.5-v.gx)*ek;b.y=(v.gy+b.s*.12)+(h*.52-(v.gy+b.s*.12))*ek;
            if(b.t%44===0){shakeUntil=Math.max(shakeUntil||0,gameTime+10+Math.floor(14*ek));camKick=Math.max(camKick||0,.2+.5*ek);snd(window.crash01_sound);try{gdVibrate(60);}catch(err){}}
            if(k>=1){b.phase='fight';b.scale=1;}}
        else{
            if(!b.rage&&b.life<b.maxLife*.45){b.rage=true;popText.push({x:b.x,y:b.y-b.s*1.05,text:'OVERDRIVE',t:0,col:'#ff4a6a'});gdCaption(FEM?'더 사나워졌어! 레이저랑 미사일이 같이 와!':'출력이 오른다! 레이저와 미사일을 동시에 쏜다!');}
            //등 뒤 엔진을 뿜으며 앞뒤·좌우로 미끄러지듯 이동 (공격 중엔 느리게, 화나면 더 크게·빠르게)
            bossDrift(b,w,h,{tmin:b.rage?60:80,tvar:70,xl:.26,xr:.74,zl:.56,zr:b.rage?1.3:1.24,acc:b.rage?.0015:.0012,atkSlow:.35,maxV:b.rage?3:2.4});
            var lift=Math.min(1,b.speed/1.1)*h*.035;   //빠르게 움직이면 살짝 떠오름
            b.hover=(b.hover||0)+(lift-(b.hover||0))*.08;
            b.y=h*.52+(b.z-1)*h*.32-b.hover;b.s=b.s0*b.z;
            b.step++;if(b.speed>.35&&b.hover<h*.012&&b.step%34===0){shakeUntil=Math.max(shakeUntil||0,gameTime+6);camKick=Math.max(camKick||0,.12);}
            b.face=pc.x<b.x?1:-1;
            if(!b.atk&&--b.cd<=0){var pool=b.rage?['cannon','barrage','burst','combo','combo']:['cannon','barrage','barrage','burst'];var pick=pool[Math.floor(Math.random()*pool.length)];if(pick===b.last&&Math.random()<.6)pick=pool[(pool.indexOf(pick)+1)%pool.length];b.atk=pick;b.last=pick;b.at=0;
                //가끔 출력 폭주: 같은 공격이 훨씬 세게 나옴 (화나면 더 자주)
                b.surge=Math.random()<(b.rage?.45:.3);if(b.surge){popText.push({x:b.x,y:b.y-b.s*1.1,text:'OVERLOAD!!',t:0,col:'#ff3a5c'});camKick=Math.max(camKick||0,.4);shakeUntil=Math.max(shakeUntil||0,gameTime+14);}}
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
            if(b.at===1){var ch=b.rage?58:76;b.cFire=b.surge?104:76;eLasers.push({owner:null,big:true,wave:true,dmg:4,grazeDmg:2,posFn:function(){return boss&&!boss.dying?bossPt(MUZZLE):null;},t:0,ang:null,hit:false,w:(b.rage?165:142)*(b.surge?1.35:1),ch:ch,fire:b.cFire,rgb:'255,40,80'});gdEnemySfx('lcharge');b.chargeEnd=ch;popText.push({x:mz.x,y:mz.y-40,text:'ANNIHILATION CANNON',t:0,col:'#ff5a7a'});}
            if(b.at===b.chargeEnd){camKick=Math.max(camKick||0,b.surge?1.3:.9);shakeUntil=Math.max(shakeUntil||0,gameTime+(b.surge?60:40));try{gdVibrate(300);}catch(err){}}
            //발사 순간 포구에서 퍼지는 탄막 고리 (폭주 땐 두 겹 더)
            var rings=b.surge?[0,14,28]:(b.rage?[0]:[]);
            for(var ri=0;ri<rings.length;ri++)if(b.at===b.chargeEnd+rings[ri]){var nr=b.surge?20:14,a0=Math.random()*Math.PI*2;for(var j=0;j<nr;j++)eShoot(e,mz.x,mz.y,a0+j/nr*Math.PI*2,3.2+ri*.4,'spread');gdEnemySfx('spread');}
            if(b.atk==='cannon'&&b.at>b.chargeEnd+(b.cFire||72)+2)done=true;
        }
        if(b.atk==='barrage'||b.atk==='combo'){
            //미사일 무더기: 등·어깨 발사기에서 연달아 (예고 빛 뒤)
            var start=b.atk==='combo'?b.chargeEnd+6:26,vol=(b.rage?5:4)+(b.surge?3:0),gp=b.surge?8:10,kr=b.surge?2:1,hm=b.surge?3:2;
            if(b.at>=start&&(b.at-start)%gp===0&&(b.at-start)/gp<vol){for(var i=0;i<BACK_PODS.length;i++){var p=bossPt(BACK_PODS[i]);for(var k=-kr;k<=kr;k++)eShoot(e,p.x,p.y,angTo(p.x,p.y,pc.x,pc.y)+k*.2+(Math.random()-.5)*.1,4.4+Math.random()*(b.surge?1.6:.9),'rocket');}
                for(var hh=0;hh<hm;hh++){var hp=bossPt(BACK_PODS[(hh+(b.at/gp|0))%3]);eShoot(e,hp.x,hp.y,-Math.PI/2+(Math.random()-.5)*1.8,2.8+Math.random()*.6,'homing');}gdEnemySfx('rocket');camKick=Math.max(camKick||0,b.surge?.3:.18);}
            if(b.at>start+gp*vol+20)done=true;
        }
        if(b.atk==='burst'){   //캐논 연사: 굵은 조준탄 여덟 발 (화나면 3갈래, 폭주하면 5갈래로 더 빠르게 열두 발)
            var bi=b.surge?5:7,bn=b.surge?12:8,bw=b.surge?2:(b.rage?1:0);
            if(b.at>=30&&(b.at-30)%bi===0&&(b.at-30)/bi<bn){var ba=angTo(mz.x,mz.y,pc.x,pc.y);for(var m=-bw;m<=bw;m++)eShoot(e,mz.x,mz.y,ba+m*.16,b.surge?7.4:6.6,'aim');gdEnemySfx('aim');if(window.gdSyn)gdSyn.gunshot(b.surge||b.rage);   /*연발 총소리 탕!*/camKick=Math.max(camKick||0,b.surge?.22:.12);}
            if(b.at>30+bi*bn+12)done=true;
        }
        if(done){b.atk=null;b.surge=false;b.cd=(b.rage?40:62)+Math.floor(Math.random()*30);}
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
        c.save();c.translate(b.x+(b.jx||0),b.y+(b.jy||0));if(b.tilt)c.rotate(b.tilt);c.scale(b.face,1);gdDrawSized(c,im,-iw/2,-ih,iw,ih,"rgba(170,60,255,.55)",18);c.restore();
        if(b.dying&&b.dying<FIN_BOOM){var hk=b.dying>FIN_IMP?(b.dying-FIN_IMP)/(FIN_BOOM-FIN_IMP):.15+.2*Math.random();c.save();c.globalCompositeOperation="lighter";c.globalAlpha=hk;c.drawImage(bulletSprite(PAL.fin.m),b.x-iw*.65,b.y-ih*1.05,iw*1.3,ih*1.1);c.restore();}   //과부하로 몸이 달아오름
        //캐논 포구: 평소엔 붉게 맥동, 충전 중엔 점점 커지는 빛
        c.globalCompositeOperation='lighter';var mz=bossPt(MUZZLE),charging=(b.atk==='cannon'||b.atk==='combo')&&b.at<(b.chargeEnd||0),cr=ih*(.03+.02*Math.sin(b.t*.2));
        if(charging){var q=b.at/b.chargeEnd;cr=ih*(.04+.12*q);c.globalAlpha=alpha*(.6+.4*Math.sin(b.t*.8));c.drawImage(bulletSprite('255,60,90'),mz.x-cr*2,mz.y-cr*2,cr*4,cr*4);}
        c.globalAlpha=alpha;c.drawImage(bulletSprite('255,40,60'),mz.x-cr,mz.y-cr,cr*2,cr*2);
        //미사일 발사 예고: 등 발사기가 주황빛
        if((b.atk==='barrage'&&b.at<26)||(b.atk==='combo'&&b.at>(b.chargeEnd||0)-14&&b.at<(b.chargeEnd||0)+6)){for(var i=0;i<BACK_PODS.length;i++){var p=bossPt(BACK_PODS[i]),r=ih*.05*(Math.floor(b.t/3)%2?1:.75);c.drawImage(bulletSprite('255,150,50'),p.x-r,p.y-r,r*2,r*2);}}
        if(b.hit>0){b.hit--;c.globalAlpha=.22*alpha;c.drawImage(bulletSprite('255,235,255'),b.x-iw*.5,b.y-ih*.95,iw,ih*.9);}
        if(b.surge&&b.atk&&!b.dying){c.globalAlpha=alpha*(.2+.14*Math.sin(b.t*.9));c.drawImage(bulletSprite('255,40,80'),b.x-iw*.7,b.y-ih*1.1,iw*1.4,ih*1.2);   //출력 폭주: 몸이 붉게 달아오름
            if(b.t%4===0)s3Arcs(b.x,b.y-ih*.55,ih*.45,1,'255,90,130');}
        c.restore();
    }

    var baseBlast=gdFinalBlastUpdate;gdFinalBlastUpdate=function(){var r=baseBlast.apply(this,arguments);if(status==2){if(gdStage>=3)s3GateTick();s3FxDraw();}else s3FxClear();return r;};   //스테이지 03 폭발 연출을 매 프레임 그림
    // ---------- 스테이지 03 흐름 연결 ----------
    //두 번째 옛 보스를 쓰러뜨리면 원래는 수송함/합체 보스가 나옴 -> 스테이지 03 에선 중간 보스
    var baseFoeShipStart=foeShipStart;foeShipStart=function(){if(gdStage===3){if(!mid&&!boss)midStart();return;}return baseFoeShipStart.apply(this,arguments);};
    var baseFusionStart=gdFactoryFusionStart;gdFactoryFusionStart=function(){if(gdStage===3){if(!mid&&!boss)midStart();return;}return baseFusionStart.apply(this,arguments);};
    //(검으로 막기가 안 되던 문제) 중간 보스가 빔 블레이드를 들고 다가오면 플레이어 검(근접 모드)이 켜지게 -> 밀거나 방향키로 베어 칼끼리 맞부딪칠 수 있음
    // (예전엔 근접 모드가 일반 적의 돌격 상태에서만 켜져서, 보스 칼 공격 중엔 플레이어가 검을 휘두를 수 없었음)
    var baseMelee3=meleeUpdate;meleeUpdate=function(){baseMelee3.apply(this,arguments);if(gdStage!==3||status!=2)return;
        var b=mid;if(!b||b.dying||b.atk!=='blades'||!b.blade||b.at<6)return;
        var pc=playerCenter(),reach=b.s*BL_LEN+MELEE_ALERT,best=null,bd=1e9;
        for(var i=0;i<2;i++){var hd=midHand(i),dd=Math.hypot(hd.x-pc.x,hd.y-pc.y);if(dd<bd){bd=dd;best=hd;}}
        if(!best||bd>reach)return;meleeActive=true;if(gameTime-lastSlash>30)lastSwipeDir=best.x<pc.x?-1:1;   //검이 보스 쪽을 향함
        var c=Context,pr=26+6*Math.sin(gameTime*.5);c.save();c.globalCompositeOperation='lighter';c.strokeStyle='rgba(120,230,255,.85)';c.lineWidth=3;c.beginPath();c.arc(best.x,best.y,pr,0,6.2832);c.stroke();c.restore();};   //막을 곳 표시
    var baseMinor=gdMinorSpawner;
    gdMinorSpawner=function(){
        if(gdStage===3&&status==2){
            if(gameTime<s3LastTime)s3Reset();s3LastTime=gameTime;
            if(!s3Primed){s3Primed=true;nextDebris=gameTime+120;}
            if(gameTime>=nextDebris&&player_size<=140&&!gdFinalStage&&!mid&&!boss&&!s3Gate&&!gdVictory){nextDebris=gameTime+150+Math.floor(Math.random()*140);
                var n=enemy_array.filter(function(q){return q&&q.enemy_type==17&&q.enemyy!=null;}).length;if(n<3)debrisStart();}
            //(중간 보스 안 나오던 문제 대비) 분대장 보스 2마리(체력 50)를 잡아야 중간 보스가 나옴. 약 3000틱(약 55초)이 지나도 분대장 보스가 하나도 안 나왔다면 건너뛰고 바로 중간 보스 등장
            if(gameTime>=3000&&enemy_boss_01_status==0&&enemy_boss_02_status==0&&!mid&&!boss&&!s3Gate&&!gdVictory){enemy_boss_01_status=2;enemy_boss_02_status=2;}
            //중간 보스가 쓰러진 뒤 잠시 후 최종 보스가 게이트에서 나옴
            if(s3After&&gameTime>=s3After&&!boss){s3After=0;bossStart();}
            if(mid&&!mid.dying)return;   //중간 보스와 싸우는 동안 잡몹 생성 안 함
        }
        return baseMinor.apply(this,arguments);
    };
    var basePos=gdEnemyPosition;
    //최종 보스가 쓰러지기 시작한 뒤(폭발 -> 게이트 -> 승리)에는 조무래기를 계속 지워 둠
    //(지운 적도 옛 이동 코드가 null 위치에 숫자를 더해 되살려 놓으므로, 여기서 이동까지 건너뜀)
    function s3Endgame(){return gdStage===3&&((boss&&boss.dying)||s3Gate||gdVictory);}
    //중간 보스가 나와 있는 동안에는 조무래기 적을 안 나오게 (보스와 1:1)
    function s3MidOnly(){return gdStage===3&&mid&&!mid.dying;}
    gdEnemyPosition=function(e){if(e&&e.enemy_type!=18&&e.enemy_type!=19&&s3MidOnly()){e.enemyy=null;e.gdRect=null;e.gdSentry=null;e.gdDebris=null;return 'handled';}
        if(e&&e.enemy_type!=19&&s3Endgame()){e.enemyy=null;e.gdRect=null;e.gdSentry=null;e.gdDebris=null;return 'handled';}if(e){if(e.enemy_type==17){debrisUpdate(e);return 'handled';}if(e.enemy_type==18){midUpdate(e);return 'handled';}if(e.enemy_type==19){bossUpdate(e);return 'handled';}}return basePos.apply(this,arguments);};
    var baseDamage=damageEnemy;
    damageEnemy=function(e,dmg){
        if(e&&e.enemy_type==17){var r=e.gdRect;minorDamage(e,dmg);if(!e.gdSentry&&e.gdDebris){e.gdDebris=null;if(r){gameScore=parseInt(gameScore)+90;if(fx())fx().boom(r.x+r.w/2,r.y+r.h/2,r.w*.8,false);if(Math.random()<.2&&fx())fx().dropCapsule(r.x+r.w/2,r.y+r.h/2);}}return;}
        if(e&&e.enemy_type==18&&mid&&mid.e===e){if(mid.dying||mid.t<150)return;mid.life-=Math.max(.5,dmg);mid.hit=4;if(mid.life<=0){mid.life=0;mid.dying=1;try{gdDropRevive(mid.x,mid.y+mid.s*.4);}catch(err){}mid.atk=null;eBullets=[];eLasers=[];gameScore=parseInt(gameScore)+6000;}return;}
        if(e&&e.enemy_type==19&&boss&&boss.e===e){if(boss.dying||boss.phase!=='fight')return;boss.life-=Math.max(.5,dmg);boss.hit=4;if(boss.life<=0){boss.life=0;boss.dying=1;boss.atk=null;eBullets=[];eLasers=[];gameScore=parseInt(gameScore)+12000;gdCaption(FEM?'쓰러진다…! 전부 날아가!':'놈이 무너진다…! 피해라!');}return;}
        return baseDamage.apply(this,arguments);
    };
    //검으로 베어도 보스에 피해가 들어가도록 (enemySlashHit 이 쓰는 원래 피해 처리로 연결)
    //개발/테스트: ?boss=s3mid 는 중간 보스, ?boss=s3final 은 최종 보스부터
    try{var bp=new URLSearchParams(location.search).get('boss');if(bp==='s3mid'||bp==='s3final'){var wait=setInterval(function(){if(typeof status!=='undefined'&&status==2&&gameTime>60&&player_size<=140){clearInterval(wait);if(bp==='s3mid')midStart();else bossStart();}},300);}}catch(err){}
    //다음 스테이지(04)에서도 같은 폭발 연출·보스 도구를 쓰도록 공개 (매 프레임 그리기는 위 gdFinalBlastUpdate 에서 계속됨)
    window.GDS3Kit={S3:S3,rnd:rnd,plasma:s3Plasma,ring:s3Ring,bits:s3Bits,arcs:s3Arcs,embers:s3Embers,smoke:s3Smoke,flash:s3Flash,sfx:s3Sfx,pop:s3Pop,shards:s3Shards,
        drift:bossDrift,thrust:drawThrust,emitTrail:emitTrail,drawTrail:drawTrail,thrustAng:thrustAng,gauge:drawGauge,setRect:bossSetRect,clearMinions:clearMinions,cleanWhite:cleanWhite,ready:ready,canHitPlayer:canHitPlayer};
    window.__gdS3={set:function(m,b){mid=m;boss=b;},   /*(멀티) 게스트가 호스트의 보스 상태를 그대로 받음*/
        mid:function(){midStart();},boss:function(){bossStart();},debris:function(){debrisStart();},state:function(){return{mid:mid,boss:boss};}};   //(개발용)
})();
