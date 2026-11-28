# ===== 건닷지 2026 : 총알/폭발/빔사벨 이펙트 이미지 만들기 =====
# 사용법: .\tools\make_fx.ps1   ->  img\v2\fx_*.png 생성
# 모두 투명 배경에 빛나는 형태(가운데 하얗게 밝고 바깥은 색이 번짐)라서
# 게임에서 크기가 커지거나 작아져도 원근감 있게 보입니다.
Add-Type -AssemblyName System.Drawing
$out = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot "..\img\v2"))
New-Item -ItemType Directory -Force $out | Out-Null

function C($a, $r, $g, $b) { [System.Drawing.Color]::FromArgb($a, $r, $g, $b) }
function NewBmp($w, $h) {
  $b = New-Object System.Drawing.Bitmap $w, $h, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $g = [System.Drawing.Graphics]::FromImage($b); $g.SmoothingMode = 'AntiAlias'; $g.Clear([System.Drawing.Color]::Transparent)
  return @($b, $g)
}
# 타원 모양 빛 번짐 (가운데 색 -> 바깥 투명)
function Glow($g, $cx, $cy, $rx, $ry, $center, $edge) {
  $p = New-Object System.Drawing.Drawing2D.GraphicsPath
  $p.AddEllipse([float]($cx - $rx), [float]($cy - $ry), [float]($rx * 2), [float]($ry * 2))
  $br = New-Object System.Drawing.Drawing2D.PathGradientBrush $p
  $br.CenterColor = $center; $br.SurroundColors = @($edge)
  $br.CenterPoint = New-Object System.Drawing.PointF ([float]$cx), ([float]$cy)
  $g.FillPath($br, $p); $br.Dispose(); $p.Dispose()
}
function Save($pair, $name) { $pair[1].Dispose(); $pair[0].Save((Join-Path $out "$name.png"), [System.Drawing.Imaging.ImageFormat]::Png); $pair[0].Dispose() }

# 플라즈마 구슬(총알): 바깥 색 번짐 + 밝은 테 + 하얀 중심
function Orb($name, $size, $r, $gg, $b) {
  $x = NewBmp $size $size; $g = $x[1]; $c = $size / 2
  Glow $g $c $c ($c) ($c) (C 150 $r $gg $b) (C 0 $r $gg $b)
  Glow $g $c $c ($c * 0.55) ($c * 0.55) (C 255 ([Math]::Min(255,$r+80)) ([Math]::Min(255,$gg+80)) ([Math]::Min(255,$b+80))) (C 0 $r $gg $b)
  Glow $g $c $c ($c * 0.28) ($c * 0.28) (C 255 255 255 255) (C 200 255 255 255)
  Save $x $name
}
Orb "fx_shot_player" 64 80 200 255     # 내 총알: 시안
Orb "fx_shot_enemy"  64 255 90 60      # 적 총알: 붉은 주황
Orb "fx_shot_enemy2" 64 230 80 255     # 적 총알2: 마젠타
Orb "fx_ion"         96 90 230 255     # 이온포: 큰 시안 구슬

# 빔(가로로 긴 레이저 막대)
function Beam($name, $w, $h, $r, $gg, $b) {
  $x = NewBmp $w $h; $g = $x[1]
  Glow $g ($w/2) ($h/2) ($w/2) ($h/2) (C 170 $r $gg $b) (C 0 $r $gg $b)
  Glow $g ($w/2) ($h/2) ($w*0.46) ($h*0.22) (C 255 255 255 255) (C 120 $r $gg $b)
  Save $x $name
}
Beam "fx_laser_player" 160 32 80 210 255   # 내 레이져: 시안
Beam "fx_beam_enemy"   160 32 255 70 90    # 적 빔: 빨강

