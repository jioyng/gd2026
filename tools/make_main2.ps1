# ===== 건닷지 2026 : 메인 화면 기체 02 그림 (여성형 레드가 칼을 휘두르며 돌진하는 장면) =====
# 사용법 (PowerShell):  .\tools\make_main2.ps1      (build_sprites.ps1 다음에 실행)
#   - img\v2\main1.jpg 장면에서 파란 기체 자리를 어둡게 지우고,
#   - 기체 02(비행 자세)를 크게 기울여 적에게 돌진하는 모습 + 붉은 에너지 칼 + 큰 베기 궤적 + 속도선을 그려
#   - img\v2\main2.jpg 로 저장합니다.

$root = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot ".."))
Add-Type -AssemblyName System.Drawing
$v2 = Join-Path $root "img\v2"
$bg = [System.Drawing.Image]::FromFile((Join-Path $v2 "main1.jpg"))
$W = $bg.Width; $H = $bg.Height
$img = New-Object System.Drawing.Bitmap $W, $H
$g = [System.Drawing.Graphics]::FromImage($img)
$g.SmoothingMode = 'AntiAlias'; $g.InterpolationMode = 'HighQualityBicubic'; $g.CompositingQuality = 'HighQuality'
$g.DrawImage($bg, 0, 0, $W, $H); $bg.Dispose()
function C($a, $r, $gg, $b) { [System.Drawing.Color]::FromArgb($a, $r, $gg, $b) }
$sx = $W / 700.0; $sy = $H / 1024.0      # 장면 좌표(700x1024 기준) -> 실제 크기

# 1) 원래 파란 기체 자리를 우주 어둠으로 덮기 (가장자리는 부드럽게)
$p = New-Object System.Drawing.Drawing2D.GraphicsPath
$p.AddEllipse([float](40*$sx), [float](520*$sy), [float](320*$sx), [float](330*$sy))
$pb = New-Object System.Drawing.Drawing2D.PathGradientBrush $p
$pb.CenterColor = C 250 6 8 16; $pb.SurroundColors = @(C 0 6 8 16); $pb.SetSigmaBellShape(0.7, 1.0)
$g.FillPath($pb, $p); $g.FillPath($pb, $p); $pb.Dispose(); $p.Dispose()

# 2) 붉은 분위기 빛 (기체 뒤) - 옅은 원을 겹겹이 그려 가장자리 없이 부드럽게
for ($k = 0; $k -lt 0; $k++) {
  $rr = (330 - $k * 10.5) * $sx
  $br = New-Object System.Drawing.SolidBrush (C 3 255 40 90)
  $g.FillEllipse($br, [float](240*$sx - $rr), [float](690*$sy - $rr), [float]($rr * 2), [float]($rr * 2)); $br.Dispose()
}

# 3) 속도선: 왼쪽 아래 -> 오른쪽 위 (돌진 방향 반대쪽으로 흐름)
$rnd = New-Object System.Random 7
$ang = -0.62; $dx = [Math]::Cos($ang); $dy = [Math]::Sin($ang)
for ($i = 0; $i -lt 70; $i++) {
  $cx = (20 + $rnd.NextDouble() * 360) * $sx; $cy = (560 + $rnd.NextDouble() * 420) * $sy
  $len = (60 + $rnd.NextDouble() * 220) * $sx
  $a = [int](40 + $rnd.NextDouble() * 110)
  $col = if ($rnd.NextDouble() -lt 0.5) { C $a 255 150 190 } else { C $a 255 255 255 }
  $pen = New-Object System.Drawing.Pen $col, ([float]((0.8 + $rnd.NextDouble() * 2.2) * $sx))
  $g.DrawLine($pen, [float]$cx, [float]$cy, [float]($cx - $dx * $len), [float]($cy - $dy * $len)); $pen.Dispose()
}

