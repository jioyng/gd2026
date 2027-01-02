/* Stage 04: 콜로니 원시 지구 (R-16). stage01.js, stage02.js, stage03.js 다음에 불러옴.
   - 배경: js/city.js 의 GDCity.drawNature (가운데 강 + 양옆 숲·공원, 강 끝 폭포)
   - 기계 익룡 (enemy_type 20): 하늘을 미끄러지듯 날다 탄을 뿌리고 플레이어에게 급강하
   - 기계 물뱀 (enemy_type 21): 강물 속에서 몸을 아치처럼 솟구쳐 머리를 들고 레이저를 쏜 뒤 다시 물속으로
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
    //정면을 바라보며 총을 겨눈 그림 (정면 돌격 공격용). 점은 그림 비율: 총구, 눈, 발, 등 분사구
    var midFront=null,MF_MUZ=[.25,.06],MF_EYE=[.54,.15],MF_FEET=[[.22,.95],[.78,.97]],MF_BACK=[[.18,.2],[.86,.2]],MF_W=417/734;
    (function(){var im=new Image();im.onload=function(){midFront=rexClean(im,200,30);};im.src='./img/stage4_midboss_front.png?v=20261210a';})();
    //최종 보스 그림 (있으면 사용): img/stage4_boss.png - 오른쪽을 보는 모습, 흰 배경은 자동으로 지움. 없으면 코드로 그린 메카 티라노
    var rexImg=null,rexGlow=null,REX_IH=1.15,REX_IW=1;
    //티라노 그림: 가장자리에서 이어진 밝은 회백색 배경만 지움(불투명 그림용) + 입·노심·미사일 위치를 그림에 맞춤
    function rexClean(im,thr,sat){thr=thr||205;sat=sat||24;
        try{var w=im.naturalWidth,h=im.naturalHeight,cv=document.createElement('canvas');cv.width=w;cv.height=h;var cx=cv.getContext('2d',{willReadFrequently:true});cx.drawImage(im,0,0);
            var id=cx.getImageData(0,0,w,h),d=id.data,seen=new Uint8Array(w*h),q=new Uint32Array(w*h),hd=0,tl=0;
            function ok(n){var p=n*4;if(d[p+3]<12)return true;var r=d[p],g=d[p+1],b=d[p+2];return Math.min(r,g,b)>thr&&Math.max(r,g,b)-Math.min(r,g,b)<sat;}
            function push(n){if(seen[n]||!ok(n))return;seen[n]=1;q[tl++]=n;}
            for(var x=0;x<w;x++){push(x);push((h-1)*w+x);}for(var y=0;y<h;y++){push(y*w);push(y*w+w-1);}
            while(hd<tl){var k=q[hd++],kx=k%w;if(kx>0)push(k-1);if(kx<w-1)push(k+1);if(k>=w)push(k-w);if(k+w<w*h)push(k+w);}
            for(var z=0;z<w*h;z++)if(seen[z])d[z*4+3]=0;cx.putImageData(id,0,0);return cv;}catch(err){return im;}
    }
    //붉은 장갑만 골라 금속성 발광 붉은색으로 다시 칠함 (그림 자체도 바꾸고, 빛나는 겹칠 마스크도 만듦)
    function rexGlowMask(src){
        try{var w=src.width,h=src.height,g=src.getContext('2d',{willReadFrequently:true}),id=g.getImageData(0,0,w,h),d=id.data,
            mk=document.createElement('canvas');mk.width=w;mk.height=h;var mc=mk.getContext('2d'),md=mc.createImageData(w,h),o=md.data;
            for(var p=0;p<d.length;p+=4){if(d[p+3]<20)continue;var r=d[p],gg=d[p+1],b=d[p+2],red=r-Math.max(gg,b);
                if(red>35){var L=(r+gg+b)/3/255,k=Math.min(1,(red-35)/70);   //붉은 부분: 밝고 채도 높은 금속 빨강 (밝은 곳은 하이라이트)
                    d[p]=Math.min(255,r*(1-k)+k*(150+L*160));d[p+1]=gg*(1-k)+k*(18+L*70);d[p+2]=b*(1-k)+k*(28+L*60);
                    o[p]=255;o[p+1]=40+L*60;o[p+2]=40;o[p+3]=Math.round(k*200);}
                else{var gr=(r+gg+b)/3;d[p]=Math.min(255,gr*.9+r*.1+6);d[p+1]=Math.min(255,gr*.92+gg*.08+8);d[p+2]=Math.min(255,gr*.95+b*.05+14);}}   //회색 뼈대는 살짝 푸른 강철빛
            g.putImageData(id,0,0);mc.putImageData(md,0,0);return mk;}catch(err){return null;}
    }
    //티라노 포효 소리 (합성): 낮은 톱니파가 미끄러지며 일그러지고, 거친 숨소리 잡음이 섞임
    //(소리 깨짐 보완) 따로 소리 장치(AudioContext)를 하나 더 만들면 게임 소리와 합쳐질 때 리미터를 거치지 않아 깨지고, 장치 두 개가 겹쳐 지직거림
    // -> 게임 소리 장치(GDAudio)를 같이 쓰고, 효과음 입구로 보내 리미터를 거치게 함
    var rexAC=null,rexOut=null;
    function rexCtx(){if(rexAC)return rexAC;var E=window.GDAudio&&GDAudio._sfx&&GDAudio._sfx();if(E){rexAC=E.ctx;rexOut=E.out;}else{rexAC=new (window.AudioContext||window.webkitAudioContext)();rexOut=rexAC.destination;}return rexAC;}
    function rexRoar(big){
        try{rexCtx();var ac=rexAC;if(ac.state==='suspended')ac.resume();
            var t0=ac.currentTime,dur=big?2.4:1.6,out=ac.createGain();out.gain.setValueAtTime(0,t0);out.gain.linearRampToValueAtTime(big?.55:.4,t0+.12);out.gain.setValueAtTime(big?.55:.4,t0+dur*.55);out.gain.exponentialRampToValueAtTime(.001,t0+dur);
            var ws=ac.createWaveShaper(),cv=new Float32Array(1024);for(var i=0;i<1024;i++){var x=i/512-1;cv[i]=Math.tanh(x*4);}ws.curve=cv;
            var lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.setValueAtTime(900,t0);lp.frequency.linearRampToValueAtTime(2200,t0+.3);lp.frequency.linearRampToValueAtTime(500,t0+dur);lp.Q.value=4;
            ws.connect(lp);lp.connect(out);out.connect(rexOut);
            [[1,0],[1.5,8],[.5,-6],[2.02,3]].forEach(function(v,ix){var o=ac.createOscillator(),og=ac.createGain();o.type=ix===2?'square':'sawtooth';var f0=(big?95:120)*v[0];
                o.frequency.setValueAtTime(f0*.7,t0);o.frequency.linearRampToValueAtTime(f0*1.35,t0+.25);o.frequency.linearRampToValueAtTime(f0*1.1,t0+dur*.6);o.frequency.linearRampToValueAtTime(f0*.55,t0+dur);o.detune.value=v[1]*10;
                var lfo=ac.createOscillator(),lg=ac.createGain();lfo.frequency.value=22+ix*7;lg.gain.value=f0*.08;lfo.connect(lg);lg.connect(o.frequency);lfo.start(t0);lfo.stop(t0+dur);   //목 떨림
                og.gain.value=ix===0?.5:.22;o.connect(og);og.connect(ws);o.start(t0);o.stop(t0+dur);});
            var nb=ac.createBuffer(1,Math.floor(ac.sampleRate*dur),ac.sampleRate),nd=nb.getChannelData(0);for(var j=0;j<nd.length;j++)nd[j]=Math.random()*2-1;
            var ns=ac.createBufferSource();ns.buffer=nb;var bp=ac.createBiquadFilter();bp.type='bandpass';bp.frequency.setValueAtTime(700,t0);bp.frequency.linearRampToValueAtTime(1600,t0+.3);bp.frequency.linearRampToValueAtTime(400,t0+dur);bp.Q.value=1.2;
            var ng=ac.createGain();ng.gain.value=.35;ns.connect(bp);bp.connect(ng);ng.connect(ws);ns.start(t0);
        }catch(err){}
    }
    //티라노 자세 그림 여러 장: 걷기(옆모습), 포효(올려다본 모습), 덮치기(앞으로 달려드는 모습). 상황에 따라 바꿔 그리고 부드럽게 겹쳐 바뀜
    //점은 원본 그림 비율 (x, y), 모두 오른쪽을 보는 기준. flip 이면 원본이 왼쪽을 봐서 좌우를 뒤집음
    var REX_POSES={},REX_LEGS=[-.3,.14];
    function rexUsePose(p){if(!p)return;rexImg=p.img;rexGlow=p.glow;REX_IW=p.IW;REX_IH=p.IH;REX_MOUTH=p.mouth;REX_CORE=p.core;REX_PLATES=p.plates;REX_LEGS=p.legs;REX_SPIKES=p.spikes||[];}
    //등 갈퀴: 그림의 등 선을 따라 미사일 앞끝(탄두)처럼 생긴 뾰족한 갈퀴를 촘촘히 세움 -> 여기서 연발 미사일이 나감
    //  back: 원본 그림 비율의 등 선, ang: 갈퀴가 향하는 방향(오른쪽을 보는 기준), n: 갈퀴 수
    function rexMakeSpikes(back,ang,n,tb){var pts=back.map(tb),seg=[],tot=0,i;for(i=1;i<pts.length;i++){var d=Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]);seg.push(d);tot+=d;}
        var out=[];for(var k=0;k<n;k++){var s=(k+.5)/n*tot,j=0;while(j<seg.length-1&&s>seg[j]){s-=seg[j];j++;}var f=Math.min(1,s/seg[j]),A=pts[j],B=pts[j+1];
            out.push({x:A[0]+(B[0]-A[0])*f,y:A[1]+(B[1]-A[1])*f,a:ang+(k%2?.08:-.06),L:k%2?.1:.135,w:k%2?.03:.038});}
        return out;}
    function rexSpikeTip(s){return[s.x+Math.cos(s.a)*s.L,s.y+Math.sin(s.a)*s.L];}
    function rexDrawSpikes(c,p,a,b){var S=p.spikes;if(!S||!S.length)return;c.save();c.globalAlpha=a;
        for(var i=0;i<S.length;i++){var s=S[i],L=s.L,w=s.w;c.save();c.translate(s.x,s.y);c.rotate(s.a);
            c.fillStyle='#24262b';c.fillRect(-.012,-w*.75,.03,w*1.5);   //몸에 박힌 받침
            var g=c.createLinearGradient(0,-w/2,0,w/2);g.addColorStop(0,'#eef1f4');g.addColorStop(.5,'#9aa0a8');g.addColorStop(1,'#4a4e56');c.fillStyle=g;
            c.beginPath();c.moveTo(0,-w/2);c.lineTo(L*.45,-w/2);c.quadraticCurveTo(L*.85,-w*.4,L,0);c.quadraticCurveTo(L*.85,w*.4,L*.45,w/2);c.lineTo(0,w/2);c.closePath();c.fill();   //은빛 몸통 + 둥글게 뾰족해지는 앞끝
            var rg=c.createLinearGradient(0,-w/2,0,w/2);rg.addColorStop(0,'#ff6a6a');rg.addColorStop(.5,'#b81e2a');rg.addColorStop(1,'#5a0a12');c.fillStyle=rg;
            c.beginPath();c.moveTo(L*.58,-w*.47);c.quadraticCurveTo(L*.88,-w*.36,L,0);c.quadraticCurveTo(L*.88,w*.36,L*.58,w*.47);c.closePath();c.fill();   //붉은 탄두 끝
            c.fillStyle='#2a2c31';c.fillRect(L*.3,-w/2,L*.05,w);   //띠
            var fl=b.sf&&b.sf[i];if(fl>0){c.globalCompositeOperation='lighter';c.globalAlpha=a*Math.min(1,fl/6);c.drawImage(bulletSprite('255,170,60'),L-w*2,-w*2,w*4,w*4);c.globalCompositeOperation='source-over';c.globalAlpha=a;}   //발사 섬광
            c.restore();}
        c.restore();}
    function rexLoadPose(name,src,ih,flip,thr,sat,pts){
        var im=new Image();im.onload=function(){
            var cl=rexClean(im,thr,sat);if(!cl.getContext)return;var w=cl.width,h=cl.height,g=cl.getContext('2d',{willReadFrequently:true}),d=g.getImageData(0,0,w,h).data,x0=w,y0=h,x1=0,y1=0;
            for(var y=0;y<h;y++)for(var x=0;x<w;x++)if(d[(y*w+x)*4+3]>20){if(x<x0)x0=x;if(x>x1)x1=x;if(y<y0)y0=y;if(y>y1)y1=y;}
            if(x1<=x0||y1<=y0)return;var bw=x1-x0+1,bh=y1-y0+1,cv=document.createElement('canvas');cv.width=bw;cv.height=bh;var cc=cv.getContext('2d');
            if(flip){cc.translate(bw,0);cc.scale(-1,1);}cc.drawImage(cl,x0,y0,bw,bh,0,0,bw,bh);   //배경 지운 부분만 잘라냄
            var IW=ih*bw/bh;function tb(r){var rx=flip?1-r[0]:r[0],nx=(rx*w-(flip?w-1-x1:x0))/bw,ny=(r[1]*h-y0)/bh;return[(nx-.5)*IW,-(1-ny)*ih];}
            var p={img:cv,glow:rexGlowMask(cv),IW:IW,IH:ih,mouth:tb(pts.mouth),core:tb(pts.core),plates:pts.plates.map(tb),legs:pts.legs.map(function(lx){return tb([lx,1])[0];}),spikes:pts.back?rexMakeSpikes(pts.back,pts.bang,pts.bn,tb):[],tail:pts.tail?(function(){var t=tb(pts.tail);return[t[0],t[1],pts.tail[2],pts.tail[3]];})():null,horn:pts.horn?(function(){var t=tb(pts.horn);return[t[0],t[1],pts.horn[2],pts.horn[3]];})():null};
            REX_POSES[name]=p;if(!rexImg||name==='side')rexUsePose(p);};
        im.src=src;
    }
    rexLoadPose('roar','./img/stage4_boss.png?v=20261209a',1.15,false,205,24,{mouth:[.6,.31],core:[.52,.6],plates:[[.36,.16],[.62,.1],[.22,.55],[.73,.55],[.88,.52]],horn:[.62,.13,-.9,.27],legs:[.24,.62],back:[[.71,.43],[.77,.49],[.8,.55],[.81,.61],[.79,.67]],bang:-.5,bn:8});   //포효 (초음파·포효·정면 사격)
    rexLoadPose('side','./img/stage4_boss_side.png?v=20261209a',.78,false,165,30,{mouth:[.93,.6],core:[.67,.55],plates:[[.49,.35],[.37,.42],[.62,.3],[.79,.44],[.15,.45]],tail:[.01,.6,Math.PI-.1,.035],horn:[.86,.34,-1.0,.27],legs:[.46,.68],back:[[.24,.46],[.31,.36],[.37,.3],[.44,.32],[.5,.35],[.57,.33],[.63,.33],[.69,.36]],bang:-Math.PI/2-.5,bn:14});   //걷기 옆모습
    rexLoadPose('lunge','./img/stage4_boss_lunge.png?v=20261209a',.95,true,205,24,{mouth:[.15,.66],core:[.42,.7],plates:[[.55,.25],[.72,.18],[.88,.33],[.45,.3],[.65,.4]],tail:[.97,.2,Math.PI+.25,-.03],horn:[.12,.5,-.7,.27],legs:[.33,.6],back:[[.37,.16],[.45,.12],[.54,.15],[.62,.17],[.7,.2],[.78,.24]],bang:-Math.PI/2-.5,bn:12});   //덮치기 (돌진·꼬리)

    // ---------- 스테이지 04 곡 ----------
    window.gdStage4Track=function(){if(!window.__natureTrack)window.__natureTrack=GDMusic.track('nature',{volume:.62});return window.__natureTrack;};
    setTimeout(function(){try{if(gdStage>=3&&!window.__natureTrack)window.__natureTrack=GDMusic.track('nature',{volume:.62});}catch(e){}},4000);   //미리 녹음 준비
    var baseNextStage=gdNextStage;
    gdNextStage=function(){var r=baseNextStage.apply(this,arguments);if(gdStage===5){s4Reset();gdCaption(FEM?'여기가 원시 지구… 콜로니 안에 이런 숲이 있었다니!':'원시 지구다. 강을 따라간다… 숲에 뭔가 숨어 있다.');}return r;};
    var nextBird=0,nextDino=0,nextFish=0,s4Primed=false,s4LastTime=-1,s4After=0,s4Win=null;
    function s4Reset(){mid=null;boss=null;nextBird=0;nextDino=0;nextFish=0;s4Primed=false;s4After=0;s4Win=null;rangerRevealed=false;}

    // ================= 일반 적 =================
    function natStart(type,d){var e=foeMakeEnemy(type);if(!e)return null;e.gdNat=d;e.gdSentry=d;e.enemyx=0;e.enemyy=0;e.enemyw=10;e.enemyh=10;e.enemy_life=d.life;return e;}

    // ---------- 기계 익룡 (enemy_type 20) ----------
    function birdStart(){
        var w=W(),h=H(),dir=Math.random()<.5?1:-1;
        natStart(20,{kind:'bird',t:0,phase:'glide',dir:dir,x:dir>0?-w*.08:w*1.08,y:h*(.08+Math.random()*.14),vx:dir*(2.2+Math.random()*1.4),s:w*.16,glide:70+(Math.random()*70|0),shot:25+(Math.random()*30|0),life:3});   //(쉽게) 체력 4 -> 3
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

    // ---------- 기계 물뱀 (enemy_type 21): 강물 속에서 몸을 아치처럼 솟구치며 머리를 들고 -> 레이저 -> 다시 물속으로 ----------
    function dinoStart(){
        var v=NV(),z=4.2+Math.random()*3,wx=(Math.random()*2-1)*(v.rb-.3);
        natStart(21,{kind:'serpent',t:0,phase:'rise',wx:wx,z:z,r:0,side:wx<0?1:-1,life:5,hold:60+(Math.random()*20|0)});
    }
    function serpPts(d){   //몸 마디 위치 (화면 좌표): 뒤쪽 물속 혹 + 솟아오른 몸 + 머리
        var p=proj(d.wx,0,d.z),s=p.s,bx=p.x,by=p.y,r=d.r,sd=d.side,sw=Math.sin(d.t*.06)*s*.08;
        var A=[bx-sd*s*1.9,by],B=[bx-sd*s*1.35,by-s*.55*r],C=[bx-sd*s*.8,by],   //뒤쪽 혹 (물 위로 살짝)
            P0=[bx-sd*s*.65,by],P1=[bx-sd*s*.35,by-s*1.9*r],P2=[bx+sd*s*.35+sw,by-s*2.1*r],P3=[bx+sd*s*.45+sw,by-s*1.55*r];   //솟은 몸 -> 머리 (앞으로 숙임)
        var pts=[],i,u;
        for(i=0;i<=5;i++){u=i/5;pts.push({x:(1-u)*(1-u)*A[0]+2*(1-u)*u*B[0]+u*u*C[0],y:(1-u)*(1-u)*A[1]+2*(1-u)*u*B[1]+u*u*C[1],k:.55+.15*u});}
        for(i=1;i<=12;i++){u=i/12;var a=(1-u)*(1-u)*(1-u),b2=3*(1-u)*(1-u)*u,c2=3*(1-u)*u*u,e2=u*u*u;pts.push({x:a*P0[0]+b2*P1[0]+c2*P2[0]+e2*P3[0],y:a*P0[1]+b2*P1[1]+c2*P2[1]+e2*P3[1],k:.7+.3*u});}
        return{pts:pts,s:s,by:by,bx:bx};
    }
    function serpHead(d){var q=serpPts(d),h=q.pts[q.pts.length-1];return{x:h.x,y:h.y,s:q.s};}
    function dinoUpdate(e){
        var d=e.gdNat,c=Context,w=W(),h=H(),pc=playerCenter();d.t++;d.z=Math.max(3.2,d.z-.012);
        if(d.phase==='rise'){d.r=Math.min(1,d.t/34);var r0=d.r*d.r*(3-2*d.r);d.r=r0;
            if(d.t===1){var p0=proj(d.wx,0,d.z);splash(p0.x,p0.y,p0.s*1.2);try{gdVibrate(30);}catch(err){}snd(window.crash01_sound);}
            if(d.t>=34){d.phase='aim';d.t2=0;}}
        else if(d.phase==='aim'){d.r=1;d.t2++;
            if(d.t2===8){popText.push({x:serpHead(d).x,y:serpHead(d).y-30,text:'!',t:0,col:'#ff5a5a'});
                eLasers.push({owner:null,posFn:function(){return d.phase!=='dive'&&e.gdNat===d?serpHead(d):null;},t:0,ang:null,hit:false,w:26,ch:40,fire:22,big:true,dmg:2,grazeDmg:1,rgb:'255,70,90'});gdEnemySfx('lcharge');}
            if(d.t2>=d.hold){d.phase='dive';d.t3=0;}}
        else{d.t3++;d.r=Math.max(0,1-d.t3/30);if(d.t3===24){var p1=proj(d.wx,0,d.z);splash(p1.x,p1.y,p1.s);}if(d.t3>=32){kill(e);return;}}
        var q=serpPts(d),hd=q.pts[q.pts.length-1];
        if(q.pts.length&&d.t%4===0&&d.r>.1)K.embers(q.pts[6].x,q.by,q.s*.15,1,'200,235,255',.6);   //물 위로 솟은 곳의 물방울
        drawSerpent(c,d,q);
        if(d.r>.4)setR(e,hd.x-q.s*.3,hd.y-q.s*.3,q.s*.6,q.s*.55,d.life);else hideR(e);
        if(d.r>.5&&!d.hit&&touching(hd.x,hd.y,q.s*.2)&&K.canHitPlayer()){d.hit=1;hitPlayerBy(e);}
    }
    function drawSerpent(c,d,q){
        var P=q.pts,s=q.s,i;if(s<2)return;
        c.save();c.beginPath();c.rect(-9999,-9999,99999,q.by+9999);c.clip();   //물 아래는 안 보임
        for(i=1;i<P.length;i++){if(i===6)continue;var A=P[i-1],B=P[i],ang=Math.atan2(B.y-A.y,B.x-A.x),len=Math.hypot(B.x-A.x,B.y-A.y)+s*.03,wd=s*.24*B.k;
            c.save();c.translate((A.x+B.x)/2,(A.y+B.y)/2);c.rotate(ang);
            var g=c.createLinearGradient(0,-wd/2,0,wd/2);g.addColorStop(0,'#6c7262');g.addColorStop(.5,'#4a5042');g.addColorStop(1,'#25291f');c.fillStyle=g;c.fillRect(-len/2,-wd/2,len,wd);   //올리브 장갑 마디
            c.fillStyle='#1f221d';c.fillRect(-len/2,-wd/2,s*.025,wd);   //마디 이음새
            c.fillStyle='#151715';c.beginPath();c.ellipse(0,-wd*.45,wd*.32,wd*.2,0,0,Math.PI*2);c.fill();c.fillStyle='#3a3d38';c.beginPath();c.ellipse(-wd*.06,-wd*.5,wd*.14,wd*.07,0,0,Math.PI*2);c.fill();   //등 위 둥근 돌기
            if(i%4===2){c.fillStyle='#e4e6e8';c.fillRect(-len*.3,wd*.35,len*.6,wd*.22);c.fillStyle='#b03028';c.fillRect(len*.25,wd*.35,len*.08,wd*.22);}   //하얀 미사일 포드
            c.restore();}
        //머리: 각진 블록 + 양옆 하얀 미사일 + 붉은 눈(레이저 구멍)
        var H2=P[P.length-1],H1=P[P.length-2],ha=Math.atan2(H2.y-H1.y,H2.x-H1.x),hs=s*.42;
        c.save();c.translate(H2.x,H2.y);c.rotate(ha);
        c.fillStyle='#5a604f';c.fillRect(-hs*.4,-hs*.38,hs*.95,hs*.76);c.fillStyle='#3a3f33';c.fillRect(-hs*.4,hs*.1,hs*.95,hs*.28);
        c.fillStyle='#e8eaec';c.fillRect(-hs*.3,-hs*.62,hs*.75,hs*.14);c.fillRect(-hs*.3,hs*.48,hs*.75,hs*.14);c.fillStyle='#c03a2e';c.fillRect(hs*.38,-hs*.62,hs*.1,hs*.14);c.fillRect(hs*.38,hs*.48,hs*.1,hs*.14);
        c.fillStyle='#d8a020';c.fillRect(-hs*.1,-hs*.3,hs*.2,hs*.08);
        c.restore();
        var gl=d.phase==='aim'?.6+.4*Math.sin(d.t*.7):.4;c.globalCompositeOperation='lighter';c.globalAlpha=gl;c.drawImage(bulletSprite('255,60,80'),H2.x+Math.cos(ha)*hs*.5-hs*.25,H2.y+Math.sin(ha)*hs*.5-hs*.25,hs*.5,hs*.5);
        c.restore();
        //물에 닿는 곳의 물결 고리
        c.save();c.strokeStyle='rgba(225,245,255,.55)';c.lineWidth=Math.max(1,s*.025);[P[0],P[5],P[6]].forEach(function(pt,ix){if(d.r<.05)return;var rw=s*(.3+.05*Math.sin(d.t*.2+ix));c.beginPath();c.ellipse(pt.x,q.by,rw,rw*.22,0,0,Math.PI*2);c.stroke();});c.restore();
    }

    // ---------- 날치 로봇 (enemy_type 22) ----------
    function fishStart(){
        var v=NV(),z=6+Math.random()*6,wx=(Math.random()*2-1)*(v.rb-.25);
        natStart(22,{kind:'fish',t:0,wx:wx,z:z,phase:'leap',dur:70+(Math.random()*20|0),life:1.5,splashed:false});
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

    // ================= 최종 보스: WILD RANGER (enemy_type 23) =================
    var mid=null;
    //그림 비율 기준 점: 몸 가운데(x), 평소 자세 총구, 조준 자세 총구, 눈
    var MB_CX=.72,MUZ_IDLE=[.008,.032],MUZ_AIM=[.03,.45],MB_EYE=[.692,.208],MB_FEET=[[.52,.98],[.83,.93]],MB_BACK=[[.62,.2],[.9,.22]];
    var PAL_MID={o:'60,160,70',m:'150,230,120',c:'240,255,230',acc:'255,190,60',bits:['#3d4f34','#56693f','#2a3326','#8a9a74','#4a5c3a'],glow:'140,230,110',flash:'220,255,200'};
    var PAL_REX={o:'200,40,70',m:'190,90,255',c:'255,225,245',acc:'255,80,110',bits:['#8a1c30','#c4304a','#34373e','#b8c2d6','#24262b'],glow:'200,100,255',flash:'255,210,240'};
    function midSize(){var ph=(typeof playerHeight!=="undefined"&&playerHeight>20)?playerHeight:H()*.1;return Math.min(H()*.22,ph*1.15);}   //원거리에서 쏘는 느낌이 나게 작게
    function midIm(b){return b.aim?midAim:midImg;}
    //(관절 연출) 옆모습 그림을 다리 / 몸통 / 총 든 팔 세 조각으로 나눠 따로 움직임:
    //  총을 아래로 겨누면 몸통은 조금만 숙이고 팔이 나머지를 내림, 다리는 반대로 버티며 걷듯 흔들리고, 쏠 때는 반동으로 팔·몸통이 튐
    var MB_HIP=[.66,.55],MB_SH=[.5,.22],MB_SH_AIM=[.5,.25],MB_ARM=[0,0,.47,.34],MB_ARM_AIM=[0,.15,.47,.52];
    function midAngles(b){var sg=midSideFx(b)<0?-1:1,r=(b.rot||0)*sg,rc=b.rc||0;return{t:r*.4+rc*.035,a:r*.6+rc*.1,l:-r*.22+(b.aL||0)};}
    function rotAbout(x,y,px,py,a){var cs=Math.cos(a),sn=Math.sin(a),dx=x-px,dy=y-py;return[px+dx*cs-dy*sn,py+dx*sn+dy*cs];}
    //그림 위 점(조각 이름) -> 그림 기준 좌표 (좌우 반전 전)
    function midLocal(b,p,part){var ih=b.s,iw=ih*1020/1011,A=midAngles(b),u=(p[0]-MB_CX)*iw,v=p[1]*ih,hx=(MB_HIP[0]-MB_CX)*iw,hy=MB_HIP[1]*ih;
        if(part==='legs')return rotAbout(u,v,hx,hy,A.l);
        if(part==='arm'){var S=b.aim?MB_SH_AIM:MB_SH,q=rotAbout(u,v,(S[0]-MB_CX)*iw,S[1]*ih,A.a);u=q[0];v=q[1];}
        return rotAbout(u,v,hx,hy,A.t);}
    //등에 멘 유도탄 다발 상자: 상자 + 위로 삐죽 나온 초록 탄두 4발 (발사 중엔 탄두가 밝게 깜빡임)
    function drawPod(c,x,y,w,h,gl){c.save();var lw=Math.max(1,w*.05);
        for(var i=0;i<4;i++){var mx=x+w*(.16+i*.23),mw=w*.17;c.fillStyle='#24331f';c.fillRect(mx-mw/2,y-h*.18,mw,h*.3);c.fillStyle=gl?'#c8ffbe':'#66e06a';c.beginPath();c.moveTo(mx-mw/2,y-h*.18);c.lineTo(mx,y-h*.42);c.lineTo(mx+mw/2,y-h*.18);c.closePath();c.fill();}   //탄두
        c.fillStyle='#34452f';c.strokeStyle='#121a10';c.lineWidth=lw;c.beginPath();c.rect(x,y,w,h);c.fill();c.stroke();
        c.fillStyle='#4b6143';c.fillRect(x+w*.06,y+h*.1,w*.88,h*.18);c.fillStyle='#1c261a';for(var k=0;k<3;k++)c.fillRect(x+w*.1,y+h*(.4+k*.18),w*.8,h*.06);
        c.fillStyle=gl?'#d4ffcf':'#8dff8a';c.fillRect(x+w*.78,y+h*.12,w*.12,h*.12);c.restore();}
    var MB_POD=[.77,.07,.21,.25],MF_POD=[[.04,-.03],[.76,-.03]],MF_POD_W=.2,MF_POD_H=.13;
    function midPodGlow(b){return(b.atk==='swarm'||b.atk==='farlow')&&b.t%8<4;}
    //유도탄이 나가는 곳: 상자 위 (옆모습은 하나, 정면은 양 어깨 두 개)
    function midPodPt(k){var b=mid;if(midFrontOn()){var p=MF_POD[k%2];return frontPt([p[0]+MF_POD_W*(.2+.6*Math.random()),p[1]-MF_POD_H*.3]);}return midPt([MB_POD[0]+MB_POD[2]*(.15+.7*Math.random()),MB_POD[1]-MB_POD[3]*.3]);}
    function midPt(p,part){var b=mid,ih=b.s,q=midLocal(b,p,part||'torso'),lx=q[0]*midSideFx(b),ly=q[1]-ih*.4,r=b.bank||0,cs=Math.cos(r),sn=Math.sin(r);
        return{x:b.x+(b.jx||0)+lx*cs-ly*sn,y:b.y+(b.jy||0)+ih*.4+lx*sn+ly*cs};}
    //옆모습 그리기 (좌우 반전된 좌표계 안에서): 다리 -> 팔 -> 몸통 순서로 겹쳐 그림
    function drawMidSide(c,b,im,ih,iw){var A=midAngles(b),X0=-MB_CX*iw,hx=(MB_HIP[0]-MB_CX)*iw,hy=MB_HIP[1]*ih,S=b.aim?MB_SH_AIM:MB_SH,R=b.aim?MB_ARM_AIM:MB_ARM,sx=(S[0]-MB_CX)*iw,sy=S[1]*ih;
        function rot(px,py,a){if(a){c.translate(px,py);c.rotate(a);c.translate(-px,-py);}}
        c.save();rot(hx,hy,A.t);drawPod(c,X0+MB_POD[0]*iw,MB_POD[1]*ih,MB_POD[2]*iw,MB_POD[3]*ih,midPodGlow(b));c.restore();   //등의 유도탄 상자 (몸 뒤)
        c.save();rot(hx,hy,A.l);c.beginPath();c.rect(X0-4,ih*.52,iw+8,ih*.5);c.clip();gdDrawSized(c,im,X0,0,iw,ih);c.restore();   //다리
        c.save();rot(hx,hy,A.t);rot(sx,sy,A.a);c.beginPath();c.rect(X0+R[0]*iw-4,R[1]*ih-4,(R[2]-R[0])*iw+4,(R[3]-R[1])*ih+8);c.clip();gdDrawSized(c,im,X0,0,iw,ih);c.restore();   //총 든 팔
        c.save();rot(hx,hy,A.t);c.beginPath();c.rect(X0-4,-4,iw+8,ih*.58+4);c.rect(X0+R[0]*iw-4,R[1]*ih-4,(R[2]-R[0])*iw+4,(R[3]-R[1])*ih+8);c.clip('evenodd');gdDrawSized(c,im,X0,0,iw,ih);c.restore();}   //몸통·머리
    function midMuzzle(){return midFrontOn()?frontPt(MF_MUZ):midPt(mid.aim?MUZ_AIM:MUZ_IDLE,'arm');}
    //정면 그림 위의 점 -> 화면 (몸 기울기 반영)
    function frontPt(p){var b=mid,fh=b.s*1.12,fw=fh*MF_W,lx=(p[0]-.5)*fw,ly=p[1]*fh-fh*.4,r=b.bank||0,cs=Math.cos(r),sn=Math.sin(r);return{x:b.x+(b.jx||0)+lx*cs-ly*sn,y:b.y-b.s*.06+(b.jy||0)+fh*.4+lx*sn+ly*cs};}
    function midFrontK(b){return midFront&&!b.dying?Math.max(b.fk||0,b.tf||0):0;}   //정면 그림 비율: 정면 돌격 중이거나 돌아서는 도중
    function midFrontOn(){return mid&&midFrontK(mid)>.5;}
    //옆모습 그림의 좌우 폭: 정면 그림이 있으면 돌아설 때 종이처럼 얇아지지 않게 최소 폭 유지 (가운데는 정면 그림이 맡음)
    function midSideFx(b){var fx=b.fx==null?b.face*(b.sx==null?1:b.sx):b.fx;if(!midFront||b.dying)return fx;var sg=fx<0?-1:fx>0?1:b.face;return sg*Math.max(.62,Math.abs(fx));}
    function midEye(){return midFrontOn()?frontPt(MF_EYE):midPt(MB_EYE);}
    //총구 방향 정하기: 목표 지점(tx,ty)이 왼쪽/오른쪽/가운데, 위/아래 어디냐에 따라 자세를 바꿈
    //  위쪽 = 총을 치켜든 그림, 아래·수평 = 조준 그림 / 가운데 = 정면을 보며 가로로 좁힌 모습 / 남는 각도는 몸을 살짝 돌려 맞춤
    function midAimAt(b,tx,ty){
        var cx=b.x,cy=b.y+b.s*.4,a=Math.atan2(ty-cy,tx-cx),cA=Math.cos(a),sA=Math.sin(a),up=sA<-.15;
        b.aim=!up;var center=Math.abs(cA)<.38;
        if(!center)b.face=cA<0?1:-1;
        b.sxT=center?.55:1;
        var base=up?-2.66:3.07,want=b.face>0?a:Math.PI-a;   //그림 속 총의 원래 방향 (왼쪽 기준): 치켜든 = 왼쪽 위, 조준 = 왼쪽 약간 아래
        var d=Math.atan2(Math.sin(want-base),Math.cos(want-base));if(center)d*=.35;
        b.rotT=Math.max(-.45,Math.min(.45,d))*b.face;
        b.aimDir=center?'C':(b.face>0?'L':'R');b.aimUp=up;
    }
    function midStart(){rangerLoad();   //외침 음성 미리 불러옴

        var e=foeMakeEnemy(23);if(!e)return;K.clearMinions(e);eBullets=[];eLasers=[];gdFinalStage=true;
        mid={e:e,t:0,life:2070,maxLife:2070,x:NV().gx,y:NV().gy,ty:H()*.07,s:midSize(),s0:midSize(),cd:72,atk:null,at:0,hit:0,dying:0,face:1,vx:0,vz:0,z:.05,tz:1,tx:W()*.5,mvT:40,speed:0,aim:false,flash:0};
        e.enemyx=0;e.enemyy=0;e.enemyw=10;e.enemyh=10;e.enemy_life=mid.life;
        popText.push({x:W()/2,y:H()*.2,text:'WARNING!!!  WILD RANGER',t:0,col:'#9fe07a'});
        try{if(window.GDStory&&GDStory.faceLoad)GDStory.faceLoad('ranger');}catch(err){}   //바이오 인간 얼굴 그림 미리 불러둠 (처음 외칠 때 바로 뜨게)
        gdCaption(FEM?'엄청 빠른 기체야! 눈에서 레이저, 총에선 기관총! 방어막도 쳐!':'초고속 기체다! 눈 레이저와 기관총 조심, 방어막을 칠 땐 기다려라!');
        snd(window.alam_sound);setTimeout(function(){try{alam_sound.pause();}catch(e){}},1600);
        try{if(window.__finalTrack){if(audio&&audio!==window.__finalTrack&&audio.fadeOut)audio.fadeOut(1);audio=window.__finalTrack;audio.volume=.85;audio.currentTime=0;audio.play();}}catch(err){}   //최종 보스 곡
    }
    //WILD RANGER 외침: 공격할 때 가끔 낮고 거친 영어 목소리로 "Return to Earth!" (브라우저 음성 사용)
    var rangerVoice=null;
    //목소리 밑에 깔리는 육중한 기계 울림 (낮은 톱니파 + 떨림): 보스 목소리를 무겁게
    function rangerRumble(){
        try{rexCtx();var ac=rexAC;if(ac.state==='suspended')ac.resume();
            var t0=ac.currentTime,dur=1.7,out=ac.createGain();out.gain.setValueAtTime(0,t0);out.gain.linearRampToValueAtTime(.32,t0+.08);out.gain.setValueAtTime(.32,t0+1.1);out.gain.exponentialRampToValueAtTime(.001,t0+dur);
            var lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=420;lp.Q.value=3;lp.connect(out);out.connect(rexOut);
            [[48,0],[72,6],[36,-4]].forEach(function(v,ix){var o=ac.createOscillator(),g=ac.createGain();o.type=ix===2?'square':'sawtooth';o.frequency.setValueAtTime(v[0],t0);o.frequency.linearRampToValueAtTime(v[0]*.82,t0+dur);o.detune.value=v[1]*10;
                var lfo=ac.createOscillator(),lg=ac.createGain();lfo.frequency.value=9+ix*3;lg.gain.value=v[0]*.06;lfo.connect(lg);lg.connect(o.frequency);lfo.start(t0);lfo.stop(t0+dur);
                g.gain.value=ix===0?.5:.25;o.connect(g);g.connect(lp);o.start(t0);o.stop(t0+dur);});
        }catch(err){}
    }
    //(음성 파일) 브라우저 음성은 다른 대사와 겹치거나 영어 음성이 없는 기기에서 안 나와서, 미리 녹음한 대사를
    //느리게(낮게) 재생해 육중한 목소리로 만듦: 같은 소리를 살짝 다른 빠르기로 겹쳐 기계음처럼 두껍게 + 낮은 울림
    var rangerBufs={},rangerLoading=false;
    function rangerLoad(){if(rangerLoading)return;rangerLoading=true;
        try{rexCtx();}catch(err){return;}
        ['return','getout'].forEach(function(k){fetch('./sound/s4_'+k+'.wav?v=plain1').then(function(r){return r.arrayBuffer();}).then(function(a){return new Promise(function(res,rej){rexAC.decodeAudioData(a,res,rej);});}).then(function(buf){var d=buf.getChannelData(0),e=d.length-1;while(e>0&&Math.abs(d[e])<.02)e--;buf.__len=(e+1)/buf.sampleRate;rangerBufs[k]=buf;}).catch(function(){});});}
    //빠르고 위협적으로: 이전보다 빠르게(0.62 -> 0.8배) 재생, 찌그러뜨린 거친 소리(왜곡) + 금속성 울림 + 짧은 메아리
    var rangerCurve=null;
    function rangerVoicePlay(k){var buf=rangerBufs[k];if(!buf||!rexAC)return false;var ac=rexAC;if(ac.state==='suspended')ac.resume();
        var t0=ac.currentTime+.02,out=ac.createGain();out.gain.value=1.3;
        if(!rangerCurve){rangerCurve=new Float32Array(1024);for(var i=0;i<1024;i++){var x=i/511.5-1;rangerCurve[i]=Math.tanh(x*3.2);}}
        var ws=ac.createWaveShaper();ws.curve=rangerCurve;ws.oversample='2x';   //거친 왜곡
        var lp=ac.createBiquadFilter();lp.type='lowpass';lp.frequency.value=3200;var bs=ac.createBiquadFilter();bs.type='lowshelf';bs.frequency.value=200;bs.gain.value=8;
        var pk=ac.createBiquadFilter();pk.type='peaking';pk.frequency.value=1100;pk.Q.value=4;pk.gain.value=7;   //금속성(로봇) 울림
        ws.connect(lp);lp.connect(bs);bs.connect(pk);pk.connect(out);out.connect(rexOut);
        var dl=ac.createDelay(.5),fb=ac.createGain(),dg=ac.createGain();dl.delayTime.value=.13;fb.gain.value=.28;dg.gain.value=.35;pk.connect(dl);dl.connect(fb);fb.connect(dl);dl.connect(dg);dg.connect(rexOut);   //짧은 메아리
        [[.8,.9],[.77,.5],[.4,.35]].forEach(function(v){var s=ac.createBufferSource(),g=ac.createGain();s.buffer=buf;s.playbackRate.value=v[0];g.gain.value=v[1];s.connect(g);g.connect(ws);s.start(t0);});
        return true;}
    function rangerShout(b,force){rangerLoad();if(force)b.lastShout=-99999;
        if(b.t-(b.lastShout||-9999)<420)return;b.lastShout=b.t;
        if(!force&&Math.random()<.35&&rangerBufs.return&&rangerBufs.getout){rangerChant(b);return;}   //가끔은 연달아 외치며 공격
        var k=force?'return':'getout',ln=(force?'Return to Earth!':'Get out!');   //(안에 갇힌 사람의 목소리) 뒤집지 않은 영어 그대로   //등장할 땐 "Return to Earth!", 공격할 땐 "Get out!"
        popText.push({x:b.x,y:b.y-20,text:ln.toUpperCase(),t:0,col:'#ffe07a'});
        rangerFace(force?3600:2400);if(force)rangerReveal();
        if(rangerVoicePlay(k)){rangerRumble();return;}
        if(force)setTimeout(function(){if(rangerVoicePlay(k))rangerRumble();},700);   //아직 불러오는 중이면 조금 뒤에
    }
    //(WILD RANGER 안에는 M.A.I 에게 기계와 동화된 바이오 인간이 타고 있음: 아직 의식이 남아 영어로 "돌아가라" 고 외침)
    //외칠 때 오른쪽(오퍼레이터 자리) 얼굴 창에 그 사람 얼굴 (img/face/ranger.png)
    function rangerFace(ms){try{if(window.GDStory&&GDStory.hudFace)GDStory.hudFace('ranger',ms);}catch(err){}}
    //처음 외칠 때: 조종사가 "인간이잖아!" 하고 놀람 -> 오퍼레이터가 생체 반응을 알려 줌
    var rangerRevealed=false,rangerPilotSnd=null;
    function rangerReveal(){if(rangerRevealed)return;rangerRevealed=true;window.__gdHintHold=Date.now()+9200;   //관제원 약점 안내는 이 대화가 끝난 뒤에
        
        setTimeout(function(){if(!mid||mid.dying)return;gdCaption(FEM?'뭐야! 인간이잖아!':'뭐야! 인간이잖아!');
            try{if(!rangerPilotSnd)rangerPilotSnd=GDAudio.sound(new Audio('./sound/say/'+(FEM?'f_':'m_')+'phuman.wav?v=2'),FEM?{volume:1,voice:'female',noSeek:true,rate:1.06}:{volume:1.1,voice:'male',noSeek:true,rate:.8});rangerPilotSnd.play();}catch(err){}},1900);
        setTimeout(function(){if(!mid||mid.dying)return;gdCaption('생체 반응 확인… 기체와 신경이 융합된 인간입니다. M.A.I 가 사람을 기계에 동화시켰습니다!','op',4200);},4300);}
    //연달아 외치기: "Return to Earth!" -> "Get out!" -> "Return to Earth!" -> "Get out!" (각 대사가 끝나면 바로 다음)
    function rangerChant(b){var seq=['return','getout','return','getout'],txt={return:'RETURN TO EARTH!',getout:'GET OUT!'},i=0;b.lastShout=b.t+240;
        (function next(){if(!mid||mid.dying||i>=seq.length)return;var k=seq[i++];rangerFace(2200);popText.push({x:mid.x,y:mid.y-20-(i%2)*14,text:txt[k],t:0,col:i%2?'#ffe07a':'#ff9a6a'});
            if(rangerVoicePlay(k)){if(i===1||i===3)rangerRumble();}setTimeout(next,Math.round((rangerBufs[k].__len||rangerBufs[k].duration)/.8*1000)+90);})();}
    function midFire(e,ang,spd,kind,n,spread){var m=midMuzzle();for(var k=0;k<n;k++)eShoot(e,m.x,m.y,ang+(k-(n-1)/2)*spread,spd,kind);mid.flash=5;}
    //(최종 보스) 웅장한 폭발: ① 동력로 폭주(몸 곳곳 연쇄 폭발 + 중심에서 뻗어 나오는 빛줄기 + 화면이 물듦) -> ② 빛이 한 점으로 빨려 들어감(내파)
    // -> ③ 대폭발(백색 섬광 + 거대한 플라스마 구름 여러 겹 + 세 겹 충격파 + 파편·불씨 비) -> ④ 여진(뒤이어 터지는 2차 폭발들 + 마지막 거대한 충격파)
    var MID_BOOM=120,MID_IMP=92,midOnce=new WeakMap();
    //(멀티 게스트는 단계 값이 호스트 값으로 건너뛰기도 하므로) "정확히 그 프레임"이 아니라 "그 단계에 처음 닿았을 때 한 번"
    function once(b,k){var m=midOnce.get(b);if(!m){m={};midOnce.set(b,m);}if(m[k])return false;m[k]=1;return true;}
    function midDeath(b,e,c,w,h){
        var d=++b.dying,P=PAL_MID,ih=b.s,iw=ih*1020/1011,cx=b.x,cy=b.y+ih*.5,big=Math.max(w,h);
        if(d>=2&&once(b,"start")){eBullets=[];eLasers=[];b.aim=false;gdCaption(FEM?'쓰러진다…! 동력로가 폭주해, 떨어져!':'놈의 동력로가 폭주한다! 거리를 벌려!');
            S3.rays={x:cx,y:cy,t:0,k:1,list:[],rgb:P.m,core:P.c};K.ring(cx,cy,ih*1.6,10,P.c,24);K.flash(cx,cy,.45,P.flash);shakeUntil=Math.max(shakeUntil||0,gameTime+20);}
        if(d<MID_BOOM){var sh=d<MID_IMP?2+d*.08:9;b.jx=rnd(-sh,sh);b.jy=rnd(-sh,sh)*.6;if(d<MID_IMP){b.y+=.45;b.tilt=(b.tilt||0)+.004*b.face;}
            if(d<MID_IMP){
                if(d%6===3){var pp=midPt([rnd(.45,.95),rnd(.1,.9)]);K.pop(pp.x,pp.y,ih*rnd(.1,.17),P,d%12===3);if(d%12===3)shakeUntil=Math.max(shakeUntil||0,gameTime+6);}
                if(d%3===0)K.arcs(cx,cy,ih*.5,2,P.m);if(d%4===0)K.smoke(cx,cy,ih*.3,1);if(d%5===0)K.embers(cx,cy,ih*.4,2,P.acc,1.2);
                if(S3.rays){S3.rays.x=cx;S3.rays.y=cy;if(d%5===0&&S3.rays.list.length<18)S3.rays.list.push({a:Math.random()*Math.PI*2,va:rnd(-.006,.006),w:rnd(.04,.1),len:big*rnd(.5,1.15),t0:S3.rays.t});}
                S3.tint=Math.min(.3,d/300);
            }else{
                if(S3.rays)S3.rays.k=Math.max(0,1-(d-MID_IMP)/(MID_BOOM-MID_IMP));
                if(once(b,"imp")){S3.implode={x:cx,y:cy,t:0,dur:MID_BOOM-MID_IMP,max:big*.8,rgb:P.m,core:P.c};try{gdEnemySfx('lcharge');}catch(err){}}
                if(d%2===0)K.arcs(cx,cy,ih*.35,2,P.c);
            }
            drawMid(c,b,1);
            c.save();c.globalCompositeOperation='lighter';c.globalAlpha=Math.min(1,.15+.25*Math.random()+.6*Math.max(0,(d-MID_IMP+20)/(MID_BOOM-MID_IMP+20)));c.drawImage(bulletSprite(P.m),cx-iw*.45,cy-ih*.6,iw*.9,ih*1.2);c.restore();}
        if(d>=MID_BOOM&&once(b,"boom")){S3.rays=null;S3.tint=0;
            K.flash(cx,cy,1,'255,255,255');
            K.plasma(cx,cy,big*.36,90,P);K.plasma(cx,cy,big*.22,70,{o:'255,190,60',m:'255,235,150',c:'255,255,240'},2);K.plasma(cx,cy,ih*.7,60,{o:'90,220,255',m:'180,240,255',c:'240,255,255'},5);
            for(var k=0;k<7;k++){var a=k/7*Math.PI*2+rnd(0,.5);K.plasma(cx+Math.cos(a)*ih*.6,cy+Math.sin(a)*ih*.45,ih*rnd(.35,.55),rnd(55,80),P,3+k*3);}
            K.ring(cx,cy,big*1.5,36,P.m,38);K.ring(cx,cy,big*.95,20,'255,235,160',30,5);K.ring(cx,cy,big*.6,12,P.c,24,10);
            K.shards(midIm(b),b.x-(b.face>0?MB_CX:1-MB_CX)*iw,b.y,iw,ih,b.face,P,6,6,14,cx,cy);K.bits(cx,cy,56,ih*.04,P,22);K.arcs(cx,cy,ih*1.5,16,P.m);
            K.embers(cx,cy,iw*.6,90,P.acc,1.8);K.embers(cx,cy,iw*.5,50,P.m,1.4);K.smoke(cx,cy,ih*.9,10);
            camKick=Math.max(camKick||0,2.6);shakeUntil=Math.max(shakeUntil||0,gameTime+95);K.sfx(true);}
        //여진: 잔해 속에서 2차 폭발이 이어지고, 마지막에 거대한 충격파가 한 번 더
        var af=[12,24,38,54].filter(function(x){return d>=MID_BOOM+x&&d<MID_BOOM+x+8&&once(b,"a"+x);})[0];
        if(af){var q=af/54,ax=cx+rnd(-1,1)*iw*.5,ay=cy+rnd(-1,1)*ih*.45;
            K.plasma(ax,ay,ih*(.45+.25*q),55,P);K.pop(ax,ay,ih*(.18+.1*q),P,true);K.ring(ax,ay,ih*(1.6+q),12,P.acc,22);K.flash(ax,ay,.5,P.flash);
            camKick=Math.max(camKick||0,1.2);shakeUntil=Math.max(shakeUntil||0,gameTime+18);K.sfx(af===54);}
        if(d>=MID_BOOM+60&&d<MID_BOOM+70&&once(b,"wave")){K.ring(cx,cy,big*1.8,40,'255,255,255',44);K.ring(cx,cy,big*1.2,18,P.m,36,6);K.flash(cx,cy,.7,'255,255,255');camKick=Math.max(camKick||0,1.8);shakeUntil=Math.max(shakeUntil||0,gameTime+40);}
        if(d>MID_BOOM&&d<MID_BOOM+100&&d%4===0)K.embers(cx+rnd(-1,1)*iw*.4,cy,ih*.6,3,d%8===0?P.acc:P.m,1.3);
        if(d>MID_BOOM&&d<MID_BOOM+90&&d%10===5)K.smoke(cx+rnd(-1,1)*iw*.3,cy,ih*.5,1);
        if(d>MID_BOOM+110){e.enemyy=null;e.gdRect=null;mid=null;s4Win={t:0};}
    }
    function midUpdate(e){
        var b=mid;if(!b||b.e!==e){e.enemyy=null;e.gdRect=null;return;}
        var c=Context,w=W(),h=H(),pc=playerCenter();b.t++;gdEnsureListed(e,false);
        if(b.dying){b.rot=0;b.bank=0;b.sx=1;b.fx=b.face;midDeath(b,e,c,w,h);return;}
        var lv=b.life<b.maxLife*.5;
        //---- 이동: 매우 빠르게 앞뒤·좌우로 (원근: 가까우면 크고 아래, 멀면 작고 위) ----
        if(b.t<180){var ek=Math.min(1,b.t/170),es=ek*ek*(3-2*ek),nv=NV(),y1=h*.07+.5*h*.22;b.z=.05+.95*es;b.tz=1;b.vx=0;b.vz=0;b.x=nv.gx+(w*.5-nv.gx)*es+Math.sin(b.t*.05)*w*.05*es;b.tx=b.x;var y0=nv.gy-b.s0*b.z*.45;b.y=y0+(y1-y0)*es;b.speed=1.5;b.mvT=40;}   //통로 끝(게이트)에서 작게 나타나 점점 커지며 날아옴
        else if(b.dodge>0){b.dodge--;var ox=b.x;b.x+=(b.tx-b.x)*.3;b.z+=(b.dz-b.z)*.25;b.vx=b.x-ox;b.speed=1.6;if(b.t%2===0)(b.ghosts=b.ghosts||[]).push({x:b.x,y:b.y,s:b.s,fx:b.fx==null?b.face:b.fx,rot:(b.rot||0)+(b.bank||0),aim:b.aim,a:.5});}   //회피: 순간 이동하듯 옆으로
        else{K.drift(b,w,h,{tmin:lv?28:36,tvar:40,xl:.22,xr:.78,zl:.5,zr:lv?1.05:.98,acc:lv?.0045:.0038,atkSlow:b.atk==='eyebeam'?.25:.7,maxV:lv?8:6.5});}
        if(!b.dodge&&!b.dying&&(b.speed||0)>.8&&b.t%3===0)(b.ghosts=b.ghosts||[]).push({x:b.x,y:b.y,s:b.s,fx:b.fx==null?b.face:b.fx,rot:(b.rot||0)+(b.bank||0),aim:b.aim,a:.22+Math.min(.2,(b.speed-.8)*.3)});   //빠르게 날 땐 잔상
        if(b.atk!=='farlow')b.low=0;b.lowK=(b.lowK||0)+((b.low||0)-(b.lowK||0))*.03;   //저공 비행 정도
        if(b.t>=180){var wy=h*.07+(b.z-.5)*h*.22+b.lowK*h*.2+Math.sin(b.t*.07)*h*.01;b.y+=(wy-b.y)*.18;}   //멀면 작고 위, 가까우면 크고 아래
        b.s=b.s0*b.z;
        //---- 방어막: 가끔 녹색 육각 방패를 펼쳐 총알을 막음 ----
        if(b.shield>0)b.shield--;
        if(!b.shield&&b.t>260&&b.t-(b.lastShield||0)>(lv?420:560)&&Math.random()<.01){b.shield=lv?150:120;b.lastShield=b.t;popText.push({x:b.x,y:b.y-10,text:'BARRIER',t:0,col:'#9fffb0'});snd(window.warp_sound);}
        //---- 총구 방향 ----
        b.fk=(b.fk||0)+((b.atk==='front'&&midFront?1:0)-(b.fk||0))*.14;   //정면 자세로 부드럽게 바뀜
        if(b.atk==='front'){b.sxT=1;b.rotT=0;b.aim=true;}else if(b.atk&&b.aimX!=null)midAimAt(b,b.aimX,b.aimY);else if(Math.abs(pc.x-b.x)>w*.06||Math.abs(pc.y-b.y)>h*.1)midAimAt(b,pc.x,pc.y);   //공격 안 할 때도 총구는 늘 플레이어 쪽 (위에 있으면 아래로, 아래에 있으면 위로)
        var fxT=b.face*(b.sxT==null?1:b.sxT);if(b.fx==null)b.fx=fxT;var dfx=fxT-b.fx;if(midFront&&b.fx*fxT<0||midFront&&Math.abs(b.fx)<.55&&Math.abs(fxT)>.9){b.fx+=Math.sign(dfx)*Math.min(Math.abs(dfx),.16);if(!b.dying){b.flipT=10;b.x+=Math.sign(dfx)*-1*w*.009;}}else b.fx+=dfx*.12;   //좌->정면->우: 돌아설 땐 대시하듯 빠르게 휙 (잔상)
        if(b.flipT>0){b.flipT--;b.speed=Math.max(b.speed||0,1.3);(b.ghosts=b.ghosts||[]).push({x:b.x,y:b.y,s:b.s,fx:b.fx,rot:(b.rot||0)+(b.bank||0),aim:b.aim,a:.42});}
        b.tf=midFront?Math.max(0,Math.min(1,(.72-Math.abs(b.fx))/.4)):0;b.sx=Math.max(.05,Math.abs(b.fx));   //돌아설 땐 몸이 옆으로 돌아가듯 폭이 줄었다 늘어남
        b.rot=(b.rot||0)+((b.rotT||0)-(b.rot||0))*.09;var bkT=Math.max(-.28,Math.min(.28,(b.vx||0)/(w/400)*.04))+Math.sin(b.t*.045)*.025;b.bank=(b.bank||0)+(bkT-(b.bank||0))*.08;   //총구는 천천히 돌리고, 날 때는 가는 쪽으로 몸을 기울임
        var mvN=(b.vx||0)/(w/400),sg2=midSideFx(b)<0?-1:1;b.rc=(b.rc||0)*.8;if(b.flash>0)b.rc=Math.max(b.rc,1);   //쏠 때 반동
        var aLT=Math.max(-.22,Math.min(.22,mvN*.03))*sg2+Math.sin(b.t*.1)*(.035+.04*Math.min(1,Math.abs(mvN)/5))-b.rc*.03;b.aL=(b.aL||0)+(aLT-(b.aL||0))*.12;   //다리: 나는 방향 반대로 끌리고 걸음처럼 흔들림
        //---- 공격 고르기 ----
        if(b.t===110)rangerShout(b,true);   //등장할 때 "Return to Earth!"
        if(b.t>180&&!b.atk&&--b.cd<=0){var pool=lv?['mg','eyebeam','front','swarm','farlow','mg','mortar','snipe','eyebeam','front','swarm','grenade','dash']:['mg','eyebeam','front','swarm','farlow','mortar','snipe','grenade','mg','front','swarm','dash'];if(b.z<.75&&Math.random()<.7)pool=['swarm','swarm','farlow','mortar','swarm','farlow'];/*멀리 있을 땐 유도탄·원거리 포격 위주*/var pk=pool[Math.floor(Math.random()*pool.length)];if(pk===b.last&&Math.random()<.6)pk=pool[(pool.indexOf(pk)+1)%pool.length];b.atk=pk;b.last=pk;b.at=0;b.aimX=null;if(pk!=='dash'&&Math.random()<.4)rangerShout(b);}
        if(b.atk){b.at++;var m=midMuzzle();
            if(b.atk==='mg'){   //연발 기관총: 총구를 왼쪽 아래 -> 가운데 아래 -> 오른쪽 아래로 휘두르며 쏟아붓기
                if(b.at===1){b.sw=Math.random()<.5?-1:1;popText.push({x:b.x,y:b.y-10,text:'MACHINE GUN',t:0,col:'#ffd070'});}
                var dur=lv?110:90,k=Math.min(1,Math.max(0,(b.at-16)/dur));b.aimX=pc.x+b.sw*(k*2-1)*w*.32;b.aimY=pc.y;
                if(b.at>16&&b.at<16+dur&&b.at%(lv?2:3)===0){var a=angTo(m.x,m.y,b.aimX,b.aimY)+(Math.random()-.5)*.08;eShoot(e,m.x,m.y,a,8.6,'aim');if(lv&&b.at%4===0)eShoot(e,m.x,m.y,a+(Math.random()<.5?-.12:.12),8.6,'aim');b.flash=2;if(b.at%6===0)gdEnemySfx('aim');camKick=Math.max(camKick||0,.06);K.embers(m.x,m.y,b.s*.05,1,'255,220,140',1.2);}
                if(b.at>16+dur+10)b.atk=null;}
            else if(b.atk==='eyebeam'){   //눈 레이저: 노란 눈에 빛이 모이다 굵은 레이저 (정통 3칸, 스침 1칸)
                b.aimX=pc.x;b.aimY=pc.y;var nb=lv?2:1;
                if(b.at===1||(nb>1&&b.at===80)){eLasers.push({owner:null,big:true,dmg:3,grazeDmg:2,posFn:function(){return mid&&!mid.dying?midEye():null;},t:0,ang:null,hit:false,w:72*Math.max(.7,b.z),ch:44,fire:44,rgb:'255,120,40'});gdEnemySfx('lcharge');popText.push({x:b.x,y:b.y-10,text:'EYE BLASTER',t:0,col:'#ffb060'});}
                if(b.at>(nb>1?80:1)+48+34)b.atk=null;}
            else if(b.atk==='mortar'){   //유도 포탄 3연발: 플레이어 왼쪽 / 가운데 / 오른쪽을 차례로 겨눠 쏨 (총구는 플레이어 쪽: 위에서면 아래로, 아래에서면 위로)
                var seq=b.sw2||(b.sw2=Math.random()<.5?[-1,0,1]:[1,0,-1]),idx=Math.min(2,Math.floor((b.at-1)/26));b.aimX=pc.x+seq[idx]*w*.25;b.aimY=pc.y;
                if(b.at%26===18&&b.at<80){var nn=lv?3:2;for(var q=0;q<nn;q++)eShoot(e,m.x,m.y,angTo(m.x,m.y,b.aimX,b.aimY)+(q-(nn-1)/2)*.15,6.2,'homing');b.flash=5;gdEnemySfx('rocket');camKick=Math.max(camKick||0,.2);}
                if(b.at>96){b.atk=null;b.sw2=null;}}
            else if(b.atk==='front'){   //정면 돌격: 몸을 돌려 정면으로 총을 겨누고 다가오며 3갈래 연사 + 로켓, 화나면 눈 레이저까지
                if(b.at===1){popText.push({x:b.x,y:b.y-10,text:'FRONT ASSAULT',t:0,col:'#ffe07a'});b.tx=w*(.4+Math.random()*.2);b.tz=Math.min(.95,b.z+.25);b.mvT=120;}
                if(b.at>18&&b.at<110&&b.at%5===0){var af=angTo(m.x,m.y,pc.x,pc.y);for(var fq=-1;fq<=1;fq++)eShoot(e,m.x,m.y,af+fq*.13,6.4,'aim');b.flash=3;gdEnemySfx('aim');camKick=Math.max(camKick||0,.1);}
                if(b.at===40||b.at===80){var ar=angTo(m.x,m.y,pc.x,pc.y);eShoot(e,m.x,m.y,ar-.35,6.2,'rocket');eShoot(e,m.x,m.y,ar+.35,6.2,'rocket');gdEnemySfx('rocket');}
                if(lv&&b.at===60){eLasers.push({owner:null,big:true,dmg:3,grazeDmg:2,posFn:function(){return mid&&!mid.dying?midEye():null;},t:0,ang:null,hit:false,w:64*Math.max(.7,b.z),ch:34,fire:36,rgb:'255,120,40'});gdEnemySfx('lcharge');}
                if(b.at>130)b.atk=null;}
            else if(b.atk==='farlow'){   //원거리 저공 포격: 아주 멀리, 물 위로 낮게 내려가 작아진 채 등 유도탄 다발 + 저격 연사를 퍼부음
                if(b.at===1){popText.push({x:b.x,y:b.y-10,text:'LONG RANGE BARRAGE',t:0,col:'#8dff8a'});b.low=1;b.tz=.3;b.tx=w*(.3+Math.random()*.4);b.mvT=300;}
                if(b.at===120)b.tx=w*(.3+Math.random()*.4);
                if(b.at>=50&&b.at<250&&b.at%45<27&&b.at%3===0){var k5=(b.at/3)%2,pp5=midPodPt(k5);eShoot(e,pp5.x,pp5.y,-Math.PI/2+(k5?-1:1)*(.2+Math.random()*.8),5+Math.random(),'homing');var gm5=eBullets[eBullets.length-1];if(gm5&&gm5.owner===e&&gm5.t===0)gm5.green=true;K.ring(pp5.x,pp5.y,b.s*.12,3,'140,255,140',12);if(b.at%6===0)gdEnemySfx('rocket');}
                if(b.at>=80&&b.at<250&&b.at%55===40){var a5=angTo(m.x,m.y,pc.x,pc.y);for(var q5=-1;q5<=1;q5++)eShoot(e,m.x,m.y,a5+q5*.1,6,'aim');b.flash=4;gdEnemySfx('aim');}
                if(b.at>270){b.low=0;b.mvT=0;b.atk=null;}}
            else if(b.atk==='swarm'){   //등 유도탄 다발: 멀리 물러나 등의 발사구에서 초록 유도탄을 연달아 쏘아 올림
                if(b.at===1){popText.push({x:b.x,y:b.y-10,text:'MISSILE SWARM',t:0,col:'#8dff8a'});b.tz=Math.max(.5,Math.min(b.z,.62));b.mvT=110;}
                var nsw=lv?28:20;
                if(b.at>=24&&b.at<24+nsw*3&&b.at%3===0){var k4=(b.at/3)%2,bp4=midPodPt(k4),ua=-Math.PI/2+(k4?-1:1)*b.face*(.25+Math.random()*.7);
                    eShoot(e,bp4.x,bp4.y,ua,5.5+Math.random(),'homing');var gm=eBullets[eBullets.length-1];if(gm&&gm.owner===e&&gm.t===0)gm.green=true;
                    K.ring(bp4.x,bp4.y,b.s*.12,3,'140,255,140',12);if(b.at%6===0)gdEnemySfx('rocket');}
                if(b.at>24+nsw*3+30)b.atk=null;}
            else if(b.atk==='snipe'){   //저격: 총구에 빛이 모이다 가는 빛줄기 (맞으면 2칸)
                b.aimX=pc.x;b.aimY=pc.y;var n=lv?2:1;
                if(b.at===1||(n>1&&b.at===70)){eLasers.push({owner:null,posFn:function(){return mid&&!mid.dying?midMuzzle():null;},t:0,ang:null,hit:false,w:18,ch:56,fire:16,dmg:2,rgb:'255,215,90'});gdEnemySfx('lcharge');}
                if(b.at>(n>1?70:1)+56+20)b.atk=null;}
            else if(b.atk==='grenade'){   //총류탄: 부채꼴 로켓
                b.aimX=pc.x;b.aimY=pc.y;if(b.at===30||(lv&&b.at===52)){midFire(e,angTo(m.x,m.y,pc.x,pc.y),4.6,'rocket',5,.2);gdEnemySfx('rocket');camKick=Math.max(camKick||0,.2);}
                if(b.at>(lv?70:50))b.atk=null;}
            else{   //급가속 돌진 회피 + 산탄
                b.aimX=pc.x;b.aimY=pc.y;if(b.at===1){b.tx=Math.max(w*.15,Math.min(w*.85,b.x+(Math.random()<.5?-1:1)*w*.4));b.dz=.55+Math.random()*.45;b.dodge=16;}
                if(b.at===18||b.at===30){midFire(e,angTo(m.x,m.y,pc.x,pc.y),4,'spread',lv?7:5,.15);gdEnemySfx('spread');}
                if(b.at>40){b.atk=null;b.mvT=20;}}
            if(!b.atk){b.aimX=null;b.cd=(lv?13:19)+Math.floor(Math.random()*16);}}   //(난이도 +20%) 공격 사이 쉬는 시간을 더 줄여 더 몰아침, (한 번 더 어렵게) 약 20% 더 줄임
        //잔상
        if(b.ghosts){for(var gi=b.ghosts.length-1;gi>=0;gi--){var gh=b.ghosts[gi];gh.a-=.06;if(gh.a<=0){b.ghosts.splice(gi,1);continue;}var gim=gh.aim?midAim:midImg;if(!K.ready(gim))continue;var gih=gh.s,giw=gih*1020/1011;c.save();c.globalAlpha=gh.a;c.globalCompositeOperation='lighter';c.translate(gh.x,gh.y+gih*.4);c.rotate(gh.rot||0);c.translate(0,-gih*.4);c.scale(gh.fx,1);gdDrawSized(c,gim,-MB_CX*giw,0,giw,gih);c.restore();}}
        drawMid(c,b,1);
        if(b.shield>0){var sc=midPt([MB_CX,.45]),sr=b.s*.62,fl=Math.min(1,b.shield/20);c.save();c.globalCompositeOperation='lighter';c.strokeStyle='rgba(140,255,170,'+(.55*fl)+')';c.lineWidth=Math.max(2,b.s*.02);
            c.beginPath();for(var hx=0;hx<=6;hx++){var ha=hx/6*Math.PI*2+b.t*.02;var hxp=sc.x+Math.cos(ha)*sr,hyp=sc.y+Math.sin(ha)*sr*.95;hx?c.lineTo(hxp,hyp):c.moveTo(hxp,hyp);}c.stroke();
            c.globalAlpha=.18*fl+.08*Math.sin(b.t*.5);c.drawImage(bulletSprite('140,255,170'),sc.x-sr,sc.y-sr,sr*2,sr*2);
            c.globalAlpha=.4*fl;c.lineWidth=1;for(var hk=0;hk<6;hk++){var a1=hk/6*Math.PI*2+b.t*.02;c.beginPath();c.moveTo(sc.x,sc.y);c.lineTo(sc.x+Math.cos(a1)*sr,sc.y+Math.sin(a1)*sr*.95);c.stroke();}c.restore();}
        var iw=b.s*1020/1011;K.setRect(b,e,b.x-iw*.34,b.y+b.s*.02,iw*.68,b.s*.98);   //맞히기 쉽게 판정을 넉넉히
        K.gauge(b,'WILD RANGER','#3f9a3a','#ffc04a');
    }
    function drawMid(c,b,alpha){
        var im=midIm(b);if(!K.ready(im))return;var ih=b.s,iw=ih*1020/1011,fx=midSideFx(b),rr=b.bank||0;
        c.save();c.globalAlpha=alpha;
        if(!b.dying){var sp=.3+(b.speed||0),ta=K.thrustAng(b,Math.PI/2),RGB='150,230,120';   //발바닥·등 분사
            var fon=midFrontOn();for(var f=0;f<MB_FEET.length;f++){var fp=fon?frontPt(MF_FEET[f]):midPt(MB_FEET[f],'legs');K.thrust(c,fp.x,fp.y,ta,ih*(.1+.3*sp),ih*(.035+.035*(b.speed||0)),RGB,b.t+f*3);if(b.speed>.25){K.thrust(c,fp.x,fp.y,ta,ih*(.06+.22*b.speed),ih*.02,'230,255,220',b.t+f*5);K.emitTrail(fp.x,fp.y,ta,.5+b.speed*.6,RGB,1);}}
            for(var i=0;i<MB_BACK.length;i++){var bp=fon?frontPt(MF_BACK[i]):midPt(MB_BACK[i]),ang=ta+(i?-.5:.5)*b.face*.6;K.thrust(c,bp.x,bp.y,ang,ih*(.12+.4*sp),ih*(.04+.045*(b.speed||0)),RGB,b.t+i);if(b.speed>.2){K.thrust(c,bp.x,bp.y,ang,ih*(.08+.3*b.speed),ih*.025,'230,255,220',b.t+i*4);K.emitTrail(bp.x,bp.y,ang,.7+b.speed*.8,RGB,b.speed>.5?2:1);}}}
        K.drawTrail(c);c.globalAlpha=alpha;c.globalCompositeOperation='source-over';
        c.save();c.translate(b.x+(b.jx||0),b.y+(b.jy||0));if(b.tilt){c.translate(0,ih*.5);c.rotate(b.tilt);c.translate(0,-ih*.5);}
        if(rr){c.translate(0,ih*.4);c.rotate(rr);c.translate(0,-ih*.4);}c.scale(fx,1);var fk=midFrontK(b);if(fk<.99){c.globalAlpha=alpha*(1-fk);drawMidSide(c,b,im,ih,iw);}c.restore();
        if(fk>.01){var fh=ih*1.12,fw=fh*MF_W;c.save();c.globalAlpha=alpha*fk;c.translate(b.x+(b.jx||0),b.y-ih*.06+(b.jy||0));if(b.bank){c.translate(0,fh*.4);c.rotate(b.bank);c.translate(0,-fh*.4);}for(var pq=0;pq<2;pq++)drawPod(c,-fw/2+MF_POD[pq][0]*fw,MF_POD[pq][1]*fh,MF_POD_W*fw,MF_POD_H*fh,midPodGlow(b));c.drawImage(midFront,-fw/2,0,fw,fh);c.restore();}   //정면 자세 (부드럽게 겹쳐 바뀜)
        c.globalAlpha=alpha;
        if(!b.dying){c.globalCompositeOperation='lighter';
            var ep=midEye(),charging=b.atk==='eyebeam'&&eLasers.some(function(l){return l.rgb==='255,120,40'&&l.t<l.ch;}),er=ih*(charging?.05+.03*Math.random():.025+.01*Math.sin(b.t*.3));c.globalAlpha=alpha*(charging?1:.8);c.drawImage(bulletSprite(charging?'255,140,50':'255,210,60'),ep.x-er,ep.y-er,er*2,er*2);   //노란 눈 (레이저 모을 땐 크게)
            var m=midMuzzle();
            if(b.atk==='snipe'){var ch=eLasers.some(function(l){return l.rgb==='255,215,90'&&l.t<l.ch;});if(ch){var cr=ih*(.04+.03*Math.random());c.globalAlpha=alpha;c.drawImage(bulletSprite('255,215,90'),m.x-cr*1.5,m.y-cr*1.5,cr*3,cr*3);}}
            if(b.atk&&b.at<16&&b.atk!=='snipe'&&b.atk!=='eyebeam'){var pr=ih*(.02+.03*b.at/16);c.globalAlpha=alpha*.8;c.drawImage(bulletSprite('255,180,60'),m.x-pr,m.y-pr,pr*2,pr*2);}   //발사 예고
            if(b.flash>0){b.flash--;var fr=ih*(.06+Math.random()*.03);c.globalAlpha=alpha;c.drawImage(bulletSprite('255,230,150'),m.x-fr,m.y-fr,fr*2,fr*2);}}
        if(b.hit>0){b.hit--;c.globalCompositeOperation='lighter';c.globalAlpha=.25*alpha;c.drawImage(bulletSprite('235,255,220'),b.x-iw*.3,b.y+ih*.1,iw*.6,ih*.85);}
        c.restore();
    }

    // ================= 중간 보스: TYRANT REX (enemy_type 24) 메카 티라노사우루스 =================
    var boss=null;
    //몸 위 점 (키 1 기준, 앞쪽이 +x): 입, 가슴 노심, 등 미사일 판
    var REX_SPIKES=[],REX_MOUTH=[.68,-.87],REX_CORE=[.2,-.6],REX_PLATES=[[-.3,-.75],[-.18,-.8],[-.06,-.83],[.06,-.84],[.17,-.82]];
    function rexPt(p){var b=boss,h=b.s*b.scale;return{x:b.x+(b.jx||0)+p[0]*h*b.dir*(b.turnK==null?1:b.turnK),y:b.y+(b.jy||0)+(b.bob||0)+p[1]*h};}
    //등 갈퀴 하나에서 미사일 한 발: k 번째 발사 -> 갈퀴를 건너뛰며 차례로 (앞뒤로 번갈아 터지는 연발 느낌)
    function rexSpikeFire(b,e,pc,k,kind,sfx){var S=REX_SPIKES;
        if(!S.length){var p0=rexPt(REX_PLATES[k%REX_PLATES.length]);eShoot(e,p0.x,p0.y,angTo(p0.x,p0.y,pc.x,pc.y),4.3,kind);if(sfx)gdEnemySfx('rocket');return;}
        var i=(k*5)%S.length,s=S[i],tp=rexPt(rexSpikeTip(s)),wa=Math.atan2(Math.sin(s.a),Math.cos(s.a)*b.dir);b.sf=b.sf||{};b.sf[i]=8;
        if(kind==='homing')eShoot(e,tp.x,tp.y,wa+(Math.random()-.5)*.4,2.8,'homing');   //유도탄은 갈퀴가 향한 쪽으로 솟구쳤다가 따라옴
        else eShoot(e,tp.x,tp.y,angTo(tp.x,tp.y,pc.x,pc.y)+(Math.random()-.5)*.28,5.1+Math.random()*1.1,'rocket');
        if(sfx)gdEnemySfx('rocket');}
    function bossStart(){
        var e=foeMakeEnemy(24);if(!e)return;K.clearMinions(e);eBullets=[];eLasers=[];gdFinalStage=true;
        var v=NV();
        boss={e:e,t:0,life:12475,maxLife:12475,x:v.gx,y:v.gy+v.gr*.5,scale:.12,s:H()*.24,s0:H()*.24,tx:W()*.5,cd:96,atk:null,at:0,hit:0,dying:0,dir:-1,phase:'emerge',rage:false,vx:0,vz:0,z:1,tz:1,mvT:30,speed:0,wp:0,mouth:0,vent:0,turnK:1,turnT:1,bob:0,sway:0};
        e.enemyx=0;e.enemyy=0;e.enemyw=10;e.enemyh=10;e.enemy_life=boss.life;
        popText.push({x:W()/2,y:H()*.2,text:'WARNING!!!  TYRANT REX',t:0,col:'#ff9a3a'});
        gdCaption(FEM?'폭포 속에서… 기계 티라노사우루스?! 입이 빛나면 그 앞에서 피해!':'폭포를 뚫고 기계 티라노가 나온다…! 입에 불이 모이면 그 줄에서 벗어나라!');
        snd(window.alam_sound);setTimeout(function(){try{alam_sound.pause();}catch(e){}},2400);setTimeout(function(){rexRoar(false);},700);   //폭포 너머에서 들려오는 비명
    }
    function roarFx(b){rexRoar(true);var m=rexPt(REX_MOUTH);K.ring(m.x,m.y,W()*.6,14,'255,200,140',30);K.ring(m.x,m.y,W()*.4,8,'255,255,255',22,6);camKick=Math.max(camKick||0,.8);shakeUntil=Math.max(shakeUntil||0,gameTime+40);snd(window.crash02_sound);try{gdVibrate(400);}catch(err){}}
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
        if(d>REX_BOOM+110){e.enemyy=null;e.gdRect=null;boss=null;s4After=gameTime+90;gdCaption(FEM?'해치웠어…! 근데 숲 속에서 누가 노려보고 있어…':'격파. …숲 속에서 조준경이 번쩍였다. 아직 끝이 아니다.');}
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
        if(b.sf)for(var sq in b.sf)if(b.sf[sq]>0)b.sf[sq]--;   //갈퀴 발사 섬광
        if(b.phase==='emerge'){   //폭포를 뚫고 강을 따라 걸어 나옴: 작게 -> 크게, 걸음마다 물보라와 땅울림
            var k=Math.min(1,b.t/240),ek=k*k*(3-2*k),v=NV();
            b.scale=1;b.z=.1+(.38-.1)*ek;b.zb=.38;b.tz=b.z;b.s=b.s0*b.z;b.x=v.gx+(w*.5-v.gx)*ek;b.y=v.vy+(h*.68-v.vy)*b.z;b.wp+=.09;b.dir=pc.x<b.x?-1:1;   //멀리 강 끝에서 물을 밟으며 걸어 나옴
            if(b.t%48===0){shakeUntil=Math.max(shakeUntil||0,gameTime+10+Math.floor(14*ek));camKick=Math.max(camKick||0,.2+.5*ek);snd(window.crash01_sound);try{gdVibrate(60);}catch(err){}splash(b.x,b.y,b.s*b.scale*.35);}
            if(b.t===200){b.mouth=1;roarFx(b);popText.push({x:b.x,y:b.y-b.s*1.05,text:'GRAAAOOH!!',t:0,col:'#ffb060'});}
            if(k>=1){b.phase='fight';b.scale=1;b.ft=0;}}
        else{
            if(!b.rage&&b.life<b.maxLife*.45){b.rage=true;b.mouth=1;roarFx(b);popText.push({x:b.x,y:b.y-b.s*1.05,text:'BERSERK',t:0,col:'#ff4a3a'});gdCaption(FEM?'완전히 화났어! 불꽃이랑 미사일이 같이 와!':'광폭화했다! 화염과 미사일을 같이 퍼붓는다!');}
            b.ft=(b.ft||0)+1;var cyc=b.rage?2000:2500,ph=b.ft%cyc,ap=ph<cyc*.72?ph/(cyc*.72):1-(ph-cyc*.72)/(cyc*.28)*.6;b.zb=.38+(.82-.38)*ap*ap*(3-2*ap);   //강을 따라 조금씩 다가왔다가 물러남 (멀리서 쏘다 가까이서 쏨)
            if(b.atk!=='charge'&&b.atk!=='strafe'&&b.atk!=='tail')K.drift(b,w,h,{tmin:b.rage?140:180,tvar:120,xl:Math.max(.25,.5-.2*b.zb),xr:Math.min(.75,.5+.2*b.zb),zl:b.zb-.03,zr:b.zb+.03,acc:b.rage?.0005:.0004,atkSlow:.25,maxV:b.rage?1.2:.9});   //몸이 크고 무거워 천천히
            //(플레이어가 화면 위쪽으로 올라오면) 티라노가 강 저편으로 성큼 물러나 작아지고(원근감), 그동안 등 갈퀴 미사일을 마구 퍼부음
            var wasFar=b.far;b.far=b.far?pc.y<h*.78:pc.y<h*.66;   //(경계에서 깜빡이지 않게) 들어갈 땐 화면 절반 위, 나올 땐 60% 아래로
            if(b.far&&!wasFar){popText.push({x:b.x,y:b.y-b.s*1.1,text:'MISSILE STORM!!',t:0,col:'#ff8a30'});gdCaption(FEM?'티라노가 물러나면서 미사일을 퍼부어! 아래로 피해!':'놈이 물러서며 미사일을 쏟아낸다! 내려와서 피해라!');b.vent=20;}
            if(b.far&&b.atk!=='tail'&&b.atk!=='charge'){b.deep=pc.y<NV().vy*(b.deep?1.25:1);/*플레이어가 도로 끝(수평선)보다 위로 올라가면 더 멀리 물러나 점처럼 작아짐*/b.z+=((b.deep?.14:.21)-b.z)*.008;b.tz=b.z;b.vz=0;}   //뒤로 물러남 (작아짐)
            else if(wasFar===true&&!b.far)b.backT=90;
            if(b.backT>0&&!b.far){b.backT--;if(b.atk!=='tail'&&b.atk!=='charge'){b.z+=(b.zb-b.z)*.007;b.tz=b.z;}}   //다시 다가옴
            if(b.atk!=='tail'&&b.atk!=='charge'&&b.z<.4){var nq=NV(),cxr=nq.gx+(w*.5-nq.gx)*b.z,hw=w*(.04+.14*b.z);b.x+=(Math.max(cxr-hw,Math.min(cxr+hw,b.x))-b.x)*.12;}/*멀리 있을 땐 강(도로) 폭 안에만 서도록: 나무숲에 가려지지 않게*/
            if(b.atk!=='tail')b.dy=(b.dy||0)*.92;var nv=NV();b.y=nv.vy+(h*.68-nv.vy)*b.z+(b.dy||0);b.s=b.s0*b.z;   //원근: 멀수록 작고 지평선 쪽
            var ow=b.wp;b.wp+=.035+Math.min(.1,(b.speed||0)*.09);if(Math.floor(ow/Math.PI)!==Math.floor(b.wp/Math.PI)&&b.speed>.2){shakeUntil=Math.max(shakeUntil||0,gameTime+6);camKick=Math.max(camKick||0,.15);splash(b.x+b.dir*b.s*.05,b.y,b.s*.25);}   //한 걸음마다 물보라
            if(!(b.atk==='breath'&&b.at>b.chargeEnd-20)&&b.t-(b.turnAt||0)>70&&Math.abs(pc.x-b.x)>w*.1&&(pc.x<b.x?-1:1)!==b.dir){b.dir=pc.x<b.x?-1:1;b.turnAt=b.t;}   //무거워서 자주 돌아서지 않음
            if(!b.atk&&--b.cd<=0){var pool=b.rage?['missiles','breath','tail','missiles','charge','tail','missiles','breath','tail','missiles']:['missiles','breath','tail','missiles','charge','tail','missiles','breath'];if(b.far)pool=['missiles','breath','missiles'];/*입에서는 초음파(breath)만, 대신 등 갈퀴 연발 미사일을 가장 자주 (멀리 물러나 있을 땐 꼬리·돌진 대신 미사일)*/var pick=pool[Math.floor(Math.random()*pool.length)];if(pick===b.last&&Math.random()<.6)pick=pool[(pool.indexOf(pick)+1)%pool.length];b.atk=pick;b.last=pick;b.at=0;
                b.surge=Math.random()<(b.rage?.4:.25);if(b.surge){popText.push({x:b.x,y:b.y-b.s*1.1,text:'FURY!!',t:0,col:'#ff5a2a'});camKick=Math.max(camKick||0,.4);shakeUntil=Math.max(shakeUntil||0,gameTime+14);}}
            if(b.atk)bossAttack(b,e,pc,w,h);
            //(등 갈퀴 연발 미사일을 자주) 다른 공격 중이나 걷는 중에도 틈틈이 갈퀴에서 미사일 몇 발씩
            if(b.atk==='breath'||(b.waves&&b.waves.length)){/*초음파와 미사일은 겹치지 않게*/}else if(b.far){b.pk=(b.pk||0);if(b.t%4===0){rexSpikeFire(b,e,pc,b.pk++,b.pk%3===0?'homing':'rocket',true);b.vent=4;}}   //물러나 있는 동안: 쉬지 않고 연발 (마구마구)
            else if(b.atk!=='missiles'){b.pm=(b.pm==null?90:b.pm)-1;if(b.pm<=0){b.pq=b.rage?6:4;b.pk=0;b.pm=(b.rage?28:38)+Math.floor(Math.random()*9);}   //(더 자주·더 많이) 예전 4-6발을 약 3.5초마다
                if(b.pq>0&&b.t%4===0){rexSpikeFire(b,e,pc,b.pk++,b.pq%3===0?'homing':'rocket',true);b.pq--;}}
            //걸을 때 몸이 들썩이고 좌우로 살짝 흔들림 (그림 한 장이라도 살아 움직이는 느낌)
            var mv=Math.min(1,(b.speed||0)*.8+.25);b.bob=-Math.abs(Math.sin(b.wp))*b.s*.022*mv;b.sway=Math.sin(b.wp)*.035*mv;
            b.turnK+=(b.turnT-b.turnK)*.12;}
        rexPickPose(b);drawRex(c,b,1);rexWavesTick(b,e,c,pc);rexTailBeamTick(b,e,c,pc);
        if(b.phase==="fight"){var hh=b.s;K.setRect(b,e,b.x-REX_IW*hh*.4,b.y-REX_IH*hh*.95,REX_IW*hh*.8,REX_IH*hh*.85);}
        else{e.gdRect=null;e.enemyx=-9999;e.enemyy=-9999;e.enemyw=1;e.enemyh=1;}
        K.gauge(b,'TYRANT REX','#8a1c30','#b05aff');
    }
    function bossAttack(b,e,pc,w,h){
        b.at++;var done=false,m=rexPt(REX_MOUTH);
        if(b.atk==='breath'){   //초음파 포효: 입을 벌리고 기운을 모았다가 포효하며 부채꼴 초음파를 연달아 쏨 (가운데 맞으면 2칸, 가장자리 1칸)
            if(b.at===1){var ch=b.rage?50:62;b.chargeEnd=ch;b.bFire=b.surge?84:64;gdEnemySfx('lcharge');popText.push({x:m.x,y:m.y-40,text:'SONIC ROAR',t:0,col:'#d9a8ff'});}
            b.mouth=Math.min(1,b.at/(b.chargeEnd*.6));
            if(b.at===b.chargeEnd){rexRoar(true);b.sAng=angTo(m.x,m.y,pc.x,pc.y);camKick=Math.max(camKick||0,b.surge?1.1:.8);shakeUntil=Math.max(shakeUntil||0,gameTime+b.bFire);try{gdVibrate(300);}catch(err){}popText.push({x:m.x,y:m.y-60,text:'GRAAAOOH!!',t:0,col:'#ffb0ff'});}
            if(b.at>=b.chargeEnd&&b.at<=b.chargeEnd+b.bFire){var gapW=b.rage?8:10;
                b.sAng+=Math.max(-.006,Math.min(.006,angTo(m.x,m.y,pc.x,pc.y)-b.sAng));   //천천히 플레이어 쪽으로 고개를 돌림
                if((b.at-b.chargeEnd)%gapW===0){b.waves=b.waves||[];b.waves.push({x:m.x,y:m.y,a:b.sAng,r:b.s*.15,v:(5.5+(b.rage?1:0))*Math.max(.6,Math.min(1.2,b.z)),span:b.surge?.34:.26,hit:false,life:0});}
                if((b.at-b.chargeEnd)%20===0&&b.at>b.chargeEnd)K.ring(m.x,m.y,b.s*.5,Math.max(3,b.s*.03),'230,200,255',16);}   //입 앞의 공기 떨림
            //(입에서는 초음파만) 예전엔 포효 때 입에서 고리 모양 탄도 같이 쏘았음 -> 뺌
            if(b.at>b.chargeEnd+b.bFire+2)done=true;}
        else if(b.atk==='roar'){   //포효: 입을 벌리고 충격파 고리 + 탄막 고리 여러 겹
            b.mouth=b.at<20?b.at/20:1;var n=b.surge?4:(b.rage?3:2);
            if(b.at===20){roarFx(b);popText.push({x:m.x,y:m.y-50,text:'ROAR!!',t:0,col:'#ffcf7a'});}
            for(var q=0;q<n;q++)if(b.at===20+q*14){var cnt=b.surge?22:16,aa=Math.random()*Math.PI*2;for(var j2=0;j2<cnt;j2++)eShoot(e,m.x,m.y,aa+j2/cnt*Math.PI*2,3+q*.35,'spread');gdEnemySfx('spread');}
            if(b.at>20+n*14+20)done=true;}
        else if(b.atk==='missiles'){   //등 갈퀴에서 연발 미사일: 갈퀴마다 차례로 '퓨퓨퓽' (예고로 갈퀴 끝이 주황빛)
            var shots=(b.rage?17:13)+(b.surge?6:0),gp=b.rage||b.surge?3:4;b.vent=4;
            if(b.at===1)popText.push({x:b.x,y:b.y-b.s*1.05,text:'MISSILE LAUNCH',t:0,col:'#ffa040'});
            if(b.at>=26&&(b.at-26)%gp===0&&(b.at-26)/gp<shots){var k=(b.at-26)/gp;rexSpikeFire(b,e,pc,k,k%4===3?'homing':'rocket',k%2===0);camKick=Math.max(camKick||0,.08);}
            if(b.at>26+gp*shots+16)done=true;}
        else if(b.atk==='strafe'){   //옆걸음 사격: 좌우로 성큼성큼 가로지르며 입에서 조준탄
            if(b.at===1){b.sx0=b.x;b.sx1=b.x<w*.5?w*(.64+Math.random()*.06):w*(.3+Math.random()*.06);b.sz0=b.z;popText.push({x:b.x,y:b.y-b.s,text:'STRAFE',t:0,col:'#ff9a5a'});}
            var ks=Math.min(1,b.at/210),es=ks*ks*(3-2*ks);b.x=b.sx0+(b.sx1-b.sx0)*es;b.z=b.sz0+(b.zb-b.sz0)*Math.min(1,b.at/30)+Math.sin(ks*Math.PI)*.1;b.tz=b.z;b.vz=0;b.vx=0;b.speed=1.4;b.mouth=.7;
            var gap=b.rage?9:12;if(b.at>14&&b.at<200&&b.at%gap===0){var a4=angTo(m.x,m.y,pc.x,pc.y);eShoot(e,m.x,m.y,a4,4.4,'aim');if(b.surge||b.rage){eShoot(e,m.x,m.y,a4-.2,4,'aim');eShoot(e,m.x,m.y,a4+.2,4,'aim');}gdEnemySfx('aim');}
            if(b.at>222){b.mvT=60;done=true;}}
        else if(b.atk==='front'){   //정면 사격: 몸을 돌려 플레이어를 똑바로 보고 입에서 부채꼴 탄막 여러 번
            b.turnT=1;b.speed=.2;
            if(b.at===1)popText.push({x:m.x,y:m.y-40,text:'LOCK ON',t:0,col:'#ff6a9a'});
            b.mouth=Math.min(1,b.at/28);
            var vols=b.surge?4:3;for(var vq=0;vq<vols;vq++)if(b.at===30+vq*18){var a5=angTo(m.x,m.y,pc.x,pc.y),nn=b.rage?9:7;for(var j5=0;j5<nn;j5++)eShoot(e,m.x,m.y,a5+(j5-(nn-1)/2)*.13,3.8+vq*.2,'spread');gdEnemySfx('spread');camKick=Math.max(camKick||0,.25);}
            if(b.at>30+vols*18+14){b.turnT=1;done=true;}}
        else if(b.atk==='tail'){   //꼬리 휘두르기: 웅크렸다가 갑자기 화면 앞으로 달려들어 몸을 틀며 거대한 꼬리로 쓸어버림
            if(b.at===1){b.tx0=b.x;b.tz0=b.z;b.tx1=Math.max(w*.15,Math.min(w*.85,pc.x));var nv0=NV();b.dyT=Math.max(0,pc.y-playerHeight*.35-(nv0.vy+(h*.68-nv0.vy)*(1.14+(b.rage?.06:0))));popText.push({x:b.x,y:b.y-b.s,text:'!!',t:0,col:'#ff4a3a'});b.mouth=1;b.tailA=null;b.hit3=0;}
            if(b.at<=20){b.tilt=-.1*b.at/20;b.speed=.1;b.jx=Math.sin(b.at*1.3)*2;}   //웅크림 (예고)
            else if(b.at<=38){var kt=(b.at-20)/18,et=1-Math.pow(1-kt,3);b.jx=0;b.x=b.tx0+(b.tx1-b.tx0)*et;b.z=b.tz0+(1.14+(b.rage?.06:0)-b.tz0)*et;b.dy=(b.dyT||0)*et;b.tz=b.z;b.vz=0;b.tilt=-.14;b.speed=2;   //확 다가옴
                if(b.at===38){shakeUntil=Math.max(shakeUntil||0,gameTime+16);camKick=Math.max(camKick||0,.7);splash(b.x,b.y,b.s*.4);snd(window.crash01_sound);
                    if(b.rage){for(var tm=0;tm<4;tm++)rexSpikeFire(b,e,pc,tm*3,'homing',tm===0);b.vent=12;}}}   //(광폭화) 달려들면서 등에서 유도 미사일도 같이
            else if(b.at<=78){b.tilt=0;b.speed=.3;b.turnT=1;   //몸을 틀며 꼬리를 크게 휘두름
                var sw=(b.at-38)/40,es2=sw<.15?0:Math.min(1,(sw-.15)/.7);es2=es2*es2*(3-2*es2);b.tailK=Math.min(1,sw/.15);
                var a0=b.dir>0?Math.PI*1.08:-.08,a1=b.dir>0?-.08:Math.PI*1.08;b.tailA=a0+(a1-a0)*es2;b.tailV=(a1-a0);
                if(b.at===46){popText.push({x:b.x,y:b.y-b.s*.6,text:'TAIL SWIPE!!',t:0,col:'#ff5a3a'});snd(window.crash02_sound);try{gdVibrate(200);}catch(err){}}
                if(es2>0&&es2<1){var tp=rexTail(b);camKick=Math.max(camKick||0,.3);
                    //꼬리를 검으로 막기: 꼬리가 다가오는 동안 검을 휘두르면(최근 약 0.25초 안에 베기) 서로 맞부딪쳐 깡! -> 피해 없음 + 체력 1칸 회복
                    if(!b.hit3&&gdParryOK(20,e,b.x)){   //(막기가 잘 안 되던 문제) '!!' 경고가 뜬 뒤에 벤 것은 모두 막기로 인정 (예전엔 꼬리가 닿기 직전 약 0.35초 안만)
for(var tj=1;tj<tp.length;tj++){if(segD(pc.x,pc.y,tp[tj-1].x,tp[tj-1].y,tp[tj].x,tp[tj].y)<tp[tj].r+playerWidth*1.3){b.hit3=1;gdClash(e);break;}}}   //(막기가 잘 안 되던 문제) 반응 시간·판정 범위 넉넉하게
                    if(!b.hit3&&K.canHitPlayer()){for(var ti=1;ti<tp.length;ti++){if(segD(pc.x,pc.y,tp[ti-1].x,tp[ti-1].y,tp[ti].x,tp[ti].y)<tp[ti].r+playerWidth*.22){b.hit3=1;tailSmash(b,e,pc);break;}}}
                    if(b.at%3===0){var tip=tp[tp.length-1];K.embers(tip.x,tip.y,b.s*.1,2,'255,200,150');if(b.at%6===0)K.ring(tip.x,tip.y,b.s*.5,Math.max(3,b.s*.03),'255,220,190',14);}}
                if(b.at===78){var tp2=rexTail(b),tip2=tp2[tp2.length-1],cn=b.rage?12:8;for(var j6=0;j6<cn;j6++)eShoot(e,tip2.x,tip2.y,angTo(tip2.x,tip2.y,pc.x,pc.y)+(j6-(cn-1)/2)*.16,3.4,'spread');gdEnemySfx('spread');}}   //꼬리 끝에서 흩어지는 파편탄
            else{b.tailK=Math.max(0,(b.tailK||0)-.08);if(b.tailK<=0)b.tailA=null;b.turnT=1;b.z+=(b.zb-b.z)*.03;b.tz=b.zb;b.speed=.6;b.mvT=90;}   //뒤로 물러남
            if(b.at>140){b.tailA=null;b.turnT=1;done=true;}}
        else{   //돌진: 머리를 숙이고 화면 앞으로 달려들었다가 쿵 -> 땅을 타고 퍼지는 탄
            if(b.at===1){b.cx0=b.x;b.cz0=b.zb;b.ctx=Math.max(w*.25,Math.min(w*.75,pc.x));popText.push({x:b.x,y:b.y-b.s,text:'!!',t:0,col:'#ff7a3a'});b.mouth=1;}
            if(b.at<=24){b.tilt=-.08*b.at/24;b.speed=.1;}   //웅크림 (예고)
            else if(b.at<=60){var k=(b.at-24)/36;b.x=b.cx0+(b.ctx-b.cx0)*k;b.z=b.cz0+Math.min(1.02-b.cz0,b.surge?.32:.25)*Math.sin(k*Math.PI*.5);b.tilt=-.12;b.speed=1.6;b.tz=b.z;b.vz=0;
                if(b.z>b.cz0+.15&&!b.hit2&&K.canHitPlayer()){var hh=b.s;if(Math.abs(pc.x-b.x)<hh*.45&&pc.y>b.y-hh*.95&&pc.y<b.y+hh*.1){b.hit2=1;hitPlayerBy(e);burst(pc.x,pc.y,'255,160,80',18);}}}
            if(b.at===61){b.tilt=0;shakeUntil=Math.max(shakeUntil||0,gameTime+30);camKick=Math.max(camKick||0,1);snd(window.crash02_sound);splash(b.x,b.y,b.s*.6);
                var cnt2=b.surge?16:11;for(var j3=0;j3<cnt2;j3++){var a3=Math.PI+j3/(cnt2-1)*Math.PI;eShoot(e,b.x,b.y-b.s*.05,a3+Math.PI,3.6,'spread');}gdEnemySfx('spread');}   //쿵! 아래쪽으로 퍼지는 탄
            if(b.at>61){b.z+=(b.zb-b.z)*.04;b.tz=b.zb;b.mvT=90;}
            if(b.at>120){b.hit2=0;done=true;}}
        if(done){b.atk=null;b.surge=false;b.tilt=0;b.cd=(b.rage?21:28)+Math.floor(Math.random()*10);}   //(난이도 +20%) 쉬는 시간 줄임, (한 번 더 어렵게) 약 20% 더 줄임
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
    //꼬리에 맞음: 에너지 3칸 + 화면 번쩍·크게 흔들림·충격 고리·파편 + 쿵 소리와 진동 (묵직한 타격감)
    function tailSmash(b,e,pc){
        var lifeBefore=player_life;hitPlayerBy(e);if(player_life===lifeBefore&&player_life>1)player_life--;
        for(var dd=0;dd<1&&player_life>1;dd++)player_life--;
        popText.push({x:pc.x,y:pc.y-90,text:'SMASH!!',t:0,col:'#ff4a3a'});
        burst(pc.x,pc.y,'255,140,80',34);K.ring(pc.x,pc.y,W()*.5,16,'255,190,140',24);K.ring(pc.x,pc.y,W()*.3,8,'255,255,255',16,4);
        K.embers(pc.x,pc.y,b.s*.4,24,'255,170,90',1.6);K.bits(pc.x,pc.y,14,b.s*.02,PAL_REX,12);
        try{K.flash(pc.x,pc.y,.7,'255,230,210');}catch(err){}
        camKick=Math.max(camKick||0,1.8);shakeUntil=Math.max(shakeUntil||0,gameTime+45);
        snd(window.crash02_sound);setTimeout(function(){snd(window.crash01_sound);},90);try{gdVibrate([120,40,220]);}catch(err){}
    }
    function segD(px,py,ax,ay,bx,by){var dx=bx-ax,dy=by-ay,L=dx*dx+dy*dy||1,k=Math.max(0,Math.min(1,((px-ax)*dx+(py-ay)*dy)/L));return Math.hypot(px-ax-dx*k,py-ay-dy*k);}
    //꼬리 마디 위치: 엉덩이에서 시작해 휘두르는 각도로 뻗고, 끝으로 갈수록 뒤처져 휘어짐
    function rexTail(b){var root=rexPt([-.3,-.42]),L=b.s*1.85*(b.tailK==null?1:b.tailK),N=12,pts=[{x:root.x,y:root.y,r:b.s*.1}],x=root.x,y=root.y;
        for(var i=1;i<=N;i++){var q=i/N,a=b.tailA-b.tailV*.16*q;x+=Math.cos(a)*L/N;y+=Math.sin(a)*L/N*.55+b.s*.004;pts.push({x:x,y:y,r:b.s*(.1*(1-q)+.034)});}
        //(꼬리 끝이 화면 밖으로 나가 잘려 보이던 문제) 꼬리 끝(칼날 포함)이 화면 안에 들어오게 길이를 줄임 -> 맞는 범위·막기 범위도 같은 길이로
        var Wc=W(),room=b.s*.62,lo=Wc*.03+room*.5,hi=Wc*.97-room*.5,tipx=pts[N].x,fk=1;
        if(tipx>hi&&tipx>root.x)fk=Math.max(.25,(hi-root.x)/(tipx-root.x));else if(tipx<lo&&tipx<root.x)fk=Math.max(.25,(root.x-lo)/(root.x-tipx));
        if(fk<1)for(var pi=1;pi<=N;pi++)pts[pi].x=root.x+(pts[pi].x-root.x)*fk;
        return pts;}
    function rexTailChain(c,p,s,mw){mw=mw||1.2;var i;c.save();c.lineCap='round';c.lineJoin='round';   //꼬리 한 줄(뼈대·붉은 장갑판·가시·끝 칼날)을 그림: 휘두르는 꼬리와 평소 자세 꼬리가 같이 씀
        for(i=1;i<p.length;i++){c.strokeStyle='#3c3f44';c.lineWidth=p[i].r*2.1;c.beginPath();c.moveTo(p[i-1].x,p[i-1].y);c.lineTo(p[i].x,p[i].y);c.stroke();}   //뼈대
        for(i=1;i<p.length;i++){var A=p[i-1],B=p[i],mx=(A.x+B.x)/2,my=(A.y+B.y)/2,ang=Math.atan2(B.y-A.y,B.x-A.x),len=Math.hypot(B.x-A.x,B.y-A.y);
            c.save();c.translate(mx,my);c.rotate(ang);
            var g=c.createLinearGradient(0,-B.r,0,B.r);g.addColorStop(0,i%2?'#c0303a':'#a8222c');g.addColorStop(.5,'#7a1820');g.addColorStop(1,'#3a0c10');c.fillStyle=g;   //붉은 장갑판
            c.beginPath();c.moveTo(-len*.55,-B.r*.95);c.lineTo(len*.5,-B.r*.8);c.lineTo(len*.55,B.r*.7);c.lineTo(-len*.5,B.r*.85);c.closePath();c.fill();
            c.fillStyle='#8c9198';c.fillRect(-len*.55,-B.r*.15,len*.12,B.r*.3);   //관절 볼트
            c.fillStyle='#d4d8de';c.beginPath();c.moveTo(-len*.2,-B.r*.9);c.lineTo(len*.1,-B.r*(1.9+.4*(i%2)));c.lineTo(len*.3,-B.r*.85);c.closePath();c.fill();   //은빛 가시
            c.restore();}
        //꼬리 끝: 뾰족하고 날카로운 뿔(창날) + 양옆 갈고리 가시
        var tq=p[p.length-2],tl=p[p.length-1],ta=Math.atan2(tl.y-tq.y,tl.x-tq.x),SL=s*.62,SW=s*.05;
        c.save();c.translate(tl.x,tl.y);c.rotate(ta);
        //꼬리에서 이어지는 긴 칼날: 꼬리 끝 굵기에서 시작해 끝으로 갈수록 가늘어지며 위로 살짝 휜 뾰족한 칼끝
        var tipY=-SL*.14,bg=c.createLinearGradient(0,-SW,0,SW);bg.addColorStop(0,'#ffffff');bg.addColorStop(.35,'#d6dbe2');bg.addColorStop(.7,'#8d949e');bg.addColorStop(1,'#4a4e56');c.fillStyle=bg;
        c.beginPath();c.moveTo(-SL*.04,-SW);c.quadraticCurveTo(SL*.55,-SW*1.05,SL,tipY);c.quadraticCurveTo(SL*.62,SW*.25,-SL*.04,SW);c.closePath();c.fill();
        c.strokeStyle='rgba(255,255,255,.95)';c.lineWidth=Math.max(mw,s*.007);c.beginPath();c.moveTo(SL*.02,-SW*.92);c.quadraticCurveTo(SL*.55,-SW*.98,SL*.97,tipY+SL*.004);c.stroke();   //날이 선 쪽의 하얀 빛
        c.strokeStyle='rgba(60,64,72,.75)';c.lineWidth=Math.max(mw*.8,s*.005);c.beginPath();c.moveTo(SL*.04,-SW*.05);c.quadraticCurveTo(SL*.55,-SW*.28,SL*.88,tipY*.8);c.stroke();   //가운데 날등
        c.fillStyle='#c8ccd2';c.beginPath();c.moveTo(SL*.08,SW*.75);c.lineTo(-SL*.06,SW*2.1);c.lineTo(SL*.26,SW*.62);c.closePath();c.fill();   //밑에 뒤로 휜 갈고리 가시
        c.fillStyle='#3c3f44';c.fillRect(-SL*.08,-SW*1.12,SL*.08,SW*2.24);   //꼬리와 칼날을 잇는 고정 고리
        c.restore();
        var tip={x:tl.x+Math.cos(ta)*SL*.95-Math.sin(ta)*tipY,y:tl.y+Math.sin(ta)*SL*.95+Math.cos(ta)*tipY};c.globalCompositeOperation='lighter';c.drawImage(bulletSprite('190,90,255'),tip.x-s*.06,tip.y-s*.06,s*.12,s*.12);   //꼬리 끝 보라빛
        c.restore();}
    function drawTail(c,b){var p=rexTail(b);rexTailChain(c,p,b.s);c.save();c.globalCompositeOperation='lighter';c.lineCap='round';
        //휘두른 자리의 잔상
        c.strokeStyle='rgba(255,180,140,.35)';c.lineWidth=b.s*.05;c.beginPath();var rt=p[0];for(var k=0;k<=8;k++){var aa=b.tailA-b.tailV*.1*k/8*3,rr2=b.s*1.85*(b.tailK||1);var qx=rt.x+Math.cos(aa)*rr2,qy=rt.y+Math.sin(aa)*rr2*.55;k?c.lineTo(qx,qy):c.moveTo(qx,qy);}c.stroke();
        c.restore();}
    //초음파: 입에서 부채꼴 호가 퍼져 나감. 호 위에 닿으면 피해 (가운데 2칸, 가장자리 1칸)
    //꼬리 끝 위치 (평소 자세 꼬리 끝 칼날 끝): 원거리 꼬리 빔이 여기서 나감
    function rexTailTip(b){var P=REX_POSES[b.poseName],T=P&&P.tail;if(!T)return rexPt([-.55,-.35]);var x=T[0],y=T[1],ang=T[2];for(var i=1;i<=9;i++){ang+=T[3];x+=Math.cos(ang)*.07;y+=Math.sin(ang)*.07;}return rexPt([x+Math.cos(ang)*.28,y+Math.sin(ang)*.28]);}
    //(원거리일 때) 티라노가 멀리 물러나 있으면 꼬리 끝 칼날에서 빔을 쏨: 충전(붉은 점선이 플레이어를 따라감) -> 발사 -> 맞으면 크게 깎임
    function rexTailBeamTick(b,e,c,pc){
        if(b.phase!=='fight'||b.dying)return;var far=b.far||b.z<.65;
        if(!b.tb){if(b.atk==='tail'||b.atk==='breath'||b.atk==='roar'||b.atk==='front')return;b.tbT=(b.tbT==null?120:b.tbT)-1;if(b.tbT>0)return;b.tb={t:0,hit:false,ang:0,horn:!far};b.tbT=150+Math.floor(Math.random()*60);gdEnemySfx('lcharge');popText.push({x:b.x,y:b.y-b.s*1.1,text:far?'TAIL BEAM!':'HORN BEAM!',t:0,col:far?'#ff5a5a':'#6ab4ff'});}
        var T=b.tb;T.t++;var o=T.horn?rexHornTip(b):rexTailTip(b),CH=84,FR=30,rgb=T.horn?'80,160,255':'255,70,70',len=Math.max(W(),H())*1.6;
        if(T.t<=CH){if(T.t<=CH-34)T.ang=angTo(o.x,o.y,pc.x,pc.y);drawBeam(c,o.x,o.y,T.ang,len,42,true,.4+.6*T.t/CH,rgb);}   //뒤쪽 34프레임(약 0.6초)은 방향을 고정해 점선을 보고 피할 수 있게
        else if(T.t<=CH+FR){var k=(T.t-CH)/FR;if(T.t===CH+1){gdEnemySfx('aalaser');camKick=Math.max(camKick||0,.5);shakeUntil=Math.max(shakeUntil||0,gameTime+14);}
            drawBeam(c,o.x,o.y,T.ang,len,42,false,k,rgb);
            if(!T.hit&&K.canHitPlayer()){var x1=o.x+Math.cos(T.ang)*len,y1=o.y+Math.sin(T.ang)*len;
                if(segD(pc.x,pc.y,o.x,o.y,x1,y1)<21+playerWidth*.3){T.hit=true;hitPlayerBy(e);for(var q=0;q<1&&player_life>1;q++)player_life--;popText.push({x:pc.x,y:pc.y-80,text:'BEAM HIT!',t:0,col:T.horn?'#7ab8ff':'#ff6a6a'});K.ring(pc.x,pc.y,b.s*.6,6,'255,120,120',16);camKick=Math.max(camKick||0,.6);}}}
        else b.tb=null;}
    function rexWavesTick(b,e,c,pc){
        if(!b.waves||!b.waves.length)return;var big=Math.max(W(),H())*1.3;c.save();c.globalCompositeOperation='lighter';c.lineCap='round';
        for(var i=b.waves.length-1;i>=0;i--){var wv=b.waves[i];wv.life++;wv.r+=wv.v;var span=wv.span*(1+wv.r/big*.12);
            if(wv.r>big){b.waves.splice(i,1);continue;}
            var fade=Math.min(1,wv.life/6)*(1-wv.r/big),th=Math.max(4,b.s*.07)*(1+wv.r/big*1.5);   //더 굵고 강한 초음파
            for(var k=0;k<3;k++){c.strokeStyle='rgba('+(k===1?'255,240,255':'200,150,255')+','+(fade*(k===1?.85:.35))+')';c.lineWidth=k===1?th*.45:th*1.4;c.beginPath();c.arc(wv.x,wv.y,wv.r+(k-1)*th*.9,wv.a-span,wv.a+span);c.stroke();}
            c.strokeStyle='rgba(255,255,255,'+(fade*.25)+')';c.lineWidth=1;c.beginPath();c.arc(wv.x,wv.y,wv.r-th*2.2,wv.a-span*.8,wv.a+span*.8);c.stroke();   //공기 일그러짐
            if(!wv.hit&&K.canHitPlayer()){var dx=pc.x-wv.x,dy=pc.y-wv.y,dd=Math.hypot(dx,dy),da=Math.atan2(dy,dx)-wv.a;da=Math.atan2(Math.sin(da),Math.cos(da));
                if(Math.abs(dd-wv.r)<th+playerWidth*.2&&Math.abs(da)<span){wv.hit=true;var lb=player_life;hitPlayerBy(e);if(player_life===lb&&player_life>1)player_life--;
                       //스치기만 해도 1칸
                    if(Math.abs(da)<span*.35){for(var sq=0;sq<1&&player_life>1;sq++)player_life--;popText.push({x:pc.x,y:pc.y-80,text:'SONIC HIT!',t:0,col:'#d9a8ff'});}   //정통으로 맞으면 3칸
                    K.ring(pc.x,pc.y,b.s*.6,6,'220,180,255',16);camKick=Math.max(camKick||0,.6);shakeUntil=Math.max(shakeUntil||0,gameTime+18);}}}
        c.restore();
    }
    //물을 밟고 선 다리: 다리 둘레의 물거품, 퍼지는 물결 고리, 물에 비친 어두운 그림자
    function rexWade(c,b,h,wl){
        var tk=b.turnK==null?1:b.turnK,legs=REX_LEGS;c.save();
        c.fillStyle='rgba(8,30,44,.28)';c.beginPath();c.ellipse(b.x,wl+h*.03,h*.42*tk+h*.1,h*.05,0,0,Math.PI*2);c.fill();   //물속 그림자
        for(var i=0;i<legs.length;i++){
            var lx=b.x+(b.jx||0)+legs[i]*h*b.dir*tk,lw=h*.1,ph=(b.wp+i*Math.PI)%(Math.PI*2);
            for(var r=0;r<3;r++){var q=((b.t*.012+r/3+i*.17)%1),rr=lw*(1+q*2.4);c.strokeStyle='rgba(225,245,255,'+(.5*(1-q))+')';c.lineWidth=Math.max(1,h*.008);c.beginPath();c.ellipse(lx,wl,rr,rr*.22,0,0,Math.PI*2);c.stroke();}   //퍼지는 물결
            var g=c.createRadialGradient(lx,wl,0,lx,wl,lw*1.2);g.addColorStop(0,'rgba(240,252,255,.75)');g.addColorStop(1,'rgba(240,252,255,0)');c.fillStyle=g;c.beginPath();c.ellipse(lx,wl,lw*1.2,lw*.32,0,0,Math.PI*2);c.fill();   //다리 둘레 물거품
            if(Math.sin(ph)>.7&&b.t%3===0)K.embers(lx,wl,lw*.6,1,'210,240,255',.7);}   //발을 들 때 물방울
        c.restore();
    }
    //지금 하는 일에 맞는 자세 고르기: 걸을 땐 옆모습, 포효·초음파·정면 사격은 고개 든 모습, 돌진·꼬리는 덮치는 모습
    function rexPickPose(b){
        var want;if(b.phase==='emerge')want=(b.t>=185&&b.t<=245)?'roar':'side';
        else if(b.atk==='breath'||b.atk==='roar'||b.atk==='front')want='roar';
        else if(b.atk==='tail'||b.atk==='charge')want='lunge';else want='side';
        if(!REX_POSES[want])want=REX_POSES.side?'side':(REX_POSES.roar?'roar':null);if(!want)return;
        if(want!==b.poseName){b.prevPose=b.poseName;b.poseName=want;b.blend=0;}
        b.blend=Math.min(1,(b.blend==null?1:b.blend)+.1);rexUsePose(REX_POSES[b.poseName]);
    }
    //코 위의 뿔: 머리 위쪽 코 부분에서 앞으로 솟은 날카로운 뿔 (여기서도 빔이 나감)
    function rexDrawHorn(c,p,a){var H=p.horn;if(!H)return;var L=H[3],w=.034;c.save();c.globalAlpha=a;c.translate(H[0],H[1]);c.rotate(H[2]);
        var g=c.createLinearGradient(0,-w,0,w);g.addColorStop(0,'#ffffff');g.addColorStop(.45,'#cfd4db');g.addColorStop(1,'#4c5058');c.fillStyle=g;
        c.beginPath();c.moveTo(-.02,-w);c.quadraticCurveTo(L*.6,-w*.85,L,0);c.quadraticCurveTo(L*.6,w*.85,-.02,w);c.closePath();c.fill();
        c.fillStyle='#b01c28';c.beginPath();c.moveTo(-.02,-w);c.quadraticCurveTo(L*.2,-w*.95,L*.34,-w*.5);c.lineTo(L*.34,w*.5);c.quadraticCurveTo(L*.2,w*.95,-.02,w);c.closePath();c.fill();   //뿔 뿌리의 붉은 장갑
        c.strokeStyle='rgba(255,255,255,.9)';c.lineWidth=.004;c.beginPath();c.moveTo(L*.3,-w*.7);c.quadraticCurveTo(L*.65,-w*.65,L*.96,0);c.stroke();
        c.restore();}
    function rexHornTip(b){var P=REX_POSES[b.poseName],H=P&&P.horn;if(!H)return rexPt(REX_MOUTH);return rexPt([H[0]+Math.cos(H[2])*H[3],H[1]+Math.sin(H[2])*H[3]]);}
    //평소 자세의 꼬리: 옆모습·덮치기 그림은 원본 사진에서 꼬리가 중간에 잘려 있어서, 잘린 곳에서 이어 붙여 끝까지 그림 (휘두르는 중엔 휘두르는 꼬리가 대신함)
    function rexDrawRestTail(c,p,a,b){var T=p.tail;if(!T||b.tailA!=null||b.dying)return;var pts=[{x:T[0],y:T[1],r:.03}],x=T[0],y=T[1],ang=T[2],N=9,sg=.07+(b.tailK||0)*0;
        for(var i=1;i<=N;i++){var q=i/N;ang+=T[3]+Math.sin((b.t||0)*.05+i*.5)*.012;x+=Math.cos(ang)*sg;y+=Math.sin(ang)*sg;pts.push({x:x,y:y,r:.03*(1-q)+.026});}
        c.save();c.globalAlpha=a;rexTailChain(c,pts,.52,.0025);c.restore();}
    function rexDrawPose(c,p,a,b){rexDrawSpikes(c,p,a,b);rexDrawRestTail(c,p,a,b);c.globalAlpha=a;c.drawImage(p.img,-p.IW/2,-p.IH,p.IW,p.IH);rexDrawHorn(c,p,a);/*등 갈퀴는 몸 뒤에 (받침이 몸에 가려져 박힌 것처럼)*/
        if(p.glow){c.globalCompositeOperation='lighter';c.globalAlpha=a*(.28+.16*Math.sin(b.t*.08)+(b.rage?.15:0));c.drawImage(p.glow,-p.IW/2,-p.IH,p.IW,p.IH);c.globalCompositeOperation='source-over';}
        c.globalAlpha=a;}
    function drawRex(c,b,alpha){
        var h=b.s*b.scale;if(h<4)return;
        if(b.tailA!=null&&!b.dying&&Math.sin(b.tailA)<.25)drawTail(c,b);   //꼬리가 몸 뒤쪽에 있을 땐 몸보다 먼저
        var wl=b.y+(b.bob||0)-h*.09;c.save();c.beginPath();c.rect(-9999,-9999,99999,wl+9999);c.clip();   //발은 강물에 잠김
        c.save();c.globalAlpha=alpha;c.translate(b.x+(b.jx||0),b.y+(b.jy||0)+(b.bob||0));var rot=(b.tilt||0)+(b.dying?0:(b.sway||0));if(rot)c.rotate(rot*b.dir);c.scale(b.dir*h*(b.turnK==null?1:b.turnK),h);
        var cur=REX_POSES[b.poseName],pre=REX_POSES[b.prevPose],bl=b.blend==null?1:b.blend;
        if(cur){if(pre&&pre!==cur&&bl<1)rexDrawPose(c,pre,alpha*(1-bl),b);rexDrawPose(c,cur,alpha*(pre&&bl<1?bl:1),b);   //자세가 바뀔 땐 부드럽게 겹쳐 바뀜
            var mo2=b.mouth||0;if(mo2>.05){c.globalCompositeOperation='lighter';c.globalAlpha=Math.min(1,mo2);c.drawImage(bulletSprite('210,150,255'),REX_MOUTH[0]-.15,REX_MOUTH[1]-.12,.3,.24);c.globalAlpha=1;c.globalCompositeOperation='source-over';}}
        else if(rexImg){c.drawImage(rexImg,-REX_IW/2,-REX_IH,REX_IW,REX_IH);}else rexBody(c,b,b.t);
        c.restore();c.restore();
        if(!b.dying||b.dying<REX_IMP)rexWade(c,b,h,wl);
        if(b.tailA!=null&&!b.dying&&Math.sin(b.tailA)>=.25)drawTail(c,b);   //꼬리가 앞쪽(화면 아래)으로 휘둘릴 땐 몸 위에
        //미사일 예고: 등 판이 주황빛
        if(b.atk==='missiles'&&b.at<26){c.save();c.globalCompositeOperation='lighter';for(var i=0;i<REX_SPIKES.length;i++){var p=rexPt(rexSpikeTip(REX_SPIKES[i])),r=h*.035*(Math.floor(b.t/3)%2?1:.75);c.drawImage(bulletSprite('255,150,50'),p.x-r,p.y-r,r*2,r*2);}c.restore();}
        if(b.atk==='breath'&&b.at<(b.chargeEnd||0)){var m=rexPt(REX_MOUTH),q=b.at/b.chargeEnd,cr=h*(.04+.12*q);c.save();c.globalCompositeOperation='lighter';c.globalAlpha=.6+.4*Math.sin(b.t*.8);c.drawImage(bulletSprite('210,150,255'),m.x-cr*2,m.y-cr*2,cr*4,cr*4);c.restore();}
        if(b.hit>0){b.hit--;c.save();c.globalCompositeOperation='lighter';c.globalAlpha=.2;c.drawImage(bulletSprite('255,240,220'),b.x-h*.6,b.y-h*1.05,h*1.2,h*.95);c.restore();}
        if(b.surge&&b.atk&&!b.dying){c.save();c.globalCompositeOperation='lighter';c.globalAlpha=.18+.12*Math.sin(b.t*.9);c.drawImage(bulletSprite('255,90,30'),b.x-h*.8,b.y-h*1.15,h*1.6,h*1.2);c.restore();if(b.t%4===0)K.arcs(b.x,b.y-h*.6,h*.5,1,'255,160,80');}
        if(b.dying&&b.dying<REX_BOOM){var hk=b.dying>REX_IMP?(b.dying-REX_IMP)/(REX_BOOM-REX_IMP):.15+.2*Math.random();c.save();c.globalCompositeOperation='lighter';c.globalAlpha=hk;c.drawImage(bulletSprite(PAL_REX.m),b.x-h*.8,b.y-h*1.1,h*1.6,h*1.15);c.restore();}
    }
    //폭발 때 조각낼 그림: 지금 모습을 따로 한 장 그림
    function rexCanvas(b){var h=b.s*b.scale,cw=Math.ceil(h*2.1),ch=Math.ceil(h*1.15),cv=document.createElement('canvas');cv.width=cw;cv.height=ch;var g=cv.getContext('2d');g.translate(cw/2,ch*.97);if(b.tilt)g.rotate(b.tilt*b.dir);g.scale(b.dir*h*(b.turnK==null?1:b.turnK),h);if(rexImg)g.drawImage(rexImg,-REX_IW/2,-REX_IH,REX_IW,REX_IH);else rexBody(g,b,b.t);return{cv:cv,x:b.x-cw/2,y:b.y-ch*.97};}

    // ================= 흐름 연결 =================
    var baseBlast=gdFinalBlastUpdate;gdFinalBlastUpdate=function(){var r=baseBlast.apply(this,arguments);if(status==2&&gdStage===5)s4WinTick();return r;};
    //옛 보스 둘을 쓰러뜨리면 원래 수송함/합체 보스 -> 스테이지 04 에선 중간 보스
    var baseFoeShipStart=foeShipStart;foeShipStart=function(){if(gdStage===5){if(!mid&&!boss)bossStart();return;}return baseFoeShipStart.apply(this,arguments);};
    var baseFusionStart=gdFactoryFusionStart;gdFactoryFusionStart=function(){if(gdStage===5){if(!mid&&!boss)bossStart();return;}return baseFusionStart.apply(this,arguments);};
    function count(t){return enemy_array.filter(function(q){return q&&q.enemy_type==t&&q.enemyy!=null;}).length;}
    var baseMinor=gdMinorSpawner;
    gdMinorSpawner=function(){
        if(gdStage===5&&status==2){
            if(gameTime<s4LastTime)s4Reset();s4LastTime=gameTime;
            if(!s4Primed){s4Primed=true;nextBird=gameTime+150;nextDino=gameTime+200;nextFish=gameTime+90;}
            nextTank=gameTime+1500;nextSentry=gameTime+1500;   //(강 위를 달리는 탱크·공장 감시 로봇은 이 구역에 없음: 대신 물뱀·익룡·날치)
            var calm=player_size<=140&&!gdFinalStage&&!mid&&!boss&&!s4Win&&!gdVictory;
            if(calm&&gameTime>=nextBird){nextBird=gameTime+330+Math.floor(Math.random()*200);if(count(20)<2)birdStart();}   //(쉽게) 익룡: 더 드물게, 동시에 2마리까지
            if(calm&&gameTime>=nextDino){nextDino=gameTime+380+Math.floor(Math.random()*200);if(count(21)<1)dinoStart();}   //(쉽게) 물뱀: 더 드물게, 한 번에 1마리
            if(calm&&gameTime>=nextFish){nextFish=gameTime+280+Math.floor(Math.random()*180);var nf=1+Math.floor(Math.random()*2);for(var i=0;i<nf&&count(22)<3;i++)(function(dl){setTimeout(function(){if(gdStage===5&&status==2&&!gdFinalStage)fishStart();},dl);})(i*260);}
            //(보스 안 나오던 문제) 스테이지 04 는 예전 스테이지용 보스 2마리(체력 100)를 다 잡아야 티라노가 나왔는데, 이 보스들이 잘 안 잡혀 다음 보스가 계속 안 나왔음
            // -> 시간이 되면 예전 보스 2마리는 건너뛰고(파괴된 것으로 처리) 약 2초 뒤 바로 티라노(중간 보스) 등장
            if(gameTime>=1840&&enemy_boss_01_status==0&&enemy_boss_02_status==0&&!mid&&!boss&&!s4Win){enemy_boss_01_status=2;enemy_boss_02_status=2;}
            //중간 보스가 쓰러진 뒤 잠시 후 최종 보스가 폭포에서 나옴
            if(s4After&&gameTime>=s4After&&!mid&&!boss){s4After=0;midStart();}
        }
        return baseMinor.apply(this,arguments);
    };
    var basePos=gdEnemyPosition;
    function s4Endgame(){return gdStage===5&&((boss&&boss.dying)||s4Win||gdVictory);}
    gdEnemyPosition=function(e){
        if(e&&gdStage===5&&e.enemy_type!=24&&s4Endgame()){kill(e);return 'handled';}
        if(e&&e.enemy_type>=20&&e.enemy_type<=24){
            if(e.enemy_type==23){s4Assist();midUpdate(e);return 'handled';}
            if(e.enemy_type==24){s4Assist();bossUpdate(e);return 'handled';}
            if(!e.gdNat||e.enemyy==null){e.gdRect=null;return 'handled';}
            if(e.enemy_type==20)birdUpdate(e);else if(e.enemy_type==21)dinoUpdate(e);else fishUpdate(e);
            return 'handled';}
        return basePos.apply(this,arguments);
    };
    var baseDamage=damageEnemy;
    damageEnemy=function(e,dmg){
        if(e&&e.enemy_type>=20&&e.enemy_type<=22){var r=e.gdRect;minorDamage(e,dmg);if(!e.gdSentry&&e.gdNat){var kind=e.gdNat.kind;e.gdNat=null;if(r){gameScore=parseInt(gameScore)+(kind==='dino'?140:(kind==='bird'?110:60));if(fx())fx().boom(r.x+r.w/2,r.y+r.h/2,r.w*.8,false);if(kind==='fish')splash(r.x+r.w/2,r.y+r.h/2,r.w*.5);if(Math.random()<.18&&fx())fx().dropCapsule(r.x+r.w/2,r.y+r.h/2);}}return;}
        if((e&&e.enemy_type==23&&mid&&mid.e===e)||(e&&e.enemy_type==24&&boss&&boss.e===e)){if(dmg<1)dmg*=5;}   //기관총 한 발(1 미만)은 보스에게 5배
        if(e&&e.enemy_type==23&&mid&&mid.e===e){if(mid.dying||mid.t<170)return;
            if(mid.shield>0){if(mid.t%4===0){var sp2=midPt([MB_CX,.45]);K.arcs(sp2.x,sp2.y,mid.s*.6,1,'140,255,170');}return;}   //방어막이 막음
            if(mid.dodge>0)return;if(mid.atk!=='eyebeam'&&mid.t-(mid.lastDodge||0)>(mid.life<mid.maxLife*.5?150:220)&&Math.random()<.035){var w0=W();mid.lastDodge=mid.t;mid.dodge=14;mid.tx=Math.max(w0*.15,Math.min(w0*.85,mid.x+(playerCenter().x<mid.x?1:-1)*w0*(.25+Math.random()*.15)));mid.dz=Math.max(.5,Math.min(1.05,mid.z+(Math.random()-.5)*.5));popText.push({x:mid.x,y:mid.y,text:'EVADE',t:0,col:'#c8ffb0'});snd(window.warp_sound);return;}   //회피: 맞기 직전 순간 이동
            mid.life-=Math.max(.5,dmg);mid.hit=4;if(mid.life<=0){mid.life=0;mid.dying=1;mid.atk=null;mid.aim=false;mid.shield=0;mid.dodge=0;eBullets=[];eLasers=[];gameScore=parseInt(gameScore)+15000;}return;}
        if(e&&e.enemy_type==24&&boss&&boss.e===e){if(boss.dying||boss.phase!=='fight')return;boss.life-=Math.max(.5,dmg);boss.hit=4;if(boss.life<=0){boss.life=0;boss.dying=1;try{gdDropRevive(boss.x,boss.y-boss.s*.3);}catch(err){}boss.atk=null;eBullets=[];eLasers=[];gameScore=parseInt(gameScore)+7000;gdCaption(FEM?'쓰러진다…! 전부 날아가!':'놈이 무너진다…! 피해라!');}return;}
        return baseDamage.apply(this,arguments);
    };
    //(조준 보조) 조준점은 손을 떼면 화면 가운데로 돌아가는데, 스테이지4 보스는 화면 여기저기를 빠르게 날아다녀서 거의 맞지 않았음
    // -> 보스전 중에는 손을 떼면 조준점이 보스를 따라가게 함 (직접 조준하면 그쪽으로)
    function s4BossE(){return mid&&!mid.dying&&mid.t>170?mid.e:(boss&&!boss.dying&&boss.phase==='fight'?boss.e:null);}
    //(전 스테이지 공통) 손을 떼면 조준은 도로 끝으로 - 보스를 자동으로 따라가지 않음 (누른 채 잡으면 잠금: stage01 updateAim)
    //(사거리 보조) 특수무기가 없을 땐 자동 기관총만 쏘는데 사거리(약 330)가 짧아 멀리 있는 보스에 닿지 않았음 -> 보스전 중엔 보스까지 닿게
    var baseGunRange=gunRange;gunRange=function(){var r=baseGunRange();try{var t=s4BossE();if(t){var ec=enemyCenter(t),mx=playerX+playerWidth*.5,my=playerY+playerHeight*.55;if(ec){var d=Math.sqrt((ec.x-mx)*(ec.x-mx)+(ec.y-my)*(ec.y-my))+60;if(d>r)r=d;}}}catch(err){}return r;};
    //(유도 보조) 보스가 작고 빨라서 곧게 날아가는 총알은 도착할 즈음엔 빗나감 -> 보스전 중엔 플레이어 총알·레일탄이 보스 쪽으로 휘어 날아감
    //(관통) 보스의 유도탄 다발이 플레이어 탄을 거의 다 막아버렸음 -> 보스전 중엔 탄이 미사일을 격추하고도 계속 날아감
    var baseHitMis=hitEnemyMissiles;hitEnemyMissiles=function(){var r=baseHitMis.apply(this,arguments);return r&&!s4BossE();};
    function s4Assist(){var t=s4BossE();if(!t)return;var ec=enemyCenter(t);if(!ec)return;
        if(typeof gunShots!=='undefined')for(var i=0;i<gunShots.length;i++){var s=gunShots[i],sp=Math.sqrt(s.vx*s.vx+s.vy*s.vy),dx=ec.x-s.x,dy=ec.y-s.y,d=Math.sqrt(dx*dx+dy*dy)||1;s.vx+=(dx/d*sp-s.vx)*.35;s.vy+=(dy/d*sp-s.vy)*.35;s.life=Math.max(s.life,Math.ceil(d/sp)+1);}
        if(typeof railShots!=="undefined"&&aimTgt===t)for(var j=0;j<railShots.length;j++){railShots[j].tx=ec.x;railShots[j].ty=ec.y;}}   /*레일탄은 보스를 잠갔을 때만 보스로 휨*/
    //개발/테스트: ?boss=s4mid 는 중간 보스(티라노), ?boss=s4final 은 최종 보스(WILD RANGER)부터
    try{var bp=new URLSearchParams(location.search).get('boss');if(bp==='s4mid'||bp==='s4final'){var wait=setInterval(function(){if(typeof status!=='undefined'&&status==2&&gameTime>60&&player_size<=140){clearInterval(wait);if(bp==='s4mid')bossStart();else midStart();}},300);}}catch(err){}
    window.__gdS4={set:function(m,b){mid=m;boss=b;},clearWin:function(){s4Win=null;},   /*(멀티) 게스트가 호스트의 보스 상태를 그대로 받음*/
        mid:function(){midStart();},boss:function(){bossStart();},bird:birdStart,dino:dinoStart,fish:fishStart,state:function(){return{mid:mid,boss:boss,win:s4Win};}};   //(개발용)
})();

