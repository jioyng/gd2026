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
  // ----- 전술 고글 (눈 위로 내린 것): 크고 두꺼운 금속 테 + 거울처럼 빛나는 렌즈 -----
  function lensPath(g, x, y, rx, ry, s) {   //바깥쪽이 살짝 처진 조종사 고글 모양 (s: 왼쪽 -1 / 오른쪽 1)
    g.beginPath();
    g.moveTo(x - s * rx * .95, y - ry * .55);
    g.quadraticCurveTo(x - s * rx * .2, y - ry * 1.15, x + s * rx * .95, y - ry * .75);
    g.quadraticCurveTo(x + s * rx * 1.15, y + ry * .2, x + s * rx * .7, y + ry * .95);
    g.quadraticCurveTo(x, y + ry * 1.2, x - s * rx * .85, y + ry * .55);
    g.quadraticCurveTo(x - s * rx * 1.1, y, x - s * rx * .95, y - ry * .55);
    g.closePath();
  }
  function goggles(g, L, R, y, rx, ry) {
    var cx = (L + R) / 2;
    //굵은 끈 (헬멧 옆 고정 장치까지)
    g.fillStyle = '#0e1116';
    g.beginPath(); g.moveTo(L - rx - 34, y - 13); g.lineTo(L - rx + 4, y - 12); g.lineTo(L - rx + 4, y + 9); g.lineTo(L - rx - 34, y + 8); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(R + rx + 34, y - 13); g.lineTo(R + rx - 4, y - 12); g.lineTo(R + rx - 4, y + 9); g.lineTo(R + rx + 34, y + 8); g.closePath(); g.fill();
    g.fillStyle = '#3a414c'; g.fillRect(L - rx - 20, y - 6, 10, 8); g.fillRect(R + rx + 10, y - 6, 10, 8);   //끈 조절 고리
    //두꺼운 테 (바깥 그림자 -> 고무 -> 금속 테두리)
    [[L, -1], [R, 1]].forEach(function (p) {
      g.save(); g.translate(p[0], y); g.scale((rx + 10) / rx, (ry + 10) / ry); lensPath(g, 0, 0, rx, ry, p[1]); g.restore();
      g.fillStyle = '#0c0f14'; g.fill();
      g.save(); g.translate(p[0], y); g.scale((rx + 6) / rx, (ry + 6) / ry); lensPath(g, 0, 0, rx, ry, p[1]); g.restore();
      g.fillStyle = lin(g, 0, y - ry - 6, 0, y + ry + 6, ['#5c6573', '#262b33', '#15181e']); g.fill();
      g.strokeStyle = 'rgba(220,230,245,.55)'; g.lineWidth = 1.2; g.stroke();
    });
    g.fillStyle = '#1c2027'; g.beginPath(); g.moveTo(cx - 14, y - ry * .7); g.quadraticCurveTo(cx, y - ry * .95, cx + 14, y - ry * .7); g.lineTo(cx + 10, y + 4); g.quadraticCurveTo(cx, y - 2, cx - 10, y + 4); g.closePath(); g.fill();   //콧등 다리
    g.strokeStyle = 'rgba(200,210,225,.5)'; g.lineWidth = 1; g.stroke();
    //렌즈: 거울 코팅 (위는 청록, 아래는 주황 - 조종석 화면과 경고등이 비침) + 강한 반사
    [[L, -1], [R, 1]].forEach(function (p) {
      var x = p[0];
      g.save(); lensPath(g, x, y, rx, ry, p[1]); g.clip();
      g.fillStyle = lin(g, 0, y - ry, 0, y + ry, ['#7fe6ff', '#1d6f93', '#0a1d2e', '#5a2a18', '#ff9a4a']); g.fillRect(x - rx * 1.3, y - ry * 1.3, rx * 2.6, ry * 2.6);
      var sp = g.createRadialGradient(x - p[1] * rx * .35, y - ry * .35, 1, x - p[1] * rx * .35, y - ry * .35, rx * .9); sp.addColorStop(0, 'rgba(255,255,255,.85)'); sp.addColorStop(.25, 'rgba(200,245,255,.35)'); sp.addColorStop(1, 'rgba(200,245,255,0)');
      g.fillStyle = sp; g.fillRect(x - rx * 1.3, y - ry * 1.3, rx * 2.6, ry * 2.6);
      g.fillStyle = 'rgba(255,255,255,.75)'; g.beginPath(); g.moveTo(x - rx * .9, y + ry * .1); g.lineTo(x - rx * .35, y - ry * .95); g.lineTo(x - rx * .12, y - ry * .95); g.lineTo(x - rx * .68, y + ry * .25); g.closePath(); g.fill();   //사선 반사 띠
      g.fillStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.moveTo(x - rx * .05, y + ry * .2); g.lineTo(x + rx * .3, y - ry * .7); g.lineTo(x + rx * .4, y - ry * .7); g.lineTo(x + rx * .05, y + ry * .25); g.closePath(); g.fill();
      g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(x - rx * 1.3, y + ry * .55, rx * 2.6, ry);   //아래쪽 짙게
      g.restore();
      g.strokeStyle = '#05070a'; g.lineWidth = 1.5; lensPath(g, x, y, rx, ry, p[1]); g.stroke();
    });
  }

  // ----- 남성 조종사: 보내 준 그림 고치기 (src: 바탕을 지운 256 그림) -----
  //  군용 비행 헬멧: 건메탈 회색 껍데기 + 앞쪽 야간 투시경 장착대 + 바이저 덮개 + 옆 레일 + 귀 덮개
  //  큰 전술 고글(빛나는 거울 렌즈) + 오른쪽 귀에서 입 앞으로 오는 붐 마이크 + 우주 전투복
  var PM = { s: .78, x: 28, y: 2, lensL: 92, lensR: 164, lensY: 126, rx: 35, ry: 26, ny: 196 };
  function editPilotM(src) {
    var sc = src.getContext('2d');
    var SHELL = ['#6b7482', '#3c434f', '#1d2128'];
    //1) 헬멧 껍데기: 위 고글을 지우고 더 크고 둥글게 (머리 위·옆을 감쌈)
    sc.save(); sc.beginPath(); sc.ellipse(128, 104, 102, 98, 0, 0, Math.PI * 2); sc.clip();
    sc.beginPath(); sc.rect(0, 0, N, 100); sc.clip();
    sc.fillStyle = lin(sc, 40, 6, 200, 100, SHELL); sc.fillRect(0, 0, N, 100);
    var hl = sc.createRadialGradient(88, 30, 2, 88, 30, 70); hl.addColorStop(0, 'rgba(235,242,255,.6)'); hl.addColorStop(.35, 'rgba(235,242,255,.18)'); hl.addColorStop(1, 'rgba(235,242,255,0)'); sc.fillStyle = hl; sc.fillRect(0, 0, N, 100);   //광택
    sc.fillStyle = 'rgba(255,255,255,.35)'; sc.beginPath(); sc.ellipse(84, 26, 26, 7, -.5, 0, 7); sc.fill();   //또렷한 하이라이트
    //바이저 덮개 (이마 위로 가로지르는 두툼한 띠)
    sc.fillStyle = lin(sc, 0, 62, 0, 98, ['#505966', '#2a3039', '#15181e']);
    sc.beginPath(); sc.moveTo(22, 98); sc.quadraticCurveTo(128, 44, 234, 98); sc.lineTo(234, 100); sc.lineTo(22, 100); sc.closePath(); sc.fill();
    sc.strokeStyle = 'rgba(220,232,248,.6)'; sc.lineWidth = 1.5; sc.beginPath(); sc.moveTo(24, 96); sc.quadraticCurveTo(128, 44, 232, 96); sc.stroke();
    sc.strokeStyle = 'rgba(0,0,0,.55)'; sc.lineWidth = 1; sc.beginPath(); sc.moveTo(30, 100); sc.quadraticCurveTo(128, 58, 226, 100); sc.stroke();
    sc.restore();
    sc.fillStyle = '#101318'; sc.fillRect(36, 96, 184, 6);   //헬멧 아래 테 (머리카락 위)
    //야간 투시경 장착대 (앞 가운데)
    poly(sc, [108, 48, 148, 48, 152, 84, 104, 84]); sc.fillStyle = lin(sc, 0, 48, 0, 84, ['#3e444e', '#1b1f26']); sc.fill(); sc.strokeStyle = 'rgba(220,230,245,.55)'; sc.lineWidth = 1.2; sc.stroke();
    sc.fillStyle = '#0b0d11'; sc.fillRect(116, 58, 24, 16);
    sc.fillStyle = '#737d8c'; [[111, 52], [145, 52], [111, 79], [145, 79]].forEach(function (b) { sc.beginPath(); sc.arc(b[0], b[1], 1.8, 0, 7); sc.fill(); });   //나사
    sc.fillStyle = '#5c6572'; sc.fillRect(121, 62, 14, 3); sc.fillRect(121, 68, 14, 3);
    sc.fillStyle = '#ff8a3a'; sc.fillRect(124, 40, 8, 3);   //작은 주황 표식
    sc.fillStyle = '#4ad8ff'; sc.fillRect(138, 60, 3, 3);   //장착대 표시등
    //2) 헬멧 옆: 귀 덮개 + 레일 (야간 장비 고정용 홈)
    [[30, 96, 74, 96, 72, 130, 82, 180, 60, 188, 36, 156], [226, 96, 182, 96, 184, 130, 174, 180, 196, 188, 220, 156]].forEach(function (p, i) {
      poly(sc, p); sc.fillStyle = lin(sc, p[0], 96, p[0], 188, ['#4a525e', '#262b33', '#12151a']); sc.fill();
      sc.strokeStyle = 'rgba(200,212,230,.55)'; sc.lineWidth = 1.5; sc.stroke();
      var rx0 = i ? 190 : 46; sc.fillStyle = '#0c0f13'; sc.fillRect(rx0, 100, 20, 8); sc.fillStyle = '#59626f'; for (var r = 0; r < 4; r++) sc.fillRect(rx0 + 2 + r * 5, 101, 2.5, 6);   //레일
      var ex = i ? 200 : 56; sc.fillStyle = '#101318'; sc.beginPath(); sc.arc(ex, 138, 16, 0, 7); sc.fill();
      sc.strokeStyle = '#6a7484'; sc.lineWidth = 2.5; sc.stroke(); sc.strokeStyle = 'rgba(230,238,250,.5)'; sc.lineWidth = 1; sc.beginPath(); sc.arc(ex, 138, 16, 3.6, 5.2); sc.stroke();
      sc.fillStyle = '#2a2f37'; sc.beginPath(); sc.arc(ex, 138, 7, 0, 7); sc.fill();
    });
    //3) 고글을 눈 위로 (크고 빛나게)
    goggles(sc, PM.lensL, PM.lensR, PM.lensY, PM.rx, PM.ry);
    //4) 붐 마이크: 오른쪽 귀 덮개에서 뺨을 따라 입 앞까지
    sc.lineCap = 'round';
    sc.strokeStyle = '#0c0e12'; sc.lineWidth = 5; sc.beginPath(); sc.moveTo(196, 150); sc.quadraticCurveTo(196, 196, 160, 210); sc.stroke();
    sc.strokeStyle = 'rgba(190,200,215,.6)'; sc.lineWidth = 1.2; sc.beginPath(); sc.moveTo(194, 152); sc.quadraticCurveTo(193, 194, 160, 207); sc.stroke();
    sc.fillStyle = '#1a1d22'; sc.beginPath(); sc.arc(196, 150, 6, 0, 7); sc.fill();   //회전 고정부
    sc.save(); sc.translate(146, 212); sc.rotate(-.18);
    sc.fillStyle = lin(sc, 0, -8, 0, 8, ['#2b2f36', '#0b0c0f']); sc.beginPath(); sc.ellipse(0, 0, 15, 8, 0, 0, 7); sc.fill();   //마이크 (스펀지 덮개)
    sc.fillStyle = 'rgba(255,255,255,.08)'; for (var d = 0; d < 26; d++) sc.fillRect(-12 + Math.random() * 24, -5 + Math.random() * 10, 1.2, 1.2);
    sc.strokeStyle = 'rgba(200,210,225,.35)'; sc.lineWidth = 1; sc.beginPath(); sc.ellipse(0, 0, 15, 8, 0, 3.4, 5.4); sc.stroke();
    sc.restore();
    //5) 작게 줄여 위에 두고 아래에 우주 전투복
    var c = cv(), g = c.getContext('2d');
    suitBody(g, PM.ny, '255,140,60');
    g.drawImage(src, PM.x, PM.y, N * PM.s, N * PM.s);
    suitCollar(g, PM.ny, 52);
    slabVisor(g);   //고글 위에 겹겹이 어긋난 거울판 바이저
    neckSlats(g);   //목 양옆 겹친 금속 조각
    return c;
  }
  // ----- 거울판 바이저: 눈 앞을 가로지르는 세로 거울판들이 서로 어긋나게 겹침 (최종 그림 좌표) -----
  var SLABS = (function () {
    var s = 7, out = [];
    function r() { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }
    [[80, 124], [132, 182]].forEach(function (grp) {
      var x = grp[0];
      while (x < grp[1] - 6) {
        var w = 11 + r() * 8, y0 = 72 + r() * 7, y1 = 112 + r() * 10;
        out.push({ x: x, w: Math.min(w, grp[1] - x), y0: y0, y1: y1, hi: .35 + r() * .5 });
        x += 7 + r() * 7;
      }
    });
    return out;
  })();
  function slabVisor(g) {
    //뒤 받침 띠 (헬멧 테에 붙은 바이저 틀)
    g.fillStyle = lin(g, 0, 70, 0, 82, ['#2a2f37', '#0d1014']); g.fillRect(72, 70, 124, 10);
    g.fillStyle = 'rgba(210,140,80,.7)'; g.fillRect(74, 79, 120, 1.5);   //주황 반사 한 줄
    SLABS.forEach(function (b) {
      g.fillStyle = 'rgba(0,0,0,.45)'; g.fillRect(b.x - 1.5, b.y0 + 1, 2, b.y1 - b.y0);   //왼쪽 그림자 (겹친 느낌)
      var gr = g.createLinearGradient(b.x, 0, b.x + b.w, 0);
      gr.addColorStop(0, '#22476a'); gr.addColorStop(b.hi, '#a6d2ec'); gr.addColorStop(Math.min(1, b.hi + .2), '#5d93b8'); gr.addColorStop(1, '#2c5678');
      g.fillStyle = gr; g.fillRect(b.x, b.y0, b.w, b.y1 - b.y0);
      var wv = g.createLinearGradient(0, b.y0, 0, b.y1); wv.addColorStop(0, 'rgba(255,255,255,.12)'); wv.addColorStop(.6, 'rgba(0,0,0,0)'); wv.addColorStop(1, 'rgba(150,80,40,.35)');
      g.fillStyle = wv; g.fillRect(b.x, b.y0, b.w, b.y1 - b.y0);   //아래는 주황빛이 비침
      g.fillStyle = 'rgba(255,255,255,.75)'; g.fillRect(b.x + b.w * b.hi - .6, b.y0 + 3, 1.2, b.y1 - b.y0 - 6);   //세로 반사선
      g.strokeStyle = 'rgba(230,245,255,.35)'; g.lineWidth = .8; g.strokeRect(b.x + .4, b.y0 + .4, b.w - .8, b.y1 - b.y0 - .8);
    });
    //오른쪽 끝 주름판 (겹친 작은 금속 판) + 왼쪽 작은 판
    for (var i = 0; i < 6; i++) { var y = 76 + i * 8; metalBar(g, 181 + (i % 2) * 2, y, 13, 5); }
    metalBar(g, 58, 110, 14, 4);
  }
  function metalBar(g, x, y, w, h) {
    g.fillStyle = lin(g, 0, y, 0, y + h, ['#c9d2dc', '#7c8794', '#3a424c']); g.fillRect(x, y, w, h);
    g.fillStyle = 'rgba(0,0,0,.5)'; g.fillRect(x, y + h, w, 1.2);
  }
  // ----- 목 양옆: 층층이 어긋나게 겹친 금속 조각 (목 보호대) -----
  function neckSlats(g) {
    [[84, 0], [86, 1], [83, 2], [88, 3]].forEach(function (p) { metalBar(g, p[0], 172 + p[1] * 4.5, 20, 3.6); });
    [[166, 0], [164, 1], [167, 2], [165, 3]].forEach(function (p) { metalBar(g, p[0], 174 + p[1] * 4.5, 18, 3.6); });
  }
  function animPilotM(g, t) {   //거울판 바이저: 판마다 은은히 깜빡이는 푸른 빛 + 가끔 빛줄기가 판들을 가로질러 훑고 지나감
    g.save(); g.globalCompositeOperation = 'lighter';
    var gl = g.createRadialGradient(130, 100, 20, 130, 100, 90); gl.addColorStop(0, 'rgba(80,210,255,' + (.08 + .05 * Math.sin(t * 2.4)) + ')'); gl.addColorStop(1, 'rgba(80,210,255,0)');
    g.fillStyle = gl; g.fillRect(40, 50, 180, 100);
    var sw = ((t * .5) % 2.4) - .4, sx = 70 + sw * 130;
    SLABS.forEach(function (b, i) {
      g.save(); g.beginPath(); g.rect(b.x, b.y0, b.w, b.y1 - b.y0); g.clip();
      g.fillStyle = 'rgba(140,230,255,' + (.06 + .06 * Math.sin(t * 3 + i * 1.7)) + ')'; g.fillRect(b.x, b.y0, b.w, b.y1 - b.y0);
      if (sw > 0 && sw < 1) { g.fillStyle = 'rgba(255,255,255,' + (.55 * Math.sin(sw * Math.PI)) + ')'; g.beginPath(); g.moveTo(sx, b.y0); g.lineTo(sx + 6, b.y0); g.lineTo(sx - 4, b.y1); g.lineTo(sx - 10, b.y1); g.closePath(); g.fill(); }
      g.restore();
    });
    g.restore();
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
