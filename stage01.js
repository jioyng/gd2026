/////////////////////////////게임용 캔버스 관련 설정///////////////////////////////////////////
// var GAME_STATE_READY = 0; // 준비
// var GAME_STATE_GAME = 1;  // 게임 중
// var GAME_STATE_OVER = 2;  // 게임 오버

// 게임 상태값을 저장하는 변수
//var GameState = GAME_STATE_READY; // 초깃값은 준비 상태

//게임 진행시 필요한 이벤트 선언
window.addEventListener("load",drawScreen, false);
window.addEventListener("keydown",onkeyDown, false);
window.addEventListener("keyup",onkeyUp, false);
//더블클릭시
//window.addEventListener("dblclick",onDblkeyDown, false);
 
//제일 처음 페이지 load 여부
var first_load_yn = "Y";

//필요한 이벤트 객체 선언 
var strKeyEventType = "None";
var strKeyEventValue = "None";

//게임 캠퍼스
var theCanvas = document.getElementById("GameCanvas");

//전체 화면 크기에 맞추기(화면 가로/세로)
var ls_width = window.innerWidth;
var ls_height = window.innerHeight;	        	//터치 드래그시 상단 주소창 숨기기위해 높이값 더줌.

/////////////////////////////세로모드: 가상 해상도///////////////////////////////////////////
//게임은 항상 가로 VIRTUAL_W 픽셀의 세로 화면으로 그리고, 실제 화면 크기에 맞춰 확대/축소해서 보여준다.
//(게임 로직의 좌표/크기 값은 그대로 두고 화면 비율만 세로로 바뀜)
var VIRTUAL_W = 720;
var VIRTUAL_MIN_H = 1280;   //가로로 긴 화면(PC 모니터)에서는 9:16 세로 화면으로 가운데 표시
var VIRTUAL_MAX_H = 1700;   //아주 길쭉한 화면에서 너무 길어지지 않도록
var VIRTUAL_H = 0;          //처음 한 번 정해지면 게임 중에는 바뀌지 않음(주소창이 숨겨져도 화면이 튀지 않도록)
//(멀티 플레이) 두 기기의 게임 좌표가 같아야 하므로 화면 비율을 9:16(720x1280)으로 고정
try { if (/[?&]mp=(host|guest)/.test(location.search)) VIRTUAL_H = 1280; } catch (e) {}
var view_scale = 1;

function calcVirtualSize(){
    if (VIRTUAL_H == 0){
        //휴대폰: 브라우저 창이 아니라 휴대폰 화면 전체 비율 사용(전체 화면/설치 앱에서 꽉 차게)
        var touch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
        var ratio = window.innerHeight / window.innerWidth;
        if (touch && screen.width && screen.height){
            ratio = Math.max(screen.width, screen.height) / Math.min(screen.width, screen.height);
        }
        var h = Math.round(VIRTUAL_W * ratio);
        if (h < VIRTUAL_MIN_H) h = VIRTUAL_MIN_H;
        if (h > VIRTUAL_MAX_H) h = VIRTUAL_MAX_H;
        VIRTUAL_H = h;
    }
    ls_width = VIRTUAL_W;
    ls_height = VIRTUAL_H;
}

//가상 화면을 실제 화면에 맞게 확대/축소하고 가운데 정렬
function fit_scale(){
    var wrap = document.getElementById("can_div");
    if (!wrap) return;
    view_scale = Math.min(window.innerWidth / VIRTUAL_W, window.innerHeight / VIRTUAL_H);
    var left = Math.max(0, (window.innerWidth - VIRTUAL_W * view_scale) / 2);
    var top = Math.max(0, (window.innerHeight - VIRTUAL_H * view_scale) / 2);
    wrap.style.transformOrigin = "0 0";
    wrap.style.transform = "scale(" + view_scale + ")";
    wrap.style.left = left + "px";
    wrap.style.top = top + "px";
}

//터치/마우스 화면 좌표 -> 게임(가상 화면) 좌표
function toGameXY(event){
    var r = theCanvas.getBoundingClientRect();
    var cx = (event.clientX !== undefined) ? event.clientX : event.pageX;
    var cy = (event.clientY !== undefined) ? event.clientY : event.pageY;
    return {
        x: (cx - r.left) * VIRTUAL_W / r.width,
        y: (cy - r.top) * VIRTUAL_H / r.height
    };
}

window.addEventListener("resize", fit_scale, false);
window.addEventListener("orientationchange", function(){ setTimeout(fit_scale, 300); }, false);
// var ls_width = document.innerWidth;
// var ls_height = document.innerHeight;	        	//터치 드래그시 상단 주소창 숨기기위해 높이값 더줌.
Context
var docV = document.documentElement;

//윈도우 리사이징 호출BtnaimX
//window.addEventListener("resize",  fit_resize);

//게임 로드시 켐퍼스 리사이징 조정
fitToContainer(theCanvas);

//게임 진행 및 상태 컨텍스트(게임 오브젝트(플레이어 및 적) : 진행  + 컨트롤 + 스코어,게임 상태 표시 : 시작, 진행, 멈춤, 종료 메세지)
var Context = theCanvas.getContext("2d");
//게임 컨트롤(방향키 및 공격버튼)
var Context2 = theCanvas.getContext("2d");
//게임배경 컨텍스트(게임 콜로니 내부)
var Context3 = theCanvas.getContext("2d");
//게임 표적
var Context4 = theCanvas.getContext("2d");
//게임배경 컨텍스트(게임 콜리니 외부)
var Context5 = theCanvas.getContext("2d");
//게임스킬 컨텍스트
var Context6 = theCanvas.getContext("2d");
var xxAim = 0;
var yyAim = 0;

//게임 화면 경계
var minX = theCanvas.offsetLeft;
var maxX = theCanvas.clientWidth - minX;
var minY = theCanvas.offsetTop;
var maxY = theCanvas.clientHeight - minY;
var add_borderX = 0;
var add_borderY = 0;

//백그라운드 사이즈 
var backgroundWidth = theCanvas.clientWidth; 
var backgroundHeight = theCanvas.clientHeight;  
var backgroundX = 0; 
var backgroundY = 0;  
var backgroundAngle = 0;

/////////////////////////////////////////게임 컨트롤 관련 설정//////////////////////////////////////////
//캔버스 엘리먼트로 게임 컨트롤 버튼 변경 => 둠객체사용시 화면 확대 축소됨 에 따른 불편 생김(기존 조종 컨트롤 돔객체는 hidden 처리)
//키입력 저장 array
var isKeyDown = [];
var isKeyCode = null;

var directonUp = null;
var directonDown = null;
var directonLeft = null;
var directonRight = null;
var directonUpLeft = null;
var directonUpRight = null;
var directonDownLeft = null;
var directonDownRight = null;
var directonMiddle = null;
var directionDblTime = 0;
var isBfKeyCode = null;

var button01 = null;
var button02 = null;
var button03 = null;
var button04 = null;

//컨트롤 진하게 옵션 색상
var ls_CColor = localStorage.getItem('control_color');

//DEV 모드 옵션 색상
var ls_DColor = localStorage.getItem('dev_color'); 

// //전체화면
// var ls_TColor = localStorage.getItem('total_color');
// if (ls_TColor == "yellow"){
//     toggleFullScreen();
// }

//목소리 재생 옵션 색상
var ls_VColor = localStorage.getItem('voice_color');
//GitHub Pages에서 play.html?stage=2로 바로 열어도 메인 화면과 같은 기본 음성/자막 설정을 쓴다.
//사용자가 직접 'white'로 꺼 둔 설정은 그대로 유지한다.
if (ls_VColor == null) {
    try {
        var directStageParams = new URLSearchParams(window.location.search), directBoss = directStageParams.get('boss');
        if (directStageParams.get('stage') === '2' || directBoss === 'centipede' || directBoss === 'fusion' || directBoss === 'final') {
            ls_VColor = 'yellow'; localStorage.setItem('voice_color', ls_VColor);
        }
    } catch (e) {}
}


//////////////////세로모드 조작 버튼 배치 (화면 아래쪽: 왼쪽 방향키, 오른쪽 공격 버튼)
//버튼 중심/반지름 (라벨 표시와 레이져 조준 기준에도 사용)
var CTRL_AREA_H = 380;     //아래쪽 조작 영역 높이(모바일에서는 플레이어가 이 영역 위에서만 움직임)
var btn01X, btn01Y, btn01R; //공격
var btn02X, btn02Y, btn02R; //회피(워프)
var btn03X, btn03Y, btn03R; //무기변경
var btn04X, btn04Y, btn04R; //검

function layoutControls(){
    //한손 조작: 방향키/공격버튼 없이 오른쪽 아래 엄지 닿는 곳에 작은 버튼 3개
    if (ONE_HAND){
        var none = new Path2D();
        directonUp = directonLeft = directonRight = directonDown = none;
        directonUpLeft = directonUpRight = directonDownLeft = directonDownRight = directonMiddle = none;
        button01 = none;
        btn01X = maxX / 2; btn01Y = maxY - 200; btn01R = 0;       //(자동 공격이라 버튼 없음)
        //오른쪽 끝에 세로로 정렬, 크게 (검 버튼은 숨김: 근접 시 자동 검)
        //회피 버튼은 숨김(같은 방향 두 번 밀기로 회피), 특수무기 버튼만 오른쪽 아래에 크게
        btn02X = -999; btn02Y = -999; btn02R = 0;
        btn03X = maxX - 118; btn03Y = maxY - 380; btn03R = 98;    //특수무기(무기 변경): 크게, (회피에 방해되지 않게 100 위로)
        btn04X = -999; btn04Y = -999; btn04R = 0;
        button02 = new Path2D();
        button03 = new Path2D(); button03.arc(btn03X, btn03Y, btn03R, 0, 2*Math.PI, true);
        button04 = new Path2D();
        return;
    }

    //방향키(왼쪽 아래)
    var dx = minX + 15;           //방향키 왼쪽 끝
    var dy = maxY - 345;          //방향키 위쪽 끝

    directonUp = new Path2D();
    directonUp.rect(dx + 110, dy, 100, 130);

    directonLeft = new Path2D();
    directonLeft.rect(dx, dy + 115, 130, 100);

    directonRight = new Path2D();
    directonRight.rect(dx + 190, dy + 115, 130, 100);

    directonDown = new Path2D();
    directonDown.rect(dx + 110, dy + 200, 100, 130);

    directonUpLeft = new Path2D();
    directonUpLeft.rect(dx + 25, dy + 30, 80, 80);

    directonUpRight = new Path2D();
    directonUpRight.rect(dx + 215, dy + 30, 80, 80);

    directonDownLeft = new Path2D();
    directonDownLeft.rect(dx + 25, dy + 220, 80, 80);

    directonDownRight = new Path2D();
    directonDownRight.rect(dx + 215, dy + 220, 80, 80);

    directonMiddle = new Path2D();
    directonMiddle.arc(dx + 160, dy + 165, 30, 0, 2*Math.PI, true);

    //공격 버튼들(오른쪽 아래)
    btn01X = maxX - 130; btn01Y = maxY - 175; btn01R = 100;   //메인공격
    btn02X = maxX - 300; btn02Y = maxY - 75;  btn02R = 58;    //와프(회피)
    btn03X = maxX - 300; btn03Y = maxY - 290; btn03R = 72;    //스킬(무기)변경
    btn04X = maxX - 130; btn04Y = maxY - 345; btn04R = 62;    //기본스킬(검)

    button01 = new Path2D();
    button01.arc(btn01X, btn01Y, btn01R, 0, 2*Math.PI, true);

    //회피 버튼 숨김(같은 방향 두 번으로 회피)
    button02 = new Path2D();

    button03 = new Path2D();
    button03.arc(btn03X, btn03Y, btn03R, 0, 2*Math.PI, true);

    //검 버튼 숨김(적이 다가오면 자동 검)
    button04 = new Path2D();
}

//PC(키보드/마우스) 조작 여부: 윈도우이면서 터치스크린이 없는 경우
var IS_PC_CONTROL = navigator.platform.substr(0,3) == "Win" && !(navigator.maxTouchPoints > 0);

//모바일(터치 조작)인지 여부 - 윈도우 PC에서는 화면 버튼을 숨기고 키보드/마우스로 조작
function isTouchControl(){
    return !IS_PC_CONTROL;
}

/////////////////////////////한손 조작///////////////////////////////////////////
//화면 어디든 엄지를 대고 끌면 그 방향으로 이동(떠다니는 조이스틱), 누르고 있는 동안 가까운 적을 자동 공격.
//메인 화면의 "한손 조작" 옵션을 끄면 예전 방향키 조작(classic)으로 플레이.
var CONTROL_MODE = localStorage.getItem('control_mode') || 'onehand';
var ONE_HAND = isTouchControl() && CONTROL_MODE != 'classic';
if (ONE_HAND) CTRL_AREA_H = 190;   //한손 조작은 버튼이 작아서 플레이 영역이 더 넓음

var joy = { active:false, id:null, bx:0, by:0, x:0, y:0, dir:null, lastDir:null };
var JOY_DEAD = 18;     //이 거리 안에서는 멈춤
var JOY_MAX = 85;      //조이스틱 반경(더 끌면 받침이 손가락을 따라옴)
var autoFireOn = false;
var gdSpaceHeld = false;   //(PC) 스페이스키를 누르고 있는 동안 특수무기 자동 발사 (손가락 자동 공격과 같은 간격)
window.addEventListener('blur', function(){ gdSpaceHeld = false; });
var lastAutoFire = -999;
var AUTO_FIRE_GAP = {1:14, 2:18, 3:140, 4:95, 5:45};   //(폭열탄 190 -> 140: 약 1초 빠르게)   //폭열탄은 한 번 쏜 뒤 더 오래 기다림(110 -> 190, 약 1.6초 더)   //무기별 자동 발사 간격(프레임)

//8방향 -> 기존 방향키 코드
var JOY_DIRS = [
    {code:39, ev:"ArrowRight", way:'R'},  {code:34, ev:"", way:'RD'},
    {code:40, ev:"ArrowDown",  way:'D'},  {code:35, ev:"", way:'LD'},
    {code:37, ev:"ArrowLeft",  way:'L'},  {code:36, ev:"", way:'LU'},
    {code:38, ev:"ArrowUp",    way:'U'},  {code:33, ev:"", way:'RU'}
];

function joyStop(){
    isKeyCode = "81";
    strKeyEventValue = "";
    pmovex = 0;
    pmovey = 0;
    joy.dir = null;
}

function joyUpdate(){
    var dx = joy.x - joy.bx, dy = joy.y - joy.by;
    var dist = Math.sqrt(dx*dx + dy*dy);
    if (dist > JOY_MAX){            //받침이 손가락을 따라옴
        joy.bx = joy.x - dx / dist * JOY_MAX;
        joy.by = joy.y - dy / dist * JOY_MAX;
    }
    if (dist < JOY_DEAD){ if (joy.dir != null) joyStop(); return; }
    //(쉽게 회피) 손을 떼지 않고 가운데 쪽으로 살짝 당겼다가 다시 밀어도 "두 번 민 것"으로
    //(한 번 멀리 밀었다가 -> 가운데 근처로 돌아오면 준비 -> 다시 멀리 밀면 두 번째)
    if (dist > JOY_DEAD * 2.6) joy.wentOut = true;
    if (joy.mouse) joy.wentOut = joy.rearm = false;   //(PC 마우스) 회피는 두 번 클릭으로 따로 처리
    if (joy.wentOut && dist < JOY_DEAD * 2){ joy.rearm = true; joy.wentOut = false; }
    var sector = Math.round(Math.atan2(dy, dx) / (Math.PI / 4));
    var d = JOY_DIRS[(sector + 8) % 8];
    if (joy.rearm && dist > JOY_DEAD * 2.6){ joy.rearm = false; gdDirTap(d.code, true); }
    if (joy.dir != d.code){
        if (joy.dir == null && !joy.mouse) gdDirTap(d.code, true);   //같은 방향을 빠르게 두 번 밀면 회피
        //방향이 바뀌면 이전 관성을 없애서 바로 반응하도록
        pmovex = 0;
        pmovey = 0;
        joy.dir = d.code;
        joy.lastDir = d.code;
        isKeyCode = d.code;
        strKeyEventValue = d.ev;
        wayBefore = d.way;
    }
}

//메인화면 상단 "버튼" 켜짐 = 무기변경 버튼/조이스틱 보임, 꺼짐(기본) = 안 보이고 그 자리도 이동 조작으로 (무기는 아이템을 먹으면 자동으로 바뀜)
function gdWeaponBtnOn(){ return ls_CColor == 'red'; }
function inOneHandButton(p){
    return Context.isPointInPath(button02, p.x, p.y) ||
           (gdWeaponBtnOn() && ownedWeapons.length >= 2 && Context.isPointInPath(button03, p.x, p.y)) ||   //잠겨 있으면 그 자리도 조이스틱으로
           Context.isPointInPath(button04, p.x, p.y);
}

function joyBegin(p, id){
    if (joy.active || status != 2) return;
    if (inOneHandButton(p)) return;
    joy.active = true; joy.id = id;
    joy.bx = joy.x = p.x; joy.by = joy.y = p.y; joy.rearm = false; joy.wentOut = false;
    joy.dir = null;
    autoFireOn = true;
}
function joyMove(p, id){
    if (!joy.active || joy.id !== id) return;
    //좌우로 빠르게 밀면 베기(근접전일 때)
    var ddx = p.x - joy.x;
    if (Math.abs(ddx) > 20) gdSwipe(ddx > 0 ? 1 : -1);
    joy.x = p.x; joy.y = p.y;
    joyUpdate();
}
function joyEnd(id){
    if (!joy.active || joy.id !== id) return;
    joy.active = false; joy.id = null;
    autoFireOn = false;
    joyStop();
}

if (ONE_HAND){
    theCanvas.addEventListener('touchstart', function(e){
        for (var i = 0; i < e.changedTouches.length; i++){
            var t = e.changedTouches[i];
            joyBegin(toGameXY(t), t.identifier);
        }
    }, {passive:true});
    theCanvas.addEventListener('touchmove', function(e){
        //끌기를 브라우저가 스크롤/당겨서 새로고침/화면 넘기기 동작으로 쓰지 못하게 막음 (플레이 중 전체 화면이 풀리던 문제)
        if (e.cancelable) e.preventDefault();
        for (var i = 0; i < e.changedTouches.length; i++){
            var t = e.changedTouches[i];
            joyMove(toGameXY(t), t.identifier);
        }
    }, {passive:false});
    var joyTouchEnd = function(e){
        for (var i = 0; i < e.changedTouches.length; i++) joyEnd(e.changedTouches[i].identifier);
    };
    theCanvas.addEventListener('touchend', joyTouchEnd, {passive:true});
    theCanvas.addEventListener('touchcancel', joyTouchEnd, {passive:true});

    //마우스로도 같은 조작 (터치가 흉내낸 마우스 이벤트는 무시)
    theCanvas.addEventListener('mousedown', function(e){ if (!e.handler_simulated && e.button == 0) joyBegin(toGameXY(e), 'mouse'); });
    window.addEventListener('mousemove', function(e){ if (!e.handler_simulated) joyMove(toGameXY(e), 'mouse'); });
    window.addEventListener('mouseup', function(e){ if (!e.handler_simulated) joyEnd('mouse'); });
}

//////////////////(PC) 마우스 조작: 휴대폰 터치와 같게
//왼쪽 버튼을 누르고 있으면 커서 쪽으로 이동 + 특수무기 자동 발사(커서 쪽 조준), 두 번 빠르게 누르면 그쪽으로 회피
var gdMouse = { down: false, last: 0 };
function gdMouseDown(p){
    var now = performance.now(), dbl = now - gdMouse.last < 330; gdMouse.last = now;
    gdMouse.down = true;
    joy.active = true; joy.id = 'pcmouse'; joy.mouse = true; joy.x = p.x; joy.y = p.y; joy.dir = null;
    autoFireOn = true; lastAutoFire = -999;   //누르는 순간 바로 한 발
    gdMouseTick();
    if (dbl){
        var cx = playerX + playerWidth / 2, cy = playerY + playerHeight / 2, dx = p.x - cx, dy = p.y - cy;
        if (dx * dx + dy * dy > JOY_DEAD * JOY_DEAD){ var d = JOY_DIRS[(Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) + 8) % 8]; gdDash(d.way); }
    }
}
function gdMouseUp(){
    if (!gdMouse.down) return;
    gdMouse.down = false;
    if (joy.id == 'pcmouse'){ joy.active = false; joy.id = null; joy.mouse = false; autoFireOn = false; joyStop(); }
}
function gdMouseTick(){   //매 프레임: 기체 가운데를 조이스틱 받침으로 (기체가 커서에 닿으면 멈춤)
    if (!gdMouse.down || !joy.mouse) return;
    if (status != 2){ gdMouseUp(); return; }
    joy.bx = playerX + playerWidth / 2; joy.by = playerY + playerHeight / 2;
    joyUpdate();
}
window.addEventListener('mousemove', function(e){ if (gdMouse.down && joy.mouse){ var p = toGameXY(e); joy.x = p.x; joy.y = p.y; } });
window.addEventListener('mouseup', function(e){ if (e.button == 0) gdMouseUp(); });
window.addEventListener('blur', gdMouseUp);

//가장 가까운 적(없으면 화면 소실점 쪽)을 조준
function autoAimTarget(){
    var px = playerX + playerWidth / 2, py = playerY;
    var best = null, bestD = 1e12;
    for (var i = 0; i < enemy_array.length; i++){
        var en = enemy_array[i];
        if (!en || en.enemyx == null) continue;
        var ex = en.enemyx + (en.enemyw || 0) / 2;
        var ey = en.enemyy + (en.enemyh || 0) / 2;
        if (ex < 0 || ex > maxX || ey < 0 || ey > maxY) continue;
        var d = (ex - px) * (ex - px) + (ey - py) * (ey - py);
        if (d < bestD){ bestD = d; best = {x:ex, y:ey}; }
    }
    return best || { x: theCanvas.clientWidth / 2 + xxAim, y: theCanvas.clientHeight / 4 + yyAim };
}

//공격 버튼을 누른 것과 같은 발사 처리
function playerFire(tx, ty){
    if (!skill) return;   //아직 특수무기가 없음 (지상 기관총은 따로 자동 발사)
    if (skill == 1){ spawnRail(); try { shootgun_sound.currentTime = 0.2; shootgun_sound.play(); } catch (e) {} return; }
    if (skill >= 2 && skill <= 5){ gdFireWeapon(skill, tx, ty); return; }   //2~5번: 새 무기 시스템
    if (skill == 1){
        shootgun_sound.currentTime = 0.2; shootgun_sound.play();
    }else if (skill == 2){
        laser_sound.currentTime = 0; laser_sound.play();
    }else if (skill == 3){
        timmer_sound.currentTime = 0.8; timmer_sound.play();
    }else if (skill == 4){
        warp_sound.currentTime = 0; warp_sound.play();
    }else if (skill == 5){
        missile_sound.currentTime = 0.8; missile_sound.play();
    }
    BtnaimX = tx;
    BtnaimY = ty;
    laser_r = Math.atan2((playerY - ty), (playerX - tx) * -1);
    if (laser_r < 0) laser_r += Math.PI * 2;
    laser_d = laser_r * 180 / Math.PI;
    laser_init();
    laser_yn = 'Y';
}

function autoFire(){
    if (!((autoFireOn && (ONE_HAND || joy.mouse)) || gdSpaceHeld) || !skill || status != 2 || ready_time > 0 || window.__gdDying) return;
    var gap = skill == 3 ? gdBombGap() : Math.max(4, Math.round((AUTO_FIRE_GAP[skill] || 20) / (1 + 0.22 * gdPL())));   //파워가 오르면 연사 빨라짐 (폭열탄은 조금씩)
    if (gameTime - lastAutoFire < gap) return;
    lastAutoFire = gameTime;
    var t = gdShotTarget();   //움직이는 방향(멈추면 앞)으로 발사
    playerFire(t.x, t.y);
}

//////////////////출격 후 시작 위치(가운데 조금 아래)로 부드럽게 이동
var introSettled = false;
function settleIntro(){
    if (introSettled || status != 2) return;
    if (player_size > 140) return;                       //아직 출격 연출 중
    //플레이어가 직접 움직이기 시작하면 그만
    if ((joy && joy.dir != null) || pmovex != 0 || pmovey != 0) { introSettled = true; return; }
    var tx = (maxX - playerWidth) / 2 + (window.gdMpStartOffset || 0);   //(멀티) 호스트는 조금 왼쪽, 게스트는 오른쪽
    var ty = maxY * PLAYER_START_Y - playerHeight / 2;
    playerX += (tx - playerX) * 0.12;
    playerY += (ty - playerY) * 0.12;
    if (Math.abs(tx - playerX) < 2 && Math.abs(ty - playerY) < 2) introSettled = true;
}

//////////////////게임 균형(난이도)
//시간이 지날수록 조금씩 어려워짐: 레벨 0~6 (약 30초마다 1단계)
//스테이지가 오를수록 처음부터 한 단계씩 더 어렵게
var gdInitialStage = 1;
try {
    var gdInitialParams = new URLSearchParams(window.location.search);
    if (gdInitialParams.get('stage') === '2' || gdInitialParams.get('boss') === 'centipede' || gdInitialParams.get('boss') === 'final' || gdInitialParams.get('boss') === 'fusion' || gdInitialParams.get('boss') === 's2final') gdInitialStage = 2;
    if (gdInitialParams.get('stage') === '3' || gdInitialParams.get('boss') === 's3mid' || gdInitialParams.get('boss') === 's3final') gdInitialStage = 3;   //스테이지 03 바로 시작 (테스트: ?stage=3, ?boss=s3mid, ?boss=s3final)
    if (gdInitialParams.get('stage') === '4' || gdInitialParams.get('boss') === 's5mid' || gdInitialParams.get('boss') === 's5final' || gdInitialParams.get('boss') === 's5twins') gdInitialStage = 4;   //스테이지 04(반중력 터널) 바로 시작 (테스트: ?stage=4, ?boss=s5mid, ?boss=s5final, ?boss=s5twins)
    if (gdInitialParams.get('stage') === '5' || gdInitialParams.get('boss') === 's4mid' || gdInitialParams.get('boss') === 's4final') gdInitialStage = 5;   //스테이지 05(원시 지구) 바로 시작 (테스트: ?stage=5, ?boss=s4mid, ?boss=s4final)
    if (gdInitialParams.get('stage') === '6' || gdInitialParams.get('boss') === 's6mid' || gdInitialParams.get('boss') === 's6final') gdInitialStage = 6;   //스테이지 06(수중 탱크) 바로 시작 (테스트: ?stage=6, ?boss=s6mid, ?boss=s6final)
    (function(){ var sn = parseInt(gdInitialParams.get('stage'), 10), bm = /^s([7-9])(mid|final)$/.exec(gdInitialParams.get('boss') || ''); if (sn >= 7 && sn <= 9) gdInitialStage = sn; if (bm) gdInitialStage = +bm[1]; })();   //스테이지 07~09 바로 시작 (테스트: ?stage=7, ?boss=s7mid, ?boss=s7final)
} catch (e) {}
var gdRetryStage = 0;   //Retry 때 이어서 시작할 스테이지 (0 = 처음부터)
var gdStage = gdInitialStage, GD_STAGES = ['R-13 도시구역', 'R-14 공업 지구', 'R-15 중앙 관제 구역', 'R-16 반중력 터널', 'R-17 생태 보존 돔', 'R-18 수중 탱크', 'R-19 생산 공장', 'R-20 궤도 낙하 구역', 'R-21 M.A.I 코어'];
function gdLevel(){ return Math.min(6, Math.floor(gameTime / 2400) + Math.min(2, gdStage - 1)); }   //약 48초마다 1단계 (초반을 길고 쉽게), 스테이지 04는 총알이 너무 많아 스테이지 03과 같은 레벨로
//적 한 마리가 한 번에 쏘는 총알 수: 처음 2발에서 레벨마다 1발씩, 원래 최대치까지
function gdBulletCap(max){ return Math.max(1, Math.min(max, 2 + gdLevel())); }
//한 번 쏜 뒤 다음 발사까지 쉬는 시간(프레임): 보스는 짧게, 레벨이 오를수록 조금씩 짧아짐
function gdReloadFrames(type){
    var base = (type == 3) ? 28 : 60;
    return Math.max(20, base - gdLevel() * 6) + Math.floor(Math.random() * 15);
}
//맞은 뒤 잠깐 무적(깜빡임)
var playerInvulUntil = 0;
var PLAYER_INVUL_FRAMES = 75;
//피격 판정은 기체 몸통 중심만 (가장자리 빛/팔다리는 제외)
var HIT_MARGIN_X = 0.33, HIT_MARGIN_Y = 0.22;

//////////////////근접전: 적은 평소 멀리서 싸우다가 가끔 한 기씩 돌격해 와서 검으로 공격.
//적이 가까이 오면 내 검이 자동으로 활성화되고, 화면을 좌우로 밀면 그 방향으로 베기.
var MELEE_RANGE = 250;          //이 거리 안이면 적이 검을 휘두름
var MELEE_ALERT = 420;          //이 거리 안이면 내 검 자동 활성화
var meleeActive = false;
var nextCharge = 1500;   //첫 돌격은 약 30초 뒤
var swordLevel = 0, SWORD_MAX = 10;
var slashes = [];               //화면에 그려지는 베기 효과
var sparks = [];                //불꽃 파편
var lastSlash = -99, lastSwipeDir = 1;
var popText = [];               //PARRY! 등 짧은 문구
var shakeUntil = 0;
var meleePrevKey = 0;

//적 크기 배율(거리감): 지평선 근처(멀리)는 작게, 플레이어 쪽으로 다가올수록 크게
function gdEnemyScale(e){
    if (!e || e.enemyy == null || e.enemy_type == 4 || e.enemy_type == 5) return 1;
    var H = theCanvas.clientHeight;
    var k = Math.max(0, Math.min(1, (e.enemyy - H * 0.2) / (H * 0.38)));
    return 0.7 + 1.9 * k * k + (e.gdState == 'windup' ? 0.15 * Math.sin(gameTime * 0.8) : 0);
}
//그려질 크기: 거리감 배율 + 거리에 따른 최소 크기(멀리 약 40, 바로 앞 약 240)
function gdEnemyDrawSize(e, w, h){
    var s = gdEnemyScale(e), dw = w * s, dh = h * s;
    if (e.enemy_type != 4 && e.enemy_type != 5 && e.enemyy != null){
        var H = theCanvas.clientHeight;
        var k = Math.max(0, Math.min(1, (e.enemyy - H * 0.2) / (H * 0.38)));
        var minH = 40 + 200 * k * k;
        if (dh < minH){ var f = minH / Math.max(1, dh); dh = minH; dw = dw * f; }
    }
    return { dw: dw, dh: dh };
}
function gdDrawEnemy(e, w, h){
    var x = e.enemyx - 40, y = e.enemyy;
    var ds = gdEnemyDrawSize(e, w, h), dw = ds.dw, dh = ds.dh;
    e.gdDrawW = dw; e.gdDrawH = dh; e.gdBaseW = w; e.gdBaseH = h;
    drawGlowImage(e.enemyImage, '255,90,90', 12, x + w / 2 - dw / 2, y + h / 2 - dh / 2, dw, dh);   //붉은 빛 테두리(미리 그린 그림)
}

//////////////////(최적화) 빛 테두리 그림 캐시: 이미지마다 한 번만 빛 번짐을 그려두고 재사용
var glowCache = {};
function drawGlowImage(img, rgb, blur, x, y, w, h){
    if (!img || !img.complete || !img.naturalWidth){ try { Context.drawImage(img, x, y, w, h); } catch (e) {} return; }
    //기체 02(여성형): 조금 더 호리호리하게 (어깨 좁게, 허리 잘록, 골반 살짝)
    if (img._gdSlim === undefined) img._gdSlim = /\/v2\/p2(_[a-z0-9]+)?\.png/i.test(img.src || '');
    var key = img.src + '|' + rgb + '|' + blur;
    var g = glowCache[key];
    if (!g){
        //큰 원본은 줄여서 캐시(메모리/속도)
        var maxS = 256, s = Math.min(1, maxS / Math.max(img.naturalWidth, img.naturalHeight));
        var iw = Math.round(img.naturalWidth * s), ih = Math.round(img.naturalHeight * s), pad = Math.round(blur * 1.5);
        var cv = document.createElement('canvas'); cv.width = iw + pad * 2; cv.height = ih + pad * 2;
        var cx = cv.getContext('2d');
        var src = img;
        if (img._gdSlim){
            //가로 띠로 잘라 높이마다 폭을 다르게 줄여 그림 (몸매 선)
            var sl = document.createElement('canvas'); sl.width = iw; sl.height = ih;
            var sc = sl.getContext('2d'), N = 96, nh = img.naturalHeight / N, dh = ih / N;
            for (var b = 0; b < N; b++){
                var yy = (b + 0.5) / N;
                var f = 0.86 - 0.08 * Math.exp(-Math.pow((yy - 0.34) / 0.05, 2)) + 0.04 * Math.exp(-Math.pow((yy - 0.44) / 0.05, 2));
                var dw = iw * f;
                sc.drawImage(img, 0, b * nh, img.naturalWidth, nh + 0.5, (iw - dw) / 2, b * dh, dw, dh + 0.5);
            }
            src = sl;
        }
        cx.shadowColor = 'rgba(' + rgb + ',0.95)'; cx.shadowBlur = blur;
        cx.drawImage(src, pad, pad, iw, ih);
        g = glowCache[key] = { c: cv, iw: iw, ih: ih, pad: pad };
    }
    var sx = w / g.iw, sy = h / g.ih;
    Context.drawImage(g.c, x - g.pad * sx, y - g.pad * sy, g.c.width * sx, g.c.height * sy);
}
//총알 머리 빛 그림 캐시(색마다 하나)
var bulletSprites = {};
function bulletSprite(rgb){
    if (bulletSprites[rgb]) return bulletSprites[rgb];
    var c = document.createElement('canvas'); c.width = c.height = 64;
    var g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(' + rgb + ',0.95)'); gr.addColorStop(1, 'rgba(' + rgb + ',0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    return (bulletSprites[rgb] = c);
}

//////////////////적 총알 (새 시스템): 원근감(멀리 작게 -> 다가올수록 크고 빠르게), 빛나는 꼬리, 다양한 패턴
//레벨이 오를수록 패턴이 늘어남: 조준탄 -> 3갈래 -> 물결탄 -> 원형 탄막 -> 회전 탄막 -> 유도 미사일
var eBullets = [];
var EB_COLOR = { rocket:'255,200,90', aim:'255,90,70', spread:'255,150,60', wave:'220,100,255', ring:'255,80,170', spiral:'110,200,255', homing:'255,170,60', jet:'255,120,90' };
//aim 조준탄, rocket 직선 미사일 연발, laser 충전 후 직선 레이저, spread 3갈래, wave 물결, ring 원형, spiral 회전, homing 유도
var EB_PATTERNS = ['aim', 'spread', 'rocket', 'laser', 'wave', 'ring', 'spiral', 'homing'];
//레벨별로 쓸 수 있는 공격 수: 초반(0)은 조준탄만, 1단계 3갈래+직선 미사일, 2단계부터 (얇은) 레이저, 이후 하나씩
function gdUnlockedPatterns(lv, boss){ var n = lv <= 0 ? 1 : (lv == 1 ? 3 : 2 + lv); if (boss) n = Math.max(5, n + 2); return Math.min(EB_PATTERNS.length, n); }
function gdMaxBullets(){ return 12 + gdLevel() * (gdStage >= 4 ? 6 : 10); }   /*(쉽게) 동시에 있는 총알 최대 수 줄임 (예전 14 + 단계*14)*/   //화면에 동시에 있는 적 총알 최대 수 (스테이지 04는 조금 적게)
function eShoot(owner, x, y, ang, spd, kind){
    if (eBullets.length >= gdMaxBullets() + (owner && owner.enemy_type == 24 ? 22 : (owner && owner.enemy_type >= 25 && owner.enemy_type <= 26 ? 18 : 0))) return;   //(스테이지 04 티라노 미사일 폭격) 티라노 탄은 화면 최대 수를 더 넉넉하게
    //스테이지 04: 일반 적(익룡·날치·비행기·드론 등)의 총알을 절반만 쏨 (중간/최종 보스는 그대로)
    if (gdStage >= 4 && !(owner && (owner.enemy_type == 23 || owner.enemy_type == 24 || owner.enemy_type >= 25)) && Math.random() < 0.5) return;
    //(쉽게, 게임 전체) 총알을 약 4발 중 1발 빼고 쏨 -> 탄막 사이에 피할 틈이 생김
    if (Math.random() < 0.25 && !(owner && owner.enemy_type == 24)) return;   //티라노 탄은 빼먹지 않고 전부 쏨
    eBullets.push({ owner: owner, x: x, y: y, a: ang, s: spd, kind: kind, t: 0, px: x, py: y, smoke: [] });
}
function angTo(x, y, tx, ty){ return Math.atan2(ty - y, tx - x); }
//무기 종류마다 다른 발사음
var gdEnemySfxAt = {};
function gdEnemySfx(kind){
    //(소리 깨짐 방지) 같은 프레임에 같은 소리를 두 번 부르면(중간보스 함포 2문 동시 발사 등) 똑같은 소리가 겹쳐 순간 두 배로 커졌다가 하나가 잘리며 깨졌음 -> 한 번만
    if (gdEnemySfxAt[kind] === gameTime) return; gdEnemySfxAt[kind] = gameTime;
    var s =(window.eSfx && eSfx[kind]) || beam_sound;
    try { s.currentTime = 0; s.play(); } catch (err) {}
}
//////////////////합성 효과음: 스테이지01 모함의 거대한 엔진음·빔 충전음, 최종 보스의 알 수 없는 기계음 (공용 오디오 장치에서 직접 만들어 냄)
var gdSyn = (function(){
    var noiseBuf = null, hum = null, HUM_F = [36, 36.7, 54.5, 73];
    //(소리 깨짐·지저분함 방지) 레이저빔 충전·발사 동안은 모함 엔진 웅웅 소리를 잠깐 줄여 겹침을 피함
    var humDuckUntil = 0, humDuckAmt = 1;
    function duckHum(ctx, sec, amt){ if (OFF) return; try { humDuckUntil = ctx.currentTime + (sec || 1.2); humDuckAmt = amt == null ? 0.45 : amt; } catch (err) {} }
    //(소리 깨짐 방지) 합성 효과음은 모두 전용 통로를 거침: 전체 음량을 낮추고 → 부드러운 압축기로 큰 소리만 눌러 주고 → 귀에 안 들리는 초저음(울림 쪽은 저음 전체)을 걸러 냄
    //  (예전엔 빔·전류·굉음이 겹치면 합이 너무 커지고, 초저음이 울림 장치로 그대로 들어가 마지막 리미터가 찌그러지며 소리가 깨졌음)
    var SYN = null, OFF = null;   //OFF: 미리 녹음하는 동안 쓰는 오프라인 장치 (아래 PRE 참고)
    function E(){
        if (OFF) return OFF;
        try {
            var e = window.GDAudio && GDAudio._sfx && GDAudio._sfx(); if (!e) return null;
            if (!SYN || SYN.ctx !== e.ctx){
                //(휴대폰에서 빔 소리가 깨지던 문제) 휴대폰 작은 스피커는 낮은 저음(엔진 웅웅·전류 저음)을 크게 받으면 떨리며 찢어지는 소리가 남
                //  -> 휴대폰에서는 스피커가 못 내는 저음을 미리 걸러 내고 음량도 조금 낮춤
                var touch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
                var ctx = e.ctx, g = ctx.createGain(); g.gain.value = touch ? 0.42 : 0.5;
                var cp = ctx.createDynamicsCompressor(); cp.threshold.value = -18; cp.knee.value = 10; cp.ratio.value = 4; cp.attack.value = 0.015; cp.release.value = 0.25;   //(저음이 눌리며 찌그러지는 것 방지) 너무 빠르게 누르지 않게
                var hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = touch ? 140 : 34; hp.Q.value = 0.7;
                g.connect(cp); cp.connect(hp); hp.connect(e.out);
                var rv = null;
                if (e.rev){ rv = ctx.createGain(); rv.gain.value = 0.45; var rhp = ctx.createBiquadFilter(); rhp.type = 'highpass'; rhp.frequency.value = 160; rv.connect(rhp); rhp.connect(e.rev); }
                SYN = { ctx: ctx, out: g, rev: rv };
            }
            return SYN;
        } catch (err) { return null; }
    }
    //낮게 웅웅거리는 잡음 (브라운 노이즈)
    function noise(ctx){
        if (noiseBuf) return noiseBuf;
        var n = ctx.sampleRate * 2, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0), last = 0;
        for (var i = 0; i < n; i++){ var w = Math.random() * 2 - 1; last = (last + 0.02 * w) / 1.02; d[i] = last * 3.5; }
        return (noiseBuf = b);
    }
    //모함 엔진: 낮은 톱니파 2개(살짝 어긋나 맥놀이) + 배음 + 거친 바람 소리, 천천히 울렁이는 필터
    function humStart(){
        var e = E(); if (!e) return null; var ctx = e.ctx;
        var g = ctx.createGain(); g.gain.value = 0.0001; g.connect(e.out);
        var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 200; lp.Q.value = 3; lp.connect(g);
        var oscs = HUM_F.map(function(f, i){ var o = ctx.createOscillator(); o.type = i < 2 ? 'sawtooth' : 'triangle'; o.frequency.value = f; var og = ctx.createGain(); og.gain.value = i < 2 ? 0.4 : 0.22; o.connect(og); og.connect(lp); o.start(); return o; });
        var ns = ctx.createBufferSource(); ns.buffer = noise(ctx); ns.loop = true;
        var nf = ctx.createBiquadFilter(); nf.type = 'bandpass'; nf.frequency.value = 380; nf.Q.value = 0.8;
        var ng = ctx.createGain(); ng.gain.value = 0.55; ns.connect(nf); nf.connect(ng); ng.connect(g); ns.start();
        var lfo = ctx.createOscillator(); lfo.frequency.value = 0.4; var lg = ctx.createGain(); lg.gain.value = 50; lfo.connect(lg); lg.connect(lp.frequency); lfo.start();
        //(웅장하게) 몸을 울리는 초저음 + 한 옥타브 아래 묵직한 층 + 넓은 공간 울림
        //(휴대폰 소리 깨짐 방지) 휴대폰에선 어차피 걸러지는 초저음 층(발진기 3개)을 아예 만들지 않아 처리량을 줄임
        var TOUCH = ('ontouchstart' in window) || navigator.maxTouchPoints > 0, sub = null, sub2 = null, am = null;
        if (!TOUCH){
            sub = ctx.createOscillator(); sub.type = 'sine'; sub.frequency.value = HUM_F[0] / 2; var sg = ctx.createGain(); sg.gain.value = 0.25; sub.connect(sg); sg.connect(g); sub.start();
            sub2 = ctx.createOscillator(); sub2.type = 'sine'; sub2.frequency.value = HUM_F[0]; var sg2 = ctx.createGain(); sg2.gain.value = 0.35; sub2.connect(sg2); sg2.connect(g); sub2.start();
            am = ctx.createOscillator(); am.frequency.value = 0.9; var ag = ctx.createGain(); ag.gain.value = 0.08; am.connect(ag); ag.connect(sg.gain); am.start();   //거대한 엔진이 천천히 맥동
        }
        //(작은 폰 스피커에서도 들리게) 거대한 터빈이 도는 '위이잉' 중음 + 살짝 어긋난 배음, 엔진 높낮이를 따라감
        var wh = [], wbp = ctx.createBiquadFilter(); wbp.type = 'bandpass'; wbp.frequency.value = 520; wbp.Q.value = 1.2; var wg = ctx.createGain(); wg.gain.value = 0.3; wbp.connect(wg); wg.connect(g);
        [[1, 'triangle', 0.6], [1.006, 'triangle', 0.6], [1.5, 'sine', 0.35], [3.02, 'sine', 0.12]].forEach(function(q){ var o = ctx.createOscillator(); o.type = q[1]; o.frequency.value = 260 * q[0]; o._m = q[0]; var og = ctx.createGain(); og.gain.value = q[2]; o.connect(og); og.connect(wbp); o.start(); wh.push(o); });
        var wl = ctx.createOscillator(); wl.frequency.value = 5.5; var wlg = ctx.createGain(); wlg.gain.value = 3; wl.connect(wlg); wh.forEach(function(o){ wlg.connect(o.frequency); }); wl.start();
        if (e.rev){ var rs = ctx.createGain(); rs.gain.value = 0.7; g.connect(rs); rs.connect(e.rev); }
        return { ctx: ctx, g: g, lp: lp, nf: nf, oscs: oscs, subs: [sub, sub2], whine: wh, srcs: oscs.concat([ns, lfo, wl]).concat(sub ? [sub, sub2, am] : []).concat(wh), off: 0, last: null };
    }
    function humStop(){
        if (!hum) return; var h = hum; hum = null;
        try { h.g.gain.cancelScheduledValues(h.ctx.currentTime); h.g.gain.setTargetAtTime(0.0001, h.ctx.currentTime, 0.05); } catch (err) {}
        setTimeout(function(){ h.srcs.forEach(function(s){ try { s.stop(); } catch (err) {} }); try { h.g.disconnect(); } catch (err) {} }, 400);
    }
    //짧은 기계 음절 하나: FM 으로 찌그러진 소리 + 입 모양처럼 움직이는 필터 (외계 기계가 중얼거리는 느낌)
    function blip(ctx, out, t, f0, f1, dur, vol, ratio, index, form){
        var car = ctx.createOscillator(), mod = ctx.createOscillator(), mg = ctx.createGain(), bp = ctx.createBiquadFilter(), g = ctx.createGain();
        car.type = 'square'; mod.type = 'sine';
        car.frequency.setValueAtTime(f0, t); car.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
        mod.frequency.setValueAtTime(f0 * ratio, t); mod.frequency.exponentialRampToValueAtTime(Math.max(20, f1 * ratio), t + dur);
        mg.gain.setValueAtTime(f0 * index, t); mg.gain.linearRampToValueAtTime(f0 * index * 0.2, t + dur);
        mod.connect(mg); mg.connect(car.frequency);
        bp.type = 'bandpass'; bp.Q.value = 6; bp.frequency.setValueAtTime(form[0], t); bp.frequency.linearRampToValueAtTime(form[1], t + dur);
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.012); g.gain.setValueAtTime(vol, t + dur * 0.7); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        car.connect(bp); bp.connect(g); g.connect(out);
        car.start(t); mod.start(t); car.stop(t + dur + 0.02); mod.stop(t + dur + 0.02);
    }
    //서보 모터 윙~ 소리 (관절 움직이는 소리)
    function servo(ctx, out, t, f0, f1, dur, vol){
        var o = ctx.createOscillator(), o2 = ctx.createOscillator(), g = ctx.createGain(), hp = ctx.createBiquadFilter();
        o.type = 'sawtooth'; o2.type = 'sawtooth';
        o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
        o2.frequency.setValueAtTime(f0 * 1.5 + 3, t); o2.frequency.exponentialRampToValueAtTime(f1 * 1.5 + 3, t + dur);
        hp.type = 'highpass'; hp.frequency.value = 300;
        g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.05); g.gain.setValueAtTime(vol, t + dur * 0.8); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        o.connect(hp); o2.connect(hp); hp.connect(g); g.connect(out);
        o.start(t); o2.start(t); o.stop(t + dur + 0.02); o2.stop(t + dur + 0.02);
    }
    function growl(ctx, out, t, dur, vol){
        var ns = ctx.createBufferSource(); ns.buffer = noise(ctx);
        var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 8; lp.frequency.setValueAtTime(90, t); lp.frequency.exponentialRampToValueAtTime(420, t + dur * 0.6); lp.frequency.exponentialRampToValueAtTime(70, t + dur);
        var g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + dur * 0.3); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
        var o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.setValueAtTime(48, t); o.frequency.linearRampToValueAtTime(34, t + dur);
        var og = ctx.createGain(); og.gain.value = 0.5;
        ns.connect(lp); o.connect(og); og.connect(lp); lp.connect(g); g.connect(out);
        ns.start(t); o.start(t); ns.stop(t + dur + 0.05); o.stop(t + dur + 0.05);
    }
    var lastMech = 0;
    var API = {
        //매 프레임 부름: level 0..1 (0 이면 서서히 꺼짐), pitch 1 = 보통 (빠르게 날아갈 땐 높게)
        shipHum: function(level, pitch){
            if (!hum){ if (level <= 0.001) return; hum = humStart(); if (!hum) return; }
            var t = hum.ctx.currentTime, p = pitch || 1, duck = (t < humDuckUntil) ? humDuckAmt : 1;
            //(휴대폰 소리 깨짐 방지) 예전엔 매 프레임 13개 값 변경을 예약해 소리 장치가 바빠짐 -> 값이 거의 그대로면 건너뜀
            var L = hum.last;
            if (L && ((Math.abs(L[0] - level) < 0.01 && Math.abs(L[1] - p) < 0.004) || t - L[3] < 0.05) && L[2] === duck){ if (level <= 0.001){ if (++hum.off > 120) humStop(); } return; }   //(바뀌어도 1초에 20번까지만)
            hum.last = [level, p, duck, t];
            hum.g.gain.setTargetAtTime(Math.max(0.0001, level * 0.5 * duck), t, 0.3);   //(소리 깨짐 방지) 예전 1.0, (지저분함 방지) 빔 소리와 겹칠 땐 더 줄임
            for (var i = 0; i < hum.oscs.length; i++) hum.oscs[i].frequency.setTargetAtTime(HUM_F[i] * p, t, 0.5);
            if (hum.subs[0]) hum.subs[0].frequency.setTargetAtTime(HUM_F[0] / 2 * p, t, 0.5); if (hum.subs[1]) hum.subs[1].frequency.setTargetAtTime(HUM_F[0] * p, t, 0.5);
            hum.lp.frequency.setTargetAtTime(150 + 300 * level * p, t, 0.3);
            hum.nf.frequency.setTargetAtTime(260 + 420 * p, t, 0.4);
            if (hum.whine) hum.whine.forEach(function(o){ o.frequency.setTargetAtTime(260 * o._m * p, t, 0.5); });
            if (level <= 0.001){ if (++hum.off > 120) humStop(); } else hum.off = 0;
        },
        humStop: humStop,
        //보스 총 연발 한 발: 탕! (터지는 잡음 + 묵직한 저음 쿵 + 금속 철컥 + 짧은 울림). heavy 면 더 크고 낮게
        gunshot: function(heavy){
            var e = E(); if (!e) return; var ctx = e.ctx, t = ctx.currentTime + 0.005, v = heavy ? 0.7 : 0.55, R = Math.random;
            var g = ctx.createGain(); g.gain.value = v; g.connect(e.out);
            if (e.rev){ var rs = ctx.createGain(); rs.gain.value = 0.35; g.connect(rs); rs.connect(e.rev); }
            var nb = ctx.createBufferSource(); nb.buffer = noise(ctx); nb.playbackRate.value = 3 + R() * 1.5;
            var nf = ctx.createBiquadFilter(); nf.type = 'lowpass'; nf.frequency.setValueAtTime(heavy ? 5000 : 7000, t); nf.frequency.exponentialRampToValueAtTime(300, t + 0.18);
            var ng = ctx.createGain(); ng.gain.setValueAtTime(0.0001, t); ng.gain.exponentialRampToValueAtTime(1.6, t + 0.003); ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
            nb.connect(nf); nf.connect(ng); ng.connect(g); nb.start(t, R() * 1.5); nb.stop(t + 0.25);
            var k = ctx.createOscillator(), kg = ctx.createGain(); k.type = 'sine'; k.frequency.setValueAtTime(heavy ? 130 : 170, t); k.frequency.exponentialRampToValueAtTime(heavy ? 38 : 55, t + 0.16);
            kg.gain.setValueAtTime(0.0001, t); kg.gain.exponentialRampToValueAtTime(1.4, t + 0.004); kg.gain.exponentialRampToValueAtTime(0.0001, t + (heavy ? 0.3 : 0.2)); k.connect(kg); kg.connect(g); k.start(t); k.stop(t + 0.32);
            var cl = ctx.createOscillator(), cg = ctx.createGain(); cl.type = 'square'; cl.frequency.setValueAtTime(1800 + R() * 600, t + 0.01); cl.frequency.exponentialRampToValueAtTime(900, t + 0.05);
            cg.gain.setValueAtTime(0.0001, t + 0.01); cg.gain.exponentialRampToValueAtTime(0.12, t + 0.012); cg.gain.exponentialRampToValueAtTime(0.0001, t + 0.06); cl.connect(cg); cg.connect(g); cl.start(t + 0.01); cl.stop(t + 0.07);
        },
        //전기 진동음 (합체·보스 빔): 잡음 없이 부드럽게 "우우웅~ 지이잉" 떨리는 전기 소리
        //  따뜻한 톱니파 두 개(살짝 어긋나 맥놀이) + 한 옥타브 위 맑은 울림, 부드러운 필터, 빠른 떨림(전기 진동)과 느린 출렁임, 서서히 차오르며 음이 조금 올라감
        //  vol: 크기 배율(기본 1), sizzle: 떨림을 조금 더 촘촘하고 밝게
        electric: function(dur, vol, sizzle, tone){   //tone: 보스마다 다른 음높이(기본 1)
            var e = E(); if (!e) return; var ctx = e.ctx, t = ctx.currentTime + 0.02, D = Math.max(0.6, dur || 2), end = t + D, VV = (vol || 1) * 0.55, TNe = tone || 1;
            var g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(VV * 0.7, t + Math.min(0.25, D * 0.3)); g.gain.linearRampToValueAtTime(VV, end - 0.15); g.gain.exponentialRampToValueAtTime(0.0001, end + 0.35);
            g.connect(e.out); if (e.rev){ var rs = ctx.createGain(); rs.gain.value = 0.5; g.connect(rs); rs.connect(e.rev); }
            //전기 떨림: 소리 크기를 느리게, 살짝만 흔듦 (지지직이 아니라 "웅~" 하고 고르게 울리는 진동)
            //  (예전엔 20~38Hz로 빠르고 깊게 흔들었는데, 이 속도의 떨림은 귀에 "버즈/지직"하는 잡음처럼 들렸음 -> 느리고 얕게)
            var trem = ctx.createGain(); trem.gain.value = 0.9; trem.connect(g);
            var tl = ctx.createOscillator(); tl.type = 'sine'; tl.frequency.setValueAtTime(sizzle ? 6.5 : 4.5, t); tl.frequency.linearRampToValueAtTime(sizzle ? 9 : 6, end); var tg = ctx.createGain(); tg.gain.value = 0.1; tl.connect(tg); tg.connect(trem.gain);
            //부드러운 필터 (천천히 열리며 밝아짐)
            var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 1.2; lp.frequency.setValueAtTime(500, t); lp.frequency.exponentialRampToValueAtTime(sizzle ? 1500 : 1200, end); lp.connect(trem);   //(지직거림 방지) 공명을 낮춰 '지잉'하는 날카로운 봉우리 제거
            var sw = ctx.createOscillator(), swg = ctx.createGain(); sw.frequency.value = 0.7; swg.gain.value = 180; sw.connect(swg); swg.connect(lp.frequency);   //느린 출렁임
            var f0 = 92 * TNe, srcs = [tl, sw];
            //(빔 쏠 때 '지지직' 버즈가 들리던 문제) 낮은 톱니파 두 개가 거친 버즈의 원인 -> 부드러운 삼각파로 (크기는 조금 올려 존재감 유지)
            [[1, 'triangle', 0.46], [1.008, 'triangle', 0.46], [2.003, 'sine', 0.22], [0.5, 'sine', 0.35]].forEach(function(q){
                var o = ctx.createOscillator(), og = ctx.createGain(); o.type = q[1]; o.frequency.setValueAtTime(f0 * q[0], t); o.frequency.exponentialRampToValueAtTime(f0 * q[0] * 1.35, end);
                var vb = ctx.createOscillator(), vbg = ctx.createGain(); vb.frequency.value = 5.5; vbg.gain.value = f0 * q[0] * 0.012; vb.connect(vbg); vbg.connect(o.frequency);   //살짝 떨리는 음
                og.gain.value = q[2]; o.connect(og); og.connect(lp); srcs.push(o, vb);
            });
            //맑은 윗소리 (유리처럼 은은하게 '지잉')
            var hi = ctx.createOscillator(), hig = ctx.createGain(); hi.type = 'sine'; hi.frequency.setValueAtTime(f0 * 8, t); hi.frequency.exponentialRampToValueAtTime(f0 * 10.5, end); hig.gain.value = 0.05; hi.connect(hig); hig.connect(trem); srcs.push(hi);
            srcs.forEach(function(s){ s.start(t); s.stop(end + 0.4); });
        },
        //분리된 로봇의 기계 중저음 음성: 낮고 느리게 재생 + 금속성 떨림(링 변조) + 거친 찌그러짐 + 넓은 울림
        robotSay: function(key, opt){   //opt: { rate: 재생 속도(낮을수록 낮고 느림), gain: 크기, ring: 금속성 떨림 주파수(보스마다 다르게), tone: 밝기(낮을수록 먹먹하고 낮게) }
            var e = E(); if (!e) return; var ctx = e.ctx, self = this;
            var keys = ['who', 'leave', 'intruder', 'destroy', 'getout'];
            if (!key){ do { key = keys[Math.floor(Math.random() * keys.length)]; } while (keys.length > 1 && key === self._lastRobot); }
            self._lastRobot = key;
            var cache = self._robotBuf || (self._robotBuf = {});
            function play(buf){
                var t = ctx.currentTime + 0.02, src = ctx.createBufferSource(); src.buffer = buf; var RT = (opt && opt.rate) || 0.64; src.playbackRate.value = RT;   //더 낮고 느리게
                var dry = ctx.createGain(); dry.gain.value = 0.55;
                var ring = ctx.createGain(); ring.gain.value = 0; var rm = ctx.createOscillator(); rm.frequency.value = (opt && opt.ring) || 38; var rmg = ctx.createGain(); rmg.gain.value = 1; rm.connect(rmg); rmg.connect(ring.gain);   //금속성 떨림 (보스마다 다르게)
                var ws = ctx.createWaveShaper(), cv = new Float32Array(1024); for (var i = 0; i < 1024; i++){ var x = i / 511.5 - 1; cv[i] = Math.tanh(x * 3.2); } ws.curve = cv;
                var lo = ctx.createBiquadFilter(); lo.type = 'lowshelf'; lo.frequency.value = 240; lo.gain.value = 13;   //중저음 두껍게
                var hi = ctx.createBiquadFilter(); hi.type = 'lowpass'; hi.frequency.value = (opt && opt.tone) || 3200;   //보스마다 밝기 다르게
                var out = ctx.createGain(); out.gain.value = (opt && opt.gain) || 0.75;
                src.connect(dry); src.connect(ring); dry.connect(ws); ring.connect(ws); ws.connect(lo); lo.connect(hi); hi.connect(out); out.connect(e.out);
                //한 옥타브 아래 그림자 목소리 (더 묵직하게)
                var sub = ctx.createBufferSource(); sub.buffer = buf; sub.playbackRate.value = RT * 0.68; var subg = ctx.createGain(); subg.gain.value = 0.35; var subl = ctx.createBiquadFilter(); subl.type = 'lowpass'; subl.frequency.value = 600;
                sub.connect(subl); subl.connect(subg); subg.connect(out);
                if (e.rev){ var rs = ctx.createGain(); rs.gain.value = 0.7; out.connect(rs); rs.connect(e.rev); }
                var dur = buf.duration / RT;
                rm.start(t); src.start(t); sub.start(t); rm.stop(t + dur + 0.1); sub.stop(t + buf.duration / (RT * 0.68) + 0.05);
            }
            if (cache[key] && cache[key].duration){ play(cache[key]); return; }
            if (cache[key] === 'loading') return;
            cache[key] = 'loading';
            fetch('./sound/say/robot_' + key + '.wav?v=alien2').then(function(r){ return r.arrayBuffer(); }).then(function(ab){ return ctx.decodeAudioData(ab); }).then(function(buf){ cache[key] = buf; play(buf); }).catch(function(){ cache[key] = null; });
        },
        //미리 불러두기 (처음 말할 때 늦지 않게)
        robotLoad: function(){
            var e = E(); if (!e) return; var ctx = e.ctx, cache = this._robotBuf || (this._robotBuf = {});
            ['who', 'leave', 'intruder', 'destroy', 'getout', 'sh_getout', 'sh_disappear', 'sh_die', 'sh_getoutofhere', 'stop'].forEach(function(k){ if (cache[k]) return; cache[k] = 'loading'; fetch('./sound/say/robot_' + k + '.wav?v=alien2').then(function(r){ return r.arrayBuffer(); }).then(function(ab){ return ctx.decodeAudioData(ab); }).then(function(b){ cache[k] = b; }).catch(function(){ cache[k] = null; }); });
        },
        //거대한 비행체가 머리 위로 지나가는 소리: 멀리서 굉음이 몰려오다(커지고 높아짐) 지나가는 순간 쿠와앙 -> 소리가 뚝 낮아지며(도플러) 멀어짐, 왼쪽→오른쪽으로 흐름
        flyby: function(dur){
            var e = E(); if (!e) return; var ctx = e.ctx, t = ctx.currentTime + 0.02, D = Math.max(1.5, dur || 3.5), pk = t + D * 0.55, end = t + D;
            var g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.18, t + D * 0.3); g.gain.exponentialRampToValueAtTime(0.75, pk); g.gain.exponentialRampToValueAtTime(0.35, pk + D * 0.2); g.gain.exponentialRampToValueAtTime(0.0001, end);
            var pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null, out = g;
            if (pan){ pan.pan.setValueAtTime(-0.8, t); pan.pan.linearRampToValueAtTime(0, pk); pan.pan.linearRampToValueAtTime(0.8, end); g.connect(pan); pan.connect(e.out); } else g.connect(e.out);
            if (e.rev){ var rs = ctx.createGain(); rs.gain.value = 0.6; g.connect(rs); rs.connect(e.rev); }
            //제트 바람 굉음 (잡음): 다가올수록 밝게, 지나가면 어둡게
            var ns = ctx.createBufferSource(); ns.buffer = noise(ctx); ns.loop = true;
            var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 0.9; bp.frequency.setValueAtTime(250, t); bp.frequency.exponentialRampToValueAtTime(1600, pk); bp.frequency.exponentialRampToValueAtTime(220, end);
            var ng = ctx.createGain(); ng.gain.value = 2.2; ns.connect(bp); bp.connect(ng); ng.connect(g);
            //엔진 울음 (도플러): 다가올 때 높았다가 지나가는 순간 뚝 떨어짐
            var srcs = [ns];
            [[1, 'sawtooth', 0.35], [1.012, 'sawtooth', 0.35], [0.5, 'sine', 0.8], [2.01, 'triangle', 0.12]].forEach(function(q){
                var o = ctx.createOscillator(), og = ctx.createGain(); o.type = q[1];
                o.frequency.setValueAtTime(70 * q[0], t); o.frequency.linearRampToValueAtTime(92 * q[0], pk - 0.05); o.frequency.exponentialRampToValueAtTime(46 * q[0], pk + 0.6); o.frequency.linearRampToValueAtTime(40 * q[0], end);
                og.gain.value = q[2]; var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(300, t); lp.frequency.exponentialRampToValueAtTime(1200, pk); lp.frequency.exponentialRampToValueAtTime(200, end);
                o.connect(lp); lp.connect(og); og.connect(g); srcs.push(o);
            });
            srcs.forEach(function(s){ s.start(t); s.stop(end + 0.05); });
            //지나가는 순간 묵직한 바람 충격
            var k = ctx.createOscillator(), kg = ctx.createGain(); k.type = 'sine'; k.frequency.setValueAtTime(70, pk - 0.05); k.frequency.exponentialRampToValueAtTime(28, pk + 1);
            kg.gain.setValueAtTime(0.0001, pk - 0.1); kg.gain.exponentialRampToValueAtTime(0.9, pk); kg.gain.exponentialRampToValueAtTime(0.0001, pk + 1.2); k.connect(kg); kg.connect(g); k.start(pk - 0.1); k.stop(pk + 1.25);
        },
        //빔 충전 (세련되게): 맑은 음들이 겹쳐 점점 높아지는 '휘이이잉~' + 점점 빨라지는 부드러운 맥동 + 반짝이는 고음 입자 + 바닥에서 차오르는 저음, 다 차면 맑은 '팅' (잡음 없음)
        charge: function(dur, big, giant, tone){   //giant: 거대 광선(파동포·섬멸포) - 더 낮고 깊게. tone: 보스마다 다른 음높이(기본 1, 낮을수록 더 깊게)
            var e = E(); if (!e) return; var ctx = e.ctx, t = ctx.currentTime + 0.01, D = Math.max(0.4, dur || 1), end = t + D, v = giant ? 0.75 : (big ? 0.6 : 0.35), srcs = [], TN = tone || 1;
            duckHum(ctx, D + 1.6, 0.45);   //(지저분함 방지) 충전 중엔 모함 엔진 소리를 줄임
            var g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v * 0.35, t + D * 0.3); g.gain.exponentialRampToValueAtTime(v, end - 0.03); g.gain.exponentialRampToValueAtTime(0.0001, end + 0.12); g.connect(e.out);
            if (e.rev){ var rs = ctx.createGain(); rs.gain.value = 0.55; g.connect(rs); rs.connect(e.rev); }
            var f0 = (giant ? 90 : (big ? 120 : 180)) * TN, f1 = (giant ? 720 : (big ? 960 : 1300)) * TN;
            var tr = ctx.createGain(); tr.gain.value = 0.8; tr.connect(g);
            var tl = ctx.createOscillator(), tg = ctx.createGain(); tl.frequency.setValueAtTime(5, t); tl.frequency.exponentialRampToValueAtTime(30, end); tg.gain.value = 0.2; tl.connect(tg); tg.connect(tr.gain); srcs.push(tl);
            var lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 3; lp.frequency.setValueAtTime(f0 * 4, t); lp.frequency.exponentialRampToValueAtTime(f1 * 5, end); lp.connect(tr);
            [[1, 'triangle', 0.5], [1.004, 'triangle', 0.5], [2, 'sine', 0.3], [3, 'sine', 0.12]].forEach(function(q){
                var o = ctx.createOscillator(), og = ctx.createGain(); o.type = q[1]; o.frequency.setValueAtTime(f0 * q[0], t); o.frequency.exponentialRampToValueAtTime(f1 * q[0], end); og.gain.value = q[2]; o.connect(og); og.connect(lp); srcs.push(o);
            });
            if (giant || big){   //깊고 매끈하게 차오르는 몸통
                [[0.5, 0.35], [0.503, 0.35]].forEach(function(q){ var o = ctx.createOscillator(), og = ctx.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(f0 * q[0], t); o.frequency.exponentialRampToValueAtTime(f1 * q[0] * 0.5, end); og.gain.value = q[1]; var bl = ctx.createBiquadFilter(); bl.type = 'lowpass'; bl.frequency.value = 600; o.connect(bl); bl.connect(og); og.connect(tr); srcs.push(o); });
            }
            //바닥에서 차오르는 저음
            var sb = ctx.createOscillator(), sbg = ctx.createGain(); sb.type = 'sine'; sb.frequency.setValueAtTime(giant ? 34 : 42, t); sb.frequency.exponentialRampToValueAtTime(giant ? 62 : 80, end);
            sbg.gain.setValueAtTime(0.0001, t); sbg.gain.exponentialRampToValueAtTime(v * 0.8, end - 0.05); sbg.gain.exponentialRampToValueAtTime(0.0001, end + 0.1); sb.connect(sbg); sbg.connect(e.out); srcs.push(sb);
            srcs.forEach(function(s){ s.start(t); s.stop(end + 0.15); });
            //반짝이는 고음 입자: 점점 촘촘하고 높게 (개수를 줄여 한 번에 너무 많은 소리 노드가 만들어지며 끊기던 문제 완화)
            var n = Math.max(3, Math.floor(D * 4));
            for (var i = 0; i < n; i++){
                var k = i / n, pt = t + D * Math.pow(k, 0.65), pf = 1700 + 2600 * k + Math.random() * 300;
                var po = ctx.createOscillator(), pg = ctx.createGain(); po.type = 'sine'; po.frequency.setValueAtTime(pf, pt); po.frequency.exponentialRampToValueAtTime(pf * 1.08, pt + 0.09);
                pg.gain.setValueAtTime(0.0001, pt); pg.gain.exponentialRampToValueAtTime(v * (0.04 + 0.07 * k), pt + 0.005); pg.gain.exponentialRampToValueAtTime(0.0001, pt + 0.12);
                po.connect(pg); pg.connect(g); po.start(pt); po.stop(pt + 0.13);
            }
            //다 찼을 때 맑은 '팅' (종소리 같은 FM)
            var bt = end - 0.02, bc = ctx.createOscillator(), bm = ctx.createOscillator(), bmg = ctx.createGain(), bg = ctx.createGain();
            bc.type = 'sine'; bm.type = 'sine'; bc.frequency.value = f1 * 2; bm.frequency.value = f1 * 2 * 1.41; bmg.gain.setValueAtTime(f1 * 1.5, bt); bmg.gain.exponentialRampToValueAtTime(10, bt + 0.4); bm.connect(bmg); bmg.connect(bc.frequency);
            bg.gain.setValueAtTime(0.0001, bt); bg.gain.exponentialRampToValueAtTime(v * 0.35, bt + 0.005); bg.gain.exponentialRampToValueAtTime(0.0001, bt + 0.5); bc.connect(bg); bg.connect(e.out);
            if (e.rev){ var brs = ctx.createGain(); brs.gain.value = 0.6; bg.connect(brs); brs.connect(e.rev); }
            bc.start(bt); bm.start(bt); bc.stop(bt + 0.55); bm.stop(bt + 0.55);
        },
        //빔 발사 (세련되게): 맑게 '쮸우웅' 떨어지는 발사음 + 깊은 저음 충격 + 쏘는 동안 매끈하게 이어지는 광선음(살짝 어긋난 음들이 천천히 흔들리는 울림) + 은은한 전기 진동, 잡음 없이
        fire: function(dur, wave, tone){   //tone: 보스마다 다른 음높이(기본 1, 낮을수록 더 깊게)
            var e = E(); if (!e) return; var ctx = e.ctx, t = ctx.currentTime + 0.01, L = Math.max(0.4, dur || 1), end = t + L, v = wave ? 0.9 : 0.75, srcs = [], TN = tone || 1;
            duckHum(ctx, L + 1, 0.4);   //(지저분함 방지) 발사 중엔 모함 엔진 소리를 줄임
            var bus2 = ctx.createGain(); bus2.gain.value = 1; bus2.connect(e.out);
            if (e.rev){ var rs = ctx.createGain(); rs.gain.value = 0.8; bus2.connect(rs); rs.connect(e.rev); }
            //1) 발사 순간: 높은 곳에서 아래로 빠르게 떨어지는 맑은 음 (FM)
            var z0 = (wave ? 1400 : 1900) * TN, z1 = (wave ? 110 : 160) * TN;
            var zc = ctx.createOscillator(), zm = ctx.createOscillator(), zmg = ctx.createGain(), zg = ctx.createGain();
            zc.type = 'sine'; zm.type = 'sine';
            zc.frequency.setValueAtTime(z0, t); zc.frequency.exponentialRampToValueAtTime(z1, t + 0.35);
            zm.frequency.setValueAtTime(z0 * 1.41, t); zm.frequency.exponentialRampToValueAtTime(z1 * 1.41, t + 0.35);
            zmg.gain.setValueAtTime(180, t); zmg.gain.exponentialRampToValueAtTime(12, t + 0.35); zm.connect(zmg); zmg.connect(zc.frequency);   //(발사 순간 날카로운 잡음처럼 들리던 문제) 변조 폭을 크게 줄임
            zg.gain.setValueAtTime(0.0001, t); zg.gain.linearRampToValueAtTime(v * 0.55, t + 0.03); zg.gain.exponentialRampToValueAtTime(0.0001, t + 0.45); zc.connect(zg); zg.connect(bus2);
            zc.start(t); zm.start(t); zc.stop(t + 0.5); zm.stop(t + 0.5);
            //2) 깊은 충격 '쿵' (FM음 어택과 겹치지 않게 살짝 늦게 올라와 서로 부딪히지 않게)
            var k = ctx.createOscillator(), kg = ctx.createGain(); k.type = 'sine'; k.frequency.setValueAtTime(120, t); k.frequency.exponentialRampToValueAtTime(32, t + 0.7);
            kg.gain.setValueAtTime(0.0001, t); kg.gain.linearRampToValueAtTime(v * 0.9, t + 0.045); kg.gain.exponentialRampToValueAtTime(0.0001, t + 0.9); k.connect(kg); kg.connect(bus2); k.start(t); k.stop(t + 0.95);
            //3) 이어지는 광선음
            var bf = (wave ? 70 : 98) * TN;
            var sg = ctx.createGain(); sg.gain.setValueAtTime(0.0001, t); sg.gain.exponentialRampToValueAtTime(v * 0.68, t + 0.06); sg.gain.setValueAtTime(v * 0.68, end); sg.gain.exponentialRampToValueAtTime(0.0001, end + 0.35); sg.connect(bus2);
            var slp = ctx.createBiquadFilter(); slp.type = 'lowpass'; slp.frequency.value = 2600; slp.connect(sg);   //(잡음처럼 거칠게 들리던 문제) 고음 쪽을 더 걸러냄
            [[wave ? 500 : 700, 0.6, 220], [wave ? 1100 : 1600, 0.9, 380]].forEach(function(q){
                var bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 3; bp.frequency.value = q[0];
                var lf = ctx.createOscillator(), lg = ctx.createGain(); lf.frequency.value = q[1]; lg.gain.value = q[2]; lf.connect(lg); lg.connect(bp.frequency); srcs.push(lf);
                bp.connect(slp); q.bp = bp;
                [[1, 'sawtooth', 0.26], [1.005, 'sawtooth', 0.22], [2.002, 'triangle', 0.1]].forEach(function(m){ var o = ctx.createOscillator(), og = ctx.createGain(); o.type = m[1]; o.frequency.value = bf * m[0]; og.gain.value = m[2]; o.connect(og); og.connect(bp); srcs.push(o); });   //(노드가 한꺼번에 너무 많이 만들어져 끊기던 문제) 배음 수를 줄임
            });
            //매끈한 중심음 + 은은한 고음 반짝임
            var co = ctx.createOscillator(), cg = ctx.createGain(); co.type = 'sine'; co.frequency.value = bf * 2; cg.gain.value = 0.35; co.connect(cg); cg.connect(sg); srcs.push(co);
            var hs = ctx.createOscillator(), hg = ctx.createGain(), hv = ctx.createOscillator(), hvg = ctx.createGain(); hs.type = 'sine'; hs.frequency.value = bf * 12; hg.gain.value = 0.05; hv.frequency.value = 6; hvg.gain.value = bf * 0.15; hv.connect(hvg); hvg.connect(hs.frequency); hs.connect(hg); hg.connect(sg); srcs.push(hs, hv);
            //바닥을 울리는 저음
            var sb = ctx.createOscillator(), sbg = ctx.createGain(); sb.type = 'sine'; sb.frequency.value = bf / 2;
            sbg.gain.setValueAtTime(0.0001, t); sbg.gain.exponentialRampToValueAtTime(v * 0.5, t + 0.08); sbg.gain.setValueAtTime(v * 0.5, end); sbg.gain.exponentialRampToValueAtTime(0.0001, end + 0.4); sb.connect(sbg); sbg.connect(bus2); srcs.push(sb);
            srcs.forEach(function(s){ s.start(t); s.stop(end + 0.45); });
            //은은한 전기 진동
            try { gdSyn.electric(L + 0.3, wave ? 0.7 : 0.55, true, TN); } catch (err) {}
        },
        //모함이 뒤에서 날아들 때: 거대한 제트 엔진 (작은 폰 스피커에서도 또렷한 중음 위주) - 터빈 '위이이잉' 이 점점 높고 크게 + 부드러운 제트 바람 + 묵직한 엔진 몸통 + 맥동
        engineIn: function(dur){
            var e = E(); if (!e) return; var ctx = e.ctx, t = ctx.currentTime + 0.02, D = Math.max(2, dur || 4), pk = t + D * 0.7, end = t + D + 1.2, srcs = [];
            var g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.3, t + 0.4); g.gain.exponentialRampToValueAtTime(0.62, pk); g.gain.setValueAtTime(0.62, t + D); g.gain.exponentialRampToValueAtTime(0.0001, end);
            g.connect(e.out); if (e.rev){ var rs = ctx.createGain(); rs.gain.value = 0.6; g.connect(rs); rs.connect(e.rev); }
            var tr = ctx.createGain(); tr.gain.value = 0.85; tr.connect(g);
            var am = ctx.createOscillator(), amg = ctx.createGain(); am.frequency.value = 7; amg.gain.value = 0.12; am.connect(amg); amg.connect(tr.gain); srcs.push(am);   //엔진 맥동
            //터빈 울음 (점점 높고 밝게)
            var tbp = ctx.createBiquadFilter(); tbp.type = 'bandpass'; tbp.Q.value = 1.4; tbp.frequency.setValueAtTime(450, t); tbp.frequency.exponentialRampToValueAtTime(900, pk); tbp.connect(tr);
            [[1, 'sawtooth', 0.24], [1.007, 'sawtooth', 0.24], [1.5, 'triangle', 0.3]].forEach(function(q){   //(한꺼번에 너무 많은 소리 노드가 만들어지며 끊기던 문제) 배음 수를 줄임
                var o = ctx.createOscillator(), og = ctx.createGain(); o.type = q[1]; o.frequency.setValueAtTime(200 * q[0], t); o.frequency.exponentialRampToValueAtTime(330 * q[0], pk); o.frequency.exponentialRampToValueAtTime(290 * q[0], end);
                og.gain.value = q[2]; o.connect(og); og.connect(tbp); srcs.push(o);
            });
            //부드러운 제트 바람
            var ns = ctx.createBufferSource(); ns.buffer = noise(ctx); ns.loop = true;
            var nbp = ctx.createBiquadFilter(); nbp.type = 'bandpass'; nbp.Q.value = 0.7; nbp.frequency.setValueAtTime(350, t); nbp.frequency.exponentialRampToValueAtTime(1100, pk);
            var nlp = ctx.createBiquadFilter(); nlp.type = 'lowpass'; nlp.frequency.value = 2200;
            var ng = ctx.createGain(); ng.gain.value = 0.5; ns.connect(nbp); nbp.connect(nlp); nlp.connect(ng); ng.connect(tr); srcs.push(ns);
            //묵직한 엔진 몸통 (폰에서도 들리는 110~220Hz 배음 포함)
            var blp = ctx.createBiquadFilter(); blp.type = 'lowpass'; blp.frequency.value = 500; blp.Q.value = 2; blp.connect(tr);
            [[55, 'sawtooth', 0.4], [110, 'triangle', 0.3]].forEach(function(q){ var o = ctx.createOscillator(), og = ctx.createGain(); o.type = q[1]; o.frequency.setValueAtTime(q[0], t); o.frequency.exponentialRampToValueAtTime(q[0] * 1.3, pk); og.gain.value = q[2]; o.connect(og); og.connect(blp); srcs.push(o); });
            srcs.forEach(function(s){ s.start(t); s.stop(end + 0.05); });
        },
        //모함이 멀리 날아가 사라질 때: 처음엔 가까이 있던 만큼 크게 들리다가, 멀어질수록 점점 작고 낮게 잦아듦 (떠나는 엔진 굉음)
        engineOut: function(dur){
            var e = E(); if (!e) return; var ctx = e.ctx, t = ctx.currentTime + 0.02, D = Math.max(1.5, dur || 3.5), end = t + D + 0.5, srcs = [];
            //(거리에 따라 끝까지 들리게) 지수로 한 번에 줄이면 중간쯤부터 너무 일찍 조용해져서 날아가는 내내 들리지 않았음
            //  -> 바로 크게 → 날아가는 내내 꾸준히 작아지다가 → 맨 끝에서만 빠르게 사라지게
            var g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.9, t + 0.1); g.gain.setValueAtTime(0.9, t + D * 0.12); g.gain.linearRampToValueAtTime(0.12, t + D * 0.92); g.gain.exponentialRampToValueAtTime(0.0001, end);
            g.connect(e.out); if (e.rev){ var rs = ctx.createGain(); rs.gain.value = 0.65; g.connect(rs); rs.connect(e.rev); }
            var tr = ctx.createGain(); tr.gain.value = 0.85; tr.connect(g);
            var am = ctx.createOscillator(), amg = ctx.createGain(); am.frequency.value = 7.5; amg.gain.value = 0.12; am.connect(amg); amg.connect(tr.gain); srcs.push(am);
            //터빈 소리: 가까이 있던 높고 밝은 음에서 멀어지며 계속 낮고 흐려짐 (되올라가지 않음)
            var tbp = ctx.createBiquadFilter(); tbp.type = 'bandpass'; tbp.Q.value = 1.4; tbp.frequency.setValueAtTime(950, t); tbp.frequency.exponentialRampToValueAtTime(260, end); tbp.connect(tr);
            [[1, 'sawtooth', 0.24], [1.007, 'sawtooth', 0.24], [1.5, 'triangle', 0.3]].forEach(function(q){   //(한꺼번에 너무 많은 소리 노드가 만들어지며 끊기던 문제) 배음 수를 줄임
                var o = ctx.createOscillator(), og = ctx.createGain(); o.type = q[1]; o.frequency.setValueAtTime(330 * q[0], t); o.frequency.exponentialRampToValueAtTime(130 * q[0], end);
                og.gain.value = q[2]; o.connect(og); og.connect(tbp); srcs.push(o);
            });
            //멀어지는 제트 바람
            var ns = ctx.createBufferSource(); ns.buffer = noise(ctx); ns.loop = true;
            var nbp = ctx.createBiquadFilter(); nbp.type = 'bandpass'; nbp.Q.value = 0.7; nbp.frequency.setValueAtTime(1100, t); nbp.frequency.exponentialRampToValueAtTime(250, end);
            var nlp = ctx.createBiquadFilter(); nlp.type = 'lowpass'; nlp.frequency.setValueAtTime(2200, t); nlp.frequency.exponentialRampToValueAtTime(700, end);
            var ng = ctx.createGain(); ng.gain.value = 0.5; ns.connect(nbp); nbp.connect(nlp); nlp.connect(ng); ng.connect(tr); srcs.push(ns);
            //묵직한 엔진 몸통: 가까이 있던 소리에서 계속 작아지며 사라짐
            var blp = ctx.createBiquadFilter(); blp.type = 'lowpass'; blp.frequency.value = 500; blp.Q.value = 2; blp.connect(tr);
            [[58, 'sawtooth', 0.4], [116, 'triangle', 0.3]].forEach(function(q){ var o = ctx.createOscillator(), og = ctx.createGain(); o.type = q[1]; o.frequency.setValueAtTime(q[0] * 1.35, t); o.frequency.exponentialRampToValueAtTime(q[0] * 0.55, end); og.gain.value = q[2]; o.connect(og); og.connect(blp); srcs.push(o); });
            srcs.forEach(function(s){ s.start(t); s.stop(end + 0.05); });
        },
        //최종 보스 기계음: 'appear' = 낮게 으르렁 + 관절 윙~ + 알 수 없는 기계 말소리, 'attack' = 짧은 기계 말소리
        mech: function(kind){
            var e = E(); if (!e) return; var ctx = e.ctx, out = ctx.createGain(), t = ctx.currentTime + 0.02; out.gain.value = 1.3; out.connect(e.out); if (e.rev){ var mrs = ctx.createGain(); mrs.gain.value = 0.45; out.connect(mrs); mrs.connect(e.rev); }   //크게 + 넓은 울림
            if (kind != 'appear' && gameTime - lastMech < 150) return; lastMech = gameTime;
            var R = Math.random, n, dt, i;
            if (kind == 'appear'){
                growl(ctx, out, t, 2.4, 0.9);   //(더 크고 길게)
                servo(ctx, out, t + 0.2, 160, 620, 0.8, 0.14);
                n = 18; dt = 0.06;   //(더 빠르고 길게) 기계 말소리 18음절
                for (i = 0; i < n; i++){ var f = 140 + R() * 260; blip(ctx, out, t + 0.9 + i * dt + R() * 0.03, f, f * (0.6 + R() * 0.9), dt * (0.7 + R() * 0.6), 0.3, 0.5 + R() * 2.5, 2 + R() * 5, [400 + R() * 900, 500 + R() * 1400]); }
                servo(ctx, out, t + 0.9 + n * dt + 0.05, 700, 150, 0.6, 0.12);
            } else {
                servo(ctx, out, t, 220 + R() * 120, 520 + R() * 220, 0.3, 0.11);
                n = 6 + Math.floor(R() * 4); dt = 0.055;   //(더 빠르고 길게) 6~9음절
                for (i = 0; i < n; i++){ var f2 = 160 + R() * 300; blip(ctx, out, t + 0.12 + i * dt, f2, f2 * (0.5 + R()), dt * (0.8 + R() * 0.5), 0.26, 0.5 + R() * 2.5, 2 + R() * 5, [500 + R() * 800, 400 + R() * 1500]); }
            }
        }
    };
    //(소리 깨짐 방지) 빔 충전·발사·전기·엔진음은 발진기·필터 수십 개를 실시간으로 돌려 만들어서, 겹치는 순간 오디오 처리가 실시간을 못 따라가 소리가 깨졌음
    //  -> 같은 소리를 처음 한 번만 미리 녹음(오프라인 렌더링)해 두고, 이후엔 녹음된 소리 하나만 재생 (소리는 똑같고 부하는 거의 없음)
    //  녹음본은 2채널: 0번 = 원음, 1번 = 울림(리버브)으로 보내는 몫
    var LIVE = {}, PRE = {}, PRE_N = 0;
    var PRE_LEN = {
        charge: function(d){ return Math.max(0.4, d || 1) + 0.8; },
        fire: function(d){ return Math.max(0.4, d || 1) + 1.05; },
        electric: function(d){ return Math.max(0.6, d || 2) + 0.6; },
        engineIn: function(d){ return Math.max(2, d || 4) + 1.4; },
        engineOut: function(d){ return Math.max(1.5, d || 3.5) + 0.7; }
    };
    var PRE_DUCK = {   //녹음본으로 재생할 때도 원래처럼 모함 엔진 소리를 잠깐 줄임
        charge: function(ctx, d){ duckHum(ctx, Math.max(0.4, d || 1) + 1.6, 0.45); },
        fire: function(ctx, d){ duckHum(ctx, Math.max(0.4, d || 1) + 1, 0.4); }
    };
    function preKey(name, args){ return name + ':' + Array.prototype.map.call(args, function(a){ return typeof a == 'number' ? a.toFixed(2) : (a === undefined ? 'u' : String(!!a)); }).join(','); }
    function preRender(name, args){
        var key = preKey(name, args), c = PRE[key];
        if (c || OFF) return c || null;
        var OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext, real = E();
        if (!OAC || !real || PRE_N >= 40) return null;
        c = PRE[key] = { buf: null }; PRE_N++;
        try {
            var sr = real.ctx.sampleRate, oc = new OAC(2, Math.ceil(sr * PRE_LEN[name].apply(null, args)), sr);
            var mg = oc.createChannelMerger(2), dry = oc.createGain(), rev = oc.createGain();
            dry.connect(mg, 0, 0); rev.connect(mg, 0, 1); mg.connect(oc.destination);
            OFF = { ctx: oc, out: dry, rev: rev };
            try { LIVE[name].apply(null, args); } finally { OFF = null; }
            var done = function(b){ if (b) c.buf = b; else { delete PRE[key]; PRE_N--; } };
            var p = oc.startRendering();
            if (p && p.then) p.then(done, function(){ done(null); });
            else oc.oncomplete = function(ev){ done(ev.renderedBuffer); };
        } catch (err) { OFF = null; if (PRE[key] === c){ delete PRE[key]; PRE_N--; } return null; }
        return c;
    }
    function prePlay(c){
        var e = E(); if (!e || !c || !c.buf) return false;
        try {
            var ctx = e.ctx, s = ctx.createBufferSource(), sp = ctx.createChannelSplitter(2); s.buffer = c.buf;
            s.connect(sp); sp.connect(e.out, 0); if (e.rev) sp.connect(e.rev, 1);
            s.onended = function(){ try { sp.disconnect(); } catch (err) {} };
            s.start(ctx.currentTime); return true;
        } catch (err) { return false; }
    }
    Object.keys(PRE_LEN).forEach(function(name){
        LIVE[name] = API[name];
        API[name] = function(){
            var args = arguments;
            if (OFF) return LIVE[name].apply(null, args);   //녹음하는 중(빔 발사음 안의 전기음 등)엔 그대로 합성
            var c = preRender(name, args);
            if (c && c.buf && prePlay(c)){ var e = E(); if (e && PRE_DUCK[name]) PRE_DUCK[name](e.ctx, args[0]); return; }
            return LIVE[name].apply(null, args);   //아직 녹음이 안 끝났으면 이번 한 번만 실시간 합성
        };
    });
    //보스가 나오기 전에 미리 녹음해 둠 (첫 빔부터 가볍게)
    API.prewarm = function(name, args){ try { if (PRE_LEN[name]) preRender(name, args); } catch (err) {} };
    return API;
})();
//적 한 기가 쏘기: 레벨에 따라 고를 수 있는 패턴이 늘어남
function gdEnemyFire(e){
    var r = enemyRect(e); if (!r) return;
    var x = r.x + r.w / 2, y = r.y + r.h * 0.55, pc = playerCenter();
    var lv = gdLevel(), boss = (e.enemy_type == 3);
    var unlocked = gdUnlockedPatterns(lv, boss);
    var kind = EB_PATTERNS[Math.floor(Math.random() * unlocked)];
    var a = angTo(x, y, pc.x, pc.y), sp = 3.2 + lv * 0.45;   //초반엔 느린 총알
    if (kind == 'laser'){ gdEnemyLaser(e, boss); return; }   //레이저는 충전음 -> 발사음을 따로 냄
    gdEnemySfx(kind);
    if (kind == 'rocket'){
        //직선 미사일: 유도 없이 곧고 빠르게, 2~3발 연달아 (공격으로 요격 가능)
        var nr = 2 + (lv >= 3 || boss ? 1 : 0);
        for (var ri = 0; ri < nr; ri++){ (function(k){ setTimeout(function(){ if (status != 2) return; var p2 = playerCenter(); eShoot(e, x + (k - 1) * 14, y, angTo(x, y, p2.x, p2.y) + (k - 1) * 0.06, sp * 1.25, 'rocket'); }, k * 170); })(ri); }
    } else if (kind == 'aim'){
        eShoot(e, x, y, a, sp, 'aim');
        if (lv >= 2) setTimeout(function(){ if (status == 2) eShoot(e, x, y, angTo(x, y, playerCenter().x, playerCenter().y), sp, 'aim'); }, 180);
    } else if (kind == 'spread'){
        var n = 3 + (lv >= 4 ? 2 : 0);
        for (var i = 0; i < n; i++) eShoot(e, x, y, a + (i - (n - 1) / 2) * 0.22, sp * 0.95, 'spread');
    } else if (kind == 'wave'){
        for (var j = 0; j < 3; j++){ (function(k){ setTimeout(function(){ if (status == 2) eShoot(e, x, y, a, sp * 0.9, 'wave'); }, k * 140); })(j); }
    } else if (kind == 'ring'){
        var m = 10 + lv * 2, off = Math.random() * Math.PI;
        for (var q = 0; q < m; q++) eShoot(e, x, y, off + q * Math.PI * 2 / m, sp * 0.7, 'ring');
    } else if (kind == 'spiral'){
        e.gdSpiral = { n: 18 + lv * 2, ang: Math.random() * Math.PI * 2, x: x, y: y };
    } else if (kind == 'homing'){
        eShoot(e, x, y, a + (Math.random() - 0.5) * 1.2, sp * 0.6, 'homing');
        if (boss) eShoot(e, x, y, a - 0.8, sp * 0.6, 'homing');
    }
}
//////////////////적 직선 레이저: 붉은 조준선으로 충전(경고) -> 굵은 빛줄기 발사. 조준선이 보이면 옆으로 피하면 됨
var eLasers = [];
var EL_CHARGE = 50, EL_FIRE = 20;
function gdEnemyLaser(e, big){
    if (eLasers.length >= 3 || eLasers.some(function(l){ return l.owner === e; })) return;
    //일반 로봇: 가늘고 짧게(약하게) / 보스: 굵고 길게, 충전도 크게
    if (big) eLasers.push({ owner: e, t: 0, ang: null, hit: false, w: 38, ch: 70, fire: 30, big: true, rgb: '255,60,60' });
    else eLasers.push({ owner: e, t: 0, ang: null, hit: false, w: 7, ch: EL_CHARGE, fire: 12, rgb: '255,110,110' });
    gdEnemySfx('lcharge');
}
//레이저 한 줄 그리기 (충전 중: 깜빡이는 가는 선 + 포구로 모이는 빛 / 발사: 굵은 빛줄기)
function drawBeam(c, x0, y0, ang, len, w, charge, k, rgb){
    var x1 = x0 + Math.cos(ang) * len, y1 = y0 + Math.sin(ang) * len;
    c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    if (charge){
        c.globalAlpha = 0.3 + 0.5 * k * (Math.floor(gameTime / 3) % 2);
        c.strokeStyle = 'rgba(' + rgb + ',0.9)'; c.lineWidth = 1.5 + 2 * k;
        c.setLineDash([18, 12]); c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); c.setLineDash([]);
        c.globalAlpha = 1;
        var cr = 6 + w * 0.9 * k;
        for (var p = 0; p < 5; p++){ var a = p * 1.26 + gameTime * 0.35, d = (1 - k) * 46 + 6; c.drawImage(bulletSprite(rgb), x0 + Math.cos(a) * d - 5, y0 + Math.sin(a) * d - 5, 10, 10); }
        c.drawImage(bulletSprite(rgb), x0 - cr, y0 - cr, cr * 2, cr * 2);
    } else {
        var ww = w * (0.6 + 0.4 * Math.sin(Math.min(1, k) * Math.PI));
        c.strokeStyle = 'rgba(' + rgb + ',0.35)'; c.lineWidth = ww * 2.2; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
        c.strokeStyle = 'rgba(' + rgb + ',0.85)'; c.lineWidth = ww; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
        c.strokeStyle = 'rgba(255,255,255,0.95)'; c.lineWidth = ww * 0.35; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
        c.drawImage(bulletSprite(rgb), x0 - ww * 1.6, y0 - ww * 1.6, ww * 3.2, ww * 3.2);
    }
    c.restore();
    return { x1: x1, y1: y1 };
}
//빛줄기가 기체 몸통 중심에 닿았는지
function beamHitsPlayer(x0, y0, x1, y1, w){
    if (gameTime < playerInvulUntil || gameTime < dashInvulUntil || ready_time > 0 || player_size > 140) return false;
    var px = playerX + playerWidth / 2, py = playerY + playerHeight * 0.5;
    return segDist(px, py, x0, y0, x1, y1) < w * 0.5 + playerWidth * 0.18;
}
//적 레이저 + 전함 대공 레이저 (owner 가 없으면 x,y 고정 위치에서 쏨)
function eLasersUpdate(){
    if (status != 2){ eLasers = []; return; }
    var c = Context, hitOwner = null, hitAny = false, hitWave = false, hitDmg = 1;
    for (var i = eLasers.length - 1; i >= 0; i--){
        var L = eLasers[i]; L.t++;
        if (!L._gdLong){ L._gdLong = 1; L.ch = Math.max(Math.round(L.ch * 1.6), 80); }   //(피하기 쉽게) 점선 예고를 더 오래(약 1.6배, 최소 약 1.5초) 보여준 뒤 발사
        //보스마다 빔 소리의 음높이를 조금씩 다르게: 스테이지1(보통) < 스테이지4(깊고 묵직) < 스테이지2(약간 낮게) < 스테이지3(약간 날카롭게)
        var gdBeamTone = gdStage == 2 ? 0.88 : (gdStage == 3 ? 1.12 : (gdStage >= 4 ? 0.78 : 1));
        if (L.t == 1 && L.owner == null && L.ch > 20 && window.__gdChgAt !== gameTime){ window.__gdChgAt = gameTime; gdSyn.charge(L.ch / gameFrame, true, !!L.wave, gdBeamTone); gdSyn.electric(L.ch / gameFrame, 0.75, true, gdBeamTone); }   //보스 광선 충전음 (보스마다 음높이 다름, 같은 순간 여러 줄이면 한 번만)
        if (L.owner){
            var r = enemyRect(L.owner);
            if (!r && L.t < L.ch){ eLasers.splice(i, 1); continue; }   //충전 중 적이 없어지면 취소
            if (r){ L.x = r.x + r.w / 2; L.y = r.y + r.h * 0.55; }
        } else if (L.posFn){ var pp = L.posFn(); if (!pp){ eLasers.splice(i, 1); continue; } L.x = pp.x; L.y = pp.y; }
        var pc = (window.gdLaserTarget && gdLaserTarget(L)) || playerCenter();   //(멀티) 빔마다 노리는 플레이어가 다름
        //충전 앞부분은 플레이어를 따라 조준, 발사 직전(약 0.4초)에는 방향 고정 -> 그때 옆으로 피하면 됨
        if (L.t < L.ch - 40 || L.ang == null) L.ang = angTo(L.x, L.y, pc.x, pc.y);   //마지막 약 0.75초는 방향을 고정(점선이 멈추면 곧 발사 -> 옆으로 피하면 됨)
        if (L.t < L.ch){ if (L.wave) drawWaveCharge(c, L.x, L.y, L.t / L.ch, L.rgb); drawBeam(c, L.x, L.y, L.ang, 2400, L.w, true, L.t / L.ch, L.rgb); continue; }
        if (L.t == L.ch){ gdEnemySfx(L.wave ? 'wave' : (L.big ? 'aalaser' : 'laser')); if ((L.owner == null && L.big && gdStage < 2 && (L.wave || L.gun != null)) || L._gdBigSnd || L.owner == null) { if (window.__gdFireAt !== gameTime){ window.__gdFireAt = gameTime; gdSyn.fire(L.fire / gameFrame, !!L.wave || !!L._stage02Maw, gdBeamTone); } }   /*보스 광선 발사 굉음 + 전류, 보스마다 음높이 다름 (같은 순간 여러 줄이면 한 번만)*/   /*전함 빔 발사 굉음*/ if (L.wave){ shakeUntil = Math.max(shakeUntil, gameTime + 40); camKick = 0.2; } shakeUntil = Math.max(shakeUntil, gameTime + (L.big ? 14 : 4)); if (L.big) camKick = Math.max(camKick, 0.08); }
        var k = (L.t - L.ch) / L.fire;
        var end = drawBeam(c, L.x, L.y, L.ang, 2400, L.w, false, k, L.rgb);
        if (L.wave) drawWaveRipples(c, L.x, L.y, L.ang, L.w, L.t - L.ch, L.rgb);
        //grazeDmg 가 있는 레이저(최종 보스 캐논): 눈에 보이는 빛줄기 폭 전체가 판정. 중심부(정통)는 dmg 칸, 가장자리(스침)는 grazeDmg 칸
        if (!L.hit && L.grazeDmg && beamHitsPlayer(L.x, L.y, end.x1, end.y1, L.w * 2)){
            var gpx = playerX + playerWidth / 2, gpy = playerY + playerHeight * 0.5, gd = segDist(gpx, gpy, L.x, L.y, end.x1, end.y1);
            L.hit = true; hitAny = true; hitOwner = L.owner || hitOwner; hitWave = true;
            var core = gd < L.w * 0.45 + playerWidth * 0.18;
            hitDmg = Math.max(hitDmg, core ? (L.dmg || 2) : L.grazeDmg);
        } else if (!L.hit && !L.grazeDmg && beamHitsPlayer(L.x, L.y, end.x1, end.y1, L.w)){ L.hit = true; hitAny = true; hitOwner = L.owner || hitOwner; if (L.wave) hitWave = true; hitDmg = Math.max(hitDmg, L.dmg || (L.wave ? 2 : 1)); }
        if (L.t >= L.ch + L.fire) eLasers.splice(i, 1);
    }
    if (hitAny){ var pc2 = playerCenter(); burst(pc2.x, pc2.y, '255,120,120', 14); var lifeBefore = player_life; hitPlayerBy(hitOwner); if (player_life == lifeBefore && player_life > 1) player_life--;   //(맞힌 주인이 없어 기본 피해가 안 들어간 경우에도 1칸)
        if (hitDmg > 1 && player_life > 1){ for (var dd = 1; dd < hitDmg && player_life > 1; dd++) player_life--; popText.push({ x: pc2.x, y: pc2.y - 80, text: 'CRITICAL!', t: 0, col: '#d9a8ff' }); } }   //파동포는 에너지 2칸, L.dmg 가 있으면 그만큼 (최종 보스 캐논 = 3칸)
}
//플레이어가 총알에 맞음 -> 원래 게임의 피격 처리 사용
function hitPlayerBy(owner){
    var o = owner || enemy_array.find(function(q){ return q && q.player_collision; });
    if (!o) return;
    var pc = playerCenter();
    var keepArr = o.weapponArray, keepIdx = o.weappon_index;
    o.weapponArray = [{ bx: pc.x, by: pc.y, bmx: pc.x - 5, bmy: pc.y - 5, bsize: 10, bspeed: 0, bdirection: 0 }];
    o.weappon_index = 0;
    try { o.player_collision(); } catch (err) {}
    o.weapponArray = keepArr; o.weappon_index = keepIdx;
    shakeUntil = gameTime + 8;
}
//적 총알 하나 그리기
function drawEB(c, b){
    var size = b._size, col = b._col, vx = b._vx, vy = b._vy, spd = b._spd;
    c.globalCompositeOperation = 'lighter';
    if (b.kind == 'boomerang'){
        c.globalCompositeOperation='lighter';c.save();c.translate(b.x,b.y);c.rotate(b.a+b.t*.18*b.turn);c.shadowColor='#ffd56e';c.shadowBlur=size*.9;c.fillStyle='#252b32';c.beginPath();c.moveTo(-size*1.8,-size*.75);c.quadraticCurveTo(-size*.25,-size*1.25,size*1.9,-size*.45);c.lineTo(size*1.55,size*.05);c.quadraticCurveTo(-size*.15,-size*.55,-size*1.45,size*.9);c.closePath();c.fill();c.strokeStyle='#e5b763';c.lineWidth=Math.max(2,size*.19);c.stroke();c.strokeStyle='rgba(235,251,255,.95)';c.lineWidth=Math.max(1.5,size*.07);c.beginPath();c.moveTo(-size*1.4,size*.68);c.quadraticCurveTo(-size*.1,-size*.6,size*1.65,-size*.3);c.stroke();c.restore();
    } else if (b.kind == 'homing' || b.kind == 'rocket'){
        //유도/직선 미사일: 연기 + 몸체 + 불꽃
        for (var s = 0; s < b.smoke.length; s++){
            var sm = b.smoke[s];
            c.globalCompositeOperation = 'source-over';
            c.fillStyle = (b.green ? 'rgba(150,235,160,' : 'rgba(180,190,210,') + sm.a.toFixed(3) + ')';
            c.beginPath(); c.arc(sm.x, sm.y, sm.r, 0, Math.PI * 2); c.fill();
        }
        c.globalCompositeOperation = 'source-over';
        c.save(); c.translate(b.x, b.y); c.rotate(b.a);
        if (b.green){ c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.6; c.drawImage(bulletSprite('120,255,130'), -size * 1.2, -size * 0.9, size * 2.4, size * 1.8); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; }   //초록 유도탄(스테이지4 최종 보스): 초록 빛
        c.fillStyle = b.green ? '#2f5a34' : '#3a4357'; c.fillRect(-size, -size * 0.28, size * 1.6, size * 0.56);
        c.fillStyle = b.green ? '#7dff7a' : '#ff5a3c'; c.beginPath(); c.moveTo(size * 0.6, -size * 0.28); c.lineTo(size * 1.1, 0); c.lineTo(size * 0.6, size * 0.28); c.fill();
        c.globalCompositeOperation = 'lighter';
        c.drawImage(bulletSprite('255,170,60'), -size * 1.9, -size * 0.9, size * 1.8, size * 1.8);
        c.restore();
    } else {
        //꼬리 빛줄기(굵기가 다른 두 줄) + 머리(미리 그린 빛 그림)
        var tl = Math.max(10, spd * 5), ang = Math.atan2(vy, vx);
        var tx = b.x - Math.cos(ang) * tl, ty = b.y - Math.sin(ang) * tl;
        c.strokeStyle = 'rgba(' + col + ',0.25)'; c.lineWidth = size * 0.9;
        c.beginPath(); c.moveTo(tx, ty); c.lineTo(b.x, b.y); c.stroke();
        c.strokeStyle = 'rgba(' + col + ',0.6)'; c.lineWidth = size * 0.4;
        c.beginPath(); c.moveTo((tx + b.x) / 2, (ty + b.y) / 2); c.lineTo(b.x, b.y); c.stroke();
        c.drawImage(bulletSprite(col), b.x - size * 1.4, b.y - size * 1.4, size * 2.8, size * 2.8);
    }
}
//플레이어가 있는 거리(깊이) = 화면 높이로 표현. 몸통 아래쪽 기준선
function playerDepthY(){ return playerY + playerHeight * 0.62; }

//1단계(기체를 그리기 전): 총알 이동 + 피격 판정 + 아직 멀리 있는 총알(기체 뒤쪽)을 그림
function eBulletsUpdate(){
    if (status != 2){ return; }
    var pendingHit = null;
    var W = theCanvas.clientWidth, H = theCanvas.clientHeight, c = Context, pc = playerCenter();
    //회전 탄막 발사 중인 적
    for (var k = 0; k < enemy_array.length; k++){
        var se = enemy_array[k];
        if (se && se.gdSpiral && se.gdSpiral.n > 0 && gameTime % 3 == 0){
            var r0 = enemyRect(se); if (!r0){ se.gdSpiral = null; continue; }
            se.gdSpiral.ang += 0.42; se.gdSpiral.n--;
            eShoot(se, r0.x + r0.w / 2, r0.y + r0.h * 0.55, se.gdSpiral.ang, 3.6, 'spiral');
            if (se.gdSpiral.n <= 0) se.gdSpiral = null;
        }
    }
    //피격 판정: 가로는 몸통 중심, 세로(=거리)는 기체와 같은 깊이의 얇은 띠
    var hx0 = playerX + playerWidth * HIT_MARGIN_X, hx1 = playerX + playerWidth * (1 - HIT_MARGIN_X);
    var dY = playerDepthY(), dTol = playerHeight * 0.14;
    c.save();
    c.lineCap = 'round';
    for (var i = eBullets.length - 1; i >= 0; i--){
        var b = eBullets[i];
        b.t++; b.px = b.x; b.py = b.y;
        //원근: 지평선 근처는 작고 느리게, 플레이어 쪽으로 올수록 크고 빠르게
        var pf = Math.max(0, Math.min(1, (b.y - H * 0.18) / (H * 0.62)));
        var spd = b.s * (0.45 + 1.0 * pf) * 0.9;   //(쉽게) 적 총알 10% 느리게
        if (b.kind == 'homing' && b.t < 110){
            var hpc = (window.gdHomingTarget && gdHomingTarget(b)) || pc;   //(멀티) 상대를 노리고 쏜 유도탄은 상대를 쫓아감
            var want = angTo(b.x, b.y, hpc.x, hpc.y), diff = Math.atan2(Math.sin(want - b.a), Math.cos(want - b.a));
            var tr = b.green ? 0.1 : 0.045; b.a += Math.max(-tr, Math.min(tr, diff));   //초록 유도탄은 빠른 대신 더 빨리 꺾음
        }
        if (b.green && b.t > 16){   //초록 유도탄: 방향을 잡으면 가속하며 플레이어에게 돌진
            if (b.gs0 == null) b.gs0 = b.s;
            if (b.s < b.gs0 * 2.1) b.s *= 1.04;
        }
        if(b.kind==='boomerang'&&b.t>42){var back=angTo(b.x,b.y,b.ox,b.oy),bd=Math.atan2(Math.sin(back-b.a),Math.cos(back-b.a));b.a+=Math.max(-.085,Math.min(.085,bd));}
        var vx = Math.cos(b.a) * spd, vy = Math.sin(b.a) * spd;
        if (b.kind == 'wave'){   //옆으로 물결치며 다가옴
            var sw = Math.cos(b.t * 0.16) * (2.2 + 3 * pf);
            vx += -Math.sin(b.a) * sw; vy += Math.cos(b.a) * sw;
        }
        b.x += vx; b.y += vy;
        if (b.kind == 'homing' || b.kind == 'rocket'){
            if (b.t % 2 == 0) b.smoke.push({ x: b.x - vx * 2, y: b.y - vy * 2, r: 4 + 10 * pf, a: 0.35 });
            for (var s = b.smoke.length - 1; s >= 0; s--){ var sm = b.smoke[s]; sm.a -= 0.012; sm.r += 0.6; if (sm.a <= 0) b.smoke.splice(s, 1); }
        }
        var isMis = (b.kind == 'homing' || b.kind == 'rocket');
        b._size = b.kind=='boomerang' ? 15 + 11*pf : (isMis ? 8 : 5) + (isMis ? 20 : 17) * pf;
        b._col = EB_COLOR[b.kind] || EB_COLOR.aim;
        b._vx = vx; b._vy = vy; b._spd = spd;
        //맞았는지: 총알이 기체와 같은 거리까지 왔을 때만 (이번 프레임에 지나간 구간 포함)
        var rr = b._size * 0.36 * (b.hk || 1);   //(쉽게) 총알 맞는 판정을 눈에 보이는 크기보다 작게 (예전 0.45) -> 스치듯 피할 수 있음
        var yLo = Math.min(b.py, b.y) - rr, yHi = Math.max(b.py, b.y) + rr;
        if (gameTime >= playerInvulUntil && gameTime >= dashInvulUntil &&
            ready_time <= 0 &&   //시작/부활 방어막 중에는 맞지 않음
            yHi >= dY - dTol && yLo <= dY + dTol &&
            b.x + rr > hx0 && b.x - rr < hx1){
            eBullets.splice(i, 1);
            burst(b.x, dY, b._col, 10);
            if (b.fish && window.gdFishHit) { try { gdFishHit(b, b.x, dY); } catch (e) {} }   //(스테이지 6) 물고기 어뢰는 맞으면 폭발
            if (!pendingHit) pendingHit = b.owner || true;   //피격 처리는 그리기를 마친 뒤에(캔버스 상태 꼬임 방지)
            continue;
        }
        if (b.x < -60 || b.x > W + 60 || b.y < -60 || b.y > H + 60 || b.t > 600){ eBullets.splice(i, 1); continue; }
        //기체보다 멀리 있으면(화면에서 기체 기준선보다 위) 지금 그림 = 기체 뒤에 보임
        b.front = b.y > dY;
        if (!b.front) drawEB(c, b);
    }
    c.restore();
    //맞았으면 그리기를 마친 뒤에 피격 처리
    if (pendingHit) hitPlayerBy(pendingHit === true ? null : pendingHit);
}
//2단계(기체를 그린 뒤): 기체보다 가까이 온 총알만 그림 = 기체 앞에 보임
function eBulletsDrawFront(){
    if (status != 2){ return; }
    var c = Context;
    c.save(); c.lineCap = 'round';
    for (var i = 0; i < eBullets.length; i++){ if (eBullets[i].front) drawEB(c, eBullets[i]); }
    c.restore();
}
//레벨에 따라 동시에 나오는 적 수: 처음 2기 -> 최대 8기
function gdMaxEnemies(){ return Math.min(8, 2 + gdLevel()) + (window.gdMpTwoP && gdMpTwoP() ? 2 : 0); }   //(멀티) 둘 다 살아 있으면 적 2기 더
function gdActiveEnemies(){
    var n = 0;
    for (var i = 0; i < enemy_array.length; i++){ var e = enemy_array[i]; if (e && e.enemy_type != 4 && e.enemy_type < 10 && e.enemyy != null && e.enemy_collision_yn != 'Y') n++; }   //뒤 비행기 편대/드론/탱크는 따로 셈
    return n;
}
//////////////////뒤 비행기 편대: 무작위 시간에 1~여러 기가 편대(V자/일렬/나란히)로 출몰. 동시에 최대 5기
var JET_MAX = 5, nextJetWave = 0;
function gdAliveJets(){ var n = 0; for (var i = 0; i < enemy_array.length; i++){ var q = enemy_array[i]; if (q && q.enemy_type == 4 && q.enemyy != null) n++; } return n; }
function gdJetSpawner(){
    if (status != 2 || player_size > 140 || foeShip || gdFinalStage) return;   //(수송함 결전/최종 보스 중에는 편대 안 나옴)
    if (!nextJetWave || nextJetWave - gameTime > 2000) nextJetWave = gameTime + 200 + Math.floor(Math.random() * 200);
    if (gameTime < nextJetWave) return;
    var lv = gdLevel();
    nextJetWave = gameTime + Math.max(220, 700 - lv * 75) + Math.floor(Math.random() * 500);   //스테이지가 높을수록 편대 간격 단축
    var alive = gdAliveJets(); if (alive >= JET_MAX) return;
    var proto = gdProto || null; for (var p = 0; p < enemy_array.length && !proto; p++){ if (enemy_array[p]) proto = enemy_array[p]; }
    if (!proto) return;
    var room = JET_MAX - alive, maxN = Math.min(room, 3 + lv);   //편대 크기 1~5기 무작위 (화면에 동시 최대 5기)
    var n = 1 + Math.floor(Math.random() * maxN);
    var W = theCanvas.clientWidth, H = theCanvas.clientHeight;
    var cx = W * (0.3 + Math.random() * 0.4), wob = Math.random() * 6;
    //서로 떨어진 자리(화면 폭을 나눠 무작위로 섞음)에서, 시간차를 두고 하나씩 나타남
    var lanes = []; for (var ln = 0; ln < 5; ln++) lanes.push(W * (0.14 + ln * 0.18) + (Math.random() - 0.5) * W * 0.06);
    lanes.sort(function(){ return Math.random() - 0.5; });
    var delayAcc = 0;
    for (var k = 0; k < n; k++){
        //빈 칸(끝난 비행기 칸) 재사용, 없으면 뒤에 추가
        var slot = -1;
        for (var s = 0; s < enemy_array.length; s++){ var o = enemy_array[s]; if (o && o.gdJetSlot && o.enemyy == null){ slot = s; break; } }
        if (slot < 0) slot = enemy_array.length;
        var e = Object.assign(Object.create(Object.getPrototypeOf(proto)), proto);   //다른 적의 기능(함수)을 그대로 빌려 씀
        e.enemy_index = slot; e.enemy_type = 4; e.gdJetSlot = true; e.gdFoeSlot = false; e.gdDrone = null; e.gdTank = null; e.gdMini = null; e.enemy_boss_01_yn = 'N'; e.enemy_boss_02_yn = 'N';
        e.enemy_collision_yn = 'N'; e.weapponArray = []; e.gdState = null; e.gdSpiral = null; e.gdRect = null;
        e.enemyx = cx; e.enemyy = H;
        var delay = delayAcc; delayAcc += 22 + Math.floor(Math.random() * 30);
        e.gdJet = { t: -delay, sx: lanes[k], sy: H + 80 + Math.random() * 60, life: 2 + Math.floor(lv / 2), wob: wob + k * 1.7 };
        enemy_array[slot] = e;
    }
}

//////////////////뒤에서 나타나는 머신 비행기: 플레이어 뒤에서 나타나 도로 끝(소실점)으로 날아가며 뒤로 사격 후 사라짐
var JET_SPRITE = null;
function makeJetSprite(){
    var cv = document.createElement('canvas'); cv.width = 240; cv.height = 150;
    var g = cv.getContext('2d'), cx = 120;
    function metal(y0, y1){ var m = g.createLinearGradient(0, y0, 0, y1); m.addColorStop(0, '#6b7891'); m.addColorStop(0.5, '#2c3446'); m.addColorStop(1, '#141a26'); return m; }
    //날개 (뒤로 젖힌 삼각 날개)
    g.fillStyle = metal(40, 110);
    g.beginPath(); g.moveTo(cx - 28, 52); g.lineTo(cx - 118, 98); g.lineTo(cx - 104, 108); g.lineTo(cx - 24, 92); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(cx + 28, 52); g.lineTo(cx + 118, 98); g.lineTo(cx + 104, 108); g.lineTo(cx + 24, 92); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(120,220,255,0.9)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(cx - 118, 98); g.lineTo(cx - 28, 52); g.moveTo(cx + 118, 98); g.lineTo(cx + 28, 52); g.stroke();
    //꼬리 날개 2개
    g.fillStyle = metal(10, 70);
    g.beginPath(); g.moveTo(cx - 22, 60); g.lineTo(cx - 40, 14); g.lineTo(cx - 30, 12); g.lineTo(cx - 12, 58); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(cx + 22, 60); g.lineTo(cx + 40, 14); g.lineTo(cx + 30, 12); g.lineTo(cx + 12, 58); g.closePath(); g.fill();
    //몸체
    g.fillStyle = metal(30, 120);
    g.beginPath(); g.moveTo(cx - 30, 118); g.lineTo(cx - 34, 60); g.lineTo(cx - 14, 34); g.lineTo(cx + 14, 34); g.lineTo(cx + 34, 60); g.lineTo(cx + 30, 118); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(160,200,240,0.6)'; g.lineWidth = 1.2;
    g.beginPath(); g.moveTo(cx, 36); g.lineTo(cx, 116); g.moveTo(cx - 26, 80); g.lineTo(cx + 26, 80); g.stroke();
    //빨간 센서
    var rg = g.createRadialGradient(cx, 46, 0, cx, 46, 9); rg.addColorStop(0, '#fff'); rg.addColorStop(0.4, '#ff3b3b'); rg.addColorStop(1, 'rgba(255,0,0,0)');
    g.fillStyle = rg; g.beginPath(); g.arc(cx, 46, 9, 0, Math.PI * 2); g.fill();
    //엔진 노즐 2개 (뒤에서 보이는 빛)
    [cx - 16, cx + 16].forEach(function(ex){
        g.fillStyle = '#10151f'; g.beginPath(); g.arc(ex, 116, 11, 0, Math.PI * 2); g.fill();
        var eg = g.createRadialGradient(ex, 116, 0, ex, 116, 16); eg.addColorStop(0, '#ffffff'); eg.addColorStop(0.35, 'rgba(120,220,255,0.95)'); eg.addColorStop(1, 'rgba(60,150,255,0)');
        g.fillStyle = eg; g.beginPath(); g.arc(ex, 116, 16, 0, Math.PI * 2); g.fill();
    });
    return cv;
}
function gdJetUpdate(e){
    if (e.enemyy == null) return;
    var W = theCanvas.clientWidth, H = theCanvas.clientHeight;
    if (!JET_SPRITE) JET_SPRITE = makeJetSprite();
    if (!e.gdJet){
        e.gdJet = { t: 0, sx: W * (0.3 + Math.random() * 0.4), sy: H + 80, life: 2 + Math.floor(gdLevel() / 2), dur: 190 - Math.min(60, gdLevel() * 10), wob: Math.random() * 6 };
    }
    var j = e.gdJet; j.t++;
    if (j.t <= 0){ e.gdRect = null; return; }   //편대: 뒤따르는 기체는 조금 늦게 나타남
    //움직임: 뒤(화면 아래)에서 솟아올라 -> 제자리에서 총알/미사일 다발 한 번 -> 옆으로 꺾어 도로 끝으로 도망
    var home = aimHome(), RISE = 70, HOLD = 44, ESC = 95;
    if (j.hx == null){ j.hx = j.sx; j.hy = H * (0.4 + Math.random() * 0.12); j.side = (j.sx < W / 2 ? -1 : 1) * (Math.random() < 0.75 ? 1 : -1); }
    var x, y, sc, tilt = 0, done = false;
    if (j.t <= RISE){
        var k1 = j.t / RISE, e1 = 1 - Math.pow(1 - k1, 3);
        x = j.sx + (j.hx - j.sx) * e1 + Math.sin(j.t * 0.07 + j.wob) * 30 * (1 - k1);
        y = j.sy + (j.hy - j.sy) * e1; sc = 2.3 + (0.75 - 2.3) * e1;
    } else if (j.t <= RISE + HOLD){
        var k2 = (j.t - RISE) / HOLD;
        x = j.hx + Math.sin(j.t * 0.09 + j.wob) * 10; y = j.hy - k2 * 12; sc = 0.75 - k2 * 0.05;
        if (!j.fired && j.t >= RISE + 10){ j.fired = true; gdJetVolley(e, x, y); }
    } else {
        var k3 = Math.min(1, (j.t - RISE - HOLD) / ESC), e3 = k3 * k3;
        var ex = home.x + j.side * W * 0.55, ey = home.y - H * 0.03;
        x = j.hx + (ex - j.hx) * e3; y = (j.hy - 12) + (ey - j.hy + 12) * e3; sc = 0.7 + (0.06 - 0.7) * Math.sqrt(k3);
        tilt = j.side * 0.45 * Math.sin(k3 * Math.PI);
        if (k3 >= 1) done = true;
    }
    var p = Math.min(1, j.t / (RISE + HOLD + ESC));
    var w = 150 * sc, h = 94 * sc;
    //몸체 + 엔진 불꽃
    Context.save();
    Context.translate(x, y);
    Context.rotate(Math.sin(j.t * 0.07 + j.wob) * 0.25 * (1 - p) + tilt);
    Context.drawImage(JET_SPRITE, -w / 2, -h / 2, w, h);   //(최적화) 빛 번짐 계산 없이
    Context.globalCompositeOperation = 'lighter';
    [-0.13, 0.13].forEach(function(o){
        var fx = w * o, fy = h * 0.28, fr = w * 0.12 * (0.8 + Math.random() * 0.3);
        Context.drawImage(bulletSprite('110,210,255'), fx - fr, fy - fr, fr * 2, fr * 2);
    });
    Context.restore();
    e.gdRect = { x: x - w / 2, y: y - h / 2, w: w, h: h };
    if (done){ e.enemyy = null; e.gdJet = null; e.gdRect = null; }
}
//뒤 비행기의 한 번 사격: 총알 다발(부채꼴) 또는 미사일 다발(초반엔 총알만)
function gdJetVolley(e, x, y){
    var pc = playerCenter(), a = angTo(x, y, pc.x, pc.y), lv = gdLevel();
    if (lv >= 1 && Math.random() < 0.45){
        var nm = 2 + (lv >= 3 ? 1 : 0);
        for (var i = 0; i < nm; i++){ (function(k){ setTimeout(function(){ if (status == 2) eShoot(e, x + (k - 1) * 16, y, a + (k - (nm - 1) / 2) * 0.12, 4.2, 'rocket'); }, k * 120); })(i); }
        gdEnemySfx('rocket');
    } else {
        var nb = 3 + Math.min(2, lv);
        for (var b = 0; b < nb; b++) eShoot(e, x, y, a + (b - (nb - 1) / 2) * 0.16, 4.6 + lv * 0.3, 'jet');
        gdEnemySfx('jet');
    }
}
//뒤 비행기가 맞았을 때 (원래 처리 대신 간단히 체력 감소 + 폭발)
function jetDamage(e, dmg){
    if (!e.gdJet || !e.gdRect) return;
    e.gdJet.life -= dmg;
    var r = e.gdRect;
    burst(r.x + r.w / 2, r.y + r.h / 2, '255,170,90', 10);
    if (e.gdJet.life <= 0){
        burst(r.x + r.w / 2, r.y + r.h / 2, '255,220,140', 30);
        try { explosion_sound.currentTime = 0; explosion_sound.play(); } catch (err) {}
        Context.drawImage(explosionImage01, r.x - r.w * 0.3, r.y - r.h * 0.3, r.w * 1.6, r.w * 1.6);
        gameScore += 100;
        e.enemyy = null; e.gdJet = null; e.gdRect = null;
    }
}

//////////////////이동 속도: 기본 속도 + 파워 레벨마다 빨라짐
var PLAYER_BASE_SPEED = 3.2, PLAYER_SPEED_PER_POWER = 0.41;   //파워 0 = 3.2(느리게) -> Lv10 = 7.3(최대는 예전과 같음)

//////////////////레벨: 내부는 0~10단계, 게이지는 5칸 (캡슐 하나 = 게이지 1칸 = 내부 2단계)
var LV_STEP = 2;
//무기 공식은 '예전 기준 세기'로 계산하고, 상위 레벨에서는 예전 최대보다 더 가파르게 강해짐
function gdPL(){ return powerLevel / 2; }    //파워 위력 단계: 게이지 칸 수(0~5) = 처음 5단계 시절과 같은 세기
function gdSL(){ return swordLevel * 0.3; }   //검 위력 단계: 5칸 = 처음 시절 최대(3)
function gdGL(){ return gunLevel * 0.4; }     //기관총 위력 단계: 5칸 = 처음 시절 최대(4)
function gdPowerDown(){ powerLevel = Math.max(mechaBasePower(), powerLevel - LV_STEP); }   //맞으면 게이지 1칸(= 2단계) 내려감
//기체별 성능: 둘 다 파워 0으로 시작
//  기체 01(남성형) = 여성형보다 20% 느리지만(1 / 1.25 = 0.8) 공격력 20% 더 높음
//  기체 02(여성형) = 25% 더 빠름, 공격력 기본
function mechaBasePower(){ return 0; }
function mechaSpeedMul(){ return (mNum == 2) ? 1.5 : 1; }   //(차이 더 크게) 기체 02 속도 1.25 -> 1.5배
var PLAYER_DMG_MUL = 1;   //플레이어 무기 전체 위력 (처음 5단계 시절 그대로)
function mechaAttackMul(){ return ((mNum == 2) ? 1 : 1.5) * PLAYER_DMG_MUL; }   //(차이 더 크게) 기체 01 공격력 1.3 -> 1.5배   //남성형 공격력 1.3배 (1.2 -> 1.3, 조금 더 강하게) x 전체 위력
var MALE_START_SPEED_BONUS = 0.32;   //(초기 속도 +10%) 기체 01 파워 0: 3.2 -> 3.52, 파워가 오를수록 보너스 줄어 최대 속도는 그대로   //(차이 더 크게) 기체 01 초기 속도 보너스 없앰 (속도는 기체 02 몫)   //남성형 초기 속도 조금 올림 (파워 0: 3.2 -> 3.5), 파워가 오를수록 보너스는 줄어 최대 속도는 그대로
function gdPlayerSpeed(){ return (PLAYER_BASE_SPEED + powerLevel * PLAYER_SPEED_PER_POWER + (mNum == 2 ? 0 : MALE_START_SPEED_BONUS * (1 - powerLevel / POWER_MAX))) * mechaSpeedMul(); }

//////////////////회피(대시): 같은 방향을 빠르게 두 번 -> 그 방향으로 순간 회피(잠깐 무적 + 잔상)
var DASH_DIST = 322, DASH_FRAMES = 8, DASH_WINDOW = 24;   //회피 거리(230 -> 460 -> 322, 30% 짧게)   //DASH_DIST = 최대 파워(Lv10)일 때 회피 거리, DASH_WINDOW = 파워 0일 때 두 번 입력 간격(약 0.40초)
var DASH_TOUCH_M_MS = 395;   //스마트폰 터치 + 남성 기체(01)만: 파워 0일 때 두 번 입력 간격 0.395초 (예전 0.37초에서 조금 늘림, 여성형(약 0.41~0.43초)보다는 짧게)(실제 시간, 게임 프레임 수와 무관)
//회피는 이동 속도에 비례: 파워가 오를수록 더 멀리 + 더 민감하게(두 번 입력 간격이 길어짐)
function gdDashSpeedK(){ return (PLAYER_BASE_SPEED + powerLevel * PLAYER_SPEED_PER_POWER) / (PLAYER_BASE_SPEED + POWER_MAX * PLAYER_SPEED_PER_POWER); }   //파워 0 = 약 0.44, Lv10 = 1
var DASH_DIST_MIN = 85;   //파워 0일 때 회피 거리 (141 -> 85, 60%)
function gdDashDist(){ return DASH_DIST_MIN + (DASH_DIST - DASH_DIST_MIN) * powerLevel / POWER_MAX; }   //회피 거리: 파워 0 = 85 -> Lv10 = 322 (최대), 파워마다 고르게 늘어남
function gdDashWinK(){ return 1 + 0.3 * powerLevel / POWER_MAX; }            //두 번 입력 간격: 파워 0 = 지금 그대로 -> Lv10 = 1.3배(더 민감)
var dash = null, dashGhosts = [];
var dashInvulUntil = 0;
var lastDirTap = { code: null, t: -99 };
var CODE_WAY = { 39:'R', 34:'RD', 40:'D', 35:'LD', 37:'L', 36:'LU', 38:'U', 33:'RU', 68:'R', 65:'L', 87:'U', 83:'D' };
//방향 입력이 새로 들어올 때마다 호출: 직전과 같은 방향이 짧은 시간 안에 또 오면 회피
//두 방향이 거의 같은지 (8방향 중 바로 옆 방향까지 같은 것으로)
function gdSameDir(c1, c2){
    if (c1 == c2) return true;
    var a = DIR_VEC[CODE_WAY[c1]], b = DIR_VEC[CODE_WAY[c2]]; if (!a || !b) return false;
    var la = Math.hypot(a[0], a[1]), lb = Math.hypot(b[0], b[1]);
    return (a[0] * b[0] + a[1] * b[1]) / (la * lb) > 0.65;   //약 50도 안
}
function gdDirTap(code, touch){
    if (code == null || !CODE_WAY[code] || status != 2 || player_size > 140) return;   //출격 중에는 회피 안 함
    if (lastDirTap.code != null && gdSameDir(lastDirTap.code, code) && (touch && !FEM ? performance.now() - lastDirTap.ms <= Math.min(DASH_TOUCH_M_MS, DASH_WINDOW * 1000 / gameFrame * 0.95) * gdDashWinK() : gameTime - lastDirTap.t <= DASH_WINDOW * gdDashWinK())){   //(쉽게) 옆 방향(약 50도 안)도 같은 방향으로 봄
        gdDash(CODE_WAY[code]);
        lastDirTap = { code: null, t: -99 };
    } else {
        lastDirTap = { code: code, t: gameTime, ms: performance.now() };
    }
}
function gdDash(way){
    if (status == 2 && player_size <= 140) gdSay('dash', '아슬아슬했군.', '휴, 아슬아슬했어!', 45000);
    var v = DIR_VEC[way]; if (!v || dash) return;
    var dd = gdDashDist() * mechaSpeedMul();   //파워가 오를수록 더 멀리, 기체 02는 회피도 더 멀리
    dash = { vx: v[0] * dd / DASH_FRAMES, vy: v[1] * dd / DASH_FRAMES, t: 0 };
    dashInvulUntil = gameTime + DASH_FRAMES + 10;   //회피 중 총알 무적(검 공격은 못 피함)
    camKick = 0.18;   //회피 순간 화각이 잠깐 넓어짐
    try { warp_sound.currentTime = 0; warp_sound.play(); } catch (e) {}
    popText.push({ x: playerX + playerWidth / 2, y: playerY - 10, text: 'DODGE', t: 15, col: '#a8ecff' });
}
function dashUpdate(){
    //베기 내딛기: 앞으로 빠르게 4프레임, 천천히 되돌아옴 (잔상 남김)
    if (playerLunge){
        var lt = playerLunge.t++;
        if (lt < 4){ playerX += playerLunge.dir * 18; dashGhosts.push({ img: playerImage, x: playerX, y: playerY, w: playerWidth, h: playerHeight, a: 0.4 }); }
        else if (lt < 12) playerX -= playerLunge.dir * 9;   //내딛은 만큼(72) 되돌아옴
        else playerLunge = null;
    }
    //칼 부딪힘 반동
    if (playerKnock){ playerX += playerKnock.vx; playerKnock.vx *= 0.8; if (Math.abs(playerKnock.vx) < 0.5) playerKnock = null; }
    //잔상 그리기
    for (var i = dashGhosts.length - 1; i >= 0; i--){
        var g = dashGhosts[i]; g.a -= 0.07;
        if (g.a <= 0){ dashGhosts.splice(i, 1); continue; }
        Context.save(); Context.globalAlpha = g.a; Context.globalCompositeOperation = 'lighter';
        Context.drawImage(g.img, g.x, g.y, g.w, g.h); Context.restore();
    }
    if (!dash) return;
    dashGhosts.push({ img: playerImage, x: playerX, y: playerY, w: playerWidth, h: playerHeight, a: 0.55 });
    playerX += dash.vx; playerY += dash.vy;
    dash.t++;
    if (dash.t >= DASH_FRAMES) dash = null;
}

function playerCenter(){ return { x: playerX + playerWidth / 2, y: playerY + playerHeight / 2 }; }
function enemyCenter(e){ var r = enemyRect(e); return r ? { x: r.x + r.w / 2, y: r.y + r.h / 2, r: r } : null; }

//적에게 피해: 원래 게임의 피격 처리(점수/폭발/파괴)를 그대로 사용
function damageEnemy(e, dmg){
    if (e && e.enemy_type == 4){ jetDamage(e, dmg); return; }
    if (e && e.enemy_type == 9){ foeShipDamage(dmg); return; }      //적 전함
    if (e && e.enemy_type == 10){ foeDroneDamage(e, dmg); return; } //전함 로봇/로봇형 드론
    if (e && (e.enemy_type == 11 || e.enemy_type == 12 || e.enemy_type == 14)){ minorDamage(e, dmg); return; }   //탱크/작은 드론/공장 경비기
    if (e && e.enemy_type == 13){ finalBossDamage(dmg, e.gdTwinSide); return; }   //최종 보스 (쌍둥이는 맞은 쪽만)
    if (!e || e.enemy_life == null) return;
    if (dmg > 1) e.enemy_life -= (dmg - 1);
    var keep = [lmovex, lmovey, l_width, l_height, laser_yn, skill];
    lmovex = e.enemyx + 1; lmovey = e.enemyy + 1; l_width = 8; l_height = 8; laser_yn = 'Y'; skill = 1;
    try { e.enemy_collision(); } catch (err) {}
    lmovex = keep[0]; lmovey = keep[1]; l_width = keep[2]; l_height = keep[3]; laser_yn = 'N'; skill = keep[5];
}

//내 베기: dir -1 왼쪽, +1 오른쪽
function gdSlash(dir){
    dir = (dir < 0) ? -1 : 1;   //방향 값이 비어 있어도 안전하게
    if (status != 2 || gameTime - lastSlash < 10) return;
    lastSlash = gameTime; lastSlashDir = dir;
    lastSwipeDir = dir;
    var pc = playerCenter();
    var R = 190 + gdSL() * 35;
    var dmg = 3 + gdSL() * 2.5 + gdPL() * 0.5;
    slashes.push({ x: pc.x, y: pc.y, dir: dir, R: R, t: 0, life: 16, cross: gdSL() >= 2 });
    playerLunge = { dir: dir, t: 0 };   //베는 방향으로 힘차게 내딛음
    shakeUntil = Math.max(shakeUntil, gameTime + 4);
    try { sword_sound.currentTime = 0; sword_sound.play(); } catch (e) {}
    if (Math.random() < 0.4){ try { var s = [shout01_sound, shout02_sound, shout03_sound][Math.floor(Math.random() * 3)]; s.currentTime = 0; s.play(); } catch (e) {} }
    //맞은 적
    for (var i = 0; i < enemy_array.length; i++){
        var e = enemy_array[i], ec = enemyCenter(e); if (!ec) continue;
        var dx = ec.x - pc.x, dy = ec.y - pc.y;
        var inFront = dir > 0 ? dx > -60 : dx < 60;
        if (inFront && Math.abs(dx) < R + ec.r.w / 2 && Math.abs(dy) < R * 0.8 + ec.r.h / 2){
            //적이 칼을 휘두르는 중 -> 칼끼리 부딪힘(CLASH)
            if ((e.gdState == 'slash' && e.gdStateT <= ENEMY_HIT_FRAME + 3) || (e.gdState == 'windup' && e.gdStateT > gdWindupFrames() - 16)){ gdClash(e); continue; }   //(잘 맞부딪치게) 적이 칼을 내리치기 직전(들어올린 끝 무렵)~베는 중에 휘두르면 칼끼리 부딪힘(체력 1칸 회복)
            var parry = (e.gdState == 'windup');   //들어올리기 시작할 때 미리 베면 PARRY(큰 피해)
            damageEnemy(e, parry ? dmg * 2 : dmg);
            burst(ec.x, ec.y, parry ? '255,240,160' : '160,230,255', parry ? 26 : 16);
            if (parry){ popText.push({ x: ec.x, y: ec.y - 30, text: 'PARRY!', t: 0, col: '#ffe9a0' }); gdSay('parry', '받아쳤다! 지금이다!', '막았어! 지금이야!', 25000); e.gdState = 'retreat'; e.gdStateT = 0; }
            else if (e.gdState == 'charge' || e.gdState == 'slash'){ e.gdState = 'retreat'; e.gdStateT = 0; }
        }
    }
    //검 최대: 검기(초승달 빛) 날리기
    if (gdSL() >= 3){
        var big = false;
        slashes.push({ x: pc.x, y: pc.y, dir: dir, R: big ? 100 : 70, t: 0, life: 40, wave: true, vx: dir * (big ? 30 : 22) });
    }
}

//적이 칼을 휘두를 때 칼이 닿는 프레임(이 전에 내가 휘두르면 칼끼리 부딪힘)
var ENEMY_HIT_FRAME = 7;
var clashFx = [];          //칼 부딪힘 번쩍임
var playerLunge = null;    //베기 때 앞으로 내딛기
var playerKnock = null;    //칼 부딪힘 때 살짝 밀려남

//칼끼리 부딪힘: 금속 소리 + 큰 불꽃 + 서로 튕겨남 (나는 피해 없음, 적은 약간 피해 후 물러남)
function gdClash(e){
    var healed = player_life < ini_player_life;   //칼끼리 부딪혀 깡! 하면 체력 1칸 회복 (최대 칸까지)
    gdSayClash(healed ? 'clashheal' : 'clash', healed ? 6000 : 15000);   //검 충돌 대사는 다른 대사·자막을 끊고 바로 (같은 대사는 6초/15초 안에 반복 안 함)
    var ec = enemyCenter(e), pc = playerCenter(); if (!ec) return;
    var mx = (ec.x + pc.x) / 2, my = (ec.y + pc.y) / 2 - 20;
    try { if (GDAudio.clang) GDAudio.clang(); } catch (err) {}
    burst(mx, my, '255,245,210', 34); burst(mx, my, '150,230,255', 18);
    clashFx.push({ x: mx, y: my, t: 0 });
    popText.push({ x: mx, y: my - 40, text: 'CLASH!', t: 0, col: '#ffffff' });
    if (healed){ player_life++; popText.push({ x: pc.x, y: pc.y - 70, text: '체력 +1', t: 0, col: '#ff6b7d' }); burst(pc.x, pc.y, '255,90,110', 16); }
    shakeUntil = gameTime + 10;
    camKick = Math.max(camKick, 0.1);
    damageEnemy(e, 2);
    e.gdState = 'retreat'; e.gdStateT = 0;
    if (e.enemyx != null) e.enemyx += (ec.x > pc.x ? 1 : -1) * 60;
    playerKnock = { vx: (pc.x < ec.x ? -1 : 1) * 12 };
}


//(검 막기 판정) 적 공격이 닿는 순간을 기준으로: 최근 PARRY_WIN 프레임(약 0.3초) 안에, 공격이 오는 쪽(적·칼날 쪽)으로 밀어서 벤 경우에만 칼끼리 부딪혀 막힘(체력 +1)
// 가만히 있거나, 반대쪽으로 벴거나, 너무 일찍 벤 것은 막히지 않음. win: 그 공격에서 인정하는 최대 시간(PARRY_WIN 보다 길게는 안 됨), e: 공격하는 적, x: 공격이 오는 곳(칼날 끝 등)
var PARRY_WIN = 16, lastSlashDir = 0;
function gdParryOK(win, e, x){
    if (typeof lastSlash === 'undefined' || lastSlash < 0 || !lastSlashDir) return false;
    var w = Math.min(win || PARRY_WIN, PARRY_WIN), dt = gameTime - lastSlash;
    if (dt < 0 || dt >= w) return false;
    if (x == null && e){ var ec = enemyCenter(e); if (ec) x = ec.x; }
    if (x == null) return true;
    var pc = playerCenter(), d = x - pc.x;
    if (Math.abs(d) < playerWidth * 0.35) return true;   //바로 앞(위)에서 오는 공격은 어느 쪽으로 베어도 막힘
    return (d > 0 ? 1 : -1) === lastSlashDir;
}
var SPARK_MAX = 320;   //불꽃 입자 상한 (보스전 연쇄 폭발 때 너무 쌓여 느려지지 않게)
function burst(x, y, rgb, n){
    if (sparks.length + n > SPARK_MAX) n = Math.max(Math.min(n, 4), SPARK_MAX - sparks.length);
    for (var i = 0; i < n; i++){
        var a = Math.random() * Math.PI * 2, sp = 4 + Math.random() * 10;
        sparks.push({ x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t: 0, life: 18 + Math.random() * 14, c: rgb });
    }
}

//화면 좌우로 밀기(스와이프) -> 근접 모드일 때 베기
function gdSwipe(dir){
    lastSwipeDir = dir;
    if (meleeActive) gdSlash(dir);
}

//적 위치/행동: 멀리 -> (가끔) 돌격 -> 검 들어올림(예고) -> 베기 -> 물러남
function gdEnemyPosition(e){
    if (e.enemy_type == 4){ gdJetUpdate(e); return 'handled'; }
    if (e.enemy_type == 9 || e.enemy_type == 13) return 'handled';                         //적 전함은 배경 단계(foeShipUpdate)에서 그림
    if (e.enemy_type == 10){ foeDroneUpdate(e); return 'handled'; }
    if (e.enemy_type == 11){ tankUpdate(e); return 'handled'; }
    if (e.enemy_type == 12){ miniDroneUpdate(e); return 'handled'; }
    if (e.enemy_type == 14){ factorySentinelUpdate(e); return 'handled'; }
    if (e.enemy_type == 5 || e.enemyy == null || e.enemyx == null) return;
    var W = theCanvas.clientWidth, H = theCanvas.clientHeight;
    var pc = playerCenter();
    if (!e.gdState){ e.gdState = 'far'; e.gdStateT = 0; }
    e.gdStateT++;
    if (e.gdState == 'far'){
        if (e.gdFarY == null || e.gdStateT % 400 == 1){
            e.gdFarY = H * (0.2 + Math.random() * 0.1);     //지평선 근처(멀리, 작게)
            e.gdFarX = W * (0.15 + Math.random() * 0.7);
        }
        e.enemyy += (e.gdFarY - e.enemyy) * 0.015;
        e.enemyx += (e.gdFarX - e.enemyx) * 0.008;
        //멀리서 사격 (레벨이 오를수록 자주, 보스는 더 자주)
        if (!e.gdNextFire) e.gdNextFire = gameTime + 120 + Math.random() * 120;
        if (gameTime >= e.gdNextFire && !foeShip && !gdFinalStage){   //(수송함 결전/최종 보스 중에는 일반 적은 쏘지 않음: 총알이 너무 많지 않게)
            gdEnemyFire(e);
            e.gdNextFire = gameTime + Math.max(55, 230 - gdLevel() * 28) * (e.enemy_type == 3 ? 0.6 : 1) + Math.random() * 70;   //초반엔 드물게
        }
        //돌격 시작 (한 번에 한 기만)
        //(쉽게) 분대장 보스는 멀리서 쏘다가 얼마 안 가 앞으로 다가와 공격함 (약 3초 뒤부터, 다른 돌격이 없을 때) -> 가까이 와서 잡기 쉬움
        if (e.enemy_type == 3 && e.enemy_collision_yn != 'Y' && e.gdStateT > 170 && gameTime > (e.gdBossNext || 0) && !enemy_array.some(function(o){ return o && (o.gdState == 'charge' || o.gdState == 'windup' || o.gdState == 'slash'); })){ nextCharge = Math.min(nextCharge, gameTime); e.gdBossNext = gameTime + 420; }
        if (gameTime > nextCharge && !enemy_array.some(function(o){ return o && (o.gdState == 'charge' || o.gdState == 'windup' || o.gdState == 'slash'); })){
            e.gdState = 'charge'; e.gdStateT = 0;
            e.gdSide = (e.enemyx + 20 < pc.x) ? -1 : 1;
            nextCharge = gameTime + Math.max(320, 900 - gdLevel() * 90) + Math.floor(Math.random() * 300);   //초반엔 돌격이 드묾
            try { alam_sound.currentTime = 0; alam_sound.play(); setTimeout(function(){ try { alam_sound.pause(); } catch (e2) {} }, 700); } catch (err) {}   //경고음은 짧게
        }
    } else if (e.gdState == 'charge'){
        //플레이어 옆으로 빠르게 다가옴(다가올수록 커지고 흔들림)
        var tx = pc.x + e.gdSide * 170 - 20, ty = pc.y - 120;
        e.enemyx += (tx - e.enemyx) * 0.05 + (Math.random() - 0.5) * 3;
        e.enemyy += (ty - e.enemyy) * 0.05;
        var ec = enemyCenter(e);
        if (ec && Math.hypot(ec.x - pc.x, ec.y - pc.y) < MELEE_RANGE){ e.gdState = 'windup'; e.gdStateT = 0; }
        if (e.gdStateT > 300){ e.gdState = 'retreat'; e.gdStateT = 0; }
    } else if (e.gdState == 'windup'){
        //검을 들어올리며 잠깐 멈춤 (이때 베면 PARRY)
        if (e.gdStateT > gdWindupFrames()){ e.gdState = 'slash'; e.gdStateT = 0; }
    } else if (e.gdState == 'slash'){
        //칼을 휘두르며 플레이어에게 돌진, ENEMY_HIT_FRAME 째에 칼이 닿음
        var ecs = enemyCenter(e);
        if (ecs && e.gdStateT <= ENEMY_HIT_FRAME){ e.enemyx += (pc.x - ecs.x) * 0.1; e.enemyy += (pc.y - 70 - ecs.y) * 0.07; }
        if (e.gdStateT <= ENEMY_HIT_FRAME && gdParryOK(14, e)){ gdClash(e); return; }   //(잘 맞부딪치게) 적 칼이 닿기 전까지 내가 조금 전(약 0.25초 안)에 휘둘렀으면 방향·거리와 상관없이 칼끼리 부딪힘 -> 피해 없음 + 체력 1칸 회복
        if (e.gdStateT == ENEMY_HIT_FRAME) enemySlashHit(e);
        if (e.gdStateT > 18){ e.gdState = 'retreat'; e.gdStateT = 0; }
    } else if (e.gdState == 'retreat'){
        e.enemyy += (H * 0.24 - e.enemyy) * 0.04;
        e.enemyx += (e.gdFarX - e.enemyx) * 0.02;
        if (e.gdStateT > 90){ e.gdState = 'far'; e.gdStateT = 0; }
    }
}

//적이 칼을 들어올린 뒤 베기까지 시간(초반엔 길어서 막기 쉬움)
function gdWindupFrames(){ return Math.max(36, 66 - gdLevel() * 5); }
//적의 베기가 플레이어에 닿았는지 (원래 게임의 피격 처리 사용)
function enemySlashHit(e){
    var ec = enemyCenter(e), pc = playerCenter();
    try { sword_sound.currentTime = 0; sword_sound.play(); } catch (err) {}
    if (!ec) return;
    //먼저 베지 못하면 피할 수 없음(회피 무적도 무시)
    var keepDash = dashInvulUntil; dashInvulUntil = 0;
    shakeUntil = gameTime + 12;
    var keepArr = e.weapponArray, keepIdx = e.weappon_index;
    e.weapponArray = [{ bx: pc.x, by: pc.y, bmx: pc.x - 5, bmy: pc.y - 5, bsize: 10, bspeed: 0, bdirection: 0 }];
    e.weappon_index = 0;
    try { e.player_collision(); } catch (err) {}
    e.weapponArray = keepArr; e.weappon_index = keepIdx;
    dashInvulUntil = keepDash;
    popText.push({ x: pc.x, y: pc.y - 60, text: '-ENERGY', t: 0, col: '#ff8080' });
}

//근접전 화면 효과: 경고, 적의 검, 내 베기, 불꽃
function meleeUpdate(){
    if (status != 2) return;
    var c = Context, pc = playerCenter(), W = theCanvas.clientWidth, H = theCanvas.clientHeight;
    //방향키 조작(예전 방식/PC): 근접전 중 좌우 방향키를 누르면 그 방향으로 베기
    if (!ONE_HAND && meleeActive){
        var kd = (isKeyCode == 37 || isKeyCode == 65) ? -1 : ((isKeyCode == 39 || isKeyCode == 68) ? 1 : 0);
        if (kd && kd != meleePrevKey) gdSlash(kd);
        meleePrevKey = kd;
    }
    meleeActive = false;
    var danger = 0;
    for (var i = 0; i < enemy_array.length; i++){
        var e = enemy_array[i], ec = enemyCenter(e); if (!ec || !e.gdState) continue;
        var d = Math.hypot(ec.x - pc.x, ec.y - pc.y);
        if ((e.gdState == 'charge' || e.gdState == 'windup' || e.gdState == 'slash') && d < MELEE_ALERT){
            meleeActive = true;
            if (gameTime - lastSlash > 30) lastSwipeDir = ec.x < pc.x ? -1 : 1;   //검이 다가오는 적 쪽을 향함
        }
        if (e.gdState == 'charge') danger = Math.max(danger, 0.5);
        if (e.gdState == 'windup') danger = 1;
        c.save();
        c.globalCompositeOperation = 'lighter';
        if (e.gdState == 'charge'){
            //돌격 경고: 붉은 고리 + !
            var pr = Math.max(2, ec.r.w * 0.8 + 10 * Math.sin(gameTime * 0.4));   //(버그 수정) 멀리 있는 작은 적은 반지름이 음수가 되어 그리기가 멈췄음
            c.strokeStyle = 'rgba(255,70,70,0.85)'; c.lineWidth = 3;
            c.beginPath(); c.arc(ec.x, ec.y, pr, 0, Math.PI * 2); c.stroke();
            c.globalCompositeOperation = 'source-over';
            c.fillStyle = '#ff5a5a'; c.font = 'bold 34px Arial'; c.textAlign = 'center';
            c.fillText('!', ec.x, ec.r.y - 12);
            //칼을 뽑아 들고 다가옴: 플레이어 쪽으로 낮게 겨눈 붉은 칼날
            var cdir = ec.x < pc.x ? 1 : -1, clen = ec.r.h * 1.1;
            c.save();
            c.globalCompositeOperation = 'lighter';
            c.translate(ec.x + cdir * ec.r.w * 0.3, ec.y + ec.r.h * 0.1);
            c.rotate(cdir * 1.1);
            c.lineCap = 'round';
            [[16, 'rgba(255,60,50,0.35)'], [7, 'rgba(255,120,100,0.9)'], [2.5, 'rgba(255,240,230,0.95)']].forEach(function(s){
                c.strokeStyle = s[1]; c.lineWidth = s[0];
                c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -clen); c.stroke();
            });
            c.restore();
        } else if (e.gdState == 'windup'){
            //검을 크게 뒤로 젖히며 힘을 모음(끝으로 갈수록 떨림 + 칼끝 번쩍)
            var k = Math.min(1, e.gdStateT / gdWindupFrames());
            var dir = ec.x < pc.x ? 1 : -1;
            var tremble = k > 0.6 ? (Math.random() - 0.5) * 0.12 * k : 0;
            c.translate(ec.x - dir * 10 * k, ec.y);
            c.rotate(-dir * (0.5 + k * 1.6) + tremble);
            var len = ec.r.h * (1.2 + 0.3 * k);
            [[22, 'rgba(255,50,40,' + (0.15 + 0.25 * k) + ')'], [10 + 8 * k, 'rgba(255,110,90,' + (0.5 + 0.4 * k) + ')'], [3, 'rgba(255,240,230,' + (0.4 + 0.6 * k) + ')']].forEach(function(s){
                c.strokeStyle = s[1]; c.lineWidth = s[0]; c.lineCap = 'round';
                c.beginPath(); c.moveTo(0, 0); c.lineTo(0, -len); c.stroke();
            });
            if (k > 0.75){   //휘두르기 직전 칼끝 번쩍(타이밍 신호)
                var gl = (k - 0.75) / 0.25 * 46;
                c.drawImage(bulletSprite('255,90,80'), -gl / 2, -len - gl / 2, gl, gl);
            }
        } else if (e.gdState == 'slash'){
            //적의 베기: 플레이어에게 돌진하며 크게 휘두르는 붉은 초승달 + 잔상 + 칼날
            var t2 = Math.min(1, e.gdStateT / 12), dir2 = ec.x < pc.x ? 1 : -1;
            var ease2 = 1 - Math.pow(1 - t2, 3);
            var rr2 = MELEE_RANGE * 0.85, st2 = dir2 > 0 ? -2.1 : Math.PI + 2.1, sw2 = dir2 > 0 ? 2.9 : -2.9;
            var head2 = st2 + sw2 * ease2, fade2 = 1 - Math.max(0, (e.gdStateT - 12) / 6);
            for (var gh2 = 0; gh2 < 4; gh2++){
                var hh = head2 - sw2 * 0.1 * gh2, ff = fade2 * (1 - gh2 * 0.23);
                [[40, 'rgba(255,40,40,' + (0.3 * ff) + ')'], [18, 'rgba(255,110,80,' + (0.85 * ff) + ')'], [6, 'rgba(255,240,220,' + ff + ')']].forEach(function(s){
                    c.strokeStyle = s[1]; c.lineWidth = s[0] * (1 - gh2 * 0.15);
                    c.beginPath();
                    if (dir2 > 0) c.arc(ec.x, ec.y, rr2, Math.max(st2, hh - 1.0), hh); else c.arc(ec.x, ec.y, rr2, hh, Math.min(st2, hh + 1.0));
                    c.stroke();
                });
            }
            //칼날
            c.strokeStyle = 'rgba(255,220,210,' + fade2 + ')'; c.lineWidth = 5;
            c.beginPath(); c.moveTo(ec.x + Math.cos(head2) * rr2 * 0.25, ec.y + Math.sin(head2) * rr2 * 0.25); c.lineTo(ec.x + Math.cos(head2) * rr2 * 1.05, ec.y + Math.sin(head2) * rr2 * 1.05); c.stroke();
        }
        c.restore();
    }

    //위험할 때 화면 가장자리 붉게
    if (danger > 0){
        var a = danger * (0.25 + 0.15 * Math.sin(gameTime * 0.3));
        var vg = c.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.7);
        vg.addColorStop(0, 'rgba(255,0,0,0)'); vg.addColorStop(1, 'rgba(255,30,30,' + a.toFixed(3) + ')');
        c.fillStyle = vg; c.fillRect(0, 0, W, H);
    }

    //칼 색: 기체 01 = 보라/하늘, 기체 02 = 진홍/분홍
    function swc(k){ return (FEM ? { out:'255,30,90', mid:'255,90,150', tip:'255,190,215', spark:'255,120,170', cross:'255,220,230' } : { out:'150,90,255', mid:'120,225,255', tip:'190,240,255', spark:'160,230,255', cross:'255,230,255' })[k]; }
    //내 검 자동 활성화 표시: 기체 옆에 빛나는 빔사벨 + 안내
    if (meleeActive){
        var side = lastSwipeDir, bx = pc.x + side * playerWidth * 0.42, by = pc.y;
        c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
        var bl = playerHeight * 0.9, flick = 0.85 + Math.random() * 0.15;
        [[22, 'rgba(' + swc('out') + ',0.35)'], [10, 'rgba(' + swc('mid') + ',0.8)'], [4, 'rgba(255,255,255,0.95)']].forEach(function(s){
            c.strokeStyle = s[1]; c.lineWidth = s[0] * flick;
            c.beginPath(); c.moveTo(bx, by); c.lineTo(bx + side * bl * 0.25, by - bl); c.stroke();
        });
        c.restore();
        c.save(); c.fillStyle = 'rgba(' + swc('tip') + ',0.95)'; c.font = 'bold 24px Arial'; c.textAlign = 'center';
        c.fillText(ls_VColor == 'yellow' ? '◀ 좌우로 밀어 베기 ▶' : '◀ SWIPE TO SLASH ▶', W / 2, H * 0.8);
        c.restore();
    }

    //내 베기 효과 (빛의 초승달 + 잔상 + 교차 베기)
    for (var s = slashes.length - 1; s >= 0; s--){
        var sl = slashes[s]; sl.t++;
        var p = sl.t / sl.life;
        c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
        if (sl.wave){
            //검기: 앞으로 날아가는 초승달
            sl.x += sl.vx;
            c.translate(sl.x, sl.y);
            [[34, 'rgba(' + swc('out') + ',' + (0.5 * (1 - p)) + ')'], [16, 'rgba(' + swc('mid') + ',' + (0.9 * (1 - p)) + ')'], [5, 'rgba(255,255,255,' + (1 - p) + ')']].forEach(function(st){
                c.strokeStyle = st[1]; c.lineWidth = st[0];
                c.beginPath(); c.arc(0, 0, 80, sl.dir > 0 ? -1 : Math.PI - 1 + 0.0, sl.dir > 0 ? 1 : Math.PI + 1); c.stroke();
            });
            for (var q = 0; q < enemy_array.length; q++){
                var en = enemy_array[q], ecc = enemyCenter(en); if (!ecc) continue;
                if (Math.abs(ecc.x - sl.x) < 90 + ecc.r.w / 2 && Math.abs(ecc.y - sl.y) < 120 + ecc.r.h / 2 && !sl['hit' + q]){
                    sl['hit' + q] = true; damageEnemy(en, 4); burst(ecc.x, ecc.y, swc('spark'), 12);
                }
            }
        } else {
            //기체를 따라가며, 머리 위 뒤쪽에서 아래 앞쪽까지 크게 휘두름(처음 빠르고 끝에 감속)
            var pcs = playerCenter(); sl.x = pcs.x; sl.y = pcs.y;
            var start = sl.dir > 0 ? -2.4 : Math.PI + 2.4, sweep = sl.dir > 0 ? 3.2 : -3.2;
            var sp2 = Math.min(1, p * 1.7), head = start + sweep * (1 - Math.pow(1 - sp2, 3));
            //칼날 + 칼끝 번쩍
            var bx0 = sl.x + Math.cos(head) * sl.R * 0.2, by0 = sl.y + Math.sin(head) * sl.R * 0.2;
            var bx1 = sl.x + Math.cos(head) * sl.R * 1.08, by1 = sl.y + Math.sin(head) * sl.R * 1.08;
            [[16, 'rgba(' + swc('out') + ',' + (0.45 * (1 - p)) + ')'], [7, 'rgba(' + swc('mid') + ',' + (0.95 * (1 - p)) + ')'], [2.5, 'rgba(255,255,255,' + (1 - p) + ')']].forEach(function(st){
                c.strokeStyle = st[1]; c.lineWidth = st[0];
                c.beginPath(); c.moveTo(bx0, by0); c.lineTo(bx1, by1); c.stroke();
            });
            if (p < 0.6){ var tg2 = 50 * (1 - p); c.drawImage(bulletSprite(swc('tip')), bx1 - tg2 / 2, by1 - tg2 / 2, tg2, tg2); }
            for (var ghost = 0; ghost < 4; ghost++){
                var gh = head - sweep * 0.12 * ghost;
                var fade = (1 - p) * (1 - ghost * 0.22);
                [[46, 'rgba(' + swc('out') + ',' + (0.35 * fade) + ')'], [22, 'rgba(' + swc('mid') + ',' + (0.85 * fade) + ')'], [7, 'rgba(255,255,255,' + fade + ')']].forEach(function(st){
                    c.strokeStyle = st[1]; c.lineWidth = st[0] * (1 - ghost * 0.15);
                    c.beginPath();
                    if (sl.dir > 0) c.arc(sl.x, sl.y, sl.R, Math.max(start, gh - 1.1), gh);
                    else c.arc(sl.x, sl.y, sl.R, gh, Math.min(start, gh + 1.1));
                    c.stroke();
                });
            }
            if (sl.cross && p > 0.3){   //Lv2+: 반대 방향 교차 베기
                var cp = (p - 0.3) / 0.7;
                c.strokeStyle = 'rgba(' + swc('cross') + ',' + (0.9 * (1 - cp)) + ')'; c.lineWidth = 12 * (1 - cp) + 2;
                c.beginPath(); c.arc(sl.x, sl.y, sl.R * 0.85, sl.dir > 0 ? 1.4 - cp * 2.4 : Math.PI - 1.4 + cp * 2.4 - 0.9, sl.dir > 0 ? 1.4 - cp * 2.4 + 0.9 : Math.PI - 1.4 + cp * 2.4); c.stroke();
            }
            if (sl.t <= 2){   //번쩍
                c.fillStyle = 'rgba(' + swc('tip') + ',0.18)'; c.fillRect(0, 0, W, H);
            }
        }
        c.restore();
        if (sl.t >= sl.life || (sl.wave && (sl.x < -150 || sl.x > W + 150))) slashes.splice(s, 1);
    }

    //칼 부딪힘 번쩍임: 하얀 십자 섬광 + 퍼지는 고리
    for (var cf = clashFx.length - 1; cf >= 0; cf--){
        var fx = clashFx[cf]; fx.t++;
        var fa2 = 1 - fx.t / 14;
        if (fa2 <= 0){ clashFx.splice(cf, 1); continue; }
        c.save(); c.globalCompositeOperation = 'lighter'; c.translate(fx.x, fx.y);
        c.drawImage(bulletSprite('255,250,230'), -90 * fa2, -90 * fa2, 180 * fa2, 180 * fa2);
        c.strokeStyle = 'rgba(255,255,255,' + fa2 + ')'; c.lineWidth = 4 * fa2 + 1;
        c.beginPath(); c.moveTo(-120 * (1 - fa2 * 0.3), 0); c.lineTo(120 * (1 - fa2 * 0.3), 0); c.moveTo(0, -70); c.lineTo(0, 70); c.stroke();
        c.strokeStyle = 'rgba(200,240,255,' + (0.8 * fa2) + ')'; c.lineWidth = 3;
        c.beginPath(); c.arc(0, 0, 30 + fx.t * 9, 0, Math.PI * 2); c.stroke();
        c.restore();
    }

    //불꽃 파편
    c.save(); c.globalCompositeOperation = 'lighter';
    for (var f = sparks.length - 1; f >= 0; f--){
        var sp = sparks[f]; sp.t++; sp.x += sp.vx; sp.y += sp.vy; sp.vx *= 0.92; sp.vy = sp.vy * 0.92 + 0.3;
        var fa = 1 - sp.t / sp.life;
        c.strokeStyle = 'rgba(' + sp.c + ',' + fa.toFixed(3) + ')'; c.lineWidth = 3 * fa + 1;
        c.beginPath(); c.moveTo(sp.x, sp.y); c.lineTo(sp.x - sp.vx * 2, sp.y - sp.vy * 2); c.stroke();
        if (sp.t >= sp.life) sparks.splice(f, 1);
    }
    c.restore();

    //짧은 문구 (PARRY! 등)
    for (var m = popText.length - 1; m >= 0; m--){
        var pt = popText[m]; pt.t++;
        c.save(); c.globalAlpha = Math.max(0, 1 - pt.t / 45);
        c.fillStyle = pt.col; c.strokeStyle = 'rgba(0,0,0,0.6)'; c.lineWidth = 4; c.font = 'bold 34px Arial'; c.textAlign = 'center';
        c.strokeText(pt.text, pt.x, pt.y - pt.t); c.fillText(pt.text, pt.x, pt.y - pt.t);
        c.restore();
        if (pt.t > 45) popText.splice(m, 1);
    }

    //맞았을 때 화면 흔들림
    var wrap = document.getElementById('can_div');
    if (wrap){
        if (gameTime < shakeUntil){
            var sx = (Math.random() - 0.5) * 10, sy = (Math.random() - 0.5) * 10;
            wrap.style.transform = 'translate(' + sx + 'px,' + sy + 'px) scale(' + view_scale + ')';
        } else if (wrap.style.transform.indexOf('translate') >= 0){
            wrap.style.transform = 'scale(' + view_scale + ')';
        }
    }
}

//////////////////조준점(관역): 기본은 도로 끝(소실점), 끄는 방향으로 이동, 손을 떼면 다시 가운데로
var aimX = null, aimY = null, aimLock = false, aimSpin = 0, aimKick = 0, aimTgt = null;   //aimTgt: 누른 채 잡은(잠근) 적
function aimHome(){ return { x: theCanvas.clientWidth / 2 + cityEnd_x, y: theCanvas.clientHeight / 4 + cityEnd_y }; }
function aimHeld(){ return (ONE_HAND || joy.mouse) ? !!joy.active : !!gdSpaceHeld; }   //손가락(마우스)을 누르고 있는지 / PC 키보드는 스페이스
function aimTgtAlive(t){ if (!t || enemy_array.indexOf(t) < 0) return null; try { var ec = enemyCenter(t); return ec && isFinite(ec.x) && isFinite(ec.y) ? ec : null; } catch (err){ return null; } }
function updateAim(){
    var home = aimHome();
    if (aimX == null){ aimX = home.x; aimY = home.y; }
    //(전 스테이지 공통) 손을 떼면 조준은 도로 끝(먼 곳)으로. 누른 채로 조준점이 적에 한 번 잡히면(빨간 LOCK) 손을 뗄 때까지 그 적을 계속 따라감
    var held = aimHeld();
    if (!held) aimTgt = null;
    var tc = held ? aimTgtAlive(aimTgt) : null;
    if (held && aimTgt && !tc) aimTgt = null;   //잡은 적이 사라지면 잠금 풀림 (누르고 있으면 다시 잡을 수 있음)
    var vx = 0, vy = 0;
    if (ONE_HAND || joy.mouse){   //(PC 마우스도) 누르고 있는 동안만 끄는 방향으로, 떼면 먼 곳(가운데)으로
        if (joy.active){
            var dx = joy.x - joy.bx, dy = joy.y - joy.by, d = Math.sqrt(dx * dx + dy * dy);
            if (d >= JOY_DEAD){ vx = dx / d; vy = dy / d; }
        }
    } else {
        //(PC 키보드) 스페이스키를 누르고 있는 동안만 움직이는 방향으로, 떼면 휴대폰처럼 먼 곳(가운데)으로 돌아감
        var moving = (pmovex != 0 || pmovey != 0) && isKeyCode != "81" && isKeyCode != null && gdSpaceHeld;
        if (moving && DIR_VEC[wayBefore]){ vx = DIR_VEC[wayBefore][0]; vy = DIR_VEC[wayBefore][1]; }
    }
    if (tc){
        aimX += (tc.x - aimX) * 0.45; aimY += (tc.y - aimY) * 0.45;   //잠긴 적을 따라감
    } else if (vx != 0 || vy != 0){
        aimX += vx * 11; aimY += vy * 11;                   //끄는 방향으로 이동
    } else {
        aimX += (home.x - aimX) * 0.12; aimY += (home.y - aimY) * 0.12;   //손을 떼면 가운데로 복귀
    }
    var W = theCanvas.clientWidth, H = theCanvas.clientHeight;
    if (!tc){ aimX = Math.max(30, Math.min(W - 30, aimX)); aimY = Math.max(40, Math.min(H * 0.78, aimY)); }
    //예전 코드가 쓰는 조준 변수도 맞춰줌
    xxAim = aimX - W / 2; yyAim = aimY - H / 4;
    //조준점 아래 적이 있으면 LOCK (누르고 있으면 그 적에 잠금)
    aimLock = !!tc;
    //조준점 근처 적 중에서 고름: 보스(체력 많은 적)를 먼저, 그다음 조준점 가운데에 가까운 적 (작은 잡몹·탄 같은 것에 먼저 잡히던 문제)
    if (!tc){ var pick = null, ps = 1e9;
        for (var i = 0; i < enemy_array.length; i++){
            var q = enemy_array[i], r = enemyRect(q); if (!r || q.enemy_collision_yn == 'Y') continue;
            if (aimX > r.x - 20 && aimX < r.x + r.w + 20 && aimY > r.y - 20 && aimY < r.y + r.h + 20){
                var dx = r.x + r.w / 2 - aimX, dy = r.y + r.h / 2 - aimY, sc = Math.sqrt(dx * dx + dy * dy) - ((q.enemy_type == 3 || (q.ini_enemy_life || q.enemy_life || 0) >= 40) ? 2000 : 0) - Math.min(r.w * r.h, 20000) * 0.01;
                if (sc < ps){ ps = sc; pick = q; }
            }
        }
        if (pick){ aimLock = true; if (held && aimTgtAlive(pick)){ aimTgt = pick; if (typeof gdStory !== 'undefined'){ if (!gdStory.lockTip) gdStory.lockTip = 1; gdStory.lockNew = { q: pick, at: Date.now() }; } } }   //처음 잠그면 안내 한 번 / 초반엔 가끔 "자동 타겟 LOCK ON!"
    }
}
function drawReticle(){
    if (status != 2 || aimX == null) return;
    var c = Context, R = 34 + aimKick * 8, col = aimLock ? '255,90,90' : '120,230,255';
    aimSpin += aimLock ? 0.09 : 0.03;
    aimKick *= 0.8;
    c.save();
    c.translate(aimX, aimY);
    c.globalCompositeOperation = 'lighter';
    c.lineCap = 'round';
    //바깥 회전 고리 (4조각)
    c.strokeStyle = 'rgba(' + col + ',0.9)'; c.lineWidth = 3;
    for (var k = 0; k < 4; k++){ c.beginPath(); c.arc(0, 0, R, aimSpin + k * Math.PI / 2 + 0.25, aimSpin + k * Math.PI / 2 + 1.3); c.stroke(); }
    //안쪽 얇은 원 + 눈금
    c.lineWidth = 1.5; c.strokeStyle = 'rgba(' + col + ',0.6)';
    c.beginPath(); c.arc(0, 0, R * 0.55, 0, Math.PI * 2); c.stroke();
    c.lineWidth = 2.5; c.strokeStyle = 'rgba(' + col + ',0.95)';
    c.beginPath();
    c.moveTo(-R - 10, 0); c.lineTo(-R * 0.62, 0); c.moveTo(R + 10, 0); c.lineTo(R * 0.62, 0);
    c.moveTo(0, -R - 10); c.lineTo(0, -R * 0.62); c.moveTo(0, R + 10); c.lineTo(0, R * 0.62);
    c.stroke();
    //가운데 점
    var g = c.createRadialGradient(0, 0, 0, 0, 0, 9);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(1, 'rgba(' + col + ',0)');
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, 9, 0, Math.PI * 2); c.fill();
    //LOCK 표시
    if (aimLock){
        var b = R + 16, s = 12;
        c.strokeStyle = 'rgba(255,90,90,0.95)'; c.lineWidth = 3;
        [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(function(q){
            c.beginPath(); c.moveTo(q[0] * b, q[1] * (b - s)); c.lineTo(q[0] * b, q[1] * b); c.lineTo(q[0] * (b - s), q[1] * b); c.stroke();
        });
        c.globalCompositeOperation = 'source-over';
        c.fillStyle = 'rgba(255,120,120,0.95)'; c.font = 'bold 18px Arial'; c.textAlign = 'center';
        c.fillText('LOCK', 0, -b - 8);
    }
    c.restore();
}
//적이 화면에 그려지는 영역(대략)
function enemyRect(e){
    if (e && (e.enemy_type == 4 || e.enemy_type >= 9)) return (e.gdRect && e.enemyy != null) ? e.gdRect : null;   //뒤 비행기/적 전함/드론/탱크
    if (!e || e.enemyx == null || e.enemyy == null || e.enemy_collision_yn == 'Y') return null;
    var s = Math.max(1, (e.Edistance || 5) / 5);
    var w = Math.max(e.enemyw || 40, (e.enemyw || 40) * s), h = Math.max(e.enemyh || 50, (e.enemyh || 50) * s);
    //거리감 배율만큼 가운데 기준으로 키움(그려진 크기와 맞춤)
    var x0 = e.enemyx - 40, y0 = e.enemyy;
    var bw = (e.gdDrawW && e.gdBaseW) ? e.gdBaseW : w, bh = (e.gdDrawH && e.gdBaseH) ? e.gdBaseH : h;
    var ds = gdEnemyDrawSize(e, bw, bh);
    return { x: x0 + bw / 2 - ds.dw / 2, y: y0 + bh / 2 - ds.dh / 2, w: ds.dw, h: ds.dh };
}

//////////////////레일건 총알: 조준점 가운데로 날아가는 빛나는 탄 (여러 발 동시에)
var railShots = [];
var lastRailShot = -99;
function spawnRail(){
    if (gameTime - lastRailShot < 4) return;
    lastRailShot = gameTime;
    aimKick = 1;
    var sx = playerX + playerWidth * 0.67, sy = playerY + playerHeight * 0.0;   //오른쪽 어깨 총구
    var spread = gdPL() >= 4 ? [-1, 0, 1] : (gdPL() >= 2 ? [-0.5, 0.5] : [0]);
    spread.forEach(function(o){
        railShots.push({ x: sx + o * 14, y: sy, tx: aimX + o * 5, ty: aimY + o * 2, sx: sx, sy: sy, life: 0 });
    });
}
function railUpdate(){
    //다른 경로(공격 버튼, 키보드)로 발사 명령이 오면 레일건 탄으로 바꿔서 발사
    if (laser_yn == 'Y'){ spawnRail(); laser_yn = 'N'; }
    var speed = 20 * (1 + 0.22 * gdPL());
    var c = Context;
    c.save();
    c.globalCompositeOperation = 'lighter';
    for (var i = railShots.length - 1; i >= 0; i--){
        var b = railShots[i];
        var dx = b.tx - b.x, dy = b.ty - b.y, d = Math.sqrt(dx * dx + dy * dy);
        var px = b.x, py = b.y;
        if (d <= speed){ b.x = b.tx; b.y = b.ty; } else { b.x += dx / d * speed; b.y += dy / d * speed; }
        b.life++;
        //멀어질수록(조준점 쪽으로 갈수록) 작아져서 원근감
        var total = Math.max(1, Math.sqrt((b.tx - b.sx) * (b.tx - b.sx) + (b.ty - b.sy) * (b.ty - b.sy)));
        var prog = 1 - Math.min(1, d / total);
        var size = (22 + gdPL() * 3) * (1 - prog * 0.6);
        //꼬리 빛줄기
        var tx0 = px - dx / d * size * 2.5, ty0 = py - dy / d * size * 2.5;   //(최적화) 그라데이션 대신 두 줄
        c.lineCap = 'round';
        c.strokeStyle = 'rgba(' + wcol('rail') + ',0.35)'; c.lineWidth = size * 0.45;
        c.beginPath(); c.moveTo(tx0, ty0); c.lineTo(b.x, b.y); c.stroke();
        c.strokeStyle = 'rgba(' + wcol('railCore') + ',0.9)'; c.lineWidth = size * 0.2;
        c.beginPath(); c.moveTo((tx0 + b.x) / 2, (ty0 + b.y) / 2); c.lineTo(b.x, b.y); c.stroke();
        //머리(밝은 구슬)
        c.drawImage(FEM ? bulletSprite(wcol('rail')) : laser01, b.x - size, b.y - size, size * 2, size * 2);
        //맞았는지 확인 -> 원래 게임의 피격 처리(점수/폭발/에너지) 그대로 사용
        var hit = false;
        if (hitEnemyMissiles(b.x, b.y, size * 0.6)) hit = true;   //적 미사일 요격
        for (var k = 0; k < enemy_array.length && !hit; k++){
            var e = enemy_array[k], r = enemyRect(e); if (!r) continue;
            if (b.x > r.x && b.x < r.x + r.w && b.y > r.y && b.y < r.y + r.h){
                //맞은 적에게 피해 (파워 Lv3부터 추가 피해, 뒤 비행기도 포함)
                damageEnemy(e, 1 + (gdPL() >= 3 ? 0.5 * (gdPL() - 2) : 0)); gdShieldEndFx(b.x, b.y, 1);
                hit = true;
            }
        }
        if (!hit){ var shR = gdShieldSeg(px, py, b.x, b.y, [b.sx, b.sy, b.tx, b.ty]); if (shR){ b.x = shR.x; b.y = shR.y; if (shR.r.fx) try { shR.r.fx(shR.x, shR.y, 1); } catch (e) {} hit = true; } }   //장갑 표면에 부딪혀 멈춤 (뒤로 빠져나가지 않게)
        if (hit || (b.x == b.tx && b.y == b.ty) || b.life > 120){
            if (!hit && b.x == b.tx && b.y == b.ty){ c.drawImage(FEM ? bulletSprite(wcol('rail')) : laser01, b.x - size * 1.4, b.y - size * 1.4, size * 2.8, size * 2.8); }  //조준점 도착 섬광
            railShots.splice(i, 1);
        }
    }
    c.restore();
}

//////////////////2~5번 무기 (새 시스템): 드론 레이저 / 폭열탄 / 이온포 / 미사일 + 적 미사일 요격
//원근: 화면 위쪽(멀리)일수록 작게
function depthScale(y){ var H = theCanvas.clientHeight; return 0.3 + 0.7 * Math.max(0, Math.min(1, (y - H * 0.15) / (H * 0.65))); }
//점과 선분 사이 거리
function segDist(px, py, x0, y0, x1, y1){
    var dx = x1 - x0, dy = y1 - y0, L = dx * dx + dy * dy, t = L ? ((px - x0) * dx + (py - y0) * dy) / L : 0;
    t = Math.max(0, Math.min(1, t));
    var qx = x0 + dx * t - px, qy = y0 + dy * t - py;
    return Math.sqrt(qx * qx + qy * qy);
}
//적 미사일(유도탄) 터뜨리기: 원 안 / 선 위
function shootDownMissile(b, i){
    gdSay('intercept', '미사일 요격!', '미사일 요격 성공!', 30000);
    eBullets.splice(i, 1);
    burst(b.x, b.y, '255,170,60', 14);
    clashFx.push({ x: b.x, y: b.y, t: 6 });
    popText.push({ x: b.x, y: b.y - 20, text: '+50', t: 0, col: '#ffd27a' });
    gameScore = parseInt(gameScore) + 50;   //요격 보너스
    try { crash01_sound.currentTime = 0; crash01_sound.play(); } catch (e) {}
}
function hitEnemyMissiles(x, y, r){
    var n = 0;
    for (var i = eBullets.length - 1; i >= 0; i--){
        var b = eBullets[i]; if (b.kind != 'homing' && b.kind != 'rocket') continue;
        var s =(b._size || 10) * (b.hk || 1), dx = b.x - x, dy = b.y - y;
        if (dx * dx + dy * dy < (r + s) * (r + s)){ shootDownMissile(b, i); n++; }
    }
    return n;
}
function hitEnemyMissilesLine(x0, y0, x1, y1, w){
    for (var i = eBullets.length - 1; i >= 0; i--){
        var b = eBullets[i]; if (b.kind != 'homing' && b.kind != 'rocket') continue;
        if (segDist(b.x, b.y, x0, y0, x1, y1) < w + (b._size || 10) * (b.hk || 1)) shootDownMissile(b, i);
    }
}
//선 위의 적에게 피해
//막는 면(장갑): 피해는 안 받지만 총알·빔이 표면에 부딪혀 멈추는 영역 (예: 스테이지 6 잠수함 몸통). 각 스테이지가 매 프레임 window.gdShields = [{x,y,w,h,t:gameTime,fx:function(x,y)}] 로 알려 줌
function gdShieldList(){ var S = window.gdShields; if (!S || !S.length) return null; var out = S.filter(function(r){ return r && r.t >= gameTime - 2; }); return out.length ? out : null; }
//hole: 맞는 곳(예: 관제탑). 탄이 그쪽을 향해 가면 막지 않음 (원근상 몸통 앞을 지나 관제탑에 닿으므로). aim = [x0,y0,x1,y1] 탄이 가는 전체 경로
function gdShieldAimsHole(r, aim){ return r.hole && aim && gdSegRectHit(aim[0], aim[1], aim[2], aim[3], r.hole, 10); }
function gdShieldHit(x, y, vx, vy){
    var S = gdShieldList(); if (!S) return false;
    for (var i = 0; i < S.length; i++){ var r = S[i]; if (x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h){ if (vx != null && gdShieldAimsHole(r, [x, y, x + vx * 90, y + vy * 90])) continue; if (r.fx) try { r.fx(x, y); } catch (e) {} return true; } }
    return false;
}
function gdShieldEndFx(x, y, k){ var S = gdShieldList(); if (!S) return; for (var i = 0; i < S.length; i++){ var r = S[i], h = r.hole, p = 24; var inR = x > r.x && x < r.x + r.w && y > r.y && y < r.y + r.h, inH = h && x > h.x - p && x < h.x + h.w + p && y > h.y - p && y < h.y + h.h + p; if ((inR || inH) && r.fx){ try { r.fx(x, y, k); } catch (e) {} return; } } }   //탄이 끝난 자리가 그 적(관제탑 포함) 위면 맞은 효과
function gdShieldSeg(x0, y0, x1, y1, aim){   //선이 막는 면에 처음 닿는 곳 {x,y,t,r} (없으면 null)
    var S = gdShieldList(); if (!S) return null; var best = null;
    for (var i = 0; i < S.length; i++){ if (gdShieldAimsHole(S[i], aim || [x0, y0, x1, y1])) continue; var h = gdSegRectHit(x0, y0, x1, y1, S[i], 0); if (h && (!best || h.t0 < best.t)){ best = { x: x0 + (x1 - x0) * h.t0, y: y0 + (y1 - y0) * h.t0, t: h.t0, r: S[i] }; } }
    return best;
}
function damageEnemiesLine(x0, y0, x1, y1, w, dmg){
    var hit = 0;
    for (var k = 0; k < enemy_array.length; k++){
        var e = enemy_array[k], c = enemyCenter(e); if (!c) continue;
        if (segDist(c.x, c.y, x0, y0, x1, y1) < w + Math.min(c.r.w, c.r.h) * 0.45){ damageEnemy(e, dmg); burst(c.x, c.y, '160,255,170', 6); hit++; }
    }
    return hit;
}
//어깨 위치 (drawWeaponGear 와 같은 기준)
function shoulderPos(side){
    var w = playerWidth, h = playerHeight;
    var shift = (playerImage == player_360 || playerImage == player_45) ? 0.03 : ((playerImage == player_180 || playerImage == player_135) ? -0.03 : 0);
    return { x: playerX + w * ((side < 0 ? 0.33 : 0.67) + shift), y: playerY + h * 0.22 - h * 0.1 };
}

var lastWeaponFire = -99;
//폭열탄 발사 간격: 파워가 오를수록 조금씩 짧아짐 (파워 0 = 140프레임 약 2.4초 -> Lv10 = 80프레임 약 1.4초)
//폭열탄 발사 간격: 파워 칸이 오를수록 짧아짐, 4칸부터 더 짧게 (0칸 140프레임 약 2.8초 -> 5칸 82프레임 약 1.6초)
function gdBombGap(){ return Math.round(AUTO_FIRE_GAP[3] - gdPL() * 8 - Math.max(0, gdPL() - 3) * 9); }
function gdFireWeapon(sk, tx, ty){
    if (status != 2) return;
    if (gameTime - lastWeaponFire < Math.max(6, sk == 3 ? gdBombGap() : (AUTO_FIRE_GAP[sk] || 20) * 0.5)) return;   //폭열탄은 버튼으로 쏴도 간격 그대로(파워에 따라 조금씩 짧아짐)
    lastWeaponFire = gameTime;
    aimKick = 1;
    if (sk == 2) fireDroneLasers(tx, ty);
    else if (sk == 3) fireBomb(tx, ty);
    else if (sk == 4) fireIon(tx, ty);
    else if (sk == 5) fireMissiles(tx, ty);
}

//---- 2. 레이저: 기체 둘레 드론 4기가 엄호하며 조준점 쪽 4방향(약간씩 랜덤)으로 초록 레이저 ----
var droneBeams = [], droneShow = 0;
//드론 수: 파워 0 = 1대 -> Lv3 2대 -> Lv6 3대 -> Lv9 4대 (드론 수만큼 레이저가 나감)
function droneCount(){ var p = gdPL(); return p >= 4 ? 5 : (p >= 3 ? 3 : (p >= 2 ? 2 : 1)); }   //드론(레이저) 수: 0~1칸 1개, 2칸 2개, 3칸 3개, 4~5칸 5개
function dronePos(i){
    var pc = playerCenter(), a = gameTime * 0.035 + i * Math.PI * 2 / droneCount();   //드론 수에 맞춰 고르게 둘러쌈
    return { x: pc.x + Math.cos(a) * playerWidth * 0.62, y: pc.y - playerHeight * 0.12 + Math.sin(a) * playerHeight * 0.26 + Math.sin(gameTime * 0.1 + i) * 4, a: a };
}
function fireDroneLasers(tx, ty){
    try { laser_sound.currentTime = 0; laser_sound.play(); } catch (e) {}
    var spreadX = 18 + Math.random() * 14, spreadY = 9 + Math.random() * 8;   //조준점 쪽으로 초점이 모이게 (살짝만 벌어짐)
    var pc = playerCenter();
    for (var i = 0, dn = droneCount(); i < dn; i++){
        var dp = dronePos(i), ox = dp.x < pc.x ? -1 : 1, oy = dp.y < pc.y - playerHeight * 0.12 ? -1 : 1;   //드론이 있는 쪽으로 벌어지게 (빔이 엇갈리지 않음)
        var offs = [[0, 0], [0, 0], [0, 0], [0, 0]]; offs[i] = [ox, oy];
        var ex = tx + offs[i][0] * spreadX * (0.5 + Math.random() * 0.7) + (Math.random() - 0.5) * 10;
        var ey = ty + offs[i][1] * spreadY * (0.5 + Math.random() * 0.7) + (Math.random() - 0.5) * 6;
        droneBeams.push({ d: i, x1: ex, y1: ey, t: -i * 2, life: 12, dmg: 0.8 + gdPL() * 0.15 });
    }
}
function droneUpdate(c){
    droneShow += (skill == 2 ? 0.08 : -0.08); droneShow = Math.max(0, Math.min(1, droneShow));
    if (droneShow <= 0 && !droneBeams.length) return;
    //드론 그리기
    if (droneShow > 0 && playerImage != noneImage && playerImage != explosionImage01){
        for (var i = 0, dn2 = droneCount(); i < dn2; i++){
            var p = dronePos(i), s = playerWidth * 0.075 * (0.7 + 0.3 * droneShow);
            c.save(); c.translate(p.x, p.y); c.globalAlpha = droneShow;
            c.fillStyle = '#26303d'; c.strokeStyle = 'rgba(' + wcol('drone') + ',0.9)'; c.lineWidth = 1.5;
            c.beginPath();
            for (var k = 0; k < 6; k++){ var a = k * Math.PI / 3 + gameTime * 0.05; c[k ? 'lineTo' : 'moveTo'](Math.cos(a) * s, Math.sin(a) * s * 0.7); }
            c.closePath(); c.fill(); c.stroke();
            c.fillStyle = '#3c4858'; c.fillRect(-s * 1.6, -s * 0.15, s * 3.2, s * 0.3);   //작은 날개
            c.globalCompositeOperation = 'lighter';
            c.drawImage(bulletSprite(wcol('laser')), -s * 1.1, -s * 1.1, s * 2.2, s * 2.2);
            c.drawImage(bulletSprite('120,200,255'), -s * 0.5, s * 0.4, s, s * 1.4);      //아래 추진 불빛
            c.restore();
        }
    }
    //레이저 빔
    c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    for (var j = droneBeams.length - 1; j >= 0; j--){
        var bm = droneBeams[j]; bm.t++;
        if (bm.t < 0) continue;
        if (bm.t > bm.life){ droneBeams.splice(j, 1); continue; }
        var dp = dronePos(bm.d), x0 = dp.x, y0 = dp.y;
        var bw = 10;
        if (bm.t == 1){
            var shL = gdShieldSeg(x0, y0, bm.x1, bm.y1);   //장갑 표면에서 빔이 멈춤 (뒤로 통과해 보이지 않게)
            if (shL){ var tgtH = null; for (var se2 = 0; se2 < enemy_array.length; se2++){ var sr2 = enemyRect(enemy_array[se2]); if (!sr2) continue; var hh2 = gdSegRectHit(x0, y0, bm.x1, bm.y1, sr2, bw); if (hh2 && (!tgtH || hh2.t < tgtH.t)) tgtH = hh2; }
                if (!tgtH || shL.t < tgtH.t){ bm.x1 = shL.x; bm.y1 = shL.y; if (shL.r.fx) try { shL.r.fx(shL.x, shL.y, 1); } catch (e) {} shL = 1; } else shL = null; }
            if (shL !== 1) gdShieldEndFx(bm.x1, bm.y1, 1);   //관제탑 등 맞는 곳에 꽂힌 자리도 섬광·불꽃·소리
            damageEnemiesLine(x0, y0, bm.x1, bm.y1, bw, bm.dmg);
            hitEnemyMissilesLine(x0, y0, bm.x1, bm.y1, bw);
        }
        //파워(에너지 캡슐)에 따라 굵기/밝기: 처음엔 가는 선, 먹을수록 굵고 강하게 (Lv10 = 예전 최대보다 약 1.6배 굵게)
        var pw = 0.5 + 0.1 * gdPL();   //(잘 보이게) 처음에도 너무 가늘지 않게 (예전 0.22 + 0.156 * 파워: 최대 굵기는 같음)
        var f = 1 - bm.t / bm.life, wd = (2 + 8 * depthScale(y0)) * (0.4 + f) * pw;
        c.strokeStyle = 'rgba(' + wcol('laserOut') + ',' + Math.min(0.6, 0.35 * f * pw) + ')'; c.lineWidth = wd * 2.4;
        c.beginPath(); c.moveTo(x0, y0); c.lineTo(bm.x1, bm.y1); c.stroke();
        c.strokeStyle = 'rgba(' + wcol('laserMid') + ',' + (0.8 * f) + ')'; c.lineWidth = wd;
        c.beginPath(); c.moveTo(x0, y0); c.lineTo(bm.x1, bm.y1); c.stroke();
        c.strokeStyle = 'rgba(' + wcol('laserCore') + ',' + f + ')'; c.lineWidth = wd * 0.35;
        c.beginPath(); c.moveTo(x0, y0); c.lineTo(bm.x1, bm.y1); c.stroke();
        var es = (14 + 20 * f) * (0.35 + 0.65 * pw);
        c.drawImage(bulletSprite(wcol('laser')), bm.x1 - es, bm.y1 - es, es * 2, es * 2);
        c.drawImage(bulletSprite(wcol('laser')), x0 - es * 0.6, y0 - es * 0.6, es * 1.2, es * 1.2);
    }
    c.restore();
}

//---- 3. 폭열탄: 조준점으로 날아가 맞은 적에 달라붙고, 몇 초 뒤 그 자리에서 폭발 ----
var bombs = [], blasts = [];
var BOMB_FUSE = 80;   //약 2.7초 뒤 폭발
function fireBomb(tx, ty){
    try { timmer_sound.currentTime = 0.8; timmer_sound.play(); } catch (e) {}
    var sx = playerX + playerWidth * 0.5, sy = playerY + playerHeight * 0.3;
    bombs.push({ x: sx, y: sy, sx: sx, sy: sy, tx: tx, ty: ty, t: 0, stuck: null, ox: 0, oy: 0, fuse: -1, tg: (aimLock && aimTgt) ? aimTgt : null });   //tg: 쏠 때 잠긴 적이 있으면 그 적을 끝까지 따라가 달라붙음
}
function bombExplode(b){
    var R = (200 + gdPL() * 30 + Math.max(0, gdPL() - 3) * 30) * depthScale(b.y) + 60;   //폭발 범위: 더 넓게, 4칸부터 더 넓어짐 (0칸 200 -> 5칸 410, 예전 5칸 300)
    blasts.push({ x: b.x, y: b.y, R: R, t: 0 });
    burst(b.x, b.y, '255,140,50', 30); burst(b.x, b.y, '255,230,150', 16);
    try { explosion_sound.currentTime = 0; explosion_sound.play(); } catch (e) {}
    shakeUntil = Math.max(shakeUntil, gameTime + 10); camKick = Math.max(camKick, 0.08);
    for (var k = 0; k < enemy_array.length; k++){
        var e = enemy_array[k], c = enemyCenter(e); if (!c) continue;
        var dx = c.x - b.x, dy = c.y - b.y;
        if (Math.sqrt(dx * dx + dy * dy) < R + c.r.w * 0.3) damageEnemy(e, (b.stuck === e ? 30 : 17) + gdPL() * 3.6);   //(화력 강화) 예전 18/10 + 파워*2.4
    }
    hitEnemyMissiles(b.x, b.y, R);
    //폭발 범위 안의 적 총알도 모두 지움 (작은 불꽃만 남기고 사라짐)
    for (var j = eBullets.length - 1; j >= 0; j--){
        var eb = eBullets[j], ex = eb.x - b.x, ey = eb.y - b.y;
        if (ex * ex + ey * ey < R * R){ if (j % 3 == 0) burst(eb.x, eb.y, '255,200,120', 3); eBullets.splice(j, 1); }
    }
}
function bombUpdate(c){
    for (var i = bombs.length - 1; i >= 0; i--){
        var b = bombs[i]; b.t++;
        if (b.fuse < 0){
            //날아가는 중: 살짝 위로 휘는 포물선으로 조준점까지
            if (b.tg){ var gc = aimTgtAlive(b.tg); if (gc){ b.tx = gc.x; b.ty = gc.y; } else b.tg = null; }   //잠긴 적을 따라감
            var k = Math.min(1, b.t / 26);
            b.x = b.sx + (b.tx - b.sx) * k; b.y = b.sy + (b.ty - b.sy) * k - Math.sin(k * Math.PI) * 60;
            for (var q = 0; q < enemy_array.length; q++){
                var e = enemy_array[q], r = enemyRect(e); if (!r) continue;
                if (!b.tg) { if (b.x > r.x && b.x < r.x + r.w && b.y > r.y && b.y < r.y + r.h){ b.fuse = 1; break; } continue; }   /*(잠금 없이 쏘면) 부딪힌 자리에서 바로 폭발*/
                if (b.tg === e && b.x > r.x && b.x < r.x + r.w && b.y > r.y && b.y < r.y + r.h){
                    b.stuck = e; b.ox = (b.x - r.x) / r.w; b.oy = (b.y - r.y) / r.h; b.fuse = BOMB_FUSE;
                    burst(b.x, b.y, '255,90,60', 8);
                    popText.push({ x: b.x, y: b.y - 30, text: 'LOCK', t: 0, col: '#ff8a6a' });
                    gdSay('lock', '폭열탄 부착! 곧 터진다!', '붙었어! 곧 터진다!', 30000);
                    break;
                }
            }
            if (b.fuse < 0 && k >= 1 && b.tg){ var tr = enemyRect(b.tg); if (tr){ b.stuck = b.tg; b.ox = Math.max(0, Math.min(1, (b.x - tr.x) / tr.w)); b.oy = Math.max(0, Math.min(1, (b.y - tr.y) / tr.h)); b.fuse = BOMB_FUSE; burst(b.x, b.y, "255,90,60", 8); popText.push({ x: b.x, y: b.y - 30, text: "LOCK", t: 0, col: "#ff8a6a" }); } }   //잠긴 적에는 꼭 달라붙음
            if (b.fuse < 0 && k >= 1) b.fuse = 1;   //(잠금 없이 쏘면) 조준점에 닿는 자리에서 바로 폭발
            if (hitEnemyMissiles(b.x, b.y, 8)) b.fuse = 1;
        } else {
            if (b.stuck){
                var rr = enemyRect(b.stuck);
                if (rr && enemy_array.indexOf(b.stuck) >= 0){ b.x = rr.x + rr.w * b.ox; b.y = rr.y + rr.h * b.oy; }
                else b.stuck = null;
            }
            b.fuse--;
            if (b.fuse <= 0){ bombExplode(b); bombs.splice(i, 1); continue; }
        }
        //그리기: 붉은 폭탄 + 깜빡이는 불빛(터질 때가 다가올수록 빠르게) + 남은 시간 고리
        var s = 9 + 11 * depthScale(b.y);
        var rate = b.fuse < 0 ? 0.3 : 0.25 + (1 - b.fuse / BOMB_FUSE) * 1.1;
        var on = Math.sin(b.t * rate) > 0;
        c.save(); c.translate(b.x, b.y);
        c.fillStyle = '#3a2a2a'; c.strokeStyle = '#ff7a50'; c.lineWidth = 1.5;
        c.beginPath();
        for (var h = 0; h < 6; h++){ var a = h * Math.PI / 3 + b.t * 0.08; c[h ? 'lineTo' : 'moveTo'](Math.cos(a) * s, Math.sin(a) * s); }
        c.closePath(); c.fill(); c.stroke();
        c.globalCompositeOperation = 'lighter';
        var gl = on ? 1.6 : 0.9;
        c.drawImage(bulletSprite('255,70,40'), -s * gl, -s * gl, s * gl * 2, s * gl * 2);
        if (b.fuse >= 0){
            c.strokeStyle = 'rgba(255,200,120,0.8)'; c.lineWidth = 2.5;
            c.beginPath(); c.arc(0, 0, s * 1.9, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (b.fuse / BOMB_FUSE)); c.stroke();
        }
        c.restore();
    }
    //폭발: 불덩이 + 퍼지는 충격파
    c.save(); c.globalCompositeOperation = 'lighter';
    for (var j = blasts.length - 1; j >= 0; j--){
        var bl = blasts[j]; bl.t++;
        var f = bl.t / 26; if (f >= 1){ blasts.splice(j, 1); continue; }
        var rad = bl.R * (0.3 + 0.9 * Math.sqrt(f));
        c.globalAlpha = 1 - f;
        c.drawImage(bulletSprite('255,120,40'), bl.x - rad, bl.y - rad, rad * 2, rad * 2);
        c.drawImage(bulletSprite('255,230,160'), bl.x - rad * 0.5, bl.y - rad * 0.5, rad, rad);
        c.strokeStyle = 'rgba(255,190,120,' + (1 - f) + ')'; c.lineWidth = 6 * (1 - f) + 1;
        c.beginPath(); c.ellipse(bl.x, bl.y, rad * 1.25, rad * 0.7, 0, 0, Math.PI * 2); c.stroke();
    }
    c.restore();
}

//---- 4. 이온포: 왼쪽 어깨 포신에서 잠깐 충전 후 조준점 쪽으로 굵은 이온 빔 ----
var ionShots = [];
//선분(빔)이 사각형(+여유 pad)을 지나가는지: 지나가면 사각형 안에서 빔이 처음 닿는 점, 아니면 null
function gdSegRectHit(x0, y0, x1, y1, r, pad){
    var rx0 = r.x - pad, ry0 = r.y - pad, rx1 = r.x + r.w + pad, ry1 = r.y + r.h + pad, t0 = 0, t1 = 1, dx = x1 - x0, dy = y1 - y0;
    var P = [-dx, dx, -dy, dy], Q = [x0 - rx0, rx1 - x0, y0 - ry0, ry1 - y0];
    for (var i = 0; i < 4; i++){
        if (P[i] === 0){ if (Q[i] < 0) return null; continue; }
        var t = Q[i] / P[i];
        if (P[i] < 0){ if (t > t1) return null; if (t > t0) t0 = t; } else { if (t < t0) return null; if (t < t1) t1 = t; }
    }
    var tm = (t0 + t1) / 2;   //사각형 안에서 빔이 지나는 구간의 가운데
    return { x: x0 + dx * tm, y: y0 + dy * tm, t: tm, t0: t0 };
}
//보스 몸에 이온 빔이 꽂힌 자리의 섬광 (작은 폭발 + 화면 흔들림)
function K3IonBoom(x, y){ burst(x, y, '220,255,255', 14); burst(x, y, '120,240,255', 10); camKick = Math.max(camKick, 0.1); }
function fireIon(tx, ty){
    try { appear_sound.currentTime = 0; appear_sound.play(); } catch (e) {}
    ionShots.push({ t: 0, tx: tx, ty: ty, fire: Math.round(24 + gdPL() * 4) });   //파워가 높을수록 빔이 더 오래 (파워 0: 24 -> 최대: 44 프레임)
}
function ionUpdate(c){
    var CH = 18, FIRE = 24;
    for (var i = ionShots.length - 1; i >= 0; i--){
        var s = ionShots[i]; s.t++; FIRE = s.fire || 24;
        if (s.t > CH + FIRE){ ionShots.splice(i, 1); continue; }
        //포구: 왼쪽 어깨 포신 끝
        var mz = shoulderPos(-1); mz.y = playerY + playerHeight * 0.22 - playerHeight * 0.38;
        c.save(); c.globalCompositeOperation = 'lighter';
        if (s.t <= CH){
            //충전: 빛 알갱이가 포구로 모여들고 코어가 커짐
            var k = s.t / CH, cr = 10 + 26 * k;
            for (var p = 0; p < 6; p++){
                var a = p * 1.05 + s.t * 0.3, d = 60 * (1 - k) + 8;
                c.drawImage(bulletSprite(wcol('ion')), mz.x + Math.cos(a) * d - 5, mz.y + Math.sin(a) * d - 5, 10, 10);
            }
            c.drawImage(bulletSprite(wcol('ion')), mz.x - cr, mz.y - cr, cr * 2, cr * 2);
            if (s.t == CH){
                try { warp_sound.currentTime = 0; warp_sound.play(); } catch (e) {}
                shakeUntil = Math.max(shakeUntil, gameTime + 8); camKick = Math.max(camKick, 0.06);
                //빔 방향 고정: 지금 조준점 쪽으로, 조준점 너머까지 늘림
                var tg = gdShotTarget(); s.tx = tg.x; s.ty = tg.y;
                var dx = s.tx - mz.x, dy = s.ty - mz.y, d0 = Math.sqrt(dx * dx + dy * dy) || 1;
                var L = Math.max(d0 * 1.25, 900);   //(조준점 너머 적도 맞게) 400 -> 900
                s.ex = mz.x + dx / d0 * L; s.ey = mz.y + dy / d0 * L;
            }
        } else {
            var f = (s.t - CH) / FIRE, fade = f < 0.15 ? f / 0.15 : 1 - (f - 0.15) / 0.85;
            var x1 = s.ex, y1 = s.ey;
            //(통과해 보이던 문제) 보스·큰 적에 맞으면 빔이 몸에 꽂혀 거기서 멈춤 + 꽂힌 자리 섬광
            var stopT = 1, stopE = null;
            for (var se = 0; se < enemy_array.length; se++){
                var sen = enemy_array[se], sr = enemyRect(sen); if (!sr) continue;
                if (!(sr.w * sr.h > 9000 || sen.enemy_type == 34 || sen.enemy_type == 35)) continue;
                var sh = gdSegRectHit(mz.x, mz.y, x1, y1, sr, 0); if (sh && sh.t < stopT){ stopT = sh.t; stopE = sh; }
            }
            var shI = gdShieldSeg(mz.x, mz.y, x1, y1); if (shI && shI.t < stopT){ stopT = shI.t; stopE = shI; if (s.t % 6 == 0 && shI.r.fx) try { shI.r.fx(shI.x, shI.y, 2); } catch (err) {} }   //장갑 표면에서 멈춤
            if (stopE){ x1 = mz.x + (x1 - mz.x) * stopT; y1 = mz.y + (y1 - mz.y) * stopT; }
            //파워를 먹을수록 굵어짐
            var w0 = (34 + gdPL() * 4 + Math.max(0, gdPL() - 3) * 9) * fade, w1 = w0 * 0.35;   //원근: 멀어질수록 가늘게
            var ang = Math.atan2(y1 - mz.y, x1 - mz.x), nx = -Math.sin(ang), ny = Math.cos(ang);
            var grd = c.createLinearGradient(mz.x, mz.y, x1, y1);
            grd.addColorStop(0, 'rgba(' + wcol('ion') + ',0.9)'); grd.addColorStop(1, 'rgba(' + wcol('ionEnd') + ',0.25)');
            c.fillStyle = grd;
            c.beginPath();
            c.moveTo(mz.x + nx * w0, mz.y + ny * w0); c.lineTo(x1 + nx * w1, y1 + ny * w1);
            c.lineTo(x1 - nx * w1, y1 - ny * w1); c.lineTo(mz.x - nx * w0, mz.y - ny * w0); c.closePath(); c.fill();
            c.fillStyle = 'rgba(255,255,255,' + (0.85 * fade) + ')';
            c.beginPath();
            c.moveTo(mz.x + nx * w0 * 0.3, mz.y + ny * w0 * 0.3); c.lineTo(x1 + nx * w1 * 0.3, y1 + ny * w1 * 0.3);
            c.lineTo(x1 - nx * w1 * 0.3, y1 - ny * w1 * 0.3); c.lineTo(mz.x - nx * w0 * 0.3, mz.y - ny * w0 * 0.3); c.closePath(); c.fill();
            //빔을 감고 도는 나선
            c.strokeStyle = 'rgba(' + wcol('ionCore') + ',' + (0.7 * fade) + ')'; c.lineWidth = 2;
            c.beginPath();
            for (var q = 0; q <= 30; q++){
                var u = q / 30, wx = mz.x + (x1 - mz.x) * u, wy = mz.y + (y1 - mz.y) * u, ww = (w0 + (w1 - w0) * u) * 1.3 * Math.sin(u * 22 - s.t * 0.9);
                c[q ? 'lineTo' : 'moveTo'](wx + nx * ww, wy + ny * ww);
            }
            c.stroke();
            var mr = w0 * 1.8 + 4; c.drawImage(bulletSprite(wcol('ion')), mz.x - mr, mz.y - mr, mr * 2, mr * 2);
            if (stopE){ var ir = (w0 * 2.4 + 18) * (0.85 + 0.25 * Math.sin(s.t * 1.7)); c.drawImage(bulletSprite(wcol('ion')), x1 - ir, y1 - ir, ir * 2, ir * 2); c.drawImage(bulletSprite('255,255,255'), x1 - ir * 0.45, y1 - ir * 0.45, ir * 0.9, ir * 0.9); if (s.t % 2 == 0) burst(x1, y1, '200,255,255', 3); }   //몸에 꽂힌 자리 섬광
            if (s.t % 4 == 0){
                //(잘 안 깎이던 문제) 빔 굵기가 켜질 때·꺼질 때 거의 0 이라 판정이 좁았음 -> 판정은 원래 굵기의 60% 이상 유지
                //정확히 맞으면(빔 한가운데) 많이, 스치면(가장자리) 조금 깎음
                var wHit = Math.max(w0, (34 + gdPL() * 4) * 0.6) + 8, ionDmg = 2.3 + gdPL() * 0.45;
                for (var ie = 0; ie < enemy_array.length; ie++){
                    var en = enemy_array[ie], ec = enemyCenter(en); if (!ec) continue;
                    //(통과 문제) 예전엔 빔이 몸 '중심'에 가까워야만 맞아서, 큰 보스는 몸을 지나가도 그냥 통과 -> 빔이 몸 사각형을 지나가면 맞음
                    var R0 = ec.r, hp = gdSegRectHit(mz.x, mz.y, x1, y1, R0, wHit * 0.5);
                    if (!hp) continue;
                    var er = Math.min(R0.w, R0.h) * 0.45, sd = segDist(ec.x, ec.y, mz.x, mz.y, x1, y1);
                    var big = R0.w * R0.h > 9000 || en.enemy_type == 34 || en.enemy_type == 35;   //보스·큰 적은 빔을 몸 전체로 받음
                    var core = big || sd < wHit * 0.45 + er * 0.5;   //몸 중심이 빔 한가운데
                    damageEnemy(en, ionDmg * (core ? 1.6 : 0.5) * (big ? 2.6 : 1));
                    burst(hp.x, hp.y, core ? '200,255,255' : '160,255,170', core ? (big ? 16 : 10) : 4);
                    if (big){ c.drawImage(bulletSprite(wcol('ion')), hp.x - 34, hp.y - 34, 68, 68); if (s.t % 8 == 0){ try { K3IonBoom(hp.x, hp.y); } catch (err) {} } }   //맞은 자리에서 터지는 섬광
                    if (core && s.t % 8 == 0) popText.push({ x: hp.x, y: hp.y - 30, text: 'ION HIT!', t: 0, col: '#9ffcff' });
                }
                hitEnemyMissilesLine(mz.x, mz.y, x1, y1, w0 * 0.7 + 6);
            }
        }
        c.restore();
    }
}

//---- 5. 미사일: 어깨 포드에서 튀어나와 점화 -> 분사하며 적에게 휘어 날아감 (멀어질수록 작게, 연기 궤적) ----
var pMissiles = [];
function missileTarget(tx, ty){
    var best = null, bd = 1e12;
    for (var i = 0; i < enemy_array.length; i++){
        var c = enemyCenter(enemy_array[i]); if (!c) continue;
        var d = (c.x - tx) * (c.x - tx) + (c.y - ty) * (c.y - ty);
        if (d < bd){ bd = d; best = enemy_array[i]; }
    }
    return best;
}
function fireMissiles(tx, ty){
    try { missile_sound.currentTime = 0.8; missile_sound.play(); } catch (e) {}
    var n = Math.max(1, Math.floor(gdPL()));   //유도 미사일 수: 0~1칸 1발, 2칸 2발, 3칸 3발, 4칸 4발, 5칸 5발
    var tgt = missileTarget(tx, ty);
    for (var i = 0; i < n; i++){
        var side = (i % 2 == 0) ? -1 : 1, sp = shoulderPos(side);
        pMissiles.push({
            x: sp.x, y: sp.y, a: -Math.PI / 2 + side * (0.5 + Math.random() * 0.35),
            v: 2.5, t: -(i >> 1) * 5 - (side > 0 ? 2 : 0), side: side, tgt: tgt,
            tx: tx + (Math.random() - 0.5) * 40, ty: ty, s0: depthScale(sp.y), trail: []
        });
    }
}
function missileUpdate(c){
    for (var i = pMissiles.length - 1; i >= 0; i--){
        var m = pMissiles[i]; m.t++;
        if (m.t <= 0){ var sp0 = shoulderPos(m.side); m.x = sp0.x; m.y = sp0.y; continue; }   //차례 기다리는 중(포드 안)
        //목표 위치(적이 살아 있으면 따라감)
        if (m.tgt){ var tc = enemyCenter(m.tgt); if (tc && enemy_array.indexOf(m.tgt) >= 0){ m.tx = tc.x; m.ty = tc.y; } else m.tgt = null; }
        var lit = m.t > 7;   //포드에서 튀어나온 뒤 점화
        if (!lit){ m.v *= 0.9; }
        else {
            m.v = Math.min(16 + gdPL(), m.v + 0.9);
            var want = Math.atan2(m.ty - m.y, m.tx - m.x), diff = Math.atan2(Math.sin(want - m.a), Math.cos(want - m.a));
            var tdist = Math.sqrt((m.tx - m.x) * (m.tx - m.x) + (m.ty - m.y) * (m.ty - m.y));
            var turn = Math.min(0.3, 0.07 + m.t * 0.006);
            if (tdist < m.v * 8) turn = 0.6;   //가까우면 확 꺾어서 맴돌지 않게
            m.a += Math.max(-turn, Math.min(turn, diff));
        }
        m.x += Math.cos(m.a) * m.v; m.y += Math.sin(m.a) * m.v;
        //원근: 처음엔 어깨 크기, 멀어질수록 작게 (튀어나올 때 살짝 커짐)
        var sc = Math.min(1.15, depthScale(m.y) / m.s0) * (m.t < 7 ? 0.8 + m.t * 0.05 : 1);
        var size = playerWidth * 0.09 * sc;
        if (lit) m.trail.push({ x: m.x - Math.cos(m.a) * size, y: m.y - Math.sin(m.a) * size, r: size * 0.5, a: 0.5 });
        if (m.trail.length > 36) m.trail.shift();
        for (var s = m.trail.length - 1; s >= 0; s--){ var tr = m.trail[s]; tr.a -= 0.016; tr.r += 0.35 * sc + 0.15; if (tr.a <= 0) m.trail.splice(s, 1); }
        //충돌
        var hit = false;
        for (var k = 0; k < enemy_array.length && !hit; k++){
            var r = enemyRect(enemy_array[k]); if (!r) continue;
            if (m.x > r.x && m.x < r.x + r.w && m.y > r.y && m.y < r.y + r.h){ damageEnemy(enemy_array[k], 2.5 + gdPL() * 0.4); hit = true; }
        }
        if (!hit && hitEnemyMissiles(m.x, m.y, size)) hit = true;
        if (!hit && gdShieldHit(m.x, m.y, Math.cos(m.a) * 8, Math.sin(m.a) * 8)) hit = true;
        var arrived = !m.tgt && Math.abs(m.x - m.tx) < 14 && Math.abs(m.y - m.ty) < 14;
        //---- 그리기 ----
        //연기 궤적(회색, 퍼지며 사라짐) + 안쪽 뜨거운 빛줄기
        c.save();
        for (var s2 = 0; s2 < m.trail.length; s2++){
            var p = m.trail[s2];
            c.fillStyle = 'rgba(200,205,215,' + (p.a * 0.55).toFixed(3) + ')';
            c.beginPath(); c.arc(p.x, p.y, p.r, 0, Math.PI * 2); c.fill();
        }
        c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
        if (m.trail.length > 2){
            c.strokeStyle = 'rgba(255,170,80,0.5)'; c.lineWidth = Math.max(1.5, size * 0.3);
            c.beginPath();
            var st = Math.max(0, m.trail.length - 8);
            c.moveTo(m.trail[st].x, m.trail[st].y);
            for (var s3 = st + 1; s3 < m.trail.length; s3++) c.lineTo(m.trail[s3].x, m.trail[s3].y);
            c.stroke();
        }
        c.restore();
        //몸체 + 분사 불꽃
        c.save(); c.translate(m.x, m.y); c.rotate(m.a);
        if (lit){
            var fl = size * (1.6 + Math.random() * 1.2);
            c.globalCompositeOperation = 'lighter';
            var g = c.createLinearGradient(-size * 0.8, 0, -size * 0.8 - fl, 0);
            g.addColorStop(0, 'rgba(255,255,230,0.95)'); g.addColorStop(0.3, 'rgba(255,170,60,0.8)'); g.addColorStop(1, 'rgba(255,60,20,0)');
            c.fillStyle = g;
            c.beginPath(); c.moveTo(-size * 0.8, -size * 0.22); c.quadraticCurveTo(-size * 0.8 - fl * 0.5, -size * 0.32, -size * 0.8 - fl, 0);
            c.quadraticCurveTo(-size * 0.8 - fl * 0.5, size * 0.32, -size * 0.8, size * 0.22); c.closePath(); c.fill();
            var gs = size * (m.t < 11 ? 2.6 : 1.2);   //점화 순간 번쩍
            c.drawImage(bulletSprite('255,190,90'), -size * 0.8 - gs, -gs, gs * 2, gs * 2);
            c.globalCompositeOperation = 'source-over';
        }
        c.fillStyle = '#d9dee6'; c.fillRect(-size * 0.8, -size * 0.18, size * 1.3, size * 0.36);
        c.fillStyle = '#ff4a3a';
        c.beginPath(); c.moveTo(size * 0.5, -size * 0.18); c.lineTo(size * 0.95, 0); c.lineTo(size * 0.5, size * 0.18); c.fill();
        c.fillStyle = '#6a7484';
        c.beginPath(); c.moveTo(-size * 0.8, -size * 0.18); c.lineTo(-size * 0.95, -size * 0.42); c.lineTo(-size * 0.5, -size * 0.18); c.fill();
        c.beginPath(); c.moveTo(-size * 0.8, size * 0.18); c.lineTo(-size * 0.95, size * 0.42); c.lineTo(-size * 0.5, size * 0.18); c.fill();
        c.restore();
        if (hit || arrived || m.t > 200 || m.x < -100 || m.x > maxX + 100 || m.y < -100 || m.y > maxY + 100){
            burst(m.x, m.y, '255,160,60', hit ? 18 : 8);
            if (hit){ clashFx.push({ x: m.x, y: m.y, t: 8 }); try { explosion_sound.currentTime = 0; explosion_sound.play(); } catch (e) {} }
            pMissiles.splice(i, 1);
        }
    }
}

//매 프레임: 2~5번 무기 이동/그리기 (무기를 바꿔도 이미 쏜 것은 끝까지)
function weaponsUpdate(){
    if (status != 2) return;
    var c = Context;
    droneUpdate(c);
    bombUpdate(c);
    ionUpdate(c);
    missileUpdate(c);
}

//////////////////에너지 캡슐: 가끔 나타나서 먹으면 파워 업 (총알 속도/연사/개수/공격력)
var powerLevel = 0, POWER_MAX = 10;   //첫 시작 파워: 두 기체 모두 0 (기체 01은 대신 공격력 1.2배)
var capsules = [];
var nextCapsule = 700;
var powerText = { until: 0, text: '' };
//캡슐 색: [빛 안, 빛 밖, 몸 어두운, 몸 밝은, 글자, 고리]
//무기 아이템 글자/이름: 1 레일건, 2 레이저, 3 폭열탄, 4 이온포, 5 미사일
var WEAPON_LETTER = { 1: 'R', 2: 'L', 3: 'B', 4: 'I', 5: 'M' }, WEAPON_NAME = { 1: '레일건', 2: '레이저', 3: '폭열탄', 4: '이온포', 5: '미사일' };
var nextWeaponItem = 0, lastWeaponDrop = 0, nextReviveItem = 0, stage2ReviveDropped = false, reviveScoreGiven = 0, nextHealItem = 0;
var HEAL_ITEM_ON = false;   //체력 회복 아이템은 일단 끔 (대신 칼끼리 부딪히면 체력 1칸 회복). 다시 켜려면 true
var CAP_COL = {
    E: ['rgba(160,255,200,0.9)', 'rgba(60,255,160,0)', '#1d6b4c', '#7dffc4', '#05301f', 'rgba(120,255,190,0.8)'],
    S: ['rgba(210,170,255,0.9)', 'rgba(150,90,255,0)', '#3b1d6b', '#c9a6ff', '#1d0b3a', 'rgba(200,160,255,0.85)'],
    G: ['rgba(255,210,140,0.9)', 'rgba(255,150,40,0)', '#6b3f12', '#ffc46b', '#3a1f05', 'rgba(255,190,100,0.85)'],
    W: ['rgba(150,220,255,0.95)', 'rgba(60,140,255,0)', '#123a6b', '#8fd8ff', '#04203a', 'rgba(150,220,255,0.9)'],   //무기 아이템
    L: ['rgba(255,170,200,0.95)', 'rgba(255,80,140,0)', '#6b1233', '#ff9ab8', '#3a0418', 'rgba(255,170,200,0.9)'],   //부활 아이템
    H: ['rgba(255,120,130,0.95)', 'rgba(255,40,70,0)', '#7a0f1e', '#ff5a6e', '#ffffff', 'rgba(255,130,140,0.9)']    //체력 회복 아이템 (빨강 하트)
};

//////////////////지상 기관총 (기본 무기): 가까운 적(특히 도로 위 탱크/드론)에게 자동으로 짧은 사거리 연사
//G 캡슐을 먹을수록 강해짐: 연사 속도, 사거리, 한 번에 쏘는 발 수, 위력
var gunLevel = 0, GUN_MAX = 10, gunShots = [], lastGun = 0, mgAcc = {}, gunFlash = 0;
function gunRange(){ return 330 + gdGL() * 55; }
function gunUpdate(){
    if (status != 2 || window.__gdDying || player_size > 140 || gdFinalBlast) return;
    var c = Context, mx = playerX + playerWidth * 0.5, my = playerY + playerHeight * 0.55, R = gunRange();
    //쏘기: 사거리 안의 가장 가까운 적
    if (gameTime - lastGun >= Math.max(3, 13 - gdGL() * 2)){   //예전 최대(Lv8) 5프레임 -> Lv10 3프레임
        var best = null, bd = R * R;
        for (var i = 0; i < enemy_array.length; i++){
            var ec = enemyCenter(enemy_array[i]); if (!ec) continue;
            var dx = ec.x - mx, dy = ec.y - my, d2 = dx * dx + dy * dy;
            if (enemy_array[i].enemy_type == 11) d2 *= 0.6;   //도로 위 탱크를 먼저 노림
            if (d2 < bd){ bd = d2; best = ec; }
        }
        //(보통 때도 계속 발사) 사거리 안에 적이 없으면 앞(이동 방향 조준점) 쪽 땅으로 쏨
        if (!best){ var ft = gdShotTarget(); best = { x: ft.x, y: ft.y }; }
        if (best){
            lastGun = gameTime;
            var a = angTo(mx, my, best.x, best.y), n = 1 + Math.floor(gdGL() / 2);
            for (var b = 0; b < n; b++){
                var aa = a + (b - (n - 1) / 2) * 0.07 + (Math.random() - 0.5) * 0.05, sp = 24;
                gunShots.push({ x: mx, y: my, vx: Math.cos(aa) * sp, vy: Math.sin(aa) * sp, life: Math.ceil(R / sp) + 1 });
            }
            gdEnemySfx('pmg');
            gunFlash = 4;
        }
    }
    //총구 불꽃 (쏠 때 잠깐 번쩍)
    if (gunFlash > 0){
        gunFlash--;
        c.save(); c.globalCompositeOperation = 'lighter'; var fr = 16 + gdGL() * 3;
        c.drawImage(bulletSprite('255,210,110'), mx - fr, my - fr, fr * 2, fr * 2); c.restore();
    }
    //총알 이동 + 맞추기 (적 미사일도 요격)
    c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
    var dmg = 0.4 + gdGL() * 0.15;
    for (var j = gunShots.length - 1; j >= 0; j--){
        var s = gunShots[j]; s.x += s.vx; s.y += s.vy; s.life--;
        var hit = false;
        for (var k = 0; k < enemy_array.length && !hit; k++){
            var e = enemy_array[k], r = enemyRect(e); if (!r) continue;
            if (s.x > r.x && s.x < r.x + r.w && s.y > r.y && s.y < r.y + r.h){
                hit = true; burst(s.x, s.y, '255,210,120', 3); gdShieldEndFx(s.x, s.y, 0);
                if (e.enemy_type == 4 || e.enemy_type >= 9) damageEnemy(e, dmg);
                else { mgAcc[k] = (mgAcc[k] || 0) + dmg; if (mgAcc[k] >= 1){ mgAcc[k] -= 1; damageEnemy(e, 1); } }   //원래 적은 1씩만 깎여서 모아서 줌
            }
        }
        if (!hit && hitEnemyMissiles(s.x, s.y, 6)) hit = true;
        if (!hit && gdShieldHit(s.x, s.y, s.vx, s.vy)) hit = true;   //장갑 표면에 부딪힘
        if (hit || s.life <= 0){ gunShots.splice(j, 1); continue; }
        //(잘 보이게) 굵은 주황 빛꼬리 + 밝은 노란 심 + 빛나는 탄두
        c.strokeStyle = 'rgba(255,150,40,0.55)'; c.lineWidth = 9;
        c.beginPath(); c.moveTo(s.x - s.vx * 1.3, s.y - s.vy * 1.3); c.lineTo(s.x, s.y); c.stroke();
        c.strokeStyle = 'rgba(255,245,170,1)'; c.lineWidth = 4;
        c.beginPath(); c.moveTo(s.x - s.vx * 0.9, s.y - s.vy * 0.9); c.lineTo(s.x, s.y); c.stroke();
        c.drawImage(bulletSprite('255,220,120'), s.x - 11, s.y - 11, 22, 22);
    }
    c.restore();
}
//강화 캡슐 종류: 무작위면 운 나쁘게 한 종류(특히 GUN)가 한참 안 나올 수 있어서 순서를 정해 돌아가며 냄
//파워 -> 총 -> 파워 -> 검 (4개 중 파워 2, 총 1, 검 1). 이미 최대인 종류는 건너뜀
var CAP_ORDER = ['E', 'G', 'E', 'S'], capOrderIdx = 0;
function gdNextCapType(){
    for (var tries = 0; tries < CAP_ORDER.length; tries++){
        var ty = CAP_ORDER[capOrderIdx % CAP_ORDER.length]; capOrderIdx++;
        if (ty == 'G' && gunLevel >= GUN_MAX) continue;
        if (ty == 'S' && swordLevel >= SWORD_MAX) continue;
        if (ty == 'E' && powerLevel >= POWER_MAX) continue;   //파워(에너지) 최대면 E 캡슐은 안 나옴
        return ty;
    }
    return null;   //모두 최대면 캡슐 없음
}
//중간 보스를 쓰러뜨리면 그 자리에서 부활 아이템(+)이 떨어짐 (모든 스테이지)
function gdDropRevive(x, y){
    try {
        var W = theCanvas.clientWidth, H = theCanvas.clientHeight;
        if (!(x >= 0 && x <= W)) x = W / 2; if (!(y >= 0 && y <= H)) y = H * 0.25;
        capsules.push({ x: x, y: y, tx: W * (0.3 + Math.random() * 0.4), ty: H * (0.5 + Math.random() * 0.12), t: 0, type: 'L' });
        popText.push({ x: x, y: y - 40, text: '1UP ITEM!', t: 0, col: '#ff9ab8' });
    } catch (err) {}
}
function capsuleUpdate(){
    if (status != 2) return;
    var W = theCanvas.clientWidth, H = theCanvas.clientHeight;
    if (gameTime > nextCapsule){
        nextCapsule = gameTime + (gdStage >= 2 ? 200 + Math.floor(Math.random() * 120) : 300 + Math.floor(Math.random() * 170));   /*(더 자주) 스테이지1 약 5~8초, 스테이지2 이후 약 3.5~5.5초마다*/   //스테이지 02는 에너지 캡슐을 더 자주 제공 (게이지 5칸이라 예전 간격으로)
        var home = aimHome();
        var ctype = gdNextCapType();   //캡슐 종류: 파워 -> 총 -> 파워 -> 검 순서로 돌아가며 (최대인 것은 건너뜀)
        if (ctype) capsules.push({ x: home.x, y: home.y, tx: W * (0.2 + Math.random() * 0.6), ty: H * (0.55 + Math.random() * 0.15), t: 0, type: ctype });   //POWER·GUN·SWORD 가 모두 최대면 캡슐을 내리지 않음
    }
    //무기 아이템: 수시로 무작위 특수무기가 내려옴 (안 가진 무기가 더 잘 나옴). 먹으면 바로 그 무기로 바뀜
    if (!nextWeaponItem || nextWeaponItem - gameTime > 3000) nextWeaponItem = gameTime + 300;   //(Retry·스테이지 시작 뒤 무기가 너무 늦게 나오던 문제) 첫 무기는 약 5초 뒤
    if (gameTime > nextWeaponItem){
        nextWeaponItem = gameTime + 600 + Math.floor(Math.random() * 360);   //(덜 자주) 약 7~12초 -> 약 12~18초마다 (모든 스테이지)
        var notOwned = [1, 2, 3, 4, 5].filter(function(w){ return ownedWeapons.indexOf(w) < 0; });
        //(각각 다른 것으로) 지금 무기/바로 전에 내려온 무기는 빼고 고름, 안 가진 무기를 더 자주
        var pool = [1, 2, 3, 4, 5].filter(function(w){ return w != skill && w != lastWeaponDrop; });
        var fresh = pool.filter(function(w){ return notOwned.indexOf(w) >= 0; });
        var pickW = (fresh.length && Math.random() < 0.7) ? fresh[Math.floor(Math.random() * fresh.length)] : pool[Math.floor(Math.random() * pool.length)];
        lastWeaponDrop = pickW;
        var hm = aimHome();
        capsules.push({ x: hm.x, y: hm.y, tx: W * (0.2 + Math.random() * 0.6), ty: H * (0.5 + Math.random() * 0.15), t: 0, type: 'W', weapon: pickW });
    }
    //부활 아이템: 점수 50000점마다 한 번씩 (점수 기준, 시간·무작위 없음)
    var reviveTier = Math.floor((parseInt(gameScore) || 0) / 50000);
    if (reviveTier > reviveScoreGiven){
        reviveScoreGiven = reviveTier;
        if (!capsules.some(function(q){ return q.type == 'L'; })){
            var hr = aimHome();
            capsules.push({ x: hr.x, y: hr.y, tx: W * (0.25 + Math.random() * 0.5), ty: H * (0.5 + Math.random() * 0.15), t: 0, type: 'L' });
        }
    }
    //(운이 좋으면) 무작위 부활 아이템: 진짜 필요할 때만 = 여분 기체(부활 횟수)가 없을 때 (Retry 로 1기만 남은 때 포함)
    //약 11초마다 한 번 뽑기, 스테이지가 높을수록 확률 ↑ (스테이지1 4% ... 스테이지5 12%), 체력까지 낮으면 조금 더
    if (!window.__gdLuckyAt || window.__gdLuckyAt - gameTime > 3000) window.__gdLuckyAt = gameTime + 600;
    if (gameTime > window.__gdLuckyAt){
        window.__gdLuckyAt = gameTime + 600;
        var needRevive = parseInt(player_cnt) <= 1, luckP = 0.04 + (gdStage - 1) * 0.02 + (player_life <= 2 ? 0.03 : 0);
        if (needRevive && Math.random() < luckP && !gdVictory && !capsules.some(function(q){ return q.type == 'L'; })){
            var hl = aimHome();
            capsules.push({ x: hl.x, y: hl.y, tx: W * (0.25 + Math.random() * 0.5), ty: H * (0.5 + Math.random() * 0.15), t: 0, type: 'L' });
            popText.push({ x: W / 2, y: H * 0.3, text: 'LUCKY!', t: 0, col: '#ffe066' });
        }
    }
    //체력 회복 아이템 (간간이): 체력이 줄어 있을 때만 약 20~30초마다 나옴, 먹으면 체력 1칸 회복
    if (!nextHealItem) nextHealItem = gameTime + 1000 + Math.floor(Math.random() * 500);
    if (gameTime > nextHealItem){
        nextHealItem = gameTime + 1100 + Math.floor(Math.random() * 500);
        if (HEAL_ITEM_ON && player_life < ini_player_life && !capsules.some(function(q){ return q.type == 'H'; })){
            var hh = aimHome();
            capsules.push({ x: hh.x, y: hh.y, tx: W * (0.25 + Math.random() * 0.5), ty: H * (0.5 + Math.random() * 0.15), t: 0, type: 'H' });
        }
    }
    var c = Context;
    for (var i = capsules.length - 1; i >= 0; i--){
        var p = capsules[i];
        p.t += 1;
        var k = Math.min(1, p.t / 260);                      //약 5초에 걸쳐 다가옴
        var ease = k * k;
        var x = p.x + (p.tx - p.x) * ease, y = p.y + (p.ty - p.y) * ease + (k > 1 ? 0 : 0);
        if (p.t > 260) y = p.ty + (p.t - 260) * 3;           //지나가면 아래로 빠져나감
        var s = (14 + 46 * ease) * (p.type == 'L' && gdStage >= 2 ? 1.2 : 1);  //부활 캡슐은 더 크고 잘 보이게
        //그리기: 빛나는 캡슐 + 회전 고리 + E
        c.save();
        c.translate(x, y);
        c.globalCompositeOperation = 'lighter';
        var g = c.createRadialGradient(0, 0, 0, 0, 0, s * 1.5);
        var isS = (p.type == 'S'), CC = CAP_COL[p.type] || CAP_COL.E;
        g.addColorStop(0, CC[0]); g.addColorStop(1, CC[1]);
        c.fillStyle = g; c.beginPath(); c.arc(0, 0, s * 1.5, 0, Math.PI * 2); c.fill();
        c.globalCompositeOperation = 'source-over';
        c.rotate(Math.sin(p.t * 0.08) * 0.4);
        var cw = s * 0.75, ch = s * 1.3;
        var bg = c.createLinearGradient(-cw / 2, 0, cw / 2, 0);
        bg.addColorStop(0, CC[2]); bg.addColorStop(0.5, CC[3]); bg.addColorStop(1, CC[2]);
        c.fillStyle = bg;
        c.beginPath();
        c.moveTo(-cw / 2, -ch / 2 + cw / 2); c.arc(0, -ch / 2 + cw / 2, cw / 2, Math.PI, 0);
        c.lineTo(cw / 2, ch / 2 - cw / 2); c.arc(0, ch / 2 - cw / 2, cw / 2, 0, Math.PI); c.closePath(); c.fill();
        c.strokeStyle = 'rgba(220,255,240,0.9)'; c.lineWidth = 2; c.stroke();
        c.fillStyle = CC[4]; c.font = 'bold ' + Math.round(s * 0.7) + 'px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.fillText(p.type == 'W' ? WEAPON_LETTER[p.weapon] : (p.type == 'L' ? '+' : (p.type == 'H' ? '♥' : p.type)), 0, 1);
        c.restore();
        c.save(); c.globalCompositeOperation = 'lighter';
        c.strokeStyle = CC[5]; c.lineWidth = 2;
        c.beginPath(); c.ellipse(x, y, s * 1.1, s * 0.4, p.t * 0.05, 0, Math.PI * 2); c.stroke();
        c.restore();
        //먹었는지 확인
        var pcx = playerX + playerWidth / 2, pcy = playerY + playerHeight / 2;
        //앞(수평선 쪽)으로 마중 나가도 먹을 수 있게: 다가오는 중(아직 작을 때)에도 판정, 작은 캡슐도 최소 판정 크기 보장
        var cr = Math.max(s, 34) * 0.45;
        if (Math.abs(pcx - x) < playerWidth * 0.5 + cr && Math.abs(pcy - y) < playerHeight * 0.5 + cr){
            capsules.splice(i, 1);
            gameScore += 50;
            try { bonus_sound.currentTime = 0; bonus_sound.play(); } catch (e) {}
            camKick = 0.15;
            if (p.type == 'W'){
                //무기 아이템: 목록에 추가 + 바로 그 무기로 바꿈 (서로 다른 무기 2개 이상이면 무기변경 버튼 열림)
                var nw = p.weapon, isNew = ownedWeapons.indexOf(nw) < 0;
                if (isNew) ownedWeapons.push(nw);
                if (skill != nw){ timmer_sound.pause(); laser_charge_total_time = 0; laser_charge_start_time = gameTime; skill = nw; }
                powerText = { until: gameTime + 80, text: WEAPON_NAME[nw] + (isNew ? ' 획득!' : ' 장착!') + (isNew && ownedWeapons.length == 2 ? '  무기변경 가능!' : '') };
                try { mount_sound.currentTime = 0; mount_sound.play(); } catch (e) {}
                gdSayWeapon(nw);   //관제: 어떤 무기를 장착했는지 말함
                if (!gdStory.aimTip){ gdStory.aimTip = true; gdSayAimTip(); }   //처음 무기를 먹었을 때만: 조준 안내
                burst(x, y, '150,220,255', 24);
            } else if (p.type == 'H'){
                //체력 회복 아이템: 체력 1칸 회복 (최대 칸까지)
                player_life = Math.min(ini_player_life, player_life + 1);
                powerText = { until: gameTime + 70, text: 'ENERGY +1' };
                popText.push({ x: x, y: y - 40, text: 'ENERGY +1', t: 0, col: '#ff6b7d' });
                burst(x, y, '255,90,110', 26); burst(x, y, '255,220,225', 12);
            } else if (p.type == 'L'){
                //부활 아이템 (아주 드물게): 부활 횟수 +1
                player_cnt = parseInt(player_cnt) + 1;
                powerText = { until: gameTime + 90, text: '1UP!  부활 +1' };
                popText.push({ x: x, y: y - 40, text: '1UP', t: 0, col: '#ff9ab8' });
                gdSayNow('revive');
                burst(x, y, '255,140,180', 30); burst(x, y, '255,230,240', 14);
            } else if (p.type == 'G'){
                gunLevel = Math.min(GUN_MAX, gunLevel + LV_STEP);   //캡슐 하나 = 게이지 1칸(내부 2단계)
                powerText = { until: gameTime + 70, text: gunLevel >= GUN_MAX ? 'GUN MAX!' : 'GUN UP!  Lv.' + (gunLevel / LV_STEP) };
                gdCaption(FEM ? '기관총 강화! 더 멀리, 더 많이!' : '기관총 강화. 화력이 올랐다.');
                burst(x, y, '255,190,90', 24);
            } else if (p.type == 'S'){
                swordLevel = Math.min(SWORD_MAX, swordLevel + LV_STEP);
                powerText = { until: gameTime + 70, text: swordLevel >= SWORD_MAX ? 'SWORD MAX!' : 'SWORD UP!  Lv.' + (swordLevel / LV_STEP) };
                gdSay('sword', '검이 더 날카로워졌다.', '검이 더 강해졌어!', 15000);
                burst(x, y, '200,160,255', 24);
            } else {
                powerLevel = Math.min(POWER_MAX, powerLevel + LV_STEP);
                powerText = { until: gameTime + 70, text: powerLevel >= POWER_MAX ? 'POWER MAX!' : 'POWER UP!  Lv.' + (powerLevel / LV_STEP) };
                if (powerLevel >= POWER_MAX) gdSay('pmax', '최대 출력이다! 전부 쓸어버린다!', '최대 출력! 이제 안 무서워!', 1);
                else gdSay('pup', '출력 상승! 기체가 가벼워졌다.', '출력 올라갔어! 좋아!', 15000);
                burst(x, y, '125,255,196', 20);
            }
            gearFlashUntil = gameTime + 22;
            continue;
        }
        if (y > H + 80) capsules.splice(i, 1);
    }
    //파워 게이지 (오른쪽 위)
    c.save();
    c.font = 'bold 20px Arial'; c.textAlign = 'right'; c.fillStyle = 'rgba(160,255,210,0.95)';

    //게이지 5칸: 한 칸 = 내부 2단계 (예전 5칸 모양 그대로)
    var GW = 22, GBX = 4, GBW = 16, GN = 5;
    c.fillText('POWER', W - 16 - GN * GW, 44);
    for (var q = 0; q < GN; q++){
        c.fillStyle = q < powerLevel / LV_STEP ? '#7dffc4' : 'rgba(125,255,196,0.18)';
        c.fillRect(W - 16 - (GN - q) * GW + GBX, 28, GBW, 20);
    }
    c.fillStyle = 'rgba(210,180,255,0.95)';
    c.fillText('SWORD', W - 16 - GN * GW, 76);
    for (var q2 = 0; q2 < GN; q2++){
        c.fillStyle = q2 < swordLevel / LV_STEP ? '#c9a6ff' : 'rgba(201,166,255,0.18)';
        c.fillRect(W - 16 - (GN - q2) * GW + GBX, 60, GBW, 20);
    }
    c.fillStyle = 'rgba(255,200,120,0.95)';
    c.fillText('GUN', W - 16 - GN * GW, 108);
    for (var q3 = 0; q3 < GN; q3++){
        c.fillStyle = q3 < gunLevel / LV_STEP ? '#ffc46b' : 'rgba(255,196,107,0.18)';
        c.fillRect(W - 16 - (GN - q3) * GW + GBX, 92, GBW, 20);
    }
    c.restore();

    //파워업 문구
    if (gameTime < powerText.until){
        var a = Math.min(1, (powerText.until - gameTime) / 20);
        c.save();
        c.globalAlpha = a;
        c.fillStyle = '#7dffc4'; c.strokeStyle = 'rgba(0,40,25,0.8)'; c.lineWidth = 4;
        c.font = 'bold 40px Arial'; c.textAlign = 'center';
        c.strokeText(powerText.text, W / 2, H * 0.4); c.fillText(powerText.text, W / 2, H * 0.4);
        c.restore();
    }
}

//////////////////무기 장착 모습: 기체 어깨/등에 붙는 장비 (뒷모습 기준)
var lastGearSkill = null, gearFlashUntil = 0;
var GEAR_COLOR = {1:'110,220,255', 2:'255,110,220', 3:'255,170,60', 4:'90,240,255', 5:'255,90,90'};
var GEAR_COLOR_F = {1:'255,80,120', 2:'255,90,160', 3:'255,140,90', 4:'255,90,170', 5:'255,70,90'};   //기체 02(레드)용
var WCOL   = { rail:'80,200,255', railCore:'190,245,255', laser:'90,255,120', laserOut:'40,255,90', laserMid:'140,255,160', laserCore:'240,255,240', ion:'140,235,255', ionEnd:'60,160,255', ionCore:'180,240,255', drone:'120,255,150' };
var WCOL_F = { rail:'255,70,120', railCore:'255,200,220', laser:'255,70,130', laserOut:'255,30,90', laserMid:'255,140,180', laserCore:'255,240,245', ion:'255,110,180', ionEnd:'220,30,110', ionCore:'255,200,230', drone:'255,120,170' };
function wcol(k){ return (FEM ? WCOL_F : WCOL)[k]; }
function metalGrad(ctx, x0, y0, x1, y1){
    var g = ctx.createLinearGradient(x0, y0, x1, y1);
    g.addColorStop(0, '#5d6d88'); g.addColorStop(0.45, '#2b3549'); g.addColorStop(1, '#161d2b');
    return g;
}
function glowDot(ctx, x, y, r, rgb, a){
    var g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(255,255,255,' + a + ')');
    g.addColorStop(0.35, 'rgba(' + rgb + ',' + a + ')');
    g.addColorStop(1, 'rgba(' + rgb + ',0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
}
function drawWeaponGear(x, y, w, h){
    if (status != 2) return;
    if (playerImage == noneImage || playerImage == explosionImage01 || playerImage == player_warp) return;
    var c = Context, rgb = (FEM ? GEAR_COLOR_F : GEAR_COLOR)[skill] || GEAR_COLOR[1];
    var shift = (playerImage == player_360 || playerImage == player_45) ? 0.03 : ((playerImage == player_180 || playerImage == player_135) ? -0.03 : 0);
    var Lx = x + w * (0.33 + shift), Rx = x + w * (0.67 + shift), Sy = y + h * 0.22;   //왼/오른 어깨
    var pulse = 0.65 + 0.35 * Math.sin(gameTime * 0.25);
    c.save();
    c.lineWidth = Math.max(1, w * 0.008);
    c.strokeStyle = 'rgba(' + rgb + ',0.9)';

    if (skill == 1){            //레일건: 오른쪽 어깨에 긴 총신, 시안 레일
        var bw = w * 0.085, bh = h * 0.44;
        c.fillStyle = metalGrad(c, Rx - bw, Sy - bh, Rx + bw, Sy);
        c.fillRect(Rx - bw / 2, Sy - bh, bw, bh);
        c.strokeRect(Rx - bw / 2, Sy - bh, bw, bh);
        c.fillStyle = metalGrad(c, Rx - bw, Sy - h * 0.06, Rx + bw, Sy + h * 0.05);
        c.fillRect(Rx - bw, Sy - h * 0.06, bw * 2, h * 0.1);
        c.strokeStyle = 'rgba(' + rgb + ',' + (0.6 + 0.4 * pulse) + ')';
        c.beginPath(); c.moveTo(Rx - bw * 0.25, Sy - bh); c.lineTo(Rx - bw * 0.25, Sy - h * 0.06);
        c.moveTo(Rx + bw * 0.25, Sy - bh); c.lineTo(Rx + bw * 0.25, Sy - h * 0.06); c.stroke();
        c.globalCompositeOperation = 'lighter';
        glowDot(c, Rx, Sy - bh, w * 0.07 * pulse + w * 0.02, rgb, 0.9);
    } else if (skill == 2){     //레이져: 양 어깨 레이저 발사기, 마젠타 렌즈
        [Lx, Rx].forEach(function(px){
            var ew = w * 0.08, eh = h * 0.17;
            c.fillStyle = metalGrad(c, px - ew, Sy - eh, px + ew, Sy);
            c.beginPath(); c.moveTo(px - ew / 2, Sy); c.lineTo(px - ew * 0.35, Sy - eh); c.lineTo(px + ew * 0.35, Sy - eh); c.lineTo(px + ew / 2, Sy); c.closePath(); c.fill(); c.stroke();
            c.globalCompositeOperation = 'lighter';
            glowDot(c, px, Sy - eh, w * 0.055 * pulse + w * 0.015, rgb, 0.95);
            c.globalCompositeOperation = 'source-over';
        });
    } else if (skill == 3){     //폭멸탄: 등에 육각 폭탄 포드, 충전될수록 빨리 깜빡임
        var cx = x + w * (0.5 + shift), cy = y + h * 0.34, r = w * 0.11;
        c.fillStyle = metalGrad(c, cx - r, cy - r, cx + r, cy + r);
        c.beginPath();
        for (var i = 0; i < 6; i++){ var a = Math.PI / 6 + i * Math.PI / 3; c[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * r, cy + Math.sin(a) * r); }
        c.closePath(); c.fill(); c.stroke();
        var rate = 0.15 + Math.min(0.8, (laser_charge_total_time || 0) / 40);
        var on = Math.sin(gameTime * rate) > 0;
        c.globalCompositeOperation = 'lighter';
        glowDot(c, cx, cy, r * (on ? 0.9 : 0.5), rgb, on ? 0.95 : 0.5);
    } else if (skill == 4){     //이온포: 왼쪽 어깨 위 큰 포신, 충전될수록 커지는 시안 코어
        var cw = w * 0.13, ch = h * 0.38;
        c.fillStyle = metalGrad(c, Lx - cw, Sy - ch, Lx + cw, Sy);
        c.fillRect(Lx - cw / 2, Sy - ch, cw, ch);
        c.strokeRect(Lx - cw / 2, Sy - ch, cw, ch);
        for (var k = 1; k <= 3; k++){ var ry = Sy - ch * k / 4; c.beginPath(); c.moveTo(Lx - cw / 2, ry); c.lineTo(Lx + cw / 2, ry); c.stroke(); }
        var charge = Math.min(1, (laser_charge_total_time || 0) / 25);
        c.globalCompositeOperation = 'lighter';
        glowDot(c, Lx, Sy - ch, w * (0.05 + 0.1 * charge) * (0.85 + 0.15 * pulse), rgb, 0.95);
    } else if (skill == 5){     //미사일: 양 어깨 미사일 포드(위에서 본 탄두 6발)
        [Lx, Rx].forEach(function(px){
            var pw = w * 0.15, ph = h * 0.12, top = Sy - ph * 0.8;
            c.fillStyle = metalGrad(c, px - pw, top, px + pw, top + ph);
            c.fillRect(px - pw / 2, top, pw, ph); c.strokeRect(px - pw / 2, top, pw, ph);
            for (var rI = 0; rI < 2; rI++) for (var cI = 0; cI < 3; cI++){
                var mx = px - pw / 2 + pw * (cI + 0.5) / 3, my = top + ph * (rI + 0.5) / 2;
                c.fillStyle = 'rgba(' + rgb + ',0.95)';
                c.beginPath(); c.arc(mx, my, Math.max(1.5, pw * 0.09), 0, Math.PI * 2); c.fill();
            }
        });
    }
    c.restore();

    //무기를 바꾸면 기체 둘레에 잠깐 빛 고리
    if (lastGearSkill !== skill){ lastGearSkill = skill; gearFlashUntil = gameTime + 22; }
    if (gameTime < gearFlashUntil){
        var t = 1 - (gearFlashUntil - gameTime) / 22;
        c.save();
        c.globalCompositeOperation = 'lighter';
        c.strokeStyle = 'rgba(' + rgb + ',' + (0.9 * (1 - t)).toFixed(3) + ')';
        c.lineWidth = 4;
        c.beginPath(); c.arc(x + w / 2, y + h / 2, w * (0.35 + 0.4 * t), 0, Math.PI * 2); c.stroke();
        c.restore();
    }
}

//////////////////카메라(시점): 평소엔 도로 가운데를 보고 날다가,
//적이 가까이 다가오면 그 적이 있는 쪽 건물을 바라보듯 시점이 돌아가고, 가끔은 스스로 좌우를 살핌
var camX = 0, camY = 0, camRoll = 0, camZoom = 1, camKick = 0;
//카메라 장면: 일정 시간마다 바뀜 (x: 좌우 시선, y: 위아래 시선, roll: 기울기, zoom: 화각)
var CAM_SHOTS = [
    { name: 'center', x: 0,    y: 0,   roll: 0,     zoom: 1.0 },
    { name: 'sweep',  x: 'sw', y: 10,  roll: 'sw',  zoom: 1.0 },   //좌우로 천천히 훑음
    { name: 'left',   x: 140,  y: 0,   roll: 0.06,  zoom: 1.0 },   //왼쪽 건물 바라보기
    { name: 'right',  x: -140, y: 0,   roll: -0.06, zoom: 1.0 },   //오른쪽 건물 바라보기
    { name: 'low',    x: 0,    y: 110, roll: 0,     zoom: 1.05 },  //낮은 시선(하늘/천장이 넓게)
    { name: 'high',   x: 0,    y: -90, roll: 0,     zoom: 0.95 },  //높은 시선(바닥 도시가 넓게)
    { name: 'roll',   x: 40,   y: 0,   roll: 'rl',  zoom: 1.0 },   //천천히 기우뚱
    { name: 'speed',  x: 0,    y: 20,  roll: 0,     zoom: 1.25 }   //속도감(화각 넓게)
];
var camShot = CAM_SHOTS[0], camShotUntil = 600;
function gdCamera(){
    var W = theCanvas.clientWidth, H = theCanvas.clientHeight;
    //장면 바꾸기 (약 6~10초마다, 같은 장면 연속 안 함)
    if (gameTime > camShotUntil){
        var next = camShot;
        while (next == camShot) next = CAM_SHOTS[Math.floor(Math.random() * CAM_SHOTS.length)];
        camShot = next;
        camShotUntil = gameTime + 300 + Math.floor(Math.random() * 200);
    }
    var tx = camShot.x, ty = camShot.y, tr = camShot.roll, tz = camShot.zoom;
    if (tx == 'sw') tx = Math.sin(gameTime / 90) * 160;
    if (tr == 'sw') tr = -Math.sin(gameTime / 90) * 0.07;
    if (tr == 'rl') tr = Math.sin(gameTime / 70) * 0.1;

    //가까이 다가온 적이 있으면 그쪽을 바라봄(최우선)
    var best = null, bestSize = 0;
    for (var i = 0; i < enemy_array.length; i++){
        var e = enemy_array[i];
        if (!e || e.enemyx == null || e.enemyy == null || e.enemy_type == 4 || e.enemy_type == 5) continue;
        var size = (e.enemyw || 40) * ((e.Edistance || 5) / 5);
        var near = (e.enemyy > H * 0.4) || size > W * 0.16;
        if (near && size > bestSize){ bestSize = size; best = e; }
    }
    if (best){
        var ex = best.enemyx + (best.enemyw || 0) / 2;
        if (ex < W * 0.42){ tx = 170; tr = 0.05; }
        else if (ex > W * 0.58){ tx = -170; tr = -0.05; }
        ty = 0; tz = 1.0;
    }
    //좌우로 움직이면 그 방향으로 기울어짐(비행기 선회 느낌)
    tr += Math.max(-0.08, Math.min(0.08, -pmovex * 0.012));
    //회피/파워업 순간 화각이 잠깐 넓어짐
    camKick *= 0.9;
    tz += camKick;

    camX += (tx - camX) * 0.025;
    camY += (ty + 12 * Math.sin(gameTime / 150) - camY) * 0.025;
    camRoll += (tr - camRoll) * 0.04;
    camZoom += (tz - camZoom) * 0.04;
    cityEnd_x = camX;
    cityEnd_y = camY;
}


//////////////////공격 방향: 움직이는 방향으로 발사, 멈춰 있으면 앞(진행 방향)으로
var DIR_VEC = { 'R':[1,0], 'RD':[0.71,0.71], 'D':[0,1], 'LD':[-0.71,0.71], 'L':[-1,0], 'LU':[-0.71,-0.71], 'U':[0,-1], 'RU':[0.71,-0.71] };
function gdShotTarget(){
    if (aimX != null) return { x: aimX, y: aimY };   //조준점(관역)으로 발사
    if (joy.mouse && joy.active) return { x: joy.x, y: joy.y };   //(PC 마우스) 커서 쪽으로 발사
    var px = playerX + playerWidth / 2, py = playerY + playerHeight * 0.3;
    var vx = 0, vy = 0;
    if (ONE_HAND){
        if (joy.active){
            var dx = joy.x - joy.bx, dy = joy.y - joy.by, d = Math.sqrt(dx * dx + dy * dy);
            if (d >= JOY_DEAD){ vx = dx / d; vy = dy / d; }
        }
    } else {
        var moving = (pmovex != 0 || pmovey != 0) && isKeyCode != "81" && isKeyCode != null;
        if (moving && DIR_VEC[wayBefore]){ vx = DIR_VEC[wayBefore][0]; vy = DIR_VEC[wayBefore][1]; }
    }
    if (vx == 0 && vy == 0){
        return { x: theCanvas.clientWidth / 2 + cityEnd_x, y: theCanvas.clientHeight / 4 + cityEnd_y };   //앞으로
    }
    return { x: px + vx * 1200, y: py + vy * 1200 };
}

//////////////////새 기체 추진기 불꽃
//기체 그림(정사각형) 안에서 분사구 위치(비율). 자세별로 다름.
var THRUST_POINTS = {
    back: [[0.44,0.30,1],[0.56,0.30,1],[0.40,0.95,0.65],[0.60,0.95,0.65]],
    right:[[0.45,0.27,1],[0.55,0.29,1],[0.27,0.93,0.6],[0.43,0.95,0.6]],
    left: [[0.55,0.27,1],[0.45,0.29,1],[0.73,0.93,0.6],[0.57,0.95,0.6]]
};
function drawThrusters(x, y, w, h){
    if (status != 2) return;
    if (playerImage == noneImage || playerImage == explosionImage01 || playerImage == player_warp) return;
    var pose = 'back', ang = 0, lvl = 0.38;
    if (playerImage == player_360 || playerImage == player_45){ pose = 'right'; ang = 0.5; }
    else if (playerImage == player_180 || playerImage == player_135){ pose = 'left'; ang = -0.5; }
    if (wayBefore == 'U' || wayBefore == 'LU' || wayBefore == 'RU') lvl = 0.7;
    else if (wayBefore == 'D' || wayBefore == 'LD' || wayBefore == 'RD') lvl = 0.16;
    if (pmovex == 0 && pmovey == 0 && !(joy && joy.dir != null)) lvl = 0.3;
    var flick = 0.82 + Math.random() * 0.36;
    var dl = damageLevel(); if (dl >= 0.4 && Math.random() < 0.3 * dl) flick *= 0.15 + Math.random() * 0.4;   //고장 난 엔진: 가끔 푸슉 꺼짐
    var pts = THRUST_POINTS[pose];
    Context.save();
    Context.globalCompositeOperation = 'lighter';
    for (var i = 0; i < pts.length; i++){
        var p = pts[i];
        var px = x + w * p[0], py = y + h * p[1];
        var len = h * lvl * p[2] * flick, wid = w * 0.075 * p[2];
        Context.save();
        Context.translate(px, py);
        Context.rotate(ang);
        var gr = Context.createLinearGradient(0, 0, 0, len);
        gr.addColorStop(0, FEM ? 'rgba(255,240,250,0.95)' : 'rgba(235,250,255,0.95)');
        gr.addColorStop(0.22, FEM ? 'rgba(255,120,200,0.75)' : 'rgba(120,210,255,0.75)');
        gr.addColorStop(1, FEM ? 'rgba(255,40,140,0)' : 'rgba(30,110,255,0)');
        Context.fillStyle = gr;
        Context.beginPath();
        Context.moveTo(-wid / 2, 0);
        Context.quadraticCurveTo(-wid * 0.7, len * 0.45, 0, len);
        Context.quadraticCurveTo(wid * 0.7, len * 0.45, wid / 2, 0);
        Context.closePath();
        Context.fill();
        var core = Context.createRadialGradient(0, 0, 0, 0, 0, wid * 1.3);
        core.addColorStop(0, 'rgba(255,255,255,0.9)');
        core.addColorStop(1, FEM ? 'rgba(255,110,200,0)' : 'rgba(90,190,255,0)');
        Context.fillStyle = core;
        Context.beginPath(); Context.arc(0, 0, wid * 1.3, 0, Math.PI * 2); Context.fill();
        Context.restore();
    }
    Context.restore();
}

//조이스틱과 한손 버튼 그리기
function drawOneHandControls(){
    Context2.save();
    Context2.globalAlpha = (ls_CColor == 'red') ? 0.85 : 0.55;
    if (ownedWeapons.length < 2) Context2.globalAlpha *= 0.4;   //무기 아이템 2개 이상 먹기 전엔 흐리게(잠김)
    Context2.lineWidth = 2;
    Context2.strokeStyle = "rgba(160,225,255,0.9)";
    Context2.fillStyle = "rgba(10,20,35,0.35)";
    var wShow = gdWeaponBtnOn();   //메인화면 상단 "버튼"이 켜져 있을 때만 무기변경 버튼을 보여줌
    if (wShow) [[btn03X,btn03Y,btn03R]].forEach(function(b){
        Context2.beginPath(); Context2.arc(b[0], b[1], b[2], 0, Math.PI*2); Context2.fill(); Context2.stroke();
        Context2.beginPath(); Context2.arc(b[0], b[1], b[2] - 10, 0, Math.PI*2); Context2.strokeStyle = "rgba(160,225,255,0.35)"; Context2.stroke(); Context2.strokeStyle = "rgba(160,225,255,0.9)";
    });
    var korean = (ls_VColor == "yellow");
    Context2.fillStyle = "#ffffff";
    Context2.textAlign = "center";
    Context2.textBaseline = "middle";
    Context2.font = "bold 32px Arial";
    var wLock = ownedWeapons.length < 2;

    if (wShow) Context2.fillText(korean ? "무기변경" : "WEAPON", btn03X, btn03Y - (wLock ? 12 : 0));
    if (wShow && wLock){ Context2.font = "bold 20px Arial"; Context2.fillText(ownedWeapons.length + " / 2", btn03X, btn03Y + 22); }
    Context2.globalAlpha = (ls_CColor == 'red') ? 0.85 : 0.55;

    if (joy.active && wShow){   //"버튼"이 꺼져 있으면 방향(조이스틱) 표시도 안 함 (조작은 그대로)
        Context2.globalAlpha = 0.5;
        Context2.beginPath(); Context2.arc(joy.bx, joy.by, JOY_MAX, 0, Math.PI*2); Context2.stroke();
        Context2.globalAlpha = 0.75;
        var kx = joy.x, ky = joy.y;
        Context2.beginPath(); Context2.arc(kx, ky, 34, 0, Math.PI*2);
        Context2.fillStyle = "rgba(63,211,255,0.35)"; Context2.fill(); Context2.stroke();
    }

    //시작할 때 조작 안내
    if (gameTime < 400 && !joy.active){
        Context2.globalAlpha = 0.9;
        Context2.font = "bold 26px Arial";
        Context2.fillStyle = "#ffffff";
        Context2.fillText(korean ? "화면을 누른 채로 끌면 이동" : "Hold & drag to move", maxX/2, maxY*0.8);
        Context2.font = "22px Arial";
        Context2.fillText(korean ? "누르고 있는 동안 자동 공격" : "Auto-fire while holding", maxX/2, maxY*0.8 + 40);
    }
    Context2.restore();
}

layoutControls();



/////////////////////////////////////////게임 관련 상태 설정 시작////////////////////////////////////////
//초기 게임 상태
var ini_status = 1;  //1:Start,   2:ing,  3:Pause
//기본 게임 프래임
var ini_gameFrame = 45 + parseInt(Math.random()*15);  //60프레임
//진행시간(=거리)
var init_gameTime = 0;
//var gameTime = 5000;
var gameTime = 0;
var init_gameScore = 0;
var gameScore = 0;
//화면 타이머 id
var init_Timer_Id = 0;  //var Timer_Id = setInterval(drawScreen, 1000/gameFrame); <= 재일 처음 시작시에는 움지기지 않는다.
var Timer_Id = 0;
//게임 배경의 진행 시점(목적지)
//var init_cityEnd_size = 100;       //게임 진행 방향 타겟 사이즈
var init_cityEnd_size = 100;       //게임 진행 방향 타겟 사이즈
var init_cityEnd_x = 0;            //게임 진행 방향 타겟 x좌표
var init_cityEnd_y = 0;            //게임 진행 방향 타겟 y좌표
var init_Pdistance = 0;            //게임 진행 방향 타겟에서 플레이어까지 거리(플레이어 원근 설정을 위해)
var init_Edistance = 0;            //게임 진행 방향 타켓에서 적까지의 거리

//게임 계속 or 종료 버튼
//화면 가운데 배치용 (가상 화면 크기 기준)
function scrW(){ return (typeof VIRTUAL_W != 'undefined' && VIRTUAL_W) ? VIRTUAL_W : ls_width; }
function scrH(){ return (typeof VIRTUAL_H != 'undefined' && VIRTUAL_H) ? VIRTUAL_H : ls_height; }
//다시 하기 / 나가기 / 이어하기 버튼: 화면 가운데에 나란히
var END_BW = 250, END_BH = 104, END_GAP = 36;
function endButtonsY(){ return scrH() * 0.5; }
function layoutEndButtons(){
    var W = scrW(), y = endButtonsY();
    button_play = new Path2D(); button_play.rect(W / 2 - END_GAP / 2 - END_BW, y, END_BW, END_BH);
    button_end = new Path2D(); button_end.rect(W / 2 + END_GAP / 2, y, END_BW, END_BH);
    button_continue = new Path2D(); button_continue.rect(W / 2 - 200, y + END_BH + 40, 400, END_BH);
}
function drawEndButton(x, y, w, h, label, hot){
    var c = Context;
    c.save();
    c.globalAlpha = 1; c.lineWidth = 3;
    var r = 18;
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
    c.fillStyle = hot ? 'rgba(200,30,50,0.75)' : 'rgba(10,20,35,0.7)'; c.fill();
    c.strokeStyle = hot ? 'rgba(255,140,150,0.95)' : 'rgba(160,225,255,0.9)'; c.stroke();
    c.fillStyle = '#ffffff'; c.font = 'bold 44px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(label, x + w / 2, y + h / 2 + 2);
    c.restore();
}
function drawEndScreen(){
    layoutEndButtons();
    var W = scrW(), y = endButtonsY();
    drawEndButton(W / 2 - END_GAP / 2 - END_BW, y, END_BW, END_BH, 'Retry', true);
    drawEndButton(W / 2 + END_GAP / 2, y, END_BW, END_BH, 'Exit', false);
    if (ls_DColor == "green") drawEndButton(W / 2 - 200, y + END_BH + 40, 400, END_BH, 'Continue', false);
}
//대사 자막: 화면 위쪽 가운데 반투명 상자에 크고 선명하게, 2.6초 동안 (한 프레임만 불려도 읽을 수 있게)
var gdCap = { text: '', until: 0, start: 0 };
function gdCaption(text, style, ms){   //ms: 떠 있는 시간 (관제 센터의 긴 안내용, 기본 2.6초)
    //바로 앞에 나온 자막과 같은 말이면 다시 띄우지 않음 (같은 상황이 이어져도 한 번만)
    if (!text || text == gdCap.text) return;
    var now = Date.now();
    if (gdCap.style == 'ctl' && style != 'ctl' && now < gdCap.until - 300) return;   //관제 센터 약점 안내 중에는 다른 자막이 덮지 않음
    gdCap.start = now; gdCap.text = text; gdCap.until = now + (ms || 2600); gdCap.style = style || '';
    gdFaceMaybe(style, ms, text);   //말하는 사람 얼굴 창: 특별한 때(스테이지 초반, 보스 출현, 클리어)에만 (조종사 왼쪽, 오퍼레이터 오른쪽)
}
//스테이지 플레이 중 얼굴 창은 화면을 가리지 않게 특별한 때에만 띄움
// - 스테이지 시작 후 약 25초 (gameTime < 1500)
// - 보스 출현: WARNING 표시가 뜬 뒤 약 7초 동안 나오는 대사
// - 스테이지 클리어 (gdVictory)
var gdFaceOpenUntil = 0, gdFaceSeen = {};
function gdFaceMaybe(style, ms, text){
    setTimeout(function(){   //(보스 출현 WARNING 표시가 자막과 같은 순간에 조금 늦게 붙는 경우가 있어 한 박자 뒤에 봄)
        try {
            if (!window.GDStory || !GDStory.hudFace) return;
            var now = Date.now();
            if (typeof popText !== 'undefined' && popText) for (var i = 0; i < popText.length; i++) { var p = popText[i]; if (p && p.t <= 3 && /WARNING/.test(p.text || '')) { gdFaceOpenUntil = now + 7000; break; } }
            var win = (typeof gdVictory !== 'undefined' && gdVictory);
            if (style == 'ctl') GDStory.hudFace('ctl', ms || 2600);   //관제 센터(관제원) 대사는 늘 오른쪽
            else {   //조종사·오퍼레이터(둘 다 기체 안, 왼쪽): 같은 대사는 처음 한 번만 얼굴 (게임에 집중하도록), 보스 출현·클리어 같은 특별한 때는 늘
                var first = !gdFaceSeen[text]; gdFaceSeen[text] = 1;
                if (first || now < gdFaceOpenUntil || win) GDStory.hudFace(style == 'op' ? 'op' : 'pilot', 2600);
            }
        } catch (e) {}
    }, 0);
}
//보스 약점 안내: 보스 WARNING 이 뜨고 몇 초 뒤, 콜로니 밖 관제 센터가 분석한 약점·대처법을 알려 줌 (자막 + 오퍼레이터 자리 얼굴 창)
//  (멀티: 호스트·게스트 모두 자기 화면의 WARNING 을 보고 각자 띄움)
var GD_BOSS_HINTS = [
    [/CHARON/, 'h_charon', '관제 센터 분석입니다. 수송함은 실어 온 로봇부터 내려보냅니다. 내려오는 로봇을 먼저 정리하고 본체를 노리십시오.'],
    [/FUSION LEGION/, 'h_legion', '분석 결과, 각 기체의 방어막이 꺼지는 순간에만 공격이 통합니다. 방어막이 깜빡이면 사격을 준비하십시오.'],
    [/CENTIPEDE/, 'h_centipede', '합체 형태는 머리로 크게 돌진합니다. 돌진 경로에서 먼저 비켜선 뒤 반격하십시오.'],
    [/GEMINI|TWINS/, 'h_twins', '쌍둥이 기체가 번갈아 공격합니다. 화력을 한 대에 모아 먼저 쓰러뜨리십시오.'],
    [/DRONE SQUADRON/, 'h_drone', '드론 편대입니다. 흩어지기 전에 한꺼번에 정리하는 것이 안전합니다.'],
    [/HEAVY ARSENAL/, 'h_arsenal', '포드가 빛나면 미사일이 나옵니다. 미사일은 사격으로 요격할 수 있으니, 피하기 어려우면 쏘아 떨어뜨리십시오.'],
    [/OBLITERATOR/, 'h_oblit', '팔 캐논이 빛나는 줄이 발사 경로입니다. 발사 직후 다시 충전하는 동안이 공격 기회로 보입니다.'],
    [/WILD RANGER/, 'h_ranger', '녹색 육각 방어막이 펼쳐지면 사격이 막힙니다. 방어막이 꺼질 때까지 피하면서 기다리십시오.'],
    [/TYRANT REX/, 'h_rex', '입에 불꽃이 모이면 정면이 위험합니다. 옆으로 비켜선 뒤 반격하십시오.'],
    [/VOID WARDEN/, 'h_warden', '쇠사슬 철퇴와 검기는 검으로 쳐 낼 수 있습니다. 쳐 내면 기체 체력도 회복됩니다.'],
    [/M\.A\.I LINK/, 'h_mailink', '체력이 절반 아래로 떨어지면 M.A.I 가 출력을 올립니다. 공격은 거세지지만 장갑도 약해지니 그때 밀어붙이십시오.'],
    [/OVERLORD/, 'h_overlord', '칼 돌진의 검기는 검으로 쳐 낼 수 있습니다. 쳐 내면 기체 체력이 회복됩니다. 대포 난사 때는 크게 움직이십시오.'],
    [/LEVIATHAN/, 'h_leviathan', '약점은 함교 관제탑의 새 문양입니다. 몸통 장갑은 거의 통하지 않으니 관제탑을 집중 공격하십시오.'],
    [/KRAKEN/, 'h_kraken', '갑각 팔로 몸을 감싼 동안은 공격이 통하지 않습니다. 팔을 펼칠 때를 노리십시오. 촉수 칼날은 검으로 막을 수 있습니다.'],
    [/ASSEMBLER/, 'h_assembler', '집게가 내리꽂히는 순간 검으로 받아치면 크게 휘청입니다. 휘청이는 동안 피해가 크게 들어갑니다.'],
    [/PROTOTYPE/, 'h_proto', '장갑을 두른 동안은 피해가 줄어듭니다. 칼날 검기를 검으로 튕겨 내면 크게 휘청이니, 그때 집중 공격하십시오.'],
    [/GRAVITON/, 'h_graviton', '던지는 파편이 닿는 순간 검으로 쳐 내면 본체로 되돌아가 큰 피해를 줍니다.'],
    [/ORBIT BREAKER/, 'h_orbit', '체력이 절반 아래로 떨어지면 추진기가 과열되며 가슴 노심이 열립니다. 그때가 가장 큰 기회입니다.'],
    [/SENTINEL/, 'h_sentinel', '레이저 그물에는 반드시 틈이 있습니다. 틈의 위치를 먼저 확인하고 움직이십시오.']
];
//관제원 목소리: sound/say/c_<이름>.wav (tools/make_voice_say.ps1 -CtlOnly 로 만듦). 말하는 동안 오른쪽 얼굴 창이 움직이게 __voiceBusyBy='op'
var gdCtlVoices = {}, GD_CTL_RATE = 1.12;   //관제원 목소리: 조금 빠르게 재생해 더 어리고 귀엽게 (만들 때 살짝 느리게 만들어 둠)
function gdCtlVoice(key){
    try {
        if (!window.GDAudio) return 0;
        var v = gdCtlVoices[key] || (gdCtlVoices[key] = GDAudio.sound(new Audio('./sound/say/c_' + key + '.wav?v=20270103c'), { volume: 0.95, voice: 'ctlGirl', noSeek: true, rate: GD_CTL_RATE }));
        try { for (var vk in gdSayVoices){ var vv = gdSayVoices[vk]; if (vv && vv.pause) vv.pause(); } } catch (e) {}   //하던 관제 말은 멈춤
        v.play();
        var d = (v._buf ? v._buf.duration : 0) / GD_CTL_RATE; if (!d) d = 5;
        window.__voiceBusyUntil = Date.now() + d * 1000 + 150; window.__voiceBusyBy = 'op';
        return d;
    } catch (e) { return 0; }
}
//관제원(관제 센터) 대사: 목소리 c_<key>.wav + 자막 + 오른쪽 얼굴 창. now=true 면 바로(하던 말을 끊고), 아니면 다른 말이 끝나길 기다림(최대 약 10초)
function gdCtlSay(key, text, now){
    var tries = 0;
    (function next(){
        if (status != 2) return;
        var busy = Math.max(gdCap.until || 0, window.__voiceBusyUntil || 0, window.__gdHintHold || 0) - Date.now();
        if (!now && busy > 0 && tries < 20){ tries++; setTimeout(next, Math.min(busy, 500) + 100); return; }
        var dur = gdCtlVoice(key);
        gdCap.until = 0; gdCap.text = ''; gdCaption(text, 'ctl', Math.max(4500, dur ? dur * 1000 + 600 : text.length * 95));
    })();
}
//관제원이 가끔 알려 주는 주요 정보: 스테이지마다 한 번, 시작하고 잠시 뒤 (보스전 중에는 안 함)
var GD_CTL_INTEL = {
    1: '관제 센터입니다. 파괴한 적이 떨어뜨리는 캡슐을 먹으면 무기 출력이 오릅니다. 놓치지 마십시오.',
    2: '관제 센터입니다. 공업 지구의 로봇들은 서로 합체할 수 있습니다. 흩어져 있을 때 하나씩 정리하십시오.',
    3: '관제 센터입니다. 관제 구역 포대는 정면을 노립니다. 한자리에 머물지 말고 계속 움직이십시오.',
    4: '관제 센터입니다. 터널의 거대 터빈 날개에는 닿지 마십시오. 날개 사이 틈으로 빠져나가야 합니다.',
    5: '관제 센터입니다. 돔 안쪽에서 약한 생체 신호가 잡힙니다. 기계 속에 사람이 있을지도 모릅니다.',
    6: '관제 센터입니다. 바닥의 기뢰는 부딪히면 크게 다칩니다. 가까이 오기 전에 쏘아 터뜨리십시오.',
    7: '관제 센터입니다. 공장 안 시민들의 생체 신호가 점점 약해지고 있습니다. 서둘러 주십시오.',
    8: '관제 센터입니다. 낙하 속도가 계속 빨라지고 있습니다. 표면 포대의 탄막에 주의하십시오.',
    9: '관제 센터입니다. 코어 주변 통신이 불안정합니다. 지금부터는 귀관의 판단을 믿겠습니다.'
};
var gdCtlIntelSeen = {};
setInterval(function(){
    try {
        if (status != 2 || typeof gdStage === 'undefined' || !GD_CTL_INTEL[gdStage] || gdCtlIntelSeen[gdStage]) return;
        if (typeof gameTime === 'undefined' || gameTime < 1500 || gameTime > 5000) return;
        if (finalBoss || foeShip || gdVictory || window.__gdBossOn) return;
        gdCtlIntelSeen[gdStage] = 1; gdCtlSay('i' + gdStage, GD_CTL_INTEL[gdStage]);
    } catch (e) {}
}, 1000);
//미리 불러 둠 (첫 안내가 늦지 않게)
setTimeout(function(){ try { GD_BOSS_HINTS.forEach(function(h){ if (window.GDAudio && !gdCtlVoices[h[1]]) gdCtlVoices[h[1]] = GDAudio.sound(new Audio('./sound/say/c_' + h[1] + '.wav?v=20270103c'), { volume: 0.95, voice: 'ctlGirl', noSeek: true, rate: GD_CTL_RATE }); }); ['mission'].forEach(function(k){ if (window.GDAudio && !gdCtlVoices[k]) gdCtlVoices[k] = GDAudio.sound(new Audio('./sound/say/c_' + k + '.wav?v=20270103c'), { volume: 0.95, voice: 'ctlGirl', noSeek: true, rate: GD_CTL_RATE }); }); } catch (e) {} }, 2500);
var gdBossHintSeen = {};
setInterval(function(){
    try {
        if (typeof popText === 'undefined' || !popText || status != 2) return;
        for (var i = 0; i < popText.length; i++) {
            var p = popText[i]; if (!p || p.t > 6 || !/WARNING/.test(p.text || '')) continue;
            var key = (typeof gdStage !== 'undefined' ? gdStage : 0) + ':' + p.text; if (gdBossHintSeen[key]) continue; gdBossHintSeen[key] = 1;
            var hint = null; for (var k = 0; k < GD_BOSS_HINTS.length; k++) if (GD_BOSS_HINTS[k][0].test(p.text)) { hint = GD_BOSS_HINTS[k]; break; }
            if (!hint) continue;
            (function (H) { var h = H[2];
                var tries = 0;
                setTimeout(function next(){   //보스 등장 대사가 끝난 뒤에 (다른 자막·음성이 있으면 잠시 기다림, 최대 약 8초)
                    if (status != 2) return;
                    var now = Date.now(), busy = Math.max(gdCap.until || 0, window.__voiceBusyUntil || 0, window.__gdHintHold || 0) - now;   //__gdHintHold: 보스 등장 장면(대화)이 이어지는 동안 안내를 미룸
                    if (busy > 0 && tries < 28) { tries++; setTimeout(next, Math.min(busy, 500) + 100); return; }
                    var dur = gdCtlVoice(H[1]);   //관제원 목소리 (귀엽고 어린 여성, 남·여 조종사 공통)
                    gdCap.text = ''; gdCaption(h, 'ctl', Math.max(4500, dur ? dur * 1000 + 600 : h.length * 95));
                }, 4200);
            })(hint);
        }
    } catch (e) {}
}, 250);
function drawCaption(){
    var now = Date.now();
    if (!gdCap.text || now > gdCap.until) return;
    var c = Context, W = scrW();
    var fin = Math.min(1, (now - gdCap.start) / 180), fout = Math.min(1, (gdCap.until - now) / 350), a = Math.min(fin, fout);
    c.save();
    c.globalAlpha = a; c.globalCompositeOperation = 'source-over';
    var OP = gdCap.style == 'op';   //관제(오퍼레이터) 대사: 초록빛 글씨 + "관제" 표시로 플레이어 대사와 구별
    var CT = gdCap.style == 'ctl';   //콜로니 밖 관제 센터(보스 약점 안내): 금빛 글씨 + "관제 센터" 표시
    var label = OP ? '관제 ' : CT ? '관제 센터 ' : '';
    c.font = 'bold 26px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle';
    //맨 위 가운데(점수 표시와 POWER 표시 사이)에 작게: 플레이 화면을 가리지 않음
    //긴 대사(조작 안내 등)는 두 줄로: 가운데 근처 띄어쓰기에서 나눔
    var full = label + gdCap.text, maxW = W - 380, lines = [full];
    if (c.measureText(full).width + 46 > maxW) {
        var mid = Math.floor(full.length / 2), cut = -1;
        for (var d = 0; d < mid && cut < 0; d++) { if (full[mid + d] == ' ') cut = mid + d; else if (full[mid - d] == ' ') cut = mid - d; }
        if (cut > 0) lines = [full.slice(0, cut), full.slice(cut + 1)];
    }
    var lw = 0; lines.forEach(function (s) { lw = Math.max(lw, c.measureText(s).width); });
    var tw = Math.min(maxW, lw + 46), bh = 14 + lines.length * 30, x = W / 2 - tw / 2, y = 12 - (1 - fin) * 8;
    var r = 12;
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + tw, y, x + tw, y + bh, r); c.arcTo(x + tw, y + bh, x, y + bh, r); c.arcTo(x, y + bh, x, y, r); c.arcTo(x, y, x + tw, y, r); c.closePath();
    c.fillStyle = 'rgba(4,10,22,0.6)'; c.fill();
    var edge = CT ? 'rgba(255,210,110,0.9)' : OP ? 'rgba(110,255,170,0.9)' : (FEM ? 'rgba(255,120,180,0.9)' : 'rgba(120,210,255,0.9)');
    c.lineWidth = 2; c.strokeStyle = edge; c.stroke();
    //말하는 사람 표시(왼쪽 작은 막대)
    c.fillStyle = edge; c.fillRect(x + 10, y + 11, 4, bh - 22);
    c.lineWidth = 4; c.strokeStyle = 'rgba(0,0,0,0.85)'; c.lineJoin = 'round';
    c.fillStyle = CT ? '#ffe4a0' : OP ? '#9dffc6' : '#ffffff';
    for (var li = 0; li < lines.length; li++) {
        var ly = y + 7 + 15 + li * 30;
        c.strokeText(lines[li], W / 2 + 5, ly, tw - 34); c.fillText(lines[li], W / 2 + 5, ly, tw - 34);
    }
    c.restore();
}
//상황 대사: 게임 중 알맞은 때에 한마디 (자막 + 기체 02 는 기기 음성이 좋으면 목소리도)
// - 다른 대사가 떠 있으면 끼어들지 않음, 대사끼리 최소 4초 간격, 같은 종류는 20초(기본) 안에 반복 안 함
var gdSayLast = {}, gdSayAny = 0, gdSayVoices = {};
//관제(오퍼레이터) 대사: 존댓말, 빠르고 긴박하게 (tools/make_voice_say.ps1 의 목소리 파일과 같은 글)
var GD_OPS = {
    pup: '출력 상승 확인! 기체가 가벼워졌습니다!', pmax: '최대 출력입니다! 전부 쓸어버리세요!',
    sword: '검 출력 강화! 더 깊이 베어집니다!', melee: '근접전입니다! 검을 사용하세요!',
    jet: '경고! 전투기 편대가 접근합니다!', intercept: '미사일 요격 성공! 좋습니다!',
    clash: '칼날 충돌! 밀리면 안 됩니다!', clashheal: '검이 맞부딪쳤습니다! 체력이 회복됩니다!', parry: '막아냈습니다! 지금 반격하세요!',
    lock: '폭열탄 부착! 곧 폭발합니다!', dash: '회피 성공! 아슬아슬했습니다!',
    lv: '적 전력 증가! 집중하세요!', boss1: '보스 격파 확인! 적 수송함이 앞으로 도주합니다!',
    boss2: '두 번째 보스 격파! 조금만 더 버티세요!', crit: '위험합니다! 기체 손상이 심각합니다!',
    score: '좋습니다! 이대로 M.A.I까지 돌파하세요!',
    //초반 조작 안내 (게임 시작 후 약 1분 반 동안 랜덤 순서로 하나씩)
    tip_move: '누른 채로 끌면 이동, 누르는 동안 자동 사격합니다!',
    tip_move_pc: '스페이스 키를 누르면 무기가 발사됩니다!',   //윈도우 PC(터치 없음)에서는 tip_move 대신
    tip_dodge: '회피는 같은 방향으로 두 번 빠르게 미세요!',
    tip_sword: '적이 가까이 오면 좌우로 밀어 검으로 베세요!',
    tip_parry: '적이 칼을 들 때 먼저 베면 받아칠 수 있습니다!',
    tip_clash: '적과 검을 맞부딪치면 체력이 회복됩니다!',
    tip_weapon: '특수 무기 아이템을 먹으면 무기가 변경됩니다!',
    tip_capsule: '에너지 캡슐을 먹으면 출력이 올라갑니다!',
    tip_missile: '적 미사일은 공격으로 요격할 수 있습니다!',
    mission: '미션 성공! 정말 훌륭합니다!',
    wrail: '레일건 장착! 관통탄 사격 가능합니다!', wlaser: '레이저 장착! 드론 레이저 지원합니다!', wbomb: '폭열탄 장착! 강력한 폭발 공격입니다!',
    wion: '이온포 장착! 충전 후 발사하세요!', wmissile: '미사일 장착! 유도 미사일 발사 가능합니다!',
    tip_aim: '손을 떼면! 타겟이 도로 끝 원거리로 돌아갑니다!',   //처음 무기 아이템을 먹었을 때 한 번 (초반 안내에도 나옴)
    tip_lock: '누른 채로 적을 조준하면! 손을 뗄 때까지 그 적을 계속 공격합니다!',
    tip_lock_pc: '스페이스를 누른 채 적을 조준하면! 뗄 때까지 그 적을 계속 공격합니다!',
    tip_retarget: '타겟을 바꾸려면! 손을 뗐다가 다시 조준하세요!',
    tip_lockon: '타겟 포착! 손을 떼기 전까지 자동으로 계속 추적합니다!',   //처음 적을 잠갔을 때 한 번
    revive: '부활 아이템 확보! 예비 기체가 추가됩니다!',
    city: '도시 구역 진입! 생체 반응이 없습니다!',   //스테이지 1 출격 직후 한 번
    lockon: '자동 타겟 LOCK ON!'   //초반에 적을 잠갔을 때 가끔 (조작 익히기용)
};
var GD_TIPS_FIRST = [IS_PC_CONTROL ? 'tip_move_pc' : 'tip_move', 'tip_aim', IS_PC_CONTROL ? 'tip_lock_pc' : 'tip_lock', 'tip_retarget'];   //(조준 조작) 처음 순서대로 먼저 안내
var GD_TIPS = ['tip_dodge', 'tip_sword', 'tip_parry', 'tip_clash', 'tip_weapon', 'tip_capsule', 'tip_missile'];   //윈도우 PC 는 스페이스 키 발사 안내
function gdSay(key, maleText, femText, cool){
    if (ls_VColor != 'yellow' || status != 2) return;
    var now = Date.now(), base = key.replace(/[0-9]+$/, '');
    if (now < gdCap.until) return;
    if (now - gdSayAny < 4000) return;
    if (gdSayLast[key] && now - gdSayLast[key] < (cool || 20000)) return;
    //플레이어가 말하는 중이면 겹치지 않게: 중요한 대사(보스/위기)만 끝난 뒤로 미루고 나머지는 건너뜀
    if (now < (window.__voiceBusyUntil || 0)) {
        if ((base == 'boss1' || base == 'boss2' || base == 'crit') && !gdSayLast['wait_' + key]) {
            gdSayLast['wait_' + key] = now;
            setTimeout(function(){ gdSay(key, maleText, femText, cool); }, window.__voiceBusyUntil - now + 200);
        }
        return;
    }
    var text = GD_OPS[base] || (FEM ? femText : maleText);
    if (text == gdCap.text) return;
    gdSayLast[key] = now; gdSayAny = now;
    gdCaption(text, 'op');
    //목소리: 플레이어와 반대 성별의 젊은 관제 (기체 01 -> 여성 관제, 기체 02 -> 남성 관제)
    var v = gdSayVoice(base, text);
    if (v) {
        try { v.play(); } catch (e) {}
        var d = (v.fb && v.fb._buf) ? v.fb._buf.duration / (v.fb.rate || 1) : 2.2;
        //기기 음성으로 말할 때는 (PC 에서 천천히 말하므로) 글자 수로 길이를 어림해 다음 대사가 끊지 않게
        if (GDVoice.available(v.male)) d = Math.max(d, text.replace(/[\s!?,.…]/g, '').length * 0.17 / GDVoice.rateScale(v.rate || 1.4, v.male) + 0.5);
        window.__voiceBusyUntil = now + d * 1000 + 150; window.__voiceBusyBy = 'op';
    }
}
var GD_SAY_KEYS = ['pup', 'pmax', 'sword', 'melee', 'jet', 'intercept', 'clash', 'clashheal', 'parry', 'lock', 'dash', 'lv', 'boss1', 'boss2', 'crit', 'score',
    'tip_move', 'tip_move_pc', 'tip_dodge', 'tip_sword', 'tip_parry', 'tip_clash', 'tip_weapon', 'tip_capsule', 'tip_missile', 'mission', 'wrail', 'wlaser', 'wbomb', 'wion', 'wmissile', 'tip_aim', 'tip_lock', 'tip_lock_pc', 'tip_retarget', 'tip_lockon', 'revive', 'city', 'lockon'];
//무기 아이템을 먹으면 관제가 장착한 무기를 알려줌 (다른 대사 대기/쿨타임과 상관없이 바로)
var WEAPON_SAY = { 1: 'wrail', 2: 'wlaser', 3: 'wbomb', 4: 'wion', 5: 'wmissile' };
function gdSayWeapon(w){
    var k = WEAPON_SAY[w]; if (!k) return;
    gdCap.until = 0; gdSayAny = 0; delete gdSayLast[k];
    window.__voiceBusyUntil = 0; gdCap.text = '';   //하던 말/자막보다 새 무기 안내를 먼저

    gdSay(k, '', '', 1);
}
//다른 대사를 끊고 바로 말함 (부활 아이템 등)
function gdSayNow(k){
    gdCap.until = 0; gdSayAny = 0; delete gdSayLast[k];
    window.__voiceBusyUntil = 0; gdCap.text = '';
    gdSay(k, '', '', 1);
}
//검 충돌 관제 대사: 근접전 중에는 다른 자막·대사가 거의 늘 떠 있어서 보통 대사(gdSay)는 건너뛰어졌음 -> 바로 끊고 말함
function gdSayClash(k, cool){
    if (ls_VColor != 'yellow' || status != 2) return;
    var now = Date.now();
    if (gdSayLast[k] && now - gdSayLast[k] < cool) return;
    try { for (var vk in gdSayVoices){ var vv = gdSayVoices[vk]; if (vv && vv.pause) vv.pause(); } } catch (e) {}   //하던 관제 말은 멈춤 (겹치지 않게)
    gdSayNow(k);
}
//처음 무기를 먹었을 때: 무기 안내가 끝나면 이어서 "손을 떼면 타겟이 중앙 원거리로 수렴합니다" (못 말하면 잠시 뒤 다시, 약 10초까지)
function gdSayAimTip(){
    var tries = 0;
    (function next(){
        if (status != 2 || gdSayLast['tip_aim']) return;
        var now = Date.now(), wait = Math.max(window.__voiceBusyUntil || 0, gdCap.until || 0) - now;
        if (wait > 0 && tries < 20){ tries++; setTimeout(next, Math.min(wait, 1500) + 250); return; }
        gdSayNow('tip_aim');
    })();
}
function gdSayVoice(vk, text){
    if (!window.GDVoice || !window.GDAudio || GD_SAY_KEYS.indexOf(vk) < 0) return null;
    if (gdSayVoices[vk]){ if (text) gdSayVoices[vk].text = text; return gdSayVoices[vk]; }   //미리 불러둔 것에 실제 대사 글을 넣음
    //관제 목소리는 플레이어와 반대 성별: 기체 01 -> 젊은 여성 관제(f_), 기체 02 -> 젊은 남성 관제(m_, 조금 낮춰 재생)
    var opFemale = !FEM;
    var fb = GDAudio.sound(new Audio('./sound/say/' + (opFemale ? 'f_' : 'm_') + vk + '.wav?v=20270103'),
        opFemale ? { volume: 0.9, voice: 'opFemale', noSeek: true, rate: 1 } : { volume: 1, voice: 'opMale', noSeek: true, rate: 0.72 });   //(깨끗한 관제 음색) 남성은 0.72배로 낮춰 확실한 남성 음색
    return (gdSayVoices[vk] = GDVoice.line(text, opFemale ? 1.3 : 0.8, opFemale ? 1.4 : 1.1, fb, !opFemale));   //(남성 관제가 너무 빨라 이상하던 문제) 남성은 1.4 -> 1.1 빠르기
}
//첫 대사가 늦지 않게 목소리 파일을 미리 불러둠
setTimeout(function(){ try { GD_SAY_KEYS.forEach(function(k){ gdSayVoice(k, ''); }); } catch (e) {} }, 1500);
//매 프레임: 상황 변화를 보고 대사 (레벨 상승, 근접전 시작, 전투기 출현, 보스 격파, 위기, 점수)
var gdStory = { lv: 0, melee: false, jets: false, b1: 0, b2: 0, life: 99, score: 0 };
function gdStoryTick(){
    if (status != 2 || player_size > 140) return;
    //초반 조작 안내: 출격 후 3초부터 약 10초마다 하나씩, 섞인 순서로 (다른 대사 중이면 다음 기회에)
    if (!gdStory.tipStart) { gdStory.tipStart = Date.now(); gdStory.tips = GD_TIPS_FIRST.concat(GD_TIPS.slice().sort(function(){ return Math.random() - 0.5; })); gdStory.tipNext = gdStory.tipStart + (gdStage < 2 ? 6500 : 3000); gdStory.city = gdStage < 2 ? 1 : 0; gdStory.lockN = 0; gdStory.lockSaid = 0; }
    //스테이지 1 출격 직후: 관제 "도시 구역 진입! 생체 반응 없음!" (다른 대사 중이면 잠시 뒤, 8초 안에 못 하면 생략)
    if (gdStory.city === 1 && Date.now() - gdStory.tipStart > 900){
        if (Date.now() - gdStory.tipStart > 8000) gdStory.city = 2;
        else { gdSay('city', '', '', 1); if (gdSayLast['city']) gdStory.city = 2; }
    }
    //초반(스테이지 1 약 2분 안)에 적을 잠그면 가끔: 관제 "자동 타겟 LOCK ON!" + 잠긴 적 위에 LOCK ON 글자 (최대 3번, 25초 이상 띄워서)
    var LN = gdStory.lockNew;
    if (LN){
        if (Date.now() - LN.at > 1500) gdStory.lockNew = null;   //바로 말 못 하면 이번엔 건너뜀
        else if (gdStage < 2 && gameTime < 6000 && gdStory.lockN < 3 && Date.now() - gdStory.lockSaid > 25000 && (gdStory.lockN === 0 || Math.random() < 0.5)){
            gdSay('lockon', '', '', 1);
            if (gdSayLast['lockon'] && gdSayLast['lockon'] >= LN.at){
                gdStory.lockN++; gdStory.lockSaid = Date.now(); gdStory.lockNew = null;
                try { var lr = enemyRect(LN.q); if (lr) popText.push({ x: lr.x + lr.w / 2, y: lr.y - 12, text: 'LOCK ON', t: 0, col: '#ff6a6a' }); } catch (e) {}
            }
        } else gdStory.lockNew = null;
    }
    if (gdStory.tips.length && Date.now() >= gdStory.tipNext && Date.now() - gdStory.tipStart < 100000) {
        var tk = gdStory.tips[0];
        gdSay(tk, '', '', 1);
        if (gdSayLast[tk]) { gdStory.tips.shift(); gdStory.tipNext = Date.now() + 10000; }   //말했으면 다음 안내는 10초 뒤
        else gdStory.tipNext = Date.now() + 1500;                                          //못 말했으면 잠시 뒤 다시
    }
    if (gdStory.lockTip === 1){ gdSay('tip_lockon', '', '', 1); if (gdSayLast['tip_lockon']) gdStory.lockTip = 2; }   //처음 타겟을 잡았을 때: 자동 추적 안내 (다른 대사 중이면 다음 기회에)
    var lv = gdLevel();
    if (lv > gdStory.lv){ gdStory.lv = lv; gdSay('lv' + lv, '적이 점점 강해지고 있다... 집중하자.', '점점 더 강해지고 있어... 조심해야 돼!', 1); }
    if (meleeActive && !gdStory.melee) gdSay('melee', '근접전이다! 검을 뽑아라!', '가까이 왔어! 검으로 베자!', 30000);
    gdStory.melee = meleeActive;
    var jets = enemy_array.some(function(q){ return q && q.enemy_type == 4 && enemyCenter(q); });
    if (jets && !gdStory.jets) gdSay('jet', '전투기 편대 접근!', '전투기가 몰려와!', 40000);
    gdStory.jets = jets;
    if (enemy_boss_01_status == 2 && gdStory.b1 != 2) gdSay('boss1', '보스 격파! 적 수송함이 도주한다.', '해냈어! 저 수송함, 도망간다!', 1);
    if (enemy_boss_02_status == 2 && gdStory.b2 != 2) gdSay('boss2', '두 번째 보스도 끝이다!', '또 이겼어! 조금만 더!', 1);
    gdStory.b1 = enemy_boss_01_status; gdStory.b2 = enemy_boss_02_status;
    if (player_life == 1 && gdStory.life > 1) gdSay('crit', '기체 손상 심각... 버텨야 해!', '안 돼... 기체가 못 버텨!', 1);
    gdStory.life = player_life;
    var sc = parseInt(gameScore) || 0, mile = Math.floor(sc / 10000);
    if (mile > gdStory.score){ gdStory.score = mile; gdSay('score' + mile, '좋아, 이대로 M.A.I까지 간다!', '이대로 M.A.I까지 가자!', 1); }
}
//마지막 폭발 연출: 큰 불덩이 -> 연쇄 폭발 -> 흩어지는 파편과 불타는 잔해 -> 게임 오버 + 버튼
var deathBits = [];
function drawDeathFx(x, y, w, h){
    var D = window.__gdDying, c = Context; D.t++;
    var cx = x + w / 2, cy = y + h * 0.5, t = D.t;
    if (t == 1){
        burst(cx, cy, '255,200,120', 60); burst(cx, cy, '255,110,50', 46); burst(cx, cy, '255,255,230', 24);
        shakeUntil = gameTime + 22; camKick = Math.max(camKick, 0.22);
        try { explosion_sound.currentTime = 0; explosion_sound.play(); } catch (err) {}   //꽝
        deathBits = [];
        for (var i = 0; i < 26; i++) deathBits.push({ x: cx, y: cy, vx: (Math.random() - 0.5) * 18, vy: (Math.random() - 0.75) * 15, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.3, s: w * (0.03 + Math.random() * 0.09) });
        D.rings = [];
    }
    //(보완) 연쇄 폭발: 몸통 여기저기서 계속 터짐 (소리·흔들림·충격파 고리)
    if (false){   //(짧게) 연쇄 폭발은 뺌 - 한 번 꽝 하고 끝
        var ox2 = (Math.random() - 0.5) * w * 0.9, oy2 = (Math.random() - 0.5) * h * 0.7, big2 = (t == 40 || t == 70);
        burst(cx + ox2, cy + oy2, '255,170,80', big2 ? 34 : 20); burst(cx + ox2, cy + oy2, '255,240,200', big2 ? 16 : 8);
        clashFx.push({ x: cx + ox2, y: cy + oy2, t: 2 });
        D.rings.push({ x: cx + ox2, y: cy + oy2, t: 0, R: w * (big2 ? 1.6 : 0.9) });
        shakeUntil = Math.max(shakeUntil, gameTime + (big2 ? 18 : 10)); camKick = Math.max(camKick, big2 ? 0.14 : 0.07);
        try { var es = big2 ? explosion_sound : crash02_sound; es.currentTime = 0; es.play(); } catch (err) {}
    }
    if (t == 1) D.rings.push({ x: cx, y: cy, t: 0, R: w * 2.4 });
    //충격파 고리
    c.save(); c.globalCompositeOperation = 'lighter';
    for (var ri = D.rings.length - 1; ri >= 0; ri--){
        var rg = D.rings[ri]; rg.t++; var rk = rg.t / 20; if (rk >= 1){ D.rings.splice(ri, 1); continue; }
        c.strokeStyle = 'rgba(255,210,150,' + (0.7 * (1 - rk)) + ')'; c.lineWidth = Math.max(1, 10 * (1 - rk));
        c.beginPath(); c.ellipse(rg.x, rg.y, rg.R * rk, rg.R * rk * 0.6, 0, 0, Math.PI * 2); c.stroke();
    }
    c.restore();
    c.save(); c.globalCompositeOperation = 'lighter';
    //불덩이: 빠르게 커졌다가 서서히 사그라듦
    var k = Math.min(1, t / 8), fade = t < 14 ? 1 : Math.max(0, 1 - (t - 14) / 22);   //(짧게) 불덩이가 확 커졌다가 금방 사그라듦
    var R = w * (0.4 + 1.05 * k) * (1 + 0.06 * Math.sin(t * 0.6));
    c.globalAlpha = fade;
    c.drawImage(bulletSprite('255,120,40'), cx - R * 1.3, cy - R * 1.3, R * 2.6, R * 2.6);
    c.drawImage(bulletSprite('255,220,150'), cx - R * 0.7, cy - R * 0.7, R * 1.4, R * 1.4);
    if (t < 6){ c.globalAlpha = 1 - t / 6; c.fillStyle = 'rgba(255,240,220,0.65)'; c.fillRect(0, 0, scrW(), scrH()); }   //번쩍 (더 밝고 길게)
    c.restore();
    //흩어지는 파편 (불타는 조각)
    c.save();
    for (var j = 0; j < deathBits.length; j++){
        var b = deathBits[j]; b.x += b.vx; b.y += b.vy; b.vx *= 0.97; b.vy = b.vy * 0.97 + 0.12; b.r += b.vr;
        c.save(); c.translate(b.x, b.y); c.rotate(b.r);
        c.fillStyle = '#3a3f4a'; c.fillRect(-b.s, -b.s * 0.5, b.s * 2, b.s);
        c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.8;
        c.drawImage(bulletSprite('255,140,60'), -b.s * 1.2, -b.s * 1.2, b.s * 2.4, b.s * 2.4);
        c.restore();
    }
    c.restore();
    //검은 연기
    if (t > 8 && t % 2 == 0) dmgParts.push({ k: 's', x: cx + (Math.random() - 0.5) * w * 0.5, y: cy, vx: (Math.random() - 0.5) * 1.2, vy: -1 - Math.random() * 1.5, r: w * 0.08, a: 0.5 });
    drawDamageFxParticlesOnly();
    //(짧게) 약 0.6초(36프레임) 꽝 터진 뒤 바로: 목숨이 남았으면 부활, 아니면 게임 오버
    if (t >= 36 && !D.done){
        D.done = true;
        if (D.revive){ var rv = D.revive; D.revive = null; status = 4; rv(); playerInvulUntil = gameTime + 120; eBullets = [];
            //부활하면 POWER·SWORD·GUN 게이지가 부활 전보다 1칸씩 줄어든 상태로 시작
            powerLevel = Math.max(mechaBasePower(), powerLevel - LV_STEP); swordLevel = Math.max(0, swordLevel - LV_STEP); gunLevel = Math.max(0, gunLevel - LV_STEP);
            return; }   //부활 직후 2초 무적 + 화면의 적 총알 지움 (바로 이어서 진행)   //부활 직후 2초 무적 + 화면의 적 총알 지움 (바로 이어서 진행)
        if (window.gdMpOut && gdMpOut()) return;   //(멀티) 상대가 아직 살아 있으면 게임 오버 대신 관전 (다음 스테이지에서 부활)
        status = 4;   //게임 END (다음 화면에서 멈춤)
        setTimeout(function(){ if (status == 4){ game_status(); gameRetryExitButton(); } }, 120);
    }
}
//연기/불티 입자만 그림 (기체 손상 위치 없이)
function drawDamageFxParticlesOnly(){
    var c = Context;
    c.save();
    for (var j = dmgParts.length - 1; j >= 0; j--){
        var p = dmgParts[j]; p.x += p.vx; p.y += p.vy;
        if (p.k == 's'){ p.r += 0.6; p.a -= 0.01; } else { p.vy += 0.3; p.a -= 0.06; }
        if (p.a <= 0){ dmgParts.splice(j, 1); continue; }
        if (p.k == 's'){ c.fillStyle = 'rgba(40,38,42,' + p.a.toFixed(3) + ')'; c.beginPath(); c.arc(p.x, p.y, p.r, 0, Math.PI * 2); c.fill(); }
    }
    c.restore();
}
//가운데 큰 글자 (Ready / Pause / Game Over)
function drawCenterTitle(text, yRatio, size){
    var c = Context;
    c.save(); c.globalAlpha = 1;
    c.font = 'bold ' + size + 'px Arial'; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.shadowColor = 'rgba(80,180,255,0.9)'; c.shadowBlur = 24;
    c.fillStyle = '#ffffff'; c.fillText(text, scrW() / 2, scrH() * yRatio);
    c.restore();
}
var button_play = null;
button_play = new Path2D();
button_play.fillStyle = "rgb(242, 255, 0)";
button_play.rect(ls_width/2 - 300, ls_height/2 - 250 , 300, 150);
var button_end = null;
button_end = new Path2D();
button_end.fillStyle = "rgb(242, 255, 0)";
button_end.rect(ls_width/2 + 10, ls_height/2 - 250 , 300, 150);

var button_continue = null;
button_continue = new Path2D();
button_continue.fillStyle = "rgb(242, 255, 0)";
button_continue.rect(ls_width/2 - 250, ls_height - ls_height/4 - 60 , 500, 150);
layoutEndButtons();


//초기설정 게임 변수에 저장
var gameFrame = ini_gameFrame;
var cityEnd_size = init_cityEnd_size;
var cityEnd_x = init_cityEnd_x;
var cityEnd_y = init_cityEnd_y;
var Pdistance = init_Pdistance;
var Edistance = init_Edistance;

//좌우측 상하단선 백그라운드 거리
var back_distance = 0;
var back_distance2 = 0;

///////////////////////////////////배경 초기 설정//////////////////////////////////////////////////////////
//무공간(투명)이미지
var noneImage = new Image();
noneImage.src = "./img/none.png";
noneImage.addEventListener("load",drawScreen, false);

//게임 배경(우주) 이미지
var backgroundImage = new Image();
backgroundImage.src = "./img/background04.png";
backgroundImage.addEventListener("load",drawScreen, false);

var backgroundImage2 = new Image();
backgroundImage2.src = "./img/background04.png";
backgroundImage2.addEventListener("load",drawScreen, false);

var backgroundImage3 = new Image();
backgroundImage3.src = "./img/background05.png";
backgroundImage3.addEventListener("load",drawScreen, false);

var backgroundImage4 = new Image();
backgroundImage4.src = "./img/background03.png";
backgroundImage4.addEventListener("load",drawScreen, false);

//새 우주 배경(컨셉 스타일): 지구/붉은 행성/콜로니 링을 화면 해상도에 맞춰 그려서 사용
if (window.GDSpace){
    backgroundImage2 = GDSpace.make(ls_width, ls_height, 0);
    backgroundImage3 = GDSpace.make(ls_width, ls_height, 1);
    backgroundImage4 = GDSpace.make(ls_width, ls_height, 2);
}
backgroundImage=backgroundImage2;
//게임 배경(도로) 이미지
var cityImage = new Image();
cityImage.src = "./img/v2/city01.png";
cityImage.addEventListener("load",drawScreen, false);

//var city00Image = new Image();
//city00Image.src = "./img/v2/city10.png";
//city00Image.src = "./img/city0" + String(parseInt(Math.random()*9) + 1) + ".png";
//city00Image.addEventListener("load",drawScreen, false); 

var city01Image = new Image();
city01Image.src = "./img/v2/city01.png";
city01Image.addEventListener("load",drawScreen, false);

var city02Image = new Image();
city02Image.src = "./img/v2/city02.png";
city02Image.addEventListener("load",drawScreen, false);

var city03Image = new Image();
city03Image.src = "./img/v2/city03.png";
city03Image.addEventListener("load",drawScreen, false);

var city04Image = new Image();
city04Image.src = "./img/v2/city04.png";
city04Image.addEventListener("load",drawScreen, false);

var city05Image = new Image();
city05Image.src = "./img/v2/city05.png";
city05Image.addEventListener("load",drawScreen, false);

var city06Image = new Image();
city06Image.src = "./img/v2/city06.png";
city06Image.addEventListener("load",drawScreen, false);

var city07Image = new Image();
city07Image.src = "./img/v2/city07.png";
city07Image.addEventListener("load",drawScreen, false);

var city08Image = new Image();
city08Image.src = "./img/v2/city08.png";
city08Image.addEventListener("load",drawScreen, false);

var city09Image = new Image();
city09Image.src = "./img/v2/city09.png";
city09Image.addEventListener("load",drawScreen, false);

var city10Image = new Image();
city10Image.src = "./img/v2/city10.png";
city10Image.addEventListener("load",drawScreen, false);

var city01Image_day = new Image();
city01Image_day.src = "./img/v2/city01_day.png";
city01Image_day.addEventListener("load",drawScreen, false);

var city02Image_day = new Image();
city02Image_day.src = "./img/v2/city02_day.png";
city02Image_day.addEventListener("load",drawScreen, false);

var city03Image_day = new Image();
city03Image_day.src = "./img/v2/city03_day.png";
city03Image_day.addEventListener("load",drawScreen, false);

var city04Image_day = new Image();
city04Image_day.src = "./img/v2/city04_day.png";
city04Image_day.addEventListener("load",drawScreen, false);

var city05Image_day = new Image();
city05Image_day.src = "./img/v2/city05_day.png";
city05Image_day.addEventListener("load",drawScreen, false);

var city06Image_day = new Image();
city06Image_day.src = "./img/v2/city06_day.png";
city06Image_day.addEventListener("load",drawScreen, false);

var city07Image_day = new Image();
city07Image_day.src = "./img/v2/city07_day.png";
city07Image_day.addEventListener("load",drawScreen, false);

var city08Image_day = new Image();
city08Image_day.src = "./img/v2/city08_day.png";
city08Image_day.addEventListener("load",drawScreen, false);

var city09Image_day = new Image();
city09Image_day.src = "./img/v2/city09_day.png";
city09Image_day.addEventListener("load",drawScreen, false);

var city10Image_day = new Image();
city10Image_day.src = "./img/v2/city10_day.png";
city10Image_day.addEventListener("load",drawScreen, false);

//추가1
var city11Image = new Image();
city11Image.src = "./img/v2/city01.png";
city11Image.addEventListener("load",drawScreen, false);

var city12Image = new Image();
city12Image.src = "./img/v2/city02.png";
city12Image.addEventListener("load",drawScreen, false);

var city13Image = new Image();
city13Image.src = "./img/v2/city03.png";
city13Image.addEventListener("load",drawScreen, false);

var city14Image = new Image();
city14Image.src = "./img/v2/city04.png";
city14Image.addEventListener("load",drawScreen, false);

var city15Image = new Image();
city15Image.src = "./img/v2/city05.png";
city15Image.addEventListener("load",drawScreen, false);

var city16Image = new Image();
city16Image.src = "./img/v2/city06.png";
city16Image.addEventListener("load",drawScreen, false);

var city17Image = new Image();
city17Image.src = "./img/v2/city07.png";
city17Image.addEventListener("load",drawScreen, false);

var city18Image = new Image();
city18Image.src = "./img/v2/city08.png";
city18Image.addEventListener("load",drawScreen, false);

var city19Image = new Image();
city19Image.src = "./img/v2/city09.png";
city19Image.addEventListener("load",drawScreen, false);

var city20Image = new Image();
city20Image.src = "./img/v2/city10.png";
city20Image.addEventListener("load",drawScreen, false); 


//추가2
var city21Image = new Image();
city21Image.src = "./img/v2/city08.png";
city21Image.addEventListener("load",drawScreen, false);

var city22Image = new Image();
city22Image.src = "./img/v2/city08.png";
city22Image.addEventListener("load",drawScreen, false);

var city23Image = new Image();
city23Image.src = "./img/v2/city04.png";
city23Image.addEventListener("load",drawScreen, false);

var city24Image = new Image();
city24Image.src = "./img/v2/city04.png";
city24Image.addEventListener("load",drawScreen, false);

var city25Image = new Image();
city25Image.src = "./img/v2/city07.png";
city25Image.addEventListener("load",drawScreen, false);

var city26Image = new Image();
city26Image.src = "./img/v2/city05.png";
city26Image.addEventListener("load",drawScreen, false);

var city27Image = new Image();
city27Image.src = "./img/v2/city06.png";
city27Image.addEventListener("load",drawScreen, false);

var city28Image = new Image();
city28Image.src = "./img/v2/city10.png";
city28Image.addEventListener("load",drawScreen, false);

var city29Image = new Image();
city29Image.src = "./img/v2/city09.png";
city29Image.addEventListener("load",drawScreen, false);

var city30Image = new Image();
city30Image.src = "./img/v2/city10.png";
city30Image.addEventListener("load",drawScreen, false);

///////////////// 추가끝 
var cityEndImage = new Image();
cityEndImage.src = "./img/v2/cityEnd.png";
cityEndImage.addEventListener("load",drawScreen, false);
 
//땅
var groundImage = new Image();
groundImage.src = "./img/v2/ground.png";
groundImage.addEventListener("load",drawScreen, false);

//강
var riverImage = new Image();
riverImage.src = "./img/river.png";
riverImage.addEventListener("load",drawScreen, false);

///////////////////////////////////플레이어 초기 설정///////////////////////////////////////////////////////
var mNum = window.location.search.substring(1);
try { var playerParams = new URLSearchParams(window.location.search); mNum = playerParams.get('player') || playerParams.get('character') || (/^\?\d+$/.test(window.location.search) ? window.location.search.substring(1) : '1'); } catch(e) {}
var FEM = (mNum == 2);   //기체 02: 여성형 레드 로봇 (분홍 불꽃, 리본, 반짝이)

//기체 02 전용: 머리에서 흩날리는 두 갈래 리본 + 반짝이는 별가루 꼬리
//////////////////기체 손상 연출: 많이 맞아 생명이 줄수록 연기 -> 불꽃 -> 튀는 불티 -> 작은 폭발 (엔진이 부서져 가는 느낌)
var dmgParts = [];
function damageLevel(){
    //생명 5 기준: 4 이상 멀쩡, 3 연기, 2 불꽃, 1 심하게 부서짐
    var lost = ini_player_life - player_life;
    return Math.max(0, Math.min(1, (lost - 1) / Math.max(1, ini_player_life - 2)));
}
var DMG_POINTS = [[0.40, 0.62], [0.62, 0.40], [0.52, 0.86], [0.33, 0.30]];   //기체 안 손상 위치(비율)
function drawDamageFx(x, y, w, h){
    if (status != 2) return;
    var L = damageLevel();
    var c = Context;
    if (L > 0 && playerImage != noneImage && playerImage != explosionImage01 && playerImage != player_warp){
        var n = L < 0.4 ? 1 : (L < 0.8 ? 2 : 4);
        for (var i = 0; i < n; i++){
            var px = x + w * DMG_POINTS[i][0], py = y + h * DMG_POINTS[i][1];
            //연기(뒤쪽 = 화면 아래로 흘러감)
            if (Math.random() < 0.35 + 0.4 * L) dmgParts.push({ k: 's', x: px + (Math.random() - 0.5) * 6, y: py, vx: (Math.random() - 0.5) * 0.8, vy: 1.5 + Math.random() * 2, r: w * 0.03, a: 0.25 + 0.3 * L });
            //불티
            if (L >= 0.4 && Math.random() < 0.12 * L) for (var q = 0; q < 4; q++)
                dmgParts.push({ k: 'p', x: px, y: py, vx: (Math.random() - 0.5) * 7, vy: (Math.random() - 0.7) * 6, r: 1, a: 1 });
            //가끔 작은 폭발
            if (L >= 0.9 && Math.random() < 0.012){ burst(px, py, '255,150,60', 8); shakeUntil = Math.max(shakeUntil, gameTime + 3); try { crash01_sound.currentTime = 0; crash01_sound.play(); } catch (e) {} }
        }
    }
    if (dmgParts.length > 90) dmgParts.splice(0, dmgParts.length - 90);
    //연기 먼저(보통 합성), 그 위에 불꽃/불티(밝게)
    c.save();
    for (var j = dmgParts.length - 1; j >= 0; j--){
        var p = dmgParts[j];
        p.x += p.vx; p.y += p.vy;
        if (p.k == 's'){ p.r += 0.5; p.a -= 0.012; }
        else { p.vy += 0.3; p.a -= 0.06; }
        if (p.a <= 0){ dmgParts.splice(j, 1); continue; }
        if (p.k == 's'){ c.fillStyle = 'rgba(55,55,62,' + p.a.toFixed(3) + ')'; c.beginPath(); c.arc(p.x, p.y, p.r, 0, Math.PI * 2); c.fill(); }
    }
    c.globalCompositeOperation = 'lighter';
    for (var k = 0; k < dmgParts.length; k++){
        var s = dmgParts[k]; if (s.k != 'p') continue;
        c.strokeStyle = 'rgba(255,210,120,' + s.a.toFixed(3) + ')'; c.lineWidth = 1.6;
        c.beginPath(); c.moveTo(s.x, s.y); c.lineTo(s.x - s.vx * 1.5, s.y - s.vy * 1.5); c.stroke();
    }
    //고장 난 엔진 불길: 꺼졌다 켜졌다 하며 들쭉날쭉
    if (L >= 0.4 && playerImage != noneImage && playerImage != explosionImage01){
        var nf = L < 0.8 ? 1 : 3;
        for (var f = 0; f < nf; f++){
            if (Math.random() < 0.25) continue;   //가끔 꺼짐
            var fx = x + w * DMG_POINTS[f][0], fy = y + h * DMG_POINTS[f][1];
            var fl = h * (0.08 + 0.14 * L) * (0.5 + Math.random()), fw = w * 0.05 * (0.7 + Math.random() * 0.6);
            var g = c.createLinearGradient(fx, fy, fx, fy + fl);
            g.addColorStop(0, 'rgba(255,240,180,0.9)'); g.addColorStop(0.35, 'rgba(255,130,40,0.75)'); g.addColorStop(1, 'rgba(160,30,10,0)');
            c.fillStyle = g;
            c.beginPath(); c.moveTo(fx - fw / 2, fy);
            c.quadraticCurveTo(fx - fw + (Math.random() - 0.5) * fw, fy + fl * 0.5, fx + (Math.random() - 0.5) * fw, fy + fl);
            c.quadraticCurveTo(fx + fw + (Math.random() - 0.5) * fw, fy + fl * 0.5, fx + fw / 2, fy);
            c.closePath(); c.fill();
            c.drawImage(bulletSprite('255,120,40'), fx - fw * 1.5, fy - fw * 1.5, fw * 3, fw * 3);
        }
    }
    c.restore();
}

//////////////////움직임 연출: 움직이는 방향으로 부드럽게 기울고, 빠르게 움직이면 잔상이 남음
var playerLean = 0, leanPrevX = null, motionTrail = [];
function leanUpdate(){
    var vx = (leanPrevX == null) ? 0 : playerX - leanPrevX;
    leanPrevX = playerX;
    if (Math.abs(vx) > 60 || status != 2) vx = 0;   //순간이동(부활 등)은 무시
    if (player_size > 140){ playerLean = 0; motionTrail = []; return; }   //출격 연출 중에는 기울지 않음
    var target = Math.max(-0.24, Math.min(0.24, vx * 0.03));
    playerLean += (target - playerLean) * 0.12;
    if (Math.abs(vx) > 4 && gameTime % 2 == 0 && playerImage != noneImage && playerImage != explosionImage01)
        motionTrail.push({ img: playerImage, x: playerX, y: playerY, w: playerWidth, h: playerHeight, r: playerLean, a: 0.3 });
    if (motionTrail.length > 6) motionTrail.shift();
}
function drawMotionTrail(){
    var c = Context, col = FEM ? '255,110,190' : '120,210,255';
    for (var i = motionTrail.length - 1; i >= 0; i--){
        var m = motionTrail[i]; m.a -= 0.045;
        if (m.a <= 0){ motionTrail.splice(i, 1); continue; }
        var cx = m.x + m.w / 2, cy = m.y + m.h * 0.55;
        c.save(); c.globalAlpha = m.a;
        c.translate(cx, cy); c.rotate(m.r); c.translate(-cx, -cy);
        drawGlowImage(m.img, col, 16, m.x, m.y, m.w, m.h);
        c.restore();
    }
}

var femSparks = [];
function drawFemDetails(x, y, w, h, front){
    if (status != 2) return;
    if (playerImage == noneImage || playerImage == explosionImage01 || playerImage == player_warp) return;
    var side = (playerImage == player_360 || playerImage == player_45) ? 1 : (playerImage == player_180 || playerImage == player_135) ? -1 : 0;
    var hx = x + w * (0.5 - side * 0.05), hy = y + h * 0.13;
    var jd = (joy && joy.dir) ? String(joy.dir) : '';
    var mvx = jd.indexOf('R') >= 0 ? 1 : jd.indexOf('L') >= 0 ? -1 : (pmovex > 0 ? 1 : pmovex < 0 ? -1 : 0);
    var c = Context;
    if (!FEM){
        //기체 01: 양 어깨 뒤에서 흘러나오는 푸른 빛줄기 (움직이는 반대쪽으로 부드럽게 휘어짐)
        if (front) return;
        c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
        for (var k1 = -1; k1 <= 1; k1 += 2){
            var t1 = gameTime * 0.1 + k1 * 0.7, L1 = h * 0.6;
            var bx1 = x + w * (0.5 + k1 * 0.2), by1 = y + h * 0.24;
            var ex1 = bx1 + k1 * w * 0.12 - mvx * w * 0.3 + Math.sin(t1) * w * 0.05, ey1 = by1 + L1;
            var mx1 = bx1 + k1 * w * 0.1 - mvx * w * 0.12 + Math.sin(t1 + 1.3) * w * 0.06, my1 = by1 + L1 * 0.45;
            for (var p1 = 0; p1 < 2; p1++){
                c.strokeStyle = p1 ? 'rgba(220,245,255,0.55)' : 'rgba(90,190,255,0.28)'; c.lineWidth = p1 ? w * 0.012 + 1 : w * 0.04;
                c.beginPath(); c.moveTo(bx1, by1); c.quadraticCurveTo(mx1, my1, ex1, ey1); c.stroke();
            }
        }
        c.restore();
        return;
    }
    if (!front){
        //리본: 목 뒤 가운데에서 한 줄기만 길게, 움직이는 반대쪽으로 바람에 휘날림 (멈춰 있으면 한쪽으로 살랑살랑)
        c.save();
        var t = gameTime * 0.11;
        var L = h * 0.72;
        var bx = hx, by = y + h * 0.17;
        var sway = Math.sin(t) * 0.5 + 0.5;   //0~1: 멈춰 있을 때 좌우로 크게 흔들림
        var drift = mvx ? -mvx * w * 0.42 : (sway - 0.5) * w * 0.62;
        var ex = bx + drift + Math.sin(t * 1.7) * w * 0.05, ey = by + L - Math.abs(drift) * 0.35;
        var m1x = bx + drift * 0.35 + Math.sin(t + 1.2) * w * 0.06, m1y = by + L * 0.32;
        var m2x = bx + drift * 0.8 + Math.sin(t + 2.3) * w * 0.07, m2y = by + L * 0.68;
        var wd = w * 0.07;
        var gr = c.createLinearGradient(bx, by, ex, ey);
        gr.addColorStop(0, 'rgba(255,90,160,0.95)'); gr.addColorStop(0.55, 'rgba(255,150,205,0.8)'); gr.addColorStop(1, 'rgba(255,200,235,0)');
        c.fillStyle = gr;
        c.beginPath(); c.moveTo(bx - wd / 2, by);
        c.bezierCurveTo(m1x - wd, m1y, m2x - wd * 0.7, m2y, ex, ey);
        c.bezierCurveTo(m2x + wd * 0.7, m2y, m1x + wd, m1y, bx + wd / 2, by);
        c.closePath(); c.fill();
        //가운데 밝은 줄 (리본 결)
        c.strokeStyle = 'rgba(255,225,245,0.55)'; c.lineWidth = Math.max(1, w * 0.01);
        c.beginPath(); c.moveTo(bx, by); c.bezierCurveTo(m1x, m1y, m2x, m2y, ex, ey); c.stroke();
        c.restore();
        //별가루
        return;
    }
    c.save(); c.globalCompositeOperation = 'lighter';
    for (var i = femSparks.length - 1; i >= 0; i--){
        var s = femSparks[i]; s.t++; s.x += s.vx; s.y += s.vy;
        var a = 1 - s.t / 26; if (a <= 0){ femSparks.splice(i, 1); continue; }
        var r = 3 + 4 * a;
        c.globalAlpha = a;
        c.drawImage(bulletSprite('255,140,210'), s.x - r * 2, s.y - r * 2, r * 4, r * 4);
        c.strokeStyle = 'rgba(255,230,245,' + a + ')'; c.lineWidth = 1.5;
        c.beginPath(); c.moveTo(s.x - r * 1.6, s.y); c.lineTo(s.x + r * 1.6, s.y); c.moveTo(s.x, s.y - r * 1.6); c.lineTo(s.x, s.y + r * 1.6); c.stroke();
    }
    c.restore();
}

if (mNum==1){
    var playerImage = new Image();
    playerImage.src = "./img/v2/p1.png";
    //playerImage.src = "player29.png";
    playerImage.addEventListener("load",drawScreen, false);

    var player = new Image();
    player.src = "./img/v2/p1.png";
    //playerImage.src = "player29.png";
    player.addEventListener("load",drawScreen, false);

    var player_90 = new Image();
    player_90.src = "./img/v2/p1_90.png";
    player_90.addEventListener("load",drawScreen, false);

    var player_135 = new Image();
    player_135.src = "./img/v2/p1_135.png";
    player_135.addEventListener("load",drawScreen, false);

    var player_180 = new Image();
    player_180.src = "./img/v2/p1_180.png";
    player_180.addEventListener("load",drawScreen, false);

    var player_270 = new Image();
    player_270.src = "./img/v2/p1_270.png";
    player_270.addEventListener("load",drawScreen, false);

    var player_360 = new Image();
    player_360.src = "./img/v2/p1_360.png";
    player_360.addEventListener("load",drawScreen, false);

    var player_45 = new Image();
    player_45.src = "./img/v2/p1_45.png";
    player_45.addEventListener("load",drawScreen, false);

    //플레이어 와프이미지
    var player_warp = new Image();
    player_warp.src = "./img/v2/p1_warp.png";
    player_warp.addEventListener("load",drawScreen, false);

    var warp = new Image();
    warp.src = "./img/v2/p1_warp.png";
    warp.addEventListener("load",drawScreen, false);

    //플레이어 쉴드이미지
    var player_shield = new Image();
    player_shield.src = "./img/v2/p1_shield.png";
    player_shield.addEventListener("load",drawScreen, false);

    //폭파이미지01
    var explosionImage01 = new Image(); 
    explosionImage01.src = "./img/v2/fx_explosion.png";
    explosionImage01.addEventListener("load",drawScreen, false);

    //엔진이미지
    var player_enginImage = new Image();
    player_enginImage.src = "./img/none.png";
    player_enginImage.addEventListener("load",drawScreen, false);

    // enginImage = enginImage;
    // enginImage.src = enginImage.src;

    //플레이어 스킬이미지
    var playerSkillImage = new Image();
    playerSkillImage.src = "./img/none.png"; 
    playerSkillImage.addEventListener("load",drawScreen, false);

    //플레이어 스킬0이미지
    var playerSword_Image = new Image();
    //playerSword_Image.src = "./img/noneImage.png"; 
    playerSword_Image.src = "./img/none.png"; 
    playerSword_Image.addEventListener("load",drawScreen, false);

    var playerSword_StopImage = new Image();
    playerSword_StopImage.src = "./img/v2/fx_saber_x.png"; 
    playerSword_StopImage.addEventListener("load",drawScreen, false);

    var playerSword_UpImage = new Image();
    playerSword_UpImage.src = "./img/v2/fx_saber_up.png"; 
    playerSword_UpImage.addEventListener("load",drawScreen, false);

    var playerSword_RightImage = new Image();
    playerSword_RightImage.src = "./img/v2/fx_saber_right.png"; 
    playerSword_RightImage.addEventListener("load",drawScreen, false);

    var playerSword_LeftImage = new Image();
    playerSword_LeftImage.src = "./img/v2/fx_saber_left.png"; 
    playerSword_LeftImage.addEventListener("load",drawScreen, false);

    var playerSword_DownImage = new Image();
    playerSword_DownImage.src = "./img/v2/fx_saber_down.png"; 
    playerSword_DownImage.addEventListener("load",drawScreen, false);

    //플레이어 스킬1이미지
    var playerSkill_01Image = new Image();
    playerSkill_01Image.src = "./img/player_skill01_down.png"; 
    playerSkill_01Image.addEventListener("load",drawScreen, false);

    //플레이어 스킬2이미지
    var playerSkill_02Image = new Image();
    playerSkill_02Image.src = "./img/player_skill02_up.png"; 
    playerSkill_02Image.addEventListener("load",drawScreen, false);

    var playerSkill_02UpImage = new Image();
    playerSkill_02UpImage.src = "./img/player_skill02_up.png"; 
    playerSkill_02UpImage.addEventListener("load",drawScreen, false);

    var playerSkill_02RightImage = new Image();
    playerSkill_02RightImage.src = "./img/player_skill02_right.png"; 
    playerSkill_02RightImage.addEventListener("load",drawScreen, false);

    var playerSkill_02DownImage = new Image();
    playerSkill_02DownImage.src = "./img/player_skill02_down.png"; 
    playerSkill_02DownImage.addEventListener("load",drawScreen, false);

    var playerSkill_02LeftImage = new Image();
    playerSkill_02LeftImage.src = "./img/player_skill02_left.png"; 
    playerSkill_02LeftImage.addEventListener("load",drawScreen, false);

    //플레이어 스킬3이미지
    var playerSkill_03Image = new Image();
    playerSkill_03Image.src = "./img/player_skill03.png"; 
    playerSkill_03Image.addEventListener("load",drawScreen, false);

    //플레이어 스킬3tmp이미지
    var playerSkill_03TmpImage = new Image();
    playerSkill_03TmpImage.src = "./img/v2/fx_bomb.png"; 
    playerSkill_03TmpImage.addEventListener("load",drawScreen, false); 

    //플레이어 스킬3tmp2이미지
    var playerSkill_03Tmp2Image = new Image();
    playerSkill_03Tmp2Image.src = "./img/v2/fx_bomb2.png"; 
    playerSkill_03Tmp2Image.addEventListener("load",drawScreen, false);

    //플레이어 스킬4이미지
    var playerSkill_04Image = new Image();
    playerSkill_04Image.src = "./img/player_skill01.png"; 
    playerSkill_04Image.addEventListener("load",drawScreen, false);

    //플레이어 스킬5이미지
    var playerSkill_05Image = new Image();
    playerSkill_05Image.src = "./img/player_skill03.png"; 
    playerSkill_05Image.addEventListener("load",drawScreen, false);


}else {
    var playerImage = new Image();
    playerImage.src = "./img/v2/p2.png"; 
    playerImage.addEventListener("load",drawScreen, false);

    var player = new Image();
    player.src = "./img/v2/p2.png"; 
    player.addEventListener("load02",drawScreen, false);

    var player_90 = new Image();
    player_90.src = "./img/v2/p2_90.png";
    player_90.addEventListener("load",drawScreen, false);

    var player_135 = new Image();
    player_135.src = "./img/v2/p2_135.png";
    player_135.addEventListener("load",drawScreen, false);

    var player_180 = new Image();
    player_180.src = "./img/v2/p2_180.png";
    player_180.addEventListener("load",drawScreen, false);

    var player_270 = new Image();
    player_270.src = "./img/v2/p2_270.png";
    player_270.addEventListener("load",drawScreen, false);

    var player_360 = new Image();
    player_360.src = "./img/v2/p2_360.png";
    player_360.addEventListener("load",drawScreen, false);

    var player_45 = new Image();
    player_45.src = "./img/v2/p2_45.png";
    player_45.addEventListener("load",drawScreen, false);

    //플레이어 와프이미지
    var player_warp = new Image();
    player_warp.src = "./img/v2/p2_warp.png";
    player_warp.addEventListener("load",drawScreen, false);

    var warp = new Image();
    warp.src = "./img/v2/p2_warp.png";
    warp.addEventListener("load",drawScreen, false);

    //플레이어 쉴드이미지
    var player_shield = new Image();
    player_shield.src = "./img/v2/p2_shield.png";
    player_shield.addEventListener("load",drawScreen, false);
    


    //폭파이미지01
    var explosionImage01 = new Image(); 
    explosionImage01.src = "./img/v2/fx_explosion.png";
    explosionImage01.addEventListener("load",drawScreen, false);

    //엔진이미지
    var player_enginImage = new Image();
    player_enginImage.src = "./img/none.png";
    player_enginImage.addEventListener("load",drawScreen, false);

    // enginImage = enginImage;
    // enginImage.src = enginImage.src;

    //플레이어 스킬이미지
    var playerSkillImage = new Image();
    playerSkillImage.src = "./img/none.png"; 
    playerSkillImage.addEventListener("load",drawScreen, false);

    //플레이어 스킬0이미지
    var playerSword_Image = new Image();
    //playerSword_Image.src = "./img/noneImage.png"; 
    playerSword_Image.src = "./img/none.png"; 
    playerSword_Image.addEventListener("load",drawScreen, false);

    var playerSword_StopImage = new Image();
    playerSword_StopImage.src = "./img/v2/fx_saber_x.png"; 
    playerSword_StopImage.addEventListener("load",drawScreen, false);

    var playerSword_UpImage = new Image();
    playerSword_UpImage.src = "./img/v2/fx_saber_up.png"; 
    playerSword_UpImage.addEventListener("load",drawScreen, false);

    var playerSword_RightImage = new Image();
    playerSword_RightImage.src = "./img/v2/fx_saber_right.png"; 
    playerSword_RightImage.addEventListener("load",drawScreen, false);

    var playerSword_LeftImage = new Image();
    playerSword_LeftImage.src = "./img/v2/fx_saber_left.png"; 
    playerSword_LeftImage.addEventListener("load",drawScreen, false);

    var playerSword_DownImage = new Image();
    playerSword_DownImage.src = "./img/v2/fx_saber_down.png"; 
    playerSword_DownImage.addEventListener("load",drawScreen, false);

    //플레이어 스킬1이미지
    var playerSkill_01Image = new Image();
    playerSkill_01Image.src = "./img/player_skill01_down.png"; 
    playerSkill_01Image.addEventListener("load",drawScreen, false);

    //플레이어 스킬2이미지
    var playerSkill_02Image = new Image();
    playerSkill_02Image.src = "./img/player_skill02_up.png"; 
    playerSkill_02Image.addEventListener("load",drawScreen, false);

    var playerSkill_02UpImage = new Image();
    playerSkill_02UpImage.src = "./img/player_skill02_up.png"; 
    playerSkill_02UpImage.addEventListener("load",drawScreen, false);

    var playerSkill_02RightImage = new Image();
    playerSkill_02RightImage.src = "./img/player_skill02_right.png"; 
    playerSkill_02RightImage.addEventListener("load",drawScreen, false);

    var playerSkill_02DownImage = new Image();
    playerSkill_02DownImage.src = "./img/player_skill02_down.png"; 
    playerSkill_02DownImage.addEventListener("load",drawScreen, false);

    var playerSkill_02LeftImage = new Image();
    playerSkill_02LeftImage.src = "./img/player_skill02_left.png"; 
    playerSkill_02LeftImage.addEventListener("load",drawScreen, false);

    //플레이어 스킬3이미지
    var playerSkill_03Image = new Image();
    playerSkill_03Image.src = "./img/player_skill03.png"; 
    playerSkill_03Image.addEventListener("load",drawScreen, false);

    //플레이어 스킬3tmp이미지
    var playerSkill_03TmpImage = new Image();
    playerSkill_03TmpImage.src = "./img/v2/fx_bomb.png"; 
    playerSkill_03TmpImage.addEventListener("load",drawScreen, false); 

    //플레이어 스킬3tmp2이미지
    var playerSkill_03Tmp2Image = new Image();
    playerSkill_03Tmp2Image.src = "./img/v2/fx_bomb2.png"; 
    playerSkill_03Tmp2Image.addEventListener("load",drawScreen, false);

    //플레이어 스킬4이미지
    var playerSkill_04Image = new Image();
    playerSkill_04Image.src = "./img/player_skill01.png"; 
    playerSkill_04Image.addEventListener("load",drawScreen, false);

    //플레이어 스킬5이미지
    var playerSkill_05Image = new Image();
    playerSkill_05Image.src = "./img/player_skill03.png"; 
    playerSkill_05Image.addEventListener("load",drawScreen, false);


}

//이전 플레이어 진행방향 키값 => 속도변경시 방향키 새로 안눌러두 이전 방향으로 계속해서 진행되도록 하기위해 필요
var wayBefore = null;
var wayBefore2 = null;
//플레이어 초기값( 크기, 위치 및 기본 이동거리, 스피트)
//var ini_player_width = 70;
//var ini_player_height = 45;
// var ini_player_width = 140;
// var ini_player_height = 150;
//var ini_player_width = 160;   //319
//var ini_player_height = 250;  //503
// var ini_player_width = 140;
// var ini_player_height = 180;
var ini_player_width = 160;
var ini_player_height = 160;
// var ini_playerX = (theCanvas.clientWidth - ini_player_width)/ 2 - theCanvas.offsetLeft; //X좌표
// var ini_playerY = theCanvas.clientHeight - 100;  //Y좌표
var ini_player_size = 5000;    //플레이어 초기 크기 배율
var PLAYER_SCALE = 0.85;       //플레이어 화면 크기 배율(거리 비례)
var PLAYER_MIN_SIZE = 175;     //플레이어 최소 크기(멀리 가도 이보다 작아지지 않음)
var PLAYER_FAR_SCALE = 0.7;     //화면 맨 위로 갔을 때 크기 비율
var PLAYER_HORIZON_SCALE = 0.6; //목표가 있는 도로 끝 수평선에 있을 때 크기 비율(가장 작음, 원근감)
var PLAYER_START_Y = 0.8;      //시작 위치: 화면 높이의 80% 지점(중앙 하단)

//플레이어크기
var playerWidth = ini_player_width;
var playerHeight = ini_player_height;
var player_size = ini_player_size;

//var ini_playerX = (theCanvas.clientWidth - ini_player_width)/ 2 - theCanvas.offsetLeft; //X좌표
var ini_playerX = (theCanvas.clientWidth - ini_player_width)/ 2; //X좌표
var ini_playerY = theCanvas.clientHeight * PLAYER_START_Y - PLAYER_MIN_SIZE / 2;  //Y좌표 (세로모드: 화면 가운데 조금 아래에서 시작)

//플레이어 시작 위치
var playerX = ini_playerX;
var playerY = ini_playerY;

//플레이어 이동 거리
var pmovex = 0;
var pmovey = 0;
var ini_Pspeed = 3.2;       //플레이어 초기 스피드 (파워 0)
var Pspeed = ini_Pspeed;
var before_pspeed = 10;      //이전 스피트(스트드 업버튼 누르면 바로 속도 증가하도록 하기위해)
var ini_player_life = 5;    //플레이어 생명
var player_life = ini_player_life;
var penerge_bar = ini_energe_bar;

var ini_player_cnt = 3;    //초기 플레이어 갯수(보너스)
var player_cnt = ini_player_cnt;

//플레이어 공간이동(warp) 거리
var ini_warp_distance = 10;
var warp_distance = ini_warp_distance;

//플레이어 미사일 충돌 여부
var player_collision_yn = 'N';

//보너스 발생 전후 여부
var bonus_cnt = 1;


//플레이어 무적시간
var ini_ready_time = 140;
var ready_time = ini_ready_time;

/////////////////////////////////////////플레이어 레이져 초기 설정///////////////////////////////////////////
var laserImage = new Image();
laserImage.src = "./img/v2/fx_laser_player.png";
laserImage.addEventListener("load",drawScreen, false);

var laser = new Image();
laser.src = "./img/v2/fx_laser_player.png";
laser.addEventListener("load",drawScreen, false);

var laser01 = new Image();
laser01.src = "./img/v2/fx_shot_player.png";
laser01.addEventListener("load",drawScreen, false);


var laser02 = new Image();
laser02.src = "./img/v2/fx_ion.png";
laser02.addEventListener("load",drawScreen, false);

//적02 미시일 이미지 및 로드
var millsile = new Image();
millsile.src = "./img/v2/fx_missile_player.png";
millsile.addEventListener("load",drawScreen, false);

//검(sword) 초기 생성 위치
var smovex = playerX + playerWidth/2;
var smovey = playerY; 
var smovex2 = playerX + playerWidth/2;
var smovey2 = playerY;

//검 초기 크기
var s_height = 100;
var s_width = 100; 
var s_height2 = 100;
var s_width2 = 100;

//레이져 초기 생성 위치
var laserX = playerX + playerWidth/2;
var laserY = playerY;

//레이져 초기 이동위치 = 생성위치
var lmovex;
var lmovey; 
var lmovex2;
var lmovey2;
var lmovex3;
var lmovey3;
var lmovex4;
var lmovey4;

//레이져 초기 크기
var l_height = 1;
var l_width = 2;

//레이져 초기 속도
var lspeed = 1;

//레이져 발사 여부
var laser_yn = 'N';

//레이져 각도
var laser_r = 0;
var laser_d = 0;


//폭멸탄 충전 : 마우스(버튼클릭) 유지시간.
var laser_charge_start_time = 0,  laser_charge_total_time = 0;

//초기 공격 스킬
var sword_yn = 'N';
var ini_skill = 1;
var skill = 0;   //(처음엔 특수무기 없음) 무기 아이템을 먹으면 그 무기로
var ownedWeapons = [];   //먹은 특수무기 목록 (2개 이상이면 무기변경 버튼 활성)
var tmp_skill = skill;

//초기 웨폰 파워 => enemy_type == 4
var ini_power = 1;
var power = ini_power;
var tmp_power = power;

///////////////////////////////////전함01 초기 설정////////////////////////////////////////////////////////////////
//전함01 이미지
var ship01_Image = new Image();
    ship01_Image.src = "./img/ship01.png";
    ship01_Image.addEventListener("load",drawScreen, false);
//var enemyGunImage = new Image();
//var weapponImage = new Image();

//전함01 이동좌표
var ini_ship01x = maxX;
var ini_ship01y = maxY/5;
var ship01x = ini_ship01x;
var ship01y = ini_ship01y/5;

///////////////////////////////////적 초기 설정////////////////////////////////////////////////////////////////
//적 이미지/////////////////////////////////////////
var enemyImage = new Image();
    enemyImage.src = "./img/v2/e01.png";

var enemyGunImage = new Image();

var weapponImage = new Image();

var enginImage = new Image();

//적01 이미지///////////////////////////////////////
var enemy01Image = new Image();
enemy01Image.src = "./img/v2/e01.png";
enemy01Image.addEventListener("load",drawScreen, false);

//적01 건 이미지
var enemy01GunImage = new Image();
enemy01GunImage.src = "./img/v2/fx_shot_enemy.png";
enemy01GunImage.addEventListener("load",drawScreen, false);

//적01 총알 이미지 및 로드
var weappon01Image = new Image();
weappon01Image.src = "./img/bullet01.png";
weappon01Image.addEventListener("load",drawScreen, false);

//적01 엔진 이미지
var engin01Image = new Image();
engin01Image.src = "./img/engin01.png";
engin01Image.addEventListener("load",drawScreen, false);

//적02 이미지///////////////////////////////////////
var enemy02Image = new Image();
enemy02Image.src = "./img/v2/e02.png";
enemy02Image.addEventListener("load",drawScreen, false);

//적02 건 이미지
var enemy02GunImage = new Image();
enemy02GunImage.src = "./img/v2/fx_missile_enemy.png";
enemy02GunImage.addEventListener("load",drawScreen, false);

//적02 미시일 이미지 및 로드
var weappon02Image = new Image();
weappon02Image.src = "./img/missile01.png";
weappon02Image.addEventListener("load",drawScreen, false);

//적02 엔진 이미지
var engin02Image = new Image();
engin02Image.src = "./img/engin02.png";
engin02Image.addEventListener("load",drawScreen, false); 

//적03 이미지///////////////////////////////////////
var enemy03Image = new Image();
enemy03Image.src = "./img/v2/e03.png";
enemy03Image.addEventListener("load",drawScreen, false);

var enemy03_01Image = new Image();
enemy03_01Image.src = "./img/v2/e03_01.png";
enemy03_01Image.addEventListener("load",drawScreen, false);

//적03 건 이미지
var enemy03GunImage = new Image();
enemy03GunImage.src = "./img/v2/fx_missile_enemy.png";
enemy03GunImage.addEventListener("load",drawScreen, false);

//적03 미시일 이미지 및 로드
var weappon03Image = new Image();
weappon03Image.src = "./img/missile03.png";
weappon03Image.addEventListener("load",drawScreen, false);

//적03 엔진 이미지
var engin03Image = new Image();
engin03Image.src = "./img/engin03.png";
engin03Image.addEventListener("load",drawScreen, false); 

//적04 이미지///////////////////////////////////////
var enemy04Image = new Image();
enemy04Image.src = "./img/enemy04.png";
enemy04Image.addEventListener("load",drawScreen, false); 

//적04 건 이미지
var enemy04GunImage = new Image();
enemy04GunImage.src = "./img/v2/fx_beam_enemy.png";
enemy04GunImage.addEventListener("load",drawScreen, false);

//적04 미시일 이미지 및 로드
var weappon04Image = new Image();
weappon04Image.src = "./img/laser01.png";
weappon04Image.addEventListener("load",drawScreen, false);

//적04 엔진 이미지
var engin04Image = new Image();
engin04Image.src = "./img/engin04.png";
engin04Image.addEventListener("load",drawScreen, false); 

//적05 이미지///////////////////////////////////////
var enemy05Image = new Image();
enemy05Image.src = "./img/enemy05.png";
enemy05Image.addEventListener("load",drawScreen, false);

//적05 건 이미지
var enemy05GunImage = new Image();
enemy05GunImage.src = "./img/v2/fx_missile_enemy.png";
enemy05GunImage.addEventListener("load",drawScreen, false);

//적05 미시일 이미지 및 로드
var weappon05Image = new Image();
weappon05Image.src = "./img/missile01.png";
weappon05Image.addEventListener("load",drawScreen, false);

//적05 엔진 이미지
var engin05Image = new Image();
engin05Image.src = "./img/engin05.png";
engin05Image.addEventListener("load",drawScreen, false); 

//적06 이미지///////////////////////////////////////
var enemy06Image = new Image();
enemy06Image.src = "./img/v2/e06.png";
enemy06Image.addEventListener("load",drawScreen, false); 

//적06 건 이미지
var enemy06GunImage = new Image();
enemy06GunImage.src = "./img/v2/fx_shot_enemy.png";
enemy06GunImage.addEventListener("load",drawScreen, false);

//적06 미시일 이미지 및 로드
var weappon06Image = new Image();
weappon06Image.src = "./img/missile01.png";
weappon06Image.addEventListener("load",drawScreen, false);

//적06 엔진 이미지
var engin06Image = new Image();
engin06Image.src = "./img/engin06.png";
engin06Image.addEventListener("load",drawScreen, false);

//적07 이미지///////////////////////////////////////
var enemy07Image = new Image();
enemy07Image.src = "./img/v2/e07.png";
enemy07Image.addEventListener("load",drawScreen, false); 

//적07 건 이미지
var enemy07GunImage = new Image();
enemy07GunImage.src = "./img/v2/fx_shot_enemy.png";
enemy07GunImage.addEventListener("load",drawScreen, false);

//적07 미시일 이미지 및 로드
var weappon07Image = new Image();
weappon07Image.src = "./img/missile01.png";
weappon07Image.addEventListener("load",drawScreen, false);

//적07 엔진 이미지
var engin07Image = new Image();
engin07Image.src = "./img/engin07.png";
engin07Image.addEventListener("load",drawScreen, false);


//적08 이미지///////////////////////////////////////
var enemy08Image = new Image();
enemy08Image.src = "./img/v2/e08.png";
enemy08Image.addEventListener("load",drawScreen, false); 

//적08 건 이미지
var enemy08GunImage = new Image();
enemy08GunImage.src = "./img/v2/fx_shot_enemy2.png";
enemy08GunImage.addEventListener("load",drawScreen, false);

//적08 미시일 이미지 및 로드
var weappon08Image = new Image();
weappon08Image.src = "./img/bullet02.png";
weappon08Image.addEventListener("load",drawScreen, false);

//적08 엔진 이미지
var engin08Image = new Image();
engin08Image.src = "./img/engin08.png";
engin08Image.addEventListener("load",drawScreen, false);


//적 크기
var enemy_size = 1;

//적 스피드
var enemy_speed = 1;

//적 초기 위치
//var ini_enemyx = parseInt(theCanvas.clientWidth / 2  + cityEnd_x) + Math.floor(Math.random() * 100) - Math.floor(Math.random() * 100); //시작  x
//var ini_enemyy = parseInt(theCanvas.clientHeight / 4 + cityEnd_y) + Math.floor(Math.random() * 50) - Math.floor(Math.random() * 30); //시작 y
var ini_enemyx = parseInt(theCanvas.clientWidth / 2  + cityEnd_x) + Math.floor(Math.random() * 30) - Math.floor(Math.random() * 20); //시작  x
var ini_enemyy = parseInt(theCanvas.clientHeight / 4 + cityEnd_y) + Math.floor(Math.random() * 50) - Math.floor(Math.random() * 30); //시작 y

//적 이동위치
var enemyxx = 0;
var enemyyy = 0;

//적 크기
// var ini_enemyw = 40;
// var ini_enemyh = 55;
// var ini_enemyw = 20;
// var ini_enemyh = 25;
// var ini_enemyw = 42;
// var ini_enemyh = 55;
var ini_enemyw = 42;
var ini_enemyh = 50;

//var ini_enemyw = 60;
//var ini_enemyh = 80;
var enemyw = ini_enemyw;
var enemyh = ini_enemyh;

//적 생명
var ini_enemy_life = 0;
var enemy_life = ini_enemy_life;
var ini_energe_bar = ''  // '■□';   //에너지 바
var energe_bar = ''  // '■□';   //에너지 바

//적 미시일 초기 생성 위치
var weapponX = theCanvas.clientWidth / 2  - cityEnd_size/2 + cityEnd_x;
var weapponY = theCanvas.clientHeight / 5 + cityEnd_size/5;

//적 미시일 초기 이동위치 = 생성위치
var move_weapponX = weapponX;
var move_weapponY = weapponY;

//적 미시일 초기 크기
var weappon_size = 1;

//적 미시일 초기 속도
var weappon_speed = 1;

//적 미시일 초기 방향값
var weappon_Randon = 0;   //적 미사일 방향값은 랜덤하게

//적 새로 출몰 간격
var enemy_dealy_time = 1000;

//화면에 나타나는 적 미시일수(배열)
var weapponArray = new Array();
var weappon_index = 0;     //현재 미사일 인덱스
var weappon_cnt = 1;
var ini_max_weappon_cnt = 6;
var max_weappon_cnt = ini_max_weappon_cnt;
var enemy_collision_yn = "N";

//적 (고유)순번
var enemy_index = null;

//적 타입
var enemy_type = 1;

//적 폭파중 여부
var enemy_collision_yn = 'N';

//적 객체 인스턴스 생성
//적 초기 출현 갯수
var enemy_cnt = 0;
var enemy_array = [];

//create_enemy();

//적 미사일 방향 설정 초기 변수
var weappon_upDown = 1;
var weappon_leftRight = 1;
var weappon_tmp_random = Math.floor(Math.random() * 7)/10;    //플레이어 위치에 따른 미사일 Y축 이동 좌표
//첫번째 보스 
var enemy_boss_01_status = 0;   //적 보스 상태(0:대기, 1:출몰, 2:파괴)
var enemy_boss_01_index = 0;   //적 보스 고유번호
var enemy_boss_01_yn = 'N';    //보스 여부
//두번째 보스
var enemy_boss_02_status = 0;   //적 보스 상태(0:대기, 1:출몰, 2:파괴)
var enemy_boss_02_index = 0;   //적 보스 고유번호
var enemy_boss_02_yn = 'N';    //보스 여부
//적 경계 진입 여부
var enemy_border_over_yn = 'N';

//////////////////// Save_Load_Game 설정값
// gameTime = 4000;
// ini_player_size = 140;
// enemy_boss_01_status = 2;


// ////////////////// 윈도우 os의 경우 둠 터치버튼 숨기기
// if (navigator.platform.substr(0,3) != "Win" ){

//     //$("#TopCtl").hide();
//     $("#MainCtl").hide();
//     //$("#MainCtl2").hide();

//     $("#startCtl").hide();
//     //$(".directCtl").hide();
//     $("#attackCtl").hide();

// }

////////////////// 게임 화면 터치 버튼 매핑 시작
function addJavascript(jsname) {

	var th = document.getElementsByTagName('head')[0];
	var s = document.createElement('script');

	s.setAttribute('type','text/javascript');
	s.setAttribute('src',jsname);
	th.appendChild(s);

}

////////////////// 게임 시작
function gameStart(as_keycode) {
    gdGameCount++;
    window.__gdDying = null;
    if (playerInvulUntil - gameTime > 1000) playerInvulUntil = 0;   //혹시 남은 긴 무적 해제
    //이전 판 화면 갱신 타이머를 먼저 멈춤 (game_init 이 타이머 번호를 덮어써서 예전 타이머가 남아 두 번씩 그려지던 문제)
    if (Timer_Id) { clearInterval(Timer_Id); Timer_Id = null; }
 
    //최초 페이지 로드 여부
    //first_load_yn = "N";

    //키코드 널
    isKeyDown[as_keycode] = false;

    //게임시작사운드
    //start_sound.play(); 

    //게임 변수 초기화
    game_init();

    //테스트 바로 진입: play.html?stage=2 로 열면 새 게임이 공업 지구에서 시작
    var startAtFactory = false, startCentipedePreview = false, startFinalBossPreview = false;
    try { var startParams = new URLSearchParams(window.location.search); startCentipedePreview = startParams.get('boss') === 'centipede' || startParams.get('boss') === 'fusion'; startFinalBossPreview = startParams.get('boss') === 'final'; startAtFactory = gdInitialStage >= 7 || startParams.get('stage') === '2' || startParams.get('stage') === '3' || startParams.get('boss') === 's3mid' || startParams.get('boss') === 's3final' || startParams.get('stage') === '4' || startParams.get('boss') === 's4mid' || startParams.get('boss') === 's4final' || startParams.get('stage') === '5' || startParams.get('boss') === 's5mid' || startParams.get('boss') === 's5final' || startParams.get('boss') === 's5twins' || startCentipedePreview || startFinalBossPreview; } catch (e) {}
    var retryAt = gdRetryStage; gdRetryStage = 0;   //(다시 하기) 죽은 스테이지부터
    //(다시 하기 - 기체를 바꿔서) 다른 기체를 고르면 페이지를 새로 여는데, 그때 주소의 retry=1 로 같은 스테이지·여분 기체 없이 시작
    try { if (gdGameCount == 1 && new URLSearchParams(window.location.search).get('retry') === '1' && gdInitialStage >= 2) retryAt = gdInitialStage; } catch (e) {}
    if (retryAt >= 2) startAtFactory = true;
    if (startAtFactory){
        gdStage = Math.max(2, retryAt || gdInitialStage);
        try {
            if (window.__battleAudio && audio !== window.__battleAudio) audio.pause();
            audio = (window.gdStageTracks && gdStageTracks[gdStage]) ? gdStageTracks[gdStage]() : (gdStage >= 6 && window.gdStage6Track) ? gdStage6Track() : (gdStage >= 5 && window.gdStage4Track) ? gdStage4Track() : (gdStage >= 4 && window.gdStage5Track) ? gdStage5Track() : (gdStage >= 3 && window.gdStage3Track) ? gdStage3Track() : (window.__factoryTrack || GDMusic.track('factory', { volume: 0.62 })); audio.volume = 0.62;   //스테이지 03은 전용 곡
        } catch (e2) {}
    }

    //(테스트 바로 진입) ?stage=2~4 로 바로 시작하면, 앞 스테이지를 지나온 것처럼 게이지를 채워서 시작
    //(스테이지 N -> POWER·SWORD·GUN 각각 N-1칸). 처음부터 하면 그대로 0칸
    if (startAtFactory && gdStage >= 2 && !(window.GDNet && GDNet.active)){   //(멀티 Retry는 POWER·SWORD·GUN 처음부터)
        var stLv = Math.min(POWER_MAX, (gdStage - 1) * LV_STEP);
        powerLevel = Math.max(powerLevel, stLv); swordLevel = Math.max(swordLevel, stLv); gunLevel = Math.max(gunLevel, stLv);
    }

    //사운드 초기화
    audio.play();
    //audio.currentTime  = 0;

    //플레이어 변수 초기화
    player_init();
    if (retryAt >= 2 && !(window.GDNet && GDNet.active)) player_cnt = 1;   //(다시 하기) 스테이지부터 이어 할 때는 남은 기체(여분 목숨) 없이 지금 기체 하나로만 (부활 아이템은 그대로 나옴)

    //적 생성
    create_enemy();

    //진행 상태
    status = 2;
    if (startCentipedePreview || startFinalBossPreview){ warshipDone.b2 = true; gdFactoryFusionStart(); }
    //(테스트 바로 진입) ?boss=s1mid : 스테이지 01 분대장 보스 둘을 쓰러뜨린 것처럼 하고 바로 중간보스(적 수송함) 등장
    try {
        if (gdStage < 2 && new URLSearchParams(window.location.search).get('boss') === 's1mid'){
            enemy_boss_01_status = 2; enemy_boss_02_status = 2; warshipDone.b1 = true; warshipDone.b2 = true;
            foeShipAt = gameTime + 90; foeSoundPrewarm();
        }
    } catch (e) {}
    //(테스트 바로 진입) ?boss=s1final / ?stage=2&boss=s2final : 앞 보스들을 다 쓰러뜨린 것처럼 하고 격침 폭발 -> 최종 보스 등장
    try {
        var fbq = new URLSearchParams(window.location.search).get('boss');
        if ((fbq === 's1final' && gdStage < 2) || (fbq === 's2final' && gdStage === 2)){
            enemy_boss_01_status = 2; enemy_boss_02_status = 2; warshipDone.b1 = true; warshipDone.b2 = true;
            var fbWait = setInterval(function(){ if (status == 2 && gameTime > 90 && !gdFinalBlast && !finalBoss){ clearInterval(fbWait); if (gdStage === 2){ window.__gdStage02FinalPending = true; gdVictoryStart(); } else gdFinalBlastStart(theCanvas.clientWidth / 2, theCanvas.clientHeight * 0.3); } }, 200);   //스테이지 02 최종 보스는 합체 로봇을 쓰러뜨린 뒤(승리 직전) 나옴
        }
    } catch (e) {}

    //타이머 초기화
    clearInterval(Timer_Id);

    Timer_Id = setInterval(drawScreen, 1000/gameFrame);   //게임 프레임(gameFrame은  초기 ini_gameFram 설정값)

    // //목소리 재생모드일경우만 실행
    // if (parseInt(gameTime) <= 100){ 
    //     if (ls_VColor == "yellow") vstart_sound.play();
    // }

    
}


////////////////// 게임 종료
//(다시 하기) 기체 고르기 창: 같은 기체면 바로 이어서, 다른 기체면 그 기체로 같은 스테이지부터 새로 시작 (여분 기체 없이)
function gdRetryPick(){
    if (window.GDNet && GDNet.active){ GDNet.send({ t: 'retry' }); gameEnd(13); return; }   //(멀티) 기체를 바꾸면 페이지가 새로 열려 연결이 끊기므로 같은 기체로 바로 다시 시작
    if (document.getElementById('gdRetryPick')) return;
    var st = gdStage, cur = (mNum == 2) ? 2 : 1;
    var box = document.createElement('div'); box.id = 'gdRetryPick';
    box.style.cssText = 'position:fixed;inset:0;z-index:9999;display:flex;flex-direction:column;align-items:center;justify-content:center;background:rgba(5,10,25,.82);font-family:Arial,sans-serif;color:#cfe8ff;';
    //토글: [MECHA 01 | MECHA 02] 중 하나를 누르면 바로 시작 (글 설명 없이 토글만)
    var pick = cur;
    var tog = document.createElement('div'); tog.style.cssText = 'display:flex;flex-direction:column;border:3px solid #7fe0ff;border-radius:20px;overflow:hidden;'; box.appendChild(tog);   //세로로 위아래
    var opts = [1, 2].map(function(n){
        var b = document.createElement('button'); b.type = 'button'; b.textContent = 'MECHA 0' + n;
        b.style.cssText = 'width:230px;padding:20px 0;border:0;cursor:pointer;font-size:22px;font-weight:bold;letter-spacing:2px;';
        b.onclick = function(ev){ ev.stopPropagation(); pick = n; paint(); startPick(); };   //고르면 바로 시작
        tog.appendChild(b); return b;
    });
    function paint(){
        opts.forEach(function(b, i){ var on = (i + 1) == pick; b.style.background = on ? '#7fe0ff' : 'rgba(20,40,70,.9)'; b.style.color = on ? '#06182c' : '#9fbfdc'; });
    }
    paint();
    function startPick(){
        box.remove();
        if (pick == cur){ gameEnd(13); return; }
        try { localStorage.setItem('mecha_num', pick); } catch (e) {}
        try { audio.pause(); } catch (e) {}
        location.replace('play.html?player=' + pick + (st >= 2 ? '&stage=' + st + '&retry=1' : ''));
    }
    ['click', 'mousedown', 'touchstart', 'pointerdown'].forEach(function(t){ box.addEventListener(t, function(ev){ ev.stopPropagation(); }); });
    document.body.appendChild(box);
}

function gameEnd(as_keycode) {

    if (as_keycode == 13){

        gameStart(13);

    }else {

        audio.pause();
        //onReady();

        $("#GameCanvas").fadeOut( "slow", function() {

            //window.location = 'end.html';
            location.replace("end.html");

        });

    }
}

////////////////// 화면버튼 이벤트발생시 키코드와  맵핑
function moveDirection(as_keycode) {

isKeyCode = as_keycode;
isKeyDown[as_keycode] = true;

}

////////////////// 화면버튼 이벤트발생 종료시 키코드와  맵핑 제거
function moveDirection2(as_keycode) {

isKeyCode = null;
isKeyDown = [];
isKeyDown[as_keycode] = false;

}

////////////////// 화면 리사이징(캠퍼스 재조정)
function fit_resize(theCanvas){

ls_height = window.innerHeight + 30;      //터치 드래그시 상단 주소창 숨기기위해 높이값 더줌.

window.scrollTo(0,1);

//세로모드 일경우 가로모드로 전환유도 메세지 보여줌.
if (window.matchMedia('(orientation: portrait)').matches) {

    document.getElementById('tot_div').style.visibility = 'hidden';
    document.getElementById('tot_hidden').style.display = 'block';

} else {

    document.getElementById('tot_div').style.visibility = 'visible';
    document.getElementById('tot_hidden').style.display = 'none';

}

////////////////// 게임 캠퍼스 재조정
fitToContainer(theCanvas);
}

////////////////// 게임 캠퍼스 재조정(화면 꽉차게)
function fitToContainer(canvas){

//세로 가상 해상도로 캔버스 크기 고정
calcVirtualSize();

$("#tot_div").width("100%");
$("#tot_div").height("100%");
$("#can_div").width(ls_width);
$("#can_div").height(ls_height);
$("#game_div").width(ls_width);
$("#game_div").height(ls_height);

canvas.style.width = ls_width + "px";
canvas.style.height = ls_height + "px";
canvas.width = ls_width;
canvas.height = ls_height;

//실제 화면에 맞게 확대/축소
fit_scale();

}

////////////////// 게임 변수 초기화
function game_init(){
    //(다시 하기) 게임오버(목숨 다 씀)에서 Retry 하면 죽은 스테이지부터 다시 시작 (스테이지 2 이상일 때만, gameStart 에서 사용). 아래에서 status 가 바뀌기 전에 기억
    if (status == 4 && gdStage >= 2 && parseInt(player_cnt) <= 0) gdRetryStage = gdStage;

    Context5.drawImage(backgroundImage, backgroundX, backgroundY,backgroundWidth,backgroundHeight); 

    first_load_yn = "N";  //머지? 이러게하니 잘되네...

    //플레이어 초기화
    player_init();

    //게임 초기화(플레이어 갯수(보너스)가 더이상 없는경우만 수행한다.)
    if (parseInt(player_cnt) > 0){
        return;
    }

    //게임 제일 처음 로드 여부
    first_load_yn = "N";

    //오디오 처음부터
    audio.currentTime  = 0;

    status = ini_status;
    gameFrame = ini_gameFrame;
    gameTime = init_gameTime;
    gameScore = init_gameScore;
    window.__gdLaunchSnd = false;   //새 게임 출격 소리 다시 허용
    window.__gdStartVoice = false;  //새 게임 출발 대사 다시 허용
    window.__lastVoice = null; gdCap.text = '';   //새 게임: 직전 대사 기록 지움
    gdStory = { lv: 0, melee: false, jets: false, b1: 0, b2: 0, life: 99, score: 0 }; gdSayLast = {};
    //새 게임: 파워/캡슐/레일건 탄 초기화
    powerLevel = mechaBasePower(); gunLevel = 0; gunShots = []; mgAcc = {}; capsules = []; railShots = []; nextCapsule = 700; nextReviveItem = 0; nextWeaponItem = 0; window.__gdLuckyAt = 0; reviveScoreGiven = 0; nextHealItem = 0; stage2ReviveDropped = false; aimX = null;
    swordLevel = 0; slashes = []; sparks = []; popText = []; nextCharge = 1500;
    eBullets = [];
    //(다시 하기 버그 수정) gameTime 이 0 부터 다시 시작하므로, 지난 판 시간 기록이 남아 있으면
    //화면이 계속 흔들리고(shakeUntil) 총이 안 나감(lastRailShot/lastAutoFire 등이 미래 시각) -> 모두 초기화
    shakeUntil = 0; playerInvulUntil = 0; dashInvulUntil = 0; gearFlashUntil = 0; camShotUntil = 600; camKick = 0;
    lastAutoFire = -999; lastRailShot = -99; lastWeaponFire = -99; lastSlash = -99; lastDirTap = { code: null, t: -99 }; lastGun = -99; gunFlash = 0; gdStage = 1; gdVictory = null;
    laser_charge_start_time = 0; swordStrttime = 0; swordChargetime = 0;
    dash = null; dashGhosts = []; playerLunge = null; playerKnock = null; clashFx = [];
    droneBeams = []; bombs = []; blasts = []; ionShots = []; pMissiles = []; dmgParts = []; motionTrail = []; leanPrevX = null; playerLean = 0;
    introSettled = false;
    Timer_Id = init_Timer_Id;
    cityEnd_size = init_cityEnd_size;
    cityEnd_x = init_cityEnd_x;
    cityEnd_y = init_cityEnd_y;
    enemy_size = enemy_size;
    enemy_speed = enemy_speed;

    //남은 플레이어 갯수(보너스)
    //ini_player_cnt = 0;
    player_cnt = ini_player_cnt;

    //enemyx = parseInt(theCanvas.clientWidth / 2); //시작  x
    //enemyy = parseInt(theCanvas.clientHeight / 4); //시작 y 
 
    enemy_boss_01_status = 0;   //적 보스 상태(0:대기, 1:출몰, 2:파괴)
    enemy_boss_01_index = 0;   //적 보스 고유번호
    enemy_boss_01_yn = 'N';    //보스 여부

    enemy_boss_02_status = 0;   //적 보스 상태(0:대기, 1:출몰, 2:파괴)
    enemy_boss_02_index = 0;   //적 보스 고유번호
    enemy_boss_02_yn = 'N';    //보스 여부

    //전함01 초기화
    warship = null; warshipDone = {}; foeShip = null; gdFinalReset();
    ship01x = ini_ship01x;
    ship01y = ini_ship01y;

    //보너스 발생 여부
    bonus_cnt = 1;

    //공격스킬
    skill = 0; ownedWeapons = [];   //처음엔 특수무기 없음 (지상 기관총 + 검만). 무기 아이템을 먹으면 생김
    sword_yn = 'N'; 

    //적 생명
    ini_enemy_life = 5;
    enemy_life = ini_enemy_life;
    ini_energe_bar = ''  // '■□';   //에너지 바
    energe_bar = ''  // '■□';   //에너지 바

    //적 미시일 초기 생성 위치
    weapponX = theCanvas.clientWidth / 2  - cityEnd_size/2 + cityEnd_x;
    weapponY = theCanvas.clientHeight / 5 + cityEnd_size/5;

    //적 미시일 초기 이동위치 = 생성위치
    move_weapponX = weapponX;
    move_weapponY = weapponY;

    //적 미시일 초기 크기
    weappon_size = 1;

    //적 미시일 초기 속도
    weappon_speed = 1;

    //적 미시일 초기 방향값
    weappon_Randon = 0;   //적 미사일 방향값은 랜덤하게

    //적 새로 출몰 간격
    enemy_dealy_time = 1000;

    //화면에 나타나는 적 미시일수(배열)

    enemy_type = 1;
    enemy_cnt = 0;
    enemy_array = [];

    enemyx = ini_enemyx;
    enemyy = ini_enemyy;

    enemyxx = enemyxx;
    enemyyy = enemyyy;

    enemy_life = ini_enemy_life;

    isKeyCode = null;
    isKeyDown = [];
	strKeyEventValue = "None";
    weapponArray = [];
    weappon_cnt = 1;
    ini_max_weappon_cnt = 8;
    max_weappon_cnt = ini_max_weappon_cnt;
    warp_distance = ini_warp_distance;

    pmovex = 0;
    pmovey = 0; 
    isBfKeyCode = null;
    isKeyCode = "81";
    strKeyEventValue = "";
    back_distance = 0;
    back_distance2 = 0;
    back_distance3 = 0;

    //배경종점으로부터의 플레이어 거리
    Pdistance = init_Pdistance;

    //배경종점으로부터의 적 거리
    Edistance = init_Edistance;

    //적 타입
    enemy_type = 1;
 

    //적 크기
    enemyw = ini_enemyw;
    enemyh = ini_enemyw;

    //적 초기 위치
    //enemyx = parseInt(theCanvas.clientWidth / 2  + cityEnd_x) + (Math.floor(Math.random() * 100))  + (Math.floor(Math.random() * 300)) - (Math.floor(Math.random() * 300)); //시작  x
    //enemyy = parseInt(theCanvas.clientHeight / 4) + (Math.floor(Math.random() * 300)) - (Math.floor(Math.random() * 300)); //시작 y

    //적 생명
    ini_enemy_life = 5;
    enemy_life = ini_enemy_life;
    ini_energe_bar = ''  // '■□';   //에너지 바
    energe_bar = ''  // '■□';   //에너지 바

    //적 미시일 초기 생성 위치
    weapponX = theCanvas.clientWidth / 2  - cityEnd_size/2 + cityEnd_x;
    weapponY = theCanvas.clientHeight / 5 + cityEnd_size/5;
    //적 미시일 초기 이동위치 = 생성위치
    move_weapponX = weapponX;
    move_weapponY = weapponY;


    weappon_upDown = 1;
    weappon_leftRight = 1;
    weappon_tmp_random = Math.floor(Math.random() * 5)/10;    //플레이어 위치에 따른 미사일 Y축 좌표

    enemy_dealy_time = 1000;

    //화면에 나타나는 적 미시일수(배열)
    //weapponArray = [];
    weappon_cnt = 1;
    //ini_max_weappon_cnt = 5;
    max_weappon_cnt = ini_max_weappon_cnt;
    enemy_collision_yn = "N";
    enemy_index = null;

    //적 경계 진입 여부
    enemy_border_over_yn = 'N';

    //방향키코드 초기화
    isKeyCode = null;
    isBfKeyCode = null;

    //배경 최기화
    backgroundWidth = theCanvas.clientWidth; 
    backgroundHeight = theCanvas.clientHeight;  
    backgroundX = 0; 
    backgroundY = 0;   
    backgroundAngle = 0;
    Context3.restore();

    //폭멸탄 변수 초기화 
    timmer_sound.pause();
    laser_charge_total_time = 0;
    laser_charge_start_time  = gameTime;  

}

////////////////// 플레이어 변수 초기화
function player_init(){
 
     
    introSettled = false;   //다시 시작할 때도 시작 위치로
    //이전 플레이어 진행방향 키값 => 속도변경시 방향키 새로 안눌러두 이전 방향으로 계속해서 진행되도록 하기위해 필요
    wayBefore = null;
    wayBefore2 = null;
    playerWidth = ini_player_width;
    playerHeight = ini_player_height;
    player_size = ini_player_size;
    playerX = ini_playerX;
    playerY = ini_playerY;
    pmovex = 0;
    pmovey = 0;
    Pspeed = ini_Pspeed;
    before_pspeed = 10;
    ini_player_life = (mNum == 2) ? 5 : 6;   //남성형은 공격력이 강한 만큼 체력(에너지)도 1칸 더 (여성형 5칸, 남성형 6칸)
    player_life = ini_player_life;
    playerImage = player;
    playerSword_Image = noneImage;
    playerSkillImage = playerSkill_01Image;
    laserImage = laser;
    player_warp = warp;

    //폭멸탄 변수 초기화 
    timmer_sound.pause();
    laser_charge_total_time = 0;
    laser_charge_start_time  = gameTime;  
    //l_width = 2;  
    //skill = 1;
    //laser_charge_start_time = gameTime;
    //player_cnt = ini_player_cnt;
    //enginImage = enginImage;
    //enginImage.src = enginImage.src;
    power = 1;
    //무적시간
    ready_time = ini_ready_time;
    //조준관역 좌표도 기본으로
    xxAim = 0;
    yyAim = 0;
}

////////////////// 플레이어 경계 이탈 방지
function player_border(){
    if (player_size > 140) return;   //출격 연출 중에는 가장자리 제한 안 함(떨림 방지)

    ////플레이어 켐퍼스 배경 이탈방지 => 키다운 이벤트에서 선언하면 경계를 빠져나가는 경향이 있어서 스크린 로드에 선언///////
    if (playerX + playerWidth >= maxX){
        playerX = maxX - playerWidth - 1;  //1 은 반동
        pmovex = 0;
    };
    if (playerX <= minX){
        playerX = minX + 1;
        pmovex = 0;
    };
    //모바일에서는 아래쪽 조작 버튼 영역으로 내려가지 않도록
    var playerMaxY = isTouchControl() ? maxY - CTRL_AREA_H : maxY;
    if (playerY + playerHeight >= playerMaxY ){
        playerY = playerMaxY  - playerHeight - 1;
        pmovey = 0;
    };
    if (playerY <= minY){
        playerY = minY  + 1;
        pmovey = 0;
    };
}

////////////////// 플레이어 거리
function player_didtance(){

    //게임방향타겟(배경 중심점)으로부터의 거리
    //출격 연출 중에는 시작 자리 기준 거리로 고정: 실제 위치로 계산하면 크기->위치->거리->크기가 서로 키워
    //기체가 화면 밖 엄청난 크기로 튀고(연출이 안 보임) 시작 위치가 엉뚱해지던 문제
    if (player_size > 140){
        var sxp = maxX / 2 - 88, syp = maxY * PLAYER_START_Y - 88;
        Pdistance = Math.sqrt(Math.pow(theCanvas.clientWidth / 2 + cityEnd_x - sxp, 2) + Math.pow(theCanvas.clientHeight / 4 - syp, 2));
        return;
    }
    Pdistance = Math.sqrt(Math.pow(Math.abs(parseInt(((theCanvas.clientWidth / 2  + cityEnd_x) - playerX))),2) + Math.pow(Math.abs(parseInt(theCanvas.clientHeight / 4 - playerY)),2));

}

////////////////// 적 거리
function enemy_didtance(){

    //게임방향타겟(배경 중심점)으로부터의 거리
    this.Edistance = Math.sqrt(Math.pow(Math.abs(parseInt(((theCanvas.clientWidth / 2  + cityEnd_x) - this.enemyx))),2) + Math.pow(Math.abs(parseInt(theCanvas.clientHeight / 4 - this.enemyy)),2));

}

////////////////// 플레이어 이동
var angle=0;
function player_move(){ 

    //플레이어 초기 시작시 잠시만 무적 모드
    ready_time--;
    directionDblTime++;

    if (directionDblTime < 100 && isKeyCode == isBfKeyCode && isBfKeyCode != null){ 
        //console.log("isBfKeyCode + ',' + directionDblTime:", isBfKeyCode + ',' + directionDblTime);
        directionDblTime = 0;
        isBfKeyCode = null;

        laser_yn = 'N';
        sword_yn = 'N';
        
    }

    if (ready_time > 0 ){ 
        //방어막 소리는 시작할 때 한 번만
        if (ready_time == ini_ready_time - 1 && status == 2){ warp_sound.currentTime = 0; warp_sound.play(); }
        playerImage = player_shield; 
        player_collision_yn = 'Y'; 
        wayBefore = null;
        wayBefore2 = null;
        isKeyDown = [];
        isKeyCode = null;  
        
        laser_yn = 'N';
        sword_yn = 'N';
        pmovex = 0;
        pmovey = 0; 
        isBfKeyCode = null;
		// isKeyCode = "81";
        // strKeyEventValue = "";
    }else { 
        playerImage = player;
        player_collision_yn = 'N'; 
    }

    //플레이어가 움직이면 필살기 충전은 초기환된다.
    //laser_charge_total_time = 0;
    //laser_charge_start_time = gameTime;
    //+ power/50000;
    //방향이동(키이벤트보다는 프레임에 설정하는게 더 부드러움.)
	//대각선방향 => 상하좌우키 동시 누른것과 같음.
	//좌상
	if (isKeyDown[103] || isKeyCode == 36 ) {
        wayBefore = 'LU';
		//pmovex = pmovex - 0.1 * Pspeed/2;
        //pmovey = pmovey - 0.1 * Pspeed/2;
        pmovex = pmovex - Pspeed;
        pmovey = pmovey - Pspeed;        
        playerImage = player_135;
	}else

	//우상
	if (isKeyDown[105] || isKeyCode == 33  ) {
        wayBefore = 'RU';
		//pmovex = pmovex + 0.1 * Pspeed/2;
        //pmovey = pmovey - 0.1 * Pspeed/2;
        pmovex = pmovex + Pspeed;
        pmovey = pmovey - Pspeed;
        playerImage = player_45;
	}else

	//좌하
	if (isKeyDown[97] || isKeyCode == 35 ) {
        wayBefore = 'LD';
		//pmovex = pmovex - 0.1 * Pspeed/2;
        //pmovey = pmovey + 0.1 * Pspeed/2;
        pmovex = pmovex - Pspeed;
        pmovey = pmovey + Pspeed;
        //playerImage = player;
        playerImage = player_135;
	}else

	//우하
	if (isKeyDown[99] || isKeyCode == 34 ) {
        wayBefore = 'RD';
		//pmovex = pmovex + 0.1 * Pspeed/2;
        //pmovey = pmovey + 0.1 * Pspeed/2;
		pmovex = pmovex + Pspeed;
        pmovey = pmovey + Pspeed;        
        //playerImage = player;
        playerImage = player_45;
	}else { 
        //87/65/83/68
        //좌
        if (strKeyEventValue == "ArrowLeft"  || isKeyCode == 37 || isKeyDown[65] || isKeyCode == 65){
            //--pmovex;
            wayBefore = 'L'; 
            strKeyEventValue = "ArrowLeft";
            //pmovex = pmovex - 0.1 * Pspeed / 2;
            pmovex = pmovex - Pspeed;
            playerImage = player_180;

        }

        //우
        if (strKeyEventValue == "ArrowRight"  || isKeyCode == 39 || isKeyDown[68] || isKeyCode == 68){
            //++pmovex;
            wayBefore = 'R';
            strKeyEventValue = "ArrowRight";
            //pmovex = pmovex + 0.1 * Pspeed / 2;
            pmovex = pmovex + Pspeed;
            playerImage = player_360; 
        }

        //상
        if (strKeyEventValue == "ArrowUp"   || isKeyCode == 38 || isKeyDown[87] || isKeyCode == 87){
            wayBefore = 'U';
            strKeyEventValue = "ArrowUp";
            //pmovey = pmovey - 0.1 * Pspeed / 2;
            pmovey = pmovey - Pspeed;
            playerImage = player_90;
        }

        //하
        if (strKeyEventValue == "ArrowDown"   || isKeyCode == 40 || isKeyDown[83] || isKeyCode == 83){
            wayBefore = 'D';
            strKeyEventValue = "ArrowDown";
            //pmovey = pmovey + 0.1 * Pspeed / 2;
            pmovey = pmovey + Pspeed;
            playerImage = player_270;
        }

        //이전키코드
        if(isKeyCode) isBfKeyCode = isKeyCode;
        
        //이전 방향키 
        if(wayBefore) wayBefore2 = wayBefore;
    }

	//와프(공간 이동)
	//if (isKeyDown[17] || isKeyCode == 17) {
    if (isKeyDown[16] || isKeyCode == 16) {

        //alert(wayBefore + "," + wayBefore2);
        
        warp_sound.currentTime  = 0;
        warp_sound.play();

        //조준관역 좌표도 기본으로
        xxAim = 0;
        yyAim = 0;   
        
        //와프 이미지로 변경
        for (var i=0;i<=warp_distance + power/100;i++){

            //공간이동 이미지
            Context.drawImage(player_warp,playerX,playerY,playerWidth + Math.floor(Math.random() * 2),playerHeight + Math.floor(Math.random() * 3))

            //warp_sound.play();   //공간이동시 사운드

            if (wayBefore == "U"){
                playerY = playerY - i;
            }if (wayBefore == "D"){
                playerY = playerY + i;
            }else if (wayBefore == "R"){
                playerX = playerX + i;
            }else if(wayBefore == "L"){
                playerX = playerX - i;
            }else if (wayBefore == "LU"){
                playerX = playerX - i;
                playerY = playerY - i;
            }else if (wayBefore == "RU"){
                playerX = playerX + i;
                playerY = playerY - i;
            }else if(wayBefore == "LD"){
                playerX = playerX - i;
                playerY = playerY + i;
            }else if (wayBefore == "RD"){
                playerX = playerX + i;
                playerY = playerY + i;
            }else {
                //playerY = playerY - i /2;
                playerX = playerX;
                playerY = playerY;
            }

            //playerY = playerY - i;

            isKeyDown = [];
            isKeyCode = null;            
        }

       isKeyDown = [];
       isKeyCode = null;
       wayBefore = null;
       //if (!(wayBefore)) wayBefore = wayBefore2;

        //wayBefore = null;
        pmovex = 0;
        pmovey = 0;

	}

    //레이저
	if (isKeyDown[32] || isKeyCode == 32 ) {

        
        //게임상태가 진행중이 않은(종료 또틑 멈춤) 경우 레이저버튼 클릭시 재시작
		if (status != 2)
		{
            gameStart(13);
		}

        //레이져 변수 초기화
        laser_init();
        laser_yn = 'Y';
        laser_move(); 

        //공격 스킬구분에 따른 공격 레이져 초기변수(레이져 스킬인 1인경우만 레이져 사운드 재생)
        // if (skill == 0){
        //     sword_sound.currentTime  = 0.2;
        //     sword_sound.play(); 
        // }else 

        if (skill == 1){
            shootgun_sound.currentTime  = 0.2;
            shootgun_sound.play(); 
        }else if (skill == 2){
            laser_sound.currentTime  = 0;
            laser_sound.play();
        }else if (skill == 3){
            laser_charge_total_time = 0;
            laser_charge_start_time  = gameTime;  
            //폭탄 장착 소리 추가
            timmer_sound.currentTime  = 0.8;
            timmer_sound.play();
        }else if (skill == 4){
            laser_charge_total_time = 0;
            laser_charge_start_time  = gameTime;  
            warp_sound.play();
        }else if (skill == 5){
            
            // if(laser_charge_total_time > 0) return;
            // if(l_width < 32) return;
 
            missile_sound.currentTime  = 0.8;
            missile_sound.play();
        }

        isKeyDown = [];
        isKeyCode = null;   
	}

    //스킬체인지
    //if(isKeyCode == 16 || isKeyCode == 12){
    if(isKeyCode == 67){
        pmovex = 0;
        pmovey = 0;
        playerImage = player;
    }

    //출격 연출 중(READY 전후)에는 조작을 받지 않음: 미리 누르고 있으면 이동 속도가 계속 쌓였다가
    //연출이 끝나는 순간 한꺼번에 튀어 엉뚱한 위치에서 시작하던 문제
    if (player_size > 140){ pmovex = 0; pmovey = 0; dash = null; }
    if (window.__gdDying){ pmovex = 0; pmovey = 0; dash = null; }   //폭발 중에는 조작 안 받음
    //이동좌표에 따른 플레이어 사이즈 조정
    playerX = playerX + pmovex;
    playerY = playerY + pmovey;

    // playerWidth = ini_player_width * player_size/100000*Pdistance*0.8
    // playerHeight = ini_player_height * player_size/100000*Pdistance*0.8
    // playerWidth = ini_player_width * player_size/100000*Pdistance*0.6;
    // playerHeight = ini_player_height * player_size/100000*Pdistance*0.6;
    var oldPW = playerWidth, oldPH = playerHeight;
    playerWidth = ini_player_width * player_size/100000*Pdistance*PLAYER_SCALE;   //세로모드: 새 기체가 잘 보이도록 키움(원래 0.4)
    playerHeight = ini_player_height * player_size/100000*Pdistance*PLAYER_SCALE;
    if (playerWidth < PLAYER_MIN_SIZE) {
        //원근감: 화면 위(앞, 소실점 쪽)로 전진할수록 조금씩 작아짐 -> 앞의 총알 사이로 피하기 쉬움
        //시작 위치(아래)에서는 원래 크기, 맨 위에서는 PLAYER_FAR_SCALE 까지만 (너무 작아지지 않게)
        //가장 작은 곳은 목표가 있는 도로 끝 수평선(소실점 높이), 그보다 위로 가면 다시 조금 커짐
        var pcy = playerY + oldPH / 2, topY = minY + PLAYER_MIN_SIZE * 0.3, baseY = maxY * PLAYER_START_Y, hzY = theCanvas.clientHeight / 4;
        var sc;
        if (pcy >= hzY) sc = PLAYER_HORIZON_SCALE + (1 - PLAYER_HORIZON_SCALE) * Math.min(1, (pcy - hzY) / (baseY - hzY));
        else sc = PLAYER_FAR_SCALE + (PLAYER_HORIZON_SCALE - PLAYER_FAR_SCALE) * Math.max(0, (pcy - topY) / (hzY - topY));
        var ps = PLAYER_MIN_SIZE * sc;
        playerWidth = ps; playerHeight = ps;
        //크기가 바뀌어도 기체 중심은 그대로 (작아지며 옆으로 밀리지 않게)
        if (oldPW > 0 && oldPW <= PLAYER_MIN_SIZE + 1) { playerX += (oldPW - ps) / 2; playerY += (oldPH - ps) / 2; }
    }
    
    //멀리 가도 플레이어 최소크기는 유지
    if (parseInt(playerWidth) <= parseInt(ini_player_width/3)){
        playerWidth = parseInt(ini_player_width/3);
    }
    if (parseInt(playerHeight) <= parseInt(ini_player_height/3)){
        playerHeight = parseInt(ini_player_height/3);
    } 

    //(예전 무기 장착 그림은 기체와 어울리지 않아 사용 안 함 -> 아래 drawWeaponGear 에서 기체에 맞게 그림)
    if (window.gdMpHidden && gdMpHidden()){ motionTrail = []; } else   //(멀티) 목숨을 다 써서 대기 중이면 기체를 아예 그리지 않음
    if (window.__gdDying){ drawDeathFx(playerX, playerY, playerWidth, playerHeight); } else {   //마지막 폭발 중에는 기체 대신 폭발
    //움직임 연출: 잔상 + 움직이는 쪽으로 부드럽게 기울기
    leanUpdate();
    drawMotionTrail();
    var lcx = playerX + playerWidth / 2, lcy = playerY + playerHeight * 0.55;
    Context.save(); Context.translate(lcx, lcy); Context.rotate(playerLean); Context.translate(-lcx, -lcy);
    //기체가 배경에서 잘 보이도록 푸른 빛 테두리, 맞은 뒤 무적 시간에는 깜빡임
    Context.save();
    if (gameTime < playerInvulUntil && Math.floor(gameTime / 4) % 2 == 0) Context.globalAlpha = 0.3;
    //(최적화) 매 프레임 빛 번짐 계산 대신 미리 그려둔 빛 테두리 그림 사용
    drawFemDetails(playerX, playerY, playerWidth, playerHeight, false);   //(기체 02) 리본은 몸 뒤에
    drawGlowImage(playerImage, FEM ? '255,110,190' : '120,210,255', 16, playerX, playerY, playerWidth, playerHeight);   //(떨림 수정) 크기 무작위 흔들림 제거
    Context.restore();
    //새 기체: 등/다리 추진기 불꽃(움직임에 따라 세기와 방향이 바뀜)
    drawThrusters(playerX, playerY, playerWidth, playerHeight);
    drawFemDetails(playerX, playerY, playerWidth, playerHeight, true);    //(기체 02) 반짝이 별가루
    //무기 장착 모습(기체 어깨/등에 붙는 장비)
    drawWeaponGear(playerX, playerY, playerWidth, playerHeight);
    //많이 맞으면 연기/불꽃/불티 (엔진이 부서져 가는 느낌)
    drawDamageFx(playerX, playerY, playerWidth, playerHeight);
    Context.restore();   //기울기 끝
    }
  
    //엔진 부스터 방향
    //전진,좌상,우상
    if (strKeyEventValue == "ArrowUp" || isKeyCode == 38 || isKeyDown[103] || isKeyCode == 36 || isKeyCode == 87 || isKeyDown[105] || isKeyCode == 33){
        // engin01_sound.currentTime  = 2;
        // engin01_sound.play();   //엔진 점화 사운드
        Context.drawImage(player_enginImage,playerX + playerWidth/2,playerY + playerHeight/30,playerWidth/5 + Math.floor(Math.random() * 3),playerHeight/4 + Math.floor(Math.random() * 4));
        Context.drawImage(player_enginImage,playerX + playerWidth/3,playerY + playerHeight/30,playerWidth/5 + Math.floor(Math.random() * 3),playerHeight/4 + Math.floor(Math.random() * 4));
        Context.drawImage(player_enginImage,playerX + playerWidth/2,playerY + playerHeight/15,playerWidth/5 + Math.floor(Math.random() * 5),playerHeight/4 + Math.floor(Math.random() * 3));
        Context.drawImage(player_enginImage,playerX + playerWidth/3,playerY + playerHeight/15,playerWidth/5 + Math.floor(Math.random() * 6),playerHeight/4 + Math.floor(Math.random() * 5));
    }
    //좌
    if (strKeyEventValue == "ArrowLeft"  || isKeyCode == 37  || isKeyDown[65] || isKeyCode == 65){
        //engin01_sound.currentTime  = 1;
        //engin01_sound.play();
        Context.drawImage(player_enginImage,playerX  + playerWidth/9,playerY + playerHeight/8,playerWidth/3 + Math.floor(Math.random() * 3),playerHeight/7 + Math.floor(Math.random() * 2));
        Context.drawImage(player_enginImage,playerX + playerWidth/5,playerY + playerHeight/10,playerWidth/2 + Math.floor(Math.random() * 4),playerHeight/8 + Math.floor(Math.random() * 3));
        Context.drawImage(player_enginImage,playerX  + playerWidth/8,playerY + playerHeight/6,playerWidth/3 + Math.floor(Math.random() * 3),playerHeight/7 + Math.floor(Math.random() * 2));
        Context.drawImage(player_enginImage,playerX + playerWidth/4,playerY + playerHeight/6,playerWidth/2 + Math.floor(Math.random() * 4),playerHeight/8 + Math.floor(Math.random() * 3));
    }
	//우
    if (strKeyEventValue == "ArrowRight"  || isKeyCode == 39 || isKeyDown[68] || isKeyCode == 68){
        //engin01_sound.currentTime  = 1;
        //engin01_sound.play();
        Context.drawImage(player_enginImage,playerX  + playerWidth/1.9,playerY + playerHeight/8,playerWidth/3 + Math.floor(Math.random() * 3),playerHeight/7 + Math.floor(Math.random() * 2));
        Context.drawImage(player_enginImage,playerX + playerWidth/4,playerY + playerHeight/10,playerWidth/2 + Math.floor(Math.random() * 4),playerHeight/8 + Math.floor(Math.random() * 3));
        Context.drawImage(player_enginImage,playerX  + playerWidth/2,playerY + playerHeight/6,playerWidth/3 + Math.floor(Math.random() * 3),playerHeight/7 + Math.floor(Math.random() * 2));
        Context.drawImage(player_enginImage,playerX + playerWidth/4,playerY + playerHeight/6,playerWidth/2 + Math.floor(Math.random() * 4),playerHeight/8 + Math.floor(Math.random() * 3));

    }
	// //하
    // if (strKeyEventValue == "ArrowDown"   || isKeyCode == 40){
    //     //engin01_sound.currentTime  = 1;
    //     engin01_sound.play();
    // }
    //플레이어 에너지 표시
    //enemy_energe(player_life);
    player_energe();
    //START 전(아직 기체가 없을 때)과 출격 연출 중에는 게이지를 그리지 않음
    if ((status == 2 || status == 3) && player_size <= 140 && playerImage != noneImage && !(window.gdMpHidden && gdMpHidden())) Context.fillText(penerge_bar,playerX,playerY - 10);   //(멀티) 대기 중(기체 없음)에는 게이지도 안 보임

}

////////////////// 플레이어 레이져 초기화
function laser_init(){
    laserX = playerX + playerWidth/2;
    laserY = playerY;
    //레이져 초기 이동위치 = 생성위치
    lmovex = laserX;
    lmovey = laserY - 5; 
    lmovex2 = laserX - 15;
    lmovey2 = laserY - 15;
    lmovex3 = laserX + 15;
    lmovey3 = laserY - 15;
    lmovex4 = laserX - 15;
    lmovey4 = laserY + 15;

    //레이져 초기 크기
    l_height = 1;
    l_width = 2; 

    //레이져 초기 속도
    lspeed = 1;
    //레이져 발사 여부
    laser_yn = 'N'; 
             
    //레이져 초기화
    laser_charge_total_time = 0;      
    laser_charge_start_time  = gameTime;
    l_width = 2;   
    
    // //조준관역 좌표도 기본으로
    // xxAim = 0;
    // yyAim = 0; 

    // smovex = playerX + playerWidth/2;
    // smovey = playerY;  
    // sword_yn = 'N'; 

}


////////////////// 플레이어 검 공격
var swordMoveCnt=0;
var swordStrttime=0;
var swordChargetime=0;
function sword_move(){    
    //새 검 공격: 검 버튼(또는 마우스 휠)을 누르면 마지막으로 민 방향으로 화려한 베기
    if (sword_yn == 'Y'){ sword_yn = 'N'; gdSlash(lastSwipeDir); }
    return;
    
    if (sword_yn == 'Y'){
        laser_yn = 'N'; 
        //sword_yn = 'Y'; 
        //조준관역 좌표도 기본으로
        xxAim = 0;
        yyAim = 0; 
    
        smovex = playerX + playerWidth/2;
        smovey = playerY;   

        smovex2 = playerX + playerWidth/2;
        smovey2 = playerY;           
        //laser_init();  

        
        //연속으로 검을 휘두르면 검기가 발사된다.
        ++swordMoveCnt;   
        //playerSword_Image = noneImage;
        if(swordMoveCnt>20){
            //alert("필상길");
            //기합소리01
            shout03_sound.currentTime  = 0.3;
            shout03_sound.play(); 
            
            //기본
            // s_width = s_width++*0.8 + 2;  
            // s_height = s_height++*0.8 + 2; 
            // smovex = smovex + playerWidth*1.6; 

            // for (var i=0;i<=4;i++){    
            //     smovex = smovex - i*i*i;
            //     smovey = smovey - i*i*i;
            //     //Context.drawImage(playerSword_Image,smovex-i++,smovey-i++,s_width,s_height);
            //     Context.drawImage(playerSword_Image,smovex,smovey,s_width,s_height);
            // }   

            // for (var i=0;i<=4;i++){    
            //     smovex = smovex - i*i*i;
            //     smovey = smovey + i*i*i;
            //     //Context.drawImage(playerSword_Image,smovex-i++,smovey-i++,s_width,s_height);
            //     Context.drawImage(playerSword_Image,smovex,smovey,s_width,s_height);
            // }   

            // for (var i=0;i<=4;i++){    
            //     smovex = smovex + i*i*i;
            //     smovey = smovey + i*i*i;
            //     //Context.drawImage(playerSword_Image,smovex-i++,smovey-i++,s_width,s_height);
            //     Context.drawImage(playerSword_Image,smovex,smovey,s_width,s_height);
            // }   

            // for (var i=0;i<=4;i++){    
            //     smovex = smovex + i*i*i;
            //     smovey = smovey - i*i*i;
            //     //Context.drawImage(playerSword_Image,smovex-i++,smovey-i++,s_width,s_height);
            //     Context.drawImage(playerSword_Image,smovex,smovey,s_width,s_height);
            // }               


            //최고
            //우
            // if (isKeyCode == 39 || isKeyCode == 68){
            //     playerSword_Image=playerSword_RightImage; 

            //     s_width = s_width++*1.8 + 2;  
            //     s_height = s_height++*1.8 + 2; 
            //     smovex = smovex - playerWidth*1.6;
            // } 
            // //좌
            // if (isKeyCode == 37 || isKeyCode == 65){
            //     playerSword_Image=playerSword_LeftImage;

            //     s_width = s_width++*1.8 - 2;  
            //     s_height = s_height++*1.8 + 2; 
            //     smovex = smovex - s_width*1.3 + 280;
            //     smovex = smovex - playerWidth*1.8;         
            // }      
            // //하
            // if (isKeyCode == 40 || isKeyCode == 83){
            //     playerSword_Image=playerSword_DownImage;

            //     s_width = s_width++*1.8 + 2;  
            //     s_height = s_height++*1.8 + 2; 
            //     smovex = smovex - playerWidth*4;     
            //     smovex = smovex + playerWidth*1.8;              
            // }  
            //상 
            //if (isKeyCode == 38 || isKeyCode == 87){ 
                // playerSword_Image=playerSword_UpImage;

                // s_width = s_width++*1.8 + 2;  
                // s_height = s_height++*1.8 + 2; 
                // smovex = smovex - s_width*1.3 + 280;                
                // smovex = smovex - playerWidth*4;     
                // smovex = smovex + playerWidth*1.8;                 
            //}      

            //playerSword_Image=playerSword_UpImage;

            s_width = s_width++*1.8 + 2;  
            s_height = s_height++*1.8 + 2; 
            smovex = smovex - s_width*1.3 + 280;                
            smovex = smovex - playerWidth*4;     
            smovex = smovex + playerWidth*1.8;   

            for (var i=0;i<=4;i++){    
                smovex = smovex - i*i*i;
                smovey = smovey - i*i*i;
                smovey = smovey - 60;
                //Context.drawImage(playerSword_Image,smovex-i++,smovey-i++,s_width,s_height);
                Context.drawImage(playerSword_UpImage,smovex,smovey,s_width,s_height);
            }  

            //playerSword_Image=playerSword_DownImage;

            s_width2 = s_width2++*1.8 + 2;  
            s_height2 = s_height2++*1.8 + 2; 
            smovex2 = smovex2 - playerWidth*4;     
            smovex2 = smovex2 + playerWidth*1.8;   
            
            for (var i=0;i<=4;i++){    
                smovex2 = smovex2 + i*i*i;
                smovey2 = smovey2 - i*i*i;
                smovey2 = smovey2 - 60;
                //Context.drawImage(playerSword_Image,smovex-i++,smovey-i++,s_width,s_height);
                Context.drawImage(playerSword_DownImage,smovex2,smovey2,s_width2,s_height2);
            }              

            
            if(swordMoveCnt<100){
                 //sword_yn = 'N'; 
                 //playerSword_Image = noneImage;
                 return;
            } 
         
            swordMoveCnt = 0; 
            //sword_yn = 'N';
            //playerSword_Image = noneImage; 
        }

  
        //lmovey = 0;
        //lmovey = 0;
        tmp_skill = null; 
        sword_sound.currentTime  = 0.2;
        sword_sound.play(); 

        if (isKeyCode == 39 || isKeyCode == 68 || isKeyCode == 37 || isKeyCode == 65){
            //기합소리01
            shout03_sound.currentTime  = 0.3;
            shout03_sound.play(); 
       }else {
            //기합소리02
            shout02_sound.currentTime  = 0.5;
            shout02_sound.play(); 
            //기합소리01
            //shout01_sound.currentTime  = 0.2;
            //shout01_sound.play();             
       } 

        // s_width = 100;  
        // s_height = 100;
        s_width = playerWidth*1.6;  
        s_height = playerHeight*1.6;  

        s_width2 = playerWidth*1.6;  
        s_height2 = playerHeight*1.6;          
        
        //playerSword_Image=noneImage;
        for (var i=0;i<=4;i++){   
                
                //87/65/83/68  
                //우
                if (isKeyCode == 39 || isKeyCode == 68){
                playerSword_Image=playerSword_RightImage;
                Context.drawImage(playerSword_Image,smovex-- - 10,smovey - 40,s_width--,s_height--);  
                //lmovex = smovex;
                //lmovey = smovey - 40;
                //좌
                }else
                if (isKeyCode == 37 || isKeyCode == 65){
                playerSword_Image=playerSword_LeftImage;
                Context.drawImage(playerSword_Image,smovex++ - 80,smovey - 40,s_width--,s_height--);  
                //lmovex = smovex - 90;
                //lmovey = smovey - 40;
                //하
                }else
                if (isKeyCode == 40 || isKeyCode == 83){
                playerSword_Image=playerSword_DownImage;
                Context.drawImage(playerSword_Image,smovex - 45,smovey--,s_width--,s_height--);  
                //lmovex = smovex - 45;
                //lmovey = smovey + 10;
                //상
                }else
                if (isKeyCode == 38 || isKeyCode == 87){
                //lmovex = smovex - 45;
                //lmovey = smovey - 80;
                playerSword_Image=playerSword_UpImage;
                Context.drawImage(playerSword_Image  ,smovex - 45,--smovey - 60,s_width--,s_height--);  
                }else {
                    //lmovex = smovex - 45;
                    //lmovey = smovey - 80;
                    playerSword_Image=playerSword_StopImage;
                    Context.drawImage(playerSword_Image  ,smovex - 36,--smovey - 24,s_width--*0.8,s_height--*0.6);   
                    //wayBefore = "";
                } 
                 
        }  

        sword_yn = 'N';  
    }

}
////////////////// 플레이어 레이져 경로  
targetX = 0;
targetY = 0;
function laser_move(){ 

    //레일건(1번 무기): 조준점 가운데로 날아가는 새 탄으로 처리
    if (skill == 1){ railUpdate(); return; }
    //2~5번: 버튼/키보드로 발사 명령이 오면 새 무기 시스템으로
    if (skill >= 2){ if (laser_yn == 'Y'){ var st = gdShotTarget(); gdFireWeapon(skill, st.x, st.y); } laser_yn = 'N'; return; }
    //폭멸탄은 총알이 적을 관통(폭파)해도 계속 진행된다.
    if (laser_yn == 'Y' || skill == 3 || skill == 5 || swordMoveCnt >= 20 ){

        //ld = Math.floor(Pdistance/10); 
       if (skill == 1){  
            laserImage = laser01;
            //console.log("laser_r + "," + laser_d->",laser_r + "," + laser_d);

            if (wayBefore=='L'){
                xxAim = xxAim - 6; 
            }else if (wayBefore=='R'){
                xxAim = xxAim + 6;
            }else if (wayBefore=='U'){
                yyAim = yyAim - 6; 
            }else if (wayBefore=='D'){
                yyAim = yyAim + 6;
            }else if (wayBefore=='LU') {
                xxAim = xxAim - 6;
                yyAim = yyAim - 6;
            }else if (wayBefore=='RU') {
                xxAim = xxAim + 6;
                yyAim = yyAim - 6;
            }else if (wayBefore=='LD') {
                xxAim = xxAim - 6;
                yyAim = yyAim + 6;
            }else if (wayBefore=='RD') {
                xxAim = xxAim + 6;
                yyAim = yyAim + 6;
            }else {
                xxAim = 0;
                yyAim = 0;
            }              

            //console.log("xx,yy->",xx+","+yy);
            //표적이 보여진다.
            Context4.beginPath();
            Context4.globalAlpha = 0.3;
            Context4.arc(theCanvas.clientWidth / 2 + xxAim  , theCanvas.clientHeight / 4 + yyAim, 80/4 + playerHeight/4, 0, Math.PI * 2);
            Context4.globalAlpha = 0.4
            Context4.arc(theCanvas.clientWidth / 2 + xxAim  , theCanvas.clientHeight / 4 + yyAim, 40/6 + playerHeight/5, 0, Math.PI * 2);
            Context4.globalAlpha = 0.5;
            Context4.arc(theCanvas.clientWidth / 2 + xxAim  , theCanvas.clientHeight / 4 + yyAim, 5, 0, Math.PI * 2);
            Context4.lineWidth = "1"; 
            // Context4.strokeStyle = "#008000";
            // Context4.fillStyle = "#008000";
            Context4.strokeStyle = "white";
            Context4.fillStyle = "white";
            Context4.stroke();  

            //표적이 경계밖으로 나가려고 하면
            if((theCanvas.clientWidth / 2 + xxAim) > maxX){
                xxAim = xxAim - 20;
                //yyAim = 0;
            } 
            if((theCanvas.clientWidth / 2 + xxAim) < 0){
                xxAim = xxAim + 20;
                //yyAim = 0;
            }  
            if(( theCanvas.clientHeight / 4 + yyAim) > maxY){
                //xxAim = 0;
                yyAim = yyAim - 20;
            }             
            if(( theCanvas.clientHeight / 4 + yyAim) < 0){
                //xxAim = 0;
                yyAim = yyAim + 20;
            }                       

            Context4.globalAlpha = 0.9;
            //ld = Math.floor(Pdistance/10);
            //l_height = 100;
            l_width = 8;
            l_height = 8; 
            
            //플레이어 미사일이 발사되고 시간이 경과되면 크기가 작아진다.
            l_width = l_width - laser_charge_total_time/2;
            l_height = l_height -  laser_charge_total_time/2; 
            if(l_width<0){
                l_width=0;
                l_height=0;
                laserImage=noneImage
            } 

            for (var i=0;i<=100;i++){ 

                //표적이 플레이어보다 상단에 있으면 총알은 상단으로
                if ((playerY + playerHeight/2) >=  theCanvas.clientHeight/4 + yyAim){   
                    lmovey = lmovey - ((playerY + playerHeight/2) - theCanvas.clientHeight/4 - yyAim)/400;  
                }else { 
                //하단에 있으면
                    lmovey = lmovey + (theCanvas.clientHeight/4 + yyAim - (playerY - playerHeight/2))/400;               
                } 

                //표적이 플레이어보다 좌측에 있으면 총알은 좌측으로
                if((playerX + playerWidth/2) >=  (theCanvas.clientWidth/2 + xxAim)){ 
                    lmovex = lmovex  + (theCanvas.clientWidth/2 + xxAim - (playerX + playerWidth/2))/400; 
                }else { 
                //우측에 있으면
                    lmovex = lmovex - ((playerX - playerWidth/2) - theCanvas.clientWidth/2 - xxAim)/400;
                } 
                                
                //표적과 플레이어가 수직일경우
                if((playerX + playerWidth/2) > theCanvas.clientWidth / 2 + xxAim - 60 && (playerX + playerWidth/2) < theCanvas.clientWidth / 2 + xxAim + 60 ){
                    //타켓이 플레이어보다 상단에 있으면 총알은 상단으로
                    if ((playerY + playerHeight/2) >=  theCanvas.clientHeight/4 + yyAim){   
                        lmovey = lmovey - ((playerY + playerHeight/2) - theCanvas.clientHeight/4 - yyAim)/400;  
                    }else { 
                        lmovey = lmovey + (theCanvas.clientHeight/4 + yyAim - (playerY - playerHeight/2))/400;               
                    } 

                    //타켓이 플레이어보다 좌측에 있으면 총알은 좌측으로
                    if((playerX + playerWidth/2) >=  (theCanvas.clientWidth/2 + xxAim)){ 
                        lmovex = lmovex  + (theCanvas.clientWidth/2 + xxAim - (playerX + playerWidth/2))/400; 
                    }else { 
                        lmovex = lmovex - ((playerX - playerWidth/2) - theCanvas.clientWidth/2 - xxAim)/400;
                    } 

                    if ((playerY + playerHeight/2) >= (theCanvas.clientHeight/4 + yyAim) && (lmovey <= theCanvas.clientHeight/4 + yyAim)){
                        l_width = l_width - 0.001;
                        l_height = l_height - 0.001;  
                        return; 
                    }

                    if ((playerY + playerHeight/2) <= (theCanvas.clientHeight/4 + yyAim) && (lmovey >= theCanvas.clientHeight/4 + yyAim)){
                        l_width = l_width - 0.001;
                        l_height = l_height - 0.001;  
                        return; 
                    }  
                    //alert(lmovex+","+lmovey+","+l_height) 
                    Context.drawImage(laserImage,lmovex,lmovey,l_width,l_height); 
                    //Context4.lineWidth = "0.5"
                    continue;
                } 
                
                //표적에 들어오면 총알이 작아진다. 
                if (((playerX + playerWidth/2) >= theCanvas.clientWidth/2 + xxAim - 40 && playerX <= theCanvas.clientWidth/2 + xxAim + 40 )) 
                {    
                    //console.log("l");
                    l_width = l_width - 0.01;
                    l_height = l_height - 0.01;   
                    
                    if ((playerY + playerHeight/2) >= (theCanvas.clientHeight/4 + yyAim) && (lmovey <= theCanvas.clientHeight/4 + yyAim)){
                        l_width = l_width - 0.02;
                        l_height = l_height - 0.02;  
                        return; 
                    }

                    if ((playerY + playerHeight/2) <= (theCanvas.clientHeight/4 + yyAim) && (lmovey >= theCanvas.clientHeight/4 + yyAim)){
                        l_width = l_width - 0.02;
                        l_height = l_height - 0.02;  
                        return; 
                    }     
                    if(l_width<0){
                        l_width=0;
                        l_height=0;
                        laserImage=noneImage
                    } 
                    Context.drawImage(laserImage,lmovex,lmovey,l_width,l_height);
                    return;
                } 
                
                if ((lmovex >= theCanvas.clientWidth/2 + xxAim - 40 && lmovex <= theCanvas.clientWidth/2 + xxAim + 40 )) 
                {    
                    l_width = l_width - 0.02;
                    l_height = l_height - 0.02;  
                    if(l_width<0){
                        l_width=0;
                        l_height=0;
                        laserImage=noneImage
                    } 
                    Context.drawImage(laserImage,lmovex,lmovey,l_width,l_height);   
                    return;
                }

                //표적에 들어오면 총알을 작아진다.
                if (((playerY + playerHeight/2) <= theCanvas.clientHeight/4 + yyAim - 40 && (playerY + playerHeight/2) >= theCanvas.clientHeight/4 + yyAim + 40 )) 
                { 
                    l_width = l_width - 0.02;
                    l_height = l_height - 0.02;
                    if(l_width<0){
                        l_width=0;
                        l_height=0;
                        laserImage=noneImage
                    } 
                    Context.drawImage(laserImage,lmovex,lmovey,l_width,l_height);   
                    return;   
                }
                if (lmovey <= theCanvas.clientHeight/4 + yyAim - 40 && lmovey >= theCanvas.clientHeight/4 + yyAim + 40 )
                {
                    //alert(l_width + "," +l_height );
                    //l_width = 0;
                    //l_height = 0;
                    l_width = l_width - 0.02;
                    l_height = l_height - 0.02; 
                    if(l_width<0){
                        l_width=0;
                        l_height=0;
                        laserImage=noneImage
                    } 
                    Context.drawImage(laserImage,lmovex,lmovey,l_width,l_height);  
                    return;
                }          

                //표적과 플레이어가 수평일경우
                if ((playerY - playerHeight/2) >= (theCanvas.clientHeight/4 + yyAim) && (lmovey <= theCanvas.clientHeight/4 + yyAim)){
                    l_width = l_width - 0.02;
                    l_height = l_height - 0.02; 
                    if(l_width<0){
                        l_width=0;
                        l_height=0;
                        laserImage=noneImage
                    }  
                    Context.drawImage(laserImage,lmovex,lmovey,l_width,l_height);  
                    return; 
                }

                if ((playerY - playerHeight/2) <= (theCanvas.clientHeight/4 + yyAim) && (lmovey >= theCanvas.clientHeight/4 + yyAim)){
                    l_width = l_width - 0.02;
                    l_height = l_height - 0.02;  
                    if(l_width<0){
                        l_width=0;
                        l_height=0;
                        laserImage=noneImage
                    } 
                    Context.drawImage(laserImage,lmovex,lmovey,l_width,l_height);  
                    return; 
                }  

 
                //alert(lmovex+","+lmovey+","+l_height) 
                Context.drawImage(laserImage,lmovex,lmovey,l_width,l_height); 
                //Context4.lineWidth = "0.5"
            }    
        //레이져  
        }else if (skill == 2){  
            laserImage = laser;
 
            // Context4.beginPath();
            // Context4.moveTo(lmovex, lmovey + 60 - laser_charge_total_time*2);
            // Context4.lineTo(lmovex - 40 + laser_charge_total_time*4, lmovey - 40 + laser_charge_total_time*4);
            // Context4.lineTo(lmovex + 40 - laser_charge_total_time*4, lmovey - 40 + laser_charge_total_time*4);
            // Context4.closePath();
            // Context4.strokeStyle = "white";; //선 색상 
            // Context4.stroke();

            Context4.beginPath();
            Context4.moveTo(lmovex2, lmovey2 + 60 - laser_charge_total_time*2);
            Context4.lineTo(lmovex2 - 40 + laser_charge_total_time*4, lmovey2 - 40 + laser_charge_total_time*4);
            Context4.lineTo(lmovex2 + 40 - laser_charge_total_time*4, lmovey2 - 40 + laser_charge_total_time*4);
            Context4.closePath();
            Context4.strokeStyle = "white";; //선 색상 
            Context4.stroke();     
            
            // Context4.beginPath();
            // Context4.moveTo(lmovex3, lmovey3 + 60 - laser_charge_total_time*2);
            // Context4.lineTo(lmovex3 - 40 + laser_charge_total_time*4, lmovey3 - 40 + laser_charge_total_time*4);
            // Context4.lineTo(lmovex3 + 40 - laser_charge_total_time*4, lmovey3 - 40 + laser_charge_total_time*4);
            // Context4.closePath();
            // Context4.strokeStyle = "white";; //선 색상 
            // Context4.stroke(); 
            
            // Context4.beginPath();
            // Context4.moveTo(lmovex4, lmovey4 + 60 - laser_charge_total_time*2);
            // Context4.lineTo(lmovex4 - 40 + laser_charge_total_time*4, lmovey4 - 40 + laser_charge_total_time*4);
            // Context4.lineTo(lmovex4 + 40 - laser_charge_total_time*4, lmovey4 - 40 + laser_charge_total_time*4);
            // Context4.closePath();
            // Context4.strokeStyle = "white";; //선 색상 
            // Context4.stroke();             
          
            for (var i=0;i<=(Math.floor(Math.random()*50) + 100);i++){   
                    //플레이어 거리에 따른 레이져 크기 변경
                    l_height = 1 + power/1000;
                    l_height = l_height*(Pdistance/200); 
 
                    //공격 버튼 누른 각도의 위치를 라디안값으로 변환한다.
                    lmovex = lmovex + Math.cos(laser_d * Math.PI / 180); //(코사인 * 루트(x제곱 + y제곱)
                    lmovey = lmovey + Math.sin(laser_d * Math.PI / 180) * - 1; //(사인 * 루트(x제곱 + y제곱)
         
                    Context.drawImage( laserImage,lmovex,lmovey--,l_width,l_height);        
            }  

            for (var i=0;i<=(Math.floor(Math.random()*50) + 100);i++){   
                //플레이어 거리에 따른 레이져 크기 변경
                l_height = 1 + power/1000;
                l_height = l_height*(Pdistance/200); 

                //공격 버튼 누른 각도의 위치를 라디안값으로 변환한다.
                lmovex2 = lmovex2 + Math.cos(laser_d * Math.PI / 180); //(코사인 * 루트(x제곱 + y제곱)
                lmovey2 = lmovey2 + Math.sin(laser_d * Math.PI / 180) * - 1; //(사인 * 루트(x제곱 + y제곱)
     
                Context.drawImage( laserImage,lmovex2+10,lmovey2,l_width,l_height);        
            }  
            
            for (var i=0;i<=(Math.floor(Math.random()*50) + 100);i++){   
                //플레이어 거리에 따른 레이져 크기 변경
                l_height = 1 + power/1000;
                l_height = l_height*(Pdistance/200); 

                //공격 버튼 누른 각도의 위치를 라디안값으로 변환한다.
                lmovex3 = lmovex3 + Math.cos(laser_d * Math.PI / 180); //(코사인 * 루트(x제곱 + y제곱)
                lmovey3 = lmovey3 + Math.sin(laser_d * Math.PI / 180) * - 1; //(사인 * 루트(x제곱 + y제곱)
     
                Context.drawImage( laserImage,lmovex3-- +20,lmovey3-- +30,l_width,l_height);        
            }   
            
              for (var i=0;i<=(Math.floor(Math.random()*50) + 100);i++){   
                //플레이어 거리에 따른 레이져 크기 변경
                l_height = 1 + power/1000;
                l_height = l_height*(Pdistance/200); 

                //공격 버튼 누른 각도의 위치를 라디안값으로 변환한다.
                lmovex4 = lmovex4 + Math.cos(laser_d * Math.PI / 180); //(코사인 * 루트(x제곱 + y제곱)
                lmovey4 = lmovey4 + Math.sin(laser_d * Math.PI / 180) * - 1; //(사인 * 루트(x제곱 + y제곱)
     
                Context.drawImage( laserImage,lmovex4-- +40,lmovey4+40,l_width,l_height);        
            }                
        //폭멸탄
        }else if (skill == 3){  
            laserImage = laser02;
            //if (80 <= laser_charge_total_time && laser_charge_total_time <= 100){     //시간이 되면 자동 폭파  
            //60fps시 충전시간은 * 2  
            
            if (80 * (ini_gameFrame/30) <= laser_charge_total_time && laser_charge_total_time <= 100 * (ini_gameFrame/30)){     //시간이 되면 자동 폭파                    
                laser_yn='Y'; 
                for (var i=0;i<10;i++){  
                    explosion_sound.play();
                    explosion_sound.currentTime  = 0;
                    l_width = (playerWidth*playerHeight)/160;   
                    l_height = (playerWidth*playerHeight)/160; 
                    l_width=l_width + i - Math.floor(Math.random()*150);
                    l_height=l_height + i - Math.floor(Math.random()*150);
                    playerSkill_03TmpImage = noneImage; 
                    Context.drawImage(explosionImage01,lmovex+Math.floor(Math.random()*40),lmovey+Math.floor(Math.random()*40),l_width,l_height); 
                    Context.drawImage(laserImage,lmovex+Math.floor(Math.random()*40),lmovey+Math.floor(Math.random()*40),l_width,l_height);
                    Context.drawImage(laserImage,lmovex-Math.floor(Math.random()*40),lmovey-Math.floor(Math.random()*40),playerWidth*0.8,playerHeight*0.6); 
                 }   
            }  
        //이온포
        }else if (skill == 4){  
            laserImage = laser02; 


            if (15 <= laser_charge_total_time && laser_charge_total_time <= 30){     //충전이 되면 자동 발사  
                //이온포의 크기는 플레이어의 1/3 크기만큼 
                // l_width = (playerWidth*playerHeight)/240 + Math.floor(Math.random()*50);
                // l_height = (playerWidth*playerHeight)/240 + Math.floor(Math.random()*50);   
                
                l_width = playerWidth/3 + Math.floor(Math.random()*50);
                l_height = playerWidth/3 + Math.floor(Math.random()*50);  

                                            
                //플레이어 미사일이 발사되고 시간이 경과되면 크기가 작아진다.
                l_width = l_width - laser_charge_total_time/10;
                l_height = l_height -  laser_charge_total_time/10; 
                if(l_width<0){
                    l_width=0;
                    l_height=0;
                    laserImage=noneImage
                } 
                
                for (var i=0;i<100;i++){ 

                    l_width = l_width - 0.2;
                    l_height = l_height - 0.2;

                    //최소 크기는 유지
                    if (l_width <= 40) l_width = 40; 
                    if (l_height <= 32) l_height = 32;


                    //공격 버튼 누른 각도의 위치를 라디안값으로 변환한다.
                    lmovex = lmovex + Math.cos(laser_d * Math.PI / 180); //(코사인 * 루트(x제곱 + y제곱)
                    lmovey = lmovey + Math.sin(laser_d * Math.PI / 180) * - 1; //(사인 * 루트(x제곱 + y제곱) 

                    //Context.drawImage(laserImage,lmovex,lmovey,l_height,l_height - i/8);  
                    Context.drawImage(laserImage,lmovex-20,lmovey-40,l_width*(Pdistance/600),l_height*(Pdistance/600));
                    Context.drawImage(laserImage,lmovex-10,lmovey-20,l_width*(Pdistance/600),l_height*(Pdistance/600));
                }  

            }   
        //플레이어미사일
        }else if (skill == 5){ 

            //이전 미사일 크기가 0보다 작을경우만 새로 발사가능
            //if(!(laserImage.src == noneImage.src)) return;
            //alert(l_width)
            //if(l_width > 2) return;
            laserImage = enemy03GunImage;
            //laserImage = weappon02Image;
            //console.log("laser_r + "," + laser_d->",laser_r + "," + laser_d);

            if (wayBefore=='L'){
                xxAim = xxAim - 6; 
            }else if (wayBefore=='R'){
                xxAim = xxAim + 6;
            }else if (wayBefore=='U'){
                yyAim = yyAim - 6; 
            }else if (wayBefore=='D'){
                yyAim = yyAim + 6;
            }else if (wayBefore=='LU') {
                xxAim = xxAim - 6;
                yyAim = yyAim - 4;
            }else if (wayBefore=='RU') {
                xxAim = xxAim + 4;
                yyAim = yyAim - 6;
            }else if (wayBefore=='LD') {
                xxAim = xxAim - 4;
                yyAim = yyAim + 4;
            }else if (wayBefore=='RD') {
                xxAim = xxAim + 6;
                yyAim = yyAim + 6;
            }else {
                // xxAim = 0;
                // yyAim = 0;
                xxAim = 0;
                yyAim--;
            }     

           
            
            //공격 버튼 누른 각도의 위치를 라디안값으로 변환한다.
            lmovex = lmovex + Math.cos(laser_d * Math.PI / 180); //(코사인 * 루트(x제곱 + y제곱)
            lmovey = lmovey + Math.sin(laser_d * Math.PI / 180) * - 1; //(사인 * 루트(x제곱 + y제곱)
            //공격 버튼 누른 각도의 위치를 라디안값으로 변환한다.
            lmovex2 = lmovex2 + Math.cos(laser_d * Math.PI / 180); //(코사인 * 루트(x제곱 + y제곱)
            lmovey2 = lmovey2 + Math.sin(laser_d * Math.PI / 180) * - 1; //(사인 * 루트(x제곱 + y제곱)        
        
            //표적 좌표
            targetX = playerX + playerWidth/2 + xxAim;
            targetY = playerY - 100 + yyAim;   

            //표적이 보여진다.
            // Context4.beginPath();
            // Context4.globalAlpha = 0.3;
            // Context4.arc(lmovex  , lmovey, 80/4 + playerHeight/4 - laser_charge_total_time/60, 0, Math.PI * 2);
            // Context4.globalAlpha = 0.4
            // Context4.arc(lmovex2  , lmovey2, 40/6 + playerHeight/5 - laser_charge_total_time/60, 0, Math.PI * 2);
            // Context4.globalAlpha = 0.5;
            // Context4.arc(lmovex3 , lmovey3, 5, 0, Math.PI * 2);
            // Context4.globalAlpha = 0.6;
            // Context4.arc(lmovex4 , lmovey4, 5, 0, Math.PI * 2);                    
            // Context4.lineWidth = "1"; 
            // // Context4.strokeStyle = "#008000";
            // // Context4.fillStyle = "#008000";
            // Context4.strokeStyle = "white";
            // Context4.fillStyle = "white";
            // Context4.stroke();   
               
            //표적 좌표
            Context4.beginPath();
            Context4.moveTo(lmovex, lmovey);
            Context4.lineTo(lmovex - 20, lmovey - 20 + laser_charge_total_time/4);
            Context4.lineTo(lmovex + 20, lmovey - 20 + laser_charge_total_time/4);
            Context4.closePath();
            Context4.strokeStyle = "white";; //선 색상 
            Context4.stroke();

            Context4.beginPath();
            Context4.moveTo(lmovex2, lmovey2);
            Context4.lineTo(lmovex2 - 20, lmovey2 - 20 + laser_charge_total_time/3);
            Context4.lineTo(lmovex2 + 20, lmovey2 - 20 + laser_charge_total_time/3);
            Context4.closePath();
            Context4.strokeStyle = "white";; //선 색상 
            Context4.stroke();

            Context4.beginPath();
            Context4.moveTo(lmovex3, lmovey3);
            Context4.lineTo(lmovex3 - 20, lmovey3 - 20 + laser_charge_total_time/4);
            Context4.lineTo(lmovex3 + 20, lmovey3 - 20 + laser_charge_total_time/4);
            Context4.closePath();
            Context4.strokeStyle = "white";; //선 색상 
            Context4.stroke();
            
            Context4.beginPath();
            Context4.moveTo(lmovex4, lmovey4);
            Context4.lineTo(lmovex4 - 20, lmovey4 - 20 + laser_charge_total_time/3);
            Context4.lineTo(lmovex4 + 20, lmovey4 - 20 + laser_charge_total_time/3);
            Context4.closePath();
            Context4.strokeStyle = "white";; //선 색상 
            Context4.stroke();            
            //표적이 경계밖으로 나가려고 하면
            if((targetX) > maxX){
                xxAim = xxAim - 20;
                //yyAim = 0;
            } 
            if((targetX) < 0){
                xxAim = xxAim + 20;
                //yyAim = 0;
            }  
            if((targetY) > maxY){
                //xxAim = 0;
                yyAim = yyAim - 20;
            }             
            if((targetY) < 0){
                //xxAim = 0;
                yyAim = yyAim + 20;
            }          
            Context4.globalAlpha = 0.9;
            //ld = Math.floor(Pdistance/10);
            //l_height = 100;
            l_width = 36;
            l_height = 36; 
            
            for (var i=0;i<=30;i++){ 

                //표적이 플레이어보다 상단에 있으면 총알은 상단으로
                if ((playerY + playerHeight/2) >= targetY){   
                    lmovey = lmovey - ((playerY + playerHeight/2) - targetY)/1000;   
                }
                 
                //표적이 플레이어보다 하단에 있으면
                if ((playerY + playerHeight/2) < targetY){  
                    lmovey = lmovey + (targetY - (playerY + playerHeight/2))/680;                 
                }

                //표적이 플레이어보다 좌측에 있으면 총알은 좌측으로  
                if((playerX + playerWidth/2) >= targetX){ 
                    lmovex = lmovex  + (targetX - (playerX + playerWidth/2))/800;  
                } 

                //표적이 플레이어보다 우측에 있으면
                if((playerX + playerWidth/2) < targetX){ 
                    lmovex = lmovex - ((playerX - playerWidth/2) - targetX)/800; 
                } 

                //l_width = l_width - 0.1;
                //l_height = l_height - 0.1;                       
                l_width = l_width - laser_charge_total_time/200;
                l_height = l_height - laser_charge_total_time/200;   

                if(l_width <= 0){ 
                    laserImage = noneImage; 
                }                  
            }   

            Context.drawImage(laserImage,lmovex,lmovey,l_width,l_height);  
         
            //플레이어미사일2   
            l_width = 34;
            l_height = 36;   
            for (var i=0;i<=24;i++){ 

                //표적이 플레이어보다 상단에 있으면 총알은 상단으로
                if ((playerY + playerHeight/2) >= targetY){   
                    lmovey2 = lmovey2 - ((playerY + playerHeight/2) - targetY)/1000;   
                }
                
                //표적이 플레이어보다 하단에 있으면
                if ((playerY + playerHeight/2) < targetY){  
                    lmovey2 = lmovey2 + (targetY - (playerY + playerHeight/2))/680;                 
                }

                //표적이 플레이어보다 좌측에 있으면 총알은 좌측으로  
                if((playerX + playerWidth/2) >= targetX){ 
                    lmovex2 = lmovex2  + (targetX - (playerX + playerWidth/2))/800;  
                } 

                //표적이 플레이어보다 우측에 있으면
                if((playerX + playerWidth/2) < targetX){ 
                    lmovex2 = lmovex2 - ((playerX - playerWidth/2) - targetX)/800; 
                } 

                //l_width = l_width - 0.1;
                //l_height = l_height - 0.1;                       
                l_width = l_width - laser_charge_total_time/160;
                l_height = l_height - laser_charge_total_time/160; 
                
                if(l_width <= 0){ 
                    laserImage = noneImage; 
                }                  
            } 
          
            Context.drawImage(laserImage,lmovex2,lmovey2,l_width,l_height);   
            laserImage = weappon02Image;
            //플레이어미사일3   
            l_width = 38;
            l_height = 34;  
            for (var i=0;i<=28;i++){ 

                //표적이 플레이어보다 상단에 있으면 총알은 상단으로
                if ((playerY + playerHeight/2) >= targetY){   
                    lmovey3 = lmovey3 - ((playerY + playerHeight/2) - targetY)/1000;   
                }
                
                //표적이 플레이어보다 하단에 있으면
                if ((playerY + playerHeight/2) < targetY){  
                    lmovey3 = lmovey3 + (targetY - (playerY + playerHeight/2))/680;                 
                }

                //표적이 플레이어보다 좌측에 있으면 총알은 좌측으로  
                if((playerX + playerWidth/2) >= targetX){ 
                    lmovex3 = lmovex3  + (targetX - (playerX + playerWidth/2))/800;  
                } 

                //표적이 플레이어보다 우측에 있으면
                if((playerX + playerWidth/2) < targetX){ 
                    lmovex3 = lmovex3 - ((playerX - playerWidth/2) - targetX)/800; 
                } 

                //l_width = l_width - 0.1;
                //l_height = l_height - 0.1;                       
                l_width = l_width - laser_charge_total_time/140;
                l_height = l_height - laser_charge_total_time/140;  

                if(l_width <= 0){ 
                    laserImage = noneImage; 
                }                  
            }    
            
            Context.drawImage(laserImage,lmovex3,lmovey3,l_width,l_height); 

            //플레이어미사일4    
            l_width = 32;
            l_height = 34;  
            for (var i=0;i<=26;i++){ 

                //표적이 플레이어보다 상단에 있으면 총알은 상단으로
                if ((playerY + playerHeight/2) >= targetY){   
                    lmovey4 = lmovey4 - ((playerY + playerHeight/2) - targetY)/1000;   
                }
                
                //표적이 플레이어보다 하단에 있으면
                if ((playerY + playerHeight/2) < targetY){  
                    lmovey4 = lmovey4 + (targetY - (playerY + playerHeight/2))/680;                 
                }

                //표적이 플레이어보다 좌측에 있으면 총알은 좌측으로  
                if((playerX + playerWidth/2) >= targetX){ 
                    lmovex4 = lmovex4  + (targetX - (playerX + playerWidth/2))/800;  
                } 

                //표적이 플레이어보다 우측에 있으면
                if((playerX + playerWidth/2) < targetX){ 
                    lmovex4 = lmovex4 - ((playerX - playerWidth/2) - targetX)/800; 
                } 

                //l_width = l_width - 0.1;
                //l_height = l_height - 0.1;                       
                l_width = l_width - laser_charge_total_time/180;
                l_height = l_height - laser_charge_total_time/180;  

                if(l_width <= 0){ 
                    laserImage = noneImage; 
                }                
            }            
            
            Context.drawImage(laserImage,lmovex4,lmovey4,l_width,l_height); 
         
        }
        
    }
}

////////////////// 적 객체 생성
////////////////// 적 1th
//(수정) 적 하나가 다시 나올 때 다른 살아 있는 적들이 갑자기 사라지던 문제:
//0번 적이 다시 나올 때 index 0 을 "번호 없음"으로 보고(0 == "" / !0) 전체를 새로 만들어 버렸음.
//-> 번호가 정말 없을 때(게임 시작/다시 하기)만 전체 생성, 번호가 있으면 그 칸만, 그 칸에 살아 있는 적이 있으면 건드리지 않음.
function create_enemy(index){
    var all = (index === null || index === undefined || index === '');
    if (gdFinalStage && !all) return;   //최종 보스 단계에는 일반 적이 다시 나오지 않음
    if (enemy_boss_02_status == 1 || enemy_boss_01_status == 1) enemy_cnt = 0;   //(원래대로) 보스전 중에는 번호를 처음부터
    if (enemy_boss_02_status == 1 && enemy_boss_01_status == 1) return;
    if (all && gdFinalStage) return;   //최종 보스 단계에서 부활해도 일반 적을 새로 만들지 않음
    var mk = function(i){
        var old = enemy_array[i];
        //(버그 수정) 부활할 때 전체 새로 만들기가 수송함/최종 보스/드론/탱크 칸을 덮어써서,
        //화면엔 보이는데 아무리 쏴도 안 맞던 문제(게이지가 1/5 쯤에서 멈춤) -> 살아 있는 특수 적 칸은 건드리지 않음
        if (all && old && old.enemyy != null && (old.enemy_type == 4 || old.enemy_type >= 9)) return;
        if (!all && old && old.enemyy != null && old.enemyx != null && old.enemy_collision_yn != 'Y') return;   //살아 있는 적(날고 있는 비행기 포함)은 그대로
        enemy_array[i] = new enemy_init(i);
        enemy_array[i].weappon_create();
        enemy_array[i].weappon_init();
    };
    if (all){ for (var i = 0; i <= enemy_cnt; i++) mk(i); } else mk(index);
}
function create_enemy_old(index){
    //보스 출현중에는 수행하지 않는다.
    if (enemy_boss_02_status == 1) {
        //alert("두번째 보스 생성(enemy_boss_02_status):"+enemy_boss_02_status)
        enemy_cnt = 0; 
    }else { 
        //this.enemy_index = index;
        //적의 인덱스가 없는경우 전체 새로 생성.
        if (index == null || index == ""  || index == undefined){
            //alert("1")
            for (var i=0;i<=enemy_cnt;i++){

                enemy_array[i] = new enemy_init(i);
                //enemy.enemy_index = i;
                enemy_array[i].weappon_create();
                enemy_array[i].weappon_init();
            }
        //인덱스가 기존에 있는거나 추가된경우 해당 인덱스건에 대하여만 새로 생성.
        }else {

            enemy_array[index] = new enemy_init(index);
            //enemy.enemy_index = i;
            enemy_array[index].weappon_create();
            enemy_array[index].weappon_init();

        }
    } 
    
    
    if (enemy_boss_01_status == 1) {
        
        //보스 출현시 총알의 시작위치는 보스 출현 위치
        //enemy_array[enemy_boss_01_index] = new enemy_init(i);
        //enemy.enemy_index = i;
 
        //enemy_array[enemy_boss_01_index].weappon_create();
        //enemy_array[enemy_boss_01_index].weappon_init();
        enemy_cnt = 0;
        //return;
    }else { 
        //this.enemy_index = index;
        //적의 인덱스가 없는경우 전체 새로 생성.
        //if (index == null || index == ""  || index == undefined){
        if (!(index)){    
            //alert("1")
            for (var i=0;i<=enemy_cnt;i++){

                enemy_array[i] = new enemy_init(i);
                //enemy.enemy_index = i;
                enemy_array[i].weappon_create();
                enemy_array[i].weappon_init();
            }
        //인덱스가 기존에 있는거나 추가된경우 해당 인덱스건에 대하여만 새로 생성.
        }else {

            enemy_array[index] = new enemy_init(index);
            //enemy.enemy_index = i;
            enemy_array[index].weappon_create();
            enemy_array[index].weappon_init();

        }
    }
 }

////////////////// 적 초기화
function enemy_init(index){

    //객체내에서 사용되는 모든 참조객체(변수,이미지,배열,함수등을 모두 생성자 함수에 넣어준다.)
    //참조 개체내에서의 this.propoerty는 해당 생성자함수(클래스)의 현재실행객체의 property를 가리킨다.
    //참조 객체체 외에서의 propoerty는 생성자(클래스)명.property 식으로 가져온다.
    this.enemy_array = enemy_array;
    this.create_enemy = create_enemy;
    //this.create_enemy = create_enemy;
    //this.create_enemy03 = create_enemy03;

    //this.enemy02Image = new Image();
    //this.enemy02Image.src = enemy02Image.src;

    //적 고유 index
    this.enemy_index = index;
 
    //두번째 보스 출현시간  
    //if(gameTime > 1000 && enemy_boss_01_status == 2 && enemy_boss_02_status == 0){
    if(gameTime > (gdStage >= 4 ? 1900 : 2600) && enemy_boss_02_status == 0){
 
        //딱 한번만 수행
        enemy_boss_02_status = 1;
        
        //보스 index 중복 방지
        if (enemy_boss_01_index == enemy_boss_02_index){
            enemy_boss_02_index = enemy_boss_01_index + 1;
        }else {
            enemy_boss_02_index = index;
        }

        this.enemy_type = 3;    
        
        //목소리 재생모드일경우만 실행  
        if (ls_VColor == "yellow") {
            crash01_sound.currentTime = 4;
            //(최종 보스 때만 "저 녀석이 보스인가?" 음성) 중간 보스는 음성/자막 없음
            //대화
            Context.globalAlpha = 1;
            Context.font  = "30px Arial";  
            Context.fillStyle = '#ffffff';
            //(자막도 최종 보스 때만)
        } 
        
        //alert("두번째 보스 출현(enemy_boss_02_status):"+enemy_boss_02_status )
    //첫번째 보스 출현시간    
    }else if(gameTime > (gdStage >= 4 ? 1850 : 2550) && enemy_boss_01_status == 0){

        
        enemy_boss_01_status = 1; 
        enemy_boss_01_index = index;
        this.enemy_type = 3;   
        
        //목소리 재생모드일경우만 실행  
        if (ls_VColor == "yellow") {
            crash01_sound.currentTime = 4;
            //(최종 보스 때만 "저 녀석이 보스인가?" 음성) 중간 보스는 음성/자막 없음
            //대화
            Context.globalAlpha = 1;
            Context.font  = "30px Arial";  
            Context.fillStyle = '#ffffff';
            //(자막도 최종 보스 때만)
            //Context.fill(); 
        }  
    }else { 
        
        if(gameTime < 1000){
            //ini_player_size--;
                //player_size = 200;
            this.enemy_type = 1;   //(뒤 비행기는 gdJetSpawner 가 편대로 따로 냄)
        }else {
            //적 고유 index에 따른 적 타입 변경
            if ((this.enemy_index + 1) <= 2){
                this.enemy_type = 1;

            }else {   

                if (this.enemy_index % 2 == 0){
                    this.enemy_type = 2;
                }else {
                    this.enemy_type = 1;
                }
            } 
        }
            
    }

    if (this.enemy_type == 3){
        enemy_boss_01_status==1?this.enemy_boss_01_yn ='Y':this.enemy_boss_01_yn='N';    //보스 여부
        enemy_boss_02_status==1?this.enemy_boss_02_yn ='Y':this.enemy_boss_02_yn='N';    //보스 여부
        //this.enemy_boss_01_yn = 'Y';    //보스 여부 
        //this.enemy_boss_02_yn = 'Y';    //보스 여부   
    }
    
//     else { 
//         this.enemy_boss_01_yn = 'N';    //보스 여부 
//         this.enemy_boss_02_yn = 'N';    //보스 여부   
//    }
 
    
    //이미 첫번째 보스가 출현하여 한번 폭파된경우는 생성되지 않게 한다. 
    if(enemy_boss_01_status >= 2){ 
        enemy_boss_01_status = 2;
        //enemy_boss_01_status = 0; 
        enemy_boss_01_index = 0; 
        //this.enemy_boss_01_yn = 'N';

        //this.enemy_type = Math.floor(Math.random() * 3) + 1;
        //적 04, 06출현
        if (parseInt(gameTime/100 % 4) == 0){
            this.enemy_type = 6;   //(뒤 비행기는 gdJetSpawner 가 편대로 따로 냄)
        }else if (parseInt(gameTime/100 % 4) == 1){
            this.enemy_type = 6; 
        }else if (parseInt(gameTime/100 % 4) == 2){
            this.enemy_type = 7; 
        }else {
            this.enemy_type = 8; 
        } 

        //밑에 전함도 나타난다. 
    } 

    //이미 두번째 보스가 출현하여 한번 폭파된경우는 생성되지 않게 한다. 
    if(enemy_boss_02_status >= 2){ 
        enemy_boss_02_status = 2;
        //enemy_boss_01_status = 0; 
        enemy_boss_02_index = 0; 
        //this.enemy_boss_02_yn = 'N';

        //this.enemy_type = Math.floor(Math.random() * 3) + 1;
        //적 04, 06출현
        if (parseInt(gameTime/100 % 4) == 0){
            this.enemy_type = 1;
        }else if (parseInt(gameTime/100 % 4) == 1){
            this.enemy_type = 2; 
        }else if (parseInt(gameTime/100 % 4) == 2){
            this.enemy_type = 7; 
        }else {
            this.enemy_type = 8; 
        } 

        //밑에 전함도 나타난다. 
    }     

    //무(없음)이미지
    //this.noneImage = new Image();
    this.noneImage = noneImage;
    //this.noneImage.src = noneImage.src;

    //폭파이미지01
    //this.explosionImage01 = new Image();
    this.explosionImage01 = explosionImage01;
    //this.explosionImage01.src = explosionImage01.src;

    //적 미사일 이동 간격
    this.weappon_upDown = weappon_upDown;
    this.weappon_leftRight = weappon_leftRight;
    this.weappon_tmp_random = weappon_tmp_random;

    //적 레이져 폭파중 여부
    this.enemy_collision_yn = 'N';

    //적 출현 지연시간
    this.enemy_dealy_time = enemy_dealy_time;

    //적 초기 위치
    //this.enemyx = parseInt(theCanvas.clientWidth / 2  + cityEnd_x) + (Math.floor(Math.random() * 10))  + (Math.floor(Math.random() * 30)) - (Math.floor(Math.random() * 300)); //시작  x
    //this.enemyy = parseInt(theCanvas.clientHeight / 4) + (Math.floor(Math.random() * 100)) - (Math.floor(Math.random() * 100)); //시작 y
    //this.enemyx = ini_enemyx  + (Math.floor(Math.random() * 100)) - (Math.floor(Math.random() * 100));
    //this.enemyy = ini_enemyy  + (Math.floor(Math.random() * 100)) - (Math.floor(Math.random() * 100));

    this.enemyx = ini_enemyx  + (Math.floor(Math.random() * 10)) - (Math.floor(Math.random() * 10));
    this.enemyy = ini_enemyy  + (Math.floor(Math.random() * 10)) - (Math.floor(Math.random() * 10));

    //적 크기(배율)
    this.enemy_size =  Math.floor(Math.random() * 3);
    //적 스피드
    this.enemy_speed =  Math.floor(Math.random() * 2);
    //적 x축 이동 위치
    this.enemyxx = Math.floor(Math.random() * 4);
    //적 x축 이동 위치
    this.enemyyy = Math.floor(Math.random() * 4);

    //적 생명
    this.ini_enemy_life = ini_enemy_life;   //초기값
    //this.enemy_life = this.ini_enemy_life;
    this.energe_bar = ini_energe_bar;
    this.enemy_energe = enemy_energe;
    this.enemy_move = enemy_move;

    //타겟에서 적까지 거리
    this.Edistance = Edistance;

    //적 미사일 발사 시작 위치
    this.weapponX = this.enemyx;
    this.weapponY = this.enemyy;

    this.weapponArray = weapponArray;
    //this.weapponArray  = [];

    //적 미사일 객체(배열) 생성
    this.weappon_create = weappon_create;
    //this.weappon_create();

    //적 미사일 난수
    this.weappon_Randon = weappon_Randon;

    //적 미사일 객체(배열) 초기화
    this.weappon_init = weappon_init;
    //this.weappon_init();

    this.weappon_move = weappon_move;
    this.weappon_index = weappon_index;
    //weappon_move();

    //적 충돌
    this.enemy_collision = enemy_collision;

    //플레이어 레이져
    //this.laser_move = laser_move;

    //플레이어 검(sword)
    //this.sword_move = sword_move;    

    //플레이어 충돌
    this.player_collision = player_collision;

    //배경종점에서 적까지 거리
    this.enemy_didtance = enemy_didtance; 

    //적 타입에 따른 특성(모양,속도,무기등 변경) 
    if (this.enemy_type == 8){

        //적 이미지
        this.enemyImage = enemy08Image;
        //this.enemyImage.src = enemy08Image.src;

        //적 무기 이미지
        this.enemyGunImage = enemy08GunImage;
        //this.enemyGunImage.src = enemy08GunImage.src

        //적 엔진 이미지
        this.enginImage = engin08Image;
        //this.enginImage.src = engin08Image.src;

        //적 미시일 이미지 및 로드
        this.weapponImage = weappon08Image;
        //this.weapponImage.src = weappon08Image.src;

        //적 초기 위치
        // this.enemyx = theCanvas.clientWidth - (Math.floor(Math.random() * 50) - 50); //시작  x
        // this.enemyy = theCanvas.clientHeight/(Math.floor(Math.random() * 2) + 2); //시작  y

        //적 초기 크기
        this.enemyw = ini_enemyw/6 + Math.floor(Math.random() * 3);
        this.enemyh = ini_enemyh/6 + Math.floor(Math.random() * 4);

        //적 미사일 크기
        this.weappon_size = weappon_size;

        //적 미사일 속도
        this.weappon_speed = weappon_speed;

        //적 동시 미사일 발사수는 랜덤하게
        this.weappon_cnt = Math.floor(Math.random() * 5) + 5;
        this.max_weappon_cnt = 4;

        this.ini_enemy_life = 10;
        this.enemy_life = this.ini_enemy_life;        

    }else if (this.enemy_type == 7){

        //적 이미지
        this.enemyImage = enemy07Image;
        this.enemyImage.src = enemy07Image.src;

        //적 무기 이미지
        this.enemyGunImage = enemy01GunImage;
        this.enemyGunImage.src = enemy01GunImage.src

        //적 엔진 이미지
        this.enginImage = engin07Image;
        //this.enginImage.src = engin07Image.src;

        //적 미시일 이미지 및 로드
        this.weapponImage = weappon01Image;
        //this.weapponImage.src = weappon01Image.src;

        //적 초기 위치
        // this.enemyx = theCanvas.clientWidth - (Math.floor(Math.random() * 50) - 50); //시작  x
        // this.enemyy = theCanvas.clientHeight/(Math.floor(Math.random() * 2) + 2); //시작  y

        //적 초기 크기
        this.enemyw = ini_enemyw/6 + Math.floor(Math.random() * 3);
        this.enemyh = ini_enemyh/6 + Math.floor(Math.random() * 4);

        //적 미사일 크기
        this.weappon_size = weappon_size;

        //적 미사일 속도
        this.weappon_speed = weappon_speed;

        //적 동시 미사일 발사수는 랜덤하게
        this.weappon_cnt = Math.floor(Math.random() * 5) + 5;
        this.max_weappon_cnt = 4;

        this.ini_enemy_life = 10;
        this.enemy_life = this.ini_enemy_life;        

    }else if (this.enemy_type == 6){

        //적 이미지
        this.enemyImage = enemy06Image;
        //this.enemyImage.src = enemy06Image.src;

        //적 무기 이미지
        this.enemyGunImage = enemy01GunImage;
        //this.enemyGunImage.src = enemy01GunImage.src

        //적 엔진 이미지
        this.enginImage = engin06Image;
        //this.enginImage.src = engin06Image.src;

        //적 미시일 이미지 및 로드
        this.weapponImage = weappon01Image;
        //this.weapponImage.src = weappon01Image.src;

        //적 초기 위치
        this.enemyx = theCanvas.clientWidth - (Math.floor(Math.random() * 50) - 50); //시작  x
        this.enemyy = theCanvas.clientHeight/(Math.floor(Math.random() * 2) + 2); //시작  y

        //적 초기 크기
        this.enemyw = ini_enemyw/6 + Math.floor(Math.random() * 3);
        this.enemyh = ini_enemyh/6 + Math.floor(Math.random() * 4);

        //적 미사일 크기
        this.weappon_size = weappon_size;

        //적 미사일 속도
        this.weappon_speed = weappon_speed;

        //적 동시 미사일 발사수는 랜덤하게
        this.weappon_cnt = Math.floor(Math.random() * 5) + 5;
        this.max_weappon_cnt = 4;

        this.ini_enemy_life = 5;
        this.enemy_life = this.ini_enemy_life;        

    }else if (this.enemy_type == 5){

        // this.enemyx = parseInt(theCanvas.clientWidth / 2  + cityEnd_x) + Math.floor(Math.random() * 100) - Math.floor(Math.random() * 100); //시작  x
        // this.enemyy = parseInt(theCanvas.clientHeight / 4 + cityEnd_y) + Math.floor(Math.random() * 50) - Math.floor(Math.random() * 30); //시작 y

        //this.enemyx = parseInt(theCanvas.clientWidth / 2  + cityEnd_x) + Math.floor(Math.random() * 100) - Math.floor(Math.random() * 100); //시작  x
        //this.enemyy = parseInt(theCanvas.clientHeight / 4 + cityEnd_y) + Math.floor(Math.random() * 50) - Math.floor(Math.random() * 30); //시작 y
        //this.enemyy = parseInt(theCanvas.clientHeight / 4 + cityEnd_y) + Math.floor(Math.random() * 50) - Math.floor(Math.random() * 30); //시작 y
        //this.enemyy = parseInt(theCanvas.clientHeight - 100);

        //this.enemyx = parseInt(playerX) + Math.floor(Math.random() * 500) - Math.floor(Math.random() * 500); //시작  x
        this.enemyx = theCanvas.clientWidth/2 - 200; //시작  x
        this.enemyy = theCanvas.clientHeight + 40;

        //적 이미지
        this.enemyImage = enemy05Image;
        //this.enemyImage.src = enemy05Image.src;

        //적 무기 이미지
        this.enemyGunImage = enemy05GunImage;
        //this.enemyGunImage.src = enemy05GunImage.src

        //적 엔진 이미지
        this.enginImage = engin05Image;
        //this.enginImage.src = engin05Image.src;

        //적 미시일 이미지 및 로드
        this.weapponImage = weappon05Image;
        //this.weapponImage.src = weappon05Image.src;
 
        // ini_enemyw = 200/2;
        // ini_enemyh = 150/2;
        // this.enemyw = ini_enemyw * 4 + Math.floor(Math.random() * 6);
        // this.enemyh = ini_enemyh * 2 + Math.floor(Math.random() * 3);
        this.enemyw = playerWidth*20 + Math.floor(Math.random() * 2);
        this.enemyh = playerHeight*20 + Math.floor(Math.random() * 1);

        //적 미사일 크기
        this.weappon_size = weappon_size;

        //적 미사일 속도
        this.weappon_speed = weappon_speed + 0.1;

        //적 동시 미사일 발사수는 랜덤하게
        this.weappon_cnt = Math.floor(Math.random() * 5) + 5;
        this.max_weappon_cnt = 10; 

        this.ini_enemy_life = 200;
        this.enemy_life = this.ini_enemy_life;

        this.energe_bar = ini_energe_bar;
        this.enemy_energe = enemy_energe;
        this.enemy_move = enemy_move;

        this.weapponX = this.enemyx;
        this.weapponY = this.enemyy;     
     
    //적 타입에 따른 특성(모양,속도,무기등 변경) 
    }else if (this.enemy_type == 4){

        // this.enemyx = parseInt(theCanvas.clientWidth / 2  + cityEnd_x) + Math.floor(Math.random() * 100) - Math.floor(Math.random() * 100); //시작  x
        // this.enemyy = parseInt(theCanvas.clientHeight / 4 + cityEnd_y) + Math.floor(Math.random() * 50) - Math.floor(Math.random() * 30); //시작 y

        //this.enemyx = parseInt(theCanvas.clientWidth / 2  + cityEnd_x) + Math.floor(Math.random() * 100) - Math.floor(Math.random() * 100); //시작  x
        //this.enemyy = parseInt(theCanvas.clientHeight / 4 + cityEnd_y) + Math.floor(Math.random() * 50) - Math.floor(Math.random() * 30); //시작 y
        //this.enemyy = parseInt(theCanvas.clientHeight / 4 + cityEnd_y) + Math.floor(Math.random() * 50) - Math.floor(Math.random() * 30); //시작 y
        //this.enemyy = parseInt(theCanvas.clientHeight - 100);

        //this.enemyx = parseInt(playerX) + Math.floor(Math.random() * 500) - Math.floor(Math.random() * 500); //시작  x
        this.enemyx = Math.floor(Math.random() * theCanvas.clientWidth) - 40; //시작  x
        this.enemyy = theCanvas.clientHeight + 40;

        //적 이미지
        this.enemyImage = enemy04Image;
        this.enemyImage.src = enemy04Image.src;

        //적 무기 이미지
        this.enemyGunImage = enemy01GunImage;
        this.enemyGunImage.src = enemy01GunImage.src

        //적 엔진 이미지
        this.enginImage = engin04Image;
        //this.enginImage.src = engin04Image.src;

        //적 미시일 이미지 및 로드
        this.weapponImage = weappon04Image;
        //this.weapponImage.src = weappon04Image.src;
 
        // ini_enemyw = 200/2;
        // ini_enemyh = 150/2;
        // this.enemyw = ini_enemyw * 4 + Math.floor(Math.random() * 6);
        // this.enemyh = ini_enemyh * 2 + Math.floor(Math.random() * 3);
        this.enemyw = playerHeight*2 + Math.floor(Math.random() * 2);
        this.enemyh = playerWidth*1.6 + Math.floor(Math.random() * 1);

        //적 미사일 크기
        this.weappon_size = weappon_size;

        //적 미사일 속도
        this.weappon_speed = weappon_speed + 0.1;

        //적 동시 미사일 발사수는 랜덤하게
        this.weappon_cnt = Math.floor(Math.random() * 6) + 6;
        this.max_weappon_cnt = 12; 

        this.ini_enemy_life = 1;
        this.enemy_life = this.ini_enemy_life;

        this.energe_bar = ini_energe_bar;
        this.enemy_energe = enemy_energe;
        this.enemy_move = enemy_move;

        this.weapponX = this.enemyx;
        this.weapponY = this.enemyy;    

    //보스 특징
    }else if (this.enemy_type == 3){
 
    //this.Edistance = Math.sqrt(Math.pow(Math.abs(parseInt(((theCanvas.clientWidth / 2  + cityEnd_x) - this.enemyx))),2) + Math.pow(Math.abs(parseInt(theCanvas.clientHeight / 4 - this.enemyy)),2));
 
        //보스 초기 출현 좌표
        //ini_enemyx = parseInt(theCanvas.clientWidth / 2  + cityEnd_x) + Math.floor(Math.random() * 100) - Math.floor(Math.random() * 100); //시작  x
        //ini_enemyy = parseInt(theCanvas.clientHeight / 4 + cityEnd_y) + Math.floor(Math.random() * 50) - Math.floor(Math.random() * 30); //시작 y
        //this.enemyx = ini_enemyx; //시작 x
        //this.enemyy = ini_enemyy; //시작 y
        this.enemyx = parseInt(theCanvas.clientWidth / 2  + cityEnd_x) + Math.floor(Math.random() * 100) - Math.floor(Math.random() * 100); //시작  x
        this.enemyy = parseInt(theCanvas.clientHeight / 4 + cityEnd_y) + Math.floor(Math.random() * 50) - Math.floor(Math.random() * 30); //시작 y

        //적 이미지
        this.enemyImage = enemy03Image;
        //this.enemyImage.src = enemy03Image.src;

        //적 무기 이미지
        this.enemyGunImage = enemy03GunImage;
        //this.enemyGunImage.src = enemy03GunImage.src

        //적 엔진 이미지
        this.enginImage = engin03Image;
        //this.enginImage.src = engin03Image.src;

        //적 미시일 이미지 및 로드
        this.weapponImage = weappon03Image;
        //this.weapponImage.src = weappon03Image.src;

        //보스 초기 크기
        //ini_enemyw = 200/2;
        //ini_enemyh = 150/2;
        this.enemyw = ini_enemyw/4 + Math.floor(Math.random() * 2);
        this.enemyh = ini_enemyh/8 + Math.floor(Math.random() * 1);
  
        //적 미사일 크기
        this.weappon_size = weappon_size;

        //적 미사일 속도
        this.weappon_speed = weappon_speed * 0.3 + 0.1;

        //적 동시 미사일 발사수는 랜덤하게
        this.weappon_cnt = Math.floor(Math.random() * 10) + 20;
        //this.max_weappon_cnt = 30;
        this.max_weappon_cnt = 20; 

        this.ini_enemy_life = 50;   //(쉽게) 분대장 보스 체력 100 -> 50
        this.enemy_life = this.ini_enemy_life;

        this.energe_bar = ini_energe_bar;
        this.enemy_energe = enemy_energe;
        this.enemy_move = enemy_move;
        
    }else if (this.enemy_type == 2){

        //적 이미지
        this.enemyImage = enemy02Image;
        //this.enemyImage.src = enemy02Image.src;

        //적 무기 이미지
        this.enemyGunImage = enemy02GunImage;
        //this.enemyGunImage.src = enemy02GunImage.src

        //적 엔진 이미지
        this.enginImage = engin02Image;
        //this.enginImage.src = engin02Image.src;

        //적 미시일 이미지 및 로드
        this.weapponImage = weappon02Image;
        //this.weapponImage.src = weappon02Image.src;

        //적 초기 크기
        this.enemyw = ini_enemyw/6 + Math.floor(Math.random() * 3);
        this.enemyh = ini_enemyh/6 + Math.floor(Math.random() * 4);

        //적 미사일 크기
        this.weappon_size = weappon_size;

        //적 미사일 속도
        this.weappon_speed = weappon_speed;

        //적 동시 미사일 발사수는 랜덤하게
        this.weappon_cnt = Math.floor(Math.random() * 4) + 4;
        this.max_weappon_cnt = 6;

        this.ini_enemy_life = 5;
        this.enemy_life = this.ini_enemy_life;        

    }else { 
         
        //적 이미지
        this.enemyImage = enemy01Image;
        //this.enemyImage.src = enemy01Image.src;

        //적 무기 이미지
        this.enemyGunImage = enemy01GunImage;
        //this.enemyGunImage.src = enemy01GunImage.src

        //적 엔진 이미지
        this.enginImage = engin01Image;
        //this.enginImage.src = engin01Image.src;

        //적 미시일 이미지 및 로드
        this.weapponImage = weappon01Image;
        //this.weapponImage.src = weappon01Image.src;

        //적 초기 크기
        this.enemyw = ini_enemyw/8 + Math.floor(Math.random() * 3);
        this.enemyh = ini_enemyh/8 + Math.floor(Math.random() * 4);

        //적 미사일 크기
        this.weappon_size = weappon_size;

        //적 미사일 속도
        this.weappon_speed = weappon_speed;

        //적 동시  발사수는 랜덤하게
        this.weappon_cnt = Math.floor(Math.random() * 4) + 4;
        this.max_weappon_cnt = 8;

        this.ini_enemy_life = 5;
        this.enemy_life = this.ini_enemy_life;        
    }
}

////////////////// 적 충돌(레이져 폭파)
function enemy_collision(){

    //적 위치
    //this.enemyx = this.weapponX;
    //this.enemyy = this.weapponY;

    if (this.enemy_type == 4){
        if (this.enemyh >= playerHeight){
            this.enemy_collision_yn = 'Y';
        }else {
            this.enemy_collision_yn = 'N';
        }        
    }else {
        this.enemyw = ini_enemyw; 
        this.enemyh = ini_enemyh;
    }

    //레이져 크기
    //l_height = 1;
    //l_height = 100;  //사이즈가 1이면 적이 잘 않맞는다.

    //적 레이져 폭파중 여부
    if (this.enemy_collision_yn == 'Y') return;                  //적이 폭파되고 새로출현할때까지 않보이는경우 수행하지 않는다.

    //레이져와 적 X좌표 충돌시
// console.log("laser_yn:"+laser_yn);
// console.log("skill:"+skill);
// console.log("sword_yn:"+sword_yn); 
// 적과 플레이어의 거리가 너무 멀면 sword 공격 안되도록 보완.
    if ((l_width > 0 && l_height > 0 && 
         laser_yn =='Y' && 
         ((parseInt(lmovex) <= (parseInt(this.enemyx) + parseInt(this.enemyw)*1.4) && ((parseInt(lmovex) + parseInt(l_width)) >= parseInt(this.enemyx) - parseInt(this.enemyw)*1.4)) ||
          (parseInt(lmovex2) <= (parseInt(this.enemyx) + parseInt(this.enemyw)*1.4) && ((parseInt(lmovex2) + parseInt(l_width)) >= parseInt(this.enemyx) - parseInt(this.enemyw)*1.4)) ||
          (parseInt(lmovex3) <= (parseInt(this.enemyx) + parseInt(this.enemyw)*1.4) && ((parseInt(lmovex3) + parseInt(l_width)) >= parseInt(this.enemyx) - parseInt(this.enemyw)*1.4)) ||
          (parseInt(lmovex4) <= (parseInt(this.enemyx) + parseInt(this.enemyw)*1.4) && ((parseInt(lmovex4) + parseInt(l_width)) >= parseInt(this.enemyx) - parseInt(this.enemyw)*1.4))
         )
        ) 
        ||
        (playerSword_Image.src != noneImage.src &&
         //sword_yn =='Y' && 
         ((parseInt(smovex) <= (parseInt(this.enemyx) + parseInt(this.enemyw)*1.4) && ((parseInt(smovex) + parseInt(s_width)) >= parseInt(this.enemyx) - parseInt(this.enemyw)/1.4)) ||
          (parseInt(smovex2) <= (parseInt(this.enemyx) + parseInt(this.enemyw)*1.4) && ((parseInt(smovex2) + parseInt(s_width)) >= parseInt(this.enemyx) - parseInt(this.enemyw)/1.4))
         )
        )
       ){ 
        //레이져와 적 Y좌표 충돌시
        if ((l_width > 0 && l_height > 0 && 
             laser_yn =='Y' && 
             ((parseInt(lmovey) <= (parseInt(this.enemyy)  + parseInt(this.enemyh)*1.4) ) && ((parseInt(lmovey)  + parseInt(l_height)) >= parseInt(this.enemyy)) ||
              (parseInt(lmovey2) <= (parseInt(this.enemyy)  + parseInt(this.enemyh)*1.4) ) && ((parseInt(lmovey2)  + parseInt(l_height)) >= parseInt(this.enemyy)) ||
              (parseInt(lmovey3) <= (parseInt(this.enemyy)  + parseInt(this.enemyh)*1.4) ) && ((parseInt(lmovey3)  + parseInt(l_height)) >= parseInt(this.enemyy)) ||
              (parseInt(lmovey4) <= (parseInt(this.enemyy)  + parseInt(this.enemyh)*1.4) ) && ((parseInt(lmovey4)  + parseInt(l_height)) >= parseInt(this.enemyy))
             ) 
            ) 
            || 
            (playerSword_Image.src != noneImage.src &&
             //sword_yn =='Y' && 
             ((parseInt(smovey) <= (parseInt(this.enemyy)  + parseInt(this.enemyh)*1.4) ) && ((parseInt(smovey)  + parseInt(s_height)) >= parseInt(this.enemyy)) ||
              (parseInt(smovey2) <= (parseInt(this.enemyy)  + parseInt(this.enemyh)*1.4) ) && ((parseInt(smovey2)  + parseInt(s_height)) >= parseInt(this.enemyy))
             )
            )
           ){ 
             //충돌시 carsh 효과 이미지로
             Context.drawImage(this.explosionImage01,this.enemyx-Math.floor(Math.random()*20),this.enemyy+Math.floor(Math.random()*20),20,10);
             Context.drawImage(this.explosionImage01,this.enemyx+Math.floor(Math.random()*20),this.enemyy+Math.floor(Math.random()*10),10,10);
             Context.drawImage(this.explosionImage01,this.enemyx+Math.floor(Math.random()*20),this.enemyy-Math.floor(Math.random()*30),20,10);

             //적 총알 충돌 사운드는 좀 짧게
             crash01_sound.currentTime = 0;
             crash01_sound.play();  

            //적 에너지 차감 
            if (laser_yn == 'Y'){
                if (skill == 1){ 
                    this.enemy_life = this.enemy_life - 1;              
                }else if (skill == 2){
                    this.enemy_life = this.enemy_life - 0.5;            
                }else if (skill == 3){
                    this.enemy_life = this.enemy_life - 20;  
                }else if (skill == 4){
                    this.enemy_life = this.enemy_life - 10;  
                }else if (skill == 5){
                    this.enemy_life = this.enemy_life - 10;  
                }  

                laser_yn ='N';
            }else { 
                
                //기본스킬일때는 0.5ss씩 차감 
                if(playerSword_Image.src != noneImage.src) { 
               
                    //검기일경우 파워가 강해진다.
                    if(swordMoveCnt >= 20){
                        this.enemy_life = this.enemy_life - 1;    
                    }else {
                        this.enemy_life = this.enemy_life - 0.5;    
                    }                    
                } 
  
                sword_yn = 'N';
                playerSword_Image = noneImage;
            }

             //적 에너지를 다시 그려준다.
             this.enemy_energe(); 

             //폭멸탄가 3이 아닐때만 스킬초기화 => 초기화 안하면 총알이 적을 관통해도 계속 진행된다.
             //if (skill != 3){  
             if (!(skill == 3 || skill == 5 || swordMoveCnt >= 20 )){
                 laser_init();
             }else {
                //playerSkill_03TmpImage = noneImage; 
                laser_yn=='N'; 
                //laser_charge_total_time = 0;
                //laser_charge_start_time  = gameTime; 
             } 

             //적 파괴되면 새로운 타겟 등장
             if (this.enemy_life <= 0){

                //enemy_type == 4 인 적이 10개씩 파괴 될때마다 무기 레벨up!
                if (this.enemy_type == 4){
                   //power++;        
                   //스피드증가
                   //Pspeed = Pspeed + power/100;
                } 

                //타겟 새로 생성
                //enemy_init();
                explosion_sound.play();
                explosion_sound.currentTime  = 0;
                //this.weapponArray = [];     //적 폭파되도 발생된 총알은 사라지지 않도록 한다.
                this.weapponArray = [];     //적 폭파시 총알도 사라지도록 변경.
                this.energe_bar = '';

                //콜로니 밖 우주 배경그려주기(투명도 적용)
                Context3.save();

                Context3.globalAlpha = 0.9;
                
                //적폭파시 배경 잠깐 번쩍이게..
                //Context.drawImage(backgroundImage,0, 0 ,theCanvas.clientWidth + Math.floor(Math.random() * 3) ,theCanvas.clientHeight);
                //Context.drawImage(backgroundImage,gameTime/20 * -1,  gameTime/20 * -1 ,theCanvas.clientWidth + gameTime/20,theCanvas.clientHeight + gameTime/20);
                
                //적이 강할수록 i를 높게한다.(i = 점수)
                for (var i=0;i<=Math.min(12, this.ini_enemy_life*10*(this.enemyh/20));i++){   //폭발 그림 수 제한(예전엔 한 프레임에 수백 번 그려 하얗게 번쩍이고 느려짐)
            
                    Context.drawImage(this.explosionImage01,this.enemyx-Math.floor(Math.random()*30),this.enemyy+Math.floor(Math.random()*40),100 - i,100 - i);
                    Context.drawImage(this.explosionImage01,this.enemyx+Math.floor(Math.random()*60),this.enemyy+Math.floor(Math.random()*50),20 - i,20 - i);
                    Context.drawImage(this.explosionImage01,this.enemyx-Math.floor(Math.random()*30),this.enemyy+Math.floor(Math.random()*40),100 - i,100 - i);
                    Context.drawImage(this.explosionImage01,this.enemyx+Math.floor(Math.random()*60),this.enemyy+Math.floor(Math.random()*50),20 + i,20 + i);

                    if (enemy_type == 3){

                        Context.drawImage(this.explosionImage01,this.enemyx-Math.floor(Math.random()*30),this.enemyy+Math.floor(Math.random()*40),100 - i,100 - i);
                        Context.drawImage(this.explosionImage01,this.enemyx+Math.floor(Math.random()*60),this.enemyy+Math.floor(Math.random()*50),20 - i,20 - i);
                        Context.drawImage(this.explosionImage01,this.enemyx-Math.floor(Math.random()*30),this.enemyy+Math.floor(Math.random()*40),100 - i,100 - i);
                        Context.drawImage(this.explosionImage01,this.enemyx+Math.floor(Math.random()*60),this.enemyy+Math.floor(Math.random()*50),20 + i,20 + i);
                        Context.drawImage(this.explosionImage01,this.enemyx-Math.floor(Math.random()*30),this.enemyy+Math.floor(Math.random()*60),100 - i,100 - i);
                        Context.drawImage(this.explosionImage01,this.enemyx+Math.floor(Math.random()*60),this.enemyy+Math.floor(Math.random()*70),20 - i,20 - i);
                        Context.drawImage(this.explosionImage01,this.enemyx-Math.floor(Math.random()*30),this.enemyy+Math.floor(Math.random()*80),100 - i,100 - i);
                        Context.drawImage(this.explosionImage01,this.enemyx+Math.floor(Math.random()*60),this.enemyy+Math.floor(Math.random()*60),20 + i,20 + i);

                    }
                    //Context.fillText("Score : " + gameTime,theCanvas.clientWidth - 250,50);
                }

                //적의 생명 * 10 만큼 보너스 스코어
                Context.font = '100px Arial';
                Context.fillText( " + " + this.ini_enemy_life * 10,this.enemyx,this.enemyy-10);
                //alert(this.enemyx + "," +  this.enemyy)
                gameScore = parseInt(gameScore) + this.ini_enemy_life*10;

                //타겟 새로 출현 시간. 
                //보스가 츨현중에는 적출현시간이 지연된다.
                //if (enemy_boss_01_status != 1) {
                    this.enemy_dealy_time = parseInt((Math.floor(Math.random()*3) + 2)) * 1000;
                //}else { 
                 //   this.enemy_dealy_time = parseInt((Math.floor(Math.random()*3) + 2)) * 10000;
                //}

                Context3.restore();

                //폭파되면 새로 출현할때까지 이미지 않보이게
                this.enemyImage = this.noneImage;
                this.enemyGunImage = this.noneImage;
                this.enginImage = this.noneImage;

                //적 레이져 폭파중 여부
                this.enemy_collision_yn = 'Y';

                //첫번째 보스 폭파
                //적 보스가 파괴되면 계속해서 일반 적들 추가 생성(한번은 초기화)
                //if (this.enemy_boss_01_yn == 'Y'){
                if (this.enemy_type == 3 && enemy_boss_01_status == 1){
                    enemy_boss_01_status = 2;          
                    enemy_boss_01_index = 0;
                    return;
                } 
                //첫번째 보스 출현시에는 일반적들은 안나온다.
                if (enemy_boss_01_status != 1){
                    //폭파후 적 출현
                    setTimeout(this.create_enemy,this.enemy_dealy_time,this.enemy_index);   //넘겨줄 인수는 지연시간 뒤에다가 넘겨준다.
                }
                //두번째 보스 폭파
                //적 보스가 파괴되면 계속해서 일반 적들 추가 생성(한번은 초기화)
                if (this.enemy_type == 3 && enemy_boss_02_status == 1){
                    enemy_boss_02_status = 2;          
                    enemy_boss_02_index = 0;
                    return;
                } 
                //두번째 보스 출현시에는 일반적들은 안나온다.
                //if (enemy_boss_02_status != 1){
                    //폭파후 적 출현
                //    setTimeout(this.create_enemy,this.enemy_dealy_time,this.enemy_index);   //넘겨줄 인수는 지연시간 뒤에다가 넘겨준다.
                //}                
             }

        }

    } 
     
}

////////////////// 플레이어 에너지 표시
function player_energe(){

    Context.font = '10px Arial';
    Context.fillStyle = (window.GDNet && GDNet.active && !GDNet.isHost) ? '#ffa030' : 'white';   //(멀티) 게스트 체력 게이지는 주황색 (같은 기체끼리도 구분)

    penerge_bar = '';

    //게이지 칸은 최대 생명(ini_player_life)까지만: 생명이 많아져도 화면을 가로지르는 긴 줄이 되지 않게
    var shown = Math.min(player_life, ini_player_life);
    if (player_life > (window.__hpPrev || 0) || player_life <= 0) window.gdHalfHit = 0;   //체력이 오르면(회복·부활) 반 칸 피해는 지움
    window.__hpPrev = player_life;
    for(var i = 1;i<=shown;i++){
        penerge_bar += (window.gdHalfHit && i == shown) ? '◧' : '■';   //반 칸 깎인 칸
    }
    for(var i2 = shown + 1;i2<=ini_player_life;i2++){ penerge_bar += '□'; }   //빈 칸도 보여서 최대 체력(여성형 5칸, 남성형 6칸)이 한눈에 보이게
    if (player_life > ini_player_life) penerge_bar += '+' + (player_life - ini_player_life);

    return penerge_bar;
}

////////////////// 적 에너지 표시
function enemy_energe(){

    //보스의 경우
    if (this.enemy_type == 3){
        Context.font = '10px Arial';
        Context.fillStyle = 'orange';

        this.energe_bar = '';

        for (var i=1;i<=this.enemy_life;i=i+10){
            this.energe_bar += '■';
        } 

    }else {
        Context.font = '10px Arial';
        Context.fillStyle = 'white';

        this.energe_bar = '';

        for (var i=1;i<=this.enemy_life;i++){
            this.energe_bar += '■';
        }
    } 

    //laser_charge_total_time = 0;
    //laser_charge_start_time  = gameTime;   

    return this.energe_bar;
}


////////////////// 적 이동
function enemy_move(){
    //적 위치/행동(멀리 -> 돌격 -> 검), 뒤 비행기는 새 패턴으로 따로 처리
    if (gdEnemyPosition(this) === 'handled') return;
//alert(String(gameTime*100).substr(0,2));
//alert(parseInt(String(gameTime*100).substr(0,2)) % 5)

//console.log(String(gameTime).substr(String(gameTime).length-3,1)) 

    this.enemy_didtance();

    this.Edistance = parseInt(this.Edistance)/100;
    //console.log("this.Edistance",this.Edistance);

    //적 다가옴에 따라 크기도 커진다.(원근효과)
    //this.enemy_size = this.enemy_size * this.Edistance * 0.8;
     
    if(this.enemy_type == 4){
        //this.enemy_size = this.enemy_size * this.Edistance;
        //배경종점(목적지) 이동좌표에 따른 적 사이즈 조정
        //this.enemyw = this.enemyw * 0.8;
        //this.enemyh = this.enemyh * 0.4;
    }else {
        this.enemy_size = this.enemy_size * this.Edistance;
        //배경종점(목적지) 이동좌표에 따른 적 사이즈 조정
        this.enemyw = this.enemyw * this.enemy_size;
        this.enemyh = this.enemyh * this.enemy_size;

        //console.log(this.enemyw,this.enemyh)

        //적 크기 배율은 1 ~ 3를 넘지 못한다.
        //if (this.enemy_size >= 3){this.enemy_size = 3};
        if (this.enemy_size <= 1){this.enemy_size = 1};    
    }

    
    //보스의 경우
    if(this.enemy_type == 3){ 
        if (this.enemyw > ini_enemyw * 2){
            this.enemyw =  ini_enemyw * 2;
            //this.enemy_size = this.enemy_size - 1;
            //this.enemy_size = this.enemy_size - (this.Edistance * 0.5);
        } 
        if (this.enemyh > ini_enemyh * 1.5){
            this.enemyh =  ini_enemyh * 1.5;
            //this.enemy_size = this.enemy_size - 1;
            //this.enemy_size = this.enemy_size - (this.Edistance * 0.5);
        }

    }else if(this.enemy_type == 4){ 
            // if (this.enemyw < ini_enemyw / 1.5){
            //     this.enemyw =  ini_enemyw / 1.5;
            //     //this.enemy_size = this.enemy_size - 1;
            //     //this.enemy_size = this.enemy_size - (this.Edistance * 0.5);
            // } 
            // if (this.enemyh < ini_enemyh / 1.5){
            //     this.enemyh =  ini_enemyh / 1.5;
            //     //this.enemy_size = this.enemy_size - 1;
            //     //this.enemy_size = this.enemy_size - (this.Edistance * 0.5);
            // }        
    //일반 적의 경우
    }else {
        if (this.enemyw > ini_enemyw * 1){
            this.enemyw =  ini_enemyw * 1;
            //this.enemy_size = this.enemy_size - 1;
            //this.enemy_size = this.enemy_size - (this.Edistance * 0.5);
        }
        if (this.enemyh > ini_enemyh * 1){
            this.enemyh =  ini_enemyh * 1;
            //this.enemy_size = this.enemy_size - 1;
            //this.enemy_size = this.enemy_size - (this.Edistance * 0.5); 
        } 
    }

    //console.log("String(gameTime).substr(String(gameTime).length-3,1)",String(gameTime).substr(String(gameTime).length-3,1))
    //적(enemy) 왔다같다 이동 
    //적 1은 빠르다
    //if (enemy_border_over_yn != '1N'){
        if (this.enemy_type == 6){ 

            //적 미사일 초기 위치
            this.weapponX = this.enemyx;
            this.weapponY = this.enemyy;

            if (String(gameTime).substr(String(gameTime).length-3,1) == 1){
                //this.enemyy = ls_height/(Math.floor(Math.random() * 4)+1);
                //this.enemy_size = this.enemy_size - Math.floor(Math.random() * 100) - 50; 
            }else if (String(gameTime).substr(String(gameTime).length-3,1) == 2){
                this.enemyy = this.enemyy - 1;
                //this.enemy_size = this.enemy_size + 0.1;
            }else if (String(gameTime).substr(String(gameTime).length-3,1) == 3){
                this.enemyy = this.enemyy - 1;
                //this.enemy_size = this.enemy_size - 0.05;
            }else if (String(gameTime).substr(String(gameTime).length-3,1) == 4){
                this.enemyy = this.enemyy + 1;
                //this.enemy_size = this.enemy_size + 0.1;
            }else if (String(gameTime).substr(String(gameTime).length-3,1) == 5){
                //this.enemyx = this.enemyx + this.enemyxx * (Math.floor(Math.random() * 1)==0?1:-1);    
                this.enemyy = this.enemyy - this.enemyyy * (Math.floor(Math.random() * 1)==0?1:-1);               
            }else if (String(gameTime).substr(String(gameTime).length-3,1) == 6){
                //this.enemyx = this.enemyx + 1;
                this.enemy_size = this.enemy_size - 0.05;
            }else if (String(gameTime).substr(String(gameTime).length-3,1) == 7){
                //this.enemyx = this.enemyx - 1; 
            }else if (String(gameTime).substr(String(gameTime).length-3,1) == 8){
                //this.enemyx = this.enemyx + 0.5;
                this.enemy_size = this.enemy_size + 0.1;
            }else if (String(gameTime).substr(String(gameTime).length-3,1) == 9){
                this.enemyx = this.enemyx - 1; 
            }else {
               this.enemyx = this.enemyx + 0.1;
               this.enemyy = this.enemyy - 0.1; 
            } 

        }else if (this.enemy_type == 4){ 

                //this.enemyx = this.enemyx - this.enemyxx * this.enemy_speed * 2;
                this.enemyy = this.enemyy - 4;
                this.enemy_size = this.enemy_size - 1;
                //alert(this.enemy_size)
                 this.enemyw = this.enemyw - 1;
                 this.enemyh = this.enemyh - 1;
                 //alert(this.enemyw + "," + this.enemyh) 
                 
                //  this.weapponX = this.enemyx;
                //  this.weapponY = 100 +  Math.floor(Math.random() * 100);     
                 
                 //if (this.enemyy <= 20){
                if (this.enemyy <= Math.floor(Math.random() * 20) + 10){
                    this.weappon_create();
                    this.weapponArray = [];
                    this.enemyy = null;
                }      
    
        }else { 

            if (String(gameTime).substr(String(gameTime).length-3,1) == 1){
                    this.enemyy = this.enemyy - 1;
                    this.enemy_size = this.enemy_size - 0.1;
                    this.enemyx = this.enemyx + 0.1;
            }else if (String(gameTime).substr(String(gameTime).length-3,1) == 2){
                this.enemyy = this.enemyy - 1;
                this.enemy_size = this.enemy_size + 0.1;
                this.enemyx = this.enemyx + 0.5;
                this.enemyy = this.enemyy + 0.8;
                //this.enemyy = this.enemyy + Math.sqrt(Math.pow(this.enemxx, 2)+Math.pow(this.enemyy, 2));
            }else if (String(gameTime).substr(String(gameTime).length-3,1) == 3){
                this.enemyy = this.enemyy + 1;
                this.enemy_size = this.enemy_size - 0.05;
            }else if (String(gameTime).substr(String(gameTime).length-3,1) == 4){
                this.enemyy = this.enemyy + 1;
                this.enemy_size = this.enemy_size + 0.1;
                this.enemyx = this.enemyx - 0.3;
                this.enemyy = this.enemyy - 0.3; 
            }else if (String(gameTime).substr(String(gameTime).length-3,1) == 5){
                this.enemyx = this.enemyx + this.enemyxx * (Math.floor(Math.random() * 1)==0?1:-1);    
                this.enemyy = this.enemyy - this.enemyyy * (Math.floor(Math.random() * 1)==0?1:-1);               
            }else if (String(gameTime).substr(String(gameTime).length-3,1) == 6){
                this.enemyx = this.enemyx + 1;
                this.enemy_size = this.enemy_size - 0.05; 
                this.enemyy = this.enemyy - 0.6; 
            }else if (String(gameTime).substr(String(gameTime).length-3,1) == 7){
                this.enemyx = this.enemyx - 1; 
                this.enemyx = this.enemyx + 0.1;
                this.enemyy = this.enemyy - 0.6; 
            }else if (String(gameTime).substr(String(gameTime).length-3,1) == 8){
                this.enemyx = this.enemyx + 0.5;
                this.enemy_size = this.enemy_size + 0.1;
            }else if (String(gameTime).substr(String(gameTime).length-3,1) == 9){
                this.enemyx = this.enemyx - 1; 
            }else {
                this.enemyx = this.enemyx + 0.1;
                this.enemyy = this.enemyy - 0.1; 
            }
                    
            //적(enemy)) 이미지
            //적 미사일 초기 위치
            this.weapponX = this.enemyx;
            this.weapponY = this.enemyy;

        } 
    
    // //적의 크기는 플레이어의 크기보다 커질수는 없다.
    // if (this.enemyw >= playerWidth * 0.6){
    //     this.enemyw = playerWidth  * 0.6;
    //     this.enemyh = playerHeight  * 0.6;
    // }; 
    
    //적이 너무 작은경우(멀리있는경우) 오른쪽 엔진은 그려주지 않는다.(엔지하나가 몸체박으로 삐져나와 이상함.)
    if ( this.enemy_type == 4){

        // this.weapponX = this.enemyx;
        // this.weapponY = 100 +  Math.floor(Math.random() * 100);

        Context.save();   //(붉은 빛 테두리는 gdDrawEnemy 에서 미리 그린 그림으로)
        gdDrawEnemy(this, this.enemyw, this.enemyh);   //거리감 있게(멀면 작게, 가까이 오면 크게)
        Context.restore();
        
        if ( this.enemyw >= ini_enemyw*2.8){
            Context.drawImage(this.enginImage,this.enemyx + this.enemyw/14 - Math.floor(Math.random() * 2),this.enemyy + this.enemyh - this.enemyh/3,Math.floor(Math.random() * 3) +  this.enemyw/4,Math.floor(Math.random() * 4) +  this.enemyh/3);
        }
        if ( this.enemyw >= ini_enemyw*2.8){
            Context.drawImage(this.enginImage,this.enemyx + this.enemyw/3 - Math.floor(Math.random() * 2),this.enemyy + this.enemyh - this.enemyh/3,Math.floor(Math.random() * 4) +  this.enemyw/4,Math.floor(Math.random() * 4) +  this.enemyh/3);
        }
        
    }else {
        //적엔진 원근감을 위해 기존크기에 *this.Edistance/4
        if ( this.enemyw >= ini_enemyw*0.8){
            Context.drawImage(this.enginImage,this.enemyx - this.enemyw/4 + Math.floor(Math.random() * 6),this.enemyy + this.enemyh/8,(Math.floor(Math.random() * 3) +  this.enemyw/3)*this.Edistance/4,(Math.floor(Math.random() * 4) +  this.enemyh/3)*this.Edistance/4);
        }
        if ( this.enemyw >= ini_enemyw*0.5){
            Context.drawImage(this.enginImage,this.enemyx - 10 - this.enemyw/4 - Math.floor(Math.random() * 8),this.enemyy + this.enemyh/8,(Math.floor(Math.random() * 4) +  this.enemyw/3)*this.Edistance/4,(Math.floor(Math.random() * 4) +  this.enemyh/3)*this.Edistance/4);
        }
 

        //적의 이동 원근효과를 주기위해 크기에 *this.Edistance/5
        Context.save();   //(붉은 빛 테두리는 gdDrawEnemy 에서 미리 그린 그림으로)
        gdDrawEnemy(this, this.enemyw*this.Edistance/5, this.enemyh*this.Edistance/5);
        Context.restore();
        //적이 너무 작은경우(멀리있는경우) 총은 그려주지 않는다.(총이 몸체박으로 삐져나와 이상함.)
        if ( this.enemyw >= ini_enemyw*0.5){
            Context.drawImage(this.enemyGunImage,this.enemyx + this.enemyw/30, this.enemyy + this.enemyh/10 ,Math.floor(Math.random() * 5) + this.enemyw/40,Math.floor(Math.random() * 5 + this.enemyw/40));
            Context.drawImage(this.enemyGunImage,this.enemyx + this.enemyw/37 - 2, this.enemyy + this.enemyh/10 ,Math.floor(Math.random() * 5) + this.enemyw/30,Math.floor(Math.random() * 5 + this.enemyw/30));
            Context.drawImage(this.enemyGunImage,this.enemyx + this.enemyw/40 - 5, this.enemyy + this.enemyh/10 ,Math.floor(Math.random() * 5) + this.enemyw/30,Math.floor(Math.random() * 5 + this.enemyw/30));
            Context.drawImage(this.enemyGunImage,this.enemyx + this.enemyw/42 - 7, this.enemyy + this.enemyh/10 ,Math.floor(Math.random() * 5) + this.enemyw/30,Math.floor(Math.random() * 5 + this.enemyw/30));
            Context.drawImage(this.enemyGunImage,this.enemyx + this.enemyw/42 - 10, this.enemyy + this.enemyh/10 ,Math.floor(Math.random() * 5) + this.enemyw/30,Math.floor(Math.random() * 5 + this.enemyw/30));
        }        
    }

    //적 에너지 표시
    this.enemy_energe();

    //Context.fillText(this.enemy_index + this.energe_bar,this.enemyx  - 40 + Math.floor(Math.random() * 3), this.enemyy - 10);
    Context.fillText(this.energe_bar,this.enemyx  - 40 + Math.floor(Math.random() * 3), this.enemyy - 10);

    //적 충돌 함수 => 충돌함수는 drawScreen()이 아닌 enemy_move 안에서 호출한다.(this가 계속 따라가도록)
    this.enemy_collision();

    //적 경계 이탈 방지 
    //적이 우측 경계에 붙으면
    if (this.enemyx >= maxX - 50){ 
        this.enemyxx = 0;
        this.enemyx = this.enemyx - Math.floor(Math.random() * 10); 
        //this.enemyy = this.enemyy + Math.floor(Math.random() * 2);
        //this.enemy_size = this.enemy_size - 0.1; 
        enemy_border_over_yn = 'Y'; 
            
        //적이 경계안으로 들어 오면 다시 테크를 update 한다. 
        if (this.enemyx <= maxX/4 ){ 
            enemy_border_over_yn = 'N';
            this.enemyx--;
        } 
    }

    //적이 좌측 경계에 붙으면
    if (this.enemyx <= minX + 20){ 
        this.enemyxx = 0;
        this.enemyx = this.enemyx + Math.floor(Math.random() * 10);
        //this.enemyy = this.enemyy - Math.floor(Math.random() * 2);
        //this.enemy_size = this.enemy_size - 0.1; 
        enemy_border_over_yn = 'Y';

        //적이 경계안으로 들어 오면 다시 테크를 update 한다. 
        if (this.enemyx >= (maxX - maxX/4)){ 
            enemy_border_over_yn = 'N';
            this.enemyx++;
        }         
    }

    //적이 하단 경계에 붙으면
    if (this.enemyy >= maxY - 100){ 
        this.enemyyy = 0;
        //this.enemyx = this.enemyx + Math.floor(Math.random() * 2); 
        this.enemyy = this.enemyy - Math.floor(Math.random() * 10);
        //this.enemy_size = this.enemy_size - 0.1; 
        enemy_border_over_yn = 'Y';

        //적이 경계안으로 들어 오면 다시 테크를 update 한다. 
        if (this.enemyy <= maxY/4 ){ 
            enemy_border_over_yn = 'N';
            this.enemyy++;
        }            
    }

    //적이 상단 경계에 붙으면
    if (this.enemyy < minY + 20){ 
        this.enemyyy = 0;
        //this.enemyx = this.enemyx - Math.floor(Math.random() * 2); 
        this.enemyy = this.enemyy + Math.floor(Math.random() * 10);
        //this.enemy_size = this.enemy_size - 0.1; 
        enemy_border_over_yn = 'Y';

        //적이 경계안으로 들어 오면 다시 테크를 update 한다. 
        if (this.enemyy >= (maxY - maxY/4) ){ 
            enemy_border_over_yn = 'N';
            this.enemyy--;
        }                    
    }  

}

////////////////// 전함01 이동
function ship01_move(){

    //if (gameTime >= 500000){
    if (gameTime < 2000){
        //alert("광선발사")
        //return;
    } 
        //전함01 이동
        if (ini_ship01x > 0){

            ship01x = ship01x - 0.1;
            //ship01x = ship01x/10;

            // Context.drawImage(ship01_Image,ship01x - 20,ship01y,60+gameTime/100,20+gameTime/100)
            // Context.drawImage(ship01_Image,ship01x,ship01y + 50,30+gameTime/100,10+gameTime/100)
            // Context.drawImage(ship01_Image,ship01x + 40,ship01y + 40,65+gameTime/100,15+gameTime/100)
            // Context.drawImage(ship01_Image,ship01x + 30,ship01y + 60,15+gameTime/100,5+gameTime/100)
            // Context.drawImage(ship01_Image,ship01x + 50,ship01y + 45,24+gameTime/100,8+gameTime/51000)
            Context.drawImage(ship01_Image,ship01x - 20,ship01y,60-gameTime/100,20-gameTime/100)
            Context.drawImage(ship01_Image,ship01x,ship01y + 50,30-gameTime/100,10-gameTime/100)
            Context.drawImage(ship01_Image,ship01x + 40,ship01y + 40,65-gameTime/100,15-gameTime/1000)
            Context.drawImage(ship01_Image,ship01x + 30,ship01y + 60,15-gameTime/100,5-gameTime/1000)
            Context.drawImage(ship01_Image,ship01x + 50,ship01y + 45,24-gameTime/100,8-gameTime/1000)

        }
}
////////////////// 게임 배경 화면
function game_background(){

    
    gameTime++;         //시간 증가
    //gameScore++;
    back_distance = back_distance + Pspeed*5;    //백그라운드 라인이 밖으로 나가면 다시 초기화(플레이어 속도만큼 더 빨리 진행)

    //Ready time
	//back_distance = back_distance + 0.1; 
    //if(gameTime > 100 && gameTime < 666){
        if(gameTime > 20 && status == 2){   //(빠르게) START 를 누르면 곧바로 출격 (예전 100). 시작 전 그림 불러오는 동안 미리 끝나버리지 않게 진행 중일 때만
            if (player_size > 140)
            {
                window.__gdLaunchT = (window.__gdLaunchT || 0) + 1;   //출격 연출 진행 프레임
                var LT = window.__gdLaunchT, LAUNCH_FR = 50;           //약 1초
                //시작 사운드
                if (LT <= 8){
                    //출격 소리는 한 번만 (예전엔 매 프레임 다시 재생되어 시끄러웠음)
                    if (!window.__gdLaunchSnd){ window.__gdLaunchSnd = true; raygun_sound.currentTime = 2; raygun_sound.play(); }
                    playerImage = player_warp;
                //목소리 재생모드일경우만 실행                               
                }else{


                    if (ls_VColor == "yellow") {
                        //출발 대사는 한 판에 한 번만 (매 프레임 호출되어 두 번 말하던 문제)
                        if (!window.__gdStartVoice){ window.__gdStartVoice = true; vstart_sound.play(); }
                        // //대화
                        // Context.globalAlpha = 1;
                        // Context.font  = "30px Arial";  
                        // Context.fillStyle = '#ffffff';
                        // gdCaption(FEM ? "좋아, 간다!" : "자! 출발하자.");
                    }
                }   

                //(역동적) 처음엔 카메라 바로 앞에서 아주 빠르게 작아지다가 끝에서 부드럽게 (ease-out)
                var ip = Math.min(1, LT / LAUNCH_FR);
                var LS0 = window.gdMpStartOffset ? 1400 : 5000;   //(멀티) 카메라 바로 앞에서 둘이 겹쳐 커다랗게 보이지 않도록 작게 시작
                ini_player_size = ip >= 1 ? 140 : 140 + (LS0 - 140) * Math.pow(1 - ip, 3);
                player_size = ini_player_size;
                //alert(ls_width)
                //playerX = playerX + parseInt(ls_width)/1800;
                //playerY = playerY + parseInt(ls_height)/100;
                
                //세로모드: 출격 연출이 끝나면 화면 아래쪽 가운데(조작 버튼 위)에 자리잡도록 부드럽게 이동
                //(떨림 수정) 기체 중심이 화면 아래쪽에서 시작 위치까지 부드러운 곡선으로 이동 (가장자리 제한 없이)
                //위치: 시작 자리를 살짝 지나쳤다가 제자리로 (착지하는 느낌)
                var ie = 1 + 2.4 * Math.pow(ip - 1, 3) + 1.4 * Math.pow(ip - 1, 2);
                var mpo = window.gdMpStartOffset || 0, icx = maxX / 2 + mpo + (mpo ? (mpo > 0 ? 1 : -1) * maxX * 0.75 * Math.pow(1 - ip, 2) : 0), icy = maxY * 1.05 + (maxY * PLAYER_START_Y - maxY * 1.05) * ie;   //(멀티) 호스트는 왼쪽, 게스트는 오른쪽 바깥에서 날아와 각자 자리로
                var iw = ini_player_width * ini_player_size / 100000 * Math.max(1, Pdistance) * PLAYER_SCALE;
                playerX = icx - Math.max(PLAYER_MIN_SIZE, iw) / 2;
                playerY = icy - Math.max(PLAYER_MIN_SIZE, iw) / 2;

                //enemy_cnt = 8;
                //strKeyEventValue = "ArrowUp";
        
            }else {
                playerImage = player_90;
                player_size = 140; 
                //isKeyCode = "16";
                //strKeyEventValue = "";
                pmovex = 0;
                pmovey = 0;
                
            }
    }else if(gameTime <= 100 && gameTime > 50){    
        playerImage = player;        
    }else {
        playerImage = noneImage;
    }


    if (back_distance >= 1000){
        back_distance = 0;
    }

     //시간이 흐름에 따라 게임 타겟 방향 좌표 자동 이동
    if (parseInt(gameTime/800 % 9) == 0){
        cityEnd_x = cityEnd_x + 0.2*4/2;
        cityEnd_y = cityEnd_y + 0.1*4/2
    }else if (parseInt(gameTime/500 % 9) == 1){
        cityEnd_x = cityEnd_x - 0.5*4/2;
        cityEnd_y = cityEnd_y - 0.2*4/2;
    }else if (parseInt(gameTime/500 % 9) == 2){
        cityEnd_x = cityEnd_x + 0.5*4/2;
        cityEnd_y = cityEnd_y + 0.3*4/2;
    }else if (parseInt(gameTime/500 % 9) == 3){
        cityEnd_x = cityEnd_x + 0.1*4/2;
        cityEnd_y = cityEnd_y - 0.2*4/2;
    }else if (parseInt(gameTime/500 % 9) == 4){
        cityEnd_x = cityEnd_x - 0.6*4/2;
        cityEnd_y = cityEnd_y - 0.4*4/2;
    }else if (parseInt(gameTime/500 % 9) == 5){
        cityEnd_x = cityEnd_x + 0.7*4/2;
        cityEnd_y = cityEnd_y + 0.4*4/2;
    }else if (parseInt(gameTime/500 % 9) == 6){
        cityEnd_x = cityEnd_x - 0.4*4/2;
        cityEnd_y = cityEnd_y - 0.2*4/2;
    }else if (parseInt(gameTime/500 % 9) == 7){
        cityEnd_x = cityEnd_x + 0.3*4/2;
        cityEnd_y = cityEnd_y + 0.3*4/2;
    }else if (parseInt(gameTime/500 % 9) == 8){
        cityEnd_x = cityEnd_x - 0.2*4/2;
        cityEnd_y = cityEnd_y - 0.1*4/2;
    }else {
        cityEnd_x = cityEnd_x + 0.1*4/2;
        cityEnd_y = cityEnd_y + 0.2*4/2;
    }

    cityEnd_size =  cityEnd_size - pmovey/20;
    //시점: 평소엔 도로 가운데, 적이 다가오면 그쪽을 바라봄(예전 한쪽으로 쏠리던 이동 대신)
    gdCamera();
     
    //플레이어 이동에 따른 게임 중심 좌표 이동
    // if (cityEnd_x > ls_width/2){ 
        
    //     cityEnd_x = cityEnd_x + pmovex/2;
    //     //cityEnd_y = cityEnd_y - pmovey/3; 

    // }else {
    //     cityEnd_x = cityEnd_x - pmovex/2;
    //     // if (cityEnd_x < init_cityEnd_x){
    //     //     cityEnd_x = cityEnd_x - pmovex/2;
    //     // }
    // }
 
//     if (cityEnd_y >= ls_height){  
//         //cityEnd_x = cityEnd_x - pmovex/3;
//         cityEnd_y = cityEnd_y + pmovey*2; 
// console.log("x",cityEnd_y)
//     }else {
 
              
/**********       
    //플레이어 이동에 따른 배경 중심좌표 이동
    if (wayBefore == 'R'){
        if (cityEnd_x > -500){
            cityEnd_x = cityEnd_x - 1 - playerX/2000;
        }else {
            cityEnd_x = cityEnd_x;
        }  
    } 

    if (wayBefore == 'L'){ 
        if (cityEnd_x < 500){
            cityEnd_x = cityEnd_x + 1 + playerX/2000;
        }else {
            cityEnd_x = cityEnd_x;
        } 
    }

    if (wayBefore == 'D'){
        if (cityEnd_y < -700){
            cityEnd_y = cityEnd_y;
        }else {
            cityEnd_y = cityEnd_y - 1  - playerY/2000;
        } 
    }
    
    if (wayBefore == 'U'){        
        if (cityEnd_y < ls_height + 600) {
            cityEnd_y = cityEnd_y + 1  + playerY/2000;
        }else {
            cityEnd_y = cityEnd_y;
        } 
    }
        
    if (wayBefore == 'RU'){
        if (cityEnd_x > -500){
            cityEnd_x = cityEnd_x - 1  - playerX/2000;
        }else {
            cityEnd_x = cityEnd_x;
        } 
        if (cityEnd_y < ls_height + 600) {
            cityEnd_y = cityEnd_y + 1 + playerY/2000;
        }else {
            cityEnd_y = cityEnd_y;
        }         
    } 

    if (wayBefore == 'LU'){ 
        if (cityEnd_x < 500){
            cityEnd_x = cityEnd_x + playerX/2000;
        }else {
            cityEnd_x = cityEnd_x;
        } 
        if (cityEnd_y < ls_height + 600) {
            cityEnd_y = cityEnd_y + 1 + playerY/2000;
        }else {
            cityEnd_y = cityEnd_y;
        }              
    }

    if (wayBefore == 'RU'){
        if (cityEnd_x > -500){
            cityEnd_x = cityEnd_x - 1;
        }else {
            cityEnd_x = cityEnd_x;
        } 
        if (cityEnd_y < -700){
            cityEnd_y = cityEnd_y;
        }else {
            cityEnd_y = cityEnd_y - 1;
        }       
    } 

    if (wayBefore == 'LU'){ 
        if (cityEnd_x < 500){
            cityEnd_x = cityEnd_x + 1;
        }else {
            cityEnd_x = cityEnd_x;
        } 
        if (cityEnd_y < -700){
            cityEnd_y = cityEnd_y;
        }else {
            cityEnd_y = cityEnd_y - 1;
        }             
    }   
***********/

    //코로니 바깥배경
    //배경회전 샘플
    // Context5.save();
    // Context5.globalAlpha = 0.8;
    // Context5.translate(theCanvas.clientWidth / 2  + cityEnd_x - 10, theCanvas.clientHeight / 4  + 50 + cityEnd_y);
    // Context5.rotate(backgroundAngle*0.4*Math.PI/180);   
    // Context5.drawImage(backgroundImage, -1*backgroundWidth, -1*backgroundHeight,backgroundWidth*3,backgroundHeight*3);  
    // //if (backgroundAngle>=360) backgroundAngle = 0;
    // Context5.restore(); 
    // backgroundAngle++;  

    //console.log("여기",String(gameTime).substring(String(gameTime).length-4,String(gameTime).length-3) % 5); 

    if (String(gameTime).substring(String(gameTime).length-4,String(gameTime).length-3) % 5 == 0){ 
        //확대
        Context5.globalAlpha = 0.8;
        backgroundX = backgroundX - 1;
        backgroundY = backgroundY - 1;        
        backgroundWidth = backgroundWidth + 1.5;
        backgroundHeight = backgroundHeight + 1.5;   
        Context5.drawImage(backgroundImage,backgroundX,backgroundY ,backgroundWidth,backgroundHeight); 
        backgroundAngle=0;
    }else if (String(gameTime).substring(String(gameTime).length-4,String(gameTime).length-3) % 5 == 1){
        //회전하면서 확대
        Context5.globalAlpha = 0.6;        
        backgroundX = backgroundX - 1;
        backgroundY = backgroundY - 1;
        backgroundWidth = backgroundWidth + 2;
        backgroundHeight = backgroundHeight + 2.5;  
        Context5.save(); 
        Context5.rotate(-1*backgroundAngle/6*Math.PI/180);   
        Context5.drawImage(backgroundImage,backgroundX,backgroundY ,backgroundWidth,backgroundHeight); 
        Context5.restore(); 
        backgroundAngle++;  
    }else if (String(gameTime).substring(String(gameTime).length-4,String(gameTime).length-3) % 5 == 2){
        //축소
        Context5.globalAlpha = 0.7;
        backgroundX = backgroundX + 1;
        backgroundY = backgroundY + 1;            
        backgroundWidth = backgroundWidth - 2.5;
        backgroundHeight = backgroundHeight - 2.5;  
        //Context5.save();  
        Context5.drawImage(backgroundImage,backgroundX,backgroundY ,backgroundWidth,backgroundHeight); 
        //Context5.restore(); 
        backgroundAngle=0;
    }else if (String(gameTime).substring(String(gameTime).length-4,String(gameTime).length-3) % 5 == 3){ 
        //회전하면서 확대
        Context5.globalAlpha = 0.6;        
        backgroundX = backgroundX + 1;
        backgroundY = backgroundY - 1.5;
        backgroundWidth = backgroundWidth + 3.5;
        backgroundHeight = backgroundHeight + 3;  
        Context5.save(); 
        Context5.rotate(backgroundAngle/20*Math.PI/180);   
        Context5.drawImage(backgroundImage,backgroundX,backgroundY ,backgroundWidth,backgroundHeight); 
        Context5.restore(); 
        backgroundAngle++;   
    }else {  
        if (String(gameTime).substring(String(gameTime).length-3,String(gameTime).length-2) >=9 ){ 
                //원본
                if (String(gameTime).substring(String(gameTime).length-4,String(gameTime).length-3) % 3 == 0){ 
                    backgroundImage=backgroundImage2;
                }else if (String(gameTime).substring(String(gameTime).length-4,String(gameTime).length-3) % 3 == 1){ 
                    backgroundImage=backgroundImage4; 
                }else {
                    backgroundImage=backgroundImage3;
                }
                Context5.globalAlpha = 0.7;
                backgroundX = 0;
                backgroundY = 0;            
                backgroundWidth = theCanvas.clientWidth;
                backgroundHeight = theCanvas.clientHeight;   
                Context5.drawImage(backgroundImage,backgroundX,backgroundY ,backgroundWidth,backgroundHeight); 
                backgroundAngle=0;
        }else {
                //배경회전 샘플
                Context5.save();
                Context5.globalAlpha = 0.8;
                backgroundWidth = theCanvas.clientWidth;
                backgroundHeight = theCanvas.clientHeight; 
                Context5.translate(backgroundWidth/2, backgroundHeight/2);
                Context5.rotate((backgroundAngle*backgroundAngle/800)*Math.PI/180);  
                //돌리기시작할때 이미지를 키운다. 
                //Context5.drawImage(backgroundImage, -1*theCanvas.clientWidth, -1*theCanvas.clientHeight,theCanvas.clientWidth*3-backgroundAngle/100,theCanvas.clientHeight*3-backgroundAngle/100);  
                Context5.drawImage(backgroundImage, -1*backgroundWidth, -1*backgroundHeight,backgroundWidth*3-backgroundAngle/15,backgroundHeight*3-backgroundAngle/15);  
                //if (backgroundAngle>=360) backgroundAngle = 0;
                Context5.restore(); 
                backgroundAngle++;  
        }
    } 

    //콜로니끝
    //콜로니 끝 근처는 어둡다.
    //예전 천장 선/원 그림은 새 콜로니 천장(GDCity)이 대신 그림
    if (!window.GDCity) {
    Context3.beginPath();
    Context3.arc(theCanvas.clientWidth / 2  - cityEnd_size + cityEnd_x + 50 ,theCanvas.clientHeight / 4 + cityEnd_y +  Math.floor(Math.random() * 3) ,100 +  Math.floor(Math.random() * 5) ,0,2*Math.PI);

    if (Math.floor(Math.random() * 2) == 2){
        Context3.stroke();        //원 테두리
        //Context3.fillStyle = 'gray';
    }else{
        Context3.fillStyle = 'black';
    }

    Context3.fillStyle = 'black';
    Context3.fill();

    //콜로니끝2
    //콜로니 끝 근처는 어둡다.
    Context3.beginPath();
    Context3.arc(theCanvas.clientWidth / 2  - cityEnd_size + cityEnd_x + 50 ,theCanvas.clientHeight / 4 + cityEnd_y +  Math.floor(Math.random() * 3) ,200 +  Math.floor(Math.random() * 5) ,0,2*Math.PI);

    if (Math.floor(Math.random() * 2) == 2){
        Context3.stroke();        //원 테두리
        //Context3.fillStyle = 'gray';
    }else{
        Context3.fillStyle = 'black';
    }

    Context3.fillStyle = 'black';
    Context3.fill();

    //콜로니끝3
    //콜로니 끝 근처는 어둡다.
    Context3.beginPath();
    Context3.arc(theCanvas.clientWidth / 2  - cityEnd_size + cityEnd_x + 50 ,theCanvas.clientHeight / 4 + cityEnd_y +  Math.floor(Math.random() * 3) ,500 +  Math.floor(Math.random() * 5) ,0,2*Math.PI);

    if (Math.floor(Math.random() * 2) == 2){
        Context3.stroke();        //원 테두리
        //Context3.fillStyle = 'gray';
    }else{
        Context3.fillStyle = 'black';
    }

    //Context3.fillStyle = 'black';
    Context3.fill();

    //Context3.drawImage(cityEndImage,theCanvas.clientWidth / 2  - cityEnd_size + cityEnd_x , theCanvas.clientHeight / 4 + cityEnd_y - 50 +  Math.floor(Math.random() * 3) ,  90 ,60 );
    //Context3.drawImage(cityEndImage,theCanvas.clientWidth / 2  - cityEnd_size + cityEnd_x + 20 , theCanvas.clientHeight / 4 + cityEnd_y - 40 +  Math.floor(Math.random() * 3) ,  60 ,40 );
    //Context3.drawImage(cityEndImage,theCanvas.clientWidth / 2  - cityEnd_size + cityEnd_x + 35 , theCanvas.clientHeight / 4 + cityEnd_y - 10 +  Math.floor(Math.random() * 3) ,  25 ,30 );
    Context3.drawImage(noneImage,theCanvas.clientWidth / 2  - cityEnd_size + cityEnd_x + 35 , theCanvas.clientHeight / 4 + cityEnd_y - 10 +  Math.floor(Math.random() * 3) ,  200 ,100 );

    Context3.restore();

    //게임 배경 (벽)그려주기   =? 원근 효과
    //=> 게임방향목표좌표(전체화면넓이/2 + cityEnd_x, 전체화면 Y 높이/4)에서부터 시작하여 각 모서리 양끝으로 선을그려준다.(원근표현)
    Context3.globalAlpha = 0.3 * Math.floor(Math.random() * 4) + parseInt(playerY/1000);
    //console.log("playerY/100",playerY/100);

    if (enemy_boss_01_status == 1){
        Context3.globalAlpha = 0.3 * Math.floor(Math.random() * 2) + parseInt(playerY/1000);
    }

    if (enemy_boss_02_status == 1){
        Context3.globalAlpha = 0.4 * Math.floor(Math.random() * 2) + parseInt(playerY/1000);
    }
    //for (var i=1;i<=5;i++){

    //중앙상단선
    for (var i=0;i<=10;i++){

        Context3.beginPath();
        //Context3.moveTo(theCanvas.clientWidth / 2  - cityEnd_size/2 + cityEnd_x +  Math.floor(Math.random() * 5) , theCanvas.clientHeight / 4 - 100);
        Context3.moveTo(theCanvas.clientWidth / 2  - cityEnd_size + cityEnd_x - 30 + ((theCanvas.clientWidth / 2  + cityEnd_x + 30) - (theCanvas.clientWidth / 2  - cityEnd_size + cityEnd_x - 30))/2 , theCanvas.clientHeight / 4 - 50 + cityEnd_y);
        Context3.lineTo(theCanvas.clientWidth / 2  +  Math.floor(Math.random() * 10) + cityEnd_x, 0);
        Context3.strokeStyle = "grey";; //선 색상
        Context3.lineWidth = 2;
        Context3.stroke();
        //}

        //중앙상단에서 좌측 상단선 까지
        Context3.beginPath();
        //Context3.moveTo(theCanvas.clientWidth / 2  - cityEnd_size/2 + cityEnd_x +  Math.floor(Math.random() * 5) , theCanvas.clientHeight / 4 - 100);
        Context3.moveTo(theCanvas.clientWidth / 2  - cityEnd_size + cityEnd_x - 30 + ((theCanvas.clientWidth / 2  + cityEnd_x + 30) - (theCanvas.clientWidth / 2  - cityEnd_size + cityEnd_x - 30))/2 ,  theCanvas.clientHeight / 4 - 50 + cityEnd_y - i * 100);
        Context3.lineTo(theCanvas.clientWidth / 2  - cityEnd_size + cityEnd_x + 20 - i * 100 , theCanvas.clientHeight / 4 - 50 - i*10 + cityEnd_y + playerY/100);
        Context3.strokeStyle = "grey";; //선 색상
        Context3.lineWidth = 1;
        Context3.stroke();

        //중앙상단에서 우측 상단선 까지
        Context3.beginPath();
        //Context3.moveTo(theCanvas.clientWidth / 2  - cityEnd_size/2 + cityEnd_x +  Math.floor(Math.random() * 5) , theCanvas.clientHeight / 4 - 100);
        Context3.moveTo(theCanvas.clientWidth / 2  - cityEnd_size + cityEnd_x - 30 + ((theCanvas.clientWidth / 2  + cityEnd_x + 30) - (theCanvas.clientWidth / 2  - cityEnd_size + cityEnd_x - 30))/2 ,  theCanvas.clientHeight / 4 - 50 + cityEnd_y - i * 100);
        Context3.lineTo(theCanvas.clientWidth / 2  + cityEnd_x + i - 20  + i * 100, theCanvas.clientHeight / 4 - 50 - i*10  + cityEnd_y + playerY/100);
        Context3.strokeStyle = "grey";; //선 색상
        Context3.lineWidth = 1;
        Context3.stroke();

    }

    //좌측상단선
    // Context3.beginPath();
    // Context3.moveTo(theCanvas.clientWidth / 2  - cityEnd_size + cityEnd_x - 30 , theCanvas.clientHeight / 4 - 80 + cityEnd_y);
    // Context3.lineTo(400, 0);
    // Context3.strokeStyle = "grey";; //선 색상
    // Context3.stroke();

    for (var i=0;i<=10;i++){

        Context3.beginPath();
        Context3.moveTo(theCanvas.clientWidth / 2  - cityEnd_size + cityEnd_x - i + 20 , theCanvas.clientHeight / 4 - 40 + i*2 + cityEnd_y);
        Context3.lineTo(200 - 200 * i, 0);
        Context3.strokeStyle = "grey"; //선 색상
        Context3.lineWidth = 2;
        Context3.stroke();
    }

    // //좌중앙
    // Context3.beginPath();
    // Context3.moveTo(theCanvas.clientWidth / 2  - cityEnd_size + cityEnd_x - 15 , theCanvas.clientHeight / 4 + cityEnd_y);
    // Context3.lineTo(0, theCanvas.clientHeight/6   +  Math.floor(Math.random() * 10));
    // //Context3.strokeStyle = "#f0f0f0";; //선 색상
    // Context3.strokeStyle = "grey";; //선 색상
    // Context3.stroke();

    //좌측하단선
    // Context3.beginPath();
    // Context3.moveTo(theCanvas.clientWidth / 2  - cityEnd_size + cityEnd_x - 30 , theCanvas.clientHeight / 4 + 50 + cityEnd_y);
    // Context3.lineTo(-300, theCanvas.clientHeight);
    // //Context3.strokeStyle = "#f0f0f0";; //선 색상
    // Context3.strokeStyle = "grey";; //선 색상
    // Context3.stroke();

    for (var i=0;i<5;i++){
        Context3.beginPath();
        Context3.moveTo(theCanvas.clientWidth / 2  - cityEnd_size + cityEnd_x , theCanvas.clientHeight / 4 + 50 + cityEnd_y);
        Context3.lineTo(-300 -  i * 40, theCanvas.clientHeight - 40 * i);
        //Context3.strokeStyle = "#f0f0f0";; //선 색상
        Context3.strokeStyle = "grey";; //선 색상
        Context3.lineWidth = 1;
        Context3.stroke();
    }

    //우측상단선
    // Context3.beginPath();
    // Context3.moveTo(theCanvas.clientWidth / 2  + cityEnd_x + 30, theCanvas.clientHeight / 4 - 80 + cityEnd_y);
    // Context3.lineTo(theCanvas.clientWidth - 400, 0 );
    // Context3.strokeStyle = "grey";; //선 색상
    // Context3.stroke();

    for (var i=0;i<=10;i++){
        Context3.beginPath();
        Context3.moveTo(theCanvas.clientWidth / 2  + cityEnd_x + i - 20, theCanvas.clientHeight / 4 - 40 + i*2 + cityEnd_y);
        Context3.lineTo(theCanvas.clientWidth - 200 + 200 * i, 0);
        Context3.strokeStyle = "grey";; //선 색상
        Context3.lineWidth = 2;
        Context3.stroke();
    }

    // //우중앙
    // Context3.beginPath();
    // Context3.moveTo(theCanvas.clientWidth / 2  + cityEnd_x + 15, theCanvas.clientHeight / 4 + cityEnd_y);
    // Context3.lineTo(theCanvas.clientWidth,  theCanvas.clientHeight / 4 - 50 +  Math.floor(Math.random() * 10));
    // Context3.strokeStyle = "grey";; //선 색상
    // Context3.stroke();

    //우측하단선
    // Context3.beginPath();
    // Context3.moveTo(theCanvas.clientWidth / 2  + cityEnd_x  + 30, theCanvas.clientHeight / 4  + 50 + cityEnd_y);   //타겟 시작 좌표
    // Context3.lineTo(theCanvas.clientWidth, theCanvas.clientHeight - 150);  //배경 선(타겟으로부터 화면우측하단끝)
    // Context3.strokeStyle = "grey";; //선 색상
    // Context3.stroke();

    for (var i=0;i<5;i++){
        Context3.beginPath();
        Context3.moveTo(theCanvas.clientWidth / 2  + cityEnd_x - 10, theCanvas.clientHeight / 4  + 50 + cityEnd_y);   //타겟 시작 좌표
        Context3.lineTo(theCanvas.clientWidth, theCanvas.clientHeight - i * 40 - theCanvas.clientHeight/10);  //배경 선(타겟으로부터 화면우측하단끝)
        Context3.strokeStyle = "grey"; //선 색상
        Context3.lineWidth = 2;
        Context3.stroke();
    }

    //루프를 많이 돌리수록 두께가 두꺼워지네
    //for (i=0;i<=100;i++){
		back_distance2 = back_distance2 + Pspeed*100;

		if (back_distance2 >= 1000){
				back_distance2 = 0;
        }

        // if (parseInt(gameTime/666) % 2 == 0){
        //     Context3.fillStyle = 'darkyellow'; // 채우기 색 지정
        // }else {
        //     Context3.fillStyle = 'skyblue'; // 채우기 색 지정
        // }

        //Context3.globalAlpha = "0.4"
        //Context3.strokeStyle = "balck";

        //메인원1
        //for(var i=0;i<=4;i++){
        for(var i=0;i<=15 - playerY/100;i++){


            // Context3.beginPath();
            // //Context3.arc(theCanvas.clientWidth / 2  + cityEnd_x - cityEnd_size/2   , theCanvas.clientHeight / 4 - 10 , back_distance2, 0, Math.PI * 2);
            // //Context3.arc(theCanvas.clientWidth / 2  + cityEnd_x - cityEnd_size/2   , theCanvas.clientHeight / 5   + cityEnd_y, 70 + back_distance   - cityEnd_size + cityEnd_x, 0, Math.PI * 2);
            // Context3.arc(theCanvas.clientWidth / 2  + cityEnd_x - cityEnd_size/2   , theCanvas.clientHeight / 5   + cityEnd_y, 70 + back_distance2, 0, Math.PI * 2);
            // Context3.stroke();

            // Context3.beginPath();
            // //Context3.arc(theCanvas.clientWidth / 2  + cityEnd_x - cityEnd_size/2   , theCanvas.clientHeight / 4 - 10 , back_distance2, 0, Math.PI * 2);
            // //Context3.arc(theCanvas.clientWidth / 2  + cityEnd_x - cityEnd_size/2   , theCanvas.clientHeight / 5 + 1 * i  + cityEnd_y, 55 + 5 * i + back_distance + Math.floor(Math.random() * 2) + 1 - cityEnd_size + cityEnd_x, 0, Math.PI * 2);
            // Context3.arc(theCanvas.clientWidth / 2  + cityEnd_x - cityEnd_size/2   , theCanvas.clientHeight / 5 + 1 * i  + cityEnd_y,  55 + 5 * i + back_distance2, 0, Math.PI * 2);
            // Context3.lineWidth = i;
            // //Context3.lineWidth = 2;
            // Context3.stroke();


            // //중앙상단에서 좌측하단 기둥
            // Context3.beginPath();
            // Context3.moveTo(theCanvas.clientWidth / 2  - cityEnd_size + cityEnd_x - 30 + ((theCanvas.clientWidth / 2  + cityEnd_x + 30) - (theCanvas.clientWidth / 2  - cityEnd_size + cityEnd_x - 30))/2 ,  theCanvas.clientHeight / 4 - 50 + cityEnd_y - i * 100);
            // Context3.lineTo(theCanvas.clientWidth / 2  + cityEnd_x - cityEnd_size/2   , theCanvas.clientHeight / 4 + 1 * i  + cityEnd_y, 55 + 5 * i + back_distance + Math.floor(Math.random() * 2) + 1, 0 , theCanvas.clientHeight / 4 - 50 + i*10 + cityEnd_y);
            // Context3.strokeStyle = "grey";; //선 색상
            // Context3.lineWidth = 2;
            // Context3.stroke();

            if(i%2==0){
                //중앙 기둥 시작 마디
                Context3.beginPath();
                Context3.arc(theCanvas.clientWidth / 2  - cityEnd_size + cityEnd_x + ((theCanvas.clientWidth / 2  + cityEnd_x + 30) - (theCanvas.clientWidth / 2  - cityEnd_size + cityEnd_x - 30))/2 + back_distance/10, theCanvas.clientHeight / 4 - 50  - back_distance, i*3, 0,Math.PI * 2);
                Context3.lineWidth = i - 2;
                Context3.stroke();

                //중앙 기둥 시작 마디
                Context3.beginPath();
                Context3.arc(theCanvas.clientWidth / 2  - cityEnd_size + cityEnd_x + ((theCanvas.clientWidth / 2  + cityEnd_x + 30) - (theCanvas.clientWidth / 2  - cityEnd_size + cityEnd_x - 30))/2 + back_distance/10, theCanvas.clientHeight / 4  - back_distance, i*2, 0,Math.PI * 1);
                Context3.lineWidth = i - 3;
                Context3.stroke();                
            }

            //중앙상단에서 좌측하단 기둥
            if (String(gameTime).substring(String(gameTime).length-4,String(gameTime).length-3) % 2 == 0){             
                Context3.beginPath();
                Context3.moveTo(theCanvas.clientWidth / 2  - cityEnd_size + cityEnd_x + ((theCanvas.clientWidth / 2  + cityEnd_x + 30) - (theCanvas.clientWidth / 2  - cityEnd_size + cityEnd_x - 30))/2 + back_distance/10, theCanvas.clientHeight / 4 - 50  - back_distance) ;
                Context3.lineTo(theCanvas.clientWidth / 2  + cityEnd_x - cityEnd_size/2 - 2*i - back_distance, theCanvas.clientHeight / 10 - i + back_distance/2 + cityEnd_y - i);
                Context3.strokeStyle = "grey";; //선 색상
                Context3.lineWidth = i;
                Context3.stroke();
            }


            //중앙상단에서 좌측하단 기둥
            if (String(gameTime).substring(String(gameTime).length-3,String(gameTime).length-2) % 2 == 0){              
                //좌측 기둥 끝 마디
                Context3.beginPath();
                Context3.arc(theCanvas.clientWidth / 2  + cityEnd_x - cityEnd_size/2 - 2*i - back_distance, theCanvas.clientHeight / 10 - i + back_distance/2 + cityEnd_y - i, i , 0,Math.PI * 2);
                //Context3.fillRect(theCanvas.clientWidth / 2  + cityEnd_x - cityEnd_size/2 - 40 - back_distance, theCanvas.clientHeight / 4 - 100 + back_distance/2 + cityEnd_y , 20 , 5);
                //Context3.fillRect(theCanvas.clientWidth / 2  + cityEnd_x - cityEnd_size/2 - 40 - back_distance, theCanvas.clientHeight / 4 - 100 + back_distance/2 + cityEnd_y , 5 , 20);
                Context3.lineWidth = 2;
                Context3.stroke();

                //좌측 기둥 끝 마디에서 하늘까지
                Context3.beginPath();
                Context3.moveTo(theCanvas.clientWidth / 2  + cityEnd_x - cityEnd_size/2 - 2*i - back_distance, theCanvas.clientHeight / 10 - i + back_distance/2 + cityEnd_y - i);
                Context3.lineTo(theCanvas.clientWidth / 2 - back_distance + cityEnd_x, theCanvas.clientHeight/12 - i  - cityEnd_y );
                Context3.strokeStyle = "grey";; //선 색상
                Context3.lineWidth = i/10;
                Context3.stroke();

            
                //좌측 기둥 끝 마디에서 땅까지
                Context3.beginPath();
                Context3.moveTo(theCanvas.clientWidth / 2  + cityEnd_x - cityEnd_size/2 - 2*i - back_distance, theCanvas.clientHeight / 10 - i + back_distance/2 + cityEnd_y - i);
                Context3.lineTo(theCanvas.clientWidth / 2  + cityEnd_x - cityEnd_size/2 - 2*i , theCanvas.clientHeight + i  + cityEnd_y + i);
                Context3.strokeStyle = "grey";; //선 색상
                Context3.lineWidth = i/10;
                Context3.stroke();
            }

            if (String(gameTime).substring(String(gameTime).length-4,String(gameTime).length-3) % 2 == 0){ 
                //중앙상단에서 우측하단 기둥
                Context3.beginPath();
                Context3.moveTo(theCanvas.clientWidth / 2  - cityEnd_size + cityEnd_x + ((theCanvas.clientWidth / 2  + cityEnd_x + 30) - (theCanvas.clientWidth / 2  - cityEnd_size + cityEnd_x - 30))/2 + back_distance/10, theCanvas.clientHeight / 4 - 50  - back_distance) ;
                Context3.lineTo(theCanvas.clientWidth / 2  + cityEnd_x - cityEnd_size/2 + 2*i + back_distance, theCanvas.clientHeight / 10 - i + back_distance/2 + cityEnd_y - i);
                Context3.strokeStyle = "grey";; //선 색상
                Context3.lineWidth = i;
                Context3.stroke();
            }

            //중앙상단에서 좌측하단 기둥
            if (String(gameTime).substring(String(gameTime).length-3,String(gameTime).length-2) % 2 == 0){      
                //우측 기둥 끝 마디
                Context3.beginPath();
                Context3.arc(theCanvas.clientWidth / 2  + cityEnd_x - cityEnd_size/2 + 2*i + back_distance, theCanvas.clientHeight / 10 - i + back_distance/2 + cityEnd_y - i, i , 0,Math.PI * 2);
                //Context3.fillRect(theCanvas.clientWidth / 2  + cityEnd_x - cityEnd_size/2 - 40 - back_distance, theCanvas.clientHeight / 4 - 100 + back_distance/2 + cityEnd_y , 20 , 5);
                //Context3.fillRect(theCanvas.clientWidth / 2  + cityEnd_x - cityEnd_size/2 - 40 - back_distance, theCanvas.clientHeight / 4 - 100 + back_distance/2 + cityEnd_y , 5 , 20);
                Context3.lineWidth = 2;
                Context3.stroke();

                //좌측 기둥 끝 마디에서 하늘까지
                Context3.beginPath();
                Context3.moveTo(theCanvas.clientWidth / 2  + cityEnd_x - cityEnd_size/2 + 2*i + back_distance, theCanvas.clientHeight / 10 - i + back_distance/2 + cityEnd_y - i*2);
                Context3.lineTo(theCanvas.clientWidth / 2  + back_distance + cityEnd_x, theCanvas.clientHeight/12 - i  - cityEnd_y );
                Context3.strokeStyle = "grey";; //선 색상
                Context3.lineWidth = i/10;
                Context3.stroke();
                
                //좌측 기둥 끝 마디에서 땅까지
                Context3.beginPath();
                Context3.moveTo(theCanvas.clientWidth / 2  + cityEnd_x - cityEnd_size/2 + 2*i + back_distance, theCanvas.clientHeight / 10 - i + back_distance/2 + cityEnd_y - i);
                Context3.lineTo(theCanvas.clientWidth / 2  + cityEnd_x + cityEnd_size/2 + 2*i , theCanvas.clientHeight + i  + cityEnd_y + i);
                Context3.strokeStyle = "grey";; //선 색상
                Context3.lineWidth = i/10;
                Context3.stroke();
            }

        }
        
        //메인원2
        //플레이어의 x,y좌표가 -200이하가 되면 에러가 발생되는 이상현상 해결.
        try {
            if (String(gameTime).substr(String(gameTime).length-3,1) <= 5){
                Context3.beginPath();
                Context3.arc(theCanvas.clientWidth / 2  + cityEnd_x - cityEnd_size/2   , theCanvas.clientHeight / 4 + 5 , 80 +  back_distance2 + cityEnd_y + Math.floor(Math.random() * 2) + 1, 0, Math.PI * 2);
                Context3.lineWidth = i - 2;
                Context3.stroke();
            } 
        } catch (error) {
            
        }

        // Context3.beginPath();
        // Context3.arc(theCanvas.clientWidth / 2  + cityEnd_x - cityEnd_size/2   , theCanvas.clientHeight / 4 + Math.floor(Math.random() * 1) + 1 ,85 + back_distance2 + cityEnd_y, 0, Math.PI * 2);
        // Context3.stroke();
    //}

    //코로니 배경 건물
    //for (var i = 0; i < 1; i++){

        //신기하게 아래 주석처리하면 안개 효과가 짙어지네..
        //삼각형(지붕 안개 효과)
        // Context3.beginPath();
        // Context3.moveTo(theCanvas.clientWidth / 2  + cityEnd_x - cityEnd_size/2   , theCanvas.clientHeight / 4 - 20 + cityEnd_y);
        // Context3.lineTo(360  , 0);
        // Context3.lineTo( theCanvas.clientWidth - 360 , 0);

        // if (parseInt(gameTime/1000) % 5 == 0){
        //      cityImage = city01Image;

        //      Context3.closePath();
        //      Context3.fillStyle="#40608E";
        //      Context3.globalAlpha = 0.1;
        //      Context3.fill();

        //  }else if (parseInt(gameTime/1000) % 5 == 1){
        //       cityImage = city02Image;

        //       Context3.closePath();
        //       Context3.fillStyle="#408E8C";
        //       Context3.globalAlpha = 0.12;
        //       Context3.fill();

        //  }else if (parseInt(gameTime/1000) % 5 == 2){
        //      cityImage = city02Image;

        //      Context3.closePath();
        //      Context3.fillStyle="#9EA46B";
        //      Context3.globalAlpha = 0.14;
        //      Context3.fill();

        //  }else if (parseInt(gameTime/1000) % 5 == 3){
        //       cityImage = city02Image;

        //       Context3.closePath();
        //       Context3.fillStyle="#091413";
        //       Context3.globalAlpha = 0.16;
        //       Context3.fill();

        //   }else {
        //      cityImage = city02Image;

        //      Context3.closePath();
        //      Context3.fillStyle="#8E9695";
        //      Context3.globalAlpha = 0.1;
        //      Context3.fill();

        //  } 


        // //삼각형(지면 안개 효과)
        //  Context3.beginPath();
        //  Context3.moveTo(theCanvas.clientWidth / 2  + cityEnd_x - cityEnd_size/2 , theCanvas.clientHeight / 4  + cityEnd_y);
        //  Context3.lineTo(-200 - cityEnd_x, theCanvas.clientHeight - theCanvas.clientHeight/30);
        //  Context3.lineWidth = 1;
        //  Context3.lineTo( theCanvas.clientWidth + 200 + cityEnd_x + cityEnd_y, theCanvas.clientHeight - theCanvas.clientHeight/50 + cityEnd_x + cityEnd_y);

        Context3.beginPath();
        Context3.moveTo(theCanvas.clientWidth / 2  + cityEnd_x - cityEnd_size/2 , theCanvas.clientHeight / 4  + cityEnd_y);
        Context3.lineTo(-1*playerY - cityEnd_x, theCanvas.clientHeight - theCanvas.clientHeight/30);
        Context3.lineWidth = 1;
        Context3.lineTo( theCanvas.clientWidth + playerY + cityEnd_x + cityEnd_y, theCanvas.clientHeight);    

        //console.log("t",parseInt(gameTime/200) % 3);

         if (parseInt(gameTime/666) % 3 == 0){
        //    // cityImage = city01Image;

            Context3.closePath();
            Context3.fillStyle="#40608E";
            Context3.globalAlpha = 0.5;
            Context3.fill();
        }else if (parseInt(gameTime/666) % 3 == 1){
            // cityImage = city02Image;

             Context3.closePath();
             Context3.fillStyle="#408E8C";
             Context3.globalAlpha = 0.3;
             Context3.fill();
        }else {
            // cityImage = city02Image;

             Context3.closePath();
             Context3.fillStyle="#40608E";
             Context3.globalAlpha = 0.4;
             Context3.fill();
        } 
    }   //(새 콜로니 천장을 못 쓰는 경우의 예전 선 그림 끝)

        //새 도시: 코드로 그리는 3D 파괴된 도시(예전 사진 조각 도시 대신)
        if (window.GDCity && theCanvas.clientWidth >= 1 && theCanvas.clientHeight >= 1){   //(안전) 화면 크기가 0인 순간엔 배경을 건너뜀 (오류로 멈추지 않게)
            var sceneDraw = (window.gdStageScenes && gdStageScenes[gdStage]) ? gdStageScenes[gdStage] : gdStage >= 6 && GDCity.drawWater ? GDCity.drawWater : gdStage >= 5 && GDCity.drawNature ? GDCity.drawNature : gdStage >= 4 && GDCity.drawTunnel ? GDCity.drawTunnel : gdStage >= 3 && GDCity.drawCore ? GDCity.drawCore : (gdStage >= 2 && GDCity.drawFactory ? GDCity.drawFactory : GDCity.draw);
            if (sceneDraw === GDCity.drawNature || sceneDraw === GDCity.drawTunnel || sceneDraw === GDCity.drawWater || sceneDraw.__buf){
                //(최적화) 스테이지 04 배경(숲·강·원통)은 그릴 것이 많아 화면이 끊겼음 -> 60% 크기 캔버스에 그린 뒤 화면 크기로 늘려 붙임
                // (기체·적·총알은 그대로 원래 해상도)
                var nW = theCanvas.clientWidth, nH = theCanvas.clientHeight, nb = window.__gdNatBuf || (window.__gdNatBuf = document.createElement('canvas'));
                //(자동 가볍게) 화면 갱신 간격을 재서 기기가 목표 속도를 못 따라가면(약 1.5초 평균이 15% 이상 늦음) 배경을 더 작게(45%)·덜 그리게 바꿈 (한 번 바뀌면 유지)
                var nq = window.__gdNatQ || (window.__gdNatQ = { last: 0, acc: 0, n: 0 }), nowT = performance.now();
                nq.warm = (nq.warm || 0) + 1;   //시작 직후 3초(로딩·첫 그림 준비로 원래 느림)는 재지 않음 -> 괜히 가벼운 모드로 바뀌지 않게
                if (nq.warm > 180 && nq.last && nowT - nq.last < 250){ nq.acc += nowT - nq.last; nq.n++; } nq.last = nowT;
                if (nq.n >= 80){ if (nq.acc / nq.n > (1000 / gameFrame) * 1.15) window.__gdNatLite = true; nq.acc = 0; nq.n = 0; }
                var nbs = window.__gdNatLite ? 0.45 : 0.6;
                var nbw = Math.max(2, Math.round(theCanvas.width * nbs)), nbh = Math.max(2, Math.round(theCanvas.height * nbs));
                if (nb.width !== nbw || nb.height !== nbh){ nb.width = nbw; nb.height = nbh; }
                var nbc = nb.getContext('2d'); nbc.setTransform(nbw / nW, 0, 0, nbh / nH, 0, 0);
                sceneDraw.call(GDCity, nbc, nW, nH, nW / 2 + cityEnd_x, nH / 4 + cityEnd_y, 0.05, gameTime, camRoll, camZoom);
                Context3.drawImage(nb, 0, 0, nW, nH);
            } else
            sceneDraw.call(GDCity, Context3, theCanvas.clientWidth, theCanvas.clientHeight, theCanvas.clientWidth / 2 + cityEnd_x, theCanvas.clientHeight / 4 + cityEnd_y, 0.05, gameTime, camRoll, camZoom);
            //전진감: 소실점에서 쏟아져 나오는 별빛 (앞으로 갈 때 더 빠르게)
            if (window.GDWarp) GDWarp.draw(Context3, theCanvas.clientWidth, theCanvas.clientHeight, theCanvas.clientWidth / 2 + cityEnd_x, theCanvas.clientHeight / 4 + cityEnd_y, (wayBefore == "U" || wayBefore == "LU" || wayBefore == "RU") ? 1.8 : 1);
        } else {
        var random01 = Math.floor(Math.random() * 2) + 1;
        var random02 = Math.floor(Math.random() * 5) + 1;
        var random03 = Math.floor(Math.random() * 10) + 1;
        var random04 = Math.floor(Math.random() * 15) + 1;
        var random05 = Math.floor(Math.random() * 20) + 1;
        var random06 = Math.floor(Math.random() * 30) + 1;  

        //지면 전체 맵
        // var cityImage1 = city01Image;
        // var cityImage2 = city02Image;
        // var cityImage3 = city03Image;
        // var cityImage4 = city04Image;
        // var cityImage5 = city05Image;
        // var cityImage6 = city06Image;
        // var cityImage7 = city07Image;
        // var cityImage8 = city08Image;
        // var cityImage9 = city09Image;

        //var tmp_str = String(parseInt(gameTime/10)); //분모가 작을수로 배경속도가 빨라진다.
        //console.log("cityEnd_y/100",10+parseInt(cityEnd_y/100));
        var tmp_str = String(parseInt(gameTime/(10+parseInt(cityEnd_y/100))));
        //var tmp_str = String(parseInt(gameTime/10));
        var tmp_num = tmp_str.substr(tmp_str.length-1);
        //console.log("tesT",str2);
         
        //시간에 따른 지면 맵 변경(1초마다 한단계씩 밀리도록 한다.)
        //if (gameTime > 5000){
        if (parseInt(gameTime/666) % 2 == 0){
            city01Image = city01Image_day;
            city02Image = city02Image_day;
            city03Image = city03Image_day;
            city04Image = city04Image_day;
            city05Image = city05Image_day;
            city06Image = city06Image_day;
            city07Image = city07Image_day;
            city08Image = city08Image_day;
            city09Image = city09Image_day;
            city10Image = city10Image_day;
        } 
        
        if(tmp_num == 0){
            cityImage1 = city09Image;
            cityImage2 = city01Image;
            cityImage3 = city02Image;
            cityImage4 = city03Image;
            cityImage5 = city04Image;
            cityImage6 = city05Image;
            cityImage7 = city06Image;
            cityImage8 = city07Image;
            cityImage9 = city08Image; 
        }

        if(tmp_num == 1){
            cityImage1 = city08Image;
            cityImage2 = city09Image;
            cityImage3 = city01Image;
            cityImage4 = city02Image;
            cityImage5 = city03Image;
            cityImage6 = city04Image;
            cityImage7 = city05Image;
            cityImage8 = city06Image;
            cityImage9 = city07Image; 
        }    
        
        if(tmp_num == 2){
            cityImage1 = city07Image;
            cityImage2 = city08Image;
            cityImage3 = city09Image;
            cityImage4 = city01Image;
            cityImage5 = city02Image;
            cityImage6 = city03Image;
            cityImage7 = city04Image;
            cityImage8 = city05Image;
            cityImage9 = city06Image; 
        }        

        if(tmp_num == 3){
            cityImage1 = city06Image;
            cityImage2 = city07Image;
            cityImage3 = city08Image;
            cityImage4 = city09Image;
            cityImage5 = city01Image;
            cityImage6 = city02Image;
            cityImage7 = city03Image;
            cityImage8 = city04Image;
            cityImage9 = city05Image; 
        }

        if(tmp_num == 4){
            cityImage1 = city05Image;
            cityImage2 = city06Image;
            cityImage3 = city07Image;
            cityImage4 = city08Image;
            cityImage5 = city09Image;
            cityImage6 = city01Image;
            cityImage7 = city02Image;
            cityImage8 = city03Image;
            cityImage9 = city04Image; 
        }        

        if(tmp_num == 5){
            cityImage1 = city04Image;
            cityImage2 = city05Image;
            cityImage3 = city06Image;
            cityImage4 = city07Image;
            cityImage5 = city08Image;
            cityImage6 = city09Image;
            cityImage7 = city01Image;
            cityImage8 = city02Image;
            cityImage9 = city03Image; 
        }

        if(tmp_num == 6){
            cityImage1 = city03Image;
            cityImage2 = city04Image;
            cityImage3 = city05Image;
            cityImage4 = city06Image;
            cityImage5 = city07Image;
            cityImage6 = city08Image;
            cityImage7 = city09Image;
            cityImage8 = city01Image;
            cityImage9 = city02Image; 
        }        

        if(tmp_num == 7){
            cityImage1 = city02Image;
            cityImage2 = city03Image;
            cityImage3 = city04Image;
            cityImage4 = city05Image;
            cityImage5 = city06Image;
            cityImage6 = city07Image;
            cityImage7 = city08Image;
            cityImage8 = city09Image;
            cityImage9 = city01Image; 
        }

        if(tmp_num == 8){
            cityImage1 = city01Image;
            cityImage2 = city02Image;
            cityImage3 = city03Image;
            cityImage4 = city04Image;
            cityImage5 = city05Image;
            cityImage6 = city06Image;
            cityImage7 = city07Image;
            cityImage8 = city08Image;
            cityImage9 = city09Image; 
        }  

        //주기적으로 건물 위치도 변경해준다. 
        if (parseInt(gameTime/200) % 2 == 0){
            city01Image = city11Image;
            city02Image = city12Image;
            city03Image = city13Image;
            city04Image = city14Image;
            city05Image = city15Image;
            city06Image = city16Image;
            city07Image = city17Image;
            city08Image = city18Image;
            city09Image = city19Image;
            city09Image = city20Image;
        }else {
 
            city01Image = city21Image;
            city02Image = city22Image;
            city03Image = city23Image;
            city04Image = city24Image;
            city05Image = city25Image;
            city06Image = city26Image;
            city07Image = city27Image;
            city08Image = city28Image;
            city09Image = city29Image;
            city09Image = city30Image;
        }
        
            // //지면 건물
            // //중심 마지막쪽은 플레이어의 좌표에따라 약간씩 변형된다.   
            // for (var j = 10/(parseInt(playerY/60)==0?1:parseInt(playerY/60)); j < 10; j){  
        
            //     //지면 땅
            //     Context3.globalAlpha = 0.6; 
            //     Context3.drawImage(eval("cityImage1"),theCanvas.clientWidth / 2  - parseInt(cityEnd_size/2) + cityEnd_x - j*2 + (100 - playerX/7)/10 + 5,  15 + theCanvas.clientHeight / 6  + j   + cityEnd_y, j*4 - (200 - playerX/7)/10,60* random01 + 100 );
                
            //     j = j + (2*random01);     //건물 상하 조밀도
            //     //j = j + 60;
            // }         

            // for (var j = 10 ; j < 100;j){  
        
            //     //지면 땅
            //     Context3.globalAlpha = 0.4; 
            //     Context3.drawImage(eval("cityImage2"),theCanvas.clientWidth / 2  - parseInt(cityEnd_size/2) + cityEnd_x - j*2,  20 + theCanvas.clientHeight / 5.2  + j  + cityEnd_y, random01 + j*4 ,10 * random02 + 80)
    
            //     //j = j + (6*random02);     //건물 상하 조밀도 
                
            //     j = j + 12;
            // }     
            
            // for (var j = 100 ; j < 200;j){  
        
            //     //지면 땅
            //     Context3.globalAlpha = 0.4 
            //     Context3.drawImage(eval("cityImage3"),theCanvas.clientWidth / 2  - parseInt(cityEnd_size/2) + cityEnd_x - j*2,  20 + theCanvas.clientHeight / 5.6  + j   + cityEnd_y, random01 + j*4 ,100)
    
            //     //j = j + (6*random03);     //건물 상하 조밀도
            //     j = j + 20;     //건물 상하 조밀도

            //     //지붕 건물 반사
            //     Context3.globalAlpha = 0.02; 
            //     Context3.drawImage(eval("cityImage3"),theCanvas.clientWidth / 2  - parseInt(cityEnd_size/2) + cityEnd_x - j*2 - 10,theCanvas.clientHeight / 10  - j - random05  + cityEnd_y,  random01 + j*3 ,10 * random03 + 80)
                        
            //     //지붕 땅 반사
            //     Context3.globalAlpha = 0.04; 
            //     Context3.drawImage(eval("cityImage3"),theCanvas.clientWidth / 2  - parseInt(cityEnd_size/2) + cityEnd_x - j*1.5 - 10,theCanvas.clientHeight / 10  - j - random05  + cityEnd_y,  random01 + j*3 ,100)

            // }       
            

            // for (var j = 200 ; j < 300;j){  
        
            //     //지면 땅
            //     Context3.globalAlpha = 0.6; 
            //     Context3.drawImage(eval("cityImage4"),theCanvas.clientWidth / 2  - parseInt(cityEnd_size/2) + cityEnd_x - j*2 - parseInt(ls_width/2 - playerX)/20,  20 + theCanvas.clientHeight / 6  + j + random01  + cityEnd_y,  random01 + j*4 - parseInt(ls_width/2 - playerX)/20 ,10 * random01 + 80)
    
            //     j = j + (20*random01);     //건물 상하 조밀도
              
            //     //지붕 건물 반사
            //     Context3.globalAlpha = 0.02; 
            //     Context3.drawImage(eval("cityImage4"),theCanvas.clientWidth / 2  - parseInt(cityEnd_size/2) + cityEnd_x - j*2 - 10,theCanvas.clientHeight / 10  - j - random01  + cityEnd_y,  random01 + j*3 + playerX/5 ,10 * random02 + 80)
                        
            //     //지붕 땅 반사
            //     Context3.globalAlpha = 0.04; 
            //     Context3.drawImage(eval("cityImage4"),theCanvas.clientWidth / 2  - parseInt(cityEnd_size/2) + cityEnd_x - j*1.5 - 10,theCanvas.clientHeight / 10  - j - random01  + cityEnd_y,  random01 + j*4 ,10 * random01 + 80)
                
            // }   
            
            // for (var j = 300 ; j < 400;j){  
        
            //     //지면 땅
            //     Context3.globalAlpha = 0.8; 
            //     Context3.drawImage(eval("cityImage5"),theCanvas.clientWidth / 2  - parseInt(cityEnd_size/2) + cityEnd_x - j*2 - parseInt(ls_width/2 - playerX)/18,  20 + theCanvas.clientHeight / 6  + j + random01  + cityEnd_y,   random01 + j*4 - parseInt(ls_width/2 - playerX)/18 ,10 * random01 + 100 - playerX/60)    

            //     //지붕 건물 반사
            //     Context3.globalAlpha = 0.01; 
            //     Context3.drawImage(eval("cityImage5"),theCanvas.clientWidth / 2  - parseInt(cityEnd_size/2) + cityEnd_x - j*2 - 10,theCanvas.clientHeight / 10  - j - random01  + cityEnd_y,  random01 + j*3 + playerX/5 ,10 * random02 + 80)
                        
            //     //지붕 땅 반사
            //     Context3.globalAlpha = 0.03; 
            //     Context3.drawImage(eval("cityImage5"),theCanvas.clientWidth / 2  - parseInt(cityEnd_size/2) + cityEnd_x - j*1.5 - 10,theCanvas.clientHeight / 10  - j - random01  + cityEnd_y,  random01 + j*4 ,10 * random01 + 80)
                
            //     //j = j + (10*random05);     //건물 상하 조밀도
            //     j = j + 20*random01;     //건물 상하 조밀도
            // }    
            
            // for (var j = 400 ; j < 600;j){  
        
            //     //지면 땅
            //     Context3.globalAlpha = 0.9; 
            //     Context3.drawImage(eval("cityImage6"),theCanvas.clientWidth / 2  - parseInt(cityEnd_size/2) + cityEnd_x - j*2 - parseInt(ls_width/2 - playerX)/12,  20 + theCanvas.clientHeight / 6  + j  + cityEnd_y ,  random01 + j*4  - parseInt(ls_width/2 - playerX)/12 ,150 )
    
            //     //지붕 건물 반사
            //     Context3.globalAlpha = 0.01; 
            //     Context3.drawImage(eval("cityImage6"),theCanvas.clientWidth / 2  - parseInt(cityEnd_size/2) + cityEnd_x - j*2 - 10,theCanvas.clientHeight / 10  - j - random01  + cityEnd_y,  random01 + j*3 + playerX/5 ,10 * random02 + 80)
                        
            //     //지붕 땅 반사
            //     Context3.globalAlpha = 0.02; 
            //     Context3.drawImage(eval("cityImage6"),theCanvas.clientWidth / 2  - parseInt(cityEnd_size/2) + cityEnd_x - j*1.5 - 10,theCanvas.clientHeight / 10  - j - random01  + cityEnd_y,  random01 + j*4 ,10 * random01 + 80)
                                
            //     j = j + 30*random01;     //건물 상하 조밀도 
            //     //j = j + 40*random01;     //건물 상하 조밀도

            // }  

            // for (var j = 600 ; j < 800;j){  
        
            //     //지면 땅
            //     Context3.globalAlpha = 0.7; 
            //     Context3.drawImage(eval("cityImage7"),theCanvas.clientWidth / 2  - parseInt(cityEnd_size/2) + cityEnd_x - j*2,  20 + theCanvas.clientHeight / 6  + j   + cityEnd_y , j*4 ,180 )
    
            //     //지붕 건물 반사
            //     Context3.globalAlpha = 0.01; 
            //     Context3.drawImage(eval("cityImage7"),theCanvas.clientWidth / 2  - parseInt(cityEnd_size/2) + cityEnd_x - j*2 - 10,theCanvas.clientHeight / 10  - j - random01  + cityEnd_y,  random01 + j*3 + playerX/5 ,10 * random02 + 80)
                        
            //     //지붕 땅 반사
            //     Context3.globalAlpha = 0.01; 
            //     Context3.drawImage(eval("cityImage7"),theCanvas.clientWidth / 2  - parseInt(cityEnd_size/2) + cityEnd_x - j*1.5 - 10,theCanvas.clientHeight / 10  - j - random01  + cityEnd_y,  random01 + j*4 ,10 * random01 + 80)
                                
            //     j = j + 35*random03;     //건물 상하 조밀도 
            //     //j = j + 40*random01;     //건물 상하 조밀도

            // }  

            
            // for (var j = 800 ; j < 1000;j){  
        
            //     //지면 땅
            //     Context3.globalAlpha = 0.8; 
            //     Context3.drawImage(eval("cityImage8"),theCanvas.clientWidth / 2  - parseInt(cityEnd_size/2) + cityEnd_x - j*2,  20 + theCanvas.clientHeight / 8  + j + cityEnd_y ,  j*4 ,200 )
    
            //     j = j + 40*random02;     //건물 상하 조밀도 
            //     //j = j + 40*random01;     //건물 상하 조밀도

 
            // }  


            // for (var j = 1000 ; j < 1200;j){  
        
            //     //지면 땅
            //     Context3.globalAlpha = 0.9; 
            //     Context3.drawImage(eval("cityImage9"),theCanvas.clientWidth / 2  - parseInt(cityEnd_size/2) + cityEnd_x - j*2,  20 + theCanvas.clientHeight / 8  + j + cityEnd_y ,  j*4 ,300 )
    
            //     j = j + 45*random01;     //건물 상하 조밀도 
            //     //j = j + 40*random01;     //건물 상하 조밀도

 
            // }  

            //지면 건물
            //중심 마지막쪽은 플레이어의 좌표에따라 약간씩 변형된다.   
            for (var j = 10/(parseInt(playerY/60)==0?1:parseInt(playerY/60)); j < 2; j){  
        
                //지면 땅
                Context3.globalAlpha = 0.5; 
                Context3.drawImage(eval("cityImage1"),theCanvas.clientWidth / 2  - parseInt(cityEnd_size/2) + cityEnd_x - j*2,  30 + theCanvas.clientHeight / 6  + j   + cityEnd_y, j*4,60* random01 + 100 );
                
                j = j + (2*random01);     //건물 상하 조밀도
                //j = j + 60;

 
                //지붕 건물 반사
                Context3.globalAlpha = 0.02; 
                Context3.drawImage(eval("cityImage1"),theCanvas.clientWidth / 2  - parseInt(cityEnd_size/2) + cityEnd_x - j*2 - 10,theCanvas.clientHeight / 10  - j - random01  + cityEnd_y,  random01 + j*3 ,10 * random02 + 80)
                        
                //지붕 땅 반사
                Context3.globalAlpha = 0.03; 
                Context3.drawImage(eval("cityImage1"),theCanvas.clientWidth / 2  - parseInt(cityEnd_size/2) + cityEnd_x - j*1.5 - 10,theCanvas.clientHeight / 10  - j - random01  + cityEnd_y,  random01 + j*4 ,10 * random01 + 80)
            
            }    

            for (var j = 20 ; j < 60;j){  
        
                //지면 땅
                Context3.globalAlpha = 0.6; 
                Context3.drawImage(eval("cityImage2"),theCanvas.clientWidth / 2  - parseInt(cityEnd_size/2) + cityEnd_x - j*2,  20 + theCanvas.clientHeight / 5.2  + j  + cityEnd_y, random01 + j*4 ,random02 + j + 10)
    
                //j = j + (6*random02);     //건물 상하 조밀도 
                
                j = j + 12;

                //지붕 건물 반사
                Context3.globalAlpha = 0.01; 
                Context3.drawImage(eval("cityImage2"),theCanvas.clientWidth / 2  - parseInt(cityEnd_size/2) + cityEnd_x - j*2 - 10,theCanvas.clientHeight / 10  - j - random01  + cityEnd_y,  random01 + j*3 ,10 * random02 + 80)
                        
                //지붕 땅 반사
                Context3.globalAlpha = 0.02; 
                Context3.drawImage(eval("cityImage2"),theCanvas.clientWidth / 2  - parseInt(cityEnd_size/2) + cityEnd_x - j*1.5 - 10,theCanvas.clientHeight / 10  - j - random01  + cityEnd_y,  random01 + j*4 ,10 * random01 + 80)                
            }     
        
            for (var j = 40 ; j < 42;j){  
        
                //지면 땅
                Context3.globalAlpha = 0.6; 
                Context3.drawImage(eval("cityImage3"),theCanvas.clientWidth / 2  - parseInt(cityEnd_size/2) + cityEnd_x - j*3,  20 + theCanvas.clientHeight / 4.4  + j  + cityEnd_y, random01 + j*6 ,40)
    
                //j = j + (6*random02);     //건물 상하 조밀도 
                
                j = j + 16;

                //지붕 건물 반사
                Context3.globalAlpha = 0.01*3; 
                Context3.drawImage(eval("cityImage3"),theCanvas.clientWidth / 2  - parseInt(cityEnd_size/2) + cityEnd_x - j*2 - 10,theCanvas.clientHeight / 10  - j - random01  + cityEnd_y,  random01 + j*3 ,10 * random02 + 80)
                        
                //지붕 땅 반사
                Context3.globalAlpha = 0.02*3; 
                Context3.drawImage(eval("cityImage3"),theCanvas.clientWidth / 2  - parseInt(cityEnd_size/2) + cityEnd_x - j*1.5 - 10,theCanvas.clientHeight / 10  - j - random01  + cityEnd_y,  random01 + j*4 ,10 * random01 + 80)                
            }   

            for (var j = 100 ; j < 102;j){  
        
                //지면 땅
                Context3.globalAlpha = 0.6; 
                Context3.drawImage(eval("cityImage4"),theCanvas.clientWidth / 2  - parseInt(cityEnd_size/2) + cityEnd_x - j*1.6 - parseInt(ls_width/2)/28,  20 + theCanvas.clientHeight / 6  + j + random01  + cityEnd_y,  random01 + j*4 - parseInt(ls_width/2)/10 + 10,1 * random01 + 30)
    
                j = j + (10*random01);     //건물 상하 조밀도 
 
                //지붕 건물 반사
                Context3.globalAlpha = 0.01*3; 
                Context3.drawImage(eval("cityImage4"),theCanvas.clientWidth / 2  - parseInt(cityEnd_size/2) + cityEnd_x - j*2 - 10,theCanvas.clientHeight / 10  - j - random01  + cityEnd_y,  random01 + j*3,10 * random02 + 80)
                        
                //지붕 땅 반사
                Context3.globalAlpha = 0.02*3; 
                Context3.drawImage(eval("cityImage4"),theCanvas.clientWidth / 2  - parseInt(cityEnd_size/2) + cityEnd_x - j*1.5 - 10,theCanvas.clientHeight / 10  - j - random01  + cityEnd_y,  random01 + j*4 ,10 * random01 + 80)
                
            }   
  
            for (var j = 120 ; j < 122;j){  
        
                //지면 땅
                Context3.globalAlpha = 0.7; 
                Context3.drawImage(eval("cityImage5"),theCanvas.clientWidth / 2  - parseInt(cityEnd_size/2) + cityEnd_x - j*2 - parseInt(ls_width/2)/30,  20 + theCanvas.clientHeight / 6  + j + random01  + cityEnd_y,  random01 + j*4 - parseInt(ls_width/2)/26 ,4 * random01 + 34)
    
                j = j + (20*random01);     //건물 상하 조밀도 
 
                //지붕 건물 반사
                Context3.globalAlpha = 0.01*3; 
                Context3.drawImage(eval("cityImage5"),theCanvas.clientWidth / 2  - parseInt(cityEnd_size/2) + cityEnd_x - j*2 - 10,theCanvas.clientHeight / 10  - j - random01  + cityEnd_y,  random01 + j*3,10 * random02 + 80)
                        
                //지붕 땅 반사
                Context3.globalAlpha = 0.02*3; 
                Context3.drawImage(eval("cityImage5"),theCanvas.clientWidth / 2  - parseInt(cityEnd_size/2) + cityEnd_x - j*1.5 - 10,theCanvas.clientHeight / 10  - j - random01  + cityEnd_y,  random01 + j*4 ,10 * random01 + 80)

            }    

            for (var j = 154 ; j < 156;j){  
        
                //지면 땅
                Context3.globalAlpha = 0.8; 
                Context3.drawImage(eval("cityImage5"),theCanvas.clientWidth / 2  - parseInt(cityEnd_size/2) + cityEnd_x - j*2 - parseInt(ls_width/2)/30,  20 + theCanvas.clientHeight / 6  + j + random01  + cityEnd_y,  random01 + j*4 - parseInt(ls_width/2)/50 ,4 * random01 + 36)
    
                j = j + (20*random01);     //건물 상하 조밀도 

                //지붕 건물 반사
                Context3.globalAlpha = 0.01*2; 
                Context3.drawImage(eval("cityImage5"),theCanvas.clientWidth / 2  - parseInt(cityEnd_size/2) + cityEnd_x - j*2 - 10,theCanvas.clientHeight / 10  - j - random01  + cityEnd_y,  random01 + j*3,10 * random02 + 80)
                        
                //지붕 땅 반사
                Context3.globalAlpha = 0.02*2; 
                Context3.drawImage(eval("cityImage5"),theCanvas.clientWidth / 2  - parseInt(cityEnd_size/2) + cityEnd_x - j*1.5 - 10,theCanvas.clientHeight / 10  - j - random01  + cityEnd_y,  random01 + j*4 ,10 * random01 + 80)                
            }   

            for (var j = 190 ; j < 192;j){  
        
                //지면 땅
                Context3.globalAlpha = 0.9; 
                Context3.drawImage(eval("cityImage6"),theCanvas.clientWidth / 2  - parseInt(cityEnd_size/2) + cityEnd_x - j*2 - parseInt(ls_width/2)/20,  20 + theCanvas.clientHeight / 6  + j + random01  + cityEnd_y,  random01 + j*4 - parseInt(ls_width/2)/80 ,5 * random01 + 80)
    
                j = j + (20*random01);     //건물 상하 조밀도
              
                //지붕 건물 반사
                Context3.globalAlpha = 0.02*2; 
                Context3.drawImage(eval("cityImage6"),theCanvas.clientWidth / 2  - parseInt(cityEnd_size/2) + cityEnd_x - j*2 - 10,theCanvas.clientHeight / 10  - j - random01  + cityEnd_y,  random01 + j*3 ,10 * random02 + 80)
                        
                //지붕 땅 반사
                Context3.globalAlpha = 0.04*2; 
                Context3.drawImage(eval("cityImage6"),theCanvas.clientWidth / 2  - parseInt(cityEnd_size/2) + cityEnd_x - j*1.5 - 10,theCanvas.clientHeight / 10  - j - random01  + cityEnd_y,  random01 + j*4 ,10 * random01 + 80)
            }   
            
            for (var j = 240 ; j < 242;j){  
        
                //지면 땅
                Context3.globalAlpha = 0.8; 
                Context3.drawImage(eval("cityImage7"),theCanvas.clientWidth / 2  - parseInt(cityEnd_size/2) + cityEnd_x - j*2 - parseInt(ls_width/2)/18,  20 + theCanvas.clientHeight / 6  + j + random01  + cityEnd_y,   random01 + j*4 - parseInt(ls_width/2)/18 ,6 * random01 + 80)    

                //지붕 건물 반사
                Context3.globalAlpha = 0.01*2; 
                Context3.drawImage(eval("cityImage7"),theCanvas.clientWidth / 2  - parseInt(cityEnd_size/2) + cityEnd_x - j*2 - 10,theCanvas.clientHeight / 10  - j - random01  + cityEnd_y,  random01 + j*3 ,10 * random02 + 80)
                        
                //지붕 땅 반사
                Context3.globalAlpha = 0.03*2; 
                Context3.drawImage(eval("cityImage7"),theCanvas.clientWidth / 2  - parseInt(cityEnd_size/2) + cityEnd_x - j*1.5 - 10,theCanvas.clientHeight / 10  - j - random01  + cityEnd_y,  random01 + j*4 ,10 * random01 + 80)
                
                //j = j + (10*random05);     //건물 상하 조밀도
                j = j + 20*random01;     //건물 상하 조밀도
            }    

            for (var j = 300 ; j < 302;j){  
        
                //지면 땅
                Context3.globalAlpha = 0.8; 
                Context3.drawImage(eval("cityImage7"),theCanvas.clientWidth / 2  - parseInt(cityEnd_size/2) + cityEnd_x - j*2 - parseInt(ls_width/2)/18,  20 + theCanvas.clientHeight / 6  + j + random01  + cityEnd_y,   random01 + j*4 - parseInt(ls_width/2)/18 ,6 * random01 + 86)    

                //지붕 건물 반사
                Context3.globalAlpha = 0.01*2; 
                Context3.drawImage(eval("cityImage7"),theCanvas.clientWidth / 2  - parseInt(cityEnd_size/2) + cityEnd_x - j*2 - 10,theCanvas.clientHeight / 10  - j - random01  + cityEnd_y,  random01 + j*3 ,10 * random02 + 80)
                        
                //지붕 땅 반사
                Context3.globalAlpha = 0.03*2; 
                Context3.drawImage(eval("cityImage7"),theCanvas.clientWidth / 2  - parseInt(cityEnd_size/2) + cityEnd_x - j*1.5 - 10,theCanvas.clientHeight / 10  - j - random01  + cityEnd_y,  random01 + j*4 ,10 * random01 + 80)
                
                //j = j + (10*random05);     //건물 상하 조밀도
                j = j + 20*random01;     //건물 상하 조밀도
            }    
            
            for (var j = 340 ; j < 344;j){  
        
                //지면 땅
                Context3.globalAlpha = 0.9; 
                Context3.drawImage(eval("cityImage8"),theCanvas.clientWidth / 2  - parseInt(cityEnd_size/2) + cityEnd_x - j*2 - parseInt(ls_width/2)/12,  20 + theCanvas.clientHeight / 6  + j  + cityEnd_y ,  random01 + j*4  - parseInt(ls_width/2)/12 ,100 );

                //지붕 건물 반사
                Context3.globalAlpha = 0.01*2; 
                Context3.drawImage(eval("cityImage8"),theCanvas.clientWidth / 2  - parseInt(cityEnd_size/2) + cityEnd_x - j*2 - 10,theCanvas.clientHeight / 10  - j - random01  + cityEnd_y,  random01 + j*3 ,10 * random02 + 80)
                        
                //지붕 땅 반사
                Context3.globalAlpha = 0.02*2; 
                Context3.drawImage(eval("cityImage8"),theCanvas.clientWidth / 2  - parseInt(cityEnd_size/2) + cityEnd_x - j*1.5 - 10,theCanvas.clientHeight / 10  - j - random01  + cityEnd_y,  random01 + j*4 ,10 * random01 + 80)
                                
                j = j + 30*random01;     //건물 상하 조밀도 
                //j = j + 40*random01;     //건물 상하 조밀도

            }  

            for (var j = 400 ; j < 410;j){  
        
                //지면 땅
                Context3.globalAlpha = 0.9; 
                Context3.drawImage(eval("cityImage8"),theCanvas.clientWidth / 2  - parseInt(cityEnd_size/2) + cityEnd_x - j*2 - parseInt(ls_width/2)/12,  20 + theCanvas.clientHeight / 6  + j  + cityEnd_y ,  random01 + j*4  - parseInt(ls_width/2)/12 ,80 );

                //지붕 건물 반사
                Context3.globalAlpha = 0.01; 
                Context3.drawImage(eval("cityImage8"),theCanvas.clientWidth / 2  - parseInt(cityEnd_size/2) + cityEnd_x - j*2 - 10,theCanvas.clientHeight / 10  - j - random01  + cityEnd_y,  random01 + j*3 ,10 * random02 + 80)
                        
                //지붕 땅 반사
                Context3.globalAlpha = 0.02; 
                Context3.drawImage(eval("cityImage8"),theCanvas.clientWidth / 2  - parseInt(cityEnd_size/2) + cityEnd_x - j*1.5 - 10,theCanvas.clientHeight / 10  - j - random01  + cityEnd_y,  random01 + j*4 ,10 * random01 + 80)
                                
                j = j + 30*random01;     //건물 상하 조밀도 
                //j = j + 40*random01;     //건물 상하 조밀도

            }              

            for (var j = 450 ; j < 476;j){  
        
                //지면 땅
                Context3.globalAlpha = 0.7; 
                Context3.drawImage(eval("cityImage8"),theCanvas.clientWidth / 2  - parseInt(cityEnd_size/2) + cityEnd_x - j*2,  20 + theCanvas.clientHeight / 6  + j   + cityEnd_y , j*4 ,160 )
    
                //지붕 건물 반사
                Context3.globalAlpha = 0.01; 
                Context3.drawImage(eval("cityImage8"),theCanvas.clientWidth / 2  - parseInt(cityEnd_size/2) + cityEnd_x - j*2 - 10,theCanvas.clientHeight / 10  - j - random01  + cityEnd_y,  random01 + j*3 ,10 * random02 + 80)
                        
                //지붕 땅 반사
                Context3.globalAlpha = 0.02; 
                Context3.drawImage(eval("cityImage8"),theCanvas.clientWidth / 2  - parseInt(cityEnd_size/2) + cityEnd_x - j*1.5 - 10,theCanvas.clientHeight / 10  - j - random01  + cityEnd_y,  random01 + j*4 ,10 * random01 + 80)
                                
                j = j + 35*random03;     //건물 상하 조밀도 
                //j = j + 40*random01;     //건물 상하 조밀도

            }  
            
            for (var j = 600 ; j < 608;j){  
        
                //지면 땅
                Context3.globalAlpha = 0.8; 
                Context3.drawImage(eval("cityImage9"),theCanvas.clientWidth / 2  - parseInt(cityEnd_size/2) + cityEnd_x - j*2,  20 + theCanvas.clientHeight / 8  + j + cityEnd_y ,  j*4 ,200 )
    
                j = j + 40*random02;     //건물 상하 조밀도 
                //j = j + 40*random01;     //건물 상하 조밀도
                //지붕 건물 반사
                Context3.globalAlpha = 0.01; 
                Context3.drawImage(eval("cityImage9"),theCanvas.clientWidth / 2  - parseInt(cityEnd_size/2) + cityEnd_x - j*2 - 10,theCanvas.clientHeight / 10  - j - random01  + cityEnd_y,  random01 + j*3 ,10 * random02 + 80)
                        
                //지붕 땅 반사
                Context3.globalAlpha = 0.02; 
                Context3.drawImage(eval("cityImage9"),theCanvas.clientWidth / 2  - parseInt(cityEnd_size/2) + cityEnd_x - j*1.5 - 10,theCanvas.clientHeight / 10  - j - random01  + cityEnd_y,  random01 + j*4 ,10 * random01 + 80)
            }  

            for (var j = 800 ; j < 808;j){  
        
                //지면 땅
                Context3.globalAlpha = 0.9; 
                Context3.drawImage(eval("cityImage9"),theCanvas.clientWidth / 2  - parseInt(cityEnd_size/2) + cityEnd_x - j*2,  20 + theCanvas.clientHeight / 8  + j + cityEnd_y ,  j*4 ,300 )
    
                j = j + 45*random01;     //건물 상하 조밀도 
                //j = j + 40*random01;     //건물 상하 조밀도
                //지붕 건물 반사
                Context3.globalAlpha = 0.01; 
                Context3.drawImage(eval("cityImage9"),theCanvas.clientWidth / 2  - parseInt(cityEnd_size/2) + cityEnd_x - j*2 - 10,theCanvas.clientHeight / 10  - j - random01  + cityEnd_y,  random01 + j*3  ,10 * random02 + 80)
                        
                //지붕 땅 반사
                Context3.globalAlpha = 0.02; 
                Context3.drawImage(eval("cityImage9"),theCanvas.clientWidth / 2  - parseInt(cityEnd_size/2) + cityEnd_x - j*1.5 - 10,theCanvas.clientHeight / 10  - j - random01  + cityEnd_y,  random01 + j*4 ,10 * random01 + 80)
 
            }  

            for (var j = 1000 ; j < 1010;j){  
        
                //지면 땅
                Context3.globalAlpha = 0.9; 
                Context3.drawImage(eval("cityImage9"),theCanvas.clientWidth / 2  - parseInt(cityEnd_size/2) + cityEnd_x - j*2,  20 + theCanvas.clientHeight / 8  + j + cityEnd_y ,  j*4 ,300 )
    
                j = j + 45*random01;     //건물 상하 조밀도 
                //j = j + 40*random01;     //건물 상하 조밀도

 
            }              

            for (var j = 1300 ; j < 1302;j){  
        
                //지면 땅
                Context3.globalAlpha = 0.9; 
                Context3.drawImage(eval("cityImage9"),theCanvas.clientWidth / 2  - parseInt(cityEnd_size/2) + cityEnd_x - j*2,  20 + theCanvas.clientHeight / 8  + j + cityEnd_y ,  j*4 ,300 )
    
                j = j + 45*random01;     //건물 상하 조밀도 
                //j = j + 40*random01;     //건물 상하 조밀도

 
            }   
        }   //(새 도시를 못 쓰는 경우의 예전 도시 끝)

    //보스가 파괴되고 나면 플레이어 뒤(아래)에서 아군 전함이 솟아올라 도로 끝으로 날아감
    warshipUpdate();
            
    //투명도 원상태로
    Context3.fillStyle = '#ffffff';
    Context3.globalAlpha = 0.8;
    Context3.strokeStyle = "ffffff";  
    
}

//////////////////아군 전함: 보스를 쓰러뜨리면 플레이어 뒤(화면 아래)에서 솟아올라 도로 끝(소실점)으로 날아감
//뒤에서 비스듬히 내려다본 모습: 넓은 선미(엔진 6기, 푸른 분사) + 갑판 + 함교 + 양 날개, 깜빡이는 항법등
var warship = null, warshipDone = {};
function warshipStart(key){
    if (warshipDone[key]) return;
    warshipDone[key] = true;
    warship = { t: 0 };
    try { appear_sound.currentTime = 0; appear_sound.play(); } catch (e) {}
}
function drawWarship(c, x, y, s, roll, t, alpha, foe){
    c.save();
    c.globalAlpha = alpha;
    c.translate(x, y); c.rotate(roll); c.scale(s, s);
    //선체 아래 그림자 같은 어두운 빛 (도로 위로 떠 있는 느낌)
    var sh = c.createRadialGradient(0, 0.32, 0, 0, 0.32, 0.6);
    sh.addColorStop(0, 'rgba(0,0,0,0.35)'); sh.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = sh; c.fillRect(-0.7, 0, 1.4, 0.7);
    //양 날개(엔진 포드 받침)
    c.fillStyle = '#2a313d';
    [-1, 1].forEach(function(k){
        c.beginPath(); c.moveTo(k * 0.36, -0.02); c.lineTo(k * 0.66, 0.08); c.lineTo(k * 0.64, 0.17); c.lineTo(k * 0.34, 0.15); c.closePath(); c.fill();
        c.strokeStyle = 'rgba(140,170,210,0.35)'; c.lineWidth = 0.004; c.stroke();
    });
    //갑판(멀수록 좁아지는 사다리꼴 선체)
    var dg = c.createLinearGradient(0, -0.72, 0, 0.06);
    dg.addColorStop(0, '#1b2029'); dg.addColorStop(0.6, '#3a4352'); dg.addColorStop(1, '#4b5566');
    c.fillStyle = dg;
    c.beginPath();
    c.moveTo(-0.44, 0.05); c.lineTo(0.44, 0.05); c.lineTo(0.24, -0.46); c.lineTo(0.07, -0.72); c.lineTo(-0.07, -0.72); c.lineTo(-0.24, -0.46); c.closePath();
    c.fill();
    c.strokeStyle = 'rgba(160,190,230,0.45)'; c.lineWidth = 0.005; c.stroke();
    //갑판 장갑판 줄무늬 + 가운데 척추
    c.strokeStyle = 'rgba(10,14,20,0.55)'; c.lineWidth = 0.004;
    for (var i = 1; i < 7; i++){
        var yy = 0.05 - i * 0.11, ww = 0.44 - (0.44 - 0.07) * (i * 0.11 / 0.77);
        c.beginPath(); c.moveTo(-ww, yy); c.lineTo(ww, yy); c.stroke();
    }
    c.fillStyle = '#566275';
    c.beginPath(); c.moveTo(-0.05, 0.04); c.lineTo(0.05, 0.04); c.lineTo(0.025, -0.68); c.lineTo(-0.025, -0.68); c.closePath(); c.fill();
    //선체 가장자리 창문 불빛 줄 (멀수록 좁게)
    c.fillStyle = 'rgba(255,214,150,0.85)';
    for (var r = 0; r < 14; r++){
        var v = r / 14, ry = 0.03 - v * 0.7, rw = 0.42 - (0.42 - 0.08) * v;
        if ((r * 7 + Math.floor(t / 40)) % 5 == 0) continue;   //몇 개는 꺼져 있음
        c.fillRect(-rw + 0.012, ry, 0.014 * (1 - v * 0.6), 0.008); c.fillRect(rw - 0.026, ry, 0.014 * (1 - v * 0.6), 0.008);
    }
    //갑판 위 포탑 4기
    [[-0.2, -0.12], [0.2, -0.12], [-0.12, -0.38], [0.12, -0.38]].forEach(function(p){
        var pr = 0.035 * (1 - (-p[1]) * 0.6);
        c.fillStyle = '#6b778b'; c.beginPath(); c.arc(p[0], p[1], pr, 0, Math.PI * 2); c.fill();
        c.strokeStyle = '#9aa6ba'; c.lineWidth = 0.006; c.beginPath(); c.moveTo(p[0], p[1]); c.lineTo(p[0] + Math.sin(t * 0.01 + p[0] * 9) * 0.02, p[1] - pr * 2.2); c.stroke();
    });
    //갑판 유도등(앞쪽으로 흐르는 빛)
    c.globalCompositeOperation = 'lighter';
    for (var g = 0; g < 8; g++){
        var u = ((t * 0.02 + g / 8) % 1), gy = 0.02 - u * 0.7, gw = 0.4 - 0.33 * u;
        c.fillStyle = (foe ? 'rgba(255,80,70,' : 'rgba(120,200,255,') + (0.7 * (1 - u)) + ')';
        c.fillRect(-gw * 0.6, gy, 0.012, 0.008); c.fillRect(gw * 0.6 - 0.012, gy, 0.012, 0.008);
    }
    c.globalCompositeOperation = 'source-over';
    //함교(뒤쪽 가운데 탑) + 불 켜진 창
    c.fillStyle = '#5d6a7e';
    c.beginPath(); c.moveTo(-0.1, -0.02); c.lineTo(0.1, -0.02); c.lineTo(0.07, -0.2); c.lineTo(-0.07, -0.2); c.closePath(); c.fill();
    c.fillStyle = '#7b889c'; c.fillRect(-0.06, -0.26, 0.12, 0.07);
    c.fillStyle = 'rgba(255,220,150,0.9)';
    for (var w = 0; w < 5; w++) c.fillRect(-0.05 + w * 0.022, -0.235, 0.012, 0.012);
    c.fillStyle = 'rgba(150,220,255,0.8)'; c.fillRect(-0.08, -0.06, 0.16, 0.012);
    c.strokeStyle = '#8f9bb0'; c.lineWidth = 0.004;
    c.beginPath(); c.moveTo(0, -0.26); c.lineTo(0, -0.36); c.stroke();   //안테나
    //선미(우리 쪽을 보는 뒷면) + 엔진 6기
    var sg = c.createLinearGradient(0, 0.05, 0, 0.22);
    sg.addColorStop(0, '#323a48'); sg.addColorStop(1, '#151a22');
    c.fillStyle = sg;
    c.beginPath(); c.moveTo(-0.44, 0.05); c.lineTo(0.44, 0.05); c.lineTo(0.4, 0.21); c.lineTo(-0.4, 0.21); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(160,190,230,0.4)'; c.lineWidth = 0.004; c.stroke();
    c.fillStyle = 'rgba(200,40,50,0.85)'; c.fillRect(-0.42, 0.055, 0.84, 0.012);   //선미 붉은 띠
    var EN = [[-0.32, 0.13, 0.045], [-0.19, 0.135, 0.055], [-0.065, 0.14, 0.06], [0.065, 0.14, 0.06], [0.19, 0.135, 0.055], [0.32, 0.13, 0.045], [-0.56, 0.13, 0.035], [0.56, 0.13, 0.035]];
    //(세련되게) 엔진: 금속 테두리가 있는 노즐 + 안쪽 냉각 날개 + 겹겹의 빛 고리 + 바깥/안쪽 두 겹 분사(안쪽은 하얗고 짧게)
    var EC = foe ? { hot: '255,150,80', mid: '255,90,40', far: '255,40,20', core: '255,235,210' } : { hot: '140,205,255', mid: '90,170,255', far: '40,80,255', core: '225,245,255' };
    for (var e = 0; e < EN.length; e++){
        var ex = EN[e][0], ey = EN[e][1], er0 = EN[e][2], fk = 0.94 + Math.random() * 0.12, er = er0 * fk;
        //노즐 몸체 (금속 링, 위쪽은 밝고 아래는 어둡게)
        c.globalCompositeOperation = 'source-over';
        var rg = c.createLinearGradient(ex, ey - er0 * 1.4, ex, ey + er0 * 1.2);
        rg.addColorStop(0, '#8d97a8'); rg.addColorStop(0.5, '#454d5b'); rg.addColorStop(1, '#1c2028');
        c.fillStyle = rg; c.beginPath(); c.ellipse(ex, ey, er0 * 1.38, er0 * 1.08, 0, 0, Math.PI * 2); c.fill();
        c.strokeStyle = 'rgba(200,215,235,0.55)'; c.lineWidth = 0.004; c.beginPath(); c.ellipse(ex, ey, er0 * 1.38, er0 * 1.08, 0, Math.PI * 1.05, Math.PI * 1.95); c.stroke();
        c.fillStyle = '#0b0d12'; c.beginPath(); c.ellipse(ex, ey, er0 * 1.06, er0 * 0.8, 0, 0, Math.PI * 2); c.fill();
        c.strokeStyle = 'rgba(70,78,92,0.9)'; c.lineWidth = 0.003;   //안쪽 냉각 날개
        for (var v = 0; v < 8; v++){ var va = v * Math.PI / 4; c.beginPath(); c.moveTo(ex + Math.cos(va) * er0 * 0.45, ey + Math.sin(va) * er0 * 0.34); c.lineTo(ex + Math.cos(va) * er0 * 1.0, ey + Math.sin(va) * er0 * 0.76); c.stroke(); }
        c.globalCompositeOperation = 'lighter';
        //빛 고리 (바깥 -> 안쪽으로 밝게)
        c.strokeStyle = 'rgba(' + EC.hot + ',0.7)'; c.lineWidth = er0 * 0.18; c.beginPath(); c.ellipse(ex, ey, er0 * 0.88, er0 * 0.66, 0, 0, Math.PI * 2); c.stroke();
        var ng = c.createRadialGradient(ex, ey, 0, ex, ey, er * 1.7);
        ng.addColorStop(0, 'rgba(255,255,255,1)'); ng.addColorStop(0.3, 'rgba(' + EC.core + ',0.95)'); ng.addColorStop(0.6, 'rgba(' + EC.hot + ',0.55)'); ng.addColorStop(1, 'rgba(' + EC.far + ',0)');
        c.fillStyle = ng; c.beginPath(); c.ellipse(ex, ey, er * 1.7, er * 1.3, 0, 0, Math.PI * 2); c.fill();
        //바깥 분사 (길고 은은하게)
        var fl = er * (6 + Math.random() * 1.2);
        var fg = c.createLinearGradient(ex, ey, ex, ey + fl);
        fg.addColorStop(0, 'rgba(' + EC.hot + ',0.75)'); fg.addColorStop(0.35, 'rgba(' + EC.mid + ',0.4)'); fg.addColorStop(1, 'rgba(' + EC.far + ',0)');
        c.fillStyle = fg;
        c.beginPath(); c.moveTo(ex - er * 0.95, ey); c.quadraticCurveTo(ex - er * 0.7, ey + fl * 0.55, ex, ey + fl); c.quadraticCurveTo(ex + er * 0.7, ey + fl * 0.55, ex + er * 0.95, ey); c.closePath(); c.fill();
        //안쪽 분사 (하얗고 짧은 심 + 충격파 마디 2개)
        var fl2 = fl * 0.45, cg = c.createLinearGradient(ex, ey, ex, ey + fl2);
        cg.addColorStop(0, 'rgba(255,255,255,0.95)'); cg.addColorStop(1, 'rgba(' + EC.core + ',0)');
        c.fillStyle = cg;
        c.beginPath(); c.moveTo(ex - er * 0.42, ey); c.quadraticCurveTo(ex - er * 0.25, ey + fl2 * 0.6, ex, ey + fl2); c.quadraticCurveTo(ex + er * 0.25, ey + fl2 * 0.6, ex + er * 0.42, ey); c.closePath(); c.fill();
        for (var dm = 1; dm <= 2; dm++){ var dy2 = ey + fl * (0.18 + dm * 0.14), dr = er * (0.5 - dm * 0.1); c.fillStyle = 'rgba(' + EC.core + ',' + (0.5 - dm * 0.15) + ')'; c.beginPath(); c.ellipse(ex, dy2, dr, dr * 0.45, 0, 0, Math.PI * 2); c.fill(); }
    }
    //항법등: 왼쪽 빨강, 오른쪽 초록, 함교 꼭대기 하얀 섬광
    var blink = Math.sin(t * 0.25) > 0.6;
    c.fillStyle = 'rgba(255,60,60,0.95)'; c.beginPath(); c.arc(-0.65, 0.1, 0.012, 0, Math.PI * 2); c.fill();
    c.fillStyle = 'rgba(60,255,120,0.95)'; c.beginPath(); c.arc(0.65, 0.1, 0.012, 0, Math.PI * 2); c.fill();
    if (blink){ var bg = c.createRadialGradient(0, -0.36, 0, 0, -0.36, 0.06); bg.addColorStop(0, 'rgba(255,255,255,1)'); bg.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = bg; c.beginPath(); c.arc(0, -0.36, 0.06, 0, Math.PI * 2); c.fill(); }
    c.restore();
}
var gdBossOrphanT = 0;
function warshipUpdate(){
    //(중간 보스 안 나오던 문제) 분대장 보스가 "나와 있음"(1) 상태인데 실제로 살아 있는 보스가 화면에 없으면(칸이 다른 적으로 바뀌는 등) 영영 다음으로 못 감 -> 약 4초 이어지면 쓰러뜨린 것으로 처리
    if ((enemy_boss_01_status == 1 || enemy_boss_02_status == 1) && !enemy_array.some(function(q){ return q && q.enemy_type == 3 && q.enemyy != null && q.enemy_collision_yn != 'Y'; })){
        if (++gdBossOrphanT > 240){ gdBossOrphanT = 0; if (enemy_boss_01_status == 1) enemy_boss_01_status = 2; if (enemy_boss_02_status == 1) enemy_boss_02_status = 2; }
    } else gdBossOrphanT = 0;
    if (gdStage < 2 && enemy_boss_01_status == 2) warshipStart('b1');
    //두 번째 분대장 보스를 쓰러뜨리면 (아군 전함 대신) 적 전함이 도로 끝에서 나타나 마지막 결전
    if (enemy_boss_02_status == 2 && !warshipDone.b2){ warshipDone.b2 = true; foeShipAt = gameTime + (gdStage >= 2 ? 90 : 300); foeSoundPrewarm(); }
    if (foeShipAt && gameTime >= foeShipAt && status == 2 && !warship){ foeShipAt = 0; foeShipStart(); }   //(똑같이 생긴 전함이 겹쳐 보이던 문제) 도주 연출(warship)이 아직 안 끝났으면 실제 중간보스는 그 뒤에 등장
    foeShipUpdate();
    finalBossUpdate();   //최종 보스 (수송함 격침 뒤)
    if (!warship || status != 2) return;
    var W = theCanvas.clientWidth, H = theCanvas.clientHeight;
    var w = warship; w.t++;
    var vx = W / 2 + cityEnd_x, vy = H / 4 + cityEnd_y;    //도로 끝(소실점)
    var RISE = 110, AWAY = 520, x, y, s, a = 1;
    if (w.t <= RISE){
        //화면 아래(플레이어 뒤)에서 솟아오름
        var k = w.t / RISE, e = 1 - Math.pow(1 - k, 3);
        x = W * 0.5 + (1 - e) * W * 0.12; y = H * 1.25 + (H * 0.6 - H * 1.25) * e; s = W * (1.0 - 0.2 * e);
    } else {
        //소실점으로 멀어짐 (점점 빨리 작아짐)
        var k2 = Math.min(1, (w.t - RISE) / AWAY), e2 = 1 - Math.pow(1 - k2, 2.2);
        x = W * 0.5 + (vx - W * 0.5) * e2 + Math.sin((w.t - RISE) * 0.045) * W * 0.16 * (1 - e2); y = H * 0.6 + (vy + H * 0.02 - H * 0.6) * e2; s = W * 0.8 * Math.pow(0.04 / 0.8, e2);   //좌우로 흔들며 도주
        if (k2 > 0.85) a = (1 - k2) / 0.15;
        if (k2 >= 1){ warship = null; return; }
    }
    var roll = Math.sin(w.t * 0.02) * 0.04 + camRoll * 0.5;
    if (w.t > RISE) roll += Math.cos((w.t - RISE) * 0.045) * 0.14;   //흔들 때 기울기
    drawWarship(Context3, x, y, s, roll, w.t, a, true);   //(색 통일) 첫 등장도 적 수송함(붉은 엔진)
}

//////////////////적 전함 (마지막 결전): 도로 끝에서 다가와 앞에 떠 있음. 체력 = 보스 로봇의 5배
// - 갑판 위 AI 드론들이 총을 쏘다가, 하나씩 뛰어올라 플레이어에게 날아와 공격(사격 -> 돌진)
// - 함포 2문이 강력한 대공 레이저를 충전(조준선 + 빛 모임) -> 충전이 끝나면 굵은 빛줄기 발사
var foeShip = null, foeShipAt = 0;
var FOE_BOSS_LIFE = 100;                       //보스 로봇 체력
var FOE_SHIP_LIFE = FOE_BOSS_LIFE * 5;         //적 전함 체력 = 보스 로봇의 5배
var FOE_DECK = [[-0.2, -0.12], [0.2, -0.12], [-0.12, -0.38], [0.12, -0.38], [0, -0.52]];   //갑판 위 드론 자리
var FOE_GUNS = [[-0.3, -0.02], [0.3, -0.02]];  //대공 레이저 함포 자리
function foeFreeSlot(){
    for (var s = 0; s < enemy_array.length; s++){ var o = enemy_array[s]; if (o && o.gdFoeSlot && o.enemyy == null) return s; }
    return enemy_array.length;
}
function foeMakeEnemy(type){
    var proto = gdProto || null; for (var p = 0; p < enemy_array.length && !proto; p++){ if (enemy_array[p]) proto = enemy_array[p]; }
    if (!proto) return null;
    var slot = foeFreeSlot();
    var e = Object.assign(Object.create(Object.getPrototypeOf(proto)), proto);   //다른 적의 기능(함수)을 빌려 씀
    e.enemy_index = slot; e.enemy_type = type; e.gdFoeSlot = true; e.gdJetSlot = false; e.gdJet = null; e.gdTank = null; e.gdMini = null; e.gdSentry = null; e.gdDrone = null; e.enemy_boss_01_yn = 'N'; e.enemy_boss_02_yn = 'N';
    e.enemy_collision_yn = 'N'; e.weapponArray = []; e.gdState = null; e.gdSpiral = null; e.gdRect = null;
    enemy_array[slot] = e;
    return e;
}
//(소리 깨짐 방지) 중간보스의 엔진음·빔 충전/발사음·전기음을 등장 전에 미리 녹음해 둠 (실제 호출과 같은 값으로)
function foeSoundPrewarm(){
    try {
        var gf = gameFrame, tn = gdStage == 2 ? 0.88 : (gdStage == 3 ? 1.12 : (gdStage >= 4 ? 0.78 : 1));
        if (gdStage < 2){ gdSyn.prewarm('engineIn', [FOE_IN / gf]); gdSyn.prewarm('engineOut', [FOE_OUT / gf]); }
        [[100, 42, false], [150, 60, true]].forEach(function(q){   //대공 레이저(충전 100·발사 42), 파동포(150·60)
            gdSyn.prewarm('charge', [q[0] / gf, true, q[2], tn]); gdSyn.prewarm('electric', [q[0] / gf, 0.75, true, tn]); gdSyn.prewarm('fire', [q[1] / gf, q[2], tn]);
        });
    } catch (err) {}
}
function foeShipStart(){
    foeSoundPrewarm();
    if (gdStage >= 2){ gdFactoryFusionStart(); return; }
    var e = foeMakeEnemy(9); if (!e) return;
    var W = theCanvas.clientWidth, H = theCanvas.clientHeight;
    foeShip = { e: e, t: 0, life: FOE_SHIP_LIFE, x: W / 2, y: H / 4, s: 10, hitFlash: 0, dying: 0, phase: 'in', pt: 0, cycle: 0, nextLaser: 0, nextRocket: 0 };
    e.enemyx = W / 2; e.enemyy = H / 4; e.enemyw = 10; e.enemyh = 10; e.enemy_life = FOE_SHIP_LIFE;
    foeLoadRobots();
    gdCaption(FEM ? '저건... 적 수송함이야! 로봇들이 타고 있어!' : '적 수송함이다... 로봇들을 싣고 온다!');
    popText.push({ x: W / 2, y: H * 0.2, text: 'WARNING!  TRANSPORT CHARON', t: 0, col: '#ff6a5a' });
    try { alam_sound.currentTime = 0; alam_sound.play(); setTimeout(function(){ try { alam_sound.pause(); } catch (e2) {} }, 1600); } catch (err) {}
    try { appear_sound.currentTime = 0; appear_sound.play(); } catch (err) {}
}
//배 위 한 점(배 기준 좌표) -> 화면 좌표
function foePt(px, py){ var f = foeShip; return { x: f.x + px * f.s, y: f.y + py * f.s }; }
//갑판 위에 적 로봇들을 태움 (빈 자리만, 최대 5기). 나타난 뒤 하나씩 시간차로 뛰어내려 공격
var FOE_ROBOT_IMGS = null;
function foeLoadRobots(){
    //(변경) 적 로봇 2~3기가 갑판에 올라타 있다가 그대로 갑판 위에서 계속 공격함. 그중 한 기만 가끔 뛰어내려 덤벼듦
    if (!FOE_ROBOT_IMGS) FOE_ROBOT_IMGS = [enemy01Image, enemy02Image].filter(function(im){ return im; });
    var used = {}, onDeck = 0;
    for (var i = 0; i < enemy_array.length; i++){ var d = enemy_array[i]; if (d && d.enemy_type == 10 && d.enemyy != null && d.gdDrone && d.gdDrone.st == 'deck'){ used[d.gdDrone.spot] = true; onDeck++; } }
    var want = 2 + (Math.random() < 0.5 ? 1 : 0);
    var order = [];
    for (var q = 0; q < FOE_DECK.length; q++) if (!used[q]) order.push(q);
    order.sort(function(){ return Math.random() - 0.5; });
    for (var n = 0; n < order.length && onDeck < want; n++, onDeck++){
        var nd = foeMakeEnemy(10); if (!nd) break;
        nd.gdDrone = { st: 'deck', t: 0, spot: order[n], life: 6, nextShot: 0, deckFor: 1e9, x: 0, y: 0, rider: true, img: FOE_ROBOT_IMGS[n % FOE_ROBOT_IMGS.length] };
        nd.enemyx = foeShip.x; nd.enemyy = foeShip.y; nd.enemyw = 40; nd.enemyh = 40; nd.enemy_life = 6;
    }
    //갑판 위 로봇 모두: 사격 시간차 + (50% 확률로) 한 기만 늦게 뛰어내림
    var idx = 0, jumper = Math.random() < 0.5;
    for (var j = 0; j < enemy_array.length; j++){
        var dd = enemy_array[j]; if (!(dd && dd.enemy_type == 10 && dd.enemyy != null && dd.gdDrone && dd.gdDrone.st == 'deck')) continue;
        dd.gdDrone.t = 0; dd.gdDrone.nextShot = 270 + idx * 40 + Math.floor(Math.random() * 60);
        dd.gdDrone.deckFor = (jumper && idx == 0) ? 520 + Math.floor(Math.random() * 200) : 1e9;
        idx++;
    }
}
function foeShipDamage(dmg){
    var f = foeShip; if (!f || f.dying || f.phase == 'away') return;
    if (f.factoryFusion){ gdFactoryFusionDamage(dmg); return; }
    if (f.centipede){ gdCentipedeDamage(dmg); return; }
    f.life -= Math.max(0.5, dmg) * 1.4; f.hitFlash = 4;   //(보완) 맞을 때 더 잘 깎이게
    if (f.life <= 0){
        f.life = 0; f.dying = 1; gdDropRevive(f.x, f.y);   //중간 보스(모함) 격파 -> 부활 아이템
        gameScore = parseInt(gameScore) + 3000;
        gdFinalBlastStart(f.x, f.y - f.s * 0.2);   //거대한 폭발 -> 모든 적 사라짐 -> 음악 바뀜 -> 최종 보스
        //갑판 위 로봇도 함께 폭발
        for (var i = 0; i < enemy_array.length; i++){ var d = enemy_array[i]; if (d && d.enemy_type == 10 && d.enemyy != null && d.gdDrone && d.gdDrone.st == 'deck'){ var dr = d.gdRect; if (dr) burst(dr.x + dr.w / 2, dr.y + dr.h / 2, '255,190,120', 14); d.enemyy = null; d.gdRect = null; } }
    }
}
//스테이지 02 단일 변신 보스: 붉은 검투 기체 집단이 공격 후 기계 지네로 합체/분리 반복
var GD_FUSION_UNITS = 6;
function gdFactoryFormationPoint(i,t,W,H){
    var lane=[-.29,-.18,-.07,.07,.18,.29][i],row=[.01,.105,-.005,.105,.005,.10][i];
    return{x:W*(.5+lane)+Math.sin(t*.025+i*1.7)*W*.012,y:H*(.205+row)+Math.sin(t*.035+i)*H*.009};
}
function gdFactoryWormPoint(i,t,W,H){return{x:W*.5+Math.sin(t*.025-i*.48)*W*.12,y:H*.205+i*H*.074+Math.sin(t*.04-i*.6)*H*.014};}
function gdFactoryRoamTargets(f,W,H,poses){
    f.robots=[];for(var i=0;i<GD_FUSION_UNITS;i++){var p=poses&&poses[i]?poses[i]:gdFactoryFormationPoint(i,f.t,W,H),depth=.13+Math.random()*.27;
        f.robots.push({x:p.x,y:p.y,tx:W*(.12+Math.random()*.76),ty:H*depth,move:18+Math.random()*48,depth:depth});}
}
function gdFactoryLiveUnit(f,start){var count=f&&f.mode==='robots'&&f.activeUnits!=null?f.activeUnits:GD_FUSION_UNITS;for(var n=0;n<count;n++){var i=(start+n)%count;if(!(f.destroyed&&f.destroyed[i]))return i;}return -1;}
function gdFactoryRandomShields(f){f.shieldPatterns=[];f.shields=[];f.shieldHitByUnit=[];for(var i=0;i<GD_FUSION_UNITS;i++){f.shieldPatterns[i]={offset:Math.floor(Math.random()*220),period:165+Math.floor(Math.random()*100),on:42+Math.floor(Math.random()*38)};f.shields[i]=false;f.shieldHitByUnit[i]=0;}}
function gdDrawFactoryUnit(c,x,y,h,t,angle,alpha,flash){
    var im=(factoryBossSprites&&factoryBossSprites[0])||(factoryBossImages&&factoryBossImages[0]);
    if(!im||!(im.width||im.naturalWidth)){gdDrawFusionHead(c,{x:x,y:y,r:h*.27},angle||0,t,flash);return;}
    var ih=im.height||im.naturalHeight,iw=im.width||im.naturalWidth,w=h*iw/ih;
    c.save();c.globalAlpha=alpha==null?1:alpha;c.translate(x,y);c.rotate(angle||0);
    if(flash){c.globalCompositeOperation='lighter';c.globalAlpha*=.25;c.fillStyle='#fff0dc';c.beginPath();c.ellipse(0,0,w*.55,h*.48,0,0,Math.PI*2);c.fill();c.globalAlpha=alpha==null?1:alpha;c.globalCompositeOperation='source-over';}
    gdDrawSized(c,im,-w/2,-h/2,w,h);c.restore();
}
function gdDrawFactoryWormUnit(c,p,angle,index,t,flash){
    var h=p.r*2.7,turn=angle+(index?Math.PI:0);
    gdDrawFactoryUnit(c,p.x,p.y,h,t,turn,1,flash);
    var glow=bulletSprite(flash?'255,240,200':'255,55,45');c.save();c.globalCompositeOperation='lighter';c.globalAlpha=.22;c.drawImage(glow,p.x-p.r*.38,p.y-p.r*.35,p.r*.76,p.r*.76);c.restore();
}
function gdDrawFactoryShield(c,x,y,h,t,hit){
    var rx=h*.68,ry=h*.67;c.save();c.globalCompositeOperation='lighter';c.translate(x,y);
    c.fillStyle=hit?'rgba(210,250,255,.2)':'rgba(45,174,226,.11)';c.beginPath();c.ellipse(0,0,rx,ry,0,0,Math.PI*2);c.fill();
    c.shadowColor='#66e8ff';c.shadowBlur=hit?28:15;c.strokeStyle=hit?'rgba(240,255,255,.98)':'rgba(96,226,255,.86)';c.lineWidth=Math.max(2,h*.018);c.beginPath();c.ellipse(0,0,rx,ry,0,0,Math.PI*2);c.stroke();c.shadowBlur=0;
    c.rotate(t*.035);c.setLineDash([h*.1,h*.055]);c.lineWidth=Math.max(1,h*.012);c.strokeStyle='rgba(190,247,255,.9)';c.beginPath();c.ellipse(0,0,rx*1.09,ry*1.08,0,0,Math.PI*2);c.stroke();c.setLineDash([]);
    for(var i=0;i<6;i++){var a=t*.025+i*Math.PI/3,nx=Math.cos(a)*rx,ny=Math.sin(a)*ry;c.fillStyle=i%2?'#bafaff':'#65dfff';c.beginPath();c.arc(nx,ny,Math.max(2,h*.025),0,Math.PI*2);c.fill();}
    c.restore();
}
function gdDrawFactoryCurrent(c,a,b,t,strength){
    if(!a||!b)return;var dx=b.x-a.x,dy=b.y-a.y,len=Math.hypot(dx,dy),steps=7;c.save();c.globalCompositeOperation='lighter';c.globalAlpha=strength==null?.8:strength;c.shadowColor='#8df5ff';c.shadowBlur=12;c.strokeStyle='rgba(114,232,255,.95)';c.lineWidth=2.5;c.beginPath();c.moveTo(a.x,a.y);
    for(var i=1;i<steps;i++){var q=i/steps,side=(i%2?1:-1)*Math.sin(t*.21+i*2.3)*Math.min(13,len*.055);c.lineTo(a.x+dx*q-Math.sin(Math.atan2(dy,dx))*side,a.y+dy*q+Math.cos(Math.atan2(dy,dx))*side);}c.lineTo(b.x,b.y);c.stroke();c.strokeStyle='rgba(244,255,255,.9)';c.lineWidth=1;c.stroke();c.restore();
}
function gdDrawFactoryUnits(f,blendFrom,blendTo,k){
    var c=Context3,W=theCanvas.clientWidth,H=theCanvas.clientHeight,h=Math.min(H*.18,W*.31),minX=W,minY=H,maxX=0,maxY=0;f.robotPoses=[];
    for(var i=GD_FUSION_UNITS-1;i>=0;i--){if(f.mode==='robots'&&f.activeUnits!=null&&i>=f.activeUnits)continue;
        var a=blendFrom?blendFrom[i]:(f.robots&&f.robots[i]||gdFactoryFormationPoint(i,f.t,W,H)),b=blendTo?blendTo[i]:a,x=a.x+(b.x-a.x)*k,y=a.y+(b.y-a.y)*k,unitH=h*(blendFrom?.78:(f.mode==='robots'?.52+Math.max(.12,Math.min(.3,(y/H-.10)))*1.42:1)),ang=0;if(f.mode==='robots'&&f.robots&&f.robots[i]&&f.robots[i].entering)unitH*=.2+.8*Math.min(1,f.robots[i].enterT/78);
        if(f.dash&&f.dash.i===i&&f.mode==='robots'){var q=Math.max(0,Math.min(1,(f.dash.t-6)/15)),ret=Math.max(0,1-(f.dash.t-22)/20),surge=q*(f.dash.t<=22?1:ret);x=f.dash.x0+(f.dash.tx-f.dash.x0)*surge;y=f.dash.y0+(f.dash.ty-f.dash.y0)*surge;unitH*=1+Math.sin(Math.PI*Math.min(1,q))*0.48;ang=Math.atan2(f.dash.ty-f.dash.y0,f.dash.tx-f.dash.x0)*.42;}
        if(f.destroyed&&f.destroyed[i])continue;
        f.robotPoses[i]={x:x,y:y,h:unitH};minX=Math.min(minX,x-unitH*.39);maxX=Math.max(maxX,x+unitH*.39);minY=Math.min(minY,y-unitH*.5);maxY=Math.max(maxY,y+unitH*.5);gdDrawFactoryUnit(c,x,y,unitH,f.t,ang,1,f.hitFlash>0);if(f.mode==='robots'&&f.shields&&f.shields[i])gdDrawFactoryShield(c,x,y,unitH,f.t,f.shieldHitByUnit[i]>0);
    }
    if((f.mode==='merge'||f.mode==='split')&&f.robotPoses.length>1){for(var e=0;e<GD_FUSION_UNITS-1;e++)gdDrawFactoryCurrent(c,f.robotPoses[e],f.robotPoses[e+1],f.t+e*4,.9);}
    f.e.gdRect={x:minX,y:minY,w:maxX-minX,h:maxY-minY};f.e.enemyx=minX;f.e.enemyy=minY;f.e.enemyw=maxX-minX;f.e.enemyh=maxY-minY;f.e.enemy_life=f.life;
    if(f.hitFlash>0){f.hitFlash--;c.save();c.globalCompositeOperation='lighter';c.globalAlpha=.22;c.drawImage(bulletSprite('255,238,190'),minX,minY,maxX-minX,maxY-minY);c.restore();}
}
function gdFactoryFusionStart(){
    var source=enemy_array.filter(function(q){return q&&q.enemyy!=null&&q.enemy_type>0&&q.enemy_type<9&&q.enemyImage;}),e=foeMakeEnemy(9);if(!e)return;
    var W=theCanvas.clientWidth,H=theCanvas.clientHeight,parts=[];for(var i=0;i<GD_FUSION_UNITS;i++){var p=gdFactoryWormPoint(i,0,W,H);parts.push({x:p.x,y:p.y,r:Math.min(H*.047,W*.078),fromX:W*.5,fromY:-100});}
    for(var j=0;j<source.length;j++){source[j].enemyy=null;source[j].gdRect=null;}
    foeShip={e:e,factoryFusion:true,centipede:false,parts:parts,robots:[],robotPoses:[],destroyed:[],unitHp:[],damageCursor:0,t:0,pt:0,mode:'robots',modeTime:0,cycle:0,activeUnits:2,nextUnitDeploy:145,life:3300,maxLife:3300,
        x:W*.5,y:H*.19,headX:W*.5,headY:H*.19,s:W*.16,phase:'fight',nextRobotShot:75,nextRobotLaser:250,nextRobotDash:190,
        dash:null,shielded:true,shieldHit:0,shieldDrop:0,nextLaser:390,nextBurst:280,nextTailBeam:500,nextLegBurst:220,nextMawFlame:180,nextClawBurst:90,nextScythe:55,nextRobotMissile:300,nextLunge:0,wormLunge:null,hitFlash:0,dying:0};
    for(var unit=0;unit<GD_FUSION_UNITS;unit++)foeShip.unitHp.push(foeShip.maxLife/GD_FUSION_UNITS*.92);
    gdFactoryRandomShields(foeShip);
    gdFactoryRoamTargets(foeShip,W,H);for(var introUnit=0;introUnit<2;introUnit++){var introPose=foeShip.robots[introUnit],introTarget=gdFactoryFormationPoint(introUnit,foeShip.t,W,H);introPose.x=W*.5+(introUnit?1:-1)*W*.025;introPose.y=H*.035;introPose.tx=introTarget.x;introPose.ty=introTarget.y;introPose.entering=1;introPose.enterT=0;introPose.enterX=introPose.x;}
    gdFinalStage=true;e.enemyx=W*.3;e.enemyy=H*.18;e.enemyw=W*.4;e.enemyh=H*.25;e.enemy_life=foeShip.life;e.gdRect=null;eBullets=[];eLasers=[];
    popText.push({x:W*.5,y:H*.18,text:'WARNING  ·  FUSION LEGION',t:0,col:'#ff654f'});
    gdCaption(FEM?'붉은 기체들이 다가와! 서로 합쳐지는 것 같아!':'적 기체 집단이다! 합체 변형에 대비해!');
    try{alam_sound.currentTime=0;alam_sound.play();setTimeout(function(){try{alam_sound.pause();}catch(e2){}},1800);}catch(err){}
    try{var oldTrack=audio;audio=window.__finalTrack||GDMusic.track('final',{volume:.82});audio.volume=.82;audio.currentTime=0;audio.play();if(oldTrack&&oldTrack!==audio&&oldTrack.fadeOut)oldTrack.fadeOut(1.1);}catch(musicError){}
}
function gdFactoryFusionDamage(dmg){
    var f=foeShip;if(!f||f.dying)return;var hit=Math.max(.5,dmg),target=-1;if(f.mode==='robots'){target=gdFactoryLiveUnit(f,f.damageCursor||0);if(target<0)return;if(f.shields&&f.shields[target]){f.shieldHitByUnit[target]=8;f.damageCursor=(target+1)%GD_FUSION_UNITS;return;}}
    f.life-=hit*1.35;f.hitFlash=5;
    if(f.mode==='robots'){f.unitHp[target]-=hit;if(f.unitHp[target]<=0){f.destroyed[target]=true;f.permanentSplit=true;f.damageCursor=(target+1)%GD_FUSION_UNITS;var pose=f.robotPoses[target]||f.robots[target]||{x:f.x,y:f.y};burst(pose.x,pose.y,'190,246,255',40);burst(pose.x,pose.y,'255,153,76',28);popText.push({x:pose.x,y:pose.y-45,text:'UNIT DESTROYED · NO FUSION',t:0,col:'#b8f3ff'});gdFactoryTransformSfx(true);}}
    if(f.life<=0){f.life=0;f.dying=1;gdDropRevive(f.headX||f.x,f.headY||f.y);gameScore=parseInt(gameScore)+7000;eBullets=[];eLasers=[];try{if(audio&&audio.fadeOut)audio.fadeOut(1.2);}catch(e){}gdCaption(FEM?'합체 기체를 전부 격파했어!':'변형 병기 집단을 격파했다!');}
}
function gdFactoryTransformSfx(split){try{var a=split?warp_sound:beam_sound,b=split?crash01_sound:raygun_sound;if(a){a.currentTime=0;a.play();}if(b){setTimeout(function(){try{b.currentTime=0;b.play();}catch(e){}},split?110:180);}}catch(e){}}
function gdFactoryFusionUpdate(){
    var f=foeShip;if(!f||status!=2)return;gdEnsureListed(f.e,!!f.dying);var W=theCanvas.clientWidth,H=theCanvas.clientHeight,pc=playerCenter();
    if(f.dying){f.dying++;if(f.dying%6===0){var n=(GD_FUSION_UNITS-1-Math.floor(f.dying/6)%GD_FUSION_UNITS),p=f.parts[n]||f.robotPoses[n]||f.robots[n]||{x:f.x,y:f.y},large=f.mode==='centipede';burst(p.x,p.y,large?'255,196,100':'255,130,65',large?54:28);burst(p.x+(Math.random()-.5)*50,p.y+(Math.random()-.5)*40,'255,91,50',large?36:18);if(large){camKick=Math.max(camKick||0,.72);shakeUntil=gameTime+14;var c=Context3;c.save();c.globalCompositeOperation='lighter';c.globalAlpha=.82;c.strokeStyle='rgba(255,198,112,.9)';c.lineWidth=8;c.beginPath();c.ellipse(p.x,p.y,(f.dying%48)*12+20,(f.dying%48)*7+16,0,0,Math.PI*2);c.stroke();c.restore();}try{explosion_sound.currentTime=0;explosion_sound.play();}catch(e){}}if(f.dying>150){f.e.enemyy=null;f.e.gdRect=null;foeShip=null;gdVictoryStart();}return;}
    if(f.mode==='centipede'){
        f.shielded=false;
        if(!f.wormLunge&&f.pt>=f.nextLunge){f.wormLunge={t:0};gdEnemySfx('jet');popText.push({x:W*.5,y:H*.15,text:'CENTIPEDE WITHDRAWAL!',t:0,col:'#ffc674'});}
        if(f.wormLunge){var lt=++f.wormLunge.t;if(lt<=36){var rq=lt/36;f.lungeOffset=-H*.13*rq;f.lungeScale=1-.28*rq;}else if(lt<=70){var dq=(lt-36)/34;f.lungeOffset=-H*.13+H*.48*dq;f.lungeScale=.72+.68*dq;}else if(lt<=112){var aq=(lt-70)/42;f.lungeOffset=H*.35*(1-aq);f.lungeScale=1.4-.4*aq;}else{f.wormLunge=null;f.lungeOffset=0;f.lungeScale=1;f.nextLunge=f.pt+240;}}
        f.modeTime++;gdCentipedeUpdate();
        if(f.factoryFusion)for(var wi=0;wi<f.parts.length-1;wi++)gdDrawFactoryCurrent(Context3,f.parts[wi],f.parts[wi+1],f.t+wi*5,.78);
        if(foeShip===f&&f.modeTime>520){f.mode='split';f.shielded=false;f.centipede=false;f.modeTime=0;f.transitionFrom=f.parts.map(function(p){return{x:p.x,y:p.y};});gdFactoryTransformSfx(true);popText.push({x:W*.5,y:H*.17,text:'SEPARATION!',t:0,col:'#ffb05b'});gdCaption(FEM?'지네가 풀리고 있어! 흩어지는 로봇을 조심해!':'지네가 분리된다! 기체들의 공격을 경계해!');}return;
    }
    f.t++;f.pt++;f.modeTime++;
    f.x=W*.5+Math.sin(f.t*.018)*W*.12;f.y=H*.18+Math.sin(f.t*.031)*H*.025;f.s=W*.16;
    if(f.mode==='robots'){
        if(f.activeUnits<GD_FUSION_UNITS&&f.pt>=f.nextUnitDeploy){var arriving=f.activeUnits++,ap=gdFactoryFormationPoint(arriving,f.t,W,H),spawnX=W*.5+(arriving%2?1:-1)*W*.03;f.nextUnitDeploy=f.pt+95;f.robots[arriving]={x:spawnX,y:H*.035,tx:ap.x,ty:ap.y,move:45,entering:1,enterT:0,enterX:spawnX};gdFactoryTransformSfx(false);burst(spawnX,H*.05,'116,232,255',14);popText.push({x:W*.5,y:H*.15,text:'REINFORCEMENT  '+f.activeUnits+' / '+GD_FUSION_UNITS,t:0,col:'#ffc674'});}var allShielded=true;for(var si0=0;si0<f.activeUnits;si0++){var pat=f.shieldPatterns[si0],was=f.shields[si0];f.shields[si0]=!f.destroyed[si0]&&((f.pt+pat.offset)%pat.period)<pat.on;if(!f.destroyed[si0]&&!f.shields[si0])allShielded=false;if(f.shieldHitByUnit[si0]>0)f.shieldHitByUnit[si0]--;if(!was&&f.shields[si0]&&Math.random()<.12){try{raygun_sound.currentTime=0;raygun_sound.play();}catch(e){}}}if(allShielded&&!f.shielded)popText.push({x:W*.5,y:H*.14,text:'ALL SHIELDS ACTIVE',t:0,col:'#8defff'});if(!allShielded&&f.shielded)popText.push({x:W*.5,y:H*.14,text:'SHIELD WINDOWS OPEN',t:0,col:'#ffe29c'});f.shielded=allShielded;
        for(var ri=0;ri<f.activeUnits;ri++){if(f.destroyed[ri])continue;var roam=f.robots[ri];if(f.dash&&f.dash.i===ri)continue;if(roam.entering){var ek=Math.min(1,++roam.enterT/78),ease=ek*ek*(3-2*ek);roam.x=roam.enterX+(roam.tx-roam.enterX)*ease;roam.y=H*.035+(roam.ty-H*.035)*ease;if(ek>=1)roam.entering=0;continue;}if(--roam.move<=0){roam.tx=W*(.1+Math.random()*.8);roam.ty=H*(.12+Math.random()*.31);roam.move=24+Math.random()*58;}roam.x+=(roam.tx-roam.x)*.035;roam.y+=(roam.ty-roam.y)*.035;}
        gdDrawFactoryUnits(f,null,null,0);
        if(f.dash){f.dash.t++;var cdp=f.robotPoses[f.dash.i];if(f.dash.t>=10&&f.dash.t<=27&&cdp&&gdParryOK(26,f.e,cdp.x)&&Math.hypot(cdp.x-pc.x,cdp.y-pc.y)<playerWidth*1.7+cdp.h*.6){gdClash(f.e);f.dash=null;}/*(잘 막히게) 낫 돌진이 닿기 전 검을 휘두르며 가까이 있으면 칼끼리 부딪힘 -> 피해 없음 + 체력 1칸 회복*/else if(f.dash.t>=43)f.dash=null;else if(f.dash.t===22){var dp=f.robotPoses[f.dash.i];if(dp&&Math.hypot(dp.x-pc.x,dp.y-pc.y)<playerWidth*.62+dp.h*.38){hitPlayerBy(f.e);burst(pc.x,pc.y,'255,125,75',16);}}}
        if(f.pt>=f.nextRobotShot){f.nextRobotShot=f.pt+(f.life<f.maxLife*.45?62:86);var ri=gdFactoryLiveUnit(f,(Math.floor(f.pt/70)+f.cycle*2)%GD_FUSION_UNITS),rp=ri>=0&&f.robotPoses[ri];if(rp){var aim=angTo(rp.x,rp.y+rp.h*.22,pc.x,pc.y);for(var b=-1;b<=1;b++)eShoot(f.e,rp.x,rp.y+rp.h*.22,aim+b*.16,4.5+f.cycle*.2,'spread');gdEnemySfx('spread');}}
        if(f.pt>=f.nextRobotDash){f.nextRobotDash=f.pt+(f.life<f.maxLife*.45?175:235);var di=gdFactoryLiveUnit(f,(f.cycle+Math.floor(f.pt/235))%GD_FUSION_UNITS),dp0=di>=0&&f.robotPoses[di];if(dp0){f.dash={i:di,t:0,x0:dp0.x,y0:dp0.y,tx:pc.x,ty:pc.y-H*.15};gdEnemySfx('jet');}}
        if(f.pt>=f.nextRobotLaser){f.nextRobotLaser=f.pt+(f.life<f.maxLife*.45?290:360);var li=gdFactoryLiveUnit(f,(f.cycle+Math.floor(f.pt/360)+2)%GD_FUSION_UNITS);if(li>=0)(function(index){eLasers.push({owner:null,big:true,posFn:function(){var q=foeShip,p=q&&q.factoryFusion&&q.mode==='robots'&&q.robotPoses[index];return p?{x:p.x,y:p.y+p.h*.18}:null;},t:0,ang:null,hit:false,w:30,ch:64,fire:32,rgb:'255,55,90'});})(li);gdEnemySfx('lcharge');}
        if(f.pt>=f.nextScythe){f.nextScythe=f.pt+(f.life<f.maxLife*.45?150:190);var si=gdFactoryLiveUnit(f,(f.cycle+Math.floor(f.pt/190))%GD_FUSION_UNITS),sp=f.robotPoses[si];if(sp){for(var side=-1;side<=1;side+=2)eBullets.push({owner:f.e,x:sp.x+side*sp.h*.35,y:sp.y-sp.h*.08,a:angTo(sp.x,sp.y,pc.x,pc.y)+side*.16,s:6.1,kind:'boomerang',t:0,px:sp.x,py:sp.y,ox:sp.x,oy:sp.y,smoke:[],turn:side});gdEnemySfx('jet');popText.push({x:sp.x,y:sp.y-sp.h*.42,text:'TWIN SCYTHES!',t:0,col:'#ffdb99'});}}
        if(f.pt>=f.nextRobotMissile){f.nextRobotMissile=f.pt+(f.life<f.maxLife*.45?240:330);var mp=f.robotPoses[gdFactoryLiveUnit(f,(f.cycle+Math.floor(f.pt/330)+3)%GD_FUSION_UNITS)];if(mp){eShoot(f.e,mp.x,mp.y+mp.h*.2,angTo(mp.x,mp.y,pc.x,pc.y),3.5,'homing');gdEnemySfx('rocket');}}
        if(f.modeTime>(f.cycle===0?600:430)){if(f.permanentSplit){f.modeTime=160;}else{f.mode='merge';f.shielded=false;f.modeTime=0;f.transitionFrom=f.robotPoses.map(function(p){return p?{x:p.x,y:p.y}:null;});f.dash=null;gdFactoryTransformSfx(false);popText.push({x:W*.5,y:H*.17,text:'LINK FORMATION!',t:0,col:'#ffb05b'});gdCaption(FEM?'기체들이 한 줄로 합체해!':'기체들이 지네 형태로 합체한다!');}}return;
    }
    if(f.mode==='merge'||f.mode==='split'){
        var from=f.transitionFrom||[],to=[];for(var i=0;i<GD_FUSION_UNITS;i++)to.push(f.mode==='merge'?gdFactoryWormPoint(i,f.t,W,H):gdFactoryFormationPoint(i,f.t,W,H));
        gdDrawFactoryUnits(f,from,to,Math.min(1,f.modeTime/100));
        if(f.modeTime>=100){if(f.mode==='merge'){f.mode='centipede';f.centipede=true;f.modeTime=0;f.t=260;f.pt=0;f.nextLunge=165;f.wormLunge=null;f.phase='fight';f.headX=W*.5;f.headY=H*.19;f.parts.forEach(function(p,i){var q=gdFactoryWormPoint(i,f.t,W,H);p.x=q.x;p.y=q.y;});popText.push({x:W*.5,y:H*.17,text:'FUSION CENTIPEDE!',t:0,col:'#ff6b4f'});}else{f.mode='robots';f.centipede=false;f.modeTime=0;f.cycle++;f.activeUnits=GD_FUSION_UNITS;f.nextUnitDeploy=Infinity;gdFactoryRoamTargets(f,W,H,f.robotPoses);gdFactoryRandomShields(f);f.shielded=false;f.nextRobotShot=f.pt+55;f.nextRobotDash=f.pt+135;f.nextRobotLaser=f.pt+210;f.nextScythe=f.pt+45;f.nextRobotMissile=f.pt+150;popText.push({x:W*.5,y:H*.17,text:'SPLIT ATTACK!',t:0,col:'#ff6b4f'});gdCaption(FEM?'분리했어! 다시 흩어져 공격해!':'분리했다! 다시 로봇 편대로 공격한다!');}}return;
    }
}
//스테이지 02 보스 시작점은 로봇 집단 ↔ 지네 합체가 반복되는 단일 전투다.
function gdCentipedeStart(){
    if(gdStage>=2){gdFactoryFusionStart();return;}
    var source = enemy_array.filter(function(q){ return q && q.enemyy != null && q.enemy_type > 0 && q.enemy_type < 9 && q.enemyImage; });
    var e = foeMakeEnemy(9); if (!e) return;
    var W = theCanvas.clientWidth, H = theCanvas.clientHeight, count = 10, parts = [];
    for (var i = 0; i < count; i++){
        var old = source[i % Math.max(1, source.length)];
        var angle=-Math.PI*.7+i*.82,radius=Math.max(W,H)*(.94-i*.045);
        parts.push({scrap:old?old.enemyImage:null,fromX:old&&old.enemyx!=null?old.enemyx+(old.enemyw||30)/2:W*.5+Math.cos(angle)*radius,fromY:old&&old.enemyy!=null?old.enemyy+(old.enemyh||30)/2:H*.24+Math.sin(angle)*radius,x:W/2,y:-80,r:22+(count-i)*1.25});
    }
    //융합에 흡수된 기존 적은 전장에서 사라진다.
    for (var j = 0; j < source.length; j++){ source[j].enemyy = null; source[j].gdRect = null; }
    foeShip = { e:e,centipede:true,parts:parts,t:0,pt:0,phase:'spiral',life:1650,maxLife:1650,
        x:W/2,y:-100,headX:W/2,headY:-100,s:W*.12,nextLaser:430,nextBurst:360,nextTailBeam:650,nextLegBurst:300,hitFlash:0,dying:0 };
    e.enemyx = W / 2; e.enemyy = -100; e.enemyw = 80; e.enemyh = 80; e.enemy_life = foeShip.life;
    e.gdRect = null;
    eBullets = []; eLasers = [];
    popText.push({ x: W / 2, y: H * 0.2, text: 'FUSION WARNING  ·  CENTIPEDE', t: 0, col: '#ff9b45' });
    gdCaption(FEM ? '적 병기들이 합쳐지고 있어! 거대 지네야!' : '적들이 한 몸으로 융합한다! 기계 지네다!');
    try { alam_sound.currentTime = 0; alam_sound.play(); setTimeout(function(){ try { alam_sound.pause(); } catch (e2) {} }, 1900); } catch (err) {}
}
function gdCentipedeDamage(dmg){
    var f = foeShip; if (!f || f.dying || f.phase == 'spiral') return;
    f.life -= Math.max(0.5, dmg) * 1.45; f.hitFlash = 4;
    if (f.life <= 0){
        f.life = 0; f.dying = 1; gameScore = parseInt(gameScore) + 4500;
        var x = f.headX, y = f.headY; foeShip = null;
        gdFinalBlastStart(x, y);   //융합체가 폭발한 뒤 스테이지 02의 검붉은 보스가 등장
    }
}
function gdDrawFusionLink(c,p,angle,index,t,flash,tail){
 var r=p.r,firing=((t+index*13)%165)<8;c.save();c.translate(p.x,p.y);c.rotate(angle);c.fillStyle='rgba(0,0,0,.48)';c.beginPath();c.ellipse(0,r*.12,r*1.18,r*1.28,0,0,Math.PI*2);c.fill();
 var shell=c.createLinearGradient(-r,-r,r,r);shell.addColorStop(0,flash?'#fff0d5':'#ff5a4c');shell.addColorStop(.22,'#ce2028');shell.addColorStop(.58,'#7b1019');shell.addColorStop(.82,'#2b2227');shell.addColorStop(1,'#111820');c.fillStyle=shell;c.beginPath();c.ellipse(0,0,r*.9,r*1.14,0,0,Math.PI*2);c.fill();c.strokeStyle='#ed5547';c.lineWidth=Math.max(2,r*.075);c.stroke();
 c.fillStyle='#42131b';c.beginPath();c.moveTo(-r*.63,-r*.34);c.lineTo(0,-r*.68);c.lineTo(r*.63,-r*.34);c.lineTo(r*.48,r*.42);c.lineTo(0,r*.78);c.lineTo(-r*.48,r*.42);c.closePath();c.fill();var plate=c.createLinearGradient(-r*.45,-r*.5,r*.35,r*.55);plate.addColorStop(0,'#fb493f');plate.addColorStop(.45,'#a31520');plate.addColorStop(1,'#4b0b13');c.fillStyle=plate;c.beginPath();c.moveTo(-r*.5,-r*.29);c.lineTo(-r*.12,-r*.55);c.lineTo(r*.49,-r*.25);c.lineTo(r*.37,r*.32);c.lineTo(0,r*.61);c.lineTo(-r*.42,r*.29);c.closePath();c.fill();c.strokeStyle='rgba(255,151,105,.8)';c.lineWidth=Math.max(1.5,r*.035);c.stroke();
 for(var side=-1;side<=1;side+=2)for(var leg=0;leg<2;leg++){var yy=(leg ? .34 : -.28)*r,sway=Math.sin(t*.11+index+leg)*r*.1;c.strokeStyle='#161b22';c.lineWidth=r*.16;c.beginPath();c.moveTo(side*r*.61,yy);c.lineTo(side*r*1.04,yy+sway);c.lineTo(side*r*1.24,yy+r*(leg ? .64 : -.56));c.stroke();c.strokeStyle='#bd2630';c.lineWidth=r*.075;c.beginPath();c.moveTo(side*r*.68,yy);c.lineTo(side*r*1.04,yy+sway);c.stroke();c.fillStyle='#d4a15d';c.beginPath();c.arc(side*r*1.04,yy+sway,r*.12,0,Math.PI*2);c.fill();c.fillStyle='#252a31';c.fillRect(side*r*1.04-r*.14,yy+sway+r*.12,side*r*.27,r*.13);c.fillStyle=firing?'#fff0b5':'#ff4b34';c.beginPath();c.arc(side*r*1.3,yy+sway+r*(leg ? .61 : -.56),Math.max(2,r*.075),0,Math.PI*2);c.fill();}
 c.fillStyle='#e2b46d';[-1,1].forEach(function(k){c.beginPath();c.arc(k*r*.42,-r*.03,Math.max(1.5,r*.055),0,Math.PI*2);c.fill();});c.strokeStyle='rgba(255,65,45,.9)';c.lineWidth=Math.max(2,r*.045);c.beginPath();c.moveTo(0,-r*.35);c.lineTo(0,r*.36);c.stroke();c.fillStyle=firing?'#fff2c6':'#ff382b';c.beginPath();c.arc(0,0,r*.16,0,Math.PI*2);c.fill();
 if(tail){c.fillStyle='#252930';c.beginPath();c.moveTo(-r*.55,r*.6);c.lineTo(0,r*1.75);c.lineTo(r*.55,r*.6);c.closePath();c.fill();c.strokeStyle='#ff4939';c.lineWidth=r*.1;c.beginPath();c.moveTo(0,r*.75);c.lineTo(0,r*1.55);c.stroke();c.fillStyle=firing?'#fff4c0':'#fa3a30';c.beginPath();c.arc(0,r*1.62,r*.17,0,Math.PI*2);c.fill();}c.restore();
}
function gdDrawFusionHead(c,p,angle,t,flash){
 var r=p.r;c.save();c.translate(p.x,p.y);c.rotate(angle);c.fillStyle='#171a20';c.beginPath();c.moveTo(-r*.95,-r*.3);c.lineTo(-r*.72,-r*.95);c.lineTo(-r*.28,-r*.67);c.lineTo(0,-r*1.1);c.lineTo(r*.28,-r*.67);c.lineTo(r*.72,-r*.95);c.lineTo(r*.95,-r*.3);c.lineTo(r*.8,r*.65);c.lineTo(0,r*1.12);c.lineTo(-r*.8,r*.65);c.closePath();c.fill();var g=c.createLinearGradient(-r,-r,r,r);g.addColorStop(0,flash?'#fff0d5':'#ff5b4d');g.addColorStop(.34,'#c91c28');g.addColorStop(.72,'#6a1018');g.addColorStop(1,'#25232a');c.fillStyle=g;c.beginPath();c.moveTo(-r*.74,-r*.3);c.lineTo(-r*.48,-r*.78);c.lineTo(0,-r*.56);c.lineTo(r*.48,-r*.78);c.lineTo(r*.74,-r*.3);c.lineTo(r*.64,r*.49);c.lineTo(0,r*.91);c.lineTo(-r*.64,r*.49);c.closePath();c.fill();c.strokeStyle='#ff8770';c.lineWidth=r*.07;c.stroke();c.fillStyle='#10141a';c.beginPath();c.moveTo(-r*.5,-r*.2);c.lineTo(-r*.2,-r*.42);c.lineTo(r*.2,-r*.42);c.lineTo(r*.5,-r*.2);c.lineTo(r*.35,r*.03);c.lineTo(-r*.35,r*.03);c.closePath();c.fill();c.fillStyle='#ffda86';c.shadowColor='#ff3027';c.shadowBlur=r*.24;c.fillRect(-r*.38,-r*.18,r*.24,r*.11);c.fillRect(r*.14,-r*.18,r*.24,r*.11);c.shadowBlur=0;c.fillStyle='#252930';c.beginPath();c.moveTo(-r*.28,r*.22);c.lineTo(r*.28,r*.22);c.lineTo(r*.18,r*.67);c.lineTo(0,r*.84);c.lineTo(-r*.18,r*.67);c.closePath();c.fill();c.fillStyle='#ff402e';c.beginPath();c.ellipse(0,r*.54,r*.13,r*.09,0,0,Math.PI*2);c.fill();
 for(var side=-1;side<=1;side+=2){c.strokeStyle='#20252d';c.lineWidth=r*.2;c.lineCap='round';c.beginPath();c.moveTo(side*r*.62,-r*.1);c.lineTo(side*r*1.08,r*.2);c.lineTo(side*r*1.25,r*.64);c.stroke();c.strokeStyle='#ff5543';c.lineWidth=r*.08;c.beginPath();c.moveTo(side*r*.84,r*.05);c.lineTo(side*r*1.18,r*.48);c.stroke();c.fillStyle='#d8ad6d';c.beginPath();c.arc(side*r*.73,-r*.03,r*.13,0,Math.PI*2);c.fill();}c.restore();
}
function gdCentipedeUpdate(){
 var f=foeShip;if(!f||status!=2)return;gdEnsureListed(f.e,false);var W=theCanvas.clientWidth,H=theCanvas.clientHeight,c=Context3,pc=playerCenter();f.t++;f.pt++;var intro=Math.min(1,f.t/260),ease=intro*intro*(3-2*intro),gather=Math.min(1,f.t/70),cx=W*.5,cy=H*.21,swirl=(1-ease)*Math.max(W,H)*.67;if(f.factoryFusion){f.distanceScale=.42+.58*(.5+.5*Math.sin(f.t*.008));f.headX=cx+Math.sin(f.t*.017)*W*.22*f.distanceScale+Math.sin(f.t*.043)*W*.045;f.headY=H*(.055+.125*f.distanceScale+Math.sin(f.t*.013)*.025+Math.sin(f.t*.037)*.012)+(f.lungeOffset||0);}else{f.headX=cx+Math.cos(f.t*.041)*swirl+Math.sin(f.t*.012)*W*.08;f.headY=cy+Math.sin(f.t*.041)*swirl*.72+Math.sin(f.t*.018)*H*.06;}if(f.t>=260)f.phase='fight';var minX=W,minY=H,maxX=0,maxY=0;
 for(var i=f.parts.length-1;i>=0;i--){var p=f.parts[i],a=f.t*.031-i*.5,tx=f.factoryFusion?f.headX+(Math.sin(a)*W*.19+Math.sin(a*.55+f.t*.012)*W*.055)*(f.lungeScale||1):f.headX+Math.sin(a)*W*.15,ty=f.factoryFusion?f.headY+i*H*.052*(f.lungeScale||1)*(f.distanceScale||1)+Math.sin(a*1.4)*H*.035+Math.cos(a*.7+f.t*.018)*H*.022:f.headY+i*H*.047+Math.sin(a*1.4)*12,radius=swirl*(1-i*.035);var orbitX=cx+Math.cos(-Math.PI*.7+i*.82)*Math.max(W,H)*.72,orbitY=cy+Math.sin(-Math.PI*.7+i*.82)*Math.max(W,H)*.56,spawnX=p.fromX+(orbitX-p.fromX)*gather,spawnY=p.fromY+(orbitY-p.fromY)*gather;p.x=tx+Math.cos(f.t*.041-i*.7)*radius+(spawnX-orbitX)*(1-gather);p.y=ty+Math.sin(f.t*.041-i*.7)*radius*.72+(spawnY-orbitY)*(1-gather);p.r=f.factoryFusion?Math.min(H*.047,W*.078)*(1+Math.max(0,Math.min(.22,p.y/H-.17)))*(f.lungeScale||1)*(f.distanceScale||1):(22+(f.parts.length-i)*1.25)*(.68+.32*ease);minX=Math.min(minX,p.x-p.r*1.35);maxX=Math.max(maxX,p.x+p.r*1.35);minY=Math.min(minY,p.y-p.r*1.55);maxY=Math.max(maxY,p.y+p.r*1.9);if(i<f.parts.length-1){var nx=f.parts[i+1];c.strokeStyle='#201a20';c.lineWidth=p.r*.72;c.beginPath();c.moveTo(p.x,p.y);c.lineTo(nx.x,nx.y);c.stroke();c.strokeStyle='#d13a35';c.lineWidth=p.r*.25;c.beginPath();c.moveTo(p.x,p.y);c.lineTo(nx.x,nx.y);c.stroke();c.strokeStyle='rgba(255,171,99,.85)';c.lineWidth=Math.max(2,p.r*.045);c.beginPath();c.moveTo(p.x,p.y);c.lineTo(nx.x,nx.y);c.stroke();}var ahead=i===0?{x:f.headX,y:f.headY}:f.parts[i-1],heading=Math.atan2(ahead.y-p.y,ahead.x-p.x)-Math.PI/2;if(f.factoryFusion)gdDrawFactoryWormUnit(c,p,heading,i,f.t,f.hitFlash>0);else if(i===0)gdDrawFusionHead(c,p,heading,f.t,f.hitFlash>0);else gdDrawFusionLink(c,p,heading,i,f.t,f.hitFlash>0,i===f.parts.length-1);}
 f.x=f.headX;f.y=f.headY;f.s=f.parts[0].r*2;f.e.gdRect=f.phase==='spiral'?null:{x:minX,y:minY,w:maxX-minX,h:maxY-minY};f.e.enemyx=minX;f.e.enemyy=minY;f.e.enemyw=maxX-minX;f.e.enemyh=maxY-minY;f.e.enemy_life=f.life;if(f.hitFlash>0){f.hitFlash--;c.save();c.globalCompositeOperation='lighter';c.globalAlpha=.3;c.drawImage(bulletSprite('255,238,190'),f.headX-55,f.headY-55,110,110);c.restore();}if(f.phase==='spiral'||f.dying)return;
 if(f.pt>=f.nextLaser){f.nextLaser=f.pt+(f.life<f.maxLife*.45?205:285);eLasers.push({owner:null,big:true,posFn:function(){var q=foeShip;return q&&q.centipede&&!q.dying?{x:q.headX,y:q.headY+32}:null;},t:0,ang:null,hit:false,w:40,ch:78,fire:34,rgb:'255,58,40'});gdEnemySfx('lcharge');popText.push({x:f.headX,y:f.headY-75,text:'FUSION MAW LASER!',t:0,col:'#ff7154'});}
 if(f.factoryFusion&&f.pt>=f.nextMawFlame){f.nextMawFlame=f.pt+(f.life<f.maxLife*.45?190:270);eLasers.push({owner:null,big:true,posFn:function(){var q=foeShip;return q&&q.factoryFusion&&q.mode==='centipede'&&!q.dying?{x:q.headX,y:q.headY+24}:null;},t:0,ang:null,hit:false,w:82,ch:32,fire:78,rgb:'255,145,55'});var fa=angTo(f.headX,f.headY,pc.x,pc.y);for(var fi=-3;fi<=3;fi++)eShoot(f.e,f.headX,f.headY+30,fa+fi*.13,5.6,'rocket');gdEnemySfx('rocket');popText.push({x:f.headX,y:f.headY-55,text:'THERMAL MAW CANNON!',t:0,col:'#ffc06c'});}
 if(f.pt>=f.nextTailBeam){f.nextTailBeam=f.pt+410;eLasers.push({owner:null,big:true,posFn:function(){var q=foeShip,p=q&&q.parts[q.parts.length-1];return q&&q.centipede&&!q.dying&&p?{x:p.x,y:p.y+35}:null;},t:0,ang:null,hit:false,w:30,ch:66,fire:30,rgb:'255,95,35'});gdEnemySfx('lcharge');popText.push({x:f.parts[f.parts.length-1].x,y:f.parts[f.parts.length-1].y+36,text:'TAIL BEAM!',t:0,col:'#ffae58'});}
 if(f.pt>=f.nextLegBurst){f.nextLegBurst=f.pt+(f.life<f.maxLife*.45?145:235);var pc=playerCenter(),step=f.life<f.maxLife*.45?1:2;for(var li=2;li<f.parts.length;li+=step){var seg=f.parts[li],side=li%2?1:-1,sx=seg.x+side*seg.r*1.12,sy=seg.y,aim=angTo(sx,sy,pc.x,pc.y);eShoot(f.e,sx,sy,aim-side*.13,4.6,'spread');eShoot(f.e,sx-side*seg.r*.35,sy+seg.r*.25,aim+side*.12,4.2,'spread');}gdEnemySfx('spread');}
 if(f.factoryFusion&&f.pt>=f.nextClawBurst){f.nextClawBurst=f.pt+(f.life<f.maxLife*.45?82:118);var clawPC=playerCenter();for(var ci=1;ci<f.parts.length;ci++){var claw=f.parts[ci],ca=angTo(claw.x,claw.y,clawPC.x,clawPC.y),cs=claw.r*.9;eShoot(f.e,claw.x-cs,claw.y,ca-.1,4.1,'spread');eShoot(f.e,claw.x+cs,claw.y,ca+.1,4.1,'spread');}gdEnemySfx('spread');}
 if(f.pt>=f.nextBurst){f.nextBurst=f.pt+(f.life<f.maxLife*.45?205:300);var player=playerCenter(),aim2=angTo(f.headX,f.headY+35,player.x,player.y);for(var k=-3;k<=3;k++)eShoot(f.e,f.headX,f.headY+35,aim2+k*.13,4.7,'spread');gdEnemySfx('spread');}
}
//수송함(적 전함) 움직임: 도로 끝에서 다가옴(로봇 탑승) -> 앞에 떠서 공격 -> 앞으로(도로 끝으로) 날아가 사라짐 -> 잠시 뒤 로봇을 다시 싣고 나타남 (반복)
var FOE_IN = 240, FOE_HOLD = 820, FOE_OUT = 200, FOE_AWAY = 260;
//함포 포신 방향(플레이어 쪽, 부드럽게 따라감)과 포구 위치
function foeGunAim(f, gi){
    var base = foePt(FOE_GUNS[gi][0], FOE_GUNS[gi][1]), pc = playerCenter();
    var want = angTo(base.x, base.y, pc.x, pc.y);
    if (!f.gunAng) f.gunAng = [want, want];
    var d = Math.atan2(Math.sin(want - f.gunAng[gi]), Math.cos(want - f.gunAng[gi]));
    f.gunAng[gi] += d * 0.08;
    return f.gunAng[gi];
}
function foeMuzzle(gi){
    var f = foeShip, base = foePt(FOE_GUNS[gi][0], FOE_GUNS[gi][1]), a = (f.gunAng ? f.gunAng[gi] : Math.PI / 2), L = f.s * 1.7 * 0.085;
    return { x: base.x + Math.cos(a) * L, y: base.y + Math.sin(a) * L };
}
//함포 그리기: 장갑 받침 + 회전 포탑(돔) + 두 줄 포신(포구 제동기) + 충전 중이면 포구에 붉은 빛이 모임
function drawFoeTurret(c, f, gi, alpha){
    var base = foePt(FOE_GUNS[gi][0], FOE_GUNS[gi][1]), u = f.s * 1.7, a = foeGunAim(f, gi);   //(크게) 잘 보이도록
    var charging = eLasers.some(function(l){ return l.gun === gi && l.t < l.ch; }), firing = eLasers.some(function(l){ return l.gun === gi && l.t >= l.ch; });
    c.save(); c.globalAlpha = alpha; c.translate(base.x, base.y);
    //받침 (사다리꼴 장갑 + 붉은 띠)
    c.fillStyle = '#262b35'; c.beginPath(); c.moveTo(-u * 0.06, u * 0.02); c.lineTo(u * 0.06, u * 0.02); c.lineTo(u * 0.045, -u * 0.025); c.lineTo(-u * 0.045, -u * 0.025); c.closePath(); c.fill();
    c.fillStyle = 'rgba(200,40,50,0.8)'; c.fillRect(-u * 0.05, u * 0.006, u * 0.1, u * 0.006);
    //포탑 돔 (금속 그라데이션)
    var dg = c.createRadialGradient(-u * 0.012, -u * 0.02, 0, 0, -u * 0.01, u * 0.045);
    dg.addColorStop(0, '#9aa3b4'); dg.addColorStop(0.6, '#4a5160'); dg.addColorStop(1, '#1f232b');
    c.fillStyle = dg; c.beginPath(); c.ellipse(0, -u * 0.012, u * 0.042, u * 0.03, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = 'rgba(190,205,225,0.5)'; c.lineWidth = Math.max(1, u * 0.002); c.stroke();
    //두 줄 포신 (반동: 발사 중엔 살짝 뒤로)
    c.rotate(a);
    var rec = firing ? -u * 0.008 : 0;
    [-1, 1].forEach(function(k){
        var bg = c.createLinearGradient(0, k * u * 0.012 - u * 0.006, 0, k * u * 0.012 + u * 0.006);
        bg.addColorStop(0, '#7d8798'); bg.addColorStop(0.5, '#3a404c'); bg.addColorStop(1, '#171a20');
        c.fillStyle = bg; c.fillRect(u * 0.015 + rec, k * u * 0.012 - u * 0.006, u * 0.07, u * 0.012);
        c.fillStyle = '#2b3039'; c.fillRect(u * 0.075 + rec, k * u * 0.012 - u * 0.008, u * 0.014, u * 0.016);   //포구 제동기
    });
    //포구 빛 (평소 은은 / 충전 중 커지며 깜빡 / 발사 중 강하게)
    c.globalCompositeOperation = 'lighter';
    var gr = u * (charging ? 0.03 + 0.012 * Math.sin(gameTime * 0.5) : (firing ? 0.045 : 0.014));
    c.drawImage(bulletSprite('255,70,50'), u * 0.085 - gr, -gr, gr * 2, gr * 2);
    c.restore();
}
//파동포 발사구 (선미 가운데): 체력 1/3 아래부터 보랏빛 고리가 돌며 빛남
function drawFoeWaveEmitter(c, f, alpha){
    var p = foePt(0, 0.12), u = f.s, on = f.life < FOE_SHIP_LIFE / 3;
    c.save(); c.globalAlpha = alpha;
    c.fillStyle = '#15171d'; c.beginPath(); c.ellipse(p.x, p.y, u * 0.05, u * 0.035, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = on ? 'rgba(200,150,255,0.9)' : 'rgba(120,130,150,0.6)'; c.lineWidth = Math.max(1, u * 0.004);
    c.beginPath(); c.ellipse(p.x, p.y, u * 0.05, u * 0.035, 0, 0, Math.PI * 2); c.stroke();
    if (on){
        c.globalCompositeOperation = 'lighter';
        for (var i = 0; i < 3; i++){ var a0 = gameTime * 0.12 + i * 2.09; c.beginPath(); c.ellipse(p.x, p.y, u * 0.04, u * 0.027, 0, a0, a0 + 1.2); c.stroke(); }
        var gr = u * (0.02 + 0.008 * Math.sin(gameTime * 0.3)); c.drawImage(bulletSprite('190,130,255'), p.x - gr, p.y - gr, gr * 2, gr * 2);
    }
    c.restore();
}
//수송함/최종 보스가 적 목록(enemy_array)에서 빠지면 맞출 수 없게 되므로, 빠져 있으면 빈 칸(또는 끝)에 다시 넣음
function gdEnsureListed(e, dying){
    if (!e || dying || enemy_array[e.enemy_index] === e) return;
    var slot = enemy_array.indexOf(e);
    if (slot < 0){ slot = foeFreeSlot(); enemy_array[slot] = e; }
    e.enemy_index = slot; e.enemy_collision_yn = 'N';
}
function foeShipUpdate(){
    var f = foeShip; if (!f){ gdSyn.shipHum(0); return; }
    if(f.factoryFusion){gdFactoryFusionUpdate();return;}
    if (f.centipede){ gdCentipedeUpdate(); return; }
    //모함 엔진음: 다가올 때 점점 크게, 떠 있을 땐 낮게 웅웅, 날아갈 땐 크고 높게, 멀리 있거나 멈춤이면 꺼짐, 격침되면 잦아듦
    if (status != 2) gdSyn.shipHum(0);
    else if (f.dying) gdSyn.shipHum(Math.max(0, 0.6 * (1 - f.dying / 120)), 0.8);
    else if (f.phase == "in" && f.pt == 0){ gdSyn.engineIn(FOE_IN / gameFrame); gdSyn.shipHum(0.2, 0.9);   /*(소리 깨짐 방지) 지나가는 소리는 빼고 새 엔진음만*/ }   //뒤에서 나타날 때 거대한 비행체가 지나가는 소리
    else if (f.phase == "in") gdSyn.shipHum(0.2 + 0.8 * Math.pow(Math.min(1, f.pt / FOE_IN), 2), 0.9 + 0.15 * Math.min(1, f.pt / FOE_IN));
    else if (f.phase == "out" && f.pt == 0){ gdSyn.engineOut(FOE_OUT / gameFrame); gdSyn.shipHum(0.2, 1.05);   /*(엔진 이탈음이 지속 웅웅 소리에 묻히지 않게) 등장 때처럼 지속음은 작게, 전용 효과음이 또렷이 들리게*/ }   //멀리 날아가 사라질 때 거대한 엔진이 가속하며 멀어지는 굉음
    else if (f.phase == "out") gdSyn.shipHum(Math.max(0, 0.2 - 0.2 * Math.min(1, f.pt / FOE_OUT)), 1.05 + 0.35 * Math.min(1, f.pt / FOE_OUT));
    else if (f.phase == "hold") gdSyn.shipHum(0.4, 1);
    else gdSyn.shipHum(0);
    gdEnsureListed(f.e, f.dying);   //(안전) 적 목록에서 빠져 있으면 다시 넣음 -> 항상 맞을 수 있게
    if (status != 2) return;
    var W = theCanvas.clientWidth, H = theCanvas.clientHeight, c = Context3;
    f.t++; f.pt++;
    var vx = W / 2 + cityEnd_x, vy = H / 4 + cityEnd_y;
    //멀어졌다 가까워졌다(약 15초 주기): 멀면 작고 높이, 가까우면 크고 낮게 (너무 가까이 붙지 않게 최대 크기도 줄임)
    var dz = f.phase == 'hold' ? 0.5 - 0.5 * Math.cos(f.pt * 0.008) : 0;
    var fx = W / 2 + Math.sin(f.t * 0.006) * W * 0.12, fy = H * (0.26 + 0.08 * dz) + Math.sin(f.t * 0.011) * H * 0.012, fs = W * (0.36 + 0.24 * dz);
    var alpha = 1;
    if (!f.dying){
        if (f.phase == 'in' && f.pt >= FOE_IN){ f.phase = 'hold'; f.pt = 0; f.nextLaser = 60; f.nextRocket = 140; }
        else if (f.phase == 'hold' && f.pt >= FOE_HOLD && f.life < FOE_SHIP_LIFE * 0.4){ f.pt -= 785; f.nextLaser -= 785; f.nextRocket -= 785; f.nextWave = (f.nextWave || 0) - 785; }   //체력 40% 아래: 더는 떠나지 않고 끝까지 싸움(게이지가 안 줄어 보이던 문제)
        else if (f.phase == 'hold' && f.pt >= FOE_HOLD){ f.phase = 'out'; f.pt = 0; try { appear_sound.currentTime = 0; appear_sound.play(); } catch (err) {} }
        else if (f.phase == 'out' && f.pt >= FOE_OUT){ f.phase = 'away'; f.pt = 0; }
        else if (f.phase == 'away' && f.pt >= FOE_AWAY){
            f.phase = 'in'; f.pt = 0; f.cycle++; foeLoadRobots();
            popText.push({ x: W / 2, y: H * 0.2, text: 'CHARON RETURNING', t: 0, col: '#ff6a5a' });
            try { alam_sound.currentTime = 0; alam_sound.play(); setTimeout(function(){ try { alam_sound.pause(); } catch (e2) {} }, 900); } catch (err) {}
        }
    }
    if (f.phase == 'in'){ var k = f.pt / FOE_IN, e = 1 - Math.pow(1 - k, 3); f.x = vx + (fx - vx) * e; f.y = vy + (fy - vy) * e; f.s = 20 + (fs - 20) * e * e; if (k < 0.12) alpha = k / 0.12; }   //(또 다른 전함처럼 보이지 않게) 돌아올 때도 서서히 떠오르게
    else if (f.phase == 'out'){ var k2 = f.pt / FOE_OUT, e2 = k2 * k2; f.x = fx + (vx - fx) * e2 + Math.sin(f.pt * 0.06) * W * 0.18 * (1 - e2);   /*좌우로 크게 흔들며 날아감(의도된 연출)*/ f.y = fy + (vy - fy) * e2; f.s = fs + (16 - fs) * Math.sqrt(k2); if (k2 > 0.4) alpha = Math.max(0, (1 - k2) / 0.6); }   //(다 사라지지 않은 채 보이던 문제) 더 일찍, 더 오래 서서히 사라지게
    else if (f.phase == 'away'){ f.x = vx; f.y = vy; f.s = 10; }
    else { f.x = fx; f.y = fy; f.s = fs; }
    //격침 연출: 여기저기 연쇄 폭발 후 사라짐
    if (f.dying){
        f.dying++;
        if (f.dying % 6 == 0){
            var bp = foePt((Math.random() - 0.5) * 0.8, -0.6 * Math.random());
            burst(bp.x, bp.y, Math.random() < 0.5 ? '255,200,120' : '255,120,80', 18);
            try { c.drawImage(explosionImage01, bp.x - 80, bp.y - 80, 160, 160); } catch (err) {}
            try { explosion_sound.currentTime = 0; explosion_sound.play(); } catch (err) {}
            shakeUntil = Math.max(shakeUntil, gameTime + 6);
        }
        f.y += f.dying * 0.25; alpha = Math.max(0, 1 - f.dying / 150);
        if (f.dying > 150){ f.e.enemyy = null; f.e.gdRect = null; foeShip = null; return; }
    }
    if (f.phase == 'away' && !f.dying){ f.e.gdRect = null; return; }   //안 보이는 동안은 맞지도 않음
    var roll = Math.sin(f.t * 0.02) * 0.03 + camRoll * 0.5 + (f.phase == 'out' ? Math.cos(f.pt * 0.06) * 0.16 : 0);   //날아갈 때 흔들림에 맞춰 기울기
    drawWarship(c, f.x, f.y, f.s, roll, f.t, alpha, true);
    //맞을 때 붉게 번쩍
    if (f.hitFlash > 0){ f.hitFlash--; c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.25; c.drawImage(bulletSprite('255,90,60'), f.x - f.s * 0.5, f.y - f.s * 0.6, f.s, f.s * 0.75); c.restore(); }
    //대공 레이저 함포 2문 (플레이어 쪽으로 포신을 돌림) + 파동포 발사구
    for (var g = 0; g < FOE_GUNS.length; g++) drawFoeTurret(c, f, g, alpha);
    drawFoeWaveEmitter(c, f, alpha);
    //맞는 영역(선체) + 자동 조준용 위치
    var hx = f.x - f.s * 0.42, hy = f.y - f.s * 0.6, hw = f.s * 0.84, hh = f.s * 0.8;
    f.e.gdRect = f.dying ? null : { x: hx, y: hy, w: hw, h: hh };
    f.e.enemyx = hx; f.e.enemyy = f.dying ? f.e.enemyy : hy; f.e.enemyw = hw; f.e.enemyh = hh; f.e.enemy_life = f.life;
    if (f.dying || f.phase != 'hold') return;
    //파동포: 체력 1/3 아래부터 약 9초마다 (충전 중에는 일반 레이저 쉼)
    var waving = eLasers.some(function(l){ return l.wave; });
    if (f.life < FOE_SHIP_LIFE / 3 && !waving && f.pt < FOE_HOLD - 230 && f.pt >= (f.nextWave || 0)){ f.nextWave = f.pt + 450; f.nextLaser = Math.max(f.nextLaser, f.pt + 240); foeWaveCannon(f); }
    //강한 대공 레이저: 함포 2문(두 번째 등장부터/체력 반 아래면 둘 다), 굵고 오래
    if (f.pt >= f.nextLaser){
        f.nextLaser = f.pt + 230 + Math.floor(Math.random() * 120);
        var both = f.cycle >= 1 || f.life < FOE_SHIP_LIFE / 2;
        var guns = both ? [0, 1] : [Math.floor(Math.random() * 2)];
        guns.forEach(function(gi){
            eLasers.push({ owner: null, gun: gi, posFn: function(){ return foeShip && !foeShip.dying && foeShip.phase == 'hold' ? foeMuzzle(gi) : null; },
                           t: 0, ang: null, hit: false, w: 58, ch: 100, fire: 42, big: true, rgb: '255,60,40' });
        });
        gdEnemySfx('lcharge');
        popText.push({ x: f.x, y: f.y - f.s * 0.66, text: 'AA LASER CHARGING', t: 0, col: '#ff7a6a' });
    }
    //미사일 다발: 갑판 앞쪽에서 4~6발 부채꼴로
    if (f.pt >= f.nextRocket){
        f.nextRocket = f.pt + 330 + Math.floor(Math.random() * 120);
        var pc = playerCenter(), nm = 3 + Math.min(1, f.cycle);
        for (var m = 0; m < nm; m++){ (function(k){ setTimeout(function(){ if (status != 2 || !foeShip || foeShip.dying) return; var sp = foePt(-0.3 + 0.6 * k / (nm - 1), 0.02); eShoot(f.e, sp.x, sp.y, angTo(sp.x, sp.y, pc.x, pc.y) + (k - (nm - 1) / 2) * 0.05, 4.6, 'rocket'); }, k * 90); })(m); }
        gdEnemySfx('rocket');
    }
}
//////////////////파동포: 수송함 체력이 1/3 아래가 되면 선미 가운데에서 거대한 보랏빛 파동을 충전 -> 발사 (맞으면 에너지 2칸)
function drawWaveCharge(c, x, y, k, rgb){
    c.save(); c.globalCompositeOperation = 'lighter';
    var R = 20 + 90 * k;
    for (var i = 0; i < 3; i++){   //모여드는 고리
        var rr = R * (1 + ((gameTime * 0.04 + i / 3) % 1) * 2.2);
        c.strokeStyle = 'rgba(' + rgb + ',' + (0.5 * k) + ')'; c.lineWidth = 3 + 4 * k;
        c.beginPath(); c.ellipse(x, y, rr * 1.4, rr * 0.7, 0, 0, Math.PI * 2); c.stroke();
    }
    for (var p = 0; p < 10; p++){ var a = p * 0.63 + gameTime * 0.2, d = (1 - k) * 160 + 10; c.drawImage(bulletSprite(rgb), x + Math.cos(a) * d - 8, y + Math.sin(a) * d * 0.6 - 8, 16, 16); }
    c.drawImage(bulletSprite(rgb), x - R, y - R, R * 2, R * 2);
    c.drawImage(bulletSprite('255,255,255'), x - R * 0.4, y - R * 0.4, R * 0.8, R * 0.8);
    c.restore();
    //화면 가장자리 보랏빛 경고
    if (Math.floor(gameTime / 5) % 2 == 0){
        var c2 = Context; c2.save(); c2.fillStyle = 'rgba(160,90,255,' + (0.12 * k) + ')'; c2.fillRect(0, 0, scrW(), scrH());
        c2.font = 'bold 30px Arial'; c2.textAlign = 'center'; c2.fillStyle = 'rgba(230,200,255,0.95)'; c2.fillText('WAVE CANNON  ' + Math.round(k * 100) + '%', scrW() / 2, scrH() * 0.2); c2.restore();
    }
}
function drawWaveRipples(c, x, y, ang, w, ft, rgb){
    c.save(); c.globalCompositeOperation = 'lighter';
    var ca = Math.cos(ang), sa = Math.sin(ang);
    for (var i = 0; i < 8; i++){
        var d = ((ft * 22 + i * 120) % 1000), px = x + ca * d, py = y + sa * d, rr = w * (0.7 + d / 900);
        c.strokeStyle = 'rgba(' + rgb + ',' + (0.6 * (1 - d / 1000)) + ')'; c.lineWidth = 6;
        c.beginPath(); c.ellipse(px, py, rr, rr * 0.35, ang + Math.PI / 2, 0, Math.PI * 2); c.stroke();
    }
    c.restore();
}
function foeWaveCannon(f){
    eLasers.push({ owner: null, wave: true, big: true, posFn: function(){ return foeShip && !foeShip.dying && foeShip.phase == 'hold' ? foePt(0, 0.12) : null; },
                   t: 0, ang: null, hit: false, w: 150, ch: 150, fire: 60, rgb: '190,130,255' });
    gdEnemySfx('lcharge');
    gdCaption(FEM ? '파동포 충전 중이야! 옆으로 피해!' : '파동포다! 옆으로 크게 피해라!');
}

//////////////////수송함 격침 -> 거대한 폭발, 모든 적 사라짐, 음악이 바뀌고 최종 보스 등장
var gdFinalStage = false, gdFinalBlast = null, gdProto = null;
function gdFinalBlastStart(x, y){
    gdFinalStage = true;
    gdFinalBlast = { t: 0, x: x, y: y, spawn: true };   //spawn: 이 폭발 뒤 최종 보스 등장 (보스가 죽을 때의 폭발은 false)
    //모든 적/총알/레이저 정리 (수송함 칸 하나만 남겨서 다른 기능 빌려 쓰기용으로)
    for (var i = 0; i < enemy_array.length; i++){ var ec = enemyCenter(enemy_array[i]); if (ec) burst(ec.x, ec.y, '255,200,140', 20); }
    gdProto = (foeShip && foeShip.e) || enemy_array.find(function(q){ return q; }) || null;
    if (foeShip && foeShip.e){ foeShip.e.enemy_index = 0; enemy_array = [foeShip.e]; } else enemy_array = [];
    eBullets = []; eLasers = []; capsules = capsules.filter(function(q){ return q.type == 'L'; });   //(부활 아이템은 남김)
    shakeUntil = gameTime + 90; camKick = 0.3;
    try { explosion_sound.currentTime = 0; explosion_sound.play(); } catch (e) {}
    try { crash02_sound.currentTime = 0; crash02_sound.play(); } catch (e) {}
    try { if (audio && audio.fadeOut) audio.fadeOut(1.6); else audio.pause(); } catch (e) {}
    gdVibrate(600);
}
function gdFinalBlastUpdate(){
    var b = gdFinalBlast; if (!b || status != 2) return;
    b.t++;
    var c = Context, W = scrW(), H = scrH();
    c.save(); c.globalCompositeOperation = 'lighter';
    //거대한 충격파 고리 + 불기둥
    for (var i = 0; i < 4; i++){
        var tt = b.t - i * 12; if (tt <= 0) continue;
        var R = tt * 14, a = Math.max(0, 1 - tt / 110);
        c.strokeStyle = 'rgba(255,' + (200 - i * 30) + ',140,' + a + ')'; c.lineWidth = 18 - i * 3;
        c.beginPath(); c.ellipse(b.x, b.y, R * 1.3, R * 0.6, 0, 0, Math.PI * 2); c.stroke();
    }
    if (b.t < 120 && b.t % 4 == 0){
        var ex = b.x + (Math.random() - 0.5) * W * 0.9, ey = b.y + (Math.random() - 0.5) * H * 0.4, er = 80 + Math.random() * 160;
        c.drawImage(bulletSprite(Math.random() < 0.5 ? '255,180,90' : '255,110,60'), ex - er, ey - er, er * 2, er * 2);
        burst(ex, ey, '255,200,120', 10);
        if (b.t % 12 == 0){ try { explosion_sound.currentTime = 0; explosion_sound.play(); } catch (e) {} }
    }
    c.restore();
    //하얀 섬광
    var fa = b.t < 10 ? b.t / 10 : Math.max(0, 1 - (b.t - 10) / 70);
    if (fa > 0){ c.save(); c.fillStyle = 'rgba(255,250,235,' + (0.9 * fa) + ')'; c.fillRect(0, 0, W, H); c.restore(); }
    if (b.spawn && b.t == 60) gdCaption(FEM ? '해냈어...! 어, 잠깐... 땅이 흔들려!' : '격침했다... 아니, 뭔가 온다.');
    //음악 바꾸기: 최종 보스 곡
    if (b.spawn && b.t == 110){
        try {
            if (gdStage >= 2){
                audio = window.__factoryTrack || GDMusic.track('factory', { volume: 0.62 }); audio.volume = 0.62;
            } else {
                if (!window.__battleAudio) window.__battleAudio = audio;
                audio = window.__finalTrack || GDMusic.track('final', { volume: 0.85 });
            }
            audio.currentTime = 0; audio.play();
        } catch (e) {}
    }
    if (b.spawn && b.t == 150) finalBossStart();   //(버그 수정) 보스가 죽을 때 폭발이 보스를 다시 불러내던 문제
    if (b.t > 160) gdFinalBlast = null;
}
//////////////////미션 성공: 최종 보스 격파 -> SUCCESS! + 관제 "미션 성공" + 플레이어 "해냈다!" -> 다음 스테이지
var gdVictory = null, gdPlayerClear = null;
function gdVictoryStart(){
    gdVictory = { t: 0 };
    eBullets = []; eLasers = [];
    var bonus = 5000 * gdStage;
    gameScore = parseInt(gameScore) + bonus; gdVictory.bonus = bonus;
    try { if (audio && audio.fadeOut) audio.fadeOut(2.5); } catch (e) {}
    try { bonus_sound.currentTime = 0; bonus_sound.play(); } catch (e) {}
}
function gdPlayerClearVoice(){
    //플레이어 목소리: 기체 01 = 남성 조종사, 기체 02 = 여성 조종사
    try {
        if (!gdPlayerClear) gdPlayerClear = GDAudio.sound(new Audio('./sound/say/' + (FEM ? 'f_' : 'm_') + 'pclear.wav'),
            FEM ? { volume: 1, voice: 'female', noSeek: true, rate: 1.06 } : { volume: 1.1, voice: 'male', noSeek: true, rate: 0.8 });
        gdPlayerClear.play();
    } catch (e) {}
}
//미리 불러두기 (처음 재생이 늦지 않게)
setTimeout(function(){ try { if (window.GDAudio && !gdPlayerClear) gdPlayerClear = GDAudio.sound(new Audio('./sound/say/' + (FEM ? 'f_' : 'm_') + 'pclear.wav'), FEM ? { volume: 1, voice: 'female', noSeek: true, rate: 1.06 } : { volume: 1.1, voice: 'male', noSeek: true, rate: 0.8 }); } catch (e) {} }, 2000);
function gdVictoryUpdate(){
    var v = gdVictory; if (!v || status != 2) return;
    v.t++;
    var c = Context, W = scrW(), H = scrH();
    playerInvulUntil = Math.max(playerInvulUntil, 0);   //(적이 없으니 그대로)
    //관제 센터: 미션 성공 (다른 자막/대사가 있어도 이 대사는 반드시)
    if (v.t == 20){ gdSayAny = 0; window.__voiceBusyUntil = 0; gdCtlSay('mission', '관제 센터입니다. 미션 성공! 잘하셨습니다!', true); }   //관제원(관제 센터)이 말함 -> 오른쪽 얼굴 창
    //플레이어: 해냈다!
    if (v.t == 150){ gdCaption(FEM ? '해냈어! 우리가 이겼어!' : '해냈다! 우리가 이겼다!'); gdPlayerClearVoice(); window.__voiceBusyUntil = Date.now() + 2200; window.__voiceBusyBy = 'player'; }
    //화면: 금빛 SUCCESS! (튀어나오듯 커졌다가 자리잡음) + MISSION COMPLETE + 보너스
    var k = Math.min(1, v.t / 18), sc = k < 1 ? 0.3 + 1.0 * k : 1 + 0.03 * Math.sin(v.t * 0.12);
    if (v.t > 18 && v.t < 24) sc = 1.3 - (v.t - 18) * 0.05;
    var fadeOut = v.t > 300 ? Math.max(0, 1 - (v.t - 300) / 30) : 1;
    c.save();
    c.globalAlpha = fadeOut;
    c.fillStyle = 'rgba(0,0,0,' + (0.35 * Math.min(1, v.t / 30)) + ')'; c.fillRect(0, H * 0.3, W, H * 0.24);
    c.translate(W / 2, H * 0.4); c.scale(sc, sc);
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.font = 'bold 92px Arial';
    var g = c.createLinearGradient(0, -46, 0, 46); g.addColorStop(0, '#fff6c8'); g.addColorStop(0.5, '#ffd34d'); g.addColorStop(1, '#ff9a1f');
    c.shadowColor = 'rgba(255,190,60,0.95)'; c.shadowBlur = 30;
    c.lineWidth = 6; c.strokeStyle = 'rgba(90,40,0,0.85)'; c.strokeText('SUCCESS!', 0, 0);
    c.fillStyle = g; c.fillText('SUCCESS!', 0, 0);
    c.restore();
    if (v.t > 30){
        c.save(); c.globalAlpha = fadeOut * Math.min(1, (v.t - 30) / 20); c.textAlign = 'center';
        c.font = 'bold 30px Arial'; c.fillStyle = '#bfe9ff'; c.shadowColor = 'rgba(80,180,255,0.9)'; c.shadowBlur = 16;
        c.fillText('MISSION COMPLETE  ·  STAGE 0' + gdStage, W / 2, H * 0.47);
        c.font = 'bold 24px Arial'; c.fillStyle = '#ffe28a'; c.fillText('CLEAR BONUS  +' + v.bonus, W / 2, H * 0.51);
        c.restore();
    }
    //축하 불꽃
    if (v.t < 200 && v.t % 10 == 0) burst(W * (0.2 + Math.random() * 0.6), H * (0.2 + Math.random() * 0.3), Math.random() < 0.5 ? '255,220,120' : '150,220,255', 20);
    //(변경) 다음 스테이지로 가지 않고, 화면이 서서히 어두워지며 메인화면으로 나감
    if (v.t > 250){
        var fk = Math.min(1, (v.t - 250) / 90);
        c.save(); c.fillStyle = 'rgba(0,0,0,' + fk + ')'; c.fillRect(0, 0, W, H); c.restore();
        if (v.t == 251){ try { if (audio && audio.fadeOut) audio.fadeOut(1.6); else audio.pause(); } catch (e) {} }
    }
    if (v.t == 345){
        //(스토리 데모) 스테이지 사이마다 이야기 장면 -> 끝나거나 SKIP 하면 다음 스테이지 / 마지막은 에필로그 뒤 메인화면
        if (!v.storyDone && window.GDStory && GDStory.has(gdStage) && GDStory.play(gdStage, function(){ v.storyDone = true; v.t = 344; })) return;
        if (gdStage < GD_STAGES.length){ gdNextStage(); return; }   //1·2단계 보스 격파 후 같은 기체·무기로 다음 구역에 바로 진입 (마지막 스테이지만 메인화면으로)
        //최고 점수 저장 (메인화면에 표시)
        try { var bs = parseInt(localStorage.getItem('best_score') || '0'); localStorage.setItem('current_score', gameScore); localStorage.setItem('current_time', gameTime); if (parseInt(gameScore) > bs){ localStorage.setItem('best_score', gameScore); localStorage.setItem('best_time', gameTime); localStorage.setItem('before_score', gameScore); localStorage.setItem('before_time', gameTime); } } catch (e) {}
        try { if (typeof $ != 'undefined') $("#GameCanvas").fadeOut(400); } catch (e) {}
        var toDev = false; try { toDev = sessionStorage.getItem('gd_dev') == '1'; } catch (e) {}   //개발자 주소로 시작했으면 개발자 메인으로
        setTimeout(function(){ location.replace(toDev ? 'main.html?dev' : 'main.html'); }, 450);
    }
}
//다음 스테이지: 점수/목숨/무기 강화는 그대로, 적·보스·시간은 처음부터 (한 단계 더 어렵게), 다시 출격
function gdNextStage(){
    gdStage++;
    gdVictory = null;
    gdFinalReset();
    if (gdStage >= 2){
        try {
            if (!window.__battleAudio) window.__battleAudio = audio;
            if (audio && audio.fadeOut) audio.fadeOut(0.8);
            audio = (window.gdStageTracks && gdStageTracks[gdStage]) ? gdStageTracks[gdStage]() : (gdStage >= 6 && window.gdStage6Track) ? gdStage6Track() : (gdStage >= 5 && window.gdStage4Track) ? gdStage4Track() : (gdStage >= 4 && window.gdStage5Track) ? gdStage5Track() : (gdStage >= 3 && window.gdStage3Track) ? gdStage3Track() : (window.__factoryTrack || GDMusic.track('factory', { volume: 0.62 })); audio.volume = 0.62;   //스테이지 03은 전용 곡
            audio.currentTime = 0; audio.play();
        } catch (e) {}
    }
    try { audio.currentTime = 0; audio.play(); } catch (e) {}
    gameTime = 0;
    enemy_boss_01_status = 0; enemy_boss_01_index = 0; enemy_boss_02_status = 0; enemy_boss_02_index = 0;
    warship = null; warshipDone = {}; foeShip = null; foeShipAt = 0;
    enemy_array = []; enemy_cnt = 0;
    eBullets = []; eLasers = []; capsules = []; gunShots = []; railShots = []; mgAcc = {};
    droneBeams = []; bombs = []; blasts = []; ionShots = []; pMissiles = []; slashes = []; clashFx = []; popText = [];
    shakeUntil = 0; playerInvulUntil = 0; dashInvulUntil = 0; gearFlashUntil = 0; camShotUntil = 600; camKick = 0;
    lastAutoFire = -999; lastRailShot = -99; lastWeaponFire = -99; lastSlash = -99; lastDirTap = { code: null, t: -99 }; lastGun = -99;
    dash = null; dashGhosts = []; playerLunge = null; playerKnock = null;
    nextCharge = 1500; nextCapsule = 700; nextWeaponItem = 0; nextJetWave = 0; nextMinor = 0; nextTank = 0; nextSentry = 0; nextReviveItem = 0; nextHealItem = 0;
    if (window.GDCity && GDCity.resetFactory) GDCity.resetFactory();
    gdStory.b1 = 0; gdStory.b2 = 0; gdStory.lv = 0;
    window.__gdLaunchSnd = false;
    ini_player_size = 5000; window.__gdLaunchT = 0; window.__gdStartVoice = false;   //다시 출격 연출(카메라 앞에서 날아 들어감)
    player_init();
    create_enemy();
}
//다시 시작하면 원래 상태/전투 곡으로
function gdFinalReset(){
    gdFinalStage = false; gdFinalBlast = null; finalBoss = null; fbLanes = null; fbBlades = []; gdProto = null; foeShip = null;
    if (window.__battleAudio && audio !== window.__battleAudio){ try { audio.pause(); } catch (e) {} audio = window.__battleAudio; }
}

//////////////////최종 보스: 거대하고 무섭게 생긴 중장갑 로봇 (자체 디자인)
// 뿔 달린 투구 + 붉은 세 줄 눈, 가슴 반응로(붉게 맥동), 거대한 어깨 장갑(왼쪽 미사일 포드/오른쪽 포신),
// 오른팔 회전 개틀링, 왼팔 거대한 갈퀴 칼날. 다가왔다 물러났다 하며 여러 공격을 번갈아 씀
var finalBoss = null, fbLanes = null, fbBlades = [], factoryBossImages = [], factoryBossSprites = [];
var FINAL_LIFE = 900;
//최종 보스 (자체 디자인): 사람 크기의 진홍색 장갑 검투 기체. 매우 빠르고 강함.
//양팔에 든 거대한 초승달 칼날 두 자루로 자주 달려들어 근접 공격 (칼을 들 때 먼저 베면 PARRY, 같이 휘두르면 CLASH)
//멀리 있을 때는 칼날을 던지거나(돌아오는 부메랑) 칼바람(빛 칼날 파동)을 날림
var FB_ATTACKS = ['melee', 'melee', 'melee', 'throw', 'wave', 'laser', 'missile'];   //순간이동(blink)은 아주 가끔만 따로
//큰 보스 그림(약 760px)을 매 프레임 작게 줄여 그리면 느려서, 화면에 그릴 크기에 맞게 미리 줄여 둔 그림을 씀.
//(크기는 1/4옥타브 단위로 묶어 저장, glow 를 주면 빛 번짐까지 한 번만 입혀 둠)
var gdSizedCache = [];
function gdSizedSprite(im, h, glow, blur){
    if (im.complete === false) return null;   //아직 받는 중인 그림은 저장하지 않음 (빈 그림이 굳는 것 방지)
    var iw = im.width || im.naturalWidth, ih = im.height || im.naturalHeight; if (!iw || !ih || !(h > 0)) return null;
    var th = Math.min(ih, Math.max(24, Math.round(Math.pow(2, Math.ceil(Math.log2(h * 1.15) * 4) / 4))));
    blur = glow ? (blur || 0) : 0;
    for (var i = 0; i < gdSizedCache.length; i++){ var e = gdSizedCache[i]; if (e.im === im && e.th === th && e.glow === glow && e.blur === blur) return e; }
    var tw = Math.max(1, Math.round(iw * th / ih)), pad = blur ? Math.ceil(blur * 1.6) : 0, cv = document.createElement('canvas');
    cv.width = tw + pad * 2; cv.height = th + pad * 2;
    var cx = cv.getContext('2d'); cx.imageSmoothingQuality = 'high';
    if (blur){ cx.shadowColor = glow; cx.shadowBlur = blur; }
    cx.drawImage(im, pad, pad, tw, th);
    var entry = { im: im, th: th, glow: glow, blur: blur, cv: cv, pad: pad };
    gdSizedCache.push(entry); if (gdSizedCache.length > 72) gdSizedCache.shift();
    return entry;
}
function gdDrawSized(c, im, x, y, w, h, glow, blur){
    var e = gdSizedSprite(im, h, glow, blur);
    if (!e){ c.drawImage(im, x, y, w, h); return; }
    var k = h / e.th, p = e.pad * k;
    c.drawImage(e.cv, x - p, y - p, w + p * 2, h + p * 2);
}
function gdKeyBossBackdrop(img){
    try {
        var scale = Math.min(1, 760 / Math.max(img.naturalWidth, img.naturalHeight));
        var cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(img.naturalWidth * scale)); cv.height = Math.max(1, Math.round(img.naturalHeight * scale));
        var cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(img, 0, 0, cv.width, cv.height);
        var im = cx.getImageData(0, 0, cv.width, cv.height), d = im.data, w = cv.width, h = cv.height, queue = new Uint32Array(w * h), head = 0, tail = 0;
        function removeWhite(n){
            var p = n * 4, r = d[p], g = d[p + 1], b = d[p + 2];
            if (d[p + 3] === 0 || Math.min(r, g, b) < 222 || Math.max(r, g, b) - Math.min(r, g, b) > 34) return;
            d[p + 3] = 0; queue[tail++] = n;
        }
        for (var x = 0; x < w; x++){ removeWhite(x); removeWhite((h - 1) * w + x); }
        for (var y = 1; y < h - 1; y++){ removeWhite(y * w); removeWhite(y * w + w - 1); }
        while (head < tail){ var q = queue[head++], qx = q % w, qy = (q / w) | 0;
            if (qx > 0) removeWhite(q - 1); if (qx + 1 < w) removeWhite(q + 1);
            if (qy > 0) removeWhite(q - w); if (qy + 1 < h) removeWhite(q + w);
        }
        var minX=w,minY=h,maxX=0,maxY=0;for(var yy=0;yy<h;yy++)for(var xx=0;xx<w;xx++)if(d[(yy*w+xx)*4+3]>0){minX=Math.min(minX,xx);minY=Math.min(minY,yy);maxX=Math.max(maxX,xx);maxY=Math.max(maxY,yy);}cx.putImageData(im,0,0);var pad=Math.max(8,Math.round(Math.max(maxX-minX,maxY-minY)*.035));minX=Math.max(0,minX-pad);minY=Math.max(0,minY-pad);maxX=Math.min(w,maxX+pad);maxY=Math.min(h,maxY+pad);var out=document.createElement('canvas');out.width=maxX-minX;out.height=maxY-minY;var ox=out.getContext('2d');ox.filter='saturate(.76) contrast(1.06)';ox.drawImage(cv,minX,minY,out.width,out.height,0,0,out.width,out.height);ox.filter='none';ox.globalCompositeOperation='source-atop';ox.globalAlpha=.055;ox.fillStyle='#a74850';ox.fillRect(0,0,out.width,out.height);ox.globalAlpha=1;ox.globalCompositeOperation='source-over';return out;
    } catch (err) { return img; }
}
['./img/boss03_cutout.png', './img/boss03_attack_cutout.png', './img/boss03_left_cutout.png'].forEach(function(src, i){
    var img = new Image(); factoryBossImages[i] = img;
    img.onload = function(){ factoryBossSprites[i] = gdKeyBossBackdrop(img); if (typeof drawScreen == 'function') drawScreen(); };
    img.src = src;
});
function drawFactoryBossArt(c,x,y,s,b){
    var idx=(b.pose===1||b.pose===2||b.atk==='throw')?1:((b.pose===3||b.dash||b.dodge)?2:0);
    var im=factoryBossSprites[idx]||factoryBossImages[idx];if(!im||!(im.width||im.naturalWidth))return false;
    var iw=im.width||im.naturalWidth,ih=im.height||im.naturalHeight,dh=s*1.72,dw=dh*iw/ih,cap=scrW()*.62;if(dw>cap){dh*=cap/dw;dw=cap;}
    var owner=b._owner||b,spacing=dh*.42,deathStep=b.dying?Math.floor((b.dying-2)/9):-1;if(!owner._blastNodes)owner._blastNodes=[];
    c.save();c.globalAlpha=b.dying?Math.max(0,1-b.dying/8):1;if(b.dodge)c.globalAlpha*=.72;c.translate(x,y);c.scale(b.face||1,1);
    var tilt=b.atk==='cross'?Math.sin(b.atkT*.55)*.14:(b.atk==='throw'?Math.sin(b.atkT*.3)*.08:Math.sin(b.t*.045)*.025);c.rotate(tilt);
    // 네 마디 몸통과 꼬리를 가진 주조 기계 사슬. 거울 배치한 두 보스에 각각 연결한다.
    for(var seg=4;seg>=1;seg--){var order=4-seg,px=-spacing*seg,py=Math.sin(b.t*.035+seg*.8)*dh*.05+seg*dh*.018;owner._blastNodes.push({x:x-(b.face||1)*spacing*seg,y:y+py,order:order});if(deathStep>=order)continue;c.save();c.translate(px,py);c.rotate(Math.sin(b.t*.035+seg)*.06);c.strokeStyle='#20151d';c.lineWidth=dh*.075;c.beginPath();c.moveTo(spacing*.22,0);c.lineTo(-spacing*.35,-py*.25);c.stroke();var sg=c.createLinearGradient(0,-dh*.13,0,dh*.13);sg.addColorStop(0,'#fb5648');sg.addColorStop(.28,'#b91827');sg.addColorStop(.68,'#5b111b');sg.addColorStop(1,'#171c24');c.fillStyle=sg;c.beginPath();c.moveTo(-dh*.20,-dh*.08);c.lineTo(-dh*.06,-dh*.15);c.lineTo(dh*.17,-dh*.10);c.lineTo(dh*.22,dh*.03);c.lineTo(dh*.11,dh*.13);c.lineTo(-dh*.15,dh*.11);c.lineTo(-dh*.23,dh*.015);c.closePath();c.fill();c.strokeStyle='#f26653';c.lineWidth=Math.max(2,dh*.014);c.stroke();c.fillStyle='#242a32';c.fillRect(-dh*.1,-dh*.11,dh*.2,dh*.22);c.strokeStyle='#d8a560';c.lineWidth=Math.max(1,dh*.008);for(var rib=-1;rib<=1;rib++){c.beginPath();c.moveTo(-dh*.075,rib*dh*.055);c.lineTo(dh*.075,rib*dh*.055);c.stroke();}c.globalAlpha=.94;c.drawImage(im,px-dw*.22,py-dh*.22,dw*.44,dh*.44);c.globalAlpha=b.dying?Math.max(0,1-b.dying/10):1;for(var side=-1;side<=1;side+=2){c.strokeStyle='#20242c';c.lineWidth=dh*.025;c.beginPath();c.moveTo(side*dh*.13,0);c.lineTo(side*dh*.23,dh*.08);c.lineTo(side*dh*.27,dh*.15);c.stroke();c.fillStyle='#ff493a';c.beginPath();c.arc(side*dh*.27,dh*.15,Math.max(2,dh*.014),0,Math.PI*2);c.fill();}c.restore();}
    owner._blastNodes.push({x:x,y:y,order:4});
    // 이미지 뒤의 붉은 이동 잔상
    c.globalCompositeOperation='lighter';c.globalAlpha*=.2;
    for(var streak=0;streak<6;streak++){var sy=-dh*.45+streak*dh*.18;c.strokeStyle=streak%2?'rgba(255,52,57,.5)':'rgba(255,175,105,.35)';c.lineWidth=Math.max(2,dh*.012);c.beginPath();c.moveTo(-dw*.56,sy);c.lineTo(-dw*(.15+streak*.03),sy-dh*.1);c.stroke();}
    c.globalAlpha=deathStep>=4?0:(b.dying?Math.max(0,1-b.dying/10):1);if(b.dodge)c.globalAlpha*=.72;if(deathStep<4)gdDrawSized(c,im,-dw/2,-dh*.68,dw,dh,b.hitFlash?'rgba(255,245,210,.95)':'rgba(255,35,65,.62)',b.hitFlash?30:22);
    // 원본 위에 새로 얹은 주조 장갑과 반응로: 게임 전용 실루엣 디테일
    c.globalCompositeOperation='source-over';c.fillStyle='#252a33';c.strokeStyle='#d44a41';c.lineWidth=Math.max(2,dh*.012);
    for(var side=-1;side<=1;side+=2){c.beginPath();c.moveTo(side*dw*.2,-dh*.43);c.lineTo(side*dw*.34,-dh*.48);c.lineTo(side*dw*.38,-dh*.3);c.lineTo(side*dw*.29,-dh*.24);c.closePath();c.fill();c.stroke();c.fillStyle='#e3a75d';c.beginPath();c.arc(side*dw*.28,-dh*.34,Math.max(2,dh*.018),0,Math.PI*2);c.fill();c.fillStyle='#252a33';}
    var coreY=-dh*.32,coreR=dh*.045;c.fillStyle='#260c14';c.beginPath();c.ellipse(0,coreY,coreR*1.6,coreR*1.2,0,0,Math.PI*2);c.fill();c.strokeStyle='rgba(255,116,76,.9)';c.lineWidth=Math.max(2,dh*.012);c.beginPath();c.ellipse(0,coreY,coreR*1.6,coreR*1.2,0,0,Math.PI*2);c.stroke();
    var glow=c.createRadialGradient(0,coreY,0,0,coreY,coreR*1.4);glow.addColorStop(0,'rgba(255,247,190,.95)');glow.addColorStop(.25,'rgba(255,76,46,.9)');glow.addColorStop(1,'rgba(255,28,60,0)');c.fillStyle=glow;c.beginPath();c.arc(0,coreY,coreR*1.4,0,Math.PI*2);c.fill();
    if(b.atk==='throw'&&b.atkT<35){c.globalCompositeOperation='lighter';c.globalAlpha=.55;c.strokeStyle='rgba(255,83,63,.8)';c.lineWidth=Math.max(2,dh*.01);c.beginPath();c.arc(0,coreY,coreR*(2+Math.sin(b.atkT*.5)*.4),0,Math.PI*2);c.stroke();}
    c.restore();return true;
}
function fbPt(px,py){var b=finalBoss,anchor=b&&b.factory?b.x-scrW()*.24:(b?b.x:0),face=b&&b.factory?-1:(b?b.face:1);return{x:anchor+px*(b?b.s:1)*face,y:(b?b.y:0)+py*(b?b.s:1)};}
function finalBossStart(){
    var e = foeMakeEnemy(13); if (!e) return;
    var W = theCanvas.clientWidth, H = theCanvas.clientHeight;
    var home = aimHome();
    var factory = gdStage >= 2, maxLife = window.__gdBlackTwins ? 3888 : (factory ? 2300 : FINAL_LIFE);   //(검은 쌍둥이 -10%) 4320 -> 3888 (한 대당 2160 -> 1944)   //(스테이지 05) 검은 쌍둥이 보스는 체력을 더 크게
    finalBoss = { e:e,t:0,life:maxLife,maxLife:maxLife,factory:factory,x:home.x,y:home.y,s:20,face:1,phase:'rise',atk:null,atkT:0,cool:60,last:null,hitFlash:0,dying:0,tx:W/2,ty:H*.38,trail:[],pose:0,twin:factory?{x:W*.74,y:home.y,t:0,atk:null,atkT:0,cool:95,pattern:0,face:1,pose:0}:null,_blastNodes:[] };
    if (window.__gdBlackTwins && factory){ finalBoss.blackTwins = true; window.__gdBlackTwins = false; }   //스테이지 05: 스테이지 01 최종 보스 2마리(검은색)가 동시에
    if (factory){   //(쌍둥이 따로) 두 대가 각자 체력·맞는 영역을 가짐: e = 왼쪽(A), e2 = 오른쪽(B). 둘 다 쓰러뜨려야 끝
        finalBoss.hpA = finalBoss.hpB = finalBoss.maxA = finalBoss.maxB = maxLife / 2; e.gdTwinSide = 'A';
        var e2 = foeMakeEnemy(13); if (e2){ e2.gdTwinSide = 'B'; e2.enemyx = home.x; e2.enemyy = home.y; e2.enemyw = 10; e2.enemyh = 10; e2.enemy_life = maxLife / 2; finalBoss.e2 = e2; }
    }
    fbBlades = [];
    e.enemyx = home.x; e.enemyy = home.y; e.enemyw = 10; e.enemyh = 10; e.enemy_life = maxLife;
    popText.push({ x: W / 2, y: H * 0.2, text: factory ? (finalBoss.blackTwins ? 'WARNING!!  BLACK GEMINI' : (window.__gdStage02SoloNext ? 'WARNING!!  SILVER REAPER' : 'WARNING!!  FOUNDRY TWINS')) : 'WARNING!!  NIGHTHAWK', t: 0, col: '#ff4a4a' });
    if (factory) gdCaption(FEM ? '쌍둥이 기체다! 양쪽에서 오는 레이저와 쌍검을 조심해!' : '쌍둥이 기체가 나타났다! 양쪽의 레이저와 낫 공격에 대비해!');
    try { alam_sound.currentTime = 0; alam_sound.play(); setTimeout(function(){ try { alam_sound.pause(); } catch (e2) {} }, 2000); } catch (err) {}
    if (!factory) setTimeout(function(){ if (finalBoss && !finalBoss.factory && status == 2) gdSyn.mech("appear"); }, 700);
    if (factory || gdStage == 2) gdSyn.robotLoad();   //외침 음성 미리 불러두기   //스테이지01 최종 보스: 알 수 없는 기계음을 내며 등장
    //플레이어: "저 녀석이 보스인가?" (최종 보스 때만)
    setTimeout(function(){
        if (!finalBoss) return;
        gdCaption(finalBoss.factory ? (FEM ? '두 기체가 동시에 공격해! 낫이 돌아오기 전에 피해!' : '두 놈이 협공한다! 부메랑 낫과 교차 돌진을 조심해!') : (FEM ? '잠깐! 저게 보스야?' : '저 녀석이 보스인가?'));
        if (ls_VColor == 'yellow'){ try { vboss_sound.currentTime = 0; vboss_sound.play(); } catch (e3) {} }
    }, 1800);
}
//(쌍둥이) 탄·칼날·레이저에 누가 쐈는지 표시 -> 한 대가 쓰러지면 그 녀석이 쏜 것만 화면에서 지움
function gdTwinShotTag(b, side){
    if (!b || b.hpA == null) return;
    for (var i = 0; i < eBullets.length; i++){ var q = eBullets[i]; if (q && !q.tw && q.owner === b.e) q.tw = side; }
    for (var j = 0; j < fbBlades.length; j++){ if (fbBlades[j] && !fbBlades[j].tw) fbBlades[j].tw = side; }
    for (var k = 0; k < eLasers.length; k++){ var L = eLasers[k]; if (L && !L.tw && (L.owner === b.e || L.owner == null)) L.tw = side; }
}
function gdTwinShotClear(side){
    var n = 0;
    function gone(q){ if (q && q.tw === side){ if (n++ < 24 && q.x != null) burst(q.x, q.y, '255,200,140', 4); return true; } return false; }
    eBullets = eBullets.filter(function(q){ return !gone(q); });
    fbBlades = fbBlades.filter(function(q){ return !gone(q); });
    eLasers = eLasers.filter(function(q){ return !(q && q.tw === side); });
    if (side == 'A') fbLanes = null;
}
//(쌍둥이) 한 대가 쓰러짐: 그 자리에서 폭발하고 사라짐, 남은 한 대와 계속 싸움
function gdTwinPos(b, side){ if (side == 'A') return { x: b.x - scrW() * 0.24, y: b.y }; return { x: b.twin ? b.twin.x : b.x + scrW() * 0.24, y: b.twin ? b.twin.y : b.y }; }
function gdTwinDown(b, side){
    if (side == 'A'){ b.deadA = true; b.atk = null; fbLanes = null; if (b.e){ b.e.gdState = null; b.e.gdRect = null; } }
    else { b.deadB = true; if (b.twin){ b.twin.atk = null; b.twin.dash = false; } if (b.e2) b.e2.gdRect = null; }
    gdTwinShotTag(b, "A"); gdTwinShotClear(side);   //쓰러진 녀석이 쏜 탄·칼날·레이저는 화면에서 사라짐
    var p = gdTwinPos(b, side), s = b.s || 120;
    for (var i = 0; i < 5; i++){ (function(k){ setTimeout(function(){ if (status != 2) return; burst(p.x + (Math.random() - 0.5) * s * 0.5, p.y - s * (0.1 + k * 0.12), '255,105,55', 22); burst(p.x, p.y - s * 0.3, '255,220,160', 9); }, k * 120); })(i); }
    try { explosion_sound.currentTime = 0; explosion_sound.play(); } catch (err) {}
    shakeUntil = Math.max(shakeUntil, gameTime + 18); camKick = Math.max(camKick, 0.12);
    popText.push({ x: p.x, y: p.y - s * 0.8, text: 'TWIN DOWN!', t: 0, col: '#ffb04a' });
    gameScore = parseInt(gameScore) + 3000;
    if (!(b.hpA <= 0 && b.hpB <= 0)) gdCaption(FEM ? '한 대 쓰러뜨렸어! 남은 한 대만 남았어!' : '한 놈 격파. 남은 한 놈을 끝내자!');
}
function finalBossDamage(dmg, side){
    var b = finalBoss; if (!b || b.dying || b.phase == 'rise') return;
    if (b.hpA != null && side){   //(쌍둥이) 맞은 쪽 체력만 깎임
        if (side == 'A' && gameTime < (b.dodgeInvulUntil || 0)) return;   //(왼쪽) 회피 중에는 안 맞음
        var k = side == 'A' ? 'hpA' : 'hpB'; if (b[k] <= 0) return;
        b[k] -= Math.max(0.5, dmg); if (side == 'B') b.hitFlashB = 4; else b.hitFlash = 4;
        if (b[k] <= 0){ b[k] = 0; gdTwinDown(b, side); }
        b.life = b.hpA + b.hpB;
        if (b.hpA <= 0 && b.hpB <= 0){
            b.life = 0; b.dying = 1; b.atk = null; eLasers = []; fbLanes = null; fbBlades = []; b.e.gdState = null;
            gameScore = parseInt(gameScore) + 10000;
            gdCaption(FEM ? '쓰러뜨렸어...! 우리가 이겼어!' : '끝났다. 우리가 이겼다.');
        }
        return;
    }
    if (gameTime < (b.dodgeInvulUntil || 0)) return;   //회피 중에는 안 맞음 (플레이어 회피처럼)
    b.life -= Math.max(0.5, dmg); b.hitFlash = 4;
    if (b.life <= 0){
        b.life = 0; b.dying = 1; b.atk = null; eLasers = []; fbLanes = null; fbBlades = []; b.e.gdState = null;
        gameScore = parseInt(gameScore) + 10000;
        gdCaption(FEM ? '쓰러뜨렸어...! 우리가 이겼어!' : '끝났다. 우리가 이겼다.');
    }
}
//초승달 칼날 그리기 (손 위치에서 방향 a 로, 반지름 R). 바깥은 검은 금속, 안쪽 톱니, 날 끝은 붉게 빛남
//회전하는 원형 톱날 (보스가 던진 날개 방패): 어두운 금속 원판 + 달아오른 붉은 톱니 + 회전 잔상 + 가운데 금색 축
function drawSawBlade(c, x, y, a, R){
    c.save(); c.translate(x, y);
    c.globalCompositeOperation = 'lighter';
    var gl = c.createRadialGradient(0, 0, R * .6, 0, 0, R * 1.35); gl.addColorStop(0, 'rgba(255,70,40,.32)'); gl.addColorStop(1, 'rgba(255,70,40,0)'); c.fillStyle = gl; c.beginPath(); c.arc(0, 0, R * 1.35, 0, 7); c.fill();   //톱니 둘레 열기
    c.strokeStyle = 'rgba(255,140,90,.35)'; c.lineWidth = R * .07; for (var s = 0; s < 3; s++){ c.beginPath(); c.arc(0, 0, R * (1.02 + s * .05), a * 1.0 + s * 2.1, a + s * 2.1 + 1.1); c.stroke(); }   //회전 잔상 호
    c.globalCompositeOperation = 'source-over';
    c.rotate(a);
    var N = 14; c.beginPath();
    for (var i = 0; i < N; i++){ var a0 = i / N * Math.PI * 2, a1 = (i + .62) / N * Math.PI * 2, a2 = (i + 1) / N * Math.PI * 2; c.lineTo(Math.cos(a0) * R * .8, Math.sin(a0) * R * .8); c.lineTo(Math.cos(a1) * R, Math.sin(a1) * R); c.lineTo(Math.cos(a2) * R * .8, Math.sin(a2) * R * .8); }
    c.closePath();
    var mg = c.createRadialGradient(-R * .25, -R * .25, R * .1, 0, 0, R); mg.addColorStop(0, '#6a6e78'); mg.addColorStop(.6, '#2a2c34'); mg.addColorStop(1, '#15161b'); c.fillStyle = mg; c.fill();
    c.strokeStyle = 'rgba(255,90,60,.9)'; c.lineWidth = R * .05; c.stroke();   //달아오른 톱니 날
    c.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = R * .06; c.beginPath(); c.arc(0, 0, R * .62, 0, 7); c.stroke();
    for (var j = 0; j < 4; j++){ c.save(); c.rotate(j * Math.PI / 2); c.fillStyle = 'rgba(10,10,14,.85)'; c.beginPath(); c.moveTo(R * .2, -R * .05); c.quadraticCurveTo(R * .45, -R * .2, R * .55, R * .04); c.lineTo(R * .42, R * .08); c.quadraticCurveTo(R * .36, -R * .06, R * .2, R * .05); c.closePath(); c.fill(); c.restore(); }   //원판의 휘어진 구멍
    var hub = c.createRadialGradient(-R * .05, -R * .05, 0, 0, 0, R * .2); hub.addColorStop(0, '#fff0b0'); hub.addColorStop(.5, '#d8a030'); hub.addColorStop(1, '#6a4010'); c.fillStyle = hub; c.beginPath(); c.arc(0, 0, R * .2, 0, 7); c.fill();   //금색 축
    c.strokeStyle = 'rgba(255,255,255,.35)'; c.lineWidth = R * .04; c.beginPath(); c.arc(0, 0, R * .74, -2.4, -1.2); c.stroke();   //금속 반사
    c.restore();
}
function drawCrescent(c, x, y, a, R, glowA){
    c.save(); c.translate(x, y); c.rotate(a);
    c.beginPath();
    c.arc(0, 0, R, -1.25, 1.25);
    c.arc(-R * 0.594, 0, R * 1.314, 0.807, -0.807, true);   //안쪽 호: 양 끝 뾰족, 가운데 두께 약 0.28R
    c.closePath();
    var g = c.createLinearGradient(0, -R, 0, R); g.addColorStop(0, '#5d6170'); g.addColorStop(0.5, '#262833'); g.addColorStop(1, '#4a4e5c');
    c.fillStyle = g; c.fill();
    c.strokeStyle = 'rgba(15,15,20,0.9)'; c.lineWidth = R * 0.02; c.stroke();
    //안쪽 톱니 (밝은 회색 줄무늬)
    c.strokeStyle = 'rgba(215,220,230,0.8)'; c.lineWidth = R * 0.03;
    for (var i = -4; i <= 4; i++){ var aa = i * 0.16, ix = -R * 0.594 + Math.cos(aa) * R * 1.314, iy = Math.sin(aa) * R * 1.314; c.beginPath(); c.moveTo(ix, iy); c.lineTo(ix + R * 0.09, iy * 0.97); c.stroke(); }   //안쪽 날 톱니
    //날 끝 빛
    c.globalCompositeOperation = 'lighter';
    c.strokeStyle = 'rgba(255,60,50,' + glowA + ')'; c.lineWidth = R * 0.035;
    c.beginPath(); c.arc(0, 0, R, -1.2, 1.2); c.stroke();
    c.restore();
}
//보스 그리기 (원점 = 골반, 단위 = 몸 높이). pose: 0 평소, 1 칼 들어올림(예고), 2 베기, 3 질주(칼을 뒤로)
//(자체 디자인) 매끈한 곡면의 광택 진홍 장갑 + 드러난 회색 기계 골격 + 금색 관절, 등 뒤로 솟은 곡면 날개 장갑, 양손 초승달 칼날
//(스테이지4 중간 보스 검은 쌍둥이 격파) 두 기체 곳곳에서 연쇄 폭발 -> 커다란 불덩이 + 하얀 섬광 + 충격파 링 + 파편
function gdTwinsBigBlast(c, b, age, W, H){
    var pts = [{ x: b.x, y: b.y, s: b.s }]; if (b.twin && b.twin.x != null) pts.push({ x: b.twin.x, y: b.twin.y, s: b.twin.s || b.s * 0.8 });
    var fb = b._bigFx || (b._bigFx = { balls: [], rings: [] });
    //연쇄 폭발 (0~70): 몸 곳곳에서 작은 폭발이 잇따라
    if (age >= 0 && age < 70 && age % 4 === 0){
        pts.forEach(function(p){
            var px = p.x + (Math.random() - 0.5) * p.s * 0.9, py = p.y + (Math.random() - 0.3) * p.s * 0.9;
            fb.balls.push({ x: px, y: py, r: p.s * (0.12 + Math.random() * 0.12), t: 0, life: 22 });
            burst(px, py, '255,130,60', 14); burst(px, py, '255,235,190', 6);
        });
        shakeUntil = Math.max(shakeUntil, gameTime + 6); camKick = Math.max(camKick || 0, 0.4);
        if (age % 12 === 0){ try { explosion_sound.currentTime = 0; explosion_sound.play(); } catch (e) {} }
    }
    //마지막 대폭발 (72): 두 기체가 한꺼번에 크게 터짐
    if (age === 72){
        pts.forEach(function(p){
            fb.balls.push({ x: p.x, y: p.y, r: p.s * 0.75, t: 0, life: 46, big: 1 });
            fb.rings.push({ x: p.x, y: p.y, r: p.s * 0.2, t: 0, life: 40, max: p.s * 2.4 });
            fb.rings.push({ x: p.x, y: p.y, r: p.s * 0.1, t: -8, life: 40, max: p.s * 1.6 });
            burst(p.x, p.y, '255,120,50', 60); burst(p.x, p.y, '255,240,210', 30); burst(p.x, p.y, '150,120,255', 20);
        });
        fb.flash = 14; shakeUntil = Math.max(shakeUntil, gameTime + 40); camKick = Math.max(camKick || 0, 1.6);
        try { crash01_sound.currentTime = 0; crash01_sound.play(); } catch (e) {}
        try { explosion_sound.currentTime = 0; explosion_sound.play(); } catch (e) {}
        try { gdVibrate(300); } catch (e) {}
    }
    c.save(); c.globalCompositeOperation = 'lighter';
    for (var i = fb.balls.length - 1; i >= 0; i--){
        var q = fb.balls[i]; q.t++; if (q.t > q.life){ fb.balls.splice(i, 1); continue; }
        var k = q.t / q.life, r = q.r * (0.6 + k * (q.big ? 1.6 : 0.9)), a = 1 - k;
        var g = c.createRadialGradient(q.x, q.y, 0, q.x, q.y, r);
        g.addColorStop(0, 'rgba(255,250,230,' + a + ')'); g.addColorStop(0.35, 'rgba(255,170,70,' + (a * 0.9) + ')'); g.addColorStop(0.7, 'rgba(220,60,30,' + (a * 0.5) + ')'); g.addColorStop(1, 'rgba(80,10,10,0)');
        c.fillStyle = g; c.beginPath(); c.arc(q.x, q.y, r, 0, Math.PI * 2); c.fill();
    }
    for (var j = fb.rings.length - 1; j >= 0; j--){
        var R = fb.rings[j]; R.t++; if (R.t > R.life){ fb.rings.splice(j, 1); continue; } if (R.t < 0) continue;
        var kr = R.t / R.life, rr = R.r + (R.max - R.r) * (1 - Math.pow(1 - kr, 2));
        c.strokeStyle = 'rgba(255,220,170,' + (1 - kr) + ')'; c.lineWidth = 10 * (1 - kr) + 2; c.beginPath(); c.arc(R.x, R.y, rr, 0, Math.PI * 2); c.stroke();
    }
    c.restore();
    if (fb.flash > 0){ c.save(); c.fillStyle = 'rgba(255,248,230,' + (fb.flash / 14) + ')'; c.fillRect(0, 0, W, H); c.restore(); fb.flash--; }
}
function drawFinalBoss(c, x, y, s, t, b){
    if(b&&b.factory&&b.blackTwins){   /*(스테이지 05) 스테이지 01 최종 보스 그림 2개를 동시에: 둘 다 검은색*/
        var gapB=scrW()*.24,ownB=b;ownB._blastNodes=[];var x2=b.twin?b.twin.x:x+gapB,y2=b.twin?b.twin.y:y;
        var ldB=Object.assign({},b,{factory:false,blackTwins:false,black:true,dying:0,face:-1,_owner:ownB,wingOff:fbBlades.some(function(o){return o.own!=='B';})}),ecB=Object.assign({},b,{factory:false,blackTwins:false,black:true,dying:0,face:1,_owner:ownB,wingOff:fbBlades.some(function(o){return o.own==='B';}),pose:b.twin&&b.twin.pose!=null?b.twin.pose:b.pose,atk:b.twin&&b.twin.atk,atkT:b.twin&&b.twin.atkT,t:b.twin?b.twin.t:b.t});
        ecB.hitFlash=b.hitFlashB||0;if(!b.deadA)drawFinalBoss(c,x-gapB,y,s*.78,ldB.t,ldB);if(!b.deadB)drawFinalBoss(c,x2,y2,s*.78,ecB.t,ecB);   /*(쌍둥이) 쓰러진 쪽은 안 그림*/
        for(var bi=0;bi<5;bi++){ownB._blastNodes.push({x:x-gapB+Math.sin(bi*2.1)*s*.25,y:y-s*(.1+bi*.12),order:bi});ownB._blastNodes.push({x:x2+Math.sin(bi*1.7)*s*.25,y:y2-s*(.1+bi*.12),order:bi});}
        return;}
    var face = b ? b.face : 1, pose = b ? b.pose : 0, pulse = 0.5 + 0.5 * Math.sin(t * 0.12);
    var rage = b && b.life < (b.maxLife || FINAL_LIFE) / 2;
    if(b&&b.factory){var gap=scrW()*.24,owner=b;owner._blastNodes=[];var lead=Object.assign({},b,{face:-1,_owner:owner}),echo=Object.assign({},b,{face:1,_owner:owner,pose:b.twin&&b.twin.pose!=null?b.twin.pose:b.pose,atk:b.twin&&b.twin.atk,atkT:b.twin&&b.twin.atkT,t:b.twin?b.twin.t:b.t});echo.hitFlash=b.hitFlashB||0;if(!b.deadA)drawFactoryBossArt(c,x-gap,y,s*.78,lead);if(!b.deadB)drawFactoryBossArt(c,b.twin?b.twin.x:x+gap,b.twin?b.twin.y:y,s*.78,echo);return;}
    c.save(); c.translate(x, y); c.scale(s * face, s);
    c.lineJoin = 'round'; c.lineCap = 'round';
    //곡면 장갑: pts = [시작점, [제어점, 끝점], [제어점, 끝점] ...] (quadratic) -> 광택 진홍 + 윤곽 + 흰 반사광
    function shell(pts, opt){
        opt = opt || {};
        c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
        var y0 = pts[0][1], y1 = pts[0][1], x0 = pts[0][0], x1 = pts[0][0];
        for (var i = 1; i < pts.length; i++){
            var q = pts[i]; c.quadraticCurveTo(q[0], q[1], q[2], q[3]);
            y0 = Math.min(y0, q[3]); y1 = Math.max(y1, q[3]); x0 = Math.min(x0, q[2]); x1 = Math.max(x1, q[2]);
        }
        c.closePath();
        var g = c.createLinearGradient(x0, y0, x1 * 0.3 + x0 * 0.7, y1);
        if (b && b.black){   /*검은색 장갑*/
            if (opt.dark){ g.addColorStop(0, '#2a2c34'); g.addColorStop(1, '#07080a'); }
            else { g.addColorStop(0, '#5a5f6e'); g.addColorStop(0.3, '#2b2e37'); g.addColorStop(0.75, '#111217'); g.addColorStop(1, '#050507'); }
        } else if (opt.dark){ g.addColorStop(0, '#9a1d24'); g.addColorStop(1, '#3d080c'); }
        else { g.addColorStop(0, '#ff4d4f'); g.addColorStop(0.3, '#d61f28'); g.addColorStop(0.75, '#8e1018'); g.addColorStop(1, '#4a070c'); }
        c.fillStyle = g; c.fill();
        c.strokeStyle = 'rgba(30,4,8,0.9)'; c.lineWidth = 0.006; c.stroke();
        //광택 반사 (윗부분에 부드러운 흰 띠)
        if (!opt.noGloss){
            c.save(); c.clip();
            var gl = c.createLinearGradient(x0, y0, x0, y0 + (y1 - y0) * 0.45);
            gl.addColorStop(0, 'rgba(255,235,235,0.55)'); gl.addColorStop(1, 'rgba(255,235,235,0)');
            c.fillStyle = gl; c.fillRect(x0, y0, (x1 - x0) * 0.6, (y1 - y0) * 0.45);
            c.restore();
        }
    }
    //기계 골격 (회색 금속 관/뼈대)
    function frame(x0, y0, x1, y1, w){
        c.strokeStyle = '#2a2c33'; c.lineWidth = w; c.beginPath(); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke();
        c.strokeStyle = 'rgba(150,155,170,0.6)'; c.lineWidth = w * 0.3; c.beginPath(); c.moveTo(x0 - w * 0.15, y0); c.lineTo(x1 - w * 0.15, y1); c.stroke();
    }
    function gold(px, py, r){
        var g = c.createRadialGradient(px - r * 0.3, py - r * 0.3, 0, px, py, r); g.addColorStop(0, '#ffe08a'); g.addColorStop(0.6, '#d39a2a'); g.addColorStop(1, '#6e4a10');
        c.fillStyle = g; c.beginPath(); c.arc(px, py, r, 0, Math.PI * 2); c.fill();
        c.strokeStyle = 'rgba(40,25,5,0.8)'; c.lineWidth = r * 0.25; c.beginPath(); c.arc(px, py, r * 0.55, 0, Math.PI * 2); c.stroke();
    }
    var crouch = pose == 3 ? 0.05 : (pose == 1 ? 0.03 : 0);
    var flap = Math.sin(t * 0.05) * 0.02;
    //---------- 1. 등 뒤 곡면 날개 장갑 (위로 솟음) ----------
    // (날개 방패를 던져 톱날처럼 날아가는 동안에는 등 뒤 날개가 없음 -> 돌아오면 다시 붙음)
    var wingOff = b ? (b.wingOff != null ? b.wingOff : fbBlades.length > 0) : false;
    if (!wingOff) [-1, 1].forEach(function(k){
        var up = pose == 1 ? -0.05 : (pose == 3 ? 0.04 : 0);
        shell([[k * 0.12, -0.36 + crouch], [k * 0.2, -0.7 + up + flap, k * 0.3, -0.78 + up + flap], [k * 0.38, -0.74 + up, k * 0.34, -0.5 + up], [k * 0.3, -0.36, k * 0.18, -0.3 + crouch]], { dark: true });
        c.fillStyle = 'rgba(20,20,26,0.85)';   //날개 안쪽 어두운 유리면
        c.beginPath(); c.moveTo(k * 0.2, -0.42 + crouch); c.quadraticCurveTo(k * 0.25, -0.66 + up, k * 0.3, -0.7 + up + flap); c.quadraticCurveTo(k * 0.32, -0.55 + up, k * 0.26, -0.4); c.closePath(); c.fill();
    });
    //---------- 2. 다리: 회색 골격 위에 곡면 장갑 (가는 허벅지 -> 넓게 퍼지는 정강이 -> 갈퀴 발) ----------
    [-1, 1].forEach(function(k){
        var st = pose == 3 ? k * 0.06 : 0, kx = k * 0.1 + st;
        frame(k * 0.06, 0.0, kx, 0.22, 0.04);
        frame(kx, 0.22, k * 0.1 + st * 0.6, 0.44, 0.035);
        shell([[k * 0.04, -0.02], [k * 0.14, -0.04, k * 0.15, 0.04], [k * 0.15 + st, 0.12, k * 0.12 + st, 0.19], [k * 0.07, 0.12, k * 0.04, -0.02]]);   //허벅지 장갑
        gold(kx, 0.225, 0.03);                                                                                                                     //무릎 금색 관절
        shell([[kx - k * 0.03, 0.25], [kx + k * 0.12, 0.24, kx + k * 0.09, 0.31], [kx + k * 0.06, 0.4, kx + k * 0.02, 0.45], [kx - k * 0.05, 0.36, kx - k * 0.03, 0.25]]);   //정강이 (바깥으로 휜 곡면)
        shell([[kx + k * 0.06, 0.27], [kx + k * 0.16, 0.28, kx + k * 0.12, 0.36]], { dark: true, noGloss: true });                                   //정강이 지느러미
        //발: 회색 갈퀴 3개
        c.fillStyle = '#25272e';
        c.beginPath(); c.moveTo(kx - k * 0.06, 0.45); c.lineTo(kx + k * 0.09, 0.45); c.lineTo(kx + k * 0.15, 0.5); c.lineTo(kx - k * 0.08, 0.5); c.closePath(); c.fill();
        for (var q = 0; q < 3; q++){ var fx = kx - k * 0.05 + k * q * 0.07; c.beginPath(); c.moveTo(fx - 0.016, 0.5); c.lineTo(fx + 0.016, 0.5); c.lineTo(fx + k * 0.025, 0.55); c.closePath(); c.fill(); }
        shell([[kx - k * 0.02, 0.44], [kx + k * 0.06, 0.42, kx + k * 0.08, 0.47], [kx + k * 0.02, 0.49, kx - k * 0.02, 0.44]], { noGloss: true });   //발등 덮개
    });
    c.save(); c.translate(0, crouch);
    //---------- 3. 허리 골격 + 몸통 곡면 장갑 ----------
    frame(0, 0.02, 0, -0.2, 0.08);
    for (var r = 0; r < 3; r++){ c.strokeStyle = '#1c1d23'; c.lineWidth = 0.008; c.beginPath(); c.moveTo(-0.045, -0.04 - r * 0.05); c.lineTo(0.045, -0.04 - r * 0.05); c.stroke(); }   //허리 마디
    shell([[-0.06, 0.0], [0, 0.12, 0.06, 0.0], [0, 0.04, -0.06, 0.0]], { noGloss: true });   //골반 앞판
    //가슴: 양쪽 곡면 판이 가운데로 모이는 V 자
    shell([[-0.02, -0.44], [-0.22, -0.48, -0.24, -0.36], [-0.2, -0.22, -0.06, -0.12], [-0.02, -0.28, -0.02, -0.44]]);
    shell([[0.02, -0.44], [0.22, -0.48, 0.24, -0.36], [0.2, -0.22, 0.06, -0.12], [0.02, -0.28, 0.02, -0.44]]);
    //가슴 유리면 (헤드라이트처럼 빛나는 투명 패널 - 금빛)
    c.save(); c.globalCompositeOperation = 'lighter';
    [-1, 1].forEach(function(k){
        c.fillStyle = 'rgba(255,215,140,' + (0.35 + 0.3 * pulse) + ')';
        c.beginPath(); c.moveTo(k * 0.05, -0.4); c.quadraticCurveTo(k * 0.18, -0.42, k * 0.2, -0.34); c.quadraticCurveTo(k * 0.12, -0.33, k * 0.05, -0.36); c.closePath(); c.fill();
    });
    c.drawImage(bulletSprite('255,80,50'), -0.045, -0.29, 0.09, 0.09);   //가슴 가운데 붉은 동력 빛
    c.restore();
    //---------- 4. 머리: 가운데 높은 볏 + 양쪽으로 날카롭게 솟은 투구, 빛나는 눈, 은색 얼굴 ----------
    var hy = -0.46;
    c.fillStyle = '#8e939f'; c.beginPath(); c.moveTo(-0.035, hy - 0.02); c.lineTo(0.035, hy - 0.02); c.lineTo(0.02, hy + 0.02); c.lineTo(-0.02, hy + 0.02); c.closePath(); c.fill();   //턱(은색)
    shell([[-0.05, hy - 0.02], [-0.075, hy - 0.1, -0.04, hy - 0.15], [0, hy - 0.17, 0.04, hy - 0.15], [0.075, hy - 0.1, 0.05, hy - 0.02], [0, hy - 0.05, -0.05, hy - 0.02]]);
    shell([[-0.015, hy - 0.15], [0, hy - 0.3, 0.015, hy - 0.15]], { noGloss: true });   //가운데 볏
    shell([[-0.05, hy - 0.12], [-0.1, hy - 0.2, -0.09, hy - 0.26], [-0.07, hy - 0.17, -0.035, hy - 0.14]], { noGloss: true });   //왼 투구 날
    shell([[0.05, hy - 0.12], [0.1, hy - 0.2, 0.09, hy - 0.26], [0.07, hy - 0.17, 0.035, hy - 0.14]], { noGloss: true });
    c.fillStyle = '#121318'; c.beginPath(); c.moveTo(-0.042, hy - 0.1); c.lineTo(0.042, hy - 0.1); c.lineTo(0.03, hy - 0.05); c.lineTo(-0.03, hy - 0.05); c.closePath(); c.fill();
    c.save(); c.globalCompositeOperation = 'lighter';
    var eyeRGB = rage ? '255,70,60' : '110,210,255';
    c.strokeStyle = 'rgba(' + eyeRGB + ',0.95)'; c.lineWidth = 0.011;
    c.beginPath(); c.moveTo(-0.034, hy - 0.085); c.lineTo(-0.01, hy - 0.07); c.moveTo(0.034, hy - 0.085); c.lineTo(0.01, hy - 0.07); c.stroke();
    c.drawImage(bulletSprite(eyeRGB), -0.055, hy - 0.105, 0.11, 0.055);
    c.restore();
    //---------- 5. 어깨: 둥글게 감싼 곡면 장갑 + 금색 관절 ----------
    [-1, 1].forEach(function(k){
        shell([[k * 0.15, -0.46], [k * 0.3, -0.52, k * 0.33, -0.4], [k * 0.3, -0.32, k * 0.2, -0.33], [k * 0.16, -0.38, k * 0.15, -0.46]]);
        gold(k * 0.25, -0.38, 0.022);
    });
    c.restore();
    //---------- 6. 팔(골격 + 곡면 팔뚝 장갑) + 초승달 칼날 ----------
    //포즈: 0 평소, 1 칼 들어올림, 2 베기, 3 질주(뒤로), 4 지켜보기(양팔을 앞으로 모아 칼을 X자로 겨눔)
    var armA = [0.35, -2.1, 1.25, 1.9, 1.9][pose], bladeA = [0.9, -2.4, 0.4, 2.7, -3.0][pose];
    var sway = Math.sin(t * 0.08) * 0.08;
    [-1, 1].forEach(function(k){
        c.save(); c.translate(k * 0.26, -0.38 + crouch);
        c.scale(k, 1); c.rotate(armA * 0.5 + sway * k);
        frame(0, 0, 0, 0.15, 0.04);
        gold(0, 0.15, 0.022);
        shell([[-0.04, 0.13], [0.06, 0.12, 0.055, 0.2], [0.05, 0.28, 0.0, 0.29], [-0.05, 0.24, -0.04, 0.13]]);   //팔뚝 곡면 장갑
        c.fillStyle = '#30323a'; c.fillRect(-0.03, 0.27, 0.06, 0.045);   //손
        c.fillStyle = '#d8a63a'; for (var fg = 0; fg < 3; fg++) c.fillRect(-0.025 + fg * 0.02, 0.305, 0.012, 0.022);   //금색 손가락
        drawCrescent(c, 0.0, 0.3, bladeA * 0.5 + 0.3, 0.32, 0.5 + 0.45 * pulse);
        c.restore();
    });
    if (b && b.hitFlash > 0){ c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.35; c.drawImage(bulletSprite('255,160,140'), -0.3, -0.7, 0.6, 1.2); }
    c.restore();
}
// 두 번째 기체가 독립된 주기로 레이저, 왕복 낫, 근접 대시를 섞어 협공
function gdTwinBossUpdate(b,W,H,pc,e,rage){
    var q=b.twin;if(!q)return;if(b.deadB){q.atk=null;q.dash=false;return;}q.t++;q.face=1;   /*(쌍둥이) 오른쪽이 쓰러지면 공격 안 함*/
    var restX=W*.74+Math.sin(q.t*.012)*W*.035,restY=b.y+Math.sin(q.t*.028)*H*.035;
    if(b.phase!=='fight'){q.x=restX;q.y=b.y;q.atk=null;q.pose=0;return;}
    if(!q.atk){q.x+=(restX-q.x)*.07;q.y+=(restY-q.y)*.08;q.pose=0;if(--q.cool>0)return;q.pattern=(q.pattern+1)%3;q.atk=['laser','throw','dash'][q.pattern];q.atkT=0;q.hit=false;}
    q.atkT++;
    if(q.atk==='laser'){q.pose=1;if(q.atkT===8){(function(twin){eLasers.push({owner:null,big:true,posFn:function(){return finalBoss&&finalBoss.twin===twin&&!finalBoss.dying&&!finalBoss.deadB?{x:twin.x,y:twin.y-twin.s*.45}:null;},t:0,ang:null,hit:false,w:34,ch:52,fire:34,rgb:'255,45,130'});})(q);gdEnemySfx('lcharge');}if(q.atkT>92){q.atk=null;q.cool=rage?48:78;}}
    else if(q.atk==='throw'){q.pose=2;if(q.atkT===8||q.atkT===29){for(var k=-1;k<=1;k+=2){var a=angTo(q.x,q.y,pc.x,pc.y)+k*.28;fbBlades.push({x:q.x+k*q.s*.24,y:q.y-q.s*.2,vx:Math.cos(a)*10.5,vy:Math.sin(a)*10.5,t:0,spin:0,back:false,hit:false,originX:q.x,originY:q.y,own:'B'});}try{sword_sound.currentTime=0;sword_sound.play();}catch(err){}}if(q.atkT>78){q.atk=null;q.cool=rage?40:68;}}
    else if(q.atk==='dash'){if(q.atkT<10){q.pose=1;q.x+=(restX-q.x)*.12;q.y+=(H*.32-q.y)*.12;}else if(q.atkT<27){q.pose=3;q.dash=true;q.x+=(pc.x-q.x)*.34;q.y+=(pc.y-H*.14-q.y)*.3;if(!q.hit&&Math.hypot(q.x-pc.x,q.y-pc.y)<playerWidth*.4+q.s*.72){q.hit=true;hitPlayerBy(e);burst(pc.x,pc.y,'255,90,70',18);}}else{q.dash=false;q.x+=(restX-q.x)*.18;q.y+=(restY-q.y)*.18;if(q.atkT>39){q.atk=null;q.cool=rage?42:72;}}}
}
//보스 움직임/공격: 매우 빠르게 화면을 누비다가 자주 달려들어 양손 칼날로 베기
function gdFinalThrust(c, b, alpha){
    var sp = Math.sqrt(Math.pow(b.x - (b._tpx == null ? b.x : b._tpx), 2) + Math.pow(b.y - (b._tpy == null ? b.y : b._tpy), 2));
    b._tpx = b.x; b._tpy = b.y;
    b._tk = (b._tk == null ? 0.5 : b._tk) * 0.85 + Math.min(1, 0.45 + sp * 0.05) * 0.15;   //움직임 세기 (부드럽게)
    var s = b.s, k0 = b._tk, A = alpha == null ? 1 : alpha;
    c.save(); c.globalCompositeOperation = 'lighter';
    for (var side = -1; side <= 1; side += 2){
        var nx = b.x + side * 0.27 * s, ny = b.y - 0.4 * s, dx = side * 0.33, dy = 1, dl = Math.sqrt(dx * dx + dy * dy); dx /= dl; dy /= dl;
        var L = s * (0.35 + 0.45 * k0) * (0.85 + 0.15 * Math.sin(b.t * 0.9 + side));
        for (var i = 0; i <= 6; i++){
            var q = i / 6, px = nx + dx * L * q, py = ny + dy * L * q, r = s * (0.1 * (1 - q) + 0.03) * (0.9 + 0.2 * Math.random());
            c.globalAlpha = A * (1 - q * 0.85) * (0.55 + 0.45 * k0);
            c.drawImage(bulletSprite('255,140,50'), px - r * 1.3, py - r * 1.3, r * 2.6, r * 2.6);
            if (q < 0.45){ var r2 = r * 0.55; c.drawImage(bulletSprite('190,225,255'), px - r2, py - r2, r2 * 2, r2 * 2); }   //가운데 뜨거운 푸른 불꽃
        }
    }
    c.restore();
}
function finalBossUpdate(){
    var b = finalBoss; if (!b || status != 2) return;
    gdEnsureListed(b.e, b.dying);
    var W = theCanvas.clientWidth, H = theCanvas.clientHeight, c = Context3, pc = playerCenter(), e = b.e;
    b.t++;
    var rage = b.life < (b.maxLife || FINAL_LIFE) / 2, spd = b.__gdStage02Solo ? (rage ? 1.25 : 1.0) : (rage ? (b.factory ? 1.75 : 1.35) : (b.factory ? 1.25 : 1));   //스테이지02 최종 보스는 조금 느리게(난이도 완화)
    //크기: 사람만 한 크기, 가까이(화면 아래) 올수록 크게
    //(작게) 플레이어보다 조금 큰 정도: 멀면 약간 작게, 가까우면 플레이어의 약 1.2배
    function sizeAt(yy){ var d = Math.max(0, Math.min(1, (yy - H * 0.25) / (H * 0.5))); return 105 + 60 * d; }
    if (b.phase == 'rise'){
        //도로 끝에서 빛과 함께 착지하듯 날아옴
        var k = Math.min(1, b.t / 120), ek = 1 - Math.pow(1 - k, 3), home = aimHome();
        b.x = home.x + (W / 2 - home.x) * ek; b.y = home.y + (H * 0.36 - home.y) * ek; b.pose = 3;
        if (k >= 1){ b.phase = 'fight'; b.pose = 0; b.cool = 40; shakeUntil = Math.max(shakeUntil, gameTime + 12); try { crash01_sound.currentTime = 0; crash01_sound.play(); } catch (err) {} }
    }
    b.s = sizeAt(b.y);
    if(b.factory&&b.twin&&!b.dying){b.twin.s=b.s*.78;gdTwinShotTag(b,"A");gdTwinBossUpdate(b,W,H,pc,e,rage);gdTwinShotTag(b,"B");}   /*(쌍둥이) 이번에 새로 쏜 탄은 오른쪽(B) 것, 그 전에 쏜 건 왼쪽(A) 것으로 표시*/
    var alpha = 1;
    if(b.dying&&b.factory){
        b.dying++;var age=b.dying-2,order=Math.floor(age/9),nodes=b._blastNodes||[];
        if(age>=0&&age<45&&age%9===0){for(var ni=0;ni<nodes.length;ni++)if(nodes[ni].order===order){burst(nodes[ni].x,nodes[ni].y,'255,105,55',22);burst(nodes[ni].x,nodes[ni].y,'255,220,160',9);clashFx.push({x:nodes[ni].x,y:nodes[ni].y,t:5});}shakeUntil=Math.max(shakeUntil,gameTime+8);try{explosion_sound.currentTime=0;explosion_sound.play();}catch(err){}}
        if(!(b.blackTwins&&age>74))drawFinalBoss(c,b.x,b.y,b.s,b.t,b);if(age<8){c.save();c.fillStyle='rgba(255,246,225,'+(1-age/8)+')';c.fillRect(0,0,W,H);c.restore();}
        if(b.blackTwins)gdTwinsBigBlast(c,b,age,W,H);   //(스테이지4 중간 보스 폭발이 약하던 문제) 검은 쌍둥이는 더 크고 길게 폭발
        if(b.dying>(b.blackTwins?120:78)){e.enemyy=null;e.gdRect=null;if(b.e2){b.e2.enemyy=null;b.e2.gdRect=null;}finalBoss=null;if(b.blackTwins){window.__gdTwinsDown=gameTime;}else gdVictoryStart();return;}return;
    }
    if (b.dying){
        //(플레이어 격추처럼, 더 크게) 잠깐 떨다가 -> 거대한 불덩이 + 하얀 섬광 + 진홍 장갑 파편이 사방으로 + 연쇄 폭발 + 검은 연기
        b.dying++; b.pose = 0;
        var dt = b.dying, cx = b.x, cy = b.y - b.s * 0.25;
        if (dt < 28){ b.x += Math.sin(dt * 1.7) * 3; if (dt % 7 == 0){ burst(cx, cy, '255,120,80', 10); try { crash01_sound.currentTime = 0; crash01_sound.play(); } catch (err) {} } }
        if (dt == 28){
            burst(cx, cy, '255,210,130', 60); burst(cx, cy, '255,90,50', 50);
            shakeUntil = gameTime + 40; camKick = Math.max(camKick, 0.25); gdVibrate(500);
            try { explosion_sound.currentTime = 0; explosion_sound.play(); } catch (err) {}
            try { crash02_sound.currentTime = 0; crash02_sound.play(); } catch (err) {}
            b.bits = [];
            for (var bi = 0; bi < 22; bi++) b.bits.push({ x: cx, y: cy, vx: (Math.random() - 0.5) * 22, vy: (Math.random() - 0.75) * 18, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.35, s: b.s * (0.04 + Math.random() * 0.07), red: Math.random() < 0.7 });
        }
        if (dt == 40 || dt == 52 || dt == 66 || dt == 80){ var ox = (Math.random() - 0.5) * b.s * 1.2, oy = (Math.random() - 0.5) * b.s; burst(cx + ox, cy + oy, '255,170,80', 26); clashFx.push({ x: cx + ox, y: cy + oy, t: 4 }); try { explosion_sound.currentTime = 0; explosion_sound.play(); } catch (err) {} shakeUntil = Math.max(shakeUntil, gameTime + 10); }
        alpha = dt < 28 ? 1 : Math.max(0, 1 - (dt - 28) / 8);   //폭발과 함께 기체는 사라짐
        if (dt >= 28){
            var ft = dt - 28, kk = Math.min(1, ft / 16), fade = ft < 40 ? 1 : Math.max(0, 1 - (ft - 40) / 60), R = b.s * (0.6 + 1.6 * kk);
            var cc = Context;
            cc.save(); cc.globalCompositeOperation = 'lighter'; cc.globalAlpha = fade;
            cc.drawImage(bulletSprite('255,110,40'), cx - R * 1.4, cy - R * 1.4, R * 2.8, R * 2.8);
            cc.drawImage(bulletSprite('255,60,40'), cx - R, cy - R, R * 2, R * 2);
            cc.drawImage(bulletSprite('255,230,170'), cx - R * 0.6, cy - R * 0.6, R * 1.2, R * 1.2);
            //퍼지는 충격 고리
            cc.strokeStyle = 'rgba(255,200,140,' + (0.7 * fade) + ')'; cc.lineWidth = 8;
            cc.beginPath(); cc.ellipse(cx, cy + b.s * 0.3, ft * 16, ft * 6, 0, 0, Math.PI * 2); cc.stroke();
            if (ft < 8){ cc.globalAlpha = 1 - ft / 8; cc.fillStyle = 'rgba(255,245,230,0.7)'; cc.fillRect(0, 0, scrW(), scrH()); }   //하얀 섬광
            cc.restore();
            //진홍 장갑 파편
            cc.save();
            for (var j = 0; b.bits && j < b.bits.length; j++){
                var bt = b.bits[j]; bt.x += bt.vx; bt.y += bt.vy; bt.vx *= 0.97; bt.vy = bt.vy * 0.97 + 0.18; bt.r += bt.vr;
                cc.save(); cc.translate(bt.x, bt.y); cc.rotate(bt.r);
                cc.fillStyle = bt.red ? '#b01c22' : '#3a3d48'; cc.beginPath(); cc.moveTo(-bt.s, -bt.s * 0.5); cc.lineTo(bt.s * 1.2, -bt.s * 0.2); cc.lineTo(bt.s * 0.6, bt.s * 0.6); cc.lineTo(-bt.s * 0.8, bt.s * 0.4); cc.closePath(); cc.fill();
                cc.globalCompositeOperation = 'lighter'; cc.globalAlpha = 0.7 * fade + 0.2;
                cc.drawImage(bulletSprite('255,140,60'), -bt.s * 1.3, -bt.s * 1.3, bt.s * 2.6, bt.s * 2.6);
                cc.restore();
            }
            cc.restore();
            if (ft > 6 && ft % 2 == 0) dmgParts.push({ k: 's', x: cx + (Math.random() - 0.5) * b.s * 0.8, y: cy, vx: (Math.random() - 0.5) * 1.5, vy: -1.2 - Math.random() * 1.8, r: b.s * 0.12, a: 0.55 });
            drawDamageFxParticlesOnly();
        }
        if (dt > 150){ e.enemyy = null; e.gdRect = null; finalBoss = null; gdVictoryStart(); return; }
    }
    //잔상 (빠르게 움직일 때)
    b.trail.push({ x: b.x, y: b.y, s: b.s }); if (b.trail.length > 6) b.trail.shift();
    var fast = b.atk == 'melee' || b.atk == 'blink' || b.dash || b.dodge;
    if (fast && !b.dying){
        c.save(); c.globalCompositeOperation = 'lighter';
        for (var ti = 0; ti < b.trail.length - 1; ti++){ var tr = b.trail[ti], ta = 0.12 + ti * 0.05; c.globalAlpha = ta; c.drawImage(bulletSprite('255,60,50'), tr.x - tr.s * 0.3, tr.y - tr.s * 0.6, tr.s * 0.6, tr.s * 1.1); }
        c.restore();
    }
    //회피 잔상: 지나온 자리에 반투명한 몸이 남음 (플레이어 회피처럼)
    if (b.dodge && !b.dying){ for (var gi = Math.max(0, b.trail.length - 4); gi < b.trail.length - 1; gi++){ var gt = b.trail[gi]; c.save(); c.globalAlpha = 0.18 + (gi - b.trail.length + 4) * 0.08; drawFinalBoss(c, gt.x, gt.y, gt.s, b.t, b); c.restore(); } }
    //스테이지 01 최종 보스: 날아다닐 때 등 뒤(날개 아래 엔진)에서 불꽃 분사 - 빠르게 움직일수록 길고 밝게 (몸보다 먼저 그려 몸 뒤에서 나오는 것처럼)
    if (gdStage < 2 && !b.factory && !b.dying) gdFinalThrust(c, b, alpha);
    c.save(); c.globalAlpha = alpha;
    drawFinalBoss(c, b.x, b.y, b.s, b.t, b);
    c.restore();
    if (b.hitFlash > 0) b.hitFlash--; if (b.hitFlashB > 0) b.hitFlashB--;
    //맞는 영역 (스테이지 02 일러스트 크기에 맞춰 보스 몸통 판정도 확장)
    var hitW=b.factory?W*.72:b.s*.64,hitH=b.factory?b.s*1.9:b.s*1.25,leftEdge=b.factory?Math.min(b.x-W*.24,b.twin?b.twin.x:b.x+W*.24)-b.s*.42:b.x-hitW/2,rightEdge=b.factory?Math.max(b.x-W*.24,b.twin?b.twin.x:b.x+W*.24)+b.s*.42:b.x+hitW/2;
    e.gdRect=(b.dying||b.phase=='rise')?null:{x:leftEdge,y:b.y-hitH*.76,w:rightEdge-leftEdge,h:hitH};e.enemyx=leftEdge;e.enemyy=b.y-hitH*.76;e.enemyw=rightEdge-leftEdge;e.enemyh=hitH;e.enemy_life=b.life;
    if (b.hpA != null){   //(쌍둥이 따로) 한 대마다 맞는 영역 (조준도 한 대씩 잠김). 쓰러진 쪽은 영역 없음
        gdEnsureListed(b.e2, b.dying);
        var pa = gdTwinPos(b, 'A'), pb = gdTwinPos(b, 'B'), hwT = b.s * 0.42, off = (b.dying || b.phase == 'rise');
        var ra = (off || b.deadA) ? null : { x: pa.x - hwT, y: pa.y - hitH * 0.76, w: hwT * 2, h: hitH }, rb = (off || b.deadB) ? null : { x: pb.x - hwT, y: pb.y - hitH * 0.76, w: hwT * 2, h: hitH };
        e.gdRect = ra; e.enemy_life = b.hpA; if (ra){ e.enemyx = ra.x; e.enemyy = ra.y; e.enemyw = ra.w; e.enemyh = ra.h; }
        var e2 = b.e2; if (e2){ e2.gdRect = rb; e2.enemy_life = b.hpB; if (rb){ e2.enemyx = rb.x; e2.enemyy = rb.y; e2.enemyw = rb.w; e2.enemyh = rb.h; } else if (b.deadB || b.dying) e2.enemy_life = 0; }
    }
    if (b.dying || b.phase != 'fight') return;
    if (b.deadA){ b.atk = null; b.pose = 0; e.gdState = null; return; }   //(쌍둥이) 왼쪽이 쓰러지면 오른쪽만 싸움
    //플레이어가 PARRY/CLASH 로 받아치면(기존 근접전 처리가 gdState 를 retreat 로 바꿈) -> 뒤로 튕겨남
    if (e.gdState == 'retreat' && b.atk == 'melee' && b.mState != 'retreat'){ b.mState = 'retreat'; b.mT = 0; b.pose = 3; }
    //회피: 플레이어처럼 옆으로 순식간에 미끄러짐(잔상 + 잠깐 무적). 날아오는 탄을 보면 자주 피함
    if (b.dodgeCool > 0) b.dodgeCool--;
    if (b.dodge){
        b.dodge.t++; b.x += b.dodge.vx; b.y += b.dodge.vy;
        b.x = Math.max(W * 0.08, Math.min(W * 0.92, b.x)); b.y = Math.max(H * 0.24, Math.min(H * 0.62, b.y));
        b.pose = 3; b.face = b.dodge.vx < 0 ? -1 : 1;
        if (b.dodge.t >= 9) b.dodge = null;
        return;
    }
    var canDodge = !b.dodgeCool && !(b.atk == 'melee' && (b.mState == 'windup' || b.mState == 'slash')) && b.atk != 'laser';
    if (canDodge){
        var threat = null, bc = { x: b.x, y: b.y - b.s * 0.3 };
        [railShots, gunShots, pMissiles, bombs].forEach(function(arr){ if (!arr || threat) return; for (var ti = 0; ti < arr.length; ti++){ var sh = arr[ti]; if (sh && Math.hypot(sh.x - bc.x, sh.y - bc.y) < 170){ threat = sh; break; } } });
        var randomDodge = !b.atk && Math.random() < (rage ? 0.012 : 0.007);
        if ((threat && Math.random() < (rage ? 0.55 : 0.4)) || randomDodge){
            var dir = threat ? (threat.x < b.x ? 1 : -1) : (Math.random() < 0.5 ? -1 : 1);
            if (b.x < W * 0.2) dir = 1; if (b.x > W * 0.8) dir = -1;
            b.dodge = { t: 0, vx: dir * 26, vy: (Math.random() - 0.5) * 6 };
            b.dodgeCool = rage ? 28 : 42; b.dodgeInvulUntil = gameTime + 12;
            try { warp_sound.currentTime = 0; warp_sound.play(); } catch (err) {}
            popText.push({ x: b.x, y: b.y - b.s * 0.8, text: 'DODGE', t: 15, col: '#ff9a8a' });
            if (b.atk == 'melee' && b.mState == 'charge') b.mT = 0;
            return;
        }
    }
    //다음 공격 고르기
    if (!b.atk){
        //공격 사이: 다른 자리로 빠르게 이동, 도착하면 칼을 X자로 겨누고 지켜봄
        if (!b.dash || (b.watchT && b.watchT > 40)){ b.dash = { x: W * (0.15 + Math.random() * 0.7), y: H * (0.28 + Math.random() * 0.16) }; b.watchT = 0; }
        var dd = Math.hypot(b.dash.x - b.x, b.dash.y - b.y);
        b.x += (b.dash.x - b.x) * 0.09 * spd; b.y += (b.dash.y - b.y) * 0.09 * spd;
        b.face = pc.x < b.x ? -1 : 1;
        if (dd < 14){ b.pose = 4; b.watchT = (b.watchT || 0) + 1; } else b.pose = 3;
        e.gdState = null;
        if (--b.cool > 0) return;
        //순간이동은 아주 가끔 (약 20초에 한 번 정도까지만)
        var attackSet = b.factory ? ['melee', 'melee', 'throw', 'throw', 'wave', 'laser', 'cross'] : FB_ATTACKS;
        var blinkDelay = b.__gdStage02Solo ? 1100 : (b.factory ? 620 : 1000), blinkChance = b.__gdStage02Solo ? 0.1 : (b.factory ? 0.2 : 0.12);   //스테이지02 최종 보스는 순간이동 기습을 드물게
        if (gameTime - (b.lastBlink || -9999) > blinkDelay && Math.random() < blinkChance){ b.atk = 'blink'; b.lastBlink = gameTime; }
        else { var pool = attackSet.filter(function(a){ return a != b.last || a == 'melee'; }); b.atk = pool[Math.floor(Math.random() * pool.length)]; }
        b.last = b.atk; b.atkT = 0; b.dash = null;
        if (!b.factory && gdStage < 2 && Math.random() < 0.6) gdSyn.mech("attack");   //공격할 때 가끔 기계음 (약 2.5초 안엔 반복 안 함)
        //스테이지02 최종 보스: 공격하면서 빠르고 크게 외침 (Get out! / Disappear! / Die!) - 약 3.5초 안엔 반복 안 함
        if ((b.factory || gdStage == 2) && gameTime - (b.shoutAt || -9999) > 200 && Math.random() < 0.65){ b.shoutAt = gameTime; var shK = ["sh_getout", "sh_disappear", "sh_die"].filter(function(k){ return k != b.shoutLast; }); b.shoutLast = shK[Math.floor(Math.random() * shK.length)]; gdSyn.robotSay(b.shoutLast, { rate: 0.76, gain: 1.0, ring: 50, tone: 4200 }); }   //(보스마다 다르게) 더 날카롭고 밝은 금속음
        if (b.atk == 'melee'){ b.mState = 'charge'; b.mT = 0; b.side = pc.x < W / 2 ? 1 : -1; try { alam_sound.currentTime = 0; alam_sound.play(); setTimeout(function(){ try { alam_sound.pause(); } catch (e2) {} }, 350); } catch (err) {} }
    }
    b.atkT++;
    var done = false;
    if (b.atk == 'laser'){
        //원거리 레이저: 눈에서 붉은 광선을 충전 -> 발사 (화나면 연속 2번)
        b.pose = 4; b.face = pc.x < b.x ? -1 : 1;
        if (b.atkT == 1 || (rage && b.atkT == 70)){
            eLasers.push({ owner: null, big: true, posFn: function(){ return finalBoss && !finalBoss.dying ? fbPt(0, -0.53) : null; }, t: 0, ang: null, hit: false, w: b.factory ? 38 : 26, ch: b.factory ? 42 : 55, fire: b.factory ? 38 : 26, rgb: b.factory ? '255,35,120' : '255,50,50' });
            gdEnemySfx('lcharge');
        }
        if (b.atkT > (rage ? 150 : 90)) done = true;
    } else if (b.atk == 'missile'){
        //어깨에서 유도 미사일 연발 (공격으로 요격 가능)
        b.pose = 4;
        var nm = rage ? 6 : 4;
        if (b.atkT % 9 == 0 && b.atkT / 9 <= nm){ var k3 = (b.atkT / 9) % 2 ? 1 : -1, mp = fbPt(k3 * 0.25, -0.42); eShoot(e, mp.x, mp.y, -Math.PI / 2 + k3 * (0.5 + Math.random() * 0.6), 3.4, 'homing'); gdEnemySfx('homing'); }
        if (b.atkT > nm * 9 + 25) done = true;
    }
    if (b.atk == 'melee'){
        //근접: 플레이어 옆으로 번개처럼 달려듦 -> 양손 칼 들어올림(예고: 이때 먼저 베면 PARRY) -> X자로 베기 -> 뒤로 물러남
        b.mT++;
        if (b.mState == 'charge'){
            var tx = pc.x + b.side * 150, ty = pc.y - 100;
            b.x += (tx - b.x) * 0.16 * spd; b.y += (ty - b.y) * 0.16 * spd;
            b.face = pc.x < b.x ? -1 : 1; b.pose = 3; e.gdState = 'charge'; e.gdStateT = b.mT;
            if (Math.hypot(b.x - pc.x, b.y - pc.y) < MELEE_RANGE + 20 || b.mT > 60){ b.mState = 'windup'; b.mT = 0; }
        } else if (b.mState == 'windup'){
            b.pose = 1; e.gdState = 'windup'; e.gdStateT = b.mT;
            b.x += Math.sin(b.mT * 1.3) * 1.5;
            if (b.mT > (rage ? 16 : 24)){ b.mState = 'slash'; b.mT = 0; try { sword_sound.currentTime = 0; sword_sound.play(); } catch (err) {} }
        } else if (b.mState == 'slash'){
            b.pose = 2; e.gdState = 'slash'; e.gdStateT = b.mT;
            if (b.mT <= ENEMY_HIT_FRAME){ b.x += (pc.x - b.x) * 0.2; b.y += (pc.y - 60 - b.y) * 0.15; }
            if (b.mT == 1 && gdParryOK(12, e)){ gdClash(e); b.mState = 'retreat'; b.mT = 0; }
            else if (b.mT == ENEMY_HIT_FRAME){
                enemySlashHit(e);
                slashes.push({ x: b.x, y: b.y - b.s * 0.3, dir: -b.face, R: b.s * 0.9, t: 0, life: 12, cross: true, foe: true });   //X자 칼자국
            }
            if (b.mT > 14){
                //화나면 한 번 더 이어서 벰
                if (rage && !b.combo){ b.combo = true; b.mState = 'windup'; b.mT = 8; }
                else { b.mState = 'retreat'; b.mT = 0; b.combo = false; }
            }
        } else if (b.mState == 'retreat'){
            b.pose = 3; e.gdState = 'retreat';
            b.y += (H * 0.3 - b.y) * 0.12; b.x += (b.x < W / 2 ? -1 : 1) * 6;
            if (b.mT > 30){ done = true; e.gdState = null; }
        }
    } else if (b.atk == 'throw'){
        //칼날 두 자루를 던짐: 플레이어 쪽으로 회전하며 날아갔다가 되돌아옴
        b.pose = 2;
        if (b.atkT == 8 || (b.factory && b.atkT == 30)){
            for (var k2 = -1; k2 <= 1; k2 += 2){
                var a = angTo(b.x, b.y, pc.x, pc.y) + k2 * 0.35;
                fbBlades.push({x:b.factory?b.x-scrW()*.24+k2*b.s*.3:b.x+k2*b.s*.3,y:b.y-b.s*.2,vx:Math.cos(a)*11*spd,vy:Math.sin(a)*11*spd,t:0,spin:0,back:false,hit:false,originX:b.factory?b.x-scrW()*.24:b.x,originY:b.y,own:'A'});
            }
            try { sword_sound.currentTime = 0; sword_sound.play(); } catch (err) {}
        }
        if (b.atkT > 20 && !fbBlades.length) done = true;
        if (b.atkT > 150){ fbBlades = []; done = true; }
    } else if (b.atk == 'cross'){
        var dashPhase=b.atkT<=22?0:1,localT=(b.atkT-1)%22,startX=dashPhase===0?W*.12:W*.88,endX=dashPhase===0?W*.88:W*.12;if(b.atkT===1)b.crossHitPhase=-1;if(localT<8){b.pose=1;b.x+=(startX-b.x)*.22;b.y+=(H*.32-b.y)*.18;b.face=dashPhase===0?1:-1;}else{b.pose=2;b.x+=(endX-b.x)*.48*spd;b.y+=(pc.y-H*.18-b.y)*.12;b.face=dashPhase===0?1:-1;if(localT===8){slashes.push({x:b.x,y:b.y-b.s*.25,dir:-b.face,R:b.s*1.25,t:0,life:20,cross:true,foe:true});for(var cx=-2;cx<=2;cx++)eShoot(e,b.x,b.y,angTo(b.x,b.y,pc.x,pc.y)+cx*.22,6.1,'spread');}if(localT>=9&&dashPhase!==b.crossHitPhase&&Math.hypot(b.x-pc.x,b.y-pc.y)<playerWidth*.45+b.s*.7){b.crossHitPhase=dashPhase;hitPlayerBy(e);burst(pc.x,pc.y,'255,85,70',16);}}if(b.atkT>44)done=true;
    } else if (b.atk == 'wave'){
        //칼바람: 칼을 휘둘러 붉은 빛 칼날 파동을 부채꼴로 날림 (화나면 두 번)
        b.pose = b.atkT % 30 < 15 ? 1 : 2;
        if (b.atkT == 14 || (rage && b.atkT == 44)){
            var ba = angTo(b.x, b.y, pc.x, pc.y), n = rage ? 7 : 5;
            for (var q = 0; q < n; q++) eShoot(e, b.x, b.y - b.s * 0.2, ba + (q - (n - 1) / 2) * 0.17, 5.5 * spd, 'spread');
            gdEnemySfx('laser'); try { sword_sound.currentTime = 0; sword_sound.play(); } catch (err) {}
        }
        if (b.atkT > (rage ? 70 : 40)) done = true;
    } else if (b.atk == 'blink'){
        //순간이동: 사라졌다가 플레이어 반대쪽에 나타나 바로 근접 공격
        if (b.atkT == 1){ burst(b.x, b.y - b.s * 0.3, '255,80,70', 24); try { warp_sound.currentTime = 0; warp_sound.play(); } catch (err) {} }
        if (b.atkT == 10){ b.x = Math.max(W * 0.12, Math.min(W * 0.88, pc.x + (pc.x < W / 2 ? 1 : -1) * 200)); b.y = Math.max(H * 0.3, pc.y - 160); burst(b.x, b.y - b.s * 0.3, '255,80,70', 24); }
        if (b.atkT > 14){ b.atk = 'melee'; b.mState = 'windup'; b.mT = 0; b.face = pc.x < b.x ? -1 : 1; b.side = pc.x < b.x ? 1 : -1; }
    }
    //던진 칼날 이동 + 맞추기 (돌아오는 부메랑)
    for (var i = fbBlades.length - 1; i >= 0; i--){
        var bl = fbBlades[i]; bl.t++; bl.spin += 0.5;
        if (!bl.back && bl.t > (b.factory ? 25 : 32)) bl.back = true;
        if (bl.back){var rx=bl.originX==null?b.x:bl.originX,ry=bl.originY==null?b.y:bl.originY,ra=angTo(bl.x,bl.y,rx,ry);bl.vx+=Math.cos(ra)*1.1;bl.vy+=Math.sin(ra)*1.1;bl.vx*=.94;bl.vy*=.94;if(Math.hypot(bl.x-rx,bl.y-ry)<40){ fbBlades.splice(i, 1); continue; } }
        bl.x += bl.vx; bl.y += bl.vy;
        if (!bl.hit && gameTime >= playerInvulUntil && gameTime >= dashInvulUntil && ready_time <= 0 && Math.abs(bl.x - pc.x) < playerWidth * 0.3 + 18 && Math.abs(bl.y - pc.y) < playerHeight * 0.3 + 18){
            bl.hit = true; burst(pc.x, pc.y, '255,120,100', 16); hitPlayerBy(e);
        }
    }
    if (done){ b.atk = null; b.cool = rage ? 18 : 34; b.dash = null; }
}
//땅 내려치기 줄 고르기: 5줄 중 3줄(화나면 4줄) 위험, 적어도 한 줄은 안전
function fbPickLanes(rage){
    var n = 5, bad = rage ? 4 : 3, arr = [];
    for (var i = 0; i < n; i++) arr.push(i < bad);
    arr.sort(function(){ return Math.random() - 0.5; });
    return arr;
}
//땅 내려치기 경고/불기둥 그리기 (기체 앞에 보이게)
function drawFbLanes(){
    var b = finalBoss; if (!b) return;
    //던진 초승달 칼날 (회전하며 날아가는 모습, 기체 앞에 보이게)
    for (var i = 0; i < fbBlades.length; i++){
        var bl = fbBlades[i], R = 26 + 30 * depthScale(bl.y);
        drawSawBlade(Context, bl.x, bl.y, bl.spin, R * .82);   //던진 날개 방패 = 회전하는 원형 톱날
    }
    if (b.atk != 'slam' || !fbLanes) return;
    var c = Context, W = scrW(), H = scrH(), lw = W / fbLanes.length, y0 = H * 0.42, T = b.atkT;
    c.save();
    for (var i = 0; i < fbLanes.length; i++){
        if (!fbLanes[i]) continue;
        var x0 = i * lw;
        if (T < 58){
            c.fillStyle = 'rgba(255,60,40,' + (0.12 + 0.12 * (Math.floor(T / 5) % 2)) + ')'; c.fillRect(x0 + 4, y0, lw - 8, H - y0);
            c.font = 'bold 40px Arial'; c.textAlign = 'center'; c.fillStyle = 'rgba(255,120,90,0.9)'; c.fillText('!', x0 + lw / 2, H * 0.62);
        } else if (T < 85){
            var a = 1 - (T - 58) / 27;
            c.globalCompositeOperation = 'lighter';
            var g = c.createLinearGradient(0, y0, 0, H); g.addColorStop(0, 'rgba(255,120,50,0)'); g.addColorStop(0.3, 'rgba(255,170,80,' + a + ')'); g.addColorStop(1, 'rgba(255,240,200,' + a + ')');
            c.fillStyle = g; c.fillRect(x0 + 4, y0, lw - 8, H - y0);
            c.globalCompositeOperation = 'source-over';
        }
    }
    c.restore();
}
//AI 드론 그리기: 둥근 몸체 + 붉은 눈 + 양쪽 추진기 + 회전 고리 (robo: 로봇형 - 머리/팔/총)
function drawFoeDrone(c, x, y, r, t, jumping, robo){
    c.save(); c.translate(x, y);
    c.globalCompositeOperation = 'lighter';
    [-1, 1].forEach(function(k){ c.drawImage(bulletSprite(jumping ? '255,170,80' : '255,110,70'), k * r * 0.95 - r * 0.45, r * 0.25, r * 0.9, r * (jumping ? 1.6 : 0.9)); });
    c.globalCompositeOperation = 'source-over';
    var g = c.createLinearGradient(0, -r, 0, r); g.addColorStop(0, '#7a8395'); g.addColorStop(0.5, '#363d4b'); g.addColorStop(1, '#151922');
    if (robo){
        //로봇형 드론: 어깨 + 팔 끝 총 + 머리(가로 눈 띠)
        c.fillStyle = '#2b313d'; c.fillRect(-r * 1.2, -r * 0.35, r * 2.4, r * 0.4);
        c.fillStyle = '#4a5263'; c.fillRect(-r * 1.25, -r * 0.1, r * 0.3, r * 0.9); c.fillRect(r * 0.95, -r * 0.1, r * 0.3, r * 0.9);
        c.fillStyle = g; c.beginPath(); c.moveTo(-r * 0.6, -r * 0.4); c.lineTo(r * 0.6, -r * 0.4); c.lineTo(r * 0.45, r * 0.7); c.lineTo(-r * 0.45, r * 0.7); c.closePath(); c.fill();
        c.fillStyle = '#596276'; c.fillRect(-r * 0.32, -r * 0.95, r * 0.64, r * 0.55);
        c.globalCompositeOperation = 'lighter';
        c.fillStyle = 'rgba(255,70,70,0.95)'; c.fillRect(-r * 0.26, -r * 0.74, r * 0.52, r * 0.12);
        c.drawImage(bulletSprite('255,60,60'), -r * 0.35, -r * 0.9, r * 0.7, r * 0.45);
        c.restore(); return;
    }
    c.fillStyle = '#20252f'; c.fillRect(-r * 1.15, -r * 0.18, r * 2.3, r * 0.36);   //양 팔(추진기 받침)
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, r * 0.72, 0, Math.PI * 2); c.fill();
    c.strokeStyle = 'rgba(255,120,100,0.7)'; c.lineWidth = Math.max(1, r * 0.08);
    c.beginPath(); c.ellipse(0, 0, r * 1.05, r * 0.35, Math.sin(t * 0.15) * 0.3, 0, Math.PI * 2); c.stroke();
    c.fillStyle = '#5b6476'; c.fillRect(-r * 0.12, r * 0.45, r * 0.24, r * 0.55);   //총구
    c.globalCompositeOperation = 'lighter';
    c.drawImage(bulletSprite('255,60,60'), -r * 0.4, -r * 0.4, r * 0.8, r * 0.8);   //붉은 눈
    c.restore();
}
//수송함 로봇 / 로봇형 드론 행동:
// deck(갑판 위, 배와 함께 움직이며 사격) -> jump(뛰어내림) / enter(도로 끝에서 날아옴) -> attack(옆으로 움직이며 사격) -> ram(돌진) -> 빠져나감
function foeDroneUpdate(e){
    var d = e.gdDrone; if (!d || e.enemyy == null){ e.gdRect = null; return; }
    var W = theCanvas.clientWidth, H = theCanvas.clientHeight, pc = playerCenter(), c = Context;
    d.t++;
    var f = foeShip, r;
    if (d.st == 'deck'){
        if (!f || f.dying){ e.enemyy = null; e.gdRect = null; return; }
        if (f.phase == 'away'){ e.gdRect = null; return; }   //수송함과 함께 사라져 있음
        var dp = foePt(FOE_DECK[d.spot][0], FOE_DECK[d.spot][1] - 0.04);
        d.x = dp.x; d.y = dp.y + Math.sin(d.t * 0.2 + d.spot) * 2; r = f.s * 0.075;   //(크게) 갑판 위 로봇이 잘 보이게
        if (f.phase == 'hold' && d.t >= d.nextShot){
            //갑판 위에서 계속 공격: 2연발 조준탄 (가끔 직선 미사일)
            d.nextShot = d.t + 120 + Math.floor(Math.random() * 70);
            var sx0 = d.x, sy0 = d.y - r * 0.3, useRocket = Math.random() < 0.25;
            for (var sb = 0; sb < 2; sb++){ (function(kk){ setTimeout(function(){ if (status != 2 || e.enemyy == null || !e.gdDrone || e.gdDrone.st != 'deck') return; var p2 = playerCenter(); eShoot(e, sx0, sy0, angTo(sx0, sy0, p2.x, p2.y) + (kk - 0.5) * 0.05, useRocket ? 4.4 : 3.8 + gdLevel() * 0.25, useRocket ? 'rocket' : 'aim'); }, kk * 140); })(sb); }
            gdEnemySfx(useRocket ? 'rocket' : 'drone'); d.flash = 5;
        }
        if (f.phase == 'hold' && d.t >= d.deckFor){ d.st = 'jump'; d.t = 0; d.jx = d.x; d.jy = d.y; d.tx = W * (0.2 + Math.random() * 0.6); d.ty = H * (0.45 + Math.random() * 0.12); try { warp_sound.currentTime = 0; warp_sound.play(); } catch (err) {} }
    } else if (d.st == 'enter'){
        //로봇형 드론: 도로 끝(멀리)에서 작게 나타나 플레이어 앞쪽으로 날아옴
        var ET = 90, ke = Math.min(1, d.t / ET), ee = 1 - Math.pow(1 - ke, 2);
        d.x = d.jx + (d.tx - d.jx) * ee + Math.sin(d.t * 0.1) * 20 * (1 - ke); d.y = d.jy + (d.ty - d.jy) * ee;
        r = 8 + 26 * depthScale(d.y) * ee;
        if (ke >= 1){ d.st = 'attack'; d.t = 0; d.nextShot = 30; d.ox = d.x; }
    } else if (d.st == 'jump'){
        //갑판에서 뛰어올라 포물선을 그리며 플레이어 앞쪽으로
        var JT = 45, k = Math.min(1, d.t / JT);
        d.x = d.jx + (d.tx - d.jx) * k; d.y = d.jy + (d.ty - d.jy) * k - Math.sin(k * Math.PI) * H * 0.12;
        r = 18 + 26 * depthScale(d.y);
        if (k >= 1){ d.st = 'attack'; d.t = 0; d.nextShot = 20; d.ox = d.x; }
    } else if (d.st == 'attack'){
        //옆으로 미끄러지며 연발 사격
        d.x = d.ox + Math.sin(d.t * 0.035) * W * 0.22; d.y = d.ty + Math.sin(d.t * 0.07) * 20;
        r = (d.img ? 18 : 14) + 26 * depthScale(d.y);
        if (d.t >= d.nextShot){
            d.nextShot = d.t + (d.img ? 115 : 100); var sx = d.x, sy = d.y, nb = 2;
            for (var b = 0; b < nb; b++){ (function(kk){ setTimeout(function(){ if (status == 2 && e.enemyy != null){ var p2 = playerCenter(); eShoot(e, sx, sy, angTo(sx, sy, p2.x, p2.y), 4.2, 'aim'); } }, kk * 110); })(b); }
            gdEnemySfx('drone');
        }
        if (d.t > (d.img ? 330 : 280)){ d.st = 'ram'; d.t = 0; d.rx = pc.x; d.ry = pc.y; try { alam_sound.currentTime = 0; alam_sound.play(); setTimeout(function(){ try { alam_sound.pause(); } catch (e2) {} }, 400); } catch (err) {} }
    } else if (d.st == 'ram'){
        //잠깐 떨며 겨눈 뒤 플레이어 쪽으로 돌진, 지나가면 화면 밖으로
        r = (d.img ? 18 : 14) + 26 * depthScale(d.y);
        if (d.t < 25){ d.x += (Math.random() - 0.5) * 6; }
        else {
            var a = angTo(d.x, d.y, d.rx, d.ry + 200); d.vx = d.vx || Math.cos(a) * 16; d.vy = d.vy || Math.sin(a) * 16;
            d.x += d.vx; d.y += d.vy;
            var hit = Math.abs(d.x - pc.x) < playerWidth * 0.32 + r * 0.5 && Math.abs(d.y - pc.y) < playerHeight * 0.32 + r * 0.5;
            if (hit && !d.rammed && gameTime >= playerInvulUntil && gameTime >= dashInvulUntil && ready_time <= 0){ d.rammed = true; burst(d.x, d.y, '255,150,100', 18); hitPlayerBy(e); }
            if (d.y > H + 60 || d.x < -60 || d.x > W + 60){ e.enemyy = null; e.gdRect = null; return; }
        }
    }
    var moving = d.st == 'jump' || d.st == 'ram';
    if (d.img){
        //수송함 로봇: 적 로봇 그림(붉은 빛 테두리) + 뛰어내릴 때 등 뒤 분사
        if (moving){ c.save(); c.globalCompositeOperation = 'lighter'; c.drawImage(bulletSprite('255,170,80'), d.x - r * 0.6, d.y + r * 0.6, r * 1.2, r * 1.6); c.restore(); }
        var fa = (f && d.st == 'deck' && f.phase == 'out') ? Math.max(0, 1 - f.pt / FOE_OUT) : 1;
        c.save(); c.globalAlpha = fa; drawGlowImage(d.img, '255,90,90', 12, d.x - r, d.y - r * 1.2, r * 2, r * 2.4); c.restore();
        if (d.flash > 0){ d.flash--; c.save(); c.globalCompositeOperation = 'lighter'; c.drawImage(bulletSprite('255,200,120'), d.x - r * 0.5, d.y - r * 0.8, r, r); c.restore(); }   //쏠 때 총구 불꽃
    } else drawFoeDrone(c, d.x, d.y, r, d.t, moving, d.robo);
    e.gdRect = { x: d.x - r, y: d.y - r, w: r * 2, h: r * 2 };
    e.enemyx = d.x - r; e.enemyy = d.y - r; e.enemyw = r * 2; e.enemyh = r * 2; e.enemy_life = d.life;
}
//////////////////잡몹: 초반에는 작은 드론 + 도로 위 탱크(총알만), 진행되면(2단계~) 로봇형 드론도 나타남
var nextMinor = 0, nextTank = 0;
function gdTankCount(){ var n = 0; for (var i = 0; i < enemy_array.length; i++){ var q = enemy_array[i]; if (q && q.enemy_type == 11 && q.enemyy != null) n++; } return n; }
function minorCount(){ var n = 0; for (var i = 0; i < enemy_array.length; i++){ var q = enemy_array[i]; if (q && q.enemyy != null && (q.enemy_type == 11 || q.enemy_type == 12 || q.enemy_type == 14 || (q.enemy_type == 10 && q.gdDrone && q.gdDrone.robo))) n++; } return n; }
function gdMinorSpawner(){
    if (status != 2 || player_size > 140 || gdFinalStage) return;
    if (!nextMinor || nextMinor - gameTime > 2000) nextMinor = gameTime + 120;
    //(많이) 도로 위 탱크 행렬: 약 3~6초마다 1~2대씩(줄지어), 동시에 최대 3대(초반) ~ 6대
    if (!nextTank || nextTank - gameTime > 2000) nextTank = gameTime + 90;
    if (gameTime >= nextTank && !foeShip){
        nextTank = gameTime + Math.max(90, 180 - gdStage * 18) + Math.floor(Math.random() * 150);
        var tc = 0; for (var ti = 0; ti < enemy_array.length; ti++){ var tq = enemy_array[ti]; if (tq && tq.enemy_type == 11 && tq.enemyy != null) tc++; }
        var maxT = Math.min(8, (gdLevel() == 0 ? 3 : (gdLevel() == 1 ? 5 : 6)) + (gdStage >= 2 ? 2 : 0));
        if (tc < maxT){
            var tn = (Math.random() < 0.5 && tc + 2 <= maxT) ? 2 : 1, tl = (Math.random() - 0.5) * 1.3, hm0 = aimHome();
            for (var tk2 = 0; tk2 < tn; tk2++){
                var te = foeMakeEnemy(11); if (!te) break;
                te.gdTank = { t: -tk2 * 45, lane: Math.max(-0.75, Math.min(0.75, tl + (tk2 ? (tl > 0 ? -0.4 : 0.4) : 0))), life: 2, nextShot: 70 + Math.floor(Math.random() * 60), dur: 600 + Math.floor(Math.random() * 200) };
                te.enemyx = hm0.x; te.enemyy = hm0.y; te.enemyw = 20; te.enemyh = 20; te.enemy_life = 2;
            }
        }
    }
    if (gdStage >= 2){
        if (!nextSentry || nextSentry - gameTime > 2000) nextSentry = gameTime + 240;
        if (gameTime >= nextSentry){
            nextSentry = gameTime + 430 + Math.floor(Math.random() * 220);
            var sentries = enemy_array.filter(function(q){ return q && q.enemy_type == 14 && q.enemyy != null; }).length;
            if (sentries < 2) factorySentinelStart();
        }
    }
    if (gameTime < nextMinor) return;
    var lv = gdLevel();
    nextMinor = gameTime + Math.max(95, 170 - gdStage * 22) + Math.floor(Math.random() * 180);
    if (foeShip) return;   //수송함 결전 중에는 잡몹 안 나옴
    if (minorCount() - gdTankCount() >= (lv == 0 ? 2 : 3)) return;   //(탱크는 위에서 따로)
    var W = theCanvas.clientWidth, H = theCanvas.clientHeight, home = aimHome();
    var r = Math.random(), kind = lv >= 2 ? (r < 0.62 ? 'robo' : 'mini') : 'mini';
    var e;
    if (kind == 'tank'){
        e = foeMakeEnemy(11); if (!e) return;
        e.gdTank = { t: 0, lane: (Math.random() - 0.5) * 1.3, life: 2, nextShot: 90 + Math.floor(Math.random() * 60), dur: 620 + Math.floor(Math.random() * 200) };
    } else if (kind == 'mini'){
        e = foeMakeEnemy(12); if (!e) return;
        e.gdMini = { t: 0, sx: home.x + (Math.random() - 0.5) * W * 0.3, tx: W * (0.15 + Math.random() * 0.7), ty: H * (0.32 + Math.random() * 0.14), life: 1, nextShot: 110 + Math.floor(Math.random() * 60), wob: Math.random() * 6, side: Math.random() < 0.5 ? -1 : 1 };
    } else {
        e = foeMakeEnemy(10); if (!e) return;
        e.gdDrone = { st: 'enter', t: 0, robo: true, life: 3, jx: home.x + (Math.random() - 0.5) * W * 0.2, jy: home.y, tx: W * (0.2 + Math.random() * 0.6), ty: H * (0.42 + Math.random() * 0.12), x: home.x, y: home.y };
    }
    e.enemyx = home.x; e.enemyy = home.y; e.enemyw = 20; e.enemyh = 20; e.enemy_life = 2;
}
//도로 위 탱크: 도로 끝에서 도로를 따라 다가오며 포탑을 돌려 포탄(총알) 사격, 지나가면 사라짐
function tankUpdate(e){
    var tk = e.gdTank; if (!tk || e.enemyy == null){ e.gdRect = null; return; }
    var W = theCanvas.clientWidth, H = theCanvas.clientHeight, c = Context, home = aimHome(), pc = playerCenter();
    tk.t++;
    if (tk.t <= 0){ e.gdRect = null; return; }   //줄지어 오는 뒤 탱크는 조금 늦게 출발
    var k = Math.min(1, tk.t / tk.dur), kk = k * k;
    var y = home.y + 8 + (H + 120 - home.y) * kk, depth = Math.max(0, (y - home.y) / (H - home.y));
    var x = home.x + tk.lane * (y - home.y) * 0.75;
    var s = 16 + 150 * depth;   //원근: 멀리 작게, 가까이 크게
    if (k >= 1){ e.enemyy = null; e.gdRect = null; return; }
    //포탑 조준 + 사격 (가까이 와서 화면 아래쪽이면 그만 쏨)
    var ta = angTo(x, y - s * 0.35, pc.x, pc.y);
    if (tk.t >= tk.nextShot && depth < 0.75){
        tk.nextShot = tk.t + 120 + Math.floor(Math.random() * 60);
        eShoot(e, x + Math.cos(ta) * s * 0.5, y - s * 0.35 + Math.sin(ta) * s * 0.5, ta, 3 + gdLevel() * 0.3, 'aim');
        gdEnemySfx('aim'); tk.flash = 5;
    }
    c.save(); c.translate(x, y);
    //바닥 그림자 + 무한궤도 2줄 + 차체 + 포탑 + 포신
    c.fillStyle = 'rgba(0,0,0,0.35)'; c.beginPath(); c.ellipse(0, s * 0.05, s * 0.75, s * 0.14, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#1a1d22'; c.fillRect(-s * 0.62, -s * 0.28, s * 0.24, s * 0.32); c.fillRect(s * 0.38, -s * 0.28, s * 0.24, s * 0.32);
    c.fillStyle = '#3a3f2e';
    c.beginPath(); c.moveTo(-s * 0.42, 0); c.lineTo(s * 0.42, 0); c.lineTo(s * 0.34, -s * 0.34); c.lineTo(-s * 0.34, -s * 0.34); c.closePath(); c.fill();
    c.strokeStyle = 'rgba(170,180,140,0.5)'; c.lineWidth = Math.max(1, s * 0.02); c.stroke();
    c.fillStyle = '#4b5139'; c.beginPath(); c.ellipse(0, -s * 0.38, s * 0.22, s * 0.13, 0, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#2a2e22'; c.lineWidth = Math.max(2, s * 0.07); c.lineCap = 'round';
    c.beginPath(); c.moveTo(0, -s * 0.38); c.lineTo(Math.cos(ta) * s * 0.45, -s * 0.38 + Math.sin(ta) * s * 0.3); c.stroke();
    c.globalCompositeOperation = 'lighter';
    c.drawImage(bulletSprite('255,80,60'), -s * 0.06, -s * 0.47, s * 0.12, s * 0.12);   //붉은 센서
    if (tk.flash > 0){ tk.flash--; var mx = Math.cos(ta) * s * 0.5, my = -s * 0.38 + Math.sin(ta) * s * 0.33; c.drawImage(bulletSprite('255,220,140'), mx - s * 0.15, my - s * 0.15, s * 0.3, s * 0.3); }
    c.restore();
    e.gdRect = { x: x - s * 0.5, y: y - s * 0.5, w: s, h: s * 0.55 };
    e.enemyx = x - s * 0.5; e.enemyy = y - s * 0.5; e.enemyw = s; e.enemyh = s * 0.55; e.enemy_life = tk.life;
}
//작은 드론(조무래기): 도로 끝에서 날아와 흔들리며 가끔 한 발씩, 한동안 있다가 옆으로 빠져나감
function miniDroneUpdate(e){
    var m = e.gdMini; if (!m || e.enemyy == null){ e.gdRect = null; return; }
    var W = theCanvas.clientWidth, H = theCanvas.clientHeight, c = Context, home = aimHome(), pc = playerCenter();
    m.t++;
    var x, y, IN = 100, STAY = 420;
    if (m.t < IN){ var k = m.t / IN, ek = 1 - Math.pow(1 - k, 2); x = m.sx + (m.tx - m.sx) * ek; y = home.y + (m.ty - home.y) * ek; }
    else if (m.t < IN + STAY){ x = m.tx + Math.sin(m.t * 0.03 + m.wob) * W * 0.12; y = m.ty + Math.sin(m.t * 0.05 + m.wob) * 18; }
    else { var k2 = (m.t - IN - STAY) / 80; x = m.tx + Math.sin(m.t * 0.03 + m.wob) * W * 0.12 + m.side * k2 * k2 * W * 0.8; y = m.ty - k2 * 60; if (k2 >= 1){ e.enemyy = null; e.gdRect = null; return; } }
    var r = 6 + 16 * depthScale(y);
    if (m.t > IN && m.t < IN + STAY && m.t >= m.nextShot){
        m.nextShot = m.t + 130 + Math.floor(Math.random() * 70);
        eShoot(e, x, y, angTo(x, y, pc.x, pc.y), 3 + gdLevel() * 0.3, 'aim'); gdEnemySfx('drone');
    }
    drawFoeDrone(c, x, y, r, m.t, false);
    e.gdRect = { x: x - r * 1.1, y: y - r * 1.1, w: r * 2.2, h: r * 2.2 };
    e.enemyx = x - r; e.enemyy = y - r; e.enemyw = r * 2; e.enemyh = r * 2; e.enemy_life = m.life;
}
//스테이지 02 전용 적: 용광로 감시기. 정지 조준 후 3연속 레이저를 쏜다.
var nextSentry = 0;
function factorySentinelStart(){
    var e = foeMakeEnemy(14); if (!e) return;
    var W = theCanvas.clientWidth, H = theCanvas.clientHeight;
    e.gdSentry = { t: 0, x: W * (0.22 + Math.random() * 0.56), y: H * 0.3, life: 7, nextShot: 115 + Math.floor(Math.random() * 45), volley: 0, flash: 0 };
    e.enemyx = e.gdSentry.x; e.enemyy = e.gdSentry.y; e.enemyw = 72; e.enemyh = 54; e.enemy_life = 7;
    popText.push({ x: e.gdSentry.x, y: e.gdSentry.y - 48, text: 'FOUNDRY SENTINEL', t: 0, col: '#ffb54c' });
}
function factorySentinelUpdate(e){
    var s = e.gdSentry; if (!s || e.enemyy == null){ e.gdRect = null; return; }
    var W = theCanvas.clientWidth, H = theCanvas.clientHeight, c = Context, pc = playerCenter();
    s.t++; s.x += (W * (0.5 + Math.sin(s.t * 0.006) * 0.27) - s.x) * 0.012;
    s.y = H * 0.3 + Math.sin(s.t * 0.018) * 18;
    if (s.t >= s.nextShot){
        s.nextShot = s.t + 155 + Math.floor(Math.random() * 55); s.volley = 12; s.flash = 8;
        var aim = angTo(s.x, s.y + 14, pc.x, pc.y);
        for (var k = -1; k <= 1; k++) eShoot(e, s.x, s.y + 16, aim + k * 0.16, 4.1 + gdStage * 0.35, 'aim');
        gdEnemySfx('laser');
    }
    if (s.volley > 0) s.volley--; if (s.flash > 0) s.flash--;
    c.save(); c.translate(s.x, s.y);
    c.fillStyle = 'rgba(0,0,0,0.45)'; c.beginPath(); c.ellipse(0, 22, 54, 12, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#30363a'; c.beginPath(); c.moveTo(-40, 4); c.lineTo(-27, -17); c.lineTo(25, -17); c.lineTo(42, 4); c.lineTo(31, 24); c.lineTo(-34, 24); c.closePath(); c.fill();
    c.strokeStyle = '#8a7650'; c.lineWidth = 3; c.stroke();
    c.fillStyle = '#ffae3d'; c.fillRect(-30, 4, 60, 5);
    c.fillStyle = '#161a1d'; c.fillRect(-18, -30, 36, 18);
    c.fillStyle = s.volley ? '#fff3b5' : '#ff5237'; c.beginPath(); c.ellipse(0, -17, 11, 8, 0, 0, Math.PI * 2); c.fill();
    c.globalCompositeOperation = 'lighter'; c.drawImage(bulletSprite(s.volley ? '255,240,170' : '255,115,45'), -24, -26, 48, 24);
    c.restore();
    e.gdRect = { x: s.x - 40, y: s.y - 30, w: 80, h: 60 };
    e.enemyx = s.x - 40; e.enemyy = s.y - 30; e.enemyw = 80; e.enemyh = 60; e.enemy_life = s.life;
}
function minorDamage(e, dmg){
    var o = e.gdTank || e.gdMini || e.gdSentry; if (!o || !e.gdRect) return;
    o.life -= dmg;
    var r = e.gdRect; burst(r.x + r.w / 2, r.y + r.h / 2, '255,170,90', 6);
    if (o.life <= 0){
        burst(r.x + r.w / 2, r.y + r.h / 2, '255,220,140', 18);
        try { explosion_sound.currentTime = 0; explosion_sound.play(); } catch (err) {}
        try { Context.drawImage(explosionImage01, r.x - r.w * 0.4, r.y - r.h * 0.6, r.w * 1.8, r.w * 1.8); } catch (err) {}
        gameScore = parseInt(gameScore) + (e.gdSentry ? 160 : (e.gdTank ? 60 : 30));
        e.enemyy = null; e.gdRect = null; e.gdTank = null; e.gdMini = null; e.gdSentry = null;
    }
}
function foeDroneDamage(e, dmg){
    var d = e.gdDrone; if (!d || !e.gdRect) return;
    d.life -= dmg;
    var r = e.gdRect; burst(r.x + r.w / 2, r.y + r.h / 2, '255,170,90', 8);
    if (d.life <= 0){
        burst(r.x + r.w / 2, r.y + r.h / 2, '255,220,140', 24);
        try { explosion_sound.currentTime = 0; explosion_sound.play(); } catch (err) {}
        try { Context.drawImage(explosionImage01, r.x - r.w * 0.5, r.y - r.h * 0.5, r.w * 2, r.w * 2); } catch (err) {}
        gameScore = parseInt(gameScore) + 80;
        e.enemyy = null; e.gdRect = null; e.gdDrone = null;
    }
}
//적 전함 체력 게이지 (화면 위쪽 가운데, 큰 막대)
function drawFoeShipGauge(){
    var fb = finalBoss, f = fb || foeShip; if (!f || status != 2 || f.t < 60) return;
    var maxL = f.maxLife || (fb ? FINAL_LIFE : FOE_SHIP_LIFE), label = fb ? (fb.factory ? (fb.blackTwins ? 'BLACK GEMINI' : (fb.__gdStage02Solo ? 'SILVER REAPER' : 'FOUNDRY TWINS')) : 'NIGHTHAWK') : (f.factoryFusion ? (f.mode==='centipede'?'FUSION CENTIPEDE':'FUSION LEGION') : (f.centipede ? 'FUSION CENTIPEDE' : 'TRANSPORT CHARON'));
    var c = Context, W = scrW(), bw = W * 0.62, bx = (W - bw) / 2 + W * 0.06, by = 182, bh = 16, k = Math.max(0, f.life / maxL);
    c.save();
    c.globalAlpha = f.dying ? Math.max(0, 1 - f.dying / 60) : Math.min(1, (f.t - 60) / 30);
    if (fb && fb.hpA != null){   //(쌍둥이 따로) 한 대마다 체력 게이지
        var n2 = fb.blackTwins ? 'BLACK TWIN' : 'FOUNDRY TWIN', gp = 14, bw2 = (bw - gp) / 2;
        c.font = 'bold 15px Arial';
        [['A', fb.hpA, fb.maxA, fb.deadA], ['B', fb.hpB, fb.maxB, fb.deadB]].forEach(function(T, j){
            if (T[3]) return;   //폭파된 쪽은 체력 게이지를 지움
            var x2 = bx + j * (bw2 + gp), k2 = Math.max(0, T[1] / (T[2] || 1));
            c.globalAlpha = (f.dying ? Math.max(0, 1 - f.dying / 60) : Math.min(1, (f.t - 60) / 30)) * (T[3] ? 0.45 : 1);
            c.fillStyle = T[3] ? '#9a8a8a' : '#ff8a7a'; c.fillText(n2 + ' ' + (j ? 'R' : 'L') + (T[3] ? '  DOWN' : ''), x2 + bw2 / 2, by - 8);
            c.fillStyle = 'rgba(20,10,12,0.75)'; c.fillRect(x2 - 3, by - 3, bw2 + 6, bh + 6);
            var g2 = c.createLinearGradient(x2, 0, x2 + bw2, 0); g2.addColorStop(0, '#b02a3a'); g2.addColorStop(1, '#c58cff'); c.fillStyle = g2; c.fillRect(x2, by, bw2 * k2, bh);
            c.strokeStyle = 'rgba(255,200,180,0.8)'; c.lineWidth = 1.5; c.strokeRect(x2 - 3, by - 3, bw2 + 6, bh + 6);
            c.fillStyle = 'rgba(0,0,0,0.35)'; for (var i2 = 1; i2 < 5; i2++) c.fillRect(x2 + bw2 * i2 / 5, by, 1.5, bh);
        });
        c.restore(); return;
    }
    c.font = 'bold 18px Arial'; c.textAlign = 'center'; c.fillStyle = '#ff8a7a'; c.fillText(label, W / 2, by - 8);
    c.fillStyle = 'rgba(20,10,12,0.75)'; c.fillRect(bx - 3, by - 3, bw + 6, bh + 6);
    var g = c.createLinearGradient(bx, 0, bx + bw, 0); if (fb){ g.addColorStop(0, '#b02a3a'); g.addColorStop(1, '#c58cff'); } else { g.addColorStop(0, '#ff3b2f'); g.addColorStop(1, '#ffb347'); }
    c.fillStyle = g; c.fillRect(bx, by, bw * k, bh);
    c.strokeStyle = 'rgba(255,200,180,0.8)'; c.lineWidth = 1.5; c.strokeRect(bx - 3, by - 3, bw + 6, bh + 6);
    c.fillStyle = 'rgba(0,0,0,0.35)'; for (var i = 1; i < 10; i++) c.fillRect(bx + bw * i / 10, by, 1.5, bh);   //10칸 눈금
    c.restore();
}

var l = 0;
var m = 0;  
var k = 0;
var ls_next_yn = 'N';

////////////////// 게임 상태 표시
function game_status(){
    
    Context.globalAlpha = 1;
    Context.font = '30px Arial';
    Context.font = '100px Arial';
    Context.fillStyle = "#ffffff";

    if (status != 2) try { gdSyn.humStop(); } catch (err) {}   //멈춤·게임 오버·대기 화면에선 모함 엔진음 끔 (다시 진행하면 자동으로 켜짐)
    if (status == 1){
        //Context.fillText("Ready", (theCanvas.clientWidth - ini_player_width) / 2 - theCanvas.offsetLeft - 100, theCanvas.clientHeight / 2 - theCanvas.offsetTop);
        clearInterval(Timer_Id);
        return;
    }else if (status == 3){
        drawCenterTitle("Pause", 0.42, 110);
        clearInterval(Timer_Id);
        return;
    }else if (status == 4){
        drawCenterTitle("Game Over", 0.4, 100);
        clearInterval(Timer_Id);
        return;
    }
}

////////////////// 캔버스 컨트롤(게임 프래임 진행시 호출하여 생성)
function gameControl() {

    //한손 조작 화면
    if (ONE_HAND){
        drawOneHandControls();
        return;
    }

    //Context2.globalAlpha = 0.3;

    //윈도우의 경우 캔버스 컨트롤을 보여주지않는다.
	if (IS_PC_CONTROL ){
        Context2.globalAlpha = 0;
    }


    //색상값이 white가 아닌경우 테두리랑 투명도, 색상 변경.
    if (ls_CColor == 'red'){
        //Context2.globalAlpha = 1;
        Context2.globalAlpha = 0.8;
        Context2.lineWidth = "1";
        //Context2.strokeStyle = ls_CColor;
        //Context2.fillStyle = ls_CColor;
        Context2.strokeStyle = "#ffffff";
        Context2.fillStyle = "#ffffff";
    }

    Context2.stroke(directonUp);
    Context2.stroke(directonLeft);
    Context2.stroke(directonRight);
    Context2.stroke(directonDown);
    Context2.stroke(directonUpLeft);
    Context2.stroke(directonUpRight);
    Context2.stroke(directonDownLeft);
    Context2.stroke(directonDownRight);
    Context2.stroke(directonMiddle);

    Context2.stroke(button01);
    Context2.stroke(button02);
    if (gdWeaponBtnOn()) Context2.stroke(button03);
    Context2.stroke(button04);

    //버튼 이름 (터치 조작일 때만)
    if (isTouchControl()){
        var korean = (ls_VColor == "yellow");
        Context2.save();
        Context2.globalAlpha = Math.max(Context2.globalAlpha, 0.5);
        Context2.fillStyle = "#ffffff";
        Context2.font = "bold 24px Arial";
        Context2.textAlign = "center";
        Context2.textBaseline = "middle";
        Context2.fillText(korean ? "공격" : "FIRE", btn01X, btn01Y);
        if (gdWeaponBtnOn()) Context2.fillText(korean ? "무기변경" : "WEAPON", btn03X, btn03Y);
        Context2.restore();
    }

}
//화면 크기가 바뀐 경우(주소창 숨김 등) 확대/축소 비율만 다시 맞춘다.
//(가상 해상도와 버튼 위치는 그대로라서 게임 진행에 영향 없음)
function fit_fullsize(){
    fit_scale();
}


//////////////////마우스 클릭시 이벤트 메핑
GameCanvas.addEventListener('mousedown', function(event) { 

    //event.preventDefault(); 
    //윈도우의 경우 캔버스 컨트롤을 보여주지않는다.
    fit_fullsize();

    //모바일인경우 게임진행시에는 리턴
    if (status == 2){
        if (!IS_PC_CONTROL ){
            return;
        }
    } 
    
    //(PC) 게임 중 왼쪽 버튼: 휴대폰 터치처럼 이동·자동 발사·두 번 누르면 회피
    if (status == 2 && event.button == 0){ gdMouseDown(toGameXY(event)); return; }
    //마우스 왼쪽 버튼 클릭(down)
    if (event.button == 0){

        isKeyCode = 32; 
 
        //공격 스킬구분에 따른 공격 레이져 초기변수 
        if (skill == 1){    
            laser_charge_total_time = 0;
            laser_charge_start_time  = gameTime;     
            l_width = 10; 
        }else if (skill == 2){          
            laser_charge_total_time = 0;      
            laser_charge_start_time  = gameTime;             
            l_width = 1;              
        }else { 
            laser_charge_total_time = 0;
            laser_charge_start_time  = gameTime;            
            l_width = 2;   
            //warp_sound.currentTime  = 0;
            //warp_sound.play();         
        } 

        var gxy = toGameXY(event);
        x = gxy.x;
        y = gxy.y;

        laser_radian(x,y);     
    }

    //(사용 안 함) 마우스 가운데 버튼(예전: 무기 바꾸기)
    if (event.button == 1) return;
    //스킬체이지
    if (false){

        //폭멸탄 사운드 
        //appear_sound.currentTime = 2;
        //appear_sound.play();  
        // tmp_skill = skill;
        // ++skill;
        skill_change(); 
        //(skill == 1)?skill=2:skill=1;
    }

    //(사용 안 함) 마우스 오른쪽 버튼: PC 조작은 키보드 또는 마우스 왼쪽 버튼만
    if (event.button == 2) return;

    //플레이어(보너스)가 남아있는경우 자동 재시작
    //게인 진행중이 아닐때 마우스로 화면 클릭시 재시도,종료 버튼 보여줌
    if (first_load_yn == "Y"){
        gameStart(13);
    }else {
        gameRetryExitButton();
    }

  });

  
  //마우스휠
  GameCanvas.addEventListener('mousewheel', function(event) {  
        return;   //(사용 안 함) 마우스 휠(예전: 검 공격): PC 조작은 키보드 또는 마우스 왼쪽 버튼만
        //event.preventDefault(); 
        //모바일인경우 게임진행시에는 리턴
        if (status == 2){
            if (!IS_PC_CONTROL ){
                return;
            }
        } 
    
        //if (event.wheelDelta) delta = event.wheelDelta / 120; /* IE/Chrome/Opera */
        //else if (event.detail) delta = -event.detail/3; /* Mozilla case */
     
        //isKeyCode = 90; 
        sword_yn = 'Y';
        //sword_move(); 
        //sword_yn = 'N';
  }); 

  GameCanvas.addEventListener('mouseup', function(event) { 

    //event.preventDefault(); 
    //모바일인경우 게임진행시에는 리턴
    if (status == 2){
        if (!IS_PC_CONTROL ){
            return;
        }
    } 

    //마우스 왼쪽 버튼 떼기(up)
    if (event.button == 0){
        isKeyCode = null;

        var gxy = toGameXY(event);
        x = gxy.x;
        y = gxy.y;

        laser_radian(x,y); 

    }

    //마우스 오른쪽 버튼 떼기
    if (event.button == 2){
        //(사용 안 함)
    } 

  }); 

  GameCanvas.oncontextmenu = function () {
    return false;
  };

 ///////////////// 게임 재시도 or 나가기 버튼 보여주기
 function gameRetryExitButton(){ 

    if (!(status == 2 || status == 3))
    { 
         playerImage = noneImage;
         laserImage = noneImage;
         player_warp =  noneImage;
         Context.drawImage(explosionImage01,playerX-Math.floor(Math.random()*40),playerY+Math.floor(Math.random()*40),35,25);
         Context.drawImage(explosionImage01,playerX-10,playerY - 15,60*(Pdistance/500)*playerHeight/50,30*(Pdistance/500)*playerWidth/10);
         Context.drawImage(explosionImage01,playerX+Math.floor(Math.random()*10),playerY-Math.floor(Math.random()*60),120,115);

         playerImage = explosionImage01;
         player_warp = explosionImage01;

        //alert(player_cnt);
        //제일 처음 페이지 로드시에는 바로 시작
        //if (first_load_yn == "Y" && parseInt(player_cnt) > 0){
        if (first_load_yn == "Y"){

            gameStart(13); 

        }else { 

            Context.font = '50px Arial';
            //gameEnd(27);
            //게임 재시도 or 나가기
            //다시 하기 / 나가기 (개발 모드는 이어하기도): 화면 가운데에 나란히
            drawEndScreen();

            isKeyDown = [];
            isKeyCode = null; 
            pmovex = 0;
            pmovey = 0; 
            isBfKeyCode = null;
        }
    }

    return;
 }


////////////////////공격 스킬 체인지 함수
function skill_change(){
    if (ownedWeapons.length < 2) return;   //무기 아이템을 서로 다른 것 2개 이상 먹어야 바꿀 수 있음
    laser_init();
    //폭탄장착도중 스킬변경시 소리및 변수초기화 
    timmer_sound.pause();
    laser_charge_total_time = 0;
    laser_charge_start_time  = gameTime; 

    //스킬변경시 약간의 텀(tmp_skill에 skill이 먼저 완전히 저장되고 나중에 비교되기위해서)
    //setTimeout(skill_change2,500);  
    if (skill_change2() == "Y"){
        if(tmp_skill != skill){
            if (skill > 5){ 
                //skill = 0;
                skill = 1;
            }    
        }  
        tmp_skill = null;
        //skill_change2() = "N";
    }; 

    //목소리 재생모드일경우만 실행 
    if (ls_VColor == "yellow"){
        vskill_sound.play();  
    }   
}
 

function skill_change2(){ 
    //폭탄장착도중 스킬변경시 소리및 변수초기화 
    timmer_sound.pause();
    laser_charge_total_time = 0;
    laser_charge_start_time  = gameTime;    
    //mount_sound.currentTime;
    mount_sound.play(); 

    //가진 무기들 중 다음 것으로 (무기 아이템을 2개 이상 먹어야 바뀜)
    var wi = ownedWeapons.indexOf(skill); skill = ownedWeapons.length ? ownedWeapons[(wi + 1) % ownedWeapons.length] : 0;
 
    // if(tmp_skill != skill){
    //     if (skill >= 3){
    //         skill = 1;
    //     }   
    // }  
    //목소리 재생모드일경우만 실행 
    if (ls_VColor == "yellow"){
        vskill_sound.play();
        //대화
        Context.globalAlpha = 1;
        Context.font  = "30px Arial";  
        Context.fillStyle = '#ffffff'; 
        //대화 내용 텀 길게 표시
        tmp_time = gameTime + 10;
        Tmp_Id = setInterval(tmp_text , 1/1000); 
    } 

    return "Y";
}

var tmp_time = 0;
function tmp_text(){ 
    if(gameTime <= tmp_time){ 
        gdCaption(FEM ? "무기 교체, 완료!" : "스킬 변경 완료.");
    }else {
        clearInterval(Tmp_Id);
    }
}

////////////////// 돔(doom)의 이벤트에 매핑(전역 키코드를 변경하여 프래임 진행시 방향 전환)
function clickCanvas(event, as_gb) {
 
	//if (status != 2)
	//{
		//gameStart(13);
    //}

    //플레이어(보너스)가 남아있는경우 자동 재시작
    //게인 진행중이 아닐때 마우스로 화면 클릭시 재시도,종료 버튼 보여줌
    if (first_load_yn == "Y"){
        gameStart(13);
    }else {
        //alert("touch")
        gameRetryExitButton();
    } 

	//as_gb 1: mouseClick, 2: onMouseMove
	var gxy = toGameXY(event);
	var x = gxy.x;
	var y = gxy.y;

    //한손 조작: 손가락을 끄는 중(마우스 이동)에는 버튼이 눌리지 않도록
    if (ONE_HAND && as_gb == 2) return;

    //윈도우의 경우 캔버스 컨트롤을 사용하지 않는다.(게임 진행일때만) => 재시도/종료 버튼클릭 가능하기 위해
	if (IS_PC_CONTROL && status == 2){
        return;
    }

    
    //방향 up
	if(Context.isPointInPath(directonUp, x,  y)) {
		//wayBefore = 'U';
		//pmovey = pmovey - 0.1 * Pspeed/5;
		//strKeyEventValue = "ArrowUp";
		isKeyCode = 38;
        strKeyEventValue = "ArrowUp";
        wayBefore = 'U';
		Context.stroke(directonUp);    //키 입력 반응체감을 위해 눌렀을때 잠깐 객체 세로 그려준다.(투명도 0으로하여)
	}

    //방향 down
	if(Context.isPointInPath(directonDown, x,  y)) {
		//wayBefore = 'D';
		//pmovey = pmovey + 0.1 * Pspeed/5;
		//strKeyEventValue = "ArrowDown";
		isKeyCode = 40;
        strKeyEventValue = "ArrowDown";
        wayBefore = 'D';
		Context.stroke(directonDown); //키 입력 반응체감을 위해 눌렀을때 잠깐 객체 세로 그려준다.(투명도 0으로하여)
	}

    //방향 left
	if(Context.isPointInPath(directonLeft, x,  y)) {
		//wayBefore = 'L';
		//pmovex = pmovex - 0.1 * Pspeed/5;
		//strKeyEventValue = "ArrowLeft";
		isKeyCode = 37;
        strKeyEventValue = "ArrowLeft";
        wayBefore = 'L';
		Context.stroke(directonLeft);  //키 입력 반응체감을 위해 눌렀을때 잠깐 객체 세로 그려준다.(투명도 0으로하여)
	}

    //방향 right
	if(Context.isPointInPath(directonRight, x,  y)) {
		//wayBefore = 'R';
		//pmovex = pmovex + 0.1 * Pspeed/5;
		//strKeyEventValue = "ArrowRight";
		isKeyCode = 39;
        strKeyEventValue = "ArrowRight";
        wayBefore = 'R';
		Context.stroke(directonRight);  //키 입력 반응체감을 위해 눌렀을때 잠깐 객체 세로 그려준다.(투명도 0으로하여)
	}

    //방향 upLeft
	if(Context.isPointInPath(directonUpLeft, x,  y)) {
		isKeyCode = 36;
        wayBefore = 'LU';
		Context.stroke(directonUpLeft);    //키 입력 반응체감을 위해 눌렀을때 잠깐 객체 세로 그려준다.(투명도 0으로하여)
	}

    //방향 UpRight
	if(Context.isPointInPath(directonUpRight, x,  y)) {
		isKeyCode = 33;
		//strKeyEventValue = "RU";
        wayBefore = 'RU';
		Context.stroke(directonUpRight);  //키 입력 반응체감을 위해 눌렀을때 잠깐 객체 세로 그려준다.(투명도 0으로하여)
    }

    //방향 downLeft
	if(Context.isPointInPath(directonDownLeft, x,  y)) {
		isKeyCode = 35;
		//strKeyEventValue = "LD";
        wayBefore = 'LD';
		Context.stroke(directonDownLeft); //키 입력 반응체감을 위해 눌렀을때 잠깐 객체 세로 그려준다.(투명도 0으로하여)
	}

    //방향 downRight
	if(Context.isPointInPath(directonDownRight, x,  y)) {
		isKeyCode = 34;
		//strKeyEventValue = "RD";
        wayBefore = 'RD';
		Context.stroke(directonDownRight);  //키 입력 반응체감을 위해 눌렀을때 잠깐 객체 세로 그려준다.(투명도 0으로하여)
	}

    //방향 중앙 정지
	if(Context.isPointInPath(directonMiddle, x,  y)) {
		isKeyCode = "81";
        strKeyEventValue = "";
        pmovex = 0;
        pmovey = 0;
		Context.stroke(directonMiddle);  //키 입력 반응체감을 위해 눌렀을때 잠깐 객체 세로 그려준다.(투명도 0으로하여)
    } 
 
    //방향키를 같은 방향으로 빠르게 두 번 누르면 회피
    if (as_gb == 4 && !ONE_HAND){
        var dps = [directonUp, directonDown, directonLeft, directonRight, directonUpLeft, directonUpRight, directonDownLeft, directonDownRight];
        if (dps.some(function(pp){ return Context.isPointInPath(pp, x, y); })) gdDirTap(isKeyCode, true);
    }

    //레이져 버튼 터치
    //레이져 발사currentTime
    //var laser_touch_time = 0; 
	if(Context.isPointInPath(button01, x,  y)) {

		Context.stroke(button01);    //키 입력 반입체감을 위해 눌렀을때 잠깐 객체 세로 그려준다.(투명도 0으로하여) 

        BtnaimX = x;
        BtnaimY = y;

        //공격 스킬구분에 따른 공격 사운드및 레이져 초기변수
        if (skill == 1){ 
            shootgun_sound.currentTime  = 0.2;
            shootgun_sound.play();   
        }else if (skill == 2){   
            laser_sound.currentTime  = 0;
            laser_sound.play();    
        }else if (skill == 3){
            laser_charge_total_time = 0;
            laser_charge_start_time  = gameTime;   
            //폭탄 장착 소리 추가
            timmer_sound.currentTime  = 0.8;
            timmer_sound.play(); 
        }else if (skill == 4){

            laser_charge_total_time = 0;
            laser_charge_start_time  = gameTime;         

            warp_sound.currentTime  = 0;
            warp_sound.play();       
        }else if (skill == 5){   
            
            // if(laser_charge_total_time > 0) return;
            // if(l_width < 32) return;


            missile_sound.currentTime  = 0.8;
            missile_sound.play();  
        }
        
		Context.fillText("*",x, y); 

        laser_radian(x,y); 

		//레이져 변수 초기화
		 laser_init();
		 laser_yn = 'Y';
		 //laser_move(); 

	}

    //warp(공간 이동)
	if(as_gb == 1 && Context.isPointInPath(button02, x,  y)) {  

		Context.stroke(button02);   //키 입력 반응체감을 위해 눌렀을때 잠깐 객체 세로 그려준다.(투명도 0으로하여)

        warp_sound.currentTime  = 0;
        warp_sound.play();

        //조준관역 좌표도 기본으로
        xxAim = 0;
        yyAim = 0;

        //한손 조작: 엄지를 떼고 회피를 누르면 마지막으로 움직이던 방향으로 순간이동
        if (ONE_HAND && !joy.active && joy.lastDir != null) isKeyCode = joy.lastDir;

		//isKeyCode = 17;
		//Warp 이미지로 변경
		for (var i=0;i<=warp_distance;i++){

			Context.drawImage(player_warp,playerX,playerY,playerWidth + Math.floor(Math.random() * 2),playerHeight + Math.floor(Math.random() * 3))

			//warp_sound.play();

			// if (isKeyCode == 38 || wayBefore == "U"){
			// 	playerY = playerY - i;
			// }else if (isKeyCode == 40 || wayBefore == "D"){
			// 	playerY = playerY + i;
			// }else if (isKeyCode == 39 || wayBefore == "R"){
			// 	playerX = playerX + i;
			// }else if(isKeyCode == 37 || wayBefore == "L"){
			// 	playerX = playerX - i;
            // }else if (isKeyCode == 36 || wayBefore == "LU"){
            //     playerX = playerX - i;
            //     playerY = playerY - i;
            // }else if (isKeyCode == 33 || wayBefore == "RU"){
            //     playerX = playerX + i;
            //     playerY = playerY - i;
            // }else if(isKeyCode == 35 || wayBefore == "LD"){
            //     playerX = playerX - i;
            //     playerY = playerY + i;
            // }else if (isKeyCode == 34 || wayBefore == "RD"){
            //     playerX = playerX + i;
            //     playerY = playerY + i;
            // }else {
			// 	playerX = playerX;
			// 	playerY = playerY;
			// 	wayBefore = "";
			// }
            //playerY = playerY - i;


			if (isKeyCode == 38 || isKeyDown[87] || isKeyCode == 87){
				playerY = playerY - i;
			}else if (isKeyCode == 40 || isKeyDown[83] || isKeyCode == 83){
				playerY = playerY + i;
			}else if (isKeyCode == 39 || isKeyDown[68] || isKeyCode == 68){
				playerX = playerX + i;
			}else if(isKeyCode == 37 || isKeyDown[65] || isKeyCode == 65){
				playerX = playerX - i;
            }else if (isKeyCode == 36){
                playerX = playerX - i;
                playerY = playerY - i;
            }else if (isKeyCode == 33){
                playerX = playerX + i;
                playerY = playerY - i;
            }else if(isKeyCode == 35){
                playerX = playerX - i;
                playerY = playerY + i;
            }else if (isKeyCode == 34){
                playerX = playerX + i;
                playerY = playerY + i;          
            }else {
				playerX = playerX;
				playerY = playerY;
				wayBefore = null;
			}            
		}

		isKeyDown = [];
        isKeyCode = null;

    } 

    //스킬체인지
    if(gdWeaponBtnOn() && Context.isPointInPath(button03, x,  y)) {   //버튼이 꺼져 있으면(안 보이면) 누를 수 없음

        //폭멸탄 사운드 
        //appear_sound.currentTime = 2;
        //appear_sound.play(); 

        // tmp_skill = skill;
        // ++skill;
        //alert("test")
        //alert(as_gb);

        //캔버스를 클릭했을때만 호출한다. 자꾸 움직이거나 하니깐 찰나에 또 바뀜
        if(as_gb == 1)
        skill_change(); 
    }


    //기본공격(sword)
    if(Context.isPointInPath(button04, x,  y)) {  
        sword_yn = 'Y';
        //sword_move();  
    }
    
    if(status != 2){
        //게임 계속
        if(Context.isPointInPath(button_play, x,  y)) {
            isKeyCode = 13;
            //strKeyEventValue = "LD";
            Context.stroke(button_play); //키 입력 반응체감을 위해 눌렀을때 잠깐 객체 세로 그려준다.(투명도 0으로하여)
            if (status == 4) gdRetryPick(); else gameEnd(isKeyCode);   //(다시 하기) 게임오버 때는 기체를 고르는 창을 먼저 띄움
            isKeyDown = [];
            isKeyCode = null;
        }

        //게임 종료
        if(Context.isPointInPath(button_end, x,  y)) {
            isKeyCode = 27;
            //strKeyEventValue = "RD";
            Context.stroke(button_end);  //키 입력 반응체감을 위해 눌렀을때 잠깐 객체 세로 그려준다.(투명도 0으로하여)
            gameEnd(isKeyCode);
            isKeyDown = [];
            isKeyCode = null;
        }

        //개발모드일경우만 이어서 플레이 가능
        if (ls_DColor == "green"){
             //게임 계속 
            if(Context.isPointInPath(button_continue, x,  y)) {  
                if(player_cnt <= 1) player_cnt = 1;
                isKeyCode = 13;
                gameStart(isKeyCode);
            }
        }
    }

}

////////////////// 플레이어 레이져 각도
function laser_radian(x,y){ 

        //윈도우에서는 플레이어 기준으로 마우스를 클릭한곳으로 레이져 발사 
        if (IS_PC_CONTROL ){

            laser_r = Math.atan2((playerY - y),(playerX - x) * -1);

        //레이져 버튼내 중앙 기준 클릭한곳의 각도로 발사되도록 한다.
        }else {
		    var st = gdShotTarget();   //움직이는 방향(멈추면 앞)으로 발사
		    laser_r = Math.atan2((playerY - st.y),(playerX - st.x) * -1);
        } 

		if (laser_r < 0)
		 laser_r += Math.PI * 2;
		laser_d = laser_r*180/Math.PI;
		while (laser_d < 0)
         laser_d += 360;

}

////////////////// 적 미사일 생성
function weappon_create(){
    //weapponArray = [];
    //console.log("this.weapponArray.length",this.weapponArray.length);
    if (this.weapponArray.length >= gdBulletCap(this.max_weappon_cnt)){   //난이도에 따라 총알 수 제한
        this.weapponArray = [];
    }
    //동시 나타나는  미사일수
    this.weapponArray.push({bx:this.weapponX, by:this.weapponY, bmx:this.move_weapponX, bmy:this.move_weapponY, bsize:this.weappon_size, bspeed:this.weappon_speed, bdirection:this.weappon_Randon});
}

////////////////// 적 미사일 변수 초기화(미사일의 시작점 위치 지정)
function weappon_init(){

    //다음 발사까지 잠깐 쉼(쉬는 동안 총알은 나오지 않음)
    this.reloadUntil = gameTime + gdReloadFrames(this.enemy_type);
     //console.log("this.weapponArray[i]",this.weapponArray)
     this.weappon_size = 1;
     player_collision_yn = 'N';
     //weapponX = weapponX - 40;

    //적 총알 사운드
    if (this.enemy_type == 3 && (enemy_boss_01_status == 1 || enemy_boss_01_status == 2)){  

        if ((this.enemy_life < 70 && this.enemy_life > 45) || (this.enemy_life < 15 && this.enemy_life > 5)){
            //  shootgun_sound.currentTime  = 0;
            //  shootgun_sound.play();   //보스 무기 사운드  
             shootgun_sound.currentTime  = 0.22;
             shootgun_sound.play();   //보스 무기 사운드 
             //shootgun_sound.currentTime  = 5; 
        }else {
            // shootgun_sound.currentTime  = 0;
            // shootgun_sound.play();   //보스 무기 사운드   
            beam_sound.currentTime  = 0;
            beam_sound.play();   //보스 무기 사운드              
        }   
     
    }else {

        // shootgun_sound.currentTime  = 0;
        // shootgun_sound.play();   //보스 무기 사운드  
        beam_sound.currentTime  = 0;
        beam_sound.play();   //보스 무기 사운드        
    }  

    for(var i = 0; i < this.weapponArray.length; i++){

        this.weapponArray[i].bx = this.weapponX;
        this.weapponArray[i].by = this.weapponY;
        this.weapponArray[i].bmx = this.weapponX;
        this.weapponArray[i].bmy = this.weapponY;
        this.weapponArray[i].bsize = this.weappon_size;
        this.weapponArray[i].bspeed  = this.weappon_speed;

        if (Math.floor(Math.random() * 2) == 0){
            this.weapponArray[i].bdirection =   Math.floor(Math.random() * 10) * 1;   //미사일의 방향은 랜덤하게 생성 => 미사일 방향 오른쪽 으로
        }else if (Math.floor(Math.random() * 2) == 1){
            this.weapponArray[i].bdirection =   Math.floor(Math.random() * 10) * -1;   //미사일의 방향은 랜덤하게 생성 => 미사일 방향 왼쪽 으로
        } 
    }
}

////////////////// 적 미사일 경로
function weappon_move(){
    //예전 적 총알은 사용 안 함 (새 총알 시스템 eBullets 가 대신 쏨)
    return;

    //재장전 중이면 총알 없음
    if (this.reloadUntil && gameTime < this.reloadUntil) return;
   //this.weappon_size = this.weappon_size + 0.1;               //미사일 크기
   //this.weappon_size = this.weappon_size + enemy_size/10;                //미사일 크기
//    var tmp_random = Math.floor(Math.random()) + 1;
//    console.log("tmp_random",tmp_random);
      
    // if (this.enemy_type == 3){           
    //     if (this.weapponArray){
    //          //보스가 공격시에는 날개를 편다. 
    //          this.enemyImage = enemy03Image; 
    //     }else {
    //         //보스가 미공격시에는 날개를 접는다. 
    //         this.enemyImage = enemy03_01Image;  
    //     } 
    // }

    for(var i = 0; i < this.weapponArray.length; i++){

        this.weappon_index = i;

        if (this.enemy_type == 8){   
 
                //이상하게도 여기서 이미지를 새로 변경하면 화면 랜더링이 빨리진다.
                // this.weapponImage = laserImage;
                // this.weapponImage.src = laserImage.src;
                // this.weapponImage = weappon01Image;
                // this.weapponImage.src = weappon01Image.src;
                
                this.weappon_size = this.weappon_size + 4;
                this.weappon_speed = 2;

                this.weapponArray[i].bsize = this.weappon_size + 4;
                this.weapponArray[i].bmy = this.weapponArray[i].bmy + this.weappon_speed + 10; //<= 총알 속도의 핵심(his.weappon_upDown / 4).
                for (z=0;z<4;z++){ 
                    Context.drawImage(this.weapponImage,this.weapponArray[i].bmx + z*(Math.floor(Math.random()*2) + 2),this.weapponArray[i].bmy,this.weapponArray[i].bsize/200  - this.weapponArray[i].bmy / 200 + z/2,this.weapponArray[i].bsize/2 + this.weapponArray[i].bmy / 100 + z/2);
                }  

        }

        if (this.enemy_type == 7){     //적 타입이 1인경우만 레이져

            //레이져
            add_borderX = theCanvas.clientWidth;  //총알이 리셋되는 경계를 늘려주는 변수(총알이 밖으로 나가면 전체가 초기화 되는 현상때문에)
            add_borderY = theCanvas.clientHeight;  //총알이 리셋되는 경계를 늘려주는 변수(총알이 밖으로 나가면 전체가 초기화 되는 현상때문에)

            //일반총알 특징, 작다, 빠르다
            //총알인경우 플레이어 위치와 상관없이 위.아래(y축)으로만 진행한다.
            //this.weappon_size = this.weappon_size + this.enemy_size/20;
            //this.weappon_size = this.weappon_size + 1;
            this.weappon_size = this.weappon_size + 0.1;
 

            //미사일 화면 이탈시 또는 미사일이 너무 커지면
            if (this.weapponArray[i].bsize >= 50){
               
                this.weapponArray[i].bsize = this.weapponArray[i].bsize - 1;
                this.weappon_size = this.weappon_size - 0.1;
                
            } 
  

            //레이져가 플레이어보다 커지면
            if (this.weapponArray[i].bsize >= playerHeight/4){
              
                this.weapponArray[i].bsize = this.weapponArray[i].bsize - 1;
                this.weappon_size = this.weappon_size - 0.1;
            }            

            //총알 반은 위로 반은 아래로향한다.
            if (this.weappon_index%4 == 0){
                this.weappon_upDown = 1;
                this.weappon_leftRight =  1 * (Math.floor(Math.random() * 1)==0?1:-1);
            }else if (this.weappon_index%4 == 1){
                this.weappon_upDown = -1;
                this.weappon_leftRight =  1 * (Math.floor(Math.random() * 1)==0?1:-1);
            }else if (this.weappon_index%4 == 2){
                this.weappon_leftRight = -1 - (Math.floor(Math.random() * 1) + 1);
                this.weappon_upDown = this.weappon_tmp_random * (Math.floor(Math.random() * 1)==0?1:-1);
            }else {
                this.weappon_leftRight = 1 + (Math.floor(Math.random() * 1) + 1);
                this.weappon_upDown = this.weappon_tmp_random * (Math.floor(Math.random() * 1)==0?1:-1);
            }

            this.weapponArray[i].bmx =  this.weapponArray[i].bmx + this.weapponArray[i].bdirection * this.weappon_leftRight;
            this.weapponArray[i].bsize = this.weappon_size;
            this.weapponArray[i].bmy = this.weapponArray[i].bmy + this.weapponArray[i].bsize * this.weappon_upDown / (Math.floor(Math.random()*1) + 2); //<= 총알 속도의 핵심(his.weappon_upDown / 4).
            this.weapponArray[i].bmy  = this.weapponArray[i].bmy  * this.weapponArray[i].bspeed; 
            
            // for (z=0;z<10;z++){
                 
            //     Context.drawImage(this.weapponImage,this.weapponArray[i].bmx + z*2,this.weapponArray[i].bmy + z*2,this.weapponArray[i].bsize/5  + this.weapponArray[i].bmy / 200,this.weapponArray[i].bsize/2 + this.weapponArray[i].bmy / 100);
            // }

            //총알이 적보다 아래로 향할때
            if (this.enemyy   < this.weapponArray[i].bmy){
                //우측방향
                if (this.enemyx < this.weapponArray[i].bmx){ 
                    for (z=0;z<10;z++){
                        Context.drawImage(this.weapponImage,this.weapponArray[i].bmx + z*2,this.weapponArray[i].bmy + z*2,this.weapponArray[i].bsize/2 + this.weapponArray[i].bmy / 200, this.weapponArray[i].bsize/2 - this.weapponArray[i].bmy / 100);
                    }  
                
                }
                
                //좌측방향
                if (this.enemyx  > this.weapponArray[i].bmx){ 
                //총알이 적보다 좌측 아래로 향할때                 
                    for (z=0;z<10;z++){
                        Context.drawImage(this.weapponImage,this.weapponArray[i].bmx - z*2,this.weapponArray[i].bmy + z*2,this.weapponArray[i].bsize/2  + this.weapponArray[i].bmy / 200, this.weapponArray[i].bsize/2 - this.weapponArray[i].bmy / 100);
                    }
                }
            }
            //총알이 적보다 위 향할때
            else if (this.enemyy + this.enemyh > this.weapponArray[i].bmy){
                //우측방향
                if (this.enemyx  + this.enemyw < this.weapponArray[i].bmx){ 
                 for (z=0;z<5;z++){
                     Context.drawImage(this.weapponImage,this.weapponArray[i].bmx + z*2,this.weapponArray[i].bmy - z*2,this.weapponArray[i].bsize/2  + this.weapponArray[i].bmy / 200, this.weapponArray[i].bsize/2 + this.weapponArray[i].bmy / 200);
                 }

                }
                //좌측방향
                if (this.enemyx  + this.enemyw > this.weapponArray[i].bmx){ 
                //총알이 적보다 좌측 아래로 향할때                 
                 for (z=0;z<5;z++){
                     Context.drawImage(this.weapponImage,this.weapponArray[i].bmx - z*2,this.weapponArray[i].bmy - z*2,this.weapponArray[i].bsize/2 + this.weapponArray[i].bmy / 200, this.weapponArray[i].bsize/2 - this.weapponArray[i].bmy / 200);
                 }
                }
            }else {
                //그외  
                for (z=0;z<5;z++){
                    Context.drawImage(this.weapponImage,this.weapponArray[i].bmx,this.weapponArray[i].bmy,this.weapponArray[i].bsize/4 + this.weapponArray[i].bmy / 200, this.weapponArray[i].bsize/2 + this.weapponArray[i].bmy / 100);      
                }
            } 

             
        }

        if (this.enemy_type == 6){     //적 타입이 6인경우 좌.우에서 레이져 발사.

            //레이져 특징 : 좌우에서 발사
            this.weappon_size = this.weappon_size + 0.4;


            //미사일 화면 이탈시 또는 미사일이 너무 커지면
            if (this.weapponArray[i].bsize >= 100){
                this.weapponArray[i].bsize = this.weapponArray[i].bsize - 1;
                this.weappon_size = this.weappon_size - 0.1;
            }


            //미사일이 플레이어보다 커지면
            if (this.weapponArray[i].bsize >= playerHeight/2){
                this.weapponArray[i].bsize = this.weapponArray[i].bsize - 1;
                this.weappon_size = this.weappon_size - 0.1;
            }     
            
            //2.좌우로 흔들린다.
            // this.weapponArray[i].bmx = this.weapponArray[i].bmx + Math.floor(Math.random()*10) - Math.floor(Math.random()*10);
            // this.weapponArray[i].bmy = this.weapponArray[i].bmy + Math.floor(Math.random()*2) - Math.floor(Math.random()*3);
            //3.속도가 빠르다.
            this.weappon_speed = 1;

            //4.플레이어 위치에 따른 미사일 방향 변경된다.
            if (playerY >= this.enemyy + this.enemyh/2 + theCanvas.clientHeight / 6){
                this.weappon_upDown = 1;
                //console.log('1')
            }else if (playerY <=  this.enemyy - this.enemyh/2 - theCanvas.clientHeight / 6){
                this.weappon_upDown = -1;
                //console.log('2')
            }else if (playerX <=  this.enemyx + this.enemyw/2 - theCanvas.clientWidth / 3){
                this.weappon_leftRight = -1;
                this.weappon_upDown = this.weappon_tmp_random;
                //console.log('3')
            }else if (playerX >=  this.enemyx - this.enemyw/2 - theCanvas.clientWidth / 3){
                this.weappon_leftRight = 1;
                this.weappon_upDown = this.weappon_tmp_random;
                //console.log('4')
            }


            this.weapponArray[i].bmx =  this.weapponArray[i].bmx + this.weapponArray[i].bdirection * this.weappon_leftRight;
            this.weapponArray[i].bsize = this.weappon_size;
            this.weapponArray[i].bmy = this.weapponArray[i].bmy + this.weapponArray[i].bsize * this.weappon_upDown / (Math.floor(Math.random()*1) + 2); //<= 총알 속도의 핵심(his.weappon_upDown / 4).
            //this.weapponArray[i].bmy  = this.weapponArray[i].bmy  * this.weapponArray[i].bspeed; 
            //Context.drawImage(this.weapponImage,this.weapponArray[i].bmx,this.weapponArray[i].bmy,this.weapponArray[i].bsize/10  + this.weapponArray[i].bmy / 100,this.weapponArray[i].bsize / 5 + this.weapponArray[i].bmy / 50);
            

            if (this.enemyxx > this.weapponArray[i].bmx){
                for (z=0;z<5;z++){ 
                    Context.drawImage(this.weapponImage,this.weapponArray[i].bmx + z*(Math.floor(Math.random()*2) + 2),this.weapponArray[i].bmy,this.weapponArray[i].bsize/5  + this.weapponArray[i].bmy / 200 + z/2,this.weapponArray[i].bsize/2 + this.weapponArray[i].bmy / 100 + z/2);
                }
            }else {
                for (z=0;z<5;z++){ 
                    Context.drawImage(this.weapponImage,this.weapponArray[i].bmx - z*(Math.floor(Math.random()*2) + 2),this.weapponArray[i].bmy,this.weapponArray[i].bsize/5  + this.weapponArray[i].bmy / 200 + z/2,this.weapponArray[i].bsize/2 + this.weapponArray[i].bmy / 100 + z/2);
                } 
            }

        } 

        if (this.enemy_type == 4){   

            //if (this.weappon_index%4==0){ 
            if (gameTime <= 2000){ 
                // this.weapponImage = laserImage;
                // this.weapponImage.src = laserImage.src;
                //this.weapponImage = weappon01Image;
                //this.weapponImage.src = weappon01Image.src;
                
                this.weappon_size = this.weappon_size - 4;
                this.weappon_speed = 2;

                this.weapponArray[i].bsize = this.weappon_size - 4;
                this.weapponArray[i].bmy = this.weapponArray[i].bmy - this.weappon_speed - 10; //<= 총알 속도의 핵심(his.weappon_upDown / 4).
                for (z=0;z<4;z++){ 
                    Context.drawImage(this.weapponImage,this.weapponArray[i].bmx + z*(Math.floor(Math.random()*2) + 2),this.weapponArray[i].bmy,this.weapponArray[i].bsize/200  - this.weapponArray[i].bmy / 200 + z/2,this.weapponArray[i].bsize/2 + this.weapponArray[i].bmy / 100 + z/2);
                } 
                return;
             
            }else {

                //this.weapponImage = weappon03Image;
                //this.weapponImage.src = weappon03Image.src;
                
                //유도 미사일 특징
                //1.크기가 크다. 느리다
                //this.weappon_size = this.weappon_size + this.enemy_size/10;
                this.weappon_size = this.weappon_size + 0.2;


                //미사일 화면 이탈시 또는 미사일이 너무 커지면
                if (this.weapponArray[i].bsize >= 60){
                    this.weapponArray[i].bsize = this.weapponArray[i].bsize - 1;
                    this.weappon_size = this.weappon_size - 0.1;
                }


                //미사일이 플레이어보다 커지면
                if (this.weapponArray[i].bsize >= playerHeight/2){
                    this.weapponArray[i].bsize = this.weapponArray[i].bsize - 1;
                    this.weappon_size = this.weappon_size - 0.1;
                }     
                
                //2.좌우로 흔들린다.
                this.weapponArray[i].bmx = this.weapponArray[i].bmx + Math.floor(Math.random()*10) - Math.floor(Math.random()*20);
                this.weapponArray[i].bmy = this.weapponArray[i].bmy + Math.floor(Math.random()*2) - Math.floor(Math.random()*5);
                //3.속도가 느리다.
                this.weappon_speed = 1;

                //4.플레이어 위치에 따른 미사일 방향 변경된다.
                if (playerY >= this.enemyy + this.enemyh/2){
                    this.weappon_upDown = 1;
                    //console.log('1')
                }else if (playerY <=  this.enemyy - this.enemyh/2){
                    this.weappon_upDown = -1;
                    //console.log('2')
                }else if (playerX <=  this.enemyx + this.enemyw/2 - theCanvas.clientWidth / 3){
                    this.weappon_leftRight = -1;
                    this.weappon_upDown = this.weappon_tmp_random;
                    //console.log('3')
                }else if (playerX >=  this.enemyx - this.enemyw/2 - theCanvas.clientWidth / 3){
                    this.weappon_leftRight = 1;
                    this.weappon_upDown = this.weappon_tmp_random;
                    //console.log('4')
                }


                this.weapponArray[i].bmx =  this.weapponArray[i].bmx + this.weapponArray[i].bdirection * this.weappon_leftRight;
                this.weapponArray[i].bsize = this.weappon_size;
                this.weapponArray[i].bmy = this.weapponArray[i].bmy + this.weapponArray[i].bsize * this.weappon_upDown / (Math.floor(Math.random()*1) + 2); //<= 총알 속도의 핵심(his.weappon_upDown / 4).
                //this.weapponArray[i].bmy  = this.weapponArray[i].bmy  * this.weapponArray[i].bspeed; 
                //Context.drawImage(this.weapponImage,this.weapponArray[i].bmx,this.weapponArray[i].bmy,this.weapponArray[i].bsize/10  + this.weapponArray[i].bmy / 100,this.weapponArray[i].bsize / 5 + this.weapponArray[i].bmy / 50);
                

                if (this.enemyxx > this.weapponArray[i].bmx){
                    for (z=0;z<5;z++){ 
                        Context.drawImage(this.weapponImage,this.weapponArray[i].bmx + z*(Math.floor(Math.random()*2) + 2),this.weapponArray[i].bmy,this.weapponArray[i].bsize/5  + this.weapponArray[i].bmy / 200 + z/2,this.weapponArray[i].bsize/2 + this.weapponArray[i].bmy / 100 + z/2);
                    }
                }else {
                    for (z=0;z<5;z++){ 
                        Context.drawImage(this.weapponImage,this.weapponArray[i].bmx - z*(Math.floor(Math.random()*2) + 2),this.weapponArray[i].bmy,this.weapponArray[i].bsize/5  + this.weapponArray[i].bmy / 200 + z/2,this.weapponArray[i].bsize/2 + this.weapponArray[i].bmy / 100 + z/2);
                    } 
                }
            }

        } 

        //보스 총알 : 보스의 무기는 미사일과 레이져
        //if (this.enemy_type == 3){     //적 타입이 2인경우만 유도탄
        if (this.enemy_type == 3){     //적 타입이 2인경우만 유도탄
            //console.log("this.enemy_life",this.enemy_life)   

            if (this.enemy_life >= 70){

                this.weapponImage = weappon03Image;
                //유도 미사일 특징
                //1.크기가 크다. 느리다
                //this.weappon_size = this.weappon_size + this.enemy_size/10;
                this.weappon_size = this.weappon_size + 0.2;


                //미사일 화면 이탈시 또는 미사일이 너무 커지면
                if (this.weapponArray[i].bsize >= 60){
                    this.weapponArray[i].bsize = this.weapponArray[i].bsize - 1;
                    this.weappon_size = this.weappon_size - 0.1;
                }


                //미사일이 플레이어보다 커지면
                if (this.weapponArray[i].bsize >= playerHeight/3){
                    this.weapponArray[i].bsize = this.weapponArray[i].bsize - 1;
                    this.weappon_size = this.weappon_size - 0.1;
                }     
                
                //2.좌우로 흔들린다.
                this.weapponArray[i].bmx = this.weapponArray[i].bmx + Math.floor(Math.random()*10) - Math.floor(Math.random()*15);
                this.weapponArray[i].bmy = this.weapponArray[i].bmy + Math.floor(Math.random()*2) - Math.floor(Math.random()*8);
                //3.속도가 느리다.
                this.weappon_speed = 1/4;

                //4.플레이어 위치에 따른 미사일 방향 변경된다.
                if (playerY >= this.enemyy + this.enemyh/2 + theCanvas.clientHeight / 6){
                    this.weappon_upDown = 1;
                    //console.log('1')
                }else if (playerY <=  this.enemyy - this.enemyh/2 - theCanvas.clientHeight / 6){
                    this.weappon_upDown = -1;
                    //console.log('2')
                }else if (playerX <=  this.enemyx + this.enemyw/2 - theCanvas.clientWidth / 3){
                    this.weappon_leftRight = -1;
                    this.weappon_upDown = this.weappon_tmp_random;
                    //console.log('3')
                }else if (playerX >=  this.enemyx - this.enemyw/2 - theCanvas.clientWidth / 3){
                    this.weappon_leftRight = 1;
                    this.weappon_upDown = this.weappon_tmp_random;
                    //console.log('4')
                }


                this.weapponArray[i].bmx =  this.weapponArray[i].bmx + this.weapponArray[i].bdirection * this.weappon_leftRight;
                this.weapponArray[i].bsize = this.weappon_size - 1;
                this.weapponArray[i].bmy = this.weapponArray[i].bmy + this.weapponArray[i].bsize * this.weappon_upDown / (Math.floor(Math.random()*1) + 4); //<= 유도미사일 속도의 핵심(his.weappon_upDown / 4).
                //this.weapponArray[i].bmy  = this.weapponArray[i].bmy  * this.weapponArray[i].bspeed; 
                //Context.drawImage(this.weapponImage,this.weapponArray[i].bmx,this.weapponArray[i].bmy,this.weapponArray[i].bsize/10  + this.weapponArray[i].bmy / 100,this.weapponArray[i].bsize / 5 + this.weapponArray[i].bmy / 50);
                

                if (this.enemyxx > this.weapponArray[i].bmx){
                    for (z=0;z<5;z++){ 
                        Context.drawImage(this.weapponImage,this.weapponArray[i].bmx + z*(Math.floor(Math.random()*2) + 2),this.weapponArray[i].bmy,this.weapponArray[i].bsize/5  + this.weapponArray[i].bmy / 200 + z/2,this.weapponArray[i].bsize/2 + this.weapponArray[i].bmy / 100 + z/2);
                    }
                }else {
                    for (z=0;z<5;z++){ 
                        Context.drawImage(this.weapponImage,this.weapponArray[i].bmx - z*(Math.floor(Math.random()*2) + 2),this.weapponArray[i].bmy,this.weapponArray[i].bsize/5  + this.weapponArray[i].bmy / 200 + z/2,this.weapponArray[i].bsize/2 + this.weapponArray[i].bmy / 100 + z/2);
                    } 
                }

            }else if (this.enemy_life >= 40){
             
                //보스가 날개를 접는다. 
                this.enemyImage = enemy03_01Image; 

                this.weapponImage = weappon01Image;
                // shootgun_sound.currentTime  = 0;
                // shootgun_sound.play();   //보스 무기 사운드 
                // shootgun_sound.currentTime  = 0;

                add_borderX = theCanvas.clientWidth;  //총알이 리셋되는 경계를 늘려주는 변수(총알이 밖으로 나가면 전체가 초기화 되는 현상때문에)
                add_borderY = theCanvas.clientHeight;  //총알이 리셋되는 경계를 늘려주는 변수(총알이 밖으로 나가면 전체가 초기화 되는 현상때문에)
    
                //일반총알 특징, 작다, 빠르다
                //총알인경우 플레이어 위치와 상관없이 위.아래(y축)으로만 진행한다.
                //this.weappon_size = this.weappon_size + this.enemy_size/20;
                //this.weappon_size = this.weappon_size + 1;
                this.weappon_size = this.weappon_size + 0.2;  

                //미사일 화면 이탈시 또는 미사일이 너무 커지면
                if (this.weapponArray[i].bsize >= 100){
                
                    // this.weapponArray[i].bsize = this.weapponArray[i].bsize + 1;
                    // this.weappon_size = this.weappon_size  + 1;
                    this.weappon_init();
                } 
    

                //레이져가 플레이어보다 커지면
                if (this.weapponArray[i].bsize >= playerHeight/2){
                
                    // this.weapponArray[i].bsize = this.weapponArray[i].bsize + 1;
                    // this.weappon_size = this.weappon_size + 1;
                    this.weappon_init();
                }              
    
                // //총알 반은 위로 반은 아래로향한다.
                // if (this.weappon_index%4 == 0){
                //     this.weappon_upDown = 1;
                //     this.weappon_leftRight =  1 * (Math.floor(Math.random() * 1)==0?1:-1);
                // }else if (this.weappon_index%4 == 1){
                //     this.weappon_upDown = -1;
                //     this.weappon_leftRight =  1 * (Math.floor(Math.random() * 1)==0?1:-1);
                // }else if (this.weappon_index%4 == 2){
                //     this.weappon_leftRight = -1 - (Math.floor(Math.random() * 1) + 1);
                //     this.weappon_upDown = this.weappon_tmp_random * (Math.floor(Math.random() * 1)==0?1:-1);
                // }else {
                //     this.weappon_leftRight = 1 + (Math.floor(Math.random() * 1) + 1);
                //     this.weappon_upDown = this.weappon_tmp_random * (Math.floor(Math.random() * 1)==0?1:-1);
                // }
    
                this.weapponArray[i].bmx =  this.weapponArray[i].bmx + this.weapponArray[i].bdirection * this.weappon_leftRight * 2;
                this.weapponArray[i].bsize = this.weappon_size + 0.2;
                this.weapponArray[i].bmy = this.weapponArray[i].bmy + this.weapponArray[i].bsize * this.weappon_upDown / (Math.floor(Math.random()*1) + 2); //<= 총알 속도의 핵심(his.weappon_upDown / 4).
                //this.weapponArray[i].bmy  = this.weapponArray[i].bmy  * this.weapponArray[i].bspeed* 2; 
                
                // for (z=0;z<10;z++){
                     
                //     Context.drawImage(this.weapponImage,this.weapponArray[i].bmx + z*2,this.weapponArray[i].bmy + z*2,this.weapponArray[i].bsize/5  + this.weapponArray[i].bmy / 200,this.weapponArray[i].bsize/2 + this.weapponArray[i].bmy / 100);
                // }
    

                //플레이어의 위치에 따라 적이 유리한 공격위치를 점유하도록 한다.
                if(playerX > this.enemyx){
                    this.enemyx = this.enemyx + 0.1 + Math.floor(Math.random()*2)/10;
                    this.enemyy = this.enemyy - 0.02;
                }else {
                    this.enemyx = this.enemyx - 0.1 - Math.floor(Math.random()*2)/10;
                    this.enemyy = this.enemyy + 0.02
                }

                if(playerY < this.enemyy){
                    this.enemyx = this.enemyx + 0.02;
                    this.enemyy = this.enemyy - 0.1;
                }else {
                    this.enemyx = this.enemyx - 0.02;
                    this.enemyy = this.enemyy + 0.04;
                }

                //총알이 적보다 아래로 향할때
                if (this.enemyy   < this.weapponArray[i].bmy){
                    //우측방향
                    if (this.enemyx < this.weapponArray[i].bmx){ 
                        for (z=0;z<8;z++){
                            Context.drawImage(this.weapponImage,this.weapponArray[i].bmx + z*2,this.weapponArray[i].bmy + z*2,this.weapponArray[i].bsize/2 + this.weapponArray[i].bmy / 200, this.weapponArray[i].bsize/2 - this.weapponArray[i].bmy / 100);
                        }  
                    
                    }
                    
                    //좌측방향
                    if (this.enemyx  > this.weapponArray[i].bmx){ 
                    //총알이 적보다 좌측 아래로 향할때                 
                        for (z=0;z<8;z++){
                            Context.drawImage(this.weapponImage,this.weapponArray[i].bmx - z*2,this.weapponArray[i].bmy + z*2,this.weapponArray[i].bsize/2  + this.weapponArray[i].bmy / 200, this.weapponArray[i].bsize/2 - this.weapponArray[i].bmy / 100);
                        }
                    }
                }
                //총알이 적보다 위 향할때
                else if (this.enemyy + this.enemyh > this.weapponArray[i].bmy){
                    //우측방향
                    if (this.enemyx  + this.enemyw < this.weapponArray[i].bmx){ 
                     for (z=0;z<10;z++){
                         Context.drawImage(this.weapponImage,this.weapponArray[i].bmx + z*2,this.weapponArray[i].bmy - z*2,this.weapponArray[i].bsize/2  + this.weapponArray[i].bmy / 200, this.weapponArray[i].bsize/2 + this.weapponArray[i].bmy / 200);
                     }
    
                    }
                    //좌측방향
                    if (this.enemyx  + this.enemyw > this.weapponArray[i].bmx){ 
                    //총알이 적보다 좌측 아래로 향할때                 
                     for (z=0;z<8;z++){
                         Context.drawImage(this.weapponImage,this.weapponArray[i].bmx - z*2,this.weapponArray[i].bmy - z*2,this.weapponArray[i].bsize/2 + this.weapponArray[i].bmy / 200, this.weapponArray[i].bsize/2 - this.weapponArray[i].bmy / 200);
                     }
                    }
                }else {
                    //그외  
                    for (z=0;z<8;z++){
                        Context.drawImage(this.weapponImage,this.weapponArray[i].bmx,this.weapponArray[i].bmy,this.weapponArray[i].bsize/4 + this.weapponArray[i].bmy / 200, this.weapponArray[i].bsize/2 + this.weapponArray[i].bmy / 100);      
                    }
                }   
            }else if (this.enemy_life >= 30){
                //보스가 날개를 편다. 
                this.enemyImage = enemy03Image; 
                this.weapponImage = weappon02Image;
                //유도 미사일 특징
                //1.크기가 크다. 느리다
                //this.weappon_size = this.weappon_size + this.enemy_size/10;
                this.weappon_size = this.weappon_size + 0.3;


                //미사일 화면 이탈시 또는 미사일이 너무 커지면
                if (this.weapponArray[i].bsize >= 100){
                    this.weapponArray[i].bsize = this.weapponArray[i].bsize - 1;
                    this.weappon_size = this.weappon_size - 0.1;
                }


                //미사일이 플레이어보다 커지면
                if (this.weapponArray[i].bsize >= playerHeight/2){
                    this.weapponArray[i].bsize = this.weapponArray[i].bsize - 1;
                    this.weappon_size = this.weappon_size - 0.1;
                }     
                
                //2.좌우로 흔들린다.
                this.weapponArray[i].bmx = this.weapponArray[i].bmx + Math.floor(Math.random()*12) - Math.floor(Math.random()*18);
                this.weapponArray[i].bmy = this.weapponArray[i].bmy + Math.floor(Math.random()*6) - Math.floor(Math.random()*14);
                //3.속도가 느리다.
                this.weappon_speed = 1/2;

                //4.플레이어 위치에 따른 미사일 방향 변경된다.
                if (playerY >= this.enemyy + this.enemyh/2 + theCanvas.clientHeight / 6){
                    this.weappon_upDown = 1;
                    //console.log('1')
                }else if (playerY <=  this.enemyy - this.enemyh/2 - theCanvas.clientHeight / 6){
                    this.weappon_upDown = -1;
                    //console.log('2')
                }else if (playerX <=  this.enemyx + this.enemyw/2 - theCanvas.clientWidth / 3){
                    this.weappon_leftRight = -1;
                    this.weappon_upDown = this.weappon_tmp_random;
                    //console.log('3')
                }else if (playerX >=  this.enemyx - this.enemyw/2 - theCanvas.clientWidth / 3){
                    this.weappon_leftRight = 1;
                    this.weappon_upDown = this.weappon_tmp_random;
                    //console.log('4')
                }


                this.weapponArray[i].bmx =  this.weapponArray[i].bmx + this.weapponArray[i].bdirection * this.weappon_leftRight;
                this.weapponArray[i].bsize = this.weappon_size;
                this.weapponArray[i].bmy = this.weapponArray[i].bmy + this.weapponArray[i].bsize * this.weappon_upDown / (Math.floor(Math.random()*1) + 2); //<= 총알 속도의 핵심(his.weappon_upDown / 4).
                //this.weapponArray[i].bmy  = this.weapponArray[i].bmy  * this.weapponArray[i].bspeed; 
                //Context.drawImage(this.weapponImage,this.weapponArray[i].bmx,this.weapponArray[i].bmy,this.weapponArray[i].bsize/10  + this.weapponArray[i].bmy / 100,this.weapponArray[i].bsize / 5 + this.weapponArray[i].bmy / 50);
                

                if (this.enemyxx > this.weapponArray[i].bmx){
                    for (z=0;z<10;z++){ 
                        Context.drawImage(this.weapponImage,this.weapponArray[i].bmx + z*(Math.floor(Math.random()*2) + 2),this.weapponArray[i].bmy,this.weapponArray[i].bsize/5  + this.weapponArray[i].bmy / 200 + z/2,this.weapponArray[i].bsize/2 + this.weapponArray[i].bmy / 100 + z/2);
                    }
                }else {
                    for (z=0;z<10;z++){ 
                        Context.drawImage(this.weapponImage,this.weapponArray[i].bmx - z*(Math.floor(Math.random()*2) + 2),this.weapponArray[i].bmy,this.weapponArray[i].bsize/5  + this.weapponArray[i].bmy / 200 + z/2,this.weapponArray[i].bsize/2 + this.weapponArray[i].bmy / 100 + z/2);
                    } 
                }

            }else if (this.enemy_life >= 15){

                //보스가 날개를 접는다. 
                this.enemyImage = enemy03_01Image; 
                // beam_sound.currentTime  = 0;
                // beam_sound.play();   //보스 무기 사운드   

                //적의 속도가 빨라진다.
                // this.enemyxx=this.enemyxx*1.5;
                // this.enemyyy=this.enemyyy*1.5;
                
                if (i%2 == 0){

                    this.weapponImage = weappon03Image;
                    //유도 미사일 특징
                    //1.크기가 크다. 느리다
                    //this.weappon_size = this.weappon_size + this.enemy_size/10;
                    this.weappon_size = this.weappon_size + 0.3;
    
                    //미사일 화면 이탈시 또는 미사일이 너무 커지면
                    if (this.weapponArray[i].bsize >= 100){
                        this.weapponArray[i].bsize = this.weapponArray[i].bsize - 1;
                        this.weappon_size = this.weappon_size - 1;
                        //this.weappon_init();
                    }
    
    
                    //미사일이 플레이어보다 커지면
                    if (this.weapponArray[i].bsize >= playerHeight/2){
                        this.weapponArray[i].bsize = this.weapponArray[i].bsize - 1;
                        this.weappon_size = this.weappon_size - 1;
                        //this.weappon_init();
                    }     
                    
                    //2.좌우로 흔들린다.
                    this.weapponArray[i].bmx = this.weapponArray[i].bmx + Math.floor(Math.random()*10) - Math.floor(Math.random()*15);
                    this.weapponArray[i].bmy = this.weapponArray[i].bmy + Math.floor(Math.random()*2) - Math.floor(Math.random()*8);
                    //3.속도가 느리다.
                    this.weappon_speed = 1/2;
    
                    //4.플레이어 위치에 따른 미사일 방향 변경된다.
                    if (playerY >= this.enemyy + this.enemyh/2 + theCanvas.clientHeight / 6){
                        this.weappon_upDown = 1;
                        //console.log('1')
                    }else if (playerY <=  this.enemyy - this.enemyh/2 - theCanvas.clientHeight / 6){
                        this.weappon_upDown = -1;
                        //console.log('2')
                    }else if (playerX <=  this.enemyx + this.enemyw/2 - theCanvas.clientWidth / 3){
                        this.weappon_leftRight = -1;
                        this.weappon_upDown = this.weappon_tmp_random;
                        //console.log('3')
                    }else if (playerX >=  this.enemyx - this.enemyw/2 - theCanvas.clientWidth / 3){
                        this.weappon_leftRight = 1;
                        this.weappon_upDown = this.weappon_tmp_random;
                        //console.log('4')
                    } 
    
                    this.weapponArray[i].bmx =  this.weapponArray[i].bmx + this.weapponArray[i].bdirection * this.weappon_leftRight;
                    this.weapponArray[i].bsize = this.weappon_size;
                    this.weapponArray[i].bmy = this.weapponArray[i].bmy + this.weapponArray[i].bsize * this.weappon_upDown / (Math.floor(Math.random()*1) + 2); //<= 총알 속도의 핵심(his.weappon_upDown / 4).
                    //this.weapponArray[i].bmy  = this.weapponArray[i].bmy  * this.weapponArray[i].bspeed; 
                    //Context.drawImage(this.weapponImage,this.weapponArray[i].bmx,this.weapponArray[i].bmy,this.weapponArray[i].bsize/10  + this.weapponArray[i].bmy / 100,this.weapponArray[i].bsize / 5 + this.weapponArray[i].bmy / 50);
                    
    
                    if (this.enemyxx > this.weapponArray[i].bmx){
                        for (z=0;z<20;z++){ 
                            Context.drawImage(this.weapponImage,this.weapponArray[i].bmx + z*(Math.floor(Math.random()*2) + 2),this.weapponArray[i].bmy,this.weapponArray[i].bsize/5  + this.weapponArray[i].bmy / 200 + z/2,this.weapponArray[i].bsize/2 + this.weapponArray[i].bmy / 100 + z/2);
                        }
                    }else {
                        for (z=0;z<20;z++){ 
                            Context.drawImage(this.weapponImage,this.weapponArray[i].bmx - z*(Math.floor(Math.random()*2) + 2),this.weapponArray[i].bmy,this.weapponArray[i].bsize/5  + this.weapponArray[i].bmy / 200 + z/2,this.weapponArray[i].bsize/2 + this.weapponArray[i].bmy / 100 + z/2);
                        } 
                    }
                }else {                
                    this.weapponImage = weappon01Image;
                    //레이져
                    add_borderX = theCanvas.clientWidth;  //총알이 리셋되는 경계를 늘려주는 변수(총알이 밖으로 나가면 전체가 초기화 되는 현상때문에)
                    add_borderY = theCanvas.clientHeight;  //총알이 리셋되는 경계를 늘려주는 변수(총알이 밖으로 나가면 전체가 초기화 되는 현상때문에)

                    //일반총알 특징, 작다, 빠르다
                    //총알인경우 플레이어 위치와 상관없이 위.아래(y축)으로만 진행한다.
                    //this.weappon_size = this.weappon_size + this.enemy_size/20;
                    //this.weappon_size = this.weappon_size + 1;
                    this.weappon_size = this.weappon_size + 0.3;
        

                    //미사일 화면 이탈시 또는 미사일이 너무 커지면
                    if (this.weapponArray[i].bsize >= 100){
                    
                        // this.weapponArray[i].bsize = this.weapponArray[i].bsize + 1;
                        // this.weappon_size = this.weappon_size  + 1;
                        this.weappon_init();
                    } 
        

                    //레이져가 플레이어보다 커지면
                    if (this.weapponArray[i].bsize >= playerHeight){
                    
                        // this.weapponArray[i].bsize = this.weapponArray[i].bsize + 1;
                        // this.weappon_size = this.weappon_size + 1;
                        this.weappon_init();
                    }            

                    //총알 반은 위로 반은 아래로향한다.
                    if (this.weappon_index%4 == 0){
                        this.weappon_upDown = 1;
                        this.weappon_leftRight =  1 * (Math.floor(Math.random() * 1)==0?1:-1);
                    }else if (this.weappon_index%4 == 1){
                        this.weappon_upDown = -1;
                        this.weappon_leftRight =  1 * (Math.floor(Math.random() * 1)==0?1:-1);
                    }else if (this.weappon_index%4 == 2){
                        this.weappon_leftRight = -1 - (Math.floor(Math.random() * 1) + 1);
                        this.weappon_upDown = this.weappon_tmp_random * (Math.floor(Math.random() * 1)==0?1:-1);
                    }else {
                        this.weappon_leftRight = 1 + (Math.floor(Math.random() * 1) + 1);
                        this.weappon_upDown = this.weappon_tmp_random * (Math.floor(Math.random() * 1)==0?1:-1);
                    }

                    this.weapponArray[i].bmx =  this.weapponArray[i].bmx + this.weapponArray[i].bdirection * this.weappon_leftRight;
                    this.weapponArray[i].bsize = this.weappon_size;
                    this.weapponArray[i].bmy = this.weapponArray[i].bmy + this.weapponArray[i].bsize * this.weappon_upDown / (Math.floor(Math.random()*1) + 2); //<= 총알 속도의 핵심(his.weappon_upDown / 4).
                    this.weapponArray[i].bmy  = this.weapponArray[i].bmy  * this.weapponArray[i].bspeed; 
                    
                    // for (z=0;z<10;z++){
                        
                    //     Context.drawImage(this.weapponImage,this.weapponArray[i].bmx + z*2,this.weapponArray[i].bmy + z*2,this.weapponArray[i].bsize/5  + this.weapponArray[i].bmy / 200,this.weapponArray[i].bsize/2 + this.weapponArray[i].bmy / 100);
                    // }

                    //총알이 적보다 아래로 향할때
                    if (this.enemyy   < this.weapponArray[i].bmy){
                        //우측방향
                        if (this.enemyx < this.weapponArray[i].bmx){ 
                            for (z=0;z<20;z++){
                                Context.drawImage(this.weapponImage,this.weapponArray[i].bmx + z*2,this.weapponArray[i].bmy + z*2,this.weapponArray[i].bsize/2 + this.weapponArray[i].bmy / 200, this.weapponArray[i].bsize/2 - this.weapponArray[i].bmy / 100);
                            }  
                        
                        }
                        
                        //좌측방향
                        if (this.enemyx  > this.weapponArray[i].bmx){ 
                        //총알이 적보다 좌측 아래로 향할때                 
                            for (z=0;z<20;z++){
                                Context.drawImage(this.weapponImage,this.weapponArray[i].bmx - z*2,this.weapponArray[i].bmy + z*2,this.weapponArray[i].bsize/2  + this.weapponArray[i].bmy / 200, this.weapponArray[i].bsize/2 - this.weapponArray[i].bmy / 100);
                            }
                        }
                    }
                    //총알이 적보다 위 향할때
                    else if (this.enemyy + this.enemyh > this.weapponArray[i].bmy){
                        //우측방향
                        if (this.enemyx  + this.enemyw < this.weapponArray[i].bmx){ 
                        for (z=0;z<20;z++){
                            Context.drawImage(this.weapponImage,this.weapponArray[i].bmx + z*2,this.weapponArray[i].bmy - z*2,this.weapponArray[i].bsize/2  + this.weapponArray[i].bmy / 200, this.weapponArray[i].bsize/2 + this.weapponArray[i].bmy / 200);
                        }

                        }
                        //좌측방향
                        if (this.enemyx  + this.enemyw > this.weapponArray[i].bmx){ 
                        //총알이 적보다 좌측 아래로 향할때                 
                        for (z=0;z<20;z++){
                            Context.drawImage(this.weapponImage,this.weapponArray[i].bmx - z*2,this.weapponArray[i].bmy - z*2,this.weapponArray[i].bsize/2 + this.weapponArray[i].bmy / 200, this.weapponArray[i].bsize/2 - this.weapponArray[i].bmy / 200);
                        }
                        }
                    }else {
                        //그외  
                        for (z=0;z<5;z++){
                            Context.drawImage(this.weapponImage,this.weapponArray[i].bmx,this.weapponArray[i].bmy,this.weapponArray[i].bsize/4 + this.weapponArray[i].bmy / 200, this.weapponArray[i].bsize/2 + this.weapponArray[i].bmy / 100);      
                        }
                    } 
                } 

            }else {
                
                this.weapponImage = weappon01Image;  
                // shootgun_sound.currentTime  = 0;
                // shootgun_sound.play();   //보스 무기 사운드 
                // shootgun_sound.currentTime  = 0;

                add_borderX = theCanvas.clientWidth;  //총알이 리셋되는 경계를 늘려주는 변수(총알이 밖으로 나가면 전체가 초기화 되는 현상때문에)
                add_borderY = theCanvas.clientHeight;  //총알이 리셋되는 경계를 늘려주는 변수(총알이 밖으로 나가면 전체가 초기화 되는 현상때문에)

                //일반총알 특징, 작다, 빠르다
                //총알인경우 플레이어 위치와 상관없이 위.아래(y축)으로만 진행한다.
                //this.weappon_size = this.weappon_size + this.enemy_size/20;
                //this.weappon_size = this.weappon_size + 1;
                //적 총알의 원근감을 위해 크기에 *this.Edistance/4
                //this.weappon_size = this.weappon_size + 0.2; 
                this.weapponArray[i].bsize = (this.weappon_size + 0.2)*this.Edistance/4; 
                this.weapponArray[i].bspeed = this.weapponArray[i].bspeed*this.Edistance/3; 

                //미사일 화면 이탈시 또는 미사일이 너무 커지면
                if (this.weapponArray[i].bsize >= 100){
                
                    // this.weapponArray[i].bsize = this.weapponArray[i].bsize + 1;
                    // this.weappon_size = this.weappon_size  + 1;
                    this.weappon_init();
                } 


                //레이져가 플레이어보다 커지면
                if (this.weapponArray[i].bsize >= playerHeight/2){
                
                    // this.weapponArray[i].bsize = this.weapponArray[i].bsize + 1;
                    // this.weappon_size = this.weappon_size + 1;
                    this.weappon_init();
                }              

                // //총알 반은 위로 반은 아래로향한다.
                // if (this.weappon_index%4 == 0){
                //     this.weappon_upDown = 1;
                //     this.weappon_leftRight =  1 * (Math.floor(Math.random() * 1)==0?1:-1);
                // }else if (this.weappon_index%4 == 1){
                //     this.weappon_upDown = -1;
                //     this.weappon_leftRight =  1 * (Math.floor(Math.random() * 1)==0?1:-1);
                // }else if (this.weappon_index%4 == 2){
                //     this.weappon_leftRight = -1 - (Math.floor(Math.random() * 1) + 1);
                //     this.weappon_upDown = this.weappon_tmp_random * (Math.floor(Math.random() * 1)==0?1:-1);
                // }else {
                //     this.weappon_leftRight = 1 + (Math.floor(Math.random() * 1) + 1);
                //     this.weappon_upDown = this.weappon_tmp_random * (Math.floor(Math.random() * 1)==0?1:-1);
                // }

                this.weapponArray[i].bmx =  this.weapponArray[i].bmx + this.weapponArray[i].bdirection * this.weappon_leftRight * 2;
                this.weapponArray[i].bsize = this.weappon_size++;
                this.weapponArray[i].bmy = this.weapponArray[i].bmy + this.weapponArray[i].bsize * this.weappon_upDown / (Math.floor(Math.random()*1) + 2); //<= 총알 속도의 핵심(his.weappon_upDown / 4).
                this.weapponArray[i].bmy  = this.weapponArray[i].bmy  * this.weapponArray[i].bspeed * 2; 
                
                // for (z=0;z<10;z++){
                    
                //     Context.drawImage(this.weapponImage,this.weapponArray[i].bmx + z*2,this.weapponArray[i].bmy + z*2,this.weapponArray[i].bsize/5  + this.weapponArray[i].bmy / 200,this.weapponArray[i].bsize/2 + this.weapponArray[i].bmy / 100);
                // }


                //플레이어의 위치에 따라 적이 유리한 공격위치를 점유하도록 한다.
                if(playerX > this.enemyx){
                    this.enemyx = this.enemyx + 0.1 + Math.floor(Math.random()*4)/10;
                    this.enemyy = this.enemyy - 0.02;
                }else {
                    this.enemyx = this.enemyx - 0.1 - Math.floor(Math.random()*4)/10;
                    this.enemyy = this.enemyy + 0.02
                }

                if(playerY < this.enemyy){
                    this.enemyx = this.enemyx + 0.02;
                    this.enemyy = this.enemyy - 0.12;
                }else {
                    this.enemyx = this.enemyx - 0.02;
                    this.enemyy = this.enemyy + 0.04;
                }

                //총알이 적보다 아래로 향할때
                if (this.enemyy   < this.weapponArray[i].bmy){
                    //우측방향
                    if (this.enemyx < this.weapponArray[i].bmx){ 
                        for (z=0;z<12;z++){
                            Context.drawImage(this.weapponImage,this.weapponArray[i].bmx + z*2,this.weapponArray[i].bmy + z*1.5,this.weapponArray[i].bsize/2 + this.weapponArray[i].bmy / 200, this.weapponArray[i].bsize/2 - this.weapponArray[i].bmy / 100);
                        }  
                    
                    }
                    
                    //좌측방향
                    if (this.enemyx  > this.weapponArray[i].bmx){ 
                    //총알이 적보다 좌측 아래로 향할때                 
                        for (z=0;z<12;z++){
                            Context.drawImage(this.weapponImage,this.weapponArray[i].bmx - z*2,this.weapponArray[i].bmy + z*1.5,this.weapponArray[i].bsize/2  + this.weapponArray[i].bmy / 200, this.weapponArray[i].bsize/2 - this.weapponArray[i].bmy / 100);
                        }
                    }
                }
                //총알이 적보다 위 향할때
                else if (this.enemyy + this.enemyh > this.weapponArray[i].bmy){
                    //우측방향
                    if (this.enemyx  + this.enemyw < this.weapponArray[i].bmx){ 
                    for (z=0;z<12;z++){
                        Context.drawImage(this.weapponImage,this.weapponArray[i].bmx + z*2,this.weapponArray[i].bmy - z*1.5,this.weapponArray[i].bsize/2  + this.weapponArray[i].bmy / 200, this.weapponArray[i].bsize/2 + this.weapponArray[i].bmy / 200);
                    }

                    }
                    //좌측방향
                    if (this.enemyx  + this.enemyw > this.weapponArray[i].bmx){ 
                    //총알이 적보다 좌측 아래로 향할때                 
                    for (z=0;z<12;z++){
                        Context.drawImage(this.weapponImage,this.weapponArray[i].bmx - z*2,this.weapponArray[i].bmy - z*1.5,this.weapponArray[i].bsize/2 + this.weapponArray[i].bmy / 200, this.weapponArray[i].bsize/2 - this.weapponArray[i].bmy / 200);
                    }
                    }
                }else {
                    //그외  
                    for (z=0;z<12;z++){       
                        Context.drawImage(this.weapponImage,this.weapponArray[i].bmx,this.weapponArray[i].bmy,this.weapponArray[i].bsize/4 + this.weapponArray[i].bmy / 200, this.weapponArray[i].bsize/2 + this.weapponArray[i].bmy / 100);      
                    }
                }   
            }
        }
        
        if (this.enemy_type == 2){     //적 타입이 2인경우만 유도탄

            //유도 미사일 특징
            //1.크기가 크다. 느리다
            //this.weappon_size = this.weappon_size + this.enemy_size/10;
            this.weappon_size = this.weappon_size + 0.2;


            //미사일 화면 이탈시 또는 미사일이 너무 커지면
            if (this.weapponArray[i].bsize >= 100){
                this.weapponArray[i].bsize = this.weapponArray[i].bsize - 1;
                this.weappon_size = this.weappon_size - 0.1;
            }


            //미사일이 플레이어보다 커지면
            if (this.weapponArray[i].bsize >= playerHeight/2){
                this.weapponArray[i].bsize = this.weapponArray[i].bsize - 1;
                this.weappon_size = this.weappon_size - 0.1;
            }     
            
            //2.좌우로 흔들린다.
            this.weapponArray[i].bmx = this.weapponArray[i].bmx + Math.floor(Math.random()*10) - Math.floor(Math.random()*10);
            this.weapponArray[i].bmy = this.weapponArray[i].bmy + Math.floor(Math.random()*2) - Math.floor(Math.random()*3);
            //3.속도가 느리다.
            this.weappon_speed = 1/2;

            //4.플레이어 위치에 따른 미사일 방향 변경된다.
            if (playerY >= this.enemyy + this.enemyh/2 + theCanvas.clientHeight / 6){
                this.weappon_upDown = 1;
                //console.log('1')
            }else if (playerY <=  this.enemyy - this.enemyh/2 - theCanvas.clientHeight / 6){
                this.weappon_upDown = -1;
                //console.log('2')
            }else if (playerX <=  this.enemyx + this.enemyw/2 - theCanvas.clientWidth / 3){
                this.weappon_leftRight = -1;
                this.weappon_upDown = this.weappon_tmp_random;
                //console.log('3')
            }else if (playerX >=  this.enemyx - this.enemyw/2 - theCanvas.clientWidth / 3){
                this.weappon_leftRight = 1;
                this.weappon_upDown = this.weappon_tmp_random;
                //console.log('4')
            }


            this.weapponArray[i].bmx =  this.weapponArray[i].bmx + this.weapponArray[i].bdirection * this.weappon_leftRight;
            this.weapponArray[i].bsize = this.weappon_size;
            this.weapponArray[i].bmy = this.weapponArray[i].bmy + this.weapponArray[i].bsize * this.weappon_upDown / (Math.floor(Math.random()*1) + 2); //<= 총알 속도의 핵심(his.weappon_upDown / 4).
            //this.weapponArray[i].bmy  = this.weapponArray[i].bmy  * this.weapponArray[i].bspeed; 
            //Context.drawImage(this.weapponImage,this.weapponArray[i].bmx,this.weapponArray[i].bmy,this.weapponArray[i].bsize/10  + this.weapponArray[i].bmy / 100,this.weapponArray[i].bsize / 5 + this.weapponArray[i].bmy / 50);
            

            if (this.enemyxx > this.weapponArray[i].bmx){
                for (z=0;z<5;z++){ 
                    Context.drawImage(this.weapponImage,this.weapponArray[i].bmx + z*(Math.floor(Math.random()*2) + 2),this.weapponArray[i].bmy,this.weapponArray[i].bsize/5  + this.weapponArray[i].bmy / 200 + z/2,this.weapponArray[i].bsize/2 + this.weapponArray[i].bmy / 100 + z/2);
                }
            }else {
                for (z=0;z<5;z++){ 
                    Context.drawImage(this.weapponImage,this.weapponArray[i].bmx - z*(Math.floor(Math.random()*2) + 2),this.weapponArray[i].bmy,this.weapponArray[i].bsize/5  + this.weapponArray[i].bmy / 200 + z/2,this.weapponArray[i].bsize/2 + this.weapponArray[i].bmy / 100 + z/2);
                } 
            }

        }
        
        if (this.enemy_type == 1){     //적 타입이 1인경우만 레이져

            //레이져
            add_borderX = theCanvas.clientWidth;  //총알이 리셋되는 경계를 늘려주는 변수(총알이 밖으로 나가면 전체가 초기화 되는 현상때문에)
            add_borderY = theCanvas.clientHeight;  //총알이 리셋되는 경계를 늘려주는 변수(총알이 밖으로 나가면 전체가 초기화 되는 현상때문에)

            //일반총알 특징, 작다, 빠르다
            //총알인경우 플레이어 위치와 상관없이 위.아래(y축)으로만 진행한다.
            //this.weappon_size = this.weappon_size + this.enemy_size/20;
            //this.weappon_size = this.weappon_size + 1;
            this.weappon_size = this.weappon_size + 0.1;
 

            //미사일 화면 이탈시 또는 미사일이 너무 커지면
            if (this.weapponArray[i].bsize >= 50){
               
                this.weapponArray[i].bsize = this.weapponArray[i].bsize - 1;
                this.weappon_size = this.weappon_size - 0.1;
                
            } 
  

            //레이져가 플레이어보다 커지면
            if (this.weapponArray[i].bsize >= playerHeight/3){
              
                this.weapponArray[i].bsize = this.weapponArray[i].bsize - 1;
                this.weappon_size = this.weappon_size - 0.1;
            }            

            //총알 반은 위로 반은 아래로향한다.
            if (this.weappon_index%4 == 0){
                this.weappon_upDown = 1;
                this.weappon_leftRight =  1 * (Math.floor(Math.random() * 1)==0?1:-1);
            }else if (this.weappon_index%4 == 1){
                this.weappon_upDown = -1;
                this.weappon_leftRight =  1 * (Math.floor(Math.random() * 1)==0?1:-1);
            }else if (this.weappon_index%4 == 2){
                this.weappon_leftRight = -1 - (Math.floor(Math.random() * 1) + 1);
                this.weappon_upDown = this.weappon_tmp_random * (Math.floor(Math.random() * 1)==0?1:-1);
            }else {
                this.weappon_leftRight = 1 + (Math.floor(Math.random() * 1) + 1);
                this.weappon_upDown = this.weappon_tmp_random * (Math.floor(Math.random() * 1)==0?1:-1);
            }

            this.weapponArray[i].bmx =  this.weapponArray[i].bmx + this.weapponArray[i].bdirection * this.weappon_leftRight;
            this.weapponArray[i].bsize = this.weappon_size;
            this.weapponArray[i].bmy = this.weapponArray[i].bmy + this.weapponArray[i].bsize * this.weappon_upDown / (Math.floor(Math.random()*1) + 2); //<= 총알 속도의 핵심(his.weappon_upDown / 4).
            this.weapponArray[i].bmy  = this.weapponArray[i].bmy  * this.weapponArray[i].bspeed; 
            
            // for (z=0;z<10;z++){
                 
            //     Context.drawImage(this.weapponImage,this.weapponArray[i].bmx + z*2,this.weapponArray[i].bmy + z*2,this.weapponArray[i].bsize/5  + this.weapponArray[i].bmy / 200,this.weapponArray[i].bsize/2 + this.weapponArray[i].bmy / 100);
            // }

            //총알이 적보다 아래로 향할때
            if (this.enemyy   < this.weapponArray[i].bmy){
                //우측방향
                if (this.enemyx < this.weapponArray[i].bmx){ 
                    for (z=0;z<10;z++){
                        Context.drawImage(this.weapponImage,this.weapponArray[i].bmx + z*2,this.weapponArray[i].bmy + z*2,this.weapponArray[i].bsize/2 + this.weapponArray[i].bmy / 200, this.weapponArray[i].bsize/2 - this.weapponArray[i].bmy / 100);
                    }  
                
                }
                
                //좌측방향
                if (this.enemyx  > this.weapponArray[i].bmx){ 
                //총알이 적보다 좌측 아래로 향할때                 
                    for (z=0;z<10;z++){
                        Context.drawImage(this.weapponImage,this.weapponArray[i].bmx - z*2,this.weapponArray[i].bmy + z*2,this.weapponArray[i].bsize/2  + this.weapponArray[i].bmy / 200, this.weapponArray[i].bsize/2 - this.weapponArray[i].bmy / 100);
                    }
                }
            }
            //총알이 적보다 위 향할때
            else if (this.enemyy + this.enemyh > this.weapponArray[i].bmy){
                //우측방향
                if (this.enemyx  + this.enemyw < this.weapponArray[i].bmx){ 
                 for (z=0;z<5;z++){
                     Context.drawImage(this.weapponImage,this.weapponArray[i].bmx + z*2,this.weapponArray[i].bmy - z*2,this.weapponArray[i].bsize/2  + this.weapponArray[i].bmy / 200, this.weapponArray[i].bsize/2 + this.weapponArray[i].bmy / 200);
                 }

                }
                //좌측방향
                if (this.enemyx  + this.enemyw > this.weapponArray[i].bmx){ 
                //총알이 적보다 좌측 아래로 향할때                 
                 for (z=0;z<5;z++){
                     Context.drawImage(this.weapponImage,this.weapponArray[i].bmx - z*2,this.weapponArray[i].bmy - z*2,this.weapponArray[i].bsize/2 + this.weapponArray[i].bmy / 200, this.weapponArray[i].bsize/2 - this.weapponArray[i].bmy / 200);
                 }
                }
            }else {
                //그외  
                for (z=0;z<5;z++){
                    Context.drawImage(this.weapponImage,this.weapponArray[i].bmx,this.weapponArray[i].bmy,this.weapponArray[i].bsize/4 + this.weapponArray[i].bmy / 200, this.weapponArray[i].bsize/2 + this.weapponArray[i].bmy / 100);      
                }
            } 

             
        }

        //총알이 너무 커지면... 플레이어보다 커지면(공통)
        if (this.weapponArray[i].bsize >= playerHeight/2){

            this.weapponArray[i].bsize = this.weapponArray[i].bsize - 4;
            this.weappon_size = this.weappon_size - 0.4;
            this.weapponArray[i].bmy = this.weapponArray[i].bmy + 2; //상단을 향하도록 한다.

            // this.weapponArray[i].bsize = 0;
            // this.weappon_size = 0;
        }       

        //플레이어 충돌
        this.player_collision();

       //미사일 화면 이탈시 또는 미사일이 너무 커지면
       //if (weapponArray[i].bmx >= theCanvas.clientWidth  || weapponArray[i].bmx <= 0 ){
       //if ( this.weapponArray[i].bmy >= theCanvas.clientHeight + add_borderX || this.weapponArray[i].bmy + add_borderX <= 0 || this.weapponArray[i].bsize >= 150){
        if(this.enemy_type != 4){
            if ( this.weapponArray[i].bmy >= theCanvas.clientHeight + add_borderX || this.weapponArray[i].bmy + add_borderX <= 0){

                //최대 max_weappon_cnt 개까지만 생성
                if (1 == Math.floor(Math.random()*2)){

                    //this.weappon_cnt = Math.floor(Math.random()*5) + 1;

                    //미사일 객체(배열) 초기화
                    this.weappon_init();
                    //this.weappon_size = 3 * parseInt(Math.floor(gameTime/1500));

                }else {
                    //5초마다 미사일 증가
                    //if (gameTime % 500 == 0){
                        this.weappon_cnt++;

                        if (this.weappon_cnt >= gdBulletCap(this.max_weappon_cnt)){
                            this.weappon_cnt = gdBulletCap(this.max_weappon_cnt);
                        }

                        this.weappon_create();
                    //}

                    //미사일 객체(배열) 초기화
                    this.weappon_init();
                }

            }
        }
    }
}

//브라우져마다 작동되는 진동 메소드가 다르므로 통합
navigator.vibrate = navigator.vibrate || navigator.webkitVibrate || navigator.mozVibrate || navigator.msVibrate; 
//진동: 메인 화면의 "진동" 버튼이 켜져 있을 때만 (예전엔 음성 모드에 묶여 있었음)
function gdVibrate(ms){
    if (localStorage.getItem('vibrate_mode') == 'off') return;
    try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {}
}
////////////////// 플레이어 폭파(미사일 충돌)
function player_collision(){

    //if ((parseInt(weapponArray[i].bmx) <= parseInt(playerX)  + playerWidth) && (parseInt(weapponArray[i].bmx) + weapponArray[i].bsize >= parseInt(playerX)  )){
        //미사일과 Y좌표 충돌시
        //if ((parseInt(weapponArray[i].bmy) <= parseInt(playerY)  + playerHeight) && (parseInt(weapponArray[i].bmy)  + weapponArray[i].bsize >= parseInt(playerY) )){
    //미사일 출동시 약간의 간극을 약간 스칠경우는 폭파되지않도록 한다.
    var ll_tmpspace = 10;

    //맞은 직후 무적 시간에는 판정 안 함
    if (gameTime < playerInvulUntil) return;
    //피격 판정 영역: 기체 몸통 중심부만
    var hmx = playerWidth * HIT_MARGIN_X, hmy = playerHeight * HIT_MARGIN_Y;
    //현재 미사일 index
    var i = this.weappon_index;

    if ((parseInt(this.weapponArray[i].bmx) <= parseInt(playerX)  + playerWidth - hmx) && (parseInt(this.weapponArray[i].bmx) + this.weapponArray[i].bsize >= parseInt(playerX)  + hmx )){
        //미사일과 Y좌표 충돌시
        if ((parseInt(this.weapponArray[i].bmy) <= parseInt(playerY)  + playerHeight - hmy) && (parseInt(this.weapponArray[i].bmy)  + this.weapponArray[i].bsize >= parseInt(playerY)  + hmy)){
            //console.log("Pdistance",Pdistance)  
                                
                //1초간 진동 
                gdVibrate(300);   //맞으면 진동 (메인 화면 "진동" 버튼이 켜져 있을 때만)

                //충돌시 폭파이미지로 변경
                if (player_life <= 1){  
                    //2초간 진동 
                    gdVibrate(700);   //격추 진동
                    // explosion_sound.currentTime  = 4;
                    // explosion_sound.play();  
                    Context.drawImage(explosionImage01,playerX-Math.floor(Math.random()*40),playerY+Math.floor(Math.random()*40),35,25);
                    Context.drawImage(explosionImage01,playerX-10,playerY - 15,60*(Pdistance/500)*playerHeight/50,30*(Pdistance/500)*playerWidth/10);
                    Context.drawImage(explosionImage01,playerX+Math.floor(Math.random()*10),playerY-Math.floor(Math.random()*60),120,115);

                    playerImage = explosionImage01;
                    player_warp = explosionImage01;

                    this.energe_bar = '';
                    explosion_sound.play();
                    explosion_sound.currentTime  = 0;

                    explosion_sound.play();
                    audio.pause();
                    //audio.currentTime  = 0;

                    // playerImage = noneImage;
                    // laserImage = noneImage;
                    // player_warp =  noneImage;

                    //콜로니 밖 우주 배경그려주기(투명도 적용)
                    Context3.save();

                    //Context.globalAlpha = 0.8;

                    //(수정) 바로 멈추면 마지막 화면에 멀쩡한 기체가 남고 다시하기 버튼 위에 겹쳐 보였음
                    //-> 약 1.5초 동안 폭발 연출(기체 대신 불덩이/파편/잔해)을 보여준 뒤 게임 오버로 멈추고 버튼 표시
                    //(버그 수정) 마지막 목숨일 때만: 목숨이 남아 있으면 바로 부활하므로 폭발 연출/무적을 걸지 않음
                    //(예전엔 부활 후에도 무적이 풀리지 않아 총알을 맞아도 에너지가 줄지 않았음)
                    //(보완) 목숨이 남아 있어도 바로 부활하지 않고, 폭발 연출(약 2.5초)을 끝까지 보여 준 뒤 부활
                    //(예전엔 터지는 순간 곧바로 다시 시작해서 폭발하는 느낌이 거의 없었음)
                    window.__gdDying = { t: 0, done: false, revive: null };
                    playerInvulUntil = gameTime + 100000;

                    //게임 점수 저장
                    var ls_current_score = gameScore;
                    var ls_current_time = gameTime;
                    localStorage.setItem('current_score',ls_current_score);
                    localStorage.setItem('current_time',ls_current_time);

                    var ls_before_score = localStorage.getItem('before_score');
                    var ls_before_time = localStorage.getItem('before_time'); 

                    if (ls_before_score == null || ls_before_score == ""){
                        ls_before_score = ls_current_score;
                        ls_before_time = ls_current_time;
                        localStorage.setItem('before_score',ls_current_score);
                        localStorage.setItem('before_time',ls_current_time);
                    }

                    //현재 점수가 이전 점수보다 클경우 최고 점수에 저장, 작을경우 이전 점수 저장
                    if (parseInt(ls_current_score) > parseInt(ls_before_score)){
                        localStorage.setItem('best_score',ls_current_score);
                        localStorage.setItem('best_time',ls_current_time);
                    }else {
                        localStorage.setItem('best_score',ls_before_score);
                        localStorage.setItem('best_time',ls_before_time);
                    }

                    // 이전 점수에 베스트 점수를 저장
                    var ls_best_score = localStorage.getItem('best_score');
                        localStorage.setItem('before_score',ls_best_score);
                    var ls_best_time = localStorage.getItem('best_time');
                        localStorage.setItem('before_time',ls_best_time); 

                    //플레이어가 남아있는경우 자동으로 시작
                    player_cnt = parseInt(player_cnt) - 1;

                    if (parseInt(player_cnt) > 0){
                      //부활은 폭발 연출이 끝난 뒤 drawDeathFx 에서 실행
                      window.__gdDying.revive = function(){

                        //출현 사운드
                        mount_sound.play();
                        gameStart(13);

                        isKeyDown = [];
                        isKeyCode = null;
                        wayBefore = null;
                        pmovex = 0;
                        pmovey = 0; 


                        // for(var n=0;n<=200;n++){
                        //     //잠시만 와프 이미지
                        //     if(n%2 == 0){
                        //         playerImage = player_warp;
                        //         Context.drawImage(playerImage,playerX,playerY,playerWidth + Math.floor(Math.random() * 2),playerHeight + Math.floor(Math.random() * 3));

                        //     }else {
                        //         playerImage = player;
                        //         Context.drawImage(playerImage,playerX,playerY,playerWidth + Math.floor(Math.random() * 2),playerHeight + Math.floor(Math.random() * 3));

                        //     }
                        //     //잠시만 무적
            
                        //     player_collision_yn = 'Y'; 
                        // } 
                            player_collision_yn = 'N'; 
                            playerImage = player;
                        


                        //목소리 재생모드일경우만 실행  
                        if (ls_VColor == "yellow"){
                            vregret_sound.play();
                            //대화
                            Context.globalAlpha = 1;
                            Context.font  = "30px Arial";  
                            Context.fillStyle = '#ffffff';
                            gdCaption(FEM ? "윽! 제대로 맞았어..." : "크게 한방 먹었군...");
                            //Context.fill();
                        }
                      };

                //게임 재시작 or 종료
                }else { 
                     
                    //목소리 재생모드일경우만 실행  
                    if (ls_VColor == "yellow") {
                        gdVibrate(1200);   //게임 오버 진동
                        vfinish_sound.play(); 
                        //대화
                        Context.globalAlpha = 1;
                        Context.font  = "30px Arial";  
                        Context.fillStyle = '#ffffff';
                        gdCaption(FEM ? "이제 다... 끝난거야?" : "이제 다 끝난건가...?");
                        //Context.fill();
                    }                         
                    
                    gameRetryExitButton(); 

                }

                return;

            }else {
                if (player_collision_yn == 'N'){

                    Context.drawImage(explosionImage01,playerX+5,playerY - 10,40*(Pdistance/500)*playerWidth/40,60*(Pdistance/500)*playerHeight/20);
                    Context.drawImage(explosionImage01,playerX-Math.floor(Math.random()*50),playerY+Math.floor(Math.random()*50),50,35);
                    Context.drawImage(explosionImage01,playerX-Math.floor(Math.random()*40),playerY+Math.floor(Math.random()*40),35,25);
                    Context.drawImage(explosionImage01,playerX-10,playerY - 15,60*(Pdistance/500)*playerHeight/50,30*(Pdistance/500)*playerWidth/30);
                    crash02_sound.play();
                    crash02_sound.currentTime  = 0;

                    player_life = player_life - 1;
                    playerInvulUntil = gameTime + PLAYER_INVUL_FRAMES;   //맞은 뒤 잠깐 무적
                    gdPowerDown();   //맞으면 파워 1칸 내려감 (기체 기본 파워 아래로는 안 내려감)
                    player_collision_yn = 'Y'; 

                    //플레이어에 맞은 미사일은 않보이게 소멸
                    //weapponArray[i] = null;
                    this.weapponArray[i].bx = 0;
                    this.weapponArray[i].by = 0;
                    this.weapponArray[i].bmx = 0;
                    this.weapponArray[i].bmy = 0;
                    this.weapponArray[i].bsize = 0;

                    if (player_life == 2){
                           //목소리 재생모드일경우만 실행  
                           if (ls_VColor == "yellow") {
                               vdanger_sound.play();
                                //대화
                                Context.globalAlpha = 1;
                                Context.font  = "30px Arial";  
                                Context.fillStyle = '#ffffff';
                                gdCaption(FEM ? "위험해! 피해야 돼!" : "앗! 위험해.");
                                //Context.fill();
                            } 
                    }
                }
            }
        }
    }
} 

////////////////// 화면 로드(게임 프래임 수 만큼)
function drawScreen(){ 
    //매 프레임 캔버스 상태 초기화 (예전 코드의 save/restore 짝이 안 맞아 밝게 섞이는 상태가 남던 문제 방지)
    Context.setTransform(1, 0, 0, 1, 0, 0);
    Context.globalCompositeOperation = 'source-over';
    Context.globalAlpha = 1;
    Context.shadowBlur = 0;
    Context.shadowColor = 'rgba(0,0,0,0)';

    //게임 진행 컨텍스트(레이어)
    Context.fillStyle = "#000000";
    Context.fillRect(0,0,theCanvas.clientWidth,theCanvas.clientHeight);
    Context.fillStyle = "#ffffff";
    Context.font = '50px Arial';
    //Context.textBaseline = "top";

    //게임 상태(시작,중지,종료) 표시용 컨텍스트
    Context.fillStyle = "#000000";
    Context.fillRect(0,0,theCanvas.clientWidth,theCanvas.clientHeight);
    Context.fillStyle = "#ffffff";
    Context.font = '100px Arial';

    //console.log("gameScore/1000",parseInt(gameScore/1000))
    //(점수 기반 부활 보너스 제거: 사용자 요청)

    //게임상태정보표시
    //game_status();

	//게임 컨트롤
    //gameControl();ini_ready_time

    //전함01 이동
    ship01_move();


    //게임 배경 화면
	//if (gameTime%2 === 0){
		game_background();
	//} 


    //시작 사운드
    if (parseInt(gameTime) <= 120){
        // raygun_sound.currentTime  = 2; 
        // raygun_sound.play();
        // playerImage = player_warp;
    //목소리 재생모드일경우만 실행                               
    }else if (parseInt(gameTime) <= parseInt(ini_ready_time)){ 
    //    raygun_sound.play(); 

        if (ls_VColor == "yellow") {
    //        vstart_sound.play();
            //대화
            Context.globalAlpha = 1;
            Context.font  = "30px Arial";  
            Context.fillStyle = '#ffffff';
            if (Date.now() - (window.__goSaidAt || 0) > 8000) { window.__goSaidAt = Date.now(); gdCaption(FEM ? "좋아, 간다!" : "자! 출발하자."); }   //(한 번만: 다른 자막이 끼면 매 프레임 다시 불러 두 번 말하던 문제)
        }
    }   

    //플레이어 경계
    player_border();

    //플레이어 거리
    player_didtance(); 

    //스킬 변경
    //skill_change();

    //기본 스킬(sword)  
    //if(sword_yn=='Y') sword_move();  
    if (swordStrttime==0){
        swordStrttime = gameTime; 
    }else {
        swordChargetime = gameTime - swordStrttime;
    }
    if (swordChargetime>80){
        //alert(swordChargetime);
        swordMoveCnt = 0;  
        swordStrttime = 0;      
        swordChargetime = 0; 
    }
    //연속간격이 끊어지면 검기는 초기화    
    sword_move();

    //무기: 1번 레일건 + 2~5번 새 무기(드론 레이저/폭열탄/이온포/미사일)
    //(스테이지 6) 큰 잠수함·크라켄이 무기 위를 덮어 레이저·맞은 불꽃이 안 보이던 문제: 무기를 적을 그린 뒤에 그림
    var gdWpnLate = (gdStage == 6);
    if (!gdWpnLate){
        if (skill == 1){ laser_charge_total_time = Math.abs(gameTime - laser_charge_start_time); laser_move(); }
        weaponsUpdate();
    }

    //적 이동
    try{ 
        //for (var i=0;i<=enemy_array.length - 1;i++){
        for (var i=0;i<enemy_array.length;i++){
            if (enemy_array[i].enemy_index == i){
                enemy_array[i].enemy_move();
            }
        }
    } catch (error) {
        //alert("적이동시 예외적 에러 발생!");
        console.log(error.name,error.message);
    }
 
    gdJetSpawner();   //뒤 비행기 편대 (동시 최대 5기, 무작위 출몰)
    gdMinorSpawner(); //잡몹: 작은 드론/도로 탱크(초반), 로봇형 드론(진행 후)
    if (gdWpnLate){
        if (skill == 1){ laser_charge_total_time = Math.abs(gameTime - laser_charge_start_time); laser_move(); }
        weaponsUpdate();
    }
    //출격 직후 시작 위치로 이동
    settleIntro();
    //이동 속도(파워에 따라 빨라짐) + 회피 대시
    Pspeed = gdPlayerSpeed();
    dashUpdate();
    //적 총알: 이동/피격 판정 + 기체보다 멀리 있는 총알은 기체 뒤에 그림
    eBulletsUpdate();

    //플레이어 이동(플레이어는 맨 마지막에 그려준다. 그래야 다른 적들보다 앞에서 보여진다.)
    player_move();
 
    try{ 
        //적 미사일 이동(적미사일과 충돌시 폭파이미지는 플레이어 뒤에서 그려준다.)
        for (var i=0;i<enemy_array.length;i++){
            if (enemy_array[i].enemy_index == i){
                enemy_array[i].weappon_move();
            }
        }
    } catch (error) {
        //alert("적 미사일 이동시 예외적 에러 발생!")
        console.log(error.name,error.message);
    }
        

    //기본 스킬(sword)
    //if(sword_yn=='Y') sword_move();  

    //5초마다 미사일 더생성
    // if(gameTime % 100 === 0){
    //     console.log("추가",gameTime)
    //     //동시 나타나는  미사일수
    //     for (var i = 0;i<=2; i++){
    //         //weapponArray.push({bx:weapponX, by:weapponY, bmx:move_weapponX, bmy:100, bsize:10, bspeed:20, bdirection:weappon_Randon});
    //     }
    // }

    //10초마다 적 추가생성 => 5초
    //if(gameTime % 500 === 0){
    //랜덤하게


        // //보스 출현중일경우는 생성하지 않는다.
        // for (var i=0;i<=enemy_array.length - 1;i++){
        //     if (enemy_array[i].enemy_boss_01_yn == 'Y'){
        //         enemy_boss_01_status = 1;
        //     }
        // }  

        //목소리 재생모드일경우만 실행 
        if (enemy_array.length == 0 && parseInt(gameTime) > 1000){
            if (ls_VColor == "yellow"){
                vsafe_sound.play();
                //대화
                Context.globalAlpha = 1;
                Context.font  = "30px Arial";  
                Context.fillStyle = '#ffffff';
                gdCaption(FEM ? "여긴 괜찮아, 계속 가자!" : "여긴 아무이상도 없는것같아...");
                //Context.fill();
            }   
        }

        //목소리 재생모드일경우만 실행 
        if (enemy_cnt == 10){
            if (ls_VColor == "yellow"){
                vbee_sound.play();
                //대화
                Context.globalAlpha = 1;
                Context.font  = "30px Arial";  
                Context.fillStyle = '#ffffff';
                gdCaption(FEM ? "뭐야, 너무 많잖아!" : "벌떼같은 녀석들!");
                //Context.fill();
            }      
        }

        //목소리 재생모드일경우만 실행 
        if (enemy_cnt == 14){
            if (ls_VColor == "yellow"){
                vangry_sound.play();
                //대화
                Context.globalAlpha = 1;
                Context.font  = "30px Arial";  
                Context.fillStyle = '#ffffff';
                gdCaption(FEM ? "비켜! 다 쓸어버릴 거야!" : "죽어랏! 괴물들...");
                //Context.fill();
            }else {
                // Context.fillText("",ls_width/2 - ls_width/10,50);
                // Context.fill();      
            }                        

        }        

        ////if (enemy_boss_01_status == 0){
            //무슨 의도인지 몰라서 아래 주석 ==> 적 출현 주기
            if(gameTime % ((Math.floor(Math.random() * 3) + 2) * 100) === 0 && gdActiveEnemies() < gdMaxEnemies() && !gdFinalStage){   //레벨에 따라 동시에 나오는 적 수 제한 
            //if(gameTime % ((Math.floor(Math.random() * 3) + 2) * 60) === 0){ 

                enemy_cnt = enemy_cnt + 1; 
            
                create_enemy(enemy_cnt); 
            }
        ////} 

    //적 총알: 기체보다 가까이 온 총알만 기체 앞에 그림
    eBulletsDrawFront();
    eLasersUpdate();     //적 레이저 / 전함 대공 레이저 (기체 위에 보이게)
    //근접전(적 돌격/검 공격, 내 베기 효과)
    meleeUpdate();
    //조준점 이동 + 에너지 캡슐
    //한손 조작: 누르고 있는 동안 자동 공격
    gdMouseTick();
    autoFire();
    updateAim();
    gunUpdate();      //지상 기관총(기본 무기)
    capsuleUpdate();
    drawReticle();

    //게임 진행 정보(맨마지막에 그려줘야 게임내 이미지가 덮지않는다.)
    //게임상태정보표시
    game_status();

    //게임 컨트롤
    gameControl();

    // Context.font  = "30px Arial";
    // //Context.fillText("입력된 키값 :" + strKeyEventValue,5,15);
    // //Context.fillText("캔버스 면적 :" + maxX + "," + maxY,5,30);
    // //Context.fillText("입력된 상태 :" + strKeyEventType,5,45);
    // //Context.fillText("입력된 위치 :" + playerX + "," + playerY,5,60);
    // //Context.fillText("면적 :" + maxX + "," + maxY,theCanvas.clientWidth - 100,15);
    // //Context.fillText("FPS :" + gameFrame,theCanvas.clientWidth - 100,30);
    // //Context.fillText("거리 :" + gameTime + "Km",theCanvas.clientWidth - 100,45);
    // //Context.fillText("속도 :" + Pspeed + "Km/s",theCanvas.clientWidth - 100,60);
    // //Context.fillText("타겟 :" + parseInt(Pdistance) + "Km/s",theCanvas.clientWidth - 100,75);
    // //Context.fillText("Score : " + gameTime,theCanvas.clientWidth - 250,50); 
    // Context.globalAlpha = 1;
    // Context.fillStyle = '#ffffff';
    // Context.fillText("Score  : " + (parseInt(gameScore - 50)<=0?0:gameScore),10,50);
    // Context.fillText("Player : " + String((parseInt(player_cnt) - 1<=0?0:parseInt(player_cnt) - 1)),10,100);
    // //Context.fillText("Ctime  : " + laser_charge_total_time,10,150);
    // Context.fillText("Skill     : " + skill,10,150); 
    // //Context.fillText("Power : " + power,10,200); 
    // //Context.fillText("Time  : " + (parseInt(gameTime - 50)<=0?0:gameTime),10,250);    

    Context.font  = "30px Arial";
    Context.globalAlpha = 1;
    Context.fillStyle = '#ffffff';
    if (ls_VColor == "yellow"){
        var skill_text;
        //Context.fillText("점수 : " + (parseInt(gameScore - 200)<=0?0:gameScore),10,50);
        Context.fillText("점수 : " + gameScore,10,50);
        Context.fillText("부활 : " + String((parseInt(player_cnt) - 1<=0?0:parseInt(player_cnt) - 1)),10,100); 
        if(!skill) skill_text = '기관총';
        if(skill==1) skill_text = '레일건';
        if(skill==2) skill_text = '레이져';
        if(skill==3) skill_text = '폭멸탄';
        if(skill==4) skill_text = '이온포';
        if(skill==5) skill_text = '미사일';        
        Context.fillText("무기 : " + skill_text,10,150);  
        //Context.fillText("속도 : " + Pspeed,10,200);  
        //Context.fillText("FPS : " + ini_gameFrame,10,200); 
        //Context.fillText("검기 : " + swordMoveCnt,10,200);   //(숨김) 플레이 중 왼쪽 위 검기 표시 안 함        
        
  
        //버튼 이름은 gameControl()에서 버튼 위치에 맞춰 표시


        //Context.fillText("시간 : " + gameTime,10,200);    
    }else {
        //Context.fillText("Score  : " + (parseInt(gameScore - 200)<=0?0:gameScore),10,50);
        Context.fillText("Score  : " + gameScore,10,50);
        Context.fillText("Player : " + String((parseInt(player_cnt) - 1<=0?0:parseInt(player_cnt) - 1)),10,100); 
        Context.fillText("Skill     : " + skill,10,150);  
        //Context.fillText("Time    : " + gameTime,10,200);
        //Context.fillText("Speed : " + Pspeed,10,200);
        //Context.fillText("FPS    : " + ini_gameFrame,10,200);
        Context.fillText("Sword : " + swordMoveCnt,10,200);  
    }

    gdStoryTick();   //상황 대사
    drawFbLanes();        //최종 보스 땅 내려치기 경고/불기둥
    drawFoeShipGauge();   //적 전함 / 최종 보스 체력 게이지
    gdFinalBlastUpdate(); //수송함 격침 거대 폭발
    gdVictoryUpdate();    //미션 성공 -> 다음 스테이지
    drawCaption();   //대사 자막
    if(gameTime<=50 && gdGameCount > 1){   //첫 판은 시작 전에 READY/START 를 보여주므로 생략, 다시 하기 때는 표시
        Context.font = '100px Arial';
        drawCenterTitle("Ready", 0.42, 110);
        Context.font = '30px Arial';
    }
    //시작하면 지역 이름(R-13 도시구역)을 잠깐 띄움: 서서히 나타났다 사라짐
    var st0 = 58, stT = gameTime - st0;   //출격 연출(약 50프레임)이 끝난 직후
    if (status == 2 && stT >= 0 && stT < 170){
        var sa = Math.min(1, stT / 20, (170 - stT) / 30), c2 = Context;
        c2.save(); c2.globalAlpha = sa; c2.textAlign = 'center'; c2.textBaseline = 'middle';
        var sy = scrH() * 0.34, lw = 260 * Math.min(1, stT / 25);
        c2.strokeStyle = 'rgba(120,210,255,0.8)'; c2.lineWidth = 2;
        c2.beginPath(); c2.moveTo(scrW() / 2 - lw, sy - 48); c2.lineTo(scrW() / 2 + lw, sy - 48); c2.moveTo(scrW() / 2 - lw, sy + 44); c2.lineTo(scrW() / 2 + lw, sy + 44); c2.stroke();
        c2.font = 'bold 26px Arial'; c2.fillStyle = 'rgba(160,220,255,0.95)'; c2.fillText('COLONY  ·  STAGE 0' + gdStage, scrW() / 2, sy - 22);
        c2.font = 'bold 60px Arial'; c2.shadowColor = 'rgba(80,180,255,0.9)'; c2.shadowBlur = 24; c2.fillStyle = '#ffffff';
        c2.fillText(GD_STAGES[gdStage - 1] || GD_STAGES[0], scrW() / 2, sy + 14);
        c2.restore();
    }
}

////////////////// 키 다운 이벤트 처리(데스크 탑 이용시)
function onkeyDown(e, as_strKeyEventValue){
    //(PC) 스페이스키: 누르고 있으면 특수무기 자동 발사 (이동은 그대로 이어짐)
    if (e && e.keyCode == 32 && status == 2){ if (!e.repeat && !gdSpaceHeld){ gdSpaceHeld = true; lastAutoFire = -999; } if (e.preventDefault) e.preventDefault(); return; }
    //같은 방향키를 빠르게 두 번 누르면 회피
    if (e && !e.repeat) gdDirTap(e.keyCode);
 
    strKeyEventValue = e.key;
    strKeyEventType = e.type;
    isKeyCode =  e.keyCode; 
    //alert(isKeyCode + ',' + isBfKeyCode);
    //게임 진행 상태
    if (strKeyEventValue == "Enter" || isKeyCode == 13){

        //alert(status+","+Pspeed)
        //상태별 상태값 설정
        if(status == 1){        //시작

            isKeyDown[e.keyCode] = true;

            clearInterval(Timer_Id);

            //게임 변수 초기화
            game_init();

            //플레이어 변수 초기화
            player_init();

            //레이져 변수 초기화
            laser_init();

            //적 생성
            create_enemy();

            status = 2;         //진행

            Timer_Id = setInterval(drawScreen, 1000/gameFrame);

            audio.play();
            //audio.pause();

        }else if(status == 2 && !(window.GDNet && GDNet.connected)){   //(멀티) 함께 하는 중에는 일시정지 안 됨

            status = 3;         //멈춤

            clearInterval(Timer_Id);

            Timer_Id = setInterval(drawScreen, 1000/gameFrame);

            //audio.play();
            audio.pause();

        }else if(status == 4){  //게임오버

            clearInterval(Timer_Id);

            //게임 변수 초기화
            game_init();

            //플레이어 변수 초기화
            player_init();

            //레이져 변수 초기화
            laser_init();

            create_enemy();

            //상태값 : 시작
            status = 1;

            Timer_Id = setInterval(drawScreen, 1000/gameFrame);

            //audio.play();
            audio.pause();

        }else {          //계속 진행

            status = 2;  //진행

            Timer_Id = setInterval(drawScreen, 1000/gameFrame);

            audio.play();
            //audio.pause();
        }

    }else if (strKeyEventValue == "Escape" || isKeyCode == 27){
            if (confirm("재시작하시겠습니까")){

                clearInterval(Timer_Id);

                //게임 변수 초기화
                game_init();

                //플레이어 변수 초기화
                player_init();

                //레이져 변수 초기화
                laser_init();

                //적 생성
                create_enemy();

                //상태값  : 시작
                status = 1;

                Timer_Id = setInterval(drawScreen, 1000/gameFrame);

                audio.play();
                //audio.pause();
            }else {
                //상태값: 그냥 이어서 진행
                status = 2;

                Timer_Id = setInterval(drawScreen, 1000/gameFrame);

                audio.play();
                //audio.pause();
            };

            return;
    }
 
    //공격스킬 사운드
    if (strKeyEventValue == "Space"  || isKeyCode == 32){ 
        
        //공격 스킬구분에 따른 공격 레이져 초기변수(레이져 스킬인 1인경우만 레이져 사운드 재생)
        if (skill == 1){ 
            //레일건
            shootgun_sound.currentTime  = 0.2;
            shootgun_sound.play();  
        }else if (skill == 2){ 
            //레이져
            laser_sound.currentTime  = 0;
            laser_sound.play();
        }else if (skill == 3){
            laser_charge_total_time = 0;
            laser_charge_start_time  = gameTime;  
            //폭탄 장착 소리 추가
            timmer_sound.currentTime  = 0.8;
            timmer_sound.play();    
        }else if (skill == 4){
            laser_charge_total_time = 0;
            laser_charge_start_time  = gameTime;  
            //이온포
            warp_sound.play();
        }else if (skill == 5){
            //미사일
            // if(laser_charge_total_time > 0) return;
            //if(l_width < 32) return;

            missile_sound.currentTime  = 0.8;
            missile_sound.play(); 
        }

        //레이져 변수 초기화
        laser_init();
        laser_yn = 'Y';
        laser_move();

    } 

    //기본공격(sword) 
    if (isKeyCode == 90 || isKeyCode == 70){    
        sword_yn = 'Y';
        //sword_move(); 
    }     

    //스킬체인지  
    if (isKeyCode == 67 || isKeyCode == 82){   
        skill_change();     
    }  
    
}

////////////////// 키 업 이벤트 처리(데스크 탑 이용시)
function onkeyUp(e){
    if (e.keyCode == 32) gdSpaceHeld = false;
    //alert(e.keyCode + ","  + wayBefore2);
    //와프키를 누루고 있을때 연속으로 계속 적용되지 않도록 초기화
    if (e.keyCode == 16){  
        // isKeyCode = null;
        // isKeyDown[e.keyCode] = false;

        // strKeyEventValue = e.key;
        // strKeyEventType = e.type;
        // strKeyEventValue = "None";
        //alert(wayBefore + ","  + wayBefore2);
        //isKeyCode = e.keyCode;
        wayBefore = wayBefore2;

        if(wayBefore == 'L'){
            isKeyCode = 37;
        }else if(wayBefore == 'R'){
            isKeyCode = 39;
        }else if(wayBefore == 'U'){
            isKeyCode = 38;
        }else if(wayBefore == 'D'){
            isKeyCode = 40;
        } 
        
    }  
}


////////////////// 키 더블클릭 이벤트 처리(데스크 탑 이용시)
// function onDblkeyDown(e){
//     alert("dbl");
//     isKeyCode == 17;

//     strKeyEventValue = e.key;
//     strKeyEventType = e.type;
//     strKeyEventValue = "None";
// }

//마우스 우클릭, 드래그, 선택 방지
$(document).on("contextmenu dragstart selectstart",function(e){
    return false;
});

//화면 드래그 방지
//$('html, body, totdiv').css({'overflow': 'hidden', 'height': '100%'});
$('#GameCanvas').on('scroll touchmove mousewheel', function(event) {
        event.preventDefault();
        event.stopPropagation();
        return false;
});

//전체화면으로 실행하기
function toggleFullScreen() {
    if (!document.fullscreenElement &&    // alternative standard method
        !document.mozFullScreenElement && !document.webkitFullscreenElement && !document.msFullscreenElement ) {  // current working methods
      if (document.documentElement.requestFullscreen) {
        document.documentElement.requestFullscreen();
      } else if (document.documentElement.msRequestFullscreen) {
        document.documentElement.msRequestFullscreen();
      } else if (document.documentElement.mozRequestFullScreen) {
        document.documentElement.mozRequestFullScreen();
      } else if (document.documentElement.webkitRequestFullscreen) {
        document.documentElement.webkitRequestFullscreen(Element.ALLOW_KEYBOARD_INPUT);
      }
    } else {
      // if (document.exitFullscreen) {
      //   document.exitFullscreen();
      // } else if (document.msExitFullscreen) {
      //   document.msExitFullscreen();
      // } else if (document.mozCancelFullScreen) {
      //   document.mozCancelFullScreen();
      // } else if (document.webkitExitFullscreen) {
      //   document.webkitExitFullscreen();
      // }
    }
  }
//////////////////시작 안내: 처음 들어오면 READY 가 잠깐 나온 뒤 START 가 떠 있음 -> 누르면 게임 시작 + 글자 사라짐
var gdGameCount = 0;   //이번 접속에서 시작한 판 수 (첫 판은 READY 를 이미 보여줬으므로 게임 안 Ready 생략)
(function(){
    var ov = document.getElementById('startOverlay'), tx = document.getElementById('startText');
    if (!ov || !tx) return;
    function hide(){ ov.style.display = 'none'; }
    setTimeout(function(){ tx.style.opacity = 1; tx.style.transform = 'scale(1)'; }, 60);                 //READY 등장
    setTimeout(function(){ tx.style.opacity = 0; tx.style.transform = 'scale(1.3)'; }, 1300);              //READY 사라짐
    setTimeout(function(){                                                                                 //START 등장(누를 때까지 유지)
        if (ov.style.display == 'none') return;
        tx.textContent = 'START'; tx.classList.add('go'); tx.style.transform = 'scale(.8)';
        setTimeout(function(){ tx.style.opacity = 1; tx.style.transform = 'scale(1)'; }, 30);
    }, 1650);
    function begin(e){
        if (e) e.preventDefault();
        if (status == 2){ hide(); return; }
        ov.style.pointerEvents = 'none';
        tx.style.opacity = 0; tx.style.transform = 'scale(1.5)';
        setTimeout(hide, 350);
        if (first_load_yn == 'Y') gameStart(13);
    }
    ov.addEventListener('pointerdown', begin);
    //(다시 하기 - 기체를 바꿔서) 새로 열린 페이지는 START 를 누르지 않아도 READY 뒤 바로 시작
    try { if (new URLSearchParams(window.location.search).get('retry') === '1' || new URLSearchParams(window.location.search).get('go') === '1') { tx.style.visibility = 'hidden'; setTimeout(function(){ if (status != 2) begin(); }, 250); } } catch (e) {}   //READY 없이 곧바로
    //키보드(엔터) 등 다른 방법으로 시작해도 글자는 사라지게
    var watch = setInterval(function(){ if (status == 2){ hide(); clearInterval(watch); } }, 300);
})();