# 4) 큰 베기 궤적: 가운데가 두껍고 양 끝이 가늘어지는 초승달 (바깥 진홍 -> 안쪽 흰 심)
$acx = 370*$sx; $acy = 545*$sy; $R0 = 225*$sx
$N = 26
for ($i = 0; $i -lt $N; $i++) {
  $u = $i / ($N - 1)                                # 0 바깥 -> 1 안쪽
  $r = $R0 - $u * 46*$sx
  $trim = $u * 70                                    # 안쪽일수록 짧게 -> 끝이 뾰족
  $col = if ($u -lt 0.45) { C ([int](60 + 120 * $u)) 255 (40 + [int](90 * $u)) (90 + [int](60 * $u)) } elseif ($u -lt 0.8) { C 200 255 (120 + [int](100 * $u)) (180 + [int](40 * $u)) } else { C 230 255 245 250 }
  $pen = New-Object System.Drawing.Pen $col, ([float](3.2*$sx))
  $g.DrawArc($pen, [float]($acx - $r), [float]($acy - $r), [float]($r * 2), [float]($r * 2), [float](125 + $trim * 0.6), [float](185 - $trim)); $pen.Dispose()
}
# 바깥 은은한 빛
foreach ($k in 1..4) {
  $pen = New-Object System.Drawing.Pen (C (14 * $k) 255 50 110), ([float]((60 - 12 * $k)*$sx))
  $r = $R0 - 18*$sx
  $g.DrawArc($pen, [float]($acx - $r), [float]($acy - $r), [float]($r * 2), [float]($r * 2), 140, 150); $pen.Dispose()
}
# 궤적을 따라 흩어지는 불꽃
for ($i = 0; $i -lt 46; $i++) {
  $t = (130 + $rnd.NextDouble() * 165) * [Math]::PI / 180
  $rr = $R0 * (0.9 + $rnd.NextDouble() * 0.2)
  $px = $acx + [Math]::Cos($t) * $rr; $py = $acy + [Math]::Sin($t) * $rr
  $r = (1.2 + $rnd.NextDouble() * 3.2) * $sx
  $br = New-Object System.Drawing.SolidBrush (C ([int](120 + $rnd.NextDouble() * 135)) 255 (170 + $rnd.Next(80)) 210)
  $g.FillEllipse($br, [float]($px - $r), [float]($py - $r), [float]($r * 2), [float]($r * 2)); $br.Dispose()
}

