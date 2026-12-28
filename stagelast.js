/* 맨 마지막에 불러오는 파일: 모든 스테이지 파일이 피해 처리(damageEnemy)를 다 덮어쓴 뒤 한 번만 감싸야 하는 것들 */
//(stage06.js -> stagelast.js 로 옮김: 새 스테이지 파일이 늘어도 항상 마지막에 곱해지게)
//기체별 공격력: 모든 스테이지의 피해 처리(damageEnemy)가 다 덮어쓴 뒤 맨 바깥에서 한 번만 곱함 (기체 01 = 1.3배, 전체 위력 PLAYER_DMG_MUL)
//(버그 수정) 예전엔 stage04.js 끝에 있어서, 뒤에 불러오는 stage05.js(반중력 터널)의 적·보스에는 기체 01 공격력 1.3배가 안 들어갔음 -> 마지막 파일로 옮김
(function(){
    if (typeof damageEnemy !== 'function' || typeof mechaAttackMul !== 'function') return;
    var baseDamage = damageEnemy;
    damageEnemy = function(e, dmg){ return baseDamage(e, (typeof dmg === 'number') ? dmg * mechaAttackMul() : dmg); };
})();
