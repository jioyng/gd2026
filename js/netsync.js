// ===== 건닷지 2026 : 멀티 플레이 게임 동기화 (net.js 다음에 불러옴) =====
// 방식: 호스트(P1)가 게임 전체(적·보스·적 탄·아이템·점수·스테이지)를 계산하고 상태를 1초에 10번 보냄.
//       게스트(P2)는 같은 게임 코드를 돌리면서(받은 상태 사이를 스스로 이어 감) 상태가 오면 그대로 덮어씀.
//       각자 자기 기체는 자기 기기에서 바로 움직이고(조작 지연 없음), 위치·체력만 서로 알려 줌.
//       게스트가 적에게 준 피해·주운 아이템은 호스트에 알려서 호스트가 판정.
(function () {
  if (!window.GDNet || !GDNet.active) return;
  var HOST = GDNet.isHost, SNAP_MS = 100, ME_MS = 50;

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
  function stageHandle() { return gdStage === 3 ? window.__gdS3 : gdStage === 4 ? window.__gdS5 : gdStage >= 5 ? window.__gdS4 : null; }

  // ---------- 호스트: 상태 보내기 ----------
  function snapshot() {
    eIdx = new Map(); for (var i = 0; i < enemy_array.length; i++) if (enemy_array[i]) eIdx.set(enemy_array[i], i);
    var h = stageHandle(), st = h && h.state ? h.state() : null;
    var s = {
      g: { gt: gameTime, st: gdStage, sc: gameScore, ec: enemy_cnt, b1: enemy_boss_01_status, b2: enemy_boss_02_status, fin: gdFinalStage, fa: foeShipAt, wd: enc(warshipDone, 0), vic: !!gdVictory, hs: status },
      ea: enemy_array.map(function (e) { return e ? enc(e, 0, true) : null; }),
      eb: enc(eBullets, 0), el: enc(eLasers, 0), cp: enc(capsules, 0),
      fs: enc(foeShip, 0), fb: enc(finalBoss, 0), ws: enc(warship, 0),
      sm: st ? enc(st.mid, 0) : null, sb: st ? enc(st.boss, 0) : null
    };
    eIdx = null;
    return JSON.stringify(s);
  }

  // ---------- 게스트: 상태 받기 ----------
  var lastSnap = null;
  function applySnap(j) {
    var s = JSON.parse(j), g = s.g;
    if (status != 2) { lastSnap = s; return; }
    //스테이지가 넘어갔으면 같이 넘어감
    var guard = 0; while (gdStage < g.st && guard++ < 5) { try { gdNextStage(); } catch (e) { gdStage = g.st; } }
    if (Math.abs(gameTime - g.gt) > 20) gameTime = g.gt;   //시간이 많이 어긋났을 때만 맞춤 (작은 차이는 그대로 둬야 검·대시 타이머가 안 꼬임)
    gameScore = g.sc; enemy_cnt = g.ec; enemy_boss_01_status = g.b1; enemy_boss_02_status = g.b2; gdFinalStage = g.fin; foeShipAt = g.fa;
    if (g.wd) warshipDone = dec(g.wd);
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
    for (var i3 = 0; i3 < s.ea.length; i3++) if (s.ea[i3]) apply(enemy_array[i3], s.ea[i3], 0);
    eBullets = dec(s.eb) || []; eLasers = dec(s.el) || []; capsules = dec(s.cp) || [];
    foeShip = s.fs ? apply(foeShip && typeof foeShip === 'object' ? foeShip : {}, s.fs, 0) : null;
    warship = s.ws ? apply(warship && typeof warship === 'object' ? warship : {}, s.ws, 0) : null;
    finalBoss = s.fb ? apply(finalBoss && typeof finalBoss === 'object' ? finalBoss : {}, s.fb, 0) : null;
    var h = stageHandle();
    if (h && h.set && h.state) { var cur = h.state(); h.set(s.sm ? apply(cur.mid || {}, s.sm, 0) : null, s.sb ? apply(cur.boss || {}, s.sb, 0) : null); }
    eIdx = null;
    if (g.vic && !gdVictory && typeof gdVictoryStart === 'function') { try { gdVictoryStart(); } catch (e) {} }
  }

  // ---------- 상대 기체 (아군) ----------
  var ally = null, allyImg = new Image();
  function allyMecha() { return GDNet.other == 2 ? 2 : 1; }
  function meState() {
    return { t: 'p', x: Math.round(playerX), y: Math.round(playerY), w: Math.round(playerWidth), h: Math.round(playerHeight), l: player_life, m: ini_player_life, c: player_cnt,
             sl: (gameTime - lastSlash) < 10 ? 1 : 0, ds: dash ? 1 : 0, dead: (status != 2 || ghost || playerImage == explosionImage01 || playerImage == noneImage) ? 1 : 0, o: (ghost || (status == 4 && parseInt(player_cnt) <= 0)) ? 1 : 0 };
  }
  function drawAlly() {
    if (!ally || !GDNet.connected) return;
    if (!allyImg.src) allyImg.src = './img/v2/p' + allyMecha() + '.png';
    var a = ally; a.dx = a.dx == null ? a.x : a.dx + (a.x - a.dx) * 0.35; a.dy = a.dy == null ? a.y : a.dy + (a.y - a.dy) * 0.35;   //부드럽게 따라감
    var c = Context, x = a.dx, y = a.dy, w = a.w || playerWidth, h = a.h || playerHeight;
    c.save();
    c.globalAlpha = a.dead ? 0.35 : 0.92;
    try { if (allyImg.complete && allyImg.naturalWidth) c.drawImage(allyImg, x, y, w, h); } catch (e) {}
    if (a.sl) { c.globalAlpha = 0.8; c.strokeStyle = allyMecha() == 2 ? 'rgba(255,120,190,.9)' : 'rgba(140,210,255,.9)'; c.lineWidth = 6; c.beginPath(); c.arc(x + w / 2, y + h * 0.4, w * 0.75, -2.6, -0.5); c.stroke(); }
    c.globalAlpha = 1;
    var tag = HOST ? 'P2' : 'P1', col = allyMecha() == 2 ? '#ff8ac0' : '#8fd8ff';
    c.font = 'bold 20px Arial'; c.textAlign = 'center'; c.lineWidth = 4; c.strokeStyle = 'rgba(0,0,0,.8)'; c.fillStyle = col;
    c.strokeText(tag, x + w / 2, y - 22); c.fillText(tag, x + w / 2, y - 22);
    var bw = w * 0.8, bx = x + w / 2 - bw / 2, by = y - 14, k = Math.max(0, Math.min(1, (a.l || 0) / (a.m || 1)));
    c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(bx, by, bw, 6); c.fillStyle = col; c.fillRect(bx, by, bw * k, 6);
    c.restore();
  }
  //내 화면 위쪽에 상대 상태 한 줄
  function drawAllyHud() {
    if (!GDNet.connected) return;
    var c = Context; c.save(); c.font = 'bold 22px Arial'; c.textAlign = 'left'; c.fillStyle = 'rgba(200,230,255,.9)';
    var t = (HOST ? 'P2' : 'P1') + ' 체력 ' + (ally ? ally.l : '-') + ' · ' + GDNet.ping + 'ms';
    c.fillText(t, 12, 192); c.restore();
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
    capsuleUpdate = function () {
      //게스트는 아이템을 스스로 만들지 않음 (호스트 것만)
      nextCapsule = gameTime + 999999; nextWeaponItem = gameTime + 2999; window.__gdLuckyAt = gameTime + 2999; nextHealItem = gameTime + 999999;
      var before = capsules.slice();
      var r = baseCap.apply(this, arguments);
      before.forEach(function (q) { if (capsules.indexOf(q) < 0 && q.t > 5) GDNet.send({ t: 'pick', ty: q.type, x: Math.round(q.x), y: Math.round(q.y) }); });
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
  GDNet.on('p', function (m) { if (!ally) ally = {}; for (var k in m) ally[k] = m[k]; });
  GDNet.on('lost', function () { ally = null; });

  // ---------- 목숨을 다 잃었을 때: 상대가 살아 있으면 관전 -> 다음 스테이지에서 부활 ----------
  var ghost = false, ghostStage = 0;
  window.gdMpOut = function () {
    if (!GDNet.connected || !ally || ally.o) return false;   //상대도 끝났으면 진짜 게임 오버
    ghost = true; ghostStage = gdStage; window.__gdDying = null;
    playerImage = noneImage; playerInvulUntil = gameTime + 1e7;
    return true;
  };
  function ghostRevive() {
    ghost = false; player_cnt = 1; player_life = ini_player_life; playerImage = player; player_collision_yn = 'N';
    playerInvulUntil = gameTime + 120;
    try { if (typeof popText === 'function') popText(playerX + playerWidth / 2, playerY - 20, 'REVIVE!', '#8fffb0'); } catch (e) {}
    try { audio.play(); } catch (e) {}
  }
  function ghostTick() {
    if (!ghost || status != 2) return;
    if (gdStage > ghostStage) { ghostRevive(); return; }
    playerImage = noneImage;
    if (!GDNet.connected || (ally && ally.o)) {   //상대도 모두 잃음 -> 함께 게임 오버
      ghost = false; status = 4;
      setTimeout(function () { if (status == 4) { game_status(); gameRetryExitButton(); } }, 120);
      return;
    }
    var c = Context; c.save(); c.font = 'bold 26px Arial'; c.textAlign = 'center'; c.lineWidth = 5; c.strokeStyle = 'rgba(0,0,0,.85)'; c.fillStyle = '#ffd27a';
    var t1 = '관전 중', t2 = '상대가 버티면 다음 스테이지에서 부활!', cx = theCanvas.clientWidth / 2;
    c.strokeText(t1, cx, 300); c.fillText(t1, cx, 300); c.font = 'bold 20px Arial'; c.strokeText(t2, cx, 332); c.fillText(t2, cx, 332); c.restore();
  }
  //관전 중에는 공격하지 않음
  ['autoFire', 'gunUpdate', 'meleeUpdate', 'weaponsUpdate', 'dashUpdate'].forEach(function (n) {
    var f = window[n]; if (typeof f !== 'function') return;
    window[n] = function () { if (ghost) return; return f.apply(this, arguments); };
  });

  // ---------- 게스트: 적을 스스로 만들지 않음 (호스트 것을 받아서 보여 줌) ----------
  if (!HOST) {
    ['gdJetSpawner', 'gdMinorSpawner'].forEach(function (n) {
      var f = window[n]; if (typeof f !== 'function') return;
      window[n] = function () { if (GDNet.connected) return; return f.apply(this, arguments); };
    });
    var baseCreate = create_enemy;
    create_enemy = function () { if (GDNet.connected && status == 2) return; return baseCreate.apply(this, arguments); };
  }

  // ---------- 다시 하기: 한쪽이 누르면 둘 다 다시 시작 ----------
  GDNet.on('retry', function () { if (status == 4) { ghost = false; try { gameEnd(13); } catch (e) {} } });

  // ---------- 매 프레임: 아군 그리기 (HUD 바로 전에) ----------
  var baseStatus = game_status;
  game_status = function () { try { ghostTick(); drawAlly(); drawAllyHud(); } catch (e) {} return baseStatus.apply(this, arguments); };

  // ---------- 주기적으로 보내기 ----------
  setInterval(function () { if (GDNet.connected) GDNet.send(meState()); }, ME_MS);   //게임 오버 상태(o)도 알려야 하므로 항상 보냄
  if (HOST) setInterval(function () { if (GDNet.connected && status == 2) { try { GDNet.send({ t: 's', j: snapshot() }); } catch (e) { console.error('snapshot', e); } } }, SNAP_MS);
  else setInterval(function () { if (dmgQ.length && GDNet.connected) { GDNet.send({ t: 'd', q: dmgQ }); dmgQ = []; } }, 50);

  window.__gdSync = { snapshot: snapshot, applySnap: applySnap, ally: function () { return ally; } };   //(개발용)
})();
