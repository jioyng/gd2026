// ===== 건닷지 2027 : 멀티 플레이 게임 동기화 (net.js 다음에 불러옴) =====
// 방식: 호스트(P1)가 게임 전체(적·보스·적 탄·아이템·점수·스테이지)를 계산하고 상태를 1초에 10번 보냄.
//       게스트(P2)는 같은 게임 코드를 돌리면서(받은 상태 사이를 스스로 이어 감) 상태가 오면 그대로 덮어씀.
//       각자 자기 기체는 자기 기기에서 바로 움직이고(조작 지연 없음), 위치·체력만 서로 알려 줌.
//       게스트가 적에게 준 피해·주운 아이템은 호스트에 알려서 호스트가 판정.
(function () {
  if (!window.GDNet || !GDNet.active) return;
  var HOST = GDNet.isHost, SNAP_MS = 100, ME_MS = 50, recentPicks = [];
  //(호스트·게스트 똑같이) 게임 속도(초당 프레임)를 고정: 혼자 할 때는 45~59 중 무작위라, 같은 기체라도 기기마다 이동·발사·충전 속도가 달랐음
  try { ini_gameFrame = 52; gameFrame = 52; } catch (e) {}

  // ---------- 상태 인코딩 (함수·그림·적 참조를 이름/번호로) ----------
  var SKIP = { enemy_array: 1, create_enemy: 1 };
  var imgNames = null, imgCache = {}, eIdx = null;
  function buildImgNames() {
    imgNames = new Map();
    for (var k in window) { try { var v = window[k]; if (v instanceof HTMLImageElement && !imgNames.has(v)) imgNames.set(v, k); } catch (e) {} }
  }
  function isEnemy(v) { return eIdx && eIdx.has(v); }
  function enc(v, d, top) {
    if (v === null) return null;
    var t = typeof v;
    if (t === 'undefined') return undefined;
    if (t === 'number') return isFinite(v) ? (v % 1 === 0 ? v : Math.round(v * 100) / 100) : 0;
    if (t === 'string' || t === 'boolean') return v;
    if (t === 'function') { var n = v.name; return (n && window[n] === v) ? { $f: n } : undefined; }
    if (t !== 'object') return undefined;
    if (v instanceof HTMLImageElement) { if (!imgNames) buildImgNames(); var nm = imgNames.get(v); return nm ? { $i: nm } : (v.src ? { $s: v.src } : undefined); }
    if (typeof Node !== 'undefined' && v instanceof Node) return undefined;   //캔버스·DOM 은 보내지 않음(게스트 것 그대로)
    if (d > 7) return undefined;
    if (!top && isEnemy(v)) return { $e: eIdx.get(v) };
    if (Array.isArray(v)) { var a = new Array(v.length); for (var i = 0; i < v.length; i++) { var x = enc(v[i], d + 1); a[i] = x === undefined ? null : x; } return a; }
    var p = Object.getPrototypeOf(v);
    if (p !== Object.prototype && p !== null && !(window.enemy_init && v instanceof enemy_init)) return undefined;   //소리 객체 등은 제외
    var o = {};
    for (var k in v) { if (!Object.prototype.hasOwnProperty.call(v, k) || SKIP[k]) continue; var y = enc(v[k], d + 1); if (y !== undefined) o[k] = y; }
    return o;
  }
  function isMarker(s) { return s && typeof s === 'object' && !Array.isArray(s) && (s.$f || s.$i || s.$s || s.$e !== undefined); }
  function dec(s) {
    if (s === null || typeof s !== 'object') return s;
    if (Array.isArray(s)) return s.map(dec);
    if (s.$f) return window[s.$f];
    if (s.$i) return window[s.$i];
    if (s.$s) { var im = imgCache[s.$s]; if (!im) { im = imgCache[s.$s] = new Image(); im.src = s.$s; } return im; }
    if (s.$e !== undefined) return enemy_array[s.$e] || null;
    var o = {}; for (var k in s) o[k] = dec(s[k]); return o;
  }
  function keep(v) { return typeof v === 'function' || (typeof Node !== 'undefined' && v instanceof Node); }
  //받은 상태를 기존 객체에 덮어씀 (게스트가 만든 캔버스 그림·함수는 유지)
  function apply(t, s, d) {
    for (var k in s) {
      var sv = s[k], tv = t[k];
      if (sv && typeof sv === 'object' && !Array.isArray(sv) && !isMarker(sv) && tv && typeof tv === 'object' && !Array.isArray(tv) && !(tv instanceof HTMLImageElement) && !isEnemy(tv) && d < 7) apply(tv, sv, d + 1);
      else t[k] = dec(sv);
    }
    for (var k2 in t) { if (!(k2 in s) && !SKIP[k2] && Object.prototype.hasOwnProperty.call(t, k2) && !keep(t[k2])) delete t[k2]; }
    return t;
  }
  function stageHandle() { return gdStage === 3 ? window.__gdS3 : gdStage === 4 ? window.__gdS5 : gdStage === 5 ? window.__gdS4 : gdStage === 6 ? window.__gdS6 : gdStage >= 7 ? (window['__gdS' + gdStage] || null) : null; }

  // ---------- 큰 연출(보스 폭발 빛줄기·내파, 최종 폭발, 빔 레인 등) 상태: 게스트에서 호스트에 없는 것이 남아 있으면 지움 ----------
  //보스 폭발 연출은 "정확히 몇 번째 프레임"에 켜고 끄는데, 게스트는 0.1초마다 호스트 값으로 덮여 그 프레임을 건너뛸 수 있음 -> 빛줄기·잔상이 안 꺼지고 계속 남던 문제
  function kitS3() { return window.GDS3Kit && GDS3Kit.S3; }
  function fxState(st) {
    var S = kitS3();
    return { r: !!(S && S.rays), i: !!(S && S.implode), tn: S ? +S.tint || 0 : 0, fb: !!window.gdFinalBlast,
             ln: (typeof fbLanes !== 'undefined' && fbLanes && fbLanes.length) ? 1 : 0, bl: (typeof fbBlades !== 'undefined' && fbBlades && fbBlades.length) ? 1 : 0,
             db: (typeof droneBeams !== 'undefined' && droneBeams && droneBeams.length) ? 1 : 0, w: !!(st && st.win) };
  }
  var fxMiss = {};
  function fxReconcile(f) {
    if (!f) return;
    var S = kitS3(), mine = fxState(stageHandle() && stageHandle().state ? stageHandle().state() : null);
    function chk(k, clear) { if (mine[k] && !f[k]) { fxMiss[k] = (fxMiss[k] || 0) + 1; if (fxMiss[k] >= 2) { try { clear(); } catch (e) {} fxMiss[k] = 0; } } else fxMiss[k] = 0; }
    chk('r', function () { S.rays = null; });
    chk('i', function () { S.implode = null; });
    chk('fb', function () { gdFinalBlast = null; });
    chk('ln', function () { fbLanes = null; });
    chk('bl', function () { fbBlades = []; });
    chk('db', function () { droneBeams = []; });
    chk('w', function () { var h = stageHandle(); if (h && h.clearWin) h.clearWin(); });
    if (S) S.tint = f.tn;   //붉게 물드는 화면 색도 같게
  }

  // ---------- 호스트: 상태 보내기 ----------
  //(최적화) 유도 미사일 꼬리 연기 입자는 보내지 않음 - 미사일마다 수십 개라 미사일이 많을 때 0.1초마다 수십 KB가 되어 멀티가 느려졌음. 게스트가 자기 화면에서 직접 만듦
  function noSmoke(a) { if (a) for (var i = 0; i < a.length; i++) if (a[i] && a[i].smoke) delete a[i].smoke; return a; }
  function snapshot() {
    eIdx = new Map(); for (var i = 0; i < enemy_array.length; i++) if (enemy_array[i]) eIdx.set(enemy_array[i], i);
    var h = stageHandle(), st = h && h.state ? h.state() : null;
    var s = {
      g: { gt: gameTime, st: gdStage, sc: gameScore, ec: enemy_cnt, b1: enemy_boss_01_status, b2: enemy_boss_02_status, fin: gdFinalStage, fa: foeShipAt, wd: enc(warshipDone, 0), vic: !!gdVictory, hs: status,
           cs: CAM_SHOTS.indexOf(camShot), cu: camShotUntil, bg: (window.GDCity && GDCity.bgGet) ? GDCity.bgGet() : null },   //카메라 장면·배경 진행도 같게
      ea: enemy_array.map(function (e) { return e ? ((e.enemyy == null && !e.gdRect) ? { $x: 1 } : enc(e, 0, true)) : null; }),   //(최적화) 이미 없어진 적은 통째로 보내지 않고 '없음' 표시만
      eb: noSmoke(enc(eBullets, 0)), el: enc(eLasers, 0), cp: enc(capsules, 0),
      fs: enc(foeShip, 0), fb: enc(finalBoss, 0), ws: enc(warship, 0),
      sm: st ? enc(st.mid, 0) : null, sb: st ? enc(st.boss, 0) : null,
      fx: fxState(st)   //(잔상 정리용) 지금 호스트 화면에 남아 있는 큰 연출들
    };
    eIdx = null;
    return JSON.stringify(s);
  }

  // ---------- 게스트: 상태 받기 ----------
  var lastSnap = null;
  //(게스트) 다음 스테이지는 호스트를 따라서만 넘어감: 내 화면의 승리 연출이 끝날 때 따로 넘어가면 한 단계 더 가 버림(1 -> 3)
  var nextOk = false;
  if (!HOST) { var baseNext = gdNextStage; gdNextStage = function () { if (GDNet.connected && !nextOk) return; return baseNext.apply(this, arguments); }; }
  function applySnap(j) {
    var s = JSON.parse(j), g = s.g;
    if (status != 2) { lastSnap = s; return; }
    //스테이지가 넘어갔으면 같이 넘어감
    var guard = 0; nextOk = true; while (gdStage < g.st && guard++ < 5) { try { gdNextStage(); } catch (e) { gdStage = g.st; } } nextOk = false;
    if (Math.abs(gameTime - g.gt) > 20) gameTime = g.gt;   //시간이 많이 어긋났을 때만 맞춤 (작은 차이는 그대로 둬야 검·대시 타이머가 안 꼬임)
    gameScore = g.sc; enemy_cnt = g.ec; enemy_boss_01_status = g.b1; enemy_boss_02_status = g.b2; gdFinalStage = g.fin; foeShipAt = g.fa;
    if (g.wd) warshipDone = dec(g.wd);
    //카메라 장면(앵글)과 배경 진행 거리를 호스트와 같게
    if (g.cs >= 0 && CAM_SHOTS[g.cs]) { camShot = CAM_SHOTS[g.cs]; camShotUntil = g.cu; }
    if (g.bg && window.GDCity && GDCity.bgSet) { try { GDCity.bgSet(g.bg); } catch (e) {} }
    //적: 칸 수를 호스트와 같게, 각 칸은 덮어씀 (새 칸은 빈 객체로 만들어 채움)
    enemy_array.length = s.ea.length;
    for (var i = 0; i < s.ea.length; i++) {
      var se = s.ea[i];
      if (!se) { enemy_array[i] = enemy_array[i] && enemy_array[i].enemy_index === i ? enemy_array[i] : enemy_array[i]; continue; }
      var e = enemy_array[i];
      if (!e || typeof e !== 'object') { e = enemy_array[i] = {}; }
      e.enemy_array = enemy_array; e.create_enemy = create_enemy;
    }
    eIdx = new Map(); for (var i2 = 0; i2 < enemy_array.length; i2++) if (enemy_array[i2]) eIdx.set(enemy_array[i2], i2);
    for (var i3 = 0; i3 < s.ea.length; i3++) { var s3 = s.ea[i3]; if (!s3) continue; if (s3.$x) { var e3 = enemy_array[i3]; if (e3) { e3.enemyy = null; e3.gdRect = null; } continue; } apply(enemy_array[i3], s3, 0); }
    var oldB = eBullets; eBullets = dec(s.eb) || [];
    for (var bi = 0; bi < eBullets.length; bi++) { var nb = eBullets[bi], ob = oldB && oldB[bi]; if (nb && !nb.smoke) nb.smoke = (ob && ob.smoke && ob.kind === nb.kind) ? ob.smoke : []; }   //꼬리 연기는 내 것을 이어서 씀
    eLasers = dec(s.el) || []; capsules = dec(s.cp) || [];
    //(게스트) 방금 주운 캡슐이 호스트에서 아직 안 지워진 상태로 다시 오면 무시 -> 한 개를 두세 번 먹어 게이지가 더 오르던 문제
    if (!HOST && recentPicks.length) { var nowP = performance.now(); recentPicks = recentPicks.filter(function (r) { return nowP - r.at < 1500; }); capsules = capsules.filter(function (q) { return !recentPicks.some(function (r) { return r.ty === q.type && Math.hypot(r.x - q.x, r.y - q.y) < 260; }); }); }
    foeShip = s.fs ? apply(foeShip && typeof foeShip === 'object' ? foeShip : {}, s.fs, 0) : null;
    warship = s.ws ? apply(warship && typeof warship === 'object' ? warship : {}, s.ws, 0) : null;
    finalBoss = s.fb ? apply(finalBoss && typeof finalBoss === 'object' ? finalBoss : {}, s.fb, 0) : null;
    var h = stageHandle();
    if (h && h.set && h.state) {
      var cur = h.state(), md0 = cur.mid && cur.mid.dying, bd0 = cur.boss && cur.boss.dying;
      //내 화면에서 이미 다 터져 사라진 보스가 (호스트가 조금 늦어) 쓰러지는 중으로 다시 오면 되살리지 않음 -> 폭발이 두 번 나던 문제
      var nm = s.sm && !(!cur.mid && s.sm.dying) ? apply(cur.mid || {}, s.sm, 0) : null, nb = s.sb && !(!cur.boss && s.sb.dying) ? apply(cur.boss || {}, s.sb, 0) : null;
      //쓰러지는 연출 단계(dying)는 뒤로 되돌리지 않음: 되돌리거나 건너뛰면 "몇 번째 프레임"에 일어나는 폭발이 두 번 터지거나 안 터지고, 빛줄기가 안 꺼짐
      if (nm && md0 && nm.dying && nm.dying < md0) nm.dying = md0;
      if (nb && bd0 && nb.dying && nb.dying < bd0) nb.dying = bd0;
      h.set(nm, nb);
    }
    eIdx = null;
    fxReconcile(s.fx);
    if (g.vic && !gdVictory && typeof gdVictoryStart === 'function') { try { gdVictoryStart(); } catch (e) {} }
  }

  // ---------- 상대 기체 (아군) ----------
  var ally = null, lastDashAt = -99, slashQ = [];
  //내가 벤 것을 상대에게 알림 (상대 화면에 같은 베기 효과)
  var baseSlash = gdSlash;
  gdSlash = function () { var before = lastSlash, r = baseSlash.apply(this, arguments); if (lastSlash !== before) { var sl = slashes[slashes.length - 1]; if (sl && !sl.wave) slashQ.push([sl.dir, Math.round(sl.R), sl.cross ? 1 : 0]); } return r; };
  function allyMecha() { return GDNet.other == 2 ? 2 : 1; }
  function meState() {
    return { t: 'p', x: Math.round(playerX), y: Math.round(playerY), w: Math.round(playerWidth), h: Math.round(playerHeight), l: player_life, m: ini_player_life, c: player_cnt,
             sl: (gameTime - lastSlash) < 10 ? 1 : 0, ds: (dash && (lastDashAt = gameTime), gameTime - lastDashAt < 12) ? 1 : 0, dead: (status != 2 || ghost || playerImage == explosionImage01 || playerImage == noneImage) ? 1 : 0, o: (ghost || (status == 4 && parseInt(player_cnt) <= 0)) ? 1 : 0, sh: myShots(), pi: myPose(), ln: Math.round(playerLean * 100) / 100, sk: skill, wb: wayBefore, mv: (pmovex || pmovey) ? 1 : 0, iv: (gameTime < playerInvulUntil && playerInvulUntil - gameTime < 1000) ? 1 : 0, sq: slashQ.splice(0) };
  }
  //내 총알·무기 위치 (상대 화면에 보이게만, 피해는 각자 판정한 것을 호스트가 반영)
  function R(v) { return Math.round(v); }
  function myShots() {
    var o = {}, a;
    try {
      if (gunShots.length) o.g = gunShots.slice(-30).map(function (s) { return [R(s.x), R(s.y), Math.round(s.vx * 10) / 10, Math.round(s.vy * 10) / 10]; });
      if (railShots.length) o.r = railShots.map(function (s) { return [R(s.x), R(s.y), R(s.sx), R(s.sy)]; });
      a = droneBeams.filter(function (s) { return s.t >= 0; }); if (a.length) o.d = a.map(function (s) { return [R(s.x1), R(s.y1)]; });
      if (bombs.length) o.b = bombs.map(function (s) { return [R(s.x), R(s.y)]; });
      if (blasts.length) o.x = blasts.map(function (s) { return [R(s.x), R(s.y), R(s.R), s.t]; });
      a = ionShots.filter(function (s) { return s.t > 18 && s.tx != null; }); if (a.length) o.i = a.map(function (s) { return [R(s.tx), R(s.ty)]; });
      if (pMissiles.length) o.m = pMissiles.map(function (s) { return [R(s.x), R(s.y)]; });
    } catch (e) {}
    return o;
  }
  function drawAllyShots() {
    var s = ally && ally.sh; if (!s || ally.dead) return;
    var c = Context, k = Math.min(4, (performance.now() - (ally.at || 0)) / 16.7);   //받은 뒤 지난 프레임 수만큼 앞으로
    var w = ally.w || playerWidth, h = ally.h || playerHeight, ox = (ally.dx || 0) + w / 2, oy = (ally.dy || 0) + h * 0.3;
    function spr(rgb, x, y, r) { c.drawImage(bulletSprite(rgb), x - r, y - r, r * 2, r * 2); }
    c.save(); c.globalCompositeOperation = 'lighter';
    (s.g || []).forEach(function (p) { var x = p[0] + p[2] * k, y = p[1] + p[3] * k; spr('255,220,120', x, y, 7); c.strokeStyle = 'rgba(255,220,140,.7)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y); c.lineTo(x - p[2] * 2, y - p[3] * 2); c.stroke(); });
    (s.r || []).forEach(function (p) { c.strokeStyle = 'rgba(150,220,255,.8)'; c.lineWidth = 4; c.beginPath(); c.moveTo(p[2], p[3]); c.lineTo(p[0], p[1]); c.stroke(); spr('150,220,255', p[0], p[1], 12); });
    (s.d || []).forEach(function (p) { c.strokeStyle = 'rgba(120,255,150,.75)'; c.lineWidth = 4; c.beginPath(); c.moveTo(ox, oy); c.lineTo(p[0], p[1]); c.stroke(); spr('120,255,150', p[0], p[1], 14); });
    (s.b || []).forEach(function (p) { spr('255,150,60', p[0], p[1], 14); });
    (s.x || []).forEach(function (p) { var r = p[2] * Math.min(1, (p[3] + 2) / 10); c.globalAlpha = Math.max(0, 1 - p[3] / 30); spr('255,140,50', p[0], p[1], r); c.globalAlpha = 1; });
    (s.i || []).forEach(function (p) { c.strokeStyle = 'rgba(170,150,255,.55)'; c.lineWidth = 22; c.beginPath(); c.moveTo(ox, oy); c.lineTo(p[0], p[1]); c.stroke(); c.strokeStyle = 'rgba(240,235,255,.9)'; c.lineWidth = 7; c.stroke(); });
    (s.m || []).forEach(function (p) { spr('255,200,120', p[0], p[1], 9); });
    c.restore();
  }
  //상대 기체 그림 묶음 (자세별 그림). 같은 기체면 내 그림을 그대로 씀
  var POSES = { player: '', player_90: '_90', player_135: '_135', player_180: '_180', player_270: '_270', player_360: '_360', player_45: '_45', player_shield: '_shield' };
  var allySet = null;
  function allyImages() {
    if (allySet) return allySet;
    allySet = {};
    var same = allyMecha() == (mNum == 2 ? 2 : 1);
    for (var n in POSES) { if (same) allySet[n] = window[n]; else { var im = new Image(); im.src = './img/v2/p' + allyMecha() + POSES[n] + '.png'; allySet[n] = im; } }
    return allySet;
  }
  function myPose() { for (var n in POSES) if (window[n] === playerImage) return n; return 'player'; }
  //상대 기체를 내 기체 그리는 함수로 그림: 잠깐 내 값들을 상대 값으로 바꿔 그리고 되돌림
  var SWAP = ['playerX', 'playerY', 'playerWidth', 'playerHeight', 'playerImage', 'playerLean', 'FEM', 'skill', 'player_life', 'ini_player_life', 'wayBefore', 'pmovex', 'pmovey', 'joy'].concat(Object.keys(POSES));
  function withAlly(vals, fn) {
    var keepV = {}; SWAP.forEach(function (k) { keepV[k] = window[k]; });
    try { for (var k in vals) window[k] = vals[k]; fn(); } catch (e) {} finally { SWAP.forEach(function (k) { window[k] = keepV[k]; }); }
  }
  var allySlashes = [];
  function drawAllySlashes(cx, cy, fem) {
    var c = Context;
    var col = fem ? { out: '255,30,90', mid: '255,90,150', tip: '255,190,215', cross: '255,220,230' } : { out: '150,90,255', mid: '120,225,255', tip: '190,240,255', cross: '220,240,255' };
    for (var s = allySlashes.length - 1; s >= 0; s--) {
      var sl = allySlashes[s]; sl.t++; var p = sl.t / 16; if (p >= 1) { allySlashes.splice(s, 1); continue; }
      c.save(); c.globalCompositeOperation = 'lighter'; c.lineCap = 'round';
      var start = sl.dir > 0 ? -2.4 : Math.PI + 2.4, sweep = sl.dir > 0 ? 3.2 : -3.2;
      var head = start + sweep * (1 - Math.pow(1 - Math.min(1, p * 1.7), 3));
      var bx0 = cx + Math.cos(head) * sl.R * 0.2, by0 = cy + Math.sin(head) * sl.R * 0.2, bx1 = cx + Math.cos(head) * sl.R * 1.08, by1 = cy + Math.sin(head) * sl.R * 1.08;
      [[16, 'rgba(' + col.out + ',' + (0.45 * (1 - p)) + ')'], [7, 'rgba(' + col.mid + ',' + (0.95 * (1 - p)) + ')'], [2.5, 'rgba(255,255,255,' + (1 - p) + ')']].forEach(function (st) { c.strokeStyle = st[1]; c.lineWidth = st[0]; c.beginPath(); c.moveTo(bx0, by0); c.lineTo(bx1, by1); c.stroke(); });
      if (p < 0.6) { var tg = 50 * (1 - p); c.drawImage(bulletSprite(col.tip), bx1 - tg / 2, by1 - tg / 2, tg, tg); }
      for (var gi = 0; gi < 4; gi++) {
        var gh = head - sweep * 0.12 * gi, fade = (1 - p) * (1 - gi * 0.22);
        [[46, 'rgba(' + col.out + ',' + (0.35 * fade) + ')'], [22, 'rgba(' + col.mid + ',' + (0.85 * fade) + ')'], [7, 'rgba(255,255,255,' + fade + ')']].forEach(function (st) {
          c.strokeStyle = st[1]; c.lineWidth = st[0] * (1 - gi * 0.15); c.beginPath();
          if (sl.dir > 0) c.arc(cx, cy, sl.R, Math.max(start, gh - 1.1), gh); else c.arc(cx, cy, sl.R, gh, Math.min(start, gh + 1.1));
          c.stroke();
        });
      }
      if (sl.cross && p > 0.3) { var cp = (p - 0.3) / 0.7; c.strokeStyle = 'rgba(' + col.cross + ',' + (0.9 * (1 - cp)) + ')'; c.lineWidth = 12 * (1 - cp) + 2; c.beginPath(); c.arc(cx, cy, sl.R * 0.85, sl.dir > 0 ? 1.4 - cp * 2.4 : Math.PI - 1.4 + cp * 2.4 - 0.9, sl.dir > 0 ? 1.4 - cp * 2.4 + 0.9 : Math.PI - 1.4 + cp * 2.4); c.stroke(); }
      c.restore();
    }
  }
  function drawAlly() {
    if (!ally || !GDNet.connected) return;
    if (ally.dead) {   //파괴 중이면 안 보임, 목숨을 다 써서 대기(관전) 중이면 시작 자리에 아주 흐린 대기 잔상만
      ally.trail = []; ally.dx = ally.dy = null; allySlashes.length = 0;
      if (ally.o && status == 2) { var gs = allyImages(), gi = gs.player; Context.save(); Context.globalAlpha = 0.16 + 0.06 * Math.sin(gameTime * 0.08); try { Context.drawImage(gi, ally.x, ally.y, ally.w || playerWidth, ally.h || playerHeight); } catch (e) {} Context.restore(); }
      return;
    }
    var a = ally, f = a.ds ? 0.6 : 0.35;   //회피(대시) 중에는 더 빠르게 따라감
    var pvx = a.dx == null ? 0 : a.dx;
    a.dx = a.dx == null ? a.x : a.dx + (a.x - a.dx) * f; a.dy = a.dy == null ? a.y : a.dy + (a.y - a.dy) * f;   //부드럽게 따라감
    var c = Context, x = a.dx, y = a.dy, w = a.w || playerWidth, h = a.h || playerHeight, fem = allyMecha() == 2, glow = fem ? '255,110,190' : '120,210,255';
    var set = allyImages(), img = set[a.pi] || set.player;
    a.lean = (a.lean || 0) + ((a.ln || 0) - (a.lean || 0)) * 0.3;
    //움직임 잔상 + 회피 잔상
    var tr = a.trail || (a.trail = []);
    if (!a.dead && (a.ds || (Math.abs(x - pvx) > 4 && gameTime % 2 == 0))) tr.push({ img: img, x: x, y: y, r: a.lean, a: a.ds ? 0.5 : 0.3 });
    if (tr.length > 12) tr.shift();
    for (var ti = tr.length - 1; ti >= 0; ti--) {
      var g = tr[ti]; g.a -= 0.045; if (g.a <= 0) { tr.splice(ti, 1); continue; }
      var gx = g.x + w / 2, gy = g.y + h * 0.55;
      c.save(); c.globalAlpha = g.a; c.translate(gx, gy); c.rotate(g.r); c.translate(-gx, -gy); drawGlowImage(g.img, glow, 16, g.x, g.y, w, h); c.restore();
    }
    if (a.dead) {
      c.save(); c.globalAlpha = 0.3; try { c.drawImage(img, x, y, w, h); } catch (e) {} c.restore();
    } else {
      var vals = { playerX: x, playerY: y, playerWidth: w, playerHeight: h, playerImage: img, playerLean: a.lean, FEM: fem, skill: a.sk || 0, player_life: a.l, ini_player_life: a.m,
                   wayBefore: a.wb || null, pmovex: a.mv ? 1 : 0, pmovey: 0, joy: { dir: null } };
      for (var n in POSES) vals[n] = set[n];
      withAlly(vals, function () {
        var lcx = x + w / 2, lcy = y + h * 0.55;
        c.save(); c.translate(lcx, lcy); c.rotate(a.lean); c.translate(-lcx, -lcy);
        c.save(); if (a.iv && Math.floor(gameTime / 4) % 2 == 0) c.globalAlpha = 0.3;
        drawFemDetails(x, y, w, h, false);
        drawGlowImage(img, glow, 16, x, y, w, h);
        c.restore();
        drawThrusters(x, y, w, h);
        drawFemDetails(x, y, w, h, true);
        drawWeaponGear(x, y, w, h);
        drawDamageFx(x, y, w, h);
        c.restore();
      });
    }
    drawAllySlashes(x + w / 2, y + h / 2, fem);
    c.save();
    var tag = HOST ? 'P2' : 'P1', col = fem ? '#ff8ac0' : '#8fd8ff';
    c.font = 'bold 16px Arial'; c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = 'rgba(0,0,0,.8)'; c.fillStyle = col;
    c.strokeText(tag, x + w / 2, y - 26); c.fillText(tag, x + w / 2, y - 26);
    //체력 게이지: 내 기체와 똑같이 (흰색 ■□ 칸, 기체 왼쪽 위)
    var lf = Math.max(0, a.l || 0), mx = a.m || 5, shown = Math.min(lf, mx), bar = '';
    for (var bi = 1; bi <= mx; bi++) bar += bi <= shown ? '■' : '□';
    if (lf > mx) bar += '+' + (lf - mx);
    if (!a.dead) { c.font = '10px Arial'; c.textAlign = 'start'; c.fillStyle = HOST ? '#ffa030' : 'white'; c.fillText(bar, x, y - 10); }   //상대가 게스트면 주황색
    c.restore();
  }
  var wasConnected = false;
  //내 화면 위쪽에 상대 상태 한 줄
  function drawAllyHud() {
    if (!GDNet.connected) {   //상대가 나감: 혼자 하기로 이어서 (1인 난이도)
      if (wasConnected && status == 2) {   //호스트: 방은 그대로 열려 있음(새 게스트가 들어올 수 있음) / 게스트: 방이 사라져 혼자 하기
        var c0 = Context; c0.save(); c0.font = 'bold 19px Arial'; c0.textAlign = 'right';
        c0.fillStyle = HOST ? 'rgba(160,220,255,.95)' : 'rgba(200,210,225,.9)';
        c0.fillText(HOST ? 'MULTI HOST (P1) : ' + GDNet.code + ' · 혼자' : 'SINGLE', theCanvas.clientWidth - 16, 138); c0.restore();
      }
      return;
    }
    wasConnected = true;
    var c = Context; c.save(); c.font = 'bold 22px Arial'; c.textAlign = 'left'; c.fillStyle = 'rgba(200,230,255,.9)';
    var t = (HOST ? 'P2' : 'P1') + ' 체력 ' + (ally ? ally.l : '-') + ' · ' + GDNet.ping + 'ms';
    c.fillText(t, 12, 192);
    //우측 상단 GUN 게이지 아래: MULTI : 방 번호
    if (GDNet.code) { c.font = 'bold 19px Arial'; c.textAlign = 'right'; c.fillStyle = HOST ? 'rgba(160,220,255,.95)' : 'rgba(255,170,70,.95)'; c.fillText('MULTI ' + (HOST ? 'HOST (P1)' : 'GUEST (P2)') + ' : ' + GDNet.code, theCanvas.clientWidth - 16, 138); }   //내가 호스트인지 게스트인지 (게스트는 체력 게이지처럼 주황)
    c.restore();
  }

  // ---------- 게스트: 내가 준 피해 / 주운 아이템을 호스트에 알림 ----------
  var dmgQ = [];
  if (!HOST) {
    var baseDmg = damageEnemy;
    damageEnemy = function (e, dmg) {
      if (GDNet.connected && e && typeof dmg === 'number') {
        var i = enemy_array.indexOf(e);
        var gMul = (typeof mechaAttackMul === 'function') ? mechaAttackMul() : 1, hMul = (GDNet.other == 2 ? 1 : 1.5) * (window.PLAYER_DMG_MUL || 1);
        if (i >= 0) dmgQ.push([i, Math.round(dmg * gMul / hMul * 100) / 100]);
      }
      return baseDmg.apply(this, arguments);
    };
    //아이템을 주우면(목록에서 사라지면) 호스트에 알림
    var baseCap = capsuleUpdate;
    var soloCap = false;
    capsuleUpdate = function () {
      if (!GDNet.connected) {   //(상대가 나감) 혼자 하기: 아이템도 다시 스스로 만듦
        if (!soloCap) { soloCap = true; nextCapsule = gameTime + 400; nextWeaponItem = gameTime + 700; window.__gdLuckyAt = gameTime + 900; nextHealItem = gameTime + 600; }
        return baseCap.apply(this, arguments);
      }
      //게스트는 아이템을 스스로 만들지 않음 (호스트 것만)
      nextCapsule = gameTime + 999999; nextWeaponItem = gameTime + 2999; window.__gdLuckyAt = gameTime + 2999; nextHealItem = gameTime + 999999;
      var before = capsules.slice();
      var r = baseCap.apply(this, arguments);
      before.forEach(function (q) { if (capsules.indexOf(q) < 0 && q.t > 5) { GDNet.send({ t: 'pick', ty: q.type, x: Math.round(q.x), y: Math.round(q.y) }); recentPicks.push({ ty: q.type, x: q.x, y: q.y, at: performance.now() }); } });
      return r;
    };
  }

  // ---------- 호스트: 게스트 피해·아이템 반영 ----------
  if (HOST) {
    GDNet.on('d', function (m) {
      if (status != 2) return;
      (m.q || []).forEach(function (p) { var e = enemy_array[p[0]]; if (e && e.enemyy != null) { try { damageEnemy(e, p[1]); } catch (err) {} } });
    });
    GDNet.on('pick', function (m) {
      var best = -1, bd = 1e9;
      for (var i = 0; i < capsules.length; i++) { var q = capsules[i]; if (q.type !== m.ty) continue; var d = Math.hypot(q.x - m.x, q.y - m.y); if (d < bd) { bd = d; best = i; } }
      if (best >= 0 && bd < 260) capsules.splice(best, 1);
    });
  } else {
    GDNet.on('s', function (m) { try { applySnap(m.j); } catch (e) { console.error('snap', e); } });
  }
  GDNet.on('p', function (m) { if (!ally) ally = {}; ally.sh = null; for (var k in m) ally[k] = m[k]; ally.at = performance.now(); (m.sq || []).forEach(function (q) { allySlashes.push({ dir: q[0], R: q[1], cross: q[2], t: 0 }); }); });
  GDNet.on('lost', function () { ally = null; });
  GDNet.on('join', function () { ally = null; allySet = null; allySlashes.length = 0; });   //(게임 중 합류) 새 상대: 기체 그림 등을 새로

  // ---------- 목숨을 다 잃었을 때: 상대가 살아 있으면 게임은 계속 (나는 관전) -> [다시 참가]로 새 기체로 들어감 ----------
  var ghost = false, rejoinBtn = null, ghostStage = 0, ghostAt = 0, ghostNoAuto = false;
  window.gdMpOut = function () {
    if (!GDNet.connected || !ally || ally.o) return false;   //상대도 끝났으면 진짜 게임 오버
    //상대에게 여분 목숨(부활 횟수)이 남아 있으면 하나 받아서 버튼 없이 바로 이어서
    if (parseInt(ally.c) > 1) {
      GDNet.send({ t: 'borrow' }); ally.c = parseInt(ally.c) - 1;
      window.__gdDying = null; player_cnt = 1; player_life = ini_player_life; playerImage = player; player_collision_yn = 'N';
      //부활과 같게: POWER·SWORD·GUN 게이지 1칸씩 아래에서
      try { powerLevel = Math.max(mechaBasePower(), powerLevel - LV_STEP); swordLevel = Math.max(0, swordLevel - LV_STEP); gunLevel = Math.max(0, gunLevel - LV_STEP); } catch (e) {}
      playerInvulUntil = gameTime + 150; eBullets = HOST ? [] : eBullets;
      try { popText.push({ x: playerX + playerWidth / 2, y: playerY - 10, text: 'LIFE SHARED!', t: 40, col: '#8fffb0' }); } catch (e) {}
      try { mount_sound.currentTime = 0; mount_sound.play(); } catch (e) {}
      try { audio.play(); } catch (e) {}
      return true;
    }
    ghost = true; ghostStage = gdStage; ghostAt = performance.now(); ghostNoAuto = false; window.__gdDying = null;
    playerImage = noneImage; playerInvulUntil = gameTime + 1e7; dash = null; dashGhosts = []; motionTrail = [];
    //시작 자리에서 흐린 대기 잔상으로 기다림 -> [다시 참가]를 누르면 처음 상태(목숨·에너지)로 바로 참여
    playerX = (maxX - playerWidth) / 2 + window.gdMpStartOffset; playerY = maxY * PLAYER_START_Y - playerHeight / 2;
    showRejoin();
    return true;
  };
  var pickM = 0;   //다시 참가할 때 고른 기체 (1 또는 2)
  function showRejoin() {
    if (!ghost || rejoinBtn) return;
    pickM = mNum == 2 ? 2 : 1;
    rejoinBtn = document.createElement('div');
    rejoinBtn.style.cssText = 'position:fixed;left:50%;top:34%;transform:translateX(-50%);z-index:10002;display:flex;flex-direction:column;align-items:center;gap:12px;';
    var sel = document.createElement('button'), go = document.createElement('button');
    sel.type = go.type = 'button';
    sel.style.cssText = 'padding:10px 26px;border-radius:22px;border:2px solid #7ad0ff;background:rgba(5,25,50,.88);color:#d6f0ff;font:800 18px Arial;letter-spacing:1px;cursor:pointer;';
    go.style.cssText = 'padding:16px 46px;border-radius:30px;border:3px solid #ffd27a;background:rgba(60,30,5,.88);color:#fff3d6;font:900 24px Arial;letter-spacing:2px;box-shadow:0 0 22px rgba(255,190,90,.6);cursor:pointer;';
    function label() { sel.textContent = '기체 : MECHA 0' + pickM + ' ⇄'; }
    label(); go.textContent = '다시 참가';
    [rejoinBtn, sel, go].forEach(function (el) { ['pointerdown', 'touchstart', 'mousedown'].forEach(function (t) { el.addEventListener(t, function (e) { e.stopPropagation(); }); }); });
    sel.onclick = function (e) { e.stopPropagation(); pickM = pickM == 2 ? 1 : 2; label(); };
    go.onclick = function (e) { e.stopPropagation(); rejoin(); };
    rejoinBtn.appendChild(sel); rejoinBtn.appendChild(go);
    document.body.appendChild(rejoinBtn);
  }
  function hideRejoin() { if (rejoinBtn) { rejoinBtn.remove(); rejoinBtn = null; } }
  //기체 바꾸기 (게임 중에): 자세별 그림·여성형 여부·체력 칸 수를 고른 기체 것으로
  var MECHA_IMGS = { player: '', player_90: '_90', player_135: '_135', player_180: '_180', player_270: '_270', player_360: '_360', player_45: '_45', player_shield: '_shield', player_warp: '_warp', warp: '_warp' };
  function setMecha(n) {
    n = n == 2 ? 2 : 1; if ((mNum == 2 ? 2 : 1) == n) return;
    for (var k in MECHA_IMGS) { var im = new Image(); im.src = './img/v2/p' + n + MECHA_IMGS[k] + '.png'; window[k] = im; }
    mNum = String(n); FEM = (n == 2); ini_player_life = (n == 2) ? 5 : 6;
    GDNet.me = n; allySet = null;   //상대 그림 묶음은 내 그림을 같이 쓸 수 있어서 다시 만듦
    GDNet.send({ t: 'mecha', m: n });
  }
  //다시 참가: 처음 시작처럼 목숨을 채우고 내 시작 자리로 (게임은 그대로 이어서)
  function rejoin() {
    if (!ghost) return;
    hideRejoin(); ghostNoAuto = false;
    if (pickM) setMecha(pickM);
    ghost = false; player_cnt = ini_player_cnt; player_life = ini_player_life; playerImage = player; player_collision_yn = 'N';
    playerX = (maxX - playerWidth) / 2 + window.gdMpStartOffset; playerY = maxY * PLAYER_START_Y - playerHeight / 2;
    playerInvulUntil = gameTime + 150;
    try { powerLevel = mechaBasePower(); swordLevel = 0; gunLevel = 0; } catch (e) {}   //다시 참가: POWER·SWORD·GUN 모두 처음 상태에서
    try { popText.push({ x: playerX + playerWidth / 2, y: playerY - 10, text: 'REJOIN!', t: 30, col: '#8fffb0' }); } catch (e) {}
    try { mount_sound.currentTime = 0; mount_sound.play(); } catch (e) {}
    try { audio.play(); } catch (e) {}
  }
  function ghostTick() {
    if (!ghost) { hideRejoin(); return; }
    if (status != 2) return;
    //남은 플레이어가 스테이지를 끝내고 다음 스테이지로 넘어가면 그때 다시 참여
    if (gdStage > ghostStage && !ghostNoAuto) { ghost = true; rejoin(); return; }   //(Retry로 대기 중이면 버튼을 눌러야만 참여)
    playerImage = noneImage; showRejoin();
    playerX = (maxX - playerWidth) / 2 + window.gdMpStartOffset; playerY = maxY * PLAYER_START_Y - playerHeight / 2;
    //상대도 모두 잃음 -> 함께 게임 오버 (대기 시작 직후의 예전 상태로 잘못 끝나지 않게, 그 뒤에 받은 상대 상태로만 판단)
    if (!GDNet.connected) { ghost = true; rejoin(); return; }   //(상대가 나감) 기다리던 나는 혼자 하기로 바로 참여
    if (ally && ally.o && ally.at > ghostAt + 400) {   //상대도 모두 잃음 -> 함께 게임 오버
      ghost = false; hideRejoin(); status = 4;
      setTimeout(function () { if (status == 4) { game_status(); gameRetryExitButton(); } }, 120);
      return;
    }
    //내 화면: 시작 자리에 아주 흐린 대기 잔상
    try { Context.save(); Context.globalAlpha = 0.16 + 0.06 * Math.sin(gameTime * 0.08); Context.drawImage(player, playerX, playerY, playerWidth, playerHeight); Context.restore(); } catch (e) {}
    var c = Context; c.save(); c.font = 'bold 26px Arial'; c.textAlign = 'center'; c.lineWidth = 5; c.strokeStyle = 'rgba(0,0,0,.85)'; c.fillStyle = '#ffd27a';
    var t1 = '관전 중', t2 = '[다시 참가]를 누르면 바로 참여해요', cx = theCanvas.clientWidth / 2;
    c.strokeText(t1, cx, 300); c.fillText(t1, cx, 300); c.font = 'bold 20px Arial'; c.strokeText(t2, cx, 332); c.fillText(t2, cx, 332); c.restore();
  }
  //목숨을 다 써서 대기(관전) 중인지: 이때는 내 화면에서도 기체·게이지를 그리지 않음
  window.gdMpHidden = function () { return ghost; };
  //두 사람 모두 게임 중인지 (2인 난이도)
  window.gdMpTwoP = function () { return GDNet.connected && !!ally && !ally.o && !ghost && status == 2; };
  //시작 자리: 호스트는 가운데에서 조금 왼쪽, 게스트는 오른쪽 (겹치지 않게)
  window.gdMpStartOffset = HOST ? -110 : 110;
  try { ini_playerX += window.gdMpStartOffset; playerX = ini_playerX; } catch (e) {}
  //멀티 중에는 일시정지(Enter) 안 됨: 둘 다 파괴되기 전까지 게임은 멈추지 않음
  document.addEventListener('keydown', function (e) {
    if ((e.key === 'Enter' || e.keyCode === 13) && status == 2 && GDNet.connected) { e.stopPropagation(); e.preventDefault(); }
  }, true);
  //(호스트) 2인일 때 적이 더 튼튼함: 받는 피해 0.65배 (= 체력 약 1.5배). 한 명만 남으면 1인 난이도
  if (HOST) {
    var baseDmgH = damageEnemy;
    damageEnemy = function (e, dmg) { return baseDmgH.call(this, e, (typeof dmg === 'number' && gdMpTwoP()) ? dmg * 0.65 : dmg); };
  }
  //관전 중에는 공격하지 않음
  ['autoFire', 'gunUpdate', 'meleeUpdate', 'weaponsUpdate', 'dashUpdate'].forEach(function (n) {
    var f = window[n]; if (typeof f !== 'function') return;
    window[n] = function () { if (ghost) return; return f.apply(this, arguments); };
  });

  // ---------- 게스트: 적을 스스로 만들지 않음 (호스트 것을 받아서 보여 줌) ----------
  if (!HOST) {
    //카메라 장면은 호스트가 고른 것만 씀 (게스트가 따로 무작위로 바꾸지 않게)
    var baseCam = gdCamera;
    gdCamera = function () { if (GDNet.connected && status == 2) camShotUntil = Math.max(camShotUntil, gameTime + 1); return baseCam.apply(this, arguments); };
    ['gdJetSpawner', 'gdMinorSpawner'].forEach(function (n) {
      var f = window[n]; if (typeof f !== 'function') return;
      window[n] = function () { if (GDNet.connected) return; return f.apply(this, arguments); };
    });
    var baseCreate = create_enemy;
    create_enemy = function () { if (GDNet.connected && status == 2) return; return baseCreate.apply(this, arguments); };
  }

  // ---------- 다시 하기: 한쪽이 누르면 둘 다 다시 시작 ----------
  //상대가 내 여분 목숨을 하나 가져감
  //상대가 기체를 바꿈 (다시 참가할 때)
  GDNet.on('mecha', function (m) { GDNet.other = m.m == 2 ? 2 : 1; allySet = null; });
  GDNet.on('borrow', function () {
    if (parseInt(player_cnt) > 1) player_cnt = parseInt(player_cnt) - 1;
    try { popText.push({ x: playerX + playerWidth / 2, y: playerY - 10, text: (HOST ? 'P2' : 'P1') + ' +1 LIFE', t: 40, col: '#ffd27a' }); } catch (e) {}
  });
  //상대가 Retry를 누름: 게임은 함께 새로 시작하지만 나는 대기(관전) 상태로 -> [다시 참가]를 눌러야만 참여
  GDNet.on('retry', function () {
    if (status != 4) return;
    ghost = false; try { gameEnd(13); } catch (e) {}
    setTimeout(function () {
      ghost = true; ghostAt = performance.now(); ghostNoAuto = true; ghostStage = gdStage; window.__gdDying = null;
      playerImage = noneImage; playerInvulUntil = gameTime + 1e7; dash = null; dashGhosts = []; motionTrail = [];
      showRejoin();
    }, 30);
  });

  // ---------- 호스트: 적·보스가 두 플레이어를 골고루 노림 ----------
  // 적마다 노릴 플레이어(호스트/게스트)를 무작위로 정하고 3~6초마다 다시 정함. 보스(전역 함수)는 하나의 목표를 같이 씀.
  // 상대를 노리는 동안에는 잠깐 내 위치를 상대 위치로 바꿔서 그 적의 움직임·발사를 계산하고 되돌림.
  // (그동안 맞는 판정은 상대 화면이 자기 기체로 따로 하므로, 여기서는 내가 잘못 맞지 않게 막음)
  if (HOST) {
    var aimSwapped = false, bossAim = { t: 0, until: 0 }, aimFlip = 0;
    function allyAimable() { return GDNet.connected && ally && !ally.dead && !ally.o && !ghost && status == 2 && ally.x != null; }
    function pickAim(o) {
      if (!o) return 0;
      if (!(gameTime < o.__gdTU)) { aimFlip = (aimFlip + 1 + (Math.random() < 0.15 ? 1 : 0)) % 2; o.__gdT = aimFlip; o.__gdTU = gameTime + 180 + Math.floor(Math.random() * 180); }   //번갈아 정해서 한쪽으로 쏠리지 않게 (가끔 섞임)
      return o.__gdT;
    }
    function aimAtAlly(fn, self, args) {
      var k = { x: playerX, y: playerY, w: playerWidth, h: playerHeight, iv: playerInvulUntil, dv: dashInvulUntil };
      aimSwapped = true;
      playerX = ally.x; playerY = ally.y; playerWidth = ally.w || playerWidth; playerHeight = ally.h || playerHeight;
      playerInvulUntil = dashInvulUntil = gameTime + 1e6;
      //이때 예약되는 "조금 뒤에 쏘는" 공격(연발 미사일·물결탄 등)도 같은 상대를 노리게
      var st = window.setTimeout;
      window.setTimeout = function (cb, ms) {
        if (typeof cb !== 'function') return st.apply(window, arguments);
        return st.call(window, function () { if (!aimSwapped && allyAimable()) aimAtAlly(cb, null, []); else cb(); }, ms);
      };
      try { return fn.apply(self, args); }
      finally { window.setTimeout = st; aimSwapped = false; playerX = k.x; playerY = k.y; playerWidth = k.w; playerHeight = k.h; playerInvulUntil = k.iv; dashInvulUntil = k.dv; }
    }
    //적 하나씩 움직이고 쏘는 함수들 (스테이지 2~5 적·중간/최종 보스도 이 안에서 움직임)
    ['gdEnemyPosition', 'gdEnemyFire', 'gdJetVolley', 'foeDroneUpdate', 'tankUpdate', 'miniDroneUpdate', 'factorySentinelUpdate'].forEach(function (n) {
      var f = window[n]; if (typeof f !== 'function') return;
      window[n] = function (e) {
        if (aimSwapped || !allyAimable() || pickAim(e) !== 1) return f.apply(this, arguments);
        return aimAtAlly(f, this, arguments);
      };
    });
    //스테이지 01 보스들 (한 번에 하나): 목표를 함께 정함
    ['foeShipUpdate', 'finalBossUpdate', 'gdFactoryFusionUpdate', 'gdCentipedeUpdate'].forEach(function (n) {
      var f = window[n]; if (typeof f !== 'function') return;
      window[n] = function () {
        if (aimSwapped || !allyAimable() || pickAim(bossAim) !== 1) return f.apply(this, arguments);
        return aimAtAlly(f, this, arguments);
      };
    });
    //상대를 노리고 쏜 총알에 표시 -> 유도탄은 날아가는 동안 상대를 쫓아감
    var baseShoot = eShoot;
    eShoot = function () { var n0 = eBullets.length, r = baseShoot.apply(this, arguments); if (aimSwapped && eBullets.length > n0) eBullets[eBullets.length - 1].gdAlly = 1; return r; };
    //상대를 노리는 계산 중에는 내 기체가 맞은 것으로 처리하지 않음
    var baseHitBy = hitPlayerBy;
    hitPlayerBy = function () { if (aimSwapped) return; return baseHitBy.apply(this, arguments); };
  }

  //빔(레이저): 충전하는 동안 노린 플레이어를 따라 조준. 호스트가 새 빔마다 번갈아 정함(gdTg 1 = 게스트)
  if (HOST) {
    var beamFlip = 0, baseLasers = eLasersUpdate;
    eLasersUpdate = function () {
      for (var i = 0; i < eLasers.length; i++) { var L = eLasers[i]; if (L && L.gdTg === undefined) { beamFlip ^= 1; L.gdTg = (allyAimable() && (Math.random() < 0.85 ? beamFlip : 1 - beamFlip)) ? 1 : 0; } }
      return baseLasers.apply(this, arguments);
    };
  }
  window.gdLaserTarget = function (L) {
    var toAlly = HOST ? L.gdTg === 1 : L.gdTg !== 1;
    if (!toAlly || !GDNet.connected || !ally || ally.dead || ally.o || ally.x == null) return null;
    return { x: ally.x + (ally.w || playerWidth) / 2, y: ally.y + (ally.h || playerHeight) / 2 };
  };
  //유도탄이 쫓을 대상: 상대를 노리고 쏜 것(gdAlly)은 호스트 기준 게스트, 아니면 호스트 (null = 내 기체)
  window.gdHomingTarget = function (b) {
    var toAlly = HOST ? !!b.gdAlly : !b.gdAlly;
    if (!toAlly || !GDNet.connected || !ally || ally.dead || ally.o || ally.x == null) return null;
    return { x: ally.x + (ally.w || playerWidth) / 2, y: ally.y + (ally.h || playerHeight) / 2 };
  };

  // ---------- 매 프레임: 아군 그리기 (HUD 바로 전에) ----------
  var baseStatus = game_status;
  game_status = function () { try { ghostTick(); drawAllyShots(); drawAlly(); drawAllyHud(); } catch (e) {} return baseStatus.apply(this, arguments); };

  // ---------- 주기적으로 보내기 ----------
  setInterval(function () { if (GDNet.connected) GDNet.send(meState()); }, ME_MS);   //게임 오버 상태(o)도 알려야 하므로 항상 보냄
  if (HOST) setInterval(function () { if (GDNet.connected && status == 2) { try { GDNet.send({ t: 's', j: snapshot() }); } catch (e) { console.error('snapshot', e); } } }, SNAP_MS);
  else setInterval(function () { if (dmgQ.length && GDNet.connected) { GDNet.send({ t: 'd', q: dmgQ }); dmgQ = []; } }, 50);

  window.__gdSync = { snapshot: snapshot, applySnap: applySnap, ally: function () { return ally; } };   //(개발용)
})();
