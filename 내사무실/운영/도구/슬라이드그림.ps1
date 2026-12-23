# PPTX를 장마다 PNG로 내보낸다 (LibreOffice 대신 이 컴퓨터의 PowerPoint 사용).
# 사용: powershell -ExecutionPolicy Bypass -File 슬라이드그림.ps1 -Pptx <덱.pptx> -Out <폴더>
# 파일명은 <덱 이름 앞부분>_slide-NN.png. 같은 이름이 이미 있으면 덮어쓰지 않고 멈춘다.
param([Parameter(Mandatory)][string]$Pptx, [Parameter(Mandatory)][string]$Out, [int]$Width = 1280)
$ErrorActionPreference = 'Stop'
$Pptx = (Resolve-Path $Pptx).Path
New-Item -ItemType Directory -Force $Out | Out-Null
$Out = (Resolve-Path $Out).Path
$app = New-Object -ComObject PowerPoint.Application
try {
  $deck = $app.Presentations.Open($Pptx, $true, $false, $false)  # 읽기 전용, 창 없음
  $h = [int]($Width * $deck.PageSetup.SlideHeight / $deck.PageSetup.SlideWidth)
  $stem = ([IO.Path]::GetFileNameWithoutExtension($Pptx) -split '_')[0]
  $i = 0
  foreach ($s in $deck.Slides) { $i++; $f = Join-Path $Out ('{0}_slide-{1:D2}.png' -f $stem, $i); if (Test-Path $f) { $deck.Close(); throw "이미 있어서 덮어쓰지 않아요: $f" } }
  $i = 0
  foreach ($s in $deck.Slides) { $i++; $s.Export((Join-Path $Out ('{0}_slide-{1:D2}.png' -f $stem, $i)), 'PNG', $Width, $h) }
  $deck.Close()
  "슬라이드 $i 장을 $Out 에 내보냈어요"
} finally { $app.Quit() | Out-Null }