# 미사일: 둥근 탄두 + 뒤쪽 불꽃 (위에서 본 모습, 정사각형)
function Missile($name, $r, $gg, $b) {
  $x = NewBmp 64 64; $g = $x[1]
  Glow $g 32 40 20 24 (C 200 255 160 60) (C 0 255 80 20)           # 뒤쪽 불꽃
  Glow $g 32 28 14 16 (C 255 ([Math]::Min(255,$r+60)) ([Math]::Min(255,$gg+60)) ([Math]::Min(255,$b+60))) (C 0 $r $gg $b)
  Glow $g 32 24 7 8 (C 255 255 255 255) (C 180 255 255 255)        # 탄두 하이라이트
  Save $x $name
}
Missile "fx_missile_player" 90 200 255
Missile "fx_missile_enemy"  255 80 80

# 폭멸탄(시한폭탄): 어두운 구체 + 주황 빛 고리
function Bomb($name, $bright) {
  $x = NewBmp 96 96; $g = $x[1]
  Glow $g 48 48 46 46 (C ([int](140*$bright)) 255 140 40) (C 0 255 100 20)
  $g.FillEllipse((New-Object System.Drawing.SolidBrush (C 255 28 34 48)), 26, 26, 44, 44)
  $pen = New-Object System.Drawing.Pen (C 255 255 170 60), 4; $g.DrawEllipse($pen, 26, 26, 44, 44); $pen.Dispose()
  Glow $g 48 48 10 10 (C 255 255 230 160) (C 0 255 140 40)
  Save $x $name
}
Bomb "fx_bomb" 0.7
Bomb "fx_bomb2" 1.0

# 폭발: 하얀 중심 + 주황 불꽃 + 빛줄기
$x = NewBmp 128 128; $g = $x[1]
Glow $g 64 64 64 64 (C 95 255 120 30) (C 0 255 60 10)   # 여러 번 겹쳐 그려지므로 은은하게
$rnd = New-Object System.Random 7
for ($i = 0; $i -lt 10; $i++) {
  $a = $i * 36 + $rnd.Next(18); $len = 40 + $rnd.Next(22)
  $g.TranslateTransform(64, 64); $g.RotateTransform($a)
  Glow $g ($len/2) 0 ($len/2) 4 (C 120 255 220 150) (C 0 255 150 40)
  $g.ResetTransform()
}
Glow $g 64 64 30 30 (C 150 255 200 120) (C 0 255 140 40)
Glow $g 64 64 12 12 (C 170 255 245 220) (C 60 255 220 160)
Save $x "fx_explosion"

# 빔사벨 베기: 시안 초승달 모양 (위로 베기 기준, 다른 방향은 회전)
function Saber($name, $rot) {
  $x = NewBmp 256 256; $g = $x[1]
  $g.TranslateTransform(128, 128); $g.RotateTransform($rot); $g.TranslateTransform(-128, -128)
  for ($k = 0; $k -lt 3; $k++) {
    $w = @(26, 12, 4)[$k]; $col = @((C 90 80 200 255), (C 200 140 230 255), (C 255 240 255 255))[$k]
    $pen = New-Object System.Drawing.Pen $col, $w; $pen.StartCap = 'Round'; $pen.EndCap = 'Round'
    $g.DrawArc($pen, 30, 50, 196, 170, 200, 140); $pen.Dispose()
  }
  Save $x $name
}
Saber "fx_saber_up" 0
Saber "fx_saber_right" 90
Saber "fx_saber_down" 180
Saber "fx_saber_left" 270
# 멈춤 자세: X자로 교차한 두 빔사벨
$x = NewBmp 256 256; $g = $x[1]
foreach ($a in 45, -45) {
  $g.TranslateTransform(128, 128); $g.RotateTransform($a)
  for ($k = 0; $k -lt 3; $k++) {
    $w = @(22, 10, 4)[$k]; $col = @((C 90 80 200 255), (C 200 140 230 255), (C 255 240 255 255))[$k]
    $pen = New-Object System.Drawing.Pen $col, $w; $pen.StartCap = 'Round'; $pen.EndCap = 'Round'
    $g.DrawLine($pen, 0, -105, 0, 105); $pen.Dispose()
  }
  $g.ResetTransform()
}
Save $x "fx_saber_x"

Get-ChildItem $out -Filter "fx_*" | ForEach-Object { $_.Name } | Sort-Object | Out-String