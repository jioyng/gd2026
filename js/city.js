// ===== 콜로니 내부 미래 도시 (코드로 그리는 3D 원근 도시) + 전진감 워프 별빛 =====
// 소실점(게임의 진행 방향 목표점)을 향해 날아가는 느낌.
// 가운데는 비행 통로로 비워두고 양옆에 매끈한 유리 타워(네온 테두리, 빛줄기, 옥상 경고등),
// 멀리 지평선에는 스카이라인 실루엣, 바닥은 광택 있는 격자.
window.GDCity = (function () {
  var B = [];
  var ready = false;
  var Z_NEAR = 0.32, Z_FAR = 30, CAM_H = 2.2, LANE = 1.6;
  var seed = 11;
  function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }

  // 팔레트: 차분한 남색 유리 + 시안 네온, 일부 마젠타 포인트
  var NEON = [[110, 220, 255], [255, 110, 210]];
  var FRONT_TOP = [26, 52, 92], FRONT_BOT = [12, 24, 48];
  var SIDE_TOP = [40, 74, 124], SIDE_BOT = [18, 34, 64];
  var FOG = [70, 110, 160];

  function makeTower(z) {
    var left = rnd() < 0.5;
    var w = 0.55 + rnd() * 1.1;
    var gap = LANE + 0.4 + rnd() * 2.6;
    var x0 = left ? -(gap + w) : gap;
    var r = rnd();
    var h = r < 0.25 ? 4.5 + rnd() * 4 : 1.4 + rnd() * 3.2;   // 일부는 지평선 위로 솟는 고층
    return {
      x0: x0, x1: x0 + w, z: z, d: 0.5 + rnd() * 0.9, h: h, left: left,
      accent: rnd() < 0.22 ? 1 : 0,
      strips: 1 + Math.floor(rnd() * 3),                 // 세로 빛줄기 수
      bands: 3 + Math.floor(rnd() * 6),                  // 가로 층 띠 수
      step: rnd() < 0.35 ? 0.15 + rnd() * 0.2 : 0,       // 위가 한 단 좁아지는 타워
      spire: rnd() < 0.3,                                // 첨탑
      blink: rnd() * 6.28
    };
  }

  var skyline = null;   // 멀리 보이는 스카이라인 (한 번만 만들어 둠)
  function makeSkyline(W) {
    var c = document.createElement('canvas'); c.width = W * 3; c.height = 260;
    var g = c.getContext('2d');
    var x = 0;
    while (x < c.width) {
      var bw = 10 + rnd() * 34, bh = 30 + rnd() * 200;
      var grad = g.createLinearGradient(0, c.height - bh, 0, c.height);
      grad.addColorStop(0, 'rgba(60,100,160,0.9)'); grad.addColorStop(1, 'rgba(30,55,100,0.9)');
      g.fillStyle = grad; g.fillRect(x, c.height - bh, bw, bh);
      g.fillStyle = 'rgba(140,220,255,0.55)'; g.fillRect(x, c.height - bh, bw, 1.5);
      for (var k = 0; k < bh / 9; k++) if (rnd() < 0.35) { g.fillStyle = rnd() < 0.8 ? 'rgba(150,225,255,0.8)' : 'rgba(255,150,220,0.8)'; g.fillRect(x + 2 + rnd() * (bw - 4), c.height - bh + 4 + k * 9, 2, 1.5); }
      if (rnd() < 0.2) { g.fillStyle = 'rgba(255,80,80,0.9)'; g.fillRect(x + bw / 2 - 1, c.height - bh - 4, 2, 2); }
      x += bw + rnd() * 6;
    }
    return c;
  }

  function init(W) {
    B = [];
    for (var i = 0; i < 56; i++) B.push(makeTower(Z_NEAR + (i / 56) * (Z_FAR - Z_NEAR) + rnd() * 0.3));
    skyline = makeSkyline(W || 720);
    ready = true;
  }

  function rgb(c, a) { return 'rgba(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ',' + (a == null ? 1 : a) + ')'; }
  function mixc(c1, c2, t) { return [c1[0] + (c2[0] - c1[0]) * t, c1[1] + (c2[1] - c1[1]) * t, c1[2] + (c2[2] - c1[2]) * t]; }

  function draw(ctx, W, H, vx, vy, speed, t) {
    if (!ready) init(W);
    var f = W * 0.62;
    function sx(x, z) { return vx + x / z * f; }
    function sy(y, z) { return vy + (CAM_H - y) / z * f; }

    ctx.save();
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';

    // 멀리 스카이라인 (지평선 위, 살짝 좌우로 흐름)
    var sw = skyline.width, sh = skyline.height;
    var sOff = ((vx - W / 2) * 0.3 + t * 0.15) % (sw / 3);
    ctx.globalAlpha = 0.85;
    ctx.drawImage(skyline, -sw / 3 - sOff, vy - sh * 0.62, sw, sh * 0.62);
    ctx.globalAlpha = 1;

    // 바닥: 광택 있는 어두운 남색 + 지평선 쪽 빛 반사
    var g = ctx.createLinearGradient(0, vy, 0, H);
    g.addColorStop(0, 'rgb(70,118,170)');
    g.addColorStop(0.08, 'rgb(28,52,92)');
    g.addColorStop(0.5, 'rgb(14,28,56)');
    g.addColorStop(1, 'rgb(8,16,34)');
    ctx.fillStyle = g;
    ctx.fillRect(0, vy, W, H - vy);

    // 바닥 격자
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(110,200,255,0.16)';
    ctx.beginPath();
    for (var k = -16; k <= 16; k++) { ctx.moveTo(vx, vy); ctx.lineTo(sx(k * 1.0, 0.16), sy(0, 0.16)); }
    var off = (t * speed) % 1.0;
    for (var zz = 1 - off; zz < Z_FAR; zz += 1.0) {
      if (zz < Z_NEAR * 0.5) continue;
      var yy = sy(0, zz); ctx.moveTo(0, yy); ctx.lineTo(W, yy);
    }
    ctx.stroke();

    // 비행 통로 양쪽 빛 차선 (빛나는 선 + 흐르는 빛 점)
    ctx.strokeStyle = 'rgba(120,225,255,0.55)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(vx, vy); ctx.lineTo(sx(-LANE, 0.16), sy(0, 0.16));
    ctx.moveTo(vx, vy); ctx.lineTo(sx(LANE, 0.16), sy(0, 0.16));
    ctx.stroke();
    ctx.fillStyle = 'rgba(200,245,255,0.95)';
    for (var zl = 1 - ((t * speed * 3) % 2) / 2; zl < Z_FAR; zl += 1.2) {
      if (zl < Z_NEAR) continue;
      var s = Math.max(1.2, 7 / zl);
      ctx.fillRect(sx(-LANE, zl) - s / 2, sy(0, zl) - s / 3, s, s / 1.5);
      ctx.fillRect(sx(LANE, zl) - s / 2, sy(0, zl) - s / 3, s, s / 1.5);
    }

    // 타워 이동 + 재활용
    for (var i = 0; i < B.length; i++) {
      B[i].z -= speed;
      if (B[i].z + B[i].d < Z_NEAR) B[i] = makeTower(Z_FAR + rnd() * 2);
    }
    B.sort(function (a, b) { return b.z - a.z; });

    for (var j = 0; j < B.length; j++) {
      var b = B[j];
      var z1 = Math.max(b.z, Z_NEAR), z2 = b.z + b.d;
      if (z2 <= Z_NEAR) continue;
      var fog = Math.pow(Math.min(1, Math.max(0, (z1 - 2.5) / (Z_FAR - 2.5))), 0.75);
      var nearFade = Math.min(1, Math.max(0, (b.z - 0.5) / 1.6));
      if (nearFade <= 0.02) continue;
      var fx0 = sx(b.x0, z1), fx1 = sx(b.x1, z1);
      if (fx1 < -60 || fx0 > W + 60) continue;
      var neon = NEON[b.accent];
      var edgeA = (0.75 * (1 - fog)).toFixed(3);
      ctx.globalAlpha = nearFade;

      // 본체(아래)와 위쪽 좁아진 단
      var parts = b.step ? [[0, b.h * 0.62, 0], [b.h * 0.62, b.h, b.step]] : [[0, b.h, 0]];
      for (var p = 0; p < parts.length; p++) {
        var y0 = parts[p][0], y1 = parts[p][1], inset = (b.x1 - b.x0) * parts[p][2];
        var ax0 = b.x0 + inset, ax1 = b.x1 - inset;
        var X0 = sx(ax0, z1), X1 = sx(ax1, z1), YB = sy(y0, z1), YT = sy(y1, z1);
        var ix = b.left ? ax1 : ax0;

        // 옆면 (통로 쪽)
        var sg = ctx.createLinearGradient(0, YT, 0, YB);
        sg.addColorStop(0, rgb(mixc(SIDE_TOP, FOG, fog))); sg.addColorStop(1, rgb(mixc(SIDE_BOT, FOG, fog)));
        ctx.fillStyle = sg;
        ctx.beginPath();
        ctx.moveTo(sx(ix, z1), YB); ctx.lineTo(sx(ix, z1), YT);
        ctx.lineTo(sx(ix, z2), sy(y1, z2)); ctx.lineTo(sx(ix, z2), sy(y0, z2));
        ctx.closePath(); ctx.fill();

        // 윗면
        if (y1 < CAM_H) {
          ctx.fillStyle = rgb(mixc([46, 86, 140], FOG, fog));
          ctx.beginPath();
          ctx.moveTo(sx(ax0, z1), YT); ctx.lineTo(sx(ax1, z1), YT);
          ctx.lineTo(sx(ax1, z2), sy(y1, z2)); ctx.lineTo(sx(ax0, z2), sy(y1, z2));
          ctx.closePath(); ctx.fill();
        }

        // 앞면 (유리 느낌 그라데이션 + 반사광)
        var fg = ctx.createLinearGradient(X0, YT, X1, YB);
        fg.addColorStop(0, rgb(mixc(FRONT_TOP, FOG, fog)));
        fg.addColorStop(0.55, rgb(mixc(FRONT_BOT, FOG, fog)));
        fg.addColorStop(1, rgb(mixc([20, 40, 76], FOG, fog)));
        ctx.fillStyle = fg;
        ctx.fillRect(X0, YT, X1 - X0, YB - YT);

        // 네온 테두리
        ctx.strokeStyle = rgb(neon, edgeA);
        ctx.lineWidth = Math.max(1, 2.2 / Math.sqrt(z1));
        ctx.strokeRect(X0, YT, X1 - X0, YB - YT);
        ctx.beginPath(); ctx.moveTo(sx(ix, z1), YT); ctx.lineTo(sx(ix, z2), sy(y1, z2)); ctx.stroke();

        var fw = X1 - X0, fh = YB - YT;
        if (fw > 6 && fog < 0.92) {
          // 가로 층 띠 (은은하게)
          ctx.strokeStyle = rgb(neon, (0.18 * (1 - fog)).toFixed(3));
          ctx.lineWidth = 1;
          ctx.beginPath();
          for (var bd = 1; bd < b.bands; bd++) { var by = YT + fh * bd / b.bands; ctx.moveTo(X0, by); ctx.lineTo(X1, by); }
          ctx.stroke();
          // 세로 빛줄기 (위에서 아래로 흐르는 빛)
          for (var st = 0; st < b.strips; st++) {
            var lx = X0 + fw * (st + 1) / (b.strips + 1);
            var lg = ctx.createLinearGradient(0, YT, 0, YB);
            var ph = ((t * 0.01 + b.blink + st) % 1);
            lg.addColorStop(0, rgb(neon, 0));
            lg.addColorStop(Math.max(0, ph - 0.15), rgb(neon, 0.15 * (1 - fog)));
            lg.addColorStop(ph, rgb(neon, 0.9 * (1 - fog)));
            lg.addColorStop(Math.min(1, ph + 0.05), rgb(neon, 0.15 * (1 - fog)));
            lg.addColorStop(1, rgb(neon, 0.1 * (1 - fog)));
            ctx.fillStyle = lg;
            ctx.fillRect(lx - Math.max(0.6, fw * 0.02), YT, Math.max(1.2, fw * 0.04), fh);
          }
        }
      }

      // 첨탑 + 옥상 경고등
      var topY = sy(b.h, z1), cxT = (fx0 + fx1) / 2;
      if (b.spire) {
        ctx.strokeStyle = rgb([200, 230, 255], (0.7 * (1 - fog)).toFixed(3));
        ctx.lineWidth = Math.max(1, 1.5 / Math.sqrt(z1));
        ctx.beginPath(); ctx.moveTo(cxT, topY); ctx.lineTo(cxT, sy(b.h + 0.9, z1)); ctx.stroke();
        topY = sy(b.h + 0.9, z1);
      }
      var on = Math.sin(t * 0.12 + b.blink) > 0.3;
      if (on && fog < 0.95) {
        var br = Math.max(2, 9 / z1);
        var bgd = ctx.createRadialGradient(cxT, topY, 0, cxT, topY, br);
        bgd.addColorStop(0, 'rgba(255,120,120,' + (0.95 * (1 - fog)).toFixed(3) + ')');
        bgd.addColorStop(1, 'rgba(255,60,60,0)');
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = bgd; ctx.beginPath(); ctx.arc(cxT, topY, br, 0, Math.PI * 2); ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
      }
    }
    ctx.globalAlpha = 1;

    // 지평선 빛 띠 (콜로니 내부 조명)
    var hz = ctx.createLinearGradient(0, vy - 40, 0, vy + H * 0.1);
    hz.addColorStop(0, 'rgba(120,190,255,0)');
    hz.addColorStop(0.4, 'rgba(120,190,255,0.28)');
    hz.addColorStop(1, 'rgba(120,190,255,0)');
    ctx.fillStyle = hz;
    ctx.fillRect(0, vy - 40, W, H * 0.1 + 40);

    ctx.restore();
  }

  return { draw: draw, init: init };
})();

