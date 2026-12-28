/* 스테이지 08 배경: 콜로니 외벽 - 궤도 낙하 구역 (GDCity.drawOrbit)
   - 콜로니 바깥 선체 위를 낮게 날아감: 바닥은 선체 장갑판(이음매·경고 표시), 양옆은 원통 선체가 아래로 휘어 사라짐
   - 위는 우주(별), 앞쪽 지평선 너머로 지구가 떠오름 -> 스테이지가 진행될수록 지구가 점점 커짐 (콜로니가 지구로 떨어지는 중)
   - 선체 위 거대한 아치 골조, 옆으로 펼친 태양 전지판, 안테나 기둥, 찢어진 선체 틈에서 새어 나오는 공기(하얀 분출)와 붉은 비상등
   - 부서진 장갑판 조각이 빙글빙글 돌며 날아옴. 화면 기울기(window.__gdOrbitTilt)는 스테이지 파일이 정함
   - 다른 파일이 쓰도록 window.__gdOrbitView 공개: at(z, x, y), travel, earth(지구 크기 0~1) */
(function () {
  var G = window.GDCity;
  if (!G) return;
  var travel = 0, lastT = -1, vents = [], junk = [], EARTH = null, STARS = null, tiltS = 0;
  var HW = 2.0, HT = 3.0, CAMH = 1.15, ZF = 42, ZN = 0.42, RD = 2.6, WX = 3.0;
  var FOG = [8, 12, 22];
  function hs(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function vis(z) { return Math.max(0, Math.min(1, Math.exp(-(z - 1) / 15))); }
  function fogc(c, v) { return 'rgb(' + Math.round(FOG[0] + (c[0] - FOG[0]) * v) + ',' + Math.round(FOG[1] + (c[1] - FOG[1]) * v) + ',' + Math.round(FOG[2] + (c[2] - FOG[2]) * v) + ')'; }
  function shade(c, k) { return [c[0] * k, c[1] * k, c[2] * k]; }
  function poly4(ctx, a, b, c, d, col) { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.closePath(); ctx.fill(); }
  //지구 그림 (한 번만 그려 둠): 바다 + 대륙 + 구름 + 밤쪽 그림자 + 대기 테
  function makeEarth() {
    var N = 640, cv = document.createElement('canvas'); cv.width = cv.height = N; var c = cv.getContext('2d'), R = N * 0.46, C = N / 2, i;
    c.save(); c.beginPath(); c.arc(C, C, R, 0, 6.2832); c.clip();
    var og = c.createRadialGradient(C - R * 0.3, C - R * 0.35, R * 0.1, C, C, R); og.addColorStop(0, '#4a90d8'); og.addColorStop(0.7, '#1f5a9e'); og.addColorStop(1, '#0d2c58');
    c.fillStyle = og; c.fillRect(0, 0, N, N);
    for (i = 0; i < 26; i++) {   //대륙: 겹친 얼룩
      var cx = C + (hs(i * 3.1) - 0.5) * R * 1.7, cy = C + (hs(i * 7.7) - 0.5) * R * 1.5, rr = R * (0.06 + hs(i * 1.9) * 0.2);
      c.fillStyle = i % 3 ? 'rgba(62,84,50,.8)' : 'rgba(110,96,66,.75)'; c.beginPath();
      for (var k = 0; k < 9; k++) { var a = k / 9 * 6.2832, q = rr * (0.6 + hs(i * 13 + k) * 0.6); c.lineTo(cx + Math.cos(a) * q, cy + Math.sin(a) * q * 0.8); }
      c.closePath(); c.fill();
    }
    c.lineCap = 'round';
    for (i = 0; i < 60; i++) {   //구름 띠
      var y = C + (hs(i * 5.3) - 0.5) * R * 1.9, x = C + (hs(i * 2.7) - 0.5) * R * 1.9, L = R * (0.1 + hs(i * 4.1) * 0.35);
      c.strokeStyle = 'rgba(240,246,255,' + (0.12 + hs(i * 9.1) * 0.3).toFixed(3) + ')'; c.lineWidth = R * (0.006 + hs(i * 6.6) * 0.018);
      c.beginPath(); c.moveTo(x - L / 2, y); c.quadraticCurveTo(x, y - L * 0.15 * (hs(i) - 0.5), x + L / 2, y + L * 0.08); c.stroke();
    }
    var sg = c.createLinearGradient(C - R * 0.7, C - R * 0.7, C + R * 0.8, C + R * 0.8); sg.addColorStop(0, 'rgba(0,0,10,0)'); sg.addColorStop(0.55, 'rgba(0,0,10,.1)'); sg.addColorStop(1, 'rgba(0,2,12,.8)');
    c.fillStyle = sg; c.fillRect(0, 0, N, N);   //밤쪽 그림자
    c.restore();
    var ag = c.createRadialGradient(C, C, R * 0.94, C, C, R * 1.08); ag.addColorStop(0, 'rgba(120,190,255,0)'); ag.addColorStop(0.35, 'rgba(120,190,255,.55)'); ag.addColorStop(1, 'rgba(80,150,255,0)');
    c.fillStyle = ag; c.fillRect(0, 0, N, N);   //대기 테
    return cv;
  }
  function makeStars(W, H) {
    var cv = document.createElement('canvas'); cv.width = Math.ceil(W * 1.6); cv.height = Math.ceil(H * 1.2); var c = cv.getContext('2d');
    for (var i = 0; i < 380; i++) { var b = hs(i * 1.3); c.fillStyle = 'rgba(' + (200 + Math.floor(55 * hs(i * 2.2))) + ',' + (210 + Math.floor(40 * b)) + ',255,' + (0.3 + b * 0.7).toFixed(2) + ')'; var r = b > 0.95 ? 1.8 : (b > 0.8 ? 1.2 : 0.8); c.fillRect(hs(i * 3.7) * cv.width, hs(i * 5.9) * cv.height, r, r); }
    cv.__w = W; cv.__h = H; return cv;
  }

  function drawOrbit(ctx, W, H, vx, vy, speed, t, roll, zoom) {
    if (!(W > 2 && H > 2)) return;
    var LITE = !!window.__gdNatLite;
    if (lastT < 0 || t < lastT - 5) { travel = 0; vents.length = 0; junk.length = 0; }
    lastT = t;
    var sp = (speed || 0.05) / 0.05;
    travel += 0.06 * sp;
    if (!EARTH) EARTH = makeEarth();
    if (!STARS || STARS.__w !== W || STARS.__h !== H) STARS = makeStars(W, H);
    var tg = window.__gdOrbitTilt || 0; tiltS += (tg - tiltS) * 0.04;
    var f = W * 0.6 * (zoom || 1), rot = (roll || 0) + tiltS;
    function P(X, Y, z) { var zz = Math.max(0.05, z); return { x: vx + X / zz * f, y: vy + (CAMH - Y) / zz * f, s: f / zz }; }
    var pad = W * 0.5, i, k;
    ctx.save();
    ctx.translate(vx, vy); ctx.rotate(rot); ctx.translate(-vx, -vy);
    ctx.fillStyle = '#03050c'; ctx.fillRect(-pad, -pad, W + pad * 2, H + pad * 2);
    ctx.drawImage(STARS, -W * 0.3 - (travel * 0.4) % 1, -H * 0.1);
    //지구: 지평선 아래에서 떠오름. 진행할수록 커짐 (window.__gdOrbitEarth 0~1)
    var ek = Math.max(0, Math.min(1, window.__gdOrbitEarth || 0)), ER = f * (0.36 + ek * 1.1), ecy = vy + ER * (0.3 + ek * 0.25);
    ctx.save(); ctx.translate(vx + f * 0.08, ecy); ctx.rotate(t * 0.00012); ctx.drawImage(EARTH, -ER / 0.92, -ER / 0.92, ER * 2 / 0.92, ER * 2 / 0.92); ctx.restore();
    var hz = ctx.createLinearGradient(0, vy - f * 0.12, 0, vy + f * 0.05); hz.addColorStop(0, 'rgba(90,160,255,0)'); hz.addColorStop(0.7, 'rgba(90,160,255,' + (0.12 + ek * 0.18).toFixed(3) + ')'); hz.addColorStop(1, 'rgba(90,160,255,0)');
    ctx.fillStyle = hz; ctx.fillRect(-pad, vy - f * 0.12, W + pad * 2, f * 0.17);   //대기 빛 번짐
    //선체 구간
    var segs = [ZF], r0 = Math.ceil((travel + ZN) / RD), r1 = Math.floor((travel + ZF) / RD);
    for (k = r1; k >= r0; k--) segs.push(k * RD - travel);
    segs.push(ZN);
    for (i = 0; i < segs.length - 1; i++) {
      var zA = segs[i], zB = segs[i + 1]; if (zA - zB < 0.001) continue;
      var id = Math.round((zA + travel) / RD), vA = vis(zA), vB = vis(zB), vm = (vA + vB) / 2, alt = (id % 2) ? 1 : 0.9, brk = hs(id * 3.3) < 0.18;
      var LA = P(-WX, 0, zA), RA = P(WX, 0, zA), LB = P(-WX, 0, zB), RB = P(WX, 0, zB);
      var LA2 = P(-WX * 1.7, -1.6, zA), RA2 = P(WX * 1.7, -1.6, zA), LB2 = P(-WX * 1.7, -1.6, zB), RB2 = P(WX * 1.7, -1.6, zB);
      ctx.globalAlpha = Math.min(1, vm * 1.4);
      poly4(ctx, LA2, LA, LB, LB2, fogc(shade([52, 56, 64], alt * 0.7), vm));   //휘어 내려가는 왼쪽 선체
      poly4(ctx, RA, RA2, RB2, RB, fogc(shade([60, 64, 72], alt * 0.8), vm));   //오른쪽 선체 (지구 빛 받는 쪽)
      for (k = 0; k < 5; k++) { var xa = -WX + k * WX * 0.4, xb = xa + WX * 0.4, sh = alt * (0.86 + hs(id * 7 + k) * 0.2); poly4(ctx, P(xa, 0, zA), P(xb, 0, zA), P(xb, 0, zB), P(xa, 0, zB), fogc(shade([74, 78, 88], sh), vm)); }   //선체 바닥 (장갑판마다 명암이 조금씩 다름)
      ctx.globalAlpha = 1;
      if (LB.s * RD > 6) hullDetail(ctx, P, zA, zB, id, vm, t, brk, LITE);
      if (id % 4 === 0 && zA < ZF) arch(ctx, P, zA, vA, id, t);
      if (id % 3 === 1 && zA < ZF) panels(ctx, P, zA, vA, id);
    }
    //선체 틈 공기 분출
    for (i = vents.length - 1; i >= 0; i--) {
      var v = vents[i]; v.t++; var zv = v.s - travel; if (zv < 0.5 || v.t > v.life) { vents.splice(i, 1); continue; }
      var pv = P(v.X + v.t * v.dx, v.t * 0.03, zv), rr = (0.15 + v.t * 0.012) * pv.s, a = (1 - v.t / v.life) * 0.45 * vis(zv), g = ctx.createRadialGradient(pv.x, pv.y, 0, pv.x, pv.y, rr);
      g.addColorStop(0, 'rgba(230,240,255,' + a.toFixed(3) + ')'); g.addColorStop(1, 'rgba(200,220,255,0)'); ctx.fillStyle = g; ctx.fillRect(pv.x - rr, pv.y - rr, rr * 2, rr * 2);
    }
    //떠다니는 선체 파편
    if (junk.length < (LITE ? 6 : 12) && Math.random() < 0.05) junk.push({ s: travel + 26 + Math.random() * 12, X: (Math.random() - 0.5) * WX * 3, Y: 0.6 + Math.random() * 2.6, dx: (Math.random() - 0.5) * 0.01, r: Math.random() * 6, vr: (Math.random() - 0.5) * 0.06, sz: 0.12 + Math.random() * 0.3, sh: Math.floor(Math.random() * 3) });
    for (i = junk.length - 1; i >= 0; i--) {
      var j = junk[i]; j.r += j.vr; j.X += j.dx; j.s -= 0.03; var zj = j.s - travel; if (zj < 0.6) { junk.splice(i, 1); continue; }
      var pj = P(j.X, j.Y, zj), q = j.sz * pj.s, vj = vis(zj); if (q < 0.6) continue;
      ctx.save(); ctx.translate(pj.x, pj.y); ctx.rotate(j.r); ctx.globalAlpha = Math.min(1, vj * 1.3);
      ctx.fillStyle = j.sh === 0 ? '#5a5e66' : (j.sh === 1 ? '#3e4148' : '#6a6458'); ctx.beginPath(); ctx.moveTo(-q, -q * 0.4); ctx.lineTo(q * 0.7, -q * 0.6); ctx.lineTo(q, q * 0.3); ctx.lineTo(-q * 0.3, q * 0.55); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(160,200,255,.35)'; ctx.lineWidth = Math.max(1, q * 0.06); ctx.beginPath(); ctx.moveTo(-q, -q * 0.4); ctx.lineTo(q * 0.7, -q * 0.6); ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
    var vg = ctx.createRadialGradient(W / 2, H * 0.45, Math.min(W, H) * 0.38, W / 2, H * 0.5, Math.max(W, H) * 0.8);
    vg.addColorStop(0, 'rgba(0,2,8,0)'); vg.addColorStop(1, 'rgba(0,2,8,.55)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);

    var cosr = Math.cos(rot), sinr = Math.sin(rot);
    function rotP(x, y) { var ddx = x - vx, ddy = y - vy; return { x: vx + ddx * cosr - ddy * sinr, y: vy + ddx * sinr + ddy * cosr }; }
    window.__gdOrbitView = {
      vx: vx, vy: vy, f: f, travel: travel, rot: rot, HW: HW, HT: HT, earth: ek,
      at: function (z, x, y) { var p = P((x || 0) * HW, (y == null ? 0.5 : y) * HT, z), r = rotP(p.x, p.y); return { x: r.x, y: r.y, s: p.s, rot: rot }; },
      fog: function (z) { return vis(z); }
    };
    //분출 생성: 부서진 구간에서만
    if (Math.random() < (LITE ? 0.05 : 0.1)) { var zz = 3 + Math.random() * 20, sid = Math.round((zz + travel) / RD); if (hs(sid * 3.3) < 0.18) vents.push({ s: zz + travel, X: (hs(sid * 5.1) - 0.5) * WX * 1.4, dx: (Math.random() - 0.5) * 0.01, t: 0, life: 50 + Math.random() * 30 }); }
  }
  //장갑판 이음매·경고 표시·찢어진 틈(붉은 비상등)
  function hullDetail(ctx, P, zA, zB, id, v, t, brk, LITE) {
    var zm = (zA + zB) / 2, k;
    ctx.strokeStyle = fogc([30, 32, 38], v); ctx.lineWidth = Math.max(1, P(0, 0, zA).s * 0.02);
    ctx.beginPath(); var a = P(-WX, 0, zA), b = P(WX, 0, zA); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
    for (k = -2; k <= 2; k++) { var p0 = P(k * WX / 2.5, 0, zA), p1 = P(k * WX / 2.5, 0, zB); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); }
    ctx.stroke();
    if (id % 5 === 2) { ctx.fillStyle = fogc([180, 140, 40], v); var q0 = P(-WX * 0.95, 0, zA - 0.1), q1 = P(-WX * 0.8, 0, zA - 0.1), q2 = P(-WX * 0.8, 0, zB + 0.1), q3 = P(-WX * 0.95, 0, zB + 0.1); poly4(ctx, q0, q1, q2, q3, ctx.fillStyle); poly4(ctx, P(WX * 0.8, 0, zA - 0.1), P(WX * 0.95, 0, zA - 0.1), P(WX * 0.95, 0, zB + 0.1), P(WX * 0.8, 0, zB + 0.1), ctx.fillStyle); }
    if (brk) {   //찢어진 틈: 검은 구멍 + 말려 올라간 판 + 붉은 비상등
      var bx = (hs(id * 5.1) - 0.5) * WX * 1.4, w = 0.5 + hs(id * 2.9) * 0.5, c0 = P(bx - w, 0, zm + 0.5), c1 = P(bx + w * 0.6, 0, zm + 0.7), c2 = P(bx + w, 0, zm - 0.4), c3 = P(bx - w * 0.5, 0, zm - 0.6);
      poly4(ctx, c0, c1, c2, c3, fogc([4, 4, 8], v));
      var lp = P(bx + w * 0.6, 0.35, zm + 0.7); ctx.fillStyle = fogc([96, 98, 106], v); ctx.beginPath(); ctx.moveTo(c1.x, c1.y); ctx.lineTo(lp.x, lp.y); ctx.lineTo(c2.x, c2.y); ctx.closePath(); ctx.fill();
      if (!LITE && Math.sin(t * 0.2 + id) > 0) { var e = P(bx - w, 0.05, zm), r = Math.max(2, e.s * 0.08), g = ctx.createRadialGradient(e.x, e.y, 0, e.x, e.y, r * 3); g.addColorStop(0, 'rgba(255,60,40,' + (0.9 * v).toFixed(3) + ')'); g.addColorStop(1, 'rgba(255,40,20,0)'); ctx.fillStyle = g; ctx.fillRect(e.x - r * 3, e.y - r * 3, r * 6, r * 6); }
    }
  }
  //선체 위 아치 골조 (머리 위로 지나감) + 꼭대기 표시등
  function arch(ctx, P, z, v, id, t) {
    var L0 = P(-WX * 0.92, 0, z), L1 = P(-WX * 0.92, 3.4, z), R0 = P(WX * 0.92, 0, z), R1 = P(WX * 0.92, 3.4, z), w = Math.max(2, L0.s * 0.22);
    ctx.save(); ctx.globalAlpha = Math.min(1, v * 1.3); ctx.strokeStyle = fogc([70, 74, 82], v); ctx.lineWidth = w; ctx.lineJoin = 'miter';
    ctx.beginPath(); ctx.moveTo(L0.x, L0.y); ctx.lineTo(L1.x, L1.y); ctx.lineTo(R1.x, R1.y); ctx.lineTo(R0.x, R0.y); ctx.stroke();
    ctx.strokeStyle = fogc([30, 32, 38], v); ctx.lineWidth = Math.max(1, w * 0.25); ctx.beginPath();
    for (var k = 0; k < 6; k++) { var a = P(-WX * 0.92 + k * WX * 0.368, 3.4, z), b = P(-WX * 0.92 + (k + 0.5) * WX * 0.368, 3.1, z); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); }
    ctx.stroke();
    if (Math.sin(t * 0.12 + id) > 0.2) { var p = P(0, 3.55, z), r = Math.max(2, p.s * 0.1), g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 3); g.addColorStop(0, 'rgba(255,90,60,' + (0.9 * v).toFixed(3) + ')'); g.addColorStop(1, 'rgba(255,60,30,0)'); ctx.fillStyle = g; ctx.fillRect(p.x - r * 3, p.y - r * 3, r * 6, r * 6); }
    ctx.restore();
  }
  //옆으로 펼친 태양 전지판 (일부는 부서져 기울어짐)
  function panels(ctx, P, z, v, id) {
    var sd = id % 2 ? 1 : -1, br = hs(id * 7.3) < 0.3, y = br ? -0.2 : 0.25;
    var a = P(sd * WX * 1.25, 0.1, z + 0.6), b = P(sd * WX * 3.6, y, z + 0.6), c = P(sd * WX * 3.6, y + (br ? -0.6 : 0), z - 0.6), d = P(sd * WX * 1.25, 0.1, z - 0.6);
    ctx.save(); ctx.globalAlpha = Math.min(1, v * 1.3);
    poly4(ctx, a, b, c, d, fogc([30, 50, 96], v));
    ctx.strokeStyle = fogc([110, 140, 190], v); ctx.lineWidth = Math.max(1, a.s * 0.015); ctx.beginPath();
    for (var k = 1; k < 6; k++) { var q0 = { x: a.x + (b.x - a.x) * k / 6, y: a.y + (b.y - a.y) * k / 6 }, q1 = { x: d.x + (c.x - d.x) * k / 6, y: d.y + (c.y - d.y) * k / 6 }; ctx.moveTo(q0.x, q0.y); ctx.lineTo(q1.x, q1.y); }
    ctx.stroke();
    var m = P(sd * WX * 1.2, 0, z), m2 = P(sd * WX * 1.2, 1.6, z); ctx.strokeStyle = fogc([80, 84, 92], v); ctx.lineWidth = Math.max(1, m.s * 0.06); ctx.beginPath(); ctx.moveTo(m.x, m.y); ctx.lineTo(m2.x, m2.y); ctx.stroke();   //안테나 기둥
    ctx.restore();
  }
  G.drawOrbit = drawOrbit;
  G.drawOrbit.__buf = true;
  var oGet = G.bgGet, oSet = G.bgSet;
  G.bgGet = function () { var a = oGet ? oGet() : []; a[17] = travel; return a; };
  G.bgSet = function (a) { if (oSet) oSet(a); if (a && a[17] != null) { travel = G.bgBlend ? G.bgBlend(travel, a[17], 0.8) : a[17]; } };
  var old = G.resetFactory; G.resetFactory = function () { travel = 0; lastT = -1; vents.length = 0; junk.length = 0; if (old) old.apply(G, arguments); };
})();
