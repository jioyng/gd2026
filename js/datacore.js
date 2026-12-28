/* 스테이지 09 배경: M.A.I 코어 접근로 - 데이터 통로 (GDCity.drawData)
   - 검푸른 통로 양옆으로 끝없이 늘어선 서버 기둥(깜빡이는 LED), 천장 케이블 다발
   - 바닥에는 빛나는 회로선이 깔려 있고, 데이터 빛 조각이 회로를 따라 플레이어 쪽으로 흘러옴
   - 몇 구간마다 청록 네온 고리 틀이 통로를 감쌈. 통로 끝에는 M.A.I 의 붉은 눈(코어)이 맥동 -> 가까워질수록 커짐 (window.__gdDataCore 0~1)
   - 화면 깨짐(글리치)은 스테이지 파일이 화면 전체에 겹쳐 그림
   - 다른 파일이 쓰도록 window.__gdDataView 공개: at(z, x, y), travel */
(function () {
  var G = window.GDCity;
  if (!G) return;
  var travel = 0, lastT = -1, bits = [];
  var HW = 2.0, HT = 3.0, CAMH = 1.15, ZF = 46, ZN = 0.42, RD = 2.2, WX = 2.5, TOP = 3.4;
  var FOG = [4, 8, 16];
  function hs(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function vis(z) { return Math.max(0, Math.min(1, Math.exp(-(z - 1) / 18))); }
  function fogc(c, v) { return 'rgb(' + Math.round(FOG[0] + (c[0] - FOG[0]) * v) + ',' + Math.round(FOG[1] + (c[1] - FOG[1]) * v) + ',' + Math.round(FOG[2] + (c[2] - FOG[2]) * v) + ')'; }
  function poly4(ctx, a, b, c, d, col) { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.closePath(); ctx.fill(); }
  var LANES = [-1.7, -0.9, -0.3, 0.3, 0.9, 1.7];

  function drawData(ctx, W, H, vx, vy, speed, t, roll, zoom) {
    if (!(W > 2 && H > 2)) return;
    var LITE = !!window.__gdNatLite;
    if (lastT < 0 || t < lastT - 5) { travel = 0; bits.length = 0; }
    lastT = t;
    var sp = (speed || 0.05) / 0.05;
    travel += 0.065 * sp;
    var f = W * 0.6 * (zoom || 1), rot = (roll || 0) + (window.__gdDataTilt || 0);
    function P(X, Y, z) { var zz = Math.max(0.05, z); return { x: vx + X / zz * f, y: vy + (CAMH - Y) / zz * f, s: f / zz }; }
    var pad = W * 0.45, i, k;
    ctx.save();
    ctx.translate(vx, vy); ctx.rotate(rot); ctx.translate(-vx, -vy);
    ctx.fillStyle = 'rgb(' + FOG.join(',') + ')'; ctx.fillRect(-pad, -pad, W + pad * 2, H + pad * 2);
    //통로 끝: M.A.I 의 붉은 눈
    var ck = Math.max(0, Math.min(1, window.__gdDataCore || 0)), cr = f * (0.05 + ck * 0.09), pl = 0.75 + 0.25 * Math.sin(t * 0.06), cy = vy + f * 0.02;
    var eg = ctx.createRadialGradient(vx, cy, 0, vx, cy, cr * 5); eg.addColorStop(0, 'rgba(255,60,50,' + (0.5 * pl).toFixed(3) + ')'); eg.addColorStop(0.3, 'rgba(160,20,40,.25)'); eg.addColorStop(1, 'rgba(60,0,20,0)');
    ctx.fillStyle = eg; ctx.fillRect(vx - cr * 5, cy - cr * 5, cr * 10, cr * 10);
    ctx.strokeStyle = 'rgba(255,80,70,' + (0.7 * pl).toFixed(3) + ')'; ctx.lineWidth = Math.max(1, cr * 0.12); ctx.beginPath(); ctx.arc(vx, cy, cr, 0, 6.2832); ctx.stroke();
    ctx.lineWidth = Math.max(1, cr * 0.05); ctx.beginPath(); ctx.arc(vx, cy, cr * 1.5, t * 0.01, t * 0.01 + 4.5); ctx.stroke();
    ctx.fillStyle = 'rgba(255,200,190,' + pl.toFixed(3) + ')'; ctx.beginPath(); ctx.arc(vx, cy, cr * 0.35, 0, 6.2832); ctx.fill();
    //구간
    var segs = [ZF], r0 = Math.ceil((travel + ZN) / RD), r1 = Math.floor((travel + ZF) / RD);
    for (k = r1; k >= r0; k--) segs.push(k * RD - travel);
    segs.push(ZN);
    for (i = 0; i < segs.length - 1; i++) {
      var zA = segs[i], zB = segs[i + 1]; if (zA - zB < 0.001) continue;
      var id = Math.round((zA + travel) / RD), vA = vis(zA), vB = vis(zB), vm = (vA + vB) / 2, alt = (id % 2) ? 1 : 0.88;
      var LA0 = P(-WX, 0, zA), LA1 = P(-WX, TOP, zA), RA0 = P(WX, 0, zA), RA1 = P(WX, TOP, zA), LB0 = P(-WX, 0, zB), LB1 = P(-WX, TOP, zB), RB0 = P(WX, 0, zB), RB1 = P(WX, TOP, zB);
      poly4(ctx, LA1, RA1, RB1, LB1, fogc([14 * alt, 18 * alt, 28 * alt], vm));
      poly4(ctx, LA0, RA0, RB0, LB0, fogc([16 * alt, 22 * alt, 34 * alt], vm));
      poly4(ctx, LA0, LA1, LB1, LB0, fogc([20 * alt, 26 * alt, 40 * alt], vm));
      poly4(ctx, RA0, RA1, RB1, RB0, fogc([18 * alt, 24 * alt, 38 * alt], vm));
      if (LB0.s * RD > 5) segDetail(ctx, P, zA, zB, id, vm, t, LITE);
      if (id % 4 === 0 && zA < ZF) ringFrame(ctx, P, zA, vA, id, t);
    }
    //회로를 타고 흐르는 데이터 빛
    if (bits.length < (LITE ? 24 : 48) && Math.random() < 0.5) bits.push({ s: travel + 10 + Math.random() * 30, L: Math.floor(Math.random() * LANES.length), v: 0.08 + Math.random() * 0.12, red: Math.random() < 0.15 });
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    for (i = bits.length - 1; i >= 0; i--) {
      var b = bits[i]; b.s -= b.v; var z = b.s - travel; if (z < 0.5) { bits.splice(i, 1); continue; }
      var p0 = P(LANES[b.L], 0.005, z), p1 = P(LANES[b.L], 0.005, z + 0.9), vv = vis(z);
      ctx.strokeStyle = b.red ? 'rgba(255,70,60,' + (0.9 * vv).toFixed(3) + ')' : 'rgba(90,240,255,' + (0.9 * vv).toFixed(3) + ')'; ctx.lineWidth = Math.max(1, p0.s * 0.035);
      ctx.beginPath(); ctx.moveTo(p0.x, p0.y); ctx.lineTo(p1.x, p1.y); ctx.stroke();
    }
    ctx.restore();
    ctx.restore();
    var vg = ctx.createRadialGradient(W / 2, H * 0.45, Math.min(W, H) * 0.35, W / 2, H * 0.5, Math.max(W, H) * 0.8);
    vg.addColorStop(0, 'rgba(0,2,8,0)'); vg.addColorStop(1, 'rgba(0,2,8,.6)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    var cosr = Math.cos(rot), sinr = Math.sin(rot);
    function rotP(x, y) { var ddx = x - vx, ddy = y - vy; return { x: vx + ddx * cosr - ddy * sinr, y: vy + ddx * sinr + ddy * cosr }; }
    window.__gdDataView = {
      vx: vx, vy: vy, f: f, travel: travel, rot: rot, HW: HW, HT: HT, gx: vx, gy: cy,
      at: function (z, x, y) { var p = P((x || 0) * HW, (y == null ? 0.5 : y) * HT, z), r = rotP(p.x, p.y); return { x: r.x, y: r.y, s: p.s, rot: rot }; },
      fog: function (z) { return vis(z); }
    };
  }
  //바닥 회로선 + 서버 기둥(LED) + 천장 케이블
  function segDetail(ctx, P, zA, zB, id, v, t, LITE) {
    var k, a, b;
    ctx.strokeStyle = 'rgba(60,200,230,' + (0.35 * v).toFixed(3) + ')'; ctx.lineWidth = Math.max(1, P(0, 0, zA).s * 0.012); ctx.beginPath();
    for (k = 0; k < LANES.length; k++) { a = P(LANES[k], 0, zA); b = P(LANES[k], 0, zB); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); }
    if (id % 3 === 0) { var l = Math.floor(hs(id) * 5); a = P(LANES[l], 0, (zA + zB) / 2); b = P(LANES[l + 1], 0, (zA + zB) / 2); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); }
    ctx.stroke();
    //서버 기둥: 벽 앞 검은 판 + LED 줄
    [-1, 1].forEach(function (sd) {
      var X = sd * (WX - 0.02), z0 = zA - 0.15, z1 = zB + 0.15, q0 = P(X, 0.1, z0), q1 = P(X, TOP * 0.9, z0), q2 = P(X, TOP * 0.9, z1), q3 = P(X, 0.1, z1);
      poly4(ctx, q0, q1, q2, q3, fogc([8, 10, 16], v));
      if (LITE && id % 2) return;
      for (var r = 0; r < 7; r++) {
        var y = 0.4 + r * 0.42, on = hs(id * 31 + r * 7 + Math.floor(t / (8 + r))) > 0.45; if (!on) continue;
        var zz = zA - 0.4 - hs(id + r) * (zA - zB - 0.8), p = P(X, y, zz), rr = Math.max(1, p.s * 0.025), red = hs(id * 3 + r) < 0.12;
        ctx.fillStyle = red ? 'rgba(255,70,60,' + v.toFixed(3) + ')' : (r % 3 ? 'rgba(80,230,255,' + v.toFixed(3) + ')' : 'rgba(120,255,170,' + v.toFixed(3) + ')');
        ctx.fillRect(p.x - rr * 2, p.y - rr * 0.5, rr * 4, rr);
      }
    });
    ctx.strokeStyle = fogc([6, 8, 12], v); ctx.lineWidth = Math.max(1, P(0, 0, zA).s * 0.05); ctx.beginPath();
    for (k = -1; k <= 1; k += 2) { a = P(k * 0.8, TOP - 0.05, zA); b = P(k * 0.8, TOP - 0.05, zB); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); }
    ctx.stroke();
  }
  //청록 네온 고리 틀
  function ringFrame(ctx, P, z, v, id, t) {
    var a = P(-WX, 0, z), b = P(-WX, TOP, z), c = P(WX, TOP, z), d = P(WX, 0, z), pl = 0.6 + 0.4 * Math.sin(t * 0.08 - id);
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineJoin = 'round';
    ctx.strokeStyle = 'rgba(60,200,255,' + (0.25 * v * pl).toFixed(3) + ')'; ctx.lineWidth = Math.max(2, a.s * 0.12);
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.stroke();
    ctx.strokeStyle = 'rgba(170,240,255,' + (0.8 * v * pl).toFixed(3) + ')'; ctx.lineWidth = Math.max(1, a.s * 0.025); ctx.stroke();
    ctx.restore();
  }
  G.drawData = drawData;
  G.drawData.__buf = true;
  var oGet = G.bgGet, oSet = G.bgSet;
  G.bgGet = function () { var a = oGet ? oGet() : []; a[18] = travel; return a; };
  G.bgSet = function (a) { if (oSet) oSet(a); if (a && a[18] != null) { travel = G.bgBlend ? G.bgBlend(travel, a[18], 0.8) : a[18]; } };
  var old = G.resetFactory; G.resetFactory = function () { travel = 0; lastT = -1; bits.length = 0; if (old) old.apply(G, arguments); };
})();
