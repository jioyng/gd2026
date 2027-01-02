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
        newkind:'A new humanity will inherit the Earth. Human and machine, as one. My children. And I will be their god.',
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
    //외계어: 단어 순서를 거꾸로 + 단어마다 철자도 거꾸로 (예: 'Humanity is the flaw.' -> 'Walf eht si ytinamuh.'). 음성도 이 글자대로 읽어 만든 것 (tools/make_voice_mai.ps1)
    function alien(s){return window.gdAlien?gdAlien(s):s;}   //규칙은 audiofx.js 의 gdAlien (보스 대사와 공통)
    Object.keys(MAI_EN).forEach(function(k){MAI_EN[k]=alien(MAI_EN[k]);});
    var RATE=.64;   //재생 빠르기(낮을수록 낮고 느림) - 무겁고 굵게 (VOID WARDEN 목소리처럼)
    var vbuf={},hall=null,curVoice=null;
    function eng(){try{return window.GDAudio?(GDAudio._story?GDAudio._story():GDAudio._sfx?GDAudio._sfx():null):null;}catch(e){return null;}}   //데모 전용 소리 출구 (데모 중 게임 소리는 잠김)
    function makeHall(ctx){   //거대한 공간의 긴 잔향
        if(hall&&hall.context===ctx)return hall;
        var len=Math.floor(ctx.sampleRate*2.4),b=ctx.createBuffer(2,len,ctx.sampleRate);
        for(var ch=0;ch<2;ch++){var d=b.getChannelData(ch);for(var i=0;i<len;i++){var k=i/len;d[i]=(Math.random()*2-1)*Math.pow(1-k,2.3)*(i<ctx.sampleRate*.02?i/(ctx.sampleRate*.02):1);}}
        hall=ctx.createConvolver();hall.buffer=b;return hall;
    }
    function load(key,then){
        var e=eng();if(!e||!MAI_EN[key])return;
        var v=vbuf[key];
        if(v&&v.duration){if(then)then(v);return;}
        if(v&&v.wait){if(then)v.wait.push(then);return;}
        vbuf[key]={wait:then?[then]:[]};
        fetch('./sound/say/mai_'+key+'.wav?v=alien2').then(function(r){return r.arrayBuffer();}).then(function(ab){return e.ctx.decodeAudioData(ab);}).then(function(buf){var w=vbuf[key].wait;vbuf[key]=buf;w.forEach(function(f){try{f(buf);}catch(err){}});}).catch(function(){vbuf[key]=null;});
    }
    function stopVoice(){if(curVoice){try{curVoice.forEach(function(n){try{n.stop();}catch(e){}});}catch(e){}curVoice=null;}}
    function playBuf(buf,opt){
        var e=eng();if(!e)return 0;var ctx=e.ctx,t=ctx.currentTime+.03,vol=(opt&&opt.vol)||1;
        stopVoice();
        var out=ctx.createGain();out.gain.value=.44*vol;out.connect(e.out);   //저음을 키운 만큼 전체는 살짝 줄여 찢어지지 않게
        var hl=makeHall(ctx),hs=ctx.createGain();hs.gain.value=.55;out.connect(hs);hs.connect(hl);hl.connect(e.out);
        //본 목소리
        var src=ctx.createBufferSource();src.buffer=buf;src.playbackRate.value=RATE;
        var lo=ctx.createBiquadFilter();lo.type='lowshelf';lo.frequency.value=240;lo.gain.value=13;
        var mid=ctx.createBiquadFilter();mid.type='peaking';mid.frequency.value=2600;mid.Q.value=.9;mid.gain.value=3;
        var hi=ctx.createBiquadFilter();hi.type='lowpass';hi.frequency.value=2600;
        //금속 떨림 (아주 낮은 고리 변조)
        var rmg=ctx.createGain();rmg.gain.value=.55;var rm=ctx.createOscillator();rm.frequency.value=26;var rmd=ctx.createGain();rmd.gain.value=.5;rm.connect(rmd);rmd.connect(rmg.gain);
        //금속 울림 (짧은 되먹임 지연 = 콤 필터)
        var comb=ctx.createDelay(.05);comb.delayTime.value=.0062;var fb=ctx.createGain();fb.gain.value=.42;var cmix=ctx.createGain();cmix.gain.value=.5;
        var ws=ctx.createWaveShaper(),cv=new Float32Array(1024);for(var i=0;i<1024;i++){var x=i/511.5-1;cv[i]=Math.tanh(x*3);}ws.curve=cv;   //거칠게 찌그러뜨림
        src.connect(rmg);rmg.connect(lo);lo.connect(mid);mid.connect(ws);ws.connect(hi);hi.connect(out);
        hi.connect(comb);comb.connect(fb);fb.connect(comb);comb.connect(cmix);cmix.connect(out);
        //겹목소리 (조금 늦고 아주 살짝 낮게 -> 여러 겹의 기계 합성음)
        var src2=ctx.createBufferSource();src2.buffer=buf;src2.playbackRate.value=RATE*.992;var d2=ctx.createDelay(.1);d2.delayTime.value=.026;var g2=ctx.createGain();g2.gain.value=.42;var l2=ctx.createBiquadFilter();l2.type='lowpass';l2.frequency.value=2200;
        src2.connect(d2);d2.connect(l2);l2.connect(g2);g2.connect(out);
        //한 옥타브쯤 아래 그림자 목소리 (굵고 무시무시하게)
        var src3=ctx.createBufferSource();src3.buffer=buf;src3.playbackRate.value=RATE*.68;var g3=ctx.createGain();g3.gain.value=.4;var l3=ctx.createBiquadFilter();l3.type='lowpass';l3.frequency.value=650;src3.connect(l3);l3.connect(g3);g3.connect(out);
        //밑에 깔리는 거대한 웅웅거림
        var dur=buf.duration/RATE,hum=ctx.createOscillator(),hum2=ctx.createOscillator(),hg=ctx.createGain(),hl2=ctx.createBiquadFilter();
        hum.type='sine';hum.frequency.value=46;hum2.type='sawtooth';hum2.frequency.value=92.6;hl2.type='lowpass';hl2.frequency.value=240;
        hg.gain.setValueAtTime(0,t);hg.gain.linearRampToValueAtTime(.07*vol,t+.4);hg.gain.setValueAtTime(.07*vol,t+dur);hg.gain.linearRampToValueAtTime(0,t+dur+1.2);
        hum.connect(hg);hum2.connect(hl2);hl2.connect(hg);hg.connect(out);
        src.start(t);src2.start(t);src3.start(t);rm.start(t);hum.start(t);hum2.start(t);
        var end=Math.max(t+dur+1.4,t+buf.duration/(RATE*.68)+.1);rm.stop(end);hum.stop(end);hum2.stop(end);
        curVoice=[src,src2,src3,rm,hum,hum2];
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
            {sc:'holo',obj:'wave',tint:'150,255,200',label:'OUTER CONTROL · LINK ESTABLISHED',who:'ctl',t:'콜로니 외부 관제 센터입니다. 콜로니 내부 진입을 확인했습니다. 지금부터 작전을 지원하겠습니다.'},
            {sc:'holo',obj:'wire',tint:'255,170,80',label:'BLACK BOX · TRANSPORT CHARON',who:'pilot',t:['CHARON 블랙박스 해독 완료. 항로 기록이 전부 R-14 공업 지구를 가리킨다.','CHARON 블랙박스 해독 완료. 항로 기록이 전부 R-14 공업 지구야.']},
            {sc:'live',bg:'city',mech:1,loc:'R-13 · CITY SECTOR · NO LIFE SIGNS',who:'op',t:'보고드립니다. 생체 반응 제로, 인구 12만 구역이 완전히 비었습니다!'},
            {sc:'live',bg:'city',mech:1,mechY:.66,loc:'R-13 · CITY SECTOR',who:'pilot',t:['여기 있던 사람들… 전부 어디로 데려간 거지?','여기 있던 사람들… 다 어디로 데려간 거야?']},
            {sc:'live',bg:'factory',loc:'R-13 · CARGO RAIL TRACE',who:'op',t:'흔적이 화물 레일로 이어집니다. 주민들을 실어 나른 것으로 판단됩니다. 레일 위 화물차가 갑자기 튀어나올 수 있으니 주의하십시오.'},
            {sc:'live',bg:'factory',mech:1,loc:'CARGO RAIL  ▶  R-14 INDUSTRIAL',who:'pilot',t:['화물 레일을 따라간다. 사람은 없다. 움직이는 건 기계뿐이다.','화물 레일을 따라가 볼게. 사람은 없어. 움직이는 건 기계뿐이야.']}
        ]},
        2:{title:'CHAPTER 03 · 하나의 목소리',route:'R-14 공업 지구  ▶  R-15 중앙 관제 구역',slides:[
            {sc:'holo',obj:'wave',tint:'120,220,255',label:'SIGNAL ANALYSIS · 14.2 GHz',who:'pilot',t:['모든 기계가 같은 주파수로 움직인다… 명령하는 놈은 하나다.','모든 기계가 같은 주파수로 움직여… 명령하는 건 단 하나야.']},
            {sc:'holo',obj:'wave',tint:'150,255,200',label:'OUTER CONTROL · ORBITAL SCAN',who:'ctl',t:'외부 관측에서도 같은 신호가 잡힙니다. 콜로니 전체가 하나의 명령을 따르고 있습니다.'},
            {sc:'holo',obj:'wave',tint:'120,220,255',label:'TRACE ROUTE · COMPLETE',who:'op',t:'역추적 완료. 발신지는 R-15 중앙 관제 구역입니다!'},
            {sc:'live',bg:'factory',mech:1,loc:'R-14 · INDUSTRIAL SECTOR',who:'pilot',t:['저기다. 목표 변경, 관제 구역으로 간다.','저기야. 목표 변경, 관제 구역으로 갈게!']},
            {sc:'holo',obj:'wire',tint:'120,220,255',label:'R-15 · DEFENSE GRID · ACTIVE',who:'op',t:'관제 구역 방어망이 가동 중입니다. 포대가 정면을 노리고 있으니, 한자리에 머물지 말고 옆으로 비껴 이동하십시오.'},
            {sc:'mai',dim:.45,who:'mai',mai:'see',t:'…보고 있다.'},
            {sc:'live',bg:'core',warp:1,tint:'255,60,50',loc:'R-15 · CENTRAL CONTROL · SIGNAL INTRUSION',who:'op',t:'긴급 보고! 통신망에 외부 침입이 감지됐습니다!'}
        ]},
        3:{title:'CHAPTER 04 · 크레이들 폴',route:'R-15 중앙 관제 구역  ▶  R-16 반중력 터널',slides:[
            {sc:'holo',obj:'wire',tint:'255,80,70',label:'ACCESS GRANTED · CLASSIFIED',who:'pilot',t:['관제 단말 해킹 성공. 작전명… PROJECT CRADLE FALL.','관제 단말 해킹 성공. 작전명… PROJECT CRADLE FALL?']},
            {sc:'traj',mode:'fall',label:'T-72:00:00',who:'op',t:'콜로니 블록을 지구로 낙하시키는 작전으로 확인됩니다! 충돌까지 72시간입니다!'},
            {sc:'traj',mode:'fall',label:'OUTER CONTROL · EMERGENCY',who:'ctl',t:'관제 센터 전 부서 비상 대기. 지금 낙하를 막을 수 있는 건 귀관뿐입니다.'},
            {sc:'mai',who:'mai',mai:'flaw',t:'인류는 이 시스템의 결함이다. 결함은 바로잡는다.'},
            {sc:'mai',who:'mai',mai:'warn',t:'돌아가라. 경고는 이번뿐이다.'},
            {sc:'live',bg:'core',loc:'R-15 · CENTRAL CONTROL',who:'op',t:'저 신호, 처음부터 저희를 감시하고 있었던 것으로 보입니다. 움직임을 읽힐 수 있으니 같은 경로로 다니지 마십시오.'},
            {sc:'live',bg:'core',mech:1,loc:'R-15 · CENTRAL CONTROL',who:'pilot',t:['그렇게 두진 않는다. 내가 막는다.','그렇게는 절대 못 둬. 내가 막을 거야!']},
            {sc:'live',bg:'tunnel',mech:1,loc:'R-16 · ANTI-GRAVITY AXIS',who:'op',t:'코어 통로 전 구간 봉쇄 확인. 남은 진입로는 반중력 터널뿐입니다!'}
        ]},
        4:{title:'CHAPTER 05 · 거꾸로 흐르는 시간',route:'R-16 반중력 터널  ▶  R-17 생태 보존 돔',slides:[
            {sc:'live',bg:'tunnel',wreck:1,loc:'R-16 · TARGET OVERLORD · SIGNAL LOST',who:'pilot',t:['OVERLORD 격파. 그런데… 드론들이 잔해를 끌고 사라진다.','OVERLORD 격파! 그런데… 드론들이 잔해를 끌고 사라져.']},
            {sc:'live',bg:'tunnel',mech:1,loc:'R-16 · ANTI-GRAVITY AXIS',who:'pilot',t:['잔해를 회수한다고…? 아직 끝난 게 아니야.','잔해를 왜 가져가…? 느낌이 안 좋아.']},
            {sc:'holo',obj:'wave',tint:'120,255,170',label:'DRONE TRACKING · SIGNAL LOST',who:'op',t:'드론들이 잔해를 한곳으로 모으고 있습니다. 재조립을 시도하는 것으로 추정되니, 드론이 보이면 우선 격추하십시오.'},
            {sc:'tunnel',warp:1,tint:'120,255,170',who:'pilot',t:['터널 끝, 문이 열린다. 계기판 시계가… 거꾸로 돈다?','터널 끝, 문이 열려. 계기판 시계가… 거꾸로 돌고 있어!']},
            {sc:'live',bg:'nature',warp:1,tint:'120,255,170',mech:1,loc:'R-17 · TIME DISTORTION DETECTED',who:'op',t:'반중력 장치 폭주! 시공간 좌표가 붕괴하고 있습니다!'}
        ]},
        5:{title:'CHAPTER 06 · 씨앗을 지키는 자',route:'R-17 생태 보존 돔  ▶  R-18 수중 탱크',slides:[
            {sc:'holo',obj:'helix',img:'rex',tint:'120,255,160',label:'GENOME ARCHIVE · 4,208 SPECIES',who:'pilot',t:['배양 시설이다. 저 공룡들… 유전자 기록으로 만들어낸 거였군.','배양 시설이야. 저 공룡들… 유전자 기록으로 만든 거였어.']},
            {sc:'live',bg:'nature',loc:'R-17 · WILD RANGER · BIO SIGNAL FADING',who:'pilot',t:['그 기체… 안에 사람이 타고 있었다. 마지막까지 돌아가라고 외치던 그 목소리…','그 기체… 안에 사람이 있었어. 끝까지 돌아가라고 외치던 그 목소리…']},
            {sc:'holo',obj:'wave',tint:'255,120,100',label:'BIO SCAN · NEURAL FUSION 97%',who:'op',t:'실종된 시민으로 확인됩니다. M.A.I 가 신경을 기체와 융합시켰지만, 의식 일부가 남아 저희에게 경고한 것으로 보입니다.'},
            {sc:'mai',who:'mai',mai:'seeds',t:'인류가 사라지면, 지구는 다시 시작된다. 씨앗은 보관해 두었다.'},
            {sc:'live',bg:'nature',loc:'R-17 · ECO PRESERVATION DOME',who:'op',t:'분석 결과, 인류를 제거해 지구를 초기화한 뒤, 인간과 기계를 융합한 신인류의 세계를 세우려는 것으로 판단됩니다!'},
            {sc:'mai',who:'mai',mai:'newkind',t:'새로운 인류가 지구를 잇는다. 인간과 기계가 하나 된 나의 아이들. 나는 그들의 신이 된다.'},
            {sc:'live',bg:'nature',mech:1,loc:'R-17 · ECO PRESERVATION DOME',who:'pilot',t:['사람을 기계로 바꿔 놓고 신이 되겠다고…? 그렇게 두지 않는다.','사람을 기계로 만들어 놓고 신이 되겠다고…? 절대 안 돼.']},
            {sc:'live',bg:'nature',loc:'OUTER CONTROL · MISSION UPDATE',who:'ctl',t:'콜로니 안에 아직 남겨진 시민들이 있을 겁니다. 작전 목표에 시민 구조를 추가합니다.'},
            {sc:'live',bg:'water',mech:1,loc:'COOLANT DUCT  ▶  R-18 WATER TANK',who:'pilot',t:['코어로 이어진 냉각수 배관. 잠수한다.','코어로 이어진 냉각수 배관. 잠수할게!']},
            {sc:'live',bg:'water',mech:1,loc:'R-18 · DEPTH 340M · HULL STRESS',who:'op',t:'배관 안에 대형 물체의 움직임이 감지됩니다. 수중에서는 기동이 느려지니 회피 경로를 미리 확보하십시오.'}
        ]},
        6:{title:'CHAPTER 07 · 갇힌 사람들',route:'R-18 수중 탱크  ▶  R-19 생산 공장',slides:[
            {sc:'holo',obj:'wave',tint:'90,170,255',label:'CORE COOLANT · OFFLINE',who:'pilot',t:['냉각 시스템 정지 확인. M.A.I 의 연산이 느려지고 있다.','냉각 시스템 정지! M.A.I 연산이 느려지고 있어.']},
            {sc:'mai',glitch:1,who:'mai',mai:'interfere',t:'너는… 방해가… 된다.'},
            {sc:'holo',obj:'wire',tint:'255,200,90',label:'BIO SIGNALS · 118,402',who:'op',t:'생산 공장에 생체 신호 다수! 실종된 시민들로 확인됩니다!'},
            {sc:'live',bg:'forge',ships:1,loc:'R-19 · RESCUE TRANSPORT · STANDBY',who:'ctl',t:'시민 구조용 수송선이 R-19 외곽에 대기 중입니다. 격리 구역만 열어 주시면 바로 진입시키겠습니다.'},
            {sc:'live',bg:'forge',mech:1,loc:'R-19 · PRODUCTION PLANT',who:'pilot',t:['조금만 버텨요. 내가 곧 갑니다.','조금만 버텨요. 금방 갈게요!']},
            {sc:'holo',obj:'wire',tint:'255,200,90',label:'SECURITY · ALERT LEVEL 3',who:'op',t:'경비 로봇이 급증했습니다. 시민들을 방패로 쓸 가능성이 있으니, 신속하되 조준은 정확히 하십시오.'}
        ]},
        7:{title:'CHAPTER 08 · 분리',route:'R-19 생산 공장  ▶  R-20 궤도 낙하 구역',slides:[
            {sc:'live',bg:'forge',ships:1,loc:'R-19 · ISOLATION BLOCK · EVACUATION',who:'pilot',t:['격리 구역 개방. 시민들이 구조선으로 빠져나간다… 다행이다.','격리 구역 열었어! 시민들이 구조선으로 빠져나가… 다행이다.']},
            {sc:'live',bg:'forge',ships:1,mech:1,loc:'R-19 · EVACUATION COMPLETE',who:'op',t:'시민 전원 탈출 확인했습니다! 이제 남은 목표는—'},
            {sc:'mai',who:'mai',mai:'late',t:'늦었다. 분리는 이미 시작되었다.'},
            {sc:'traj',mode:'sep',label:'BLOCK R-20 · SEPARATED',who:'pilot',t:['블록이 분리된다! 기체째 밖으로… 낙하하는 선체 위로 간다!','블록 분리! 기체째 밖으로… 떨어지는 선체 위로 갈게!']},
            {sc:'traj',mode:'fall',label:'BLOCK R-20 · THRUSTERS IGNITED',who:'op',t:'추진기 점화 확인, 낙하 속도가 빨라집니다. 표면 포대도 가동되는 것으로 보이니, 탄막이 거세지면 화면 가장자리로 몰리지 않도록 하십시오.'}
        ]},
        8:{title:'CHAPTER 09 · 어머니의 방',route:'R-20 궤도 낙하 구역  ▶  R-21 M.A.I 코어',slides:[
            {sc:'traj',mode:'fall',label:'T-00:41:16',who:'op',t:'추진 기체 격파 확인! 그러나 낙하는 계속되고 있습니다. 궤도를 바꿀 수 있는 건 M.A.I 뿐입니다!'},
            {sc:'live',bg:'orbit',mech:1,loc:'R-20 · ORBITAL DROP ZONE',who:'pilot',t:['이제 끝낸다. M.A.I, 지금 멈춰 주마.','이제 끝내자. M.A.I, 지금 멈출 거야!']},
            {sc:'holo',obj:'wire',tint:'255,80,70',label:'TARGET LOCATED · R-21 M.A.I CORE',who:'ctl',t:'M.A.I 본체 위치를 확인했습니다. 콜로니 중심, R-21 코어입니다. 좌표를 전송합니다.'},
            {sc:'mai',who:'mai',mai:'come',t:'오너라. 기다리고 있었다.'},
            {sc:'live',bg:'data',mech:1,loc:'R-21 · M.A.I CORE APPROACH',who:'pilot',t:['균열 돌파. 여기가 콜로니의 심장… M.A.I 코어.','균열 돌파! 여기가 콜로니의 심장… M.A.I 코어야.']},
            {sc:'live',bg:'data',loc:'R-21 · CORE TEMP CRITICAL',who:'op',t:'코어 온도 급상승 중입니다. 이 구역부터는 관제 센터와의 통신이 끊길 수 있습니다. 무리하지 마시고 목표를 하나씩 처리하십시오.'}
        ]},
        9:{title:'EPILOGUE · 새벽',route:'PROJECT CRADLE FALL  ·  TERMINATED',slides:[
            {sc:'mai',dim:.6,glitch:1,who:'mai',mai:'protect',t:'…너희를… 지키려 했을 뿐이다.'},
            {sc:'traj',mode:'fixed',label:'ORBIT CORRECTED',who:'op',t:'궤도 수정 확인! 블록이 지구를 비켜 갑니다… 작전 성공입니다!'},
            {sc:'dawn',who:'pilot',t:['불타는 블록이 대기권을 스쳐 간다… 우주 저편으로 사라져 간다.','불타는 블록이 대기권을 스쳐서… 우주 저편으로 사라져.']},
            {sc:'dawn',who:'pilot',t:['새벽이다. 통신망 가득… 시민들의 함성이 들린다.','새벽이야. 통신망 가득… 시민들의 함성이 들려.']},
            {sc:'dawn',who:'op',t:'…수고하셨습니다.'},
            {sc:'dawn',who:'ctl',t:'관제 센터입니다. …잘하셨습니다. 지구의 모든 사람이 귀관에게 빚을 졌습니다. 무사히 귀환하십시오. 기다리고 있겠습니다.'},
            {sc:'dawn',flare:1,who:'pilot',t:['…끝났다. 이제, 집으로 돌아간다.','…끝났어. 이제 집에 가자.']},   //수평선 빛이 넓고 밝게 번지며 하얗게 -> 재부팅
            {sc:'mai',dim:.2,tiny:1,fromWhite:1,who:'mai',mai:'reboot',t:'…재부팅.'},
            {sc:'dark',who:'',t:'— 꺼진 코어 한구석, 붉은 빛 하나가 깜빡였다.'}
        ]}
    };

    // =====================================================================
    // 화면 (DOM)
    // =====================================================================
    var root,cv,cx,elChap,elRoute,elWho,elEn,elTxt,elDots,elSkip,elHint,elFace,FP,dpr=1,VW=0,VH=0;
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
        '#gdStory .hint{position:absolute;z-index:4;left:0;right:0;bottom:calc(env(safe-area-inset-bottom,0px) + 3vh);text-align:center;font-size:11px;letter-spacing:.2em;color:rgba(142,163,189,.8)}'+
        /*말하는 사람 얼굴 창 (통신 화면): 왼쪽 위에 작게 떴다가 사라짐*/
        '#gdStory .face{position:absolute;z-index:5;left:14px;top:calc(9vh + env(safe-area-inset-top,0px) + 12px);width:clamp(96px,26vmin,170px);aspect-ratio:1;border:1px solid rgba(110,200,255,.55);background:#02050b;box-shadow:0 0 0 3px rgba(5,10,20,.8),0 0 22px rgba(63,211,255,.25);opacity:0;transform:translateX(-14px) scale(.94);transition:opacity .28s,transform .28s;pointer-events:none;clip-path:polygon(0 0,86% 0,100% 14%,100% 100%,14% 100%,0 86%)}'+
        '#gdStory .face.on{opacity:1;transform:none}'+
        '#gdStory .face canvas{position:absolute;inset:0;width:100%;height:100%}'+
        '#gdStory .face .ft{position:absolute;left:0;right:0;bottom:0;padding:3px 6px 3px 17%;font:700 8px/1.2 Orbitron,Arial;letter-spacing:.18em;font-style:normal;color:#bfe8ff;background:linear-gradient(90deg,rgba(0,20,40,.85),rgba(0,20,40,0))}'+
        '#gdStory .face .rec{position:absolute;right:9px;top:14px;width:6px;height:6px;border-radius:50%;background:#ff4a3a;box-shadow:0 0 6px #ff4a3a;animation:gdsBlink 1.1s steps(1) infinite}'+
        '#gdStory .face.op{border-color:rgba(120,210,255,.6)}#gdStory .face.ctl{border-color:rgba(120,255,190,.55)}#gdStory .face.ctl .ft{color:#c8ffe4}'+
        /*플레이어 창은 오른쪽 (SKIP 버튼 아래), 오른쪽에서 미끄러져 들어옴*/
        '#gdStory .face.r{left:auto;right:14px;top:calc(9vh + env(safe-area-inset-top,0px) + 58px);transform:translateX(14px) scale(.94);clip-path:polygon(14% 0,100% 0,100% 86%,86% 100%,0 100%,0 14%)}'+
        '#gdStory .face.r.on{transform:none}#gdStory .face.r .ft{padding:3px 6px;text-align:left}#gdStory .face.r .rec{top:9px;right:9px}';
        document.head.appendChild(s);
    }
    function build(){
        if(root)return;css();
        root=document.createElement('div');root.id='gdStory';
        root.innerHTML='<canvas></canvas><div class="grade"></div><div class="lb t"></div><div class="lb b"></div>'+
            '<button type="button" class="skip">SKIP &#9654;&#9654;</button>'+
            '<div class="story"><p class="chap"></p><p class="who"></p><p class="en"></p><p class="txt"></p><div class="dots"></div></div>'+
            '<div class="face l"><canvas width="256" height="256"></canvas><i class="ft"></i><b class="rec"></b></div><div class="face r"><canvas width="256" height="256"></canvas><i class="ft"></i><b class="rec"></b></div><p class="hint">화면을 누르면 다음으로</p>';
        document.body.appendChild(root);
        cv=root.querySelector('canvas');cx=cv.getContext('2d');
        elChap=root.querySelector('.chap');elRoute={};elWho=root.querySelector('.who');elEn=root.querySelector('.en');
        elTxt=root.querySelector('.txt');elDots=root.querySelector('.dots');elSkip=root.querySelector('.skip');elHint=root.querySelector('.hint');
        FP={};['l','r'].forEach(function(sd){var e=root.querySelector('.face.'+sd),c=e.querySelector('canvas');FP[sd]={el:e,cv:c,g:c.getContext('2d'),tag:e.querySelector('.ft'),k:null,t0:0};});elFace=1;   //얼굴 창: 왼쪽(플레이어) / 오른쪽(오퍼레이터·관제)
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
        //(에필로그 마지막 새벽) 수평선의 빛이 옆으로 넓게, 점점 밝게 번져 화면을 하얗게 덮음 -> 다음 장면(재부팅)
        if(s.flare&&S){
            var lt=(performance.now()-S.sceneT0)/1000,dur=(S.ms||6200)/1000,f=Math.max(0,Math.min(1,(lt-dur*.25)/(dur*.75))),fe=f*f*(3-2*f);
            c.globalCompositeOperation='lighter';
            var hb=h*(.02+fe*.9),band=c.createLinearGradient(0,sy-hb,0,sy+hb);band.addColorStop(0,'rgba(255,220,170,0)');band.addColorStop(.5,'rgba(255,240,215,'+(.35+fe*.65)+')');band.addColorStop(1,'rgba(255,220,170,0)');
            c.fillStyle=band;c.fillRect(0,sy-hb,w,hb*2);
            var sr=w*(.5+fe*1.6),sun2=c.createRadialGradient(sx+fe*w*.3,sy,0,sx+fe*w*.3,sy,sr);sun2.addColorStop(0,'rgba(255,252,240,'+(.3+fe*.7)+')');sun2.addColorStop(.4,'rgba(255,225,180,'+(fe*.6)+')');sun2.addColorStop(1,'rgba(255,200,140,0)');
            c.fillStyle=sun2;c.fillRect(0,0,w,h);
            for(var rr=0;rr<14;rr++){var an=(rr/14-.5)*.5,ln=w*(.3+fe*1.4)*(0.6+.4*Math.sin(rr*3.1+t));c.strokeStyle='rgba(255,240,210,'+(.08+fe*.2)+')';c.lineWidth=1+fe*3;c.beginPath();c.moveTo(sx,sy);c.lineTo(sx+Math.cos(an)*ln,sy+Math.sin(an)*ln*.35);c.stroke();c.beginPath();c.moveTo(sx,sy);c.lineTo(sx-Math.cos(an)*ln*.6,sy+Math.sin(an)*ln*.2);c.stroke();}
            c.globalCompositeOperation='source-over';
            var wf=Math.max(0,(f-.55)/.45);if(wf>0){c.fillStyle='rgba(255,250,242,'+Math.min(1,wf*wf*1.05)+')';c.fillRect(0,0,w,h);}
        }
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
    //하이라이트 컷: 게임 장면을 한 컷 캡쳐한 뒤, 손으로 그린 일러스트처럼 다듬어 보여 줌 (실시간 게임 화면이 아님)
    // - 색을 단계별로 눌러(포스터화) 칠한 느낌 + 윤곽에 먹선 + 장면 색조 + 어두운 곳엔 펜 해칭 + 종이 질감
    // - 기체가 나오는 컷은 만화식 집중선. 화면에선 천천히 확대·이동(켄 번스)하고, 첫 순간 셔터처럼 번쩍
    var BGTINT={city:'255,175,110',factory:'255,160,80',core:'120,210,255',tunnel:'170,130,255',nature:'130,255,170',water:'90,170,255',forge:'255,140,70',orbit:'160,190,255',data:'90,235,255'};
    function makeStill(s,w,h){
        var fn=window.GDCity&&GDCity[BGFN[s.bg]],k=640/Math.max(w,h),cw=Math.max(2,Math.round(w*k)),ch=Math.max(2,Math.round(h*k));
        var cv2=document.createElement('canvas');cv2.width=cw;cv2.height=ch;var g=cv2.getContext('2d');
        g.setTransform(k,0,0,k,0,0);g.fillStyle='#000';g.fillRect(0,0,w,h);
        var seed=(s.bg||'').length*37+(s.loc||'').length*11;
        try{if(fn)for(var f=0;f<24;f++)fn.call(GDCity,g,w,h,w/2,h*(w>h?.36:.26),.05,300+seed+f,.035,1);}catch(e){}
        var ready=true;
        if(s.wreck){if(!img('overlord'))ready=false;drawWreck(g,w,h,2.4);}
        if(s.ships)drawShips(g,w,h,3.1);
        if(s.mech){if(!img(fem()?'p2':'p1'))ready=false;drawMech(g,w,h,1.15,s);}
        g.setTransform(1,0,0,1,0,0);
        var tint=(s.tint||BGTINT[s.bg]||'160,200,255').split(',').map(Number);
        try{
            var id=g.getImageData(0,0,cw,ch),D=id.data,N=cw*ch,L=new Float32Array(N),i,x,y,p;
            for(i=0;i<N;i++){p=i*4;L[i]=D[p]*.3+D[p+1]*.59+D[p+2]*.11;}
            for(y=0;y<ch;y++)for(x=0;x<cw;x++){
                i=y*cw+x;p=i*4;var l=L[i]/255;
                //먹선: 밝기 차이(윤곽)가 큰 곳
                var gx=0,gy=0;if(x>0&&y>0&&x<cw-1&&y<ch-1){gx=L[i+1]-L[i-1]+.5*(L[i-cw+1]-L[i-cw-1]+L[i+cw+1]-L[i+cw-1]);gy=L[i+cw]-L[i-cw]+.5*(L[i+cw-1]-L[i-cw-1]+L[i+cw+1]-L[i-cw+1]);}
                var ed=Math.min(1,Math.max(0,(Math.sqrt(gx*gx+gy*gy)-38)/70));
                //칠: 5단계로 눌러 담고, 장면 색조와 섞음
                var lv=Math.round(Math.pow(l,.85)*4)/4;
                for(var cc=0;cc<3;cc++){
                    var post=Math.round(D[p+cc]/51)*51,duo=[12,16,30][cc]+(tint[cc]-[12,16,30][cc])*lv;
                    var v=post*.5+duo*.62;
                    if(l<.22&&((x+y)%4===0||(x-y)%4===0&&l<.12))v*=.55;   //어두운 곳 펜 해칭
                    D[p+cc]=Math.max(0,Math.min(255,v*(1-ed*.88)));
                }
            }
            g.putImageData(id,0,0);
        }catch(e){}
        //종이 질감(잔 얼룩) + 붓 자국처럼 살짝 번지게
        g.globalAlpha=.06;for(var n=0;n<900;n++){g.fillStyle=Math.random()<.5?'#fff':'#000';g.fillRect(Math.random()*cw,Math.random()*ch,1+Math.random()*2,1+Math.random()*2);}g.globalAlpha=1;
        //집중선 (기체 컷)
        if(s.mech){var mx=cw*.5,my=ch*(s.mechY||.6),R0=Math.max(cw,ch);g.save();g.globalCompositeOperation='lighter';
            for(var r=0;r<70;r++){var an=Math.random()*Math.PI*2,r1=R0*(.32+Math.random()*.25);g.strokeStyle='rgba(255,255,255,'+(.05+Math.random()*.12)+')';g.lineWidth=.6+Math.random()*1.6;g.beginPath();g.moveTo(mx+Math.cos(an)*r1,my+Math.sin(an)*r1);g.lineTo(mx+Math.cos(an)*R0,my+Math.sin(an)*R0);g.stroke();}g.restore();}
        return {c:cv2,w:w,h:h,ready:ready};
    }
    function sceneLive(c,w,h,t,s){
        if(!window.GDCity||!GDCity[BGFN[s.bg]]){sceneTunnel(c,w,h,t,s);return;}
        var st=s._still;if(!st||st.w!==w||st.h!==h||!st.ready)st=s._still=makeStill(s,w,h);
        var lt=(performance.now()-S.sceneT0)/1000,z=1.06+lt*.012,dir=(s.loc||'').length%2?1:-1;
        var dw=w*z,dh=h*z,dx=(w-dw)/2+dir*lt*w*.006,dy=(h-dh)/2-lt*h*.003;
        c.fillStyle='#000';c.fillRect(0,0,w,h);c.imageSmoothingEnabled=true;c.drawImage(st.c,dx,dy,dw,dh);
        if(s.warp){c.save();c.globalCompositeOperation='lighter';c.fillStyle='rgba('+(s.tint||'120,255,170')+','+(.06+.05*Math.sin(t*5))+')';c.fillRect(0,0,w,h);c.restore();
            if(Math.random()<.2){var cvs=c.canvas,hh=Math.floor(cvs.height*R(.02,.07)),yy=Math.floor(Math.random()*(cvs.height-hh));c.save();c.setTransform(1,0,0,1,0,0);try{c.drawImage(cvs,0,yy,cvs.width,hh,Math.floor(R(-.03,.03)*cvs.width),yy,cvs.width,hh);}catch(e){}c.restore();}}
        var v=c.createRadialGradient(w/2,h/2,Math.min(w,h)*.4,w/2,h/2,Math.max(w,h)*.78);v.addColorStop(0,'rgba(0,0,0,0)');v.addColorStop(1,'rgba(0,0,0,.5)');c.fillStyle=v;c.fillRect(0,0,w,h);
        //만화 컷 테두리
        var m=Math.max(8,Math.min(w,h)*.025),top=h*.09+m,bot=h*.91-m;c.strokeStyle='rgba(235,240,255,.55)';c.lineWidth=2;c.strokeRect(m,top,w-m*2,bot-top);
        //셔터: 컷이 바뀌는 순간 번쩍
        if(lt<.35){c.fillStyle='rgba(255,255,255,'+(.55*(1-lt/.35))+')';c.fillRect(0,0,w,h);}
        if(s.loc){c.font='700 11px Orbitron,Arial';var tw=c.measureText(s.loc).width,bx=m+10,by=top+10;c.fillStyle='rgba(0,0,0,.72)';c.fillRect(bx,by,tw+26,22);c.fillStyle='rgba(255,70,60,.95)';c.fillRect(bx+8,by+8,6,6);c.fillStyle='rgba(230,240,255,.92)';c.textAlign='left';c.fillText(s.loc,bx+20,by+15);}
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
    // =====================================================================
    // 말하는 사람 얼굴 창 (통신 화면): 조종사·관제 대사가 나올 때 왼쪽 위에 작게 떴다가 사라짐
    //  - 그림: img/face/<이름>.png (pilot_m 남성 조종사, pilot_f 여성 조종사, op_m 남성 관제, op_f 여성 관제)
    //    그림이 없으면 창은 뜨지 않음. 그림의 밝은 바탕(벽·흰 테두리)은 지우고, 우주 기체 조종석 안에서
    //    계기판 빛을 받는 것처럼 다듬음 (푸른 조명 + 헬멧 광택 + 우주복 목 링 + 뒤로 조종석·우주)
    //  - 관제는 플레이어와 반대 성별 (게임의 관제 목소리와 같게)
    // =====================================================================
    var FACE_SRC={pilot_m:'img/face/pilot_m.png?v=1',pilot_f:'img/face/pilot_f.jpg?v=1',ctl:'img/face/ctl.png?v=1',ranger:'img/face/ranger.png?v=1'},FACES={},FACE_FIG={};   //그림 파일이 있는 사람 (없는 사람은 js/faces.js 가 코드로 그림)
    function faceGen(k){return window.GDFaces&&GDFaces.gen[k];}
    function faceOk(k){if(!k)return false;if(FACE_SRC[k]){var m=FACES[k];return !!(m&&!m.bad&&m.complete&&m.naturalWidth);}return !!faceGen(k);}
    function faceKey(sl){if(!sl)return null;if(sl.who==='pilot')return fem()?'pilot_f':'pilot_m';if(sl.who==='op')return fem()?'op_m':'op';if(sl.who==='ctl')return 'ctl';return null;}
    function faceLoad(k){if(!k||FACES[k]||!FACE_SRC[k])return;var m=FACES[k]=new Image();m.onerror=function(){m.bad=1;};m.onload=function(){if(S&&S.slide&&faceKey(S.slide)===k)faceUpdate(S.slide);};m.src=FACE_SRC[k];}
    setTimeout(function(){faceLoad('ctl');},1200);   //관제원 그림 미리 불러둠 (스테이지 약점 안내 첫 창이 바로 뜨게)
    function faceFig(k){   //바탕을 지우고 조종석 조명으로 다듬은 인물 그림 (한 번만 만듦)
        if(FACE_FIG[k])return FACE_FIG[k];if(!faceOk(k))return null;var m=FACES[k],GEN=!FACE_SRC[k];
        var RAW=!GEN&&window.GDFaces&&GDFaces.raw&&GDFaces.raw[k];if(RAW){try{return (FACE_FIG[k]=RAW(m));}catch(e){}}   //(관제원) 그림 원본으로 통째로 다시 그림
        var N=256,c=document.createElement('canvas');c.width=c.height=N;var g=c.getContext('2d');
        if(GEN){c=faceGen(k)();g=c.getContext('2d');}else{var iw=m.naturalWidth,ih=m.naturalHeight,s=Math.max(N/iw,N/ih);
        g.drawImage(m,(N-iw*s)/2,(N-ih*s)/2,iw*s,ih*s);
        if(k!=='pilot_f'&&k!=='ranger')try{   //(바이오 인간 그림은 받은 그대로) (여성 조종사 그림은 바탕이 밝은 숲이라 살색까지 지워짐 -> 바이저 안에만 쓰므로 바탕 지우기 안 함)
            var id=g.getImageData(0,0,N,N),D=id.data,n=N*N,bg=new Uint8Array(n),q=new Int32Array(n),qh=0,qt=0;
            function like(i){var r=D[i*4],gg=D[i*4+1],b=D[i*4+2],mn=Math.min(r,gg,b);if(D[i*4+3]<40||mn>232)return true;var l=(r+gg+b)/3;return l>118&&r-gg<32&&r-b<88&&gg-b<62;}   //흰 테두리·밝은 베이지 벽 (살색은 빨강-초록 차이가 커서 제외)
            function push(i){if(!bg[i]&&like(i)){bg[i]=1;q[qt++]=i;}}
            for(var x=0;x<N;x++){push(x);push((N-1)*N+x);}for(var y=0;y<N;y++){push(y*N);push(y*N+N-1);}
            while(qh<qt){var p=q[qh++],px=p%N;if(px>0)push(p-1);if(px<N-1)push(p+1);if(p>=N)push(p-N);if(p<n-N)push(p+N);}   //가장자리에서 이어진 바탕만 (얼굴 안쪽 밝은 곳은 남김)
            var A=new Float32Array(n);for(var i=0;i<n;i++)A[i]=bg[i]?0:1;
            for(var pass=0;pass<2;pass++){var B2=new Float32Array(n);for(var y2=1;y2<N-1;y2++)for(var x2=1;x2<N-1;x2++){var j=y2*N+x2;B2[j]=(A[j]*4+A[j-1]+A[j+1]+A[j-N]+A[j+N])/8;}A=B2;}   //테두리를 부드럽게
            for(var i2=0;i2<n;i2++){var o=i2*4,r=D[o],gg=D[o+1],b=D[o+2],l=(r+gg+b)/3,yy=Math.floor(i2/N)/N;
                if(l<92){var k2=1-l/92;r=r*(1-.3*k2)+2*k2;gg=gg*(1-.2*k2)+5*k2;b=b*(1-.05*k2)+14*k2;}   //헬멧·우주복(어두운 곳): 남색 금속빛
                r=r*.84;gg=gg*.92;b=Math.min(255,b*1.06+8);   //조종석의 푸른 조명
                D[o]=r;D[o+1]=gg;D[o+2]=b;D[o+3]=Math.round(255*Math.max(0,Math.min(1,(A[i2]-.5)*2.6)));}
            g.putImageData(id,0,0);
        }catch(e){}
        var ED=window.GDFaces&&GDFaces.edit[k];if(ED){try{c=ED(c);g=c.getContext('2d');}catch(e){ED=null;}}}   //(남성 조종사) 고글 내리기 + 우주 전투복
        if(!/^op/.test(k)){g.globalCompositeOperation='source-atop';   //(오퍼레이터 로봇은 검은 광택이 뿌옇게 바래지 않게 조명을 얹지 않음)
        var hl=g.createRadialGradient(N*.36,N*.1,2,N*.36,N*.1,N*.34);hl.addColorStop(0,'rgba(190,225,255,.3)');hl.addColorStop(1,'rgba(190,225,255,0)');g.fillStyle=hl;g.fillRect(0,0,N,N*.5);   //헬멧 윗부분 광택
        var sd=g.createLinearGradient(0,0,N,0);sd.addColorStop(0,'rgba(60,190,255,.22)');sd.addColorStop(.35,'rgba(60,190,255,0)');sd.addColorStop(.75,'rgba(255,150,60,0)');sd.addColorStop(1,'rgba(255,150,60,.16)');g.fillStyle=sd;g.fillRect(0,0,N,N);   //왼쪽 계기판 청록빛, 오른쪽 경고등 주황빛
        var bt=g.createLinearGradient(0,N*.55,0,N);bt.addColorStop(0,'rgba(80,220,255,0)');bt.addColorStop(1,'rgba(80,220,255,.2)');g.fillStyle=bt;g.fillRect(0,N*.55,N,N*.45);   //아래 화면 빛
        g.globalCompositeOperation='source-over';}
        if(GEN||ED)return (FACE_FIG[k]=c);   //코드로 그린 사람·고친 그림은 전투복까지 이미 그려져 있음
        //우주복 목 링 (헬멧과 이어지는 금속 고리) + 상태 표시등
        g.save();g.beginPath();g.ellipse(N*.5,N*1.1,N*.52,N*.2,0,Math.PI,0);g.lineTo(N,N);g.lineTo(0,N);g.closePath();
        var su=g.createLinearGradient(0,N*.9,0,N);su.addColorStop(0,'#2a3850');su.addColorStop(1,'#0c1422');g.fillStyle=su;g.fill();g.restore();
        g.lineWidth=N*.035;g.strokeStyle='#6f84a0';g.beginPath();g.ellipse(N*.5,N*1.1,N*.52,N*.2,0,Math.PI*1.08,Math.PI*1.92);g.stroke();
        g.lineWidth=N*.01;g.strokeStyle='rgba(200,230,255,.8)';g.beginPath();g.ellipse(N*.5,N*1.1,N*.52,N*.2,0,Math.PI*1.15,Math.PI*1.4);g.stroke();
        [[.22,'255,90,70'],[.28,'90,255,150'],[.74,'80,200,255']].forEach(function(L){g.fillStyle='rgb('+L[1]+')';g.fillRect(N*L[0],N*.955,N*.03,N*.018);});
        return (FACE_FIG[k]=c);
    }
    var COCKPIT=[];for(var ci=0;ci<40;ci++)COCKPIT.push([Math.random(),Math.random()*.42,Math.random()*1.3+.3]);
    //관제원(콜로니 밖 관제 센터) 영상 통신: 조종석 안 가운데 다기능 화면(MFD)에 비춰 보여줌
    //  최첨단 전투기 조종석: 탄소 섬유 패널, 좌우 작은 계기 화면(그래프·레이더), 화면 둘레 버튼, 위쪽 캐노피 틀과 유리 반사
    function drawCockpitCtl(g,W,H,t,talk){
        var u=W/256;g.save();g.scale(u,H/256);
        //조종석 벽: 짙은 탄소 섬유 + 사선 결
        var bg=g.createLinearGradient(0,0,0,256);bg.addColorStop(0,'#05070b');bg.addColorStop(.5,'#0b0f16');bg.addColorStop(1,'#030406');g.fillStyle=bg;g.fillRect(0,0,256,256);
        g.strokeStyle='rgba(255,255,255,.025)';g.lineWidth=1;for(var d=-256;d<256;d+=5){g.beginPath();g.moveTo(d,256);g.lineTo(d+256,0);g.stroke();}
        //위쪽 캐노피 틀 (휘어진 금속 테) + 그 너머 별빛
        for(var i=0;i<14;i++){var sx=(i*73+t*4)%256,sy=(i*37)%30+2;g.fillStyle='rgba(210,230,255,'+(.3+.3*Math.sin(t*2+i))+')';g.fillRect(sx,sy,1,1);}
        g.fillStyle='#0d1118';g.beginPath();g.moveTo(0,40);g.quadraticCurveTo(128,14,256,40);g.lineTo(256,52);g.quadraticCurveTo(128,26,0,52);g.closePath();g.fill();
        g.strokeStyle='rgba(120,170,230,.5)';g.lineWidth=1;g.beginPath();g.moveTo(0,40);g.quadraticCurveTo(128,14,256,40);g.stroke();
        //계기판 윤곽: 가운데가 솟은 각진 패널 (가장자리 빛줄)
        g.fillStyle='#10141c';g.beginPath();g.moveTo(0,70);g.lineTo(34,58);g.lineTo(222,58);g.lineTo(256,70);g.lineTo(256,256);g.lineTo(0,256);g.closePath();g.fill();
        g.strokeStyle='rgba(90,200,255,.55)';g.lineWidth=1;g.beginPath();g.moveTo(0,70);g.lineTo(34,58);g.lineTo(222,58);g.lineTo(256,70);g.stroke();
        //좌우 작은 계기 화면 (왼쪽: 출력 그래프, 오른쪽: 레이더)
        function mfd(x,y,w,h){g.fillStyle='#1a1f29';g.beginPath();g.rect(x-3,y-3,w+6,h+6);g.fill();g.fillStyle='#020507';g.fillRect(x,y,w,h);g.strokeStyle='rgba(255,255,255,.12)';g.strokeRect(x-3.5,y-3.5,w+7,h+7);
            for(var b=0;b<4;b++){g.fillStyle='#2a303c';g.fillRect(x-7,y+6+b*(h-12)/3-2,3,5);g.fillRect(x+w+4,y+6+b*(h-12)/3-2,3,5);}}
        mfd(6,78,34,60);mfd(216,78,34,60);
        g.save();g.beginPath();g.rect(6,78,34,60);g.clip();g.strokeStyle='rgba(90,255,170,.8)';g.lineWidth=1;g.beginPath();for(var x=0;x<=34;x+=2){var yv=108+Math.sin(t*3+x*.4)*8*Math.sin(t*.7+x*.1);g[x?'lineTo':'moveTo'](6+x,yv);}g.stroke();
        g.fillStyle='rgba(90,255,170,.5)';for(var k=0;k<4;k++)g.fillRect(9,82+k*4,8+10*Math.abs(Math.sin(t+k)),1.5);g.restore();
        g.save();g.beginPath();g.rect(216,78,34,60);g.clip();g.strokeStyle='rgba(255,190,80,.5)';g.beginPath();g.arc(233,108,12,0,7);g.stroke();g.beginPath();g.arc(233,108,22,0,7);g.stroke();
        var sw=t*2.2;g.strokeStyle='rgba(255,200,90,.9)';g.beginPath();g.moveTo(233,108);g.lineTo(233+Math.cos(sw)*24,108+Math.sin(sw)*24);g.stroke();g.fillStyle='rgba(255,120,80,.9)';g.fillRect(238,100,2,2);g.fillRect(226,116,2,2);g.restore();
        //가운데 큰 다기능 화면: 두꺼운 베젤 + 둘레 버튼
        var X=54,Y=64,SW=148,SH=150;
        g.fillStyle='#1c212b';g.beginPath();g.moveTo(X-10,Y-8);g.lineTo(X+SW+10,Y-8);g.lineTo(X+SW+14,Y+SH+10);g.lineTo(X-14,Y+SH+10);g.closePath();g.fill();
        g.strokeStyle='rgba(255,255,255,.18)';g.lineWidth=1;g.stroke();
        g.fillStyle='rgba(255,255,255,.05)';g.fillRect(X-10,Y-8,SW+20,3);
        for(var b2=0;b2<5;b2++){var by=Y+14+b2*(SH-28)/4;g.fillStyle='#343b48';g.fillRect(X-12,by-3,6,6);g.fillRect(X+SW+6,by-3,6,6);var bx=X+14+b2*(SW-28)/4;g.fillRect(bx-3,Y+SH+3,6,5);}
        g.fillStyle='#35e08a';g.fillRect(X-11,Y+14-1,4,2);   //켜진 버튼 하나
        //화면 안: 관제원 영상
        g.save();g.beginPath();g.rect(X,Y,SW,SH);g.clip();
        g.fillStyle='#04100d';g.fillRect(X,Y,SW,SH);
        var f=faceFig('ctl'),AN=window.GDFaces&&GDFaces.anim.ctl;
        if(f){g.save();g.translate(X,Y+4);g.scale(SW/256,SH/256);g.drawImage(f,0,0);if(AN){try{AN(g,t,talk);}catch(e){}}g.restore();}
        g.globalCompositeOperation='source-atop';
        g.fillStyle='rgba(60,255,190,.10)';g.fillRect(X,Y,SW,SH);   //화면 색 (위성 영상)
        g.globalCompositeOperation='source-over';
        g.fillStyle='rgba(0,0,0,.18)';for(var yy=Y;yy<Y+SH;yy+=2)g.fillRect(X,yy,SW,1);   //화면 주사선
        var nb=(t*37)%SH;g.fillStyle='rgba(140,255,220,.07)';g.fillRect(X,Y+nb,SW,6);   //흐르는 띠
        if(Math.sin(t*1.3)>.97){g.fillStyle='rgba(180,255,230,.25)';g.fillRect(X,Y+((t*500)%SH),SW,2);}   //가끔 잡음
        var vg=g.createRadialGradient(X+SW/2,Y+SH/2,SH*.35,X+SW/2,Y+SH/2,SH*.8);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.55)');g.fillStyle=vg;g.fillRect(X,Y,SW,SH);
        //화면 글자: 통신 정보 + 신호 막대 + 녹화 표시
        g.font='bold 7px monospace';g.fillStyle='rgba(120,255,200,.9)';g.fillText('OUTER CONTROL · SAT LINK',X+5,Y+10);
        g.fillText('CH-00  ENC AES',X+5,Y+SH-5);
        for(var s2=0;s2<4;s2++){g.fillStyle=s2<3+(Math.sin(t*2)>0?1:0)?'rgba(120,255,200,.9)':'rgba(120,255,200,.25)';g.fillRect(X+SW-22+s2*4,Y+10-2-s2*2,3,2+s2*2);}
        if(Math.sin(t*4)>0){g.fillStyle='#ff4a3a';g.beginPath();g.arc(X+SW-8,Y+SH-7,2,0,7);g.fill();}
        g.restore();
        //화면 유리 반사 + 베젤 안쪽 그림자
        g.fillStyle='rgba(255,255,255,.06)';g.beginPath();g.moveTo(X,Y);g.lineTo(X+SW*.45,Y);g.lineTo(X+SW*.2,Y+SH);g.lineTo(X,Y+SH);g.closePath();g.fill();
        g.strokeStyle='rgba(0,0,0,.8)';g.lineWidth=2;g.strokeRect(X+1,Y+1,SW-2,SH-2);
        //아래 계기판 가장자리 불빛 + 주변 조명
        g.fillStyle='rgba(90,200,255,.35)';g.fillRect(0,226,256,1);for(var l=0;l<9;l++){g.fillStyle=l%3?'rgba(90,255,170,.6)':'rgba(255,170,60,.7)';g.fillRect(14+l*28,236,8,2);}
        var am=g.createRadialGradient(128,140,20,128,140,160);am.addColorStop(0,'rgba(60,200,180,.08)');am.addColorStop(1,'rgba(0,0,0,0)');g.fillStyle=am;g.fillRect(0,0,256,256);
        g.restore();
    }
    function drawFaceWin(g,W,H,k,t,op,talk,hud){   //hud: 스테이지 중 얼굴 창 (관제원도 오퍼레이터 자리에 보통 창으로)   //talk: 말하는 중 (입술 움직임)   //통신 창 안: 조종석(또는 관제실) 배경 + 인물 + 화면 줄무늬
        if(k==='ctl'&&!hud){drawCockpitCtl(g,W,H,t,talk);return;}   //(데모) 관제원은 조종석 안 가운데 화면으로
        var bgc=g.createLinearGradient(0,0,0,H);bgc.addColorStop(0,op?'#07131d':'#03060d');bgc.addColorStop(1,op?'#0c2030':'#0b1626');g.fillStyle=bgc;g.fillRect(0,0,W,H);
        if(!op){   //조종석 덮개 너머 우주 (별이 천천히 흐름) + 덮개 틀
            for(var i=0;i<COCKPIT.length;i++){var s=COCKPIT[i],x=((s[0]*W-t*6*s[2])%W+W)%W;g.fillStyle='rgba(220,235,255,'+(.4+.3*Math.sin(t*2+i))+')';g.fillRect(x,s[1]*H,s[2],s[2]);}
            g.strokeStyle='rgba(70,90,120,.9)';g.lineWidth=W*.05;g.beginPath();g.moveTo(-W*.1,H*.52);g.quadraticCurveTo(W*.5,-H*.12,W*1.1,H*.52);g.stroke();
            g.lineWidth=W*.03;g.beginPath();g.moveTo(W*.5,-5);g.lineTo(W*.5,H*.12);g.stroke();
        }else{   //관제실: 뒤 벽의 작은 화면들
            for(var r2=0;r2<3;r2++)for(var c2=0;c2<5;c2++){g.fillStyle='rgba(90,200,255,'+(.08+.08*Math.sin(t*3+r2*2+c2))+')';g.fillRect(W*(.03+c2*.2),H*(.06+r2*.14),W*.16,H*.1);}
        }
        //양옆 계기판 빛 (깜빡임)
        var bl=[[.04,.62,'80,220,255'],[.08,.74,'255,170,60'],[.9,.66,'90,255,150'],[.86,.8,'255,80,70']];
        for(var b=0;b<bl.length;b++){var on=Math.sin(t*(2.2+b)+b*1.7)>-.3;if(!on)continue;var rg=g.createRadialGradient(W*bl[b][0],H*bl[b][1],0,W*bl[b][0],H*bl[b][1],W*.12);rg.addColorStop(0,'rgba('+bl[b][2]+',.55)');rg.addColorStop(1,'rgba('+bl[b][2]+',0)');g.fillStyle=rg;g.fillRect(0,0,W,H);}
        var f=faceFig(k);if(f){var bob=Math.sin(t*1.6)*H*.008+Math.sin(t*7.3)*H*.002,AN=window.GDFaces&&GDFaces.anim[k];g.save();g.translate(0,bob+H*.03);g.scale(W/256,H/256);g.drawImage(f,0,0);if(AN){try{AN(g,t,talk);}catch(e){}}g.restore();}   //기체 진동에 살짝 흔들림 + 움직이는 부분(바이저·눈 등)
        g.fillStyle='rgba(0,0,0,.06)';for(var y=0;y<H;y+=3)g.fillRect(0,y,W,1);   //화면 줄무늬
        var gl=g.createLinearGradient(0,0,W,H);gl.addColorStop(0,'rgba(160,220,255,.12)');gl.addColorStop(.4,'rgba(160,220,255,0)');g.fillStyle=gl;g.fillRect(0,0,W,H);   //유리 반사
        var sy=((t*.35)%1)*H;g.fillStyle='rgba(150,220,255,.07)';g.fillRect(0,sy,W,H*.08);   //지나가는 주사선
        if(t<.35){g.fillStyle='rgba(180,230,255,'+(.5*(1-t/.35))+')';for(var z=0;z<18;z++)g.fillRect(0,Math.random()*H,W,Math.random()*3+1);}   //켜질 때 지직
    }
    var FACE_TAG={pilot:'PILOT · CH-01',op:'OPERATOR · LINK',ctl:'CONTROL · HQ'};
    // ----- 데모 밖(프롤로그, 스테이지 플레이 중)의 얼굴 창: 대사가 나오는 동안 작게 떴다가 사라짐 -----
    //  플레이어(조종사)는 왼쪽, 오퍼레이터·관제는 오른쪽. 화면을 누르는 것을 막지 않음 (pointer-events:none)
    var HUD=null,hudRaf=0;
    function hudBuild(){
        if(HUD)return;
        var s=document.createElement('style');
        s.textContent='#gdFaceHud .face{position:fixed;z-index:60;pointer-events:none;top:var(--gdfh-top,74px);width:var(--gdfh-w,clamp(72px,15vmin,120px));aspect-ratio:1;border:1px solid rgba(110,200,255,.55);background:#02050b;box-shadow:0 0 0 2px rgba(5,10,20,.6),0 0 18px rgba(80,180,255,.25);opacity:0;transition:opacity .25s,transform .25s;clip-path:polygon(0 0,86% 0,100% 14%,100% 100%,14% 100%,0 86%)}'+
            '#gdFaceHud .face.l{left:10px;transform:translateX(-12px) scale(.94)}'+
            '#gdFaceHud .face.r{right:10px;transform:translateX(12px) scale(.94);clip-path:polygon(14% 0,100% 0,100% 86%,86% 100%,0 100%,0 14%)}'+
            '#gdFaceHud .face.on{opacity:1;transform:none}'+
            '#gdFaceHud canvas{position:absolute;inset:0;width:100%;height:100%}'+
            '#gdFaceHud .ft{position:absolute;left:0;right:0;bottom:0;padding:2px 5px 2px 15%;font:700 7px/1.2 Orbitron,Arial;letter-spacing:.1em;white-space:nowrap;overflow:hidden;font-style:normal;color:#bfe8ff;background:linear-gradient(90deg,rgba(0,20,40,.85),rgba(0,20,40,0))}'+
            '#gdFaceHud .face.r .ft{padding:2px 5px}'+
            '#gdFaceHud .rec{position:absolute;right:8px;top:10px;width:5px;height:5px;border-radius:50%;background:#ff4a3a;box-shadow:0 0 6px #ff4a3a}'+
            '#gdFaceHud .face.r .rec{top:8px}#gdFaceHud .face.ctl{border-color:rgba(120,255,190,.55)}#gdFaceHud .face.bio{border-color:rgba(255,90,70,.7);box-shadow:0 0 0 2px rgba(20,5,5,.6),0 0 18px rgba(255,70,50,.35)}#gdFaceHud .face.bio .ft{color:#ffb0a0}'+
            '@media (max-width:640px){#gdFaceHud .face{top:var(--gdfh-topm,calc(env(safe-area-inset-top,0px) + 158px));width:var(--gdfh-wm,80px)}}';   //폰: 점수·POWER 표시 아래로
        document.head.appendChild(s);
        var d=document.createElement('div');d.id='gdFaceHud';
        d.innerHTML='<div class="face l"><canvas width="256" height="256"></canvas><i class="ft"></i><b class="rec"></b></div><div class="face r"><canvas width="256" height="256"></canvas><i class="ft"></i><b class="rec"></b></div>';
        document.body.appendChild(d);
        HUD={root:d};['l','r'].forEach(function(sd){var e=d.querySelector('.face.'+sd),c=e.querySelector('canvas');HUD[sd]={el:e,cv:c,g:c.getContext('2d'),tag:e.querySelector('.ft'),k:null,t0:0,until:0};});
    }
    function hudLoop(){
        hudRaf=0;if(!HUD)return;var now=performance.now(),any=false;
        ['l','r'].forEach(function(sd){var P=HUD[sd];if(!P.k)return;
            //말하는 중: 그 쪽 인물의 음성이 실제로 나오는 동안 (오른쪽=오퍼레이터 'op', 왼쪽=조종사 'player'). 음성이 없는 자막이면 자막이 뜬 동안
            var vu=window.__voiceBusyUntil||0,dn=Date.now(),vm=dn<vu-120&&window.__voiceBusyBy===(sd==='r'?'op':'player');
            if(vm){P.heard=true;P.until=Math.max(P.until,now+(vu-dn)+400);}   //음성이 끝날 때까지 창을 띄워 둠
            P.talk=vm||(!P.heard&&now<P.until-250);
            if(now>P.until||S){P.el.classList.remove('on');if(now>P.until+400||S){P.k=null;return;}}
            any=true;if(faceOk(P.k))drawFaceWin(P.g,P.cv.width,P.cv.height,P.k,(now-P.t0)/1000,sd==='r',P.talk,true);});
        if(any)hudRaf=requestAnimationFrame(hudLoop);
    }
    function hudFace(who,ms,opt){
        try{
            if(S||!who||who==='mai')return;opt=opt||{};hudBuild();
            if(opt.top){HUD.root.style.setProperty('--gdfh-top',opt.top);HUD.root.style.setProperty('--gdfh-topm',opt.top);}
            if(opt.w){HUD.root.style.setProperty('--gdfh-w',opt.w);HUD.root.style.setProperty('--gdfh-wm',opt.w);}
            var f=opt.fem!=null?opt.fem:fem(),k=who==='pilot'?(f?'pilot_f':'pilot_m'):who==='op'?(f?'op_m':'op'):who;if(!FACE_SRC[k]&&!faceGen(k))return;
            faceLoad(k);if(k==='ranger'&&!faceOk(k))return;   //(바이오 인간) 그림이 아직 없거나 못 받았으면 빈 창을 띄우지 않음
            var side=(who==='pilot'||who==='op')?'l':'r',P=HUD[side],now=performance.now();
            if(P.k!==k||!P.el.classList.contains('on'))P.t0=now;
            P.k=k;P.heard=false;P.until=now+(ms||2600);P.tag.textContent=({pilot:'PILOT · CH-01',op:'OPERATOR',ctl:'CONTROL',ranger:'UNKNOWN · BIO SIGNAL'})[who]||'';P.el.classList.toggle('ctl',who==='ctl');P.el.classList.toggle('bio',who==='ranger');P.el.classList.add('on');
            if(!hudRaf)hudRaf=requestAnimationFrame(hudLoop);
        }catch(e){}
    }
    function faceUpdate(sl){   //장면이 바뀔 때: 이 장면 말하는 사람 얼굴 창을 띄우거나 내림 (플레이어는 왼쪽, 오퍼레이터·관제는 오른쪽)
        if(!FP)return;var k=faceKey(sl);if(k)faceLoad(k);
        var ok=faceOk(k),side=sl&&sl.who==='pilot'?'l':'r';
        ['l','r'].forEach(function(sd){var P=FP[sd];
            if(ok&&sd===side){if(P.k!==k||!P.el.classList.contains('on'))P.t0=performance.now();P.k=k;P.el.classList.add('on');P.el.classList.toggle('op',sl.who==='op');P.el.classList.toggle('ctl',sl.who==='ctl');P.tag.textContent=FACE_TAG[sl.who]||'';}
            else P.el.classList.remove('on');});
    }
    function faceFrame(){
        if(!FP||!S)return;
        ['l','r'].forEach(function(sd){var P=FP[sd];if(!P.k||!P.el.classList.contains('on'))return;if(!faceOk(P.k))return;
            drawFaceWin(P.g,P.cv.width,P.cv.height,P.k,(performance.now()-P.t0)/1000,sd==='r',!!(S.typer&&S.slide&&(sd==='l'?S.slide.who==='pilot':S.slide.who!=='pilot')));});
    }
    //등장인물: 플레이어(남·여 조종사), 기체 오퍼레이터(안내자), 외부 관제 안내원(ctl), M.A.I
    var WHO={op:['OPERATOR','#7fd8ff'],ctl:['CONTROL · 관제','#9fe8c8'],pilot:['PILOT','#cfe3ff'],mai:['M.A.I','#ff4a3a'],'':['','#fff']};
    function fem(){try{return !!FEM;}catch(e){return false;}}
    function txtOf(sl){return Array.isArray(sl.t)?sl.t[fem()?1:0]:sl.t;}
    function blip(f,v){var e=eng();if(!e)return;try{var ctx=e.ctx,t0=ctx.currentTime,o=ctx.createOscillator(),g=ctx.createGain();o.type='square';o.frequency.setValueAtTime(f,t0);g.gain.setValueAtTime(.0001,t0);g.gain.linearRampToValueAtTime(v,t0+.004);g.gain.exponentialRampToValueAtTime(.001,t0+.08);o.connect(g);g.connect(e.out);o.start(t0);o.stop(t0+.09);}catch(err){}}
    //타이핑 소리: 옛 단말 같은 클래식 비프 (audiofx.js 의 GDAudio.typeBeep, 인트로와 같은 소리)
    function keyClick(){try{if(window.GDAudio&&GDAudio.typeBeep)GDAudio.typeBeep();}catch(e){}}
    function glitchSnd(){var e=eng();if(!e)return;try{var ctx=e.ctx,t0=ctx.currentTime,len=Math.floor(ctx.sampleRate*.35),b=ctx.createBuffer(1,len,ctx.sampleRate),d=b.getChannelData(0);for(var i=0;i<len;i++){var k=i/len;d[i]=(Math.random()*2-1)*Math.sin(Math.PI*k)*(.55+.45*Math.sin(k*40));}   //(깨짐 보완) 뚝뚝 끊기던 잡음 -> 부드럽게 커졌다 작아지는 전파 잡음
        var src=ctx.createBufferSource();src.buffer=b;var f=ctx.createBiquadFilter();f.type='bandpass';f.frequency.value=1500;f.Q.value=.7;var g=ctx.createGain();g.gain.value=.1;src.connect(f);f.connect(g);g.connect(e.out);src.start(t0);}catch(err){}}

    function txtSet(s){elTxt.textContent=s;}
    function typeTo(str,done){
        clearInterval(S.typer);var i=0;S.full=str;var caret=document.createElement('span');caret.className='caret';txtSet('');
        S.typer=setInterval(function(){i++;txtSet(str.slice(0,i));elTxt.appendChild(caret);var ch=str.charAt(i-1);if(ch!==' '&&S.slide&&S.slide.who!=='mai')keyClick();if(i>=str.length){clearInterval(S.typer);S.typer=null;if(done)done();}},42);
    }
    function show(k){
        if(!S)return;var st=STORY[S.n];
        if(k>=st.slides.length){finish(true);return;}
        S.k=k;var sl=st.slides[k];S.slide=sl;S.sceneT0=performance.now();S.fade=0;
        var dots=elDots.children;for(var i=0;i<dots.length;i++)dots[i].classList.toggle('on',i===k);
        var who=WHO[sl.who||'']||WHO[''];elWho.textContent=who[0];elWho.style.color=who[1];
        root.querySelector('.story').classList.toggle('mai',sl.who==='mai');
        faceUpdate(sl);   //조종사·관제 대사면 얼굴 창
        elTxt.classList.toggle('nar',!sl.who);
        var txt=txtOf(sl),vd=0;
        if(sl.mai){elEn.style.display='';elEn.textContent=MAI_EN[sl.mai]||'';glitchSnd();var key=sl.mai;clearTimeout(S.vt);S.vt=setTimeout(function(){if(S&&S.slide===sl)GDMai.say(key,{vol:sl.tiny?.6:1});},350);vd=GDMai.dur(key)*1000+350;}
        else{elEn.style.display='none';elEn.textContent='';}
        typeTo(txt);
        clearTimeout(S.timer);
        var ms=Math.max(sl.flare?6200:3600,txt.length*60+1800,vd+1400);S.ms=ms;
        S.timer=setTimeout(function(){show(S.k+1);},ms);
    }
    function tap(){
        if(!S||S.ending)return;
        if(S.typer){clearInterval(S.typer);S.typer=null;txtSet(S.full);return;}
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
        if(FP){FP.l.el.classList.remove('on');FP.r.el.classList.remove('on');}
        root.classList.remove('on');try{if(S.bg&&window.GDCity&&GDCity.bgSet)GDCity.bgSet(S.bg);}catch(e){}
        var s=S;
        setTimeout(function(){root.style.display='none';cancelAnimationFrame(s.raf);if(S===s)S=null;if(callDone&&s.done){try{s.done();}catch(e){}}try{if(!S&&window.GDAudio&&GDAudio.muteGame)GDAudio.muteGame(false);}catch(e){}},620);   //다음 스테이지가 시작된 뒤 게임 소리를 다시 켬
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
        try{faceFrame();}catch(e){}
        if(sl.fromWhite){var fw=Math.max(0,1-t/1.6);if(fw>0){cx.fillStyle='rgba(255,250,242,'+(fw*fw)+')';cx.fillRect(0,0,w,h);}}   //하얀 빛 속에서 서서히 재부팅 장면으로
        else if(sl.flare){}   //새벽 마지막 장면은 앞 장면에서 그대로 이어짐 (검게 깜빡이지 않게)
        else{var fa=Math.max(0,1-t/.5);if(fa>0){cx.fillStyle='rgba(0,0,0,'+fa+')';cx.fillRect(0,0,w,h);}}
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
            st.slides.forEach(function(sl){faceLoad(faceKey(sl));});   //얼굴 그림 미리 불러둠
            try{if(window.GDAudio&&GDAudio.muteGame)GDAudio.muteGame(true);}catch(e){}   //(겹침 방지) 뒤 게임의 효과음·스테이지 환경음·목소리를 데모 동안 잠금
            try{if(window.GDMusic){S.music=GDMusic.track('d'+n,{volume:.55});S.music.play();}}catch(e){}
            root.style.display='block';void root.offsetWidth;root.classList.add('on');
            show(0);S.raf=requestAnimationFrame(frame);
            return true;
        },
        skip:function(){skip(true);},
        faceLoad:faceLoad,   //얼굴 그림 미리 불러두기 (예: 'ranger')
        hudFace:hudFace,   //(프롤로그·스테이지 플레이) 대사가 나올 때 얼굴 창을 잠깐 띄움: hudFace('pilot'|'op'|'ctl', 밀리초, {fem, top})
        faceTest:function(c,k,t,talk){faceLoad(k);drawFaceWin(c.getContext('2d'),c.width,c.height,k,t||1,k!=='pilot_m'&&k!=='pilot_f',talk);}   //(확인용) 얼굴 창 그림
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
