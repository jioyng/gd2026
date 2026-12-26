/* Stage 02 boss behavior. Loaded after stage01.js; Stage 01 gameplay stays in stage01.js. */
(function(){
    if(window.__gdStage02LayerLoaded)return;
    window.__gdStage02LayerLoaded=true;
    var baseFusionStart=gdFactoryFusionStart,baseFusionUpdate=gdFactoryFusionUpdate,baseFusionDamage=gdFactoryFusionDamage,baseDrawUnit=gdDrawFactoryUnit;
    var baseCentipedeUpdate=gdCentipedeUpdate,baseVictoryStart=gdVictoryStart,baseFinalBossStart=finalBossStart;
    var baseFinalBossDamage=finalBossDamage,baseFinalBossUpdate=finalBossUpdate,baseDrawFinalBoss=drawFinalBoss,baseCaption=gdCaption,baseEnemySlashHit=enemySlashHit,baseHitPlayerBy=hitPlayerBy,baseDrawEB=drawEB;
    window.__gdStage02FinalPending=false;
    var S2_FINAL_LIFE=1500,S2_FINAL_REST=28;   //스테이지02 최종 보스: 체력(처음 2800 -> 2000 -> 1500), 공격 사이 추가 휴식(프레임)

    gdFactoryFormationPoint=function(i,t,W,H){var f=foeShip;if(f&&f.factoryFusion&&f.mode==='split'&&f.__gdSplitTargets&&f.__gdSplitTargets[i])return f.__gdSplitTargets[i];var lane=[-.30,-.18,-.06,.06,.18,.30][i],row=[.015,.105,-.005,.105,.005,.10][i];return{x:W*(.5+lane)+Math.sin(t*.025+i*1.7)*W*.012,y:H*(.205+row)+Math.sin(t*.035+i)*H*.009};};
    gdFactoryRoamTargets=function(f,W,H,poses){f.robots=[];for(var i=0;i<GD_FUSION_UNITS;i++){var p=poses&&poses[i]?poses[i]:gdFactoryFormationPoint(i,f.t,W,H),depth=.10+Math.random()*.34;f.robots.push({x:p.x,y:p.y,tx:W*(.08+Math.random()*.84),ty:H*depth,move:14+Math.random()*26,depth:depth});}};
    gdFactoryRandomShields=function(f){f.shieldPatterns=[];f.shields=[];f.shieldHitByUnit=[];for(var i=0;i<GD_FUSION_UNITS;i++){f.shieldPatterns[i]={offset:0,period:1,on:0};f.shields[i]=false;f.shieldHitByUnit[i]=0;}};
    var redDashCache=[];
    function getRedDashSprite(im){for(var k=0;k<redDashCache.length;k++)if(redDashCache[k].source===im)return redDashCache[k].image;var w=im.naturalWidth||im.width,h=im.naturalHeight||im.height,cv=document.createElement('canvas');cv.width=w;cv.height=h;var cx=cv.getContext('2d');cx.drawImage(im,0,0,w,h);try{var pixels=cx.getImageData(0,0,w,h),d=pixels.data;for(var p=0;p<d.length;p+=4){var r=d[p],g=d[p+1],b=d[p+2],x=(p/4)%w,y=((p/4)/w)|0,hi=Math.max(r,g,b),lo=Math.min(r,g,b),lum=.30*r+.59*g+.11*b;if(d[p+3]>0&&b>r+3&&b>g*.92&&b-g>0&&hi-lo>18){d[p]=Math.min(255,Math.max(r,lum*1.5+30));d[p+1]=Math.min(g,lum*.12);d[p+2]=Math.min(b,lum*.10);}if(y>h*.68&&hi-lo<85&&lum>5&&((x<w*.33||x>w*.67)||(y>h*.78&&(x<w*.46||x>w*.54))))d[p+3]=0;}cx.putImageData(pixels,0,0);}catch(e){return im;}redDashCache.push({source:im,image:cv});return cv;}
    function prewarmDashTints(){var im=factoryBossSprites&&factoryBossSprites[1];if(im&&(im.width||im.naturalWidth))getRedDashSprite(im);else setTimeout(scheduleDashTintWarmup,350);}
    function scheduleDashTintWarmup(){if(window.requestIdleCallback)window.requestIdleCallback(prewarmDashTints,{timeout:1800});else setTimeout(prewarmDashTints,180);}
    scheduleDashTintWarmup();
    function getStage02DashArt(){if(factoryBossSprites&&factoryBossSprites[1]&&(factoryBossSprites[1].width||factoryBossSprites[1].naturalWidth))return factoryBossSprites[1];var raw=factoryBossImages&&factoryBossImages[1];if(raw&&raw.complete&&(raw.naturalWidth||raw.width)){factoryBossSprites[1]=gdKeyBossBackdrop(raw);return factoryBossSprites[1];}return null;}
    gdDrawFactoryShield=function(){};
    gdDrawFactoryCurrent=function(c,a,b,t,strength){if(!a||!b)return;var dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy),steps=5;c.save();c.globalCompositeOperation='lighter';c.globalAlpha=strength==null?.8:strength;c.shadowColor='#8df5ff';c.shadowBlur=4;c.strokeStyle='rgba(114,232,255,.92)';c.lineWidth=2;c.beginPath();c.moveTo(a.x,a.y);for(var i=1;i<steps;i++){var q=i/steps,side=(i%2?1:-1)*Math.sin(t*.21+i*2.3)*Math.min(10,len*.05);c.lineTo(a.x+dx*q-Math.sin(Math.atan2(dy,dx))*side,a.y+dy*q+Math.cos(Math.atan2(dy,dx))*side);}c.lineTo(b.x,b.y);c.stroke();c.strokeStyle='rgba(244,255,255,.82)';c.lineWidth=1;c.stroke();c.restore();};
    gdDrawFactoryUnit=function(c,x,y,h,t,angle,alpha,flash){var f=foeShip,idx=0,dir=1;if(f&&f.factoryFusion&&f.mode==='centipede'){h*=.90;return baseDrawUnit(c,x,y,h,t,angle,alpha,false);}if(f&&f.factoryFusion&&(f.mode==='robots'||f.mode==='split')&&f.robots){for(var i=0;i<f.robots.length;i++){var p=f.robotPoses&&f.robotPoses[i];if(p&&Math.abs(p.x-x)<1&&Math.abs(p.y-y)<1){idx=i;break;}}dir=x>theCanvas.clientWidth*.5?-1:1;h*=f.mode==='robots'?.70:.66;if(f.mode==='robots'&&f.dash&&f.dash.i===idx){var im=getStage02DashArt();if(im){im=getRedDashSprite(im);var ih=im.height||im.naturalHeight,iw=im.width||im.naturalWidth,w=h*iw/ih;c.save();c.globalAlpha=alpha==null?1:alpha;c.translate(x,y);c.scale(dir,1);gdDrawSized(c,im,-w/2,-h/2,w,h);if(f.dash.t>=9&&f.dash.t<=25){c.globalCompositeOperation='lighter';c.strokeStyle='rgba(221,225,229,.98)';c.lineWidth=Math.max(3,h*.055);c.shadowColor='#bbc1c7';c.shadowBlur=3;for(var blade=-1;blade<=1;blade++){var spin=f.dash.t*.42+blade*2.1;c.beginPath();c.arc(0,-h*.06,h*(.55+Math.abs(blade)*.1),spin,spin+1.45);c.stroke();}}c.restore();return;}}c.save();c.globalAlpha=alpha==null?1:alpha;c.translate(x,y);c.scale(dir,1);baseDrawUnit(c,0,0,h,t,0,alpha,false);c.restore();return;}if(f&&f.factoryFusion&&f.mode==='merge'){var fold=Math.max(0,1-Math.abs(f.modeTime-14)/14);h*=1-.38*fold;angle+=Math.sin(f.modeTime*.3+x)*.12*fold;}return baseDrawUnit(c,x,y,h,t,angle,alpha,false);};
    drawEB=function(c,b){if(b&&b._stage02Shell){var sz=10+Math.min(14,(b.t||0)*.12);c.save();c.globalCompositeOperation='lighter';c.translate(b.x,b.y);c.rotate(b.a);c.drawImage(bulletSprite('255,120,40'),-sz*1.6,-sz*1.6,sz*3.2,sz*3.2);c.fillStyle='rgba(255,170,80,.35)';c.beginPath();c.ellipse(-sz*1.2,0,sz*1.4,sz*.35,0,0,Math.PI*2);c.fill();c.fillStyle='#fff0c8';c.beginPath();c.ellipse(0,0,sz*.55,sz*.38,0,0,Math.PI*2);c.fill();c.restore();return;}
        if(b&&b._stage02SilverScythe){var size=b._size||18;c.globalCompositeOperation='lighter';c.save();c.translate(b.x,b.y);c.rotate(b.a+b.t*.24);c.shadowColor='#e0e3e6';c.shadowBlur=3;c.fillStyle='#737a80';c.beginPath();c.moveTo(-size*1.8,-size*.75);c.quadraticCurveTo(-size*.25,-size*1.25,size*1.9,-size*.45);c.lineTo(size*1.55,size*.05);c.quadraticCurveTo(-size*.15,-size*.55,-size*1.45,size*.9);c.closePath();c.fill();c.strokeStyle='#dfe3e6';c.lineWidth=Math.max(2,size*.2);c.stroke();c.strokeStyle='rgba(255,255,255,.98)';c.lineWidth=Math.max(1.5,size*.08);c.beginPath();c.moveTo(-size*1.4,size*.68);c.quadraticCurveTo(-size*.1,-size*.6,size*1.65,-size*.3);c.stroke();c.restore();return;}return baseDrawEB(c,b);};
    hitPlayerBy=function(owner){var f=foeShip;if(f&&f.factoryFusion&&f.mode==='robots'&&f.dash&&f.dash.t>=16&&f.dash.t<=27){if(gameTime-lastSlash<24){gdClash(f.e);f.dash=null;return;}var before=player_life;baseHitPlayerBy(owner);if(player_life<before&&player_life>0){player_life=Math.max(0,player_life-1);gdPowerDown();popText.push({x:playerCenter().x,y:playerCenter().y-84,text:'SCYTHE HIT · HEAVY DAMAGE',t:0,col:'#ff8585'});}return;}return baseHitPlayerBy(owner);};
    function clearStage02Minions(){if(!enemy_array)return;for(var z=0;z<enemy_array.length;z++){var q=enemy_array[z];if(q&&q.enemyy!=null&&q.enemy_type>0&&(!foeShip||q!==foeShip.e)&&(!finalBoss||q!==finalBoss.e)){q.enemyy=null;if(q.gdRect)q.gdRect=null;}}}
    gdFactoryFusionDamage=function(dmg){var f=foeShip;if(f&&f.factoryFusion&&!f.dying){if(f.__gdLastLife!=null)f.life=Math.min(f.life,f.__gdLastLife);if(f.mode==='robots'){f.destroyed=[];for(var i=0;i<GD_FUSION_UNITS;i++){f.destroyed[i]=false;f.unitHp[i]=1000000000;}f.permanentSplit=false;}var finalRobotPhase=f.mode==='robots'&&f.life<=f.maxLife*.08;if(!finalRobotPhase){var safeHit=(f.life-1)/1.35;if(safeHit<=0)return;dmg=Math.max(.5,Math.min(dmg,safeHit));}baseFusionDamage(dmg);if(foeShip===f){f.__gdLastLife=Math.min(f.__gdLastLife==null?f.life:f.__gdLastLife,f.life);if(!f.dying&&f.mode==='robots'){f.destroyed=[];for(var j=0;j<GD_FUSION_UNITS;j++){f.destroyed[j]=false;f.unitHp[j]=1000000000;}}}return;}return baseFusionDamage(dmg);};
    // ===== 묵직한 대폭발 효과 (스테이지1 최종 보스 격파처럼): 커지는 불덩이 + 하얀 섬광 + 충격파 + 장갑 파편 + 검은 연기 =====
    // (예전: 가는 불꽃 선(burst)을 사방에 많이 뿌려 폭죽처럼 보였음)
    var s2Fx={fire:[],bits:[],smoke:[],rings:[],flash:0,flashX:0,flashY:0};
    function s2Fireball(x,y,r,life,delay){s2Fx.fire.push({x:x,y:y,r:r,life:life||46,t:-(delay||0)});}
    function s2Debris(x,y,n,size){for(var i=0;i<n;i++)s2Fx.bits.push({x:x,y:y,vx:(Math.random()-.5)*24,vy:(Math.random()-.75)*20,r:Math.random()*6,vr:(Math.random()-.5)*.35,s:size*(.5+Math.random()),red:Math.random()<.65,t:0});}
    function s2Ring(x,y,max,w){s2Fx.rings.push({x:x,y:y,max:max,w:w,t:0});}
    function s2Flash(x,y,a){s2Fx.flash=Math.max(s2Fx.flash,a);s2Fx.flashX=x;s2Fx.flashY=y;}
    function s2Boom(x,y,size,big){   //size: 폭발 크기(px)
        s2Fireball(x,y,size,big?70:44);s2Fireball(x+(Math.random()-.5)*size*.5,y+(Math.random()-.5)*size*.4,size*.6,big?56:36,4);
        s2Ring(x,y,size*(big?4.2:2.4),big?22:10);s2Debris(x,y,big?18:6,size*(big?.10:.08));
        for(var k=0;k<(big?6:2);k++)s2Fx.smoke.push({x:x+(Math.random()-.5)*size*.6,y:y+(Math.random()-.5)*size*.4,r:size*(.35+Math.random()*.3),t:-(8+Math.random()*14),life:90+Math.random()*50});
        if(big)s2Flash(x,y,1);
        burst(x,y,'255,210,140',big?24:8);   //(불꽃 선은 조금만)
        camKick=Math.max(camKick||0,big?1.6:.7);shakeUntil=Math.max(shakeUntil||0,gameTime+(big?42:14));
        try{explosion_sound.currentTime=0;explosion_sound.play();}catch(e){}if(big){try{crash02_sound.currentTime=0;crash02_sound.play();}catch(e){}try{gdVibrate(big?500:120);}catch(e){}}
    }
    function s2FxDraw(){
        var F=s2Fx;if(!F.fire.length&&!F.bits.length&&!F.smoke.length&&!F.rings.length&&F.flash<=0)return;
        var c=Context,W=theCanvas.clientWidth,H=theCanvas.clientHeight,i;c.save();
        //검은 연기 (불덩이 뒤에서 천천히 커지며 올라감)
        for(i=F.smoke.length-1;i>=0;i--){var m=F.smoke[i];m.t++;if(m.t<0)continue;var mk=m.t/m.life;if(mk>=1){F.smoke.splice(i,1);continue;}m.y-=.6;var mr=m.r*(1+mk*1.4);c.globalAlpha=.42*(1-mk)*Math.min(1,m.t/10);c.drawImage(s2SmokeSprite(),m.x-mr,m.y-mr,mr*2,mr*2);}
        c.globalAlpha=1;c.globalCompositeOperation='lighter';
        //불덩이: 빠르게 부풀었다가(바깥 주황 -> 붉은 -> 하얀 심) 천천히 꺼짐
        for(i=F.fire.length-1;i>=0;i--){var f=F.fire[i];f.t++;if(f.t<0)continue;var k=f.t/f.life;if(k>=1){F.fire.splice(i,1);continue;}
            var grow=1-Math.pow(1-Math.min(1,f.t/12),3),R=f.r*(.35+.75*grow+.25*k),fade=k<.3?1:Math.max(0,1-(k-.3)/.7);
            c.globalAlpha=fade;c.drawImage(bulletSprite('255,110,40'),f.x-R*1.5,f.y-R*1.5,R*3,R*3);c.drawImage(bulletSprite('255,60,35'),f.x-R,f.y-R,R*2,R*2);
            c.globalAlpha=fade*Math.max(0,1-k*1.4);c.drawImage(bulletSprite('255,235,180'),f.x-R*.6,f.y-R*.6,R*1.2,R*1.2);}
        //충격파 고리 (원근감 있게 납작한 타원)
        c.globalAlpha=1;for(i=F.rings.length-1;i>=0;i--){var r=F.rings[i];r.t++;var q=Math.min(1,r.t/26),rad=r.max*(1-Math.pow(1-q,2.2));if(q>=1){F.rings.splice(i,1);continue;}c.strokeStyle='rgba(255,215,150,'+(.8*(1-q))+')';c.lineWidth=r.w*(1-q)+1;c.beginPath();c.ellipse(r.x,r.y,rad,rad*.55,0,0,Math.PI*2);c.stroke();}
        c.restore();
        //진홍 장갑 파편 (불붙은 채 날아가 떨어짐)
        for(i=F.bits.length-1;i>=0;i--){var bt=F.bits[i];bt.t++;bt.x+=bt.vx;bt.y+=bt.vy;bt.vx*=.97;bt.vy=bt.vy*.97+.22;bt.r+=bt.vr;if(bt.t>110||bt.y>H+60){F.bits.splice(i,1);continue;}
            var bf=Math.max(0,1-bt.t/110);c.save();c.translate(bt.x,bt.y);c.rotate(bt.r);c.globalAlpha=Math.min(1,bf*1.5);c.fillStyle=bt.red?'#b01c22':'#3a3d48';c.beginPath();c.moveTo(-bt.s,-bt.s*.5);c.lineTo(bt.s*1.2,-bt.s*.2);c.lineTo(bt.s*.6,bt.s*.6);c.lineTo(-bt.s*.8,bt.s*.4);c.closePath();c.fill();
            c.globalCompositeOperation='lighter';c.globalAlpha=.75*bf;c.drawImage(bulletSprite('255,140,60'),-bt.s*1.4,-bt.s*1.4,bt.s*2.8,bt.s*2.8);c.restore();}
        //하얀 섬광 (폭발 지점에서 화면 전체로 번짐)
        if(F.flash>0){c.save();c.globalCompositeOperation='lighter';var g=c.createRadialGradient(F.flashX,F.flashY,0,F.flashX,F.flashY,Math.max(W,H)*1.1);g.addColorStop(0,'rgba(255,252,240,'+(.95*F.flash)+')');g.addColorStop(.45,'rgba(255,200,140,'+(.6*F.flash)+')');g.addColorStop(1,'rgba(255,120,60,'+(.25*F.flash)+')');c.fillStyle=g;c.fillRect(0,0,W,H);c.restore();F.flash=Math.max(0,F.flash-.045);}
    }
    var smokeSprite=null;function s2SmokeSprite(){if(smokeSprite)return smokeSprite;var cv=document.createElement('canvas');cv.width=cv.height=64;var x=cv.getContext('2d'),g=x.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,'rgba(30,26,24,1)');g.addColorStop(.6,'rgba(36,32,30,.6)');g.addColorStop(1,'rgba(40,36,34,0)');x.fillStyle=g;x.fillRect(0,0,64,64);smokeSprite=cv;return cv;}
    var baseFinalBlastUpdate=gdFinalBlastUpdate;
    gdFinalBlastUpdate=function(){var r=baseFinalBlastUpdate.apply(this,arguments);if(status==2)s2FxDraw();else{s2Fx.fire=[];s2Fx.bits=[];s2Fx.smoke=[];s2Fx.rings=[];s2Fx.flash=0;}return r;};
    //보스가 죽는 동안 원래 코드가 뿌리는 불꽃 선은 1/4 로 줄임 (폭죽 느낌 방지)
    function withQuietBurst(fn){var ob=burst;burst=function(x,y,rgb,n){return ob(x,y,rgb,Math.ceil(n*.25));};try{return fn();}finally{burst=ob;}}
    window.__gdBoomTest=function(x,y,s,big){s2Boom(x,y,s,big);};   //(개발용)
    window.GDFx={boom:s2Boom,fireball:s2Fireball,ring:s2Ring,flash:s2Flash,debris:s2Debris,quietBurst:withQuietBurst,dropCapsule:function(x,y){s2DropCapsule(x,y);}};   //스테이지 03 에서도 같은 대폭발 효과 사용
    // 최종 보스 격파: 첫 대폭발(섬광) -> 몸 곳곳 연쇄 폭발 -> 마지막 초대형 폭발
    function stage02FinalDeathFx(b){
        var dy=Math.floor(b.dying),W=theCanvas.clientWidth,H=theCanvas.clientHeight,cx=b.x,cy=b.y-b.s*.35;
        if(b.__gdFxAt===dy)return;b.__gdFxAt=dy;
        if(dy===1||dy===2){if(b.__gdFirstBoom)return;b.__gdFirstBoom=true;eBullets=[];eLasers=[];s2Boom(cx,cy,b.s*1.3,true);}
        if(dy>4&&dy<66&&dy%11===0)s2Boom(cx+(Math.random()-.5)*b.s*1.1,cy+(Math.random()-.5)*b.s*1.2,b.s*(.55+Math.random()*.25),false);
        if(dy===70){s2Boom(cx,cy,Math.max(W,H)*.32,true);for(var k=0;k<5;k++){var a=k/5*Math.PI*2;s2Fireball(cx+Math.cos(a)*b.s*.9,cy+Math.sin(a)*b.s*.7,b.s*.8,60,3+k*3);}s2Ring(cx,cy,Math.max(W,H)*1.1,26);}
    }
    // 스테이지 02 시작 직후 적이 바로 나오도록 첫 등장 시간을 앞당김 (출격 연출이 끝나면 곧 전투)
    var baseMinorSpawner=gdMinorSpawner,s2LastTime=-1,s2Primed=false,nextCrawler=0;
    gdMinorSpawner=function(){
        if(gdStage>=2&&status==2){if(gameTime<s2LastTime){s2Primed=false;nextCrawler=0;nextCrane=0;nextSwarm=0;}s2LastTime=gameTime;
            if(!s2Primed&&gameTime<200){s2Primed=true;nextTank=gameTime+25;nextMinor=gameTime+35;nextJetWave=gameTime+90;nextSentry=gameTime+110;}
            //파이프 크롤러: 가끔(약 9~15초마다) 좌우 배관을 타고 다가오며 캐논포 사격, 동시에 최대 2대
            if(!nextCrawler)nextCrawler=gameTime+260+Math.floor(Math.random()*120);
            if(gdStage===2&&gameTime>=nextCrawler&&player_size<=140&&!foeShip&&!finalBoss&&!gdFinalStage){
                nextCrawler=gameTime+360+Math.floor(Math.random()*240);
                var alive=enemy_array.filter(function(q){return q&&q.enemy_type==15&&q.enemyy!=null;});
                if(alive.length<2){var side=alive.length&&alive[0].gdCrawler?-alive[0].gdCrawler.side:(Math.random()<.5?-1:1);pipeCrawlerStart(side);}
            }
            var calm=gdStage===2&&player_size<=140&&!foeShip&&!finalBoss&&!gdFinalStage;   //(크롤러·크레인·드론 편대는 스테이지 02 전용)
            //크레인 집게: 약 12~18초마다 천장에서 내려와 원형 탄을 뿌리고 다시 올라감 (동시에 1대)
            if(!nextCrane)nextCrane=gameTime+520+Math.floor(Math.random()*160);
            if(gameTime>=nextCrane&&calm){nextCrane=gameTime+600+Math.floor(Math.random()*300);if(!enemy_array.some(function(q){return q&&q.enemy_type==16&&q.enemyy!=null;}))craneStart();}
            //드론 편대: 약 35~45초마다 경보와 함께 작은 드론 4~5대가 한꺼번에 몰려옴
            if(!nextSwarm)nextSwarm=gameTime+1500+Math.floor(Math.random()*300);
            if(gameTime>=nextSwarm&&calm){nextSwarm=gameTime+1750+Math.floor(Math.random()*500);droneSwarmStart();}
        }
        return baseMinorSpawner.apply(this,arguments);
    };
    var nextCrane=0,nextSwarm=0;
    //격파 보상: 그 자리에서 강화 캡슐(G 기관총 / S 검 / E 총)이 떨어짐
    function s2DropCapsule(x,y){
        if(typeof capsules==='undefined')return;var W=theCanvas.clientWidth,H=theCanvas.clientHeight,r=Math.random();
        var type=gdNextCapType();if(!type)return;var tx=Math.max(W*.15,Math.min(W*.85,x)),ty=Math.max(y+H*.1,H*.56),t0=150,e=Math.pow(t0/260,2);
        capsules.push({x:(x-tx*e)/(1-e),y:(y-ty*e)/(1-e),tx:tx,ty:ty,t:t0,type:type});   //(캡슐은 시간에 따라 x,y -> tx,ty 로 움직이므로, 지금 위치가 격파 지점이 되도록 시작점을 역산)
    }
    // ===== 크레인 집게 (enemy_type 16) =====
    function craneStart(){
        var e=foeMakeEnemy(16);if(!e)return;var W=theCanvas.clientWidth,H=theCanvas.clientHeight,pc=playerCenter();
        var cr={t:0,phase:'warn',x:Math.max(W*.18,Math.min(W*.82,pc.x+(Math.random()-.5)*W*.3)),y:-H*.15,ty:H*(.30+Math.random()*.10),life:5,open:0,hold:0,spin:Math.random()*6};
        e.gdCrane=cr;e.gdSentry=cr;   //피해 처리는 기존 잡몹 방식(minorDamage)
        e.enemyx=0;e.enemyy=0;e.enemyw=10;e.enemyh=10;e.enemy_life=cr.life;
        try{alam_sound.currentTime=0;alam_sound.play();setTimeout(function(){try{alam_sound.pause();}catch(e2){}},500);}catch(err){}
    }
    function craneUpdate(e){
        var cr=e.gdCrane;if(!cr||e.enemyy==null){e.gdRect=null;return;}
        var W=theCanvas.clientWidth,H=theCanvas.clientHeight,c=Context,pc=playerCenter(),s=Math.min(W*.13,H*.075);cr.t++;
        if(cr.phase==='warn'){if(cr.t>=40){cr.phase='down';cr.t=0;}}
        else if(cr.phase==='down'){var k=Math.min(1,cr.t/70);cr.y=-H*.15+(cr.ty+H*.15)*(1-Math.pow(1-k,3));if(k>=1){cr.phase='hold';cr.t=0;}}
        else if(cr.phase==='hold'){
            cr.x+=(Math.max(W*.15,Math.min(W*.85,pc.x))-cr.x)*.008;   //플레이어 쪽으로 천천히 따라감
            var fireAt=[34,100],lvl=gdLevel();
            cr.open=Math.max(0,Math.min(1,1-Math.min.apply(null,fireAt.map(function(f){return Math.abs(cr.t-f);}))/18));   //쏘기 전후로 집게가 벌어짐
            if(fireAt.indexOf(cr.t)>=0){var n=lvl>=2?12:10,off=cr.t*.07;for(var i=0;i<n;i++)eShoot(e,cr.x,cr.y+s*.35,off+i*Math.PI*2/n,2.7+lvl*.15,'spread');gdEnemySfx('spread');camKick=Math.max(camKick||0,.12);}
            if(cr.t>=150){cr.phase='up';cr.t=0;}
        }else{var u=Math.min(1,cr.t/60);cr.y=cr.ty-(cr.ty+H*.2)*u*u;cr.open=Math.max(0,cr.open-.05);if(u>=1){e.enemyy=null;e.gdRect=null;e.gdSentry=null;e.gdCrane=null;return;}}
        drawCrane(c,cr,s,W,H);
        if(cr.phase==='warn'||cr.y<s*.2){e.gdRect=null;e.enemyx=-9999;e.enemyy=-9999;e.enemyw=1;e.enemyh=1;return;}   //(화면 위에 있을 땐 못 맞춤)
        e.gdRect={x:cr.x-s*.55,y:cr.y-s*.55,w:s*1.1,h:s*1.1};e.enemyx=e.gdRect.x;e.enemyy=e.gdRect.y;e.enemyw=e.gdRect.w;e.enemyh=e.gdRect.h;e.enemy_life=cr.life;
    }
    function drawCrane(c,cr,s,W,H){
        var x=cr.x,y=cr.y,blink=Math.floor(gameTime/6)%2===0;
        c.save();
        if(cr.phase==='warn'||cr.phase==='down'){   //위쪽 가장자리 경고 표시 (어디로 내려오는지)
            c.globalAlpha=blink?.95:.45;c.fillStyle='#ff4a3a';c.beginPath();c.moveTo(x-s*.28,8);c.lineTo(x+s*.28,8);c.lineTo(x,8+s*.32);c.closePath();c.fill();c.globalAlpha=1;
        }
        if(y>-s){
            //케이블 (두 줄 + 반사광)
            c.strokeStyle='#1b2023';c.lineWidth=Math.max(3,s*.07);c.beginPath();c.moveTo(x-s*.08,-10);c.lineTo(x-s*.08,y-s*.4);c.moveTo(x+s*.08,-10);c.lineTo(x+s*.08,y-s*.4);c.stroke();
            c.strokeStyle='rgba(200,190,160,.45)';c.lineWidth=1;c.beginPath();c.moveTo(x-s*.1,-10);c.lineTo(x-s*.1,y-s*.4);c.stroke();
            c.translate(x,y);
            //집게 세 갈래: 벌어졌다 오므라듦
            var ang=.25+cr.open*.55;c.lineCap='round';
            for(var k=-1;k<=1;k++){var a=Math.PI/2-k*ang,len=s*(k?.62:.5);
                c.strokeStyle='#2a3033';c.lineWidth=s*.16;c.beginPath();c.moveTo(k*s*.18,s*.1);c.quadraticCurveTo(k*s*.18+Math.cos(a)*len*.6+k*s*.12,s*.1+Math.sin(a)*len*.6,k*s*.18+Math.cos(a)*len,s*.1+Math.sin(a)*len);c.stroke();
                c.strokeStyle='#ffae3d';c.lineWidth=s*.05;c.beginPath();c.moveTo(k*s*.18+Math.cos(a)*len*.75,s*.1+Math.sin(a)*len*.75);c.lineTo(k*s*.18+Math.cos(a)*len,s*.1+Math.sin(a)*len);c.stroke();}
            //몸통 + 노랑/검정 경고 띠 + 붉은 눈
            var g=c.createLinearGradient(0,-s*.45,0,s*.15);g.addColorStop(0,'#a3aca8');g.addColorStop(.5,'#5d6866');g.addColorStop(1,'#262d30');c.fillStyle=g;
            c.beginPath();c.moveTo(-s*.42,s*.15);c.lineTo(-s*.36,-s*.4);c.lineTo(s*.36,-s*.4);c.lineTo(s*.42,s*.15);c.closePath();c.fill();
            c.strokeStyle='rgba(220,205,160,.6)';c.lineWidth=Math.max(1,s*.025);c.stroke();
            c.save();c.beginPath();c.rect(-s*.4,-s*.12,s*.8,s*.1);c.clip();c.fillStyle='#1a1a1a';c.fillRect(-s*.4,-s*.12,s*.8,s*.1);c.fillStyle='#ffc23d';for(var st=-4;st<4;st++){c.beginPath();c.moveTo(st*s*.12,-s*.02);c.lineTo(st*s*.12+s*.06,-s*.02);c.lineTo(st*s*.12+s*.12,-s*.12);c.lineTo(st*s*.12+s*.06,-s*.12);c.closePath();c.fill();}c.restore();
            c.globalCompositeOperation='lighter';var charging=cr.open>.2;
            c.drawImage(bulletSprite(charging?'255,235,150':'255,60,45'),-s*.14,-s*.34,s*.28,s*.28);
            if(charging)c.drawImage(bulletSprite('255,140,60'),-s*.3*cr.open,s*.2-s*.3*cr.open,s*.6*cr.open,s*.6*cr.open);   //집게 안쪽 충전 빛
        }
        c.restore();
    }
    //드론 편대: 소실점에서 작은 드론(기존 잡몹 12번)이 V자로 줄지어 나옴
    function droneSwarmStart(){
        var W=theCanvas.clientWidth,H=theCanvas.clientHeight,home=aimHome(),n=gdLevel()>=2?5:4;
        gdCaption(FEM?'드론 편대가 몰려와! 한꺼번에 쓸어버려!':'드론 편대 접근! 한꺼번에 정리한다!');
        popText.push({x:W*.5,y:H*.2,text:'WARNING · DRONE SQUADRON',t:0,col:'#ffb35c'});
        for(var i=0;i<n;i++){var e=foeMakeEnemy(12);if(!e)break;var lane=(i-(n-1)/2)/((n-1)/2||1);
            e.gdMini={t:0,sx:home.x+lane*W*.05,tx:W*(.5+lane*.34),ty:H*(.30+Math.abs(lane)*.09),life:1,nextShot:120+Math.floor(Math.random()*70),wob:i*1.3,side:lane<0?-1:1};
            e.enemyx=home.x;e.enemyy=home.y;e.enemyw=20;e.enemyh=20;e.enemy_life=1;}
        try{alam_sound.currentTime=0;alam_sound.play();setTimeout(function(){try{alam_sound.pause();}catch(e2){}},700);}catch(err){}
    }
    window.__gdSpawnCrane=function(){craneStart();};window.__gdSpawnSwarm=function(){droneSwarmStart();};   //(개발용) 콘솔에서 소환
    // ===== 파이프 크롤러 (enemy_type 15) =====
    var CRAWL_Z0=22,CRAWL_Z1=1.25;
    function pipeCrawlerStart(side){
        var e=foeMakeEnemy(15);if(!e)return;
        var cr={t:0,side:side,life:6,dur:520+Math.floor(Math.random()*120),nextShot:70+Math.floor(Math.random()*40),burst:0,flash:0,recoil:0,pause:0,prog:0};
        e.gdCrawler=cr;e.gdSentry=cr;   //피해 처리는 기존 잡몹 방식(minorDamage)을 그대로 사용
        e.enemyx=0;e.enemyy=0;e.enemyw=10;e.enemyh=10;e.enemy_life=cr.life;
    }
    //배경(카메라 이동/확대가 걸린 좌표)에서 배관 위 한 점 -> 적을 그리는 좌표로 변환
    function crawlerProject(side,z,h){var v=window.__gdFactoryView;if(!v)return null;var px=side*1.5,py=.2+h,x=v.vx+px/z*v.f,y=v.vy+(2.2-py)/z*v.f,s=v.f*.62/z;
        if(v.m&&Context.getTransform){try{var rel=Context.getTransform().inverse().multiply(v.m),q=rel.transformPoint({x:x,y:y});return{x:q.x,y:q.y,s:s*Math.sqrt(rel.a*rel.a+rel.b*rel.b)};}catch(err){}}
        return{x:x,y:y,s:s};}
    function pipeCrawlerUpdate(e){
        var cr=e.gdCrawler;if(!cr||e.enemyy==null){e.gdRect=null;return;}
        var c=Context,pc=playerCenter();cr.t++;
        if(cr.pause>0)cr.pause--;else cr.prog+=1/cr.dur;   //쏠 때 잠깐 멈춤
        if(cr.prog>=1){e.enemyy=null;e.gdRect=null;e.gdSentry=null;e.gdCrawler=null;return;}
        var z=1/(1/CRAWL_Z0+(1/CRAWL_Z1-1/CRAWL_Z0)*cr.prog),bob=Math.abs(Math.sin(cr.t*.35))*.025,p=crawlerProject(cr.side,z,.12+bob);if(!p){e.gdRect=null;return;}
        var x=p.x,y=p.y,s=p.s,muzzleY=y-s*.42,ang=angTo(x,muzzleY,pc.x,pc.y);
        //캐논포: 멈춰서 2~3연발 (너무 가까우면 안 쏨)
        if(cr.t>=cr.nextShot&&z>1.7&&z<15&&cr.burst<=0){cr.burst=gdLevel()>=2?3:2;cr.pause=30;cr.nextShot=cr.t+105+Math.floor(Math.random()*55);}
        if(cr.burst>0&&cr.t%9===0){cr.burst--;var mx=x+Math.cos(ang)*s*.74,my=muzzleY+Math.sin(ang)*s*.74;eShoot(e,mx,my,ang+(Math.random()-.5)*.08,3.6+gdLevel()*.3,'aim');var nb=eBullets[eBullets.length-1];if(nb&&nb.owner===e)nb._stage02Shell=true;gdEnemySfx('aim');cr.flash=6;cr.recoil=1;burst(mx,my,'255,200,120',6);}
        if(cr.flash>0)cr.flash--;cr.recoil*=.8;
        drawPipeCrawler(c,x,y,s,cr,ang);
        e.gdRect={x:x-s*.55,y:y-s*.7,w:s*1.1,h:s*.85};e.enemyx=e.gdRect.x;e.enemyy=e.gdRect.y;e.enemyw=e.gdRect.w;e.enemyh=e.gdRect.h;e.enemy_life=cr.life;
    }
    function drawPipeCrawler(c,x,y,s,cr,ang){
        c.save();c.translate(x,y);var face=cr.side>0?-1:1;   //배관 바깥쪽에서 도로 쪽을 봄
        //배관을 움켜쥔 바퀴/집게
        c.fillStyle='#14181b';for(var w=-1;w<=1;w+=2){c.beginPath();c.ellipse(w*s*.34,s*.02,s*.15,s*.12,0,0,Math.PI*2);c.fill();c.strokeStyle='rgba(255,180,80,.7)';c.lineWidth=Math.max(1,s*.025);c.beginPath();c.arc(w*s*.34,s*.02,s*.09,cr.t*.3,cr.t*.3+4);c.stroke();}
        //차체
        var g=c.createLinearGradient(0,-s*.55,0,0);g.addColorStop(0,'#9aa39f');g.addColorStop(.45,'#5d6866');g.addColorStop(1,'#2a3133');c.fillStyle=g;
        c.beginPath();c.moveTo(-s*.5,-s*.05);c.lineTo(-s*.42,-s*.42);c.lineTo(-s*.12,-s*.56);c.lineTo(s*.2,-s*.56);c.lineTo(s*.46,-s*.38);c.lineTo(s*.52,-s*.05);c.closePath();c.fill();
        c.strokeStyle='rgba(205,190,150,.55)';c.lineWidth=Math.max(1,s*.02);c.stroke();
        c.fillStyle='#ffae3d';for(var st=0;st<4;st++){c.save();c.beginPath();c.rect(-s*.44,-s*.17,s*.9,s*.07);c.clip();c.fillRect(-s*.44+st*s*.26,-s*.17,s*.12,s*.07);c.restore();}   //노란 경고 띠
        //포탑 + 캐논 포신(플레이어 조준, 쏘면 뒤로 밀림)
        c.fillStyle='rgba(255,60,40,'+(.55+.35*Math.sin(cr.t*.2))+')';c.beginPath();c.arc(-face*s*.18,-s*.3,s*.06,0,Math.PI*2);c.fill();   //붉은 동력 코어
        c.save();c.translate(0,-s*.42);c.fillStyle='#454e50';c.beginPath();c.ellipse(0,0,s*.24,s*.16,0,0,Math.PI*2);c.fill();c.strokeStyle='rgba(230,220,190,.6)';c.lineWidth=Math.max(1,s*.02);c.stroke();
        c.rotate(ang);var back=cr.recoil*s*.14;var bg=c.createLinearGradient(0,-s*.08,0,s*.08);bg.addColorStop(0,'#b5bcbb');bg.addColorStop(.5,'#6d7677');bg.addColorStop(1,'#2e3537');c.fillStyle=bg;c.fillRect(-back,-s*.08,s*.7,s*.16);   //굵은 캐논 포신
        c.fillStyle='#1a1e20';c.fillRect(s*.58-back,-s*.11,s*.16,s*.22);c.fillStyle='rgba(255,150,60,'+(cr.burst>0||cr.pause>0?.95:.55)+')';c.fillRect(s*.71-back,-s*.06,s*.04,s*.12);   //포구(쏠 때 달아오름)
        if(cr.flash>0){c.globalCompositeOperation='lighter';c.drawImage(bulletSprite('255,210,140'),s*.55-s*.25,-s*.25,s*.5,s*.5);}
        c.restore();
        c.globalCompositeOperation='lighter';c.drawImage(bulletSprite(cr.burst>0||cr.pause>0?'255,240,160':'255,70,50'),face*s*.25-s*.07,-s*.36,s*.14,s*.14);   //센서 눈
        if(cr.t%6<3){c.drawImage(bulletSprite('255,150,60'),-face*s*.5-s*.1,-s*.2,s*.2,s*.2);}   //뒤쪽 추진 불꽃
        c.restore();
    }
    window.__gdSpawnCrawler=function(side){pipeCrawlerStart(side||1);};   //(개발용) 콘솔에서 크롤러 소환
    var baseEnemyPosition=gdEnemyPosition;
    gdEnemyPosition=function(e){if(e&&e.enemy_type==15){pipeCrawlerUpdate(e);return 'handled';}if(e&&e.enemy_type==16){craneUpdate(e);return 'handled';}return baseEnemyPosition.apply(this,arguments);};
    var baseDamageEnemy=damageEnemy;
    //파이프 크롤러(15), 크레인 집게(16): 잡몹 방식으로 피해. 격파하면 크레인은 꼭, 크롤러는 40% 확률로 강화 캡슐
    damageEnemy=function(e,dmg){if(e&&(e.enemy_type==15||e.enemy_type==16)){var r=e.gdRect,cx=r?r.x+r.w/2:0,cy=r?r.y+r.h/2:0;minorDamage(e,dmg);if(!e.gdSentry&&(e.gdCrawler||e.gdCrane)){var crane=!!e.gdCrane;e.gdCrawler=null;e.gdCrane=null;if(crane){gameScore=parseInt(gameScore)+60;popText.push({x:cx,y:cy-30,text:"+220",t:0,col:"#ffd27a"});}if(r&&(crane||Math.random()<.4))s2DropCapsule(cx,cy);}return;}return baseDamageEnemy.apply(this,arguments);};
    // 지네(합체) 보스 격파: 첫 대폭발(섬광) -> 마디마다 차례로 묵직한 폭발 -> 마지막 초대형 폭발
    function stage02FusionDeathFx(f){
        var dy=f.dying,parts=(f.mode==='centipede'&&f.parts&&f.parts.length)?f.parts:(f.robotPoses||[]).filter(Boolean),W=theCanvas.clientWidth,H=theCanvas.clientHeight;
        if(f.__gdFxAt===dy)return;f.__gdFxAt=dy;
        var cxp=0,cyp=0;for(var i=0;i<parts.length;i++){cxp+=parts[i].x;cyp+=parts[i].y;}if(parts.length){cxp/=parts.length;cyp/=parts.length;}else{cxp=f.x;cyp=f.y;}
        var unit=Math.min(W,H)*.13;
        if(dy===2)s2Boom(cxp,cyp,unit*1.6,true);
        if(dy>8&&dy<132&&dy%14===0){var q=parts.length?parts[Math.floor(dy/14)%parts.length]:{x:f.x,y:f.y};s2Boom(q.x+(Math.random()-.5)*30,q.y+(Math.random()-.5)*24,unit*(.75+Math.random()*.3),false);}
        if(dy===140){s2Boom(cxp,cyp,Math.max(W,H)*.3,true);for(var k=0;k<parts.length;k++)s2Fireball(parts[k].x,parts[k].y,unit*.9,58,2+k*2);s2Ring(cxp,cyp,Math.max(W,H)*1.1,26);}
    }
    function stage02BeginMerge(f){var W=theCanvas.clientWidth,H=theCanvas.clientHeight;f.mode='merge';f.modeTime=0;f.transitionFrom=f.robotPoses.map(function(p){return p?{x:p.x,y:p.y}:null;});f.dash=null;f.shielded=false;gdFactoryTransformSfx(false);popText.push({x:W*.5,y:H*.17,text:'DAMAGE CRITICAL · LINK FORMATION',t:0,col:'#ffb05b'});gdCaption(FEM?'기체들이 다시 지네로 합체해!':'기체들이 피해를 입고 다시 합체한다!');}
    function stage02BeginSplit(f){var W=theCanvas.clientWidth,H=theCanvas.clientHeight;f.mode='split';f.centipede=false;f.shielded=false;f.modeTime=0;f.__gdSplitTargets=[];f.transitionFrom=f.parts.map(function(p,i){var a=Math.random()*Math.PI*2,d=Math.min(W,H)*(.20+Math.random()*.20),tx=Math.max(W*.10,Math.min(W*.90,p.x+Math.cos(a)*d)),ty=Math.max(H*.08,Math.min(H*.70,p.y+Math.sin(a)*d));f.__gdSplitTargets[i]={x:tx,y:ty};burst(p.x,p.y,'246,239,225',5);burst(p.x,p.y,'255,103,78',3);return{x:Math.max(W*.12,Math.min(W*.88,p.x)),y:Math.max(H*.07,Math.min(H*.68,p.y))};});f.__gdSplitClamped=true;camKick=Math.max(camKick||0,.18);shakeUntil=Math.max(shakeUntil||0,gameTime+3);gdFactoryTransformSfx(true);popText.push({x:W*.5,y:H*.17,text:'CENTIPEDE DAMAGE · SEPARATION',t:0,col:'#ffb05b'});gdCaption(FEM?'지네가 다시 로봇들로 분리된다!':'지네가 피해를 입고 다시 분리된다!');}
    gdFactoryFusionStart=function(){
        baseFusionStart();clearStage02Minions();var f=foeShip;if(!f||!f.factoryFusion)return;f.maxLife=1700;f.life=1700;f.__gdLastLife=f.life;f.__gdNextMergeLife=f.life-f.maxLife*.22;window.__gdStage02FinalPending=true;
        var W=theCanvas.clientWidth,H=theCanvas.clientHeight;f.activeUnits=GD_FUSION_UNITS;f.nextUnitDeploy=Infinity;
        for(var i=0;i<GD_FUSION_UNITS;i++){var p=f.robots[i],target=gdFactoryFormationPoint(i,f.t,W,H);p.x=W*.5+(i%2?1:-1)*W*(.018+Math.floor(i/2)*.014);p.y=-H*(.08+Math.floor(i/2)*.025);p.tx=target.x;p.ty=target.y;p.entering=1;p.enterT=0;p.enterX=p.x;}
        gdFactoryRandomShields(f);
    };
    gdFactoryFusionUpdate=function(){
        var f=foeShip,modeBefore=f&&f.factoryFusion?f.mode:null;if(f&&f.factoryFusion&&!f.dying){if(f.__gdLastLife!=null)f.life=Math.min(f.life,f.__gdLastLife);if(f.pt%120===0)clearStage02Minions();f.hitFlash=0;if(f.mode==='centipede'){f.nextLunge=Infinity;f.wormLunge=null;f.lungeOffset=0;f.lungeScale=1;}if(f.mode==='split'&&!f.__gdSplitClamped&&f.transitionFrom){var sw=theCanvas.clientWidth,sh=theCanvas.clientHeight;for(var si=0;si<f.transitionFrom.length;si++){var sp=f.transitionFrom[si];if(sp){sp.x=Math.max(sw*.12,Math.min(sw*.88,sp.x));sp.y=Math.max(sh*.07,Math.min(sh*.68,sp.y));}}f.__gdSplitClamped=true;}else if(f.mode!=='split')f.__gdSplitClamped=false;if(f.mode==='robots'){if(f.dash){var pcAim=playerCenter();f.dash.tx=pcAim.x;f.dash.ty=pcAim.y-playerHeight*.18;}f.permanentSplit=false;for(var i=0;i<(f.activeUnits||0);i++){if(f.robots[i]&&!f.robots[i].entering&&Math.random()<.045)f.robots[i].move=0;}}}
        var oldBulletCount=eBullets?eBullets.length:0,oldLaserCount=eLasers?eLasers.length:0,oldRobotCd=f&&f.mode==='robots'?{nextRobotShot:f.nextRobotShot,nextRobotDash:f.nextRobotDash,nextRobotLaser:f.nextRobotLaser,nextScythe:f.nextScythe,nextRobotMissile:f.nextRobotMissile}:null;
        if(f&&f.factoryFusion&&f.dying)withQuietBurst(baseFusionUpdate);else baseFusionUpdate();if(status!=2)return;
        f=foeShip;if(f&&f.factoryFusion){if(modeBefore==='robots'&&f.mode==='merge')f.__gdNextMergeLife=Math.max(0,(f.__gdNextMergeLife==null?f.life:f.__gdNextMergeLife)-f.maxLife*.22);if(modeBefore==='robots'&&f.mode==='robots'&&f.modeTime>180&&f.life>f.maxLife*.08&&f.life<=f.__gdNextMergeLife)stage02BeginMerge(f);if(modeBefore==='merge'&&f.mode==='centipede')f.__gdCentipedeSplitLife=Math.max(0,f.life-f.maxLife*.12);if(modeBefore==='centipede'&&f.mode==='centipede'&&f.modeTime>180&&f.life<=f.__gdCentipedeSplitLife)stage02BeginSplit(f);if(modeBefore==='split'&&f.mode==='robots')f.__gdNextMergeLife=Math.max(0,f.life-f.maxLife*.22);if(f.dash&&f.mode==='robots'){var aimNow=playerCenter();f.dash.tx=aimNow.x;f.dash.ty=aimNow.y-playerHeight*.18;}if(oldRobotCd&&f.mode==='robots'){var relax={nextRobotShot:24,nextRobotDash:42,nextRobotLaser:52,nextScythe:30,nextRobotMissile:42};Object.keys(relax).forEach(function(k){if(f[k]>oldRobotCd[k]&&oldRobotCd[k]<=f.pt)f[k]+=relax[k];});}if(eBullets){for(var eb=oldBulletCount;eb<eBullets.length;eb++){var blade=eBullets[eb];if(blade&&blade.owner===f.e&&blade.kind==='boomerang'){blade.kind='homing';blade._stage02SilverScythe=true;blade.s=7.2+Math.random()*1.6;blade.a+=(Math.random()-.5)*1.35;blade.__gdNextJuke=gameTime+5+Math.random()*9;blade.smoke=[];}}for(var jb=0;jb<eBullets.length;jb++){var j=eBullets[jb];if(j&&j._stage02SilverScythe&&gameTime>=j.__gdNextJuke){j.a+=(Math.random()-.5)*.4;j.__gdNextJuke=gameTime+7+Math.random()*13;}}}if(eLasers&&f.mode==='centipede')for(var lb=oldLaserCount;lb<eLasers.length;lb++){var laser=eLasers[lb];if(laser&&!laser._stage02Maw){if(typeof laser.w==='number')laser.w*=.82;if(typeof laser.ch==='number')laser.ch+=12;if(typeof laser.fire==='number')laser.fire+=8;}}}
        //소리: 지네로 합체할 때 전류 흐르는 소리, 로봇으로 분리돼 공격해 올 때 기계 중저음 음성 (처음 나타날 때·분리될 때는 꼭, 달려들 때는 가끔 / 약 5초 안엔 반복 안 함)
        if(f&&f.factoryFusion&&!f.dying&&window.gdSyn){if(f.mode==='merge'&&modeBefore!=='merge')gdSyn.electric(110/gameFrame,1.2,true);if(!f.__gdRobotLoaded){f.__gdRobotLoaded=1;gdSyn.robotLoad();}var rsay=function(p){if(gameTime-(f.__gdRobotSaid||-9999)>300&&Math.random()<p){f.__gdRobotSaid=gameTime;gdSyn.robotSay();}};if(f.mode==='robots'&&!f.__gdFirstSaid&&f.modeTime>60){f.__gdFirstSaid=1;rsay(1);}if(f.mode==='robots'&&modeBefore==='split'){f.__gdRobotSaid=-9999;rsay(1);}if(f.mode==='robots'&&f.dash&&f.dash!==f.__gdDashSeen){f.__gdDashSeen=f.dash;rsay(.6);}}
        if(f&&f.factoryFusion&&!f.dying){f.__gdLastLife=Math.min(f.__gdLastLife==null?f.life:f.__gdLastLife,f.life);f.e.enemy_life=f.life;if(f.mode==='split'&&f.modeTime<30&&f.parts&&f.parts.length>1){var ghost=Context3,fade=1-f.modeTime/30;ghost.save();ghost.globalCompositeOperation='lighter';ghost.globalAlpha=.46*fade;ghost.strokeStyle='rgba(255,88,64,.85)';ghost.lineWidth=Math.max(3,f.parts[0].r*.48);ghost.lineCap='round';ghost.beginPath();ghost.moveTo(f.parts[0].x,f.parts[0].y);for(var gi=1;gi<f.parts.length;gi++)ghost.lineTo(f.parts[gi].x,f.parts[gi].y);ghost.stroke();ghost.strokeStyle='rgba(255,220,194,.72)';ghost.lineWidth=Math.max(1,f.parts[0].r*.12);ghost.stroke();ghost.restore();}}
        if(f&&f.factoryFusion&&f.dying)stage02FusionDeathFx(f);
    };
    gdCentipedeUpdate=function(){
        var f=foeShip,before={},laserStart=eLasers?eLasers.length:0;
        if(f&&f.factoryFusion&&f.mode==='centipede'){
            if(!f.__gdMawPrimed){f.__gdMawPrimed=true;f.nextMawFlame=Math.min(f.nextMawFlame||0,f.pt+70);}   //지네가 되면 곧 입 화염포
            ['nextLaser','nextMawFlame','nextClawBurst','nextLegBurst','nextBurst','nextTailBeam'].forEach(function(k){before[k]=f[k];});
        }else if(f&&f.factoryFusion)f.__gdMawPrimed=false;
        baseCentipedeUpdate();f=foeShip;if(!f||!f.factoryFusion||f.mode!=='centipede')return;
        //실제로 쏜 공격만 다음 간격을 늘림 (예전: 쏘지 못한 프레임마다 계속 밀려 입 화염포가 안 나오던 문제)
        var extra={nextLaser:58,nextMawFlame:20,nextClawBurst:34,nextLegBurst:44,nextBurst:58,nextTailBeam:70};Object.keys(extra).forEach(function(k){if(typeof f[k]==='number'&&before[k]!==undefined&&f[k]!==before[k])f[k]+=extra[k];});
        if(f.nextMawFlame!==before.nextMawFlame&&eLasers){for(var li=laserStart;li<eLasers.length;li++){var L=eLasers[li];if(L&&L.rgb==='255,145,55'){L.w=104;L.fire=96;L._stage02Maw=true;}}f.__gdMawFx=96+32;}
        //효과음: 지네가 입(머리)·꼬리에서 광선을 충전하면 웅장한 충전음, 발사 순간 굉음 (발사음은 stage01 의 레이저 발사 부분에서 L._gdBigSnd 를 보고 냄)
        if(eLasers&&window.gdSyn){var newBeams=0,maxCh=0;for(var lj=laserStart;lj<eLasers.length;lj++){var LB=eLasers[lj];if(LB&&!LB._gdBigSnd){LB._gdBigSnd=true;newBeams++;maxCh=Math.max(maxCh,LB.ch||60);}}}
        if(f.__gdMawFx>0){f.__gdMawFx--;var hx=f.headX,hy=f.headY+28;burst(hx+(Math.random()-.5)*18,hy,'255,170,70',5);burst(hx,hy+6,'255,90,40',3);if(f.__gdMawFx%5===0){camKick=Math.max(camKick||0,.25);}}   //입에서 뿜는 불꽃
    };
    gdCaption=function(){var args=Array.prototype.slice.call(arguments);if(finalBoss&&finalBoss.__gdStage02Solo&&args[0]&&args[0].indexOf('두 기체')>=0)args[0]='방어막이 꺼졌을 때 공격해! 팔을 펼치면 양쪽 탄막이 온다!';return baseCaption.apply(this,args);};
    gdVictoryStart=function(){
        if(window.__gdStage02FinalPending&&gdStage>=2&&!finalBoss){window.__gdStage02FinalPending=false;window.__gdStage02SoloNext=true;baseFinalBossStart();window.__gdStage02SoloNext=false;
            if(finalBoss){finalBoss.__gdStage02Solo=true;finalBoss.twin=null;finalBoss.hpA=null;if(finalBoss.e2){finalBoss.e2.enemyy=null;finalBoss.e2.gdRect=null;finalBoss.e2=null;}finalBoss.maxLife=S2_FINAL_LIFE;finalBoss.life=S2_FINAL_LIFE;finalBoss.__gdShieldOn=false;finalBoss.__gdShieldTimer=150+Math.floor(Math.random()*100);finalBoss.__gdFanCooldown=90;if(popText.length)popText[popText.length-1].text='WARNING!!  THE WARLORD';}
            try{audio=window.__finalTrack||GDMusic.track('final',{volume:.88});audio.volume=.88;audio.currentTime=0;audio.play();}catch(e){}return;}
        return baseVictoryStart();
    };
    finalBossStart=function(){baseFinalBossStart();clearStage02Minions();if(window.__gdStage02SoloNext&&finalBoss){finalBoss.__gdStage02Solo=true;finalBoss.twin=null;finalBoss.hpA=null;if(finalBoss.e2){finalBoss.e2.enemyy=null;finalBoss.e2.gdRect=null;finalBoss.e2=null;}finalBoss.maxLife=S2_FINAL_LIFE;finalBoss.life=S2_FINAL_LIFE;finalBoss.__gdShieldOn=false;finalBoss.__gdShieldTimer=150+Math.floor(Math.random()*100);finalBoss.__gdFanCooldown=90;}};
    var darkBossSprites=[];
    // 원래 색은 살리고 얼굴/가슴에만 검은 기운을 섞음 (포즈별 얼굴·가슴 위치: 이미지 비율)
    var DARK_SPOTS=[{face:[.49,.13],chest:[.47,.28]},{face:[.53,.43],chest:[.53,.56]},{face:[.37,.09],chest:[.30,.26]}];
    function darkSpot(cx,x,y,r,a){var g=cx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'rgba(6,5,9,'+a+')');g.addColorStop(.55,'rgba(10,6,10,'+(a*.6)+')');g.addColorStop(1,'rgba(10,6,10,0)');cx.fillStyle=g;cx.fillRect(x-r,y-r,r*2,r*2);}
    function getDarkBossSprite(im,idx){for(var i=0;i<darkBossSprites.length;i++)if(darkBossSprites[i].source===im)return darkBossSprites[i].image;var w=im.naturalWidth||im.width,h=im.naturalHeight||im.height,cv=document.createElement('canvas');cv.width=w;cv.height=h;var cx=cv.getContext('2d');cx.drawImage(im,0,0,w,h);cx.globalCompositeOperation='source-atop';
        cx.fillStyle='rgba(28,4,10,.16)';cx.fillRect(0,0,w,h);   //전체는 살짝만 어둡고 붉게
        var sp=DARK_SPOTS[idx]||DARK_SPOTS[0],m=Math.min(w,h),fx=sp.face[0]*w,fy=sp.face[1]*h,chx=sp.chest[0]*w,chy=sp.chest[1]*h;
        darkSpot(cx,fx,fy,m*.13,.58);darkSpot(cx,chx,chy,m*.17,.50);   //얼굴, 가슴
        for(var k=0;k<5;k++){var a=-.9+k*.45,len=m*(.10+.04*(k%2));cx.strokeStyle='rgba(8,6,10,.32)';cx.lineWidth=m*.018;cx.lineCap='round';cx.beginPath();cx.moveTo(chx,chy);cx.lineTo(chx+Math.cos(a)*len,chy+Math.sin(a)*len*1.2);cx.stroke();}   //가슴에서 번지는 검은 줄기
        cx.globalCompositeOperation='lighter';var eg=cx.createRadialGradient(fx,fy,0,fx,fy,m*.05);eg.addColorStop(0,'rgba(255,40,30,.55)');eg.addColorStop(1,'rgba(255,40,30,0)');cx.fillStyle=eg;cx.fillRect(fx-m*.05,fy-m*.05,m*.1,m*.1);   //어둠 속 붉은 눈빛
        darkBossSprites.push({source:im,image:cv});return cv;}
    function drawSoloBoss(c,x,y,s,t,b){var idx=(b.pose===1||b.pose===2||b.pose===4||b.atk==='throw')?1:((b.pose===3||b.dash||b.dodge)?2:0),im=(factoryBossSprites&&factoryBossSprites[idx])||(factoryBossImages&&factoryBossImages[idx]);if(!im||!(im.width||im.naturalWidth))return false;im=getDarkBossSprite(im,idx);var iw=im.width||im.naturalWidth,ih=im.height||im.naturalHeight,dh=s*1.92,dw=dh*iw/ih,cap=scrW()*.76;if(dw>cap){dh*=cap/dw;dw=cap;}b._blastNodes=[{x:x,y:y-s*.38,order:0},{x:x-s*.2,y:y-s*.18,order:1},{x:x+s*.2,y:y-s*.18,order:2},{x:x,y:y+s*.08,order:3},{x:x,y:y-s*.48,order:4}];c.save();c.translate(x,y);c.scale(b.face||1,1);c.rotate(b.atk==='melee'&&b.mState==='slash'?Math.sin(b.mT*.55)*.28:Math.sin(t*.045)*.025);c.globalAlpha=b.dying?Math.max(0,1-b.dying/8):1;gdDrawSized(c,im,-dw/2,-dh*.72,dw,dh,'#ff354b',b.hitFlash?34:20);/*빛 번짐은 미리 입혀 둔 그림 사용*/if(b.atk==='melee'&&b.mState==='slash'){c.globalCompositeOperation='lighter';c.strokeStyle='rgba(225,238,248,.96)';c.lineWidth=Math.max(5,s*.11);c.shadowColor='#d9edff';c.shadowBlur=24;for(var k=-1;k<=1;k++){var a=t*.62+k*.72;c.beginPath();c.arc(0,-s*.28,s*(1.15+Math.abs(k)*.16),a,a+1.95);c.stroke();}}c.restore();return true;}
    drawFinalBoss=function(c,x,y,s,t,b){if(b&&b.__gdStage02Solo&&drawSoloBoss(c,x,y,s,t,b)){if(b.__gdShieldOn&&!b.dying)drawShield(c,x,y,s,t,b);return;}return baseDrawFinalBoss(c,x,y,s,t,b);};
    // 방어막: 반투명 푸른 에너지 돔, 꺼지기 직전 깜빡임, 막힌 순간 밝게
    function drawShield(c,x,y,s,t,b){
        var ending=b.__gdShieldTimer<28;if(ending&&Math.floor(t/3)%2)return;   //꺼지기 직전 깜빡임
        var cy=y-s*.32,rx=s*1.05,ry=s*1.25,hit=b.__gdShieldHit>0?b.__gdShieldHit/10:0,pulse=.5+.5*Math.sin(t*.18);
        c.save();c.globalCompositeOperation='lighter';
        var g=c.createRadialGradient(x,cy,Math.min(rx,ry)*.55,x,cy,Math.max(rx,ry));g.addColorStop(0,'rgba(80,190,255,0)');g.addColorStop(.75,'rgba(90,200,255,'+(.10+.06*pulse+.25*hit)+')');g.addColorStop(1,'rgba(160,235,255,'+(.30+.10*pulse+.4*hit)+')');
        c.fillStyle=g;c.beginPath();c.ellipse(x,cy,rx,ry,0,0,Math.PI*2);c.fill();
        c.strokeStyle='rgba(170,238,255,'+(.55+.25*pulse+.3*hit)+')';c.lineWidth=Math.max(2,s*.035);c.shadowColor='#7fe0ff';c.shadowBlur=14;c.stroke();
        c.lineWidth=1;c.shadowBlur=0;c.strokeStyle='rgba(150,225,255,'+(.18+.1*pulse)+')';for(var k=1;k<=3;k++){c.beginPath();c.ellipse(x,cy,rx*(.25+k*.22),ry,0,0,Math.PI*2);c.stroke();}   //육각 느낌의 세로 띠
        c.restore();if(b.__gdShieldHit>0)b.__gdShieldHit--;
    }
    enemySlashHit=function(e){var b=finalBoss;if(b&&b.__gdStage02Solo&&b.atk==='melee'&&b.mState==='slash'){var old=b.s;b.s*=1.75;try{return baseEnemySlashHit(e);}finally{b.s=old;}}return baseEnemySlashHit(e);};
    finalBossDamage=function(dmg){var fb=finalBoss;if(fb&&fb.__gdStage02Solo&&fb.__gdShieldOn){fb.__gdShieldHit=10;if(gameTime-(fb.__gdBlockedAt||-99)>24){fb.__gdBlockedAt=gameTime;var a=Math.random()*Math.PI*2;burst(fb.x+Math.cos(a)*fb.s*.8,fb.y-fb.s*.32+Math.sin(a)*fb.s*.9,'150,230,255',14);popText.push({x:fb.x,y:fb.y-fb.s*1.5,text:'BLOCKED',t:0,col:'#9beeff'});}return;}return baseFinalBossDamage.apply(this,arguments);};
    finalBossUpdate=function(){
        var b=finalBoss,laserStart=eLasers?eLasers.length:0,prevAtk=b?b.atk:null;if(b&&b.__gdStage02Solo&&b.t%120===0)clearStage02Minions();
        if(b&&b.__gdStage02Solo&&!b.dying){if(--b.__gdShieldTimer<=0){b.__gdShieldOn=!b.__gdShieldOn;b.__gdShieldTimer=b.__gdShieldOn?45+Math.floor(Math.random()*35):300+Math.floor(Math.random()*180);popText.push({x:b.x,y:b.y-b.s*.95,text:b.__gdShieldOn?'FINAL SHIELD · ACTIVE':'SHIELD DOWN · ATTACK!',t:0,col:b.__gdShieldOn?'#9beeff':'#ffe19b'});}
            if(b.__gdFanCooldown>0)b.__gdFanCooldown--;if(!b.atk&&b.cool>24&&b.cool<48&&b.__gdFanCooldown<=0){b.__gdFanFrames=42;b.__gdFanCooldown=520+Math.floor(Math.random()*180);}
            if(b.__gdFanFrames>0){b.pose=4;b.face=playerCenter().x<b.x?-1:1;b.__gdFanFrames--;if(b.__gdFanFrames===28||b.__gdFanFrames===10){var pc=playerCenter(),left={x:b.x-b.s*.3,y:b.y-b.s*.16},right={x:b.x+b.s*.3,y:b.y-b.s*.16},aim=angTo(b.x,b.y,pc.x,pc.y);for(var j=-2;j<=2;j++){eShoot(b.e,left.x,left.y,aim+j*.24-.12,5,'spread');eShoot(b.e,right.x,right.y,aim+j*.24+.12,5,'spread');}gdEnemySfx('spread');}}
        }
        if(b&&b.__gdStage02Solo&&b.dying)withQuietBurst(baseFinalBossUpdate);else baseFinalBossUpdate();b=finalBoss;if(!b||!b.__gdStage02Solo)return;if(prevAtk&&!b.atk&&!b.dying)b.cool+=S2_FINAL_REST;
        if(b.dying)stage02FinalDeathFx(b);
        if(b.atk==='laser'&&eLasers){for(var k=laserStart;k<eLasers.length;k++){eLasers[k].w=58;eLasers[k].ch=56;eLasers[k].fire=52;}}
        if(!b.dying&&b.phase==='fight'){var w=b.s*1.35,h=b.s*2.02,left=b.x-w/2,top=b.y-h*.76;b.e.gdRect={x:left,y:top,w:w,h:h};b.e.enemyx=left;b.e.enemyy=top;b.e.enemyw=w;b.e.enemyh=h;b.e.enemy_life=b.life;}
    };
    // Direct boss-preview URLs start inside stage01.js before this module loads.
    if(foeShip&&foeShip.factoryFusion){
        var initial=foeShip,W=theCanvas.clientWidth,H=theCanvas.clientHeight;
        initial.maxLife=1700;initial.life=Math.min(initial.life,1700);initial.__gdLastLife=initial.life;initial.__gdNextMergeLife=initial.life-initial.maxLife*.22;window.__gdStage02FinalPending=true;initial.activeUnits=GD_FUSION_UNITS;initial.nextUnitDeploy=Infinity;clearStage02Minions();
        for(var n=0;n<GD_FUSION_UNITS;n++){var unit=initial.robots[n],target=gdFactoryFormationPoint(n,initial.t,W,H);unit.x=W*.5+(n%2?1:-1)*W*(.018+Math.floor(n/2)*.014);unit.y=-H*(.08+Math.floor(n/2)*.025);unit.tx=target.x;unit.ty=target.y;unit.entering=1;unit.enterT=0;unit.enterX=unit.x;}
        gdFactoryRandomShields(initial);
    }})();
