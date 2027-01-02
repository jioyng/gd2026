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

  // ----- 남성 오퍼레이터 (기체 02 일 때 안내하는 로봇): 납작한 돔 머리 + 양옆으로 젖혀진 환기 날개 + 가운데 화면 -----
  //  가운데 화면에는 목소리 이퀄라이저 (말할 때 막대가 오르내림), 어깨·목은 건메탈 + 호박색 관절 불빛
  var OPM_EQ = { x: 96, y: 104, w: 64, h: 58 };
  function domePath(g) { g.beginPath(); g.moveTo(128, 40); g.bezierCurveTo(186, 40, 212, 84, 208, 128); g.bezierCurveTo(204, 170, 172, 194, 128, 194); g.bezierCurveTo(84, 194, 52, 170, 48, 128); g.bezierCurveTo(44, 84, 70, 40, 128, 40); g.closePath(); }
  function genOpM() {
    var c = cv(), g = c.getContext('2d');
    //어깨 틀 + 가슴판
    g.fillStyle = lin(g, 0, 206, 0, N, ['#343a4c', '#151924']); poly(g, [0, N, 0, 232, 44, 212, 212, 212, N, 232, N, N]); g.fill();
    g.strokeStyle = '#8a92a8'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(0, 232); g.lineTo(44, 212); g.lineTo(212, 212); g.lineTo(N, 232); g.stroke();
    g.fillStyle = lin(g, 0, 216, 0, N, ['#4a5166', '#22263a']); poly(g, [92, N, 98, 222, 158, 222, 164, N]); g.fill(); g.strokeStyle = 'rgba(200,210,230,.35)'; g.stroke();
    //목: 마디 진 목 + 양옆 유압 기둥 + 호박색 관절
    for (var i = 0; i < 3; i++) { g.fillStyle = lin(g, 0, 186 + i * 9, 0, 194 + i * 9, ['#5c6378', '#1e2230']); g.fillRect(108 - i * 2, 186 + i * 9, 40 + i * 4, 8); }
    [[86, 1], [170, -1]].forEach(function (p) {
      g.strokeStyle = '#1a1e2a'; g.lineWidth = 8; g.beginPath(); g.moveTo(p[0], 176); g.lineTo(p[0] - p[1] * 10, 214); g.stroke();
      g.strokeStyle = '#a9b1c4'; g.lineWidth = 3; g.beginPath(); g.moveTo(p[0], 176); g.lineTo(p[0] - p[1] * 5, 196); g.stroke();
      g.fillStyle = '#ff9a2e'; g.beginPath(); g.arc(p[0] - p[1] * 10, 214, 4, 0, 7); g.fill(); g.fillStyle = 'rgba(255,220,160,.8)'; g.beginPath(); g.arc(p[0] - p[1] * 10 - 1, 213, 1.4, 0, 7); g.fill();
    });
    //양옆 환기 날개 (뒤로 젖혀짐) + 환기 틈
    [-1, 1].forEach(function (s) {
      var X = function (x) { return 128 + s * x; };
      g.beginPath(); g.moveTo(X(66), 104); g.lineTo(X(112), 84); g.lineTo(X(124), 96); g.lineTo(X(116), 150); g.lineTo(X(70), 158); g.closePath();
      g.fillStyle = lin(g, X(66), 84, X(124), 158, ['#d4d8e4', '#9aa0b4', '#5e6478']); g.fill(); g.strokeStyle = '#2a2e3e'; g.lineWidth = 1.5; g.stroke();
      g.fillStyle = '#1a1d28'; for (var k = 0; k < 4; k++) { var y = 104 + k * 11; g.beginPath(); g.moveTo(X(80), y + 4); g.lineTo(X(112), y - 4); g.lineTo(X(112), y + 1); g.lineTo(X(80), y + 9); g.closePath(); g.fill(); }
      g.strokeStyle = 'rgba(255,255,255,.55)'; g.lineWidth = 1; g.beginPath(); g.moveTo(X(70), 102); g.lineTo(X(112), 86); g.stroke();
    });
    //돔 머리: 납작한 보랏빛 회색 금속
    domePath(g); g.fillStyle = lin(g, 60, 40, 196, 196, ['#8a8ea8', '#545872', '#262a3e']); g.fill(); g.strokeStyle = '#1c1f2c'; g.lineWidth = 2; g.stroke();
    g.save(); domePath(g); g.clip();
    var sp = g.createRadialGradient(100, 66, 2, 100, 66, 60); sp.addColorStop(0, 'rgba(255,255,255,.45)'); sp.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = sp; g.fillRect(0, 0, N, N);
    g.strokeStyle = 'rgba(15,16,26,.7)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(52, 98); g.quadraticCurveTo(128, 80, 204, 98); g.stroke();   //이음선
    g.beginPath(); g.moveTo(128, 40); g.lineTo(128, 88); g.stroke();
    g.strokeStyle = 'rgba(255,255,255,.25)'; g.beginPath(); g.moveTo(52, 100); g.quadraticCurveTo(128, 82, 204, 100); g.stroke();
    g.fillStyle = lin(g, 0, 150, 0, 194, ['rgba(0,0,12,0)', 'rgba(0,0,12,.5)']); g.fillRect(0, 150, N, 50);
    g.restore();
    //꼭대기 센서 돌기
    g.fillStyle = lin(g, 0, 30, 0, 46, ['#c8ccd8', '#5a6074']); poly(g, [116, 46, 118, 32, 138, 32, 140, 46]); g.fill(); g.strokeStyle = '#1c1f2c'; g.lineWidth = 1; g.stroke();
    //가운데 화면 (이퀄라이저가 뜨는 곳): 두꺼운 테 + 네 귀퉁이 볼트
    var E = OPM_EQ;
    g.fillStyle = lin(g, 0, E.y - 8, 0, E.y + E.h + 8, ['#c2c6d4', '#6a7086', '#2c3042']); rr(g, E.x - 8, E.y - 8, E.w + 16, E.h + 16, 14); g.fill(); g.strokeStyle = '#181b26'; g.lineWidth = 1.5; g.stroke();
    g.fillStyle = '#05080c'; rr(g, E.x, E.y, E.w, E.h, 9); g.fill();
    g.strokeStyle = 'rgba(80,255,150,.12)'; g.lineWidth = 1; for (var gx = E.x + 8; gx < E.x + E.w; gx += 8) { g.beginPath(); g.moveTo(gx, E.y + 3); g.lineTo(gx, E.y + E.h - 3); g.stroke(); }
    [[E.x - 3, E.y - 3], [E.x + E.w + 3, E.y - 3], [E.x - 3, E.y + E.h + 3], [E.x + E.w + 3, E.y + E.h + 3]].forEach(function (b) { g.fillStyle = '#2a2e3e'; g.beginPath(); g.arc(b[0], b[1], 2.4, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.5)'; g.fillRect(b[0] - 1, b[1] - 1, 1, 1); });
    //화면 아래 작은 스피커 틈
    g.fillStyle = '#12141e'; for (var s2 = 0; s2 < 5; s2++) g.fillRect(114 + s2 * 6, 176, 3, 9);
    return c;
  }
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r); g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h); g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r); g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath(); }
  function animOpM(g, t, talk) {   //가운데 이퀄라이저: 말할 때 막대가 목소리처럼 오르내림, 쉴 때는 낮게 숨 쉬듯
    var E = OPM_EQ, n = 7, bw = 5, gap = (E.w - 12 - n * bw) / (n - 1), cy = E.y + E.h / 2;
    g.save(); rr(g, E.x, E.y, E.w, E.h, 9); g.clip();
    for (var i = 0; i < n; i++) {
      var h;
      if (talk) { var v = Math.abs(Math.sin(t * 13 + i * 1.9) * .6 + Math.sin(t * 23 + i * 3.7) * .4); v *= .55 + .45 * Math.abs(Math.sin(t * 4 + i * .4)); h = 3 + v * (E.h / 2 - 5) * (1 - Math.abs(i - 3) * .09); }
      else h = 1.6 + .9 * Math.sin(t * 2 + i * .9);
      var x = E.x + 6 + i * (bw + gap), seg = 3.2;
      for (var y = 0; y < h; y += seg) {   //칸칸이 나뉜 막대 (위아래 대칭)
        var k = y / (E.h / 2), col = k > .72 ? '255,220,90' : k > .45 ? '170,255,110' : '80,255,150';
        g.fillStyle = 'rgba(' + col + ',.95)'; g.fillRect(x, cy - y - 2.4, bw, 2.2); g.fillRect(x, cy + y + .2, bw, 2.2);
      }
    }
    g.globalCompositeOperation = 'lighter';
    var gl = g.createRadialGradient(128, cy, 2, 128, cy, 40); gl.addColorStop(0, 'rgba(80,255,150,' + (talk ? .22 : .08) + ')'); gl.addColorStop(1, 'rgba(80,255,150,0)'); g.fillStyle = gl; g.fillRect(E.x, E.y, E.w, E.h);
    g.fillStyle = 'rgba(160,255,200,.06)'; g.fillRect(E.x, E.y + ((t * 30) % E.h), E.w, 3);   //화면 주사선
    g.restore();
    //꼭대기 센서 불빛 깜빡
    if (Math.sin(t * 3) > 0) { g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(255,170,60,.9)'; g.fillRect(124, 36, 8, 3); g.restore(); }
  }

  // ----- 여성 오퍼레이터 (기체 01 일 때 안내하는 로봇): 남성형과 같은 계열이지만 붉은 진주빛, 갸름한 달걀형 머리,
  //  가늘게 뒤로 뻗은 지느러미 날개, 둥근 화면, 가는 목 -----
  var OPF_EQ = { x: 102, y: 106, w: 52, h: 50 };
  function eggPath(g) { g.beginPath(); g.moveTo(128, 36); g.bezierCurveTo(174, 36, 194, 86, 190, 128); g.bezierCurveTo(186, 168, 160, 192, 128, 194); g.bezierCurveTo(96, 192, 70, 168, 66, 128); g.bezierCurveTo(62, 86, 82, 36, 128, 36); g.closePath(); }
  function genOpF() {
    var c = cv(), g = c.getContext('2d');
    //좁고 둥근 어깨 + 가슴판
    g.fillStyle = lin(g, 0, 210, 0, N, ['#5a1a22', '#24070c']); g.beginPath(); g.moveTo(14, N); g.quadraticCurveTo(24, 222, 78, 216); g.lineTo(178, 216); g.quadraticCurveTo(232, 222, 242, N); g.closePath(); g.fill();
    g.strokeStyle = 'rgba(255,200,190,.45)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(14, N); g.quadraticCurveTo(24, 222, 78, 216); g.lineTo(178, 216); g.quadraticCurveTo(232, 222, 242, N); g.stroke();
    g.fillStyle = lin(g, 0, 222, 0, N, ['#8a2630', '#3e0a12']); g.beginPath(); g.moveTo(104, N); g.quadraticCurveTo(106, 226, 128, 224); g.quadraticCurveTo(150, 226, 152, N); g.closePath(); g.fill();
    //가는 목: 마디 + 양옆 가는 선 + 분홍빛 관절
    for (var i = 0; i < 3; i++) { g.fillStyle = lin(g, 0, 190 + i * 8, 0, 196 + i * 8, ['#9a8c98', '#3a2a34']); g.fillRect(116 - i, 190 + i * 8, 24 + i * 2, 6); }
    [[98, 1], [158, -1]].forEach(function (p) {
      g.strokeStyle = '#2a1018'; g.lineWidth = 4; g.beginPath(); g.moveTo(p[0], 178); g.lineTo(p[0] - p[1] * 8, 216); g.stroke();
      g.strokeStyle = '#e8d4dc'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(p[0], 178); g.lineTo(p[0] - p[1] * 4, 198); g.stroke();
      g.fillStyle = '#ff7a90'; g.beginPath(); g.arc(p[0] - p[1] * 8, 216, 3, 0, 7); g.fill();
    });
    //가는 지느러미 날개 (길게 뒤로 뻗음)
    [-1, 1].forEach(function (s) {
      var X = function (x) { return 128 + s * x; };
      g.beginPath(); g.moveTo(X(58), 112); g.quadraticCurveTo(X(96), 84, X(122), 70); g.lineTo(X(124), 80); g.quadraticCurveTo(X(100), 110, X(64), 142); g.closePath();
      g.fillStyle = lin(g, X(58), 70, X(124), 142, ['#fff2f0', '#e2c4c8', '#9a7480']); g.fill(); g.strokeStyle = '#3a1820'; g.lineWidth = 1.2; g.stroke();
      g.strokeStyle = 'rgba(60,20,30,.75)'; g.lineWidth = 1.6; for (var k = 0; k < 3; k++) { g.beginPath(); g.moveTo(X(70 + k * 12), 124 - k * 9); g.lineTo(X(86 + k * 12), 108 - k * 9); g.stroke(); }
      g.strokeStyle = 'rgba(255,255,255,.7)'; g.lineWidth = 1; g.beginPath(); g.moveTo(X(62), 112); g.quadraticCurveTo(X(96), 86, X(120), 72); g.stroke();
    });
    //달걀형 머리: 붉은 진주빛 광택
    eggPath(g); g.fillStyle = lin(g, 80, 36, 180, 194, ['#ff6a64', '#d4202a', '#7c0a16', '#3e050c']); g.fill(); g.strokeStyle = '#2a040a'; g.lineWidth = 1.6; g.stroke();
    g.save(); eggPath(g); g.clip();
    var sp = g.createRadialGradient(106, 64, 2, 106, 64, 54); sp.addColorStop(0, 'rgba(255,240,240,.6)'); sp.addColorStop(1, 'rgba(255,240,240,0)'); g.fillStyle = sp; g.fillRect(0, 0, N, N);
    g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.ellipse(104, 58, 16, 6, -.5, 0, 7); g.fill();
    g.strokeStyle = 'rgba(40,4,10,.6)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(68, 98); g.quadraticCurveTo(128, 84, 188, 98); g.stroke();   //가는 이음선
    g.strokeStyle = 'rgba(255,220,200,.35)'; g.beginPath(); g.moveTo(68, 100); g.quadraticCurveTo(128, 86, 188, 100); g.stroke();
    g.strokeStyle = 'rgba(230,190,120,.55)'; g.lineWidth = 1; g.beginPath(); g.moveTo(128, 40); g.lineTo(128, 90); g.stroke();   //로즈골드 가운데 줄
    var rl = g.createLinearGradient(190, 0, 160, 0); rl.addColorStop(0, 'rgba(120,200,255,.45)'); rl.addColorStop(1, 'rgba(120,200,255,0)'); g.fillStyle = rl; g.fillRect(150, 60, 44, 120);   //오른쪽 테두리 푸른 반사광
    g.fillStyle = lin(g, 0, 156, 0, 194, ['rgba(20,0,6,0)', 'rgba(20,0,6,.5)']); g.fillRect(0, 156, N, 40);
    g.restore();
    //꼭대기 가는 안테나 한 가닥
    g.strokeStyle = '#e8d4dc'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(128, 37); g.quadraticCurveTo(130, 22, 140, 14); g.stroke();
    //둥근 화면 + 로즈골드 테
    var E = OPF_EQ;
    g.fillStyle = lin(g, 0, E.y - 6, 0, E.y + E.h + 6, ['#f4d8c4', '#c0907a', '#6a4436']); rr(g, E.x - 6, E.y - 6, E.w + 12, E.h + 12, 22); g.fill(); g.strokeStyle = '#2a0a10'; g.lineWidth = 1.2; g.stroke();
    g.fillStyle = '#0a0408'; rr(g, E.x, E.y, E.w, E.h, 18); g.fill();
    g.strokeStyle = 'rgba(255,140,170,.1)'; g.lineWidth = 1; for (var gx = E.x + 7; gx < E.x + E.w; gx += 7) { g.beginPath(); g.moveTo(gx, E.y + 4); g.lineTo(gx, E.y + E.h - 4); g.stroke(); }
    //화면 아래 가는 스피커 줄
    g.fillStyle = '#3a0a12'; for (var s2 = 0; s2 < 3; s2++) g.fillRect(120, 170 + s2 * 4, 16, 1.6);
    return c;
  }
  function eqAnim(E, n, bw, cols, glow, r, sensor) {   //화면 속 이퀄라이저 (남·여 공용): cols = [아래, 가운데, 위] 색
    return function (g, t, talk) {
      var gap = (E.w - 12 - n * bw) / (n - 1), cy = E.y + E.h / 2, mid = (n - 1) / 2;
      g.save(); rr(g, E.x, E.y, E.w, E.h, r); g.clip();
      for (var i = 0; i < n; i++) {
        var h;
        if (talk) { var v = Math.abs(Math.sin(t * 13 + i * 1.9) * .6 + Math.sin(t * 23 + i * 3.7) * .4); v *= .55 + .45 * Math.abs(Math.sin(t * 4 + i * .4)); h = 3 + v * (E.h / 2 - 5) * (1 - Math.abs(i - mid) * .1); }
        else h = 1.6 + .9 * Math.sin(t * 2 + i * .9);
        var x = E.x + 6 + i * (bw + gap);
        for (var y = 0; y < h; y += 3.2) {
          var k = y / (E.h / 2), col = k > .72 ? cols[2] : k > .45 ? cols[1] : cols[0];
          g.fillStyle = 'rgba(' + col + ',.95)'; g.fillRect(x, cy - y - 2.4, bw, 2.2); g.fillRect(x, cy + y + .2, bw, 2.2);
        }
      }
      g.globalCompositeOperation = 'lighter';
      var gl = g.createRadialGradient(128, cy, 2, 128, cy, 40); gl.addColorStop(0, 'rgba(' + glow + ',' + (talk ? .22 : .08) + ')'); gl.addColorStop(1, 'rgba(' + glow + ',0)'); g.fillStyle = gl; g.fillRect(E.x, E.y, E.w, E.h);
      g.fillStyle = 'rgba(255,255,255,.05)'; g.fillRect(E.x, E.y + ((t * 30) % E.h), E.w, 3);
      g.restore();
      if (Math.sin(t * 3) > 0) { g.save(); g.globalCompositeOperation = 'lighter'; g.fillStyle = sensor[2]; g.beginPath(); g.arc(sensor[0], sensor[1], 2.2, 0, 7); g.fill(); g.restore(); }
    };
  }
  var animOpF = eqAnim(OPF_EQ, 6, 4, ['255,120,160', '255,170,190', '255,230,200'], '255,110,150', 18, [140, 14, 'rgba(255,140,170,.95)']);

  return {
    edit: { pilot_m: editPilotM, pilot_f: editPilotF },
    gen: { pilot_f: genPilotF, op: genOpF, op_old: genOp, op_m: genOpM, ctl: genCtl },
    anim: { pilot_m: animPilotM, pilot_f: animPilotF2, op: animOpF, op_old: animOp, op_m: animOpM, ctl: animCtl }
  };
})();
