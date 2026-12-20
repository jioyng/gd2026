/* 스테이지 06 배경: 우주 콜로니 기계 도시 안의 인공 수조 통로 (GDCity.drawWater)
   - 중력 터널처럼 양옆 금속 벽·천장이 이어지는 통로에 물이 가득 참: 늑골 철골 프레임(리벳·조명·붉은 유도등), 벽의 가로 배관, 관측창(너머로 기계 도시 불빛), 정비 해치, 경고 띠
   - 바닥 가운데로 수중 파이프라인 세 줄이 이음매(플랜지)·받침대·천장으로 이어진 배관과 함께 멀리까지 이어짐 (완만하게 굽음)
   - 바닥에서 가끔 기포가 뭉텅이로 올라옴, 천장 조명이 만드는 빛기둥·바닥의 일렁이는 빛 무늬, 떠다니는 부유물, 먼 곳은 푸른 물안개
   - 다른 파일(적·보스)이 쓰도록 window.__gdWaterView 공개: at(z, x, y) = 물속 깊이 z, 가로 x(-1~1), 높이 y(0 바닥 ~ 1) 의 화면 위치 */
(function () {
  var G = window.GDCity;
  if (!G) return;
  var travel = 0, lastT = -1, bubbles = [], snow = null;
  var HW = 1.3, HT = 2.1, CAMH = 1.05, ZF = 46, ZN = 0.42, JD = 2.6, SD = 5.2, WX = 1.7, TOP = 2.8, RD = 1.6;
  var FOG = [7, 30, 44];   //(스테이지 4 터널과 덜 비슷하게 더 깊고 어두운 물빛)
  function hs(n) { var x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); }
  function OX(s) { return 2.4 * Math.sin(s * 0.047) + 1.1 * Math.sin(s * 0.019 + 1.3); }   //파이프라인이 완만하게 굽는 정도(가로)
  function vis(z) { return Math.max(0, Math.min(1, Math.exp(-(z - 1) / 15))); }   //물안개: 멀수록 흐려짐
  function fogc(c, v) { return 'rgb(' + Math.round(FOG[0] + (c[0] - FOG[0]) * v) + ',' + Math.round(FOG[1] + (c[1] - FOG[1]) * v) + ',' + Math.round(FOG[2] + (c[2] - FOG[2]) * v) + ')'; }
  function shade(c, k) { return [c[0] * k, c[1] * k, c[2] * k]; }
  var PIPES = [
    { X: 0, Y: 0.05, R: 0.042, col: [120, 110, 70], id: 2 },     //가운데 가는 노란 관
    { X: -0.22, Y: 0.11, R: 0.085, col: [78, 90, 100], id: 0 },  //왼쪽 굵은 강철 관
    { X: 0.22, Y: 0.11, R: 0.085, col: [92, 84, 76], id: 1 }     //오른쪽 굵은 녹슨 관
  ];

  function drawWater(ctx, W, H, vx, vy, speed, t, roll, zoom) {
    if (!(W > 2 && H > 2)) return;
    var LITE = !!window.__gdNatLite;
    if (lastT < 0 || t < lastT - 5) { travel = 0; bubbles.length = 0; }
    lastT = t;
    //물의 저항: 터널보다 느리게, 조류에 따라 살짝 빨라졌다 느려짐
    var flow = 1 + 0.18 * Math.sin(t * 0.009) + 0.08 * Math.sin(t * 0.031);
    travel += 0.05 * flow * ((speed || 0.05) / 0.05);
    var f = W * 0.62 * (zoom || 1);
    vy += Math.sin(t * 0.021) * H * 0.006;   //물결에 화면이 살짝 출렁임
    var rot = (roll || 0) + Math.sin(t * 0.0113) * 0.012;
    var d0 = (OX(travel + 0.05) - OX(travel)) / 0.05, ox0 = OX(travel);
    function rel(z) { return OX(travel + z) - ox0 - d0 * z; }
    function P(X, Y, z) { var zz = Math.max(0.05, z); return { x: vx + (X + rel(zz)) / zz * f, y: vy + (CAMH - Y) / zz * f, s: f / zz }; }
    var pad = W * 0.45, i, k;
    ctx.save();
    ctx.translate(vx, vy); ctx.rotate(rot); ctx.translate(-vx, -vy);
    //수조 통로: 중력 터널처럼 양옆 금속 벽·천장이 이어진 콜로니 기계 도시의 인공 수조
    //먼 곳: 통로 끝이 푸르스름한 물안개 속으로 사라짐
    ctx.fillStyle = 'rgb(' + FOG.join(',') + ')'; ctx.fillRect(-pad, -pad, W + pad * 2, H + pad * 2);
    var eg = ctx.createRadialGradient(vx, vy, 0, vx, vy, f * 0.5); eg.addColorStop(0, 'rgba(90,190,210,.4)'); eg.addColorStop(1, 'rgba(90,190,210,0)');
    ctx.fillStyle = eg; ctx.fillRect(vx - f * 0.5, vy - f * 0.5, f, f);
    //고리(늑골 프레임) 위치: 앞으로 흘러옴
    var rings = [ZF], r0 = Math.ceil((travel + ZN) / RD), r1 = Math.floor((travel + ZF) / RD);
    for (k = r1; k >= r0; k--) rings.push(k * RD - travel);
    rings.push(ZN);
    for (i = 0; i < rings.length - 1; i++) {
      var zA = rings[i], zB = rings[i + 1]; if (zA - zB < 0.001) continue;
      var id = Math.round((zA + travel) / RD), vA = vis(zA), vB = vis(zB), vm = (vA + vB) / 2, alt = (id % 2) ? 1 : 0.88;
      var LA0 = P(-WX, 0, zA), LA1 = P(-WX, TOP, zA), RA0 = P(WX, 0, zA), RA1 = P(WX, TOP, zA), LB0 = P(-WX, 0, zB), LB1 = P(-WX, TOP, zB), RB0 = P(WX, 0, zB), RB1 = P(WX, TOP, zB);
      poly4(ctx, LA1, RA1, RB1, LB1, fogc(shade([30, 38, 46], alt), vm));   //천장
      poly4(ctx, LA0, RA0, RB0, LB0, fogc(shade([34, 44, 50], alt), vm));   //바닥(금속판)
      poly4(ctx, LA0, LA1, LB1, LB0, fogc(shade([44, 54, 64], alt), vm));   //왼쪽 벽
      poly4(ctx, RA0, RA1, RB1, RB0, fogc(shade([40, 50, 60], alt), vm));   //오른쪽 벽
      if (LB0.s * RD > 6) wallDetail(ctx, P, zA, zB, id, vm, t);
      if (zA < ZF) rib(ctx, P, zA, id, vA, t);
    }
    //바닥 가운데 홈(파이프라인이 놓인 수로)과 양옆 경고 띠
    for (k = -1; k <= 1; k += 2) {
      ctx.strokeStyle = 'rgba(200,160,40,.25)'; ctx.lineWidth = 1; ctx.beginPath();
      for (var q = 0; q <= 12; q++) { var zq = ZN + (ZF * 0.6 - ZN) * Math.pow(q / 12, 2), pq = P(k * WX * 0.92, 0, zq); if (q === 0) ctx.moveTo(pq.x, pq.y); else ctx.lineTo(pq.x, pq.y); }
      ctx.stroke();
    }
    //바닥에 일렁이는 빛 무늬 (조명이 물결에 굴절)
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    for (k = 0; k < (LITE ? 5 : 10); k++) {
      var zc = 0.8 + k * 0.6, al = 0.05 * vis(zc), yb = P(0, 0, zc).y, sc = f / zc;
      if (yb > H + 20) continue;
      ctx.strokeStyle = 'rgba(150,240,230,' + al.toFixed(3) + ')'; ctx.lineWidth = Math.max(1, sc * 0.015);
      ctx.beginPath();
      for (var xx = -pad; xx <= W + pad; xx += 26) { var yy = yb + Math.sin(xx * 0.018 + t * 0.045 + k * 1.9) * sc * 0.04 + Math.sin(xx * 0.041 - t * 0.03 + k) * sc * 0.02; if (xx === -pad) ctx.moveTo(xx, yy); else ctx.lineTo(xx, yy); }
      ctx.stroke();
    }
    ctx.restore();
    //파이프라인
    for (var pi = 0; pi < PIPES.length; pi++) drawPipe(ctx, PIPES[pi], P, t, W, H);

    //물빛: 통로 전체에 푸른 물 색이 비쳐 듦 (위쪽이 조금 더 밝음)
    var wt = ctx.createLinearGradient(0, -pad * 0.3, 0, H + pad); wt.addColorStop(0, "rgba(40,150,170,.30)"); wt.addColorStop(0.5, "rgba(14,96,118,.22)"); wt.addColorStop(1, "rgba(6,50,70,.26)"); ctx.fillStyle = wt; ctx.fillRect(-pad, -pad, W + pad * 2, H + pad * 2);
    //기포: 바닥(관 옆·벽 아래)에서 가끔 뭉텅이로 올라옴
    if (Math.random() < (LITE ? 0.025 : 0.045)) {
      var bs = travel + 2.5 + Math.random() * 22, bxr = Math.random(), bX = bxr < 0.45 ? (Math.random() < 0.5 ? -1 : 1) * (0.55 + Math.random() * 0.4) : (Math.random() < 0.5 ? -1 : 1) * (1.0 + Math.random() * 1.4), n = 6 + Math.floor(Math.random() * 10);
      for (k = 0; k < n && bubbles.length < (LITE ? 70 : 150); k++) bubbles.push({ s: bs + (Math.random() - 0.5) * 0.3, X: bX + (Math.random() - 0.5) * 0.25, Y: -Math.random() * 0.5, r: 0.012 + Math.random() * 0.03, v: 0.006 + Math.random() * 0.008, ph: Math.random() * 6.28 });
    }
    //파이프 이음매 곳곳에서 새어 나오는 기포 줄기 (바닥에 고정돼 있어 앞으로 다가오는 느낌)
    if (Math.random() < (LITE ? 0.08 : 0.16)) {
      var pp0 = PIPES[Math.floor(Math.random() * PIPES.length)], js0 = Math.ceil((travel + 3) / JD) + Math.floor(Math.random() * 10), ps0 = js0 * JD + (Math.random() - 0.5) * 0.3, pn = 3 + Math.floor(Math.random() * 6);
      for (k = 0; k < pn && bubbles.length < (LITE ? 90 : 200); k++) bubbles.push({ s: ps0 + (Math.random() - 0.5) * 0.12, X: pp0.X + (Math.random() - 0.5) * pp0.R * 2, Y: pp0.Y + pp0.R - k * 0.06, r: 0.008 + Math.random() * 0.022, v: 0.007 + Math.random() * 0.007, ph: Math.random() * 6.28 });
    }
    ctx.save(); ctx.lineWidth = 1;
    for (i = bubbles.length - 1; i >= 0; i--) {
      var b = bubbles[i]; b.Y += b.v * (1 + b.r * 12); b.v *= 1.002;
      var bz = b.s - travel; if (bz < 0.35 || b.Y > 3.2) { bubbles.splice(i, 1); continue; }
      if (b.Y < 0) continue;
      var bp = P(b.X + Math.sin(t * 0.08 + b.ph) * 0.03, b.Y, bz), br = Math.max(0.8, b.r * bp.s), bv = vis(bz);
      ctx.strokeStyle = 'rgba(210,250,255,' + (0.65 * bv).toFixed(3) + ')'; ctx.fillStyle = 'rgba(170,235,255,' + (0.12 * bv).toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(bp.x, bp.y, br, 0, 6.2832); ctx.fill(); ctx.stroke();
      if (br > 2.5) { ctx.fillStyle = 'rgba(255,255,255,' + (0.7 * bv).toFixed(3) + ')'; ctx.beginPath(); ctx.arc(bp.x - br * 0.35, bp.y - br * 0.35, br * 0.25, 0, 6.2832); ctx.fill(); }
    }
    ctx.restore();

    //지평선 물안개 (먼 것들이 자연스럽게 녹아듦)
    var fg = ctx.createLinearGradient(0, vy - H * 0.16, 0, vy + H * 0.14);
    fg.addColorStop(0, 'rgba(' + FOG.join(',') + ',0)'); fg.addColorStop(0.55, 'rgba(' + FOG.join(',') + ',.6)'); fg.addColorStop(1, 'rgba(' + FOG.join(',') + ',0)');
    ctx.fillStyle = fg; ctx.fillRect(-pad, vy - H * 0.16, W + pad * 2, H * 0.3);
    //천장 조명이 물속에 만드는 빛기둥 (늑골마다 하나씩, 아래로 퍼짐)
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    for (k = Math.ceil((travel + 1.2) / (RD * 2)); k * RD * 2 - travel < 26; k++) {
      var zl = k * RD * 2 - travel, vl = vis(zl), lt = P(0, TOP, zl), lb = P(0, 0, zl), lw = 0.35 * lt.s, a = (0.05 + 0.02 * Math.sin(t * 0.05 + k)) * vl;
      if (hs(k * 7.3) < 0.15 && Math.sin(t * 0.3 + k) > 0.6) a *= 0.3;   //가끔 깜빡이는 조명
      var lg = ctx.createLinearGradient(0, lt.y, 0, lb.y); lg.addColorStop(0, 'rgba(170,240,255,' + a.toFixed(3) + ')'); lg.addColorStop(1, 'rgba(170,240,255,0)');
      ctx.fillStyle = lg; ctx.beginPath(); ctx.moveTo(lt.x - lw * 0.4, lt.y); ctx.lineTo(lt.x + lw * 0.4, lt.y); ctx.lineTo(lb.x + lw * 3, lb.y); ctx.lineTo(lb.x - lw * 3, lb.y); ctx.closePath(); ctx.fill();
    }
    //떠다니는 부유물(마린 스노우)
    if (!snow) { snow = []; for (i = 0; i < 46; i++) snow.push({ x: Math.random(), y: Math.random(), r: 0.5 + Math.random() * 1.6, p: Math.random() * 6.28 }); }
    for (i = 0; i < (LITE ? 18 : 46); i++) {
      var sn = snow[i]; sn.y += 0.0004 + sn.r * 0.0003; sn.x += Math.sin(t * 0.01 + sn.p) * 0.0004; if (sn.y > 1.05) { sn.y = -0.05; sn.x = Math.random(); }
      ctx.fillStyle = 'rgba(200,240,240,' + (0.16 + 0.12 * Math.sin(t * 0.03 + sn.p)).toFixed(3) + ')'; ctx.beginPath(); ctx.arc(sn.x * W, sn.y * H, sn.r, 0, 6.2832); ctx.fill();
    }
    ctx.restore();
    ctx.restore();
    //가장자리 어둡게 (깊은 물 느낌)
    var vg = ctx.createRadialGradient(W / 2, H * 0.45, Math.min(W, H) * 0.35, W / 2, H * 0.5, Math.max(W, H) * 0.8);
    vg.addColorStop(0, 'rgba(0,12,24,0)'); vg.addColorStop(1, 'rgba(0,12,24,.55)');
    ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = 'rgba(0,6,16,.28)'; ctx.fillRect(0, 0, W, H);   //전체를 한층 어둡게 (깊은 바다)

    //다른 파일(적·보스)이 쓰는 정보
    var cosr = Math.cos(rot), sinr = Math.sin(rot);
    function rotP(x, y) { var ddx = x - vx, ddy = y - vy; return { x: vx + ddx * cosr - ddy * sinr, y: vy + ddx * sinr + ddy * cosr }; }
    var far = rotP(P(0, HT * 0.4, 30).x, P(0, HT * 0.4, 30).y);
    window.__gdWaterView = {
      vx: vx, vy: vy, f: f, spd: flow, travel: travel, rot: rot, HW: HW, HT: HT, CAMH: CAMH, gx: far.x, gy: far.y,
      //물속 깊이 z(가까울수록 작음), 가로 x(-1~1), 높이 y(0 바닥 ~ 1) 를 화면 좌표로
      at: function (z, x, y) { var p = P((x || 0) * HW, (y == null ? 0.5 : y) * HT, z), r = rotP(p.x, p.y); return { x: r.x, y: r.y, s: p.s, rot: rot }; },
      fog: function (z) { return vis(z); }
    };
  }

  //파이프 한 줄: 먼 곳 -> 가까운 곳 순서로, 이음매(플랜지)·받침대·위로 솟은 배관을 깊이 순서에 맞게 끼워 그림
  function drawPipe(ctx, pp, P, t, W, H) {
    var marks = [], n = 26, k;
    for (k = 0; k <= n; k++) marks.push({ z: ZN * Math.pow(ZF / ZN, 1 - k / n), m: 0 });
    var j0 = Math.ceil((travel + ZN) / JD), j1 = Math.floor((travel + ZF * 0.75) / JD);
    for (var jj = j0; jj <= j1; jj++) marks.push({ z: jj * JD - travel, m: 1, id: jj });
    if (pp.R > 0.06) { var s0 = Math.ceil((travel + ZN) / SD), s1 = Math.floor((travel + ZF * 0.7) / SD); for (var ss = s0; ss <= s1; ss++) marks.push({ z: ss * SD + 1.3 - travel, m: 2, id: ss }); }
    for (var sm = Math.ceil((travel + ZN) / 0.65), sm1 = Math.floor((travel + 14) / 0.65); sm <= sm1; sm++) if (sm % 4) marks.push({ z: sm * 0.65 - travel, m: 3 });   //관 마디 용접선(가까운 곳만)
    marks.sort(function (a, b) { return b.z - a.z; });
    var prev = null, R = pp.R, base = pp.col;
    for (k = 0; k < marks.length; k++) {
      var mk = marks[k]; if (mk.z < ZN || mk.z > ZF) continue;
      var c = P(pp.X, pp.Y, mk.z), r = R * c.s, v = vis(mk.z);
      if (mk.m === 2) {   //받침대(관 아래 안장 모양 콘크리트)
        var b0 = P(pp.X, 0, mk.z), hw = R * 1.3 * c.s;
        ctx.fillStyle = fogc([70, 82, 84], v); ctx.beginPath(); ctx.moveTo(b0.x - hw * 1.15, b0.y); ctx.lineTo(b0.x + hw * 1.15, b0.y); ctx.lineTo(c.x + hw * 0.8, c.y); ctx.lineTo(c.x - hw * 0.8, c.y); ctx.closePath(); ctx.fill();
        ctx.fillStyle = fogc([40, 50, 52], v); ctx.fillRect(b0.x - hw * 1.15, b0.y - Math.max(1, hw * 0.12), hw * 2.3, Math.max(1, hw * 0.12));
      }
      if (prev) {
        //관 몸통(이전 지점 -> 이번 지점): 진한 바탕 + 위쪽 밝은 띠 + 아래 그림자 띠
        var dx = c.x - prev.c.x, dy = c.y - prev.c.y, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
        if (ny > 0) { nx = -nx; ny = -ny; }   //법선이 위쪽(화면 위)을 향하게
        var vm = (v + prev.v) / 2;
        quad(ctx, prev.c, c, prev.r, r, nx, ny, -1, 1, fogc(base, vm));
        quad(ctx, prev.c, c, prev.r, r, nx, ny, 0.25, 0.62, fogc(shade(base, 1.45), vm));
        quad(ctx, prev.c, c, prev.r, r, nx, ny, 0.4, 0.5, fogc(shade(base, 1.9), vm));
        quad(ctx, prev.c, c, prev.r, r, nx, ny, -1, -0.55, fogc(shade(base, 0.55), vm));
      }
      if (mk.m === 1) {   //이음매 고리 + 볼트 + 꼭대기 표시등 (순서대로 흐르듯 깜빡여 속도감)
        ctx.fillStyle = fogc(shade(base, 0.7), v); ctx.beginPath(); ctx.arc(c.x, c.y, r * 1.24, 0, 6.2832); ctx.fill();
        ctx.strokeStyle = fogc(shade(base, 1.6), v); ctx.lineWidth = Math.max(1, r * 0.09); ctx.beginPath(); ctx.arc(c.x, c.y, r * 1.16, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
        if (r > 10) { ctx.fillStyle = fogc([40, 44, 46], v); for (var bb = 0; bb < 8; bb++) { var ba = bb / 8 * 6.2832; ctx.beginPath(); ctx.arc(c.x + Math.cos(ba) * r * 1.12, c.y + Math.sin(ba) * r * 1.12, r * 0.05, 0, 6.2832); ctx.fill(); } }
        var hsv = hs(mk.id * 3.7 + pp.id * 11.3);
        if (pp.R > 0.06 && hsv < 0.12) {   //위로 솟아 탱크 위쪽으로 이어지는 배관 + 밸브 바퀴
          var top = P(pp.X, TOP, mk.z), rw = r * 0.55, gv = ctx.createLinearGradient(c.x - rw, 0, c.x + rw, 0);
          gv.addColorStop(0, fogc(shade(base, 0.6), v)); gv.addColorStop(0.35, fogc(shade(base, 1.5), v)); gv.addColorStop(1, fogc(shade(base, 0.5), v));
          ctx.fillStyle = gv; ctx.fillRect(c.x - rw, top.y, rw * 2, c.y - top.y);
          for (var rk = 1; rk < 5; rk++) { var ry = c.y - (c.y - top.y) * rk / 5; ctx.fillStyle = fogc(shade(base, 0.7), v); ctx.fillRect(c.x - rw * 1.2, ry, rw * 2.4, Math.max(1, rw * 0.25)); }
          var wy = c.y - r * 1.6; ctx.strokeStyle = fogc([190, 50, 40], v); ctx.lineWidth = Math.max(1, r * 0.1); ctx.beginPath(); ctx.arc(c.x, wy, r * 0.7, 0, 6.2832); ctx.stroke();
          ctx.beginPath(); for (var sp = 0; sp < 3; sp++) { var sa = sp / 3 * 3.1416 + t * 0.01; ctx.moveTo(c.x + Math.cos(sa) * r * 0.7, wy + Math.sin(sa) * r * 0.7); ctx.lineTo(c.x - Math.cos(sa) * r * 0.7, wy - Math.sin(sa) * r * 0.7); } ctx.stroke();
        }
        if ((mk.id + Math.floor(t / 7)) % 8 === 0 || (pp.id === 2 && (mk.id + Math.floor(t / 5)) % 6 === 0)) {
          var lc = pp.id === 2 ? '255,200,80' : '120,240,255', lp = { x: c.x, y: c.y - r * 1.25 }, lr = Math.max(2, r * 0.6);
          ctx.save(); ctx.globalCompositeOperation = 'lighter'; var lg = ctx.createRadialGradient(lp.x, lp.y, 0, lp.x, lp.y, lr * 2.4);
          lg.addColorStop(0, 'rgba(' + lc + ',' + (0.9 * v).toFixed(3) + ')'); lg.addColorStop(1, 'rgba(' + lc + ',0)'); ctx.fillStyle = lg; ctx.fillRect(lp.x - lr * 2.4, lp.y - lr * 2.4, lr * 4.8, lr * 4.8); ctx.restore();
        }
      }
      if (mk.m === 3 && prev && prev.nx != null && r > 2.5) { ctx.strokeStyle = fogc(shade(base, 0.45), v); ctx.lineWidth = Math.max(1, r * 0.06); ctx.beginPath(); ctx.moveTo(c.x + prev.nx * r, c.y + prev.ny * r); ctx.lineTo(c.x - prev.nx * r, c.y - prev.ny * r); ctx.stroke(); }
      prev = { c: c, r: r, v: v, nx: (typeof nx !== "undefined" ? nx : null), ny: (typeof ny !== "undefined" ? ny : null) };
    }
  }
  function quad(ctx, a, b, ra, rb, nx, ny, o0, o1, col) {
    ctx.fillStyle = col; ctx.beginPath();
    ctx.moveTo(a.x + nx * ra * o0, a.y + ny * ra * o0); ctx.lineTo(a.x + nx * ra * o1, a.y + ny * ra * o1);
    ctx.lineTo(b.x + nx * rb * o1, b.y + ny * rb * o1); ctx.lineTo(b.x + nx * rb * o0, b.y + ny * rb * o0); ctx.closePath(); ctx.fill();
  }

  function poly4(ctx, a, b, c, d, col) { ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.closePath(); ctx.fill(); }
  function line3(ctx, P, X, Y, zA, zB, col, w) { var a = P(X, Y, zA), b = P(X, Y, zB); ctx.strokeStyle = col; ctx.lineWidth = Math.max(1, w * (a.s + b.s) / 2); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); }
  //벽 한 칸의 장식: 가로 배관 두 줄, 패널 이음선, 관측창(안쪽 기계 도시의 불빛), 바닥 쪽 경고 띠
  function wallDetail(ctx, P, zA, zB, id, v, t) {
    for (var sd = -1; sd <= 1; sd += 2) {
      var X = sd * WX * 0.985;
      line3(ctx, P, X, 0.55, zA, zB, fogc([70, 82, 92], v), 0.09);   //아래 배관
      line3(ctx, P, X, 0.62, zA, zB, fogc([120, 134, 146], v), 0.02);
      line3(ctx, P, X, TOP - 0.45, zA, zB, fogc([62, 72, 80], v), 0.12);   //위 굵은 배관
      line3(ctx, P, X, TOP - 0.38, zA, zB, fogc([110, 122, 132], v), 0.025);
      line3(ctx, P, X, 1.45, zA, zB, fogc([22, 28, 34], v), 0.015);   //패널 이음선
      line3(ctx, P, X, 0.06, zA, zB, fogc([150, 120, 30], v), 0.05);   //경고 띠
      var h = hs(id * 3.17 + sd * 7.1);
      if (h < 0.42) {   //관측창: 어두운 유리 너머로 기계 도시의 주황 불빛
        var zm1 = zA - (zA - zB) * 0.18, zm2 = zB + (zA - zB) * 0.18, a = P(X, 1.0, zm1), b = P(X, 2.15, zm1), c = P(X, 2.15, zm2), d = P(X, 1.0, zm2);
        poly4(ctx, a, b, c, d, fogc([26, 34, 42], v)); ctx.strokeStyle = fogc([90, 104, 116], v); ctx.lineWidth = Math.max(1, a.s * 0.03); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.closePath(); ctx.stroke();
        ctx.save(); ctx.globalCompositeOperation = 'lighter';
        for (var w = 0; w < 5; w++) { var kk = hs(id * 1.7 + w * 3.3 + sd), zz = zm1 - (zm1 - zm2) * kk, yy = 1.15 + hs(id + w * 5.1 + sd) * 0.85, p = P(X, yy, zz), on = (Math.floor(t / 20 + w * 3 + id) % 7) !== 0, cl = w % 3 === 0 ? '120,220,255' : '255,170,80';
          ctx.fillStyle = 'rgba(' + cl + ',' + ((on ? 0.7 : 0.15) * v).toFixed(3) + ')'; ctx.fillRect(p.x - p.s * 0.03, p.y - p.s * 0.02, Math.max(1, p.s * 0.06), Math.max(1, p.s * 0.04)); }
        ctx.restore();
      } else if (h < 0.6) {   //정비 해치 (노란 테두리 문)
        var zh = (zA + zB) / 2, e = P(X, 0.1, zh + 0.25), f2 = P(X, 1.3, zh + 0.25), g2 = P(X, 1.3, zh - 0.25), h2 = P(X, 0.1, zh - 0.25);
        poly4(ctx, e, f2, g2, h2, fogc([30, 36, 40], v)); ctx.strokeStyle = fogc([170, 140, 40], v); ctx.lineWidth = Math.max(1, e.s * 0.03); ctx.beginPath(); ctx.moveTo(e.x, e.y); ctx.lineTo(f2.x, f2.y); ctx.lineTo(g2.x, g2.y); ctx.lineTo(h2.x, h2.y); ctx.closePath(); ctx.stroke();
      }
    }
  }
  //늑골 프레임: 바닥 -> 벽 -> 천장 -> 벽으로 두른 굵은 철골 + 모서리 조명
  function rib(ctx, P, z, id, v, t) {
    var a = P(-WX, 0, z), b = P(-WX, TOP, z), c = P(WX, TOP, z), d = P(WX, 0, z), w = Math.max(1, a.s * 0.16);
    ctx.strokeStyle = fogc([16, 22, 26], v); ctx.lineWidth = Math.max(1, a.s * 0.025); ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(d.x, d.y); ctx.stroke();   //바닥판 이음선
    var m1 = P(-WX, 0, z + RD / 2), m2 = P(WX, 0, z + RD / 2); ctx.strokeStyle = fogc([22, 30, 34], v); ctx.lineWidth = Math.max(1, m1.s * 0.012); ctx.beginPath(); ctx.moveTo(m1.x, m1.y); ctx.lineTo(m2.x, m2.y); ctx.stroke();
    ctx.lineJoin = 'miter'; ctx.strokeStyle = fogc([58, 68, 78], v); ctx.lineWidth = w; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.lineTo(c.x, c.y); ctx.lineTo(d.x, d.y); ctx.stroke();
    ctx.strokeStyle = fogc([104, 116, 128], v); ctx.lineWidth = Math.max(1, w * 0.18); ctx.stroke();
    if (w > 4) { ctx.fillStyle = fogc([24, 30, 36], v); [[a, b], [d, c]].forEach(function (s) { for (var k = 1; k < 6; k++) { var x = s[0].x + (s[1].x - s[0].x) * k / 6, y = s[0].y + (s[1].y - s[0].y) * k / 6; ctx.beginPath(); ctx.arc(x, y, w * 0.12, 0, 6.2832); ctx.fill(); } }); }   //리벳
    ctx.save(); ctx.globalCompositeOperation = 'lighter';
    var lit = id % 2 === 0, lamps = [P(-WX * 0.7, TOP, z), P(WX * 0.7, TOP, z)];
    if (lit) lamps.forEach(function (p) { var r = Math.max(2, p.s * 0.12), g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 3); g.addColorStop(0, 'rgba(210,250,255,' + (0.85 * v).toFixed(3) + ')'); g.addColorStop(1, 'rgba(120,220,255,0)'); ctx.fillStyle = g; ctx.fillRect(p.x - r * 3, p.y - r * 3, r * 6, r * 6); });
    if ((id + Math.floor(t / 9)) % 10 === 0) [P(-WX, 0.25, z), P(WX, 0.25, z)].forEach(function (p) { var r = Math.max(2, p.s * 0.07); ctx.fillStyle = 'rgba(255,90,60,' + (0.9 * v).toFixed(3) + ')'; ctx.beginPath(); ctx.arc(p.x, p.y, r, 0, 6.2832); ctx.fill(); });   //흐르듯 깜빡이는 붉은 유도등
    ctx.restore();
  }
  G.drawWater = drawWater;
  //(멀티) 물속 이동 거리도 함께 주고받음
  var oGet = G.bgGet, oSet = G.bgSet;
  G.bgGet = function () { var a = oGet ? oGet() : []; a[13] = travel; a[14] = lastT; return a; };
  G.bgSet = function (a) { if (oSet) oSet(a); if (a && a[13] != null) { travel = G.bgBlend ? G.bgBlend(travel, a[13], 0.8) : a[13]; } };
  var old = G.resetFactory; G.resetFactory = function () { travel = 0; lastT = -1; bubbles.length = 0; if (old) old.apply(G, arguments); };
})();
