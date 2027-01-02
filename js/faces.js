/* 스토리 데모 통신 창의 얼굴 그림 (코드로 그림, 256x256 투명 바탕)
   - edit.pilot_m : 보내 준 남성 조종사 그림(img/face/pilot_m.png)을 고쳐 씀
                    헬멧 위에 올려 둔 고글을 눈 위로 내리고(헬멧 윗부분은 다시 칠함), 우주 전투복을 입힘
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
  // ----- 군용 비행복 (조종사): 올리브 색 천, 접힌 깃, 지퍼, 어깨 패치, 가슴 명찰·날개 휘장, 생존 조끼 끈 -----
  //  flightBack: 어깨·몸통·목 (머리보다 먼저)   flightCollar: 앞 깃 (머리 다음, 목 아래 잘린 곳을 덮음)
  function flightBack(g, ny, skin) {
    var cx = 128;
    //몸통
    g.fillStyle = lin(g, 0, ny - 10, 0, N, ['#56604b', '#343c2e', '#1b2018']);
    g.beginPath(); g.moveTo(-6, N); g.lineTo(-6, ny + 26); g.quadraticCurveTo(14, ny - 4, 76, ny - 8); g.lineTo(180, ny - 8); g.quadraticCurveTo(242, ny - 4, N + 6, ny + 26); g.lineTo(N + 6, N); g.closePath(); g.fill();
    //천 주름 (어두운 골 + 밝은 결)
    g.lineCap = 'round';
    g.strokeStyle = 'rgba(10,14,8,.45)'; g.lineWidth = 2.2;
    [[30, ny + 20, 52, ny + 40, 46, N], [226, ny + 20, 204, ny + 40, 210, N], [70, ny + 30, 84, ny + 36, 96, N], [186, ny + 30, 172, ny + 36, 160, N]].forEach(function (p) { g.beginPath(); g.moveTo(p[0], p[1]); g.quadraticCurveTo(p[2], p[3], p[4], p[5]); g.stroke(); });
    g.strokeStyle = 'rgba(200,215,180,.18)'; g.lineWidth = 1.5;
    [[20, ny + 14, 60, ny + 2], [236, ny + 14, 196, ny + 2], [40, ny + 36, 60, ny + 30]].forEach(function (p) { g.beginPath(); g.moveTo(p[0], p[1]); g.lineTo(p[2], p[3]); g.stroke(); });
    //어깨 이음선
    g.strokeStyle = 'rgba(12,16,10,.55)'; g.lineWidth = 1.2; g.setLineDash([2, 2]);
    g.beginPath(); g.moveTo(8, ny + 30); g.quadraticCurveTo(40, ny + 4, 80, ny - 4); g.moveTo(N - 8, ny + 30); g.quadraticCurveTo(N - 40, ny + 4, N - 80, ny - 4); g.stroke(); g.setLineDash([]);
    //뒷깃 (목 뒤로 서 있는 깃)
    g.fillStyle = '#2c3326'; g.beginPath(); g.moveTo(cx - 34, ny - 4); g.quadraticCurveTo(cx, ny - 20, cx + 34, ny - 4); g.lineTo(cx + 30, ny + 4); g.lineTo(cx - 30, ny + 4); g.closePath(); g.fill();
    //목 (얼굴 그림과 같은 살색, 양옆·턱 밑은 그늘)
    var sk = skin || [190, 150, 110];
    g.fillStyle = 'rgb(' + sk.join(',') + ')'; g.beginPath(); g.moveTo(cx - 22, 168); g.lineTo(cx + 22, 168); g.lineTo(cx + 25, ny + 6); g.lineTo(cx - 25, ny + 6); g.closePath(); g.fill();
    var sh = lin(g, cx - 25, 0, cx + 25, 0, ['rgba(0,0,0,.45)', 'rgba(0,0,0,0)', 'rgba(0,0,0,0)', 'rgba(0,0,0,.5)']); g.fillStyle = sh; g.fillRect(cx - 26, 168, 52, ny - 160);
    g.strokeStyle = 'rgba(60,35,20,.35)'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(cx - 8, ny - 14); g.quadraticCurveTo(cx - 2, ny - 4, cx - 6, ny + 2); g.stroke();   //목 힘줄
    //안에 입은 검은 티셔츠 (목 아래 V 안쪽)
    g.fillStyle = '#15171a'; g.beginPath(); g.moveTo(cx - 26, ny); g.quadraticCurveTo(cx, ny + 10, cx + 26, ny); g.lineTo(cx, ny + 30); g.closePath(); g.fill();
  }
  function flightCollar(g, ny) {
    var cx = 128;
    //앞 깃: 양쪽으로 접혀 젖혀진 비행복 깃 (V 로 열림)
    [-1, 1].forEach(function (s) {
      g.fillStyle = lin(g, cx + s * 20, ny - 6, cx + s * 60, ny + 30, ['#4c5642', '#2a3124']);
      g.beginPath(); g.moveTo(cx + s * 26, ny - 8); g.lineTo(cx + s * 4, ny + 30); g.lineTo(cx + s * 20, ny + 36); g.lineTo(cx + s * 62, ny + 14); g.lineTo(cx + s * 52, ny - 8); g.closePath(); g.fill();
      g.strokeStyle = 'rgba(210,225,190,.32)'; g.lineWidth = 1.2; g.stroke();
      g.strokeStyle = 'rgba(0,0,0,.35)'; g.lineWidth = 1; g.beginPath(); g.moveTo(cx + s * 24, ny - 2); g.lineTo(cx + s * 10, ny + 28); g.stroke();   //박음질
    });
    //지퍼 (V 아래부터 아래로)
    g.strokeStyle = '#1a1d18'; g.lineWidth = 4; g.beginPath(); g.moveTo(cx, ny + 30); g.lineTo(cx, N); g.stroke();
    g.fillStyle = '#8b9284'; for (var z = ny + 32; z < N; z += 4) g.fillRect(cx - 1.5, z, 3, 1.5);
    g.fillStyle = '#a9b0a0'; g.fillRect(cx - 3, ny + 30, 6, 8);   //지퍼 손잡이
    //생존 조끼 끈 (어깨에서 가슴으로)
    g.strokeStyle = '#1d2219'; g.lineWidth = 8; g.beginPath(); g.moveTo(70, ny - 6); g.lineTo(90, N); g.moveTo(186, ny - 6); g.lineTo(166, N); g.stroke();
    g.strokeStyle = 'rgba(200,210,190,.15)'; g.lineWidth = 1; g.beginPath(); g.moveTo(67, ny - 4); g.lineTo(87, N); g.moveTo(189, ny - 4); g.lineTo(169, N); g.stroke();
    g.fillStyle = '#5b6157'; g.fillRect(80, ny + 26, 14, 9); g.fillRect(162, ny + 26, 14, 9);   //버클
    //왼쪽 가슴 날개 휘장 (은색) / 오른쪽 가슴 명찰
    g.fillStyle = '#b9c0c8'; g.beginPath(); g.moveTo(44, ny + 30); g.quadraticCurveTo(54, ny + 24, 60, ny + 30); g.quadraticCurveTo(66, ny + 24, 76, ny + 30); g.lineTo(72, ny + 33); g.quadraticCurveTo(66, ny + 30, 60, ny + 34); g.quadraticCurveTo(54, ny + 30, 48, ny + 33); g.closePath(); g.fill();
    g.fillStyle = '#1c2119'; g.fillRect(180, ny + 24, 40, 11); g.fillStyle = '#b9c2a8'; g.font = '700 7px Arial'; g.textAlign = 'center'; g.fillText('GD-01', 200, ny + 32);
    //어깨 패치: 왼쪽 둥근 부대 패치, 오른쪽 사각 표식
    g.fillStyle = '#20261c'; g.beginPath(); g.arc(22, ny + 30, 12, 0, 7); g.fill(); g.strokeStyle = '#8d8a62'; g.lineWidth = 1.5; g.stroke();
    g.strokeStyle = '#c9b66a'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(14, ny + 32); g.lineTo(22, ny + 24); g.lineTo(30, ny + 32); g.moveTo(17, ny + 34); g.lineTo(27, ny + 34); g.stroke();
    g.fillStyle = '#20261c'; g.fillRect(224, ny + 22, 24, 15); g.fillStyle = '#4a5a6c'; g.fillRect(226, ny + 24, 20, 4); g.fillStyle = '#9a4a3a'; g.fillRect(226, ny + 30, 20, 4);
  }

  // ----- 조종사 선글라스 (눈 위로 쓴 것): 얇은 금속 테 + 큰 물방울 모양 거울 렌즈 -----
  function lensPath(g, x, y, rx, ry, s) {   //에비에이터 모양: 위는 거의 평평, 아래는 안쪽으로 둥글게 처짐 (s: 왼쪽 -1 / 오른쪽 1)
    g.beginPath();
    g.moveTo(x + s * rx * .95, y - ry * .8);
    g.quadraticCurveTo(x, y - ry * 1.05, x - s * rx * .95, y - ry * .7);
    g.quadraticCurveTo(x - s * rx * 1.1, y - ry * .1, x - s * rx * .55, y + ry * .8);
    g.quadraticCurveTo(x + s * rx * .1, y + ry * 1.2, x + s * rx * .8, y + ry * .45);
    g.quadraticCurveTo(x + s * rx * 1.08, y - ry * .2, x + s * rx * .95, y - ry * .8);
    g.closePath();
  }
  function shades(g, L, R, y, rx, ry) {
    var cx = (L + R) / 2;
    //다리 (귀 덮개 쪽으로)
    g.strokeStyle = '#1c2026'; g.lineWidth = 3; g.lineCap = 'round';
    g.beginPath(); g.moveTo(L - rx * .95, y - ry * .7); g.lineTo(L - rx - 24, y - ry * .5); g.moveTo(R + rx * .95, y - ry * .7); g.lineTo(R + rx + 24, y - ry * .5); g.stroke();
    //렌즈: 짙은 거울 코팅 - 위는 어둡게, 가운데 수평선처럼 밝은 반사, 아래는 따뜻한 빛
    [[L, 1], [R, -1]].forEach(function (p) {
      var x = p[0];
      g.save(); lensPath(g, x, y, rx, ry, p[1]); g.clip();
      g.fillStyle = lin(g, 0, y - ry, 0, y + ry, ['#0c1118', '#1a2c3c', '#6fb8d8', '#22303a', '#3a2a20', '#8a5a34']); g.fillRect(x - rx * 1.3, y - ry * 1.3, rx * 2.6, ry * 2.6);
      g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(x - rx * 1.3, y - ry * .02, rx * 2.6, 1.2);   //수평선 반사
      var sp = g.createRadialGradient(x + p[1] * rx * .4, y - ry * .45, 1, x + p[1] * rx * .4, y - ry * .45, rx * .7); sp.addColorStop(0, 'rgba(255,255,255,.7)'); sp.addColorStop(.3, 'rgba(220,240,255,.2)'); sp.addColorStop(1, 'rgba(220,240,255,0)');
      g.fillStyle = sp; g.fillRect(x - rx * 1.3, y - ry * 1.3, rx * 2.6, ry * 2.6);
      g.fillStyle = 'rgba(255,255,255,.28)'; g.beginPath(); g.moveTo(x - rx * .6, y + ry * .5); g.lineTo(x - rx * .1, y - ry * .9); g.lineTo(x + rx * .08, y - ry * .9); g.lineTo(x - rx * .42, y + ry * .6); g.closePath(); g.fill();   //가는 사선 반사
      g.restore();
      //얇은 금속 테
      g.strokeStyle = '#9aa3ae'; g.lineWidth = 1.8; lensPath(g, x, y, rx, ry, p[1]); g.stroke();
      g.strokeStyle = 'rgba(20,24,30,.8)'; g.lineWidth = .8; lensPath(g, x, y, rx + 1.2, ry + 1.2, p[1]); g.stroke();
    });
    //콧등 이중 다리
    g.strokeStyle = '#9aa3ae'; g.lineWidth = 1.6;
    g.beginPath(); g.moveTo(L + rx * .9, y - ry * .82); g.quadraticCurveTo(cx, y - ry * 1.08, R - rx * .9, y - ry * .82); g.stroke();
    g.beginPath(); g.moveTo(L + rx * .78, y - ry * .3); g.quadraticCurveTo(cx, y - ry * .55, R - rx * .78, y - ry * .3); g.stroke();
  }

  // ----- 남성 조종사: 보내 준 그림 고치기 (src: 바탕을 지운 256 그림) -----
  //  매끈한 군용 비행 헬멧(건메탈 광택, 얇은 바이저 덮개, 낮은 야간 투시경 장착대, 둥근 귀 덮개)
  //  + 에비에이터 거울 선글라스 + 붐 마이크 + 군용 비행복 (목이 보이게)
  var PM = { s: .78, x: 28, y: 2, lensL: 102, lensR: 155, lensY: 140, rx: 25, ry: 17, ny: 216 };
  function editPilotM(src) {
    var sc = src.getContext('2d');
    var skin = [190, 150, 110];
    try { var d = sc.getImageData(120, 236, 16, 8).data, r = 0, gg = 0, b = 0, n = 0; for (var i = 0; i < d.length; i += 4) if (d[i + 3] > 200) { r += d[i]; gg += d[i + 1]; b += d[i + 2]; n++; } if (n) skin = [Math.round(r / n), Math.round(gg / n), Math.round(b / n)]; } catch (e) {}   //목 살색 (그림에서)
    //1) 헬멧 껍데기: 위 고글을 지우고 매끈하게 다시 칠함
    sc.save(); sc.beginPath(); sc.ellipse(128, 104, 100, 97, 0, 0, Math.PI * 2); sc.clip();
    sc.beginPath(); sc.rect(0, 0, N, 100); sc.clip();
    sc.fillStyle = lin(sc, 50, 6, 206, 100, ['#5d6571', '#343a44', '#1a1e24', '#101317']); sc.fillRect(0, 0, N, 100);
    var hl = sc.createRadialGradient(96, 26, 2, 96, 26, 80); hl.addColorStop(0, 'rgba(225,235,250,.5)'); hl.addColorStop(.4, 'rgba(225,235,250,.12)'); hl.addColorStop(1, 'rgba(225,235,250,0)'); sc.fillStyle = hl; sc.fillRect(0, 0, N, 100);
    sc.strokeStyle = 'rgba(255,255,255,.55)'; sc.lineWidth = 2; sc.beginPath(); sc.moveTo(60, 40); sc.quadraticCurveTo(92, 14, 136, 12); sc.stroke();   //윗면 반사선 한 줄
    sc.strokeStyle = 'rgba(0,0,0,.4)'; sc.lineWidth = 1; sc.beginPath(); sc.moveTo(40, 80); sc.quadraticCurveTo(128, 30, 216, 80); sc.stroke();   //판 이음선
    //얇은 바이저 덮개 (이마 위)
    sc.fillStyle = lin(sc, 0, 76, 0, 100, ['#2a2f37', '#121519']);
    sc.beginPath(); sc.moveTo(28, 100); sc.quadraticCurveTo(128, 58, 228, 100); sc.lineTo(228, 100); sc.quadraticCurveTo(128, 76, 28, 100); sc.closePath(); sc.fill();
    sc.strokeStyle = 'rgba(210,222,240,.55)'; sc.lineWidth = 1; sc.beginPath(); sc.moveTo(30, 98); sc.quadraticCurveTo(128, 58, 226, 98); sc.stroke();
    sc.restore();
    sc.fillStyle = '#0f1216'; sc.beginPath(); sc.moveTo(34, 100); sc.quadraticCurveTo(128, 84, 222, 100); sc.lineTo(222, 104); sc.quadraticCurveTo(128, 90, 34, 104); sc.closePath(); sc.fill();   //아래 테 (머리카락 위)
    //낮은 야간 투시경 장착대 (작고 둥근 덮개)
    sc.fillStyle = lin(sc, 0, 56, 0, 82, ['#3c424b', '#181b20']); sc.beginPath(); sc.moveTo(112, 82); sc.lineTo(114, 60); sc.quadraticCurveTo(128, 52, 142, 60); sc.lineTo(144, 82); sc.quadraticCurveTo(128, 86, 112, 82); sc.closePath(); sc.fill();
    sc.strokeStyle = 'rgba(210,222,240,.5)'; sc.lineWidth = 1; sc.stroke();
    sc.fillStyle = '#0a0c0f'; sc.fillRect(120, 66, 16, 8); sc.fillStyle = '#4ad8ff'; sc.fillRect(138, 64, 2, 2);
    //2) 헬멧 옆: 매끈한 귀 덮개 (원래 그림의 헬멧 옆을 덮음)
    [-1, 1].forEach(function (s) {
      var x0 = 128 + s * 98, x1 = 128 + s * 52;
      sc.fillStyle = lin(sc, 0, 96, 0, 190, ['#3e454f', '#1f242b', '#111418']);
      sc.beginPath(); sc.moveTo(x0, 96); sc.lineTo(x1, 96); sc.quadraticCurveTo(128 + s * 56, 130, 128 + s * 46, 180); sc.quadraticCurveTo(128 + s * 66, 192, 128 + s * 84, 176); sc.quadraticCurveTo(128 + s * 102, 140, x0, 96); sc.closePath(); sc.fill();
      sc.strokeStyle = 'rgba(210,222,240,.4)'; sc.lineWidth = 1.2; sc.stroke();
      var ex = 128 + s * 74; sc.fillStyle = lin(sc, 0, 120, 0, 158, ['#3a4049', '#15181d']); sc.beginPath(); sc.ellipse(ex, 140, 14, 18, 0, 0, 7); sc.fill();
      sc.strokeStyle = 'rgba(220,230,245,.45)'; sc.lineWidth = 1; sc.beginPath(); sc.ellipse(ex, 140, 14, 18, 0, 3.5, 5.3); sc.stroke();
    });
    //3) 선글라스
    shades(sc, PM.lensL, PM.lensR, PM.lensY, PM.rx, PM.ry);
    //4) 붐 마이크: 오른쪽 귀 덮개에서 뺨을 따라 입 앞까지 (가늘게)
    sc.lineCap = 'round';
    sc.strokeStyle = '#0c0e12'; sc.lineWidth = 3.5; sc.beginPath(); sc.moveTo(200, 152); sc.quadraticCurveTo(198, 198, 160, 211); sc.stroke();
    sc.strokeStyle = 'rgba(200,210,225,.5)'; sc.lineWidth = 1; sc.beginPath(); sc.moveTo(198, 154); sc.quadraticCurveTo(196, 196, 160, 208); sc.stroke();
    sc.save(); sc.translate(148, 213); sc.rotate(-.2);
    sc.fillStyle = lin(sc, 0, -6, 0, 6, ['#2b2f36', '#0b0c0f']); sc.beginPath(); sc.ellipse(0, 0, 12, 6.5, 0, 0, 7); sc.fill();
    sc.strokeStyle = 'rgba(200,210,225,.3)'; sc.lineWidth = 1; sc.beginPath(); sc.ellipse(0, 0, 12, 6.5, 0, 3.4, 5.4); sc.stroke();
    sc.restore();
    //5) 비행복 + 목 -> 얼굴 -> 앞 깃
    var c = cv(), g = c.getContext('2d');
    flightBack(g, PM.ny, skin);
    g.save(); g.beginPath(); g.rect(0, 0, N, PM.y + 234 * PM.s); g.rect(PM.x + 106 * PM.s, 0, 46 * PM.s, N); g.clip();   //원래 그림의 턱 아래 옷·끈은 빼고 목만 남김
    g.drawImage(src, PM.x, PM.y, N * PM.s, N * PM.s); g.restore();
    flightCollar(g, PM.ny);
    return c;
  }
  function animPilotM(g, t) {   //선글라스: 렌즈 위로 흐르는 화면 반사 + 가끔 빛이 스침
    var s = PM.s, y = PM.y + PM.lensY * s;
    [[PM.lensL, 1], [PM.lensR, -1]].forEach(function (p, i) {
      var x = PM.x + p[0] * s, rx = PM.rx * s, ry = PM.ry * s;
      g.save(); lensPath(g, x, y, rx, ry, p[1]); g.clip(); g.globalCompositeOperation = 'lighter';
      var o = (t * 14 + i * 9) % (ry * 2.4);
      g.fillStyle = 'rgba(120,220,255,.22)'; for (var k = 0; k < 2; k++) g.fillRect(x - rx, y - ry + ((o + k * 9) % (ry * 2.4)), rx * (0.6 + 0.3 * Math.sin(t * 3 + k)), 1);
      var sw = ((t * .4) % 2.4) - .7;
      if (sw > 0 && sw < 1) { g.fillStyle = 'rgba(255,255,255,' + (.45 * Math.sin(sw * Math.PI)) + ')'; g.beginPath(); var sx = x - rx + sw * rx * 2.4; g.moveTo(sx, y - ry); g.lineTo(sx + 5, y - ry); g.lineTo(sx - 5, y + ry); g.lineTo(sx - 10, y + ry); g.closePath(); g.fill(); }
      g.restore();
    });
  }

  // ----- 여성 조종사 (임시): 전면 헬멧 + 어두운 바이저 너머 눈매 -----
  function genPilotF() {
    var c = cv(), g = c.getContext('2d'), ny = 200;
    flightBack(g, 216, [205, 165, 135]);   //남성 조종사와 같은 군용 비행복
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
    flightCollar(g, 216);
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
