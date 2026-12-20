/* 스테이지 05 배경: 콜로니와 콜로니 사이의 진공 터널 (GDCity.drawTunnel)
   - 가로세로가 직사각형인 통로를 안쪽으로 달려 들어가는 3D 그림 (고리마다 단면을 이어 그림)
   - 구간마다 벽이 바뀜: 금속 벽 / 양옆 유리 / 사방 유리(밖의 우주가 보임) / 천장 유리
   - 터널이 좌·우·위·아래로 급하게 휘고, 중력장이 불안정해서 속도가 빨라졌다 느려짐 (화면이 살짝 기울고 출렁임)
   - 유리 너머: 별, 지구와 콜로니 구조물, 블랙홀, 지나가는 함대 (img/stage5_space*.png)
   - 다른 파일에서 쓰도록 window.__gdTunnelView 를 공개 (터널 안 깊이 z 에서의 화면 위치: at(z)) */
(function () {
  var G = window.GDCity;
  if (!G) return;
  var SP1 = new Image(); SP1.src = './img/stage5_space1.png?v=1';
  var SP2 = new Image(); SP2.src = './img/stage5_space2.jpg?v=1';
  var travel = 0, lastT = -1, stars = null, fleet = null;
  var N = 34, DZ = 0.5, HW = 1.3, HT = 2.1, CAMH = 1.05;   //고리 수, 고리 간격, 터널 반폭, 높이, 눈 높이
  var KX = 0.09, KY = 0.05;                                  //휘는 세기 (좌우 / 위아래)
  function hs(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function sm(a) { return a * a * (3 - 2 * a); }
  //굽은 정도: 블록마다 값이 달라서 길게 곧다가 갑자기 심하게 꺾임
  function curve(s, seed, blk) {
    var q = s / blk, b = Math.floor(q), f = sm(q - b);
    function v(k) { var m = hs(k * 2.91 + seed + 9), amp = m < 0.28 ? 0.08 : (m < 0.7 ? 0.5 : 1); return (hs(k * 0.53 + seed + 3) * 2 - 1) * amp; }
    return v(b) * (1 - f) + v(b + 1) * f;
  }
  //단면 모양: 둥근 원통 구간과 네모난 구간이 서서히 바뀜 (p 가 1에 가까우면 원, 0.2 면 네모)
  function pv(s) {
    var q = s / 22, b = Math.floor(q), f = sm(q - b);
    function v(k) { return hs(k * 4.7 + 11) < 0.5 ? 1 : 0.2; }
    return v(b) * (1 - f) + v(b + 1) * f;
  }
  var M = 18;   //단면을 이루는 점 수
  var CS = [], SN = [];
  for (var mj = 0; mj < M; mj++) { var th = (mj + 0.5) / M * 6.2832; CS.push(Math.cos(th)); SN.push(Math.sin(th)); }
  function sg(a) { return a < 0 ? -1 : 1; }
  function wmode(s) { var h = hs(Math.floor(s / 6) * 2.13 + 5); return h < 0.46 ? 0 : (h < 0.68 ? 1 : (h < 0.86 ? 2 : 3)); }   //0 금속 1 양옆 유리 2 사방 유리 3 천장 유리
  function mix(a, b, k) { return a + (b - a) * k; }
  function col(r, g, b, fk, fr, fg, fb, a) { return 'rgba(' + ((mix(r, fr, fk)) | 0) + ',' + ((mix(g, fg, fk)) | 0) + ',' + ((mix(b, fb, fk)) | 0) + ',' + (a == null ? 1 : a) + ')'; }
  function poly(c, a, b, d, e) { c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.lineTo(d.x, d.y); c.lineTo(e.x, e.y); c.closePath(); }
  //사각형 안의 한 점 (u: 가까운쪽->먼쪽, v: 한쪽 가장자리->반대쪽)
  function bil(p, u, v) { var ax = mix(p[0].x, p[3].x, v), ay = mix(p[0].y, p[3].y, v), bx = mix(p[1].x, p[2].x, v), by = mix(p[1].y, p[2].y, v); return { x: mix(ax, bx, u), y: mix(ay, by, u) }; }
  /*터널 끝의 거대한 방사형 관문: 어두운 남색 원판 + 가운데로 모이는 굵은 살대 + 겹겹의 다각형 고리 + 무지갯빛 번짐. k(0에서 1)가 커지면 점점 다가와 화면을 삼킴*/
  function drawGate(c, cx, cy, er, W, H, t) {
    var G = window.__gdTunnelGate || { k: 0 }, k = Math.max(0, Math.min(1, G.k)), ek = k * k * (3 - 2 * k), R = er * 1.5 + Math.max(W, H) * 1.25 * Math.pow(ek, 2.2), NS = 14, rot = t * 0.0035 + k * 0.6, i, j;
    function poly(r, off) { c.beginPath(); for (var a = 0; a < NS; a++) { var an = rot + a / NS * 6.2832; c[a ? 'lineTo' : 'moveTo'](cx + off + Math.cos(an) * r, cy + Math.sin(an) * r); } c.closePath(); }
    c.save();
    poly(R, 0); var dg = c.createRadialGradient(cx, cy, 0, cx, cy, R); dg.addColorStop(0, '#0a0c24'); dg.addColorStop(0.5, '#05061a'); dg.addColorStop(1, '#0b1236'); c.fillStyle = dg; c.fill();
    c.save(); poly(R, 0); c.clip();
    for (i = 0; i < NS; i++) {   /*굵은 살대: 바깥은 굵고 안쪽은 가늘게*/
      var an2 = rot + (i + 0.5) / NS * 6.2832, ca = Math.cos(an2), sa = Math.sin(an2), pa = -sa, pb = ca, w0 = R * 0.085, w1 = R * 0.012, r0 = R * 0.1;
      c.beginPath(); c.moveTo(cx + ca * r0 + pa * w1, cy + sa * r0 + pb * w1); c.lineTo(cx + ca * R + pa * w0, cy + sa * R + pb * w0); c.lineTo(cx + ca * R - pa * w0, cy + sa * R - pb * w0); c.lineTo(cx + ca * r0 - pa * w1, cy + sa * r0 - pb * w1); c.closePath(); c.fillStyle = '#04050d'; c.fill();
    }
    c.globalCompositeOperation = 'lighter';
    var CH = [[255, 60, 120, -1], [60, 255, 150, 0], [70, 130, 255, 1]];
    for (j = 0; j < 3; j++) {   /*색 번짐: 빨강·초록·파랑 선을 조금씩 어긋나게 겹쳐 그림*/
      var o = CH[j][3] * Math.max(1.5, R * 0.006), cc = 'rgba(' + CH[j][0] + ',' + CH[j][1] + ',' + CH[j][2] + ',';
      c.strokeStyle = cc + '0.4)'; c.lineWidth = Math.max(1, R * 0.007);
      for (i = 0; i < NS; i++) { var an3 = rot + i / NS * 6.2832; c.beginPath(); c.moveTo(cx + o + Math.cos(an3) * R * 0.1, cy + Math.sin(an3) * R * 0.1); c.lineTo(cx + o + Math.cos(an3) * R, cy + Math.sin(an3) * R); c.stroke(); }
      c.strokeStyle = cc + '0.33)'; for (i = 1; i <= 6; i++) { poly(R * (0.12 + i * 0.145), o); c.stroke(); }
      c.strokeStyle = cc + '0.2)'; for (i = 0; i < NS * 2; i++) { var an4 = rot + (i + 0.5) / (NS * 2) * 6.2832; c.beginPath(); c.moveTo(cx + o + Math.cos(an4) * R * 0.3, cy + Math.sin(an4) * R * 0.3); c.lineTo(cx + o + Math.cos(an4) * R * 0.62, cy + Math.sin(an4) * R * 0.62); c.stroke(); }
    }
    c.restore();
    /*기계적인 디테일: 촘촘한 격자(그물), 살대 위의 작은 기계 블록과 볼트, 고리 위의 눈금, 안쪽에서 반대로 도는 톱니 고리*/
    c.globalCompositeOperation = 'source-over';
    c.strokeStyle = 'rgba(120,140,220,0.13)'; c.lineWidth = Math.max(1, R * 0.003);
    for (i = 0; i < NS * 4; i++) { var an5 = rot + (i + 0.5) / (NS * 4) * 6.2832; c.beginPath(); c.moveTo(cx + Math.cos(an5) * R * 0.34, cy + Math.sin(an5) * R * 0.34); c.lineTo(cx + Math.cos(an5) * R, cy + Math.sin(an5) * R); c.stroke(); }
    for (i = 0; i < 14; i++) { poly(R * (0.2 + i * 0.058), 0); c.stroke(); }
    for (i = 0; i < NS; i++) {
      var an6 = rot + (i + 0.5) / NS * 6.2832, c6 = Math.cos(an6), s6 = Math.sin(an6);
      for (j = 0; j < 7; j++) { var rr = R * (0.2 + j * 0.115), bw = R * (0.012 + j * 0.0045), bl = R * 0.04; c.save(); c.translate(cx + c6 * rr, cy + s6 * rr); c.rotate(an6); c.fillStyle = (j + i) % 2 ? '#10142c' : '#1a2044'; c.fillRect(-bl / 2, -bw, bl, bw * 2); c.fillStyle = 'rgba(160,190,255,0.35)'; c.fillRect(-bl / 2, -bw, bl, Math.max(1, bw * 0.25)); c.fillStyle = (j % 3 === 0) ? 'rgba(90,255,200,0.7)' : 'rgba(255,90,200,0.5)'; c.fillRect(bl * 0.22, -bw * 0.3, Math.max(1.5, bl * 0.14), Math.max(1.5, bw * 0.6)); c.restore(); }
    }
    for (i = 0; i < 6; i++) { var rt = R * (0.12 + (i + 1) * 0.145); for (j = 0; j < NS * 3; j++) { var an7 = rot + j / (NS * 3) * 6.2832, tl = R * (j % 3 === 0 ? 0.02 : 0.01); c.strokeStyle = 'rgba(170,190,255,' + (j % 3 === 0 ? 0.4 : 0.2) + ')'; c.lineWidth = Math.max(1, R * 0.003); c.beginPath(); c.moveTo(cx + Math.cos(an7) * rt, cy + Math.sin(an7) * rt); c.lineTo(cx + Math.cos(an7) * (rt + tl), cy + Math.sin(an7) * (rt + tl)); c.stroke(); } }
    var gr0 = R * 0.2, gt = 20, ga = -rot * 1.7;   /*톱니 고리*/
    c.beginPath(); for (i = 0; i < gt * 2; i++) { var ang8 = ga + i / (gt * 2) * 6.2832, rg = gr0 * (i % 2 ? 0.86 : 1); c[i ? 'lineTo' : 'moveTo'](cx + Math.cos(ang8) * rg, cy + Math.sin(ang8) * rg); } c.closePath(); c.fillStyle = '#0b0e22'; c.fill(); c.strokeStyle = 'rgba(150,175,255,0.5)'; c.lineWidth = Math.max(1, R * 0.004); c.stroke();
    c.beginPath(); c.arc(cx, cy, gr0 * 0.55, 0, 6.2832); c.stroke();
    var hg = c.createRadialGradient(cx, cy, 0, cx, cy, R * 0.16); hg.addColorStop(0, 'rgba(210,220,255,0.6)'); hg.addColorStop(0.25, 'rgba(140,170,240,0.4)'); hg.addColorStop(1, 'rgba(90,120,255,0)'); c.globalCompositeOperation = 'lighter'; c.fillStyle = hg; c.fillRect(cx - R * 0.2, cy - R * 0.2, R * 0.4, R * 0.4);   /*가운데 빛*/
    c.restore();
  }
  function sub(c, p, u0, u1, v0, v1, fill) { poly(c, bil(p, u0, v0), bil(p, u1, v0), bil(p, u1, v1), bil(p, u0, v1)); c.fillStyle = fill; c.fill(); }

  function buildStars() {
    stars = []; for (var i = 0; i < 170; i++) stars.push({ x: hs(i * 1.9), y: hs(i * 3.7 + 1), r: 0.4 + hs(i * 5.3) * 1.5, p: hs(i * 7.1) * 6.28 });
    fleet = []; for (var j = 0; j < 7; j++) fleet.push({ y: 0.12 + hs(j * 4.1) * 0.55, x0: hs(j * 2.3), s: 0.045 + hs(j * 8.9) * 0.07, v: 0.00018 + hs(j * 6.1) * 0.00026, k: j % 3 });
  }
  function cover(c, im, W, H, sc, ox, oy, a) {
    if (!im.complete || !im.naturalWidth || a <= 0.01) return;
    var k = Math.max(W / im.naturalWidth, H / im.naturalHeight) * sc, w = im.naturalWidth * k, h = im.naturalHeight * k;
    c.globalAlpha = a; c.drawImage(im, (W - w) / 2 + ox, (H - h) / 2 + oy, w, h); c.globalAlpha = 1;
  }
  //유리 밖 풍경: 별 + (지구와 콜로니 / 블랙홀 / 함대)가 번갈아 나타남
  function drawSpace(c, W, H, t, par) {
    var bg = c.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#02030a'); bg.addColorStop(1, '#070b1a'); c.fillStyle = bg; c.fillRect(-W, -H, W * 3, H * 3);
    var cyc = 2000, ph = (t % cyc) / cyc;
    function win(a, b) { if (ph < a || ph > b) return 0; return Math.sin((ph - a) / (b - a) * Math.PI); }
    var a1 = Math.min(1, win(0.12, 0.46) * 1.6), a2 = Math.min(1, win(0.54, 0.88) * 1.6), af = Math.min(1, win(0.86, 1) * 1.4 + win(0, 0.12) * 1.4 + win(0.4, 0.6) * 0.8);
    for (var i = 0; i < stars.length; i++) { var s = stars[i], tw = 0.55 + 0.45 * Math.sin(t * 0.05 + s.p); c.fillStyle = 'rgba(220,235,255,' + (0.75 * tw) + ')'; c.fillRect(((s.x * 1.2 - 0.1) * W + par * 0.4 + W * 3) % W, ((s.y * 1.2 - 0.1) * H - par * 0.1 + H * 3) % H, s.r, s.r); }
    cover(c, SP1, W, H, 1.35, -par * 0.8 + Math.sin(t * 0.0009) * W * 0.04, Math.cos(t * 0.0007) * H * 0.03, a1);
    cover(c, SP2, W, H, 1.3, -par * 0.6 - Math.sin(t * 0.0008) * W * 0.04, 0, a2);
    c.save(); c.globalCompositeOperation = 'lighter';
    for (var j = 0; j < fleet.length; j++) {   //멀리 지나가는 우주함대: 어두운 선체 + 푸른 엔진 불빛
      var f = fleet[j], x = ((f.x0 + t * f.v) % 1.3 - 0.15) * W + par * 0.5, y = f.y * H, sz = f.s * W, al = af * (0.35 + 0.65 * (f.k === 0 ? 1 : 0.7));
      if (al < 0.03) continue;
      c.globalAlpha = al; c.fillStyle = '#26354d'; c.beginPath(); c.moveTo(x - sz, y); c.lineTo(x + sz * 0.7, y - sz * 0.12); c.lineTo(x + sz, y); c.lineTo(x + sz * 0.7, y + sz * 0.12); c.closePath(); c.fill();
      c.fillStyle = '#6a86b0'; c.fillRect(x - sz * 0.3, y - sz * 0.045, sz * 0.8, sz * 0.03);
      var gl = c.createRadialGradient(x - sz, y, 0, x - sz, y, sz * 0.3); gl.addColorStop(0, 'rgba(120,190,255,0.95)'); gl.addColorStop(1, 'rgba(60,120,255,0)'); c.fillStyle = gl; c.fillRect(x - sz * 1.4, y - sz * 0.4, sz * 0.8, sz * 0.8);
      for (var w = 0; w < 5; w++) { c.fillStyle = 'rgba(255,225,170,0.9)'; c.fillRect(x - sz * 0.2 + w * sz * 0.17, y + sz * 0.02, 1.6, 1.6); }
    }
    c.restore(); c.globalAlpha = 1;
  }

  var lampSm = 0;
  /*빛나는 조명: 플레이어 엔진처럼 번져 보이게 더해 그리는(밝아지는) 겹겹의 테두리 빛*/
  /*색 있는 불빛이 번져 보이게: 같은 색을 더해 그리는(밝아지는) 큰 테두리 + 밝은 중심*/
  function glowRect(c, P, u0, u1, v0, v1, rgb, fk, k) {
    var o = c.globalCompositeOperation; c.globalCompositeOperation = 'lighter'; var cs = 'rgba(' + (rgb[0] | 0) + ',' + (rgb[1] | 0) + ',' + (rgb[2] | 0) + ',';
    var du = (u1 - u0) * 0.9, dv = (v1 - v0) * 0.9;
    sub(c, P, u0 - du, u1 + du, v0 - dv, v1 + dv, cs + (0.12 * fk * k * 2).toFixed(3) + ')');
    sub(c, P, u0 - du * 0.4, u1 + du * 0.4, v0 - dv * 0.4, v1 + dv * 0.4, cs + (0.3 * fk * k * 2).toFixed(3) + ')');
    c.globalCompositeOperation = o;
  }
  function glow(c, P, fk, v0, v1) {
    var o = c.globalCompositeOperation; c.globalCompositeOperation = 'lighter';
    sub(c, P, 0, 1, v0 - 0.12, v1 + 0.12, 'rgba(170,200,255,' + (0.16 * fk).toFixed(3) + ')');
    sub(c, P, 0, 1, v0 - 0.2, v1 + 0.2, 'rgba(140,175,255,' + (0.1 * fk).toFixed(3) + ')');
    sub(c, P, 0, 1, v0 + 0.03, v1 - 0.03, 'rgba(255,255,255,' + (0.5 * fk).toFixed(3) + ')');
    c.globalCompositeOperation = o;
  }
  function drawTunnel(ctx, W, H, vx, vy, speed, t, roll, zoom) {
    if (!(W > 2 && H > 2)) return;
    if (!stars) buildStars();
    if (lastT < 0 || t < lastT - 5) travel = 0;
    lastT = t;
    //중력장 흔들림: 속도가 빨라졌다 느려졌다 함 (가끔 거의 멈칫)
    var g = 1 + 0.55 * Math.sin(t * 0.0113) + 0.33 * Math.sin(t * 0.0377 + 1.3) + 0.15 * Math.sin(t * 0.091);
    g = Math.max(0.28, Math.min(1.9, g));
    travel += 0.085 * g * ((speed || 0.05) / 0.05);
    var idx = Math.floor(travel / DZ), frac = travel / DZ - idx;
    var f = W * 0.62 * (zoom || 1) * (1 + 0.035 * Math.sin(t * 0.021) * (g > 1.3 ? 1 : 0.4));
    //고리마다 중심 위치를 쌓아 올림 (휘는 정도를 누적)
    var rings = [], ox = 0, oy = 0, dx = 0, dy = 0, i;
    dx = -curve(idx * DZ, 1.7, 14) * KX * DZ * frac; dy = -curve(idx * DZ, 8.3, 11) * KY * DZ * frac;
    for (i = 0; i <= N; i++) {
      var s = (idx + i) * DZ, z = Math.max(0.1, (i - frac) * DZ + 0.28);
      dx += curve(s, 1.7, 14) * KX * DZ; dy += curve(s, 8.3, 11) * KY * DZ; ox += dx * DZ; oy += dy * DZ;
      var pp = pv(s), pts = [];
      for (var jj = 0; jj < M; jj++) {
        var X = HW * sg(CS[jj]) * Math.pow(Math.abs(CS[jj]), pp), Y = HT / 2 + HT / 2 * sg(SN[jj]) * Math.pow(Math.abs(SN[jj]), pp);
        pts.push({ x: vx + (ox + X) / z * f, y: vy + (CAMH - (oy + Y)) / z * f });
      }
      rings.push({ z: z, s: s, ox: ox, oy: oy, cx: vx + ox / z * f, cy: vy + (CAMH - HT / 2 - oy) / z * f, k: i / N, p: pp, pts: pts });
    }
    var bank = Math.max(-0.16, Math.min(0.16, (rings[Math.floor(N * 0.45)].ox * -0.012 + Math.sin(t * 0.0171) * 0.045 * (g > 1.2 ? 1.6 : 0.6))));
    var rot = (roll || 0) + bank, pad = W * 0.4;
    ctx.save();
    ctx.translate(vx, vy); ctx.rotate(rot); ctx.translate(-vx, -vy);
    ctx.fillStyle = '#04060c'; ctx.fillRect(-pad, -pad, W + pad * 2, H + pad * 2);
    drawSpace(ctx, W, H, t, rings[Math.floor(N * 0.6)].ox * W * 0.012);
    //터널 끝: 환하게 빛나는 출구
    var E = rings[N], er = Math.max(6, f * HW / E.z * 1.1);
    var eg = ctx.createRadialGradient(E.cx, E.cy, 0, E.cx, E.cy, er * 3.2); eg.addColorStop(0, 'rgba(200,215,255,0.45)'); eg.addColorStop(0.3, 'rgba(110,140,230,0.25)'); eg.addColorStop(1, 'rgba(60,100,200,0)');
    ctx.fillStyle = eg; ctx.fillRect(E.cx - er * 3.2, E.cy - er * 3.2, er * 6.4, er * 6.4);
    var lampAcc = 0;
    var FR = 20, FG = 30, FB = 64, LITE = !!window.__gdNatLite;
    var PIPE = [[78, 86, 110], [120, 80, 58], [44, 60, 104], [70, 76, 100]], IRI = [[70, 100, 140], [96, 90, 130], [76, 112, 116]];   //강철·구리·푸른 강관·회색관
    for (i = N - 1; i >= 0; i--) {
      var A = rings[i], B = rings[i + 1], fk = Math.pow(B.k, 1.15), md = wmode(A.s), kb = Math.floor((idx + i) / 4), near = B.k < 0.72 && !LITE;
      var IR = IRI[Math.floor((idx + i) / 3) % 3], IR2 = IRI[(idx + i) % 3];   /*무지갯빛 포인트 색 (어두운 남색 바탕 위에 시안·마젠타·연두가 번지는 느낌)*/
      for (var q = 0; q < M; q++) {
        var q2 = (q + 1) % M, P = [A.pts[q], B.pts[q], B.pts[q2], A.pts[q2]];
        var sn = Math.sin((q + 1) / M * 6.2832), cs2 = Math.cos((q + 1) / M * 6.2832);
        var isCe = sn > 0.62, isFl = sn < -0.62, isWall = !isCe && !isFl;
        var glass = (md === 2) || (md === 1 && isWall) || (md === 3 && sn > 0.3);
        if (glass) {   //유리: 밖 풍경이 그대로 비치고, 푸른 반사와 뼈대만 그림
          poly(ctx, P[0], P[1], P[2], P[3]); ctx.fillStyle = 'rgba(120,180,255,' + (0.05 + 0.05 * (1 - fk)) + ')'; ctx.fill();
          ctx.strokeStyle = col(120, 160, 235, fk, FR, FG, FB, 0.6); ctx.lineWidth = Math.max(1, 0.016 * f / B.z);
          ctx.beginPath(); ctx.moveTo(P[0].x, P[0].y); ctx.lineTo(P[2].x, P[2].y); ctx.moveTo(P[1].x, P[1].y); ctx.lineTo(P[3].x, P[3].y); ctx.stroke();
          ctx.lineWidth = Math.max(1, 0.022 * f / B.z); poly(ctx, P[0], P[1], P[2], P[3]); ctx.stroke();
          continue;
        }
        var sh = Math.max(0.42, Math.min(1, 0.7 + 0.3 * sn));
        poly(ctx, P[0], P[1], P[2], P[3]); ctx.fillStyle = col(sh * 70, sh * 80, sh * 116, fk, FR, FG, FB); ctx.fill();
        sub(ctx, P, 0.06, 0.94, 0.06, 0.94, col(sh * 46, sh * 54, sh * 88, fk, FR, FG, FB));   //움푹 들어간 패널
        if (!near) { if (isWall && Math.abs(sn) < 0.3) { lampAcc += (1 - B.k) * 0.8; } if (isWall && Math.abs(sn) < 0.3) sub(ctx, P, 0, 1, 0.4, 0.6, col(240, 246, 255, fk * 1.0, FR, FG, FB, 0.9)); glow(ctx, P, fk, 0.4, 0.6); continue; }
        var h = hs(kb * 7.7 + q * 3.1 + 2), hh2 = hs(kb * 3.3 + q * 1.7 + 9);
        if (h < 0.3) {   //빈 패널 + 푸른 조명 띠 / 천장등 / 바닥 선
          if (isWall && Math.abs(sn) < 0.3) { lampAcc += (1 - B.k) * 0.8; sub(ctx, P, 0, 1, 0.4, 0.6, col(240, 246, 255, fk * 1.0, FR, FG, FB, 0.95)); glow(ctx, P, fk, 0.4, 0.6); if (hh2 < 0.3) { sub(ctx, P, 0.2, 0.8, 0.12, 0.34, col(14, 28, 60, fk, FR, FG, FB)); sub(ctx, P, 0.25, 0.75, 0.16, 0.3, col(70, 150, 255, fk * 0.6, FR, FG, FB, 0.9)); } }
          else if (sn > 0.85 && (idx + i) % 2 === 0) { lampAcc += (1 - B.k) * 1.2; sub(ctx, P, 0.15, 0.85, 0.2, 0.8, col(236, 246, 255, fk * 0.6, FR, FG, FB, 0.95)); glow(ctx, P, fk * 0.8, 0.2, 0.8); }
          else if (sn < -0.9) sub(ctx, P, 0.3, 0.7, 0.4, 0.6, col(190, 205, 230, fk, FR, FG, FB, 0.45));
          else if (hh2 > 0.3) {   /*반도체 장비 느낌: 회로 배선 + 칩(핀) + 웨이퍼 다이 격자*/
            var gk = hh2 < 0.62 ? 0 : (hh2 < 0.82 ? 1 : 2), tc = hh2 < 0.5 ? [130, 116, 84] : [76, 124, 124];
            if (gk === 0) {   /*회로 배선: 가는 선 + 꺾임 + 끝 패드*/
              for (var ti = 0; ti < 4; ti++) { var v0 = 0.14 + ti * 0.2, u0 = 0.08 + hs(kb + q + ti) * 0.25, u1 = 0.55 + hs(kb * 2 + q + ti * 3) * 0.37; sub(ctx, P, u0, u1, v0, v0 + 0.014, col(tc[0], tc[1], tc[2], fk * 0.35, FR, FG, FB, 0.9)); sub(ctx, P, u1, u1 + 0.012, v0, v0 + 0.2, col(tc[0], tc[1], tc[2], fk * 0.35, FR, FG, FB, 0.9)); sub(ctx, P, u1 - 0.015, u1 + 0.03, v0 + 0.19, v0 + 0.235, col(tc[0] * 1.1, tc[1] * 1.1, tc[2] * 1.1, fk * 0.42, FR, FG, FB, 0.95)); glowRect(ctx, P, u1 - 0.015, u1 + 0.03, v0 + 0.19, v0 + 0.235, [Math.min(255, tc[0] * 1.8), Math.min(255, tc[1] * 1.8), Math.min(255, tc[2] * 1.8)], fk, 0.5); sub(ctx, P, u0 - 0.015, u0 + 0.015, v0 - 0.01, v0 + 0.03, col(tc[0], tc[1], tc[2], fk * 0.4, FR, FG, FB, 0.95)); }
            } else if (gk === 1) {   /*칩 패키지: 검은 몸체 + 양쪽 핀 + 1번 핀 표시*/
              sub(ctx, P, 0.28, 0.72, 0.26, 0.74, col(18, 20, 28, fk * 0.55, FR, FG, FB)); sub(ctx, P, 0.32, 0.68, 0.31, 0.69, col(34, 38, 52, fk * 0.5, FR, FG, FB));
              for (var pi = 0; pi < 5; pi++) { var pq = 0.3 + pi * 0.085; sub(ctx, P, 0.16, 0.28, pq, pq + 0.018, col(190, 196, 210, fk * 0.4, FR, FG, FB, 0.9)); sub(ctx, P, 0.72, 0.84, pq, pq + 0.018, col(190, 196, 210, fk * 0.4, FR, FG, FB, 0.9)); }
              sub(ctx, P, 0.34, 0.4, 0.33, 0.39, col(tc[0], tc[1], tc[2], fk * 0.42, FR, FG, FB, 0.95));
            } else {   /*웨이퍼 다이 격자: 둥근 판 위에 바둑판처럼 나뉜 칩들*/
              sub(ctx, P, 0.12, 0.88, 0.12, 0.88, col(26, 30, 44, fk * 0.45, FR, FG, FB));
              for (var gx = 0; gx < 4; gx++) for (var gy = 0; gy < 4; gy++) { if ((gx === 0 || gx === 3) && (gy === 0 || gy === 3)) continue; var ux = 0.17 + gx * 0.17, vy2 = 0.17 + gy * 0.17; sub(ctx, P, ux, ux + 0.14, vy2, vy2 + 0.14, ((gx + gy + kb) % 3 === 0) ? col(tc[0], tc[1], tc[2], fk * 0.3, FR, FG, FB, 0.8) : col(72, 84, 120, fk * 0.3, FR, FG, FB, 0.85)); }
            }
          }
        } else if (h < 0.55) {   //벽을 따라 길게 뻗은 파이프 (수송관)
          var pc2 = PIPE[Math.floor(hh2 * 4)], pk = fk * 0.42;
          sub(ctx, P, 0, 1, 0.08, 0.92, col(pc2[0] * 0.45, pc2[1] * 0.45, pc2[2] * 0.45, pk, FR, FG, FB));
          sub(ctx, P, 0, 1, 0.14, 0.86, col(pc2[0] * 0.8, pc2[1] * 0.8, pc2[2] * 0.8, pk, FR, FG, FB));
          sub(ctx, P, 0, 1, 0.26, 0.46, col(Math.min(255, pc2[0] * 1.3), Math.min(255, pc2[1] * 1.3), Math.min(255, pc2[2] * 1.3), pk, FR, FG, FB, 0.9));   //윤기
          sub(ctx, P, 0, 0.07, 0.04, 0.96, col(40, 44, 56, pk, FR, FG, FB)); sub(ctx, P, 0.5, 0.56, 0.06, 0.94, col(40, 44, 56, pk, FR, FG, FB, 0.85));   //이음·죔쇠
        } else if (h < 0.7) {   //기계 장치 상자: 환기구 줄 + 표시등
          sub(ctx, P, 0.1, 0.9, 0.1, 0.9, col(sh * 34, sh * 40, sh * 60, fk, FR, FG, FB)); sub(ctx, P, 0.14, 0.86, 0.14, 0.86, col(sh * 58, sh * 66, sh * 96, fk, FR, FG, FB));
          for (var vv = 0; vv < 4; vv++) sub(ctx, P, 0.2, 0.7, 0.22 + vv * 0.12, 0.28 + vv * 0.12, col(20, 24, 34, fk, FR, FG, FB, 0.9));
          { var lc = hh2 < 0.5 ? [255, 90, 70] : [90, 255, 160]; sub(ctx, P, 0.74, 0.82, 0.2, 0.3, 'rgba(' + lc[0] + ',' + lc[1] + ',' + lc[2] + ',' + (fk * 0.95).toFixed(3) + ')'); glowRect(ctx, P, 0.74, 0.82, 0.2, 0.3, lc, fk, 0.55); }
        } else if (h < 0.82) {   //가는 배선관 두 줄
          var c1 = PIPE[Math.floor(hh2 * 4)], c2 = PIPE[(Math.floor(hh2 * 4) + 1) % 4];
          sub(ctx, P, 0, 1, 0.16, 0.38, col(c1[0] * 0.85, c1[1] * 0.85, c1[2] * 0.85, fk * 0.9, FR, FG, FB)); sub(ctx, P, 0, 1, 0.2, 0.27, col(255, 255, 255, fk * 0.9, FR, FG, FB, 0.3));
          sub(ctx, P, 0, 1, 0.58, 0.82, col(c2[0] * 0.85, c2[1] * 0.85, c2[2] * 0.85, fk * 0.9, FR, FG, FB)); sub(ctx, P, 0, 1, 0.62, 0.69, col(255, 255, 255, fk * 0.9, FR, FG, FB, 0.3));
          sub(ctx, P, 0.2, 0.26, 0.1, 0.9, col(30, 34, 46, fk, FR, FG, FB, 0.85)); sub(ctx, P, 0.7, 0.76, 0.1, 0.9, col(30, 34, 46, fk, FR, FG, FB, 0.85));
        } else if (h < 0.92) {   //정비 해치 (경고 줄무늬 + 손잡이)
          sub(ctx, P, 0.14, 0.86, 0.1, 0.9, col(sh * 30, sh * 34, sh * 52, fk, FR, FG, FB)); sub(ctx, P, 0.18, 0.82, 0.16, 0.84, col(sh * 62, sh * 70, sh * 100, fk, FR, FG, FB));
          sub(ctx, P, 0.18, 0.82, 0.16, 0.26, col(230, 170, 30, fk * 0.8, FR, FG, FB, 0.85)); glowRect(ctx, P, 0.18, 0.82, 0.16, 0.26, [255, 190, 50], fk, 0.4); sub(ctx, P, 0.46, 0.54, 0.42, 0.62, col(30, 34, 46, fk, FR, FG, FB));
        } else {   //굵은 주 수송관: 마디마다 둥근 띠
          var pc3 = PIPE[Math.floor(hh2 * 4)];
          sub(ctx, P, 0, 1, 0.02, 0.98, col(pc3[0] * 0.4, pc3[1] * 0.4, pc3[2] * 0.4, fk * 0.9, FR, FG, FB)); sub(ctx, P, 0, 1, 0.08, 0.92, col(pc3[0] * 0.75, pc3[1] * 0.75, pc3[2] * 0.75, fk * 0.9, FR, FG, FB));
          sub(ctx, P, 0, 1, 0.22, 0.42, col(Math.min(255, pc3[0] * 1.35), Math.min(255, pc3[1] * 1.35), Math.min(255, pc3[2] * 1.35), fk * 0.9, FR, FG, FB, 0.9));
          sub(ctx, P, 0, 0.12, 0, 1, col(46, 50, 64, fk, FR, FG, FB)); sub(ctx, P, 0.55, 0.62, 0, 1, col(46, 50, 64, fk, FR, FG, FB));
        }
      }
      /*갈림길: 터널 한가운데에 칸막이 벽이 서서 좌우 두 갈래로 나뉨 (시작과 끝은 천장에서 서서히 내려오고 올라감)*/
      var FK = window.__gdFork;
      if (FK && A.s >= FK.fs - 2 && A.s <= FK.fs + FK.len + 2) {
        var ci = 0, fi = 0, k2; for (k2 = 1; k2 < M; k2++) { if (A.pts[k2].y < A.pts[ci].y) ci = k2; if (A.pts[k2].y > A.pts[fi].y) fi = k2; }
        var cj = 0, fj = 0; for (k2 = 1; k2 < M; k2++) { if (B.pts[k2].y < B.pts[cj].y) cj = k2; if (B.pts[k2].y > B.pts[fj].y) fj = k2; }
        var ra = Math.max(0, Math.min(1, Math.min(A.s - FK.fs + 2, FK.fs + FK.len + 2 - A.s) / 5)), rb = Math.max(0, Math.min(1, Math.min(B.s - FK.fs + 2, FK.fs + FK.len + 2 - B.s) / 5));
        function fkp(pf, pc2, r) { return { x: pf.x + (pc2.x - pf.x) * r, y: pf.y + (pc2.y - pf.y) * r }; }
        var a1 = A.pts[fi], a2 = fkp(A.pts[fi], A.pts[ci], ra), b1 = B.pts[fj], b2 = fkp(B.pts[fj], B.pts[cj], rb), wd = Math.max(2, 0.4 * f / B.z);
        ctx.beginPath(); ctx.moveTo(a1.x - wd, a1.y); ctx.lineTo(b1.x - wd, b1.y); ctx.lineTo(b2.x - wd, b2.y); ctx.lineTo(a2.x - wd, a2.y); ctx.closePath();
        ctx.fillStyle = col(96, 108, 136, fk, FR, FG, FB); ctx.fill();
        ctx.beginPath(); ctx.moveTo(a1.x + wd, a1.y); ctx.lineTo(b1.x + wd, b1.y); ctx.lineTo(b2.x + wd, b2.y); ctx.lineTo(a2.x + wd, a2.y); ctx.closePath();
        ctx.fillStyle = col(58, 66, 88, fk, FR, FG, FB); ctx.fill();
        ctx.strokeStyle = col(255, 190, 60, fk * 0.9, FR, FG, FB, 0.9); ctx.lineWidth = Math.max(1, 0.06 * f / B.z); ctx.beginPath(); ctx.moveTo(a2.x, a2.y); ctx.lineTo(b2.x, b2.y); ctx.stroke();   /*칸막이 위쪽 끝 경고선*/
      }
      //단면 뼈대(고리): 일부 고리만 굵게
      if (md === 0 || (idx + i) % 2 === 0) {
        ctx.strokeStyle = col(34 + IR2[0] * 0.4, 38 + IR2[1] * 0.4, 56 + IR2[2] * 0.4, fk, FR, FG, FB, 0.8); ctx.lineWidth = Math.max(1, (md === 0 ? 0.04 : 0.028) * f / A.z);
        ctx.beginPath(); for (var rj = 0; rj < M; rj++) { if (rj === 0) ctx.moveTo(A.pts[rj].x, A.pts[rj].y); else ctx.lineTo(A.pts[rj].x, A.pts[rj].y); } ctx.closePath(); ctx.stroke();
      }
    }
    drawGate(ctx, E.cx, E.cy, er, W, H, t);   /*터널 끝은 항상 이 방사형 관문 모양*/
    //속도감: 빨라질 때 가장자리에서 중심으로 흐르는 빛줄기
    if (g > 1.15) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
      for (var n = 0; n < 16; n++) {
        var a = hs(n * 3.3 + Math.floor(t / 7)) * 6.283, r0 = W * (0.25 + hs(n * 1.9 + Math.floor(t / 7)) * 0.4), r1 = r0 + W * 0.18 * (g - 1);
        ctx.strokeStyle = 'rgba(190,225,255,' + (0.1 + 0.18 * (g - 1.15)) + ')'; ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(vx + Math.cos(a) * r0, vy + Math.sin(a) * r0 * 0.8); ctx.lineTo(vx + Math.cos(a) * r1, vy + Math.sin(a) * r1 * 0.8); ctx.stroke();
      }
      ctx.restore();
    }
    lampSm += (Math.min(1, lampAcc / 14) - lampSm) * 0.08; ctx.fillStyle = 'rgba(3,4,12,' + (0.42 - lampSm * 0.22).toFixed(3) + ')'; ctx.fillRect(-W, -H, W * 3, H * 3);   /*전체를 한층 어둡고 음침하게*/
    if (lampSm > 0.05) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(190,205,240,' + (lampSm * 0.07).toFixed(3) + ')'; ctx.fillRect(-W, -H, W * 3, H * 3); ctx.restore(); }   /*벽 조명 덕에 터널이 은은히 밝아짐*/
    /*진공 느낌: 중력 없이 천천히 떠다니는 먼지·얼음 알갱이(바람이 없으니 느리고 곧게 흐름)*/
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (var dn = 0, DN = LITE ? 14 : 34; dn < DN; dn++) {
      var dx = ((hs(dn * 7.1) * W + t * (hs(dn * 3.3) - 0.5) * 0.45 + vx * 0.02 * (1 + hs(dn))) % W + W) % W, dy = ((hs(dn * 5.7) * H + t * (hs(dn * 2.1) - 0.3) * 0.3) % H + H) % H, dr = hs(dn * 9.9) * 1.6 + 0.6, da = 0.12 + 0.28 * (0.5 + 0.5 * Math.sin(t * 0.03 + dn * 1.7));
      ctx.fillStyle = 'rgba(205,220,255,' + da.toFixed(3) + ')'; ctx.beginPath(); ctx.arc(dx, dy, dr, 0, 6.2832); ctx.fill();
      if (dr > 1.7) { ctx.strokeStyle = 'rgba(205,220,255,' + (da * 0.6).toFixed(3) + ')'; ctx.lineWidth = 0.7; ctx.beginPath(); ctx.moveTo(dx - dr * 2.4, dy); ctx.lineTo(dx + dr * 2.4, dy); ctx.moveTo(dx, dy - dr * 2.4); ctx.lineTo(dx, dy + dr * 2.4); ctx.stroke(); }   /*반짝이는 얼음 결정*/
    }
    ctx.restore();
    ctx.restore();
    //다른 파일(적·터빈·보스)이 쓰는 정보
    var cosr = Math.cos(rot), sinr = Math.sin(rot);
    function rotP(x, y) { var ddx = x - vx, ddy = y - vy; return { x: vx + ddx * cosr - ddy * sinr, y: vy + ddx * sinr + ddy * cosr }; }
    var farI = Math.floor(N * 0.62);
    window.__gdTunnelView = {
      vx: vx, vy: vy, f: f, spd: g, travel: travel, pAt: pv, rot: rot, dz: DZ, HW: HW, HT: HT, CAMH: CAMH, mode: wmode(travel + 3), rings: rings,
      gx: rotP(rings[farI].cx, rings[farI].cy).x, gy: rotP(rings[farI].cx, rings[farI].cy).y, gz: rings[farI].z,
      //터널 안쪽 깊이 z(가까울수록 작음), 가로 x(-1~1: 왼벽~오른벽), 세로 y(0 바닥 ~ 1 천장) 위치를 화면 좌표로
      at: function (z, x, y) {
        var j = 0; while (j < N - 1 && rings[j + 1].z < z) j++;
        var A = rings[j], B = rings[j + 1], k = B.z === A.z ? 0 : Math.max(0, Math.min(1, (z - A.z) / (B.z - A.z)));
        var oxx = mix(A.ox, B.ox, k), oyy = mix(A.oy, B.oy, k), zz = Math.max(0.1, z);
        var px = vx + (oxx + (x || 0) * HW) / zz * f, py = vy + (CAMH - (oyy + (y == null ? 0.5 : y) * HT)) / zz * f, p = rotP(px, py);
        return { x: p.x, y: p.y, s: f / zz, rot: rot };
      }
    };
  }
  G.drawTunnel = drawTunnel;
  //(멀티) 터널 이동 거리도 함께 주고받음
  var oGet = G.bgGet, oSet = G.bgSet;
  G.bgGet = function () { var a = oGet ? oGet() : []; a[11] = travel; a[12] = lastT; return a; };
  G.bgSet = function (a) { if (oSet) oSet(a); if (a && a[11] != null) { travel = G.bgBlend ? G.bgBlend(travel, a[11], 0.8) : a[11] } };
  var old = G.resetFactory; G.resetFactory = function () { travel = 0; lastT = -1; if (old) old.apply(G, arguments); };
})();
