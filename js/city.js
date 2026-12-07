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
  return { draw: draw, drawFactory: drawFactory, drawCore: drawCore, init: init, resetFactory: function(){ factoryTravel = 0; coreTravel = 0; } };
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
