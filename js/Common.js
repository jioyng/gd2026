/////////////////////////////////////////////////////////////////////////////////////
/////////////////공통함수 정의 2019.03 add by JohnRed/////////////////
/////////////////////////////////////////////////////////////////////////////////////
//OS체크
function getOSInfo()
{
   var ua = window.navigator.userAgent;
  
   if(ua.indexOf("NT 6.0") != -1) return "Windows Vista/Server 2008";
   else if(ua.indexOf("NT 5.2") != -1) return "Windows Server 2003";
   else if(ua.indexOf("NT 5.1") != -1) return "Windows XP";
   else if(ua.indexOf("NT 5.0") != -1) return "Windows 2000";
   else if(ua.indexOf("NT") != -1) return "Windows NT";
   else if(ua.indexOf("9x 4.90") != -1) return "Windows Me";
   else if(ua.indexOf("98") != -1) return "Windows 98";
   else if(ua.indexOf("95") != -1) return "Windows 95";
   else if(ua.indexOf("Win16") != -1) return "Windows 3.x";
   else if(ua.indexOf("Windows") != -1) return "Windows";
   else if(ua.indexOf("Linux") != -1) return "Linux";
   else if(ua.indexOf("Macintosh") != -1) return "Macintosh";
   else return "";
 
} 

// //현재 파일명+확장자 얻기		
// var thisfilefullname = document.URL.substring(document.URL.lastIndexOf("/") + 1, document.URL.length);

// //현재 파일이름의 폴더명 얻기		
// var thisfilefoldername = thisfilefullname.substring(thisfilefullname.lastIndexOf('.'), 0);

// //안드로이드일경우 앱종료버튼 클릭시 종료(뒤로가기실행).
// //if (getOSInfo().indexOf("Windows") < 0){
//   //alert("os:"+getOSInfo().indexOf("Windows"))
//   onLoad();

//   function onLoad() {
//     //alert("onLoad")
//     document.addEventListener("deviceready", onDeviceReady, false);
//   }
//   function onDeviceReady() {
//     //alert("onDeviceReady")
//     document.addEventListener("backbutton", onBackKeyDown, true);
//   }
//   function onBackKeyDown() {
//     //alert("onBackKeyDown")
//     navigator.notification.confirm('앱을 종료하시겠습니까?', onBackKeyDownMsg, '건닷지', '취소, 종료');
//   }
//   function onBackKeyDownMsg(button) {
//     //alert("onBackKeyDownMsg")
//     if(button == 2) {
//         navigator.app.exitApp();
//     }
//   }
// //}  
 
// // 뒤로가기 버튼 방지 
// var killBackSpace = function(e) { e = e ? e : window.event; var t = e.target ? e.target : e.srcElement ? e.srcElement : null; if(t && t.tagName && (t.type && /(password)|(text)|(file)/.test(t.type.toLowerCase())) || t.tagName.toLowerCase() == 'textarea') { return true; } var k = e.keyCode ? e.keyCode : e.which ? e.which : null; if(k == 8) { if(e.preventDefault) { e.preventDefault(); } return false; } return true; }; if(typeof document.addEventListener != 'undefined') { document.addEventListener('keydown', killBackSpace, false); }else if(typeof document.attachEvent != 'undefined') { document.attachEvent('onkeydown', killBackSpace); }else { if(document.onkeydown != null) { var oldOnkeydown = document.onkeydown; document.onkeydown = function(e) { oldOnkeydown(e); killBackSpace(e); }; }else { document.onkeydown = killBackSpace; } }

// //if (thisfilefullname != 'index.html'){ 
//   //Back 버튼방지
//   history.pushState(null, document.title, location.href); window.addEventListener('popstate', function(event) { history.pushState(null, document.title, location.href); });
// //}

// //우클릭, 드래그, 선택 방지
// $(document).on("contextmenu dragstart selectstart",function(e){
//     return false;
// }); 

// //화면 드래그 방지
// //$('html, body, totdiv').css({'overflow': 'hidden', 'height': '100%'});
// $('#totdiv').on('scroll touchmove mousewheel', function(event) {
//     event.preventDefault();
//     event.stopPropagation();
//     return false;
// });	


/////////////////음악및 효과음 관련.////////////////////////////////// 
// var bgsound;
// var stsound;

//f_bgsound();

//메인화면 사운드객체(멈춘상태에서 이어서 재생하기위해 전역으로 선언)
// bgsound = document.getElementById('bgsound'); //시작화면배경음악.
// stsound = document.getElementById('stsound'); //스타트버튼효과음.
 
 
// function f_bgsound(){

//     //메인화면 사운드객체
//      //bgsound = document.getElementById('bgsound'); //시작화면배경음악.
//      //stsound = document.getElementById('stsound'); //스타트버튼효과음.

//   //bgsound.oncanplaythrough = function(){      //냅다 스타트(play 눌러버리리때의 인터런트 에러가 방지.
//       //bgsound.play(); 
//   //}