# 5) 기체 02 (비행 자세)를 크게, 적 쪽으로 기울여 돌진
Add-Type -Path (Join-Path $PSScriptRoot "SpriteTool.cs") -ReferencedAssemblies System.Drawing -ErrorAction SilentlyContinue
$raw = New-Object System.Drawing.Bitmap (Join-Path $v2 "p2_45.png")
# 더 가녀리게: 허리를 한 번 더 잘록하게 (세로 위치마다 폭을 다르게)
$mecha = [SpriteTool]::Hourglass($raw, $true); $raw.Dispose()
$ms = 500 * $sx; $mx = 230 * $sx; $my = 700 * $sy
$st = $g.Save()
$g.TranslateTransform([float]$mx, [float]$my); $g.RotateTransform(-12)
# 분홍 추진 불꽃: 뒤(왼쪽 아래)로 점점 커지고 옅어지는 빛 알갱이들
function Flame($fx, $fy, $len, $wid) {
  $ang = [Math]::PI * 0.75; $ux = [Math]::Cos($ang); $uy = [Math]::Sin($ang)
  for ($q = 18; $q -ge 0; $q--) {
    $u = $q / 18.0; $px = $fx + $ux * $len * $u; $py = $fy + $uy * $len * $u
    $r = $wid * (0.6 + 1.6 * $u)
    $a = [int](150 * (1 - $u) * (1 - $u) + 6)
    $gg2 = [int](230 - 170 * $u); $bb2 = [int](245 - 90 * $u)
    $br = New-Object System.Drawing.SolidBrush (C $a 255 $gg2 $bb2)
    $g.FillEllipse($br, [float]($px - $r), [float]($py - $r), [float]($r * 2), [float]($r * 2)); $br.Dispose()
  }
}
Flame (-0.25 * $ms) (0.30 * $ms) (0.16 * $ms) (0.025 * $ms)
Flame (-0.06 * $ms) (0.34 * $ms) (0.15 * $ms) (0.025 * $ms)
Flame (-0.04 * $ms) (-0.08 * $ms) (0.2 * $ms) (0.03 * $ms)
# --- 여성스러운 장식 (몸 뒤에 먼저 그림) ---
# 등에서 펼쳐지는 반투명 분홍 에너지 날개 (깃털 3장씩, 위/아래로 부채꼴)
function Feather($ox, $oy, $ang, $len, $wid, $alpha) {
  $ux = [Math]::Cos($ang); $uy = [Math]::Sin($ang); $nx = -$uy; $ny = $ux
  $p = New-Object System.Drawing.Drawing2D.GraphicsPath
  $pts = @(
    (New-Object System.Drawing.PointF ([float]$ox), ([float]$oy)),
    (New-Object System.Drawing.PointF ([float]($ox + $ux * $len * 0.35 + $nx * $wid)), ([float]($oy + $uy * $len * 0.35 + $ny * $wid))),
    (New-Object System.Drawing.PointF ([float]($ox + $ux * $len * 0.8 + $nx * $wid * 0.6)), ([float]($oy + $uy * $len * 0.8 + $ny * $wid * 0.6))),
    (New-Object System.Drawing.PointF ([float]($ox + $ux * $len)), ([float]($oy + $uy * $len))),
    (New-Object System.Drawing.PointF ([float]($ox + $ux * $len * 0.6 - $nx * $wid * 0.15)), ([float]($oy + $uy * $len * 0.6 - $ny * $wid * 0.15))))
  $p.AddClosedCurve($pts, 0.5)
  $lb = New-Object System.Drawing.Drawing2D.LinearGradientBrush (New-Object System.Drawing.PointF ([float]$ox), ([float]$oy)), (New-Object System.Drawing.PointF ([float]($ox + $ux * $len)), ([float]($oy + $uy * $len))), (C $alpha 255 120 190), (C 10 255 200 235)
  $g.FillPath($lb, $p); $lb.Dispose()
  $pen = New-Object System.Drawing.Pen (C ([int]($alpha * 1.6)) 255 210 235), ([float](1.6 * $sx))
  $g.DrawPath($pen, $p); $pen.Dispose(); $p.Dispose()
}
$wx = 0.06 * $ms; $wy = -0.16 * $ms     # 등(백팩) 위치
foreach ($f in @(@(-2.35, 0.62, 0.10, 95), @(-2.75, 0.55, 0.09, 80), @(-3.1, 0.45, 0.08, 65), @(2.55, 0.5, 0.085, 80), @(2.9, 0.42, 0.075, 65))) {
  Feather $wx $wy $f[0] ($f[1] * $ms) ($f[2] * $ms) $f[3]
}
# 머리에서 뒤로 흩날리는 두 갈래 리본
$hx = -0.03 * $ms; $hy = -0.30 * $ms
foreach ($k in @(@(0, 1.0), @(1, 0.8))) {
  $o = $k[0]; $s = $k[1]
  $p = New-Object System.Drawing.Drawing2D.GraphicsPath
  $p.AddBezier([float]($hx), [float]($hy - $o * 8 * $sx), [float]($hx - 0.25 * $ms * $s), [float]($hy - 0.12 * $ms + $o * 30 * $sx), [float]($hx - 0.42 * $ms * $s), [float]($hy + 0.12 * $ms), [float]($hx - 0.62 * $ms * $s), [float]($hy + 0.02 * $ms + $o * 40 * $sx))
  $p.AddBezier([float]($hx - 0.62 * $ms * $s), [float]($hy + 0.02 * $ms + $o * 40 * $sx), [float]($hx - 0.44 * $ms * $s), [float]($hy + 0.16 * $ms), [float]($hx - 0.24 * $ms * $s), [float]($hy - 0.06 * $ms + $o * 30 * $sx), [float]($hx + 6 * $sx), [float]($hy + 10 * $sx - $o * 8 * $sx))
  $lb = New-Object System.Drawing.Drawing2D.LinearGradientBrush (New-Object System.Drawing.PointF ([float]$hx), ([float]$hy)), (New-Object System.Drawing.PointF ([float]($hx - 0.62 * $ms)), ([float]($hy + 0.05 * $ms))), (C 235 255 70 140), (C 40 255 170 215)
  $g.FillPath($lb, $p); $lb.Dispose(); $p.Dispose()
}
# 몸은 더 날씬하고 길게 (가로 76%, 세로 106%) - 가녀린 실루엣
$g.DrawImage($mecha, [float](-$ms * 0.38), [float](-$ms * 0.53), [float]($ms * 0.76), [float]($ms * 1.06))
# 에너지 칼: 오른손(앞으로 뻗은 팔)에서 적 쪽 위로
$hx = 0.205 * $ms; $hy = -0.075 * $ms; $bx = $hx + 0.40 * $ms; $by = $hy - 0.36 * $ms   # 가녀려진 몸에 맞춘 손 위치
foreach ($layer in @(@(30, 50, 255, 40, 90), @(16, 120, 255, 90, 150), @(7, 220, 255, 190, 220), @(2.5, 255, 255, 255, 255))) {
  $pen = New-Object System.Drawing.Pen (C $layer[1] $layer[2] $layer[3] $layer[4]), ([float]($layer[0] * $sx))
  $pen.StartCap = 'Round'; $pen.EndCap = 'Round'
  $g.DrawLine($pen, [float]$hx, [float]$hy, [float]$bx, [float]$by); $pen.Dispose()
}
$br = New-Object System.Drawing.SolidBrush (C 255 60 64 78); $g.FillEllipse($br, [float]($hx - 9*$sx), [float]($hy - 9*$sx), [float](18*$sx), [float](18*$sx)); $br.Dispose()   # 손잡이
$g.Restore($st); $mecha.Dispose()

