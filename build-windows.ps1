# Compila a demonstracao do motor SVG e o SvgToPng para Windows (x64) e deixa os dois em dist/.
# SVG 엔진 데모와 SvgToPng를 Windows(x64)용으로 빌드해 dist/에 둡니다.
# Builds the SVG engine demo and SvgToPng for Windows (x64) into dist/.
#
# Precisa / 필요한 것 / Requires:
#   - HMJE 1.0.0-beta.3 em / 설치 위치 / installed at %LOCALAPPDATA%\hmje
#   - LLVM 22 (nao o 23 / 23이 아니라 / not 23) em HMJE_WINDOWS_CLANG
#   - Visual Studio Build Tools (MSVC + Windows SDK)

$ErrorActionPreference = 'Stop'
$projeto = $PSScriptRoot
$hmjec = Join-Path $env:LOCALAPPDATA 'hmje\bin\hmjec.exe'

if (-not $env:HMJE_WINDOWS_CLANG) {
  $env:HMJE_WINDOWS_CLANG = [Environment]::GetEnvironmentVariable('HMJE_WINDOWS_CLANG', 'User')
}
if (-not $env:HMJE_WINDOWS_CLANG) {
  $env:HMJE_WINDOWS_CLANG = Join-Path $env:LOCALAPPDATA 'Programs\LLVM-22-HMJE\bin\clang.exe'
}
Write-Host "clang: $env:HMJE_WINDOWS_CLANG"

$saida = Join-Path $projeto 'dist'
New-Item -ItemType Directory -Force $saida | Out-Null
foreach ($artefato in 'SvgEngineDemo', 'SvgToPng') {
  $inicio = Get-Date
  & $hmjec --project $projeto --artifact $artefato --target windows-exe -o (Join-Path $saida "$artefato.exe")
  if ($LASTEXITCODE -ne 0) { throw "hmjec: $LASTEXITCODE (tools\show-errors.ps1 $artefato)" }
  Write-Host ("OK {0:N0} s: dist\{1}.exe" -f ((Get-Date) - $inicio).TotalSeconds, $artefato)
}
