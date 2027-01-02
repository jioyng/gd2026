# ===== 건닷지 2027 : 스테이지 02 중간 보스(분리된 로봇)의 기계 음성 만들기 =====
# 사용법 (PowerShell):  .\tools\make_voice_robot.ps1
#   - 윈도우 영어 음성(Microsoft Zira)으로 짧은 영어 대사를 낮은 음으로 만들어 sound\say\robot_<이름>.wav 에 저장합니다.
#   - 게임(stage01.js 의 gdSyn.robotSay)에서 더 낮고 느리게 재생하고 금속성 떨림·찌그러짐·울림을 더해 기계 중저음으로 바꿉니다.
$root = [IO.Path]::GetFullPath((Join-Path $PSScriptRoot ".."))
$out = Join-Path $root "sound\say"
New-Item -ItemType Directory -Force $out | Out-Null
Add-Type -AssemblyName System.Speech
$syn = New-Object System.Speech.Synthesis.SpeechSynthesizer
$syn.SelectVoice("Microsoft Zira Desktop")
$fmt = New-Object System.Speech.AudioFormat.SpeechAudioFormatInfo(22050, [System.Speech.AudioFormat.AudioBitsPerSample]::Sixteen, [System.Speech.AudioFormat.AudioChannel]::Mono)

# 이름, 대사
$LINES = @(
  @("who",      "Who are you?"),
  @("leave",    "Leave here!"),
  @("intruder", "Intruder detected."),
  @("destroy",  "You will be destroyed."),
  @("getout",   "Get out!"),
  # 스테이지 02 최종 보스가 공격하며 빠르게 외치는 소리 (빠르고 크게)
  @("sh_getout",    "Get out!",    "+15%", "x-loud"),
  @("sh_disappear", "Disappear!",  "+15%", "x-loud"),
  @("sh_die",       "Die!",        "+10%", "x-loud"),
  # 스테이지 03 중간 보스(HEAVY ARSENAL)가 나타나며·공격하며 외치는 소리
  @("sh_getoutofhere", "Get out of here!", "+5%", "x-loud"),
  # 스테이지 04(반중력 터널) 보스 VOID WARDEN 등장 대사 (게임에서 아주 낮고 느리게 재생 -> 낮고 무서운 남자 기계 목소리)
  @("stop", "Stop right there. Don't come any closer.", "-5%", "x-loud"),
  # 스테이지 04 최종 보스(WILD RANGER, 안에 바이오 인간) 외침: 뒤집지 않은 영어 그대로 -> sound\s4_<이름>.wav (게임에서 0.8배로 빠르고 거칠게 재생)
  @("s4:return",  "Return to Earth!", "+5%", "x-loud"),
  @("s4:getout",  "Get out!",         "+5%", "x-loud")
)
# 일부만 다시 만들 때: .\tools\make_voice_robot.ps1 stop
. (Join-Path $PSScriptRoot "alien.ps1")   # 외계어 규칙 (예: "Who are you?" -> "Uoy era ohw?")
$only = $args
if ($only.Count -gt 0) { $LINES = @($LINES | Where-Object { $only -contains $_[0] }) }
foreach ($l in $LINES) {
  $f = if ($l[0] -like "s4:*") { Join-Path $root ("sound\s4_" + $l[0].Substring(3) + ".wav") } else { Join-Path $out ("robot_" + $l[0] + ".wav") }
  try { $syn.SelectVoice($(if ($l[0] -like "s4:*") { "Microsoft David Desktop" } else { "Microsoft Zira Desktop" })) } catch {}   # RANGER 는 남성 목소리
  $rate = if ($l.Count -gt 2) { $l[2] } else { "-15%" }
  $vol = if ($l.Count -gt 3) { $l[3] } else { "default" }
  $ssml = "<speak version='1.0' xmlns='http://www.w3.org/2001/10/synthesis' xml:lang='en-US'><prosody pitch='x-low' rate='" + $rate + "' volume='" + $vol + "'>" + $(if ($l[0] -like "s4:*") { $l[1] } else { Rev-Alien $l[1] }) + "</prosody></speak>"
  $syn.SetOutputToWaveFile($f, $fmt)
  $syn.SpeakSsml($ssml)
  $syn.SetOutputToNull()
  Write-Output ("made " + $f)
}
$syn.Dispose()