# 6) 칼끝 섬광
$tipX = $mx + ([Math]::Cos(-12 * [Math]::PI / 180) * (0.605 * $ms) - [Math]::Sin(-12 * [Math]::PI / 180) * (-0.435 * $ms))
$tipY = $my + ([Math]::Sin(-12 * [Math]::PI / 180) * (0.605 * $ms) + [Math]::Cos(-12 * [Math]::PI / 180) * (-0.435 * $ms))
$p = New-Object System.Drawing.Drawing2D.GraphicsPath
$p.AddEllipse([float]($tipX - 34*$sx), [float]($tipY - 34*$sx), [float](68*$sx), [float](68*$sx))
$pb = New-Object System.Drawing.Drawing2D.PathGradientBrush $p
$pb.CenterColor = C 255 255 235 245; $pb.SurroundColors = @(C 0 255 60 130); $pb.SetSigmaBellShape(0.3, 1.0)
$g.FillPath($pb, $p); $pb.Dispose(); $p.Dispose()

# 7) 반짝이는 별 (분홍/흰 네 갈래 빛)
function Star($x, $y, $r, $a) {
  $pen = New-Object System.Drawing.Pen (C $a 255 235 245), ([float](1.4 * $sx))
  $g.DrawLine($pen, [float]($x - $r), [float]$y, [float]($x + $r), [float]$y); $g.DrawLine($pen, [float]$x, [float]($y - $r), [float]$x, [float]($y + $r)); $pen.Dispose()
  $br = New-Object System.Drawing.SolidBrush (C $a 255 150 210); $g.FillEllipse($br, [float]($x - $r * 0.25), [float]($y - $r * 0.25), [float]($r * 0.5), [float]($r * 0.5)); $br.Dispose()
}
for ($i = 0; $i -lt 22; $i++) {
  # 날개/리본 주변(왼쪽)과 베기 궤적 바깥쪽에만 (기체 몸 위는 피함)
  if ($i % 2 -eq 0) { $px = (5 + $rnd.NextDouble() * 110) * $sx; $py = (430 + $rnd.NextDouble() * 300) * $sy }
  else { $ta = (130 + $rnd.NextDouble() * 160) * [Math]::PI / 180; $px = $acx + [Math]::Cos($ta) * $R0 * 1.12; $py = $acy + [Math]::Sin($ta) * $R0 * 1.12 }
  Star $px $py ((4 + $rnd.NextDouble() * 12) * $sx) ([int](120 + $rnd.NextDouble() * 135))
}

$g.Dispose()
$codec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
$ep = New-Object System.Drawing.Imaging.EncoderParameters 1
$ep.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter ([System.Drawing.Imaging.Encoder]::Quality), 88L
$img.Save((Join-Path $v2 "main2.jpg"), $codec, $ep); $img.Dispose()
"main2.jpg 저장 완료"
