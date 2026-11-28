# ===== 건닷지 2026 : 컨셉 이미지 -> 게임용 이미지 만들기 =====
# 사용법 (PowerShell):  .\tools\build_sprites.ps1
#   - img_new 폴더의 Gemini 이미지에서 체크무늬(가짜 투명) 배경을 지우고
#   - 주인공(기체 01 파랑 / 02 레드), 적(색 6종), 도시 배경, 메인 화면 배경을 img\v2 에 만듭니다.
#   - 원래 img 폴더의 이미지는 건드리지 않습니다.
# 다른 그림으로 바꾸려면 아래 "사용할 컨셉 이미지" 파일 이름만 바꾸면 됩니다.

$root = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot ".."))
Add-Type -AssemblyName System.Drawing
Add-Type -Path (Join-Path $PSScriptRoot "SpriteTool.cs") -ReferencedAssemblies System.Drawing
$in  = Join-Path $root "img_new"
$img = Join-Path $root "img"
$out = Join-Path $root "img\v2"
New-Item -ItemType Directory -Force $out | Out-Null

# ---- 사용할 컨셉 이미지 (img_new 폴더 안 파일 이름) ----
$SRC_BACK   = "Gemini_Generated_Image_sgoeq4sgoeq4sgoe.png"   # 주인공 뒷모습 정자세
$SRC_BACK34 = "Gemini_Generated_Image_ek8vqbek8vqbek8v.png"   # 주인공 뒷모습 비스듬
$SRC_FLY    = "Gemini_Generated_Image_szmfi7szmfi7szmf.png"   # 주인공 비행 자세(오른쪽으로)
$SRC_FRONT  = "Gemini_Generated_Image_j1p7ssj1p7ssj1p7.png"   # 앞모습 (적 기체용)
$SRC_SCENE  = "Gemini_Generated_Image_vu0qe7vu0qe7vu0q.png"   # 전투 장면 (메인 화면 배경)

$back   = [SpriteTool]::RemoveChecker((Join-Path $in $SRC_BACK))
$back34 = [SpriteTool]::RemoveChecker((Join-Path $in $SRC_BACK34))
$fly    = [SpriteTool]::RemoveChecker((Join-Path $in $SRC_FLY))
$front  = [SpriteTool]::RemoveChecker((Join-Path $in $SRC_FRONT))

$S = 384   # 주인공 이미지 크기(정사각형)
function Save($bmp, $name) { [SpriteTool]::SavePng($bmp, (Join-Path $out "$name.png")); $bmp.Dispose() }

# ---- 주인공: 자세별 이미지 (게임 코드의 player, player_90 ... 에 대응) ----
function MakePlayer($prefix, $b, $b34, $f, $shieldCol) {
  if (-not $shieldCol) { $shieldCol = [System.Drawing.Color]::FromArgb(255,90,220,255) }
  Save ([SpriteTool]::FitSquare($b,   $S, 0,   $false, 0.96)) "${prefix}"        # 기본
  Save ([SpriteTool]::FitSquare($b,   $S, 0,   $false, 0.96)) "${prefix}_90"     # 위(앞으로)
  Save ([SpriteTool]::FitSquare($b34, $S, 0,   $false, 0.96)) "${prefix}_270"    # 아래(뒤로)
  Save ([SpriteTool]::FitSquare($f,   $S, 0,   $false, 0.96)) "${prefix}_360"    # 오른쪽
  Save ([SpriteTool]::FitSquare($f,   $S, 0,   $true,  0.96)) "${prefix}_180"    # 왼쪽
  Save ([SpriteTool]::FitSquare($f,   $S, 10,  $false, 0.92)) "${prefix}_45"     # 오른쪽 대각선
  Save ([SpriteTool]::FitSquare($f,   $S, -10, $true,  0.92)) "${prefix}_135"    # 왼쪽 대각선
  $sq = [SpriteTool]::FitSquare($b, ($S - 48), 0, $false, 0.96)
  Save ([SpriteTool]::Glow($sq, $shieldCol, 24, 2.2)) "${prefix}_shield"  # 방어막
  Save ([SpriteTool]::Glow($sq, [System.Drawing.Color]::FromArgb(255,235,250,255), 24, 3.5)) "${prefix}_warp"   # 워프
  $sq.Dispose()
}
MakePlayer "p1" $back $back34 $fly                                  # 기체 01: 컨셉 그대로(파랑)
# 기체 02: 여성형 레드 (진홍 장갑 + 분홍빛 흰색 + 핫핑크 발광, 잘록한 허리/날씬한 실루엣)
$t1 = [SpriteTool]::Rose($back);   $rb   = [SpriteTool]::Hourglass($t1, $true);  $t1.Dispose()
$t2 = [SpriteTool]::Rose($back34); $rb34 = [SpriteTool]::Hourglass($t2, $true);  $t2.Dispose()
$t3 = [SpriteTool]::Rose($fly);    $rf   = [SpriteTool]::Hourglass($t3, $false); $t3.Dispose()
MakePlayer "p2" $rb $rb34 $rf ([System.Drawing.Color]::FromArgb(255,255,110,190))
$rb.Dispose(); $rb34.Dispose(); $rf.Dispose()

