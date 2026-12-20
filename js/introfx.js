// ===== 건닷지 2026 : 인트로(스토리) 장면 - 코드로 그리는 큰 스케일 애니메이션 =====
// 1) 지구를 감싼 거대 고리 콜로니 "스페이스링" + 이상 현상(붉은 경고)
// 2) 지구 연합 작전 홀로그램: 추락 예상 궤도, 목표 M.A.I, 출격하는 함대
// 3) 양자 이동: 빛의 터널을 꿰뚫고 콜로니로 뛰어드는 건닷(선택한 기체)
// 4) 콜로니 내부: 도시 위로 몰려오는 A.I 병기들의 공격
// 5) 엔딩: 해 뜨는 지구와 궤도를 되찾은 띠, 조용히 떠 있는 기체 (end.html)
window.GDIntro = (function () {
  var cv, ctx, W = 0, H = 0, dpr = 1, scene = 0, t0 = 0, raf = 0, mecha = null;
  var mechaNum2 = false;
  var allyImg = null, meLeft = true;   //(멀티) 함께 참여하는 상대 기체
  var stars = [], earthCache = null, enemyImgs = [], warpP = [], fleet = [], swarm = [], bolts = [], booms = [];

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function resize() {
    dpr = Math.min(1.5, window.devicePixelRatio || 1);
    W = window.innerWidth; H = window.innerHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
    cv.style.width = W + 'px'; cv.style.height = H + 'px';
    stars = [];
    for (var i = 0; i < 260; i++) stars.push({ x: Math.random() * W, y: Math.random() * H, r: Math.random() < 0.9 ? rnd(0.4, 1.2) : rnd(1.2, 2.2), p: Math.random() * 6 });
    earthCache = null;
  }
  function glow(x, y, r, rgb, a) {
    var g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(' + rgb + ',' + a + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)');
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  function drawStars(t, drift) {
    ctx.fillStyle = '#02040a'; ctx.fillRect(0, 0, W, H);
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i], a = 0.45 + 0.55 * Math.abs(Math.sin(t * 0.8 + s.p));
      ctx.fillStyle = 'rgba(220,235,255,' + a.toFixed(2) + ')';
      ctx.fillRect((s.x + t * drift * s.r) % W, s.y, s.r, s.r);
    }
  }

  // ---------- 1. 스페이스링 ----------
  function makeEarth(R) {
    var c = document.createElement('canvas'); c.width = c.height = Math.ceil(R * 2);
    var g = c.getContext('2d');
    var ocean = g.createRadialGradient(R * 1.35, R * 0.65, R * 0.1, R, R, R);
    ocean.addColorStop(0, '#8cc8ff'); ocean.addColorStop(0.4, '#3a86e0'); ocean.addColorStop(1, '#0c2a5c');
    g.fillStyle = ocean; g.beginPath(); g.arc(R, R, R, 0, Math.PI * 2); g.fill();
    g.save(); g.beginPath(); g.arc(R, R, R, 0, Math.PI * 2); g.clip();
    // 대륙: 작은 타원을 많이 겹쳐 자연스러운 해안선 (녹색/갈색, 옅게)
    for (var i = 0; i < 9; i++) {
      var ccx = Math.random() * R * 2, ccy = Math.random() * R * 2, spread = R * rnd(0.12, 0.3);
      for (var k = 0; k < 70; k++) {
        var ang = Math.random() * Math.PI * 2, dist = Math.pow(Math.random(), 0.7) * spread;
        g.fillStyle = Math.random() < 0.6 ? 'rgba(70,104,62,0.22)' : 'rgba(128,112,78,0.2)';
        g.beginPath(); g.ellipse(ccx + Math.cos(ang) * dist * 1.4, ccy + Math.sin(ang) * dist, R * rnd(0.02, 0.06), R * rnd(0.015, 0.04), Math.random() * 3, 0, Math.PI * 2); g.fill();
      }
    }
    // 구름 띠
    for (var j = 0; j < 160; j++) {
      g.fillStyle = 'rgba(255,255,255,' + rnd(0.08, 0.3) + ')';
      g.beginPath(); g.ellipse(Math.random() * R * 2, Math.random() * R * 2, R * rnd(0.04, 0.16), R * rnd(0.01, 0.035), rnd(-0.3, 0.3), 0, Math.PI * 2); g.fill();
    }
    // 밤쪽 그림자 + 도시 불빛
    var sh = g.createLinearGradient(R * 1.9, R * 0.2, R * 0.2, R * 1.8);
    sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(0.65, 'rgba(0,0,8,0.1)'); sh.addColorStop(1, 'rgba(0,0,10,0.45)');
    g.fillStyle = sh; g.fillRect(0, 0, R * 2, R * 2);
    for (var q = 0; q < 260; q++) {
      var lx = rnd(0, R * 1.1), ly = rnd(R * 0.9, R * 2);
      g.fillStyle = 'rgba(255,200,110,' + rnd(0.3, 0.8) + ')'; g.fillRect(lx, ly, 1.4, 1.4);
    }
    // 햇빛 받는 쪽 밝게
    g.globalCompositeOperation = 'lighter';
    var hl = g.createRadialGradient(R * 1.45, R * 0.55, 0, R * 1.45, R * 0.55, R * 1.2);
    hl.addColorStop(0, 'rgba(140,190,255,0.55)'); hl.addColorStop(1, 'rgba(140,190,255,0)');
    g.fillStyle = hl; g.fillRect(0, 0, R * 2, R * 2);
    g.globalCompositeOperation = 'source-over';
    g.restore();
    return c;
  }
  function ringPoint(cx, cy, rx, ry, tilt, a) {
    var x = Math.cos(a) * rx, y = Math.sin(a) * ry;
    return { x: cx + x * Math.cos(tilt) - y * Math.sin(tilt), y: cy + x * Math.sin(tilt) + y * Math.cos(tilt) };
  }
  function drawRingHalf(cx, cy, rx, ry, tilt, a0, a1, t, front) {
    var N = 140;
    // 고리 본체 (두께 있는 띠: 아래 어두운 면 + 위 밝은 테)
    ctx.save(); ctx.globalAlpha = 0.38;   // 띠는 희미하게 (콜로니가 더 돋보이도록)
    for (var layer = 0; layer < 3; layer++) {
      ctx.beginPath();
      for (var i = 0; i <= N; i++) {
        var a = a0 + (a1 - a0) * i / N, p = ringPoint(cx, cy, rx, ry + (layer - 1) * 3, tilt, a);
        ctx[i ? 'lineTo' : 'moveTo'](p.x, p.y + layer * 4);
      }
      ctx.strokeStyle = layer == 0 ? 'rgba(235,245,255,1)' : (layer == 1 ? '#9aabc4' : '#3a4558');
      ctx.lineWidth = (front ? 1 : 0.7) * (layer == 1 ? 20 : 7) * (W / 400);
      ctx.shadowColor = 'rgba(150,210,255,0.8)'; ctx.shadowBlur = layer == 0 ? 14 : 0;
      ctx.stroke();
    }
    ctx.restore();
    ctx.shadowBlur = 0;
    // 구획 + 도시 불빛 + 움직이는 정거장 불빛
    for (var j = 0; j < 90; j++) {
      var aj = a0 + (a1 - a0) * j / 90, pj = ringPoint(cx, cy, rx, ry, tilt, aj);
      ctx.fillStyle = (j % 6 == 0) ? 'rgba(150,220,255,0.9)' : 'rgba(255,214,140,0.75)';
      var s = (front ? 2.2 : 1.4) * (W / 400);
      ctx.fillRect(pj.x - s / 2, pj.y + 2, s, s);
    }
    for (var m = 0; m < 6; m++) {
      var am = a0 + ((t * 0.04 + m / 6) % 1) * (a1 - a0), pm = ringPoint(cx, cy, rx, ry, tilt, am);
      glow(pm.x, pm.y, 10 * (W / 400), '140,220,255', 0.9);
    }
    // 띠 위를 떠다니는 위성 콜로니들: 불규칙한 크기·위치로 흩어져 있고 띠를 따라 천천히 흘러감 (토성 고리의 알갱이처럼)
    if (!window.__gdColonies) {
      window.__gdColonies = [];
      for (var q = 0; q < 64; q++) window.__gdColonies.push({ a: Math.random() * Math.PI * 2, off: rnd(-1, 1), sz: rnd(0.9, 2.8), spd: rnd(0.004, 0.012), k: Math.floor(rnd(0, 3)), ph: rnd(0, 6.28) });
    }
    for (var ci = 0; ci < window.__gdColonies.length; ci++) {
      var co = window.__gdColonies[ci], ca = (co.a + t * co.spd) % (Math.PI * 2);
      if (ca < a0 || ca >= a1) continue;
      var rr = 1 + co.off * 0.09, cp = ringPoint(cx, cy, rx * rr, ry * rr, tilt, ca);
      var tg = Math.atan2(Math.cos(ca) * ry, -Math.sin(ca) * rx) + tilt, u = (W / 400) * co.sz * (front ? 1 : 0.7);
      ctx.save(); ctx.translate(cp.x, cp.y + 2); ctx.rotate(tg);
      if (co.k == 0) {   // 원통형 콜로니
        ctx.fillStyle = '#c4d2e6'; ctx.fillRect(-7 * u, -2.2 * u, 14 * u, 4.4 * u);
        ctx.fillStyle = '#5b6a82'; ctx.fillRect(-7 * u, 0.4 * u, 14 * u, 1.8 * u);
        ctx.fillStyle = 'rgba(255,214,140,0.9)'; for (var wi = -5; wi <= 5; wi += 2.5) ctx.fillRect(wi * u, -0.8 * u, 1.1 * u, 1.1 * u);
      } else if (co.k == 1) {   // 구형 콜로니
        ctx.beginPath(); ctx.arc(0, 0, 3.4 * u, 0, 6.283); ctx.fillStyle = '#b3c3da'; ctx.fill();
        ctx.fillStyle = 'rgba(255,214,140,0.9)'; ctx.fillRect(-1 * u, -0.5 * u, 1.1 * u, 1.1 * u); ctx.fillRect(1 * u, 0.6 * u, 1 * u, 1 * u);
      } else {   // 모듈 + 태양전지판
        ctx.fillStyle = '#d4deee'; ctx.fillRect(-2.5 * u, -2 * u, 5 * u, 4 * u);
        ctx.fillStyle = 'rgba(90,150,230,0.9)'; ctx.fillRect(-9 * u, -0.8 * u, 6 * u, 1.6 * u); ctx.fillRect(3 * u, -0.8 * u, 6 * u, 1.6 * u);
      }
      ctx.restore();
      glow(cp.x, cp.y + 2, 7 * u, '150,215,255', 0.45 + 0.3 * Math.sin(t * 2 + co.ph));
    }
    // 이상 현상: 한 구간이 붉게 깜빡이며 불꽃
    var aw = a0 + (a1 - a0) * 0.68, pw = ringPoint(cx, cy, rx, ry, tilt, aw);
    if (front) {
      var pulse = 0.5 + 0.5 * Math.sin(t * 6);
      glow(pw.x, pw.y, 60 * (W / 400) * (0.7 + pulse * 0.5), '255,50,40', 0.75);
      for (var k = 0; k < 4; k++) glow(pw.x + rnd(-30, 30), pw.y + rnd(-12, 12), rnd(4, 12), '255,200,120', 0.9);
    }
  }
  function sceneRing(t) {
    drawStars(t, 0.6);
    var z = 1 + Math.min(1, t / 7) * 0.12;
    var R = Math.min(W * 0.4, H * 0.2) * z, cx = W * 0.5, cy = H * 0.36;   //아래쪽은 이야기 글상자가 덮으므로 위쪽에 배치
    // 태양 + 렌즈 빛
    glow(W * 0.86, H * 0.15, W * 0.8, '255,240,210', 0.4); glow(W * 0.86, H * 0.15, W * 0.1, '255,255,255', 1);
    ctx.strokeStyle = 'rgba(255,240,220,0.25)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(0, H * 0.2); ctx.lineTo(W, -H * 0.04); ctx.stroke();
    var rx = R * 2.05, ry = R * 0.46, tilt = -0.24;   //화면 밖까지 뻗는 거대한 고리
    drawRingHalf(cx, cy, rx, ry, tilt, Math.PI, Math.PI * 2, t, false);       // 뒤쪽(지구 뒤)
    if (!earthCache || Math.abs(earthCache.R - R) > R * 0.02) earthCache = { c: makeEarth(R), R: R };
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(t * 0.01);
    ctx.drawImage(earthCache.c, -R, -R, R * 2, R * 2); ctx.restore();
    ctx.strokeStyle = 'rgba(110,180,255,0.55)'; ctx.lineWidth = R * 0.035;   // 대기
    ctx.beginPath(); ctx.arc(cx, cy, R * 1.01, 0, Math.PI * 2); ctx.stroke();
    glow(cx, cy, R * 1.12, '80,150,255', 0.12);
    drawRingHalf(cx, cy, rx, ry, tilt, 0, Math.PI, t, true);                  // 앞쪽
    // 군집체 이름표
    ctx.save(); ctx.textAlign = "center"; ctx.font = "bold " + Math.max(11, W / 38) + "px Arial"; ctx.fillStyle = "rgba(170,222,255," + (0.7 + 0.2 * Math.sin(t * 2)) + ")"; ctx.shadowColor = "rgba(120,190,255,0.9)"; ctx.shadowBlur = 8;
    ctx.fillText("TERRA RING  \u00b7  \uc704\uc131 \ucf5c\ub85c\ub2c8 \uad70\uc9d1\uccb4", cx, cy + R * 1.38); ctx.restore();
    // 작은 수송선들 (규모감)
    for (var i = 0; i < 7; i++) {
      var sx = (i * 137 + t * (12 + i * 3)) % (W + 80) - 40, sy = H * (0.18 + i * 0.05);
      ctx.fillStyle = 'rgba(200,220,255,0.8)'; ctx.fillRect(sx, sy, 4, 1.5);
      glow(sx - 3, sy + 0.7, 4, '140,200,255', 0.8);
    }
  }

  // ---------- 2. 작전 홀로그램 + 함대 ----------
  function sceneHolo(t) {
    ctx.fillStyle = '#020812'; ctx.fillRect(0, 0, W, H);
    // 바닥 격자(원근)
    var vy = H * 0.42;
    ctx.strokeStyle = 'rgba(60,160,255,0.22)'; ctx.lineWidth = 1;
    for (var i = -12; i <= 12; i++) { ctx.beginPath(); ctx.moveTo(W / 2 + i * 8, vy); ctx.lineTo(W / 2 + i * W * 0.25, H); ctx.stroke(); }
    for (var j = 0; j < 14; j++) { var u = (j + (t * 0.6) % 1) / 14, yy = vy + (H - vy) * u * u; ctx.beginPath(); ctx.moveTo(0, yy); ctx.lineTo(W, yy); ctx.stroke(); }
    // 홀로그램 지구 (와이어프레임) + 고리
    var cx = W / 2, cy = H * 0.36, R = W * 0.3, spin = t * 0.4;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    glow(cx, cy, R * 1.5, '60,170,255', 0.18);
    ctx.strokeStyle = 'rgba(110,200,255,0.55)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(cx, cy, R, 0, Math.PI * 2); ctx.stroke();
    for (var k = 1; k < 6; k++) { var ly = cy - R + R * 2 * k / 6, lr = Math.sqrt(R * R - (ly - cy) * (ly - cy)); ctx.beginPath(); ctx.ellipse(cx, ly, lr, lr * 0.18, 0, 0, Math.PI * 2); ctx.stroke(); }
    for (var m = 0; m < 8; m++) { var ph = spin + m * Math.PI / 8, ew = Math.abs(Math.cos(ph)) * R; ctx.beginPath(); ctx.ellipse(cx, cy, ew, R, 0, 0, Math.PI * 2); ctx.stroke(); }
    var rx = R * 1.7, ry = R * 0.34, tilt = -0.2;
    ctx.strokeStyle = 'rgba(160,230,255,0.85)'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, tilt, 0, Math.PI * 2); ctx.stroke();
    // 추락 예상 궤도 (붉은 점선 나선) -> 충돌 지점
    ctx.setLineDash([8, 6]); ctx.lineDashOffset = -t * 40;
    ctx.strokeStyle = 'rgba(255,70,60,0.95)'; ctx.lineWidth = 2.5; ctx.beginPath();
    for (var q = 0; q <= 60; q++) {
      var u2 = q / 60, a = -0.6 + u2 * 4.2, rr = 1 - u2 * 0.62;
      var p = ringPoint(cx, cy, rx * rr, ry * rr + R * 0.25 * u2, tilt, a);
      ctx[q ? 'lineTo' : 'moveTo'](p.x, p.y);
    }
    ctx.stroke(); ctx.setLineDash([]);
    var imp = ringPoint(cx, cy, rx * 0.38, ry * 0.38 + R * 0.25, tilt, 3.6);
    var bl = 0.5 + 0.5 * Math.sin(t * 7);
    glow(imp.x, imp.y, 26 + bl * 14, '255,60,50', 0.9);
    // 목표: M.A.I (고리 위 한 점) 조준 표시
    var tg = ringPoint(cx, cy, rx, ry, tilt, -1.1);
    ctx.strokeStyle = 'rgba(255,220,90,0.95)'; ctx.lineWidth = 2;
    var bs = 22 + Math.sin(t * 4) * 4;
    ctx.strokeRect(tg.x - bs, tg.y - bs, bs * 2, bs * 2);
    ctx.beginPath(); ctx.moveTo(tg.x - bs * 1.8, tg.y); ctx.lineTo(tg.x + bs * 1.8, tg.y); ctx.moveTo(tg.x, tg.y - bs * 1.8); ctx.lineTo(tg.x, tg.y + bs * 1.8); ctx.stroke();
    ctx.restore();
    ctx.font = 'bold ' + Math.round(W * 0.034) + 'px Orbitron, Arial'; ctx.textAlign = 'left';
    ctx.fillStyle = 'rgba(255,220,90,0.95)';
    var lab = 'TARGET : M.A.I', lw = ctx.measureText(lab).width;
    ctx.fillText(lab, Math.min(tg.x + bs + 8, W - lw - 8), tg.y - bs - 6);
    ctx.fillStyle = 'rgba(255,90,80,' + (0.6 + 0.4 * bl) + ')'; ctx.fillText('COLLISION COURSE', W * 0.06, H * 0.1);
    ctx.fillStyle = 'rgba(140,210,255,0.9)'; ctx.fillText('EARTH FEDERATION  OP-RING', W * 0.06, H * 0.1 + W * 0.05);
    // 함대: 아래에서 위(홀로그램 너머)로 날아가는 전함들 (멀수록 작게)
    if (!fleet.length) for (var f = 0; f < 14; f++) fleet.push({ x: rnd(0.05, 0.95), d: Math.random(), s: rnd(0.7, 1.3) });
    for (var n = 0; n < fleet.length; n++) {
      var sh = fleet[n]; sh.d -= 0.0025 * sh.s; if (sh.d < 0) { sh.d = 1; sh.x = rnd(0.05, 0.95); }
      var dd = sh.d, yy2 = vy + (H * 1.05 - vy) * dd * dd, sc = 0.15 + dd * 1.6;
      var xx = W / 2 + (sh.x - 0.5) * W * (0.3 + dd * 1.2);
      ctx.save(); ctx.translate(xx, yy2); ctx.scale(sc, sc);
      ctx.fillStyle = '#3a4456'; ctx.beginPath(); ctx.moveTo(0, -26); ctx.lineTo(14, 10); ctx.lineTo(0, 4); ctx.lineTo(-14, 10); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(160,190,230,0.6)'; ctx.lineWidth = 1; ctx.stroke();
      ctx.globalCompositeOperation = 'lighter'; glow(-6, 11, 8, '120,190,255', 0.9); glow(6, 11, 8, '120,190,255', 0.9);
      ctx.restore();
    }
  }

  // ---------- 3. 양자 이동 ----------
  function sceneQuantum(t) {
    ctx.fillStyle = '#03020c'; ctx.fillRect(0, 0, W, H);
    var cx = W / 2, cy = H * 0.22;
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    // 터널 고리들 (가운데에서 커지며 다가옴)
    for (var i = 0; i < 14; i++) {
      var u = ((t * 0.55 + i / 14) % 1), r = 6 + u * u * Math.max(W, H) * 1.1;
      ctx.strokeStyle = 'rgba(' + (i % 3 == 0 ? '200,120,255' : '90,190,255') + ',' + (0.6 * u).toFixed(3) + ')';
      ctx.lineWidth = 1 + u * 6;
      ctx.beginPath(); ctx.ellipse(cx, cy, r, r * 0.82, 0, 0, Math.PI * 2); ctx.stroke();
    }
    // 빛줄기
    if (!warpP.length) for (var k = 0; k < 140; k++) warpP.push({ a: Math.random() * Math.PI * 2, d: Math.random() * 300, v: rnd(2, 6) });
    ctx.lineCap = 'round';
    for (var j = 0; j < warpP.length; j++) {
      var p = warpP[j], d0 = p.d; p.d += p.v * (1 + p.d / 50);
      if (p.d > Math.max(W, H) * 1.2) { p.d = rnd(2, 30); p.a = Math.random() * Math.PI * 2; }
      var kk = Math.min(1, p.d / (W * 0.6));
      ctx.strokeStyle = 'rgba(' + (j % 5 == 0 ? '255,170,240' : '190,230,255') + ',' + (0.2 + 0.7 * kk).toFixed(3) + ')';
      ctx.lineWidth = 0.6 + 2.6 * kk;
      ctx.beginPath(); ctx.moveTo(cx + Math.cos(p.a) * d0, cy + Math.sin(p.a) * d0); ctx.lineTo(cx + Math.cos(p.a) * p.d, cy + Math.sin(p.a) * p.d); ctx.stroke();
    }
    // 콜로니 입구(멀리 밝은 핵)
    glow(cx, cy, W * 0.35, '120,180,255', 0.5); glow(cx, cy, W * 0.08, '255,255,255', 1);
    // 양자 파문: 주기적으로 번쩍이는 원
    var ph = (t * 0.7) % 1;
    ctx.strokeStyle = 'rgba(255,255,255,' + (1 - ph).toFixed(3) + ')'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, H * 0.4, ph * W * 0.9, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
    // 기체: 가운데 아래, 양자 잔상(시안/마젠타로 어긋난 복제) + 빛
    //(멀티) 함께 참여하는 두 기체를 나란히: 호스트(P1) 왼쪽, 게스트(P2) 오른쪽
    var two = allyImg && allyImg.complete && allyImg.naturalWidth;
    var list = !two ? [[mecha, 0, 0]] : meLeft ? [[mecha, -1, 0], [allyImg, 1, 1.3]] : [[allyImg, -1, 1.3], [mecha, 1, 0]];
    list.forEach(function (it) {
      var im = it[0]; if (!(im && im.complete && im.naturalWidth)) return;
      var ms = Math.min(W * 0.62, H * 0.3) * (two ? 0.8 : 1), mcx = cx + it[1] * ms * 0.46, mx = mcx - ms / 2, my = H * 0.26 + Math.sin(t * 2 + it[2]) * 6;   //글상자 위에 보이도록
      //몸 뒤에 달린 깃(스카프): 기체 01 = 양 어깨에서 두 갈래(푸른빛), 기체 02 = 목 뒤 가운데 한 줄기(분홍빛)
      var fem = im === mecha ? mechaNum2 : im._n == 2;
      if (fem) mechScarf(mcx, my + ms * 0.17, ms, t + it[2], 0, '255,80,160', '255,190,230');
      else for (var sd = -1; sd <= 1; sd += 2) mechScarf(mcx + sd * ms * 0.2, my + ms * 0.25, ms * 0.85, t + it[2] + sd * 0.8, sd, '60,160,255', '190,235,255');
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      glow(mcx, my + ms * 0.5, ms * 0.6, '120,170,255', 0.35);
      var off = 6 + 4 * Math.sin(t * 9 + it[2]);
      ctx.globalAlpha = 0.35; ctx.drawImage(im, mx - off, my, ms, ms); ctx.drawImage(im, mx + off, my, ms, ms);
      ctx.restore();
      ctx.drawImage(im, mx, my, ms, ms);
    });
  }

  //기계 파이프가 결합된 가벼운 스카프: 뿌리는 관절이 있는 금속 파이프(마디·이음새·빛나는 고리), 그 끝에서 얇은 천이 바람에 물결치며 휘날림
  //(x, y) 뿌리, s 기체 크기, sd 갈래 방향(-1 왼쪽 / 1 오른쪽 / 0 가운데), col 천 색, hi 밝은 결 색
  function mechScarf(x, y, s, t, sd, col, hi) {
    var N = 26, L = s * 0.95, P = [];
    for (var i = 0; i <= N; i++) {
      var u = i / N;
      //바람: 아래(뒤쪽)로 흐르면서 끝으로 갈수록 크게 물결, 갈래는 바깥쪽으로 벌어짐
      var wave = Math.sin(t * 3.1 - u * 6.5) * s * 0.07 * u + Math.sin(t * 1.3 + u * 2) * s * 0.05 * u * u;
      var spread = sd ? sd * s * (0.16 * u + 0.42 * u * u) : (0.6 + 0.4 * Math.sin(t * 0.9)) * s * (0.12 * u + 0.4 * u * u);   //몸 밖으로 보이게 옆으로 크게 휘날림
      P.push({ x: x + wave + spread, y: y + u * L - Math.abs(wave) * 0.25 });
    }
    function nrm(i) { var a = P[Math.max(0, i - 1)], b = P[Math.min(N, i + 1)], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1; return { x: -dy / d, y: dx / d }; }
    var PIPE = 7;   //앞쪽 마디 수만큼은 금속 파이프
    ctx.save();
    //--- 천: 파이프 끝에서 시작, 폭이 물결치며(펄럭임) 끝으로 가늘어지고 끝은 제비꼬리처럼 갈라짐
    var Lf = [], Rf = [];
    for (var j = PIPE; j <= N; j++) {
      var u2 = (j - PIPE) / (N - PIPE), n = nrm(j);
      var wd = s * 0.1 * (1 - 0.45 * u2) * (0.72 + 0.28 * Math.sin(t * 7 - j * 0.9)) * (j == PIPE ? 0.7 : 1);
      var tw = Math.sin(t * 2.4 - j * 0.5);   //비틀림: 한쪽 가장자리가 접히듯 좁아짐
      Lf.push({ x: P[j].x + n.x * wd * (0.6 + 0.4 * tw), y: P[j].y + n.y * wd * (0.6 + 0.4 * tw) });
      Rf.push({ x: P[j].x - n.x * wd, y: P[j].y - n.y * wd });
    }
    var tip = P[N], mid = P[N - 2];
    var gr = ctx.createLinearGradient(P[PIPE].x, P[PIPE].y, tip.x, tip.y);
    //천: 어두운 합성 섬유 막 위에 색이 은은하게 비치는 반투명 층
    function strip(fill) {
      ctx.fillStyle = fill; ctx.beginPath(); ctx.moveTo(Lf[0].x, Lf[0].y);
      for (var a = 1; a < Lf.length; a++) ctx.lineTo(Lf[a].x, Lf[a].y);
      ctx.lineTo(mid.x + (tip.x - mid.x) * 0.4, mid.y + (tip.y - mid.y) * 0.4);   //제비꼬리 홈
      for (var b = Rf.length - 1; b >= 0; b--) ctx.lineTo(Rf[b].x, Rf[b].y);
      ctx.closePath(); ctx.fill();
    }
    var dk = ctx.createLinearGradient(P[PIPE].x, P[PIPE].y, tip.x, tip.y);
    dk.addColorStop(0, 'rgba(14,18,28,0.92)'); dk.addColorStop(0.75, 'rgba(14,18,28,0.75)'); dk.addColorStop(1, 'rgba(14,18,28,0.1)');
    strip(dk);
    gr.addColorStop(0, 'rgba(' + col + ',0.55)'); gr.addColorStop(0.6, 'rgba(' + col + ',0.35)'); gr.addColorStop(1, 'rgba(' + col + ',0.05)');
    strip(gr);
    //--- 표면의 신경 회로: 천을 따라 세 줄의 배선 + 직각으로 꺾이는 연결선 + 연결점(노드), 사이사이 반도체 칩
    var M = Lf.length;
    function lane(f, j) { var l = Lf[j], r = Rf[j]; return { x: r.x + (l.x - r.x) * f, y: r.y + (l.y - r.y) * f }; }
    var LANES = [0.22, 0.5, 0.78];
    ctx.globalCompositeOperation = 'lighter'; ctx.lineJoin = 'miter'; ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(' + hi + ',0.32)'; ctx.lineWidth = Math.max(1, s * 0.0045);
    for (var ln = 0; ln < LANES.length; ln++) {
      ctx.beginPath();
      for (var j1 = 0; j1 < M - 1; j1++) { var lp = lane(LANES[ln], j1); if (j1) ctx.lineTo(lp.x, lp.y); else ctx.moveTo(lp.x, lp.y); }
      ctx.stroke();
    }
    //가로 연결선(시냅스) + 노드
    ctx.fillStyle = 'rgba(' + hi + ',0.7)';
    for (var j2 = 2; j2 < M - 2; j2 += 3) {
      var l0 = (j2 * 7) % 2, A = lane(LANES[l0], j2), B = lane(LANES[l0 + 1], j2 + 1);
      ctx.beginPath(); ctx.moveTo(A.x, A.y); ctx.lineTo(B.x, B.y); ctx.stroke();
      ctx.beginPath(); ctx.arc(A.x, A.y, s * 0.006, 0, Math.PI * 2); ctx.arc(B.x, B.y, s * 0.006, 0, Math.PI * 2); ctx.fill();
    }
    //반도체 칩: 배선 위에 박힌 작은 검은 칩(금빛 핀), 가운데 상태 표시등이 깜빡임
    ctx.globalCompositeOperation = 'source-over';
    for (var cj = 3; cj < M - 4; cj += 5) {
      var cp = lane(0.5, cj), cq = lane(0.5, cj + 1), ca = Math.atan2(cq.y - cp.y, cq.x - cp.x);
      var cw = Math.hypot(Lf[cj].x - Rf[cj].x, Lf[cj].y - Rf[cj].y) * 0.42, ch = cw * 1.25;
      if (cw < 2) continue;
      ctx.save(); ctx.translate(cp.x, cp.y); ctx.rotate(ca);
      ctx.strokeStyle = 'rgba(230,190,90,0.85)'; ctx.lineWidth = Math.max(0.8, cw * 0.06);
      for (var pn = -2; pn <= 2; pn++) { var py = pn * ch * 0.17; ctx.beginPath(); ctx.moveTo(-ch * 0.5, py); ctx.lineTo(ch * 0.5, py); ctx.stroke(); }   //핀
      ctx.fillStyle = '#0b0e14'; ctx.fillRect(-ch * 0.42, -cw * 0.5, ch * 0.84, cw);
      ctx.strokeStyle = 'rgba(' + hi + ',0.55)'; ctx.lineWidth = Math.max(0.6, cw * 0.05); ctx.strokeRect(-ch * 0.42, -cw * 0.5, ch * 0.84, cw);
      ctx.fillStyle = 'rgba(' + hi + ',0.25)'; ctx.fillRect(-ch * 0.3, -cw * 0.3, ch * 0.2, cw * 0.15);   //칩 표면 무늬
      var on = Math.sin(t * 9 + cj * 1.7) > 0;
      ctx.restore();
      if (on) { ctx.globalCompositeOperation = 'lighter'; glow(cp.x, cp.y, cw * 0.9, col, 0.9); ctx.globalCompositeOperation = 'source-over'; }
    }
    //--- 전기 흐름: 배선을 따라 빛 펄스가 뿌리에서 끝으로 흐르고, 가끔 배선 사이로 작은 전기 불꽃이 튐
    ctx.globalCompositeOperation = 'lighter';
    for (var ln2 = 0; ln2 < LANES.length; ln2++) for (var pk = 0; pk < 2; pk++) {
      var pu = (t * (0.9 + ln2 * 0.17) + pk * 0.5 + ln2 * 0.31) % 1, pj = Math.min(M - 3, Math.floor(pu * (M - 2)));
      var P0 = lane(LANES[ln2], Math.max(0, pj - 1)), P1 = lane(LANES[ln2], pj), P2 = lane(LANES[ln2], pj + 1);
      ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = Math.max(1.2, s * 0.008);
      ctx.beginPath(); ctx.moveTo(P0.x, P0.y); ctx.lineTo(P1.x, P1.y); ctx.lineTo(P2.x, P2.y); ctx.stroke();
      glow(P1.x, P1.y, s * 0.03, hi, 0.95);
    }
    if (Math.random() < 0.35) {
      var zj = 1 + Math.floor(Math.random() * (M - 4)), Z0 = lane(LANES[0], zj), Z1 = lane(LANES[2], zj + 1);
      ctx.strokeStyle = 'rgba(' + hi + ',0.9)'; ctx.lineWidth = Math.max(1, s * 0.004);
      ctx.beginPath(); ctx.moveTo(Z0.x, Z0.y);
      for (var zz = 1; zz <= 4; zz++) { var zf = zz / 4, jit = (Math.random() - 0.5) * s * 0.025; ctx.lineTo(Z0.x + (Z1.x - Z0.x) * zf + jit, Z0.y + (Z1.y - Z0.y) * zf + jit); }
      ctx.stroke();
    }
    //가장자리 빛
    ctx.strokeStyle = 'rgba(' + hi + ',0.5)'; ctx.lineWidth = Math.max(1, s * 0.005); ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(Lf[0].x, Lf[0].y); for (var c1 = 1; c1 < Lf.length; c1++) ctx.lineTo(Lf[c1].x, Lf[c1].y); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(Rf[0].x, Rf[0].y); for (var c3 = 1; c3 < Rf.length; c3++) ctx.lineTo(Rf[c3].x, Rf[c3].y); ctx.stroke();
    ctx.globalCompositeOperation = 'source-over';
    //--- 금속 파이프: 마디(둥근 원통) + 어두운 이음새 + 끝의 빛나는 고리
    for (var k = PIPE; k >= 0; k--) {
      var p = P[k], q = P[Math.min(N, k + 1)], ang = Math.atan2(q.y - p.y, q.x - p.x), r = s * (0.032 - k * 0.0018);
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(ang);
      var mg = ctx.createLinearGradient(0, -r, 0, r);
      mg.addColorStop(0, '#2a3038'); mg.addColorStop(0.35, '#c9d2dc'); mg.addColorStop(0.55, '#7d8894'); mg.addColorStop(1, '#1c2128');
      ctx.fillStyle = mg;
      ctx.beginPath(); ctx.rect(-r * 0.9, -r, r * 1.8, r * 2); ctx.fill();
      ctx.fillStyle = 'rgba(10,12,16,0.85)'; ctx.fillRect(r * 0.55, -r * 1.05, r * 0.3, r * 2.1);   //이음새(골)
      ctx.restore();
    }
    var ring = P[PIPE];
    ctx.globalCompositeOperation = 'lighter';
    glow(ring.x, ring.y, s * 0.05, col, 0.9);
    ctx.strokeStyle = 'rgba(' + hi + ',0.9)'; ctx.lineWidth = Math.max(1, s * 0.008);
    ctx.beginPath(); ctx.arc(ring.x, ring.y, s * 0.022, 0, Math.PI * 2); ctx.stroke();
    //뿌리의 작은 연결 볼트
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#9aa6b2'; ctx.beginPath(); ctx.arc(P[0].x, P[0].y, s * 0.03, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(' + col + ',0.9)'; ctx.beginPath(); ctx.arc(P[0].x, P[0].y, s * 0.012, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }

  // ---------- 4. 콜로니 내부 공격 ----------
  function sceneAttack(t) {
    ctx.fillStyle = '#05080f'; ctx.fillRect(0, 0, W, H);
    var vx = W / 2 + Math.sin(t * 0.6) * W * 0.05, vy = H * 0.3;
    if (window.GDCity) GDCity.draw(ctx, W, H, vx, vy, 0.08, t * 60, Math.sin(t * 0.5) * 0.05, 1);
    // 적 무리: 소실점에서 튀어나와 커지며 다가옴
    if (!swarm.length) for (var i = 0; i < 18; i++) swarm.push({ a: Math.random() * Math.PI * 2, d: Math.random(), s: rnd(0.6, 1.2), img: i % enemyImgs.length });
    for (var j = 0; j < swarm.length; j++) {
      var e = swarm[j]; e.d += 0.0035 * e.s;
      if (e.d > 1) { e.d = 0; e.a = Math.random() * Math.PI * 2; }
      var dd = e.d * e.d, x = vx + Math.cos(e.a) * W * 0.55 * dd, y = vy + Math.sin(e.a) * H * 0.35 * dd + dd * H * 0.15, sz = 10 + dd * W * 0.32;
      var im = enemyImgs[e.img];
      if (im && im.complete && im.naturalWidth) ctx.drawImage(im, x - sz / 2, y - sz / 2, sz, sz * im.naturalHeight / im.naturalWidth);
      if (Math.random() < 0.015) bolts.push({ x: x, y: y + sz * 0.3, vx: (W / 2 - x) * 0.04, vy: (H * 0.95 - y) * 0.04, t: 0 });
    }
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    for (var b = bolts.length - 1; b >= 0; b--) {
      var bo = bolts[b]; bo.t++; bo.x += bo.vx; bo.y += bo.vy;
      if (bo.t > 30) { bolts.splice(b, 1); if (Math.random() < 0.4) booms.push({ x: bo.x, y: bo.y, t: 0 }); continue; }
      ctx.strokeStyle = 'rgba(255,80,70,0.9)'; ctx.lineWidth = 2 + bo.t * 0.15;
      ctx.beginPath(); ctx.moveTo(bo.x, bo.y); ctx.lineTo(bo.x - bo.vx * 2.5, bo.y - bo.vy * 2.5); ctx.stroke();
    }
    for (var q = booms.length - 1; q >= 0; q--) {
      var bm = booms[q]; bm.t++;
      if (bm.t > 22) { booms.splice(q, 1); continue; }
      glow(bm.x, bm.y, 20 + bm.t * 4, '255,150,60', 1 - bm.t / 22);
    }
    ctx.restore();
    // 경보: 붉은 테두리가 맥박치듯
    var al = 0.18 + 0.14 * Math.sin(t * 5);
    var vg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.35, W / 2, H / 2, Math.max(W, H) * 0.75);
    vg.addColorStop(0, 'rgba(255,0,0,0)'); vg.addColorStop(1, 'rgba(255,20,20,' + al.toFixed(3) + ')');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    ctx.font = 'bold ' + Math.round(W * 0.05) + 'px Orbitron, Arial'; ctx.textAlign = 'center';
    if (Math.sin(t * 5) > 0) { ctx.fillStyle = 'rgba(255,80,70,0.9)'; ctx.fillText('WARNING', W / 2, H * 0.12); }
  }

  // ---------- 5. 엔딩: 작전이 끝난 뒤의 새벽 ----------
  // 지구 지평선 위로 해가 떠오르고, 궤도를 되찾은 "지구의 띠"(스페이스링)가 지평선에서 하늘로 고요히 솟아 있음.
  // 선택한 기체가 햇빛을 받으며 조용히 떠 있고, 전투의 잔해가 천천히 흘러감.
  var debris = [];
  function sceneEnd(t) {
    drawStars(t, 0.15);
    var R = W * 1.15, cx = W * 0.5, cy = H * 0.8 + R;               // 지구: 화면 아래쪽 넓은 지평선 (지평선 = 화면 80% 높이)
    var limbY = cy - R;
    // 띠(스페이스링): 지평선 양쪽에서 하늘로 솟는 거대한 고리 (위쪽 절반만 보임)
    var rx = W * 1.25, ry = H * 0.78;
    for (var layer = 0; layer < 3; layer++) {
      ctx.beginPath();
      for (var i = 0; i <= 120; i++) {
        var a = Math.PI + Math.PI * i / 120;
        ctx[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * rx, limbY + 6 + Math.sin(a) * ry + layer * 3);
      }
      ctx.strokeStyle = layer == 0 ? 'rgba(220,235,255,0.75)' : (layer == 1 ? 'rgba(110,130,160,0.7)' : 'rgba(40,50,70,0.8)');
      ctx.lineWidth = (layer == 1 ? 9 : 3) * (W / 400);
      ctx.stroke();
    }
    // 고리 위 도시 불빛 + 천천히 흐르는 정거장 불빛 (평온한 하늘색, 경고 없음)
    for (var j = 0; j < 70; j++) {
      var aj = Math.PI + Math.PI * (j + 0.5) / 70, px = cx + Math.cos(aj) * rx, py = limbY + 8 + Math.sin(aj) * ry;
      ctx.fillStyle = (j % 5 == 0) ? 'rgba(150,220,255,0.85)' : 'rgba(255,214,150,0.6)';
      ctx.fillRect(px - 1, py - 1, 2.2, 2.2);
    }
    for (var m = 0; m < 4; m++) {
      var am = Math.PI + Math.PI * ((t * 0.015 + m / 4) % 1), pm = { x: cx + Math.cos(am) * rx, y: limbY + 8 + Math.sin(am) * ry };
      glow(pm.x, pm.y, 9 * (W / 400), '150,220,255', 0.8);
    }
    // 지구
    if (!earthCache || Math.abs(earthCache.R - R) > R * 0.02) earthCache = { c: makeEarth(R), R: R };
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(-0.4 + t * 0.004);
    ctx.drawImage(earthCache.c, -R, -R, R * 2, R * 2); ctx.restore();
    // 대기권: 지평선을 따라 푸른 띠 + 해 뜨는 쪽 황금빛
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    ctx.strokeStyle = 'rgba(90,170,255,0.55)'; ctx.lineWidth = 10 * (W / 400);
    ctx.beginPath(); ctx.arc(cx, cy, R + 3, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
    var sunX = W * 0.68, sunY = limbY + 4, rise = Math.min(1, t / 6);
    glow(sunX, sunY, W * (0.9 + 0.3 * rise), '255,170,90', 0.35 + 0.2 * rise);
    glow(sunX, sunY, W * 0.35, '255,220,160', 0.55 + 0.3 * rise);
    glow(sunX, sunY - 4, W * 0.06, '255,255,255', 1);
    // 해에서 지평선을 따라 퍼지는 빛줄기
    var lg = ctx.createLinearGradient(0, sunY, W, sunY);
    lg.addColorStop(0, 'rgba(255,160,80,0)'); lg.addColorStop(0.68, 'rgba(255,230,190,0.9)'); lg.addColorStop(1, 'rgba(255,160,80,0)');
    ctx.fillStyle = lg; ctx.fillRect(0, sunY - 2, W, 4);
    ctx.restore();
    // 떠다니는 잔해
    if (!debris.length) for (var d = 0; d < 14; d++) debris.push({ x: Math.random() * W, y: rnd(0.1, 0.7) * H, s: rnd(2, 7), v: rnd(0.05, 0.25), r: Math.random() * 6, vr: rnd(-0.01, 0.01) });
    for (var k = 0; k < debris.length; k++) {
      var db = debris[k]; db.x -= db.v; db.r += db.vr; if (db.x < -20) db.x = W + 20;
      ctx.save(); ctx.translate(db.x, db.y); ctx.rotate(db.r);
      ctx.fillStyle = 'rgba(90,100,120,0.9)'; ctx.fillRect(-db.s, -db.s * 0.4, db.s * 2, db.s * 0.8);
      ctx.fillStyle = 'rgba(255,190,120,0.6)'; ctx.fillRect(db.s * 0.4, -db.s * 0.4, db.s * 0.6, db.s * 0.8);   // 햇빛 받은 면
      ctx.restore();
    }
    // 기체: 오른쪽 위 하늘에 만신창이가 되어 떠 있음 - 그을음/붉게 달아오른 균열, 연기, 불티, 털털거리는 추진기, 떨어져 나간 파편
    if (mecha && mecha.complete && mecha.naturalWidth) {
      var ms = Math.min(W * 0.3, H * 0.15), mcx = W * 0.76, mcy = H * 0.035 + ms / 2 + Math.sin(t * 0.8) * 5;   //제목(GAME END) 위쪽 빈 하늘에
      var dm = damagedMecha();
      var rot = -0.22 + Math.sin(t * 0.35) * 0.09;                    // 힘없이 기운 채 천천히 흔들림
      // 연기: 몸 여러 곳에서 피어올라 뒤로 흩어짐 (기체 좌표 -> 화면 좌표)
      var SP = [[-0.12, 0.05], [0.14, -0.12], [0.02, 0.3], [-0.2, -0.2]];
      if (Math.random() < 0.55) {
        var sp = SP[Math.floor(Math.random() * SP.length)], cr = Math.cos(rot), sr = Math.sin(rot);
        endSmoke.push({ x: mcx + (sp[0] * cr - sp[1] * sr) * ms, y: mcy + (sp[0] * sr + sp[1] * cr) * ms, r: ms * 0.04, a: 0.45, vx: rnd(-0.5, -0.15), vy: rnd(-0.35, -0.05) });
      }
      if (endSmoke.length > 70) endSmoke.shift();
      for (var s = endSmoke.length - 1; s >= 0; s--) {
        var p = endSmoke[s]; p.x += p.vx; p.y += p.vy; p.r += 0.35; p.a -= 0.005;
        if (p.a <= 0) { endSmoke.splice(s, 1); continue; }
        ctx.fillStyle = 'rgba(70,66,70,' + p.a.toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
      }
      ctx.save();
      ctx.translate(mcx, mcy); ctx.rotate(rot);
      ctx.globalCompositeOperation = 'lighter';
      glow(0, 0, ms * 0.7, '255,150,80', 0.16);                       // 햇빛
      ctx.globalCompositeOperation = 'source-over';
      ctx.shadowColor = 'rgba(255,170,100,0.8)'; ctx.shadowBlur = 10;
      ctx.drawImage(dm, -ms / 2, -ms / 2, ms, ms);
      ctx.shadowBlur = 0;
      ctx.globalCompositeOperation = 'lighter';
      // 추진기: 하나는 꺼졌다 켜졌다(고장), 하나는 약하게
      var tc = mechaNum2 ? '255,120,190' : '120,190,255';
      if (Math.random() < 0.45) glow(-ms * 0.06, ms * 0.25, ms * rnd(0.03, 0.1), tc, 0.9);
      glow(ms * 0.06, ms * 0.25, ms * 0.05, tc, 0.6);
      // 불꽃: 손상 부위에서 가끔 튀는 불티 + 작은 불길
      if (Math.random() < 0.18) for (var q = 0; q < 3; q++) endSparks.push({ x: rnd(-0.15, 0.15) * ms, y: rnd(-0.2, 0.2) * ms, vx: rnd(-2, 2), vy: rnd(-2.5, 0.5), a: 1 });
      for (var k = endSparks.length - 1; k >= 0; k--) {
        var e = endSparks[k]; e.x += e.vx; e.y += e.vy; e.vy += 0.08; e.a -= 0.05;
        if (e.a <= 0) { endSparks.splice(k, 1); continue; }
        ctx.strokeStyle = 'rgba(255,200,110,' + e.a.toFixed(3) + ')'; ctx.lineWidth = 1.4;
        ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(e.x - e.vx * 2, e.y - e.vy * 2); ctx.stroke();
      }
      glow(-ms * 0.12, ms * 0.05, ms * (0.05 + Math.random() * 0.04), '255,120,40', 0.85);
      glow(ms * 0.14, -ms * 0.12, ms * (0.03 + Math.random() * 0.03), '255,150,60', 0.75);
      ctx.restore();
      // 떨어져 나간 파편 (기체 조각이 천천히 멀어지며 회전)
      var fd = (t * 0.06) % 1, fx = mcx - ms * (0.3 + fd * 0.9), fy = mcy + ms * (0.15 + fd * 0.4);
      ctx.save(); ctx.globalAlpha = 1 - fd; ctx.translate(fx, fy); ctx.rotate(t * 0.8);
      ctx.drawImage(dm, dm.width * 0.18, dm.height * 0.3, dm.width * 0.14, dm.height * 0.14, -ms * 0.07, -ms * 0.07, ms * 0.14, ms * 0.14);
      ctx.restore();
    }
  }
  // 손상된 기체 그림 (한 번만 만들어 둠): 그을음 + 붉게 달아오른 균열 + 떨어져 나간 자리(투명)
  var endSmoke = [], endSparks = [], dmgCache = null;
  function damagedMecha() {
    if (dmgCache) return dmgCache;
    var S = 256, c = document.createElement('canvas'); c.width = c.height = S;
    var g = c.getContext('2d');
    g.drawImage(mecha, 0, 0, S, S);
    g.globalCompositeOperation = 'source-atop';                     // 기체 모양 안에만
    g.fillStyle = 'rgba(0,0,0,0.22)'; g.fillRect(0, 0, S, S);       // 전체적으로 빛바램
    for (var i = 0; i < 16; i++) {                                  // 그을음 얼룩
      var x = rnd(0.2, 0.8) * S, y = rnd(0.1, 0.9) * S, r = rnd(0.04, 0.12) * S;
      var gr = g.createRadialGradient(x, y, 0, x, y, r);
      gr.addColorStop(0, 'rgba(15,10,8,0.75)'); gr.addColorStop(1, 'rgba(15,10,8,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill();
    }
    g.strokeStyle = 'rgba(255,110,40,0.9)'; g.lineWidth = 1.6;       // 균열(달아오른 금)
    for (var j = 0; j < 7; j++) {
      var cx = rnd(0.3, 0.7) * S, cy = rnd(0.2, 0.8) * S;
      g.beginPath(); g.moveTo(cx, cy);
      for (var k = 0; k < 4; k++) { cx += rnd(-12, 12); cy += rnd(-12, 12); g.lineTo(cx, cy); }
      g.stroke();
    }
    g.globalCompositeOperation = 'destination-out';                 // 몇 군데 떨어져 나감
    for (var m = 0; m < 3; m++) {
      var bx = rnd(0.25, 0.75) * S, by = rnd(0.2, 0.85) * S;
      g.beginPath(); g.moveTo(bx, by);
      for (var n = 0; n < 5; n++) g.lineTo(bx + rnd(-14, 14), by + rnd(-14, 14));
      g.closePath(); g.fill();
    }
    g.globalCompositeOperation = 'source-over';
    dmgCache = c;
    return c;
  }

  var SCENES = [sceneRing, sceneHolo, sceneQuantum, sceneAttack, sceneEnd];
  var fade = 1;
  function frame(now) {
    raf = requestAnimationFrame(frame);
    var t = (now - t0) / 1000;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    SCENES[scene](t);
    // 장면 바뀔 때 검은 화면에서 서서히
    if (fade > 0) { ctx.fillStyle = 'rgba(0,0,0,' + fade.toFixed(3) + ')'; ctx.fillRect(0, 0, W, H); fade = Math.max(0, fade - 0.035); }
  }
  return {
    //(멀티) 상대 기체 번호와 내 자리(호스트면 왼쪽)
    setAlly: function (n, left) {
      meLeft = left !== false;
      if (!n) return;
      if (allyImg && allyImg._n == n) return;
      var im = new Image(); im._n = n; im.src = './img/v2/' + (n == 2 ? 'p2' : 'p1') + '.png'; allyImg = im;
    },
    start: function (canvas, mechaNum) {
      cv = canvas; ctx = cv.getContext('2d');
      mechaNum2 = (mechaNum == 2);
      mecha = new Image(); mecha.src = './img/v2/' + (mechaNum == 2 ? 'p2' : 'p1') + '.png';
      ['e01', 'e02', 'e03', 'e06', 'e07', 'e08'].forEach(function (n) { var im = new Image(); im.src = './img/v2/' + n + '.png'; enemyImgs.push(im); });
      resize(); window.addEventListener('resize', resize);
      t0 = performance.now(); raf = requestAnimationFrame(frame);
    },
    scene: function (n) { scene = Math.max(0, Math.min(SCENES.length - 1, n)); t0 = performance.now(); fade = 1; },
    stop: function () { cancelAnimationFrame(raf); }
  };
})();
