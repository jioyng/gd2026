// ===== 콜로니 아래 파괴된 도시 (코드로 그리는 3D 원근 도시) =====
// 소실점(게임의 진행 방향 목표점)을 향해 건물들이 다가오며 지나감.
// 가운데는 비행 통로(활주로)로 비워두고 양옆에 부서진 빌딩, 창문 불빛, 화재, 바닥 격자, 안개.
window.GDCity = (function () {
  var B = [];            // 건물 목록
  var ready = false;
  var Z_NEAR = 0.32, Z_FAR = 26, CAM_H = 2.4, LANE = 1.25;
  var seed = 7;
  function rnd() { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; }

  function makeBuilding(z) {
    var left = rnd() < 0.5;
    var w = 0.7 + rnd() * 1.6;
    var gap = LANE + 0.6 + rnd() * 3.0;
    var x0 = left ? -(gap + w) : gap;
    var tall = rnd();
    var h = tall < 0.15 ? 3.2 + rnd() * 2.2 : 0.5 + rnd() * 2.4;
    var broken = rnd() < 0.45;
    var b = {
      x0: x0, x1: x0 + w, z: z, d: 0.6 + rnd() * 1.4, h: h, left: left,
      broken: broken, cut: broken ? 0.25 + rnd() * 0.45 : 0,   // 무너진 정도
      fire: broken && rnd() < 0.35, flick: rnd() * 10,
      hue: rnd() < 0.2 ? 1 : 0, wins: []
    };
    // 창문(불 켜진 것만), 부서진 건물은 적게
    var cols = Math.max(2, Math.round(w * 4)), rows = Math.max(2, Math.round(h * 4));
    for (var r = 0; r < rows; r++) for (var c = 0; c < cols; c++) {
      if (rnd() < (broken ? 0.12 : 0.28)) b.wins.push([(c + 0.25) / cols, (r + 0.3) / rows, rnd() < 0.75 ? 0 : 1]);
    }
    return b;
  }

  function init() {
    B = [];
    for (var i = 0; i < 70; i++) B.push(makeBuilding(Z_NEAR + (i / 70) * (Z_FAR - Z_NEAR) + rnd() * 0.3));
    ready = true;
  }

  // 색 섞기 (안개)
  function mix(c1, c2, t) {
    return 'rgb(' + Math.round(c1[0] + (c2[0] - c1[0]) * t) + ',' + Math.round(c1[1] + (c2[1] - c1[1]) * t) + ',' + Math.round(c1[2] + (c2[2] - c1[2]) * t) + ')';
  }
  var FOG = [46, 72, 108];
  var FRONT = [[58, 82, 118], [70, 64, 92]];
  var SIDE = [[84, 112, 152], [98, 86, 120]];
  var TOP = [[104, 134, 170], [116, 104, 138]];

  // ctx: 캔버스, W/H: 화면 크기, vx/vy: 소실점, speed: 진행 속도, t: 시간(프레임)
  function draw(ctx, W, H, vx, vy, speed, t) {
    if (!ready) init();
    var f = W * 0.62;
    function sx(x, z) { return vx + x / z * f; }
    function sy(y, z) { return vy + (CAM_H - y) / z * f; }

    ctx.save();
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';

    // 바닥(지면) : 소실점 아래 전체
    var g = ctx.createLinearGradient(0, vy, 0, H);
    g.addColorStop(0, 'rgb(52,80,118)');
    g.addColorStop(0.25, 'rgb(30,46,72)');
    g.addColorStop(1, 'rgb(14,22,38)');
    ctx.fillStyle = g;
    ctx.fillRect(0, vy, W, H - vy);

    // 바닥 격자 (세로줄: 소실점에서 퍼짐, 가로줄: 다가옴)
    ctx.strokeStyle = 'rgba(110,200,255,0.22)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    for (var k = -14; k <= 14; k++) {
      var gx = k * 1.0;
      ctx.moveTo(vx, vy); ctx.lineTo(sx(gx, Z_NEAR * 0.5), sy(0, Z_NEAR * 0.5));
    }
    var off = (t * speed) % 1.0;
    for (var zz = 1 - off; zz < Z_FAR; zz += 1.0) {
      if (zz < Z_NEAR * 0.6) continue;
      var yy = sy(0, zz);
      ctx.moveTo(0, yy); ctx.lineTo(W, yy);
    }
    ctx.stroke();

    // 가운데 비행 통로 표시등
    ctx.fillStyle = 'rgba(140,225,255,0.75)';
    for (var zl = 1 - ((t * speed * 2) % 2) / 2; zl < Z_FAR; zl += 1.5) {
      if (zl < Z_NEAR) continue;
      var s = Math.max(1, 6 / zl);
      ctx.fillRect(sx(-LANE, zl) - s / 2, sy(0, zl) - s / 4, s, s / 2);
      ctx.fillRect(sx(LANE, zl) - s / 2, sy(0, zl) - s / 4, s, s / 2);
    }

    // 건물 이동 + 재활용
    for (var i = 0; i < B.length; i++) {
      B[i].z -= speed;
      if (B[i].z + B[i].d < Z_NEAR) {
        var nb = makeBuilding(Z_FAR + rnd() * 2);
        B[i] = nb;
      }
    }
    B.sort(function (a, b) { return b.z - a.z; });   // 먼 것부터

    for (var j = 0; j < B.length; j++) {
      var b = B[j];
      var z1 = Math.max(b.z, Z_NEAR), z2 = b.z + b.d;
      if (z2 <= Z_NEAR) continue;
      var fog = Math.min(1, Math.max(0, (z1 - 3) / (Z_FAR - 3)));
      fog = Math.pow(fog, 0.8);
      //카메라 바로 옆을 지나가는 건물은 화면을 가리지 않도록 서서히 투명하게
      var nearFade = Math.min(1, Math.max(0, (b.z - 0.5) / 1.6));
      if (nearFade <= 0.02) continue;
      ctx.globalAlpha = nearFade;
      var hT = b.h * (1 - b.cut);                 // 실제(무너진 뒤) 높이
      var fx0 = sx(b.x0, z1), fx1 = sx(b.x1, z1), fyB = sy(0, z1), fyT = sy(hT, z1);
      if (fx1 < -50 || fx0 > W + 50) continue;

      // 옆면 (통로 쪽)
      var ix = b.left ? b.x1 : b.x0;
      ctx.fillStyle = mix(SIDE[b.hue], FOG, fog);
      ctx.beginPath();
      ctx.moveTo(sx(ix, z1), sy(0, z1)); ctx.lineTo(sx(ix, z1), sy(hT, z1));
      ctx.lineTo(sx(ix, z2), sy(hT, z2)); ctx.lineTo(sx(ix, z2), sy(0, z2));
      ctx.closePath(); ctx.fill();

      // 윗면 (카메라보다 낮을 때)
      if (hT < CAM_H) {
        ctx.fillStyle = mix(TOP[b.hue], FOG, fog);
        ctx.beginPath();
        ctx.moveTo(sx(b.x0, z1), sy(hT, z1)); ctx.lineTo(sx(b.x1, z1), sy(hT, z1));
        ctx.lineTo(sx(b.x1, z2), sy(hT, z2)); ctx.lineTo(sx(b.x0, z2), sy(hT, z2));
        ctx.closePath(); ctx.fill();
      }

      // 앞면 (부서진 건물은 윗변이 들쭉날쭉)
      ctx.fillStyle = mix(FRONT[b.hue], FOG, fog);
      ctx.beginPath();
      ctx.moveTo(fx0, fyB);
      if (b.broken) {
        var steps = 5, fw = fx1 - fx0, fh = fyB - fyT;
        for (var s2 = 0; s2 <= steps; s2++) {
          var jag = ((s2 * 37 + Math.floor(b.flick * 10)) % 7) / 7;
          ctx.lineTo(fx0 + fw * s2 / steps, fyT + fh * 0.18 * jag);
        }
      } else {
        ctx.lineTo(fx0, fyT); ctx.lineTo(fx1, fyT);
      }
      ctx.lineTo(fx1, fyB);
      ctx.closePath(); ctx.fill();

      // 앞면 테두리 빛 (윤곽을 또렷하게)
      if (fog < 0.85) {
        ctx.strokeStyle = 'rgba(150,210,255,' + (0.35 * (1 - fog)).toFixed(3) + ')';
        ctx.lineWidth = 1;
        ctx.strokeRect(fx0, fyT, fx1 - fx0, fyB - fyT);
      }

      // 창문 불빛
      var fw2 = fx1 - fx0, fh2 = fyB - fyT;
      if (fw2 > 12 && fog < 0.9) {
        var ws = Math.max(1, fw2 / 14);
        for (var q = 0; q < b.wins.length; q++) {
          var wn = b.wins[q];
          ctx.fillStyle = wn[2] ? 'rgba(255,200,120,' + (0.85 * (1 - fog)).toFixed(3) + ')' : 'rgba(150,225,255,' + (0.85 * (1 - fog)).toFixed(3) + ')';
          ctx.fillRect(fx0 + fw2 * wn[0], fyT + fh2 * wn[1], ws, ws * 0.7);
        }
      }

      // 화재
      if (b.fire && fog < 0.95) {
        var fl = 0.7 + 0.3 * Math.sin(t * 0.3 + b.flick);
        var fr = Math.max(4, (fx1 - fx0) * 0.7) * fl;
        var cx = (fx0 + fx1) / 2, cy = fyT + (fyB - fyT) * 0.12;
        var fg = ctx.createRadialGradient(cx, cy, 0, cx, cy, fr);
        fg.addColorStop(0, 'rgba(255,230,160,' + (0.9 * (1 - fog)).toFixed(3) + ')');
        fg.addColorStop(0.35, 'rgba(255,120,40,' + (0.6 * (1 - fog)).toFixed(3) + ')');
        fg.addColorStop(1, 'rgba(255,60,20,0)');
        ctx.globalCompositeOperation = 'lighter';
        ctx.fillStyle = fg;
        ctx.beginPath(); ctx.arc(cx, cy, fr, 0, Math.PI * 2); ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
      }
    }

    ctx.globalAlpha = 1;
    // 지평선 안개 띠
    var hz = ctx.createLinearGradient(0, vy - 30, 0, vy + H * 0.12);
    hz.addColorStop(0, 'rgba(90,140,200,0)');
    hz.addColorStop(0.35, 'rgba(90,140,200,0.35)');
    hz.addColorStop(1, 'rgba(90,140,200,0)');
    ctx.fillStyle = hz;
    ctx.fillRect(0, vy - 30, W, H * 0.12 + 30);

    ctx.restore();
  }

  return { draw: draw, init: init };
})();