# ---- 적: 앞모습을 색만 바꿔서 (가로 42 : 세로 50 비율) ----
# MakeEnemy 이름  색상(0~360)  채도배율  밝기배율  좌우반전  빛테두리색
function MakeEnemy($name, $hue, $sat, $val, $mirror, $glowColor) {
  $r = [SpriteTool]::Recolor($front, $hue, $sat, $val, $true)
  $sq = [SpriteTool]::FitSquare($r, 400, 0, $mirror, 0.98)
  if ($glowColor) { $g = [SpriteTool]::Glow($sq, $glowColor, 16, 1.6); $sq.Dispose(); $sq = $g }
  $c = New-Object System.Drawing.Bitmap 336, 400
  $gr = [System.Drawing.Graphics]::FromImage($c); $gr.InterpolationMode = 'HighQualityBicubic'
  $gr.DrawImage($sq, -32, 0, 400, 400); $gr.Dispose()
  [SpriteTool]::SavePng($c, (Join-Path $out "$name.png")); $c.Dispose(); $sq.Dispose(); $r.Dispose()
}
MakeEnemy "e01"    220 0.22 0.72 $false $null                                               # 건메탈 기본형
MakeEnemy "e02"    125 0.55 0.70 $true  $null                                               # 녹색 돌격형
MakeEnemy "e03"    350 0.95 0.85 $false $null                                               # 크림슨 지휘관(보스)
MakeEnemy "e03_01" 350 0.95 1.00 $false ([System.Drawing.Color]::FromArgb(255,255,120,60))  # 지휘관 분노
MakeEnemy "e06"     40 0.55 0.95 $true  $null                                               # 사막형
MakeEnemy "e07"    282 0.70 0.68 $false $null                                               # 보라 스텔스
MakeEnemy "e08"     25 0.95 1.00 $true  ([System.Drawing.Color]::FromArgb(255,255,170,80))  # 오렌지 엘리트

# ---- 배경: 콜로니 아래 파괴된 도시(밤/낮), 콜로니 끝, 지면 ----
for ($k = 1; $k -le 10; $k++) {
  $n = "{0:D2}" -f $k
  Save ([SpriteTool]::RuinCity((Join-Path $img "city$n.png"), $k * 7)) "city$n"
  Save ([SpriteTool]::RuinCity((Join-Path $img "city${n}_day.png"), $k * 11)) "city${n}_day"
}
Save ([SpriteTool]::CoolGrade((Join-Path $img "cityEnd.png"), 1.15)) "cityEnd"
Save ([SpriteTool]::RuinCity((Join-Path $img "ground.png"), 3)) "ground"

# ---- 메인 화면 배경: 전투 장면을 세로로 잘라냄 (기체 02는 기체만 붉게) ----
$scene = New-Object System.Drawing.Bitmap (Join-Path $in $SRC_SCENE)
$crop = $scene.Clone((New-Object System.Drawing.Rectangle 140, 0, 700, 1024), [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$scene.Dispose()
$codec = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
$ep = New-Object System.Drawing.Imaging.EncoderParameters 1
$ep.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter ([System.Drawing.Imaging.Encoder]::Quality), 86L
$crop.Save((Join-Path $out "main1.jpg"), $codec, $ep)
$rect = New-Object System.Drawing.Rectangle 60, 520, 300, 320          # 장면 속 기체가 있는 영역
$part = $crop.Clone($rect, [System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$red  = [SpriteTool]::Recolor($part, 356, 1.1, 0.95, $false, 0.3)
$mix  = [SpriteTool]::Feather($part, $red)
$g = [System.Drawing.Graphics]::FromImage($crop); $g.DrawImage($mix, $rect.X, $rect.Y, $rect.Width, $rect.Height); $g.Dispose()
$crop.Save((Join-Path $out "main2.jpg"), $codec, $ep)
$part.Dispose(); $red.Dispose(); $mix.Dispose(); $crop.Dispose()

$back.Dispose(); $back34.Dispose(); $fly.Dispose(); $front.Dispose()
# 메인 화면 기체 02: 색만 바꾼 그림 대신 칼을 휘두르며 돌진하는 장면으로 다시 그림
& (Join-Path $PSScriptRoot "make_main2.ps1")
Get-ChildItem $out | Measure-Object -Property Length -Sum | ForEach-Object { "img\v2: {0} files, {1:N0} KB" -f $_.Count, ($_.Sum / 1KB) }
