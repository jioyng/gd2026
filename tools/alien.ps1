# ===== 건닷지 2027 : 외계어 규칙 (M.A.I·보스 음성 공통) =====
#  make_voice_mai.ps1 / make_voice_robot.ps1 에서 불러 씀. 게임 화면 글자는 js/audiofx.js 의 gdAlien 이 같은 규칙
function Rev-Alien([string]$s) {
  $tk = @([regex]::Matches($s, '[A-Za-z'']+|\.\.\.|[.,?!]') | ForEach-Object { $_.Value })
  [array]::Reverse($tk)
  $end = ''; $i = 0
  while ($i -lt $tk.Count -and $tk[$i] -notmatch '[A-Za-z]') { $end = $tk[$i] + $end; $i++ }
  $out = ''; $cap = $true
  for (; $i -lt $tk.Count; $i++) {
    $x = $tk[$i]
    if ($x -match '[A-Za-z]') {
      $a = $x.ToLower().ToCharArray(); [array]::Reverse($a); $r = -join $a
      if ($cap) { $r = $r.Substring(0,1).ToUpper() + $r.Substring(1); $cap = $false }
      if ($out) { $out += ' ' }; $out += $r
    } else { $out += $x; if ($x -match '[.?!]$' -and $x -ne '...') { $cap = $true } }
  }
  return $out + $end
}
