/* 스토리 데모 통신 창의 얼굴 그림 (코드로 그림, 256x256 투명 바탕)
   - edit.pilot_m : 보내 준 남성 조종사 그림(img/face/pilot_m.png)을 고쳐 씀
                    광택 나는 검은 전면 헬멧(상표·글자 없음)의 어두운 바이저 너머로 이 그림의 얼굴이 비침
                    (좌표는 그 그림에 맞춘 값: 그림을 바꾸면 다시 맞춰야 함)
   - gen.pilot_f  : 여성 조종사 - 전면 헬멧, 어두운 바이저 너머로 눈매가 비침 (임시 그림)
   - gen.op       : 기체 오퍼레이터 - 안내 로봇 머리 (임시 그림)
   - gen.ctl      : 외부 관제 안내원 - 관제실 모니터 빛을 등진 실루엣, 헤드셋·안경 (임시 그림)
   - anim.<이름>  : 매 프레임 위에 덧그리는 움직임 (바이저·안경에 비친 화면, 로봇 눈 스캔 등)
   색은 조종석 조명(푸른빛)에 맞춘 어두운 남색 계열. 중학생 이상 대상: 귀엽지 않게, 기계적·사실적으로. */
window.GDFaces = (function () {
  var N = 256;
  function cv() { var c = document.createElement('canvas'); c.width = c.height = N; return c; }
  function lin(g, x0, y0, x1, y1, st) { var gr = g.createLinearGradient(x0, y0, x1, y1); for (var i = 0; i < st.length; i++) gr.addColorStop(i / (st.length - 1), st[i]); return gr; }
  function poly(g, p) { g.beginPath(); g.moveTo(p[0], p[1]); for (var i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.closePath(); }

  // ----- 우주 전투복 (어깨 장갑·가슴판·하네스). ny: 목 링 높이, acc: 줄무늬 색 -----
  function suitBody(g, ny, acc) {
    var cx = 128;
    g.fillStyle = lin(g, 0, ny, 0, N, ['#2b3852', '#0c1322']);
    g.beginPath(); g.moveTo(-6, N); g.lineTo(-6, ny + 44); g.quadraticCurveTo(14, ny + 10, cx - 60, ny + 4); g.lineTo(cx + 60, ny + 4); g.quadraticCurveTo(N - 14, ny + 10, N + 6, ny + 44); g.lineTo(N + 6, N); g.closePath(); g.fill();
    //가슴판
    poly(g, [cx - 46, ny + 22, cx + 46, ny + 22, cx + 38, ny + 86, cx - 38, ny + 86]); g.fillStyle = lin(g, 0, ny + 22, 0, ny + 86, ['#2a3650', '#141c2e']); g.fill(); g.strokeStyle = '#5d7494'; g.lineWidth = 1.5; g.stroke();
    g.fillStyle = '#0a0f1a'; g.fillRect(cx - 22, ny + 36, 44, 14);   //가슴 표시창
    [['255,90,70', -16], ['90,255,150', -6], ['80,200,255', 4], ['80,200,255', 12]].forEach(function (L) { g.fillStyle = 'rgb(' + L[0] + ')'; g.fillRect(cx + L[1], ny + 41, 5, 4); });
    //하네스 끈 + 버클
    g.strokeStyle = '#0e1422'; g.lineWidth = 8;
    g.beginPath(); g.moveTo(cx - 70, ny + 12); g.lineTo(cx - 30, ny + 100); g.moveTo(cx + 70, ny + 12); g.lineTo(cx + 30, ny + 100); g.stroke();
    g.fillStyle = '#8a97aa'; g.fillRect(cx - 52, ny + 50, 12, 8); g.fillRect(cx + 40, ny + 50, 12, 8);
    //어깨 장갑 (좌우)
    [-1, 1].forEach(function (s) {
      poly(g, [cx + s * 56, ny + 6, cx + s * 112, ny + 18, cx + s * 134, ny + 54, cx + s * 130, ny + 80, cx + s * 84, ny + 66]);
      g.fillStyle = lin(g, cx + s * 60, ny, cx + s * 130, ny + 70, ['#3a4a68', '#162036']); g.fill();
      g.strokeStyle = '#7f98ba'; g.lineWidth = 2; g.stroke();
      g.strokeStyle = 'rgba(' + acc + ',.9)'; g.lineWidth = 4; g.beginPath(); g.moveTo(cx + s * 70, ny + 16); g.lineTo(cx + s * 118, ny + 30); g.stroke();   //줄무늬
      g.strokeStyle = 'rgba(210,230,255,.5)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(cx + s * 58, ny + 8); g.lineTo(cx + s * 110, ny + 20); g.stroke();   //윗 모서리 반사
      g.fillStyle = '#0d1320'; g.fillRect(cx + s * 100 - 5, ny + 44, 10, 10);   //볼트
    });
  }
  // 목 링 (목 아래 잘린 곳을 덮는 높은 깃 + 금속 고리)
  function suitCollar(g, ny, w) {
    var cx = 128; w = w || 56;
    g.fillStyle = lin(g, 0, ny - 10, 0, ny + 16, ['#1e293e', '#0f1626']);
    g.beginPath(); g.ellipse(cx, ny + 4, w, 16, 0, 0, Math.PI * 2); g.fill();
    g.fillRect(cx - w, ny - 12, w * 2, 16);
    g.lineWidth = 7; g.strokeStyle = '#5a6f8c'; g.beginPath(); g.ellipse(cx, ny + 6, w + 2, 14, 0, 0, Math.PI); g.stroke();
    g.lineWidth = 1.5; g.strokeStyle = 'rgba(210,230,255,.75)'; g.beginPath(); g.ellipse(cx, ny + 4, w + 2, 14, 0, Math.PI * .15, Math.PI * .55); g.stroke();
    g.lineWidth = 2; g.strokeStyle = 'rgba(210,230,255,.35)'; g.beginPath(); g.moveTo(cx - w, ny - 12); g.lineTo(cx + w, ny - 12); g.stroke();
  }
  // ----- 헬멧과 맞춘 조종복: 검은 카본 판 + 무광 검정 천, 회색 실선, 청록 표시등 (상표·글자 없음) -----
  function blackSuit(g, ny) {
    var cx = 128;
    //몸통 (무광 검정 천)
    g.fillStyle = lin(g, 0, ny - 6, 0, N, ['#22262c', '#121418', '#08090b']);
    g.beginPath(); g.moveTo(-6, N); g.lineTo(-6, ny + 30); g.quadraticCurveTo(14, ny + 2, 78, ny - 4); g.lineTo(178, ny - 4); g.quadraticCurveTo(242, ny + 2, N + 6, ny + 30); g.lineTo(N + 6, N); g.closePath(); g.fill();
    //누빈 천 결 (가로 박음질)
    g.strokeStyle = 'rgba(255,255,255,.05)'; g.lineWidth = 1;
    for (var y = ny + 18; y < N; y += 7) { g.beginPath(); g.moveTo(0, y); g.lineTo(N, y); g.stroke(); }
    //가슴판 (광택 검정 + 카본 결)
    function chest() { g.beginPath(); g.moveTo(cx - 48, ny + 14); g.quadraticCurveTo(cx, ny + 4, cx + 48, ny + 14); g.lineTo(cx + 40, N); g.lineTo(cx - 40, N); g.closePath(); }
    chest(); g.fillStyle = lin(g, cx - 48, ny, cx + 48, N, ['#2e333a', '#0d0f12', '#1a1d22']); g.fill();
    g.save(); chest(); g.clip(); g.strokeStyle = 'rgba(255,255,255,.045)';
    for (var k = -260; k < 260; k += 4) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 256, 256); g.stroke(); g.beginPath(); g.moveTo(k + 256, 0); g.lineTo(k, 256); g.stroke(); }
    var sp = g.createRadialGradient(cx - 24, ny + 18, 2, cx - 24, ny + 18, 50); sp.addColorStop(0, 'rgba(230,240,255,.28)'); sp.addColorStop(1, 'rgba(230,240,255,0)'); g.fillStyle = sp; g.fillRect(0, 0, N, N);
    g.restore();
    g.strokeStyle = 'rgba(170,180,195,.55)'; g.lineWidth = 1; chest(); g.stroke();
    //가운데 지퍼선 + 가슴 표시등
    g.strokeStyle = '#050607'; g.lineWidth = 2; g.beginPath(); g.moveTo(cx, ny + 8); g.lineTo(cx, N); g.stroke();
    g.fillStyle = '#050607'; g.fillRect(cx + 14, ny + 26, 20, 6); g.fillStyle = '#4ad8ff'; g.fillRect(cx + 16, ny + 28, 4, 2); g.fillRect(cx + 22, ny + 28, 4, 2); g.fillStyle = '#1d6f8c'; g.fillRect(cx + 28, ny + 28, 4, 2);
    //어깨 보호판 (광택 검정, 두 겹)
    [-1, 1].forEach(function (s) {
      for (var j = 0; j < 2; j++) {
        var o = j * 14;
        g.beginPath(); g.moveTo(cx + s * (54 + o), ny + 2 + o * .4); g.quadraticCurveTo(cx + s * (100 + o), ny + 2 + o * .3, cx + s * (128 + o * .3), ny + 34 + o); g.lineTo(cx + s * (112 + o * .3), ny + 44 + o); g.quadraticCurveTo(cx + s * (90 + o), ny + 22 + o * .5, cx + s * (52 + o), ny + 20 + o * .4); g.closePath();
        g.fillStyle = lin(g, cx + s * 50, ny, cx + s * 120, ny + 50, ['#3a3f47', '#121418', '#07080a']); g.fill();
        g.strokeStyle = 'rgba(200,212,228,.45)'; g.lineWidth = 1; g.stroke();
      }
      g.strokeStyle = 'rgba(74,216,255,.75)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(cx + s * 62, ny + 10); g.quadraticCurveTo(cx + s * 98, ny + 10, cx + s * 118, ny + 34); g.stroke();   //청록 선
    });
    //회색 실선 (옆 이음)
    g.strokeStyle = 'rgba(150,160,175,.35)'; g.lineWidth = 1; g.setLineDash([2, 2]);
    g.beginPath(); g.moveTo(cx - 44, ny + 20); g.lineTo(cx - 38, N); g.moveTo(cx + 44, ny + 20); g.lineTo(cx + 38, N); g.stroke(); g.setLineDash([]);
  }
  function blackCollar(g, ny) {   //헬멧 아래 목을 감싸는 높은 깃 (헬멧과 이어짐)
    var cx = 128;
    g.fillStyle = lin(g, 0, ny - 10, 0, ny + 14, ['#1c1f24', '#08090b']);
    g.beginPath(); g.moveTo(cx - 46, ny - 8); g.lineTo(cx + 46, ny - 8); g.quadraticCurveTo(cx + 54, ny + 8, cx + 44, ny + 14); g.quadraticCurveTo(cx, ny + 20, cx - 44, ny + 14); g.quadraticCurveTo(cx - 54, ny + 8, cx - 46, ny - 8); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(200,212,228,.5)'; g.lineWidth = 1; g.beginPath(); g.moveTo(cx - 44, ny + 13); g.quadraticCurveTo(cx, ny + 19, cx + 44, ny + 13); g.stroke();
    g.strokeStyle = 'rgba(74,216,255,.6)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(cx - 40, ny + 4); g.quadraticCurveTo(cx, ny + 10, cx + 40, ny + 4); g.stroke();
  }
  // ----- 남성 조종사: 광택 나는 검은 전면 헬멧 + 어두운 바이저 너머로 보내 준 그림의 얼굴이 비침 -----
  //  (상표·글자 없음) 카본 결 무늬, 이마 가운데 환기구, 바이저 양옆 고정축, 턱 가운데 환기구, 강한 광택
  //  바이저 안 얼굴: img/face/pilot_m.png 에서 바탕을 지운 그림을 눈이 바이저 가운데 오도록 놓고 어둡게 비침
  var PM = { fs: .86, fx: 17, fy: -3, ny: 204, hs: .82 };
  function helmetShell(g) { g.beginPath(); g.moveTo(128, 14); g.bezierCurveTo(190, 14, 214, 70, 212, 124); g.bezierCurveTo(210, 172, 188, 206, 160, 214); g.lineTo(96, 214); g.bezierCurveTo(68, 206, 46, 172, 44, 124); g.bezierCurveTo(42, 70, 66, 14, 128, 14); g.closePath(); }
  function visorPath(g) { g.beginPath(); g.moveTo(58, 104); g.quadraticCurveTo(128, 78, 198, 104); g.quadraticCurveTo(206, 136, 194, 160); g.quadraticCurveTo(170, 170, 150, 166); g.quadraticCurveTo(128, 176, 106, 166); g.quadraticCurveTo(86, 170, 62, 160); g.quadraticCurveTo(50, 136, 58, 104); g.closePath(); }
  function headXf(g) { g.translate(128, 214); g.scale(PM.hs, PM.hs); g.translate(-128, -214); }
  function editPilotM(src) {
    var c = cv(), g = c.getContext('2d');
    blackSuit(g, PM.ny);   //헬멧과 맞춘 검은 조종복
    g.save(); headXf(g);   //헬멧·얼굴을 목 아래를 중심으로 작게 (머리가 커 보이지 않게)
    //헬멧 껍데기: 광택 검정 + 카본 결
    helmetShell(g); g.fillStyle = lin(g, 50, 14, 206, 214, ['#3a3f47', '#15181c', '#07080a', '#121418']); g.fill();
    g.save(); helmetShell(g); g.clip();
    g.strokeStyle = 'rgba(255,255,255,.045)'; g.lineWidth = 1;
    for (var k = -260; k < 260; k += 4) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 256, 256); g.stroke(); g.beginPath(); g.moveTo(k + 256, 0); g.lineTo(k, 256); g.stroke(); }   //카본 결
    var sp = g.createRadialGradient(92, 44, 2, 92, 44, 90); sp.addColorStop(0, 'rgba(230,240,255,.55)'); sp.addColorStop(.3, 'rgba(230,240,255,.14)'); sp.addColorStop(1, 'rgba(230,240,255,0)'); g.fillStyle = sp; g.fillRect(0, 0, N, N);   //광택
    g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(66, 70); g.quadraticCurveTo(80, 30, 122, 20); g.stroke();   //윗면 반사선
    g.strokeStyle = 'rgba(120,200,255,.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(206, 96); g.quadraticCurveTo(212, 140, 196, 180); g.stroke();   //오른쪽 계기판 빛 반사
    //이마 가운데 솟은 판 + 환기구
    g.fillStyle = lin(g, 0, 26, 0, 86, ['#24282e', '#0a0b0d']); g.beginPath(); g.moveTo(100, 84); g.lineTo(106, 40); g.quadraticCurveTo(128, 30, 150, 40); g.lineTo(156, 84); g.quadraticCurveTo(128, 92, 100, 84); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(210,220,235,.35)'; g.lineWidth = 1; g.stroke();
    g.fillStyle = '#030405'; g.fillRect(116, 46, 24, 10); g.fillStyle = 'rgba(200,210,225,.35)'; for (var v = 0; v < 4; v++) g.fillRect(118 + v * 6, 48, 2, 6);
    g.fillStyle = '#5c646e'; g.fillRect(124, 16, 8, 6);   //꼭대기 작은 돌기
    //(멋) 날카로운 홈: 바이저 양끝에서 뒤로 올라가는 두 줄 + 가운데 무광 줄
    [-1, 1].forEach(function (s) {
      g.strokeStyle = 'rgba(0,0,0,.75)'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(128 + s * 70, 100); g.quadraticCurveTo(128 + s * 52, 50, 128 + s * 24, 26); g.stroke();
      g.strokeStyle = 'rgba(220,230,245,.4)'; g.lineWidth = .9; g.beginPath(); g.moveTo(128 + s * 72, 100); g.quadraticCurveTo(128 + s * 54, 50, 128 + s * 26, 26); g.stroke();
      //옆 공기 흡입구 (비스듬한 검은 틈 + 크롬 테)
      g.save(); g.translate(128 + s * 66, 80); g.rotate(s * -.55);
      g.fillStyle = '#020303'; g.beginPath(); g.moveTo(-10, -3); g.lineTo(10, -5); g.lineTo(9, 3); g.lineTo(-9, 4); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(210,222,240,.6)'; g.lineWidth = 1; g.stroke();
      g.fillStyle = 'rgba(74,216,255,.5)'; g.fillRect(-7, -1, 14, 1.2);
      g.restore();
    });
    //아래쪽 광택: 턱 주변 차가운 반사
    var cb = g.createRadialGradient(170, 190, 2, 170, 190, 50); cb.addColorStop(0, 'rgba(120,200,255,.18)'); cb.addColorStop(1, 'rgba(120,200,255,0)'); g.fillStyle = cb; g.fillRect(0, 0, N, N);
    g.restore();
    //바이저 안: 보내 준 그림의 얼굴 (어둡게 비침)
    g.save(); visorPath(g); g.clip();
    g.fillStyle = '#05070b'; g.fillRect(0, 0, N, N);
    g.globalAlpha = .55; g.drawImage(src, PM.fx, PM.fy, N * PM.fs, N * PM.fs); g.globalAlpha = 1;
    g.fillStyle = 'rgba(8,16,28,.45)'; g.fillRect(0, 0, N, N);   //짙은 색 바이저
    //(멋) 바이저 위쪽 이리듐 거울 코팅 (위는 청보라 거울빛, 아래로 갈수록 투명 -> 얼굴이 보임)
    var ir = lin(g, 0, 80, 0, 132, ['rgba(70,110,210,.75)', 'rgba(120,80,200,.45)', 'rgba(60,160,220,.15)', 'rgba(0,0,0,0)']); g.fillStyle = ir; g.fillRect(0, 0, N, N);
    var vr = lin(g, 60, 80, 200, 170, ['rgba(150,210,255,.35)', 'rgba(150,210,255,.05)', 'rgba(0,0,0,0)', 'rgba(255,160,90,.12)']); g.fillStyle = vr; g.fillRect(0, 0, N, N);
    g.fillStyle = 'rgba(255,255,255,.28)'; g.beginPath(); g.moveTo(62, 106); g.quadraticCurveTo(110, 84, 166, 88); g.quadraticCurveTo(114, 96, 70, 126); g.closePath(); g.fill();   //위쪽 큰 반사
    g.fillStyle = 'rgba(255,255,255,.1)'; g.beginPath(); g.moveTo(150, 166); g.lineTo(170, 100); g.lineTo(184, 100); g.lineTo(164, 166); g.closePath(); g.fill();   //사선 반사
    g.restore();
    //(멋) 뒤쪽 스포일러: 헬멧 꼭대기 양옆으로 튀어나온 날개
    [-1, 1].forEach(function (s) {
      g.beginPath(); g.moveTo(128 + s * 20, 18); g.lineTo(128 + s * 46, 10); g.lineTo(128 + s * 56, 22); g.lineTo(128 + s * 36, 26); g.closePath();
      g.fillStyle = lin(g, 0, 8, 0, 28, ['#3e444d', '#0b0c0f']); g.fill(); g.strokeStyle = 'rgba(210,222,240,.5)'; g.lineWidth = 1; g.stroke();
    });
    //(멋) 바이저 윗선의 청록 빛줄 (조종복 선과 같은 색)
    g.strokeStyle = 'rgba(74,216,255,.85)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(66, 98); g.quadraticCurveTo(128, 72, 190, 98); g.stroke();
    //바이저 테두리 (고무 테 + 윗선 반사)
    g.strokeStyle = '#020304'; g.lineWidth = 4; visorPath(g); g.stroke();
    g.strokeStyle = 'rgba(210,225,240,.45)'; g.lineWidth = 1; g.beginPath(); g.moveTo(60, 101); g.quadraticCurveTo(128, 75, 196, 101); g.stroke();
    //바이저 고정축 (양옆)
    [[52, 124], [204, 124]].forEach(function (p) { g.fillStyle = lin(g, 0, p[1] - 11, 0, p[1] + 11, ['#3a4048', '#0c0e11']); g.beginPath(); g.arc(p[0], p[1], 10, 0, 7); g.fill(); g.strokeStyle = 'rgba(210,220,235,.45)'; g.lineWidth = 1; g.stroke(); g.fillStyle = '#5c646e'; g.beginPath(); g.arc(p[0], p[1], 3, 0, 7); g.fill(); });
    //턱 가운데 환기구
    g.fillStyle = lin(g, 0, 170, 0, 202, ['#1c1f24', '#060708']); g.beginPath(); g.moveTo(108, 174); g.quadraticCurveTo(128, 166, 148, 174); g.lineTo(142, 200); g.quadraticCurveTo(128, 204, 114, 200); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(210,220,235,.3)'; g.lineWidth = 1; g.stroke();
    g.fillStyle = '#000'; for (var s = 0; s < 4; s++) g.fillRect(116, 180 + s * 5, 24, 2);
    //헬멧 아래 테
    g.strokeStyle = '#0a0b0d'; g.lineWidth = 5; g.beginPath(); g.moveTo(92, 212); g.lineTo(164, 212); g.stroke();
    g.restore();   //머리 크기 되돌림
    blackCollar(g, PM.ny);
    return c;
  }
  function animPilotM(g, t) {   //바이저: 표시 글줄이 은은히 흐르고, 가끔 빛이 바이저를 가로질러 훑고 지나감
    g.save(); headXf(g); g.save(); visorPath(g); g.clip(); g.globalCompositeOperation = 'lighter';
    g.fillStyle = 'rgba(120,220,255,.18)';
    for (var k = 0; k < 4; k++) { var y = 100 + ((t * 12 + k * 17) % 62); g.fillRect(150, y, 30 * (.4 + .6 * Math.abs(Math.sin(k * 2.3 + Math.floor(t * 1.5)))), 1); }
    var sw = ((t * .35) % 2.6) - .6;
    if (sw > 0 && sw < 1) { var sx = 50 + sw * 170; g.fillStyle = 'rgba(255,255,255,' + (.3 * Math.sin(sw * Math.PI)) + ')'; g.beginPath(); g.moveTo(sx, 80); g.lineTo(sx + 12, 80); g.lineTo(sx - 8, 176); g.lineTo(sx - 20, 176); g.closePath(); g.fill(); }
    g.restore(); g.restore();
  }

  // ----- 여성 조종사 (임시): 전면 헬멧 + 어두운 바이저 너머 눈매 -----
  function genPilotF() {
    var c = cv(), g = c.getContext('2d'), ny = 200;
    suitBody(g, ny, '255,140,60');
    //머리 뒤로 흘러나온 머리카락 (헬멧 아래)
    g.fillStyle = '#17110f'; g.beginPath(); g.moveTo(70, 170); g.quadraticCurveTo(60, 200, 78, 214); g.lineTo(96, 196); g.closePath(); g.fill();
    //헬멧 껍데기 (밝은 회색, 주황 줄)
    g.fillStyle = lin(g, 60, 30, 200, 200, ['#c9d1dc', '#8793a6', '#434d5e']);
    g.beginPath(); g.ellipse(128, 112, 80, 88, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#2a3240'; g.lineWidth = 2; g.stroke();
    g.save(); g.beginPath(); g.ellipse(128, 112, 80, 88, 0, 0, Math.PI * 2); g.clip();
    g.fillStyle = 'rgba(255,140,60,.9)'; g.fillRect(120, 22, 16, 60);   //가운데 주황 줄
    g.fillStyle = 'rgba(20,26,36,.9)'; g.fillRect(122, 24, 12, 2);
    var hl = g.createRadialGradient(92, 50, 2, 92, 50, 70); hl.addColorStop(0, 'rgba(255,255,255,.55)'); hl.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = hl; g.fillRect(0, 0, N, N);
    g.restore();
    //귀 쪽 통신 장치
    [[48, 122], [208, 122]].forEach(function (p) { g.fillStyle = '#2c3444'; g.beginPath(); g.arc(p[0], p[1], 17, 0, 7); g.fill(); g.strokeStyle = '#9aa8bc'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#0c1018'; g.beginPath(); g.arc(p[0], p[1], 8, 0, 7); g.fill(); g.fillStyle = '#5fe0ff'; g.fillRect(p[0] - 2, p[1] - 2, 4, 4); });
    //바이저
    function visor() { g.beginPath(); g.moveTo(66, 100); g.quadraticCurveTo(128, 70, 190, 100); g.quadraticCurveTo(196, 140, 180, 166); g.quadraticCurveTo(128, 192, 76, 166); g.quadraticCurveTo(60, 140, 66, 100); g.closePath(); }
    visor(); g.fillStyle = lin(g, 0, 80, 0, 190, ['#1b2c40', '#070b12']); g.fill();
    g.save(); visor(); g.clip();
    //바이저 너머 얼굴 (희미하게)
    g.fillStyle = 'rgba(225,175,140,.2)'; g.beginPath(); g.ellipse(128, 146, 44, 56, 0, 0, 7); g.fill();
    g.fillStyle = 'rgba(25,14,12,.75)'; g.beginPath(); g.moveTo(80, 96); g.quadraticCurveTo(110, 122, 100, 100); g.quadraticCurveTo(130, 126, 136, 98); g.quadraticCurveTo(150, 118, 176, 98); g.lineTo(176, 88); g.lineTo(80, 88); g.closePath(); g.fill();   //앞머리
    [[106, 132, -1], [150, 132, 1]].forEach(function (e) {
      g.strokeStyle = 'rgba(30,18,16,.75)'; g.lineWidth = 2.2; g.beginPath(); g.moveTo(e[0] - 14, e[1] - 11 - e[2] * 1); g.quadraticCurveTo(e[0], e[1] - 15, e[0] + 14, e[1] - 11 + e[2] * 1); g.stroke();   //눈썹
      g.fillStyle = 'rgba(12,8,8,.85)'; g.beginPath(); g.moveTo(e[0] - 11, e[1]); g.quadraticCurveTo(e[0], e[1] - 7, e[0] + 11, e[1] - 1); g.quadraticCurveTo(e[0], e[1] + 4, e[0] - 11, e[1]); g.fill();   //눈
      g.fillStyle = 'rgba(160,230,255,.8)'; g.fillRect(e[0] + 1, e[1] - 4, 2.5, 2.5);   //눈에 비친 화면 빛
    });
    g.strokeStyle = 'rgba(60,30,26,.45)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(128, 140); g.lineTo(125, 156); g.lineTo(131, 158); g.stroke();   //코
    g.strokeStyle = 'rgba(90,40,40,.5)'; g.lineWidth = 2; g.beginPath(); g.moveTo(118, 172); g.quadraticCurveTo(128, 175, 138, 172); g.stroke();   //입
    //바이저 반사
    g.fillStyle = lin(g, 60, 80, 200, 190, ['rgba(120,200,255,.3)', 'rgba(120,200,255,0)', 'rgba(255,150,80,.18)']); g.fillRect(0, 0, N, N);
    g.fillStyle = 'rgba(255,255,255,.35)'; g.beginPath(); g.moveTo(74, 104); g.quadraticCurveTo(110, 82, 150, 82); g.quadraticCurveTo(110, 90, 80, 116); g.closePath(); g.fill();
    g.restore();
    g.strokeStyle = '#a9b6c8'; g.lineWidth = 3; visor(); g.stroke();
    g.strokeStyle = '#2a3240'; g.lineWidth = 1; visor(); g.stroke();
    suitCollar(g, ny, 58);
    return c;
  }
  function animPilotF(g, t) {   //바이저에 흐르는 표시 글줄
    g.save(); g.beginPath(); g.moveTo(66, 100); g.quadraticCurveTo(128, 70, 190, 100); g.quadraticCurveTo(196, 140, 180, 166); g.quadraticCurveTo(128, 192, 76, 166); g.quadraticCurveTo(60, 140, 66, 100); g.clip();
    g.fillStyle = 'rgba(120,230,255,.35)';
    for (var k = 0; k < 4; k++) { var y = 96 + ((t * 16 + k * 22) % 80); g.fillRect(150, y, 26 * (0.5 + 0.5 * Math.abs(Math.sin(k * 3.1 + Math.floor(t * 2)))), 1.5); }
    g.strokeStyle = 'rgba(120,230,255,.3)'; g.lineWidth = 1; g.beginPath(); g.arc(160, 150, 9, t * 2, t * 2 + 4); g.stroke();
    g.restore();
  }

  // ----- 기체 오퍼레이터 (로봇, 임시): 각진 금속 머리 + 가로 바이저 눈 -----
  function genOp() {
    var c = cv(), g = c.getContext('2d');
    //목: 유압 기둥 + 케이블 + 어깨 틀
    g.fillStyle = lin(g, 0, 200, 0, N, ['#2a3344', '#0e131d']); poly(g, [0, N, 0, 226, 60, 206, 196, 206, N, 226, N, N]); g.fill();
    g.strokeStyle = '#6d7e96'; g.lineWidth = 2; g.beginPath(); g.moveTo(0, 226); g.lineTo(60, 206); g.lineTo(196, 206); g.lineTo(N, 226); g.stroke();
    g.strokeStyle = '#11161f'; g.lineWidth = 9; g.beginPath(); g.moveTo(100, 180); g.lineTo(96, 212); g.moveTo(156, 180); g.lineTo(160, 212); g.stroke();
    g.strokeStyle = '#8e9bb0'; g.lineWidth = 4; g.beginPath(); g.moveTo(100, 180); g.lineTo(98, 196); g.moveTo(156, 180); g.lineTo(158, 196); g.stroke();
    g.strokeStyle = '#1b2230'; g.lineWidth = 6; for (var i = 0; i < 4; i++) { g.beginPath(); g.moveTo(114 + i * 9, 184); g.quadraticCurveTo(110 + i * 10, 200, 118 + i * 7, 214); g.stroke(); }
    //안테나
    g.strokeStyle = '#8e9bb0'; g.lineWidth = 3; g.beginPath(); g.moveTo(182, 60); g.lineTo(198, 20); g.stroke();
    //머리
    var H = [70, 56, 186, 56, 206, 104, 198, 166, 162, 194, 94, 194, 58, 166, 50, 104];
    poly(g, H); g.fillStyle = lin(g, 60, 50, 200, 200, ['#6a778c', '#3a4558', '#1a212e']); g.fill(); g.strokeStyle = '#b3c1d4'; g.lineWidth = 2; g.stroke();
    //이마 판 + 표식
    poly(g, [84, 64, 172, 64, 184, 96, 72, 96]); g.fillStyle = lin(g, 0, 64, 0, 96, ['#7d8aa0', '#4a5568']); g.fill(); g.strokeStyle = '#242c3a'; g.lineWidth = 1.5; g.stroke();
    g.fillStyle = '#e8eef8'; g.font = '700 11px Orbitron,Arial'; g.textAlign = 'left'; g.fillText('OP-7', 92, 86);
    g.fillStyle = '#ffb030'; for (var s = 0; s < 4; s++) { poly(g, [146 + s * 7, 72, 150 + s * 7, 72, 146 + s * 7, 90, 142 + s * 7, 90]); g.fill(); }
    //얼굴판 (어두운 안쪽)
    poly(g, [74, 102, 182, 102, 190, 150, 164, 184, 92, 184, 66, 150]); g.fillStyle = lin(g, 0, 102, 0, 184, ['#1f2735', '#0c1019']); g.fill(); g.strokeStyle = '#56657c'; g.lineWidth = 1.5; g.stroke();
    //바이저 틈 (눈)
    g.fillStyle = '#020306'; g.beginPath(); g.moveTo(80, 114); g.lineTo(176, 114); g.lineTo(170, 134); g.lineTo(86, 134); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(80,220,255,.35)'; g.lineWidth = 1; g.beginPath(); g.moveTo(84, 124); g.lineTo(172, 124); g.stroke();
    //입 그릴
    g.fillStyle = '#05070b'; g.fillRect(104, 154, 48, 22); g.fillStyle = '#4a566a'; for (var j = 0; j < 5; j++) g.fillRect(106 + j * 9.4, 156, 3, 18);
    //볼 환기구
    g.strokeStyle = '#0a0d14'; g.lineWidth = 3; for (var v = 0; v < 3; v++) { g.beginPath(); g.moveTo(76 + v * 6, 146); g.lineTo(84 + v * 6, 166); g.moveTo(180 - v * 6, 146); g.lineTo(172 - v * 6, 166); g.stroke(); }
    //귀 모듈
    [[48, 118], [208, 118]].forEach(function (p) { g.fillStyle = '#2a3242'; g.beginPath(); g.arc(p[0], p[1], 15, 0, 7); g.fill(); g.strokeStyle = '#9fb0c8'; g.lineWidth = 2; g.stroke(); g.strokeStyle = '#121822'; g.lineWidth = 3; g.beginPath(); g.arc(p[0], p[1], 8, 0, 7); g.stroke(); });
    //긁힌 자국·윗면 반사
    g.strokeStyle = 'rgba(230,240,255,.5)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(74, 60); g.lineTo(182, 60); g.stroke();
    g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1; g.beginPath(); g.moveTo(170, 140); g.lineTo(184, 132); g.moveTo(64, 120); g.lineTo(70, 112); g.stroke();
    return c;
  }
  function animOp(g, t) {   //눈 스캔 + 안테나 불빛 + 말할 때 입 그릴 불빛
    var x = 128 + Math.sin(t * 1.8) * 38;
    var rg = g.createRadialGradient(x, 124, 0, x, 124, 26); rg.addColorStop(0, 'rgba(120,235,255,.95)'); rg.addColorStop(.25, 'rgba(60,200,255,.6)'); rg.addColorStop(1, 'rgba(60,200,255,0)');
    g.save(); g.beginPath(); g.moveTo(80, 114); g.lineTo(176, 114); g.lineTo(170, 134); g.lineTo(86, 134); g.closePath(); g.clip();
    g.fillStyle = rg; g.fillRect(70, 110, 116, 28); g.fillStyle = '#e8fbff'; g.fillRect(x - 7, 122, 14, 3); g.restore();
    if (Math.sin(t * 5) > 0) { g.fillStyle = '#ff4a3a'; g.beginPath(); g.arc(198, 20, 3.5, 0, 7); g.fill(); }
    var lv = Math.abs(Math.sin(t * 11)) * Math.abs(Math.sin(t * 3.7));
    g.fillStyle = 'rgba(90,220,255,' + (.25 + .6 * lv) + ')'; for (var j = 0; j < 5; j++) { var hh = 4 + 14 * lv * (0.5 + 0.5 * Math.sin(j * 1.9 + t * 9)); g.fillRect(106 + j * 9.4, 165 - hh / 2, 3, hh); }
  }

  // ----- 외부 관제 안내원 (임시): 관제실 모니터 빛을 등진 실루엣, 헤드셋·안경 -----
  function genCtl() {
    var c = cv(), g = c.getContext('2d');
    //제복: 어깨 + 깃 + 계급장
    g.fillStyle = lin(g, 0, 190, 0, N, ['#24302c', '#0c1210']);
    g.beginPath(); g.moveTo(-6, N); g.lineTo(-6, 236); g.quadraticCurveTo(20, 196, 92, 188); g.lineTo(164, 188); g.quadraticCurveTo(236, 196, N + 6, 236); g.lineTo(N + 6, N); g.closePath(); g.fill();
    g.fillStyle = '#c9d4de'; poly(g, [104, 188, 128, 226, 152, 188, 142, 184, 128, 206, 114, 184]); g.fill();   //셔츠 깃
    g.fillStyle = '#18201e'; poly(g, [92, 188, 128, 240, 104, 246, 70, 196]); g.fill(); poly(g, [164, 188, 128, 240, 152, 246, 186, 196]); g.fill();   //재킷 깃
    g.fillStyle = '#1c2422'; poly(g, [120, 214, 136, 214, 132, 256, 124, 256]); g.fill();   //넥타이
    g.fillStyle = '#d9b45a'; g.fillRect(40, 226, 18, 3); g.fillRect(40, 231, 18, 3); g.fillRect(198, 226, 18, 3); g.fillRect(198, 231, 18, 3);   //계급장
    g.strokeStyle = 'rgba(120,255,200,.5)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-6, 236); g.quadraticCurveTo(20, 196, 92, 188); g.stroke();
    //목
    g.fillStyle = '#121615'; g.fillRect(108, 160, 40, 34);
    //머리 (뒤에서 오는 빛에 어두운 얼굴)
    g.fillStyle = lin(g, 70, 60, 190, 190, ['#2a2725', '#151312', '#0b0a0a']); g.beginPath(); g.ellipse(128, 118, 46, 58, 0, 0, 7); g.fill();
    g.fillStyle = '#080707'; g.beginPath(); g.moveTo(80, 116); g.quadraticCurveTo(78, 58, 128, 56); g.quadraticCurveTo(178, 58, 176, 116); g.quadraticCurveTo(170, 84, 150, 80); g.quadraticCurveTo(126, 88, 96, 82); g.quadraticCurveTo(84, 92, 80, 116); g.closePath(); g.fill();   //짧은 머리
    g.fillStyle = '#141211'; g.beginPath(); g.ellipse(82, 124, 7, 12, 0, 0, 7); g.ellipse(174, 124, 7, 12, 0, 0, 7); g.fill();   //귀
    //얼굴 윤곽 빛 (뒤 모니터의 초록빛 + 반대쪽 따뜻한 빛)
    g.strokeStyle = 'rgba(120,255,200,.8)'; g.lineWidth = 2.5; g.beginPath(); g.ellipse(128, 118, 46, 58, 0, -1.2, .9); g.stroke();
    g.strokeStyle = 'rgba(255,170,110,.35)'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(128, 118, 46, 58, 0, 2.3, 3.3); g.stroke();
    //코·턱 그림자 선
    g.strokeStyle = 'rgba(120,255,200,.25)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(136, 122); g.lineTo(140, 144); g.lineTo(132, 148); g.stroke();
    g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = 2; g.beginPath(); g.moveTo(114, 160); g.quadraticCurveTo(128, 164, 142, 160); g.stroke();
    //안경 (모니터가 비침)
    [[106, 116], [150, 116]].forEach(function (p) { g.fillStyle = 'rgba(80,200,170,.35)'; g.fillRect(p[0] - 17, p[1] - 9, 34, 18); g.strokeStyle = '#3a4a46'; g.lineWidth = 2; g.strokeRect(p[0] - 17, p[1] - 9, 34, 18); });
    g.strokeStyle = '#3a4a46'; g.lineWidth = 2; g.beginPath(); g.moveTo(123, 114); g.lineTo(133, 114); g.moveTo(89, 113); g.lineTo(80, 110); g.moveTo(167, 113); g.lineTo(176, 110); g.stroke();
    //헤드셋: 머리띠 + 왼쪽 이어컵 + 마이크
    g.strokeStyle = '#1d2321'; g.lineWidth = 7; g.beginPath(); g.ellipse(128, 114, 56, 64, 0, Math.PI * 1.08, Math.PI * 1.92); g.stroke();
    g.strokeStyle = '#4d5a56'; g.lineWidth = 1.5; g.beginPath(); g.ellipse(128, 114, 58, 66, 0, Math.PI * 1.2, Math.PI * 1.6); g.stroke();
    g.fillStyle = '#1d2321'; g.beginPath(); g.ellipse(74, 122, 13, 20, 0, 0, 7); g.fill(); g.strokeStyle = '#5c6a66'; g.lineWidth = 1.5; g.stroke();
    g.beginPath(); g.ellipse(182, 122, 9, 15, 0, 0, 7); g.fillStyle = '#1d2321'; g.fill();
    g.strokeStyle = '#2a302e'; g.lineWidth = 3; g.beginPath(); g.moveTo(78, 136); g.quadraticCurveTo(86, 166, 112, 162); g.stroke();
    g.fillStyle = '#2a302e'; g.beginPath(); g.ellipse(114, 162, 6, 4, 0, 0, 7); g.fill();
    return c;
  }
  function animCtl(g, t) {   //안경에 비친 화면이 흐름 + 마이크 불빛
    [[106, 116], [150, 116]].forEach(function (p, i) {
      g.save(); g.beginPath(); g.rect(p[0] - 16, p[1] - 8, 32, 16); g.clip();
      g.fillStyle = 'rgba(170,255,220,.45)'; for (var k = 0; k < 3; k++) { var y = p[1] - 8 + ((t * 10 + k * 6 + i * 3) % 16); g.fillRect(p[0] - 16, y, 20 + 10 * Math.sin(k + t), 1.2); }
      g.restore();
    });
    if (Math.sin(t * 6) > -.2) { g.fillStyle = '#ff4a3a'; g.fillRect(104, 159, 3, 3); }
  }

  return {
    edit: { pilot_m: editPilotM },
    gen: { pilot_f: genPilotF, op: genOp, ctl: genCtl },
    anim: { pilot_m: animPilotM, pilot_f: animPilotF, op: animOp, ctl: animCtl }
  };
})();
