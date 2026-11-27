// ===== 메인/종료 화면 배경: 다가오는 별 + 시작할 때 워프 효과 =====
window.GDStars = (function () {
  var canvas, ctx, stars = [], w = 0, h = 0, dpr = 1;
  var speed = 0.6, targetSpeed = 0.6, running = false;
  var COUNT = 160;

  function resize() {
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    w = canvas.clientWidth; h = canvas.clientHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function spawn(s, far) {
    s.x = (Math.random() - 0.5) * w * 1.6;
    s.y = (Math.random() - 0.5) * h * 1.6;
    s.z = far ? w : Math.random() * w;
    s.pz = s.z;
    s.hue = Math.random() < 0.15 ? 'rgba(255,90,110,' : 'rgba(190,230,255,';
  }

  function frame() {
    if (!running) return;
    speed += (targetSpeed - speed) * 0.06;
    ctx.clearRect(0, 0, w, h);
    var cx = w / 2, cy = h * 0.42;
    for (var i = 0; i < stars.length; i++) {
      var s = stars[i];
      s.pz = s.z;
      s.z -= speed * 6;
      if (s.z < 1) { spawn(s, true); continue; }
      var k = w / 2;
      var x = cx + s.x / s.z * k, y = cy + s.y / s.z * k;
      var px = cx + s.x / s.pz * k, py = cy + s.y / s.pz * k;
      if (x < -50 || x > w + 50 || y < -50 || y > h + 50) { spawn(s, true); continue; }
      var a = Math.min(1, (1 - s.z / w) * 1.4);
      ctx.strokeStyle = s.hue + a + ')';
      ctx.lineWidth = Math.max(0.6, (1 - s.z / w) * 2.4);
      ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(x, y); ctx.stroke();
    }
    requestAnimationFrame(frame);
  }

  return {
    start: function (el) {
      canvas = el; ctx = canvas.getContext('2d');
      resize();
      window.addEventListener('resize', resize);
      for (var i = 0; i < COUNT; i++) { var s = {}; spawn(s, false); stars.push(s); }
      var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      if (reduce) { speed = targetSpeed = 0.05; }
      running = true;
      requestAnimationFrame(frame);
    },
    warp: function () { targetSpeed = 14; }
  };
})();