//     if (bgsound == null){
//        bgsound = document.getElementById('bgsound'); //시작화면배경음악.
//      } 

//     if (stsound == null){
//       stsound = document.getElementById('stsound'); //시작화면배경음악.
//     }

//     // Show loading animation.
//     var playPromise = bgsound.play(); 

//     if (playPromise !== undefined) {
//       playPromise.then(_ => {
    
//         // Automatic playback started!
//         // Show playing UI.
  
//         //bgsound.currentTime = 0; //재생위치
        
//         bgsound.play(); 
//         bgsound.loop = true; // 반복여부	
//       })
//       .catch(error => {
//         // Auto-play was prevented
//         // Show paused UI.
//       });
//     };
    
// };

//가로~세로 변경시 이벤트 자동 감지 
var supportsOrientationChange = "onorientationchange" in window,
    orientationEvent = supportsOrientationChange ? "orientationchange" : "resize";

window.addEventListener(orientationEvent, function() {
  
  f_search_landmode();
  
}, false);

//가로,세로모드를 전환해도 변경된 화면 모드 유지
//window.orientation.lock();
//screen.lockOrientation("orientation");

/////////////////가로, 새로 모드 감지.////////////////////////////////// 
function f_search_landmode(){ 
  
  var lstotdiv = document.getElementById("totdiv");           //화면 가리개

    //세로모드 게임으로 바뀌어서 가리개는 항상 숨김
    if (lstotdiv) lstotdiv.style.visibility = "hidden";
    return;
    //var lsGameCanvas = document.getElementById("GameCanvas");
    
    // if (bgsound == null){
    //   bgsound = document.getElementById('bgsound'); //시작화면배경음악.
    // }

    //가로모드일때
    if(Math.abs(parseInt(window.orientation)) == 90){
      //alert("가로")
      lstotdiv.style.visibility = "hidden";     
                        
      //f_bgsound();   
      //lsGameCanvas.SetActive(true);
      //bgsound.play();
    } else {
         
      //세로모드 
      //윈도우일경우.
      if (getOSInfo().indexOf("Windows") >= 0) {
        //alert("세로1")
        lstotdiv.style.visibility = "hidden"; 
      }else { 
        //alert("세로2")
        lstotdiv.style.visibility = "visible"; 
      }
      
      // bgsound.pause();
      //lsGameCanvas.SetActive(false);
    }

    //lstotdiv.style.width = screen.availWidth;   //화면 드래그시 여백 보임 방지
    //lstotdiv.style.height = screen.availHeight;   //화면 드래그시 여백 보임 방지 
    //화면 드래그 방지
    //$('html, body, totdiv').css({'overflow': 'hidden', 'height': '100%'});
    $('#totdiv').on('scroll touchmove mousewheel', function(event) {
      event.preventDefault();
      event.stopPropagation();
      return false;
    });	     
}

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
    if (document.exitFullscreen) {
      document.exitFullscreen();
    } else if (document.msExitFullscreen) {
      document.msExitFullscreen();
    } else if (document.mozCancelFullScreen) {
      document.mozCancelFullScreen();
    } else if (document.webkitExitFullscreen) {
      document.webkitExitFullscreen();
    }
  }
}

// var AudioContext;
// var audioContext;

// window.onload = function() {
//     navigator.mediaDevices.getUserMedia({ audio: true }).then(() => {
//         AudioContext = window.AudioContext || window.webkitAudioContext;
//         audioContext = new AudioContext();
//     }).catch(e => {
//         console.error(`Audio permissions denied: ${e}`);
//     });
// }
// ===== 새 버전 자동 적용 =====
// 서비스 워커 등록. 페이지/스크립트는 항상 서버에서 최신을 먼저 받으므로(network-first)
// 새 버전이 설치돼도 강제 새로고침하지 않음 (처음 실행 때 메인 화면이 한 번 깜빡이며 다시 로드되던 문제)
if ('serviceWorker' in navigator) {
  try {
    navigator.serviceWorker.register('serviceWorker.js').then(function (reg) { reg.update(); }).catch(function () {});
  } catch (e) {}
}