// ===== 전진감: 소실점에서 화면 밖으로 지나가는 별빛 줄기 (메인 화면 워프처럼) =====
window.GDWarp = (function () {
  var P = [], COUNT = 70;
  function spawn(p, fresh) {
    p.a = Math.random() * Math.PI * 2;
    p.d = fresh ? Math.random() * 400 : 4 + Math.random() * 30;
    p.v = 1.5 + Math.random() * 2.5;
    p.c = Math.random() < 0.15 ? '255,170,220' : (Math.random() < 0.5 ? '170,230,255' : '255,255,255');
  }
  for (var i = 0; i < COUNT; i++) { var p = {}; spawn(p, true); P.push(p); }

  // boost: 1 = 보통, 앞으로 갈 때 더 빠르게
  function draw(ctx, W, H, vx, vy, boost) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ctx.lineCap = 'round';
    var maxD = Math.sqrt(W * W + H * H);
    for (var i = 0; i < P.length; i++) {
      var p = P[i];
      var d0 = p.d;
      p.d += p.v * boost * (1 + p.d / 60);
      var ca = Math.cos(p.a), sa = Math.sin(p.a);
      var x0 = vx + ca * d0, y0 = vy + sa * d0 * 1.1;
      var x1 = vx + ca * p.d, y1 = vy + sa * p.d * 1.1;
      if (x1 < -40 || x1 > W + 40 || y1 < -40 || y1 > H + 40 || p.d > maxD) { spawn(p, false); continue; }
      var k = Math.min(1, p.d / (maxD * 0.45));
      ctx.strokeStyle = 'rgba(' + p.c + ',' + (0.15 + 0.7 * k).toFixed(3) + ')';
      ctx.lineWidth = 0.6 + 2.2 * k;
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    }
    ctx.restore();
  }
  return { draw: draw };
})();
