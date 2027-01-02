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

  // ---------- 콜로니 내부 천장: 아치형 링 기둥 + 들보 + 배관 + 장치 + 끝부분 회전 허브 ----------
  var RIB_GAP = 2.2, RIB_RAD = 7.5;   //링 기둥 간격(깊이), 반지름
  var BEAMS = 14;                     //소실점에서 뻗어 나가는 들보 수(위쪽 반원)
  //기둥 구역 스타일: 진행할수록 차례로 바뀜
  var SECTORS = [
    { neon: '120,220,255', gate: '255,200,80', metal: [48, 66, 96],  shape: 'single', lamps: 8 },
    { neon: '255,120,220', gate: '120,220,255', metal: [58, 52, 92],  shape: 'double', lamps: 6 },
    { neon: '255,180,80',  gate: '255,90,90',   metal: [70, 60, 56],  shape: 'strut',  lamps: 10 },
    { neon: '110,255,170', gate: '255,230,120', metal: [44, 72, 70],  shape: 'dash',   lamps: 7 }
  ];
  var lampSprites = {};
  function lampFor(rgb) { return lampSprites[rgb] || (lampSprites[rgb] = glowSprite(rgb, 32)); }
  //(최적화) 매 프레임 같은 모양인 것은 미리 한 번만 그려두고 재사용
  var beamLayer = null, beamKey = '', lampSprite = null, beaconSprite = null;
  function glowSprite(rgb, size) {
    var c = document.createElement('canvas'); c.width = c.height = size;
    var g = c.getContext('2d'), r = size / 2;
    var gr = g.createRadialGradient(r, r, 0, r, r, r);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(' + rgb + ',0.9)'); gr.addColorStop(1, 'rgba(' + rgb + ',0)');
    g.fillStyle = gr; g.fillRect(0, 0, size, size);
    return c;
  }
  //들보+배관+천장 어둡게: 소실점이 가운데인 큰 캔버스에 한 번 그려둠(시점이 움직이면 위치만 옮겨 그림)
  function makeBeamLayer(W, H, f) {
    var c = document.createElement('canvas'); c.width = W * 2; c.height = H * 2;
    var g = c.getContext('2d'), vx = W, vy = H;
    var cg = g.createRadialGradient(vx, vy, 10, vx, vy, Math.max(W, H));
    cg.addColorStop(0, 'rgba(10,20,40,0.15)'); cg.addColorStop(1, 'rgba(6,12,26,0.55)');
    g.fillStyle = cg; g.fillRect(0, 0, W * 2, H);
    for (var b = 0; b <= BEAMS; b++) {
      var a = Math.PI + (b / BEAMS) * Math.PI;
      var ca = Math.cos(a), sa = Math.sin(a);
      var r0 = RIB_RAD / 40 * f, r1 = RIB_RAD / 0.35 * f;
      var x0 = vx + ca * r0, y0 = vy + sa * r0, x1 = vx + ca * r1, y1 = vy + sa * r1;
      var bg = g.createLinearGradient(x0, y0, x1, y1);
      bg.addColorStop(0, 'rgba(70,100,140,0.15)'); bg.addColorStop(1, 'rgba(70,100,140,0.85)');
      g.strokeStyle = bg; g.lineWidth = (b % 2 == 0) ? 14 : 6;
      g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
      g.strokeStyle = 'rgba(160,210,255,0.35)'; g.lineWidth = 1.2;
      g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke();
      if (b % 2 == 0) {
        var nx = -sa, ny = ca;
        g.strokeStyle = 'rgba(120,150,190,0.55)'; g.lineWidth = 2.5;
        [-11, 11].forEach(function (o) {
          g.beginPath(); g.moveTo(x0 + nx * o * 0.15, y0 + ny * o * 0.15); g.lineTo(x1 + nx * o, y1 + ny * o); g.stroke();
        });
      }
    }
    return c;
  }

  function drawCeiling(ctx, W, H, vx, vy, speed, t, f) {
    if (!(W >= 1 && H >= 1)) return;   //(안전) 화면 크기가 0일 때(창이 숨겨지거나 줄어든 순간) 그리지 않음 -> 오류로 게임이 멈추지 않게
    var travelNow = travel;
    if (!lampSprite) { lampSprite = glowSprite('120,220,255', 32); beaconSprite = glowSprite('255,70,70', 32); }
    var key = W + 'x' + H;
    if (!beamLayer || beamKey != key) { beamLayer = makeBeamLayer(W, H, f); beamKey = key; }
    ctx.save();
    //지평선 위쪽만
    ctx.beginPath(); ctx.rect(-W, -H, W * 3, H + vy + 2); ctx.clip();   //(기울어져도 빈 곳 없도록 넓게)
    //천장 어둡게 + 들보 + 배관 (미리 그려둔 그림)
    ctx.drawImage(beamLayer, vx - W, vy - H);

    //링 기둥(아치): 앞으로 다가오며 지나감
    var phase = travel % RIB_GAP;
    var ribs = [];
    for (var z = RIB_GAP - phase + 0.25; z < 34; z += RIB_GAP) ribs.push(z);
    ribs.sort(function (p, q) { return q - p; });   //먼 것부터
    for (var i = 0; i < ribs.length; i++) {
      var zz = ribs[i];
      var R = RIB_RAD / zz * f;
      if (R > Math.max(W, H) * 3) continue;
      var fog = Math.min(1, Math.max(0, (zz - 3) / 28));
      var near = Math.min(1, Math.max(0, (zz - 0.8) / 2.4));      //가까운 링은 일찍부터 서서히 투명(지나갈 때 번쩍이지 않도록)
      var th = Math.max(2, 0.35 / zz * f);                        //링 두께
      ctx.globalAlpha = near;
      //구역(섹터): 진행할수록 16개 기둥마다 기둥 모양/색이 바뀜, 8번째마다 '게이트' 기둥
      var ribIdx = Math.round((travel + zz) / RIB_GAP);
      var sector = Math.floor(ribIdx / 16) % SECTORS.length;
      var sc = SECTORS[sector], gate = (ribIdx % 8 == 0);
      var neonRGB = gate ? sc.gate : sc.neon;
      //링 본체(금속)
      ctx.strokeStyle = 'rgba(' + Math.round(sc.metal[0] + 40 * fog) + ',' + Math.round(sc.metal[1] + 50 * fog) + ',' + Math.round(sc.metal[2] + 60 * fog) + ',' + (0.95 - fog * 0.5).toFixed(3) + ')';
      ctx.lineWidth = th * (gate ? 1.5 : 1);
      if (sc.shape == 'dash') ctx.setLineDash([th * 2.2, th * 0.9]);
      ctx.beginPath(); ctx.arc(vx, vy, R, Math.PI, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      if (sc.shape == 'double') {   //두 겹 기둥
        ctx.lineWidth = th * 0.45;
        ctx.beginPath(); ctx.arc(vx, vy, R * 1.06, Math.PI, Math.PI * 2); ctx.stroke();
      }
      if (sc.shape == 'strut') {    //안쪽으로 뻗은 버팀대
        ctx.lineWidth = Math.max(1, th * 0.35);
        ctx.beginPath();
        for (var sI = 1; sI < 6; sI++) { var sa2 = Math.PI + sI * Math.PI / 6; ctx.moveTo(vx + Math.cos(sa2) * R, vy + Math.sin(sa2) * R); ctx.lineTo(vx + Math.cos(sa2) * R * 0.86, vy + Math.sin(sa2) * R * 0.86); }
        ctx.stroke();
        ctx.beginPath(); ctx.arc(vx, vy, R * 0.86, Math.PI, Math.PI * 2); ctx.lineWidth = Math.max(1, th * 0.2); ctx.stroke();
      }
      //링 안쪽 네온 띠 (게이트는 경고 줄무늬)
      ctx.strokeStyle = 'rgba(' + neonRGB + ',' + (0.7 * (1 - fog)).toFixed(3) + ')';
      ctx.lineWidth = Math.min(gate ? 9 : 6, Math.max(1, th * (gate ? 0.3 : 0.18)));   //두께 제한
      if (gate) ctx.setLineDash([Math.max(4, th * 0.6), Math.max(4, th * 0.6)]);
      ctx.beginPath(); ctx.arc(vx, vy, R - th * 0.32, Math.PI, Math.PI * 2); ctx.stroke();
      ctx.setLineDash([]);
      //링 바깥 테두리
      ctx.strokeStyle = 'rgba(170,200,235,' + (0.5 * (1 - fog)).toFixed(3) + ')';
      ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(vx, vy, R + th * 0.5, Math.PI, Math.PI * 2); ctx.stroke();
      //링 위 조명등 (구역 색)
      if (fog < 0.85) {
        ctx.globalCompositeOperation = 'lighter';
        var la0 = ctx.globalAlpha;
        ctx.globalAlpha = la0 * 0.75 * (1 - fog);
        var lr = Math.min(7, Math.max(1.5, th * 0.35)) * 2.2;   //조명 크기 제한(가까이 와도 커지지 않음)
        var spr = lampFor(neonRGB), lampN = sc.lamps;
        for (var L = 1; L < lampN; L++) {
          var la = Math.PI + L * Math.PI / lampN;
          var lx = vx + Math.cos(la) * (R - th * 0.32), ly = vy + Math.sin(la) * (R - th * 0.32);
          ctx.drawImage(spr, lx - lr, ly - lr, lr * 2, lr * 2);   //미리 그려둔 빛 그림 사용
        }
        ctx.globalAlpha = la0;
        ctx.globalCompositeOperation = 'source-over';
      }
      //링에 달린 장치(깜빡이는 모듈): 링마다 위치가 다름
      if (fog < 0.7) {
        var seedA = Math.floor(zz * 7 + Math.floor(travel / RIB_GAP) * 3) % 5;
        var ma = Math.PI + (0.22 + seedA * 0.14) * Math.PI;
        var mx = vx + Math.cos(ma) * R, my = vy + Math.sin(ma) * R;
        var mw = th * 1.6, mh = th * 1.0;
        ctx.save(); ctx.translate(mx, my); ctx.rotate(ma + Math.PI / 2);
        ctx.fillStyle = '#3a4660'; ctx.fillRect(-mw / 2, -mh / 2, mw, mh);
        ctx.strokeStyle = 'rgba(140,200,255,0.6)'; ctx.lineWidth = 1; ctx.strokeRect(-mw / 2, -mh / 2, mw, mh);
        if (Math.sin(t * 0.15 + zz) > 0) {
          ctx.globalCompositeOperation = 'lighter';
          ctx.fillStyle = 'rgba(255,90,90,0.95)'; ctx.beginPath(); ctx.arc(mw * 0.3, 0, Math.max(1.5, mh * 0.18), 0, Math.PI * 2); ctx.fill();
        }
        ctx.restore();
      }
      ctx.globalAlpha = 1;
    }

    //콜로니 끝 회전 허브(장치)
    ctx.globalCompositeOperation = 'lighter';
    var hr = Math.max(26, W * 0.05);
    var hg = ctx.createRadialGradient(vx, vy, 0, vx, vy, hr * 2.4);
    hg.addColorStop(0, 'rgba(200,240,255,0.55)'); hg.addColorStop(0.3, 'rgba(110,200,255,0.25)'); hg.addColorStop(1, 'rgba(60,140,255,0)');
    ctx.fillStyle = hg; ctx.beginPath(); ctx.arc(vx, vy, hr * 2.4, 0, Math.PI * 2); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    ctx.lineWidth = 2;
    for (var s = 0; s < 3; s++) {
      var rr = hr * (0.5 + s * 0.35), rot = t * (0.01 + s * 0.006) * (s % 2 ? -1 : 1);
      ctx.strokeStyle = 'rgba(170,225,255,' + (0.8 - s * 0.2) + ')';
      for (var k = 0; k < 6; k++) {
        ctx.beginPath(); ctx.arc(vx, vy, rr, rot + k * Math.PI / 3, rot + k * Math.PI / 3 + 0.7); ctx.stroke();
      }
    }
    ctx.restore();
  }

  var travel = 0;   //누적 이동 거리(속도가 바뀌어도 기둥/바닥이 튀지 않도록 시간×속도 대신 사용)
  var factoryTravel = 0;
  // STAGE 02: 도시 통로를 용광로와 배관이 둘러싼 공업 지구로 전환
  // 먼 쪽(a, 반폭 ha)에서 가까운 쪽(b, 반폭 hb)으로 굵어지는 띠를 사다리꼴 하나로 칠함
  function pipeQuad(ctx, ax, ay, bx, by, nx, ny, ha, hb, color) {
    ctx.fillStyle = color; ctx.beginPath();
    ctx.moveTo(ax + nx * ha, ay + ny * ha); ctx.lineTo(bx + nx * hb, by + ny * hb);
    ctx.lineTo(bx - nx * hb, by - ny * hb); ctx.lineTo(ax - nx * ha, ay - ny * ha);
    ctx.closePath(); ctx.fill();
  }
  function drawFactory(ctx, W, H, vx, vy, speed, t, roll, zoom) {
    factoryTravel += speed * 0.85;
    var f = W * 0.62 * (zoom || 1);
    function sx(x, z) { return vx + x / z * f; }
    function sy(y, z) { return vy + (2.2 - y) / z * f; }
    ctx.save();
    if (roll) { ctx.translate(vx, vy); ctx.rotate(roll); ctx.translate(-vx, -vy); }
    window.__gdFactoryView = { vx: vx, vy: vy, f: f, m: ctx.getTransform ? ctx.getTransform() : null };   //배관 위 적(파이프 크롤러)이 같은 원근·기울기로 배관에 붙도록 공유
    var sky = ctx.createLinearGradient(0, 0, 0, vy + 30);
    sky.addColorStop(0, '#090d14'); sky.addColorStop(1, '#39231a');
    ctx.fillStyle = sky; ctx.fillRect(-W, -H, W * 3, H * 3);

    // 거대한 천장 보와 열기 띠
    ctx.fillStyle = '#111820'; ctx.fillRect(-W, -H, W * 3, vy + H * 0.03);
    ctx.strokeStyle = 'rgba(174,111,59,0.65)'; ctx.lineWidth = Math.max(4, W * 0.012);
    for (var beam = -2; beam <= 2; beam++) {
      ctx.beginPath(); ctx.moveTo(vx + beam * W * 0.08, -H); ctx.lineTo(vx + beam * W * 0.38, vy + 8); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(255,173,72,0.52)'; ctx.lineWidth = Math.max(3, W * 0.009);
    ctx.beginPath(); ctx.moveTo(-W, vy * 0.32); ctx.bezierCurveTo(vx - W * 0.25, vy * 0.48, vx - W * 0.18, vy * 0.3, vx, vy * 0.36); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(W * 2, vy * 0.3); ctx.bezierCurveTo(vx + W * 0.3, vy * 0.5, vx + W * 0.18, vy * 0.3, vx, vy * 0.39); ctx.stroke();

    // 원근감 있는 용광로 벽, 굴뚝과 경고등
    for (var side = -1; side <= 1; side += 2) {
      for (var i = 0; i < 13; i++) {
        // 전진하면 원근 깊이값이 줄어 기둥이 소실점에서 플레이어 쪽으로 커지며 다가온다.
        var z = 1.1 + (((i * 2.1 - factoryTravel * 2) % 25 + 25) % 25), unit = 1 / z;
        var x = side * (2.35 + (i % 3) * 0.48), w = (0.75 + (i % 4) * 0.12) * unit * f;
        var top = sy(1.7 + (i % 4) * 0.65, z), bottom = sy(0, z), px = sx(x, z);
        if (bottom < vy || px < -w - W || px > W + w) continue;
        var h = Math.max(2, bottom - top);
        ctx.globalAlpha = Math.min(0.92, 0.18 + 7 / z);
        ctx.fillStyle = i % 2 ? '#373833' : '#4a3930'; ctx.fillRect(px - w / 2, top, w, h);
        ctx.fillStyle = 'rgba(237,126,49,0.3)'; ctx.fillRect(px - w / 2, top, w, Math.max(1, h * 0.08));
        ctx.strokeStyle = 'rgba(207,144,79,0.65)'; ctx.lineWidth = Math.max(1, 2 / z); ctx.strokeRect(px - w / 2, top, w, h);
        for (var deck = 1; deck < 4; deck++) {
          ctx.fillStyle = deck % 2 ? 'rgba(255,169,67,0.7)' : 'rgba(124,205,220,0.55)';
          ctx.fillRect(px - w * 0.31, top + h * deck / 4, w * 0.62, Math.max(1, 2 / z));
        }
        if (i % 2 === 0) {
          var chimneyW = Math.max(2, w * 0.13), chimneyH = h * 0.38;
          ctx.fillStyle = '#252a2d'; ctx.fillRect(px - chimneyW / 2, top - chimneyH, chimneyW, chimneyH);
          ctx.fillStyle = Math.sin(t * 0.15 + i) > 0 ? '#ff5938' : '#ffbb4d';
          ctx.beginPath(); ctx.arc(px, top - chimneyH, Math.max(1.5, 4 / z), 0, Math.PI * 2); ctx.fill();
        }
      }
    }
    ctx.globalAlpha = 1;

    // 원근 지평선 위로 솟은 경수로 냉각탑과 반응로 건물
    for (var reactorSide = -1; reactorSide <= 1; reactorSide += 2) {
      var tz = 11, tx = reactorSide * 3.35, towerBase = sy(2.15, tz), towerTop = sy(8.1, tz), towerW = f * 2.7 / tz;
      var towerGrad = ctx.createLinearGradient(sx(tx - 1.3, tz), towerTop, sx(tx + 1.3, tz), towerTop);
      towerGrad.addColorStop(0, '#273235'); towerGrad.addColorStop(.42, '#64736d'); towerGrad.addColorStop(.7, '#3a4947'); towerGrad.addColorStop(1, '#1b272b');
      ctx.fillStyle = towerGrad; ctx.beginPath();
      ctx.moveTo(sx(tx - 1.28, tz), towerBase); ctx.lineTo(sx(tx - .93, tz), towerTop + (towerBase - towerTop) * .18);
      ctx.quadraticCurveTo(sx(tx - .69, tz), towerTop, sx(tx, tz), towerTop);
      ctx.quadraticCurveTo(sx(tx + .69, tz), towerTop, sx(tx + .93, tz), towerTop + (towerBase - towerTop) * .18);
      ctx.lineTo(sx(tx + 1.28, tz), towerBase); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(198,213,184,.72)'; ctx.lineWidth = Math.max(2, towerW * .018); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,177,78,.76)'; ctx.lineWidth = Math.max(2, towerW * .022); ctx.beginPath(); ctx.moveTo(sx(tx - .99, tz), sy(6.45, tz)); ctx.lineTo(sx(tx + .99, tz), sy(6.45, tz)); ctx.stroke();
      ctx.strokeStyle = 'rgba(184,198,176,.54)'; ctx.lineWidth = Math.max(1, towerW * .012); ctx.beginPath(); ctx.ellipse(sx(tx, tz), towerTop, towerW * .34, Math.max(2, towerW * .08), 0, 0, Math.PI * 2); ctx.stroke();
      var plumeX = sx(tx, tz) + Math.sin(t * .012 + reactorSide) * towerW * .16;
      for (var puff = 0; puff < 4; puff++) { var py = towerTop - puff * towerW * .16 - Math.sin(t * .02 + puff) * 3, pr = towerW * (.16 + puff * .035); ctx.fillStyle = 'rgba(183,198,193,' + (.2 - puff * .032) + ')'; ctx.beginPath(); ctx.ellipse(plumeX + Math.sin(t * .009 + puff) * towerW * .07, py, pr, pr * .52, 0, 0, Math.PI * 2); ctx.fill(); }
      // 냉각탑 표면: 쌍곡면 느낌의 세로 골조와 가로 띠, 아래 흡기구
      ctx.save(); ctx.beginPath();
      ctx.moveTo(sx(tx - 1.28, tz), towerBase); ctx.lineTo(sx(tx - .93, tz), towerTop + (towerBase - towerTop) * .18);
      ctx.quadraticCurveTo(sx(tx - .69, tz), towerTop, sx(tx, tz), towerTop);
      ctx.quadraticCurveTo(sx(tx + .69, tz), towerTop, sx(tx + .93, tz), towerTop + (towerBase - towerTop) * .18);
      ctx.lineTo(sx(tx + 1.28, tz), towerBase); ctx.closePath(); ctx.clip();
      ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(20,28,30,.35)';
      for (var rib = -6; rib <= 6; rib++) { ctx.beginPath(); ctx.moveTo(sx(tx + rib * .2, tz), towerBase); ctx.quadraticCurveTo(sx(tx + rib * .1, tz), sy(5.6, tz), sx(tx + rib * .16, tz), towerTop); ctx.stroke(); }
      ctx.strokeStyle = 'rgba(160,176,165,.18)'; for (var band = 0; band < 7; band++) { var by = sy(2.6 + band * .8, tz); ctx.beginPath(); ctx.moveTo(sx(tx - 1.4, tz), by); ctx.lineTo(sx(tx + 1.4, tz), by); ctx.stroke(); }
      var stain = ctx.createLinearGradient(0, towerTop, 0, towerBase); stain.addColorStop(0, 'rgba(10,12,12,.35)'); stain.addColorStop(.25, 'rgba(10,12,12,0)'); stain.addColorStop(.85, 'rgba(0,0,0,0)'); stain.addColorStop(1, 'rgba(0,0,0,.35)');
      ctx.fillStyle = stain; ctx.fillRect(sx(tx - 1.4, tz), towerTop, sx(tx + 1.4, tz) - sx(tx - 1.4, tz), towerBase - towerTop);
      ctx.restore();
      ctx.fillStyle = 'rgba(12,16,18,.85)'; for (var leg = -5; leg <= 5; leg++) { var lgx = sx(tx + leg * .23, tz), lgw = Math.max(1, towerW * .03); ctx.fillRect(lgx - lgw / 2, towerBase - towerW * .07, lgw, towerW * .07); }   //흡기구 기둥
      // 앞쪽 반응로 건물: 격납 돔 + 부속 건물 + 배관 + 경고등 (예전의 단순 사각형 대체)
      var rx = sx(reactorSide * 2.65, 7), ry = sy(3.15, 7), rw = f * 1.35 / 7, rh = f * 1.45 / 7;
      var annexW = rw * .95, annexH = rh * .55, annexX = rx - reactorSide * rw * .28 - annexW / 2;
      var aG = ctx.createLinearGradient(annexX, 0, annexX + annexW, 0); aG.addColorStop(0, '#1f282a'); aG.addColorStop(.5, '#34403f'); aG.addColorStop(1, '#1a2224');
      ctx.fillStyle = aG; ctx.fillRect(annexX, ry - annexH, annexW, annexH);
      ctx.fillStyle = '#151b1d'; ctx.fillRect(annexX - annexW * .03, ry - annexH - annexH * .06, annexW * 1.06, annexH * .07);   //지붕 처마
      for (var wy = 0; wy < 2; wy++) for (var wx = 0; wx < 5; wx++) { var lit = ((wx * 7 + wy * 3 + reactorSide * 5) % 4) !== 0; ctx.fillStyle = lit ? 'rgba(255,196,110,' + (.55 + .2 * Math.sin(t * .03 + wx + wy)) + ')' : 'rgba(40,52,55,.9)'; ctx.fillRect(annexX + annexW * (.08 + wx * .18), ry - annexH * (.78 - wy * .34), annexW * .1, annexH * .14); }
      var domeR = rw * .42, domeCx = rx + reactorSide * rw * .18, domeBase = ry, cylH = rh * .5;
      var dG = ctx.createLinearGradient(domeCx - domeR, 0, domeCx + domeR, 0); dG.addColorStop(0, '#2a3536'); dG.addColorStop(.38, '#8b9a92'); dG.addColorStop(.62, '#5d6c68'); dG.addColorStop(1, '#222c2e');
      ctx.fillStyle = dG; ctx.beginPath(); ctx.moveTo(domeCx - domeR, domeBase); ctx.lineTo(domeCx - domeR, domeBase - cylH); ctx.arc(domeCx, domeBase - cylH, domeR, Math.PI, 0); ctx.lineTo(domeCx + domeR, domeBase); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(200,214,196,.55)'; ctx.lineWidth = Math.max(1, rw * .012); ctx.stroke();
      ctx.strokeStyle = 'rgba(25,32,34,.45)'; ctx.lineWidth = 1; for (var ring = 1; ring <= 3; ring++) { var ryy = domeBase - cylH * ring / 3.2; ctx.beginPath(); ctx.ellipse(domeCx, ryy, domeR, domeR * .12, 0, 0, Math.PI); ctx.stroke(); }
      ctx.beginPath(); ctx.ellipse(domeCx, domeBase - cylH, domeR, domeR * .14, 0, 0, Math.PI); ctx.stroke();
      ctx.strokeStyle = 'rgba(255,184,70,.8)'; ctx.lineWidth = Math.max(1.5, rw * .02); ctx.beginPath(); ctx.ellipse(domeCx, domeBase - cylH * .35, domeR, domeR * .12, 0, 0, Math.PI); ctx.stroke();   //노란 안전 띠
      var hi = ctx.createRadialGradient(domeCx - domeR * .35, domeBase - cylH - domeR * .55, 0, domeCx - domeR * .35, domeBase - cylH - domeR * .55, domeR * .6); hi.addColorStop(0, 'rgba(230,240,230,.35)'); hi.addColorStop(1, 'rgba(230,240,230,0)'); ctx.fillStyle = hi; ctx.beginPath(); ctx.arc(domeCx, domeBase - cylH, domeR, Math.PI, 0); ctx.fill();   //돔 반사광
      ctx.strokeStyle = '#3c4a4a'; ctx.lineWidth = Math.max(2, rw * .045); ctx.lineCap = 'round';   //돔과 부속 건물을 잇는 배관
      for (var pp = 0; pp < 2; pp++) { var pyy = ry - annexH * (.25 + pp * .25); ctx.beginPath(); ctx.moveTo(annexX + (reactorSide > 0 ? annexW : 0), pyy); ctx.lineTo(domeCx - reactorSide * domeR, pyy); ctx.stroke(); }
      ctx.strokeStyle = 'rgba(160,176,165,.5)'; ctx.lineWidth = 1; var stackX = annexX + annexW * (reactorSide > 0 ? .18 : .82); ctx.strokeRect(stackX - rw * .03, ry - annexH - rh * .55, rw * .06, rh * .55);   //배기 스택(격자 탑)
      for (var st = 1; st < 6; st++) { var sty = ry - annexH - rh * .55 * st / 6; ctx.beginPath(); ctx.moveTo(stackX - rw * .03, sty); ctx.lineTo(stackX + rw * .03, sty - rh * .09); ctx.stroke(); }
      var blink = (Math.floor(t / 28) + (reactorSide > 0 ? 1 : 0)) % 2 === 0;   //항공 경고등 깜빡임
      ctx.fillStyle = blink ? 'rgba(255,70,50,.95)' : 'rgba(120,30,25,.7)'; ctx.beginPath(); ctx.arc(stackX, ry - annexH - rh * .57, Math.max(1.5, rw * .025), 0, Math.PI * 2); ctx.fill();
      if (blink) { ctx.fillStyle = 'rgba(255,80,60,.25)'; ctx.beginPath(); ctx.arc(stackX, ry - annexH - rh * .57, Math.max(4, rw * .08), 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = 'rgba(255,159,54,.85)'; ctx.beginPath(); ctx.arc(domeCx, domeBase - cylH - domeR * .98, Math.max(1.5, rw * .022), 0, Math.PI * 2); ctx.fill();
    }

    // 바닥의 금속 격자와 황색 안전선
    var floor = ctx.createLinearGradient(0, vy, 0, H);
    floor.addColorStop(0, '#40332c'); floor.addColorStop(0.24, '#26282a'); floor.addColorStop(1, '#11171b');
    ctx.fillStyle = floor; ctx.fillRect(-W, vy, W * 3, H * 2);
    // 도로 양쪽을 따라 달리는 굵은 송수관: 바닥 위에 그려 화면에서 확실히 보이게 한다.
    for (var pipeSide = -1; pipeSide <= 1; pipeSide += 2) {
      ctx.lineCap = 'round';   //(예전 관 그리기에서 설정되던 값: 아래 플랜지/받침대 선이 그대로 보이게 유지)
      for (var pipe = 0; pipe < 4; pipe++) {
        var pipeX = pipeSide * (1.48 + pipe * .18), pipeY = .10 + pipe * .17;
        // (최적화) 관은 소실점으로 모이는 직선이고 굵기도 거리에 비례하므로, 예전처럼 토막마다 선을 긋지 않고
        // 층(그림자 / 몸통 / 반사광)마다 사다리꼴 하나로 칠한다. 모양은 같고 그리기 횟수는 약 100분의 1.
        var zFar = 24, zNear = .85, rK = f * (.078 + (pipe % 2) * .012);
        var ax = sx(pipeX, zFar), ay = sy(pipeY, zFar), bx = sx(pipeX, zNear), by = sy(pipeY, zNear), rA = rK / zFar, rB = rK / zNear;
        var dl = Math.hypot(bx - ax, by - ay) || 1, nx = -(by - ay) / dl, ny = (bx - ax) / dl;
        pipeQuad(ctx, ax, ay, bx, by, nx, ny, rA * .95, rB * .95, 'rgba(16,22,25,.95)');
        pipeQuad(ctx, ax, ay, bx, by, nx, ny, rA * .625, rB * .625, pipe % 2 ? 'rgba(107,145,148,.95)' : 'rgba(177,128,76,.98)');
        pipeQuad(ctx, ax - rA * .18, ay - rA * .18, bx - rB * .18, by - rB * .18, nx, ny, Math.max(.75, rA * .08), Math.max(.75, rB * .08), 'rgba(238,216,163,.82)');
        // 반복 플랜지와 안전색 밴드가 도로 쪽으로 다가온다.
        var flangeZ = 1.25 + ((factoryTravel * .9 + pipe * 2.6) % 3.2), fx = sx(pipeX, flangeZ), fy = sy(pipeY, flangeZ), fr = f * .09 / flangeZ;
        ctx.fillStyle = '#182024'; ctx.strokeStyle = 'rgba(255,181,79,.95)'; ctx.lineWidth = Math.max(2, fr * .16); ctx.beginPath(); ctx.ellipse(fx, fy, fr * .7, fr * .35, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
        ctx.fillStyle = 'rgba(255,185,75,.95)'; ctx.fillRect(fx - fr * .58, fy - fr * .12, fr * 1.16, Math.max(2, fr * .16));
      }
      // 배관을 받치는 프레임과 가로 버팀대
      for (var rackZ = 2.4 + ((factoryTravel * .85) % 3.4); rackZ < 23; rackZ += 3.4) {
        var rackX = sx(pipeSide * 1.8, rackZ), yTop = sy(.72, rackZ), yBot = sy(.02, rackZ), rackW = f * .48 / rackZ;
        ctx.strokeStyle = 'rgba(193,164,111,.78)'; ctx.lineWidth = Math.max(2, f * .025 / rackZ); ctx.beginPath(); ctx.moveTo(rackX - rackW * .5, yTop); ctx.lineTo(rackX - rackW * .5, yBot); ctx.moveTo(rackX + rackW * .5, yTop); ctx.lineTo(rackX + rackW * .5, yBot); ctx.moveTo(rackX - rackW * .5, yTop); ctx.lineTo(rackX + rackW * .5, yTop); ctx.moveTo(rackX - rackW * .5, yBot); ctx.lineTo(rackX + rackW * .5, yBot); ctx.stroke();
      }
      // 도로 가장자리의 배수 홈과 황색 안전턱
      var edgeX = sx(pipeSide * 1.55, 1.5), edgeY = sy(0, 1.5);
      ctx.strokeStyle = 'rgba(255,184,68,.92)'; ctx.lineWidth = Math.max(3, f * .045 / 1.5); ctx.beginPath(); ctx.moveTo(sx(pipeSide * 1.55, 20), sy(0, 20)); ctx.lineTo(edgeX, edgeY); ctx.stroke();
      ctx.strokeStyle = 'rgba(5,11,13,.96)'; ctx.lineWidth = Math.max(4, f * .08 / 1.5); ctx.beginPath(); ctx.moveTo(sx(pipeSide * 1.8, 20), sy(0, 20)); ctx.lineTo(sx(pipeSide * 1.8, 1.5), sy(0, 1.5)); ctx.stroke();
    }
    // 바닥 위에 양쪽 배수로와 반복되는 그레이팅을 그려 설비 통로를 강조한다.
    for (var drainSide = -1; drainSide <= 1; drainSide += 2) {
      var drainX = sx(drainSide * 1.58, 0.42), drainY = sy(0, 0.42), drainW = f * 0.42 / 0.42, drainH = Math.max(4, H * 0.045);
      ctx.fillStyle = 'rgba(9,15,17,0.82)'; ctx.fillRect(drainX - drainW * 0.5, drainY - drainH * 0.35, drainW, drainH);
      ctx.strokeStyle = 'rgba(192,153,91,0.48)'; ctx.lineWidth = 2; ctx.beginPath();
      for (var grate = 0; grate <= 12; grate++) { var gx = drainX - drainW * 0.5 + drainW * grate / 12; ctx.moveTo(gx, drainY - drainH * 0.35); ctx.lineTo(gx - drainSide * drainH * 0.35, drainY + drainH * 0.6); }
      ctx.stroke();
    }
    ctx.lineWidth = 1; ctx.strokeStyle = 'rgba(174,156,126,0.22)'; ctx.beginPath();
    for (var k = -12; k <= 12; k++) { ctx.moveTo(vx, vy); ctx.lineTo(sx(k * 0.8, 0.18), sy(0, 0.18)); }
    var off = factoryTravel % 1;
    for (var zz = 1 - off; zz < 25; zz += 1) { if (zz > 0.32) { var yy = sy(0, zz); ctx.moveTo(-W, yy); ctx.lineTo(W * 2, yy); } }
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,185,61,0.76)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(vx, vy); ctx.lineTo(sx(-1.45, 0.2), sy(0, 0.2)); ctx.moveTo(vx, vy); ctx.lineTo(sx(1.45, 0.2), sy(0, 0.2)); ctx.stroke();
    // 용광로 불빛과 연기
    ctx.globalCompositeOperation = 'lighter';
    var glow = ctx.createRadialGradient(vx, vy + H * 0.08, 0, vx, vy + H * 0.08, W * 0.72);
    glow.addColorStop(0, 'rgba(255,116,37,0.2)'); glow.addColorStop(1, 'rgba(255,91,30,0)');
    ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H);
    ctx.globalCompositeOperation = 'source-over';

    // 공장 구역의 열기와 금속 먼지가 낮게 흐르는 안개층
    var haze = ctx.createLinearGradient(0, vy - H * 0.12, 0, H);
    haze.addColorStop(0, 'rgba(115,128,132,0)');
    haze.addColorStop(0.34, 'rgba(117,126,127,0.035)');
    haze.addColorStop(0.68, 'rgba(105,110,108,0.11)');
    haze.addColorStop(1, 'rgba(91,86,77,0.18)');
    ctx.fillStyle = haze; ctx.fillRect(0, vy - H * 0.12, W, H * 1.12);
    for (var mist = 0; mist < 6; mist++) {
      var phase = t * (0.13 + mist * 0.012) + mist * 2.17;
      var mx = ((phase * W * 0.16 + mist * W * 0.23) % (W * 1.45)) - W * 0.22;
      var my = vy + H * (0.12 + (mist % 3) * 0.13) + Math.sin(phase) * H * 0.018;
      var mw = W * (0.20 + (mist % 3) * 0.09), mh = H * (0.035 + (mist % 2) * 0.018);
      if (!isFinite(mx) || !isFinite(my) || !isFinite(mw) || mw <= 0) continue;   //값이 잘못되면 이 안개만 건너뜀(예전엔 화면 그리기 전체가 멈춤)
      var cloud = ctx.createRadialGradient(mx, my, 0, mx, my, mw);
      cloud.addColorStop(0, mist % 2 ? 'rgba(166,157,137,0.105)' : 'rgba(139,157,160,0.11)');
      cloud.addColorStop(1, 'rgba(133,145,145,0)');
      ctx.fillStyle = cloud; ctx.fillRect(mx - mw, my - mh, mw * 2, mh * 2);
    }
    ctx.restore();
  }
  // ===== 도로 위에 버려진 차량 (사람이 없으니 멈춰 있음): 승용차·버스·트럭 =====
  // 멀리 작게 가끔 보이고, 가까워지면 희미해져 사라짐 (전투 화면을 가리지 않게)
  var VEH = null, vehSpr = null;
  function vehRand() { return Math.random(); }
  function makeVehSprites() {
    function cv(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
    function grime(g, w, h) {   //먼지·얼룩 (오래 방치된 느낌)
      for (var i = 0; i < w * h / 60; i++) { g.fillStyle = 'rgba(' + (vehRand() < 0.5 ? '0,0,0' : '150,160,170') + ',' + (0.05 + vehRand() * 0.08) + ')'; g.fillRect(vehRand() * w, vehRand() * h, 1 + vehRand() * 3, 1 + vehRand() * 2); }
    }
    var S = {};
    // 승용차 (뒷모습): 낮은 차체 + 좁은 지붕 + 어두운 뒷유리 + 꺼진 미등
    (function () {
      var c = cv(160, 100), g = c.getContext('2d');
      g.fillStyle = '#0b0e14'; g.fillRect(10, 82, 26, 16); g.fillRect(124, 82, 26, 16);   //바퀴
      g.fillStyle = '#2a3443'; g.beginPath(); g.moveTo(4, 88); g.lineTo(6, 50); g.lineTo(30, 44); g.lineTo(130, 44); g.lineTo(154, 50); g.lineTo(156, 88); g.closePath(); g.fill();   //몸통
      g.fillStyle = '#1c2431'; g.beginPath(); g.moveTo(30, 44); g.lineTo(44, 10); g.lineTo(116, 10); g.lineTo(130, 44); g.closePath(); g.fill();   //지붕
      var gl = g.createLinearGradient(0, 14, 0, 42); gl.addColorStop(0, '#2c4a66'); gl.addColorStop(1, '#070b12');
      g.fillStyle = gl; g.beginPath(); g.moveTo(38, 42); g.lineTo(48, 16); g.lineTo(112, 16); g.lineTo(122, 42); g.closePath(); g.fill();   //뒷유리
      g.strokeStyle = 'rgba(140,200,240,.35)'; g.lineWidth = 2; g.beginPath(); g.moveTo(54, 20); g.lineTo(46, 38); g.stroke();   //유리 반사
      g.fillStyle = '#3a0d10'; g.fillRect(8, 54, 28, 10); g.fillRect(124, 54, 28, 10);   //꺼진 미등
      g.fillStyle = '#151b25'; g.fillRect(6, 72, 148, 10);   //범퍼
      g.fillStyle = '#4a5462'; g.fillRect(62, 60, 36, 11);   //번호판
      g.fillStyle = 'rgba(150,200,240,.25)'; g.fillRect(6, 49, 148, 2);   //윗선 반사
      grime(g, 160, 100);
      S.car = { img: c, w: 0.46, h: 0.3, len: 1.0, top: '#1c2431', side: '#1f2836' };
    })();
    // 버스 (뒷모습): 높은 상자 + 작은 뒷창 + 엔진 그릴 + 꺼진 행선지 표시
    (function () {
      var c = cv(140, 160), g = c.getContext('2d');
      g.fillStyle = '#0b0e14'; g.fillRect(12, 146, 24, 14); g.fillRect(104, 146, 24, 14);
      g.fillStyle = '#34404f'; g.fillRect(4, 8, 132, 144);
      g.fillStyle = '#273240'; g.fillRect(4, 8, 132, 10);
      g.fillStyle = '#0a0e15'; g.fillRect(24, 22, 92, 14);   //꺼진 행선지판
      var gl = g.createLinearGradient(0, 40, 0, 86); gl.addColorStop(0, '#2a4662'); gl.addColorStop(1, '#070b12');
      g.fillStyle = gl; g.fillRect(14, 42, 112, 44);   //뒷창
      g.fillStyle = '#1d2530'; for (var i = 0; i < 9; i++) g.fillRect(30, 100 + i * 4, 80, 2);   //엔진 그릴
      g.fillStyle = '#3a0d10'; g.fillRect(8, 96, 12, 22); g.fillRect(120, 96, 12, 22);
      g.fillStyle = '#4a5462'; g.fillRect(52, 134, 36, 10);
      g.fillStyle = 'rgba(150,200,240,.22)'; g.fillRect(4, 8, 132, 2);
      grime(g, 140, 160);
      S.bus = { img: c, w: 0.62, h: 0.72, len: 2.6, top: '#273240', side: '#2a3442', win: 1 };
    })();
    // 트럭 (뒷모습): 세로 골판 컨테이너 + 두 짝 문 + 잠금 막대
    (function () {
      var c = cv(140, 150), g = c.getContext('2d');
      g.fillStyle = '#0b0e14'; g.fillRect(10, 136, 26, 14); g.fillRect(104, 136, 26, 14);
      g.fillStyle = '#4a4438'; g.fillRect(4, 6, 132, 128);   //바랜 컨테이너
      g.fillStyle = 'rgba(0,0,0,.25)'; for (var i = 0; i < 12; i++) g.fillRect(8 + i * 11, 8, 3, 124);   //골판
      g.fillStyle = '#2c2820'; g.fillRect(69, 8, 2, 124);   //문 틈
      g.fillStyle = '#6a6252'; g.fillRect(40, 10, 4, 120); g.fillRect(96, 10, 4, 120);   //잠금 막대
      g.fillStyle = '#151b25'; g.fillRect(4, 128, 132, 8);
      g.fillStyle = '#3a0d10'; g.fillRect(6, 120, 14, 7); g.fillRect(120, 120, 14, 7);
      g.fillStyle = 'rgba(200,190,160,.2)'; g.fillRect(4, 6, 132, 2);
      grime(g, 140, 150);
      S.truck = { img: c, w: 0.58, h: 0.66, len: 2.0, top: '#3a352b', side: '#3e382e' };
    })();
    return S;
  }
  function makeVeh(z) {
    var r = vehRand(), kind = r < 0.55 ? 'car' : r < 0.78 ? 'truck' : 'bus', sp = vehSpr[kind];
    var side = vehRand() < 0.5 ? -1 : 1;
    //도로 위 (비행 통로 안쪽 차선 ~ 통로 가장자리), 차선에 비스듬히 멈춘 것도
    var x = side * (0.25 + vehRand() * 1.15);
    return { kind: kind, x: x, z: z, skew: (vehRand() - 0.5) * 0.35 };
  }
  function vehInit() {
    vehSpr = makeVehSprites(); VEH = [];
    for (var i = 0; i < 3; i++) VEH.push(makeVeh(8 + i * 9 + vehRand() * 6));
  }
  function drawVehicles(ctx, W, speed, sx, sy) {
    if (!VEH) vehInit();
    for (var i = 0; i < VEH.length; i++) {
      VEH[i].z -= speed;
      if (VEH[i].z < 3.5) VEH[i] = makeVeh(Z_FAR + 4 + vehRand() * 18);   //지나가면 한참 뒤(먼 곳)에 다시
    }
    VEH.sort(function (a, b) { return b.z - a.z; });
    for (var j = 0; j < VEH.length; j++) {
      var v = VEH[j], s = vehSpr[v.kind], z1 = v.z, z2 = v.z + s.len;
      if (z1 > Z_FAR) continue;
      var fog = Math.pow(Math.min(1, Math.max(0, (z1 - 2.5) / (Z_FAR - 2.5))), 0.75);
      var a = Math.min(1, (z1 - 3.5) / 2.5) * Math.min(1, (Z_FAR - z1) / 3) * (1 - fog * 0.55);   //가까우면 사라지고 멀면 희미하게
      if (a <= 0.02) continue;
      var x0 = v.x - s.w / 2, x1 = v.x + s.w / 2, xs = v.skew * s.len;   //비스듬히: 뒤쪽 끝이 옆으로 밀림
      var X0 = sx(x0, z1), X1 = sx(x1, z1);
      if (X1 < -40 || X0 > W + 40) continue;
      ctx.globalAlpha = a;
      //바닥 그림자
      ctx.fillStyle = 'rgba(0,0,0,.45)';
      ctx.beginPath(); ctx.moveTo(sx(x0 - 0.04, z1), sy(0, z1)); ctx.lineTo(sx(x1 + 0.04, z1), sy(0, z1)); ctx.lineTo(sx(x1 + xs + 0.04, z2), sy(0, z2)); ctx.lineTo(sx(x0 + xs - 0.04, z2), sy(0, z2)); ctx.closePath(); ctx.fill();
      //윗면
      ctx.fillStyle = rgb(mixc(hex3(s.top), FOG, fog * 0.8));
      ctx.beginPath(); ctx.moveTo(sx(x0, z1), sy(s.h, z1)); ctx.lineTo(sx(x1, z1), sy(s.h, z1)); ctx.lineTo(sx(x1 + xs, z2), sy(s.h, z2)); ctx.lineTo(sx(x0 + xs, z2), sy(s.h, z2)); ctx.closePath(); ctx.fill();
      //통로 쪽 옆면 (가운데에서 보이는 면)
      var ix = v.x > 0 ? x0 : x1;
      if ((v.x > 0 ? x0 : -x1) > 0) {
        ctx.fillStyle = rgb(mixc(hex3(s.side), FOG, fog * 0.8));
        ctx.beginPath(); ctx.moveTo(sx(ix, z1), sy(0.06, z1)); ctx.lineTo(sx(ix, z1), sy(s.h, z1)); ctx.lineTo(sx(ix + xs, z2), sy(s.h, z2)); ctx.lineTo(sx(ix + xs, z2), sy(0.06, z2)); ctx.closePath(); ctx.fill();
        if (s.win) {   //버스 옆 창문 줄 (불 꺼진 어두운 유리)
          ctx.fillStyle = 'rgba(8,14,24,.85)';
          ctx.beginPath(); ctx.moveTo(sx(ix, z1), sy(s.h * 0.82, z1)); ctx.lineTo(sx(ix + xs, z2), sy(s.h * 0.82, z2)); ctx.lineTo(sx(ix + xs, z2), sy(s.h * 0.55, z2)); ctx.lineTo(sx(ix, z1), sy(s.h * 0.55, z1)); ctx.closePath(); ctx.fill();
        }
      }
      //뒷면 그림
      var Y0 = sy(s.h, z1), Y1 = sy(0, z1);
      ctx.drawImage(s.img, X0, Y0, X1 - X0, Y1 - Y0);
      if (fog > 0.05) { ctx.fillStyle = rgb(FOG, fog * 0.7); ctx.fillRect(X0, Y0, X1 - X0, Y1 - Y0); }   //먼 것은 안개 색으로
      //도시 네온에 비친 윤곽
      ctx.strokeStyle = 'rgba(120,210,255,' + (0.35 * (1 - fog)).toFixed(3) + ')'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(X0, Y0 + 0.5); ctx.lineTo(X1, Y0 + 0.5); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }
  function hex3(h) { return [parseInt(h.substr(1, 2), 16), parseInt(h.substr(3, 2), 16), parseInt(h.substr(5, 2), 16)]; }

  function draw(ctx, W, H, vx, vy, speed, t, roll, zoom) {
    if (!ready) init(W);
    travel += speed;
    var f = W * 0.62 * (zoom || 1);   //화각(카메라 줌)
    //카메라 기울기: 소실점을 중심으로 배경 전체를 살짝 회전
    ctx.save();
    if (roll) { ctx.translate(vx, vy); ctx.rotate(roll); ctx.translate(-vx, -vy); }
    function sx(x, z) { return vx + x / z * f; }
    function sy(y, z) { return vy + (CAM_H - y) / z * f; }

    //콜로니 내부 천장(가장 먼저: 아래쪽은 도시 바닥이 덮음)
    drawCeiling(ctx, W, H, vx, vy, speed, t, f);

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
    ctx.fillRect(-W, vy, W * 3, H * 2);   //(기울어져도 빈 곳 없도록 넓게)

    // 바닥 격자
    ctx.lineWidth = 1;
    ctx.strokeStyle = 'rgba(110,200,255,0.16)';
    ctx.beginPath();
    for (var k = -16; k <= 16; k++) { ctx.moveTo(vx, vy); ctx.lineTo(sx(k * 1.0, 0.16), sy(0, 0.16)); }
    var off = travel % 1.0;
    for (var zz = 1 - off; zz < Z_FAR; zz += 1.0) {
      if (zz < Z_NEAR * 0.5) continue;
      var yy = sy(0, zz); ctx.moveTo(-W, yy); ctx.lineTo(W * 2, yy);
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
    for (var zl = 1 - ((travel * 3) % 2) / 2; zl < Z_FAR; zl += 1.2) {
      if (zl < Z_NEAR) continue;
      var s = Math.max(1.2, 7 / zl);
      ctx.fillRect(sx(-LANE, zl) - s / 2, sy(0, zl) - s / 3, s, s / 1.5);
      ctx.fillRect(sx(LANE, zl) - s / 2, sy(0, zl) - s / 3, s, s / 1.5);
    }

    // 도로 위에 멈춰 선 빈 차량들 (멀리 작게 가끔)
    drawVehicles(ctx, W, speed, sx, sy);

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
        ctx.fillStyle = rgb(mixc(mixc(SIDE_TOP, SIDE_BOT, 0.5), FOG, fog));   //(최적화) 그라데이션 대신 단색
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
        ctx.fillStyle = rgb(mixc(FRONT_BOT, FOG, fog));   //(최적화) 단색 + 위쪽 반사광 띠
        ctx.fillRect(X0, YT, X1 - X0, YB - YT);
        ctx.fillStyle = rgb(mixc(FRONT_TOP, FOG, fog), 0.6);
        ctx.fillRect(X0, YT, X1 - X0, (YB - YT) * 0.35);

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
            var ph = ((t * 0.01 + b.blink + st) % 1);
            var sw2 = Math.max(1.2, fw * 0.04), sx2 = lx - sw2 / 2;
            ctx.fillStyle = rgb(neon, 0.13 * (1 - fog));   //(최적화) 희미한 줄 + 흐르는 밝은 토막
            ctx.fillRect(sx2, YT, sw2, fh);
            ctx.fillStyle = rgb(neon, 0.85 * (1 - fog));
            ctx.fillRect(sx2, YT + fh * ph, sw2, fh * 0.1);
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
        ctx.globalCompositeOperation = 'lighter';
        var ba0 = ctx.globalAlpha; ctx.globalAlpha = ba0 * 0.95 * (1 - fog);
        ctx.drawImage(beaconSprite, cxT - br, topY - br, br * 2, br * 2);   //(최적화) 미리 그린 빛
        ctx.globalAlpha = ba0;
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
    ctx.fillRect(-W, vy - 40, W * 3, H * 0.1 + 40);

    ctx.restore();
    ctx.restore();   //카메라 기울기 끝
  }

  // ===== 스테이지 03: 콜로니 코어 통제 구역 =====
  // 원인 모를 사고로 불타는 어두운 구역. 도로 끝은 거대한 원형 게이트(격벽)로 막혀 있고,
  // 양옆 통제 시설은 부서져 곳곳이 불타며, 멀리서 파괴 잔해가 떠다닌다.
  // (성능) 먼 도시 실루엣·불빛·연기는 미리 그려 둔 그림을 쓰고, 매 프레임 그리는 횟수를 적게 유지.
  var coreTravel = 0, coreSkyline = null, coreSkyW = 0, fireSpr = null, smokeSpr = null, gateCache = null, gateSrc = null;
  function coreFireSprite() {
    if (fireSpr) return fireSpr;
    var c = document.createElement('canvas'); c.width = c.height = 64; var g = c.getContext('2d');
    var gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,236,170,1)'); gr.addColorStop(.25, 'rgba(255,150,50,.85)'); gr.addColorStop(.6, 'rgba(220,60,20,.35)'); gr.addColorStop(1, 'rgba(160,30,10,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64); fireSpr = c; return c;
  }
  function coreSmokeSprite() {
    if (smokeSpr) return smokeSpr;
    var c = document.createElement('canvas'); c.width = c.height = 64; var g = c.getContext('2d');
    var gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(26,20,20,.9)'); gr.addColorStop(.6, 'rgba(30,24,24,.45)'); gr.addColorStop(1, 'rgba(30,24,24,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64); smokeSpr = c; return c;
  }
  // 멀리 불타는 도시 실루엣 (부서진 빌딩 + 드문드문 켜진 창 + 불붙은 꼭대기) 을 한 번만 그려 둠
  function coreBuildSkyline(W) {
    var w = Math.round(W * 2.4), h = Math.round(W * 0.62), c = document.createElement('canvas'); c.width = w; c.height = h;
    var g = c.getContext('2d'), s = 5;
    function r() { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }
    for (var layer = 0; layer < 2; layer++) {
      var x = -20;
      while (x < w) {
        var bw = W * (0.05 + r() * 0.09), bh = h * (layer ? 0.25 + r() * 0.45 : 0.4 + r() * 0.55);
        if (Math.abs(x + bw / 2 - w / 2) < W * 0.28) bh *= 0.45;   // 가운데(게이트 뒤)는 낮게
        g.fillStyle = layer ? '#121317' : '#1e1f24';
        g.beginPath(); g.moveTo(x, h);
        g.lineTo(x, h - bh);
        var cuts = 2 + Math.floor(r() * 3);   // 부서진 꼭대기: 들쭉날쭉
        for (var k = 1; k <= cuts; k++) g.lineTo(x + bw * k / (cuts + 1), h - bh + (r() - 0.3) * bh * 0.35);
        g.lineTo(x + bw, h - bh * (0.7 + r() * 0.3)); g.lineTo(x + bw, h); g.closePath(); g.fill();
        if (!layer) {   // 창문 불빛
          for (var wy = h - bh + 10; wy < h - 6; wy += 9) for (var wx = x + 4; wx < x + bw - 4; wx += 8)
            if (r() < 0.08) { g.fillStyle = r() < 0.6 ? 'rgba(255,150,60,.75)' : 'rgba(255,90,40,.6)'; g.fillRect(wx, wy, 3, 4); }
        }
        x += bw + (layer ? -bw * 0.3 : W * 0.004);
      }
    }
    // 실루엣 꼭대기 곳곳의 불길 (미리 그려 둠)
    g.globalCompositeOperation = 'lighter';
    var fs = coreFireSprite();
    for (var f = 0; f < 26; f++) { var fx = r() * w, fy = h * (0.25 + r() * 0.5), fr = W * (0.02 + r() * 0.05); g.globalAlpha = 0.55 + r() * 0.4; g.drawImage(fs, fx - fr, fy - fr, fr * 2, fr * 2); }
    coreSkyline = c; coreSkyW = W;
  }
  // 원형 게이트 그림: 바깥 흰 여백을 원으로 잘라 한 번만 준비
  function coreGate() {
    var im = window.__gdCoreGateImg;
    if (!im || im.complete === false || !(im.naturalWidth || im.width)) return null;   // 다 받기 전에 만들면 빈 그림이 굳어버림
    if (gateCache && gateSrc === im) return gateCache;
    var iw = im.naturalWidth || im.width, ih = im.naturalHeight || im.height, d = Math.min(iw, ih), c = document.createElement('canvas');
    c.width = c.height = d; var g = c.getContext('2d');
    g.beginPath(); g.arc(d / 2, d / 2, d * 0.47, 0, Math.PI * 2); g.clip();
    g.drawImage(im, (iw - d) / 2, (ih - d) / 2, d, d, 0, 0, d, d);
    g.globalCompositeOperation = 'source-atop'; g.fillStyle = 'rgba(40,10,20,.25)'; g.fillRect(0, 0, d, d);   // 어둡고 붉게
    gateCache = c; gateSrc = im; return c;
  }
  // ----- 반도체 기판 느낌의 기계 장치 (어두운 회색 금속 + 회로 배선 + 칩) -----
  var coreTraces = null, coreChips = null, wallTex = null, wallTexKey = 0, glowSpr = null;
  function coreGlowSprite() {
    if (glowSpr) return glowSpr;
    var c = document.createElement('canvas'); c.width = c.height = 32; var g = c.getContext('2d'), gr = g.createRadialGradient(16, 16, 0, 16, 16, 16);
    gr.addColorStop(0, 'rgba(220,255,255,1)'); gr.addColorStop(.3, 'rgba(80,220,255,.7)'); gr.addColorStop(1, 'rgba(40,140,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 32, 32); glowSpr = c; return c;
  }
  // 바닥 회로: 한 칸(깊이 6) 안의 배선을 미리 만들어 두고 반복해서 깔아 줌. 배선은 직각/45도로 꺾임
  function coreBuildTraces() {
    var s = 11; function r() { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }
    coreTraces = []; coreChips = [];
    for (var n = 0; n < 58; n++) {
      var x = -7 + r() * 14, z = r() * 6, pts = [[x, z]], segs = 2 + Math.floor(r() * 3);
      if (Math.abs(x) < 1.25 && r() < 0.7) x = (x < 0 ? -1 : 1) * (1.5 + r() * 5);   // 도로 위에는 드물게
      pts[0] = [x, z];
      for (var k = 0; k < segs; k++) {
        var m = r(), L = 0.3 + r() * 1.6;
        if (m < 0.45) z += L; else if (m < 0.8) x += (r() < 0.5 ? -1 : 1) * L * 0.6; else { var d = (r() < 0.5 ? -1 : 1) * L * 0.4; x += d; z += Math.abs(d); }
        pts.push([x, z]);
      }
      coreTraces.push({ p: pts, glow: r() < 0.22, ph: r() });
    }
    for (var c = 0; c < 7; c++) {   // 바닥에 박힌 칩 (도로 바깥)
      var side = c % 2 ? 1 : -1;
      coreChips.push({ x: side * (1.8 + r() * 3.6), z: r() * 5.2, w: 0.5 + r() * 0.7, d: 0.4 + r() * 0.6 });
    }
  }
  // 바닥 기판 그림 (위에서 내려다본 평면): 가로 x -FT_X~FT_X, 세로 깊이 6 (먼 쪽이 위). 이어 붙였을 때 끊기지 않게 위아래로 겹쳐 그림
  var FT_X = 7, FT_U = 112, FT_ZU = 240, floorTex = null;
  function coreFloorTexture() {
    if (floorTex) return floorTex;
    if (!coreTraces) coreBuildTraces();
    var c = document.createElement('canvas'); c.width = FT_X * 2 * FT_U; c.height = 6 * FT_ZU; var g = c.getContext('2d'), sh, k, i;
    function X(x) { return (x + FT_X) * FT_U; }
    function Z(z, o) { return (6 - z - o) * FT_ZU; }
    g.fillStyle = 'rgba(6,7,9,.5)'; g.fillRect(X(-1.3), 0, X(1.3) - X(-1.3), c.height);   // 도로: 더 어두운 장갑판
    g.strokeStyle = 'rgba(130,136,146,.16)'; g.lineWidth = 2; g.beginPath();   // 판 이음새
    for (k = -7; k <= 7; k++) { g.moveTo(X(k * 0.9), 0); g.lineTo(X(k * 0.9), c.height); }
    for (k = 0; k < 6; k++) { g.moveTo(0, k * FT_ZU); g.lineTo(c.width, k * FT_ZU); }
    g.stroke();
    for (sh = -6; sh <= 6; sh += 6) {   // 깊이 방향으로 한 칸씩 밀어 두 번 더 그려 이음매를 없앰
      g.strokeStyle = 'rgba(125,138,148,.6)'; g.lineWidth = 2.2; g.lineJoin = 'round'; g.beginPath();
      for (i = 0; i < coreTraces.length; i++) { var P = coreTraces[i].p; g.moveTo(X(P[0][0]), Z(P[0][1], sh)); for (k = 1; k < P.length; k++) g.lineTo(X(P[k][0]), Z(P[k][1], sh)); }
      g.stroke();
      g.fillStyle = 'rgba(160,168,178,.7)';
      for (i = 0; i < coreTraces.length; i++) { var Q = coreTraces[i].p, s0 = Q[0], e0 = Q[Q.length - 1]; g.beginPath(); g.arc(X(s0[0]), Z(s0[1], sh), 4, 0, Math.PI * 2); g.arc(X(e0[0]), Z(e0[1], sh), 5, 0, Math.PI * 2); g.fill(); }
      for (i = 0; i < coreChips.length; i++) {
        var C = coreChips[i], x0 = X(C.x), x1 = X(C.x + C.w), y0 = Z(C.z + C.d, sh), y1 = Z(C.z, sh);
        g.fillStyle = 'rgba(165,170,180,.55)';   // 핀
        for (k = x0 + 6; k < x1 - 6; k += 12) { g.fillRect(k, y0 - 10, 5, 10); g.fillRect(k, y1, 5, 10); }
        for (k = y0 + 8; k < y1 - 8; k += 16) { g.fillRect(x0 - 8, k, 8, 6); g.fillRect(x1, k, 8, 6); }
        g.fillStyle = '#0b0c0f'; g.fillRect(x0, y0, x1 - x0, y1 - y0);
        g.strokeStyle = 'rgba(95,100,110,.9)'; g.lineWidth = 2; g.strokeRect(x0 + 1, y0 + 1, x1 - x0 - 2, y1 - y0 - 2);
        g.fillStyle = 'rgba(120,125,135,.4)'; g.fillRect(x0 + (x1 - x0) * 0.15, y0 + (y1 - y0) * 0.45, (x1 - x0) * 0.5, 4);
      }
    }
    floorTex = c; return c;
  }
  // 격벽 표면: 회색 장갑판 + 회로 배선 + 칩 + 표시등 (크기마다 한 번만 그림)
  function coreWallTexture(w, h) {
    var key = Math.round(w) * 10000 + Math.round(h);
    if (wallTex && wallTexKey === key) return wallTex;
    var c = document.createElement('canvas'); c.width = Math.max(4, Math.round(w)); c.height = Math.max(4, Math.round(h)); var g = c.getContext('2d');
    var s = 29; function r() { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }
    var gr = g.createLinearGradient(0, 0, 0, c.height); gr.addColorStop(0, '#24262b'); gr.addColorStop(1, '#16171b');
    g.fillStyle = gr; g.fillRect(0, 0, c.width, c.height);
    var pw = c.width / 14, ph = c.height / 4, i, k;
    g.strokeStyle = 'rgba(0,0,0,.55)'; g.lineWidth = 2; g.beginPath();   // 장갑판 이음새
    for (i = 1; i < 14; i++) { g.moveTo(i * pw, 0); g.lineTo(i * pw, c.height); }
    for (k = 1; k < 4; k++) { g.moveTo(0, k * ph); g.lineTo(c.width, k * ph); }
    g.stroke();
    g.strokeStyle = 'rgba(120,128,140,.22)'; g.lineWidth = 1; g.beginPath();
    for (i = 1; i < 14; i++) { g.moveTo(i * pw + 2, 0); g.lineTo(i * pw + 2, c.height); }
    g.stroke();
    // 회로 배선 (가로·세로·45도) + 끝의 둥근 패드
    var u = Math.max(2, c.height / 60);
    g.lineWidth = Math.max(1, u * 0.45); g.strokeStyle = 'rgba(105,118,128,.55)'; g.fillStyle = 'rgba(150,160,170,.7)';
    for (i = 0; i < 70; i++) {
      var x = r() * c.width, y = r() * c.height; g.beginPath(); g.moveTo(x, y);
      for (k = 0; k < 3; k++) { var L = u * (4 + r() * 16), m = r(); if (m < 0.4) x += (r() < .5 ? -1 : 1) * L; else if (m < 0.8) y += (r() < .5 ? -1 : 1) * L * 0.6; else { x += L * 0.5; y += L * 0.5; } g.lineTo(x, y); }
      g.stroke(); g.beginPath(); g.arc(x, y, u * 0.7, 0, Math.PI * 2); g.fill();
    }
    // 칩: 검은 몸통 + 양옆 핀 + 표시 글자 자리
    for (i = 0; i < 16; i++) {
      var cw = u * (6 + r() * 8), ch = u * (4 + r() * 6), cx = r() * (c.width - cw), cy = r() * (c.height - ch);
      g.fillStyle = 'rgba(160,165,175,.55)';
      for (k = 0; k < cw / (u * 1.4); k++) { g.fillRect(cx + u * 0.7 + k * u * 1.4, cy - u * 0.8, u * 0.6, u * 0.8); g.fillRect(cx + u * 0.7 + k * u * 1.4, cy + ch, u * 0.6, u * 0.8); }
      g.fillStyle = '#0d0e11'; g.fillRect(cx, cy, cw, ch); g.strokeStyle = 'rgba(90,95,105,.8)'; g.lineWidth = 1; g.strokeRect(cx + .5, cy + .5, cw - 1, ch - 1);
      g.fillStyle = 'rgba(120,125,135,.35)'; g.fillRect(cx + cw * 0.15, cy + ch * 0.4, cw * 0.5, Math.max(1, u * 0.4));
    }
    wallTex = c; wallTexKey = key; return c;
  }
  function drawCore(ctx, W, H, vx, vy, speed, t, roll, zoom) {
    coreTravel += speed * 0.8;
    var f = W * 0.62 * (zoom || 1), i, k;
    function sx(x, z) { return vx + x / z * f; }
    function sy(y, z) { return vy + (2.2 - y) / z * f; }
    if (!coreSkyline || coreSkyW !== W) coreBuildSkyline(W);
    var FS = coreFireSprite(), SS = coreSmokeSprite();
    ctx.save();
    if (roll) { ctx.translate(vx, vy); ctx.rotate(roll); ctx.translate(-vx, -vy); }
    // 하늘: 검붉은 불빛이 지평선을 물들임
    var sky = ctx.createLinearGradient(0, vy - H * 0.35, 0, vy + 10);
    sky.addColorStop(0, '#0b0c0f'); sky.addColorStop(0.6, '#1c1c20'); sky.addColorStop(1, '#3a241c');   // 어두운 회색 연기 하늘 + 지평선의 불빛
    var spad = roll ? W * 0.35 : 0; ctx.fillStyle = sky; ctx.fillRect(-spad, -spad, W + spad * 2, vy + spad + 10);
    // 먼 불타는 도시 (좌우로 천천히 흐름)
    var sw = coreSkyline.width, sh = coreSkyline.height, off = ((vx - W / 2) * 0.25) % 1;
    ctx.drawImage(coreSkyline, vx - sw / 2 + off, vy - sh + 6, sw, sh);
    // 먼 불길: 깜빡이며 타오름
    ctx.globalCompositeOperation = 'lighter';
    for (i = 0; i < 7; i++) {
      var fx = vx + (i - 3) * W * 0.33 + Math.sin(i * 7.1) * W * 0.08, fr = W * (0.07 + (i % 3) * 0.035) * (0.85 + 0.15 * Math.sin(t * 0.21 + i * 1.7));
      ctx.globalAlpha = 0.55 + 0.2 * Math.sin(t * 0.13 + i);
      ctx.drawImage(FS, fx - fr, vy - fr * 0.9, fr * 2, fr * 1.6);
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    // 검은 연기 기둥 (불길 위로 천천히 올라감)
    for (i = 0; i < 5; i++) {
      var bx = vx + (i - 2) * W * 0.42 + Math.sin(i * 3.3) * W * 0.1;
      for (k = 0; k < 4; k++) {
        var ph = ((t * 0.004 + k / 4 + i * 0.17) % 1), py = vy - H * 0.02 - ph * H * 0.32, pr = W * (0.06 + ph * 0.12);
        ctx.globalAlpha = 0.55 * (1 - ph); ctx.drawImage(SS, bx + Math.sin(ph * 4 + i) * W * 0.04 - pr, py - pr, pr * 2, pr * 2);
      }
    }
    ctx.globalAlpha = 1;
    // 도로 끝을 막은 거대 격벽 + 원형 게이트
    var G = f * 0.36, gcx = vx, gcy = vy - G * 0.42;
    var wallH = vy - (gcy - G * 1.25);
    ctx.drawImage(coreWallTexture(G * 4.4, wallH), gcx - G * 2.2, gcy - G * 1.25, G * 4.4, wallH);   // 회로가 새겨진 회색 격벽
    ctx.fillStyle = '#34363c'; ctx.fillRect(gcx - G * 2.2, gcy - G * 1.25, G * 4.4, G * 0.1);
    ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fillRect(gcx - G * 2.2, gcy - G * 1.15, G * 4.4, G * 0.03);
    // 격벽의 작은 표시등 (초록/호박색, 깜빡)
    for (k = 0; k < 18; k++) {
      var lx = gcx - G * 2.1 + ((k * 0.618) % 1) * G * 4.2, ly = gcy - G * 1.1 + ((k * 0.377) % 1) * (wallH - G * 0.35);
      if (Math.abs(lx - gcx) < G * 1.1 && Math.abs(ly - gcy) < G * 1.1) continue;
      if ((Math.floor(t / (8 + k % 5)) + k) % 3 === 0) continue;
      ctx.fillStyle = k % 3 ? 'rgba(90,255,160,.85)' : 'rgba(255,190,60,.85)'; ctx.fillRect(lx, ly, Math.max(2, G * 0.025), Math.max(2, G * 0.025));
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.save(); ctx.beginPath(); ctx.rect(gcx - G * 2.2, vy - G * 0.16, G * 4.4, G * 0.12); ctx.clip();   // 노랑/검정 경고 띠
    ctx.fillStyle = '#2a2008'; ctx.fillRect(gcx - G * 2.2, vy - G * 0.16, G * 4.4, G * 0.12); ctx.fillStyle = '#c99520';
    for (k = -12; k < 12; k++) { ctx.beginPath(); ctx.moveTo(gcx + k * G * 0.2, vy - G * 0.04); ctx.lineTo(gcx + k * G * 0.2 + G * 0.1, vy - G * 0.04); ctx.lineTo(gcx + k * G * 0.2 + G * 0.2, vy - G * 0.16); ctx.lineTo(gcx + k * G * 0.2 + G * 0.1, vy - G * 0.16); ctx.closePath(); ctx.fill(); }
    ctx.restore();
    var gi = coreGate();
    ctx.fillStyle = '#060406'; ctx.beginPath(); ctx.arc(gcx, gcy, G * 1.04, 0, Math.PI * 2); ctx.fill();
    var gOpen = window.__gdCoreGateOpen || 0;   // 최종 보스 격파 뒤 게이트 개방 (0 닫힘 -> 1 활짝)
    if (gOpen > 0) {
      // 문 너머의 빛 (열릴수록 밝게)
      ctx.save(); ctx.beginPath(); ctx.arc(gcx, gcy, G * 1.03, 0, Math.PI * 2); ctx.clip();
      var lg = ctx.createRadialGradient(gcx, gcy, 0, gcx, gcy, G * 1.05);
      lg.addColorStop(0, 'rgba(255,255,255,' + Math.min(1, gOpen * 1.3) + ')'); lg.addColorStop(0.45, 'rgba(190,230,255,' + (0.85 * gOpen) + ')'); lg.addColorStop(1, 'rgba(80,140,255,' + (0.5 * gOpen) + ')');
      ctx.fillStyle = lg; ctx.fillRect(gcx - G * 1.1, gcy - G * 1.1, G * 2.2, G * 2.2);
      if (gi) {   // 문짝이 좌우로 갈라져 열림
        var slide = G * 1.06 * gOpen * gOpen * (3 - 2 * gOpen), gsz = gi.width;
        ctx.drawImage(gi, 0, 0, gsz / 2, gsz, gcx - G - slide, gcy - G, G, G * 2);
        ctx.drawImage(gi, gsz / 2, 0, gsz / 2, gsz, gcx + slide, gcy - G, G, G * 2);
        if (gOpen < 1) { ctx.globalCompositeOperation = 'lighter'; ctx.fillStyle = 'rgba(200,235,255,' + (0.9 - 0.5 * gOpen) + ')'; ctx.fillRect(gcx - slide - G * 0.02, gcy - G, slide * 2 + G * 0.04, G * 2); }   // 갈라진 틈의 빛
      }
      ctx.restore();
      // 게이트에서 쏟아지는 빛줄기 (도로 위로)
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (k = 0; k < 10; k++) {
        var ba = k / 10 * Math.PI * 2 + t * 0.004 + Math.sin(t * 0.02 + k) * 0.05, bl = G * (2.6 + (k % 3) * 0.8) * gOpen, bw = 0.06 + (k % 2) * 0.04;   // 게이트 둘레로 퍼지는 후광
        ctx.globalAlpha = 0.12 * gOpen * (0.8 + 0.2 * Math.sin(t * 0.1 + k * 1.7)); ctx.fillStyle = 'rgb(190,225,255)';
        ctx.beginPath(); ctx.moveTo(gcx, gcy); ctx.lineTo(gcx + Math.cos(ba - bw) * bl, gcy + Math.sin(ba - bw) * bl); ctx.lineTo(gcx + Math.cos(ba + bw) * bl, gcy + Math.sin(ba + bw) * bl); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    } else if (gi) ctx.drawImage(gi, gcx - G, gcy - G, G * 2, G * 2);
    ctx.strokeStyle = 'rgba(150,120,130,.55)'; ctx.lineWidth = Math.max(2, G * 0.035); ctx.beginPath(); ctx.arc(gcx, gcy, G * 1.02, 0, Math.PI * 2); ctx.stroke();
    // 게이트 둘레 경고등 (차례로 깜빡) + 가운데 붉은 코어 빛
    ctx.globalCompositeOperation = 'lighter';
    for (k = 0; k < 12; k++) {
      var a = k / 12 * Math.PI * 2, on = (Math.floor(t / 6) + k) % 12 < 3, lr = G * (on ? 0.1 : 0.05);
      ctx.globalAlpha = on ? 0.95 : 0.35; ctx.drawImage(FS, gcx + Math.cos(a) * G * 1.1 - lr, gcy + Math.sin(a) * G * 1.1 - lr, lr * 2, lr * 2);
    }
    var cr = G * (0.18 + 0.04 * Math.sin(t * 0.09)); ctx.globalAlpha = 0.7; ctx.drawImage(FS, gcx - cr, gcy - cr, cr * 2, cr * 2);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    // 바닥: 그을린 금속 + 불빛 반사
    var floor = ctx.createLinearGradient(0, vy, 0, H);
    floor.addColorStop(0, '#3a2a24'); floor.addColorStop(0.12, '#25262a'); floor.addColorStop(0.45, '#1a1b1f'); floor.addColorStop(0.75, '#1a1517'); floor.addColorStop(1, '#2a1510');   // 어두운 회색 금속 바닥
    var pad = roll ? W * 0.35 : 0;   // 화면이 기울 때만 바깥까지 칠함
    ctx.fillStyle = floor; ctx.fillRect(-pad, vy, W + pad * 2, H - vy + pad);
    // 반도체 기판 바닥: 배선·칩·판 이음새를 미리 한 장의 그림으로 그려 두고, 원근에 맞춰 가로 띠로 잘라 깖 (선을 매번 그리는 것보다 훨씬 가벼움)
    var FT = coreFloorTexture(), TO = (coreTravel * 2) % 6, ftw = FT.width, fth = FT.height, zb = 2.2 * f / Math.max(1, (H + pad) - vy), yTop = sy(0, 22), STEP = 3;
    for (var yy = yTop; yy < H + pad; yy += STEP) {
      var y2 = Math.min(H + pad, yy + STEP), za = 2.2 * f / Math.max(0.5, yy - vy), zc = 2.2 * f / Math.max(0.5, y2 - vy), zmid = (za + zc) / 2;
      if (za < zb * 0.5) break;
      var r0 = (6 - (((za + TO) % 6) + 6) % 6) * FT_ZU, rh = Math.max(0.5, (za - zc) * FT_ZU), dxl = sx(-FT_X, zmid), dwid = 2 * FT_X * f / zmid;
      ctx.globalAlpha = Math.min(1, 0.35 + 3.5 / zmid);
      if (r0 + rh <= fth) ctx.drawImage(FT, 0, r0, ftw, rh, dxl, yy, dwid, y2 - yy);
      else { var h1 = fth - r0, k1 = h1 / rh; if (h1 > 0.5) ctx.drawImage(FT, 0, r0, ftw, h1, dxl, yy, dwid, (y2 - yy) * k1); ctx.drawImage(FT, 0, 0, ftw, Math.max(0.5, rh - h1), dxl, yy + (y2 - yy) * k1, dwid, (y2 - yy) * (1 - k1)); }
    }
    ctx.globalAlpha = 1;
    // 일부 배선을 따라 흐르는 푸른 신호 (기판이 살아 있는 느낌)
    ctx.globalCompositeOperation = 'lighter'; var GS = coreGlowSprite(), tile, tr;
    for (tile = 0; tile < 2; tile++) {
      var base3 = tile * 6 - TO;
      for (tr = 0; tr < coreTraces.length; tr++) {
        var T = coreTraces[tr]; if (!T.glow) continue;
        var q = (t * 0.012 + T.ph) % 1, seg = Math.min(T.p.length - 2, Math.floor(q * (T.p.length - 1))), qq = q * (T.p.length - 1) - seg, A = T.p[seg], Bp = T.p[seg + 1];
        var gx = A[0] + (Bp[0] - A[0]) * qq, gz = A[1] + (Bp[1] - A[1]) * qq + base3; if (gz < 0.5 || gz > 9) continue;
        var gs = Math.max(3, 0.18 / gz * f); ctx.globalAlpha = Math.min(1, 3 / gz); ctx.drawImage(GS, sx(gx, gz) - gs / 2, sy(0, gz) - gs * 0.3, gs, gs * 0.6);
      }
    }
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    // 도로 가장자리 주황 경계선 + 가운데 끊긴 선
    ctx.strokeStyle = 'rgba(255,140,50,0.75)'; ctx.lineWidth = 3; ctx.beginPath();
    ctx.moveTo(sx(-1.3, 24), sy(0, 24)); ctx.lineTo(sx(-1.3, 0.2), sy(0, 0.2)); ctx.moveTo(sx(1.3, 24), sy(0, 24)); ctx.lineTo(sx(1.3, 0.2), sy(0, 0.2)); ctx.stroke();
    ctx.strokeStyle = 'rgba(230,200,150,0.35)'; ctx.beginPath();
    for (var dz = 1.2 - (coreTravel * 2 % 1.6); dz < 22; dz += 1.6) if (dz > 0.4) { ctx.moveTo(sx(0, dz), sy(0, dz)); ctx.lineTo(sx(0, dz + 0.6), sy(0, dz + 0.6)); }
    ctx.stroke();
    // 양옆: 부서진 통제 시설 (기둥/방벽) 이 다가옴, 일부는 꼭대기가 불탐
    for (var side = -1; side <= 1; side += 2) {
      for (i = 0; i < 9; i++) {
        var z = 1.1 + (((i * 2.6 - coreTravel * 2) % 23 + 23) % 23), u = 1 / z;
        var x = side * (2.1 + (i % 3) * 0.55), w = (0.7 + (i % 4) * 0.18) * u * f, hgt = 0.9 + ((i * 7) % 5) * 0.45;
        var top = sy(hgt, z), bot = sy(0, z), px = sx(x, z);
        if (bot < vy || px < -w - W * 0.5 || px > W * 1.5 + w) continue;
        var hh = Math.max(2, bot - top);
        ctx.globalAlpha = Math.min(0.95, 0.25 + 6 / z);
        // 회색 기계 장치 (서버/냉각 타워): 길 쪽 면은 밝게, 바깥은 어둡게
        ctx.fillStyle = i % 2 ? '#33353b' : '#2c2e33';   // 회색 기계 장치 (서버/냉각 타워)
        var hiX = side < 0 ? px + w * 0.32 : px - w * 0.5;   // 길 쪽 면을 밝게 (그라데이션 대신 띠 하나)
        var broken = i % 3 !== 1;
        ctx.beginPath(); ctx.moveTo(px - w / 2, bot); ctx.lineTo(px - w / 2, top + hh * 0.12);
        if (broken) { ctx.lineTo(px - w * 0.1, top); ctx.lineTo(px + w * 0.15, top + hh * 0.2); ctx.lineTo(px + w / 2, top + hh * 0.06); } else { ctx.lineTo(px - w / 2, top); ctx.lineTo(px + w / 2, top); }   // 부서진 윗부분 / 멀쩡한 윗부분
        ctx.lineTo(px + w / 2, bot); ctx.closePath(); ctx.fill();
        ctx.fillStyle = 'rgba(110,116,128,.35)'; ctx.fillRect(hiX, top + hh * 0.2, w * 0.18, hh * 0.8);
        if (z < 14) {
          var lh = Math.max(1, 1.6 / z);
          ctx.fillStyle = 'rgba(0,0,0,.45)';   // 냉각 핀 (가로 홈)
          for (k = 0; k < 6; k++) ctx.fillRect(px - w * 0.4, top + hh * (0.22 + k * 0.05), w * 0.8, lh);
          ctx.fillStyle = '#0d0e11'; ctx.fillRect(px - w * 0.32, top + hh * 0.58, w * 0.64, hh * 0.2);   // 칩 모듈
          ctx.fillStyle = 'rgba(170,175,185,.45)'; for (k = 0; k < 5; k++) ctx.fillRect(px - w * 0.28 + k * w * 0.13, top + hh * 0.56, Math.max(1, w * 0.05), hh * 0.02);
          ctx.globalCompositeOperation = 'lighter';   // 표시등 줄 (깜빡)
          for (k = 0; k < 4; k++) { if ((Math.floor(t / 7) + k + i) % 4 === 0) continue; ctx.fillStyle = (k + i) % 3 ? 'rgba(80,255,150,.9)' : 'rgba(255,180,60,.9)'; ctx.fillRect(px - w * 0.3 + k * w * 0.16, top + hh * 0.84, Math.max(1.5, w * 0.06), Math.max(1.5, lh * 1.4)); }
          ctx.globalCompositeOperation = 'source-over';
        }
        ctx.fillStyle = 'rgba(255,120,40,0.3)'; ctx.fillRect(px - w * 0.35, top + hh * 0.45, w * 0.7, Math.max(1, 2 / z));   // 그을린 경고 띠
        if (broken && i % 3 === 0) {   // 불길 (부서진 것 중 일부만)
          var fr2 = w * (0.55 + 0.15 * Math.sin(t * 0.3 + i * 2 + side)); ctx.globalCompositeOperation = 'lighter';
          ctx.drawImage(FS, px - fr2, top - fr2 * 1.2, fr2 * 2, fr2 * 2); ctx.globalCompositeOperation = 'source-over';
        }
      }
    }
    ctx.globalAlpha = 1;
    // 멀리서 떠다니는 파괴 잔해 (장식용: 게임의 잔해 그림을 작게)
    var deb = window.__gdCoreDebrisImgs;
    if (deb && deb.length) {
      for (i = 0; i < 7; i++) {
        var im = deb[i % deb.length]; if (!im || !(im.naturalWidth || im.width)) continue;
        var ph2 = ((t * (0.0011 + i * 0.00023) + i * 0.37) % 1), dir = i % 2 ? 1 : -1;
        var dx = vx + dir * (ph2 - 0.5) * W * 1.8, dy = vy - H * (0.04 + (i % 4) * 0.045) + Math.sin(t * 0.02 + i) * H * 0.01, ds = W * (0.03 + (i % 3) * 0.012);
        ctx.save(); ctx.translate(dx, dy); ctx.rotate(t * 0.01 * dir + i); ctx.globalAlpha = 0.75;
        ctx.drawImage(im, -ds / 2, -ds / 2, ds, ds * (im.height || im.naturalHeight) / (im.width || im.naturalWidth)); ctx.restore();
      }
    }
    // 날리는 불씨 (위로 흩날림)
    ctx.globalCompositeOperation = 'lighter';
    for (i = 0; i < 34; i++) {
      var ph3 = ((t * (0.003 + (i % 5) * 0.0007) + i * 0.618) % 1), ex = ((i * 97.3) % W) + Math.sin(t * 0.03 + i) * 20, ey = H * (1.05 - ph3 * 1.1), es = 1.5 + (i % 3);
      ctx.fillStyle = 'rgba(255,' + (120 + (i % 4) * 30) + ',50,' + (0.7 * (1 - ph3)) + ')'; ctx.fillRect(ex, ey, es, es);
    }
    ctx.restore();
    window.__gdCoreView = { vx: vx, vy: vy, f: f, gx: gcx, gy: gcy, gr: G };   // 보스 등장 위치(게이트) 공유
  }
  // ---------- 스테이지 04 원시 지구: 우주 콜로니(원통) 안의 인공 숲 ----------
  // 원통 안쪽에서 축 방향을 바라봄: 양옆 땅이 위로 휘어 올라가 머리 위로 이어지고(숲·초원·호수·길·채광창 띠),
  // 멀리 원통 끝 벽(동심원 구조 + 가운데 허브)이 보임. 가까운 곳은 강과 숲. 멀수록 하얀 대기 안개에 묻힘.
  var natureTravel = 0, natTrees = null, natSprites = null, natCyl = null, natCylKey = '';
  var natRefl = null, natSpace = null, natSun = { phase: "off", f: 0, next: 400 + Math.floor(Math.random() * 600), k: 0, peak: 1, hold: 0, rot: 0 };
  function natRand(seed) { var s = seed; return function () { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; }; }
  function natHash(a, b) { var h = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return h - Math.floor(h); }
  var CYL_R = 30, CYL_END = 120;
  // 원통 안쪽 풍경을 한 번만 그려 둠 (배경용으로 넓은 화각)
  //콜로니 바깥 우주: 짙은 남색 + 별 + 옅은 성운 + 먼 행성
  function natBuildSpace() {
    var S = 1024, cv = document.createElement('canvas'); cv.width = S; cv.height = S; var c = cv.getContext('2d'), rr = natRand(311), i;
    c.fillStyle = '#05070f'; c.fillRect(0, 0, S, S);
    for (i = 0; i < 5; i++) { var nx = rr() * S, ny = rr() * S, nr = 120 + rr() * 200, ng = c.createRadialGradient(nx, ny, 0, nx, ny, nr), nc = i % 2 ? '70,60,140' : '40,90,150'; ng.addColorStop(0, 'rgba(' + nc + ',.28)'); ng.addColorStop(1, 'rgba(' + nc + ',0)'); c.fillStyle = ng; c.fillRect(0, 0, S, S); }
    for (i = 0; i < 900; i++) { var b = rr(), a = 0.5 + b * 0.5, sz = b > 0.96 ? 3.4 : (b > 0.8 ? 2.2 : 1.3); c.fillStyle = b > 0.93 ? 'rgba(255,230,200,' + a + ')' : 'rgba(210,225,255,' + a + ')'; c.fillRect(rr() * S, rr() * S, sz, sz); }
    var px = S * 0.22, py = S * 0.3, pr = S * 0.09, pg = c.createRadialGradient(px - pr * 0.4, py - pr * 0.4, pr * 0.1, px, py, pr);   //먼 행성
    pg.addColorStop(0, '#9ec4e8'); pg.addColorStop(0.6, '#3a6a9a'); pg.addColorStop(1, '#0c1830'); c.fillStyle = pg; c.beginPath(); c.arc(px, py, pr, 0, Math.PI * 2); c.fill();
    c.strokeStyle = 'rgba(140,190,240,.35)'; c.lineWidth = 3; c.beginPath(); c.arc(px, py, pr + 2, Math.PI * 0.9, Math.PI * 1.7); c.stroke();
    return cv;
  }
  function natBuildCylinder(W, H) {
    natCylKey = W + 'x' + H;
    var cw = Math.ceil(W * 1.7), ch = Math.ceil(H * 0.5), cv = document.createElement('canvas'); cv.width = cw; cv.height = ch;
    var c = cv.getContext('2d'), fb = W * 0.62 * 0.42, ox = cw / 2, oy = ch - 30, R = CYL_R;
    var FOG = [200, 212, 208];
    c.fillStyle = 'rgb(' + FOG.join(',') + ')'; c.fillRect(0, 0, cw, ch);
    function P(th, z) { var x = R * Math.sin(th), y = R - R * Math.cos(th); return [ox + x / z * fb, oy + (2.2 - y) / z * fb]; }
    function haze(col, th, z) { var x = R * Math.sin(th), y = R - R * Math.cos(th), d = Math.sqrt(x * x + (y - 2.2) * (y - 2.2) + z * z), k = Math.min(0.78, 1 - Math.exp(-d / 170)); return 'rgb(' + Math.round(col[0] + (FOG[0] - col[0]) * k) + ',' + Math.round(col[1] + (FOG[1] - col[1]) * k) + ',' + Math.round(col[2] + (FOG[2] - col[2]) * k) + ')'; }
    var LAND = [[38, 74, 34], [52, 94, 42], [104, 140, 66], [136, 156, 88], [70, 98, 112], [150, 154, 146], [30, 62, 30]];
    function isWin(th) { var a = ((th % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2); return (a > 0.62 && a < 1.55) || (a > Math.PI * 2 - 1.55 && a < Math.PI * 2 - 0.62); }   // 좌우 위쪽의 채광창 띠
    var N = 70, M = 96, i, j;
    // 끝 벽 (먼저): 동심원 구조물 + 가운데 허브
    var cz = CYL_END, ccx = ox, ccy = oy + (2.2 - R) / cz * fb, cr = R / cz * fb;
    var eg = c.createRadialGradient(ccx, ccy, 0, ccx, ccy, cr); eg.addColorStop(0, 'rgb(214,222,220)'); eg.addColorStop(0.5, 'rgb(176,186,186)'); eg.addColorStop(1, 'rgb(150,162,160)');
    c.fillStyle = eg; c.beginPath(); c.arc(ccx, ccy, cr, 0, Math.PI * 2); c.fill();
    c.strokeStyle = 'rgba(90,100,104,.55)'; for (i = 1; i <= 6; i++) { c.lineWidth = i % 2 ? 1.2 : 2.2; c.beginPath(); c.arc(ccx, ccy, cr * (0.22 + i * 0.13), 0, Math.PI * 2); c.stroke(); }
    c.lineWidth = 1; for (i = 0; i < 16; i++) { var a = i / 16 * Math.PI * 2; c.beginPath(); c.moveTo(ccx + Math.cos(a) * cr * 0.22, ccy + Math.sin(a) * cr * 0.22); c.lineTo(ccx + Math.cos(a) * cr, ccy + Math.sin(a) * cr); c.stroke(); }
    c.fillStyle = 'rgb(120,130,134)'; c.beginPath(); c.arc(ccx, ccy, cr * 0.2, 0, Math.PI * 2); c.fill();
    c.strokeStyle = 'rgba(235,250,255,.95)'; c.lineWidth = Math.max(1.5, cr * 0.035); c.beginPath(); c.arc(ccx, ccy, cr * 0.15, 0, Math.PI * 2); c.stroke();
    // 원통 안쪽 땅 (먼 조각부터): 숲·초원·밭·호수·시설이 얼룩덜룩, 채광창은 어두운 유리 + 빛줄기
    for (i = N - 1; i >= 0; i--) {
      var z1 = 2.5 * Math.pow(CYL_END / 2.5, (i + 1) / N), z2 = 2.5 * Math.pow(CYL_END / 2.5, i / N);
      for (j = 0; j < M; j++) {
        var t1 = 0.33 + (j / M) * (Math.PI * 2 - 0.66), t2 = 0.33 + ((j + 1) / M) * (Math.PI * 2 - 0.66), tm = (t1 + t2) / 2;
        var p1 = P(t1, z1), p2 = P(t2, z1), p3 = P(t2, z2), p4 = P(t1, z2);
        if (Math.max(p1[1], p2[1], p3[1], p4[1]) < -50 || Math.min(p1[0], p2[0], p3[0], p4[0]) > cw + 50 || Math.max(p1[0], p2[0], p3[0], p4[0]) < -50) continue;
        var col;
        if (isWin(tm)) { var sh = 0.5 + 0.5 * Math.sin(tm * 9 + z1 * 0.05); col = [38 + sh * 30, 52 + sh * 34, 64 + sh * 40]; }
        else {
          var u = tm * R, cell = natHash(Math.floor(u / 3.2), Math.floor(z1 / 7)), cell2 = natHash(Math.floor(u / 1.4), Math.floor(z1 / 3));
          var ty = cell < 0.34 ? 0 : (cell < 0.55 ? 1 : (cell < 0.72 ? 2 : (cell < 0.82 ? 3 : (cell < 0.88 ? 4 : (cell < 0.92 ? 5 : 6)))));
          col = LAND[ty].slice(); var v = (cell2 - 0.5) * 18; col[0] += v; col[1] += v; col[2] += v * 0.6;
        }
        c.fillStyle = haze(col, tm, (z1 + z2) / 2); c.beginPath(); c.moveTo(p1[0], p1[1]); c.lineTo(p2[0], p2[1]); c.lineTo(p3[0], p3[1]); c.lineTo(p4[0], p4[1]); c.closePath(); c.fill();
      }
    }
    // 길: 축 방향으로 뻗는 하얀 도로 몇 줄 + 원을 그리는 순환 도로
    c.lineCap = 'round';
    [0.62, 1.6, 2.3, 3.1, 3.9, 4.7, 5.6].forEach(function (th) {
      if (isWin(th)) return; c.beginPath();
      for (var k = 0; k <= 40; k++) { var zz = 3 * Math.pow(CYL_END / 3, k / 40), q = P(th + Math.sin(zz * 0.08 + th) * 0.05, zz); k ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); }
      c.strokeStyle = 'rgba(225,228,222,.55)'; c.lineWidth = 1.6; c.stroke();
    });
    [14, 26, 45, 70].forEach(function (zz) {
      c.beginPath(); var first = true;
      for (var k = 0; k <= 80; k++) { var th = 0.4 + k / 80 * (Math.PI * 2 - 0.8); if (isWin(th)) { first = true; continue; } var q = P(th, zz); if (first) { c.moveTo(q[0], q[1]); first = false; } else c.lineTo(q[0], q[1]); }
      c.strokeStyle = 'rgba(225,228,222,' + (0.5 - zz / 200) + ')'; c.lineWidth = Math.max(1, 40 / zz); c.stroke();
    });
    // 머리 위 땅의 둥근 무늬 (원형 정원·호수)
    for (i = 0; i < 9; i++) {
      var th2 = Math.PI + (natHash(i, 3) - 0.5) * 1.6, zz2 = 18 + natHash(i, 7) * 60; if (isWin(th2)) continue; var q2 = P(th2, zz2), rr = 7 / zz2 * fb * (0.6 + natHash(i, 9));
      c.strokeStyle = 'rgba(190,205,180,.45)'; c.lineWidth = 1.2; c.beginPath(); c.ellipse(q2[0], q2[1], rr, rr * 0.55, 0, 0, Math.PI * 2); c.stroke();
      c.beginPath(); c.ellipse(q2[0], q2[1], rr * 0.6, rr * 0.33, 0, 0, Math.PI * 2); c.stroke();
    }
    // 채광창 띠를 따라 흐르는 빛
    c.globalCompositeOperation = 'lighter';
    [1.08, Math.PI * 2 - 1.08].forEach(function (th) {
      c.beginPath(); for (var k = 0; k <= 40; k++) { var zz = 3 * Math.pow(CYL_END / 3, k / 40), q = P(th, zz); k ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); }
      c.strokeStyle = 'rgba(200,235,255,.22)'; c.lineWidth = 6; c.stroke(); c.strokeStyle = 'rgba(240,250,255,.35)'; c.lineWidth = 1.5; c.stroke();
    });
    c.globalCompositeOperation = 'source-over';
    // 지평선 쪽 대기 안개
    var hz = c.createLinearGradient(0, oy - ch * 0.35, 0, oy + 30); hz.addColorStop(0, 'rgba(200,212,208,0)'); hz.addColorStop(1, 'rgba(200,212,208,.85)');
    c.fillStyle = hz; c.fillRect(0, oy - ch * 0.35, cw, ch * 0.35 + 30);
    // 양옆 채광창(숲 바닥과 천장 사이의 벽)을 반투명 유리로: 그 부분을 살짝 뚫어 뒤의 우주(콜로니 바깥)가 비쳐 보이게
    // 가까운 유리일수록 맑게(우주가 잘 보임), 멀수록 대기에 묻혀 흐림
    c.globalCompositeOperation = 'destination-out';
    for (i = N - 1; i >= 0; i--) {
      var gz1 = 2.5 * Math.pow(CYL_END / 2.5, (i + 1) / N), gz2 = 2.5 * Math.pow(CYL_END / 2.5, i / N), ga = Math.max(0, 0.98 - Math.pow((gz1 + gz2) / 2 / CYL_END, 0.9) * 0.9);
      if (ga <= 0.02) continue;
      for (j = 0; j < M; j++) {
        var gt1 = 0.33 + (j / M) * (Math.PI * 2 - 0.66), gt2 = 0.33 + ((j + 1) / M) * (Math.PI * 2 - 0.66);
        if (!isWin((gt1 + gt2) / 2)) continue;
        var g1 = P(gt1, gz1), g2 = P(gt2, gz1), g3 = P(gt2, gz2), g4 = P(gt1, gz2);
        c.fillStyle = 'rgba(0,0,0,' + ga + ')'; c.beginPath(); c.moveTo(g1[0], g1[1]); c.lineTo(g2[0], g2[1]); c.lineTo(g3[0], g3[1]); c.lineTo(g4[0], g4[1]); c.closePath(); c.fill();
      }
    }
    c.globalCompositeOperation = 'source-over';
    // 유리창 틀: 축 방향 기둥 + 고리 모양 늑골
    c.strokeStyle = 'rgba(120,134,140,.7)';
    [0.62, 0.85, 1.08, 1.31, 1.55, Math.PI * 2 - 0.62, Math.PI * 2 - 0.85, Math.PI * 2 - 1.08, Math.PI * 2 - 1.31, Math.PI * 2 - 1.55].forEach(function (th, n) {
      c.lineWidth = n % 5 == 0 || n % 5 == 4 ? 2.6 : 1.1; c.beginPath();
      for (var k = 0; k <= 40; k++) { var zz = 2.5 * Math.pow(CYL_END / 2.5, k / 40), q = P(th, zz); k ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); }
      c.stroke();
    });
    for (var rz = 3; rz < CYL_END; rz *= 1.22) {
      c.lineWidth = Math.max(0.7, 14 / rz); c.strokeStyle = 'rgba(110,124,130,' + Math.max(0.2, 0.75 - rz / 160) + ')';
      [[0.62, 1.55], [Math.PI * 2 - 1.55, Math.PI * 2 - 0.62]].forEach(function (rg) { c.beginPath(); for (var k = 0; k <= 8; k++) { var q = P(rg[0] + (rg[1] - rg[0]) * k / 8, rz); k ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1]); } c.stroke(); });
    }
    natCyl = { cv: cv, ox: ox, oy: oy };
  }
  // 나무 그림을 미리 몇 장 그림 (침엽수 4종, 활엽수 2종, 불탄 나무) -> 매 프레임엔 크기만 바꿔 붙임
  function natBuildSprites() {
    function pine(seed) {
      var cv = document.createElement('canvas'); cv.width = 160; cv.height = 320; var c = cv.getContext('2d'), rr = natRand(seed), cx = 80;
      c.fillStyle = '#2a2219'; c.fillRect(cx - 4, 250, 8, 70);
      for (var i = 0; i < 16; i++) {
        var q = i / 16, y = 285 - q * 270, w = (1 - q) * 70 + 6, hgt = 34 - q * 10, d = 16 + Math.floor(rr() * 10);
        var g = c.createLinearGradient(cx - w, 0, cx + w, 0);
        g.addColorStop(0, 'rgb(' + (d + 18) + ',' + (d + 48) + ',' + (d + 22) + ')'); g.addColorStop(0.55, 'rgb(' + d + ',' + (d + 30) + ',' + (d + 12) + ')'); g.addColorStop(1, 'rgb(' + (d - 6) + ',' + (d + 14) + ',' + (d + 4) + ')');
        c.fillStyle = g; c.beginPath(); c.moveTo(cx - w, y);
        for (var k = 1; k < 9; k++) c.lineTo(cx - w + 2 * w * k / 9, y + (k % 2 ? 6 + rr() * 6 : -2 - rr() * 3));
        c.lineTo(cx + w, y); c.lineTo(cx + w * 0.15, y - hgt); c.lineTo(cx - w * 0.15, y - hgt); c.closePath(); c.fill();
      }
      c.globalAlpha = 0.3; c.fillStyle = '#c8dcb0';
      for (var j = 0; j < 36; j++) { var yy = 30 + rr() * 230, ww = (1 - (285 - yy) / 270) * 60; c.fillRect(cx - ww * rr() - 4, yy, 3, 1.5); }
      return cv;
    }
    function leafy(seed) {
      var cv = document.createElement('canvas'); cv.width = 240; cv.height = 280; var c = cv.getContext('2d'), rr = natRand(seed);
      c.strokeStyle = '#2a2219'; c.lineCap = 'round'; c.lineWidth = 12; c.beginPath(); c.moveTo(120, 280); c.lineTo(118, 150); c.stroke();
      c.lineWidth = 5; c.beginPath(); c.moveTo(119, 190); c.lineTo(80, 130); c.moveTo(119, 175); c.lineTo(165, 120); c.stroke();
      for (var i = 0; i < 70; i++) {
        var a = rr() * Math.PI * 2, dd = Math.sqrt(rr()) * 88, x = 120 + Math.cos(a) * dd * 1.1, y = 105 + Math.sin(a) * dd * 0.8, rad = 14 + rr() * 22;
        var lit = Math.max(0, Math.min(1, 0.55 - (y - 105) / 180 - (x - 120) / 400)), g0 = 20 + lit * 44;
        c.fillStyle = 'rgb(' + Math.floor(g0 * 0.75 + rr() * 6) + ',' + Math.floor(g0 * 1.45 + 14) + ',' + Math.floor(g0 * 0.7) + ')';
        c.beginPath(); c.arc(x, y, rad, 0, Math.PI * 2); c.fill();
      }
      return cv;
    }
    function burnt() {
      var cv = document.createElement('canvas'); cv.width = 120; cv.height = 300; var c = cv.getContext('2d');
      c.strokeStyle = '#14110f'; c.lineCap = 'round'; c.lineWidth = 9; c.beginPath(); c.moveTo(60, 300); c.lineTo(62, 40); c.stroke();
      c.lineWidth = 4; c.beginPath(); c.moveTo(61, 160); c.lineTo(25, 110); c.moveTo(61, 130); c.lineTo(98, 90); c.moveTo(62, 90); c.lineTo(40, 60); c.moveTo(62, 220); c.lineTo(95, 190); c.stroke();
      c.fillStyle = 'rgba(255,110,40,.75)'; c.fillRect(58, 150, 3, 20); c.fillRect(62, 230, 2, 14);
      return cv;
    }
    // 잎 덩어리 나무 (색·모양을 바꿔 여러 종류): pal = [[r,g,b] 어두운, 밝은], wide = 가로 폭 비율, trunk = 줄기 색
    function crown(seed, pal, wide, trunk, n, cw, chh) {
      var cv = document.createElement('canvas'); cv.width = cw; cv.height = chh; var c = cv.getContext('2d'), rr = natRand(seed), mx = cw / 2, top = chh * 0.38;
      c.strokeStyle = trunk; c.lineCap = 'round'; c.lineWidth = cw * 0.045; c.beginPath(); c.moveTo(mx, chh); c.lineTo(mx - 2, chh * 0.5); c.stroke();
      c.lineWidth = cw * 0.02; c.beginPath(); c.moveTo(mx, chh * 0.66); c.lineTo(mx - cw * 0.18, chh * 0.42); c.moveTo(mx, chh * 0.6); c.lineTo(mx + cw * 0.2, chh * 0.38); c.stroke();
      for (var i = 0; i < n; i++) {
        var a = rr() * Math.PI * 2, dd = Math.sqrt(rr()), x = mx + Math.cos(a) * dd * cw * 0.4 * wide, y = top + Math.sin(a) * dd * chh * 0.3, rad = cw * (0.05 + rr() * 0.08);
        var lit = Math.max(0, Math.min(1, 0.55 - (y - top) / (chh * 0.5) - (x - mx) / (cw * 1.6))), p0 = pal[0], p1 = pal[1];
        c.fillStyle = 'rgb(' + Math.floor(p0[0] + (p1[0] - p0[0]) * lit + rr() * 8) + ',' + Math.floor(p0[1] + (p1[1] - p0[1]) * lit + rr() * 8) + ',' + Math.floor(p0[2] + (p1[2] - p0[2]) * lit) + ')';
        c.beginPath(); c.arc(x, y, rad, 0, Math.PI * 2); c.fill();
      }
      return cv;
    }
    function birch(seed) {   // 자작나무: 하얀 줄기 + 성긴 연두 잎
      var cv = crown(seed, [[70, 110, 40], [170, 205, 110]], 0.7, '#e6e6dc', 40, 160, 320), c = cv.getContext('2d'), rr = natRand(seed + 5);
      c.fillStyle = '#e8e8df'; c.fillRect(77, 150, 7, 170); c.fillStyle = '#2a2a26'; for (var i = 0; i < 12; i++) c.fillRect(77 + rr() * 4, 160 + rr() * 150, 3 + rr() * 4, 2);
      return cv;
    }
    function willow(seed) {   // 버드나무: 늘어진 가지
      var cv = crown(seed, [[52, 88, 40], [130, 170, 80]], 1.1, '#3a3026', 40, 260, 280), c = cv.getContext('2d'), rr = natRand(seed + 3);
      c.lineWidth = 2;
      for (var i = 0; i < 70; i++) { var x0 = 130 + (rr() - 0.5) * 220, y0 = 70 + rr() * 60, L = 80 + rr() * 110; c.strokeStyle = 'rgba(' + Math.floor(90 + rr() * 60) + ',' + Math.floor(140 + rr() * 50) + ',' + Math.floor(60 + rr() * 30) + ',.8)'; c.beginPath(); c.moveTo(x0, y0); c.quadraticCurveTo(x0 + (x0 - 130) * 0.1, y0 + L * 0.5, x0 + (x0 - 130) * 0.15, y0 + L); c.stroke(); }
      return cv;
    }
    function cypress(seed) {   // 사이프러스: 가늘고 긴 기둥 모양
      var cv = document.createElement('canvas'); cv.width = 80; cv.height = 320; var c = cv.getContext('2d'), rr = natRand(seed);
      c.fillStyle = '#2a2219'; c.fillRect(37, 290, 6, 30);
      for (var i = 0; i < 60; i++) { var y = 20 + rr() * 270, w = Math.sin((y - 10) / 290 * Math.PI) * 30 + 4, x = 40 + (rr() - 0.5) * w * 1.4, lit = x < 40 ? 1 : 0; c.fillStyle = lit ? 'rgb(44,82,40)' : 'rgb(26,54,28)'; c.beginPath(); c.ellipse(x, y, 7 + rr() * 6, 10 + rr() * 8, 0, 0, Math.PI * 2); c.fill(); }
      return cv;
    }
    function bush(seed, flower) {   // 낮은 덤불 (꽃 핀 것도)
      var cv = document.createElement('canvas'); cv.width = 160; cv.height = 90; var c = cv.getContext('2d'), rr = natRand(seed);
      for (var i = 0; i < 26; i++) { var x = 20 + rr() * 120, y = 40 + rr() * 40, rad = 12 + rr() * 16, lit = Math.max(0, 1 - y / 80); c.fillStyle = 'rgb(' + Math.floor(30 + lit * 40) + ',' + Math.floor(60 + lit * 60) + ',' + Math.floor(28 + lit * 25) + ')'; c.beginPath(); c.arc(x, y, rad, 0, Math.PI * 2); c.fill(); }
      if (flower) for (var j = 0; j < 30; j++) { c.fillStyle = flower; c.beginPath(); c.arc(20 + rr() * 120, 25 + rr() * 45, 2 + rr() * 2.5, 0, Math.PI * 2); c.fill(); }
      return cv;
    }
    function reeds(seed) {   // 강가 갈대
      var cv = document.createElement('canvas'); cv.width = 100; cv.height = 130; var c = cv.getContext('2d'), rr = natRand(seed);
      for (var i = 0; i < 26; i++) { var x0 = 15 + rr() * 70, h = 60 + rr() * 65, bend = (rr() - 0.5) * 20; c.strokeStyle = 'rgb(' + Math.floor(90 + rr() * 50) + ',' + Math.floor(110 + rr() * 40) + ',' + Math.floor(50 + rr() * 20) + ')'; c.lineWidth = 2; c.beginPath(); c.moveTo(x0, 130); c.quadraticCurveTo(x0 + bend * 0.3, 130 - h * 0.5, x0 + bend, 130 - h); c.stroke(); if (rr() < 0.35) { c.fillStyle = '#6a5636'; c.fillRect(x0 + bend - 2, 130 - h, 4, 12); } }
      return cv;
    }
    natSprites = {
      pine: [pine(3), pine(11), pine(29), pine(41)],
      leaf: [leafy(7), leafy(19)],
      oak: [crown(31, [[28, 58, 24], [84, 126, 54]], 1.25, '#33281e', 90, 300, 260), crown(37, [[34, 64, 28], [96, 136, 60]], 1.2, '#33281e', 90, 300, 260)],
      birch: [birch(43), birch(47)],
      willow: [willow(53)],
      cypress: [cypress(59), cypress(61)],
      autumn: [crown(67, [[120, 50, 24], [220, 120, 50]], 1, '#3a2a1e', 70, 240, 280), crown(71, [[140, 110, 30], [235, 195, 80]], 1, '#3a2a1e', 70, 240, 280)],
      bush: [bush(73), bush(79, 'rgba(240,170,200,.9)'), bush(83, 'rgba(250,245,230,.9)'), bush(89)],
      reeds: [reeds(97), reeds(101)],
      burnt: [burnt()]
    };
    // 숲속 작은 동물 (오른쪽을 봄, 발이 그림 바닥에 닿게)
    function animal(kind) {
      var cv = document.createElement('canvas'), c, g;
      if (kind == 'deer') {
        cv.width = 200; cv.height = 220; c = cv.getContext('2d');
        c.strokeStyle = '#5a3a22'; c.lineWidth = 7; c.lineCap = 'round';
        [[62, 120, 58, 218], [80, 122, 84, 218], [130, 122, 126, 218], [146, 120, 150, 218]].forEach(function (l) { c.beginPath(); c.moveTo(l[0], l[1]); c.lineTo(l[2], l[3]); c.stroke(); });
        g = c.createLinearGradient(0, 80, 0, 140); g.addColorStop(0, '#a87442'); g.addColorStop(1, '#6e4626'); c.fillStyle = g;
        c.beginPath(); c.ellipse(104, 110, 56, 26, 0, 0, Math.PI * 2); c.fill();
        c.beginPath(); c.moveTo(140, 100); c.lineTo(160, 48); c.lineTo(178, 52); c.lineTo(160, 110); c.closePath(); c.fill();   //목
        c.beginPath(); c.ellipse(172, 48, 18, 11, 0.3, 0, Math.PI * 2); c.fill();   //머리
        c.fillStyle = '#f0e6d6'; c.beginPath(); c.ellipse(50, 102, 8, 10, 0, 0, Math.PI * 2); c.fill();   //흰 꼬리
        for (var s = 0; s < 6; s++) { c.beginPath(); c.arc(80 + s * 10 + (s % 2) * 4, 100 + (s % 3) * 5, 2.5, 0, 7); c.fill(); }   //흰 점
        c.strokeStyle = '#4a3220'; c.lineWidth = 4; c.beginPath(); c.moveTo(164, 38); c.lineTo(156, 8); c.moveTo(159, 20); c.lineTo(146, 12); c.moveTo(170, 38); c.lineTo(178, 6); c.moveTo(175, 18); c.lineTo(190, 10); c.stroke();   //뿔
        c.fillStyle = '#1a120c'; c.beginPath(); c.arc(176, 45, 2.5, 0, 7); c.fill();
      } else if (kind == 'rabbit') {
        cv.width = 120; cv.height = 110; c = cv.getContext('2d');
        c.fillStyle = '#b8aa96'; c.beginPath(); c.ellipse(52, 80, 34, 26, 0, 0, Math.PI * 2); c.fill();
        c.beginPath(); c.ellipse(86, 60, 18, 15, 0, 0, Math.PI * 2); c.fill();
        c.beginPath(); c.ellipse(80, 26, 6, 22, -0.15, 0, Math.PI * 2); c.fill(); c.beginPath(); c.ellipse(92, 28, 6, 22, 0.2, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#d9a9a0'; c.beginPath(); c.ellipse(80, 26, 2.5, 15, -0.15, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#f4f0ea'; c.beginPath(); c.arc(20, 76, 9, 0, 7); c.fill(); c.beginPath(); c.ellipse(62, 104, 16, 6, 0, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#1a1410'; c.beginPath(); c.arc(92, 57, 2.6, 0, 7); c.fill();
      } else if (kind == 'fox') {
        cv.width = 200; cv.height = 110; c = cv.getContext('2d');
        c.strokeStyle = '#3a2416'; c.lineWidth = 6; c.lineCap = 'round';
        [[70, 70, 66, 108], [84, 72, 88, 108], [128, 72, 124, 108], [140, 70, 144, 108]].forEach(function (l) { c.beginPath(); c.moveTo(l[0], l[1]); c.lineTo(l[2], l[3]); c.stroke(); });
        c.fillStyle = '#c4622a'; c.beginPath(); c.ellipse(106, 62, 46, 18, 0, 0, Math.PI * 2); c.fill();
        c.beginPath(); c.moveTo(64, 58); c.quadraticCurveTo(20, 50, 8, 76); c.quadraticCurveTo(30, 80, 66, 70); c.closePath(); c.fill();   //꼬리
        c.fillStyle = '#f2ece2'; c.beginPath(); c.moveTo(8, 76); c.lineTo(22, 70); c.lineTo(20, 79); c.closePath(); c.fill();
        c.fillStyle = '#c4622a'; c.beginPath(); c.moveTo(146, 50); c.lineTo(186, 56); c.lineTo(150, 72); c.closePath(); c.fill();
        c.beginPath(); c.moveTo(150, 50); c.lineTo(156, 30); c.lineTo(166, 52); c.closePath(); c.fill();
        c.fillStyle = '#f2ece2'; c.beginPath(); c.moveTo(150, 64); c.lineTo(186, 56); c.lineTo(160, 70); c.closePath(); c.fill();
        c.fillStyle = '#1a1410'; c.beginPath(); c.arc(186, 56, 3, 0, 7); c.fill(); c.beginPath(); c.arc(164, 55, 2.2, 0, 7); c.fill();
      } else {   // squirrel
        cv.width = 110; cv.height = 110; c = cv.getContext('2d');
        c.fillStyle = '#8a5230'; c.beginPath(); c.moveTo(40, 92); c.bezierCurveTo(-6, 90, 0, 10, 36, 20); c.bezierCurveTo(22, 40, 30, 70, 52, 86); c.closePath(); c.fill();   //큰 꼬리
        c.fillStyle = '#9c6038'; c.beginPath(); c.ellipse(62, 78, 18, 24, 0.2, 0, Math.PI * 2); c.fill();
        c.beginPath(); c.ellipse(74, 50, 13, 12, 0, 0, Math.PI * 2); c.fill();
        c.beginPath(); c.moveTo(70, 40); c.lineTo(72, 28); c.lineTo(78, 40); c.closePath(); c.fill();
        c.fillStyle = '#e8d6bc'; c.beginPath(); c.ellipse(70, 82, 8, 14, 0.2, 0, Math.PI * 2); c.fill();
        c.fillStyle = '#6a4a2a'; c.beginPath(); c.arc(84, 70, 6, 0, 7); c.fill();   //도토리
        c.fillStyle = '#1a1410'; c.beginPath(); c.arc(80, 48, 2.4, 0, 7); c.fill();
      }
      return cv;
    }
    natSprites.deer = [animal('deer')]; natSprites.rabbit = [animal('rabbit')]; natSprites.fox = [animal('fox')]; natSprites.squirrel = [animal('squirrel')];
    //잎이 너무 밝지 않게: 모든 나무 그림을 한 번 어둡게 덮음 (그림 모양 안쪽만)
    var ANIMALS = { deer: 1, rabbit: 1, fox: 1, squirrel: 1 };
    for (var key in natSprites) { if (key == 'burnt' || ANIMALS[key]) continue; natSprites[key].forEach(function (cv) { var c = cv.getContext('2d'); c.globalCompositeOperation = 'source-atop'; c.fillStyle = 'rgba(6,18,10,.34)'; c.fillRect(0, 0, cv.width, cv.height); c.globalCompositeOperation = 'source-over'; }); }
  }
  //양옆 숲 배치: 큰 나무·작은 나무·덤불·갈대가 섞이고 종류도 다양하게
  var NAT_KINDS = [   //[종류, 비율, 최소 높이, 높이 폭, 최소 x, x 폭]
    ['pine', 20, 2.2, 3.0, 2.0, 4.0], ['cypress', 7, 2.4, 1.8, 1.9, 3.5], ['oak', 9, 2.0, 1.6, 2.4, 3.5], ['leaf', 12, 1.0, 2.6, 1.7, 4.0],
    ['birch', 9, 1.8, 1.8, 1.8, 3.5], ['willow', 5, 2.0, 1.2, 1.6, 2.0], ['autumn', 6, 1.6, 1.8, 2.0, 3.5], ['bush', 20, 0.35, 0.55, 1.35, 4.5],
    ['burnt', 4, 2.0, 1.5, 2.2, 3.0], ['pylon', 3, 1, 0, 1.6, 0]];
  function natBuildTrees() {
    var r = natRand(17), tot = 0, i, k; natTrees = [];
    for (k = 0; k < NAT_KINDS.length; k++) tot += NAT_KINDS[k][1];
    for (var side = -1; side <= 1; side += 2) {
      for (i = 0; i < 48; i++) {
        var roll = r() * tot, K = NAT_KINDS[0]; for (k = 0; k < NAT_KINDS.length; k++) { roll -= NAT_KINDS[k][1]; if (roll <= 0) { K = NAT_KINDS[k]; break; } }
        natTrees.push({ side: side, z0: i * 0.49 + r() * 0.45, x: side * (K[4] + r() * K[5]), kind: K[0], h: K[2] + r() * K[3], v: Math.floor(r() * 4), fire: K[0] == 'burnt' && r() < 0.6, flip: r() < 0.5 });
      }
      for (i = 0; i < 16; i++) natTrees.push({ side: side, z0: i * 1.46 + r() * 0.8, x: side * (1.24 + r() * 0.2), kind: 'reeds', h: 0.45 + r() * 0.35, v: Math.floor(r() * 2), flip: r() < 0.5 });   //강가 갈대
      for (i = 0; i < 12; i++) {   //나무 사이사이 작은 동물
        var ak = ['deer', 'rabbit', 'rabbit', 'fox', 'squirrel', 'deer'][Math.floor(r() * 6)], ah = { deer: 0.62, rabbit: 0.17, fox: 0.26, squirrel: 0.16 }[ak];
        natTrees.push({ side: side, z0: i * 1.95 + r() * 1.2, x: side * (1.45 + r() * 3.2), kind: ak, h: ah * (0.85 + r() * 0.3), v: 0, flip: r() < 0.5, animal: 1, ph: r() * 6.28 });
      }
    }
  }
  function drawNature(ctx, W, H, vx, vy, speed, t, roll, zoom) {
    if (!(W > 2 && H > 2)) return;
    var LITE = !!window.__gdNatLite;   //(자동 가볍게) 기기가 버거우면 먼 나무·작은 빛·물결을 더 줄여 그림
    natureTravel += speed * 0.56;   //(보완) 숲·강이 촘촘해서 너무 빠르게 느껴짐 -> 30% 느리게 (0.8 -> 0.56)
    var f = W * 0.62 * (zoom || 1), i, k, z;
    function sx(x, z) { return vx + x / z * f; }
    function sy(y, z) { return vy + (2.2 - y) / z * f; }
    if (natCylKey !== W + 'x' + H) natBuildCylinder(W, H);
    if (!natSprites) natBuildSprites();
    if (!natTrees) natBuildTrees();
    //(최적화) 빛 그림 5장을 매 프레임 새로 만들던 것을 한 번만 만들어 다시 씀 (스테이지 04 끊김의 주원인)
    var CY = lampFor('90,240,220'), WH = lampFor('235,245,255'), FOG = lampFor('205,215,212'), SMK = lampFor('40,42,44'), OR = lampFor('255,110,40'), pad = roll ? W * 0.35 : 0;
    ctx.save();
    if (roll) { ctx.translate(vx, vy); ctx.rotate(roll); ctx.translate(-vx, -vy); }
    // 원통 안쪽 풍경 (위로 휘어 올라가는 땅 + 끝 벽)
    ctx.fillStyle = 'rgb(200,212,208)'; ctx.fillRect(-pad, -pad, W + pad * 2, vy + pad + 6);
    var cyl = natCyl.cv;
    // 유리창 너머 우주 (콜로니가 천천히 돌아서 별이 빙글 흐름) -> 그 위에 원통을 덮으면 유리창 부분으로만 비쳐 보임
    if (!natSpace) natSpace = natBuildSpace();
    var hubY0 = vy + (2.2 - CYL_R) / CYL_END * f * 0.42, sR = Math.max(W, H) * 1.3;
    ctx.save(); ctx.beginPath(); ctx.rect(vx - natCyl.ox, vy - natCyl.oy, cyl.width, cyl.height); ctx.clip();
    ctx.translate(vx, hubY0); ctx.rotate(t * 0.0006); ctx.drawImage(natSpace, -sR, -sR, sR * 2, sR * 2); ctx.restore();
    ctx.drawImage(cyl, vx - natCyl.ox, vy - natCyl.oy);
    // 머리 위(천장) 땅도 앞으로 나아가는 만큼 뒤로 흘러감: 밭·숲·호수 조각과 원형 늑골 줄이 다가와 지나감
    (function () {
      var fb2 = W * 0.62 * 0.42, R = CYL_R, trav = natureTravel * 2, Dz = 5, span = 110, NJ = 14, th0 = 1.62, th1 = Math.PI * 2 - 1.62;
      function Q(th, z) { return [vx + R * Math.sin(th) / z * fb2, vy + (2.2 - (R - R * Math.cos(th))) / z * fb2]; }
      var TILE = ['44,86,38', '70,112,52', '120,150,80', '70,104,126', '34,70,32', '150,150,120'];
      var bands = [];
      for (var k = 0; k < span / Dz; k++) { var z0 = 7 + (((k * Dz - trav) % span) + span) % span; bands.push(z0); }
      bands.sort(function (a, b) { return b - a; });
      //(최적화) 조각 140여 개를 하나씩 칠하지 않고 '색 + 투명도(0.04 단위)'가 같은 것끼리 묶어 한 번에 칠함 (조각끼리 겹치지 않아서 모양은 같음)
      var tileGroups = {}, tileKeys = [], rings = [];
      for (var bi = 0; bi < bands.length; bi++) {
        var za = bands[bi], zb = za + Dz * 0.92, id = Math.round((za - 7 + trav) / Dz), fade = Math.max(0, 1 - za / (span + 7)), al = 0.42 * fade * Math.min(1, (za - 7) / 6);
        if (al < 0.02) continue;
        var alq = Math.max(0.04, Math.round(al * 25) / 25);
        for (var jj = 0; jj < NJ; jj++) {
          var hsh = natHash(jj * 7 + 3, id); if (hsh > 0.55) continue;
          var ta = th0 + (th1 - th0) * jj / NJ, tb = th0 + (th1 - th0) * (jj + 0.92) / NJ, p1 = Q(ta, za), p2 = Q(tb, za), p3 = Q(tb, zb), p4 = Q(ta, zb);
          var tk = TILE[Math.floor(natHash(jj, id * 3 + 1) * TILE.length)] + ',' + alq, tp = tileGroups[tk];
          if (!tp) { tp = tileGroups[tk] = new Path2D(); tileKeys.push(tk); }
          tp.moveTo(p1[0], p1[1]); tp.lineTo(p2[0], p2[1]); tp.lineTo(p3[0], p3[1]); tp.lineTo(p4[0], p4[1]); tp.closePath();
        }
        if (id % 3 === 0) rings.push({ za: za, al: al });   //원형 늑골/순환 도로 줄 (조각 위에 그림)
      }
      for (var gi = 0; gi < tileKeys.length; gi++) { ctx.fillStyle = 'rgba(' + tileKeys[gi] + ')'; ctx.fill(tileGroups[tileKeys[gi]]); }
      for (var ri = 0; ri < rings.length; ri++) {
        var rz = rings[ri].za;
        ctx.strokeStyle = 'rgba(225,232,228,' + (rings[ri].al * 0.9) + ')'; ctx.lineWidth = Math.max(0.8, 26 / rz); ctx.beginPath();
        for (var kk = 0; kk <= 24; kk++) { var q = Q(th0 + (th1 - th0) * kk / 24, rz); kk ? ctx.lineTo(q[0], q[1]) : ctx.moveTo(q[0], q[1]); }
        ctx.stroke();
      }
    })();
    if (vy - natCyl.oy > -pad) { ctx.fillStyle = 'rgb(200,212,208)'; }
    // 끝 벽 허브의 빛 (깜빡이는 표시등)
    var hubY = vy + (2.2 - CYL_R) / CYL_END * f * 0.42, hubR = CYL_R / CYL_END * f * 0.42;
    ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha = 0.2 + 0.1 * Math.sin(t * 0.05); ctx.drawImage(WH, vx - hubR * 0.6, hubY - hubR * 0.6, hubR * 1.2, hubR * 1.2);
    ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    // 땅: 초록 풀밭 (멀수록 대기 안개색)
    var ground = ctx.createLinearGradient(0, vy, 0, H);
    ground.addColorStop(0, '#b6c3b8'); ground.addColorStop(0.07, '#5f7a52'); ground.addColorStop(0.35, '#3a5530'); ground.addColorStop(1, '#253b20');
    ctx.fillStyle = ground; ctx.fillRect(-pad, vy, W + pad * 2, H - vy + pad);
    ctx.fillStyle = 'rgba(20,40,15,.16)';   // 풀밭 결 (다가옴)
    for (z = 1.1 - (natureTravel * 2 % 1.1); z < 20; z += 1.1) if (z > 0.3) { var y1 = sy(0, z), y2 = sy(0, z + 0.45); ctx.fillRect(-pad, y2, W + pad * 2, Math.max(1, y1 - y2)); }
    // 강 둑 (콘크리트 수로 가장자리 + 청록 유도등)
    var RB = 1.0, BK = 1.2;
    for (var sd = -1; sd <= 1; sd += 2) {
      var bkg = ctx.createLinearGradient(0, vy, 0, H); bkg.addColorStop(0, '#b4bca8'); bkg.addColorStop(0.1, '#8a8a6c'); bkg.addColorStop(1, '#585a42');
      ctx.fillStyle = bkg; ctx.beginPath(); ctx.moveTo(sx(sd * RB, 24), sy(0, 24)); ctx.lineTo(sx(sd * BK, 24), sy(0, 24)); ctx.lineTo(sx(sd * BK, 0.15), sy(0, 0.15)); ctx.lineTo(sx(sd * RB, 0.15), sy(0, 0.15)); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(0,0,0,.25)'; ctx.lineWidth = 1; ctx.beginPath();
      for (z = 0.8 - (natureTravel * 2 % 0.8); z < 20; z += 0.8) if (z > 0.3) { ctx.moveTo(sx(sd * RB, z), sy(0, z)); ctx.lineTo(sx(sd * BK, z), sy(0, z)); }
      ctx.stroke();
      ctx.globalCompositeOperation = 'lighter';
      for (z = 1.6 - (natureTravel * 2 % 1.6); z < 11; z += 1.6) if (z > 0.3) {   //(최적화) 먼 유도등은 점이라 생략(18 -> 11)
        var ls2 = Math.max(2, 0.06 / z * f); ctx.globalAlpha = Math.min(0.8, 2.5 / z); ctx.drawImage(CY, sx(sd * (RB + 0.04), z) - ls2, sy(0, z) - ls2 * 0.5, ls2 * 2, ls2); }
      ctx.globalAlpha = 1; ctx.globalCompositeOperation = 'source-over';
    }
    // ---- 강물: 맑은 물 아래로 강바닥이 비쳐 보이고(가까울수록 투명), 멀리는 하늘빛 반사로 은빛 ----
    function riverPath() { ctx.beginPath(); ctx.moveTo(sx(-RB, 24), sy(0, 24)); ctx.lineTo(sx(RB, 24), sy(0, 24)); ctx.lineTo(sx(RB, 0.15), sy(0, 0.15)); ctx.lineTo(sx(-RB, 0.15), sy(0, 0.15)); ctx.closePath(); }
    ctx.save(); riverPath(); ctx.clip();
    var flow = natureTravel * 3;   //물은 땅보다 조금 빨리 흘러옴 (4.2 -> 3, 덜 정신없게)
    // 강바닥: 모래와 자갈
    var bed = ctx.createLinearGradient(0, vy, 0, H); bed.addColorStop(0, '#a9b4aa'); bed.addColorStop(0.12, '#9a946e'); bed.addColorStop(1, '#857a56');
    ctx.fillStyle = bed; ctx.fillRect(-pad, vy, W + pad * 2, H - vy + pad);
    //(최적화) 자갈 200여 개를 하나씩 칠하지 않고 어두운 것/밝은 것 두 묶음으로 한 번씩만 칠함, 아주 작은 먼 자갈은 생략
    { var pebD = new Path2D(), pebL = new Path2D();
    for (z = 0.22 - (natureTravel * 2 % 0.22); z < 9; z += 0.22) if (z > 0.2) {
      for (k = 0; k < 5; k++) { var hz2 = Math.floor((z + natureTravel * 2) / 0.22) * 7 + k, bxw = -RB + 0.1 + natHash(hz2, 1) * (RB * 2 - 0.2), br = (0.02 + natHash(hz2, 2) * 0.05) / z * f;
        if (br < 0.8) continue;
        var pp = natHash(hz2, 3) < 0.5 ? pebD : pebL, pcx = sx(bxw, z), pcy = sy(0, z); pp.moveTo(pcx + br, pcy); pp.ellipse(pcx, pcy, br, br * 0.45, 0, 0, Math.PI * 2); }
    }
    ctx.fillStyle = 'rgba(40,38,26,.5)'; ctx.fill(pebD); ctx.fillStyle = 'rgba(170,160,120,.45)'; ctx.fill(pebL); }
    // 바닥에 일렁이는 빛 무늬 (물결이 빛을 모아 생기는 그물 같은 무늬)
    ctx.globalCompositeOperation = 'lighter';
    { var caG = {}, caKeys = [];   //(최적화) 투명도·굵기가 같은 줄끼리 묶어 한 번에 그림
    for (z = 0.3 - (flow % 0.3); z < (LITE ? 0 : 7); z += 0.3) if (z > 0.2) {
      var ca = Math.round(Math.min(0.09, 0.22 / z) * 100) / 100, clw = Math.round(Math.max(0.7, 0.01 / z * f) * 2) / 2, ck = ca + '|' + clw, cp = caG[ck];
      if (!cp) { cp = caG[ck] = new Path2D(); caKeys.push(ck); }
      var lqx = 0, lqy = 0; for (k = 0; k <= 8; k++) { var cxw = -RB + k / 8 * RB * 2, wob = Math.sin(k * 1.7 + t * 0.05 + z * 5) * 0.04 + Math.sin(k * 0.6 - t * 0.03) * 0.03; var qx = sx(cxw, z), qy = sy(0, z + wob); if (!k) cp.moveTo(qx, qy); else cp.quadraticCurveTo(lqx, lqy, (lqx + qx) / 2, (lqy + qy) / 2); lqx = qx; lqy = qy; }
    }
    for (k = 0; k < caKeys.length; k++) { var ckp = caKeys[k].split('|'); ctx.strokeStyle = 'rgba(220,250,240,' + ckp[0] + ')'; ctx.lineWidth = +ckp[1]; ctx.stroke(caG[caKeys[k]]); } }
    ctx.globalCompositeOperation = 'source-over';
    // 물 층: 가까울수록 투명(바닥이 보임), 멀수록 하늘을 비춰 불투명한 은빛
    var wl = ctx.createLinearGradient(0, vy, 0, H);
    wl.addColorStop(0, 'rgba(210,228,242,.97)'); wl.addColorStop(0.06, 'rgba(130,190,232,.9)'); wl.addColorStop(0.2, 'rgba(38,128,196,.68)'); wl.addColorStop(0.55, 'rgba(22,108,182,.5)'); wl.addColorStop(1, 'rgba(14,92,168,.36)');
    ctx.fillStyle = wl; ctx.fillRect(-pad, vy, W + pad * 2, H - vy + pad);
    // 가운데는 깊어서 더 짙은 청록, 가장자리는 얕아서 연한 옥색
    ctx.fillStyle = 'rgba(4,50,120,.22)'; ctx.beginPath(); ctx.moveTo(sx(-RB * 0.45, 24), sy(0, 24)); ctx.lineTo(sx(RB * 0.45, 24), sy(0, 24)); ctx.lineTo(sx(RB * 0.5, 0.15), sy(0, 0.15)); ctx.lineTo(sx(-RB * 0.5, 0.15), sy(0, 0.15)); ctx.closePath(); ctx.fill();
    // 물에 비친 강가 숲 (물결에 흔들림)
    for (sd = -1; sd <= 1; sd += 2) {
      ctx.fillStyle = 'rgba(16,52,40,.28)'; ctx.beginPath(); ctx.moveTo(sx(sd * RB, 24), sy(0, 24));
      for (z = 24; z > 0.2; z *= 0.88) ctx.lineTo(sx(sd * (RB * 0.62 + Math.sin(z * 4 + t * 0.05) * 0.05), z), sy(0, z));
      ctx.lineTo(sx(sd * RB, 0.2), sy(0, 0.2)); ctx.closePath(); ctx.fill();
    }
    // 너울: 밝고 어두운 물결 띠가 번갈아 흘러옴
    //(최적화) 너울·잔물결은 줄마다 따로 칠하지 않고 투명도(·굵기)가 같은 줄끼리 묶어 한 번에 칠함
    // 아주 먼 줄은 화면에서 1픽셀도 안 되게 겹쳐서 보이지 않으므로 생략 (너울 z < 15, 잔물결 z < 9.5)
    { var wvL = {}, wvD = {}, wkeys = [];
    for (z = 0.5 - (flow % 0.5); z < 15; z += 0.5) if (z > 0.2) {
      var wy1 = sy(0, z), wy2 = sy(0, z + 0.18), wa = Math.round(Math.min(0.12, 0.5 / z) * 50) / 50;
      if (wa <= 0) continue;
      if (!wvL[wa]) { wvL[wa] = new Path2D(); wvD[wa] = new Path2D(); wkeys.push(wa); }
      var wp = wvL[wa]; wp.moveTo(sx(-RB, z), wy1);
      for (k = 1; k <= 8; k++) { var wxk = -RB + k / 8 * RB * 2; wp.lineTo(sx(wxk, z), wy1 + Math.sin(k * 1.3 + z * 7 + t * 0.07) * 0.025 / z * f); }
      wp.lineTo(sx(RB, z + 0.18), wy2); wp.lineTo(sx(-RB, z + 0.18), wy2); wp.closePath();
      var wy3 = sy(0, z + 0.25), wy4 = sy(0, z + 0.4); wvD[wa].rect(sx(-RB, z + 0.25) - 2, wy4, sx(RB, z + 0.25) - sx(-RB, z + 0.25) + 4, Math.max(1, wy3 - wy4));
    }
    for (k = 0; k < wkeys.length; k++) { var wk = wkeys[k]; ctx.fillStyle = 'rgba(230,245,245,' + wk + ')'; ctx.fill(wvL[wk]); ctx.fillStyle = 'rgba(0,40,55,' + wk * 0.8 + ')'; ctx.fill(wvD[wk]); }
    // 수면의 잔물결 (짧은 곡선, 크기·위치가 제각각)
    var rpG = {}, rpKeys = [];
    for (z = 0.18 - (flow % 0.18); z < (LITE ? 5 : 9.5); z += 0.18) if (z > 0.2) {
      var hz3 = Math.floor((z + flow) / 0.18), yy = sy(0, z), al = Math.round(Math.min(0.4, 1.1 / z) * 20) / 20, lw = Math.round(Math.max(0.6, 0.01 / z * f) * 2) / 2, rk = al + '|' + lw, rp = rpG[rk];
      if (!rp) { rp = rpG[rk] = new Path2D(); rpKeys.push(rk); }
      for (k = 0; k < 3; k++) { var xa = -RB + 0.05 + natHash(hz3, k) * (RB * 2 - 0.3), ln = 0.08 + natHash(hz3, k + 5) * 0.22; rp.moveTo(sx(xa, z), yy); rp.quadraticCurveTo(sx(xa + ln / 2, z), yy - 0.015 / z * f, sx(xa + ln, z), yy); }
    }
    for (k = 0; k < rpKeys.length; k++) { var rkp = rpKeys[k].split('|'); ctx.strokeStyle = 'rgba(235,248,248,' + rkp[0] + ')'; ctx.lineWidth = +rkp[1]; ctx.stroke(rpG[rpKeys[k]]); } }
    // 물살 줄기: 물결을 따라 길게 늘어진 빛줄기가 빠르게 흘러옴 (흐르는 느낌)
    ctx.globalCompositeOperation = 'lighter';
    for (k = 0; k < (LITE ? 12 : 26); k++) {
      var lane = -RB * 0.88 + natHash(k, 21) * RB * 1.76, zs = 0.35 + ((k * 0.83 - flow * 1.6) % 13 + 13) % 13, ln2 = 0.6 + natHash(k, 23) * 1.2, wv = Math.sin(t * 0.05 + k) * 0.04;
      var sa = Math.min(0.35, 0.8 / zs) * Math.min(1, zs / 0.8); ctx.strokeStyle = 'rgba(170,225,255,' + sa + ')'; ctx.lineWidth = Math.max(0.8, 0.018 / zs * f);
      ctx.beginPath(); ctx.moveTo(sx(lane + wv, zs), sy(0, zs)); ctx.quadraticCurveTo(sx(lane - wv, zs + ln2 / 2), sy(0, zs + ln2 / 2), sx(lane + wv, zs + ln2), sy(0, zs + ln2)); ctx.stroke();
    }
    // 햇빛 반짝임 (수면에 부서지는 빛, 깜빡임)
    for (k = 0; k < (LITE ? 18 : 40); k++) { var zz = 0.5 + ((k * 0.37 + flow * 1.2) % 9), xx = -RB * 0.85 + natHash(k, 11) * RB * 1.7, tw2 = Math.sin(t * 0.25 + k * 2.1); if (tw2 < 0.55) continue; var ss = Math.max(1.2, 0.05 / zz * f) * (tw2 - 0.4) * 2; ctx.globalAlpha = Math.min(0.85, 1.6 / zz); ctx.drawImage(WH, sx(xx, zz) - ss * 1.6, sy(0, zz) - ss * 0.3, ss * 3.2, ss * 0.6); }
    ctx.globalAlpha = 1;
    // 둑에 부딪혀 생기는 하얀 물거품
    for (sd = -1; sd <= 1; sd += 2) for (z = 0.5 - (flow % 0.5); z < (LITE ? 3.5 : 6); z += 0.5) if (z > 0.2) {   //(최적화) 물거품 간격을 넓히고 먼 것은 생략 (그림 수 절반 이하로)
      var fr3 = Math.max(1, 0.065 / z * f) * (0.6 + 0.4 * Math.sin(z * 9 + t * 0.2)); ctx.globalAlpha = Math.min(0.5, 1 / z); ctx.drawImage(WH, sx(sd * (RB - 0.04), z) - fr3, sy(0, z) - fr3 * 0.35, fr3 * 2, fr3 * 0.7); }
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
    ctx.restore();
    // 강을 따라 난 하얀 길
    if (0) for (sd = -1; sd <= 1; sd += 2) { ctx.fillStyle = 'rgba(205,208,200,.7)'; ctx.beginPath(); ctx.moveTo(sx(sd * 1.85, 24), sy(0, 24)); ctx.lineTo(sx(sd * 2.15, 24), sy(0, 24)); ctx.lineTo(sx(sd * 2.15, 0.2), sy(0, 0.2)); ctx.lineTo(sx(sd * 1.85, 0.2), sy(0, 0.2)); ctx.closePath(); ctx.fill(); }
    // 양옆 숲 (먼 것부터)
    var items = [];
    for (i = 0; i < natTrees.length; i++) { var T = natTrees[i]; z = 0.6 + (((T.z0 - natureTravel * 2) % 23.4) + 23.4) % 23.4; items.push({ T: T, z: z }); }
    items.sort(function (p, q) { return q.z - p.z; });
    //(최적화) 나무 그림자 150여 개를 하나씩 칠하지 않고 먼저 한 번에 칠함
    var shd = new Path2D();
    for (i = 0; i < items.length; i++) {
      var Ts = items[i].T; if (Ts.kind == 'reeds' || Ts.kind == 'pylon') continue;
      var zs2 = items[i].z, us = f / zs2, pxs = sx(Ts.x, zs2); if (pxs < -W * 0.6 || pxs > W * 1.6) continue;
      var ims = (natSprites[Ts.kind] || natSprites.pine)[Ts.v % (natSprites[Ts.kind] || natSprites.pine).length], tws = Ts.h * us * ims.width / ims.height, bys = sy(0, zs2);
      if (tws < (LITE ? 8 : 5) || zs2 > (LITE ? 9.5 : 13)) continue;
      shd.moveTo(pxs + tws * 0.4, bys); shd.ellipse(pxs, bys, tws * 0.4, tws * 0.07, 0, 0, Math.PI * 2);
    }
    ctx.fillStyle = 'rgba(10,25,8,.3)'; ctx.fill(shd);
    for (i = 0; i < items.length; i++) {
      var T2 = items[i].T; z = items[i].z; var u = f / z, px = sx(T2.x, z), bot = sy(0, z);
      if (px < -W * 0.6 || px > W * 1.6) continue;
      var fogk = Math.min(0.8, Math.max(0, (z - 4) / 20));
      if (T2.kind == 'pylon') {   // 정비용 조명 기둥
        var lh = 1.4 * u; ctx.fillStyle = '#3a4248'; ctx.fillRect(px - Math.max(1, 0.03 * u), bot - lh, Math.max(2, 0.06 * u), lh);
        ctx.fillStyle = '#566168'; ctx.fillRect(px - 0.08 * u, bot - lh, 0.16 * u, Math.max(2, 0.05 * u));
        if ((Math.floor(t / 3) + i) % 11 > 1) { ctx.globalCompositeOperation = 'lighter'; var lr = 0.2 * u; ctx.drawImage(CY, px - lr, bot - lh - lr * 0.5, lr * 2, lr * 2); ctx.globalCompositeOperation = 'source-over'; }
        continue;
      }
      var arr = natSprites[T2.kind] || natSprites.pine, im = arr[T2.v % arr.length];
      var th = T2.h * u, tw = th * im.width / im.height, bot0 = bot;
      if (T2.animal && (T2.kind == 'rabbit' || T2.kind == 'squirrel')) bot -= Math.max(0, Math.sin(t * 0.12 + T2.ph)) * th * 0.35;   //깡충깡충
      else if (T2.animal) bot -= Math.abs(Math.sin(t * 0.05 + T2.ph)) * th * 0.03;   //고개 까딱
      if (th < (LITE ? 11 : 7) || z > (LITE ? 9.5 : 13)) continue;   //(최적화) 아주 작은 먼 나무는 생략 (대기 안개에 묻혀 거의 안 보임)
      //먼 나무는 대기에 묻힘: (최적화) 안개 그림을 한 장 더 덮지 않고 나무를 반투명하게 그려 지평선 안개색이 비치게
      if (fogk > 0.05) ctx.globalAlpha = 1 - fogk * 0.6;
      if (T2.flip) { ctx.save(); ctx.translate(px, 0); ctx.scale(-1, 1); ctx.drawImage(im, -tw / 2, bot - th, tw, th); ctx.restore(); }   //좌우 뒤집어 같은 그림도 달라 보이게
      else ctx.drawImage(im, px - tw / 2, bot - th, tw, th);
      ctx.globalAlpha = 1;
      if (T2.fire && z < 16) {
        ctx.globalCompositeOperation = 'lighter'; var fr = tw * (0.35 + 0.1 * Math.sin(t * 0.3 + i)); ctx.globalAlpha = 0.6; ctx.drawImage(OR, px - fr, bot - th * 0.5 - fr, fr * 2, fr * 2); ctx.globalCompositeOperation = 'source-over';
        var sp = ((t * 0.01 + i * 0.37) % 1), sr = tw * (0.3 + sp); ctx.globalAlpha = 0.4 * (1 - sp); ctx.drawImage(SMK, px - sr, bot - th * (0.6 + sp * 1.2) - sr, sr * 2, sr * 2); ctx.globalAlpha = 1;
      }
    }
    // 지평선 대기 안개 띠
    var fogb = ctx.createLinearGradient(0, vy - H * 0.04, 0, vy + H * 0.1);
    fogb.addColorStop(0, 'rgba(200,212,208,0)'); fogb.addColorStop(0.4, 'rgba(200,212,208,.6)'); fogb.addColorStop(1, 'rgba(200,212,208,0)');
    ctx.fillStyle = fogb; ctx.fillRect(-pad, vy - H * 0.04, W + pad * 2, H * 0.14);
    // 떠다니는 꽃가루 + 가끔 불티
    for (i = 0; i < 28; i++) {
      var ph4 = ((t * (0.0022 + (i % 5) * 0.0005) + i * 0.618) % 1), ex = ((i * 131.7) % W) + Math.sin(t * 0.02 + i) * 30, ey = H * (ph4 * 1.1 - 0.05), es = 1.5 + (i % 3);
      ctx.fillStyle = i % 6 ? 'rgba(245,250,235,.5)' : 'rgba(255,140,60,.6)'; ctx.fillRect(ex, ey, es, es);
    }
    ctx.restore();
    // 콜로니 지붕(머리 위 땅)에 아래 숲과 강이 흐리게 비침: 방금 그린 땅 부분을 작게 줄여(자연스레 흐려짐) 위아래로 뒤집어 지붕에 겹침
    // -> 아래 강물이 흘러오면 지붕의 비친 모습도 똑같이 흘러감
    try {
      var cvs = ctx.canvas, cs = cvs.width / W, gh = H - vy;
      if (false && gh > 4 && vy > 4) {   //(최적화) 화면을 자기 자신에게 다시 그리면 매 프레임 전체 복사가 생겨 스테이지 04가 끊겼음 -> 비침 효과 끔
        //(최적화) 예전에는 매 프레임 화면을 작은 캔버스로 읽어 와서(GPU -> CPU 되읽기) 스테이지 04 진입 순간부터 크게 느려졌음
        // -> 화면 캔버스를 자기 자신에게 바로 겹쳐 그림 (GPU 안에서 복사만 함)
        ctx.save(); ctx.globalAlpha = 0.14; ctx.translate(0, vy - H * 0.03); ctx.scale(1, -(vy - H * 0.03) / gh);
        ctx.drawImage(cvs, 0, vy * cs, cvs.width, gh * cs, -W * 0.05, 0, W * 1.1, gh);
        ctx.restore();
        var rf = ctx.createLinearGradient(0, 0, 0, vy); rf.addColorStop(0, 'rgba(200,212,208,0)'); rf.addColorStop(0.75, 'rgba(200,212,208,0)'); rf.addColorStop(1, 'rgba(200,212,208,.5)');   // 지평선 쪽은 대기에 묻혀 흐려짐
        ctx.fillStyle = rf; ctx.fillRect(0, 0, W, vy);
      }
    } catch (err) {}
    // 인공태양: 가끔 강 끝 원형 통로(허브)가 환하게 켜지며 안개가 걷히듯 전체가 밝아졌다가 다시 흐려짐 (랜덤)
    var S = natSun; S.f++;
    if (S.phase === 'off' && S.f >= S.next) { S.phase = 'up'; S.f = 0; S.hold = 240 + Math.floor(Math.random() * 300); S.peak = 0.7 + Math.random() * 0.3; }
    if (S.phase === 'up') { S.k = Math.min(S.peak, S.k + S.peak / 150); if (S.k >= S.peak) { S.phase = 'hold'; S.f = 0; } }
    else if (S.phase === 'hold') { S.k = S.peak * (0.94 + 0.06 * Math.sin(S.f * 0.05)); if (S.f >= S.hold) { S.phase = 'down'; S.f = 0; } }
    else if (S.phase === 'down') { S.k = Math.max(0, S.k - S.peak / 220); if (S.k <= 0) { S.phase = 'off'; S.f = 0; S.next = 700 + Math.floor(Math.random() * 1100); } }
    if (S.k > 0.01) {
      var sk = S.k, hy = vy + (2.2 - CYL_R) / CYL_END * f * 0.42, big = Math.max(W, H);
      ctx.save();
      ctx.globalCompositeOperation = 'soft-light'; ctx.fillStyle = 'rgba(255,244,214,' + (0.5 * sk) + ')'; ctx.fillRect(0, 0, W, H);   //안개가 걷히며 색이 또렷해짐
      ctx.globalCompositeOperation = 'screen';
      var sg = ctx.createRadialGradient(vx, hy, 0, vx, hy, big * 0.9);
      sg.addColorStop(0, 'rgba(255,250,228,' + (0.75 * sk) + ')'); sg.addColorStop(0.08, 'rgba(255,240,200,' + (0.4 * sk) + ')'); sg.addColorStop(0.35, 'rgba(255,230,190,' + (0.12 * sk) + ')'); sg.addColorStop(1, 'rgba(255,230,190,0)');
      ctx.fillStyle = sg; ctx.fillRect(0, 0, W, H);
      ctx.globalCompositeOperation = 'lighter';   //허브에서 뻗는 빛살
      for (var ri2 = 0; ri2 < 10; ri2++) { var ra = ri2 / 10 * Math.PI * 2 + S.rot, rl = big * (0.7 + 0.3 * Math.sin(ri2 * 2.3 + S.rot * 3)); ctx.fillStyle = 'rgba(255,245,215,' + (0.05 * sk) + ')'; ctx.beginPath(); ctx.moveTo(vx, hy); ctx.lineTo(vx + Math.cos(ra - 0.035) * rl, hy + Math.sin(ra - 0.035) * rl); ctx.lineTo(vx + Math.cos(ra + 0.035) * rl, hy + Math.sin(ra + 0.035) * rl); ctx.closePath(); ctx.fill(); }
      var hr = W * (0.05 + 0.04 * sk); ctx.globalAlpha = sk; ctx.drawImage(WH, vx - hr, hy - hr, hr * 2, hr * 2);   //빛나는 원형 통로
      ctx.restore(); S.rot += 0.0015;
    }
    window.__gdNatureView = { vx: vx, vy: vy, f: f, gx: vx, gy: vy - 3, gr: 6, rb: RB };   // 강 끝(원통 끝 벽 아래) 위치·강 폭 공유 (보스 등장, 날치 로봇)
  }
  //(멀티) 배경 진행 상태 주고받기: 호스트 값을 게스트에 맞춤 (조금 차이는 부드럽게, 많이 다르면 바로)
  function bgBlend(cur, h, lim) { var d = h - cur; return Math.abs(d) > lim ? h : cur + d * 0.5; }
  function bgGet() { return [travel, factoryTravel, coreTravel, natureTravel, natSun.phase, natSun.f, natSun.next, natSun.k, natSun.peak, natSun.hold, natSun.rot]; }
  function bgSet(a) {
    if (!a) return;
    travel = bgBlend(travel, a[0], 0.6); factoryTravel = bgBlend(factoryTravel, a[1], 0.6); coreTravel = bgBlend(coreTravel, a[2], 0.6); natureTravel = bgBlend(natureTravel, a[3], 0.6);
    natSun.phase = a[4]; natSun.f = a[5]; natSun.next = a[6]; natSun.k = a[7]; natSun.peak = a[8]; natSun.hold = a[9]; natSun.rot = a[10];
  }
  return { draw: draw, drawFactory: drawFactory, drawCore: drawCore, drawNature: drawNature, init: init, bgGet: bgGet, bgSet: bgSet, bgBlend: bgBlend, sunNow: function(){ natSun.phase = "off"; natSun.next = natSun.f; }, resetFactory: function(){ factoryTravel = 0; coreTravel = 0; natureTravel = 0; } };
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
