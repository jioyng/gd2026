// ===== 게임 배경(우주) : 컨셉 이미지 스타일로 코드에서 직접 그림 =====
// 깊은 우주 + 성운 + 별 + 지구 + 붉은 행성 + 콜로니 링. 해상도에 맞춰 선명하게 그려짐.
window.GDSpace = (function () {

  function rnd(seed) {   // 같은 배경이 매번 똑같이 나오도록 고정 난수
    var s = seed % 2147483647; if (s <= 0) s += 2147483646;
    return function () { s = s * 16807 % 2147483647; return (s - 1) / 2147483646; };
  }

  function planet(ctx, x, y, r, inner, outer, rim, lightX, lightY, R, bands) {
    ctx.save();
    // 대기 빛
    var atm = ctx.createRadialGradient(x, y, r * 0.92, x, y, r * 1.22);
    atm.addColorStop(0, rim); atm.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = atm; ctx.beginPath(); ctx.arc(x, y, r * 1.22, 0, Math.PI * 2); ctx.fill();
    // 본체
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.clip();
    var body = ctx.createRadialGradient(x + r * lightX, y + r * lightY, r * 0.1, x, y, r * 1.05);
    body.addColorStop(0, inner); body.addColorStop(1, outer);
    ctx.fillStyle = body; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    // 구름/띠 무늬
    ctx.globalAlpha = 0.18;
    for (var i = 0; i < bands; i++) {
      var by = y - r + R() * r * 2, bw = r * (0.6 + R() * 1.2), bh = r * (0.02 + R() * 0.06);
      ctx.fillStyle = R() < 0.5 ? '#ffffff' : 'rgba(255,255,255,0.6)';
      ctx.beginPath(); ctx.ellipse(x - r + R() * r * 2, by, bw / 2, bh, -0.25 + R() * 0.2, 0, Math.PI * 2); ctx.fill();
    }
    // 밤쪽 그림자
    ctx.globalAlpha = 1;
    var sh = ctx.createRadialGradient(x + r * lightX * 1.2, y + r * lightY * 1.2, r * 0.6, x - r * lightX, y - r * lightY, r * 1.6);
    sh.addColorStop(0, 'rgba(0,0,0,0)'); sh.addColorStop(1, 'rgba(0,0,8,0.92)');
    ctx.fillStyle = sh; ctx.fillRect(x - r, y - r, r * 2, r * 2);
    ctx.restore();
    // 가장자리 빛
    ctx.save();
    ctx.strokeStyle = rim; ctx.lineWidth = Math.max(2, r * 0.012);
    ctx.shadowColor = rim; ctx.shadowBlur = r * 0.08;
    ctx.beginPath(); ctx.arc(x, y, r, Math.atan2(lightY, lightX) - 1.3, Math.atan2(lightY, lightX) + 1.3); ctx.stroke();
    ctx.restore();
  }

  function make(w, h, variant) {
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    var ctx = c.getContext('2d');
    var R = rnd(1234 + variant * 777);

    // 우주 바탕
    var g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#0a1430'); g.addColorStop(0.55, '#13275a'); g.addColorStop(1, '#0a1430');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);

    // 성운
    var neb = [['rgba(80,120,230,0.32)', 0.3, 0.35], ['rgba(160,80,200,0.22)', 0.75, 0.2], ['rgba(60,170,240,0.2)', 0.55, 0.7]];
    neb.forEach(function (n) {
      var nx = w * (n[1] + (R() - 0.5) * 0.2), ny = h * (n[2] + (R() - 0.5) * 0.2), nr = w * (0.5 + R() * 0.4);
      var ng = ctx.createRadialGradient(nx, ny, 0, nx, ny, nr);
      ng.addColorStop(0, n[0]); ng.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = ng; ctx.fillRect(0, 0, w, h);
    });

    // 별
    for (var i = 0; i < 900; i++) {
      var sx = R() * w, sy = R() * h, sr = R() < 0.92 ? R() * 1.1 + 0.2 : R() * 1.8 + 0.8;
      ctx.globalAlpha = 0.35 + R() * 0.65;
      ctx.fillStyle = R() < 0.1 ? '#ffd6c8' : (R() < 0.2 ? '#cfe3ff' : '#ffffff');
      ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;

    if (variant == 0) {
      // 지구(왼쪽 위 크게) + 붉은 행성(오른쪽)
      planet(ctx, w * 0.12, h * 0.1, w * 0.62, '#7fc4ff', '#0b2a66', 'rgba(120,200,255,0.55)', 0.55, 0.45, R, 40);
      planet(ctx, w * 1.02, h * 0.36, w * 0.24, '#ff9a6b', '#5a1408', 'rgba(255,140,100,0.45)', -0.5, 0.2, R, 18);
    } else if (variant == 1) {
      // 붉은 행성 크게(아래) + 작은 지구
      planet(ctx, w * 0.5, h * 1.02, w * 0.75, '#ff8d5c', '#3d0c05', 'rgba(255,120,80,0.5)', 0.1, -0.7, R, 30);
      planet(ctx, w * 0.82, h * 0.14, w * 0.12, '#8fd0ff', '#0b2a66', 'rgba(120,200,255,0.5)', -0.4, 0.4, R, 10);
    } else {
      // 지구 수평선(아래)
      planet(ctx, w * 0.5, h * 1.35, w * 1.05, '#6fb8ff', '#06204f', 'rgba(110,190,255,0.6)', 0, -0.9, R, 50);
    }

    // 콜로니 링 (얇게 빛나는 곡선)
    ctx.save();
    ctx.strokeStyle = 'rgba(200,230,255,0.75)'; ctx.lineWidth = 3;
    ctx.shadowColor = 'rgba(120,200,255,0.9)'; ctx.shadowBlur = 14;
    ctx.beginPath(); ctx.ellipse(w * 0.55, h * 0.42, w * 0.95, h * 0.55, -0.35, Math.PI * 0.9, Math.PI * 1.55); ctx.stroke();
    ctx.globalAlpha = 0.45; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.ellipse(w * 0.55, h * 0.42, w * 0.88, h * 0.5, -0.35, Math.PI * 0.95, Math.PI * 1.5); ctx.stroke();
    ctx.restore();

    // 가장자리 어둡게
    var v = ctx.createRadialGradient(w / 2, h * 0.4, Math.min(w, h) * 0.3, w / 2, h * 0.45, Math.max(w, h) * 0.8);
    v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.25)');
    ctx.fillStyle = v; ctx.fillRect(0, 0, w, h);
    return c;
  }

  return { make: make };
})();
