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
  // ----- 헬멧과 맞춘 조종복: 청색 광택 판 + 짙은 청색 천, 흰·금색 선 (상표·글자 없음) -----
  function blackSuit(g, ny) {
    var cx = 128;
    //몸통 (무광 검정 천)
    g.fillStyle = lin(g, 0, ny - 6, 0, N, PM.suit[0]);
    g.beginPath(); g.moveTo(-6, N); g.lineTo(-6, ny + 30); g.quadraticCurveTo(14, ny + 2, 78, ny - 4); g.lineTo(178, ny - 4); g.quadraticCurveTo(242, ny + 2, N + 6, ny + 30); g.lineTo(N + 6, N); g.closePath(); g.fill();
    //누빈 천 결 (가로 박음질)
    g.strokeStyle = 'rgba(255,255,255,0)'; g.lineWidth = 1;   //누빔 결 없앰 (매끈하게)
    for (var y = ny + 18; y < N; y += 7) { g.beginPath(); g.moveTo(0, y); g.lineTo(N, y); g.stroke(); }
    //가슴판 (광택 검정 + 카본 결)
    function chest() { g.beginPath(); g.moveTo(cx - 48, ny + 14); g.quadraticCurveTo(cx, ny + 4, cx + 48, ny + 14); g.lineTo(cx + 40, N); g.lineTo(cx - 40, N); g.closePath(); }
    chest(); g.fillStyle = lin(g, cx - 48, ny, cx + 48, N, PM.suit[1]); g.fill();
    g.save(); chest(); g.clip(); g.strokeStyle = 'rgba(255,255,255,0)';
    for (var k = -260; k < 260; k += 4) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + 256, 256); g.stroke(); g.beginPath(); g.moveTo(k + 256, 0); g.lineTo(k, 256); g.stroke(); }
    var sp = g.createRadialGradient(cx - 24, ny + 18, 2, cx - 24, ny + 18, 50); sp.addColorStop(0, 'rgba(230,240,255,.4)'); sp.addColorStop(1, 'rgba(230,240,255,0)'); g.fillStyle = sp; g.fillRect(0, 0, N, N);
    g.restore();
    g.strokeStyle = 'rgba(170,180,195,.55)'; g.lineWidth = 1; chest(); g.stroke();
    //가운데 지퍼선 + 가슴 표시등
    g.strokeStyle = PM.suit[4]; g.lineWidth = 2; g.beginPath(); g.moveTo(cx, ny + 8); g.lineTo(cx, N); g.stroke();
    g.fillStyle = '#050607'; g.fillRect(cx + 14, ny + 26, 20, 6); g.fillStyle = '#4ad8ff'; g.fillRect(cx + 16, ny + 28, 4, 2); g.fillRect(cx + 22, ny + 28, 4, 2); g.fillStyle = '#1d6f8c'; g.fillRect(cx + 28, ny + 28, 4, 2);
    //어깨 보호판 (광택 검정, 두 겹)
    [-1, 1].forEach(function (s) {
      for (var j = 0; j < 2; j++) {
        var o = j * 14;
        g.beginPath(); g.moveTo(cx + s * (54 + o), ny + 2 + o * .4); g.quadraticCurveTo(cx + s * (100 + o), ny + 2 + o * .3, cx + s * (128 + o * .3), ny + 34 + o); g.lineTo(cx + s * (112 + o * .3), ny + 44 + o); g.quadraticCurveTo(cx + s * (90 + o), ny + 22 + o * .5, cx + s * (52 + o), ny + 20 + o * .4); g.closePath();
        g.fillStyle = lin(g, cx + s * 50, ny, cx + s * 120, ny + 50, PM.suit[2]); g.fill();
        g.strokeStyle = 'rgba(200,212,228,.45)'; g.lineWidth = 1; g.stroke();
      }
      g.strokeStyle = 'rgba(240,244,255,.85)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(cx + s * 62, ny + 10); g.quadraticCurveTo(cx + s * 98, ny + 10, cx + s * 118, ny + 34); g.stroke();   //청록 선
    });
    //회색 실선 (옆 이음)
    g.strokeStyle = 'rgba(150,160,175,0)'; g.lineWidth = 1; g.setLineDash([2, 2]);
    g.beginPath(); g.moveTo(cx - 44, ny + 20); g.lineTo(cx - 38, N); g.moveTo(cx + 44, ny + 20); g.lineTo(cx + 38, N); g.stroke(); g.setLineDash([]);
    var gs = g.createRadialGradient(92, ny + 30, 4, 92, ny + 30, 70); gs.addColorStop(0, 'rgba(200,225,255,.22)'); gs.addColorStop(1, 'rgba(200,225,255,0)'); g.fillStyle = gs; g.fillRect(-120, ny - 10, N + 240, N);
    var ge = g.createLinearGradient(0, 0, N, 0); ge.addColorStop(0, 'rgba(0,0,15,.5)'); ge.addColorStop(.25, 'rgba(0,0,15,0)'); ge.addColorStop(.75, 'rgba(0,0,15,0)'); ge.addColorStop(1, 'rgba(0,0,15,.5)'); g.fillStyle = ge; g.fillRect(-120, ny - 10, N + 240, N);
  }
  function blackCollar(g, ny) {   //헬멧 아래 목을 감싸는 높은 깃 (헬멧과 이어짐)
    var cx = 128;
    g.fillStyle = lin(g, 0, ny - 10, 0, ny + 14, PM.suit[3]);
    g.beginPath(); g.moveTo(cx - 46, ny - 8); g.lineTo(cx + 46, ny - 8); g.quadraticCurveTo(cx + 54, ny + 8, cx + 44, ny + 14); g.quadraticCurveTo(cx, ny + 20, cx - 44, ny + 14); g.quadraticCurveTo(cx - 54, ny + 8, cx - 46, ny - 8); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(200,212,228,.5)'; g.lineWidth = 1; g.beginPath(); g.moveTo(cx - 44, ny + 13); g.quadraticCurveTo(cx, ny + 19, cx + 44, ny + 13); g.stroke();
    g.strokeStyle = 'rgba(226,176,70,.8)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(cx - 40, ny + 4); g.quadraticCurveTo(cx, ny + 10, cx + 40, ny + 4); g.stroke();
  }
  // ----- 남성 조종사: 날렵한 청색 메탈 헬멧 + 파란·보라 이리듐 거울 바이저 (상표·글자 없음) -----
  //  뒤로 뻗은 흰·금색 칼날 무늬, 가운데 검은 등줄기, 뒤쪽 크롬 스포일러, 오른쪽 청록·왼쪽 주황 테두리 빛
  //  바이저 너머로 img/face/pilot_m.png 의 얼굴이 희미하게 비치고, 바이저 안쪽에 HUD 가 떠 있음
  var PM = { fs: .86, fx: 17, fy: -3, ny: 204, hs: .82, mouth: [120, 176], lips: [120, 176], lipCol: '45,22,26', lipA: .7, shell: ['#3a7af0', '#1646b4', '#0a2466', '#061640'],
    suit: [['#13307a', '#0b1f55', '#050f2e'], ['#2f62c8', '#0f2c78', '#1a3f96'], ['#3b72d8', '#12347e', '#061640'], ['#1c4296', '#081c4a'], '#0a1a44'] };   //suit: 천 / 가슴판 / 어깨판 / 깃 / 지퍼선
  //여성 조종사: 같은 헬멧을 기체 02 와 같은 붉은색으로, 바이저 안 얼굴은 img/face/pilot_f.jpg (세로 그림이라 위치·크기 따로)
  var PF = { fs: .56, fx: 51, fy: 77, hs: .76, hx: .9, bx: .78, by: 1.08, lips: [129, 197], lipCol: '225,35,65', lipA: 1, mouth: [129, 197], mouthW: 4.6, micX: 16, micY: 8, eyes: [[104, 150, -1], [153, 150, 1]], shell: ['#ff6a50', '#d4202a', '#7c0a16', '#3e050c'],
    suit: [['#7a1418', '#520c10', '#2a0508'], ['#d0363a', '#7a1418', '#a0242a'], ['#e04848', '#80161c', '#3e050c'], ['#a0242a', '#4a080c'], '#3a0608'] };   //붉은 조종복
  function withPF(fn, a, b, c) { var keep = PM, o = {}, k; for (k in PM) o[k] = PM[k]; for (k in PF) o[k] = PF[k]; PM = o; try { return fn(a, b, c); } finally { PM = keep; } }
  function editPilotF(src) { return withPF(editPilotM, src); }
  function animPilotF2(g, t, talk) { return withPF(animPilotM, g, t, talk); }   //바이저 움직임도 여성 헬멧 크기에 맞춤
  function helmetShell(g) { g.beginPath(); g.moveTo(128, 14); g.bezierCurveTo(186, 14, 212, 52, 218, 104); g.lineTo(214, 150); g.lineTo(200, 196); g.lineTo(170, 222); g.lineTo(86, 222); g.lineTo(56, 196); g.lineTo(42, 150); g.lineTo(38, 104); g.bezierCurveTo(44, 52, 70, 14, 128, 14); g.closePath(); }
  function visorPath(g) { g.beginPath(); g.moveTo(44, 100); g.quadraticCurveTo(128, 70, 212, 100); g.bezierCurveTo(224, 150, 206, 216, 128, 238); g.bezierCurveTo(50, 216, 32, 150, 44, 100); g.closePath(); }   //매끈한 타원 곡선
  function headXf(g) { g.translate(128, 214); g.scale(PM.hs * (PM.hx || 1), PM.hs); g.translate(-128, -214); }   //hx: 가로 폭 (1 보다 작으면 갸름하게)
  function editPilotM(src) {
    var c = cv(), g = c.getContext('2d');
    g.save(); g.translate(128, PM.ny); g.scale(PM.bx || 1, PM.by || 1); g.translate(-128, -PM.ny);   //몸·어깨 폭 (여성은 좁고 가늘게)
    blackSuit(g, PM.ny);
    blackCollar(g, PM.ny);
    g.restore();
    g.save(); headXf(g);
    //뒤쪽 크롬 스포일러 날개 (헬멧 뒤로 삐져나옴)
    [-1, 1].forEach(function (s) {
      g.beginPath(); g.moveTo(128 + s * 22, 30); g.lineTo(128 + s * 70, 10); g.lineTo(128 + s * 84, 20); g.lineTo(128 + s * 52, 40); g.closePath();
      g.fillStyle = lin(g, 0, 8, 0, 42, ['#e8eef8', '#7a8699', '#262e3c']); g.fill(); g.strokeStyle = 'rgba(10,16,30,.8)'; g.lineWidth = 1; g.stroke();
    });
    //헬멧 껍데기: 짙은 메탈 청색
    helmetShell(g); g.fillStyle = lin(g, 0, 16, 0, 222, PM.shell); g.fill();
    g.save(); helmetShell(g); g.clip();
    //칼날 무늬 (바이저 양끝에서 뒤 위로 날카롭게 뻗음): 흰 판 + 금색 테
    [-1, 1].forEach(function (s) {
      g.beginPath(); g.moveTo(128 + s * 82, 98); g.lineTo(128 + s * 84, 70); g.lineTo(128 + s * 54, 34); g.lineTo(128 + s * 22, 24); g.lineTo(128 + s * 42, 44); g.lineTo(128 + s * 64, 72); g.lineTo(128 + s * 66, 92); g.closePath();
      g.fillStyle = lin(g, 0, 22, 0, 104, ['#ffffff', '#dfe6f2', '#aab6cc']); g.fill();
      g.strokeStyle = '#e0ac3e'; g.lineWidth = 2; g.stroke();
      g.beginPath(); g.moveTo(128 + s * 92, 110); g.lineTo(128 + s * 98, 80); g.lineTo(128 + s * 70, 36); g.strokeStyle = 'rgba(224,172,62,.85)'; g.lineWidth = 1.4; g.stroke();   //바깥 금색 선
    });
    //가운데 검은 광택 등줄기 + 금색 가는 선
    g.beginPath(); g.moveTo(112, 96); g.lineTo(116, 30); g.lineTo(140, 30); g.lineTo(144, 96); g.quadraticCurveTo(128, 90, 112, 96); g.closePath();
    g.fillStyle = lin(g, 112, 0, 144, 0, ['#05091a', '#1d2a4a', '#05091a']); g.fill();
    g.strokeStyle = 'rgba(224,172,62,.9)'; g.lineWidth = 1; g.beginPath(); g.moveTo(128, 34); g.lineTo(128, 92); g.stroke();
    //강한 테두리 빛: 오른쪽 청록, 왼쪽 주황 (조종석 빛)
    var rr = g.createLinearGradient(216, 0, 188, 0); rr.addColorStop(0, 'rgba(120,230,255,.85)'); rr.addColorStop(1, 'rgba(120,230,255,0)'); g.fillStyle = rr; g.fillRect(180, 0, 40, N);
    var rl = g.createLinearGradient(40, 0, 62, 0); rl.addColorStop(0, 'rgba(255,150,70,.55)'); rl.addColorStop(1, 'rgba(255,150,70,0)'); g.fillStyle = rl; g.fillRect(36, 0, 30, N);
    //윗면 선명한 반사 (딱 끊기는 모양) + 아래 그림자
    g.fillStyle = 'rgba(235,245,255,.55)'; g.beginPath(); g.moveTo(70, 66); g.quadraticCurveTo(84, 30, 124, 22); g.quadraticCurveTo(92, 36, 80, 70); g.closePath(); g.fill();
    g.fillStyle = lin(g, 0, 150, 0, 222, ['rgba(0,0,10,0)', 'rgba(0,0,10,.6)']); g.fillRect(0, 150, N, 80);
    //(매끈) 둥근 볼륨 음영 + 넓고 부드러운 광택 + 클리어 코팅에 비친 창 두 개 (선명한 가장자리)
    var vol = g.createRadialGradient(110, 70, 10, 128, 110, 120); vol.addColorStop(0, 'rgba(255,255,255,.18)'); vol.addColorStop(.5, 'rgba(255,255,255,0)'); vol.addColorStop(1, 'rgba(0,0,20,.45)'); g.fillStyle = vol; g.fillRect(0, 0, N, N);
    var soft = g.createRadialGradient(96, 50, 0, 96, 50, 46); soft.addColorStop(0, 'rgba(245,250,255,.5)'); soft.addColorStop(1, 'rgba(245,250,255,0)'); g.fillStyle = soft; g.fillRect(0, 0, N, N);
    g.fillStyle = 'rgba(255,255,255,.85)';
    [[82, 40, 16, 9, -.5], [100, 30, 12, 7, -.35]].forEach(function (w) { g.save(); g.translate(w[0], w[1]); g.rotate(w[4]); g.beginPath(); g.moveTo(-w[2] / 2 + 2, -w[3] / 2); g.lineTo(w[2] / 2 - 2, -w[3] / 2); g.quadraticCurveTo(w[2] / 2, -w[3] / 2, w[2] / 2, -w[3] / 2 + 2); g.lineTo(w[2] / 2, w[3] / 2 - 2); g.quadraticCurveTo(w[2] / 2, w[3] / 2, w[2] / 2 - 2, w[3] / 2); g.lineTo(-w[2] / 2 + 2, w[3] / 2); g.quadraticCurveTo(-w[2] / 2, w[3] / 2, -w[2] / 2, w[3] / 2 - 2); g.lineTo(-w[2] / 2, -w[3] / 2 + 2); g.quadraticCurveTo(-w[2] / 2, -w[3] / 2, -w[2] / 2 + 2, -w[3] / 2); g.fill(); g.restore(); });
    g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(196, 60); g.quadraticCurveTo(214, 90, 212, 120); g.stroke();   //오른쪽 가장자리 광택선
    g.restore();
    g.strokeStyle = 'rgba(5,10,30,.9)'; g.lineWidth = 1.5; helmetShell(g); g.stroke();
    //꼭대기 크롬 환기구
    g.fillStyle = lin(g, 0, 18, 0, 38, ['#f4f8ff', '#8d99ad', '#3a4456']); g.beginPath(); g.moveTo(112, 36); g.lineTo(116, 20); g.lineTo(140, 20); g.lineTo(144, 36); g.closePath(); g.fill();
    g.fillStyle = '#0a1020'; for (var v = 0; v < 4; v++) g.fillRect(119 + v * 5, 25, 2.5, 7);
    //큰 바이저: 파란·보라 이리듐 거울
    g.save(); visorPath(g); g.clip();
    g.fillStyle = '#04061c'; g.fillRect(0, 0, N, N);
    g.globalAlpha = .6; g.drawImage(src, PM.fx, PM.fy, N * PM.fs, N * PM.fs); g.globalAlpha = 1;
    g.fillStyle = 'rgba(2,4,22,.45)'; g.fillRect(0, 0, N, N);   //헬멧 안은 조금 어둡게
    //(여성) 입술을 조금 더 붉게
    //(여성) 날카로운 눈매: 눈꼬리를 위로 빼는 아이라인 + 윗눈꺼풀 선 (eyes: 두 눈 가운데, 바깥쪽으로 빼는 방향)
    if (PM.eyes) PM.eyes.forEach(function (e) {
      var x = e[0], y = e[1], s = e[2], w = e[3] || 8.5;
      if (e[4]) {   //(남성) 눈을 크게: 아몬드 모양 눈 안쪽을 짙게 + 검은 눈동자 + 작은 반짝임
        g.fillStyle = 'rgba(12,8,16,.5)'; g.beginPath(); g.moveTo(x - s * w * .85, y + .6); g.quadraticCurveTo(x, y - e[4] * 1.4, x + s * w * 1.05, y - 1.4); g.quadraticCurveTo(x + s * w * .2, y + e[4] * 1.05, x - s * w * .85, y + .6); g.closePath(); g.fill();
        g.fillStyle = 'rgba(6,4,8,.85)'; g.beginPath(); g.arc(x + s * .6, y - .2, e[4] * .72, 0, 7); g.fill();
        g.fillStyle = 'rgba(235,245,255,.8)'; g.beginPath(); g.arc(x + s * .6 - 1, y - 1.2, .8, 0, 7); g.fill();
      }
      g.lineCap = 'round'; g.strokeStyle = 'rgba(12,6,10,.9)'; g.lineWidth = 1.7;
      g.beginPath(); g.moveTo(x - s * w * .8, y + .5); g.quadraticCurveTo(x, y - 3.6, x + s * w, y - 1.2); g.lineTo(x + s * (w + 5), y - 4.4); g.stroke();   //윗눈꺼풀 + 위로 올라간 눈꼬리
      g.lineWidth = .8; g.strokeStyle = 'rgba(12,6,10,.55)'; g.beginPath(); g.moveTo(x + s * w * .3, y + 2.6); g.quadraticCurveTo(x + s * w * .8, y + 2, x + s * (w + 1.5), y - .6); g.stroke();   //아래 눈꼬리
      g.lineCap = 'butt';
    });
    if (PM.lips) { var lp = g.createRadialGradient(PM.lips[0], PM.lips[1], 0, PM.lips[0], PM.lips[1], 9); var lc = PM.lipCol || '225,35,65', la = PM.lipA || 1; lp.addColorStop(0, 'rgba(' + lc + ',' + (.75 * la) + ')'); lp.addColorStop(.6, 'rgba(' + lc + ',' + (.45 * la) + ')'); lp.addColorStop(1, 'rgba(' + lc + ',0)'); g.save(); g.translate(PM.lips[0], PM.lips[1]); g.scale(1, .42); g.translate(-PM.lips[0], -PM.lips[1]); g.fillStyle = lp; g.fillRect(PM.lips[0] - 10, PM.lips[1] - 10, 20, 20); g.restore(); }
    //헬멧 안 붐 마이크: 오른쪽 볼 쪽에서 입 앞으로 휘어 나옴 (여성은 입술이 보이게 조금 옆·아래로: micX, micY)
    g.save(); g.translate(PM.micX || 0, PM.micY || 0);
    g.lineCap = 'round';
    g.strokeStyle = '#05070c'; g.lineWidth = 5; g.beginPath(); g.moveTo(206, 156); g.quadraticCurveTo(186, 196, 142, 196); g.stroke();
    g.strokeStyle = 'rgba(170,190,220,.75)'; g.lineWidth = 1.4; g.beginPath(); g.moveTo(205, 154); g.quadraticCurveTo(185, 193, 142, 193); g.stroke();
    g.fillStyle = '#0b0d12'; g.beginPath(); g.ellipse(134, 195, 11, 7, -.08, 0, 7); g.fill();   //마이크 머리 (스펀지)
    g.strokeStyle = 'rgba(150,170,200,.55)'; g.lineWidth = 1; g.stroke();
    g.fillStyle = 'rgba(200,215,240,.22)'; for (var mi = 0; mi < 5; mi++) g.fillRect(126 + mi * 3.5, 190, 1.2, 9);
    g.fillStyle = 'rgba(220,232,250,.7)'; g.beginPath(); g.ellipse(130, 191, 4, 1.6, -.08, 0, 7); g.fill();
    g.fillStyle = '#ff5a3c'; g.beginPath(); g.arc(152, 195, 1.8, 0, 7); g.fill();   //켜짐 불빛
    g.lineCap = 'butt'; g.restore();
    g.fillStyle = lin(g, 40, 90, 216, 240, ['rgba(30,70,255,.42)', 'rgba(100,40,235,.22)', 'rgba(40,90,255,.18)', 'rgba(255,150,60,.3)']); g.fillRect(0, 0, N, N);
    //거울에 비친 캐노피: 위쪽 밝은 띠 (선명한 가장자리) + 캐노피 창살 그림자
    g.fillStyle = lin(g, 0, 96, 0, 130, ['rgba(200,225,255,.55)', 'rgba(140,180,255,.25)']);
    g.beginPath(); g.moveTo(40, 112); g.quadraticCurveTo(128, 86, 216, 112); g.lineTo(216, 122); g.quadraticCurveTo(128, 100, 40, 132); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(0,4,24,.5)'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(92, 92); g.quadraticCurveTo(82, 160, 98, 240); g.moveTo(170, 90); g.quadraticCurveTo(182, 160, 166, 240); g.stroke();
    [[66, 170, '255,120,70'], [190, 150, '120,240,255'], [184, 184, '255,210,110']].forEach(function (p) { var r = g.createRadialGradient(p[0], p[1], 0, p[0], p[1], 9); r.addColorStop(0, 'rgba(' + p[2] + ',.6)'); r.addColorStop(1, 'rgba(' + p[2] + ',0)'); g.fillStyle = r; g.fillRect(p[0] - 9, p[1] - 9, 18, 18); });
    //가장자리 거울빛 (프레넬)
    g.globalCompositeOperation = 'lighter';
    var ed = g.createRadialGradient(128, 160, 52, 128, 160, 112); ed.addColorStop(0, 'rgba(70,120,255,0)'); ed.addColorStop(.55, 'rgba(70,120,255,0)'); ed.addColorStop(1, 'rgba(110,160,255,.7)'); g.fillStyle = ed; g.fillRect(0, 0, N, N);
    g.globalCompositeOperation = 'source-over';
    //날카로운 세로 반사 한 줄
    //볼록한 면: 가장자리로 갈수록 어두워짐
    var cvx = g.createRadialGradient(118, 140, 20, 128, 158, 112); cvx.addColorStop(0, 'rgba(0,0,20,0)'); cvx.addColorStop(.6, 'rgba(0,0,20,.25)'); cvx.addColorStop(1, 'rgba(0,0,20,.75)'); g.fillStyle = cvx; g.fillRect(0, 0, N, N);
    //곡면을 따라 휘어진 반사 (바나나 모양) + 왼쪽 위 작은 반짝임
    g.fillStyle = 'rgba(255,255,255,.42)'; g.beginPath(); g.moveTo(172, 104); g.quadraticCurveTo(212, 162, 162, 228); g.lineTo(154, 226); g.quadraticCurveTo(198, 162, 164, 104); g.closePath(); g.fill();
    g.fillStyle = 'rgba(255,255,255,.22)'; g.beginPath(); g.moveTo(60, 120); g.quadraticCurveTo(52, 170, 84, 214); g.quadraticCurveTo(64, 168, 70, 120); g.closePath(); g.fill();
    var hs = g.createRadialGradient(84, 116, 0, 84, 116, 20); hs.addColorStop(0, 'rgba(255,255,255,.55)'); hs.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = hs; g.fillRect(60, 96, 48, 40);
    g.restore();
    //바이저 크롬 테 + 위쪽 환기 손잡이 + 각진 고정판
    g.strokeStyle = lin(g, 40, 0, 216, 0, ['#c8d4ea', '#3a4666', '#c8d4ea']); g.lineWidth = 2; visorPath(g); g.stroke();
    g.strokeStyle = 'rgba(230,240,255,.55)'; g.lineWidth = 1.3; g.beginPath(); g.moveTo(52, 112); g.bezierCurveTo(44, 150, 58, 200, 100, 226); g.stroke();   //타원 곡선을 따라 흐르는 가장자리 광택
    g.strokeStyle = 'rgba(140,220,255,.4)'; g.lineWidth = 1; g.beginPath(); g.moveTo(204, 112); g.bezierCurveTo(212, 150, 200, 196, 164, 224); g.stroke();
    [[86, 106], [170, 106]].forEach(function (p) { g.fillStyle = lin(g, 0, p[1] - 4, 0, p[1] + 5, ['#2a3450', '#080c1a']); g.beginPath(); g.moveTo(p[0] - 14, p[1] - 2); g.lineTo(p[0] + 14, p[1] - 4); g.lineTo(p[0] + 11, p[1] + 4); g.lineTo(p[0] - 11, p[1] + 5); g.closePath(); g.fill(); g.strokeStyle = 'rgba(200,220,255,.45)'; g.lineWidth = .8; g.stroke(); });
    [[42, 122, -1], [214, 122, 1]].forEach(function (p) {
      g.beginPath(); for (var i = 0; i < 6; i++) { var a = i * Math.PI / 3 + Math.PI / 6; g.lineTo(p[0] + Math.cos(a) * 11, p[1] + Math.sin(a) * 11); } g.closePath();
      g.fillStyle = lin(g, 0, p[1] - 11, 0, p[1] + 11, ['#e4ebf6', '#6a768c', '#1c2436']); g.fill(); g.strokeStyle = '#05080f'; g.lineWidth = 1; g.stroke();
      g.fillStyle = '#e0ac3e'; g.beginPath(); g.arc(p[0], p[1], 3, 0, 7); g.fill();
    });
    g.restore();
    return c;
  }
  function animPilotM(g, t, talk) {   //talk: 말하는 중이면 입술이 움직임. 바이저 안쪽 HUD (조준선·글줄) + 거울면 빛 흐름 + 가끔 빛줄기
    g.save(); headXf(g); g.save(); visorPath(g); g.clip();
    //말하는 입: 말하는 동안 입이 벌어졌다 닫혔다 (음절처럼 불규칙하게), 바이저 너머라 어둡게 비침
    var mo = PM.mouth, op = 0;
    if (talk && mo) { op = Math.max(0, Math.sin(t * 17) * .6 + Math.sin(t * 29 + 1.3) * .4); op = op * op * (Math.sin(t * 3.1) > -.7 ? 1 : .2); }
    if (mo && op > .04) { var mw = PM.mouthW || 5.2, mh = .6 + op * 3.2;
      g.fillStyle = 'rgba(28,6,14,.82)'; g.beginPath(); g.ellipse(mo[0], mo[1] + op * .8, mw * (1 - op * .18), mh, 0, 0, 7); g.fill();
      if (op > .25) { g.fillStyle = 'rgba(225,220,230,' + (.22 * op) + ')'; g.fillRect(mo[0] - mw * .55, mo[1] - mh * .2 + op * .8, mw * 1.1, .9); } }   //살짝 보이는 윗니
    g.globalCompositeOperation = 'lighter';
    var o = (t * 16) % 200 + 20;
    var gl = g.createLinearGradient(o - 40, 0, o + 40, 0); gl.addColorStop(0, 'rgba(90,140,255,0)'); gl.addColorStop(.5, 'rgba(90,140,255,.14)'); gl.addColorStop(1, 'rgba(90,140,255,0)'); g.fillStyle = gl; g.fillRect(0, 0, N, N);
    var a = .45 + .2 * Math.sin(t * 4);
    g.strokeStyle = 'rgba(110,240,255,' + a + ')'; g.lineWidth = 1;
    var hx = 160, hy = 150, rs = 9 + Math.sin(t * 2) * 1.5;
    g.beginPath(); g.arc(hx, hy, rs, 0, 7); g.moveTo(hx - rs - 5, hy); g.lineTo(hx - rs + 2, hy); g.moveTo(hx + rs - 2, hy); g.lineTo(hx + rs + 5, hy); g.moveTo(hx, hy - rs - 5); g.lineTo(hx, hy - rs + 2); g.stroke();
    g.fillStyle = 'rgba(110,240,255,' + a * .8 + ')';
    for (var k = 0; k < 4; k++) g.fillRect(70, 150 + k * 6, 10 + 16 * Math.abs(Math.sin(k * 1.9 + Math.floor(t * 2))), 1.5);
    var sw = ((t * .35) % 2.6) - .6;
    if (sw > 0 && sw < 1) { var sx = 40 + sw * 180, bw = (sx - 128) * .35; g.fillStyle = 'rgba(255,255,255,' + (.3 * Math.sin(sw * Math.PI)) + ')'; g.beginPath(); g.moveTo(sx, 86); g.quadraticCurveTo(sx + bw + 8, 160, sx - 6, 240); g.lineTo(sx - 16, 240); g.quadraticCurveTo(sx + bw - 4, 160, sx - 10, 86); g.closePath(); g.fill(); }   //곡면을 따라 휘어진 빛줄기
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
  function genCtl() {   //콜로니 밖 관제 센터 관제원 (임시 그림: 귀엽고 어린 여성, 남·여 조종사 공통) - 나중에 받은 그림으로 바꿀 예정
    var c = cv(), g = c.getContext('2d');
    //뒷머리 (어깨까지 내려오는 긴 머리)
    g.fillStyle = lin(g, 0, 60, 0, 250, ['#2a1a2a', '#140c16']);
    g.beginPath(); g.moveTo(76, 110); g.quadraticCurveTo(70, 40, 128, 40); g.quadraticCurveTo(186, 40, 180, 110); g.quadraticCurveTo(192, 170, 196, 226); g.lineTo(60, 226); g.quadraticCurveTo(64, 170, 76, 110); g.closePath(); g.fill();
    //제복: 작은 어깨 + 흰 깃 + 리본 타이 + 배지
    g.fillStyle = lin(g, 0, 196, 0, N, ['#2c3a46', '#111820']);
    g.beginPath(); g.moveTo(-6, N); g.lineTo(-6, 244); g.quadraticCurveTo(30, 206, 98, 198); g.lineTo(158, 198); g.quadraticCurveTo(226, 206, N + 6, 244); g.lineTo(N + 6, N); g.closePath(); g.fill();
    g.fillStyle = '#dfe6ee'; poly(g, [106, 196, 128, 226, 150, 196, 142, 192, 128, 212, 114, 192]); g.fill();   //셔츠 깃
    g.fillStyle = '#d8405a'; poly(g, [128, 220, 110, 212, 112, 232]); g.fill(); poly(g, [128, 220, 146, 212, 144, 232]); g.fill(); g.beginPath(); g.arc(128, 221, 4, 0, 7); g.fill();   //리본 타이
    g.fillStyle = '#ffd36a'; g.beginPath(); g.arc(196, 236, 6, 0, 7); g.fill(); g.fillStyle = '#2c3a46'; g.beginPath(); g.arc(196, 236, 3, 0, 7); g.fill();   //관제 센터 배지
    g.strokeStyle = 'rgba(255,200,120,.5)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(-6, 244); g.quadraticCurveTo(30, 206, 98, 198); g.stroke();
    //목
    g.fillStyle = '#2a2024'; g.fillRect(114, 166, 28, 32);
    //얼굴 (둥글고 작은 턱, 뒤 모니터 빛에 살짝 어두운 피부)
    g.fillStyle = lin(g, 80, 70, 180, 190, ['#c9a396', '#8a6a64', '#5a4444']);
    g.beginPath(); g.moveTo(86, 110); g.quadraticCurveTo(86, 64, 128, 62); g.quadraticCurveTo(170, 64, 170, 110); g.quadraticCurveTo(170, 150, 146, 166); g.quadraticCurveTo(128, 176, 110, 166); g.quadraticCurveTo(86, 150, 86, 110); g.closePath(); g.fill();
    //볼 홍조
    g.fillStyle = 'rgba(255,120,140,.28)'; g.beginPath(); g.ellipse(102, 140, 10, 6, 0, 0, 7); g.ellipse(154, 140, 10, 6, 0, 0, 7); g.fill();
    //큰 눈 (검은 눈동자 + 금빛 홍채 + 반짝임)
    [[106, 122], [150, 122]].forEach(function (p) {
      g.fillStyle = '#fbf6f4'; g.beginPath(); g.ellipse(p[0], p[1], 12, 11, 0, 0, 7); g.fill();
      g.fillStyle = lin(g, 0, p[1] - 11, 0, p[1] + 11, ['#5a3a20', '#d89a3a']); g.beginPath(); g.ellipse(p[0], p[1] + 1, 8.5, 10, 0, 0, 7); g.fill();
      g.fillStyle = '#1a0e0a'; g.beginPath(); g.ellipse(p[0], p[1] + 2, 4, 5, 0, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.beginPath(); g.arc(p[0] - 3.5, p[1] - 3, 2.8, 0, 7); g.fill(); g.beginPath(); g.arc(p[0] + 3, p[1] + 4, 1.3, 0, 7); g.fill();
      g.strokeStyle = '#1a0e12'; g.lineWidth = 3; g.beginPath(); g.ellipse(p[0], p[1], 12.5, 11.5, 0, Math.PI * 1.05, Math.PI * 1.95); g.stroke();   //윗 속눈썹
    });
    g.strokeStyle = 'rgba(40,20,24,.7)'; g.lineWidth = 2; g.beginPath(); g.moveTo(96, 104); g.quadraticCurveTo(106, 100, 116, 104); g.moveTo(140, 104); g.quadraticCurveTo(150, 100, 160, 104); g.stroke();   //눈썹
    g.strokeStyle = 'rgba(90,50,50,.6)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(128, 138); g.lineTo(126, 144); g.stroke();   //코
    //앞머리 (일자 앞머리 + 옆으로 흐르는 머리)
    g.fillStyle = lin(g, 0, 40, 0, 120, ['#3a2438', '#1c1020']);
    g.beginPath(); g.moveTo(80, 118); g.quadraticCurveTo(74, 46, 128, 44); g.quadraticCurveTo(182, 46, 176, 118);
    g.lineTo(168, 100); g.lineTo(160, 108); g.lineTo(150, 94); g.lineTo(138, 104); g.lineTo(128, 92); g.lineTo(118, 104); g.lineTo(106, 94); g.lineTo(96, 108); g.lineTo(88, 100); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(80, 104); g.quadraticCurveTo(76, 150, 88, 188); g.lineTo(96, 186); g.quadraticCurveTo(86, 150, 90, 110); g.closePath(); g.fill();   //옆머리
    g.beginPath(); g.moveTo(176, 104); g.quadraticCurveTo(180, 150, 168, 188); g.lineTo(160, 186); g.quadraticCurveTo(170, 150, 166, 110); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(200,150,255,.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(94, 62); g.quadraticCurveTo(120, 50, 150, 56); g.stroke();   //머릿결 빛
    g.fillStyle = '#ffd36a'; poly(g, [158, 70, 170, 64, 172, 76]); g.fill();   //머리핀
    //헤드셋: 머리띠 + 이어컵 + 마이크 (마이크 끝 = 입 옆)
    g.strokeStyle = '#2a3036'; g.lineWidth = 6; g.beginPath(); g.ellipse(128, 108, 56, 66, 0, Math.PI * 1.08, Math.PI * 1.92); g.stroke();
    g.strokeStyle = 'rgba(255,220,160,.5)'; g.lineWidth = 1.2; g.beginPath(); g.ellipse(128, 108, 58, 68, 0, Math.PI * 1.2, Math.PI * 1.6); g.stroke();
    g.fillStyle = '#242a30'; g.beginPath(); g.ellipse(76, 124, 12, 18, 0, 0, 7); g.fill(); g.strokeStyle = '#ffd36a'; g.lineWidth = 1.5; g.stroke();
    g.beginPath(); g.ellipse(180, 124, 9, 15, 0, 0, 7); g.fillStyle = '#242a30'; g.fill();
    g.strokeStyle = '#30363c'; g.lineWidth = 3; g.beginPath(); g.moveTo(80, 138); g.quadraticCurveTo(88, 166, 108, 160); g.stroke();
    g.fillStyle = '#30363c'; g.beginPath(); g.ellipse(110, 160, 5, 3.5, 0, 0, 7); g.fill();
    //얼굴 윤곽 빛 (뒤 모니터의 금빛)
    g.strokeStyle = 'rgba(255,210,140,.45)'; g.lineWidth = 2; g.beginPath(); g.moveTo(170, 112); g.quadraticCurveTo(170, 150, 146, 166); g.stroke();
    return c;
  }
  function animCtl(g, t, talk) {   //깜빡임 + 입 (말할 때 입이 움직이고 마이크 불빛 + 목소리 파형)
    var bl = (t % 3.6) < .12;   //가끔 눈 깜빡임
    if (bl) { g.fillStyle = '#b08a80'; [[106, 122], [150, 122]].forEach(function (p) { g.beginPath(); g.ellipse(p[0], p[1], 13, 12, 0, 0, 7); g.fill(); g.strokeStyle = '#1a0e12'; g.lineWidth = 2.5; g.beginPath(); g.moveTo(p[0] - 11, p[1] + 2); g.quadraticCurveTo(p[0], p[1] + 7, p[0] + 11, p[1] + 2); g.stroke(); }); }
    var m = talk ? .25 + .75 * Math.abs(Math.sin(t * 13) * Math.sin(t * 5.3 + 1)) : 0;
    g.fillStyle = '#7a3a44'; g.beginPath(); g.ellipse(128, 156, 6 + m * 1.5, 1.6 + m * 4.5, 0, 0, 7); g.fill();
    if (m > .3) { g.fillStyle = '#d87a8a'; g.beginPath(); g.ellipse(128, 157 + m * 2, 3.5, m * 1.8, 0, 0, 7); g.fill(); }
    if (talk) { g.save(); g.globalCompositeOperation = "lighter"; g.strokeStyle = "rgba(255,210,140,.85)"; g.lineWidth = 1.4; g.beginPath();
      for (var x = 0; x <= 44; x += 2) { var a = Math.abs(Math.sin(t * 14 + x * .5)) * (3 + 5 * Math.abs(Math.sin(t * 5 + x * .13))) * Math.sin(x / 44 * Math.PI); g[x ? "lineTo" : "moveTo"](36 + x, 204 - a); } g.stroke();
      g.strokeStyle = "rgba(255,210,140,.35)"; g.beginPath(); g.moveTo(36, 204); g.lineTo(80, 204); g.stroke(); g.restore(); }
    if (talk || Math.sin(t * 6) > -.2) { g.fillStyle = talk ? "#7aff9a" : "#ff4a3a"; g.fillRect(108, 157, 3, 3); }
  }

  // ----- 관제원 (콜로니 밖 관제 센터, 남·여 조종사 공통): 보내 준 그림 img/face/ctl.png 을 다듬어 씀 -----
  //  고개를 반듯하게(살짝 기운 것을 바로 세움) + 조금 작게 해서 어깨까지 보이게 -> 아래에 군복(관제 장교 제복)을 그려 넣음
  //  그림의 붉은 바탕은 지우고, 마이크는 미래형 헤드셋 마이크로 덮어 그림, 말할 때 입술이 움직임
  var CTL = { cx: 300, cy: 300, rot: .104, s: .29, ox: 128, oy: 90, lips: [309, 369], mic: [[178, 361], [181, 402], [210, 434], [271, 448]] };
  function ctlPt(x, y) { var dx = (x - CTL.cx) * CTL.s, dy = (y - CTL.cy) * CTL.s, c = Math.cos(CTL.rot), s = Math.sin(CTL.rot); return [CTL.ox + dx * c - dy * s, CTL.oy + dx * s + dy * c]; }
  function ctlCut(m) {   //바탕(붉은 빛망울)을 가장자리에서부터 지우고, 그림 아래 끝은 부드럽게 사라지게
    var w = m.naturalWidth || m.width, h = m.naturalHeight || m.height, c = document.createElement('canvas'); c.width = w; c.height = h; var g = c.getContext('2d'); g.drawImage(m, 0, 0);
    try {
      var id = g.getImageData(0, 0, w, h), D = id.data, n = w * h, bg = new Uint8Array(n), q = new Int32Array(n), qh = 0, qt = 0;
      function like(i) { var r = D[i * 4], gg = D[i * 4 + 1], b = D[i * 4 + 2]; var l = (r + gg + b) / 3; return D[i * 4 + 3] < 40 || (r - gg > 38 && r - b > 26 && r > 70) || (l < 110 && b < gg - 5 && r > 45); }   //붉은 빛망울 + 어두운 갈색 빛망울 (머리카락은 살짝 보랏빛이라 남음)
      function push(i) { if (!bg[i] && like(i)) { bg[i] = 1; q[qt++] = i; } }
      for (var x = 0; x < w; x++) { push(x); push((h - 1) * w + x); } for (var y = 0; y < h; y++) { push(y * w); push(y * w + w - 1); }
      while (qh < qt) { var p = q[qh++], px = p % w; if (px > 0) push(p - 1); if (px < w - 1) push(p + 1); if (p >= w) push(p - w); if (p < n - w) push(p + w); }
      var A = new Float32Array(n); for (var i = 0; i < n; i++) A[i] = bg[i] ? 0 : 1;
      for (var pass = 0; pass < 3; pass++) { var B = new Float32Array(n); for (var y2 = 1; y2 < h - 1; y2++) for (var x2 = 1; x2 < w - 1; x2++) { var j = y2 * w + x2; B[j] = (A[j] * 4 + A[j - 1] + A[j + 1] + A[j - w] + A[j + w]) / 8; } A = B; }
      var sr = 0, sg = 0, sb = 0, sn = 0; for (var y4 = 478; y4 < 496; y4++) for (var x4 = 370; x4 < 408; x4++) { var o4 = (y4 * w + x4) * 4; sr += D[o4]; sg += D[o4 + 1]; sb += D[o4 + 2]; sn++; } CTL.skin = [sr / sn, sg / sn, sb / sn];   //목에 쓸 피부색 (그림 속 목)
      var jk = document.createElement('canvas'); jk.width = w; jk.height = h; var jg = jk.getContext('2d'); jg.fillStyle = '#fff'; jg.beginPath(); jg.moveTo(196, 352); jg.quadraticCurveTo(222, 430, 268, 470); jg.quadraticCurveTo(322, 496, 374, 472); jg.quadraticCurveTo(434, 428, 458, 352); jg.lineTo(470, h); jg.lineTo(190, h); jg.closePath(); jg.fill();
      var JD = jg.getImageData(0, 0, w, h).data, J = new Float32Array(n); for (var i5 = 0; i5 < n; i5++) J[i5] = JD[i5 * 4 + 3] / 255;
      for (var pass3 = 0; pass3 < 4; pass3++) { var B5 = new Float32Array(n); for (var y5 = 1; y5 < h - 1; y5++) for (var x5 = 1; x5 < w - 1; x5++) { var j5 = y5 * w + x5; B5[j5] = (J[j5] * 4 + J[j5 - 1] + J[j5 + 1] + J[j5 - w] + J[j5 + w]) / 8; } J = B5; }
      var fr = 0, fg = 0, fb = 0, fn = 0; for (var y6 = 400; y6 < 430; y6++) for (var x6 = 300; x6 < 360; x6++) { var o6 = (y6 * w + x6) * 4; fr += D[o6]; fg += D[o6 + 1]; fb += D[o6 + 2]; fn++; } CTL.face = [fr / fn, fg / fn, fb / fn];   //목에 쓸 얼굴 피부색 (턱 근처의 밝은 곳)
      for (var i9 = 0; i9 < n; i9++) { var x9 = i9 % w, y9 = (i9 - x9) / w; var bx9 = y9 < 170 ? 512 : y9 < 260 ? 522 : y9 < 330 ? 532 : 556; if (x9 > bx9 - 8) D[i9 * 4 + 3] = Math.round(D[i9 * 4 + 3] * Math.max(0, (bx9 - x9) / 8));   //오른쪽 머리 바깥의 바탕 조각 지움
        if (x9 < 160 && y9 > 462) { var o9 = i9 * 4, l9 = (D[o9] + D[o9 + 1] + D[o9 + 2]) / 3; D[o9 + 3] = Math.round(D[o9 + 3] * Math.max(0, Math.min(1, (74 - l9) / 22))); } }   //그림 왼쪽 아래 머리카락 사이로 보이던 바탕(분홍빛 물건) 지움
      var HM = new Float32Array(n); for (var i8 = 0; i8 < n; i8++) { var o8 = i8 * 4, r8 = D[o8], g8 = D[o8 + 1], b8 = D[o8 + 2], l8 = (r8 + g8 + b8) / 3; HM[i8] = (r8 - b8 > 14 && l8 > 110) ? 0 : 1; }   //머리카락 자리 (피부·입술이 아닌 곳)
      for (var p8 = 0; p8 < 3; p8++) { var B8 = new Float32Array(n); for (var y8 = 1; y8 < h - 1; y8++) for (var x8 = 1; x8 < w - 1; x8++) { var j8 = y8 * w + x8; B8[j8] = (HM[j8] * 4 + HM[j8 - 1] + HM[j8 + 1] + HM[j8 - w] + HM[j8 + w]) / 8; } HM = B8; }   //부드럽게 (얼룩지지 않게)
      for (var q8 = 0; q8 < n; q8++) { var hw = HM[q8]; if (hw > .02) { var o9b = q8 * 4; D[o9b] = Math.min(255, D[o9b] + 16 * hw); D[o9b + 1] = Math.max(0, D[o9b + 1] - 2 * hw); D[o9b + 2] = Math.max(0, D[o9b + 2] - 3 * hw); } }   //머리카락 전체를 고르게 살짝 붉게 (밝은 윤기는 그대로)
      for (var i7 = 0; i7 < n; i7++) { if (J[i7] > 0) { var o7 = i7 * 4, l7 = (D[o7] + D[o7 + 1] + D[o7 + 2]) / 3, sk7 = Math.max(0, Math.min(1, (l7 - 95) / 50)); D[o7 + 3] = Math.round(D[o7 + 3] * (1 - J[i7] * sk7)); } }   //턱선 아래 피부만 지움
      for (var i2 = 0; i2 < n; i2++) { D[i2 * 4 + 3] = Math.round(D[i2 * 4 + 3] * Math.max(0, Math.min(1, (A[i2] - .35) * 2)) * Math.max(0, Math.min(1, (h - 2 - Math.floor(i2 / w)) / 22))); }   //그림 아래 끝은 부드럽게 사라짐
      g.putImageData(id, 0, 0);
    } catch (e) {}
    return c;
  }
  function ctlUniform(g) {   //군복: 국방색 관제 장교 제복 - 가는 어깨선의 여성용 재킷 (주름·명암) + 그림 속 목 굵기에 맞춘 목
    var sk = CTL.skin || [236, 220, 214], SK = function (k, a) { return 'rgba(' + Math.round(sk[0] * k) + ',' + Math.round(sk[1] * k) + ',' + Math.round(sk[2] * k) + ',' + (a == null ? 1 : a) + ')'; };
    function mir(fn) { fn(); g.save(); g.translate(270, 0); g.scale(-1, 1); fn(); g.restore(); }   //가운데(x=135) 기준 좌우 대칭
    g.save(); g.translate(0, -10);   //목이 길지 않게 깃을 턱 가까이로
    //몸판: 가늘고 둥글게 떨어지는 어깨 (팔은 양옆으로 내려감)
    function body() { g.beginPath(); g.moveTo(112, 174); g.bezierCurveTo(96, 180, 70, 183, 52, 191); g.bezierCurveTo(34, 198, 27, 214, 26, 238); g.lineTo(22, N + 24); g.lineTo(248, N + 24); g.lineTo(244, 238); g.bezierCurveTo(243, 214, 236, 198, 218, 191); g.bezierCurveTo(200, 183, 174, 180, 158, 174); g.closePath(); }
    g.fillStyle = 'rgba(0,0,0,.35)'; g.save(); g.translate(0, 3); body(); g.fill(); g.restore();   //몸이 뒤 배경에 드리운 그림자
    body(); g.fillStyle = lin(g, 0, 174, 0, N, ['#56653f', '#3c4a2a', '#262f1b']); g.fill();
    g.save(); body(); g.clip();
    g.strokeStyle = 'rgba(255,255,255,.028)'; g.lineWidth = 1; for (var d = -80; d < 300; d += 3) { g.beginPath(); g.moveTo(d, 256); g.lineTo(d + 70, 170); g.stroke(); }   //천의 결
    mir(function () { var rg = g.createRadialGradient(50, 202, 2, 50, 202, 30); rg.addColorStop(0, 'rgba(185,205,135,.32)'); rg.addColorStop(1, 'rgba(185,205,135,0)'); g.fillStyle = rg; g.fillRect(10, 170, 90, 80); });   //둥근 어깨 윗빛
    var cg = g.createRadialGradient(135, 226, 4, 135, 226, 60); cg.addColorStop(0, 'rgba(180,200,130,.12)'); cg.addColorStop(1, 'rgba(180,200,130,0)'); g.fillStyle = cg; g.fillRect(60, 180, 150, 90);   //가슴 가운데 은은한 빛
    var sd = g.createLinearGradient(22, 0, 248, 0); sd.addColorStop(0, 'rgba(6,10,4,.65)'); sd.addColorStop(.12, 'rgba(6,10,4,.1)'); sd.addColorStop(.2, 'rgba(6,10,4,0)'); sd.addColorStop(.8, 'rgba(6,10,4,0)'); sd.addColorStop(.88, 'rgba(6,10,4,.1)'); sd.addColorStop(1, 'rgba(6,10,4,.65)'); g.fillStyle = sd; g.fillRect(0, 170, 270, 100);   //팔 바깥 그늘
    g.fillStyle = lin(g, 0, 236, 0, N, ['rgba(6,10,4,0)', 'rgba(6,10,4,.35)']); g.fillRect(0, 236, 270, 30);   //아래로 갈수록 어둡게
    //주름: 팔과 몸통 사이 골, 겨드랑이에서 가슴으로 당겨지는 주름, 어깨 위 잔주름, 가슴 다트, 라펠 아래 처진 주름
    function fold(p, w) { g.lineCap = 'round'; g.strokeStyle = 'rgba(8,12,5,.55)'; g.lineWidth = w; g.beginPath(); g.moveTo(p[0], p[1]); g.bezierCurveTo(p[2], p[3], p[4], p[5], p[6], p[7]); g.stroke();
      g.strokeStyle = 'rgba(200,215,160,.17)'; g.lineWidth = w * .55; g.beginPath(); g.moveTo(p[0] + 1.5, p[1] - 1.1); g.bezierCurveTo(p[2] + 1.5, p[3] - 1.1, p[4] + 1.5, p[5] - 1.1, p[6] + 1.5, p[7] - 1.1); g.stroke(); }
    mir(function () {
      fold([46, 204, 42, 222, 43, 242, 45, 262], 1.6);   //팔·몸통 사이
      fold([48, 236, 60, 229, 72, 228, 86, 231], 2.2); fold([50, 250, 62, 243, 76, 242, 90, 245], 1.8); fold([54, 262, 66, 257, 78, 256, 92, 258], 1.4);   //겨드랑이 당김 주름
      fold([62, 189, 72, 193, 84, 194, 96, 191], 1.1); fold([40, 210, 34, 220, 31, 230, 30, 240], 1.2);   //어깨 위 잔주름, 소매 주름
      fold([92, 232, 94, 242, 96, 250, 97, 262], 1.3);   //가슴 다트
      fold([104, 222, 102, 232, 104, 242, 108, 252], 1.2);   //라펠 아래
    });
    g.restore();
    //셔츠 깃 + 가는 넥타이
    //셔츠 깃: 목을 감싸며 위로 선 깃 (양옆이 목 옆으로 올라가고, 앞은 V 로 모임)
    mir(function () {
      g.fillStyle = 'rgba(70,45,40,.28)'; g.beginPath(); g.moveTo(109, 146); g.quadraticCurveTo(120, 149, 128, 158); g.lineTo(126, 163); g.quadraticCurveTo(118, 155, 109, 152); g.closePath(); g.fill();   //깃이 목에 드리운 그늘
      g.beginPath(); g.moveTo(96, 186); g.lineTo(107, 147); g.quadraticCurveTo(119, 149, 128, 158); g.quadraticCurveTo(132, 180, 135, 205); g.lineTo(131, 207); g.quadraticCurveTo(114, 198, 96, 186); g.closePath();
      g.fillStyle = lin(g, 98, 147, 132, 205, ['#e6dfc6', '#cfc7aa', '#aaa388']); g.fill();
      g.strokeStyle = 'rgba(60,50,30,.55)'; g.lineWidth = .8; g.stroke();
      g.strokeStyle = 'rgba(255,255,240,.55)'; g.lineWidth = .8; g.beginPath(); g.moveTo(107.5, 148); g.quadraticCurveTo(119, 150, 127.5, 158.5); g.stroke();   //깃 윗선 빛
      g.strokeStyle = 'rgba(60,50,30,.3)'; g.lineWidth = .6; g.beginPath(); g.moveTo(104, 176); g.quadraticCurveTo(118, 186, 131, 200); g.stroke();   //깃 접힌 선
    });
    g.fillStyle = lin(g, 0, 196, 0, N, ['#283119', '#151b0e']); poly(g, [132, 199, 138, 199, 141, 236, 135, N + 6, 129, 236]); g.fill();
    g.fillStyle = '#313b24'; poly(g, [131, 192, 139, 192, 138, 200, 132, 200]); g.fill();
    g.strokeStyle = 'rgba(200,210,160,.2)'; g.lineWidth = .8; g.beginPath(); g.moveTo(134.5, 203); g.lineTo(135.5, 236); g.stroke();
    function star(x, y, r) { g.beginPath(); for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r; g[i ? 'lineTo' : 'moveTo'](x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fill(); }
    mir(function () {
      //라펠 (좁은 노치 라펠): 그림자 + 가장자리 빛 + 깃 계급장
      g.fillStyle = 'rgba(6,10,4,.5)'; poly(g, [115, 176, 137, 222, 129, 240, 98, 206, 100, 198]); g.fill();
      g.fillStyle = lin(g, 96, 176, 132, 236, ['#52603b', '#3b4729', '#2c361f']); poly(g, [113, 174, 136, 218, 128, 236, 96, 202, 100, 195, 108, 196]); g.fill();
      g.strokeStyle = 'rgba(205,220,165,.38)'; g.lineWidth = .8; g.beginPath(); g.moveTo(113, 174); g.lineTo(136, 218); g.stroke();
      g.strokeStyle = 'rgba(6,10,4,.6)'; g.beginPath(); g.moveTo(100, 195); g.lineTo(108, 196); g.lineTo(104, 189); g.stroke();
      g.fillStyle = '#e6c25a'; star(108, 205, 2.3);
      //견장: 어깨 기울기를 따라 (짧고 가는 판, 안쪽 끝 단추)
      g.save(); g.translate(70, 186); g.rotate(-.3);
      g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(-13, -1.5, 27, 6);
      g.fillStyle = lin(g, 0, -3.5, 0, 3.5, ['#36411f', '#1e2512']); g.beginPath(); g.moveTo(-13, -3.5); g.lineTo(10, -3.5); g.quadraticCurveTo(15, 0, 10, 3.5); g.lineTo(-13, 3.5); g.closePath(); g.fill();
      g.strokeStyle = '#c9a548'; g.lineWidth = .7; g.stroke();
      g.fillStyle = '#e0bd56'; for (var k = 0; k < 3; k++) g.fillRect(-9 + k * 4, -2.2, 1.5, 4.4);
      g.fillStyle = '#f2dc96'; g.beginPath(); g.arc(10, 0, 1.4, 0, 7); g.fill();
      g.restore();
      //가슴 주머니 덮개
      g.strokeStyle = 'rgba(6,10,4,.55)'; g.lineWidth = .9; g.beginPath(); g.moveTo(74, 226); g.lineTo(96, 226); g.lineTo(94, 231); g.lineTo(85, 233); g.lineTo(76, 231); g.closePath(); g.stroke();
      g.fillStyle = '#c9a548'; g.beginPath(); g.arc(85, 230.5, 1.1, 0, 7); g.fill();
    });
    var rib = ['#a82c2c', '#2a52a0', '#d8b848', '#2f7a44', '#b8b8c0', '#6a2a7a'];
    for (var r = 0; r < 2; r++) for (var c2 = 0; c2 < 3; c2++) { g.fillStyle = rib[r * 3 + c2]; g.fillRect(176 + c2 * 5.2, 215 + r * 3.6, 4.9, 3); }
    g.fillStyle = 'rgba(0,0,0,.3)'; g.fillRect(176, 222.4, 15.6, .9);
    g.fillStyle = '#1a2012'; g.fillRect(74, 217, 22, 5); g.fillStyle = 'rgba(230,220,170,.8)'; g.fillRect(77, 219, 16, 1);
    g.restore();
  }
  function ctlHairPts() { return { L0: ctlPt(0, 520), L1: ctlPt(215, 520), R0: ctlPt(400, 520), R1: ctlPt(567, 520) }; }
  function ctlHairBack(g) {   //그림 아래로 이어지는 긴 뒷머리: 목 뒤·어깨 뒤로 넘어감 (가는 머리결을 겹쳐 그림, 끝은 군복 어깨에 가려짐)
    var P = ctlHairPts(), top = Math.min(P.L0[1], P.R1[1]) - 22;
    function shape() { g.beginPath(); g.moveTo(P.L0[0] + 2, P.L0[1] - 22); g.lineTo(P.R1[0] - 2, P.R1[1] - 22); g.bezierCurveTo(P.R1[0] + 8, P.R1[1] + 6, P.R1[0] + 18, 184, 232, 206); g.lineTo(36, 206); g.bezierCurveTo(34, 184, P.L0[0] - 6, P.L0[1] + 4, P.L0[0] + 2, P.L0[1] - 22); g.closePath(); }
    shape(); g.fillStyle = lin(g, 0, top, 0, 206, ['#241418', '#180d11', '#0b0608']); g.fill();
    g.save(); shape(); g.clip(); g.lineCap = 'round';
    var seed = 7; function rnd() { seed = (seed * 9301 + 49297) % 233280; return seed / 233280; }
    for (var i = 0; i < 70; i++) {   //머리결: 위에서 아래로 살짝 휘며 흘러내림 (바깥쪽은 바깥으로 조금 퍼짐)
      var x = 30 + rnd() * 210, sp = (x - 135) / 100, y0 = top + rnd() * 10, len = 50 + rnd() * 40, l = 40 + rnd() * 70;
      g.strokeStyle = 'rgba(' + Math.round(l * 1.08 + 6) + ',' + Math.round(l * .8) + ',' + Math.round(l * .82) + ',' + (.08 + rnd() * .12) + ')'; g.lineWidth = .8 + rnd() * 1.4;
      g.beginPath(); g.moveTo(x, y0); g.bezierCurveTo(x + sp * 4, y0 + len * .35, x + sp * 9 + (rnd() - .5) * 4, y0 + len * .7, x + sp * 12, y0 + len); g.stroke();
    }
    var sh = g.createLinearGradient(0, 160, 0, 206); sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,0,.55)'); g.fillStyle = sh; g.fillRect(0, 160, 270, 50);   //어깨 뒤로 들어가며 어두워짐
    g.restore();
  }
  function ctlMic(g, glow) {   //미래형 헤드셋 마이크: 귀 아래 날렵한 이어피스 + 가는 금속 암 + 입가의 길쭉한 마이크 (푸른 빛줄)
    var P = CTL.mic.map(function (p) { return ctlPt(p[0], p[1]); }), a = P[0], e = P[3];
    var d = Math.atan2(e[1] - P[2][1], e[0] - P[2][0]);
    g.save(); g.lineCap = 'round'; var Z = CTL.s / .33;
    g.strokeStyle = '#1a1e26'; g.lineWidth = 3.4 * Z; g.beginPath(); g.moveTo(a[0], a[1]); g.bezierCurveTo(P[1][0], P[1][1], P[2][0], P[2][1], e[0] - Math.cos(d) * 8, e[1] - Math.sin(d) * 8); g.stroke();
    g.strokeStyle = '#8c98ac'; g.lineWidth = 1.3; g.stroke();
    g.strokeStyle = 'rgba(90,220,255,' + (.55 + glow * .45) + ')'; g.lineWidth = .8; g.beginPath(); g.moveTo(a[0] + .8, a[1] + 2); g.bezierCurveTo(P[1][0] + .8, P[1][1], P[2][0], P[2][1] - .8, e[0] - Math.cos(d) * 9, e[1] - Math.sin(d) * 9 - .8); g.stroke();
    //이어피스 (귀 아래 작은 각진 모듈)
    g.translate(a[0], a[1]); g.rotate(-.5); g.scale(Z, Z);
    g.fillStyle = lin(g, 0, -8, 0, 8, ['#4a5262', '#1a1e26']); g.beginPath(); g.moveTo(-6, -9); g.lineTo(5, -9); g.lineTo(7, 0); g.lineTo(5, 9); g.lineTo(-6, 9); g.lineTo(-8, 0); g.closePath(); g.fill();
    g.strokeStyle = '#9aa6ba'; g.lineWidth = .8; g.stroke();
    g.fillStyle = 'rgba(90,220,255,' + (.6 + glow * .4) + ')'; g.fillRect(-4.5, -1, 9, 2);
    g.restore();
    //마이크 끝 (예전 둥근 마이크를 덮는 길쭉한 캡슐 + 빛나는 틈)
    g.save(); g.translate(e[0], e[1]); g.rotate(d); g.scale(Z * .92, Z * .92);
    g.fillStyle = lin(g, 0, -8, 0, 8, ['#5a6476', '#20252e', '#0e1116']); g.beginPath(); g.moveTo(-12, -6); g.lineTo(8, -8); g.quadraticCurveTo(14, 0, 8, 8); g.lineTo(-12, 6); g.quadraticCurveTo(-15, 0, -12, -6); g.closePath(); g.fill();
    g.strokeStyle = '#a8b4c8'; g.lineWidth = .8; g.stroke();
    if (glow > 0) { g.globalCompositeOperation = 'lighter'; var rg = g.createRadialGradient(6, 0, 0, 6, 0, 10); rg.addColorStop(0, 'rgba(90,220,255,' + (.5 * glow) + ')'); rg.addColorStop(1, 'rgba(90,220,255,0)'); g.fillStyle = rg; g.fillRect(-6, -12, 24, 24); g.globalCompositeOperation = 'source-over'; }
    g.fillStyle = 'rgba(110,230,255,' + (.7 + glow * .3) + ')'; g.fillRect(-2, -1.2, 10, 2.4);
    g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(-10, -4.5, 14, .9);
    g.restore();
  }
  function ctlNeck(g) {   //목: 턱선 아래의 그림 속 목(회색 그늘)은 지우고, 얼굴 피부색으로 새로 그림 (턱 밑 부드러운 그늘 + 양옆 음영) -> 깃 속으로 들어감
    var sk = CTL.face || [234, 214, 203], SK = function (k, a) { return 'rgba(' + Math.round(Math.min(255, sk[0] * k)) + ',' + Math.round(Math.min(255, sk[1] * k)) + ',' + Math.round(Math.min(255, sk[2] * k)) + ',' + (a == null ? 1 : a) + ')'; };
    g.save(); g.translate(CTL.ox, CTL.oy); g.rotate(CTL.rot); g.scale(CTL.s, CTL.s); g.translate(-CTL.cx, -CTL.cy);
    function neck() { g.beginPath(); g.moveTo(272, 400); g.lineTo(424, 400); g.bezierCurveTo(422, 520, 430, 590, 456, 650); g.lineTo(244, 650); g.bezierCurveTo(270, 590, 274, 520, 272, 400); g.closePath(); }
    neck(); g.fillStyle = lin(g, 0, 440, 0, 650, [SK(.97), SK(.985), SK(.96)]); g.fill();
    g.save(); neck(); g.clip();
    var sd = g.createLinearGradient(244, 0, 456, 0); sd.addColorStop(0, SK(.78, .9)); sd.addColorStop(.22, SK(.9, .25)); sd.addColorStop(.5, SK(.9, 0)); sd.addColorStop(.85, SK(.9, .12)); sd.addColorStop(1, SK(.8, .7)); g.fillStyle = sd; g.fillRect(230, 400, 240, 260);   //양옆 음영 (빛은 오른쪽 위에서)
    var jw = g.createLinearGradient(0, 455, 0, 520); jw.addColorStop(0, SK(.8, .75)); jw.addColorStop(1, SK(.8, 0)); g.fillStyle = jw; g.fillRect(230, 400, 240, 125);   //턱 밑 그늘
    g.restore(); g.restore();
  }
  function rawCtl(m) {
    var c = cv(), g = c.getContext('2d'), src = ctlCut(m);
    var hs = document.createElement('canvas'); hs.width = Math.round(src.width / 2); hs.height = Math.round(src.height / 2); var hg = hs.getContext('2d'); hg.imageSmoothingQuality = 'high'; hg.drawImage(src, 0, 0, hs.width, hs.height);   //(머리결이 줄무늬처럼 깨지던 문제) 반으로 먼저 줄인 뒤 그림
    g.imageSmoothingQuality = 'high';
    ctlHairBack(g); ctlNeck(g);
    g.save(); g.translate(CTL.ox, CTL.oy); g.rotate(CTL.rot); g.scale(CTL.s, CTL.s); g.translate(-CTL.cx, -CTL.cy);
    g.fillStyle = '#25131a'; g.beginPath(); g.moveTo(168, 120); g.bezierCurveTo(176, 10, 250, -34, 300, -34); g.bezierCurveTo(352, -34, 432, 8, 456, 120); g.closePath(); g.fill();   //정수리 (그림 위 끝이 잘린 곳을 둥글게 이어 줌)
    g.drawImage(hs, 0, 0, src.width, src.height); g.restore();
    ctlUniform(g);   //군복은 그림 위에: 긴 머리가 어깨 뒤로 넘어가고, 깃이 머리카락에 가려 잘리지 않음
    ctlMic(g, 0);
    return c;
  }
  function animCtlImg(g, t, talk) {   //말할 때: 입술이 벌어졌다 닫혔다 + 마이크 빛
    var m = 0;
    if (talk) { m = Math.max(0, Math.sin(t * 16) * .6 + Math.sin(t * 27 + 1.3) * .4); m = m * m * (Math.sin(t * 3.1) > -.7 ? 1 : .2); }
    var L = ctlPt(CTL.lips[0], CTL.lips[1]);
    if (m > .04) {
      g.save(); g.translate(L[0], L[1]); g.rotate(CTL.rot); g.scale(CTL.s / .33, CTL.s / .33);
      g.fillStyle = 'rgba(206,140,144,.95)'; g.beginPath(); g.ellipse(0, 1.6 + m * 1.6, 8.5, 2.6 + m * .6, 0, 0, Math.PI); g.fill();   //내려온 아랫입술
      g.fillStyle = 'rgba(70,22,30,.92)'; g.beginPath(); g.ellipse(0, .6 + m * .9, 6.2 - m * .6, .5 + m * 2.2, 0, 0, 7); g.fill();   //벌어진 입 안
      if (m > .3) { g.fillStyle = 'rgba(245,238,236,' + (.75 * m) + ')'; g.fillRect(-3.6, -.2 + m * .4, 7.2, .9); }   //살짝 보이는 윗니
      g.restore();
    }
    if (talk) ctlMic(g, .5 + .5 * Math.abs(Math.sin(t * 9)));
  }

  // ----- 오퍼레이터 로봇 (남·여 같은 구조): 검은 각진 장갑 머리 + 은빛 받침에 박힌 초록 보석 + 길게 뻗은 칼날 + 칼날 귀 발광 패널 -----
  //  귀 발광 패널 3칸 = 이퀄라이저 (말할 때 머리 쪽부터 켜지며 출렁임). 남성 = 붉은 불빛·붉은 볏, 여성 = 푸른 불빛·푸른 볏
  var BOT_M = { hx: 1, slim: 0, tint: '120,20,24', lamp: '255,40,40', hot: '255,210,200', crest: ['#ff8a70', '#c01a20'], gem: '90,255,60' };
  var BOT_F = { hx: .92, slim: 1, tint: '30,70,170', lamp: '40,140,255', hot: '210,235,255', crest: ['#9ae8ff', '#1a6ad0'], gem: '90,255,60' };
  var HEADP = [128, 46, 160, 58, 184, 90, 190, 130, 170, 170, 128, 192, 86, 170, 66, 130, 72, 90, 96, 58];
  var GEM = { x: 128, y: 132, r: 22 }, GEM2 = { x: 128, y: 80, r: 6.5 };
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r); g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h); g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r); g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath(); }
  function domePath(g) { poly(g, HEADP); }
  function quad(g, q) { g.beginPath(); g.moveTo(q[0][0], q[0][1]); for (var i = 1; i < q.length; i++) g.lineTo(q[i][0], q[i][1]); g.closePath(); }
  function lerpP(a, b, u) { return [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u]; }
  function earOf(S, s) {   //칼날 귀: 바깥 위로 뻗어 끝이 뾰족한 판 + 안쪽 발광창
    var sl = S.slim, X = function (x) { return 128 + s * x; };
    var F = [[X(44), sl ? 100 : 96], [X(sl ? 112 : 116), sl ? 74 : 68], [X(sl ? 126 : 130), sl ? 72 : 66], [X(sl ? 114 : 118), sl ? 90 : 88], [X(44), sl ? 138 : 142]];
    var W = [[X(58), sl ? 104 : 101], [X(sl ? 106 : 110), sl ? 82 : 77], [X(sl ? 106 : 110), sl ? 90 : 88], [X(58), sl ? 130 : 133]];
    return { F: F, W: W };
  }
  function segQuad(W, i, n) { var g0 = .04, u0 = i / n + g0, u1 = (i + 1) / n - g0; return [lerpP(W[0], W[1], u0), lerpP(W[0], W[1], u1), lerpP(W[3], W[2], u1), lerpP(W[3], W[2], u0)]; }
  function gemMount(g, G, n, r1, r2) {   //은빛 꽃잎꼴 받침 (뾰족뾰족한 크롬)
    var p = []; for (var i = 0; i < n * 2; i++) { var a = -Math.PI / 2 + i * Math.PI / n, r = i % 2 ? r2 : r1; p.push(G.x + Math.cos(a) * r, G.y + Math.sin(a) * r); }
    poly(g, p); var cg = g.createLinearGradient(G.x - r1, G.y - r1, G.x + r1, G.y + r1); cg.addColorStop(0, '#ffffff'); cg.addColorStop(.3, '#8a909c'); cg.addColorStop(.55, '#f0f2f6'); cg.addColorStop(.8, '#5a5e68'); cg.addColorStop(1, '#1a1c22'); g.fillStyle = cg; g.fill(); g.strokeStyle = '#050608'; g.lineWidth = 1; g.stroke();
    for (var k = 0; k < n * 2; k++) { var a2 = -Math.PI / 2 + k * Math.PI / n, rr2 = k % 2 ? r2 : r1; g.strokeStyle = k % 2 ? 'rgba(255,255,255,.35)' : 'rgba(0,0,0,.35)'; g.beginPath(); g.moveTo(G.x + Math.cos(a2) * G.r * 1.05, G.y + Math.sin(a2) * G.r * 1.05); g.lineTo(G.x + Math.cos(a2) * rr2, G.y + Math.sin(a2) * rr2); g.stroke(); }
  }
  function gemBody(g, G, col) {   //초록 보석: 깊은 빛 + 깎은 면 + 반사
    var gg = g.createRadialGradient(G.x - G.r * .3, G.y - G.r * .35, 1, G.x, G.y, G.r); gg.addColorStop(0, 'rgba(' + col + ',1)'); gg.addColorStop(.5, 'rgba(30,120,20,1)'); gg.addColorStop(1, '#041a04'); g.fillStyle = gg; g.beginPath(); g.arc(G.x, G.y, G.r, 0, 7); g.fill();
    g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = .8; for (var i = 0; i < 6; i++) { var a = i * Math.PI / 3; g.beginPath(); g.moveTo(G.x + Math.cos(a) * G.r * .45, G.y + Math.sin(a) * G.r * .45); g.lineTo(G.x + Math.cos(a) * G.r, G.y + Math.sin(a) * G.r); g.stroke(); }
    g.strokeStyle = 'rgba(200,255,180,.35)'; g.beginPath(); for (var j = 0; j <= 6; j++) { var b = j * Math.PI / 3; g[j ? 'lineTo' : 'moveTo'](G.x + Math.cos(b) * G.r * .45, G.y + Math.sin(b) * G.r * .45); } g.stroke();
    g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.ellipse(G.x - G.r * .35, G.y - G.r * .4, G.r * .3, G.r * .14, -.6, 0, 7); g.fill();
  }
  function blade(g, pts, lit) {   //검은 광택 칼날 (한쪽 모서리 빛)
    poly(g, pts); g.fillStyle = lin(g, pts[0], pts[1], pts[2], pts[3], ['#2a2c34', '#0a0b0f', '#020204']); g.fill(); g.strokeStyle = '#000'; g.lineWidth = 1; g.stroke();
    g.strokeStyle = 'rgba(255,255,255,' + lit + ')'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(pts[0], pts[1]); g.lineTo(pts[2], pts[3]); g.stroke();
  }
  function genBot(S) {
    var c = cv(), g = c.getContext('2d'), sl = S.slim;
    //뒤쪽 긴 칼날 (아래로 뻗은 것 + 어깨 장갑)
    [-1, 1].forEach(function (s) {
      var X = function (x) { return 128 + s * x; };
      blade(g, [X(40), 150, X(sl ? 128 : 136), sl ? 214 : 220, X(sl ? 118 : 124), sl ? 222 : 228, X(34), 172], .45);
    });
    //어깨·가슴 장갑: 검은 각진 판
    var sw = sl ? 100 : 116;
    poly(g, [128 - sw, N, 128 - sw + 20, 214, 92, 196, 164, 196, 128 + sw - 20, 214, 128 + sw, N]); g.fillStyle = lin(g, 0, 196, 0, N, ['#24262e', '#07080b']); g.fill();
    g.strokeStyle = 'rgba(' + S.tint + ',.9)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(128 - sw + 20, 214); g.lineTo(92, 196); g.lineTo(164, 196); g.lineTo(128 + sw - 20, 214); g.stroke();
    [-1, 1].forEach(function (s) { poly(g, [128 + s * 10, 206, 128 + s * 60, 214, 128 + s * 70, N, 128 + s * 14, N]); g.fillStyle = s < 0 ? 'rgba(255,255,255,.06)' : 'rgba(0,0,0,.25)'; g.fill(); });
    poly(g, [112, 196, 144, 196, 138, 226, 118, 226]); g.fillStyle = lin(g, 0, 196, 0, 226, ['#6a6e7a', '#1a1c22']); g.fill();   //목
    //칼날 귀 (머리 뒤로)
    [-1, 1].forEach(function (s) {
      var E = earOf(S, s);
      quad(g, E.F); g.fillStyle = lin(g, 0, E.F[1][1], 0, E.F[4][1], ['#3a3c46', '#0c0d12', '#020203']); g.fill(); g.strokeStyle = '#000'; g.lineWidth = 1.4; g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(E.F[0][0], E.F[0][1]); g.lineTo(E.F[1][0], E.F[1][1]); g.lineTo(E.F[2][0], E.F[2][1]); g.stroke();
      g.strokeStyle = 'rgba(' + S.tint + ',.9)'; g.lineWidth = 1; g.beginPath(); g.moveTo(E.F[3][0], E.F[3][1]); g.lineTo(E.F[4][0], E.F[4][1]); g.stroke();
      //발광창: 크롬 테 + 어두운 바탕 + 꺼진 패널
      quad(g, E.W); g.strokeStyle = '#c8ccd6'; g.lineWidth = 3; g.stroke(); g.fillStyle = '#080304'; g.fill();
      for (var i = 0; i < 3; i++) { quad(g, segQuad(E.W, i, 3)); g.fillStyle = 'rgba(' + S.lamp + ',.2)'; g.fill(); }
    });
    //머리: 검은 각진 장갑 (면마다 명암이 다름)
    g.save(); g.translate(128, 0); g.scale(S.hx, 1); g.translate(-128, 0);
    domePath(g); g.fillStyle = '#0a0b0f'; g.fill();
    var cx = 128, cy = 118, n = HEADP.length / 2, shade = [.2, .12, .05, .02, .03, .05, .03, .02, .08, .16];
    for (var k = 0; k < n; k++) { var a = k, b = (k + 1) % n; g.beginPath(); g.moveTo(cx, cy); g.lineTo(HEADP[a * 2], HEADP[a * 2 + 1]); g.lineTo(HEADP[b * 2], HEADP[b * 2 + 1]); g.closePath(); g.fillStyle = 'rgba(255,255,255,' + shade[k] + ')'; g.fill(); g.strokeStyle = 'rgba(0,0,0,.6)'; g.lineWidth = .8; g.stroke(); }
    g.save(); domePath(g); g.clip();
    var tg = g.createRadialGradient(128, 120, 10, 128, 120, 90); tg.addColorStop(0, 'rgba(' + S.tint + ',0)'); tg.addColorStop(1, 'rgba(' + S.tint + ',.35)'); g.fillStyle = tg; g.fillRect(0, 0, N, N);   //남·여 빛깔이 가장자리에 살짝
    g.fillStyle = 'rgba(255,255,255,.55)'; poly(g, [100, 62, 124, 52, 112, 66, 92, 80]); g.fill();   //각진 반사
    var rl = g.createLinearGradient(190, 0, 170, 0); rl.addColorStop(0, 'rgba(170,210,255,.5)'); rl.addColorStop(1, 'rgba(170,210,255,0)'); g.fillStyle = rl; g.fillRect(164, 60, 30, 120);
    g.restore();
    g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(HEADP[18], HEADP[19]); g.lineTo(HEADP[0], HEADP[1]); g.lineTo(HEADP[2], HEADP[3]); g.stroke();   //위 모서리 빛
    //보석: 이마 작은 것 + 가운데 큰 것 (은빛 꽃잎 받침)
    [GEM2, GEM].forEach(function (G) { g.fillStyle = "rgba(0,0,0,.7)"; g.beginPath(); g.arc(G.x, G.y + 1, G.r + 2.5, 0, 7); g.fill(); gemBody(g, G, S.gem); });   //보석 (박힌 홈 그림자만, 테두리 없음)
    //얼굴 아래 갈라진 턱 장갑 선
    g.strokeStyle = 'rgba(255,255,255,.2)'; g.lineWidth = 1; g.beginPath(); g.moveTo(104, 164); g.lineTo(128, 176); g.lineTo(152, 164); g.stroke();
    g.restore();
    return c;
  }
  function genOpM() { return genBot(BOT_M); }
  function genOpF() { return genBot(BOT_F); }
  function botAnim(S) {   //말할 때: 칼날 귀 발광 패널 3칸이 머리 쪽부터 켜지며 출렁임 + 가운데 보석이 목소리에 맞춰 빛남
    return function (g, t, talk) {
      g.save(); g.globalCompositeOperation = 'lighter';
      [-1, 1].forEach(function (s) {
        var E = earOf(S, s), lv;
        if (talk) { lv = Math.abs(Math.sin(t * 11 + (s > 0 ? .9 : 0)) * .55 + Math.sin(t * 19 + (s > 0 ? 2 : 0)) * .45); lv = .2 + .8 * lv; }
        else lv = .12 + .05 * Math.sin(t * 2 + s);
        for (var i = 0; i < 3; i++) {
          var on = Math.max(0, Math.min(1, lv * 3 - i)), a = talk ? .12 + .88 * on : lv;
          var q = segQuad(E.W, i, 3), qx = (q[0][0] + q[1][0] + q[2][0] + q[3][0]) / 4, qy = (q[0][1] + q[1][1] + q[2][1] + q[3][1]) / 4, h = Math.max(10, Math.abs(q[3][1] - q[0][1]));
          quad(g, q); g.fillStyle = 'rgba(' + S.lamp + ',' + (a * .85) + ')'; g.fill();
          var hg = g.createRadialGradient(qx, qy, 1, qx, qy, h * .6); hg.addColorStop(0, 'rgba(' + S.hot + ',' + (a * .8) + ')'); hg.addColorStop(1, 'rgba(' + S.hot + ',0)');
          g.save(); quad(g, q); g.clip(); g.fillStyle = hg; g.fillRect(qx - h, qy - h, h * 2, h * 2); g.restore();
          if (a > .4) { var bl = g.createRadialGradient(qx, qy, 2, qx, qy, h * 1.2); bl.addColorStop(0, 'rgba(' + S.lamp + ',' + (a * .25) + ')'); bl.addColorStop(1, 'rgba(' + S.lamp + ',0)'); g.fillStyle = bl; g.fillRect(qx - h * 1.3, qy - h * 1.3, h * 2.6, h * 2.6); }
        }
      });
      g.translate(128, 0); g.scale(S.hx, 1); g.translate(-128, 0);
      [[GEM, 1], [GEM2, .6]].forEach(function (p, j) {   //보석 빛
        var G = p[0], a = (talk ? .45 + .4 * Math.abs(Math.sin(t * 8 + j)) : .25 + .08 * Math.sin(t * 1.6)) * p[1];
        var gl = g.createRadialGradient(G.x, G.y, 0, G.x, G.y, G.r * 2.2); gl.addColorStop(0, 'rgba(' + S.gem + ',' + a + ')'); gl.addColorStop(.5, 'rgba(' + S.gem + ',' + (a * .35) + ')'); gl.addColorStop(1, 'rgba(' + S.gem + ',0)');
        g.fillStyle = gl; g.beginPath(); g.arc(G.x, G.y, G.r * 2.2, 0, 7); g.fill();
      });
      var p = (t % 4.5) / 1.2; if (p < 1) { domePath(g); g.clip(); var x0 = 60 + p * 140, sg = g.createLinearGradient(x0 - 20, 0, x0 + 20, 0); sg.addColorStop(0, 'rgba(255,255,255,0)'); sg.addColorStop(.5, 'rgba(255,255,255,.22)'); sg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = sg; g.beginPath(); g.moveTo(x0 - 26, 196); g.lineTo(x0 + 10, 44); g.lineTo(x0 + 36, 44); g.lineTo(x0, 196); g.closePath(); g.fill(); }
      g.restore();
    };
  }
  var animOpM = botAnim(BOT_M);
  var animOpF = botAnim(BOT_F);

  return {
    edit: { pilot_m: editPilotM, pilot_f: editPilotF },
    raw: { ctl: rawCtl },   //그림 원본을 받아 통째로 다시 그리는 사람 (관제원)
    gen: { pilot_f: genPilotF, op: genOpF, op_old: genOp, op_m: genOpM, ctl: genCtl, ctl_gen: genCtl },
    anim: { pilot_m: animPilotM, pilot_f: animPilotF2, op: animOpF, op_old: animOp, op_m: animOpM, ctl: animCtlImg, ctl_gen: animCtl }
  };
})();
