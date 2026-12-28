/* 스테이지 07 배경: M.A.I 의 전투 기체 생산 공장 (GDCity.drawForge)
   - 거대한 격납고 홀: 양옆 강철 벽, 높은 천장의 크레인 레일(갠트리), 줄지어 매달린 미완성 기체 실루엣
   - 바닥에는 컨베이어 벨트 세 줄이 플레이어 쪽으로 흘러옴 (벨트 판이 앞으로 움직임). 벨트 사이 노란·검정 경고 띠
   - 벽의 용광로 창(주황 불빛), 용접 불꽃이 튀는 로봇 팔 실루엣, 천장에서 떨어지는 불티, 바닥에서 뿜는 증기
   - 다른 파일(적·보스)이 쓰도록 window.__gdForgeView 공개: at(z, x, y) = 깊이 z, 가로 x(-1~1), 높이 y(0 바닥 ~ 1) 의 화면 위치,
     belt = 벨트가 지금까지 흘러온 거리 (벨트 위 물체는 travel 보다 빨리 다가옴) */
(function () {
  var G = window.GDCity;
  if (!G) return;
  var travel = 0, belt = 0, lastT = -1, sparks = [], steam = [];
  var HW = 2.0, HT = 3.0, CAMH = 1.15, ZF = 44, ZN = 0.42, RD = 2.4, WX = 2.6, TOP = 3.6;
  var FOG = [22, 16, 14];
  var LANES = [-1.15, 0, 1.15], LW = 0.42, BELT_SPD = 0.045;
  function hs(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function vis(z) { return Math.max(0, Math.min(1, Math.exp(-(z - 1) / 17))); }
  function fogc(c, v) { return 'rgb(' + Math.round(FOG[0] + (c[0] - FOG[0]) * v) + ',' + Math.round(FOG[1] + (c[1] - FOG[1]) * v) + ',' + Math.round(FOG[2] + (c[2] - FOG[2]) * v) + ')'; }
  function shade(c, k) { return [c[0] * k, c[1] * k, c[2] * k]; }
  function poly4(ctx, a, b, c, d, col) { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.closePath(); ctx.fill(); }

  function drawForge(ctx, W, H, vx, vy, speed, t, roll, zoom) {
    if (!(W > 2 && H > 2)) return;
    var LITE = !!window.__gdNatLite;
    if (lastT < 0 || t < lastT - 5) { travel = 0; belt = 0; sparks.length = 0; steam.length = 0; }
    lastT = t;
    var sp = (speed || 0.05) / 0.05;
    travel += 0.055 * sp; belt += (0.055 + BELT_SPD) * sp;
    var f = W * 0.6 * (zoom || 1), rot = (roll || 0);
    function P(X, Y, z) { var zz = Math.max(0.05, z); return { x: vx + X / zz * f, y: vy + (CAMH - Y) / zz * f, s: f / zz }; }
    var pad = W * 0.45, i, k;
    ctx.save();
    ctx.translate(vx, vy); ctx.rotate(rot); ctx.translate(-vx, -vy);
    ctx.fillStyle = 'rgb(' + FOG.join(',') + ')'; ctx.fillRect(-pad, -pad, W + pad * 2, H + pad * 2);
    //홀 끝: 거대한 용광로 문에서 새어 나오는 주황 불빛
    var eg = ctx.createRadialGradient(vx, vy + f * 0.02, 0, vx, vy, f * 0.42); eg.addColorStop(0, 'rgba(255,150,60,.55)'); eg.addColorStop(0.4, 'rgba(200,80,30,.2)'); eg.addColorStop(1, 'rgba(120,40,20,0)');
    ctx.fillStyle = eg; ctx.fillRect(vx - f * 0.45, vy - f * 0.45, f * 0.9, f * 0.9);
    //구간(늑골 프레임) 앞으로 흘러옴
    var segs = [ZF], r0 = Math.ceil((travel + ZN) / RD), r1 = Math.floor((travel + ZF) / RD);
    for (k = r1; k >= r0; k--) segs.push(k * RD - travel);
    segs.push(ZN);
    for (i = 0; i < segs.length - 1; i++) {
      var zA = segs[i], zB = segs[i + 1]; if (zA - zB < 0.001) continue;
      var id = Math.round((zA + travel) / RD), vA = vis(zA), vB = vis(zB), vm = (vA + vB) / 2, alt = (id % 2) ? 1 : 0.86;
      var LA0 = P(-WX, 0, zA), LA1 = P(-WX, TOP, zA), RA0 = P(WX, 0, zA), RA1 = P(WX, TOP, zA), LB0 = P(-WX, 0, zB), LB1 = P(-WX, TOP, zB), RB0 = P(WX, 0, zB), RB1 = P(WX, TOP, zB);
      poly4(ctx, LA1, RA1, RB1, LB1, fogc(shade([34, 30, 30], alt), vm));   //천장
      poly4(ctx, LA0, RA0, RB0, LB0, fogc(shade([46, 42, 38], alt), vm));   //바닥
      poly4(ctx, LA0, LA1, LB1, LB0, fogc(shade([58, 52, 48], alt), vm));   //왼쪽 벽
      poly4(ctx, RA0, RA1, RB1, RB0, fogc(shade([54, 48, 44], alt), vm));   //오른쪽 벽
      if (LB0.s * RD > 6) wallDetail(ctx, P, zA, zB, id, vm, t, LITE);
      if (zA < ZF) frame(ctx, P, zA, id, vA, t);
    }
    //컨베이어 벨트 세 줄
    for (k = 0; k < LANES.length; k++) drawBelt(ctx, P, LANES[k], t, LITE);
    //천장 크레인 레일에 매달린 미완성 기체 실루엣 (멀리서 천천히 다가옴)
    hangers(ctx, P, t);
    //불티: 천장 용접점에서 떨어짐
    if (Math.random() < (LITE ? 0.2 : 0.4)) { var sz = travel + 3 + Math.random() * 18, sxw = (Math.random() < 0.5 ? -1 : 1) * (0.6 + Math.random() * 1.8); for (k = 0; k < 4 && sparks.length < (LITE ? 60 : 120); k++) sparks.push({ s: sz, X: sxw + (Math.random() - 0.5) * 0.2, Y: TOP * 0.85, vx: (Math.random() - 0.5) * 0.02, vy: -Math.random() * 0.01, life: 40 + Math.random() * 30 }); }
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    for (i = sparks.length - 1; i >= 0; i--) {
      var s = sparks[i]; s.vy -= 0.0035; s.X += s.vx; s.Y += s.vy; s.life--;
      var z = s.s - travel; if (z < 0.4 || s.Y < 0 || s.life <= 0) { sparks.splice(i, 1); continue; }
      var p0 = P(s.X, s.Y, z), p1 = P(s.X - s.vx * 3, s.Y - s.vy * 3, z), v = vis(z);
      ctx.strokeStyle = 'rgba(255,' + (170 + Math.floor(60 * (s.life / 70))) + ',90,' + (0.9 * v).toFixed(3) + ')'; ctx.lineWidth = Math.max(1, p0.s * 0.012);
      ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
    }
    ctx.restore();
    //바닥 증기 (벨트 사이 배출구)
    if (Math.random() < (LITE ? 0.03 : 0.06)) steam.push({ s: travel + 4 + Math.random() * 16, X: (Math.random() < 0.5 ? -1 : 1) * 0.58 * (Math.random() < 0.5 ? 1 : 2.1), r: 0.2, a: 0.35, t: 0 });
    for (i = steam.length - 1; i >= 0; i--) {
      var st = steam[i]; st.t++; st.r += 0.012; st.a -= 0.004;
      var zs = st.s - travel; if (st.a <= 0 || zs < 0.5) { steam.splice(i, 1); continue; }
      var ps = P(st.X, st.t * 0.02, zs), rr = st.r * ps.s, g = ctx.createRadialGradient(ps.x, ps.y, 0, ps.x, ps.y, rr);
      g.addColorStop(0, 'rgba(200,190,180,' + (st.a * vis(zs)).toFixed(3) + ')'); g.addColorStop(1, 'rgba(200,190,180,0)'); ctx.fillStyle = g; ctx.fillRect(ps.x - rr, ps.y - rr, rr * 2, rr * 2);
    }
    //먼 곳 연기·열기
    var fg = ctx.createLinearGradient(0, vy - H * 0.18, 0, vy + H * 0.14);
    fg.addColorStop(0, 'rgba(' + FOG.join(',') + ',0)'); fg.addColorStop(0.55, 'rgba(60,30,20,.55)'); fg.addColorStop(1, 'rgba(' + FOG.join(',') + ',0)');
    ctx.fillStyle = fg; ctx.fillRect(-pad, vy - H * 0.18, W + pad * 2, H * 0.32);
    ctx.restore();
    var vg = ctx.createRadialGradient(W / 2, H * 0.45, Math.min(W, H) * 0.35, W / 2, H * 0.5, Math.max(W, H) * 0.8);
    vg.addColorStop(0, 'rgba(10,4,2,0)'); vg.addColorStop(1, 'rgba(10,4,2,.6)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);

    var cosr = Math.cos(rot), sinr = Math.sin(rot);
    function rotP(x, y) { var ddx = x - vx, ddy = y - vy; return { x: vx + ddx * cosr - ddy * sinr, y: vy + ddx * sinr + ddy * cosr }; }
    window.__gdForgeView = {
      vx: vx, vy: vy, f: f, travel: travel, belt: belt, beltSpd: BELT_SPD, rot: rot, HW: HW, HT: HT, lanes: LANES,
      at: function (z, x, y) { var p = P((x || 0) * HW, (y == null ? 0.5 : y) * HT, z), r = rotP(p.x, p.y); return { x: r.x, y: r.y, s: p.s, rot: rot }; },
      fog: function (z) { return vis(z); }
    };
  }
  //철골 프레임: 바닥 -> 벽 -> 천장 + 천장 크레인 레일
  function frame(ctx, P, z, id, v, t) {
    var a = P(-WX, 0, z), b = P(-WX, TOP, z), c = P(WX, TOP, z), d = P(WX, 0, z), w = Math.max(1, a.s * 0.14);
    ctx.lineJoin = 'miter'; ctx.strokeStyle = fogc([74, 64, 56], v); ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.stroke();
    ctx.strokeStyle = fogc([130, 110, 90], v); ctx.lineWidth = Math.max(1, w * 0.16); ctx.stroke();
    //천장 크레인 레일 (가로 들보)
    var g1 = P(-WX, TOP * 0.9, z), g2 = P(WX, TOP * 0.9, z); ctx.strokeStyle = fogc([40, 36, 34], v); ctx.lineWidth = Math.max(1, a.s * 0.09); ctx.beginPath(); ctx.moveTo(g1.x, g1.y); ctx.lineTo(g2.x, g2.y); ctx.stroke();
    if (w > 5) { ctx.strokeStyle = 'rgba(220,170,40,' + (0.5 * v).toFixed(3) + ')'; ctx.lineWidth = Math.max(1, w * 0.12); ctx.setLineDash([w * 0.6, w * 0.6]); ctx.beginPath(); ctx.moveTo(g1.x, g1.y + w * 0.3); ctx.lineTo(g2.x, g2.y + w * 0.3); ctx.stroke(); ctx.setLineDash([]); }
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    if (id % 2 === 0) [P(-WX * 0.55, TOP * 0.88, z), P(WX * 0.55, TOP * 0.88, z)].forEach(function (p) { var r = Math.max(2, p.s * 0.14), g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 3); g.addColorStop(0, 'rgba(255,220,170,' + (0.8 * v).toFixed(3) + ')'); g.addColorStop(1, 'rgba(255,150,60,0)'); ctx.fillStyle = g; ctx.fillRect(p.x - r * 3, p.y - r * 3, r * 6, r * 6); });
    if ((id + Math.floor(t / 8)) % 9 === 0) [P(-WX, 0.3, z), P(WX, 0.3, z)].forEach(function (p) { var r = Math.max(2, p.s * 0.07); ctx.fillStyle = 'rgba(255,70,40,' + (0.9 * v).toFixed(3) + ')'; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 6.2832); ctx.fill(); });   //흐르는 붉은 경고등
    ctx.restore();
  }
  //벽: 용광로 창(주황 불빛) + 세로 배관 + 로봇 팔 실루엣과 용접 불꽃
  function wallDetail(ctx, P, zA, zB, id, v, t, LITE) {
    var zm = (zA + zB) / 2, kind = Math.floor(hs(id * 3.1) * 4);
    for (var side = -1; side <= 1; side += 2) {
      var X = side * WX;
      if (kind === 0 || kind === 2) {   //용광로 창
        var a = P(X, 0.6, zA - 0.4), b = P(X, 1.7, zA - 0.4), c = P(X, 1.7, zB + 0.4), d = P(X, 0.6, zB + 0.4), fl = 0.6 + 0.4 * Math.sin(t * 0.13 + id);
        poly4(ctx, a, b, c, d, fogc([20, 14, 12], v));
        ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = v * fl;
        var g = ctx.createLinearGradient(0, b.y, 0, a.y); g.addColorStop(0, 'rgba(255,90,20,.25)'); g.addColorStop(1, 'rgba(255,190,80,.85)');
        poly4(ctx, a, b, c, d, g); ctx.restore();
        ctx.strokeStyle = fogc([30, 26, 24], v); ctx.lineWidth = Math.max(1, a.s * 0.03);
        for (var q = 1; q < 4; q++) { var u1 = P(X, 0.6 + q * 0.27, zA - 0.4), u2 = P(X, 0.6 + q * 0.27, zB + 0.4); ctx.beginPath(); ctx.moveTo(u1.x, u1.y); ctx.lineTo(u2.x, u2.y); ctx.stroke(); }   //창살
      } else if (kind === 1) {   //세로 배관 묶음
        for (var pp = 0; pp < 3; pp++) { var zz = zA - 0.5 - pp * 0.3, p0 = P(X, 0, zz), p1 = P(X, TOP, zz); ctx.strokeStyle = fogc(pp === 1 ? [120, 70, 40] : [70, 66, 62], v); ctx.lineWidth = Math.max(1, p0.s * 0.07); ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke(); }
      } else {   //벽에 달린 로봇 팔 (용접 중)
        var base = P(X, 1.4, zm), j1 = P(X * 0.88, 2.0 + 0.15 * Math.sin(t * 0.05 + id + side), zm), tip = P(X * 0.72, 1.3 + 0.2 * Math.sin(t * 0.07 + id * 2 + side), zm - 0.2);
        ctx.strokeStyle = fogc([90, 76, 52], v); ctx.lineCap = 'round'; ctx.lineWidth = Math.max(1, base.s * 0.12); ctx.beginPath(); ctx.moveTo(base.x, base.y); ctx.lineTo(j1.x, j1.y); ctx.lineTo(tip.x, tip.y); ctx.stroke();
        ctx.fillStyle = fogc([40, 36, 32], v); ctx.beginPath(); ctx.arc(j1.x, j1.y, Math.max(1, base.s * 0.08), 0, 6.2832); ctx.fill();
        if ((t + id * 7) % 50 < 24 && v > 0.15) { ctx.save(); ctx.globalCompositeOperation = 'lighter'; var r = Math.max(2, tip.s * 0.1), g2 = ctx.createRadialGradient(tip.x, tip.y, 0, tip.x, tip.y, r * 3); g2.addColorStop(0, 'rgba(220,240,255,' + (0.95 * v).toFixed(3) + ')'); g2.addColorStop(0.4, 'rgba(120,180,255,' + (0.5 * v).toFixed(3) + ')'); g2.addColorStop(1, 'rgba(60,120,255,0)'); ctx.fillStyle = g2; ctx.fillRect(tip.x - r * 3, tip.y - r * 3, r * 6, r * 6); ctx.restore(); }
      }
    }
  }
  //컨베이어 벨트: 어두운 고무 판이 앞으로 흘러옴 + 양옆 레일 + 경고 띠
  function drawBelt(ctx, P, X, t, LITE) {
    var zN = ZN + 0.05, zF = 30;
    var a = P(X - LW, 0.02, zN), b = P(X + LW, 0.02, zN), c = P(X + LW, 0.02, zF), d = P(X - LW, 0.02, zF);
    poly4(ctx, a, b, c, d, 'rgb(24,22,22)');
    //벨트 판 이음 (belt 거리만큼 흘러옴)
    var gap = 0.5, k0 = Math.ceil((belt + zN) / gap);
    ctx.strokeStyle = 'rgba(70,64,60,.9)';
    for (var k = k0; k * gap - belt < zF; k += (LITE ? 2 : 1)) {
      var z = k * gap - belt, v = vis(z); if (v < 0.05) break;
      var l = P(X - LW, 0.02, z), r = P(X + LW, 0.02, z); ctx.lineWidth = Math.max(1, l.s * 0.012); ctx.globalAlpha = v; ctx.beginPath(); ctx.moveTo(l.x, l.y); ctx.lineTo(r.x, r.y); ctx.stroke();
    }
    ctx.globalAlpha = 1;
    //옆 레일(노랑·검정 경고 띠)
    for (var sd = -1; sd <= 1; sd += 2) {
      var e0 = P(X + sd * (LW + 0.04), 0.06, zN), e1 = P(X + sd * (LW + 0.04), 0.06, zF);
      ctx.strokeStyle = 'rgba(70,60,40,1)'; ctx.lineWidth = Math.max(1, e0.s * 0.05); ctx.beginPath(); ctx.moveTo(e0.x, e0.y); ctx.lineTo(e1.x, e1.y); ctx.stroke();
      var gk = Math.ceil((travel + zN) / 0.35);
      ctx.strokeStyle = 'rgba(230,180,30,.75)';
      for (var q = gk; q * 0.35 - travel < 12; q += 2) { var zq = q * 0.35 - travel, p0 = P(X + sd * (LW + 0.04), 0.06, zq), p1 = P(X + sd * (LW + 0.04), 0.06, zq + 0.17); ctx.lineWidth = Math.max(1, p0.s * 0.04); ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke(); }
    }
  }
  //천장에 매달린 미완성 기체 (조립 중인 몸통 실루엣 + 늘어진 케이블)
  function hangers(ctx, P, t) {
    var HG = 7.2, k0 = Math.ceil((travel + 2) / HG);
    for (var k = k0 + 5; k >= k0; k--) {
      var z = k * HG - travel; if (z > ZF || z < 1.2) continue;
      var v = vis(z), X = (hs(k * 1.7) < 0.5 ? -1 : 1) * (0.9 + hs(k * 2.3) * 0.9), sw = Math.sin(t * 0.02 + k) * 0.05;
      var top = P(X, TOP * 0.9, z), body = P(X + sw, TOP * 0.55, z), s = body.s;
      ctx.strokeStyle = fogc([30, 28, 26], v); ctx.lineWidth = Math.max(1, s * 0.02); ctx.beginPath(); ctx.moveTo(top.x, top.y); ctx.lineTo(body.x, body.y - s * 0.3); ctx.stroke();
      ctx.fillStyle = fogc([54, 50, 48], v);
      ctx.beginPath(); ctx.moveTo(body.x - s * 0.28, body.y - s * 0.3); ctx.lineTo(body.x + s * 0.28, body.y - s * 0.3); ctx.lineTo(body.x + s * 0.2, body.y + s * 0.15); ctx.lineTo(body.x - s * 0.2, body.y + s * 0.15); ctx.closePath(); ctx.fill();   //몸통
      ctx.fillRect(body.x - s * 0.36, body.y - s * 0.32, s * 0.12, s * 0.3); ctx.fillRect(body.x + s * 0.24, body.y - s * 0.32, s * 0.12, s * 0.3);   //어깨
      ctx.fillStyle = fogc([26, 24, 22], v); ctx.fillRect(body.x - s * 0.09, body.y - s * 0.44, s * 0.18, s * 0.14);   //머리 자리
      ctx.strokeStyle = fogc([80, 60, 40], v); ctx.lineWidth = Math.max(1, s * 0.012); ctx.beginPath(); ctx.moveTo(body.x - s * 0.15, body.y + s * 0.15); ctx.quadraticCurveTo(body.x - s * 0.2, body.y + s * 0.4, body.x - s * 0.1, body.y + s * 0.5); ctx.moveTo(body.x + s * 0.12, body.y + s * 0.15); ctx.quadraticCurveTo(body.x + s * 0.18, body.y + s * 0.45, body.x + s * 0.06, body.y + s * 0.55); ctx.stroke();   //늘어진 케이블
    }
  }
  G.drawForge = drawForge;
  G.drawForge.__buf = true;
  var oGet = G.bgGet, oSet = G.bgSet;
  G.bgGet = function () { var a = oGet ? oGet() : []; a[15] = travel; a[16] = belt; return a; };
  G.bgSet = function (a) { if (oSet) oSet(a); if (a && a[15] != null) { travel = G.bgBlend ? G.bgBlend(travel, a[15], 0.8) : a[15]; belt = G.bgBlend ? G.bgBlend(belt, a[16], 0.8) : a[16]; } };
  var old = G.resetFactory; G.resetFactory = function () { travel = 0; belt = 0; lastT = -1; sparks.length = 0; steam.length = 0; if (old) old.apply(G, arguments); };
})();