// ===== 세로 모드 전용 + 전체 화면 =====
(function () {
  var isTouch = ('ontouchstart' in window) || navigator.maxTouchPoints > 0;
  //바깥 틀(index.html) 안에서 열렸으면 전체 화면/설치 여부는 맨 위 창 기준 (틀은 화면이 바뀌어도 그대로라 전체 화면이 유지됨)
  var TOPW = window; try { if (window.top !== window && window.top.document) TOPW = window.top; } catch (e) {}
  var FD = TOPW.document;
  var installed = (TOPW.matchMedia && (TOPW.matchMedia('(display-mode: fullscreen)').matches || TOPW.matchMedia('(display-mode: standalone)').matches)) || navigator.standalone;

  //휴대폰을 가로로 돌리면 안내 화면
  function overlay() {
    var o = document.getElementById('gdRotate');
    if (!o) {
      o = document.createElement('div');
      o.id = 'gdRotate';
      o.innerHTML = '<div style="width:46px;height:78px;border:4px solid #3fd3ff;border-radius:10px;box-shadow:0 0 18px rgba(63,211,255,.5)"></div>' +
                    '<div>세로로 돌려주세요</div><div style="font-size:12px;opacity:.7;letter-spacing:.2em">PORTRAIT ONLY</div>';
      o.style.cssText = 'position:fixed;inset:0;z-index:99999;display:none;flex-direction:column;align-items:center;justify-content:center;gap:14px;' +
                        'background:#05070d;color:#e8f1ff;font:700 20px "Noto Sans KR",sans-serif;text-align:center';
      document.body.appendChild(o);
    }
    return o;
  }
  function check() {
    if (!isTouch || !document.body) return;
    overlay().style.display = (window.innerWidth > window.innerHeight) ? 'flex' : 'none';
  }
  window.addEventListener('resize', check);
  window.addEventListener('orientationchange', function () { setTimeout(check, 250); });
  if (document.readyState != 'loading') check(); else document.addEventListener('DOMContentLoaded', check);

  //첫 터치/클릭/키 누름 때 전체 화면(주소창 숨김) + 세로 고정 (설치한 앱은 이미 전체 화면)
  //  - 브라우저 규칙상 사용자가 화면을 누르거나 키를 눌러야만 전체 화면이 됨 (열자마자 자동으로는 안 됨)
  //  - 다른 화면(메인 -> 인트로 -> 게임)으로 넘어가면 브라우저가 전체 화면을 풀기 때문에 화면마다 첫 입력 때 다시 켬
  //  - PC 도 포함 (Esc 로 빠져나오면 그 화면에서는 다시 켜지 않음)
  //(버그 수정) 휴대폰에서는 손가락이 닿는 순간(pointerdown)에 요청하면 브라우저가 거절함(안드로이드 크롬은 손을 뗄 때만 허용)
  //  -> 손을 뗄 때(pointerup/touchend/click)와 키를 누를 때 요청, 거절되면 다음 입력 때 다시 시도
  //(바깥 틀 사용) 전체 화면은 바깥 틀에 걸므로 메인 -> 인트로 -> 게임으로 넘어가도 풀리지 않음 (처음 한 번만 누르면 됨)
  //전체 화면이 풀렸을 때
  //  - 휴대폰(터치): 가장자리 밀기(뒤로가기 제스처) 등으로 풀린 것 -> 다음에 화면을 누를 때 다시 전체 화면
  //  - PC: Esc 로 직접 빠져나온 것 -> 다시 켜지 않음 (바깥 틀의 gdFsExited 표시, 틀이 없으면 이 화면에서만)
  var FS_EVS = ['pointerup', 'touchend', 'click', 'keydown'], done = false, busy = false;
  function isFull() { return !!(FD.fullscreenElement || FD.webkitFullscreenElement); }
  function finish() { done = true; FS_EVS.forEach(function (t) { document.removeEventListener(t, goFull, true); }); }
  function goFull(ev) {
    if (done || busy) return;
    if (ev && ev.type == 'keydown' && (ev.key == 'Escape' || ev.keyCode == 27)) return;   //Esc 로는 전체 화면 요청 불가
    if (installed) { finish(); return; }
    if (isFull()) return;                              //이미 전체 화면 (풀리면 다음 입력 때 다시)
    if (!isTouch && TOPW.gdFsExited) return;           //PC 에서 Esc 로 나왔으면 다시 켜지 않음
    var lock = function () {
      if (!isTouch) return;
      try { var so = TOPW.screen.orientation; if (so && so.lock) so.lock('portrait').catch(function () {}); } catch (e) {}
    };
    var el = FD.documentElement, p = null;
    try {
      if (el.requestFullscreen) p = el.requestFullscreen({ navigationUI: 'hide' });
      else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();   //예전 사파리(아이패드 등)
      else { finish(); return; }                                         //지원 안 함(아이폰 사파리) -> 그만
    } catch (e) { return; }
    if (p && p.then) {
      busy = true;
      var t = setTimeout(function () { busy = false; }, 1500);   //응답이 없어도 1.5초 뒤엔 다음 입력 때 다시 시도
      p.then(function () { clearTimeout(t); busy = false; lock(); }).catch(function () { clearTimeout(t); busy = false; });   //거절되면 다음 입력 때 다시
    }
    else setTimeout(lock, 300);
  }
  FS_EVS.forEach(function (t) { document.addEventListener(t, goFull, true); });
  //바깥 틀 없이 이 화면만 열린 경우: PC 에서 Esc 로 빠져나온 것을 여기서 기억 (틀이 있으면 틀이 기억함)
  if (TOPW === window) {
    ['fullscreenchange', 'webkitfullscreenchange'].forEach(function (t) {
      document.addEventListener(t, function () { if (!isFull() && !isTouch) window.gdFsExited = true; });
    });
  }
})();
