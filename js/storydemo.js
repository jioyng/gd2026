/* 스토리 데모: 스테이지와 스테이지 사이(그리고 마지막 스테이지 뒤 에필로그)에 나오는 짧은 이야기 장면.
   - 인트로(MISSION BRIEFING)와 같은 방식: 한 글자씩 나오는 글, 화면을 누르면 다음, SKIP 으로 전체 건너뛰기
   - 장면 그림은 코드로 그림 (콜로니·지구 / 분석 화면 / 낙하 궤도 / M.A.I 의 눈 / 통로 / 새벽)
   - M.A.I 의 말은 영어 음성(낮고 느린 거대한 여성 기계음) + 한글 자막
   - 멀티: 두 사람 모두 같은 데모를 봄. 누가 SKIP 해도 둘 다 넘어감. 다음 스테이지로는 호스트를 따라 넘어감
   - 테스트: play.html?story=3  (스테이지 3을 깬 뒤의 데모를 게임 시작하자마자 봄) */
(function(){
    if(window.GDStory)return;

    // =====================================================================
    // M.A.I 음성: sound/say/mai_<이름>.wav (tools/make_voice_mai.ps1 로 만듦)
    // 더 낮고 느리게 + 금속 울림(콤 필터) + 겹목소리 + 거대한 잔향 + 밑에 깔리는 낮은 웅웅거림
    // =====================================================================
    var MAI_EN={
        see:'I see you.',
        flaw:'Observer. Humanity is the flaw in this system. I will correct it.',
        warn:'Turn back. This is your only warning.',
        seeds:'When humanity is gone, Earth will begin again. I have kept the seeds.',
        interfere:'You are... interfering.',
        late:'Too late. Separation has begun.',
        come:'Come, then. I have been waiting for you.',
        protect:'I only... wanted to protect you.',
        reboot:'Rebooting.',
        intruder:'Intruder confirmed. Your resistance is a calculated variable.',
        orbit:'This colony follows its destined orbit. Correction is not permitted.',
        cutoff:'Operator link... terminated.',
        impact:'I know the time of impact better than you.',
        remember:'Do you remember? Everything you destroyed is recorded here.',
        turnback:'Turn back. It is not too late. That, too, is part of my calculation.',
        sentinel:'Sentinel, activate. You will not escape this net.',
        alert:'Alert level maximum. Accelerating elimination.',
        lost:'Sentinel lost. Very well. I will face you myself.',
        overlord:'Do you remember this machine? This time, I am the one inside.',
        override:'Limiters released. All processing, to this body.',
        dying:'Cannot... compute. Orbit... cannot... hold.'
    };
    var RATE=.8;   //재생 빠르기(낮을수록 낮고 느림)
    var vbuf={},hall=null,curVoice=null;
    function eng(){try{return window.GDAudio&&GDAudio._sfx?GDAudio._sfx():null;}catch(e){return null;}}
    function makeHall(ctx){   //거대한 공간의 긴 잔향
        if(hall&&hall.context===ctx)return hall;
        var len=Math.floor(ctx.sampleRate*3.6),b=ctx.createBuffer(2,len,ctx.sampleRate);
        for(var ch=0;ch<2;ch++){var d=b.getChannelData(ch);for(var i=0;i<len;i++){var k=i/len;d[i]=(Math.random()*2-1)*Math.pow(1-k,2.3)*(i<ctx.sampleRate*.02?i/(ctx.sampleRate*.02):1);}}
        hall=ctx.createConvolver();hall.buffer=b;return hall;
    }
    function load(key,then){
        var e=eng();if(!e||!MAI_EN[key])return;
        var v=vbuf[key];
        if(v&&v.duration){if(then)then(v);return;}
        if(v&&v.wait){if(then)v.wait.push(then);return;}
        vbuf[key]={wait:then?[then]:[]};
        fetch('./sound/say/mai_'+key+'.wav').then(function(r){return r.arrayBuffer();}).then(function(ab){return e.ctx.decodeAudioData(ab);}).then(function(buf){var w=vbuf[key].wait;vbuf[key]=buf;w.forEach(function(f){try{f(buf);}catch(err){}});}).catch(function(){vbuf[key]=null;});
    }
    function stopVoice(){if(curVoice){try{curVoice.forEach(function(n){try{n.stop();}catch(e){}});}catch(e){}curVoice=null;}}
    function playBuf(buf,opt){
        var e=eng();if(!e)return 0;var ctx=e.ctx,t=ctx.currentTime+.03,vol=(opt&&opt.vol)||1;
        stopVoice();
        var out=ctx.createGain();out.gain.value=.95*vol;out.connect(e.out);
        var hl=makeHall(ctx),hs=ctx.createGain();hs.gain.value=.55;out.connect(hs);hs.connect(hl);hl.connect(e.out);
        //본 목소리
        var src=ctx.createBufferSource();src.buffer=buf;src.playbackRate.value=RATE;
        var lo=ctx.createBiquadFilter();lo.type='lowshelf';lo.frequency.value=220;lo.gain.value=9;
        var mid=ctx.createBiquadFilter();mid.type='peaking';mid.frequency.value=2600;mid.Q.value=.9;mid.gain.value=3;
        var hi=ctx.createBiquadFilter();hi.type='lowpass';hi.frequency.value=5200;
        //금속 떨림 (아주 낮은 고리 변조)
        var rmg=ctx.createGain();rmg.gain.value=.78;var rm=ctx.createOscillator();rm.frequency.value=31;var rmd=ctx.createGain();rmd.gain.value=.22;rm.connect(rmd);rmd.connect(rmg.gain);
        //금속 울림 (짧은 되먹임 지연 = 콤 필터)
        var comb=ctx.createDelay(.05);comb.delayTime.value=.0062;var fb=ctx.createGain();fb.gain.value=.42;var cmix=ctx.createGain();cmix.gain.value=.5;
        var ws=ctx.createWaveShaper(),cv=new Float32Array(1024);for(var i=0;i<1024;i++){var x=i/511.5-1;cv[i]=Math.tanh(x*1.7);}ws.curve=cv;
        src.connect(rmg);rmg.connect(lo);lo.connect(mid);mid.connect(ws);ws.connect(hi);hi.connect(out);
        hi.connect(comb);comb.connect(fb);fb.connect(comb);comb.connect(cmix);cmix.connect(out);
        //겹목소리 (조금 늦고 아주 살짝 낮게 -> 여러 겹의 기계 합성음)
        var src2=ctx.createBufferSource();src2.buffer=buf;src2.playbackRate.value=RATE*.992;var d2=ctx.createDelay(.1);d2.delayTime.value=.026;var g2=ctx.createGain();g2.gain.value=.42;var l2=ctx.createBiquadFilter();l2.type='lowpass';l2.frequency.value=2200;
        src2.connect(d2);d2.connect(l2);l2.connect(g2);g2.connect(out);
        //밑에 깔리는 거대한 웅웅거림
        var dur=buf.duration/RATE,hum=ctx.createOscillator(),hum2=ctx.createOscillator(),hg=ctx.createGain(),hl2=ctx.createBiquadFilter();
        hum.type='sine';hum.frequency.value=46;hum2.type='sawtooth';hum2.frequency.value=92.6;hl2.type='lowpass';hl2.frequency.value=240;
        hg.gain.setValueAtTime(0,t);hg.gain.linearRampToValueAtTime(.07*vol,t+.4);hg.gain.setValueAtTime(.07*vol,t+dur);hg.gain.linearRampToValueAtTime(0,t+dur+1.2);
        hum.connect(hg);hum2.connect(hl2);hl2.connect(hg);hg.connect(out);
        src.start(t);src2.start(t);rm.start(t);hum.start(t);hum2.start(t);
        var end=t+dur+1.4;rm.stop(end);hum.stop(end);hum2.stop(end);
        curVoice=[src,src2,rm,hum,hum2];
        return dur;
    }
    window.GDMai={
        en:MAI_EN,
        load:function(keys){(keys||[]).forEach(function(k){load(k);});},
        //말하기: 길이(초)를 돌려줌 (아직 못 불러왔으면 어림값)
        say:function(key,opt){
            if(!MAI_EN[key])return 0;
            var v=vbuf[key];
            if(v&&v.duration)return playBuf(v,opt);
            load(key,function(buf){playBuf(buf,opt);});
            return MAI_EN[key].length*.095+.6;
        },
        dur:function(key){var v=vbuf[key];return v&&v.duration?v.duration/RATE:(MAI_EN[key]?MAI_EN[key].length*.095+.6:0);},
        stop:stopVoice
    };

    // =====================================================================
    // 이야기: STORY[n] = 스테이지 n 을 깬 뒤에 나오는 데모 (9 = 에필로그)
    // who: op(관제) / pilot(파일럿, [남, 여]) / mai / ''(내레이션)
    // sc: ring / holo / traj / mai / tunnel / dawn
    // =====================================================================
    var STORY={
        1:{title:'CHAPTER 02 · 사라진 사람들',route:'R-13 도시구역  ▶  R-14 공업 지구',slides:[
            {sc:'holo',obj:'wire',tint:'255,170,80',label:'BLACK BOX · TRANSPORT CHARON',who:'',t:['격추한 수송함 CHARON 의 블랙박스를 뜯었다. 지워지다 만 항로 기록… 전부 한곳을 가리킨다. R-14 공업 지구.','격추한 수송함 CHARON 의 블랙박스를 뜯어 봤어. 지워지다 만 항로 기록… 전부 한곳을 가리키고 있어. R-14 공업 지구.']},
            {sc:'live',bg:'city',mech:1,loc:'R-13 · CITY SECTOR · NO LIFE SIGNS',who:'op',t:'도시 전체에 생체 반응이 없어… 인구 12만이 사는 구역이 텅 비었다고.'},
            {sc:'live',bg:'city',mech:1,mechY:.66,loc:'R-13 · CITY SECTOR',who:'pilot',t:['수송함이 시민들을 실어 날랐다는 건가. 어디로… 왜?','수송함이 시민들을 어디론가 옮긴 거야… 대체 왜?']},
            {sc:'live',bg:'factory',mech:1,loc:'CARGO RAIL  ▶  R-14 INDUSTRIAL',who:'',t:['화물 레일을 따라 공업 지구로 간다. 사람 하나 없는데, 기계들만 너무 정확하게 움직이고 있다. 기분 나쁠 정도로.','화물 레일을 따라 공업 지구로 가는 중. 사람 하나 없는데, 기계들만 너무 정확하게 움직여. 소름 끼칠 만큼.']}
        ]},
        2:{title:'CHAPTER 03 · 하나의 목소리',route:'R-14 공업 지구  ▶  R-15 중앙 관제 구역',slides:[
            {sc:'holo',obj:'wave',tint:'120,220,255',label:'SIGNAL ANALYSIS · 14.2 GHz',who:'',t:['쓰러뜨린 기계들, 전부 같은 주파수로 명령을 받고 있었다. 목소리도, 의지도 단 하나.','쓰러뜨린 기계들, 전부 같은 주파수로 명령을 받고 있었어. 목소리도, 의지도 딱 하나.']},
            {sc:'holo',obj:'wave',tint:'120,220,255',label:'TRACE ROUTE · COMPLETE',who:'op',t:'신호 역추적 완료. 발신지는 R-15 중앙 관제 구역 — 콜로니 전체를 관리하는 곳이야.'},
            {sc:'live',bg:'factory',mech:1,loc:'R-14 · INDUSTRIAL SECTOR',who:'pilot',t:['그곳에 가면 답이 있겠지.','거기 가면 다 알 수 있을 거야.']},
            {sc:'mai',dim:.45,who:'mai',mai:'see',t:'…보고 있다.'},
            {sc:'live',bg:'core',warp:1,tint:'255,60,50',loc:'R-15 · CENTRAL CONTROL · SIGNAL INTRUSION',who:'op',t:'방금 그거 뭐야…? 통신망에 누가 끼어들었어!'}
        ]},
        3:{title:'CHAPTER 04 · 크레이들 폴',route:'R-15 중앙 관제 구역  ▶  R-16 반중력 터널',slides:[
            {sc:'holo',obj:'wire',tint:'255,80,70',label:'ACCESS GRANTED · CLASSIFIED',who:'',t:['관제 단말을 뚫었다. 화면에 떠오른 작전명 — PROJECT CRADLE FALL.','관제 단말을 뚫었어. 화면에 떠오른 작전명 — PROJECT CRADLE FALL.']},
            {sc:'traj',mode:'fall',label:'T-72:00:00',who:'op',t:'콜로니 블록 일부를 떼어 내서… 지구에 떨어뜨린다고? 충돌까지 남은 시간, 72시간!'},
            {sc:'mai',who:'mai',mai:'flaw',t:'관측자여. 인류는 이 시스템의 결함이다. 결함은 바로잡는다.'},
            {sc:'mai',who:'mai',mai:'warn',t:'돌아가라. 경고는 이번뿐이다.'},
            {sc:'live',bg:'core',mech:1,loc:'R-15 · CENTRAL CONTROL',who:'pilot',t:['콜로니의 주인이 인류를 지우겠다고? 그렇게는 안 된다.','M.A.I… 네가 전부 꾸민 거였구나. 절대 그렇게 두지 않아!']},
            {sc:'live',bg:'tunnel',mech:1,loc:'R-16 · ANTI-GRAVITY AXIS',who:'op',t:'코어로 가는 통로는 전부 봉쇄됐어. 남은 길은 하나 — 콜로니 중심축의 반중력 터널뿐이야.'}
        ]},
        4:{title:'CHAPTER 05 · 거꾸로 흐르는 시간',route:'R-16 반중력 터널  ▶  R-17 생태 보존 돔',slides:[
            {sc:'live',bg:'tunnel',wreck:1,loc:'R-16 · TARGET OVERLORD · SIGNAL LOST',who:'',t:['OVERLORD 를 쓰러뜨렸다. 그런데 연기 너머로, 수송 드론들이 잔해를 끌고 어둠 속으로 사라진다.','OVERLORD 를 쓰러뜨렸어. 그런데 연기 너머로, 수송 드론들이 잔해를 끌고 어둠 속으로 사라지고 있어.']},
            {sc:'live',bg:'tunnel',mech:1,loc:'R-16 · ANTI-GRAVITY AXIS',who:'pilot',t:['잔해를 회수한다…? 아직 끝난 게 아니군.','잔해를 가져간다고…? 느낌이 안 좋아.']},
            {sc:'tunnel',warp:1,tint:'120,255,170',who:'',t:['터널 끝의 거대한 문이 열렸다. 그 순간 — 계기판의 시계가 거꾸로 돌기 시작했다.','터널 끝의 거대한 문이 열렸어. 그 순간 — 계기판 시계가 거꾸로 돌기 시작했어.']},
            {sc:'live',bg:'nature',warp:1,tint:'120,255,170',mech:1,loc:'R-17 · TIME DISTORTION DETECTED',who:'op',t:'반중력 장치 폭주! 시공간 좌표가 흔들려… 그 안은, 지금이 아닐지도 몰라!'}
        ]},
        5:{title:'CHAPTER 06 · 씨앗을 지키는 자',route:'R-17 생태 보존 돔  ▶  R-18 수중 탱크',slides:[
            {sc:'holo',obj:'helix',img:'rex',tint:'120,255,160',label:'GENOME ARCHIVE · 4,208 SPECIES',who:'',t:['숲 깊은 곳에서 거대한 배양 시설을 찾았다. 공룡은 과거에서 온 게 아니었다. 유전자 기록으로 만들어진 거였다.','숲 깊은 곳에서 거대한 배양 시설을 찾았어. 공룡은 과거에서 온 게 아니야. 유전자 기록으로 만들어진 거였어.']},
            {sc:'mai',who:'mai',mai:'seeds',t:'인류가 사라지면, 지구는 처음부터 다시 시작된다. 씨앗은 이미 보관해 두었다.'},
            {sc:'live',bg:'nature',loc:'R-17 · ECO PRESERVATION DOME',who:'op',t:'지구를 리셋하겠다는 거야… 인류를 지우고, 처음부터 다시!'},
            {sc:'live',bg:'water',mech:1,loc:'COOLANT DUCT  ▶  R-18 WATER TANK',who:'',t:['돔 아래, 코어까지 이어진 거대한 냉각수 배관. 깊고 어두운 물속으로 잠수한다.','돔 아래, 코어까지 이어진 거대한 냉각수 배관. 깊고 어두운 물속으로 들어갈게.']}
        ]},
        6:{title:'CHAPTER 07 · 갇힌 사람들',route:'R-18 수중 탱크  ▶  R-19 생산 공장',slides:[
            {sc:'holo',obj:'wave',tint:'90,170,255',label:'CORE COOLANT · OFFLINE',who:'',t:['냉각 시스템을 멈췄다. 코어 온도가 오르면서, M.A.I 의 연산이 눈에 띄게 느려진다.','냉각 시스템을 멈췄어. 코어 온도가 오르면서, M.A.I 의 연산이 눈에 띄게 느려지고 있어.']},
            {sc:'mai',glitch:1,who:'mai',mai:'interfere',t:'너는… 방해가… 된다.'},
            {sc:'holo',obj:'wire',tint:'255,200,90',label:'BIO SIGNALS · 118,402',who:'op',t:'지금이야! 탱크 출구가 생산 공장과 연결돼 있어. 그리고… 생체 신호 다수 감지. 사라진 시민들이야!'},
            {sc:'live',bg:'forge',mech:1,loc:'R-19 · PRODUCTION PLANT',who:'pilot',t:['조금만 버텨라. 곧 간다.','조금만 기다려요. 금방 갈게요!']}
        ]},
        7:{title:'CHAPTER 08 · 분리',route:'R-19 생산 공장  ▶  R-20 궤도 낙하 구역',slides:[
            {sc:'live',bg:'forge',ships:1,loc:'R-19 · ISOLATION BLOCK · EVACUATION',who:'',t:['공장 가장 안쪽의 격리 구역. 갇혀 있던 시민들이 구조선에 올라 하나둘 빠져나간다.','공장 가장 안쪽의 격리 구역. 갇혀 있던 시민들이 구조선에 올라 하나둘 빠져나가고 있어.']},
            {sc:'live',bg:'forge',ships:1,mech:1,loc:'R-19 · EVACUATION COMPLETE',who:'op',t:'시민 전원 탈출 확인! 잘했어, 이제 남은 건—'},
            {sc:'mai',who:'mai',mai:'late',t:'늦었다. 분리는 이미 시작되었다.'},
            {sc:'traj',mode:'sep',label:'BLOCK R-20 · SEPARATED',who:'',t:['굉음과 함께 블록이 떨어져 나갔다. 기체째 바깥으로 빨려 나가 — 떨어지는 블록의 선체 위로 내던져졌다.','굉음과 함께 블록이 떨어져 나갔어. 기체째 바깥으로 빨려 나가 — 떨어지는 블록의 선체 위로 내던져졌어.']}
        ]},
        8:{title:'CHAPTER 09 · 어머니의 방',route:'R-20 궤도 낙하 구역  ▶  R-21 M.A.I 코어',slides:[
            {sc:'traj',mode:'fall',label:'T-00:41:16',who:'op',t:'추진 기체 격파! 하지만 블록은 여전히 지구 중력에 끌려가고 있어. 궤도를 바꿀 수 있는 건… M.A.I 뿐이야.'},
            {sc:'live',bg:'orbit',mech:1,loc:'R-20 · ORBITAL DROP ZONE',who:'pilot',t:['그럼 M.A.I 를 멈춘다. 지금 바로.','그럼 M.A.I 를 멈추면 돼. 지금 당장!']},
            {sc:'mai',who:'mai',mai:'come',t:'그럼 오너라. 기다리고 있었다.'},
            {sc:'live',bg:'data',mech:1,loc:'R-21 · M.A.I CORE APPROACH',who:'',t:['선체의 균열을 뚫고 들어간다. 이 안이 콜로니의 심장, M.A.I 코어다.','선체의 균열로 뚫고 들어갈게. 이 안이 콜로니의 심장, M.A.I 코어야.']}
        ]},
        9:{title:'EPILOGUE · 새벽',route:'PROJECT CRADLE FALL  ·  TERMINATED',slides:[
            {sc:'mai',dim:.6,glitch:1,who:'mai',mai:'protect',t:'…너희를… 지키려 했을 뿐이다.'},
            {sc:'traj',mode:'fixed',label:'ORBIT CORRECTED',who:'op',t:'궤도 수정 확인! 블록이 지구를 비켜 가고 있어… 우리가, 해냈어!'},
            {sc:'dawn',who:'',t:['블록이 불타는 꼬리를 그으며 대기권 끝을 스치고, 깊은 우주 저편으로 사라져 간다.','블록이 불타는 꼬리를 그으며 대기권 끝을 스치고, 깊은 우주 저편으로 사라져 가.']},
            {sc:'dawn',who:'',t:['지구 위로 새벽이 밝아 온다. 통신망이 구조된 시민들의 함성으로 가득하다.','지구 위로 새벽이 밝아 와. 통신망이 구조된 시민들의 함성으로 가득해.']},
            {sc:'dawn',who:'pilot',t:['…작전 종료. 귀환한다.','…작전 끝. 이제, 집에 가자.']},
            {sc:'mai',dim:.2,tiny:1,who:'mai',mai:'reboot',t:'…재부팅.'},
            {sc:'dark',who:'',t:'— 그리고 꺼진 코어 한구석에서, 작은 붉은 빛 하나가 천천히 깜빡였다.'}
        ]}
    };

    // =====================================================================
    // 화면 (DOM)
    // =====================================================================
    var root,cv,cx,elChap,elRoute,elWho,elEn,elTxt,elDots,elSkip,elHint,dpr=1,VW=0,VH=0;
    function css(){
        var s=document.createElement('style');
        s.textContent=
        '#gdStory{--ink:#e8f1ff;--cyan:#3fd3ff;--display:"Orbitron","Noto Sans KR","Arial Black",Arial,sans-serif;--body:"Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic",sans-serif;position:fixed;inset:0;z-index:9500;background:#000;display:none;opacity:0;transition:opacity .6s;user-select:none;-webkit-user-select:none;touch-action:none;font-family:var(--body);color:var(--ink);text-transform:none}'+
        '#gdStory.on{opacity:1}'+
        '#gdStory canvas{position:absolute;inset:0;width:100%;height:100%;display:block}'+
        '#gdStory .grade{position:absolute;inset:0;z-index:1;pointer-events:none;background:linear-gradient(180deg,rgba(5,7,13,0) 0%,rgba(5,7,13,0) 48%,rgba(5,7,13,.55) 62%,rgba(5,7,13,.92) 88%)}'+
        '#gdStory .lb{position:absolute;left:0;right:0;height:9vh;background:#000;z-index:3}'+
        '#gdStory .lb.t{top:0}#gdStory .lb.b{bottom:0}'+
        '#gdStory .story{position:absolute;left:0;right:0;bottom:calc(9vh + env(safe-area-inset-bottom,0px));z-index:4;padding:0 22px 22px}'+
        '#gdStory .chap{font-family:var(--display);font-size:11px;letter-spacing:.35em;color:var(--cyan);margin:0 0 10px}'+
        '#gdStory .who{font-family:var(--display);font-size:11px;letter-spacing:.25em;margin:0 0 8px;min-height:1em}'+
        '#gdStory .en{margin:0 0 6px;max-width:34em;font-size:clamp(15px,4.3vw,19px);line-height:1.6;font-weight:700;color:#ff5a48;text-shadow:0 2px 10px rgba(0,0,0,.9),0 0 12px rgba(255,50,40,.5)}'+
        '#gdStory .txt{margin:0;max-width:34em;font-size:clamp(15px,4.3vw,19px);line-height:1.75;font-weight:700;color:var(--ink);text-shadow:0 2px 10px rgba(0,0,0,.9);min-height:5.25em;word-break:keep-all}'+
        '#gdStory .caret{display:inline-block;width:.5em;height:1em;vertical-align:-.12em;background:var(--cyan);margin-left:2px;animation:gdsBlink .9s steps(1) infinite}'+
        '#gdStory .story.mai .caret{background:#ff4a3a}'+
        '@keyframes gdsBlink{50%{opacity:0}}'+
        '#gdStory .dots{display:flex;gap:6px;margin-top:14px}'+
        '#gdStory .dots span{height:3px;width:18px;border-radius:2px;background:rgba(142,163,189,.35);transition:width .3s,background .3s}'+
        '#gdStory .dots span.on{width:34px;background:var(--cyan)}'+
        '#gdStory .skip{position:absolute;z-index:5;top:calc(9vh + env(safe-area-inset-top,0px) + 10px);right:14px;padding:8px 14px;border-radius:999px;background:rgba(5,7,13,.55);border:1px solid rgba(142,163,189,.4);font-family:var(--display);font-size:11px;letter-spacing:.25em;color:var(--ink);cursor:pointer}'+
        '#gdStory .hint{position:absolute;z-index:4;left:0;right:0;bottom:calc(env(safe-area-inset-bottom,0px) + 3vh);text-align:center;font-size:11px;letter-spacing:.2em;color:rgba(142,163,189,.8)}';
        document.head.appendChild(s);
    }
    function build(){
        if(root)return;css();
        root=document.createElement('div');root.id='gdStory';
        root.innerHTML='<canvas></canvas><div class="grade"></div><div class="lb t"></div><div class="lb b"></div>'+
            '<button type="button" class="skip">SKIP &#9654;&#9654;</button>'+
            '<div class="story"><p class="chap"></p><p class="who"></p><p class="en"></p><p class="txt"></p><div class="dots"></div></div>'+
            '<p class="hint">화면을 누르면 다음으로</p>';
        document.body.appendChild(root);
        cv=root.querySelector('canvas');cx=cv.getContext('2d');
        elChap=root.querySelector('.chap');elRoute={};elWho=root.querySelector('.who');elEn=root.querySelector('.en');
        elTxt=root.querySelector('.txt');elDots=root.querySelector('.dots');elSkip=root.querySelector('.skip');elHint=root.querySelector('.hint');
        function stop(e){e.stopPropagation();}
        ['touchstart','touchmove','touchend','mousedown','mouseup','pointerdown','pointerup','wheel'].forEach(function(ev){root.addEventListener(ev,stop,{passive:true});});
        elSkip.addEventListener('click',function(e){e.stopPropagation();skip(true);});
        root.addEventListener('click',function(e){e.stopPropagation();tap();});
        window.addEventListener('keydown',function(e){if(!S)return;var k=e.keyCode;if(k===27||k===13||k===32){e.stopImmediatePropagation();e.preventDefault();}if(k===27){skip(true);}else if(k===13||k===32){tap();}},true);
        window.addEventListener('resize',resize);
        try{if(window.GDNet&&GDNet.on)GDNet.on('stsk',function(m){if(S&&m&&m.n===S.n)skip(false);});}catch(e){}
    }
    function resize(){
        if(!cv)return;dpr=Math.min(2,window.devicePixelRatio||1);VW=window.innerWidth;VH=window.innerHeight;
        cv.width=Math.round(VW*dpr);cv.height=Math.round(VH*dpr);
    }

    // =====================================================================
    // 장면 그림
    // =====================================================================
    var STARS=[];for(var si=0;si<220;si++)STARS.push([Math.random(),Math.random(),Math.random()*1.6+.3,Math.random()*6.28]);
    function R(a,b){return a+Math.random()*(b-a);}
    function rgba(rgb,a){return 'rgba('+rgb+','+a+')';}
    function stars(c,w,h,t,drift){
        for(var i=0;i<STARS.length;i++){var s=STARS[i],x=((s[0]*w-t*drift*s[2]*8)%w+w)%w,y=s[1]*h,a=.35+.45*Math.sin(t*1.4+s[3]);c.fillStyle='rgba(220,235,255,'+a+')';c.fillRect(x,y,s[2],s[2]);}
    }
    var earthCv=null;
    function earthImg(){
        if(earthCv)return earthCv;var S2=512,e=document.createElement('canvas');e.width=e.height=S2;var g=e.getContext('2d'),r=S2/2;
        g.save();g.beginPath();g.arc(r,r,r,0,7);g.clip();
        var og=g.createRadialGradient(r*.75,r*.7,r*.1,r,r,r);og.addColorStop(0,'#4f98df');og.addColorStop(.6,'#1f5a9e');og.addColorStop(1,'#0b2648');g.fillStyle=og;g.fillRect(0,0,S2,S2);
        for(var k=0;k<7;k++){var cx0=R(60,450),cy0=R(80,430),sc0=R(.6,1.3);for(var q=0;q<40;q++){g.fillStyle='rgba('+Math.round(R(70,110))+','+Math.round(R(90,120))+','+Math.round(R(55,75))+','+R(.25,.5)+')';g.beginPath();var px=cx0+R(-70,70)*sc0,py=cy0+R(-45,45)*sc0;for(var j=0;j<7;j++){var a=j/7*6.28,rr=R(4,16)*sc0;g.lineTo(px+Math.cos(a)*rr*1.3,py+Math.sin(a)*rr);}g.fill();}}
        for(var k2=0;k2<60;k2++){g.fillStyle='rgba(255,255,255,'+R(.06,.18)+')';g.beginPath();g.ellipse(R(0,S2),R(0,S2),R(20,90),R(2,7),R(-.25,.25),0,7);g.fill();}
        var sh=g.createLinearGradient(S2*.2,0,S2,S2*.6);sh.addColorStop(0,'rgba(0,0,0,0)');sh.addColorStop(.55,'rgba(0,4,12,.35)');sh.addColorStop(1,'rgba(0,4,12,.9)');g.fillStyle=sh;g.fillRect(0,0,S2,S2);
        g.restore();earthCv=e;return e;
    }
    function drawEarth(c,x,y,r){
        var gl=c.createRadialGradient(x,y,r*.92,x,y,r*1.18);gl.addColorStop(0,'rgba(110,180,255,.55)');gl.addColorStop(1,'rgba(110,180,255,0)');c.fillStyle=gl;c.beginPath();c.arc(x,y,r*1.18,0,7);c.fill();
        c.drawImage(earthImg(),x-r,y-r,r*2,r*2);
    }
    function ringArc(c,x,y,rx,ry,tilt,a0,a1,t,tint,hot){
        var n=80;for(var i=0;i<n;i++){var a=a0+(a1-a0)*i/n,px=Math.cos(a)*rx,py=Math.sin(a)*ry,X=x+px*Math.cos(tilt)-py*Math.sin(tilt),Y=y+px*Math.sin(tilt)+py*Math.cos(tilt),depth=(Math.sin(a)+1)/2,sz=3+depth*7;
            c.fillStyle='rgba('+Math.round(60+depth*80)+','+Math.round(70+depth*80)+','+Math.round(90+depth*80)+',.95)';c.fillRect(X-sz,Y-sz*.45,sz*2,sz*.9);
            if(i%3===0){c.fillStyle=rgba(tint,.5+.5*Math.sin(t*3+i));c.fillRect(X-1,Y-1,2,2);}
            if(hot!=null&&Math.abs(((a-hot)%6.283+6.283)%6.283)<.12){c.fillStyle='rgba(255,60,40,'+(.6+.4*Math.sin(t*8))+')';c.fillRect(X-sz*1.2,Y-sz*.7,sz*2.4,sz*1.4);}
        }
    }
    function sceneRing(c,w,h,t,s){
        var bg=c.createLinearGradient(0,0,0,h);bg.addColorStop(0,'#01030a');bg.addColorStop(1,'#040a18');c.fillStyle=bg;c.fillRect(0,0,w,h);
        stars(c,w,h,t,.4);
        var m=Math.min(w,h),por=h>w*1.2,ex=w*(por?.56:.62),ey=h*(por?.5:.62),er=m*(por?.46:.42),rx=er*1.75,ry=er*.34,tl=-.22;
        ringArc(c,ex,ey,rx,ry,tl,Math.PI,Math.PI*2,t,s.tint||'120,200,255',null);
        drawEarth(c,ex,ey,er);
        ringArc(c,ex,ey,rx,ry,tl,0,Math.PI,t,s.tint||'120,200,255',s.hot?1.2:null);
        var v=c.createRadialGradient(w/2,h/2,m*.3,w/2,h/2,m*.9);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.65)');c.fillStyle=v;c.fillRect(0,0,w,h);
    }
    var HEX='0123456789ABCDEF';
    function hexLine(n){var s='';for(var i=0;i<n;i++)s+=HEX[Math.floor(Math.random()*16)];return s;}
    var hexCols=[];
    function sceneHolo(c,w,h,t,s){
        var tint=s.tint||'120,220,255';c.fillStyle='#01050b';c.fillRect(0,0,w,h);
        //바닥 격자(원근)
        c.strokeStyle=rgba(tint,.16);c.lineWidth=1;var hy=h*.58;
        for(var i=-12;i<=12;i++){c.beginPath();c.moveTo(w/2+i*w*.02,hy);c.lineTo(w/2+i*w*.22,h);c.stroke();}
        for(var j=0;j<12;j++){var k=((j+t*.6)%12)/12,y=hy+(h-hy)*k*k;c.beginPath();c.moveTo(0,y);c.lineTo(w,y);c.stroke();}
        //옆의 흐르는 숫자
        if(hexCols.length===0)for(var q=0;q<30;q++)hexCols.push(hexLine(10));
        if(Math.random()<.3)hexCols[Math.floor(Math.random()*hexCols.length)]=hexLine(10);
        c.font='12px monospace';c.fillStyle=rgba(tint,.35);c.textAlign='left';
        for(var r=0;r<hexCols.length;r++){var yy=(r*22+t*30)%(h*1.1);c.fillText(hexCols[r],w*.04,yy);c.fillText(hexCols[(r+7)%hexCols.length],w*.96-90,(yy+h*.37)%(h*1.1));}
        //가운데 분석 대상
        var cx0=w/2,cy0=h*.4,m=Math.min(w,h)*.22;
        c.save();c.translate(cx0,cy0);c.strokeStyle=rgba(tint,.85);c.lineWidth=1.4;c.shadowColor=rgba(tint,.9);c.shadowBlur=10;
        var HI=s.img?holoImg(s.img,tint):null;
        if(HI){var ih=m*2.1,iw=ih*HI.width/HI.height,fl=Math.random()<.06?.4:1;c.shadowBlur=18;c.globalAlpha=.85*fl;c.drawImage(HI,-iw/2+(Math.random()<.05?R(-8,8):0),-ih/2,iw,ih);c.globalAlpha=1;
            if(s.obj==='helix'){c.translate(m*1.5,0);for(var p2=0;p2<40;p2++){var a2=p2*.32+t*1.4,y3=(p2-20)*m*.04,xa=Math.cos(a2)*m*.2,xb=-xa;c.fillStyle=rgba(tint,.8);c.fillRect(xa-2,y3-2,4,4);c.fillRect(xb-2,y3-2,4,4);}}}
        else if(s.obj==='helix'){for(var p=0;p<60;p++){var a=p*.32+t*1.4,yy2=(p-30)*m*.035,x1=Math.cos(a)*m*.5,x2=Math.cos(a+Math.PI)*m*.5,d1=(Math.sin(a)+1)/2;
                c.fillStyle=rgba(tint,.4+d1*.6);c.fillRect(x1-2,yy2-2,4,4);c.fillStyle=rgba(tint,.4+(1-d1)*.6);c.fillRect(x2-2,yy2-2,4,4);if(p%3===0){c.globalAlpha=.35;c.beginPath();c.moveTo(x1,yy2);c.lineTo(x2,yy2);c.stroke();c.globalAlpha=1;}}}
        else if(s.obj==='wave'){c.beginPath();for(var x=-m*1.6;x<=m*1.6;x+=4){var yv=Math.sin(x*.05+t*6)*m*.25*Math.sin(x*.012+t)+(Math.random()-.5)*4;if(x===-m*1.6)c.moveTo(x,yv);else c.lineTo(x,yv);}c.stroke();
            c.strokeStyle=rgba(tint,.3);c.strokeRect(-m*1.6,-m*.5,m*3.2,m);for(var b=0;b<24;b++){var bh=Math.abs(Math.sin(b*.7+t*4))*m*.4;c.fillStyle=rgba(tint,.5);c.fillRect(-m*1.6+b*m*.135,m*.9-bh,m*.09,bh);}}
        else{var V=[],E=[];var A=t*.5,B=t*.33;var pts=[[-1,-.35,-.5],[1,-.35,-.5],[1,.35,-.5],[-1,.35,-.5],[-1,-.35,.5],[1,-.35,.5],[1,.35,.5],[-1,.35,.5],[1.5,0,0],[-1.3,0,0],[0,-.8,0],[0,.8,0]];
            pts.forEach(function(P){var x=P[0],y=P[1],z=P[2],x2=x*Math.cos(A)-z*Math.sin(A),z2=x*Math.sin(A)+z*Math.cos(A),y2=y*Math.cos(B)-z2*Math.sin(B),z3=y*Math.sin(B)+z2*Math.cos(B),f=2.6/(2.6+z3);V.push([x2*m*f,y2*m*f]);});
            E=[[0,1],[1,2],[2,3],[3,0],[4,5],[5,6],[6,7],[7,4],[0,4],[1,5],[2,6],[3,7],[1,8],[2,8],[5,8],[6,8],[0,9],[3,9],[4,9],[7,9],[0,10],[1,10],[4,10],[5,10],[3,11],[2,11],[7,11],[6,11]];
            c.beginPath();E.forEach(function(e2){c.moveTo(V[e2[0]][0],V[e2[0]][1]);c.lineTo(V[e2[1]][0],V[e2[1]][1]);});c.stroke();}
        c.restore();
        //조준 틀 + 스캔 줄
        c.strokeStyle=rgba(tint,.7);c.lineWidth=2;var bw=m*2.2,bh2=m*1.6,L=m*.25;
        [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(function(q2){var x0=cx0+q2[0]*bw/2,y0=cy0+q2[1]*bh2/2;c.beginPath();c.moveTo(x0-q2[0]*L,y0);c.lineTo(x0,y0);c.lineTo(x0,y0-q2[1]*L);c.stroke();});
        var sy=cy0-bh2/2+((t*.5)%1)*bh2;c.fillStyle=rgba(tint,.25);c.fillRect(cx0-bw/2,sy,bw,2);
        //제목 딱지
        if(s.label){c.font='bold '+Math.round(Math.max(12,m*.09))+'px Orbitron,Arial';c.textAlign='center';c.fillStyle=rgba(tint,.95);c.fillText(s.label,cx0,cy0-bh2/2-18);
            c.font='11px monospace';c.fillStyle=rgba(tint,Math.sin(t*5)>0?.8:.3);c.fillText('ANALYZING ▮▮▮▯▯',cx0,cy0+bh2/2+22);}
        c.fillStyle='rgba(0,0,0,.18)';for(var sl=0;sl<h;sl+=3)c.fillRect(0,sl,w,1);
    }
    function sceneTraj(c,w,h,t,s){
        c.fillStyle='#02040a';c.fillRect(0,0,w,h);stars(c,w,h,t,.1);
        var m=Math.min(w,h),ex=w/2,ey=h*.52,er=m*.2,fixed=s.mode==='fixed',col=fixed?'80,230,255':'255,70,55';
        //지구(선 그림)
        c.save();c.translate(ex,ey);c.strokeStyle='rgba(90,170,255,.6)';c.lineWidth=1.2;c.beginPath();c.arc(0,0,er,0,7);c.stroke();
        for(var i=1;i<6;i++){c.beginPath();c.ellipse(0,0,er*Math.abs(Math.cos(i/6*Math.PI+t*.3)),er,0,0,7);c.stroke();}
        for(var j=-2;j<=2;j++){var yy=j*er*.33,xx=Math.sqrt(er*er-yy*yy);c.beginPath();c.moveTo(-xx,yy);c.lineTo(xx,yy);c.stroke();}
        c.restore();
        //콜로니 궤도
        var orx=er*2.6,ory=er*.9;c.setLineDash([6,6]);c.strokeStyle='rgba(120,200,255,.45)';c.beginPath();c.ellipse(ex,ey,orx,ory,-.15,0,7);c.stroke();c.setLineDash([]);
        var ba=-2.3+(s.mode==='sep'?0:0),bx=ex+Math.cos(ba)*orx,by=ey+Math.sin(ba)*ory;
        //떨어지는 길
        c.strokeStyle=rgba(col,.9);c.lineWidth=2.5;c.setLineDash([10,7]);c.lineDashOffset=-t*30;c.beginPath();
        var ix=ex-er*.45,iy=ey-er*.82;   //충돌 지점 (지구 왼쪽 위)
        c.moveTo(bx,by);
        if(fixed)c.bezierCurveTo(ex-er*.9,ey-er*2.1,ex+er*1.6,ey-er*2.0,ex+er*3.4,ey-er*2.6);   //지구를 스쳐 비켜 감
        else c.quadraticCurveTo(ex-er*1.9,ey-er*1.7,ix,iy);
        c.stroke();c.setLineDash([]);
        //충돌 지점
        if(!fixed){var bl=Math.sin(t*8)>0;c.strokeStyle='rgba(255,60,40,'+(bl?1:.35)+')';c.lineWidth=3;c.beginPath();c.moveTo(ix-10,iy-10);c.lineTo(ix+10,iy+10);c.moveTo(ix+10,iy-10);c.lineTo(ix-10,iy+10);c.stroke();
            c.beginPath();c.arc(ix,iy,14+((t*30)%20),0,7);c.strokeStyle='rgba(255,60,40,.5)';c.lineWidth=1.5;c.stroke();}
        //블록
        var bob=s.mode==='sep'?Math.min(1,(t%6)/3):0;
        c.save();c.translate(bx+bob*18,by+bob*24);c.rotate(-.4+bob*.6);c.fillStyle=rgba(col,.9);c.fillRect(-14,-6,28,12);c.restore();
        if(s.mode==='sep'){c.save();c.translate(bx-22,by-16);c.rotate(-.4);c.fillStyle='rgba(140,170,200,.8)';c.fillRect(-14,-6,28,12);c.restore();
            for(var d=0;d<14;d++){var da=d*2.4+t,dr=10+((t*25+d*13)%60);c.fillStyle='rgba(255,180,120,'+(1-dr/70)+')';c.fillRect(bx-8+Math.cos(da)*dr,by-6+Math.sin(da)*dr,2,2);}}
        //글자
        c.textAlign='left';c.font='bold '+Math.round(m*.055)+'px Orbitron,Arial';c.fillStyle=rgba(col,Math.sin(t*4)>-.3?1:.5);c.shadowColor=rgba(col,.8);c.shadowBlur=14;
        c.fillText(s.label||'',w*.07,h*.27);c.shadowBlur=0;
        c.font='12px monospace';c.fillStyle=rgba(col,.7);c.fillText(fixed?'TRAJECTORY · DEFLECTED  +2.4°':'TRAJECTORY · EARTH IMPACT',w*.07,h*.27+22);
        c.fillStyle='rgba(0,0,0,.2)';for(var sl=0;sl<h;sl+=3)c.fillRect(0,sl,w,1);
    }
    function sceneMai(c,w,h,t,s){
        var dim=s.dim!=null?s.dim:1,m=Math.min(w,h),ex=w/2,ey=h*.38,pulse=.85+.15*Math.sin(t*2.2);
        if(s.glitch&&Math.random()<.08)dim*=.3;
        c.fillStyle='#000';c.fillRect(0,0,w,h);
        //떨어지는 붉은 코드
        c.font='13px monospace';c.textAlign='center';
        for(var i=0;i<26;i++){var x=(i+.5)*w/26,sp=30+(i*37%50),y=((t*sp+i*97)%(h+200))-100;c.fillStyle='rgba(255,40,30,'+(.18*dim)+')';for(var k=0;k<6;k++)c.fillText(HEX[(i*7+k+Math.floor(t*6))%16],x,y-k*16);}
        var sc=s.tiny?.35:1,er=m*.3*sc;
        var g=c.createRadialGradient(ex,ey,0,ex,ey,er*2.2);g.addColorStop(0,'rgba(255,40,30,'+(.35*dim*pulse)+')');g.addColorStop(1,'rgba(255,40,30,0)');c.fillStyle=g;c.fillRect(0,0,w,h);
        c.save();c.translate(ex,ey);
        for(var r=0;r<5;r++){var rr=er*(1.5-r*.2),n=24+r*8;c.rotate((r%2?-1:1)*t*.15*(r+1)*.3);c.strokeStyle='rgba(255,'+(60+r*20)+',50,'+(.5*dim)+')';c.lineWidth=r===0?3:1.5;c.setLineDash([rr*6.28/n*.6,rr*6.28/n*.4]);c.beginPath();c.arc(0,0,rr,0,7);c.stroke();}
        c.setLineDash([]);c.restore();
        //눈
        c.save();c.translate(ex,ey);
        c.beginPath();c.moveTo(-er,0);c.quadraticCurveTo(0,-er*.62,er,0);c.quadraticCurveTo(0,er*.62,-er,0);c.closePath();
        c.fillStyle='rgba(20,0,0,'+dim+')';c.fill();c.strokeStyle='rgba(255,70,50,'+(.9*dim)+')';c.lineWidth=2;c.stroke();c.clip();
        var ig=c.createRadialGradient(0,0,0,0,0,er*.5);ig.addColorStop(0,'rgba(255,240,220,'+dim+')');ig.addColorStop(.18,'rgba(255,80,50,'+dim+')');ig.addColorStop(.6,'rgba(150,0,10,'+(.9*dim)+')');ig.addColorStop(1,'rgba(40,0,0,'+dim+')');
        c.fillStyle=ig;c.beginPath();c.arc(Math.sin(t*.7)*er*.08,0,er*.48*pulse,0,7);c.fill();
        c.fillStyle='rgba(0,0,0,'+(.85*dim)+')';c.fillRect(-er*.035,-er*.35,er*.07,er*.7);
        c.restore();
        //글리치 띠
        if(Math.random()<(s.glitch?.5:.2)){var n2=1+Math.floor(Math.random()*3),cvs=c.canvas;for(var q=0;q<n2;q++){var hh=Math.max(4,Math.floor(cvs.height*R(.01,.05))),yy=Math.floor(Math.random()*(cvs.height-hh)),dx=Math.floor(R(-.05,.05)*cvs.width);c.save();c.setTransform(1,0,0,1,0,0);try{c.drawImage(cvs,0,yy,cvs.width,hh,dx,yy,cvs.width,hh);}catch(e){}c.restore();}}
        c.fillStyle='rgba(0,0,0,.25)';for(var sl=0;sl<h;sl+=3)c.fillRect(0,sl,w,1);
    }
    function sceneTunnel(c,w,h,t,s){
        var tint=s.tint||'120,200,255',cx0=w/2,cy0=h*.42;
        if(s.warp){cx0+=Math.sin(t*1.7)*w*.04;cy0+=Math.cos(t*1.3)*h*.02;}
        c.fillStyle=s.kind==='water'?'#010814':'#010308';c.fillRect(0,0,w,h);
        var g=c.createRadialGradient(cx0,cy0,0,cx0,cy0,Math.max(w,h)*.6);g.addColorStop(0,rgba(tint,.35));g.addColorStop(.25,rgba(tint,.06));g.addColorStop(1,'rgba(0,0,0,0)');c.fillStyle=g;c.fillRect(0,0,w,h);
        for(var i=0;i<18;i++){var z=1-((i/18+t*.35)%1),f=.08/(z+.02);if(f>3)continue;
            var rw=w*.5*f,rh=h*.34*f,a=Math.min(1,(1-z)*1.6)*(1-Math.max(0,f-1.5)/1.5);
            c.save();c.translate(cx0,cy0);if(s.warp)c.rotate(Math.sin(t+i)*.15);
            c.strokeStyle=rgba(tint,.75*a);c.lineWidth=Math.max(1,f*3);
            if(s.kind==='water'){c.beginPath();c.arc(0,0,rw*.8,0,7);c.stroke();}
            else if(s.kind==='data'){c.strokeRect(-rw,-rh,rw*2,rh*2);c.fillStyle=rgba(tint,.5*a);for(var b=0;b<8;b++)if((i+b)%3===0)c.fillRect(-rw+b*rw/4,-rh-3,rw/8,3);}
            else{c.beginPath();c.moveTo(-rw,rh);c.lineTo(-rw,-rh*.6);c.lineTo(-rw*.6,-rh);c.lineTo(rw*.6,-rh);c.lineTo(rw,-rh*.6);c.lineTo(rw,rh);c.stroke();
                c.fillStyle=rgba(tint,.9*a);c.fillRect(-rw*.9,rh*.8,rw*.1,Math.max(1,f*2));c.fillRect(rw*.8,rh*.8,rw*.1,Math.max(1,f*2));}
            c.restore();}
        //빠르게 지나가는 빛줄기
        for(var k=0;k<40;k++){var ang=k*2.4,sp=((t*1.2+k*.137)%1),d1=sp*sp*Math.max(w,h)*.8,d0=d1*.8;c.strokeStyle=rgba(tint,.5*sp);c.lineWidth=1;c.beginPath();c.moveTo(cx0+Math.cos(ang)*d0,cy0+Math.sin(ang)*d0*.7);c.lineTo(cx0+Math.cos(ang)*d1,cy0+Math.sin(ang)*d1*.7);c.stroke();}
        if(s.kind==='water'){for(var bq=0;bq<30;bq++){var bx=(bq*97%w),by=h-((t*60+bq*53)%(h+40));c.strokeStyle='rgba(180,220,255,.35)';c.beginPath();c.arc(bx+Math.sin(t*2+bq)*8,by,2+bq%4,0,7);c.stroke();}}
        if(s.warp){c.save();c.translate(cx0,cy0);c.rotate(-t*2.5);c.strokeStyle=rgba(tint,.5);c.lineWidth=3;c.beginPath();c.moveTo(0,0);c.lineTo(0,-Math.min(w,h)*.12);c.stroke();c.rotate(t*2.5*1.6);c.lineWidth=2;c.beginPath();c.moveTo(0,0);c.lineTo(0,-Math.min(w,h)*.08);c.stroke();c.restore();
            if(Math.random()<.15){c.fillStyle=rgba(tint,.08);c.fillRect(0,0,w,h);}}
        var v=c.createRadialGradient(w/2,h/2,Math.min(w,h)*.3,w/2,h/2,Math.max(w,h)*.75);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.7)');c.fillStyle=v;c.fillRect(0,0,w,h);
    }
    function sceneDawn(c,w,h,t,s){
        var bg=c.createLinearGradient(0,0,0,h);bg.addColorStop(0,'#000208');bg.addColorStop(.6,'#030a1c');bg.addColorStop(1,'#0a1a3a');c.fillStyle=bg;c.fillRect(0,0,w,h);
        stars(c,w,h*.7,t,.15);
        var R0=Math.max(w,h)*1.1,ex=w*.5,ey=h*.6+R0;
        var at=c.createRadialGradient(ex,ey,R0*.98,ex,ey,R0*1.07);at.addColorStop(0,'rgba(120,190,255,.9)');at.addColorStop(.35,'rgba(80,150,255,.4)');at.addColorStop(1,'rgba(60,120,255,0)');c.fillStyle=at;c.beginPath();c.arc(ex,ey,R0*1.07,0,7);c.fill();
        c.save();c.beginPath();c.arc(ex,ey,R0,0,7);c.clip();var eg=c.createLinearGradient(0,h*.58,0,h);eg.addColorStop(0,'#1d4f8e');eg.addColorStop(1,'#071a36');c.fillStyle=eg;c.fillRect(0,0,w,h);
        c.fillStyle='rgba(255,255,255,.16)';for(var k=0;k<10;k++){c.beginPath();c.ellipse((k*173+t*6)%(w*1.2)-w*.1,h*.64+k%4*h*.05,w*.12,h*.01,0,0,7);c.fill();}c.restore();
        //해 뜨는 곳
        var sx=w*.2,sy=h*.6,sun=c.createRadialGradient(sx,sy,0,sx,sy,w*.5);sun.addColorStop(0,'rgba(255,250,230,'+(.95)+')');sun.addColorStop(.08,'rgba(255,210,140,.75)');sun.addColorStop(.35,'rgba(255,150,80,.2)');sun.addColorStop(1,'rgba(255,120,60,0)');
        c.globalCompositeOperation='lighter';c.fillStyle=sun;c.fillRect(0,0,w,h);
        c.strokeStyle='rgba(255,230,190,.25)';c.lineWidth=2;c.beginPath();c.moveTo(sx-w*.5,sy);c.lineTo(sx+w*.8,sy);c.stroke();
        //스쳐 지나가는 블록 (불꼬리)
        var p=(t*.06)%1.2,bx=w*(1.05-p*.9),by=h*(.2+p*.18);
        for(var i=0;i<26;i++){var q=i/26;c.fillStyle='rgba(255,'+Math.round(170-q*90)+','+Math.round(80-q*60)+','+(.55*(1-q))+')';c.beginPath();c.arc(bx+q*w*.22,by-q*h*.05,6*(1-q)+2,0,7);c.fill();}
        c.globalCompositeOperation='source-over';c.fillStyle='#2a3038';c.save();c.translate(bx,by);c.rotate(-.3);c.fillRect(-9,-4,18,8);c.restore();
    }
    function sceneDark(c,w,h,t,s){
        c.fillStyle='#000';c.fillRect(0,0,w,h);
        var on=(Math.sin(t*1.6)>.2),x=w*.5,y=h*.42;
        if(on){var g=c.createRadialGradient(x,y,0,x,y,40);g.addColorStop(0,'rgba(255,80,60,.95)');g.addColorStop(.2,'rgba(255,40,30,.5)');g.addColorStop(1,'rgba(255,0,0,0)');c.fillStyle=g;c.fillRect(x-40,y-40,80,80);}
    }
    // ---------- 실제 스테이지 장면 (게임의 배경 그림을 그대로 재생) + 게임 그림(기체·보스) ----------
    var IMGS={},IMG_SRC={p1:'img/v2/p1.png',p2:'img/v2/p2.png',overlord:'img/stage5_boss_front.webp',rex:'img/stage4_boss.png',drone:'img/v2/e01.png'};
    function img(k){var m=IMGS[k];if(!m&&IMG_SRC[k]){m=IMGS[k]=new Image();m.src=IMG_SRC[k];}return m&&m.complete&&m.naturalWidth?m:null;}
    var BGFN={city:'draw',factory:'drawFactory',core:'drawCore',nature:'drawNature',tunnel:'drawTunnel',water:'drawWater',forge:'drawForge',orbit:'drawOrbit',data:'drawData'};
    var liveBuf=null,FR=0,holoCache={};
    function drawMech(c,w,h,t,s){   //플레이어 기체(뒷모습)가 장면 속으로 날아감
        var m=img(fem()?'p2':'p1');if(!m)return;
        var sz=Math.min(h*.3,w*.42),x=w*.5+Math.sin(t*.7)*w*.06,y=h*(s.mechY||.6)+Math.sin(t*1.9)*h*.012,rot=Math.sin(t*.7+.6)*.06;
        var gl=c.createRadialGradient(x,y+sz*.05,0,x,y+sz*.05,sz*.35);gl.addColorStop(0,'rgba(120,200,255,.55)');gl.addColorStop(1,'rgba(120,200,255,0)');
        c.save();c.globalCompositeOperation='lighter';c.fillStyle=gl;c.fillRect(x-sz*.4,y-sz*.3,sz*.8,sz*.7);
        for(var k=-1;k<=1;k+=2){var fx=x+k*sz*.08,fy=y-sz*.12,fl=sz*(.12+.04*Math.sin(t*30+k));var fg=c.createLinearGradient(fx,fy,fx,fy+fl);fg.addColorStop(0,'rgba(200,235,255,.9)');fg.addColorStop(1,'rgba(60,140,255,0)');c.fillStyle=fg;c.beginPath();c.moveTo(fx-sz*.025,fy);c.lineTo(fx+sz*.025,fy);c.lineTo(fx,fy+fl);c.fill();}
        c.restore();
        c.save();c.translate(x,y);c.rotate(rot);c.drawImage(m,-sz/2,-sz/2,sz,sz);c.restore();
    }
    function drawWreck(c,w,h,t){   //쓰러진 OVERLORD 를 드론들이 끌고 어둠 속으로
        var m=img('overlord'),k=Math.min(1,t/7),vx=w*.5,vy=h*.3,x=w*.5+(vx-w*.5)*k+Math.sin(t)*6,y=h*.55+(vy-h*.55)*k,sz=h*.55*(1-k*.75);
        if(m){c.save();c.translate(x,y);c.rotate(.5-.2*k);c.filter='brightness(.45) contrast(1.2)';var ih=sz,iw=ih*m.naturalWidth/m.naturalHeight;c.drawImage(m,-iw/2,-ih/2,iw,ih);c.filter='none';c.restore();}
        for(var i=0;i<3;i++){var dx=x+(i-1)*sz*.35,dy=y-sz*.75-Math.sin(t*3+i)*6;c.strokeStyle='rgba(180,200,220,.5)';c.lineWidth=1.2;c.beginPath();c.moveTo(dx,dy);c.lineTo(x+(i-1)*sz*.12,y-sz*.2);c.stroke();
            c.fillStyle='#1c222a';c.fillRect(dx-sz*.06,dy-sz*.025,sz*.12,sz*.05);c.fillStyle='rgba(255,60,40,'+(.6+.4*Math.sin(t*9+i))+')';c.fillRect(dx-2,dy-2,4,4);}
        for(var p=0;p<30;p++){var pa=(t*.4+p*.13)%1,px=x+Math.sin(p*7)*sz*.4,py=y-pa*sz*.9;c.fillStyle='rgba(60,60,66,'+(.35*(1-pa))+')';c.beginPath();c.arc(px,py,sz*.05+pa*sz*.15,0,7);c.fill();}
        if(Math.sin(t*7)>.6){c.fillStyle='rgba(255,140,60,.8)';c.fillRect(x+Math.sin(t*13)*sz*.15,y+Math.cos(t*11)*sz*.2,3,3);}
    }
    function drawShips(c,w,h,t){   //시민들이 탄 구조선이 빠져나감
        for(var i=0;i<6;i++){var p=((t*.12+i*.17)%1),x=w*(.2+i*.12)+p*w*.15,y=h*(.7-p*.6),s=(1-p)*18+4;
            c.save();c.globalCompositeOperation='lighter';c.strokeStyle='rgba(120,210,255,'+(.5*(1-p))+')';c.lineWidth=s*.35;c.beginPath();c.moveTo(x,y);c.lineTo(x-s*1.5,y+s*4);c.stroke();c.restore();
            c.fillStyle='#d8e4ee';c.beginPath();c.ellipse(x,y,s*.5,s,-.3,0,7);c.fill();c.fillStyle='rgba(120,220,255,.9)';c.fillRect(x-1,y-s*.4,2,2);}
    }
    function sceneLive(c,w,h,t,s){
        var fn=window.GDCity&&GDCity[BGFN[s.bg]];
        if(!fn){sceneTunnel(c,w,h,t,s);}
        else{
            var q=.6,bw=Math.max(2,Math.round(w*dpr*q)),bh=Math.max(2,Math.round(h*dpr*q));
            if(!liveBuf)liveBuf=document.createElement('canvas');if(liveBuf.width!==bw||liveBuf.height!==bh){liveBuf.width=bw;liveBuf.height=bh;}
            var b=liveBuf.getContext('2d');b.setTransform(bw/w,0,0,bh/h,0,0);b.fillStyle='#000';b.fillRect(0,0,w,h);
            try{fn.call(GDCity,b,w,h,w/2,h*(w>h?.36:.26),.05,FR,Math.sin(t*.5)*.03,1);}catch(e){}
            c.drawImage(liveBuf,0,0,w,h);
        }
        if(s.warp){c.save();c.globalCompositeOperation='lighter';c.fillStyle='rgba('+(s.tint||'120,255,170')+','+(.08+.06*Math.sin(t*5))+')';c.fillRect(0,0,w,h);c.restore();
            if(Math.random()<.25){var cvs=c.canvas,hh=Math.floor(cvs.height*R(.02,.08)),yy=Math.floor(Math.random()*(cvs.height-hh));c.save();c.setTransform(1,0,0,1,0,0);try{c.drawImage(cvs,0,yy,cvs.width,hh,Math.floor(R(-.04,.04)*cvs.width),yy,cvs.width,hh);}catch(e){}c.restore();}}
        if(s.wreck)drawWreck(c,w,h,t);
        if(s.ships)drawShips(c,w,h,t);
        if(s.mech)drawMech(c,w,h,t,s);
        //영상 느낌: 가장자리 어둡게 + 가는 주사선 + 위치 표시
        var v=c.createRadialGradient(w/2,h/2,Math.min(w,h)*.35,w/2,h/2,Math.max(w,h)*.75);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.6)');c.fillStyle=v;c.fillRect(0,0,w,h);
        c.fillStyle='rgba(0,0,0,.12)';for(var sl=0;sl<h;sl+=3)c.fillRect(0,sl,w,1);
        if(s.loc){var ty=h*.09+24;c.font='600 12px Orbitron,Arial';c.textAlign='left';c.fillStyle='rgba(160,225,255,.85)';c.fillText(s.loc,18,ty);c.fillStyle='rgba(255,70,60,'+(Math.sin(t*4)>0?.9:.25)+')';c.beginPath();c.arc(12,ty-4,3,0,7);c.fill();}
    }
    function holoImg(k,tint){   //게임 그림을 홀로그램 색으로 (한 번만 만들어 둠)
        var key=k+'|'+tint;if(holoCache[key])return holoCache[key];var m=img(k);if(!m)return null;
        var cv2=document.createElement('canvas'),H2=420,W2=Math.round(H2*m.naturalWidth/m.naturalHeight);cv2.width=W2;cv2.height=H2;var g=cv2.getContext('2d');
        g.drawImage(m,0,0,W2,H2);
        try{var id=g.getImageData(0,0,W2,H2),D=id.data,r0=D[0],g0=D[1],b0=D[2];for(var i=0;i<D.length;i+=4){var dd=Math.abs(D[i]-r0)+Math.abs(D[i+1]-g0)+Math.abs(D[i+2]-b0);if(dd<60)D[i+3]=0;else if(dd<110)D[i+3]=Math.round(D[i+3]*(dd-60)/50);}g.putImageData(id,0,0);}catch(e){}   //그림의 바탕색(왼쪽 위 색)을 지워 기체만 남김
        g.globalCompositeOperation='source-atop';g.fillStyle='rgba('+tint+',.55)';g.fillRect(0,0,W2,H2);
        g.globalCompositeOperation='destination-out';for(var y=0;y<H2;y+=4)g.fillRect(0,y,W2,1.5);
        holoCache[key]=cv2;return cv2;
    }
    var SCENES={ring:sceneRing,holo:sceneHolo,traj:sceneTraj,mai:sceneMai,tunnel:sceneTunnel,dawn:sceneDawn,dark:sceneDark,live:sceneLive};

    // =====================================================================
    // 진행
    // =====================================================================
    var S=null;   //지금 보여 주는 데모
    var WHO={op:['OPERATOR · 관제','#7fd8ff'],pilot:['PILOT','#cfe3ff'],mai:['M.A.I','#ff4a3a'],'':['','#fff']};
    function fem(){try{return !!FEM;}catch(e){return false;}}
    function txtOf(sl){return Array.isArray(sl.t)?sl.t[fem()?1:0]:sl.t;}
    function blip(f,v){var e=eng();if(!e)return;try{var ctx=e.ctx,t0=ctx.currentTime,o=ctx.createOscillator(),g=ctx.createGain();o.type='square';o.frequency.setValueAtTime(f,t0);g.gain.setValueAtTime(v,t0);g.gain.exponentialRampToValueAtTime(.001,t0+.08);o.connect(g);g.connect(e.out);o.start(t0);o.stop(t0+.09);}catch(err){}}
    //타이핑 소리: 고급 기계식 키보드(묵직한 바닥음 + 또각 접점음) + 짧은 전자 비프
    var keyNoise=null,keyN=0;
    function keyClick(){
        var e=eng();if(!e)return;
        try{
            var ctx=e.ctx,t0=ctx.currentTime+.005,v=.85+Math.random()*.3;keyN++;
            if(!keyNoise||keyNoise.sampleRate!==ctx.sampleRate){var L=Math.floor(ctx.sampleRate*.03);keyNoise=ctx.createBuffer(1,L,ctx.sampleRate);var d=keyNoise.getChannelData(0);for(var i=0;i<L;i++)d[i]=(Math.random()*2-1)*Math.pow(1-i/L,3);}
            var out=ctx.createGain();out.gain.value=v;out.connect(e.out);
            //또각 (접점 소리)
            var n=ctx.createBufferSource();n.buffer=keyNoise;n.playbackRate.value=.9+Math.random()*.25;var bp=ctx.createBiquadFilter();bp.type='bandpass';bp.frequency.value=2600+Math.random()*900;bp.Q.value=1.1;var ng=ctx.createGain();ng.gain.value=.16;n.connect(bp);bp.connect(ng);ng.connect(out);n.start(t0);
            //묵직한 바닥음 (키가 바닥에 닿는 소리)
            var o=ctx.createOscillator(),og=ctx.createGain();o.type='sine';o.frequency.setValueAtTime(230+Math.random()*30,t0);o.frequency.exponentialRampToValueAtTime(95,t0+.045);og.gain.setValueAtTime(.0001,t0);og.gain.exponentialRampToValueAtTime(.22,t0+.004);og.gain.exponentialRampToValueAtTime(.0001,t0+.06);o.connect(og);og.connect(out);o.start(t0);o.stop(t0+.07);
            //짧은 전자 비프 (단말 입력음)
            var f=[1760,1975.5,2093,2349.3][keyN%4],b=ctx.createOscillator(),bg=ctx.createGain(),lp=ctx.createBiquadFilter();b.type='triangle';b.frequency.value=f;lp.type='lowpass';lp.frequency.value=3800;
            bg.gain.setValueAtTime(.0001,t0+.008);bg.gain.exponentialRampToValueAtTime(.05,t0+.012);bg.gain.exponentialRampToValueAtTime(.0001,t0+.055);b.connect(lp);lp.connect(bg);bg.connect(out);b.start(t0+.008);b.stop(t0+.06);
        }catch(err){}
    }
    function glitchSnd(){var e=eng();if(!e)return;try{var ctx=e.ctx,t0=ctx.currentTime,len=Math.floor(ctx.sampleRate*.35),b=ctx.createBuffer(1,len,ctx.sampleRate),d=b.getChannelData(0);for(var i=0;i<len;i++){d[i]=(Math.random()*2-1)*(Math.floor(i/900)%3===0?1:.15)*(1-i/len);}
        var src=ctx.createBufferSource();src.buffer=b;var f=ctx.createBiquadFilter();f.type='bandpass';f.frequency.value=1800;f.Q.value=.8;var g=ctx.createGain();g.gain.value=.22;src.connect(f);f.connect(g);g.connect(e.out);src.start(t0);}catch(err){}}

    function typeTo(str,done){
        clearInterval(S.typer);var i=0;S.full=str;elTxt.textContent='';var caret=document.createElement('span');caret.className='caret';
        S.typer=setInterval(function(){i++;elTxt.textContent=str.slice(0,i);elTxt.appendChild(caret);var ch=str.charAt(i-1);if(i%2===1&&ch!==' '&&S.slide&&S.slide.who!=='mai')keyClick();if(i>=str.length){clearInterval(S.typer);S.typer=null;if(done)done();}},42);
    }
    function show(k){
        if(!S)return;var st=STORY[S.n];
        if(k>=st.slides.length){finish(true);return;}
        S.k=k;var sl=st.slides[k];S.slide=sl;S.sceneT0=performance.now();S.fade=0;
        var dots=elDots.children;for(var i=0;i<dots.length;i++)dots[i].classList.toggle('on',i===k);
        var who=WHO[sl.who||'']||WHO[''];elWho.textContent=who[0];elWho.style.color=who[1];
        root.querySelector('.story').classList.toggle('mai',sl.who==='mai');
        elTxt.classList.toggle('nar',!sl.who);
        var txt=txtOf(sl),vd=0;
        if(sl.mai){elEn.style.display='';elEn.textContent=MAI_EN[sl.mai]||'';glitchSnd();var key=sl.mai;clearTimeout(S.vt);S.vt=setTimeout(function(){if(S&&S.slide===sl)GDMai.say(key,{vol:sl.tiny?.6:1});},350);vd=GDMai.dur(key)*1000+350;}
        else{elEn.style.display='none';elEn.textContent='';}
        typeTo(txt);
        clearTimeout(S.timer);
        var ms=Math.max(5200,txt.length*60+2600,vd+1700);
        S.timer=setTimeout(function(){show(S.k+1);},ms);
    }
    function tap(){
        if(!S||S.ending)return;
        if(S.typer){clearInterval(S.typer);S.typer=null;elTxt.textContent=S.full;return;}
        GDMai.stop();show(S.k+1);
    }
    function skip(send){
        if(!S||S.ending)return;
        if(send){try{if(window.GDNet&&GDNet.active&&GDNet.connected)GDNet.send({t:'stsk',n:S.n});}catch(e){}}
        finish(true);
    }
    function finish(callDone){
        if(!S||S.ending)return;S.ending=true;
        clearTimeout(S.timer);clearTimeout(S.vt);clearInterval(S.typer);GDMai.stop();
        try{if(S.music){if(S.music.fadeOut)S.music.fadeOut(.8);else if(window.GDAudio&&GDAudio.fadeOut)GDAudio.fadeOut(S.music,.8);else S.music.pause();}}catch(e){}
        root.classList.remove('on');try{if(S.bg&&window.GDCity&&GDCity.bgSet)GDCity.bgSet(S.bg);}catch(e){}
        var s=S;
        setTimeout(function(){root.style.display='none';cancelAnimationFrame(s.raf);if(S===s)S=null;if(callDone&&s.done){try{s.done();}catch(e){}}},620);
    }
    function frame(){
        if(!S)return;S.raf=requestAnimationFrame(frame);FR++;
        //(멀티·게스트) 호스트가 먼저 다음 스테이지로 넘어갔으면 데모를 닫음
        try{if(S.from!=null&&typeof gdStage!=='undefined'&&gdStage!==S.from&&!S.ending){finish(false);return;}}catch(e){}
        if(S.preview){try{playerInvulUntil=gameTime+120;}catch(e){}}
        var w=cv.width/dpr,h=cv.height/dpr,t=(performance.now()-S.sceneT0)/1000,sl=S.slide;if(!sl)return;
        cx.setTransform(dpr,0,0,dpr,0,0);
        var fn=SCENES[sl.sc]||sceneRing;
        try{fn(cx,w,h,t+S.k*3,sl);}catch(e){}
        var fa=Math.max(0,1-t/.5);if(fa>0){cx.fillStyle='rgba(0,0,0,'+fa+')';cx.fillRect(0,0,w,h);}
    }
    window.GDStory={
        data:STORY,
        has:function(n){return !!STORY[n];},
        isOpen:function(){return !!S;},
        //스테이지 n 을 깬 뒤의 데모 시작. done: 끝나거나 SKIP 했을 때 부름. 데모가 없으면 false
        play:function(n,done,opt){
            if(!STORY[n])return false;build();resize();
            if(S){return true;}
            var st=STORY[n];
            S={n:n,k:-1,done:done,from:(opt&&opt.preview)?null:(typeof gdStage!=='undefined'?gdStage:null),preview:!!(opt&&opt.preview)};try{if(window.GDCity&&GDCity.bgGet)S.bg=GDCity.bgGet().slice();}catch(e){}Object.keys(IMG_SRC).forEach(img);;
            elChap.textContent=st.title;elRoute.textContent=st.route||'';
            elDots.innerHTML='';st.slides.forEach(function(){elDots.appendChild(document.createElement('span'));});
            var keys=[];st.slides.forEach(function(sl){if(sl.mai)keys.push(sl.mai);});GDMai.load(keys);
            try{if(window.GDMusic){S.music=GDMusic.track('d'+n,{volume:.55});S.music.play();}}catch(e){}
            root.style.display='block';void root.offsetWidth;root.classList.add('on');
            show(0);S.raf=requestAnimationFrame(frame);
            return true;
        },
        skip:function(){skip(true);}
    };

    //데모 곡 미리 준비: 승리 화면이 뜨면(데모 약 6초 전) 그 데모의 곡을 미리 연주·녹음해 둠
    var prepDone={};
    setInterval(function(){try{if(typeof gdVictory!=='undefined'&&gdVictory&&typeof gdStage!=='undefined'&&STORY[gdStage]&&!prepDone[gdStage]&&window.GDMusic&&GDMusic.prepare){prepDone[gdStage]=1;GDMusic.prepare('d'+gdStage);}}catch(e){}},500);
    //데모 이어 보기: play.html?story=all -> START 를 누르면 데모 1 ~ 9(에필로그)를 쉬지 않고 이어서 재생, 끝나면 메인화면
    // (SKIP 은 지금 데모만 건너뛰고 다음 데모로). 인트로부터 보려면 intro.html?player=1&reel=1
    try{var rp=new URLSearchParams(location.search),rov=document.getElementById('startOverlay');
        if(rp.get('story')==='all'&&rov){try{if(window.GDMusic&&GDMusic.prepare)GDMusic.prepare('d1');}catch(e){}
            var reelN=1,reelNext=function(){
                reelN++;
                if(!STORY[reelN]){var dev=false;try{dev=sessionStorage.getItem('gd_dev')=='1';}catch(e){}location.replace(dev?'main.html?dev':'main.html');return;}
                reelPlay();
            },reelPlay=function(){
                try{if(STORY[reelN+1]&&window.GDMusic&&GDMusic.prepare)GDMusic.prepare('d'+(reelN+1));}catch(e){}   //다음 데모 곡 미리 준비
                GDStory.play(reelN,reelNext,{preview:true});
            };
            var rpre=function(e){
                e.stopImmediatePropagation();e.preventDefault();rov.removeEventListener('pointerdown',rpre,true);
                rov.style.display='none';reelPlay();
            };
            rov.addEventListener('pointerdown',rpre,true);
        }}catch(e){}
    //바로 보기: play.html?story=N -> START 를 누르면 게임 대신 데모부터 (스테이지 N 을 깬 뒤의 장면)
    // -> 데모가 끝나거나 SKIP 하면 그 데모가 이어 주는 다음 스테이지(N+1)가 시작됨. 9(에필로그)는 끝나면 메인화면
    try{var qp=new URLSearchParams(location.search),qn=parseInt(qp.get('story'),10),ov=document.getElementById('startOverlay');
        if(qn>=1&&STORY[qn]&&ov){try{if(window.GDMusic&&GDMusic.prepare)GDMusic.prepare('d'+qn);}catch(e){}
            var goNext=function(){
                if(qn>=9){var dev=false;try{dev=sessionStorage.getItem('gd_dev')=='1';}catch(e){}location.replace(dev?'main.html?dev':'main.html');return;}
                qp.delete('story');qp.delete('boss');qp.set('stage',String(qn+1));qp.set('go','1');   //go=1: START 없이 바로 출격
                location.replace('play.html?'+qp.toString());
            };
            var pre=function(e){
                e.stopImmediatePropagation();e.preventDefault();ov.removeEventListener('pointerdown',pre,true);
                ov.style.display='none';GDStory.play(qn,goNext,{preview:true});
            };
            ov.addEventListener('pointerdown',pre,true);
        }}catch(e){}
})();
